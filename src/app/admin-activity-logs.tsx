import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import ActivityRecord from '../components/admin-activity-record';
import AdminWorkspaceLayout from '../components/admin-workspace-layout';
import { AppText as Text } from '../components/app-text';
import { ActionButton, FormField } from '../components/ui-controls';
import { Brand, DeskRadius } from '../constants/brand';
import { Typography } from '../constants/typography';
import { getSession, useSession } from '../services/auth';
import { listAdminActivities, type ActivityFilters, type ActivityPage } from '../services/activity-logs';

const emptyFilters = { category: '', outcome: '', actorId: '', from: '', to: '' };

// Keeps filtered audit results isolated to the current Admin session and cancels stale page requests.
export default function AdminActivityLogsScreen() {
  const session = useSession();
  const token = session?.token;
  const [draft, setDraft] = useState(emptyFilters);
  const [filters, setFilters] = useState<ActivityFilters>(emptyFilters);
  const [refresh, setRefresh] = useState(0);
  const [page, setPage] = useState<(ActivityPage & { token: string; generation: number; filters: ActivityFilters; refresh: number }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);
  const generation = useRef(0);
  const activeRequest = useRef<AbortController | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    const requestGeneration = ++generation.current;
    const controller = new AbortController();
    activeRequest.current = controller;
    busy.current = false;
    // Begin state updates with the asynchronous read; stale filters are hidden during render below.
    void Promise.resolve().then(async () => {
      if (controller.signal.aborted) return;
      setPage(null); setError(''); setLoading(true); setLoadingMore(false);
      if (!token || session?.demo || session?.user.role !== 'admin') return;
      try {
        const result = await listAdminActivities(filters, undefined, controller.signal);
        if (!controller.signal.aborted && getSession()?.token === token) setPage({ ...result, token, generation: requestGeneration, filters, refresh });
      } catch (cause) {
        if (!controller.signal.aborted && getSession()?.token === token) setError(cause instanceof Error ? cause.message : 'Activity logs could not be loaded.');
      } finally { if (!controller.signal.aborted) setLoading(false); }
    });
    return () => controller.abort();
  }, [token, session?.demo, session?.user.role, filters, refresh]);

  if (!session || session.demo || session.user.role !== 'admin') return null;
  const current = page && page.token === token && page.filters === filters && page.refresh === refresh ? page : null;
  // Appends one cursor page only while the session, filter generation, and component remain current.
  const loadMore = async () => {
    const controller = activeRequest.current;
    if (!current?.nextCursor || busy.current || !controller || controller.signal.aborted) return;
    busy.current = true; setLoadingMore(true); setError('');
    const requestGeneration = generation.current;
    try {
      const result = await listAdminActivities(filters, current.nextCursor, controller.signal);
      if (!controller.signal.aborted && generation.current === requestGeneration && getSession()?.token === token) {
        setPage((previous) => previous?.generation === requestGeneration ? { ...previous, nextCursor: result.nextCursor, items: [...previous.items, ...result.items.filter((item) => !previous.items.some((saved) => saved.id === item.id))] } : previous);
      }
    } catch (cause) {
      if (!controller.signal.aborted && getSession()?.token === token) setError(cause instanceof Error ? cause.message : 'More activity could not be loaded.');
    } finally { if (!controller.signal.aborted) { busy.current = false; setLoadingMore(false); } }
  };
  return <AdminWorkspaceLayout activeRoute="/admin-activity-logs">
    <Text style={styles.eyebrow}>ADMINISTRATION</Text>
    <Text accessibilityRole="header" style={styles.title}>Activity Logs</Text>
    <Text style={styles.intro}>Review account, password assistance, university office and assignment actions. All dates and times use Asia/Manila.</Text>
    <View style={styles.panel}>
      <Text style={styles.recordTitle}>Filter activity</Text>
      <View style={styles.row}>{[['', 'All categories'], ['accounts', 'Accounts'], ['passwords', 'Passwords'], ['offices', 'Offices'], ['assignments', 'Assignments']].map(([value, label]) => <ActionButton key={value} label={label} variant={draft.category === value ? 'primary' : 'secondary'} onPress={() => setDraft((previous) => ({ ...previous, category: value }))} />)}</View>
      <View style={styles.row}>{[['', 'All results'], ['success', 'Completed'], ['rejected', 'Request rejected'], ['unconfirmed', 'Unconfirmed']].map(([value, label]) => <ActionButton key={value} label={label} variant={draft.outcome === value ? 'primary' : 'secondary'} onPress={() => setDraft((previous) => ({ ...previous, outcome: value }))} />)}</View>
      <View style={styles.row}>
        <View style={styles.field}><FormField label="From date (YYYY-MM-DD)" value={draft.from} onChangeText={(from) => setDraft((previous) => ({ ...previous, from }))} /></View>
        <View style={styles.field}><FormField label="To date (YYYY-MM-DD)" value={draft.to} onChangeText={(to) => setDraft((previous) => ({ ...previous, to }))} /></View>
        <View style={styles.field}><FormField label="Admin reference (optional)" value={draft.actorId} onChangeText={(actorId) => setDraft((previous) => ({ ...previous, actorId }))} /></View>
      </View>
      <View style={styles.row}>
        <ActionButton label="Apply filters" onPress={() => setFilters({ ...draft })} />
        <ActionButton label="Clear filters" variant="secondary" onPress={() => { setDraft(emptyFilters); setFilters({ ...emptyFilters }); }} />
        <ActionButton label="Refresh activity" variant="secondary" onPress={() => setRefresh((value) => value + 1)} />
      </View>
    </View>
    <Text style={styles.note}>Completed means the service returned success; repeated status or assignment requests may leave the existing state unchanged. A rejected request returned a client error and may need inspection. Unconfirmed records require checking the affected record. Earlier actions are not backfilled.</Text>
    {loading && <ActivityIndicator color={Brand.blue} accessibilityLabel="Loading activity logs" />}
    {error ? <View style={styles.panel}><Text accessibilityRole="alert" style={styles.error}>{error}</Text><ActionButton label="Try again" variant="secondary" onPress={() => current?.nextCursor ? void loadMore() : setRefresh((value) => value + 1)} /></View> : null}
    {!loading && !error && current?.items.length === 0 && <View style={styles.panel}><Text style={styles.recordTitle}>No activity matches these filters</Text><Text style={styles.muted}>New administrative actions will appear here after logging is enabled. Try clearing the filters.</Text></View>}
    {current?.items.map((item) => <ActivityRecord key={item.id} item={item} />)}
    {current?.nextCursor && <ActionButton label="Load more activity" variant="secondary" disabled={loadingMore} loading={loadingMore} onPress={() => void loadMore()} />}
  </AdminWorkspaceLayout>;
}

const styles = StyleSheet.create({
  eyebrow: { ...Typography.caption, color: Brand.blue, fontWeight: '800', letterSpacing: 1 },
  title: { ...Typography.pageTitle, color: Brand.sidebar, fontWeight: '800', marginTop: 8 },
  intro: { ...Typography.body, color: Brand.muted, marginTop: 8, marginBottom: 24 },
  panel: { borderWidth: 1, borderColor: Brand.line, borderRadius: DeskRadius.panel, padding: 20, backgroundColor: Brand.surface, gap: 16, marginBottom: 16 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  field: { flex: 1, minWidth: 200 },
  recordTitle: { ...Typography.cardHeading, color: Brand.navy, fontWeight: '700' },
  muted: { ...Typography.label, color: Brand.muted },
  note: { ...Typography.caption, color: Brand.muted, marginBottom: 20 },
  error: { ...Typography.body, color: Brand.error },
});
