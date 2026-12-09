import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const ts = createRequire(import.meta.url)('typescript');
const student = (id = 'student-one') => ({ token: `synthetic-${id}`, demo: false, user: { id, role: 'student' } });
const metadata = (id = 'saved-chat-one') => ({ id, title: 'Synthetic saved chat', updatedAt: '2026-12-07T00:00:00.000Z', revision: 1, messageCount: 2 });
const transcript = (id) => ({ ...metadata(id), messages: [{ id: 'message-user', sender: 'user', text: 'Synthetic question' }, { id: 'message-answer', sender: 'ai', text: 'Synthetic answer', sources: [{ title: 'TEST citation' }] }] });
const deferred = () => { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; };
const settle = async () => { await new Promise((resolve) => setTimeout(resolve, 0)); };

// Exercises the actual account store with controlled API replies, without browser storage or live data.
async function fixture() {
  const env = { session: student(), calls: [], effects: [], respond: async () => ({ items: [], nextCursor: null }) };
  const modules = {
    react: { useEffect: (effect) => env.effects.push(effect), useSyncExternalStore: (_subscribe, snapshot) => snapshot() },
    './auth': { useSession: () => env.session, getSession: () => env.session },
    './api': { apiRequest: async (path, options) => { env.calls.push({ path, options }); return env.respond(path, options); } },
  };
  const code = ts.transpileModule(await readFile(new URL('../../src/services/conversations.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const exports = {};
  new Function('require', 'exports', code)((name) => { assert.ok(modules[name], name); return modules[name]; }, exports);
  const render = () => { const state = exports.useConversations(); for (const effect of env.effects.splice(0)) effect(); return state; };
  return { env, render };
}

test('two history subscribers share a single initial metadata request and selected transcripts retain citations', async () => {
  const f = await fixture();
  f.env.respond = async (path) => path === '/api/conversations' ? { items: [metadata()], nextCursor: 'next-page' } : path.includes('?cursor=') ? { items: [metadata('saved-chat-two')], nextCursor: null } : { conversation: transcript() };
  f.render(); f.render(); await settle();
  assert.equal(f.env.calls.length, 1); assert.equal(f.env.calls[0].options.token, f.env.session.token);
  let state = f.render(); assert.equal(state.conversations[0].messageCount, 2); assert.deepEqual(state.conversations[0].messages, []);
  await state.select('saved-chat-one'); state = f.render();
  assert.equal(state.active.messages[1].sources[0].title, 'TEST citation'); assert.equal(state.detailLoadingId, null);
  await state.loadMore(); assert.match(f.env.calls.at(-1).path, /cursor=next-page/); assert.equal(f.render().error, ''); assert.equal(f.render().conversations.length, 2);
});

test('logout removes visible account history and a new sign-in restores the same Student from the API', async () => {
  const f = await fixture(); f.env.respond = async () => ({ items: [metadata()], nextCursor: null });
  f.render(); await settle(); assert.equal(f.render().conversations.length, 1);
  f.env.session = null; assert.equal(f.render().conversations.length, 0);
  f.env.session = { ...student(), token: 'synthetic-new-session' };
  assert.equal(f.render().conversations.length, 0); await settle();
  assert.equal(f.render().conversations[0].id, 'saved-chat-one'); assert.equal(f.env.calls.at(-1).options.token, 'synthetic-new-session');
  f.env.session = student('student-two'); f.env.respond = async () => ({ items: [], nextCursor: null });
  assert.equal(f.render().conversations.length, 0); await settle(); assert.equal(f.render().conversations.length, 0);
});

test('late list or transcript responses cannot populate a replacement session or a later chat selection', async () => {
  const f = await fixture(), list = deferred(); f.env.respond = () => list.promise;
  f.render(); f.env.session = student('student-two');
  f.env.respond = async () => ({ items: [], nextCursor: null }); f.render(); await settle();
  list.resolve({ items: [metadata()], nextCursor: null }); await settle(); assert.equal(f.render().conversations.length, 0);
  const g = await fixture(); g.env.respond = async () => ({ items: [metadata('saved-chat-one'), metadata('saved-chat-two')], nextCursor: null });
  g.render(); await settle(); const pending = deferred(); g.env.respond = () => pending.promise;
  const opening = g.render().select('saved-chat-one');
  g.env.respond = async () => ({ conversation: transcript('saved-chat-two') });
  await g.render().select('saved-chat-two'); pending.resolve({ conversation: transcript('saved-chat-one') }); await opening;
  assert.equal(g.render().active.id, 'saved-chat-two'); assert.equal(g.render().active.loaded, true);
});

test('load failures remain visible, block follow-up sends and allow an explicit successful retry', async () => {
  const f = await fixture(); f.env.respond = async () => { throw new Error('Synthetic unavailable'); };
  f.render(); await settle(); assert.match(f.render().error, /could not be loaded/);
  f.env.respond = async () => ({ items: [metadata()], nextCursor: null }); await f.render().refresh();
  f.env.respond = async () => { throw new Error('Synthetic read failed'); };
  await f.render().select('saved-chat-one'); assert.match(f.render().detailError, /could not be loaded/); assert.equal(f.render().begin('saved-chat-one'), false);
  f.env.respond = async () => ({ conversation: transcript() }); await f.render().select('saved-chat-one', true);
  assert.equal(f.render().detailError, ''); assert.equal(f.render().begin('saved-chat-one'), true);
});

test('uncertain chat saves block another turn until reopening the canonical server transcript', async () => {
  const f = await fixture(); f.render(); await settle(); const id = f.render().start();
  f.render().append(id, { sender: 'user', text: 'Unconfirmed question' }); f.render().uncertain();
  assert.equal(f.render().begin(id), false);
  f.env.respond = async () => ({ conversation: transcript(id) }); await f.render().select(id, true);
  assert.equal(f.render().active.revision, 1); assert.equal(f.render().active.messages.length, 2); assert.equal(f.render().begin(id), true);
});

test('confirmed deletion calls the owner API while logout never sends deletion, and errors retain the entry', async () => {
  const f = await fixture(); f.env.respond = async () => ({ items: [metadata()], nextCursor: null }); f.render(); await settle();
  f.env.respond = async () => { throw new Error('Synthetic delete failure'); }; await f.render().remove('saved-chat-one');
  assert.equal(f.render().conversations.length, 1); assert.match(f.render().error, /Deletion was not confirmed/);
  f.env.respond = async () => ({ deleted: true }); await f.render().remove('saved-chat-one');
  assert.equal(f.render().conversations.length, 0);
  assert.deepEqual(f.env.calls.at(-1).options.body, { confirmed: true }); assert.match(f.env.calls.at(-1).path, /\/delete$/);
  const calls = f.env.calls.length; f.env.session = null; f.render(); assert.equal(f.env.calls.length, calls);
});

test('demo conversations remain memory-only and starting a new chat does not delete earlier conversations', async () => {
  const f = await fixture(); f.env.session = { ...student(), demo: true, token: undefined }; f.render();
  const first = f.render().start(); f.render().append(first, { sender: 'user', text: 'Demo question' });
  f.render().start(); assert.equal(f.render().conversations.length, 2);
  await f.render().refresh(); f.render().uncertain(); assert.equal(f.render().detailError, ''); assert.equal(f.env.calls.length, 0);
});

test('a late initial list does not overwrite a newer canonical save or an optimistic in-flight question', async () => {
  const f = await fixture(), list = deferred(); f.env.respond = () => list.promise; f.render();
  const id = f.render().start(); f.render().accept({ ...transcript(id), revision: 2 });
  list.resolve({ items: [{ ...metadata(id), revision: 1 }], nextCursor: null }); await settle();
  assert.equal(f.render().active.revision, 2); assert.equal(f.render().active.messages.length, 2);
});

test('refreshing newer metadata blocks sends until that selected transcript is reopened', async () => {
  const f = await fixture(); f.render(); await settle();
  const id = f.render().start(); f.render().accept(transcript(id));
  f.env.respond = async () => ({ items: [{ ...metadata(id), revision: 2 }], nextCursor: null });
  await f.render().refresh(); assert.match(f.render().detailError, /chat changed/); assert.equal(f.render().begin(id), false);
});

test('refresh removes stale deleted entries without dropping a save completed while that refresh was pending', async () => {
  const f = await fixture(); f.render(); await settle();
  const removedId = f.render().start(); f.render().accept(transcript(removedId));
  f.env.respond = async () => ({ items: [], nextCursor: null }); await f.render().refresh();
  assert.equal(f.render().conversations.length, 0); assert.equal(f.render().activeId, null);
  const list = deferred(); f.env.respond = () => list.promise;
  const refreshing = f.render().refresh(), newId = f.render().start(); f.render().accept(transcript(newId));
  list.resolve({ items: [], nextCursor: null }); await refreshing;
  assert.equal(f.render().active.id, newId); assert.equal(f.render().active.messages.length, 2);
});
