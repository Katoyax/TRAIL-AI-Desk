import { randomUUID } from 'node:crypto';
import { assignmentTransaction, endAssignments } from './assignment-store.mjs';

export const officeCollation = { locale: 'en', strength: 2 };
const fail = (status, message) => Object.assign(new Error(message), { status });
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fields = ['name', 'description', 'location', 'contactInformation'];
const projection = { _id: 0, id: 1, name: 1, description: 1, location: 1, contactInformation: 1, active: 1, createdAt: 1, updatedAt: 1 };

// Creates Office indexes without introducing assignments or changing existing records.
export async function ensureOfficeIndexes(database) {
  const offices = database.collection('offices');
  await offices.createIndex({ id: 1 }, { unique: true });
  await offices.createIndex({ name: 1 }, { unique: true, collation: officeCollation });
  await offices.createIndex({ active: 1, name: 1, id: 1 }, { collation: officeCollation });
}

// Rejects unknown fields before any Office write.
function objectFields(input, allowed) {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).some((key) => !allowed.includes(key))) {
    throw fail(400, 'Only supported Office fields may be submitted.');
  }
}

// Validates bounded public text while preserving official spelling.
function text(value, limit, required = false) {
  if (typeof value !== 'string' || value.length > limit || /[\u0000-\u001f\u007f]/.test(value)) {
    throw fail(400, 'Enter valid Office text within the allowed length.');
  }
  const result = value.trim();
  if (required && !result) throw fail(400, 'The official Office name is required.');
  return result;
}

// Produces a safe patch and treats optional blank fields as removal.
function validateDetails(input, creating) {
  objectFields(input, fields);
  if (!creating && Object.keys(input).length === 0) throw fail(400, 'Provide an Office field to update.');
  const result = {};
  if (creating || Object.hasOwn(input, 'name')) result.name = text(input.name, 200, true);
  for (const key of ['description', 'location']) {
    if (Object.hasOwn(input, key)) result[key] = text(input[key], key === 'description' ? 2000 : 300);
  }
  if (Object.hasOwn(input, 'contactInformation')) {
    objectFields(input.contactInformation, ['email', 'phone', 'websiteUrl']);
    result.contactInformation = {};
    for (const [key, value] of Object.entries(input.contactInformation)) {
      const cleaned = text(value, key === 'websiteUrl' ? 2048 : 254);
      if (!cleaned) continue;
      if (key === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) throw fail(400, 'Enter a valid public contact email.');
      if (key === 'websiteUrl') {
        let url;
        try { url = new URL(cleaned); } catch { throw fail(400, 'Enter a valid public website URL.'); }
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw fail(400, 'Enter a public HTTP or HTTPS website URL without credentials.');
      }
      result.contactInformation[key] = cleaned;
    }
  }
  return result;
}

// Provides bounded, Admin-facing Office storage with sanitized database errors.
export function createOfficeStore(connection, { now = () => new Date() } = {}) {
  const collection = connection?.database?.collection('offices');
  // Duplicate names are enforced by the unique collated index, including concurrent writes.
  async function databaseCall(work) {
    if (!collection) throw fail(503, 'Office storage is unavailable.');
    try { return await work(); }
    catch (error) {
      if (error.code === 11000) throw fail(409, 'An Office with this name already exists.');
      if (error.status) throw error;
      throw fail(503, 'Office storage could not complete the request.');
    }
  }
  // Converts only explicitly allowed fields to API output.
  function publicOffice(record) {
    return Object.fromEntries(Object.keys(projection).filter((key) => key !== '_id' && record[key] !== undefined).map((key) => [key, record[key]]));
  }
  // Looks up application UUIDs rather than MongoDB ObjectIds.
  function validId(id) {
    if (typeof id !== 'string' || !uuid.test(id)) throw fail(400, 'Enter a valid Office ID.');
  }
  return {
    async list(query = '') {
      const search = text(query, 200);
      const filter = search ? { name: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } } : {};
      return databaseCall(() => collection.find(filter, { projection }).collation(officeCollation).sort({ name: 1, id: 1 }).limit(100).toArray());
    },
    async create(input) {
      const details = validateDetails(input, true);
      const record = { id: randomUUID(), ...Object.fromEntries(Object.entries(details).filter(([, value]) =>
        value && (typeof value !== 'object' || Object.keys(value).length > 0))),
        active: true, createdAt: now() };
      record.updatedAt = record.createdAt;
      // MongoDB supplies ObjectId _id; API references use the separate UUID id.
      return databaseCall(async () => { await collection.insertOne(record); return publicOffice(record); });
    },
    async update(id, input, statusOnly = false, actor) {
      validId(id);
      let details;
      if (statusOnly) {
        objectFields(input, ['active']);
        if (typeof input.active !== 'boolean') throw fail(400, 'Office active status must be a Boolean.');
        details = { active: input.active };
      } else details = validateDetails(input, false);
      const set = {};
      const unset = {};
      for (const [key, value] of Object.entries(details)) {
        if (value === '' || (typeof value === 'object' && Object.keys(value).length === 0)) unset[key] = '';
        else set[key] = value;
      }
      return databaseCall(async () => {
        if (statusOnly && input.active === false) {
          return assignmentTransaction(connection, async (session) => {
            const record = await collection.findOneAndUpdate({ id }, { $set: { active: false, updatedAt: now() }, $inc: { assignmentRevision: 1 } },
              { session, returnDocument: 'after', includeResultMetadata: false, projection });
            if (!record) throw fail(404, 'Office not found.');
            await endAssignments(connection.database, { officeId: id }, actor?.id || null, 'office_deactivated', session);
            return publicOffice(record);
          });
        }
        const record = await collection.findOneAndUpdate({ id }, {
          $set: { ...set, updatedAt: now() }, ...(Object.keys(unset).length ? { $unset: unset } : {}),
        }, { returnDocument: 'after', includeResultMetadata: false, projection });
        if (!record) throw fail(404, 'Office not found.');
        return publicOffice(record);
      });
    },
  };
}
