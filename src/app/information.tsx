import { Typography } from '../constants/typography';
import { useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { AppText as Text } from '../components/app-text';
import { demoKnowledge } from '../data/demo-knowledge';
import { SourceCard } from '../components/source-card';
import { Brand } from '../constants/brand';
import { getSession, useSession } from '../services/auth';
import { listKnowledge, KnowledgeSource } from '../services/knowledge';
import { announcementIsCurrent, nextManilaDayDelay } from '../services/announcements';
import AnnouncementBoard from '../components/announcement-board';
import UniversityInformationBoard from '../components/university-information-board';
import { universityCategory } from '../services/university-information';
import StudentResourceLayout from '../components/student-resource-layout';

const sections: { title: string; category?: string; description: string }[] = [
  { title: 'University information', category: 'University information', description: 'Explore general campus information from the TRAIL knowledge desk.' },
  { title: 'Offices', category: 'Offices', description: 'Find office services, locations, and reviewed contact details.' },
  { title: 'Procedures & requirements', category: 'Procedures', description: 'Find the steps and requirements for university services.' },
  { title: 'Academic calendar', category: 'Academic calendar', description: 'Check reviewed university dates and holidays. Confirm time-sensitive changes with official channels.' },
  { title: 'Official announcements', category: 'Announcements', description: 'Read announcements available in the reviewed knowledge collection. This list may not include every university update.' },
  { title: 'About / Help', description: 'Understand what TRAIL can help with and where to go for personal student information.' },
];

// Lists published information and date-eligible announcements without trusting an earlier session's response.
export default function InformationScreen() {
  const session = useSession();
  const focused = useIsFocused();
  const [response, setResponse] = useState({ key: '', entries: [] as KnowledgeSource[], error: '' });
  const [retry, setRetry] = useState(0);
  const [dayRevision, setDayRevision] = useState(0);
  const params = useLocalSearchParams<{ section?: string }>();
  const section = Array.isArray(params.section) ? params.section[0] : params.section;
  // A missing section must not match the Help item's intentionally absent category.
  const selected = (section ? sections.find((item) => item.category === section || item.title === section) : undefined) ?? sections[0];
  const announcements = selected.category === 'Announcements';
  const university = selected.category === 'University information';
  const token = session?.token;
  const requestKey = `${token || ''}:${selected.category || ''}:${retry}:${dayRevision}`;
  const loading = !session?.demo && Boolean(selected.category) && response.key !== requestKey;
  const error = response.key === requestKey ? response.error : '';
  const availableEntries: KnowledgeSource[] = session?.demo ? demoKnowledge.filter((item) => university ? universityCategory(item.category) : item.category === selected.category) : response.key === requestKey ? response.entries : [];
  const entries = availableEntries
    .filter((item) => !announcements || session?.demo || announcementIsCurrent(item))
    .sort((left, right) => announcements ? (right.dateIssued || '').localeCompare(left.dateIssued || '') || (right.lastUpdated || '').localeCompare(left.lastUpdated || '') : 0);

  // Refetch at Philippine midnight so a mounted list does not retain yesterday's expired entries.
  useEffect(() => {
    if (!announcements || !focused || session?.demo) return;
    const timer = setTimeout(() => setDayRevision((value) => value + 1), nextManilaDayDelay());
    return () => clearTimeout(timer);
  }, [announcements, focused, session?.demo, dayRevision]);

  useEffect(() => {
    if (session?.demo || !selected.category || !focused) return;
    const controller = new AbortController();
    listKnowledge(university ? undefined : selected.category, controller.signal, university ? 'university_information' : undefined)
      .then((items) => { if (!controller.signal.aborted && getSession()?.token === token) setResponse({ key: requestKey, entries: items, error: '' }); })
      .catch((cause) => { if (!controller.signal.aborted && getSession()?.token === token) setResponse({ key: requestKey, entries: [], error: cause instanceof Error ? cause.message : 'Could not load knowledge sources.' }); });
    return () => controller.abort();
  }, [selected.category, session?.demo, requestKey, focused, token, university]);

  return (
    <StudentResourceLayout title={selected.title} activeSection={selected.title}>
      {announcements ? <AnnouncementBoard entries={entries} loading={loading} error={error} demo={session?.demo} onRefresh={() => setRetry((value) => value + 1)} /> : university ? <UniversityInformationBoard entries={entries} loading={loading} error={error} demo={session?.demo} onRefresh={() => setRetry((value) => value + 1)} /> : <>
        <View style={styles.sectionHeading}>
          <Text accessibilityRole="header" style={styles.title}>{selected.title.toUpperCase()}</Text>
          <Text style={styles.description}>{selected.description}</Text>
        </View>
        {session?.demo && <View style={styles.notice}><Text style={styles.noticeTitle}>Demo mode · Sample information</Text><Text style={styles.noticeBody}>Sample records are unverified. Confirm requirements and updates with the appropriate USTP office.</Text></View>}
        {selected.title === 'About / Help' ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>What TRAIL can help with</Text>
            <Text style={styles.body}>TRAIL AI Desk guides students through general university information, office procedures, service requirements, policies, academic calendar dates, and official announcements. Supported answers include their sources for you to review.</Text>
            <View style={styles.divider} />
            <Text style={styles.cardTitle}>For your personal student information</Text>
            <Text style={styles.body}>TRAIL does not access personal grades, class schedules, student records, account details, or financial information. Use PRISMS or contact the appropriate university office for personal student information.</Text>
            <View style={styles.divider} />
            <Text style={styles.cardTitle}>{session?.demo ? 'About this demonstration' : 'Check the source'}</Text>
            <Text style={styles.body}>{session?.demo ? 'Demo records are sample data only. They are marked unverified and must not be treated as official USTP instructions.' : 'Source details show their review status, issuing office, and check dates when available. Confirm time-sensitive updates through official university channels. A missing announcement does not prove an event will not happen.'}</Text>
          </View>
        ) : loading ? (
          <View style={[styles.card, styles.loading]} accessibilityLiveRegion="polite"><ActivityIndicator accessibilityLabel="Loading knowledge sources" color={Brand.blue} /><Text style={[styles.body, styles.loadingText]}>Loading reviewed information…</Text></View>
        ) : error ? (
          <View style={styles.card}><Text style={styles.cardTitle}>Information is unavailable</Text><Text accessibilityRole="alert" style={styles.body}>{error}</Text><Pressable accessibilityRole="button" onPress={() => setRetry((value) => value + 1)} style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}><Text style={styles.retryText}>Try again</Text></Pressable></View>
        ) : entries.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{session?.demo ? 'No sample entries in this section' : 'No reviewed entries available'}</Text>
            <Text style={styles.body}>{session?.demo ? 'This demonstration does not include sample records for every section. Use official USTP channels for current information.' : 'This section has no reviewed information available. Check official USTP channels or contact the relevant university office for current information.'}</Text>
          </View>
        ) : entries.map((entry) => (
          <View key={entry.id} style={styles.card}>
            <Text style={styles.cardTitle}>{entry.title}</Text>
            {!!entry.content && <Text style={styles.body}>{entry.content}</Text>}
            <SourceCard source={entry} />
          </View>
        ))}
        <Text style={styles.footer}>Be certain. Choose TRAIL.</Text>
      </>}
    </StudentResourceLayout>
  );
}

