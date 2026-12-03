import { randomUUID } from 'node:crypto';

// Describes synthetic records without credentials or any database side effects.
export function createFixturePlan() {
  const runId = randomUUID();
  const label = `ACCEPTANCE ONLY ${runId}`;
  return {
    runId, label,
    accounts: ['admin', 'student', 'student', 'knowledge_manager', 'knowledge_manager'].map((role, index) => ({
      role, name: `${label} ${index}`, email: `acceptance-${runId}-${index}@example.test`,
      ...(role === 'student' ? { studentIdNumber: `00-${runId}-${index}` } : {}),
    })),
    offices: [1, 2].map((number) => ({ name: `${label} Office ${number}`, description: 'Synthetic acceptance fixture; not university information.' })),
    source: { sourceType: 'office_verified_information', title: `${label} handbook`, issuingOffice: `${label} Office 1`,
      supportingReferenceUrl: 'https://www.ustp.edu.ph/',
      content: `${label}. Synthetic handbook guidance for acceptance testing only; no official university policy is asserted.` },
  };
}

// Records identifiers before/after attempted inserts, including rolled-back attempts, without retaining content or secrets.
export function trackFixtureConnection(connection, manifest, evidence = () => {}) {
  const allowed = new Set(['users', 'authSessions', 'offices', 'officeAssignments', 'knowledge_sources', 'knowledge_versions', 'knowledge_chunks']);
  function record(name, document) {
    const key = ['users', 'offices', 'officeAssignments'].includes(name) ? 'id' : '_id';
    const value = document[key];
    if (!value) return;
    const id = typeof value === 'string' ? value : value.toHexString?.();
    if (!id || !/^[a-zA-Z0-9_-]{1,100}$/.test(id)) throw new Error('Invalid fixture tracking identifier.');
    if (!manifest.some((entry) => entry.collection === name && entry.key === key && entry.id === id)) {
      const entry = { collection: name, key, id };
      manifest.push(entry);
      evidence({ stage: 'fixture-identifier', ...entry });
    }
  }
  const database = new Proxy(connection.database, { get(target, property) {
    if (property !== 'collection') return typeof target[property] === 'function' ? target[property].bind(target) : target[property];
    return (name) => {
      const collection = target.collection(name);
      return new Proxy(collection, { get(store, method) {
        if (['insertOne', 'insertMany', 'updateOne', 'updateMany', 'findOneAndUpdate', 'replaceOne', 'deleteOne', 'deleteMany'].includes(method) && !allowed.has(name)) {
          return () => { throw new Error('The fixture writer requested an unapproved collection.'); };
        }
        if (['insertOne', 'insertMany'].includes(method)) return async (...args) => {
          const documents = method === 'insertMany' ? args[0] : [args[0]];
          documents.forEach((document) => record(name, document));
          try { return await store[method](...args); }
          finally { documents.forEach((document) => record(name, document)); }
        };
        return typeof store[method] === 'function' ? store[method].bind(store) : store[method];
      } });
    };
  } });
  return { ...connection, database };
}
