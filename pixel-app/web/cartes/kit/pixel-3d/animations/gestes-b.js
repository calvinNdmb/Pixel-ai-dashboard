/* gestes-b: he dances on the bars of a stereo, his hands shake him like a money box, he sneezes a word, he tells the time. */
((P3, T) => {
'use strict';
const { both, bords, clamp, rnd, FACE, J, Y1, PITCH, YAW, GROUND } = P3, V3 = (x, y, z) => new T.Vector3(x, y, z);
const back = (t) => { const k = clamp(t, 0, 1) - 1; return 1 + 2.7 * k * k * k + 1.7 * k * k; };      // a little too far, then in place
const vide = (P) => P.cubes.trail.forEach((c, i) => { c.age = -0.3 - (i % 4) * 0.95; c.free = false; });      // nothing hangs under him any more: new cubes come when "flow" is back
const FACING = [PITCH, YAW * 0.6, 0], BAR = 2.3, FEET = [-10.6, -4.6, 1.4, 7.4];      // the bars of the stereo: how their cubes are turned, how big they are, and where the bars stand

P3.effets({
  /** His cubes fall and pile up in four bars, like the lights of a stereo. The first call says how high the bars are and how long they stay, the next ones only
      how high ("5421"). side: 1 or -1: the cube on top of a bar that gets lower is shot away to that side. */
  barres: (P, heights, seconds = 0, side = 0) => {
    const to = [...String(heights)].map(Number), was = P.barres, C = P.cubes, high = (k) => { const b = P.barres; return b.from[k] + (b.to[k] - b.from[k]) * back((P.time - b.at) / b.long); };
    P.barres = { from: +seconds ? to : to.map((_, k) => high(k)), to, at: P.time, long: +side ? 0.01 : 0.17 };
    if (+side) to.forEach((n, k) => { if (n < was.to[k]) C.spawn(V3(FEET[k], GROUND + (was.to[k] - 0.5) * BAR, 1), V3(+side * 34, 15, 5), { size: BAR, sign: '♪', colour: 'menthe', life: 1.3 }); });
    if (!+seconds) return; const at = C.mesh.instanceMatrix.array;
    for (let i = 0; i < 20; i++) {
      const k = i % 4, j = i >> 2, o = (k * 4 + j % 4) * 16, x0 = at[o + 12], y0 = at[o + 13];      // bar k is made of the cubes of column k
      C.spawn(null, null, { life: +seconds - k * 0.05, size: BAR, sign: j ? '' : '♪', colour: j ? 'lime' : 'menthe', after: 'tombe', path: (age) => {
        const y = GROUND + Math.max(BAR / 2, (high(k) - j - 0.5) * BAR), q = clamp(age / 0.2, 0, 1); return [x0 + (FEET[k] - x0) * q, y0 + (y - y0) * q * q, -j * 0.05, BAR * (1 - j * 0.01), FACING]; } });
    }
    vide(P);      // those that hung under him are in the bars now
  },
  /** A cube too big for him is stuck in the middle of his hem: it comes out a little when he pushes, and goes back in. */
  coince: (P, seconds = 1, size = 4.4) => {
    vide(P); P.cubes.spawn(null, null, { life: +seconds, sign: ';', size: +size, path: (age) => { const p = P.onBody(J.lobes[1] + 0.3 * Math.sin(age * 31), -13.4 - 2.6 * back(age / 0.25) + P.s.squash.x * 7, 0.6); return [p.x, p.y, p.z, +size, P.group.quaternion]; } }); },
  /** The big cube comes out of his mouth, bounces twice, and stands on the floor, facing us. */
  recrache: (P, sign = ';', seconds = 2, size = 4.6) => {
    const { x, y } = P.onBody(FACE.axis, FACE.mouthY, 3), low = GROUND + size / 2, hop = (t, long, high) => (t > 0 && t < long ? 4 * high * (t / long) * (1 - t / long) : 0);
    P.cubes.spawn(null, null, { life: +seconds, sign, size: +size, path: (age) => { const fall = clamp(age / 0.1, 0, 1), turn = 1 - clamp(age / 0.75, 0, 1); return [x, y + (low - y) * fall * fall + hop(age - 0.1, 0.42, 7) + hop(age - 0.52, 0.23, 1.6), 5, +size, [PITCH, YAW * 0.6, -Math.PI * turn * turn + 0.12 * Math.sin(age * 22) * Math.exp(-age * 3)]]; } });
  },
  /** The word that he sneezed: its letters fly out of his mouth and stop above him in an arch. After "hold" seconds they fall on his head, one after the other, and
      bounce off; the last one takes its time, and stays on his head for a moment. */
  arche: (P, text = 'ATCHOUM!', hold = 1) => [...String(text)].forEach((sign, i, all) => {
    const from = P.onBody(FACE.axis, FACE.mouthY - 2, 3).clone(), n = all.length - 1, k = i - n / 2, last = i === n, size = 4, x = 1 + k * 4.25, y = 18.9 - 0.3 * k * k;      // from his mouth to its place in the arch
    const dx = last ? 0.5 : clamp(k * 1.7, -5.5, 5.5), s = dx < 0 ? -1 : 1, late = i * 0.035, drop = +hold - late + i * 0.09 + (last ? 0.3 : 0), long = 0.2;      // where it falls on his head, to which side it bounces, when
    P.cubes.spawn(null, null, { life: drop + long + (last ? 0.8 : 0.07), late, sign, size, path: (age) => {
      const go = back(age / 0.34), out = 1 - clamp(age / 0.34, 0, 1), f = clamp((age - drop) / long, 0, 1), c = P.onBody(J.axis + dx, Y1 - (dx < 0 ? -0.7 : 0.25) * dx, 0), top = c.y + size / 2 - 0.3;
      const x1 = Math.max(-14.6, from.x + (x - from.x) * go - 3 * out * (1 - out)), y1 = from.y + (y - from.y) * go + 0.25 * Math.sin(age * 24 + i) * Math.exp(-age * 2.4);
      return [x1 + (c.x - x1) * f, y1 + (top - y1) * f * f, 7, size * Math.min(1, 0.3 + age * 6), [PITCH, YAW * 0.35, -k * 0.085 * (1 - f) + out * 7]]; },
    after: (b) => { b.v.set(s * (last ? 14 : rnd(15, 24)), last ? 46 : rnd(8, 13), 5); b.max = 1.1; if (!last) { P.s.squash.v -= 3; P.s.curl.v += 1.5 * s; } } });
  }),
  /** The time, on four big cubes that come from behind his head and roll like the wheels of an old counter. seconds: how long they stay; go: when they start to roll;
      stops: when each of them stops (the last one hesitates first). */
  compteur: (P, seconds = 4.4, go = 0.5, ...stops) => {
    const d = new Date(), time = [d.getHours(), d.getMinutes()].map((n) => String(n).padStart(2, '0')).join(''), [px, py] = [PITCH * 0.5, YAW * 0.3];
    const place = (x, y, age, i) => {
      const up = back((age - i * 0.03) / 0.26), down = clamp((age - seconds + 0.4) / 0.22, 0, 1), k = up * (1 - down * down), hop = Math.sin(Math.PI * clamp((age - seconds + 0.55) / 0.22, 0, 1));
      return [0.6 + x * (0.4 + 0.6 * k), 11 + (y - 11) * k + 0.6 * hop, k < 0.7 ? -5 : 3, clamp(1.3 * k, 0, 1)]; };
    const turned = (age, stop, all, slow) => {      // how many quarters of a turn a wheel has made, of all those that it makes
      const left = stop - age; if (age < go) return 0; if (left > slow) return (all - 5 * slow) * (age - go) / (stop - go - slow);
      return left > 0 ? all - 0.5 - 2 * Math.pow(clamp((left - 0.22) / 0.28, 0, 1), 2) + 0.12 * Math.sin(age * 40) : all + 0.4 * Math.sin(-left * 30) * Math.exp(left * 11); };
    [-9.2, -4, 4, 9.2].forEach((x, i) => {
      const stop = +stops[i], all = Math.round((stop - go) / 0.06), at = (age) => turned(age, stop, all, i === 3 ? 0.5 : 0);
      P.cubes.spawn(null, null, { life: +seconds, sign: (age) => (age < go ? '?' : String((+time[i] + 200 - all + Math.round(at(age))) % 10)), path: (age) => {
        const [cx, cy, cz, k] = place(x, 19.8, age, i), q = at(age); return [cx, cy, cz, 4.6 * k * (1 + (age > stop ? 0.16 * Math.exp((stop - age) * 12) : 0)), [px + (q - Math.round(q)) * Math.PI / 2, py, 0]]; } });
    });
    for (const s of [1, -1]) P.cubes.spawn(null, null, { life: +seconds, sign: '', path: (age) => {
      const [cx, cy, cz, k] = place(0, 19.8 + s * 1.45, age, 2), tock = age > stops[3] && (age - stops[3]) % 1 > 0.5; return [cx, cy, cz, 1.3 * k * back((age - stops[2] + 0.12) / 0.2) * (tock ? 0.7 : 1), [px, py, 0]]; } });
  },
  /** He snaps his fingers: a note pops out of that hand. */
  claque: (P, key = 'd', colour = 'or') => { const h = P.hands[key === 'd' ? 1 : 0]; P.cubes.spawn(P.inHand(h, 0, 5, 0).clone(), V3(h.side * 3, 16, 3), { size: 2, sign: '♪', colour, life: 0.6, g: 30, facing: true, still: true, keep: 0.4 }); },
});

const G = (s) => (s < 0 ? 'g' : 'd'), HAUTE = { vers: 'haut', palm: 'avant', doigts: 'index', size: 1.2 }, BASSE = { ...HAUTE, vers: 'bas' }, OUVERTE = { palm: 'avant', doigts: 'ouverte', size: 1.2 };
/** One beat of the dance. s = -1: the bar on the left pushes his lobe up, his head goes to the left and that hand to the sky; s = 1: the other way. */
const temps = (t, s) => [t, '~sec', 'droit', `fx:barres:${s < 0 ? 5421 : 1245}`, { x: -2.6 * s, y: 0, roll: 0.12 * s, lean: 0.62 * s, tip: 0.32 * s, sway: -0.3 * s, lobeg: s < 0 ? -2.4 : 1, lobed: s < 0 ? 1 : -2.4, jolt: [0, 20] },
  { [G(s)]: { ...HAUTE, la: [14 * s, 9, 4] }, [G(-s)]: { ...BASSE, la: [-14.4 * s, -10.5, 4] } }];
P3.animations({
  /** He dances on the bars of a stereo; at the end he is so cool that it takes him a while to see his foot knock one down. */
  danse: { nom: 'Danse', groupe: 'gestes', temps: [
    [0, '~vif', 'face', { flow: 0, y: -1.5, squash: -0.2, nod: 0.2, flare: 0.2 }, 'fx:barres:2332:5.6', 'visage:fier', { mains: { at: [12.5, -8, 2], doigts: 'poing' } }],
    temps(0.35, -1), [0.45, 'fx:claque:g'], temps(0.9, 1), [1.0, 'fx:claque:d:rose'],
    [1.45, 'droit', 'fx:barres:5222', { x: 0, lean: -0.25, tip: -0.25, lobeg: -3, lobed: 0 }, { g: { ...OUVERTE, la: [-12.8, 8, 4], vers: [0.6, 1, 0] }, d: { ...OUVERTE, la: [14, -5, 4], vers: [1, -0.4, 0] } }],      // the wave, without arms: down one hand, under him from bar to bar, up the other
    [1.62, 'fx:barres:2522', { y: 1.5, lean: -0.1, lobeg: 0, lobec: -3 }, { g: { la: [-11.8, -5, 4], vers: [1, -0.4, 0] } }],
    [1.79, 'fx:barres:2252', { y: 3, lean: 0.1 }],
    [1.96, 'fx:barres:2225', { y: 0, lean: 0.25, tip: 0.25, lobec: 0, lobed: -3 }, { d: { la: [14.4, 8, 4], vers: [0.6, 1, 0] } }],
    temps(2.4, -1), [2.5, 'fx:claque:g'], temps(2.95, 1), [3.05, 'fx:claque:d:rose'],      // and once more
    [3.45, 'droit', 'fx:barres:1111', { x: 0, y: -3, squash: -0.28, nod: 0.2, lobeg: 0, lobed: 0 }, bords(15.4, -8, { vers: 'haut', palm: 'avant', doigts: 'poing' })],
    [3.68, '~sec', 'droit', 'fx:barres:2345', { x: 1, y: 2.4, roll: -0.12, lean: 0.45, tip: -0.1, sway: 0.1, flare: 0.3, curl: 0.4, lobeg: -2, lobed: 0.5, raide: 1 }, 'yeux:mefiants', 'bouche:grin', { bouche: { w: 3, smile: 1.1, x: 0.6 } },
      { d: { la: [15.3, 12.4, 4], vers: [0.5, 1, 0], palm: 'avant', doigts: 'index', size: 1.6 }, g: { la: [-14, -1.2, 3], vers: 'dedans', palm: 'arriere', doigts: 'poing', size: 1.2 } }],      // disco!
    ...[0.5, 3, 5.4, 7].flatMap((l, k) => [[4.08 + k * 0.25, { lobed: l - 4 }], [4.19 + k * 0.25, { lobed: l }], [4.24 + k * 0.25, ...(k < 3 ? [`fx:barres:234${4 - k}:0:1`] : [])]]),      // he taps his foot: each tap costs him a cube, so his leg has to get longer
    [5.05, 'yeux:grands', 'bouche:ronde', { nod: 0.3, lookX: 0.8, lookY: 1.4, bouche: { x: 0.8, y: -1.4 } }],      // hm? what a leg!
    [5.68, 'droit', { x: 0, y: 0, yaw: 0, lobeg: 0, lobed: 0, lookX: 0, lookY: 0, raide: 0, flow: 1 }, 'visage:joie'],
    [5.8, 'mains:repos'],
    [6.35, null]] },
  /** A cube is stuck in him: his own hands turn him upside down and shake him like a money box, until it comes out. */
  secoue: { nom: 'Secoue', groupe: 'gestes', temps: [
    [0, 'face', { flow: -4, lookY: 1.4 }, 'fx:chute', 'fx:coince:2'],
    [0.3, '~vif', { squash: -0.2, belly: 0.3, lookY: 0 }, 'visage:effort', bords(15, -0.6, { round: 0 })], [0.5, { squash: 0.12, belly: 0 }], [0.74, { squash: -0.22, belly: 0.3 }], [0.94, { squash: 0, belly: 0 }],      // he pushes, twice: no
    [1.12, 'yeux:grands', 'bouche:ronde', { yaw: 0.1, lookX: -2 }, bords(14.6, 3, { vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 1.3 }), both({ curl: [0, 1, 2, 3].map((k) => [0.5, 0.5, 3, k]) })],
    [1.46, { yaw: 0.77, lookX: 2 }],      // hey, what are my hands doing?
    [1.82, '~sec', { roule: 1, roll: -Math.PI, yaw: 0.436, y: 1.4, waist: 0.55, lookX: 0 }, bords(12.8, 8.4, { vers: 'dedans', palm: 'arriere', doigts: 'ouverte', size: 1.3 })],
    [1.95, { flare: 0.6, head: 0.25, curl: 1, bosse: 1.6, bossex: 0, bossey: -11 }],      // he hangs there and lets them do it; the bump goes from his hem to his mouth
    ...[0, 1, 2, 3].flatMap((k) => [[2.1 + k * 0.22, '~vif', { y: 4.6, squash: 0.1 }, bords(12.8, 11.6, {})], [2.21 + k * 0.22, { y: -1, squash: -0.18, bossey: -10 + k * 3 }, bords(12.8, 5.8, {}), ...(k < 3 ? ['fx:crache:3:0.4'] : [])]]),
    [2.98, { y: 1.4, squash: 0, bosse: 0, cheeks: 0.35, flare: 0.3 }, bords(12.8, 8.4, {}), 'yeux:grands', 'bouche:serree'],      // it is in his mouth now
    [3.58, '~clac', { y: 3.4, squash: -0.18, cheeks: 0, belly: -0.4, shake: 0.2 }, 'yeux:serres', 'bouche:gouffre', { bouche: { down: 7 } }], [3.61, 'fx:recrache:;:2.2'], [3.7, { shake: 0 }],
    [4.2, '~sec', 'droit', { roll: 0.36, y: 0 }, bords(14.6, 2, { vers: 'haut', palm: 'avant', doigts: 'ouverte' }), 'visage:fier'],      // back on his feet, still a little dizzy
    [4.42, '~vif', { roll: -0.14, lean: 0.1, sway: -0.1 }, bords(15.2, 9)],
    [4.62, { roll: 0, lean: 0, sway: 0, y: -2.5, squash: -0.1 }, { g: { la: [-9, 16, 5] }, d: { la: [11.8, 16, 5] }, mains: { vers: 'dedans', palm: 'avant', doigts: 'poing', size: 1.6 } }],
    [4.82, '~sec', { g: { la: [-2.4, 16, 5] }, d: { la: [5.2, 16, 5] } }], [4.88, 'fx:etincelles:12:1.2:18.6:lime', { squash: -0.16 }],      // well done, partner!
    [5.24, '~vif', { squash: -0.2, flow: 3 }, ...[-9, -1.7, 7].map((x) => `fx:jet:0.45:${x}:-14:${x / 2}:-30:lime:24:code`)],      // and all that was waiting behind it comes out
    [5.34, bords(13.8, 11, { size: 1.2 })], [5.44, { squash: 0.04, y: 0 }], [5.52, 'mains:repos'], [5.68, { flow: 1 }],
    [5.95, null]] },
  /** Three breaths make a ball of him, a finger stops the sneeze just in time... almost. What comes out is the word itself, and it falls on his head. */
  atchoum: { nom: 'Atchoum', groupe: 'gestes', temps: [
    [0, '~vif', { yaw: -0.42, jelly: 0.15, nod: 0.1 }],      // it tickles
    [0.35, '~sec', { jelly: 0, flow: 0, chest: 0.5, bow: -0.16, nod: -0.12, squash: 0.05 }, 'yeux:mefiants', 'bouche:ronde', { yeux: { dy: 0.5 }, bouche: { w: 1.6, y: 0.6 } }, bords(14, 0, { vers: 'haut', palm: 'avant', doigts: 'molle' })], [0.52, { chest: 0.4, bow: -0.1 }],
    [0.72, { flow: -6, yaw: -0.34, chest: 0.75, round: 0.2, bow: -0.3, nod: -0.2, squash: 0.09, x: 1.5 }, 'fx:aspire:bouche:0.35:6', bords(14, 2, { doigts: 'ouverte' })], [0.9, { chest: 0.62, bow: -0.22 }],
    [1.1, { chest: 1.05, belly: 0.6, round: 0.3, bow: -0.36, nod: -0.34, squash: 0.13, x: 3.2, flare: -0.3 }, 'fx:aspire:bouche:0.3:8', bords(14.6, 4, { doigts: 'ecartee' }), { d: { out: 16.6 } }],
    [1.5, '~clac', { raide: 1, yaw: -0.08, chest: 0.82, bow: -0.1, nod: 0, g: { la: [-8.4, 5.1, 12], vers: 'dedans', palm: 'bas', doigts: 'index', size: 1.5 } }, 'yeux:heureux', 'bouche:sourire', { yeux: { dy: 2.9 }, bouche: { w: 3, y: -1.2 } }],      // stop! Just in time. Phew...
    [2.3, '~clac', { raide: 0, yaw: -0.45, chest: -0.6, belly: -0.3, round: 0, waist: 0.3, bow: 0.5, nod: 0.2, squash: -0.14, x: 6, swish: -0.6, flare: 0.3, shake: 0.25 }, 'yeux:serres', 'bouche:gouffre', { bouche: { down: 7 } },
      { g: { la: [-11.5, -16, 4], vers: 'dehors', palm: 'avant', doigts: 'ecartee', size: 1.2 }, d: { la: [14.2, 7, 3], vers: 'dehors', palm: 'avant', doigts: 'ecartee' } }],
    [2.34, 'fx:crache:20:2.8', 'fx:crache:16:1.5', 'fx:arche:ATCHOUM!:1.1'], [2.45, { shake: 0 }],
    [2.96, '~vif', 'droit', { yaw: 0.3, chest: -0.3, squash: -0.24, bow: 0.2, nod: 0.3, x: 1, y: -1, curl: -0.8 }, 'yeux:fermes', 'bouche:bisou', bords(14.5, -10, { vers: 'bas', palm: 'arriere', doigts: 'molle', size: 1.2 })],      // empty
    ...[0, 1, 2, 3, 4, 5, 6].map((k) => [3.64 + k * 0.09, { squash: -0.28 - k * 0.035 }]),
    [4.6, 'yeux:grands', 'bouche:ronde', { yeux: { garde: 1 }, lookY: -1, curl: 0 }],      // hm? what is this on my head?
    [5.34, '~elastique', 'droit', { yaw: 0, x: 0, y: 0, lookY: 0, flow: 1 }, 'mains:repos', 'yeux:heureux', 'bouche:sourire'],
    [6.05, null]] },
  /** His curl is a lever: he pulls it, four wheels turn above him and stop on the time. Then he is the clock himself: tick, tock, dring! */
  heure: { nom: 'Heure', groupe: 'gestes', temps: [
    [0, '~vif', 'face', { y: -1.5, lookX: 1, lookY: -1.4 }, 'fx:compteur:4.45:0.7:1.4:1.65:1.9:2.45', { d: { la: [12.8, 11.4, 3], vers: 'dedans', palm: 'arriere', doigts: 'poing', size: 1.3 } }],
    [0.26, { tient: 'd' }], [0.36, 'visage:malin', { squash: 0.07, d: { la: [13.6, 13.6, 3] } }],      // up a little first...
    [0.64, '~sec', { squash: -0.14, lean: 0.26, x: -2, shake: 0.12, lookX: 0, lookY: 0, d: { la: [15.6, -1, 5], size: 1.4 } }], [0.78, { shake: 0 }],      // clonk!
    [1.1, '~vif', { tient: 0, squash: 0, lean: 0, x: 0, nod: -0.24, lookY: -2 }, 'yeux:grands', 'bouche:ronde', bords(14.6, 4, { vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 1.2 })],
    ...[1.4, 1.65, 1.9].flatMap((t) => [[t, { squash: -0.08 }], [t + 0.08, { squash: 0 }]]),
    [2.02, '~sec', { chest: 0.35, squash: 0.06, tip: 0.12, lookX: 1.4, raide: 1 }, 'mains:poing'],      // and the last one...?
    [2.45, 'droit', { squash: -0.12, raide: 0, lookX: 0, lookY: 0 }, 'yeux:normaux', 'bouche:sourire', { yeux: { dy: 0.6 }, bouche: { w: 2.4 } }, bords(13.2, 9, { vers: [0.3, 1, 0], palm: [-0.4, 0.5, 0.8], doigts: 'ouverte', size: 1.2 })],
    ...[-1, 1, -1].map((s, k) => [2.65 + k * 0.52, '~normal', { squash: 0, sway: 0.22 * s, tip: 0.14 * s, lookX: -1.8 * s, g: { turn: 0.4 * s }, d: { turn: -0.4 * s } }]),      // tick, tock
    [4.2, '~vif', { sway: 0, tip: 0, y: -4, squash: -0.22, curl: 1.3, meche: 0.6, lookX: 0 }, bords(10, 14.5, { vers: 'haut', palm: 'avant', doigts: 'poing', turn: 0, size: 1.7 })],
    [4.46, '~sec', { y: -2, squash: -0.06, x: [0, 0.35, 6], tirey: 2, tirex: [-2.5, 6, 5] }, 'visage:joie', 'fx:notes:4', both({ up: [14.5, 0.35, 6], turn: [0, 0.14, 6] })],      // dring! His fists are the two bells, his curl is the hammer
    [5.3, '~vif', { x: 0, y: 0, tirex: 0, tirey: 0, curl: 0, meche: 0, squash: -0.1 }, 'mains:repos'], [5.48, { squash: 0 }],
    [5.95, null]] },
});
})(window.P3, window.THREE);
