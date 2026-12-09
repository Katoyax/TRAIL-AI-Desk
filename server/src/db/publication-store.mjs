import { randomUUID } from 'node:crypto';
import { cleanText, contentHash } from '../ingestion/extract.mjs';
import { prepareChunks } from '../ingestion/refresh.mjs';
import { validateManagerDraft } from './knowledge-store.mjs';
import { validateAnnouncement } from '../announcements.mjs';

const fail = (status, message) => Object.assign(new Error(message), { status });

// Validates only transition preconditions; content and ownership always come from stored records.
function validateTransition(input, fields) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some((key) => !fields.includes(key))) throw fail(400, 'Only supported publication transition fields may be supplied.');
  if (!Number.isInteger(input.expectedRevision) || input.expectedRevision < 0) throw fail(409, 'Refresh the source before continuing.');
  if (input.confirmed !== true) throw fail(400, 'Explicit confirmation is required.');
}

// Operates only through the Office-scoped database/session supplied by createOfficeKnowledgeStore.
export function createPublicationStore(database, { actor, now = () => new Date() }) {
  const sources = database.collection('knowledge_sources');
  const versions = database.collection('knowledge_versions');
  const chunks = database.collection('knowledge_chunks');

  // Rechecks the stored source and revision before any staged chunk or lifecycle write.
  async function sourceFor(id, input) {
    const source = await sources.findOne({ _id: String(id) });
    if (!source || source.deletedAt) throw fail(404, 'Source not found.');
    if (source.permanentRemoval) throw fail(409, 'Permanent removal has revoked this source. Publication and revision are blocked.');
    if (source.sourceType !== 'office_verified_information') throw fail(409, 'This source format is not supported by Office publication.');
    if (!['pending_verification', 'verified'].includes(source.verificationStatus)) throw fail(409, 'This source is in a protected lifecycle state and cannot use publication transitions.');
    if (source.revision !== input.expectedRevision) throw fail(409, 'The source changed. Refresh before continuing.');
    return source;
  }

  // Retains exact actor/version/generation history without overwriting submission or authorship evidence.
  function historyFor(source, event) {
    const history = source.metadata?.publicationHistory || [];
    if (!Array.isArray(history) || history.length >= (event.action === 'unpublished' ? 1000 : 999)) throw fail(409, 'Publication history requires an authorized retention review.');
    return [...history, event];
  }

  // Uses source CAS inside the same transaction as chunk preparation and parent authorization locks.
  async function save(source, patch) {
    const result = await sources.updateOne({ _id: source._id, revision: source.revision }, { $set: patch, $inc: { revision: 1 } });
    if (!result.matchedCount) throw fail(409, 'The source changed during publication. Refresh before continuing.');
  }

  return {
    // Indexes the exact saved snapshot locally and activates it only after all chunk writes succeed.
    async publish(id, input) {
      validateTransition(input, ['expectedRevision', 'versionId', 'confirmed']);
      const source = await sourceFor(id, input);
      if (!['draft', 'pending_review'].includes(source.draftStatus) || typeof input.versionId !== 'string' || input.versionId !== source.draftVersion) throw fail(409, 'Select the current saved draft version before publishing.');
      if (source.publication?.state === 'published' && source.activeVersion === input.versionId) throw fail(409, 'This saved version is already published.');
      const version = await versions.findOne({ _id: input.versionId, sourceId: source._id });
      if (!version || !version.metadata?.title || !version.metadata?.issuingOffice || !version.metadata?.supportingReferenceUrl) throw fail(409, 'This version lacks saved provenance. Return to draft, correct it and save a new version before publishing.');
      const { metadata, content } = validateManagerDraft({ ...version.metadata, content: version.content });
      validateAnnouncement(metadata, { publishing: true, now: now() });
      if (content.length < 20) throw fail(400, 'Publication requires at least 20 characters of saved content.');
      if (version.contentHash !== contentHash(content)) throw fail(409, 'The saved version content failed its integrity check.');
      // Local lexical indexing uses the existing chunker; no provider or asynchronous Atlas index is required.
      const prepared = await prepareChunks(content);
      if (!prepared.length) throw fail(503, 'Publication indexing produced no usable chunks.');
      const generation = randomUUID(); const timestamp = now().toISOString();
      // The existing unique (versionId, index) index is retained. Reuse a complete immutable
      // index generation when explicitly republishing the same saved version after unpublishing.
      const existing = await chunks.find({ sourceId: source._id, versionId: version._id }).limit(prepared.length + 1).toArray();
      let indexGeneration = generation;
      if (existing.length) {
        indexGeneration = existing[0].publicationGeneration;
        if (!indexGeneration || existing.length !== prepared.length || prepared.some((chunk) => !existing.some((item) => item.index === chunk.index && item.content === chunk.content && item.publicationGeneration === indexGeneration))) throw fail(503, 'The retained version index is incomplete. Publication was not activated.');
      }
      const rows = prepared.map((chunk) => ({ ...chunk, _id: randomUUID(), sourceId: source._id, versionId: version._id, version: version.version,
        publicationGeneration: indexGeneration, title: metadata.title, category: metadata.category, keywords: metadata.keywords || [], embeddingModel: null }));
      if (!existing.length) {
        const inserted = await chunks.insertMany(rows);
        if (inserted.insertedCount !== rows.length) throw fail(503, 'Publication indexing did not finish.');
      }
      const stored = await chunks.find({ sourceId: source._id, versionId: version._id, publicationGeneration: indexGeneration }).limit(rows.length + 1).toArray();
      if (stored.length !== rows.length || rows.some((row) => !stored.some((item) => item.content === row.content && item.index === row.index))) throw fail(503, 'Publication indexing could not be verified.');
      await save(source, { activeVersion: version._id, version: version.version, contentHash: version.contentHash, isActive: true, verificationStatus: 'verified',
        draftStatus: '', draftVersion: null, lastUpdated: timestamp,
        publication: { state: 'published', versionId: version._id, generation, indexGeneration, publishedBy: actor.id, publishedAt: timestamp, chunkCount: rows.length },
        'metadata.publicationHistory': historyFor(source, { action: 'published', actorId: actor.id, at: timestamp, versionId: version._id, generation, revision: source.revision + 1, previousState: source.draftStatus }),
      });
    },
    // Revokes eligibility without deleting chunks, so cleanup cannot remove a later generation.
    async unpublish(id, input) {
      validateTransition(input, ['expectedRevision', 'confirmed', 'reason']);
      const reason = typeof input.reason === 'string' ? cleanText(input.reason) : '';
      if (!reason || reason.length > 1000) throw fail(400, 'Provide an unpublication reason of 1 to 1,000 characters.');
      const source = await sourceFor(id, input);
      if (!source.isActive || !source.activeVersion || source.verificationStatus !== 'verified' || (source.publication && (source.publication.state !== 'published' || source.publication.versionId !== source.activeVersion))) throw fail(409, 'No active Office publication is available to unpublish.');
      const timestamp = now().toISOString();
      const publication = source.publication || { versionId: source.activeVersion, generation: `legacy:${source.activeVersion}` };
      await save(source, { isActive: false, draftStatus: source.draftStatus === 'pending_review' ? 'pending_review' : 'draft', draftVersion: source.draftVersion || source.activeVersion, lastUpdated: timestamp,
        publication: { ...publication, state: 'unpublished', unpublishedBy: actor.id, unpublishedAt: timestamp, reason },
        'metadata.publicationHistory': historyFor(source, { action: 'unpublished', actorId: actor.id, at: timestamp, reason, versionId: source.activeVersion, generation: publication.generation, revision: source.revision + 1 }),
      });
    },
    // Explicitly opens pending or published saved content for correction without mutating that version.
    async revise(id, input) {
      validateTransition(input, ['expectedRevision', 'confirmed']);
      const source = await sourceFor(id, input);
      if (!['pending_review', ''].includes(source.draftStatus || '') || !(source.draftVersion || source.activeVersion)) throw fail(409, 'This source is not awaiting a draft transition.');
      const timestamp = now().toISOString();
      await save(source, { draftStatus: 'draft', draftVersion: source.draftVersion || source.activeVersion, lastUpdated: timestamp,
        'metadata.publicationHistory': historyFor(source, { action: 'returned_to_draft', actorId: actor.id, at: timestamp, versionId: source.draftVersion || source.activeVersion, revision: source.revision + 1, previousState: source.draftStatus }),
      });
    },
  };
}
