import { dateOf, decodeTimetable, isoDay, type Lesson } from './timetable';

export type Homework = {
  subject: string; date: string; task: string; uncertain?: boolean; done?: boolean;
};
export type Diary = { lessons: Lesson[]; homework: Homework[] };
export const MAX_HOMEWORK = 400;

// Only plain schoolwork belongs in a diary. Both fields may come from an untrusted photo.
const subjectChars = /^[\p{L}\p{M}0-9 .&'’()/+,:-]+$/u;
const taskChars = /^[\p{L}\p{M}\p{N} .&'’"«»“”()\[\]/+,:;?!¿¡°%×÷=−–—…√π±≤≥≠-]+$/u;
const link = /@|(?:https?|ftp|file|mailto|tel|sms|data|javascript|vbscript|intent)\s*:|www\s*\.|\/\/|\b(?:\d{1,3}\.){3}\d{1,3}\b|[\p{L}\d-]+\.[\p{L}]{2,}(?!\p{L})/iu;
const contact = /\d{7}|(?:\d[ .()-]*){8}|\b\d{1,5}\s*(?:bis\s+|ter\s+)?(?:rue|avenue|boulevard|bd|chemin|impasse|allée|route|place|quai)\b|\d{1,3}[.,]\d{3,}\s*[,; ]\s*-?\d{1,3}[.,]\d{3,}/i;
const script = /\b(?:alert|prompt|confirm|eval|function|setTimeout|setInterval|fetch|require|import|exec|system|print|open)\s*\(|\b(?:on\w+\s*=|curl |wget |powershell |sudo |bash |cmd \/|(?:rm|chmod|sh|node|python3?)\s+-)|&(?:#|[a-z]+;)|\]\s*\(/i;

function plain(text: string) {
  const check = text.normalize('NFKC');
  return /\p{L}/u.test(text) && !link.test(check) && !contact.test(check) && !script.test(check);
}
const clean = (s: string) => s.normalize('NFC').trim().replace(/\s+/gu, ' ');

export function normalizeHomework(value: unknown): Homework | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const item = value as Record<string, unknown>;
  if (typeof item.task !== 'string' || (item.subject != null && typeof item.subject !== 'string') ||
      (item.date != null && typeof item.date !== 'string')) return null;
  const task = clean(item.task);
  const subject = clean(item.subject ?? '');
  const date = (item.date ?? '').trim();
  if (date && (!/^20\d\d-\d\d-\d\d$/.test(date) || isoDay(dateOf(date)) !== date)) return null;
  if (subject && (subject.length > 42 || !subjectChars.test(subject) || !plain(subject))) return null;
  if (!task || task.length > 240 || !taskChars.test(task) || !plain(task)) return null;
  return { subject, date, task, ...(!date || !subject || item.uncertain === true ? { uncertain: true } : {}),
    ...(item.done === true ? { done: true } : {}) };
}

const keyText = (s: string) => clean(s).toLowerCase().replace(/’/g, "'").replace(/\s*([.,:;!?])\s*/g, '$1');
const key = (h: Homework) => JSON.stringify([h.date, keyText(h.subject), keyText(h.task)]);
const byDate = (a: Homework, b: Homework) => (a.date || '9999').localeCompare(b.date || '9999');

export function mergeHomework(saved: Homework[], incoming: Homework[]): Homework[] {
  const unique = new Map<string, Homework>();
  for (const h of saved) {
    const id = key(h);
    if (!unique.has(id) || h.done) unique.set(id, h);
  }
  for (const h of incoming) {
    const id = key(h);
    if (!unique.has(id)) unique.set(id, h);
  }
  return [...unique.values()].sort(byDate);
}

// Earlier versions stored a raw array of lessons. Validate the entire save before exposing any of it.
export function decodeDiary(raw: string | null): Diary {
  if (raw === null) return { lessons: [], homework: [] };
  const data = JSON.parse(raw);
  if (Array.isArray(data)) return { lessons: decodeTimetable(raw), homework: [] };
  if (!Array.isArray(data?.lessons) || !Array.isArray(data.homework) || data.homework.length > MAX_HOMEWORK)
    throw new Error('Invalid diary');
  const lessons = decodeTimetable(JSON.stringify(data.lessons));
  const homework = data.homework.map((item: unknown) => {
    const h = normalizeHomework(item);
    if (!h) throw new Error('Invalid homework');
    return h;
  }).sort(byDate);
  return { lessons, homework };
}
