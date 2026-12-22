// Pixel's shop in a real browser:  node tests/test_boutique.js [--shots DIR]
// Starts a demo server (port 8177, BOUTIQUE_PORT=… for another, a temporary data folder, every theme on), then, in Chromium:
// - Pixel Lab still exercises the standalone catalogue, icons, parser, trial, purchase and reaction scenes.
// - The old page (/ancien) must not offer any shop or old wardrobe controls, even after old actions. His coins are spent in « Cartes » (tests/test_cartes.py).
// Playwright must be installed (require('playwright')); nothing else.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path'), net = require('net');
const APP = path.join(__dirname, '..'), PORT = Number(process.env.BOUTIQUE_PORT) || 8177, BASE = `http://127.0.0.1:${PORT}`;
const SHOTS = (i => (i >= 0 ? process.argv[i + 1] : null))(process.argv.indexOf('--shots'));
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let fails = 0;
const check = (name, ok, info = '') => { console.log((ok ? 'OK   ' : 'FAIL ') + name + (!ok && info ? `  [${info}]` : '')); if (!ok) fails++; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const portOpen = () => new Promise(r => { const s = net.connect(PORT, '127.0.0.1'); s.on('connect', () => { s.destroy(); r(true); }); s.on('error', () => r(false)); });
const until = async (fn, ms = 6000, step = 100) => { const end = Date.now() + ms; let v; while (Date.now() < end) { if ((v = await fn())) return v; await wait(step); } return v; };
const THEMES = ['retro', 'moderne', 'manga', 'neon', 'croquis', 'lcd'];

/* ---------- the demo server, and our own WebSocket to it ---------- */
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-boutique-')), cfg = path.join(tmp, 'config.toml');
fs.writeFileSync(cfg, `data_dir = "${tmp}"\n[ui]\nthemes = ${JSON.stringify(THEMES)}\n`);
let srv = null, hub = null, S = null, browser = null;
const act = (action, args = {}) => hub.send(JSON.stringify({ action, args }));
const errors = page => {
  const e = [];
  page.on('pageerror', x => e.push('pageerror: ' + x.message));
  page.on('console', m => { if (m.type() === 'error' && !/\/pixel\.apk$/.test(m.location().url || '')) e.push('console.error: ' + m.text()); });
  return e;
};
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png') }); };
const cur = page => page.evaluate(() => Screens.persona.state.cur);
const WORDS = ['boutique', 'achète la cravate', 'cadeau', 'cadeau', "achète l'auréole", 'mets les lunettes rondes', 'achète le pansement', 'enlève la cravate', 'mets ta cravate', 'mes pièces', 'enlève tout', 'mets le pansement'];

(async () => {
  if (await portOpen()) throw new Error(`le port ${PORT} est déjà pris (BOUTIQUE_PORT=… pour un autre)`);
  srv = spawn('python3', [path.join(APP, 'server.py'), '--demo', '--host', '127.0.0.1', '--port', String(PORT), '--config', cfg], { cwd: APP, stdio: 'ignore' });
  if (!(await until(portOpen, 15000))) throw new Error('le serveur de démo ne démarre pas');
  hub = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  hub.onmessage = e => { const m = JSON.parse(e.data); if (m.type === 'state') S = m.data; };
  await until(() => hub.readyState === 1 && S, 5000);
  check('the server has his coins and nothing bought, no wardrobe', S && S.boutique?.pieces >= 0 && !S.boutique.possede.length && !('look' in S), JSON.stringify(S?.boutique));
  browser = await chromium.launch();

  /* ================= Pixel Lab: the catalogue, the pictures, the mirror ================= */
  const lc = await browser.newContext({ viewport: { width: 1280, height: 900 } }), l = await lc.newPage(), lErr = errors(l);
  await l.goto(BASE + '/app/lab/index.html'); await until(() => l.evaluate(() => !!window.PixelHub && !!window.PixelBoutique && !!window.PixelWardrobe), 9000);
  await l.evaluate(() => localStorage.removeItem('pixel_lab_boutique')); await l.reload(); await until(() => l.evaluate(() => !!window.PixelHub && !!window.PixelBoutique), 9000);
  const cat = await l.evaluate(() => PixelWardrobe.ITEMS.map(i => ({ id: i.id, slot: i.slot, prix: i.prix })));
  check('the catalogue: 14 accessories in 4 places, the slots of « Son look », none of its own items', cat.length === 14 && new Set(cat.map(i => i.slot)).size === 4 && new Set(cat.map(i => i.id)).size === 14
    && await l.evaluate(ids => ids.every(i => !PixelLook.ITEM[i]) && PixelWardrobe.SLOTS.every(([s]) => PixelLook.SLOTS.some(x => x[0] === s)), cat.map(i => i.id)), String(cat.length));
  await l.evaluate(() => PixelHub.dispatch('look.set', { nuit: false, saisons: false }));
  const blank = await l.evaluate(() => {
    const out = [];
    for (const t of PixelHub.ALLT) for (const it of PixelWardrobe.ITEMS) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 48;
      if (!PixelWardrobe.icon(cv, it.id, t.c)) { out.push(t.id + ':' + it.id + ' (not drawn)'); continue; }
      const d = cv.getContext('2d').getImageData(0, 0, 48, 48).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++;
      if (n < 20) out.push(t.id + ':' + it.id + ' (' + n + ' px)');
    }
    return out;
  });
  check('every accessory has a picture in every theme\'s colours', blank.length === 0, blank.slice(0, 5).join(', '));
  const mirror = await l.evaluate(async words => { const out = []; for (const w of words) { PixelHub.dispatch('cmd', { text: w }); await new Promise(r => setTimeout(r, 30)); const b = PixelHub.S.boutique; out.push([b.pieces, b.possede.join(), JSON.stringify(b.porte), b.cadeau].join('|')); } return out; }, WORDS);
  check('Pixel Lab: commands buy a tie, collect the daily gift once and end with only the plaster worn',
    mirror[1].startsWith('0|cravate|') && mirror[2].startsWith('5|cravate|') && mirror[2] === mirror[3]
    && mirror.at(-1) === '0|cravate,pansement|{"visage":"pansement"}|false', mirror.join(' / '));
  await l.evaluate(() => { PixelHub.dispatch('lab.boutique', { pieces: 500, vide: true }); PixelHub.dispatch('screen.show', { screen: 'visage' }); }); await l.waitForTimeout(200);
  await l.click('.bout-lab-menu button[data-item="aureole"]'); await l.waitForTimeout(250);
  const tried = await l.evaluate(() => ({ t: PixelBoutique.trying, own: PixelHub.S.boutique.possede.join(), w: Screens.persona.state.wear.join() }));
  await l.click('.bout-lab-menu button[data-item="aureole"]'); await l.waitForTimeout(400);
  const bought = await l.evaluate(() => ({ own: PixelHub.S.boutique.possede.join(), p: PixelHub.S.boutique.pieces, cur: Screens.persona.state.cur, n: document.querySelectorAll('.bout-lab-menu button').length }));
  check('the lab\'s Boutique panel: a touch tries the halo on, a second one buys it, « Son look » wears it, his reaction plays', tried.t === 'aureole' && tried.own === '' && tried.w === 'aureole'
    && bought.own === 'aureole' && bought.p === 420 && bought.cur === 'boutique-nouveau' && bought.n === 14 && await l.evaluate(() => PixelHub.S.look.accessoires.tete === 'aureole'), JSON.stringify([tried, bought]));
  for (const id of ['boutique-nouveau', 'boutique-miroir', 'boutique-range', 'boutique-cadeau']) {
    await l.evaluate(id => { Screens.persona.stop(); Screens.persona.play(id); }, id);
    await l.waitForTimeout(700);
    check(`the scene ${id} plays and says something`, (await cur(l)) === id && (await l.evaluate(() => Screens.persona.state.say)).length > 0, await cur(l));
  }
  check('Pixel Lab: no page or console errors', lErr.length === 0, lErr.slice(0, 3).join(' | '));
  await lc.close();

  for (const kiosk of [true, false]) {
    const name = kiosk ? 'kiosk' : 'phone';
    const page = await browser.newPage({ viewport: kiosk ? { width: 800, height: 480 } : { width: 390, height: 844 }, hasTouch: true });
    const errs = errors(page);
    await page.addInitScript(() => { window.__rn = []; window.ReactNativeWebView = { postMessage: m => __rn.push(JSON.parse(m)) }; });
    await page.goto(BASE + (kiosk ? '/ancien?kiosk=1' : '/ancien?mode=both'));
    await page.waitForFunction(() => document.getElementById('conn').classList.contains('ok') && Screens.local.boot < 0);
    const inactive = () => page.evaluate(() => !window.PixelBoutique && !window.PixelWardrobe && !document.querySelector('.bout-go,#bout,.bout-item')
      && !Screens.persona.scenes.some(s => s.id.startsWith('boutique-')) && !Screens.persona.state.wear.length);
    check(name + ': no button, catalogue, tray, worn item or shop scene', await inactive());
    if (!kiosk) {
      await page.waitForFunction(() => __rn.some(m => m.panels?.includes('exos')));
      check('the app receives no shop panel and cannot open one', await page.evaluate(() => !__rn.some(m => m.panels?.includes('boutique')) && !PixelPanel('boutique')));
    }
    act('boutique.cadeau');
    act('boutique.acheter', { objet: 'pansement' });
    act('scene.play', { id: 'boutique-cadeau' });
    const id = S.nourrir.dernier?.id;
    act('nourrir.donner', { plat: 'pomme' });
    if (kiosk) check('meals still work', await until(() => S.nourrir.dernier?.id !== id));
    for (const theme of THEMES) {
      act('theme.set', { name: theme });
      await page.waitForFunction(t => Screens.local.theme === t, theme);
      check(name + ' in ' + theme + ': still no shop, nothing bought', !S.boutique.possede.length && !Object.keys(S.boutique.porte).length && !S.look && !S.scene?.id?.startsWith('boutique-') && await inactive());
    }
    await shot(page, name + '-without-shop');
    check(name + ': no page or console error', !errs.length, errs.slice(0, 3).join(' | '));
    await page.close();
  }
  console.log(`\n${fails} failure(s)`);
})().catch(e => { console.error(e); fails++; }).finally(async () => {
  if (browser) await browser.close();
  if (hub) hub.close();
  if (srv) srv.kill('SIGTERM');
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exitCode = fails ? 1 : 0;
});
