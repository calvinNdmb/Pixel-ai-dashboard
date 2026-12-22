/* planche.js: an animation, picture by picture, on one sheet. It is the way to see what has just been written in the folder "animations".
     node outils/planche.js fierte                                   12 pictures, in planche-fierte.png
     node outils/planche.js fierte sortie.png --temps 0.4,1.2,2      these moments only
     node outils/planche.js --pose '["visage:joie","mains:leve+ouverte",{"bow":0.2}]'      a pose that is held, to try words and numbers
   Options: --ecran (in the old screen, in 2D)  --ressort mou|vif  --decor appli  --humeur dodo  --calme (reduced motion)  --ombre (his silhouette only: is the pose clear?)
            --taille 300x380  --colonnes 6  --vue x,y,h (a close view: its middle, and half its height, in his units)  --avec essai.js (another file with animations)
   It also says what went wrong: an error, or anything that has not come back to rest 2.5 seconds after the end. */
const { open, LEFT } = require('./scene.js');
const args = process.argv.slice(2), o = {}, free = []; const ALONE = ['ecran', 'calme', 'ombre'];
for (let i = 0; i < args.length; i++) { if (!args[i].startsWith('--')) free.push(args[i]); else { const k = args[i].slice(2); o[k] = ALONE.includes(k) ? true : args[++i]; if (k === 'avec') (o.files = o.files || []).push(o[k]); } }
(async () => {
  const name = o.pose ? 'pose' : free[0], out = free[o.pose ? 0 : 1] || `planche-${name}.png`, [w, h] = (o.taille || '300x380').split('x').map(Number); if (!name) { console.log('Quelle animation ? Par exemple : node outils/planche.js fierte'); process.exit(1); }
  const k = await open({ width: w, height: h, calm: o.calme, extra: o.files }), { page } = k;
  await page.evaluate((o) => {
    const p = window.pixel, r = p.renderer, draw = r.render.bind(r), [x, y, half] = (o.vue || '').split(',').map(Number); p.busy = () => true; p.pastime = () => { p.boredAt = 1e9; };
    r.render = (...a) => { if (!window.__draw) return; if (half) { const c = p.camera; c.zoom = 25.08 / half; c.position.x = x; c.position.y = y; c.updateProjectionMatrix(); } draw(...a); };      // only the pictures that are kept are drawn
    if (o.ombre) for (const c of document.querySelectorAll('canvas')) c.style.filter = 'brightness(0)'; if (o.decor) { p.decor(o.decor); document.body.classList.toggle('appli', o.decor === 'appli'); } if (o.ressort) p.feel(o.ressort); if (o.humeur) p.mood(o.humeur); if (o.ecran) { p.cut(1); p.only2d = true; }
  }, o);
  await k.tick(1.5);
  const length = await page.evaluate(([name, pose]) => { const p = window.pixel; if (pose) { const c = window.P3.readAnimation('pose', { temps: [[0, ...JSON.parse(pose)], [99, null]] }); p.stop(); p.act(c.list[0]); return 1; } return name === 'repos' ? 3 : p.play(name); }, [name, o.pose || '']);
  const times = o.temps ? o.temps.split(',').map(Number) : o.pose ? [1] : Array.from({ length: 12 }, (_, i) => +((i + 0.5) * (length + 0.4) / 12).toFixed(2)), shots = []; let at = 0, done = 0;
  for (const t of times) { const to = Math.max(done + 1, Math.round(t * 60)); if (to - done > 1) await k.tick((to - done - 1) / 60); done = to; at = t; shots.push([o.pose ? 'pose' : t.toFixed(2), await k.picture()]); }
  let left = []; if (!o.pose && name !== 'repos') { await k.tick(Math.max(0, length - at) + 2.5); left = await page.evaluate(LEFT); }
  const cols = +(o.colonnes || Math.min(6, shots.length)), sheet = await k.browser.newPage({ viewport: { width: cols * w, height: 100 } });
  await sheet.setContent(`<style>body{margin:0;display:grid;grid-template-columns:repeat(${cols},${w}px);font:15px sans-serif}div{position:relative}img{width:100%;display:block}b{position:absolute;left:4px;top:4px;background:#fff;padding:1px 5px}</style>` + shots.map(([label, b]) => `<div><img src="data:image/png;base64,${b}"><b>${label}</b></div>`).join(''));
  await sheet.screenshot({ path: out, fullPage: true }); await k.browser.close();
  console.log(`${name} : ${length} s, ${out}\n  ${k.errors.length ? 'ERREURS : ' + k.errors.slice(0, 6).join(' | ') : 'pas d’erreur'}${o.pose ? '' : left.length ? '\n  PAS REVENU AU REPOS : ' + left.join(', ') : ', revenu au repos'}`);
  if (k.errors.length || left.length) process.exitCode = 1;
})().catch((e) => { console.error(e.message); process.exit(1); });
