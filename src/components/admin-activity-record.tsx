import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText as Text } from './app-text';
import { ActionButton } from './ui-controls';
import { Brand, DeskRadius } from '../constants/brand';
import { Typography } from '../constants/typography';
import { type AdminActivity } from '../services/activity-logs';

const actions: Record<string, string> = {
  'student.create': 'Create Student account', 'student.status': 'Set Student account status',
  'kb_manager.create': 'Create KB Manager account', 'kb_manager.status': 'Set KB Manager account status',
  'password.reset_email': 'Request password reset email', 'password.approve': 'Issue password assistance',
  'password.dismiss': 'Dismiss password request', 'office.create': 'Create university office',
  'office.update': 'Update office details', 'office.status': 'Set office status',
  'assignment.assign': 'Assign or reassign KB Manager', 'assignment.end': 'End office assignment',
};
const resultLabels = { success: 'Completed', rejected: 'Request rejected', unconfirmed: 'Unconfirmed' };
// Formats actual server timestamps in the campus timezone without changing the saved event time.
function localTime(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString('en-PH', { timeZone: 'Asia/Manila', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'Time unavailable';
}

// Displays read-only safe references; no account profiles, credentials, or submitted form content are requested.
export default function ActivityRecord({ item }: { item: AdminActivity }) {
  const [expanded, setExpanded] = useState(false);
  return <View style={styles.record}>
    <View style={styles.row}>
      <View style={styles.grow}><Text style={styles.recordTitle}>{actions[item.action] || 'Administrative action'}</Text><Text style={styles.muted}>{localTime(item.occurredAt)} · {item.actor.name}</Text></View>
      <Text style={[styles.badge, { color: item.outcome === 'success' ? Brand.success : item.outcome === 'rejected' ? Brand.error : Brand.warning }]}>{resultLabels[item.outcome] || 'Unconfirmed'}</Text>
    </View>
    <Text style={styles.body}>{item.target.type.replaceAll('_', ' ')} · {item.target.id ? 'Reference …' + item.target.id.slice(-8) : 'No confirmed target reference'}</Text>
    {typeof item.target.active === 'boolean' && <Text style={styles.muted}>Returned state: {item.target.active ? 'Active' : 'Inactive'}</Text>}
    {item.target.status && <Text style={styles.muted}>Returned status: {item.target.status}</Text>}
    <ActionButton label={expanded ? 'Hide details' : 'View details'} variant="secondary" onPress={() => setExpanded((value) => !value)} />
    {expanded && <View style={styles.details}>
      <Text selectable style={styles.muted}>Event reference: {item.id}</Text>
      <Text selectable style={styles.muted}>Admin reference: {item.actor.id}</Text>
      {item.target.id && <Text selectable style={styles.muted}>Target reference: {item.target.id}</Text>}
      {item.target.userId && <Text selectable style={styles.muted}>Manager reference: {item.target.userId}</Text>}
      {item.target.officeId && <Text selectable style={styles.muted}>Office reference: {item.target.officeId}</Text>}
      {item.completedAt && <Text style={styles.muted}>Result recorded: {localTime(item.completedAt)}</Text>}
      {item.responseStatus && <Text style={styles.muted}>Service result: {item.responseStatus}</Text>}
      {item.outcome === 'unconfirmed' && <Text style={styles.warning}>The final result was not confirmed. Inspect the affected record before repeating the action.</Text>}
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  grow: { flex: 1, minWidth: 200, gap: 6 },
  record: { borderWidth: 1, borderColor: Brand.line, borderRadius: DeskRadius.panel, padding: 20, marginBottom: 12, gap: 12, backgroundColor: Brand.surface },
  recordTitle: { ...Typography.cardHeading, color: Brand.navy, fontWeight: '700' },
  body: { ...Typography.body, color: Brand.ink }, muted: { ...Typography.label, color: Brand.muted },
  badge: { ...Typography.label, fontWeight: '700', backgroundColor: Brand.canvas, borderRadius: DeskRadius.pill, padding: 10 },
  details: { gap: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: Brand.line },
  warning: { ...Typography.body, color: Brand.warning },
});
