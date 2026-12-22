/* ---------- mon Pixel : on le nourrit, on change son skin ---------- */
let vue = 'manger';
const rangee = $('#pixel .rangee'), muet = () => annoncer('Pixel ne répond pas.');
function jauge(neuf = -1) {
  const v = $('#pixel .ventre'), n = C.pixel.ventre; v.setAttribute('role', 'img'); v.setAttribute('aria-label', `Ventre ${n} sur ${C.pixel.ventreMax}`);
  v.innerHTML = Array.from({ length: C.pixel.ventreMax }, (_, i) => `<i class="${i < n ? 'plein' : ''} ${neuf >= 0 && i >= neuf && i < n ? 'neuf' : ''}"></i>`).join(''); v.dataset.n = n;
}
/* ---------- les repas : chez Pixel (pixel/nourrir.py). Le plat part tout de suite ; sa réaction dit s'il le mange ---------- */
const gouts = () => Pont.S.nourrir.gouts || {}, enPause = () => Pont.S.nourrir.on === false;
/** Six plats de son menu : son préféré, ceux qu'il aime, puis un qu'il ne connaît pas bien et un qu'il n'aime pas. */
function carte() {
  const g = gouts(), a = g.aime || [], d = g.deteste || [], autres = ['pomme', 'pizza', 'soupe', 'banane', 'pates', 'lait', 'glace', 'carotte', 'croissant', 'fraise', 'burger', 'cookie'].filter(i => i !== g.prefere && !a.includes(i) && !d.includes(i));
  const l = [g.prefere, ...a.slice(0, 3), autres[0], d[0], ...a.slice(3), ...autres.slice(1)];
  return [...new Set(l.filter(i => i && PixelPlats[i]))].slice(0, 6);
}
let repas = null, tenu = false, vuRepas = Pont.S.nourrir.dernier?.id || 0, menuVu = '';
const signature = () => [enPause(), carte()].join();
/* ce qu'il fait et ce qu'il dit après un plat, selon sa vraie réaction */
const REACTIONS = { prefere: ['amoureux', 'Mon préféré !'], aime: ['amoureux', 'J’adore !'], miam: ['succes', 'Miam !'], legume: ['fier', 'Je suis fort !'], robot: ['surpris', 'Recharge !'], sucre: ['danse', 'Trop de sucre !'],
  eclate: ['repu', 'Trop mangé !'], beurk: ['manger-beurk', 'Beurk…'], refuse: ['manger-beurk', 'Non merci.'], plein: ['repu', 'Plus faim !'] };
