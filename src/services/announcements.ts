type AnnouncementDates = { dateIssued?: string; effectiveFrom?: string; effectiveTo?: string };
export const announcementTopics = [
  { value: 'academic', label: 'Academic', icon: 'calendar', background: '#FFF0C9', color: '#674700' },
  { value: 'student_services', label: 'Student Services', icon: 'graduation', background: '#DCF2FF', color: '#07547B' },
  { value: 'events', label: 'Events & Activities', icon: 'people', background: '#F1DFFF', color: '#65247E' },
  { value: 'advisories', label: 'Advisories', icon: 'concern', background: '#D9F4F5', color: '#075A60' },
] as const;

// Gives older published entries a neutral label instead of inventing their topic.
export function announcementTopic(value?: string) {
  return announcementTopics.find((topic) => topic.value === value) || { value: '', label: 'Announcement', icon: 'announcement' as const, background: '#EAF2F6', color: '#526675' };
}

// Shares the Philippine calendar day across announcement forms and the student list.
export function manilaToday(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const value = (type: string) => parts.find((part) => part.type === type)?.value || '';
  return `${value('year')}-${value('month')}-${value('day')}`;
}

// Checks complete date-only periods before submitting an announcement draft.
export function announcementDateError(dates: AnnouncementDates): string {
  for (const value of [dates.dateIssued, dates.effectiveFrom, dates.effectiveTo]) {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Enter issue, effective start and effective end dates as YYYY-MM-DD.';
    const parsed = new Date(value + 'T00:00:00Z');
    if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) return 'Enter actual calendar dates for the announcement.';
  }
  if (dates.effectiveFrom! > dates.effectiveTo!) return 'Effective end must be on or after effective start.';
  if (dates.dateIssued! > dates.effectiveTo!) return 'Issue date must not be after the effective end.';
  return '';
}

// Hides an already loaded announcement when its Philippine effective period has ended.
export function announcementIsCurrent(dates: AnnouncementDates, now = new Date()): boolean {
  if (announcementDateError(dates)) return false;
  const today = manilaToday(now);
  return dates.dateIssued! <= today && dates.effectiveFrom! <= today && today <= dates.effectiveTo!;
}

// Schedules the next refresh at Philippine midnight, including on devices in other timezones.
export function nextManilaDayDelay(now = new Date()): number {
  return Math.max(1, Date.parse(manilaToday(now) + 'T00:00:00+08:00') + 86400000 - now.getTime() + 50);
}
