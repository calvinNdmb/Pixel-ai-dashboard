/* ---------- aller ---------- */
let premiere = true, vuLever = false;
function aller(ecran) {
  window.Repos?.lever(null); rendre(); actuel?.sortir?.(); actuel = null; stop(); if (!enVol) $$('.vol').forEach(v => v.remove());
  geste = null; table.classList.remove('glisse'); alerte.classList.remove('on');
  ['table', ...ROUTES].forEach(taire); infos(); cacherMatin();
  const id = ROUTES.includes(ecran) ? ecran : 'table'; if (moment === 'nuit' && id !== 'nuit' && id !== 'reveil') changerMoment(momentIci());
  $$('.ecran').forEach(s => s.classList.toggle('on', s.id === id));
  cartes.forEach(c => c.style.visibility = ''); clearTimeout(mimer); bus.classList.remove('vu'); bus.style.visibility = '';
  if (id === 'table') {
    dOu = 'accueil'; etat = ecran === 'menu' ? 'menu' : 'accueil'; pos = utile(); placer();
    devant = -1; dessins(-1); if (etat === 'menu') animerDevant(300); else visages.table.joue(premiere ? 'bonjour' : 'salut'); premiere = false;
    if (moment === 'lever' && etat === 'accueil' && !vuLever) { vuLever = true; apres(Kit.calme ? 0 : 900, () => montrerMatin(5000)); }      // il vient de le réveiller : la date, et par quoi on commence
    if (ecran === 'alerte' && C.bus) apres(Kit.calme ? 0 : 500, sonner);
  } else if (modules[id]) { actuel = modules[id]; actuel.entrer(); }
  else ({ ecole, exo, pixel: monPixel })[id]();
  window.Repos?.decor(); arrive(ecran);
}
/** Chaque arrivée sur un écran, au doigt (Kit.ici) ou non : l'appli sait si Retour a quelque chose à fermer, et les touches du Stream Deck suivent l'écran du Pi. */
function arrive(ecran) { feuilleOuverte(ecran !== 'accueil' && ecran !== 'alerte'); direEcran(ecran); }
const dejaIci = Kit.ici; Kit.ici = ecran => { dejaIci(ecran); arrive(ecran); };
/* ---------- une phrase de Pixel, de n'importe quel écran : ce que le serveur a à dire (« Pont Hue injoignable »), ou ce que quelqu'un vient de faire du téléphone ---------- */
const annonce = document.createElement('div'); annonce.className = 'annonce non'; annonce.setAttribute('role', 'status'); document.body.append(annonce); let finAnnonce = 0;
/** Les anciens messages du serveur sont en majuscules : une phrase se lit mieux. */
const phrase = t => { t = String(t || '').trim(); return /[a-zà-ÿ]/.test(t) ? t : t.charAt(0) + t.slice(1).toLowerCase(); };
function annoncer(texte, ms = 3500) { annonce.textContent = phrase(texte); annonce.classList.remove('non'); clearTimeout(finAnnonce); finAnnonce = setTimeout(() => annonce.classList.add('non'), Math.max(2200, Math.min(ms, 9000))); }

