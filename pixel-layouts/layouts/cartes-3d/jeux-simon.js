/* Simon : Pixel au milieu de quatre grandes touches. Il montre la suite, puis c'est à toi. Une de plus à chaque tour, jusqu'à 7. */
(window.Jeux ||= {}).simon = (T, J) => {
  const TOUCHES = [
    { id: 'hg', nom: 'Cœur', d: [
      '................', '................', '..####....####..', '.######..######.',
      '################', '################', '################', '################',
      '.##############.', '..############..', '...##########...', '....########....',
      '.....######.....', '......####......', '.......##.......', '................'] },
    { id: 'hd', nom: 'Étoile', d: [
      '.......##.......', '.......##.......', '......####......', '......####......',
      '.....######.....', '################', '################', '.##############.',
      '..############..', '...##########...', '...##########...', '..############..',
      '..#####..#####..', '..####....####..', '.###........###.', '.##..........##.'] },
    { id: 'bg', nom: 'Lune', d: [
      '................', '......#####.....', '....#####.......', '...#####........',
      '..#####.........', '.#####..........', '.#####..........', '.#####..........',
      '.######.........', '.#######........', '..#########..##.', '..#############.',
      '...###########..', '....#########...', '......#####.....', '................'] },
    { id: 'bd', nom: 'Note', d: [
      '................', '.....##########.', '.....##########.', '.....##########.',
      '.....##......##.', '.....##......##.', '.....##......##.', '.....##......##.',
      '.....##......##.', '.....##......##.', '..#####...#####.', '.######..######.',
      '.######..######.', '..####....####..', '................', '................'] },
  ];
  const LONG = 7;
  /* il regarde la touche et la montre du doigt, du côté où elle est */
  const montre = (nom, x, y) => ({ nom, temps: [
    [0, '~sec', { lookX: 1.5 * x, lookY: -1.1 * y, lean: 0.11 * x, tip: 0.13 * x, yaw: 0.436 + 0.34 * x, squash: 0.06 * y }, 'yeux:grands', 'bouche:ronde',
      { [x < 0 ? 'g' : 'd']: { la: [15 * x + (x > 0 ? 1 : 0), y > 0 ? 9.5 : -9, 5], vers: [1, 0.7 * y, 0], palm: 'avant', doigts: 'index', size: 1.55 } }],
    [0.6, null]] });
  T.animations({
    'simon-hg': montre('En haut à gauche', -1, 1), 'simon-hd': montre('En haut à droite', 1, 1),
    'simon-bg': montre('En bas à gauche', -1, -1), 'simon-bd': montre('En bas à droite', 1, -1),
    'simon-toi': { nom: 'À toi', temps: [
      [0, '~vif', { squash: -0.1 }, 'yeux:normaux'],
      [0.15, '~sec', { squash: 0.1, jolt: [0, 30] }, 'visage:joie', { mains: { at: [13.6, -4, 6], vers: [0.3, 0.3, 1], palm: 'haut', doigts: 'ouverte', size: 1.4 } }],
      [0.4, '~vif', { squash: 0 }], [1.3, null]] },
  });
  return {
    nom: 'Simon', dessin: ['.######..######.', '.######..######.', '.######..######.', '.######..######.', '.######..######.', '.######..######.', '................', '................', '.######..######.', '.######..######.', '.######..######.', '.######..######.', '.######..######.', '.######..######.', '................', '................'],
    css: `
/* plus large que lui, et devant les touches : son doigt va jusqu'à elles */
#jeux .si-pixel{position:absolute;left:210px;top:78px;width:380px;height:362px;pointer-events:none;z-index:2}
#jeux .si-pad{position:absolute;width:220px;height:168px;left:32px;top:104px;border-radius:28px;display:flex;align-items:center;justify-content:center;color:var(--encre);transition:transform .35s var(--ressort),translate .1s}
#jeux .si-pad.hd,#jeux .si-pad.bd{left:548px}
#jeux .si-pad.bg,#jeux .si-pad.bd{top:288px}
#jeux .si[data-tour=pixel] .si-pad{transform:scale(.92);pointer-events:none}
#jeux .si[data-tour=fin] .si-pad{pointer-events:none}
#jeux .si-pad.on{background:var(--encre);color:var(--c)}
#jeux .si[data-tour=pixel] .si-pad.on{transform:scale(.86)}
#jeux .si[data-tour=toi] .si-pad.on,#jeux .si[data-tour=fin] .si-pad.on{transform:scale(.9)}
html[data-format=couche] #jeux .si-pixel{left:255px;top:36px;width:381px;height:362px}
html[data-format=couche] #jeux .si-pad{left:20px;top:86px;width:244px;height:148px}
html[data-format=couche] #jeux .si-pad.hd,html[data-format=couche] #jeux .si-pad.bd{left:627px}
html[data-format=couche] #jeux .si-pad.bg,html[data-format=couche] #jeux .si-pad.bd{top:247px}
html[data-format=debout] #jeux .si-pixel{left:16px;top:256px;width:380px;height:350px}
html[data-format=debout] #jeux .si-pad{left:20px;top:88px;width:179px;height:164px}
html[data-format=debout] #jeux .si-pad.hd,html[data-format=debout] #jeux .si-pad.bd{left:212px}
html[data-format=debout] #jeux .si-pad.bg,html[data-format=debout] #jeux .si-pad.bd{top:616px}`,
    lancer(z) {
      z.innerHTML = `<div class="si" data-tour="pixel"><div class="si-pixel"></div>${TOUCHES.map((t, i) => `<button class="touche si-pad ${t.id} entre" style="--i:${i}" aria-label="${t.nom}"></button>`).join('')}</div>`;
      const si = z.firstChild, pads = T.$$('.si-pad', z), px = J.pixel(T.$('.si-pixel', z));
      const suite = []; let rang = 0;
      J.points(LONG); px.joue('k-salut');
      const allume = (i, ms) => {
        const b = pads[i], n = b.n = (b.n || 0) + 1;
        b.classList.add('on'); px.joue('simon-' + TOUCHES[i].id);
        T.apres(ms, () => { if (b.n === n) b.classList.remove('on'); });
      };
      const rebond = () => pads.forEach(b => T.anime(b, [{ scale: 1 }, { scale: 1.06, offset: .4 }, { scale: 1 }], { duration: 380, easing: 'ease-out' }));
      function tour() {
        let i; do i = Math.random() * 4 | 0; while (suite.length > 1 && suite.at(-1) === i && suite.at(-2) === i);
        suite.push(i); rang = 0; si.dataset.tour = 'pixel'; si.dataset.n = suite.length;
        J.point(suite.length - 1, 'ici');
        const pas = suite.length < 4 ? 560 : suite.length < 6 ? 510 : 450;
        suite.forEach((p, k) => T.apres(250 + k * pas, () => allume(p, pas - 150)));
        T.apres(250 + suite.length * pas, () => { si.dataset.tour = 'toi'; rebond(); px.joue('simon-toi'); });
      }
      function touche(i) {
        if (si.dataset.tour !== 'toi') return;
        const b = pads[i];
        T.anime(b, [{ translate: '0 0' }, { translate: '0 9px', offset: .3 }, { translate: '0 0' }], { duration: 240, easing: 'ease-out' });
        if (i !== suite[rang]) return rate(i);
        allume(i, 230);
        if (++rang < suite.length) return;
        J.point(suite.length - 1, 'gagne'); si.dataset.tour = 'attend';
        if (suite.length === LONG) { si.dataset.tour = 'fin'; T.apres(450, () => { px.joue('k-oui'); rebond(); }); T.apres(1500, () => J.fini({ titre: 'Bravo !', pieces: 25 })); return; }
        T.apres(420, () => px.joue('k-oui'));
        T.apres(1350, tour);
      }
      /* raté : la touche dit non, puis la bonne se montre deux fois */
      function rate(i) {
        const bon = suite[rang], n = suite.length - 1;
        si.dataset.tour = 'fin'; pads.forEach(b => { b.n = (b.n || 0) + 1; b.classList.remove('on'); });
        T.anime(pads[i], [0, -14, 12, -8, 5, 0].map(x => ({ translate: x + 'px 0' })), { duration: 420 });
        px.joue('confus');
        T.apres(650, () => allume(bon, 380));
        T.apres(1250, () => allume(bon, 600));
        T.apres(2300, () => J.fini({ titre: 'Presque !', pieces: Math.max(2, n * 3), gagne: false }));
      }
      pads.forEach((b, i) => {
        b.append(T.dessin(TOUCHES[i].d, 96, 'currentColor'));
        b.addEventListener('animationend', () => b.classList.remove('entre'));
        b.onpointerdown = e => { e.preventDefault(); touche(i); };
        b.onclick = e => { if (!e.detail) touche(i); };      // au clavier
      });
      T.apres(650, tour);
    },
    arreter() {},
  };
};
