import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createOfficeKnowledgeStore } from '../src/db/office-knowledge-store.mjs';
import { createKnowledgeStore } from '../src/db/knowledge-store.mjs';
import { assignmentTransaction, endAssignments } from '../src/db/assignment-store.mjs';
import { createMemoryKnowledgeConnection, seedManagerOffice } from './helpers/memory-knowledge.mjs';
import { createApiServer } from '../src/app.mjs';

const logger = { error() {}, warn() {}, info() {} };
const input = { sourceType: 'office_verified_information', title: 'TEST private draft', issuingOffice: 'TEST Office', supportingReferenceUrl: 'https://www.ustp.edu.ph/', content: 'TEST FIXTURE ONLY. Private institutional draft used for isolated deletion testing.' };
const deletion = (source) => ({ expectedRevision: source.revision, confirmed: true });

// Creates real Office-scoped draft history in isolated transactional memory fixtures.
async function setup() {
  const connection = createMemoryKnowledgeConnection();
  const actor = { id: randomUUID(), role: 'knowledge_manager' };
  const officeId = seedManagerOffice(connection, actor);
  const store = createOfficeKnowledgeStore(connection, { logger });
  const publicStore = createKnowledgeStore(connection, { logger, config: {} });
  const one = await store.create(actor, input);
  const two = await store.update(actor, one.id, { content: input.content + ' Second snapshot.', expectedRevision: 0 });
  const source = await store.update(actor, one.id, { content: input.content + ' Third snapshot.', expectedRevision: two.revision });
  const versions = await store.versions(actor, source.id);
  const target = versions.find((version) => version.version === 2);
  const removeVersion = (record = source, person = actor, fields = {}) => store.deleteDraftVersion(person, record.id, target.id, { ...deletion(record), ...fields });
  const trash = () => store.trash(actor, source.id, { expectedRevision: source.revision });
  const removeDraft = (record, person = actor, fields = {}) => store.deleteTrashDraft(person, record.id, { ...deletion(record), reason: 'invalid_information', ...fields });
  return { connection, actor, officeId, store, publicStore, source, target, versions, removeVersion, trash, removeDraft };
}

test('historical private version deletion preserves current content, numbering, authorship and minimal audit', async () => {
  const f = await setup();
  const before = structuredClone(f.connection.collections.get('knowledge_versions'));
  const result = await f.removeVersion();
  assert.equal(result.revision, f.source.revision + 1);
  const remaining = f.connection.collections.get('knowledge_versions');
  assert.deepEqual(remaining, before.filter((version) => version._id !== f.target.id));
  assert.deepEqual((await f.store.versions(f.actor, f.source.id)).map((version) => version.version), [3, 1]);
  const current = await f.store.get(f.actor, f.source.id);
  assert.equal(current.content, f.source.content); assert.equal(current.draftVersion, f.source.draftVersion);
  assert.equal(current.officeId, f.officeId); assert.equal(current.createdBy, f.actor.id);
  const audit = current.versionDeletionHistory[0];
  assert.deepEqual(Object.keys(audit).sort(), ['deletedAt', 'deletedBy', 'version', 'versionId']);
  assert.equal(audit.versionId, f.target.id); assert.equal(audit.deletedBy, f.actor.id);
  assert.ok(Number.isFinite(Date.parse(audit.deletedAt)));
  const saved = await f.store.update(f.actor, current.id, { content: input.content + ' Fourth snapshot.', expectedRevision: current.revision });
  assert.equal(saved.draftVersionNumber, 4);
  await assert.rejects(f.store.version(f.actor, current.id, f.target.id), { status: 404 });
  await assert.rejects(f.store.restore(f.actor, current.id, f.target.id, { expectedRevision: saved.revision }), { status: 404 });
  await assert.rejects(f.store.deleteDraftVersion(f.actor, current.id, f.target.id, deletion(saved)), { status: 404 });
  assert.deepEqual(f.connection.collections.get('knowledge_chunks'), []);
});

