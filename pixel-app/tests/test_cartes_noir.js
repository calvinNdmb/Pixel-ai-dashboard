// La nuit, la lumière de l'écran du Pi s'éteint pour de vrai (web/cartes/noir.js) : quand, ce qui la rallume, et « Écran noir ».
// Le vrai serveur (--demo) écrit dans un faux dossier de rétroéclairage ; les dix minutes d'attente sont avancées à la main.
//   node tests/test_cartes_noir.js        (depuis pixel-app ; PYTHON=… pour un autre Python)
const { chromium } = require('playwright'), { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), net = require('net');
const RACINE = path.join(__dirname, '..'), dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-noir-')); let rate = 0;
const dit = (nom, ok, plus = '') => { console.log(`${ok ? 'ok  ' : 'RATÉ'} ${nom}${ok ? '' : ' : ' + (typeof plus === 'string' ? plus : JSON.stringify(plus))}`); if (!ok) rate++; }, dodo = ms => new Promise(r => setTimeout(r, ms));
const libre = () => new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
/* le serveur, avec la fausse dalle, et une action de plus pour faire sonner le réveil tout de suite */
const LANCEUR = dalle => `import sys, time; sys.path.insert(0, '.')
from pixel import system, reveil
system.BACKLIGHT = ${JSON.stringify(dalle)}
init = reveil.Alarm.__init__
def neuf(self, hub, datadir):
    init(self, hub, datadir)
    async def sonne():
        self.save({"ring": int(time.time()), "snooze": 0})
    hub.action("essai.sonne")(sonne)
reveil.Alarm.__init__ = neuf
import server; server.main()`;

