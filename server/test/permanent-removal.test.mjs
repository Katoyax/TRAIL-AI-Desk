import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createOfficeKnowledgeStore } from '../src/db/office-knowledge-store.mjs';
import { createKnowledgeStore } from '../src/db/knowledge-store.mjs';
import { createMemoryKnowledgeConnection, seedManagerOffice } from './helpers/memory-knowledge.mjs';
import { assignmentTransaction, endAssignments } from '../src/db/assignment-store.mjs';
import { createApiServer } from '../src/app.mjs';
import { createStudentChatAuth } from './helpers/student-chat-auth.mjs';

const logger = { error() {}, warn() {}, info() {} };
const input = { sourceType: 'office_verified_information', title: 'Synthetic removal handbook', issuingOffice: 'TEST Office', supportingReferenceUrl: 'https://www.ustp.edu.ph/', content: 'Synthetic scholarship handbook guidance for isolated removal tests only.' };
const requestFor = (source) => ({ expectedRevision: source.revision, expectedPublicationGeneration: source.permanentRemoval?.generation || source.publication.generation, confirmed: true, reason: 'invalid_information' });

// Uses real authorization/publication/removal services with transaction-capable isolated Mongo doubles.
async function setup() {
  const connection = createMemoryKnowledgeConnection();
  const actor = { id: randomUUID(), role: 'knowledge_manager' };
  const officeId = seedManagerOffice(connection, actor);
  const manager = createOfficeKnowledgeStore(connection, { logger });
  const publicStore = createKnowledgeStore(connection, { logger, config: {} });
  const draft = await manager.create(actor, input);
  const published = await manager.publication(actor, draft.id, 'publish', { expectedRevision: draft.revision, versionId: draft.draftVersion, confirmed: true });
  const remove = (record = published, person = actor, overrides = {}) => manager.permanentDelete(person, record.id, { ...requestFor(record), ...overrides });
  return { connection, actor, officeId, manager, publicStore, draft, published, remove };
}

test('permanent removal erases exact source content/versions/chunks and retains only allowlisted audit metadata', async () => {
  const f = await setup();
  const unrelated = await f.manager.create(f.actor, input); // Identical title/URL/Office must not be used as deletion keys.
  f.connection.database.collection('knowledge');
  f.connection.collections.get('knowledge').push({ id: 'independent-legacy', title: input.title, content: 'Independent legacy evidence' });
  const result = await f.remove();
  assert.equal(result.state, 'complete'); assert.equal(result.removedBy, f.actor.id);
  assert.equal(result.generation, f.published.publication.generation);
  const tombstone = f.connection.collections.get('knowledge_sources').find((row) => row._id === f.published.id);
  assert.deepEqual(Object.keys(tombstone).sort(), ['_id', 'officeId', 'permanentRemoval', 'revision']);
  assert.deepEqual(Object.keys(tombstone.permanentRemoval).sort(), ['generation', 'reason', 'removedAt', 'removedBy', 'state']);
  assert.ok(Number.isFinite(Date.parse(tombstone.permanentRemoval.removedAt)));
  assert.equal(f.connection.collections.get('knowledge_versions').some((row) => row.sourceId === f.published.id), false);
  assert.equal(f.connection.collections.get('knowledge_chunks').some((row) => row.sourceId === f.published.id), false);
  assert.equal(f.connection.collections.get('knowledge')[0].content, 'Independent legacy evidence');
  assert.equal((await f.manager.get(f.actor, unrelated.id)).title, input.title);
  assert.deepEqual((await f.manager.list(f.actor)).map((row) => row.id), [unrelated.id]);
  await assert.rejects(f.manager.get(f.actor, f.published.id), { status: 404 });
  await assert.rejects(f.manager.versions(f.actor, f.published.id), { status: 404 });
  await assert.rejects(f.remove(), { status: 410 });
});

