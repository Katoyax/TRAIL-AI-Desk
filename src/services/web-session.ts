import type { Session, SessionUser } from './auth';

const key = 'trail.web-session.v1';
type Credential = { token: string; expiresAt: string };

// Stores only the bearer credential and expiry for this browser tab.
export function createWebSessionStorage(getStorage = () => typeof window === 'undefined' ? null : window.sessionStorage) {
  return {
    read(): Credential | null {
      try {
        const raw = getStorage()?.getItem(key);
        if (!raw) return null;
        const value = JSON.parse(raw);
        if (typeof value?.token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(value.token) ||
            typeof value.expiresAt !== 'string' || !Number.isFinite(Date.parse(value.expiresAt))) {
          getStorage()?.removeItem(key);
          return null;
        }
        return { token: value.token, expiresAt: value.expiresAt };
      } catch { this.clear(); return null; }
    },
    write(value: Session | null) {
      try {
        if (!value?.token || !value.expiresAt || value.demo) getStorage()?.removeItem(key);
        else getStorage()?.setItem(key, JSON.stringify({ token: value.token, expiresAt: value.expiresAt }));
      } catch { /* Storage denial leaves normal memory-only sign-in available. */ }
    },
    clear() {
      try { getStorage()?.removeItem(key); } catch { /* Storage may be unavailable. */ }
    },
  };
}

// Resolves roles and password-change requirements exclusively from the backend.
export async function verifyStoredSession(
  credential: Credential,
  validate: (token: string) => Promise<{ user: SessionUser }>,
): Promise<Session> {
  if (Date.parse(credential.expiresAt) <= Date.now()) throw Object.assign(new Error('Expired session.'), { status: 401 });
  const { user } = await validate(credential.token);
  if (!user || typeof user.id !== 'string' || !user.id || typeof user.name !== 'string' ||
      typeof user.email !== 'string' || !['student', 'admin', 'knowledge_manager'].includes(user.role) ||
      (user.mustChangePassword !== undefined && typeof user.mustChangePassword !== 'boolean')) {
    throw new Error('Invalid session validation response.');
  }
  if (Date.parse(credential.expiresAt) <= Date.now()) throw Object.assign(new Error('Expired session.'), { status: 401 });
  return { ...credential, user, demo: false };
}
