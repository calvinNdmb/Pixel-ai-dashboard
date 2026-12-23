/* passages: from one world to the other without the old screen around him: aplati (3D to pixels), regonfle (pixels to 3D), eclate (both ways). The word
   "bascule" is the very instant he changes: the page is told then (onworld). And meche: what the finger can do to him (pixel.js: letGo). */
((P3, T) => {
'use strict';
const { both, bords, BODY, J, clamp, rnd, sm } = P3;
const flancs = (x, o) => ({ g: { la: [-x, -1, 3], ...o }, d: { la: [x, -1, 3], ...o } });      // a hand on each side of him
const PAS = 3.3; let morceaux = null;                                  // he is cut into cubes: how big they are, and where they are in him
const decoupe = () => { if (!morceaux) { morceaux = []; for (let y = -14; y < 16; y += PAS) for (let x = -14.4; x < 16; x += PAS) if (P3.within(BODY, x, y)) morceaux.push([x, y]); } return morceaux; };
P3.effets({
  /** He bursts into cubes the colour of his skin. They hang in the air, then come back one row after the other, from his feet up. retour: when they start to; duree: when he is whole again. */
  morceaux: (P, retour = 1.7, duree = 2.8) => {
    const C = P.cubes; C.dress(); decoupe().forEach(([x, y]) => {
      const a = Math.atan2(y - 1, x - J.axis) + rnd(-0.25, 0.25), far = rnd(6, 13), dx = Math.cos(a) * far, dy = Math.sin(a) * far * 0.75, spin = [rnd(-3, 3), rnd(-3, 3)], drift = rnd(0, 6), t0 = +retour + (y + 15.6) / 31 * (duree - retour - 0.4) + rnd(0, 0.08);
      C.spawn(null, null, { life: +duree + 0.22, sign: '', colour: 'peau', path: (age) => {
        const out = 1 - Math.pow(1 - clamp(age / 0.4, 0, 1), 3), k = out * (1 - sm(t0, t0 + 0.34, age)), p = P.onBody(x, y, -3.4), f = Math.sin(age * 1.6 + drift) * 0.5;
        return [clamp(p.x + dx * k, -17, 19), clamp(p.y + dy * k + f * k, -21, 21), p.z - 2 * k, PAS * (1 - 0.35 * k), [P3.PITCH + spin[0] * k, spin[1] * k, 0]];
      } });
    });
  },
  /** His curl is let go: the harder it was pulled, the more he shakes. */
  boing: (P) => { const k = 0.35 + 0.65 * P.tug[2], s = P.s; s.squash.v -= 9 * k; s.tip.v -= Math.sign(P.tug[0] || 1) * 5 * k; s.lean.v -= Math.sign(P.tug[0] || 1) * 3 * k; P.pose.jelly = 1.1 * k; if (!P.calm) P.jolt(-P.tug[0] * 2, -P.tug[1] * 2); },
});
P3.animations({
  /** Somebody pulls his curl: he squints at it. Let go: boing! All of him wobbles, and he steadies his head with both hands. */
  meche: { nom: 'Mèche', groupe: 'gags', geste: 'meche', attend: 0.5, temps: [
    [0, '~vif', 'face', { yeux: { w: 2.2, h: 4.2, dx: -1.3, dy: 0.9 }, lookX: 0.6, lookY: -1, bouche: 'ronde' }, both({ de: [0.6, 4, 1], doigts: 'ecartee' })],
    [0.5, '~elastique', { fx: 'boing', lookX: 0, lookY: 0 }, 'yeux:serres', 'bouche:tremble'],
    [0.85, '~vif', 'mains:tete+ouverte', { mains: { front: 4, size: 1.25 } }],
    [1.25, '~normal', { jelly: 0.25 }], [1.6, { jelly: 0 }, 'yeux:normaux', 'bouche:coin', { lookY: -1 }],      // is it still there?
    [2.2, 'visage:doux', { lookY: 0 }, 'mains:repos'],
    [2.9, null]] },
  /** He looks at his two hands, one on each side... Clap! He is as flat as a drawing. He unrolls, and turns like a card to be seen. */
  aplati: { nom: 'Aplati', groupe: 'gags', passe: '2d', temps: [
    [0, '~vif', 'face', { lookX: -1 }, 'yeux:normaux', 'bouche:coin', flancs(15, { vers: 'haut', palm: [-0.8, 0, 1], doigts: 'ouverte', size: 1.7 })],
    [0.5, { lookX: 1 }], [1, 'yeux:serres', 'bouche:serree', { lookX: 0, squash: -0.06 }, flancs(16.6)],
    [1.3, '~clac', flancs(5), { wide: -0.6 }],
    [1.4, { bascule: '2d', wide: -0.94, squash: 0.16, shake: 0.15, coupe: { wide: -0.94, squash: 0.16 } }, 'fx:eclats:10'], [1.5, { shake: 0 }],
    [1.95, '~normal', { wide: 0, squash: 0, jelly: 0.5 }, flancs(14.6), 'yeux:grands', 'bouche:ronde'],
    [2.5, '~normal', { jelly: 0 }, 'mains:repos'], [2.85, 'yeux:normaux', 'bouche:sourire', { tour: 1 }],
    [3.7, 'visage:fier', { d: { la: [13.5, 7, 4], vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 1.2, turn: [0, 0.4, 2] } }],
    [4.9, null]] },
  /** Flat, he puts his thumb in his mouth and blows. Once: it leaks. Twice: pop, he has his volume back, and he shows it from both sides. */
  regonfle: { nom: 'Regonflé', groupe: 'gags', passe: '3d', temps: [
    [0, '~vif', 'face', 'yeux:normaux', 'bouche:bisou', { d: { la: [11, 1, 5], vers: 'haut', palm: 'avant', doigts: 'pouce', size: 1.1 } }],
    [0.45, { d: { la: [7.6, 0.2, 5] }, squash: -0.05, flow: -5 }], [0.75, '~normal', 'yeux:serres', { round: 0.8, belly: 0.5, cheeks: 0.3, squash: 0.06, flow: 0 }],
    [1.35, '~vif', { round: 0.1, belly: 0, cheeks: 0, squash: -0.05 }, 'yeux:mefiants'],
    [1.85, { squash: -0.1, flow: -5 }], [2.1, '~normal', 'yeux:serres', { round: 1.5, belly: 1, cheeks: 0.5, squash: 0.1, jelly: 0.15 }],
    [2.6, '~sec', { bascule: '3d', round: 1.3, jelly: 0, jolt: [0, 40], flow: 1 }, 'yeux:grands', 'bouche:ronde', bords(14.5, 4, { vers: [0.7, 0.7, 0], palm: 'avant', doigts: 'ecartee' }), 'fx:eclats:14'],
    [2.8, '~elastique', { round: 0, belly: 0, cheeks: 0, squash: 0 }],
    [3.3, '~vif', 'yeux:normaux', 'bouche:sourire', 'mains:repos', { yaw: -0.5 }], [3.95, { yaw: 1.2 }],
    [4.6, 'visage:fier', { yaw: 0.2, chest: 0.5 }, 'mains:hanches+poing'],
    [5.6, null]] },
  /** He swells, he bursts. Only his eyes are left, which look for the rest. They blink: he is in the other world, and his cubes come back and build him again. */
  eclate: { nom: 'Éclaté', groupe: 'gags', passe: 'autre', temps: [
    [0, '~vif', 'face', { flow: -8, squash: -0.1 }, 'yeux:serres', 'bouche:serree', both({ de: [0.4, 1, 1], doigts: 'poing' })],
    [0.35, '~normal', { round: 0.7, cheeks: 0.4, squash: 0.05, jelly: 0.5 }],
    [0.95, '~sec', { corps: 0, raide: 1, ombre: 0.2, cheek: 0, round: 0, cheeks: 0, squash: 0, jelly: 0, shake: 0.18, coupe: { round: 0, cheeks: 0, squash: 0, jelly: 0, cheek: 0 } }, 'yeux:enormes', { bouche: { w: 0, up: 0, down: 0, smile: 0, lip: 0 }, mains: { size: 0 } }, 'fx:morceaux:1.7:3', 'fx:eclats:8'],
    [1.1, { shake: 0 }], [1.6, 'yeux:normaux', { lookX: -1, yeux: { dy: 0.3 }, oeilg: { dx: 1.2 }, oeild: { dx: -1.2 } }], [2.05, { lookX: 1, oeilg: { dx: -1.2 }, oeild: { dx: 1.2 } }],
    [2.45, 'yeux:fermes'], [2.55, { bascule: 'autre', lookX: 0 }], [2.65, 'yeux:grands'],
    [3.95, '~elastique', { corps: 1, raide: 0, ombre: 1, cheek: 1, flow: 1, squash: 0.1, jolt: [0, 35], coupe: { squash: 0.1 } }, 'bouche:ronde', both({ de: [2.5, 4, 1], doigts: 'ecartee', size: 1 })],
    [4.2, { squash: 0 }], [4.5, '~vif', 'visage:doux', both({ at: [5.5, -5.5, 5], vers: [-0.6, 1, 0], palm: 'arriere', doigts: 'ouverte' })],      // is all of him there?
    [5.3, 'mains:repos'], [5.7, null]] },
});
})(window.P3, window.THREE);
