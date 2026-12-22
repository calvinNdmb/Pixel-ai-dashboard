/* Jeux : on choisit parmi ses quatre jeux, on joue, puis la fin de partie. Chaque jeu a son fichier (jeux-<id>.js) :
     (window.Jeux ||= {}).<id> = (T, J) => ({ nom, dessin, css, lancer(z), arreter() })
   lancer reçoit le terrain vide (tout l'écran) ; arreter coupe ce que T.apres et T.chaque ne coupent pas déjà.
   J.pixel(el, opt)      un endroit où Pixel peut être pendant le jeu
   J.points(n)           n points en haut à droite ; J.point(i, 'gagne' | 'ici' | '') en change un
   J.fini({ titre, pieces, gagne })   la partie est finie : Pixel fête ça (ou console), les pièces, « Encore » ou « Jeux »
   Les pièces sont chez Pixel : 10 au plus par partie, et un plafond par jour. On montre ce qui est vraiment gagné. */
(window.Ecrans ||= {}).jeux = T => {
  const ORDRE = ['cache', 'chifoumi', 'etoiles', 'simon'].filter(id => window.Jeux?.[id]), { $, $$ } = T;
  let enCours = null, hote = null, fin = null, redit = '';
  /* il se met en garde : on joue ? */
  T.animations({ 'jeux-pret': { nom: 'On joue ?', temps: [
    [0, '~vif', 'tasse', 'visage:malin', { mains: { de: [-1, -1, 2], doigts: 'poing' } }],
    [0.18, '~sec', { squash: 0.14, y: 2, jolt: [0, 50] }, 'droit', { g: { at: [13, 2, 5], vers: 'haut', palm: 'dedans', doigts: 'poing', size: 1.35 }, d: { at: [13, -3, 5], vers: 'haut', palm: 'dedans', doigts: 'poing', size: 1.35 } }],
    [0.45, '~vif', { y: 0, squash: 0, x: [0, 1.4, 2.6], g: { up: [0, 3, 2.6] }, d: { up: [0, 3, 2.6, 3.14] } }],
    [1.75, '~sec', { x: 0, bow: 0.16, jolt: [0, -30] }, 'visage:joie', { d: { at: [14, 6, 5], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.5 }, g: { at: [12.6, -7, 2], vers: 'dehors', palm: 'arriere', doigts: 'poing', size: 1.1 } }],
    [2.5, null]] } });
  const J = {
    pixel: (el, opt = {}) => T.pixel(el, opt),
    points(n) { $('.pips').innerHTML = '<i></i>'.repeat(n); },
    point(i, etat) { const p = $$('.pips i')[i]; if (p) p.className = etat; },
    fini({ titre = '', pieces = 0, gagne = true }) {
      T.stop(); const f = $('.fete'), id = enCours;
      f.innerHTML = `<div class="tete"></div><div class="issue"><b class="titre">${titre}</b><div class="suite"><button class="touche encore">Encore</button><button class="touche autres">Jeux</button></div></div>`;
      let v = 0; const n = Math.min(10, pieces);
      if (n > 0 && !window.Pont.enLigne) T.annoncer('Pixel ne répond pas.');
      else if (n > 0) v = T.gagner(n);
      if (v) $('.titre', f).after(T.lot(v));
      else if (n > 0 && window.Pont.enLigne && redit !== new Date().toDateString()) { redit = new Date().toDateString(); $('.titre', f).insertAdjacentHTML('afterend', '<p class="demain">Reviens demain pour d’autres pièces.</p>'); }
      f.classList.add('on'); fin = J.pixel($('.tete', f)); fin.joue(gagne ? 'fier' : 'pouce');
      $('.encore', f).onclick = () => lancer(id); $('.autres', f).onclick = choisir;
    },
  };
  const jeux = Object.fromEntries(ORDRE.map(id => [id, window.Jeux[id](T, J)]));
  function vider() {
    T.stop(); if (enCours) jeux[enCours].arreter?.(); enCours = null;
    const f = $('.fete'); f.className = 'fete'; f.innerHTML = $('.terrain').innerHTML = $('.pips').innerHTML = '';
  }
  function choisir() {
    vider(); T.section.dataset.jeu = '';
    $$('.jeu').forEach(b => { b.classList.remove('entre'); void b.offsetWidth; b.classList.add('entre'); });
    hote.joue('jeux-pret');
  }
  function lancer(id) { vider(); enCours = id; T.section.dataset.jeu = id; jeux[id].lancer($('.terrain')); }
  return {
    html: '<button class="grandface" aria-label="Pixel"></button><div class="grille"></div><div class="terrain"></div><div class="pips"></div><div class="fete"></div>',
    css: `
#jeux .grille{position:absolute;left:392px;top:36px;display:grid;grid-template-columns:182px 182px;grid-auto-rows:196px;gap:16px 12px}
#jeux .jeu{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;border-radius:28px;font-weight:700;font-size:24px;white-space:nowrap}
#jeux .terrain{position:absolute;inset:0;display:none}
#jeux:not([data-jeu=""]) .terrain{display:block}
#jeux:not([data-jeu=""]) :is(.grille,.grandface){display:none}
#jeux .issue{display:flex;flex-direction:column;align-items:center;gap:16px}
#jeux .titre{font-size:44px;font-weight:900;line-height:1.1;white-space:nowrap}
#jeux .suite{display:flex;gap:12px}
#jeux .demain{margin:0;max-width:340px;text-align:center;font-weight:700;font-size:var(--g);line-height:1.25;text-wrap:balance}
#jeux .suite button{height:64px;width:150px;border-radius:32px;font-weight:700;font-size:var(--g)}
#jeux .fete .encore{background:var(--encre);color:var(--c)}
html[data-format=couche] #jeux .grille{left:420px;top:16px;grid-template-columns:219px 219px;grid-auto-rows:182px;gap:14px 12px}
html[data-format=couche] #jeux .lot{height:160px}
html[data-format=debout] #jeux .grille{left:20px;top:446px;grid-template-columns:179px 179px;grid-auto-rows:164px;gap:14px 13px}
html[data-format=debout] #jeux .fete{gap:0}
${ORDRE.map(id => jeux[id].css || '').join('\n')}`,
    entrer() {
      if (!hote) {
        hote = J.pixel($('.grandface')); $('.grandface').onclick = () => hote.joue('rire');
        ORDRE.forEach((id, i) => {
          const b = document.createElement('button'); b.className = 'touche jeu'; b.dataset.id = id; b.style.setProperty('--i', i);
          b.append(T.dessin(jeux[id].dessin, 80), jeux[id].nom); b.onclick = () => lancer(id); $('.grille').append(b);
        });
      }
      choisir();
    },
    sortir() { vider(); },
    /** Un jeu précis, tout de suite (« on joue à cache-cache » : aller.js). */
    lancer(id) { if (jeux[id]) lancer(id); },
    /* pendant un jeu, « Retour » ramène au choix des jeux */
    retour() { if (!enCours) return false; choisir(); return true; },
    info: () => ORDRE.length + ' jeux',
  };
};