/* ---------- l'appli Android : son bouton Retour, ses menus, le bus et l'école qu'elle garde ---------- */
let feuille = false; function feuilleOuverte(oui) { if (oui !== feuille) { feuille = oui; Pont.app({ sheet: oui }); } }
const reculer = () => { const b = window.Ancien?.ouvert ? null : $('.ecran.on:not(#alerte) .retour'); if (window.Ancien?.ouvert) window.Ancien.fermer(); else if (alerte.classList.contains('on')) $('.choix.go').click(); else if (b && etat + ($('#table').classList.contains('on') ? '' : '-') !== 'accueil') b.click(); };
/* l'appli oublie la feuille dès qu'elle demande de la fermer : on lui redit ce qui reste ouvert. L'ancienne page dans son cadre en est une aussi */
const ouverte = () => !!window.Ancien?.ouvert || (!alerte.classList.contains('on') && (!$('#table').classList.contains('on') || etat !== 'accueil'));
window.PixelSheet = { close() { reculer(); feuille = null; feuilleOuverte(ouverte()); } };
if (window.Ancien) window.Ancien.change = () => feuilleOuverte(ouverte());
const PANNEAUX = { exos: 'exo', jeux: 'jeux', reveil: 'nuit', minuteur: 'minuteur' }, ANCIENS = ['caractere', 'habitudes', 'photo', 'souvenirs', 'album', 'amis'];
window.PixelPanel = id => { if (PANNEAUX[id]) { vols++; enVol = false; $$('.vol').forEach(v => v.remove()); Kit.aller(PANNEAUX[id]); return true; } return !!window.Ancien?.ouvrir?.(id); };
if (window.Cadre) Pont.app({ plein: true });      // la page va jusqu'aux bords de l'écran, sous la caméra (cadre.js) : l'appli ne la rétrécit pas (pixel-mobile, src/plein.ts)
Pont.app({ panels: [...Object.keys(PANNEAUX).filter(id => id !== 'reveil' || reveil.possible), ...(Pont.ici === 'local' ? [] : ANCIENS)] });
window.PixelApp = { agenda(d) { if (d && typeof d === 'object') { for (const k of ['bus', 'ecole']) if (k in d) agendaRecu[k] = JSON.stringify(d[k]); envoyerAgenda(); } } };
/* seul ce qui a changé repart : le bus en direct change chaque minute, pas l'école */
const agendaRecu = {}; let agendaEnvoye = {}; const envoyerAgenda = () => { const neuf = Object.keys(agendaRecu).filter(k => agendaRecu[k] !== agendaEnvoye[k]); if (neuf.length && Pont.agir('cartes.agenda', Object.fromEntries(neuf.map(k => [k, JSON.parse(agendaRecu[k])])))) for (const k of neuf) agendaEnvoye[k] = agendaRecu[k]; };
Pont.liaison(la => { html.toggleAttribute('data-seul', !la); if (la) envoyerAgenda(); else agendaEnvoye = {}; if (Pont.refus) annoncer('Scanne le code dans Réglages, sur l’écran de Pixel.', 9000); });

/* un devoir coché sur l'écran de Pixel : le téléphone le range dans son agenda, et le lui redit (pixel/cartes.py, coches) */
let rapportes = new Set();
if (Pont.ici === 'telephone') Pont.ecoute(['cartes'], S => {
  const l = Object.entries(S.cartes.coches || {}).map(([cle, fait]) => [JSON.stringify([cle, fait]), { cle, fait }]);
  for (const [k, devoir] of l) if (!rapportes.has(k)) Pont.app({ devoir }); rapportes = new Set(l.map(x => x[0]));
});

