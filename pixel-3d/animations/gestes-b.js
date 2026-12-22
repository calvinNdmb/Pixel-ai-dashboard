/* gestes-b: he dances on the bars of a stereo, his hands shake him like a money box, he sneezes a word, he tells the time. */
((P3, T) => {
'use strict';
const { both, bords, clamp, rnd, FACE, J, Y1, PITCH, YAW, GROUND } = P3, V3 = (x, y, z) => new T.Vector3(x, y, z);
const back = (t) => { const k = clamp(t, 0, 1) - 1; return 1 + 2.7 * k * k * k + 1.7 * k * k; };      // a little too far, then in place
const vide = (P) => P.cubes.trail.forEach((c, i) => { c.age = -0.3 - (i % 4) * 0.95; c.free = false; });      // nothing hangs under him any more: new cubes come when "flow" is back
const FACING = [PITCH, YAW * 0.6, 0], BAR = 2.3, FEET = [-10.6, -4.6, 1.4, 7.4];      // the bars of the stereo: how their cubes are turned, how big they are, and where the bars stand

Object.assign(P3.FX, {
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
    const dx = last ? 0.5 : clamp(k * 1.7, -5.5, 5.5), s = dx < 0 ? -1 : 1, late = i * 0.035, drop = +hold - late + i * 0.08 + (last ? 0.25 : 0), long = 0.2;      // where it falls on his head, to which side it bounces, when
    P.cubes.spawn(null, null, { life: drop + long + (last ? 0.6 : 0.07), late, sign, size, path: (age) => {
      const go = back(age / 0.34), out = 1 - clamp(age / 0.34, 0, 1), f = clamp((age - drop) / long, 0, 1), c = P.onBody(J.axis + dx, Y1 - (dx < 0 ? -0.7 : 0.25) * dx, 0), top = c.y + size / 2 - 0.3;
      const x1 = from.x + (x - from.x) * go - 8 * out * (1 - out), y1 = from.y + (y - from.y) * go + 0.25 * Math.sin(age * 24 + i) * Math.exp(-age * 2.4);
      return [x1 + (c.x - x1) * f, y1 + (top - y1) * f * f, 7, size * Math.min(1, 0.3 + age * 6), [PITCH, YAW * 0.35, -k * 0.085 * (1 - f) + out * 7]]; },
    after: (b) => { b.v.set(s * (last ? 14 : rnd(15, 24)), last ? 46 : rnd(8, 13), 5); b.max = 1.1; if (!last) { P.s.squash.v -= 3; P.s.curl.v += 1.5 * s; } } });
  }),
  /** The time, on four big cubes that come from behind his head and roll like the wheels of an old counter. seconds: how long they stay; go: when they start to roll;
      stops: when each of them stops (the last one hesitates first). */
  compteur: (P, seconds = 4.4, go = 0.5, ...stops) => {
    const d = new Date(), time = [d.getHours(), d.getMinutes()].map((n) => String(n).padStart(2, '0')).join(''), [px, py] = [PITCH * 0.5, YAW * 0.3];
    const place = (x, y, age, i) => {
      const up = back((age - i * 0.03) / 0.26), down = clamp((age - seconds + 0.4) / 0.22, 0, 1), k = up * (1 - down * down), hop = Math.sin(Math.PI * clamp((age - seconds + 0.55) / 0.22, 0, 1));
      return [0.6 + x * (0.4 + 0.6 * k), 11 + (y - 11) * k + 1.2 * hop, k < 0.7 ? -5 : 3, clamp(1.3 * k, 0, 1)]; };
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
const regard = (x) => ({ oeilg: { dx: -x }, oeild: { dx: x } });      // his eyes slide to the right of the picture (+) or to the left, further than lookX
/** One beat of the dance. s = -1: the bar on the left pushes his lobe up, his head goes to the left and that hand to the sky; s = 1: the other way. */
const temps = (t, s) => [t, '~sec', 'droit', `fx:barres:${s < 0 ? 5421 : 1245}`, { x: -2.6 * s, y: 0, roll: 0.12 * s, lean: 0.62 * s, tip: 0.32 * s, sway: -0.3 * s, lobeg: s < 0 ? -2.4 : 1, lobed: s < 0 ? 1 : -2.4, jolt: [0, 30] },
  { [G(s)]: { ...HAUTE, la: [14 * s, 9, 4] }, [G(-s)]: { ...BASSE, la: [-15 * s, -10.5, 4] } }];
/** Half a beat of the twist, lower each time: his hands go to one side, his hem to the other. */
const twist = (t, k) => { const s = k % 2 ? 1 : -1, poing = (h) => ({ [G(h)]: { la: [13.3 * h + 1.7 * s, -4 - k * 1.3, 4], vers: 'haut', palm: 'avant', doigts: 'poing' } });
  return [t, k ? '~sec' : 'droit', `fx:barres:${k % 2 ? 1111 : 3333}`, { yaw: 0.2 + 0.4 * s, twist: 0.6 * s, sway: -0.5 * s, y: -1 - k * 1.3, squash: -0.06 - k * 0.08, lobed: 0 }, 'yeux:serres', poing(-1), poing(1)]; };
Object.assign(P3.ANIMATIONS, {
  /** He dances on the bars of a stereo; at the end he is so cool that he does not see his foot knock one down. */
  danse: { nom: 'Danse', groupe: 'gestes', temps: [
    [0, '~vif', 'face', { flow: 0, y: -1.5, squash: -0.2, nod: 0.2, flare: 0.2 }, 'fx:barres:2332:4.95', 'visage:joie', { bouche: { w: 3.3 } }, { mains: { at: [12.5, -8, 2], doigts: 'poing' } }],
    temps(0.3, -1), [0.4, 'fx:claque:g'], temps(0.8, 1), [0.9, 'fx:claque:d:rose'],
    [1.3, 'droit', 'fx:barres:5222', { x: 0, lean: -0.25, tip: -0.25, lobeg: -3, lobed: 0, bossex: -7, bossey: -8 }, { g: { ...OUVERTE, la: [-12.8, 8, 4], vers: [0.6, 1, 0] }, d: { ...OUVERTE, la: [14, -5, 4], vers: [1, -0.4, 0] } }],      // the wave, without arms: down one hand, through him, up the other
    [1.44, 'fx:barres:2522', { y: 1.5, lean: -0.1, lobeg: 0, lobec: -3, bosse: 1.3 }, { g: { la: [-13, -5, 4], vers: [1, -0.4, 0] } }],
    [1.57, 'fx:barres:2252', { y: 3, lean: 0.1, bossex: 7 }],
    [1.7, 'fx:barres:2225', { y: 0, lean: 0.25, tip: 0.25, lobec: 0, lobed: -3, bosse: 0 }, { d: { la: [14.4, 8, 4], vers: [0.6, 1, 0] } }],
    ...[0, 1, 2, 3].map((k) => twist(2 + k * 0.25, k)),
    [3, { yaw: -0.7, squash: -0.38, y: -6.5 }],
    [3.15, '~clac', 'droit', 'fx:barres:2345', { yaw: 0.436, x: -2, y: 2.4, roll: -0.12, lean: 0.45, tip: -0.1, sway: 0.4, flare: 0.3, curl: 0.4, lobeg: 1, lobed: 0.5, zoom: 1.03, raide: 1 }, 'yeux:mefiants', 'bouche:grin', { bouche: { w: 3, smile: 1.1, x: 0.6 } },
      { d: { la: [15, 11, 4], vers: [0.5, 1, 0], palm: 'avant', doigts: 'index', size: 1.6 }, g: { la: [-14.2, -5, 3], vers: 'dedans', palm: 'arriere', doigts: 'poing', size: 1.2 } }],      // disco!
    ...[0.5, 3.4, 6.1, 8.8].flatMap((l, k) => [[3.56 + k * 0.25, '~sec', { lobed: l - 4.5 }], [3.66 + k * 0.25, { lobed: l }], [3.71 + k * 0.25, ...(k < 3 ? [`fx:barres:234${4 - k}:0:1`] : [])]]),      // he taps his foot: each tap costs him a cube, so his leg has to get longer
    [4.52, 'yeux:grands', { lookX: 0.8, lookY: 1 }], [4.76, 'yeux:mefiants', { lookX: 0, lookY: 0 }],      // hm? no, nothing
    [4.95, '~elastique', 'droit', { x: 0, y: 0, yaw: 0, lobeg: 0, lobed: 0, zoom: 1, raide: 0, flow: 1 }, 'visage:joie'],
    [5.05, 'mains:repos'],
    [5.4, null]] },
  /** A cube is stuck in him: his own hands turn him upside down and shake him like a money box, until it comes out. */
  secoue: { nom: 'Secoue', groupe: 'gestes', temps: [
    [0, 'face', { flow: -4, lookY: 1 }, 'fx:chute', 'fx:coince:1.3', 'yeux:grands', 'bouche:ronde'],
    [0.28, '~vif', { squash: -0.2, belly: 0.3, lookY: 0 }, 'visage:effort'], [0.42, { squash: 0.14, belly: 0 }], [0.56, { squash: -0.24, belly: 0.3 }], [0.7, { squash: 0.14, belly: 0 }],
    [0.84, { squash: 0 }, 'yeux:grands', 'bouche:ronde', regard(-2), bords(14.6, 3, { vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 1.3 }), both({ curl: [0, 1, 2, 3].map((k) => [0.5, 0.6, 4, k]) })],
    [1.02, regard(2)],      // hey, what are my hands doing?
    [1.2, '~sec', { roule: 1, roll: -Math.PI, y: 1.4, waist: 0.55 }, bords(12.8, 8.4, { vers: 'dedans', palm: 'arriere', doigts: 'ouverte', size: 1.3 })],
    [1.28, { flare: 0.6, head: 0.25, curl: 1, bosse: 1.6, bossex: 0, bossey: -11 }, 'yeux:normaux', { yeux: { w: 3.2, h: 4.4, pop: 7, by: 9 } }, 'bouche:cri'],
    ...[0, 1, 2, 3, 4, 5].flatMap((k) => [[1.4 + k * 0.15, { y: 5, squash: 0.12, yeux: { by: 10 } }, bords(12.8, 12, {})], [1.47 + k * 0.15, { y: -1.5, squash: -0.24, bossey: -10 + k * 1.8, yeux: { by: 6 } }, bords(12.8, 5.4, {}), ...(k < 5 ? ['fx:crache:3:0.4'] : [])]]),
    [2.3, { y: 1.4, squash: 0, bosse: 0, cheeks: 1.5, flare: 0.3, x: [0, 0.2, 14] }, bords(12.8, 8.4, {}), 'yeux:enormes', { yeux: { h: 5.4, dy: 3 } }, 'bouche:serree'],
    [2.75, '~clac', { x: 0, y: 4, squash: -0.2, cheeks: 0, belly: -0.4, shake: 0.4 }, 'yeux:serres', 'bouche:gouffre', { bouche: { down: 8 } }], [2.78, 'fx:recrache:;:2.2'], [2.85, { shake: 0 }],
    [3.1, '~sec', 'droit', { roll: 0.5, y: 0 }, bords(14.6, 2, { vers: 'haut', palm: 'avant', doigts: 'ouverte' }), 'bouche:tremble', { yeux: { w: 4.4, h: 4.4, dy: 0, sign: 'spirale' } }],
    [3.36, '~vif', { roll: -0.28, lean: 0.2, sway: -0.2 }],
    [3.58, { roll: 0, lean: 0, sway: 0, y: -2.5, squash: -0.1 }, { g: { la: [-9, 16, 5], vers: 'dedans', palm: 'avant', doigts: 'poing' }, d: { la: [11.8, 16, 5], vers: 'dedans', palm: 'avant', doigts: 'poing' } }],
    [3.76, '~sec', { g: { la: [-1.6, 16, 5] }, d: { la: [4.4, 16, 5] } }], [3.82, 'fx:etincelles:12:1.2:18.6:lime', 'yeux:heureux', 'bouche:rire', { squash: -0.18 }],      // well done, partner!
    [4.08, '~vif', 'g:repos', { squash: -0.06, d: { la: [6, 17, 4], vers: 'dedans', palm: [0, -1, -0.6], doigts: 'ouverte' } }], [4.22, { squash: -0.2, d: { la: [5, 10.4, 4] } }], [4.34, { squash: 0.02, d: { la: [5, 16, 4] } }],
    [4.46, { squash: -0.22, d: { la: [5, 10.4, 4] }, flow: 3 }, ...[-9, -1.7, 7].map((x) => `fx:jet:0.45:${x}:-14:${x / 2}:-30:lime:24:code`)],      // and all that was waiting behind it comes out
    [4.6, { squash: 0.04, y: 0 }, 'd:repos'], [4.85, { flow: 1 }],
    [5.1, null]] },
  /** Three breaths make a ball of him, a finger stops the sneeze just in time... almost. What comes out is the word itself, and it falls on his head. */
  atchoum: { nom: 'Atchoum', groupe: 'gestes', temps: [
    [0, '~vif', { yaw: -0.42, jelly: 0.3, nod: 0.1 }, 'yeux:normaux', { oeilg: { h: 1.2 } }, 'bouche:tremble'], [0.12, { oeilg: { h: 4.6 }, oeild: { h: 1.2 } }], [0.24, { oeilg: { h: 1.2 }, oeild: { h: 4.6 } }],      // it tickles
    [0.36, '~sec', { jelly: 0, flow: 0, chest: 0.5, bow: -0.16, nod: -0.12, squash: 0.05 }, 'yeux:mefiants', 'bouche:ronde', { yeux: { dy: 0.5 }, bouche: { w: 1.4, y: 0.4 } }, bords(14, 0, { vers: 'haut', palm: 'avant', doigts: 'molle' })], [0.52, { chest: 0.4, bow: -0.1 }],
    [0.7, { flow: -6, yaw: -0.5, chest: 0.95, bow: -0.3, nod: -0.2, squash: 0.09, x: 1.5 }, 'fx:aspire:bouche:0.35:6', { bouche: { w: 1.8, up: 2, y: 0.8 } }, bords(14, 2, { doigts: 'ouverte' })], [0.86, { chest: 0.82, bow: -0.22 }],
    [1.04, { yaw: -0.6, chest: 1.45, belly: 0.5, bow: -0.44, nod: -0.34, squash: 0.13, x: 3.2, flare: -0.3 }, 'fx:aspire:bouche:0.3:8', 'yeux:serres', { yeux: { dy: 1.2 }, bouche: { w: 2.4, up: 2.8, y: 1 } }, bords(14.6, 4, { doigts: 'ecartee' })],
    [1.34, '~clac', { raide: 1 }, 'bouche:serree', { bouche: { y: -1.4 }, g: { la: [-6.8, 5.2, 12], vers: 'dedans', palm: 'bas', doigts: 'index', size: 1.6 } }],      // stop!
    [1.5, '~sec', 'yeux:grands', { yeux: { dx: -1.2, dy: 1.6 } }], [1.74, 'yeux:doux', 'bouche:sourire', { yeux: { dy: 1.6 }, bouche: { y: -1.4 } }],      // he looks at the finger. Phew...
    [2, '~clac', { raide: 0, chest: -0.6, belly: -0.3, waist: 0.3, bow: 0.7, nod: 0.3, squash: -0.14, x: 6, swish: -0.6, flare: 0.3, shake: 0.5 }, 'yeux:serres', { yeux: { pop: 3 } }, 'bouche:gouffre', { bouche: { tongue: 4 } },
      { g: { la: [-14, -16, 4], vers: 'dehors', palm: 'avant', doigts: 'ecartee', size: 1.2 }, d: { la: [14.8, 11, 3], vers: 'dehors', palm: 'avant', doigts: 'ecartee' } }],
    [2.04, 'fx:crache:20:2.8', 'fx:crache:16:1.5', 'fx:arche:ATCHOUM!:1.35'], [2.15, { shake: 0 }],
    [2.42, '~vif', 'droit', { yaw: 0.3, chest: -0.3, squash: -0.24, bow: 0.2, nod: 0.3, x: 1, y: -1, curl: -0.8 }, 'yeux:fermes', 'bouche:bisou', bords(14.5, -13, { vers: 'bas', palm: 'dedans', doigts: 'molle', size: 1 })],      // empty
    ...[0, 1, 2, 3, 4, 5, 6].map((k) => [3.59 + k * 0.08, { squash: -0.28 - k * 0.035 }]),
    [4.42, 'yeux:grands', { yeux: { garde: 1 }, lookY: -1, curl: 0 }, 'bouche:ronde'],      // hm? what is this on my head?
    [5, '~elastique', 'droit', { yaw: 0, x: 0, y: 0, lookY: 0, flow: 1 }, 'mains:repos', 'yeux:heureux', 'bouche:sourire'],
    [5.4, null]] },
  /** His curl is a lever: he pulls it, four wheels turn above him and stop on the time. Then he is the clock himself: tick, tock. */
  heure: { nom: 'Heure', groupe: 'gestes', temps: [
    [0, '~vif', 'face', { y: -1.5, lookX: 0.6, lookY: -1 }, 'fx:compteur:4.6:0.5:1.1:1.3:1.52:2.05', 'bouche:sourire', { d: { la: [11.4, 12, 3], vers: 'dedans', palm: 'arriere', doigts: 'poing', size: 1.3 } }],
    [0.22, { tient: 'd' }], [0.3, 'yeux:malins', 'bouche:grin', { squash: 0.07, d: { la: [11.4, 14.8, 3] } }],      // up a little first...
    [0.46, '~sec', { squash: -0.16, lean: 0.3, x: -2, shake: 0.25, lookX: 0, lookY: 0 }, 'yeux:serres', 'bouche:langue', { d: { la: [15.6, -1, 5], size: 1.4 } }], [0.6, { shake: 0 }],      // clonk!
    [0.82, '~vif', { tient: 0, squash: 0, lean: 0, x: 0, lookY: -1 }, 'yeux:grands', 'bouche:ronde', { yeux: { dy: 1.2 } }, bords(14.6, 4, { vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 1.2 })],
    ...[1.1, 1.3, 1.52].flatMap((t) => [[t, { squash: -0.1 }], [t + 0.07, { squash: 0 }]]),
    [1.62, '~sec', { chest: 0.35, squash: 0.06, tip: 0.12, lookX: 0.8, raide: 1 }, 'yeux:enormes', 'bouche:serree', 'mains:poing'],      // and the last one...?
    [2.05, 'droit', { squash: -0.14, raide: 0, lookX: 0, lookY: 0 }, 'yeux:grands', 'bouche:rire', { yeux: { dy: 1.2 }, bouche: { w: 3.4 } }, bords(13.7, 9, { vers: [0.3, 1, 0], palm: [-0.4, 0.5, 0.8], doigts: 'ouverte', size: 1.2 })],
    ...[-1, 1, -1, 1].map((s, k) => [2.2 + k * 0.5, '~normal', { squash: 0, sway: 0.36 * s, g: { turn: 0.22 * s }, d: { turn: -0.22 * s } }, regard(-1.6 * s)]),      // tick, tock
    [4.2, '~sec', { sway: 0, x: [0, 0.6, 14], jolt: [0, 50] }, 'visage:joie', 'fx:notes:4', ...[['g', 0], ['d', 3]].map(([h, late]) => ({ [h]: { fixe: 1, out: [12.6, 1.5, 11, late], up: 11, front: 4, vers: 'dedans', palm: 'avant', doigts: 'poing', turn: 0 } }))],      // dring!
    [4.6, '~vif', { x: 0, y: 0, squash: -0.1 }, 'mains:repos'], [4.72, { squash: 0 }],
    [5, null]] },
});
})(window.P3, window.THREE);
