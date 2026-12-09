import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { announcementEligible, manilaDate, validateAnnouncement } from '../src/announcements.mjs';
import { createKnowledgeStore, validateManagerDraft } from '../src/db/knowledge-store.mjs';
import { createOfficeKnowledgeStore } from '../src/db/office-knowledge-store.mjs';
import { createApiServer } from '../src/app.mjs';
import { createMemoryKnowledgeConnection, seedManagerOffice } from './helpers/memory-knowledge.mjs';

const logger = { error() {}, warn() {}, info() {} };
const input = { sourceType: 'office_verified_information', category: 'Announcements', announcementTopic: 'student_services', title: 'TEST ONLY scholarship event announcement',
  issuingOffice: 'Untrusted client office', dateIssued: '2026-12-07', effectiveFrom: '2026-12-07', effectiveTo: '2026-12-08',
  supportingReferenceUrl: 'https://www.ustp.edu.ph/', content: 'TEST ONLY: synthetic scholarship event announcement for isolated tests, not real university guidance.' };

// Uses real transaction services and an injectable clock with synthetic Office data only.
async function setup() {
  const connection = createMemoryKnowledgeConnection();
  const actor = { id: randomUUID(), role: 'knowledge_manager' };
  const officeId = seedManagerOffice(connection, actor);
  let instant = new Date('2026-12-07T04:00:00Z');
  const now = () => instant;
  const manager = createOfficeKnowledgeStore(connection, { logger, now });
  const publicStore = createKnowledgeStore(connection, { logger, config: {}, now });
  const create = (extra = {}) => manager.create(actor, { ...input, ...extra });
  const publish = (source) => manager.publication(actor, source.id, 'publish', { confirmed: true, versionId: source.draftVersion, expectedRevision: source.revision });
  return { connection, actor, officeId, now, manager, publicStore, create, publish, advance: (value) => { instant = new Date(value); } };
}

test('manual announcements require a supported topic and persist it in the source and saved version', async () => {
  const f = await setup();
  for (const announcementTopic of [undefined, '', 'unsupported', { value: 'academic' }]) {
    await assert.rejects(f.create({ announcementTopic }), { status: 400 });
  }
  const source = await f.create({ announcementTopic: 'academic' });
  assert.equal(source.announcementTopic, 'academic');
  assert.equal(f.connection.collections.get('announcements')[0].announcementTopic, 'academic');
  assert.equal(f.connection.collections.get('knowledge_sources')?.length || 0, 0);
  assert.equal(f.connection.collections.get('knowledge_versions')[0].metadata.announcementTopic, 'academic');
  await assert.rejects(f.manager.update(f.actor, source.id, { expectedRevision: source.revision, announcementTopic: '' }), { status: 400 });
  assert.deepEqual(await f.publicStore.list(), []);
});

test('private topic edits cannot relabel the published version and restoration preserves the saved topic', async () => {
  const f = await setup();
  const source = await f.create();
  const published = await f.publish(source);
  const draft = await f.manager.publication(f.actor, source.id, 'revise', { expectedRevision: published.revision, confirmed: true });
  const edited = await f.manager.update(f.actor, source.id, { expectedRevision: draft.revision, announcementTopic: 'events' });
  assert.equal(edited.announcementTopic, 'events');
  assert.equal((await f.publicStore.list())[0].announcementTopic, 'student_services');
  const restored = await f.manager.restore(f.actor, source.id, source.draftVersion, { expectedRevision: edited.revision });
  assert.equal(restored.announcementTopic, 'student_services');
  const republished = await f.publish(restored);
  assert.equal(republished.announcementStatus, 'Current');
  assert.equal((await f.publicStore.list())[0].announcementTopic, 'student_services');
});

