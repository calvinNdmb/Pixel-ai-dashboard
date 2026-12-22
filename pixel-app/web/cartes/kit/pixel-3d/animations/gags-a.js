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
  /** He sees it, smiles at us, and only then understands: everything he owns leaves him. When his eyes come back in, they are out, like two light bulbs: his hands screw them in again. */
  choc: { nom: 'Choc', groupe: 'gags', temps: [
    [0, 'yeux:normaux', 'bouche:sourire', regard(-2), { yaw: -0.25, lookX: -1, lean: -0.24, tip: -0.2 }],      // something, over there
    [0.66, 'yeux:heureux', 'bouche:sourire', { yaw: 0.12, lookX: 0, lean: 0, tip: 0.08, ecrit: '!?', flow: -8 }],      // a polite smile: he has not understood yet
    [1.24, '~normal', 'droit', { squash: -0.26, curl: -0.6, yaw: 0.1, x: [0, 0.12, 5] }, bords(9.5, 7, { vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.2 })],      // it goes up in him: he shrinks under his two fists, and he is still smiling
    [1.62, '~sec', 'droit', { squash: 0.1, x: 0, jaw: 0.35, waist: 0.2, neck: -1, curl: 1.3, tirex: -3, tirey: 3, shake: 0.2 }, 'yeux:jaillis', { yeux: { w: 4, h: 5.4, pop: 4.5, by: 5, bx: 3 }, oeild: { bx: 5 } }, 'bouche:gouffre', { bouche: { w: 3.8, down: 5.6 } }, 'mains:leve+ecartee', both({ at: [16, -4, 2], size: 1.35 }), 'fx:anneau:10:18.5:1:0'],      // there: his eyes, his jaw, his cubes, everything leaves at once
    [1.78, { shake: 0, x: [0, 0.08, 5] }, both({ turn: [0, 0.06, 4] })],      // and it lasts
    [2.7, '~normal', 'droit', { x: 0, squash: -0.08, bow: 0.1, curl: -0.6, tirex: 0, tirey: 0, yaw: 0.36 }, 'yeux:grands', 'bouche:serree', 'mains:bas+molle', both({ at: [12.8, -8.4, 2], palm: 'arriere' })], [3, { yeux: { colour: 'eteint' } }],      // it all comes back in... and then his eyes go out
    [3.36, '~vif', 'droit', both({ at: [12.4, 3.2, 5], vers: 'dedans', palm: 'arriere', doigts: 'griffe', size: 1.2 })],      // his hands take hold of them...
    [3.66, both({ turn: 0.6 })], [3.88, both({ turn: -0.3 })], [4.08, both({ turn: 0.6 })],      // ... and screw them in
    [4.16, { oeilg: { colour: 'lime' } }], [4.34, 'g:repos', { d: { at: [15.4, 4, 4], doigts: 'index', turn: 0 } }],      // the first one comes on
    [4.78, { d: { at: [12.8, 4, 4] } }], [4.86, '~normal', 'yeux:normaux', 'bouche:sourire', { bouche: { w: 2.8, smile: 1.3 }, flow: 1, tip: 0.1 }, 'fx:etincelles:4:5:3'],      // a flick for the other: there
    [5.02, { d: { de: [1.4, 3, 0] } }, 'd:moufle'], [5.24, 'd:repos', { tip: 0 }],
    [5.72, null]] },
  /** The cubes he drops go out through the bottom of the picture and come back through the top. He dodges the second one... but not the third. */
  crepe: { nom: 'Crêpe', groupe: 'gags', temps: [
    [0, 'yeux:heureux', 'bouche:sourire', { flow: -8, lean: [0, 0.07, 1.2], sway: [0, 0.12, 1.2, 1] }], [0.3, 'fx:boucle:1', { pousse: { lobec: 40, squash: 1.5 } }],      // it leaves at the bottom...
    [0.9, '~vif', 'droit', { squash: -0.24, neck: -1.5 }, 'yeux:serres', 'bouche:serree', both({ de: [0.4, 2, 0] })],      // ... and toc, on his head
    [1.06, '~normal', { squash: 0, neck: 0 }, 'g:repos', { d: { at: [15, 9, 4], doigts: 'ouverte' } }],
    [1.24, '~vif', { d: { at: [[4, 1, 3], 12.4, 4], vers: 'dedans', palm: 'arriere', doigts: 'ouverte', size: 1.2 } }],      // he rubs it
    [1.6, 'yeux:grands', 'bouche:serree', { yeux: { pop: 1 }, nod: 0.14, lookY: 1.6, d: { out: 4 } }, 'fx:boucle:2:0:0.42'],      // here is another one that leaves...
    [2.06, { nod: -0.12, neck: 0.8, lookY: -1.6, curl: 0.7 }, 'd:leve+index', { d: { size: 1.3 } }],      // ... so it will come from up there: he has understood
    [2.36, '~clac', { yaw: -1.13, x: 3.8, wide: -0.5, squash: 0.06, curl: 0, nod: 0, neck: 0, lookY: 0, ombre: 0.4, coupe: { yaw: -0.614 } }, both({ at: [1.5, -6, 0], vers: 'bas', palm: 'avant', doigts: 'ouverte', size: 1 })],      // as thin as a ruler: the second one goes past his nose
    [2.9, '~sec', { yaw: 0.1, x: 0, wide: 0, ombre: 1, coupe: { yaw: 0.036 } }, 'yeux:mefiants', 'bouche:sourire', { bouche: { w: 2.6, smile: 1.4 } }, bords(11, -7.4, { doigts: 'poing', vers: [-1, -0.25, 0.1], palm: 'arriere', size: 1.2 }), both({ front: 11 })],
    [3.02, '~normal', 'bombe', { chest: 0.6 }], [3.4, { ombre: 1.5 }],      // so clever! (he does not see the shadow that grows under him)
    [3.86, 'fx:geant'],
    [3.87, '~clac', 'droit', 'crepe', { yaw: 0.436, pitch: 0.2, wide: -0.2, curl: 0, ombre: 1.2, raide: 1 }, 'yeux:grands', 'bouche:serree', { yeux: { garde: 0.7, dx: 5.6, pop: 1.4, w: 4, h: 4.6 } }],
    [3.92, { shake: 0.25 }, 'fx:eclats:10:1.2'], [4.06, { shake: 0 }],      // the third one
    [4.5, '~vif', both({ doigts: 'ouverte', out: [11.4, 0.5, 3] })], [4.8, '~sec', bords(14.5, -7.4, { doigts: 'ecartee' }), both({ front: 11 })],      // his hands are still on his hips; what is this?
    [5, { g: { la: [-13, -11, 11], doigts: 'pince', vers: 'dedans', palm: 'avant' }, d: { la: [14.5, 5, 9], doigts: 'ouverte' } }], [5.2, '~clac', { g: { la: [-8.8, -11, 11], doigts: 'index' } }], [5.25, 'fx:pichenette:geant'],      // one flick
    [5.42, '~vif', bords(14.4, -10, { front: 9, vers: 'haut', palm: 'avant', doigts: 'ouverte' })],      // and now, up!
    [5.5, '~lourd', 'yeux:fermes', 'bouche:bisou', { cheeks: 0.5, squash: -0.4, round: 0.5, pitch: 0, wide: -0.1 }],      // he blows himself up again, in one long breath
    [5.82, { squash: -0.06, round: 0.55, waist: 0.2, cheeks: 0.2, y: -5, wide: 0, curl: 0.4 }, bords(14.2, -13, { front: 9 })],
    [6.14, '~normal', 'droit', { y: 0, yaw: 0, pied: 0, ombre: 1, raide: 0, flow: 1 }, 'yeux:heureux', 'bouche:sourire', 'mains:repos'],      // as good as new
    [6.7, null]] },
  /** One breath too many: he is a balloon, held by his own hand. Two fingers slip... he flies away, meets the glass, and comes down as a tiny rag, in his own palm. One more breath, a small one, lifts him up, and he is himself again. */
  ballon: { nom: 'Ballon', groupe: 'gags', temps: [
    [0, '~vif', { chest: 0.45, belly: -0.3, bow: -0.12, y: 1, squash: 0.06, flow: -8 }, 'yeux:fermes', 'bouche:ronde', { bouche: { y: 1.4 } }, 'fx:aspire:bouche:0.35:10', { g: { la: [-11, -19, 5], vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 1.3 } }], [0.16, { g: { la: [-1.2, -19.4, 3] } }],      // he breathes in...
    [0.42, { round: 0.6, chest: 0.2, bow: 0, y: 2, flare: -0.5, cheeks: 0.4 }, { g: { doigts: 'pince' } }, 'fx:aspire:bouche:0.25:6'],      // ... again...
    [0.8, '~elastique', 'fx:avale', { round: 1.2, belly: -0.8, chest: 0, cheeks: 0, y: 3.4, yaw: 0.15, squash: 0, flare: -1, lobeg: -1.5, lobed: -1.5, lobec: 2.5, curl: 0.3 }, 'yeux:heureux', 'bouche:bisou', { g: { la: [0.6, -17, 3] } }],      // ... and once too often: he is a balloon, and proud of it
    [1.05, '~normal', { roll: [0, 0.08, 0.9], x: [0, 0.6, 0.9] }, 'd:leve+ouverte', { d: { at: [16, -4, 2], turn: [0, 0.4, 1.8] } }],
    [1.76, 'yeux:grands', 'bouche:ronde', { nod: 0.24, jolt: [0, 50], x: 0, roll: 0, lookY: 1.6, g: { up: -17.7 } }, 'fx:souffle:0.05:60'],      // his fingers slip
    [2.02, { jolt: [0, 60], g: { doigts: 'ouverte' }, d: { doigts: 'index', turn: [0, 0.3, 3] } }, 'fx:souffle:0.05:60'],
    [2.32, '~vif', 'droit', { x: 1.5, y: 6, roll: -0.7, size: 0.85, round: 0.6, lobeg: 0, lobed: 0, lobec: 0, squash: 0.24, yaw: 0, lookY: 0, ecrit: 'PFFT' }, { g: { doigts: 'ecartee' }, d: { la: [16, -18, 3], doigts: 'index', vers: 'haut', turn: 0 } }, 'fx:souffle:0.7'],      // gone!
    [2.56, { x: 5, y: 4, roll: -2.4, size: 0.78, round: 0.2 }], [2.8, { x: -5, y: -3, roll: -4.6, size: 0.72 }],      // one big loop, always the same way round
    [3.06, '~sec', { roule: -1, roll: 0, x: 1, y: 2, size: 1.22, yaw: 0.436, squash: -0.1, wide: 0.12, raide: 1, shake: 0.25, coupe: { roll: 0.2, yaw: 0.6, lean: 0, sway: 0 } }, 'yeux:enormes', 'bouche:langue', { yeux: { w: 4.5, h: 4.4, pop: 0 }, bouche: { w: 3.8 } }, bords(15, -20, { doigts: 'ecartee' })],      // smack, on the glass
    [3.22, { shake: 0 }], [3.36, '~lourd', { y: -1.5 }],      // he slides down a little
    [3.86, '~mou', { x: 4, y: 5, roll: 0.4, size: 0.76, wide: 0, squash: -0.1, yaw: 0, waist: 0.4, chest: -0.6, belly: -0.6, raide: 0 }, 'yeux:fermes', 'bouche:bouh', { g: { la: [-4, -17, 0], vers: 'dedans', palm: 'haut', doigts: 'ouverte', size: 1.5 }, d: { la: [16.5, -12, 4] } }, 'fx:souffle:0.3:14'],      // no more air: he falls like a dead leaf...
    [4.2, '~normal', { x: -2.6, y: 2, roll: -0.4, size: 0.66, zoom: 1.2, camy: -2.4, d: { la: [15, 1, 4] } }], [4.54, { x: 0.5, y: -3, roll: 0 }, { g: { la: [-2.5, -14, 0], vers: [-1, 0.1, 0], palm: [0, 1, 0.5], size: 1.8 } }],      // ... into his own palm
    [4.74, { y: -2.5, squash: -0.16, lean: 0.12, tip: 0.5, curl: -1.4, flare: 0.3, lobeg: 1.5, lobed: 1.5, waist: 0, chest: 0, belly: 0 }],
    [4.86, { d: { la: [[7, 1.2, 1.6], 6.6, 6], vers: [-1, -0.6, 0], palm: 'bas', doigts: 'index', size: 1.2 } }],      // there, there
    [5.42, '~mou', { y: 1.5, squash: 0.06, size: 0.74, chest: 0.5, bow: -0.14, tip: 0, curl: 0, flare: 0, lobeg: 0, lobed: 0, zoom: 1, camy: 0 }, 'yeux:grands', 'bouche:ronde', 'fx:aspire:bouche:0.4:12', { g: { la: [-2.5, -15, 0] }, d: { la: [14, 0, 4], vers: 'haut', palm: 'avant', doigts: 'ouverte' } }],      // one breath, a small one this time: it lifts him off the palm...
    [5.8, '~vif', { g: { la: [-12, -14, 4], vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 1.2 } }],
    [6.02, '~vif', 'droit', { size: 1.04, y: 0 }, 'yeux:heureux', 'bouche:grin', bords(14.4, 0, { vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 1.25 })],      // ... and he is just full enough
    [6.24, '~normal', { size: 1, flow: 1 }], [6.46, 'mains:repos'], [6.8, null]] },
  /** So impressed that his jaw falls on the floor. He puts it back, it falls again: so his hand winds it up with his curl, click by click, and one click too many. */
  machoire: { nom: 'Mâchoire', groupe: 'gags', temps: [
    [0, 'yeux:normaux', 'bouche:sourire', { bow: -0.06, y: 0.6, flow: -8 }], [0.45, { squash: 0.07, y: 1, bow: -0.1 }],      // what have you just done?
    [0.7, '~sec', { jaw: 0.76, waist: 0.32, shake: 0.2 }, 'yeux:grands', 'bouche:gouffre', { yeux: { dy: 1.1 }, bouche: { down: 12, y: -0.8 } }, 'fx:eclats:8'],      // his jaw is on the floor, the rest of him has not moved
    [0.88, '~normal', { shake: 0 }], [0.94, both({ de: [0.6, -1.5, 1] })],
    [1.2, 'fx:tapis:1.25'], [1.5, 'fx:vedette:0.95'], [1.72, { lookX: -1.6, lookY: 1, tip: -0.1 }],      // his tongue is a red carpet: here comes the star, and he follows it with his eyes
    [2.42, '~vif', { lookX: 0, lookY: 0, tip: 0 }, both({ at: [11.5, -11, 3], vers: 'bas', palm: 'dedans', doigts: 'ouverte', size: 1.2 })],
    [2.72, '~sec', { jaw: 0, waist: 0, squash: -0.08, y: 0 }, 'yeux:grands', 'bouche:serree', both({ at: [10.6, -8, 3], vers: [-1, 0.4, 0] })],      // he puts it back: clac
    [2.86, '~normal', { squash: 0, raide: 1 }], [3.04, both({ at: [15, -5, 3], vers: 'haut', palm: 'avant' }), { lookX: -1.6 }], [3.34, { lookX: 1.6 }],      // it holds...
    [3.6, '~sec', { jaw: 0.4, waist: 0.18, lookX: 0 }, 'yeux:mefiants', 'bouche:gouffre', { bouche: { w: 3.8, down: 7, y: -0.8 } }, both({ out: 17 })],      // ... no
    [4.02, '~vif', { g: { at: [7.6, 11, 3.4], vers: [-0.6, 1, 0], palm: 'arriere' }, d: { at: [9.5, 14, 2], vers: 'dedans', palm: 'avant', doigts: 'poing', size: 1.2 } }],
    [4.2, { tient: 'd', d: { at: [[9, 2.2, 2.2], [15, 2.2, 2.2, 1.57], 2] } }],      // he takes his curl, and winds it up:
    [4.4, '~sec', { jaw: 0.18, waist: 0.08, bouche: { down: 3.6 }, pousse: { tip: 1.5, squash: 1 } }, 'fx:etincelles:3:5.4:13'],      // click...
    [5, { jaw: 0, waist: 0, pousse: { tip: 1.5, squash: 1 } }, 'yeux:mefiants', 'bouche:serree', 'fx:etincelles:3:5.4:13'],      // ... click...
    [5.34, { jaw: -0.3, squash: -0.18, tient: 0, curl: 1.2 }, { d: { at: [12, 17, 2], doigts: 'ecartee' } }],      // ... and one click too many
    [5.8, '~normal', { jaw: 0, squash: 0.03, curl: 0, raide: 0 }, 'yeux:heureux', 'bouche:sourire', both({ at: [14.6, 1, 4], vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 1.2 })],      // there: as good as new
    [6.2, 'mains:repos', { squash: 0, flow: 1 }],
    [6.5, null]] },
});
})(window.P3);
