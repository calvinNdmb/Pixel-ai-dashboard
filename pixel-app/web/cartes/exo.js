/* ---------- exos : le jeu est chez Pixel (pixel/exos.py), une série de 5. Ici on montre Pont.S.exos.cur et on envoie ses réponses ; la bonne n'arrive qu'après. ajuster et creer : ecole.js ---------- */
const ex = { id: null, etat: '', faux: 0, occupe: false, demande: 0, lance: -1e9, serie: null, pieces: 0, b: null };      // lance : quand cet écran a demandé un exo (aller.js)
const vus = new Map();      // la bourse au début de chaque série : ce qu'elle a vraiment rapporté
const exCur = () => Pont.S.exos.cur;
function exAgir(action, args) { if (Pont.agir(action, args)) return true; annoncer('Pixel ne répond pas.'); return false; }
const exViser = () => ({ id: ex.id, etat: ex.etat });

/** Rien à montrer (Pixel muet, ou l'exo rangé après une longue pause) : une phrase et de quoi repartir. */
function exVide(phrase) {
  const z = $('#exo .zone'); z.innerHTML = ''; $('#exo .pips').innerHTML = ''; ex.id = null; ex.etat = 'vide'; $('#exo .fete').className = 'fete';
  const boite = creer('div', 'rien'), b = creer('button', 'touche', 'Recommencer'); b.onclick = lancer; boite.append(creer('p', '', phrase), b); z.append(boite);
}
function lancer() {
  ex.lance = performance.now(); if (!exAgir('exos.nouveau', { mode: 'serie' })) return exVide('Pixel ne répond pas.');
  ex.id = null; ex.etat = ''; $('#exo .zone').innerHTML = ''; $('#exo .fete').className = 'fete'; const n = ex.demande = ex.demande + 1;
  apres(2500, () => { if (ex.demande === n && !ex.etat) { ex.demande = 0; exVide('Pixel ne répond pas.'); } });
}
function points(c) {
  const p = $('#exo .pips'), n = c.n || 0; if (p.children.length !== n) p.innerHTML = '<i></i>'.repeat(n); p.classList.toggle('serre', n > 6);
  $$('i', p).forEach((e, i) => e.className = i < c.i - 1 || (i === c.i - 1 && c.etat === 'resultat') ? 'gagne' : i === c.i - 1 ? 'ici' : '');
}
/** Les tailles de lettres suivent la longueur de ce qu'il y a à lire. */
function exTailles() {
  const pi = fmt() === 'pi', min = pi ? 17 : 14, q = $('#exo .q'), boite = $('#exo .qbox');
  if (q) ajuster(q, boite, fmt() === 'debout' ? 80 : 92, min);
  $$('#exo .rep').forEach(b => ajuster($('span', b), b, 44, min));
  const t = $('#exo .expl'); if (t) ajuster($('span', t), t, pi ? 30 : 26, min);
}
function question(c, entree) {
  const z = $('#exo .zone'); z.innerHTML = ''; $('#exo .fete').className = 'fete'; Object.assign(ex, { id: c.id, etat: 'question', faux: (c.faux || []).length, occupe: false, pieces: bourse.pieces, b: null });
  /* un calcul tient sur une ligne, sans son « = ? » ; une phrase va à la ligne */
  const phrase = /[a-zà-ÿ]{2}/i.test(c.q) || c.q.length > 24, en = creer('div', 'enonce'), boite = creer('div', 'qbox'), q = creer('div', 'q' + (phrase ? ' long' : ''), phrase ? c.q : c.q.replace(/ = \?$/, ''));
  const ind = creer('div', 'c'); ind.setAttribute('aria-live', 'polite'); boite.append(q); en.append(boite, ind); z.append(en);
  c.choices.forEach((t, i) => {
    const b = creer('button', 'touche rep' + (entree ? ' entre' : '')); b.style.cssText = `--i:${i + 1};--x:${i % 2};--y:${i / 2 | 0}`; b.dataset.v = t; b.append(creer('span', '', t));
    b.onclick = () => repondre(t, b); z.append(b);
  });
  const act = creer('div', 'actions'), aide = creer('button', 'touche aide', 'Indice'), passe = creer('button', 'touche passe', 'Passer');
  aide.onclick = () => exAgir('exos.indice'); passe.onclick = () => exAgir('exos.passer', exViser()); act.append(aide, passe); z.append(act);
  points(c); indices(c); exTailles();
  if (entree) anime(en, [{ transform: 'translateY(-460px) rotate(-10deg)' }, { transform: 'none' }], REBOND);
}
/** Ce qui est barré, l'indice. */
function indices(c) {
  const barres = [...(c.faux || []), ...(c.elimine || [])];
  $$('#exo .rep').forEach(b => { b.disabled = barres.includes(b.dataset.v); if (b.disabled) b.classList.remove('entre', 'choisi'); });
  const t = $('#exo .enonce .c'), mot = c.hint || ''; if (t && t.textContent !== mot) { t.textContent = mot; t.classList.remove('indice'); void t.offsetWidth; if (mot) t.classList.add('indice'); }
  t?.parentNode.classList.toggle('avec', !!mot);
  const a = $('#exo .aide'); if (a) a.disabled = c.plus === false;
}
function repondre(v, b) {
  if (ex.occupe || b.disabled || ex.etat !== 'question' || !exAgir('exos.repondre', { value: v, id: ex.id })) return;
  ex.occupe = true; ex.b = b; b.classList.remove('entre'); b.classList.add('choisi'); const id = ex.id;
  apres(2000, () => { if (ex.id === id && ex.etat === 'question') { ex.occupe = false; b.classList.remove('choisi'); } });
}
/** Une première erreur : la réponse est barrée et tremble, l'indice arrive. */
function rate(c) {
  const n = (c.faux || []).length, b = $$('#exo .rep').find(x => x.dataset.v === c.faux[n - 1]); ex.faux = n; ex.occupe = false;
  indices(c); exTailles();
  if (b) anime(b, [{ translate: '0 0' }, { translate: '-12px 0' }, { translate: '10px 0' }, { translate: '-5px 0' }, { translate: '0 0' }], { duration: 340 });
  visages.exo.joue('confus'); montrer('exo', 2200);
}
function resultat(c) {
  ex.etat = 'resultat'; ex.occupe = true; points(c);
  const z = $('#exo .zone'), en = $('.enonce', z), b = $$('.rep', z).find(x => x.dataset.v === (c.ok ? c.valeur : null)) || (c.ok ? ex.b : null);
  $('.actions', z)?.remove();
  if (c.ok) {
    $$('.rep', z).forEach(x => { x.disabled = x !== b && x.disabled; x.classList.remove('entre', 'choisi'); });
    $('.c', en).textContent = ''; en.classList.remove('avec'); b?.classList.add('juste'); visages.exo.joue('succes'); montrer('exo', 1600);
    anime(b || en, [{ transform: 'none' }, { transform: 'scale(1.12) rotate(6deg)', offset: .3 }, { transform: 'scale(.95) rotate(-3deg)', offset: .6 }, { transform: 'none' }], { duration: 520 });
    const n = bourse.pieces - ex.pieces; if (n <= 0) return;
    const g = creer('div', 'gain', '+' + n), o = (b || en).getBoundingClientRect(); g.style.left = o.left - Cadre.x + o.width / 2 - 28 + 'px'; g.style.top = o.top - Cadre.y - 24 + 'px'; z.append(g);
    anime(g, [{ transform: 'scale(.4)' }, { transform: 'scale(1.3)', offset: .25 }, { transform: 'translateY(-90px)', opacity: 0 }], { duration: 1100, fill: 'forwards' });
    return;
  }
  /* la correction, courte, puis « Suite » */
  $$('.rep', z).forEach(x => x.remove()); const t = $('.c', en); t.textContent = 'C’était ' + c.answer; t.className = 'c bonne'; en.classList.add('avec');
  const corr = creer('div', 'corr'), expl = creer('div', 'expl'), suite = creer('button', 'touche suite', 'Suite'); expl.append(creer('span', '', c.explication || ''));
  suite.onclick = () => exAgir('exos.passer', exViser()); corr.append(expl, suite); z.append(corr); exTailles();
  anime(corr, [{ transform: 'translateY(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], REBOND); if (!c.passe) { visages.exo.joue('confus'); montrer('exo', 1800); }
}
function fete(c) {
  Object.assign(ex, { id: c.id, etat: 'bilan' }); const f = $('#exo .fete'); taire('exo'); $('#exo .zone').innerHTML = ''; $('#exo .pips').innerHTML = '';
  const n = ex.serie == null ? 0 : bourse.pieces - ex.serie, note = `${c.bons} sur ${c.total}`;
  f.innerHTML = '<div class="tete"></div><div class="cote"></div>'; const cote = $('.cote', f);
  if (n > 0) cote.append(lot(n), creer('p', 'note', note)); else { const l = creer('div', 'lot'); l.append(creer('b', '', c.bons), creer('span', '', 'sur ' + c.total)); cote.append(l); }
  const encore = creer('button', 'touche encore', 'Encore'), fini = creer('button', 'touche fini', 'Fini');
  encore.onclick = () => { if (!exAgir('exos.encore')) return; stop(); ex.etat = ''; ex.id = null; ex.serie = bourse.pieces; f.className = 'fete'; const k = ex.demande = ex.demande + 1; apres(2500, () => { if (ex.demande === k && !ex.etat) exVide('Pixel ne répond pas.'); }); };
  fini.onclick = () => { if (exCur()) Pont.agir('exos.stop'); revenir('exo'); };
  cote.append(encore, fini); f.classList.add('on');
  const t = troisD.poser($('.tete', f), { ombre: ombre('exo') }); t.joue(c.bons >= c.total * .6 ? 'fier' : 'salut');
  if (!Kit.calme) for (let i = 0; i < 12; i++) {
    const p = creer('i', 'conf'); p.style.background = i % 2 ? ENCRE : CLAIR; f.append(p);
    const an = i / 12 * Math.PI * 2, R = 190 + (i % 3) * 40;
    p.animate([{ transform: 'translate(0,0) scale(.4)' }, { transform: `translate(${Math.cos(an) * R}px,${Math.sin(an) * R * .7}px) rotate(200deg)`, offset: .6 }, { transform: `translate(${Math.cos(an) * R * 1.1}px,${Math.sin(an) * R * .7 + 60}px) rotate(320deg)`, opacity: 0 }], { duration: 1000, easing: 'ease-out', fill: 'forwards' });
  }
}
/** Ce que Pixel dit de l'exercice, posé à l'écran : seulement ce qui a changé. */
function montrerExo() {
  const c = exCur();
  if (!c) { if (ex.etat && ex.etat !== 'bilan' && ex.etat !== 'vide') exVide('C’est fini pour l’instant.'); return; }
  if (ex.demande && !ex.etat && c.etat === 'bilan') return;      // le bilan d'avant : la série demandée arrive
  if (c.etat === 'bilan') { if (ex.id !== c.id || ex.etat !== 'bilan') fete(c); return; }
  const neuf = ex.id !== c.id; ex.demande = 0;
  if (neuf) question(c, c.etat === 'question');
  if (c.etat === 'resultat') { if (ex.etat !== 'resultat') resultat(c); return; }
  if (!neuf) { if ((c.faux || []).length > ex.faux) rate(c); else { indices(c); exTailles(); } }
}
/* la bourse d'avant la première réponse d'une série, même si elle a commencé écran fermé */
Pont.ecoute(['exos'], () => { const c = exCur(); if (c && c.etat === 'question' && c.i === 1 && !c.tries && !vus.has(c.id)) { vus.set(c.id, true); ex.serie = Pont.S.boutique.pieces; } });
Pont.ecoute(['exos'], () => { if ($('#exo').classList.contains('on')) montrerExo(); });
addEventListener('resize', () => setTimeout(() => { if ($('#exo').classList.contains('on')) exTailles(); }, 60));
function exo() {
  Object.assign(ex, { id: null, etat: '', occupe: false, demande: 0 }); $('#exo .fete').className = 'fete'; $('#exo .fete').innerHTML = ''; $('#exo .zone').innerHTML = ''; $('#exo .pips').innerHTML = '';
  const c = exCur(); if (c && c.etat !== 'bilan') montrerExo(); else lancer();
}
