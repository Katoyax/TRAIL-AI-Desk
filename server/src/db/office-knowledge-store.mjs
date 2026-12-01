import { createKnowledgeStore } from './knowledge-store.mjs';
import { assignmentTransaction } from './assignment-store.mjs';

const fail = (status, message) => Object.assign(new Error(message), { status });

// Runs Manager operations under a verified Office snapshot and shared parent write locks.
export function createOfficeKnowledgeStore(connection, { logger, config = {} } = {}) {
  async function scoped(actor, operation) {
    if (actor?.role !== 'knowledge_manager') throw fail(403, 'Knowledge-Base Manager access is required.');
    return assignmentTransaction(connection, async (session) => {
      const database = connection.database;
      const manager = await database.collection('users').updateOne(
        { id: actor.id, role: 'knowledge_manager', active: true, mustChangePassword: { $ne: true } },
        { $inc: { assignmentRevision: 1 } }, { session });
      if (!manager.matchedCount) throw fail(403, 'Knowledge-Base Manager access is unavailable.');
      const assignment = await database.collection('officeAssignments').findOne({ userId: actor.id, status: 'active' }, { session });
      if (!assignment) throw fail(403, 'No Active Office Assignment. Ask the Admin to assign an active Office.');
      const office = await database.collection('offices').updateOne({ id: assignment.officeId, active: true },
        { $inc: { assignmentRevision: 1 } }, { session });
      if (!office.matchedCount) throw fail(403, 'No Active Office Assignment. Ask the Admin to assign an active Office.');
      // Ending an assignment also writes this document, so even manual termination conflicts.
      const locked = await database.collection('officeAssignments').updateOne({ id: assignment.id, status: 'active' },
        { $inc: { scopeRevision: 1 } }, { session });
      if (!locked.matchedCount) throw fail(409, 'Office assignment changed. Refresh before continuing.');
      const officeId = assignment.officeId;
      // Bind every legacy store operation to this transaction and Office without accepting client ownership.
      const scopedDatabase = { collection(name) {
        const collection = database.collection(name);
        return new Proxy(collection, { get(target, method) {
          const original = target[method];
          if (typeof original !== 'function') return original;
          return (...args) => {
            if (name === 'knowledge_sources' && ['find', 'findOne', 'updateOne', 'deleteOne'].includes(method)) args[0] = { ...args[0], officeId };
            if (name === 'knowledge_sources' && method === 'insertOne') args[0] = { ...args[0], officeId };
            const optionIndex = ['updateOne', 'findOneAndUpdate'].includes(method) ? 2 : 1;
            args[optionIndex] = { ...args[optionIndex], session };
            return original.apply(target, args);
          };
        } });
      } };
      const store = createKnowledgeStore({ ...connection, database: scopedDatabase }, { logger, config });
      return operation(store, officeId);
    });
  }
  return {
    list: (actor, query) => scoped(actor, (store) => store.listManagerSources({ query })),
    create: (actor, input) => scoped(actor, async (store, officeId) => ({ ...await store.createManagerDraft(input, { actor }), officeId })),
    get: (actor, id) => scoped(actor, (store) => store.getManagerSource(id)),
    update: (actor, id, input) => scoped(actor, (store) => store.updateManagerDraft(id, input, { actor })),
    versions: (actor, id) => scoped(actor, (store) => store.managerVersions(id)),
    submit: (actor, id, input) => {
      if (!input || Object.keys(input).some((key) => key !== 'expectedRevision')) throw fail(400, 'Provide only the expected source revision.');
      return scoped(actor, (store) => store.submitManagerDraft(id, { actor, expectedRevision: input.expectedRevision }));
    },
  };
}
