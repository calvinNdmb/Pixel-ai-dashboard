/* effets.js: what his cubes can do around him. "fx:vapeur" in an animation calls FX.vapeur; what follows the next colon goes to it as well
   ("fx:mot:BRAVO"). Everything is made of cubes: sweat, tears, steam, stars, words. */
((P3, T) => {
'use strict';
const { clamp, rnd, TAU, DEPTH, FACE, J, YAW, PITCH, Y1, GROUND } = P3;
const F = DEPTH / 2, V3 = (x, y, z) => new T.Vector3(x, y, z), MID = 1.16;                      // MID: the middle of the picture
const back = (t) => { const k = clamp(t, 0, 1) - 1; return 1 + 2.7 * k * k * k + 1.7 * k * k; };      // grows a little past its size, then settles
const FACING = [PITCH, YAW * 0.6, 0];                                                           // turned like him, but easier to read
const eye = (P, side, dy = 0) => P.onBody(FACE.axis + side * FACE.eyeDX, FACE.eyeY + dy, F + 1).clone();
const FX = {
  /** Cubes that burst out from under him. */
  eclats: (P, n = 10, power = 1) => P.cubes.pop(+n, +power),
  /** The same, in every colour. */
  confettis: (P, n = 40) => { for (let i = 0; i < +n; i++) { const a = rnd(0, TAU); P.cubes.spawn(P.onBody(J.axis + rnd(-6, 6), rnd(0, 12), 2).clone(), V3(Math.cos(a) * rnd(6, 26), rnd(18, 52), rnd(0, 12)), { size: rnd(0.5, 1), life: rnd(1.6, 2.6), g: 46, drag: 0.9, sign: '', colour: ['lime', 'eau', 'rose', 'or', 'feu', 'menthe'][i % 6], late: rnd(0, 0.15) }); } },
  /** Dust on the floor, on both sides. */
  poussiere: (P, n = 14) => { for (let i = 0; i < +n; i++) { const s = i % 2 ? 1 : -1; P.cubes.spawn(V3(P.group.position.x + s * rnd(3, 9), GROUND + rnd(0.4, 1.4), rnd(-3, 5)), V3(s * rnd(10, 30), rnd(2, 12), rnd(-3, 3)), { size: rnd(0.8, 1.9), life: rnd(0.4, 0.8), g: 6, drag: 4, grow: 0.8, sign: '', colour: 'vapeur' }); } },
  /** Drops thrown from the sides of his head. */
  sueur: (P, seconds = 0.9) => { for (const s of [-1, 1]) P.cubes.stream({ seconds: +seconds, rate: 9, from: () => P.onBody(J.axis + s * 8.5, 8.5, 1).clone(), speed: [s * 13, 13, 4], spread: 4, size: [0.55, 1], o: { sign: '', colour: 'eau', life: 0.9, g: 60 } }); },
  /** One big drop that slides down his temple. */
  goutte: (P, seconds = 1.6) => { const n = +seconds; P.cubes.spawn(null, null, { life: n, colour: 'eau', sign: '', path: (age, t) => { const p = P.onBody(J.axis + 6.2, 10.2 - 5.4 * Math.pow(t, 1.7), F + 0.7); return [p.x, p.y, p.z, 1.75 * back(age / 0.22), [PITCH, YAW, Math.PI / 4]]; } }); },
  /** Two fountains of tears. */
  larmes: (P, seconds = 1.8) => { for (const s of [-1, 1]) P.cubes.stream({ seconds: +seconds, rate: 22, from: () => eye(P, s, -0.6), speed: [s * 15, 17, 9], spread: 2.4, size: [0.6, 1.15], o: { sign: '', colour: 'eau', life: 1.25, g: 62 } }); },
  /** Steam that whistles out of both sides of his head. */
  vapeur: (P, seconds = 1) => { for (const s of [-1, 1]) P.cubes.stream({ seconds: +seconds, rate: 30, from: () => P.onBody(J.axis + s * 9.4, 7, 0).clone(), speed: [s * 30, 9, 2], spread: 3, size: [0.7, 1.2], o: { sign: '', colour: 'vapeur', life: 0.62, g: -20, drag: 3, grow: 1.7, floor: false, keep: 0.8 } }); },
  /** Steam from the top of his head. */
  cheminee: (P, seconds = 1) => P.cubes.stream({ seconds: +seconds, rate: 30, from: () => P.onBody(J.axis + 1, Y1, 0).clone(), speed: [0, 26, 0], spread: 4, size: [0.8, 1.4], o: { sign: '', colour: 'vapeur', life: 0.6, g: -10, drag: 3, grow: 1.9, floor: false, keep: 0.8 } }),
  /** Golden stars that turn around his head. */
  etoiles: (P, seconds = 2.2, n = 5) => { for (let i = 0; i < +n; i++) P.cubes.spawn(null, null, { life: +seconds, sign: '★', colour: 'or', after: 'tombe', id: 'etoiles', path: (age) => { const a = age * 4.6 + i / n * TAU, c = P.onBody(J.axis, 13.6, 0); return [c.x + Math.cos(a) * 9.6, c.y + 1.6 + Math.sin(a) * 1.5, c.z + Math.sin(a) * 9, 2.3 * back(age / 0.3), [PITCH, YAW * 0.4 + Math.sin(age * 3 + i) * 0.5, 0]]; } }); },
  /** Hearts that float up. */
  coeurs: (P, n = 7) => { for (let i = 0; i < +n; i++) { const x0 = rnd(-9, 9), sz = rnd(1.5, 2.9), w = rnd(1.5, 3); P.cubes.spawn(null, null, { life: rnd(1.5, 2.2), late: i * 0.13, sign: '♥', colour: 'rose', path: (age) => { const c = P.group.position; return [c.x + x0 * (1 + age * 0.3) + Math.sin(age * w + i) * 1.4, c.y + 4 + (i % 3) * 3 + age * 9, 6, sz * back(age / 0.3), [PITCH, YAW * 0.6, Math.sin(age * 3 + i) * 0.3]]; } }); } },
  /** The letters Z that rise when he sleeps. */
  zzz: (P, n = 3) => { for (let i = 0; i < +n; i++) P.cubes.spawn(null, null, { life: 2.4, late: i * 0.42, sign: 'Z', colour: 'nuit', path: (age) => { const c = P.onBody(J.axis + 5, 12.5, 2); return [c.x + 1.5 + age * 3 + Math.sin(age * 3) * 0.8, c.y + age * 4.2, c.z + 3, (1.3 + age * 0.75) * back(age / 0.35), [PITCH, YAW * 0.6, Math.sin(age * 2.2) * 0.22]]; } }); },
  notes: (P, n = 4) => { for (let i = 0; i < +n; i++) { const s = i % 2 ? 1 : -1; P.cubes.spawn(null, null, { life: 1.5, late: i * 0.22, sign: '♪', colour: ['lime', 'rose', 'or', 'eau'][i % 4], path: (age) => { const c = P.group.position; return [c.x + s * (10 + age * 3.5), c.y + 9 + age * 7 + Math.sin(age * 7 + i) * 1.1, 4, 2.3 * back(age / 0.25), [PITCH, YAW * 0.6, Math.sin(age * 7 + i) * 0.35]]; } }); } },
  /** A word written with cubes above him; they pop in one after the other, then fall. */
  mot: (P, text = 'BRAVO', seconds = 2.2, colour = 'lime', y = 20.2) => {
    const L = [...String(text)], n = L.length, s = Math.min(3.7, 33 / n / 1.12);
    L.forEach((ch, i) => { if (ch !== ' ') P.cubes.spawn(null, null, { life: +seconds, late: i * 0.07, sign: ch, colour, after: 'tombe', id: 'mot', path: (age) => [MID + (i - (n - 1) / 2) * s * 1.12, +y + Math.sin(age * 5 - i * 0.7) * 0.35, 7, s * back(age / 0.28), [PITCH, FACING[1] * 0.7, Math.sin(age * 5 - i * 0.7) * 0.05]] }); });
  },
  heure: (P, seconds = 3.4) => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); FX.mot(P, p(d.getHours()) + ':' + p(d.getMinutes()), seconds, 'lime'); },
  /** A golden cube with a star that comes and sticks to his chest. */
  medaille: (P, seconds = 2.4) => P.cubes.spawn(null, null, { life: +seconds, sign: '★', colour: 'or', after: 'tombe', path: (age) => { const c = P.onBody(J.axis - 4.4, -3.6, F), k = clamp(age / 0.4, 0, 1), e = 1 - Math.pow(1 - k, 3), q = P.group.quaternion; return [c.x, c.y + (1 - e) * 26, c.z + 0.9 + (1 - e) * 9, 3.4, k < 1 ? [0, (1 - e) * 9 + YAW, 0] : q]; } }),
  /** A sign that pops up above his head. */
  signe: (P, ch = '!', seconds = 1.2, colour = 'or', size = 4.6) => P.cubes.spawn(null, null, { life: +seconds, sign: ch, colour, after: 'tombe', path: (age) => { const c = P.onBody(J.axis, Y1, 0); return [c.x + 0.6, Math.min(c.y + 1 + size / 2 + 0.6, 21.6), c.z + 1, +size * back(age / 0.2), [PITCH, FACING[1] + Math.sin(age * 16) * 0.35 * Math.exp(-age * 4), 0]]; } }),
  /** A small cloud above him, and its rain. */
  pluie: (P, seconds = 2.4) => {
    const top = () => { const c = P.onBody(J.axis, Y1, 0); return [c.x, Math.max(18.6, Math.min(20.4, c.y + 4))]; };
    [[-5.4, 0, 3.4], [-2.4, 1.3, 4.2], [1.2, 1.7, 4.6], [4.6, 0.7, 3.9], [7, -0.3, 2.9], [-0.6, -0.8, 4], [3, -0.8, 3.6]].forEach(([x, y, s], i) => P.cubes.spawn(null, null, { life: +seconds, late: i * 0.03, sign: '', colour: 'fer', path: (age) => { const [cx, cy] = top(); return [cx + x + Math.sin(age * 1.6) * 0.8, cy + y, 3 + (i % 3), s * back(age / 0.3), FACING]; } }));
    P.cubes.stream({ seconds: +seconds - 0.35, rate: 24, from: () => { const [cx, cy] = top(); return V3(cx + rnd(-6.5, 7.5), cy - 1.8, rnd(1, 6)); }, speed: [0, -14, 0], spread: 1, size: [0.45, 0.85], o: { sign: '', colour: 'eau', life: 0.95, g: 90, late: 0.3 } });
  },
  /** A weight of one ton: it falls on him, stays on top of him, then leaves. */
  poids: (P, seconds = 2, size = 13) => P.cubes.spawn(null, null, { life: +seconds, sign: 'T', colour: 'fer', after: 'tombe', id: 'poids', path: (age) => { const c = P.onBody(J.axis, Y1, 0), fall = 46 - 0.5 * 900 * age * age; return [P.group.position.x + 0.8, Math.max(fall, c.y + size / 2), 0, +size, [PITCH, YAW, 0]]; } }),
  /** The cubes under him scatter like the legs of a runner (as long as "course" is 1), so this only throws dust behind him. */
  derape: (P, side = 1, seconds = 0.6) => P.cubes.stream({ seconds: +seconds, rate: 40, from: () => V3(P.group.position.x + rnd(-5, 5), GROUND + rnd(0.3, 1.5), rnd(-2, 4)), speed: [-side * 24, 7, 0], spread: 6, size: [0.7, 1.5], o: { sign: '', colour: 'vapeur', life: 0.55, g: 4, drag: 3, grow: 1.1 } }),
  /** He spits out cubes, from his mouth. */
  crache: (P, n = 10, power = 1) => { for (let i = 0; i < +n; i++) { const d = V3(rnd(-0.45, 0.45), rnd(-0.1, 0.5), 1).applyQuaternion(P.group.quaternion).multiplyScalar(rnd(22, 42) * power); P.cubes.spawn(P.onBody(FACE.axis + rnd(-1, 1), FACE.mouthY - 1, F + 1).clone(), d, { size: rnd(0.7, 1.5), late: i * 0.012 }); } },
  /** Every cube that hangs under him falls at once. */
  chute: (P) => P.cubes.release(),
  /** The loose cubes are breathed in: they rush to his mouth ("bouche") or to his hem ("ourlet"); n more come with them, from below. */
  aspire: (P, where = 'bouche', seconds = 0.4, n = 0) => {
    const goal = () => (where === 'bouche' ? P.onBody(FACE.axis, FACE.mouthY - 1, F + 1) : P.onBody(J.axis + rnd(-3, 3), -13, 0)).clone(), C = P.cubes, go = (from, size, late) => ({ life: +seconds, late, path: (age, t) => { const p = goal(), e = t * t, x = from.x + (p.x - from.x) * e, y = from.y + (p.y - from.y) * e; return [x + Math.sin(t * Math.PI) * Math.sign(from.x || 1) * 5, y, from.z + (p.z + 5 * Math.sin(t * Math.PI) - from.z) * Math.min(1, t * 2), size * (1 - 0.55 * e)]; } });
    for (const b of C.loose) if (b.on && b.age > 0 && !b.path) { const o = go(b.p.clone(), b.size, 0); b.path = o.path; b.age = 0; b.max = o.life; b.after = null; }
    for (let i = 0; i < +n; i++) { const s = i % 2 ? 1 : -1; C.spawn(null, null, go(V3(P.group.position.x + s * rnd(4, 15), GROUND + rnd(0, 5), rnd(0, 5)), rnd(1.2, 1.9), i * 0.03)); }
  },
  /** A cube falls from the top of the picture onto his head, squashes him a little, and bounces off to one side. */
  poc: (P, sign = '', colour = 'lime', size = 2.4, dx = 0, power = 1) => P.cubes.spawn(null, null, { life: 0.3, sign, colour, facing: true, path: (age, t) => { const c = P.onBody(J.axis + +dx, Y1 - Math.abs(dx) * 0.35, 0), top = P.frameBox.y1 + 4; return [c.x, top + (c.y + size / 2 - top) * t * t, c.z + 1, +size, FACING]; }, after: (b) => { const s = +dx < 0 ? -1 : 1; b.v.set(s * rnd(7, 12), 19, 6); b.size = +size; b.max = 1.3; P.s.squash.v -= 2.6 * power; P.s.curl.v += 5 * s; P.s.y.v -= 12 * power; } }),
  /** His outline stays in the air for a moment, made of cubes (when he leaves too fast for them). */
  contour: (P, seconds = 0.28, colour = 'lime') => { let run = 0; const O = P3.BODY; O.forEach(([x0, y0], i) => { const [x1, y1] = O[(i + 1) % O.length], l = Math.hypot(x1 - x0, y1 - y0); for (; run < l; run += 2.5) { const p = P.onBody(x0 + (x1 - x0) * run / l, y0 + (y1 - y0) * run / l, 0).clone(), z = rnd(1.4, 2); P.cubes.spawn(p, null, { life: +seconds + rnd(0, 0.08), colour, after: 'tombe', path: () => [p.x, p.y, p.z, z, FACING] }); } run -= l; }); },
  /** He bursts: cubes fly out to a ring around him, float there, and (back = 1) rush home at the end. */
  anneau: (P, n = 44, radius = 16.5, seconds = 1.2, back1 = 1) => { const c = P.group.position.clone(); for (let i = 0; i < +n; i++) { const a = i / n * TAU + rnd(-0.06, 0.06), r = +radius * rnd(0.88, 1.1), z = rnd(1.4, 2.6), w = rnd(-2, 2), h = rnd(-3, 5); P.cubes.spawn(null, null, { life: +seconds, sign: undefined, after: +back1 ? null : 'tombe', path: (age) => { const out = 1 - Math.pow(1 - clamp(age / 0.13, 0, 1), 3), home = +back1 ? clamp((age - +seconds + 0.16) / 0.14, 0, 1) : 0, k = (0.25 + 0.75 * out + age * 0.03) * (1 - home * home * 0.95); return [c.x + MID * 0.6 + Math.cos(a) * r * k, c.y + Math.sin(a) * r * 1.12 * k - age * 0.5, h, z * (1 - 0.5 * home), [w * age, w * age * 0.7 + a, 0.4 * w]]; } }); } },
  /** Small golden sparks from a point of him. */
  etincelles: (P, n = 6, x = 0, y = -15, colour = 'or') => { for (let i = 0; i < +n; i++) { const a = rnd(0, TAU); P.cubes.spawn(P.onBody(+x, +y, F + 0.5).clone(), V3(Math.cos(a) * rnd(10, 26), Math.sin(a) * rnd(8, 22) + 8, rnd(2, 9)), { size: rnd(0.45, 0.85), life: rnd(0.3, 0.6), sign: '', colour, g: 50 }); } },
  /** A jet of cubes from a point of him: where it leaves, which way, how long, in what colour. */
  jet: (P, seconds = 0.3, x = 0, y = 0, vx = 30, vy = 0, colour = 'vapeur', rate = 30, sign = '', big = 1) => P.cubes.stream({ seconds: +seconds, rate: +rate, from: () => P.onBody(+x, +y, 0.5).clone(), speed: [+vx, +vy, 2], spread: 3, size: [0.9 * big, 1.7 * big], o: { ...(sign === 'code' ? {} : { sign }), colour, life: 0.6, g: colour === 'vapeur' ? -14 : 40, drag: colour === 'vapeur' ? 3 : 0.4, grow: 0.9, floor: colour !== 'vapeur' } }),
  /** Letters that fly out of his mouth, one after the other, and grow ("HA", "Z", "♪"). */
  dit: (P, text = 'HA', every = 0.08, colour = 'lime', dir = 0) => { [...String(text)].forEach((ch, i) => { const a = (+dir || (i % 2 ? 0.9 : 2.2)) + rnd(-0.25, 0.25), s = rnd(1.7, 2.5), v = rnd(17, 24); P.cubes.spawn(null, null, { life: rnd(0.75, 1), late: i * +every, sign: ch, colour, path: (age) => { const p = P.onBody(FACE.axis, FACE.mouthY, F + 1); return [p.x + Math.cos(a) * v * age, p.y + Math.sin(a) * v * age, p.z + 4 + age * 6, s * (0.5 + age * 0.9) * back(age / 0.2), [PITCH, YAW * 0.6, Math.sin(age * 9 + i) * 0.3]]; } }); }); },
  /** Every edge of his border lets go of a cube. */
  bordures: (P, share = 0.4) => { for (const e of P.body.E) if (Math.random() < +share) P.cubes.spit(e, 1.2); else e.v += 5; P.body.stale = true; },
  /** The cubes that follow a path (a word, stars, a sign...) let go and fall. */
  lache: (P) => P.cubes.drop(),
};
/** Adds effects to the table. A name can only be taken once: the second one would replace the first without a word. */
const effets = (more) => { for (const n in more) { if (FX[n]) P3.twice = `L’effet « ${n} » existe déjà.`; else FX[n] = more[n]; } };
Object.assign(P3, { FX, effets, COMMUNS: Object.keys(FX) });          // COMMUNS: the effects of this file, those of the README
})(window.P3, window.THREE);
