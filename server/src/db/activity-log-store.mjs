import { createHash, randomUUID } from 'node:crypto';

export const adminActions = {
  'student.create': 'accounts', 'student.status': 'accounts',
  'kb_manager.create': 'accounts', 'kb_manager.status': 'accounts',
  'password.reset_email': 'passwords', 'password.approve': 'passwords', 'password.dismiss': 'passwords',
  'office.create': 'offices', 'office.update': 'offices', 'office.status': 'offices',
  'assignment.assign': 'assignments', 'assignment.end': 'assignments',
};
const outcomes = ['success', 'rejected', 'unconfirmed'];
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const projection = { _id: 0, id: 1, occurredAt: 1, completedAt: 1, actor: 1, category: 1, action: 1, target: 1, outcome: 1, responseStatus: 1 };
const unavailable = () => Object.assign(new Error('Activity logging is unavailable. Refresh and inspect the affected record before retrying.'), { status: 503 });

// Keeps internal UUIDs useful while preventing arbitrary request text from entering the journal.
function safeReference(value) {
  if (typeof value !== 'string' || !value) return undefined;
  return uuid.test(value) || /^ref-[a-f0-9]{20}$/.test(value) ? value : 'ref-' + createHash('sha256').update(value).digest('hex').slice(0, 20);
}

// Copies only opaque identifiers and confirmed status; credentials and profiles never enter the log.
function safeTarget(type, value = {}) {
  const target = { type: ['student', 'kb_manager', 'office', 'assignment', 'password_request'].includes(type) ? type : 'unknown' };
  for (const key of ['id', 'userId', 'officeId']) {
    const reference = safeReference(value[key]);
    if (reference) target[key] = reference;
  }
  if (typeof value.active === 'boolean') target.active = value.active;
  if (['active', 'inactive', 'dismissed', 'resolved'].includes(value.status)) target.status = value.status;
  return target;
}

// Validates actual calendar dates and converts inclusive Manila days into UTC query bounds.
function dayBoundary(value, end = false) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw Object.assign(new Error('Use actual dates in YYYY-MM-DD format.'), { status: 400 });
  const day = new Date(value + 'T00:00:00.000Z');
  if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== value) throw Object.assign(new Error('Use actual calendar dates.'), { status: 400 });
  return new Date(day.getTime() - 8 * 3600000 + (end ? 86400000 : 0)).toISOString();
}

// Defines bounded chronological/filter indexes without introducing an automatic retention policy.
export async function ensureActivityLogIndexes(database) {
  const collection = database.collection('adminActivityLogs');
  await collection.createIndex({ id: 1 }, { unique: true });
  await collection.createIndex({ occurredAt: -1, id: -1 });
  await collection.createIndex({ category: 1, occurredAt: -1, id: -1 });
  await collection.createIndex({ 'actor.id': 1, occurredAt: -1, id: -1 });
}

