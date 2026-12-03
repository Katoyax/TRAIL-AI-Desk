const fail = (status, message) => Object.assign(new Error(message), { status });
const reasons = new Set(['invalid_information', 'unauthorized_information', 'officially_withdrawn']);

// Limits removal reasons to accountability categories without retaining deleted content in free text.
export function validatePermanentRemovalReason(reason) {
  if (!reasons.has(reason)) throw fail(400, 'Choose invalid information, unauthorized information, or officially withdrawn. Do not copy source content into the reason.');
}

// Accepts only concurrency preconditions, a non-content reason category and irreversible confirmation.
function validateRemoval(input) {
  const fields = ['expectedRevision', 'expectedPublicationGeneration', 'reason', 'confirmed'];
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some((key) => !fields.includes(key))) throw fail(400, 'Provide only the required permanent removal fields.');
  if (input.confirmed !== true) throw fail(400, 'Explicit irreversible permanent deletion confirmation is required.');
  validatePermanentRemovalReason(input.reason);
  if (!Number.isInteger(input.expectedRevision) || input.expectedRevision < 0 || typeof input.expectedPublicationGeneration !== 'string' || !input.expectedPublicationGeneration) throw fail(409, 'Refresh the source revision and publication generation before removal.');
}

// Runs only with the verified Office database/session supplied by the Office authorization wrapper.
export function createPermanentRemovalStore(database, { actor, now = () => new Date() }) {
  const sources = database.collection('knowledge_sources');

  // Checks the exact stored publication; legacy/unassigned/private drafts are not implicitly enrolled.
  async function sourceFor(id, input) {
    validateRemoval(input);
    const source = await sources.findOne({ _id: String(id) });
    if (!source) throw fail(404, 'Source not found.');
    if (source.permanentRemoval?.state === 'complete') throw fail(410, 'This source has already been permanently removed.');
    if (source.revision !== input.expectedRevision) throw fail(409, 'The source changed. Refresh before permanent removal.');
    if (source.publication?.generation !== input.expectedPublicationGeneration) throw fail(409, 'The publication generation changed. Refresh before permanent removal.');
    if (source.deletedAt || source.sourceType !== 'office_verified_information' || !source.officeId || !['published', 'unpublished'].includes(source.publication?.state) || !source.activeVersion || source.publication.versionId !== source.activeVersion) throw fail(409, 'Only eligible Office-published or unpublished knowledge may be permanently removed. Draft Trash and unrelated legacy sources are excluded.');
    if (source.permanentRemoval && (source.permanentRemoval.state !== 'pending' || source.permanentRemoval.reason !== input.reason)) throw fail(409, 'Refresh the pending removal and retain its recorded reason.');
    return source;
  }

  return {
    // Commits revocation separately so a later cleanup rollback cannot restore retrieval eligibility.
    async revoke(id, input) {
      const source = await sourceFor(id, input);
      if (source.permanentRemoval?.state === 'pending') return source.revision;
      const timestamp = now().toISOString();
      const result = await sources.updateOne({ _id: source._id, revision: source.revision, 'publication.generation': input.expectedPublicationGeneration }, {
        $set: { isActive: false, 'publication.state': 'unpublished', permanentRemoval: { state: 'pending', requestedBy: actor.id, requestedAt: timestamp, reason: input.reason, generation: input.expectedPublicationGeneration } },
        $inc: { revision: 1 },
      });
      if (!result.matchedCount) throw fail(409, 'The source changed while removal was being authorized. Refresh before continuing.');
      return source.revision + 1;
    },
    // Erases every source-linked version/chunk and replaces the source with an allowlisted audit tombstone.
    async complete(id, input) {
      const source = await sourceFor(id, input);
      if (source.permanentRemoval?.state !== 'pending') throw fail(409, 'Retrieval must be revoked before permanent cleanup.');
      for (const name of ['knowledge_chunks', 'knowledge_versions']) {
        const collection = database.collection(name);
        await collection.deleteMany({ sourceId: source._id });
        if (await collection.findOne({ sourceId: source._id })) throw fail(503, 'Required source content cleanup did not finish.');
      }
      const removedAt = now().toISOString();
      const removal = { state: 'complete', removedBy: actor.id, removedAt, reason: source.permanentRemoval.reason, generation: source.permanentRemoval.generation,
        ...(source.permanentRemoval.requestedBy !== actor.id ? { requestedBy: source.permanentRemoval.requestedBy } : {}) };
      const tombstone = { _id: source._id, officeId: source.officeId, revision: source.revision + 1, permanentRemoval: removal };
      const result = await sources.replaceOne({ _id: source._id, revision: source.revision, 'permanentRemoval.state': 'pending' }, tombstone);
      if (!result.matchedCount) throw fail(409, 'The pending removal changed. Refresh before continuing.');
      return { sourceId: source._id, officeId: source.officeId, ...removal };
    },
  };
}
