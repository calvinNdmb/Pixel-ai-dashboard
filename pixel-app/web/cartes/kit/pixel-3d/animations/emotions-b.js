/* emotions-b: he is frightened, he cries, he yawns, he is ashamed. */
((P3) => {
'use strict';
const { both, clamp, mix, rnd, sm, GROUND, PITCH, YAW, DEPTH, FACE } = P3;
const back = (t) => { const k = clamp(t, 0, 1) - 1; return 1 + 2.7 * k * k * k + 1.7 * k * k; };      // grows a little past its size, then settles
const hop = (t, at, long, high) => { const u = (t - at) / long; return u > 0 && u < 1 ? 4 * high * u * (1 - u) : 0; };      // how high something is that hops at a given moment
const bout = (P, side = 1) => (side > 0 ? (P.flat() ? P.ecran.right : P.frameBox.x1) : P.flat() ? P.ecran.left : P.frameBox.x0);      // the right (or left: -1) edge of the page, in the room: a page can be wide
const bascule = (k, s) => { const a = k * Math.PI / 2, r = s / Math.SQRT2; return [s / 2 - r * Math.cos(Math.PI / 4 + a), r * Math.sin(Math.PI / 4 + a), k < 0.5 ? a : a - Math.PI / 2]; };      // a cube of size s tips over onto its next face (k: 0 to 1): how far its middle has gone, how high it is above the floor, how much it is turned
const court = (o) => ({ doigts: 'deux', vers: 'bas', size: 1.35, ...o });      // a hand that stands on two fingers, like on two legs

const tape = (t, low, up, ...face) => [[t, '~vif', { d: { up: 12 } }], [t + 0.1, { squash: low }], [t + 0.14, { d: { up: 20 } }], [t + 0.29, up, ...face]];      // a pat on his head: the hand comes down and presses, then it leaves, and he comes up after it, higher than before
const mince = (P) => { if (P.flat()) P.pose.wide = -0.85; };      // as thin as his cubes: the old screen has no side view, there he only gets narrow
const cogne = (t, x, y, look) => [[t, '~sec', { ...look, bossex: x, bossey: y, coupe: { bossex: x, bossey: y }, bosse: 1.7 }], [t + 0.2, '~vif', { bosse: 0 }]];      // something inside him knocks

P3.effets({
  /** A small cube with a "?" hops in along the floor, from the left. Much later (reveal) it topples over: it was a heart. */
  intrus: (P, reveal = 4.1, seconds = 5.2) => {
    const from = bout(P, -1) - 2, tops = [[0, 0.15, 2.4], [0.15, 0.15, 2], [0.3, 0.15, 1.5], [0.62, 0.15, 1], [reveal - 0.5, 0.18, 1.8], [+reveal + 0.55, 0.2, 2], [+reveal + 0.75, 0.2, 2]];
    P.cubes.spawn(null, null, { life: +seconds, sign: (t) => (t < +reveal + 0.07 ? '?' : '♥'), colour: (t) => (t < +reveal + 0.07 ? 'or' : 'rose'), path: (t) => {
      const k = clamp((t - reveal) / 0.14, 0, 1), s = 2.8 + (k < 1 ? 0 : back((t - reveal - 0.14) / 0.3)), [far, high, a] = bascule(k, 2.8);
      return [from + (-11.6 - from) * clamp(t / 0.45, 0, 1) - far, GROUND + high + s / 2 - 1.4 + tops.reduce((y, [at, long, top]) => y + hop(t, at, long, top), 0), 8, s, [PITCH, YAW * 0.5, a]];
    } });
  },
  /** His sum: "2+2=5", cube by cube, above him. At pile they dive in front of him with eight others and make a column, as thin as he is from the side; at fall it crumbles.
      The 5 comes down on his left, and its next face is a 4: it goes and shows itself there (in his hand). */
  somme: (P, pile = 1.9, fall = 3.5, end = 5) => {
    const N = 13, S = 2.6, MID = 1.2, up = 19.8;
    for (let i = 0; i < N; i++) {
      const w = i - N + 5, late = w < 0 ? +pile + i * 0.02 : 0.1 + w * 0.08, five = w === 4, x0 = w < 0 ? MID + (i % 2 ? 6 : -6) : MID + (w - 2) * 4.15, y0 = w < 0 ? -15 : up, s0 = w < 0 ? 1.2 : 3.7, tip = fall - late + 0.62;
      P.cubes.spawn(null, null, { late, life: (five ? +end : +fall + i * 0.008) - late, colour: 'lime', sign: five ? (age) => (age < tip + 0.07 ? '5' : '4') : '2+2='[w] || undefined, after: five ? null : (b) => { b.v.set(rnd(6, 20) * (i % 2 ? 1 : -1), rnd(-8, 12), rnd(-4, 4)); b.g = 150; }, path: (age) => {
        const t = age + late, k = sm(0, 1, (t - pile - i * 0.02) / 0.12), q = clamp((t - fall + 0.22) / 0.22, 0, 1), y = mix(y0 + (w < 0 ? 0 : Math.sin(t * 5 - i * 0.7) * 0.3), GROUND + S * (i + 0.5), k), lean = -0.1 * q * q;
        if (!five || t < fall) return [mix(x0, MID, k) - lean * (y - GROUND) * k, y, mix(7, 14.5, k), mix(s0, S, k) * back(age / 0.2), [PITCH, YAW * 0.45, lean + (five ? 0.3 * Math.exp(-((t - 1.2) ** 2) * 60) : 0)]];
        const u = t - fall, [far, high, a] = bascule(clamp((age - tip) / 0.14, 0, 1), 3.4), go = sm(0, 1, (age - tip - 0.54) / 0.26);
        return [mix(mix(MID, -15.5, clamp(u / 0.4, 0, 1)) + far, -12.6, go), mix(GROUND + high + Math.max(0, 31 * (1 - (u / 0.3) ** 2)) + hop(u, 0.3, 0.2, 3), -1.5, go) , 8, mix(S, 3.7, clamp(u / 0.3, 0, 1)), [PITCH, YAW * 0.45, -a]];
      } });
    }
  },
  /** Two real fountains: his tears go up, turn over, and come down on both sides of him. */
  fontaines: (P, seconds = 1) => { for (const s of [-1, 1]) P.cubes.stream({ seconds: +seconds, rate: 26, from: () => P.onBody(FACE.axis + s * (FACE.eyeDX + 1), FACE.eyeY, DEPTH / 2 + 1).clone(), speed: [s * 12.5, 54, 6], spread: 2.4, size: [1.1, 2.1], o: { sign: '', colour: 'eau', life: 1.05, g: 150, keep: 0.25 } }); },
  /** A tear that swells at the outer corner of an eye (side: -1 on the left), then rolls down his cheek and drops. */
  perle: (P, side = 1, swell = 0.5, roll = 0.6, size = 1.7) => P.cubes.spawn(null, null, { life: +swell + +roll, colour: 'eau', sign: '', after: +roll ? 'tombe' : null, path: (t) => {
    const k = +roll ? clamp((t - swell) / roll, 0, 1) : 0, p = P.onBody(FACE.axis + side * (FACE.eyeDX + 1.7), FACE.eyeY - 2.2 - 6.5 * k * k, DEPTH / 2 + 0.8); return [p.x, p.y, p.z, size * clamp(t / swell, 0.01, 1), [PITCH, YAW, Math.PI / 4]];
  } }),
});

P3.animations({
  /** A tiny cube frightens him so much that his own hands run away without him. */
  frousse: { nom: 'Frousse', groupe: 'emotions', temps: [
    [0, 'fx:intrus:4.6:6.1', { lean: -0.24, tip: -0.2, lookX: -2, lookY: 1 }, 'yeux:normaux', 'bouche:sourire'],
    [0.62, { lean: 0, tip: 0, lookX: 0, lookY: 0 }],      // he looks at us: nothing at all
    [0.98, '~vif', { squash: -0.2, bow: 0.12, curl: -0.5, flow: 0, raide: 1 }],      // then it reaches him
    [1.16, '~sec', { yaw: -0.4, x: 5, y: 3, squash: 0.16, bow: -0.26, jaw: 0.25, curl: 1, meche: 0.4, shake: 0.22 }, 'yeux:enormes', 'bouche:cri', 'fx:chute', 'fx:eclats:6',
      { g: { la: [-8.5, 13, 4], vers: [0.3, 1, 0], size: 1.25, doigts: 'ecartee' }, d: { la: [15.6, 13, 4], size: 1.25, doigts: 'ecartee' } }],      // the fright: one leap backwards, and he stays up there
    [1.32, '~vif', { shake: 0, x: [5, 0.15, 5] }],
    [2, '~sec', { yaw: 0, x: 0, y: 0, squash: 0.03, bow: 0, jaw: 0, curl: 0.4, meche: 0 }, 'yeux:grands', 'bouche:tremble', { g: court({ la: [-8.5, -15.8, 7], palm: [-0.8, 0, 1] }), d: court({ la: [15.5, -15.8, 7], palm: [1, 0, 0.6] }) }],      // his hands land on two fingers
    [2.4, '~mou', both({ len: [1, 1.25, 1.25, 1], curl: [2.2, [0.15, 1.1, 4], [0.15, 1.1, 4, Math.PI], 3.9] }), { lookX: 2, fx: (P) => { P.pose['d.out'] = bout(P) + 5; } }],      // ... and off they run, one after the other
    [2.5, { g: { out: -5 } }], [2.66, { fx: (P) => { P.pose['g.out'] = -bout(P) - 5; } }],
    [3.06, '~vif', { lookX: 0 }, 'fx:goutte:0.8'],      // he is all alone
    [3.4, { d: { la: [30, 14, 6], vers: 'dedans', palm: 'avant', doigts: 'pince', size: 1.3 }, coupe: { mains: 1 } }, { fx: (P) => { P.pose['d.out'] = bout(P) + 5; } }],
    [3.44, { d: { out: 11 } }], [3.66, { tient: 'd' }], [3.76, '~normal', { d: { out: 19 }, tip: 0.5, lean: 0.26, neck: 1.5 }],      // one hand comes back for him, and takes him by his curl
    [4.08, '~sec', 'fx:contour:0.2', { fx: (P) => { P.pose.x = bout(P) + 24; P.pose['d.out'] = bout(P) + 16; } }],
    [4.32, { tient: 0, curl: 0, squash: 0, tip: 0, lean: 0, neck: 0, coupe: { tirex: 0, tirey: 0, curl: 0 } }],
    [4.5, '~vif', { roll: 0.16, tip: -0.2, lookX: -2, lookY: 1, fx: (P) => { P.pose.x = bout(P) + 0.5; } }, 'yeux:normaux', 'bouche:serree', 'mains:repos'],      // from behind the edge of the page: it was a heart
    [5.1, '~lourd', { raide: 0, roll: 0, tip: 0, sway: -0.3, fx: (P) => { P.pose.x = bout(P) * 0.5; } }], [5.28, { x: 0, flow: 3 }], [5.42, { sway: 0 }],
    [5.56, 'visage:doux', { rougir: 1, lookX: -1.6, lookY: 1, tip: -0.14, coupe: { sway: 0 } }],      // so that was all
    [6.2, '~normal', { rougir: 0, lookX: 0, lookY: 0, tip: 0 }], [6.45, null]] },
  /** He cries until he is a heap on the floor; then his own hand comes and pats his head, and each pat fills him up again. */
  chagrin: { nom: 'Chagrin', groupe: 'emotions', temps: [
    [0, '~mou', { curl: -1.1, bow: 0.18, nod: 0.2, squash: -0.05, encre: 'eau', ecrit: ';' }, 'yeux:tristes', 'bouche:bouh', both({ de: [0, -2.5, 0] })],
    [0.35, both({ at: [7.8, -6.6, 5], doigts: 'index', vers: 'dedans', palm: 'arriere', size: 1.15 }), 'fx:perle:-1:1:0', 'fx:perle:1:1:0'],
    [0.6, both({ out: [7.8, 0.6, 1.8] })],      // his two forefingers tap one against the other
    [1.12, '~normal', { squash: 0.14, bow: -0.1, nod: -0.1, chest: 0.65, flow: -6 }],      // one long sob goes in...
    [1.5, '~vif', { y: -3, squash: -0.1, bow: -0.2, nod: -0.24, chest: 0, flare: 0.3, curl: -0.9, flow: 0 }, 'yeux:serres', 'bouche:pleure', { bouche: { w: 4.4, up: 1.8, down: [3.6, 0.3, 4.5], y: -1.4 } }, 'fx:chute', 'fx:fontaines:0.8',
      { g: { la: [-12, -20.8, 9], vers: 'dehors', palm: 'haut', doigts: 'molle', size: 1 }, d: { la: [14.4, -20.8, 9], vers: 'dehors', palm: 'haut', doigts: 'molle', size: 1 } }],      // ... and it all comes out
    [1.7, { squash: [-0.1, 0.018, 4.5] }],
    [2.44, '~lourd', { y: -7, squash: -0.36, pied: 1, yaw: 0.18, round: 0.4, waist: -0.2, bow: 0, nod: 0, curl: -1.3, flare: 0.55, tip: 0.25, lobeg: 2.5, lobec: 1, lobed: 3 }, 'yeux:tristes', 'bouche:bouh', { bouche: { w: 2.8, smile: -1.8 } }, 'fx:perle:-1:0.4:0.8', 'fx:perle:1:0.7:0.8'],      // there is nothing left of him but a heap
    [2.95, '~normal', { d: { la: [16, -9, 7], vers: 'haut', palm: 'dedans', doigts: 'index', size: 1.4 } }, { d: { curl: [2.2, 0.9, 3.9, 3.9] } }], [3.2, { d: { turn: 0.3 } }],      // his hand looks at him
    [3.48, '~vif', { d: { at: [2, 19, 3], vers: [-1, 0.1, 0], palm: [0, -1, -0.5], doigts: 'ouverte', size: 1.4, turn: 0 } }],
    ...tape(3.74, -0.44, { squash: -0.22, round: 0.25, lobeg: 1, lobed: 1, curl: -0.9 }),
    ...tape(4.16, -0.3, { squash: -0.08, round: 0.1, waist: 0, flare: 0.25, lobeg: 0, lobec: 0, lobed: 0, curl: -0.5, lookY: -2 }, 'yeux:normaux', 'bouche:serree'),      // he looks up: who is it?
    ...tape(4.58, -0.16, { squash: 0.08, round: 0, flare: 0, curl: 0 }),
    [4.98, { d: { at: [-8.5, 11, 5], vers: [-1, 0.6, 0], palm: 'arriere', size: 1.35 }, g: { la: [6, -19, 9], vers: 'dedans', palm: 'arriere', doigts: 'ouverte', size: 1.35 } }],      // his two hands go round him, one over his head, one under his skirt
    [5.12, '~lourd', { y: 0, squash: 0, pied: 0, yaw: 0, lean: 0.26, tip: 0.3, rougir: 1, lookY: 0, encre: 'lime', flow: 1, d: { at: [-11.5, 1, 5] } }, 'yeux:heureux', 'bouche:sourire'],
    [5.22, { d: { at: [-7.6, -5.2, 5], vers: [-1, 0.35, 0] }, g: { at: [-7.6, -5.6, 6], vers: [-1, 0.35, 0] } }],      // and he hugs himself
    [5.38, { roll: [-0.03, 0.04, 1.2] }],
    [6.1, { mains: { at: [7.6, -5.3, 5], vers: [1, 0.35, 0] }, coupe: { mains: 1 } }],      // each hand is back on its own side
    [6.12, '~normal', { lean: 0, tip: 0, roll: 0, rougir: 0 }, 'mains:repos'],
    [6.5, null]] },
  /** He yawns so wide that he swallows the hand that was politely hiding his mouth. It knocks on him from the inside, drops out below, and tells him off. */
  baille: { nom: 'Bâille', groupe: 'emotions', temps: [
    [0, '~mou', { nod: 0.24, bow: 0.1, curl: -0.6, squash: -0.05, flow: 0.4 }, 'yeux:mefiants', 'bouche:serree', both({ de: [0, -2.5, 0] })],      // so sleepy
    [0.45, { chest: 0.7, belly: -0.3, nod: -0.16, bow: -0.14, squash: 0.06, flow: -6 }, { g: { la: [-12, 4, 4], doigts: 'poing', size: 1.3 } }],      // it goes in...
    [1.02, '~vif', { chest: 0, belly: 0, jaw: 0.5, long: 2, waist: -0.3, y: 1, bow: -0.18, nod: -0.24 }, 'yeux:fermes', 'bouche:baille', { yeux: { dy: 0.9 }, bouche: { w: 4.4, up: 1.2, down: 7.4, n: 2.3, y: -1.6 } }, { g: { la: [-12, 15, 4], size: 1.35 } }, 'fx:aspire:bouche:0.45:8'],      // ... and here is the yawn
    [1.3, '~normal', { d: { la: [3.2, -3, 9], vers: [-0.35, 1, 0], palm: 'arriere', doigts: 'ouverte', size: 1.5 } }],      // one does not yawn without a hand in front of one's mouth
    [1.98, '~vif', 'fx:aspire:bouche:0.35:6', { d: { la: [1.2, -3, 6], vers: 'bas', size: 1.3 } }], [2.14, { d: { la: [1.2, -9, 3], size: 0.75 } }], [2.22, { d: { at: [0, -4, -3], size: 0.1 } }],      // it tips over the edge, and in it falls
    [2.34, '~sec', { jaw: 0, long: 0, waist: 0, y: -1, squash: -0.18, cheeks: 0.7, bow: 0, nod: 0, curl: 0.6, flow: 0, raide: 1 }, 'yeux:grands', 'bouche:serree', { bouche: { w: 1.1 } }],      // oh.
    [2.5, '~normal', { g: { la: [-14, -9, 5], doigts: 'molle', vers: 'bas', size: 1.2 } }],
    [2.92, '~vif', { cheeks: 0, squash: 0.06, lookY: 2, coupe: { bossex: 0, bossey: 2 }, bosse: 1.4 }, 'g:repos'], [3, { bossey: -10, squash: -0.04 }], [3.16, { bosse: 0 }],      // gulp
    ...cogne(3.4, -9, -6, { roll: -0.06, lookX: -2, lookY: 2 }), ...cogne(3.8, 6, -8, { roll: 0.06, lookX: 2, lookY: 1 }),      // toc, toc: somebody wants to get out
    [4.2, '~vif', { roll: 0, y: 2, squash: 0.15, flare: 0.5, lookX: 0, flow: 1, raide: 0, coupe: { mains: 1 } }, 'fx:eclats:10', { d: { at: [1, -13, 1], vers: 'bas', palm: 'avant', doigts: 'ouverte', size: 1 } }],      // a hiccup, and it drops out below
    [4.26, { d: { la: [7, -19.5, 7], size: 1.4 } }], [4.38, { y: 0, squash: -0.08, flare: 0, d: { la: [12, -14, 7] } }],
    [4.5, '~normal', { x: -1, yaw: 0.45, bow: 0.12, nod: 0.06, lookX: 2, lookY: 1.4, curl: -0.6 }, 'yeux:doux', 'bouche:coin', { bouche: { w: 2.4, smile: 0.9 } }, { d: { la: [15.4, -17.2, 7], doigts: 'index', palm: 'avant', vers: 'haut', size: 1.5 } }],
    [4.66, { d: { turn: [-0.12, 0.22, 2.4] } }],      // it tells him off, and he is sorry
    [5.56, '~normal', { x: 0, yaw: 0, bow: 0, nod: 0, lookX: 0, lookY: 0, squash: 0, curl: 0, flow: 1.5 }, 'yeux:normaux', 'bouche:sourire', { d: { turn: 0 } }, 'mains:repos'],
    [5.95, null]] },
  /** He writes a sum, very proud of himself; reads it again; and hides sideways behind a column of his own cubes. The column falls down, and he still thinks that nobody can see him. */
  gene: { nom: 'Gêné', groupe: 'emotions', temps: [
    [0, '~sec', 'fx:somme:2.46:4.02:6.1', { lookX: -2, lookY: -2, squash: -0.05 }, 'yeux:heureux', 'bouche:grin', { d: { la: [-7, 13, -8], doigts: 'index', vers: 'haut', palm: 'avant', size: 1.2 } }],      // his hand goes up behind him
    ...[-3, 1.2, 5.3, 9.4].map((x, i) => [0.18 + i * 0.08, { lookX: i - 1, d: { out: x, front: 9 } }]),
    [0.56, '~vif', { chest: 0.6, squash: 0.03, bow: -0.08, nod: -0.15, lookX: 0, lookY: 0 }, { d: { la: [13.5, 13, 7], size: 1.25 }, g: { at: [8.6, -7, 5], doigts: 'poing', size: 1.15 } }],      // and there: how clever he is
    [1.2, { lookX: -2, lookY: -2, tip: -0.12, chest: 0.4, raide: 1 }, 'yeux:normaux', 'bouche:serree'], [1.52, { lookX: 2.4, tip: 0.08, chest: 0.2 }],      // he reads it again
    [1.7, '~mou', { d: { curl: [2.2, 2, 3.9, 3.9] } }], [1.76, { d: { la: [15.5, 0, 7] } }],      // his finger goes limp, his hand drops
    [1.92, '~vif', { chest: 0, squash: -0.12, bow: 0.05, nod: 0, tip: 0, rougir: 1, cheeks: 0.8, cheek: 2.6, lookX: 0, lookY: 0, flow: -4 }, 'yeux:enormes', 'bouche:serree', 'fx:chute', { g: { at: [2.4, [-4.6, 0.15, 5, 2], 7], doigts: 'griffe', vers: [0.2, 1, 0], palm: 'arriere', size: 1.3 } }], [1.98, { d: { at: [1.4, [-4.6, 0.15, 5], 6], doigts: 'griffe', vers: [-0.2, 1, 0], palm: 'arriere', size: 1.3 } }],      // oh no
    [2.5, { d: { la: [4.4, -5, 17], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.1 }, g: { la: [-2, -5, 17], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.1 } }],      // he takes hold of the column
    [2.74, '~clac', { yaw: -1.135, x: 1.2, y: -2.6, squash: 0, bow: 0, cheeks: 0, cheek: 1.8, fx: mince }],      // from the side he is as thin as his cubes
    [3.02, '~vif', { corps: 0, wide: 0, yaw: 0.436, cheek: 0, coupe: { yaw: 0.436, cheek: 0, 'bouche.on': 0, 'oeilg.dx': -4.6, 'oeild.dx': -4.6 } }, { yeux: { w: 2.8, h: 5, pop: 0.6, dx: 0, dy: 0 }, bouche: { on: 0 } }],      // his eyes come out, one on each side: is anybody looking?
    [3.3, { lookX: -1.6 }], [3.56, { lookX: 1.6 }], [3.8, { fx: mince, lookX: 0, yeux: { dx: -4.6 } }],
    [3.94, { corps: 1, coupe: { yaw: -1.135, 'oeilg.dx': 0, 'oeild.dx': 0 }, yaw: -1.135, x: 1.2 }, { yeux: { dx: 0, pop: 0, w: 2.6, h: 5 }, oeild: { pop: 2.2, h: 0.6 } }],      // the column falls: he shuts his eye, and does not move
    [5.04, '~sec', { coupe: { yaw: -0.514 }, cheek: 1.6, yaw: 0, wide: 0, x: 0, y: 0, raide: 0, flow: 3, squash: -0.06, lookX: -2, lookY: 1 }, 'yeux:heureux', 'bouche:dents', { bouche: { w: 3, smile: 0.5, y: -0.4 }, g: { la: [-12.4, -15.2, 9], vers: 'bas', palm: 'arriere', doigts: 'pince', size: 1.25 }, d: { la: [15, 5, 7], vers: [-0.7, 0.3, 0], palm: 'bas', doigts: 'griffe', size: 1.2 } }], [5.16, { d: { at: [8.4, 13, 4] } }],
    [5.26, { g: { up: 3.2 } }], [5.6, '~normal', { lookX: 0, lookY: 0, squash: 0, lean: 0.1, rougir: 0.4, cheek: 1.3 }, { d: { turn: [0, 0.2, 3] } }],      // it was a 4, of course
    [6, { lean: 0, rougir: 0, cheek: 1 }, 'mains:repos'],
    [6.4, null]] },
});
})(window.P3);
