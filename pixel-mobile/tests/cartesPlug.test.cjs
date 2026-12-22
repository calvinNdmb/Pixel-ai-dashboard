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

const every = global.setInterval;                       // the plug's timer must not keep this test alive
global.setInterval = (...a) => { const t = every(...a); t.unref(); return t; };

function fixture(stored = {}, departures = async () => []) {
  const data = new Map(Object.entries(stored)), states = [];
  const store = {
    async getItemAsync(k) { return data.get(k) ?? null; },
    async setItemAsync(k, v) { data.set(k, v); },
  };
  const appData = load('appData'), timetable = load('timetable'), holidays = load('schoolHolidays');
  const plug = load('cartesPlug', {
    'react-native': { AppState: { currentState: 'active', addEventListener(_, f) { states.push(f); return { remove() { states.splice(states.indexOf(f), 1); } }; } } },
    'expo-secure-store': store, './appData': appData, './timetable': timetable, './schoolHolidays': holidays,
    './busTimes': load('busTimes'), './busDirect': load('busDirect'), './prim': { nextDepartures: departures, PrimError }, './homework': load('homework', { './timetable': timetable }),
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
class PrimError extends Error { constructor(problem) { super(problem); this.problem = problem; } }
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

test('the real time goes with the bus, only while one is due, and a refusal leaves the typed times', async () => {
  const stop = { stop: 'STIF:StopPoint:Q:22113:', line: 'STIF:Line::C01234:', code: '12', name: 'Mairie', toward: 'Collège' };
  const stored = { ...full, pixel_bus_live_v1: JSON.stringify(stop) }, at = t => new Date('2026-12-22T' + t + ':00');
  let asked = 0, reply = async () => [{ at: +at('07:29'), aimed: null, toward: 'Collège', cancelled: false, here: false }];
  const { plug, page, sent } = fixture(stored, async s => { asked++; assert.deepEqual(s, stop); return reply(); });
  plug.cartesPlug.ready(page('phone')); await settle();
  const before = asked;
  await plug.askLive(at('07:10')); await settle();
  assert.equal(asked, before + 1);
  assert.deepEqual(sent.at(-1).bus, { ...route, direct: { date: '2026-12-22', vu: +at('07:10'), heures: { '07:25': '07:29' } } });
  await plug.askLive(new Date(+at('07:10') + 20000)); assert.equal(asked, before + 1);      // too soon
  reply = async () => { throw new PrimError('quota'); };
  await plug.askLive(at('07:14')); await plug.askLive(at('07:20')); assert.equal(asked, before + 2);      // refused: a rest
  await plug.askLive(at('12:00')); assert.equal(asked, before + 2);                       // no bus: nothing asked
  assert.deepEqual((await plug.appData()).bus, route);
});