test('current, indexed and lifecycle-referenced versions are protected without changing chunks', async () => {
  const f = await setup(); const before = structuredClone(f.connection.collections.get('knowledge_versions'));
  const current = (await f.store.versions(f.actor, f.source.id)).find((version) => version.isDraft);
  assert.equal(current.deletable, false);
  await assert.rejects(f.store.deleteDraftVersion(f.actor, f.source.id, current.id, deletion(f.source)), { status: 409 });
  f.connection.collections.get('knowledge_chunks').push({ _id: randomUUID(), sourceId: f.source.id, versionId: f.target.id, content: 'Synthetic private chunk' });
  const chunks = structuredClone(f.connection.collections.get('knowledge_chunks'));
  await assert.rejects(f.removeVersion(), { status: 409 });
  assert.deepEqual(f.connection.collections.get('knowledge_chunks'), chunks);
  assert.deepEqual(f.connection.collections.get('knowledge_versions'), before);
});

test('published, unpublished, submitted and uncertain legacy history cannot use draft deletion', async () => {
  for (const mode of ['published', 'unpublished', 'returned', 'reference', 'unknown-version', 'chunk-generation']) {
    const f = await setup(); let record = f.source;
    if (['published', 'unpublished'].includes(mode)) {
      record = await f.store.publication(f.actor, record.id, 'publish', { ...deletion(record), versionId: record.draftVersion });
      record = mode === 'unpublished' ? await f.store.publication(f.actor, record.id, 'unpublish', { ...deletion(record), reason: 'Correction' }) : record;
    } else if (mode === 'returned') {
      record = await f.store.submit(f.actor, record.id, { expectedRevision: record.revision });
      record = await f.store.publication(f.actor, record.id, 'revise', deletion(record));
    } else if (mode === 'reference') f.connection.collections.get('knowledge_sources')[0].metadata.publicationHistory = [{ action: 'published', versionId: f.target.id }];
    else if (mode === 'unknown-version') f.connection.collections.get('knowledge_versions')[0].verificationStatus = 'unknown';
    else f.connection.collections.get('knowledge_chunks').push({ _id: randomUUID(), sourceId: record.id, versionId: f.target.id, publicationGeneration: 'old-release' });
    const before = structuredClone(f.connection.collections.get('knowledge_versions'));
    await assert.rejects(f.removeVersion(record), { status: 409 });
    assert.equal((await f.store.versions(f.actor, record.id)).some((version) => version.deletable), false);
    assert.deepEqual(f.connection.collections.get('knowledge_versions'), before);
  }
});

test('confirmation, exact revision, input allowlists and version ownership are enforced', async () => {
  const f = await setup();
  for (const fields of [{ confirmed: false }, { confirmed: 'true' }, { expectedRevision: 0 }, { expectedRevision: '2' }, { officeId: f.officeId }, { deletedBy: f.actor.id }, { reason: 'free text' }]) {
    await assert.rejects(f.removeVersion(f.source, f.actor, fields), (error) => [400, 409].includes(error.status));
  }
  const other = await f.store.create(f.actor, input);
  await assert.rejects(f.store.deleteDraftVersion(f.actor, other.id, f.target.id, deletion(other)), { status: 404 });
  await assert.rejects(f.store.deleteDraftVersion(f.actor, randomUUID(), f.target.id, deletion(f.source)), { status: 404 });
});

test('current Office Manager inherits version/Trash deletion; former and cross-Office Managers lose access', async () => {
  const f = await setup();
  const other = { id: randomUUID(), role: 'knowledge_manager' }; seedManagerOffice(f.connection, other);
  await assert.rejects(f.removeVersion(f.source, other), { status: 404 });
  const trashed = await f.trash();
  await assert.rejects(f.removeDraft(trashed, other), { status: 404 });
  const next = { id: randomUUID(), role: 'knowledge_manager' };
  await assignmentTransaction(f.connection, async (session) => {
    await endAssignments(f.connection.database, { userId: f.actor.id }, 'test-admin', 'handoff', session);
    await f.connection.database.collection('users').insertOne({ ...next, active: true }, { session });
    await f.connection.database.collection('officeAssignments').insertOne({ id: randomUUID(), userId: next.id, officeId: f.officeId, status: 'active' }, { session });
  });
  await assert.rejects(f.removeDraft(trashed), { status: 403 });
  const restored = await f.store.untrash(next, trashed.id, { expectedRevision: trashed.revision });
  await f.removeVersion(restored, next);
  const updated = await f.store.get(next, restored.id);
  assert.equal(updated.createdBy, f.actor.id); assert.equal(updated.versionDeletionHistory[0].deletedBy, next.id);
  await assert.rejects(f.removeVersion(updated), { status: 403 });
  const trash = await f.store.trash(next, updated.id, { expectedRevision: updated.revision });
  const result = await f.removeDraft(trash, next); assert.equal(result.removedBy, next.id);
});

