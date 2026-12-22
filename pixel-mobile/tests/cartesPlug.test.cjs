// node --test tests/cartesPlug.test.cjs — the bus and diary handed to the « Cartes » page. No device required.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load(name, deps = {}) {
  const { outputText } = ts.transpileModule(fs.readFileSync(require.resolve('../src/' + name + '.ts'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const result = {};
  vm.compileFunction(outputText, ['exports', 'require'])(result, id => deps[id]);
  return result;
}

const route = { origin: 'Mairie', destination: 'Collège', line: '12', days: [1, 2], times: ['07:25'] };
const lesson = { day: 1, date: '', week: 'B', start: '08:00', end: '09:00', subject: 'Maths' };
const work = { subject: 'Anglais', date: '2026-12-18', task: 'Apprendre les verbes.' };
const calendar = { cycle: 2, anchor: '2026-09-07', pause: false, zone: 'C', breaks: [{ start: '2027-03-01', end: '2027-03-02', label: 'Stage' }] };

function fixture(stored = {}) {
  const data = new Map(Object.entries(stored)), states = [];
  const store = {
    async getItemAsync(k) { return data.get(k) ?? null; },
    async setItemAsync(k, v) { data.set(k, v); },
  };
  const appData = load('appData'), timetable = load('timetable'), holidays = load('schoolHolidays');
  const plug = load('cartesPlug', {
    'react-native': { AppState: { addEventListener(_, f) { states.push(f); return { remove() { states.splice(states.indexOf(f), 1); } }; } } },
    'expo-secure-store': store, './appData': appData, './timetable': timetable, './schoolHolidays': holidays,
    './busTimes': load('busTimes'), './homework': load('homework', { './timetable': timetable }),
    './schoolCalendar': load('schoolCalendar', { './schoolHolidays': holidays, './timetable': timetable }),
  });
  const sent = [];
  const page = (kind, origin) => ({ kind, view: 0, origin, inject(js) {
    const protocol = kind === 'phone' ? 'file:' : 'http:';
    vm.compileFunction(js, ['window', 'PixelApp', 'location'])(
      { PixelApp: { agenda() {} } }, { agenda: value => sent.push(value) }, { protocol, origin: origin ?? 'null' });
  } });
  return { data, states, appData, plug, sent, page };
}
const settle = async () => { for (let i = 0; i < 5; i++) await new Promise(resolve => setImmediate(resolve)); };
const full = { pixel_bus_v1: JSON.stringify(route), pixel_timetable_v1: JSON.stringify({ lessons: [lesson], homework: [work] }),
  pixel_school_calendar_v1: JSON.stringify(calendar) };

test('the data has the shape of the contract, with the week letter and the holidays', async () => {
  const { plug } = fixture(full);
  const { bus, ecole } = await plug.appData('2026-12-22');
  assert.deepEqual(bus, route);
  assert.deepEqual(ecole.lessons, [lesson]);
  assert.deepEqual(ecole.homework, [work]);
  assert.equal(ecole.semaine, 'B');
  assert.deepEqual(ecole.vacances[0], ['2026-12-20', '2027-01-03']);
  assert.ok(ecole.vacances.some(([a]) => a === '2027-03-01'));
  assert.ok(ecole.vacances.every(([, b]) => b >= '2026-12-15'));
});

test('unreadable records are null, and a phone that never had any sends nothing', async () => {
  const bad = fixture({ pixel_bus_v1: '{', pixel_timetable_v1: '[{}]' });
  assert.deepEqual(await bad.plug.appData(), { bus: null, ecole: null });
  const empty = fixture();
  empty.plug.cartesPlug.ready(empty.page('phone'));
  await settle();
  assert.equal(empty.sent.length, 0);
});

test('a phone with only the bus never erases the diary another phone sent', async () => {
  const { plug, page, sent, data, appData } = fixture({ pixel_bus_v1: JSON.stringify(route), pixel_timetable_v1: '{"lessons":[],"homework":[]}', pixel_school_calendar_v1: JSON.stringify(calendar) });
  plug.cartesPlug.ready(page('pi', 'http://pixel.local:8080')); await settle();
  assert.deepEqual(sent, [{ bus: route }]);
  data.delete('pixel_bus_v1'); appData.saved(); await settle();
  assert.deepEqual(sent[1], { bus: null });
});

test('sent when ready, back in front, saved and reached; erased data is sent as null; not to another site', async () => {
  const { plug, page, sent, states, data, appData } = fixture(full);
  const pi = page('pi', 'http://pixel.local:8080');
  plug.cartesPlug.ready(pi); await settle();
  states[0]('background'); states[0]('active'); await settle();
  plug.cartesPlug.message({ pi: true }, pi); await settle();
  assert.equal(sent.length, 3);
  for (const k of Object.keys(full)) data.delete(k);
  appData.saved(); await settle();
  assert.deepEqual(sent[3], { bus: null, ecole: null });
  pi.inject = js => vm.compileFunction(js, ['window', 'PixelApp', 'location'])({ PixelApp: { agenda() {} } },
    { agenda: assert.fail }, { protocol: 'https:', origin: 'https://example.org' });
  appData.saved(); await settle();
  plug.cartesPlug.gone(pi);
  assert.equal(states.length, 0);
});

test('a ticked homework is kept in the diary, and the page can open the app screens', async () => {
  const { plug, page, data } = fixture(full);
  const phone = page('phone'), opened = [];
  plug.onOpen(id => opened.push(id));
  const cle = work.date + '|' + work.subject + '|' + work.task;
  const read = () => JSON.parse(data.get('pixel_timetable_v1')).homework[0];
  plug.cartesPlug.message({ devoir: { cle, fait: true } }, phone); await settle();
  assert.equal(read().done, true);
  plug.cartesPlug.message({ devoir: { cle, fait: false } }, phone); await settle();
  assert.equal('done' in read(), false);
  plug.cartesPlug.message({ devoir: { cle: 'inconnu', fait: true } }, phone);
  plug.cartesPlug.message({ ouvre: 'bus' }, phone);
  plug.cartesPlug.message({ ouvre: 'autre' }, phone);
  await settle();
  assert.deepEqual(opened, ['bus']);
});
