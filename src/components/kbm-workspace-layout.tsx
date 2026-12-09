import { router, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText as Text } from './app-text';
import { DeskIcon, type DeskIconName } from './desk-icon';
import { Brand, DeskControl } from '../constants/brand';
import { Typography } from '../constants/typography';
import { signOut, useSession } from '../services/auth';

export type KbmSection = 'dashboard' | 'knowledge' | 'university' | 'announcements' | 'concerns' | 'profile';
const destinations: { section: KbmSection; label: string; icon: DeskIconName; route: Href }[] = [
  { section: 'dashboard', label: 'Dashboard', icon: 'panel', route: '/kb-manager-dashboard' },
  { section: 'knowledge', label: 'Knowledge Base', icon: 'book', route: '/knowledge-source-management' },
  { section: 'university', label: 'University Information', icon: 'university', route: '/kb-university-information' },
  { section: 'announcements', label: 'Announcements', icon: 'announcement', route: '/kb-announcements' },
  { section: 'concerns', label: 'Student Concerns', icon: 'concern', route: '/kb-concerns' },
  { section: 'profile', label: 'My Profile', icon: 'profile', route: { pathname: '/kb-manager-dashboard', params: { panel: 'profile' } } },
];
type KbmLayoutProps = {
  children: ReactNode;
  section: KbmSection;
  scroll?: boolean;
  onNavigate?: (route: Href) => void;
  onLogout?: () => void;
};

