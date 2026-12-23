// L'interface « Cartes » tient entière sur de vrais écrans de téléphone (cadre.js), et un appui long sur Pixel le passe en 2D.
//   node tests/test_cartes_cadre.js [--images DOSSIER]        (depuis pixel-app ; PYTHON=… pour un autre Python)
// - téléphones étroits, longs, avec une caméra dans l'écran, tablette, couchés et debout : rien d'utile ne sort de l'image ni ne passe sous la caméra, la couleur va jusqu'aux bords ;
// - tourner le téléphone change de mise en page, sans perdre l'écran ouvert ; le clavier ne rapetisse rien ;
// - de retour à l'accueil, la carte du dessus a son dessin ;
// - tenu, Pixel passe en 2D, puis en 3D ; l'écran s'en souvient, et ce n'est pas un toucher.
const { chromium } = require('playwright'), { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), net = require('net');
const RACINE = path.join(__dirname, '..'), dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-cadre-')), IMAGES = (i => i > 0 && process.argv[i + 1])(process.argv.indexOf('--images')); let rate = 0;
const dit = (nom, ok, plus = '') => { console.log(`${ok ? 'ok  ' : 'RATÉ'} ${nom}${ok ? '' : ' : ' + (typeof plus === 'string' ? plus : JSON.stringify(plus))}`); if (!ok) rate++; }, dodo = ms => new Promise(r => setTimeout(r, ms));
const libre = () => new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
/* largeur, hauteur, [gauche, haut, droite, bas] pris par la caméra et les coins, la mise en page attendue */
const TELEPHONES = { 'couché': [797, 384, [0, 0, 0, 0], 'couche'], 'couché, caméra à gauche': [832, 384, [35, 0, 0, 0], 'couche'], 'couché, petit': [640, 360, [0, 0, 24, 0], 'pi'], 'couché, très long': [960, 411, [40, 0, 40, 12], 'couche'],
  'debout': [384, 832, [0, 35, 0, 0], 'debout'], 'debout, petit': [360, 640, [0, 24, 0, 0], 'debout'], 'debout, très long': [411, 960, [0, 40, 0, 16], 'debout'], 'tablette couchée': [1280, 800, [0, 0, 0, 0], 'pi'], 'tablette debout': [800, 1280, [0, 24, 0, 0], 'debout'] };
const ECRANS = ['accueil', 'menu', 'ecole', 'exo', 'pixel', 'jeux', 'parler', 'lumieres', 'minuteur', 'meteo', 'reglages', 'nuit'];

