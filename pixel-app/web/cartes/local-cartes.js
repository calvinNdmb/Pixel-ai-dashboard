/* Cartes 3D sans Pi: what the server does for the new page (pixel/cartes.py), done here, on the phone. Loaded after
   lab/demo-hub.js and local.js: it adds the actions cartes.* to the in-page hub, the state S.cartes, his purse
   (S.boutique.pieces: like the server, only his coins; the old shop stays retired), sys.bright {to}. S.cartes and S.boutique
   are kept by local.js like the rest of his state. There is no alarm without the Pi (no reveil.* here).
   Without window.PIXEL_LOCAL this file does nothing. */
(() => {
const L = window.PixelLocal; if (!L) return;
const hub = window.PixelHub, S = hub.S, H = hub.local, A = H.A;
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/* ---------- the articles: the free ones, and the price of the others ---------- */
const PRIX = { skins: { corail: 60, ocean: 60, rose: 80, nuit: 100 }, themes: { poche: 120, bonbon: 150, neon: 200 }, habits: { noeud: 40, bonnet: 60, helice: 120, sorcier: 150, couronne: 300 } };
const GRATUIT = { skins: ['violet', 'menthe', 'mangue', 'retro'], themes: ['prune', 'ocean', 'retro'], habits: [] };
const SKIN_DU_THEME = { prune: 'violet', ocean: 'mangue', poche: 'retro', bonbon: 'rose', neon: 'nuit', retro: 'retro' };   // cartes.py
const METTRE = { skins: 'skin', themes: 'theme', habits: 'habit' };
const START = 20, MAX = 99999, JEU_MAX = 30;
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const connu = (sorte, id) => has(PRIX, sorte) && typeof id === 'string' && (has(PRIX[sorte], id) || GRATUIT[sorte].includes(id));

/* ---------- the state: nothing made up. local.js may already have given back a kept one (or his Pi's) ---------- */
const DEPART = () => ({ theme: 'prune', skin: 'violet', habit: null, acquis: [], son: 60, jeux: { gagne: 0, max: JEU_MAX, jour: day() }, bus: null, ecole: null, maj: 0 });
const C = () => {                                   // S.cartes, whole and today's
  const c = S.cartes = isObj(S.cartes) ? S.cartes : {}, d = DEPART();
  for (const k of Object.keys(d)) if (c[k] === undefined) c[k] = d[k];
  if (!Array.isArray(c.acquis)) c.acquis = [];
  if (!isObj(c.jeux) || c.jeux.jour !== day()) c.jeux = { gagne: c.jeux && !c.jeux.jour ? Number(c.jeux.gagne) || 0 : 0, max: JEU_MAX, jour: day() };
  return c;
};
const B = () => {                                   // his purse
  const b = S.boutique = isObj(S.boutique) ? S.boutique : {};
  if (!(Number.isFinite(b.pieces) && b.pieces >= 0)) b.pieces = START;
  if (!Array.isArray(b.possede)) b.possede = [];
  if (!Array.isArray(b.journal)) b.journal = [];
  if (!Number.isFinite(b.total)) b.total = 0;
  for (const k of ['gain', 'dernier']) if (b[k] === undefined) b[k] = null;
  b.cadeau = b.ouvert !== day();                    // the gift of the day: not opened yet
  return b;
};
function gagner(n, raison) {                        // boutique.py gagner()
  const b = B(); n = Math.min(Math.trunc(n), MAX - b.pieces); if (!(n > 0)) return 0;
  const t = Date.now(); b.pieces += n; b.total += n;
  b.gain = { id: ((b.gain && b.gain.id) || 0) + 1, n, raison, t }; b.journal = [{ n, raison, t }, ...b.journal].slice(0, 10);
  return n;
}

/* ---------- what the phone sends (cartes.agenda): the checks of pixel/cartes.py ---------- */
function texte(v, n, vide = false) {                // a plain line of at most n characters, else null
  if (typeof v !== 'string' || v.length > 4 * n) return null;
  const s = v.normalize('NFC').replace(/\s/g, ' ').replace(/[\p{Cc}\p{Cf}\p{Cs}\p{Cn}]/gu, '').replace(/ +/g, ' ').trim();
  return s.length <= n && (s || vide) ? s : null;
}
const heure = v => (typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : null);
const date = v => { if (typeof v !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(v)) return null; const d = new Date(v + 'T12:00:00Z'); return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === v ? v : null; };
const jour = v => Number.isInteger(v) && v >= 1 && v <= 7;
function directDe(v, times) {                       // when today's buses really pass (busDirect.ts), or null
  if (!isObj(v) || !date(v.date) || !Number.isFinite(v.vu) || !isObj(v.heures)) return null;
  const heures = {}; for (const t of times) if (has(v.heures, t) && (v.heures[t] === null || heure(v.heures[t]))) heures[t] = v.heures[t];
  return { date: v.date, vu: Math.trunc(v.vu), heures };
}
function busDe(v) {                                 // the whole of it, or null
  if (!isObj(v)) return null;
  const origin = texte(v.origin, 96), destination = texte(v.destination, 96), line = texte(v.line === undefined ? '' : v.line, 96, true), { days, times } = v;
  if (origin === null || destination === null || line === null || !Array.isArray(days) || !Array.isArray(times)) return null;
  if (days.length > 7 || times.length > 24 || !days.every(jour) || !times.every(heure) || !days.length !== !times.length) return null;
  const direct = directDe(v.direct, times);
  return { origin, destination, line, days: [...new Set(days)].sort(), times: [...new Set(times)].sort(), ...(direct ? { direct } : {}) };
}
function lecon(v) {
  if (!isObj(v)) return null;
  const d = v.date === undefined ? '' : v.date, start = heure(v.start), end = v.end === undefined ? '' : v.end, week = v.week, subject = texte(v.subject, 42);
  if (subject === null || start === null || (d !== '' && !date(d)) || (end !== '' && (!heure(end) || end <= start))) return null;
  const n = d ? new Date(d + 'T12:00:00Z').getUTCDay() || 7 : v.day;
  if (!jour(n) || ![undefined, null, '', 'A', 'B'].concat('C').includes(week)) return null;
  return { day: n, date: d, start, end, subject, ...(week && !d ? { week } : {}), ...(v.uncertain === true ? { uncertain: true } : {}) };
}
function devoir(v) {
  if (!isObj(v)) return null;
  const task = texte(v.task, 240), subject = texte(v.subject || '', 42, true), d = v.date || '';
  if (task === null || subject === null || (d !== '' && !date(d))) return null;
  return { subject, date: d, task, ...(v.uncertain === true ? { uncertain: true } : {}), ...(v.done === true ? { done: true } : {}) };
}
function ecoleDe(v) {                               // its lists cut at 400, the wrong lines left out; null: not a diary
  if (!isObj(v) || !Array.isArray(v.lessons) || !Array.isArray(v.homework)) return null;
  return { lessons: v.lessons.slice(0, 400).map(lecon).filter(Boolean), homework: v.homework.slice(0, 400).map(devoir).filter(Boolean),
    semaine: ['A', 'B', 'C'].includes(v.semaine) ? v.semaine : null,
    vacances: (Array.isArray(v.vacances) ? v.vacances : []).slice(0, 400).filter(p => Array.isArray(p) && p.length === 2 && date(p[0]) && date(p[1]) && p[0] <= p[1]).map(p => [p[0], p[1]]) };
}

/* ---------- the actions (contract: the same names and rules as the server) ---------- */
const aLui = (sorte, id) => connu(sorte, id) && (GRATUIT[sorte].includes(id) || C().acquis.includes(sorte + ':' + id));
A['cartes.regle'] = (a = {}) => {
  const c = C();
  if (aLui('themes', a.theme)) { c.theme = a.theme; if (aLui('skins', SKIN_DU_THEME[a.theme])) c.skin = SKIN_DU_THEME[a.theme]; }
  if (aLui('skins', a.skin)) c.skin = a.skin;                  // after the theme: a skin sent with it wins
  if (a.habit === null || aLui('habits', a.habit)) c.habit = a.habit;
  if (typeof a.son === 'number' && Number.isFinite(a.son)) c.son = Math.trunc(Math.max(0, Math.min(100, a.son)));
};
A['cartes.acheter'] = ({ sorte, id } = {}) => {
  if (!connu(sorte, id)) return;
  if (!aLui(sorte, id)) {
    const b = B(), prix = PRIX[sorte][id], m = prix - b.pieces;
    if (m > 0) return H.toast(`Il te manque ${m} pièce${m > 1 ? 's' : ''}.`, 4000);
    b.pieces -= prix; const c = C(); c.acquis = [...c.acquis, sorte + ':' + id];
    const skin = sorte === 'themes' ? SKIN_DU_THEME[id] : null;      // a bought theme gives the right to its skin
    if (skin && has(PRIX.skins, skin) && !aLui('skins', skin)) c.acquis = [...c.acquis, 'skins:' + skin];
  }
  A['cartes.regle']({ [METTRE[sorte]]: id });
};
A['cartes.jeu'] = ({ n } = {}) => {
  if (!Number.isInteger(n) || n < 1 || n > 10) return;
  const j = C().jeux, plus = Math.min(n, j.max - j.gagne); if (plus > 0) j.gagne += gagner(plus, 'jeu');
};
A['cartes.agenda'] = (a = {}) => {                  // a key left out: unchanged; null: erased; a wrong value: unchanged
  const c = C();
  for (const [k, f] of [['bus', busDe], ['ecole', ecoleDe]]) {
    if (!has(a, k)) continue;
    const v = a[k] === null ? null : f(a[k]);
    if (a[k] === null || v) { c[k] = v; if (k === 'ecole') c.maj = Date.now(); }      // la semaine A, B ou C est celle de ce jour-là : un bus seul ne la déplace pas
  }
};
A['cartes.devoir'] = ({ cle, fait } = {}) => {
  const e = C().ecole; if (!e || typeof cle !== 'string' || typeof fait !== 'boolean') return;
  for (const h of e.homework) if (`${h.date}|${h.subject}|${h.task}` === texte(cle, 300)) { if (fait) h.done = true; else delete h.done; }
};
A['boutique.cadeau'] = () => { const b = B(); if (!b.cadeau) return H.toast('Tu as déjà ouvert le cadeau d’aujourd’hui. Reviens demain !', 4000); b.ouvert = day(); b.cadeau = false; gagner(5, 'cadeau'); };
const bright0 = A['sys.bright'];
A['sys.bright'] = (a = {}) => {
  if (a.to === undefined || a.to === null) return bright0(a);
  if (typeof a.to !== 'number' || !(a.to >= 0.3 && a.to <= 1)) return;
  S.sys.bright = Math.round(a.to * 100) / 100; S.sys.hw_bright = false;
};

/* ---------- the coins he wins, seen on his state (demo-hub.js gives none here): a right answer 2 (1 on the second try),
   the daily goal 10, a meal 1 (his favourite 2), a finished work timer 1 for 5 minutes, 10 at most ---------- */
let vu = null;
const regard = () => {
  const x = S.exos && S.exos.stats, m = S.nourrir && S.nourrir.dernier;
  return { justes: x ? x.justes : 0, fait: !!(x && x.fait), repas: m ? m.id : 0, minuteurs: S.timer.done };
};
function compte() {
  const v = regard(), a = vu; vu = v; if (!a) return;
  let n = 0;
  if (v.justes > a.justes) n += gagner((v.justes - a.justes) * (S.exos.cur && S.exos.cur.tries > 1 ? 1 : 2), 'exo');
  if (v.fait && !a.fait) n += gagner(10, 'objectif');
  const m = S.nourrir && S.nourrir.dernier;
  if (v.repas > a.repas && m && !['plein', 'refuse'].includes(m.reaction)) n += gagner(m.reaction === 'prefere' ? 2 : 1, 'repas');
  if (v.minuteurs > a.minuteurs && S.timer.mode === 'TRAVAIL') n += gagner(Math.min(10, Math.floor(S.timer.total / 300)), 'minuteur');
  if (n) H.mark();
}
/* a copy given back late (the app's, his Pi's) is not something he just did: the counts start again from it */
const restore0 = L.restore;
L.restore = given => { const r = restore0(given); C(); B(); vu = regard(); return r; };
C(); B(); vu = regard();
hub.listen(() => { C(); B(); compte(); });
setInterval(() => { if (S.cartes.jeux.jour !== day()) { C(); H.mark(); } }, 60000);   // a new day: the games pay again
H.mark();
})();