function reagir(r) { const [anim, mot] = REACTIONS[r] || REACTIONS.miam; visages.pixel.joue(anim); dire('pixel', mot, 2200); }
const secouer = b => anime(b, [{ rotate: '0deg' }, { rotate: '-9deg' }, { rotate: '9deg' }, { rotate: '0deg' }], { duration: 320 });
const revient = (b, de) => anime(b, [{ translate: de }, { translate: '0px 0px' }], { duration: 350, easing: 'cubic-bezier(.34,1.56,.64,1)' });
function nourrir(b) {
  const v = visages.pixel, d = Pont.S.nourrir.dernier, de = b.style.translate || '0px 0px'; b.style.translate = '';
  if (repas || (d && Math.abs(Pont.maintenant() - d.t) < 6000)) { secouer(b); revient(b, de); dire('pixel', 'Je mâche encore !', 1500); return; }      // pixel/nourrir.py, MEAL_GAP
  const a = b.getBoundingClientRect(), m = v.bouche(), [tx, ty = '0'] = de.split(' ');
  if (!Pont.agir('nourrir.donner', { plat: b.dataset.plat })) { revient(b, de); muet(); return; }
  const dx = parseFloat(tx) + m.x - a.left - a.width / 2, dy = parseFloat(ty) + m.y - a.top - a.height / 2;
  taire('pixel'); b.style.zIndex = 300; v.joue('mange');      // il ouvre la bouche pendant que le plat arrive
  const an = anime(b, [{ translate: de }, { translate: `${dx * .6}px ${dy - 60}px`, scale: '.7', offset: .4 }, { translate: `${dx}px ${dy}px`, scale: '.3', offset: .66 }, { translate: `${dx}px ${dy}px`, scale: '0', offset: .7 }, { translate: '0px 0px', scale: '0', offset: .72 }, { translate: '0px 0px', scale: '1' }], { duration: 950, easing: 'ease-in-out' });
  if (an) an.onfinish = () => b.style.zIndex = ''; else b.style.zIndex = '';
  repas = { b, an, debut: Date.now(), avant: C.pixel.ventre, fin: setTimeout(() => { repas = null; muet(); }, 4000) };
}
/** Sa réponse est là (la nôtre, ou un repas donné d'ailleurs). */
function mange(d) {
  const r = repas; repas = null; if (r) clearTimeout(r.fin);
  if (!$('#pixel').classList.contains('on')) return;
  const refus = d.reaction === 'plein' || d.reaction === 'refuse';
  if (refus) { if (r) { r.an?.cancel(); r.b.style.zIndex = ''; secouer(r.b); } reagir(d.reaction); return; }
  if (!r) visages.pixel.joue('mange');
  const neuf = r ? r.avant : +$('#pixel .ventre').dataset.n;
  setTimeout(() => { if (!$('#pixel').classList.contains('on')) return; jauge(neuf); }, Kit.calme || !r ? 0 : Math.max(0, 640 - (Date.now() - r.debut)));
  setTimeout(() => { if ($('#pixel').classList.contains('on')) reagir(d.reaction); }, Kit.calme ? 0 : r ? Math.max(0, 1000 - (Date.now() - r.debut)) : 900);
}
Pont.ecoute(['nourrir'], S => {
  const d = S.nourrir.dernier, id = d?.id || 0, neuf = id !== vuRepas && d; vuRepas = id; if (neuf) mange(d);
  if (!$('#pixel').classList.contains('on') || vue !== 'manger') return;
  if (!tenu && !repas && signature() !== menuVu) { etaler('manger'); jauge(); } else if (!neuf && !repas && +$('#pixel .ventre').dataset.n !== C.pixel.ventre) jauge();
});
$('#pixel .grandface').onclick = () => { if (!enVente()) dire('pixel', `Niveau ${C.pixel.niveau} · ${bourse.pieces} ${bourse.pieces > 1 ? 'pièces' : 'pièce'}`); visages.pixel.joue('rire'); };
function assiette(id) {
  const b = document.createElement('button'), nom = document.createElement('span'), l = PixelPlats[id].label, long = Math.max(...l.split(' ').map(m => m.length)) > 9;
  nom.textContent = l; nom.style.cssText = `white-space:normal;text-align:center;line-height:1.05;max-width:100%;${long || l.length > 11 ? 'font-size:17px' : ''}`;
  b.dataset.plat = id; b.append(plat(id, l.length > 11 ? 48 : 64), nom); let d = null;
  b.onpointerdown = e => { d = { x: e.clientX, y: e.clientY, tire: false }; tenu = true; try { b.setPointerCapture(e.pointerId); } catch {} b.classList.remove('entre'); };
  b.onpointermove = e => { if (!d) return; const x = e.clientX - d.x, y = e.clientY - d.y; if (!d.tire && Math.hypot(x, y) > 10) { d.tire = true; b.classList.add('tire'); } if (d.tire) b.style.translate = `${x}px ${y}px`; };
  b.onpointerup = e => {
    if (!d) return; const tire = d.tire; d = null; tenu = false; b.classList.remove('tire');
    if (tire) { const c = $('#pixel .grandface').getBoundingClientRect(); if (e.clientX > c.right + 20 || e.clientY > c.bottom + 20) { anime(b, [{ translate: b.style.translate }, { translate: '0px 0px' }], { duration: 350, easing: 'cubic-bezier(.34,1.56,.64,1)' }); b.style.translate = ''; return; } }
    nourrir(b);
  };
  b.onpointercancel = () => { d = null; tenu = false; b.style.translate = ''; b.classList.remove('tire'); };
  b.onclick = e => { if (e.detail === 0) nourrir(b); };
  return b;
}
/* ---------- la boutique : toucher ce qu'on n'a pas, il l'essaie. Un bouton vient sous lui : on l'achète, ou on passe à autre chose et il le rend ---------- */
let essai = null, etal = null;      // essai : ce qu'il a sur lui sans l'avoir, et ce qu'il avait avant ; etal : là où on achète
const PORTE = { skins: () => troisD.skin, habits: () => troisD.habit, themes: () => Themes.actuel };
/* ce qu'on vient de demander et que Pixel n'a pas encore confirmé : sa copie d'avant ne le défait pas (aller.js, sapparence, passe après nous) */
let attendu = {}, enAchat = null;
const voulu = k => attendu[k] ? attendu[k].v : Pont.S.cartes[k];
function attendre(args) { for (const [k, v] of Object.entries(args)) attendu[k] = { v, fin: Date.now() + 3000 }; if (args.theme) attendu.skin = { v: Themes.THEMES[args.theme].skin, fin: Date.now() + 3000 }; }
function regler(args) { if (!Pont.agir('cartes.regle', args)) { muet(); return false; } attendre(args); return true; }
/** Une tuile à toucher : son dessin, et son nom ; ou son prix, tant qu'on ne l'a pas. */
function article(sorte, id, nom, image, v) {
  const b = document.createElement('button'); b.dataset[sorte === 'themes' ? 'choix' : sorte === 'skins' ? 'skin' : 'habit'] = id; b.dataset.nom = nom; b.append(image, document.createElement('span')); nommer(b, sorte, id); b.setAttribute('aria-pressed', id === PORTE[sorte]());
  b.onclick = () => {
    const porte = PORTE[sorte](), lui = aLui(sorte, id);
    if (id === porte) { if (!lui) { anime($('.achat', etal.boite), [{ scale: 1 }, { scale: 1.1 }, { scale: 1 }], { duration: 300, easing: 'ease-out' }); return; } if (sorte === 'habits') { if (!regler({ habit: null })) return; troisD.habiller(null); v.joue('salut'); presser(sorte); achat(); } else v.joue('succes'); return; }
    if (enVol) return; if (lui && (sorte === 'themes' ? !Pont.enLigne && (muet(), true) : !regler({ [sorte.slice(0, -1)]: id }))) return;      // un thème part quand il couvre l'écran (couleurs.js)
    const avant = essai ? essai.avant : { porte, skin: troisD.skin }; essai = lui ? null : { sorte, id, avant }; taire(etal.ecran);
    if (sorte === 'skins') { v.repos(); troisD.changer(id); encrer(); } else if (sorte === 'habits') { troisD.habiller(id); v.joue('boutique-' + troisD.HABITS[id].sur); } else changerTheme(id, image);
    if (sorte !== 'themes' || Kit.calme) { presser(sorte); achat(); }
  };
  return b;
}
function nommer(b, sorte, id) { const lui = aLui(sorte, id), prix = PRIX[sorte]?.[id]; b.dataset.lui = lui; b.lastChild.replaceChildren(lui ? b.dataset.nom : sous(prix, 18)); b.setAttribute('aria-label', lui ? b.dataset.nom : `${b.dataset.nom}, ${prix} pièces`); }
const tuilesDe = sorte => $$({ skins: '[data-skin]', habits: '[data-habit]', themes: '[data-choix]' }[sorte], etal?.boite), idDe = b => b.dataset.skin || b.dataset.habit || b.dataset.choix;
function presser(sorte) { tuilesDe(sorte).forEach(b => b.setAttribute('aria-pressed', idDe(b) === PORTE[sorte]())); }
/** boite : ce qui contient « .bourse », « .achat » et les tuiles ; sorte : ce qu'on y vend (rien : la bourse se cache). */
function ouvrirBoutique(boite, v, sorte = 'themes') { etal = { boite, v, sorte, ecran: boite.closest('.ecran').id }; const q = $('.bourse', boite); q.style.visibility = sorte ? '' : 'hidden'; q.replaceChildren(sous(bourse.pieces, fmt() === 'pi' ? 30 : 26)); $('b', q).dataset.n = bourse.pieces; $('.achat', boite).onclick = acheter; achat(); }
/** Le bouton sous lui : « Acheter », ou ce qu'il manque. */
function achat() {
  if (!etal || !etal.boite.isConnected) return; const { boite, sorte } = etal, b = $('.achat', boite); if (!b) return; const id = sorte && PORTE[sorte](), cache = !id || aLui(sorte, id); b.classList.toggle('non', cache); if (cache) return;
  const manque = PRIX[sorte][id] - bourse.pieces; b.classList.toggle('court', manque > 0); b.replaceChildren(manque > 0 ? 'Il manque' : 'Acheter', sous(manque > 0 ? manque : PRIX[sorte][id], 22));
}
const enVente = () => !!etal && !$('.achat', etal.boite)?.classList.contains('non');
/* l'achat se fait chez Pixel : on attend qu'il dise que c'est à lui (cartes.acquis), puis la fête */
function acheter() {
  const { sorte, v, boite } = etal, id = PORTE[sorte](); if (!id || aLui(sorte, id) || enVol || enAchat) return; const q = $('.bourse', boite);
  if (bourse.pieces < PRIX[sorte][id]) { v.joue('boutique-vide'); anime(q, [{ translate: '0 0' }, { translate: '-8px 0' }, { translate: '7px 0' }, { translate: '-4px 0' }, { translate: '0 0' }], { duration: 340 }); return; }
  if (!Pont.agir('cartes.acheter', { sorte, id })) { muet(); return; }
  anime($('.achat', boite), [{ scale: 1 }, { scale: .9 }, { scale: 1 }], { duration: 250 });
  enAchat = { sorte, id, fin: setTimeout(() => { enAchat = null; muet(); }, 4000) };
}
/** La bourse, les prix et ce qui est choisi suivent Pixel : seul ce qui a changé est redessiné. */
function suivreBoutique() {
  let achete = null;
  if (enAchat && aLui(enAchat.sorte, enAchat.id)) { achete = enAchat; enAchat = null; clearTimeout(achete.fin); if (essai && essai.id === achete.id) essai = null; }
  if (!etal || !etal.boite.isConnected || !etal.boite.closest('.ecran.on')) return; const { boite, v, sorte } = etal;
  const b = $('.bourse b', boite); if (b && b.dataset.n !== String(bourse.pieces)) { defiler(b, +(b.dataset.n ?? bourse.pieces), bourse.pieces); b.dataset.n = bourse.pieces; }
  if (!sorte) return;
  tuilesDe(sorte).forEach(t => { const id = idDe(t), lui = String(aLui(sorte, id)); if (t.dataset.lui !== lui) nommer(t, sorte, id); if (achete && achete.sorte === sorte && achete.id === id) { t.classList.remove('entre', 'tourne'); anime(t, [{ scale: 1 }, { scale: 1.12, offset: .35 }, { scale: 1 }], { duration: 420, easing: 'ease-out' }); } });
  presser(sorte); achat(); if (achete) v.joue('boutique-oui');
}
Pont.ecoute(['cartes', 'boutique'], S => {
  for (const k in attendu) { if (S.cartes[k] === attendu[k].v || Date.now() > attendu[k].fin) delete attendu[k]; else S.cartes[k] = attendu[k].v; }
  queueMicrotask(() => { suivreBoutique(); cadeau(); });      // après sapparence (aller.js) : le Pixel est à jour
});
/** Il rend ce qu'il essayait : il reprend ce que Pixel porte vraiment, même changé d'ailleurs entre-temps. */
function rendre() {
  if (!essai) return; const { sorte, avant } = essai; essai = null;
  const theme = voulu('theme') || (sorte === 'themes' ? avant.porte : Themes.actuel), skin = voulu('skin') || avant.skin;
  changerTheme(theme); if (troisD.skin !== skin) { troisD.changer(skin); encrer(); }
  const h = voulu('habit') ?? null; if (troisD.habit !== h) troisD.habiller(h);
  presser(etal?.sorte || sorte); achat();
}
/* ---------- le cadeau du jour (boutique.cadeau) : une petite touche sous lui, qui s'en va une fois ouvert ---------- */
const paquetCadeau = document.createElement('button'); paquetCadeau.className = 'touche cadeau non'; paquetCadeau.textContent = 'Cadeau'; $('#pixel').append(paquetCadeau);
document.head.append(Object.assign(document.createElement('style'), { textContent: `#pixel .cadeau{position:absolute;left:184px;translate:-50% 0;top:408px;height:60px;padding:0 30px;display:flex;align-items:center;gap:12px;border-radius:30px;font-weight:700;font-size:24px;white-space:nowrap;box-shadow:var(--lisere);z-index:290;transition:scale .4s var(--ressort),opacity .2s}
#pixel .cadeau:active{scale:.92}
html[data-format=pi] #pixel .cadeau{left:228px}
html[data-format=couche] #pixel .cadeau{left:213px;top:343px;height:56px}
html[data-format=debout] #pixel .cadeau{left:auto;right:20px;translate:none;top:811px;height:56px}
#pixel .cadeau.non,#pixel .bulle:not(.non)~.cadeau,#pixel .achat:not(.non)~.cadeau{opacity:0;visibility:hidden;pointer-events:none}` }));
let ouvre = null;      // { avant : ses pièces quand on a touché }
function cadeau() {
  if (ouvre && !Pont.S.boutique.cadeau && bourse.pieces > ouvre.avant) {
    const { avant } = ouvre; clearTimeout(ouvre.fin); ouvre = null; const t = sous(avant, 22); paquetCadeau.replaceChildren(`+${bourse.pieces - avant}`, t); paquetCadeau.classList.remove('non');
    visages.pixel.joue('boutique-oui'); setTimeout(() => defiler($('b', t), avant, bourse.pieces), Kit.calme ? 0 : 400);
    ouvre = { montre: true }; setTimeout(() => { ouvre = null; cadeau(); }, 2600); return;
  }
  if (ouvre) return;
  paquetCadeau.classList.toggle('non', !Pont.S.boutique.cadeau); if (paquetCadeau.textContent !== 'Cadeau') paquetCadeau.textContent = 'Cadeau';
}
paquetCadeau.onclick = () => {
  if (ouvre) return; if (!Pont.agir('boutique.cadeau')) { muet(); return; }
  taire('pixel'); paquetCadeau.classList.add('non'); visages.pixel.joue('surpris'); ouvre = { avant: bourse.pieces, fin: setTimeout(() => { ouvre = null; cadeau(); muet(); }, 4000) };
};
troisD.animations({
  'boutique-tete': { nom: 'Il ajuste son chapeau', temps: [
    [0, '~vif', { squash: -.08, lookY: -1.3, nod: -.06 }, 'yeux:grands', 'bouche:sourire', { mains: { at: [9.4, 11.4, 4.5], vers: [-.3, 1, 0], palm: 'dedans', doigts: 'ouverte', size: 1.35 } }],
    [.45, '~sec', { tip: .13, squash: 0 }], [.8, '~vif', { tip: -.09 }],
    [1.1, '~sec', { tip: 0, lookY: 0, nod: 0, bow: -.1, squash: .08, jolt: [0, 30] }, 'visage:joie', { mains: { at: [12.6, -4.4, 4], vers: 'dehors', palm: 'arriere', doigts: 'poing', size: 1.2 } }], [2.1, null]] },
  'boutique-cou': { nom: 'Il ajuste son nœud', temps: [
    [0, '~vif', { squash: -.06, lookY: 1, bow: .06 }, 'yeux:grands', 'bouche:sourire', { mains: { at: [6.6, -5, 5.5], vers: [-1, .3, 0], palm: 'arriere', doigts: 'ouverte', size: 1.2 } }],
    [.5, '~sec', { mains: { at: [8.4, -5, 5.5] } }], [.75, '~vif', { mains: { at: [6.8, -5, 5.5] } }],
    [1.1, '~sec', { lookY: 0, bow: -.12, squash: .08, jolt: [0, 30] }, 'visage:joie', { mains: { at: [12.6, -4.4, 4], vers: 'dehors', palm: 'arriere', doigts: 'poing', size: 1.2 } }], [2.1, null]] },
  'boutique-oui': { nom: 'C’est à lui', temps: [
    [0, '~vif', 'tasse', 'yeux:etoiles', 'bouche:rire', { mains: { de: [-1, -1, 2] } }],
    [.18, '~sec', 'droit', { squash: .06, y: 1, jolt: [0, 40] }, { mains: { at: [14, 2.5, 4], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.4 } }, 'fx:confettis:14'],
    [.5, '~elastique', { y: 0, squash: 0 }], [1.05, '~vif', { tip: .1, lean: .05 }, 'visage:joie'], [1.9, null]] },
  'manger-beurk': { nom: 'Il fait la grimace', temps: [
    [0, '~vif', { squash: -.1, bow: -.1, lean: -.08 }, 'yeux:doux', 'bouche:bouh'],
    [.3, '~sec', { tip: .14 }], [.55, '~sec', { tip: -.14 }], [.8, '~sec', { tip: .1 }], [1.1, '~vif', { tip: 0, squash: 0, bow: 0, lean: 0 }], [2, null]] },
  'boutique-vide': { nom: 'Les poches vides', temps: [
    [0, '~vif', { bow: .14, lookY: 1.3, squash: -.06 }, 'yeux:grands', 'bouche:coin', { mains: { at: [8.6, -8.6, 5.5], vers: 'bas', palm: 'arriere', doigts: 'molle', size: 1.2 } }],
    [.75, '~sec', { bow: -.04, lookY: 0, squash: .05, tip: .1, jolt: [0, 25] }, 'yeux:doux', 'bouche:bouh', { mains: { at: [12.8, -4, 5], vers: [1, .5, 0], palm: 'avant', doigts: 'ecartee', size: 1.25 } }],
    [1.1, '~vif', { squash: 0, lean: [0, .05, 1.5] }], [2.3, null]] },
});
troisD.humeurs({ 'tient-soir': { nom: 'Tient ses cartes, le soir', yeux: 'rect', bouche: 'smile', joues: .8, vie: .6, eh: .42, ew: 1.15, tenue: [{ bow: .08, nod: .12, curl: -.4 }, { mains: { at: [12.6, -11.4, 5], vers: [.15, 1, 0], palm: 'dedans', doigts: 'poing', size: 1.15 } }] } });
const tenue = id => article('skins', id, troisD.SKINS[id].nom, Kit.silhouette(fmt() === 'pi' ? 72 : 64, troisD.SKINS[id].peau), visages.pixel);
const habit = id => article('habits', id, troisD.HABITS[id].nom, Kit.accessoires.dessin(id, fmt() === 'debout' ? 84 : 94, Themes.theme.mono), visages.pixel);
/* une tuile de thème (dans les réglages) : sa table, et trois de ses cartes. v : là où est Pixel */
function couleurs(id, v) {
  const t = Themes.THEMES[id], a = document.createElement('span'); a.className = 'apercu'; a.style.background = t.table;
  a.innerHTML = ['ecole', 'pixel', 'bus'].map((e, i) => { const r = Themes.ecran(e, t); return `<i style="--k:${i - 1};background:${r.c};border-color:${r.bord}"></i>`; }).join('');
  return article('themes', id, t.nom, a, v);
}
function etaler(v, tour) {
  vue = v; rangee.innerHTML = ''; rangee.dataset.vue = v; const n = v === 'skins' ? 4 : 3; $$('.onglets button').forEach(b => b.setAttribute('aria-pressed', b.dataset.vue === v)); $('#pixel .ventre').style.opacity = v === 'manger' ? 1 : 0;
  ouvrirBoutique($('#pixel'), visages.pixel, v === 'manger' ? null : v);
  if (v === 'manger') { menuVu = signature(); tenu = false; if (enPause()) { $('#pixel .ventre').style.opacity = 0; rangee.append(pause()); cadeau(); return; } }
  (v === 'manger' ? carte().map(assiette) : v === 'skins' ? Object.keys(troisD.SKINS).map(tenue) : Object.keys(troisD.HABITS).map(habit)).forEach((b, i) => { b.classList.add('touche', 'plat', tour ? 'tourne' : 'entre'); b.style.cssText = `--i:${i};--x:${i % n};--y:${i / n | 0}`; rangee.append(b); });
  cadeau();
}
/* ses repas sont coupés (réglage « Nourrir ») : on le dit, et une touche les remet */
function pause() {
  const b = document.createElement('button'); b.className = 'touche plat entre'; b.style.cssText = '--i:0;--x:0;--y:0;width:calc(var(--l)*3 + var(--e)*2);white-space:normal;font-size:var(--g)';
  b.append(Object.assign(document.createElement('span'), { textContent: 'Repas en pause' }), Object.assign(document.createElement('span'), { textContent: 'Remettre' }));
  b.onclick = () => { if (!Pont.agir('nourrir.reglages', { on: true })) muet(); };
  return b;
}
$$('.onglets button').forEach(b => b.onclick = () => { if (b.dataset.vue !== vue) { taire('pixel'); rendre(); etaler(b.dataset.vue, true); } });
function monPixel() { jauge(); taire('pixel'); etaler('manger'); visages.pixel.joue('petit-creux'); }