test('inactive/unassigned accounts and non-Manager roles cannot delete versions or Trash drafts', async () => {
  for (const mode of ['office', 'manager', 'assignment', 'password']) {
    const f = await setup(); const trash = await f.trash();
    if (mode === 'office') f.connection.collections.get('offices')[0].active = false;
    if (mode === 'manager') f.connection.collections.get('users')[0].active = false;
    if (mode === 'password') f.connection.collections.get('users')[0].mustChangePassword = true;
    if (mode === 'assignment') f.connection.collections.get('officeAssignments')[0].status = 'inactive';
    await assert.rejects(f.removeVersion(trash), { status: 403 });
    await assert.rejects(f.removeDraft(trash), { status: 403 });
  }
  const f = await setup(); const trash = await f.trash();
  for (const role of ['student', 'admin', undefined]) {
    await assert.rejects(f.removeDraft(trash, { ...f.actor, role }), { status: 403 });
    await assert.rejects(f.removeVersion(trash, { ...f.actor, role }), { status: 403 });
  }
});

test('Trash permanent deletion removes all saved versions/draft chunks and retains only minimal audit', async () => {
  const f = await setup(); const unrelated = await f.store.create(f.actor, input);
  const trash = await f.trash();
  f.connection.collections.get('knowledge_chunks').push({ _id: randomUUID(), sourceId: f.source.id, versionId: f.target.id, content: 'Synthetic draft-only chunk' });
  const detail = await f.store.trashGet(f.actor, trash.id); assert.equal(detail.canPermanentlyDeleteDraft, true);
  const result = await f.removeDraft(trash); assert.equal(result.state, 'complete'); assert.equal(result.kind, 'private_draft');
  const tombstone = f.connection.collections.get('knowledge_sources').find((row) => row._id === trash.id);
  assert.deepEqual(Object.keys(tombstone).sort(), ['_id', 'officeId', 'permanentRemoval', 'revision']);
  assert.deepEqual(Object.keys(tombstone.permanentRemoval).sort(), ['kind', 'reason', 'removedAt', 'removedBy', 'state']);
  assert.equal(JSON.stringify(tombstone).includes(input.title), false);
  assert.equal(f.connection.collections.get('knowledge_versions').some((version) => version.sourceId === trash.id), false);
  assert.equal(f.connection.collections.get('knowledge_chunks').some((chunk) => chunk.sourceId === trash.id), false);
  assert.equal((await f.store.get(f.actor, unrelated.id)).title, input.title);
  assert.deepEqual(await f.store.trashList(f.actor), []);
  await assert.rejects(f.store.untrash(f.actor, trash.id, { expectedRevision: tombstone.revision }), { status: 404 });
  await assert.rejects(f.store.update(f.actor, trash.id, { content: input.content, expectedRevision: tombstone.revision }), { status: 404 });
  await assert.rejects(f.store.publication(f.actor, trash.id, 'publish', { ...deletion(tombstone), versionId: f.source.draftVersion }), { status: 409 });
  await assert.rejects(f.store.permanentDelete(f.actor, trash.id, { ...deletion(tombstone), expectedPublicationGeneration: 'old', reason: 'invalid_information' }), { status: 410 });
  assert.deepEqual(await f.publicStore.list(), []);
  assert.deepEqual((await f.publicStore.searchChunks('private institutional draft')).records, []);
});

test('draft permanent deletion requires Trash, fixed reason and confirmation; Trash version deletion stays blocked', async () => {
  const f = await setup();
  await assert.rejects(f.removeDraft(f.source), { status: 409 });
  const trash = await f.trash();
  await assert.rejects(f.removeVersion(trash), { status: 409 });
  assert.equal((await f.store.versions(f.actor, trash.id)).some((version) => version.deletable), false);
  for (const fields of [{ reason: '' }, { reason: input.content }, { confirmed: false }, { expectedRevision: 0 }, { actorId: f.actor.id }]) {
    await assert.rejects(f.removeDraft(trash, f.actor, fields), (error) => [400, 409].includes(error.status));
  }
  f.connection.collections.get('knowledge_sources')[0].publication = { state: 'unpublished', versionId: f.target.id, generation: 'previous' };
  await assert.rejects(f.removeDraft(trash), { status: 409 });
  assert.equal((await f.store.trashGet(f.actor, trash.id)).canPermanentlyDeleteDraft, false);
});

