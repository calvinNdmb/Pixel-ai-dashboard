/* ecran: his eleven pastimes. What he does by himself inside the old screen, when nobody plays with him: made for the flat drawing (ecran.js), so held poses
   and clean steps, and everything he handles is a cube big enough for its sign to be read there (3 and more). "souvent": how often one comes back. */
((P3) => {
'use strict';
const { both, bords, clamp, mix } = P3;
P3.effets({
  /** He whistles: the notes rise beside him, by turns nearer and further, big enough to be read in the old screen. When he walks and they are behind him, they stay in the air where they were born, by turns lower and higher. */
  siffle: (P, n = 3, side = 1, every = 0.36) => { for (let i = 0; i < +n; i++) {
    const trail = P.pose.pas && side < 0, odd = i % 2; let x, y;
    P.cubes.spawn(null, null, { life: 1.5, late: i * +every, sign: '♪', path: (age) => {
      const c = P.group.position; if (!trail || x === undefined) x = c.x + side * (11.5 + (trail ? 0 : odd * 5.2)); if (y === undefined) y = c.y + 6 + (trail ? odd * 3.4 : 0);
      return [x, y + age * 6.5 + Math.sin((age + i * every) * 8) * 0.7, 4, 3];
    } });
  } },
  /** A block with a « ? » comes down and hangs above him. When he bumps it ("hit"), it hops and a star bursts out of it; it falls onto his right hand ("caught"), and he throws it into his mouth ("eaten"). */
  bloc: (P, hit, caught, eaten, y = 13.6) => P.cubes.spawn(null, null, { life: eaten + 0.15, after: (b) => { b.on = false; b.size = 0; }, sign: (age) => (age < hit + 0.08 ? '?' : '★'), path: (age) => {
    if (age < hit + 0.26) return [0.6, y + Math.max(0, 1 - age / 0.3) * 15 + (age > hit && age < hit + 0.08 ? 3 : 0), 5, 9.7];
    const h = P.hands[1], hx = h.x.x + 0.8, hy = h.y.x + 6.4, k = clamp((age - hit - 0.26) / (caught - hit - 0.26), 0, 1), m = clamp((age - eaten + 0.3) / 0.3, 0, 1), to = P.onBody(P3.FACE.axis, P3.FACE.mouthY - 2.5, 0);
    return [mix(mix(0.6, hx, k), to.x, Math.min(1, m * 1.5)), mix(mix(y, hy, k) + 16 * k * (1 - k), to.y, m) + 38 * m * (1 - m), 5, m > 0.7 ? 4.6 : 5.2];
  } }),
  /** A mouthful: a sign of code falls from the top of the page, straight into his mouth if he stands under it. */
  bouchee: (P, sign, x = 0, seconds = 0.7) => P.cubes.spawn(null, null, { life: +seconds + 0.03, after: (b) => { b.on = false; b.size = 0; }, sign, path: (age) => { const t = Math.min(1, age / seconds), m = P.onBody(P3.FACE.axis, P3.FACE.mouthY - 2.9, 0).y, top = P.ecran.high + 5; return [+x, top + (m - top) * t, 5, t > 0.95 ? 4 : 5.2]; } }),
  /** The last mouthful is as big as his mouth: it hangs above him, drops, stays stuck between his lips like a cork, and goes down in two gulps. */
  bouchon: (P, sign) => P.cubes.spawn(null, null, { life: 1.24, after: (b) => { b.on = false; b.size = 0; }, sign, path: (age) => { const up = P.ecran.high - 6.6, m = P.onBody(P3.FACE.axis, P3.FACE.mouthY - 7.5, 0).y; return [0.4, age < 0.5 ? up + 12 * Math.pow(Math.max(0, 1 - age / 0.35), 2) : mix(up, m, Math.min(1, (age - 0.5) / 0.14)), 5, age > 1.12 ? 4 : age > 1.02 ? 9.7 : 14.5]; } }),
  /** He snores: two Z rise and go. The third stays above his head and grows, until it is too heavy: "fall" seconds after the first, it falls on him, goes down and up again with him, and is thrown away. */
  ronfle: (P, fall = 2.75) => [0, 0.7, 1.4].forEach((late, i) => {
    const big = i > 1, hit = fall - late; P.cubes.spawn(null, null, { life: big ? hit + 0.27 : 1.7, late, sign: 'Z', after: big ? (b) => b.v.set(38, 30, 0) : null, path: (age) => {
      const c = P.onBody(P3.J.axis + 5, 14, 0), x = c.x, y = c.y, up = Math.min(1, age / 0.6), q = clamp((age - hit + 0.16) / 0.16, 0, 1); if (!big) return [x + up * (3 + 3 * i) + Math.sin(age * 4), y + age * 7, 5, 3];
      const n = age < 0.4 ? 1 : age < 0.75 ? 2 : 3, top = P.onBody(P3.J.axis, P3.Y1, 0).y + 2.1 * n;      // n: so many pixels of the screen for one of its own
      return [mix(x, P.group.position.x + 0.6, up) + (n > 2 && age < hit ? Math.sin(age * 40) * 0.5 : 0), mix(mix(y, Math.min(P.ecran.high - 2.1 * n - 0.6, top + 9), up), top, q * q), 5, n > 1 ? n * 4.85 : 3];
    } });
  }),
  /** One knock of his right fist: cubes fly around it, and a letter of « TOC » appears (k: which one). The letters stay above him, until he comes closer and bumps them out of the page. */
  toc: (P, k, seconds) => { P.cubes.pop(7, 1.7, [12.5, 3], { size: 1.6, life: 0.4, sign: '' }); P.cubes.spawn(null, null, { life: +seconds, sign: 'TOC'[k], after: (b) => { b.v.set((k - 1) * 20, 40, 0); b.max = 0.5; }, path: (age) => [1.2 + (k - 1) * 8, 16.4 + (age < 0.08 ? 2.4 : 0), 5, 9.7] }); },
  /** The three letters come back, one after the other, and each one falls on his head: 0.25 s, 0.55 s and 0.85 s after the start. */
  retombe: (P) => ['T', 'O', 'C'].forEach((sign, k) => { const hit = 0.25 + k * 0.3; P.cubes.spawn(null, null, { life: hit + 0.03, sign, after: (b) => { b.v.set([-46, 46, -46][k], 34, 0); b.max = 0.7; }, path: (age) => { const c = P.onBody(P3.J.axis, P3.Y1, 0), t = clamp((age - hit + 0.24) / 0.24, 0, 1); return [c.x, mix(P.ecran.high + 6, c.y + 3.6, t * t), 5, 9.7]; } }); }),
  /** A bug in his picture, to use with "glitch: 1": it is cut in three (his hem, his mouth and belly, his eyes and the top), and each piece has slid sideways, by so many units, for so many seconds. */
  tranches: (P, low, middle, high, seconds) => { for (let i = 0; i < 16; i++) P.rig.cut[i] = +(i < 4 ? low : i < 8 ? middle : high); P.cutAt = P.time + +seconds; },
  /** Six cubes fly out of the top of his head, like a fan. */
  gerbe: (P) => { for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * Math.PI, p = P.onBody(P3.J.axis + Math.cos(a) * 6, P3.Y1 - 1, 1).clone(); P.cubes.spawn(p, p.clone().set(Math.cos(a) * 34, Math.sin(a) * 16 + 8, 0), { size: 1.7, life: 0.5, sign: '' }); } },
  /** He is dizzy: three stars turn above his head. */
  tournis: (P, seconds) => { for (let i = 0; i < 3; i++) P.cubes.spawn(null, null, { life: +seconds, sign: '★', path: (age) => { const a = age * 4 + i / 3 * Math.PI * 2, c = P.onBody(P3.J.axis, P3.Y1, 0); return [c.x + Math.cos(a) * 9, c.y + 3.4 - Math.sin(a) * 2.6, 5, 3]; } }); },
  /** The ball of the oldest video game, and the score of each hand. It starts from the middle; after the last hit it stays on his nose for a moment, then his laugh throws it out of the page. */
  pong: (P) => {
    const n = RALLYE.length - 1, place = (i) => (i < n ? [i % 2 ? 10.5 : -8.1, RALLYE[i][1]] : (({ x, y }) => [x, y])(P.onBody(P3.FACE.axis, 0.4, 0)));
    P.cubes.spawn(null, null, { life: RALLYE[n][0] + 0.8, sign: '', after: (b) => { b.v.set(12, 70, 0); b.size = 3; b.max = 1.6; }, path: (age) => { const serve = age / RALLYE[0][0], size = 3 * Math.min(1, age / 0.2); if (serve < 1) return [mix(2, -8.1, serve), mix(-13, RALLYE[0][1], serve), 5, size]; let i = 0; while (i < n - 1 && age > RALLYE[i + 1][0]) i++; const [x0, y0] = place(i), [x1, y1] = place(i + 1), k = clamp((age - RALLYE[i][0]) / (RALLYE[i + 1][0] - RALLYE[i][0]), 0, 1); return [mix(x0, x1, k), mix(y0, y1, k), 5, size]; } });
    [-9.6, 12].forEach((x, side) => P.cubes.spawn(null, null, { life: RALLYE[n][0] + 0.7, sign: (age) => String(RALLYE.filter(([t], i) => i < n && i % 2 === side && age > t).length), after: (b) => { b.sign = null; b.v.set(0, 45, 0); b.max = 0.5; b.keep = 0.1; }, path: (age) => [x, 16.6, 5, 9.7 * Math.min(1, age / 0.2)] }));
  },
  /** The three cubes he juggles with, one throw every "beat" seconds after "wait" seconds. Each is thrown three times from one hand to the other; the very last throw is so high that it leaves the page, and lands on his head. After "seconds", they all fly out of the page. */
  jongle: (P, wait, beat, seconds) => ['★', '♥', '♪'].forEach((sign, i) => {
    const hold = (k) => { const h = P.hands[k % 2]; return [h.x.x + (k % 2 ? 0.8 : 0), h.y.x + 6.4]; }, top = () => { const c = P.onBody(P3.J.axis, P3.Y1, 0); return [c.x, c.y + 3]; }; let n = -1, from, at;      // n: how many times it has been thrown; at: where it is
    P.cubes.spawn(null, null, { life: seconds, sign, after: (b) => { b.v.set([10, -10, 0][i], 95, 0); b.g = 60; b.max = 0.6; }, path: (age) => {
      const a = age - wait - i * beat, now = clamp(Math.floor(a / (3 * beat)), -1, 2), last = i + now === 4, k = Math.min(1, (a - now * 3 * beat) / (last ? 1 : 1.9 * beat)); if (now > n) { n = now; from = at; }
      if (n < 0) { at = hold(i); if (!i) at[1] += 5.4; } else { const to = last ? top() : hold(i + n + 1); at = [mix(from[0], to[0], k), mix(from[1], to[1], k) + (last ? 170 : 82) * k * (1 - k)]; }
      return [...at, 5, 5.2 * Math.min(1, age / 0.2)];
    } });
  }),
  /** One small cube jumps out of his mouth, low enough not to hide his eye. */
  rot: (P) => { const p = P.onBody(P3.FACE.axis + 2, P3.FACE.mouthY - 3, 1).clone(); P.cubes.spawn(p, p.clone().set(34, 0, 2), { size: 3, life: 1.6, sign: ';' }); },
});
/* The page can be narrow (a phone) or wide: he finds its edges when he plays. */
const va = (P, x, seconds) => { P.pose.x = x; P.pose.allure = Math.abs(x - P.s.x.x) / seconds; };                    // he walks there, and arrives after that time
const la = (P, x) => { P.pose.x = P.s.x.x = P.s.x.t = P.was.x = x; P.s.x.v = 0; P.pose.allure = 0; P.snap = true; };      // he is there at once
const temps = (k, ...what) => [0.3 + k * 0.46, { jolt: [0, -32] }, ...what];                                          // one beat of his dance
const PORTE = { vers: 'dehors', palm: [0, 0.7, -0.8], doigts: 'ouverte' };                                             // an open hand that carries something, turned towards us just enough: seen from its side, it is a tray
const INDEX = { vers: 'haut', palm: 'avant', doigts: 'index', curl: [0, 0, 2, 2] };                                      // one finger up, and his thumb: the two others are only half folded, or the old screen draws a hook
const disco = (s, k) => ({ x: 2 * s, lean: 0.46 * s, tip: -0.12 * s, sway: -0.5 * s, squash: k > 1 ? -0.16 : 0.06, [s > 0 ? 'd' : 'g']: { la: [s > 0 ? 14.6 : -13, k > 1 ? 7.5 : 10, 5], ...INDEX }, [s > 0 ? 'g' : 'd']: { at: [11, -7.6, 1.6], vers: [-1, -0.25, 0.1], palm: 'arriere', doigts: 'poing' } });      // his weight on one side, that arm up
const miam = (t, x, belly, from, eyes) => [[from, '~vif', { x, squash: 0.08, lookX: 0, lookY: -1, nod: -0.5 }, eyes, 'bouche:rire', { bouche: { y: -1.1 } }], [t + 0.04, { squash: -0.14, cheeks: 0.8, belly, lookY: 0, nod: 0 }, 'yeux:heureux', 'bouche:serree'], [t + 0.3, { squash: 0, cheeks: 0 }]];      // he goes under it with his mouth open, and gulp
const toque = (k) => { const t = 0.75 + k * 0.5; return [[t - 0.24, '~vif', { squash: 0.06, lean: -0.08, d: { size: 1, up: 3.4 } }], [t, '~sec', { squash: -0.1, lean: 0.1, d: { size: 2, up: -2 }, jolt: [0, -18] }, `fx:toc:${k}:${1.99 - k * 0.5}`]]; };      // one knock: the fist goes back, and comes at us
const RALLYE = [[0.6, -8], [1.35, -15], [2.02, -10], [2.6, -7.5], [3.08, -14.5], [3.46, -9], [3.76, 0]];                               // pong: when the ball is hit, and how high: by his left hand, by his right hand, and so on, and at last by his nose
const suit = (s) => ({ yaw: 0.436 + s * 0.6, lookX: 1.6 * s, x: 1.2 * s, lean: 0.08 * s });      // his eyes on the ball. His face does not change
const vole = (under) => (P) => { P.pose.y = P.ecran.high - under; };                                                          // how high he goes, from the top of the page
const SIFFLE = { bouche: { on: 1, w: 0.9, up: 0.9, down: 0.9, n: 2, y: -0.6 } };                                       // his mouth when he whistles, big enough for the old screen
P3.animations({
  /** He comes right up to the glass, waves with a big glove, and winks. */
  salut: { nom: 'Salut', groupe: 'ecran', monde: 'ecran', souvent: 3, temps: [
    [0, '~vif', { size: 0.88, squash: -0.12 }, 'yeux:grands', 'bouche:ronde'],
    [0.42, { size: 1.18, y: -1.6, squash: 0.06 }], [0.64, { squash: 0, lookX: -1, yaw: -0.1 }], [1.02, { lookX: 1, yaw: 0.97 }],      // he comes right up to the glass: is there somebody?
    [1.42, 'face', 'g:hanches+poing', { g: { out: 10.4 }, x: -1, lean: -0.16, tip: 0.1, lookX: 0 }, 'yeux:heureux', 'bouche:grin', { d: { la: [12, 5, 6], doigts: 'ouverte', size: 1.8, turn: [-0.04, 0.3, 1.7] } }],
    [3.05, { lean: -0.05, tip: -0.2, d: { turn: 0 } }, 'oeilg:normaux', 'oeild:heureux', 'bouche:langue'],
    [4.05, '~normal', 'droit', { size: 0.96, x: 0, y: 0, squash: -0.06 }, 'yeux:repos', 'bouche:repos', 'mains:repos'],
    [4.4, null]] },
  /** He goes for a walk, out on one side of the page and back by the other, whistling. */
  promene: { nom: 'Balade', groupe: 'ecran', monde: 'ecran', souvent: 4, temps: [
    [0, '~vif', { yaw: 1.3, lean: -0.2, squash: -0.12 }, 'yeux:doux', SIFFLE],
    [0.4, { lean: 0.32, squash: 0, pas: 1.4, roll: [0, 0.11, 2], fx: (P) => va(P, P.ecran.right + 19, 2.2) }], [0.72, 'fx:siffle:4:-1:0.4'],
    [2.9, { pas: 0, roll: 0, lean: 0.7, tip: 0.3, g: { la: [0, -9, 6], vers: 'dedans', palm: 'arriere', doigts: 'ouverte' }, d: { de: [-9, 0, -8] }, fx: (P) => { la(P, P.ecran.left - 14); P.pose['g.out'] = -P.ecran.left - 2; } }, 'yeux:grands', 'bouche:ronde'],
    [3.05, { fx: (P) => { P.pose.x = P.ecran.left + 4.4; } }], [3.5, { yaw: 0.6, fx: (P) => { P.pose.x = P.ecran.left + 6.6; } }], [4, { yaw: 1.3, lookX: 1 }],      // he looks in from the other side, at us, then ahead: is the way clear?
    [4.4, { lean: 0.32, tip: 0, pas: 1.4, roll: [0, 0.11, 2], fx: (P) => va(P, 0, 2.2) }, 'mains:repos', { lookX: 0 }, 'yeux:doux', SIFFLE, 'fx:siffle:4:1:0.58'],
    [6.7, '~vif', 'droit', 'face', { pas: 0, squash: -0.1 }, 'yeux:heureux', 'bouche:grin'], [6.9, { squash: 0 }],
    [7.6, null]] },
  /** Eight beats: left, right, left, right, up, down, and a spin; then the disco pose. */
  groove: { nom: 'Groove', groupe: 'ecran', monde: 'ecran', souvent: 2, temps: [
    [0, '~vif', { squash: -0.16, flare: 0.2 }, 'yeux:heureux', 'bouche:grin', both({ de: [-0.5, -2, 0] })],
    ...[-1, 1, -1, 1].map((s, k) => temps(k, disco(s, k))),      // one happy face for the four first beats: it is his body that dances
    temps(4, 'droit', { x: 0, y: 0.5, squash: 0.16 }, bords(11.5, 12.6, { vers: 'haut', palm: 'avant', doigts: 'ecartee' }), 'visage:joie'), [2.48, { mains: { out: 13.4 } }], [2.55, 'fx:siffle:1:-1', 'fx:siffle:1:1'],
    temps(5, { y: -4.5, squash: -0.22, flare: 0.3 }, both({ at: [12, -7, 3], vers: 'bas', palm: 'dedans', doigts: 'ouverte' })),
    temps(6, '~normal', { y: -3.5, squash: 0.1, flare: 0.25, tour: 1 }, { d: { la: [1.6, 12.6, 5], ...INDEX }, g: { la: [0.6, -5, -5], size: 0.5, doigts: 'poing' } }),      // he turns once under his own finger, like a top
    temps(8.2, '~vif', 'droit', { x: -2, y: 0, lean: -0.4, tip: 0.1, sway: 0.4 }, { d: { la: [13, 6.5, 5], ...INDEX, size: 1.9 } }, 'g:hanches+poing', { g: { out: 10.8 } }, 'oeilg:normaux', 'oeild:heureux', 'bouche:grin', { bouche: { y: -1.3 } }),
    [5.3, 'droit', { squash: -0.08, x: 0 }, 'yeux:repos', 'bouche:repos', 'mains:repos'],
    [5.65, null]] },
  /** A block with a « ? », as in the old games: he jumps, bumps it with his head, and eats the star that comes out of it: he was small, he grows. */
  bloc: { nom: 'Bloc', groupe: 'ecran', monde: 'ecran', souvent: 2, temps: [
    [0, '~vif', { pied: 1, y: -6.4 }, 'yeux:grands', 'bouche:ronde', { fx: (P) => P3.FX.bloc(P, 1.7, 2.55, 3.6) }], [0.18, { coupe: { size: 0.86 }, size: 0.86 }], [0.34, { coupe: { size: 0.72 }, size: 0.72 }],      // he becomes small, step by step
    [0.5, { lookY: -1.6, nod: -0.4, curl: 0.5 }],      // what is that, up there?
    [1.15, { lookY: 0, nod: 0, squash: -0.3, flare: 0.3, curl: -0.4 }, 'yeux:malins', 'bouche:grin', bords(11.5, -17, { vers: 'bas', palm: 'arriere', doigts: 'poing' })],
    [1.6, '~sec', { y: 0, squash: 0.18, flare: -0.2 }, bords(9.5, -4, { vers: 'haut', palm: 'avant', doigts: 'poing' })],
    [1.7, { squash: -0.08, shake: 0.12 }], [1.84, '~vif', { y: -6.4, squash: 0.06, shake: 0 }], [2, { squash: -0.16, flare: 0.25 }],      // bump
    [2.2, 'droit', { lean: 0.12, lookX: 0.8, lookY: -0.8 }, 'yeux:etoiles', 'bouche:rire', { d: { la: [12.4, -12.6, 5], ...PORTE } }, 'g:repos'],      // a star!
    [2.55, { d: { up: -14.6 }, lookY: 0.3, squash: -0.08 }], [2.72, { d: { up: -12.6 }, squash: 0.04 }],      // caught!
    [3.18, { d: { up: -14.6 }, squash: -0.1 }], [3.3, '~sec', 'droit', { d: { up: -9.6 }, squash: 0.08, lookX: 0, lookY: -1 }],      // up it goes, into his open mouth
    [3.68, '~vif', { squash: -0.16, cheeks: 0.7, belly: 0.3, lookY: 0 }, 'mains:repos', 'yeux:heureux', 'bouche:serree'],
    [3.98, 'droit', { coupe: { size: 0.82 }, size: 0.82 }], [4.16, { coupe: { size: 0.92 }, size: 0.92 }], [4.34, { coupe: { size: 1.02 }, size: 1.02 }],      // he grows step by step, as they do there
    [4.52, { size: 1.1, chest: 0.5, jolt: [0, 20] }, 'visage:fier', 'mains:hanches+poing', { mains: { out: 10.6 } }],
    [5.65, 'droit', { size: 1, y: 0, squash: -0.08 }, 'yeux:repos', 'bouche:repos', 'mains:repos'],
    [6.05, null]] },
  /** Signs of code fall from the top: he catches them in his mouth, and the last one is enormous. A small burp: oh, sorry! */
  croque: { nom: 'Croque', groupe: 'ecran', monde: 'ecran', souvent: 2, temps: [
    [0, { y: -4, curl: 0.4 }, 'fx:bouchee:{:3.6:1'],
    ...miam(1, 3.6, 0.35, 0, 'yeux:normaux'), [1.5, 'fx:bouchee:0:-3:1'], ...miam(2.5, -3, 0.7, 1.75, 'yeux:heureux'),      // from the first mouthful to the second, his eyes stay happy: only his mouth works
    [3.26, { x: 0, lookY: -1 }, 'yeux:grands', 'bouche:gouffre', 'fx:bouchon:#'], [3.56, { squash: 0.1, neck: -1 }],      // that one is too big...
    [3.93, '~sec', { squash: 0, lookY: 0, x: [0, 0.4, 5] }],      // ... it is stuck...
    [4.42, '~vif', { x: 0, squash: -0.26, belly: 1.2, cheeks: 0.8, neck: 0, shake: 0.12 }, 'yeux:heureux', 'bouche:sourire'], [4.64, '~normal', { squash: 0, cheeks: 0, shake: 0 }, both({ at: [6.6, -8.4, 6], vers: 'dedans', palm: 'arriere', doigts: 'ouverte' })],      // ... no, it is not
    [4.85, { belly: [1.2, 0.1, 1.8], mains: { out: [6.6, 1.2, 1.7], up: [-8.4, 1.2, 1.7, 1.6] } }],      // he strokes his belly
    [5.8, '~vif', { mains: { out: 6.6, up: -8.4 }, cheeks: 0.8, chest: 0.5, belly: 0.8, squash: 0.12, curl: 0.8 }],      // something comes up...
    [6.12, '~sec', { squash: -0.12, cheeks: 0, chest: 0, belly: 0.4, jolt: [0, 20] }, 'yeux:grands', 'bouche:ronde', 'fx:rot'],
    [6.32, '~vif', { squash: 0, curl: 0 }, { d: { at: [3, -2.6, 5], vers: 'dedans', palm: 'arriere', doigts: 'ouverte', size: 1.2, len: [0, 1, 1, 1] } }, 'g:repos'], [6.6, { lookX: -1, yaw: -0.2 }], [6.95, { lookX: 1, yaw: 1.07 }],      // did anybody hear that?
    [7.3, 'face', { lookX: 0, belly: 0, y: [-2, 0.6, 3.5] }, 'yeux:heureux', 'bouche:serree'],
    [7.95, '~normal', 'droit', { y: 0 }, 'yeux:repos', 'bouche:repos', 'mains:repos'],
    [8.25, null]] },
  /** He yawns, sinks and snores, until his own biggest Z falls on his head. Me, asleep? Not at all. */
  sieste: { nom: 'Sieste', groupe: 'ecran', monde: 'ecran', souvent: 4, temps: [
    [0, { squash: -0.06, bow: 0.1 }, 'yeux:mefiants', 'bouche:serree'],
    [0.7, '~lourd', { squash: 0.18, chest: 0.2, bow: -0.1, nod: -0.3, curl: 0.5 }, 'yeux:serres', 'bouche:baille', { g: { la: [-12.6, 12, 4] }, d: { la: [14.6, 12, 4] }, mains: { vers: 'haut', palm: 'avant', doigts: 'poing' } }],      // both fists in the air: a yawn as big as he is
    [1.95, '~lourd', 'droit', { pied: 1, y: -6.5, tip: 0.3, lean: 0.12, curl: -1.1, coupe: { 'oeilg.h': 0.9, 'oeild.h': 0.9 } }, 'yeux:fermes', 'bouche:siffle', 'mains:repos'], [2.5, '~mou', { belly: [0.15, 0.2, 0.45], squash: [-0.1, 0.05, 0.45] }, 'fx:ronfle:2.75'],      // he sinks slowly, and then he breathes
    [5.25, '~sec', { squash: -0.36, belly: 0, tip: 0, lean: 0, curl: 0.8, shake: 0.17 }, 'yeux:grands', 'bouche:ronde'], [5.38, { shake: 0 }],      // his own Z wakes him up
    [5.46, '~vif', { squash: 0.06, y: -3, curl: 0.3 }, both({ de: [0.5, 6, 1], doigts: 'ouverte' })], [5.66, { squash: 0 }],
    [6.1, { y: 0, lookX: -1, yaw: -0.2 }, 'mains:repos'], [6.5, { lookX: 1, yaw: 1.07 }], [6.75, bords(13, -6, { front: -9 })],      // did anybody see that?
    [6.95, 'face', { lookX: 0.4, lookY: -1.6, lean: [-0.12, 0.2, 1], tip: 0 }, 'yeux:normaux', SIFFLE, bords(4, -8, { front: -9 }), 'fx:siffle:2:1:0.5'],      // his hands behind his back: me, asleep?
    [8.1, 'droit', { lookX: 0, lookY: 0, lean: 0 }, 'yeux:repos', 'bouche:repos', 'mains:repos'],
    [8.5, null]] },
  /** Toc, toc, toc on the glass, with a big fist. Is there anybody? He looks out at us, a hand above his eyes. Nobody. Oh well. */
  toc: { nom: 'Toc toc', groupe: 'ecran', monde: 'ecran', souvent: 2, temps: [
    [0, '~vif', { y: -4.6, squash: -0.1, d: { la: [13, 2, 6], vers: 'haut', palm: 'arriere', doigts: 'poing' } }, 'yeux:normaux', 'bouche:serree'],
    ...[0, 1, 2].flatMap(toque),
    [2.1, 'droit', 'mains:repos', { tip: 0.2, lean: -0.1 }], [2.55, { d: { la: [15, 6, 6], vers: 'haut', palm: 'avant', doigts: 'ouverte' } }],      // no answer
    [2.7, 'droit', { size: 1.25, y: -2.2, squash: 0.04, lookX: -1, yaw: -0.1 }, 'd:front+ouverte', { d: { out: 4.8, up: 7.4, size: 1.3, palm: 'avant', len: [0, 1.2, 1.2, 1.2] } }, 'yeux:grands', 'bouche:ronde'], [2.9, { squash: 0 }],      // he comes to the glass: hello?
    [3.35, { lookX: 1, yaw: 0.97 }],
    [3.95, 'face', { size: 0.8, x: 0.6, y: 0, lookX: 0, squash: 0.06, neck: -1.6, tip: 0.2 }, { g: { la: [-11, -3, 6] }, d: { la: [13, -3, 6] }, mains: { vers: 'dehors', palm: 'avant', doigts: 'ouverte', size: 1.1 } }, 'yeux:mefiants', 'bouche:coin'],
    [4.6, { y: -7, squash: -0.08, neck: 0, mains: { up: -9 } }, 'fx:retombe'],      // nobody: oh well
    [4.85, 'yeux:serres', 'bouche:serree', 'mains:repos'], ...[4.85, 5.15, 5.45].flatMap((t, k) => [[t, '~sec', { y: -7, squash: -0.14 - 0.04 * k }], [t + 0.13, '~vif', { squash: 0.02 }]]),      // his own letters fall on his head: toc, toc, toc
    [5.8, 'droit', { size: 1, y: 0, lookY: -1.6 }, 'yeux:normaux', 'bouche:coin'],      // is that all?
    [6.45, { lookY: 0 }, 'yeux:repos', 'bouche:repos'],
    [6.75, null]] },
  /** A bug: he is here, he is there, he is in three pieces. He looks at himself, claps himself together with both hands: as good as new! */
  bugue: { nom: 'Bug', groupe: 'ecran', monde: 'ecran', souvent: 1, temps: [
    [0, '~vif', { size: 0.88, y: -1 }],
    [0.4, { glitch: 1.2 }, 'yeux:grands', 'bouche:ronde'], [0.55, { glitch: 0 }],      // what was that?
    [1.1, { glitch: 1, x: -4, coupe: { x: -4, mains: 1 } }], [1.45, { x: 3.4, coupe: { x: 3.4, mains: 1 } }],
    [1.8, { x: 0, glitch: 1, coupe: { x: 0, glitch: 1, mains: 1 } }, 'fx:tranches:3:-4.2:4.8:2.05', 'yeux:grands', 'bouche:tremble', { yeux: { dy: 0.9 }, bouche: { y: -1.4 } }],
    [2.35, { yaw: 0, nod: 0.2 }], [2.85, { yaw: 0.87 }],      // what is that... and that?
    [3.3, 'face', { nod: 0 }, bords(12.6, -4.6, { vers: 'haut', palm: 'dedans', doigts: 'ouverte', size: 1.5 }), 'yeux:serres', 'bouche:serree'],
    [3.8, '~clac', { glitch: 0, squash: 0.2, shake: 0.15, mains: { out: 8.6 } }, 'fx:gerbe'], [3.92, { shake: 0 }],
    [4.05, '~normal', { squash: 0 }, 'mains:repos'],
    [4.45, '~vif', { size: 1, x: -1.8, lean: -0.14, tip: -0.12 }, { d: { la: [12.6, 2, 6], vers: 'dehors', palm: 'avant', doigts: 'pouce', size: 2 } }, 'oeilg:normaux', 'oeild:heureux', 'bouche:grin', { bouche: { y: -1.3 } }],      // as good as new
    [5.6, 'droit', { x: 0, y: 0, squash: -0.06 }, 'yeux:repos', 'bouche:repos', 'mains:repos'],
    [6, null]] },
  /** A giant glove throws him like a coin: he spins, up, down, lands in the open hand, turns slower and slower... and sees stars. */
  piece: { nom: 'Pièce', groupe: 'ecran', monde: 'ecran', souvent: 1, temps: [
    [0, '~vif', { pied: 1, squash: -0.1, flow: -5 }, 'yeux:grands', 'bouche:ronde', { g: { la: [-6, -36, 6] }, d: { la: [6, -36, 6] } }],
    [0.25, { coupe: { size: 0.78 }, size: 0.78, squash: 0 }], [0.4, { coupe: { size: 0.55 }, size: 0.55, y: 5 }, { d: { la: [-0.3, -20, 6], vers: 'dehors', palm: 'avant', doigts: 'poing', size: 2 } }],
    [0.65, { y: 0.6, squash: -0.1 }], [1.05, { d: { up: -23 }, y: -2.4, squash: -0.26 }],      // he sits on a giant fist, that goes down a little...
    [1.4, '~vif', { squash: 0.24, flood: 1, tour: 1, d: { up: -18, doigts: 'pouce' }, fx: vole(7) }, 'visage:joie'], [1.6, '~normal', { squash: 0, fx: vole(4.4) }], [1.75, { tour: 1 }],      // ... and the thumb throws him
    [2.05, { d: { la: [-5.2, -20.6, 6], ...PORTE, palm: [0, 0.7, 0.8], len: [1, 1.2, 1.2, 1.2] } }], [2.2, { fx: vole(8), tour: 1 }], [2.35, { y: 5 }],
    [2.55, '~sec', { y: -1.8, squash: -0.24, flood: 0, d: { up: -20.6 }, shake: 0.1 }, 'fx:eclats:5'], [2.68, '~normal', { squash: 0, y: 3, tour: 1, shake: 0, d: { up: -18.2 } }, 'yeux:grands', 'bouche:ronde'],
    [3.1, '~lourd', { tour: 1, roll: 0.12 }], [3.8, { tour: 1, roll: -0.1 }],      // slower and slower
    [4.55, '~vif', { roll: [0, 0.16, 0.9] }, { yeux: { on: 1, sign: 'spirale', signOn: 1, w: 7.6, h: 7.6, dy: 1.4 } }, 'bouche:langue', { bouche: { y: -2 } }, 'fx:tournis:1.25'],      // he is dizzy (he is half his size: a smaller spiral could not be read)
    [5.8, { roll: 0, flow: 1, coupe: { size: 0.78 }, size: 0.78, y: 0 }, 'yeux:serres', 'bouche:serree', 'mains:repos'], [6, { coupe: { size: 1 }, size: 1, lean: [0, 0.14, 3] }],      // he shakes it off
    [6.55, { lean: 0 }, 'yeux:repos', 'bouche:repos'],
    [6.9, null]] },
  /** The oldest video game: his hands are the two rackets, the ball goes faster and faster... and ends on his nose. */
  pong: { nom: 'Pong', groupe: 'ecran', monde: 'ecran', souvent: 2, temps: [
    [0, '~vif', { y: -4.6, squash: -0.08 }, 'yeux:normaux', 'bouche:serree', { g: { la: [-12, RALLYE[0][1], 6] }, d: { la: [14.4, -11, 6] }, mains: { vers: 'haut', palm: 'avant', doigts: 'ouverte' } }, { mains: { len: [0, 1.3, 1.3, 1.3] } }, suit(-1), 'fx:pong'],
    ...RALLYE.slice(0, -1).flatMap(([t, y], i) => { const k = i % 2 ? 'd' : 'g', s = i % 2 ? 1 : -1, out = i % 2 ? 14.4 : 12; return [[i ? RALLYE[i - 1][0] + 0.05 : 0.25, { [k]: { up: y } }], [t, '~sec', { [k]: { out: out - 1.6 }, squash: 0.04 }], [t + 0.09, '~vif', { [k]: { out }, squash: -0.03 }, i < 5 ? suit(-s) : suit(0)]]; }),
    [3.76, '~sec', 'face', { squash: -0.12, shake: 0.15 }, 'yeux:grands', { yeux: { dx: -1.6, dy: 1.6 } }, 'bouche:ronde', { bouche: { y: -2.2 } }], [3.88, '~vif', { squash: 0, shake: 0 }],      // on his nose
    [4.56, 'droit', { x: 0, y: [-3, 0.7, 4] }, 'visage:joie', both({ at: [6.6, -8.4, 6], vers: 'dedans', palm: 'arriere', doigts: 'ouverte' })],
    [5.55, 'droit', { y: 0 }, 'yeux:repos', 'bouche:repos', 'mains:repos'],
    [5.9, null]] },
  /** He juggles with three cubes, his tongue out. The last one goes so high that it is lost... and lands on his head: ta-da! */
  jongle: { nom: 'Jongle', groupe: 'ecran', monde: 'ecran', souvent: 2, temps: [
    [0, '~vif', { pied: 1, size: 0.8, y: -6, squash: -0.08 }, bords(11.2, -13, PORTE), 'yeux:normaux', { yeux: { dy: 1.6 } }, 'bouche:langue', { bouche: { w: 1.6, smile: 0.2 } }, { fx: (P) => P3.FX.jongle(P, 0.7, 0.4, 5.95) }],
    ...[0, 1, 2, 3, 4, 5, 6, 7, 8].flatMap((m) => { const t = 0.7 + m * 0.4, k = m % 2 ? 'd' : 'g', s = m % 2 ? 1 : -1; return [[t - 0.17, { [k]: { up: -9.5, out: 7 }, yaw: 0.436 + 0.36 * s, lean: 0.07 * s }], [t + 0.05, { [k]: { up: -12.5, out: 11.2 } }]]; }),      // he throws from the inside, he catches on the outside
    [4.07, 'face', 'droit', { lookY: -1 }, 'yeux:grands', { yeux: { dy: 2 } }, 'bouche:ronde'],      // where is it?
    [4.9, '~sec', { squash: -0.22, lookY: 0, shake: 0.1 }, 'visage:fier'], [5.02, '~elastique', { squash: 0.04, shake: 0, lean: [0, 0.07, 1.2] }, { mains: { up: -6 } }],      // on his head: ta-da!
    [5.78, '~vif', { squash: -0.24, lean: 0, mains: { up: -16 } }], [5.95, '~sec', { squash: 0.16, y: -2 }, bords(13, 3, { vers: 'haut', palm: 'avant', doigts: 'ecartee' }), 'visage:joie'], [6.12, '~vif', { squash: 0, y: -6 }],      // and hop, away with all three
    [6.75, '~normal', 'droit', 'face', { size: 1, y: 0, lookY: 0 }, 'yeux:repos', 'bouche:repos', 'mains:repos'],
    [7.15, null]] },
});
})(window.P3);
