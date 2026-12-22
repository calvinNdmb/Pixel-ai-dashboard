/* Ce que tous les écrans partagent : l'heure du jour, la bourse, le son, Pixel en 3D et ses bulles.
   Les fichiers coeur, cartes, ecole, exo, monpixel, couleurs, alerte et aller se suivent (index.html) et partagent leurs const du haut. */
const C = Contenu, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const html = document.documentElement, fmt = () => html.dataset.format; html.dataset.ici = Pont.ici;
const ENCRE = 'var(--encre)', CLAIR = 'var(--vif)';      // pour un dessin posé dans la page : la couleur suit le thème
const COUL = id => Themes.ecran(id).c;                   // le fond d'un écran, en ce moment
const devoirs = () => { const n = C.devoirs.filter(d => !d.fait).length; return n ? n + (n > 1 ? ' devoirs' : ' devoir') : 'Tout est fait'; };
/* le mot en bas de chaque carte : rien, plutôt qu'une chose qu'on ne sait pas */
const INFO = {
  get ecole() { return !C.ecole ? '' : devoirs(); }, get exo() { return C.serie.fait >= C.serie.total ? 'Bravo !' : C.serie.fait + ' sur ' + C.serie.total; },
  get pixel() { return C.pixel.ventre <= 2 ? 'Petit creux' : bourse.pieces + (bourse.pieces > 1 ? ' pièces' : ' pièce'); }, jeux: '', parler: '', lumieres: '', minuteur: '',
};
const ROUTES = ['ecole', 'exo', 'pixel', 'jeux', 'parler', 'lumieres', 'minuteur', 'meteo', 'reglages', 'nuit', 'reveil'];
Kit.ECRANS.push('jeux', 'parler', 'lumieres', 'minuteur', 'meteo', 'reglages', 'nuit', 'reveil');
const FLECHE = '<svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M3 0h2v1H4v1H3v1h5v2H3v1h1v1h1v1H3V7H2V6H1V5H0V3h1V2h1V1h1z"/></svg>';
/* une icône d'un seul ton, ses détails percés dedans */
const melange = (a, b) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * .55 + parseInt(b.slice(i, i + 2), 16) * .45).toString(16).padStart(2, '0')).join('');
/* une icône du kit est une image : elle est redessinée quand le thème change */
const iconeDe = (id, nom, t) => { const r = Themes.ecran(id); return icone(nom, t, r.encre, r.c); };
/* le sac et le bus ont besoin d'un second ton du même camaïeu pour rester lisibles ; Pixel a sa vraie silhouette */
const icone = (nom, t, col, fond) => nom === 'pixel' ? Kit.silhouette(t, col) : Kit.icone(nom, t, nom === 'ecole' || nom === 'bus' ? { a: col, d: col, k: col, b: melange(col, fond), c: melange(col, fond), w: null } : col);
const anime = (el, k, o) => Kit.calme ? null : el.animate(k, o);
const plat = (id, t) => Kit.plat(id, t, Themes.theme.plat);

let attentes = [];
const apres = (ms, fn) => attentes.push(setTimeout(fn, ms));
const stop = () => { attentes.forEach(clearTimeout); attentes = []; };

