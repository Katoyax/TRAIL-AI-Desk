import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { Buffer } from 'node:buffer';
import { Readable } from 'node:stream';
import { createAuthService, provisionUser } from '../src/auth/service.mjs';
import { createMongoAuthStore } from '../src/auth/store.mjs';
import { createOfficeStore } from '../src/db/office-store.mjs';
import { createAssignmentStore, assignmentTransaction } from '../src/db/assignment-store.mjs';
import { createOfficeKnowledgeStore } from '../src/db/office-knowledge-store.mjs';
import { createKnowledgeStore } from '../src/db/knowledge-store.mjs';
import { createApiServer } from '../src/app.mjs';
import { createFixturePlan, trackFixtureConnection } from './fixtures.mjs';

const quiet = { info() {}, warn() {}, error() {} };
const secret = () => randomBytes(32).toString('base64url');
const revision = (source) => ({ expectedRevision: source.revision });
const confirmed = (source) => ({ ...revision(source), confirmed: true });

// Exercises the actual HTTP request handler without listening on a port or contacting any provider.
export async function invokeAcceptanceRequest(server, path, { method = 'GET', body, token } = {}) {
  const request = Readable.from(body ? [Buffer.from(JSON.stringify(body))] : []);
  Object.assign(request, { url: path, method, headers: token ? { authorization: `Bearer ${token}` } : {}, socket: { remoteAddress: '127.0.0.1' } });
  const handler = server.listeners('request')[0];
  let status, headers, bytes;
  await handler(request, {
    writeHead(code, values) { status = code; headers = values; },
    end(value) { bytes = Buffer.isBuffer(value) ? value : Buffer.from(value || ''); },
  });
  assert.ok(status, 'The HTTP handler must complete a response.');
  return { status, headers, bytes };
}

