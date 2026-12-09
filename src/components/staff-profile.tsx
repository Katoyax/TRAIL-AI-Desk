import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AppText as Text } from './app-text';
import { Brand } from '../constants/brand';
import { Typography } from '../constants/typography';

type StaffProfileProps = {
  name: string;
  email: string;
  account: 'Administrator' | 'Knowledge-Base Manager';
  office?: string;
};

// Matches the Student profile card using only the current staff account's display fields.
export default function StaffProfile({ name, email, account, office }: StaffProfileProps) {
  const narrow = useWindowDimensions().width < 600;
  const displayName = name.trim() || account;
  const initials = displayName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.page, narrow && styles.pageSmall]}>
    <Text style={styles.eyebrow}>YOUR WORKSPACE</Text>
    <Text accessibilityRole="header" style={styles.title}>My Profile</Text>
    <Text style={styles.description}>The account you’re using to manage TRAIL.</Text>
    <View style={styles.card}>
      <View accessibilityLabel={`${displayName} initials`} style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View>
      <Text style={styles.label}>NAME</Text>
      <Text selectable style={styles.value}>{displayName}</Text>
      <Text style={styles.label}>EMAIL</Text>
      <Text selectable style={styles.value}>{email.trim() || 'Not provided'}</Text>
      <Text style={styles.label}>ACCOUNT</Text>
      <Text style={styles.value}>{account}</Text>
      {office !== undefined && <><Text style={styles.label}>ASSIGNED OFFICE</Text><Text style={styles.value} accessibilityLiveRegion="polite">{office}</Text></>}
      <Text style={styles.description}>{account === 'Knowledge-Base Manager' ? 'Contact the Admin for account or Office assignment changes.' : 'These are your current signed-in account details.'}</Text>
    </View>
  </ScrollView>;
}

const styles = StyleSheet.create({
  page: { width: '100%', maxWidth: 820, alignSelf: 'center', padding: 40, paddingTop: 48 },
  pageSmall: { padding: 20, paddingTop: 30 },
  eyebrow: { color: Brand.blue, fontSize: 10, fontWeight: '700', letterSpacing: 1.5, marginBottom: 12 },
  title: { color: Brand.navy, ...Typography.sectionHeading },
  description: { color: Brand.muted, fontSize: 14, lineHeight: 23, marginTop: 12, marginBottom: 22 },
  card: { padding: 26, backgroundColor: Brand.surface, borderWidth: 1, borderColor: Brand.line, borderRadius: 18 },
  avatar: { width: 60, height: 60, borderRadius: 30, backgroundColor: Brand.pale, justifyContent: 'center', alignItems: 'center', marginBottom: 13 },
  avatarText: { color: Brand.navy, fontSize: 20, fontWeight: '700' },
  label: { color: Brand.muted, fontSize: 10, fontWeight: '600', letterSpacing: 1, marginTop: 20, marginBottom: 7 },
  value: { color: Brand.ink, fontSize: 16, lineHeight: 25 },
});
