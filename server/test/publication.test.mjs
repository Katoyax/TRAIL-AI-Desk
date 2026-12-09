import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createOfficeKnowledgeStore } from '../src/db/office-knowledge-store.mjs';
import { createKnowledgeStore } from '../src/db/knowledge-store.mjs';
import { createMemoryKnowledgeConnection, seedManagerOffice } from './helpers/memory-knowledge.mjs';
import { createApiServer } from '../src/app.mjs';
import { assignmentTransaction, endAssignments } from '../src/db/assignment-store.mjs';
import { hasCurrentEventEvidence } from '../src/rag/freshness.mjs';
import { createStudentChatAuth } from './helpers/student-chat-auth.mjs';

const input = { sourceType: 'office_verified_information', title: 'Synthetic scholarship handbook', issuingOffice: 'TEST Office', supportingReferenceUrl: 'https://www.ustp.edu.ph/', content: 'Synthetic scholarship handbook guidance for isolated publication tests only.' };
const logger = { error() {}, warn() {}, info() {} };
// Builds isolated stores with the real Office and publication transaction paths.
async function setup() {
  const connection = createMemoryKnowledgeConnection(); const actor = { id: randomUUID(), role: 'knowledge_manager' };
  const officeId = seedManagerOffice(connection, actor);
  const manager = createOfficeKnowledgeStore(connection, { logger });
  const publicStore = createKnowledgeStore(connection, { logger, config: {} });
  const source = await manager.create(actor, input);
  const publish = (record = source, overrides = {}) => manager.publication(actor, record.id, 'publish', { expectedRevision: record.revision, versionId: record.draftVersion, confirmed: true, ...overrides });
  return { connection, actor, officeId, manager, publicStore, source, publish };
}

test('direct publication indexes exact saved content, preserves version and prevents duplicate generations', async () => {
  const f = await setup(); const before = structuredClone(f.connection.collections.get('knowledge_versions'));
  const published = await f.publish();
  assert.equal(published.publication.state, 'published'); assert.equal(published.activeVersion, f.source.draftVersion);
  assert.deepEqual(f.connection.collections.get('knowledge_versions'), before);
  assert.equal(published.publicationHistory[0].actorId, f.actor.id);
  assert.equal((await f.publicStore.list())[0].content, input.content);
  assert.equal((await f.publicStore.searchChunks('scholarship handbook')).records.length, 1);
  await assert.rejects(f.publish(), { status: 409 });
  assert.equal(f.connection.collections.get('knowledge_chunks').length, 1);
});

test('university portal categories use exact published versions and retain Office isolation and withdrawal gates', async () => {
  const f = await setup();
  for (const category of ['University information', 'Policies', 'Procedures', 'Requirements']) {
    const draft = await f.manager.create(f.actor, { ...input, category, title: 'TEST ONLY ' + category });
    assert.equal((await f.publicStore.list()).some((entry) => entry.id === draft.id), false);
    const published = await f.publish(draft);
    assert.equal((await f.publicStore.list()).find((entry) => entry.id === draft.id).category, category);
    await assert.rejects(f.manager.get({ id: randomUUID(), role: 'knowledge_manager' }, draft.id), { status: 403 });
    const revision = await f.manager.publication(f.actor, published.id, 'revise', { expectedRevision: published.revision, confirmed: true });
    const privateDraft = await f.manager.update(f.actor, draft.id, { title: 'TEST ONLY private edit', category: 'Policies', expectedRevision: revision.revision });
    const visible = (await f.publicStore.list()).find((entry) => entry.id === draft.id);
    assert.equal(visible.category, category); assert.equal(visible.title, 'TEST ONLY ' + category);
    await f.manager.publication(f.actor, draft.id, 'unpublish', { expectedRevision: privateDraft.revision, confirmed: true, reason: 'Synthetic withdrawal for test' });
    assert.equal((await f.publicStore.list()).some((entry) => entry.id === draft.id), false);
  }
});

