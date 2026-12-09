import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createConcernStore, ensureConcernIndexes } from '../src/db/concern-store.mjs';
import { createMemoryKnowledgeConnection, seedManagerOffice } from './helpers/memory-knowledge.mjs';
import { createKnowledgeStore } from '../src/db/knowledge-store.mjs';
import { createApiServer } from '../src/app.mjs';

const logger = { error() {}, warn() {}, info() {} };

// Creates synthetic identities and an assigned Office without touching a real database or provider.
function setup() {
  const connection = createMemoryKnowledgeConnection();
  const manager = { id: randomUUID(), role: 'knowledge_manager', name: 'Synthetic KBM' };
  const student = { id: randomUUID(), role: 'student', name: 'Synthetic Student' };
  const officeId = seedManagerOffice(connection, manager);
  connection.collections.get('users').push({ ...student, active: true });
  let time = new Date('2026-12-09T10:00:00Z');
  const store = createConcernStore(connection, { now: () => time });
  const input = (extra = {}) => ({ officeId, subject: 'TEST ONLY certificate request', category: 'Documents', details: 'Synthetic private concern; no real student information.', submissionKey: randomUUID(), ...extra });
  const update = (record, extra = {}) => ({ expectedRevision: record.revision, requestId: randomUUID(), body: 'Synthetic reply for isolated testing.', ...extra });
  return { connection, manager, student, officeId, store, input, update, advance: (days) => { time = new Date(time.getTime() + days * 86400000); } };
}

test('concerns persist privately with server-owned identity, truthful initial state and no institutional RAG entry', async () => {
  const f = setup();
  assert.deepEqual(await f.store.offices(f.student), [{ id: f.officeId, name: 'TEST Office' }]);
  const saved = await f.store.create(f.student, f.input());
  assert.equal(saved.concern.status, 'saved'); assert.equal(saved.concern.expiresAt, null);
  assert.equal(saved.concern.studentName, f.student.name); assert.equal(saved.concern.studentId, undefined);
  assert.equal(saved.concern.submissionKey, undefined); assert.equal(saved.concern.fingerprint, undefined);
  assert.equal(f.connection.collections.get('concerns').length, 1);
  const restored = createConcernStore(f.connection);
  assert.equal((await restored.get(f.student, saved.concern.id)).details, saved.concern.details);
  const knowledge = createKnowledgeStore(f.connection, { config: {}, logger });
  assert.deepEqual(await knowledge.list(), []); assert.deepEqual((await knowledge.searchChunks('certificate')).records, []);
});

test('Student ownership, exact roles and current Office assignment protect every private read and update', async () => {
  const f = setup(); const record = (await f.store.create(f.student, f.input())).concern;
  const other = { id: randomUUID(), role: 'student' };
  f.connection.collections.get('users').push({ ...other, active: true });
  const otherManager = { id: randomUUID(), role: 'knowledge_manager' }; seedManagerOffice(f.connection, otherManager);
  for (const actor of [other, otherManager]) {
    assert.deepEqual((await f.store.list(actor)).items, []);
    await assert.rejects(f.store.get(actor, record.id), { status: 404 });
    await assert.rejects(f.store.update(actor, record.id, f.update(record)), { status: 404 });
  }
  for (const actor of [null, { ...f.student, role: 'admin' }, { ...f.student, demo: true }]) await assert.rejects(f.store.get(actor, record.id), { status: 403 });
  await assert.rejects(f.store.update(f.student, record.id, f.update(record, { status: 'closed' })), { status: 400 });
  f.connection.collections.get('officeAssignments').find((row) => row.officeId === f.officeId).status = 'inactive';
  await assert.rejects(f.store.get(f.manager, record.id), { status: 403 });
  assert.equal((await f.store.get(f.student, record.id)).id, record.id);
});

test('current Office handoff transfers handling authority and deactivated parents revoke access', async () => {
  const f = setup(); const record = (await f.store.create(f.student, f.input())).concern;
  const assignment = f.connection.collections.get('officeAssignments')[0];
  assignment.status = 'inactive';
  const next = { id: randomUUID(), role: 'knowledge_manager' };
  f.connection.collections.get('users').push({ ...next, active: true });
  f.connection.collections.get('officeAssignments').push({ id: randomUUID(), userId: next.id, officeId: f.officeId, status: 'active' });
  assert.equal((await f.store.get(next, record.id)).id, record.id);
  await assert.rejects(f.store.get(f.manager, record.id), { status: 403 });
  f.connection.collections.get('offices')[0].active = false;
  await assert.rejects(f.store.get(next, record.id), { status: 409 });
  assert.deepEqual(await f.store.offices(f.student), []);
  f.connection.collections.get('users').find((row) => row.id === f.student.id).active = false;
  await assert.rejects(f.store.get(f.student, record.id), { status: 403 });
});

