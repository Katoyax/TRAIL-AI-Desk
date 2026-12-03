import { useSyncExternalStore } from 'react';
import { apiRequest, apiUrl } from './api';
import { createWebSessionStorage, verifyStoredSession } from './web-session';

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: 'student' | 'admin' | 'knowledge_manager';
  mustChangePassword?: boolean;
};
export type Session = { user: SessionUser; token?: string; expiresAt?: string; demo: boolean };
let session: Session | null = null;
const webStorage = createWebSessionStorage();
type RestorationStatus = 'loading' | 'ready' | 'error';
let restorationStatus: RestorationStatus = 'loading';
let restoration: Promise<void> | null = null;
let sessionGeneration = 0;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const snapshot = () => session;
const serverSnapshot = () => null;

function setSession(value: Session | null) {
  sessionGeneration += 1;
  restorationStatus = 'ready';
  webStorage.write(value);
  session = value;
  listeners.forEach((listener) => listener());
}

// Exposes only authenticated memory state after login or backend-verified restoration.
export function useSession() { return useSyncExternalStore(subscribe, snapshot, serverSnapshot); }
// Keeps the router closed until restoration succeeds or definitively rejects the token.
export function useSessionRestoration() {
  return useSyncExternalStore(subscribe, () => restorationStatus, () => 'loading' as RestorationStatus);
}

// Restores this tab or explicitly revalidates rejected access; transient errors grant no access.
export function restoreSession(force = false): Promise<void> {
  if (restoration) return restoration;
  if (!force && (session || restorationStatus === 'ready')) return Promise.resolve();
  const currentCredential = force && session?.token && session.expiresAt && !session.demo
    ? { token: session.token, expiresAt: session.expiresAt } : null;
  if (force) session = null;
  restorationStatus = 'loading';
  listeners.forEach((listener) => listener());
  const generation = sessionGeneration;
  restoration = (async () => {
    const credential = currentCredential || webStorage.read();
    if (!credential) { setSession(null); return; }
    try {
      const verified = await verifyStoredSession(credential,
        (token) => apiRequest<{ user: SessionUser }>('/api/auth/me', { token }));
      if (generation === sessionGeneration) setSession(verified);
    } catch (error) {
      if (generation !== sessionGeneration) return;
      const status = (error as { status?: number })?.status;
      if (status === 401 || status === 403) setSession(null);
      else {
        restorationStatus = 'error';
        listeners.forEach((listener) => listener());
      }
    }
  })().finally(() => { restoration = null; });
  return restoration;
}
export function getSession() { return session; }
export function signOut() {
  const token = session?.token ?? webStorage.read()?.token;
  setSession(null);
  if (token) void apiRequest('/api/auth/logout', { method: 'POST', token }).catch(() => {});
}
export const hasConfiguredApi = Boolean(apiUrl);
export const validEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

export async function signIn(
  email: string,
  password: string,
  options: { requiredRole?: 'student' | 'admin' | 'knowledge_manager' } = {},
) {
  const result = await apiRequest<{
    token: string;
    expiresAt?: string;
    user: SessionUser;
  }>('/api/auth/login', {
    method: 'POST',
    body: {
      email: email.trim().toLowerCase(),
      password,
      ...(options.requiredRole ? { role: options.requiredRole } : {}),
    },
  });

  if (
    !result.token ||
    !result.user?.id ||
    !['student', 'admin', 'knowledge_manager'].includes(result.user.role)
  ) {
    // Revoke any token returned in a malformed response.
    if (result.token) {
      await apiRequest('/api/auth/logout', {
        method: 'POST',
        token: result.token,
      }).catch(() => {});
    }

    throw new Error('Invalid sign-in response.');
  }

  // Revoke a valid token if the server response does not match the selected portal role.
  if (
    options.requiredRole &&
    result.user.role !== options.requiredRole
  ) {
    await apiRequest('/api/auth/logout', {
      method: 'POST',
      token: result.token,
    }).catch(() => {});

    throw new Error(
      'This account is not authorized to access the staff portal.'
    );
  }

  setSession({
    ...result,
    demo: false,
  });
}

export async function authenticateDemo(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail !== 'student@ustp.edu.ph' || password !== 'student123') return false;
  setSession({ user: { id: 'demo-student', name: 'Demo Student', email: normalizedEmail, role: 'student' }, demo: true });
  return true;
}

export async function forgotPassword(email: string) {
  return apiRequest<{ message: string }>('/api/auth/forgot-password', { method: 'POST', body: { email: email.trim().toLowerCase() } });
}

// Requests Admin-assisted recovery for a Knowledge-Base Manager without issuing a public token.
export async function forgotManagerPassword(email: string) {
  return apiRequest<{ message: string }>('/api/auth/forgot-manager-password', { method: 'POST', body: { email: email.trim().toLowerCase() } });
}

export async function resetPassword(token: string, password: string, confirmPassword: string) {
  const result = await apiRequest<{ message: string }>('/api/auth/reset-password', { method: 'POST', body: { token, password, confirmPassword } });
  signOut();
  return result;
}

// Replaces a newly provisioned Student or manager temporary password and clears the restricted session locally.
export async function changeInitialPassword(currentPassword: string, password: string, confirmPassword: string) {
  if (!session?.token || session.demo ||
      !['student', 'knowledge_manager'].includes(session.user.role) ||
      !session.user.mustChangePassword) {
    throw new Error('Sign in with an account that requires a password change.');
  }
  const result = await apiRequest<{ message: string }>('/api/auth/change-initial-password', {
    method: 'POST',
    token: session.token,
    body: { currentPassword, password, confirmPassword },
  });
  signOut();
  return result;
}

export async function validateAdminSession() {
  if (!session?.token || session.demo) throw new Error('Sign in with an authorized administrator account.');
  const result = await apiRequest<{ user: SessionUser }>('/api/auth/me', { token: session.token });
  if (result.user?.role !== 'admin') throw new Error('Administrator access is required.');
  return result.user;
}
