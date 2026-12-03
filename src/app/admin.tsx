import { Redirect } from 'expo-router';

// Sends legacy Admin knowledge bookmarks to the supported account workspace.
export default function LegacyAdminRoute() {
  return <Redirect href="/admin-dashboard" />;
}
