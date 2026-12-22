/* node tools/passages.js [part]: the ways in and out of the new screens of cartes-3d, in the three formats. Prints what is wrong.
   part 1: from the menu, each card opens its screen, "Retour" comes back, the word on the card follows. part 2: leaving in the middle of things, and going from screen to screen very fast. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http'), { tour } = require('./tour.js');
const partie = process.argv[2] || '1', root = path.join(__dirname, '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript' };
const F = { pi: [800, 480], couche: [891, 411], debout: [411, 891] }, NOMS = { jeux: 'Jeux', parler: 'Parler', lumieres: 'Lumières', minuteur: 'Minuteur', meteo: 'Météo' }, IDS = Object.keys(NOMS), NOMS2 = 'Mon Pixel';
(async () => {
  const rendre = await tour();
  try {
    const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split(/[?#]/)[0])); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }); await new Promise(k => srv.listen(0, k));
    const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let mal = 0;
    await Promise.all(Object.entries(F).map(async ([f, [width, height]]) => {
      const p = await b.newPage({ viewport: { width, height } }), dire = m => { mal++; console.log(`${f}: ${m}`); }; p.on('pageerror', e => dire('ERREUR JS ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
      p.on('console', m => m.type() === 'error' && !/favicon/.test(m.text()) && dire('console ' + m.text().slice(0, 200)));
      const ici = () => p.evaluate(() => [...document.querySelectorAll('.ecran.on')].map(e => e.id).join('+')), aller = e => p.evaluate(e => postMessage({ type: 'aller', ecran: e }, '*'), e), dors = ms => p.waitForTimeout(ms);
      const tap = async s => { for (const l of await p.locator(s).all()) { const q = await l.boundingBox(); if (q && q.width && await l.isVisible()) return p.mouse.click(q.x + q.width / 2, q.y + q.height / 2); } dire('introuvable ' + s); };
      const attendu = async (e, ou) => { for (let i = 0; i < 12; i++) { if (await ici() === e) return; await dors(250); } dire(`${ou} : écran « ${await ici()} » au lieu de « ${e} »`); };
      const tenue = () => p.evaluate(() => document.querySelector('.carte.tenue')?.getAttribute('aria-label'));
      await require('./theme.js').prendre(p);
      await p.goto(`http://127.0.0.1:${srv.address().port}/layouts/cartes-3d.html`); await p.waitForFunction(() => window.Kit && Kit.pixel, null, { timeout: 20000 }); await dors(800);
      if (partie === '1') {
        await tap('.paquet'); await dors(1300);
        for (const id of IDS) {
          for (let i = 0; i < 9 && await tenue() !== NOMS[id]; i++) { const y = height * .45, d = f === 'debout' ? 240 : 200; await p.mouse.move(width / 2 + d / 2, y); await p.mouse.down(); for (let k = 1; k <= 5; k++) await p.mouse.move(width / 2 + d / 2 - d * k / 5, y); await p.mouse.up(); await dors(500); }
          if (await tenue() !== NOMS[id]) { dire('carte jamais tenue : ' + id); continue; }
          const avant = await p.evaluate(() => document.querySelector('.carte.tenue').innerText.replace(/\s+/g, ' ')); await tap('.carte.tenue'); await attendu(id, 'ouvrir ' + id); await dors(900);
          if (id === 'lumieres') await tap('#lumieres .tout'); if (id === 'minuteur') await tap('#minuteur .principal'); await dors(500);
          await tap(`#${id} .retour`); await attendu('table', 'retour de ' + id); await dors(900); const apres = await p.evaluate(() => document.querySelector('.carte.tenue')?.innerText.replace(/\s+/g, ' '));
          console.log(`${f}: ${id} : « ${avant} » puis « ${apres} »`);
        }
        /* the settings: their own small card, and a step back at a time */
        const avant = await tenue(); await tap('.roue'); await attendu('reglages', 'ouvrir reglages'); await dors(700);
        for (const o of ['theme', 'wifi', 'telephone', 'arret']) { await tap(`[data-ouvre=${o}]`); await dors(350); await tap('#reglages .retour'); await dors(350); const v = await p.evaluate(() => document.querySelector('#reglages').dataset.vue + ' ' + document.querySelector('.ecran.on').id); if (v !== 'tout reglages') dire(`retour de ${o} : ${v}`); }
        await tap('[data-ouvre=arret]'); await dors(400); await tap('.fin:not(.fort)'); await dors(5200); await attendu('table', 'redémarrer'); if (await p.locator('.eteint').count()) dire('redémarré, et encore noir');
        await tap('.paquet'); await dors(1100); await tap('.roue'); await attendu('reglages', 'rouvrir reglages'); await dors(500); await tap('#reglages .retour'); await attendu('table', 'retour de reglages'); await dors(900); if (await tenue() !== NOMS2) dire('au retour des réglages, la carte tenue est ' + await tenue()); void avant;
      } else {
        for (const [id, geste] of [['jeux', '.jeu:nth-child(3)'], ['parler', '#parler .micro'], ['meteo', '#meteo .autre'], ['jeux', '.jeu:nth-child(4)'], ['minuteur', '#minuteur .principal'], ['jeux', '.jeu:nth-child(1)'], ['lumieres', '#lumieres .tout'], ['jeux', '.jeu:nth-child(2)'], ['parler', '#parler .idee'], ['reglages', '[data-ouvre=arret]'], ['reglages', '[data-ouvre=wifi]']]) { await aller(id); await attendu(id, 'aller à ' + id); await dors(700); await tap(geste); await dors(900); }
        for (let i = 0; i < 24; i++) { await aller(['jeux', 'ecole', 'meteo', 'accueil', 'parler', 'minuteur', 'pixel', 'reglages', 'menu', 'exo'][i * 7 % 10]); await dors(i % 3 ? 60 : 180); }
        await aller('minuteur'); await attendu('minuteur', 'après la course'); await dors(500); const t = await p.evaluate(() => document.querySelector('#minuteur .temps b').textContent); if (!/^2[34]:/.test(t)) dire('le minuteur ne continue pas : ' + t);
        await tap('#minuteur .chiffres'); await dors(300); await aller('accueil'); await attendu('table', 'accueil'); await dors(6200); const dit = await p.evaluate(() => document.body.innerText.includes('Minuteur fini')); if (!dit) dire('« Minuteur fini ! » n’est pas dit à l’accueil');
      }
    }));
    await b.close(); srv.close(); console.log(mal ? mal + ' problème(s)' : `Partie ${partie} : tout va bien.`);
  } finally { rendre(); }
})().catch(e => { console.error(e.message); process.exit(1); });