(async () => {
  const port = await libre(), config = path.join(dossier, 'config.toml'), dalle = dossier + '/dalle', lumiere = dalle + '/dsi/brightness';
  fs.mkdirSync(dossier + '/data'); fs.mkdirSync(dalle + '/dsi', { recursive: true }); fs.writeFileSync(dalle + '/dsi/max_brightness', '255\n'); fs.writeFileSync(lumiere, '153\n');
  fs.writeFileSync(config, `data_dir = "${dossier}/data"\n[security]\ntoken = "essai"\n`);
  const lancer = async () => {
    const s = spawn(process.env.PYTHON || 'python3', ['-c', LANCEUR(dalle), '--demo', '--host', '127.0.0.1', '--port', String(port)], { cwd: RACINE, env: { ...process.env, PIXEL_CONFIG: config }, stdio: 'ignore' });
    for (let i = 0; i < 60; i++) { if (await fetch(`http://127.0.0.1:${port}/`).then(r => r.ok, () => false)) break; await dodo(250); }
    return s;
  };
  let serveur = await lancer(); const b = await chromium.launch(), erreurs = [], lu = () => +fs.readFileSync(lumiere, 'utf8');
  try {
    /** La page, comme si l'on était à cette date ; a(…) change l'heure. */
    const ouvrir = async (quand, query = 'kiosk=1') => {
      const p = await b.newPage({ viewport: { width: 800, height: 480 }, hasTouch: true }); p.on('pageerror', e => erreurs.push(e.message));
      await p.addInitScript(t => { const V = Date; window.__decale = t - V.now(); window.Date = class extends V { constructor(...a) { a.length ? super(...a) : super(V.now() + window.__decale); } static now() { return V.now() + window.__decale; } }; window.__clics = []; addEventListener('click', e => __clics.push(e.target.className), true); }, new Date(quand).getTime());
      await p.goto(`http://127.0.0.1:${port}/?${query}&t=essai`); await p.waitForFunction(() => document.documentElement.classList.contains('pret') && Pont.S.server_now); await dodo(500);
      p.a = async t => { await p.evaluate(x => { window.__decale += x - Date.now(); }, new Date(t).getTime()); await dodo(1500); }; return p;
    };
    const vue = async p => ({ ...await p.evaluate(() => ({ ecran: document.querySelector('.ecran.on:not(#alerte)').id, cache: !!document.querySelector('.noir-nuit'), eteint: !!document.querySelector('.eteint'), vue: document.querySelector('#nuit').dataset.vue || '', noir: Pont.S.sys.noir, screen: Pont.S.screen, clavier: Pont.S.cartes.ecran, pause: Allure.etat().pause, ancien: !!window.Ancien.ouvert , carton: !!window.Carton?.ouvert})), lumiere: lu() });
    const attend = async (fn, ms = 6000) => { for (const fin = Date.now() + ms; Date.now() < fin;) { if (await fn()) return true; await dodo(100); } return false; };
    /* dix minutes sans rien, d'un coup */
    const vieillir = p => p.evaluate(() => { noir.vu -= 10 * 60e3 + 1000; });
    const eteindre = async (p, nom) => { await vieillir(p); const ok = await attend(async () => lu() === 0 && await p.evaluate(() => Pont.S.sys.noir && !!document.querySelector('.noir-nuit')), 8000); dit(nom, ok, await vue(p)); };
    const allume = async (p, nom, veut = {}) => { const ok = await attend(async () => lu() > 0 && await p.evaluate(() => !document.querySelector('.noir-nuit, .eteint') && Pont.S.sys.noir === false)); await dodo(300); const v = await vue(p); dit(nom, ok && Object.entries(veut).every(([k, x]) => v[k] === x), v); };
    const reste = async (p, nom) => { await vieillir(p); await dodo(3000); const v = await vue(p); dit(nom, v.lumiere > 0 && !v.cache && !v.noir, v); };

    /* ---------- avant 21 h : rien ---------- */
    let p = await ouvrir('2026-11-17T20:50:00'); await dodo(1500); await reste(p, '20 h 50, dix minutes sans y toucher : l’écran reste allumé');
    await p.evaluate(() => Ancien.ouvrir()); await p.waitForFunction(() => document.querySelector('#ancien iframe')?.contentDocument?.readyState === 'complete' && location.pathname === '/'); await dodo(800); await vieillir(p); await p.touchscreen.tap(400, 240);
    dit('un doigt dans l’ancienne page compte aussi', await p.evaluate(() => performance.now() - noir.vu < 5000)); await p.evaluate(() => Ancien.fermer()); await dodo(800);
    /* ---------- 21 h 30 ---------- */
    await p.a('2026-11-17T21:30:00'); await eteindre(p, '21 h 30, dix minutes : l’écran s’éteint pour de vrai'); let v = await vue(p);
    dit('… Pixel dort d’abord, son clavier avec, et il n’est plus dessiné', v.ecran === 'nuit' && v.screen === 'veille' && v.clavier === 'nuit' && v.pause === 'écran noir', v);
    /* ---------- le premier toucher ne fait que rallumer ---------- */
    const cloche = await p.locator('#nuit .sonne').boundingBox(), version = await p.evaluate(() => Pont.S.reveil.version); await p.evaluate(() => { window.__clics = []; });
    await p.touchscreen.tap(cloche.x + cloche.width / 2, cloche.y + cloche.height / 2); await allume(p, 'on le touche : la lumière revient, sur la nuit telle quelle', { ecran: 'nuit', vue: 'dort', pause: '' });
    await dodo(1500); v = await vue(p); const clics = await p.evaluate(() => __clics);
    dit('ce toucher n’a rien pressé dessous, pas même un clic', v.vue === 'dort' && clics.every(c => c === 'noir-nuit') && await p.evaluate(x => Pont.S.reveil.version === x, version), [v, clics]);
    await dodo(1500); v = await vue(p); dit('… et il ne se rendort pas aussitôt', !v.cache && v.lumiere > 0, v);
    await eteindre(p, 'dix minutes plus tard : éteint de nouveau');
    /* ---------- occupé ---------- */
    await p.evaluate(() => Pont.agir('timer.start', { minutes: 25 })); await allume(p, 'un minuteur qui tourne le rallume'); await reste(p, '… et le garde allumé'); await p.evaluate(() => Pont.agir('timer.reset')); await dodo(600);
    await eteindre(p, 'le minuteur arrêté : éteint'); await p.evaluate(() => Pont.agir('voix.start')); await allume(p, 'sa voix le rallume'); await p.evaluate(() => Pont.agir('voix.stop')); await dodo(800);
    await eteindre(p, 'la voix partie : éteint'); await p.evaluate(() => Pont.agir('cast.text', { text: 'coucou' })); await allume(p, 'un message envoyé à son écran le rallume', { carton: true }); await reste(p, '… et reste allumé tant qu’il est montré');
    await p.evaluate(() => Pont.agir('cast.stop')); await dodo(800);
    await p.evaluate(() => Pont.agir('borne.ouvrir')); await p.waitForFunction(() => Carton.ouvert); await eteindre(p, 'le code de son Wi-Fi, lui, ne garde pas l’écran allumé'); await p.evaluate(() => { noir.rallumer(); Carton.fermer(); }); await dodo(800);
    await p.evaluate(() => Ancien.ouvrir()); await dodo(800); await eteindre(p, 'l’ancienne page ouverte à la main ne compte pas : fermée, puis éteint'); dit('… elle est bien fermée', !(await vue(p)).ancien);
    /* ---------- une touche, un autre écran, le serveur ---------- */
    await p.evaluate(() => Pont.agir('cartes.ouvrir', { ecran: 'accueil' })); await allume(p, 'une touche du Stream Deck le réveille', { ecran: 'table' });
    await eteindre(p, 'puis il se rendort et s’éteint'); await p.evaluate(() => Pont.agir('screen.show', { screen: 'meteo' })); await allume(p, 'un autre écran demandé le rallume', { ecran: 'meteo' });
    await eteindre(p, 'éteint encore'); serveur.kill(); await new Promise(r => serveur.on('exit', r)); dit('le serveur arrêté rend la lumière', lu() > 0, lu());
    serveur = await lancer(); const retour = await attend(async () => lu() === 0 && await p.evaluate(() => Pont.S.sys.noir), 20000); await dodo(2500); v = await vue(p);
    dit('le serveur revenu : l’écran est éteint de nouveau, et le reste', retour && v.cache && v.ecran === 'nuit' && v.lumiere === 0 && v.screen === 'veille', v);
    await p.reload(); await p.waitForFunction(() => document.documentElement.classList.contains('pret') && Pont.S.server_now); await allume(p, 'la page rechargée dans le noir redemande la lumière');
    /* ---------- le réveil dans le noir ---------- */
    await p.a('2026-11-17T21:40:00'); await eteindre(p, '(éteint)'); await p.evaluate(() => Pont.agir('essai.sonne')); await allume(p, 'le réveil sonne dans le noir : allumé, sur le réveil', { ecran: 'reveil' });
    await reste(p, '… tant qu’il sonne'); await p.evaluate(() => Pont.agir('reveil.stop', { ring: Pont.S.reveil.ring })); await dodo(2500);
    /* ---------- l'aube ---------- */
    await p.evaluate(() => Pont.agir('reveil.set', { times: ['07:00', '07:00'], days: [0, 1, 2, 3, 4, 5, 6], version: Pont.S.reveil.version })); await dodo(800);
    await p.a('2026-11-18T21:30:00'); await eteindre(p, '(le soir suivant, éteint)'); await p.a('2026-11-19T03:00:00'); v = await vue(p); dit('3 h du matin : toujours éteint', v.cache && v.lumiere === 0, v);
    await p.a('2026-11-19T06:48:00'); v = await vue(p); dit('6 h 48, réveil à 7 h : toujours éteint', v.cache && v.lumiere === 0, v);
    await p.a('2026-11-19T06:50:10'); await allume(p, '6 h 50 : la nuit et son horloge reviennent', { ecran: 'nuit', vue: 'dort' }); await reste(p, '… et ne s’éteignent plus');
    await p.evaluate(() => Pont.agir('reveil.set', { times: ['07:00', '07:00'], days: [], version: Pont.S.reveil.version })); await dodo(800);
    await p.a('2026-11-19T21:30:00'); await eteindre(p, '(sans réveil demain, éteint)'); await p.a('2026-11-20T07:28:00'); v = await vue(p); dit('sans réveil, 7 h 28 : toujours éteint', v.cache && v.lumiere === 0, v);
    await p.a('2026-11-20T07:31:00'); await allume(p, '7 h 30, son heure de lever : allumé');
    /* ---------- « Écran noir » des Réglages : la même lumière ---------- */
    const ecranNoir = async nom => { await p.evaluate(() => Kit.aller('reglages')); await dodo(600); await p.click('#reglages button:has-text("Éteindre")'); await dodo(600); await p.click('#reglages .touche:has-text("Écran noir")'); dit(nom, await attend(async () => lu() === 0 && await p.evaluate(() => !!document.querySelector('.eteint.noir'))), await vue(p)); await dodo(500); };
    await p.a('2026-11-20T14:00:00'); await ecranNoir('« Écran noir » en plein jour : la lumière s’éteint'); await dodo(1500); dit('… et il le reste', lu() === 0, lu());
    await p.touchscreen.tap(400, 240); await allume(p, 'on le touche : rallumé', { eteint: false, ecran: 'reglages' });
    await ecranNoir('(écran noir)'); await p.evaluate(() => Pont.agir('cartes.ouvrir', { ecran: 'accueil' })); await allume(p, 'une touche du Stream Deck le rouvre', { eteint: false, ecran: 'table' });
    await ecranNoir('(écran noir)'); await p.evaluate(() => Pont.agir('essai.sonne')); await allume(p, 'le réveil sonne à travers l’écran noir', { eteint: false, ecran: 'reveil' });
    await p.evaluate(() => Pont.agir('reveil.stop', { ring: Pont.S.reveil.ring })); await dodo(2500);
    await p.a('2026-11-20T22:00:00'); await ecranNoir('(le soir, écran noir)'); await p.a('2026-11-21T07:31:00'); await allume(p, 'et à l’aube, il revient', { eteint: false });
    await p.close();
    /* ---------- un téléphone ne s'éteint jamais ---------- */
    fs.writeFileSync(lumiere, '153\n'); p = await ouvrir('2026-11-17T23:00:00', 'x=1'); await dodo(2500);
    dit('la page d’un téléphone : rien de tout cela', await p.evaluate(() => noir === null && !document.querySelector('.noir-nuit')) && lu() === 153, lu()); await p.close();
    dit('aucune erreur dans la page', !erreurs.length, [...new Set(erreurs)].join(' | '));
  } catch (e) { dit('le test va au bout', false, String(e.stack || e).slice(0, 700)); }
  finally { await b.close(); serveur.kill(); fs.rmSync(dossier, { recursive: true, force: true }); }
  console.log(rate ? `${rate} raté(s)` : 'tout va bien'); process.exit(rate ? 1 : 0);
})();
