/* Les vraies données, dans la forme que les écrans connaissent (Contenu, kit/contenu.js). Ce fichier écoute Pixel (pont.js) avant tous les autres : quand un écran est prévenu, Contenu est déjà à jour.
   Rien n'est inventé : pas de bus, pas de cours ou pas de lampes, et la valeur reste vide.
   Le bus et l'école viennent de l'appli du téléphone (pixel-mobile, src/cartesPlug.ts), par cartes.bus et cartes.ecole : mêmes formes que ses busTimes.ts, timetable.ts et homework.ts. */
window.Donnees = (() => {
  'use strict';
  const C = window.Contenu, JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'], MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const deux = n => String(n).padStart(2, '0'), date = d => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`, plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12), jourDe = d => d.getDay() || 7;
  const enMin = h => { const [a, b] = String(h).split(':'); return a * 60 + +b; }, court = h => String(h).replace(/^0/, ''), maintenant = () => new Date();
  const nom = (d, base = maintenant()) => { const n = Math.round((plus(d, 0) - plus(base, 0)) / 864e5); return n === 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : n > 1 && n < 7 ? JOURS[d.getDay()] : `${d.getDate()} ${MOIS[d.getMonth()]}`; };

  /* ---------- le temps qu'il fait ---------- */
  const conseil = (ciel, t) => ciel === 'orage' ? 'Reste au chaud.' : ciel === 'pluie' ? 'Prends ton parapluie.' : ciel === 'neige' ? 'De la neige !' : t <= 6 ? 'Mets ton manteau.' : t <= 15 ? 'Un pull suffit.' : t >= 27 ? 'Pense à boire.' : 'Beau temps !';
  /** Fait-il nuit à cette heure-là (7.5 : 7 h 30) ? Le soleil se couche vers 17 h en décembre, vers 22 h en juin. */
  const nuitNoire = h => { const d = maintenant(), mois = d.getMonth() + d.getDate() / 31; return h >= 19.5 + 2.5 * Math.cos((mois - 5.7) / 6 * Math.PI) || h < 6; };
  function meteo(w) {
    if (!w || !w.now || !w.days) { C.meteo = null; return; }
    const d = maintenant(), h = d.getHours() + d.getMinutes() / 60, ciel = (k, x) => k === 'soleil' && nuitNoire(x) ? 'nuit' : k;
    const heures = [{ h: 'Maintenant', t: w.now.t, ciel: ciel(w.now.kind, h) }], liste = Array.isArray(w.heures) ? w.heures : [];
    for (let i = 1; i < liste.length && heures.length < 4; i++) if ([7, 12, 16, 20].includes(liste[i].h) && i > 1) heures.push({ h: liste[i].h + ' h', t: liste[i].t, ciel: ciel(liste[i].kind, liste[i].h) });
    const pluie = liste.slice(0, 14).find((x, i) => i && (x.kind === 'pluie' || x.kind === 'orage') && !(x.pluie < 40)), jours = w.days.slice(1, 5).map(d => ({ h: d.name[0] + d.name.slice(1).toLowerCase(), t: d.tmax, ciel: d.kind }));
    for (const x of [...heures, ...jours]) x.conseil = conseil(x.ciel, x.t);
    C.meteo = { ville: w.city, temp: w.now.t, ciel: heures[0].ciel, note: w.now.kind !== 'pluie' && pluie ? `Pluie à ${pluie.h} h` : '', heures, jours };
  }

  /* ---------- l'école ---------- */
  const SIGNES = [[/math|alg|géom/i, 'maths'], [/fran|lettre|lecture|latin|grec/i, 'livre'], [/svt|bio|science|physi|chimie|techno/i, 'svt'], [/sport|eps|gym|natation/i, 'sport'], [/hist|géo|emc|civi/i, 'globe'], [/angl|espa|allem|ital|chino|lv|langue/i, 'parole']];
  const signe = m => { for (const [re, id] of SIGNES) if (re.test(m) && window.PixelIcones[id]) return id; return 'livre'; };
  const chevauche = (a, b) => a.start === b.start || (a.start < b.start ? a.end > b.start : b.end > a.start);
  /** La semaine A, B ou C de cette date : le téléphone a dit celle du jour de son envoi, les suivantes tournent. */
  function semaine(E, d) {
    if (!E.semaine) return null; const lundi = x => plus(x, 1 - jourDe(x)), cycle = E.lessons.some(l => l.week === 'C') ? 3 : 2, n = Math.round((lundi(d) - lundi(new Date(window.Pont.S.cartes.maj || Date.now()))) / 6048e5);
    return 'ABC'[((('ABC'.indexOf(E.semaine) + n) % cycle) + cycle) % cycle];
  }
  const conge = (E, iso) => (E.vacances || []).some(v => v[0] <= iso && iso <= v[1]);
  /** Les cours d'un jour (timetable.ts, lessonsOn) : un cours daté passe devant celui de la semaine qu'il chevauche. */
  function coursDu(E, d) {
    const iso = date(d), dates = E.lessons.filter(l => l.date === iso), s = semaine(E, d);
    const reguliers = conge(E, iso) ? [] : E.lessons.filter(l => !l.date && l.day === jourDe(d) && (!l.week || l.week === s) && !dates.some(x => chevauche(l, x)));
    return [...reguliers, ...dates].sort((a, b) => a.start.localeCompare(b.start)).map(l => ({ h: court(l.start), fin: court(l.end), nom: l.subject, icone: signe(l.subject) }));
  }
  function ecole(c) {
    const E = c && c.ecole, d = maintenant(), m = d.getHours() * 60 + d.getMinutes(); C.ecole = !!E; C.cours = []; C.coursJour = ''; C.devoirs = []; if (!E) return;
    /* aujourd'hui tant que le dernier cours n'est pas fini, sinon le prochain jour d'école (dans la semaine) */
    for (let i = 0; i < 8 && !C.cours.length; i++) { const j = plus(d, i), l = coursDu(E, j).filter(x => i || enMin(x.fin || x.h) + (x.fin ? 0 : 55) > m); if (l.length) { C.cours = l; C.coursJour = nom(j); C.coursDans = i ? null : enMin(l[0].h) - m; } }
    const iso = date(d), tot = date(plus(d, -7));
    C.devoirs = (E.homework || []).map(x => ({ cle: [x.date, x.subject, x.task].join('|'), matiere: x.subject || 'Devoir', icone: signe(x.subject || ''), court: x.task, detail: x.task, date: x.date, pour: !x.date ? '' : x.date < iso ? 'En retard' : nom(new Date(x.date + 'T12:00')), fait: !!x.done }))
      .filter(x => x.fait ? x.date >= iso : !x.date || x.date >= tot).sort((a, b) => a.fait - b.fait || (a.date || '9').localeCompare(b.date || '9'));
  }

  /* ---------- le bus : le prochain de la journée, s'il passe dans moins d'une heure et demie ---------- */
  function bus(c) {
    const B = c && c.bus, d = maintenant(), m = d.getHours() * 60 + d.getMinutes(); C.bus = C.busSupprime = null; if (!B || !B.times || !B.days.includes(jourDe(d)) || (c.ecole && conge(c.ecole, date(d)))) return;
    /* le téléphone a demandé les vrais passages (bus.direct, busDirect.ts) : ils comptent dix minutes, puis on revient aux horaires tapés. null : ce bus est supprimé */
    const D = B.direct, vrai = D && D.date === date(d) && Math.abs(Date.now() - D.vu) < 6e5 ? D.heures : {}, reel = x => (vrai[x] === undefined ? x : vrai[x]);
    const saute = B.times.find(x => reel(x) === null && enMin(x) >= m && enMin(x) - m <= 60); C.busSupprime = saute ? { heure: court(saute), cle: date(d) + ' ' + saute } : null;
    const t = B.times.find(x => reel(x) !== null && enMin(reel(x)) >= m); if (!t || enMin(reel(t)) - m > 90) return;
    C.bus = { ligne: B.line || '', heure: court(reel(t)), dans: enMin(reel(t)) - m, arret: B.origin, cle: date(d) + ' ' + t, direct: vrai[t] !== undefined };
  }

  function lumieres(L) { C.lumieres = (L.rooms || []).map(r => ({ id: r.id, nom: r.name, niveau: r.on ? r.bri : 0, avant: r.bri || 60 })); C.scenes = L.scenes || []; C.lampes = L.status || ''; }
  function pixel(S) {
    const b = S.boutique, n = S.nourrir; Object.assign(C.pixel, { nom: S.caractere?.nom || 'Pixel', pieces: b.pieces, niveau: 1 + Math.floor(Math.sqrt((b.total || 0) / 20)), ventre: Math.max(0, Math.min(5, Math.round((n.ventre || 0) / 20))), faim: n.faim || 0 });
    C.serie.fait = S.exos.stats.justes_jour || 0; C.serie.total = S.exos.stats.objectif || 5;
  }
  function horloge() { const d = maintenant(); C.heure = d.getHours() + ':' + deux(d.getMinutes()); C.jour = `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]}`; }

  const tout = S => { horloge(); meteo(S.weather); ecole(S.cartes); bus(S.cartes); lumieres(S.lights); pixel(S); };
  window.Pont.ecoute(['weather', 'cartes', 'lights', 'boutique', 'nourrir', 'exos', 'caractere'], tout);
  /* chaque minute, l'heure tourne, le bus approche, le cours commence */
  const minutes = new Set(); let derniere = '';
  setInterval(() => { const h = C.heure; horloge(); if (C.heure === derniere && h === C.heure) return; derniere = C.heure; const S = window.Pont.S; meteo(S.weather); ecole(S.cartes); bus(S.cartes); for (const f of minutes) { try { f(); } catch (e) { console.error(e); } } }, 1000);
  tout(window.Pont.S); derniere = C.heure;
  return { minute(fn) { minutes.add(fn); }, tout: () => tout(window.Pont.S), date, nom, signe, enMin, nuitNoire };
})();
