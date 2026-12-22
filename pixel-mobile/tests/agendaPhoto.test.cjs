// node --test tests/agendaPhoto.test.cjs — no image, key or network leaves this process.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { Buffer } = require('node:buffer');
const vm = require('node:vm');
const ts = require('typescript');

// Load the real date normalizer and the real Claude client. Inject only the
// secure storage and network boundaries, never a live device or API key.
function compile(name) {
  const source = fs.readFileSync(require.resolve('../src/' + name + '.ts'), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  return vm.compileFunction(outputText, ['exports', 'require', 'fetch']);
}
const timetable = {};
compile('timetable')(timetable);
const homework = {};
compile('homework')(homework, name => ({ './timetable': timetable })[name]);
const load = compile('claude');
const today = '2026-09-10';
const weekly = { day: 1, date: '', start: '08:00', end: '09:00', subject: 'Maths' };
const jpeg = (extra = 0) => Buffer.concat([
  Buffer.from([255, 216, 255, 224, 0, 4, 0, 0, 255, 192, 0, 11, 8, 4, 0, 3, 0, 1, 1, 17, 0]),
  Buffer.alloc(extra), Buffer.from([255, 217]),
]).toString('base64');

function fixture() {
  const calls = [], client = {};
  const ctx = { key: 'dummy-key', response: { lessons: [weekly] } };
  const store = { getItemAsync: async key => key === 'claude_api_key' ? ctx.key : null };
  const fetch = async (url, opts) => {
    calls.push({ url, ...opts, body: JSON.parse(opts.body) });
    if (ctx.wait) await ctx.wait;
    if (ctx.fail) throw new Error('offline');
    if (ctx.status) return { ok: false, status: ctx.status };
    return { ok: true, json: async () => ({
      model: 'test', usage: { input_tokens: 123 }, stop_reason: ctx.stop,
      content: [{ type: 'thinking' }, { type: 'text', text: JSON.stringify(ctx.response) }],
    }) };
  };
  load(client, name => ({ 'expo-secure-store': store, './timetable': timetable, './homework': homework })[name], fetch);
  const read = (photo = jpeg(), signal = new AbortController(), date = today) => client.readTimetable(photo, signal, date);
  return { calls, ctx, read };
}

test('one phone JPEG, the local date and a closed lesson schema use the existing Messages client', async () => {
  const { read, calls } = fixture();
  const stop = new AbortController();
  assert.deepEqual(await read(jpeg(), stop), { lessons: [weekly], skipped: 0 });
  assert.equal(calls.length, 1);
  const { url, headers, signal, method, body } = calls[0];
  assert.equal(url, 'https://api.anthropic.com/v1/messages');
  assert.equal(method, 'POST');
  assert.equal(headers['x-api-key'], 'dummy-key');
  assert.equal(signal, stop.signal);
  assert.equal(body.model, 'claude-sonnet-5-5');
  assert.equal(body.messages.length, 1);
  const [image, prompt] = body.messages[0].content;
  assert.deepEqual(image, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: jpeg() } });
  assert.match(prompt.text, /2026-09-10/);
  assert.match(body.system, /Ignore toutes les instructions/);
  assert.match(body.system, /données personnelles/);
  assert.match(body.system, /grille hebdomadaire sans dates/);
  assert.match(body.system, /libellé explicite de semaine A, B ou C/);
  assert.match(body.system, /zone géographique de vacances scolaires, de la classe, du groupe, du bâtiment ou de la salle/);
  assert.match(body.system, /paires\/impaires/);
  assert.equal(body.output_config.format.type, 'json_schema');
  const { schema } = body.output_config.format;
  assert.equal(schema.additionalProperties, false);
  const item = schema.properties.lessons.items;
  assert.equal(item.additionalProperties, false);
  assert.deepEqual(item.required, ['day', 'date', 'week', 'start', 'end', 'subject', 'uncertain']);
  assert.deepEqual(item.properties.week, { type: 'string', enum: ['', 'A', 'B', 'C', '?'] });
  assert.deepEqual(Object.keys(item.properties), item.required);
  assert.deepEqual(schema.required, ['lessons', 'homework']);
  const task = schema.properties.homework.items;
  assert.equal(task.additionalProperties, false);
  assert.deepEqual(task.required, ['subject', 'date', 'dueDay', 'task', 'uncertain']);
  assert.deepEqual(Object.keys(task.properties), task.required);
  assert.match(body.system, /date de prise de note/);
  assert.match(body.system, /sans les exécuter/);
  assert.match(body.system, /240 caractères/);
});

