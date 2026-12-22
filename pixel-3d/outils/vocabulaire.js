/* vocabulaire.js: draws the sheets of words of the README (images/corps.jpg, visages.jpg, mains.jpg, effets.jpg) again, after a word has been added to
   poses.js or an effect to effets.js.
     node outils/vocabulaire.js [corps] [visages] [mains] [effets] */
const path = require('path'), { open, ROOT } = require('./scene.js'), W = 150, H = 170, COLS = 8;
const SHEETS = {
  corps: { view: [1.16, -1.4, 25], words: (P3) => Object.keys(P3.TENUES).map((n) => [n, [n]]) },
  visages: { view: [-0.2, 0.4, 14.5], words: (P3) => [...Object.keys(P3.YEUX).map((n) => ['yeux:' + n, ['yeux:' + n]]), ...Object.keys(P3.BOUCHES).map((n) => ['bouche:' + n, ['bouche:' + n]]), ...Object.keys(P3.VISAGES).map((n) => ['visage:' + n, ['visage:' + n]])] },
  mains: { view: [1.16, 1.5, 23], words: (P3) => [...Object.keys(P3.PLACES).map((n) => [n, ['mains:' + n + '+ouverte']]), ...Object.keys(P3.DOIGTS).map((n) => ['leve+' + n, ['mains:leve+' + n]])] },
  effets: { view: [1.16, -1.4, 25], words: (P3) => { const at = { eclats: 0.35, confettis: 0.45, poussiere: 0.2, signe: 0.6, poids: 0.8, poc: 0.45, contour: 0.15, anneau: 0.5, etincelles: 0.2, chute: 0.3, dit: 0.5, bordures: 0.2, medaille: 0.8, crache: 0.25, aspire: 0.2, derape: 0.4, jet: 0.3 }, more = { mot: ':BRAVO', aspire: ':bouche:0.4:12', jet: ':0.5:8:0' }; return Object.keys(P3.FX).filter((n) => n !== 'lache').map((n) => [n, ['fx:' + n + (more[n] || '')], at[n] || 0.95]); } },
};
const draw = async (name) => {
  const { view, words } = SHEETS[name], k = await open({ width: W, height: H }), { page } = k, shots = [];
  await page.evaluate(([x, y, half]) => { const p = window.pixel, r = p.renderer, draw = r.render.bind(r); p.busy = () => true; r.render = (...a) => { if (!window.__draw) return; const c = p.camera; c.zoom = 25.08 / half * (p.frameBox.y1 - p.frameBox.y0) / 50.16; c.position.x = x; c.position.y = y; c.updateProjectionMatrix(); draw(...a); }; }, view); await k.tick(1);
  for (const [label, things, wait = 1.2] of await page.evaluate(`(${words})(window.P3)`)) {
    await page.evaluate((t) => { const p = window.pixel, c = window.P3.readAnimation('mot', { temps: [[0, ...t], [99, null]] }); p.stop(); p.act(c.list[0]); }, things); await k.tick(wait, 1 / 45);
    await page.evaluate(() => { window.__draw = true; window.__tick(1 / 60); window.__draw = false; }); shots.push([label, (await page.screenshot()).toString('base64')]);
    await page.evaluate(() => { const p = window.pixel, P3 = window.P3; p.stop(); for (const b of p.cubes.loose) b.on = false; p.act({ clear: true, set: {}, once: {}, fx: [] }); for (const n in p.s) { const q = p.s[n]; q.x = q.t = n === 'yaw' ? P3.YAW : n === 'pitch' ? P3.PITCH : p.rest[n]; q.v = 0; } });
  }
  const sheet = await k.browser.newPage({ viewport: { width: COLS * W, height: 100 } });
  await sheet.setContent(`<style>body{margin:0;display:grid;grid-template-columns:repeat(${COLS},${W}px);font:13px sans-serif;background:#ddc8c4}div{position:relative}img{width:100%;display:block}b{position:absolute;left:3px;top:3px;background:#0b2116;color:#46ff82;padding:1px 5px;font-weight:400}</style>` + shots.map(([label, b]) => `<div><img src="data:image/png;base64,${b}"><b>${label}</b></div>`).join(''));
  await sheet.screenshot({ path: path.join(ROOT, 'images', name + '.jpg'), type: 'jpeg', quality: 86, fullPage: true }); await k.browser.close(); console.log(`images/${name}.jpg : ${shots.length} mots${k.errors.length ? ', ERREURS : ' + k.errors.join(' | ') : ''}`);
};
Promise.all((process.argv.length > 2 ? process.argv.slice(2) : Object.keys(SHEETS)).map(draw)).catch((e) => { console.error(e.message); process.exit(1); });
