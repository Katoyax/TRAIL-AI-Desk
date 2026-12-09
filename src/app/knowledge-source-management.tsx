import OfficeContentWorkspace from '../components/office-content-workspace';

// Opens knowledge management without mixing announcements into its list or editor.
export default function KnowledgeSourceManagementScreen() {
  return <OfficeContentWorkspace initialView="knowledge" />;
}
