/* attente: what he does when nothing happens. Small things, slow, that stay near him: nothing comes where the hour is written, above him. */
((P3) => {
'use strict';
const { both, bords, clamp, mix, sm, J, FACE, Y1, PITCH, YAW, TAU } = P3, FACING = [PITCH, YAW * 0.6, 0];
const ease = (k) => k * k * (3 - 2 * k);
/** A path from place to place: [[time, x, y, z, size], ...], or a function in place of the four numbers. Between two of them it slows down at both ends. */
const trajet = (list) => (age) => { let i = 0; while (i < list.length - 1 && age >= list[i + 1][0]) i++; const at = (q) => (typeof q[1] === 'function' ? q[1](age) : q.slice(1)), a = at(list[i]), n = list[i + 1]; if (!n) return a; const b = at(n), k = ease(clamp((age - list[i][0]) / (n[0] - list[i][0]), 0, 1)); return a.map((v, j) => mix(v, b[j], k)); };
const gone = (b) => { b.on = false; b.size = 0; };
P3.effets({
  /** The cube that will not fall. It hangs under his hem, his hand (d) takes it down twice, it goes up again; then into his mouth. The times are those of "recalcitrant". */
  tetu: (P) => {
    const nid = () => { const p = P.onBody(J.axis + 1.5, -16.6, 1); return [p.x, p.y, 3, 3.3]; }, main = () => { const p = P.inHand(P.hands[1], -0.6, 3.6, 0.6); return [p.x, p.y, 5, 3.3]; }, bouche = () => { const p = P.onBody(FACE.axis, FACE.mouthY - 1.2, 1); return [p.x, p.y, 2, 2.2]; };
    const go = trajet([[0, nid], [1.75, nid], [1.8, main], [2.45, main], [3.1, nid], [3.65, nid], [3.7, main], [4.35, main], [5.2, () => [P.group.position.x + 9.5, P.group.position.y + 2, 5, 2.9]], [5.75, () => [P.group.position.x + 9.5, P.group.position.y + 2 + Math.sin(P.time * 5) * 0.3, 5, 2.9]], [6, bouche]]);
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
  recalcitrant: { nom: 'Cube têtu', groupe: 'attente', temps: [
    [0, '~normal', 'face', { y: 2.5 }, 'fx:tetu'], [0.3, { flow: -5 }],      // the others go back up: it is the only one left
    [0.6, 'yeux:normaux', 'bouche:coin', { lookY: 1.6, nod: 0.22, bow: 0.1 }],
    [1.25, { d: { la: [6.5, -13, 5], vers: 'bas', palm: 'arriere', doigts: 'molle' } }], [1.6, { d: { la: [3.6, -11, 5], doigts: 'pince' } }],
    [1.9, '~lourd', { d: { la: [9, -15.5, 5] } }], [2.45, '~normal', { d: { la: [11, -12, 5], doigts: 'ouverte' } }, 'bouche:sourire'],      // there. Fall, now
    [3.05, 'visage:mefiant', { d: { la: [10, -12, 5] } }],
    [3.45, { d: { la: [3.6, -11, 5], doigts: 'pince' } }], [3.8, '~lourd', { d: { la: [12, -17, 5] } }], [4.35, '~normal', { d: { la: [13.4, -10, 5], doigts: 'ouverte' } }],
    [4.9, { nod: 0, bow: 0, lookY: 0, lookX: 1.4 }, 'yeux:normaux', 'bouche:coin', 'd:repos'],      // it is up to his cheek now
    [5.65, '~vif', { lookX: 0, squash: 0.08 }, 'bouche:rire', { bouche: { down: 4.2 } }], [6.02, 'bouche:serree', 'yeux:heureux', { squash: -0.08, cheeks: 0.5 }],
    [6.4, '~normal', { cheeks: 0, squash: 0, bosse: 0.9, bossex: 0, coupe: { bossey: -3 } }], [6.6, { bossey: -11 }, 'visage:doux'],
    [7, { bosse: 0, flow: 1, y: 0 }], [7.6, null]] },
  /** His two thumbs fight. He watches one, then the other. The one that lost goes and sulks behind his back. */
  duel: { nom: 'Duel', groupe: 'attente', temps: [
    [0, '~vif', 'face', 'yeux:normaux', 'bouche:coin', { nod: 0.15, lookY: 0.8 }, bords(5.2, -8, { front: 6, vers: 'dedans', palm: 'arriere', doigts: 'pouce', size: 1.35 })],
    [0.6, { lookX: -0.8 }, { g: { up: [-8, 0.5, 2.2], turn: [0, 0.3, 2.2] }, d: { up: [-8, 0.5, 2.2, 3], turn: [0, 0.3, 2.2, 1.6] } }],
    [1.3, { lookX: 0.8 }], [2, 'yeux:grands', 'bouche:serree', { lookX: -0.8, tip: -0.08 }], [2.7, { lookX: 0.8, tip: 0.08 }],
    [3.3, '~lourd', { lookX: 0, tip: 0 }, { g: { la: [-4, -6.6, 6.4], turn: 0.5 }, d: { la: [4.6, -9.6, 6], turn: 0.6, len: [0.7, 1, 1, 1] } }],      // the right one bends...
    [4.1, '~vif', 'yeux:heureux', 'bouche:sourire', { g: { la: [-13.4, 0, 5], vers: 'dehors', palm: 'avant', turn: [0, 0.2, 2.2], size: 1.4 }, d: { la: [9, -10, 5], doigts: 'poing', size: 1, turn: 0 } }],      // and the left one has won
    [4.8, { lookX: 1.2, d: { la: [15.5, -9, 2] } }, 'yeux:normaux'], [5.2, 'bouche:bouh', { d: { la: [11, -8, -6] }, lean: 0.06 }],      // it goes behind him, without a word
    [6, 'visage:doux', 'g:repos', { lookX: 0, lean: 0 }], [6.7, null]] },
  /** His face slides down, slowly, askew. After a while he feels it, and flicks it back into place. */
  glisse: { nom: 'Glisse', groupe: 'attente', temps: [
    [0, '~normal', 'face', 'yeux:normaux', 'bouche:sourire', { raide: 0 }],
    [0.5, { oeilg: { dy: [0, -5, 0.105], dx: [0, -0.8, 0.105] }, oeild: { dy: [0, -8.2, 0.105], dx: [0, 1, 0.105] }, bouche: { y: [0, -5.6, 0.105], x: [0, 1.6, 0.105] }, cheek: 0 }],
    [2.6, 'bouche:ronde', { bouche: { y: -5, x: 1.6 } }, { oeilg: { dy: -5, dx: -0.8 }, oeild: { dy: -8.2, dx: 1 } }],      // hm?
    [3.2, { oeilg: { h: 1.6 }, oeild: { h: 1.6 } }], [3.35, { oeilg: { h: 4 }, oeild: { h: 4 } }, { d: { la: [8, -17, 6], vers: 'haut', palm: 'arriere', doigts: 'pince', size: 1.2 } }],
    [4, '~sec', { d: { la: [7.4, -11, 6], doigts: 'index' }, y: 1.4, squash: 0.08 }], [4.05, { oeilg: { dy: 1.6, dx: 0 }, oeild: { dy: 1.6, dx: 0 }, bouche: { y: 1, x: 0 } }],      // tock
    [4.3, '~normal', { oeilg: { dy: 0 }, oeild: { dy: 0 }, bouche: { y: 0 }, y: 0, squash: 0, cheek: 1 }], [4.6, 'visage:doux', 'd:repos'],
    [5.4, null]] },
  /** His curl grows, and looks around while he thinks of something else. He looks up: it snaps back, as if nothing had happened, and he jumps. */
  periscope: { nom: 'Périscope', groupe: 'attente', temps: [
    [0, '~lourd', 'face', { lookX: -0.7 }, 'yeux:normaux', 'bouche:siffle'],
    [0.4, { tirex: -3, tirey: 5.5, y: -1.5 }], [0.6, 'fx:lunette:3.2'],
    [1.2, { tirex: -9.5 }], [2, { tirex: 3, lookX: 0.7 }],
    [2.8, 'bouche:coin', { lookX: 0.3, lookY: -1.5, nod: -0.15 }, 'yeux:grands'],      // hm?
    [3.5, { tirex: -1, tirey: 6 }], [3.8, '~vif', { tirex: 0, tirey: 0, pousse: { tirey: -60, curl: 5 } }],
    [3.9, '~elastique', { y: 2, squash: 0.12, jolt: [0, 25], nod: 0 }, 'bouche:ronde', both({ de: [1.8, 4, 1], doigts: 'ecartee' })], [4.15, { y: 0, squash: 0 }],
    [4.7, '~normal', { lookY: -1 }, 'yeux:mefiants', 'bouche:coin', 'mains:repos'],
    [5.7, null]] },
  /** The snake of the old phones turns around him. He watches it grow, and bite its own tail. He saw nothing. */
  serpent: { nom: 'Serpent', groupe: 'attente', monde: 'ecran', souvent: 1, temps: [
    [0, '~normal', 'face', { size: 0.62, y: -2.4, flow: -5 }, 'fx:serpent', 'yeux:normaux', 'bouche:coin', { lookX: -1 }],
    [1.2, { lookY: 1.4, lookX: 0 }], [2.4, { lookX: 1.4, lookY: 0 }], [3.6, { lookX: 0, lookY: -1.4 }, 'bouche:sourire'], [4.9, { lookX: -1.4, lookY: 0 }], [6.2, { lookX: -0.5, lookY: 1.4 }],
    [7.25, 'yeux:grands', 'bouche:ronde', { lookY: 1 }],      // ouch
    [8.3, { lookX: 1.2, lookY: -0.8, tip: 0.1 }, 'yeux:doux', 'bouche:siffle', 'fx:notes:2'],
    [9.5, { size: 1, y: 0, flow: 1, lookX: 0, lookY: 0, tip: 0 }], [10.1, null]] },
  /** A shooting star: he catches it. It shines in his fist. He looks at it, and gives it back to the sky. The page is told when, and where (onmoment: "attrape", "relance"). */
  etoile: { nom: 'Étoile', groupe: 'attente', temps: [
    [0, '~vif', 'face', 'fx:filante:1.5:4.4', { lookX: -1, lookY: -1.2 }, 'yeux:normaux', 'bouche:sourire'],
    [0.7, { lookX: 0.4, squash: -0.1 }, { d: { la: [13, -4, 5], vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 1.2 } }],
    [1.3, '~sec', { y: 1.6, squash: 0.12, lookX: 1 }, { d: { la: [13.6, 8.5, 5], doigts: 'ecartee' } }],
    [1.5, { d: { doigts: 'poing' }, signale: 'attrape:d' }], [1.75, '~normal', { y: 0, squash: 0, lookY: -0.5 }, 'yeux:grands', 'bouche:ronde'],
    [2.4, { d: { la: [12.6, 2, 6] }, lookY: 0.2, tip: 0.1 }, 'visage:doux'], [3.6, 'yeux:fermes'],      // he makes a wish
    [4.1, '~vif', { d: { la: [10.5, -3, 6] }, squash: -0.1, tip: -0.06 }, 'yeux:normaux'], [4.36, '~sec', { d: { la: [14.4, 10, 5], doigts: 'ecartee' }, squash: 0.1, tip: 0, lookY: -1.4 }],
    [4.4, { signale: 'relance:d' }], [4.6, '~normal', { squash: 0 }, 'yeux:heureux'], [5.2, { d: { turn: [0, 0.35, 2] } }],
    [6.1, null]] },
});
Object.assign(P3, { trajet });
})(window.P3);
