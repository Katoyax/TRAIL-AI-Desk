import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, useWindowDimensions, View } from 'react-native';
import { router, useNavigation } from 'expo-router';
import { AppText as Text } from './app-text';
import { ActionButton, FormField } from './ui-controls';
import StudentResourceLayout from './student-resource-layout';
import KbmWorkspaceLayout from './kbm-workspace-layout';
import { Brand, DeskRadius, DeskStatus } from '../constants/brand';
import { Typography } from '../constants/typography';
import { getSession, signOut, useSession } from '../services/auth';
import { createLatestRequest } from '../services/latest-request';
import { concernCategories, concernRequestId, concernStatusLabels, getConcern, listConcernOffices, listConcerns, submitConcern, updateConcern,
  type Concern, type ConcernOffice, type ConcernPage } from '../services/concerns';

const emptyDraft = { officeId: '', subject: '', category: 'Enrollment', details: '' };

// Formats recorded private-thread timestamps in the campus time zone without inventing dates.
function concernDate(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString('en-PH', { timeZone: 'Asia/Manila' }) : 'Date unavailable';
}

// Keeps private Student and Office KBM concerns inside the existing role-specific navigation frames.
export default function ConcernWorkspace({ manager = false }: { manager?: boolean } = {}) {
  const session = useSession(); const token = session?.token;
  const navigation = useNavigation();
  const scopeKey = `${token || ''}:${manager ? 'knowledge_manager' : 'student'}`;
  const wide = useWindowDimensions().width >= 1100;
  const [status, setStatus] = useState(''); const [refresh, setRefresh] = useState(0);
  const [page, setPage] = useState<{ key: string; data: ConcernPage } | null>(null);
  const [selection, setSelection] = useState<{ key: string; record: Concern } | null>(null);
  const [detailTarget, setDetailTarget] = useState<{ key: string; id: string } | null>(null);
  const [offices, setOffices] = useState<ConcernOffice[]>([]);
  const [draft, setDraft] = useState(emptyDraft); const [reply, setReply] = useState('');
  const [nextStatus, setNextStatus] = useState<'in_progress' | 'closed'>('in_progress');
  const [loading, setLoading] = useState(true); const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false); const [moreLoading, setMoreLoading] = useState(false);
  const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const [closeConfirmation, setCloseConfirmation] = useState(false);
  const [pendingLeave, setPendingLeave] = useState<{ proceed: () => void } | null>(null);
  const [renderOwner, setRenderOwner] = useState('');
  const owner = useRef(''); const mounted = useRef(false); const busy = useRef(false);
  const allowLeave = useRef(false);
  const listGate = useRef(createLatestRequest()); const detailGate = useRef(createLatestRequest());
  const actionGate = useRef(createLatestRequest());
  const createAttempt = useRef<{ payload: string; id: string } | null>(null);
  const replyAttempt = useRef<{ payload: string; id: string } | null>(null);
  const queryKey = `${scopeKey}:${status}:${refresh}`;
  const validSession = Boolean(session && token && !session.demo && !session.user.mustChangePassword && session.user.role === (manager ? 'knowledge_manager' : 'student'));
  const sameOwner = renderOwner === scopeKey;
  const currentPage = sameOwner && page?.key === queryKey ? page.data : null;
  const selected = sameOwner && selection?.key === scopeKey ? selection.record : null;
  const currentDraft = sameOwner ? draft : emptyDraft;

  useEffect(() => {
    mounted.current = true;
    const lists = listGate.current, details = detailGate.current, actions = actionGate.current;
    return () => { mounted.current = false; lists.invalidate(); details.invalidate(); actions.invalidate(); };
  }, []);

  useEffect(() => {
    if (!reply.trim() && !draft.subject.trim() && !draft.details.trim()) return;
    return navigation.addListener('beforeRemove', (event) => {
      if (allowLeave.current) return;
      event.preventDefault();
      if (!busy.current) setPendingLeave({ proceed: () => { allowLeave.current = true; navigation.dispatch(event.data.action); } });
    });
  }, [navigation, reply, draft.subject, draft.details]);

  useEffect(() => {
    const request = listGate.current.begin();
    const current = () => mounted.current && request.isCurrent() && getSession()?.token === token;
    void Promise.resolve().then(async () => {
      if (!current()) return;
      if (owner.current !== scopeKey) {
        owner.current = scopeKey; detailGate.current.invalidate(); actionGate.current.invalidate(); busy.current = false;
        setRenderOwner(scopeKey);
        setDraft(emptyDraft); setReply(''); setSelection(null); setDetailTarget(null); setOffices([]); setSaving(false); setDetailLoading(false);
        setPendingLeave(null); setCloseConfirmation(false); createAttempt.current = null; replyAttempt.current = null;
      }
      setLoading(true); setError(''); setPage(null); setMoreLoading(false);
      if (!validSession) { setLoading(false); return; }
      try {
        const [result, recipients] = await Promise.all([listConcerns(manager, status, undefined, request.signal), manager ? Promise.resolve([]) : listConcernOffices(request.signal)]);
        if (!current()) return;
        setPage({ key: queryKey, data: result }); setOffices(recipients);
        if (manager) { setSelection((previous) => previous?.record.officeId === result.office?.id ? previous : null); setReply(''); }
      } catch (cause) {
        if (current()) { setError(cause instanceof Error ? cause.message : 'Concerns could not be loaded.'); setSelection(null); setDetailTarget(null); setOffices([]); }
      } finally { if (current()) setLoading(false); }
    });
    return request.cancel;
  }, [scopeKey, token, manager, status, refresh, queryKey, validSession]);

  if (!validSession) return null;

  // Preserves unsaved text until the user explicitly accepts a selection or KBM navigation change.
  const requestChange = (proceed: () => void) => {
    if (busy.current) return;
    if (reply.trim() || (!manager && (draft.subject.trim() || draft.details.trim()))) setPendingLeave({ proceed });
    else proceed();
  };

  // Loads the newest selected thread and rejects stale transport results and replacement sessions.
  const open = async (id: string, keepReply = false) => {
    if (busy.current) return;
    const request = detailGate.current.begin();
    const current = () => mounted.current && request.isCurrent() && getSession()?.token === token;
    setSelection(null); setDetailLoading(true); setError(''); setNotice(''); setCloseConfirmation(false);
    setDetailTarget({ key: scopeKey, id });
    if (!keepReply) { setReply(''); replyAttempt.current = null; }
    try {
      const result = await getConcern(manager, id, request.signal);
      if (current()) { setSelection({ key: scopeKey, record: result }); setNextStatus('in_progress'); }
    } catch (cause) { if (current()) setError(cause instanceof Error ? cause.message : 'This concern could not be loaded.'); }
    finally { if (current()) setDetailLoading(false); }
  };

  // Saves once per unchanged draft; uncertain requests retain both the text and its retry reference.
  const create = async () => {
    if (busy.current || manager) return;
    if (!draft.officeId || draft.subject.trim().length < 5 || draft.details.trim().length < 10) { setError('Choose an Office, enter a subject of at least 5 characters and details of at least 10 characters.'); return; }
    const payload = JSON.stringify(draft);
    if (createAttempt.current?.payload !== payload) createAttempt.current = { payload, id: concernRequestId() };
    const request = actionGate.current.begin();
    const current = () => mounted.current && request.isCurrent() && getSession()?.token === token;
    busy.current = true; setSaving(true); setError(''); setNotice('');
    try {
      const result = await submitConcern({ ...draft, submissionKey: createAttempt.current.id });
      if (!current()) return;
      detailGate.current.invalidate(); setDetailLoading(false);
      setSelection({ key: scopeKey, record: result.concern }); setDraft(emptyDraft); createAttempt.current = null;
      setNotice((result.duplicate ? 'An existing concern was found. ' : '') + result.receipt);
      setPage((previous) => previous?.key === queryKey ? { ...previous, data: { ...previous.data, items: [result.concern, ...previous.data.items.filter((item) => item.id !== result.concern.id)] } } : previous);
    } catch (cause) { if (current()) setError((cause instanceof Error ? cause.message : 'Saving could not be confirmed.') + ' Check your history before starting a different concern. Retrying unchanged text uses the same submission reference.'); }
    finally { if (current()) { busy.current = false; setSaving(false); } }
  };

  // Sends an explicit version-checked update; closure requires a second confirmation and an explanation.
  const send = async () => {
    if (busy.current || !selected || selected.status === 'closed') return;
    if (!reply.trim() && (!manager || nextStatus === selected.status)) { setError('Enter a reply or choose a new status.'); return; }
    if (manager && nextStatus === 'closed') {
      if (!reply.trim()) { setError('Explain why you are closing this concern in TRAIL.'); return; }
      if (!closeConfirmation) { setCloseConfirmation(true); return; }
    }
    const payload = JSON.stringify([selected.id, reply, manager ? nextStatus : '']);
    if (replyAttempt.current?.payload !== payload) replyAttempt.current = { payload, id: concernRequestId() };
    const request = actionGate.current.begin();
    const current = () => mounted.current && request.isCurrent() && getSession()?.token === token;
    busy.current = true; setSaving(true); setError(''); setNotice('');
    try {
      const result = await updateConcern(manager, selected.id, { body: reply, expectedRevision: selected.revision, requestId: replyAttempt.current.id, ...(manager ? { status: nextStatus } : {}) });
      if (!current()) return;
      setSelection({ key: scopeKey, record: result }); setReply(''); setCloseConfirmation(false); replyAttempt.current = null;
      setNotice('Your update was saved by TRAIL.');
      setPage((previous) => previous?.key === queryKey ? { ...previous, data: { ...previous.data, items: previous.data.items.map((item) => item.id === result.id ? result : item).filter((item) => !status || item.status === status) } } : previous);
    } catch (cause) { if (current()) { setCloseConfirmation(false); setError((cause instanceof Error ? cause.message : 'The update could not be confirmed.') + ' Your text is retained. Refresh this concern before retrying an uncertain or conflicting update.'); } }
    finally { if (current()) { busy.current = false; setSaving(false); } }
  };

  // Appends one private cursor page while the list generation and session remain current.
  const loadMore = async () => {
    if (!currentPage?.nextCursor || busy.current || moreLoading) return;
    const request = listGate.current.begin(); busy.current = true; setMoreLoading(true);
    try {
      const result = await listConcerns(manager, status, currentPage.nextCursor, request.signal);
      if (mounted.current && request.isCurrent() && getSession()?.token === token) {
        if (manager && result.office?.id !== currentPage.office?.id) {
          detailGate.current.invalidate(); setSelection(null); setDetailTarget(null); setReply(''); setPage({ key: queryKey, data: result });
          setError('Your Office assignment changed. The previous inbox has been cleared. Refresh concerns to load the current Office inbox.');
        } else setPage((previous) => previous?.key === queryKey ? { key: queryKey, data: { ...result, items: [...previous.data.items, ...result.items.filter((item) => !previous.data.items.some((saved) => saved.id === item.id))] } } : previous);
      }
    } catch (cause) { if (request.isCurrent() && getSession()?.token === token) { setError(cause instanceof Error ? cause.message : 'More concerns could not be loaded.'); setSelection(null); } }
    finally { if (mounted.current && request.isCurrent()) { busy.current = false; setMoreLoading(false); } }
  };

  const content = <View>
    <Text style={styles.eyebrow}>{manager ? 'YOUR OFFICE / PRIVATE SUPPORT' : 'STUDENT SUPPORT'}</Text>
    <Text accessibilityRole="header" style={styles.title}>{manager ? 'Student Concerns' : 'My Concerns'}</Text>
    <Text style={styles.description}>{manager ? 'Review and respond only to concerns sent to your currently assigned Office.' : 'Send a private concern to an available university Office and follow your conversation here.'}</Text>
    <View style={styles.notice}><Text style={styles.body}>Saving confirms storage by TRAIL, not official university receipt or resolution. Closed concerns and replies are retained for 90 days, then expire. Open concerns stay available until closed. Avoid passwords and confidential student records.</Text></View>
    {sameOwner && Boolean(error) && <View accessibilityRole="alert" style={styles.error}><Text style={styles.errorText}>{error}</Text></View>}
    {sameOwner && Boolean(notice) && <Text accessibilityLiveRegion="polite" style={styles.success}>{notice}</Text>}
    {sameOwner && pendingLeave && <View style={styles.panel}><Text style={styles.cardTitle}>Keep your unsaved text?</Text><Text style={styles.body}>Text is temporary until saved. Continue only if you are ready to leave this draft or reply.</Text><View style={styles.actions}><ActionButton label="Keep writing" onPress={() => setPendingLeave(null)} variant="secondary" /><ActionButton label="Discard unsaved text and continue" onPress={() => { const proceed = pendingLeave.proceed; setDraft(emptyDraft); setReply(''); setPendingLeave(null); proceed(); }} /></View></View>}
    <View style={[styles.columns, wide && styles.columnsWide]}>
      <View style={[styles.panel, wide && styles.listPanel]}>
        <Text style={styles.cardTitle}>{manager ? currentPage?.office?.name || 'Office inbox' : 'Your saved concerns'}</Text>
        <View style={styles.actions}>
          {!manager && <ActionButton label="New concern" disabled={saving || moreLoading} onPress={() => requestChange(() => { detailGate.current.invalidate(); setSelection(null); setDetailTarget(null); setReply(''); setError(''); setNotice(''); setDetailLoading(false); })} />}
          <ActionButton label="Refresh concerns" variant="secondary" disabled={saving || moreLoading} onPress={() => requestChange(() => { detailGate.current.invalidate(); setSelection(null); setDetailLoading(false); setRefresh((value) => value + 1); })} />
        </View>
        <View style={styles.actions}>{[['', 'All'], ...Object.entries(concernStatusLabels)].map(([value, label]) => <ActionButton key={value} label={label} variant={status === value ? 'primary' : 'secondary'} disabled={saving || moreLoading} onPress={() => requestChange(() => { detailGate.current.invalidate(); setSelection(null); setDetailLoading(false); setStatus(value); })} />)}</View>
        {loading || !sameOwner ? <ActivityIndicator accessibilityLabel="Loading concerns" color={Brand.blue} /> : currentPage?.items.length ? currentPage.items.map((item) => <View key={item.id} style={styles.listItem}>
          <Text style={styles.cardTitle}>{item.subject}</Text><Text style={styles.caption}>{concernStatusLabels[item.status]} · {manager ? item.studentName : item.officeName}</Text><Text style={styles.caption}>{concernDate(item.createdAt)}</Text>
          <ActionButton label="View concern" accessibilityLabel={`View concern: ${item.subject}`} variant="secondary" disabled={saving || moreLoading} onPress={() => requestChange(() => void open(item.id))} />
        </View>) : <Text style={styles.body}>{currentPage ? 'No concerns match this list.' : 'Concerns are unavailable. Use Refresh concerns to retry.'}</Text>}
        {currentPage?.nextCursor && <ActionButton label="Load more concerns" loading={moreLoading} disabled={saving} onPress={() => void loadMore()} variant="secondary" />}
      </View>
      <View style={[styles.panel, wide && styles.editor]}>
        {sameOwner && !selected && !detailLoading && detailTarget?.key === scopeKey && <ActionButton label="Retry concern details" variant="secondary" onPress={() => void open(detailTarget.id, true)} disabled={saving || moreLoading} />}
        {detailLoading && sameOwner ? <ActivityIndicator accessibilityLabel="Loading concern details" color={Brand.blue} /> : selected ? <>
          <Text accessibilityRole="header" style={styles.cardTitle}>{selected.subject}</Text>
          <Text style={styles.caption}>{selected.officeName} · {selected.category} · {concernStatusLabels[selected.status]}</Text>
          {manager && <Text style={styles.caption}>From: {selected.studentName}</Text>}
          <Text selectable style={styles.reference}>TRAIL reference: {selected.id}</Text>
          <Text style={styles.caption}>Saved {concernDate(selected.createdAt)}</Text>
          <Text selectable style={styles.detailText}>{selected.details}</Text>
          <Text style={styles.cardTitle}>Replies and updates</Text>
          {!selected.events.length && <Text style={styles.body}>No reply yet. Your concern is saved by TRAIL.</Text>}
          {selected.events.map((event) => <View key={event.id} style={styles.threadItem}><Text style={styles.caption}>{event.actorRole === 'knowledge_manager' ? 'Office KBM' : 'Student'} · {event.actorName} · {concernDate(event.at)}</Text>{Boolean(event.body) && <Text selectable style={styles.body}>{event.body}</Text>}<Text style={styles.caption}>{concernStatusLabels[event.status]}</Text></View>)}
          {selected.status === 'closed' ? <View style={styles.notice}><Text style={styles.body}>Closed in TRAIL. This is not a statement of official university resolution. This thread expires {selected.expiresAt ? concernDate(selected.expiresAt) : 'after its retention period'}. Start a new concern for further assistance.</Text></View> : <>
            <FormField label={manager ? 'Reply or closing explanation' : 'Your reply'} value={sameOwner ? reply : ''} editable={!saving} multiline maxLength={2000} style={styles.multiline} onChangeText={(value) => { setReply(value); setCloseConfirmation(false); }} hint="Use plain text. Do not include passwords or confidential student records." />
            {manager && <View style={styles.actions}>{(['in_progress', 'closed'] as const).map((value) => <ActionButton key={value} label={concernStatusLabels[value]} accessibilityLabel={`Set status: ${concernStatusLabels[value]}`} disabled={saving} variant={nextStatus === value ? 'primary' : 'secondary'} onPress={() => { setNextStatus(value); setCloseConfirmation(false); }} />)}</View>}
            {closeConfirmation && <View style={styles.notice}><Text style={styles.body}>Close this concern in TRAIL? Further replies will stop. The concern and its replies expire 90 days after closing.</Text><View style={styles.actions}><ActionButton label="Cancel closing" variant="secondary" onPress={() => setCloseConfirmation(false)} disabled={saving} /><ActionButton label="Confirm close in TRAIL" onPress={() => void send()} loading={saving} /></View></View>}
            {!closeConfirmation && <ActionButton label={manager ? 'Save Office update' : 'Send reply'} loading={saving} onPress={() => void send()} />}
          </>}
          <ActionButton label="Refresh this concern" variant="secondary" disabled={saving || moreLoading} onPress={() => void open(selected.id, true)} />
        </> : !manager ? <>
          <Text accessibilityRole="header" style={styles.cardTitle}>New private concern</Text>
          <Text style={styles.body}>Signed in as {session?.user.name}. Your identity comes from your account.</Text>
          <Text style={styles.label}>Choose an Office</Text>
          <View style={styles.actions}>{sameOwner && offices.map((office) => <ActionButton key={office.id} label={office.name} accessibilityLabel={`Send to Office: ${office.name}`} variant={currentDraft.officeId === office.id ? 'primary' : 'secondary'} disabled={saving} onPress={() => setDraft((previous) => ({ ...previous, officeId: office.id }))} />)}</View>
          {!loading && sameOwner && !offices.length && <Text style={styles.body}>No Office is currently available to receive concerns. Contact the relevant Office directly or refresh later.</Text>}
          <FormField label="Subject" value={currentDraft.subject} editable={!saving} maxLength={140} onChangeText={(subject) => setDraft((previous) => ({ ...previous, subject }))} />
          <Text style={styles.label}>Category</Text><View style={styles.actions}>{concernCategories.map((category) => <ActionButton key={category} label={category} disabled={saving} variant={currentDraft.category === category ? 'primary' : 'secondary'} onPress={() => setDraft((previous) => ({ ...previous, category }))} />)}</View>
          <FormField label="Concern details" value={currentDraft.details} editable={!saving} multiline maxLength={2000} style={styles.multiline} onChangeText={(details) => setDraft((previous) => ({ ...previous, details }))} hint="10 to 2,000 characters. Unsaved text stays on this screen only." />
          <ActionButton label="Submit private concern" disabled={loading || !offices.length} loading={saving} onPress={() => void create()} />
        </> : <Text style={styles.body}>Choose a concern to read its details and respond. Only your current Office inbox is available.</Text>}
      </View>
    </View>
  </View>;
  return manager ? <KbmWorkspaceLayout section="concerns" onNavigate={(route) => requestChange(() => { allowLeave.current = true; router.replace(route); })} onLogout={() => requestChange(() => { allowLeave.current = true; signOut(); router.replace('/staff-login'); })}>{content}</KbmWorkspaceLayout> : <StudentResourceLayout title="My concerns" activeSection="My concerns">{content}</StudentResourceLayout>;
}

