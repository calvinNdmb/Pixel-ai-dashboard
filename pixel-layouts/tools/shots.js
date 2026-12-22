/* node tools/shots.js <layout> [out folder]: the 6 screens in the 3 formats, three contact sheets, and the faults it can measure. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
const id = process.argv[2], out = process.argv[3] || path.join(require('os').tmpdir(), 'pixel-layouts', id), root = path.join(__dirname, '..');
const F = { pi: [800, 480], couche: [891, 411], debout: [411, 891] }, E = ['accueil', 'menu', 'ecole', 'exo', 'pixel', 'alerte'], MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split(/[?#]/)[0])); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
  const base = `http://127.0.0.1:${srv.address().port}/layouts/${id}.html`, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), faults = [];
  await Promise.all(Object.entries(F).map(async ([f, [w, h]]) => {      // the three screens at once
    const p = await b.newPage({ viewport: { width: w, height: h } });
    p.on('pageerror', e => faults.push(`${f}: ERREUR JS ${e.message}`)); p.on('console', m => m.type() === 'error' && !/favicon/.test(m.text()) && faults.push(`${f}: console ${m.text().slice(0, 160)}`));
    await p.goto(base, { waitUntil: 'load' }); await p.waitForTimeout(700);
    for (const e of E) {
      await p.evaluate(e => postMessage({ type: 'aller', ecran: e }, '*'), e); await p.waitForTimeout(1900);
      await p.screenshot({ path: `${out}/${f}-${e}.png` });
      const l = await p.evaluate(([f]) => {
        const min = f === 'pi' ? 17 : 14, W = innerWidth, H = innerHeight, r = [], T = [];
        const vu = el => { for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const s = getComputedStyle(n); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity < .15) return false; } return true; };
        if (document.scrollingElement.scrollWidth > W + 1) r.push('la page déborde en largeur');
        if (!document.body.innerText.trim()) r.push('ÉCRAN VIDE');
        const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
        while ((n = tw.nextNode())) {
          const t = n.textContent.trim(), el = n.parentElement; if (!t || /^(SCRIPT|STYLE)$/.test(el.tagName) || !vu(el)) continue;
          const g = document.createRange(); g.selectNodeContents(n); const q = g.getBoundingClientRect(); if (q.width < 2 || q.right < 1 || q.bottom < 1 || q.left > W - 1 || q.top > H - 1) continue;
          const m = document.elementFromPoint(Math.min(W - 1, Math.max(0, q.left + q.width / 2)), Math.min(H - 1, Math.max(0, q.top + q.height / 2)));
          const dessus = m && (el.contains(m) || m.contains(el)); if (!dessus && getComputedStyle(el).pointerEvents !== 'none') continue;
          const s = parseFloat(getComputedStyle(el).fontSize), k = t.slice(0, 30);
          if (s < min) r.push(`texte trop petit ${s}px « ${k} »`);
          if (q.left < -1 || q.right > W + 1 || q.top < -1 || q.bottom > H + 1) r.push(`texte coupé par le bord « ${k} »`);
          for (let c = el; c && c !== document.body; c = c.parentElement) { const cs = getComputedStyle(c); if (/hidden|clip/.test(cs.overflowX + cs.overflowY)) { const z = c.getBoundingClientRect(); if (q.right > z.right + 2 || q.bottom > z.bottom + 3 || q.left < z.left - 2 || q.top < z.top - 3) { r.push(`texte rogné par sa boîte « ${k} »`); break; } } }
          T.push([k, q, el]);
        }
        for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const [a, p, x] = T[i], [b, q, y] = T[j]; if (x === y || x.contains(y) || y.contains(x)) continue; const ox = Math.min(p.right, q.right) - Math.max(p.left, q.left), oy = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (ox > 4 && oy > Math.min(p.height, q.height) * .35) r.push(`textes l’un sur l’autre « ${a} » / « ${b} »`); }
        document.querySelectorAll('button,a[href],[role=button]').forEach(x => { if (!vu(x)) return; const q = x.getBoundingClientRect(); if (q.width && q.right > 0 && q.left < W && q.bottom > 0 && q.top < H && (q.width < 43 || q.height < 43)) r.push(`touche trop petite ${q.width | 0}x${q.height | 0} « ${(x.textContent.trim() || x.ariaLabel || '').slice(0, 20)} »`); });
        return [...new Set(r)];
      }, [f]);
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
