import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createOfficeKnowledgeStore } from '../src/db/office-knowledge-store.mjs';
import { createKnowledgeStore } from '../src/db/knowledge-store.mjs';
import { createAssignmentStore } from '../src/db/assignment-store.mjs';
import { createApiServer } from '../src/app.mjs';
import { createMemoryKnowledgeConnection, seedManagerOffice } from './helpers/memory-knowledge.mjs';

const input = { sourceType: 'office_verified_information', title: 'TEST Office procedure', issuingOffice: 'TEST Office',
  supportingReferenceUrl: 'https://www.ustp.edu.ph/', content: 'TEST FIXTURE ONLY. Consult the issuing Office for its institutional process.' };
const logger = { error() {}, warn() {}, info() {} };
// Builds synthetic Office parents without connecting to MongoDB.
function setup() {
  const connection = createMemoryKnowledgeConnection();
  const actor = { id: randomUUID(), role: 'knowledge_manager' };
  const officeId = seedManagerOffice(connection, actor);
  const store = createOfficeKnowledgeStore(connection, { logger });
  return { connection, actor, officeId, store };
}

test('Office handoff transfers draft/version/Trash authority without replacing authorship or ownership', async () => {
  const f = setup(); const admin = { id: randomUUID(), role: 'admin' };
  const draft = await f.store.create(f.actor, input);
  const deleted = await f.store.create(f.actor, { ...input, title: 'Retained Office draft' });
  await f.store.trash(f.actor, deleted.id, { expectedRevision: 0 });
  const originalVersion = (await f.store.versions(f.actor, draft.id))[0].id;
  const successor = { id: randomUUID(), role: 'knowledge_manager' };
  seedManagerOffice(f.connection, successor);
  const assignments = createAssignmentStore(f.connection);
  await assignments.end(f.connection.collections.get('officeAssignments')[0].id, admin);
  await assignments.assign({ userId: successor.id, officeId: f.officeId }, admin);
  assert.equal((await f.store.list(successor)).length, 1);
  assert.equal((await f.store.trashList(successor))[0].createdBy, f.actor.id);
  assert.equal((await f.store.trashGet(successor, deleted.id)).deletedBy, f.actor.id);
  assert.equal((await f.store.version(successor, draft.id, originalVersion)).createdBy, f.actor.id);
  for (const operation of [
    () => f.store.get(f.actor, draft.id), () => f.store.list(f.actor), () => f.store.trashList(f.actor),
    () => f.store.update(f.actor, draft.id, { content: input.content, expectedRevision: 0 }),
    () => f.store.restore(f.actor, draft.id, originalVersion, { expectedRevision: 0 }),
    () => f.store.untrash(f.actor, deleted.id, { expectedRevision: 1 }),
  ]) await assert.rejects(operation(), { status: 403 });
  const edited = await f.store.update(successor, draft.id, { content: 'abcde', expectedRevision: 0 });
  assert.equal(edited.createdBy, f.actor.id); assert.equal(edited.officeId, f.officeId);
  assert.equal(f.connection.collections.get('knowledge_versions').at(-1).createdBy, successor.id);
  await assert.rejects(f.store.update(successor, draft.id, { content: input.content, expectedRevision: 0 }), { status: 409 });
  await assert.rejects(f.store.submit(successor, draft.id, { expectedRevision: edited.revision }), { status: 400 });
  const beforeRestore = structuredClone(f.connection.collections.get('knowledge_versions'));
  const restored = await f.store.restore(successor, draft.id, originalVersion, { expectedRevision: edited.revision });
  assert.deepEqual(f.connection.collections.get('knowledge_versions').slice(0, -1), beforeRestore);
  const recovered = await f.store.untrash(successor, deleted.id, { expectedRevision: 1 });
  assert.equal(recovered.createdBy, f.actor.id); assert.equal(recovered.officeId, f.officeId);
  const events = f.connection.collections.get('knowledge_sources').find((item) => item._id === deleted.id).metadata.trashHistory;
  assert.deepEqual(events.map((item) => item.actorId), [f.actor.id, successor.id]);
  const submitted = await f.store.submit(successor, draft.id, { expectedRevision: restored.revision });
  assert.equal(submitted.draftStatus, 'pending_review');
  await assert.rejects(f.store.update(successor, draft.id, { content: input.content, expectedRevision: submitted.revision }), { status: 409 });
  await assert.rejects(f.store.trash(successor, draft.id, { expectedRevision: submitted.revision }), { status: 409 });
  assert.deepEqual(await createKnowledgeStore(f.connection, { logger, config: {} }).list(), []);
});

