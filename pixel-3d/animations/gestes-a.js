/* gestes-a: he waves, jumps, spins and walks. */
((P3) => {
'use strict';
const { both, bords } = P3;
const cloche = (t, s, a, b = 0.5) => [t, { roll: a * s, x: -1.8 + 15 * a * s, sway: b * s }, `fx:jet:0.1:${s > 0 ? 9 : -10}:-13:${24 * s}:16:lime:30:code`];      // he swings like a bell hung by the top of his head
const salut = (t) => [0.5, -0.3, 0.5, 0].map((turn, k) => [t + k * 0.13, { d: { turn } }]);      // the big hand waves by itself, as he did
const PRESSE = { vers: [1, 0.15, 0.2], palm: [0, -1, 0.35], doigts: 'ecartee' };      // a hand laid flat on top of him, fingers outwards
/** A coin that rattles on the floor, faster and faster, lower and lower. k: which quarter of a turn of its edge, from 0 to 17. */
const piece = (k) => {
  const a = 0.42 * (1 - k / 18), [side, front] = [[1, 0], [0, 1], [-1, 0], [0, -1]][k % 4];
  return [1.64 + 0.085 * k - 0.0013 * k * k, { yaw: 0.436 + a * side, pitch: -1.42 + 0.3 * a * front, y: -20.4 + 11 * a, fx: side && k < 14 ? `etincelles:2:${side * 11}:-8` : [] }];
};
/** One step of the hand that serves as legs (index and middle finger). t: when, d: how long, x: from where, dx: how far, f: 1 when the index is in front, -1 when it is the middle finger. The foot in front does not move on the floor; the other one is lifted over it. */
const jambes = (t, d, x, dx, f) => {
  const a = f * dx > 0 ? 16 : 0, la = (u) => ({ la: [u + 0.7, -13.3, -2.2], palm: [dx < 0 ? 0.7 : -0.7, 0, -0.7] });
  return [[t, { d: { ...la(x), ang: [58, -a, a, -9], curl: [2.2, -0.35 * f, 0.35 * f, 3.9] } }], [t + d / 2, { d: { ...la(x + dx / 2), ang: [58, 0, 0, -9], curl: [2.2, f > 0 ? 0 : 1.6, f > 0 ? 1.6 : 0, 3.9] } }]];
};
/** The same step, with him on top. */
const pas = (t, x, dx, f, ...more) => { const [a, b] = jambes(t, 0.24, x, dx, f); return [[...a, { x, y: 2.2, squash: -0.08, lean: 0.08 * f, g: { de: [dx < 0 ? 1.4 + 1.2 * f : -1.4 - 0.9 * f, 1, 0] } }, ...more], [...b, { x: x + dx / 2, y: 4, squash: 0.06, lean: 0 }]]; };
P3.effets({
  /** A small cross of white cubes that shines for a moment on a point of him: a tooth, for instance. */
  brille: (P, x = 0, y = 0, size = 1.5) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([u, v]) => P.cubes.spawn(null, null, {
    life: 0.45, sign: '', colour: 'vapeur', path: (age, t) => { const c = P.onBody(+x, +y, 3), k = +size * Math.sin(t * Math.PI); return [c.x + u * k, c.y + v * k, c.z + 1, u || v ? k * 0.7 : k, [0, 0, 0]]; },
  })),
  /** A question that hangs in the air until his head knocks it out of the picture. */
  question: (P, seconds = 1) => P.cubes.spawn(null, null, { life: +seconds, sign: '?', colour: 'or', path: (age) => [1.2, 6 + 0.35 * Math.sin(age * 5), 7, 3.7 * Math.min(1, age / 0.12), [P3.PITCH, 0.2, 0]], after: (b) => b.v.set(8, 130, 5) }),
});
P3.animations({
  /** He waves so hard that the wave changes owner: the big hand stops dead in the air, and it is he who swings under it. */
  coucou: { nom: 'Coucou', groupe: 'gestes', temps: [
    [0, { squash: -0.16, lean: -0.2, x: -1, curl: -0.5, lookX: 1, lookY: 1, zoom: 0.93 }, 'bouche:sourire', { d: { la: [13.6, -10, 4], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.2 } }],
    [0.28, '~sec', { squash: 0.18, lean: 0.12, x: -1.8, curl: 0.7, lookX: 0, lookY: 0, jolt: [0, 40] }, 'visage:joie', { d: { la: [15.2, 11.8, 4], size: 1.5 } }, 'fx:eclats:4'],
    [0.34, { d: { doigts: 'ecartee', turn: -0.2 } }],
    [0.48, '~vif', { squash: 0.03, lean: -0.08, d: { turn: 0.5 } }], [0.68, { lean: 0.08, d: { turn: -0.24 } }], [0.88, { lean: -0.08, d: { turn: 0.5 } }], [1.08, { lean: 0.08, d: { turn: -0.24 } }],
    [1.28, '~sec', { lean: 0, d: { turn: 0 }, g: { la: [-16.4, 8, 3] } }, 'yeux:grands'],
    cloche(1.28, 1, 0.28), cloche(1.48, -1, 0.3), cloche(1.68, 1, 0.35), cloche(1.88, -1, 0.32), cloche(2.08, 1, 0.38), cloche(2.28, -1, 0.26, 0.4),
    [2.45, { raide: 1, x: -4.8 }, 'yeux:normaux', 'bouche:serree'],
    [2.66, 'yeux:grands', { yaw: 0.6, oeilg: { dx: -2, dy: 2 }, oeild: { dx: 2, dy: 2 }, lookX: 1, lookY: -1 }],
    ...salut(2.86),      // hello, says the hand
    [3.2, 'yeux:jaillis', 'bouche:ronde', { yeux: { pop: 7, by: 2 }, oeilg: { bx: -1.2 }, oeild: { bx: -0.6 } }],
    ...salut(3.4),
    [3.86, '~vif', 'visage:joie', { roll: 0, x: 0, sway: 0, yaw: 0, lookX: 0, lookY: 0, raide: 0, zoom: 1 }],
    [3.94, '~normal', 'mains:repos'],
    [4.4, null]] },
  /** His own hands press him like a spring; he leaves through the top of the picture and comes back through the bottom, as in an old video game. */
  saute: { nom: 'Saute', groupe: 'gestes', temps: [
    [0, '~sec', { chest: 0.3, squash: 0.06, lookY: -1 }, 'yeux:normaux', 'bouche:sourire', bords(8.6, 17.2, { ...PRESSE, size: 1.4 })],
    [0.34, '~clac', { pied: 1, y: -6.5, squash: -0.24, chest: 0, curl: -0.5, lookY: 0, raide: 1 }, 'bouche:serree', bords(6.6, -1.1)],      // down to the floor, and flat against it
    [0.53, { squash: -0.44 }, 'yeux:grands', { yeux: { garde: 1 } }, bords(6.6, -5.5)],
    [0.72, { squash: -0.64, flare: 0.25, shake: 0.2, flow: -8 }, 'yeux:enormes', 'bouche:dents', { yeux: { garde: 1, dy: 1, dx: 0.4 }, bouche: { w: 2, up: 2.6, down: 3, y: -1 } }, bords(6.8, -9.3)], [0.82, { shake: 0, x: [0, 0.35, 14] }],
    ...[1, 2, 3, 0].map((k, i) => [0.92 + i * 0.08, both({ curl: [0, 1, 2, 3].map((f) => (f && f === k ? -0.7 : 0)) })]),      // ready? His fingers drum on his head
    [1.24, { squash: 1.3, flare: -0.3, x: 0 }, 'bouche:ronde', 'fx:contour:0.2'],
    [1.29, '~sec', { y: 62, shake: 0.4, ombre: 0 }, bords(13.4, -3, { doigts: 'ecartee', vers: 'haut', palm: 'avant' })], [1.44, { shake: 0 }],
    [1.54, '~vif', { coupe: { x: -10, y: -70, squash: 0 }, x: -10, y: -70, squash: 0, pied: 0, flare: 0, curl: 1.1, meche: 0.5, g: { doigts: 'index', up: [-2, 0.9, 3.2] } }, 'fx:question:0.97'], [1.62, { d: { doigts: 'index', up: [-2, 0.9, 3.2] } }],
    [1.92, '~sec', { x: 0, allure: 18, fx: (P) => { P.pose.y = P.frameBox.y0 - 12.2; } }],      // a fin, along the bottom of the picture
    [2.5, { y: 3, squash: 0.22, curl: 0.4, meche: 0, ombre: 1, flow: 1 }, bords(14, 8.6, { doigts: 'ecartee', size: 1.3 }), 'fx:eclats:8:1.3'],
    [2.68, '~vif', { squash: 0.05, y: [3, 0.3, 1.4] }], [2.76, { nod: -0.3, yeux: { dy: 3.6 } }], [3.02, { nod: 0.3, yeux: { dy: -1.4 } }], [3.26, 'yeux:fermes'], [3.34, 'yeux:grands'],
    [3.44, '~sec', { y: -6.5, pied: 1, squash: -0.36, flare: 0.3, nod: 0, raide: 0 }, 'visage:joie', 'fx:poussiere:8'],
    [3.6, '~vif', { y: 0, squash: 0, flare: 0, curl: 0 }], [3.7, 'g:repos'], [3.8, 'd:repos'], [3.9, { pied: 0 }],
    [4.25, null]] },
  /** As thin as a coin, he spins like one: he pulls his own curl like a cord, whirls, rattles and ends flat on the floor. Only his eyes stand up to look. */
  tourne: { nom: 'Tourne', groupe: 'gestes', temps: [
    [0, '~sec', { yaw: 0.5, twist: 0.35, y: -0.6, squash: -0.06, lookX: 1, lookY: -1, d: { la: [14, 14.5, 3], vers: [-0.6, -1, 0], palm: 'dedans', doigts: 'ouverte', size: 1.3 }, g: { la: [-14.5, -8, 3] } }, 'yeux:grands', 'bouche:coin', { oeilg: { dx: -1.8, dy: 2.2 }, oeild: { dx: 1.8, dy: 2.2 } }],
    [0.16, { d: { la: [11.5, 15, 3] } }], [0.24, { tient: 'd', d: { doigts: 'pince' } }],
    [0.32, '~lourd', { twist: 0.6, lean: -0.22, squash: -0.14, d: { la: [18, 14.5, 3] } }, 'yeux:serres', 'bouche:dents'],
    [0.64, '~sec', { tient: 0, twist: 0, lean: 0, y: -6, squash: 0.14, flare: -0.45, lobec: 1.5, flow: -8, lookX: 0, lookY: 0, tour: -1, d: { la: [14.8, 11, 3], vers: 'haut', palm: 'avant', doigts: 'ecartee' }, g: { la: [-13, 6, 3], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.3 } }, 'visage:joie', 'fx:eclats:6:1.4'],
    [0.72, '~normal'], [0.78, { tour: -1 }, 'fx:eclats:6:1.4'], [0.92, { tour: -1 }, 'fx:eclats:6:1.4'], [1.07, { tour: -1 }], [1.26, { tour: -1, roll: 0.2 }, 'yeux:enormes', 'bouche:ronde'],
    [1.52, '~sec', { yaw: 0.436, roll: 0, pitch: -1.42, y: -16, squash: 0, flare: 0, lobec: 0, raide: 1 }, bords(14.6, 1, { vers: 'bas', palm: 'arriere', doigts: 'molle' })],
    [1.62, '~clac', both({ up: [1, 0.6, 7] })], ...Array.from({ length: 18 }, (_, k) => piece(k)), [2.78, { yaw: 0.436, pitch: -1.42, y: -20.4, shake: 0.3 }, 'yeux:normaux', bords(14.2, -5)], [2.9, { shake: 0 }],
    [3.2, '~sec', 'oeilg:grands', { pitch: -1.28, y: -19.4, oeilg: { pop: 9, w: 3, dy: 0 }, g: { la: [-13.6, -2.6, 4], doigts: 'ecartee' } }], [3.32, 'oeild:grands', { oeild: { pop: 9, w: 3, dy: 0 }, d: { la: [15, -2.6, 4], doigts: 'ecartee' } }],
    [3.56, { oeilg: { bx: 2.4 }, oeild: { bx: -2.4 } }], [3.8, { oeilg: { bx: -2.4 }, oeild: { bx: 2.4 } }], [4.0, { yeux: { bx: -1.8 } }],
    [4.1, { d: { la: [7, -17, -10], vers: [-0.3, -1, 0], palm: 'dedans', doigts: 'pince', size: 1.3 } }],
    [4.24, { tient: 'd', d: { la: [7, 18.6, 2] }, pitch: 0, y: -4, roll: 0.12, yaw: 0, neck: 3, wide: -0.18, squash: 0.12, flare: -0.4, sway: 0.35 }, 'yeux:fermes', 'bouche:langue', { g: { la: [-14.4, -11, 3], vers: 'bas', palm: 'arriere', doigts: 'molle' } }], [4.45, '~vif', { sway: -0.3 }], [4.65, { sway: 0.2 }],
    [4.8, '~sec', { d: { la: [9, 16.6, 2] }, neck: 0, wide: 0, roll: 0, y: 0, sway: 0, flare: 0, raide: 0, flow: 1, squash: 0.1 }, 'visage:joie', 'fx:eclats:8'],
    [4.94, { tient: 0, y: 1.6, squash: 0.08, curl: 0.3 }, bords(14.6, 9, { vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.2 })], [5.2, '~vif', { y: 0, squash: 0, curl: 0 }, 'mains:repos'],
    [5.5, null]] },
  /** He has no legs, so he borrows a hand: it walks on two fingers under his hem while he struts like a star. He stops to pose; his legs do not. */
  marche: { nom: 'Marche', groupe: 'gestes', temps: [
    [0, '~vif', { yaw: 0.52, bow: 0.16, lean: 0.1, flow: -8, zoom: 0.93 }, 'yeux:grands', 'bouche:sourire', 'd:deux', { oeilg: { dx: -1.8, dy: -1.6 }, oeild: { dx: 1.8, dy: -1.6 }, d: { la: [15.8, -2, 4], vers: 'bas', palm: 'arriere', size: 1.3, len: [1, 1.4, 1.3, 1], ang: [58, 16, -16, -9] } }],
    [0.18, { d: { ang: [58, -16, 16, -9] } }], [0.3, { d: { ang: [58, 16, -16, -9] } }], [0.42, '~sec', { squash: -0.2, y: -0.8, d: { ang: [58, -16, 16, -9] } }, 'bouche:grin'],
    [0.56, { squash: 0.14, x: 4.8, y: 4.6, yaw: -0.35, chest: 0.28, bow: -0.2, nod: -0.12, lean: 0, curl: 0.4, d: { la: [5.5, -13.3, -2.2], palm: [0.7, 0, -0.7], size: 1.6 }, g: { de: [2.6, 1, 0], doigts: 'poing', vers: 'avant', palm: 'bas' } }, 'yeux:mefiants', 'bouche:siffle'],
    [0.68, '~vif'], ...pas(0.7, 4.8, -2.8, 1), ...pas(0.94, 2, -2.8, -1, 'fx:notes:1'), ...pas(1.18, -0.8, -2.8, 1),
    [1.42, '~sec', { x: -3.6, y: 2.2, yaw: 0.6, squash: -0.14, lean: -0.12, g: { de: [-2.6, 2, 0] } }, 'fx:derape:1:0.2'], jambes(1.42, 1, -3.6, 2.5, 1)[0],
    [1.56, '~vif'], ...pas(1.58, -3.6, 2.5, 1, 'fx:notes:2'), ...pas(1.82, -1.1, 2.4, -1),
    [2.06, '~sec', { x: 1.3, y: 3, yaw: 0.436, lean: 0, waist: 0.3, bow: -0.1, squash: 0.08, g: { at: [17.6, -6.6, 1.6], vers: [-1, -0.25, 0.1], palm: 'arriere', size: 1.2 } }, 'yeux:fermes', 'bouche:grin'],
    ...[0, 1, 2, 3, 4, 5, 6].flatMap((k) => jambes(2.06 + k * 0.2, 0.2, 1.3 + k * 4.4, 4.4, k % 2 ? -1 : 1)), jambes(3.46, 1, 32.1, 4.4, -1)[0], [2.2, '~normal'], [2.5, { curl: 1.6, nod: -0.24, fx: 'brille:3.7:-0.7' }], [2.66, { curl: 0.4, nod: -0.1 }],
    [3.1, 'oeild:normaux'], [3.24, 'yeux:grands', 'bouche:ronde', { yeux: { dy: -2.4 }, nod: 0.35, bow: 0.12 }], [3.52, { yeux: { dy: 0.5 }, nod: 0, bow: 0 }, 'bouche:serree'],
    [3.7, '~sec', { y: -7, neck: 8, long: 5, chest: 0.2, waist: 0, squash: 0, curl: 1, g: { la: [-13, 3, 4], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.3, turn: 0.35 } }, 'yeux:enormes'], [3.82, { g: { turn: -0.35 } }],
    [3.94, '~clac', { neck: 0, long: 0, squash: -0.42, flare: 0.3, pied: 1, shake: 0.4 }, 'yeux:serres', 'fx:poussiere:12'], [4.02, { g: { la: [-12, 3, -7], turn: 0 } }], [4.08, { shake: 0 }],
    [4.14, '~vif', { squash: -0.12, flare: 0.1, chest: 0, curl: 0 }, 'yeux:mefiants', 'bouche:siffle', { oeilg: { dx: -2 }, oeild: { dx: 2 }, g: { la: [13, 5, -7], vers: [-0.4, 1, 0], palm: [1, 0, 0.4], doigts: 'index', size: 1.5 } }],      // come here! (the hand goes round behind him)
    ...[4.34, 4.54].flatMap((t) => [[t, { g: { curl: [2.2, 1.8, 3.9, 3.9] } }], [t + 0.11, { g: { la: [15.8, 4, 4], curl: [2.2, 0, 3.9, 3.9] } }]]),
    ...[0, 1, 2, 3].flatMap((k) => jambes(4.46 + k * 0.08, 0.08, 29 - k * 7, -7, k % 2 ? -1 : 1)),
    [4.76, '~sec', { roll: 0.2 }], [4.82, { roll: 0, y: 5, squash: 0.2, flare: -0.2, pied: 0 }, 'visage:joie'], jambes(4.82, 1, 1.3, -3.5, 1)[0],
    [4.86, { g: { la: [14, 0, -7] } }], [4.96, { g: { la: [-9, -3, -7] } }], [5.08, '~normal', { x: 0, y: 0, squash: 0, flare: 0, yaw: 0, flow: 1, zoom: 1 }, 'mains:repos'],
    [5.5, null]] },
});
})(window.P3);