test('unpublished content and its private revisions are also fully removed', async () => {
  const f = await setup();
  const draft = await f.manager.publication(f.actor, f.published.id, 'revise', { expectedRevision: f.published.revision, confirmed: true });
  const edited = await f.manager.update(f.actor, draft.id, { content: input.content + ' Private correction.', expectedRevision: draft.revision });
  const unpublished = await f.manager.publication(f.actor, edited.id, 'unpublish', { expectedRevision: edited.revision, confirmed: true, reason: 'Correction' });
  await f.remove(unpublished);
  assert.deepEqual(f.connection.collections.get('knowledge_versions'), []);
  assert.deepEqual(f.connection.collections.get('knowledge_chunks'), []);
  assert.equal(JSON.stringify(f.connection.collections.get('knowledge_sources')).includes('Private correction'), false);
});

test('confirmation, categorical reason and exact concurrency fields are mandatory before revocation', async () => {
  const f = await setup();
  for (const overrides of [{ confirmed: false }, { reason: '' }, { reason: input.content }, { officeId: f.officeId }, { actorId: f.actor.id }, { status: 'removed' }, { expectedRevision: 0 }, { expectedPublicationGeneration: 'stale' }, { expectedRevision: '1' }]) {
    await assert.rejects(f.remove(f.published, f.actor, overrides), (error) => [400, 409].includes(error.status));
    assert.equal((await f.publicStore.list()).length, 1);
  }
});

test('private, pending-review, Trash, unrelated legacy and missing sources cannot use permanent removal', async () => {
  const f = await setup();
  const draft = await f.manager.create(f.actor, input);
  const proposed = { ...draft, publication: f.published.publication };
  await assert.rejects(f.remove(proposed), { status: 409 });
  const pending = await f.manager.submit(f.actor, draft.id, { expectedRevision: draft.revision });
  await assert.rejects(f.remove({ ...pending, publication: f.published.publication }), { status: 409 });
  const other = await f.manager.create(f.actor, input);
  const trashed = await f.manager.trash(f.actor, other.id, { expectedRevision: other.revision });
  await assert.rejects(f.remove({ ...trashed, publication: f.published.publication }), { status: 409 });
  f.connection.collections.get('knowledge_sources').push({ _id: 'legacy', isActive: true, verificationStatus: 'verified' });
  await assert.rejects(f.remove({ ...f.published, id: 'legacy' }), { status: 404 });
  await assert.rejects(f.remove({ ...f.published, id: randomUUID() }), { status: 404 });
});

test('Office handoff permits inherited removal, denies former/cross-Office managers and preserves other Office retrieval', async () => {
  const f = await setup();
  const other = { id: randomUUID(), role: 'knowledge_manager' }; seedManagerOffice(f.connection, other);
  const otherDraft = await f.manager.create(other, input);
  await f.manager.publication(other, otherDraft.id, 'publish', { expectedRevision: 0, versionId: otherDraft.draftVersion, confirmed: true });
  await assert.rejects(f.remove(f.published, other), { status: 404 });
  const next = { id: randomUUID(), role: 'knowledge_manager' };
  f.connection.collections.get('users').push({ ...next, active: true });
  await assignmentTransaction(f.connection, async (session) => {
    await endAssignments(f.connection.database, { userId: f.actor.id }, 'test-admin', 'handoff', session);
    await f.connection.database.collection('officeAssignments').insertOne({ id: randomUUID(), userId: next.id, officeId: f.officeId, status: 'active' }, { session });
  });
  await assert.rejects(f.remove(), { status: 403 });
  await f.remove(f.published, next);
  const remaining = await f.publicStore.list();
  assert.deepEqual(remaining.map((row) => row.id), [otherDraft.id]);
});

test('inactive parents, password-change restriction and non-Manager roles cannot remove knowledge', async () => {
  for (const mode of ['office', 'manager', 'assignment', 'password']) {
    const f = await setup();
    if (mode === 'office') f.connection.collections.get('offices')[0].active = false;
    if (mode === 'manager') f.connection.collections.get('users')[0].active = false;
    if (mode === 'assignment') f.connection.collections.get('officeAssignments')[0].status = 'inactive';
    if (mode === 'password') f.connection.collections.get('users')[0].mustChangePassword = true;
    await assert.rejects(f.remove(), { status: 403 });
    assert.equal(f.connection.collections.get('knowledge_sources')[0].permanentRemoval, undefined);
  }
  const f = await setup();
  for (const role of ['student', 'admin', undefined]) await assert.rejects(f.remove(f.published, { ...f.actor, role }), { status: 403 });
});