test('untagged historical announcements stay readable without an invented topic and require correction for a new save', async () => {
  const f = await setup();
  const source = await f.create();
  await f.publish(source);
  const savedSource = f.connection.collections.get('announcements')[0];
  const savedVersion = f.connection.collections.get('knowledge_versions')[0];
  delete savedSource.announcementTopic;
  delete savedVersion.metadata.announcementTopic;
  const current = await f.publicStore.list();
  assert.equal(current.length, 1);
  assert.equal(current[0].announcementTopic, '');
  const historical = await f.manager.version(f.actor, source.id, savedVersion._id);
  assert.equal(historical.restorable, false);
  assert.equal(historical.content, input.content);
  const latest = await f.manager.get(f.actor, source.id);
  const draft = await f.manager.publication(f.actor, source.id, 'revise', { expectedRevision: latest.revision, confirmed: true });
  await assert.rejects(f.publish(draft), { status: 409 });
  await assert.rejects(f.manager.update(f.actor, source.id, { expectedRevision: draft.revision, content: 'TEST ONLY changed legacy message.' }), { status: 400 });
  const corrected = await f.manager.update(f.actor, source.id, { expectedRevision: draft.revision, announcementTopic: 'advisories' });
  assert.equal(corrected.announcementTopic, 'advisories');
  assert.equal((await f.publicStore.list())[0].announcementTopic, '');
  await f.publish(corrected);
  assert.equal((await f.publicStore.list())[0].announcementTopic, 'advisories');
});

test('announcement calendar rules require actual date-only complete periods', () => {
  for (const overrides of [{ dateIssued: '' }, { effectiveFrom: undefined }, { effectiveTo: '2026-02-30' }, { dateIssued: '2026-12-07T00:00:00Z' }, { effectiveFrom: '2026-12-09' }, { dateIssued: '2026-12-09' }]) {
    assert.throws(() => validateManagerDraft({ ...input, ...overrides }), { status: 400 });
  }
  assert.doesNotThrow(() => validateManagerDraft({ ...input, dateIssued: '2024-02-29', effectiveFrom: '2024-02-29', effectiveTo: '2024-02-29' }));
  assert.equal(manilaDate(new Date('2026-12-07T16:00:00Z')), '2026-12-08');
  assert.equal(announcementEligible(input, new Date('2026-12-06T15:59:59Z')), false);
  assert.equal(announcementEligible(input, new Date('2026-12-06T16:00:00Z')), true);
  assert.equal(announcementEligible(input, new Date('2026-12-08T15:59:59Z')), true);
  assert.equal(announcementEligible(input, new Date('2026-12-08T16:00:00Z')), false);
  assert.equal(announcementEligible({ category: 'Announcements' }), false);
});

test('dedicated announcements, legacy announcements and ordinary sources coexist without implicit migration', async () => {
  const f = await setup();
  const legacy = await f.create({ title: 'TEST legacy scholarship event announcement' });
  const rows = f.connection.collections.get('announcements');
  const legacyRow = rows.splice(0, 1)[0];
  f.connection.database.collection('knowledge_sources');
  f.connection.collections.get('knowledge_sources').push(legacyRow);
  const notice = await f.create({ title: 'TEST dedicated scholarship event announcement' });
  const ordinary = await f.manager.create(f.actor, { ...input, title: 'TEST ordinary scholarship event knowledge', category: 'University information' });
  assert.equal(f.connection.collections.get('announcements').length, 1);
  assert.equal(f.connection.collections.get('knowledge_sources').length, 2);
  assert.deepEqual(new Set((await f.manager.list(f.actor)).map((row) => row.id)), new Set([legacy.id, notice.id, ordinary.id]));
  assert.deepEqual((await f.manager.list(f.actor, 'dedicated')).map((row) => row.id), [notice.id]);
  for (const source of [legacy, notice, ordinary]) await f.publish(source);
  assert.deepEqual(new Set((await f.publicStore.list({ category: 'Announcements' })).map((row) => row.id)), new Set([legacy.id, notice.id]));
  assert.deepEqual((await f.publicStore.list({ category: 'University information' })).map((row) => row.id), [ordinary.id]);
  assert.equal((await f.publicStore.searchChunks('scholarship event')).records.length, 3);
  assert.equal(f.connection.collections.get('announcements').length, 1);
  assert.equal(f.connection.collections.get('knowledge_sources').length, 2);
});

