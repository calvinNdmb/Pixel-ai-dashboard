/* Chifoumi : on touche un signe, Pixel secoue le poing trois fois et montre le sien. Le premier à 2.
   Chaque manche de Pixel est une seule animation : les trois coups, sa main, puis ce qu'il en pense. */
(window.Jeux ||= {}).chifoumi = (T, J) => {
  const SIGNES = [      // poing, feuille, ciseaux : chacun bat celui d'avant
    { nom: 'Pierre', doigts: 'poing', main: { size: 2.7, palm: 'avant', vers: 'haut' }, dessin: [
      '................', '................', '................', '...##.##.##.##..', '..###.##.##.###.', '..###.##.##.###.', '..###.##.##.###.', '..#############.',
      '..#############.', '..#.........###.', '..##########.##.', '..##########.##.', '..#############.', '...###########..', '....#########...', '................'] },
    { nom: 'Feuille', doigts: 'ecartee', main: { size: 2.45, palm: 'avant', vers: 'haut' }, dessin: [
      '.......##.......', '....##.##.##....', '....##.##.##....', '.##.##.##.##....', '.##.##.##.##....', '.##.##.##.##....', '.##.##.##.##....', '.###########..##',
      '.###########.###', '.##############.', '.#############..', '.############...', '..###########...', '...#########....', '....#######.....', '....#######.....'] },
    { nom: 'Ciseaux', doigts: 'deux', main: { size: 2.55, palm: 'avant', vers: 'haut' }, dessin: [
      '.....##.....###.', '.....###....###.', '.....###...###..', '......##...###..', '......###.###...', '......###.###...', '.##.##.######...', '.##.##.######...',
      '.##.##.#######..', '.#############..', '.######.....##..', '.############...', '..###########...', '...#########....', '....#######.....', '....#######.....'] },
  ];
  const bat = (a, b) => (a - b + 3) % 3 === 1;
  const nomAnim = (s, issue) => `chifoumi-${SIGNES[s].doigts}-${issue}${T.calme ? '-calme' : ''}`;
  const COUPS = 1.14;      // quand la main s'ouvre

  /* issue, pour Pixel : gagne, perd, nul */
  function animation(s, issue, calme) {
    const S = SIGNES[s], t0 = calme ? 0 : COUPS, poing = y => ({ la: [13.5, y, 5], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.95 });
    const temps = calme ? [] : [[0, '~vif', { x: -7, lookX: 0.9, lean: -0.06, squash: -0.04 }, 'yeux:normaux', 'bouche:serree', { d: poing(8) }]];
    if (!calme) for (let i = 0; i < 3; i++) temps.push(
      [0.14 + i * 0.34, '~sec', { squash: -0.16, jolt: [0, -14] }, 'yeux:serres', { d: poing(-5) }],
      [0.31 + i * 0.34, '~sec', { squash: 0.07 }, 'yeux:normaux', ...(i < 2 ? [{ d: poing(8) }] : [])]);
    temps.push([t0, '~sec', { x: -7, lookX: 0.9, lean: -0.1, squash: 0.12, jolt: [0, 40] }, 'yeux:grands', 'bouche:ronde', { d: { la: [15, 2, 6], doigts: S.doigts, ...S.main } }]);
    const r = t0 + 0.6;      // on lit sa main, puis il réagit
    if (issue === 'gagne') temps.push(
      [r, '~vif', { squash: 0.14, y: 3, lean: 0.1, jolt: [0, 50] }, 'visage:joie', { g: { at: [13, 2, 4], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.4 }, d: { size: S.main.size * 1.12 } }],
      [r + 0.25, '~elastique', { squash: 0, y: 0 }, { g: { up: [2, 2.6, 2.8] } }]);
    else if (issue === 'perd') temps.push(
      [r, '~sec', { squash: -0.2, tip: 0.16, bow: 0.14 }, 'yeux:tristes', 'bouche:bouh', { d: { la: [15, -11, 6], size: 1.7 } }],
      [r + 0.5, '~mou', { lookX: 0, lookY: 0.6 }, 'bouche:coin']);
    else temps.push(
      [r, '~vif', { squash: 0.04, tip: -0.2, lean: 0.06 }, 'yeux:enormes', 'bouche:ronde'],
      [r + 0.55, '~vif', { tip: 0 }, 'visage:joie']);
    temps.push([t0 + 1.85, null]);
    return { nom: `${S.nom}, ${issue}`, temps };
  }
  T.animations(Object.fromEntries([0, 1, 2].flatMap(s => ['gagne', 'perd', 'nul'].flatMap(issue => [
    [`chifoumi-${SIGNES[s].doigts}-${issue}`, animation(s, issue, false)], [`chifoumi-${SIGNES[s].doigts}-${issue}-calme`, animation(s, issue, true)]]))));

  let libre = false, v, touches = [], scoreMoi, scoreLui, pastilles;
  function jouer(i) {
    if (!libre) return;
    libre = false;
    const s = Math.random() * 3 | 0, moi = bat(i, s), lui = bat(s, i), issue = lui ? 'gagne' : moi ? 'perd' : 'nul', t = touches[i];
    const mains = T.section.querySelector('.ch');
    mains.dataset.signe = SIGNES[s].doigts; mains.dataset.issue = issue;
    touches.forEach(x => x.classList.add(x === t ? 'choisie' : 'partie'));
    v.joue(nomAnim(s, issue));
    const montre = T.calme ? 0 : COUPS * 1000, verdict = montre + (T.calme ? 0 : 600);
    T.apres(verdict, () => {
      if (moi) { t.classList.add('gagnante'); J.point(scoreMoi++, 'gagne'); }
      else if (lui) { t.classList.add('ecrasee'); pastilles[scoreLui++].className = 'gagne'; }
      else T.anime(t, [{ rotate: '0deg' }, { rotate: '-10deg' }, { rotate: '10deg' }, { rotate: '-5deg' }, { rotate: '0deg' }], { duration: 420 });
    });
    T.apres(montre + 2000, () => {
      if (scoreMoi === 2 || scoreLui === 2) {
        const gagne = scoreMoi === 2;
        return J.fini({ titre: gagne ? 'Gagné !' : 'Pixel gagne', pieces: gagne ? 10 : 3, gagne });
      }
      touches.forEach(x => x.classList.remove('choisie', 'partie', 'gagnante', 'ecrasee'));
      libre = true;
    });
  }

  return {
    nom: 'Chifoumi',
    dessin: SIGNES[2].dessin,
    css: `
#jeux .ch{--w:168px;--h:112px;--x:600px;--y:96px;--dx:0px;--dy:126px;--vx:-30px;--vy:0px}
#jeux .ch-loge{position:absolute;left:20px;top:44px;width:540px;height:436px;pointer-events:none}
#jeux .ch-t{position:absolute;left:calc(var(--x) + var(--i)*var(--dx));top:calc(var(--y) + var(--i)*var(--dy));width:var(--w);height:var(--h);display:grid;place-items:center;border-radius:28px;transition:transform .42s var(--ressort),opacity .18s}
#jeux .ch-t:active{transform:scale(.9);transition-duration:.08s}
#jeux .ch-t.choisie{transform:translate(calc((1 - var(--i))*var(--dx) + var(--vx)),calc((1 - var(--i))*var(--dy) + var(--vy))) scale(1.3)}
#jeux .ch-t.choisie.gagnante{background:var(--encre);transform:translate(calc((1 - var(--i))*var(--dx) + var(--vx)),calc((1 - var(--i))*var(--dy) + var(--vy))) scale(1.55) rotate(-6deg)}
#jeux .ch-t.gagnante path{fill:var(--ivoire)}
#jeux .ch-t.choisie.ecrasee{transform:translate(calc((1 - var(--i))*var(--dx) + var(--vx)),calc((1 - var(--i))*var(--dy) + var(--vy) + var(--h)*.5)) scale(1.65,.38)}
#jeux .ch-t.partie{opacity:0;pointer-events:none;transform:scale(.6)}
#jeux .ch-lui{position:absolute;left:290px;top:46px;translate:-50% 0;display:flex;gap:14px}
#jeux .ch-lui i{width:20px;height:20px;border-radius:10px;background:var(--vif);transition:transform .45s var(--ressort),background-color .2s}
#jeux .ch-lui i.gagne{background:var(--encre);transform:scale(1.25)}
#jeux[data-jeu=chifoumi] .pips{right:90px}
html[data-format=couche] #jeux .ch{--x:671px;--y:76px;--w:180px;--h:96px;--dy:110px}
html[data-format=couche] #jeux .ch-loge{left:50px;top:20px;width:540px;height:400px}
html[data-format=couche] #jeux .ch-lui{left:320px;top:34px}
html[data-format=couche] #jeux[data-jeu=chifoumi] .pips{right:74px}
html[data-format=debout] #jeux .ch{--x:20px;--y:664px;--w:115px;--h:128px;--dx:128px;--dy:0px;--vx:0px;--vy:-20px}
html[data-format=debout] #jeux .ch-loge{left:0;top:116px;width:411px;height:400px}
html[data-format=debout] #jeux .ch-lui{left:205px;top:42px}
html[data-format=debout] #jeux[data-jeu=chifoumi] .pips{right:auto;left:205px;top:560px;translate:-50% 0}`,
    lancer(z) {
      z.innerHTML = '<div class="ch"><div class="ch-loge"></div><div class="ch-lui"><i></i><i></i></div></div>';
      const f = z.firstChild;
      v = J.pixel(f.querySelector('.ch-loge')); pastilles = [...f.querySelectorAll('.ch-lui i')];
      touches = SIGNES.map((S, i) => {
        const b = document.createElement('button'); b.className = 'touche ch-t'; b.dataset.s = S.doigts; b.style.setProperty('--i', i); b.setAttribute('aria-label', S.nom);
        b.append(T.dessin(S.dessin, 80)); b.onpointerdown = () => jouer(i); b.onclick = e => { if (!e.detail) jouer(i); }; f.append(b); return b;
      });
      scoreMoi = scoreLui = 0; J.points(2); libre = true; v.joue('salut');
    },
    arreter() { libre = false; },
  };
};
