import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';

const savedWindow = globalThis.window;
const keys = [];
afterEach(() => {
  if (savedWindow === undefined) delete globalThis.window;
  else globalThis.window = savedWindow;
  for (const key of keys.splice(0)) delete globalThis[key];
});
const dataUrl = (source) => 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
const userFor = (role, mustChangePassword = false) => ({ id: randomUUID(), name: 'Test account', email: 'test@example.test', role, mustChangePassword });

// Loads the actual frontend auth module with isolated React, API and tab storage dependencies.
async function setup() {
  const storage = new Map();
  globalThis.window = { sessionStorage: {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  } };
  const key = 'sessionTest' + randomUUID(); keys.push(key);
  const state = { calls: [], async request(path) { throw new Error('Unconfigured synthetic API: ' + path); } };
  globalThis[key] = state;
  const helper = stripTypeScriptTypes(await readFile(new URL('../../src/services/web-session.ts', import.meta.url), 'utf8'));
  const source = stripTypeScriptTypes(await readFile(new URL('../../src/services/auth.ts', import.meta.url), 'utf8'))
    .replace("'react'", JSON.stringify(dataUrl('export const useSyncExternalStore = (subscribe, snapshot) => snapshot();')))
    .replace("'./api'", JSON.stringify(dataUrl("export const apiUrl = 'http://synthetic.test'; export const apiRequest = (path, options) => { const state = globalThis[" + JSON.stringify(key) + "]; state.calls.push({ path, options }); return state.request(path, options); };")))
    .replace("'./web-session'", JSON.stringify(dataUrl(helper)));
  // Reloading the module simulates losing the in-memory session on a full page refresh.
  const reload = () => import(dataUrl(source + '\n// ' + randomUUID()));
  return { storage, state, reload };
}

test('all three roles restore only after backend verification and retain mandatory password change', async () => {
  for (const role of ['student', 'admin', 'knowledge_manager']) {
    const f = await setup();
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + 60000).toISOString();
    const user = userFor(role, role !== 'admin');
    f.state.request = async (path) => path === '/api/auth/login' ? { token, expiresAt, user } : { user };
    const first = await f.reload();
    await first.signIn(user.email, 'synthetic input', { requiredRole: role });
    assert.deepEqual(JSON.parse([...f.storage.values()][0]), { token, expiresAt });
    const refreshed = await f.reload();
    assert.equal(refreshed.getSession(), null);
    assert.equal(refreshed.useSessionRestoration(), 'loading');
    await refreshed.restoreSession();
    assert.equal(refreshed.getSession().user.role, role);
    assert.equal(refreshed.getSession().user.mustChangePassword, role !== 'admin');
    assert.equal(f.state.calls.at(-1).path, '/api/auth/me');
    refreshed.signOut();
    assert.equal(f.storage.size, 0);
    const loggedOut = await f.reload(); await loggedOut.restoreSession();
    assert.equal(loggedOut.getSession(), null);
  }
});

test('forced session verification suspends protected access and applies backend password-change or role updates', async () => {
  for (const mode of ['initial-password', 'role']) {
    const f = await setup(); const token = randomBytes(32).toString('base64url');
    f.storage.set('trail.web-session.v1', JSON.stringify({ token, expiresAt: new Date(Date.now() + 60000).toISOString() }));
    f.state.request = async () => ({ user: userFor('student') });
    const auth = await f.reload(); await auth.restoreSession();
    let release;
    f.state.request = () => new Promise((resolve) => { release = resolve; });
    const pending = auth.restoreSession(true);
    assert.equal(auth.getSession(), null); assert.equal(auth.useSessionRestoration(), 'loading'); assert.equal(f.storage.size, 1);
    release({ user: userFor(mode === 'role' ? 'knowledge_manager' : 'student', mode === 'initial-password') });
    await pending;
    assert.equal(auth.getSession().token, token);
    assert.equal(auth.getSession().user.role, mode === 'role' ? 'knowledge_manager' : 'student');
    assert.equal(auth.getSession().user.mustChangePassword, mode === 'initial-password');
    assert.equal(auth.useSessionRestoration(), 'ready');
  }
});

test('failed forced validation retains storage without access and logout defeats delayed forced restoration', async () => {
  const f = await setup(); const token = randomBytes(32).toString('base64url');
  f.storage.set('trail.web-session.v1', JSON.stringify({ token, expiresAt: new Date(Date.now() + 60000).toISOString() }));
  f.state.request = async () => ({ user: userFor('student') });
  const auth = await f.reload(); await auth.restoreSession();
  f.state.request = async () => { throw Object.assign(new Error('Synthetic network failure'), { status: 503 }); };
  await auth.restoreSession(true);
  assert.equal(auth.getSession(), null); assert.equal(auth.useSessionRestoration(), 'error'); assert.equal(f.storage.size, 1);
  f.state.request = async () => ({ user: userFor('student') }); await auth.restoreSession();
  let release;
  f.state.request = (path) => path === '/api/auth/me' ? new Promise((resolve) => { release = resolve; }) : Promise.resolve({});
  const pending = auth.restoreSession(true); auth.signOut(); release({ user: userFor('student') }); await pending;
  assert.equal(auth.getSession(), null); assert.equal(f.storage.size, 0);
});

