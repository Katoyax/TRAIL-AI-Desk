import { randomBytes, randomUUID } from 'node:crypto';
import { createAuthService, hashToken } from '../../src/auth/service.mjs';
import { createMemoryAuthStore } from './memory-auth.mjs';

// Issues a real hashed in-memory bearer session for isolated chat and retrieval tests.
export async function createStudentChatAuth(userOverrides = {}) {
  let instant = new Date();
  const user = { id: randomUUID(), name: 'Synthetic Student', email: 'student@example.test', role: 'student', active: true, credentialVersion: 1, mustChangePassword: false, ...userOverrides };
  const store = createMemoryAuthStore([user]);
  const token = randomBytes(32).toString('base64url');
  await store.createSession({ tokenHash: hashToken(token), userId: user.id, credentialVersion: 1, createdAt: instant, expiresAt: new Date(instant.getTime() + 3600000) });
  const authService = createAuthService({ store, config: {}, logger: { error() {}, warn() {}, info() {} }, now: () => instant });
  return { user, store, token, authorization: `Bearer ${token}`, authService, advance: (ms) => { instant = new Date(instant.getTime() + ms); } };
}
