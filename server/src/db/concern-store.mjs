import { createHash, randomUUID } from 'node:crypto';
import { Buffer } from 'node:buffer';
import { assignmentTransaction } from './assignment-store.mjs';

export const CONCERN_CATEGORIES = ['Enrollment', 'Documents', 'Campus', 'Other'];
export const CONCERN_STATUSES = ['saved', 'in_progress', 'closed'];
const fail = (status, message) => Object.assign(new Error(message), { status });
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const hash = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

// Rejects objects and malformed references before using them in private queries.
function validId(value) {
  if (typeof value !== 'string' || !uuid.test(value)) throw fail(400, 'A valid concern or office reference is required.');
  return value;
}

// Applies shared request limits without accepting client identity, status history or ownership fields.
function fields(input, allowed) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some((key) => !allowed.includes(key))) throw fail(400, 'Provide only supported concern fields.');
}

// Keeps plain text bounded and rejects hidden control characters; no HTML or attachment is interpreted.
function text(value, label, minimum, maximum) {
  if (typeof value !== 'string' || value.trim().length < minimum || value.length > maximum || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)) throw fail(400, `${label} must contain ${minimum} to ${maximum} readable characters.`);
  return value.trim();
}

// Exposes only the owned concern and authorized conversation, omitting retry hashes and storage fields.
function concernDto(record, detail = true) {
  const { id, subject, category, officeId, officeName, studentName, status, createdAt, updatedAt, revision, closedAt } = record;
  return { id, subject, category, officeId, officeName, studentName, status, createdAt, updatedAt, revision,
    closedAt: closedAt || null, expiresAt: record.expiresAt?.toISOString() || null,
    ...(detail ? { details: record.details, events: record.events.map(({ id, actorRole, actorName, body, status, at }) => ({ id, actorRole, actorName, body, status, at })) } : {}),
  };
}

// Registers private owner/office indexes and the owner-approved 90-day closed-record expiration.
export async function ensureConcernIndexes(database) {
  const concerns = database.collection('concerns');
  await concerns.createIndex({ id: 1 }, { unique: true });
  await concerns.createIndex({ studentId: 1, submissionKey: 1 }, { unique: true });
  await concerns.createIndex({ studentId: 1, createdAt: -1, id: -1 });
  await concerns.createIndex({ officeId: 1, createdAt: -1, id: -1 });
  await concerns.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
}