(async () => {
  const port = await libre(), config = path.join(dossier, 'config.toml'); fs.writeFileSync(config, `data_dir = "${dossier}/data"\n[security]\ntoken = "essai"\n`); fs.mkdirSync(dossier + '/data'); if (IMAGES) fs.mkdirSync(IMAGES, { recursive: true });
  const serveur = spawn(process.env.PYTHON || 'python3', ['server.py', '--demo', '--host', '127.0.0.1', '--port', String(port)], { cwd: RACINE, env: { ...process.env, PIXEL_CONFIG: config }, stdio: 'ignore' });
  const b = await chromium.launch(), erreurs = [], adresse = `http://127.0.0.1:${port}/?appli=2&t=essai`, prete = p => p.waitForFunction(() => document.documentElement.classList.contains('pret') && Pont.S.server_now, null, { timeout: 20000 });
  const bords = (p, [left, top, right, bottom], width, height) => p.evaluate(b => Cadre.bords(b), { left, top, right, bottom, width, height });
  try {
    for (let i = 0; i < 60; i++) { if (await fetch(`http://127.0.0.1:${port}/`).then(r => r.ok, () => false)) break; await dodo(250); }
    const ouvre = async () => {
      const p = await (await b.newContext({ viewport: { width: 797, height: 384 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage(); p.on('pageerror', e => erreurs.push(e.message)); p.on('console', m => m.type() === 'error' && erreurs.push(m.text().slice(0, 200)));
      await p.addInitScript(() => { window.__dit = []; window.ReactNativeWebView = { postMessage: s => __dit.push(JSON.parse(s)) }; }); await p.goto(adresse); await prete(p); await p.waitForFunction(() => Kit.pixel, null, { timeout: 20000 }); return p;
    };
    const p = await ouvre(), p2 = await ouvre();
    dit('la page dit à l’appli qu’elle va jusqu’aux bords', await p.evaluate(() => __dit.some(m => m.plein === true)));
    const tailles = Object.entries(TELEPHONES), essaie = async (p, l) => { for (const [nom, [w, h, pris, format]] of l) {
      await p.setViewportSize({ width: w, height: h }); await bords(p, pris, w, h); await p.waitForTimeout(350);
      const c = await p.evaluate(() => ({ format: Cadre.format, html: document.documentElement.dataset.format, zoom: visualViewport.scale * innerWidth, large: document.documentElement.scrollWidth <= innerWidth })), dehors = [];
      for (const e of ECRANS) {
        await p.evaluate(x => Kit.aller(x), e); await p.waitForTimeout(420);
        await p.waitForFunction(() => !document.querySelector('.ecran.on:not(#alerte)').getAnimations({ subtree: true }).some(a => a.animationName === 'entre' && a.playState === 'running'), null, { timeout: 3000 }).catch(() => {});      // posé, pas en plein rebond
        if (IMAGES) await p.screenshot({ path: `${IMAGES}/${nom.replace(/[^a-zé]+/g, '-')}-${e}.png` });
        dehors.push(...await p.evaluate(([e, [g, t, d, b], w, h]) => {
          const s = document.querySelector('.ecran.on:not(#alerte)'), W = innerWidth, H = innerHeight, l = [], x0 = W * g / w, y0 = H * t / h, x1 = W - W * d / w, y1 = H - H * b / h, q = s.getBoundingClientRect(); if (!['accueil', 'menu'].includes(e) && s.id !== e) return [`${e} : resté sur ${s.id}`];
          if (q.left > 0 || q.top > 0 || q.right < W || q.bottom < H) l.push(`${e} : la couleur s'arrête avant le bord`);
          for (const x of s.querySelectorAll('button, input, .temps')) { const c = getComputedStyle(x), r = x.getBoundingClientRect(); if (!x.offsetParent || c.visibility === 'hidden' || +c.opacity === 0 || c.pointerEvents === 'none' || !r.width || x.closest('.carte') || x.matches('.visage,.grandface,.suite,.prise')) continue;
            if (r.left < x0 - 2 || r.top < y0 - 2 || r.right > x1 + 2 || r.bottom > y1 + 2) l.push(`${e}/${x.className || x.tagName} ${[r.left, r.top, r.right, r.bottom].map(Math.round)} dans ${[x0, y0, x1, y1].map(Math.round)}`); }
          return l; }, [e, pris, w, h]));
      }
      dit(`${nom} (${w} × ${h}) : ${format}, tout tient, rien sous la caméra`, c.format === format && c.html === format && Math.abs(c.zoom - w) < 3 && c.large && !dehors.length, { c, dehors: dehors.slice(0, 5) });
    } };
    await Promise.all([essaie(p, tailles.slice(0, 5)), essaie(p2, tailles.slice(5))]); await p2.close();
    /* ---------- tourner, écrire ---------- */
    await p.setViewportSize({ width: 832, height: 384 }); await bords(p, [35, 0, 0, 0], 832, 384); await p.evaluate(() => Kit.aller('lumieres')); await p.waitForTimeout(700);
    await p.setViewportSize({ width: 384, height: 832 }); await bords(p, [0, 35, 0, 0], 384, 832); await p.waitForTimeout(500);
    dit('le téléphone tourne : debout, sur le même écran', await p.evaluate(() => Cadre.format === 'debout' && document.querySelector('.ecran.on:not(#alerte)').id === 'lumieres'));
    await p.evaluate(() => Kit.aller('parler')); await p.waitForTimeout(700); const avant = await p.evaluate(() => { const i = document.querySelector('#parler .champ input'); i?.focus(); return [Cadre.format, innerWidth, !!i && document.activeElement === i]; });
    await p.setViewportSize({ width: 384, height: 430 }); await p.waitForTimeout(400); const clavier = await p.evaluate(() => [Cadre.format, innerWidth, document.activeElement.getBoundingClientRect().bottom <= innerHeight]); await p.evaluate(() => document.activeElement.blur()); await p.setViewportSize({ width: 384, height: 832 }); await p.waitForTimeout(300);
    dit('le clavier s’ouvre : la mise en page reste, le champ se voit', avant[2] && clavier[2] && clavier[0] === 'debout' && Math.abs(clavier[1] - avant[1]) < 3, { avant, clavier });
    /* ---------- la carte du dessus ---------- */
    await p.evaluate(() => Kit.aller('menu')); await p.waitForTimeout(1500); await p.evaluate(() => document.querySelector('#table .retour').click()); await p.waitForTimeout(900);
    dit('retour à l’accueil : chaque carte a son dessin', await p.evaluate(() => etat === 'accueil' && [...document.querySelectorAll('#table .carte .dessin')].length > 6 && [...document.querySelectorAll('#table .carte .dessin')].every(x => x.style.opacity !== '0')));
    /* ---------- 2D, 3D ---------- */
    const cdp = await p.context().newCDPSession(p), vue = () => p.evaluate(() => ({ plat: Kit.pixel.only2d, garde: localStorage.getItem('pixel-vue'), bulle: document.querySelector('#table .bulle').textContent }));
    const tient = async ms => { const [x, y] = await p.evaluate(() => { const r = document.querySelector('#table .visage').getBoundingClientRect(), k = visualViewport.scale; return [(r.left + r.width / 2) * k, (r.top + r.height * .4) * k]; }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await p.waitForTimeout(ms); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(700); };
    const v0 = await vue(); await tient(100); const v1 = await vue(); await tient(800); const v2 = await vue();
    dit('un toucher ne change rien, un appui long le passe en 2D', !v0.plat && !v1.plat && v2.plat && v2.garde === '2d' && v2.bulle === 'Mode 2D', { v0, v1, v2 });
    await p.reload(); await prete(p); await p.waitForFunction(() => Kit.pixel, null, { timeout: 20000 }); await p.waitForTimeout(900); const v3 = await vue(); dit('la page rouvre : il est resté en 2D', v3.plat, v3);
    await tient(800); const v4 = await vue(); dit('un autre appui long : retour en 3D', !v4.plat && !v4.garde && v4.bulle === 'Mode 3D', v4);
    /* ---------- un ordinateur : la largeur demandée y est ignorée ---------- */
    const o = await (await b.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' })).newPage(); o.on('pageerror', e => erreurs.push(e.message)); await o.goto(adresse); await prete(o);
    dit('sur un ordinateur, l’image est au milieu', await o.evaluate(() => Cadre.format === 'pi' && Cadre.x === 240 && Cadre.y === 120 && Math.abs(document.querySelector('#table .visage').offsetLeft - 130) < 90));
    dit('aucune erreur', !erreurs.length, erreurs.slice(0, 5));
  } finally { await b.close(); serveur.kill(); fs.rmSync(dossier, { recursive: true, force: true }); }
  console.log(rate ? `\n${rate} raté(s)` : '\ntout va bien'); process.exit(rate ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