test('ambiguous legacy assignments fail closed for identity and knowledge without guessing authority', async () => {
  for (const field of ['userId', 'officeId']) {
    const f = setup(); const original = f.connection.collections.get('officeAssignments')[0];
    f.connection.collections.get('officeAssignments').push({ ...original, id: randomUUID(), [field === 'userId' ? 'officeId' : 'userId']: randomUUID() });
    await assert.rejects(f.store.list(f.actor), { status: 409 });
    await assert.rejects(f.store.create(f.actor, input), { status: 409 });
    await assert.rejects(createAssignmentStore(f.connection).currentOffice(f.actor.id), { status: 409 });
    assert.equal(f.connection.collections.get('knowledge_sources')?.length || 0, 0);
  }
});

test('assignment termination and inherited source writes serialize at the shared transaction boundary', async () => {
  for (const endFirst of [true, false]) {
    const f = setup(); const source = await f.store.create(f.actor, input);
    const assignments = createAssignmentStore(f.connection);
    const end = () => assignments.end(f.connection.collections.get('officeAssignments')[0].id, { id: randomUUID(), role: 'admin' });
    const edit = () => f.store.update(f.actor, source.id, { content: input.content + ' Updated.', expectedRevision: 0 });
    const results = await Promise.allSettled(endFirst ? [end(), edit()] : [edit(), end()]);
    assert.equal((endFirst ? results[1] : results[0]).status, endFirst ? 'rejected' : 'fulfilled');
    await assert.rejects(f.store.update(f.actor, source.id, { content: input.content, expectedRevision: 0 }), { status: 403 });
  }
});

test('Office authority does not reopen a protected published source or override inactive parents', async () => {
  const f = setup(); const created = await f.store.create(f.actor, input);
  const versionId = (await f.store.versions(f.actor, created.id))[0].id;
  const original = f.connection.collections.get('knowledge_sources')[0];
  Object.assign(original, { draftStatus: '', activeVersion: versionId, version: 1, isActive: true, verificationStatus: 'verified' });
  await assert.rejects(f.store.update(f.actor, created.id, { content: input.content, expectedRevision: 0 }), { status: 409 });
  await assert.rejects(f.store.restore(f.actor, created.id, versionId, { expectedRevision: 0 }), { status: 409 });
  await assert.rejects(f.store.trash(f.actor, created.id, { expectedRevision: 0 }), { status: 409 });
  assert.equal(f.connection.collections.get('knowledge_sources')[0].activeVersion, versionId);
  for (const parent of ['users', 'offices']) {
    f.connection.collections.get(parent)[0].active = false;
    await assert.rejects(f.store.update(f.actor, created.id, { content: input.content, expectedRevision: 0 }), { status: 403 });
    await assert.rejects(f.store.restore(f.actor, created.id, versionId, { expectedRevision: 0 }), { status: 403 });
    f.connection.collections.get(parent)[0].active = true;
  }
});

