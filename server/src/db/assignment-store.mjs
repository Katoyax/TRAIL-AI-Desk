import { randomUUID } from 'node:crypto';

const fail = (status, message) => Object.assign(new Error(message), { status });
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const projection = { _id: 0, id: 1, userId: 1, officeId: 1, assignedBy: 1, assignedAt: 1, status: 1, endedAt: 1, endedBy: 1, endReason: 1 };

// Validates UUID references without accepting storage identifiers.
function validId(id) {
  if (typeof id !== 'string' || !uuid.test(id)) throw fail(400, 'Choose a valid assignment, Manager, or Office ID.');
}

// Runs all relationship changes atomically and fails closed without transactions.
export async function assignmentTransaction(connection, work) {
  if (!connection?.client?.startSession) throw fail(503, 'Assignment transactions are unavailable.');
  const session = connection.client.startSession();
  try {
    return await session.withTransaction(() => work(session), { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } });
  } catch (error) {
    if (error.status) throw error;
    if (error.code === 11000 || error.code === 112) throw fail(409, 'The assignment changed concurrently. Refresh before trying again.');
    throw fail(503, 'The assignment transaction could not complete.');
  } finally { await session.endSession(); }
}

// Detects legacy conflicts without changing assignments or exposing their identifiers in startup logs.
export async function validateAssignmentUniqueness(database) {
  for (const field of ['userId', 'officeId']) {
    const conflicts = await database.collection('officeAssignments').aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: `$${field}`, count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } },
      { $limit: 1 },
    ]).toArray();
    if (conflicts.length) throw Object.assign(new Error('Office assignment integrity conflict. An authorized administrator must reconcile duplicate active assignments before restarting; no records were changed.'), { code: 'ASSIGNMENT_INTEGRITY_CONFLICT' });
  }
}

// Registers both active-assignment uniqueness constraints after read-only compatibility checks.
export async function ensureAssignmentIndexes(database) {
  const assignments = database.collection('officeAssignments');
  try {
    await validateAssignmentUniqueness(database);
    await assignments.createIndex({ id: 1 }, { unique: true });
    await assignments.createIndex({ userId: 1 }, { unique: true, partialFilterExpression: { status: 'active' } });
    await assignments.createIndex({ officeId: 1 }, { unique: true, partialFilterExpression: { status: 'active' } });
    await assignments.createIndex({ officeId: 1, status: 1, assignedAt: -1, id: 1 });
    await assignments.createIndex({ userId: 1, assignedAt: -1, id: 1 });
  } catch (error) {
    if (error.code === 'ASSIGNMENT_INTEGRITY_CONFLICT') throw error;
    throw Object.assign(new Error('Office assignment indexes could not be enforced. Check database index privileges, index definitions and duplicate active assignments before restarting; uniqueness was not bypassed.'), { code: 'ASSIGNMENT_INDEX_SETUP_FAILED' });
  }
}

// Ends matching active relationships while preserving original assigning identity.
export function endAssignments(database, filter, actorId, reason, session) {
  return database.collection('officeAssignments').updateMany({ ...filter, status: 'active' }, {
    $set: { status: 'inactive', endedAt: new Date(), endedBy: actorId, endReason: reason },
  }, { session });
}

// Maintains assignment history independently of knowledge and account permissions.
export function createAssignmentStore(connection) {
  const database = connection?.database;
  const assignments = () => {
    if (!database) throw fail(503, 'Assignment storage is unavailable.');
    return database.collection('officeAssignments');
  };
  return {
    // Returns complete occupancy for the requested bounded Office catalog, independent of history limits.
    async occupancy(officeIds) {
      if (!Array.isArray(officeIds) || officeIds.length > 100) throw fail(400, 'Request at most 100 Office IDs.');
      officeIds.forEach(validId);
      return Promise.all([...new Set(officeIds)].map(async (officeId) => ({ officeId, occupied: Boolean(await assignments().findOne({ officeId, status: 'active' }, { projection: { id: 1 } })) })));
    },
    async list(userId) {
      if (userId) validId(userId);
      return assignments().find(userId ? { userId } : {}, { projection }).sort({ status: 1, assignedAt: -1, id: 1 }).limit(100).toArray();
    },
    async currentOffice(userId) {
      const active = await assignments().find({ userId, status: 'active' }, { projection }).limit(2).toArray();
      if (active.length > 1) throw fail(409, 'Office assignment conflict. Ask the Admin to reconcile active assignments.');
      const assignment = active[0];
      if (!assignment) return null;
      const occupants = await assignments().find({ officeId: assignment.officeId, status: 'active' }, { projection }).limit(2).toArray();
      if (occupants.length !== 1) throw fail(409, 'Office assignment conflict. Ask the Admin to reconcile active assignments.');
      return database.collection('offices').findOne({ id: assignment.officeId, active: true }, { projection: { _id: 0, id: 1, name: 1 } });
    },
    async assign(input, actor) {
      if (!input || Object.keys(input).length !== 2 || !Object.hasOwn(input, 'userId') || !Object.hasOwn(input, 'officeId')) throw fail(400, 'Provide only userId and officeId.');
      validId(input.userId); validId(input.officeId);
      return assignmentTransaction(connection, async (session) => {
        // Real writes to both parents force assignment/deactivation races to conflict.
        const manager = await database.collection('users').updateOne({ id: input.userId, role: 'knowledge_manager', active: true }, { $inc: { assignmentRevision: 1 } }, { session });
        if (!manager.matchedCount) throw fail(409, 'Choose an active Knowledge-Base Manager.');
        const office = await database.collection('offices').updateOne({ id: input.officeId, active: true }, { $inc: { assignmentRevision: 1 } }, { session });
        if (!office.matchedCount) throw fail(409, 'Choose an active Office.');
        const active = await assignments().find({ userId: input.userId, status: 'active' }, { session, projection }).limit(2).toArray();
        if (active.length > 1) throw fail(409, 'This Manager has conflicting active assignments. Reconcile them first.');
        const current = active[0];
        const occupants = await assignments().find({ officeId: input.officeId, status: 'active' }, { session, projection }).limit(2).toArray();
        if (occupants.some((item) => item.userId !== input.userId) || occupants.length > 1) throw fail(409, 'This Office already has an active KB Manager. End that assignment before assigning another Manager.');
        if (current?.officeId === input.officeId) return current;
        await endAssignments(database, { userId: input.userId }, actor.id, 'reassigned', session);
        const record = { id: randomUUID(), ...input, assignedBy: actor.id, assignedAt: new Date(), status: 'active' };
        await assignments().insertOne(record, { session });
        const { _id, ...safe } = record;
        return safe;
      });
    },
    async end(id, actor) {
      validId(id);
      return assignmentTransaction(connection, async (session) => {
        const current = await assignments().findOne({ id }, { session, projection });
        if (!current) throw fail(404, 'Assignment not found.');
        if (current.status === 'active') await endAssignments(database, { id }, actor.id, 'ended_by_admin', session);
        return assignments().findOne({ id }, { session, projection });
      });
    },
  };
}
