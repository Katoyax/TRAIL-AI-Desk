import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';

const keys = [];
const dataUrl = (source) => 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
afterEach(() => { for (const key of keys.splice(0)) delete globalThis[key]; });

// Executes the actual typed service with injected sessions and transport, without network or browser storage.
async function setup() {
  const key = 'concernClient' + randomUUID(); keys.push(key);
  class ApiError extends Error { constructor(status) { super('Synthetic API error'); this.status = status; } }
  const state = { session: { token: randomUUID(), demo: false, user: { role: 'student' } }, calls: [], signOuts: 0, ApiError, request: async () => ({ items: [], concern: { id: 'synthetic' }, nextCursor: null }) };
  globalThis[key] = state;
  const stateCode = 'const state = globalThis[' + JSON.stringify(key) + '];';
  const source = stripTypeScriptTypes(await readFile(new URL('../../src/services/concerns.ts', import.meta.url), 'utf8'))
    .replace("'./api'", JSON.stringify(dataUrl(stateCode + 'export const ApiError = state.ApiError; export const apiRequest = (path, options) => { state.calls.push({ path, options }); return state.request(path, options); };')))
    .replace("'./auth'", JSON.stringify(dataUrl(stateCode + 'export const getSession = () => state.session; export const signOut = () => { state.signOuts++; state.session = null; };')));
  return { state, client: await import(dataUrl(source + '\n// ' + randomUUID())) };
}

test('concern client sends private Student/KBM endpoints, encoded cursors, retry references and revision without adding identity', async () => {
  const { state, client } = await setup(); const signal = new AbortController().signal;
  await client.listConcerns(false, 'in_progress', 'cursor+value', signal);
  assert.equal(new URL(state.calls[0].path, 'http://test').searchParams.get('cursor'), 'cursor+value');
  assert.equal(state.calls[0].options.signal, signal); assert.equal(state.calls[0].options.token, state.session.token);
  const input = { officeId: randomUUID(), subject: 'TEST ONLY concern', category: 'Other', details: 'Synthetic text', submissionKey: client.concernRequestId() };
  await client.submitConcern(input); assert.equal(state.calls[1].path, '/api/concerns'); assert.deepEqual(state.calls[1].options.body, input);
  assert.match(input.submissionKey, /^[a-f0-9-]{36}$/);
  await client.updateConcern(false, 'id/with space', { body: 'Synthetic reply', requestId: client.concernRequestId(), expectedRevision: 2 });
  assert.equal(state.calls[2].path, '/api/concerns/id%2Fwith%20space/replies');
  state.session.user.role = 'knowledge_manager';
  await client.updateConcern(true, 'record', { body: 'Synthetic closing explanation', status: 'closed', requestId: client.concernRequestId(), expectedRevision: 3 });
  assert.equal(state.calls[3].path, '/api/knowledge-manager/concerns/record/updates');
  assert.equal(state.calls[3].options.body.expectedRevision, 3);
});

test('concern client refuses anonymous, demo, wrong-role and password-change sessions before transport', async () => {
  const { state, client } = await setup();
  for (const session of [null, { token: 'test', demo: true, user: { role: 'student' } }, { token: 'test', user: { role: 'admin' } }, { token: 'test', user: { role: 'student', mustChangePassword: true } }]) {
    state.session = session; await assert.rejects(client.listConcerns(false));
  }
  state.session = { token: 'test', user: { role: 'knowledge_manager' } }; await assert.rejects(client.listConcerns(false));
  state.session.user.role = 'student'; await assert.rejects(client.listConcerns(true));
  assert.equal(state.calls.length, 0);
});

test('an old concern 401 cannot sign out a replacement session and dependency failures remain visible', async () => {
  const { state, client } = await setup();
  state.request = async () => { state.session = { ...state.session, token: randomUUID() }; throw new state.ApiError(401); };
  await assert.rejects(client.listConcerns(false), { status: 401 }); assert.equal(state.signOuts, 0);
  state.request = async () => { throw new state.ApiError(503); };
  await assert.rejects(client.listConcerns(false), { status: 503 }); assert.equal(state.signOuts, 0);
  state.request = async () => { throw new state.ApiError(401); };
  await assert.rejects(client.listConcerns(false), { status: 401 }); assert.equal(state.signOuts, 1);
});