test('Office source creation binds server ownership, preserves versions and excludes draft/submitted RAG', async () => {
  const f = setup();
  const created = await f.store.create(f.actor, input);
  assert.equal(created.officeId, f.officeId);
  assert.equal(f.connection.collections.get('knowledge_sources')[0].officeId, f.officeId);
  await assert.rejects(f.store.create(f.actor, { ...input, officeId: randomUUID() }), { status: 400 });
  await assert.rejects(f.store.update(f.actor, created.id, { officeId: randomUUID(), expectedRevision: 0 }), { status: 400 });
  const edited = await f.store.update(f.actor, created.id, { content: input.content + ' Changed.', expectedRevision: created.revision });
  assert.equal((await f.store.versions(f.actor, created.id)).length, 2);
  assert.equal(edited.draftVersionNumber, 2);
  const submitted = await f.store.submit(f.actor, created.id, { expectedRevision: edited.revision });
  assert.equal(submitted.draftStatus, 'pending_review');
  const repeated = await f.store.submit(f.actor, created.id, { expectedRevision: submitted.revision });
  assert.equal(repeated.revision, submitted.revision);
  assert.equal(repeated.draftVersionNumber, submitted.draftVersionNumber);
  assert.equal((await f.store.versions(f.actor, created.id)).length, 2);
  await assert.rejects(f.store.update(f.actor, created.id, { content: input.content, expectedRevision: submitted.revision }), { status: 409 });
  const publicStore = createKnowledgeStore(f.connection, { logger, config: {} });
  assert.deepEqual(await publicStore.list(), []);
  assert.deepEqual((await publicStore.searchChunks('Office procedure')).records, []);
  assert.equal(f.connection.collections.get('knowledge_chunks')?.length || 0, 0);
});

test('missing/inactive parents and role mismatches cannot access Office source operations', async () => {
  for (const mode of ['unassigned', 'inactiveManager', 'inactiveOffice', 'passwordChange']) {
    const f = setup();
    if (mode === 'unassigned') f.connection.collections.get('officeAssignments')[0].status = 'inactive';
    if (mode === 'inactiveManager') f.connection.collections.get('users')[0].active = false;
    if (mode === 'inactiveOffice') f.connection.collections.get('offices')[0].active = false;
    if (mode === 'passwordChange') f.connection.collections.get('users')[0].mustChangePassword = true;
    await assert.rejects(f.store.create(f.actor, input), { status: 403 });
    await assert.rejects(f.store.list(f.actor), { status: 403 });
    assert.equal(f.connection.collections.get('knowledge_sources')?.length || 0, 0);
  }
  const f = setup();
  for (const role of ['student', 'admin', undefined]) await assert.rejects(f.store.create({ id: f.actor.id, role }, input), { status: 403 });
});

test('cross-Office and legacy sources are indistinguishable from absent sources; Office handoff transfers draft authority', async () => {
  const f = setup(); const created = await f.store.create(f.actor, input);
  const other = { id: randomUUID(), role: 'knowledge_manager' };
  seedManagerOffice(f.connection, other);
  const legacy = await createKnowledgeStore(f.connection, { logger, config: {} }).createManagerDraft(input, { actor: f.actor });
  for (const id of [created.id, legacy.id, randomUUID()]) {
    await assert.rejects(f.store.get(other, id), { status: 404 });
    await assert.rejects(f.store.versions(other, id), { status: 404 });
    await assert.rejects(f.store.update(other, id, { content: input.content, expectedRevision: 0 }), { status: 404 });
    await assert.rejects(f.store.submit(other, id, { expectedRevision: 0 }), { status: 404 });
  }
  assert.equal((await f.store.list(f.actor)).length, 1);
  f.connection.collections.get('officeAssignments')[0].status = 'inactive';
  f.connection.collections.get('officeAssignments')[1].officeId = f.officeId;
  assert.equal((await f.store.get(other, created.id)).officeId, f.officeId);
  const edited = await f.store.update(other, created.id, { content: input.content, expectedRevision: 0 });
  assert.equal(edited.createdBy, f.actor.id);
  await assert.rejects(f.store.get(f.actor, created.id), { status: 403 });
});

test('submission rechecks assignment and Office eligibility after a saved draft was loaded', async () => {
  for (const mode of ['unassigned', 'inactiveOffice', 'inactiveManager', 'staleRevision']) {
    const f = setup(); const created = await f.store.create(f.actor, input);
    if (mode === 'unassigned') f.connection.collections.get('officeAssignments')[0].status = 'inactive';
    if (mode === 'inactiveOffice') f.connection.collections.get('offices')[0].active = false;
    if (mode === 'inactiveManager') f.connection.collections.get('users')[0].active = false;
    await assert.rejects(f.store.submit(f.actor, created.id, { expectedRevision: mode === 'staleRevision' ? 999 : created.revision }), { status: mode === 'staleRevision' ? 409 : 403 });
    assert.equal(f.connection.collections.get('knowledge_sources')[0].draftStatus, 'draft');
    assert.equal(f.connection.collections.get('knowledge_versions')[0].verificationStatus, 'draft');
  }
});

