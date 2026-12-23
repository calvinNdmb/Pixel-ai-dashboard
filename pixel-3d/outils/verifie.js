/* verifie.js: plays the animations everywhere they can be played (in 3D, in the old screen, with soft and hard springs, with reduced motion) and says what
   went wrong: an error, a number that is not one, a spring that explodes, or something that has not come back to rest 2.5 seconds after the end.
     node outils/verifie.js              all of them
     node outils/verifie.js fierte danse        these ones        --avec essai.js: another file with animations */
const { open, LEFT } = require('./scene.js');
const args = process.argv.slice(2), files = [], only = []; for (let i = 0; i < args.length; i++) { if (args[i] === '--avec') files.push(args[++i]); else only.push(args[i]); }
const CASES = [['3D', {}], ['3D, ressort mou', { feel: 'mou' }], ['3D, ressort vif', { feel: 'vif' }], ['3D, mouvement réduit', { calm: true }], ['écran', { flat: true }], ['écran, ressort vif', { flat: true, feel: 'vif' }]];
(async () => {
  let bad = 0, count = 0;
  await Promise.all(CASES.map(async ([title, o]) => {
    const k = await open({ width: 200, height: 250, calm: o.calm, extra: files }), { page } = k; await page.evaluate((o) => { const p = window.pixel; p.busy = () => true; p.pastime = () => { p.boredAt = 1e9; }; p.renderer.render = () => {}; const f = p.frame.bind(p); p.frame = (now) => { f(now); if (p.springs.some((q) => Math.abs(q.x) > 1e3)) console.error('un ressort explose'); }; if (o.feel) p.feel(o.feel); if (o.flat) { p.cut(1); p.only2d = true; } }, o); await k.tick(1);
    const names = await page.evaluate(() => Object.entries(window.pixel.clips).filter(([n]) => !/^(entre|sort)/.test(n)).map(([n, c]) => [n, c.length, c.screen, c.passe]));
    for (const [name, length, inside, to] of names) {
      if ((only.length && !only.includes(name)) || (inside && !o.flat) || to === (o.flat ? '2d' : '3d')) continue;      // an animation that changes worlds is only played from the one it leaves
      const before = k.errors.length; count++;
      const lasts = await page.evaluate((n) => window.pixel.play(n), name); await k.tick(Math.max(length, lasts) + (o.feel === 'mou' ? 4 : 2.5)); const off = [...k.errors.slice(before), ...(await page.evaluate(LEFT))];
      if (to) await page.evaluate((flat) => { const p = window.pixel; if (p.world === (flat ? 1 : 0)) console.error('il n’a pas changé de monde'); p.cut(flat ? 1 : 0); p.only2d = !!flat; }, o.flat); if (k.errors.length > before && !off.length) off.push(...k.errors.slice(before));
      if (off.length) { bad++; console.log(`${name} (${title}) : ${off.slice(0, 5).join(', ')}`); }
    }
    await k.browser.close();
  }));
  if (!count) { console.log('Aucune animation de ce nom.'); process.exitCode = 1; return; }
  console.log(bad ? `${bad} problèmes sur ${count} essais.` : `${count} essais, tout va bien.`); process.exitCode = bad ? 1 : 0;
})().catch((e) => { console.error(e.message); process.exit(1); });
