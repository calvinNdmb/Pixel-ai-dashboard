/* attente: what he does when nothing happens. Small things, slow, that stay near him: nothing comes where the hour is written, above him. */
((P3) => {
'use strict';
const { both, bords, clamp, mix, sm, J, FACE, Y1, PITCH, YAW, TAU } = P3, FACING = [PITCH, YAW * 0.6, 0];
const ease = (k) => k * k * (3 - 2 * k);
/** A path from place to place: [[time, x, y, z, size], ...], or a function in place of the four numbers. Between two of them it slows down at both ends, or goes as a third thing says (rebond). */
const trajet = (list) => (age) => { let i = 0; while (i < list.length - 1 && age >= list[i + 1][0]) i++; const at = (q) => (typeof q[1] === 'function' ? q[1](age) : q.slice(1)), a = at(list[i]), n = list[i + 1]; if (!n) return a; const b = at(n), k = (typeof n[1] === 'function' && n[2] || ease)(clamp((age - list[i][0]) / (n[0] - list[i][0]), 0, 1)); return a.map((v, j) => mix(v, b[j], k)); };
const rebond = (k) => 1 - Math.exp(-5.2 * k) * Math.cos(8.6 * k);      // it goes too far, comes back, and settles: like something on a rubber band
const gone = (b) => { b.on = false; b.size = 0; };
P3.effets({
  /** The cube that will not fall. It hangs under his hem, his hand (d) takes it down twice, it goes up again; then into his mouth. The times are those of "recalcitrant". */
  tetu: (P) => {
    const nid = () => { const p = P.onBody(J.axis + 1.5, -16.6, 1); return [p.x, p.y, 3, 3.3]; }, main = () => { const p = P.inHand(P.hands[1], -0.6, 3.6, 0.6); return [p.x, p.y, 5, 3.3]; }, bouche = () => { const p = P.onBody(FACE.axis, FACE.mouthY - 1.2, 1); return [p.x, p.y, 2, 2.2]; };
    const joue = () => [P.group.position.x + 9.5 + Math.sin(P.time * 3.1) * 0.5, P.group.position.y + 2 + Math.sin(P.time * 5) * 0.4, 5, 2.9], go = trajet([[0, nid], [1.75, nid], [1.8, main], [2.5, main], [3.2, nid, rebond], [3.7, nid], [3.75, main], [4.45, main], [5.35, joue, rebond], [5.75, joue], [6, bouche, (k) => k * k]]);
    P.cubes.spawn(null, null, { life: 6.02, sign: '#', after: gone, path: (age) => [...go(age), FACING] });
  },
  /** The little window at the tip of his curl, when it is a periscope. */
  lunette: (P, seconds = 3) => P.cubes.spawn(null, null, { life: +seconds, sign: '', path: (age) => { const p = P.tipOf(), k = Math.min(1, age / 0.2, (seconds - age) / 0.12); return [p.x + Math.sign(P.s.tirex.x + 3) * 0.5, p.y + 0.3, p.z + 1, 2.3 * k, FACING]; } }),
  /** The snake of the old games, made of his cubes. It goes round him, square after square, eats four cubes, grows, and bites its tail. */
  serpent: (P) => {
    const G = 3.1, X = 5, Y = 5, STEP = 0.125, way = [], x0 = 0.6, y0 = -2.6; let i = -X, j = -Y; const line = (dx, dy, n) => { for (; n > 0; n--) { way.push([i, j]); i += dx; j += dy; } };
    for (let k = 0; k < 9; k++) way.push([-X - 9 + k, -Y]); line(1, 0, 2 * X); line(0, 1, 2 * Y); line(-1, 0, 2 * X); line(0, -1, 2 * Y); line(1, 0, 4); line(0, 1, 2); line(-1, 0, 4);      // in from the left, once round him; then a small loop, straight into his own tail
    const N = way.length - 1, REPAS = [12, 21, 30, 40], place = (n) => way[clamp(n, 0, N)], room = ([a, b]) => [x0 + a * G, y0 + b * G, 5], fin = N * STEP;
    REPAS.forEach((n, k) => P.cubes.spawn(null, null, { life: n * STEP, late: 0, sign: '♥', colour: 'or', after: gone, path: (age) => [...room(place(n)), age < 0.4 + k * 0.1 ? 0 : 3] }));
    for (let k = 0; k < 15; k++) { const born = k < 3 ? 0 : (REPAS[Math.floor((k - 3) / 3)] + 1 + (k - 3) % 3) * STEP; P.cubes.spawn(null, null, { life: fin + 1.1, sign: (age) => (k ? '' : age > fin ? '✗' : '>'), after: (b) => b.v.set(clamp(b.p.x, -8, 8) * 1.5, 10, 0), path: (age) => { const n = Math.floor(Math.min(age, fin) / STEP) - k, on = age >= born && n >= 0; return [...room(place(n)), on && !(age > fin && Math.floor((age - fin) / 0.28) % 2) ? (k ? 2.7 : 3.4) : 0]; } }); }
  },
  /** A shooting star comes from the upper left; his hand (d) catches it, keeps it, throws it back. pris, lance: when. The page may draw its own star (play('etoile', { etoile: false })): then only what shines in his fist is drawn. */
  filante: (P, pris = 1.5, lance = 4.3) => {
    pris = +pris; lance = +lance;      // what is written after "fx:" is text
    if (!P.clip || !P.clip.o || P.clip.o.etoile !== false) {
      const poing = () => { const p = P.inHand(P.hands[1], 0, 1.4, 2); return [p.x, p.y, p.z + 1]; }, vol = (age) => { const k = age / pris, h = poing(), b = P.frameBox; if (k < 1) return [mix(Math.max(b.x0 - 3, -30), h[0], k), mix(b.y1 + 2, h[1], k * k * 0.4 + k * 0.6), 5]; const t = Math.max(0, age - lance); if (!t) return h; return [h[0] - t * 26, h[1] + t * 24, 5]; };
      P.cubes.spawn(null, null, { life: lance + 1, sign: '★', colour: 'or', path: (age) => { const held = age > pris && age < lance; return [...vol(age), held ? 0 : 3.4, [PITCH, 0, age * 5]]; } });
      for (let i = 1; i < 7; i++) P.cubes.spawn(null, null, { life: lance + 1, sign: '', colour: 'or', path: (age) => { const a = age - i * 0.055, seen = (a > 0 && age < pris + i * 0.055 && a < pris) || a > lance; return [...vol(Math.max(0, a)), seen ? 1.5 - i * 0.18 : 0]; } });
    }
    for (let i = 0; i < 6; i++) P.cubes.spawn(null, null, { life: lance, late: 0, sign: '', colour: 'or', path: (age) => { const t = age - pris - i * 0.09, h = P.hands[1], a = i / 6 * TAU + age * 1.1, r = 3.4 + 0.7 * Math.sin(age * 3 + i * 2), k = sm(0, 0.25, t) * (0.65 + 0.35 * Math.sin(age * 4 + i * 1.7)); return [h.x.x + Math.cos(a) * r * 1.1, h.y.x + Math.sin(a) * r, 7, t > 0 ? 1.5 * k : 0]; } });
  },
});
const pose = (o) => ({ fx: (P) => Object.assign(P.pose, o) });
P3.animations({
  /** A cube under him does not want to fall. He takes it down, it goes up again. Twice. So he eats it. */
  recalcitrant: { nom: 'Cube têtu', groupe: 'attente', souple: 1, temps: [
    [0, '~vif', 'face', { squash: -0.08 }, 'fx:tetu'], [0.16, '~normal', { y: 2.5, squash: 0.06 }], [0.3, { flow: -5 }], [0.5, { squash: 0 }],      // the others go back up: it is the only one left
    [0.62, 'yeux:normaux', 'bouche:coin', { lookY: 1.6 }], [0.74, { nod: 0.2, bow: 0.12, tip: -0.07 }],      // his eyes first, then his head
    [1.2, { d: { la: [8, -13, 5], vers: 'bas', palm: 'arriere', doigts: 'molle' } }], [1.6, { d: { la: [3.6, -11, 5], doigts: 'pince' } }],
    [1.92, '~sec', { squash: 0.05, lean: -0.04 }], [2, '~normal', { squash: -0.13, lean: 0.09, y: 1, tip: 0.04, d: { la: [8.4, -15.6, 5], turn: [0, 0.1, 7] } }, { bouche: 'serree' }],      // he pulls with all his weight, and it resists
    [2.5, '~elastique', { squash: 0.06, lean: 0, y: 2.5, d: { la: [11.5, -11.4, 5], doigts: 'ouverte', turn: 0 } }, 'bouche:sourire'], [2.75, '~normal', { squash: 0 }],      // there. Fall, now
    [3, { lookY: 1.4 }], [3.15, 'visage:mefiant', { tip: 0.1, lean: -0.05 }],
    [3.5, { squash: 0.04, tip: 0, d: { la: [3.6, -11, 5], doigts: 'pince' } }], [3.86, '~sec', { squash: 0.09, lean: -0.07 }],      // again, and harder
    [3.98, '~vif', { squash: -0.2, lean: 0.17, y: 0.2, bow: 0.18, d: { la: [12, -17, 5], turn: [0, 0.14, 8] } }, 'yeux:serres', 'bouche:serree'],
    [4.45, '~elastique', { squash: 0.08, lean: -0.05, y: 2.5, bow: 0.05, d: { la: [14.6, -8.4, 5], doigts: 'ouverte', turn: 0.2 } }, 'yeux:normaux', 'bouche:coin'], [4.7, '~normal', { squash: 0, lean: 0 }],
    [4.95, { lookY: 0, lookX: 1.4 }], [5.08, { nod: 0, bow: 0, yaw: 0.12, tip: 0.05 }, 'd:repos'],      // it is up to his cheek now
    [5.55, '~vif', { squash: -0.1, lean: -0.08 }], [5.74, { lookX: 0.4, squash: 0.1, lean: 0.12, yaw: 0.2 }, 'bouche:rire', { bouche: { down: 4.2 } }], [6.02, 'bouche:serree', 'yeux:heureux', { squash: -0.12, lean: 0, yaw: 0, lookX: 0, tip: 0, cheeks: 0.5 }],      // gulp
    [6.25, { squash: 0.03, nod: -0.08 }], [6.4, '~normal', { cheeks: 0, squash: 0, nod: 0.05, bosse: 0.9, bossex: 0, coupe: { bossey: -3 } }], [6.6, { bossey: -11, nod: 0 }, 'visage:doux'],
    [6.98, { bosse: 0, flow: 1, squash: -0.05 }], [7.1, { y: 0, squash: 0 }], [7.7, null]] },
  /** His two thumbs fight. He watches one, then the other. The one that lost goes and sulks behind his back. */
  duel: { nom: 'Duel', groupe: 'attente', souple: 1, temps: [
    [0, '~vif', 'face', 'yeux:normaux', 'bouche:coin', { nod: 0.15, lookY: 0.8 }, bords(5.6, -8.4, { front: 6, vers: 'dedans', palm: 'arriere', doigts: 'pouce', size: 1.35 })],
    [0.5, { squash: -0.05 }, bords(6.6, -8.8, { front: 6, turn: -0.15 })],      // they measure each other
    [0.75, '~sec', { lookX: -0.8, lean: 0.07, squash: 0 }, { g: { la: [-3.2, -7, 6.6], turn: 0.4 }, d: { la: [7, -9.2, 6], turn: -0.25 } }],      // the left one strikes
    [1.05, '~vif', { g: { la: [-5.8, -8.6, 6], turn: 0 }, d: { la: [6, -7.6, 6.4], turn: 0 } }],
    [1.3, '~sec', { lookX: 0.8, lean: -0.07 }, { d: { la: [3.2, -7, 6.6], turn: 0.4 }, g: { la: [-7, -9.2, 6], turn: -0.25 } }],      // the right one answers
    [1.6, '~vif', { d: { la: [5.8, -8.6, 6], turn: 0 }, g: { la: [-6, -7.6, 6.4], turn: 0 } }],
    [1.82, '~sec', { lookX: -0.5, lean: 0.05 }, { g: { la: [-3.4, -6.6, 6.6], turn: 0.35 } }], [2, { lookX: 0.5, lean: -0.05 }, { d: { la: [3.4, -7.4, 6.2], turn: 0.35 } }],      // faster
    [2.2, '~normal', 'yeux:grands', 'bouche:serree', { lookX: 0, raide: 1, jelly: 0.12, lean: -0.08, x: -0.8 }, { g: { la: [-5, -7.4, 6.6], turn: [0.3, 0.07, 7] }, d: { la: [2.6, -7.8, 6.2], turn: [0.4, 0.07, 7, 1] } }],      // locked: he leans with the one that pushes
    [2.85, { lean: 0.09, x: 0.9, tip: 0.05 }, { g: { la: [-2.2, -7, 6.6] }, d: { la: [5.4, -8.2, 6.2] } }],
    [3.35, '~vif', { squash: -0.1, lean: 0.14, x: 1.2, raide: 0, jelly: 0 }, 'yeux:serres', { g: { la: [-1.2, -5.8, 6.8], turn: 0.5 }, d: { la: [5.8, -10.6, 6], turn: 0.7, len: [0.7, 1, 1, 1] } }],      // the right one bends...
    [3.98, { squash: -0.14 }], [4.12, 'yeux:heureux', 'bouche:sourire', { squash: 0.07, lean: -0.08, x: 0, tip: 0, lookX: -0.8 }, { g: { la: [-12.2, 0, 5], vers: 'dehors', palm: 'avant', turn: [0, 0.2, 2.2], size: 1.35 }, d: { la: [9, -11.4, 5], doigts: 'poing', size: 1, turn: 0.25 } }],      // and the left one has won
    [4.35, '~normal', { squash: 0, lean: 0 }],
    [4.85, { lookX: 1.2, tip: 0.05 }, 'yeux:normaux', { d: { la: [10.2, -12, 4], turn: [0.3, 0.12, 1.6] } }], [5.2, { d: { la: [15.8, -9.4, 1], turn: 0 } }], [5.42, 'bouche:bouh', { d: { la: [11, -8, -6] }, lean: 0.08, squash: -0.05 }],      // it goes behind him, dragging itself
    [6.1, 'visage:doux', 'g:repos', { lookX: 0, lean: 0, squash: 0, tip: 0, nod: 0 }], [6.85, null]] },
  /** His face slides down, slowly, askew. After a while he feels it, and flicks it back into place. */
  glisse: { nom: 'Glisse', groupe: 'attente', souple: 1, temps: [
    [0, '~normal', 'face', 'yeux:normaux', 'bouche:sourire', { lean: -0.03 }],
    [0.5, '~mou', { oeild: { dy: -1.1 }, cheek: 0 }], [0.85, { bouche: { y: -1.2 }, tip: 0.03 }], [1.1, { oeilg: { dy: -1.3, dx: -0.2 } }],      // it comes unstuck, one piece after the other, like something heavy
    [1.35, { oeild: { dy: -3.6, dx: 0.4 }, lean: 0.03 }], [1.62, { bouche: { y: -3, x: 0.8 }, tip: 0.07 }], [1.85, { oeilg: { dy: -2.9, dx: -0.5 } }], [2.05, { oeild: { dy: -6.6, dx: 0.8 }, lean: 0.06 }], [2.3, { bouche: { y: -5, x: 1.6 } }], [2.5, { oeilg: { dy: -5, dx: -0.8 } }], [2.62, { oeild: { dy: -8.2, dx: 1 } }],
    [2.95, '~vif', 'bouche:ronde', { bouche: { y: -5, x: 1.6 }, squash: 0.05, tip: -0.05, lean: 0 }, { oeilg: { dy: -5, dx: -0.8 }, oeild: { dy: -8.2, dx: 1 } }],      // hm?
    [3.15, { squash: 0 }], [3.3, { oeilg: { h: 1.2 }, oeild: { h: 1.2 } }], [3.44, { oeilg: { h: 4 }, oeild: { h: 4 } }, { d: { la: [12, -15.5, 6], vers: 'haut', palm: 'arriere', doigts: 'pince', size: 1.2 } }],
    [3.8, { d: { la: [7.6, -16, 6] } }], [4.05, { squash: -0.09, y: -0.6, d: { la: [7.8, -18, 6], turn: -0.15 } }],      // he takes aim
    [4.22, '~sec', { d: { la: [7.2, -7, 6], doigts: 'index', turn: 0.2 }, y: 1.8, squash: 0.12, nod: -0.12 }], [4.26, '~elastique', { oeilg: { dy: 1.6, dx: 0 }, oeild: { dy: 1.6, dx: 0 }, bouche: { y: 1, x: 0 } }],      // tock
    [4.46, '~normal', { oeilg: { dy: 0 }, oeild: { dy: 0 }, bouche: { y: 0 }, y: 0, squash: -0.05, nod: 0.06, cheek: 1, d: { la: [12.6, -9, 5], turn: 0 } }], [4.64, { squash: 0, nod: 0, tip: 0 }], [4.85, 'visage:doux', 'd:repos'],
    [5.6, null]] },
  /** His curl grows, and looks around while he thinks of something else. He looks up: it snaps back, as if nothing had happened, and he jumps. */
  periscope: { nom: 'Périscope', groupe: 'attente', souple: 1, temps: [
    [0, '~vif', 'face', { lookX: -0.7, squash: -0.05 }, 'yeux:normaux', 'bouche:siffle'],
    [0.32, '~normal', { squash: -0.09, y: -1 }], [0.5, { tirex: -3, tirey: 5.5, squash: 0.03, y: -1.4 }], [0.6, 'fx:lunette:3.2'], [0.75, { squash: 0 }],      // it shoots up, and pushes him down
    [1.15, { tirex: -5.5, tirey: 5, lean: 0.03 }], [1.4, { tirex: -9.5, tirey: 4, lean: 0.05, tip: 0.04 }],      // it looks on one side: he leans on the other, without noticing
    [1.95, { tirex: -4, tirey: 6.2, lookX: 0.2 }], [2.2, { tirex: 3, tirey: 4.6, lookX: 0.7, lean: -0.05, tip: -0.04 }],
    [2.75, 'bouche:coin', { lookX: 0.4, lookY: -1.5 }, 'yeux:grands'], [2.9, { nod: -0.16, tip: 0.06, lean: 0 }],      // hm?
    [3.4, { tirex: 0.6, tirey: 6.6 }], [3.62, '~sec', { tirex: -0.6, tirey: 7.4, squash: 0.05 }],      // seen!
    [3.8, '~vif', { tirex: 0, tirey: 0, squash: -0.1, y: -1.8, pousse: { tirey: -60, curl: 5 } }],
    [3.93, '~normal', { y: 1.4, squash: 0.07, jolt: [0, 10], nod: 0, tip: 0 }, 'bouche:ronde', both({ de: [0.4, 3.4, 1], doigts: 'ecartee' })], [4.2, { y: 0, squash: 0 }],
    [4.75, '~normal', { lookY: -1, lookX: -0.4 }, 'yeux:mefiants', 'bouche:coin', 'mains:repos'], [4.9, { tip: -0.08, lean: -0.04 }], [5.45, { tip: 0, lean: 0, lookX: 0, lookY: 0 }],
    [5.95, null]] },
  /** The snake of the old phones turns around him. He watches it grow, and bite its own tail. He saw nothing. */
  serpent: { nom: 'Serpent', groupe: 'attente', monde: 'ecran', souvent: 1, souple: 1, temps: [
    [0, '~vif', 'face', { squash: 0.08 }, 'yeux:normaux', 'bouche:coin'], [0.14, '~normal', { size: 0.62, y: -2.4, squash: 0, flow: -5 }, 'fx:serpent', { lookX: -1 }],
    [0.9, { lean: -0.05 }], [1.2, { lookY: 1.4, lookX: 0 }], [1.32, { lean: 0, bow: 0.08 }], [1.7, { pousse: { squash: -2.6, y: 9 } }], [2.4, { lookX: 1.4, lookY: 0 }], [2.52, { lean: 0.08, bow: 0 }], [2.8, { pousse: { squash: -2.6, y: 9 } }],      // at each cube that it eats, he gives a little start
    [3.6, { lookX: 0, lookY: -1.4 }, 'bouche:sourire'], [3.72, { lean: 0, squash: 0.06 }], [3.95, { pousse: { squash: -2.6, y: 9 } }], [4.9, { lookX: -1.4, lookY: 0 }], [5.02, { lean: -0.08, squash: 0 }], [5.2, { pousse: { squash: -2.6, y: 9 } }], [6.2, { lookX: -0.5, lookY: 1.4 }], [6.32, { lean: -0.02, bow: 0.1 }],
    [7.12, '~vif', { squash: -0.06 }], [7.28, 'yeux:grands', 'bouche:ronde', { lookY: 1, squash: 0.1, y: -1, bow: 0 }], [7.5, '~normal', { squash: 0, y: -2.4 }],      // ouch
    [8.3, { lookX: 1.2, lookY: -0.8, tip: 0.1, lean: 0.05 }, 'yeux:doux', 'bouche:siffle', 'fx:notes:2'], [8.7, { tip: [0.06, 0.05, 1.6] }],
    [9.4, { squash: -0.1, tip: 0 }], [9.56, { size: 1, y: 0, squash: 0.05, flow: 1, lookX: 0, lookY: 0, lean: 0 }], [9.78, { squash: 0 }], [10.4, null]] },
  /** A shooting star: he catches it. It shines in his fist. He looks at it, and gives it back to the sky. The page is told when, and where (onmoment: "attrape", "relance"). */
  etoile: { nom: 'Étoile', groupe: 'attente', souple: 1, temps: [
    [0, '~vif', 'face', 'fx:filante:1.5:4.4', { lookX: -1, lookY: -1.2 }, 'yeux:normaux', 'bouche:sourire'], [0.14, { nod: -0.1, lean: -0.06 }],
    [0.6, { lookX: 0.4 }], [0.72, { squash: -0.08, lean: 0.03, d: { la: [14.6, -5, 5], vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 1.2 } }], [1.12, { squash: -0.15, y: -1.2, d: { la: [13.4, -6.6, 5] } }],      // he bends his knees, if he had any
    [1.3, '~sec', { y: 2.4, squash: 0.14, lookX: 1, lean: 0.06 }, { d: { la: [13.6, 8.5, 5], doigts: 'ecartee' } }],
    [1.5, '~vif', { signale: 'attrape:d' }, { d: { la: [16, 5, 5], doigts: 'poing', turn: -0.3 }, x: 1.4, lean: 0.13, y: 0.8, squash: 0 }],      // it was going fast: it takes his arm along, and him with it
    [1.74, '~normal', { x: 0, y: 0, lean: 0, squash: -0.06, lookY: -0.5, nod: 0, d: { la: [13.6, 6.4, 5], turn: 0 } }, 'yeux:grands', 'bouche:ronde'], [1.95, { squash: 0 }],
    [2.4, { d: { la: [12, 1.4, 6] }, lookY: 0.2 }], [2.55, { tip: 0.1, lean: 0.05, nod: 0.06 }, 'visage:doux'], [3.5, 'yeux:fermes'], [3.6, { nod: 0.13, squash: -0.03 }],      // he makes a wish
    [4.02, '~vif', { d: { la: [9.6, -5, 6], turn: 0.3 }, squash: -0.16, y: -1, tip: -0.06, lean: -0.1, yaw: -0.18, nod: 0 }, 'yeux:normaux'],      // he winds up...
    [4.34, '~sec', { d: { la: [15, 10.6, 5], doigts: 'ecartee', turn: -0.2 }, squash: 0.15, y: 2, lean: 0.1, yaw: 0.12, tip: 0, lookY: -1.4 }],
    [4.4, { signale: 'relance:d' }], [4.56, '~normal', { squash: -0.05, y: 0, lean: 0.03, d: { la: [16, 6.4, 5], turn: 0 } }, 'yeux:heureux'], [4.76, { squash: 0, yaw: 0 }], [5.1, { nod: -0.08, lean: 0, d: { la: [14, 9, 5], turn: [0, 0.35, 2] } }],
    [5.95, { nod: 0, lookX: 0, lookY: 0 }], [6.3, null]] },
});
Object.assign(P3, { trajet });
})(window.P3);
