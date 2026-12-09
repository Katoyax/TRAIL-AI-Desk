import { apiRequest, ApiError } from './api';
import { getSession, signOut } from './auth';
import type { ChatSource } from './chat';
import type { KnowledgeDocumentUpload } from './document-import';

export type KnowledgeDocumentPreview = { filename: string; mimeType: string; size: number; content: string };

// Extracts text for review only; the authenticated endpoint does not save or publish the upload.
export async function previewKnowledgeManagerDocument(upload: KnowledgeDocumentUpload, signal?: AbortSignal) {
  const result = await managerRequest<{ document: KnowledgeDocumentPreview; officeId: string }>(
    '/api/knowledge-manager/document-preview', 'POST', upload, signal,
  );
  if (typeof result.officeId !== 'string' || !result.officeId || typeof result.document?.content !== 'string' || result.document.content.length < 20 ||
      result.document.content.length > 750000 || typeof result.document.filename !== 'string' ||
      !Number.isInteger(result.document.size) || result.document.size <= 0 || result.document.size > 5 * 1024 * 1024 ||
      !['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(result.document.mimeType)) {
    throw new Error('The service returned an invalid document preview. Select the file again.');
  }
  return result;
}

export type SourceType = 'official_webpage' | 'official_pdf' | 'uploaded_document' | 'office_verified_information';
export type PermanentRemovalReason = 'invalid_information' | 'unauthorized_information' | 'officially_withdrawn';
export type KnowledgeContentType = 'knowledge' | 'university_information';
export type KnowledgeSource = ChatSource & { id: string; contentType?: KnowledgeContentType | 'announcement' | 'unknown'; content?: string; sourceType?: SourceType; contentHash?: string; lastCheckError?: string; lastAttemptedAt?: string; refreshStatus?: string };
export type ManagerKnowledgeSource = {
  officeId: string | null;
  deletedAt?: string | null;
  deletedBy?: string | null;
  id: string;
  sourceId: string;
  title: string;
  documentTitle: string;
  documentNumber: string;
  issuingOffice: string;
  category: string;
  contentType?: KnowledgeContentType | 'announcement' | 'unknown';
  dateIssued?: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  announcementStatus?: string;
  announcementTopic?: string;
  sourceType: 'office_verified_information';
  supportingReferenceUrl: string;
  content?: string;
  verificationStatus: string;
  draftStatus: '' | 'draft' | 'pending_review';
  isActive: boolean;
  version: number;
  draftVersionNumber: number;
  revision: number;
  createdAt: string;
  createdBy: string;
  lastUpdated: string;
  submittedAt: string;
  draftVersion?: string | null;
  activeVersion?: string | null;
  publication?: { state: 'published' | 'unpublished'; versionId: string; generation: string; publishedAt?: string; publishedBy?: string; reason?: string } | null;
  publicationHistory?: { action: string; actorId: string; at: string; versionId: string; generation?: string; reason?: string }[];
  permanentRemoval?: { state: 'pending'; reason: PermanentRemovalReason; generation: string };
  canPermanentlyDeleteDraft?: boolean;
  versionDeletionHistory?: { versionId: string; version: number; deletedBy: string; deletedAt: string }[];
};
export type ManagerSourceInput = {
  sourceType: 'office_verified_information';
  title: string;
  documentNumber?: string;
  issuingOffice: string;
  category?: string;
  contentType?: KnowledgeContentType;
  announcementTopic?: string;
  dateIssued?: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  content: string;
  supportingReferenceUrl: string;
};
export type ManagerSourceVersion = {
  id: string;
  version: number;
  isActive: boolean;
  isDraft: boolean;
  contentHash?: string;
  createdAt?: string;
  verificationStatus: string;
  createdBy?: string;
  deletable?: boolean;
};

// Reads eligible knowledge, optionally limited to the Student university-information destination.
export async function listKnowledge(category?: string, signal?: AbortSignal, contentType?: KnowledgeContentType) {
  const filters = [category ? `category=${encodeURIComponent(category)}` : '', contentType ? `contentType=${encodeURIComponent(contentType)}` : ''].filter(Boolean).join('&');
  const result = await apiRequest<{ items: KnowledgeSource[] }>(`/api/knowledge${filters ? `?${filters}` : ''}`, { signal });
  return result.items ?? [];
}

// Lists source status for a real Knowledge-Base Manager without granting mutation access.
export async function listKnowledgeManagerSources(signal?: AbortSignal) {
  const session = getSession();
  if (!session?.token || session.demo || session.user.role !== 'knowledge_manager') {
    throw new Error('Knowledge-Base Manager access is required.');
  }
  try {
    const result = await apiRequest<{ items: ManagerKnowledgeSource[] }>('/api/knowledge-manager/sources', {
      token: session.token,
      signal,
    });
    return Array.isArray(result.items) ? result.items : [];
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) signOut();
    throw error;
  }
}

// Sends a protected request through the existing Knowledge-Base Manager session.
async function managerRequest<T>(path: string, method: 'GET' | 'POST' | 'PATCH' = 'GET', body?: unknown, signal?: AbortSignal): Promise<T> {
  const session = getSession();
  if (!session?.token || session.demo || session.user.role !== 'knowledge_manager') {
    throw new Error('Knowledge-Base Manager access is required.');
  }
  try { return await apiRequest<T>(path, { method, body, signal, token: session.token }); }
  catch (error) { if (error instanceof ApiError && error.status === 401) signOut(); throw error; }
}

