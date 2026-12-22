/* ---------- la nuit, sur le Pi : dix minutes sans personne, et la lumière de l'écran s'éteint pour de vrai (sys.ecran, pixel/system.py) ----------
   La nuit va de 21 h à l'aube : dix minutes avant le réveil de ce matin, sinon son heure de lever. Toucher l'écran noir le rallume, sans rien presser.
   « Écran noir » (Réglages) éteint la même lumière. Ailleurs que sur le Pi, noir vaut null : rien ne change. */
const NUIT_DES = 21 * 60, REPOS_NUIT = 10 * 60e3, AVANT_REVEIL = 10;      // en minutes depuis minuit, en ms, en minutes
const noir = Pont.ici !== 'pi' ? null : {
  vu: performance.now(),      // la dernière fois qu'il s'est passé quelque chose : une durée, pas une heure (sans pile, l'horloge du Pi peut sauter)
  cache: null,                // la nuit : le bouton noir qui couvre tout
  voile: false,               // « Écran noir » des Réglages est noir
  su: false,                  // le serveur a dit « éteint » : s'il dit ensuite le contraire, c'est qu'il l'a rallumé
  reprise: false,             // la liaison revient, l'écran éteint : ce qu'un serveur redémarré raconte d'abord ne le rallume pas
  touche: 0, nuit: false, doigt: false,
  get eteint() { return !!this.cache || this.voile; },
  dansLaNuit() {
    const { m, lever } = horairesIci(), r = Pont.S.reveil || {}, j = (new Date().getDay() + 6) % 7, h = r.days?.includes(j) ? enMin(r.times?.[j > 4 ? 1 : 0] || '') : NaN;
    return m >= NUIT_DES || m < (h < 720 ? h - AVANT_REVEIL : lever);
  },
  /* quelque chose se passe : un minuteur, sa voix, une conversation, le réveil, une photo ou une vidéo arrivée toute seule */
  occupe() { const S = Pont.S; return !!(S.timer?.running || S.voix?.on || (S.chat?.phase || 'idle') !== 'idle' || S.reveil?.ring || $('#reveil').classList.contains('on') || window.Ancien?.seul || window.Carton?.envoi); },
  lumiere(oui) { this.su = false; Pont.agir('sys.ecran', { on: oui }); window.Allure?.noir(!oui); },      // noir : Pixel n'est plus dessiné
  eteindre() {
    const b = this.cache = document.createElement('button'); b.className = 'noir-nuit'; b.setAttribute('aria-label', 'Rallumer');
    b.style.cssText = 'position:fixed;inset:0;z-index:2147483000;width:100%;height:100%;border:0;padding:0;background:#000;opacity:0;transition:opacity .8s;touch-action:none';
    b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); this.rallumer(); };
    b.onclick = () => this.rallumer();
    document.body.append(b); void b.offsetWidth; b.style.opacity = 1;
    setTimeout(() => { if (this.cache === b) this.lumiere(false); }, 800);
  },
  rallumer() {
    this.vu = performance.now(); this.reprise = false; if (!this.eteint) return;
    const b = this.cache, voile = this.voile; this.cache = null; this.voile = false;
    if (voile) $('.eteint')?.click();
    this.lumiere(true); if (!b) return;
    /* le cache reste le temps que le doigt se lève : ce toucher-là ne presse rien dessous */
    b.style.transition = 'opacity .3s'; b.style.opacity = 0; const oter = () => setTimeout(() => b.remove(), 350);
    if (this.doigt) for (const e of ['pointerup', 'pointercancel']) addEventListener(e, oter, { once: true, capture: true }); else oter();
  },
  /* « Écran noir » (ecrans/reglages.js) devient noir, ou se rouvre */
  voiler(oui) { if (oui === this.voile) return; this.voile = oui; this.vu = performance.now(); if (!this.cache) this.lumiere(!oui); },
  tour() {
    const nuit = this.dansLaNuit(), aube = this.nuit && !nuit, la = $('.ecran.on:not(#alerte)')?.id; this.nuit = nuit;
    if (this.voile && (aube || Pont.S.reveil?.ring)) this.rallumer();
    const pris = this.occupe(); if (pris) this.vu = performance.now();
    if (this.cache) { if (pris || !nuit || la !== 'nuit') this.rallumer(); return; }
    if (pris || !nuit || enVol || $('.eteint') || performance.now() - this.vu < REPOS_NUIT) return;
    window.Ancien?.fermer?.(); if (la !== 'nuit') dormir(true); else this.eteindre();      // il s'endort d'abord (son clavier s'éteint) ; au tour d'après, le noir
  },
};
if (noir) {
  addEventListener('pointerdown', () => { noir.doigt = true; noir.vu = performance.now(); }, true);
  for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { noir.doigt = false; }, true);
  addEventListener('keydown', e => { if (noir.cache) { e.preventDefault(); e.stopImmediatePropagation(); } noir.rallumer(); }, true);
  if (window.Ancien) window.Ancien.touche = () => { noir.vu = performance.now(); };
  Pont.ecoute(['sys'], S => {
    const s = S.sys; if (s.touche && s.touche !== noir.touche) { noir.touche = s.touche; noir.rallumer(); }      // une touche du Stream Deck
    if (s.noir) { noir.su = true; noir.reprise = false; } else if (noir.su) noir.rallumer();
  });
  Pont.ecoute(['reveil'], S => { if (S.reveil.ring) noir.rallumer(); });
  /* à chaque liaison : éteint, on le redit à un serveur qui a redémarré ; sinon on demande la lumière (une page rechargée dans le noir), après le rideau du démarrage */
  Pont.liaison(la => {
    if (!la) return;
    if (noir.eteint) { noir.reprise = true; Pont.agir('screen.show', { screen: noir.cache ? 'veille' : 'reglages' }); noir.lumiere(false); }
    else setTimeout(() => { if (!noir.eteint) noir.lumiere(true); }, 1500);
  });
  setInterval(() => noir.tour(), 1000);
}
