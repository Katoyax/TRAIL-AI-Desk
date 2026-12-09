import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { createActivityLogStore, ensureActivityLogIndexes, adminActions } from '../src/db/activity-log-store.mjs';
import { createApiServer } from '../src/app.mjs';
import { createMemoryKnowledgeConnection } from './helpers/memory-knowledge.mjs';

const actor = { id: randomUUID(), name: 'Synthetic Administrator', role: 'admin' };
const logger = { error() {} };

// Exercises the production journal service with synthetic storage and a deterministic campus-day clock.
function fixture() {
  const connection = createMemoryKnowledgeConnection();
  const store = createActivityLogStore(connection, { logger, now: () => new Date('2026-12-07T16:00:00.000Z') });
  const events = () => connection.collections.get('adminActivityLogs') || [];
  return { connection, store, events };
}

test('journal stores only safe server identities and confirmed results, excluding credentials and account profiles', async () => {
  const f = fixture();
  const secret = randomBytes(32).toString('base64url');
  const target = { id: randomUUID(), name: 'Synthetic Private Student', email: 'private@example.test', studentIdNumber: 'SYNTHETIC-PRIVATE', passwordHash: secret, active: true };
  const result = { user: target, initialPassword: secret, resetUrl: 'https://example.test/' + secret };
  assert.equal(await f.store.record(actor, 'student.create', 'student', null, async () => {
    assert.equal(f.events()[0].outcome, 'unconfirmed', 'intent precedes the business operation');
    return result;
  }), result, 'one-time credential response is preserved');
  const entry = f.events()[0];
  assert.equal(entry.outcome, 'success'); assert.equal(entry.responseStatus, 201);
  assert.deepEqual(entry.target, { type: 'student', id: target.id, active: true });
  const output = JSON.stringify(await f.store.list());
  for (const omitted of [secret, target.name, target.email, target.studentIdNumber, 'passwordHash', 'initialPassword', 'resetUrl']) assert.ok(!output.includes(omitted));
});

test('every scoped action maps to its intended category and has no knowledge or announcement capture', async () => {
  const f = fixture();
  for (const [action, category] of Object.entries(adminActions)) {
    await f.store.record(actor, action, 'office', null, async () => ({ office: { id: randomUUID() } }));
    assert.equal(f.events().at(-1).category, category);
  }
  await assert.rejects(f.store.record(actor, 'announcement.publish', 'office', null, async () => {}), { status: 403 });
  assert.equal(f.events().length, 12);
});

test('journal does not execute a mutation when its initial write is unavailable or unacknowledged', async () => {
  let calls = 0;
  const f = fixture(); f.connection.controls.failWrites = true;
  for (const store of [f.store, createActivityLogStore(null), createActivityLogStore({ database: { collection: () => ({ insertOne: async () => ({ acknowledged: false }) }) } })]) {
    await assert.rejects(store.record(actor, 'student.create', 'student', null, async () => { calls++; }), { status: 503 });
  }
  assert.equal(calls, 0); assert.equal(f.events().length, 0);
});

test('result-write failure retains an unconfirmed intent and preserves successful one-time issuance', async () => {
  const f = fixture();
  const secret = randomBytes(24).toString('base64url');
  const response = { credential: { temporaryPassword: secret } };
  assert.equal(await f.store.record(actor, 'password.approve', 'password_request', randomUUID(), async () => {
    f.connection.controls.failWrites = true; return response;
  }), response);
  assert.equal(f.events()[0].outcome, 'unconfirmed');
  assert.ok(!JSON.stringify(f.events()).includes(secret));
});

