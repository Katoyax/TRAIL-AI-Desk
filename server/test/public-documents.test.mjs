import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createApiServer } from '../src/app.mjs';
import { createKnowledgeStore } from '../src/db/knowledge-store.mjs';
import { createOfficeKnowledgeStore } from '../src/db/office-knowledge-store.mjs';
import { createMemoryKnowledgeConnection, seedManagerOffice } from './helpers/memory-knowledge.mjs';

const logger = { error() {}, warn() {}, info() {} };
const content = 'TEST ONLY: Synthetic document requirements for isolated download testing.';
const privateContent = 'TEST ONLY: Private unsaved-for-publication document content.';
const filename = 'synthetic-document.txt';

// Uses real legacy verification or Office publication with existing file fields on isolated saved versions.
async function setup(t, { officePublication = false } = {}) {
  const connection = createMemoryKnowledgeConnection();
  const store = createKnowledgeStore(connection, { logger, config: {} });
  const actor = { id: randomUUID(), role: 'knowledge_manager' };
  let manager, saved;
  if (officePublication) {
    seedManagerOffice(connection, actor);
    manager = createOfficeKnowledgeStore(connection, { logger });
    const draft = await manager.create(actor, { sourceType: 'office_verified_information', title: 'Synthetic document requirements',
      issuingOffice: 'TEST Office', supportingReferenceUrl: 'https://www.ustp.edu.ph/', content });
    saved = await manager.publication(actor, draft.id, 'publish', { expectedRevision: draft.revision, versionId: draft.draftVersion, confirmed: true });
    // Manager forms do not upload files; this fixture exercises the retained version-file representation only.
    Object.assign(connection.collections.get('knowledge_versions').find((version) => version._id === saved.activeVersion),
      { file: Buffer.from(content), fileName: filename, mimeType: 'text/plain' });
  } else {
    const draft = await store.createSource({ sourceType: 'uploaded_document', title: 'Synthetic document requirements', issuingOffice: 'TEST Office',
      upload: { filename, mimeType: 'text/plain', data: Buffer.from(content).toString('base64') } }, { actor });
    saved = await store.verifySource(draft.id, { actor });
  }
  const source = connection.collections.get('knowledge_sources').find((item) => item._id === saved.id);
  const version = connection.collections.get('knowledge_versions').find((item) => item._id === source.activeVersion);
  const server = createApiServer({ knowledgeStore: store, connection, logger, config: {}, aiConfig: {} });
  server.listen(0, '127.0.0.1'); await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;
  return { connection, store, manager, actor, saved, source, version, base,
    download: (suffix = '') => fetch(base + '/api/documents/' + source._id + suffix) };
}

// All inaccessible records use a content-free public error rather than exposing lifecycle or file details.
async function denied(response) {
  assert.equal(response.status, 404);
  const body = await response.json();
  assert.deepEqual(Object.keys(body), ['error']);
  for (const secret of [content, privateContent, filename]) assert.equal(JSON.stringify(body).includes(secret), false);
}

// Forces a state change after a version read, before the download's final eligibility check.
function afterFileRead(fixture, change) {
  const collection = fixture.connection.database.collection.bind(fixture.connection.database);
  fixture.connection.database.collection = (name) => {
    const result = collection(name);
    if (name === 'knowledge_versions') {
      const read = result.findOne;
      result.findOne = async (...args) => { const version = await read(...args); change(); return version; };
    }
    return result;
  };
}

test('eligible legacy documents retain anonymous browser citation links and safe download headers', async (t) => {
  const f = await setup(t);
  const catalog = await (await fetch(f.base + '/api/knowledge')).json();
  assert.equal(catalog.items[0].viewUrl, '/api/documents/' + f.source._id);
  const response = await fetch(new URL(catalog.items[0].viewUrl, f.base));
  assert.equal(response.status, 200); assert.equal(await response.text(), content);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('content-type'), 'text/plain');
  assert.match(response.headers.get('content-disposition'), /^attachment;/);
  assert.match(response.headers.get('content-security-policy'), /sandbox/);
});

test('an eligible Office publication binds its download to the exact committed version and index', async (t) => {
  const f = await setup(t, { officePublication: true });
  const response = await f.download(); assert.equal(response.status, 200); assert.equal(await response.text(), content);
  assert.equal(f.source.publication.versionId, f.version._id);
});