test('dedicated announcement reads, edits and versions remain restricted to the current assigned Office', async () => {
  const f = await setup();
  const source = await f.create();
  const other = { id: randomUUID(), role: 'knowledge_manager' };
  seedManagerOffice(f.connection, other);
  assert.deepEqual(await f.manager.list(other), []);
  await assert.rejects(f.manager.get(other, source.id), { status: 404 });
  await assert.rejects(f.manager.update(other, source.id, { expectedRevision: source.revision, title: 'TEST unauthorized edit' }), { status: 404 });
  await assert.rejects(f.manager.version(other, source.id, source.draftVersion), { status: 404 });
  const updated = await f.manager.update(f.actor, source.id, { expectedRevision: source.revision, title: 'TEST authorized edit' });
  assert.equal(updated.revision, source.revision + 1);
  assert.equal((await f.manager.versions(f.actor, source.id)).length, 2);
  assert.equal(f.connection.collections.get('announcements')[0].title, updated.title);
});

test('dedicated announcement insert failure rolls back the staged version and Office writes', async () => {
  const f = await setup();
  const before = structuredClone(f.connection.collections.get('officeAssignments'));
  const original = f.connection.database.collection;
  f.connection.database.collection = (name) => {
    const collection = original(name);
    return name === 'announcements' ? { ...collection, insertOne: async () => { throw new Error('TEST insert failure'); } } : collection;
  };
  await assert.rejects(f.create(), { status: 503 });
  assert.equal(f.connection.collections.get('announcements')?.length || 0, 0);
  assert.equal(f.connection.collections.get('knowledge_versions')?.length || 0, 0);
  assert.deepEqual(f.connection.collections.get('officeAssignments'), before);
});

test('dedicated announcement draft Trash, restore and deletion retain their exact source identity', async () => {
  const f = await setup();
  const source = await f.create();
  const edited = await f.manager.update(f.actor, source.id, { expectedRevision: source.revision, content: input.content + ' TEST second snapshot.' });
  const deleted = await f.manager.deleteDraftVersion(f.actor, source.id, source.draftVersion, { confirmed: true, expectedRevision: edited.revision });
  const trashed = await f.manager.trash(f.actor, source.id, { expectedRevision: deleted.revision });
  assert.deepEqual((await f.manager.trashList(f.actor)).map((row) => row.id), [source.id]);
  assert.equal((await f.manager.trashGet(f.actor, source.id)).id, source.id);
  assert.deepEqual(await f.manager.list(f.actor), []);
  const restored = await f.manager.untrash(f.actor, source.id, { expectedRevision: trashed.revision });
  assert.equal((await f.manager.get(f.actor, source.id)).id, source.id);
  const again = await f.manager.trash(f.actor, source.id, { expectedRevision: restored.revision });
  await f.manager.deleteTrashDraft(f.actor, source.id, { expectedRevision: again.revision, confirmed: true, reason: 'invalid_information' });
  assert.equal(f.connection.collections.get('announcements')[0].permanentRemoval.state, 'complete');
  assert.deepEqual(await f.manager.trashList(f.actor), []);
  assert.equal(f.connection.collections.get('knowledge_versions').length, 0);
});

test('dedicated published announcement removal revokes cached evidence and keeps its audit in that collection', async () => {
  const f = await setup();
  const published = await f.publish(await f.create());
  const cached = await f.publicStore.list();
  await f.manager.permanentDelete(f.actor, published.id, { expectedRevision: published.revision, expectedPublicationGeneration: published.publication.generation, confirmed: true, reason: 'invalid_information' });
  assert.deepEqual(await f.publicStore.list(), []);
  assert.deepEqual(await f.publicStore.revalidatePublications(cached), []);
  assert.equal(f.connection.collections.get('announcements')[0].permanentRemoval.state, 'complete');
  assert.equal(f.connection.collections.get('knowledge_versions').length, 0);
  assert.equal(f.connection.collections.get('knowledge_chunks').length, 0);
});

test('source IDs duplicated across collections cannot select another Office version or authorize public evidence', async () => {
  const f = await setup();
  const published = await f.publish(await f.create());
  f.connection.database.collection('knowledge_sources');
  f.connection.collections.get('knowledge_sources').push({ ...structuredClone(f.connection.collections.get('announcements')[0]), officeId: randomUUID() });
  await assert.rejects(f.manager.versions(f.actor, published.id), { status: 409 });
  await assert.rejects(f.publicStore.list(), { status: 503 });
  await assert.rejects(f.publicStore.getSource(published.id), { status: 409 });
});

