import OfficeContentWorkspace from '../components/office-content-workspace';

// Reuses the Office-scoped announcement editor without changing its persistence or publication rules.
export default function KbmAnnouncementsScreen() {
  return <OfficeContentWorkspace initialView="announcements" />;
}
