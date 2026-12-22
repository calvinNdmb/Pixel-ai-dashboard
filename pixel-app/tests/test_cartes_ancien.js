// L'ancienne interface dans un cadre (web/cartes/ancien.js), avec le vrai serveur en --demo : ouverture et fermeture toutes seules sur un cast, la croix,
// et le cadre qui ne parle pas à l'appli Android à notre place.   node tests/test_cartes_ancien.js [port]   (PYTHON=… pour un autre Python)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const APP = path.resolve(__dirname, '..'), PORT = +process.argv[2] || 8187, BASE = `http://127.0.0.1:${PORT}`;
const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-ancien-'));
fs.writeFileSync(path.join(dossier, 'config.toml'), `data_dir = ${JSON.stringify(dossier)}\n[security]\ntoken = "essai"\n`);
const serveur = spawn(process.env.PYTHON || 'python3', ['server.py', '--demo', '--host', '127.0.0.1', '--port', String(PORT)], { cwd: APP, env: { ...process.env, PIXEL_CONFIG: path.join(dossier, 'config.toml') }, stdio: ['ignore', 'ignore', 'pipe'] });
let journal = ''; serveur.stderr.on('data', d => { journal += d; });
let navigateur;

(async () => {
  for (let i = 0; ; i++) { try { await fetch(BASE + '/'); break; } catch (e) { if (i > 60 || serveur.exitCode !== null) throw new Error('le serveur ne répond pas\n' + journal); await new Promise(ok => setTimeout(ok, 250)); } }
  // la page d'essai est servie par le test (route) : Chromium la croit publique et lui refuserait la prise vers 127.0.0.1
  navigateur = await chromium.launch({ args: ['--disable-features=LocalNetworkAccessChecks'] });
  const page = await navigateur.newPage({ viewport: { width: 800, height: 480 } }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  await page.addInitScript(() => { window.ReactNativeWebView = { postMessage: s => { (window.top.__dit ||= []).push({ cadre: window !== window.top, s }); } }; });
  // une page nue avec la liaison et ancien.js : le reste des cartes ne change rien à ce qui est vérifié ici
  await page.route('**/essai-ancien.html*', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><body><script src="/app/cartes/pont.js"></script><script src="/app/cartes/ancien.js"></script><script>Pont.demarrer()</script></body>' }));
  await page.goto(BASE + '/essai-ancien.html?kiosk=1');
  await page.waitForFunction(() => Pont.enLigne && Pont.S.server_now);
  const cadres = () => page.locator('#ancien iframe').count(), ouvert = oui => page.waitForFunction(o => Ancien.ouvert === o, oui, { timeout: 5000 });
  const dire = (a, args) => page.evaluate(([a, args]) => Pont.agir(a, args), [a, args]);
  assert.strictEqual(await cadres(), 0, 'rien au départ : pas de cadre');

  await dire('cast.text', { text: 'Coucou' }); await ouvert(true);
  assert.strictEqual(await page.locator('#ancien iframe').getAttribute('src'), '/ancien?kiosk=1&startup=direct');
  await page.frameLocator('#ancien iframe').locator('canvas').first().waitFor({ timeout: 8000 });
  await page.waitForTimeout(1500);
  assert.deepStrictEqual(await page.frameLocator('#ancien iframe').locator('body').evaluate(b => [...new Set([...b.querySelectorAll('*')].map(e => getComputedStyle(e).cursor))]), ['none'], 'pas de flèche de souris dans le cadre');
  if (process.env.IMAGE) await page.screenshot({ path: process.env.IMAGE });
  await dire('cast.stop', {}); await ouvert(false); assert.strictEqual(await cadres(), 0, 'le cadre est retiré');
  console.log('ok  un texte envoyé ouvre l’ancienne page, sa fin la referme');

  await dire('cast.text', { text: 'Encore' }); await ouvert(true);
  const b = await page.locator('#ancien .ancien-croix').boundingBox(); assert(b.width >= 56 && b.height >= 56, 'croix de 56 px au moins');
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await ouvert(false);
  await page.waitForTimeout(2200); assert.strictEqual(await page.evaluate(() => Ancien.ouvert), false, 'fermé à la main : le même contenu ne rouvre pas');
  await dire('cast.text', { text: 'Autre chose' }); await ouvert(true);
  await dire('cast.stop', {}); await ouvert(false);
  console.log('ok  la croix ferme, le même contenu ne rouvre pas, un nouveau oui');

  await dire('screen.show', { screen: 'codex' }); await ouvert(true);
  await page.locator('#ancien .ancien-croix').click(); await ouvert(false);
  await page.waitForFunction(() => Pont.S.screen === 'visage');
  console.log('ok  l’écran codex ouvre le cadre ; la croix rend l’écran visage');

  const dit = await page.evaluate(() => (window.__dit || []).filter(m => m.cadre).map(m => m.s));
  assert.deepStrictEqual(dit.filter(s => /"(pi|access|mode|panels|sheet|menu)"/.test(s)), [], 'le cadre ne parle pas à l’appli');
  console.log('ok  le cadre ne parle pas à l’appli Android');

  // au téléphone relié : un panneau de l'ancienne page, qui referme le cadre quand on le ferme
  await page.goto(BASE + '/essai-ancien.html?t=essai'); await page.waitForFunction(() => Pont.enLigne && Pont.S.server_now);
  assert.strictEqual(await page.evaluate(() => Pont.ici), 'telephone');
  await dire('cast.text', { text: 'Pas tout seul ici' }); await page.waitForTimeout(1200); assert.strictEqual(await cadres(), 0, 'au téléphone rien ne s’ouvre tout seul');
  await dire('cast.stop', {});
  assert.strictEqual(await page.evaluate(() => Ancien.ouvrir('habitudes')), true);
  assert.strictEqual(await page.locator('#ancien iframe').getAttribute('src'), '/ancien?t=essai');
  const feuille = page.frameLocator('#ancien iframe').locator('.hab-sheet'); await feuille.waitFor({ state: 'visible', timeout: 8000 });
  await page.waitForTimeout(400); await page.evaluate(() => document.querySelector('#ancien iframe').contentWindow.PixelSheet.close()); await ouvert(false);
  console.log('ok  au téléphone : ouvrir(panneau), et le panneau refermé retire le cadre');
  // l'ancienne page dit oui avant que son panneau existe (téléphone lent) : on redemande jusqu'à le voir
  await page.evaluate(() => { Ancien.ouvrir('habitudes'); const f = document.querySelector('#ancien iframe'), t = setInterval(() => { const w = f.contentWindow, vrai = w && w.PixelPanel; if (!vrai || vrai.lent) return; clearInterval(t); let n = 0; w.PixelPanel = Object.assign(id => ++n < 4 ? true : vrai(id), { lent: true }); }, 1); });
  await page.frameLocator('#ancien iframe').locator('.hab-sheet').waitFor({ state: 'visible', timeout: 12000 }); await page.waitForTimeout(400); await page.evaluate(() => document.querySelector('#ancien iframe').contentWindow.PixelSheet.close()); await ouvert(false);
  console.log('ok  un panneau qui tarde finit par s’ouvrir');

  // couché et au doigt (l'appli Android l'est toujours), l'ancienne page deviendrait un Pixel de poche, sans panneaux
  const tel = await navigateur.newContext({ viewport: { width: 891, height: 411 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), couche = await tel.newPage();
  couche.on('pageerror', e => erreurs.push(e.message));
  await couche.goto(BASE + '/ancien?t=essai'); await couche.waitForFunction(() => document.body.classList.contains('poche'), null, { timeout: 8000 });      // seule, elle le devient bien
  await couche.route('**/essai-ancien.html*', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body><script src="/app/cartes/pont.js"></script><script src="/app/cartes/ancien.js"></script><script>Pont.demarrer()</script></body>' }));
  await couche.goto(BASE + '/essai-ancien.html?t=essai'); await couche.waitForFunction(() => Pont.enLigne && Pont.S.server_now);
  for (const [id, feuille] of [['caractere', '.car-sheet'], ['souvenirs', '.souv-sheet'], ['amis', '.amis-sheet']]) {
    await couche.evaluate(id => Ancien.ouvrir(id), id); await couche.frameLocator('#ancien iframe').locator(feuille).waitFor({ state: 'visible', timeout: 10000 });
    await couche.waitForTimeout(700); assert(await couche.frameLocator('#ancien iframe').locator(feuille).isVisible(), id + ' reste ouvert'); await couche.evaluate(() => Ancien.fermer());
  }
  await tel.close(); console.log('ok  téléphone couché : les panneaux s’ouvrent et restent ouverts');
  assert.deepStrictEqual(erreurs, []);
})().then(() => console.log('tout va bien'), e => { console.error(e); process.exitCode = 1; })
  .finally(async () => { await navigateur?.close(); serveur.kill(); fs.rmSync(dossier, { recursive: true, force: true }); });