test('submission retries and simultaneous duplicates produce one record, while reused keys cannot overwrite content', async () => {
  const f = setup(); const input = f.input();
  const results = await Promise.all([f.store.create(f.student, input), f.store.create(f.student, input), f.store.create(f.student, { ...input, submissionKey: randomUUID() })]);
  assert.equal(new Set(results.map((result) => result.concern.id)).size, 1);
  assert.equal(f.connection.collections.get('concerns').length, 1);
  await assert.rejects(f.store.create(f.student, { ...input, details: 'Different synthetic private text' }), { status: 409 });
});

test('invalid recipients, injection, password-change and assignment conflicts cannot create concern records', async () => {
  const f = setup();
  for (const changes of [{ studentId: f.student.id }, { status: 'closed' }, { officeId: { $ne: '' } }, { category: 'Invented' }, { details: 'short' }, { subject: 'x' }, { details: 'x'.repeat(2001) }]) await assert.rejects(f.store.create(f.student, f.input(changes)), { status: 400 });
  await assert.rejects(f.store.create(f.student, f.input({ officeId: randomUUID() })), { status: 409 });
  f.connection.collections.get('users').find((row) => row.id === f.student.id).mustChangePassword = true;
  await assert.rejects(f.store.create(f.student, f.input()), { status: 403 });
  f.connection.collections.get('users').find((row) => row.id === f.student.id).mustChangePassword = false;
  f.connection.collections.get('officeAssignments').push({ id: randomUUID(), userId: f.manager.id, officeId: randomUUID(), status: 'active' });
  assert.deepEqual(await f.store.offices(f.student), []);
  await assert.rejects(f.store.create(f.student, f.input()), { status: 409 });
  assert.equal(f.connection.collections.get('concerns')?.length || 0, 0);
});

test('durable per-account rate limits survive store recreation and duplicate retry remains safe at the limit', async () => {
  const f = setup(); let first;
  for (let index = 0; index < 5; index++) { const input = f.input({ subject: 'TEST ONLY request ' + index }); first ||= input; await f.store.create(f.student, input); }
  await assert.rejects(createConcernStore(f.connection, { now: () => new Date('2026-12-09T10:00:00Z') }).create(f.student, f.input({ subject: 'TEST ONLY sixth request' })), { status: 429 });
  assert.equal((await f.store.create(f.student, first)).duplicate, true);
});

test('KBM replies and status history persist; stale revisions and duplicate clicks cannot overwrite or duplicate updates', async () => {
  const f = setup(); const record = (await f.store.create(f.student, f.input())).concern;
  const input = f.update(record);
  const [one, two] = await Promise.all([f.store.update(f.manager, record.id, input), f.store.update(f.manager, record.id, input)]);
  assert.equal(one.revision, 1); assert.equal(two.events.length, 1); assert.equal(two.status, 'in_progress');
  assert.equal(two.events[0].requestId, undefined); assert.equal(two.events[0].fingerprint, undefined);
  await assert.rejects(f.store.update(f.student, record.id, f.update(record)), { status: 409 });
  const replied = await f.store.update(f.student, record.id, f.update(two));
  assert.equal(replied.events.length, 2); assert.equal(replied.events[1].actorRole, 'student');
  await assert.rejects(f.store.update(f.manager, record.id, { ...input, body: 'Changed content for the same retry reference' }), { status: 409 });
});

test('closing requires an explanation, expires after 90 days and rejects reads even before TTL cleanup', async () => {
  const f = setup(); const record = (await f.store.create(f.student, f.input())).concern;
  await assert.rejects(f.store.update(f.manager, record.id, f.update(record, { status: 'closed', body: '' })), { status: 400 });
  const input = f.update(record, { status: 'closed' });
  const closed = await f.store.update(f.manager, record.id, input);
  assert.equal(closed.expiresAt, '2027-03-09T10:00:00.000Z');
  assert.equal((await f.store.update(f.manager, record.id, input)).events.length, 1);
  await assert.rejects(f.store.update(f.manager, record.id, f.update(closed, { status: 'in_progress' })), { status: 409 });
  f.advance(89); assert.equal((await f.store.get(f.student, record.id)).status, 'closed');
  f.advance(1);
  await assert.rejects(f.store.get(f.student, record.id), { status: 404 });
  await assert.rejects(f.store.get(f.manager, record.id), { status: 404 });
  assert.deepEqual((await f.store.list(f.student)).items, []);
  assert.equal(f.connection.collections.get('concerns').length, 1, 'TTL lag never grants read access');
});

