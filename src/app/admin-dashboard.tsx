import { Typography } from '../constants/typography';
import { router, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { AppText as Text } from '../components/app-text';

import { DashboardError, MetricCard as Metric } from '../components/dashboard-ui';
import AdminWorkspaceLayout from '../components/admin-workspace-layout';
import { DeskIcon } from '../components/desk-icon';
import { Brand, DeskControl, DeskRadius } from '../constants/brand';
import { signOut, useSession } from '../services/auth';
import { listPasswordResetRequests } from '../services/password-requests';
import { listKnowledgeManagers, type KnowledgeManagerAccount } from '../services/staff';
import { listStudents, type StudentAccount } from '../services/students';

type Account = StudentAccount | KnowledgeManagerAccount;
type AccountFilter = 'student' | 'knowledge_manager';
type Overview = {
  token: string;
  students: StudentAccount[] | null;
  managers: KnowledgeManagerAccount[] | null;
  pending: number | null;
  error: string;
};

// Renders only safe account fields returned by the protected listing API.
function AccountRow({ account, compact }: { account: Account; compact: boolean }) {
  return (
    <View style={[styles.accountRow, compact && styles.accountRowCompact]}>
      <View style={styles.accountIdentity}>
        <Text style={styles.accountName}>{account.name}</Text>
        <Text style={styles.accountEmail}>{account.email}</Text>
      </View>
      <Text style={styles.accountRole}>{account.role === 'student' ? 'Student' : 'KB Manager'}</Text>
      <View style={[styles.statusBadge, account.active ? styles.activeBadge : styles.inactiveBadge]}>
        <Text style={[styles.statusText, account.active ? styles.activeText : styles.inactiveText]}>
          {account.active ? 'Active' : 'Inactive'}
        </Text>
      </View>
    </View>
  );
}

// Organizes protected Admin account and recovery workflows around real data.
export default function AdminDashboardScreen() {
  const session = useSession();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const token = session?.token;
  const focused = useIsFocused();
  const role = session?.user.role;
  const demo = session?.demo;
  const [overview, setOverview] = useState<Overview | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [filter, setFilter] = useState<AccountFilter>('student');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!focused || !token || demo || role !== 'admin') return;
    const controller = new AbortController();
    const currentToken = token;

    async function loadOverview() {
      const [studentResult, managerResult, requestResult] = await Promise.allSettled([
        listStudents(controller.signal),
        listKnowledgeManagers(controller.signal),
        listPasswordResetRequests(controller.signal),
      ]);
      if (controller.signal.aborted) return;
      const students = studentResult.status === 'fulfilled' ? studentResult.value : null;
      const managers = managerResult.status === 'fulfilled' ? managerResult.value : null;
      const pending = requestResult.status === 'fulfilled' && Number.isInteger(requestResult.value.pendingCount)
        ? requestResult.value.pendingCount : null;
      const errors = [
        students === null ? 'Student accounts could not be loaded.' : '',
        managers === null ? 'KB Manager accounts could not be loaded.' : '',
        pending === null ? 'Password requests could not be loaded.' : '',
      ].filter(Boolean);
      setOverview({ token: currentToken, students, managers, pending, error: errors.join(' ') });
    }

    void loadOverview();
    return () => controller.abort();
  }, [focused, token, role, demo, refreshKey]);

  if (!session || session.demo || session.user.role !== 'admin') return null;

  const current = overview?.token === token ? overview : null;
  const loading = current === null;
  const accounts = filter === 'student' ? current?.students : current?.managers;
  const searchTerm = search.trim().toLocaleLowerCase();
  const matching = accounts?.filter((account) =>
    (account.name + ' ' + account.email).toLocaleLowerCase().includes(searchTerm),
  ) ?? [];
  const visible = matching.slice(0, 6);
  const accountRoute = filter === 'student' ? '/student-management' : '/staff-management';
  const accountLabel = filter === 'student' ? 'Student accounts' : 'KB Manager accounts';
  const handleLogout = () => { signOut(); router.replace('/staff-login'); };

  return (
    <AdminWorkspaceLayout name={session.user.name} onLogout={handleLogout}>
      <View style={styles.content}>
          <Text style={styles.eyebrow}>ADMINISTRATOR WORKSPACE</Text>
          <Text accessibilityRole="header" style={styles.title}>Welcome back, Admin!</Text>
          <Text style={styles.subtitle}>Manage accounts and review password assistance requests.</Text>

          <View style={styles.metrics}>
            <Metric icon="graduation" style={styles.metricCard} label="Student accounts shown" value={current?.students?.length ?? null} loading={loading} description="Up to 100 recent accounts" />
            <Metric icon="shield" style={styles.metricCard} label="KB Manager accounts shown" value={current?.managers?.length ?? null} loading={loading} description="Up to 100 recent accounts" />
            <Metric icon="concern" style={styles.metricCard} label="Pending password requests" value={current?.pending ?? null} loading={loading} description="From the protected request service" />
          </View>
          {current?.error ? <DashboardError message={current.error} onRetry={() => setRefreshKey((value) => value + 1)} /> : null}

          <View style={styles.sectionHeading}>
            <View style={styles.headingCopy}>
              <Text style={styles.sectionTitle}>Account management</Text>
              <Text style={styles.sectionDescription}>Search the current list, then open the full management workspace.</Text>
            </View>
            <Pressable accessibilityRole="button" onPress={() => router.push(accountRoute)} style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
              <DeskIcon name="arrow" color={Brand.sidebar} size={18} />
              <Text style={styles.primaryText}>{filter === 'student' ? 'Manage students' : 'Manage KB managers'}</Text>
            </Pressable>
          </View>

          <View style={styles.accountPanel}>
            <View style={styles.toolbar}>
              <View style={styles.filters}>
                <Pressable accessibilityRole="button" accessibilityState={{ selected: filter === 'student' }} onPress={() => setFilter('student')} style={[styles.filterButton, filter === 'student' && styles.filterSelected]}>
                  <Text style={[styles.filterText, filter === 'student' && styles.filterTextSelected]}>Students</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityState={{ selected: filter === 'knowledge_manager' }} onPress={() => setFilter('knowledge_manager')} style={[styles.filterButton, filter === 'knowledge_manager' && styles.filterSelected]}>
                  <Text style={[styles.filterText, filter === 'knowledge_manager' && styles.filterTextSelected]}>KB Managers</Text>
                </Pressable>
              </View>
              <View style={styles.searchBox}><DeskIcon name="search" size={18} color={Brand.muted} /><TextInput accessibilityLabel={'Search ' + accountLabel + ' by name or email'} autoCapitalize="none" onChangeText={setSearch} placeholder="Search name or email" placeholderTextColor={Brand.muted} style={styles.searchInput} value={search} /></View>
            </View>
            {loading ? (
              <View style={styles.listState}><ActivityIndicator color={Brand.blue} /><Text style={styles.listStateText}>Loading accounts…</Text></View>
            ) : accounts === null || accounts === undefined ? (
              <View style={styles.listState}><Text style={styles.listStateText}>This account list is unavailable. Use Try again above to reload it.</Text></View>
            ) : visible.length === 0 ? (
              <View style={styles.listState}><Text style={styles.listStateText}>{searchTerm ? 'No accounts match this search.' : 'No ' + accountLabel.toLowerCase() + ' are in the current list.'}</Text></View>
            ) : (
              <View>
                {visible.map((account) => <AccountRow key={account.id} account={account} compact={!wide} />)}
                <Text style={styles.listFootnote}>
                  Showing {visible.length} of {matching.length} {searchTerm ? 'matching ' : ''}accounts in the current list.
                  {accounts.length >= 100 ? ' More accounts may exist beyond the API limit.' : ''}
                </Text>
              </View>
            )}
            <Pressable accessibilityRole="button" onPress={() => router.push(accountRoute)} style={({ pressed }) => [styles.viewAll, pressed && styles.pressed]}>
              <Text style={styles.viewAllText}>Open {accountLabel.toLowerCase()}</Text>
              <DeskIcon name="arrow" color={Brand.blue} size={17} />
            </Pressable>
          </View>

          <View style={styles.lowerGrid}>
            <View style={styles.actionPanel}>
              <View style={styles.panelIcon}><DeskIcon name="shield" color={Brand.blue} size={23} /></View>
              <Text style={styles.sectionTitle}>Password assistance</Text>
              <Text style={styles.panelDescription}>Review Student and KB Manager requests. Verify identity before approving a reset.</Text>
              <Pressable accessibilityRole="button" onPress={() => router.push('/password-requests')} style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
                <Text style={styles.secondaryText}>View password requests</Text><DeskIcon name="arrow" color={Brand.navy} size={17} />
              </Pressable>
            </View>
            <View style={styles.actionPanel}>
              <View style={styles.panelIcon}><DeskIcon name="offices" color={Brand.blue} size={23} /></View>
              <Text style={styles.sectionTitle}>University offices</Text>
              <Text style={styles.panelDescription}>Maintain the Office directory and KB Manager assignments.</Text>
              <Pressable accessibilityRole="button" onPress={() => router.push('/office-management')} style={styles.secondaryButton}>
                <Text style={styles.secondaryText}>Manage Offices</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => router.push('/office-assignments')} style={styles.secondaryButton}><Text style={styles.secondaryText}>Office assignments</Text></Pressable>
            </View>
          </View>
      </View>
    </AdminWorkspaceLayout>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%' },
  eyebrow: { color: Brand.blue, ...Typography.caption, fontWeight: '700', letterSpacing: 1.2, borderLeftWidth: 3, borderLeftColor: Brand.accent, paddingLeft: 10 },
  title: { color: Brand.navy, marginTop: 12, ...Typography.pageTitle, fontSize: 32, lineHeight: 42, letterSpacing: -0.5 },
  subtitle: { color: Brand.muted, ...Typography.label, marginTop: 8 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 28 },
  metricCard: { minHeight: 180, backgroundColor: Brand.canvas, borderRadius: DeskRadius.panel, padding: 22 },
  sectionHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginTop: 34, marginBottom: 18 },
  headingCopy: { flexGrow: 1, flexShrink: 1, flexBasis: 220, minWidth: 0 },
  sectionTitle: { color: Brand.navy, ...Typography.sectionHeading },
  sectionDescription: { color: Brand.muted, ...Typography.caption, marginTop: 6 },
  primaryButton: { minHeight: DeskControl.comfortable, maxWidth: '100%', backgroundColor: Brand.accent, borderRadius: DeskRadius.button, paddingHorizontal: 20, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  primaryText: { color: Brand.sidebar, flexShrink: 1, ...Typography.button },
  accountPanel: { backgroundColor: Brand.surface, borderWidth: 1, borderColor: Brand.line, borderRadius: DeskRadius.panel, overflow: 'hidden' },
  toolbar: { padding: 18, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  filterButton: { minHeight: DeskControl.minimum, justifyContent: 'center', backgroundColor: Brand.canvas, borderWidth: 1, borderColor: Brand.line, borderRadius: 10, paddingHorizontal: 16 },
  filterSelected: { backgroundColor: Brand.sidebarActive, borderColor: Brand.sidebarActive },
  filterText: { color: Brand.navy, ...Typography.button },
  filterTextSelected: { color: Brand.surface },
  searchBox: { flexGrow: 1, flexBasis: 240, maxWidth: '100%', minWidth: 0, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: Brand.canvas, borderRadius: DeskRadius.input, paddingHorizontal: 14 },
  searchInput: { flex: 1, minWidth: 0, minHeight: 48, color: Brand.ink, ...Typography.label },
  accountRow: { minHeight: 80, paddingHorizontal: 20, paddingVertical: 16, borderTopWidth: 1, borderTopColor: Brand.line, flexDirection: 'row', alignItems: 'center', gap: 14 },
  accountRowCompact: { flexWrap: 'wrap' },
  accountIdentity: { flex: 1, minWidth: 150 },
  accountName: { color: Brand.ink, ...Typography.label, fontWeight: '600' },
  accountEmail: { color: Brand.muted, ...Typography.caption, marginTop: 5 },
  accountRole: { color: Brand.muted, ...Typography.caption, minWidth: 74 },
  statusBadge: { borderRadius: DeskRadius.pill, paddingHorizontal: 12, paddingVertical: 6 },
  activeBadge: { backgroundColor: '#E8F5ED' },
  inactiveBadge: { backgroundColor: Brand.canvas },
  statusText: { ...Typography.caption, fontWeight: '600' },
  activeText: { color: Brand.success },
  inactiveText: { color: Brand.muted },
  listState: { minHeight: 120, borderTopWidth: 1, borderTopColor: Brand.line, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 10, padding: 20 },
  listStateText: { color: Brand.muted, ...Typography.label, textAlign: 'center' },
  listFootnote: { color: Brand.muted, ...Typography.caption, borderTopWidth: 1, borderTopColor: Brand.line, padding: 18 },
  viewAll: { minHeight: 56, paddingHorizontal: 20, borderTopWidth: 1, borderTopColor: Brand.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  viewAllText: { color: Brand.blue, ...Typography.button },
  lowerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 24 },
  actionPanel: { flexGrow: 1, flexBasis: 280, minWidth: 0, backgroundColor: Brand.canvas, borderWidth: 1, borderColor: Brand.line, borderRadius: DeskRadius.panel, padding: 24 },
  panelIcon: { width: 46, height: 46, borderRadius: 14, backgroundColor: Brand.pale, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  panelDescription: { color: Brand.muted, ...Typography.label, marginTop: 10, flexGrow: 1 },
  secondaryButton: { alignSelf: 'flex-start', maxWidth: '100%', minHeight: DeskControl.minimum, marginTop: 20, borderWidth: 1, borderColor: Brand.inputBorder, borderRadius: DeskRadius.button, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  secondaryText: { color: Brand.navy, flexShrink: 1, ...Typography.button },
  pressed: { opacity: DeskControl.pressedOpacity },
});