test('partial cleanup, version deletion and audit-write failures roll back all draft data', async () => {
  for (const mode of ['version', 'source-audit', 'versions', 'chunks', 'partial', 'tombstone']) {
    const f = await setup(); const source = ['version', 'source-audit'].includes(mode) ? f.source : await f.trash();
    const before = structuredClone(f.connection.collections.get('knowledge_versions'));
    const original = f.connection.database.collection;
    f.connection.database.collection = (name) => {
      const collection = original(name);
      if (name === 'knowledge_versions' && mode === 'version') collection.deleteOne = async () => { throw new Error('Synthetic deletion failure'); };
      if (name === 'knowledge_sources' && mode === 'source-audit') collection.updateOne = async () => { throw new Error('Synthetic audit failure'); };
      if ((name === 'knowledge_versions' && mode === 'versions') || (name === 'knowledge_chunks' && mode === 'chunks')) collection.deleteMany = async () => { throw new Error('Synthetic cleanup failure'); };
      if (name === 'knowledge_versions' && mode === 'partial') collection.deleteMany = async () => ({ deletedCount: 0 });
      if (name === 'knowledge_sources' && mode === 'tombstone') collection.replaceOne = async () => { throw new Error('Synthetic tombstone failure'); };
      return collection;
    };
    await assert.rejects(['version', 'source-audit'].includes(mode) ? f.removeVersion(source) : f.removeDraft(source), { status: 503 });
    assert.deepEqual(f.connection.collections.get('knowledge_versions'), before);
    assert.equal(f.connection.collections.get('knowledge_sources')[0].revision, source.revision);
    assert.equal(f.connection.collections.get('knowledge_sources')[0].permanentRemoval, undefined);
    assert.deepEqual(await f.publicStore.list(), []);
  }
});

test('version deletion races with restore, edit, publication and duplicate deletion have one revision winner', async () => {
  for (const operation of ['restore', 'edit', 'publish', 'delete']) for (const deleteFirst of [true, false]) {
    const f = await setup();
    const competing = () => operation === 'restore' ? f.store.restore(f.actor, f.source.id, f.target.id, { expectedRevision: f.source.revision })
      : operation === 'edit' ? f.store.update(f.actor, f.source.id, { content: input.content + ' Updated.', expectedRevision: f.source.revision })
        : operation === 'publish' ? f.store.publication(f.actor, f.source.id, 'publish', { ...deletion(f.source), versionId: f.source.draftVersion }) : f.removeVersion();
    const results = await Promise.allSettled(deleteFirst ? [f.removeVersion(), competing()] : [competing(), f.removeVersion()]);
    assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
    assert.equal(f.connection.collections.get('knowledge_sources')[0].revision, f.source.revision + 1);
    const current = await f.store.get(f.actor, f.source.id);
    assert.ok(f.connection.collections.get('knowledge_versions').some((version) => version._id === (current.draftVersion || current.activeVersion)));
    if (operation === 'publish' && !deleteFirst) assert.equal((await f.publicStore.list()).length, 1);
    else assert.deepEqual(await f.publicStore.list(), []);
  }
});

test('Trash deletion races with undelete and duplicates cannot partially erase a restored draft', async () => {
  for (const duplicate of [true, false]) for (const deleteFirst of [true, false]) {
    const f = await setup(); const trash = await f.trash();
    const competing = () => duplicate ? f.removeDraft(trash) : f.store.untrash(f.actor, trash.id, { expectedRevision: trash.revision });
    const results = await Promise.allSettled(deleteFirst ? [f.removeDraft(trash), competing()] : [competing(), f.removeDraft(trash)]);
    assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
    const erased = deleteFirst || duplicate;
    assert.equal(f.connection.collections.get('knowledge_sources')[0].permanentRemoval?.state === 'complete', erased);
    assert.equal(f.connection.collections.get('knowledge_versions').length, erased ? 0 : 3);
  }
});