test('cleanup rollback retains durable revocation, hides retained content and permits explicit current-revision recovery', async () => {
  for (const mode of ['versions', 'chunks', 'partial', 'tombstone']) {
    const f = await setup();
    const cached = (await f.publicStore.searchChunks('scholarship handbook')).records;
    const original = f.connection.database.collection;
    f.connection.database.collection = (name) => {
      const collection = original(name);
      if ((mode === 'versions' && name === 'knowledge_versions') || (mode === 'chunks' && name === 'knowledge_chunks')) collection.deleteMany = async () => { throw new Error('Synthetic cleanup failure'); };
      if (mode === 'partial' && name === 'knowledge_chunks') collection.deleteMany = async () => ({ deletedCount: 0 });
      if (mode === 'tombstone' && name === 'knowledge_sources') collection.replaceOne = async () => { throw new Error('Synthetic tombstone failure'); };
      return collection;
    };
    await assert.rejects(f.remove(), { status: 503 });
    const raw = f.connection.collections.get('knowledge_sources')[0];
    assert.equal(raw.permanentRemoval.state, 'pending'); assert.equal(raw.isActive, false);
    assert.equal(f.connection.collections.get('knowledge_versions').length, 1);
    assert.equal(f.connection.collections.get('knowledge_chunks').length, 1);
    assert.deepEqual(await f.publicStore.list(), []);
    assert.deepEqual(await f.publicStore.searchDocuments(), []);
    assert.deepEqual(await f.publicStore.revalidatePublications(cached), []);
    assert.deepEqual((await f.publicStore.searchChunks('scholarship handbook')).records, []);
    const stub = await f.manager.get(f.actor, f.published.id);
    assert.equal(stub.content, ''); assert.equal(stub.title, 'Permanent removal pending');
    assert.equal(stub.supportingReferenceUrl, ''); assert.equal(stub.publicationHistory, undefined);
    assert.deepEqual(await f.manager.versions(f.actor, stub.id), []);
    await assert.rejects(f.manager.version(f.actor, stub.id, f.published.activeVersion), { status: 404 });
    await assert.rejects(f.manager.update(f.actor, stub.id, { content: input.content, expectedRevision: stub.revision }), { status: 404 });
    for (const action of ['publish', 'revise', 'unpublish']) await assert.rejects(f.manager.publication(f.actor, stub.id, action, { expectedRevision: stub.revision, confirmed: true, ...(action === 'unpublish' ? { reason: 'Correction' } : {}) }), { status: 409 });
    await assert.rejects(f.remove(), { status: 409 });
    f.connection.database.collection = original;
    await f.remove(stub);
    assert.equal(f.connection.collections.get('knowledge_sources')[0].permanentRemoval.state, 'complete');
    assert.deepEqual(f.connection.collections.get('knowledge_versions'), []);
    assert.deepEqual(f.connection.collections.get('knowledge_chunks'), []);
  }
});

test('failed revocation rolls back without performing content cleanup or reporting success', async () => {
  const f = await setup(); f.connection.controls.failWrites = true;
  await assert.rejects(f.remove(), { status: 503 });
  f.connection.controls.failWrites = false;
  assert.equal((await f.publicStore.list()).length, 1);
  assert.equal(f.connection.collections.get('knowledge_versions').length, 1);
});

test('two concurrent removals cannot erase twice and stale indexing/publication work cannot reactivate a tombstone', async () => {
  const f = await setup();
  const old = await f.manager.publication(f.actor, f.published.id, 'revise', { expectedRevision: f.published.revision, confirmed: true });
  const draft = await f.manager.update(f.actor, old.id, { content: input.content + ' Pending replacement.', expectedRevision: old.revision });
  const results = await Promise.allSettled([f.remove(draft), f.remove(draft)]);
  assert.equal(results.filter((row) => row.status === 'fulfilled').length, 1);
  const before = structuredClone(f.connection.collections.get('knowledge_sources'));
  await assert.rejects(f.manager.publication(f.actor, draft.id, 'publish', { expectedRevision: draft.revision, versionId: draft.draftVersion, confirmed: true }), { status: 409 });
  assert.deepEqual(f.connection.collections.get('knowledge_sources'), before);
  assert.deepEqual(f.connection.collections.get('knowledge_chunks'), []);
});

