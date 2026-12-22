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
const nombre = (t, turn, cube, long, court) => [[t - 0.16, '~vif', { squash: -0.1 }, { g: { up: -0.6 } }], [t, '~sec', { squash: 0.08, y: 1.2 }, cube, { g: { up: 2.6, turn, ...compter(...long) } }], [t + 0.14, '~normal', { squash: 0, y: 0 }, { g: { up: 1, ...compter(...court) } }]];
const tire = (l) => ({ g: compter(1, 1, l, 0), d: { la: [-10.6, 5.12 * l + 6.4, 5] } });      // his other hand pulls the third finger like chewing gum: how long it is
P3.effets({
  /** Air that leaks out of the wrist of a glove: "g" or "d". */
  fuite: (P, main = 'd', seconds = 1) => {
    const h = gant(P, main), speed = [0, 0, 0], from = () => { const a = P.inHand(h, 0, 0, 0).clone(), b = P.inHand(h, 0, -2.6, 0).clone(); b.clone().sub(a).setLength(22).toArray(speed); return b; };
    P.cubes.stream({ seconds: +seconds, rate: 40, from, speed, spread: 3, size: [0.9, 2], o: { sign: '', colour: 'vapeur', life: 0.5, g: -6, drag: 2.5, grow: 1.2, floor: false, keep: 0.8 } });
  },
  /** A cube that stands on the tip of a finger, and swings a little. */
  signal: (P, main = 'd', doigt = 0, sign = '!', seconds = 1, colour = 'or', size = 3.4) => P.cubes.spawn(null, null, { life: +seconds, sign, colour, path: (age) => { const p = bout(P, main, +doigt, size * 0.55), k = Math.min(1, age / 0.12); return [p.x, p.y, p.z, size * k * (1 + 0.5 * Math.sin(k * Math.PI)), [PITCH, 0.5 * Math.sin(age * 6), 0]]; } }),
  /** Big confetti, around a point of the picture: they spurt up, or rain down behind him when "up" is negative. */
  cotillons: (P, n = 8, x = 0, y = 16, wide = 2, up = 30, sign = '', size = 1.5) => {
    const rain = up < 0, colours = sign ? ['rose'] : ['lime', 'rose', 'or', 'eau', 'menthe'];
    for (let i = 0; i < +n; i++) P.cubes.spawn(V3(+x + rnd(-wide, wide), +y + rnd(0, 3), rain ? rnd(-10, -6) : rnd(3, 8)), V3(rnd(-13, 13), up * rnd(0.6, 1.15), rnd(-2, 4)), { size: size * rnd(0.75, 1.25), life: rain ? rnd(1.2, 1.9) : rnd(0.7, 1.2), late: rain ? rnd(0, 0.5) : 0, g: rain ? 8 : up * 2, drag: 0.4, keep: 0.3, sign, colour: colours[i % colours.length] });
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
  /** He blows into his thumb like into a balloon, two big breaths: the glove grows, he shrinks. A giant thumb up, until it lets go of its air. */
  pouce: { nom: 'Pouce', groupe: 'gestes', temps: [
    [0, '~vif', { yaw: 1.3, x: -4, lookX: 1, tip: 0.12 }, 'yeux:malins', 'bouche:sourire', { d: { la: [9, 1, 5], vers: 'dehors', palm: 'avant', doigts: 'pouce', size: 1.15 } }],      // an idea, about this thumb
    [0.7, 'yeux:serres', 'bouche:bisou', souffle(1, 1.15), { d: { vers: 'haut', len: [1.7, 1, 1, 1] }, tip: 0, lookX: 0 }],      // in his mouth
    [0.86, souffle(1, 1.15, 0.8), { flow: -6 }], [1.22, '~normal', souffle(0.78, 2.1)],      // he breathes in, he blows
    [1.56, '~vif', souffle(0.78, 2.1, 1)], [1.92, '~normal', souffle(0.56, 3.1)],      // and once more
    [2.3, '~vif', { yaw: 1, x: -7.6, y: -6.5, lean: 0.12, flow: 1, jolt: [-25, 20] }, 'visage:fier', { d: { la: [9.8, -6, 6], vers: 'dehors', size: 3.3, len: [1.5, 1, 1, 1] } }],      // what a thumb!
    [2.45, { g: { la: [-16, -9, 4], vers: 'dehors', palm: 'avant', doigts: 'pouce', size: 0.85 } }],
    [2.6, 'fx:signal:d:0:★:0.95:or:4', { d: { turn: [0, 0.03, 1.6] } }],
    [3.45, 'yeux:grands', 'bouche:ronde', { lookX: 1.6, lean: 0 }, { d: { out: [9.8, 0.25, 6], turn: 0 } }, 'fx:fuite:d:1.35'],      // it leaks
    [3.8, { size: 0.72 }], [3.92, '~vif', { size: 0.8, x: -6, y: -4 }, { d: { la: [12, 12.5, 4], size: 2.3, vers: [0.2, 1, 0] } }],
    [4.12, { yaw: 0.3, size: 0.9, x: -3, y: -1, lookX: 0, lookY: -1.4 }, 'g:repos', { d: { la: [-9.5, 16, 4], size: 1.7, vers: [-1, 0.2, 0] } }],
    [4.32, { size: 1, x: 0, y: 0 }, { d: { la: [-14, -3, -7], size: 1.5, vers: [-0.3, -1, 0] } }],      // it flies all around him, and behind him
    [4.52, { d: { la: [-2, -20, -7], size: 1.3, vers: [1, -0.6, 0] } }], [4.68, { lookX: 1.2, lookY: 0 }, { d: { la: [13, 4, 4], vers: [0.2, 1, 0] } }],
    [4.84, { d: { la: [14.8, -4.5, 4], doigts: 'molle', vers: 'bas', size: 1 } }],
    [5.1, '~vif', { lookX: 0, lookY: 0, yaw: 0.2 }, 'oeilg:normaux', 'oeild:heureux', 'bouche:grin', { bouche: { w: 2.6, y: -0.6 } }, { d: { up: -2.5, doigts: 'pouce', vers: 'dehors', size: 1.3 } }, 'fx:signal:d:0:★:0.55:or:2.4'],      // that size is fine too
    [5.7, '~normal', 'mains:repos', { yaw: 0 }],
    [6.05, null]] },
  /** He looks for an idea in his own head, with his hand: it is a bump that walks behind his forehead, it waves from his mouth, and it comes back with the good one. */
  idee: { nom: 'Idée', groupe: 'gestes', temps: [
    [0, { lean: -0.1, tip: -0.12, curl: 0.4, lookX: 1, lookY: -1 }, 'yeux:normaux', 'bouche:coin', { d: { at: [16, 8.6, 1.5], vers: [-1, -0.15, 0], palm: 'avant', doigts: 'index', size: 1.3 } }],
    [0.25, { tip: [-0.12, 0.04, 3], d: { out: [15, 0.8, 3] } }, { fx: (P) => { const b = P3.FX.signe(P, '?', 0.75, 'lime', 4); if (b) b.after = null; } }],      // hm? (this cube does not fall: it would go through his head)
    [0.95, '~vif', { lean: 0, tip: 0, squash: -0.1, y: -2.5, lookX: -0.2, lookY: -1.6 }, 'd:repos', { g: { la: [-9, 12, 0], vers: 'bas', palm: 'avant', doigts: 'ouverte', size: 1.3 } }], [1.1, { g: { la: [-1.4, 16.4, 0] } }],
    [1.4, '~sec', { squash: -0.16, y: -2, curl: -0.3, bossex: -4, bossey: 9.4, lookX: -1.2, lookY: -0.6 }, { g: { la: [-1.4, 14.8, -2.4], doigts: 'ouverte' }, d: { at: [6, -6, -7], vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 0.95 } }, 'fx:etincelles:6:-1.4:13:lime'],      // the hand dives into his head
    [1.54, '~vif', { squash: 0, y: 0, head: 0.12, yaw: -0.1, bosse: 0.55, g: { turn: 0.3 } }], [1.7, { bosse: 0.9 }],      // it is a bump that walks behind his forehead, and he follows it
    [1.86, { yaw: 0.5, bossex: 3.6, lookX: 1.2, g: { turn: -0.3 } }],
    [2.2, { yaw: 0.2, bosse: 0, head: 0, lookX: 0, lookY: 0.6 }, 'yeux:grands', { bouche: { w: 3.8, up: 0.8, down: 5.8, n: 3, teeth: 1, tongue: 1, smile: 0, y: 0 } }, { d: { at: [1.5, -4.7, 2.2], turn: [0, 0.3, 3] }, g: { turn: 0 } }],      // hello!
    [3, '~vif', { d: { front: -7, turn: 0 }, lookY: 0 }, 'yeux:serres', 'bouche:serree'], [3.12, { d: { at: [15.4, 0, -7], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.2 } }],
    [3.2, '~lourd', { neck: 4, y: -1.5, squash: 0.08, curl: 0.6 }, { g: { la: [-1, 20, -2.4], turn: [0, 0.03, 6] }, d: { front: 2.6 } }],      // it is stuck, he pulls
    [3.7, '~sec', { neck: 0, y: 0, squash: -0.14, x: 3.2, yaw: 0, curl: 0, shake: 0.15 }, 'yeux:etoiles', 'bouche:grin', { bouche: { down: 2.4 } }, { g: { la: [-12.6, 6, -3], vers: 'haut', doigts: 'index', size: 1.6, turn: 0 }, d: { la: [17.4, -1, 3] } }],      // the good one!
    [3.86, '~normal', { squash: 0.03, shake: 0, g: { front: 3 } }, 'fx:signal:g:1:!:1.1:or:4.4'],
    [4.86, '~vif', 'visage:fier', { x: 0.8, squash: 0 }, { g: { la: [-9.6, 16.6, -1.2], vers: 'dedans' }, d: 'repos' }],
    [5.04, { g: { la: [-2, 18, 2], vers: 'dedans', palm: [0, -1, -0.8], doigts: 'ouverte' } }],      // well done, my head
    [5.24, { squash: -0.08 }, { g: { up: 14.4 } }], [5.42, { squash: 0.02 }, { g: { up: 17.4 } }], [5.58, { squash: -0.08 }, { g: { up: 14.4 } }],
    [5.74, '~normal', { squash: 0, x: 0, g: { la: [-14, 9, 3] } }], [5.88, 'mains:repos'],
    [6.1, null]] },
  /** He claps his hands, and he is always in the way: flat as a ribbon, and delighted. Then he learns: above his head. */
  bravo: { nom: 'Bravo', groupe: 'gestes', temps: [
    [0, '~vif', 'face', 'yeux:heureux', 'bouche:sourire', { chest: 0.15 }, plat(1.06), flancs(14.8, { vers: 'haut', palm: [-1, 0, 0.25], doigts: 'ouverte', size: 2 })],
    ...clap(0.6, 0.4, 9.4, 0.62, { chest: 0, shake: 0.15 }, 'yeux:grands', 'bouche:ronde', { yeux: { garde: 0.8, w: 2.6 } }),      // oh: he was in the way
    [1.05, '~normal', flancs(14.8), plat(1)], [1.27, 'yeux:heureux', 'bouche:grin', { yeux: { w: 3, dx: 0.6, dy: 0.6 }, bouche: { w: 3, y: -0.8 } }],      // but he likes it
    ...clap(1.58, 0.34, 12.6, 0.8), ...clap(1.95, 0.34, 11, 0.64), ...clap(2.3, 0.32, 9.6, 0.5), ...clap(2.6, 0.3, 8.6, 0.4, 'fx:cotillons:14:1:22:18:-26'),      // flatter and flatter
    [2.8, '~vif', plat(0.4), { roll: [0, 0.1, 1.2], jelly: 1.6 }, bords(11.6, 3, { vers: [0.3, 1, 0], palm: 'avant', doigts: 'ecartee', size: 1.6, turn: [0, 0.15, 2.4] })],      // a ribbon, delighted
    [3.6, '~lourd', plat(0.36), { roll: 0, jelly: 0.4, mains: { turn: 0 } }],
    [3.85, '~vif', plat(1), { jelly: 0, lookY: -1.6 }, 'yeux:normaux', { bouche: 'coin' }, { bouche: { w: 1.8, smile: 0.8 } }, bords(14.3, 3, { size: 1.3 }), 'fx:chasse:30'],      // he swells back, and he thinks: what if... above?
    [4.12, bords(15, 11)], [4.28, bords(7, 14, { vers: [-0.25, 1, 0], palm: [-1, 0, 0.35], doigts: 'ouverte', size: 1.75 })],
    [4.55, 'visage:joie', { lookY: 0, squash: -0.12, y: -3 }],
    ...[4.6, 4.88].flatMap((t) => [[t, '~clac', bords(1.8, 13)], [t + 0.03, '~normal', { squash: -0.2 }, 'fx:cotillons:3:0:14:5:15:♥:2.5'], [t + 0.12, '~vif', { squash: -0.08 }, bords(7, 14)]]),
    [5.08, '~normal', 'mains:repos', { squash: 0, y: 0, yaw: 0 }],
    [5.45, null]] },
  /** He counts the French way, thumb first, and each finger shoots out its number. The third one is stuck: he pulls it, and a fourth one comes with it. */
  compte: { nom: 'Compte', groupe: 'gestes', temps: [
    [0, '~vif', { x: 6.7, yaw: -0.15, lookX: -1.5 }, 'yeux:normaux', 'bouche:sourire', { g: { la: [-11.2, 1, 4], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.55 }, d: { de: [-3.4, 0, -1] } }],
    [0.35, { yaw: 0.25, lookX: 0 }],
    ...nombre(0.6, -0.5, 'fx:chiffre:1:3.2:5.45', [1.5, 0, 0, 0], [1, 0, 0, 0]),
    ...nombre(1.2, -0.25, 'fx:chiffre:2:7.8:4.9', [1, 1.5, 0, 0], [1, 1, 0, 0]),
    [1.66, '~vif', { squash: -0.12 }, { g: { up: -0.8, turn: 0.1 } }], [1.82, '~sec', { squash: 0.1, y: 1.6 }, { g: { up: 3, turn: 0 } }], [1.96, '~normal', { squash: 0, y: 0, g: { up: 1 } }],      // three! no finger comes
    [2.14, '~vif', { yaw: -0.3, lookX: -1.6 }], [2.3, { d: { la: [17, 8, -7], vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 1.35 } }],      // the other hand comes to help, behind his head
    [2.5, { yaw: 0, d: { la: [0, 20, -7], vers: [-0.5, -1, 0], palm: 'avant', doigts: 'pince', size: 1.35 } }],
    [2.66, '~sec', { d: { la: [-10.4, 9.4, 6] }, lookX: 0 }, 'visage:effort'],
    [2.84, { lean: 0.12, squash: -0.06 }, tire(1.4), 'fx:sueur:0.7'], [3.06, '~vif', { lean: 0.36, squash: -0.16, flare: 0.25, x: [7.4, 0.12, 6] }, tire(2.23)],      // he pulls it like chewing gum
    [3.5, '~normal', { lean: 0, x: 6.7, yaw: 0.3, squash: 0.06, flare: 0 }, 'visage:fier', { d: { la: [-8, 21, -7], doigts: 'ouverte' }, g: { ...compter(1, 1, 1, 1), ang: [68, 22, [-2, 14, 6], -24] } }, 'fx:cotillons:8:-11:11:1.5:20', 'fx:chiffre:3:12.4:2.6'],      // it lets go! His hand flies off, behind his head
    [3.66, { squash: 0, d: { la: [6, 17, -7] } }], [3.84, { g: { ang: [68, 22, -2, -24] }, d: { la: [11, 6, -7] } }], [4, 'd:repos', { d: { de: [-3.4, 0, -1] } }],
    [4.3, '~sec', { yaw: -0.4, lookX: -1, squash: 0.06, raide: 1, g: { ang: [68, 22, -2, [-30, 9, 4]] } }, 'yeux:enormes', 'bouche:serree'],      // four? The little one wriggles
    [4.8, { d: { la: [17, 9, -7], vers: 'haut', palm: 'arriere', doigts: 'index', size: 1.25 } }],
    [5.02, '~vif', { yaw: 0.35, lookX: 1.4, lookY: -1.4, squash: 0, raide: 0 }, 'yeux:normaux', 'bouche:siffle', 'fx:notes:2', { d: { la: [2, 19, -7], vers: 'bas' } }],      // nobody has seen anything
    [5.18, '~sec', { d: { la: [-13.4, 16.4, 5] } }], [5.42, { d: { up: 13 } }], [5.45, { g: { up: 0, ...compter(1, 1, 1, 0.27) } }],
    [5.62, '~vif', { d: { la: [6, 20, 6] }, g: { up: 1, ...compter(1, 1, 1, 0) } }],
    [5.74, '~sec', { yaw: 0.2, lookX: 0, lookY: 0, squash: 0.06, y: 1.2 }, 'visage:fier', { g: { up: 2, ...compter(1.45, 1.45, 1.45, 0) }, d: { la: [15, 10, -7] } }], [5.9, '~normal', { squash: 0, y: 0, g: { up: 1, ...compter(1, 1, 1, 0) } }, 'd:repos', { d: { de: [-3.4, 0, -1] } }],      // one, two, three!
    [6.1, 'mains:repos', { x: 0, yaw: 0 }],
    [6.45, null]] },
});
})(window.P3, window.THREE);
