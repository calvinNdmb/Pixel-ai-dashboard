/* gestes-c: pouce, idee, bravo, compte. What hands do when they have fingers. */
((P3, T) => {
'use strict';
const { bords, PITCH, rnd } = P3, V3 = (x, y, z) => new T.Vector3(x, y, z), gant = (P, main) => P.hands[main === 'd' ? 1 : 0];
const RACINES = [[-1.35, -0.55, 2.35], [-1.28, 1, 2.75], [0.03, 1.25, 3.05], [1.32, 0.95, 2.65]];      // the glove of mains.js: where each finger starts, and how long it is
/** The point just above the tip of a finger (0: the thumb), in the room. */
const bout = (P, main, k, more = 0) => { const h = gant(P, main), f = h.fingers[k], [x, y, l] = RACINES[k], a = f.ang.x * Math.PI / 180, r = l * f.len.x + 0.85 + more / h.size.x; return P.inHand(h, x - Math.sin(a) * r, y + Math.cos(a) * r, 0); };
/** He blows into his thumb: how big he is, how big his glove is, how much air he has taken (it makes a balloon of him too). The thumb stays in his mouth, and pushes him back. */
const souffle = (lui, main, air = 0) => { const x = -4 - 11 * (1 - lui); return { size: lui, x, chest: air * 0.3, round: air * 0.7, cheeks: air * 0.5, squash: air * 0.1, d: { la: [x + 6 * main + 1.4 + 3.5 * air, 1.1 * lui + 0.65 * main + 2.2 * air, 0.7 * lui + 0.8 + air], size: main } }; };
const plat = (large) => ({ wide: large - 1, squash: (1 - large) * 0.32 });      // how much of his width is left
const flancs = (x, o) => ({ g: { la: [-x, -1, -1.6], ...o }, d: { la: [x, -1, -1.6], ...o } });      // a hand on each side of him, not in front
/** He claps, but he is between his hands: they slam on him (flat: his width then), they open again (loin), and he swells back (large). */
const clap = (t, flat, loin, large, ...more) => [[t, '~clac', flancs(4 + flat * 4.4)], [t + 0.03, plat(flat), 'fx:cotillons:6:0.4:17', ...more], [t + 0.12, flancs(loin), plat(large), { shake: 0 }]];
/** His left hand counts: how long each finger is, 0 for a folded one. */
const compter = (...l) => ({ len: l.map((v) => 1.12 * v || 1), curl: l.map((v, k) => (v ? 0 : k ? 3.9 : 2.2)), ang: l.map((v, k) => (v ? [68, 22, -2, -24] : [58, 4, 0, -4])[k]) });
/** A finger springs out of the fist: he bends, hops, and its number flies. */
const nombre = (t, bouche, turn, cube, long, court) => [[t - 0.12, '~vif', { squash: -0.12 }, { g: { up: -0.6 } }], [t, '~sec', { squash: 0.1, y: 1.2 }, bouche, cube, { g: { up: 2.6, turn, ...compter(...long) } }], [t + 0.1, '~elastique', { squash: 0, y: 0 }, { g: { up: 1, ...compter(...court) } }]];
const tire = (l) => ({ g: compter(1, 1, l, 0), d: { la: [-10.6, 5.12 * l + 6.4, 5] } });      // his other hand pulls the third finger like chewing gum: how long it is
P3.effets({
  /** Air that leaks out of the wrist of a glove: "g" or "d". */
  fuite: (P, main = 'd', seconds = 1) => {
    const h = gant(P, main), speed = [0, 0, 0], from = () => { const a = P.inHand(h, 0, 0, 0).clone(), b = P.inHand(h, 0, -2.6, 0).clone(); b.clone().sub(a).setLength(22).toArray(speed); return b; };
    P.cubes.stream({ seconds: +seconds, rate: 40, from, speed, spread: 3, size: [0.9, 2], o: { sign: '', colour: 'vapeur', life: 0.5, g: -6, drag: 2.5, grow: 1.2, floor: false, keep: 0.8 } });
  },
  /** A cube that stands on the tip of a finger, and swings a little. */
  signal: (P, main = 'd', doigt = 0, sign = '!', seconds = 1, colour = 'or', size = 3.4) => P.cubes.spawn(null, null, { life: +seconds, sign, colour, path: (age) => { const p = bout(P, main, +doigt, size * 0.55), k = Math.min(1, age / 0.12); return [p.x, p.y, p.z, size * k * (1 + 0.5 * Math.sin(k * Math.PI)), [PITCH, 0.5 * Math.sin(age * 6), 0]]; } }),
  /** Big confetti, around a point of the picture: they spurt up, or rain down when "up" is negative. */
  cotillons: (P, n = 8, x = 0, y = 16, wide = 2, up = 30, sign = '', size = 1.5) => {
    const rain = up < 0, colours = sign ? ['rose'] : ['lime', 'rose', 'or', 'eau', 'menthe'];
    for (let i = 0; i < +n; i++) P.cubes.spawn(V3(+x + rnd(-wide, wide), +y + rnd(0, 3), rnd(3, 8)), V3(rnd(-13, 13), up * rnd(0.6, 1.15), rnd(-2, 4)), { size: size * rnd(0.75, 1.25), life: rain ? rnd(1.2, 1.9) : rnd(0.7, 1.2), late: rain ? rnd(0, 0.5) : 0, g: rain ? 8 : up * 2, drag: 0.4, keep: 0.3, sign, colour: colours[i % colours.length] });
  },
  /** Something bursts: the loose cubes around him are blown away. */
  chasse: (P, power = 40) => { for (const b of P.cubes.loose) if (b.on && !b.path) { b.v.copy(b.p).sub(P.group.position).setLength(+power); b.v.y += 8; } },
  /** A number is shot from the finger that counts it, and stays above him: when this finger hops, it hops with it, in gold. */
  chiffre: (P, n = 1, x = 0, seconds = 3) => {
    const f = P.hands[0].fingers[n - 1], a = bout(P, 'g', n - 1).clone();
    P.cubes.spawn(null, null, { life: +seconds, size: 3.6, sign: n, colour: () => (f.len.x > 1.32 ? 'or' : 'lime'), after: 'tombe', path: (age) => {
      const t = Math.min(1, age / 0.3), late = Math.max(0, age - 0.3), hop = late > 0.4 ? 4 * Math.max(0, f.len.x - 1.2) : 1.7 * Math.sin(late * 24) * Math.exp(-late * 8);
      return [a.x + (x - a.x) * t, a.y + (19.4 - a.y) * t + 7 * t * (1 - t) + hop, 7 * (1 - t), 2.2 + 1.4 * t, [PITCH, (1 - t) * 9 - 0.2, 0]];
    } });
  },
});
P3.animations({
  /** He blows into his thumb like into a balloon: the glove grows, he shrinks. A giant thumb up, until it lets go of its air. */
  pouce: { nom: 'Pouce', groupe: 'gestes', temps: [
    [0, '~vif', { yaw: 1.3, x: -4, lookX: 1, tip: 0.12 }, 'yeux:mefiants', 'bouche:coin', { d: { la: [9, 1, 5], vers: 'dehors', palm: 'avant', doigts: 'pouce', size: 1.15 } }],
    [0.42, 'yeux:serres', 'bouche:bisou', souffle(1, 1.15), { d: { vers: 'haut', len: [1.7, 1, 1, 1] }, tip: 0, lookX: 0 }],
    [0.54, souffle(1, 1.15, 0.8), { flow: -6 }],
    [0.74, '~elastique', souffle(0.88, 1.7), { pousse: { squash: -3 } }], [0.92, '~vif', souffle(0.88, 1.7, 0.8)],
    [1.06, '~elastique', souffle(0.74, 2.4), { pousse: { squash: -3 } }], [1.26, '~vif', souffle(0.74, 2.4, 1.1)],
    [1.5, '~elastique', souffle(0.56, 3.1), { pousse: { squash: -3 } }],
    [1.72, '~vif', { yaw: 1, x: -7.6, y: -6.5, lean: 0.12, flow: 1, shake: 0.25, jolt: [-40, 30] }, 'yeux:grands', 'bouche:rire', { d: { la: [9.8, -6, 6], vers: 'dehors', size: 3.3, len: [1.5, 1, 1, 1] } }],
    [1.82, { shake: 0 }, { g: { la: [-16, -9, 4], vers: 'dehors', palm: 'avant', doigts: 'pouce', size: 0.85 } }],
    [2.0, 'oeild:heureux', 'fx:signal:d:0:★:0.9:or:4', { d: { size: [3.3, 0.05, 7], turn: [0, 0.03, 1.6] } }],
    [2.8, 'bouche:ronde', 'yeux:grands', { lookX: 1.6, lean: 0 }, { d: { out: [9.8, 0.35, 13], turn: 0 } }, 'fx:fuite:d:1.1'],
    [2.98, { size: 0.68 }], [3.15, '~sec', { size: 0.78, x: -6, y: -4 }, { d: { la: [13, 14.5, 4], size: 2.4, vers: [0.2, 1, 0] } }],
    [3.3, { yaw: 0.3, size: 0.92, x: -3, y: -1, lookX: 0, lookY: -1.4 }, 'g:repos', { d: { la: [-12, 17, 4], size: 1.8, vers: [-1, 0.2, 0] } }],
    [3.45, { size: 1.08, x: 0, y: 0, lookX: -1.6 }, { d: { la: [-14, -3, -7], size: 1.5, vers: [-0.3, -1, 0] } }],      // it flies all around him, and behind him
    [3.6, { size: 1, lookX: 0, lookY: 1.4 }, { d: { la: [-2, -20, -7], size: 1.3, vers: [1, -0.6, 0] } }, 'fx:aspire:bouche:0.35'],
    [3.74, { lookX: 1.4, lookY: -1.2 }, { d: { la: [17.5, 7, 4], vers: [0.2, 1, 0] } }],
    [3.88, { lookY: 1 }, 'bouche:serree', { d: { la: [15.4, -4.5, 4], doigts: 'molle', vers: 'bas', size: 1 } }],
    [4.12, { squash: -0.1 }], [4.2, '~vif', { squash: 0, lookX: 0, lookY: 0, yaw: 0.2 }, 'oeild:heureux', 'bouche:grin', { d: { up: -2.5, doigts: 'pouce', vers: 'dehors', size: 1.3 } }, 'fx:signal:d:0:★:0.5:or:2.4'],
    [4.75, '~normal', 'mains:repos', { yaw: 0 }],
    [5.05, null]] },
  /** He looks for an idea in his own head, with his hand: it pushes his eyes out, waves from his mouth, and comes back with the good one. */
  idee: { nom: 'Idée', groupe: 'gestes', temps: [
    [0, { lean: -0.1, tip: -0.12, curl: 0.4, lookX: 1, lookY: -1 }, 'yeux:grands', 'bouche:coin', { d: { at: [16, 8.6, 1.5], vers: [-1, -0.15, 0], palm: 'avant', doigts: 'index', size: 1.3 } }],
    [0.22, { tip: [-0.12, 0.06, 5], d: { out: [15, 1.3, 5] } }, { fx: (P) => { const b = P3.FX.signe(P, '?', 0.62, 'lime', 4); if (b) b.after = null; } }],      // hm? (this cube does not fall: it would go through his head)
    [0.75, '~vif', { lean: 0, tip: 0, squash: -0.14, y: -3.5, lookX: -0.2, lookY: -1.6 }, 'bouche:ronde', 'd:repos', { g: { la: [-9, 12, 0], vers: 'bas', palm: 'avant', doigts: 'ouverte', size: 1.3, curl: [0.2, [0.3, 0.3, 6], [0.3, 0.3, 6, 1.5], [0.3, 0.3, 6, 3]] } }], [0.88, { g: { la: [-1.4, 15.8, 0] } }],
    [1.05, '~sec', { squash: -0.24, y: -2, curl: -0.3, shake: 0.2, bossex: -4.8, bossey: 5.4 }, 'yeux:serres', { g: { la: [-1.4, 14.8, -2.4], doigts: 'ouverte' }, d: { at: [6, -6, -7], vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 0.95 } }, 'fx:etincelles:6:-1.4:13:lime'],
    [1.17, { shake: 0, squash: 0.04, y: 0, head: 0.12, tip: -0.16, yaw: -0.1, bosse: 1 }, 'oeilg:jaillis', 'oeild:petits', { oeilg: { pop: 4.5 }, g: { out: 3, turn: 0.3 } }],
    [1.42, { yaw: 0.6, tip: 0.16, bossex: 3.6 }, 'oeilg:petits', 'oeild:jaillis', { oeild: { pop: 4.5 }, g: { out: 0, turn: -0.3 } }],
    [1.67, { yaw: 0.2, bosse: 0, head: 0, squash: 0.05, tip: 0, lookY: 0.6 }, 'yeux:grands', 'bouche:gouffre', { yeux: { dy: 2.4 }, d: { at: [0.3, -5.4, 2.2], turn: [0, 0.5, 4.5] }, g: { out: 1.4, turn: 0 } }],
    [2.12, { squash: -0.04, lookY: 0 }, 'yeux:petits', 'bouche:serree', { d: { front: -7, turn: 0 } }], [2.24, { d: { at: [15, -3, -7], doigts: 'poing' } }], [2.25, { raide: 1, curl: 1, lookY: -1 }, 'yeux:grands', 'bouche:siffle'],
    [2.5, '~lourd', { neck: 4.5, y: -1.5, squash: 0.08 }, 'visage:effort', { g: { la: [-1, 20, -2.4], turn: [0, 0.06, 9] }, d: { at: [15.4, 0, 2.6], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.2 } }],
    [2.9, '~sec', { neck: -1, y: 0, squash: -0.2, x: 3.2, yaw: 0, curl: 0, raide: 0, shake: 0.3 }, 'yeux:etoiles', 'bouche:rire', { g: { la: [-12.6, 6, -3], vers: 'haut', doigts: 'index', size: 1.6, turn: 0 }, d: { la: [17.4, -1, 3], vers: 'haut', palm: 'avant', doigts: 'poing' } }, 'fx:signal:g:1:!:1.36:or:4.4'],
    [3.02, '~elastique', { neck: 0, squash: 0.08, shake: 0, g: { front: 3 } }],
    [3.9, '~vif', 'yeux:grands', { x: 0.8, lookX: -0.4, lookY: -1.6 }, { g: { la: [-9.6, 16.6, -1.2], vers: 'dedans' }, d: 'repos' }],
    [4.22, '~sec', 'visage:fier', { lookX: 0, lookY: 0 }, { g: { la: [-2, 18, 2], vers: 'dedans', palm: [0, -1, -0.8], doigts: 'ouverte' } }],
    [4.32, { squash: -0.16 }, { g: { up: 13 } }], [4.42, { squash: 0.02 }, { g: { up: 17.6 } }], [4.52, { squash: -0.16 }, { g: { up: 13 } }], [4.62, { squash: 0.02 }, { g: { up: 17 } }],
    [4.74, '~normal', { squash: 0, x: 0, g: { la: [-14, 9, 3] } }], [4.86, 'mains:repos'],
    [5.1, null]] },
  /** He claps his hands, and he is always in the way: flat as a ribbon, and delighted. Then he learns: above his head. */
  bravo: { nom: 'Bravo', groupe: 'gestes', temps: [
    [0, '~vif', 'face', 'visage:joie', { chest: 0.15 }, plat(1.06), flancs(14.8, { vers: 'haut', palm: [-1, 0, 0.25], doigts: 'ouverte', size: 2 })],
    ...clap(0.32, 0.36, 9, 0.6, { chest: 0, shake: 0.3 }, 'yeux:enormes', { yeux: { garde: 1, w: 3, h: 6 } }, 'bouche:ronde'),
    [0.5, '~vif', flancs(14.8), plat(1), { yeux: { garde: 0 } }], [0.68, 'visage:joie', { yeux: { garde: 0.5 } }],
    ...clap(0.84, 0.32, 14, 0.96, { shake: 0.25 }), ...clap(1.12, 0.3, 12, 0.75), ...clap(1.3, 0.27, 10.4, 0.55), ...clap(1.46, 0.24, 9, 0.4), ...clap(1.6, 0.21, 7, 0.3, 'fx:cotillons:20:1:22:18:-26'),
    [1.76, '~vif', plat(0.21), { roll: [0, 0.14, 1.6], jelly: 2.5 }, 'yeux:normaux', { yeux: { w: 5.4, h: 4.6 }, bouche: { w: 4.6, up: 0.3, down: 2.8, smile: 1, tongue: 0.8, n: 2.4, teeth: 0 } }, bords(11.6, 3, { vers: [0.3, 1, 0], palm: 'avant', doigts: 'ecartee', size: 1.6, turn: [0, 0.2, 3.5] })],
    [2.55, '~lourd', plat(0.18), { roll: 0, jelly: 0.6, mains: { turn: 0 } }],
    [2.8, '~vif', plat(0.88), { jelly: 0, shake: 0.25 }, 'visage:choc', bords(14.3, 3, { size: 1.3 }), 'fx:chasse:44'], [2.92, { shake: 0 }],
    [3.1, { wide: 0, squash: -0.2, y: -5 }, 'visage:joie', bords(7, 13, { vers: [-0.25, 1, 0], palm: [-1, 0, 0.35], doigts: 'ouverte', size: 1.75 })],
    ...[3.32, 3.54, 3.76].flatMap((t) => [[t, '~clac', bords(1.8, 13)], [t + 0.03, '~elastique', { squash: -0.3 }, 'fx:cotillons:3:0:14:5:15:♥:2.5'], [t + 0.1, '~sec', { squash: -0.12 }, bords(7, 14)]]),
    [4.0, '~normal', 'mains:repos', { squash: 0, y: 0, yaw: 0 }],
    [4.45, null]] },
  /** He counts the French way, thumb first, and each finger shoots out its number. The third one is stuck: he pulls it, and a fourth one comes with it. */
  compte: { nom: 'Compte', groupe: 'gestes', temps: [
    [0, '~vif', { x: 7.5, yaw: -0.15, lookX: -1.5 }, 'yeux:grands', 'bouche:coin', { g: { la: [-11.2, 1, 4], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.55 }, d: { de: [-3.4, 0, -1] } }],
    [0.3, { yaw: 0.25, lookX: 0 }],
    ...nombre(0.44, 'bouche:ronde', -0.5, 'fx:chiffre:1:3.2:4.52', [1.5, 0, 0, 0], [1, 0, 0, 0]),
    ...nombre(0.96, 'bouche:bisou', -0.25, 'fx:chiffre:2:7.8:4.06', [1, 1.5, 0, 0], [1, 1, 0, 0]),
    [1.36, '~vif', { squash: -0.14 }, { g: { up: -0.8, turn: 0.1 } }], [1.48, '~sec', { squash: 0.12, y: 1.6 }, 'bouche:baille', { g: { up: 3, turn: 0 } }],      // three! no finger comes
    [1.72, { yaw: -0.3, lookX: -1.6 }, 'bouche:serree'], [1.82, { g: { up: 1, out: [11.2, 0.45, 13] }, d: { la: [17, 8, -7], vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 1.35 } }],      // the other hand comes to help, behind his head
    [2.02, '~vif', { squash: 0, y: 0, yaw: 0, d: { la: [0, 20, -7], vers: [-0.5, -1, 0], palm: 'avant', doigts: 'pince', size: 1.35 } }],
    [2.12, '~sec', { g: { out: 11.2 }, d: { la: [-10.4, 9.4, 6] } }, 'visage:effort'],
    [2.27, { lean: 0.12, squash: -0.08 }, tire(1.4), 'fx:sueur:0.7'], [2.4, tire(1.15)], [2.5, { lean: 0.36, squash: -0.2, flare: 0.25, x: [8.6, 0.25, 14] }, tire(2.23)],
    [2.84, '~elastique', { lean: 0.3, x: 8.4, squash: 0.14, flare: 0, shake: 0.3 }, 'yeux:serres', 'bouche:ronde', { d: { la: [-8, 21, -7], doigts: 'ouverte' }, g: { ...compter(1, 1, 1, 1.4), ang: [68, 22, [-2, 30, 9], -24] } }, 'fx:cotillons:8:-11:11:1.5:20'],      // it lets go! His hand flies off, behind his head
    [2.96, { shake: 0, lean: 0, squash: 0, x: 7.5, yaw: 0.3, lookX: 0 }, 'visage:fier', { g: compter(1, 1, 1, 1), d: { la: [6, 17, -7] } }, 'fx:chiffre:3:12.4:2.12'], [3.12, { d: { la: [11, 6, -7] } }], [3.26, 'd:repos', { d: { de: [-3.4, 0, -1] } }],
    [3.42, '~sec', { yaw: -0.4, squash: 0.06, raide: 1, g: { ang: [68, 22, -2, [-30, 18, 5]] } }, 'yeux:enormes', 'bouche:serree'],      // four? The little one wriggles
    [3.66, { d: { la: [17, 9, -7], vers: 'haut', palm: 'arriere', doigts: 'index', size: 1.25 } }],
    [3.82, '~vif', { yaw: 0.35, lookX: 1.4, lookY: -1.4, squash: 0, raide: 0 }, 'yeux:normaux', 'bouche:siffle', 'fx:notes:2', { d: { la: [2, 19, -7], vers: 'bas' } }],      // nobody has seen anything
    [3.92, '~sec', { d: { la: [-13.4, 16.4, 5] } }], [4.16, { d: { up: 13 } }], [4.19, { g: { up: 0, size: 2, ...compter(1, 1, 1, 0.27) } }],
    [4.32, '~vif', { yaw: 0.2, lookX: 0, lookY: 0 }, 'visage:fier', { d: { la: [6, 20, 6] }, g: { up: 1, size: 1.55, ...compter(1, 1, 1, 0) } }], [4.42, { d: { la: [15, 10, -7] } }], [4.54, 'd:repos', { d: { de: [-3.4, 0, -1] } }],
    ...[1, 2, 3].flatMap((k) => [[4.31 + k * 0.17, '~sec', { squash: 0.04 * k, y: k * 0.6, g: compter(...[1, 2, 3].map((i) => (i === k ? 1.5 : 1)), 0) }], [4.4 + k * 0.17, '~elastique', { squash: -0.04, y: 0, g: compter(1, 1, 1, 0) }]]),
    [4.82, 'visage:joie'], [5.02, '~lourd', 'mains:repos', { x: 0, yaw: 0, squash: 0 }],
    [5.45, null]] },
});
})(window.P3, window.THREE);