test('concern lists page metadata deterministically and malformed cursors/status cannot widen access', async () => {
  const f = setup();
  for (let index = 0; index < 23; index++) { await f.store.create(f.student, f.input({ subject: 'TEST ONLY request ' + index })); f.advance(1); }
  const first = await f.store.list(f.manager); const second = await f.store.list(f.manager, { cursor: first.nextCursor });
  assert.equal(first.items.length, 20); assert.equal(second.items.length, 3);
  assert.equal(new Set([...first.items, ...second.items].map((item) => item.id)).size, 23);
  assert.equal(first.items[0].details, undefined); assert.equal(first.items[0].events, undefined);
  await assert.rejects(f.store.list(f.student, { cursor: 'bad' }), { status: 400 });
  await assert.rejects(f.store.list(f.student, { status: 'officially_resolved' }), { status: 400 });
});

test('storage failure returns no success and transaction rollback preserves the original concern', async () => {
  const f = setup(); const record = (await f.store.create(f.student, f.input())).concern;
  f.connection.controls.failWrites = true;
  await assert.rejects(f.store.update(f.manager, record.id, f.update(record)), { status: 503 });
  assert.equal(f.connection.collections.get('concerns')[0].revision, 0);
  await assert.rejects(createConcernStore(null).list(f.student), { status: 503 });
});

test('index setup defines private ownership, retry uniqueness and exact 90-day-date TTL behavior', async () => {
  const indexes = [];
  await ensureConcernIndexes({ collection: (name) => ({ createIndex: async (keys, options) => indexes.push({ name, keys, options }) }) });
  assert.equal(indexes.length, 5); assert.ok(indexes.every((item) => item.name === 'concerns'));
  assert.ok(indexes.some((item) => item.keys.submissionKey && item.options.unique));
  assert.ok(indexes.some((item) => item.keys.expiresAt && item.options.expireAfterSeconds === 0));
});

test('HTTP concern routes enforce exact roles, keep Admin out, return truthful receipts and never call AI', async (t) => {
  const f = setup(); let calls = 0;
  const actors = { student: f.student, manager: f.manager, admin: { id: randomUUID(), role: 'admin' } };
  const server = createApiServer({ connection: f.connection, config: {}, aiConfig: {}, logger,
    authService: { requireRole: async (header, role) => {
      const actor = actors[header?.replace('Bearer ', '')];
      if (!actor) throw Object.assign(new Error('Sign in required.'), { status: 401 });
      if (actor.role !== role) throw Object.assign(new Error('Access denied.'), { status: 403 });
      return actor;
    } }, answerGenerator: async () => { calls++; return ''; } });
  server.listen(0, '127.0.0.1'); await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const request = (path, token, body) => fetch('http://127.0.0.1:' + server.address().port + path, { method: body === undefined ? 'GET' : 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  assert.equal((await request('/api/concerns', '')).status, 401);
  for (const token of ['admin', 'manager']) assert.equal((await request('/api/concerns', token)).status, 403);
  for (const token of ['admin', 'student']) assert.equal((await request('/api/knowledge-manager/concerns', token)).status, 403);
  const response = await request('/api/concerns', 'student', f.input()); assert.equal(response.status, 201);
  const saved = await response.json(); assert.match(saved.receipt, /Saved by TRAIL/); assert.match(saved.receipt, /does not confirm/);
  assert.equal((await request('/api/knowledge-manager/concerns/' + saved.concern.id, 'manager')).status, 200);
  const reply = await request('/api/knowledge-manager/concerns/' + saved.concern.id + '/updates', 'manager', f.update(saved.concern));
  assert.equal(reply.status, 200);
  const read = await (await request('/api/concerns/' + saved.concern.id, 'student')).json(); assert.equal(read.concern.events.length, 1);
  assert.equal(calls, 0);
});
