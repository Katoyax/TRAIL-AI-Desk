import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AppText as Text } from './app-text';
import { DeskIcon } from './desk-icon';
import { SourceCard } from './source-card';
import { ActionButton, FormField } from './ui-controls';
import { Brand, DeskControl, DeskRadius } from '../constants/brand';
import { Typography } from '../constants/typography';
import type { KnowledgeSource } from '../services/knowledge';
import { informationDate, knowledgeContentType, universityCategories, universityCategory } from '../services/university-information';

type BoardProps = { entries: KnowledgeSource[]; loading: boolean; error: string; demo?: boolean; onRefresh: () => void };

// Presents eligible university knowledge as searchable cards and current-response-only source details.
export default function UniversityInformationBoard({ entries, loading, error, demo, onRefresh }: BoardProps) {
  const wide = useWindowDimensions().width >= 1100;
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [selection, setSelection] = useState<KnowledgeSource | null>(null);
  const query = search.trim().toLowerCase();
  const eligible = entries.filter((entry) => knowledgeContentType(entry) === 'university_information' && universityCategory(entry.category) && entry.isActive !== false &&
    (demo ? entry.demo || entry.dataStatus === 'demo_unverified' : entry.dataStatus === 'verified' && entry.verificationStatus === 'verified'));
  const visible = eligible.filter((entry) => (!category || universityCategory(entry.category)?.value === category) &&
    (!query || `${entry.title} ${entry.content || ''} ${entry.issuingOffice || entry.office || ''} ${universityCategory(entry.category)?.label || ''}`.toLowerCase().includes(query)))
    .sort((left, right) => informationDate(right).timestamp - informationDate(left).timestamp || left.title.localeCompare(right.title) || left.id.localeCompare(right.id));
  // An updated response, filter, refresh or revoked entry cannot retain a stale details snapshot.
  const selected = !loading && !error && selection ? visible.find((entry) => entry === selection) : undefined;

  return <View>
    <Text style={styles.eyebrow}>YOUR CAMPUS GUIDE</Text>
    <Text accessibilityRole="header" style={styles.heading}>UNIVERSITY INFORMATION</Text>
    <Text style={styles.description}>Explore university information, policies, service procedures and requirements. Open an entry to read its full text and official reference.</Text>
    {demo && <Text style={styles.notice}>Demo mode · Sample entries are unverified and are not official university guidance.</Text>}
    <View style={styles.searchPanel}>
      <FormField label="Search university information" placeholder="Search a topic, service or issuing Office" value={search} onChangeText={(value) => { setSearch(value); setSelection(null); }} />
      <View style={styles.filters}>
        {[{ value: '', label: 'All information' }, ...universityCategories].map((item) => <Pressable key={item.value} accessibilityRole="radio" accessibilityLabel={`Category: ${item.label}`} accessibilityState={{ checked: category === item.value }} onPress={() => { setCategory(item.value); setSelection(null); }} style={({ pressed }) => [styles.filter, category === item.value && styles.filterSelected, pressed && styles.pressed]}>
          <Text style={[styles.filterText, category === item.value && styles.filterTextSelected]}>{item.label}</Text>
        </Pressable>)}
      </View>
    </View>
    <View style={styles.listHeading}>
      <Text accessibilityLiveRegion="polite" style={styles.count}>{loading ? 'Loading university information…' : error ? 'Information unavailable' : `${visible.length} entr${visible.length === 1 ? 'y' : 'ies'} shown`}</Text>
      <ActionButton label="Refresh information" variant="secondary" disabled={loading || demo} onPress={() => { setSelection(null); onRefresh(); }} />
    </View>
    {loading ? <View style={styles.state}><ActivityIndicator color={Brand.blue} accessibilityLabel="Loading university information" /><Text style={styles.description}>Loading published information…</Text></View> : error ? <View style={styles.state}>
      <Text style={styles.cardTitle}>Information is unavailable</Text><Text accessibilityRole="alert" style={styles.error}>{error}</Text><ActionButton label="Try again" variant="secondary" onPress={() => { setSelection(null); onRefresh(); }} />
    </View> : visible.length === 0 ? <View style={styles.state}>
      <DeskIcon name="university" color={Brand.blue} size={32} />
      <Text style={styles.cardTitle}>{eligible.length ? 'No information matches your search' : demo ? 'No sample entries available' : 'No published university information available'}</Text>
      <Text style={styles.description}>{eligible.length ? 'Try another search or choose All information.' : 'Entries will appear when eligible information is available. Check official university channels for current guidance.'}</Text>
      {Boolean(query || category) && <ActionButton label="Clear search and filters" variant="secondary" onPress={() => { setSearch(''); setCategory(''); setSelection(null); }} />}
    </View> : <View style={styles.grid}>{visible.map((entry) => {
      const topic = universityCategory(entry.category)!;
      const date = informationDate(entry);
      return <View key={entry.id} style={[styles.card, wide && styles.wideCard]}>
        <View style={styles.cardHeading}><View style={styles.icon}><DeskIcon name={topic.icon} size={24} color={Brand.blue} /></View><Text style={styles.category}>{topic.label}</Text></View>
        <Text accessibilityRole="header" style={styles.cardTitle}>{entry.title}</Text>
        <Text numberOfLines={3} style={styles.summary}>{entry.content?.trim().replace(/\s+/g, ' ').slice(0, 220) || 'Open this entry to inspect its official source.'}</Text>
        <View style={styles.cardMeta}><Text style={styles.office}>{entry.issuingOffice || entry.office || 'Issuing Office not recorded'}</Text><Text style={styles.date}>{date.timestamp ? `${date.label} ${date.text}` : date.text}</Text></View>
        <ActionButton label="View details" accessibilityLabel={`View information: ${entry.title}`} variant="secondary" onPress={() => setSelection(entry)} />
      </View>;
    })}</View>}
    <Text style={styles.footer}>Confirm time-sensitive requirements with the issuing Office. Announcements are available in Official Announcements.</Text>
    <Modal visible={Boolean(selected)} transparent animationType="fade" onRequestClose={() => setSelection(null)}>
      <View style={styles.modalLayer}>
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss information details" style={styles.backdrop} onPress={() => setSelection(null)} />
        <View accessibilityViewIsModal style={styles.modal}>
          <View style={styles.modalHeader}><Text accessibilityRole="header" style={styles.modalTitle}>Information details</Text><ActionButton label="Close details" variant="secondary" onPress={() => setSelection(null)} /></View>
          <ScrollView contentContainerStyle={styles.modalContent}>
            {selected && <>
              <Text style={styles.category}>{universityCategory(selected.category)?.label}</Text>
              <Text accessibilityRole="header" style={styles.heading}>{selected.title}</Text>
              <Text style={styles.office}>{selected.issuingOffice || selected.office || 'Issuing Office not recorded'}</Text>
              {demo && <Text style={styles.notice}>DEMO / UNVERIFIED</Text>}
              <Text selectable style={styles.fullText}>{selected.content || 'No text was supplied. Inspect the official reference below.'}</Text>
              <SourceCard source={selected} />
            </>}
          </ScrollView>
        </View>
      </View>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  eyebrow: { ...Typography.caption, color: Brand.blue, fontWeight: '800', letterSpacing: 1, marginBottom: 8 },
  heading: { ...Typography.pageTitle, color: Brand.sidebar, fontWeight: '800', flexShrink: 1 },
  description: { ...Typography.body, color: Brand.muted, marginTop: 10, maxWidth: 780 },
  notice: { ...Typography.label, color: Brand.warning, backgroundColor: Brand.goldPale, borderRadius: DeskRadius.input, padding: 16, marginTop: 16 },
  searchPanel: { marginTop: 24, padding: 18, backgroundColor: Brand.canvas, borderRadius: DeskRadius.panel, gap: 12 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, filter: { minHeight: DeskControl.minimum, paddingVertical: 12, paddingHorizontal: 16, borderWidth: 1, borderColor: Brand.line, borderRadius: DeskRadius.pill, backgroundColor: Brand.surface, justifyContent: 'center' },
  filterSelected: { borderColor: Brand.navy, backgroundColor: Brand.navy }, filterText: { ...Typography.label, color: Brand.muted }, filterTextSelected: { color: Brand.surface, fontWeight: '700' },
  listHeading: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginVertical: 20 }, count: { ...Typography.label, color: Brand.muted },
  state: { backgroundColor: Brand.canvas, borderWidth: 1, borderColor: Brand.line, borderRadius: DeskRadius.panel, padding: 24, gap: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 }, card: { width: '100%', minWidth: 0, padding: 22, borderWidth: 1, borderColor: Brand.line, borderRadius: DeskRadius.panel, backgroundColor: Brand.surface, gap: 14 }, wideCard: { width: '48%', flexGrow: 1, flexBasis: '46%' },
  cardHeading: { flexDirection: 'row', alignItems: 'center', gap: 12 }, icon: { width: 44, height: 44, borderRadius: 12, backgroundColor: Brand.pale, alignItems: 'center', justifyContent: 'center' },
  category: { ...Typography.label, color: Brand.blue, fontWeight: '700' }, cardTitle: { ...Typography.cardHeading, color: Brand.navy, fontWeight: '700' },
  summary: { ...Typography.body, color: Brand.muted, flexGrow: 1 }, cardMeta: { borderTopWidth: 1, borderTopColor: Brand.line, paddingTop: 14, gap: 6 }, office: { ...Typography.label, color: Brand.ink }, date: { ...Typography.caption, color: Brand.muted },
  footer: { ...Typography.caption, color: Brand.muted, marginTop: 24 }, error: { ...Typography.body, color: Brand.error }, pressed: { opacity: DeskControl.pressedOpacity },
  modalLayer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 }, backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0,0,0,0.5)' },
  modal: { width: '100%', maxWidth: 820, maxHeight: '90%', backgroundColor: Brand.surface, borderRadius: DeskRadius.panel, overflow: 'hidden' }, modalHeader: { padding: 18, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: Brand.line },
  modalTitle: { ...Typography.cardHeading, color: Brand.navy, flex: 1, minWidth: 160 }, modalContent: { padding: 24, gap: 16 }, fullText: { ...Typography.body, color: Brand.ink },
});