/* ---------- ce qui change chez Pixel ---------- */
/** Le thème, le skin et l'habit sont les siens, partout : le Pi et le téléphone se suivent. Seul un vrai changement compte : la copie d'avant un choix d'ici ne le défait pas. */
function sapparence(S, avant) {
  const c = S.cartes, a = avant && avant.server_now ? avant.cartes : {}; if (c.son !== a.son && c.son != null) son.volume = c.son;
  if (c.theme && c.theme !== a.theme && c.theme !== Themes.actuel && !essai) changerTheme(c.theme);
  if (c.skin && c.skin !== a.skin && c.skin !== troisD.skin && !essai) { troisD.changer(c.skin); encrer(); }
  if (c.habit !== undefined && c.habit !== a.habit && c.habit !== troisD.habit && !essai) troisD.habiller(c.habit);
}
Pont.ecoute(['cartes'], sapparence);
Pont.ecoute(['cartes', 'weather', 'reveil', 'boutique', 'nourrir', 'exos', 'habitudes', 'lights'], () => { suivreHeure(); guetterBus(); });
/* à l'heure de son lever, la nuit se referme d'elle-même (pas avant : sa chambre reste dans le noir). Ouverte en plein jour, elle reste */
let deboutVu = true;
Donnees.minute(() => {
  if (window.Ancien?.ouvert) return; const la = $('.ecran.on:not(#alerte)')?.id, leve = debout(), matin = leve && !deboutVu; deboutVu = leve;
  if (la === 'nuit' && matin && !reveil.encore) { changerMoment(momentIci()); Kit.aller('accueil'); } else suivreHeure(); guetterBus();
});
/* le réveil sonne : de n'importe où */
Pont.ecoute(['reveil'], S => { if (!html.classList.contains('pret')) return; const la = $('#reveil').classList.contains('on'); if (S.reveil.ring && !la) { window.Ancien?.fermer?.(); vols++; enVol = false; $$('.vol').forEach(v => v.remove()); Kit.aller('reveil'); } });
/* l'écran ouvert peut la dire lui-même (Parler, Lumières : prend) */
/* la fin du minuteur est annoncée par son écran (ecrans/minuteur.js) */
Pont.ecoute(['toast'], (S, avant) => { if (avant.server_now && S.toast && S.toast.msg && !/^MINUTEUR/.test(S.toast.msg) && !modules[$('.ecran.on:not(#alerte)')?.id]?.prend?.(S.toast)) annoncer(S.toast.msg, S.toast.ms); });
/* les touches du Stream Deck, et ce que Pixel décide lui-même (« Montre-moi la météo ») : l'écran du Pi suit */
const ECRAN_DE = { visage: 'accueil', lumieres: 'lumieres', claude: 'parler', meteo: 'meteo', minuteur: 'minuteur', agenda: 'ecole', systeme: 'reglages', reglages: 'reglages', veille: 'nuit' };
const ECRAN_A = Object.fromEntries(Object.entries(ECRAN_DE).filter(([s]) => s !== 'systeme').map(([s, e]) => [e, s])); let dits = [];      // ce qu'on vient de dire au serveur : son écho n'est pas une touche
/* son clavier (le Stream Deck) : une touche par carte. Il lui faut l'écran exact (exos, jeux et Mon Pixel sont tous « visage » pour le serveur), et il s'éteint quand Pixel dort */
let ditCarte = ''; function direCarte(ecran) { if (Pont.ici === 'pi' && Pont.S.server_now && ecran !== ditCarte && Pont.agir('cartes.ecran', { ecran })) ditCarte = ecran; }
Pont.liaison(la => { const e = $('.ecran.on:not(#alerte)')?.id; if (la && ditCarte) { ditCarte = ''; direCarte($('.eteint') ? 'noir' : e === 'table' ? etat : e || 'accueil'); } });      // le serveur a redémarré : il ne sait plus
Pont.ecoute(['cartes'], (S, avant) => {
  const o = S.cartes.ouvre, la = $('.ecran.on:not(#alerte)')?.id; if (Pont.ici !== 'pi' || !avant.server_now || !o || o.id === avant.cartes?.ouvre?.id || la === 'reveil') return;
  noir?.rallumer(); window.Repos?.lever('salut'); $('.eteint')?.click(); window.Ancien?.fermer?.(); if (la === o.ecran || (o.ecran === 'accueil' && la === 'table' && etat === 'accueil' && !alerte.classList.contains('on'))) return direEcran(o.ecran);
  if (la === 'nuit' && o.ecran === 'accueil') premiere = true; if (o.ecran !== 'nuit') return ouvrirNet(o.ecran);
  vols++; enVol = false; $$('.vol').forEach(v => v.remove()); dormir();
});
function direEcran(ecran) {
  if (ecran !== 'alerte' && ecran !== 'reveil') direCarte(ecran);
  if (Pont.ici !== 'pi' || !Pont.S.server_now || ecran === 'alerte' || ecran === 'reveil') return; const v = ECRAN_A[ecran] || 'visage', avant = dits.length ? dits[dits.length - 1].v : Pont.S.screen;
  if (v !== avant && Pont.agir('screen.show', { screen: v })) dits.push({ v, t: Date.now() });
}
Pont.ecoute(['screen'], (S, avant) => {
  dits = dits.filter(d => Date.now() - d.t < 4000); const i = dits.findIndex(d => d.v === S.screen); if (i >= 0) { dits.splice(0, i + 1); return; }
  const v = ECRAN_DE[S.screen], la = $('.ecran.on:not(#alerte)')?.id; if (Pont.ici !== 'pi' || !avant.server_now || !v || enVol || la === 'reveil' || noir?.reprise || la === v || (v === 'accueil' && (la === 'table' || la === 'parler'))) return;
  if ((exoNeuf(S, avant) || jeuNeuf(S, avant)) && !demandeIci()) return; noir?.rallumer(); Kit.aller(v);      // un exo ou un jeu commencé sur un téléphone : le Pi garde son écran (et la chambre reste dans le noir)
});
/* un exo ou un jeu demandé autrement qu'au doigt (la voix, un mot tapé, Claude) : son écran s'ouvre, là où on l'a demandé. Écouté après « screen », que le serveur change en même temps */
const demandeIci = () => performance.now() - Pont.demande < 60000;
if (Pont.ici === 'pi') Pont.ecoute(['voix'], (S, avant) => { if (avant.server_now && (S.voix.on || S.voix.last?.id !== avant.voix?.last?.id)) Pont.demande = performance.now(); });      // son micro, même sans toucher l'écran
const exoNeuf = (S, avant) => { const c = S.exos?.cur; return !!c && c.etat === 'question' && (c.i || 1) === 1 && c.id !== avant.exos?.cur?.id; };
const jeuNeuf = (S, avant) => { const p = S.habitudes?.partie; return !!p && p.etat === 'joue' && p.id !== avant.habitudes?.partie?.id; };
const peutOuvrir = avant => { const la = $('.ecran.on:not(#alerte)'); return !!avant.server_now && !!la && !alerte.classList.contains('on') && !['nuit', 'reveil'].includes(la.id) && !(la.id === 'jeux' && la.dataset.jeu) && !window.Ancien?.ouvert; };      // une partie en cours n'est jamais coupée
const ouvrirNet = ecran => { noir?.rallumer(); vols++; enVol = false; $$('.vol').forEach(v => v.remove()); Kit.aller(ecran); };
Pont.ecoute(['exos'], (S, avant) => {
  if (!exoNeuf(S, avant) || !peutOuvrir(avant) || $('#exo').classList.contains('on') || performance.now() - ex.lance < 4000) return;      // lance : demandé ici puis quitté aussitôt, il ne se rouvre pas
  if (demandeIci() || (Pont.ici === 'pi' && etat === 'accueil' && table.classList.contains('on'))) ouvrirNet('exo');      // le Pi à l'accueil montre aussi celui d'un téléphone (un exercice photographié…)
});
const JEU_ICI = { cache: 'cache', pfc: 'chifoumi', etoiles: 'etoiles', simon: 'simon' };
Pont.ecoute(['habitudes'], (S, avant) => {      // « on joue ? » : le jeu d'ici remplace celui du serveur, que seule l'ancienne page montrait
  if (!jeuNeuf(S, avant) || !demandeIci() || !['commande', 'claude'].includes(S.habitudes.partie.par) || !peutOuvrir(avant)) return;
  const jeu = JEU_ICI[S.habitudes.partie.jeu]; Pont.agir('habitudes.stop'); ouvrirNet('jeux'); modules.jeux?.lancer?.(jeu);
});
/* une animation demandée à Pixel : la sienne en 3D si elle existe sous ce nom, sinon une voisine */
const VOISINES = { succes: 'succes', bravo: 'fier', fier: 'fier', confus: 'confus', surpris: 'surpris', notification: 'notification', amoureux: 'amoureux', rire: 'rire', danse: 'danse', sommeil: 'lumieres-baille', 'petit-creux': 'petit-creux', reveil: 'bonjour', salut: 'salut' };
Pont.ecoute(['anim'], S => { const id = S.anim && S.anim.id; if (!id || etat !== 'accueil' || !$('#table').classList.contains('on') || enVol) return; window.Repos?.lever(); visages.table.joue(window.P3?.ANIMATIONS?.[id] ? id : VOISINES[id] || 'salut'); });

