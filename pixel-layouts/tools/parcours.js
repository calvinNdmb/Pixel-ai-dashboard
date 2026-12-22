/* node tools/parcours.js <layout with the 3D Pixel> [out folder]: a finger goes through the layout, in the three screens at once. A sheet of moments per screen, and the errors. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
const id = process.argv[2] || 'cartes-3d', out = process.argv[3] || path.join(require('os').tmpdir(), 'pixel-layouts', id), root = path.join(__dirname, '..');
const F = { pi: [800, 480], couche: [891, 411], debout: [411, 891] }, MIME = { '.html': 'text/html', '.js': 'text/javascript' };
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split(/[?#]/)[0])); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }); await new Promise(k => srv.listen(0, k));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await Promise.all(Object.entries(F).map(async ([f, [w, h]]) => {
    const p = await b.newPage({ viewport: { width: w, height: h } }), vues = [];
    p.on('pageerror', e => console.log(`${f}: ERREUR JS ${e.message}`));
    const vue = async (n, ms = 0) => { await p.waitForTimeout(ms); vues.push([n, (await p.screenshot()).toString('base64')]); };
    const tap = async s => { const q = await p.locator(s).first().boundingBox(); if (!q) return console.log(`${f}: introuvable ${s}`); await p.mouse.click(q.x + q.width / 2, q.y + q.height / 2); };
    const glisser = async (dx, x = w / 2, y = h * .45) => { await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= 6; i++) await p.mouse.move(x + dx * i / 6, y, { steps: 1 }); await p.mouse.up(); };
    const ici = () => p.evaluate(() => [...document.querySelectorAll('.ecran.on')].map(e => e.id).join('+'));
    const attendu = async e => { const v = await ici(); if (v !== e) console.log(`${f}: écran « ${v} » au lieu de « ${e} »`); };
    await require('./theme.js').prendre(p);
    await p.goto(`http://127.0.0.1:${srv.address().port}/layouts/${id}.html`); await p.waitForFunction(() => window.Kit && Kit.pixel, null, { timeout: 15000 });
    await vue('bonjour', 1100); await tap('.visage'); await vue('touché', 1300); await tap('.bus'); await vue('bus', 700);
    await tap('.paquet'); await vue('vers le menu', 200); await vue('menu', 1300);
    await glisser(-(f === 'debout' ? 240 : 200)); await vue('carte suivante', 1500);
    await glisser(f === 'debout' ? 240 : 200); await vue('École', 1300); await tap('.carte.tenue'); await vue('la carte s’ouvre', 260); await p.waitForTimeout(900); await attendu('ecole');
    await tap('.cocher'); await vue('devoir fini', 900); await p.waitForTimeout(1700); await tap('.devoir:not(.fait) .cocher'); await vue('tout est fini', 1300);
    await tap('#ecole .retour'); await vue('retour', 1700); await attendu('table'); await glisser(-(f === 'debout' ? 240 : 200)); await p.waitForTimeout(700); await tap('.carte.tenue'); await p.waitForTimeout(1000); await attendu('exo');
    await tap('.rep:nth-of-type(3)'); await vue('presque', 700); await tap('.rep:nth-of-type(1)'); await vue('juste', 700); await p.waitForTimeout(1700);
    for (const n of [3, 2]) { await tap(`.rep:nth-of-type(${n})`); await p.waitForTimeout(n === 3 ? 2300 : 2700); } await vue('série finie');
    await p.evaluate(() => postMessage({ type: 'aller', ecran: 'pixel' }, '*')); await p.waitForTimeout(900);
    await tap('.plat'); await vue('ouvre la bouche', 480); await vue('mâche', 550); await p.waitForTimeout(900); await tap('.plat'); await p.waitForTimeout(1400); await tap('.plat'); await vue('merci', 3300);
    await tap('[data-vue=skins]'); await vue('skins', 900); await tap('[data-skin=corail]'); await vue('la couleur monte', 620); await vue('corail, essayé', 1900); await tap('#pixel .achat'); await vue('acheté', 600); await p.waitForTimeout(1500); await tap('[data-skin=ocean]'); await vue('océan, essayé', 1600); await tap('#pixel .retour'); await vue('menu, corail', 1900);
    await tap('#table .retour'); await vue('accueil, corail', 1700); await p.evaluate(() => postMessage({ type: 'aller', ecran: 'alerte' }, '*')); await vue('alerte', 1600); await tap('.choix.go'); await vue('j’y vais', 1500); await attendu('table');
    const st = await p.evaluate(() => Kit.pixel.stats); console.log(`${f}: ${st.images} images/s ici (calcul sans puce graphique), ${st.ms.toFixed(1)} ms de calcul par image`);
    const cols = f === 'debout' ? 9 : 4, z = f === 'debout' ? .5 : .55, s = await b.newPage({ viewport: { width: Math.ceil(cols * (w * z + 8) + 8), height: 300 } });
    await s.setContent(`<body style="margin:8px;background:#777;display:grid;grid-template-columns:repeat(${cols},${w * z}px);gap:8px;font:700 14px sans-serif;color:#fff">${vues.map(([n, d]) => `<div>${n}<br><img width="${w * z}" src="data:image/png;base64,${d}"></div>`).join('')}`);
    await s.waitForTimeout(250); await s.screenshot({ path: `${out}/parcours-${f}.png`, fullPage: true });
  }));
  await b.close(); srv.close(); console.log(`Planches : ${out}/parcours-{pi,couche,debout}.png`);
})().catch(e => { console.error(e.message); process.exit(1); });