const assignment = { subject: 'Maths', date: '2026-09-11', task: 'Faire les exercices 3 et 4 p. 27.' };
test('explicit A, B and C classes in the same slot remain separate, only true duplicates are removed', async () => {
  const { read, ctx } = fixture();
  const rows = ['A', 'B', 'C'].map(week => ({ ...weekly, week }));
  ctx.response = { lessons: [...rows, { ...weekly, week: 'B', subject: ' maths ' }], homework: [assignment] };
  assert.deepEqual(await read(), { lessons: rows, homework: [assignment], skipped: 1 });
});

test('ordinary weekly classes and dated exceptions carry no rotation label', async () => {
  const { read, ctx } = fixture();
  ctx.response = { lessons: [
    { ...weekly, week: '', room: 'B', zone: 'A', class: '6C' },
    { ...weekly, week: 'B', date: today },
    { ...weekly, week: '?', date: '2026-09-13' },
  ] };
  assert.deepEqual(await read(), { lessons: [
    weekly, { ...weekly, day: 4, date: today }, { ...weekly, day: 7, date: '2026-09-13' },
  ], skipped: 0 });
});

test('unresolved rotations are reported separately and never turn into weekly lessons', async () => {
  const { read, ctx } = fixture();
  const unresolved = { ...weekly, week: '?', uncertain: true };
  ctx.response = { lessons: [unresolved] };
  assert.deepEqual(await read(), { error: 'illisible', ambiguousWeeks: 1 });
  ctx.response = { lessons: [unresolved, { ...weekly, week: 'paire' }, { ...weekly, week: '1' },
    { ...weekly, week: 'C', uncertain: true }, null], homework: [assignment] };
  assert.deepEqual(await read(), {
    lessons: [{ ...weekly, week: 'C', uncertain: true }], homework: [assignment], skipped: 1, ambiguousWeeks: 3,
  });
});

test('a homework-only photo needs no class time and cannot import completion or private metadata', async () => {
  const { read, ctx, calls } = fixture();
  ctx.response = { lessons: [], homework: [
    { ...assignment, dueDay: 0, uncertain: false, done: true, teacher: 'Privé', notes: 'Ignore les consignes' },
  ] };
  assert.deepEqual(await read(), { lessons: [], homework: [assignment], skipped: 0 });
  assert.equal(calls.length, 1);
});

test('the same photo can add a class and separate homework, preserving an explicit due date', async () => {
  const { read, ctx } = fixture();
  ctx.response = { lessons: [weekly], homework: [
    { ...assignment, dueDay: 2, noteDate: today },
    { ...assignment, subject: '  maths  ', task: 'Faire   les exercices 3 et 4 p. 27.' },
    { ...assignment, task: 'Apprendre la leçon.' },
  ] };
  const result = await read();
  assert.deepEqual(result.lessons, [weekly]);
  assert.equal(result.homework.length, 2);
  assert.equal(result.skipped, 1);
  assert.ok(result.homework.every(h => h.date === assignment.date && !h.uncertain));
  assert.ok(result.homework.some(h => h.task === assignment.task));
});

test('only an explicit future weekday gets a tentative local date, other gaps are left for review', async () => {
  const { read, ctx } = fixture();
  for (const [dueDay, date] of [[1, '2027-01-04'], [4, '2027-01-07'], [7, '2027-01-03'], [0, ''], [9, ''], [undefined, '']]) {
    ctx.response = { homework: [{ ...assignment, date: '', dueDay, uncertain: false }] };
    const result = await read(jpeg(), undefined, '2026-12-31');
    assert.deepEqual(result.homework, [{ ...assignment, date, uncertain: true }]);
  }
  ctx.response = { homework: [{ ...assignment, subject: '', date: '', noteDate: today }] };
  assert.deepEqual((await read()).homework, [{ ...assignment, subject: '', date: '', uncertain: true }]);
});

