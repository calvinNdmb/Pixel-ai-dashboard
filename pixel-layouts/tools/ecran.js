/* node tools/ecran.js <screen of cartes-3d> <step> <step>...: plays the steps with a finger, in the three formats at once. A sheet of pictures per format, the faults, the errors.
     vue:<name>[:ms]             waits (300 ms), then takes a picture and measures the faults
     rafale:<name>:<n>:<ms>      n pictures, one every ms (about: this computer is slow), to see something move
     tap:<css>                   touches the middle of the first element that is visible
     glisse:<css>:<dx>:<dy>      puts the finger on it, slides, lets go ; tient:<css>:<dx>:<dy> slides and stays ; lache lets go
     attends:<ms>    js:<code>   waits ; runs code in the page (its value is printed)
     format:<pi|couche|debout>   at the start, as many as wanted: only those formats
   Example: node tools/ecran.js meteo vue:debut:1500 "tap:.moment:nth-child(3)" vue:pluie:900
   The screen "accueil" or "menu" works too. THEME=retro in front: with this theme (tools/theme.js). At most two runs at a time on this computer: the others wait for their turn. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), mesure = require('./mesure.js'), { prendre } = require('./theme.js');
const [id, ...pas] = process.argv.slice(2), root = path.join(__dirname, '..'), tmp = path.join(os.tmpdir(), 'pixel-layouts'), out = path.join(tmp, 'ecran-' + (process.env.NOM || id));
const F = { pi: [800, 480], couche: [891, 411], debout: [411, 891] }, MIME = { '.html': 'text/html', '.js': 'text/javascript' }, voulus = pas.filter(s => s.startsWith('format:')).map(s => s.slice(7));
const { tour } = require('./tour.js');
(async () => {
  fs.mkdirSync(out, { recursive: true }); const rendre = await tour();
  try {
    const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split(/[?#]/)[0])); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
    const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), defauts = [];
    await Promise.all(Object.entries(F).filter(([f]) => !voulus.length || voulus.includes(f)).map(async ([f, [w, h]]) => {
      const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: process.env.CALME ? 'reduce' : null }), vues = [];
      p.on('pageerror', e => defauts.push(`${f}: ERREUR JS ${e.message} ${(e.stack || '').split('\n')[1] || ''}`)); p.on('console', m => m.type() === 'error' && !/favicon/.test(m.text()) && defauts.push(`${f}: console ${m.text().slice(0, 300)}`));
      await prendre(p);
      const photo = async n => vues.push([n, (await p.screenshot()).toString('base64')]);
      const ou = async s => { const l = p.locator(s), n = await l.count(); for (let i = 0; i < n; i++) { const q = await l.nth(i).boundingBox(); if (q && q.width && await l.nth(i).isVisible()) return [q.x + q.width / 2, q.y + q.height / 2]; } defauts.push(`${f}: introuvable ou caché « ${s} »`); return null; };
      const glisser = async (s, dx, dy, lacher) => { const c = await ou(s); if (!c) return; await p.mouse.move(...c); await p.mouse.down(); for (let i = 1; i <= 8; i++) await p.mouse.move(c[0] + dx * i / 8, c[1] + dy * i / 8); if (lacher) await p.mouse.up(); };
      await p.goto(`http://127.0.0.1:${srv.address().port}/layouts/cartes-3d.html#${id}`); await p.waitForFunction(() => window.Kit && Kit.pixel, null, { timeout: 20000 });
      for (const s of pas) {
        const [mot, ...r] = s.split(':'), reste = r.join(':');
        if (mot === 'vue') { await p.waitForTimeout(+r[1] || 300); await photo(r[0]); (await p.evaluate(mesure, [f])).forEach(x => defauts.push(`${f}/${r[0]}: ${x}`)); }
        else if (mot === 'rafale') for (let i = 0; i < +r[1]; i++) { await photo(`${r[0]} ${i + 1}`); await p.waitForTimeout(Math.max(10, +r[2] - 90)); }
        else if (mot === 'tap') { const c = await ou(reste); if (c) await p.mouse.click(...c); }
        else if (mot === 'glisse' || mot === 'tient') { const dy = r.pop(), dx = r.pop(); await glisser(r.join(':'), +dx, +dy, mot === 'glisse'); }
        else if (mot === 'lache') await p.mouse.up();
        else if (mot === 'attends') await p.waitForTimeout(+reste);
        else if (mot === 'js') { const v = await p.evaluate(reste); if (v !== undefined) console.log(`${f}:`, JSON.stringify(v)); }
        else if (mot !== 'format') throw new Error('Pas inconnu : ' + s);
      }
      if (vues.length) {
        const cols = Math.min(vues.length, f === 'debout' ? 6 : 3), z = f === 'debout' ? .7 : .72, s = await b.newPage({ viewport: { width: Math.ceil(cols * (w * z + 10) + 10), height: 300 } });
        await s.setContent(`<body style="margin:10px;background:#777;display:grid;grid-template-columns:repeat(${cols},${w * z}px);gap:10px;font:700 14px sans-serif;color:#fff">${vues.map(([n, d]) => `<div>${n}<br><img width="${w * z}" src="data:image/png;base64,${d}"></div>`).join('')}</body>`);
        await s.waitForTimeout(250); await s.screenshot({ path: `${out}/${f}.png`, fullPage: true });
      }
    }));
    await b.close(); srv.close();
    console.log(defauts.length ? [...new Set(defauts)].join('\n') : 'Aucun défaut mesuré.'); console.log(`Planches : ${out}/{pi,couche,debout}.png`);
  } finally { rendre(); }
})().catch(e => { console.error(e.message); process.exit(1); });
