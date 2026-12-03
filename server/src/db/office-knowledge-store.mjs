import { createKnowledgeStore } from './knowledge-store.mjs';
import { assignmentTransaction } from './assignment-store.mjs';
import { createPublicationStore } from './publication-store.mjs';
import { createPermanentRemovalStore } from './permanent-removal-store.mjs';
import { createDraftDeletionStore } from './draft-deletion-store.mjs';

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
      const active = await database.collection('officeAssignments').find({ userId: actor.id, status: 'active' }, { session }).limit(2).toArray();
      if (active.length > 1) throw fail(409, 'Office assignment conflict. Ask the Admin to reconcile active assignments.');
      const assignment = active[0];
      if (!assignment) throw fail(403, 'No Active Office Assignment. Ask the Admin to assign an active Office.');
      const occupants = await database.collection('officeAssignments').find({ officeId: assignment.officeId, status: 'active' }, { session }).limit(2).toArray();
      if (occupants.length !== 1) throw fail(409, 'Office assignment conflict. Ask the Admin to reconcile active assignments.');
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
            if (name === 'knowledge_sources' && ['find', 'findOne', 'updateOne', 'replaceOne', 'deleteOne'].includes(method)) args[0] = { ...args[0], officeId };
            if (name === 'knowledge_sources' && method === 'insertOne') args[0] = { ...args[0], officeId };
            const optionIndex = ['updateOne', 'findOneAndUpdate', 'replaceOne'].includes(method) ? 2 : 1;
            args[optionIndex] = { ...args[optionIndex], session };
            return original.apply(target, args);
          };
        } });
      } };
      const store = createKnowledgeStore({ ...connection, database: scopedDatabase }, { logger, config });
      return operation(store, officeId, scopedDatabase);
    });
  }
  return {
    // Draft deletion stays separate from the published-source revocation and cleanup workflow.
    deleteDraftVersion: (actor, id, versionId, input) => scoped(actor, (store, officeId, database) => createDraftDeletionStore(database, { actor }).version(id, versionId, input)),
    deleteTrashDraft: (actor, id, input) => scoped(actor, (store, officeId, database) => createDraftDeletionStore(database, { actor }).trash(id, input)),
    // Reauthorizes cleanup after a committed revocation; failed cleanup remains safely pending.
    async permanentDelete(actor, id, input) {
      const revision = await scoped(actor, (store, officeId, database) => createPermanentRemovalStore(database, { actor }).revoke(id, input));
      try {
        return await scoped(actor, (store, officeId, database) => createPermanentRemovalStore(database, { actor }).complete(id, { ...input, expectedRevision: revision }));
      } catch (error) {
        throw fail(error.status === 403 || error.status === 409 || error.status === 410 ? error.status : 503, 'Retrieval was revoked, but permanent cleanup was not confirmed complete. Refresh Office and sources, inspect pending removal, and explicitly retry only with current authorization.');
      }
    },
    publication: (actor, id, action, input) => scoped(actor, async (store, officeId, database) => {
      const publication = createPublicationStore(database, { actor });
      if (!['publish', 'unpublish', 'revise'].includes(action)) throw fail(400, 'Invalid publication action.');
      await publication[action](id, input);
      return store.getManagerSource(id);
    }),
    trashList: (actor) => scoped(actor, (store) => store.listManagerTrash()),
    trashGet: (actor, id) => scoped(actor, (store) => store.getManagerTrash(id)),
    trash: (actor, id, input) => scoped(actor, (store) => store.setManagerTrash(id, input, { actor })),
    untrash: (actor, id, input) => scoped(actor, (store) => store.setManagerTrash(id, input, { actor, restore: true })),
    list: (actor, query) => scoped(actor, (store) => store.listManagerSources({ query })),
    create: (actor, input) => scoped(actor, async (store, officeId) => ({ ...await store.createManagerDraft(input, { actor }), officeId })),
    get: (actor, id) => scoped(actor, (store) => store.getManagerSource(id)),
    update: (actor, id, input) => scoped(actor, (store) => store.updateManagerDraft(id, input, { actor })),
    versions: (actor, id) => scoped(actor, (store) => store.managerVersions(id)),
    version: (actor, id, versionId) => scoped(actor, (store) => store.managerVersion(id, versionId)),
    restore: async (actor, id, versionId, input) => {
      if (!input || Array.isArray(input) || Object.keys(input).some((key) => key !== 'expectedRevision')) throw fail(400, 'Provide only the expected source revision.');
      return scoped(actor, (store) => store.restoreManagerVersion(id, versionId, { actor, expectedRevision: input.expectedRevision }));
    },
    submit: (actor, id, input) => {
      if (!input || Object.keys(input).some((key) => key !== 'expectedRevision')) throw fail(400, 'Provide only the expected source revision.');
      return scoped(actor, (store) => store.submitManagerDraft(id, { actor, expectedRevision: input.expectedRevision }));
    },
  };
}