test('Office reassignment coordinates with Trash deletion and revokes former Manager authority', async () => {
  for (const revokeFirst of [true, false]) {
    const f = await setup(); const trash = await f.trash();
    const revoke = () => assignmentTransaction(f.connection, (session) => endAssignments(f.connection.database, { userId: f.actor.id }, 'test-admin', 'handoff', session));
    const results = await Promise.allSettled(revokeFirst ? [revoke(), f.removeDraft(trash)] : [f.removeDraft(trash), revoke()]);
    assert.equal((revokeFirst ? results[1] : results[0]).status, revokeFirst ? 'rejected' : 'fulfilled');
    assert.equal(f.connection.collections.get('knowledge_versions').length, revokeFirst ? 3 : 0);
    await assert.rejects(f.removeDraft(trash), { status: 403 });
  }
});

test('bounded or malformed history fails closed instead of silently dropping required audit', async () => {
  const f = await setup();
  const raw = f.connection.collections.get('knowledge_sources')[0];
  raw.metadata.versionDeletionHistory = Array.from({ length: 1000 }, () => ({ versionId: randomUUID() }));
  await assert.rejects(f.removeVersion(), { status: 409 });
  assert.equal((await f.store.versions(f.actor, raw._id)).some((version) => version.deletable), false);
  raw.metadata.versionDeletionHistory = {};
  await assert.rejects(f.removeVersion(), { status: 409 });
});

test('permanent Trash deletion retains prior minimal version-deletion accountability without draft snapshots', async () => {
  const f = await setup(); const deleted = await f.removeVersion();
  const trash = await f.store.trash(f.actor, f.source.id, { expectedRevision: deleted.revision });
  const audit = structuredClone(f.connection.collections.get('knowledge_sources')[0].metadata.versionDeletionHistory);
  await f.removeDraft(trash);
  const removal = f.connection.collections.get('knowledge_sources')[0].permanentRemoval;
  assert.deepEqual(removal.versionDeletions, audit);
  assert.equal(JSON.stringify(removal).includes(input.content), false);
  assert.equal(JSON.stringify(removal).includes(input.title), false);
});

test('HTTP draft/version routes enforce Manager authorization, method and minimal request contracts', async () => {
  const f = await setup();
  const server = createApiServer({ connection: f.connection, knowledgeStore: f.publicStore, logger, config: {}, authService: { requireKnowledgeManager: async (header) => {
    if (header !== 'Bearer manager') throw Object.assign(new Error('Denied'), { status: header ? 403 : 401 }); return f.actor;
  } } });
  server.listen(0, '127.0.0.1'); await new Promise((resolve) => server.once('listening', resolve));
  const base = 'http://127.0.0.1:' + server.address().port + '/api/knowledge-manager/sources/' + f.source.id;
  const headers = { authorization: 'Bearer manager', 'content-type': 'application/json' };
  try {
    for (const path of ['/versions/' + f.target.id + '/permanent-delete', '/trash/permanent-delete']) {
      for (const token of ['', 'admin', 'student']) {
        const response = await fetch(base + path, { method: 'POST', headers: token ? { authorization: 'Bearer ' + token } : {} });
        assert.ok([401, 403].includes(response.status));
      }
      const wrong = await fetch(base + path, { method: 'PATCH', headers, body: JSON.stringify(deletion(f.source)) }); assert.equal(wrong.status, 404);
    }
    const invalid = await fetch(base + '/versions/' + f.target.id + '/permanent-delete', { method: 'POST', headers, body: JSON.stringify({ ...deletion(f.source), officeId: f.officeId }) });
    assert.equal(invalid.status, 400);
    const removed = await fetch(base + '/versions/' + f.target.id + '/permanent-delete', { method: 'POST', headers, body: JSON.stringify(deletion(f.source)) });
    assert.equal(removed.status, 200); const result = (await removed.json()).deletion;
    assert.deepEqual(Object.keys(result).sort(), ['revision', 'sourceId', 'versionId']);
    const trash = await f.store.trash(f.actor, f.source.id, { expectedRevision: result.revision });
    const erased = await fetch(base + '/trash/permanent-delete', { method: 'POST', headers, body: JSON.stringify({ ...deletion(trash), reason: 'unauthorized_information' }) });
    assert.equal(erased.status, 200); assert.equal((await erased.json()).removal.state, 'complete');
  } finally { await new Promise((resolve) => server.close(resolve)); }
});
