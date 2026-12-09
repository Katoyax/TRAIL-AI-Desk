import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';

const keys = [];
const dataUrl = (source) => 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
afterEach(() => { for (const key of keys.splice(0)) delete globalThis[key]; });

// Loads the actual client with isolated sessions and API calls, without network access or browser storage.
async function setup() {
  const key = 'activityTest' + randomUUID(); keys.push(key);
  class ApiError extends Error { constructor(status) { super('Synthetic API error'); this.status = status; } }
  const state = { session: { token: randomUUID(), demo: false, user: { role: 'admin' } }, calls: [], signOuts: 0, ApiError,
    request: async () => ({ items: [], nextCursor: null }) };
  globalThis[key] = state;
  const stateCode = 'const state = globalThis[' + JSON.stringify(key) + '];';
  const source = stripTypeScriptTypes(await readFile(new URL('../../src/services/activity-logs.ts', import.meta.url), 'utf8'))
    .replace("'./api'", JSON.stringify(dataUrl(stateCode + 'export const ApiError = state.ApiError; export const apiRequest = (path, options) => { state.calls.push({ path, options }); return state.request(path, options); };')))
    .replace("'./auth'", JSON.stringify(dataUrl(stateCode + 'export const getSession = () => state.session; export const signOut = () => { state.signOuts++; state.session = null; };')));
  return { state, client: await import(dataUrl(source + '\n// ' + randomUUID())) };
}

test('activity client forwards an encoded exact-filter cursor read with the current token and cancellation signal', async () => {
  const { state, client } = await setup(); const controller = new AbortController();
  await client.listAdminActivities({ category: ' offices ', actorId: 'Admin reference', from: '2026-12-07' }, 'synthetic+cursor', controller.signal);
  const { path, options } = state.calls[0]; const url = new URL(path, 'http://synthetic.test');
  assert.equal(url.pathname, '/api/admin/activity-logs'); assert.equal(url.searchParams.get('category'), 'offices');
  assert.equal(url.searchParams.get('actorId'), 'Admin reference'); assert.equal(url.searchParams.get('cursor'), 'synthetic+cursor');
  assert.equal(options.token, state.session.token); assert.equal(options.signal, controller.signal); assert.equal(options.body, undefined);
});

test('activity client refuses absent, demo, Student and KBM sessions before any API request', async () => {
  const { state, client } = await setup();
  for (const session of [null, { token: 'synthetic', demo: true, user: { role: 'admin' } }, { token: 'synthetic', user: { role: 'student' } }, { token: 'synthetic', user: { role: 'knowledge_manager' } }]) {
    state.session = session; await assert.rejects(client.listAdminActivities(), /Administrator access/);
  }
  assert.equal(state.calls.length, 0);
});

test('activity client signs out only the session whose request was unauthorized and retains dependency errors', async () => {
  const { state, client } = await setup();
  state.request = async () => { throw new state.ApiError(503); };
  await assert.rejects(client.listAdminActivities(), { status: 503 }); assert.equal(state.signOuts, 0);
  state.request = async () => { state.session = { ...state.session, token: randomUUID() }; throw new state.ApiError(401); };
  await assert.rejects(client.listAdminActivities(), { status: 401 }); assert.equal(state.signOuts, 0);
  state.request = async () => { throw new state.ApiError(401); };
  await assert.rejects(client.listAdminActivities(), { status: 401 }); assert.equal(state.signOuts, 1);
});