test('reassignment, termination and deactivation change effective scope; rollback prevents partial source saves', async () => {
  const f = setup(); const created = await f.store.create(f.actor, input);
  const newOffice = randomUUID();
  f.connection.collections.get('offices').push({ id: newOffice, active: true });
  f.connection.collections.get('officeAssignments')[0].officeId = newOffice;
  assert.deepEqual(await f.store.list(f.actor), []);
  await assert.rejects(f.store.get(f.actor, created.id), { status: 404 });
  const second = await f.store.create(f.actor, input);
  assert.equal(second.officeId, newOffice);
  f.connection.collections.get('offices')[1].active = false;
  await assert.rejects(f.store.submit(f.actor, second.id, { expectedRevision: 0 }), { status: 403 });
  f.connection.collections.get('offices')[1].active = true;
  f.connection.controls.failWrites = true;
  await assert.rejects(f.store.create(f.actor, input), { status: 503 });
  assert.equal(f.connection.collections.get('knowledge_sources').length, 2);
});

test('scoped operations coordinate real parent and assignment writes in the transaction, with fail-closed support', async () => {
  const f = setup(); const written = [];
  const original = f.connection.database.collection;
  f.connection.database.collection = (name) => {
    const collection = original(name); const update = collection.updateOne;
    collection.updateOne = (filter, patch, options) => { assert.ok(options?.session); written.push(name); return update(filter, patch, options); };
    return collection;
  };
  await f.store.create(f.actor, input);
  assert.deepEqual(written.slice(0, 3), ['users', 'offices', 'officeAssignments']);
  f.connection.client.startSession = undefined;
  await assert.rejects(f.store.create(f.actor, input), { status: 503 });
});

test('serialized concurrent termination and source creation obey scope and failed inserts roll back staged versions', async () => {
  for (const endFirst of [true, false]) {
    const f = setup();
    const end = async () => {
      const session = f.connection.client.startSession();
      await session.withTransaction(() => f.connection.database.collection('officeAssignments').updateOne(
        { userId: f.actor.id, status: 'active' }, { $set: { status: 'inactive' } }, { session }));
    };
    const create = () => f.store.create(f.actor, input);
    const results = await Promise.allSettled(endFirst ? [end(), create()] : [create(), end()]);
    assert.equal((endFirst ? results[1] : results[0]).status, endFirst ? 'rejected' : 'fulfilled');
    await assert.rejects(f.store.create(f.actor, input), { status: 403 });
  }
  const f = setup(); const original = f.connection.database.collection;
  f.connection.database.collection = (name) => {
    const collection = original(name);
    if (name === 'knowledge_sources') collection.insertOne = async () => { throw new Error('Synthetic insertion failure'); };
    return collection;
  };
  await assert.rejects(f.store.create(f.actor, input), { status: 503 });
  assert.equal(f.connection.collections.get('knowledge_versions').length, 0);
  assert.equal(f.connection.collections.get('knowledge_sources').length, 0);
});

test('Office-scoped HTTP routes reject other roles and legacy source lookups while allowing eligible drafts', async () => {
  const f = setup();
  const authService = { requireKnowledgeManager: async (header) => {
    if (header !== 'Bearer synthetic-manager') throw Object.assign(new Error('Denied'), { status: header ? 403 : 401 });
    return f.actor;
  } };
  const server = createApiServer({ connection: f.connection, authService, config: {}, logger });
  server.listen(0, '127.0.0.1'); await new Promise((resolve) => server.once('listening', resolve));
  const request = (method, body, token) => fetch('http://127.0.0.1:' + server.address().port + '/api/knowledge-manager/sources', {
    method, headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}),
  });
  try {
    for (const token of [undefined, 'synthetic-admin', 'synthetic-student']) assert.ok([401, 403].includes((await request('POST', input, token)).status));
    assert.equal((await request('POST', input, 'synthetic-manager')).status, 201);
    const result = await (await request('GET', null, 'synthetic-manager')).json();
    assert.equal(result.items.length, 1); assert.equal(result.items[0].officeId, f.officeId);
  } finally { await new Promise((resolve) => server.close(resolve)); }
});

