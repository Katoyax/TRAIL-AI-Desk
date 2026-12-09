import { ApiError, apiRequest } from './api';
import { getSession, signOut } from './auth';

export const concernCategories = ['Enrollment', 'Documents', 'Campus', 'Other'] as const;
export const concernStatusLabels = { saved: 'Saved by TRAIL', in_progress: 'In progress', closed: 'Closed in TRAIL' } as const;
export type ConcernStatus = keyof typeof concernStatusLabels;
export type ConcernEvent = { id: string; actorRole: 'student' | 'knowledge_manager'; actorName: string; body: string; status: ConcernStatus; at: string };
export type ConcernSummary = { id: string; subject: string; category: string; officeId: string; officeName: string; studentName: string; status: ConcernStatus; createdAt: string; updatedAt: string; revision: number; closedAt: string | null; expiresAt: string | null };
export type Concern = ConcernSummary & { details: string; events: ConcernEvent[] };
export type ConcernPage = { office?: ConcernOffice | null; items: ConcernSummary[]; nextCursor: string | null };
export type ConcernOffice = { id: string; name: string };
export type ConcernInput = { officeId: string; subject: string; category: string; details: string; submissionKey: string };
export type ConcernUpdate = { body: string; requestId: string; expectedRevision: number; status?: 'in_progress' | 'closed' };

// Generates non-secret retry references; the server separately generates the authoritative record IDs.
export function concernRequestId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
    const value = Math.floor(Math.random() * 16);
    return (character === 'x' ? value : (value & 3) | 8).toString(16);
  });
}

// Restricts requests to the current real role and never signs out a replacement session after an old 401.
async function concernRequest<T>(manager: boolean, suffix: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const session = getSession();
  if (!session?.token || session.demo || session.user.mustChangePassword || session.user.role !== (manager ? 'knowledge_manager' : 'student')) throw new Error('Sign in with the appropriate Student or Office KBM account.');
  try {
    return await apiRequest<T>((manager ? '/api/knowledge-manager/concerns' : '/api/concerns') + suffix, { token: session.token, method: body === undefined ? 'GET' : 'POST', body, signal });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401 && getSession()?.token === session.token) signOut();
    throw error;
  }
}

// Lists eligible recipient offices without exposing staff identities or account profiles.
export async function listConcernOffices(signal?: AbortSignal) {
  return (await concernRequest<{ items: ConcernOffice[] }>(false, '/offices', undefined, signal)).items;
}

// Reads one private page belonging to the Student or the KBM's currently assigned office.
export function listConcerns(manager: boolean, status = '', cursor?: string, signal?: AbortSignal) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (cursor) params.set('cursor', cursor);
  return concernRequest<ConcernPage>(manager, '?' + params, undefined, signal);
}

// Loads the protected thread; an ID never substitutes for backend ownership checks.
export async function getConcern(manager: boolean, id: string, signal?: AbortSignal) {
  return (await concernRequest<{ concern: Concern }>(manager, '/' + encodeURIComponent(id), undefined, signal)).concern;
}

// Reuses the submission reference after uncertain transport results rather than inventing a new receipt.
export function submitConcern(input: ConcernInput) {
  return concernRequest<{ concern: Concern; duplicate: boolean; receipt: string }>(false, '', input);
}

// Saves one explicitly requested reply/status update using a retry reference and the viewed revision.
export async function updateConcern(manager: boolean, id: string, input: ConcernUpdate) {
  return (await concernRequest<{ concern: Concern }>(manager, '/' + encodeURIComponent(id) + (manager ? '/updates' : '/replies'), input)).concern;
}
