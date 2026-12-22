/* animations.js: everything he can do. An animation is a list of moments: [time in seconds, ...things]. The words are in poses.js, the numbers in
   pixel.js (BODILY, EYE, LIPS), the effects in effets.js. To add one: write it here, and its button appears by itself. LISEZ-MOI: README.md. */
((P3) => {
'use strict';
const both = (o) => ({ mains: o });
const pas = (k, s) => [k * 0.42, { lean: 0.24 * s, tip: -0.2 * s, sway: 0.3 * s, twist: 0.16 * s, squash: 0.05, step: 0.5, jolt: [0, 40], g: { de: [0.6, s > 0 ? 3.6 : -1.4, 0] }, d: { de: [0.6, s > 0 ? -1.4 : 3.6, 0] } }];
const bords = (x, y, o) => ({ g: { la: [-x, y, 4], ...o }, d: { la: [x, y, 4], ...o } });      // both hands, each on its side, at a fixed place in the picture
const surface = (y) => 0.1 + 0.8 * (y + 26) / 49;                       // "ecran", from the height in the room where the surface of the old screen must be (his hem is at -15.6, the top of his head at 15.7)
const ANIMATIONS = {
  fierte: { nom: 'Fierté', groupe: 'emotions', temps: [
    [0, 'expire', 'yeux:doux', 'bouche:serree', 'mains:molle'],
    [0.42, '~lourd', { chest: 0.42, belly: -0.3, bow: -0.08, nod: 0.05, squash: 0.06 }, 'yeux:serres', { mains: { at: [11, -5, 1.5] } }, 'mains:poing'],
    [0.78, { chest: 0.75, bow: -0.14, squash: 0.1 }, { cheeks: 0.35 }],
    [1.15, '~elastique', 'bombe', { chest: 1.12, cheeks: 0 }, 'visage:fier', 'mains:hanches+poing', { jolt: [0, 30], pousse: { chest: 4 } }],
    [1.75, 'd:pouces+pouce', 'fx:medaille:2.2'],
    [2.0, { chest: [1.15, 0.035, 7], tip: 0.1 }],
    [3.6, '~normal', 'droit', { squash: -0.1 }],
    [3.85, null]] },
  coucou: { nom: 'Coucou', groupe: 'gestes', temps: [[0, { lean: -0.14, tip: 0.14, minois: ['fier', 1.9] }, 'd:leve+ouverte', { d: { turn: [0, 0.5, 2.4] } }], [1.9, null]] },
  saute: { nom: 'Saute', groupe: 'gestes', temps: [[0, { squash: -0.2, flare: 0.32 }, both({ de: [-0.6, -1.8, 0] })], [0.2, { squash: 0.14, flare: -0.22, jolt: [0, 105], air: 1 }, both({ de: [1.2, 5.5, 0] })], [0.6, { squash: 0, flare: 0 }, both({ de: [1, 2.5, 0] })], [1, null]] },
  tourne: { nom: 'Tourne', groupe: 'gestes', temps: [[0, { tour: 1, flare: 0.16 }, both({ de: [2.6, 1.6, 0] })], [0.75, null]] },
  danse: { nom: 'Danse', groupe: 'gestes', temps: [[0, { minois: ['fier', 3.6] }], ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => pas(k, k % 2 ? -1 : 1)), [3.4, null]] },
  marche: { nom: 'Marche', groupe: 'gestes', temps: [[0, { x: -7.5, allure: 6.5, pas: 1, lean: -0.12, tip: -0.08 }], [1.5, { x: 7.5, lean: 0.12, tip: 0.08 }], [3.9, { x: 0, lean: -0.08, tip: -0.05 }], [5, null]] },
  secoue: { nom: 'Secoue', groupe: 'gestes', temps: [[0, { twist: 0.6, jolt: [40, 0], minois: ['surpris', 0.9] }], [0.15, { twist: -0.6, jolt: [-80, 0] }], [0.3, { twist: 0.6, jolt: [80, 0] }], [0.45, { twist: -0.6, jolt: [-80, 0] }], [0.6, { twist: 0, jolt: [40, 0] }], [0.9, null]] },
  atchoum: { nom: 'Atchoum', groupe: 'gestes', temps: [[0, { bow: -0.24, nod: -0.2, squash: 0.13 }, both({ de: [-2.6, 6, 1] })], [0.62, { bow: 0.46, nod: 0.3, squash: -0.2, flare: 0.3, minois: ['surpris', 0.5], pousse: { pitch: 4 } }, both({ de: [1.5, 1, 0] }), 'fx:bordures:0.3'], [0.9, { bow: 0, nod: 0, squash: 0, flare: 0 }], [1.3, null]] },
  entre: { nom: 'Entre', groupe: 'ecran', temps: [
    [0, 'face', { ecran: surface(-19.5), brouille: 0.3, lookY: 0.9, jolt: [0, 45] }, 'yeux:grands', 'bouche:ronde', both({ de: [1.4, 3, 0] })],      // an old screen lights up under him
    [0.9, 'yeux:normaux', 'bouche:coin', { lean: -0.12, tip: 0.2, lookY: 0.3, brouille: 0.1 }, { d: { at: [13.5, -9.5, 3], vers: 'bas', palm: 'dedans', doigts: 'index' } }],      // in there?
    [1.55, 'yeux:malins', 'bouche:grin', { lean: 0, tip: 0, lookY: 0 }],
    [1.85, { elan: 0.14, y: 7, squash: 0.22, flare: -0.2 }, 'mains:ciel+ouverte', 'visage:joie'],
    [2.2, '~sec', { y: -8.5, squash: -0.1, chest: 0.7, waist: 0.5, flare: 0.1, ecran: surface(-15.6), brouille: 0.6, shake: 0.35 }, 'yeux:enormes', 'bouche:dents', bords(13, -14.6, { doigts: 'ecartee', vers: 'dehors', palm: 'bas' }), 'fx:eclats:12'],      // he jumps in, and gets stuck at the belly
    [2.4, { shake: 0, brouille: 0.25 }], [2.7, '~normal', 'yeux:serres', { x: [0, 0.7, 4.5], lobeg: [0, 1.8, 3], lobec: [0, 1.6, 3, 2], lobed: [0, 1.8, 3, 4] }, bords(12.6, -14.4, { doigts: 'poing', vers: 'dehors', palm: 'bas' })],
    [2.95, { y: -10.4, squash: -0.14, chest: 0.9 }], [3.2, { y: -8, squash: 0.06 }, bords(8, 12, { doigts: 'ecartee', vers: [-1, 0.5, 0.2], palm: [-0.5, -1, 0.35], size: 1.25 })],
    [3.42, bords(6.5, 1)], [3.5, { y: -10.8, squash: -0.3, chest: 1 }, 'fx:sueur:1'], [3.78, { y: -7.8, squash: 0.1 }, bords(8.5, 12)],      // he pushes on his own head
    [3.98, bords(6.5, -0.5)], [4.06, { y: -11, squash: -0.38, chest: 1.1, shake: 0.2 }], [4.25, { shake: 0 }], [4.45, '~elastique', { y: -7.4, squash: 0.1, chest: 0.6, x: 0, lobeg: 0, lobec: 0, lobed: 0 }],
    [4.6, 'yeux:normaux', 'bouche:coin', 'mains:repos', { lookY: 0.7 }], [4.95, { lookY: 0 }],
    [5.2, '~lourd', { chest: 1.3, belly: -1, waist: 0.8, wide: -0.2, y: -6.2, squash: 0.16 }, 'yeux:fermes', 'bouche:siffle', bords(12.6, -14.2, { doigts: 'ouverte', vers: 'dehors', palm: 'bas' })],      // he holds his belly in
    [5.75, '~sec', { y: -50, squash: 0.5, brouille: 0.9, shake: 0.3 }, 'yeux:enormes', 'bouche:ronde', bords(11, -12.4, { doigts: 'ecartee', vers: 'haut', palm: 'avant', turn: [0, 0.45, 2.6] }), 'fx:eclats:18:1.4'], [5.95, { shake: 0, brouille: 0.3 }],      // pop! but his hands have stayed outside
    [6.55, { d: { la: [7, -50, 4], doigts: 'poing' } }, 'fx:eclats:3'], [6.75, { g: { la: [-7, -50, 4], doigts: 'poing' } }],
    [6.95, { ecran: 1, brouille: 1 }],
    [7.5, '~normal', 'face', { monde: '2d', brouille: 0.7, squash: 0, wide: 0, chest: 0, belly: 0, waist: 0, y: 0, coupe: { x: 0, y: 0, squash: 0, wide: 0, chest: 0, belly: 0, waist: 0, glitch: 13, mains: 1 }, glitch: 13 }, 'mains:repos', 'yeux:serres', 'bouche:serree'],      // inside, he comes together again, slice by slice
    [7.65, { glitch: 7, brouille: 0.4 }], [7.8, { glitch: 3 }], [7.95, { glitch: 1.2, brouille: 0.1 }], [8.1, { glitch: 0, brouille: 0, jolt: [0, 40] }, 'yeux:grands', 'bouche:ronde'],
    [8.5, 'g:leve+ouverte', { lookX: -0.9, lean: -0.1 }], [9.0, 'd:leve+ouverte', { lookX: 0.9, lean: 0.1 }],
    [9.5, { tour: 1, lookX: 0, lean: 0 }, 'mains:repos'], [10.2, 'visage:joie', 'd:leve+ouverte', { d: { turn: [0, 0.5, 2.4] } }],      // he is as flat as a drawing!
    [11.4, null]] },
  sort: { nom: 'Sort', temps: [
    [0, '~sec', { squash: -0.3, brouille: 0.6 }, 'yeux:enormes', 'bouche:ronde'],
    [0.16, '~vif', { monde: '3d', ecran: 0, y: 7, squash: 0.35, tour: 1, brouille: 0.9 }, both({ de: [2.5, 7, 1], doigts: 'ecartee' }), 'visage:joie', 'fx:eclats:14:1.2'],
    [0.62, '~elastique', { y: 0, squash: -0.16, brouille: 0 }, both({ de: [2, 1.5, 1] })], [0.85, { squash: 0 }],
    [1.15, null]] },
  'entre-calme': { nom: 'Dans l’écran', temps: [[0, { monde: '2d', coupe: { ecran: 1, yaw: 0 } }], [0.1, null]] },
  'sort-calme': { nom: 'Sort', temps: [[0, { monde: '3d', coupe: { ecran: 0, yaw: P3.YAW } }], [0.1, null]] },
  heure: { nom: 'Heure', groupe: 'gestes', temps: [[0, { bow: -0.1, nod: -0.08 }, 'fx:heure'], [4.5, null]] },
};
/* ---------- his moods ----------
   The face is the one drawn in pixels (yeux: rect, arc, heart, closed, wink; bouche: smile, big, o, small). tenue: how he holds himself, and what his
   relief face becomes just before it goes back to pixels. vie: how lively he is. signes: what is written on the cubes that fall. fx: [effect, every how many seconds]. */
const HUMEURS = {
  content: { nom: 'Content', yeux: 'rect', bouche: 'smile', joues: 1, vie: 1 },
  surpris: { nom: 'Surpris', yeux: 'rect', eh: 1.22, ew: 1.15, bouche: 'o', joues: 0.8, vie: 1.3, signes: '?!?!', tenue: [{ bow: -0.1, squash: 0.05, curl: 0.3 }, both({ de: [1.2, 3, 0] })] },
  fier: { nom: 'Fier', yeux: 'arc', bouche: 'big', joues: 1.1, vie: 1, signes: '★+1★', entree: 'fierte', tenue: [{ bow: -0.14, nod: -0.1, chest: 0.3 }, both({ de: [-1.2, -0.6, 0.6] })] },
  amoureux: { nom: 'Amoureux', yeux: 'heart', bouche: 'smile', joues: 1.4, vie: 1.5, signes: '♥', teinte: 'rose', fx: ['coeurs', 2.6, [2]], tenue: [{ lean: 0.1, tip: 0.16, sway: 0.12 }, both({ de: [-1.6, 1.2, 0.8] })] },
  dodo: { nom: 'Dodo', yeux: 'closed', bouche: 'small', joues: 0.8, vie: 0.45, signes: 'Z', teinte: 'nuit', fx: ['zzz', 3], tenue: [{ bow: 0.2, nod: 0.3, tip: 0.12, squash: -0.05, curl: -0.35 }, both({ de: [-0.6, -1.8, 0] })] },
  clin: { nom: 'Clin d’œil', yeux: 'wink', bouche: 'smile', joues: 1.1, vie: 1, signes: ';)', tenue: [{ tip: -0.16, lean: -0.05 }] },
};
Object.assign(P3, { ANIMATIONS, HUMEURS, both, bords, surface });
})(window.P3);
