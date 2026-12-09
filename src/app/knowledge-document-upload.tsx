import { Redirect } from 'expo-router';

// Sends older upload bookmarks to the single Knowledge Base workspace.
export default function KnowledgeDocumentUploadScreen() {
  return <Redirect href="/knowledge-source-management" />;
}