// Exercises restoration against the same isolated transactional adapter as Office mutations.
test('historical viewing and restoration preserve snapshots, history and retrieval exclusion', async () => {
  const f = setup(); const created = await f.store.create(f.actor, input);
  const originalId = (await f.store.versions(f.actor, created.id))[0].id;
  const edited = await f.store.update(f.actor, created.id, { ...input, title: 'Changed title', documentTitle: 'Changed title', content: input.content + ' Edited.', expectedRevision: 0 });
  const before = structuredClone(f.connection.collections.get('knowledge_versions'));
  const historical = await f.store.version(f.actor, created.id, originalId);
  assert.equal(historical.metadata.title, input.title); assert.equal(historical.content, input.content);
  const restored = await f.store.restore(f.actor, created.id, originalId, { expectedRevision: edited.revision });
  assert.equal(restored.revision, 2); assert.equal(restored.draftVersionNumber, 3);
  assert.equal(restored.title, input.title); assert.equal(restored.content, input.content);
  assert.deepEqual(f.connection.collections.get('knowledge_versions').slice(0, 2), before);
  await assert.rejects(f.store.restore(f.actor, created.id, originalId, { expectedRevision: edited.revision }), { status: 409 });
  assert.equal(f.connection.collections.get('knowledge_versions').length, 3);
  assert.deepEqual(await createKnowledgeStore(f.connection, { logger, config: {} }).list(), []);
});

test('version restoration denies invalid provenance, scope, status and privileged input', async () => {
  const f = setup(); const created = await f.store.create(f.actor, input);
  const versionId = (await f.store.versions(f.actor, created.id))[0].id;
  await assert.rejects(f.store.version(f.actor, created.id, randomUUID()), { status: 404 });
  await assert.rejects(f.store.restore(f.actor, created.id, versionId, { expectedRevision: 0, officeId: f.officeId }), { status: 400 });
  const other = { id: randomUUID(), role: 'knowledge_manager' }; seedManagerOffice(f.connection, other);
  await assert.rejects(f.store.version(other, created.id, versionId), { status: 404 });
  await assert.rejects(f.store.restore(other, created.id, versionId, { expectedRevision: 0 }), { status: 404 });
  await assert.rejects(f.store.restore(other, created.id, versionId, { expectedRevision: 0 }), { status: 404 });
  f.connection.collections.get('knowledge_versions')[0].metadata = {};
  assert.equal((await f.store.version(f.actor, created.id, versionId)).restorable, false);
  await assert.rejects(f.store.restore(f.actor, created.id, versionId, { expectedRevision: 0 }), { status: 409 });
  await f.store.submit(f.actor, created.id, { expectedRevision: 0 });
  await assert.rejects(f.store.restore(f.actor, created.id, versionId, { expectedRevision: 1 }), { status: 409 });
  for (const mode of ['inactive', 'unassigned']) {
    if (mode === 'inactive') f.connection.collections.get('users')[0].active = false;
    else { f.connection.collections.get('users')[0].active = true; f.connection.collections.get('officeAssignments')[0].status = 'inactive'; }
    await assert.rejects(f.store.restore(f.actor, created.id, versionId, { expectedRevision: 1 }), { status: 403 });
  }
});