// Journals new Admin mutations before execution and exposes only allowlisted read-only events.
export function createActivityLogStore(connection, { now = () => new Date(), logger = console } = {}) {
  // Database errors are sanitized and never include topology, queries, or provider diagnostics.
  const databaseCall = async (work) => {
    try {
      const collection = connection?.database?.collection('adminActivityLogs');
      if (!collection) throw unavailable();
      return await work(collection);
    } catch { throw unavailable(); }
  };
  return {
    // A durable intent is required before business work; a finalization failure preserves its original response.
    async record(actor, action, type, targetId, operation) {
      if (!adminActions[action] || actor?.role !== 'admin') throw Object.assign(new Error('Administrator access is required.'), { status: 403 });
      const event = {
        id: randomUUID(), occurredAt: now().toISOString(),
        actor: { id: safeReference(actor.id), name: typeof actor.name === 'string' ? actor.name.replace(/[\x00-\x1f\x7f]/g, '').slice(0, 100) : 'Administrator' },
        category: adminActions[action], action, target: safeTarget(type, { id: targetId }), outcome: 'unconfirmed',
      };
      await databaseCall(async (collection) => {
        const inserted = await collection.insertOne(event, { writeConcern: { w: 'majority', wtimeoutMS: 5000 }, maxTimeMS: 5000 });
        if (inserted.acknowledged === false) throw unavailable();
      });
      let result;
      let failure;
      let failed = false;
      try { result = await operation(); } catch (error) { failed = true; failure = error; }
      const responseStatus = failed ? (Number.isInteger(failure?.status) && failure.status >= 400 && failure.status <= 599 ? failure.status : 503) : (action.endsWith('.create') || action === 'assignment.assign' ? 201 : 200);
      const target = result?.user || result?.office || result?.assignment || result?.request;
      const final = {
        completedAt: now().toISOString(), responseStatus,
        outcome: failed ? (responseStatus < 500 ? 'rejected' : 'unconfirmed') : 'success',
        target: target ? safeTarget(type, target) : event.target,
      };
      try {
        await databaseCall(async (collection) => {
          const updated = await collection.updateOne({ id: event.id, outcome: 'unconfirmed' }, { $set: final }, { writeConcern: { w: 'majority', wtimeoutMS: 5000 }, maxTimeMS: 5000 });
          if (updated.matchedCount !== 1) throw unavailable();
        });
      } catch {
        // Retrying successful credential issuance could invalidate a password the Admin has just received.
        logger.error?.('An Admin activity result could not be confirmed in the journal.');
      }
      if (failed) throw failure instanceof Error ? failure : unavailable();
      return result;
    },
    // Uses validated exact filters and a compound cursor; no raw regular expressions or arbitrary queries.
    async list(params = new URLSearchParams()) {
      const allowed = ['category', 'outcome', 'actorId', 'from', 'to', 'cursor'];
      if ([...params.keys()].some((key) => !allowed.includes(key) || params.getAll(key).length !== 1)) throw Object.assign(new Error('Choose valid activity filters.'), { status: 400 });
      const query = {};
      const category = params.get('category');
      const outcome = params.get('outcome');
      const actorId = params.get('actorId');
      if (category) {
        if (!Object.values(adminActions).includes(category)) throw Object.assign(new Error('Choose a valid activity category.'), { status: 400 });
        query.category = category;
      }
      if (outcome) {
        if (!outcomes.includes(outcome)) throw Object.assign(new Error('Choose a valid result.'), { status: 400 });
        query.outcome = outcome;
      }
      if (actorId) {
        if (!uuid.test(actorId) && !/^ref-[a-f0-9]{20}$/.test(actorId)) throw Object.assign(new Error('Enter the Admin reference shown in a log record.'), { status: 400 });
        query['actor.id'] = actorId;
      }
      const from = params.get('from');
      const to = params.get('to');
      if (from || to) {
        query.occurredAt = { ...(from ? { $gte: dayBoundary(from) } : {}), ...(to ? { $lt: dayBoundary(to, true) } : {}) };
        if (from && to && from > to) throw Object.assign(new Error('The end date must follow the start date.'), { status: 400 });
      }
      const cursor = params.get('cursor');
      if (cursor) {
        try {
          if (cursor.length > 300 || !/^[\w-]+$/.test(cursor)) throw new Error();
          const position = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
          if (!uuid.test(position.id) || typeof position.occurredAt !== 'string' || new Date(position.occurredAt).toISOString() !== position.occurredAt) throw new Error();
          query.$or = [{ occurredAt: { $lt: position.occurredAt } }, { occurredAt: position.occurredAt, id: { $lt: position.id } }];
        } catch { throw Object.assign(new Error('Refresh the activity list to restart pagination.'), { status: 400 }); }
      }
      const records = await databaseCall((collection) => collection.find(query, { projection, maxTimeMS: 5000 }).sort({ occurredAt: -1, id: -1 }).limit(21).toArray());
      const items = records.slice(0, 20).map((record) => ({
        id: record.id, occurredAt: record.occurredAt, completedAt: record.completedAt,
        actor: { id: record.actor?.id, name: record.actor?.name }, category: record.category, action: record.action,
        target: safeTarget(record.target?.type, record.target), outcome: record.outcome, responseStatus: record.responseStatus,
      }));
      const last = items.at(-1);
      return { items, nextCursor: records.length > 20 ? Buffer.from(JSON.stringify({ occurredAt: last.occurredAt, id: last.id })).toString('base64url') : null };
    },
  };
}
