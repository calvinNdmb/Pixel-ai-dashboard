// L'interface « Cartes » sur le Pi, au fil des jours : ses heures du week-end, un coucher à minuit, la nuit qui ne se rallume pas avant son lever,
// un exo ou un jeu demandé à la voix, l'écran laissé allumé qui revient à l'accueil.
//   node tests/test_cartes_moments.js        (depuis pixel-app ; PYTHON=… pour un autre Python)
const { chromium } = require('playwright'), { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), net = require('net');
const RACINE = path.join(__dirname, '..'), dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-moments-')); let rate = 0;
const dit = (nom, ok, plus = '') => { console.log(`${ok ? 'ok  ' : 'RATÉ'} ${nom}${ok ? '' : ' : ' + (typeof plus === 'string' ? plus : JSON.stringify(plus))}`); if (!ok) rate++; }, dodo = ms => new Promise(r => setTimeout(r, ms));
const libre = () => new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });

(async () => {
  const port = await libre(), config = path.join(dossier, 'config.toml'); fs.mkdirSync(dossier + '/data'); fs.writeFileSync(config, `data_dir = "${dossier}/data"\n[security]\ntoken = "essai"\n`);
  const serveur = spawn(process.env.PYTHON || 'python3', ['server.py', '--demo', '--host', '127.0.0.1', '--port', String(port)], { cwd: RACINE, env: { ...process.env, PIXEL_CONFIG: config }, stdio: 'ignore' });
  const b = await chromium.launch(), erreurs = [];
  try {
    for (let i = 0; i < 60; i++) { if (await fetch(`http://127.0.0.1:${port}/`).then(r => r.ok, () => false)) break; await dodo(250); }
    /** La page, comme si l'on était à cette date ; a(…) change l'heure. vite : ses minuteries d'une seconde battent deux cents fois plus vite. */
    const ouvrir = async (quand, query = 'kiosk=1', vite = false) => {
      const p = await b.newPage({ viewport: { width: 800, height: 480 } }); p.on('pageerror', e => erreurs.push(e.message));
      await p.addInitScript(([t, vite]) => { const V = Date; window.__decale = t - V.now(); window.Date = class extends V { constructor(...a) { a.length ? super(...a) : super(V.now() + window.__decale); } static now() { return V.now() + window.__decale; } }; if (vite) { const I = window.setInterval; window.setInterval = (f, ms, ...a) => I(f, ms === 1000 ? 5 : ms, ...a); } }, [new Date(quand).getTime(), vite]);
      await p.goto(`http://127.0.0.1:${port}/?${query}&t=essai`); await p.waitForFunction(() => document.documentElement.classList.contains('pret') && Pont.S.server_now); await dodo(400);
      p.a = async t => { await p.evaluate(x => { window.__decale += x - Date.now(); }, new Date(t).getTime()); await dodo(1300); }; return p;
    };
    const vue = p => p.evaluate(() => ({ ecran: document.querySelector('.ecran.on:not(#alerte)').id, moment: momentIci(), tard: tard(), debout: debout(), jeu: document.querySelector('#jeux').dataset.jeu || '' }));
    const est = async (p, nom, veut) => { const v = await vue(p); dit(nom, Object.entries(veut).every(([k, x]) => v[k] === x), v); };
    const heures = (p, h) => p.evaluate(async h => { Pont.agir('habitudes.horaires', h); await new Promise(r => setTimeout(r, 500)); }, h), devient = (p, id, ms = 6000) => p.waitForFunction(id => document.querySelector('.ecran.on:not(#alerte)').id === id, id, { timeout: ms }).then(() => true, () => false);

    /* ---------- le week-end a ses heures ---------- */
    let p = await ouvrir('2026-11-14T21:20:00'); await heures(p, { reveil: '7:30', coucher: '21:00', weekend: { reveil: '9:30', coucher: '23:00' } });
    await est(p, 'samedi 21 h 20, coucher à 23 h : pas encore le soir', { moment: 'apres', tard: false }); await p.a('2026-11-14T21:40:00'); await est(p, 'samedi 21 h 40 : le soir, mais pas l’heure de dormir', { moment: 'soir', tard: false });
    await p.a('2026-11-14T23:05:00'); await est(p, 'samedi 23 h 05 : l’heure de dormir', { moment: 'soir', tard: true });
    /* ---------- la nuit : sa chambre reste dans le noir jusqu'à son lever ---------- */
    await p.evaluate(() => Kit.aller('nuit')); await p.a('2026-11-15T00:30:00'); await est(p, 'minuit et demi : encore la soirée du samedi', { ecran: 'nuit', tard: true });
    await p.a('2026-11-15T06:01:00'); await est(p, 'dimanche 6 h : la nuit reste', { ecran: 'nuit' }); await p.a('2026-11-15T07:31:00'); await est(p, 'dimanche 7 h 30, l’heure de la semaine : elle reste', { ecran: 'nuit', debout: false });
    await p.a('2026-11-15T09:31:00'); await est(p, 'dimanche 9 h 30, son lever : elle se referme', { ecran: 'table', debout: true, moment: 'matin' });
    await p.evaluate(() => Kit.aller('nuit')); await p.a('2026-11-15T11:00:00'); await p.a('2026-11-15T12:01:00'); await est(p, 'ouverte en plein jour, elle reste', { ecran: 'nuit' });
    await p.a('2026-11-15T19:35:00'); await est(p, 'dimanche soir : les heures de la semaine', { moment: 'soir', tard: false });
    await heures(p, { weekend: null, coucher: '0:00' }); await p.a('2026-11-16T16:00:00'); await est(p, 'coucher à minuit, 16 h : l’après-midi', { moment: 'apres', tard: false }); await p.a('2026-11-16T23:00:00'); await est(p, 'coucher à minuit, 23 h : le soir', { moment: 'soir', tard: false }); await p.a('2026-11-17T00:10:00'); await est(p, 'minuit dix : l’heure de dormir', { moment: 'soir', tard: true });
    /* ---------- demandé à la voix (la même action que le micro et le clavier) ---------- */
    await heures(p, { coucher: '21:00' }); await p.a('2026-11-17T14:00:00'); await p.evaluate(() => Kit.aller('parler')); await dodo(500); const dire = t => p.evaluate(text => Pont.agir('cmd', { text }), t);
    await dire('calcul mental'); dit('« calcul mental » : l’exo s’affiche', await devient(p, 'exo') && await p.evaluate(() => !!document.querySelector('#exo .q')?.textContent), await vue(p));
    await p.evaluate(() => Pont.agir('exos.nouveau', { mode: 'serie' })); await dodo(700); await p.evaluate(() => Kit.aller('accueil')); const premier = await p.evaluate(() => Pont.S.exos.cur.id); for (let i = 0; i < 2; i++) { await p.evaluate(() => Pont.agir('exos.passer', { id: Pont.S.exos.cur.id, etat: Pont.S.exos.cur.etat })); await dodo(600); }
    dit('la question suivante ne ramène pas de force à l’exo', await p.evaluate(x => Pont.S.exos.cur && Pont.S.exos.cur.id !== x, premier) && (await vue(p)).ecran === 'table', await p.evaluate(() => Pont.S.exos.cur)); await p.evaluate(() => Pont.agir('exos.stop')); await dodo(400);
    await p.evaluate(() => Kit.aller('parler')); await dodo(400); await dire('on joue à simon'); await devient(p, 'jeux'); await dodo(900); await est(p, '« on joue à simon » : le Simon d’ici', { ecran: 'jeux', jeu: 'simon' }); dit('… et la partie cachée du serveur est rangée', await p.evaluate(() => !Pont.S.habitudes.partie));
    /* ---------- demandé ailleurs : le Pi ne coupe rien ---------- */
    const autre = await ouvrir('2026-11-17T14:00:00', 'x=1'), brut = t => new Promise((r, j) => { const w = new WebSocket(`ws://127.0.0.1:${port}/ws?t=essai`); w.onopen = () => { w.send(JSON.stringify({ action: 'cmd', args: { text: t } })); setTimeout(() => { w.close(); r(); }, 300); }; w.onerror = j; });
    await p.evaluate(() => { Pont.demande = -1e9; }); await autre.evaluate(() => Kit.aller('exo')); await dodo(900); await est(p, 'un exo ouvert sur le téléphone ne coupe pas la partie du Pi', { ecran: 'jeux', jeu: 'simon' }); await autre.evaluate(() => { Kit.aller('accueil'); Pont.agir('exos.stop'); }); await dodo(500);
    await p.evaluate(() => Kit.aller('lumieres')); await dodo(500); await autre.evaluate(() => { ex.lance = -1e9; Kit.aller('exo'); }); await dodo(900); await est(p, '… ni l’écran qu’on est en train de toucher', { ecran: 'lumieres' }); await autre.evaluate(() => { Kit.aller('accueil'); Pont.agir('exos.stop'); }); await dodo(500);
    await p.evaluate(() => Kit.aller('accueil')); await dodo(500); await autre.evaluate(() => Kit.aller('exo')); await dodo(900); await est(p, '… mais à l’accueil, le Pi le montre aussi', { ecran: 'exo' }); await autre.evaluate(() => { Kit.aller('accueil'); Pont.agir('exos.stop'); }); await dodo(500);
    await p.evaluate(() => Kit.aller('accueil')); await dodo(500); await brut('on joue à simon'); await dodo(900); dit('un jeu demandé sur l’ancienne page d’un téléphone y reste', (await vue(p)).ecran === 'table' && await p.evaluate(() => Pont.S.habitudes.partie?.jeu === 'simon'), [await vue(p), await p.evaluate(() => Pont.S.habitudes.partie)]);
    await autre.evaluate(() => Pont.agir('habitudes.stop')); await dodo(400); await autre.evaluate(() => { Kit.aller('parler'); Pont.agir('cmd', { text: 'on joue à simon' }); }); await dodo(1200); dit('demandé sur la nouvelle page d’un téléphone : il s’ouvre là, pas sur le Pi', (await vue(autre)).jeu === 'simon' && (await vue(p)).ecran === 'table', [await vue(autre), await vue(p)]); await autre.close();
    /* ---------- un exo fait sur le téléphone, au lit ---------- */
    await p.a('2026-11-17T21:30:00'); await p.evaluate(() => Kit.aller('nuit')); await dodo(700); const t = await ouvrir('2026-11-17T21:30:00', 'x=1'); await t.evaluate(() => Kit.aller('exo')); await dodo(1500);
    dit('un exo au lit, sur le téléphone : la chambre reste dans le noir', (await vue(p)).ecran === 'nuit' && await p.evaluate(() => !!Pont.S.exos.cur), await vue(p)); await t.evaluate(() => Pont.agir('exos.stop')); await t.close(); await p.close();
    /* ---------- laissé sur un autre écran ---------- */
    p = await ouvrir('2026-11-17T14:00:00', 'kiosk=1', true); await p.evaluate(() => Kit.aller('meteo')); await dodo(1200); await est(p, 'quelques minutes sans y toucher : la météo reste', { ecran: 'meteo' }); dit('dix minutes : il revient à l’accueil', await devient(p, 'table', 25000)); await dodo(1500); await est(p, 'et il y reste, en plein jour', { ecran: 'table' });
    await p.a('2026-11-17T22:00:00'); await p.evaluate(() => Kit.aller('meteo')); dit('l’heure du coucher passée : l’accueil, puis la nuit', await devient(p, 'nuit', 25000), await vue(p)); await p.close();
    dit('aucune erreur dans la page', !erreurs.length, [...new Set(erreurs)].join(' | '));
  } catch (e) { dit('le test va au bout', false, String(e.stack || e).slice(0, 500)); }
  finally { await b.close(); serveur.kill(); fs.rmSync(dossier, { recursive: true, force: true }); }
  console.log(rate ? `${rate} raté(s)` : 'tout va bien'); process.exit(rate ? 1 : 0);
})();
