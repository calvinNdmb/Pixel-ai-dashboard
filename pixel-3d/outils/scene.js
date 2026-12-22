/* scene.js: opens Pixel in a browser that nobody sees, with a clock that is moved by hand: the same animation gives the same pictures every time.
   Used by planche.js and verifie.js. It needs Node and Playwright (npm install playwright). */
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.ttf': 'font/ttf', '.png': 'image/png' };

/** The stage: his files, in the order of index.html, without the buttons. extra: other scripts, read just after animations.js (to try an animation before it goes there). */
function stage(extra) {
  const files = [...fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]).filter((f) => f !== 'page.js');
  const tags = files.flatMap((f) => [f, ...(f === 'animations.js' ? extra.map((_, i) => `extra-${i}.js`) : [])]).map((f) => `<script src="${f}"></script>`).join('');
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><style>html,body{height:100%;margin:0;overflow:hidden;background:radial-gradient(115% 90% at 50% 40%,#e6d5d0 0%,#ddc8c4 46%,#bfafa8 100%)}body.appli{background:#08160d}#ecran{position:absolute;display:none;image-rendering:pixelated}#scene{position:absolute;inset:0;width:100%;height:100%}</style></head><body><canvas id="ecran"></canvas><canvas id="scene"></canvas>${tags}<script>window.pixel = new P3.Pixel(document.getElementById('scene'), { ecran: document.getElementById('ecran'), veille: 0, eco: false }); window.pixel.tempo = 1;</script></body></html>`;
}

/** o: width, height, calm (reduced motion), extra (scripts), page (a file of the folder, instead of the stage), query, dpr, touch.
    Returns { browser, page, errors, tick(seconds), picture() }: tick lets time go by. */
async function open(o = {}) {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), extra = o.extra || [], errors = [];
  const context = await browser.newContext({ viewport: { width: o.width || 300, height: o.height || 380 }, deviceScaleFactor: o.dpr || 1, reducedMotion: o.calm ? 'reduce' : 'no-preference', hasTouch: !!o.touch }), page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && !/deprecated|ReadPixels|GPU stall/.test(m.text()))) errors.push(m.text()); });
  await page.route('**/*', (r) => {
    const name = decodeURIComponent(new URL(r.request().url()).pathname.slice(1)), n = /^extra-(\d+)\.js$/.exec(name);
    if (!name && !o.page) return r.fulfill({ body: stage(extra), contentType: TYPES['.html'] });
    const file = n ? path.resolve(extra[+n[1]]) : path.join(ROOT, name || o.page); if (!fs.existsSync(file)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ body: fs.readFileSync(file), contentType: TYPES[path.extname(file)] || 'application/octet-stream' });
  });
  await page.addInitScript(() => {                                    // the clock, and a luck that is always the same
    let now = 1000, frames = [], timers = [], id = 0, seed = 7;
    Math.random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    performance.now = () => now; window.requestAnimationFrame = (f) => { frames.push([++id, f]); return id; }; window.cancelAnimationFrame = (i) => { frames = frames.filter((e) => e[0] !== i); };
    const every = (f, d, a, again) => { timers.push({ at: now + d, d, f, a, again, id: ++id }); return id; }; window.setTimeout = (f, d = 0, ...a) => every(f, d, a, false); window.setInterval = (f, d = 0, ...a) => every(f, d, a, true); window.clearTimeout = window.clearInterval = (i) => { timers = timers.filter((t) => t.id !== i); };
    window.__tick = (seconds, dt = 1 / 60) => { for (let n = Math.round(seconds / dt); n > 0; n--) { now += dt * 1000; for (const t of timers.filter((q) => q.at <= now)) { if (t.again) t.at = now + t.d; else timers = timers.filter((q) => q !== t); t.f(...t.a); } const list = frames; frames = []; for (const [, f] of list) f(now); } };
  });
  await page.goto('http://pixel.test/' + (o.query || '')); await page.evaluate(() => document.fonts.ready.then(() => 1));
  if (!(await page.evaluate(() => !!window.pixel))) { await browser.close(); throw new Error('Pixel n’a pas démarré.\n' + errors.join('\n')); }
  // one more picture, as a PNG in base64. It is read from his two canvases while it is being drawn: a screenshot of the page may still show the one before
  const picture = () => page.evaluate((dpr) => {
    window.__draw = true; window.__tick(1 / 60); window.__draw = false; const out = document.createElement('canvas'), c = out.getContext('2d'), W = innerWidth, H = innerHeight; out.width = W * dpr; out.height = H * dpr; c.scale(dpr, dpr);
    if (document.body.classList.contains('appli')) c.fillStyle = '#08160d'; else { const k = W * 1.15, g = c.createRadialGradient(0, 0, 0, 0, 0, k); g.addColorStop(0, '#e6d5d0'); g.addColorStop(0.46, '#ddc8c4'); g.addColorStop(1, '#bfafa8'); c.fillStyle = g; c.setTransform(dpr, 0, 0, dpr * H * 0.9 / k, W / 2 * dpr, H * 0.4 * dpr); }
    c.fillRect(-9999, -9999, 99999, 99999); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingEnabled = false;
    for (const cv of document.querySelectorAll('canvas')) { const s = getComputedStyle(cv), r = cv.getBoundingClientRect(); if (s.display === 'none' || s.opacity === '0' || !cv.width) continue; c.filter = s.filter; c.drawImage(cv, r.left, r.top, r.width, r.height); }
    return out.toDataURL('image/png').split(',')[1];
  }, o.dpr || 1);
  return { browser, page, errors, picture, tick: (seconds, dt) => page.evaluate(([a, b]) => window.__tick(a, b), [seconds, dt || 1 / 60]) };
}

/** In the page, 2.5 seconds after the end of an animation: what has not come back to rest? */
const LEFT = () => {
  const p = window.pixel, P3 = window.P3, m = p.moods[p.name].pose, off = []; if (p.clip) off.push('l’animation dure encore');
  for (const n in p.s) { const v = p.s[n].x; if (!Number.isFinite(v)) { off.push(n + ' n’est plus un nombre'); continue; } if (/look|open|cheek|flow|^oeil|^bouche/.test(n)) continue; const to = n === 'yaw' ? P3.YAW + p.rest.yaw : n === 'pitch' ? P3.PITCH : m[n] ?? p.rest[n]; if (Math.abs(v - to) > (/yaw|pitch|roll|lean|bow|twist|tip|nod|sway|swish|curl|flare/.test(n) ? 0.12 : 0.06 + 0.02 * Math.abs(to))) off.push(`${n} = ${v.toFixed(2)}`); }
  for (const n of ['oeilg.on', 'oeild.on', 'bouche.on']) if (Math.abs(p.s[n].x) > 0.02) off.push(n);
  for (const h of p.hands) { if (h.springs.some((q) => !Number.isFinite(q.q ? q.q[0] : q.x))) off.push(`main ${h.key} n’est plus un nombre`); if (Math.abs(h.round.x) > 0.02) off.push(`main ${h.key} encore en gant`); const own = m[h.key + '.rel'], x = own ? h.x.t : p.world ? h.home[0] : h.still.x, y = own ? h.y.t : p.world ? h.home[1] : h.still.y; if (Math.abs(h.x.x - x) > 1.2 || Math.abs(h.y.x - y) > 1.6) off.push(`main ${h.key} pas rentrée`); }
  if (!p.body.group.visible) off.push('corps invisible'); return off;
};
module.exports = { open, LEFT, ROOT };
