// node --test tests/busTimes.test.cjs — no network, location or actual phone storage.
const { test } = require('node:test');
const { Buffer } = require('node:buffer');
const { URL } = require('node:url');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

const source = fs.readFileSync(require.resolve('../src/busTimes.ts'), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const bus = {};
vm.compileFunction(outputText, ['exports'])(bus);
const { parseBusTimes, decodeBus, nextBus, SCHOOL_DAYS, TIME_LIMIT, ROUTE_LIMIT, mapsTransitUrl, withoutTimes } = bus;
const plan = { origin: 'Départ', destination: 'Arrivée', line: 'Bus 1', times: ['07:05', '07:25'], days: SCHOOL_DAYS };

test('typed departures accept French time and short numbers, sort and deduplicate', () => {
  assert.deepEqual(parseBusTimes('7 h 25, 705  07:25; 0750'), ['07:05', '07:25', '07:50']);
  assert.deepEqual(parseBusTimes('00:00 23H59'), ['00:00', '23:59']);
  for (const bad of ['', ' ', '7h5', '7:60', '24:00', '7h15 demain', '25h10', '7:10:00']) {
    assert.equal(parseBusTimes(bad), null, bad);
  }
  assert.equal(parseBusTimes(Array.from({ length: TIME_LIMIT + 1 }, (_, i) => String(700 + i)).join(' ')), null);
});

test('missing schedules stay empty, corrupt records never show invented times', () => {
  assert.equal(decodeBus(null), null);
  assert.throws(() => decodeBus('bad JSON'));
  for (const item of [{ days: [] }, { days: [0] }, { days: [8] }, { days: [false] }, { times: [] },
    { times: ['07:80'] }, { times: ['7:10'] }, { origin: '  ' }, { destination: 'z'.repeat(ROUTE_LIMIT + 1) }]) {
    assert.throws(() => decodeBus(JSON.stringify({ ...plan, ...item })));
  }
  assert.deepEqual(decodeBus(JSON.stringify({ ...plan, times: ['07:25', '07:05', '07:25'] })), plan);
});

test('even the longest journey fits a small SecureStore record', () => {
  const full = { origin: '雨'.repeat(ROUTE_LIMIT), destination: '文'.repeat(ROUTE_LIMIT), line: '漢'.repeat(ROUTE_LIMIT), days: [1, 2, 3, 4, 5, 6, 7],
    times: Array.from({ length: TIME_LIMIT }, (_, n) => '07:' + String(n).padStart(2, '0')) };
  assert.deepEqual(decodeBus(JSON.stringify(full)), full);
  assert.ok(Buffer.byteLength(JSON.stringify(full)) < 2048);
  assert.ok(mapsTransitUrl(full.origin, full.destination).length < 2048);
});

test('next departure, current minute and following bus', () => {
  const first = nextBus(plan, new Date('2026-02-02T06:55:59'));
  assert.equal(first.time, '07:05');
  assert.equal(first.minutes, 10);
  assert.equal(first.countdown, 'Dans 10 min');
  assert.match(first.label, /Aujourd’hui.*lundi 2/);
  const due = nextBus(plan, new Date('2026-02-02T07:05:59'));
  assert.equal(due.countdown, 'Maintenant');
  assert.equal(due.minutes, 0);
  assert.equal(nextBus(plan, new Date('2026-02-02T07:06:00')).time, '07:25');
});

test('tomorrow, weekends, weekly journeys and calendar rollover', () => {
  const tomorrow = nextBus(plan, new Date('2026-02-02T07:26:00'));
  assert.equal(tomorrow.offset, 1);
  assert.match(tomorrow.label, /Demain.*mardi 3/);
  const monday = nextBus(plan, new Date('2026-02-06T15:00:00'));
  assert.equal(monday.offset, 3);
  assert.match(monday.label, /^Lundi 9/);
  const weekly = nextBus({ ...plan, days: [7] }, new Date('2026-12-27T14:00:00'));
  assert.equal(weekly.offset, 7);
  assert.equal(weekly.at.getFullYear(), 2027);
  assert.equal(weekly.at.getDate(), 3);
});

test('local dates survive Paris daylight-saving transitions', t => {
  const previous = process.env.TZ;
  t.after(() => { if (previous === undefined) delete process.env.TZ; else process.env.TZ = previous; });
  process.env.TZ = 'Europe/Paris';
  const sunday = { ...plan, days: [7] };
  assert.equal(nextBus(sunday, new Date('2026-03-28T07:05:00')).minutes, 23 * 60);
  assert.equal(nextBus(sunday, new Date('2026-10-24T07:05:00')).minutes, 25 * 60);
  const missing = nextBus({ ...sunday, times: ['02:10'] }, new Date('2026-03-28T12:00:00'));
  assert.equal(missing.offset, 8);
  assert.equal(missing.at.getHours(), 2);
});

test('a saved journey needs no timetable and removing manual hours preserves both stops', () => {
  const clean = withoutTimes(' Gare ', ' Bibliothèque ');
  assert.deepEqual(decodeBus(JSON.stringify(clean)), { origin: 'Gare', destination: 'Bibliothèque', line: '', days: [], times: [] });
  assert.equal(nextBus(clean, new Date()), null);
  assert.throws(() => decodeBus(JSON.stringify({ ...plan, times: [] })));
});

test('only the two stops are sent to Maps and reserved characters stay in the stop names', () => {
  const origin = 'Place Émile & fils, Bourg', destination = 'École #7?x=3&travelmode=driving';
  const url = new URL(mapsTransitUrl(origin, destination));
  assert.equal(url.origin + url.pathname, 'https://www.google.com/maps/dir/');
  assert.deepEqual([...url.searchParams], [['api', '1'], ['origin', origin], ['destination', destination], ['travelmode', 'transit']]);
  assert.equal(url.hash, '');
  assert.equal(mapsTransitUrl('  ', destination), null);
  assert.equal(mapsTransitUrl(origin, ''), null);
  assert.equal(mapsTransitUrl('Gare', ' gare '), null);
});

test('saving both stops stays local and only the Maps button opens an external URL', async t => {
  const uiSource = fs.readFileSync(require.resolve('../src/Bus.tsx'), 'utf8');
  const js = ts.transpileModule(uiSource, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const calls = [], hooks = new Map();
  let stored = null, chosen = null, slots, index;
  // Render the function components without a device or external apps.
  const node = (type, props) => {
    if (typeof type !== 'function') return { type, ...props };
    const previous = [slots, index];
    if (!hooks.has(type)) hooks.set(type, []);
    slots = hooks.get(type);
    index = 0;
    const result = type(props);
    [slots, index] = previous;
    return result;
  };
  const react = {
    useRef: current => ({ current }),
    useState(initial) {
      const current = slots, i = index++;
      if (!(i in current)) current[i] = typeof initial === 'function' ? initial() : initial;
      return [current[i], value => { current[i] = value; }];
    },
    useEffect(effect) {
      if (!slots.loaded) { slots.loaded = true; t.after(effect()); }
    },
  };
  const deps = {
    react, 'react/jsx-runtime': { jsx: node, jsxs: node },
    'react-native': {
      AppState: { addEventListener: () => ({ remove() {} }) },
      useWindowDimensions: () => ({ width: 568, height: 300 }), StyleSheet: { create: value => value },
      Keyboard: { dismiss() {} }, Linking: { async openURL(url) { calls.push(url); } },
    },
    'expo-secure-store': { async getItemAsync(k) { return k === 'pixel_bus_v1' ? stored : chosen; }, async setItemAsync(k, value) { assert.equal(k, 'pixel_bus_v1'); stored = value; } },
    './back': { LAYER: {}, useBack() {} }, './theme': { C: {} }, './busTimes': bus, './timetable': { DAYS: [] },
    './appData': { BUS_KEY: 'pixel_bus_v1', LIVE_KEY: 'pixel_bus_live_v1', saved() {} }, './busDirect': { decodeStop: () => null }, './cartesPlug': { askAgain() {} },
  };
  const app = {};
  vm.compileFunction(js, ['exports', 'require'])(app, id => deps[id] ?? {});
  const children = x => Array.isArray(x) ? x.flatMap(children) : typeof x === 'object' && x ? [x, ...children(x.children)] : [];
  const render = () => children(node(app.Bus, { onClose() {} }));
  const tap = label => render().find(n => n.onPress && children(n).some(t => t.children === label)).onPress();
  render();
  await new Promise(resolve => setImmediate(resolve));
  const inputs = render().filter(n => n.onChangeText);
  inputs[0].onChangeText('Gare, Orléans');
  inputs[1].onChangeText('Pont, Orléans');
  await tap('Enregistrer le trajet');
  assert.deepEqual(decodeBus(stored), withoutTimes('Gare, Orléans', 'Pont, Orléans'));
  render();
  assert.deepEqual(calls, []);
  await tap('Voir dans Google Maps');
  assert.deepEqual(calls, [mapsTransitUrl('Gare, Orléans', 'Pont, Orléans')]);
});
