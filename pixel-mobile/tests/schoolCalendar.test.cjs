// node --test tests/schoolCalendar.test.cjs — isolated calendar logic, independent of yearly data updates.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load(name, deps = {}) {
  const source = fs.readFileSync(require.resolve('../src/' + name), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const result = {};
  vm.compileFunction(outputText, ['exports', 'require'])(result, id => deps[id]);
  return result;
}

const timetable = load('timetable.ts');
const off = (start, end = start, label = 'Congé') => ({ start, end, label });
const zones = {
  A: [off('2026-03-21', '2026-03-29', 'Vacances A')],
  B: [off('2026-03-25', '2026-03-27', 'Vacances B')],
  C: [off('2026-04-04', '2026-04-19', 'Vacances C')],
};
const { defaultCalendar, decodeCalendar, mondayOf, holidayFor, weekFor } = load('schoolCalendar.ts', {
  './schoolHolidays': { SCHOOL_BREAKS: zones, PUBLIC_HOLIDAYS: [] }, './timetable': timetable,
});
const anchor = '2026-03-16';
const calendar = { cycle: 3, anchor, pause: false, zone: '', breaks: [] };
const read = input => decodeCalendar(JSON.stringify(input), anchor);

test('defaults have no alternating weeks and use the Monday of this local week', () => {
  const expected = { cycle: 1, anchor, pause: false, zone: '', breaks: [] };
  assert.deepEqual(defaultCalendar(anchor), expected);
  assert.deepEqual(decodeCalendar(null, '2026-03-22'), expected);
  assert.equal(weekFor(expected, anchor), undefined);
  assert.equal(mondayOf('2026-01-01'), '2025-12-29');
  assert.equal(mondayOf('2024-02-29'), '2024-02-26');
  assert.equal(mondayOf('2026-03-23'), '2026-03-23');
});

test('missing, extra or mistyped settings and invalid Mondays are rejected', () => {
  assert.throws(() => decodeCalendar('', anchor));
  assert.throws(() => decodeCalendar('{"cycle":', anchor));
  for (const raw of [null, [], 1, 'calendar', {}, { ...calendar, unused: 1 }]) assert.throws(() => read(raw));
  for (const key of Object.keys(calendar)) assert.throws(() => read({ ...calendar, [key]: undefined }));
  for (const changes of [{ cycle: 0 }, { cycle: '2' }, { cycle: 2.5 }, { cycle: 4 }, { pause: 0 },
    { zone: 'D' }, { zone: null }, { zone: 'constructor' }, { breaks: {} }, { breaks: [null] }]) {
    assert.throws(() => read({ ...calendar, ...changes }));
  }
  for (const date of ['2026-03-17', '2026-02-30', '2026-13-01', '2026-3-16', '2026-03-16T00:00:00', 3]) {
    assert.throws(() => read({ ...calendar, anchor: date }));
  }
});

test('periods require two real, ordered dates and a short plain label; nothing is truncated', () => {
  const leap = off('2024-02-29', '2024-03-02', 'x'.repeat(40));
  const full = { ...calendar, zone: 'C', pause: true, breaks: Array(60).fill(leap) };
  assert.deepEqual(read(full), full);
  assert.throws(() => read({ ...full, breaks: [...full.breaks, leap] }));
  for (const changes of [{ start: '2025-02-29' }, { end: '2026-04-31' }, { start: '2024-03-03' },
    { label: ' ' }, { label: 3 }, { label: 'Ligne\nsuivante' }, { label: 'a'.repeat(41) }, { extra: 'oops' }]) {
    assert.throws(() => read({ ...calendar, breaks: [leap, { ...leap, ...changes }] }));
  }
});

test('cycles are continuous across a year change, backwards and forwards, even during holidays by default', () => {
  const two = { ...calendar, cycle: 2, anchor: '2025-12-29' };
  assert.equal(weekFor(two, '2025-12-28'), 'B');
  assert.equal(weekFor(two, '2026-01-04'), 'A');
  assert.equal(weekFor(two, '2026-01-05'), 'B');
  const three = { ...calendar, zone: 'A', breaks: [off('2026-03-09', '2026-03-13')] };
  const expected = ['A', 'B', 'C', 'A', 'B', 'C', 'A'];
  for (let i = -3; i <= 3; i++) {
    assert.equal(weekFor(three, timetable.shift(anchor, i * 7)), expected[i + 3]);
    assert.equal(weekFor(three, timetable.shift(anchor, i * 7 + 6)), expected[i + 3]);
  }
});

test('holiday lookup is inclusive, zone-specific and prioritizes user labels', () => {
  const manual = off('2026-03-26', '2026-03-26', 'École fermée');
  const selected = { ...calendar, zone: 'A', breaks: [manual] };
  assert.equal(holidayFor(selected, '2026-03-20'), undefined);
  assert.equal(holidayFor(selected, '2026-03-21'), zones.A[0]);
  assert.equal(holidayFor(selected, '2026-03-26'), manual);
  assert.equal(holidayFor(selected, '2026-03-29'), zones.A[0]);
  assert.equal(holidayFor(selected, '2026-03-30'), undefined);
  assert.equal(holidayFor(calendar, '2026-03-21'), undefined);
  assert.equal(holidayFor({ ...calendar, zone: 'B' }, '2026-03-21'), undefined);
});

