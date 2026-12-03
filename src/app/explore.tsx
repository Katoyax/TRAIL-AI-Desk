import { Redirect } from 'expo-router';

// Retires the starter tutorial while preserving the protected legacy route.
export default function ExploreRedirect() {
  return <Redirect href="/dashboard" />;
}
