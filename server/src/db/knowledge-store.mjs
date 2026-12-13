import { randomUUID } from 'node:crypto';
import { draftDeletionCapabilities } from './draft-deletion-store.mjs';
import { demoKnowledgeEnabled } from '../config.mjs';
import { Buffer } from 'node:buffer';
import { demoKnowledge, isUsableKnowledgeRecord, toPublicKnowledge, SOURCE_TYPES } from '../knowledge.mjs';
import { cleanText, contentHash, decodeUpload, extractText } from '../ingestion/extract.mjs';
import { DEFAULT_ALLOWED_DOMAINS, fetchOfficialSource, validateSourceUrl } from '../ingestion/safe-fetch.mjs';
import { createSourceRefresher, prepareChunks } from '../ingestion/refresh.mjs';
import { hasTopicMatch, wordRoot } from '../rag/retrieval.mjs';
import { ANNOUNCEMENT_TOPICS, announcementEligible, isAnnouncement, manilaDate, validateAnnouncement } from '../announcements.mjs';
import { CONTENT_TYPES, UNIVERSITY_CATEGORIES, knowledgeContentType } from '../content-types.mjs';

const problem = (message, status = 400) => Object.assign(new Error(message), { status });
const dateFields = ['dateIssued', 'datePublished', 'effectiveFrom', 'effectiveTo'];
const textFields = ['title', 'documentTitle', 'documentNumber', 'issuingOffice', 'category'];
const allowedPatchFields = new Set([...textFields, ...dateFields, 'keywords', 'announcementTopic', 'contentType']);
const managerDraftFields = new Set([
  'sourceType', 'title', 'documentTitle', 'documentNumber', 'issuingOffice', 'category',
  ...dateFields, 'keywords', 'content', 'supportingReferenceUrl', 'expectedRevision', 'announcementTopic', 'contentType',
]);

function validDate(value) {
  if (typeof value !== 'string' || value.length > 40) return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2}))?$/.exec(value);
  if (!match) return false;
  const [, year, month, day, hours, minutes, seconds] = match;
  if (+month < 1 || +month > 12 || +day < 1 || +day > new Date(Date.UTC(+year, +month, 0)).getUTCDate()) return false;
  if (hours !== undefined && (+hours > 23 || +minutes > 59 || +seconds > 59)) return false;
  return Number.isFinite(Date.parse(value));
}

function validateEffectiveRange(metadata) {
  if (metadata.effectiveFrom && metadata.effectiveTo && Date.parse(metadata.effectiveFrom) > Date.parse(metadata.effectiveTo)) throw problem('Effective end date must be on or after the start date.');
}

// Validates saved provenance and content destinations without granting publication eligibility.
export function validateSourceMetadata(input, { partial = false } = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw problem('Source metadata must be an object.');
  const output = {};
  for (const field of textFields) {
    if (input[field] === undefined) continue;
    if (typeof input[field] !== 'string' || input[field].length > 300) throw problem(`${field} must be text of at most 300 characters.`);
    output[field] = cleanText(input[field]);
  }
  if (!partial && !(output.documentTitle || output.title)) throw problem('A document title is required.');
  if (output.documentTitle) output.title = output.documentTitle;
  else if (output.title) output.documentTitle = output.title;
  if (!partial || input.category !== undefined) output.category ||= 'University information';
  if (input.contentType !== undefined) {
    if (!CONTENT_TYPES.includes(input.contentType)) throw problem('Choose Knowledge Base or University Information as the content type.');
    output.contentType = input.contentType;
  }
  if (output.contentType && isAnnouncement(output)) throw problem('Announcements use their separate workspace and storage.');
  if (output.contentType === 'university_information' && output.category !== undefined &&
      !UNIVERSITY_CATEGORIES.some((category) => category.toLowerCase() === output.category.toLowerCase())) {
    throw problem('University Information requires About USTP, Policies, Procedures or Requirements.');
  }
  for (const field of dateFields) {
    if (input[field] === undefined) continue;
    if (input[field] !== '' && !validDate(input[field])) throw problem(`${field} must be an actual YYYY-MM-DD date or ISO timestamp.`);
    output[field] = input[field];
  }
  validateEffectiveRange(output);
  if (input.announcementTopic !== undefined) {
    if (input.announcementTopic !== '' && !ANNOUNCEMENT_TOPICS.includes(input.announcementTopic)) throw problem('Choose a supported announcement topic.');
    output.announcementTopic = input.announcementTopic;
  }
  if (isAnnouncement(output)) {
    output.category = 'Announcements';
    validateAnnouncement(output, { partial });
    if (!partial && !ANNOUNCEMENT_TOPICS.includes(output.announcementTopic)) throw problem('Choose an announcement topic before saving.');
  }
  if (input.keywords !== undefined) {
    if (!Array.isArray(input.keywords) || input.keywords.length > 40 || input.keywords.some((word) => typeof word !== 'string' || word.length > 100)) throw problem('Keywords must contain at most 40 short text values.');
    output.keywords = input.keywords.map(cleanText).filter(Boolean);
  }
  return output;
}

function actorId(actor) {
  const id = typeof actor === 'string' ? actor : actor?.id || actor?._id || actor?.email;
  if (!id || !String(id).trim()) throw problem('An authenticated reviewer is required.', 403);
  return String(id).slice(0, 200);
}

// Validates the deliberately narrow manual-entry format used for unapproved manager drafts.
export function validateManagerDraft(input, { partial = false } = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw problem('Knowledge source details must be an object.');
  if (Object.keys(input).some((key) => !managerDraftFields.has(key))) throw problem('Only supported knowledge source fields may be submitted.');
  if ((!partial || input.sourceType !== undefined) && input.sourceType !== 'office_verified_information') {
    throw problem('This workflow currently supports office-verified information only.');
  }
  const metadataInput = Object.fromEntries(
    [...allowedPatchFields].filter((key) => input[key] !== undefined).map((key) => [key, input[key]]),
  );
  const metadata = validateSourceMetadata(metadataInput, { partial });
  if (!partial && !metadata.issuingOffice) throw problem('The issuing office is required.');
  let supportingReferenceUrl;
  if (!partial || input.supportingReferenceUrl !== undefined) {
    supportingReferenceUrl = validateSourceUrl(input.supportingReferenceUrl, { allowedDomains: DEFAULT_ALLOWED_DOMAINS }).href;
  }
  let content;
  if (!partial || input.content !== undefined) {
    content = cleanText(input.content);
    if (content.length < 5 || content.length > 750_000) {
      throw problem('Draft content must contain 5 to 750,000 characters of readable text.');
    }
  }
  return { metadata, supportingReferenceUrl, content };
}