// Loads one protected source with editable draft content.
export async function getKnowledgeManagerSource(id: string, signal?: AbortSignal) {
  const result = await managerRequest<{ source: ManagerKnowledgeSource }>(
    `/api/knowledge-manager/sources/${encodeURIComponent(id)}`, 'GET', undefined, signal,
  );
  return result.source;
}

// Creates a non-public manual institutional source draft.
export async function createKnowledgeManagerSource(input: ManagerSourceInput) {
  const result = await managerRequest<{ source: ManagerKnowledgeSource }>(
    '/api/knowledge-manager/sources', 'POST', input,
  );
  return result.source;
}

// Saves an eligible Office-owned draft as a new version under current assignment authority.
export async function updateKnowledgeManagerSource(id: string, input: ManagerSourceInput, expectedRevision: number) {
  const result = await managerRequest<{ source: ManagerKnowledgeSource }>(
    `/api/knowledge-manager/sources/${encodeURIComponent(id)}`, 'PATCH', { ...input, expectedRevision },
  );
  return result.source;
}

// Loads safe version-history metadata for a manager source.
export async function listKnowledgeManagerSourceVersions(id: string, signal?: AbortSignal) {
  const result = await managerRequest<{ items: ManagerSourceVersion[] }>(
    `/api/knowledge-manager/sources/${encodeURIComponent(id)}/versions`, 'GET', undefined, signal,
  );
  return result.items ?? [];
}

// Applies an explicitly confirmed lifecycle transition to server-stored content only.
export async function changeKnowledgePublication(id: string, action: 'publish' | 'unpublish' | 'revise', expectedRevision: number, details: { versionId?: string; reason?: string } = {}) {
  return (await managerRequest<{ source: ManagerKnowledgeSource }>(
    `/api/knowledge-manager/sources/${encodeURIComponent(id)}/${action}`, 'POST', { expectedRevision, confirmed: true, ...details })).source;
}

// Irreversibly removes a saved Office publication using explicit revision and generation preconditions.
export async function permanentlyDeleteKnowledgeSource(id: string, expectedRevision: number, expectedPublicationGeneration: string, reason: PermanentRemovalReason) {
  return (await managerRequest<{ removal: { sourceId: string; state: 'complete' } }>(
    `/api/knowledge-manager/sources/${encodeURIComponent(id)}/permanent-delete`, 'POST',
    { expectedRevision, expectedPublicationGeneration, reason, confirmed: true })).removal;
}

// Deletes only an eligible historical private version; the backend rechecks all lifecycle references.
export async function deleteKnowledgeDraftVersion(id: string, versionId: string, expectedRevision: number) {
  return (await managerRequest<{ deletion: { sourceId: string; versionId: string; revision: number } }>(
    `/api/knowledge-manager/sources/${encodeURIComponent(id)}/versions/${encodeURIComponent(versionId)}/permanent-delete`, 'POST',
    { expectedRevision, confirmed: true })).deletion;
}

// Erases a never-published private draft only after it has entered Trash.
export async function permanentlyDeleteTrashDraft(id: string, expectedRevision: number, reason: PermanentRemovalReason) {
  return (await managerRequest<{ removal: { sourceId: string; state: 'complete' } }>(
    `/api/knowledge-manager/sources/${encodeURIComponent(id)}/trash/permanent-delete`, 'POST',
    { expectedRevision, reason, confirmed: true })).removal;
}

export type ManagerVersionDetail = ManagerSourceVersion & { content: string; metadata: Partial<ManagerSourceInput>; restorable: boolean };

// Retrieves historical content without changing the draft editor.
export async function getKnowledgeManagerVersion(id: string, versionId: string, signal?: AbortSignal) {
  return (await managerRequest<{ version: ManagerVersionDetail }>(
    '/api/knowledge-manager/sources/' + encodeURIComponent(id) + '/versions/' + encodeURIComponent(versionId), 'GET', undefined, signal)).version;
}

// Restores server-owned historical content with a current revision precondition.
export async function restoreKnowledgeManagerVersion(id: string, versionId: string, expectedRevision: number) {
  return (await managerRequest<{ source: ManagerKnowledgeSource }>(
    '/api/knowledge-manager/sources/' + encodeURIComponent(id) + '/versions/' + encodeURIComponent(versionId) + '/restore', 'POST', { expectedRevision })).source;
}

// Lists deleted drafts in the Manager's current authorized Office, preserving original authorship.
export async function listKnowledgeTrash(signal?: AbortSignal) {
  return (await managerRequest<{ items: ManagerKnowledgeSource[] }>('/api/knowledge-manager/sources/trash', 'GET', undefined, signal)).items;
}
// Opens a retained draft through the dedicated read-only Trash route.
export async function getKnowledgeTrash(id: string, signal?: AbortSignal) {
  return (await managerRequest<{ source: ManagerKnowledgeSource }>('/api/knowledge-manager/sources/trash/' + encodeURIComponent(id), 'GET', undefined, signal)).source;
}
// Applies the confirmed deletion transition with a revision precondition.
export async function changeKnowledgeTrash(id: string, expectedRevision: number, restore: boolean) {
  return (await managerRequest<{ source: ManagerKnowledgeSource }>('/api/knowledge-manager/sources/' + encodeURIComponent(id) + (restore ? '/restore-from-trash' : '/trash'), 'POST', { expectedRevision })).source;
}
