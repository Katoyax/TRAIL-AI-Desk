import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText as Text } from '../components/app-text';
import { ActionButton, StatusBadge } from '../components/ui-controls';
import { Brand } from '../constants/brand';
import { Typography } from '../constants/typography';
import { getSession, signOut, useSession } from '../services/auth';
import { listKnowledgeManagers, type KnowledgeManagerAccount } from '../services/staff';
import { listOffices, type Office } from '../services/offices';
import { assignOffice, endAssignment, listAssignments, listOfficeOccupancy, type OfficeAssignment } from '../services/assignments';

// Coordinates Admin assignment selection, confirmation and retained history.
export default function OfficeAssignmentsScreen() {
  const session = useSession();
  const token = session?.token;
  const mounted = useRef(false);
  const submitting = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const [catalog, setCatalog] = useState<{ managers: KnowledgeManagerAccount[]; offices: Office[]; occupancy: { officeId: string; occupied: boolean }[] } | null>(null);
  const [managerId, setManagerId] = useState('');
  const [officeId, setOfficeId] = useState('');
  const [history, setHistory] = useState<{ userId: string; items: OfficeAssignment[] } | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<'assign' | 'end' | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([listKnowledgeManagers(controller.signal), listOffices('', controller.signal)])
      .then(async ([managers, offices]) => {
        const occupancy = await listOfficeOccupancy(offices.map((office) => office.id), controller.signal);
        if (!offices.every((office) => occupancy.some((item) => item.officeId === office.id && typeof item.occupied === 'boolean'))) throw new Error('Office occupancy is unavailable.');
        if (!controller.signal.aborted) setCatalog({ managers, offices, occupancy });
      })
      .catch(() => { if (!controller.signal.aborted) setError('Manager or Office lists could not be loaded.'); });
    return () => controller.abort();
  }, [token, refresh]);
  useEffect(() => {
    if (!managerId) return;
    const controller = new AbortController();
    void listAssignments(managerId, controller.signal).then((items) => {
      if (!controller.signal.aborted) setHistory({ userId: managerId, items });
    }).catch(() => { if (!controller.signal.aborted) setError('Assignment history could not be loaded.'); });
    return () => controller.abort();
  }, [managerId, token, refresh]);
  if (!session || session.demo || session.user.role !== 'admin') return null;
  const items = history?.userId === managerId ? history.items : null;
  const current = items?.find((item) => item.status === 'active');
  const availableOffices = catalog?.offices.filter((item) => item.active && item.id !== current?.officeId) ?? [];
  const occupied = (id: string) => catalog?.occupancy.find((item) => item.officeId === id)?.occupied !== false;
  const eligibleOffices = availableOffices.filter((item) => !occupied(item.id));
  const canAssign = Boolean(items && managerId && catalog?.managers.find((item) => item.id === managerId)?.active && eligibleOffices.some((item) => item.id === officeId));
  const manager = catalog?.managers.find((item) => item.id === managerId);
  const officeName = (id: string) => catalog?.offices.find((office) => office.id === id)?.name || id;
  // Performs one confirmed operation and ignores results after leaving the session.
  const submit = async () => {
    if (submitting.current || busy || !confirm) return;
    if (confirm === 'assign' && !canAssign) {
      setConfirm(null); setOfficeId('');
      setError(officeId === current?.officeId ? 'This Manager is already assigned to that Office.' : 'Choose a different active Office after refreshing the Manager assignment.');
      return;
    }
    submitting.current = true;
    setBusy(true); setError(''); setMessage('');
    const operation = confirm;
    try {
      if (operation === 'end' && current) await endAssignment(current.id);
      else if (operation === 'assign') await assignOffice(managerId, officeId);
      if (!mounted.current || getSession()?.token !== token) return;
      setCatalog(null); setHistory(null); setOfficeId(''); setConfirm(null); setRefresh((value) => value + 1); setMessage('Assignment updated.');
    } catch (cause) {
      if (mounted.current && getSession()?.token === token) setError((cause instanceof Error ? cause.message : 'Assignment could not be updated.') + ' Refresh before submitting again.');
    } finally { submitting.current = false; if (mounted.current && getSession()?.token === token) setBusy(false); }
  };
  return <View style={styles.screen}>
    <View style={styles.rail}>
      <Image source={require('../../assets/images/ustp-logo.jpg')} style={styles.logo} accessibilityLabel="USTP logo" />
      <Text style={styles.brand}>TRAIL AI DESK</Text>
      <ActionButton label="Admin Dashboard" onPress={() => router.replace('/admin-dashboard')} variant="inverse" />
      <ActionButton label="KB Manager accounts" onPress={() => router.push('/staff-management')} variant="inverse" />
      <ActionButton label="Sign out" onPress={() => { signOut(); router.replace('/staff-login'); }} variant="inverse" />
    </View>
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>Office Assignments</Text>
      <Text style={styles.body}>One active KB Manager per University Office, and one active Office per Manager. End the occupied Office assignment before assigning its successor. Reassignment retains history.</Text>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      {message ? <Text accessibilityLiveRegion="polite" style={styles.body}>{message}</Text> : null}
      <ActionButton label="Refresh / Retry" disabled={busy} onPress={() => { setError(''); setCatalog(null); setHistory(null); setOfficeId(''); setConfirm(null); setRefresh((value) => value + 1); }} variant="secondary" />
      {!catalog ? <ActivityIndicator accessibilityLabel="Loading Managers and Offices" /> : <>
        <View style={styles.card}><Text style={styles.heading}>1. Select a Manager</Text>
          {!catalog.managers.length ? <Text>No KB Managers are available.</Text> : null}
          {catalog.managers.map((item) => <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected: item.id === managerId }} disabled={busy} style={styles.choice} onPress={() => { setManagerId(item.id); setOfficeId(''); if (item.id !== managerId) setHistory(null); setConfirm(null); setMessage(''); setError(''); }}>
            <Text style={styles.body}>{item.id === managerId ? '✓ ' : ''}{item.name} · {item.active ? 'Active' : 'Inactive'}</Text>
          </Pressable>)}
        </View>
        {managerId ? <View style={styles.card}><Text style={styles.heading}>{manager?.name}: current Office</Text>
          {!items ? <ActivityIndicator accessibilityLabel="Loading assignment history" /> : <Text style={styles.body}>{current ? officeName(current.officeId) : 'No Office Assigned'}</Text>}
          <Text style={styles.heading}>2. Select an active Office</Text>
          {current ? <Text style={styles.caption}>Already assigned to {officeName(current.officeId)}. Select a different active Office to reassign.</Text> : null}
          {items && !eligibleOffices.length ? <Text>{current ? 'No other active Offices are available in the returned list.' : 'No active Offices are available in the returned list.'}</Text> : null}
          {items ? availableOffices.map((item) => <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected: item.id === officeId, disabled: busy || occupied(item.id) }} disabled={busy || occupied(item.id)} style={styles.choice} onPress={() => { if (!occupied(item.id)) { setOfficeId(item.id); setConfirm(null); } }}>
            <Text style={styles.body}>{item.id === officeId ? '✓ ' : ''}{item.name}{occupied(item.id) ? ' · Occupied — end its current assignment first' : ' · Available'}</Text>
          </Pressable>) : null}
          <View style={styles.actions}>
            <ActionButton label={current ? 'Reassign Office' : 'Assign Office'} disabled={busy || !canAssign} onPress={() => setConfirm('assign')} variant="secondary" />
            {current ? <ActionButton label="End assignment" disabled={busy} onPress={() => setConfirm('end')} variant="secondary" /> : null}
          </View>
          {confirm ? <View accessibilityRole="alert" style={styles.card}>
            <Text style={styles.body}>{confirm === 'end' ? 'End the current assignment for ' + manager?.name + '?' : 'Assign ' + manager?.name + ' to ' + officeName(officeId) + '? Any previous active assignment will end.'}</Text>
            <View style={styles.actions}><ActionButton label={busy ? 'Working…' : 'Confirm'} disabled={busy} onPress={() => void submit()} variant="secondary" />
              <ActionButton label="Cancel" disabled={busy} onPress={() => setConfirm(null)} variant="secondary" /></View>
          </View> : null}
          <Text style={styles.heading}>Assignment history</Text>
          {items?.length === 0 ? <Text style={styles.body}>No assignment history is available for this Manager.</Text> : null}
          {items?.map((item) => <View key={item.id} style={styles.choice}><Text style={styles.body}>{officeName(item.officeId)}</Text><StatusBadge label={item.status} tone={item.status === 'active' ? 'success' : 'neutral'} /><Text selectable style={styles.caption}>{new Date(item.assignedAt).toLocaleString()} · Assigning Admin ID: {item.assignedBy}</Text>
            {item.endedAt ? <Text style={styles.caption}>Ended {new Date(item.endedAt).toLocaleString()} · {item.endReason?.replaceAll('_', ' ')} · {item.endedBy}</Text> : null}</View>)}
          {items?.length === 0 ? <Text>No assignment history.</Text> : null}
        </View> : null}
        <Text style={styles.caption}>Lists are bounded to 100 records. Office assignments do not grant knowledge approval, concern routing, or Office administration.</Text>
      </>}
    </ScrollView>
  </View>;
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Brand.canvas }, rail: { backgroundColor: '#151E3D', padding: 16, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14 },
  logo: { width: 32, height: 32 }, brand: { color: Brand.surface, ...Typography.button },
  content: { padding: 20, maxWidth: 1100, width: '100%', alignSelf: 'center', gap: 14 }, title: { color: Brand.navy, ...Typography.pageTitle },
  body: { color: Brand.ink, ...Typography.body }, heading: { color: Brand.navy, ...Typography.cardHeading, marginVertical: 12 },
  caption: { color: Brand.muted, ...Typography.caption }, error: { color: Brand.error, ...Typography.body },
  card: { padding: 16, borderWidth: 1, borderColor: Brand.line, borderRadius: 12, backgroundColor: Brand.surface },
  choice: { minHeight: 44, padding: 10, borderBottomWidth: 1, borderBottomColor: Brand.line },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
});
