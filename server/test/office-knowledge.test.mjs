import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createOfficeKnowledgeStore } from '../src/db/office-knowledge-store.mjs';
import { createKnowledgeStore } from '../src/db/knowledge-store.mjs';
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

test('cross-Office and legacy sources are indistinguishable from absent sources; same-Office creator rules remain', async () => {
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
  f.connection.collections.get('officeAssignments')[1].officeId = f.officeId;
  assert.equal((await f.store.get(other, created.id)).officeId, f.officeId);
  await assert.rejects(f.store.update(other, created.id, { content: input.content, expectedRevision: 0 }), { status: 403 });
  await assert.rejects(f.store.submit(other, created.id, { expectedRevision: 0 }), { status: 403 });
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