test('Office announcement draft saves dates and derives issuer without creating public chunks', async () => {
  const f = await setup();
  const source = await f.create();
  assert.equal(source.issuingOffice, 'TEST Office');
  assert.equal(source.officeId, f.officeId);
  assert.equal(source.announcementStatus, 'Draft');
  assert.equal(source.effectiveTo, input.effectiveTo);
  const version = f.connection.collections.get('knowledge_versions')[0];
  assert.equal(version.metadata.dateIssued, input.dateIssued);
  assert.equal(version.metadata.issuingOffice, 'TEST Office');
  assert.equal(f.connection.collections.get('knowledge_chunks')?.length || 0, 0);
  assert.deepEqual(await f.publicStore.list({ category: 'Announcements' }), []);
  for (const role of ['student', 'admin']) await assert.rejects(f.manager.create({ ...f.actor, role }, input), { status: 403 });
  await assert.rejects(f.manager.update(f.actor, source.id, { category: 'University information', expectedRevision: source.revision }), { status: 400 });
});

test('publishing releases the exact dated version; withdrawal blocks catalog, chunks and cached candidates', async () => {
  const f = await setup();
  const source = await f.create();
  const published = await f.publish(source);
  assert.equal(published.announcementStatus, 'Current');
  const records = await f.publicStore.list({ category: 'Announcements' });
  assert.equal(records.length, 1);
  assert.equal(records[0].dateIssued, input.dateIssued);
  assert.equal(records[0].sourceUrl, input.supportingReferenceUrl);
  assert.equal(records[0].office, 'TEST Office');
  assert.equal((await f.publicStore.searchChunks('scholarship event')).records.length, 1);
  const withdrawn = await f.manager.publication(f.actor, source.id, 'unpublish', { expectedRevision: published.revision, confirmed: true, reason: 'TEST withdrawal' });
  assert.equal(withdrawn.announcementStatus, 'Withdrawn');
  assert.equal(withdrawn.publicationHistory.at(-1).reason, 'TEST withdrawal');
  assert.equal(f.connection.collections.get('knowledge_versions').length, 1);
  assert.deepEqual(await f.publicStore.list(), []);
  assert.deepEqual((await f.publicStore.searchChunks('scholarship event')).records, []);
  assert.deepEqual(await f.publicStore.revalidatePublications(records), []);
});

test('scheduled and expired announcements are excluded at Philippine boundaries without mutating stored history', async () => {
  const f = await setup();
  const source = await f.create({ effectiveFrom: '2026-12-08' });
  await f.publish(source);
  assert.equal((await f.manager.get(f.actor, source.id)).announcementStatus, 'Scheduled');
  assert.deepEqual(await f.publicStore.list(), []);
  assert.deepEqual((await f.publicStore.searchChunks('scholarship event')).records, []);
  f.advance('2026-12-07T16:00:00Z');
  const current = await f.publicStore.list();
  assert.equal(current.length, 1);
  const before = structuredClone(f.connection.collections.get('announcements'));
  f.advance('2026-12-08T16:00:00Z');
  assert.deepEqual(await f.publicStore.list(), []);
  assert.deepEqual(await f.publicStore.searchDocuments(), []);
  assert.deepEqual((await f.publicStore.searchChunks('scholarship event')).records, []);
  assert.deepEqual(await f.publicStore.revalidatePublications(current), []);
  assert.deepEqual(f.connection.collections.get('announcements'), before);
  assert.equal((await f.manager.get(f.actor, source.id)).announcementStatus, 'Expired');
});

test('new draft dates and text cannot alter published eligibility; restoration retains exact saved dates', async () => {
  const f = await setup();
  const source = await f.create();
  const original = source.draftVersion;
  const published = await f.publish(source);
  const draft = await f.manager.publication(f.actor, source.id, 'revise', { expectedRevision: published.revision, confirmed: true });
  const edited = await f.manager.update(f.actor, source.id, { expectedRevision: draft.revision, effectiveFrom: '2026-12-09', effectiveTo: '2026-12-09', content: 'TEST ONLY revised private scholarship event announcement.' });
  const current = await f.publicStore.list();
  assert.equal(current[0].effectiveFrom, input.effectiveFrom);
  assert.equal(current[0].content, input.content);
  assert.equal(edited.announcementStatus, 'Current');
  const restored = await f.manager.restore(f.actor, source.id, original, { expectedRevision: edited.revision });
  assert.equal(restored.effectiveFrom, input.effectiveFrom);
  assert.equal(restored.effectiveTo, input.effectiveTo);
  assert.equal(f.connection.collections.get('knowledge_versions').at(-1).metadata.dateIssued, input.dateIssued);
});

