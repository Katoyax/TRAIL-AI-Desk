import { Typography } from '../constants/typography';
import { router } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { AppText as Text } from '../components/app-text';
import { ActionButton, FormField, StatusBadge } from '../components/ui-controls';
import { Brand } from '../constants/brand';
import { ApiError } from '../services/api';
import { useSession, validEmail } from '../services/auth';
import {
  createKnowledgeManager,
  listKnowledgeManagers,
  type KnowledgeManagerAccount,
  updateKnowledgeManagerStatus,
} from '../services/staff';

type ManagerListState = {
  token: string;
  items: KnowledgeManagerAccount[];
  error: string;
  loading: boolean;
};

// Provides Admin-only provisioning and lifecycle management for Knowledge-Base Managers.
export default function StaffManagementScreen() {
  const session = useSession();
  const { width } = useWindowDimensions();
  const token = session?.token;
  const emailInput = useRef<TextInput>(null);
  const generation = useRef(0);
  const [name, setName] = useState('');
  const [search, setSearch] = useState('');
  const [lifecycleFailed, setLifecycleFailed] = useState(false);
  const [email, setEmail] = useState('');
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [reload, setReload] = useState(0);
  const [listState, setListState] = useState<ManagerListState | null>(null);
  const [credential, setCredential] = useState<{ owner: string; name: string; email: string; password: string } | null>(null);
  const [passwordRevealed, setPasswordRevealed] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');
  const [lifecycleTarget, setLifecycleTarget] = useState<KnowledgeManagerAccount | null>(null);
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);
  const [lifecycleMessage, setLifecycleMessage] = useState('');

  useEffect(() => {
    const clear = setTimeout(() => {
      setCredential(null);
      setPasswordRevealed(false);
      setCopyStatus('');
      setLifecycleTarget(null);
      setLifecycleMessage('');
    }, 0);
    return () => {
      clearTimeout(clear);
      generation.current += 1;
    };
  }, [token]);

  useEffect(() => {
    if (!token || session?.demo || session?.user.role !== 'admin') return;
    const currentToken = token;
    const controller = new AbortController();
    void listKnowledgeManagers(controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setListState({ token: currentToken, items, error: '', loading: false });
      })
      .catch((cause) => {
        if (!controller.signal.aborted) {
          setListState({ token: currentToken, items: [], error: cause instanceof Error ? cause.message : 'Unable to load manager accounts.', loading: false });
        }
      });
    return () => controller.abort();
  }, [token, session?.demo, session?.user.role, reload]);

  const clearCredential = () => {
    setCredential(null);
    setPasswordRevealed(false);
    setCopyStatus('');
  };

  const handleCreate = async () => {
    if (!token || creating) return;
    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedName || normalizedName.length > 100) {
      setFormError('Enter a full name between 1 and 100 characters.');
      return;
    }
    if (!validEmail(normalizedEmail)) {
      setFormError('Enter a valid institutional email address.');
      emailInput.current?.focus();
      return;
    }
    const requestGeneration = ++generation.current;
    setCreating(true);
    setFormError('');
    setNotice('');
    clearCredential();
    try {
      const result = await createKnowledgeManager(normalizedName, normalizedEmail);
      if (generation.current !== requestGeneration) return;
      setCredential({ owner: token, name: result.user.name, email: result.user.email, password: result.initialPassword });
      setNotice('Knowledge-Base Manager account created. Deliver the initial password through an approved private channel.');
      setName('');
      setEmail('');
      setListState((current) => current?.token === token ? {
        ...current,
        items: [result.user, ...current.items.filter((item) => item.id !== result.user.id && item.email !== result.user.email)],
      } : current);
    } catch (cause) {
      if (generation.current !== requestGeneration) return;
      setFormError(cause instanceof ApiError && cause.status < 500
        ? cause.message
        : 'Account creation could not be confirmed. Refresh the manager list before trying again.');
    } finally {
      if (generation.current === requestGeneration) setCreating(false);
    }
  };

  // Copies only the one-time in-memory credential returned by successful provisioning.
  const handleCopyPassword = async () => {
    const active = credential?.owner === token ? credential : null;
    if (!active) return;
    try {
      const copied = await Clipboard.setStringAsync(active.password);
      setCopyStatus(copied ? 'Temporary password copied.' : 'The password could not be copied on this device.');
    } catch {
      setCopyStatus('The password could not be copied on this device.');
    }
  };

  const handleStatusChange = async (manager: KnowledgeManagerAccount, active: boolean) => {
    if (!token || statusUpdatingId) return;
    setStatusUpdatingId(manager.id); setLifecycleFailed(false);
    setLifecycleMessage('');
    try {
      const result = await updateKnowledgeManagerStatus(manager.id, active);
      setListState((current) => current?.token === token ? {
        ...current,
        items: current.items.map((item) => item.id === result.user.id ? result.user : item),
      } : current);
      setLifecycleMessage(active
        ? `${result.user.name} has been reactivated and must sign in again.`
        : `${result.user.name} has been deactivated. Existing sessions are no longer valid.`);
      setLifecycleTarget(null);
    } catch (cause) {
      setLifecycleFailed(true); setLifecycleMessage(cause instanceof Error ? cause.message : 'Unable to update the manager account.');
    } finally {
      setStatusUpdatingId(null);
    }
  };

  if (!session || session.demo || session.user.role !== 'admin') return null;

  const currentList = listState?.token === token ? listState : null;
  const activeCredential = credential?.owner === token ? credential : null;
  const twoColumns = width >= 900;

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>TRAIL AI Desk</Text>
          <Text style={styles.headerSubtitle}>Administrator Workspace</Text>
        </View>
        <ActionButton label="Back to dashboard" onPress={() => { clearCredential(); router.replace('/admin-dashboard'); }} variant="inverse" />
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.eyebrow}>STAFF MANAGEMENT</Text>
        <Text accessibilityRole="header" style={styles.title}>Knowledge-Base Manager Accounts</Text>
        <ActionButton label="Manage Office assignments" onPress={() => router.push('/office-assignments')} variant="inverse" />
        <Text style={styles.subtitle}>Provision the independent knowledge-governance role. This workflow cannot create Admin accounts.</Text>

        <View style={[styles.sections, twoColumns && styles.sectionsWide]}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Create Knowledge-Base Manager</Text>
            <Text style={styles.cardDescription}>Create an authorized Knowledge-Base Manager account. Initial credentials are shown once for private delivery.</Text>
            <FormField label="Full Name" accessibilityLabel="Knowledge-Base Manager full name" value={name} onChangeText={(value) => { setName(value); setFormError(''); }} editable={!creating} maxLength={100} autoCapitalize="words" autoComplete="name" returnKeyType="next" onSubmitEditing={() => emailInput.current?.focus()}  />
            <FormField label="Registered Email" inputRef={emailInput} accessibilityLabel="Knowledge-Base Manager registered email" value={email} onChangeText={(value) => { setEmail(value); setFormError(''); }} editable={!creating} maxLength={254} autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" returnKeyType="go" onSubmitEditing={() => { void handleCreate(); }}  />
            {formError !== '' && <Text accessibilityRole="alert" style={styles.error}>{formError}</Text>}
            {notice !== '' && <Text accessibilityLiveRegion="polite" style={styles.success}>{notice}</Text>}
            <ActionButton label={creating ? 'Creating account…' : 'Create Manager Account'} disabled={creating} onPress={() => { void handleCreate(); }} loading={creating} />

            {activeCredential && (
              <View style={styles.passwordCard} accessibilityLiveRegion="polite">
                <Text style={styles.passwordTitle}>Manager credentials — shown once</Text>
                <Text style={styles.detail}><Text style={styles.detailLabel}>Full Name: </Text>{activeCredential.name}</Text>
                <Text style={styles.detail}><Text style={styles.detailLabel}>Registered Email: </Text>{activeCredential.email}</Text>
                <Text style={styles.detailLabel}>Temporary Password</Text>
                <Text selectable={passwordRevealed} style={styles.passwordValue}>{passwordRevealed ? activeCredential.password : '•••••••••••••••••••••••••••••••••••••••••••'}</Text>
                <Text style={styles.passwordNotice}>Deliver privately. The manager must replace this password before dashboard access.</Text>
                {copyStatus !== '' && <Text accessibilityLiveRegion="polite" style={styles.copyStatus}>{copyStatus}</Text>}
                <View style={styles.actions}>
                  <ActionButton label={passwordRevealed ? 'Hide password' : 'Reveal password'} onPress={() => setPasswordRevealed((value) => !value)} variant="secondary" />
                  <ActionButton label="Copy password" onPress={() => { void handleCopyPassword(); }} variant="secondary" />
                  <ActionButton label="Dismiss and clear" onPress={clearCredential} variant="secondary" />
                </View>
              </View>
            )}
          </View>

          <View style={styles.card}>
            <View style={styles.headingRow}>
              <Text style={styles.cardTitle}>Existing Managers</Text>
              <ActionButton label="Refresh" onPress={() => setReload((value) => value + 1)} variant="secondary" />
            </View>
            <FormField label="Search Managers in current list" value={search} onChangeText={setSearch} />
            {currentList && !currentList.loading && !currentList.error && currentList.items.length > 0 && !currentList.items.some((manager) => (manager.name + ' ' + manager.email).toLowerCase().includes(search.trim().toLowerCase())) ? <Text style={styles.empty}>No Managers match the current list search.</Text> : null}
            {lifecycleMessage !== '' && <Text accessibilityRole={lifecycleFailed ? 'alert' : undefined} accessibilityLiveRegion="polite" style={lifecycleFailed ? styles.error : styles.statusMessage}>{lifecycleMessage}</Text>}
            {!currentList || currentList.loading ? <ActivityIndicator color={Brand.blue} /> : currentList.error !== '' ? (
              <Text accessibilityRole="alert" style={styles.error}>{currentList.error}</Text>
            ) : currentList.items.length === 0 ? <Text style={styles.empty}>No Knowledge-Base Manager accounts found.</Text> : currentList.items.filter((manager) => (manager.name + ' ' + manager.email).toLowerCase().includes(search.trim().toLowerCase())).map((manager) => (
              <View key={manager.id} style={styles.accountRow}>
                <Text style={styles.accountName}>{manager.name}</Text>
                <Text style={styles.accountEmail}>{manager.email}</Text>
                <StatusBadge label={manager.active ? 'Active' : 'Inactive'} tone={manager.active ? 'success' : 'neutral'} />
                <ActionButton label={statusUpdatingId === manager.id ? 'Updating…' : manager.active ? 'Deactivate' : 'Reactivate'} accessibilityLabel={`${manager.active ? 'Deactivate' : 'Reactivate'} ${manager.name}`} disabled={statusUpdatingId !== null} onPress={() => setLifecycleTarget(manager)} variant="secondary" />
              {lifecycleTarget?.id === manager.id && (
          <View style={styles.confirmCard} accessibilityRole="alert">
            <Text style={styles.cardTitle}>{lifecycleTarget.active ? 'Deactivate' : 'Reactivate'} {lifecycleTarget.name}?</Text>
            <Text style={styles.cardDescription}>{lifecycleTarget.active ? 'Existing sessions will become invalid immediately.' : 'Old sessions remain invalid; the manager must sign in again.'}</Text>
            <View style={styles.actions}>
              <ActionButton label="Confirm" disabled={statusUpdatingId !== null} loading={statusUpdatingId !== null} onPress={() => { void handleStatusChange(lifecycleTarget, !lifecycleTarget.active); }} variant="primary" />
              <ActionButton label="Cancel" disabled={statusUpdatingId !== null} onPress={() => setLifecycleTarget(null)} variant="secondary" />
            </View>
          </View>
        )}
</View>
            ))}
          </View>
        </View>

        
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Brand.canvas },
  header: { minHeight: 76, paddingHorizontal: 28, paddingVertical: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, backgroundColor: Brand.navy },
  brand: { color: Brand.surface, fontSize: 20, fontWeight: '800' },
  headerSubtitle: { color: Brand.onNavy, fontSize: 12, marginTop: 4 },
  content: { width: '100%', maxWidth: 1120, alignSelf: 'center', padding: 24, paddingBottom: 64 },
  eyebrow: { color: Brand.blue, fontSize: 12, fontWeight: '800', letterSpacing: 1.3, marginTop: 12, marginBottom: 10 },
  title: { color: Brand.navy, ...Typography.pageTitle },
  subtitle: { color: Brand.muted, fontSize: 15, lineHeight: 24, marginTop: 10, marginBottom: 22 },
  sections: { gap: 18 },
  sectionsWide: { flexDirection: 'row', alignItems: 'flex-start' },
  card: { flex: 1, minWidth: 0, backgroundColor: Brand.surface, borderWidth: 1, borderColor: Brand.line, borderRadius: 14, padding: 22 },
  cardTitle: { color: Brand.navy, marginBottom: 10, ...Typography.cardHeading },
  cardDescription: { color: Brand.muted, fontSize: 14, lineHeight: 22, marginBottom: 14 },
  error: { color: Brand.error, backgroundColor: '#FFF0F1', borderRadius: 8, padding: 12, marginTop: 12 },
  success: { color: Brand.success, backgroundColor: '#E6F6EE', borderRadius: 8, padding: 12, marginTop: 12 },
  passwordCard: { backgroundColor: Brand.goldPale, borderRadius: 10, padding: 16, marginTop: 18 },
  passwordTitle: { color: Brand.navy, fontSize: 16, fontWeight: '800', marginBottom: 10 },
  detail: { color: Brand.ink, fontSize: 14, lineHeight: 22 },
  detailLabel: { color: Brand.ink, fontWeight: '800' },
  passwordValue: { color: Brand.navy, fontFamily: 'monospace', fontSize: 15, marginTop: 8 },
  passwordNotice: { color: Brand.warning, fontSize: 13, lineHeight: 20, marginTop: 10 },
  copyStatus: { color: Brand.success, fontSize: 13, marginTop: 8 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  statusMessage: { color: Brand.blue, fontSize: 13, lineHeight: 20, marginBottom: 12 },
  empty: { color: Brand.muted, fontSize: 14 },
  accountRow: { borderTopWidth: 1, borderTopColor: Brand.line, paddingVertical: 14, gap: 7 },
  accountName: { color: Brand.navy, fontSize: 15, fontWeight: '800' },
  accountEmail: { color: Brand.muted, fontSize: 13 },
  confirmCard: { backgroundColor: Brand.surface, borderWidth: 2, borderColor: Brand.warning, borderRadius: 14, padding: 20, marginTop: 18 },
});