test('only a whole Monday through Friday pauses; adjacent and duplicate periods are combined once', () => {
  const paused = { ...calendar, pause: true, zone: 'B' };
  assert.equal(weekFor(paused, '2026-03-30'), 'C'); // Wednesday to Friday only
  assert.equal(weekFor({ ...paused, breaks: [off('2026-03-23')] }, '2026-03-30'), 'C'); // Tuesday is still open
  const breaks = Object.freeze([off('2026-03-26'), off('2026-03-23', '2026-03-24'), off('2026-03-25')]);
  const joined = { ...paused, breaks };
  assert.equal(weekFor(joined, '2026-03-23'), 'A');
  assert.equal(weekFor(joined, '2026-03-30'), 'B');
  assert.equal(weekFor({ ...joined, zone: 'A' }, '2026-03-30'), 'B');
  assert.equal(weekFor({ ...paused, zone: 'C' }, '2026-04-20'), 'A'); // five weeks elapsed, two weeks off
});

test('an anchor during a holiday remains A, and the previous and next teaching weeks stay adjacent', () => {
  const paused = { ...calendar, pause: true, breaks: [off('2026-03-09', '2026-03-27')] };
  assert.equal(weekFor(paused, '2026-03-02'), 'C');
  assert.equal(weekFor(paused, '2026-03-09'), 'C');
  assert.equal(weekFor(paused, anchor), 'A');
  assert.equal(weekFor(paused, '2026-03-27'), 'A');
  assert.equal(weekFor(paused, '2026-03-30'), 'B');
  assert.equal(weekFor({ ...paused, cycle: 2 }, '2026-03-02'), 'B');
});

test('calendar labels are independent of DST, UTC offsets and local midnight', t => {
  const previous = process.env.TZ;
  t.after(() => { if (previous === undefined) delete process.env.TZ; else process.env.TZ = previous; });
  for (const tz of ['Europe/Paris', 'America/New_York', 'Pacific/Kiritimati']) {
    process.env.TZ = tz;
    for (const [first, sunday, monday] of [
      ['2026-03-23', '2026-03-29', '2026-03-30'], ['2026-10-19', '2026-10-25', '2026-10-26'],
    ]) {
      assert.equal(mondayOf(sunday), first);
      assert.equal(weekFor({ ...calendar, anchor: first }, monday), 'B');
      assert.equal(weekFor({ ...calendar, anchor: monday }, first), 'C');
    }
  }
});

test('holiday weeks suppress weekly lessons but keep a one-day event on the agenda', () => {
  const plan = { ...calendar, pause: true, zone: 'A' };
  const day = '2026-03-23';
  const base = { day: 1, date: '', start: '08:00', end: '09:00', subject: 'Lecture' };
  const exception = { ...base, date: day, start: '10:00', end: '11:00', subject: 'Sortie' };
  const b = { ...base, week: 'B', start: '11:00', end: '12:00', subject: 'Sport' };
  const on = date => timetable.lessonsOn([base, exception, b], date, weekFor(plan, date), !!holidayFor(plan, date));
  assert.deepEqual(on(day), [exception]);
  assert.deepEqual(on('2026-03-30'), [base, b]);
});

test('official zones use distinct dates, keep Saturday classes and include national holidays only by choice', () => {
  const holidays = load('schoolHolidays.ts');
  const actual = load('schoolCalendar.ts', { './schoolHolidays': holidays });
  const forZone = (zone, day) => actual.holidayFor({ ...calendar, zone }, day)?.label;
  assert.equal(forZone('C', '2027-02-06'), undefined);
  assert.equal(forZone('C', '2027-02-08'), 'Vacances d’hiver');
  assert.equal(forZone('A', '2027-02-08'), undefined);
  assert.equal(forZone('A', '2027-02-15'), 'Vacances d’hiver');
  assert.equal(forZone('B', '2027-02-15'), undefined);
  assert.equal(forZone('B', '2027-02-22'), 'Vacances d’hiver');
  assert.equal(forZone('C', '2027-02-22'), undefined);
  assert.equal(forZone('', '2026-11-11'), undefined);
  assert.equal(forZone('A', '2026-11-11'), '11 novembre');
  assert.equal(forZone('B', '2026-12-25'), 'Vacances de Noël');
  assert.equal(forZone('B', '2027-01-04'), undefined);
  assert.equal(forZone('B', '2027-05-07'), 'Pont de l’Ascension');
  const local = { ...calendar, zone: 'C', breaks: [off('2026-12-25', '2026-12-25', 'Famille')] };
  assert.equal(actual.holidayFor(local, '2026-12-25').label, 'Famille');
});