const styles = StyleSheet.create({
  sectionHeading: { marginBottom: 18 },
  title: { ...Typography.pageTitle, color: '#181A3B', fontWeight: '800', letterSpacing: 0.4 },
  description: { color: Brand.muted, fontSize: 15, lineHeight: 23, marginTop: 8, maxWidth: 700 },
  card: { backgroundColor: Brand.surface, borderColor: Brand.line, borderWidth: 1, borderRadius: 18, padding: 22, marginBottom: 14 },
  cardTitle: { color: Brand.ink, marginBottom: 9, ...Typography.cardHeading },
  body: { color: Brand.muted, fontSize: 15, lineHeight: 24 },
  notice: { padding: 16, backgroundColor: Brand.goldPale, borderRadius: 12, marginBottom: 18, borderLeftWidth: 3, borderLeftColor: Brand.gold },
  noticeTitle: { color: Brand.warning, fontSize: 13, lineHeight: 20, fontWeight: '800' },
  noticeBody: { color: Brand.warning, fontSize: 12, lineHeight: 19, marginTop: 4 },
  divider: { height: 1, backgroundColor: Brand.line, marginVertical: 22 },
  loading: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  loadingText: { flex: 1 },
  retryButton: { alignSelf: 'flex-start', minHeight: 44, paddingVertical: 12, paddingHorizontal: 18, marginTop: 16, borderRadius: 10, backgroundColor: Brand.navy },
  retryText: { color: Brand.surface, fontSize: 14, lineHeight: 20, fontWeight: '800' },
  footer: { color: Brand.muted, fontSize: 12, textAlign: 'center', marginTop: 16 },
  pressed: { opacity: 0.85 },
});
