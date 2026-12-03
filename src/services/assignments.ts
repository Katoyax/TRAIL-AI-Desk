import { apiRequest, ApiError } from './api';
import { getSession, signOut } from './auth';

export type OfficeAssignment = { id: string; userId: string; officeId: string; assignedBy: string; assignedAt: string; status: 'active' | 'inactive'; endedAt?: string; endedBy?: string; endReason?: string };
// Uses existing sessions and backend role guards for assignment requests.
async function request<T>(path: string, method: 'GET' | 'POST' = 'GET', body?: unknown, signal?: AbortSignal) {
  const session = getSession();
  if (!session?.token || session.demo) throw new Error('Sign in with a real account.');
  try { return await apiRequest<T>(path, { method, body, signal, token: session.token }); }
  catch (error) { if (error instanceof ApiError && error.status === 401) signOut(); throw error; }
}
// Lists bounded assignment history for one Manager.
export async function listAssignments(userId: string, signal?: AbortSignal) {
  return (await request<{ items: OfficeAssignment[] }>('/api/admin/office-assignments?userId=' + encodeURIComponent(userId), 'GET', undefined, signal)).items;
}
// Loads occupancy for exactly the displayed Office catalog rather than inferring it from bounded history.
export async function listOfficeOccupancy(officeIds: string[], signal?: AbortSignal) {
  return (await request<{ items: { officeId: string; occupied: boolean }[] }>(
    '/api/admin/office-assignments/occupancy?officeIds=' + encodeURIComponent(officeIds.join(',')), 'GET', undefined, signal)).items;
}
// Assigns or atomically reassigns one Manager.
export function assignOffice(userId: string, officeId: string) {
  return request('/api/admin/office-assignments', 'POST', { userId, officeId });
}
// Ends an assignment without deleting its history.
export function endAssignment(id: string) {
  return request('/api/admin/office-assignments/' + encodeURIComponent(id) + '/end', 'POST', {});
}
// Reads only the authenticated Manager's current Office.
export async function getAssignedOffice(signal?: AbortSignal) {
  return (await request<{ office: { id: string; name: string } | null }>('/api/knowledge-manager/office', 'GET', undefined, signal)).office;
}