const styles = StyleSheet.create({
  eyebrow: { color: Brand.blue, fontSize: 12, fontWeight: '700', letterSpacing: 1, marginBottom: 8 },
  title: { color: Brand.ink, ...Typography.pageTitle },
  description: { color: Brand.muted, ...Typography.body, marginTop: 8, marginBottom: 16 },
  columns: { gap: 16, alignItems: 'stretch' }, columnsWide: { flexDirection: 'row', alignItems: 'flex-start' },
  panel: { backgroundColor: Brand.surface, borderColor: Brand.line, borderWidth: 1, borderRadius: DeskRadius.card, padding: 18, gap: 12, minWidth: 0 },
  listPanel: { width: 320, flexShrink: 0 }, editor: { flex: 1 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cardTitle: { color: Brand.ink, ...Typography.cardHeading }, label: { color: Brand.ink, ...Typography.label },
  body: { color: Brand.ink, ...Typography.body }, caption: { color: Brand.muted, ...Typography.caption },
  reference: { color: Brand.blue, ...Typography.caption },
  notice: { backgroundColor: Brand.goldPale, padding: 14, borderRadius: 10, gap: 10, marginBottom: 14 },
  error: { backgroundColor: DeskStatus.error.surface, padding: 14, borderRadius: 10, marginBottom: 14 }, errorText: { color: Brand.error, ...Typography.body },
  success: { color: Brand.blue, ...Typography.body, marginBottom: 14 },
  listItem: { borderTopWidth: 1, borderTopColor: Brand.line, paddingTop: 14, gap: 8 },
  threadItem: { backgroundColor: Brand.canvas, borderRadius: 10, padding: 12, gap: 7 },
  detailText: { color: Brand.ink, ...Typography.body, paddingVertical: 14 },
  multiline: { minHeight: 140, textAlignVertical: 'top' },
});
