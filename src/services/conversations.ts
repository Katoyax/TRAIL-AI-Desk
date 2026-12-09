import { useEffect, useSyncExternalStore } from 'react';
import { getSession, useSession } from './auth';
import type { Session } from './auth';
import { apiRequest } from './api';
import type { ChatSource, CheckVerification } from './chat';

export type DeskMessage = { id: string; text: string; sender: 'user' | 'ai'; sources?: ChatSource[]; verification?: CheckVerification; error?: boolean; retryQuestion?: string };
export type Conversation = { id: string; title: string; updatedAt: string; revision?: number; messageCount?: number; messages: DeskMessage[]; loaded?: boolean };
type State = { activeId: string | null; conversations: Conversation[]; pendingId: string | null; loading: boolean; detailLoadingId: string | null; error: string; detailError: string; nextCursor: string | null };
const empty: State = { activeId: null, conversations: [], pendingId: null, loading: false, detailLoadingId: null, error: '', detailError: '', nextCursor: null };
let sequence = 0;
const uniqueId = () => `${Date.now()}-${++sequence}-${Math.random().toString(36).slice(2, 12)}`;

// Keeps account data in memory only while the verified session is current; the API owns durable history.
function createStore(session?: Session) {
  let state = empty;
  let started = false;
  let selection = 0;
  const listeners = new Set<() => void>();
  const live = Boolean(session && !session.demo && session.token && session.user.role === 'student');
  const current = () => !session || getSession() === session;
  const update = (next: State) => { if (current()) { state = next; listeners.forEach((listener) => listener()); } };
  // Replaces one canonical transcript after a confirmed server read or save.
  const accept = (item: Conversation) => {
    update({ ...state, conversations: [{ ...item, loaded: true }, ...state.conversations.filter((entry) => entry.id !== item.id)].sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)) });
  };
  // Loads one page once per session, merging without erasing newly started chats or in-flight edits.
  const load = async (more = false) => {
    if (!live || state.loading || !current()) return;
    const before = new Map(state.conversations.map((item) => [item.id, item.revision]));
    started = true;
    update({ ...state, loading: true, error: '' });
    try {
      const result = await apiRequest<{ items: Omit<Conversation, 'messages'>[]; nextCursor: string | null }>(`/api/conversations${more && state.nextCursor ? `?cursor=${encodeURIComponent(state.nextCursor)}` : ''}`, { token: session?.token });
      if (!current()) return;
      const existing = new Map(state.conversations.map((item) => [item.id, item]));
      // Refresh resets loaded pages, but keeps unsaved drafts and saves completed after this read began.
      const merged = new Map(state.conversations.filter((item) => more || !item.revision || state.pendingId === item.id || !before.has(item.id) || before.get(item.id) !== item.revision).map((item) => [item.id, item]));
      for (const item of result.items) {
        const local = existing.get(item.id);
        // Keep a loaded transcript only when its revision still matches the server metadata.
        merged.set(item.id, !local || ((item.revision || 0) > (local.revision || 0) && state.pendingId !== item.id) ? { ...item, messages: [], loaded: false } : local);
      }
      const activeId = state.activeId && merged.has(state.activeId) ? state.activeId : null;
      if (state.activeId && !activeId) selection++;
      const changedSelection = state.activeId && merged.get(state.activeId)?.loaded === false && !state.detailLoadingId;
      update({ ...state, conversations: [...merged.values()].sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)), nextCursor: result.nextCursor,
        activeId, detailError: changedSelection ? 'This chat changed. Reopen it before sending another question.' : activeId ? state.detailError : '', detailLoadingId: activeId ? state.detailLoadingId : null });
    } catch { update({ ...state, error: 'Saved chats could not be loaded. Check your connection and refresh history.' }); }
    finally { update({ ...state, loading: false }); }
  };
  // Fetches the chosen transcript; stale responses cannot replace a later selection or another session.
  const select = async (id: string, force = false) => {
    if (state.pendingId || !current()) return;
    const item = state.conversations.find((entry) => entry.id === id);
    if (!item) return;
    const request = ++selection;
    update({ ...state, activeId: id, detailError: '', detailLoadingId: live && (force || !item.loaded) ? id : null });
    if (!live || (!force && item.loaded)) return;
    try {
      const result = await apiRequest<{ conversation: Conversation }>(`/api/conversations/${encodeURIComponent(id)}`, { token: session?.token });
      if (!current() || request !== selection) return;
      accept(result.conversation);
    } catch { if (request === selection) update({ ...state, detailError: 'This chat could not be loaded. Reopen it before sending another question.' }); }
    finally { if (request === selection) update({ ...state, detailLoadingId: null }); }
  };
  return {
    snapshot: () => state,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    ensureLoaded: () => { if (!started) void load(); },
    refresh: () => load(), loadMore: () => load(true), select, accept,
    start: () => { const id = uniqueId(); selection++; update({ ...state, activeId: id, detailError: '', detailLoadingId: null, conversations: [{ id, title: 'New conversation', updatedAt: new Date().toISOString(), revision: 0, messages: [], loaded: true }, ...state.conversations] }); return id; },
    begin: (id: string) => { if (state.pendingId || state.detailLoadingId || state.detailError) return false; update({ ...state, pendingId: id }); return true; },
    finish: (id: string) => { if (state.pendingId === id) update({ ...state, pendingId: null }); },
    append: (id: string, message: Omit<DeskMessage, 'id'>) => {
      update({ ...state, conversations: state.conversations.map((item) => item.id === id ? {
        ...item, title: item.messages.length === 0 && message.sender === 'user' ? message.text.slice(0, 80) : item.title,
        updatedAt: new Date().toISOString(), messages: [...item.messages, { ...message, id: uniqueId() }],
      } : item) });
    },
    // A failed response may have committed on the server; require a read before another turn.
    uncertain: () => { if (live) update({ ...state, detailError: 'Saving this exchange was not confirmed. Reopen the chat to check saved history, or start a new chat.' }); },
    // Deletion is explicit and remains separate from signing out.
    remove: async (id: string) => {
      if (state.pendingId || state.loading || !current()) return;
      update({ ...state, loading: true, error: '' });
      try {
        if (live) {
          try { await apiRequest(`/api/conversations/${encodeURIComponent(id)}/delete`, { method: 'POST', token: session?.token, body: { confirmed: true } }); }
          catch (error) { if ((error as { status?: number }).status !== 404) throw error; }
        }
        selection++;
        update({ ...state, conversations: state.conversations.filter((entry) => entry.id !== id), activeId: state.activeId === id ? null : state.activeId, detailError: '', detailLoadingId: null });
      } catch { update({ ...state, error: 'Deletion was not confirmed. Refresh history before trying again.' }); }
      finally { update({ ...state, loading: false }); }
    },
    clear: () => update(empty),
  };
}

const stores = new WeakMap<Session, ReturnType<typeof createStore>>();
const guestStore = createStore();
const serverSnapshot = () => empty;

// Shares one account-scoped store across Student screens and restores it through authenticated API reads.
export function useConversations() {
  const session = useSession();
  let store = session ? stores.get(session) : guestStore;
  if (!store) { store = createStore(session!); stores.set(session!, store); }
  const selectedStore = store;
  const state = useSyncExternalStore(selectedStore.subscribe, selectedStore.snapshot, serverSnapshot);
  useEffect(() => { selectedStore.ensureLoaded(); }, [selectedStore]);
  return { ...state, active: state.conversations.find((item) => item.id === state.activeId), ...selectedStore };
}
