/* node tools/visages.js: the rule of the engine (kit/pixel-3d, README of its session) on our own animations: a face lasts at least 0.6 second,
   one big face at most (enormes, jaillis, cri, gouffre), a tremble stays under 6 times a second. Says those that break it. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http'), root = path.join(__dirname, '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split(/[?#]/)[0])); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 800, height: 480 } }); let erreurs = 0;
  p.on('pageerror', e => { erreurs++; console.log('ERREUR', e.message); }); p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) { erreurs++; console.log('ERREUR', m.text().slice(0, 300)); } });
  await p.goto(`http://127.0.0.1:${srv.address().port}/layouts/cartes-3d.html`); await p.waitForFunction(() => window.Kit && Kit.pixel, null, { timeout: 20000 });
  const l = await p.evaluate(() => Object.entries(P3.ANIMATIONS).filter(([n]) => /^(k|jeux|cache|chi|etoiles|simon|parler|lumieres|minuteur|meteo|reglages|nuit|reveil|boutique)/.test(n) && n.includes('-')).map(([n, a]) => {
    const VIS = /^(yeux|oeilg|oeild|bouche|visage):/, GRAND = /:(enormes|jaillis|cri|gouffre|choc)$/, t = [], g = new Set(), vite = [];
    const vu = (v, k) => { if (Array.isArray(v) && v.length > 2 && v.every(x => typeof x === 'number') && k !== 'at' && k !== 'la' && k !== 'de' && k !== 'vers' && k !== 'palm' && v[2] > 6) vite.push(`${k} ${v[2]}/s`); else if (v && typeof v === 'object' && !Array.isArray(v)) for (const c in v) vu(v[c], c); };
    for (const [q, ...m] of a.temps) { const f = m.filter(x => typeof x === 'string' && VIS.test(x)); if (f.length || m.some(x => x && (x.yeux || x.bouche || x.oeilg || x.oeild))) t.push(q); f.filter(x => GRAND.test(x)).forEach(x => g.add(q)); m.forEach(x => vu(x)); }
    const court = [...t.slice(1), a.temps.at(-1)[0]].map((q, i) => [+t[i]?.toFixed(2), +(q - t[i]).toFixed(2)]).filter(x => x[1] < .6); return { n, d: a.temps.at(-1)[0], court, grands: g.size, vite };
  }));
  const mal = l.filter(a => a.court.length || a.grands > 1 || a.vite.length); mal.forEach(a => console.log(`${a.n} (${a.d} s) :`, [a.court.length && 'visages courts ' + a.court.map(([q, d]) => `à ${q} (${d} s)`).join(', '), a.grands > 1 && a.grands + ' grands visages', a.vite.join(', ')].filter(Boolean).join(' ; ')));
  console.log(`${l.length} animations à nous, ${mal.length} à calmer, ${erreurs} erreur(s)`); await b.close(); srv.close();
})();