// Persists private concerns using current Student ownership or the owner's explicitly authorized Office KBM scope.
export function createConcernStore(connection, { now = () => new Date() } = {}) {
  const database = connection?.database;
  const available = (record) => record && (!record.expiresAt || record.expiresAt > now());

  // Locks the current account and Office relationship so reassignment/deactivation conflicts with private access.
  async function authorized(actor, work) {
    if (!actor || actor.demo || !['student', 'knowledge_manager'].includes(actor.role) || actor.mustChangePassword) throw fail(403, 'Student or assigned Knowledge-Base Manager access is required.');
    validId(actor.id);
    if (!database) throw fail(503, 'Concern storage is unavailable.');
    return assignmentTransaction(connection, async (session) => {
      const options = { session, maxTimeMS: 5000 };
      const account = await database.collection('users').findOneAndUpdate(
        { id: actor.id, role: actor.role, active: true, mustChangePassword: { $ne: true } },
        { $inc: { concernRevision: 1 } }, { ...options, returnDocument: 'after' });
      if (!account) throw fail(403, 'Concern access is unavailable for this account.');
      let office = null;
      if (actor.role === 'knowledge_manager') {
        const assignments = await database.collection('officeAssignments').find({ userId: actor.id, status: 'active' }, options).limit(2).toArray();
        if (assignments.length !== 1) throw fail(403, 'One active Office assignment is required to handle concerns.');
        office = await lockOffice(assignments[0].officeId, options, actor.id);
      }
      return work({ account, office, options, concerns: database.collection('concerns') });
    });
  }

  // Accepts only an active Office with exactly one eligible active KBM and locks all assignment parents.
  async function lockOffice(officeId, options, managerId) {
    validId(officeId);
    const occupants = await database.collection('officeAssignments').find({ officeId, status: 'active' }, options).limit(2).toArray();
    if (occupants.length !== 1 || (managerId && occupants[0].userId !== managerId)) throw fail(409, 'This Office cannot currently receive concerns. Choose another Office or try again later.');
    const assignments = await database.collection('officeAssignments').find({ userId: occupants[0].userId, status: 'active' }, options).limit(2).toArray();
    if (assignments.length !== 1) throw fail(409, 'This Office has conflicting concern-handler assignments.');
    const manager = await database.collection('users').updateOne({ id: occupants[0].userId, role: 'knowledge_manager', active: true, mustChangePassword: { $ne: true } }, { $inc: { concernRevision: 1 } }, options);
    const office = await database.collection('offices').findOneAndUpdate({ id: officeId, active: true }, { $inc: { concernRevision: 1 } }, { ...options, returnDocument: 'after' });
    const assignment = await database.collection('officeAssignments').updateOne({ id: occupants[0].id, status: 'active' }, { $inc: { scopeRevision: 1 } }, options);
    if (!manager.matchedCount || !office || !assignment.matchedCount) throw fail(409, 'This Office cannot currently receive concerns.');
    return { id: officeId, name: office.name };
  }

  // Prevents an identifier from widening either the Student owner query or KBM Office query.
  const scope = (actor, office) => actor.role === 'student' ? { studentId: actor.id } : { officeId: office.id };

  return {
    // Shows only recipient Offices; staff identities and assignment history are never exposed to Students.
    async offices(actor) {
      if (actor?.role !== 'student') throw fail(403, 'Student access is required.');
      return authorized(actor, async ({ options }) => {
        const offices = await database.collection('offices').find({ active: true }, options).sort({ name: 1 }).limit(100).toArray();
        const result = [];
        for (const office of offices) {
          const occupants = await database.collection('officeAssignments').find({ officeId: office.id, status: 'active' }, options).limit(2).toArray();
          if (occupants.length !== 1) continue;
          const assignments = await database.collection('officeAssignments').find({ userId: occupants[0].userId, status: 'active' }, options).limit(2).toArray();
          if (assignments.length !== 1) continue;
          const manager = await database.collection('users').findOne({ id: occupants[0].userId, role: 'knowledge_manager', active: true, mustChangePassword: { $ne: true } }, options);
          if (manager) result.push({ id: office.id, name: office.name });
        }
        return result;
      });
    },
    // Saves once per retry key and returns an existing open duplicate instead of issuing misleading new receipts.
    async create(actor, input) {
      if (actor?.role !== 'student') throw fail(403, 'Student access is required.');
      fields(input, ['officeId', 'subject', 'category', 'details', 'submissionKey']);
      const officeId = validId(input.officeId); const submissionKey = validId(input.submissionKey);
      const subject = text(input.subject, 'Subject', 5, 140); const details = text(input.details, 'Concern details', 10, 2000);
      if (!CONCERN_CATEGORIES.includes(input.category)) throw fail(400, 'Choose a supported concern category.');
      const fingerprint = hash([officeId, subject, input.category, details]);
      return authorized(actor, async ({ account, options, concerns }) => {
        const previous = await concerns.findOne({ studentId: actor.id, submissionKey }, options);
        if (previous) {
          if (!available(previous)) throw fail(410, 'This concern has reached its retention limit.');
          if (previous.fingerprint !== fingerprint) throw fail(409, 'This submission reference was already used for different content. Start a new concern.');
          return { concern: concernDto(previous), duplicate: true };
        }
        const duplicate = await concerns.findOne({ studentId: actor.id, fingerprint, status: { $ne: 'closed' } }, options);
        if (duplicate) return { concern: concernDto(duplicate), duplicate: true };
        const recent = await concerns.find({ studentId: actor.id, createdAt: { $gte: new Date(now().getTime() - 3600000).toISOString() } }, options).limit(5).toArray();
        if (recent.length >= 5) throw fail(429, 'You can save up to five new concerns per hour. Try again later.');
        const office = await lockOffice(officeId, options);
        const at = now().toISOString();
        const record = { id: randomUUID(), studentId: actor.id, studentName: account.name || 'Student', officeId, officeName: office.name,
          subject, category: input.category, details, submissionKey, fingerprint, status: 'saved', revision: 0, createdAt: at, updatedAt: at, events: [] };
        await concerns.insertOne(record, options);
        return { concern: concernDto(record), duplicate: false };
      });
    },
    // Pages private metadata with a stable creation cursor and excludes expired records before MongoDB TTL cleanup.
    async list(actor, { cursor, status } = {}) {
      if (status && !CONCERN_STATUSES.includes(status)) throw fail(400, 'Choose a valid concern status.');
      let after;
      if (cursor) {
        try {
          if (typeof cursor !== 'string' || cursor.length > 500) throw new Error();
          after = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
          validId(after.id);
          if (typeof after.createdAt !== 'string' || new Date(after.createdAt).toISOString() !== after.createdAt) throw new Error();
        } catch { throw fail(400, 'Invalid concern page reference.'); }
      }
      return authorized(actor, async ({ office, options, concerns }) => {
        const conditions = [{ $or: [{ expiresAt: { $exists: false } }, { expiresAt: { $gt: now() } }] }];
        if (after) conditions.push({ $or: [{ createdAt: { $lt: after.createdAt } }, { createdAt: after.createdAt, id: { $lt: after.id } }] });
        const rows = await concerns.find({ ...scope(actor, office), ...(status ? { status } : {}), $and: conditions },
          { ...options, projection: { details: 0, events: 0, fingerprint: 0, submissionKey: 0 } }).sort({ createdAt: -1, id: -1 }).limit(21).toArray();
        const items = rows.slice(0, 20); const last = items.at(-1);
        return { office, items: items.map((row) => concernDto(row, false)), nextCursor: rows.length > 20 ? Buffer.from(JSON.stringify({ createdAt: last.createdAt, id: last.id })).toString('base64url') : null };
      });
    },
    // Reads one concern only inside the current account/Office transaction.
    async get(actor, id) {
      validId(id);
      return authorized(actor, async ({ office, options, concerns }) => {
        const record = await concerns.findOne({ id, ...scope(actor, office) }, options);
        if (!available(record)) throw fail(404, 'Concern not found.');
        return concernDto(record);
      });
    },
    // Saves an idempotent reply/status transition; revision checks prevent a concurrent reply from being overwritten.
    async update(actor, id, input) {
      validId(id);
      fields(input, actor?.role === 'student' ? ['body', 'requestId', 'expectedRevision'] : ['body', 'status', 'requestId', 'expectedRevision']);
      const requestId = validId(input.requestId);
      const body = input.body === undefined || input.body === '' ? '' : text(input.body, 'Reply', 1, 2000);
      if (!Number.isInteger(input.expectedRevision) || input.expectedRevision < 0) throw fail(400, 'Reload the concern before updating it.');
      if (input.status !== undefined && !['in_progress', 'closed'].includes(input.status)) throw fail(400, 'Choose In progress or Closed in TRAIL.');
      if (!body && !input.status) throw fail(400, 'Enter a reply or choose a status.');
      if (input.status === 'closed' && !body) throw fail(400, 'Explain why the concern is being closed in TRAIL.');
      const fingerprint = hash([body, input.status || '']);
      return authorized(actor, async ({ account, office, options, concerns }) => {
        const filter = { id, ...scope(actor, office) };
        const record = await concerns.findOne(filter, options);
        if (!available(record)) throw fail(404, 'Concern not found.');
        const previous = record.events.find((event) => event.requestId === requestId && event.actorId === actor.id);
        if (previous) {
          if (previous.fingerprint !== fingerprint) throw fail(409, 'This reply reference was already used for a different update.');
          return concernDto(record);
        }
        if (record.status === 'closed') throw fail(409, 'This concern is closed in TRAIL. Create a new concern if you need further assistance.');
        if (record.revision !== input.expectedRevision) throw fail(409, 'The concern changed. Refresh it before sending again. Your text has not been confirmed saved.');
        if (record.events.length >= (input.status === 'closed' ? 100 : 99)) throw fail(409, 'This concern has reached its reply limit. The Office KBM can close it with a final explanation.');
        const status = input.status || (actor.role === 'knowledge_manager' ? 'in_progress' : record.status);
        const at = now().toISOString();
        const next = { ...record, status, revision: record.revision + 1, updatedAt: at,
          events: [...record.events, { id: randomUUID(), requestId, fingerprint, actorId: actor.id, actorRole: actor.role, actorName: account.name || (actor.role === 'student' ? 'Student' : 'Office KBM'), body, status, at }],
          ...(status === 'closed' ? { closedAt: at, expiresAt: new Date(now().getTime() + 90 * 86400000) } : {}) };
        // Reserve enough room for one final closing explanation even when earlier Unicode replies fill the thread.
        if (Buffer.byteLength(JSON.stringify(next), 'utf8') > (status === 'closed' ? 512000 : 490000)) throw fail(413, 'This concern is full. The Office KBM can close it with a final explanation.');
        const saved = await concerns.replaceOne({ ...filter, revision: record.revision }, next, options);
        if (saved.matchedCount !== 1) throw fail(409, 'The concern changed. Refresh before retrying.');
        return concernDto(next);
      });
    },
  };
}
