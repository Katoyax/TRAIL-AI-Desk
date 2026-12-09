const fail = (message) => Object.assign(new Error(message), { status: 400 });
export const ANNOUNCEMENT_TOPICS = ['academic', 'student_services', 'events', 'advisories'];

// Identifies announcement entries without adding a second source or publication workflow.
export function isAnnouncement(metadata) {
  return typeof metadata?.category === 'string' && metadata.category.trim().toLowerCase() === 'announcements';
}

// Uses the Philippine calendar day rather than the server's local timezone.
export function manilaDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const value = (type) => parts.find((part) => part.type === type).value;
  return `${value('year')}-${value('month')}-${value('day')}`;
}

// Accepts real calendar dates only; announcement periods are inclusive Philippine dates.
function validDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + 'T00:00:00Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

// Requires explicit issue/start/end dates before saving or releasing an announcement.
export function validateAnnouncement(metadata, { partial = false, publishing = false, now = new Date() } = {}) {
  if (!isAnnouncement(metadata)) return;
  for (const field of ['dateIssued', 'effectiveFrom', 'effectiveTo']) {
    if (partial && metadata[field] === undefined) continue;
    if (!validDay(metadata[field])) throw fail('Announcements require an issue date, effective start and effective end as actual YYYY-MM-DD dates.');
  }
  if (metadata.effectiveFrom && metadata.effectiveTo && metadata.effectiveFrom > metadata.effectiveTo) throw fail('Effective end must be on or after effective start.');
  if (metadata.dateIssued && metadata.effectiveTo && metadata.dateIssued > metadata.effectiveTo) throw fail('Issue date must not be after the effective end.');
  if (publishing && (metadata.dateIssued > manilaDate(now) || metadata.effectiveTo < manilaDate(now))) throw fail('Publish an announcement only after its issue date and before its effective period has ended.');
}

// Fails closed for missing/invalid periods and excludes future, expired or not-yet-issued announcements.
export function announcementEligible(metadata, now = new Date()) {
  if (!isAnnouncement(metadata)) return true;
  try { validateAnnouncement(metadata); } catch { return false; }
  const today = manilaDate(now);
  return metadata.dateIssued <= today && metadata.effectiveFrom <= today && today <= metadata.effectiveTo;
}