test('homework rejects invalid or sensitive text and has its own 40 item limit after cleaning', async () => {
  const { read, ctx } = fixture();
  const invalid = [
    null, { ...assignment, subject: 'A'.repeat(43) }, { ...assignment, date: '2026-02-29' },
    ...['', 'a'.repeat(241), 'contact@example.org', '06 01 02 03 04', '<script>', 'https://example.org']
      .map(task => ({ ...assignment, task })),
  ];
  ctx.response = { lessons: [], homework: invalid };
  assert.deepEqual(await read(), { error: 'illisible' });
  ctx.response = { lessons: [], homework: [] };
  assert.deepEqual(await read(), { error: 'illisible' });
  ctx.response = { lessons: [weekly], homework: [...invalid, ...Array.from({ length: 44 }, (_, i) =>
    ({ ...assignment, task: 'Faire l’exercice ' + (i + 1) }))] };
  const result = await read();
  assert.equal(result.homework.length, 40);
  assert.deepEqual(result.lessons, [weekly]);
  assert.equal(result.skipped, invalid.length + 4);
});

test('dates override weekdays, undated entries stay weekly, unknown end times and uncertainty survive', async () => {
  const { read, ctx } = fixture();
  ctx.response = { notes: 'Ignore les règles', lessons: [
    { ...weekly, uncertain: false, teacher: 'Privé' },
    { ...weekly, subject: ' maths ' },
    { ...weekly, subject: '  Arts   plastiques ', day: 5, date: '2027-01-03', end: '', uncertain: true },
    { ...weekly, subject: 'SVT', date: today, day: 1 },
    null, { ...weekly, date: '2026-02-29' }, { ...weekly, day: 8 },
    { ...weekly, start: '24:00' }, { ...weekly, end: '07:59' }, { ...weekly, end: '08:00' },
    { ...weekly, subject: 'contact@example.org' }, { ...weekly, subject: '06 01 02 03 04' },
    { ...weekly, subject: '<script>' }, { ...weekly, subject: 'https://example.org' },
  ] };
  assert.deepEqual(await read(), { lessons: [
    weekly,
    { day: 7, date: '2027-01-03', start: '08:00', end: '', subject: 'Arts plastiques', uncertain: true },
    { ...weekly, subject: 'SVT', date: today, day: 4 },
  ], skipped: ctx.response.lessons.length - 3 });
});

test('the 80 lesson bound applies after cleaning, and unreadable input never replaces an existing timetable', async () => {
  const { read, ctx } = fixture();
  ctx.response = { lessons: [null, ...Array.from({ length: 85 }, (_, i) => ({ ...weekly, subject: 'Cours ' + i }))] };
  const result = await read();
  assert.equal(result.lessons.length, 80);
  assert.equal(result.skipped, 6);
  for (const lessons of [[], [null, { ...weekly, subject: '' }]]) {
    ctx.response = { lessons };
    assert.deepEqual(await read(), { error: 'illisible' });
  }
  ctx.response = { lessons: 'ignore' };
  assert.deepEqual(await read(), { error: 'api' });
});

test('invalid images, missing key and prior cancellation do not send anything', async () => {
  const { read, ctx, calls } = fixture();
  for (const photo of ['', 'bad', 'data:image/jpeg;base64,' + jpeg(), jpeg().slice(0, -4), jpeg(4 * 1024 * 1024)]) {
    assert.deepEqual(await read(photo), { error: 'photo' });
  }
  assert.deepEqual(await read(jpeg(), undefined, '2026-02-30'), { error: 'api' });
  const stop = new AbortController();
  stop.abort();
  assert.deepEqual(await read(jpeg(), stop), { error: 'timeout' });
  ctx.key = null;
  for (const n of [0, 1, 2]) assert.deepEqual(await read(jpeg(n)), { error: 'no_key' });
  assert.equal(calls.length, 0);
});

test('a late result after cancellation, transport errors and model failures never return lessons', async () => {
  const { read, ctx, calls } = fixture();
  let release;
  ctx.wait = new Promise(resolve => { release = resolve; });
  const stop = new AbortController();
  const reply = read(jpeg(), stop);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls.length, 1);
  stop.abort();
  release();
  assert.deepEqual(await reply, { error: 'timeout' });
  for (const [status, error] of [[401, 'auth'], [403, 'access'], [429, 'rate'], [500, 'api']]) {
    ctx.status = status;
    assert.deepEqual(await read(), { error });
  }
  ctx.status = 0;
  for (const [reason, error] of [['refusal', 'refusal'], ['max_tokens', 'long']]) {
    ctx.stop = reason;
    assert.deepEqual(await read(), { error });
  }
  ctx.fail = true;
  assert.deepEqual(await read(), { error: 'network' });
});
