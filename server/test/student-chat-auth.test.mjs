import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createApiServer } from '../src/app.mjs';
import { hashToken } from '../src/auth/service.mjs';
import { createStudentChatAuth } from './helpers/student-chat-auth.mjs';
import { requestChat } from '../../src/services/chat-api.mjs';

const record = { id: 'synthetic-source', sourceId: 'synthetic-source', title: 'TEST document requirements', category: 'Procedures',
  content: 'TEST ONLY. Submit the official request form for document requirements.', source: 'Synthetic evidence', office: 'TEST Office',
  keywords: ['document', 'request', 'requirements'], dataStatus: 'verified', verificationStatus: 'verified', isActive: true,
  metadata: { verifiedAt: new Date().toISOString(), verifiedBy: 'synthetic-reviewer' } };
const logger = { error() {}, warn() {}, info() {} };

// Uses the real session service and in-memory hashed session records; all external provider calls are trapped.
async function setup(t, overrides = {}) {
  const identity = await createStudentChatAuth(overrides);
  const calls = { retrieval: 0, embedding: 0, generation: 0, freshness: 0 };
  const nativeFetch = globalThis.fetch;
  t.mock.method(globalThis, 'fetch', async () => {
    calls.embedding++;
    return Response.json({ embedding: { values: Array(768).fill(1) } });
  });
  const store = { databaseStatus: 'connected',
    list: async () => [record],
    searchChunks: async () => { calls.retrieval++; return { records: [record], mode: 'lexical' }; },
    revalidatePublications: async (records) => { calls.freshness++; return records; },
  };
  const server = createApiServer({ authService: identity.authService, knowledgeStore: store, logger,
    aiConfig: { GEMINI_API_KEY: 'synthetic-never-sent' }, config: {},
    answerGenerator: async () => { calls.generation++; return 'TEST document requirements [1]'; } });
  server.listen(0, '127.0.0.1'); await new Promise((resolve) => server.once('listening', resolve));
  t.after(async () => { await new Promise((resolve) => server.close(resolve)); });
  const base = 'http://127.0.0.1:' + server.address().port;
  const chat = (authorization = identity.authorization, body = JSON.stringify({ question: 'Document request requirements' })) => nativeFetch(base + '/api/chat', {
    method: 'POST', headers: { 'content-type': 'application/json', ...(authorization ? { authorization } : {}) }, body,
  });
  return { ...identity, calls, chat, base, nativeFetch };
}

test('valid Student session reaches existing retrieval/generation and preserves the chat/citation response', async (t) => {
  const f = await setup(t); const response = await f.chat();
  assert.equal(response.status, 200); const body = await response.json();
  assert.equal(body.answer, 'TEST document requirements [1]');
  assert.equal(body.sources[0].id, record.id); assert.equal(body.generation, 'ai');
  assert.equal(body.retrieval.mode, 'lexical'); assert.equal(body.retrieval.count, 1);
  assert.equal(f.calls.embedding, 1); assert.equal(f.calls.retrieval, 1); assert.equal(f.calls.generation, 1);
  assert.equal(f.calls.freshness, 2);
  assert.equal(JSON.stringify(body).includes(f.token), false);
});

test('missing, malformed and unknown Student credentials fail before parsing, retrieval or any provider work', async (t) => {
  const f = await setup(t);
  for (const authorization of ['', 'Basic invalid', 'Bearer invalid', 'Bearer ' + randomBytes(32).toString('base64url')]) {
    const response = await f.chat(authorization, '{invalid JSON');
    assert.equal(response.status, 401);
    const body = await response.json(); assert.deepEqual(Object.keys(body), ['error']);
    assert.equal(JSON.stringify(body).includes(f.token), false);
  }
  assert.deepEqual(f.calls, { retrieval: 0, embedding: 0, generation: 0, freshness: 0 });
});

test('expired sessions cannot incur retrieval or provider work', async (t) => {
  const f = await setup(t); f.advance(3600001);
  assert.equal((await f.chat()).status, 401);
  assert.deepEqual(f.calls, { retrieval: 0, embedding: 0, generation: 0, freshness: 0 });
});

test('revoked unexpired sessions cannot incur retrieval or provider work', async (t) => {
  const f = await setup(t);
  await f.store.deleteSessionByHash(hashToken(f.token));
  assert.equal((await f.chat()).status, 401);
  assert.deepEqual(f.calls, { retrieval: 0, embedding: 0, generation: 0, freshness: 0 });
});

for (const [name, user, status] of [
  ['inactive Student', { active: false }, 401],
  ['credential-version revoked Student', { credentialVersion: 2 }, 401],
  ['Admin', { role: 'admin' }, 403],
  ['Knowledge-Base Manager', { role: 'knowledge_manager' }, 403],
  ['Student requiring initial password change', { mustChangePassword: true }, 403],
]) test(name + ' cannot use Student Chat or trigger provider work', async (t) => {
  const f = await setup(t, user);
  assert.equal((await f.chat()).status, status);
  assert.deepEqual(f.calls, { retrieval: 0, embedding: 0, generation: 0, freshness: 0 });
});

test('deactivation after issuing a valid session rejects its next chat request', async (t) => {
  const f = await setup(t);
  await f.store.updateStudentActive({ userId: f.user.id, active: false });
  assert.equal((await f.chat()).status, 401);
  assert.deepEqual(f.calls, { retrieval: 0, embedding: 0, generation: 0, freshness: 0 });
});

test('knowledge/category GET access remains anonymous and cannot trigger chat generation', async (t) => {
  const f = await setup(t);
  for (const path of ['/api/knowledge', '/api/offices', '/api/calendar']) {
    assert.equal((await f.nativeFetch(f.base + path)).status, 200);
  }
  assert.equal(f.calls.generation, 0); assert.equal(f.calls.embedding, 0);
});

test('chat transport sends bearer only in headers, bounds history and preserves response content', async () => {
  const token = randomBytes(32).toString('base64url'); let captured;
  const body = { answer: 'Unchanged answer', sources: [{ title: 'Unchanged citation' }] };
  const result = await requestChat('https://synthetic.test/', 'Question', Array.from({ length: 12 }, () => ({ role: 'user', content: 'Earlier' })), async (url, options) => {
    captured = { url, options }; return Response.json(body);
  }, token);
  assert.deepEqual(result, body); assert.equal(captured.url, 'https://synthetic.test/api/chat');
  assert.equal(captured.options.headers.authorization, 'Bearer ' + token);
  assert.equal(JSON.parse(captured.options.body).conversation.length, 8);
  assert.equal(captured.options.body.includes(token), false); assert.equal(captured.url.includes(token), false);
});

test('chat transport rejects missing credentials without fetching and retains 401/403 status for session handling', async () => {
  let calls = 0;
  const fetcher = async () => { calls++; return Response.json({ error: 'Rejected session' }, { status: 401 }); };
  await assert.rejects(requestChat('https://synthetic.test', 'Question', [], fetcher), { status: 401 });
  assert.equal(calls, 0);
  for (const status of [401, 403]) await assert.rejects(requestChat('https://synthetic.test', 'Question', [], async () => Response.json({ error: 'Rejected session' }, { status }), 'synthetic-credential'), { status });
});
