// Device-local calendar dates. No UTC conversion, even around midnight or a daylight saving transition.
export type Lesson = {
  day: number; date: string; week?: 'A' | 'B' | 'C'; start: string; end: string; subject: string; uncertain?: boolean;
};
export const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const pad = (n: number) => String(n).padStart(2, '0');
export const isoDay = (d = new Date()) => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
export const weekday = (d: Date) => d.getDay() || 7;
export const dateOf = (iso: string) => new Date(iso + 'T12:00:00');
export function shift(iso: string, days: number) {
  const d = dateOf(iso);
  d.setDate(d.getDate() + days);
  return isoDay(d);
}
export const shortDate = (iso: string) => iso.slice(8) + '/' + iso.slice(5, 7);
export function dateInput(text: string) {
  const digits = text.replace(/\D/g, '').slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('/');
}
export const formatDate = (iso: string) => iso.split('-').reverse().join('/');
export const parseDate = (input: string) => input.split('/').reverse().join('-');
export const validDate = (iso: string) => /^20\d\d-\d\d-\d\d$/.test(iso) && isoDay(dateOf(iso)) === iso;
const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
export function normalizeLesson(value: unknown): Lesson | null {
  if (!value || typeof value !== 'object') return null;
  const item = value as Record<string, unknown>;
  const { date, start, end, week } = item;
  if (typeof date !== 'string' || typeof start !== 'string' || !clock.test(start) ||
      typeof end !== 'string' || (end && (!clock.test(end) || end <= start))) return null;
  if (date && !validDate(date)) return null;
  if (week !== undefined && week !== '' && week !== 'A' && week !== 'B' && week !== 'C') return null;
  const day = date ? weekday(dateOf(date)) : item.day;
  if (typeof day !== 'number' || !Number.isInteger(day) || day < 1 || day > 7 || typeof item.subject !== 'string') return null;
  const subject = item.subject.trim().replace(/ +/g, ' ');
  if (!subject || subject.length > 42 || !/^[\p{L}\p{M}0-9 .&'’()/+,:-]+$/u.test(subject) ||
      !/\p{L}/u.test(subject) || /(?:https?:|www\.|\d{5}|(?:\d[ .-]*){8})/i.test(subject)) return null;
  return { date, day, start, end, subject, ...(!date && week ? { week } : {}),
    ...(item.uncertain === true ? { uncertain: true } : {}) };
}

export const period = (l: Lesson) => l.date || String(l.day) + (l.week ?? '');
export const slot = (l: Lesson) => period(l) + '/' + l.start;
export const compare = (a: Lesson, b: Lesson) => slot(a).localeCompare(slot(b));
const overlap = (a: Lesson, b: Lesson) => a.start === b.start ||
  (a.start < b.start ? a.end > b.start : b.end > a.start);
// Photo replacement requires an exact period match. Conflict detection also checks all-week lessons.
const sameSchedule = (a: Lesson, b: Lesson) => a.date || b.date
  ? a.date === b.date
  : a.day === b.day && (!a.week || !b.week || a.week === b.week);
export function conflicts(lessons: Lesson[]) {
  return lessons.findIndex((l, i) => lessons.some((other, j) => i !== j && sameSchedule(l, other) && overlap(l, other)));
}

// A dated change takes precedence only where it conflicts with the regular timetable.
export function lessonsOn(lessons: Lesson[], date: string, week?: Lesson['week'], holiday = false) {
  const day = weekday(dateOf(date));
  const events = lessons.filter(l => l.date && l.date === date);
  const weekly = holiday ? [] : lessons.filter(l => !l.date && l.day === day && (!l.week || l.week === week)
    && !events.some(e => overlap(l, e)));
  return [...weekly, ...events].sort((a, b) => a.start.localeCompare(b.start));
}

// A partial photo normally changes matching start times only. Replacing whole days is opt-in.
export function mergePhoto(saved: Lesson[], incoming: Lesson[], replaceDays: boolean) {
  const key = replaceDays ? period : slot;
  const affected = new Set(incoming.map(key));
  const keep = saved.filter(l => !affected.has(key(l)));
  return { lessons: [...keep, ...incoming].sort(compare), replaced: saved.length - keep.length };
}

export const MAX_LESSONS = 400;
export function decodeTimetable(raw: string | null): Lesson[] {
  if (!raw) return [];
  const data = JSON.parse(raw);
  if (!Array.isArray(data) || data.length > MAX_LESSONS) throw new Error('Invalid timetable');
  const lessons = data.map(value => {
    const lesson = normalizeLesson(value);
    if (!lesson) throw new Error('Invalid lesson');
    return lesson;
  }).sort(compare);
  if (conflicts(lessons) >= 0) throw new Error('Overlapping lessons');
  return lessons;
}
