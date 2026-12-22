/* poses.js: the words he understands. An animation (animations.js) is written with these words: "yeux:jaillis", "bouche:cri",
   "d:leve+pouce"... To teach him a new face, a new hand or a new way of standing, add a line to one of these tables. */
((P3) => {
'use strict';

/* ---------- how he holds himself ----------
   Only what a line names is changed; "droit" straightens his body, and leaves him where he is (x, y, yaw, size, pied, pend, lobes, meche). The numbers are the ones of the rig (corps.js):
   angles in radians (lean: to the side, bow and nod: + is forwards, twist), volumes where 1 is already a big cartoon effect. */
const TENUES = {
  droit: { lean: 0, bow: 0, twist: 0, tip: 0, nod: 0, sway: 0, swish: 0, flare: 0, curl: 0, chest: 0, belly: 0, cheeks: 0, round: 0, waist: 0, head: 0, neck: 0, long: 0, jaw: 0, jelly: 0, squash: 0, wide: 0, roll: 0, pitch: 0 },
  inspire: { chest: 0.45, belly: -0.35, bow: -0.14, nod: -0.12, squash: 0.08, curl: 0.2 },                       // he breathes in
  expire: { chest: -0.3, belly: 0.2, bow: 0.2, nod: 0.16, squash: -0.08, curl: -0.3 },                           // he breathes out
  bombe: { chest: 1, belly: -0.45, waist: 0.12, bow: -0.2, nod: -0.16, squash: 0.06, curl: 0.35 },               // chest out
  tasse: { squash: -0.24, flare: 0.3, bow: 0.12, curl: -0.3 },                                                   // squashed, about to spring
  etire: { squash: 0.3, flare: -0.25, waist: 0.12, curl: 0.5 },                                                  // stretched upwards
  recule: { bow: -0.34, nod: -0.24, lean: 0, squash: 0.05, curl: 0.4 },                                          // leaning back
  avance: { bow: 0.34, nod: -0.05, curl: -0.3 },                                                                 // leaning towards us
  penche: { lean: 0.3, tip: 0.18, sway: 0.2 },                                                                   // to the right of the screen
  affaisse: { bow: 0.34, nod: 0.42, squash: -0.16, chest: -0.35, belly: 0.3, curl: -0.7 },                       // sad, everything hangs
  crepe: { squash: -0.91, pied: 1, y: -6.9, pitch: 0.16, flare: 0, bow: 0, nod: 0, lean: 0 },                                 // flat on the floor
  face: { yaw: 0.436 },                                                                                          // turned straight towards us
  profil: { yaw: -0.75 },
  dos: { yaw: Math.PI + 0.3 },
};

/* ---------- his eyes ----------
   w, h: size (at rest 1.85 by 3.66). pop: how far they come out of his head. ang: + angry, - sad. arch: a happy arc. chev: tight, > and <.
   squint: the lower lid. dx, dy: moved outwards, upwards. bx, by: which way the stalk bends. sign: coeur, etoile, croix or spirale. colour: a name of COULEURS. */
const YEUX = {
  normaux: { w: 2.3, h: 4 },
  grands: { w: 3, h: 4.8, pop: 0.3, dy: 0.3 },
  enormes: { w: 4.1, h: 6.2, pop: 0.7, dy: 0.9 },
  jaillis: { w: 4.1, h: 5.9, pop: 5, dy: 0.6, dx: 0.3, by: 0.5 },
  petits: { w: 1, h: 1.5 },
  heureux: { w: 3.7, h: 2.8, arch: 1 },
  serres: { w: 2.2, h: 3.4, chev: 1 },
  fermes: { w: 3.2, h: 0.62, dy: -0.7 },
  doux: { w: 2.9, h: 3, ang: -0.3, squint: 0.2, dy: -0.2 },
  tristes: { w: 2.8, h: 4.1, ang: -0.65, dy: -0.2 },
  colere: { w: 3.1, h: 4.2, ang: 0.7, squint: 0.15 },
  mefiants: { w: 3.3, h: 1.4, dy: -0.2 },
  malins: { w: 3.3, h: 3, ang: 0.45, squint: 0.35 },
  coeurs: { w: 4.4, h: 4.4, sign: 'coeur', colour: 'rose', pop: 0.4 },
  etoiles: { w: 4.3, h: 4.3, sign: 'etoile', colour: 'or', pop: 0.4 },
  croix: { w: 3.7, h: 3.7, sign: 'croix' },
};

/* ---------- his mouth ----------
   w: half its width. up, down: how far it opens. smile: + the corners go up, - they go down. n: 2 is round, 6 is square.
   teeth: 1 the top row, 2 both. tongue: up to 1 inside, more and it hangs out. wave: closed lips that tremble. lip: how thick. x, y: moved. */
const BOUCHES = {
  sourire: { w: 2.1, smile: 0.95 },
  grin: { w: 3, up: 0.2, down: 1.5, smile: 1.35, teeth: 1, n: 2.6, y: -0.6 },
  rire: { w: 3.1, up: 0.3, down: 3.3, smile: 1.3, teeth: 1, tongue: 0.9, n: 2.3, y: -0.6 },
  bouh: { w: 2.4, smile: -1.1 },
  pleure: { w: 3.5, up: 1.3, down: 2.2, smile: -1.2, teeth: 0, tongue: 0.8, n: 2.4, y: -1 },
  ronde: { w: 1.5, up: 1.6, down: 1.9, n: 2, y: -0.8 },
  cri: { w: 3.2, up: 1, down: 5.6, n: 2.5, teeth: 1, tongue: 0.9, smile: -0.2 },
  gouffre: { w: 4.2, up: 1.1, down: 7.5, n: 3, teeth: 1, tongue: 1, smile: -0.2 },
  dents: { w: 3.8, up: 1, down: 1.2, n: 6, teeth: 2, y: -0.6 },
  rage: { w: 4.1, up: 1.2, down: 2, n: 5, teeth: 2, smile: -0.7, y: -0.6 },
  serree: { w: 1.5, smile: 0, lip: 0.4 },
  tremble: { w: 2.9, smile: -0.3, wave: 0.3 },
  bisou: { w: 0.75, up: 0.7, down: 0.7, n: 2, lip: 0.72, y: -0.5 },
  siffle: { w: 0.6, up: 0.6, down: 0.6, n: 2, lip: 0.45, y: -0.5 },
  langue: { w: 2.9, up: 0.1, down: 2.1, smile: 1, tongue: 4.2, n: 2.3 },
  bave: { w: 2.8, up: 0.6, down: 4, smile: 0.3, tongue: 5.5, teeth: 0.7, n: 2.2 },
  baille: { w: 2.7, up: 1.8, down: 5.2, n: 2, tongue: 0.9, y: -0.4 },
  coin: { w: 2, smile: 0.4, x: 1.4 },
};
/* The whole face in one word. */
const VISAGES = {
  joie: ['yeux:heureux', 'bouche:rire'], fier: ['yeux:heureux', 'bouche:grin'], doux: ['yeux:doux', 'bouche:sourire'], choc: ['yeux:enormes', 'bouche:ronde'], stupeur: ['yeux:jaillis', 'bouche:gouffre'],
  peur: ['yeux:petits', 'bouche:tremble'], triste: ['yeux:tristes', 'bouche:bouh'], pleurs: ['yeux:serres', 'bouche:pleure'], colere: ['yeux:colere', 'bouche:rage'], effort: ['yeux:serres', 'bouche:dents'],
  mefiant: ['yeux:mefiants', 'bouche:serree'], malin: ['yeux:malins', 'bouche:grin'], amour: ['yeux:coeurs', 'bouche:rire'], ko: ['yeux:croix', 'bouche:langue'], pense: ['yeux:grands', 'bouche:coin'],
};

/* ---------- his fingers: thumb, index, middle, little ----------
   len: how long (1 = whole, 0 = none). curl: how folded, in radians. ang: the angle from the axis of the hand, in degrees. */
const DOIGTS = {
  ouverte: { curl: [0.2, 0.12, 0.06, 0.12], ang: [58, 9, 0, -9] },
  ecartee: { len: [1.1, 1.1, 1.1, 1.1], curl: [0, 0, 0, 0], ang: [72, 24, 0, -24] },
  molle: { curl: [0.5, 0.9, 0.9, 0.9], ang: [40, 6, 0, -6] },
  poing: { curl: [2.2, 3.9, 3.9, 3.9], ang: [58, 4, 0, -4] },
  pouce: { len: [1.25, 1, 1, 1], curl: [-0.2, 3.9, 3.9, 3.9], ang: [92, 4, 0, -4] },
  index: { len: [1, 1.25, 1, 1], curl: [2.2, 0, 3.9, 3.9], ang: [58, 4, 0, -4] },
  deux: { curl: [2.2, 0, 0, 3.9], ang: [58, 17, -14, -9] },
  trois: { curl: [2.2, 0, 0, 0], ang: [58, 18, 0, -18] },
  quatre: { len: [1.1, 1.1, 1.1, 1.1], curl: [0, 0, 0, 0], ang: [72, 24, 0, -24] },
  griffe: { curl: [1.1, 1.9, 1.9, 1.9], ang: [66, 16, 0, -16] },
  pince: { curl: [1.3, 1.5, 3.4, 3.7], ang: [50, 6, 0, -6] },
};
/* ---------- where his hands go ----------
   at: [out, up, front]: how far from his axis on its own side, how high, how far in front of him. up: where the fingers point,
   palm: where the palm looks (haut, bas, dehors, dedans, avant, arriere, or three numbers in the same order as at). */
const PLACES = {
  hanches: { at: [12.2, -7.6, 1.6], up: [-1, -0.25, 0.1], palm: 'arriere' },
  leve: { at: [14, 9.5, 1.5], up: 'haut', palm: 'avant' },
  ciel: { at: [10, 18.2, 1], up: 'haut', palm: 'avant' },
  cote: { at: [15.2, 0, 1], up: 'dehors', palm: 'avant' },
  bas: { at: [14, -11, 0.5], up: 'bas', palm: 'dedans' },
  devant: { at: [6.4, -4.5, 5], up: 'haut', palm: 'avant' },
  vers: { at: [8, -2, 7], up: 'avant', palm: 'bas' },
  bouche: { at: [2.7, -0.6, 3.4], up: [-0.75, 1, 0], palm: 'arriere' },
  joues: { at: [8.2, 0.4, 3], up: [-0.25, 1, 0], palm: 'arriere' },
  yeux: { at: [4.9, 3.2, 3.6], up: [-0.2, 1, 0], palm: 'arriere' },
  tete: { at: [9.6, 11.6, 1.6], up: [-0.8, 1, 0], palm: 'arriere' },
  coeur: { at: [2.6, -5.4, 3.6], up: [-0.5, 1, 0], palm: 'arriere' },
  menton: { at: [2, -3.2, 3.4], up: [-0.6, 1, 0], palm: 'arriere' },
  front: { at: [5.4, 8.4, 3.4], up: 'dedans', palm: 'bas' },
  oreille: { at: [12.6, 5.2, 1.4], up: 'haut', palm: 'dedans' },
  dos: { at: [8.5, -7.5, -4.2], up: 'dedans', palm: 'avant' },
  pouces: { at: [11.4, -3.2, 4.2], up: 'dehors', palm: 'avant' },
};

/* ---------- how the springs feel during a moment ---------- (stiffness, damping) */
const RESSORTS = { normal: [1, 1], sec: [4.5, 1.9], vif: [2.4, 1.15], mou: [0.4, 0.6], elastique: [1.25, 0.42], lourd: [0.45, 2.3], clac: [14, 2.2] };

const COULEURS = { lime: P3.LIME, rose: P3.ROSE, or: '#ffc21f', rouge: '#ff4a35', bleu: '#58c4ff', eteint: '#80a02c' };
Object.assign(P3, { TENUES, YEUX, BOUCHES, VISAGES, DOIGTS, PLACES, RESSORTS, COULEURS });
})(window.P3);
