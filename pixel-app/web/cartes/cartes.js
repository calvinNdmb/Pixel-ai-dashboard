/* ---------- les cartes ---------- */
const table = $('#table'), P = C.portes.filter(p => p.id !== 'meteo'), N = P.length;      // la météo est à l'accueil, à côté de l'heure
const mod = i => ((i % N) + N) % N;
/* la carte du dessus : le matin et l'après-midi, un jour sans école, les jeux passent devant */
const utile = () => { const c = MOMENTS[moment].carte, ecole = !C.ecole || C.coursJour === 'Aujourd’hui' || C.coursJour === 'Demain'; return P.findIndex(p => p.id === (c === 'ecole' && !ecole ? 'jeux' : c === 'exo' && C.serie.fait >= C.serie.total ? 'jeux' : c === 'lumieres' && !C.lumieres.length ? 'pixel' : c)); };
let pos = 0;
const cartes = P.map(p => {
  const b = document.createElement('button'); b.className = 'carte'; b.setAttribute('aria-label', p.nom); b.dataset.coul = p.id;
  b.innerHTML = `<span class="face"><span class="dessin"></span></span><span class="loge"></span><span class="pied"><span class="nom">${p.nom}</span><span class="info"></span></span><span class="voile"></span>`;
  $('.dessin', b).append(iconeDe(p.id, p.icone, 96)); main.append(b); return b;
});
/* ---------- les écrans qui ont leur fichier : Ecrans.<id> = T => ({ html, css, entrer, sortir, retour, info, format }) ---------- */
/** Un dessin en pixels d'une seule encre : des lignes de même longueur, « # » pour un pixel plein. */
function dessin(lignes, taille, encre = ENCRE) {
  const e = document.createElement('span'), w = lignes[0].length, h = lignes.length; let d = '';
  lignes.forEach((l, y) => { for (const m of l.matchAll(/#+/g)) d += `M${m.index} ${y}h${m[0].length}v1h${-m[0].length}Z`; });
  e.style.cssText = `display:block;flex:none;width:${taille}px;height:${taille * h / w}px`; e.setAttribute('aria-hidden', 'true');
  e.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" shape-rendering="crispEdges" style="display:block"><path fill="${encre}" d="${d}"/></svg>`; return e;
}
const modules = {}; let actuel = null;
for (const id in window.Ecrans) {
  const s = document.createElement('section'); s.className = 'ecran'; s.id = id; $('#alerte').before(s);
  const T = {
    /* Pixel : son dernier état (T.S), lui demander quelque chose (T.agir), être prévenu quand une clé change (T.ecoute : que l'écran soit ouvert ou non, voir T.ouvert) */
    get S() { return Pont.S; }, agir: (action, args) => Pont.agir(action, args), ecoute: (cles, fn) => Pont.ecoute(cles, fn), get ouvert() { return s.classList.contains('on'); }, ici: Pont.ici,
    C, $: (q, e = s) => $(q, e), $$: (q, e = s) => $$(q, e), section: s, fmt, ENCRE, CLAIR, calme: Kit.calme, clamp: Kit.clamp, rand: Kit.rand, dessin, anime, apres,
    /* les réglages : les tuiles de thème ; reveiller : l'écran se rallume, sur l'accueil, et Pixel dit bonjour */
    themes: Object.keys(Themes.THEMES), tuileTheme: (n, v) => couleurs(n, v), boutique: (boite, v) => ouvrirBoutique(boite, v), fermerBoutique: () => rendre(), son, gagner, lot, sous,
    /* nuit et réveil : l'heure, le réveil, et l'écran qui se ferme comme des paupières */
    moment: { get nom() { return moment; }, get heure() { return heureIci(); }, tranche: 0, changer: m => changerMoment(m) }, reveil, enMin, enHeure, paupieres: fn => paupieres(fn),
    reveiller: () => { premiere = true; Kit.aller('accueil'); }, annoncer: (texte, ms) => annoncer(texte, ms), ouvrirEcran: (id, el) => ouvrirEcran(id, el), clavier: ecran => direCarte(ecran),
    icone: (nom, t) => iconeDe(id, nom, t), plat, couleur: () => COUL(id), ombre: ombre(id),
    chaque: (ms, fn) => { const n = setInterval(fn, ms); attentes.push(n); return n; },
    pixel: (el, opt = {}) => troisD.poser(el, { ombre: ombre(id), ...opt }), animations: a => troisD.animations(a), humeurs: h => troisD.humeurs(h),
    dire: (texte, ms) => dire(id, texte, ms), taire: () => taire(id), stop, aller: e => Kit.aller(e), infos: () => infos(),
    /** Quelque chose est arrivé pendant qu'on était ailleurs : Pixel le dit s'il est à l'accueil ou dans le menu. */
    prevenir(texte) { if (!table.classList.contains('on')) return false; bulleTable(texte, 4000); if (etat === 'accueil') visages.table.joue('notification'); return true; },
  };
  let m; try { m = modules[id] = window.Ecrans[id](T); } catch (e) { console.error(id + ' : ' + e.message, e); continue; }      // une erreur dans un écran n'arrête pas les autres
  s.innerHTML = `<button class="retour"></button>${m.html || ''}<div class="bulle non"></div>`;
  if (m.css) { const st = document.createElement('style'); st.textContent = m.css; document.head.append(st); }
}
/* le mot en bas de chaque carte, à jour */
function infos() { cartes.forEach((c, i) => { const m = modules[P[i].id], t = m && m.info ? m.info() : INFO[P[i].id] || '', e = $('.info', c); if (e.textContent !== t) e.textContent = t; }); }
const loges = cartes.map((c, i) => troisD.poser($('.loge', c), { force: 0 }));
const bus = $('.bus');
bus.innerHTML = '<span class="face"><span class="couche devant"><span class="nom"></span><span class="gros"></span><span class="quand">min</span></span><span class="couche detail"><span class="nom">Passe à</span><span class="gros"></span><span class="quand"></span></span></span>';
$('.devant', bus).prepend(iconeDe('bus', 'bus', 64));
/* la petite carte des réglages : à part, toujours là dans le menu */
const roue = $('.roue'), ROUE = ['................', '......####......', '..##..####..##..', '..############..', '...##########...', '...##########...', '.######..######.', '.#####....#####.', '.#####....#####.', '.######..######.', '...##########...', '...##########...', '..############..', '..##..####..##..', '......####......', '................'];
$('.dessin', roue).append(dessin(ROUE, 96)); roue.onclick = () => { if (etat !== 'menu' || enVol) return; taire('table'); ouvrirEcran('reglages', roue); };
Pont.ecoute(['maj'], S => { const neuf = S.maj.etat === 'dispo'; roue.classList.toggle('neuf', neuf); roue.setAttribute('aria-label', neuf ? 'Réglages, une mise à jour attend' : 'Réglages'); });
/* la météo : à côté de l'heure. Sa carte n'existe que le temps du vol */
const ciel = document.createElement('div'); ciel.className = 'carte'; ciel.dataset.coul = 'meteo'; ciel.hidden = true; ciel.innerHTML = '<span class="face seul"><span class="dessin"></span></span>'; table.append(ciel);
const carteDe = id => id === 'reglages' ? roue : id === 'meteo' ? ciel : cartes[P.findIndex(p => p.id === id)];

/* bus, Pixel, sa main de cartes, roue (les réglages) : [x, y, échelle] ; pixel : [gauche, haut, largeur] (la hauteur suit) ; menu : [x, y, devant, derrière, écart, suite] */
const PLACE = {
  pi:     { bus: [664, 176, 1], pixel: [130, 4, 380], main: [316, 376, .54], bulle: [328, 20], menu: [400, 270, 1.28, .84, 222, 176], mbulle: [400, 20], roue: [733, 78, .36] },
  couche: { bus: [775, 156, .94], pixel: [268, -8, 340], main: [434, 322, .47], bulle: [446, 10], menu: [445, 236, 1.12, .76, 204, 160], mbulle: [445, 12], roue: [840, 60, .32] },
  debout: { bus: [306, 146, .82], pixel: [4, 262, 403], main: [205, 676, .53], bulle: [205, 300], menu: [205, 312, 1.44, .74, 102, 230], mbulle: [205, 30], roue: [357, 62, .32] },
};
/* sur le Pi, il est au milieu, sans rien dans les mains : ses cartes sont dans le bouton du haut, à droite (pile). repos.js */
PLACE.centre = { ...PLACE.pi, bus: [702, 242, .8], pixel: [210, 4, 380], bulle: [400, 20], pile: [734, 58, .22] };
const auCentre = () => Pont.ici === 'pi' && fmt() === 'pi', placeIci = () => PLACE[auCentre() ? 'centre' : fmt()];
/* le menu tourne en rond : de combien une carte est à droite (ou à gauche) de celle du milieu */
const ecart = i => { const d = (((i - pos) % N) + N) % N; return d > N / 2 ? d - N : d; };
function placer() {
  const f = fmt(), L = placeIci(), pile = L.pile, menu = etat === 'menu', glisse = table.classList.contains('glisse');
  table.dataset.etat = etat; table.toggleAttribute('data-centre', !!pile); if (!C.bus) bus.classList.remove('vu'); const sansBus = !C.bus, dx = sansBus && f === 'pi' && !pile ? 80 : 0, haut = utile();      // pas de bus : il se met au milieu
  cartes.forEach((c, i) => {
    let x, y, r, s, z, o = 1, t = 0, saute = false;
    if (!menu) {                                        // un petit éventail dans ses mains
      const k = mod(i - haut), d = k - (N - 1) / 2, a = d * 10 * Math.PI / 180, [mx, my, ms] = L.main, R = 380 * ms;      // la carte utile est sur le dessus
      s = ms; x = mx + dx + R * Math.sin(a); y = my + R * (1 - Math.cos(a)); r = d * 10; z = 20 - k; c.classList.toggle('dessus', !k); c.dataset.d = '';
      c.style.transitionDelay = (N - 1 - k) * 20 + 'ms'; if (pile) { [x, y, s] = pile; r = 0; }
    } else {
      const d = ecart(i), a = Math.abs(d), w = Math.max(0, 1 - a), sg = Math.sign(d);
      const [mx, my, grand, petit, premier, suite] = L.menu;
      s = petit + w * (grand - petit); x = mx + sg * (Math.min(a, 1) * premier + Math.max(0, a - 1) * suite); y = my + (f === 'debout' ? Math.min(a, 1) * 372 : a * a * 11);   // held upright: the neighbours wait under the card
      r = Kit.clamp(d, -2.6, 2.6) * (glisse ? 7 : 5); z = 100 - Math.round(a * 10); o = a > 2.6 ? 0 : 1; t = Math.max(0, 1 - a * 1.15);
      c.style.transitionDelay = glisse ? '0ms' : Math.min(a, 4) * 35 + 'ms';
      if (c.dataset.d && Math.abs(c.dataset.d - d) > N / 2) { c.style.transition = 'none'; saute = true; } c.dataset.d = d;      // elle repart de l'autre bout : sans traverser l'écran
    }
    c.style.transform = `translate(${x - 100}px,${y - 140}px) rotate(${r}deg) scale(${s})`; c.style.zIndex = z; c.style.opacity = o; c.style.visibility = o ? '' : 'hidden';
    $('.voile', c).style.opacity = menu ? (1 - t) * .3 : 0; $('.loge', c).style.opacity = Kit.clamp(t * 2 - 1, 0, 1); $('.info', c).style.opacity = menu ? t : 0;
    if (saute) { void c.offsetWidth; c.style.transition = ''; }
    c.classList.toggle('tenue', menu && i === mod(Math.round(pos)));
    Object.assign(c.dataset, { s, r, x, y });
  });
  const [bx, by, bs] = L.bus;
  bus.style.transform = menu ? `translate(${innerWidth + 100}px,${by - 140}px) rotate(14deg) scale(${bs})` : `translate(${bx - 100}px,${by - 140}px) scale(${bs})`;
  Object.assign(bus.dataset, { x: bx, y: by, s: bs, r: 0 });
  const [rx, ry, rs] = L.roue; roue.style.transform = `translate(${rx - 100}px,${(menu ? ry : -120) - 140}px) rotate(6deg) scale(${rs})`; Object.assign(roue.dataset, { x: rx, y: ry, s: rs, r: 6 });
  roue.style.opacity = menu ? 1 : 0; roue.style.visibility = menu ? '' : 'hidden'; roue.tabIndex = menu ? 0 : -1;
  bus.style.opacity = menu || sansBus ? 0 : 1; bus.style.visibility = menu || sansBus ? 'hidden' : '';
  const v = $('#table .visage'), [vx, vy, vw] = L.pixel;
  Object.assign(v.style, { left: vx + dx + 'px', top: vy + 'px', width: vw + 'px', height: vw * 1.25 + 'px', opacity: menu ? 0 : 1, transform: menu ? 'translateY(60px) scale(.8)' : '', pointerEvents: menu ? 'none' : '' }); v.tabIndex = menu ? -1 : 0;
  if (!menu) { const q = $('.temps').getBoundingClientRect(); if (q.width) Object.assign(ciel.dataset, { x: q.left + q.width / 2 - Cadre.x, y: q.top + q.height / 2 - Cadre.y, s: .3, r: 0 }); }
}
/* la carte du devant s'anime : son dessin s'efface, Pixel en sort et la mime */
let mimer = 0, devant = -1;
function animerDevant(attente = 0) {
  clearTimeout(mimer); if (etat !== 'menu') return; const i = mod(Math.round(pos));
  if (i === devant) return; dessins(-1);
  mimer = setTimeout(() => { if (etat !== 'menu' || mod(Math.round(pos)) !== i || !table.classList.contains('on')) return; dessins(i); loges[i].joue(MIME[P[i].id]); }, Kit.calme ? 0 : attente);
}
function dessins(i) { devant = i; cartes.forEach((c, k) => { const d = $('.dessin', c); d.style.opacity = k === i ? 0 : ''; d.style.transform = k === i ? 'scale(.4)' : ''; $('.loge', c).style.visibility = k === i ? '' : 'hidden'; }); }
function bulleTable(texte, ms = 3000) {
  if (etat !== 'menu') window.Repos?.lever(); const L = placeIci(), B = $('#table .bulle'), [x, y] = etat === 'menu' ? L.mbulle : L.bulle;
  B.style.left = x + (etat !== 'menu' && fmt() === 'pi' && !C.bus && !auCentre() ? 80 : 0) + 'px'; B.style.top = y + 'px'; B.style.translate = '-50% 0'; dire('table', texte, ms);
  if (etat !== 'menu' && fmt() !== 'debout') B.style.left = Math.max(parseFloat(B.style.left), $('.haut').getBoundingClientRect().right - Cadre.x + 14 + B.offsetWidth / 2) + 'px';      // pas sur la météo
}
function cacherMatin() { $('.matin').classList.add('non'); }

/* accueil */
/** L'heure change : l'accueil suit. Le bus n'est là que le matin ; le soir, Pixel a sommeil. */
function changerMoment(m) {
  const neuf = moment !== m; moment = m; html.dataset.moment = m; ecrireHaut();
  if (neuf || !visages.table.pose) { visages.table.pose = true; visages.table.humeur(window.Repos ? Repos.humeur() : m === 'soir' ? 'tient-soir' : null); } placer(); window.Repos?.decor();
}
/** Le haut de l'accueil et la carte du bus : l'heure, le temps qu'il fait, la date et une chose utile. Ne redessine que ce qui a changé. */
let ecritHaut = '';
function ecrireHaut() {
  const t = C.meteo && C.meteo.heures[0], soir = moment === 'soir', B = C.bus, signature = [C.heure, t && t.ciel + t.t, C.jour, B && [B.ligne, B.dans, B.heure, B.arret, B.direct], soir && [reveil.actif, reveil.heure], C.cours[0]?.nom, C.coursJour, INFO.ecole, fmt(), Themes.actuel].join('|');
  if (signature === ecritHaut) return; ecritHaut = signature;
  $('.heure').textContent = C.heure; $('.temps').hidden = !t;
  if (t) { $('.temps').replaceChildren(dessin(modules.meteo.dessins[t.ciel] || modules.meteo.dessins.nuage, fmt() === 'pi' ? 46 : 42, 'currentColor'), Object.assign(document.createElement('b'), { textContent: t.t + '°' })); $('.temps').setAttribute('aria-label', `Météo : ${t.t} degrés`); $('.dessin', ciel).replaceChildren(dessin(modules.meteo.dessins[t.ciel] || modules.meteo.dessins.nuage, 96)); }
  $('.matin span').textContent = soir && reveil.possible ? (reveil.actif ? reveil.jour || 'Demain' : 'Demain') : C.jour;
  /* le soir, le réveil ; sinon les devoirs (l'après-midi) ou le prochain cours. Rien à dire : juste la date */
  const c = C.cours[0], mot = soir && reveil.possible ? (reveil.actif ? 'Réveil ' + reveil.heure : 'Pas de réveil') : !C.ecole ? '' : moment === 'apres' && C.devoirs.length ? INFO.ecole : c ? `${c.nom} ${C.coursJour === 'Aujourd’hui' ? '' : C.coursJour.toLowerCase() + ' '}à ${c.h}` : '';
  $('.matin button').textContent = mot; $('.matin button').hidden = !mot;
  if (B) { $('.devant .nom', bus).textContent = B.ligne ? 'Bus ' + B.ligne : 'Bus'; $('.devant .gros', bus).textContent = B.dans; $('.detail .nom', bus).textContent = B.direct ? 'En direct' : 'Passe à'; $('.detail .gros', bus).textContent = B.heure; $('.detail .quand', bus).textContent = B.arret.length > 15 ? B.arret.slice(0, 14) + '…' : B.arret; bus.setAttribute('aria-label', `Bus ${B.ligne} dans ${B.dans} minutes${B.direct ? ', en direct' : ''}`); }
}
function montrerMatin(ms = 3500) { $('.matin').classList.remove('non'); apres(ms, cacherMatin); }
/* les vraies données arrivent, ou la minute tourne : l'accueil suit, sans rien interrompre */
function suivreHeure() { const m = momentIci(), la = $('.ecran.on:not(#alerte)')?.id; if (moment !== m && !['nuit', 'reveil'].includes(la) && !(moment === 'lever' && m === 'matin')) changerMoment(m); else { ecrireHaut(); if (la === 'table') placer(); } infos(); }
$('.heure').onclick = () => { stop(); taire('table'); montrerMatin(); visages.table.joue(moment === 'soir' ? 'lumieres-baille' : 'idee'); };
$('.temps').onclick = e => { taire('table'); cacherMatin(); ouvrirEcran('meteo', e.currentTarget); };
$('.matin button').onclick = e => { if (moment === 'soir' && reveil.possible) dormir(); else ouvrirEcran('ecole', e.currentTarget); };
/* le soir, plus personne ne touche l'écran : il bâille, et la nuit tombe */
let calmeDepuis = 0; addEventListener('pointerdown', () => { calmeDepuis = 0; }, true);
setInterval(() => {
  if (moment !== 'soir' || etat !== 'accueil' || enVol || !table.classList.contains('on') || document.hidden || window.Ancien?.ouvert) { calmeDepuis = 0; return; }
  calmeDepuis++; if (calmeDepuis === 20 && !Kit.calme) visages.table.joue('lumieres-baille'); if (calmeDepuis >= 90 && tard() && Pont.ici === 'pi') dormir(true);
}, 1000);
/* le Pi laissé sur un autre écran revient à l'accueil, dix minutes après la dernière touche (deux, l'heure du coucher passée : il pourra dormir). Un minuteur qui tourne reste, une conversation aussi */
let seulDepuis = 0, seulSur = ''; for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { seulDepuis = 0; }, true);
if (Pont.ici === 'pi') setInterval(() => {
  const S = Pont.S, la = $('.ecran.on:not(#alerte)')?.id || '', ou = la + etat; if (ou !== seulSur) { seulSur = ou; seulDepuis = 0; }
  if (enVol || ['', 'nuit', 'reveil'].includes(la) || (la === 'table' && etat === 'accueil') || window.Ancien?.ouvert || (la === 'minuteur' && S.timer?.running) || (la === 'parler' && (S.voix?.on || (S.chat?.phase || 'idle') !== 'idle'))) { seulDepuis = 0; return; }
  if (++seulDepuis >= (tard() ? 120 : 600)) { seulDepuis = 0; Kit.aller('accueil'); }
}, 1000);
/** seul : personne ne l'a demandé. Le toucher ramènera à l'accueil (ecrans/nuit.js). */
function dormir(seul = false) { calmeDepuis = 0; if (enVol) return; stop(); taire('table'); cacherMatin(); paupieres(() => { if (window.Repos) Repos.seul = seul; Kit.aller('nuit'); }); }
/** L'écran se ferme comme des paupières, change, puis s'éclaircit. */
function paupieres(puis) {
  if (Kit.calme) return puis(); enVol = true; const n = ++vols, e = document.createElement('div'); e.className = 'vol paupieres'; e.innerHTML = '<i></i><i></i>'; document.body.append(e);
  const [h, b] = e.children, o = { duration: 420, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'forwards' }; b.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], o);
  h.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], o).onfinish = () => { if (n !== vols) return; puis(); enVol = false; e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, delay: 60, fill: 'forwards' }).onfinish = () => e.remove(); };
}
$('.visage').onclick = () => { if (etat !== 'accueil') return; cacherMatin(); bulleTable(`Niveau ${C.pixel.niveau} · ${bourse.pieces} ${bourse.pieces > 1 ? 'pièces' : 'pièce'}`); visages.table.joue('rire'); };
bus.onclick = () => {
  cacherMatin(); taire('table'); const f = $('.face', bus); f.classList.remove('tour'); void f.offsetWidth; f.classList.add('tour');
  setTimeout(() => bus.classList.toggle('vu'), Kit.calme ? 0 : 150);
  if (!bus.classList.contains('vu')) visages.table.joue('surpris');
};
/** Toutes ses cartes, étalées. i : celle qui passe devant (sinon, la carte utile). */
function ouvrirMenu(i = utile()) { stop(); cacherMatin(); taire('table'); etat = 'menu'; pos = i; placer(); Kit.ici('menu'); dessins(-1); animerDevant(420); }
/** Une carte touchée dans sa main : celle du dessus, dont on voit le dessin, s'ouvre ; une autre passe devant, toutes étalées. */
function piocher(i) { if (i < 0 || enVol) return; if (i !== utile()) return ouvrirMenu(i); cacherMatin(); taire('table'); ouvrirEcran(P[i].id, cartes[i]); }

