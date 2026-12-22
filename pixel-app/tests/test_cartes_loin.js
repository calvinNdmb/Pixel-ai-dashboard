// L'interface « Cartes » dans le navigateur d'un téléphone, loin du Pi : la page visitée une seule fois se rouvre sans lui (sw.js), avec Pixel en 3D
// et ce qu'elle savait en dernier ; un écran s'ouvre ; l'ancienne page aussi ; et quand le Pi revient, elle se relie toute seule.
//   node tests/test_cartes_loin.js        (depuis pixel-app ; PYTHON=… pour un autre Python)
const { chromium } = require('playwright'), { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), net = require('net');
const RACINE = path.join(__dirname, '..'), dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-loin-')); let rate = 0, serveur = null;
const dit = (nom, ok, plus = '') => { console.log(`${ok ? 'ok  ' : 'RATÉ'} ${nom}${ok ? '' : ' : ' + (typeof plus === 'string' ? plus : JSON.stringify(plus))}`); if (!ok) rate++; }, dodo = ms => new Promise(r => setTimeout(r, ms));
const libre = () => new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });

(async () => {
  const port = await libre(), ici = `http://127.0.0.1:${port}`, config = path.join(dossier, 'config.toml'); fs.mkdirSync(dossier + '/data'); fs.writeFileSync(config, `data_dir = "${dossier}/data"\n[security]\ntoken = "essai"\n`);
  const allume = async () => { serveur = spawn(process.env.PYTHON || 'python3', ['server.py', '--demo', '--host', '127.0.0.1', '--port', String(port)], { cwd: RACINE, env: { ...process.env, PIXEL_CONFIG: config }, stdio: 'ignore' }); for (let i = 0; i < 80; i++) { if (await fetch(ici + '/').then(r => r.ok, () => false)) return; await dodo(250); } };
  const eteint = async () => { const s = serveur; serveur = null; if (s) { const fini = new Promise(r => s.once('exit', r)); s.kill('SIGTERM'); await Promise.race([fini, dodo(8000)]); } };
  const b = await chromium.launch();
  try {
    await allume(); const c = await b.newContext({ viewport: { width: 411, height: 891 }, hasTouch: true, isMobile: true }), p = await c.newPage(), erreurs = []; p.on('pageerror', e => erreurs.push(e.message));
    const prete = () => p.waitForFunction(() => document.documentElement.classList.contains('pret') && Pont.S.server_now, null, { timeout: 20000 }).then(() => true, () => false);
    await p.goto(ici + '/?t=essai'); await prete(); const skin = await p.evaluate(async () => { await troisD.pret; Pont.agir('cartes.regle', { skin: 'menthe' }); await new Promise(r => setTimeout(r, 1200)); return Pont.S.cartes.skin; });
    const garde = () => p.evaluate(async () => { await navigator.serviceWorker.ready; const c = await caches.open('pixel-app'), manque = []; for (const e of performance.getEntriesByType('resource')) if (e.name.startsWith(location.origin + '/app/') && !(await c.match(e.name, { ignoreSearch: true }))) manque.push(e.name.replace(location.origin, '')); return { manque, ancien: !!(await c.match('/ancien')) }; });
    let g; for (let i = 0; i < 40; i++) { g = await garde(); if (!g.manque.length && g.ancien) break; await dodo(500); }
    dit('une seule visite, et tout ce que la page a chargé est gardé', !g.manque.length && g.ancien, { manque: g.manque.slice(0, 6), combien: g.manque.length, ancien: g.ancien });
    await eteint(); await p.reload();
    dit('le Pi éteint : la page se rouvre', await prete());
    const v = await p.evaluate(async () => { await Promise.race([troisD.pret, new Promise(r => setTimeout(r, 15000))]); await new Promise(r => setTimeout(r, 1500)); const t = [...document.querySelectorAll('canvas')].filter(x => x.offsetParent && x.width > 80); return { enLigne: Pont.enLigne, skin: Pont.S.cartes?.skin, toiles: t.length }; });
    dit('… Pixel est là, avec son skin', !v.enLigne && v.toiles > 0 && v.skin === skin && skin === 'menthe', { ...v, attendu: skin });
    await p.evaluate(() => Kit.aller('jeux')); await dodo(900); dit('… un écran s’ouvre', await p.evaluate(() => document.querySelector('.ecran.on:not(#alerte)').id === 'jeux'));
    await allume(); dit('le Pi revient : la page se relie toute seule', await p.waitForFunction(() => Pont.enLigne, null, { timeout: 20000 }).then(() => true, () => false)); await eteint();
    await p.goto(ici + '/ancien'); dit('l’ancienne page se rouvre aussi sans lui', await p.waitForFunction(() => window.Screens || (typeof Screens !== 'undefined' && Screens.local), null, { timeout: 10000 }).then(() => true, () => false));
    dit('aucune erreur de script', !erreurs.length, [...new Set(erreurs)].slice(0, 4));
  } catch (e) { dit('le test va au bout', false, String(e.stack || e).slice(0, 600)); }
  finally { await b.close(); await eteint(); fs.rmSync(dossier, { recursive: true, force: true }); }
  console.log(rate ? `${rate} raté(s)` : 'tout va bien'); process.exit(rate ? 1 : 0);
})();
