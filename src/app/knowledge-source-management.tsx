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
  createKnowledgeManagerSource,
  getKnowledgeManagerSource,
  listKnowledgeManagerSources,
  listKnowledgeManagerSourceVersions,
  submitKnowledgeManagerSource,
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

// Manages non-public institutional source drafts and submission for independent review.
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
  const [submissionConfirmation, setSubmissionConfirmation] = useState<{ id: string; revision: number } | null>(null);
  const submissionBusy = useRef(false);

  // Intercepts in-app route removal; expired/logout sessions must still leave immediately.
  useEffect(() => navigation.addListener('beforeRemove', (event) => {
    if (!dirty || allowLeave.current || getSession()?.token !== token) return;
    event.preventDefault();
    if (mutationBusy.current) { setError('Wait for the current save or submission to finish before leaving.'); return; }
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
    return () => { mounted.current = false; scopes.invalidate(); details.invalidate(); };
  }, [token]);

  // Clears all source-specific state before a new selection or Office scope is displayed.
  const clearSelection = useCallback(() => {
    detailRequests.current.invalidate();
    setSelected(null); setVersions([]); setForm(emptyForm); setSavedForm(emptyForm);
    setPendingChange(null); setRevisionConflict(false);
    setSubmissionConfirmation(null); setDetailLoading(false);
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
      const result = assigned ? await listKnowledgeManagerSources(request.signal) : [];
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
    setSubmissionConfirmation(null);
    setForm((current) => ({ ...current, [field]: value }));
  };

  // Offers one cross-platform decision before replacing locally edited content.
  const requestChange = (label: string, proceed: () => void) => {
    if (mutationBusy.current) return;
    if (dirty) { setSubmissionConfirmation(null); setPendingChange({ label, proceed }); }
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
        getKnowledgeManagerSource(id, request.signal),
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
    setSubmissionConfirmation(null);
    if (!form.title.trim() || !form.issuingOffice.trim() || !form.supportingReferenceUrl.trim() || form.content.trim().length < 20) {
      setError('Title, issuing office, official supporting reference, and at least 20 characters of content are required.');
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

  // Submits the confirmed saved revision without approving or publishing it.
  const submitSelected = async () => {
    if (dirty || revisionConflict || !selected || loading || detailLoading || mutationBusy.current || saving || submissionBusy.current || !office || selected.draftStatus !== 'draft' ||
        selected.createdBy !== session.user.id || submissionConfirmation?.id !== selected.id ||
        submissionConfirmation.revision !== selected.revision) return;
    submissionBusy.current = true;
    mutationBusy.current = true;
    const request = detailRequests.current.begin();
    const officeId = office.id;
    const isCurrent = () => mounted.current && request.isCurrent() && scopeId.current === officeId && getSession()?.token === token;
    setSubmissionConfirmation(null);
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const source = await submitKnowledgeManagerSource(selected.id, selected.revision);
      if (!isCurrent()) return;
      const history = await listKnowledgeManagerSourceVersions(source.id, request.signal);
      if (!isCurrent()) return;
      setSelected(source);
      setVersions(history);
      setMessage('Submitted for independent review. The source is not approved or published.');
      await loadSources(undefined, true);
    } catch (cause) {
      if (isCurrent()) {
        setError(cause instanceof Error ? cause.message : 'Unable to submit the source.');
        clearLostAccess(cause);
      }
    } finally {
      submissionBusy.current = false;
      mutationBusy.current = false;
      if (mounted.current && getSession()?.token === token) setSaving(false);
    }
  };

  // Shows a cross-platform confirmation tied to the currently saved source revision.
  const confirmSubmit = () => {
    if (selected && !saving && !dirty && !revisionConflict) setSubmissionConfirmation({ id: selected.id, revision: selected.revision });
  };

  const editable = !loading && !detailLoading && !saving && Boolean(office) && (!selected || (
    selected.createdBy === session.user.id && selected.draftStatus !== 'pending_review'
  ));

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
          Prepare office-verified information as a private draft. Submission starts independent review; it never approves or publishes content.
        </Text>
        <Text style={styles.notice}>{office ? 'Assigned Office: ' + office.name : loading ? 'Loading Office assignment…' : error ? 'Office assignment unavailable. Refresh to verify access.' : 'No Active Office Assignment. Ask the Admin to assign an active Office.'}</Text>
        <ActionButton label={loading ? 'Refreshing Office and sources…' : 'Refresh Office and sources'} accessibilityLabel="Refresh Office and sources" disabled={saving} onPress={() => requestChange('refresh Office and sources', () => void loadSources())} variant="secondary" />
        {dirty ? <Text accessibilityLiveRegion="polite" style={styles.notice}>Unsaved changes — save before submitting for review.</Text> : null}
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
              <Text style={styles.panelTitle}>Sources</Text>
              <ActionButton label="New draft" disabled={!office || saving || loading} onPress={() => requestChange('create a new draft', beginCreate)} variant="secondary" />
            </View>
            {loading ? <ActivityIndicator accessibilityLabel="Loading Office knowledge sources" color={Brand.blue} /> : items.length === 0 ? (
              <Text style={styles.empty}>No knowledge sources are stored yet.</Text>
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
                <StatusBadge label={(item.draftStatus || item.verificationStatus || 'Unspecified').replaceAll('_', ' ')} tone={item.draftStatus === 'pending_review' ? 'warning' : 'neutral'} />
              </Pressable>
            ))}
            {!loading && items.length > 0 && !items.some((item) => (filter === 'all' || item.draftStatus === filter) && (item.title + ' ' + item.issuingOffice).toLowerCase().includes(search.trim().toLowerCase())) ? <Text style={styles.helper}>No sources match the current list filters.</Text> : null}
          </View>

          <View style={[styles.formPanel, narrow && styles.panelNarrow]}>
            {detailLoading ? <ActivityIndicator accessibilityLabel="Loading selected source and version history" color={Brand.blue} /> : null}
            <Text style={styles.panelTitle}>{selected ? 'Source details' : 'Create source draft'}</Text>
            {selected?.draftStatus === 'pending_review' ? (
              <Text style={styles.notice}>This version is pending independent review and cannot be edited.</Text>
            ) : selected && selected.createdBy !== session.user.id ? (
              <Text style={styles.notice}>This source is visible for coordination, but only its creator may prepare a new draft version.</Text>
            ) : null}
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
              <ActionButton label={saving ? 'Working…' : selected ? 'Save new version' : 'Save draft'} loading={saving} disabled={!editable || saving || revisionConflict} onPress={() => void handleSave()} variant="primary" />
              {selected && selected.draftStatus === 'draft' && editable ? (
                <ActionButton label="Submit for review" disabled={saving || dirty || revisionConflict} onPress={confirmSubmit} variant="primary" />
              ) : null}
            </View>

            {submissionConfirmation?.id === selected?.id && selected?.draftStatus === 'draft' && editable ? (
              <View accessibilityRole="alert" style={styles.confirmation}>
                <Text style={styles.panelTitle}>Submit saved draft for independent review?</Text>
                <Text style={styles.helper}>Submission locks this saved version. It does not approve, publish, or index the content for Student retrieval.</Text>
                <View style={styles.actions}>
                  <ActionButton label="Confirm submission" loading={saving} disabled={saving || dirty} onPress={() => void submitSelected()} variant="primary" />
                  <ActionButton label="Cancel" disabled={saving} onPress={() => setSubmissionConfirmation(null)} variant="secondary" />
                </View>
              </View>
            ) : null}

            {selected ? (
              <View style={styles.history}>
                <Text style={styles.historyTitle}>Version history</Text>
                {!versions.length ? <Text style={styles.helper}>No version history is available in this response.</Text> : null}
                {versions.map((version) => (
                  <View key={version.id} style={styles.versionRow}>
                    <Text style={styles.versionText}>Version {version.version}</Text>
                    <Text style={styles.versionStatus}>{version.verificationStatus.replaceAll('_', ' ')}{version.isDraft ? ' · current draft' : ''}{version.isActive ? ' · published version' : ''}</Text>
                  </View>
                ))}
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