// Runs only behind the harness identity/empty-database/index gates; imports alone never create fixtures.
export async function runScenarios(rawConnection, config, { evidence = () => {} } = {}) {
  const plan = createFixturePlan();
  const manifest = [];
  const connection = trackFixtureConnection(rawConnection, manifest, evidence);
  const database = connection.database;
  const authStore = createMongoAuthStore(connection);
  const auth = createAuthService({ connection, store: authStore, config, emailSender: null, logger: quiet });
  const offices = createOfficeStore(connection);
  const assignments = createAssignmentStore(connection);
  const knowledge = createOfficeKnowledgeStore(connection, { config, logger: quiet });
  // Public reads can query the legacy knowledge collection, but this harness never writes to it.
  const publicStore = createKnowledgeStore(rawConnection, { config, logger: quiet, fetchSource: async () => { throw new Error('External fetching is forbidden.'); } });
  const results = [];
  let currentStage = 'accounts';
  function passed(name) { results.push(name); evidence({ stage: name, status: 'passed' }); }
  evidence({ stage: 'fixtures', runId: plan.runId, status: 'started' });
  try {
    const adminPassword = secret();
    const admin = await provisionUser(authStore, { ...plan.accounts[0], password: adminPassword });
    const adminSession = await auth.login({ email: admin.email, password: adminPassword, role: 'admin' });
    await auth.requireAdmin(`Bearer ${adminSession.token}`);
    const accounts = [];
    for (const input of plan.accounts.slice(1)) {
      const { role, ...fields } = input;
      const created = role === 'student' ? await auth.provisionStudent(fields) : await auth.provisionKnowledgeManager(fields);
      const initial = await auth.login({ email: input.email, password: created.initialPassword, role });
      await assert.rejects(auth.requireRole(`Bearer ${initial.token}`, role), { status: 403 });
      const password = secret();
      await auth.changeInitialPassword(`Bearer ${initial.token}`, { currentPassword: created.initialPassword, password, confirmPassword: password });
      await assert.rejects(auth.getCurrentUser(`Bearer ${initial.token}`), { status: 401 });
      const session = await auth.login({ email: input.email, password, role });
      await auth.requireRole(`Bearer ${session.token}`, role);
      accounts.push({ user: session.user, token: session.token });
    }
    const [student, , managerOne, managerTwo] = accounts;
    await assert.rejects(auth.requireAdmin(`Bearer ${student.token}`), { status: 403 });
    passed(currentStage);

    currentStage = 'offices-assignments-transactions';
    const officeOne = await offices.create(plan.offices[0]);
    const officeTwo = await offices.create(plan.offices[1]);
    const first = await assignments.assign({ userId: managerOne.user.id, officeId: officeOne.id }, admin);
    const second = await assignments.assign({ userId: managerTwo.user.id, officeId: officeTwo.id }, admin);
    assert.equal((await assignments.assign({ userId: managerOne.user.id, officeId: officeOne.id }, admin)).id, first.id);
    await assert.rejects(assignments.assign({ userId: managerTwo.user.id, officeId: officeOne.id }, admin), { status: 409 });
    const before = await database.collection('offices').findOne({ id: officeOne.id });
    await assert.rejects(assignmentTransaction(connection, async (session) => {
      await database.collection('offices').updateOne({ id: officeOne.id }, { $set: { active: false } }, { session });
      throw new Error('Controlled acceptance rollback');
    }), { status: 503 });
    assert.deepEqual(await database.collection('offices').findOne({ id: officeOne.id }), before);
    passed(currentStage);

    currentStage = 'versions-trash-private-deletion';
    let draft = await knowledge.create(managerOne.user, plan.source);
    const originalVersion = draft.draftVersion;
    draft = await knowledge.update(managerOne.user, draft.id, { content: plan.source.content + ' Saved second snapshot.', ...revision(draft) });
    const secondVersion = draft.draftVersion;
    draft = await knowledge.restore(managerOne.user, draft.id, originalVersion, revision(draft));
    assert.equal(draft.content, plan.source.content);
    assert.equal((await knowledge.versions(managerOne.user, draft.id)).length, 3);
    await knowledge.deleteDraftVersion(managerOne.user, draft.id, secondVersion, confirmed(draft));
    draft = await knowledge.get(managerOne.user, draft.id);
    await assert.rejects(knowledge.version(managerOne.user, draft.id, secondVersion), { status: 404 });
    draft = await knowledge.trash(managerOne.user, draft.id, revision(draft));
    assert.equal((await knowledge.trashList(managerOne.user)).some((item) => item.id === draft.id), true);
    draft = await knowledge.untrash(managerOne.user, draft.id, revision(draft));
    draft = await knowledge.trash(managerOne.user, draft.id, revision(draft));
    await knowledge.deleteTrashDraft(managerOne.user, draft.id, { ...confirmed(draft), reason: 'invalid_information' });
    assert.equal(await database.collection('knowledge_versions').findOne({ sourceId: draft.id }), null);
    assert.equal((await database.collection('knowledge_sources').findOne({ _id: draft.id })).permanentRemoval.state, 'complete');
    passed(currentStage);

    currentStage = 'publication-rollback-concurrency';
    let source = await knowledge.create(managerOne.user, { ...plan.source, title: plan.source.title + ' publication' });
    // Controlled saved-file fixture before publication; no live upload feature is implied.
    const bytes = Buffer.from(plan.source.content);
    await database.collection('knowledge_versions').updateOne({ _id: source.draftVersion, sourceId: source.id },
      { $set: { file: bytes, fileName: 'acceptance-only.txt', mimeType: 'text/plain' } });
    // Fail after chunk writes inside the real transaction, never through a server failpoint.
    const failingDatabase = new Proxy(database, { get(target, property) {
      if (property !== 'collection') return typeof target[property] === 'function' ? target[property].bind(target) : target[property];
      return (name) => {
        const collection = target.collection(name);
        return new Proxy(collection, { get(store, method) {
          if (name === 'knowledge_chunks' && method === 'insertMany') return async (...args) => {
            await store.insertMany(...args); throw new Error('Controlled acceptance indexing failure');
          };
          return typeof store[method] === 'function' ? store[method].bind(store) : store[method];
        } });
      };
    } });
    const failing = createOfficeKnowledgeStore({ ...connection, database: failingDatabase }, { config, logger: quiet });
    const publishInput = { ...confirmed(source), versionId: source.draftVersion };
    await assert.rejects(failing.publication(managerOne.user, source.id, 'publish', publishInput), { status: 503 });
    assert.equal(await database.collection('knowledge_chunks').findOne({ sourceId: source.id }), null);
    assert.equal((await knowledge.get(managerOne.user, source.id)).revision, source.revision);
    const release = await Promise.allSettled([
      knowledge.publication(managerOne.user, source.id, 'publish', publishInput),
      knowledge.publication(managerOne.user, source.id, 'publish', publishInput),
    ]);
    assert.equal(release.filter((item) => item.status === 'fulfilled').length, 1);
    assert.equal(release.find((item) => item.status === 'rejected').reason.status, 409);
    source = await knowledge.get(managerOne.user, source.id);
    assert.equal(source.activeVersion, publishInput.versionId);
    passed(currentStage);

    currentStage = 'student-retrieval-anonymous-documents';
    const api = createApiServer({ connection, authService: auth, knowledgeStore: publicStore, config, aiConfig: config, logger: quiet });
    const docPath = `/api/documents/${source.id}`;
    const document = await invokeAcceptanceRequest(api, docPath);
    assert.equal(document.status, 200); assert.deepEqual(document.bytes, bytes);
    assert.equal(document.headers['cache-control'], 'no-store');
    const chat = await invokeAcceptanceRequest(api, '/api/chat', { method: 'POST', token: student.token, body: { question: 'handbook guidance' } });
    assert.equal(chat.status, 200);
    assert.ok(JSON.parse(chat.bytes.toString()).sources.some((item) => item.sourceId === source.id || item.id === source.id));
    assert.equal((await invokeAcceptanceRequest(api, '/api/chat', { method: 'POST', body: { question: 'handbook guidance' } })).status, 401);
    passed(currentStage);

    currentStage = 'revise-unpublish-republish-stale-generations';
    const candidates = (await publicStore.searchChunks('handbook')).records;
    source = await knowledge.publication(managerOne.user, source.id, 'unpublish', { ...confirmed(source), reason: 'Acceptance-only document withdrawal' });
    assert.equal((await invokeAcceptanceRequest(api, docPath)).status, 404);
    assert.deepEqual(await publicStore.revalidatePublications(candidates), []);
    source = await knowledge.publication(managerOne.user, source.id, 'publish', { ...confirmed(source), versionId: source.draftVersion });
    assert.equal((await invokeAcceptanceRequest(api, docPath)).status, 200);
    const oldVersion = source.activeVersion;
    source = await knowledge.publication(managerOne.user, source.id, 'revise', confirmed(source));
    source = await knowledge.update(managerOne.user, source.id, { content: plan.source.content + ' A private revision.', ...revision(source) });
    assert.equal((await knowledge.get(managerOne.user, source.id)).activeVersion, oldVersion);
    assert.deepEqual((await invokeAcceptanceRequest(api, docPath)).bytes, bytes);
    source = await knowledge.publication(managerOne.user, source.id, 'publish', { ...confirmed(source), versionId: source.draftVersion });
    assert.deepEqual(await publicStore.revalidatePublications(candidates), []);
    // The new saved version has no file: an old generation must not supply fallback bytes.
    assert.equal((await invokeAcceptanceRequest(api, docPath)).status, 404);
    source = await knowledge.publication(managerOne.user, source.id, 'unpublish', { ...confirmed(source), reason: 'Acceptance-only withdrawal test' });
    assert.equal((await invokeAcceptanceRequest(api, docPath)).status, 404);
    assert.equal((await publicStore.list()).some((item) => item.id === source.id), false);
    source = await knowledge.publication(managerOne.user, source.id, 'publish', { ...confirmed(source), versionId: source.draftVersion });
    passed(currentStage);

    currentStage = 'handoff-concurrency-deactivation';
    await assignments.end(first.id, admin);
    await assignments.end(second.id, admin);
    const competition = await Promise.allSettled([
      assignments.assign({ userId: managerOne.user.id, officeId: officeOne.id }, admin),
      assignments.assign({ userId: managerTwo.user.id, officeId: officeOne.id }, admin),
    ]);
    assert.equal(competition.filter((item) => item.status === 'fulfilled').length, 1);
    assert.equal(competition.find((item) => item.status === 'rejected').reason.status, 409);
    const winner = competition.find((item) => item.status === 'fulfilled').value;
    await assignments.end(winner.id, admin);
    await assignments.assign({ userId: managerTwo.user.id, officeId: officeOne.id }, admin);
    await assert.rejects(knowledge.get(managerOne.user, source.id), { status: 403 });
    assert.equal((await knowledge.get(managerTwo.user, source.id)).createdBy, managerOne.user.id);
    source = await knowledge.publication(managerTwo.user, source.id, 'revise', confirmed(source));
    source = await knowledge.update(managerTwo.user, source.id, { content: plan.source.content + ' Handoff revision.', ...revision(source) });
    const overlap = await Promise.allSettled([
      knowledge.publication(managerTwo.user, source.id, 'publish', { ...confirmed(source), versionId: source.draftVersion }),
      offices.update(officeOne.id, { active: false }, true, admin),
    ]);
    assert.equal(overlap[1].status, 'fulfilled');
    if (overlap[0].status === 'rejected') assert.ok([403, 409].includes(overlap[0].reason.status));
    assert.equal((await assignments.list(managerTwo.user.id)).some((item) => item.status === 'active'), false);
    assert.equal((await authStore.findUserById(managerTwo.user.id)).active, true);
    await offices.update(officeOne.id, { active: true }, true, admin);
    assert.equal((await assignments.list(managerTwo.user.id)).some((item) => item.status === 'active'), false);
    await assignments.assign({ userId: managerTwo.user.id, officeId: officeOne.id }, admin);
    source = await knowledge.get(managerTwo.user, source.id);
    passed(currentStage);

    currentStage = 'published-removal-persistence-receipt';
    await knowledge.permanentDelete(managerTwo.user, source.id, { ...confirmed(source), reason: 'invalid_information', expectedPublicationGeneration: source.publication.generation });
    assert.equal(await database.collection('knowledge_versions').findOne({ sourceId: source.id }), null);
    assert.equal(await database.collection('knowledge_chunks').findOne({ sourceId: source.id }), null);
    assert.equal((await invokeAcceptanceRequest(api, docPath)).status, 404);
    assert.equal((await publicStore.list()).some((item) => item.id === source.id), false);
    // Retain one live publication for a separately authorized read-only post-restart comparison.
    let retained = await knowledge.create(managerTwo.user, { ...plan.source, title: plan.source.title + ' retained' });
    retained = await knowledge.publication(managerTwo.user, retained.id, 'publish', { ...confirmed(retained), versionId: retained.draftVersion });
    const persistence = { sourceId: retained.id, officeId: officeOne.id, versionId: retained.activeVersion,
      revision: retained.revision, generation: retained.publication.generation };
    passed(currentStage);
    return { runId: plan.runId, scenarios: results, manifest, persistence,
      manual: ['Browser login/forms/downloads and responsive UI', 'Owned-process restart, repeated identity preflight and persistence receipt comparison',
        'Deterministic two-client transaction interleavings and process/network interruption'] };
  } catch {
    evidence({ stage: currentStage, status: 'failed', runId: plan.runId, manifest });
    throw new Error('A synthetic acceptance scenario failed; inspect the sanitized stage and tracked identifiers.');
  }
}

// Compares retained publication identity after a separately authorized restart; performs no writes or connections.
export async function verifyPersistenceReceipt(connection, receipt) {
  const source = await connection.database.collection('knowledge_sources').findOne({ _id: receipt.sourceId });
  assert.ok(source);
  assert.equal(source.officeId, receipt.officeId); assert.equal(source.revision, receipt.revision);
  assert.equal(source.activeVersion, receipt.versionId); assert.equal(source.publication?.generation, receipt.generation);
  const store = createKnowledgeStore(connection, { config: { KNOWLEDGE_DEMO_ENABLED: 'false' }, logger: quiet });
  assert.equal((await store.list()).some((item) => item.id === receipt.sourceId), true);
  return { persistence: 'matched' };
}