test('rejected requests preserve their original error and sanitize errors and arbitrary target text', async () => {
  const f = fixture(); const secret = randomBytes(24).toString('base64url');
  const failure = Object.assign(new Error(secret), { status: 409 });
  await assert.rejects(f.store.record(actor, 'student.status', 'student', secret, async () => { throw failure; }), (error) => error === failure);
  assert.equal(f.events()[0].outcome, 'rejected');
  assert.equal(f.events()[0].responseStatus, 409);
  assert.ok(!JSON.stringify(f.events()).includes(secret));
  const first = await f.store.list(); const second = await f.store.list();
  assert.deepEqual(first, second, 'opaque references do not change on read');
});

test('ambiguous dependency failures remain unconfirmed even if part of the business operation finished', async () => {
  const f = fixture();
  await assert.rejects(f.store.record(actor, 'office.status', 'office', randomUUID(), async () => { throw Object.assign(new Error('Synthetic dependency failure'), { status: 503 }); }), { status: 503 });
  assert.equal(f.events()[0].outcome, 'unconfirmed');
});

test('audit reads use bounded deterministic cursor pages without dropping same-timestamp records', async () => {
  const f = fixture();
  for (let index = 0; index < 43; index++) await f.store.record(actor, 'office.create', 'office', null, async () => ({ office: { id: randomUUID() } }));
  const seen = []; let cursor;
  do {
    const page = await f.store.list(new URLSearchParams(cursor ? { cursor } : {}));
    assert.ok(page.items.length <= 20);
    seen.push(...page.items.map((item) => item.id)); cursor = page.nextCursor;
  } while (cursor);
  assert.equal(seen.length, 43); assert.equal(new Set(seen).size, 43);
});

test('filters use exact category, outcome, actor and inclusive Asia/Manila dates', async () => {
  const f = fixture();
  await f.store.record(actor, 'office.create', 'office', null, async () => ({ office: { id: randomUUID() } }));
  assert.equal((await f.store.list(new URLSearchParams({ from: '2026-12-08', to: '2026-12-08', category: 'offices', outcome: 'success', actorId: actor.id }))).items.length, 1);
  for (const filters of [{ to: '2026-12-07' }, { from: '2026-12-09' }, { category: 'accounts' }, { outcome: 'rejected' }, { actorId: randomUUID() }]) assert.equal((await f.store.list(new URLSearchParams(filters))).items.length, 0);
});

test('malformed filters, impossible dates and cursor injection fail before database access', async () => {
  const store = createActivityLogStore(null);
  for (const query of ['from=2026-02-30', 'from=2026-12-09&to=2026-12-07', 'to=tomorrow', 'category=knowledge', 'outcome=all', 'actorId=.*', 'cursor=bad', 'category=offices&category=accounts', 'limit=100000']) {
    await assert.rejects(store.list(new URLSearchParams(query)), { status: 400 }, query);
  }
});

test('journal reads do not leak unexpected nested fields from stored documents', async () => {
  const f = fixture();
  await f.store.record(actor, 'office.create', 'office', null, async () => ({ office: { id: randomUUID() } }));
  const secret = randomBytes(24).toString('base64url');
  Object.assign(f.events()[0], { rawBody: secret }); f.events()[0].actor.token = secret; f.events()[0].target.email = secret;
  assert.ok(!JSON.stringify(await f.store.list()).includes(secret));
});

test('activity index setup defines unique identities and chronological/filter indexes with no TTL', async () => {
  const indexes = [];
  await ensureActivityLogIndexes({ collection(name) { assert.equal(name, 'adminActivityLogs'); return { createIndex: async (keys, options) => indexes.push({ keys, options }) }; } });
  assert.equal(indexes.length, 4); assert.deepEqual(indexes[0], { keys: { id: 1 }, options: { unique: true } });
  assert.ok(indexes.every((item) => item.options?.expireAfterSeconds === undefined));
});

