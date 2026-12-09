import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText as Text } from './app-text';
import { DeskIcon, type DeskIconName } from './desk-icon';
import { Brand, DeskControl } from '../constants/brand';
import { Typography } from '../constants/typography';
import { signOut, useSession } from '../services/auth';
import { useConversations } from '../services/conversations';

const resources: { label: string; section: string; icon: DeskIconName }[] = [
  { label: 'University Information', section: 'University information', icon: 'university' },
  { label: 'Offices and Services', section: 'Offices', icon: 'offices' },
  { label: 'Procedures & Requirements', section: 'Procedures & requirements', icon: 'book' },
  { label: 'Academic Calendar', section: 'Academic calendar', icon: 'calendar' },
  { label: 'Official Announcements', section: 'Official announcements', icon: 'announcement' },
  { label: 'About / Help', section: 'About / Help', icon: 'shield' },
];

export type StudentPanel = 'assistant' | 'history' | 'profile' | 'settings';
type StudentLayoutProps = {
  children: ReactNode;
  title: string;
  activeSection?: string;
  activePanel?: StudentPanel;
  onPanelChange?: (panel: StudentPanel) => void;
  onNewChat?: () => void;
  scroll?: boolean;
};

// Shares one navigation frame across Student chat, resources, account panels and concern previews.
export default function StudentResourceLayout({ children, title, activeSection, activePanel, onPanelChange, onNewChat, scroll = true }: StudentLayoutProps) {
  const session = useSession();
  const history = useConversations();
  const { width } = useWindowDimensions();
  const compact = width < 900;
  const [drawer, setDrawer] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const rail = collapsed && !compact;
  const name = session?.user.name?.trim() || 'Student';
  const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

  // Opens real panels in the existing Student desk rather than creating disconnected controls.
  const openPanel = (panel: StudentPanel) => {
    setDrawer(false);
    if (onPanelChange) onPanelChange(panel);
    else router.push({ pathname: '/dashboard', params: { panel } });
  };
  // Starts a fresh conversation only when no existing answer is pending.
  const newChat = () => {
    if (history.pendingId !== null) return;
    if (onNewChat) { setDrawer(false); onNewChat(); return; }
    history.start();
    openPanel('assistant');
  };
  const navItem = (label: string, icon: DeskIconName, onPress: () => void, active = false) => (
    <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: active }} onPress={onPress} style={({ pressed }) => [styles.navItem, active && styles.navActive, rail && styles.navItemRail, pressed && styles.pressed]}>
      <DeskIcon name={icon} color={active ? Brand.accentLight : Brand.onNavy} size={20} />
      {!rail && <Text style={[styles.navText, active && styles.activeText]}>{label}</Text>}
    </Pressable>
  );
  const sidebar = <SafeAreaView edges={['top', 'bottom']} style={[styles.sidebar, rail && styles.sidebarRail]}>
    <View style={[styles.brandRow, rail && styles.brandRowRail]}>
      <Image source={require('../../assets/images/ustp-logo.jpg')} style={styles.logo} resizeMode="contain" accessibilityLabel="USTP logo" />
      {!rail && <View style={styles.brandCopy}><Text style={styles.brand}>TRAIL AI DESK</Text><Text style={styles.caption}>Your USTP campus guide</Text></View>}
      {compact ? <Pressable accessibilityRole="button" accessibilityLabel="Close navigation" onPress={() => setDrawer(false)} style={styles.iconButton}><DeskIcon name="close" color={Brand.surface} /></Pressable> : null}
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel="Create new chat" disabled={history.pendingId !== null} onPress={newChat} style={({ pressed }) => [styles.chatButton, history.pendingId !== null && styles.disabled, pressed && styles.pressed]}>
      <DeskIcon name="plus" color={Brand.ink} size={17} />{!rail && <Text style={styles.chatText}>CREATE NEW CHAT</Text>}
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="View chat history" accessibilityState={{ selected: activePanel === 'history' }} onPress={() => openPanel('history')} style={({ pressed }) => [styles.chatButton, pressed && styles.pressed]}>{rail ? <DeskIcon name="history" color={Brand.ink} size={17} /> : <Text style={styles.chatText}>VIEW CHAT HISTORY</Text>}</Pressable>
    <ScrollView id="trail-student-navigation" style={styles.navigation} contentContainerStyle={styles.navigationContent}>
      {navItem('AI Assistant', 'chat', () => openPanel('assistant'), activePanel === 'assistant')}
      {!rail && <Text style={styles.navHeading}>CAMPUS RESOURCES</Text>}
      {resources.map((item) => navItem(item.label, item.icon, () => {
        setDrawer(false);
        if (activeSection === item.section) return;
        const target = { pathname: '/information' as const, params: { section: item.section } };
        if (activePanel) router.push(target);
        else router.replace(target);
      }, item.section === activeSection))}
      {navItem('My Concerns', 'concern', () => { setDrawer(false); if (activeSection !== 'My concerns') router.push('/ticket'); }, activeSection === 'My concerns')}
      <View style={styles.divider} />
      {navItem('Profile', 'profile', () => openPanel('profile'), activePanel === 'profile')}
      {navItem('Settings', 'settings', () => openPanel('settings'), activePanel === 'settings')}
      {navItem('Log out', 'logout', () => { signOut(); router.replace('/'); })}
    </ScrollView>
    <View style={[styles.user, rail && styles.userRail]}>
      <View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View>
      {!rail && <View style={styles.userCopy}><Text numberOfLines={1} style={styles.userName}>{name}</Text><Text style={styles.caption}>{session?.demo ? 'Demo student account' : 'Student account'}</Text></View>}
    </View>
  </SafeAreaView>;

  return <View style={styles.screen}>
    {!compact ? sidebar : null}
    <Modal visible={compact && drawer} transparent animationType="fade" onRequestClose={() => setDrawer(false)}>
      <View style={styles.drawerLayer}>
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss navigation" style={styles.backdrop} onPress={() => setDrawer(false)} />
        {sidebar}
      </View>
    </Modal>
    <SafeAreaView edges={['top', 'right', 'bottom']} style={styles.main}>
      <View style={[styles.header, compact && styles.headerCompact]}>
        <Pressable accessibilityRole="button" accessibilityLabel={compact ? 'Open navigation' : rail ? 'Expand sidebar' : 'Collapse sidebar'} accessibilityState={{ expanded: compact ? drawer : !rail }} style={styles.iconButton} onPress={() => compact ? setDrawer(true) : setCollapsed((value) => !value)}><DeskIcon name="panel" color={Brand.navy} /></Pressable>
        <View style={styles.headerCopy}><Text style={styles.breadcrumb}>Student desk / {title}</Text><Text style={styles.headerBrand}>TRAIL AI Desk</Text></View>
        {!compact ? <Text style={styles.campus}>USTP · Cagayan de Oro</Text> : null}
        <Pressable accessibilityRole="button" accessibilityLabel="View profile" onPress={() => openPanel('profile')} style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></Pressable>
      </View>
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.page, compact && styles.pageCompact]}>{children}</ScrollView> : <View style={styles.body}>{children}</View>}
    </SafeAreaView>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, flexDirection: 'row', backgroundColor: Brand.surface },
  sidebar: { width: 246, backgroundColor: Brand.sidebar, paddingTop: 18 },
  sidebarRail: { width: 80 }, brandRowRail: { paddingHorizontal: 0, justifyContent: 'center' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, marginBottom: 24 },
  logo: { width: 35, height: 42, borderRadius: 5, backgroundColor: Brand.surface },
  brandCopy: { flex: 1 },
  brand: { ...Typography.label, color: Brand.surface, fontWeight: '800' },
  caption: { ...Typography.caption, color: Brand.onNavy },
  chatButton: { minHeight: DeskControl.minimum, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', marginHorizontal: 16, marginBottom: 14, paddingHorizontal: 10, paddingVertical: 12, borderRadius: 12, backgroundColor: Brand.accent },
  chatText: { ...Typography.caption, color: Brand.ink, fontWeight: '800' },
  navigation: { flex: 1 }, navigationContent: { paddingTop: 20, paddingBottom: 18 },
  navHeading: { ...Typography.caption, color: Brand.surface, fontWeight: '700', paddingHorizontal: 18, marginTop: 18, marginBottom: 12 },
  navItem: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 14 },
  navActive: { backgroundColor: Brand.sidebarActive, borderLeftWidth: 3, borderLeftColor: Brand.accent, paddingLeft: 17 },
  navItemRail: { paddingHorizontal: 0, justifyContent: 'center' },
  navText: { ...Typography.label, color: Brand.onNavy, flex: 1 }, activeText: { color: Brand.surface, fontWeight: '700' },
  divider: { height: 1, backgroundColor: Brand.sidebarDivider, margin: 18 },
  user: { borderTopWidth: 1, borderTopColor: Brand.sidebarDivider, marginHorizontal: 18, paddingVertical: 20, flexDirection: 'row', alignItems: 'center', gap: 12 },
  userRail: { marginHorizontal: 8, justifyContent: 'center' },
  userCopy: { flex: 1 }, userName: { ...Typography.label, color: Brand.surface, fontWeight: '700' },
  avatar: { minWidth: 40, height: 40, paddingHorizontal: 8, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: Brand.avatar },
  avatarText: { ...Typography.label, color: Brand.sidebar, fontWeight: '800' },
  main: { flex: 1, minWidth: 0 }, body: { flex: 1, minWidth: 0 },
  header: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 24, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Brand.line },
  headerCompact: { paddingHorizontal: 12, gap: 8 },
  headerCopy: { flex: 1, minWidth: 0 }, breadcrumb: { ...Typography.caption, color: Brand.muted }, headerBrand: { ...Typography.label, color: Brand.navy, fontWeight: '800' }, campus: { ...Typography.caption, color: Brand.navy },
  page: { width: '100%', maxWidth: 1160, alignSelf: 'center', padding: 24, paddingBottom: 40 },
  pageCompact: { padding: 16, paddingBottom: 32 },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  drawerLayer: { flex: 1, flexDirection: 'row' }, backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0,0,0,0.4)' },
  pressed: { opacity: DeskControl.pressedOpacity }, disabled: { opacity: DeskControl.disabledOpacity },
});
