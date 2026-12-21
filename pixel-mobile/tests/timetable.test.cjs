// node --test tests/timetable.test.cjs — calendar and photo-import logic without a phone or network.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

const source = fs.readFileSync(require.resolve('../src/timetable.ts'), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const timetable = {};
vm.compileFunction(outputText, ['exports'])(timetable);
const {
  DAYS, dateOf, isoDay, weekday, shift, shortDate, normalizeLesson, period, slot,
  compare, conflicts, lessonsOn, mergePhoto, decodeTimetable, MAX_LESSONS,
} = timetable;

const monday = '2026-02-02';
const nextMonday = '2026-02-09';
const lesson = (overrides = {}) => ({
  day: 1, date: '', start: '08:00', end: '09:00', subject: 'Maths', ...overrides,
});

test('local dates use Monday = 1 through Sunday = 7 and survive leap days and year changes', () => {
  assert.equal(weekday(dateOf(monday)), 1);
  assert.equal(weekday(dateOf('2026-02-08')), 7);
  assert.equal(DAYS[0], 'Lundi');
  assert.equal(DAYS[6], 'Dimanche');
  assert.equal(shortDate(monday), '02/02');
  assert.equal(shift('2024-02-28', 1), '2024-02-29');
  assert.equal(shift('2024-03-01', -2), '2024-02-28');
  assert.equal(shift('2025-12-31', 1), '2026-01-01');
  assert.equal(shift(monday, 7), nextMonday);
  assert.equal(shift(nextMonday, -7), monday);
});

test('Paris calendar days follow local midnight and both daylight-saving transitions', t => {
  const previous = process.env.TZ;
  t.after(() => {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  });
  process.env.TZ = 'Europe/Paris';
  assert.equal(isoDay(new Date('2026-03-28T23:05:00Z')), '2026-03-29');
  assert.equal(isoDay(new Date('2026-10-24T22:05:00Z')), '2026-10-25');
  for (const [before, sunday, after, duration] of [
    ['2026-03-28', '2026-03-29', '2026-03-30', 23],
    ['2026-10-24', '2026-10-25', '2026-10-26', 25],
  ]) {
    assert.equal((dateOf(sunday) - dateOf(before)) / 3600000, duration);
    assert.equal(shift(before, 1), sunday);
    assert.equal(shift(sunday, -1), before);
    assert.equal(shift(sunday, 1), after);
    assert.equal(weekday(dateOf(sunday)), 7);
    assert.deepEqual(lessonsOn([lesson()], after), [lesson()]);
  }
});

test('a calendar date determines the weekday, while a recurring lesson needs its own day', () => {
  const dated = lesson({ date: '2024-02-29', day: 4 });
  assert.deepEqual(normalizeLesson({ ...dated, day: 7 }), dated);
  assert.deepEqual(normalizeLesson({ ...dated, day: undefined }), dated);
  for (const day of [undefined, null, 0, 8, 1.5, '2', NaN])
    assert.equal(normalizeLesson(lesson({ day })), null);
  for (const date of [undefined, null, 20260202, '02/02/2026', '2026-2-2', '2025-02-29', '2026-04-31', '2026-13-01'])
    assert.equal(normalizeLesson(lesson({ date })), null);
});

test('photo import normalizes labels, preserves a real uncertainty flag and drops extra fields', () => {
  const input = lesson({ subject: '  Histoire  &   géographie   ', uncertain: true, room: 'B12', teacher: 'M. Exemple' });
  assert.deepEqual(normalizeLesson(input), lesson({ subject: 'Histoire & géographie', uncertain: true }));
  assert.deepEqual(normalizeLesson(lesson({ uncertain: 'true' })), lesson());
  assert.deepEqual(normalizeLesson(lesson({ uncertain: false })), lesson());
  for (const subject of ['Français', 'L’art (6e)', 'E\u0301ducation musicale', 'Sciences + techno', 'a'.repeat(42)])
    assert.deepEqual(normalizeLesson(lesson({ subject })), lesson({ subject }));
});

test('rejects unusable labels, contact details, links and malformed lessons', () => {
  for (const value of [null, undefined, [], {}, 'Maths', 42]) assert.equal(normalizeLesson(value), null);
  for (const subject of [
    null, '  ', 'a'.repeat(43), '123', 'EPS\nNom', 'Arts <script>', 'toto@example.org',
    'www.exemple.fr', 'https://exemple.fr', 'Nom 75001', 'Contact 06 01 02 03 04',
  ]) assert.equal(normalizeLesson(lesson({ subject })), null, String(subject));
});

test('24-hour clocks require a valid start and a later end, or an explicitly unknown end', () => {
  for (const start of ['00:00', '09:07', '23:59'])
    assert.deepEqual(normalizeLesson(lesson({ start, end: '' })), lesson({ start, end: '' }));
  for (const time of [null, undefined, 900, '8:00', '09:5', '12:60', '24:00', '10:00:00', ' 09:00']) {
    assert.equal(normalizeLesson(lesson({ start: time, end: '' })), null);
    assert.equal(normalizeLesson(lesson({ end: time })), null);
  }
  for (const end of ['08:00', '07:59', '00:00']) assert.equal(normalizeLesson(lesson({ end })), null);
  assert.equal(normalizeLesson(lesson({ start: '' })), null);
});

test('slot identity includes date or weekday and start, independent of subject and end', () => {
  const regular = lesson();
  const dated = lesson({ date: monday });
  assert.equal(period(regular), '1');
  assert.equal(period(dated), monday);
  assert.notEqual(slot(regular), slot(dated));
  assert.equal(slot(regular), slot(lesson({ end: '', subject: 'Anglais' })));
  assert.notEqual(slot(regular), slot(lesson({ start: '08:05' })));
  const later = lesson({ start: '09:00', end: '10:00' });
  const tuesday = lesson({ day: 2 });
  assert.deepEqual([later, tuesday, regular].sort(compare), [regular, later, tuesday]);
});

test('conflicts report the first affected lesson, including contained and duplicate slots', () => {
  const regular = lesson();
  const earlier = lesson({ start: '07:50', end: '08:01' });
  const inside = lesson({ start: '08:10', end: '08:40' });
  assert.equal(conflicts([]), -1);
  assert.equal(conflicts([regular]), -1);
  assert.equal(conflicts([regular, earlier]), 0);
  assert.equal(conflicts([earlier, regular]), 0);
  assert.equal(conflicts([lesson({ day: 2 }), inside, regular]), 1);
  assert.equal(conflicts([regular, lesson({ end: '' })]), 0);
  assert.equal(conflicts([lesson({ date: monday }), lesson({ ...inside, date: monday })]), 0);
});

test('adjacent slots, distinct dates and one-off overrides can coexist with weekly slots', () => {
  const next = lesson({ start: '09:00', end: '10:00' });
  assert.equal(conflicts([lesson(), next, lesson({ day: 2 }), lesson({ date: monday }), lesson({ date: nextMonday })]), -1);
  const unknown = lesson({ start: '08:30', end: '' });
  assert.equal(conflicts([unknown, next]), -1);
  assert.equal(conflicts([unknown, lesson()]), 0);
  assert.equal(conflicts([unknown, { ...unknown, subject: 'EPS' }]), 0);
});

test('one-off event masks only overlapping weekly lessons, only on the chosen date', () => {
  const maths = lesson();
  const english = lesson({ start: '09:00', end: '10:00', subject: 'Anglais' });
  const art = lesson({ start: '10:00', end: '11:00', subject: 'Arts' });
  const event = lesson({ date: monday, start: '08:30', end: '10:00', subject: 'Sortie' });
  const tuesday = lesson({ day: 2 });
  const saved = Object.freeze([art, tuesday, event, english, maths]);
  assert.deepEqual(lessonsOn(saved, monday), [event, art]);
  assert.deepEqual(lessonsOn(saved, nextMonday), [maths, english, art]);
  assert.deepEqual(lessonsOn(saved, '2026-02-03'), [tuesday]);
  assert.deepEqual(lessonsOn(saved, '2026-02-04'), []);
});

test('partial photo keeps unread times, untouched weekdays and dated exceptions', () => {
  const unread = lesson({ start: '11:00', end: '12:00', subject: 'Arts' });
  const tuesday = lesson({ day: 2 });
  const event = lesson({ date: monday, subject: 'Sortie' });
  const saved = Object.freeze([lesson(), unread, tuesday, event]);
  const change = lesson({ subject: 'Musique', uncertain: true });
  const merged = mergePhoto(saved, Object.freeze([change]), false);
  assert.equal(merged.replaced, 1);
  assert.equal(merged.lessons.length, 4);
  assert.deepEqual(lessonsOn(merged.lessons, monday), [event, unread]);
  assert.deepEqual(lessonsOn(merged.lessons, nextMonday), [change, unread]);
  assert.deepEqual(lessonsOn(merged.lessons, '2026-02-03'), [tuesday]);
  assert.deepEqual(mergePhoto(merged.lessons, [change], false).lessons, merged.lessons);
});

test('moving a start time leaves a detectable conflict unless whole-day replacement is selected', () => {
  const changed = lesson({ start: '08:15', end: '09:15' });
  const partial = mergePhoto([lesson()], [changed], false);
  assert.equal(partial.replaced, 0);
  assert.equal(conflicts(partial.lessons), 0);
  assert.deepEqual(mergePhoto([lesson()], [changed], true), { lessons: [changed], replaced: 1 });
});

test('whole-day replacement separates recurring days from exact dates, even on the same weekday', () => {
  const late = lesson({ start: '11:00', end: '12:00' });
  const exception = lesson({ date: monday });
  const other = lesson({ date: nextMonday });
  const saved = [lesson(), late, exception, other];
  const change = lesson({ start: '13:00', end: '14:00', date: monday, subject: 'Sortie' });
  const exact = mergePhoto(saved, [change], true);
  assert.equal(exact.replaced, 1);
  assert.deepEqual(lessonsOn(exact.lessons, monday), [lesson(), late, change]);
  assert.deepEqual(lessonsOn(exact.lessons, nextMonday), [other, late]);
  const regular = mergePhoto(saved, [late], true);
  assert.equal(regular.replaced, 2);
  assert.deepEqual(lessonsOn(regular.lessons, monday), [exception, late]);
  assert.deepEqual(lessonsOn(regular.lessons, nextMonday), [other, late]);
  assert.deepEqual(mergePhoto(saved, [], true), { lessons: saved.slice().sort(compare), replaced: 0 });
});

test('a missing or empty save opens an empty timetable and valid saves decode in order', () => {
  for (const raw of [null, '[]']) assert.deepEqual(decodeTimetable(raw), []);
  const tuesday = lesson({ day: 2, end: '', uncertain: true });
  assert.deepEqual(decodeTimetable(JSON.stringify([tuesday, lesson({ subject: ' Maths ' })])), [lesson(), tuesday]);
});

test('malformed saves fail as a whole instead of silently losing lessons', () => {
  for (const raw of ['{', '[', 'null', 'true', '123', '{}', '{"lessons":[]}', '[null]'])
    assert.throws(() => decodeTimetable(raw), Error, raw);
  const mixed = JSON.stringify([lesson(), lesson({ day: 2, end: '07:00' })]);
  assert.throws(() => decodeTimetable(mixed), Error);
  assert.throws(() => decodeTimetable(JSON.stringify([lesson(), lesson()])), Error);
});

test('save size limit is inclusive and oversized data cannot be silently truncated', () => {
  const many = Array.from({ length: MAX_LESSONS + 1 }, (_, minute) => lesson({
    start: String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0'),
    end: '',
  }));
  assert.equal(decodeTimetable(JSON.stringify(many.slice(0, MAX_LESSONS))).length, MAX_LESSONS);
  assert.throws(() => decodeTimetable(JSON.stringify(many)), Error);
});

test('week markers are optional for recurring lessons and never stored on a calendar date', () => {
  for (const week of [undefined, '']) assert.deepEqual(normalizeLesson(lesson({ week })), lesson());
  for (const week of ['A', 'B', 'C']) {
    const recurring = lesson({ week, uncertain: true });
    assert.deepEqual(normalizeLesson(recurring), recurring);
    assert.deepEqual(normalizeLesson(lesson({ week, date: monday, day: 5 })), lesson({ date: monday }));
  }
  for (const week of ['a', 'D', 'AB', ' A ', 0, false, null, ['B']]) {
    assert.equal(normalizeLesson(lesson({ week })), null);
    assert.equal(normalizeLesson(lesson({ week, date: monday })), null);
  }
});

test('same-day weekly, alternating and dated lessons have separate photo keys', () => {
  const versions = [lesson(), ...['A', 'B', 'C'].map(week => lesson({ week })), lesson({ date: monday })];
  assert.equal(new Set(versions.map(period)).size, versions.length);
  assert.equal(new Set(versions.map(slot)).size, versions.length);
  assert.equal(period(lesson({ week: 'A', date: monday })), monday);
  assert.equal(slot(lesson({ week: '' })), slot(lesson()));
});

test('only mutually exclusive weeks may overlap on the same weekday', () => {
  const a = lesson({ week: 'A' });
  const b = lesson({ week: 'B', start: '08:30', end: '09:30' });
  const c = lesson({ week: 'C' });
  const every = lesson({ start: '08:45', end: '09:00' });
  assert.equal(conflicts([a, b, c, lesson({ date: monday }), lesson({ day: 2 })]), -1);
  assert.equal(conflicts([a, b, { ...b, week: 'A' }]), 0);
  assert.equal(conflicts([lesson({ start: '09:00', end: '10:00' }), a, c]), -1);
  for (const alternating of [a, b, c]) {
    assert.equal(conflicts([every, alternating]), 0);
    assert.equal(conflicts([alternating, every]), 0);
    assert.equal(conflicts([alternating, { ...alternating, end: '' }]), 0);
  }
});

test('the active week selects courses without hiding all-week lessons or dated overrides', () => {
  const a = lesson({ week: 'A', subject: 'Latin' });
  const b = lesson({ week: 'B', subject: 'Musique' });
  const c = lesson({ week: 'C', subject: 'Arts' });
  const every = lesson({ start: '10:00', end: '11:00' });
  const trip = lesson({ date: monday, start: '08:30', end: '10:00', subject: 'Sortie' });
  const saved = Object.freeze([every, b, a, c, trip, lesson({ day: 3, week: 'B' })]);
  assert.deepEqual(lessonsOn(saved, nextMonday), [every]);
  for (const active of [a, b, c]) {
    assert.deepEqual(lessonsOn(saved, nextMonday, active.week), [active, every]);
    assert.deepEqual(lessonsOn(saved, monday, active.week), [trip, every]);
  }
});

test('holidays hide all recurring classes but keep dated exceptions in chronological order', () => {
  const morning = lesson({ date: monday, subject: 'Atelier' });
  const lunch = lesson({ date: monday, start: '12:00', end: '13:00', subject: 'Sport' });
  const saved = [lunch, lesson({ start: '11:00', end: '12:00' }), morning, lesson({ week: 'A' }), lesson({ week: 'B' }), lesson({ week: 'C' })];
  for (const week of [undefined, 'A', 'B', 'C']) {
    assert.deepEqual(lessonsOn(saved, monday, week, true), [morning, lunch]);
    assert.deepEqual(lessonsOn(saved, nextMonday, week, true), []);
  }
});

test('photo replacement in week B preserves week A, week C, other days and dated lessons', () => {
  const b = lesson({ week: 'B' });
  const unread = lesson({ week: 'B', start: '11:00', end: '12:00' });
  const keep = [lesson({ week: 'A' }), lesson({ week: 'C' }), lesson({ week: 'B', day: 2 }),
    lesson({ date: monday }), lesson({ start: '13:00', end: '14:00' })];
  const saved = [...keep, b, unread];
  const change = { ...b, subject: 'Histoire' };
  assert.deepEqual(mergePhoto(saved, [change], false), {
    replaced: 1, lessons: [...keep, unread, change].sort(compare),
  });
  assert.deepEqual(mergePhoto(saved, [change], true), {
    replaced: 2, lessons: [...keep, change].sort(compare),
  });
  // A new all-week lesson is a conflict for review, never a silent deletion of a rotation.
  for (const replaceDays of [false, true]) {
    const result = mergePhoto([b], [lesson()], replaceDays);
    assert.equal(result.replaced, 0);
    assert.equal(conflicts(result.lessons), 0);
  }
});

test('saved rotations round-trip and conflicting or invalid week data fails decoding', () => {
  const alternating = ['A', 'B', 'C'].map(week => lesson({ week }));
  assert.deepEqual(decodeTimetable(JSON.stringify(alternating)), alternating);
  assert.deepEqual(decodeTimetable(JSON.stringify([lesson({ week: '' })])), [lesson()]);
  assert.throws(() => decodeTimetable(JSON.stringify([...alternating, lesson()])), /Overlapping lessons/);
  assert.throws(() => decodeTimetable(JSON.stringify([lesson({ week: 'D' })])), /Invalid lesson/);
});

test('French input for a day off or a school deadline round-trips to a local ISO date', () => {
  const { dateInput, parseDate, validDate, formatDate } = timetable;
  assert.equal(dateInput('12012027'), '12/01/2027');
  assert.equal(parseDate(dateInput('12012027')), '2027-01-12');
  assert.equal(formatDate('2027-01-12'), '12/01/2027');
  assert.ok(validDate(parseDate('29/02/2028')));
  for (const bad of ['', '01/02/26', '31/04/2027', '29/02/2027']) assert.ok(!validDate(parseDate(bad)));
});
