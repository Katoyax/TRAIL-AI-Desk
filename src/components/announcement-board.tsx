import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { AppText as Text } from './app-text';
import { DeskIcon } from './desk-icon';
import { SourceCard } from './source-card';
import { ActionButton } from './ui-controls';
import { Brand, DeskControl } from '../constants/brand';
import { Typography } from '../constants/typography';
import { announcementTopic } from '../services/announcements';
import type { KnowledgeSource } from '../services/knowledge';

type BoardProps = { entries: KnowledgeSource[]; loading: boolean; error: string; demo?: boolean; onRefresh: () => void };

// Formats saved issue dates without changing the Philippine calendar day.
function issueDate(value?: string) {
  if (!value || !Number.isFinite(Date.parse(value))) return 'Date not recorded';
  return new Date(value).toLocaleDateString('en-PH', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', year: 'numeric' });
}

// Shows manually authored published announcements using the owner's compact card design.
export default function AnnouncementBoard({ entries, loading, error, demo, onRefresh }: BoardProps) {
  const { width } = useWindowDimensions();
  const narrow = width < 650;
  const [search, setSearch] = useState('');
  const [month, setMonth] = useState('');
  const [monthMenu, setMonthMenu] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const months = [...new Set(entries.map((entry) => entry.dateIssued?.slice(0, 7)).filter((value): value is string => Boolean(value && /^\d{4}-\d{2}$/.test(value))))].sort().reverse();
  const query = search.trim().toLowerCase();
  const visible = entries.filter((entry) => (!month || entry.dateIssued?.startsWith(month)) &&
    (!query || `${entry.title} ${entry.content || ''} ${entry.office || entry.issuingOffice || ''} ${announcementTopic(entry.announcementTopic).label}`.toLowerCase().includes(query)));
  // Details always come from the current visible response, never a retained private/stale snapshot.
  const selected = !loading && !error ? visible.find((entry) => entry.id === selectedId) : undefined;
  const monthLabel = (value: string) => value ? new Date(value + '-01T00:00:00Z').toLocaleDateString('en-PH', { timeZone: 'UTC', month: 'long', year: 'numeric' }) : 'All months';

  return <View>
    <Text accessibilityRole="header" style={[styles.heading, narrow && styles.headingSmall]}>OFFICIAL ANNOUNCEMENTS</Text>
    <Text style={styles.description}>Read published Office announcements within their Philippine effective dates. This list may not include every university update.</Text>
    {demo ? <Text style={styles.notice}>Demo workspace. Sample information is not official university guidance.</Text> : null}
    <View style={[styles.toolbar, narrow && styles.toolbarNarrow]}>
      <View style={styles.searchBox}>
        <DeskIcon name="search" color={Brand.muted} size={19} />
        <TextInput accessibilityLabel="Search announcements" placeholder="Search announcements (e.g. enrollment, seminar, scholarship)" placeholderTextColor={Brand.muted} value={search} onChangeText={(value) => { setSearch(value); setSelectedId(null); }} style={styles.searchInput} />
      </View>
      <View style={styles.monthControl}>
        <Text style={styles.monthLabel}>Issue month</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Filter announcements by issue month" accessibilityState={{ expanded: monthMenu }} onPress={() => setMonthMenu((value) => !value)} style={styles.monthButton}><Text style={styles.monthText}>{monthLabel(month)}</Text><Text style={styles.monthText}>⌄</Text></Pressable>
      </View>
    </View>
    {monthMenu ? <ScrollView style={styles.monthMenu}>
      {['', ...months].map((value) => <Pressable key={value || 'all'} accessibilityRole="radio" accessibilityLabel={monthLabel(value)} accessibilityState={{ checked: month === value }} onPress={() => { setMonth(value); setMonthMenu(false); setSelectedId(null); }} style={[styles.monthOption, month === value && styles.monthSelected]}><Text style={styles.monthText}>{monthLabel(value)}</Text></Pressable>)}
    </ScrollView> : null}
    <View style={styles.listHeading}><Text accessibilityLiveRegion="polite" style={styles.count}>{loading ? 'Loading announcements…' : `${visible.length} announcement${visible.length === 1 ? '' : 's'}`}</Text><ActionButton label="Refresh announcements" variant="secondary" disabled={loading || demo} onPress={() => { setSelectedId(null); onRefresh(); }} /></View>
    {loading ? <View style={styles.state}><ActivityIndicator accessibilityLabel="Loading announcements" color={Brand.blue} /></View> : error ? <View style={styles.state}><Text accessibilityRole="alert" style={styles.error}>{error}</Text><ActionButton label="Try again" onPress={onRefresh} variant="secondary" /></View> : visible.length === 0 ? <View style={styles.state}>
      <Text style={styles.emptyTitle}>{entries.length ? 'No announcements match these filters' : 'No current published announcements available'}</Text>
      <Text style={styles.description}>{entries.length ? 'Try another search or choose All months.' : 'An empty list does not confirm that no university announcement exists. Check official university channels for other updates.'}</Text>
    </View> : visible.map((entry, index) => {
      const topic = announcementTopic(entry.announcementTopic);
      return <View key={entry.id} style={[styles.card, index === 0 && styles.highlighted, narrow && styles.cardNarrow]}>
        <View style={styles.cardIcon}><DeskIcon name={topic.icon} size={38} color="#171A29" /></View>
        <View style={styles.cardContent}>
          <Text accessibilityRole="header" style={styles.cardTitle}>{entry.title}</Text>
          <View style={[styles.topic, { backgroundColor: topic.background }]}><Text style={[styles.topicText, { color: topic.color }]}>{topic.label}</Text></View>
          <Text numberOfLines={2} style={styles.summary}>{entry.content}</Text>
        </View>
        <View style={[styles.cardActions, narrow && styles.cardActionsNarrow]}>
          <View style={styles.dateRow}><DeskIcon name="calendar" size={14} color={Brand.muted} /><Text style={styles.date}>{issueDate(entry.dateIssued)}</Text></View>
          <Pressable accessibilityRole="button" accessibilityLabel={`View details: ${entry.title}`} onPress={() => setSelectedId(entry.id)} style={({ pressed }) => [styles.detailsButton, pressed && styles.pressed]}><Text style={styles.detailsText}>View Details</Text></Pressable>
        </View>
      </View>;
    })}
    <Modal visible={Boolean(selected)} transparent animationType="fade" onRequestClose={() => setSelectedId(null)}>
      {selected ? <View style={styles.modalBackdrop}>
        <View accessibilityViewIsModal accessibilityLabel="Announcement details" style={styles.detailPanel}>
          <View style={styles.detailHeading}><Text accessibilityRole="header" style={styles.detailTitle}>{selected.title}</Text><ActionButton label="Close announcement details" variant="secondary" onPress={() => setSelectedId(null)} /></View>
          <ScrollView contentContainerStyle={styles.detailContent}>
            <Text style={styles.description}>Issued by {selected.issuingOffice || selected.office || 'Office not recorded'} · {issueDate(selected.dateIssued)}</Text>
            <Text style={styles.description}>Effective {selected.effectiveFrom || 'Not recorded'} through {selected.effectiveTo || 'Not recorded'} (Asia/Manila)</Text>
            <Text selectable style={styles.message}>{selected.content}</Text>
            <SourceCard source={selected} />
          </ScrollView>
        </View>
      </View> : null}
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  heading: { ...Typography.pageTitle, color: '#181A3B', fontWeight: '800', letterSpacing: 0.4, marginBottom: 8 },
  headingSmall: { fontSize: 23, lineHeight: 31 }, description: { ...Typography.body, color: Brand.muted, marginBottom: 12 },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 18, marginBottom: 10 }, toolbarNarrow: { flexDirection: 'column', alignItems: 'stretch' },
  searchBox: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#EFEFEF', borderRadius: 12, paddingHorizontal: 12 },
  searchInput: { ...Typography.label, color: Brand.ink, flex: 1, minWidth: 0, minHeight: 46, paddingVertical: 10 },
  monthControl: { flexDirection: 'row', alignItems: 'center', gap: 10 }, monthLabel: { ...Typography.label, color: Brand.muted },
  monthButton: { minHeight: 46, minWidth: 158, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, backgroundColor: '#EFEFEF', borderRadius: 12, paddingHorizontal: 12 }, monthText: { ...Typography.label, color: Brand.ink },
  monthMenu: { maxHeight: 230, borderWidth: 1, borderColor: Brand.line, borderRadius: 12, marginBottom: 10 }, monthOption: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 10 }, monthSelected: { backgroundColor: Brand.pale },
  listHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 16 }, count: { ...Typography.caption, color: Brand.muted },
  card: { borderWidth: 2, borderColor: '#00A8EF', borderRadius: 12, backgroundColor: '#F1F3F5', padding: 16, marginBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 16 },
  highlighted: { backgroundColor: '#FFF89F', borderColor: '#E7D700' }, cardNarrow: { flexWrap: 'wrap', gap: 12 },
  cardIcon: { width: 48, alignItems: 'center' }, cardContent: { flex: 1, minWidth: 160 }, cardTitle: { ...Typography.cardHeading, color: '#181A3B', marginBottom: 6 },
  topic: { alignSelf: 'flex-start', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 3, marginBottom: 8 }, topicText: { ...Typography.caption, fontWeight: '700' }, summary: { ...Typography.label, color: Brand.muted },
  cardActions: { alignSelf: 'stretch', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, maxWidth: 160 }, cardActionsNarrow: { width: '100%', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', paddingLeft: 60 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 6 }, date: { ...Typography.caption, color: Brand.muted },
  detailsButton: { minHeight: DeskControl.minimum, paddingHorizontal: 18, paddingVertical: 11, borderRadius: 22, backgroundColor: '#FF9D00', justifyContent: 'center', alignItems: 'center' }, detailsText: { ...Typography.label, color: '#22252D', fontWeight: '700' },
  state: { padding: 24, gap: 14, borderWidth: 1, borderColor: Brand.line, borderRadius: 12, backgroundColor: Brand.canvas }, emptyTitle: { ...Typography.cardHeading, color: Brand.ink }, error: { ...Typography.body, color: Brand.error }, notice: { ...Typography.label, padding: 14, color: Brand.warning, backgroundColor: Brand.goldPale, borderRadius: 10 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: 16 }, detailPanel: { width: '100%', maxWidth: 780, maxHeight: '90%', borderRadius: 18, backgroundColor: Brand.surface, overflow: 'hidden' },
  detailHeading: { padding: 20, borderBottomWidth: 1, borderBottomColor: Brand.line, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14 }, detailTitle: { ...Typography.cardHeading, color: Brand.navy, flex: 1, minWidth: 180 }, detailContent: { padding: 20, gap: 12 }, message: { ...Typography.body, color: Brand.ink, marginVertical: 12 },
  pressed: { opacity: DeskControl.pressedOpacity },
});