test('shared storage separates portal entries from chatbot knowledge using exact published content types', async () => {
  const f = await setup();
  const knowledge = await f.manager.create(f.actor, { ...input, category: 'Policies', contentType: 'knowledge' });
  const university = await f.manager.create(f.actor, { ...input, category: 'Policies', contentType: 'university_information', issuingOffice: 'Untrusted client office' });
  assert.equal(university.issuingOffice, f.connection.collections.get('offices')[0].name);
  assert.equal(university.contentType, 'university_information');
  assert.deepEqual(await f.publicStore.list({ contentType: 'university_information' }), []);
  assert.equal((await f.publicStore.searchChunks('scholarship handbook')).records.length, 0);
  const published = await f.publish(university);
  await f.publish(knowledge);
  assert.equal(f.connection.collections.get('knowledge_sources').filter((source) => [knowledge.id, university.id].includes(source._id)).length, 2);
  assert.deepEqual((await f.publicStore.list({ contentType: 'university_information' })).map((item) => item.id), [university.id]);
  assert.deepEqual((await f.publicStore.list({ contentType: 'knowledge' })).map((item) => item.id), [knowledge.id]);
  assert.deepEqual(new Set((await f.publicStore.searchChunks('scholarship handbook')).records.map((item) => item.contentType)), new Set(['knowledge', 'university_information']));
  const revision = await f.manager.publication(f.actor, university.id, 'revise', { expectedRevision: published.revision, confirmed: true });
  const changed = await f.manager.update(f.actor, university.id, { expectedRevision: revision.revision, contentType: 'knowledge' });
  assert.equal(changed.contentType, 'knowledge');
  assert.equal((await f.publicStore.list({ contentType: 'university_information' }))[0].id, university.id, 'a private type change cannot relabel the active version');
  await f.publish(changed);
  assert.deepEqual(await f.publicStore.list({ contentType: 'university_information' }), []);
  assert.equal((await f.publicStore.list({ contentType: 'knowledge' })).length, 2);
  const current = await f.manager.get(f.actor, university.id);
  const editable = await f.manager.publication(f.actor, university.id, 'revise', { expectedRevision: current.revision, confirmed: true });
  const restored = await f.manager.restore(f.actor, university.id, university.draftVersion, { expectedRevision: editable.revision });
  assert.equal(restored.contentType, 'university_information');
  assert.deepEqual(await f.publicStore.list({ contentType: 'university_information' }), [], 'restoring the destination remains private until separately published');
});

test('content types reject invalid destinations and retain read-only legacy category compatibility', async () => {
  const f = await setup();
  assert.equal(f.source.contentType, 'university_information');
  const before = structuredClone(f.connection.collections.get('knowledge_sources'));
  await f.publicStore.list({ contentType: 'university_information' });
  assert.deepEqual(f.connection.collections.get('knowledge_sources'), before);
  for (const changes of [{ contentType: 'unexpected' }, { contentType: 'university_information', category: 'Other' }, { contentType: 'knowledge', category: 'Announcements' }]) {
    await assert.rejects(f.manager.create(f.actor, { ...input, ...changes }), { status: 400 });
  }
  await assert.rejects(f.publicStore.list({ contentType: 'unexpected' }), { status: 400 });
  const university = await f.manager.create(f.actor, { ...input, contentType: 'university_information' });
  await assert.rejects(f.manager.update(f.actor, university.id, { expectedRevision: 0, category: 'Other' }), { status: 400 });
});

