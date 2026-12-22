/* emotions-a: four big feelings. Proud (fierte), helpless laughter (fourire), anger (colere), love (amour). */
((P3) => {
'use strict';
const { both, sm, mix, rnd, J, Y1, DEPTH, PITCH, YAW } = P3;
Object.assign(P3.FX, {
  /** An eruption: cubes shoot out of the top of his head, fall back on both sides like an umbrella, and turn from lava to lime as they cool. */
  geyser: (P, seconds = 0.8, rate = 28) => { for (const side of [-1, 1]) P.cubes.stream({ seconds: +seconds, rate: +rate, from: () => P.onBody(J.axis + 1, Y1, 0).clone(), speed: [side * 8, 43, 3], spread: 7, size: [1.3, 2.6], o: { colour: (age) => (age < 0.35 ? 'or' : age < 0.95 ? 'feu' : 'lime'), life: 1.6, g: 72, keep: 0.2 } }); },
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
const BEC = { w: 1.1, up: 0.8, down: 0.8, n: 1.6, y: 0 }, CHANT = { w: 3.2, up: 3.8, down: 2.8, n: 2, tongue: 0.9, y: 0.6 };      // the beak of the rooster, closed and open
const co = (t, neck, bow) => [[t, { neck, bow, nod: -0.3, bouche: CHANT }, 'fx:dit:♪♪:0.05:lime:2.35'], [t + 0.08, { neck: neck - 2, bow: bow + 0.35, nod: 0, bouche: BEC }]];
const RIRE = { w: 5, up: 0.4, down: 6, smile: 1.5, teeth: 1, tongue: 1, n: 2.3 };      // the biggest of his laughs
const pouffe = (t, k, text) => [[t, { y: 1 + k, squash: 0.05 + 0.05 * k, round: 0.15 + 0.12 * k, cheeks: 0.6 + 0.15 * k }, `fx:dit:${text}:0.05`], [t + 0.09, { y: 0, squash: -0.08 - 0.03 * k }]];
const BOUCHON = { at: [13.1, 7.6, 1], vers: 'dedans', palm: 'arriere', doigts: 'index', size: 1.2 };      // a finger that plugs a leak in his temple
const torse = (size, up = 0) => (P) => { const p = P.onBody(J.axis, J.chest, DEPTH / 2 + 2); return [p.x, p.y + up, size, p.z + 3]; };      // for the effect coeur: on his chest, wherever it is
const VOYAGE = [[0, torse(1.2)], [0.32, torse(2)], [0.44, -8.6, 0, 3.1, 12], [0.58, -8.6, 1, 2.6, 12], [1.14, -9.5, 13.6, 2.6, 12], [1.24, -9.5, 13, 2.6, 12], [1.46, torse(2.8, -2.3)], [2.28, torse(2.8, -2.3)], [2.5, -9, -2.5, 2.7, 12], [3.38, -9, -2.5, 2.7, 12]];      // his heart: out of his chest, up in the air, into his arms, on his hand
const boum = (t, k) => [[t - 0.12, { chest: -0.5, squash: 0.05 }], [t - 0.04, 'yeux:coeurs'], [t, '~clac', { chest: 0.5 + 0.3 * k, bosse: 0.9 * k, bow: -0.13 * k, x: 6 + k, squash: 0, shake: 0.1 * k, mains: { front: 13 + k } }], [t + 0.11, '~vif', { chest: 0, bosse: 0, bow: 0, x: 6, shake: 0, mains: { front: 13 } }]];
Object.assign(P3.ANIMATIONS, {
  /** Proud as a rooster: three breaths, three sizes of chest; then a hand for the comb, a hand for the tail, and he crows it all out. */
  fierte: { nom: 'Fierté', groupe: 'emotions', temps: [
    [0, '~vif', 'expire', { squash: -0.16, flow: 0, lookY: 0.8 }, 'yeux:doux', 'bouche:serree', both({ de: [-0.6, -2, 1], doigts: 'molle' })],
    [0.26, '~sec', { chest: 0.6, belly: -0.5, bow: -0.05, nod: -0.1, squash: 0.05, curl: 0.2, flow: -7, lookY: 0 }, 'yeux:normaux', 'bouche:sourire'],      // his cubes run back up into him
    [0.31, both({ de: [1, 0, 1], doigts: 'poing' })],
    [0.56, { chest: 0.3, squash: -0.1, nod: 0.05, flow: -1 }],
    [0.68, { chest: 1.2, belly: -1.8, bow: -0.1, nod: -0.16, squash: 0.08, curl: 0.5, flow: -8, jolt: [0, 20] }, 'visage:fier', 'mains:hanches+poing', 'fx:aspire:ourlet:0.3:8'],
    [1.02, { chest: 0.5, belly: 0, squash: -0.26, flare: 0.3, bow: 0.1, nod: 0.2, curl: -0.4 }, 'visage:effort'],
    [1.24, '~clac', { chest: 2, belly: -3, round: 0.5, head: -0.3, nod: -0.25, bow: -0.15, squash: 0.12, flare: -0.6, curl: 0.8, y: 2, yaw: 0.1, zoom: 1.04 }, 'visage:fier', { bouche: { y: 0.9 } }, { mains: { at: [16.3, -10, 1.6], size: 1.25 } }],
    [1.38, '~vif', { chest: [2, 0.07, 4] }],
    [1.62, 'oeild:normaux', { tip: 0.14 }], [1.92, 'oeild:heureux', { tip: 0 }],      // is anybody looking?
    [2.06, '~sec', { yaw: -0.5, chest: 0.3, belly: 1.4, round: 0, neck: 5, head: -0.2, nod: 0.2, bow: 0.1, squash: 0, flare: -0.4, curl: 0, y: -4, zoom: 1 }, 'yeux:petits', { yeux: { w: 2.8, h: 1.6 }, bouche: BEC }],
    [2.16, { g: { at: [0, -6, -6], vers: [0, 1.1, -1], palm: 'dedans', doigts: 'ecartee', size: 2 } }, 'fx:eclats:3'],      // the tail
    [2.28, { d: { at: [-3, 12.4, -2], vers: [0, 1, 0.25], palm: 'dedans', doigts: 'trois', size: 1.5 } }, 'fx:eclats:3'],      // the comb
    [2.66, '~vif', { neck: 1, bow: 0.3, belly: 1.6, squash: -0.12 }, 'yeux:fermes'],
    [2.86, '~clac', { squash: 0 }, 'yeux:heureux'], ...co(2.86, 4.5, -0.1), ...co(3.02, 5, -0.15), ...co(3.18, 5.5, -0.2),
    [3.36, { neck: 8, bow: -0.9, nod: -0.5, squash: 0.06, x: [0, 0.25, 13], bouche: CHANT, d: { vers: [0, 1, -0.8], len: [1, 1.3, 1.3, 1.3], turn: [0, 0.07, 9] }, g: { turn: [0, 0.08, 8] } }, 'fx:dit:♪♪♪♪♪♪♪♪♪♪♪♪:0.05:lime:2.35'],
    [3.5, '~normal', { belly: 1.1 }], [3.7, { belly: 0.7 }], [3.9, { belly: 0.1 }],
    [4.05, 'affaisse', { neck: 0, head: 0, flare: 0, belly: 0, yaw: 0, y: 0, x: 0, curl: -0.9 }, 'yeux:doux', 'bouche:ronde', both({ de: [0, -1.5, 1], doigts: 'molle', size: 1, turn: 0 })],
    [4.4, '~sec', 'droit', { chest: 0.35, squash: 0.08, flow: 4 }, 'visage:fier', { d: { at: [9.2, 13.4, 2], vers: 'bas', palm: 'arriere', doigts: 'pince' } }],
    [4.62, '~vif', { tient: 'd', bow: 0.34, nod: 0.24, y: -2, d: { up: 17 } }, 'oeild:fermes'], [4.9, { bow: 0, nod: 0, y: 0, d: { up: 13.4 } }], [5, { tient: null }, 'oeild:heureux'],      // he lifts his curl like a hat
    [5.15, null]] },
  /** He holds his laughter in, he cracks up, and he laughs so hard that he bursts: his face and his hands go on without him, then notice that nobody is left. */
  fourire: { nom: 'Fou rire', groupe: 'emotions', temps: [
    [0, '~sec', { squash: 0.06, cheeks: 0.4, jolt: [0, 40] }, 'yeux:heureux', 'bouche:serree', 'fx:dit:H'],
    [0.12, { squash: -0.06, cheeks: 0.7, round: 0.2, x: [0, 0.22, 14] }, 'yeux:serres', { mains: { at: [3, -2, 5], vers: [-0.8, 0.8, 0], palm: 'arriere', doigts: 'ouverte', ang: [24, 4, 0, -4], size: 1.25 }, d: { front: 6 } }],      // both hands on his mouth
    ...pouffe(0.3, 1, 'H'), ...pouffe(0.47, 2, 'A'), ...pouffe(0.64, 3, 'HA'),
    [0.82, { squash: -0.32, flare: 0.3, x: 0, curl: -0.4, raide: 1 }, 'yeux:grands'],      // too late
    [0.98, '~clac', { raide: 0, cheeks: 0, round: 0, squash: 0.24, flare: -0.2, bow: -0.3, nod: -0.3, curl: 0.6, y: 2, zoom: 1.04, mains: { at: [15, 9, 2], vers: [0.6, 1, 0], palm: 'avant', doigts: 'ecartee' } }, 'yeux:heureux', { bouche: { ...RIRE, down: [6.4, 0.8, 7] } }, 'fx:dit:HAHAHAHAHA:0.06', 'fx:larmes:0.4'],
    [1.28, '~vif', { yaw: -0.45, bow: 1.3, nod: 0.3, x: 5, y: 0, squash: 0, zoom: 1, bouche: { w: 4, down: [3.6, 2, 6] }, g: { la: [-9, -15.5, 8], vers: [-1, 0, 0.2], palm: [0, -1, -0.5] }, d: { la: [8, -7, 15], vers: [-1, 0.3, 0], palm: 'arriere', size: 1.1 } }],      // he folds in half and slaps the floor
    [1.45, 'fx:etincelles:7:-15:-25:lime'], [1.5, { bow: -0.3, nod: -0.2, g: { la: [-11, -7, 8] } }], [1.66, '~sec', { bow: 1.3, nod: 0.3, g: { la: [-9, -18.5, 8] } }], [1.74, 'fx:etincelles:7:-15:-25:lime'],
    [1.93, '~sec', 'face', { bow: 0, nod: 0, x: 0, round: 0.45, flow: -8, bouche: { w: 4.4, down: 4 }, mains: { at: [10.6, 0, 2], vers: [1, 0.6, 0], palm: 'avant', size: 1.25 } }, 'fx:dit:H'],      // each HA pumps him up
    [2.05, { round: 0.9, bouche: { w: 4.8, down: 5 }, mains: { up: 3 } }, 'fx:dit:A'], [2.16, { round: 1.5, y: 1, bouche: { w: 5.2, down: 6 }, mains: { out: 9, up: 6 } }, 'fx:dit:H'],
    [2.32, '~vif', { corps: 0, round: 0, y: 0, shake: 0.5, oeilg: { w: 5, h: 3.7, dy: [0, 0.7, 6] }, oeild: { w: 5, h: 3.7, dy: [0, 0.7, 6, 2] }, bouche: { ...RIRE, down: [5, 1.6, 6], y: [0, 0.4, 6, 4] }, g: { at: [10, [-10, 1.2, 6, 1], 2] }, d: { at: [10.6, [-10, 1.2, 6, 3], 2] }, mains: { vers: 'haut', size: 1.3 } }, 'fx:anneau:38:15.8:1.9'],      // he bursts out laughing
    [2.45, { shake: 0 }],
    [3.14, '~sec', { lookY: 0.9 }, 'yeux:grands', { yeux: { dy: -0.6 } }, 'bouche:ronde', { mains: { up: -10 } }],      // silence
    [3.4, { g: { at: [-7, -6, 4] }, d: { at: [-7, -9, 1] }, mains: { vers: 'dedans', palm: 'arriere', doigts: 'ouverte' } }],      // where is his belly?
    [3.58, { g: { at: [10, -6, 4] }, d: { at: [10, -9, 1] } }], [3.74, { lookY: 0, yeux: { dy: 0.5 }, mains: { at: [12, -7, 3], vers: [1, 0.5, 0], palm: [0, 0.6, 1] } }],
    [4.02, { mains: { at: [13.5, -3, 3], vers: [0.3, 1, 0], palm: [-1, 0, 1] } }], [4.12, '~clac', { mains: { at: [1.4, -4, 3], vers: [-0.3, 1, 0], palm: [-1, 0, 0.5] } }, 'fx:etincelles:8:0:-4'],      // clap! everybody comes back
    [4.21, '~vif', { corps: 1, flow: 3, coupe: { size: 0.3 } }, 'visage:joie', { mains: { at: [12, 2, 3.5], vers: [0.4, 1, 0], palm: 'avant', size: 1 } }, 'fx:eclats:6'],
    [4.42, 'fx:poc'], [4.73, { squash: -0.12 }, 'oeild:fermes', 'bouche:grin'], [4.86, { squash: 0 }],      // one of them was late
    [5.1, null]] },
  /** The pressure cooker: he keeps his anger in, but he leaks. Two leaks, two fingers to plug them; then his curl whistles like a valve, and he has no third hand. */
  colere: { nom: 'Colère', groupe: 'emotions', temps: [
    [0, '~vif', { squash: -0.1, nod: 0.28, bow: 0.1, flare: 0.15, teinte: 'rouge', flood: 0.22, ecrit: '!', encre: 'feu' }, 'yeux:colere', 'bouche:bouh', both({ de: [[-0.4, 0.25, 14], -0.8, 1], doigts: 'poing' })],
    [0.34, { belly: 0.4, chest: 0.2, nod: 0.1, squash: 0.06, flood: 0.38, jolt: [0, 25] }, 'bouche:tremble'], [0.44, { squash: -0.05 }],      // it climbs, gulp after gulp
    [0.56, { belly: 0.6, chest: 0.4, round: 0.25, flare: -0.4, nod: 0, bow: 0, squash: 0.08, flood: 0.5, cheeks: 0.2, jolt: [0, 30] }], [0.66, { squash: -0.05, x: [0, 0.2, 14] }],
    [0.82, '~clac', { roll: -0.18, x: 1.5, lookX: -0.9, mains: { at: [14.6, -3, 1], vers: 'haut', palm: 'avant', doigts: 'ecartee' } }, 'oeilg:grands', 'fx:jet:0.28:-9.4:9:-58:13:vapeur:30', 'fx:jet:0.28:-9.4:7.4:-58:-5:vapeur:30'],      // a leak on one side
    [1.08, { roll: 0, x: 0, belly: 0.7, chest: 0.5, flood: 0.58, g: BOUCHON }, 'oeilg:colere'],
    [1.26, { roll: 0.18, x: -1.2, lookX: 0.9 }, 'oeild:grands', 'fx:jet:0.28:9.6:9:58:13:vapeur:30', 'fx:jet:0.28:9.6:7.4:58:-5:vapeur:30'],      // and on the other
    [1.52, { roll: 0, x: 0, belly: 0.75, chest: 0.65, round: 0.35, flare: -0.6, flood: 0.7, d: BOUCHON }, 'yeux:normaux', 'bouche:sourire'],
    [1.66, '~vif', { lookX: -0.9 }], [1.84, { lookX: 0 }],      // everything is under control
    [2.05, { curl: [1.25, 0.2, 10], meche: 0.3, flood: 0.82, lookY: -0.9 }, 'yeux:grands', { yeux: { dy: 1.8 } }, 'bouche:ronde', 'fx:jet:0.07:8:13.4:0:28:vapeur:50'],      // the valve
    [2.2, { curl: [1.3, 0.3, 13], meche: 0.6, flood: 0.88 }, 'fx:jet:0.07:8:13.4:0:28:vapeur:50'], [2.32, 'fx:jet:0.07:8:13.4:0:28:vapeur:50'], [2.41, { curl: [1.35, 0.4, 16], meche: 1, flood: 0.96 }, 'fx:jet:0.27:8:13.4:0:30:vapeur:44'],
    [2.68, '~sec', { squash: -0.4, belly: 0.4, chest: 0.2, round: 0.1, curl: -0.2, meche: 0, flow: -8, lookY: 0, raide: 1, mains: { out: 12.4 } }, 'yeux:serres', 'bouche:serree'],
    [2.86, '~clac', { squash: -0.05, belly: 0.3, chest: 0, round: 0, cheeks: 0, flare: 1.1, head: -0.25, y: -6, pied: 1, nod: -0.3, bow: -0.2, curl: 0.4, flood: 1, shake: 0.6, yeux: { w: 3.4, h: 5, dy: 2.4 }, bouche: { w: 5.2, up: 3.2, down: [5, 0.7, 11], n: 3.4, teeth: 1, smile: -0.7, tongue: 1, y: 0 }, mains: { at: [13.4, 8, 2], vers: [0.7, 1, 0], palm: 'avant', doigts: 'ecartee', size: 1.3 } }, 'fx:geyser:0.75'],
    [3.02, { shake: 0, x: [0, 0.35, 16] }],
    [3.62, '~normal', 'affaisse', { flare: 0, head: 0, belly: 0, y: -4, x: 0, squash: -0.3, curl: -1.2, flood: 0.3, raide: 0, ecrit: null, encre: null }, 'yeux:mefiants', { oeild: { h: 2.6, dy: 0.2 } }, 'bouche:coin', both({ at: [13, -10, 1], vers: 'bas', palm: 'dedans', doigts: 'molle', size: 1 }), 'fx:poc::feu:2.2:-3:1.5'],
    [3.78, 'fx:poc::feu:2.4:2:1.5'], [3.96, { flood: 0 }, 'fx:poc::feu:4:8:2.5'],      // his own eruption falls back on his head
    [4.42, '~vif', 'droit', { y: 0, pied: 0, curl: 1.3, meche: 0.5, flow: 3, d: { at: [15.5, 5, 2], vers: 'haut', palm: 'dedans', doigts: 'ouverte' } }, 'yeux:normaux', 'bouche:sourire'],
    [4.62, 'fx:jet:0.05:8:13.4:0:20:vapeur:40', { d: { at: [7, 16, 3], vers: [-1, -0.2, 0], palm: [0, -1, -0.6] }, lookX: 0.6, lookY: -0.6 }],      // one last puff
    [4.82, { curl: -0.2, meche: 0, d: { up: 13.4 } }], [4.92, { d: { up: 15.4 } }], [5.02, { d: { up: 13 }, lookX: 0, lookY: 0 }, 'yeux:heureux'],
    [5.3, null]] },
  /** His heart beats so hard that it punches his chest out, and at the third beat it escapes. He catches it, hugs it... then his hand gives it to you. */
  amour: { nom: 'Amour', groupe: 'emotions', temps: [
    [0, '~sec', { yaw: -0.42, x: 6, nod: 0.12, lookX: 0.9, rougir: 1, ecrit: '♥', encre: 'rose' }, 'yeux:normaux', 'bouche:ronde', { mains: { at: [2.6, -4.5, 13], vers: [-0.5, 1, 0], palm: 'arriere', doigts: 'ouverte', size: 1.2 } }],      // shy, but he keeps an eye on you
    ...boum(0.32, 1), [0.5, 'yeux:normaux'], ...boum(0.7, 2),
    [0.9, { chest: 0.1, bosse: [0.45, 0.45, 7], mains: { front: [14, 1.6, 7] } }, 'yeux:normaux', 'bouche:sourire'],      // nothing to see
    [1.22, { chest: -0.6, squash: -0.16 }, 'yeux:grands', 'bouche:ronde'], [1.32, 'yeux:coeurs'],
    [1.36, '~clac', { chest: 1.1, bosse: [3, 0.25, 12], bow: -0.4, nod: -0.25, x: 7, squash: 0.06, shake: 0.3, mains: { at: [12, 5, 1], vers: 'dehors', palm: 'avant', doigts: 'ecartee' } }, { fx: (P) => P3.FX.coeur(P, VOYAGE) }],      // it is out!
    [1.7, '~vif', { chest: -0.9, bosse: 0, bow: 0, nod: -0.1, squash: 0, x: 6, shake: 0, lookX: -0.6 }, 'yeux:grands'], [1.88, { d: { la: [6, -11, 14], vers: 'dedans' } }],
    [2.02, { lean: -0.16, long: 1.5, lookY: -0.6, g: { la: [-12.4, 1, 10], vers: 'haut', palm: 'avant' }, d: { la: [-5, -2, 14], vers: 'haut' } }],
    [2.24, '~sec', { lean: -0.28, long: 2.6, squash: 0.12, nod: -0.3, curl: 0.4, lookY: -0.9, mains: { up: 6 } }],      // he stretches after it
    [2.6, '~vif', 'face', { x: 2, lean: [0, 0.12, 1.3], tip: -0.2, long: 0, chest: 0, squash: -0.08, nod: 0.3, curl: 0, lookX: 0, lookY: 0, mains: { at: [8.6, -10.5, 14], vers: [-0.9, 0.5, 0], palm: 'arriere', doigts: 'ouverte' }, g: { up: -9 } }, 'yeux:heureux', 'bouche:sourire'],      // got you
    [3.64, '~sec', { yaw: 0, x: 6, lean: 0.08, tip: 0, nod: 0.12, squash: [0, 0.03, 2], g: { la: [-7, -14.4, 14], vers: [1, 0.1, 0.5], palm: [0, 1, 0.7], size: 1.9 }, d: 'dos' }, 'yeux:doux'],      // his heart on his hand
    [4.08, { lookX: 0.8, lookY: 0.4 }], [4.38, { lookX: 0, lookY: 0 }],
    [4.72, '~vif', { chest: 0.35, squash: 0, lean: 0, nod: -0.1, x: 3, jolt: [0, 70], g: { la: [-7, -11, 14] } }, 'visage:joie'],
    [5.08, '~normal', { chest: 0, x: 0, rougir: 0 }, 'mains:repos'],
    [5.4, null]] },
});
})(window.P3);
