// Les cartons de l'écran du Pi (web/cartes/carton.js) et la page /nfc sur le Wi-Fi de Pixel, avec le vrai serveur en --demo : le code d'un téléphone, un texte,
// un lien, une photo, le code d'ami, le code à scanner ; ce qui reste à l'ancienne page.   node tests/test_cartes_carton.js [port]   (PYTHON=… pour un autre Python)
const { chromium } = require('playwright'), { spawn } = require('child_process');
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const APP = path.resolve(__dirname, '..'), PORT = +process.argv[2] || 8193, BASE = `http://127.0.0.1:${PORT}`;
const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-carton-'));
fs.writeFileSync(path.join(dossier, 'config.toml'), `data_dir = ${JSON.stringify(dossier)}\n[security]\ntoken = "essai"\n[nfc]\nspacing = 0.2\nquiet_seconds = 0.5\n`);
const serveur = spawn(process.env.PYTHON || 'python3', ['server.py', '--demo', '--host', '127.0.0.1', '--port', String(PORT)], { cwd: APP, env: { ...process.env, PIXEL_CONFIG: path.join(dossier, 'config.toml') }, stdio: ['ignore', 'ignore', 'pipe'] });
let journal = ''; serveur.stderr.on('data', d => { journal += d; });
let navigateur;

