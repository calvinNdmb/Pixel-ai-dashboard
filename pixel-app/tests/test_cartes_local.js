// The new page without the Pi, in a real browser:  node tests/test_cartes_local.js [--shots DIR]
// Builds the phone app's offline file (tools/build_cartes_bundle.py) and opens it as file://, the network blocked:
// no console error and no request at all; Pixel in 3D; the home screen; the cartes.* actions and the coins with the
// server's rules; a purchase, a meal, the settings and the school diary survive a reload; the weather of the next hours.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const APP = path.join(__dirname, '..');
const SHOTS = (i => (i >= 0 ? process.argv[i + 1] : null))(process.argv.indexOf('--shots'));
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let fails = 0;
const check = (name, ok, info = '') => { console.log((ok ? 'OK   ' : 'FAIL ') + name + (!ok && info ? `  [${info}]` : '')); if (!ok) fails++; };

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-cartes-')), FILE = path.join(tmp, 'pixel-cartes.html');
execFileSync('python3', [path.join(APP, 'tools', 'build_cartes_bundle.py'), FILE], { stdio: ['ignore', 'pipe', 'inherit'] });
const html = fs.readFileSync(FILE, 'utf8'), bare = html.replace(/<script>[\s\S]*?<\/script>/g, '');
check('one file, under 6 MB, nothing to fetch in its markup and styles', html.length < 6e6 && !/<link\b/i.test(bare) && !/\ssrc=["'](?!data:)/i.test(bare) && !/url\((?!\s*["']?(data:|#|%23))/.test(bare), String(html.length));
check('…window.PIXEL_LOCAL and PIXEL_3D_DEDANS set before any script', html.indexOf('window.PIXEL_3D_DEDANS = true') > 0 && html.indexOf('window.PIXEL_3D_DEDANS = true') < html.indexOf('<script>/* '));

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 891, height: 411 }, hasTouch: true });
  const errors = [], requests = [];
  await context.route(/^https?:|^wss?:/, r => r.abort());
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  page.on('request', r => { const u = r.url(); if (!/^(data|blob):/.test(u) && u !== 'file://' + FILE) requests.push(u.slice(0, 120)); });
  page.on('websocket', w => requests.push(w.url()));
  const S = () => page.evaluate(() => JSON.parse(JSON.stringify(Pont.S)));
  const act = async (name, args) => { await page.evaluate(([n, a]) => Pont.agir(n, a), [name, args || {}]); await page.waitForTimeout(120); };
  const ready = () => page.waitForFunction(() => window.Pont && Pont.enLigne && Pont.S.cartes && Pont.S.cartes.theme && window.Kit && Kit.pixel, null, { timeout: 15000 });

  await page.goto('file://' + FILE);
  const alive = await ready().then(() => true, () => false);
  check('the page lives: linked to the hub in the page, Pixel in 3D (window.Kit.pixel)', alive, errors.slice(0, 3).join(' | '));
  if (!alive) { await browser.close(); process.exit(1); }
  await page.waitForTimeout(1200);
  check('the home screen', await page.locator('#table').isVisible() && await page.locator('#table .main .dessus').isVisible());
  check('Pont.ici is local', await page.evaluate(() => Pont.ici === 'local'));
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'accueil.png') });

  let s = await S();
  check('nothing made up at the start', s.cartes.bus === null && s.cartes.ecole === null && !s.cartes.acquis.length && s.cartes.habit === null && s.boutique.pieces === 20 && !s.weather.days, JSON.stringify([s.cartes, s.boutique.pieces]));
  await act('cartes.acheter', { sorte: 'habits', id: 'noeud' });
  check('too poor: not bought', !(await S()).cartes.acquis.length && (await S()).boutique.pieces === 20);
  for (let i = 0; i < 4; i++) await act('cartes.jeu', { n: 10 });
  s = await S(); check('games: coins up to 30 a day', s.cartes.jeux.gagne === 30 && s.boutique.pieces === 50, JSON.stringify([s.cartes.jeux, s.boutique.pieces]));
  await act('cartes.acheter', { sorte: 'habits', id: 'noeud' });
  await act('cartes.acheter', { sorte: 'habits', id: 'noeud' });
  s = await S(); check('bought once, and worn', s.cartes.habit === 'noeud' && s.cartes.acquis.join() === 'habits:noeud' && s.boutique.pieces === 10, JSON.stringify([s.cartes, s.boutique.pieces]));
  await act('cartes.regle', { theme: 'neon', skin: 'menthe', son: 30 });
  s = await S(); check('cartes.regle: a free article, not one that was not bought', s.cartes.theme === 'prune' && s.cartes.skin === 'menthe' && s.cartes.son === 30, JSON.stringify(s.cartes));
  await act('nourrir.donner', { plat: 'pomme', choisi: true }); await page.waitForTimeout(200);
  s = await S(); const meal = s.nourrir.dernier;
  const coins = 10 + (!meal || ['plein', 'refuse'].includes(meal.reaction) ? 0 : meal.reaction === 'prefere' ? 2 : 1);
  check('a meal, and its coin', !!meal && meal.plat === 'pomme' && s.boutique.pieces === coins, JSON.stringify([meal, s.boutique.pieces]));
  await act('cmd', { text: 'exo' }); await act('lab.exos', { juste: true }); await page.waitForTimeout(200);
  s = await S(); check('a right answer: 2 coins', s.boutique.pieces === coins + 2, JSON.stringify([s.boutique.pieces, s.exos.stats]));
  await act('cartes.agenda', { bus: { origin: 'Maison', destination: 'Collège', line: '4', days: [2, 1, 1], times: ['07:25'] },
    ecole: { lessons: [{ day: 1, date: '2027-01-04', start: '08:00', end: '09:00', subject: 'Maths' }], homework: [{ date: '2027-01-05', subject: 'SVT', task: 'La fleur' }], semaine: 'A', vacances: [['2026-12-19', '2027-01-04']] } });
  await act('cartes.devoir', { cle: '2027-01-05|SVT|La fleur', fait: true });
  s = await S(); check('cartes.agenda checked, cartes.devoir ticks', s.cartes.bus.times.join() === '07:25' && s.cartes.bus.days.join() === '1,2' && s.cartes.ecole.lessons[0].day === 1 && s.cartes.ecole.homework[0].done === true && s.cartes.maj > 0, JSON.stringify(s.cartes));
  await act('cartes.agenda', { bus: { origin: 'x', destination: 'y', days: [9], times: ['07:25'] } });
  check('a wrong bus changes nothing', (await S()).cartes.bus.line === '4');
  await act('sys.bright', { to: 0.6 });
  check('sys.bright {to}', (await S()).sys.bright === 0.6);
  const before = await S();
  await page.waitForTimeout(1100);
  await page.reload(); await ready(); await page.waitForTimeout(500);
  s = await S();
  check('after a reload: the purchase, the purse and the settings', s.cartes.habit === 'noeud' && s.cartes.skin === 'menthe' && s.cartes.acquis.join() === 'habits:noeud' && s.boutique.pieces === before.boutique.pieces && s.sys.bright === 0.6, JSON.stringify([s.cartes, s.boutique.pieces, before.boutique.pieces]));
  check('…the meal and the diary', !!s.nourrir.dernier && s.nourrir.dernier.plat === 'pomme' && !!s.cartes.ecole && s.cartes.ecole.homework[0].done === true && s.cartes.bus.line === '4');
  check('no error in the console', !errors.length, errors.slice(0, 4).join(' | '));
  check('no request outside file:, data:, blob:', !requests.length, requests.slice(0, 4).join(' '));

  /* the weather, Open-Meteo answered here */
  const at = new Date(); at.setMinutes(0, 0, 0);
  const local = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}:00`;
  const hours = Array.from({ length: 48 }, (_, i) => new Date(at.getTime() + (i - 12) * 3600000)), days = [0, 1, 2, 3, 4].map(i => local(new Date(at.getTime() + i * 864e5)).slice(0, 10));
  const five = v => days.map(() => v), all = v => hours.map(() => v);
  await context.unroute(/^https?:|^wss?:/);
  await context.route(/^https:/, r => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(r.request().url().includes('geocoding')
    ? { results: [{ name: 'Lyon', latitude: 45.7, longitude: 4.8 }] }
    : { current: { temperature_2m: 4, weather_code: 3, wind_speed_10m: 9, relative_humidity_2m: 70 }, daily: { time: days, weather_code: five(3), temperature_2m_max: five(9), temperature_2m_min: five(1), wind_speed_10m_max: five(12), relative_humidity_2m_mean: five(70) },
      hourly: { time: hours.map(local), temperature_2m: all(6), weather_code: all(61), precipitation_probability: all(80) } }) }));
  await act('cmd', { text: 'météo Lyon' }); await page.waitForTimeout(800);
  s = await S(); const h = (s.weather || {}).heures || [];
  check('weather.heures: the next 24 hours', h.length === 24 && h[0].h === at.getHours() && h[0].t === 6 && h[0].kind === 'pluie' && h[0].pluie === 80, JSON.stringify([h.length, h[0]]));

  await browser.close();
  console.log(fails ? `${fails} FAILED` : 'ALL OK');
  process.exit(fails ? 1 : 0);
})();
