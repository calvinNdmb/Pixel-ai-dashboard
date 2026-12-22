/* emotions-a: four big feelings. Proud (fierte), helpless laughter (fourire), anger (colere), love (amour). */
((P3) => {
'use strict';
const { both, sm, mix, rnd, J, Y1, DEPTH, PITCH, YAW, FACE } = P3;
P3.effets({
  /** An eruption: cubes shoot out of the top of his head, fall back beside him and behind him like an umbrella, and turn from lava to lime as they cool. */
  geyser: (P, seconds = 0.8, rate = 28) => { for (const side of [-1, 1]) P.cubes.stream({ seconds: +seconds, rate: +rate, from: () => P.onBody(J.axis + 1, Y1, 0).clone(), speed: [side * 12, 43, -5], spread: 7, size: [1.3, 2.6], o: { colour: (age) => (age < 0.35 ? 'or' : age < 0.95 ? 'feu' : 'lime'), life: 1.6, g: 72, keep: 0.2 } }); },
  /** What he sings or laughs, sign after sign: the cubes appear beside his mouth ("far" from it, on the left if it is negative) and fly away, so they never hide his face. "rise": how fast they go up. */
  lettres: (P, text = 'HA', every = 0.16, far = 8, rise = 4) => [...String(text)].forEach((sign, i) => { const side = Math.sign(+far), v = rnd(13, 17), up = +rise + rnd(-2, 2), size = rnd(1.9, 2.5); P.cubes.spawn(null, null, { life: rnd(0.75, 0.95), late: i * +every, sign, path: (age) => { const p = P.onBody(FACE.axis, FACE.mouthY, DEPTH / 2), k = Math.min(1, age / 0.15); return [p.x + +far + side * v * age, p.y + up * age, p.z + 4, size * k * (0.7 + 0.6 * age), [PITCH, YAW * 0.6, Math.sin(age * 7 + i) * 0.3]]; } }); }),
  /** A big pixel heart made of 16 cubes, that beats and glides from place to place, then comes apart into small hearts that fly away.
      where: a list of [seconds, x, y, size of a cube, z] or [seconds, function that gives these four]; it starts at 0. */
  coeur: (P, where) => {
    const last = where.length - 1, end = where[last][0], place = ([, x, ...rest]) => (typeof x === 'function' ? x(P) : [x, ...rest]);
    ['.#.#.', '#####', '#####', '.###.', '..#..'].forEach((row, j) => [...row].forEach((dot, i) => {
      if (dot === '.') return; const off = rnd(-5, 5), late = rnd(0, 0.35);
      P.cubes.spawn(null, null, { life: end + 1.2, size: 2.6, colour: 'rose', sign: (age) => (age > end ? '♥' : ''), path: (age) => {
        const next = where.findIndex(([t]) => t > age), n = next < 0 ? last : next, a = place(where[n - 1]), b = place(where[n]), [x, y, size, z] = a.map((v, k) => mix(v, b[k], sm(where[n - 1][0], where[n][0], age)));
        const beat = size * (1 + 0.16 * Math.exp(-5 * (age * 2 % 1))), up = Math.max(0, age - end - late);
        return [x + (i - 2) * beat * 1.03 + off * up, y + (2 - j) * beat * 1.03 + 9 * up + 22 * up * up, z, beat * (1 - 0.5 * Math.min(1, up)), [PITCH, YAW * 0.5, 0]];
      } });
    }));
  },
});
const BEC = { w: 1.1, up: 0.8, down: 0.8, n: 1.6, y: 0 }, CHANT = { w: 2.7, up: 2.8, down: 2, n: 2, tongue: 0.6, y: 0.2 };      // the beak of the rooster, closed and open
const co = (t) => [[t, '~vif', { neck: 4.4, bow: -0.05, nod: -0.25 }, 'fx:lettres:♪:0:-7:3'], [t + 0.14, { neck: 2.4, bow: 0.22, nod: 0 }]];      // a peck, beak closed
const RIRE = { w: 4.5, up: 0.4, down: 5.4, smile: 1.4, teeth: 1, tongue: 1, n: 2.3 };      // the biggest of his laughs
const pouffe = (t, k, text) => [[t, { y: 0.6 + 0.7 * k, squash: 0.03 + 0.04 * k, round: 0.12 + 0.1 * k, cheeks: 0.55 + 0.12 * k }, `fx:lettres:${text}:0.12:${k === 2 ? -8.5 : 8.5}:-2`], [t + 0.14, { y: 0, squash: -0.05 - 0.02 * k }]];
const BOUCHON = { at: [13.1, 7.6, 1], vers: 'dedans', palm: 'arriere', doigts: 'index', size: 1.2 };      // a finger that plugs a leak in his temple
const torse = (size, up = 0) => (P) => { const p = P.onBody(J.axis, J.chest, DEPTH / 2 + 2); return [p.x, p.y + up, size, p.z + 3]; };      // for the effect coeur: on his chest, wherever it is
const VOYAGE = [[0, torse(1.2)], [0.75, torse(2)], [0.95, -8.6, 0, 3, 12], [1.12, -8.6, 1, 2.6, 12], [1.62, -9.5, 13.4, 2.6, 12], [1.8, -9.5, 13, 2.6, 12], [2.02, -9, -4.5, 2.7, 13], [2.26, torse(2.8, -2.3)], [2.95, torse(2.8, -2.3)], [3.22, -9, -2.5, 2.7, 12], [3.8, -9, -2.5, 2.7, 12]];      // his heart: out of his chest, up in the air, into his arms, on his hand
const boum = (t, k) => [[t - 0.16, '~vif', { chest: -0.4, squash: 0.04 }], [t, '~sec', { chest: 0.35 + 0.4 * k, round: 0.14 * k, bow: -0.09 * k, x: 6 + 0.6 * k, squash: 0, mains: { front: 7.4 + 2.6 * k } }], [t + 0.2, '~vif', { chest: 0, round: 0, bow: 0, x: 6, mains: { front: 9 } }]];      // his heart punches his chest out from the inside (k: how hard)
P3.animations({
  /** His chest swells with pride, breath after breath, until he is all chest on two tiny legs, and he holds it. Then he is as proud as a rooster (a hand for the comb, a hand for the tail), and he crows it all out. */
  fierte: { nom: 'Fierté', groupe: 'emotions', temps: [
    [0, '~vif', 'expire', { squash: -0.14, flow: 0, lookY: 0.8 }, 'yeux:doux', 'bouche:sourire', both({ de: [-0.6, -2, 1], doigts: 'molle' })],
    [0.3, { yaw: -0.5, chest: 1.2, belly: -0.9, bow: -0.14, nod: -0.1, squash: 0.06, curl: 0.25, flow: -7, lookY: 0 }, 'mains:hanches+poing', { mains: { out: 16, front: -1 } }, 'fx:aspire:ourlet:0.3:8'],      // a breath: his cubes run back up into him
    [0.78, { chest: 0.7, belly: 0, squash: -0.16, flare: 0.15, bow: 0.05, nod: 0.12, curl: -0.2, flow: -1 }],
    [1, '~sec', { yaw: -0.25, chest: 2.3, belly: -3.4, round: 0.5, head: -0.25, neck: 2, nod: -0.1, bow: -0.35, squash: 0.14, flare: 0.1, curl: 0.6, x: 1, y: -3, flow: -8 }, 'visage:fier', { yeux: { dy: 2.6 }, bouche: { w: 3, y: 1.3 } }, { mains: { at: [17.4, -9.5, -2], size: 1.25 } }],      // and a bigger one: a chest as big as he is
    [1.2, '~vif', { chest: [2.3, 0.05, 2] }], [1.9, '~normal', { chest: [2.8, 0.05, 2], bow: -0.5, x: 2.4, nod: -0.16 }],      // a little more
    [2.75, '~vif', { yaw: -0.5, chest: 1.6, belly: -1.4, round: 0, neck: 4, head: -0.2, nod: 0.1, bow: 0.1, squash: 0, flare: -0.4, curl: 0, x: 0, y: -4 }, 'yeux:normaux', { bouche: BEC, d: { at: [13, 10, -6], size: 1 } }],      // now, a rooster: the beak
    [2.84, { g: { at: [0, -6, -6], vers: [0, 1.1, -1], palm: 'dedans', doigts: 'ecartee', size: 2 } }, 'fx:eclats:3'],      // the tail
    [3, { chest: 0.9, belly: 0.3, d: { at: [-3, 13.5, -5], vers: [0, 1, 0.1], palm: 'dedans', doigts: 'trois', size: 1.6 } }, 'fx:eclats:3'],      // the comb
    ...co(3.36), [3.64, { d: { front: -9 } }],      // one peck; then the comb moves back a little: his head is about to swing
    [3.84, '~sec', { neck: 7.4, bow: -0.75, nod: -0.4, squash: 0.06, x: [0, 0.12, 6], d: { vers: [0, 1, -0.8], len: [1, 1.3, 1.3, 1.3], turn: [0, 0.04, 5] }, g: { turn: [0, 0.04, 5] } }, 'yeux:heureux', { yeux: { dy: 1.5 }, bouche: CHANT }, 'fx:lettres:♪♪♪♪♪:0.16:-7:13'],      // and he sings it to the whole world
    [4.05, '~normal', { belly: 0.4 }], [4.3, { belly: 0.2, chest: 0.4 }], [4.5, { belly: 0, chest: 0 }],
    [4.72, 'affaisse', { neck: 0, head: 0, flare: 0, belly: 0, yaw: 0, y: 0, x: 0, curl: -0.9 }, 'yeux:doux', 'bouche:serree', both({ de: [0, -1.5, 1], doigts: 'molle', size: 1, turn: 0 })],      // no air left
    [5.36, '~vif', 'droit', { yaw: -0.45, chest: 1.3, belly: -1.6, bow: -0.15, squash: 0.08, flow: 4 }, 'visage:fier', { yeux: { dy: 0.9 }, bouche: { w: 3 } }, 'mains:hanches+poing', { mains: { out: 16, front: -1 } }], [6.05, '~lourd', { chest: 0, belly: 0 }],
    [6.4, null]] },
  /** He holds his laughter in, he cracks up, and he laughs so hard that he bursts: his face and his hands go on without him, then notice that nobody is left. */
  fourire: { nom: 'Fou rire', groupe: 'emotions', temps: [
    [0, '~vif', { squash: 0.06, cheeks: 0.4, jolt: [0, 30] }, 'yeux:serres', 'bouche:serree', 'fx:lettres:H:0:-7:3'],
    [0.16, { squash: -0.05, cheeks: 0.6, round: 0.15, x: [0, 0.11, 6] }, { mains: { at: [3.6, -5, 5], vers: [-0.2, 1, 0], palm: 'arriere', doigts: 'ouverte', ang: [24, 4, 0, -4], size: 1.25 }, d: { front: 6 } }],      // both hands on his mouth
    ...pouffe(0.42, 1, 'H'), ...pouffe(0.7, 2, 'A'), ...pouffe(0.98, 3, 'HA'),
    [1.24, { squash: -0.24, flare: 0.25, x: 0, curl: -0.4, raide: 1 }],      // too late
    [1.5, '~sec', { raide: 0, cheeks: 0, round: 0, squash: 0.2, flare: -0.2, bow: -0.25, nod: -0.25, curl: 0.6, y: 1.5, mains: { at: [14, 9, 2], vers: [0.5, 1, 0], palm: 'avant', doigts: 'ecartee' } }, 'visage:joie', { bouche: { w: 3.2, y: -0.6, down: [3.4, 0.3, 5] } }, 'fx:lettres:HAHA:0.16:8.5:1', 'fx:larmes:0.45'],
    [2.05, '~vif', { yaw: -0.45, bow: 1.2, nod: 0.3, x: 5, y: 0, squash: 0, g: { la: [-9, -15.5, 8], vers: [-1, 0, 0.2], palm: [0, -1, -0.5] }, d: { la: [15.6, -8, 6], vers: [-1, 0.3, 0], palm: 'arriere', size: 1.1 } }],      // he folds in half and slaps the floor, once, and he stays there, shaking with laughter
    [2.25, 'fx:etincelles:7:-15:-25:lime'], [2.45, '~normal', { bow: [1.1, 0.07, 5] }],
    [3, '~vif', 'face', { bow: 0, nod: 0, x: 0, round: 0.4, flow: -8, mains: { at: [12, 0, 2], vers: [1, 0.6, 0], palm: 'avant', size: 1.25 } }, 'fx:lettres:H:0:-10:2'],      // each HA pumps him up
    [3.21, { round: 0.85, mains: { up: 3 } }, 'fx:lettres:A:0:10.5:2'], [3.42, { round: 1.4, y: 1, mains: { out: 8.4, up: 6 } }, 'fx:lettres:H:0:-11:2'],
    [3.64, { corps: 0, round: 0, y: 0, shake: 0.25, yeux: { w: 4.4, h: 3.4 }, oeilg: { dy: [0, 0.35, 5] }, oeild: { dy: [0, 0.35, 5, 2] }, bouche: { ...RIRE, down: [5.2, 0.6, 5] }, g: { at: [10, [-10, 0.7, 5, 1], 2] }, d: { at: [10.6, [-10, 0.7, 5, 3], 2] }, mains: { vers: 'haut', size: 1.3 } }, 'fx:anneau:38:15.8:1.74'],      // he bursts out laughing
    [3.8, { shake: 0 }],
    [4.4, { lookY: 0.9 }, 'yeux:normaux', 'bouche:ronde', { mains: { up: -10 } }],      // silence
    [4.62, { g: { at: [-7, -6, 4] }, d: { at: [-7, -9, 1] }, mains: { vers: 'dedans', palm: 'arriere', doigts: 'ouverte' } }],      // where is his belly?
    [4.86, { g: { at: [10, -6, 4] }, d: { at: [10, -9, 1] } }], [5.04, { lookY: 0, mains: { at: [13.5, -3, 3], vers: [0.3, 1, 0], palm: [-1, 0, 1] } }],
    [5.28, '~clac', { mains: { at: [1.4, -4, 3], vers: [-0.3, 1, 0], palm: [-1, 0, 0.5] } }, 'fx:etincelles:8:0:-4'],      // clap! everybody comes back
    [5.37, '~vif', { corps: 1, flow: 3, coupe: { size: 0.3 } }, 'visage:fier', { mains: { at: [12.4, -2.5, 3.5], vers: [0.7, 1, 0], palm: 'avant', doigts: 'ecartee', size: 1.2 } }, 'fx:eclats:6'],      // and it was so funny
    [6.2, null]] },
  /** The pressure cooker: he keeps his anger in, but he leaks. Two leaks, two fingers to plug them; then his curl whistles like a valve, and he has no third hand. */
  colere: { nom: 'Colère', groupe: 'emotions', temps: [
    [0, '~vif', { squash: -0.1, nod: 0.28, bow: 0.1, flare: 0.15, teinte: 'rouge', flood: 0.22, ecrit: '!', encre: 'feu' }, 'yeux:colere', 'bouche:bouh', both({ de: [[-0.4, 0.12, 6], -0.8, 1], doigts: 'poing' })],
    [0.45, { belly: 0.4, chest: 0.2, nod: 0.1, squash: 0.05, flood: 0.38 }], [0.62, { squash: -0.04 }],      // it climbs, gulp after gulp
    [0.85, { belly: 0.6, chest: 0.4, round: 0.25, flare: -0.4, nod: 0, bow: 0, squash: 0.06, flood: 0.5 }], [1.02, { squash: -0.04 }],
    [1.2, '~sec', { roll: -0.16, x: 1.5, lookX: -0.9, mains: { at: [14.6, -3, 1], vers: 'haut', palm: 'avant', doigts: 'ecartee' } }, 'fx:jet:0.32:-9.4:9:-58:13:vapeur:30', 'fx:jet:0.32:-9.4:7.4:-58:-5:vapeur:30'],      // a leak on one side
    [1.48, '~vif', { roll: 0, x: 0, belly: 0.7, chest: 0.5, flood: 0.58, g: BOUCHON }],
    [1.72, '~sec', { roll: 0.16, x: -1.2, lookX: 0.9 }, 'fx:jet:0.32:9.6:9:58:13:vapeur:30', 'fx:jet:0.32:9.6:7.4:58:-5:vapeur:30'],      // and on the other
    [2.02, '~vif', { roll: 0, x: 0, belly: 0.75, chest: 0.65, round: 0.35, flare: -0.6, flood: 0.7, lookX: 0, d: BOUCHON }, 'yeux:normaux', 'bouche:sourire'],      // everything is under control
    [2.3, { lookX: -0.9 }], [2.6, { lookX: 0 }],
    [2.86, { curl: [1.25, 0.1, 6], meche: 0.3, flood: 0.82, lookY: -0.9 }, 'yeux:grands', 'bouche:ronde', 'fx:jet:0.07:8:13.4:0:28:vapeur:50'],      // the valve
    [3.04, { curl: [1.3, 0.15, 6], meche: 0.6, flood: 0.88 }, 'fx:jet:0.07:8:13.4:0:28:vapeur:50'], [3.18, 'fx:jet:0.07:8:13.4:0:28:vapeur:50'], [3.28, { curl: [1.35, 0.2, 6], meche: 1, flood: 0.96 }, 'fx:jet:0.27:8:13.4:0:30:vapeur:44'],
    [3.56, '~vif', { squash: -0.34, belly: 0.4, chest: 0.2, round: 0.1, curl: -0.2, meche: 0, flow: -8, lookY: 0, raide: 1, mains: { out: 12.4 } }],
    [3.8, '~sec', { squash: -0.05, belly: 0.3, chest: 0, round: 0, cheeks: 0, flare: 0.8, head: -0.2, y: -6, pied: 1, nod: -0.25, bow: -0.2, curl: 0.4, flood: 1, shake: 0.3, mains: { at: [12.6, 8, 2], vers: [0.7, 1, 0], palm: 'avant', doigts: 'ecartee', size: 1.3 } }, 'yeux:serres', { yeux: { w: 3, h: 3.8, dy: 1.3 }, bouche: { w: 4.2, up: 0.7, down: [4.8, 0.35, 6], n: 3.4, teeth: 1, smile: -0.7, tongue: 1, y: 0 } }, 'fx:geyser:0.75'],      // and it all goes out by the top
    [3.96, { shake: 0, x: [0, 0.17, 6] }],
    [4.64, '~normal', 'affaisse', { flare: 0, head: 0, belly: 0, y: -4, x: 0, squash: -0.26, curl: -1.2, flood: 0.3, raide: 0, ecrit: null, encre: null }, 'yeux:mefiants', 'bouche:coin', both({ at: [13, -10, 1], vers: 'bas', palm: 'dedans', doigts: 'molle', size: 1 }), 'fx:poc::feu:2.2:-3:1.2'],
    [4.86, 'fx:poc::feu:2.4:-5:1.2'], [5.08, { flood: 0 }, 'fx:poc::feu:4:-9:2'],      // his own eruption falls back on his head
    [5.46, '~vif', 'droit', { y: 0, pied: 0, curl: 1.3, meche: 0.5, flow: 3, g: 'repos', d: { at: [15.5, 5, 2], vers: 'haut', palm: 'avant', doigts: 'ouverte' } }, 'yeux:heureux', 'bouche:sourire'],
    [5.6, 'fx:jet:0.16:8:13.4:0:22:vapeur:44'], [5.7, { d: { at: [7, 16, 3], vers: [-1, -0.2, 0], palm: [0, -1, -0.6] } }],      // one last puff
    [5.88, { curl: -0.2, meche: 0, d: { up: 13.2 } }],      // he presses it down, and that is that
    [6.45, null]] },
  /** His heart beats so hard that it punches his chest out, and at the third beat it escapes. He catches it, hugs it... then his hand gives it to you. */
  amour: { nom: 'Amour', groupe: 'emotions', temps: [
    [0, '~vif', { yaw: -0.62, x: 6, nod: 0.12, lookX: 0.9, rougir: 1, ecrit: '♥', encre: 'rose' }, 'yeux:normaux', 'bouche:sourire', { mains: { at: [2.6, -5.5, 9], vers: [-0.5, 1, 0], palm: 'arriere', doigts: 'ouverte', size: 1.2 } }],      // his two hands on his heart
    ...boum(0.5, 1), ...boum(1, 2),
    [1.5, { chest: -0.6, squash: -0.12, mains: { at: [12.6, -8, 4] } }],
    [1.72, '~sec', { yaw: -0.42, chest: [1.7, 0.05, 5], round: 0.6, bow: -0.35, nod: -0.2, x: 4.6, squash: 0.06, shake: 0.15, mains: { at: [12, 5, 1], vers: 'dehors', palm: 'avant', doigts: 'ecartee' } }, 'yeux:coeurs', 'bouche:ronde', { bouche: { y: 0.6 } }, { fx: (P) => P3.FX.coeur(P, VOYAGE) }], [1.88, { shake: 0 }],      // it is out!
    [2.5, '~vif', { chest: -0.6, round: 0, bow: 0, nod: -0.1, squash: 0, x: 6, lookX: -0.6 }, 'yeux:normaux', 'bouche:ronde'], [2.54, { d: { la: [7, 3, -9] } }], [2.7, { d: { la: [-7, 2, -9] } }],      // where is it going?
    [2.86, { lean: -0.16, long: 1.5, lookY: -0.6, g: { la: [-12.4, 1, 10], vers: 'haut', palm: 'avant' }, d: { la: [-5, -2, 14], vers: 'haut' } }],
    [3.08, { lean: -0.26, long: 2.4, squash: 0.1, nod: -0.3, curl: 0.4, lookY: -0.9, mains: { up: 6 } }],      // he stretches after it
    [3.5, '~vif', { long: 0.8, lookY: 0, g: { la: [-12.6, -11, 14] }, d: { la: [-5.4, -11, 14] } }],      // he has it: he brings it down
    [3.72, 'face', { x: 2, lean: [0, 0.1, 1.1], tip: -0.2, long: 0, chest: 0, squash: -0.08, nod: 0.3, curl: 0, lookX: 0, lookY: 0, mains: { at: [8.6, -10.5, 14], vers: [-0.9, 0.5, 0], palm: 'arriere', doigts: 'ouverte' }, g: { up: -9 } }, 'yeux:heureux', 'bouche:sourire'],      // got you
    [4.67, { yaw: 0, x: 6, lean: 0.08, tip: 0, nod: 0.12, squash: [0, 0.02, 1.6], g: { la: [-7, -14.4, 14], vers: [1, 0.1, 0.5], palm: [0, 1, 0.7], size: 1.9 }, d: 'dos' }, 'yeux:doux', 'bouche:sourire'],      // his heart on his hand
    [5.52, { chest: 0.35, squash: 0, lean: 0, nod: -0.1, jolt: [0, 40], g: { la: [-7, -11, 14] } }, 'visage:joie'],      // it is for you
    [6.1, '~normal', { chest: 0, rougir: 0, x: 0 }, 'g:repos'],
    [6.5, null]] },
});
})(window.P3);