/* le doigt sur la main */
let geste = null;
table.addEventListener('pointerdown', e => { if (e.target.closest('.retour,.bus,.roue,.haut,.matin,.visage')) return; geste = { x: e.clientX, y: e.clientY, p: pos, c: e.target.closest('.carte'), bouge: false }; });
addEventListener('pointermove', e => {
  if (!geste) return; const dx = e.clientX - geste.x, dy = e.clientY - geste.y;
  if (!geste.bouge && Math.hypot(dx, dy) > 10) { geste.bouge = true; if (etat === 'menu') { clearTimeout(mimer); table.classList.add('glisse'); taire('table'); } }
  if (!geste.bouge) return;
  if (etat === 'accueil') { if (dy < -30) { geste = null; ouvrirMenu(); } return; }
  pos = geste.p - dx / (fmt() === 'debout' ? 240 : 200); placer(); if (devant >= 0 && mod(Math.round(pos)) !== devant) dessins(-1);
});
function lacher(e) {
  if (!geste) return; const g = geste; geste = null; table.classList.remove('glisse');
  if (g.bouge) { if (etat === 'menu') { pos = Math.round(pos); placer(); animerDevant(260); } return; }
  if (!g.c || e.type === 'pointercancel') return;
  if (etat === 'accueil') { piocher(cartes.indexOf(g.c)); return; }
  toucher(cartes.indexOf(g.c));
}
addEventListener('pointerup', lacher); addEventListener('pointercancel', lacher);
cartes.forEach((c, i) => c.addEventListener('click', e => { if (e.detail === 0) etat === 'menu' ? toucher(i) : piocher(i); }));
function toucher(i) {
  if (i < 0) return; const porte = P[i], c = cartes[i], d = Math.round(ecart(i)), autre = d !== 0; pos = Math.round(pos + d); stop(); taire('table'); placer();
  apres(autre ? 380 : 0, () => ouvrirEcran(porte.id, c));
}