(async () => {
  for (let i = 0; ; i++) { try { await fetch(BASE + '/'); break; } catch { if (i > 60 || serveur.exitCode !== null) throw new Error('le serveur ne répond pas\n' + journal); await new Promise(ok => setTimeout(ok, 250)); } }
  navigateur = await chromium.launch(); const erreurs = [];
  const page = await navigateur.newPage({ viewport: { width: 800, height: 480 } }); page.setDefaultTimeout(9000); page.on('pageerror', e => erreurs.push(e.message));
  await page.goto(BASE + '/?kiosk=1'); await page.waitForFunction(() => document.documentElement.classList.contains('pret') && Pont.enLigne && Kit.pixel);
  const dire = (a, args = {}) => page.evaluate(([a, b]) => Pont.agir(a, b), [a, args]), ouvert = oui => page.waitForFunction(o => Carton.ouvert === o, oui, { timeout: 6000 });
  const texte = async () => (await page.locator('#carton .dit').innerText()).replace(/\s+/g, ' ').trim(), chez = () => page.evaluate(() => document.querySelector('.p3').parentElement.closest('section').id);
  const demande = () => fetch(BASE + '/api/nfc/code', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  const dedans = async () => (await page.waitForTimeout(650), page.evaluate(() => [...document.querySelectorAll('#carton :is(.donne b,.titre,.aide,.mot,.qr,.fin)')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || e.scrollWidth > e.clientWidth + 1); }).map(e => e.className + " " + e.textContent)));
  await page.waitForTimeout(1500); assert.strictEqual(await page.evaluate(() => Carton.ouvert), false, 'rien au départ');

  assert.strictEqual((await demande()).status, 200); await ouvert(true); await page.waitForTimeout(700);
  assert.strictEqual(await page.locator('#carton .chiffres b').count(), 6); const code = (await page.locator('#carton .chiffres').innerText()).replace(/\D/g, '');
  assert.strictEqual(code, await page.evaluate(() => Pont.S.cast.code)); assert.deepStrictEqual(await dedans(), []);
  assert.strictEqual(await chez(), 'carton', 'Pixel est venu'); assert.strictEqual(await page.locator('#ancien').count(), 0, 'pas l’ancienne page');
  const [q, p3] = await Promise.all(['#carton .donne', '#carton .grandface'].map(s => page.locator(s).boundingBox())); assert(p3.y > q.y + q.height - 1 && p3.x > 500, 'Pixel ne cache pas le code');
  await page.click('#carton .fin'); await ouvert(false); await page.waitForFunction(() => !Pont.S.cast); assert.strictEqual(await chez(), 'table', 'Pixel est revenu à ses cartes');
  assert.strictEqual((await demande()).status, 429, 'refusé : pas de nouveau code tout de suite'); console.log('ok  le code d’un téléphone : six chiffres, et « Refuser »');

  await dire('cast.text', { text: 'On mange dans 5 minutes !' }); await ouvert(true); assert.strictEqual(await texte(), 'On mange dans 5 minutes !'); assert.deepStrictEqual(await dedans(), []);
  await dire('cast.text', { text: 'mot '.repeat(95) }); await page.waitForFunction(() => document.querySelector('#carton .mot').textContent.startsWith('mot mot')); assert.deepStrictEqual(await dedans(), [], 'un long texte tient');
  await dire('cast.text', { text: '<img src=x onerror=alert(1)>' }); await page.waitForFunction(() => document.querySelector('#carton .mot').textContent.startsWith('<img')); assert.strictEqual(await page.locator('#carton .dit img').count(), 0, 'un texte reste un texte');
  await dire('cast.link', { url: 'https://example.org/loutre', title: 'La loutre' }); await page.waitForFunction(() => document.querySelector('#carton .qr')); assert((await texte()).startsWith('La loutre')); assert.deepStrictEqual(await dedans(), []);
  await dire('cast.stop'); await ouvert(false); console.log('ok  un texte, un lien');

  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M/wHwAEBgIApD5fRAAAAABJRU5ErkJggg==', 'base64'), envoi = new FormData(); envoi.append('file', new Blob([png], { type: 'image/png' }), 'x.png');
  const r = await fetch(BASE + '/api/cast?t=essai', { method: 'POST', body: envoi }); assert.strictEqual(r.status, 200, await r.text()); await ouvert(true);
  await page.waitForFunction(() => document.querySelector('#carton .photo img')?.naturalWidth === 1);  await page.waitForTimeout(600); assert.strictEqual(await page.locator('#ancien').count(), 0);
  await page.waitForTimeout(600); await page.mouse.click(300, 240); await ouvert(false); await page.waitForFunction(() => !Pont.S.cast); console.log('ok  une photo, touchée elle s’en va');

  await dire('amis.montre', { on: true }); await ouvert(true); assert.strictEqual(await page.locator('#carton .donne b').count(), 4); assert.deepStrictEqual(await dedans(), []);
  await page.evaluate(() => { document.querySelectorAll('#carton .groupes b').forEach((b, i) => { b.textContent = ['parapluie', 'moustache', 'couverture', '9999'][i]; }); dispatchEvent(new Event('resize')); });
  await page.click('#carton .fin'); await ouvert(false); await page.waitForFunction(() => !Pont.S.amis.montre); console.log('ok  son code d’ami');

  await dire('screen.show', { screen: 'codex' }); await page.waitForFunction(() => Ancien.ouvert); assert.strictEqual(await page.evaluate(() => Carton.ouvert), false); await page.click('.ancien-croix'); console.log('ok  Codex reste à l’ancienne page');

  // son propre Wi-Fi : Réglages, le code à scanner, puis la page du téléphone
  await page.waitForFunction(() => !Ancien.ouvert); await page.evaluate(() => Kit.aller('reglages')); await page.waitForTimeout(700); await page.click('#reglages button:has-text("Wi-Fi")'); await page.click('#reglages .bas button:has-text("Avec l’appli")');
  await ouvert(true); assert((await texte()).startsWith('Donne-moi ton Wi-Fi')); assert(await page.evaluate(() => Pont.S.wifi.borne.qr.length > 20)); await page.waitForTimeout(500); assert.deepStrictEqual(await dedans(), []);
  await page.click('#carton .fin'); await ouvert(false); await page.waitForFunction(() => !Pont.S.wifi.borne && Pont.S.wifi.ssid === 'Maison'); assert.strictEqual(await chez(), 'reglages', 'Pixel est revenu dans Réglages'); console.log('ok  fermé : il retrouve son réseau');

  await page.click('#reglages .bas button:has-text("Avec l’appli")'); await ouvert(true);
  const tel = await navigateur.newPage({ viewport: { width: 411, height: 891 } }); tel.on('pageerror', e => erreurs.push(e.message)); await tel.addInitScript(() => { window.ReactNativeWebView = { postMessage: s => (window.__dit ||= []).push(s) }; });
  await tel.goto(BASE + '/nfc'); await tel.locator('#nets button').first().waitFor(); assert(!(await tel.locator('#pair').isVisible()) && !(await tel.locator('#cle').isVisible()), 'ni code ni clé : son Wi-Fi seulement');
  if (process.env.IMAGE) await tel.screenshot({ path: process.env.IMAGE });
  const choisir = async mdp => { await tel.locator('#nets button', { hasText: 'Les voisins' }).click(); await tel.locator('#wifi input[type=password]').fill(mdp); await tel.locator('#wifi input[type=password]').press('Enter'); await tel.locator('#parti').waitFor(); };
  await choisir('pas-le-bon'); await page.waitForFunction(() => /refusé/.test(document.querySelector('#carton .titre')?.textContent)); console.log('ok  mauvais mot de passe : l’écran le dit, son Wi-Fi revient');
  await tel.locator('#nets button').first().waitFor({ timeout: 12000 }); assert(/refus|incorrect|mot de passe/i.test(await tel.locator('#wifi').innerText()), 'la page le dit aussi');
  await choisir('voisins123'); await page.waitForFunction(() => /Connecté/.test(document.querySelector('#carton .mot')?.textContent)); assert.strictEqual(await page.evaluate(() => Pont.S.wifi.ssid), 'Les voisins:5G');
  assert.deepStrictEqual(await tel.evaluate(() => window.__dit), ['{"wifi_parti":"Les voisins:5G"}', '{"wifi_parti":"Les voisins:5G"}'], 'l’appli le sait'); await ouvert(false); console.log('ok  le bon : connecté, et le carton s’en va');
  assert.deepStrictEqual(erreurs, []);
})().then(() => console.log('tout va bien'), e => { console.error(e); process.exitCode = 1; })
  .finally(async () => { await navigateur?.close(); serveur.kill(); fs.rmSync(dossier, { recursive: true, force: true }); });