test('publication/unpublication/edit races honor revision ordering and never reactivate committed removal', async () => {
  for (const action of ['publish', 'unpublish', 'edit']) for (const removeFirst of [true, false]) {
    const f = await setup();
    const privateDraft = await f.manager.publication(f.actor, f.published.id, 'revise', { expectedRevision: f.published.revision, confirmed: true });
    const record = await f.manager.update(f.actor, privateDraft.id, { content: input.content + ' Pending republication.', expectedRevision: privateDraft.revision });
    const transition = () => action === 'edit'
      ? f.manager.update(f.actor, record.id, { content: input.content + ' Edited.', expectedRevision: record.revision })
      : f.manager.publication(f.actor, record.id, action, { expectedRevision: record.revision, confirmed: true, ...(action === 'publish' ? { versionId: record.draftVersion } : { reason: 'Correction' }) });
    const results = await Promise.allSettled(removeFirst ? [f.remove(record), transition()] : [transition(), f.remove(record)]);
    assert.equal(results.filter((row) => row.status === 'fulfilled').length, 1);
    if (removeFirst) { assert.deepEqual(await f.publicStore.list(), []); assert.deepEqual(f.connection.collections.get('knowledge_versions'), []); }
    else assert.equal(f.connection.collections.get('knowledge_sources')[0].permanentRemoval, undefined);
  }
});

test('deactivation and termination between removal phases leave revoked pending cleanup until authorized recovery', async () => {
  for (const mode of ['office', 'manager', 'assignment']) {
    const f = await setup();
    const original = f.connection.database.collection;
    let lifecycle;
    f.connection.database.collection = (name) => {
      const collection = original(name);
      if (name === 'knowledge_sources') {
        const update = collection.updateOne;
        collection.updateOne = async (filter, patch, options) => {
          const result = await update(filter, patch, options);
          // Queue the parent transaction after revocation but before cleanup, without mutating outside it.
          if (patch.$set?.permanentRemoval) lifecycle = assignmentTransaction(f.connection, async (session) => {
            if (mode !== 'assignment') await original(mode === 'office' ? 'offices' : 'users').updateOne({ id: mode === 'office' ? f.officeId : f.actor.id }, { $set: { active: false } }, { session });
            await endAssignments(f.connection.database, { userId: f.actor.id }, 'test-admin', 'test-revocation', session);
          });
          return result;
        };
      }
      return collection;
    };
    await assert.rejects(f.remove(), { status: 403 });
    await lifecycle;
    assert.equal(f.connection.collections.get('officeAssignments')[0].status, 'inactive');
    assert.equal(f.connection.collections.get('knowledge_sources')[0].permanentRemoval.state, 'pending');
    assert.deepEqual(await f.publicStore.list(), []);
  }
});

test('HTTP guards removal contracts and removes citations/answer generated while a deletion commits', async () => {
  const f = await setup(); let removeDuringAnswer = false;
  const student = await createStudentChatAuth();
  const server = createApiServer({ connection: f.connection, knowledgeStore: f.publicStore, logger, config: {}, authService: { ...student.authService, requireKnowledgeManager: async (header) => {
    if (header !== 'Bearer manager') throw Object.assign(new Error('Denied'), { status: header ? 403 : 401 }); return f.actor;
  } }, answerGenerator: async () => { if (removeDuringAnswer) await f.remove(); return 'Synthetic scholarship answer'; } });
  server.listen(0, '127.0.0.1'); await new Promise((resolve) => server.once('listening', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const endpoint = base + '/api/knowledge-manager/sources/' + f.published.id + '/permanent-delete';
  try {
    for (const token of ['', 'student', 'admin']) {
      const response = await fetch(endpoint, { method: 'POST', headers: token ? { authorization: 'Bearer ' + token } : {} });
      assert.ok([401, 403].includes(response.status));
    }
    const headers = { authorization: 'Bearer manager', 'content-type': 'application/json' };
    const malformed = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify({ ...requestFor(f.published), officeId: f.officeId }) });
    assert.equal(malformed.status, 400);
    const wrongMethod = await fetch(endpoint, { method: 'PATCH', headers, body: JSON.stringify(requestFor(f.published)) });
    assert.equal(wrongMethod.status, 404);
    removeDuringAnswer = true;
    const answer = await fetch(base + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json', authorization: student.authorization }, body: JSON.stringify({ question: 'scholarship handbook guidance' }) });
    assert.equal(answer.status, 409); assert.deepEqual((await answer.json()).sources, []);
    const repeated = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify(requestFor(f.published)) });
    assert.equal(repeated.status, 410);
  } finally { await new Promise((resolve) => server.close(resolve)); }
});

