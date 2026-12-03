import { validatePermanentRemovalReason } from './permanent-removal-store.mjs';

const fail = (status, message) => Object.assign(new Error(message), { status });
const historyLimit = 1000;
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

// Retains only bounded, non-content version deletion accountability; ambiguous audit records need review.
function deletionHistory(source) {
  const history = source.metadata?.versionDeletionHistory || [];
  const fields = ['versionId', 'version', 'deletedBy', 'deletedAt'];
  if (!Array.isArray(history) || history.length > historyLimit || history.some((event) => !event ||
      Object.keys(event).some((field) => !fields.includes(field)) || !uuid.test(event.versionId) || !uuid.test(event.deletedBy) ||
      !Number.isInteger(event.version) || event.version < 1 || typeof event.deletedAt !== 'string' || !Number.isFinite(Date.parse(event.deletedAt)))) return null;
  return history;
}

// Requires affirmative private-draft evidence; uncertain legacy/publication/submission history stays protected.
export function isPrivateDraft(source, { trashed = false } = {}) {
  return Boolean(source && source.officeId && source.sourceType === 'office_verified_information' &&
    source.draftStatus === 'draft' && source.verificationStatus === 'pending_verification' && source.isActive === false &&
    source.version === 0 && uuid.test(source.draftVersion) && source.activeVersion == null && source.publication == null && source.permanentRemoval == null &&
    !source.contentHash && !source.submittedAt && !source.submittedBy && !source.metadata?.verifiedAt && !source.metadata?.verifiedBy &&
    (source.metadata?.publicationHistory == null || (Array.isArray(source.metadata.publicationHistory) && source.metadata.publicationHistory.length === 0)) &&
    (trashed ? typeof source.deletedAt === 'string' && Number.isFinite(Date.parse(source.deletedAt)) : source.deletedAt == null));
}

// Only versions created as private drafts can be erased; unknown or submitted states fail closed.
function privateVersion(version) {
  return uuid.test(version._id) && version.isActive === false && ['draft', 'archived_draft'].includes(version.verificationStatus) &&
    !version.submittedAt && !version.submittedBy && !version.publication && !version.publicationGeneration &&
    !version.publishedAt && !version.publishedBy && Number.isInteger(version.version) && version.version > 0;
}

// Computes safe UI capabilities from the same stored relationships used by the deletion transaction.
export async function draftDeletionCapabilities(database, source, { trashed = false } = {}) {
  if (!isPrivateDraft(source, { trashed })) return null;
  const versions = await database.collection('knowledge_versions').find({ sourceId: source._id }, { projection: { content: 0, file: 0, metadata: 0 } }).limit(historyLimit + 1).toArray();
  const chunks = await database.collection('knowledge_chunks').find({ sourceId: source._id }, { projection: { content: 0, embedding: 0 } }).limit(historyLimit + 1).toArray();
  const ids = new Set(versions.map((version) => version._id));
  if (!versions.length || versions.length > historyLimit || chunks.length > historyLimit || !ids.has(source.draftVersion) ||
      !versions.every(privateVersion) || chunks.some((chunk) => !ids.has(chunk.versionId) || chunk.publicationGeneration != null || chunk.isActive === true || chunk.verificationStatus === 'verified')) return null;
  const history = deletionHistory(source);
  if (!history) return null;
  return { versions, deletableIds: history.length >= historyLimit ? [] : versions.filter((version) => version._id !== source.draftVersion &&
    !chunks.some((chunk) => chunk.versionId === version._id) && !history.some((event) => event.versionId === version._id)).map((version) => version._id) };
}

// Validates minimal deletion preconditions without accepting ownership, replacement content or audit actors.
function validateRequest(input, { trash = false } = {}) {
  const fields = trash ? ['expectedRevision', 'confirmed', 'reason'] : ['expectedRevision', 'confirmed'];
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some((key) => !fields.includes(key))) throw fail(400, 'Provide only the required draft deletion fields.');
  if (input.confirmed !== true) throw fail(400, 'Explicit irreversible deletion confirmation is required.');
  if (!Number.isInteger(input.expectedRevision) || input.expectedRevision < 0) throw fail(409, 'Refresh the source revision before deletion.');
  if (trash) validatePermanentRemovalReason(input.reason);
}

// Runs behind the verified Office wrapper in one transaction, preserving rollback and source revision ordering.
export function createDraftDeletionStore(database, { actor, now = () => new Date() }) {
  const sources = database.collection('knowledge_sources');

  // Resolves the Office-bound source and proves it has no protected publication or submission history.
  async function eligibleSource(id, input, trash) {
    validateRequest(input, { trash });
    const source = await sources.findOne({ _id: String(id) });
    if (!source || source.permanentRemoval) throw fail(404, 'Source not found.');
    if (source.revision !== input.expectedRevision) throw fail(409, 'The source changed. Refresh before deletion.');
    const capabilities = await draftDeletionCapabilities(database, source, { trashed: trash });
    if (!capabilities) throw fail(409, 'Only provably private, never-published and never-submitted drafts may use this deletion operation. Protected or oversized history requires a separate review.');
    return { source, capabilities };
  }

  return {
    // Deletes exactly one unreferenced historical draft snapshot and records no removed content.
    async version(id, versionId, input) {
      const { source, capabilities } = await eligibleSource(id, input, false);
      const version = capabilities.versions.find((item) => item._id === String(versionId));
      if (!version) throw fail(404, 'Version not found.');
      if (!capabilities.deletableIds.includes(version._id)) throw fail(409, 'Current, indexed or lifecycle-referenced versions cannot be deleted.');
      const deletedAt = now().toISOString();
      const result = await database.collection('knowledge_versions').deleteOne({ _id: version._id, sourceId: source._id });
      if (result.deletedCount !== 1) throw fail(409, 'The version changed. Refresh before continuing.');
      const updated = await sources.updateOne({ _id: source._id, revision: input.expectedRevision }, {
        $set: { lastUpdated: deletedAt, 'metadata.versionDeletionHistory': [...(source.metadata?.versionDeletionHistory || []), { versionId: version._id, version: version.version, deletedBy: actor.id, deletedAt }] },
        $inc: { revision: 1 },
      });
      if (!updated.matchedCount) throw fail(409, 'The source changed during deletion. Refresh before continuing.');
      return { sourceId: source._id, versionId: version._id, revision: source.revision + 1 };
    },
    // Removes a never-published Trash draft and all linked draft-only content, retaining a minimal tombstone.
    async trash(id, input) {
      const { source } = await eligibleSource(id, input, true);
      for (const name of ['knowledge_versions', 'knowledge_chunks']) {
        const collection = database.collection(name);
        await collection.deleteMany({ sourceId: source._id });
        if (await collection.findOne({ sourceId: source._id })) throw fail(503, 'Draft cleanup did not finish. No deletion was committed.');
      }
      const removal = { state: 'complete', kind: 'private_draft', removedBy: actor.id, removedAt: now().toISOString(), reason: input.reason };
      const versionDeletions = deletionHistory(source);
      if (versionDeletions.length) removal.versionDeletions = versionDeletions;
      const result = await sources.replaceOne({ _id: source._id, revision: input.expectedRevision }, { _id: source._id, officeId: source.officeId, revision: source.revision + 1, permanentRemoval: removal });
      if (!result.matchedCount) throw fail(409, 'The draft changed during deletion. Refresh before continuing.');
      return { sourceId: source._id, officeId: source.officeId, ...removal };
    },
  };
}