// Keeps every KBM page in the same Student/Admin-style navigation frame.
export default function KbmWorkspaceLayout({ children, section, scroll = true, onNavigate, onLogout }: KbmLayoutProps) {
  const session = useSession();
  const compact = useWindowDimensions().width < 900;
  const [drawer, setDrawer] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const rail = collapsed && !compact;
  const name = session?.user.name?.trim() || 'Knowledge-Base Manager';
  const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  const active = destinations.find((item) => item.section === section);

  // Editors resolve unsaved changes before navigation replaces their route.
  const navigate = (item: typeof destinations[number]) => {
    setDrawer(false);
    if (section === item.section) return;
    if (onNavigate) onNavigate(item.route);
    else router.replace(item.route);
  };

  // Uses the same selected-row treatment as the Student and Admin menus.
  const menuItem = (item: typeof destinations[number]) => <Pressable
    key={item.section} accessibilityRole="button" accessibilityLabel={item.label}
    accessibilityState={{ selected: section === item.section }} onPress={() => navigate(item)}
    style={({ pressed }) => [styles.navItem, section === item.section && styles.navActive, rail && styles.navItemRail, pressed && styles.pressed]}>
    <DeskIcon name={item.icon} color={section === item.section ? Brand.accentLight : Brand.onNavy} size={20} />
    {!rail && <Text style={[styles.navText, section === item.section && styles.navTextActive]}>{item.label}</Text>}
  </Pressable>;

  // Unfinished menu items remain visible without implying a working service.
  const planned = (label: string, icon: DeskIconName) => <Pressable
    key={label} disabled accessibilityRole="button" accessibilityLabel={`${label} — Planned`}
    accessibilityHint="Planned feature, currently unavailable" accessibilityState={{ disabled: true }}
    style={[styles.navItem, rail && styles.navItemRail, styles.disabled]}>
    <DeskIcon name={icon} color={Brand.onNavy} size={20} />
    {!rail && <><Text style={styles.navText}>{label}</Text><Text style={styles.planned}>PLANNED</Text></>}
  </Pressable>;

  // Allows an editor to preserve its draft before explicitly signing out.
  const handleLogout = () => {
    setDrawer(false);
    if (onLogout) onLogout();
    else { signOut(); router.replace('/staff-login'); }
  };

  const sidebar = <SafeAreaView edges={['top', 'bottom']} style={[styles.sidebar, rail && styles.sidebarRail]}>
    <View style={[styles.brandRow, rail && styles.brandRowRail]}>
      <Image source={require('../../assets/images/ustp-logo.jpg')} accessibilityLabel="USTP logo" resizeMode="contain" style={styles.logo} />
      {!rail && <View style={styles.brandCopy}><Text style={styles.brand}>TRAIL AI DESK</Text><Text style={styles.caption}>Your USTP knowledge workspace</Text></View>}
      {compact && <Pressable accessibilityRole="button" accessibilityLabel="Close navigation" style={styles.iconButton} onPress={() => setDrawer(false)}><DeskIcon name="close" color={Brand.surface} /></Pressable>}
    </View>
    <ScrollView id="trail-kbm-navigation" style={styles.navigation} contentContainerStyle={styles.navigationContent}>
      {!rail && <Text style={styles.navHeading}>MAIN MENU</Text>}
      {destinations.filter((item) => item.section !== 'profile').map(menuItem)}
      <View style={styles.divider} />
      {!rail && <Text style={styles.navHeading}>ACCOUNT</Text>}
      {destinations.filter((item) => item.section === 'profile').map(menuItem)}
      {planned('Settings', 'settings')}
    </ScrollView>
    <Pressable accessibilityRole="button" accessibilityLabel="Logout" onPress={handleLogout}
      style={({ pressed }) => [styles.navItem, rail && styles.navItemRail, pressed && styles.pressed]}>
      <DeskIcon name="logout" color={Brand.onNavy} size={20} />{!rail && <Text style={styles.navText}>Logout</Text>}
    </Pressable>
    <View style={[styles.user, rail && styles.userRail]}>
      <View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View>
      {!rail && <View style={styles.userCopy}><Text numberOfLines={1} style={styles.userName}>{name}</Text><Text style={styles.caption}>Knowledge-Base Manager</Text></View>}
    </View>
  </SafeAreaView>;

  return <View style={styles.screen}>
    {!compact && sidebar}
    <Modal visible={compact && drawer} transparent animationType="fade" onRequestClose={() => setDrawer(false)}>
      <View style={styles.drawerLayer}><Pressable accessibilityRole="button" accessibilityLabel="Dismiss navigation" style={styles.backdrop} onPress={() => setDrawer(false)} />{sidebar}</View>
    </Modal>
    <SafeAreaView edges={['top', 'right', 'bottom']} style={styles.main}>
      <View style={[styles.header, compact && styles.headerCompact]}>
        <Pressable accessibilityRole="button"
          accessibilityLabel={compact ? 'Open navigation' : rail ? 'Expand sidebar' : 'Collapse sidebar'}
          accessibilityState={{ expanded: compact ? drawer : !rail }}
          style={styles.iconButton} onPress={() => compact ? setDrawer(true) : setCollapsed((value) => !value)}>
          <DeskIcon name="panel" color={Brand.navy} />
        </Pressable>
        <View style={styles.headerCopy}><Text style={styles.breadcrumb}>KBM desk / {active?.label}</Text><Text style={styles.headerBrand}>TRAIL AI Desk</Text></View>
        {!compact && <Text style={styles.campus}>USTP · Cagayan de Oro</Text>}
        <Pressable accessibilityRole="button" accessibilityLabel="View profile" accessibilityHint={`Signed in as ${name}`} hitSlop={4} onPress={() => { const profile = destinations.find((item) => item.section === 'profile'); if (profile) navigate(profile); }} style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></Pressable>
      </View>
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.page, compact && styles.pageCompact]}>{children}</ScrollView> : <View style={styles.body}>{children}</View>}
    </SafeAreaView>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, flexDirection: 'row', backgroundColor: Brand.surface },
  sidebar: { width: 246, backgroundColor: Brand.sidebar, paddingTop: 18 }, sidebarRail: { width: 80 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, marginBottom: 24 }, brandRowRail: { paddingHorizontal: 0, justifyContent: 'center' },
  logo: { width: 35, height: 42, borderRadius: 5, backgroundColor: Brand.surface }, brandCopy: { flex: 1 },
  brand: { ...Typography.label, color: Brand.surface, fontWeight: '800' }, caption: { ...Typography.caption, color: Brand.onNavy },
  navigation: { flex: 1 }, navigationContent: { paddingTop: 12, paddingBottom: 18 },
  navHeading: { ...Typography.caption, color: Brand.surface, fontWeight: '700', paddingHorizontal: 18, marginBottom: 12 },
  navItem: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 14 },
  navActive: { backgroundColor: Brand.sidebarActive, borderLeftWidth: 3, borderLeftColor: Brand.accent, paddingLeft: 17 },
  navItemRail: { paddingHorizontal: 0, justifyContent: 'center' }, navText: { ...Typography.label, color: Brand.onNavy, flex: 1 }, navTextActive: { color: Brand.surface, fontWeight: '700' },
  planned: { ...Typography.caption, color: Brand.onNavy, fontSize: 10 }, divider: { height: 1, backgroundColor: Brand.sidebarDivider, margin: 18 },
  user: { borderTopWidth: 1, borderTopColor: Brand.sidebarDivider, marginHorizontal: 18, paddingVertical: 20, flexDirection: 'row', alignItems: 'center', gap: 12 }, userRail: { marginHorizontal: 8, justifyContent: 'center' },
  userCopy: { flex: 1 }, userName: { ...Typography.label, color: Brand.surface, fontWeight: '700' },
  avatar: { minWidth: 40, height: 40, paddingHorizontal: 8, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: Brand.avatar }, avatarText: { ...Typography.label, color: Brand.sidebar, fontWeight: '800' },
  main: { flex: 1, minWidth: 0 }, body: { flex: 1, minWidth: 0 }, header: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 24, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Brand.line }, headerCompact: { paddingHorizontal: 12, gap: 8 },
  headerCopy: { flex: 1, minWidth: 0 }, breadcrumb: { ...Typography.caption, color: Brand.muted }, headerBrand: { ...Typography.label, color: Brand.navy, fontWeight: '800' }, campus: { ...Typography.caption, color: Brand.navy },
  page: { width: '100%', maxWidth: 1160, alignSelf: 'center', padding: 28, paddingBottom: 40 }, pageCompact: { padding: 20, paddingBottom: 32 },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  drawerLayer: { flex: 1, flexDirection: 'row' }, backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0,0,0,0.4)' },
  pressed: { opacity: DeskControl.pressedOpacity }, disabled: { opacity: DeskControl.disabledOpacity },
});
