import { Typography } from '../constants/typography';
import { router, useNavigation } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AppText as Text } from '../components/app-text';
import { ActionButton, FormField, StatusBadge } from '../components/ui-controls';
import { Brand } from '../constants/brand';
import { getSession, useSession } from '../services/auth';
import { createLatestRequest } from '../services/latest-request';
import { getAssignedOffice } from '../services/assignments';
import { ApiError } from '../services/api';
import {
  getKnowledgeManagerVersion,
  listKnowledgeTrash,
  getKnowledgeTrash,
  changeKnowledgeTrash,
  restoreKnowledgeManagerVersion,
  type ManagerVersionDetail,
  createKnowledgeManagerSource,
  getKnowledgeManagerSource,
  listKnowledgeManagerSources,
  listKnowledgeManagerSourceVersions,
  changeKnowledgePublication,
  permanentlyDeleteKnowledgeSource,
  deleteKnowledgeDraftVersion,
  permanentlyDeleteTrashDraft,
  type PermanentRemovalReason,
  updateKnowledgeManagerSource,
  type ManagerKnowledgeSource,
  type ManagerSourceInput,
  type ManagerSourceVersion,
} from '../services/knowledge';

const emptyForm: ManagerSourceInput = {
  sourceType: 'office_verified_information',
  title: '',
  documentNumber: '',
  issuingOffice: '',
  category: 'University information',
  supportingReferenceUrl: '',
  content: '',
};

// Uses the same normalized fields when opening a source and recording its saved baseline.
function sourceForm(source: ManagerKnowledgeSource): ManagerSourceInput {
  return { sourceType: 'office_verified_information', title: source.title, documentNumber: source.documentNumber || '', issuingOffice: source.issuingOffice, category: source.category || 'University information', supportingReferenceUrl: source.supportingReferenceUrl, content: source.content || '' };
}

