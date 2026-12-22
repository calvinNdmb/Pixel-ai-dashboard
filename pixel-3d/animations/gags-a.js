/* gags-a: four big cartoon takes. He understands one second late, his own cubes fall back on his head, he blows himself up, his jaw will not stay up. */
((P3) => {
'use strict';
const { both, bords, clamp, mix, YAW, PITCH, GROUND } = P3;
const regard = (x, y = 0) => ({ oeilg: { dx: -x, dy: y }, oeild: { dx: x, dy: y }, bouche: { y: y * 0.7 } });      // his whole face slides one way (to the right, upwards)
P3.effets({
  /** A cube leaves his hem and falls out of the picture; it comes back in through the top, right above: onto his head (touche = 1), or past him (0). wait: how long it is away. */
  boucle: (P, sign, touche = 1, wait = 0.04, size = 3.4) => {
    const { y0, y1 } = P.frameBox, h = P.onBody(-1.8, P3.Y0, 0).clone(), low = y0 - size / 2, back = 0.44 + +wait, hit = +touche;
    P.cubes.spawn(null, null, { life: back + (hit ? 0.12 : 0.6), sign, facing: true, path: (age) => {
      const y = age < 0.14 ? h.y + size * (0.5 - age / 0.14) : age < back ? mix(h.y - size / 2, low, Math.pow(clamp((age - 0.14) / 0.3, 0, 1), 2)) : mix(y1 + size / 2, hit ? P.onBody(-1.8, 14.4, 0).y + size / 2 : low, (age - back) / (hit ? 0.12 : 0.38));
      return [h.x, y, age < back ? -0.4 : 3, size];
    }, after: hit ? (b) => { b.v.set(26, 26, 6); b.max = 1.1; b.keep = 0.2; } : null });
  },
  /** A cube as big as he is falls on him, and stays there. */
  geant: (P, sign = '3', size = 17) => P.cubes.spawn(null, null, { life: 9, id: 'geant', sign, path: (age) => [0.4, Math.max(GROUND + 2.2 + size / 2, 34 - 640 * age), 1, size, [PITCH, YAW * 0.3, 0]] }),
  /** One flick: the cube that was sent under this name flies away. */
  pichenette: (P, id, vx = 170, vy = 26) => { for (const b of P.cubes.loose) if (b.on && b.id === id) { b.path = null; b.age = 0; b.max = 1.4; b.size = b.last; b.g = 20; b.v.set(+vx, +vy, 0); b.w.set(0, 0, -11); } },
  /** He has swallowed the cubes that hang under him: none is left outside, until "flow" is 1 again. */
  avale: (P) => P.cubes.trail.forEach((c, i) => { c.age = -0.1 - (i % 4) * 0.95; c.free = false; }),
  /** The air that leaves him by his hem: cubes thrown the other way, wherever his head points. */
  souffle: (P, seconds = 0.5, rate = 34) => { const speed = [0, 0, 0], q = P.group.rotation; P.cubes.stream({ seconds: +seconds, rate: +rate, speed, spread: 5, size: [1.1, 1.9], from: () => { speed[0] = 34 * Math.sin(q.z); speed[1] = -34 * Math.cos(q.z); return P.onBody(-1.7, P3.Y0, 0).clone(); }, o: { life: 0.55, g: 10, drag: 2, floor: false } }); },
  /** His tongue comes out of his mouth and unrolls on the floor, like a red carpet; at the end it is sucked in again. */
  tapis: (P, seconds = 1.2, n = 10) => {
    const lip = P.onBody(P3.FACE.axis, -10.5, 2.6).clone(), S = 2.7, low = GROUND + S / 2, at = (u) => [lip.x - (u < 2 ? u * 0.3 : (u - 1.7) * 2.1), u < 2 ? mix(lip.y, low, u / 2) : low, lip.z + Math.min(u, 2) * 1.5];
    for (let i = 0; i < +n; i++) P.cubes.spawn(null, null, { life: +seconds + 0.14, sign: '', colour: 'rose', path: (age) => {
      const last = i === n - 1, t = age - i / 30, home = clamp((age - seconds) / 0.12, 0, 1), u = Math.max(0, last ? Math.min(age * 30, i) : i) * (1 - home), [x, y, z] = at(u);      // the last one is the roll itself
      return [x, y + (last && t > 0 ? 3 * Math.sin(Math.PI * Math.min(1, t / 0.24)) : last ? 0.8 : 0), z, last ? mix(4.4, S, clamp(t / 0.2, 0, 1)) : t < 0 ? 0 : S * Math.min(1, t / 0.05), [PITCH, YAW * 0.2, last ? u * 0.9 : 0]];
    } });
  },
  /** A star on the red carpet: it hops to the edge of the picture, and turns once for the photographers. */
  vedette: (P, seconds = 0.95) => P.cubes.spawn(null, null, { life: +seconds, sign: '★', colour: 'or', after: 'tombe', path: (age, t) => {
    const X = [-1, -5, -9, -9, -14, P.frameBox.x0 - 5], k = Math.min(4.999, t * 5), i = Math.floor(k), q = k - i;
    return [mix(X[i], X[i + 1], q), GROUND + 5.2 + 3.6 * Math.sin(Math.PI * q), 9, 4.8, [PITCH, YAW * 0.4 + (i === 2 ? q * 2 * Math.PI : 0), i === 2 ? 0 : 0.25 * Math.cos(Math.PI * q)]];
  } }),
});
P3.animations({
  /** He sees it, smiles at us, and only then understands: everything he owns leaves him. His hands screw his eyes back in, like light bulbs. */
  choc: { nom: 'Choc', groupe: 'gags', temps: [
    [0, 'yeux:normaux', 'bouche:sourire', regard(-2), { yaw: -0.25, lookX: -1, lean: -0.24, tip: -0.2 }, { yeux: { w: 3, h: 5.4 } }],      // something, over there
    [0.36, 'yeux:heureux', { yaw: 0.12, lookX: 0, lean: 0, tip: 0.08 }],                   // a polite smile: he has not understood yet
    [0.8, 'yeux:normaux', 'bouche:serree', regard(-2), { yaw: -0.25, lookX: -1, lean: -0.24, tip: -0.2, ecrit: '!?', flow: -8 }],      // wait... what was that?
    [1.14, '~sec', 'droit', 'tasse', { squash: -0.42, curl: -0.8, x: [0, 0.25, 20], yaw: 0.1, lookX: 0 }, 'visage:effort', bords(9.5, 7, { vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.2 })],      // it goes up in him: he shrinks under his two fists
    [1.4, '~clac', 'droit', { squash: 0.14, x: 0 }, 'yeux:jaillis', { yeux: { w: 4.6, h: 6, pop: 7, by: 11.6, bx: 5 }, oeild: { bx: 9 }, coupe: { 'oeilg.chev': 0, 'oeild.chev': 0, 'oeilg.by': 8, 'oeild.by': 8, 'oeilg.pop': 5, 'oeild.pop': 5 } }],      // first his eyes...
    [1.46, 'bouche:gouffre', { bouche: { w: 5.8 }, squash: 0, jaw: 0.72, waist: 0.3, neck: -2 }],      // ... then his jaw...
    [1.52, 'mains:leve+ecartee', both({ at: [16, -4, 2], size: 1.35 }), { curl: 1.3, tirex: -5, tirey: 5, zoom: 1.03, shake: 0.4 }, 'fx:anneau:10:18.5:0.85:0'],      // ... then all the rest
    [1.66, { shake: 0, x: [0, 0.16, 19], oeilg: { w: [4.6, 0.7, 3], h: [6, 0.9, 3] }, oeild: { w: [4.6, 0.7, 3, 3.1], h: [6, 0.9, 3, 3.1] } }, both({ turn: [0, 0.12, 9] })],
    [2.36, '~normal', 'droit', { x: 0, squash: -0.1, bow: 0.12, curl: -0.7, tirex: 0, tirey: 0, zoom: 1, yaw: 0.36 }, 'bouche:ronde', { yeux: { w: 3.8, h: 5, pop: 4, by: -10, bx: [-0.8, 1.9, 3.2] } }, 'mains:bas+molle', both({ at: [12.8, -8.4, 2], palm: 'arriere' })],      // it all lets go: his eyes hang like two yo-yos, and knock together
    [2.97, '~vif', both({ at: [9.6, -6.5, 6], vers: 'dedans', palm: 'arriere', doigts: 'griffe', size: 1.2 })],
    [3.12, 'droit', both({ at: [12.4, 3.2, 5] }), { yeux: { by: 0, bx: 0, pop: 1.4, w: 4.4, h: 5.8 } }],
    [3.28, '~sec', { yeux: { colour: 'eteint' }, squash: -0.06 }],      // he puts them back: no light
    [3.42, both({ turn: 0.6 }), { yeux: { w: 5.8, h: 4.4 } }], [3.54, both({ turn: -0.4 })],
    [3.66, both({ turn: 0.6 }), { yeux: { w: 4.4, h: 5.8 } }], [3.77, both({ turn: -0.3 }), { oeilg: { colour: 'lime' } }],      // two quarter turns, and the first one comes on
    [3.96, 'g:repos', { d: { at: [15, 4, 4], doigts: 'index', turn: 0 } }],
    [4.1, { d: { at: [12.8, 4, 4] }, oeild: { colour: 'lime', w: 6, h: 7.4 } }, 'fx:etincelles:5:5:3'],      // a flick for the other
    [4.2, '~normal', 'yeux:normaux', 'bouche:dents', { bouche: { w: 3.4, y: -1.7 } }, 'g:repos', { d: { de: [1.4, 3, 0] } }, 'd:moufle', { flow: 1, tip: 0.1, squash: 0 }], [4.42, 'd:repos'],
    [4.72, null]] },
  /** The cubes he drops go out through the bottom of the picture and come back through the top. He dodges the second one... but not the third. */
  crepe: { nom: 'Crêpe', groupe: 'gags', temps: [
    [0, 'yeux:heureux', 'bouche:sourire', { flow: -8, lean: [0, 0.07, 1.2], sway: [0, 0.12, 1.2, 1] }], [0.26, 'fx:boucle:1', { pousse: { lobec: 40, squash: 1.5 } }],      // it leaves at the bottom...
    [0.85, '~sec', 'droit', { squash: -0.3, neck: -2, jolt: [0, -30], shake: 0.25, coupe: { 'oeilg.arch': 0, 'oeild.arch': 0, 'oeilg.chev': 1, 'oeild.chev': 1 } }, 'yeux:serres', 'bouche:tremble', both({ de: [0.4, 2, 0] })],      // ... and toc, on his head
    [0.97, '~normal', { squash: 0, neck: 0, shake: 0 }, 'g:repos', { d: { at: [15, 9, 4], doigts: 'ouverte' } }],
    [1.1, '~vif', { neck: 1.2, lookY: -1 }, 'yeux:grands', 'bouche:serree', regard(0, 1.8), { d: { at: [[4, 1.3, 5], 12.4, 4], vers: 'dedans', palm: 'arriere', doigts: 'ouverte', size: 1.2 } }],      // nobody up there
    [1.36, 'fx:boucle:2:0:0.3'], [1.5, { neck: 0, nod: 0.12, lookY: 1 }, regard(0, -1.4), { d: { out: 4 } }],      // but down there...
    [1.86, regard(0, 2), { nod: -0.1, lookY: -1, curl: 0.9 }, 'bouche:ronde', 'd:leve+index', { d: { size: 1.3 } }],      // he has understood
    [2.06, '~clac', { yaw: -1.13, x: 3.8, wide: -0.5, squash: 0.06, curl: 0, nod: 0, lookY: 0, ombre: 0.4, coupe: { yaw: -0.614 } }, 'bouche:serree', { yeux: { pop: 1.6, w: 2.4 } }, both({ at: [1.5, -6, 0], vers: 'bas', palm: 'avant', doigts: 'ouverte', size: 1 })],      // as thin as a ruler: the second one goes past his nose
    [2.18, '~sec', regard(0, -1.6), { yeux: { pop: 1.6 } }],
    [2.52, '~clac', { yaw: 0.1, x: 0, wide: 0, ombre: 1, coupe: { yaw: 0.036 } }, 'yeux:mefiants', 'bouche:sourire', { bouche: { w: 2.6, smile: 1.4, x: 1 } }, bords(11, -7.4, { doigts: 'poing', vers: [-1, -0.25, 0.1], palm: 'arriere', size: 1.2 }), both({ front: 11 })],
    [2.66, '~normal', 'bombe', { chest: 0.35, pousse: { chest: 2 } }], [2.9, { ombre: 1.5 }],      // so clever
    [3.14, { chest: 0.2 }, 'oeilg:grands', { oeilg: { dy: 2 } }, 'fx:goutte:0.4'], [3.3, 'fx:geant'],
    [3.31, '~clac', 'droit', 'crepe', { yaw: 0.436, pitch: 0.2, wide: -0.2, curl: 0, ombre: 1.2, raide: 1 }, 'yeux:grands', 'bouche:serree', { yeux: { garde: 0.7, dx: 5.6, pop: 1.4, w: 4, h: 4.6 } }],
    [3.36, { shake: 0.5 }, 'fx:eclats:14:1.2'],
    [3.5, { shake: 0 }], [3.56, { oeilg: { h: 0.6 } }], [3.66, { oeilg: { h: 4.6 }, oeild: { h: 0.6 } }], [3.76, { oeild: { h: 4.6 } }],
    [3.8, '~vif', both({ doigts: 'ouverte', out: [11.4, 0.9, 6] })], [4.06, '~sec', bords(14.5, -7.4, { doigts: 'ecartee' }), both({ front: 11 })],      // his hands are still on his hips; what is this?
    [4.2, { g: { la: [-13, -11, 11], doigts: 'pince', vers: 'dedans', palm: 'avant' }, d: { doigts: 'ouverte' } }], [4.28, '~clac', { g: { la: [-8.8, -11, 11], doigts: 'index' } }], [4.33, 'fx:pichenette:geant'],      // one flick
    [4.48, '~vif', { yeux: { h: 5.4 } }, bords(14.4, -10, { front: 9, vers: 'haut', palm: 'avant', doigts: 'ouverte' })],      // and now, up!
    [4.6, 'yeux:serres', 'bouche:bisou', { cheeks: [0.4, 0.3, 4.5], squash: -0.6, round: 0.5, pitch: 0, wide: -0.15 }],      // he blows himself up again: once...
    [4.76, { squash: -0.32, round: 0.8, y: -5, wide: -0.05 }],      // ... twice...
    [4.92, { squash: -0.1, round: 0.5, head: 0.4, waist: 0.3, cheeks: 0, y: -5, wide: 0, curl: 0.5, coupe: { 'oeilg.chev': 0, 'oeild.chev': 0 } }, bords(14.2, -14, { front: 9, doigts: 'ecartee' }), 'yeux:enormes', { yeux: { w: 3.6, h: 5.6 } }],      // ... and his head is there, a bit too full
    [5.42, '~vif', 'droit', { y: 0, yaw: 0, pied: 0, ombre: 1, raide: 0, flow: 1 }, 'yeux:normaux', 'bouche:sourire', 'mains:repos'],
    [5.74, null]] },
  /** One breath too many: he is a balloon, held by his own hand. Two fingers slip... and he comes down as a tiny rag, in his own palm. It throws him up in the air: one more breath on the way, a small one, and he is himself again. */
  ballon: { nom: 'Ballon', groupe: 'gags', temps: [
    [0, '~vif', { chest: 0.45, belly: -0.3, bow: -0.12, y: 1, squash: 0.06, flow: -8 }, 'yeux:fermes', 'bouche:ronde', { bouche: { y: 1.4 } }, 'fx:aspire:bouche:0.35:10', { g: { la: [-11, -19, 5], vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 1.3 } }], [0.14, { g: { la: [-1.2, -19.4, 3] } }],      // he breathes in...
    [0.32, { round: 0.6, chest: 0.2, bow: 0, y: 2, flare: -0.5, cheeks: 0.4 }, 'yeux:grands', { g: { doigts: 'pince' } }, 'fx:aspire:bouche:0.25:6'],      // ... again...
    [0.6, '~elastique', 'fx:avale', { round: 1.25, belly: -0.8, chest: 0, cheeks: 0, y: 3.4, yaw: 0.15, squash: 0, flare: -1, lobeg: -1.5, lobed: -1.5, lobec: 2.5, curl: 0.3 }, 'yeux:petits', 'bouche:bisou', { yeux: { w: 2, h: 3 }, g: { la: [0.6, -17, 3] } }],      // ... and once too often
    [0.85, '~normal', { roll: [0, 0.1, 1.3], x: [0, 0.7, 1.3] }, 'd:leve+ouverte', { d: { at: [16, -4, 2], turn: [0, 0.5, 2.4] } }, regard(-1)], [1.06, regard(1)], [1.24, regard(0), 'yeux:heureux'],      // proud, like at the fair
    [1.5, 'yeux:grands', regard(0, -1.4), { nod: 0.3, jolt: [0, 55], x: [0, 0.2, 18], roll: 0 }, { g: { up: -17.7 } }, 'fx:souffle:0.05:60'],      // his fingers slip
    [1.68, { jolt: [0, 70], g: { doigts: 'ouverte' }, d: { doigts: 'index', turn: [0, 0.6, 5] } }, 'yeux:enormes', { yeux: { w: 4, h: 5.6, dy: -1 } }, 'fx:souffle:0.05:60'],
    [1.9, '~vif', 'droit', { x: -3.5, y: 6, roll: 1.2, size: 0.85, round: 0.6, lobeg: 0, lobed: 0, lobec: 0, squash: 0.3, yaw: 0, ecrit: 'PFFT' }, 'yeux:serres', 'bouche:langue', { g: { doigts: 'ecartee' }, d: { la: [15, -9, 3], doigts: 'index', vers: 'haut', turn: 0 } }, 'fx:souffle:0.55'],      // gone!
    [2.02, { x: 6, y: 8, roll: -1.4, size: 0.8, round: 0.3 }], [2.14, { x: 8, y: -5, roll: -3.1, size: 0.75, round: 0 }], [2.26, { x: -7, y: -6, roll: -4.6, size: 0.7 }], [2.37, { x: -4, y: 4, roll: -6 }],
    [2.47, '~clac', { roule: -1, roll: 0, x: 1, y: 2, size: 1.26, yaw: 0.436, squash: -0.1, wide: 0.12, raide: 1, shake: 0.5, coupe: { x: 1, y: 2, roll: 0, yaw: 0.686, lean: 0, sway: 0 } }, 'yeux:enormes', { yeux: { w: 6, h: 4.6, pop: 0 }, bouche: { w: 4.4, tongue: 5 } }, bords(15, -20, { doigts: 'ecartee' })],      // smack, on the glass
    [2.62, { shake: 0 }], [2.68, '~lourd', { y: -1 }],
    [2.86, '~vif', { x: -7, y: 8, roll: 0.9, size: 0.66, wide: 0, squash: 0.3, yaw: 0, raide: 0 }, { yeux: { sign: 'spirale', w: 5, h: 5 } }, { g: { doigts: 'molle' }, d: { doigts: 'index' } }, 'fx:souffle:0.4:18'],      // off again, dizzy
    [2.98, { x: 8, y: 5, roll: -1.8, size: 0.65 }], [3.09, { x: -4, y: -4, roll: -4, size: 0.63 }], [3.2, { x: 1, y: 9, roll: -6.28, size: 0.62 }],
    [3.32, '~normal', { squash: -0.1, waist: 0.4, chest: -0.6, belly: -0.6, roule: -1, roll: 0 }, 'yeux:fermes', { bouche: { smile: -0.6 }, g: { la: [-4, -17, 0], vers: 'dedans', palm: 'haut', doigts: 'ouverte', size: 1.5 }, d: { la: [14, 3, 4] } }],      // no more air
    [3.44, { x: 5, y: 7, roll: 0.5 }], [3.62, { x: -4, y: 3, roll: -0.5, zoom: 1.28, camy: -3 }], [3.8, { x: 0.5, y: -3, roll: 0 }, { g: { la: [-2.5, -14, 0], vers: [-1, 0.1, 0], palm: [0, 1, 0.5], size: 1.8 } }],      // he falls like a dead leaf
    [3.98, { y: -2.5, squash: -0.16, lean: 0.12, tip: 0.5, curl: -1.4, flare: 0.3, lobeg: 1.5, lobed: 1.5, waist: 0, chest: 0, belly: 0 }, 'bouche:bouh'],
    [4.08, { d: { la: [[7, 1.6, 1.6], 6.6, 6], vers: [-1, -0.6, 0], palm: 'bas', doigts: 'index', size: 1.2 } }], [4.12, 'oeild:tristes'], [4.2, 'oeilg:tristes'],      // there, there
    [4.6, '~vif', { y: -5, squash: -0.32, tip: 0 }, 'yeux:grands', { g: { la: [-2.5, -16.5, 0] }, d: { la: [11.6, 3, 4], vers: 'haut', palm: 'avant', doigts: 'ouverte' } }],      // the palm goes down...
    [4.76, '~sec', 'droit', { y: 5.5, squash: 0.24, size: 0.68, lobeg: 0, lobed: 0, zoom: 1, camy: 0 }, 'bouche:ronde', { g: { la: [-2.5, -8, 0] } }],      // ... and hop, it throws him up
    [4.92, '~vif', { squash: 0.08, chest: 0.4, bow: -0.16 }, 'yeux:fermes', { bouche: { y: 1.2 } }, 'fx:aspire:bouche:0.2:10', { g: { la: [-12, -14, 4], vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 1.2 } }],      // one breath up there, a small one this time...
    [5.12, '~sec', 'droit', { size: 1.1, y: 0, pousse: { squash: 3, curl: 6 } }, 'visage:joie', bords(14.4, 3, { vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.3 })],      // ... and he is just full enough
    [5.34, { size: 1, flow: 1 }], [5.56, '~normal', 'mains:repos'], [5.8, null]] },
  /** So impressed that his jaw falls on the floor. He puts it back, it falls again: so his hand winds it up with his curl, click by click, and one click too many. */
  machoire: { nom: 'Mâchoire', groupe: 'gags', temps: [
    [0, 'yeux:normaux', 'bouche:sourire', { bow: -0.06, y: 0.6, flow: -8 }], [0.14, { yeux: { w: 2.8, h: 4.8 } }], [0.26, 'bouche:serree', { yeux: { w: 3.4, h: 5.6 } }],      // what have you just done?
    [0.42, { squash: 0.09, y: 1 }, 'yeux:mefiants', 'bouche:bisou'],
    [0.6, '~clac', { jaw: 0.76, waist: 0.32, shake: 0.4, coupe: { 'bouche.down': 7, 'bouche.w': 4 } }, 'yeux:enormes', 'bouche:gouffre', { bouche: { down: 13, y: -0.4 } }, 'fx:eclats:8'],      // his jaw is on the floor, the rest of him has not moved
    [0.74, '~normal', { shake: 0 }], [0.8, both({ de: [0.6, -1.5, 1] })],
    [0.95, 'fx:tapis:1.2'], [1.24, 'fx:vedette:0.95'], [1.5, { oeilg: { dx: 1.5, dy: 1 }, oeild: { dx: -1.5, dy: 1 } }],      // his tongue is a red carpet: here comes the star
    [1.72, { oeilg: { dx: 2.2, dy: -0.4 }, oeild: { dx: -2.2, dy: -0.4 } }],      // he follows it with his eyes
    [2.05, '~vif', { yeux: { dx: 0, dy: 1.6 } }, both({ at: [11.5, -11, 3], vers: 'bas', palm: 'dedans', doigts: 'ouverte', size: 1.2 })],
    [2.28, '~sec', { jaw: 0, waist: 0, squash: -0.1, y: 0 }, 'bouche:dents', 'yeux:grands', both({ at: [10.6, -8, 3], vers: [-1, 0.4, 0] })],      // he puts it back: clac
    [2.38, '~normal', { squash: 0, raide: 1 }, 'bouche:serree'],
    [2.52, both({ at: [15, -5, 3], vers: 'haut', palm: 'avant' }), regard(-1.3)], [2.76, regard(1.3)],      // it holds...
    [3, '~clac', { jaw: 0.72, waist: 0.32, shake: 0.3, coupe: { 'bouche.down': 7, 'bouche.w': 4 } }, 'yeux:mefiants', 'bouche:gouffre', { bouche: { down: 13, y: -0.8 } }, both({ out: 19 }), 'fx:eclats:4'], [3.12, { shake: 0 }],      // ... no
    [3.42, '~sec', { g: { at: [7.6, 11, 3.4], vers: [-0.6, 1, 0], palm: 'arriere' }, d: { at: [9, 18, 2], vers: 'dedans', palm: 'avant', doigts: 'poing', size: 1.2 } }],
    [3.6, { tient: 'd', d: { at: [[9, 3, 4], [16, 3, 4, 1.57], 2] } }],
    ...[2, 1, 0].map((k, i) => [3.66 + i * 0.25, '~clac', { jaw: 0.24 * k, waist: 0.1 * k, bouche: { down: 0.4 + 4.2 * k }, pousse: { tip: 2, squash: 1.5 } }, 'fx:etincelles:3:5.4:13']),      // he winds it up, notch by notch
    [4.4, { jaw: -0.35, squash: -0.18, tient: 0, curl: 1.4 }, 'yeux:serres', 'bouche:bouh', { d: { at: [12, 17, 2], doigts: 'ecartee' } }],      // one notch too many
    [4.8, '~normal', { jaw: 0, squash: 0.04, curl: 0, raide: 0 }, 'yeux:heureux', 'bouche:sourire', both({ at: [14.6, 1, 4], vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 1.2 }), { d: { out: 16.8 } }],      // there: as good as new
    [5.24, 'mains:repos', { squash: 0, flow: 1 }],
    [5.5, null]] },
});
})(window.P3);