/* ---------- la signature : la carte se retourne et sa couleur remplit l'écran ---------- */
let garde = 2, dOu = 'accueil';      // dOu : d'où l'écran a été ouvert (l'accueil ou le menu), là où Retour ramène
function fabriquerVol(g, coul, face) {
  const vol = document.createElement('div'); vol.className = 'vol'; const piv = document.createElement('div'); piv.className = 'pivot'; piv.dataset.coul = face.closest('[data-coul]').dataset.coul;
  const gx = g.x + Cadre.x, gy = g.y + Cadre.y; piv.style.left = gx - 100 + 'px'; piv.style.top = gy - 140 + 'px';      // le vol couvre tout l'écran, bordure comprise
  const recto = face.cloneNode(true); recto.classList.remove('tour'); const de = recto.querySelector('.dessin'); if (de) { de.style.opacity = ''; de.style.transform = ''; }
  const verso = document.createElement('div'); verso.className = 'verso';
  piv.append(recto, verso); vol.append(piv); document.body.append(vol);
  const S = Math.max(innerWidth / 176, innerHeight / 256) * 1.1, dx = innerWidth / 2 - gx, dy = innerHeight / 2 - gy;
  return { vol, piv, k: [{ transform: `translate(0px,0px) rotate(${g.r}deg) scale(${g.s}) rotateY(0deg)` }, { transform: `translate(${dx * .25}px,${dy * .25 - 30}px) rotate(0deg) scale(${g.s * 1.16}) rotateY(40deg)`, offset: .3 }, { transform: `translate(${dx}px,${dy}px) rotate(0deg) scale(${S}) rotateY(180deg)` }] };
}
const lireGeo = el => ({ x: +el.dataset.x, y: +el.dataset.y, s: +el.dataset.s, r: +el.dataset.r });
/* la carte s'envole et devient l'écran ; « puis » affiche l'écran dessous */
function envoler(g, coul, face, el, puis) {
  enVol = true; const n = ++vols, v = fabriquerVol(g, coul, face); el.style.visibility = 'hidden';
  v.piv.animate(v.k, { duration: 500, easing: 'cubic-bezier(.45,.05,.2,1)', fill: 'forwards' }).onfinish = () => {
    if (n !== vols) return; el.style.visibility = ''; puis();
    v.vol.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }).onfinish = () => { v.vol.remove(); enVol = false; };
  };
}
function ouvrirEcran(ecran, el) {
  if (enVol) return; stop(); dOu = table.classList.contains('on') ? etat : 'accueil'; if (Kit.calme) { Kit.aller(ecran); return; }
  const carte = el.classList.contains('carte'), face = $('.face', carteDe(ecran));
  garde = Math.round(pos); const r = el.getBoundingClientRect(), g = carte ? lireGeo(el) : { x: r.left + r.width / 2 - Cadre.x, y: r.top + r.height / 2 - Cadre.y, s: .5, r: 0 };
  envoler(g, COUL(ecran), face, el, () => Kit.aller(ecran));
}
/* le retour : la couleur se replie dans sa carte */
function replier(coul, avant, cible) {
  enVol = true; const n = ++vols;
  const cache = document.createElement('div'); cache.className = 'vol'; cache.style.background = coul; document.body.append(cache);
  cache.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 130, fill: 'forwards' }).onfinish = () => {
    if (n !== vols) return; table.classList.add('glisse'); avant(); table.classList.add('glisse'); placer();
    const c = cible(); c.style.visibility = 'hidden'; void c.offsetWidth; table.classList.remove('glisse');
    const v = fabriquerVol(lireGeo(c), coul, $('.face', c)); cache.remove(); enVol = true;
    v.piv.animate(v.k, { duration: 460, easing: 'cubic-bezier(.45,.05,.2,1)', direction: 'reverse', fill: 'both' }).onfinish = () => { c.style.visibility = ''; v.vol.remove(); enVol = false; if (etat === 'menu') reprendre(); };
  };
}
function revenir(ecran) {
  if (enVol) return; stop(); const ou = dOu, i = P.findIndex(p => p.id === ecran), la = i < 0 ? garde : i;      // des réglages, on revient à la carte qu'on tenait
  if (Kit.calme) { Kit.aller(ou); pos = la; placer(); return; }
  replier(COUL(ecran), () => { Kit.aller(ou); pos = la; placer(); }, () => carteDe(ecran));
}
/* les écrans qui se ferment : le menu reprend, avec Pixel dans la carte qu'on vient de quitter */
function reprendre() { devant = -1; dessins(-1); animerDevant(120); }
$$('.retour').forEach(b => {
  b.innerHTML = FLECHE + 'Retour';
  b.onclick = () => { const s = b.closest('.ecran').id; if (modules[s]?.retour?.()) return; if (s === 'table') { stop(); taire('table'); etat = 'accueil'; dessins(-1); placer(); Kit.ici('accueil'); visages.table.joue('salut'); } else revenir(s); };
});