test('stale lexical/vector and pre-generation cached results cannot bypass removal; independent legacy remains eligible', async () => {
  const f = await setup();
  const cached = (await f.publicStore.searchChunks('scholarship handbook')).records;
  const chunks = structuredClone(f.connection.collections.get('knowledge_chunks'));
  await f.remove();
  f.connection.controls.vectorCandidates = chunks;
  assert.deepEqual((await f.publicStore.searchChunks('scholarship handbook', { queryEmbedding: [1], embeddingModel: 'synthetic' })).records, []);
  assert.deepEqual(await f.publicStore.revalidatePublications(cached), []);
  assert.deepEqual(await f.publicStore.revalidatePublications(cached.map(({ publicationGeneration, ...record }) => record)), []);
  const legacy = { sourceId: 'independent-legacy', dataStatus: 'verified', content: 'Independent legacy evidence' };
  assert.deepEqual(await f.publicStore.revalidatePublications([legacy]), [legacy]);
});

test('a new Office Manager may complete revoked cleanup without exposing content or losing accountability', async () => {
  const f = await setup(); const original = f.connection.database.collection;
  f.connection.database.collection = (name) => {
    const collection = original(name);
    if (name === 'knowledge_chunks') collection.deleteMany = async () => { throw new Error('Synthetic unavailable cleanup'); };
    return collection;
  };
  await assert.rejects(f.remove(), { status: 503 });
  f.connection.database.collection = original;
  const next = { id: randomUUID(), role: 'knowledge_manager' };
  await assignmentTransaction(f.connection, async (session) => {
    await endAssignments(f.connection.database, { userId: f.actor.id }, 'test-admin', 'handoff', session);
    await f.connection.database.collection('users').insertOne({ ...next, active: true }, { session });
    await f.connection.database.collection('officeAssignments').insertOne({ id: randomUUID(), userId: next.id, officeId: f.officeId, status: 'active' }, { session });
  });
  const stub = await f.manager.get(next, f.published.id);
  assert.equal(stub.content, '');
  await assert.rejects(f.remove(stub), { status: 403 });
  await assert.rejects(f.remove(stub, next, { reason: 'unauthorized_information' }), { status: 409 });
  await assert.rejects(f.manager.restore(next, stub.id, f.published.activeVersion, { expectedRevision: stub.revision }), { status: 404 });
  await assert.rejects(f.manager.trash(next, stub.id, { expectedRevision: stub.revision }), { status: 404 });
  await assert.rejects(f.manager.untrash(next, stub.id, { expectedRevision: stub.revision }), { status: 404 });
  await f.remove(stub, next);
  const audit = f.connection.collections.get('knowledge_sources')[0].permanentRemoval;
  assert.equal(audit.requestedBy, f.actor.id); assert.equal(audit.removedBy, next.id);
});

test('HTTP successful removal returns only minimal confirmation and no recoverable source snapshot', async () => {
  const f = await setup();
  const server = createApiServer({ connection: f.connection, knowledgeStore: f.publicStore, logger, config: {}, authService: { requireKnowledgeManager: async () => f.actor } });
  server.listen(0, '127.0.0.1'); await new Promise((resolve) => server.once('listening', resolve));
  try {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/knowledge-manager/sources/' + f.published.id + '/permanent-delete', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(requestFor(f.published)),
    });
    assert.equal(response.status, 200);
    const body = await response.json(); assert.equal(body.removal.state, 'complete');
    assert.equal(JSON.stringify(body).includes(input.title), false);
    assert.equal(JSON.stringify(body).includes(input.content), false);
    assert.equal(JSON.stringify(body).includes(input.supportingReferenceUrl), false);
  } finally { await new Promise((resolve) => server.close(resolve)); }
});