test('HTTP log reads reject unauthenticated, Student, KBM and demo callers and offer no write or delete API', async () => {
  const f = fixture();
  const authService = { requireAdmin: async (header) => {
    if (header !== 'Bearer synthetic-admin') throw Object.assign(new Error('Administrator access is required.'), { status: header ? 403 : 401 });
    return actor;
  } };
  const server = createApiServer({ activityStore: f.store, authService, knowledgeStore: {}, config: {}, aiConfig: {}, logger });
  server.listen(0, '127.0.0.1'); await new Promise((resolve) => server.once('listening', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    for (const token of ['', 'synthetic-student', 'synthetic-manager', 'demo-student']) {
      assert.equal((await fetch(base + '/api/admin/activity-logs', { headers: token ? { authorization: 'Bearer ' + token } : {} })).status, token ? 403 : 401);
    }
    for (const method of ['POST', 'PATCH', 'DELETE']) assert.equal((await fetch(base + '/api/admin/activity-logs', { method, headers: { authorization: 'Bearer synthetic-admin' } })).status, 404);
    const response = await fetch(base + '/api/admin/activity-logs', { headers: { authorization: 'Bearer synthetic-admin' } });
    assert.equal(response.status, 200); assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await response.json(), { items: [], nextCursor: null });
  } finally { await new Promise((resolve) => server.close(resolve)); }
});

test('HTTP account and password mutations record actual scoped results while journal failures block execution', async () => {
  const f = fixture(); let calls = 0;
  const targetId = randomUUID(); const secret = randomBytes(24).toString('base64url');
  const authService = {
    requireAdmin: async () => actor,
    provisionStudent: async () => { calls++; return { user: { id: targetId, active: true }, initialPassword: secret }; },
    provisionKnowledgeManager: async () => ({ user: { id: targetId, active: true }, initialPassword: secret }),
    updateStudentStatus: async () => ({ id: targetId, active: false }),
    updateKnowledgeManagerStatus: async () => ({ id: targetId, active: true }),
    requestStudentPasswordReset: async () => ({ message: 'Synthetic delivery accepted' }),
    approvePasswordResetRequest: async () => ({ request: { id: targetId, status: 'resolved' }, credential: { temporaryPassword: secret } }),
    updatePasswordResetRequest: async () => ({ id: targetId, status: 'dismissed' }),
  };
  const server = createApiServer({ connection: f.connection, authService, knowledgeStore: {}, config: {}, aiConfig: {}, logger });
  server.listen(0, '127.0.0.1'); await new Promise((resolve) => server.once('listening', resolve));
  const base = 'http://127.0.0.1:' + server.address().port + '/api/admin/';
  const request = (path, method = 'POST', body = {}) => fetch(base + path, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  try {
    const operations = [
      ['students', 'POST', 'student.create'], ['kb-managers', 'POST', 'kb_manager.create'],
      ['students/' + targetId + '/status', 'PATCH', 'student.status'], ['kb-managers/' + targetId + '/status', 'PATCH', 'kb_manager.status'],
      ['students/' + targetId + '/reset-password', 'POST', 'password.reset_email'],
      ['password-requests/' + targetId + '/approve-reset', 'POST', 'password.approve'], ['password-requests/' + targetId, 'PATCH', 'password.dismiss'],
      ['offices', 'POST', 'office.create', { name: 'Synthetic Office' }],
    ];
    for (const [path, method, action, body] of operations) {
      const response = await request(path, method, body);
      assert.ok([200, 201].includes(response.status), path);
      assert.equal(f.events().at(-1).action, action); assert.equal(f.events().at(-1).outcome, 'success');
    }
    const officeId = f.events().at(-1).target.id;
    for (const [suffix, action, body] of [['', 'office.update', { location: 'Synthetic location' }], ['/status', 'office.status', { active: true }]]) {
      assert.equal((await request('offices/' + officeId + suffix, 'PATCH', body)).status, 200);
      assert.equal(f.events().at(-1).action, action);
    }
    assert.ok(!JSON.stringify(f.events()).includes(secret));
    f.connection.controls.failWrites = true;
    assert.equal((await request('students')).status, 503); assert.equal(calls, 1);
  } finally { await new Promise((resolve) => server.close(resolve)); }
});
