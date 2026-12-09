import { Stack, usePathname } from 'expo-router';
import Head from 'expo-router/head';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { ActionButton } from '../components/ui-controls';
import { AppText } from '../components/app-text';
import { Brand } from '../constants/brand';
import { Typography } from '../constants/typography';
import '../global.css';
import { restoreSession, signOut, useSession, useSessionRestoration } from '../services/auth';

export default function RootLayout() {
  const session = useSession();
  const restoration = useSessionRestoration();
  const pathname = usePathname();
  useEffect(() => { void restoreSession(); }, []);
  useEffect(() => {
    if (!session?.expiresAt) return;
    const remaining = new Date(session.expiresAt).getTime() - Date.now();
    if (remaining <= 0) { signOut(); return; }
    const timer = setTimeout(signOut, remaining);
    return () => clearTimeout(timer);
  }, [session]);
  // Do not mount protected navigation using an unverified browser credential.
  if (restoration !== 'ready') return (
    <View style={styles.restoration}>
      {restoration === 'loading' ? <ActivityIndicator accessibilityLabel="Verifying session" color={Brand.blue} /> : null}
      {restoration === 'error' ? <AppText accessibilityRole="alert" style={styles.message}>Your session could not be verified. Check your connection and try again.</AppText> : null}
      {restoration === 'error' ? <>
        <ActionButton label="Try again" onPress={() => void restoreSession()} />
        <ActionButton label="Clear session and sign in" onPress={signOut} variant="secondary" />
      </> : null}
    </View>
  );
  return (
    <>
      <Head>
        <title>TRAIL AI Desk | USTP</title>
        <meta name="description" content="Your USTP university information companion. Be certain. Choose TRAIL." />
      </Head>
      <StatusBar style={['/dashboard', '/ai-desk', '/information', '/ticket', '/admin-dashboard', '/admin-profile', '/admin-activity-logs', '/student-management', '/staff-management', '/password-requests', '/office-management', '/office-assignments', '/kb-manager-dashboard', '/knowledge-source-management', '/knowledge-document-upload', '/kb-announcements', '/kb-university-information', '/kb-concerns'].includes(pathname) ? 'dark' : 'light'} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="staff-login" />
        <Stack.Screen name="forgot-password" />
        <Stack.Screen name="reset-password" />
        <Stack.Protected guard={Boolean(
          session &&
          !session.demo &&
          session.user.mustChangePassword &&
          ['student', 'knowledge_manager'].includes(session.user.role)
        )}>
          <Stack.Screen name="change-initial-password" />
        </Stack.Protected>
        <Stack.Protected guard={Boolean(
          session?.user.role === 'student' &&
          (!session.user.mustChangePassword || session.demo)
        )}>
          <Stack.Screen name="dashboard" />
          <Stack.Screen name="ai-desk" />
          <Stack.Screen name="information" />
          <Stack.Screen name="ticket" />
          <Stack.Screen name="explore" />
        </Stack.Protected>
        <Stack.Protected guard={session?.user.role === 'admin' && !session.demo}>
          <Stack.Screen name="admin" />
          <Stack.Screen name="admin-dashboard" />
          <Stack.Screen name="admin-profile" />
          <Stack.Screen name="admin-activity-logs" />
          <Stack.Screen name="student-management" />
          <Stack.Screen name="password-requests" />
          <Stack.Screen name="staff-management" />
          <Stack.Screen name="office-management" />
          <Stack.Screen name="office-assignments" />
        </Stack.Protected>
        <Stack.Protected guard={Boolean(
          session?.user.role === 'knowledge_manager' &&
          !session.demo &&
          !session.user.mustChangePassword
        )}>
          <Stack.Screen name="kb-manager-dashboard" />
          <Stack.Screen name="knowledge-source-management" />
          <Stack.Screen name="knowledge-document-upload" />
          <Stack.Screen name="kb-announcements" />
          <Stack.Screen name="kb-university-information" />
          <Stack.Screen name="kb-concerns" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

const styles = StyleSheet.create({
  restoration: { flex: 1, backgroundColor: Brand.canvas, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 16 },
  message: { color: Brand.ink, textAlign: 'center', ...Typography.body },
});