test('concurrent restoration and edits permit only one revision winner', async () => {
  const f = setup(); const created = await f.store.create(f.actor, input);
  const versionId = (await f.store.versions(f.actor, created.id))[0].id;
  const results = await Promise.allSettled([
    f.store.restore(f.actor, created.id, versionId, { expectedRevision: 0 }),
    f.store.update(f.actor, created.id, { content: input.content + ' Edit.', expectedRevision: 0 }),
    f.store.restore(f.actor, created.id, versionId, { expectedRevision: 0 }),
  ]);
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
  assert.equal(f.connection.collections.get('knowledge_versions').length, 2);
});

test('restore rolls back a staged version when source update fails', async () => {
  const f = setup(); const created = await f.store.create(f.actor, input);
  const versionId = (await f.store.versions(f.actor, created.id))[0].id;
  const before = structuredClone(f.connection.collections.get('knowledge_versions'));
  const original = f.connection.database.collection;
  f.connection.database.collection = (name) => {
    const collection = original(name);
    if (name === 'knowledge_sources') collection.updateOne = async () => { throw new Error('Synthetic update failure'); };
    return collection;
  };
  await assert.rejects(f.store.restore(f.actor, created.id, versionId, { expectedRevision: 0 }), { status: 503 });
  assert.deepEqual(f.connection.collections.get('knowledge_versions'), before);
  assert.equal(f.connection.collections.get('knowledge_sources')[0].revision, 0);
});

test('version HTTP contracts enforce Manager authorization and reject injected restoration data', async () => {
  const f = setup(); const created = await f.store.create(f.actor, input);
  const versionId = (await f.store.versions(f.actor, created.id))[0].id;
  const server = createApiServer({ connection: f.connection, config: {}, logger, authService: {
    requireKnowledgeManager: async (header) => { if (header !== 'Bearer manager') throw Object.assign(new Error('Denied'), { status: header ? 403 : 401 }); return f.actor; },
  } });
  server.listen(0, '127.0.0.1'); await new Promise((resolve) => server.once('listening', resolve));
  const url = 'http://127.0.0.1:' + server.address().port + '/api/knowledge-manager/sources/' + created.id + '/versions/' + versionId;
  try {
    for (const token of ['', 'admin', 'student']) {
      const headers = token ? { authorization: 'Bearer ' + token } : {};
      assert.ok([401, 403].includes((await fetch(url, { headers })).status));
      assert.ok([401, 403].includes((await fetch(url + '/restore', { method: 'POST', headers })).status));
      for (const action of ['trash', 'restore-from-trash']) assert.ok([401, 403].includes((await fetch(url.split('/versions/')[0] + '/' + action, { method: 'POST', headers })).status));
    }
    const headers = { authorization: 'Bearer manager', 'content-type': 'application/json' };
    assert.equal((await fetch(url, { headers })).status, 200);
    assert.equal((await fetch(url + '/restore', { method: 'POST', headers, body: JSON.stringify({ expectedRevision: 0, content: 'injected' }) })).status, 400);
    assert.equal((await fetch(url + '/restore', { method: 'POST', headers, body: JSON.stringify({ expectedRevision: 0 }) })).status, 200);
    assert.equal((await fetch(url + '/restore', { method: 'POST', headers, body: JSON.stringify({ expectedRevision: 0 }) })).status, 409);
    const base = url.split('/versions/')[0];
    assert.equal((await fetch(base + '/trash', { method: 'POST', headers, body: JSON.stringify({ expectedRevision: 1 }) })).status, 200);
    const catalog = await (await fetch(base.substring(0, base.lastIndexOf('/')) + '/trash', { headers })).json();
    assert.equal(catalog.items.length, 1);
    assert.equal((await fetch(base, { headers })).status, 404);
    assert.equal((await fetch(url, { headers })).status, 200);
    assert.equal((await fetch(url + '/restore', { method: 'POST', headers, body: JSON.stringify({ expectedRevision: 2 }) })).status, 404);
    assert.equal((await fetch(base + '/restore-from-trash', { method: 'POST', headers, body: JSON.stringify({ expectedRevision: 2 }) })).status, 200);
  } finally { await new Promise((resolve) => server.close(resolve)); }
});

