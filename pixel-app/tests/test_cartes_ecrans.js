// Les écrans de l'interface « Cartes », touchés pour de vrai sur le vrai serveur (--demo), en trois tailles : le Pi, le téléphone couché, le téléphone debout.
//   node tests/test_cartes_ecrans.js [--images DOSSIER]        (depuis pixel-app ; PYTHON=… pour un autre Python)
// - chaque écran s'ouvre sans erreur, rien d'utile ne sort de l'image, tout ce qui se touche fait au moins 44 pixels ;
// - chaque bouton principal change vraiment quelque chose chez Pixel (lampe, minuteur, devoir, exo, repas, skin, thème, cadeau) ;
// - le bouton Retour d'Android recule d'un écran à la fois, puis laisse la place au menu de l'appli.
const { chromium } = require('playwright'), { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), net = require('net');
const RACINE = path.join(__dirname, '..'), dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-ecrans-')), IMAGES = (i => i > 0 && process.argv[i + 1])(process.argv.indexOf('--images')); let rate = 0;
const dit = (nom, ok, plus = '') => { console.log(`${ok ? 'ok  ' : 'RATÉ'} ${nom}${ok ? '' : ' : ' + (typeof plus === 'string' ? plus : JSON.stringify(plus))}`); if (!ok) rate++; }, dodo = ms => new Promise(r => setTimeout(r, ms));
const libre = () => new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const TAILLES = { pi: [800, 480, 'kiosk=1'], couche: [891, 411, 'appli=2'], debout: [411, 891, 'appli=2'] }, ECRANS = ['accueil', 'menu', 'ecole', 'exo', 'pixel', 'jeux', 'parler', 'lumieres', 'minuteur', 'meteo', 'reglages', 'nuit'];

