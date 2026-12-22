/* gags-b: his hands do not always follow him. Four gags: he falls one half after the other, he starts like a lawnmower, he hides, he switches himself off. */
((P3) => {
'use strict';
const { both, bords, clamp, rnd, J, Y1, GROUND } = P3, FACING = [P3.PITCH, P3.YAW * 0.6, 0];
const pops = (age) => { const k = clamp(age / 0.1, 0, 1); return [k, k + Math.sin(k * Math.PI) * 0.35]; };      // how far out it is, and how big: a little too big on the way
P3.effets({
  /** A flowerpot around his hem. When it is over, it flies to pieces. */
  pot: (P, seconds = 2) => [[2.6, 1.3, 3], [2.6, 3.9, 3], [2.8, 6.6, 4]].forEach(([size, y, n]) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * size; P.cubes.spawn(null, null, { life: +seconds, sign: '', colour: 'feu', path: (age) => { const [k, s] = pops(age); return [P.group.position.x + x * k, GROUND + y * k, 2.4, size * s, FACING]; }, after: (b) => b.v.set(x * 3 + rnd(-4, 4), rnd(12, 26), 6) }); } }),
  /** A flower that opens on his head. When it is over, it loses its petals. */
  fleur: (P, seconds = 2) => [[0, 0], [0, 1.9], [1.9, 0], [0, -1.9], [-1.9, 0]].forEach(([x, y], i) => P.cubes.spawn(null, null, { life: +seconds + i * 0.04, late: i * 0.03, sign: '', colour: i ? 'rose' : 'or', path: (age) => { const [k, s] = pops(age), c = P.onBody(J.axis, Y1, 0); return [c.x + x * k, c.y + 2.5 + y * k, c.z, 2 * s, FACING]; }, after: (b) => { b.v.set(x * 3 + rnd(-4, 4), 8, 6); b.max = 0.45; } })),
  /** One heart, that comes up in the middle of the picture (he is not there, so it does not follow him). */
  calin: (P, seconds = 0.6) => P.cubes.spawn(null, null, { life: +seconds, sign: '♥', colour: 'rose', path: (age) => { const [k, s] = pops(age); return [0, 8.8 + 3 * k + age * 3, 5, 5.2 * s, FACING]; } }),
  /** The cubes that hang under him all show the same sign. */
  grave: (P, sign = '0', colour = 'lime') => P.cubes.trail.forEach((c, i) => P.cubes.write(i, sign, colour)),
});
P3.animations({
  /** He floats without a care, until he looks down: goodbye! His skirt falls first, then his head. His hand has stayed up there, and waves on. */
  vertige: { nom: 'Vertige', groupe: 'gags', temps: [
    [0, '~mou', { y: 4.5, lean: -0.08, tip: 0.2 }, 'yeux:heureux', 'bouche:siffle', 'fx:notes:2'],
    [0.45, '~normal', { raide: 1, bow: 0.3, nod: 0.3, lean: 0, tip: 0 }, { yeux: { w: 2.4, h: 4.2, dy: -1.8, arch: 0 } }, 'bouche:ronde'],
    [0.72, { bow: 0.45, nod: 0.45 }, { yeux: { w: 3.4, h: 4.4, dy: -2, pop: 9, by: -12 } }, 'bouche:serree'],      // his eyes go and look under him
    [0.96, { gel: 1 }],      // everything stops, even his cubes: they have understood too
    [1.25, '~sec', { gel: 0, flow: 0, coupe: { flow: 0 }, curl: -0.4 }, { g: { la: [-13, -1, 2] }, d: { la: [7, -15, 6], vers: 'dedans', palm: [0, -1, -0.5], doigts: 'ouverte', size: 1.35 } }],      // he feels for a floor
    [1.35, { d: { out: -1, up: [-15, 4.5, 6] } }], [1.68, { d: { la: [14, -13, 6] } }],
    [1.75, '~lourd', { bow: -0.1, nod: 0, y: 5.5, chest: 0.4, belly: -0.7, curl: 0.1 }, 'yeux:grands', 'bouche:tremble', { d: { la: [15, 0, 4], vers: 'haut', palm: 'avant', doigts: 'ecartee' } }, 'fx:goutte:1.1'],      // he holds his breath: that may help
    [2.08, '~sec', { neck: -2.5, chest: 0, squash: -0.08 }, 'yeux:serres', 'bouche:serree'], [2.2, '~vif', { neck: 0, squash: 0 }],      // gulp
    [2.36, { bow: 0, belly: 0, lean: 0.06, tip: 0.18, curl: -0.6, pied: 1 }, 'yeux:tristes', 'bouche:sourire', { d: { la: [15, 10, 4], doigts: 'ouverte', size: 1.4 } }], [2.46, { d: { curl: [0.3, [1.5, 1.7, 4], [1.5, 1.7, 4], [1.5, 1.7, 4]] } }],      // goodbye, with the fingers only
    [3, '~clac', { pend: 12.5, waist: [0.35, 0.03, 14], flare: 0.35, shake: 0.3 }, 'yeux:grands', 'bouche:serree', { d: { curl: [0.2, 0.3, 0.3, 0.3] } }, 'fx:chute'], [3.12, { shake: 0 }],      // his skirt falls first
    [3.24, 'yeux:fermes'], [3.32, 'yeux:grands'],
    [3.52, { pend: 0, y: -7, waist: 0, squash: -0.82, wide: -0.08, flare: 0, lean: 0, tip: 0, curl: 0, shake: 0.5, coupe: { y: -7, pend: 0, waist: 0 } }, 'fx:eclats:10'], [3.66, '~elastique', { shake: 0, squash: -0.76 }],      // then the rest of him
    [3.76, '~vif', { oeilg: { w: 3, h: 3.6, pop: 3, by: 9, garde: 1 } }], [3.86, { oeild: { w: 3, h: 3.6, pop: 3, by: 9, garde: 1 } }],
    [4.02, { oeilg: { bx: -4 }, oeild: { bx: 4 }, d: { turn: [0, 0.45, 2.6] } }],      // two eyes look out of the puddle: the hand up there is still waving
    [4.52, '~sec', { d: { la: [10, -12, 4], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.2, turn: 0 } }],
    [4.64, { d: { la: [8, 16, 4] }, tient: 'd' }], [4.7, { squash: 0.14, wide: 0 }, 'yeux:heureux', 'bouche:grin'], [4.77, { y: 0 }],      // he hangs himself up again
    [4.92, '~vif', { tient: 0, squash: 0, pied: 0, flow: 1 }, { d: { doigts: 'ecartee' } }, 'g:repos'],
    [5.12, 'd:moufle', { d: { de: [1.6, 6, 0] } }], [5.32, 'd:repos'],
    [5.5, null]] },
  /** His hand starts him like a lawnmower, by the cord on his head. The third pull works so well that he leaves without his hands: they run after him, on two fingers. */
  demarre: { nom: 'Démarre', groupe: 'gags', temps: [
    [0, { squash: -0.1, lean: -0.12, raide: 1, flow: 0 }, 'yeux:malins', 'bouche:coin', { d: { la: [8, 11, 4], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.3 } }], [0.1, { g: { la: [-14, -6, 4], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.2 }, tient: 'd' }],
    [0.38, '~sec', { squash: 0.1, lean: 0.24, neck: 1 }, 'yeux:grands', { d: { la: [15.5, 16.5, 4] } }],      // first pull
    [0.5, '~vif', { squash: -0.06, lean: -0.06, neck: 0, x: [0, 0.8, 12], jelly: 0.5 }, { d: { la: [8, 11, 4] } }, 'fx:jet:0.15:8:-13:26:5:fer:28'],
    [0.7, { x: 0, jelly: 0, squash: -0.14, curl: -0.4, lookX: 1, lookY: -1 }, 'yeux:mefiants', 'bouche:serree'],
    [0.95, '~sec', { squash: 0.14, lean: 0.32, neck: 1.8 }, 'yeux:grands', { d: { la: [16, 17.5, 4] } }],      // second pull: he coughs longer
    [1.07, '~vif', { squash: 0, lean: -0.08, neck: 0, x: [0, 1.1, 14], jelly: 0.8, jolt: [0, 40], lookX: 0, lookY: 0 }, 'yeux:enormes', 'bouche:rire', { d: { la: [8, 11, 4] } }, 'fx:jet:0.3:8:-13:26:5:fer:26', 'fx:jet:0.06:-7:-14:-9:8:lime:20:;'],
    [1.42, { x: 0, jelly: 0, squash: -0.16, curl: -0.6 }, 'yeux:petits', 'bouche:bouh'],
    [1.7, '~normal', { squash: -0.3, lean: -0.28, twist: -0.4 }, 'visage:effort', { d: { la: [4, 7, 5] } }],      // he takes a run-up
    [1.95, '~clac', { squash: 0.26, lean: 0.4, twist: 0, neck: 1 }, 'yeux:enormes', { d: { la: [16, 17.5, 4] } }],      // third pull
    [2.05, '~sec', { tient: 0, squash: -0.04, lean: -0.32, neck: 0, x: [0, 0.5, 18], course: 1, shake: 0.25, lookX: -1 }, 'yeux:grands', 'bouche:bave', { bouche: { wag: [0, 1.4, 5] } }, 'fx:jet:0.1:7:-13:46:14:or:60', 'fx:derape:-1:0.2'],      // it catches
    [2.2, '~normal', { x: [4, 0.5, 18], shake: 0, lobeg: [0, 2.6, 9], lobec: [0, 2.6, 9, 2], lobed: [0, 2.6, 9, 4] }],
    [2.65, '~clac', { x: -90, squash: -0.4, wide: 0.6, shake: 0.4 }, 'fx:contour:0.32'], [2.77, { shake: 0 }],      // gone! His hands are still there
    [3.1, '~vif', { mains: { vers: [1, 0.5, 0], palm: [0, 0.6, 1], doigts: 'ecartee', size: 1.6 }, g: { la: [-10, -3, 4] }, d: { la: [11, 4, 4] } }], [3.18, { g: { la: [-8.4, 1, 4] } }],      // nobody?
    [3.52, '~sec', { d: { la: [13, 9, 4], vers: 'dedans', palm: 'avant', doigts: 'index', size: 1.5 } }], [3.58, { g: { la: [-11, 3, 4], vers: 'haut', palm: 'avant' } }],      // that way!
    [3.92, { g: { la: [-7, -14, 4], vers: [-0.3, -1, 0], palm: 'avant', doigts: 'deux', size: 1.5 }, d: { la: [8, -14, 4], vers: [0.3, -1, 0], palm: 'avant', doigts: 'deux' } }],
    [4.02, '~vif', { mains: { ang: [58, [2, 38, 5], [-2, -38, 5], -9] } }], ...[0, 1, 2, 3].map((k) => [4.07 + k * 0.1, { g: { la: [-8 - k * 1.5, k % 2 ? -13.5 : -15, 4] }, d: { la: [7 - k * 1.5, k % 2 ? -15 : -13.5, 4] } }]),
    [4.47, '~sec', { g: { la: [-90, -14, 4] }, d: { la: [-90, -14, 4] } }],      // they run after him, on two fingers
    [4.65, '~clac', { coupe: { x: 90, mains: 1 }, x: [0, 0.5, 16], lean: 0.32, sway: -0.4, squash: -0.12, wide: 0, lobeg: 0, lobec: 0, lobed: 0, lookX: 0 }, 'visage:joie'],      // he has gone round the world...
    [4.78, { coupe: { mains: 1 } }, bords(13.9, 2, { vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.3 })], [4.83, '~vif', { lean: 0, sway: 0 }],      // ... and here he is again, between his two hands
    [5.04, { x: 0, course: 0, squash: -0.16 }, 'fx:jet:0.2:8:-13:26:8:fer:44'],      // one last cough: he stops
    [5.3, '~sec', 'droit', 'yeux:normaux', 'bouche:sourire', 'mains:repos'],
    [5.6, null]] },
  /** Thin as a biscuit, he turns sideways to hide: perfect, he is only a line. But he forgot his two hands, in plain sight. They have an idea: a cactus. */
  cactus: { nom: 'Caché !', groupe: 'gags', temps: [
    [0, '~vif', { g: { la: [-13, -5.5, 0] }, d: { la: [13, -6, 0] }, yaw: -0.35, lookX: -1, flow: -8 }, 'yeux:mefiants', 'bouche:coin'],
    [0.26, { yaw: 0.45, lookX: 1 }],
    [0.5, { yaw: 0.2, lookX: 0, squash: -0.2, bow: 0.12 }, 'yeux:malins', 'bouche:grin'],
    [0.76, '~clac', { yaw: -1.1348, wide: -0.88, squash: 0.06, bow: 0, raide: 1, ombre: 0.5 }, 'yeux:normaux', 'bouche:serree', { g: { up: [-5.5, 0.7, 0.9] }, d: { up: [-6, 0.7, 0.9, 1] } }],      // nobody here!
    [1.34, '~sec', { mains: { doigts: 'ecartee', vers: 'haut', palm: 'avant', size: 1.4 }, g: { la: [-13, -2, 2] }, d: { la: [13, -2.5, 2] } }],      // except the two of them
    [1.42, { mains: { turn: [0, 0.4, 9] } }],
    [1.68, { g: { la: [-3.2, 3, -6], turn: 0 } }], [1.74, { d: { la: [3.2, 3.6, -6], turn: 0 } }],      // behind him? Too narrow
    [1.84, { g: { out: [3.2, 2.4, 6] }, d: { out: [3.2, 2.4, 6, 3.14] }, x: [0, 0.9, 6] }],
    [2.2, { x: 0, g: { la: [-5, -6, 4], size: 1.55 } }], [2.25, { d: { la: [5, -0.5, 4], size: 1.55 } }, 'fx:pot:1.88', 'fx:fleur:2.42'],      // a cactus
    [2.4, '~normal', { bow: [0, 0.06, 0.8], d: { curl: [0, [0.3, 0.3, 7], 0, 0] } }],
    [3, '~sec', { coupe: { yaw: 0.686 }, yaw: 0.25, bow: 0, bouche: { w: 0.1 }, yeux: { w: 2.8, h: 4.4, garde: 1, dy: 7, pop: 3 } }, { oeilg: { dx: 20 } }], [3.1, { oeild: { dx: 20 } }],      // did it work?
    [3.28, { oeilg: { dx: 30 }, oeild: { dx: 10 } }], [3.46, { oeilg: { dx: 10 }, oeild: { dx: 30 } }], [3.64, { yeux: { dx: 20 } }],
    [3.76, { yeux: { h: 0.5 } }], [3.89, { yeux: { h: 4.4 } }],
    [4.02, { squash: -0.14, yeux: { dx: 0, w: 0.1 } }],
    [4.15, '~clac', 'droit', { yaw: 0.1, squash: 0.06, raide: 0, cheeks: 0.3, ombre: 1 }, 'yeux:enormes', { yeux: { dx: 1 } }, 'bouche:rire', bords(13.4, 9, { doigts: 'ecartee', vers: 'haut', palm: 'avant', size: 1.4 })],      // peekaboo!
    [4.29, '~normal', { squash: 0, mains: { turn: [0, 0.3, 4] } }],
    [4.68, '~elastique', { yaw: 0, squash: -0.18, cheeks: 0 }, 'yeux:heureux', 'bouche:grin'],
    [4.84, { squash: 0, flow: 1 }, 'mains:moufle', both({ de: [2.4, 6, 0] })], [5.1, 'mains:repos'],
    [5.3, null]] },
  /** He pulls the curl on his head like the cord of a lamp: click, he goes off like an old television. His hands, alone in the dark, look for each other and hug, until one of them remembers the cord. */
  clic: { nom: 'Clic', groupe: 'gags', temps: [
    [0, { lookX: 1, lookY: -1, nod: -0.15, g: { la: [-13, -5.5, 0] } }, 'yeux:grands', 'bouche:coin', 'fx:grave:1'],      // what is that, up there?
    [0.18, '~vif', { d: { la: [10, 12.5, 4], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.35 } }], [0.36, { tient: 'd' }],
    [0.5, '~sec', { tip: 0.25, lean: 0.14, squash: -0.06, lookX: 0, lookY: 0, d: { la: [15, 3, 5] } }, 'yeux:serres'], [0.74, { d: { up: 0 } }],
    [0.78, '~clac', 'droit', { tient: 0, raide: 1, flow: 0, coupe: { flow: 0 }, squash: -0.93, yaw: 0.436, ombre: 0, cheek: 0 }, { yeux: { w: 14, h: 0.8, dx: -0.1, garde: 1, chev: 0 }, bouche: { w: 0, x: -0.3 } }, 'fx:grave:0:fer'], [0.83, { corps: 0 }],      // click: only a line is left of him
    [1.02, { coupe: { 'oeilg.dx': -4.81, 'oeild.dx': -4.81 }, yeux: { w: 1.8, h: 2.4, dx: -4.81 } }], [1.16, { yeux: { h: 0 } }], [1.24, { yeux: { h: 2.4 } }], [1.36, { yeux: { w: 0, h: 0 } }],      // then a dot, then nothing
    [1.42, { coupe: { x: 90 }, x: 90 }, 'fx:chute'],
    [1.76, '~vif', { d: { doigts: 'ouverte', palm: 'arriere' } }], [1.82, { g: { vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.5 } }],      // where is he?
    [2.04, { mains: { vers: 'dedans', palm: 'avant', doigts: 'ouverte', size: 1.5 } }, { mains: { curl: [0.2, [0.4, 0.6, 5], [0.4, 0.6, 5, 1.5], [0.4, 0.6, 5, 3]] } }], ...[0, 1, 2].map((k) => [2.08 + k * 0.1, { g: { la: [-13 + k * 2, k % 2 ? 0 : -3, 4] }, d: { la: [13.5 - k * 2, k % 2 ? -2 : 1, 4] } }]),
    [2.38, '~sec', { g: { la: [-6.5, -1, 4] }, d: { la: [6.5, -1, 4] } }],      // somebody!
    [2.46, '~clac', bords(12.4, 3, { vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.7, turn: [0, 0.3, 12] })],
    [2.68, '~sec', { mains: { vers: [-0.3, 1, 0], doigts: 'molle', size: 2, turn: 0 }, g: { la: [-2.6, -2, 1], palm: [-1, 0, 0.5] }, d: { la: [2.6, -2, 5], palm: [-1, 0, -0.5] } }, { mains: { curl: [0.6, 1.2, 1.2, 1.2] } }],      // they hug each other
    [2.78, { g: { out: [2.6, 1.6, 7], turn: [0, 0.3, 7] }, d: { out: [2.6, 1.6, 7, 3.14], turn: [0, 0.3, 7, 3.14] } }, 'fx:calin:0.62'],
    [3.34, { d: { la: [6, 1, 5], vers: 'haut', palm: 'avant', doigts: 'index', size: 1.6 }, g: { la: [-9, -4, 1], vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 1.35 }, mains: { turn: 0 } }],      // the cord!
    [3.76, { d: { la: [10, 13, 4], doigts: 'ouverte', size: 1.35 } }], [3.92, { d: { doigts: 'poing' } }],
    [4.02, { d: { la: [11, 6, 4] }, g: { la: [-14, 9, 4] } }], [4.08, { coupe: { x: 0 }, x: 0, yeux: { w: 14, h: 0.8, dx: -0.1 } }],
    [4.2, '~vif', { corps: 1, squash: 0.02, yaw: 0, raide: 0, flow: 1, ombre: 1, cheek: 1, ecrit: '1', yeux: { garde: 0, dx: 0 } }, 'yeux:grands', 'bouche:sourire', 'fx:grave:1', { g: { la: [-14, 12, 4] } }, 'd:moufle', { d: { la: [13, 0, 2], size: 1 } }],      // click: he is back
    [4.32, '~normal', { squash: 0 }, 'fx:etincelles:9:0:14:lime'], [4.44, 'd:repos'], [4.46, { lookX: -1, lean: -0.1, tip: -0.1, rougir: 1 }, 'yeux:heureux', { g: { la: [-10, [14.6, 1.4, 4], 4], vers: [-1, -0.3, 0], palm: 'avant', doigts: 'ouverte', size: 1.4 } }],      // well done: a pat on the head
    [5, 'droit', { lookX: 0, rougir: 0 }, 'yeux:normaux', 'g:moufle', { g: { de: [2, 6, 0] } }], [5.22, 'g:repos'],
    [5.45, null]] },
});
})(window.P3);