// Trash keeps immutable versions and records both lifecycle events under the Office transaction.
test('draft Trash hides ordinary access, preserves versions and restores without publication', async () => {
  const f = setup(); const created = await f.store.create(f.actor, input);
  const versions = structuredClone(f.connection.collections.get('knowledge_versions')); const versionId = versions[0]._id;
  const deleted = await f.store.trash(f.actor, created.id, { expectedRevision: 0 });
  assert.ok(deleted.deletedAt); assert.equal(deleted.deletedBy, f.actor.id); assert.equal(deleted.revision, 1);
  assert.equal(f.connection.collections.get('knowledge_sources').length, 1);
  assert.deepEqual(await f.store.list(f.actor), []); assert.equal((await f.store.trashList(f.actor)).length, 1);
  await assert.rejects(f.store.get(f.actor, created.id), { status: 404 });
  assert.equal((await f.store.trashGet(f.actor, created.id)).content, input.content);
  assert.equal((await f.store.version(f.actor, created.id, versionId)).content, input.content);
  assert.equal((await f.store.versions(f.actor, created.id)).length, 1);
  await assert.rejects(f.store.update(f.actor, created.id, { content: input.content, expectedRevision: 1 }), { status: 404 });
  await assert.rejects(f.store.submit(f.actor, created.id, { expectedRevision: 1 }), { status: 404 });
  await assert.rejects(f.store.restore(f.actor, created.id, versionId, { expectedRevision: 1 }), { status: 404 });
  await assert.rejects(f.store.trash(f.actor, created.id, { expectedRevision: 1 }), { status: 409 });
  await assert.rejects(f.store.untrash(f.actor, created.id, { expectedRevision: 0 }), { status: 409 });
  const restored = await f.store.untrash(f.actor, created.id, { expectedRevision: 1 });
  assert.equal(restored.deletedAt, null); assert.equal(restored.revision, 2); assert.equal(restored.draftStatus, 'draft');
  assert.deepEqual(f.connection.collections.get('knowledge_versions'), versions);
  assert.equal((await f.store.list(f.actor)).length, 1); assert.equal((await f.store.trashList(f.actor)).length, 0);
  assert.deepEqual(f.connection.collections.get('knowledge_sources')[0].metadata.trashHistory.map((event) => event.action), ['trashed', 'restored']);
  assert.deepEqual(await createKnowledgeStore(f.connection, { logger, config: {} }).list(), []);
});

test('Trash enforces Office scope, active parents and private draft restrictions', async () => {
  const f = setup(); const created = await f.store.create(f.actor, input);
  const other = { id: randomUUID(), role: 'knowledge_manager' }; seedManagerOffice(f.connection, other);
  await assert.rejects(f.store.trash(other, created.id, { expectedRevision: 0 }), { status: 404 });
  await assert.rejects(f.store.trash(other, created.id, { expectedRevision: 0 }), { status: 404 });
  await assert.rejects(f.store.trash(f.actor, created.id, { expectedRevision: 0, deletedBy: other.id }), { status: 400 });
  await f.store.trash(f.actor, created.id, { expectedRevision: 0 });
  assert.deepEqual(await f.store.trashList(other), []);
  await assert.rejects(f.store.version(other, created.id, (await f.store.versions(f.actor, created.id))[0].id), { status: 404 });
  for (const [collection, key, value] of [['users', 'active', false], ['offices', 'active', false], ['officeAssignments', 'status', 'inactive']]) {
    const parent = f.connection.collections.get(collection)[0]; const previous = parent[key]; parent[key] = value;
    await assert.rejects(f.store.untrash(f.actor, created.id, { expectedRevision: 1 }), { status: 403 }); f.connection.collections.get(collection)[0][key] = previous;
  }
  await f.store.untrash(f.actor, created.id, { expectedRevision: 1 });
  for (const [key, value] of [['draftStatus', 'pending_review'], ['activeVersion', randomUUID()], ['isActive', true], ['verificationStatus', 'verified']]) {
    const current = f.connection.collections.get('knowledge_sources')[0]; const previous = current[key]; current[key] = value;
    await assert.rejects(f.store.trash(f.actor, created.id, { expectedRevision: 2 }), { status: 409 });
    f.connection.collections.get('knowledge_sources')[0][key] = previous;
  }
});