test('an explicitly unpublished marker denies a document even when stale active and verified flags remain', async (t) => {
  const f = await setup(t);
  f.source.publication = { state: 'unpublished', versionId: f.version._id, generation: randomUUID() };
  assert.equal(f.source.isActive, true); assert.equal(f.source.verificationStatus, 'verified');
  await denied(await f.download('?admin=true'));
});

test('malformed and incomplete publication states fail closed instead of falling back to legacy verification', async (t) => {
  const f = await setup(t);
  const publication = { state: 'published', versionId: f.version._id, generation: randomUUID(), indexGeneration: randomUUID(),
    publishedBy: f.actor.id, publishedAt: new Date().toISOString(), chunkCount: 1 };
  f.source.officeId = randomUUID();
  for (const value of [null, false, '', 0, [], 'published', {},
    ...['draft', 'pending_review', 'indexing', 'failed', 'unpublished'].map((state) => ({ ...publication, state })),
    ...['versionId', 'generation', 'indexGeneration', 'publishedBy', 'publishedAt'].map((field) => ({ ...publication, [field]: '' })),
    ...['generation', 'indexGeneration', 'publishedBy'].map((field) => ({ ...publication, [field]: 42 })),
    { ...publication, publishedAt: 'invalid' }, { ...publication, chunkCount: '1' }, { ...publication, chunkCount: 0 },
    { ...publication, chunkCount: 1501 }]) {
    f.source.publication = value; await denied(await f.download());
  }
});

test('pending and complete permanent removal deny retained document bytes even with stale eligibility flags', async (t) => {
  const f = await setup(t);
  for (const state of ['pending', 'complete']) {
    f.source.permanentRemoval = { state, actorId: f.actor.id };
    await denied(await f.download());
  }
  assert.equal(f.version.file.toString(), content);
});

test('private drafts and pending-review sources cannot disclose attached document content', async (t) => {
  const f = await setup(t);
  for (const draftStatus of ['draft', 'pending_review']) {
    Object.assign(f.source, { draftStatus, draftVersion: f.version._id, activeVersion: null, isActive: false, verificationStatus: 'pending_verification' });
    await denied(await f.download());
  }
});

test('Trash metadata blocks downloads even when legacy verified flags are inconsistent', async (t) => {
  const f = await setup(t);
  f.source.deletedAt = new Date().toISOString(); f.source.deletedBy = f.actor.id;
  await denied(await f.download());
});

test('stale, cross-source or incomplete publication indexes cannot authorize a document download', async (t) => {
  const f = await setup(t, { officePublication: true });
  const chunks = f.connection.collections.get('knowledge_chunks');
  const original = structuredClone(chunks);
  for (const change of [
    () => { chunks[0].publicationGeneration = randomUUID(); },
    () => { chunks[0].sourceId = randomUUID(); },
    () => { chunks[0].versionId = randomUUID(); },
    () => { chunks[0].index = 1; },
    () => { f.source.publication.chunkCount = 2; },
    () => { chunks.splice(0); },
  ]) {
    chunks.splice(0, chunks.length, ...structuredClone(original)); f.source.publication.chunkCount = 1;
    change(); await denied(await f.download());
  }
});

test('incorrect published-version pointers, missing versions and wrong source linkage are denied', async (t) => {
  const f = await setup(t, { officePublication: true });
  const id = f.version._id;
  f.source.publication.versionId = randomUUID(); await denied(await f.download());
  f.source.publication.versionId = id;
  f.source.activeVersion = randomUUID(); f.source.publication.versionId = f.source.activeVersion;
  await denied(await f.download());
  f.source.activeVersion = id; f.source.publication.versionId = id;
  f.version.sourceId = randomUUID(); await denied(await f.download());
});

test('a private revision cannot replace the file served from an eligible published version', async (t) => {
  const f = await setup(t, { officePublication: true });
  const draftId = randomUUID();
  f.connection.collections.get('knowledge_versions').push({ _id: draftId, sourceId: f.source._id, version: 2,
    file: Buffer.from(privateContent), fileName: 'private.txt', mimeType: 'text/plain', content: privateContent });
  f.source.draftVersion = draftId; f.source.draftStatus = 'draft';
  const response = await f.download('?versionId=' + draftId);
  assert.equal(response.status, 200); assert.equal(await response.text(), content);
  delete f.version.file;
  await denied(await f.download('?versionId=' + draftId));
});

