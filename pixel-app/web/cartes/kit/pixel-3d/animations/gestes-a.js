/* gestes-a: he waves, jumps, spins and walks. */
((P3) => {
'use strict';
const { both, bords } = P3;
const cloche = (t, s, a, b = 0.5) => [t, { roll: a * s, x: -1.8 + 15 * a * s, sway: b * s }, `fx:jet:0.1:${s > 0 ? 9 : -10}:-13:${24 * s}:16:lime:30:code`];      // he swings like a bell hung by the top of his head
const salut = (t) => [0.5, -0.3, 0.5, 0].map((turn, k) => [t + k * 0.17, { d: { turn } }]);      // the big hand waves by itself, as he did
const PRESSE = { vers: [1, 0.15, 0.2], palm: [0, -1, 0.35], doigts: 'ecartee' };      // a hand laid flat on top of him, fingers outwards
/** A coin that rattles on the floor, faster and faster, lower and lower. k: which quarter of a turn of its edge, from 0 to 13. */
const piece = (k) => {
  const a = 0.42 * (1 - k / 14), [side, front] = [[1, 0], [0, 1], [-1, 0], [0, -1]][k % 4];
  return [1.86 + 0.1 * k - 0.0018 * k * k, { yaw: 0.436 + a * side, pitch: -1.42 + 0.3 * a * front, y: -20.4 + 11 * a, fx: side && k < 11 ? `etincelles:2:${side * 11}:-8` : [] }];
};
/** One step of the hand that serves as legs (index and middle finger). t: when, d: how long, x: from where, dx: how far, f: 1 when the index is in front, -1 when it is the middle finger. The foot in front does not move on the floor; the other one is lifted over it. */
const jambes = (t, d, x, dx, f) => {
  const a = f * dx > 0 ? 16 : 0, la = (u) => ({ la: [u + 0.7, -13.3, -2.2], palm: [dx < 0 ? 0.7 : -0.7, 0, -0.7] });
  return [[t, { d: { ...la(x), ang: [58, -a, a, -9], curl: [2.2, -0.35 * f, 0.35 * f, 3.9] } }], [t + d / 2, { d: { ...la(x + dx / 2), ang: [58, 0, 0, -9], curl: [2.2, f > 0 ? 0 : 1.6, f > 0 ? 1.6 : 0, 3.9] } }]];
};
/** The same step, with him on top. */
const pas = (t, x, dx, f, ...more) => { const [a, b] = jambes(t, 0.3, x, dx, f); return [[...a, { x, y: 2.2, squash: -0.08, lean: 0.08 * f, g: { de: [dx < 0 ? 1.4 + 1.2 * f : -1.4 - 0.9 * f, 1, 0] } }, ...more], [...b, { x: x + dx / 2, y: 4, squash: 0.06, lean: 0 }]]; };
P3.effets({
  /** A small cross of white cubes that shines for a moment on a point of him: a tooth, for instance. */
  brille: (P, x = 0, y = 0, size = 1.5) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([u, v]) => P.cubes.spawn(null, null, {
    life: 0.45, sign: '', colour: 'vapeur', path: (age, t) => { const c = P.onBody(+x, +y, 3), k = +size * Math.sin(t * Math.PI); return [c.x + u * k, c.y + v * k, c.z + 1, u || v ? k * 0.7 : k, [0, 0, 0]]; },
  })),
  /** A question that hangs in the air until his head knocks it out of the picture. */
  question: (P, seconds = 1) => P.cubes.spawn(null, null, { life: +seconds, sign: '?', colour: 'or', path: (age) => [1.2, 6 + 0.35 * Math.sin(age * 5), 7, 3.7 * Math.min(1, age / 0.12), [P3.PITCH, 0.2, 0]], after: (b) => b.v.set(8, 130, 5) }),
});
P3.animations({
  /** He waves so hard that the wave changes owner: the big hand stops dead in the air, and it is he who swings under it. Then the hand says hello to him, and he answers. */
  coucou: { nom: 'Coucou', groupe: 'gestes', temps: [
    [0, { squash: -0.16, lean: -0.2, x: -1, curl: -0.5, lookX: 1, lookY: 1, zoom: 0.93 }, { d: { la: [13.6, -10, 4], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.2 } }],
    [0.32, '~sec', { squash: 0.16, lean: 0.12, x: -1.8, curl: 0.7, lookX: 0, lookY: 0, jolt: [0, 30] }, 'visage:fier', { d: { la: [15.2, 11.8, 4], size: 1.5 } }, 'fx:eclats:4'],
    [0.38, { d: { doigts: 'ecartee', turn: -0.2 } }],
    [0.55, '~vif', { squash: 0.03, lean: -0.08, d: { turn: 0.5 } }], [0.81, { lean: 0.08, d: { turn: -0.24 } }], [1.07, { lean: -0.08, d: { turn: 0.5 } }],
    [1.35, { lean: 0, d: { turn: 0 }, g: { la: [-16.4, 8, 3] } }],
    cloche(1.35, 1, 0.26), cloche(1.65, -1, 0.3), cloche(1.95, 1, 0.34), cloche(2.25, -1, 0.26, 0.4),
    [2.5, '~sec', { raide: 1, x: -4.8 }],      // he stays hanging there, all on one side
    [2.72, 'yeux:normaux', 'bouche:serree', { yaw: 0.95, lookX: 1.6, lookY: -1.6 }],      // but then... who is waving?
    ...salut(3.0),      // hello, says the hand
    [3.62, 'yeux:grands', 'bouche:ronde', { squash: 0.06, curl: 1 }],
    [4.3, '~vif', 'visage:joie', { roll: 0, x: 0, sway: 0, yaw: 0, squash: 0, curl: 0.3, lookX: 0.6, lookY: -0.4, raide: 0 }],
    [4.38, { g: { la: [-14.8, 8.6, 4], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.3, turn: [0, 0.3, 2.2] }, d: { la: [14.8, 11.4, 4], turn: [0, 0.3, 2.2] } }],      // hello, hand!
    [5, '~normal', 'mains:repos', { lookX: 0, lookY: 0, curl: 0, zoom: 1 }],
    [5.4, null]] },
  /** His own hands press him like a spring; he leaves through the top of the picture and comes back through the bottom, as in an old video game. */
  saute: { nom: 'Saute', groupe: 'gestes', temps: [
    [0, '~sec', { chest: 0.3, squash: 0.06, lookY: -1 }, bords(8.6, 17.2, { ...PRESSE, size: 1.4 })],
    [0.41, '~sec', bords(6.6, -1.1)], [0.44, { pied: 1, y: -6.5, squash: -0.24, chest: 0, curl: -0.5, lookY: 0, raide: 1 }, 'yeux:normaux', 'bouche:serree', { yeux: { garde: 1 } }],      // down to the floor, and flatter and flatter; he lets them do it
    [0.68, { squash: -0.44 }, bords(6.6, -5.5)],
    [0.94, { squash: -0.64, flare: 0.25, flow: -8, x: [0, 0.18, 6] }, bords(6.8, -9.3)],
    ...[1, 2, 3, 0].map((k, i) => [1.12 + i * 0.11, both({ curl: [0, 1, 2, 3].map((f) => (f && f === k ? -0.7 : 0)) })]),      // ready? His fingers drum on his head
    [1.54, '~sec', bords(13.4, -3, { doigts: 'ecartee', vers: 'haut', palm: 'avant' })],      // they let go...
    [1.62, { squash: 0.7, flare: -0.3, x: 0 }, 'yeux:grands', 'bouche:ronde', 'fx:contour:0.2'],
    [1.74, { y: 62, shake: 0.2, ombre: 0 }], [1.89, { shake: 0 }],
    [1.98, '~vif', { coupe: { x: -10, y: -70, squash: 0 }, x: -10, y: -70, squash: 0, pied: 0, flare: 0, curl: 1.1, meche: 0.5, g: { doigts: 'index', up: [-2, 0.7, 2.6] } }, 'fx:question:1.11'], [2.06, { d: { doigts: 'index', up: [-2, 0.7, 2.6] } }],
    [2.38, '~sec', { x: 0, allure: 14, fx: (P) => { P.pose.y = P.frameBox.y0 - 12.2; } }],      // a fin, along the bottom of the picture
    [3.1, { y: 3, squash: 0.2, curl: 0.4, meche: 0, ombre: 1, flow: 1 }, bords(14, 8.6, { doigts: 'ecartee', size: 1.3 }), 'fx:eclats:6:1.2'],
    [3.3, '~vif', { squash: 0.05, y: [3, 0.3, 1.4] }], [3.42, { nod: -0.3, lookY: -2.8 }], [3.86, { nod: 0.3, lookY: 2.4 }],      // he looks up, he looks down: nothing holds him...
    [4.28, '~sec', { y: -6.5, pied: 1, squash: -0.34, flare: 0.3, nod: 0, lookY: 0, raide: 0 }, 'visage:joie', 'fx:poussiere:8'],
    [4.48, '~vif', { y: 0, squash: 0, flare: 0, curl: 0 }], [4.62, 'g:repos'], [4.72, 'd:repos'], [4.8, { pied: 0 }],
    [5.2, null]] },
  /** As thin as a coin, he spins like one: he pulls his own curl like a cord, whirls, rattles and ends flat on the floor. Only his eyes stand up to look. */
  tourne: { nom: 'Tourne', groupe: 'gestes', temps: [
    [0, '~sec', { yaw: 0.5, twist: 0.35, y: -0.6, squash: -0.06, lookX: 1.4, lookY: -1.4, d: { la: [14, 14.5, 3], vers: [-0.6, -1, 0], palm: 'dedans', doigts: 'ouverte', size: 1.3 }, g: { la: [-14.5, -8, 3] } }],
    [0.2, { d: { la: [11.5, 15, 3] } }], [0.28, { tient: 'd', d: { doigts: 'pince' } }],
    [0.38, '~lourd', { twist: 0.6, lean: -0.22, squash: -0.14, flow: -8, lookX: 0, lookY: 0, d: { la: [18, 14.5, 3] } }, 'visage:fier'],      // he has an idea, and keeps that face until he is flat on the floor
    [0.8, '~sec', { tient: 0, twist: 0, lean: 0, y: -4.6, squash: 0.14, flare: -0.45, lobec: 1.2, tour: -1, d: { la: [14.8, 11, 3], vers: 'haut', palm: 'avant', doigts: 'ecartee' }, g: { la: [-13, 6, 3], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.3 } }, 'fx:eclats:6:1.4'],
    [0.9, '~normal'], [1.0, { tour: -1 }, 'fx:eclats:6:1.4'], [1.2, { tour: -1 }], [1.46, { tour: -1, roll: 0.2 }],
    [1.74, '~sec', { yaw: 0.436, roll: 0, pitch: -1.42, y: -16, squash: 0, flare: 0, lobec: 0, raide: 1 }, bords(14.6, 1, { vers: 'bas', palm: 'arriere', doigts: 'molle' })],
    [1.84, '~clac'], ...Array.from({ length: 14 }, (_, k) => piece(k)), [2.98, { yaw: 0.436, pitch: -1.42, y: -20.4, shake: 0.15 }, bords(14.2, -5)], [3.1, { shake: 0 }],
    [3.42, '~sec', 'yeux:grands', 'bouche:ronde', { pitch: -1.28, y: -19.4, yeux: { pop: 6, w: 2.6, h: 4, dy: 0 }, oeilg: { bx: 2 }, oeild: { bx: -2 } }, bords(14.2, -2.6, { doigts: 'ecartee' })],      // two periscopes: nobody on this side,
    [4.12, { oeilg: { bx: -2 }, oeild: { bx: 2 } }],      // nobody on that side
    [4.6, { d: { la: [7, -17, -10], vers: [-0.3, -1, 0], palm: 'dedans', doigts: 'pince', size: 1.3 } }],
    [4.82, { tient: 'd', d: { la: [7, 18.6, 2] }, pitch: 0, y: -4, roll: 0.12, yaw: 0, neck: 3, wide: -0.18, squash: 0.12, flare: -0.4, sway: 0.35 }, 'yeux:fermes', 'bouche:langue', { bouche: { w: 2.1, down: 1.5, smile: 0.7, tongue: 2.4 } }, { g: { la: [-14.4, -11, 3], vers: 'bas', palm: 'arriere', doigts: 'molle' } }], [5.14, '~vif', { sway: -0.25 }],
    [5.55, '~sec', { d: { la: [9, 16.6, 2] }, neck: 0, wide: 0, roll: 0, y: 0, sway: 0, flare: 0, raide: 0, flow: 1, squash: 0.1 }, 'visage:fier', 'fx:eclats:8'],
    [5.7, { tient: 0, y: 1.2, squash: 0.06, curl: 0.3 }, bords(14.6, 9, { vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.2 })], [6.05, '~vif', { y: 0, squash: 0, curl: 0 }, 'mains:repos'],
    [6.45, null]] },
  /** He has no legs, so he borrows a hand: it walks on two fingers under his hem while he struts like a star. He stops to pose; his legs do not. */
  marche: { nom: 'Marche', groupe: 'gestes', temps: [
    [0, '~vif', { yaw: 0.52, bow: 0.16, lean: 0.1, flow: -8, zoom: 0.93, lookX: 1.6, lookY: 1.2 }, 'd:deux', { d: { la: [15.8, -2, 4], vers: 'bas', palm: 'arriere', size: 1.3, len: [1, 1.4, 1.3, 1], ang: [58, 16, -16, -9] } }],
    [0.2, { d: { ang: [58, -16, 16, -9] } }], [0.36, { d: { ang: [58, 16, -16, -9] } }], [0.52, '~sec', { squash: -0.2, y: -0.8, lookX: 0, lookY: 0, d: { ang: [58, -16, 16, -9] } }],
    [0.68, { squash: 0.12, x: 4.8, y: 4.6, yaw: -0.35, chest: 0.28, bow: -0.2, nod: -0.12, lean: 0, curl: 0.4, d: { la: [5.5, -13.3, -2.2], palm: [0.7, 0, -0.7], size: 1.6 }, g: { de: [2.6, 1, 0], doigts: 'poing', vers: 'avant', palm: 'bas' } }, 'yeux:mefiants', 'bouche:siffle'],
    [0.82, '~vif'], ...pas(0.84, 4.8, -2.8, 1), ...pas(1.14, 2, -2.8, -1, 'fx:notes:1'), ...pas(1.44, -0.8, -2.8, 1),
    [1.74, '~sec', { x: -3.6, y: 2.2, yaw: 0.6, squash: -0.12, lean: -0.12, g: { de: [-2.6, 2, 0] } }, 'fx:derape:1:0.2'], jambes(1.74, 1, -3.6, 2.5, 1)[0],
    [1.9, '~vif'], ...pas(1.92, -3.6, 2.5, 1, 'fx:notes:2'), ...pas(2.22, -1.1, 2.4, -1),
    [2.52, '~sec', { x: 1.3, y: 3, yaw: 0.436, lean: 0, waist: 0.3, bow: -0.1, squash: 0.08, g: { at: [17.6, -6.6, 1.6], vers: [-1, -0.25, 0.1], palm: 'arriere', size: 1.2 } }, 'yeux:fermes', 'bouche:grin'],
    ...[0, 1, 2, 3, 4, 5].flatMap((k) => jambes(2.52 + k * 0.22, 0.22, 1.3 + k * 4.4, 4.4, k % 2 ? -1 : 1)), jambes(3.84, 1, 27.7, 4.4, 1)[0], [2.68, '~normal'], [2.96, { curl: 1.4, nod: -0.24, fx: 'brille:3.7:-0.7' }], [3.16, { curl: 0.4, nod: -0.1 }],
    [3.6, 'yeux:grands', 'bouche:ronde', { lookY: 1.6, nod: 0.35, bow: 0.12 }],      // hm? he looks down...
    [4.12, { lookY: 0, nod: 0, bow: 0, g: { la: [-14.2, 2.4, 4], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.15, turn: 0.3 } }], [4.32, { g: { turn: -0.3 } }], [4.5, { g: { turn: 0.3 } }],      // ... then at us, and says goodbye
    [4.68, '~sec', { y: -7, neck: 7, long: 4, chest: 0.2, waist: 0, squash: 0, curl: 1 }],
    [4.82, '~clac', { neck: 0, long: 0, squash: -0.38, flare: 0.3, pied: 1, shake: 0.2 }, 'yeux:mefiants', 'bouche:serree', 'fx:poussiere:12'], [4.9, { g: { la: [-12, 3, -7], turn: 0 } }], [4.96, { shake: 0 }],
    [5.04, '~vif', { squash: -0.12, flare: 0.1, chest: 0, curl: 0, lookX: 1.4, g: { la: [13, 5, -7], vers: [-0.4, 1, 0], palm: [1, 0, 0.4], doigts: 'index', size: 1.5 } }],      // come here! (the hand goes round behind him)
    ...[5.2, 5.44].flatMap((t) => [[t, { g: { curl: [2.2, 1.8, 3.9, 3.9] } }], [t + 0.12, { g: { la: [15.8, 4, 4], curl: [2.2, 0, 3.9, 3.9] } }]]),
    ...[0, 1, 2, 3].flatMap((k) => jambes(5.3 + k * 0.1, 0.1, 29 - k * 7, -7, k % 2 ? -1 : 1)),
    [5.72, '~sec', { y: 5, squash: 0.18, flare: -0.2, pied: 0, lookX: 0 }, 'visage:joie'], jambes(5.72, 1, 1.3, -3.5, 1)[0],
    [5.82, { g: { la: [14, 0, -7] } }], [5.92, { g: { la: [-9, -3, -7] } }], [6.06, '~normal', { x: 0, y: 0, squash: 0, flare: 0, yaw: 0, flow: 1, zoom: 1 }, 'mains:repos'],
    [6.5, null]] },
});
})(window.P3);
