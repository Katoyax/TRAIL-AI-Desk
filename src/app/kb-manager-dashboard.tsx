import { router, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { AppText as Text } from '../components/app-text';
import { DashboardError, DashboardNavItem as NavItem, MetricCard as Metric } from '../components/dashboard-ui';
import { DeskIcon } from '../components/desk-icon';
import { Brand } from '../constants/brand';
import { Typography } from '../constants/typography';
import { signOut, useSession } from '../services/auth';
import { listKnowledgeManagerSources, type ManagerKnowledgeSource } from '../services/knowledge';
import { getAssignedOffice } from '../services/assignments';

type SourceState = { token: string; items: ManagerKnowledgeSource[] | null; error: string };
type SourceFilter = 'all' | 'draft' | 'pending_review' | 'approved';

// Maps only existing backend statuses to readable labels.
function sourceStatus(source: ManagerKnowledgeSource) {
  if (source.draftStatus === 'draft') return 'Draft';
  if (source.draftStatus === 'pending_review') return 'Pending review';
  if (source.isActive && source.verificationStatus === 'verified') return 'Approved';
  return source.verificationStatus.replaceAll('_', ' ') || 'Unspecified';
}

// Shows safe source metadata in the preview list.
function SourceRow({ source, compact }: { source: ManagerKnowledgeSource; compact: boolean }) {
  const status = sourceStatus(source);
  return <View style={[styles.sourceRow, compact && styles.sourceRowCompact]}>
    <View style={styles.sourceIdentity}>
      <Text style={styles.sourceTitle}>{source.title || 'Untitled source'}</Text>
      {compact ? <Text style={styles.sourceOffice}>{source.issuingOffice || 'Office not recorded'}</Text> : null}
    </View>
    {!compact ? <Text style={styles.sourceOffice}>{source.issuingOffice || 'Office not recorded'}</Text> : null}
    <Text style={[styles.statusText, status === 'Approved' ? styles.approvedText : status === 'Pending review' ? styles.pendingText : null]}>{status}</Text>
  </View>;
}

// Organizes protected Manager knowledge work around real source data.
export default function KnowledgeManagerDashboardScreen() {
  const session = useSession();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const focused = useIsFocused();
  const token = session?.token;
  const role = session?.user.role;
  const isDemo = session?.demo;
  const mustChangePassword = session?.user.mustChangePassword;
  const [sourceState, setSourceState] = useState<SourceState | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<SourceFilter>('all');
  const [assignedOffice, setAssignedOffice] = useState<{ token: string; label: string; active: boolean } | null>(null);
  useEffect(() => {
    if (!focused || !token || isDemo || role !== 'knowledge_manager' || mustChangePassword) return;
    const controller = new AbortController();
    void getAssignedOffice(controller.signal).then((office) => {
      if (!controller.signal.aborted) setAssignedOffice({ token, label: office?.name || 'No Active Office Assignment. Ask the Admin to assign an active Office.', active: Boolean(office) });
    }).catch(() => { if (!controller.signal.aborted) setAssignedOffice({ token, label: 'Assigned Office unavailable. Refresh to retry.', active: false }); });
    return () => controller.abort();
  }, [focused, token, isDemo, role, mustChangePassword, refreshKey]);

  useEffect(() => {
    if (!focused || !token || isDemo || role !== 'knowledge_manager' || mustChangePassword) return;
    const controller = new AbortController();
    const currentToken = token;
    void listKnowledgeManagerSources(controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setSourceState({ token: currentToken, items, error: '' });
      })
      .catch(() => {
        if (!controller.signal.aborted) setSourceState({ token: currentToken, items: null, error: 'Knowledge sources could not be loaded.' });
      });
    return () => controller.abort();
  }, [focused, token, role, isDemo, mustChangePassword, refreshKey]);

  if (!session || session.demo || session.user.role !== 'knowledge_manager' || session.user.mustChangePassword) return null;

  const current = sourceState?.token === token ? sourceState : null;
  const loading = current === null;
  const items = current?.items ?? [];
  const drafts = items.filter((item) => item.draftStatus === 'draft').length;
  const pending = items.filter((item) => item.draftStatus === 'pending_review').length;
  const approved = items.filter((item) => item.isActive && item.verificationStatus === 'verified').length;
  const term = search.trim().toLocaleLowerCase();
  const matching = items.filter((item) =>
    (filter === 'all' || (filter === 'approved' ? sourceStatus(item) === 'Approved' : item.draftStatus === filter)) &&
    (item.title + ' ' + item.issuingOffice + ' ' + item.category).toLocaleLowerCase().includes(term),
  );
  const visible = matching.slice(0, 6);
  const handleLogout = () => { signOut(); router.replace('/staff-login'); };
  const openWorkspace = () => router.push('/knowledge-source-management');
  const canCreate = assignedOffice?.token === token && assignedOffice?.active === true && Boolean(current?.items) && !current?.error;

  return <View style={[styles.screen, wide ? styles.wideScreen : styles.narrowScreen]}>
    <View style={[styles.sidebar, !wide && styles.mobileSidebar]}>
      <View style={styles.brandRow}>
        <Image accessibilityLabel="University of Science and Technology of Southern Philippines logo" source={require('../../assets/images/ustp-logo.jpg')} style={styles.brandLogo} />
        <View style={styles.brandCopy}><Text style={styles.brandName}>TRAIL AI DESK</Text><Text style={styles.brandSub}>The AI-powered guide</Text></View>
      </View>
      <ScrollView horizontal={!wide} showsHorizontalScrollIndicator={false} style={wide ? styles.desktopNavScroll : styles.mobileNavScroll} contentContainerStyle={[styles.nav, !wide && styles.mobileNav]}>
        <NavItem style={styles.navItem} selectedStyle={styles.navSelected} icon="panel" label="Dashboard" selected />
        <NavItem style={styles.navItem} selectedStyle={styles.navSelected} icon="book" label="Knowledge sources" onPress={openWorkspace} />
        
        <NavItem style={styles.navItem} selectedStyle={styles.navSelected} icon="shield" label="Independent review" planned />
        <NavItem style={styles.navItem} selectedStyle={styles.navSelected} icon="concern" label="Student concerns" planned />
        <NavItem style={styles.navItem} selectedStyle={styles.navSelected} icon="settings" label="Settings" planned />
      </ScrollView>
      {wide ? <View style={styles.sidebarFooter}>
        <NavItem style={styles.navItem} selectedStyle={styles.navSelected} icon="logout" label="Sign out" onPress={handleLogout} />
        <Text style={styles.sidebarName}>{session.user.name}</Text>
        <Text style={styles.sidebarEmail}>{session.user.email}</Text>
      </View> : null}
    </View>
    <View style={styles.main}>
      <View style={styles.topbar}>
        <View><Text style={styles.topbarEyebrow}>KNOWLEDGE BASE / MANAGER</Text><Text style={styles.topbarTitle}>TRAIL AI Desk</Text></View>
        <View style={styles.topbarRight}>
          {wide ? <Text style={styles.location}>USTP · Cagayan de Oro</Text> : null}
          <View accessibilityLabel={'Signed in as ' + session.user.name} style={styles.avatar}>
            <Text style={styles.avatarText}>{session.user.name.trim().slice(0, 1).toUpperCase() || 'K'}</Text>
          </View>
          {!wide ? <Pressable accessibilityRole="button" accessibilityLabel="Sign out" onPress={handleLogout} style={styles.mobileLogout}><DeskIcon name="logout" color={Brand.navy} size={19} /></Pressable> : null}
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={styles.title}>Welcome back, {session.user.name.split(' ')[0] || 'Manager'}!</Text>
        <Text style={styles.subtitle}>Prepare institutional sources and submit drafts for independent review.</Text>
        <Text style={styles.subtitle}>Assigned Office: {assignedOffice && assignedOffice.token === token ? assignedOffice.label : 'Loading…'}</Text>
        <View style={styles.metrics}>
          <Metric compact label="Total sources shown" value={current?.items?.length ?? null} loading={loading} description="Up to 100 returned sources" />
          <Metric compact label="Draft sources" value={current?.items ? drafts : null} loading={loading} description="Editable drafts" />
          <Metric compact label="Pending review" value={current?.items ? pending : null} loading={loading} description="Submitted, not published" />
          <Metric compact label="Approved sources" value={current?.items ? approved : null} loading={loading} description="Active verified sources" />
        </View>
        {current?.error ? <DashboardError message={current.error} onRetry={() => setRefreshKey((value) => value + 1)} /> : null}
        <View style={styles.sectionHeading}>
          <View style={styles.headingCopy}><Text style={styles.sectionTitle}>Knowledge sources</Text><Text style={styles.sectionDescription}>Search this source preview, then open the workspace to manage drafts and versions.</Text></View>
          <Pressable accessibilityRole="button" accessibilityState={{ disabled: !canCreate }} disabled={!canCreate} onPress={openWorkspace} style={({ pressed }) => [styles.primaryButton, !canCreate && styles.navPlanned, pressed && styles.pressed]}>
            <DeskIcon name="plus" color={Brand.surface} size={16} /><Text style={styles.primaryText}>Open draft workspace</Text>
          </Pressable>
        </View>
        <View style={styles.sourcePanel}>
          <View style={styles.toolbar}>
            <TextInput accessibilityLabel="Search source titles, offices, or categories" autoCapitalize="none" onChangeText={setSearch} placeholder="Search title, office, or category" placeholderTextColor={Brand.muted} style={styles.searchInput} value={search} />
            <View style={styles.filters}>
              {([['all', 'All'], ['draft', 'Draft'], ['pending_review', 'Pending'], ['approved', 'Approved']] as const).map(([value, label]) =>
                <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: filter === value }} onPress={() => setFilter(value)} style={[styles.filterButton, filter === value && styles.filterSelected]}>
                  <Text style={[styles.filterText, filter === value && styles.filterTextSelected]}>{label}</Text>
                </Pressable>,
              )}
            </View>
          </View>
          {loading ? <View style={styles.listState}><ActivityIndicator color={Brand.blue} /><Text style={styles.listStateText}>Loading sources…</Text></View> : current?.items === null ? (
            <View style={styles.listState}><Text style={styles.listStateText}>Sources are unavailable. Use Try again above to reload them.</Text></View>
          ) : visible.length === 0 ? (
            <View style={styles.listState}><Text style={styles.listStateText}>{term || filter !== 'all' ? 'No sources match this search or status.' : 'No knowledge sources are stored yet. Create a private draft to get started.'}</Text></View>
          ) : <View>
            {!wide ? null : <View style={styles.tableHeader}><Text style={styles.sourceIdentity}>Source title</Text><Text style={styles.sourceOffice}>Issuing office</Text><Text style={styles.statusText}>Status</Text></View>}
            {visible.map((item) => <SourceRow key={item.id} source={item} compact={!wide} />)}
            <Text style={styles.listFootnote}>Showing {visible.length} of {matching.length} matching sources in the current list.{items.length >= 100 ? ' More sources may exist beyond the API limit.' : ''}</Text>
          </View>}
          <Pressable accessibilityRole="button" onPress={openWorkspace} style={({ pressed }) => [styles.viewAll, pressed && styles.pressed]}><Text style={styles.viewAllText}>Open source management</Text><DeskIcon name="arrow" color={Brand.blue} size={17} /></Pressable>
        </View>
        <View style={styles.lowerGrid}>
          <View style={styles.actionPanel}>
            <Text style={styles.sectionTitle}>Manage knowledge</Text>
            <Text style={styles.panelDescription}>View sources, edit eligible drafts, inspect versions, and submit a draft for review in the protected workspace.</Text>
            <Pressable accessibilityRole="button" onPress={openWorkspace} style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}><Text style={styles.secondaryText}>Manage knowledge sources</Text><DeskIcon name="arrow" color={Brand.navy} size={17} /></Pressable>
          </View>
          <View style={styles.actionPanel}>
            <Text style={styles.sectionTitle}>Planned governance</Text>
            <Text style={styles.panelDescription}>Independent review, approval, publication, and office-specific concerns remain unavailable. Assignment does not grant Office administration.</Text>
            <View style={styles.plannedBadge}><Text style={styles.plannedBadgeText}>PLANNED · UNAVAILABLE</Text></View>
          </View>
        </View>
      </ScrollView>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Brand.canvas }, wideScreen: { flexDirection: 'row' }, narrowScreen: { flexDirection: 'column' },
  sidebar: { width: 232, backgroundColor: '#171D43', paddingTop: 16 }, mobileSidebar: { width: '100%', paddingTop: 8 },
  brandRow: { minHeight: 60, paddingHorizontal: 17, flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandLogo: { width: 34, height: 34, borderRadius: 5 }, brandCopy: { flexShrink: 1 },
  brandName: { color: Brand.surface, fontSize: 14, fontWeight: '700' }, brandSub: { color: Brand.onNavy, ...Typography.caption },
  desktopNavScroll: { flex: 1 }, mobileNavScroll: { flexGrow: 0 },
  nav: { paddingTop: 18, paddingBottom: 16 }, mobileNav: { paddingTop: 4, paddingBottom: 8, paddingHorizontal: 8, alignItems: 'center' },
  navItem: { minHeight: 48, paddingHorizontal: 17, flexDirection: 'row', alignItems: 'center', gap: 12 },
  navSelected: { backgroundColor: '#24336B', borderLeftWidth: 3, borderLeftColor: Brand.gold }, navPlanned: { opacity: 0.58 },
  sidebarFooter: { borderTopWidth: 1, borderTopColor: '#586580', paddingTop: 8, paddingBottom: 20 },
  sidebarName: { color: Brand.surface, marginTop: 14, marginHorizontal: 18, ...Typography.label },
  sidebarEmail: { color: Brand.onNavy, marginHorizontal: 18, ...Typography.caption },
  main: { flex: 1, minWidth: 0 },
  topbar: { minHeight: 64, backgroundColor: Brand.surface, borderBottomWidth: 1, borderBottomColor: Brand.line, paddingHorizontal: 24, paddingVertical: 11, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  topbarEyebrow: { color: Brand.muted, ...Typography.caption }, topbarTitle: { color: Brand.navy, ...Typography.label },
  topbarRight: { flexDirection: 'row', alignItems: 'center', gap: 12 }, location: { color: Brand.muted, ...Typography.caption },
  avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: Brand.gold, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: Brand.navy, fontWeight: '700' }, mobileLogout: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  content: { width: '100%', maxWidth: 1240, alignSelf: 'center', paddingHorizontal: 24, paddingVertical: 28, paddingBottom: 60 },
  title: { color: Brand.navy, ...Typography.pageTitle }, subtitle: { color: Brand.muted, marginTop: 5, ...Typography.body },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 24 },
  sectionHeading: { marginTop: 30, marginBottom: 12, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  headingCopy: { flexGrow: 1, flexShrink: 1, flexBasis: 220, minWidth: 0 }, sectionTitle: { color: Brand.navy, ...Typography.sectionHeading },
  sectionDescription: { color: Brand.muted, marginTop: 3, ...Typography.caption },
  primaryButton: { minHeight: 44, maxWidth: '100%', paddingHorizontal: 15, paddingVertical: 10, borderRadius: 8, backgroundColor: Brand.navy, flexDirection: 'row', alignItems: 'center', gap: 8 },
  primaryText: { color: Brand.surface, flexShrink: 1, ...Typography.button },
  sourcePanel: { backgroundColor: Brand.surface, borderWidth: 1, borderColor: Brand.line, borderRadius: 12, overflow: 'hidden' },
  toolbar: { padding: 14, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  searchInput: { flexGrow: 1, flexBasis: 260, minWidth: 0, minHeight: 44, borderWidth: 1, borderColor: Brand.inputBorder, borderRadius: 8, paddingHorizontal: 12, color: Brand.ink, fontSize: 14, fontFamily: Typography.family },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  filterButton: { minHeight: 44, paddingHorizontal: 10, justifyContent: 'center', borderRadius: 7, borderWidth: 1, borderColor: Brand.line },
  filterSelected: { backgroundColor: Brand.pale, borderColor: Brand.blue }, filterText: { color: Brand.muted, ...Typography.label },
  filterTextSelected: { color: Brand.blue, fontWeight: '700' },
  tableHeader: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: Brand.pale },
  sourceRow: { minHeight: 64, paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: 1, borderTopColor: Brand.line, flexDirection: 'row', alignItems: 'center', gap: 12 },
  sourceRowCompact: { flexWrap: 'wrap' }, sourceIdentity: { flex: 2, minWidth: 160 },
  sourceTitle: { color: Brand.ink, ...Typography.label }, sourceOffice: { flex: 1, minWidth: 120, color: Brand.muted, ...Typography.caption },
  statusText: { flex: 1, minWidth: 100, color: Brand.blue, textTransform: 'capitalize', ...Typography.label },
  approvedText: { color: Brand.success }, pendingText: { color: Brand.warning },
  listState: { minHeight: 100, padding: 18, justifyContent: 'center', alignItems: 'center', gap: 8 },
  listStateText: { color: Brand.muted, textAlign: 'center', ...Typography.body },
  listFootnote: { color: Brand.muted, padding: 14, ...Typography.caption },
  viewAll: { minHeight: 48, borderTopWidth: 1, borderTopColor: Brand.line, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  viewAllText: { color: Brand.blue, ...Typography.button },
  lowerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 24 },
  actionPanel: { flexGrow: 1, flexBasis: 310, minWidth: 0, backgroundColor: Brand.surface, borderWidth: 1, borderColor: Brand.line, borderRadius: 12, padding: 18 },
  panelDescription: { color: Brand.muted, marginTop: 8, ...Typography.body },
  secondaryButton: { minHeight: 44, alignSelf: 'flex-start', marginTop: 18, paddingHorizontal: 12, borderWidth: 1, borderColor: Brand.navy, borderRadius: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
  secondaryText: { color: Brand.navy, ...Typography.button },
  plannedBadge: { alignSelf: 'flex-start', marginTop: 18, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 6, backgroundColor: Brand.pale },
  plannedBadgeText: { color: Brand.muted, ...Typography.caption }, pressed: { opacity: 0.72 },
});