test('revocation and pointer changes during file loading reject cached bytes before delivery', async (t) => {
  for (const change of [
    (f) => { f.source.isActive = false; },
    (f) => { f.source.verificationStatus = 'pending_verification'; },
    (f) => { f.source.deletedAt = new Date().toISOString(); },
    (f) => { f.source.permanentRemoval = { state: 'pending' }; },
    (f) => { f.source.activeVersion = randomUUID(); },
    (f) => { f.source.publication = { state: 'unpublished' }; },
  ]) {
    const f = await setup(t); afterFileRead(f, () => change(f));
    await denied(await f.download());
  }
});

test('publication generation, index generation or index-size replacement rejects the old file snapshot', async (t) => {
  for (const field of ['generation', 'indexGeneration', 'chunkCount']) {
    const f = await setup(t, { officePublication: true });
    afterFileRead(f, () => { f.source.publication[field] = field === 'chunkCount' ? 2 : randomUUID(); });
    await denied(await f.download());
  }
});

test('explicit stale, unavailable and outdated source state blocks downloads without inventing age expiry', async (t) => {
  const f = await setup(t);
  for (const patch of [{ freshnessStatus: 'stale' }, { freshnessStatus: 'unavailable' }, { lastCheckError: 'Synthetic check failure' },
    { verificationStatus: 'outdated' }, { verificationStatus: 'archived' }, { isActive: 'true' }]) {
    const original = structuredClone(f.source); Object.assign(f.source, patch);
    await denied(await f.download());
    for (const key of Object.keys(f.source)) delete f.source[key]; Object.assign(f.source, original);
  }
  f.source.metadata.verifiedAt = '2020-01-01T00:00:00Z';
  assert.equal((await f.download()).status, 200);
});

test('malformed document identifiers are rejected without a database lookup or private errors', async (t) => {
  const f = await setup(t);
  f.connection.database.collection = () => { throw new Error('Malformed IDs must not reach storage'); };
  for (const id of ['%20', '%00', '%2Fprivate', 'a'.repeat(101), 'id.json', '$ne', '../private']) {
    await denied(await fetch(f.base + '/api/documents/' + id));
  }
  await denied(await fetch(f.base + '/api/documents/'));
});

test('database failure during final document verification returns a sanitized error without file bytes', async (t) => {
  const f = await setup(t);
  afterFileRead(f, () => { f.connection.controls.failReads = true; });
  const response = await f.download(); assert.equal(response.status, 503);
  const body = await response.json(); assert.deepEqual(Object.keys(body), ['error']);
  assert.equal(JSON.stringify(body).includes(content), false); assert.equal(JSON.stringify(body).includes('disconnected'), false);
});

test('same-version republication may reuse its old index generation while issuing a new release generation', async (t) => {
  const f = await setup(t, { officePublication: true });
  const unpublished = await f.manager.publication(f.actor, f.saved.id, 'unpublish', { expectedRevision: f.saved.revision, confirmed: true, reason: 'Synthetic fixture withdrawal' });
  const republished = await f.manager.publication(f.actor, unpublished.id, 'publish', { expectedRevision: unpublished.revision, confirmed: true, versionId: unpublished.draftVersion });
  assert.notEqual(republished.publication.generation, republished.publication.indexGeneration);
  assert.equal((await f.download()).status, 200);
});

test('Student RAG and cached candidates still exclude an unpublished Office document', async (t) => {
  const f = await setup(t, { officePublication: true });
  const cached = (await f.store.searchChunks('document requirements')).records;
  assert.equal(cached.length, 1);
  await f.manager.publication(f.actor, f.saved.id, 'unpublish', { expectedRevision: f.saved.revision, confirmed: true, reason: 'Synthetic fixture withdrawal' });
  assert.equal((await f.store.searchChunks('document requirements')).records.length, 0);
  assert.deepEqual(await f.store.revalidatePublications(cached), []);
  await denied(await f.download());
});
