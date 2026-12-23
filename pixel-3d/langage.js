/* langage.js: the language of his animations. An animation (animations.js) is a list of moments, written with the words of poses.js and with the numbers
   below; here all of it is read, checked, and turned into numbers for his springs (pixel.js). */
((P3) => {
'use strict';
const { FACE, TINTS, NATURAL } = P3;
const { TENUES, YEUX, BOUCHES, VISAGES, DOIGTS, PLACES, RESSORTS, COULEURS } = P3;

/* ---------- everything an animation can move ----------
   Each number is on a spring: [where it is at rest, stiffness, damping]. Nothing has a duration: an animation says where to go, the springs do the
   moving, so he overshoots and settles instead of sliding on rails. An animation gives a number, or [number, amplitude, times per second, shift] for
   something that shakes around it. */
const BODILY = {
  x: [0, 170, 0.5], y: [0, 170, 0.45], squash: [0, 260, 0.3], wide: [0, 220, 0.34], size: [1, 200, 0.42], yaw: [0, 110, 0.42], pitch: [0, 110, 0.45], roll: [0, 90, 0.35], pied: [0, 400, 1],      // where he is, squashed or stretched, how big, how turned; pied 1: he is squashed from his hem, not from his middle
  lean: [0, 95, 0.34], bow: [0, 95, 0.4], twist: [0, 80, 0.34], tip: [0, 110, 0.3], nod: [0, 110, 0.36], sway: [0, 52, 0.2], swish: [0, 52, 0.24], flare: [0, 110, 0.3], step: [0, 140, 0.5], lobeg: [0, 200, 0.22], lobec: [0, 200, 0.22], lobed: [0, 200, 0.22],      // the bends of his body
  curl: [0, 75, 0.15], meche: [0, 200, 0.22], tirex: [0, 210, 0.13], tirey: [0, 210, 0.13], prop: [0, 120, 0.7],      // the curl on his head
  chest: [0, 120, 0.3], belly: [0, 120, 0.3], cheeks: [0, 200, 0.34], round: [0, 110, 0.34], waist: [0, 130, 0.36], head: [0, 170, 0.3], neck: [0, 150, 0.3], long: [0, 150, 0.3], pend: [0, 200, 0.34], jaw: [0, 260, 0.36], bosse: [0, 260, 0.3], bossex: [0, 220, 0.7], bossey: [-4, 220, 0.7], jelly: [0, 160, 0.9], glitch: [0, 600, 1],      // its volumes
};
const OTHERS = {                                                      // these do not follow the "Ressort" setting: [rest, stiffness, damping]
  flood: [0, 60, 1], course: [0, 60, 0.9], zoom: [1, 150, 0.7], shake: [0, 300, 1], camx: [0, 120, 0.8], camy: [0, 120, 0.8], flow: [1, 160, 1], ombre: [1, 90, 1], rougir: [0, 50, 1],      // the colour that rises in him, his cubes that run, the camera, the speed of the cubes (0: they hang in the air, below 0: they run back up into him), his shadow, his cheeks that turn pink
  ecran: [0, 46, 1], brouille: [0, 120, 1],      // how far he has gone into the old screen (0: he is in 3D, 1: he is inside, in 2D; in between: the height of its surface), and how scrambled its picture is
  open: [1, 1400, 0.8], lookX: [0, 260, 0.7], lookY: [0, 260, 0.7], cheek: [1, 300, 0.35],
};
const EYE = { on: [0, 700, 1], w: [FACE.eyeW, 190, 0.62], h: [FACE.eyeH, 190, 0.62], pop: [0, 190, 0.5], ang: [0, 300, 0.6], arch: [0, 500, 0.8], chev: [0, 600, 0.9], squint: [0, 300, 0.7], roll: [0, 200, 0.5], bx: [0, 160, 0.25], by: [0, 160, 0.25], garde: [0, 300, 1], dx: [0, 300, 0.6], dy: [0, 300, 0.6], signOn: [0, 420, 0.6] };
const LIPS = { on: [0, 900, 1], x: [0, 300, 0.6], y: [0, 300, 0.6], w: [1.45, 190, 0.62], up: [0, 190, 0.62], down: [0, 180, 0.62], smile: [0.55, 180, 0.65], n: [2.4, 300, 1], teeth: [0, 400, 0.8], tongue: [0, 190, 0.35], wag: [0, 120, 0.2], wave: [0, 300, 0.9], lip: [0.27, 300, 0.7] };
const HAND1 = { round: 0, turn: 0, size: 1, out: null, up: null, front: null, dir: 'haut', palm: 'avant', len: null, curl: null, ang: null, libre: 0, rel: 0, fixe: 0 };      // libre 1: placed from the middle of him, whatever shape he has; rel 1: placed from where the hand is at rest; fixe 1: placed in the picture (he can move, turn or leave: the hand stays)
const OPEN = { len: [1, 1, 1, 1], curl: [0.2, 0.12, 0.06, 0.12], ang: NATURAL };

const CHANNELS = {};                                                  // the full names of the numbers of an eye, of the mouth or of a hand ("oeilg.pop"), built once: they are asked for on every picture
for (const part of ['oeilg', 'oeild', 'bouche', 'g', 'd']) { CHANNELS[part] = { sign: part + '.sign', colour: part + '.colour' }; for (const n in part === 'bouche' ? LIPS : part.length > 1 ? EYE : HAND1) CHANNELS[part][n] = part + '.' + n; }

/* ---------- from words to numbers ----------
   An animation is a list of moments: [time, ...things]. A thing is a word ("inspire", "yeux:jaillis", "d:leve+pouce", "fx:vapeur", "~sec"), or an
   object of numbers. Each moment changes only what it names; null puts everything back to rest. All of it is read once, when the page loads: a word
   that does not exist is reported at once, with the list of those that do. */
const ONCE = ['jolt', 'air', 'tour', 'roule', 'pousse', 'coupe', 'minois', 'monde', 'bascule', 'signale'];           // what happens once: a push, a jump, turns on himself (tour) or head over heels (roule), a kick to some springs, a cut (he is there at once), a pixel face for a while, the world he lives in from now on (monde: '2d' or '3d'), and the same without any way in or out: he is there in this very picture (bascule: '2d', '3d', or 'autre' for the other one); signale: 'attrape:d': the page is told this word, and where that hand is, or his mouth if no hand is named (onmoment)
const STATES = ['pas', 'allure', 'raide', 'gel', 'corps', 'tient', 'ecrit', 'encre'];        // what stays as it is, without a spring: pas 1: he walks; allure: the speed at which x moves; raide 1: no more breathing, bobbing or blinking; gel 1: everything of his stops dead; corps 0: his body cannot be seen, only his face and his hands; tient 'd' or 'g': that hand holds the tip of his curl, which stretches after it; ecrit, encre: what is written on the cubes that fall, and their colour
const BOTH = { yeux: ['oeilg', 'oeild'], mains: ['g', 'd'] };         // a word for both sides
const GROUPS = { oeilg: 'eye', oeild: 'eye', bouche: 'lips', g: 'hand', d: 'hand' };
const eyeRest = Object.fromEntries(Object.entries(EYE).filter(([k]) => k !== 'on' && k !== 'signOn').map(([k, v]) => [k, v[0]])), lipRest = Object.fromEntries(Object.entries(LIPS).filter(([k]) => k !== 'on' && k !== 'lip').map(([k, v]) => [k, v[0]]));
const pick = (table, word, what) => { if (Object.prototype.hasOwnProperty.call(table, word)) return table[word]; throw new Error(`${what} inconnu : « ${word} ». Il existe : ${Object.keys(table).join(', ')}`); };
const num = (v) => typeof v === 'number' && Number.isFinite(v), shakes = (v) => Array.isArray(v) && v.length > 2 && v.every(num), need = (ok, k, text) => { if (!ok) throw new Error(`« ${k} » : il faut ${text}`); };
const number = (k, v) => need(num(v) || shakes(v), k, 'un nombre, ou [milieu, amplitude, fois par seconde]');
const SPRINGS = { ...BODILY, ...OTHERS }; for (const part of ['oeilg', 'oeild', 'bouche']) for (const n in part === 'bouche' ? LIPS : EYE) SPRINGS[part + '.' + n] = 1;
const each = (k, v, table) => { for (const n in v) { pick(table, n, `${k} : ressort`); need(num(v[n]), `${k} ${n}`, 'un nombre'); } };
const CHECK = {                                                       // what is not a number on a spring is checked here: a wrong word or a wrong shape would only be seen, or break him, when he plays it
  jolt: (v) => need(Array.isArray(v) && v.length === 2 && v.every(num), 'jolt', 'deux nombres : [vers la droite, vers le haut]'), pousse: (v) => each('pousse', v, SPRINGS), coupe: (v) => each('coupe', v, { ...SPRINGS, mains: 1 }),
  minois: (v) => { need(Array.isArray(v) && num(v[1]), 'minois', '[humeur, secondes]'); pick(P3.HUMEURS, v[0], 'humeur'); }, monde: (v) => pick({ '2d': 1, '3d': 1 }, v, 'monde'), bascule: (v) => pick({ '2d': 1, '3d': 1, autre: 1 }, v, 'monde'), tient: (v) => v && pick({ g: 1, d: 1 }, v, 'main'),
};
const GROUPES = { gestes: 1, emotions: 1, gags: 1, attente: 1, doigt: 1, moments: 1, ecran: 1 };          // the tabs of the page (page.js)
class Moment {
  constructor(t) { this.t = t; this.set = {}; this.once = {}; this.clear = false; this.feel = null; this.elan = 0; this.fx = []; }
  add(it) {
    if (it === null) { this.clear = true; return this; }
    if (typeof it === 'string') return this.word(it);
    for (const k in it) this.give(k, it[k]);
    return this;
  }
  word(w) {
    if (w[0] === '~') { this.feel = pick(RESSORTS, w.slice(1), 'ressort'); return this; }
    const at = w.indexOf(':'); if (at < 0) { this.add(pick(TENUES, w, 'mot')); return this; }
    this.give(w.slice(0, at), w.slice(at + 1)); return this;
  }
  give(k, v) {
    if (BOTH[k]) { for (const one of BOTH[k]) this.give(one, v); return; }
    if (k === 'visage') { for (const w of pick(VISAGES, v, 'visage')) this.word(w); return; }
    if (k === 'fx') { for (const f of Array.isArray(v) ? v : [v]) { if (typeof f === 'function') { this.fx.push([f, []]); continue; } const [name, ...args] = f.split(':'); this.fx.push([pick(P3.FX, name, 'effet'), args]); } return; }
    if (k === 'elan') { this.elan = v; return; }
    if (GROUPS[k]) { this.part(k, GROUPS[k], v); return; }
    if (CHECK[k]) CHECK[k](v);
    if (ONCE.includes(k)) { this.once[k] = v; return; }
    if (k === 'allure' || k === 'pas') number(k, v); if (k === 'encre' && v) pick(P3.COLOURS, v, 'encre'); if (k === 'tient' && v) pick({ g: 1, d: 1 }, v, 'tient');
    if (STATES.includes(k)) { this.set[k] = v; return; }
    if (k === 'teinte') { pick(TINTS, v, 'teinte'); this.set.teinte = v; return; }
    if (!(k in BODILY) && !(k in OTHERS)) throw new Error(`« ${k} » n’est pas quelque chose qui bouge. Il existe : ${[...Object.keys(BODILY), ...Object.keys(OTHERS), 'yeux', 'oeilg', 'oeild', 'bouche', 'mains', 'g', 'd', 'visage', 'fx', 'elan', 'teinte', ...STATES, ...ONCE].join(', ')}`);
    number(k, v); this.set[k] = v;
  }
  part(k, kind, v) {                                                  // an eye, the mouth or a hand
    const put = (o) => { for (const n in o) this.set[k + '.' + n] = o[n]; };
    if (v === null || v === 'repos') { this.set[k] = null; return; }      // back to its pixels
    if (kind === 'hand') {
      if (typeof v === 'string') {
        for (const w of v.split('+')) {
          if (DOIGTS[w]) put({ round: 1, ...OPEN, ...DOIGTS[w] });
          else if (w === 'moufle') put({ round: 0 });
          else { const p = pick({ ...PLACES, ...DOIGTS, moufle: 1 }, w, 'main'); put({ turn: 0, size: 1, libre: 0, rel: 0, fixe: p.fixe ? 1 : 0, out: p.at[0], up: p.at[1], front: p.at[2], dir: p.up, palm: p.palm, ...(this.set[k + '.round'] === undefined ? { round: 1 } : {}) }); }
        }
        return;
      }
      const o = { ...v }; if (o.at) { [o.out, o.up, o.front] = o.at; o.rel = 0; o.fixe = 0; delete o.at; } if (o.de) { [o.out, o.up, o.front] = o.de; o.rel = 1; o.fixe = 0; delete o.de; } if (o.la) { [o.out, o.up, o.front = 2] = o.la; if (k === 'g') o.out = Array.isArray(o.out) ? [-o.out[0], -o.out[1], ...o.out.slice(2)] : -o.out; o.rel = 0; o.libre = 0; o.fixe = 1; delete o.la; } if (o.vers) { o.dir = o.vers; delete o.vers; } if (o.doigts) { const w = pick(DOIGTS, o.doigts, 'doigts'); delete o.doigts; for (const [n, d] of Object.entries({ round: 1, ...OPEN, ...w })) if (!(n in o)) o[n] = d; }      // what is written beside "doigts" wins over it
      for (const n in o) if (!(n in HAND1)) throw new Error(`main : « ${n} » n’existe pas. Il existe : at, de, la, vers, doigts, ${Object.keys(HAND1).join(', ')}`);
      for (const n of ['dir', 'palm']) if (typeof o[n] === 'string') pick(P3.WAYS, o[n], 'sens'); else if (o[n]) need(o[n].length === 3 && o[n].every(num), n, 'un mot ou trois nombres');
      for (const n of ['len', 'curl', 'ang']) if (o[n]) { if (num(o[n])) o[n] = [o[n], o[n], o[n], o[n]]; need(o[n].length === 4 && o[n].every((v) => num(v) || (n !== 'len' && shakes(v))), n, 'un nombre, ou quatre : un par doigt'); }
      for (const n of ['turn', 'size', 'out', 'up', 'front']) if (o[n] !== undefined && o[n] !== null) number(n, o[n]);
      put(o); return;
    }
    const table = kind === 'eye' ? YEUX : BOUCHES, all = kind === 'eye' ? EYE : LIPS;
    const o = typeof v === 'string' ? { ...(kind === 'eye' ? eyeRest : { ...lipRest, lip: 0.36 }), sign: undefined, colour: undefined, ...pick(table, v, kind === 'eye' ? 'œil' : 'bouche') } : v;
    for (const n in o) if (!(n in all) && n !== 'sign' && n !== 'colour') throw new Error(`${kind === 'eye' ? 'œil' : 'bouche'} : « ${n} » n’existe pas. Il existe : ${Object.keys(all).join(', ')}, sign, colour`);
    for (const n in o) if (n in all) number(k + '.' + n, o[n]);
    if (o.colour) pick(COULEURS, o.colour, 'couleur'); if (o.sign) pick(P3.SIGNS, o.sign, 'signe');
    for (const n in o) if (n in all) number(n, o[n]);
    put({ on: 1, ...o }); if (kind === 'eye' && 'sign' in o) this.set[k + '.signOn'] = o.sign ? 1 : 0;
  }
}
const first = (v) => (Array.isArray(v) ? v[0] : v);
/** Before a hand goes somewhere, it first goes a little the other way: that is where a movement takes its strength (only for an animation that is "souple"). */
function swingBack(list) {
  for (const k of ['g', 'd']) {
    let was = null, last = -9; for (const m of [...list]) {
      if (m.clear || m.set[k] === null) was = null; const n = (c) => m.set[`${k}.${c}`], moves = n('out') !== undefined || n('up') !== undefined; if (!moves) continue;
      const now = { out: first(n('out') === undefined && was ? was.out : n('out')), up: first(n('up') === undefined && was ? was.up : n('up')), fixe: n('fixe') === undefined && was ? was.fixe : n('fixe') || 0, rel: n('rel') === undefined && was ? was.rel : n('rel') || 0 };
      if (was && was.fixe === now.fixe && was.rel === now.rel && m.t - last > 0.34) {
        const dx = was.out - now.out, dy = was.up - now.up, far = Math.hypot(dx, dy), back = Math.min(1.7, far * 0.14); if (far > 3) { const p = new Moment(m.t - 0.15); p.set[`${k}.out`] = was.out + dx / far * back; p.set[`${k}.up`] = was.up + dy / far * back; list.push(p); }
      }
      was = now; last = m.t;
    }
  }
}
/** Reads an animation. A moment with "elan" is prepared just before: he first goes a little the other way (that is what makes a movement strong). */
function read(name, clip, o = {}) {
  const list = [], now = {};
  try {
    if (clip.monde) pick({ ecran: 1 }, clip.monde, 'monde'); if (clip.groupe) pick(GROUPES, clip.groupe, 'groupe'); if (clip.passe) pick({ '2d': 1, '3d': 1, autre: 1 }, clip.passe, 'passe'); if (clip.geste) pick(P3.GESTES, clip.geste, 'geste'); if (clip.attend !== undefined) need(num(clip.attend), 'attend', 'un nombre de secondes');
    for (const [t, ...things] of typeof clip.temps === 'function' ? clip.temps(o) : clip.temps) {      // a list, or a function of what was asked (play('tirelire', { pieces: 3 }))
      const m = new Moment(t); for (const it of things) m.add(it);
      if (m.elan) {
        const p = new Moment(Math.max(0, t - m.elan)); p.feel = m.feel;
        for (const k in m.set) if (BODILY[k] && k !== 'pied' && k !== 'size') { const a = now[k] !== undefined ? first(now[k]) : BODILY[k][0], b = first(m.set[k]); if (a !== b) p.set[k] = a + (a - b) * 0.38; }
        list.push(p);
      }
      if (m.clear) for (const k in now) delete now[k]; Object.assign(now, m.set); list.push(m);
    }
  } catch (e) { throw new Error(`Animation « ${name} » : ${e.message}`); }
  if (clip.souple) swingBack(list); list.sort((a, b) => a.t - b.t); if (!list.length || !list[list.length - 1].clear) throw new Error(`Animation « ${name} » : il manque le dernier temps [durée, null], qui le remet au repos.`);
  return { name, list, length: list[list.length - 1].t, screen: clip.monde === 'ecran', often: clip.souvent || 0, passe: clip.passe || null, geste: clip.geste || null, hold: clip.attend || 0, supple: !!clip.souple, make: typeof clip.temps === 'function', o };
}
const readPose = (things) => { const m = new Moment(0); for (const it of things || []) m.add(it); return m.set; };
Object.assign(P3, { BODILY, OTHERS, EYE, LIPS, HAND1, OPEN, CHANNELS, readAnimation: read, readPose, first });
})(window.P3);