test('invalid publication dates, revoked assignment and failed indexing cannot release announcements', async () => {
  for (const extra of [{ dateIssued: '2026-12-08' }, { dateIssued: '2026-12-06', effectiveFrom: '2026-12-06', effectiveTo: '2026-12-06' }]) {
    const f = await setup(); const source = await f.create(extra);
    await assert.rejects(f.publish(source), { status: 400 });
    assert.equal(f.connection.collections.get('knowledge_chunks').length, 0);
    assert.equal((await f.manager.get(f.actor, source.id)).draftStatus, 'draft');
  }
  const f = await setup(); const source = await f.create();
  f.connection.collections.get('officeAssignments')[0].status = 'inactive';
  await assert.rejects(f.publish(source), { status: 403 });
  const g = await setup(); const draft = await g.create();
  g.connection.controls.failActivation = true;
  await assert.rejects(g.publish(draft), { status: 409 });
  assert.equal(g.connection.collections.get('knowledge_chunks').length, 0);
  assert.deepEqual(await g.publicStore.list(), []);
});

test('expired announcement files and cached legacy announcement candidates fail closed', async () => {
  const f = await setup(); const source = await f.create();
  const version = f.connection.collections.get('knowledge_versions')[0];
  version.file = Buffer.from('TEST ONLY attachment'); version.fileName = 'test.pdf'; version.mimeType = 'application/pdf';
  await f.publish(source);
  assert.equal((await f.publicStore.getDocumentFile(source.id)).filename, 'test.pdf');
  f.advance('2026-12-08T16:00:00Z');
  await assert.rejects(f.publicStore.getDocumentFile(source.id), { status: 404 });
  assert.deepEqual(await f.publicStore.revalidatePublications([{ ...input, sourceId: 'legacy', dataStatus: 'verified' }]), []);
  assert.throws(() => validateAnnouncement({ ...input, effectiveTo: '2026-12-06' }), { status: 400 });
});

test('HTTP announcement listing releases only current published text and expiry during generation rejects the answer', async () => {
  const f = await setup();
  const server = createApiServer({ connection: f.connection, config: {}, aiConfig: {}, logger, now: f.now,
    authService: { requireRole: async () => ({ id: randomUUID(), role: 'student' }), requireKnowledgeManager: async () => f.actor },
    answerGenerator: async () => { f.advance('2026-12-08T16:00:00Z'); return { answer: 'TEST ONLY synthetic answer', generation: 'test' }; },
  });
  server.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const url = `http://127.0.0.1:${server.address().port}`;
  try {
    const created = await fetch(url + '/api/knowledge-manager/sources', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input) });
    assert.equal(created.status, 201);
    const source = (await created.json()).source;
    assert.equal(f.connection.collections.get('announcements')[0]._id, source.id);
    assert.deepEqual((await (await fetch(url + '/api/knowledge?category=Announcements')).json()).items, []);
    const publication = await fetch(url + '/api/knowledge-manager/sources/' + source.id + '/publish', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ expectedRevision: source.revision, versionId: source.draftVersion, confirmed: true }) });
    assert.equal(publication.status, 200);
    const response = await fetch(url + '/api/knowledge?category=Announcements');
    assert.equal(response.status, 200);
    const publicResult = await response.json();
    assert.equal(publicResult.items.length, 1);
    assert.equal(publicResult.items[0].id, source.id);
    assert.equal(publicResult.database, 'connected');
    const answer = await fetch(url + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question: 'What scholarship event guidance is available?' }) });
    assert.equal(answer.status, 409);
    assert.deepEqual((await answer.json()).sources, []);
    assert.deepEqual((await (await fetch(url + '/api/knowledge?category=Announcements')).json()).items, []);
  } finally { await new Promise((resolve) => { server.close(resolve); server.closeAllConnections(); }); }
});
