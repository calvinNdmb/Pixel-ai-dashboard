/* ---------- école : le prochain cours et les devoirs (les vrais : Contenu, rempli par donnees.js ; rien n'est inventé) ---------- */
/** La plus grande taille de lettres (de max à min) qui fait tenir el dans sa boîte. exo.js s'en sert aussi. */
function ajuster(el, boite, max, min) {
  let t = max; el.style.fontSize = t + 'px';
  const trop = () => el.offsetHeight > boite.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1 || boite.scrollHeight > boite.clientHeight + 1;
  el.style.overflowWrap = ''; while (t > min && trop()) el.style.fontSize = (t -= 2) + 'px';
  if (trop()) el.style.overflowWrap = 'anywhere';      // un mot plus large que sa boîte, même en petit : on le coupe
}
const creer = (balise, classe, texte) => { const e = document.createElement(balise); if (classe) e.className = classe; if (texte != null) e.textContent = texte; return e; };
const REBOND = { duration: 450, easing: 'cubic-bezier(.34,1.35,.64,1)' };

/* coches : ce qu'on vient de toucher, tant que Pixel ne l'a pas confirmé ; dernier : le dernier coché d'ici, qu'on peut toujours décocher (même en retard, donnees.js ne le garde pas) */
const eco = { coches: new Map(), dernier: null, page: 0, pageCours: 0, ouvert: null, sig: '', vide: null };
/** Les devoirs tels qu'on les montre : ceux de Contenu, ce qu'on vient de toucher par-dessus. */
function lesDevoirs() {
  const l = C.devoirs.map(d => eco.coches.has(d.cle) ? { ...d, fait: eco.coches.get(d.cle).fait } : d), g = eco.dernier;
  if (g && !l.some(d => d.cle === g.cle)) {
    const h = Pont.S.cartes.ecole?.homework?.find(x => [x.date, x.subject, x.task].join('|') === g.cle);
    if (h) l.push({ ...g, fait: eco.coches.has(g.cle) ? eco.coches.get(g.cle).fait : !!h.done });
  }
  return l;
}
function cocher(d, fait) {
  if (!Pont.agir('cartes.devoir', { cle: d.cle, fait })) return annoncer('Pixel ne répond pas.');
  Pont.app({ devoir: { cle: d.cle, fait } });
  const c = { fait }; eco.coches.set(d.cle, c); if (fait) eco.dernier = d; eco.ouvert = null;
  setTimeout(() => { if (eco.coches.get(d.cle) === c) { eco.coches.delete(d.cle); suivreEcole(); } }, 4000);      // Pixel n'a rien dit : on revient à ce qu'il sait
  glisser(); const x = C.devoirs.find(y => y.cle === d.cle); if (x) x.fait = fait; infos();
  if (fait) { const reste = lesDevoirs().filter(y => !y.fait).length, t = visages.ecole.joue(reste ? 'succes' : 'fier'); dire('ecole', 'Bravo !', Math.max(2200, t * 1000 + 200)); }
}
/** Redessine, et chaque devoir glisse de son ancienne place à la nouvelle. */
function glisser() {
  const ou = () => new Map($$('#ecole .devoir').map(e => [e.dataset.cle, e.getBoundingClientRect()])), avant = ou();
  dessinerEcole(false);
  for (const [cle, b] of ou()) { const a = avant.get(cle); if (a && (a.left !== b.left || a.top !== b.top)) anime($$('#ecole .devoir').find(e => e.dataset.cle === cle), [{ translate: `${a.left - b.left}px ${a.top - b.top}px` }, { translate: '0 0' }], REBOND); }
}
/** Pixel, une phrase, et de quoi y remédier. */
function rienEcole(z, phrase) {
  const boite = creer('div', 'rien'), appli = Pont.ici === 'telephone' || Pont.ici === 'local';
  if (!eco.vide) { eco.vide = creer('div', 'ami'); boite.append(eco.vide); eco.visage = troisD.poser(eco.vide, { ombre: ombre('ecole') }); } else boite.append(eco.vide);
  const cote = creer('div', 'cote'); cote.append(creer('p', '', appli || C.ecole ? phrase : 'Ajoute ton école dans l’appli du téléphone.'));
  if (appli) { const b = creer('button', 'touche', C.ecole ? 'Ouvrir mon agenda' : 'Ajouter mon école'); b.onclick = () => Pont.app({ ouvre: 'agenda' }); cote.append(b); }
  boite.append(cote); z.append(boite); eco.visage.joue('salut');
}
function dessinerEcole(entree) {
  const E = $('#ecole'), z = $('.zone', E), l = lesDevoirs(), cours = C.cours, c0 = cours[0];
  eco.sig = signatureEcole(); z.innerHTML = '';
  const entre = (el, i) => { if (entree) { el.classList.add('entre'); el.style.setProperty('--i', i); } else el.style.setProperty('--i', i); return el; };
  if (!C.ecole || (!cours.length && !l.length)) { E.classList.remove('deploye'); rienEcole(z, C.ecole ? 'Rien de prévu.' : 'Ton école n’est pas encore ici.'); return; }
  if (!cours.length) E.classList.remove('deploye');

  /* le prochain cours, en grand ; au toucher : son nom en entier et l'heure où il finit */
  if (c0) {
    const pr = entre(creer('button', 'prochain'), 0); pr.append(iconeDe('ecole', c0.icone === 'maths' ? 'maths' : 'ecole', 64));      // les autres dessins d'un seul ton se lisent mal (un rond, un cadre) : le sac
    if (C.coursJour !== 'Aujourd’hui') pr.append(creer('em', '', C.coursJour));
    pr.append(creer('b', '', c0.h), creer('span', '', c0.nom));
    if (c0.fin) pr.append(creer('small', '', 'Fini à ' + c0.fin));
    pr.onclick = () => pr.classList.toggle('vu'); z.append(pr);
    const tous = entre(creer('button', 'touche tous'), 2), mot = () => E.classList.contains('deploye') ? 'Devoirs' : cours.length + ' cours'; tous.textContent = mot();
    tous.onclick = () => { E.classList.toggle('deploye'); eco.ouvert = null; eco.pageCours = 0; dessinerEcole(false); $$(E.classList.contains('deploye') ? '#ecole .cours' : '#ecole .devoir').forEach((el, i) => { el.style.setProperty('--i', i); void el.offsetWidth; el.classList.add('entre'); }); };
    z.append(tous);
  } else z.append(creer('p', 'prochain sans', 'Pas de cours'));

  /* la grille des cours : six places ; s'il y en a plus, la sixième fait voir la suite */
  if (E.classList.contains('deploye')) {
    const par = cours.length > 6 ? 5 : 6, pages = Math.ceil(cours.length / par); eco.pageCours %= pages || 1;
    const vus = cours.slice(eco.pageCours * par, (eco.pageCours + 1) * par);
    const place = (b, i) => { b.style.cssText = `--x:${i % 2};--y:${i / 2 | 0};--x2:${i % 2};--y2:${i / 2 | 0};--i:${i}`; z.append(b); };
    vus.forEach((c, i) => {
      const b = creer('button', 'touche cours' + (i || eco.pageCours ? '' : ' premier')); let dos = false;
      const face = () => b.replaceChildren(...(dos ? [creer('span', '', c.fin ? 'Fini à' : c.nom), creer('b', '', c.fin || c.h)] : [creer('b', '', c.h), creer('span', '', c.nom)])); face();
      b.onclick = () => { b.classList.remove('entre', 'tour'); void b.offsetWidth; b.classList.add('tour'); apres(Kit.calme ? 0 : 180, () => { dos = !dos; face(); }); };
      place(b, i);
    });
    if (pages > 1) {
      const reste = cours.length - (eco.pageCours + 1) * par, b = creer('button', 'touche cours', reste > 0 ? 'Encore ' + reste : 'Début');
      b.onclick = () => { eco.pageCours++; dessinerEcole(false); }; place(b, 5);
    }
    return;
  }

  /* les devoirs : deux à faire à la fois, et le dernier fait */
  const afaire = l.filter(d => !d.fait), pages = Math.ceil(afaire.length / 2); eco.page %= pages || 1;
  const fini = l.find(d => d.fait && d.cle === eco.dernier?.cle) || l.findLast(d => d.fait);
  if (!afaire.length) z.append(creer('p', 'aucun', l.length ? 'Tout est fait' : 'Pas de devoirs'));
  afaire.slice(eco.page * 2, eco.page * 2 + 2).forEach((d, k) => {
    const grand = eco.ouvert === d.cle, a = entre(creer('div', 'touche devoir' + (grand ? ' grand' : '')), k); a.dataset.cle = d.cle;
    const lire = creer('button', 'lire'), mat = creer('span', 'mat', d.pour ? `${d.matiere} · ${d.pour}` : d.matiere), mot = creer('span', 'mot', d.court); lire.append(mat, mot);
    lire.onclick = () => { eco.ouvert = grand ? null : d.cle; dessinerEcole(false); if (!grand) anime($('#ecole .devoir.grand'), [{ transform: 'scale(.9)' }, { transform: 'none' }], REBOND); };
    a.append(lire);
    if (!grand) { const c = creer('button', 'cocher', 'Fini ?'); c.setAttribute('aria-label', 'Cocher ' + d.matiere); c.onclick = () => cocher(d, true); a.append(c); }
    z.append(a);
    if (grand) ajuster(mot, lire, fmt() === 'pi' ? 34 : 28, fmt() === 'pi' ? 17 : 14);
  });
  if (fini) {
    const a = creer('div', 'devoir fait' + (pages > 1 ? ' avecplus' : '')); a.dataset.cle = fini.cle;
    const b = creer('button', 'lire'); b.setAttribute('aria-label', 'Décocher ' + fini.matiere);
    const co = iconeDe('ecole', 'coche', 32); co.classList.add('coche'); b.append(co, creer('span', 'mot', fini.court)); b.onclick = () => cocher(fini, false); a.append(b); z.append(a);
  }
  if (pages > 1) {
    const reste = afaire.length - (eco.page + 1) * 2, b = creer('button', 'touche plus', reste > 0 ? 'Encore ' + reste : 'Début');
    b.onclick = () => { eco.page++; eco.ouvert = null; dessinerEcole(true); }; z.append(b);
  }
}
const signatureEcole = () => JSON.stringify([C.ecole, C.cours, C.coursJour, lesDevoirs(), fmt()]);
/** Les données ont changé (ou la minute) : on ne redessine que si ce qu'on voit n'est plus vrai. */
function suivreEcole() {
  for (const [cle, c] of eco.coches) { const h = Pont.S.cartes.ecole?.homework?.find(x => [x.date, x.subject, x.task].join('|') === cle); if (!h || !!h.done === c.fait) eco.coches.delete(cle); }
  if ($('#ecole').classList.contains('on') && signatureEcole() !== eco.sig) dessinerEcole(false);
}
Pont.ecoute(['cartes'], suivreEcole); Donnees.minute(suivreEcole); addEventListener('resize', () => setTimeout(suivreEcole, 60));
function ecole() { $('#ecole').classList.remove('deploye'); eco.page = eco.pageCours = 0; eco.ouvert = null; dessinerEcole(true); }
