import type { KnowledgeSource } from './knowledge';

export const universityCategories = [
  { value: 'University information', label: 'About USTP', description: 'University background and general campus information.', icon: 'university' },
  { value: 'Policies', label: 'Policies', description: 'Published university policies and guidelines.', icon: 'shield' },
  { value: 'Procedures', label: 'Procedures', description: 'Steps for requesting university services.', icon: 'book' },
  { value: 'Requirements', label: 'Requirements', description: 'Documents and requirements for university services.', icon: 'graduation' },
] as const;

// Recognizes existing knowledge categories without copying records or inferring a category from their content.
export function universityCategory(value?: string) {
  return universityCategories.find((category) => category.value.toLowerCase() === value?.trim().toLowerCase());
}

// Keeps the two editors distinct while retaining category-based compatibility for older saved entries.
export function knowledgeContentType(source: { category?: string; contentType?: string }) {
  if (source.category?.trim().toLowerCase() === 'announcements') return 'announcement';
  if (source.contentType !== undefined) return ['knowledge', 'university_information'].includes(source.contentType) ? source.contentType : 'unknown';
  return universityCategory(source.category) ? 'university_information' : 'knowledge';
}

// Uses recorded publication/update dates only, keeping missing or invalid dates explicit.
export function informationDate(source: KnowledgeSource) {
  const published = source.metadata?.publishedAt || source.datePublished;
  const value = published || source.lastUpdated;
  const date = value ? new Date(value) : null;
  return {
    label: published ? 'Published' : 'Updated',
    timestamp: date && Number.isFinite(date.getTime()) ? date.getTime() : 0,
    text: date && Number.isFinite(date.getTime()) ? date.toLocaleDateString('en-PH', { timeZone: 'Asia/Manila', year: 'numeric', month: 'short', day: 'numeric' }) : 'Date not recorded',
  };
}
