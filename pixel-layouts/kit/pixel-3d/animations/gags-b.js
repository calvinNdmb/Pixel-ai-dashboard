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
  /** He floats without a care, until he looks down: goodbye! He keeps his brave little smile. His skirt falls first, then his head. His hand has stayed up there, and waves on. */
  vertige: { nom: 'Vertige', groupe: 'gags', temps: [
    [0, '~mou', { y: 4.5, lean: -0.08, tip: 0.2 }, 'yeux:heureux', 'bouche:siffle', 'fx:notes:3'],
    [0.85, '~normal', { raide: 1, bow: 0.44, nod: 0.44, lean: 0, tip: 0 }, 'yeux:grands', { yeux: { dy: -1.9 } }, 'bouche:ronde'],      // oh. There is nothing under him
    [1.2, { gel: 1 }],      // everything stops, even his cubes: they have understood too
    [1.5, '~sec', { gel: 0, flow: 0, coupe: { flow: 0 }, curl: -0.4 }, { g: { la: [-13, -1, 2] }, d: { la: [7, -15, 6], vers: 'dedans', palm: [0, -1, -0.5], doigts: 'ouverte', size: 1.35 } }],      // he feels for a floor
    [1.62, { d: { out: -1, up: [-15, 3, 3] } }], [1.98, { d: { la: [13, -13, 6] } }],
    [2.12, '~lourd', { bow: -0.06, nod: 0, y: 5.5, chest: 0.2, belly: -0.25, lean: 0.06, tip: 0.18, curl: -0.3, pied: 1 }, 'yeux:tristes', 'bouche:sourire', { d: { la: [15, 9, 4], vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 1.4 } }],      // well, goodbye...
    [2.5, { d: { curl: [0.3, [1.2, 1.2, 2.6], [1.2, 1.2, 2.6], [1.2, 1.2, 2.6]] } }],      // ... with the fingers only
    [3.25, '~clac', { pend: 12.5, waist: 0.35, chest: 0, belly: 0, flare: 0.35, d: { curl: [0.2, 0.3, 0.3, 0.3] } }, 'fx:chute'],      // his skirt falls first. The smile does not move
    [3.95, { pend: 0, y: -7, waist: 0, squash: -0.82, wide: -0.08, flare: 0, bow: 0, lean: 0, tip: 0, curl: 0, shake: 0.22, coupe: { y: -7, pend: 0, waist: 0 } }, 'fx:eclats:10'], [4.08, '~elastique', { shake: 0, squash: -0.76 }],      // then the rest of him
    [4.35, '~vif', { yeux: { w: 2.8, h: 3.4, ang: 0, pop: 3, by: 9, garde: 1 }, oeilg: { bx: -6 }, oeild: { bx: 0 } }], [4.5, { d: { turn: [0, 0.35, 2] } }],      // two eyes look out of the puddle: the hand up there is still waving
    [5.15, '~sec', { d: { la: [15, -13.5, 4], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.2, turn: 0 } }],
    [5.34, { tient: 'd' }, 'yeux:heureux', 'bouche:grin'], [5.42, '~vif', { d: { la: [9.5, 15, 4] } }], [5.48, { squash: 0.08, wide: 0, coupe: { 'oeilg.by': 0, 'oeild.by': 0, 'oeilg.bx': 0, 'oeild.bx': 0 } }], [5.56, { y: 0 }],      // he hangs himself up again
    [5.76, { tient: 0, squash: 0, pied: 0, flow: 1 }, { d: { doigts: 'ouverte' } }, 'g:repos'],
    [6.05, 'd:moufle', { d: { de: [1.6, 6, 0] } }], [6.22, 'd:repos', 'yeux:repos', 'bouche:repos'],
    [6.5, null]] },
  /** His hand starts him like a lawnmower, by the cord on his head. The third pull works so well that he leaves without his hands: they run after him, on two fingers. */
  demarre: { nom: 'Démarre', groupe: 'gags', temps: [
    [0, { squash: -0.1, lean: -0.12, raide: 1, flow: 0 }, 'yeux:malins', 'bouche:coin', { d: { la: [8, 11, 4], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.3 } }], [0.1, { g: { la: [-14, -6, 4], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.2 }, tient: 'd' }],
    [0.4, '~sec', { squash: 0.1, lean: 0.24, neck: 1, d: { la: [15.5, 16.5, 4] } }],      // first pull
    [0.6, '~vif', { squash: -0.06, lean: -0.06, neck: 0, x: [0, 0.4, 6], d: { la: [8, 11, 4] } }, 'fx:jet:0.15:8:-13:26:5:fer:28'],
    [0.9, { x: 0, squash: -0.1, curl: -0.4, lookX: 1, lookY: -1 }, 'yeux:mefiants', 'bouche:serree'],      // hm. He looks up at the cord
    [1.24, '~sec', { squash: 0.12, lean: 0.28, neck: 1.6, d: { la: [16, 17.5, 4] } }],      // second pull: he coughs longer
    [1.44, '~vif', { squash: 0, lean: -0.08, neck: 0, x: [0, 0.5, 6], jelly: 0.5, lookX: 0, lookY: 0, d: { la: [8, 11, 4] } }, 'fx:jet:0.3:8:-13:26:5:fer:26'],
    [1.86, '~normal', { x: 0, jelly: 0, squash: -0.26, lean: -0.26, twist: -0.35, curl: -0.6 }, 'visage:effort', { d: { la: [4, 7, 5] } }],      // he takes a run-up
    [2.32, '~clac', { squash: 0.24, lean: 0.36, twist: 0, neck: 1, d: { la: [16, 17.5, 4] } }],      // third pull
    [2.48, '~sec', { tient: 0, squash: -0.04, lean: -0.26, neck: 0, x: [0, 0.4, 6], course: 1, lookX: -1 }, 'yeux:grands', 'bouche:bave', { bouche: { wag: [0, 0.8, 3] } }, 'fx:jet:0.1:7:-13:46:14:or:60', 'fx:derape:-1:0.2'],      // it catches!
    [2.63, '~normal', { lobeg: [0, 1.7, 5], lobec: [0, 1.7, 5, 2], lobed: [0, 1.7, 5, 4] }], [2.95, { x: [4, 0.4, 6] }],
    [3.25, '~clac', { x: -90, squash: -0.4, wide: 0.6, shake: 0.2 }, 'fx:contour:0.32'], [3.37, { shake: 0 }],      // gone! His hands are still there
    [3.68, '~vif', { mains: { vers: [1, 0.5, 0], palm: [0, 0.6, 1], doigts: 'ecartee', size: 1.6 }, g: { la: [-10, -3, 4] }, d: { la: [11, 4, 4] } }], [3.76, { g: { la: [-8.4, 1, 4] } }],      // nobody?
    [4.14, '~sec', { d: { la: [13, 9, 4], vers: 'dedans', palm: 'avant', doigts: 'index', size: 1.5 } }], [4.2, { g: { la: [-11, 3, 4], vers: 'haut', palm: 'avant' } }],      // that way!
    [4.56, { g: { la: [-7, -14, 4], vers: [-0.3, -1, 0], palm: 'avant', doigts: 'deux', size: 1.5 }, d: { la: [8, -14, 4], vers: [0.3, -1, 0], palm: 'avant', doigts: 'deux' } }],
    [4.68, '~vif', { mains: { ang: [58, [2, 34, 4], [-2, -34, 4], -9] } }], ...[0, 1, 2, 3].map((k) => [4.74 + k * 0.12, { g: { la: [-8 - k * 1.5, k % 2 ? -13.5 : -15, 4] }, d: { la: [7 - k * 1.5, k % 2 ? -15 : -13.5, 4] } }]),
    [5.2, '~sec', { g: { la: [-90, -14, 4] }, d: { la: [-90, -14, 4] } }],      // they run after him, on two fingers
    [5.4, '~clac', { coupe: { x: 90, mains: 1 }, x: [0, 0.3, 6], lean: 0.3, sway: -0.4, squash: -0.1, wide: 0, lobeg: 0, lobec: 0, lobed: 0, lookX: 0 }, 'visage:joie'],      // he has gone round the world...
    [5.54, { coupe: { mains: 1 } }, bords(13.9, 2, { vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.3 })], [5.6, '~vif', { lean: 0, sway: 0 }],      // ... and here he is again, between his two hands
    [5.85, { x: 0, course: 0, squash: -0.12 }, 'fx:jet:0.2:8:-13:26:8:fer:30'],      // one last cough: he stops
    [6.2, 'droit', 'yeux:repos', 'bouche:repos', 'mains:repos'],
    [6.55, null]] },
  /** Thin as a biscuit, he turns sideways to hide: perfect, he is only a line. But he forgot his two hands, in plain sight. They have an idea: a cactus. */
  cactus: { nom: 'Caché !', groupe: 'gags', temps: [
    [0, '~vif', { g: { la: [-13, -5.5, 0] }, d: { la: [13, -6, 0] }, yaw: -0.35, lookX: -1, flow: -8 }, 'yeux:mefiants', 'bouche:coin'],
    [0.42, { yaw: 0.45, lookX: 1 }],      // is somebody coming?
    [0.85, { yaw: 0.2, lookX: 0, squash: -0.18, bow: 0.12 }, 'yeux:malins', 'bouche:grin'],      // he knows where to hide
    [1.4, '~clac', { yaw: -1.1348, wide: -0.88, squash: 0.06, bow: 0, raide: 1, ombre: 0.5 }],      // nobody here!
    [2, '~vif', { mains: { doigts: 'ecartee', vers: 'haut', palm: 'avant', size: 1.4 }, g: { la: [-13, -2, 2] }, d: { la: [13, -2.5, 2] } }],      // except the two of them
    [2.12, { mains: { turn: [0, 0.2, 4] } }],
    [2.5, '~sec', { g: { la: [-3.2, 3, -6], turn: 0 } }], [2.58, { d: { la: [3.2, 3.6, -6], turn: 0 } }],      // behind him? Too narrow
    [3.02, { g: { la: [-5, -6, 4], size: 1.55 } }], [3.1, { d: { la: [5, -0.5, 4], size: 1.55 } }, 'fx:pot:1.68', 'fx:fleur:2.3'],      // a cactus
    [3.25, '~normal', { bow: [0, 0.05, 0.8] }],
    [3.7, '~lourd', { coupe: { yaw: 0.25 }, yaw: 0.25, bow: 0, bouche: { w: 0.1 }, yeux: { w: 2.8, h: 4, ang: 0, squint: 0, garde: 1, dy: 7, dx: 20, pop: 3 } }],      // did it work?
    [3.95, { lean: -0.12 }], [4.4, { lean: 0.12 }],      // he looks on one side, then on the other
    [4.72, { squash: -0.12, lean: 0 }],
    [4.8, '~clac', 'droit', { yaw: 0.1, squash: 0.06, raide: 0, cheeks: 0.2, ombre: 1, coupe: { 'oeilg.dx': 0, 'oeild.dx': 0, 'oeilg.dy': 0, 'oeild.dy': 0, 'oeilg.pop': 0, 'oeild.pop': 0 } }, 'yeux:grands', 'bouche:rire', bords(13.4, 9, { doigts: 'ecartee', vers: 'haut', palm: 'avant', size: 1.4 })],      // peekaboo!
    [4.95, '~normal', { squash: 0, mains: { turn: [0, 0.25, 2.4] } }],
    [5.65, { yaw: 0, cheeks: 0, squash: -0.08, flow: 1 }, 'yeux:repos', 'bouche:repos', 'mains:moufle', both({ de: [2.4, 6, 0], turn: 0 })], [5.85, { squash: 0 }, 'mains:repos'],
    [6.2, null]] },
  /** He pulls the curl on his head like the cord of a lamp: click, he goes off like an old television. His hands, alone in the dark, look for each other and hug, until one of them remembers the cord. */
  clic: { nom: 'Clic', groupe: 'gags', temps: [
    [0, { lookX: 1, lookY: -1, nod: -0.15, g: { la: [-13, -5.5, 0] } }, 'yeux:normaux', 'bouche:coin', 'fx:grave:1'],      // what is that, up there?
    [0.22, '~vif', { d: { la: [10, 12.5, 4], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.35 } }], [0.44, { tient: 'd' }],
    [0.62, '~sec', { tip: 0.25, lean: 0.14, squash: -0.06, d: { la: [15, 3, 5] } }], [0.95, { d: { up: 0 } }],
    [1, '~clac', 'droit', { tient: 0, raide: 1, flow: 0, coupe: { flow: 0 }, squash: -0.93, yaw: 0.436, ombre: 0, cheek: 0, lookX: 0, lookY: 0 }, { yeux: { w: 14, h: 0.8, dx: -0.1, garde: 1, chev: 0 }, bouche: { w: 0, x: -0.3 } }, 'fx:grave:0:fer'], [1.05, { corps: 0 }],      // click: only a line is left of him
    [1.42, { coupe: { 'oeilg.dx': -4.81, 'oeild.dx': -4.81 }, yeux: { w: 1.8, h: 2.4, dx: -4.81 } }],      // then a dot...
    [2.02, { coupe: { x: 90 }, x: 90 }, 'fx:chute'],      // ... then nothing
    [2.25, '~vif', { d: { doigts: 'ouverte', palm: 'arriere' } }], [2.33, { g: { vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.5 } }],      // where is he?
    [2.62, { mains: { vers: 'dedans', palm: 'avant', doigts: 'ouverte', size: 1.5 } }, { mains: { curl: [0.2, [0.4, 0.4, 3], [0.4, 0.4, 3, 1.5], [0.4, 0.4, 3, 3]] } }], ...[0, 1, 2].map((k) => [2.68 + k * 0.14, { g: { la: [-13 + k * 2, k % 2 ? 0 : -3, 4] }, d: { la: [13.5 - k * 2, k % 2 ? -2 : 1, 4] } }]),
    [3.08, '~sec', { g: { la: [-6.5, -1, 4] }, d: { la: [6.5, -1, 4] } }],      // somebody!
    [3.18, bords(12.4, 3, { vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.6 })],
    [3.5, { mains: { vers: [-0.3, 1, 0], doigts: 'molle', size: 2 }, g: { la: [-2.6, -2, 1], palm: [-1, 0, 0.5] }, d: { la: [2.6, -2, 5], palm: [-1, 0, -0.5] } }, { mains: { curl: [0.6, 1.2, 1.2, 1.2] } }],      // they hug each other
    [3.62, { g: { out: [2.6, 0.9, 2.5], turn: [0, 0.16, 2.5] }, d: { out: [2.6, 0.9, 2.5, 3.14], turn: [0, 0.16, 2.5, 3.14] } }, 'fx:calin:0.7'],
    [4.28, { d: { la: [6, 1, 5], vers: 'haut', palm: 'avant', doigts: 'index', size: 1.6 }, g: { la: [-9, -4, 1], vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 1.35 }, mains: { turn: 0 } }],      // the cord!
    [4.66, { d: { la: [10, 13, 4], doigts: 'ouverte', size: 1.35 } }], [4.82, { d: { doigts: 'poing' } }],
    [4.94, { d: { la: [11, 6, 4] }, g: { la: [-12.6, 6, 4] } }],
    [5, '~vif', { coupe: { x: 0, 'oeilg.w': 14, 'oeild.w': 14, 'oeilg.h': 0.8, 'oeild.h': 0.8, 'oeilg.dx': -0.1, 'oeild.dx': -0.1 }, x: 0, corps: 1, squash: 0.02, yaw: 0, raide: 0, flow: 1, ombre: 1, cheek: 1, ecrit: '1' }, 'yeux:normaux', 'bouche:sourire', 'fx:grave:1', 'fx:etincelles:7:0:14:lime', { g: { la: [-12.6, 10.5, 4] } }, 'd:moufle', { d: { la: [13, 0, 2], size: 1 } }],      // click: he is back
    [5.12, '~normal', { squash: 0 }], [5.3, 'd:repos'], [5.4, { lookX: -1, lean: -0.1, tip: -0.1, rougir: 1, g: { la: [-10, [14.6, 1, 2.6], 4], vers: [-1, -0.3, 0], palm: 'avant', doigts: 'ouverte', size: 1.4 } }], [5.62, 'yeux:heureux'],      // well done: a pat on the head
    [6.2, 'droit', { lookX: 0, rougir: 0 }, 'yeux:repos', 'bouche:repos', 'g:moufle', { g: { de: [2, 6, 0] } }], [6.36, 'g:repos'],
    [6.45, null]] },
});
})(window.P3);
