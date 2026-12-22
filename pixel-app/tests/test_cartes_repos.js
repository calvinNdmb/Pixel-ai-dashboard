// Pixel au repos, sur le Pi (web/cartes/repos.js) : son vieil écran le jour, dehors le soir, et le toucher qui ne fait que le réveiller. Le temps sans personne est avancé à la main.
//   node tests/test_cartes_repos.js        (depuis pixel-app ; PYTHON=… pour un autre Python)
const { chromium } = require('playwright'), { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), net = require('net');
const RACINE = path.join(__dirname, '..'), dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-repos-')); let rate = 0;
const dit = (nom, ok, plus = '') => { console.log(`${ok ? 'ok  ' : 'RATÉ'} ${nom}${ok ? '' : ' : ' + (typeof plus === 'string' ? plus : JSON.stringify(plus))}`); if (!ok) rate++; }, dodo = ms => new Promise(r => setTimeout(r, ms));
const libre = () => new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
/** Un serveur et une page à lui : le jour et le soir s'essaient en même temps, sans se déranger. */
async function monde(nom, b, erreurs, quand, faire) {
  const d = path.join(dossier, nom), port = await libre(); fs.mkdirSync(d + '/data', { recursive: true }); fs.writeFileSync(d + '/config.toml', `data_dir = "${d}/data"\n[security]\ntoken = "essai"\n`);
  const serveur = spawn(process.env.PYTHON || 'python3', ['server.py', '--demo', '--host', '127.0.0.1', '--port', String(port)], { cwd: RACINE, env: { ...process.env, PIXEL_CONFIG: d + '/config.toml' }, stdio: 'ignore' });
  try {
    for (let i = 0; i < 60; i++) { if (await fetch(`http://127.0.0.1:${port}/`).then(r => r.ok, () => false)) break; await dodo(250); }
    const p = await b.newPage({ viewport: { width: 800, height: 480 } }); p.on('pageerror', e => erreurs.push(e.message));
    await p.addInitScript(t => { const V = Date; window.__decale = t - V.now(); window.Date = class extends V { constructor(...a) { a.length ? super(...a) : super(V.now() + window.__decale); } static now() { return V.now() + window.__decale; } }; }, new Date(quand).getTime());
    await p.goto(`http://127.0.0.1:${port}/?kiosk=1&t=essai`); await p.waitForFunction(() => document.documentElement.classList.contains('pret') && Pont.S.server_now && window.Kit.pixel); await dodo(1500);
    p.a = async t => { await p.evaluate(x => { window.__decale += x - Date.now(); }, new Date(t).getTime()); await dodo(1300); }; p.repos = async () => { await p.evaluate(() => Repos.vite()); await dodo(1400); };
    p.vue = () => p.evaluate(() => { const vu = s => { const e = document.querySelector(s); return !!e && getComputedStyle(e).visibility === 'visible' && +getComputedStyle(e).opacity > .5; }; return { scene: Repos.scene, ecran: document.querySelector('.ecran.on:not(#alerte)').id, etat, tube: vu('.vieil'), dehors: vu('#table>.dehors'), bouton: vu('.pile'), cartes: [...document.querySelectorAll('.main .carte')].filter(c => getComputedStyle(c).visibility === 'visible').length, heure: document.querySelector('.vieil b').textContent, mot: document.querySelector('.vieil span').textContent, humeur: Kit.pixel.name, la: !!troisD.hote, clavier: Pont.S.cartes.ecran, lumiere: Pont.S.sys.bright }; });
    p.est = async (nom, veut) => { const v = await p.vue(); dit(nom, Object.entries(veut).every(([k, x]) => x instanceof RegExp ? x.test(v[k]) : v[k] === x), v); };
    await faire(p); await p.close();
  } catch (e) { dit(nom, false, e.message); } finally { serveur.kill(); }
}
(async () => {
  const b = await chromium.launch(), erreurs = [];
  try {
    await Promise.all([
      monde('jour', b, erreurs, '2026-11-10T14:05:00', async p => {
        await p.est('l’après-midi : Pixel, le bouton, pas une carte', { scene: '', bouton: true, cartes: 0, tube: false, humeur: 'content' });
        await p.repos(); await p.est('sans personne : il rentre dans son vieil écran, avec l’heure et le temps', { scene: 'vieil', tube: true, heure: '14:05', mot: /°$/, la: false });
        const images = () => p.evaluate(() => Repos.vieux.time), un = await images(); await dodo(1500); dit('il y bouge', await images() > un);
        await dodo(3500); dit('il y trouve à jouer tout seul', await p.waitForFunction(() => Repos.vieux.clip || Repos.vieux.did, null, { timeout: 8000 }).then(() => true, () => false));
        await p.evaluate(() => Pont.agir('timer.start', { minutes: 12, mode: 'TRAVAIL' })); await dodo(1800); await p.est('un minuteur tourne : l’écran le dit', { scene: 'vieil', mot: /^Minuteur 1[12] min$/ }); await p.evaluate(() => Pont.agir('timer.reset'));
        await p.mouse.click(740, 56); await dodo(1300); await p.est('toucher, même là où est le bouton, ne fait que le réveiller', { scene: '', etat: 'accueil', tube: false, bouton: true, la: true });
        await p.mouse.click(740, 56); await dodo(900); await p.est('toucher encore : ses cartes', { etat: 'menu', cartes: 5 }); await p.repos(); await p.est('… et on ne le repose pas pendant qu’on choisit', { scene: '', etat: 'menu' }); await p.click('#table .retour'); await dodo(700);
        await p.repos(); await p.evaluate(() => Pont.agir('anim.play', { id: 'danse' })); await dodo(900); await p.est('une danse demandée au clavier : il ressort pour la faire', { scene: '', tube: false, la: true });
        await p.repos(); await p.evaluate(() => Pont.agir('cartes.ouvrir', { ecran: 'jeux' })); await dodo(1100); await p.est('une touche ouvre sa carte', { scene: '', ecran: 'jeux', tube: false }); await p.repos(); await p.est('ailleurs qu’à l’accueil : pas de repos', { scene: '', ecran: 'jeux' });
        await p.evaluate(() => Kit.aller('accueil')); await dodo(700); await p.repos(); await p.evaluate(() => Pont.agir('cartes.ouvrir', { ecran: 'accueil' })); await dodo(1100); await p.est('la touche Accueil le réveille', { scene: '', ecran: 'table', la: true });
        await p.a('2026-11-11T07:10:00'); await p.repos(); await p.est('le matin : son bus, dans l’écran', { scene: 'vieil', heure: '7:10', mot: /^Bus 4 dans 15 min$/ });
        await p.a('2026-11-11T07:15:10'); await dodo(1500); dit('l’alerte du bus passe devant', await p.evaluate(() => document.querySelector('#alerte').classList.contains('on') && !Repos.scene));
      }),
      monde('soir', b, erreurs, '2026-11-10T20:10:00', async p => {
        await p.est('le soir : Pixel est dehors, il a sommeil', { scene: '', dehors: true, bouton: true, cartes: 0, humeur: 'fatigue' });
        const sol = () => p.evaluate(() => { const c = document.querySelector('#table>.dehors .sol'), d = c.getContext('2d').getImageData(0, 0, 160, 96).data; let n = 0; for (let i = 0; i < d.length; i += 97) n = (n * 31 + d[i]) >>> 0; return [n, c.parentElement.dataset.tombe, c.parentElement.hasAttribute('data-clair')]; }), temps = k => p.evaluate(k => { C.meteo = { ...C.meteo, ciel: k }; Repos.decor(); }, k);
        await temps('nuit'); const clair = await sol(); await temps('pluie'); const pluie = await sol(); await temps('neige'); const neige = await sol(); dit('le ciel suit la météo : des étoiles, la pluie, la neige', clair[2] && pluie[1] === 'pluie' && !pluie[2] && neige[1] === 'neige' && new Set([clair[0], pluie[0], neige[0]]).size === 3, [clair, pluie, neige]);
        dit('le soleil se couche plus tard en juin', await p.evaluate(() => { const V = Date, a = Donnees.nuitNoire(20), d = window.__decale; window.__decale += new V('2027-06-10T20:00:00') - Date.now(); const e = Donnees.nuitNoire(20); window.__decale = d; return a && !e; }));
        const place = () => p.evaluate(() => { const r = document.querySelector('#table .visage').getBoundingClientRect(), h = document.querySelector('.heure').getBoundingClientRect(); return [r.left + r.width / 2, r.top, h.left, h.top].map(Math.round).join(); }), avant = await place();
        await p.repos(); await p.est('sans personne : le bouton s’en va, Pixel s’assoupit devant la lune', { scene: 'dehors', dehors: true, bouton: false, humeur: 'nuit-dort', la: true, clavier: 'accueil' }); dit('rien n’a bougé', await place() === avant && avant.startsWith('400,'), avant);
        await p.mouse.click(300, 250); await dodo(1000); await p.est('un toucher : il est réveillé, le bouton revient', { scene: '', etat: 'accueil', bouton: true, humeur: 'fatigue' });
        await p.a('2026-11-10T21:20:00'); await p.evaluate(() => dormir(true)); await dodo(1900); await p.est('l’heure du coucher passée, il dort seul : moins de lumière, le clavier éteint', { ecran: 'nuit', clavier: 'nuit', lumiere: .3 });
        dit('… dans le même paysage', await p.evaluate(() => { const e = document.querySelector('#nuit>.dehors'), r = document.querySelector('#nuit .grandface').getBoundingClientRect(); return +getComputedStyle(e).opacity > .9 && r.left + r.width / 2 === 400 && !!e.vu; }));
        await p.mouse.click(740, 56); await dodo(1300); await p.est('un toucher ramène à lui, avec le bouton', { ecran: 'table', etat: 'accueil', bouton: true, clavier: 'accueil', lumiere: 1 });
        await p.evaluate(() => Pont.agir('cartes.ouvrir', { ecran: 'nuit' })); await dodo(2000); await p.mouse.click(400, 300); await dodo(900); await p.est('la touche Veille, puis un toucher : le réglage du réveil', { ecran: 'nuit' }); dit('… il a ouvert un œil', await p.evaluate(() => document.querySelector('#nuit').dataset.vue === 'oeil'));
      }),
    ]);
    dit('aucune erreur dans la page', !erreurs.length, [...new Set(erreurs)].join(' | '));
  } finally { await b.close(); fs.rmSync(dossier, { recursive: true, force: true }); }
  console.log(rate ? `${rate} raté(s)` : 'tout va bien'); process.exit(rate ? 1 : 0);
})();