/* ---------- l'heure qu'il est : elle décide de la carte du dessus, du bus, du temps qu'il fait et de la lumière ---------- */
const MOMENTS = { lever: { carte: 'ecole' }, matin: { carte: 'ecole' }, apres: { carte: 'exo' }, soir: { carte: 'lumieres' }, nuit: { carte: 'lumieres' } };
/** Ses heures d'aujourd'hui, en minutes (habitudes.horaires). Le week-end a les siennes ; avant 5 h 30, c'est encore la soirée de la veille. */
function horairesIci() {
  const d = new Date(), m = d.getHours() * 60 + d.getMinutes(), h = Pont.S.habitudes?.horaires || {}, w = h.weekend || {}, soir = new Date(d - (m < 330 ? 864e5 : 0)).getDay();
  return { m, coucher: ([5, 6].includes(soir) ? w.coucher : null) ?? h.coucher ?? 1260, lever: ([0, 6].includes(d.getDay()) ? w.reveil : null) ?? h.reveil ?? 450 };
}
const depuis = (debut, x) => (x - debut + 2880) % 1440;      // les minutes passées depuis cette heure-là : un coucher à minuit vient bien après 21 h
/** Le moment de la journée, à l'horloge. Le matin commence une heure avant son lever, à 6 h au plus tard ; le soir, une heure et demie avant son coucher. */
function momentIci() {
  const { m, coucher, lever } = horairesIci(), debut = Math.min(lever, 420) - 60, t = depuis(debut, m);
  return t >= depuis(debut, coucher - 90) ? 'soir' : t < depuis(debut, 720) ? 'matin' : 'apres';
}
/** L'heure de dormir est passée : le soir, l'écran s'endort tout seul si personne ne le touche. */
function tard() { const { m, coucher } = horairesIci(); return depuis(330, m) >= depuis(330, coucher); }
/** L'heure d'être debout : son lever est passé, et aucun réveil ne doit encore sonner ce matin. */
function debout() {
  const { m, coucher, lever } = horairesIci(), r = Pont.S.reveil || {}, j = (new Date().getDay() + 6) % 7;
  if (m < 720 && r.days?.includes(j) && enMin(r.times?.[j > 4 ? 1 : 0] || '0:00') > m) return false;
  return depuis(lever, m) < depuis(lever, coucher);
}
const enMin = h => { const [a, b] = h.split(':'); return a * 60 + +b; }, enHeure = m => { m = (m + 1440) % 1440; return (m / 60 | 0) + ':' + String(m % 60).padStart(2, '0'); };
/* le réveil : celui du Pi (pixel/reveil.py), réglé dans Nuit ; il sonne dans Réveil. heure : la prochaine fois qu'il sonne. Le téléphone sans Pi a le sien (l'appli Horloge) */
const reveil = {
  get possible() { return Pont.ici !== 'local'; }, get etat() { return Pont.S.reveil; }, get actif() { return !!(Pont.S.reveil.next || Pont.S.reveil.snooze); }, get encore() { return !!Pont.S.reveil.snooze; },
  get heure() { const r = Pont.S.reveil; return (r.next || r.times?.[[0, 6].includes(demain().getDay()) ? 1 : 0] || '07:00').replace(/^0/, ''); }, get jour() { return Pont.S.reveil.day || ''; },
};
const demain = () => new Date(Date.now() + (new Date().getHours() < 12 ? 0 : 864e5));
let moment = momentIci(); html.dataset.moment = moment;
const heureIci = () => C.heure;

/* ---------- la bourse : on gagne des pièces en travaillant et en jouant, on les dépense en skins, en habits et en thèmes ---------- */
/* Elle est chez Pixel (pixel/boutique.py et pixel/cartes.py) : ici, on ne fait que la lire. */
const PRIX = C.boutique, bourse = { get pieces() { return Pont.S.boutique.pieces; }, get acquis() { return new Set(Pont.S.cartes.acquis); } };
const aLui = (sorte, id) => !PRIX[sorte]?.[id] || Pont.S.cartes.acquis.includes(sorte + ':' + id);
/** Un jeu gagné. Pixel compte (et s'arrête au plafond du jour) ; rend ce qui est vraiment gagné. */
function gagner(n) { const j = Pont.S.cartes.jeux, v = Math.min(n, 10, Math.max(0, j.max - j.gagne)); return v > 0 && Pont.agir('cartes.jeu', { n: v }) ? v : 0; }
const PIECE = ['..####..', '.######.', '###..###', '###..###', '###..###', '###..###', '.######.', '..####..'];
/** Une pièce et un nombre. */
function sous(n, taille = 20) { const e = document.createElement('span'), b = document.createElement('b'); e.className = 'sous'; b.textContent = n; e.append(dessin(PIECE, taille, 'currentColor'), b); return e; }
/** Le nombre défile jusqu'à la nouvelle somme. */
function defiler(b, de, vers) {
  if (Kit.calme || de === vers) { b.textContent = vers; return; } const n = Math.min(14, Math.abs(vers - de)); let k = 0;
  const pas = () => { b.textContent = Math.round(de + (vers - de) * ++k / n); if (k < n && b.isConnected) setTimeout(pas, 42); }; pas();
}
/** Le gain d'une fin de partie, puis tout ce qu'on a. */
function lot(n) {
  const e = document.createElement('div'), avant = bourse.pieces, t = sous(avant, fmt() === 'pi' ? 26 : 22); e.className = 'lot'; e.innerHTML = `<b>+${n}</b>`; e.append(t);
  setTimeout(() => defiler($('b', t), Math.max(0, bourse.pieces - n), bourse.pieces), Kit.calme ? 60 : 750); return e;      // le temps que Pixel ait compté
}

