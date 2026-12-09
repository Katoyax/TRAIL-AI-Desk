// Test-only MongoDB double. The production knowledge store never uses this.
import { randomUUID } from 'node:crypto';
import { Buffer } from 'node:buffer';
function copy(value) {
  if (Buffer.isBuffer(value)) return Buffer.from(value);
  if (value instanceof Date) return new Date(value);
  if (Array.isArray(value)) return value.map(copy);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, copy(item)]));
  return value;
}
const field = (object, key) => key.split('.').reduce((value, part) => value?.[part], object);
function matches(document, filter) {
  return Object.entries(filter).every(([key, value]) => {
    if (key === '$or') return value.some((query) => matches(document, query));
    if (key === '$and') return value.every((query) => matches(document, query));
    if (key === '$text') return true;
    const actual = field(document, key);
    if (value && typeof value === 'object' && !Array.isArray(value)) return Object.entries(value).every(([operator, expected]) => {
      if (operator === '$ne') return actual !== expected;
      if (operator === '$in') return expected.includes(actual);
      if (operator === '$exists') return (actual !== undefined) === expected;
      if (operator === '$lte') return actual <= expected;
      if (operator === '$lt') return actual < expected;
      if (operator === '$gte') return actual >= expected;
      if (operator === '$gt') return actual > expected;
      throw new Error(`Unsupported test query operator ${operator}`);
    });
    return actual === value;
  });
}
function setField(document, path, value, remove = false) {
  const parts = path.split('.');
  let target = document;
  for (const part of parts.slice(0, -1)) { target[part] ||= {}; target = target[part]; }
  if (remove) delete target[parts.at(-1)]; else target[parts.at(-1)] = copy(value);
}

export function createMemoryKnowledgeConnection() {
  const collections = new Map();
  const controls = { failWrites: false, failReads: false, failActivation: false, loseActivationAcknowledgement: false, vectorCandidates: null };
  const database = { collection(name) {
    if (!collections.has(name)) collections.set(name, []);
    const documents = collections.get(name);
    const checkRead = () => { if (controls.failReads) throw new Error('Test database disconnected'); };
    const checkWrite = () => { if (controls.failWrites) throw new Error('Test database write failed'); };
    return {
      find(filter = {}) {
        checkRead();
        let selected = documents.filter((document) => matches(document, filter));
        const cursor = {
          limit(limit) { selected = selected.slice(0, limit); return cursor; },
          sort(order) { selected.sort((left, right) => { for (const [key, direction] of Object.entries(order)) { if (typeof direction !== 'number') continue; if (field(left, key) !== field(right, key)) return (field(left, key) > field(right, key) ? 1 : -1) * direction; } return 0; }); return cursor; },
          async toArray() { checkRead(); return selected.map(copy); },
        };
        return cursor;
      },
      async findOne(filter) { checkRead(); return copy(documents.find((document) => matches(document, filter))) || null; },
      async insertOne(document) { checkWrite(); if (name === 'conversations' && documents.some((item) => item.userId === document.userId && item.id === document.id)) throw Object.assign(new Error('Duplicate conversation'), { code: 11000 }); documents.push(copy(document)); return { insertedId: document._id }; },
      async insertMany(items) { checkWrite(); documents.push(...items.map(copy)); return { insertedCount: items.length }; },
      // Models full audit-tombstone replacement without retaining fields omitted by the allowlist.
      async replaceOne(filter, replacement) {
        checkWrite();
        const index = documents.findIndex((document) => matches(document, filter));
        if (index < 0) return { matchedCount: 0, modifiedCount: 0 };
        documents.splice(index, 1, copy(replacement));
        return { matchedCount: 1, modifiedCount: 1 };
      },
      async updateOne(filter, patch) {
        checkWrite();
        if (controls.failActivation && ['knowledge_sources', 'announcements'].includes(name) && patch.$set?.activeVersion) return { matchedCount: 0, modifiedCount: 0 };
        const document = documents.find((item) => matches(item, filter));
        if (!document) return { matchedCount: 0, modifiedCount: 0 };
        for (const [key, value] of Object.entries(patch.$set || {})) setField(document, key, value);
        for (const [key, value] of Object.entries(patch.$inc || {})) setField(document, key, (field(document, key) || 0) + value);
        for (const key of Object.keys(patch.$unset || {})) setField(document, key, undefined, true);
        if (controls.loseActivationAcknowledgement && ['knowledge_sources', 'announcements'].includes(name) && patch.$set?.activeVersion) throw new Error('Test network disconnected after committed activation');
        return { matchedCount: 1, modifiedCount: 1 };
      },
      // Returns the updated synthetic Office parent for Admin route integration checks.
      async findOneAndUpdate(filter, patch) {
        checkWrite();
        const document = documents.find((item) => matches(item, filter));
        if (!document) return null;
        for (const [key, value] of Object.entries(patch.$set || {})) setField(document, key, value);
        for (const [key, value] of Object.entries(patch.$inc || {})) setField(document, key, (field(document, key) || 0) + value);
        for (const key of Object.keys(patch.$unset || {})) setField(document, key, undefined, true);
        return copy(document);
      },
      // Models retained assignment termination in cross-store handoff tests.
      async updateMany(filter, patch) {
        checkWrite();
        const selected = documents.filter((item) => matches(item, filter));
        for (const document of selected) for (const [key, value] of Object.entries(patch.$set || {})) setField(document, key, value);
        return { matchedCount: selected.length, modifiedCount: selected.length };
      },
      async deleteMany(filter) { checkWrite(); const selected = documents.filter((document) => !matches(document, filter)); const deletedCount = documents.length - selected.length; documents.splice(0, documents.length, ...selected); return { deletedCount }; },
      async deleteOne(filter) { checkWrite(); const index = documents.findIndex((document) => matches(document, filter)); if (index >= 0) documents.splice(index, 1); return { deletedCount: index >= 0 ? 1 : 0 }; },
      aggregate() { checkRead(); return { async toArray() { return copy(controls.vectorCandidates || documents); } }; },
    };
  } };
  let pending = Promise.resolve();
  const client = { close: async () => {}, startSession: () => ({
    async withTransaction(work) {
      const previous = pending;
      let release; pending = new Promise((resolve) => { release = resolve; });
      await previous;
      const before = new Map([...collections].map(([key, value]) => [key, copy(value)]));
      try { return await work(); }
      catch (error) {
        for (const [key, rows] of collections) rows.splice(0, rows.length, ...(before.get(key) || []));
        throw error;
      } finally { release(); }
    },
    endSession: async () => {},
  }) };
  return { database, client, collections, controls };
}

// Seeds only synthetic assignment parents for Office-scoped API fixtures.
export function seedManagerOffice(connection, actor) {
  const officeId = randomUUID();
  for (const name of ['users', 'offices', 'officeAssignments']) connection.database.collection(name);
  connection.collections.get('users').push({ id: actor.id, role: 'knowledge_manager', active: true });
  connection.collections.get('offices').push({ id: officeId, name: 'TEST Office', active: true });
  connection.collections.get('officeAssignments').push({ id: randomUUID(), userId: actor.id, officeId, status: 'active' });
  return officeId;
}
