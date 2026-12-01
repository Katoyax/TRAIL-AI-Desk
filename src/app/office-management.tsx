import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AppText as Text } from '../components/app-text';
import { DeskIcon } from '../components/desk-icon';
import { ActionButton, FormField, StatusBadge } from '../components/ui-controls';
import { Brand, DeskControl, DeskRadius, DeskSpace, DeskStatus } from '../constants/brand';
import { Typography } from '../constants/typography';
import { getSession, signOut, useSession } from '../services/auth';
import { ApiError } from '../services/api';
import { listOffices, saveOffice, updateOfficeStatus, type Office } from '../services/offices';

const blank = { name: '', description: '', location: '', email: '', phone: '', websiteUrl: '' };

// Manages Office records and confirms lifecycle changes beside the affected Office.
export default function OfficeManagementScreen() {
  const session = useSession();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const token = session?.token;
  const mounted = useRef(false);
  const mutationInFlight = useRef(false);
  const [state, setState] = useState<{ token: string; items: Office[]; error: string } | null>(null);
  const [query, setQuery] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Office | null>(null);
  const [form, setForm] = useState(blank);
  const [operation, setOperation] = useState<{ type: 'save' } | { type: 'status'; id: string } | null>(null);
  const busy = operation !== null;
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof typeof blank, string>>>({});
  const [statusError, setStatusError] = useState<{ id: string; message: string } | null>(null);
  const [message, setMessage] = useState('');
  const [confirmation, setConfirmation] = useState<Office | null>(null);

  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    if (!token || session?.demo || session?.user.role !== 'admin') return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      void listOffices(query, controller.signal).then((items) => {
        if (!controller.signal.aborted) setState({ token, items, error: '' });
      }).catch((cause) => {
        if (!controller.signal.aborted) setState({ token, items: [], error: cause instanceof Error ? cause.message : 'Offices could not be loaded.' });
      }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [token, session?.demo, session?.user.role, query, refresh]);

  if (!session || session.demo || session.user.role !== 'admin') return null;
  const current = state?.token === token ? state : null;
  // Ignores completed mutations after unmount or a session replacement.
  const isCurrent = () => mounted.current && getSession()?.token === token;
  // Opens a fresh create form or the selected Office's public details.
  const edit = (office: Office | null) => {
    setSelected(office);
    setForm(office ? { name: office.name, description: office.description || '', location: office.location || '',
      email: office.contactInformation?.email || '', phone: office.contactInformation?.phone || '', websiteUrl: office.contactInformation?.websiteUrl || '' } : blank);
    setError(''); setFieldErrors({}); setMessage(''); setConfirmation(null);
  };
  // Saves once and asks the Admin to inspect the list after an ambiguous network failure.
  const handleSave = async () => {
    if (busy || mutationInFlight.current) return;
    const errors: Partial<Record<keyof typeof blank, string>> = {};
    if (!form.name.trim()) errors.name = 'Enter the official Office name.';
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = 'Enter a valid public contact email, or leave it blank.';
    // Blank URLs remain optional; nonempty values follow the existing HTTP(S), no-credentials policy.
    if (form.websiteUrl.trim()) {
      try {
        const url = new URL(form.websiteUrl.trim());
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('Invalid website');
      } catch { errors.websiteUrl = 'Enter a full public HTTP or HTTPS website URL without credentials, or leave it blank.'; }
    }
    setFieldErrors(errors);
    setError('');
    if (Object.keys(errors).length) return;
    mutationInFlight.current = true;
    setOperation({ type: 'save' }); setMessage('');
    try {
      const office = await saveOffice({ name: form.name, description: form.description, location: form.location,
        contactInformation: { email: form.email, phone: form.phone, websiteUrl: form.websiteUrl } }, selected?.id);
      if (!isCurrent()) return;
      setSelected(office); setMessage('Office saved successfully.'); setRefresh((value) => value + 1);
    } catch (cause) {
      if (isCurrent()) {
        if (cause instanceof ApiError && cause.status === 409) setFieldErrors({ name: cause.message });
        setError((cause instanceof Error ? cause.message : 'Office could not be saved.') + ' Refresh and inspect the list before submitting again.');
      }
    } finally { mutationInFlight.current = false; if (isCurrent()) setOperation(null); }
  };
  // Requests the existing atomic Office and assignment lifecycle update once.
  const changeStatus = async (office: Office) => {
    if (busy || mutationInFlight.current || (office.active && confirmation?.id !== office.id)) return;
    mutationInFlight.current = true;
    setOperation({ type: 'status', id: office.id }); setStatusError(null); setMessage('');
    try {
      const updated = await updateOfficeStatus(office.id, !office.active);
      if (!isCurrent()) return;
      setState((previous) => previous && previous.token === token ? { ...previous, items: previous.items.map((item) => item.id === updated.id ? updated : item) } : previous);
      setSelected((previous) => previous?.id === updated.id ? updated : previous);
      setConfirmation(null); setMessage(office.active ? 'Office deactivated.' : 'Office activated.');
      setRefresh((value) => value + 1);
    } catch (cause) { if (isCurrent()) setStatusError({ id: office.id, message: (cause instanceof Error ? cause.message : 'Office status could not be changed.') + ' Refresh the directory to confirm its current status before retrying.' }); }
    finally { mutationInFlight.current = false; if (isCurrent()) setOperation(null); }
  };
  const logout = () => { signOut(); router.replace('/staff-login'); };

  return <View style={[styles.screen, wide && styles.wide]}>
    <View style={[styles.rail, !wide && styles.mobileRail]}>
      <View style={styles.brandRow}>
        <Image source={require('../../assets/images/ustp-logo.jpg')} accessibilityLabel="USTP logo" style={styles.logo} />
        <View><Text style={styles.brand}>TRAIL AI DESK</Text><Text style={styles.railCaption}>Admin workspace</Text></View>
      </View>
      <View style={styles.navigation}>
        <Pressable accessibilityRole="button" onPress={() => router.replace('/admin-dashboard')} style={styles.navButton}><DeskIcon name="panel" color={Brand.onNavy} /><Text style={styles.navText}>Dashboard</Text></Pressable>
        <View style={[styles.navButton, styles.navSelected]}><DeskIcon name="offices" color={Brand.gold} /><Text style={styles.navText}>University offices</Text></View>
        <Pressable accessibilityRole="button" onPress={() => router.push('/office-assignments')} style={styles.navButton}><Text style={styles.navText}>Office assignments</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={logout} style={styles.navButton}><DeskIcon name="logout" color={Brand.onNavy} /><Text style={styles.navText}>Sign out</Text></Pressable>
      </View>
    </View>
    <ScrollView style={styles.main} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text accessibilityRole="header" style={styles.title}>University Office Management</Text>
      <Text style={styles.subtitle}>Maintain official Office details and account-independent availability.</Text>
      <Text style={styles.notice}>Deactivating an Office ends its active Manager assignments. Reactivation does not restore assignments.</Text>
      {message ? <Text accessibilityLiveRegion="polite" style={styles.success}>{message}</Text> : null}
      <View style={styles.columns}>
        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.heading}>{selected ? 'Edit Office' : 'Create Office'}</Text>
          {(['name', 'description', 'location', 'email', 'phone', 'websiteUrl'] as const).map((field) => {
            const label = { name: 'Official Office name (required)', description: 'Description (optional)', location: 'Location (optional)', email: 'Public contact email (optional)', phone: 'Public contact phone (optional)', websiteUrl: 'Public website URL (optional)' }[field];
            return <FormField key={field} label={label} error={fieldErrors[field]} editable={!busy} value={form[field]} maxLength={field === 'description' ? 2000 : field === 'websiteUrl' ? 2048 : field === 'name' ? 200 : field === 'location' ? 300 : 254}
                keyboardType={field === 'email' ? 'email-address' : field === 'websiteUrl' ? 'url' : 'default'}
                autoCapitalize={field === 'email' || field === 'websiteUrl' ? 'none' : 'sentences'}
                autoCorrect={field === 'email' || field === 'websiteUrl' ? false : undefined}
                hint={field === 'websiteUrl' ? 'Leave blank when the Office has no public website. Clearing this field removes the saved URL.' : undefined}
                onChangeText={(value) => { setForm((previous) => ({ ...previous, [field]: value })); setFieldErrors((previous) => ({ ...previous, [field]: undefined })); setError(''); }} />;
          })}
          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          <View style={styles.actions}>
            <ActionButton label={operation?.type === 'save' ? 'Saving Office…' : selected ? 'Save changes' : 'Create Office'} disabled={busy} loading={operation?.type === 'save'} onPress={() => void handleSave()} />
            {selected ? <ActionButton label="New Office" disabled={busy} onPress={() => edit(null)} variant="secondary" /> : null}
          </View>
        </View>
        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.heading}>Office directory</Text>
          <FormField label="Search Office names" value={query} onChangeText={setQuery} maxLength={200} autoCapitalize="none" autoCorrect={false} placeholder="Search Office name" />
          <View style={styles.actions}>
            <ActionButton label="Refresh directory" accessibilityLabel="Refresh or retry loading the Office directory" disabled={busy} onPress={() => setRefresh((value) => value + 1)} variant="secondary" />
            {query ? <ActionButton label="Clear search" onPress={() => setQuery('')} variant="secondary" /> : null}
          </View>
          {loading || !current ? <View accessibilityLiveRegion="polite" style={styles.directoryState}><ActivityIndicator accessibilityLabel="Loading Offices" color={Brand.blue} /><Text style={styles.body}>Loading Office directory…</Text></View> : current.error ? <Text accessibilityRole="alert" style={styles.error}>{current.error}</Text> : current.items.length === 0 ? <Text accessibilityLiveRegion="polite" style={styles.directoryStateText}>{query.trim() ? 'No Offices match your search. Try another name or clear the search.' : 'No Offices have been added yet.'}</Text> : current.items.map((office) =>
            <View key={office.id} style={styles.officeRow}>
              <Text style={styles.officeName}>{office.name}</Text>
              <StatusBadge label={office.active ? 'Active' : 'Inactive'} tone={office.active ? 'success' : 'neutral'} />
              {office.description ? <Text style={styles.contact}>{office.description}</Text> : null}
              {office.location ? <Text selectable style={styles.contact}>Location: {office.location}</Text> : null}
              {office.contactInformation?.email ? <Text selectable style={styles.contact}>Email: {office.contactInformation.email}</Text> : null}
              {office.contactInformation?.phone ? <Text selectable style={styles.contact}>Phone: {office.contactInformation.phone}</Text> : null}
              {office.contactInformation?.websiteUrl ? <Text selectable style={styles.contact}>Website: {office.contactInformation.websiteUrl}</Text> : null}
              {confirmation?.id === office.id ? <View style={styles.confirmation} accessibilityRole="alert">
                <Text style={styles.heading}>Deactivate {office.name}?</Text>
                <Text style={styles.body}>This ends all active assignments to this Office. Manager accounts remain active. Reactivation will not restore assignments.</Text>
                <View style={styles.actions}>
                  <ActionButton label="Confirm deactivation" accessibilityLabel={`Confirm deactivation of ${office.name}`} disabled={busy} loading={operation?.type === 'status' && operation.id === office.id} onPress={() => void changeStatus(office)} variant="danger" />
                  <ActionButton label="Cancel" accessibilityLabel={`Cancel deactivation of ${office.name}`} disabled={busy} onPress={() => setConfirmation(null)} variant="secondary" />
                </View>
              </View> : null}
              {statusError?.id === office.id ? <Text accessibilityRole="alert" style={styles.error}>{statusError.message}</Text> : null}
              <View style={styles.actions}>
                <ActionButton label="Edit" accessibilityLabel={`Edit ${office.name}`} disabled={busy} onPress={() => edit(office)} variant="secondary" />
                <ActionButton label={office.active ? 'Deactivate' : 'Activate'} accessibilityLabel={`${office.active ? 'Deactivate' : 'Activate'} ${office.name}`} disabled={busy} loading={!office.active && operation?.type === 'status' && operation.id === office.id} onPress={() => office.active ? setConfirmation(office) : void changeStatus(office)} variant={office.active ? 'danger' : 'secondary'} />
              </View>
            </View>,
          )}
          <Text style={styles.caption}>Up to 100 Offices shown. Inactive Offices retain their names and identifiers.</Text>
        </View>
      </View>
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Brand.canvas }, wide: { flexDirection: 'row' },
  rail: { width: 240, backgroundColor: '#151E3D', padding: 18 }, mobileRail: { width: '100%' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  logo: { width: 36, height: 36, borderRadius: 5 }, brand: { color: Brand.surface, ...Typography.button },
  railCaption: { color: Brand.onNavy, ...Typography.caption }, navigation: { gap: 10 },
  navButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8 },
  navSelected: { backgroundColor: '#24336B', borderRadius: 8 }, navText: { color: Brand.surface, ...Typography.navigation },
  main: { flex: 1, minWidth: 0 }, content: { padding: 20, paddingBottom: 60, width: '100%', maxWidth: 1200, alignSelf: 'center' },
  title: { color: Brand.navy, ...Typography.pageTitle }, subtitle: { color: Brand.muted, ...Typography.body, marginVertical: 10 },
  notice: { color: Brand.warning, backgroundColor: Brand.goldPale, padding: 12, borderRadius: 8, ...Typography.caption, marginBottom: 16 },
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' },
  card: { flexGrow: 1, flexBasis: 330, minWidth: 0, maxWidth: '100%', borderWidth: DeskControl.borderWidth, borderColor: Brand.line, borderRadius: DeskRadius.input, backgroundColor: Brand.surface, padding: 18, marginBottom: DeskSpace.md },
  heading: { color: Brand.navy, ...Typography.cardHeading, marginBottom: 12 },
  body: { color: Brand.muted, ...Typography.body }, caption: { color: Brand.muted, ...Typography.caption, marginTop: 14 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  error: { color: DeskStatus.error.text, ...Typography.body, marginVertical: DeskSpace.sm }, success: { color: DeskStatus.success.text, ...Typography.body, marginBottom: 12 },
  officeRow: { minWidth: 0, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Brand.line, gap: DeskSpace.sm }, officeName: { color: Brand.navy, flexShrink: 1, ...Typography.cardHeading },
  contact: { color: Brand.muted, maxWidth: '100%', ...Typography.body },
  directoryState: { minHeight: 80, paddingVertical: DeskSpace.md, gap: DeskSpace.sm }, directoryStateText: { color: Brand.muted, paddingVertical: DeskSpace.md, ...Typography.body },
  confirmation: { padding: 12, marginTop: 10, backgroundColor: Brand.goldPale, borderRadius: 8 },
});