/* ---------- le son : seulement là où il sert (le réglage du son, le réveil) ---------- */
const son = {
  volume: Pont.S.cartes.son ?? 60, ctx: null,
  /** hz : la note ; force : de 0 à 1 ; quand : dans combien de secondes ; volume : celui des réglages, sauf si on en donne un. */
  note(hz, { force = 1, quand = 0, duree = .09, volume = son.volume } = {}) {
    if (!volume) return; try {
      const c = son.ctx ||= new AudioContext(); if (c.state !== 'running') { c.resume(); if (c.state !== 'running') return; }      // pas encore touché : les notes ne s'empilent pas
      const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + quand; o.type = 'square'; o.frequency.value = hz;
      g.gain.setValueAtTime(.13 * force * (volume / 100) ** 1.6, t); g.gain.exponentialRampToValueAtTime(.0001, t + duree); o.connect(g).connect(c.destination); o.start(t); o.stop(t + duree + .02);
    } catch { /* pas de son ici */ }
  },
};

/* ---------- Pixel en 3D : un seul, qui va là où on l'appelle ---------- */
let enVol = false, vols = 0, etat = 'accueil';
const main = $('#table .main');
/* un appui long sur lui : 2D ou 3D (kit/pixel3d.js). Il le dit là où il a une bulle libre */
function enVue(plat) {
  const la = $('.ecran.on:not(#alerte)')?.id, mot = plat ? 'Mode 2D' : 'Mode 3D'; try { navigator.vibrate?.(18); } catch { /* pas de vibreur */ }
  if (la === 'table') bulleTable(mot, 1300); else if (la === 'pixel') dire('pixel', mot, 1300);
}
/* à l'accueil il tient ses cartes : elles suivent ses mouvements. Sur le Pi, il n'a rien dans les mains (repos.js) */
const suivre = (px, u) => { if (etat !== 'accueil') return; const g = px.group.position; main.style.translate = `${(Kit.clamp(g.x, -2, 2) * u).toFixed(1)}px ${(Kit.clamp(-g.y, -5, 4) * u).toFixed(1)}px`; };
const troisD = Kit.pixel3d({ occupe: () => enVol, vue: enVue }), ombre = id => () => Themes.ombre(COUL(id));
const encrer = () => troisD.encres(el => { const e = el && el.closest('[data-coul],.ecran'); return Themes.encres(e ? e.id === 'alerte' ? 'bus' : e.dataset.coul || e.id : ''); });
encrer();
const visages = {
  table: troisD.poser($('#table .visage'), Pont.ici === 'pi' ? { ombre: '#0B1226', get force() { return moment === 'soir' ? .4 : 0; } } : { tient: true, force: 0, image: suivre }),
  ecole: troisD.poser($('#ecole .tete'), { ombre: ombre('ecole') }),
  exo: troisD.poser($('#exo .tete'), { ombre: ombre('exo') }),
  pixel: troisD.poser($('#pixel .grandface'), { ombre: ombre('pixel') }),
  alerte: troisD.poser($('#alerte .grandface'), { ombre: ombre('bus') }),
};
/* dans le menu, il mime la carte du devant */
const MIME = { ecole: 'k-lire', exo: 'compte', pixel: 'k-faim', jeux: 'danse', parler: 'k-parle', lumieres: 'idee', minuteur: 'heure' };

/* ---------- bulles : une phrase, puis elle s'en va ---------- */
let finBulle = {};
function dire(ecran, texte, ms = 3000) {
  const b = $(`#${ecran} .bulle`), boite = b.closest('.passant');
  b.textContent = texte; b.classList.remove('non'); boite?.classList.remove('non');
  clearTimeout(finBulle[ecran]); finBulle[ecran] = setTimeout(() => taire(ecran), ms);
}
/* il vient sans rien dire : sa tête suffit */
function montrer(ecran, ms) { const b = $(`#${ecran} .bulle`); b.style.display = 'none'; dire(ecran, '', ms); }
function taire(ecran) { clearTimeout(finBulle[ecran]); const b = $(`#${ecran} .bulle`), boite = b.closest('.passant'); if (boite) { boite.classList.add('non'); visages[ecran].part(); } else b.classList.add('non'); }
