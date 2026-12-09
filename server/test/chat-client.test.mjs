import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const ts = createRequire(new URL('../../package.json', import.meta.url))('typescript');
const student = () => ({ token: 'synthetic-student-session', expiresAt: new Date(Date.now() + 3600000).toISOString(), demo: false,
  user: { id: 'student-id', name: 'Synthetic Student', email: 'student@example.test', role: 'student', mustChangePassword: false } });
const deferred = () => { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; };

// Executes the actual frontend chat service with controlled session restoration and transport dependencies.
async function setup() {
  const state = { session: student(), calls: [], restorations: [], signOuts: 0, response: { answer: 'Existing response', sources: [{ title: 'Existing citation' }] } };
  state.restore = async () => {};
  state.respond = async () => state.response;
  const modules = {
    './auth': { getSession: () => state.session, restoreSession: async (force = false) => { state.restorations.push(force); await state.restore(force); }, signOut: () => { state.signOuts++; state.session = null; } },
    './api': { apiUrl: 'https://synthetic.test' },
    './chat-api.mjs': { requestChat: async (...args) => { state.calls.push(args); return state.respond(...args); } },
    '../data/demo-knowledge': { isPersonalInformationQuestion: () => false, retrieveKnowledge: () => ({ title: 'Demo source', content: 'DEMO ONLY', category: 'Test', office: 'Synthetic', source: 'Synthetic', lastUpdated: 'Unverified' }) },
  };
  const source = await readFile(new URL('../../src/services/chat.ts', import.meta.url), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const exports = {};
  new Function('require', 'exports', code)((name) => { assert.ok(modules[name], 'Unexpected chat dependency'); return modules[name]; }, exports);
  return { state, ask: exports.askTrail };
}

test('Student chat waits for session restoration and then forwards the current bearer without altering citations', async () => {
  const f = await setup(); const gate = deferred(); f.state.session = null;
  f.state.restore = async () => { await gate.promise; f.state.session = student(); };
  const pending = f.ask('Document question', []);
  assert.equal(f.state.calls.length, 0);
  gate.resolve(); const response = await pending;
  assert.deepEqual(response, f.state.response);
  assert.equal(f.state.calls.length, 1); assert.equal(f.state.calls[0][4], f.state.session.token);
});

test('unverified restoration and ineligible role/password states cannot send Student chat', async () => {
  for (const mode of ['unverified', 'admin', 'knowledge_manager', 'initial-password']) {
    const f = await setup();
    if (mode === 'unverified') f.state.session = null;
    else if (mode === 'initial-password') f.state.session.user.mustChangePassword = true;
    else f.state.session.user.role = mode;
    await assert.rejects(f.ask('Question', []), { status: mode === 'unverified' ? 401 : 403 });
    assert.equal(f.state.calls.length, 0); assert.equal(f.state.signOuts, 0);
  }
});

test('locally expired and backend-revoked sessions clear existing session state without retry', async () => {
  const expired = await setup(); expired.state.session.expiresAt = new Date(Date.now() - 1).toISOString();
  await assert.rejects(expired.ask('Question', []), { status: 401 });
  assert.equal(expired.state.signOuts, 1); assert.equal(expired.state.calls.length, 0);
  const revoked = await setup(); revoked.state.respond = async () => { throw Object.assign(new Error('Expired or revoked'), { status: 401 }); };
  await assert.rejects(revoked.ask('Question', []), { status: 401 });
  assert.equal(revoked.state.signOuts, 1); assert.equal(revoked.state.calls.length, 1);
});

test('forbidden Student chat refreshes backend identity so mandatory password routing can take effect', async () => {
  const f = await setup();
  f.state.respond = async () => { throw Object.assign(new Error('Change password first'), { status: 403 }); };
  f.state.restore = async (force) => { if (force) f.state.session = { ...student(), user: { ...student().user, mustChangePassword: true } }; };
  await assert.rejects(f.ask('Question', []), { status: 403 });
  assert.deepEqual(f.state.restorations, [false, true]);
  assert.equal(f.state.session.user.mustChangePassword, true); assert.equal(f.state.signOuts, 0); assert.equal(f.state.calls.length, 1);
});

test('delayed rejected or successful chat responses never clear or answer into a replacement session', async () => {
  for (const reject of [true, false]) {
    const f = await setup(); const gate = deferred(); f.state.respond = () => gate.promise;
    const pending = f.ask('Question', []); await Promise.resolve(); await Promise.resolve();
    f.state.session = { ...student(), token: 'different-session' };
    if (reject) gate.reject(Object.assign(new Error('Old rejected request'), { status: 401 })); else gate.resolve(f.state.response);
    await assert.rejects(pending);
    assert.equal(f.state.session.token, 'different-session'); assert.equal(f.state.signOuts, 0);
  }
});

test('persistent chat forwards its revision and rejects an unconfirmed save from an older backend', async () => {
  const f = await setup(); const identity = { conversationId: 'synthetic-chat-one', expectedRevision: 2 };
  await assert.rejects(f.ask('Question', [], identity), /history was not confirmed/);
  assert.deepEqual(f.state.calls[0][5], identity); assert.equal(f.state.signOuts, 0);
  f.state.response = { ...f.state.response, conversation: { id: identity.conversationId, revision: 3, messages: [] } };
  assert.deepEqual((await f.ask('Question', [], identity)).conversation, f.state.response.conversation);
});

test('temporary chat errors retain the session and explicit demo chat stays offline', async () => {
  const f = await setup(); const original = f.state.session;
  f.state.respond = async () => { throw Object.assign(new Error('Temporary storage failure'), { status: 503 }); };
  await assert.rejects(f.ask('Question', []), { status: 503 });
  assert.equal(f.state.session, original); assert.equal(f.state.signOuts, 0);
  const demo = await setup(); demo.state.session = { ...student(), token: undefined, demo: true };
  const response = await demo.ask('Demo question', []);
  assert.equal(response.sources[0].dataStatus, 'demo_unverified'); assert.equal(demo.state.calls.length, 0);
});
