// L'accueil de l'interface « Cartes » sur le vrai serveur (--demo), à d'autres heures de la journée : le bus du matin et son alerte, l'après-midi, le soir, un jour sans école.
//   node tests/test_cartes_accueil.js        (depuis pixel-app ; PYTHON=… pour un autre Python)
const { chromium } = require('playwright'), { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), net = require('net');
const RACINE = path.join(__dirname, '..'), dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-accueil-')); let rate = 0;
const dit = (nom, ok, plus = '') => { console.log(`${ok ? 'ok  ' : 'RATÉ'} ${nom}${ok ? '' : ' : ' + plus}`); if (!ok) rate++; }, dodo = ms => new Promise(r => setTimeout(r, ms));
const libre = () => new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
(async () => {
  const port = await libre(), config = path.join(dossier, 'config.toml'); fs.writeFileSync(config, `data_dir = "${dossier}/data"\n[security]\ntoken = "essai"\n`); fs.mkdirSync(dossier + '/data');
  const serveur = spawn(process.env.PYTHON || 'python3', ['server.py', '--demo', '--host', '127.0.0.1', '--port', String(port)], { cwd: RACINE, env: { ...process.env, PIXEL_CONFIG: config }, stdio: 'ignore' });
  const b = await chromium.launch(), erreurs = [];
  try {
    for (let i = 0; i < 60; i++) { if (await fetch(`http://127.0.0.1:${port}/`).then(r => r.ok, () => false)) break; await dodo(250); }
    /** La page, comme si l'on était à cette date. a(…) change l'heure en route. */
    const ouvrir = async (quand, query = 'kiosk=1') => {
      const p = await b.newPage({ viewport: { width: 800, height: 480 } }); p.on('pageerror', e => erreurs.push(e.message));
      await p.addInitScript(t => { const V = Date; window.__decale = t - V.now(); window.Date = class extends V { constructor(...a) { a.length ? super(...a) : super(V.now() + window.__decale); } static now() { return V.now() + window.__decale; } }; }, new Date(quand).getTime());
      await p.goto(`http://127.0.0.1:${port}/?${query}&t=essai`); await p.waitForFunction(() => document.documentElement.classList.contains('pret') && Pont.S.server_now); await dodo(500);
      p.a = async t => { await p.evaluate(x => { window.__decale += x - Date.now(); }, new Date(t).getTime()); await dodo(1300); }; return p;
    };
    const vue = p => p.evaluate(() => ({ heure: document.querySelector('.heure').textContent, moment: document.documentElement.dataset.moment, bus: getComputedStyle(document.querySelector('.bus')).visibility === 'visible' ? document.querySelector('.bus .devant').innerText.replace(/\s+/g, ' ').trim() : null, alerte: document.querySelector('#alerte').classList.contains('on'), ecran: document.querySelector('.ecran.on:not(#alerte)').id, dessus: document.querySelector('.carte.dessus').dataset.coul, mot: document.querySelector('.matin button').textContent, jour: document.querySelector('.matin span').textContent }));

    let p = await ouvrir('2026-11-10T07:12:00'), v = await vue(p);      // un mardi d'école
    dit('le matin : l’heure, le bus dans 13 minutes, l’école au-dessus', v.heure === '7:12' && v.bus === 'Bus 4 13 min' && v.moment === 'matin' && v.dessus === 'ecole' && !v.alerte, JSON.stringify(v));
    const fleches = q => q.evaluate(() => [...new Set([...document.querySelectorAll('*')].map(e => getComputedStyle(e).cursor))]); dit('sur le Pi : pas de flèche de souris, même sur une carte', (await fleches(p)).join() === 'none', await fleches(p));
    await p.a('2026-11-10T07:15:10'); await dodo(1500); v = await vue(p); dit('dix minutes avant : l’alerte prend l’écran', v.alerte, JSON.stringify(v));
    dit('elle dit le bus et les minutes', await p.evaluate(() => document.querySelector('.qui').textContent === 'Bus 4 · 7:25' && document.querySelector('.quand13 b').textContent === '10'), await p.evaluate(() => document.querySelector('#alerte').innerText));
    await p.click('.choix.tard'); await dodo(1200); v = await vue(p); dit('« Dans 5 min » la ferme', !v.alerte && v.ecran === 'table', JSON.stringify(v));
    await p.a('2026-11-10T07:17:00'); v = await vue(p); dit('elle ne revient pas tout de suite', !v.alerte && v.bus === 'Bus 4 8 min', JSON.stringify(v));
    await p.evaluate(() => Kit.aller('exo')); await p.a('2026-11-10T07:20:05'); await dodo(1500); v = await vue(p); dit('cinq minutes après, si, même depuis un autre écran', v.alerte, JSON.stringify(v));
    await p.click('.choix.go'); await dodo(1200); await p.a('2026-11-10T07:22:00'); v = await vue(p); dit('« J’y vais » : plus rien pour ce bus', !v.alerte, JSON.stringify(v));
    await p.a('2026-11-10T07:26:00'); v = await vue(p); dit('le bus parti, sa carte s’en va', v.bus === null, JSON.stringify(v));
    await p.a('2026-11-10T14:00:00'); v = await vue(p); dit('l’après-midi : les exos au-dessus', v.moment === 'apres' && v.dessus === 'exo' && v.bus === null, JSON.stringify(v));
    await p.a('2026-11-10T15:30:00'); v = await vue(p); dit('le bus du retour', v.bus === 'Bus 4 65 min', JSON.stringify(v));
    await p.a('2026-11-10T20:00:00'); v = await vue(p); dit('le soir : les lumières au-dessus', v.moment === 'soir' && v.dessus === 'lumieres', JSON.stringify(v)); await p.close();

    /* le téléphone a demandé les vrais passages : quatre minutes de retard, puis plus de nouvelles, puis un bus supprimé */
    const BUS = { origin: 'Les Tilleuls', destination: 'Collège', line: '4', days: [1, 2, 3, 4, 5], times: ['07:25', '07:45'] }, reel = heures => p.evaluate(([B, h]) => PixelApp.agenda({ bus: { ...B, direct: { date: '2026-11-10', vu: Date.now(), heures: h } } }), [BUS, heures]);
    p = await ouvrir('2026-11-10T07:12:00'); await reel({ '07:25': '07:29' }); await dodo(700); v = await vue(p); dit('en direct : le bus a du retard, la carte le sait', v.bus === 'Bus 4 17 min' && !v.alerte, JSON.stringify(v));
    dit('son dos dit que c’est en direct', await p.evaluate(() => document.querySelector('.bus .detail').textContent.startsWith('En direct7:29')), await p.evaluate(() => document.querySelector('.bus .detail').textContent));
    await p.a('2026-11-10T07:16:00'); v = await vue(p); dit('l’alerte attend le vrai bus', !v.alerte && v.bus === 'Bus 4 13 min', JSON.stringify(v));
    await p.a('2026-11-10T07:23:30'); await dodo(1500); v = await vue(p); dit('dix minutes sans nouvelles : retour aux horaires tapés', v.alerte && await p.evaluate(() => document.querySelector('.qui').textContent) === 'Bus 4 · 7:25', JSON.stringify(v));
    await p.click('.choix.go'); await dodo(1200); await reel({ '07:25': null }); await dodo(700); v = await vue(p); dit('un bus supprimé : Pixel le dit, la carte montre le suivant', v.bus === 'Bus 4 22 min' && await p.evaluate(() => document.querySelector('#table').innerText.includes('Bus de 7:25 supprimé')), JSON.stringify(v));
    await p.screenshot({ path: process.env.IMAGE_BUS || dossier + '/bus.png' }); await p.evaluate(B => PixelApp.agenda({ bus: B }), BUS); await dodo(400); await p.close();

    p = await ouvrir('2026-11-14T10:00:00'); v = await vue(p); dit('un samedi : pas de bus', v.bus === null && !v.alerte && v.moment === 'matin', JSON.stringify(v)); await p.close();
    p = await ouvrir('2026-11-10T03:00:00'); v = await vue(p); dit('en pleine nuit : le soir, pas le matin', v.moment === 'soir', JSON.stringify(v)); await p.close();
    p = await ouvrir('2026-11-10T10:00:00', 'x=1'); await p.evaluate(() => Pont.agir('screen.show', { screen: 'meteo' })); await dodo(700); v = await vue(p); dit('un téléphone ne suit pas l’écran du Pi', v.ecran === 'table', JSON.stringify(v)); dit('ailleurs que sur le Pi, la souris reste', (await fleches(p)).includes('pointer'), await fleches(p)); await p.close();
    p = await ouvrir('2026-11-10T10:00:00'); await p.evaluate(() => Pont.agir('screen.show', { screen: 'visage' })); await dodo(500); await p.evaluate(() => Pont.agir('screen.show', { screen: 'meteo' })); await dodo(900); v = await vue(p); dit('le Stream Deck mène l’écran du Pi', v.ecran === 'meteo', JSON.stringify(v));
    await p.click('#meteo .retour'); await dodo(1500); let s = await p.evaluate(() => Pont.S.screen); dit('revenir au doigt rend l’écran visage au Stream Deck', s === 'visage', s);
    await p.evaluate(() => Kit.aller('minuteur')); await p.evaluate(() => Kit.aller('lumieres')); await p.evaluate(() => Kit.aller('accueil')); await dodo(1500); v = await vue(p); s = await p.evaluate(() => Pont.S.screen); dit('trois écrans très vite : pas de retour en arrière', v.ecran === 'table' && s === 'visage', JSON.stringify([v, s]));
    await p.evaluate(() => Pont.agir('screen.show', { screen: 'lumieres' })); await dodo(900); v = await vue(p); dit('et une touche du Stream Deck marche encore', v.ecran === 'lumieres', JSON.stringify(v));
    /* sur le Pi, Pixel est au milieu, sans carte dans les mains : le bouton du haut, à droite, les étale */
    await p.evaluate(() => Kit.aller('accueil')); await dodo(900);
    const etatDe = q => q.evaluate(() => ({ ecran: document.querySelector('.ecran.on:not(#alerte)').id, etat: document.querySelector('#table').dataset.etat, devant: document.querySelector('.main .tenue')?.dataset.coul || null, clavier: Pont.S.cartes.ecran, screen: Pont.S.screen })), etatIci = () => etatDe(p);
    const milieu = await p.evaluate(() => { const v = document.querySelector('#table .visage').getBoundingClientRect(), b = document.querySelector('.pile').getBoundingClientRect(); return { x: v.left + v.width / 2, cartes: [...document.querySelectorAll('.main .carte')].filter(c => getComputedStyle(c).visibility === 'visible').length, bouton: [innerWidth - b.right, b.top, b.width, b.height] }; });
    dit('Pixel est au milieu de l’écran, sans une carte', milieu.x === 400 && milieu.cartes === 0, JSON.stringify(milieu)); dit('le bouton est en haut à droite, assez grand pour un doigt', milieu.bouton[0] < 30 && milieu.bouton[1] < 30 && milieu.bouton[2] >= 72 && milieu.bouton[3] >= 72, JSON.stringify(milieu));
    await p.mouse.click(740, 56); await dodo(1300); let e = await etatIci(); dit('il étale ses cartes, la plus utile devant', e.etat === 'menu' && e.devant === 'ecole' && e.clavier === 'menu', JSON.stringify(e));
    await p.mouse.click(400, 270); await dodo(1300); e = await etatIci(); dit('… un geste ouvre celle du devant', e.ecran === 'ecole' && e.clavier === 'ecole', JSON.stringify(e));
    await p.click('#ecole .retour'); await dodo(1300); e = await etatIci(); dit('… et Retour ramène aux cartes', e.ecran === 'table' && e.etat === 'menu', JSON.stringify(e));
    await p.click('#table .retour'); await dodo(900); e = await etatIci(); dit('… puis à Pixel', e.etat === 'accueil' && e.clavier === 'accueil', JSON.stringify(e));
    await p.mouse.move(660, 440); await p.mouse.down(); await p.mouse.move(660, 330, { steps: 4 }); await p.mouse.up(); await dodo(900); e = await etatIci(); dit('glisser vers le haut les étale aussi', e.etat === 'menu', JSON.stringify(e)); await p.click('#table .retour'); await dodo(700);

    /* ailleurs (un téléphone, un ordinateur), il les tient encore : celle du dessus s'ouvre, une autre passe devant */
    const q = await ouvrir('2026-11-10T10:00:00', 'x=1'), carte = (id, x = .5, y = .5) => q.evaluate(([id, x, y]) => { const c = document.querySelector(`.main [data-coul=${id}]`), m = new DOMMatrix(getComputedStyle(c).transform), q = m.transformPoint(new DOMPoint(x * 200 - 100, y * 280 - 140)), t = getComputedStyle(document.querySelector('.main')).translate.split(' ').map(parseFloat); return [q.x + 100 + (t[0] || 0), q.y + 140 + (t[1] || 0)]; }, [id, x, y]); await dodo(900);
    dit('sur un téléphone : pas de bouton, ni de repos', !await q.evaluate(() => document.querySelector('.pile,.vieil,.dehors') || window.Repos));
    await q.mouse.click(...await carte('ecole')); await dodo(1300); e = await etatDe(q); dit('la carte du dessus s’ouvre d’un seul geste', e.ecran === 'ecole', JSON.stringify(e));
    await q.click('#ecole .retour'); await dodo(1300); e = await etatDe(q); dit('… et Retour ramène à l’accueil', e.ecran === 'table' && e.etat === 'accueil', JSON.stringify(e));
    await q.mouse.click(...await carte('jeux', .9, .3)); await dodo(900); e = await etatDe(q); dit('une autre carte passe devant, toutes étalées', e.etat === 'menu' && e.devant === 'jeux', JSON.stringify(e));
    await q.mouse.click(400, 270); await dodo(1300); e = await etatDe(q); dit('… un second geste l’ouvre', e.ecran === 'jeux', JSON.stringify(e));
    await q.click('#jeux .retour'); await dodo(1300); e = await etatDe(q); dit('… et Retour ramène aux cartes', e.etat === 'menu', JSON.stringify(e)); await q.close();

    /* son clavier : une touche par carte, même celles que le serveur ne connaît pas ; Veille ; et tout s'éteint */
    const touche = async (ecran, ms = 1100) => { await p.evaluate(ecran => Pont.agir('cartes.ouvrir', { ecran }), ecran); await dodo(ms); return etatIci(); };
    for (const id of ['pixel', 'jeux', 'exo', 'minuteur', 'accueil']) { e = await touche(id); dit(`la touche « ${id} » ouvre sa carte`, e.ecran === (id === 'accueil' ? 'table' : id) && e.clavier === id, JSON.stringify(e)); }
    e = await touche('nuit', 2200); dit('la touche Veille : Pixel dort, son clavier s’éteint', e.ecran === 'nuit' && e.screen === 'veille' && e.clavier === 'nuit', JSON.stringify(e));
    e = await touche('accueil'); dit('… une touche le réveille', e.ecran === 'table' && e.etat === 'accueil' && e.screen === 'visage' && e.clavier === 'accueil', JSON.stringify(e));
    await touche('reglages'); await p.click('#reglages button:has-text("Éteindre")', { timeout: 4000 }); await dodo(700); await p.click('#reglages .touche:has-text("Écran noir")'); await dodo(1500); e = await etatIci(); dit('écran noir : le clavier s’éteint aussi', e.clavier === 'noir', JSON.stringify(e));
    e = await touche('accueil'); dit('… une touche rallume l’écran, sur l’accueil', e.ecran === 'table' && e.clavier === 'accueil' && !await p.evaluate(() => document.querySelector('.eteint')), JSON.stringify(e));
    await p.evaluate(() => Pont.agir('cartes.regle', { theme: 'ocean' })); await dodo(700); const th = await p.evaluate(() => [Themes.actuel, document.documentElement.dataset.theme]); dit('un thème choisi ailleurs arrive ici', th[0] === 'ocean', JSON.stringify(th)); await p.close();
    dit('aucune erreur dans la page', !erreurs.length, [...new Set(erreurs)].join(' | '));
  } finally { await b.close(); serveur.kill(); fs.rmSync(dossier, { recursive: true, force: true }); }
  console.log(rate ? `${rate} raté(s)` : 'tout va bien'); process.exit(rate ? 1 : 0);
})();
