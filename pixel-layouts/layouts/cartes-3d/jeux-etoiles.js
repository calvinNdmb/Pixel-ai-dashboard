/* Étoiles : 25 secondes, des étoiles tombent, on les touche. Une étoile en encre en vaut 3.
   Sept étoiles et douze carrés, toujours les mêmes ; une chute = une animation de transform. Mouvement réduit : les étoiles ne tombent pas, elles apparaissent. */
(window.Jeux ||= {}).etoiles = (T, J) => {
  const ETOILE = [
    '.......##.......', '.......##.......', '......####......', '......####......',
    '.....######.....', '################', '################', '.##############.',
    '..############..', '...##########...', '...##########...', '..############..',
    '..#####..#####..', '..####....####..', '.###........###.', '.##..........##.'];
  const DUREE = 25000, COTE = 96, SERIE = 4;
  /* il suit les étoiles des yeux, et sautille aux belles séries */
  const regard = (nom, x, y) => ({ nom, temps: [[0, '~vif', { lookX: 1.5 * x, lookY: y, lean: 0.09 * x, tip: 0.1 * x, yaw: 0.436 + 0.3 * x }, 'yeux:grands', 'bouche:sourire'], [1.3, null]] });
  T.animations({
    'etoiles-g': regard('À gauche', -1, -1.1), 'etoiles-c': regard('En haut', 0, -1.4), 'etoiles-d': regard('À droite', 1, -1.1),
    'etoiles-saut': { nom: 'Saute', temps: [
      [0, '~sec', 'tasse', 'yeux:serres'],
      [0.1, '~sec', { squash: 0.2, y: 5, jolt: [0, 60] }, 'visage:joie', { mains: { at: [13.5, 8, 3], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.35 } }],
      [0.42, '~vif', { y: 0, squash: -0.1 }], [0.6, { squash: 0 }], [1, null]] },
  });
  let chutes = [], barre = null;
  return {
    nom: 'Étoiles', dessin: ETOILE,
    css: `
#jeux .et{position:absolute;inset:0;overflow:hidden}
#jeux .et-compte{position:absolute;left:0;right:0;top:92px;height:230px;display:flex;align-items:center;justify-content:center;font-size:220px;font-weight:900;line-height:1;letter-spacing:-8px;pointer-events:none}
#jeux .et-compte b{display:block;color:var(--encre);opacity:.2}
#jeux .et-temps{position:absolute;left:200px;right:32px;top:46px;height:20px;border-radius:10px;background:var(--cf);overflow:hidden}
#jeux .et-temps i{display:block;width:100%;height:100%;background:var(--encre);transform-origin:0 50%}
#jeux .et-pixel{position:absolute;left:calc(50% - 86px);bottom:0;width:172px;height:215px;pointer-events:none}
#jeux .et-etoile{position:absolute;left:0;top:0;width:${COTE}px;height:${COTE}px;display:flex;align-items:center;justify-content:center;color:var(--ivoire);visibility:hidden;pointer-events:none;z-index:2;will-change:transform}
#jeux .et-etoile.trois{color:var(--encre)}
#jeux .et-etoile.vue{visibility:visible}
#jeux .et-etoile.vit{visibility:visible;pointer-events:auto}
#jeux .et-carre{position:absolute;left:0;top:0;width:16px;height:16px;margin:-8px;background:var(--ivoire);opacity:0;pointer-events:none;z-index:3}
html[data-format=couche] #jeux .et-compte{top:66px;height:200px;font-size:200px}
html[data-format=couche] #jeux .et-temps{left:184px;right:20px;top:34px}
html[data-format=couche] #jeux .et-pixel{left:calc(50% - 72px);width:144px;height:180px}
html[data-format=debout] #jeux .et-compte{top:230px}
html[data-format=debout] #jeux .et-temps{left:20px;right:20px;top:34px}
html[data-format=debout] #jeux .et-pixel{left:196px;bottom:14px;width:190px;height:238px}`,
    lancer(z) {
      z.innerHTML = `<div class="et"><div class="et-compte" aria-live="polite"><b>0</b></div><div class="et-temps"><i></i></div><div class="et-pixel"></div>${'<button class="et-etoile" aria-label="Étoile"></button>'.repeat(7)}${'<i class="et-carre"></i>'.repeat(12)}</div>`;
      const et = z.firstChild, chiffre = T.$('.et-compte b', z), etoiles = T.$$('.et-etoile', z), carres = T.$$('.et-carre', z), px = J.pixel(T.$('.et-pixel', z));
      const debut = Date.now();
      let score = 0, serie = 0, nees = 0, carre = 0, avant = [], occupe = 0, vu = '', quand = 0, fin = false;
      px.joue('etoiles-c');
      const regarde = x => {
        const c = x < et.offsetWidth * .36 ? 'g' : x > et.offsetWidth * .64 ? 'd' : 'c', t = Date.now();
        if (t < occupe || (c === vu && t - quand < 900)) return; vu = c; quand = t; px.joue('etoiles-' + c);
      };
      const eclate = (x, y, encre) => {
        if (T.calme) return;
        for (let i = 0; i < 6; i++) {
          const c = carres[carre = (carre + 1) % carres.length], a = (i + .5) / 6 * Math.PI * 2, R = encre ? 100 : 72;
          c.style.background = encre ? 'var(--encre)' : 'var(--ivoire)'; c.getAnimations().forEach(n => n.cancel());
          c.animate([{ transform: `translate(${x}px,${y}px) scale(1.5)`, opacity: 1 }, { transform: `translate(${x + Math.cos(a) * R}px,${y + Math.sin(a) * R}px) scale(1)`, opacity: 1, offset: .6 }, { transform: `translate(${x + Math.cos(a) * R * 1.2}px,${y + Math.sin(a) * R + 24}px) scale(.2) rotate(120deg)`, opacity: 0 }], { duration: 480, easing: 'cubic-bezier(.2,.7,.4,1)' });
        }
      };
      const ranger = b => { b.anim?.cancel(); b.anim = null; b.classList.remove('vit', 'vue'); };
      function touche(b) {
        if (!b.classList.contains('vit') || fin) return;
        const r = b.getBoundingClientRect(), o = et.getBoundingClientRect(), x = r.left + r.width / 2 - o.left, y = r.top + r.height / 2 - o.top, trois = b.classList.contains('trois');
        ranger(b);
        const ici = `translate(${x - COTE / 2}px,${y - COTE / 2}px)`;
        const a = b.anim = T.anime(b, [{ transform: ici + ' scale(1)', opacity: 1 }, { transform: ici + ' scale(1.5) rotate(25deg)', opacity: 0 }], { duration: 160, easing: 'ease-out', fill: 'forwards' });
        if (a) { b.classList.add('vue'); a.onfinish = () => ranger(b); }
        eclate(x, y, trois);
        score += trois ? 3 : 1; chiffre.textContent = score;
        T.anime(chiffre, [{ scale: trois ? 1.3 : 1.13, opacity: .42 }, { scale: 1, opacity: .2 }], { duration: trois ? 420 : 260, easing: 'cubic-bezier(.34,1.6,.64,1)' });
        if (++serie % SERIE === 0) { occupe = Date.now() + 850; vu = ''; px.joue('etoiles-saut'); } else regarde(x);
      }
      etoiles.forEach(b => {
        b.append(T.dessin(ETOILE, 84, 'currentColor'));
        b.onpointerdown = e => { e.preventDefault(); touche(b); };
        b.onclick = e => { if (!e.detail) touche(b); };      // au clavier
      });
      function nait() {
        if (fin) return;
        const t = (Date.now() - debut) / DUREE, b = etoiles.find(e => !e.classList.contains('vit') && !e.classList.contains('vue'));
        if (b) {
          const W = et.offsetWidth, H = et.offsetHeight, n = Math.floor((W - 16) / 100), l = (W - 16) / n;
          /* jamais deux fois de suite la même colonne ; la première au milieu */
          let c; if (!nees) c = Math.floor(n / 2) - 1; else do c = Math.floor(T.rand(0, n)); while (avant.includes(c));
          avant = [c, ...avant].slice(0, n > 4 ? 3 : 2);
          const x = 8 + c * l + (l - COTE) / 2;
          /* « Retour » : en haut l'étoile naît dessous, en bas elle s'éteint avant */
          const r = T.$('.retour', T.section), sous = x < r.offsetLeft + r.offsetWidth + 6 && x + COTE > r.offsetLeft - 6, haut = r.offsetTop < H / 2;
          const y0 = sous && haut ? r.offsetTop + r.offsetHeight + 4 : H < 450 ? 48 : 56, y1 = sous && !haut ? r.offsetTop - COTE - 4 : H;
          const trois = nees > 3 && nees % 7 === 4; nees++;
          b.classList.toggle('trois', trois); b.classList.add('vit');
          const p = (y, s = 1, a = 0) => `translate(${x}px,${y}px) scale(${s}) rotate(${a}deg)`;
          const vite = (3300 - 1000 * t) * (trois ? .85 : 1) * (y1 - y0) / H;
          if (T.calme) {
            const y = Math.max(y0, 90) + Math.random() * (Math.min(y1, H - 40) - Math.max(y0, 90) - COTE);
            b.style.transform = p(y); T.apres(2400, () => { if (b.classList.contains('vit') && b.n === nees0) { ranger(b); serie = 0; } });
          } else {
            const pas = [{ transform: p(y0, .2, -40) }, { transform: p(y0 + (y1 - y0) * .07), offset: .07 }];
            if (y1 < H) pas.push({ transform: p(y0 + (y1 - y0) * .9, 1, 14), offset: .9 }, { transform: p(y1, 0, 16) }); else pas.push({ transform: p(y1, 1, 16) });
            b.anim = b.animate(pas, { duration: vite, fill: 'forwards' });
            b.anim.onfinish = () => { ranger(b); serie = 0; };
          }
          const nees0 = b.n = nees;
          regarde(x + COTE / 2);
        }
        T.apres((et.offsetWidth < 500 ? 640 : 560) - 180 * t, nait);
      }
      function fini() {
        fin = true;
        etoiles.forEach(b => { if (b.classList.contains('vit')) { const m = getComputedStyle(b).transform; b.anim?.cancel(); b.classList.replace('vit', 'vue'); b.style.transform = m; b.anim = T.anime(b, [{ transform: m, opacity: 1 }, { transform: m + ' scale(.1)', opacity: 0 }], { duration: 260, fill: 'forwards' }); } });
        px.joue('etoiles-saut'); T.anime(chiffre, [{ scale: 1, opacity: .2 }, { scale: 1.2, opacity: 1 }], { duration: 400, easing: 'cubic-bezier(.34,1.6,.64,1)', fill: 'forwards' });
        T.apres(1100, () => { const n = score; arreter(); et.style.visibility = 'hidden'; J.fini({ titre: `${n} étoile${n > 1 ? 's' : ''}`, pieces: Math.max(2, Math.min(25, Math.round(n / 2))), gagne: n >= 10 }); });
      }
      const jauge = T.$('.et-temps i', z);
      if (T.calme) T.chaque(1000, () => { jauge.style.transform = `scaleX(${Math.max(0, 1 - (Date.now() - debut) / DUREE)})`; });
      else barre = jauge.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: DUREE, fill: 'forwards' });
      chutes = etoiles;
      T.apres(120, nait); T.apres(DUREE, fini);
    },
    arreter,
  };
  function arreter() { chutes.forEach(b => { b.anim?.cancel(); b.anim = null; }); barre?.cancel(); barre = null; chutes = []; }
};
