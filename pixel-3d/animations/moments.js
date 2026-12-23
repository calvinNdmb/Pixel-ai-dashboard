/* moments: for the great moments of the page. niveau: he goes up one level. tirelire: he swallows as many coins as he is asked to. code: a giant, for the secret code. noir: two eyes in
   the dark, then all of him. Each one can be asked for something: pixel.play('tirelire', { pieces: 6 }), pixel.play('noir', { eteint: true }). */
((P3) => {
'use strict';
const { both, clamp, mix, rnd, FACE, PITCH, YAW, GROUND } = P3, FACING = [PITCH, YAW * 0.6, 0];
P3.effets({
  /** A coin falls from above into his mouth. seconds: how long it takes. */
  piece: (P, seconds = 0.55) => P.cubes.spawn(null, null, { life: +seconds, sign: 'O', colour: 'or', after: (b) => { b.on = false; b.size = 0; }, path: (age, t) => { const m = P.onBody(FACE.axis, FACE.mouthY - 1.6, 1), top = Math.min(P.frameBox.y1 + 3, 34); return [m.x, mix(top, m.y, t * t), 5, t > 0.9 ? 2.6 : 3.6, [PITCH, YAW * 0.6 + age * 3, 0]]; } }),
  /** Golden cubes come down slowly: behind him, and in front of him only at the sides. */
  dore: (P, n = 26, seconds = 2.6) => { for (let i = 0; i < +n; i++) { const s = i % 2 ? 1 : -1, x = 1 + s * rnd(4, 18), front = Math.abs(x - 1) > 15.5, v = rnd(13, 20), z = rnd(1.3, 2.4), w = rnd(1, 3); P.cubes.spawn(null, null, { life: +seconds, late: i / n * 1.1, colour: 'or', path: (age) => { const y = P.frameBox.y1 + 2 - v * age; return [x + Math.sin(age * w) * 0.8, y, front ? 12 : -14, y < GROUND ? 0 : z, [age * w, age * 2, 0]]; } }); } },
});
P3.animations({
  /** Cubes rise into him. He swells, and grows: once, twice, three times! Stars in his eyes. Then he bounces back to his size. */
  niveau: { nom: 'Niveau +1', groupe: 'moments', temps: [
    [0, '~vif', 'face', 'yeux:grands', 'bouche:coin', { flow: -5, lookY: 1.4 }, 'fx:aspire:ourlet:0.8:16'],
    [0.8, 'yeux:serres', 'bouche:serree', { lookY: 0, round: 0.45, squash: -0.05 }, both({ de: [0.4, 1, 1], doigts: 'poing' })],
    [1.2, '~sec', { size: 1.09, squash: 0 }], [1.55, { size: 1.18 }],
    [1.85, '~elastique', { size: 1.28, squash: 0.05, round: 0, y: 2 }, 'yeux:etoiles', 'bouche:rire', { mains: { at: [12.4, 7, 3], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.1, turn: 0 } }, 'fx:etincelles:8:-9:6', 'fx:etincelles:8:9:6'],
    [2.2, { squash: 0 }], [3.5, '~elastique', { size: 1, y: 0, squash: -0.12, flow: 1.5 }, 'fx:eclats:8'], [3.75, { squash: 0 }],
    [4, '~normal', 'visage:fier', 'g:repos', { d: { la: [14, -1, 5], vers: 'dehors', palm: 'avant', doigts: 'pouce', size: 1.35 } }],
    [5.2, null]] },
  /** Coins fall: he gulps them down one by one. He gets heavy. He shakes himself, to hear them ring. pieces: how many, 4 if nothing is said. The page is told at each one (onmoment: "piece"). */
  tirelire: { nom: 'Tirelire', groupe: 'moments', temps: ({ pieces = 4 } = {}) => {
    const n = clamp(Math.round(pieces), 1, 20), step = n > 6 ? Math.max(0.26, 3.6 / n) : 0.6, list = [[0, '~vif', 'face', 'yeux:grands', { bouche: { ...P3.BOUCHES.ronde, up: 1.4, down: 3.2, w: 2.4 }, lookY: -1.4, nod: -0.1, flow: -5 }, both({ de: [0.2, 1.5, 1], doigts: 'ouverte' })]];
    for (let i = 0; i < n; i++) { const t = 0.35 + i * step, k = (i + 1) / n * Math.min(1, 0.45 + n * 0.14); list.push([t, 'fx:piece:0.5'], [t + 0.5, { signale: 'piece', round: 1.15 * k, belly: 0.2 * k, y: -6.4 * k, squash: -0.08 * k, pousse: { squash: -3 } }, 'fx:etincelles:3:0:2']); }
    const e = 0.35 + (n - 1) * step + 0.5; return [...list,
      [e + 0.12, 'bouche:serree', 'yeux:heureux', { lookY: 0, nod: 0 }, 'mains:repos'],
      [e + 0.9, '~normal', both({ at: [10.4, -8, 4.5], vers: [-0.6, 0.6, 0], palm: 'arriere', doigts: 'ouverte', size: 1.2 }), 'bouche:sourire'],      // he pats his belly
      [e + 1.4, { x: [0, 0.9, 3.6], jelly: 0.35 }, 'fx:etincelles:4:-8:-4'], [e + 1.75, 'fx:etincelles:4:8:-4'], [e + 2.1, 'fx:etincelles:4:-8:-4'],
      [e + 2.5, { x: 0, jelly: 0 }, 'bouche:rire'], [e + 3.1, 'visage:doux', 'mains:repos', { round: 0, belly: 0, y: 0, squash: 0, flow: 1 }], [e + 3.9, null]]; } },
  /** Something is wrong... he disappears. He comes back as a giant, two fingers up, in a rain of golden cubes. */
  code: { nom: 'Secret', groupe: 'moments', temps: [
    [0, '~vif', 'face', 'yeux:grands', 'bouche:coin', { flow: -6 }], [0.45, { glitch: 0.7, brouille: 0.25 }, 'bouche:tremble'],
    [1.2, '~sec', { glitch: 1, brouille: 0.5, size: 0.05, ombre: 0 }, { mains: { size: 0.05 } }],
    [1.75, '~elastique', { glitch: 0.4, brouille: 0.2, size: 1.42, y: -4.5, ombre: 1.2, shake: 0.2 }, 'visage:fier', 'fx:dore', { g: null, d: { la: [9.5, -9, 13], vers: [0.15, 1, 0], palm: 'avant', doigts: 'deux', size: 2.1 } }],
    [1.95, { glitch: 0, brouille: 0, shake: 0 }], [2.4, { d: { turn: [0, 0.12, 1.2] } }],
    [4.2, '~vif', { size: 1.5, glitch: 0.6, brouille: 0.2 }, 'yeux:serres'], [4.4, '~elastique', { size: 1, y: 0, glitch: 0, brouille: 0, ombre: 1, flow: 1.5 }, 'mains:repos', 'yeux:normaux', 'bouche:sourire'],
    [4.9, 'visage:doux'], [5.6, null]] },
  /** The light goes out. Two eyes open in the dark, blink, look left and right... and all of him lights up at once. eteint: true: it is dark from the start (for a page that has just been switched on). */
  noir: { nom: 'Noir', groupe: 'moments', temps: ({ eteint = false } = {}) => {
    const s = eteint ? 0 : 0.8, dark = { corps: 0, raide: 1, ombre: 0, cheek: 0, flow: -8, flood: 1, teinte: 'nuit', coupe: { cheek: 0, ombre: 0, flood: 1 }, mains: { size: 0, round: 1 } }, mute = { bouche: { w: 0, up: 0, down: 0, smile: 0, lip: 0 } };
    return [...(eteint ? [] : [[0, '~vif', 'face', 'yeux:fermes', 'bouche:serree', { flow: -8, teinte: 'nuit', flood: 1.1 }]]),
      [s, 'face', 'yeux:fermes', dark, mute, ...(eteint ? [{ coupe: { mains: 1, cheek: 0, ombre: 0, flood: 1, yaw: 0.436 } }] : [])],
      [s + 0.6, 'yeux:normaux'], [s + 0.85, 'yeux:fermes'], [s + 1, 'yeux:normaux'],
      [s + 1.5, { oeilg: { dx: 1.3 }, oeild: { dx: -1.3 } }], [s + 2.2, { oeilg: { dx: -1.3 }, oeild: { dx: 1.3 } }], [s + 2.9, 'yeux:grands'],
      [s + 3.4, '~elastique', { corps: 1, raide: 0, ombre: 1, cheek: 1, flow: 1.5, teinte: 'lime', flood: 0, squash: 0.12, jolt: [0, 40], coupe: { flood: 1.1 } }, 'visage:joie', both({ de: [2, 6, 1], doigts: 'ecartee', size: 1 }), 'fx:eclats:10'],
      [s + 3.65, { squash: 0 }], [s + 4.5, '~normal', 'visage:doux', 'mains:repos'], [s + 5.2, null]]; } },
});
})(window.P3);