// Manages Office knowledge drafts, publication, retained versions and authorized removal.
export default function KnowledgeSourceManagementScreen() {
  const session = useSession();
  const navigation = useNavigation();
  const { width } = useWindowDimensions();
  const narrow = width < 900;
  const token = session?.token;
  const mounted = useRef(true);
  const scopeId = useRef<string | null>(null);
  const scopeRequests = useRef(createLatestRequest());
  const detailRequests = useRef(createLatestRequest());
  const mutationBusy = useRef(false);
  const trashMode = useRef(false);
  const [showTrash, setShowTrash] = useState(false);
  const [trashConfirmation, setTrashConfirmation] = useState(false);
  const versionRequests = useRef(createLatestRequest());
  const [historical, setHistorical] = useState<ManagerVersionDetail | null>(null);
  const [versionLoading, setVersionLoading] = useState(false);
  const [restoreConfirmation, setRestoreConfirmation] = useState(false);
  const [items, setItems] = useState<ManagerKnowledgeSource[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState<ManagerKnowledgeSource | null>(null);
  const [versions, setVersions] = useState<ManagerSourceVersion[]>([]);
  const [form, setForm] = useState<ManagerSourceInput>(emptyForm);
  const [savedForm, setSavedForm] = useState<ManagerSourceInput>(emptyForm);
  const [pendingChange, setPendingChange] = useState<{ label: string; proceed: () => void } | null>(null);
  const [revisionConflict, setRevisionConflict] = useState(false);
  const allowLeave = useRef(false);
  const dirty = (Object.keys(emptyForm) as (keyof ManagerSourceInput)[]).some((key) => (form[key] || '') !== (savedForm[key] || ''));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [office, setOffice] = useState<{ id: string; name: string } | null>(null);
  const [publicationConfirmation, setPublicationConfirmation] = useState<{ id: string; revision: number; action: 'publish' | 'unpublish' | 'revise'; versionId?: string } | null>(null);
  const publicationBusy = useRef(false);
  const [unpublishReason, setUnpublishReason] = useState('');
  const [removalConfirmation, setRemovalConfirmation] = useState<{ id: string; revision: number; generation: string } | null>(null);
  const [removalReason, setRemovalReason] = useState<PermanentRemovalReason | null>(null);
  const [draftDeletion, setDraftDeletion] = useState<{ kind: 'version' | 'trash'; sourceId: string; revision: number; versionId?: string; versionNumber?: number } | null>(null);

  // Intercepts in-app route removal; expired/logout sessions must still leave immediately.
  useEffect(() => navigation.addListener('beforeRemove', (event) => {
    if (!dirty || allowLeave.current || getSession()?.token !== token) return;
    event.preventDefault();
    if (mutationBusy.current) { setError('Wait for the current save or publication transition to finish before leaving.'); return; }
    setPendingChange({ label: 'leave source management', proceed: () => { allowLeave.current = true; navigation.dispatch(event.data.action); } });
  }), [navigation, dirty, token]);

  // Requests the browser's own warning when a tab with unsaved edits is reloaded or closed.
  useEffect(() => {
    if (!dirty || Platform.OS !== 'web' || typeof window === 'undefined') return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  useEffect(() => {
    mounted.current = true;
    const scopes = scopeRequests.current;
    const details = detailRequests.current;
    const historyRequests = versionRequests.current;
    return () => { mounted.current = false; scopes.invalidate(); details.invalidate(); historyRequests.invalidate(); };
  }, [token]);

  // Clears all source-specific state before a new selection or Office scope is displayed.
  const clearSelection = useCallback(() => {
    detailRequests.current.invalidate();
    versionRequests.current.invalidate(); setHistorical(null); setVersionLoading(false); setRestoreConfirmation(false);
    setSelected(null); setVersions([]); setForm(emptyForm); setSavedForm(emptyForm);
    setPendingChange(null); setRevisionConflict(false); setTrashConfirmation(false);
    setPublicationConfirmation(null); setDetailLoading(false);
    setRemovalConfirmation(null); setRemovalReason(null);
    setDraftDeletion(null);
  }, []);

  // Refreshes the verified Office scope and rejects older catalog responses.
  const loadSources = useCallback(async (signal?: AbortSignal, preserveSelection = false) => {
    const request = scopeRequests.current.begin();
    const cancel = request.cancel;
    signal?.addEventListener('abort', cancel, { once: true });
    if (signal?.aborted) cancel();
    const isCurrent = () => mounted.current && request.isCurrent() && getSession()?.token === token;
    if (!isCurrent()) { signal?.removeEventListener('abort', cancel); return; }
    if (!preserveSelection) { clearSelection(); setOffice(null); setMessage(''); }
    setLoading(true);
    setError('');
    try {
      const assigned = await getAssignedOffice(request.signal);
      if (!isCurrent()) return;
      if (scopeId.current !== (assigned?.id || null)) {
        if (preserveSelection) setError('Office access changed. The previous draft is no longer editable here. Refresh your assignment before continuing.');
        clearSelection();
      }
      scopeId.current = assigned?.id || null;
      setOffice(assigned);
      setItems([]);
      const result = assigned ? await (trashMode.current ? listKnowledgeTrash(request.signal) : listKnowledgeManagerSources(request.signal)) : [];
      if (isCurrent()) setItems(result);
    } catch (cause) {
      if (isCurrent()) {
        clearSelection(); setOffice(null); setItems([]); scopeId.current = null;
        setError(cause instanceof Error ? cause.message : 'Unable to load knowledge sources.');
      }
    } finally {
      signal?.removeEventListener('abort', cancel);
      if (isCurrent()) setLoading(false);
    }
  }, [token, clearSelection]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => void loadSources(controller.signal), 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [loadSources, session?.token]);

  if (!session || session.demo || session.user.role !== 'knowledge_manager' || session.user.mustChangePassword) return null;

  const patchForm = (field: keyof ManagerSourceInput, value: string) => {
    allowLeave.current = false;
    setPublicationConfirmation(null);
    setForm((current) => ({ ...current, [field]: value }));
  };

  // Offers one cross-platform decision before replacing locally edited content.
  const requestChange = (label: string, proceed: () => void) => {
    if (mutationBusy.current) return;
    if (dirty) { setPublicationConfirmation(null); setPendingChange({ label, proceed }); }
    else proceed();
  };

  // Clears stale private content when the backend reports that source access has changed.
  const clearLostAccess = (cause: unknown) => {
    if (cause instanceof ApiError && [403, 404].includes(cause.status)) {
      scopeRequests.current.invalidate();
      clearSelection(); setOffice(null); setItems([]); scopeId.current = null;
    }
  };

  const beginCreate = () => {
    if (mutationBusy.current || loading || !office) return;
    clearSelection();
    setError('');
    setMessage('');
  };

  // Loads source details and versions together for only the latest selection.
  const openSource = async (id: string) => {
    if (mutationBusy.current || loading || !office) return;
    clearSelection();
    const request = detailRequests.current.begin();
    const officeId = office.id;
    const isCurrent = () => mounted.current && request.isCurrent() && scopeId.current === officeId && getSession()?.token === token;
    setDetailLoading(true);
    setError('');
    setMessage('');
    try {
      const [source, history] = await Promise.all([
        (trashMode.current ? getKnowledgeTrash(id, request.signal) : getKnowledgeManagerSource(id, request.signal)),
        listKnowledgeManagerSourceVersions(id, request.signal),
      ]);
      if (!isCurrent()) return;
      if (source.id !== id || source.officeId !== officeId) throw new Error('Source access changed. Refresh Office and sources to retry.');
      setSelected(source);
      setVersions(history);
      setForm(sourceForm(source)); setSavedForm(sourceForm(source)); setPendingChange(null);
    } catch (cause) {
      if (isCurrent()) {
        setError(cause instanceof Error ? cause.message : 'Unable to open the source. Select it again to retry.');
        clearLostAccess(cause);
      }
    } finally {
      if (isCurrent()) setDetailLoading(false);
    }
  };

  // Saves a draft while blocking conflicting selection changes.
  const handleSave = async () => {
    if (mutationBusy.current || loading || detailLoading || !office || !editable || revisionConflict) return false;
    setPublicationConfirmation(null);
    if (!form.title.trim() || !form.issuingOffice.trim() || !form.supportingReferenceUrl.trim() || form.content.trim().length < 5) {
      setError('Title, issuing office, official supporting reference, and at least 5 characters of trimmed content are required to save a draft. Submit for Review requires 20 characters.');
      return false;
    }
    mutationBusy.current = true;
    const request = detailRequests.current.begin();
    const officeId = office.id;
    const isCurrent = () => mounted.current && request.isCurrent() && scopeId.current === officeId && getSession()?.token === token;
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const assigned = await getAssignedOffice(request.signal);
      if (!isCurrent()) return false;
      if (assigned?.id !== officeId) {
        clearSelection(); setOffice(null); setItems([]); scopeId.current = null;
        setError('Your Office assignment changed or ended. Edits were not saved. Refresh Office and sources to verify access.');
        return false;
      }
      const source = selected
        ? await updateKnowledgeManagerSource(selected.id, form, selected.revision)
        : await createKnowledgeManagerSource(form);
      if (!isCurrent()) return false;
      const history = await listKnowledgeManagerSourceVersions(source.id, request.signal);
      if (!isCurrent()) return false;
      setSelected(source);
      setVersions(history);
      setForm(sourceForm(source)); setSavedForm(sourceForm(source)); setPendingChange(null);
      setMessage(selected ? 'A new draft version was saved.' : 'The source was saved as a private draft.');
      await loadSources(undefined, true);
      return isCurrent();
    } catch (cause) {
      if (isCurrent()) {
        const conflict = cause instanceof ApiError && cause.status === 409;
        if (conflict) setRevisionConflict(true);
        setError((cause instanceof Error ? cause.message : 'Unable to save the source.') + (conflict ? ' A newer revision may exist. Discard local edits and reopen the source before saving again.' : ' Edits have not been confirmed saved. Inspect the source before retrying; no automatic retry was performed.'));
        clearLostAccess(cause);
      }
      return false;
    } finally {
      mutationBusy.current = false;
      if (mounted.current && getSession()?.token === token) setSaving(false);
    }
  };

  // Continues only when the existing save API and refreshed scope confirm success.
  const saveAndContinue = async () => {
    const target = pendingChange;
    if (target && await handleSave() && getSession()?.token === token) {
      setPendingChange(null); allowLeave.current = true; target.proceed();
    }
  };

  // Applies an explicitly confirmed publication transition to the saved revision.
  const applyPublication = async () => {
    if (dirty || revisionConflict || !selected || loading || detailLoading || mutationBusy.current || saving || publicationBusy.current || !office ||
        publicationConfirmation?.id !== selected.id ||
        publicationConfirmation.revision !== selected.revision) return;
    publicationBusy.current = true;
    mutationBusy.current = true;
    versionRequests.current.invalidate(); setHistorical(null); setVersionLoading(false); setRestoreConfirmation(false);
    const request = detailRequests.current.begin();
    const officeId = office.id;
    const isCurrent = () => mounted.current && request.isCurrent() && scopeId.current === officeId && getSession()?.token === token;
    setPublicationConfirmation(null);
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const source = await changeKnowledgePublication(selected.id, publicationConfirmation.action, selected.revision, publicationConfirmation.action === 'publish' ? { versionId: publicationConfirmation.versionId } : publicationConfirmation.action === 'unpublish' ? { reason: unpublishReason } : {});
      if (!isCurrent()) return;
      const history = await listKnowledgeManagerSourceVersions(source.id, request.signal);
      if (!isCurrent()) return;
      setSelected(source);
      setVersions(history);
      setForm(sourceForm(source)); setSavedForm(sourceForm(source)); setUnpublishReason('');
      setMessage(source.publication?.state === 'published' && source.draftStatus !== 'draft' ? 'The saved version is published and indexed for Student retrieval.' : source.publication?.state === 'unpublished' ? 'Knowledge unpublished. New retrieval is blocked.' : 'Returned to draft for correction. Nothing new was published.');
      await loadSources(undefined, true);
    } catch (cause) {
      if (isCurrent()) {
        if (cause instanceof ApiError && cause.status === 409) setRevisionConflict(true);
        setError((cause instanceof Error ? cause.message : 'Unable to update publication.') + ' Inspect the saved source before retrying. No automatic retry was made.');
        clearLostAccess(cause);
      }
    } finally {
      publicationBusy.current = false;
      mutationBusy.current = false;
      if (mounted.current && getSession()?.token === token) setSaving(false);
    }
  };

  // Opens a separate snapshot without replacing local draft edits.
  const viewVersion = async (versionId: string) => {
    if (!selected || saving || mutationBusy.current) return;
    const request = versionRequests.current.begin();
    const officeId = office?.id;
    const current = () => mounted.current && request.isCurrent() && scopeId.current === officeId && getSession()?.token === token;
    setHistorical(null); setRestoreConfirmation(false); setVersionLoading(true); setError('');
    try {
      const result = await getKnowledgeManagerVersion(selected.id, versionId, request.signal);
      if (current()) setHistorical(result);
    } catch (cause) {
      if (current()) { setError(cause instanceof Error ? cause.message : 'Unable to view version. Select View to retry.'); clearLostAccess(cause); }
    } finally { if (current()) setVersionLoading(false); }
  };

  // Restores only after explicit confirmation; failed operations retain local edits.
  const restoreVersion = async () => {
    if (!restoreConfirmation || !historical || !selected || !editable || revisionConflict || mutationBusy.current) return;
    mutationBusy.current = true; setSaving(true); setError('');
    const request = detailRequests.current.begin();
    const officeId = office?.id;
    const current = () => mounted.current && request.isCurrent() && scopeId.current === officeId && getSession()?.token === token;
    try {
      const result = await restoreKnowledgeManagerVersion(selected.id, historical.id, selected.revision);
      if (!current()) return;
      setSelected(result); setForm(sourceForm(result)); setSavedForm(sourceForm(result));
      setRestoreConfirmation(false); setHistorical(null); setPendingChange(null);
      setItems((rows) => rows.map((row) => row.id === result.id ? result : row));
      setMessage('Historical content restored as a new private draft version. Nothing was published.');
      const history = await listKnowledgeManagerSourceVersions(result.id, request.signal);
      if (current()) setVersions(history);
    } catch (cause) {
      if (current()) {
        if (cause instanceof ApiError && cause.status === 409) setRevisionConflict(true);
        setError((cause instanceof Error ? cause.message : 'Unable to restore version.') + ' No automatic retry was made. Refresh before retrying an uncertain result.');
        clearLostAccess(cause);
      }
    } finally { mutationBusy.current = false; if (mounted.current && getSession()?.token === token) setSaving(false); }
  };

  // Binds confirmation to the saved version and revision, never unsaved editor content.
  const confirmPublication = (action: 'publish' | 'unpublish' | 'revise') => {
    if (!selected || saving || dirty || revisionConflict || selected.deletedAt) return;
    if (action === 'publish' && (selected.content || '').trim().length < 20) { setError('Publication requires at least 20 characters of saved content. Drafts can be saved with 5 characters.'); return; }
    setUnpublishReason('');
    setPublicationConfirmation({ id: selected.id, revision: selected.revision, action, versionId: selected.draftVersion || undefined });
  };

  // Switches catalogs through the existing unsaved-edit decision and request gates.
  const switchTrash = () => requestChange(showTrash ? 'view active sources' : 'open Trash', () => {
    trashMode.current = !trashMode.current; setShowTrash(trashMode.current); void loadSources();
  });

  // Applies a confirmed transition without discarding local edits on a failed request.
  const changeTrash = async () => {
    if (!selected || !office || !trashConfirmation || mutationBusy.current || loading || detailLoading || revisionConflict) return;
    mutationBusy.current = true; setSaving(true); setError('');
    const request = detailRequests.current.begin();
    versionRequests.current.invalidate(); setVersionLoading(false);
    const officeId = office.id;
    const current = () => mounted.current && request.isCurrent() && scopeId.current === officeId && getSession()?.token === token;
    try {
      await changeKnowledgeTrash(selected.id, selected.revision, Boolean(selected.deletedAt));
      if (!current()) return;
      const restored = Boolean(selected.deletedAt);
      clearSelection(); await loadSources();
      if (mounted.current && getSession()?.token === token) setMessage(restored ? 'Draft restored. Saved versions are unchanged.' : 'Draft moved to Trash. Saved versions are retained.');
    } catch (cause) {
      if (current()) {
        if (cause instanceof ApiError && cause.status === 409) setRevisionConflict(true);
        setError((cause instanceof Error ? cause.message : 'Unable to update Trash.') + ' Refresh before retrying an uncertain result. No automatic retry was made.');
        clearLostAccess(cause);
      }
    } finally { mutationBusy.current = false; if (mounted.current && getSession()?.token === token) setSaving(false); }
  };

  const editable = !showTrash && !selected?.deletedAt && !loading && !detailLoading && !saving && Boolean(office) && (!selected || (
    !selected.permanentRemoval && selected.draftStatus === 'draft'
  ));

  // Keeps confirmation separate from execution and never discards unsaved local edits.
  const confirmPermanentRemoval = () => {
    if (!selected || dirty || saving || loading || detailLoading || revisionConflict) return;
    const generation = selected.permanentRemoval?.generation || selected.publication?.generation;
    if (!generation) return;
    setPublicationConfirmation(null); setTrashConfirmation(false);
    setRemovalReason(selected.permanentRemoval?.reason || null);
    setRemovalConfirmation({ id: selected.id, revision: selected.revision, generation });
  };

  // Refresh is required after any uncertain result; a failed cleanup never triggers an automatic retry.
  const removePermanently = async () => {
    if (!selected || !office || !removalConfirmation || !removalReason || dirty || revisionConflict || saving || loading || detailLoading || mutationBusy.current || removalConfirmation.id !== selected.id || removalConfirmation.revision !== selected.revision) return;
    mutationBusy.current = true; setSaving(true); setError(''); setMessage('');
    const request = detailRequests.current.begin();
    const officeId = office.id;
    const isCurrent = () => mounted.current && request.isCurrent() && scopeId.current === officeId && getSession()?.token === token;
    versionRequests.current.invalidate(); setHistorical(null); setVersionLoading(false); setRestoreConfirmation(false);
    try {
      const result = await permanentlyDeleteKnowledgeSource(selected.id, selected.revision, removalConfirmation.generation, removalReason);
      if (!isCurrent()) return;
      if (result.state !== 'complete' || result.sourceId !== selected.id) throw new Error('Permanent cleanup was not confirmed complete.');
      clearSelection(); setItems((current) => current.filter((item) => item.id !== result.sourceId));
      await loadSources();
      if (mounted.current && getSession()?.token === token) setMessage('Knowledge permanently removed. Source content, saved versions and retrieval chunks were erased. Only minimal audit metadata remains.');
    } catch (cause) {
      if (isCurrent()) {
        setRevisionConflict(true); setRemovalConfirmation(null);
        setError((cause instanceof Error ? cause.message : 'Permanent removal could not be confirmed.') + ' Refresh Office and sources before any further action. Pending cleanup is shown without content and requires an explicit retry.');
        clearLostAccess(cause);
      }
    } finally { mutationBusy.current = false; if (mounted.current && getSession()?.token === token) setSaving(false); }
  };

  // Binds an irreversible draft/version decision to the selected persisted source revision.
  const confirmDraftDeletion = (version?: ManagerSourceVersion) => {
    if (!selected || !office || saving || loading || detailLoading || revisionConflict || mutationBusy.current) return;
    if (version ? !version.deletable || showTrash || Boolean(selected.deletedAt) : !showTrash || !selected.deletedAt || !selected.canPermanentlyDeleteDraft) return;
    setPublicationConfirmation(null); setTrashConfirmation(false); setRemovalConfirmation(null); setRestoreConfirmation(false); setRemovalReason(null);
    setDraftDeletion({ kind: version ? 'version' : 'trash', sourceId: selected.id, revision: selected.revision, versionId: version?.id, versionNumber: version?.version });
  };

  // Preserves local edits on version deletion and on failed requests, without silently saving them.
  const deleteDraftContent = async () => {
    if (!selected || !office || !draftDeletion || draftDeletion.sourceId !== selected.id || saving || loading || detailLoading || revisionConflict || mutationBusy.current || (draftDeletion.kind === 'trash' && !removalReason)) return;
    if (draftDeletion.revision !== selected.revision) { setDraftDeletion(null); setError('The source revision changed. Open a new deletion confirmation.'); return; }
    mutationBusy.current = true; setSaving(true); setError(''); setMessage('');
    const request = detailRequests.current.begin();
    const officeId = office.id;
    const current = () => mounted.current && request.isCurrent() && scopeId.current === officeId && getSession()?.token === token;
    versionRequests.current.invalidate(); setVersionLoading(false); setRestoreConfirmation(false);
    try {
      if (draftDeletion.kind === 'trash') {
        const result = await permanentlyDeleteTrashDraft(selected.id, selected.revision, removalReason!);
        if (!current()) return;
        if (result.sourceId !== selected.id || result.state !== 'complete') throw new Error('Permanent draft removal was not confirmed.');
        clearSelection(); setItems((records) => records.filter((item) => item.id !== result.sourceId));
        await loadSources();
        if (mounted.current && getSession()?.token === token) setMessage('Draft permanently deleted with all saved versions. Only minimal audit metadata remains.');
      } else {
        const result = await deleteKnowledgeDraftVersion(selected.id, draftDeletion.versionId!, selected.revision);
        if (!current()) return;
        if (result.sourceId !== selected.id || result.versionId !== draftDeletion.versionId || result.revision !== selected.revision + 1) throw new Error('Version deletion was not confirmed.');
        setSelected({ ...selected, revision: result.revision });
        setVersions((history) => history.filter((version) => version.id !== result.versionId));
        if (historical?.id === result.versionId) setHistorical(null);
        setDraftDeletion(null);
        setMessage('Historical draft version permanently deleted. Remaining version numbers and local edits are unchanged.');
        try {
          const history = await listKnowledgeManagerSourceVersions(selected.id, request.signal);
          if (current()) setVersions(history);
        } catch (cause) {
          if (current()) { setRevisionConflict(true); setError('Version was deleted, but history could not refresh. Local edits remain. Refresh before further changes.'); clearLostAccess(cause); }
        }
      }
    } catch (cause) {
      if (current()) {
        setRevisionConflict(true); setDraftDeletion(null);
        setError((cause instanceof Error ? cause.message : 'Deletion could not be confirmed.') + ' Local edits are retained. Refresh before retrying; no automatic retry was made.');
        clearLostAccess(cause);
      }
    } finally { mutationBusy.current = false; if (mounted.current && getSession()?.token === token) setSaving(false); }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}>
      <View style={styles.header}>
        <View style={styles.headerIdentity}>
          <Image accessibilityLabel="University of Science and Technology of Southern Philippines logo" source={require('../../assets/images/ustp-logo.jpg')} style={styles.headerLogo} />
          <View style={styles.headerCopy}>
            <Text style={styles.brand}>TRAIL AI Desk</Text>
            <Text style={styles.headerSubtitle}>Knowledge Base / Source Management</Text>
          </View>
        </View>
        <View style={styles.headerActions}>
          <Text numberOfLines={1} style={styles.headerAccount}>{session.user.name}</Text>
          <ActionButton label="Back to dashboard" disabled={saving} onPress={() => requestChange('return to the dashboard', () => { allowLeave.current = true; router.replace('/kb-manager-dashboard'); })} variant="secondary" />
        </View>
      </View>

      <ScrollView contentContainerStyle={[styles.content, narrow && styles.contentNarrow]} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <Text style={styles.eyebrow}>GOVERNED SOURCE PREPARATION</Text>
        <Text accessibilityRole="header" style={styles.title}>Knowledge Source Management</Text>
        <Text style={styles.subtitle}>
          Prepare Office knowledge privately, then explicitly publish an exact saved version for Student access. Draft saves never publish content.
        </Text>
        <Text style={styles.notice}>{office ? 'Assigned Office: ' + office.name : loading ? 'Loading Office assignment…' : error ? 'Office assignment unavailable. Refresh to verify access.' : 'No Active Office Assignment. Ask the Admin to assign an active Office.'}</Text>
        <ActionButton label={loading ? 'Refreshing Office and sources…' : 'Refresh Office and sources'} accessibilityLabel="Refresh Office and sources" disabled={saving} onPress={() => requestChange('refresh Office and sources', () => void loadSources())} variant="secondary" />
        <ActionButton label={showTrash ? 'View active sources' : 'Open Trash'} disabled={saving || loading} variant="secondary" onPress={switchTrash} />
        {dirty ? <Text accessibilityLiveRegion="polite" style={styles.notice}>Unsaved changes — save a version before publishing.</Text> : null}
        {pendingChange ? <View accessibilityRole="alert" style={styles.confirmation}>
          <Text style={styles.panelTitle}>Unsaved draft changes</Text>
          <Text style={styles.helper}>Save your changes before you {pendingChange.label}, discard them, or cancel to keep editing. Failed saves will not continue.</Text>
          <View style={styles.actions}>
            <ActionButton label="Save and continue" disabled={!editable || revisionConflict || saving} loading={saving} onPress={() => void saveAndContinue()} />
            <ActionButton label="Discard and continue" variant="danger" disabled={saving} onPress={() => { const target = pendingChange; setPendingChange(null); allowLeave.current = true; target.proceed(); }} />
            <ActionButton label="Cancel switching" variant="secondary" disabled={saving} onPress={() => setPendingChange(null)} />
          </View>
        </View> : null}

        {error ? <Text accessibilityRole="alert" accessibilityLiveRegion="assertive" style={styles.error}>{error}</Text> : null}
        {message ? <Text accessibilityLiveRegion="polite" style={styles.success}>{message}</Text> : null}

        <View style={[styles.columns, narrow && styles.columnsNarrow]}>
          <View style={[styles.listPanel, narrow && styles.panelNarrow]}>
            <FormField label="Search sources in current Office list" value={search} onChangeText={setSearch} />
            <View style={styles.actions}>
              {['all', 'draft', 'pending_review'].map((status) => <Pressable key={status} accessibilityRole="button" accessibilityState={{ selected: filter === status }} onPress={() => setFilter(status)} style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>{status.replaceAll('_', ' ')}</Text></Pressable>)}
            </View>
            <View style={styles.panelHeading}>
              <Text style={styles.panelTitle}>{showTrash ? 'Trash — your Office drafts' : 'Sources'}</Text>
              <ActionButton label="New draft" disabled={showTrash || !office || saving || loading} onPress={() => requestChange('create a new draft', beginCreate)} variant="secondary" />
            </View>
            {loading ? <ActivityIndicator accessibilityLabel="Loading Office knowledge sources" color={Brand.blue} /> : items.length === 0 ? (
              <Text style={styles.empty}>{showTrash ? 'No deleted drafts are available in your current Office.' : 'No knowledge sources are stored yet.'}</Text>
            ) : items.filter((item) => (filter === 'all' || item.draftStatus === filter) && (item.title + ' ' + item.issuingOffice).toLowerCase().includes(search.trim().toLowerCase())).map((item) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Open knowledge source: ${item.title || 'Untitled source'}`}
                accessibilityState={{ selected: selected?.id === item.id, disabled: saving || loading }}
                disabled={saving || loading}
                key={item.id}
                onPress={() => { if (selected?.id !== item.id || revisionConflict) requestChange(`open ${item.title || 'another source'}`, () => void openSource(item.id)); }}
                style={[styles.sourceCard, selected?.id === item.id && styles.sourceCardSelected]}
              >
                <Text style={styles.sourceTitle}>{item.title || 'Untitled source'}</Text>
                <Text style={styles.sourceMeta}>{item.issuingOffice || 'Issuing office not recorded'}</Text>
                {item.deletedAt ? <Text style={styles.helper}>Trashed: {item.deletedAt} · By: {item.deletedBy || 'Not recorded'}</Text> : null}
                <StatusBadge label={(item.permanentRemoval ? 'Cleanup pending' : item.draftStatus || item.verificationStatus || 'Unspecified').replaceAll('_', ' ')} tone={item.permanentRemoval || item.draftStatus === 'pending_review' ? 'warning' : 'neutral'} />
              </Pressable>
            ))}
            {!loading && items.length > 0 && !items.some((item) => (filter === 'all' || item.draftStatus === filter) && (item.title + ' ' + item.issuingOffice).toLowerCase().includes(search.trim().toLowerCase())) ? <Text style={styles.helper}>No sources match the current list filters.</Text> : null}
          </View>

          <View style={[styles.formPanel, narrow && styles.panelNarrow]}>
            {detailLoading ? <ActivityIndicator accessibilityLabel="Loading selected source and version history" color={Brand.blue} /> : null}
            <Text style={styles.panelTitle}>{selected?.deletedAt ? 'Deleted draft — read-only' : selected ? 'Source details' : showTrash ? 'Select a deleted draft' : 'Create source draft'}</Text>
            {selected?.draftStatus === 'pending_review' ? (
              <Text style={styles.notice}>This saved version was previously submitted for review. Inspect it, then explicitly publish it or return it to draft for correction. No automatic publication occurs.</Text>
            ) : null}
            {selected?.createdBy ? <Text selectable style={styles.helper}>Original creator ID: {selected.createdBy}. Eligible drafts are managed by the currently assigned Office Manager.</Text> : null}
            {selected?.permanentRemoval ? <Text accessibilityRole="alert" style={styles.notice}>Retrieval revoked; permanent cleanup is pending. Content and versions are hidden. Only the current active Office Manager can explicitly retry cleanup. This does not restore or publish the source.</Text> : null}
            {dirty && selected?.publication ? <Text style={styles.notice}>Save your edits before permanent removal, or use Refresh Office and sources to explicitly discard or cancel. Unsaved edits will not be silently removed.</Text> : null}
            <Text style={styles.label}>Source format</Text>
            <Text style={styles.readOnly}>Office-verified information</Text>
            <FormField label="Document title" accessibilityLabel="Document title" editable={editable} onChangeText={(value) => patchForm('title', value)} value={form.title}  />
            <FormField label="Issuing office" accessibilityLabel="Issuing office" editable={editable} onChangeText={(value) => patchForm('issuingOffice', value)} value={form.issuingOffice}  />
            <FormField label="Official supporting reference URL" accessibilityLabel="Official supporting reference URL" autoCapitalize="none" editable={editable} keyboardType="url" onChangeText={(value) => patchForm('supportingReferenceUrl', value)} value={form.supportingReferenceUrl}  />
            <Text style={styles.helper}>Use an approved official USTP reference. The URL is validated but not fetched by this draft workflow.</Text>
            <FormField label="Document number (optional)" accessibilityLabel="Document number" editable={editable} onChangeText={(value) => patchForm('documentNumber', value)} value={form.documentNumber}  />
            <FormField label="Category" accessibilityLabel="Category" editable={editable} onChangeText={(value) => patchForm('category', value)} value={form.category}  />
            <FormField label="Institutional content" accessibilityLabel="Institutional content" editable={editable} multiline onChangeText={(value) => patchForm('content', value)} style={styles.textArea} textAlignVertical="top" value={form.content}  />

            <View style={styles.actions}>
              {selected && selected.draftStatus === 'draft' && !selected.isActive && selected.version === 0 ? <ActionButton label={selected.deletedAt ? 'Restore from Trash' : 'Move to Trash'} variant="secondary" disabled={saving || loading || detailLoading || revisionConflict} onPress={() => { setPublicationConfirmation(null); setTrashConfirmation(true); }} /> : null}
              <ActionButton label={saving ? 'Working…' : selected ? 'Save new version' : 'Save draft'} loading={saving} disabled={!editable || saving || revisionConflict} onPress={() => void handleSave()} variant="primary" />
              {showTrash && selected?.deletedAt && selected.canPermanentlyDeleteDraft ? <ActionButton label="Permanently Delete Draft" variant="danger" disabled={saving || loading || detailLoading || revisionConflict} onPress={() => confirmDraftDeletion()} /> : null}
              {selected && !showTrash && !selected.deletedAt && (selected.permanentRemoval || (selected.sourceType === 'office_verified_information' && selected.activeVersion && selected.publication?.generation && ['published', 'unpublished'].includes(selected.publication.state))) ? <ActionButton label={selected.permanentRemoval ? 'Retry permanent cleanup' : 'Permanently Delete Knowledge'} variant="danger" disabled={saving || loading || detailLoading || dirty || revisionConflict} onPress={confirmPermanentRemoval} /> : null}
              {selected && selected.sourceType === 'office_verified_information' && ['pending_verification', 'verified'].includes(selected.verificationStatus) && selected.draftVersion && !showTrash && !selected.deletedAt && ['draft', 'pending_review'].includes(selected.draftStatus) ? <ActionButton label={selected.publication?.state === 'published' ? 'Republish saved version' : 'Publish Knowledge'} disabled={saving || dirty || revisionConflict} onPress={() => confirmPublication('publish')} /> : null}
              {selected && selected.sourceType === 'office_verified_information' && ['pending_verification', 'verified'].includes(selected.verificationStatus) && selected.activeVersion && !showTrash && !selected.deletedAt && selected.isActive && selected.verificationStatus === 'verified' ? <ActionButton label="Unpublish Knowledge" disabled={saving || dirty || revisionConflict} onPress={() => confirmPublication('unpublish')} variant="secondary" /> : null}
              {selected && selected.sourceType === 'office_verified_information' && ['pending_verification', 'verified'].includes(selected.verificationStatus) && (selected.draftVersion || selected.activeVersion) && !showTrash && !selected.deletedAt && ['pending_review', ''].includes(selected.draftStatus) ? <ActionButton label={selected.draftStatus === 'pending_review' ? 'Return to draft' : 'Create Private Revision'} disabled={saving || dirty || revisionConflict} onPress={() => confirmPublication('revise')} variant="secondary" /> : null}
            </View>

            {trashConfirmation && selected ? <View accessibilityRole="alert" style={styles.confirmation}>
              <Text style={styles.panelTitle}>{selected.deletedAt ? 'Restore this private draft?' : 'Move this saved draft to Trash?'}</Text>
              <Text style={styles.helper}>Saved content and versions are retained. This does not publish the source or change its saved content.</Text>
              {dirty ? <Text style={styles.notice}>Unsaved edits: save first, discard only after Trash succeeds, or cancel.</Text> : null}
              <View style={styles.actions}>
                {dirty ? <ActionButton label="Save before Trash" disabled={saving || revisionConflict} onPress={() => void handleSave()} /> : null}
                <ActionButton label={selected.deletedAt ? 'Confirm restore from Trash' : dirty ? 'Discard edits and move to Trash' : 'Confirm move to Trash'} loading={saving} disabled={saving || revisionConflict} onPress={() => void changeTrash()} />
                <ActionButton label="Cancel Trash action" variant="secondary" disabled={saving} onPress={() => setTrashConfirmation(false)} />
              </View>
            </View> : null}
            {draftDeletion && draftDeletion.sourceId === selected?.id ? <View accessibilityRole="alert" style={styles.confirmation}>
              <Text accessibilityRole="header" style={styles.panelTitle}>{draftDeletion.kind === 'version' ? `Permanently delete version ${draftDeletion.versionNumber}?` : 'Permanently delete this private draft?'}</Text>
              <Text style={styles.helper}>{draftDeletion.kind === 'version' ? 'This erases only this historical private snapshot. It cannot be viewed or restored afterward. The current saved version and remaining version numbers are preserved.' : 'This erases the draft and every saved version. It cannot be restored from Trash. Only minimal audit metadata remains.'}</Text>
              {dirty ? <Text style={styles.notice}>Unsaved edits remain in the editor. This deletion does not save or discard them. Cancel keeps the editing state unchanged.</Text> : null}
              <Text selectable style={styles.helper}>Source: {draftDeletion.sourceId} · Revision: {draftDeletion.revision}{draftDeletion.versionId ? ' · Version ID: ' + draftDeletion.versionId : ''}</Text>
              {draftDeletion.kind === 'trash' ? <>
                <FormField label="Draft deletion reason (required category)" value={removalReason?.replaceAll('_', ' ') || ''} editable={false} />
                <Text style={styles.helper}>Choose a category. Do not include source content or personal information.</Text>
                <View style={styles.actions}>{(['invalid_information', 'unauthorized_information', 'officially_withdrawn'] as PermanentRemovalReason[]).map((reason) => <ActionButton key={reason} label={(removalReason === reason ? 'Selected: ' : '') + reason.replaceAll('_', ' ')} variant="secondary" disabled={saving} onPress={() => setRemovalReason(reason)} />)}</View>
              </> : null}
              <View style={styles.actions}>
                <ActionButton label={draftDeletion.kind === 'version' ? 'Confirm permanent version deletion' : 'Confirm permanent draft deletion'} variant="danger" loading={saving} disabled={saving || revisionConflict || (draftDeletion.kind === 'trash' && !removalReason)} onPress={() => void deleteDraftContent()} />
                <ActionButton label="Cancel draft deletion" variant="secondary" disabled={saving} onPress={() => setDraftDeletion(null)} />
              </View>
            </View> : null}
            {removalConfirmation && removalConfirmation.id === selected?.id ? <View accessibilityRole="alert" style={styles.confirmation}>
              <Text accessibilityRole="header" style={styles.panelTitle}>Irreversible permanent removal</Text>
              <Text style={styles.helper}>This erases source content, every saved version and retrieval chunk. It cannot be undone through Trash or Version History. Unpublish instead if you need to retain the content. Previously returned answers, logs and backups are outside this removal.</Text>
              <Text selectable style={styles.helper}>Source ID: {removalConfirmation.id} · Revision: {removalConfirmation.revision} · Publication generation: {removalConfirmation.generation}</Text>
              <FormField label="Deletion reason (required category)" value={removalReason?.replaceAll('_', ' ') || ''} editable={false} />
              <Text style={styles.helper}>Choose a category; do not copy institutional content or personal information into the audit reason.</Text>
              <View style={styles.actions}>
                {(['invalid_information', 'unauthorized_information', 'officially_withdrawn'] as PermanentRemovalReason[]).map((reason) => <ActionButton key={reason} label={(removalReason === reason ? 'Selected: ' : '') + reason.replaceAll('_', ' ')} variant="secondary" disabled={saving || Boolean(selected?.permanentRemoval)} onPress={() => setRemovalReason(reason)} />)}
              </View>
              <View style={styles.actions}>
                <ActionButton label="Confirm irreversible permanent deletion" variant="danger" loading={saving} disabled={saving || !removalReason || dirty || revisionConflict} onPress={() => void removePermanently()} />
                <ActionButton label="Cancel permanent deletion" variant="secondary" disabled={saving} onPress={() => setRemovalConfirmation(null)} />
              </View>
            </View> : null}
            {publicationConfirmation && publicationConfirmation.id === selected?.id ? <View accessibilityRole="alert" style={styles.confirmation}>
              <Text style={styles.panelTitle}>{publicationConfirmation.action === 'publish' ? 'Confirm publication of saved version' : publicationConfirmation.action === 'unpublish' ? 'Confirm unpublication' : 'Return saved content to draft?'}</Text>
              <Text style={styles.helper}>{publicationConfirmation.action === 'publish' ? 'Confirm the saved content is correct, the supporting reference is official, the information is authorized for Student access, and the exact saved version below is the version being released.' : publicationConfirmation.action === 'unpublish' ? 'New Student retrieval will be blocked. Existing versions and history remain stored.' : 'The saved version and original submission history remain unchanged. Corrections must be saved as a new version.'}</Text>
              <Text selectable style={styles.helper}>Source revision: {publicationConfirmation.revision} ? Saved version ID: {publicationConfirmation.versionId || selected?.draftVersion || selected?.activeVersion || 'Not recorded'}</Text>
              {publicationConfirmation.action === 'unpublish' ? <FormField label="Unpublication reason (required)" value={unpublishReason} onChangeText={setUnpublishReason} editable={!saving} /> : null}
              <View style={styles.actions}>
                <ActionButton label={publicationConfirmation.action === 'publish' ? 'Confirm publication' : publicationConfirmation.action === 'unpublish' ? 'Confirm unpublication' : 'Confirm return to draft'} loading={saving} disabled={saving || dirty || (publicationConfirmation.action === 'unpublish' && !unpublishReason.trim())} onPress={() => void applyPublication()} />
                <ActionButton label="Cancel" disabled={saving} onPress={() => setPublicationConfirmation(null)} variant="secondary" />
              </View>
            </View> : null}
            {selected?.publication ? <View style={styles.history}>
              <StatusBadge label={selected.publication.state} tone={selected.publication.state === 'published' ? 'success' : 'neutral'} />
              <Text selectable style={styles.helper}>Publication version: {selected.publication.versionId} ? Generation: {selected.publication.generation}</Text>
            </View> : null}
            {selected?.publicationHistory?.length ? <View style={styles.history}>
              <Text style={styles.historyTitle}>Publication history</Text>
              {selected.publicationHistory.map((event, index) => <Text key={index} selectable style={styles.helper}>{event.action.replaceAll('_', ' ')} ? {event.at} ? Actor: {event.actorId} ? Version: {event.versionId}{event.reason ? ' ? ' + event.reason : ''}</Text>)}
            </View> : null}

            {selected ? (
              <View style={styles.history}>
                <Text style={styles.historyTitle}>Version history</Text>
                {versionLoading ? <ActivityIndicator accessibilityLabel="Loading historical version" /> : null}
                {!versions.length ? <Text style={styles.helper}>No version history is available in this response.</Text> : null}
                {versions.map((version) => (
                  <View key={version.id} style={styles.versionRow}>
                    <Text style={styles.versionText}>Version {version.version}</Text>
                    <ActionButton label={`View version ${version.version}`} variant="secondary" disabled={saving} onPress={() => void viewVersion(version.id)} />
                    {!showTrash && version.deletable ? <ActionButton label={`Delete version ${version.version}`} variant="danger" disabled={saving || loading || detailLoading || revisionConflict} onPress={() => confirmDraftDeletion(version)} /> : null}
                    <Text style={styles.versionStatus}>{version.verificationStatus.replaceAll('_', ' ')}{version.isDraft ? ' · current draft' : ''}{version.isActive ? ' · published version' : ''}</Text>
                  </View>
                ))}
                {historical ? <View style={styles.history}>
                  <Text accessibilityRole="header" style={styles.panelTitle}>Version {historical.version} — read-only{historical.isDraft ? ' · current draft' : historical.isActive ? ' · published version' : ' · historical'}</Text>
                  <StatusBadge label={historical.verificationStatus.replaceAll('_', ' ')} tone="neutral" />
                  <Text selectable style={styles.helper}>Saved: {historical.createdAt || 'Not recorded'} · Creator: {historical.createdBy || 'Not recorded'}</Text>
                  {Object.entries(historical.metadata).map(([key, value]) => <Text selectable key={key} style={styles.sourceMeta}>{key}: {String(value)}</Text>)}
                  <Text selectable style={styles.readOnly}>{historical.content}</Text>
                  {!historical.restorable ? <Text style={styles.notice}>Historical provenance metadata was not saved for this version. Content is viewable, but safe restoration is unavailable.</Text> : null}
                  {editable && selected?.draftStatus === 'draft' && historical.restorable ? <ActionButton label="Restore as New Version" disabled={saving || revisionConflict} onPress={() => setRestoreConfirmation(true)} /> : null}
                  {restoreConfirmation ? <View accessibilityRole="alert" style={styles.confirmation}>
                    <Text style={styles.helper}>Create a new draft revision from this saved version. Previous versions remain unchanged. Nothing is published.</Text>
                    {dirty ? <Text style={styles.notice}>Unsaved edits: save them first, discard them only after restoration succeeds, or cancel.</Text> : null}
                    <View style={styles.actions}>
                      {dirty ? <ActionButton label="Save edits first" disabled={saving || revisionConflict} onPress={() => void handleSave()} /> : null}
                      <ActionButton label={dirty ? 'Discard edits and restore' : 'Confirm restoration'} disabled={saving || revisionConflict} loading={saving} onPress={() => void restoreVersion()} />
                      <ActionButton label="Cancel restoration" variant="secondary" disabled={saving} onPress={() => setRestoreConfirmation(false)} />
                    </View>
                  </View> : null}
                  <ActionButton label="Close version viewer" variant="secondary" disabled={saving} onPress={() => { versionRequests.current.invalidate(); setHistorical(null); setRestoreConfirmation(false); }} />
                </View> : null}
              </View>
            ) : null}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Brand.canvas },
  header: { minHeight: 76, paddingHorizontal: 24, paddingVertical: 14, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, backgroundColor: Brand.surface, borderBottomWidth: 1, borderBottomColor: Brand.line },
  headerIdentity: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 },
  headerLogo: { width: 36, height: 36, borderRadius: 5 },
  headerCopy: { flexShrink: 1 },
  brand: { color: Brand.navy, ...Typography.label },
  headerSubtitle: { color: Brand.muted, marginTop: 2, ...Typography.caption },
  headerActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  headerAccount: { color: Brand.navy, maxWidth: 160, ...Typography.label },
  content: { width: '100%', maxWidth: 1180, alignSelf: 'center', padding: 24, paddingBottom: 64 },
  contentNarrow: { paddingHorizontal: 16 },
  eyebrow: { color: Brand.blue, fontSize: 12, fontWeight: '800', letterSpacing: 1.3, marginTop: 12, marginBottom: 10 },
  title: { color: Brand.navy, ...Typography.pageTitle },
  subtitle: { color: Brand.muted, fontSize: 15, lineHeight: 24, marginTop: 10, marginBottom: 22, maxWidth: 820 },
  error: { color: Brand.error, backgroundColor: '#FFF0F1', borderRadius: 10, padding: 14, marginBottom: 16 },
  success: { color: '#176239', backgroundColor: '#EAF8EF', borderRadius: 10, padding: 14, marginBottom: 16 },
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: 18, alignItems: 'flex-start' },
  columnsNarrow: { flexDirection: 'column', alignItems: 'stretch' },
  panelNarrow: { width: '100%', flexBasis: 'auto', flexGrow: 0 },
  listPanel: { flexGrow: 1, flexBasis: 300, minWidth: 0, maxWidth: '100%', backgroundColor: Brand.surface, borderWidth: 1, borderColor: Brand.line, borderRadius: 14, padding: 18 },
  formPanel: { flexGrow: 2, flexBasis: 560, minWidth: 0, maxWidth: '100%', backgroundColor: Brand.surface, borderWidth: 1, borderColor: Brand.line, borderRadius: 14, padding: 22 },
  panelHeading: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 },
  panelTitle: { color: Brand.navy, flexShrink: 1, ...Typography.cardHeading, marginBottom: 12 },
  sourceCard: { minHeight: 44, borderWidth: 1, borderColor: Brand.line, borderRadius: 10, padding: 14, marginBottom: 10 },
  sourceCardSelected: { borderColor: Brand.blue, backgroundColor: '#F1F6FF' },
  sourceTitle: { color: Brand.navy, flexShrink: 1, ...Typography.label },
  sourceMeta: { color: Brand.muted, fontSize: 13, marginTop: 5 },
  empty: { color: Brand.muted, lineHeight: 22 },
  notice: { color: Brand.warning, backgroundColor: '#FFF8E5', padding: 12, borderRadius: 8, marginBottom: 14 },
  label: { color: Brand.navy, marginTop: 12, marginBottom: 6, ...Typography.label },
  readOnly: { minHeight: 46, borderWidth: 1, borderColor: Brand.line, borderRadius: 8, padding: 12, color: Brand.muted, backgroundColor: Brand.canvas },
  textArea: { minHeight: 180 },
  helper: { color: Brand.muted, fontSize: 12, lineHeight: 18, marginTop: 6 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 20 },
  secondaryButton: { minHeight: 44, maxWidth: '100%', justifyContent: 'center', borderWidth: 1, borderColor: Brand.blue, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 9 },
  secondaryButtonText: { color: Brand.blue, flexShrink: 1, ...Typography.button },
  confirmation: { backgroundColor: Brand.goldPale, borderColor: Brand.line, borderWidth: 1, borderRadius: 8, padding: 14, marginTop: 16 },
  history: { borderTopWidth: 1, borderTopColor: Brand.line, marginTop: 24, paddingTop: 18 },
  historyTitle: { color: Brand.navy, fontWeight: '800', fontSize: 16, marginBottom: 10 },
  versionRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: Brand.line },
  versionText: { color: Brand.ink, fontWeight: '700' },
  versionStatus: { color: Brand.muted, fontSize: 13 },
});