test('invalid backend sessions clear credentials while transient errors block access and permit retry', async () => {
  for (const status of [401, 403, 503, undefined]) {
    const f = await setup();
    f.storage.set('trail.web-session.v1', JSON.stringify({ token: randomBytes(32).toString('base64url'), expiresAt: new Date(Date.now() + 60000).toISOString(), role: 'admin' }));
    f.state.request = async () => { throw Object.assign(new Error('Synthetic failure'), { status }); };
    const auth = await f.reload(); await auth.restoreSession();
    assert.equal(auth.getSession(), null);
    if (status === 401 || status === 403) {
      assert.equal(auth.useSessionRestoration(), 'ready'); assert.equal(f.storage.size, 0);
    } else {
      assert.equal(auth.useSessionRestoration(), 'error'); assert.equal(f.storage.size, 1);
      f.state.request = async () => ({ user: userFor('student') });
      await auth.restoreSession();
      assert.equal(auth.getSession().user.role, 'student');
    }
  }
});

test('expired, malformed and demo credentials cannot restore access', async () => {
  for (const raw of ['invalid JSON', JSON.stringify({ role: 'admin', authenticated: true }),
    JSON.stringify({ token: randomBytes(32).toString('base64url'), expiresAt: new Date(Date.now() - 1000).toISOString() })]) {
    const f = await setup(); f.storage.set('trail.web-session.v1', raw);
    const auth = await f.reload(); await auth.restoreSession();
    assert.equal(auth.getSession(), null); assert.equal(f.storage.size, 0); assert.equal(f.state.calls.length, 0);
  }
  const f = await setup(); const auth = await f.reload();
  await auth.authenticateDemo('student@ustp.edu.ph', 'student123');
  assert.equal(f.storage.size, 0);
  const refreshed = await f.reload(); await refreshed.restoreSession();
  assert.equal(refreshed.getSession(), null);
});

test('logout during validation prevents a delayed response from restoring the session', async () => {
  const f = await setup();
  f.storage.set('trail.web-session.v1', JSON.stringify({ token: randomBytes(32).toString('base64url'), expiresAt: new Date(Date.now() + 60000).toISOString() }));
  let complete;
  f.state.request = (path) => path === '/api/auth/logout' ? Promise.resolve({}) : new Promise((resolve) => { complete = resolve; });
  const auth = await f.reload(); const pending = auth.restoreSession();
  auth.signOut(); complete({ user: userFor('admin') }); await pending;
  assert.equal(auth.getSession(), null); assert.equal(f.storage.size, 0);
  assert.equal(f.state.calls.at(-1).path, '/api/auth/logout');
});

test('malformed successful verification never trusts a stored role or grants access', async () => {
  const f = await setup();
  f.storage.set('trail.web-session.v1', JSON.stringify({ token: randomBytes(32).toString('base64url'), expiresAt: new Date(Date.now() + 60000).toISOString(), user: userFor('admin') }));
  f.state.request = async () => ({ user: { role: 'admin' } });
  const auth = await f.reload(); await auth.restoreSession();
  assert.equal(auth.getSession(), null); assert.equal(auth.useSessionRestoration(), 'error');
});

test('duplicate startup effects share one validation and denied browser storage grants no access', async () => {
  const f = await setup();
  f.storage.set('trail.web-session.v1', JSON.stringify({ token: randomBytes(32).toString('base64url'), expiresAt: new Date(Date.now() + 60000).toISOString() }));
  let complete;
  f.state.request = () => new Promise((resolve) => { complete = resolve; });
  const auth = await f.reload();
  const first = auth.restoreSession(); const second = auth.restoreSession();
  assert.equal(first, second); assert.equal(f.state.calls.length, 1);
  complete({ user: userFor('knowledge_manager') }); await first;
  assert.equal(auth.getSession().user.role, 'knowledge_manager');
  Object.defineProperty(globalThis.window, 'sessionStorage', { get() { throw new Error('Synthetic storage denial'); } });
  const refreshed = await f.reload(); await refreshed.restoreSession();
  assert.equal(refreshed.getSession(), null); assert.equal(refreshed.useSessionRestoration(), 'ready');
});
