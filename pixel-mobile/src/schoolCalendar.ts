import { PUBLIC_HOLIDAYS, SCHOOL_BREAKS, type SchoolBreak, type Zone } from './schoolHolidays';

export type SchoolCalendar = {
  cycle: 1 | 2 | 3;
  anchor: string;
  pause: boolean;
  zone: Zone | '';
  breaks: SchoolBreak[];
};

// Count civil dates from a Monday. The supplied YYYY-MM-DD is already the
// phone's local date. UTC here keeps every calendar day exactly one unit long.
const DAY = 86400000;
const MONDAY = Date.UTC(1970, 0, 5);
const dayOf = (date: string) => (Date.parse(date + 'T00:00:00Z') - MONDAY) / DAY;
const iso = (day: number) => new Date(MONDAY + day * DAY).toISOString().slice(0, 10);
const weekOf = (date: string) => Math.floor(dayOf(date) / 7);
export const mondayOf = (date: string) => iso(weekOf(date) * 7);

function validDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const day = dayOf(value);
  return Number.isInteger(day) && iso(day) === value;
}

export function defaultCalendar(today: string): SchoolCalendar {
  return { cycle: 1, anchor: mondayOf(today), pause: false, zone: '', breaks: [] };
}

function readBreak(value: unknown): SchoolBreak {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length !== 3) {
    throw new Error('Invalid school break');
  }
  const { start, end, label } = value as Record<string, unknown>;
  if (!validDate(start) || !validDate(end) || start > end ||
      typeof label !== 'string' || !label.trim() || label.length > 40 || /[\p{Cc}\p{Cf}]/u.test(label)) {
    throw new Error('Invalid school break');
  }
  return { start, end, label: label.trim() };
}

export function decodeCalendar(raw: string | null, today: string): SchoolCalendar {
  if (raw === null) return defaultCalendar(today);
  const item: unknown = JSON.parse(raw);
  if (!item || typeof item !== 'object' || Array.isArray(item) || Object.keys(item).length !== 5) {
    throw new Error('Invalid school calendar');
  }
  const { cycle, anchor, pause, zone, breaks } = item as Record<string, unknown>;
  if ((cycle !== 1 && cycle !== 2 && cycle !== 3) || !validDate(anchor) || mondayOf(anchor) !== anchor ||
      typeof pause !== 'boolean' || (zone !== '' && zone !== 'A' && zone !== 'B' && zone !== 'C') ||
      !Array.isArray(breaks) || breaks.length > 60) throw new Error('Invalid school calendar');
  return { cycle, anchor, pause, zone, breaks: breaks.map(readBreak) };
}

export function holidayFor(cal: SchoolCalendar, date: string): SchoolBreak | undefined {
  const covers = (period: SchoolBreak) => period.start <= date && date <= period.end;
  return cal.breaks.find(covers) ?? (cal.zone ? SCHOOL_BREAKS[cal.zone].find(covers) ?? PUBLIC_HOLIDAYS.find(covers) : undefined);
}

// Merge touching and overlapping periods first. Each connected interval then
// covers every school week starting on a Monday no later than end - 4 days.
// Work depends on the number of breaks, not the distance from the anchor.
function weeksOff(cal: SchoolCalendar, first: number, last: number) {
  if (last < first) return 0;
  const all = cal.zone ? [...cal.breaks, ...SCHOOL_BREAKS[cal.zone], ...PUBLIC_HOLIDAYS] : cal.breaks;
  const periods = all.map(p => ({ start: dayOf(p.start), end: dayOf(p.end) })).sort((a, b) => a.start - b.start);
  let count = 0;
  for (let i = 0; i < periods.length; i++) {
    const start = periods[i].start;
    let end = periods[i].end;
    while (i + 1 < periods.length && periods[i + 1].start <= end + 1) {
      end = Math.max(end, periods[++i].end);
    }
    const from = Math.max(first, Math.ceil(start / 7));
    const to = Math.min(last, Math.floor((end - 4) / 7));
    count += Math.max(0, to - from + 1);
  }
  return count;
}

const LETTERS = ['A', 'B', 'C'] as const;
export function weekFor(cal: SchoolCalendar, date: string): 'A' | 'B' | 'C' | undefined {
  if (cal.cycle === 1) return undefined;
  const anchor = weekOf(cal.anchor), current = weekOf(date);
  let weeks = current - anchor;
  if (cal.pause) {
    // A closed week keeps the previous letter. The anchor always counts as A,
    // even if the user later includes that week in a break.
    if (weeks > 0) weeks -= weeksOff(cal, anchor + 1, current);
    if (weeks < 0) weeks += weeksOff(cal, current + 1, anchor - 1);
  }
  return LETTERS[((weeks % cal.cycle) + cal.cycle) % cal.cycle];
}