function tokens(text) { return [...new Set((String(text || '').toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []).filter((token) => !['the', 'and', 'are', 'what', 'where', 'how', 'for', 'does', 'can', 'this', 'that', 'with', 'from', 'please'].includes(token)))]; }
// Scores each question word once per field, comparing the same word roots as the demo ranking.
function lexicalScore(query, record) {
  const roots = query.map(wordRoot);
  const fields = [[record.title, 4], [(record.keywords || []).join(' '), 3], [record.category, 1.5], [record.content, 0.5]]
    .map(([text, weight]) => [tokens(text).map(wordRoot), weight]);
  if (!hasTopicMatch(roots, fields.flatMap(([words]) => words))) return 0;
  return roots.reduce((total, root) => total + fields.reduce((score, [words, weight]) => score + (words.includes(root) ? weight : 0), 0), 0);
}
function cosine(left, right) {
  if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length || !left.length) return null;
  let product = 0; let leftSize = 0; let rightSize = 0;
  for (let index = 0; index < left.length; index++) { product += left[index] * right[index]; leftSize += left[index] ** 2; rightSize += right[index] ** 2; }
  return leftSize && rightSize ? product / Math.sqrt(leftSize * rightSize) : null;
}

export function createKnowledgeStore(connection, {
  logger = console, config = process.env, embed, now = () => new Date(), fetchSource, extractSource = extractText,
  allowedDomains = String(config.SOURCE_ALLOWED_DOMAINS || DEFAULT_ALLOWED_DOMAINS.join(',')).split(',').map((value) => value.trim()).filter(Boolean),
  intervalMs = Math.max(60_000, Number(config.SOURCE_REFRESH_INTERVAL_HOURS || 24) * 3_600_000),
} = {}) {
  let databaseAvailable = Boolean(connection?.database);
  const allowDemo = demoKnowledgeEnabled(config);
  let embeddingFunction = embed;
  const database = connection?.database;
  const includeAnnouncements = connection?.includeAnnouncements !== false;
  const locks = new Map();
  const collection = (name) => {
    if (!database) throw problem('MongoDB must be configured and connected for knowledge changes.', 503);
    return database.collection(name);
  };
  const officialFetch = fetchSource || ((url) => fetchOfficialSource(url, { allowedDomains }));

  // Fails closed unless this process explicitly opted into labeled development sample knowledge.
  async function readMongo(work) {
    if (!database) {
      if (allowDemo) return null;
      throw problem('Knowledge storage is unavailable. Please try again later.', 503);
    }
    try { const value = await work(); databaseAvailable = true; return value; }
    catch {
      databaseAvailable = false;
      logger.error('MongoDB knowledge query failed.');
      if (!allowDemo) throw problem('Knowledge storage is unavailable. Please try again later.', 503);
      logger.warn('Explicit development demo mode is returning labeled, read-only sample knowledge.');
      return null;
    }
  }
  async function writeMongo(work) {
    if (!database) throw problem('MongoDB must be configured and connected for knowledge changes.', 503);
    try { const value = await work(); databaseAvailable = true; return value; }
    catch (error) { if (error.status) throw error; databaseAvailable = false; logger.error(`MongoDB knowledge write failed (${error.name || 'Error'}).`); throw problem('The knowledge database could not save this change.', 503); }
  }
  async function locked(id, work) {
    if (locks.has(id)) throw problem('This source is already being processed. Try again shortly.', 409);
    locks.set(id, true);
    try { return await work(); } finally { locks.delete(id); }
  }
  // Reads both source stores without choosing silently between conflicting identities.
  async function rawSource(id) {
    const source = await collection('knowledge_sources').findOne({ _id: String(id) });
    if (!includeAnnouncements) return source;
    const announcement = await collection('announcements').findOne({ _id: String(id) });
    if (source && announcement) throw problem('Source storage conflict. Ask the Admin to reconcile this record.', 409);
    return source || announcement;
  }
  // Keeps dedicated announcements available to catalog and retrieval with bounded reads from each store.
  async function publicSources(filter) {
    const sources = await collection('knowledge_sources').find(filter).limit(500).toArray();
    if (!includeAnnouncements) return sources;
    const announcements = await collection('announcements').find(filter).limit(500).toArray();
    const ids = new Set(sources.map((source) => String(source._id)));
    if (announcements.some((source) => ids.has(String(source._id)))) throw problem('Source storage conflict.', 409);
    return [...sources, ...announcements.filter(isAnnouncement)];
  }
  async function activeVersion(source) { return source?.activeVersion ? collection('knowledge_versions').findOne({ _id: source.activeVersion, sourceId: source._id }) : null; }
  // Legacy verified sources retain their gate; Office publications additionally bind exact generation and version.
  function publicationEligible(source) {
    if (!source || source.permanentRemoval || source.deletedAt || !source.isActive || source.verificationStatus !== 'verified') return false;
    if (!source.publication) return toPublicKnowledge(source).dataStatus === 'verified';
    const publication = source.publication;
    return Boolean(source.officeId && publication.state === 'published' && publication.versionId === source.activeVersion && publication.generation && publication.indexGeneration && publication.publishedBy && Number.isFinite(Date.parse(publication.publishedAt)) &&
      Number.isInteger(publication.chunkCount) && publication.chunkCount > 0);
  }
  // Reuses the RAG source gate, rejecting malformed markers and explicit stale state for public files.
  function documentSourceEligible(source) {
    if (!source || source.isActive !== true || source.active === false ||
        typeof source.activeVersion !== 'string' || !source.activeVersion.trim()) return false;
    if (Object.hasOwn(source, 'publication')) {
      const publication = source.publication;
      if (!publication || typeof publication !== 'object' || Array.isArray(publication) ||
          ![source.officeId, publication.versionId, publication.generation, publication.indexGeneration, publication.publishedBy, publication.publishedAt]
            .every((value) => typeof value === 'string' && value.trim()) ||
          publication.chunkCount > 1500) return false;
    }
    return publicationEligible(source) && !source.lastCheckError &&
      !['stale', 'unavailable'].includes(toPublicKnowledge(source).freshnessStatus);
  }
  // Uses immutable published metadata rather than a newer private draft's fields.
  function publicVersionRecord(source, version, extra = {}) {
    if (!announcementEligible(version?.metadata, now())) return null;
    if (!source.publication) return toPublicKnowledge({ ...version, ...source, ...extra, id: source._id, sourceId: source._id, content: extra.content ?? version?.content ?? '' });
    return toPublicKnowledge({ ...version?.metadata, ...extra, id: source._id, sourceId: source._id,
      sourceType: 'office_verified_information', sourceUrl: version?.metadata?.supportingReferenceUrl || '',
      content: extra.content ?? version?.content ?? '', version: version?.version, isActive: true, verificationStatus: 'verified',
      metadata: { publicationMethod: 'office_manager_publication', publishedBy: source.publication.publishedBy, publishedAt: source.publication.publishedAt },
      publicationGeneration: source.publication.generation, activeVersion: source.activeVersion, lastUpdated: source.publication.publishedAt,
    });
  }
  async function sourceRecord(source, { content = true } = {}) {
    const version = await activeVersion(source);
    if (source.publication) return publicationEligible(source) && version?.sourceId === source._id ? publicVersionRecord(source, version, { content: content ? version?.content || '' : '' }) : null;
    return toPublicKnowledge({ ...version, ...source, id: source._id, sourceId: source._id, content: content ? version?.content || '' : '', fileAvailable: Boolean(version?.file), version: source.version || 0 });
  }
  async function managerSourceRecord(source, { content = false } = {}) {
    // A pending cleanup exposes only the preconditions needed for an explicit authorized retry.
    if (source.permanentRemoval) return {
      id: String(source._id), sourceId: String(source._id), officeId: source.officeId, revision: source.revision,
      title: 'Permanent removal pending', documentTitle: '', documentNumber: '', issuingOffice: '', category: '',
      sourceType: '', supportingReferenceUrl: '', draftStatus: '', verificationStatus: '', isActive: false,
      version: 0, draftVersionNumber: 0, createdAt: '', createdBy: '', lastUpdated: '', submittedAt: '',
      permanentRemoval: { state: source.permanentRemoval.state, reason: source.permanentRemoval.reason, generation: source.permanentRemoval.generation },
      ...(content ? { content: '' } : {}),
    };
    const versionId = source?.draftVersion || source?.activeVersion;
    const version = versionId
      ? await collection('knowledge_versions').findOne({ _id: versionId, sourceId: source._id })
      : null;
    const trashDeletion = content && source.deletedAt ? await draftDeletionCapabilities(database, source, { trashed: true }) : null;
    let announcementStatus;
    if (isAnnouncement(source)) {
      announcementStatus = 'Draft';
      if (source.publication?.state === 'unpublished') announcementStatus = 'Withdrawn';
      else if (source.publication?.state === 'published') {
        const published = source.activeVersion === version?._id ? version : await activeVersion(source);
        const dates = published?.metadata;
        const today = manilaDate(now());
        announcementStatus = !isAnnouncement(dates) ? 'Draft' : announcementEligible(dates, now()) ? 'Current' :
          dates.effectiveTo < today ? 'Expired' : dates.effectiveFrom > today ? 'Scheduled' : 'Dates need correction';
      }
    }
    return {
      id: String(source._id), sourceId: String(source._id), title: source.title || '',
      officeId: source.officeId || null,
      deletedAt: source.deletedAt || null, deletedBy: source.deletedBy || null,
      documentTitle: source.documentTitle || source.title || '', documentNumber: source.documentNumber || '',
      issuingOffice: source.issuingOffice || '', category: source.category || '', sourceType: source.sourceType || '',
      contentType: knowledgeContentType(source),
      dateIssued: source.dateIssued || '', datePublished: source.datePublished || '',
      effectiveFrom: source.effectiveFrom || '', effectiveTo: source.effectiveTo || '',
      announcementTopic: source.announcementTopic || '',
      ...(announcementStatus ? { announcementStatus } : {}),
      keywords: Array.isArray(source.keywords) ? source.keywords : [],
      supportingReferenceUrl: source.supportingReferenceUrl || '',
      verificationStatus: source.verificationStatus || 'pending_verification',
      draftStatus: source.draftStatus || '', isActive: Boolean(source.isActive),
      activeVersion: source.activeVersion || null, draftVersion: source.draftVersion || null,
      publication: source.publication || null,
      ...(content ? { canPermanentlyDeleteDraft: Boolean(trashDeletion), versionDeletionHistory: source.metadata?.versionDeletionHistory || [] } : {}),
      ...(content ? { publicationHistory: source.metadata?.publicationHistory || [] } : {}),
      version: source.version || 0, draftVersionNumber: source.draftVersionNumber || 0,
      revision: source.revision || 0, createdAt: source.createdAt || '', lastUpdated: source.lastUpdated || '',
      createdBy: source.createdBy || '', submittedAt: source.submittedAt || '', submittedBy: source.submittedBy || '',
      ...(content ? { content: version?.content || '' } : {}),
    };
  }
  async function getSource(id) {
    return writeMongo(async () => { const source = await rawSource(id); return source ? sourceRecord(source) : null; });
  }
  async function recordCheck(id, patch, expected) {
    const result = await collection('knowledge_sources').updateOne({ _id: String(id), ...(expected ? { activeVersion: expected.activeVersion ?? null, revision: expected.revision || 0 } : {}) }, { $set: patch });
    if (expected && !result.matchedCount) throw problem('The source changed during its check. Retry to check its current version.', 409);
    return result;
  }

  async function commitVersion(source, { text, contentHash: hash, chunks, checkedAt, nextCheck, fetchedUrl, file }) {
    const versionId = randomUUID();
    const timestamp = now().toISOString();
    const version = (source.version || 0) + 1;
    const inheritedReview = checkedAt && source.verificationStatus === 'verified';
    const versionMetadata = inheritedReview
      ? { ...source.metadata, verificationMethod: 'official_url_refresh', contentVerifiedAt: checkedAt }
      : source.metadata || {};
    const document = {
      _id: versionId, sourceId: source._id, version, content: text, contentHash: hash,
      createdAt: timestamp, lastUpdated: timestamp, isActive: false, verificationStatus: source.verificationStatus,
      metadata: versionMetadata, ...(file ? { file: file.bytes, fileName: file.filename, mimeType: file.mimeType } : {}),
    };
    await collection('knowledge_versions').insertOne(document);
    let safeToCleanStaging = true;
    try {
      if (chunks.length) await collection('knowledge_chunks').insertMany(chunks.map((chunk) => ({
        ...chunk, _id: randomUUID(), sourceId: source._id, versionId, version,
        title: source.title, category: source.category, keywords: source.keywords || [],
        embeddingModel: chunk.embedding ? embeddingFunction?.model || 'configured-embedding-model' : null,
      })));
      const patch = {
        activeVersion: versionId, version, contentHash: hash, lastUpdated: timestamp,
        refreshStatus: checkedAt ? 'updated' : 'indexed', lastCheckError: '',
        ...(checkedAt ? { lastChecked: checkedAt, lastCheckAttempt: checkedAt, nextCheck, lastFetchedUrl: fetchedUrl || source.sourceUrl } : {}),
        ...(inheritedReview ? { 'metadata.verificationMethod': 'official_url_refresh', 'metadata.contentVerifiedAt': checkedAt } : {}),
        ...(file ? { fileAvailable: true, fileName: file.filename, mimeType: file.mimeType } : {}),
      };
      // The single-document pointer swap is authoritative even on standalone
      // MongoDB. Readers gate every chunk against it, including Atlas results.
      // A network error after this write may hide a successful activation.
      // Retain staged data whenever acknowledgement is ambiguous: deleting it
      // could otherwise delete the newly active version.
      safeToCleanStaging = false;
      const activated = await collection('knowledge_sources').updateOne({ _id: source._id, activeVersion: source.activeVersion ?? null, revision: source.revision || 0 }, { $set: patch, $inc: { revision: 1 } });
      if (!activated.matchedCount) { safeToCleanStaging = true; throw problem('The source changed while being indexed. Retry the operation.', 409); }
    } catch (error) {
      if (safeToCleanStaging) {
        await collection('knowledge_chunks').deleteMany({ versionId }).catch(() => {});
        await collection('knowledge_versions').deleteOne({ _id: versionId }).catch(() => {});
      }
      throw error;
    }
    // Activation already committed. Archive markers are bookkeeping; failure
    // cannot roll back or delete newly activated source content.
    await collection('knowledge_versions').updateOne({ _id: versionId }, { $set: { isActive: true } }).catch(() => logger.warn('Version activation bookkeeping needs reconciliation.'));
    if (source.activeVersion) await collection('knowledge_versions').updateOne({ _id: source.activeVersion }, { $set: { isActive: false, verificationStatus: 'archived', archivedAt: timestamp } }).catch(() => logger.warn('Version archive bookkeeping needs reconciliation.'));
  }

  // Filters destinations after resolving active snapshots, so private edits cannot change public routing.
  async function loadRecords({ category, contentType, query, admin = false } = {}) {
    const sources = await publicSources(admin ? {} : { isActive: true, verificationStatus: 'verified' });
    const versions = await collection('knowledge_versions').find({ _id: { $in: sources.map((source) => source.activeVersion).filter(Boolean) } }, { projection: { file: 0 } }).limit(includeAnnouncements ? 1000 : 500).toArray();
    const versionMap = new Map(versions.map((version) => [version._id, version]));
    const modern = sources.filter((source) => admin || publicationEligible(source)).map((source) => {
      const version = versionMap.get(source.activeVersion);
      if (source.publication) return version?.sourceId === source._id ? publicVersionRecord(source, version) : null;
      return toPublicKnowledge({ ...version, ...source, id: source._id, sourceId: source._id, content: version?.content || '', fileAvailable: Boolean(version?.fileName), version: source.version || 0 });
    });
    const legacy = await collection('knowledge').find({ active: { $ne: false }, ...(category ? { category } : {}) }).limit(500).toArray();
    return [...modern.filter(Boolean), ...legacy.filter(isUsableKnowledgeRecord).map(toPublicKnowledge)]
      .filter((item) => (admin || item.dataStatus === 'verified' || item.dataStatus === 'demo_unverified')
        && (admin || announcementEligible(item, now())) && (!contentType || item.contentType === contentType) && (!category || item.category === category) && (!query || `${item.title} ${item.content} ${item.office} ${item.documentNumber}`.toLowerCase().includes(String(query).toLowerCase())));
  }

  const api = {
    get databaseStatus() { return databaseAvailable ? 'connected' : allowDemo ? 'demo-fallback' : 'unavailable'; },
    setEmbeddingFunction(fn) { embeddingFunction = fn; },
    async list(options = {}) {
      if (options.contentType !== undefined && !CONTENT_TYPES.includes(options.contentType)) throw problem('Unsupported content type filter.');
      if (options.admin) return writeMongo(() => loadRecords(options));
      const records = await readMongo(() => loadRecords(options));
      return records ? api.revalidatePublications(records) : demoKnowledge.map(toPublicKnowledge).filter((item) => (!options.contentType || item.contentType === options.contentType) && (!options.category || item.category === options.category));
    },
    async searchDocuments() {
      const records = await readMongo(() => loadRecords());
      return records ? api.revalidatePublications(records.filter((record) => record.dataStatus === 'verified' && record.isActive)) : demoKnowledge.map(toPublicKnowledge);
    },
    async searchChunks(query, { queryEmbedding, embeddingModel, limit = 12 } = {}) {
      const result = await readMongo(async () => {
        const sources = await publicSources({ isActive: true, verificationStatus: 'verified' });
        const verified = sources.filter((source) => publicationEligible(source) && source.activeVersion);
        const publishedVersions = await collection('knowledge_versions').find({ _id: { $in: verified.map((source) => source.activeVersion) } }, { projection: { file: 0 } }).limit(includeAnnouncements ? 1000 : 500).toArray();
        const publishedVersionMap = new Map(publishedVersions.map((version) => [version._id, version]));
        const sourceMap = new Map(verified.map((source) => [String(source._id), source]));
        const queryTokens = tokens(query);
        let chunks = [];
        let atlas = false;
        if (queryEmbedding?.length && config.MONGODB_VECTOR_INDEX) {
          try {
            chunks = await collection('knowledge_chunks').aggregate([
              { $vectorSearch: { index: config.MONGODB_VECTOR_INDEX, path: 'embedding', queryVector: queryEmbedding, numCandidates: Math.max(100, limit * 20), limit: Math.max(30, limit * 3), filter: { versionId: { $in: verified.map((source) => source.activeVersion) }, ...(embeddingModel ? { embeddingModel } : {}) } } },
              { $addFields: { atlasScore: { $meta: 'vectorSearchScore' } } },
            ], { maxTimeMS: 5000 }).toArray();
            atlas = true;
          } catch (error) { logger.warn(`Atlas Vector Search unavailable (${error.name}); using bounded local hybrid retrieval.`); }
        }
        let lexical = [];
        try {
          if (queryTokens.length) lexical = await collection('knowledge_chunks').find({ versionId: { $in: verified.map((source) => source.activeVersion) }, $text: { $search: queryTokens.join(' ') } }, { projection: { lexicalDbScore: { $meta: 'textScore' } } }).sort({ lexicalDbScore: { $meta: 'textScore' } }).limit(Math.max(60, limit * 5)).toArray();
        } catch (error) { logger.warn(`MongoDB text search unavailable (${error.name}); using bounded lexical fallback.`); }
        // Office publications are lexically indexed; asynchronous Atlas visibility must not
        // determine whether their committed chunks can be used by the local scorer.
        if (atlas && verified.some((source) => source.publication)) lexical.push(...await collection('knowledge_chunks').find({ versionId: { $in: verified.filter((source) => source.publication).map((source) => source.activeVersion) } }).limit(1500).toArray());
        if (!atlas) chunks = await collection('knowledge_chunks').find({ versionId: { $in: verified.map((source) => source.activeVersion) } }).limit(1500).toArray();
        const unique = new Map([...chunks, ...lexical].map((chunk) => [String(chunk._id), chunk]));
        const records = [...unique.values()].filter((chunk) => {
          const source = sourceMap.get(String(chunk.sourceId));
          return source?.activeVersion === chunk.versionId && (!source.publication || (chunk.publicationGeneration === source.publication.indexGeneration && publishedVersionMap.get(chunk.versionId)?.sourceId === source._id));
        })
          .map((chunk) => {
            const source = sourceMap.get(String(chunk.sourceId));
            const record = source.publication ? publicVersionRecord(source, publishedVersionMap.get(chunk.versionId), { chunkId: String(chunk._id), content: chunk.content })
              : toPublicKnowledge({ ...chunk, ...source, id: source._id, sourceId: source._id, chunkId: String(chunk._id), content: chunk.content, embedding: chunk.embedding });
            if (!record || !announcementEligible(record, now())) return null;
            return { ...record, lexicalScore: lexicalScore(queryTokens, record), vectorScore: queryEmbedding && chunk.embeddingModel === embeddingModel ? cosine(queryEmbedding, chunk.embedding) : null };
          }).filter(Boolean);
        const legacy = await collection('knowledge').find({ active: { $ne: false } }).limit(500).toArray();
        for (const item of legacy.filter(isUsableKnowledgeRecord).map(toPublicKnowledge).filter((item) => item.dataStatus === 'verified' && item.isActive && announcementEligible(item, now()))) {
          records.push({ ...item, chunkId: `legacy:${item.id}`, lexicalScore: lexicalScore(queryTokens, item), vectorScore: null });
        }
        const lexicalRank = records.filter((item) => item.lexicalScore >= 2.5).sort((left, right) => right.lexicalScore - left.lexicalScore);
        const semanticRank = records.filter((item) => item.vectorScore !== null && item.vectorScore >= Number(config.RETRIEVAL_MIN_COSINE || 0.45)).sort((left, right) => right.vectorScore - left.vectorScore);
        const fused = new Map();
        for (const ranked of [lexicalRank, semanticRank]) ranked.forEach((item, index) => {
          const key = item.chunkId;
          const existing = fused.get(key) || { ...item, score: 0 };
          existing.score += 1 / (60 + index + 1);
          fused.set(key, existing);
        });
        const ranked = [...fused.values()].sort((left, right) => right.score - left.score).slice(0, Math.min(30, limit));
        return { records: await api.revalidatePublications(ranked), mode: semanticRank.length ? (atlas ? 'hybrid-atlas' : 'hybrid-local') : 'lexical' };
      });
      if (result) return result;
      const queryTokens = tokens(query);
      return { records: demoKnowledge.map(toPublicKnowledge).map((record) => ({ ...record, score: lexicalScore(queryTokens, record) })).filter((record) => record.score >= 2.5).sort((a, b) => b.score - a.score).slice(0, limit), mode: 'demo' };
    },
    getSource,
    // Revalidates Office generations at consumption time; stale cached candidates cannot authorize retrieval.
    async revalidatePublications(records) {
      if (!database) return records;
      const output = [];
      for (const record of records) {
        const source = await rawSource(record.sourceId);
        // Older cached legacy candidates may predate an Office publication generation or removal.
        if (!record.publicationGeneration) { if (!source?.permanentRemoval && !source?.publication && announcementEligible(record, now())) output.push(record); continue; }
        if (publicationEligible(source) && source.publication?.generation === record.publicationGeneration && source.activeVersion === record.activeVersion) {
          const version = await collection('knowledge_versions').findOne({ _id: source.activeVersion, sourceId: source._id }, { projection: { metadata: 1, sourceId: 1 } });
          if (version?.sourceId === source._id && announcementEligible(version.metadata, now())) output.push(record);
        }
      }
      return output;
    },
    // Lists genuine source metadata for the protected manager workspace without exposing file bytes.
    async listManagerSources({ query = '' } = {}) {
      return writeMongo(async () => {
        const sources = await collection('knowledge_sources').find({ 'permanentRemoval.state': { $ne: 'complete' }, $or: [{ deletedAt: { $exists: false } }, { deletedAt: null }] }).sort({ lastUpdated: -1 }).limit(500).toArray();
        const normalizedQuery = String(query || '').trim().toLowerCase();
        const filtered = normalizedQuery
          ? sources.filter((source) => `${source.title || ''} ${source.documentNumber || ''} ${source.issuingOffice || ''} ${source.category || ''}`.toLowerCase().includes(normalizedQuery))
          : sources;
        const items = [];
        for (const source of filtered.slice(0, 100)) items.push(await managerSourceRecord(source));
        return items;
      });
    },
    // Returns a protected manager view of one source and its current draft or active content.
    async getManagerSource(id) {
      return writeMongo(async () => {
        const source = await rawSource(id);
        if (!source || source.deletedAt || source.permanentRemoval?.state === 'complete') throw problem('Source not found.', 404);
        return managerSourceRecord(source, { content: true });
      });
    },
    // Creates a non-public manual source draft without generating chunks or external embeddings.
    async createManagerDraft(input, { actor } = {}) {
      const creator = actorId(actor);
      const { metadata, supportingReferenceUrl, content } = validateManagerDraft(input);
      const timestamp = now().toISOString();
      const sourceId = randomUUID();
      const versionId = randomUUID();
      const version = {
        _id: versionId, sourceId, version: 1, content, contentHash: contentHash(content),
        createdAt: timestamp, lastUpdated: timestamp, isActive: false,
        verificationStatus: 'draft', metadata: { ...metadata, sourceType: 'office_verified_information', supportingReferenceUrl }, createdBy: creator,
      };
      const source = {
        _id: sourceId, ...metadata, sourceType: 'office_verified_information', supportingReferenceUrl,
        verificationStatus: 'pending_verification', draftStatus: 'draft', isActive: false,
        activeVersion: null, draftVersion: versionId, version: 0, draftVersionNumber: 1, revision: 0,
        createdAt: timestamp, lastUpdated: timestamp, createdBy: creator, metadata: {},
        keywords: metadata.keywords || [],
      };
      return writeMongo(async () => {
        await collection('knowledge_versions').insertOne(version);
        try { await collection('knowledge_sources').insertOne(source); }
        catch (error) {
          await collection('knowledge_versions').deleteOne({ _id: versionId }).catch(() => {});
          throw error;
        }
        return managerSourceRecord(source, { content: true });
      });
    },
    // Saves a draft after the Office wrapper has verified current assignment authority.
    async updateManagerDraft(id, input, { actor, preserveHistory = false } = {}) {
      const editor = actorId(actor);
      if (!Number.isInteger(input?.expectedRevision) || input.expectedRevision < 0) {
        throw problem('Reload the source before saving changes.', 409);
      }
      const { metadata, supportingReferenceUrl, content } = validateManagerDraft(input, { partial: true });
      return locked(`manager-draft:${id}`, () => writeMongo(async () => {
        const source = await rawSource(id);
        if (!source || source.deletedAt || source.permanentRemoval) throw problem('Source not found.', 404);
        if (source.draftStatus !== 'draft') throw problem('Only an editable draft may be changed.', 409);
        if (source.revision !== input.expectedRevision) throw problem('The source changed. Reload it before saving.', 409);
        if (isAnnouncement(source) && metadata.category !== undefined && !isAnnouncement(metadata)) throw problem('An announcement must retain its Announcements category.');
        const baseVersionId = source.draftVersion || source.activeVersion;
        const baseVersion = baseVersionId
          ? await collection('knowledge_versions').findOne({ _id: baseVersionId, sourceId: source._id })
          : null;
        if (!baseVersion) throw problem('The source has no editable content version.', 409);
        const mergedMetadata = validateSourceMetadata({
          ...Object.fromEntries([...allowedPatchFields].filter((key) => source[key] !== undefined).map((key) => [key, source[key]])),
          ...metadata,
        });
        validateAnnouncement(mergedMetadata);
        if (!mergedMetadata.issuingOffice) throw problem('The issuing office is required.');
        const nextReference = supportingReferenceUrl || source.supportingReferenceUrl;
        if (!nextReference) throw problem('An independent official supporting reference is required.');
        const nextContent = content ?? baseVersion.content;
        if (!nextContent || cleanText(nextContent).length < 5) throw problem('Draft content must contain at least 5 characters after trimming whitespace.');
        const timestamp = now().toISOString();
        const versionId = randomUUID();
        const nextVersion = Math.max(source.version || 0, source.draftVersionNumber || 0) + 1;
        await collection('knowledge_versions').insertOne({
          _id: versionId, sourceId: source._id, version: nextVersion, content: nextContent,
          contentHash: contentHash(nextContent), createdAt: timestamp, lastUpdated: timestamp,
          isActive: false, verificationStatus: 'draft', metadata: { ...mergedMetadata, sourceType: 'office_verified_information', supportingReferenceUrl: nextReference }, createdBy: editor,
        });
        const updated = await collection('knowledge_sources').updateOne(
          { _id: source._id, revision: source.revision || 0 },
          { $set: {
            ...mergedMetadata, sourceType: 'office_verified_information', supportingReferenceUrl: nextReference,
            draftVersion: versionId, draftVersionNumber: nextVersion, draftStatus: 'draft',
            lastUpdated: timestamp, updatedBy: editor,
          }, $inc: { revision: 1 } },
        );
        if (!updated.matchedCount) {
          await collection('knowledge_versions').deleteOne({ _id: versionId }).catch(() => {});
          throw problem('The source changed while it was being saved. Reload it and try again.', 409);
        }
        if (!preserveHistory && source.draftVersion && source.draftVersion !== source.activeVersion) {
          await collection('knowledge_versions').updateOne(
            { _id: source.draftVersion },
            { $set: { verificationStatus: 'archived_draft', archivedAt: timestamp } },
          ).catch(() => logger.warn('Draft version archive bookkeeping needs reconciliation.'));
        }
        const saved = await rawSource(id);
        return managerSourceRecord(saved, { content: true });
      }));
    },
    // Submits an Office-authorized draft without approving or publishing it.
    async submitManagerDraft(id, { actor, expectedRevision } = {}) {
      const submitter = actorId(actor);
      if (!Number.isInteger(expectedRevision) || expectedRevision < 0) throw problem('Reload the source before submitting it.', 409);
      return locked(`manager-submit:${id}`, () => writeMongo(async () => {
        const source = await rawSource(id);
        if (!source || source.deletedAt || source.permanentRemoval) throw problem('Source not found.', 404);
        if (source.draftStatus === 'pending_review') return managerSourceRecord(source, { content: true });
        if (source.draftStatus !== 'draft' || !source.draftVersion) throw problem('Only a complete draft may be submitted.', 409);
        if (source.revision !== expectedRevision) throw problem('The source changed. Reload it before submitting.', 409);
        // Submission readiness is stricter than saving a private draft.
        const draft = await collection('knowledge_versions').findOne({ _id: source.draftVersion, sourceId: source._id });
        if (!draft || cleanText(draft.content).length < 20) throw problem('Submit for Review requires at least 20 characters of saved content after trimming whitespace.');
        const timestamp = now().toISOString();
        const updated = await collection('knowledge_sources').updateOne(
          { _id: source._id, revision: source.revision || 0, draftStatus: 'draft' },
          { $set: { draftStatus: 'pending_review', submittedAt: timestamp, submittedBy: submitter, lastUpdated: timestamp }, $inc: { revision: 1 } },
        );
        if (!updated.matchedCount) throw problem('The draft was already submitted or changed. Reload it before continuing.', 409);
        await collection('knowledge_versions').updateOne(
          { _id: source.draftVersion, sourceId: source._id },
          { $set: { verificationStatus: 'pending_review', submittedAt: timestamp, submittedBy: submitter } },
        ).catch(() => logger.warn('Submitted version bookkeeping needs reconciliation.'));
        const submitted = await rawSource(id);
        return managerSourceRecord(submitted, { content: true });
      }));
    },
    // Reads saved version fields only after resolving the Office-scoped source.
    async managerVersion(id, versionId) {
      return writeMongo(async () => {
        const source = await rawSource(id);
        if (!source || source.permanentRemoval) throw problem('Source not found.', 404);
        const version = await collection('knowledge_versions').findOne({ _id: String(versionId), sourceId: source._id });
        if (!version) throw problem('Version not found.', 404);
        const metadata = Object.fromEntries([...allowedPatchFields, 'sourceType', 'supportingReferenceUrl']
          .filter((key) => version.metadata?.[key] !== undefined).map((key) => [key, version.metadata[key]]));
        return { id: String(version._id), version: version.version, content: version.content || '', metadata,
          createdAt: version.createdAt, createdBy: version.createdBy || '', verificationStatus: version.verificationStatus || 'draft',
          isDraft: version._id === source.draftVersion, isActive: Boolean(source.isActive) && version._id === source.activeVersion,
          restorable: metadata.sourceType === 'office_verified_information' && Boolean(metadata.title && metadata.issuingOffice && metadata.supportingReferenceUrl) &&
            (!isAnnouncement(metadata) || ANNOUNCEMENT_TOPICS.includes(metadata.announcementTopic)) };
      });
    },
    // Copies saved provenance into a new draft in the caller's coordinated Office transaction.
    async restoreManagerVersion(id, versionId, { actor, expectedRevision } = {}) {
      const source = await rawSource(id);
      if (!source || source.deletedAt || source.permanentRemoval) throw problem('Source not found.', 404);
      actorId(actor);
      if (source.draftStatus !== 'draft') throw problem('Only an editable draft may be restored.', 409);
      const version = await this.managerVersion(id, versionId);
      if (!version.restorable) throw problem('This historical version lacks a saved provenance snapshot and cannot be restored safely.', 409);
      const defaults = Object.fromEntries([...textFields, ...dateFields].map((key) => [key, '']));
      const type = knowledgeContentType(version.metadata);
      if (type === 'unknown') throw problem('This historical version has an unsupported content type.', 409);
      // Restore the snapshot's destination, including category-based compatibility for older versions.
      return this.updateManagerDraft(id, { ...defaults, keywords: [], ...version.metadata, ...(CONTENT_TYPES.includes(type) ? { contentType: type } : {}), content: version.content, expectedRevision }, { actor, preserveHistory: true });
    },
    // Returns source version history without exposing file bytes or version content.
    async managerVersions(id) {
      return writeMongo(async () => {
        const source = await rawSource(id);
        if (!source || source.permanentRemoval?.state === 'complete') throw problem('Source not found.', 404);
        if (source.permanentRemoval) return [];
        const deletion = await draftDeletionCapabilities(database, source);
        const versions = await collection('knowledge_versions').find(
          { sourceId: String(id) }, { projection: { file: 0, content: 0 } },
        ).sort({ version: -1 }).limit(100).toArray();
        return versions.map((version) => ({
          id: String(version._id), version: version.version,
          isActive: Boolean(source.isActive) && version._id === source.activeVersion, isDraft: version._id === source.draftVersion,
          contentHash: version.contentHash, createdAt: version.createdAt,
          verificationStatus: version.verificationStatus || 'draft', createdBy: version.createdBy || '',
          deletable: Boolean(deletion?.deletableIds.includes(version._id)),
        }));
      });
    },
    // Lists retained drafts in the transaction's verified Office scope, regardless of creator.
    async listManagerTrash() {
      return writeMongo(async () => {
        const sources = await collection('knowledge_sources').find({ deletedAt: { $exists: true, $ne: null } }).sort({ deletedAt: -1, _id: 1 }).limit(100).toArray();
        return Promise.all(sources.map((source) => managerSourceRecord(source)));
      });
    },
    // Reads a deleted draft without reopening ordinary editing endpoints.
    async getManagerTrash(id) {
      const source = await rawSource(id);
      if (!source?.deletedAt || source.permanentRemoval) throw problem('Source not found.', 404);
      return managerSourceRecord(source, { content: true });
    },
    // Changes only deletion metadata and revision; the Office wrapper supplies the atomic transaction.
    async setManagerTrash(id, input, { actor, restore = false } = {}) {
      if (!input || Array.isArray(input) || Object.keys(input).some((key) => key !== 'expectedRevision')) throw problem('Provide only the expected source revision.');
      if (!Number.isInteger(input.expectedRevision) || input.expectedRevision < 0) throw problem('Reload the source before continuing.', 409);
      return writeMongo(async () => {
        const source = await rawSource(id);
        if (!source || source.permanentRemoval) throw problem('Source not found.', 404);
        const who = actorId(actor);
        if (source.draftStatus !== 'draft' || !source.draftVersion || source.activeVersion || source.isActive || source.version > 0 || source.verificationStatus !== 'pending_verification') throw problem('Only private, unpublished drafts may use Trash.', 409);
        if (Boolean(source.deletedAt) !== restore || source.revision !== input.expectedRevision) throw problem('The draft changed. Refresh before continuing.', 409);
        const history = source.metadata?.trashHistory || [];
        if (!Array.isArray(history) || history.length >= (restore ? 1000 : 999)) throw problem('Trash history requires administrative retention review.', 409);
        const timestamp = now().toISOString();
        const result = await collection('knowledge_sources').updateOne({ _id: source._id, revision: input.expectedRevision }, {
          $set: { deletedAt: restore ? null : timestamp, deletedBy: restore ? null : who, lastUpdated: timestamp,
            'metadata.trashHistory': [...history, { action: restore ? 'restored' : 'trashed', actorId: who, at: timestamp, revision: input.expectedRevision + 1 }] },
          $inc: { revision: 1 },
        });
        if (!result.matchedCount) throw problem('The draft changed. Refresh before continuing.', 409);
        return managerSourceRecord(await rawSource(id), { content: true });
      });
    },
    async createSource(input, { actor } = {}) {
      const reviewer = actorId(actor);
      collection('knowledge_sources');
      const metadata = validateSourceMetadata(input);
      if (!SOURCE_TYPES.includes(input.sourceType)) throw problem('Choose a supported source type.');
      if (input.sourceUrl && !['official_webpage', 'official_pdf'].includes(input.sourceType)) throw problem('Uploaded documents and office information must not invent a public source URL.');
      let text; let file; let checkedAt; let nextCheck; let fetchedUrl;
      if (['official_webpage', 'official_pdf'].includes(input.sourceType)) {
        const url = validateSourceUrl(input.sourceUrl, { allowedDomains });
        const fetched = await officialFetch(url.href);
        const extracted = await extractSource(fetched.bytes, fetched.contentType);
        text = extracted.text;
        checkedAt = now().toISOString(); nextCheck = new Date(Date.parse(checkedAt) + intervalMs).toISOString(); fetchedUrl = fetched.sourceUrl;
        if (input.sourceType === 'official_pdf' && fetched.contentType !== 'application/pdf') throw problem('An official PDF source must return a PDF document.');
      } else if (input.upload) {
        file = decodeUpload(input.upload);
        text = (await extractSource(file.bytes, file.mimeType)).text;
      } else {
        if (input.sourceType === 'uploaded_document') throw problem('Choose a PDF or text file to upload.');
        text = cleanText(input.content);
        if (text.length < 20 || text.length > 750_000) throw problem('Office information must contain 20 to 750,000 characters of readable text.');
      }
      const chunks = await prepareChunks(text, { embed: embeddingFunction });
      const timestamp = now().toISOString();
      const source = {
        _id: randomUUID(), ...metadata, sourceType: input.sourceType,
        ...(input.sourceUrl ? { sourceUrl: validateSourceUrl(input.sourceUrl, { allowedDomains }).href } : {}),
        verificationStatus: 'pending_verification', isActive: true, activeVersion: null, version: 0, revision: 0,
        createdAt: timestamp, createdBy: reviewer, metadata: {}, keywords: metadata.keywords || [],
      };
      return writeMongo(async () => {
        await collection('knowledge_sources').insertOne(source);
        try { await commitVersion(source, { text, contentHash: contentHash(text), chunks, checkedAt, nextCheck, fetchedUrl, file }); }
        catch (error) { await recordCheck(source._id, { refreshStatus: 'failed', lastCheckError: 'Initial indexing did not finish. Add the source again or retry refresh.' }).catch(() => {}); throw error; }
        return getSource(source._id);
      });
    },
    async updateSourceMetadata(id, patch, { actor } = {}) {
      const reviewer = actorId(actor);
      if (!patch || typeof patch !== 'object' || Object.keys(patch).some((key) => !allowedPatchFields.has(key))) throw problem('Only source metadata fields can be edited.');
      const values = validateSourceMetadata(patch, { partial: true });
      return writeMongo(async () => {
        const source = await rawSource(id);
        if (!source) throw problem('Source not found. Legacy records must be re-ingested before editing.', 404);
        validateEffectiveRange({ ...source, ...values });
        const result = await collection('knowledge_sources').updateOne({ _id: String(id), revision: source.revision || 0 }, {
          $set: { ...values, lastUpdated: now().toISOString(), updatedBy: reviewer, verificationStatus: 'pending_verification' },
          $unset: { 'metadata.verifiedAt': '', 'metadata.verifiedBy': '', 'metadata.verificationMethod': '', 'metadata.contentVerifiedAt': '' }, $inc: { revision: 1 },
        });
        if (!result.matchedCount) throw problem('The source changed during editing. Reload it and try again.', 409);
        return getSource(id);
      });
    },
    async verifySource(id, { actor, expectedVersion, expectedRevision } = {}) {
      const reviewer = actorId(actor);
      return writeMongo(async () => {
        const source = await rawSource(id);
        if (!source?.activeVersion) throw problem('A source must finish indexing before verification.', 400);
        if (expectedVersion !== undefined && (!Number.isInteger(expectedVersion) || expectedVersion !== source.version)) throw problem('The source version changed. Review the current content before verifying it.', 409);
        if (expectedRevision !== undefined && (!Number.isInteger(expectedRevision) || expectedRevision !== source.revision)) throw problem('The source metadata changed. Review the current metadata before verifying it.', 409);
        const timestamp = now().toISOString();
        const reviewMetadata = { 'metadata.verifiedAt': timestamp, 'metadata.verifiedBy': reviewer, 'metadata.verificationMethod': 'admin_review', 'metadata.contentVerifiedAt': timestamp };
        const verified = await collection('knowledge_sources').updateOne({ _id: source._id, activeVersion: source.activeVersion, revision: source.revision || 0 }, { $set: { verificationStatus: 'verified', isActive: true, ...reviewMetadata }, $inc: { revision: 1 } });
        if (!verified.matchedCount) throw problem('The source changed during verification. Review the current version and try again.', 409);
        await collection('knowledge_versions').updateOne({ _id: source.activeVersion }, { $set: { verificationStatus: 'verified', ...reviewMetadata } }).catch(() => logger.warn('Version verification bookkeeping needs reconciliation.'));
        return getSource(id);
      });
    },
    async unverifySource(id, { actor } = {}) {
      actorId(actor);
      return writeMongo(async () => {
        const result = await collection('knowledge_sources').updateOne({ _id: String(id) }, { $set: { verificationStatus: 'pending_verification' }, $unset: { 'metadata.verifiedAt': '', 'metadata.verifiedBy': '', 'metadata.verificationMethod': '', 'metadata.contentVerifiedAt': '' }, $inc: { revision: 1 } });
        if (!result.matchedCount) throw problem('Source not found.', 404);
        return getSource(id);
      });
    },
    async archiveSource(id, { actor } = {}) {
      actorId(actor);
      return writeMongo(async () => {
        const result = await collection('knowledge_sources').updateOne({ _id: String(id) }, { $set: { verificationStatus: 'archived', isActive: false, archivedAt: now().toISOString() }, $inc: { revision: 1 } });
        if (!result.matchedCount) throw problem('Source not found.', 404);
        return getSource(id);
      });
    },
    async versions(id) {
      return writeMongo(async () => {
        const source = await rawSource(id);
        if (!source) throw problem('Source not found.', 404);
        const versions = await collection('knowledge_versions').find({ sourceId: String(id) }, { projection: { file: 0, content: 0 } }).sort({ version: -1 }).limit(100).toArray();
        return versions.map((version) => ({ id: String(version._id), version: version.version, isActive: version._id === source.activeVersion, contentHash: version.contentHash, createdAt: version.createdAt, verificationStatus: version._id === source.activeVersion ? source.verificationStatus : 'archived' }));
      });
    },
    // Loads only the public version, then rechecks authoritative eligibility before returning its bytes.
    async getDocumentFile(id) {
      if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(id)) throw problem('Document not found.', 404);
      return writeMongo(async () => {
        const source = await rawSource(id);
        if (!documentSourceEligible(source)) throw problem('Document not found.', 404);
        const version = await activeVersion(source);
        if (!version?.file || !announcementEligible(source.publication ? version.metadata : { ...source, ...version.metadata }, now()) || version._id !== source.activeVersion || version.sourceId !== source._id ||
            typeof version.fileName !== 'string' || !version.fileName || typeof version.mimeType !== 'string' || !version.mimeType) {
          throw problem('Document not found.', 404);
        }
        const bytes = Buffer.isBuffer(version.file) ? version.file : Buffer.from(version.file.buffer || version.file.value());
        if (!bytes.length) throw problem('Document not found.', 404);
        if (source.publication) {
          // Match the committed index generation, which can differ from the release generation on republish.
          // Bound this check by the existing 1500-row retrieval convention and reject incomplete index sets.
          const publication = source.publication;
          const chunks = await collection('knowledge_chunks').find({ sourceId: source._id, versionId: version._id,
            publicationGeneration: publication.indexGeneration }, { projection: { index: 1 } }).limit(publication.chunkCount + 1).toArray();
          if (chunks.length !== publication.chunkCount || new Set(chunks.map((chunk) => chunk.index)).size !== chunks.length ||
              chunks.some((chunk) => !Number.isInteger(chunk.index) || chunk.index < 0 || chunk.index >= chunks.length)) {
            throw problem('Document not found.', 404);
          }
        }
        // The HTTP route writes immediately after this read; revocation cannot be atomic with network delivery.
        const current = await rawSource(id);
        if (!documentSourceEligible(current) || !announcementEligible(source.publication ? version.metadata : { ...current, ...version.metadata }, now()) || current.activeVersion !== version._id ||
            current.publication?.generation !== source.publication?.generation ||
            current.publication?.indexGeneration !== source.publication?.indexGeneration ||
            current.publication?.chunkCount !== source.publication?.chunkCount) {
          throw problem('Document not found.', 404);
        }
        return { bytes, mimeType: version.mimeType, filename: version.fileName };
      });
    },
    async refreshSource(id) {
      return locked(String(id), () => writeMongo(async () => {
        const refresher = createSourceRefresher({
          repository: { getSource: rawSource, recordCheck, commitVersion }, fetchSource: officialFetch, extractSource,
          embed: embeddingFunction, now, intervalMs,
        });
        const result = await refresher(id);
        return { ...result, source: result.source ? await sourceRecord(result.source) : null };
      }));
    },
    async refreshDueSources() {
      if (!database) return [];
      const due = await collection('knowledge_sources').find({
        isActive: true, verificationStatus: 'verified', sourceType: { $in: ['official_webpage', 'official_pdf'] },
        $or: [{ nextCheck: { $lte: now().toISOString() } }, { nextCheck: { $exists: false } }],
      }).limit(30).toArray();
      const results = [];
      for (const source of due) { try { results.push(await api.refreshSource(source._id)); } catch (error) { logger.warn(`Scheduled source check failed (${error.name}).`); } }
      return results;
    },
    async freshnessSummary() {
      const value = await readMongo(async () => {
        const sources = await collection('knowledge_sources').find({ isActive: true, verificationStatus: 'verified', sourceType: { $in: ['official_webpage', 'official_pdf'] } }).limit(500).toArray();
        const checked = sources.filter((source) => toPublicKnowledge(source).dataStatus === 'verified' && source.lastChecked && !Number.isNaN(Date.parse(source.lastChecked)));
        return {
          lastChecked: checked.map((source) => source.lastChecked).sort().at(-1) || null,
          sourcesChecked: checked.map((source) => ({ id: String(source._id), title: source.title, category: source.category, sourceUrl: source.lastFetchedUrl || source.sourceUrl, lastChecked: source.lastChecked, lastCheckError: source.lastCheckError || '', lastAttemptedAt: source.lastCheckAttempt || '', nextCheck: source.nextCheck || '', freshnessStatus: toPublicKnowledge(source).freshnessStatus })),
          coverage: 'Only the listed URLs were checked. This does not cover all official announcements or university channels.',
        };
      });
      return value || { lastChecked: null, sourcesChecked: [], coverage: 'No successful official URL checks are available.' };
    },
  };
  return api;
}
