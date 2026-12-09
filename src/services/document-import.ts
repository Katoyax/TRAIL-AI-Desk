import { Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';

export type KnowledgeDocumentUpload = { filename: string; mimeType: string; data: string };
export const knowledgeDocumentLimit = 5 * 1024 * 1024;
const docxMime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

// Converts a browser-selected file to base64 without fetching any document URL.
function readBrowserDocument(file: globalThis.File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('The selected file could not be read. Please select it again.'));
    reader.onabort = () => reject(new Error('File reading was cancelled.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result.split(',')[1] : undefined;
      if (!result) reject(new Error('The selected document is empty or unreadable.'));
      else resolve(result);
    };
    reader.readAsDataURL(file);
  });
}

// Opens the system picker and reads one bounded PDF/DOCX using the Expo v57 File API on native.
export async function pickKnowledgeDocument(): Promise<KnowledgeDocumentUpload | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/pdf', docxMime], multiple: false, copyToCacheDirectory: true, base64: false,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset || !asset.name || asset.name.length > 200) throw new Error('Choose a document with a filename of up to 200 characters.');
  const mimeType = /\.pdf$/i.test(asset.name) ? 'application/pdf' : /\.docx$/i.test(asset.name) ? docxMime : null;
  if (!mimeType) throw new Error('Choose a PDF or Word (.docx) file. Convert older .doc files to .docx first.');
  if (asset.mimeType && asset.mimeType !== 'application/octet-stream' && asset.mimeType !== mimeType) throw new Error('The document type does not match its filename.');
  if ((asset.size ?? asset.file?.size ?? 0) > knowledgeDocumentLimit) throw new Error('Documents must be 5 MiB or smaller.');
  let data: string;
  if (Platform.OS === 'web') {
    if (!asset.file) throw new Error('This browser did not provide a readable file. Please select it again.');
    data = await readBrowserDocument(asset.file);
  } else {
    const { File, Paths } = await import('expo-file-system');
    const file = new File(asset.uri);
    try {
      if (file.size > knowledgeDocumentLimit) throw new Error('Documents must be 5 MiB or smaller.');
      data = await file.base64();
    } finally {
      // Delete only the picker copy inside this application's cache, never an original document.
      const cacheRoot = Paths.cache.uri.endsWith('/') ? Paths.cache.uri : Paths.cache.uri + '/';
      const hasTraversal = /(?:\/|%2f|%5c)(?:\.|%2e){1,2}(?:\/|%2f|%5c|$)/i.test(file.uri);
      if (file.uri.startsWith(cacheRoot) && !hasTraversal) {
        try { file.delete(); } catch { /* Cache cleanup must not hide a successful read or its original error. */ }
      }
    }
  }
  if (!data || data.length > Math.ceil(knowledgeDocumentLimit / 3) * 4) throw new Error('The document is empty or exceeds 5 MiB.');
  return { filename: asset.name, mimeType, data };
}
