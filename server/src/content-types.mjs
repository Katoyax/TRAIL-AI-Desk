export const CONTENT_TYPES = ['knowledge', 'university_information'];
export const UNIVERSITY_CATEGORIES = ['University information', 'Policies', 'Procedures', 'Requirements'];

// Classifies older records without writing a migration; explicit types take precedence over category.
export function knowledgeContentType(record) {
  const category = String(record?.category || '').trim().toLowerCase();
  if (category === 'announcements') return 'announcement';
  if (record?.contentType !== undefined) return CONTENT_TYPES.includes(record.contentType) ? record.contentType : 'unknown';
  return UNIVERSITY_CATEGORIES.some((value) => value.toLowerCase() === category) ? 'university_information' : 'knowledge';
}
