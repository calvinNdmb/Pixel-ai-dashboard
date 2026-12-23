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
  niveau: { nom: 'Niveau +1', groupe: 'moments', souple: 1, temps: [
    [0, '~vif', 'face', 'yeux:grands', 'bouche:coin', { flow: -5, lookY: 1.4, squash: 0.04 }, 'fx:aspire:ourlet:0.8:16'], [0.16, { nod: 0.12 }],
    [0.75, 'yeux:serres', 'bouche:serree', { lookY: 0, nod: 0, round: 0.45, squash: -0.12, y: -1 }, both({ de: [-0.4, 1, 1], doigts: 'poing' })],
    [1.1, { squash: -0.15 }, both({ de: [-0.6, -0.6, 1] })], [1.2, '~sec', { size: 1.09, squash: 0.08, y: 0.4 }, both({ de: [-0.6, 2.4, 1] })], [1.38, '~vif', { squash: -0.13, y: -0.8 }, both({ de: [-1.4, 0, 1] })],      // each time he gathers himself, then grows
    [1.52, '~sec', { size: 1.18, squash: 0.09, y: 0.6 }, both({ de: [-1.6, 2.6, 1] })], [1.69, '~vif', { squash: -0.16, y: -2 }, both({ de: [-2.6, -1.2, 1] })],
    [1.86, '~elastique', { size: 1.24, squash: 0.04, round: 0, y: 0 }, 'yeux:etoiles', 'bouche:rire', 'fx:etincelles:8:-9:6', 'fx:etincelles:8:9:6'],
    [2.02, '~normal', { squash: 0, y: -0.6 }, { mains: { at: [11.6, 5.4, 3], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.1, turn: 0 } }], [2.5, '~vif', { squash: -0.06, lean: -0.05, mains: { up: 4.6 } }], [2.68, { squash: 0.02, y: 0.2, mains: { up: 7.6 } }], [2.95, { squash: -0.06, y: -0.6, lean: 0.05, mains: { up: 4.6 } }], [3.13, { squash: 0.02, y: 0.2, mains: { up: 7.6 } }],      // yes! yes!
    [3.4, { squash: 0.04, lean: 0 }], [3.55, '~elastique', { size: 1, y: 0, squash: -0.12, flow: 1.5 }, 'fx:eclats:8', 'mains:repos'], [3.8, { squash: 0 }],
    [4.05, '~vif', 'visage:fier', { lean: -0.06, squash: -0.04 }], [4.2, '~normal', { lean: 0.03, squash: 0.03 }, { d: { la: [14, -1, 5], vers: 'dehors', palm: 'avant', doigts: 'pouce', size: 1.35 } }], [4.5, { squash: 0, lean: 0 }],
    [5.3, null]] },
  /** Coins fall: he gulps them down one by one. He gets heavy. He shakes himself, to hear them ring. pieces: how many, 4 if nothing is said. The page is told at each one (onmoment: "piece"). */
  tirelire: { nom: 'Tirelire', souple: 1, groupe: 'moments', temps: ({ pieces = 4 } = {}) => {
    const n = clamp(Math.round(pieces), 1, 20), step = n > 6 ? Math.max(0.26, 3.6 / n) : 0.6, list = [[0, '~vif', 'face', 'yeux:grands', { bouche: { ...P3.BOUCHES.ronde, up: 1.4, down: 3.2, w: 2.4 }, lookY: -1.4, nod: -0.1, flow: -5 }, both({ de: [0.2, 1.5, 1], doigts: 'ouverte' })]];
    for (let i = 0; i < n; i++) { const t = 0.35 + i * step, k = (i + 1) / n * Math.min(1, 0.45 + n * 0.14); const side = i % 2 ? 1 : -1, h = Math.min(1, step / 0.6); list.push([t, 'fx:piece:0.5'], [t + 0.5 - 0.17 * h, { squash: -0.08 * k + 0.05 * h, nod: -0.16 }], [t + 0.5, { signale: 'piece', round: 1.15 * k, belly: 0.2 * k, y: -6.4 * k, squash: -0.08 * k, nod: 0.04, lean: 0.05 * side * h, tip: 0.04 * side * h, pousse: { squash: -3.4 * h, y: -14 * h, jelly: 5 * h } }, 'fx:etincelles:3:0:2']);      // he stretches towards it; swallowed, it pulls him down, a little on one side, a little on the other
    }
    const e = 0.35 + (n - 1) * step + 0.5; return [...list,
      [e + 0.12, 'bouche:serree', 'yeux:heureux', { lookY: 0, nod: 0.05, lean: 0, tip: 0 }, 'mains:repos'],
      [e + 0.9, '~normal', both({ at: [10.4, -8, 4.5], vers: [-0.6, 0.6, 0], palm: 'arriere', doigts: 'ouverte', size: 1.2 }), 'bouche:sourire', { nod: 0 }],
      [e + 1.16, '~vif', { g: { out: 8.8, turn: 0.15 }, lean: 0.03, pousse: { round: -2.4 } }], [e + 1.32, { g: { out: 11, turn: 0 }, d: { out: 8.8, turn: 0.15 }, lean: -0.03, pousse: { round: -2.4 } }], [e + 1.48, { d: { out: 11, turn: 0 }, lean: 0 }],      // he pats his belly, one hand after the other
      [e + 1.7, '~normal', { x: [0, 0.8, 3], lean: [0, 0.07, 3, -1.1], roll: [0, 0.035, 3, -0.6], jelly: 0.35 }, 'fx:etincelles:4:-8:-4'], [e + 2.05, 'fx:etincelles:4:8:-4'], [e + 2.4, 'fx:etincelles:4:-8:-4'],      // they ring: his head follows his belly, late
      [e + 2.8, { x: 0, lean: 0, roll: 0, jelly: 0 }, 'bouche:rire'], [e + 3.24, { squash: -0.12 }], [e + 3.42, 'visage:doux', 'mains:repos', { round: 0, belly: 0, y: 0, squash: 0, flow: 1 }], [e + 4.3, null]]; } },
  /** Something is wrong... he disappears. He comes back as a giant, two fingers up, in a rain of golden cubes. */
  code: { nom: 'Secret', groupe: 'moments', souple: 1, temps: [
    [0, '~vif', 'face', 'yeux:grands', 'bouche:coin', { flow: -6, squash: 0.05 }], [0.2, { squash: 0, lookX: -0.8, tip: -0.05 }], [0.45, { glitch: 0.7, brouille: 0.25, lookX: 0.8, tip: 0.05, lean: 0.05 }, 'bouche:tremble'], [0.75, { lookX: 0, tip: 0, lean: -0.05 }],
    [1.02, { squash: -0.14, lean: 0 }], [1.2, '~sec', { glitch: 1, brouille: 0.5, size: 0.05, squash: 0.2, ombre: 0 }, { mains: { size: 0.05 } }],
    [1.68, '~vif', { glitch: 0.6, brouille: 0.3, size: 0.8, y: -3, squash: 0 }], [1.84, { glitch: 0.4, brouille: 0.2, size: 1.38, y: -4.5, ombre: 1.2, shake: 0.12 }, 'visage:fier', 'fx:dore', { g: null, d: { la: [10.5, -15, 13], vers: [0.15, 1, 0], palm: 'avant', doigts: 'poing', size: 2 } }],
    [2, { glitch: 0, brouille: 0, shake: 0 }], [2.15, '~normal', { d: { la: [9.5, -8.4, 13], doigts: 'deux', size: 2.1 }, squash: 0.03 }], [2.35, { squash: 0 }],      // his hand comes up afterwards, and two fingers open
    [2.6, { lean: [0, 0.045, 0.55], roll: [0, 0.02, 0.55, -0.7], d: { la: [9.5, -9, 13], turn: [0, 0.14, 1.1] } }],
    [4, '~vif', { lean: 0, roll: 0, squash: -0.08, d: { turn: 0 } }], [4.18, { size: 1.44, squash: 0.04, glitch: 0.6, brouille: 0.2 }, 'yeux:serres'], [4.38, '~normal', { size: 1, y: 0, squash: -0.08, glitch: 0, brouille: 0, ombre: 1, flow: 1.5 }, 'mains:repos', 'yeux:normaux', 'bouche:sourire'], [4.6, { squash: 0 }],
    [5, 'visage:doux'], [5.7, null]] },
  /** The light goes out. Two eyes open in the dark, blink, look left and right... and all of him lights up at once. eteint: true: it is dark from the start (for a page that has just been switched on). */
  noir: { nom: 'Noir', souple: 1, groupe: 'moments', temps: ({ eteint = false } = {}) => {
    const s = eteint ? 0 : 0.8, dark = { corps: 0, raide: 1, ombre: 0, cheek: 0, flow: -8, flood: 1, teinte: 'nuit', coupe: { cheek: 0, ombre: 0, flood: 1 }, mains: { size: 0, round: 1 } }, mute = { bouche: { w: 0, up: 0, down: 0, smile: 0, lip: 0 } };
    return [...(eteint ? [] : [[0, '~vif', 'face', 'yeux:fermes', 'bouche:serree', { flow: -8, teinte: 'nuit', flood: 1.1 }]]),
      [s, 'face', 'yeux:fermes', dark, mute, ...(eteint ? [{ coupe: { mains: 1, cheek: 0, ombre: 0, flood: 1, yaw: 0.436 } }] : [])],
      [s + 0.55, '~normal', 'yeux:normaux', { yeux: { dy: -0.6 } }], [s + 0.72, { yeux: { dy: 0 } }], [s + 0.85, 'yeux:fermes'], [s + 0.98, 'yeux:normaux'],
      [s + 1.4, { oeilg: { dx: 1.1, dy: 0.5 }, oeild: { dx: -1.1, dy: 0.5 } }], [s + 1.5, { yaw: -0.3, tip: 0.1, lean: -0.06 }], [s + 2.02, 'yeux:fermes'],      // he turns his head after his eyes, and blinks on the way
      [s + 2.14, 'yeux:normaux', { oeilg: { dx: -1.1, dy: -0.3 }, oeild: { dx: 1.1, dy: -0.3 }, yaw: 0.35, tip: -0.1, lean: 0.06 }], [s + 2.75, { yaw: 0, tip: 0, lean: 0 }], [s + 2.85, 'yeux:grands'], [s + 3.2, { squash: -0.14, y: -1 }],
      [s + 3.4, '~elastique', { corps: 1, raide: 0, ombre: 1, cheek: 1, flow: 1.5, teinte: 'lime', flood: 0, squash: 0.14, y: 1.6, jolt: [0, 40], coupe: { flood: 1.1 } }, 'visage:joie', both({ de: [2, 6, 1], doigts: 'ecartee', size: 1 }), 'fx:eclats:10'],
      [s + 3.65, { squash: 0, y: 0 }], [s + 4.5, '~normal', 'visage:doux', 'mains:repos'], [s + 5.2, null]]; } },
});
})(window.P3);