test('public HTTP content filter releases only the eligible published destination', async () => {
  const f = await setup();
  const university = await f.manager.create(f.actor, { ...input, contentType: 'university_information', category: 'Policies' });
  const knowledge = await f.manager.create(f.actor, { ...input, contentType: 'knowledge', category: 'Policies' });
  await f.manager.create(f.actor, { ...input, contentType: 'university_information', title: 'Private test draft' });
  await f.publish(university); await f.publish(knowledge);
  const server = createApiServer({ connection: f.connection, knowledgeStore: f.publicStore, logger, config: {} });
  server.listen(0, '127.0.0.1'); await new Promise((resolve) => server.once('listening', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    for (const [type, id] of [['university_information', university.id], ['knowledge', knowledge.id]]) {
      const response = await fetch(base + '/api/knowledge?category=Policies&contentType=' + type);
      assert.equal(response.status, 200);
      const result = await response.json(); assert.deepEqual(result.items.map((item) => item.id), [id]);
      assert.equal(result.items[0].contentType, type);
    }
    assert.equal((await fetch(base + '/api/knowledge?contentType=unexpected')).status, 400);
  } finally { await new Promise((resolve) => server.close(resolve)); }
});

test('private revision retains published metadata and content until exact-version republishing', async () => {
  const f = await setup(); const one = await f.publish();
  const draft = await f.manager.publication(f.actor, one.id, 'revise', { expectedRevision: one.revision, confirmed: true });
  const two = await f.manager.update(f.actor, draft.id, { title: 'Private new title', documentTitle: 'Private new title', content: input.content + ' Revised.', expectedRevision: draft.revision });
  assert.equal((await f.publicStore.list())[0].title, input.title);
  assert.equal((await f.publicStore.list())[0].content, input.content);
  const oldCandidates = (await f.publicStore.searchChunks('scholarship handbook')).records;
  await assert.rejects(f.publish(two, { versionId: one.activeVersion }), { status: 409 });
  const published = await f.publish(two);
  assert.notEqual(published.publication.generation, one.publication.generation);
  assert.equal((await f.publicStore.list())[0].title, 'Private new title');
  assert.deepEqual(await f.publicStore.revalidatePublications(oldCandidates), []);
  assert.equal(f.connection.collections.get('knowledge_chunks').length, 2);
  f.connection.controls.vectorCandidates = f.connection.collections.get('knowledge_chunks');
  const result = await f.publicStore.searchChunks('scholarship handbook', { queryEmbedding: [1], embeddingModel: 'test' });
  assert.ok(result.records.every((record) => record.publicationGeneration === published.publication.generation));
});

test('unpublish requires reason, retains chunks/history and permits explicit revision and republication', async () => {
  const f = await setup(); const one = await f.publish(); const count = f.connection.collections.get('knowledge_versions').length;
  const cached = (await f.publicStore.searchChunks('scholarship handbook')).records;
  await assert.rejects(f.manager.publication(f.actor, one.id, 'unpublish', { expectedRevision: one.revision, confirmed: true, reason: '  ' }), { status: 400 });
  const unpublished = await f.manager.publication(f.actor, one.id, 'unpublish', { expectedRevision: one.revision, confirmed: true, reason: 'Superseded institutional guidance' });
  assert.equal(unpublished.publication.state, 'unpublished'); assert.equal(unpublished.publicationHistory.at(-1).reason, 'Superseded institutional guidance');
  assert.equal(f.connection.collections.get('knowledge_versions').length, count);
  assert.equal(f.connection.collections.get('knowledge_chunks').length, 1);
  assert.deepEqual(await f.publicStore.list(), []); assert.deepEqual(await f.publicStore.searchDocuments(), []);
  assert.deepEqual((await f.publicStore.searchChunks('scholarship handbook')).records, []);
  assert.deepEqual(await f.publicStore.revalidatePublications(cached), []);
  await assert.rejects(f.publish(one), { status: 409 });
  const republished = await f.publish(unpublished); assert.equal(republished.publication.state, 'published');
  assert.equal(f.connection.collections.get('knowledge_chunks').length, 1);
});

test('pending sources require explicit transition; incomplete historical provenance is never inferred', async () => {
  const f = await setup(); const submitted = await f.manager.submit(f.actor, f.source.id, { expectedRevision: 0 });
  const original = structuredClone(f.connection.collections.get('knowledge_versions'));
  assert.deepEqual(await f.publicStore.list(), []);
  const published = await f.publish(submitted); assert.equal(published.publicationHistory[0].previousState, 'pending_review');
  assert.deepEqual(f.connection.collections.get('knowledge_versions'), original);
  assert.equal(published.submittedBy, f.actor.id);
  const g = await setup(); const pending = await g.manager.submit(g.actor, g.source.id, { expectedRevision: 0 });
  g.connection.collections.get('knowledge_versions')[0].metadata = {};
  await assert.rejects(g.publish(pending), { status: 409 });
  const returned = await g.manager.publication(g.actor, pending.id, 'revise', { expectedRevision: pending.revision, confirmed: true });
  assert.equal(returned.draftStatus, 'draft');
  assert.equal(g.connection.collections.get('knowledge_versions')[0].verificationStatus, 'pending_review');
  const corrected = await g.manager.update(g.actor, returned.id, { ...input, expectedRevision: returned.revision });
  assert.equal((await g.publish(corrected)).publication.state, 'published');
});

test('publication validates confirmation, exact version, minimum content and official provenance', async () => {
  for (const mode of ['short', 'reference', 'title', 'issuingOffice', 'version', 'confirmed', 'roleInjection']) {
    const f = await setup();
    if (mode === 'short') { const short = await f.manager.update(f.actor, f.source.id, { content: 'abcde', expectedRevision: 0 }); await assert.rejects(f.publish(short), { status: 400 }); continue; }
    if (['reference', 'title', 'issuingOffice'].includes(mode)) f.connection.collections.get('knowledge_versions')[0].metadata[mode === 'reference' ? 'supportingReferenceUrl' : mode] = '';
    const override = mode === 'version' ? { versionId: randomUUID() } : mode === 'confirmed' ? { confirmed: false } : mode === 'roleInjection' ? { officeId: f.officeId } : {};
    await assert.rejects(f.publish(f.source, override), { status: ['confirmed', 'roleInjection'].includes(mode) ? 400 : 409 });
    assert.equal(f.connection.collections.get('knowledge_chunks')?.length || 0, 0);
  }
});

test('failed/partial chunk writes or activation roll back and never expose incomplete publication', async () => {
  for (const mode of ['insert', 'partial', 'activation']) {
    const f = await setup(); const original = f.connection.database.collection;
    f.connection.database.collection = (name) => {
      const collection = original(name);
      if (name === 'knowledge_chunks') {
        const insert = collection.insertMany;
        collection.insertMany = async (rows) => { await insert(rows); if (mode === 'insert') throw new Error('Synthetic failure'); return { insertedCount: mode === 'partial' ? 0 : rows.length }; };
      }
      if (name === 'knowledge_sources' && mode === 'activation') collection.updateOne = async () => { throw new Error('Synthetic activation failure'); };
      return collection;
    };
    await assert.rejects(f.publish(), { status: 503 });
    assert.equal(f.connection.collections.get('knowledge_chunks').length, 0);
    assert.equal(f.connection.collections.get('knowledge_sources')[0].activeVersion, null);
    assert.deepEqual(await f.publicStore.list(), []);
    f.connection.database.collection = original;
    assert.equal((await f.publish()).publication.state, 'published');
  }
});

test('current Office authority gates publication and denies inactive, unassigned and cross-Office callers', async () => {
  const f = await setup(); const next = { id: randomUUID(), role: 'knowledge_manager' }; seedManagerOffice(f.connection, next);
  const request = { expectedRevision: 0, versionId: f.source.draftVersion, confirmed: true };
  await assert.rejects(f.manager.publication(next, f.source.id, 'publish', request), { status: 404 });
  f.connection.collections.get('officeAssignments')[0].status = 'inactive';
  f.connection.collections.get('officeAssignments')[1].officeId = f.officeId;
  await assert.rejects(f.publish(), { status: 403 });
  assert.equal((await f.manager.publication(next, f.source.id, 'publish', request)).createdBy, f.actor.id);
  for (const parent of ['users', 'offices']) {
    const g = await setup(); g.connection.collections.get(parent)[0].active = false;
    await assert.rejects(g.publish(), { status: 403 });
  }
  for (const role of ['student', 'admin', undefined]) await assert.rejects(f.manager.publication({ id: next.id, role }, f.source.id, 'publish', request), { status: 403 });
});

test('publication races are revision-serialized with exactly one winner and retained generations', async () => {
  const f = await setup(); const results = await Promise.allSettled([f.publish(), f.publish(), f.manager.update(f.actor, f.source.id, { content: input.content + ' Edit.', expectedRevision: 0 })]);
  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
  const current = await f.manager.get(f.actor, f.source.id);
  const draft = await f.manager.publication(f.actor, current.id, 'revise', { expectedRevision: current.revision, confirmed: true });
  const edited = await f.manager.update(f.actor, current.id, { content: input.content + ' Edit.', expectedRevision: draft.revision });
  const race = await Promise.allSettled([f.publish(edited), f.manager.publication(f.actor, edited.id, 'unpublish', { expectedRevision: edited.revision, confirmed: true, reason: 'Correction' })]);
  assert.equal(race.filter((result) => result.status === 'fulfilled').length, 1);
});

test('publication HTTP guards exact contracts and rechecks revocation before returning an in-flight answer', async () => {
  const f = await setup(); let published; let revokeOnAnswer = false;
  const student = await createStudentChatAuth();
  const server = createApiServer({ connection: f.connection, knowledgeStore: f.publicStore, logger, config: {}, authService: { ...student.authService, requireKnowledgeManager: async (header) => {
    if (header !== 'Bearer manager') throw Object.assign(new Error('Denied'), { status: header ? 403 : 401 }); return f.actor;
  } }, answerGenerator: async () => { if (revokeOnAnswer) await f.manager.publication(f.actor, published.id, 'unpublish', { expectedRevision: published.revision, confirmed: true, reason: 'Revoke in flight' }); return 'Synthetic published guidance'; } });
  server.listen(0, '127.0.0.1'); await new Promise((resolve) => server.once('listening', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const body = { expectedRevision: 0, versionId: f.source.draftVersion, confirmed: true };
  try {
    for (const token of ['', 'student', 'admin']) {
      const response = await fetch(base + '/api/knowledge-manager/sources/' + f.source.id + '/publish', { method: 'POST', headers: token ? { authorization: 'Bearer ' + token } : {} });
      assert.ok([401, 403].includes(response.status));
    }
    const response = await fetch(base + '/api/knowledge-manager/sources/' + f.source.id + '/publish', { method: 'POST', headers: { authorization: 'Bearer manager', 'content-type': 'application/json' }, body: JSON.stringify(body) });
    assert.equal(response.status, 200); published = (await response.json()).source;
    const normal = await fetch(base + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json', authorization: student.authorization }, body: JSON.stringify({ question: 'scholarship handbook guidance' }) });
    assert.equal(normal.status, 200);
    const citation = (await normal.json()).sources[0];
    assert.equal(citation.metadata.publicationMethod, 'office_manager_publication');
    assert.equal(citation.metadata.publishedBy, f.actor.id);
    assert.equal(citation.metadata.verifiedAt, undefined);
    revokeOnAnswer = true;
    const result = await fetch(base + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json', authorization: student.authorization }, body: JSON.stringify({ question: 'scholarship handbook guidance' }) });
    assert.equal(result.status, 409); assert.deepEqual((await result.json()).sources, []);
  } finally { await new Promise((resolve) => server.close(resolve)); }
});

test('parent deactivation and reassignment serialize against publication and cannot leave a stale authorization grant', async () => {
  for (const mode of ['office', 'manager', 'assignment']) for (const revokeFirst of [true, false]) {
    const f = await setup();
    const revoke = () => assignmentTransaction(f.connection, async (session) => {
      if (mode !== 'assignment') await f.connection.database.collection(mode === 'office' ? 'offices' : 'users').updateOne({ id: mode === 'office' ? f.officeId : f.actor.id }, { $set: { active: false } }, { session });
      await endAssignments(f.connection.database, { userId: f.actor.id }, 'test-admin', 'test-revocation', session);
    });
    const results = await Promise.allSettled(revokeFirst ? [revoke(), f.publish()] : [f.publish(), revoke()]);
    assert.equal((revokeFirst ? results[1] : results[0]).status, revokeFirst ? 'rejected' : 'fulfilled');
    await assert.rejects(f.publish(), { status: 403 });
    if (revokeFirst) assert.deepEqual(await f.publicStore.list(), []);
  }
});

test('legacy Office publication can be unpublished without inventing publication provenance', async () => {
  const f = await setup(); const raw = f.connection.collections.get('knowledge_sources')[0];
  Object.assign(raw, { draftStatus: '', draftVersion: null, activeVersion: f.source.draftVersion, isActive: true, verificationStatus: 'verified', version: 1, metadata: { verifiedBy: 'legacy-fixture', verifiedAt: '2026-11-01T00:00:00Z' } });
  assert.equal((await f.publicStore.list()).length, 1);
  const unpublished = await f.manager.publication(f.actor, raw._id, 'unpublish', { expectedRevision: 0, confirmed: true, reason: 'Retired legacy guidance' });
  assert.equal(unpublished.publication.state, 'unpublished');
  assert.equal(unpublished.publication.publishedAt, undefined);
  assert.deepEqual(await f.publicStore.list(), []);
});

test('failed replacement indexing leaves the previous generation fully retrievable', async () => {
  const f = await setup(); const published = await f.publish();
  const draft = await f.manager.publication(f.actor, published.id, 'revise', { expectedRevision: published.revision, confirmed: true });
  const edited = await f.manager.update(f.actor, draft.id, { content: input.content + ' Correction.', expectedRevision: draft.revision });
  const original = f.connection.database.collection;
  f.connection.database.collection = (name) => { const collection = original(name); if (name === 'knowledge_chunks') collection.insertMany = async () => { throw new Error('Synthetic indexing failure'); }; return collection; };
  await assert.rejects(f.publish(edited), { status: 503 });
  assert.equal((await f.publicStore.list())[0].content, input.content);
  assert.equal((await f.publicStore.searchChunks('scholarship handbook')).records[0].publicationGeneration, published.publication.generation);
});

test('retained incomplete index generations block republication instead of duplicating indexed rows', async () => {
  const f = await setup(); const published = await f.publish();
  const unpublished = await f.manager.publication(f.actor, published.id, 'unpublish', { expectedRevision: published.revision, reason: 'Correction', confirmed: true });
  f.connection.collections.get('knowledge_chunks')[0].content = 'Corrupted fixture';
  await assert.rejects(f.publish(unpublished), { status: 503 });
  assert.deepEqual(await f.publicStore.list(), []);
});

test('Atlas lag and missing text index still use committed Office lexical chunks and exclude stale generations', async () => {
  const f = await setup(); const published = await f.publish();
  const original = f.connection.database.collection;
  f.connection.database.collection = (name) => {
    const collection = original(name);
    if (name === 'knowledge_chunks') {
      const find = collection.find;
      collection.find = (query) => { if (query.$text) throw new Error('Synthetic missing text index'); return find(query); };
      collection.aggregate = () => ({ toArray: async () => [{ _id: 'stale-index-row', sourceId: f.source.id, versionId: f.source.draftVersion, publicationGeneration: 'stale', content: 'Private or stale scholarship text' }] });
    }
    return collection;
  };
  const store = createKnowledgeStore(f.connection, { logger, config: { MONGODB_VECTOR_INDEX: 'synthetic-index' } });
  const result = await store.searchChunks('scholarship handbook', { queryEmbedding: [1], embeddingModel: 'synthetic-model' });
  assert.equal(result.records.length, 1); assert.equal(result.records[0].publicationGeneration, published.publication.generation);
  assert.equal(result.records[0].content, input.content);
});

test('publication timestamps support bounded time-sensitive evidence without a fabricated URL check', () => {
  const record = { dataStatus: 'verified', title: 'Enrollment deadline advisory', content: 'Synthetic enrollment deadline advisory.',
    metadata: { publicationMethod: 'office_manager_publication', publishedAt: '2026-12-02T01:00:00Z' }, effectiveFrom: '2026-12-02', effectiveTo: '2026-12-02' };
  assert.equal(hasCurrentEventEvidence(record, 'Enrollment deadline today', { now: new Date('2026-12-02T02:00:00Z') }), true);
  assert.equal(record.lastChecked, undefined);
  assert.equal(hasCurrentEventEvidence(record, 'Enrollment deadline today', { now: new Date('2026-12-05T02:00:00Z') }), false);
});

test('protected and deleted sources cannot be released through publication transitions', async () => {
  for (const status of ['archived', 'outdated', 'unavailable']) {
    const f = await setup(); f.connection.collections.get('knowledge_sources')[0].verificationStatus = status;
    await assert.rejects(f.publish(), { status: 409 });
    assert.equal(f.connection.collections.get('knowledge_chunks')?.length || 0, 0);
  }
  const f = await setup();
  const deleted = await f.manager.trash(f.actor, f.source.id, { expectedRevision: 0 });
  await assert.rejects(f.publish(deleted), { status: 404 });
});