/* ---------- le début ---------- */
const replacer = () => { ecritHaut = ''; ecrireHaut(); if ($('#table').classList.contains('on')) placer(); else actuel?.format?.(); };
Pont.demarrer();
Pont.pret.then(() => {
  Donnees.tout(); sapparence(Pont.S); changerMoment(momentIci()); Kit.surFormat(replacer); addEventListener('resize', replacer); Kit.pret(aller);
  /* le rétroéclairage du Pi attend la première image (deploy/, kiosk.ready) */
  requestAnimationFrame(() => requestAnimationFrame(() => { html.classList.add('pret'); if (Pont.ici === 'pi') Pont.agir('kiosk.ready'); }));
  if (Pont.refus) annoncer('Scanne le code dans Réglages, sur l’écran de Pixel.', 9000); guetterBus();
});
/* dans un navigateur : installée sur l'écran d'accueil, la page est gardée par sw.js, et « Partager → Pixel » revient ici avec ?cast= */
if (Pont.ici === 'web' && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).then(async r => {
  if (Pont.code) r.active?.postMessage({ token: Pont.code });
  await Pont.pret; await troisD.pret; setTimeout(() => r.active?.postMessage({ garde: performance.getEntriesByType('resource').map(e => e.name) }), 3000);      // Pixel en 3D et ses images : gardés aussi, pour rouvrir la page loin du Pi
}).catch(() => {});
const PARTAGE = { ok: 'C’est sur l’écran de Pixel.', acces: 'Ouvre d’abord Pixel avec son QR code.', 'trop-gros': 'Ce fichier est trop gros.', format: 'Pixel ne sait pas lire ce fichier.', vide: 'Il n’y a rien à montrer.', lien: 'Ce lien ne marche pas.', 'hors-ligne': 'Pixel ne répond pas.' };
{ const u = new URL(location.href), c = u.searchParams.get('cast'); if (c && Pont.ici !== 'local') { u.searchParams.delete('cast'); history.replaceState(null, '', u.pathname + u.search); Pont.pret.then(() => annoncer(PARTAGE[c] || 'Pixel n’a pas pu l’afficher.', 6000)); } }
if (window.Allure) troisD.pret.then(() => window.Allure.suivre(Kit.pixel));
