import { Typography } from '../constants/typography';
import { router, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { AppText as Text } from '../components/app-text';

import { DashboardError, DashboardNavItem as NavItem, MetricCard as Metric } from '../components/dashboard-ui';
import { DeskIcon } from '../components/desk-icon';
import { Brand } from '../constants/brand';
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
    <View style={[styles.screen, wide ? styles.wideScreen : styles.narrowScreen]}>
      <View style={[styles.sidebar, !wide && styles.mobileSidebar]}>
        <View style={styles.brandRow}>
          <Image
            accessibilityLabel="University of Science and Technology of Southern Philippines logo"
            source={require('../../assets/images/ustp-logo.jpg')}
            style={styles.brandLogo}
          />
          <View><Text style={styles.brandName}>TRAIL AI DESK</Text><Text style={styles.brandSub}>The AI-powered guide</Text></View>
        </View>
        <ScrollView horizontal={!wide} showsHorizontalScrollIndicator={false} style={wide ? styles.desktopNavScroll : styles.mobileNavScroll} contentContainerStyle={[styles.nav, !wide && styles.mobileNav]}>
          <NavItem style={styles.navItem} selectedStyle={styles.navSelected} icon="panel" label="Dashboard" selected />
          <NavItem style={styles.navItem} selectedStyle={styles.navSelected} icon="profile" label="Student accounts" onPress={() => router.push('/student-management')} />
          <NavItem style={styles.navItem} selectedStyle={styles.navSelected} icon="shield" label="KB Manager accounts" onPress={() => router.push('/staff-management')} />
          <NavItem style={styles.navItem} selectedStyle={styles.navSelected} icon="concern" label="Password requests" onPress={() => router.push('/password-requests')} />
          <NavItem style={styles.navItem} selectedStyle={styles.navSelected} icon="offices" label="University offices" onPress={() => router.push('/office-management')} />
          <NavItem style={styles.navItem} selectedStyle={styles.navSelected} icon="profile" label="Office assignments" onPress={() => router.push('/office-assignments')} />
          <NavItem style={styles.navItem} selectedStyle={styles.navSelected} icon="settings" label="Settings" planned />
        </ScrollView>
        {wide ? (
          <View style={styles.sidebarFooter}>
            <NavItem style={styles.navItem} selectedStyle={styles.navSelected} icon="logout" label="Sign out" onPress={handleLogout} />
            <Text style={styles.sidebarName}>{session.user.name}</Text>
            <Text style={styles.sidebarEmail}>{session.user.email}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.main}>
        <View style={styles.topbar}>
          <View><Text style={styles.topbarEyebrow}>AI ASSISTANT / ADMIN</Text><Text style={styles.topbarTitle}>TRAIL AI Desk</Text></View>
          <View style={styles.topbarRight}>
            {wide ? <Text style={styles.location}>USTP · Cagayan de Oro</Text> : null}
            <View accessibilityLabel={'Signed in as ' + session.user.name} style={styles.avatar}>
              <Text style={styles.avatarText}>{session.user.name.trim().slice(0, 1).toUpperCase() || 'A'}</Text>
            </View>
            {!wide ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Sign out" onPress={handleLogout} style={styles.mobileLogout}>
                <DeskIcon name="logout" color={Brand.navy} size={19} />
              </Pressable>
            ) : null}
          </View>
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.eyebrow}>ADMINISTRATOR WORKSPACE</Text>
          <Text accessibilityRole="header" style={styles.title}>Welcome back, Admin!</Text>
          <Text style={styles.subtitle}>Manage accounts and review password assistance requests.</Text>

          <View style={styles.metrics}>
            <Metric compact label="Student accounts shown" value={current?.students?.length ?? null} loading={loading} description="Up to 100 recent accounts" />
            <Metric compact label="KB Manager accounts shown" value={current?.managers?.length ?? null} loading={loading} description="Up to 100 recent accounts" />
            <Metric compact label="Pending password requests" value={current?.pending ?? null} loading={loading} description="From the protected request service" />
          </View>
          {current?.error ? <DashboardError message={current.error} onRetry={() => setRefreshKey((value) => value + 1)} /> : null}

          <View style={styles.sectionHeading}>
            <View style={styles.headingCopy}>
              <Text style={styles.sectionTitle}>Account management</Text>
              <Text style={styles.sectionDescription}>Search the current list, then open the full management workspace.</Text>
            </View>
            <Pressable accessibilityRole="button" onPress={() => router.push(accountRoute)} style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
              <DeskIcon name="arrow" color={Brand.surface} size={16} />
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
              <TextInput accessibilityLabel={'Search ' + accountLabel + ' by name or email'} autoCapitalize="none" onChangeText={setSearch} placeholder="Search name or email" placeholderTextColor={Brand.muted} style={styles.searchInput} value={search} />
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
              <Text style={styles.sectionTitle}>Password assistance</Text>
              <Text style={styles.panelDescription}>Review Student and KB Manager requests. Verify identity before approving a reset.</Text>
              <Pressable accessibilityRole="button" onPress={() => router.push('/password-requests')} style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
                <Text style={styles.secondaryText}>View password requests</Text><DeskIcon name="arrow" color={Brand.navy} size={17} />
              </Pressable>
            </View>
            <View style={styles.actionPanel}>
              <Text style={styles.sectionTitle}>University offices</Text>
              <Text style={styles.panelDescription}>Maintain the Office directory and KB Manager assignments.</Text>
              <Pressable accessibilityRole="button" onPress={() => router.push('/office-management')} style={styles.secondaryButton}>
                <Text style={styles.secondaryText}>Manage Offices</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => router.push('/office-assignments')} style={styles.secondaryButton}><Text style={styles.secondaryText}>Office assignments</Text></Pressable>
            </View>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Brand.canvas },
  wideScreen: { flexDirection: 'row' },
  narrowScreen: { flexDirection: 'column' },
  sidebar: { width: 244, backgroundColor: '#151E3D', paddingTop: 24, paddingBottom: 18 },
  mobileSidebar: { width: '100%', paddingTop: 12, paddingBottom: 4 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 22, paddingBottom: 22 },
  brandLogo: { width: 36, height: 40, borderRadius: 5 },
  brandName: { color: Brand.surface, fontSize: 13, fontWeight: '900', letterSpacing: 0.5 },
  brandSub: { color: Brand.onNavy, fontSize: Typography.caption.fontSize, marginTop: 3 },
  nav: { flexGrow: 1, paddingHorizontal: 10, gap: 5 },
  desktopNavScroll: { flex: 1 },
  mobileNavScroll: { flexGrow: 0 },
  mobileNav: { flexGrow: 0, flexDirection: 'row', paddingHorizontal: 12, paddingBottom: 8 },
  navItem: { minHeight: 48, borderRadius: 9, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 11 },
  navSelected: { backgroundColor: '#23336B' },
  sidebarFooter: { borderTopWidth: 1, borderTopColor: '#394363', marginHorizontal: 12, paddingTop: 12 },
  sidebarName: { color: Brand.surface, fontSize: 12, fontWeight: '800', marginTop: 12, marginHorizontal: 12 },
  sidebarEmail: { color: Brand.onNavy, fontSize: Typography.caption.fontSize, marginTop: 3, marginHorizontal: 12 },
  main: { flex: 1, minWidth: 0 },
  topbar: { minHeight: 66, paddingHorizontal: 24, paddingVertical: 8, backgroundColor: Brand.surface, borderBottomWidth: 1, borderBottomColor: Brand.line, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  topbarEyebrow: { color: Brand.muted, ...Typography.caption, letterSpacing: 0.6 },
  topbarTitle: { color: Brand.navy, fontSize: 13, fontWeight: '800', marginTop: 2 },
  topbarRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  location: { color: Brand.muted, fontSize: Typography.caption.fontSize, fontWeight: '700' },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: Brand.gold, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: Brand.navy, fontSize: 15, fontWeight: '900' },
  mobileLogout: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  content: { width: '100%', maxWidth: 1240, alignSelf: 'center', padding: 24, paddingBottom: 56 },
  eyebrow: { color: Brand.blue, fontSize: Typography.caption.fontSize, fontWeight: '900', letterSpacing: 1.2 },
  title: { color: Brand.navy, marginTop: 6, ...Typography.pageTitle },
  subtitle: { color: Brand.muted, fontSize: 13, lineHeight: 20, marginTop: 5 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 24 },
  sectionHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, marginTop: 30, marginBottom: 14 },
  headingCopy: { flexGrow: 1, flexShrink: 1, flexBasis: 220, minWidth: 0 },
  sectionTitle: { color: Brand.navy, ...Typography.sectionHeading },
  sectionDescription: { color: Brand.muted, fontSize: 12, lineHeight: 18, marginTop: 4 },
  primaryButton: { minHeight: 44, maxWidth: '100%', backgroundColor: Brand.navy, borderRadius: 9, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  primaryText: { color: Brand.surface, flexShrink: 1, ...Typography.button },
  accountPanel: { backgroundColor: Brand.surface, borderWidth: 1, borderColor: Brand.line, borderRadius: 12, overflow: 'hidden' },
  toolbar: { padding: 14, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  filterButton: { minHeight: 44, justifyContent: 'center', borderWidth: 1, borderColor: Brand.line, borderRadius: 8, paddingHorizontal: 14 },
  filterSelected: { backgroundColor: Brand.navy, borderColor: Brand.navy },
  filterText: { color: Brand.navy, fontSize: 12, fontWeight: '800' },
  filterTextSelected: { color: Brand.surface },
  searchInput: { flexGrow: 1, minWidth: 180, maxWidth: 300, minHeight: 44, backgroundColor: Brand.canvas, borderWidth: 1, borderColor: Brand.inputBorder, borderRadius: 8, paddingHorizontal: 12, color: Brand.ink, fontSize: 12 },
  accountRow: { minHeight: 67, paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: 1, borderTopColor: Brand.line, flexDirection: 'row', alignItems: 'center', gap: 12 },
  accountRowCompact: { flexWrap: 'wrap' },
  accountIdentity: { flex: 1, minWidth: 150 },
  accountName: { color: Brand.ink, fontSize: 13, fontWeight: '800' },
  accountEmail: { color: Brand.muted, fontSize: Typography.caption.fontSize, marginTop: 4 },
  accountRole: { color: Brand.muted, fontSize: Typography.caption.fontSize, fontWeight: '700', minWidth: 74 },
  statusBadge: { borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5 },
  activeBadge: { backgroundColor: '#E8F5ED' },
  inactiveBadge: { backgroundColor: '#F1F4F6' },
  statusText: { fontSize: Typography.caption.fontSize, fontWeight: '800' },
  activeText: { color: Brand.success },
  inactiveText: { color: Brand.muted },
  listState: { minHeight: 100, borderTopWidth: 1, borderTopColor: Brand.line, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 10, padding: 16 },
  listStateText: { color: Brand.muted, fontSize: 12, textAlign: 'center' },
  listFootnote: { color: Brand.muted, fontSize: Typography.caption.fontSize, lineHeight: Typography.caption.lineHeight, borderTopWidth: 1, borderTopColor: Brand.line, padding: 14 },
  viewAll: { minHeight: 46, paddingHorizontal: 16, borderTopWidth: 1, borderTopColor: Brand.line, flexDirection: 'row', alignItems: 'center', gap: 8 },
  viewAllText: { color: Brand.blue, fontSize: 12, fontWeight: '800' },
  lowerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 22 },
  actionPanel: { flexGrow: 1, flexBasis: 280, minWidth: 0, backgroundColor: Brand.surface, borderWidth: 1, borderColor: Brand.line, borderRadius: 12, padding: 20 },
  panelDescription: { color: Brand.muted, fontSize: 12, lineHeight: 19, marginTop: 9, flexGrow: 1 },
  secondaryButton: { alignSelf: 'flex-start', minHeight: 44, marginTop: 18, borderWidth: 1, borderColor: Brand.navy, borderRadius: 8, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 8 },
  secondaryText: { color: Brand.navy, fontSize: 12, fontWeight: '800' },
  pressed: { opacity: 0.75 },
});
