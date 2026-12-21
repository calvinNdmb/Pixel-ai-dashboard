// node --test tests/homework.test.cjs — model and migration, without device storage.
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
const { decodeDiary, normalizeHomework, mergeHomework, MAX_HOMEWORK } = load('homework.ts', { './timetable': timetable });
const lesson = { date: '', day: 2, start: '08:00', end: '09:00', subject: 'Français' };
const task = { date: '2026-03-30', subject: 'Français', task: 'Lire l’histoire p. 12.' };

test('only plain homework fields survive extraction, with normalized spacing and strict flags', () => {
  assert.deepEqual(normalizeHomework({ ...task, subject: ' Franc\u0327ais ', task: ' Lire  l’histoire\np. 12. ', room: 'B12',
    done: 'true', uncertain: false }), task);
  const flags = { ...task, done: true, uncertain: true };
  assert.deepEqual(normalizeHomework(flags), flags);
  const math = { ...task, subject: 'Maths', task: 'N° 6 à 9, p. 42 : résoudre 2x + 3 = 11 (a × b ≤ 10).' };
  assert.deepEqual(normalizeHomework(math), math);
});

test('missing dates and subjects prompt a review, missing tasks are rejected', () => {
  assert.deepEqual(normalizeHomework({ task: task.task }), { ...task, date: '', subject: '', uncertain: true });
  assert.deepEqual(normalizeHomework({ ...task, date: null }), { ...task, date: '', uncertain: true });
  assert.deepEqual(normalizeHomework({ ...task, subject: '   ', done: true }), { ...task, subject: '', uncertain: true, done: true });
  for (const bad of [null, [], {}, 23, 'EPS', { ...task, task: ' ' }, { ...task, task: 3 },
    { ...task, date: 20260330 }, { ...task, subject: ['EPS'] }])
    assert.equal(normalizeHomework(bad), null);
});

test('length limits apply after normalization and local calendar dates must exist', () => {
  const max = { ...task, subject: 'a'.repeat(42), task: 'a'.repeat(240), date: '2024-02-29' };
  assert.deepEqual(normalizeHomework(max), max);
  assert.equal(normalizeHomework({ ...max, subject: max.subject + 'a' }), null);
  assert.equal(normalizeHomework({ ...max, task: max.task + 'a' }), null);
  for (const date of ['1999-12-01', '2100-01-01', '2025-02-29', '2026-04-31', '01/02/2026', '2026-1-2'])
    assert.equal(normalizeHomework({ ...task, date }), null);
});

test('rejects contact details, links, executable content and hidden characters in both fields', () => {
  for (const field of ['subject', 'task']) {
    for (const text of [
      'Serveur 127.0.0.1', 'Voir https://exemple.fr', 'www.exemple.fr', 'exemple.org/abc', 'mailto:enfant@exemple.fr', 'nom@exemple.fr',
      'Appeler 06 01 02 03 04', 'Téléphone +33 (0)1-22-33-44-55', '12 rue des Lilas', 'GPS 48.8566, 2.3522',
      '<b>Lire</b>', '<script>alert(1)</script>', 'javascript:alert(1)', 'alert(1)', 'onload=eval(1)', 'rm -rf /', '&lt;script&gt;', '[lien](page)',
      'Lire\u202edemain', 'Photo\u0000suite',
    ]) assert.equal(normalizeHomework({ ...task, [field]: text }), null, field + ' ' + text);
  }
});

test('a second photo preserves existing checks and ignores equivalent spellings and punctuation spacing', () => {
  const done = Object.freeze({ ...task, done: true });
  const copy = { ...task, task: "LIRE L'histoire  p.12.", subject: ' FRANC\u0327AIS ' };
  const existing = Object.freeze([done]);
  const incoming = Object.freeze([copy, task]);
  assert.deepEqual(mergeHomework(existing, incoming), [done]);
  assert.deepEqual(mergeHomework([task], [done]), [task]);
  assert.deepEqual(mergeHomework([task, done], []), [done]);
  assert.deepEqual(mergeHomework([], [copy, task]), [copy]);
});

test('different days, subjects and exercise numbers stay distinct and undated tasks sort last', () => {
  const earlier = { ...task, date: '2026-02-28' };
  const later = { ...task, date: '2027-01-01' };
  const other = { ...task, subject: 'Histoire' };
  const next = { ...task, task: 'Lire l’histoire p. 13.' };
  const undated = { ...task, date: '', uncertain: true };
  const result = mergeHomework([undated, later, task], [other, earlier, next]);
  assert.deepEqual(result, [earlier, task, other, next, later, undated]);
  assert.deepEqual(mergeHomework(result, result), result);
});

test('legacy timetable and mixed diary migrate without dropping dated exceptions or checked tasks', () => {
  assert.deepEqual(decodeDiary(null), { lessons: [], homework: [] });
  assert.deepEqual(decodeDiary('[]'), { lessons: [], homework: [] });
  const old = [lesson, { ...lesson, date: '2026-03-31', subject: 'Sortie' }];
  const migrated = decodeDiary(JSON.stringify(old));
  assert.deepEqual(migrated, { lessons: old, homework: [] });
  const mixed = { lessons: old, homework: [{ ...task, done: true }, { ...task, date: '', uncertain: true }] };
  assert.deepEqual(decodeDiary(JSON.stringify(mixed)), mixed);
});

test('reject a corrupt save as a whole, including bad lessons and overlapping old schedules', () => {
  for (const bad of [null, {}, 5, { lessons: [] }, { homework: [] }, [lesson, lesson],
    { lessons: [lesson, lesson], homework: [task] }, { lessons: [lesson], homework: [task, null] },
    { lessons: [lesson], homework: [{ ...task, task: 'exemple.fr' }] }, { lessons: [null], homework: [task] }])
    assert.throws(() => decodeDiary(JSON.stringify(bad)), Error);
  assert.throws(() => decodeDiary('{"lessons":['), SyntaxError);
});

test('independent limits reject oversized arrays without truncating them', () => {
  assert.equal(MAX_HOMEWORK, 400);
  const homework = Array.from({ length: MAX_HOMEWORK }, (_, i) => ({ ...task, task: 'Exercice ' + i }));
  const lessons = Array.from({ length: timetable.MAX_LESSONS }, (_, i) => ({
    ...lesson, start: String(Math.floor(i / 60)).padStart(2, '0') + ':' + String(i % 60).padStart(2, '0'), end: '',
  }));
  assert.deepEqual(decodeDiary(JSON.stringify({ lessons, homework })), { lessons, homework });
  assert.throws(() => decodeDiary(JSON.stringify({ lessons, homework: [...homework, task] })));
  assert.throws(() => decodeDiary(JSON.stringify({ lessons: [...lessons, lesson], homework })));
});
