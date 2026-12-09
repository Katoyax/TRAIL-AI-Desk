import { createKnowledgeStore } from './knowledge-store.mjs';
import { assignmentTransaction } from './assignment-store.mjs';
import { createPublicationStore } from './publication-store.mjs';
import { createPermanentRemovalStore } from './permanent-removal-store.mjs';
import { createDraftDeletionStore } from './draft-deletion-store.mjs';
import { isAnnouncement } from '../announcements.mjs';
import { knowledgeContentType } from '../content-types.mjs';

const fail = (status, message) => Object.assign(new Error(message), { status });

// Runs Manager operations under a verified Office snapshot and shared parent write locks.
export function createOfficeKnowledgeStore(connection, { logger, config = {}, now = () => new Date() } = {}) {
  async function scoped(actor, operation, { id, announcement = false, all = false } = {}) {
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
      let sourceCollections = all ? ['knowledge_sources', 'announcements'] : [announcement ? 'announcements' : 'knowledge_sources'];
      // Resolve existing identity inside the same Office transaction; old records are never moved implicitly.
      if (id !== undefined) {
        const filter = { _id: String(id), officeId };
        const ordinary = await database.collection('knowledge_sources').findOne(filter, { session });
        const notice = await database.collection('announcements').findOne(filter, { session });
        // Shared versions require globally distinct source IDs, even when the conflicting root belongs to another Office.
        if ((ordinary && await database.collection('announcements').findOne({ _id: String(id) }, { session })) ||
            (notice && await database.collection('knowledge_sources').findOne({ _id: String(id) }, { session }))) throw fail(409, 'Source storage conflict. Ask the Admin to reconcile this record.');
        sourceCollections = [notice ? 'announcements' : 'knowledge_sources'];
      }
      const results = [];
      for (const sourceCollection of sourceCollections) {
        // Bind every legacy store operation to this transaction and Office without accepting client ownership.
        const scopedDatabase = { collection(name) {
          const collection = database.collection(name === 'knowledge_sources' ? sourceCollection : name);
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
        const store = createKnowledgeStore({ ...connection, database: scopedDatabase, includeAnnouncements: false }, { logger, config, now });
        results.push(await operation(store, officeId, scopedDatabase));
      }
      if (!all) return results[0];
      const combined = results.flat();
      if (new Set(combined.map((item) => item.id)).size !== combined.length) throw fail(409, 'Source storage conflict. Ask the Admin to reconcile this record.');
      return combined.sort((left, right) => String(right.deletedAt || right.lastUpdated || '').localeCompare(String(left.deletedAt || left.lastUpdated || '')) || left.id.localeCompare(right.id)).slice(0, 100);
    });
  }
  // Office authorship is derived from the verified assignment, never a client-supplied office name.
  async function officeInput(input, officeId, database, current) {
    if (!isAnnouncement(input) && !isAnnouncement(current) && knowledgeContentType(input) !== 'university_information' && knowledgeContentType(current) !== 'university_information') return input;
    const office = await database.collection('offices').findOne({ id: officeId, active: true });
    if (!office?.name) throw fail(409, 'The assigned Office needs an official name before creating public information.');
    return { ...input, issuingOffice: office.name };
  }
  return {
    // Draft deletion stays separate from the published-source revocation and cleanup workflow.
    deleteDraftVersion: (actor, id, versionId, input) => scoped(actor, (store, officeId, database) => createDraftDeletionStore(database, { actor }).version(id, versionId, input), { id }),
    deleteTrashDraft: (actor, id, input) => scoped(actor, (store, officeId, database) => createDraftDeletionStore(database, { actor }).trash(id, input), { id }),
    // Reauthorizes cleanup after a committed revocation; failed cleanup remains safely pending.
    async permanentDelete(actor, id, input) {
      const revision = await scoped(actor, (store, officeId, database) => createPermanentRemovalStore(database, { actor }).revoke(id, input), { id });
      try {
        return await scoped(actor, (store, officeId, database) => createPermanentRemovalStore(database, { actor }).complete(id, { ...input, expectedRevision: revision }), { id });
      } catch (error) {
        throw fail(error.status === 403 || error.status === 409 || error.status === 410 ? error.status : 503, 'Retrieval was revoked, but permanent cleanup was not confirmed complete. Refresh Office and sources, inspect pending removal, and explicitly retry only with current authorization.');
      }
    },
    publication: (actor, id, action, input) => scoped(actor, async (store, officeId, database) => {
      const publication = createPublicationStore(database, { actor, now });
      if (!['publish', 'unpublish', 'revise'].includes(action)) throw fail(400, 'Invalid publication action.');
      await publication[action](id, input);
      return store.getManagerSource(id);
    }, { id }),
    trashList: (actor) => scoped(actor, (store) => store.listManagerTrash(), { all: true }),
    trashGet: (actor, id) => scoped(actor, (store) => store.getManagerTrash(id), { id }),
    trash: (actor, id, input) => scoped(actor, (store) => store.setManagerTrash(id, input, { actor }), { id }),
    untrash: (actor, id, input) => scoped(actor, (store) => store.setManagerTrash(id, input, { actor, restore: true }), { id }),
    list: (actor, query) => scoped(actor, (store) => store.listManagerSources({ query }), { all: true }),
    create: (actor, input) => scoped(actor, async (store, officeId, database) => ({ ...await store.createManagerDraft(await officeInput(input, officeId, database), { actor }), officeId }), { announcement: isAnnouncement(input) }),
    get: (actor, id) => scoped(actor, (store) => store.getManagerSource(id), { id }),
    update: (actor, id, input) => scoped(actor, async (store, officeId, database) => store.updateManagerDraft(id, await officeInput(input, officeId, database, await store.getManagerSource(id)), { actor }), { id }),
    versions: (actor, id) => scoped(actor, (store) => store.managerVersions(id), { id }),
    version: (actor, id, versionId) => scoped(actor, (store) => store.managerVersion(id, versionId), { id }),
    restore: async (actor, id, versionId, input) => {
      if (!input || Array.isArray(input) || Object.keys(input).some((key) => key !== 'expectedRevision')) throw fail(400, 'Provide only the expected source revision.');
      return scoped(actor, (store) => store.restoreManagerVersion(id, versionId, { actor, expectedRevision: input.expectedRevision }), { id });
    },
    submit: (actor, id, input) => {
      if (!input || Object.keys(input).some((key) => key !== 'expectedRevision')) throw fail(400, 'Provide only the expected source revision.');
      return scoped(actor, (store) => store.submitManagerDraft(id, { actor, expectedRevision: input.expectedRevision }), { id });
    },
  };
}
