// Ce que coûte la page « Cartes » sur une petite machine : accueil, menu, puis chaque écran, à 800×480, le processeur bridé.
//   node tools/mesure_cartes.js "http://127.0.0.1:8080/?kiosk=1" [bridage=4] [secondes par écran=2.5]
// Bridage 4 : à peu près le processeur d'un Pi 4 comparé à une bonne machine. La puce graphique, elle, n'est pas imitée : voir la note à la fin.
const { chromium } = require('playwright');
const [url = 'http://127.0.0.1:8080/?kiosk=1', bridage = '4', secondes = '2.5'] = process.argv.slice(2);

(async () => {
  const t0 = Date.now(), navigateur = await chromium.launch();
  try {
    const page = await navigateur.newPage({ viewport: { width: 800, height: 480 }, hasTouch: true }), erreurs = [];
    page.on('pageerror', e => erreurs.push(e.message));
    const cdp = await page.context().newCDPSession(page);
    let octets = 0, fichiers = 0; await cdp.send('Network.enable'); cdp.on('Network.loadingFinished', e => { octets += e.encodedDataLength; fichiers++; });
    await cdp.send('Performance.enable'); await cdp.send('Emulation.setCPUThrottlingRate', { rate: +bridage });
    await page.addInitScript(() => {
      const M = window.__mesure = { taches: [], frames: [], inter: [], premier: 0 };
      new PerformanceObserver(l => l.getEntries().forEach(e => M.taches.push(e.duration))).observe({ type: 'longtask', buffered: true });
      let avant = 0; const bat = t => { if (avant) M.inter.push(t - avant); avant = t; requestAnimationFrame(bat); }; requestAnimationFrame(bat);
      // px.frame, par-dessus tout ce qui l'enveloppe ; une image sautée (le moteur n'a pas avancé) ne compte pas
      const guette = setInterval(() => {
        const px = window.Kit && Kit.pixel; if (!px) return; clearInterval(guette); const f = px.frame;
        px.frame = now => { const h = px.time, de = performance.now(); f.call(px, now); if (px.time !== h) { const fin = performance.now(); M.frames.push(fin - de); M.premier ||= fin; } };
      }, 50);
    });
    await page.goto(url, { waitUntil: 'load', timeout: 30000 });
    await page.waitForFunction(() => window.__mesure.premier > 0, null, { timeout: 12000 }).catch(() => console.log('Pixel 3D n’a rien dessiné en 12 s'));
    const depart = await page.evaluate(() => {
      const p = n => performance.getEntriesByName(n)[0]?.startTime, gl = window.Kit?.pixel?.renderer?.getContext(), x = gl?.getExtension('WEBGL_debug_renderer_info');
      return { peint: p('first-contentful-paint') ?? p('first-paint'), pixel: window.__mesure.premier, puce: gl ? gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) : 'aucun WebGL', ecrans: typeof ROUTES === 'undefined' ? [] : [...ROUTES] };
    });
    const ms = v => v ? Math.round(v) + ' ms' : 'jamais';
    console.log(`${url}  800×480, processeur ÷${bridage}`);
    console.log(`premier dessin ${ms(depart.peint)} · première image de Pixel ${ms(depart.pixel)}`);
    const lignes = [], liste = ['accueil', 'menu', ...depart.ecrans.filter(e => e !== 'accueil' && e !== 'menu')];
    if (!depart.ecrans.length) console.log('pas de liste ROUTES : seuls l’accueil et le menu sont mesurés');
    let vus = 0;
    for (const ecran of liste) {
      if (Date.now() - t0 > 52000) { console.log('temps écoulé : pas mesurés : ' + liste.slice(lignes.length).join(', ')); break; }
      const raison = await page.evaluate(e => { const M = window.__mesure; if (e !== 'accueil') { M.taches = []; M.frames = []; M.inter = []; try { window.Kit?.aller?.(e); } catch (x) { return x.message; } } }, ecran);
      if (raison) { console.log(`${ecran} : ne s’ouvre pas d’un saut direct (${raison})`); continue; }      // exo veut une matière choisie avant
      await page.waitForTimeout(+secondes * 1000);
      const m = await page.evaluate(() => { const M = window.__mesure, somme = l => l.reduce((a, b) => a + b, 0);
        return { ips: M.inter.length ? 1000 * M.inter.length / somme(M.inter) : 0, moyen: M.frames.length ? somme(M.frames) / M.frames.length : 0, pire: Math.max(0, ...M.frames), dessins: M.frames.length, longues: M.taches.length, bloque: somme(M.taches), palier: window.Allure?.etat().palier }; });
      const tas = (await cdp.send('Performance.getMetrics')).metrics.find(x => x.name === 'JSHeapUsedSize').value;
      lignes.push({ écran: ecran, 'images/s': Math.round(m.ips), 'Pixel/s': Math.round(m.dessins / secondes), 'frame ms': +m.moyen.toFixed(1), 'pire ms': Math.round(m.pire), 'tâches longues': m.longues, 'bloqué ms': Math.round(m.bloque), 'reçu ko': Math.round((octets - vus) / 1024), 'JS Mo': +(tas / 1048576).toFixed(1), palier: m.palier ?? '-' });
      vus = octets;
    }
    console.table(Object.fromEntries(lignes.map(({ écran, ...l }) => [écran, l])));
    console.log(`en tout ${(octets / 1048576).toFixed(2)} Mo reçus en ${fichiers} fichiers · ${Math.round((Date.now() - t0) / 1000)} s de mesure`);
    console.log(`Attention : WebGL est dessiné ici par « ${depart.puce} ». Avec SwiftShader ou llvmpipe, c’est le processeur qui fait le travail de la puce : la mesure du GPU ne vaut rien,`);
    console.log('« images/s » et le palier d’Allure ne disent pas ce que fera un Pi 4. Comparer les écrans entre eux et d’une version à l’autre ; vérifier le rythme sur le Pi (?allure=1).');
    if (erreurs.length) console.log('erreurs de la page :\n  ' + [...new Set(erreurs)].join('\n  '));
  } finally { await navigateur.close(); }
})().catch(e => { console.error(e.message); process.exitCode = 1; });
