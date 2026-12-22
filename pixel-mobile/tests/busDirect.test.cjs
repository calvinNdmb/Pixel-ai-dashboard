// node --test tests/busDirect.test.cjs — the bus in real time: PRIM's answers, read and matched with the typed times.
// The answers below are written by hand from the public format (SIRI Lite stop-monitoring, Navitia). No network, no key.
process.env.TZ = 'Europe/Paris';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load(name, deps = {}, globals = {}) {
  const { outputText } = ts.transpileModule(fs.readFileSync(require.resolve('../src/' + name + '.ts'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const result = {}, names = Object.keys(globals);
  vm.compileFunction(outputText, ['exports', 'require', ...names])(result, id => deps[id], ...names.map(n => globals[n]));
  return result;
}
const direct = load('busDirect');
const { readPlaces, readChoices, decodeStop, readDepartures, waiting, pair } = direct;

const LINE = 'STIF:Line::C01234:', STOP = { stop: 'STIF:StopPoint:Q:22113:', line: LINE, code: '4', name: 'Mairie', toward: 'Collège (Ville)' };
const plan = { origin: 'Mairie', destination: 'Collège', line: '4', days: [1, 2, 3, 4, 5], times: ['07:25', '07:45'] };
const at = t => new Date('2026-12-22T' + t + ':00');         // a Tuesday
const visit = (expected, more = {}, line = LINE) => ({ MonitoringRef: { value: STOP.stop }, MonitoredVehicleJourney: {
  LineRef: { value: line }, DestinationName: [{ value: 'Collège' }],
  MonitoredCall: { StopPointName: [{ value: 'Mairie' }], VehicleAtStop: false, ...(expected ? { ExpectedDepartureTime: at(expected).toISOString() } : {}), ...more } } });
const answer = (...visits) => ({ Siri: { ServiceDelivery: { StopMonitoringDelivery: [{ Status: 'true', MonitoredStopVisit: visits }] } } });
const real = (visits, now) => pair(plan, readDepartures(answer(...visits), LINE), at(now)).heures;

test('stops: only stop areas, and nothing invented from another answer', () => {
  assert.deepEqual(readPlaces({ places: [{ id: 'stop_area:IDFM:71264', name: 'Mairie (Ville)', embedded_type: 'stop_area' },
    { id: 'admin:fr:75056', name: 'Paris' }, { id: 'stop_area:IDFM:1', name: '' }, null] }), [{ id: 'stop_area:IDFM:71264', name: 'Mairie (Ville)' }]);
  for (const bad of [null, 'x', [], {}, { places: 'x' }]) assert.deepEqual(readPlaces(bad), []);
});

test('lines: one choice for each side of the street, the typed line first, in the names of stop-monitoring', () => {
  const row = (point, line, code, toward, more = {}) => ({ stop_point: { id: point, name: 'Mairie' }, route: { line: { id: line, code } }, display_informations: { code, direction: toward }, ...more });
  const list = readChoices({ stop_schedules: [row('stop_point:IDFM:1', 'line:IDFM:C1', '12', 'Gare'), row('stop_point:IDFM:22113', 'line:IDFM:C01234', '4', 'Collège (Ville)'),
    row('stop_point:IDFM:22113', 'line:IDFM:C01234', '4', 'Collège (Ville)'), row('stop_point:IDFM:22114', 'line:IDFM:C01234', '4', 'Port'),
    row('stop_point:IDFM:monomodalStopPlace:43135', 'line:IDFM:C01728', 'D', 'Melun'), row('stop_point:other:3', 'line:IDFM:C2', '5', 'Nulle part'),
    { stop_point: { id: 'stop_point:IDFM:9', name: 'Mairie' }, display_informations: { code: '2', direction: 'Parc' }, links: [{ type: 'line', id: 'line:IDFM:C9' }] }] }, 'Bus 4');
  assert.deepEqual(list.map(c => c.code + ' ' + c.toward), ['4 Collège (Ville)', '4 Port', '2 Parc', '12 Gare', 'D Melun']);
  assert.deepEqual(list[0], STOP);
  assert.equal(list[2].line, 'STIF:Line::C9:');
  assert.equal(list[4].stop, 'STIF:StopArea:SP:43135:');
  assert.deepEqual(decodeStop(JSON.stringify(STOP)), STOP);
  for (const bad of [null, '{', '{}', JSON.stringify({ ...STOP, stop: 'x' }), JSON.stringify({ ...STOP, line: '4' })]) assert.equal(decodeStop(bad), null);
});

test('next buses: sorted, only this line; an empty list is an answer, an error is not', () => {
  const buses = readDepartures(answer(visit('07:41'), visit('07:29', { VehicleAtStop: true }), visit('07:20', {}, 'STIF:Line::C9:'), visit(null)), LINE);
  assert.deepEqual(buses.map(b => [direct.clock(b.at), b.here, b.toward]), [['07:29', true, 'Collège'], ['07:41', false, 'Collège']]);
  assert.deepEqual(readDepartures(answer(), LINE), []);
  for (const bad of [null, {}, { Siri: {} }, { Siri: { ServiceDelivery: { StopMonitoringDelivery: [{ Status: 'false' }] } } }]) assert.equal(readDepartures(bad, LINE), null);
});

test('the 7:25 is the nearest real bus: early, late, never the one of another typed time', () => {
  assert.deepEqual(real([visit('07:29'), visit('07:47')], '07:10'), { '07:25': '07:29', '07:45': '07:47' });
  assert.deepEqual(real([visit('07:22')], '07:10'), { '07:25': '07:22' });
  assert.deepEqual(real([visit('07:42')], '07:10'), { '07:45': '07:42' });
  assert.deepEqual(real([visit('07:15'), visit('08:20')], '07:10'), {});
  assert.deepEqual(real([], '07:10'), {});
});

test('the timetable’s own hour decides, and a cancelled bus says so', () => {
  assert.deepEqual(real([visit('07:41', { AimedDepartureTime: at('07:25').toISOString() })], '07:20'), { '07:25': '07:41' });
  assert.deepEqual(real([visit(null, { AimedDepartureTime: at('07:25').toISOString(), DepartureStatus: 'cancelled' }), visit('07:46')], '07:10'), { '07:25': null, '07:45': '07:46' });
});

test('asked for only around a bus of today', () => {
  assert.equal(waiting(plan, at('07:10')), 15);
  assert.equal(waiting(plan, at('08:00')), -15);
  assert.equal(waiting(plan, at('06:00')), null);
  assert.equal(waiting(plan, at('09:00')), null);
  assert.equal(waiting(plan, new Date('2026-12-26T07:10:00')), null);
  assert.deepEqual(pair(plan, [], new Date('2026-12-26T07:10:00')).heures, {});
});

const PRIM_KEY = 'x'.repeat(32);
function prim(reply, stored = { prim_api_key: PRIM_KEY }) {
  const asked = [], store = { async getItemAsync(k) { return stored[k] ?? null; }, async setItemAsync(k, v) { stored[k] = v; }, async deleteItemAsync(k) { delete stored[k]; } };
  const fetch = async (url, init) => { asked.push({ url, init }); const r = await reply(url); return { status: r.status ?? 200, text: async () => (typeof r.body === 'string' ? r.body : JSON.stringify(r.body)) }; };
  return { ...load('prim', { 'expo-secure-store': store, './busDirect': direct }, { fetch }), asked, stored };
}

test('the key goes in the header, only to PRIM, and the stop is the only thing said', async () => {
  const p = prim(() => ({ body: answer(visit('07:29')) }));
  assert.equal((await p.nextDepartures(STOP)).length, 1);
  assert.equal(p.asked[0].url, 'https://prim.iledefrance-mobilites.fr/marketplace/stop-monitoring?MonitoringRef=STIF%3AStopPoint%3AQ%3A22113%3A&LineRef=STIF%3ALine%3A%3AC01234%3A');
  assert.equal(p.asked[0].init.headers.apikey, PRIM_KEY);
  assert.ok(!p.asked[0].url.includes(PRIM_KEY));
  const none = prim(() => { throw new Error('never'); }, {});
  await assert.rejects(none.nextDepartures(STOP), e => e.problem === 'no_key');
  assert.equal(none.asked.length, 0);
});

test('a refused pair of stop and line: the stop alone is asked for, and only the line is kept', async () => {
  const refused = { status: 400, body: { Siri: { ServiceDelivery: { StopMonitoringDelivery: [{ Status: 'false',
    ErrorCondition: { ErrorInformation: { ErrorText: 'Le couple MonitoringRef/LineRef n\'existe pas' } } }] } } } };
  const p = prim(url => (url.includes('LineRef') ? refused : { body: answer(visit('07:29'), visit('07:31', {}, 'STIF:Line::C9:')) }));
  assert.deepEqual((await p.nextDepartures(STOP)).map(b => direct.clock(b.at)), ['07:29']);
  await p.nextDepartures(STOP);
  assert.deepEqual(p.asked.map(a => a.url.includes('LineRef')), [true, false, false]);
  const gone = prim(() => refused);
  await assert.rejects(gone.nextDepartures(STOP), e => e.problem === 'unknown');
  assert.equal(gone.asked.length, 2);
  const quota = prim(() => ({ status: 429, body: {} }));
  await assert.rejects(quota.nextDepartures(STOP), e => e.problem === 'quota');
  assert.equal(quota.asked.length, 1);
});

test('each refusal has its own words, and none passes for « no bus »', async () => {
  const cases = [[{ status: 401, body: {} }, 'key'], [{ status: 403, body: { message: 'no' } }, 'key'], [{ status: 403, body: '<!DOCTYPE html><title>Just a moment...' }, 'blocked'],
    [{ status: 429, body: {} }, 'quota'], [{ status: 404, body: {} }, 'unknown'], [{ status: 500, body: {} }, 'format'], [{ body: 'x' }, 'format'], [{ body: {} }, 'format']];
  for (const [reply, problem] of cases) {
    await assert.rejects(prim(() => reply).nextDepartures(STOP), e => e.problem === problem && !!prim(() => reply).primMessage(e), problem);
  }
  await assert.rejects(prim(() => { throw new Error('offline'); }).nextDepartures(STOP), e => e.problem === 'network');
});

test('a key is kept only once PRIM let it in', async () => {
  assert.equal(direct && prim(() => ({ body: {} })).looksLikePrimKey('sk short'), false);
  await prim(() => ({ body: { places: [] } })).checkPrimKey(PRIM_KEY);
  await prim(() => ({ status: 404, body: {} })).checkPrimKey(PRIM_KEY);
  await assert.rejects(prim(() => ({ status: 401, body: {} })).checkPrimKey(PRIM_KEY));
  await assert.rejects(prim(() => ({ status: 403, body: '<html>' })).checkPrimKey(PRIM_KEY));
});