(async () => {
  const port = await libre(), config = path.join(dossier, 'config.toml'); fs.writeFileSync(config, `data_dir = "${dossier}/data"\n[security]\ntoken = "essai"\n`); fs.mkdirSync(dossier + '/data'); if (IMAGES) fs.mkdirSync(IMAGES, { recursive: true });
  const serveur = spawn(process.env.PYTHON || 'python3', ['server.py', '--demo', '--host', '127.0.0.1', '--port', String(port)], { cwd: RACINE, env: { ...process.env, PIXEL_CONFIG: config }, stdio: 'ignore' });
  const b = await chromium.launch(), erreurs = [];
  try {
    for (let i = 0; i < 60; i++) { if (await fetch(`http://127.0.0.1:${port}/`).then(r => r.ok, () => false)) break; await dodo(250); }
    const pages = {};
    for (const [taille, [width, height, query]] of Object.entries(TAILLES)) {
      const p = pages[taille] = await (await b.newContext({ viewport: { width, height }, hasTouch: true, isMobile: taille !== 'pi', serviceWorkers: 'block' })).newPage();
      p.on('pageerror', e => erreurs.push(`${taille} : ${e.message}`)); p.on('console', m => m.type() === 'error' && erreurs.push(`${taille} : ${m.text().slice(0, 200)}`));
      /* l'appli Android, vue de la page : elle oublie la feuille en demandant de la fermer (pixel-mobile/src/plugs.ts) */
      if (taille !== 'pi') await p.addInitScript(() => { if (window !== window.top) return; window.PIXEL_APP = 2; window.__dit = []; let feuille = false; window.ReactNativeWebView = { postMessage(s) { const m = JSON.parse(s); __dit.push(m); if ('sheet' in m) feuille = m.sheet; } };
        window.retourAndroid = () => { if (!feuille) return 'menu'; feuille = false; PixelSheet.close(); return 'recule'; }; });
      await p.goto(`http://127.0.0.1:${port}/?${query}&t=essai`); await p.waitForFunction(() => document.documentElement.classList.contains('pret') && Pont.S.server_now, null, { timeout: 20000 });
    }
    /* ---------- tous les écrans, dans chaque taille ---------- */
    for (const [taille, p] of Object.entries(pages)) {
      const petits = [], dehors = [];
      for (const e of ECRANS) {
        await p.evaluate(x => Kit.aller(x), e); await p.waitForTimeout(650); if (IMAGES) await p.screenshot({ path: `${IMAGES}/${taille}-${e}.png` });
        const v = await p.evaluate(e => {
          const s = document.querySelector('.ecran.on:not(#alerte)'), petits = [], dehors = [], W = innerWidth, H = innerHeight;
          if (!['accueil', 'menu'].includes(e) && s.id !== e) return { la: s.id, petits, dehors };
          for (const x of s.querySelectorAll('button, input')) { const c = getComputedStyle(x), r = x.getBoundingClientRect(); if (!x.offsetParent || c.visibility === 'hidden' || +c.opacity === 0 || c.pointerEvents === 'none' || !r.width || x.closest('.carte')) continue; const nom = (x.getAttribute('aria-label') || x.textContent).trim().slice(0, 20);
            if (Math.min(r.width, r.height) < 44) petits.push(`${e}/${nom} ${Math.round(r.width)}×${Math.round(r.height)}`);
            if (nom !== 'Pixel' && !x.classList.contains('grandface') && (r.left < -2 || r.top < -2 || r.right > W + 2 || r.bottom > H + 2)) dehors.push(`${e}/${nom}`); }
          return { la: s.id, petits, dehors };
        }, e);
        if (!['accueil', 'menu'].includes(e) && v.la !== e) dehors.push(`${e} : resté sur ${v.la}`); petits.push(...v.petits); dehors.push(...v.dehors);
      }
      dit(`${taille} : les douze écrans s'ouvrent, rien ne dépasse`, !dehors.length, dehors.slice(0, 6)); dit(`${taille} : tout se touche facilement`, !petits.length, petits.slice(0, 6));
    }
    /* ---------- les boutons font vraiment quelque chose ---------- */
    const k = pages.pi, S = fn => k.evaluate(fn), attend = (fn, arg) => k.waitForFunction(fn, arg, { timeout: 6000 }).then(() => true, () => false);
    const va = async e => { await k.evaluate(x => Kit.aller(x), e); await k.waitForTimeout(650); }, touche = async sel => { await k.locator(sel).first().click({ timeout: 6000 }); };
    await va('lumieres'); const lampe = await S(() => Pont.S.lights.rooms.map(r => +r.on).join('')); await touche('#lumieres .tuile'); dit('Lumières : une tuile change la lampe', await attend(l => Pont.S.lights.rooms.map(r => +r.on).join('') !== l, lampe));
    await va('minuteur'); await touche('#minuteur .principal'); dit('Minuteur : il part', await attend(() => Pont.S.timer.running)); await touche('#minuteur .principal'); dit('Minuteur : il s’arrête', await attend(() => !Pont.S.timer.running));
    await va('ecole'); const faits = await S(() => Pont.S.cartes.ecole.homework.filter(h => h.done).length); await touche('#ecole .cocher'); dit('École : un devoir coché', await attend(n => Pont.S.cartes.ecole.homework.filter(h => h.done).length === n + 1, faits));
    await va('exo'); await attend(() => Pont.S.exos.cur); const avant = await S(() => JSON.stringify(Pont.S.exos.last)); await touche('#exo .rep'); dit('Exos : la réponse est jugée', await attend(a => JSON.stringify(Pont.S.exos.last) !== a || Pont.S.exos.cur?.essais > 0 || Pont.S.exos.ev, avant));
    await va('pixel'); const repas = await S(() => Pont.S.nourrir.dernier?.id || 0); await touche('#pixel .plat'); dit('Mon Pixel : il mange', await attend(id => (Pont.S.nourrir.dernier?.id || 0) !== id, repas)); await k.waitForTimeout(2600);
    const sous = await S(() => Pont.S.boutique.pieces); await touche('#pixel .cadeau'); dit('Mon Pixel : le cadeau du jour donne 5 pièces', await attend(n => Pont.S.boutique.pieces === n + 5 && !Pont.S.boutique.cadeau, sous)); await k.waitForTimeout(2200);
    await touche('#pixel button:has-text("Skins")'); await k.waitForTimeout(500); await k.locator('#pixel button:has-text("Menthe"), #pixel button[aria-label*="enthe"]').first().click(); dit('Mon Pixel : un skin gratuit se met', await attend(() => Pont.S.cartes.skin === 'menthe'));
    await va('reglages'); await touche('#reglages .tuile:has-text("Thème")'); await k.waitForTimeout(700); await k.locator('#reglages button:has-text("Rétro"), #reglages button[aria-label*="étro"]').first().click(); await k.waitForTimeout(500);
    const pris = await S(() => { const x = [...document.querySelectorAll('#reglages button')].find(x => x.offsetParent && /Choisir|Prendre|Mettre/.test(x.textContent)); x?.click(); return Pont.S.cartes.theme; }); dit('Réglages : le thème rétro, partout', await attend(() => Pont.S.cartes.theme === 'retro') && await pages.couche.waitForFunction(() => document.documentElement.dataset.theme === 'retro' || Themes.actuel === 'retro', null, { timeout: 4000 }).then(() => true, () => false), pris);
    /* ---------- le bouton Retour d'Android, un écran à la fois ---------- */
    const t = pages.couche, ou = () => t.evaluate(() => (Ancien.ouvert ? 'ancien+' : '') + document.querySelector('.ecran.on:not(#alerte)').id + ':' + etat), recule = async () => { const r = await t.evaluate(() => retourAndroid()); await t.waitForTimeout(1300); return r + ' ' + await ou(); };
    await t.evaluate(() => Kit.aller('menu')); await t.waitForTimeout(700); await t.evaluate(() => document.querySelector('.roue, [aria-label*="églages"]').click()); await t.waitForTimeout(1500); await t.locator('#reglages .tuile:has-text("Thème")').click(); await t.waitForTimeout(700);
    const pas = []; for (let i = 0; i < 4; i++) pas.push(await recule()); dit('Retour d’Android : thèmes, Réglages, cartes, accueil, puis le menu de l’appli', pas[0].startsWith('recule reglages') && pas[1] === 'recule table:menu' && pas[2] === 'recule table:accueil' && pas[3].startsWith('menu'), pas);
    await t.evaluate(() => PixelPanel('caractere')); await t.frameLocator('#ancien iframe').locator('.car-sheet').waitFor({ state: 'visible', timeout: 10000 }); const p1 = await recule(), p2 = await recule(); dit('Retour d’Android : il ferme aussi un panneau de l’ancienne page', p1 === 'recule table:accueil' && p2.startsWith('menu'), [p1, p2]);
    /* ---------- le téléphone n'embête pas l'écran du Pi ---------- */
    await va('lumieres'); await t.evaluate(() => Pont.agir('cartes.regle', { son: 41 })); await k.waitForTimeout(600); dit('un réglage du téléphone laisse le Pi sur son écran', await S(() => document.querySelector('.ecran.on:not(#alerte)').id === 'lumieres' && Pont.S.cartes.son === 41));
    dit('aucune erreur de page', !erreurs.length, [...new Set(erreurs)].slice(0, 5));
  } finally { await b.close(); serveur.kill(); fs.rmSync(dossier, { recursive: true, force: true }); }
  console.log(rate ? `${rate} raté(s)` : 'tout va bien'); process.exitCode = rate ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
