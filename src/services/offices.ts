import { ApiError, apiRequest } from './api';
import { getSession, signOut } from './auth';

export type OfficeInput = {
  name: string;
  description?: string;
  location?: string;
  contactInformation?: { email?: string; phone?: string; websiteUrl?: string };
};
export type Office = OfficeInput & { id: string; active: boolean; createdAt: string; updatedAt: string };

// Uses the existing real Admin session for Office requests.
async function officeRequest<T>(path: string, options: { method?: 'POST' | 'PATCH'; body?: unknown; signal?: AbortSignal } = {}) {
  const session = getSession();
  if (!session?.token || session.demo || session.user.role !== 'admin') throw new Error('Administrator access is required.');
  try { return await apiRequest<T>(path, { ...options, token: session.token }); }
  catch (error) { if (error instanceof ApiError && error.status === 401) signOut(); throw error; }
}

// Searches the bounded Office catalog, including inactive records.
export async function listOffices(query = '', signal?: AbortSignal) {
  return (await officeRequest<{ items: Office[] }>('/api/admin/offices?query=' + encodeURIComponent(query), { signal })).items;
}

// Saves Office details without accepting identity or status fields.
export async function saveOffice(input: OfficeInput, id?: string) {
  return (await officeRequest<{ office: Office }>('/api/admin/offices' + (id ? '/' + encodeURIComponent(id) : ''), {
    method: id ? 'PATCH' : 'POST', body: input,
  })).office;
}

// Changes only the Office record's active state.
export async function updateOfficeStatus(id: string, active: boolean) {
  return (await officeRequest<{ office: Office }>('/api/admin/offices/' + encodeURIComponent(id) + '/status', {
    method: 'PATCH', body: { active },
  })).office;
}
