/* node tools/anim.js <animation> [<animation>...]: 12 pictures of each animation, with a clock moved by hand, on one sheet: /tmp/pixel-layouts/anim-<first name>.png
     --temps 0.2,0.5,1.4   those moments instead    --fond "#6CC6FF"   the colour behind him    --humeur <name>   the mood he is in (alone, without an animation: --humeur dodo repos)
   All the animations are there: those of the engine, of kit/pixel3d.js (k-...) and of the screens (T.animations). It says the errors. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), { tour } = require('./tour.js');
const o = {}, noms = []; for (let a = process.argv.slice(2), i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[++i]; else noms.push(a[i]);
const root = path.join(__dirname, '..'), out = path.join(os.tmpdir(), 'pixel-layouts', `anim-${noms[0]}.png`), MIME = { '.html': 'text/html', '.js': 'text/javascript' };
(async () => {
  const rendre = await tour();
  try {
    const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split(/[?#]/)[0])); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
    const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 800, height: 480 } });
    p.on('pageerror', e => console.log('ERREUR', e.message)); p.on('console', m => m.type() === 'error' && !/favicon/.test(m.text()) && console.log('ERREUR', m.text().slice(0, 400)));
    await p.goto(`http://127.0.0.1:${srv.address().port}/layouts/cartes-3d.html#pixel`); await p.waitForFunction(() => window.Kit && Kit.pixel, null, { timeout: 20000 });
    const rangs = await p.evaluate(async ({ noms, temps, humeur }) => {
      const px = Kit.pixel, vrai = Object.getPrototypeOf(px).frame.bind(px), rend = px.renderer.render.bind(px.renderer); let garde = false, h = 1000; px.frame = () => {}; px.renderer.render = (...a) => { if (garde) rend(...a); };
      const avance = s => { for (let n = Math.round(s * 60); n > 0; n--) { h += 1000 / 60; px.last = h - 1000 / 60; vrai(h); } };
      const photo = () => { garde = true; avance(1 / 60); garde = false; const c = document.createElement('canvas'); c.width = 240; c.height = 300; c.getContext('2d').drawImage(px.canvas, 0, 0, 240, 300); return c.toDataURL('image/png'); };
      const r = [];
      for (const n of noms) {
        px.stop(); if (humeur) { if (!px.moods[humeur]) throw new Error('Humeur inconnue : ' + humeur + '. Il y a : ' + Object.keys(px.moods).join(', ')); px.name = humeur; } avance(2.5);
        const d = n === 'repos' ? 6 : px.play(n); if (!d) { r.push({ n, d: 0, v: [] }); continue; }
        const T = temps || Array.from({ length: 12 }, (_, i) => +((i + .5) * (d + .4) / 12).toFixed(2)), v = []; let t = 0; for (const x of T) { avance(Math.max(0, x - t - 1 / 60)); t = x; v.push([x, photo()]); }
        r.push({ n, d, v });
      }
      return r;
    }, { noms, temps: o.temps ? o.temps.split(',').map(Number) : null, humeur: o.humeur || null });
    for (const r of rangs) console.log(r.d ? `${r.n} : ${r.d} s` : `${r.n} : INCONNUE`);
    const cols = Math.max(1, ...rangs.map(r => r.v.length)), s = await b.newPage({ viewport: { width: Math.min(cols, 12) * 160 + 8, height: 200 } });
    await s.setContent(`<body style="margin:4px;font:700 12px sans-serif;color:#22092D;background:${o.fond || '#FF8FC7'}">${rangs.map(r => `<div>${r.n}</div><div style="display:grid;grid-template-columns:repeat(${Math.min(cols, 12)},160px)">${r.v.map(([t, d]) => `<div style="position:relative"><span style="position:absolute;left:4px">${t}</span><img width="160" src="${d}"></div>`).join('')}</div>`).join('')}</body>`);
    await s.waitForTimeout(200); await s.screenshot({ path: out, fullPage: true }); await b.close(); srv.close(); console.log('Planche : ' + out);
  } finally { rendre(); }
})().catch(e => { console.error(e.message); process.exit(1); });
