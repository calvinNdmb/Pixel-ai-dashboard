/* node tools/shots.js <layout> [out folder] [screens, a,b,c]: the 6 screens (or those) in the 3 formats, three contact sheets, and the faults it can measure. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
const id = process.argv[2], out = process.argv[3] || path.join(require('os').tmpdir(), 'pixel-layouts', id), root = path.join(__dirname, '..'), mesure = require('./mesure.js'), { prendre } = require('./theme.js');
const F = { pi: [800, 480], couche: [891, 411], debout: [411, 891] }, E = (process.argv[4] || 'accueil,menu,ecole,exo,pixel,alerte').split(','), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split(/[?#]/)[0])); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
  const base = `http://127.0.0.1:${srv.address().port}/layouts/${id}.html`, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), faults = [];
  await Promise.all(Object.entries(F).map(async ([f, [w, h]]) => {      // the three screens at once
    const p = await b.newPage({ viewport: { width: w, height: h } });
    p.on('pageerror', e => faults.push(`${f}: ERREUR JS ${e.message}`)); p.on('console', m => m.type() === 'error' && !/favicon/.test(m.text()) && faults.push(`${f}: console ${m.text().slice(0, 160)}`));
    await prendre(p); await p.goto(base, { waitUntil: 'load' }); await p.waitForTimeout(700);
    for (const e of E) {
      await p.evaluate(e => postMessage({ type: 'aller', ecran: e }, '*'), e); await p.waitForTimeout(1900);
      await p.screenshot({ path: `${out}/${f}-${e}.png` });
      const l = await p.evaluate(mesure, [f]);
      l.forEach(x => faults.push(`${f}/${e}: ${x}`));
    }
    await p.close();
    const cols = f === 'debout' ? 6 : 2, z = f === 'debout' ? .72 : .95, s = await b.newPage({ viewport: { width: Math.ceil(cols * (w * z + 12) + 12), height: 400 } });
    await s.setContent(`<body style="margin:12px;background:#777;display:grid;grid-template-columns:repeat(${cols},${w * z}px);gap:12px;font:700 16px sans-serif;color:#fff">${E.map(e => `<div>${e}<br><img width="${w * z}" src="data:image/png;base64,${fs.readFileSync(`${out}/${f}-${e}.png`, 'base64')}"></div>`).join('')}</body>`);
    await s.waitForTimeout(200); await s.screenshot({ path: `${out}/planche-${f}.png`, fullPage: true }); await s.close();
  }));
  await b.close(); srv.close();
  console.log(faults.length ? faults.join('\n') : 'Aucun défaut mesuré.'); console.log(`Planches : ${out}/planche-pi.png, planche-couche.png, planche-debout.png`);
})();
