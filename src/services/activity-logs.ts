import { ApiError, apiRequest } from './api';
import { getSession, signOut } from './auth';

export type ActivityCategory = 'accounts' | 'passwords' | 'offices' | 'assignments';
export type ActivityOutcome = 'success' | 'rejected' | 'unconfirmed';
export type AdminActivity = {
  id: string;
  occurredAt: string;
  completedAt?: string;
  actor: { id: string; name: string };
  category: ActivityCategory;
  action: string;
  target: { type: string; id?: string; officeId?: string; userId?: string; active?: boolean; status?: string };
  outcome: ActivityOutcome;
  responseStatus?: number;
};
export type ActivityFilters = { category?: string; outcome?: string; actorId?: string; from?: string; to?: string };
export type ActivityPage = { items: AdminActivity[]; nextCursor: string | null };

// Reads a bounded audit page using the current real Admin session and existing API safeguards.
export async function listAdminActivities(filters: ActivityFilters = {}, cursor?: string, signal?: AbortSignal): Promise<ActivityPage> {
  const session = getSession();
  if (!session?.token || session.demo || session.user.role !== 'admin') throw new Error('Administrator access is required.');
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value?.trim()) params.set(key, value.trim());
  if (cursor) params.set('cursor', cursor);
  try { return await apiRequest<ActivityPage>('/api/admin/activity-logs?' + params, { token: session.token, signal }); }
  catch (error) {
    if (error instanceof ApiError && error.status === 401 && getSession()?.token === session.token) signOut();
    throw error;
  }
}