test('concurrent Trash versus submit or version restore has one winner and rollback retains history', async () => {
  for (const operation of ['submit', 'restore']) {
    const f = setup(); const created = await f.store.create(f.actor, input); const versionId = (await f.store.versions(f.actor, created.id))[0].id;
    const results = await Promise.allSettled([f.store.trash(f.actor, created.id, { expectedRevision: 0 }),
      operation === 'submit' ? f.store.submit(f.actor, created.id, { expectedRevision: 0 }) : f.store.restore(f.actor, created.id, versionId, { expectedRevision: 0 })]);
    assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
  }
  const f = setup(); const created = await f.store.create(f.actor, input); const original = f.connection.database.collection;
  f.connection.database.collection = (name) => { const c = original(name); if (name === 'knowledge_sources') c.updateOne = async () => { throw new Error('Synthetic storage failure'); }; return c; };
  await assert.rejects(f.store.trash(f.actor, created.id, { expectedRevision: 0 }), { status: 503 });
  assert.equal(f.connection.collections.get('knowledge_sources')[0].deletedAt, undefined);
});

test('repeated undelete and reassignment cannot reopen Trash; retention reserves a final restore event', async () => {
  const f = setup(); const created = await f.store.create(f.actor, input);
  f.connection.collections.get('knowledge_sources')[0].metadata.trashHistory = Array.from({ length: 998 }, () => ({ action: 'historical fixture' }));
  await f.store.trash(f.actor, created.id, { expectedRevision: 0 });
  const assignment = f.connection.collections.get('officeAssignments')[0]; const officeId = assignment.officeId;
  const otherOffice = randomUUID(); f.connection.collections.get('offices').push({ id: otherOffice, active: true }); assignment.officeId = otherOffice;
  assert.deepEqual(await f.store.trashList(f.actor), []);
  await assert.rejects(f.store.untrash(f.actor, created.id, { expectedRevision: 1 }), { status: 404 });
  f.connection.collections.get('officeAssignments')[0].officeId = officeId;
  await f.store.untrash(f.actor, created.id, { expectedRevision: 1 });
  await assert.rejects(f.store.untrash(f.actor, created.id, { expectedRevision: 2 }), { status: 409 });
  await assert.rejects(f.store.trash(f.actor, created.id, { expectedRevision: 2 }), { status: 409 });
  assert.equal(f.connection.collections.get('knowledge_sources')[0].metadata.trashHistory.length, 1000);
});

test('draft minimum is five normalized characters while submission requires twenty saved characters', async () => {
  const f = setup();
  for (const content of ['', '    ', ' abcd ']) await assert.rejects(f.store.create(f.actor, { ...input, content }), { status: 400 });
  const created = await f.store.create(f.actor, { ...input, content: '  abcde  ' });
  assert.equal(created.content, 'abcde');
  const versionId = (await f.store.versions(f.actor, created.id))[0].id;
  await assert.rejects(f.store.submit(f.actor, created.id, { expectedRevision: 0 }), { status: 400 });
  await assert.rejects(f.store.update(f.actor, created.id, { content: 'abcd', expectedRevision: 0 }), { status: 400 });
  const edited = await f.store.update(f.actor, created.id, { content: 'a'.repeat(19), expectedRevision: 0 });
  await assert.rejects(f.store.submit(f.actor, created.id, { expectedRevision: edited.revision }), { status: 400 });
  const restored = await f.store.restore(f.actor, created.id, versionId, { expectedRevision: edited.revision });
  assert.equal(restored.content, 'abcde');
  const trashed = await f.store.trash(f.actor, created.id, { expectedRevision: restored.revision });
  const active = await f.store.untrash(f.actor, created.id, { expectedRevision: trashed.revision });
  const ready = await f.store.update(f.actor, created.id, { content: 'a'.repeat(20), expectedRevision: active.revision });
  assert.equal((await f.store.submit(f.actor, created.id, { expectedRevision: ready.revision })).draftStatus, 'pending_review');
});
