/* Cache-cache : trois cartes. Pixel plonge derrière l'une, elles changent de place, on touche la bonne.
   La carte qui le cache est gardée telle quelle (cible) pendant qu'elle bouge : c'est toute la logique. */
(window.Jeux ||= {}).cache = (T, J) => {
  const QUOI = ['.####.', '##..##', '##..##', '....##', '...##.', '..##..', '..##..', '......', '..##..', '..##..'];      // le « ? »
  const MANCHES = [{ n: 3, ms: 640 }, { n: 5, ms: 480 }, { n: 7, ms: 360 }];
  let phase = 'fin', cartes = [], loge, v, cible, manche, trouves, dernier;
  const hasard = n => Math.random() * n | 0;
  const place = (el, p) => { el.p = p; el.dataset.p = p; el.style.setProperty('--p', p); };

  /* la carte se retourne : ouverte ou fermée */
  function tourner(c, ouverte) {
    const change = () => { c.classList.toggle('ouverte', ouverte); c.classList.remove('pret'); };
    if (!T.anime(c, [{ scale: '1 1' }, { scale: '.04 1.05' }, { scale: '1 1' }], { duration: 300, easing: 'ease-in-out' })) return change();
    T.apres(150, change);
  }
  const secouer = c => T.anime(c, [{ translate: '0 0' }, { translate: '0 16px', rotate: '2.5deg' }, { translate: '0 -6px', rotate: '-2deg' }, { translate: '0 0' }], { duration: 340, easing: 'ease-out' });

  /* il passe la tête au-dessus de sa carte, fait coucou, et plonge */
  function cacher() {
    phase = 'montre'; J.point(manche, 'ici');
    loge.classList.remove('devant'); loge.style.visibility = ''; place(loge, cible.p); v.repos();
    T.apres(240, () => { loge.classList.add('haut'); v.joue('salut'); });
    T.apres(1500, () => { loge.classList.remove('haut'); });
    T.apres(1720, () => secouer(cible));
    T.apres(2100, () => { loge.style.visibility = 'hidden'; v.part(0); melanger(MANCHES[manche].n, MANCHES[manche].ms); });
  }
  function melanger(n, ms) {
    phase = 'melange';
    if (!n) return T.apres(120, aToi);
    let a, b;
    do { a = hasard(3); b = (a + 1 + hasard(2)) % 3; if (a > b) [a, b] = [b, a]; } while (`${a}${b}` === dernier);
    dernier = `${a}${b}`;
    const x = cartes.find(c => c.p === a), y = cartes.find(c => c.p === b);
    if (T.calme) {      // sans mouvement : les deux qui échangent s'effacent un instant
      x.classList.add('echange'); y.classList.add('echange');
      T.apres(ms * .7, () => { place(x, b); place(y, a); x.classList.remove('echange'); y.classList.remove('echange'); });
      return T.apres(ms + 250, () => melanger(n - 1, ms));
    }
    const xa = x.offsetLeft, ya = y.offsetLeft, arc = x.offsetHeight;
    place(x, b); place(y, a);
    [[x, xa, -arc * .26, 1.05, 4], [y, ya, arc * .13, .92, 2]].forEach(([c, avant, dy, s, z]) => {
      const dx = avant - c.offsetLeft; c.style.zIndex = z;
      T.anime(c, [{ transform: `translate(${dx}px,0) scale(1)` }, { transform: `translate(${dx / 2}px,${dy}px) scale(${s})`, offset: .5 }, { transform: 'translate(0,0) scale(1)' }], { duration: ms, easing: 'cubic-bezier(.45,.05,.4,1)' });
    });
    T.apres(ms + 90, () => { x.style.zIndex = y.style.zIndex = ''; melanger(n - 1, ms); });
  }
  /* les « ? » arrivent : à toi */
  function aToi() {
    phase = 'choix';
    cartes.forEach(c => { c.classList.add('pret'); T.anime(c, [{ translate: '0 0' }, { translate: '0 -16px' }, { translate: '0 0' }], { duration: 380, delay: c.p * 60, easing: 'cubic-bezier(.34,1.5,.64,1)' }); });
  }
  function le_voila(anim) {
    place(loge, cible.p); loge.classList.remove('haut'); loge.classList.add('devant'); loge.style.visibility = ''; v.joue(anim);
  }
  function toucher(c) {
    if (phase !== 'choix') return;
    phase = 'reponse'; cartes.forEach(x => x.classList.remove('pret'));
    const oui = c === cible, i = manche;
    tourner(c, true);
    if (oui) {
      trouves++; J.point(i, 'gagne');
      T.apres(T.calme ? 0 : 170, () => {
        le_voila('succes');
        T.anime(loge, [{ transform: 'translateY(0)' }, { transform: 'translateY(-46px) scale(1.08)', offset: .4 }, { transform: 'translateY(0)' }], { duration: 560, delay: 120, easing: 'cubic-bezier(.34,1.4,.64,1)' });
      });
    } else {
      J.point(i, 'rate');
      T.apres(320, () => secouer(c));
      T.apres(750, () => { tourner(cible, true); T.apres(T.calme ? 0 : 170, () => le_voila('cache-coucou')); });
    }
    T.apres(oui ? 2000 : 2900, () => {
      if (++manche === MANCHES.length) {
        phase = 'fin';
        return J.fini({ titre: ['Presque !', 'Presque !', 'Pas mal !', 'Bien vu !'][trouves], pieces: 2 + trouves * 4, gagne: trouves > 1 });
      }
      cartes.filter(x => x.classList.contains('ouverte')).forEach(x => tourner(x, false));
      T.apres(T.calme ? 0 : 150, () => { loge.classList.remove('devant'); });
      T.apres(330, cacher);
    });
  }
  T.animations({
    'cache-coucou': { nom: 'Coucou, raté', temps: [
      [0, '~sec', { squash: 0.16, y: 2, jolt: [0, 40] }, 'visage:joie', { bouche: { w: 3.6 } }, { mains: { at: [13.6, 5, 4], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.35 } }],
      [0.3, '~vif', { squash: 0, y: 0, lean: [0, 0.14, 2.2] }, 'yeux:malins', 'bouche:langue', { mains: { turn: [0, 0.4, 2.6] } }],
      [1.7, { lean: 0 }], [2.1, null]] },
  });

  return {
    nom: 'Cache-cache',
    dessin: ['................', '..############..', '..############..', '..###......###..', '..##..####..##..', '..##..####..##..', '..########..##..', '..#######..###..', '..######..####..', '..######..####..', '..############..', '..######..####..', '..######..####..', '..############..', '..############..', '................'],
    css: `
#jeux .cc{--w:210px;--h:256px;--x:55px;--pas:240px;--y:200px;--lw:200px;--lh:250px;--monte:-180px}
html[data-format=couche] #jeux .cc{--w:220px;--h:232px;--x:85px;--pas:250px;--y:158px;--lw:196px;--lh:244px;--monte:-154px}
html[data-format=debout] #jeux .cc{--w:117px;--h:220px;--x:17px;--pas:130px;--y:400px;--lw:190px;--lh:238px;--monte:-168px}
#jeux .cc-carte{position:absolute;left:calc(var(--x) + var(--p)*var(--pas));top:var(--y);width:var(--w);height:var(--h);z-index:3;display:grid;place-items:center;border-radius:26px;box-shadow:var(--lisere),0 0 0 6px var(--c)}
#jeux .cc-carte.ouverte{background:var(--cf)}
#jeux .cc-carte.echange{opacity:.35}
#jeux .cc-carte>span{opacity:0;scale:.2;transition:scale .4s var(--ressort),opacity .15s}
#jeux .cc-carte.pret>span{opacity:1;scale:1}
#jeux .cc-loge{position:absolute;left:calc(var(--x) + var(--p)*var(--pas) + (var(--w) - var(--lw))/2);top:calc(var(--y) + (var(--h) - var(--lh))/2);width:var(--lw);height:var(--lh);z-index:1;pointer-events:none;transition:translate .24s cubic-bezier(.5,-.3,.8,.6)}
#jeux .cc-loge.haut{translate:0 var(--monte);transition:translate .45s var(--ressort)}
#jeux .cc-loge.devant{z-index:5}
#jeux[data-jeu=cache] .pips i.rate{transform:scale(.5)}`,
    lancer(z) {
      z.innerHTML = '<div class="cc"></div>';
      const f = z.firstChild;
      cartes = [0, 1, 2].map(i => {
        const c = document.createElement('button'); c.className = 'touche cc-carte'; c.setAttribute('aria-label', `Carte ${i + 1}`);
        c.append(T.dessin(QUOI, 60)); place(c, i); c.onpointerdown = () => toucher(c); c.onclick = e => { if (!e.detail) toucher(c); }; f.append(c); return c;
      });
      loge = document.createElement('div'); loge.className = 'cc-loge'; f.append(loge);
      cible = cartes[1]; place(loge, cible.p); v = J.pixel(loge);
      manche = trouves = 0; dernier = ''; J.points(MANCHES.length); cacher();
    },
    arreter() { phase = 'fin'; },
  };
};
