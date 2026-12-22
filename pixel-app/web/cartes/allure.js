/* La dépense de Pixel en 3D, réglée selon la machine. Après kit/pixel3d.js (et ancien.js). Sur une machine rapide, il ne change rien.
     Allure.suivre(Kit.pixel)   fait tout seul dès que le moteur existe
     Allure.etat()              le palier et les mesures ; ?allure=1 les affiche dans un coin
     Allure.noir(true|false)    l'écran est noir : plus une image
     Allure.surPlat(fn)         appelé une fois si même la définition réduite ne suffit pas : à la page de proposer le dessin plat (skin « retro »)
   Paliers : 1 plein · 2 une image sur deux · 3 définition 0.75 · 4 définition 0.6 · puis le dessin plat, proposé seulement.
   Ce qui est enveloppé, sur cette instance seulement (le moteur n'est jamais modifié) :
     px.frame   une image sautée n'appelle rien et laisse px.last : l'image suivante rattrape le temps, les animations gardent leur durée.
                En pause, px.last avance : au retour, pas de saut.
     px.resize  le moteur y remet sa définition : on repose la nôtre derrière, et on redessine (le canevas vient d'être vidé). */
(() => {
  const RATIOS = { 3: .75, 4: .6 }, FENETRE = 2000, REPOS = 20000;
  let px = null, palier = 1, plafond = 1, monte = false, mal = 0, bien = 0, plat = false, surPlat = null, noir = false;
  let doigt = performance.now(), dessinee = 0, avant = 0, debut = 0, inter = [], calcul = 0, images = 0, dernier = { entre: 0, calcul: 0, pire: 0, images: 0 }, pire = 0, coin = null;
  addEventListener('pointerdown', () => { doigt = performance.now(); }, true);
  addEventListener('pointermove', () => { doigt = performance.now(); }, true);

  const pi = () => (window.Pont ? Pont.ici === 'pi' : /[?&]kiosk\b/.test(location.search));
  const pause = () => document.hidden ? 'cachée' : noir || document.querySelector('dialog#pixelNight[open]') ? 'écran noir' : window.Ancien?.ouvert ? 'ancienne' : '';
  const repos = now => pi() && !px.clip && !px.drag && now - doigt > REPOS;
  /* le temps voulu entre deux images, en ms ; 0 : au rythme du moteur (60 quand il se passe quelque chose, 30 sinon ou sur un petit ordinateur) */
  function ecart(now) {
    let e = palier >= 2 ? (px.eco || !px.busy() ? 66 : 33) : 0;
    if (repos(now)) e = Math.max(e, 66);
    return e;
  }

  function definition() {
    const r = px.renderer, w = px.canvas.clientWidth, h = px.canvas.clientHeight; if (!r || !w || !h) return;
    if (RATIOS[palier]) { r.setPixelRatio(Math.min(devicePixelRatio || 1, RATIOS[palier])); r.setSize(w, h, false); px.shown = ''; if (px.time) px.picture(px.flat()); }
  }
  function passer(p) { palier = p; mal = bien = 0; px.resize(); }

  /* une fenêtre de 2 s : descendre après 2 mauvaises, remonter après 5 bonnes. Un palier qu'il a fallu quitter deux fois ne revient plus : pas de va-et-vient. */
  function juger() {
    const l = inter.slice().sort((a, b) => a - b), entre = l.length ? l[l.length >> 1] : 0, moyen = images ? calcul / images : 0;
    dernier = { entre: Math.round(entre * 10) / 10, calcul: Math.round(moyen * 10) / 10, pire: Math.round(pire), images };
    const charge = calcul / FENETRE;      // la part du temps passée à le dessiner
    if (images >= 5 && (entre > 24 && charge > .15 || charge > .55)) { mal++; bien = 0; } else if (images >= 5 && entre < 19 && charge < .2) { bien++; mal = 0; } else mal = bien = 0;
    if (mal >= 2) {
      if (palier < 4 && px.renderer && !px.only2d) { if (monte) plafond = Math.max(plafond, palier + 1); monte = false; passer(palier + 1); }
      else if (!plat && !px.only2d && surPlat) { plat = true; surPlat(etat()); }
    } else if (bien >= 5 && palier > plafond) { monte = true; passer(palier - 1); }
  }
  /* le temps réel entre deux images de la page : le travail de la puce graphique ne se voit que là */
  function mesurer(now) {
    requestAnimationFrame(mesurer);
    const d = now - avant; avant = now;
    if (pause() || d > 500) { debut = now; inter = []; calcul = images = pire = 0; return; }
    inter.push(d);
    if (now - debut < FENETRE) return;
    if (now > 5000) juger();      // le chargement ne compte pas
    debut = now; inter = []; calcul = images = pire = 0;
  }

  function etat() { return { palier, ratio: px?.renderer ? px.renderer.getPixelRatio() : 0, pause: px ? pause() : '', repos: !!px && repos(performance.now()), plat: !!px?.only2d, propose: plat, ...dernier }; }
  function suivre(moteur) {
    if (!moteur || px) return false; px = moteur;
    const image = px.frame, taille = px.resize;
    px.frame = now => {
      if (pause()) { px.last = now; return; }
      const e = ecart(now); if (e && now - dessinee < e - 6) return;
      dessinee = now; const de = performance.now(); image.call(px, now); const t = performance.now() - de; calcul += t; images++; pire = Math.max(pire, t);
    };
    px.resize = function () { taille.call(this); definition(); };
    requestAnimationFrame(now => { avant = debut = now; requestAnimationFrame(mesurer); });
    return true;
  }
  window.Allure = { suivre, etat, noir(oui) { noir = !!oui; }, surPlat(fn) { surPlat = fn; } };
  const cherche = setInterval(() => { if (px || window.Kit?.pixel) { clearInterval(cherche); if (!px) suivre(Kit.pixel); } }, 250);
  if (/[?&]allure=1\b/.test(location.search)) setInterval(() => {
    if (!coin) { coin = document.createElement('pre'); coin.style.cssText = 'position:fixed;left:4px;bottom:4px;z-index:2147483600;margin:0;padding:4px 6px;font:12px/1.3 monospace;background:#000c;color:#8f8;pointer-events:none'; document.body.append(coin); }
    const s = etat(); coin.textContent = `palier ${s.palier} · ×${s.ratio}${s.pause ? ' · pause ' + s.pause : ''}${s.repos ? ' · repos' : ''}\n${s.entre} ms entre images · ${s.calcul} ms (pire ${s.pire}) · ${s.images} en 2 s`;
  }, 1000);
})();
