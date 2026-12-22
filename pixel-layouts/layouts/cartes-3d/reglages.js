/* Réglages : la lumière et le son se tirent du doigt, et Pixel les vit ; quatre touches ouvrent le reste (thème, Wi-Fi, téléphone, éteindre).
   On y entre par la petite carte à la roue, en haut du menu. « Retour » remonte d'un cran. */
(window.Ecrans ||= {}).reglages = T => {
  const { $, $$ } = T;
  const etat = { lumiere: 100, son: 60 }, MINI = { lumiere: 10, son: 0 };     // gardés d'une visite à l'autre ; l'écran ne devient jamais tout noir
  const RESEAUX = [{ nom: 'Maison', force: 3 }, { nom: 'Chez Mamie', force: 2 }, { nom: 'Collège', force: 1 }];
  let v = null, vue = 'tout', reseau = 0, essai = 0, noir = null;

  /* ---------- lui ---------- */
  const visiere = { at: [5.6, 6.2, 6], vers: 'dedans', palm: 'bas', doigts: 'ouverte', size: 1.6 };
  T.animations({
    'reglages-ebloui': { nom: 'Ébloui', temps: [
      [0, '~sec', { squash: -.1, bow: -.14, lean: -.12, nod: .08 }, 'yeux:serres', 'bouche:dents', { d: visiere }],
      [.35, '~vif', { squash: 0 }], [1.1, '~vif', { lean: 0, bow: 0, nod: 0 }, 'visage:joie'], [1.8, null]] },
    /* il ne voit plus rien : il avance à tâtons */
    'reglages-sombre': { nom: 'À tâtons', temps: [
      [0, '~vif', { bow: .12, lookX: -1.3, lean: -.1 }, 'yeux:enormes', 'bouche:serree', { mains: { at: [12.2, -5, 7], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.35 } }],
      [.7, '~normal', { lookX: 1.3, lean: .1, g: { up: -2.5 }, d: { up: -7 } }], [1.4, { lookX: 0, lean: 0, g: { up: -6 }, d: { up: -4 } }], [2, null]] },
    'reglages-chut': { nom: 'Chut', temps: [
      [0, '~vif', { bow: .16, lean: .07, squash: -.06 }, 'yeux:mefiants', 'bouche:bisou', { d: { at: [1.6, -7.4, 7], vers: 'haut', palm: 'dedans', doigts: 'index', size: 1.7 }, g: { at: [13, -8, 2], vers: 'bas', palm: 'dedans', doigts: 'molle', size: 1.1 } }],
      [.5, { squash: 0, tip: .08 }], [1.7, null]] },
    'reglages-fort': { nom: 'Trop fort', temps: [
      [0, '~sec', { squash: -.18, bow: .08, x: [0, .4, 5.5] }, 'yeux:serres', 'bouche:tremble', { mains: { at: [11.4, 1.6, 4], vers: [-.35, 1, 0], palm: 'dedans', doigts: 'ouverte', size: 1.65 } }],
      [1.2, '~vif', { x: 0, squash: .06 }, 'visage:joie', 'mains:repos'], [1.9, null]] },
    'reglages-notes': { nom: 'Il écoute', temps: [
      [0, '~vif', { lean: [0, .13, 1.7], tip: [0, .1, 1.7] }, 'yeux:heureux', 'bouche:sourire', { mains: { at: [13.4, -1, 4], vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 1.25, up: [-1, 2, 1.7] } }, 'fx:notes:4'],
      [1.6, { lean: 0, tip: 0 }], [1.9, null]] },
    'reglages-cherche': { nom: 'Cherche le réseau', temps: [
      [0, '~vif', { lean: -.12, lookX: -1.4, yaw: .1, bow: .08 }, 'yeux:grands', 'bouche:coin', { g: visiere }], [.75, '~normal', { lean: .12, lookX: 1.4, yaw: .75 }], [1.5, { lean: 0, lookX: 0, yaw: .436 }], [1.8, null]] },
    'reglages-la': { nom: 'C’est là', temps: [
      [0, '~sec', { lean: .12, lookX: 1.3, yaw: .7, jolt: [0, 25] }, 'visage:joie', { d: { at: [11.6, -2, 6], vers: 'dehors', palm: 'avant', doigts: 'index', size: 1.5 } }],
      [.4, { d: { at: [[11.6, .6, 2.2], -2, 6] } }], [2, null]] },
    'reglages-la-bas': { nom: 'C’est là, en bas', temps: [
      [0, '~sec', { bow: .14, lookY: 1.2, jolt: [0, -20] }, 'visage:joie', { mains: { at: [13, -7, 6], vers: 'bas', palm: 'arriere', doigts: 'index', size: 1.6 } }],
      [.4, { mains: { up: [-7, .8, 2.2] } }], [2, null]] },
    'reglages-bye': { nom: 'À plus', temps: [
      [0, '~vif', { lean: -.06, squash: -.06 }, 'yeux:doux', 'bouche:sourire', { d: { at: [14.4, 7, 4], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.5, turn: [0, .4, 2.4] } }],
      [.9, '~mou', { nod: .26, bow: .12, squash: -.14, curl: -.5, d: { turn: 0 } }, 'yeux:fermes', 'bouche:serree', 'mains:repos'], [2.4, null]] },
  });
  T.humeurs({ 'reglages-triste': { nom: 'Tu pars ?', yeux: 'rect', bouche: 'small', vie: .5, tenue: [{ bow: .08, nod: .1, tip: .1, curl: -.4 }] } });
  const joue = id => T.calme ? v.repos() : v.joue(id);

  /* ---------- les dessins ---------- */
  const SOLEIL = ['.......##.......', '.......##.......', '..##........##..', '..##.######.##..', '....########....', '...##########...', '...##########...', '##.##########.##', '##.##########.##', '...##########...', '...##########...', '....########....', '..##.######.##..', '..##........##..', '.......##.......', '.......##.......'];
  const VIDE = '................', plein = (l, n = 16) => Array.from({ length: n }, (_, y) => l[y] || VIDE);
  const HP = plein({ 1: '.......#........', 2: '......##........', 3: '.....###........', ...Object.fromEntries([4, 5, 6, 7, 8, 9, 10, 11].map(y => [y, '.#######........'])), 12: '.....###........', 13: '......##........', 14: '.......#........' });
  const ONDE1 = plein({ 5: '.........##.....', 6: '..........##....', 7: '..........##....', 8: '..........##....', 9: '..........##....', 10: '.........##.....' });
  const ONDE2 = plein({ 2: '...........##...', 3: '............##..', ...Object.fromEntries([4, 5, 6, 7, 8, 9, 10, 11].map(y => [y, '.............##.'])), 12: '............##..', 13: '...........##...' });
  const CROIX = plein({ 5: '..........##..##', 6: '...........####.', 7: '............##..', 8: '............##..', 9: '...........####.', 10: '..........##..##' });
  const ARC2 = plein({ 2: '....########....', 3: '..############..', 4: '.####......####.', 5: '###..........###' }), ARC1 = plein({ 6: '.....######.....', 7: '...##########...', 8: '...###....###...' }), POINT = plein({ 10: '......####......', 11: '.....######.....', 12: '.....######.....', 13: '......####......' });
  const PALETTE = [VIDE, '.....######.....', '...##########...', '..####..######..', '..####..###..##.', '.##########..##.', '.##..##########.', '.##..##########.', '.##############.', '.##..#######....', '.##..######.....', '..#########.....', '..####..####....', '...###..####....', '.....######.....', VIDE];
  const TELEPHONE = ['....########....', '...##########...', ...Array(9).fill('...##......##...'), '...##########...', '...####..####...', '...####..####...', '...##########...', '....########....'];
  const MARCHE = ['.......##.......', '.......##.......', '...##..##..##...', '..###..##..###..', '.###...##...###.', '.##....##....##.', '##.....##.....##', '##.....##.....##', '##............##', '##............##', '##............##', '.##..........##.', '.###........###.', '..####....####..', '...##########...', '.....######.....'];
  const TOUR = [VIDE, '.....######..##.', '...#########.##.', '..####...######.', '..##.......####.', '.##......######.', '.##.............', '.##.............', '.##.............', '.##..........##.', '.##..........##.', '..##........##..', '..####....####..', '...##########...', '.....######.....', VIDE];
  const COCHE = [VIDE, VIDE, VIDE, '.............##.', '............###.', '...........###..', '..........###...', '.##......###....', '.###....###.....', '..###..###......', '...######.......', '....####........', '.....##.........', VIDE, VIDE, VIDE];
  /* http://pixel.local:8080 : l'appli de Pixel sur un téléphone */
  const QR = ['#######.#..##.#...#######', '#.....#..##..#..#.#.....#', '#.###.#...#.##.##.#.###.#', '#.###.#.....###.#.#.###.#', '#.###.#..#.#.#..#.#.###.#', '#.....#...#.##....#.....#', '#######.#.#.#.#.#.#######', '........#.##.###.........', '##.##.#..###...##.#.....#', '##..##..##..##.#.#.#####.', '#.#.#.#.#.##..####.###..#', '#.#.##...####..#.##.#####', '.###.###.#.##.#.#.##....#', '###.##.##....#.##...#..#.', '####.###.#####.#####.####', '#..###..#..#..#..##.#.#.#', '#..##.#.#....##.#####.##.', '........##.####.#...#..#.', '#######....#.##.#.#.##..#', '#.....#..#..#####...#..#.', '#.###.#.#.#.#..#######.##', '#.###.#.#........###.#.##', '#.###.#..##.#.#.##.##.###', '#.....#.##.........##.###', '#######.#.#.#######..#..#'];
  /** Plusieurs dessins l'un sur l'autre : chacun s'allume à part. */
  function pile(taille, parts, encre) {
    const e = document.createElement('span'); e.style.cssText = `position:relative;display:block;flex:none;width:${taille}px;height:${taille}px`;
    for (const [nom, l] of Object.entries(parts)) { const d = T.dessin(l, taille, encre); d.style.position = 'absolute'; d.style.inset = 0; d.classList.add(nom); e.append(d); } return e;
  }
  const signal = (force, taille) => { const e = pile(taille, { s1: POINT, s2: ARC1, s3: ARC2 }, 'currentColor'); e.classList.add('signal'); e.dataset.force = force; return e; };

  /* ---------- le son : une note par cran, plus aiguë quand on monte ---------- */
  let audio = null;
  function note(n) {
    if (!n) return; try {
      audio ||= new AudioContext(); if (audio.state === 'suspended') audio.resume();
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime; o.type = 'square'; o.frequency.value = 330 * 2 ** (n / 60);
      g.gain.setValueAtTime(.13 * (n / 100) ** 1.6, t); g.gain.exponentialRampToValueAtTime(.0001, t + .09); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .1);
    } catch { /* pas de son ici */ }
  }

  /* ---------- la lumière : un voile noir sur toute l'appli ---------- */
  const penombre = document.createElement('div'); penombre.className = 'penombre'; document.body.append(penombre);

  /* ---------- les deux barres ---------- */
  const zone = (quoi, n) => quoi === 'son' ? (n === 0 ? 'chut' : n > 90 ? 'fort' : 'notes') : (n <= 30 ? 'sombre' : n > 95 ? 'ebloui' : '');
  function peindre() {
    $$('.barre').forEach(b => {
      const q = b.dataset.quoi, n = etat[q]; b.style.setProperty('--vide', 100 - n + '%'); b.setAttribute('aria-valuenow', n); b.setAttribute('aria-valuetext', n ? n + '\u00a0%' : 'Coupé');
      b.dataset.cran = n === 0 ? 0 : n <= 50 ? 1 : 2;
    });
    penombre.style.opacity = (.78 * (1 - etat.lumiere / 100) ** 1.15).toFixed(3);
  }
  function regler(quoi, n) {
    n = Math.round(T.clamp(n, MINI[quoi], 100)); if (n < 5) n = 0; if (n > 97) n = 100; const avant = etat[quoi]; if (n === avant) return;
    etat[quoi] = n; peindre(); if (quoi === 'son' && Math.round(n / 10) !== Math.round(avant / 10)) note(n);
    const z = zone(quoi, n); if (z && z !== zone(quoi, avant)) joue('reglages-' + z);
  }
  function barre(b) {
    const q = b.dataset.quoi; let doigt = null, d0 = 0;
    const lire = e => { const r = b.getBoundingClientRect(); return (e.clientX - r.left - 14) / (r.width - 28) * 100; };
    b.onpointerdown = e => { if (e.button > 0 || doigt !== null) return; doigt = e.pointerId; d0 = etat[q]; try { b.setPointerCapture(doigt); } catch { /* le doigt est déjà parti */ } b.classList.remove('entre'); regler(q, lire(e)); };
    b.onpointermove = e => { if (e.pointerId === doigt) { b.classList.add('tire'); regler(q, lire(e)); } };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = e => { if (e.pointerId !== doigt) return; doigt = null; b.classList.remove('tire'); if (q === 'son' && etat.son !== d0 && zone(q, etat.son) === 'notes' && zone(q, d0) === 'notes') joue('reglages-notes'); };
    b.onkeydown = e => { const n = etat[q], k = { ArrowRight: n + 10, ArrowUp: n + 10, ArrowLeft: n - 10, ArrowDown: n - 10, Home: 0, End: 100 }[e.key]; if (k === undefined) return; e.preventDefault(); regler(q, k); };
  }

  /* ---------- ce qu'il y a derrière les quatre touches ---------- */
  const VUES = {
    tout() { v.humeur(null); },
    theme(z) { const r = document.createElement('div'); r.className = 'rangee'; T.themes.forEach((id, i) => { const b = T.tuileTheme(id, v); b.classList.add('touche', 'plat', 'entre'); b.style.cssText = `--i:${i};--x:${i % 3};--y:${i / 3 | 0}`; r.append(b); }); z.append(r); },
    wifi(z) { RESEAUX.forEach((r, i) => { const b = document.createElement('button'); b.className = 'touche reseau entre'; b.style.setProperty('--i', i); b.append(signal(r.force, 48), r.nom, T.dessin(COCHE, 40, 'currentColor')); b.lastChild.classList.add('oui'); b.setAttribute('aria-pressed', i === reseau); b.onclick = () => relier(i); z.append(b); }); },
    telephone(z) { const q = document.createElement('div'); q.className = 'qr entre'; q.style.setProperty('--i', 0); const d = T.dessin(QR, 100, 'currentColor'); d.style.width = d.style.height = '100%'; q.append(d); q.setAttribute('role', 'img'); q.setAttribute('aria-label', 'Code à scanner : pixel.local'); z.append(q); const m = document.createElement('b'); m.className = 'scanne'; m.textContent = 'Scanne-moi'; z.append(m); joue(T.fmt() === 'debout' ? 'reglages-la-bas' : 'reglages-la'); },
    arret(z) {
      [['Éteindre', MARCHE, 'fort', false], ['Redémarrer', TOUR, '', true]].forEach(([nom, dessin, c, encore], i) => { const b = document.createElement('button'); b.className = 'touche fin entre ' + c; b.style.setProperty('--i', i); b.append(T.dessin(dessin, 56, 'currentColor'), nom); b.onclick = () => eteindre(encore); z.append(b); });
      v.humeur('reglages-triste'); v.repos();
    },
  };
  function montrer(nom, retour) {
    vue = nom; essai++; T.stop(); T.section.dataset.vue = nom; const z = $('.derriere'); z.replaceChildren(); $$('.tout > *').forEach(b => { b.classList.remove('entre', 'revient'); void b.offsetWidth; if (nom === 'tout') b.classList.add(retour ? 'revient' : 'entre'); });
    if (nom !== 'arret') v.humeur(null); VUES[nom](z);
  }
  /* un autre réseau : il cherche, les ondes s'allument une à une, et c'est relié */
  function relier(i) {
    const l = $$('.reseau'); if (i === reseau) { joue('succes'); return; } const n = ++essai; T.stop(); l.forEach((b, k) => { b.setAttribute('aria-pressed', false); b.classList.toggle('cherche', k === i); }); joue('reglages-cherche');
    T.apres(T.calme ? 0 : 1700, () => { if (n !== essai) return; reseau = i; l[i].classList.remove('cherche'); l[i].setAttribute('aria-pressed', true); joue('succes'); });
  }

  /* ---------- éteindre : l'écran se ferme comme une vieille télé ; on le touche, il se rallume ---------- */
  function eteindre(encore) {
    if (noir) return; const e = noir = document.createElement('button'); e.className = 'eteint'; e.setAttribute('aria-label', 'Rallumer'); e.innerHTML = '<i class="haut"></i><i class="bas"></i><i class="trait"></i><span class="points">' + '<i></i>'.repeat(5) + '</span><span class="mot">Touche l’écran</span>'; document.body.append(e);
    const ferme = () => { if (noir !== e) return; e.classList.add('noir'); T.section.classList.remove('on'); if (encore) { e.classList.add('demarre'); T.apres(T.calme ? 600 : 2100, () => rallumer(e)); } else { T.apres(1400, () => e.classList.add('attend')); e.onclick = () => rallumer(e); } };
    if (T.calme) return ferme();
    v.joue('reglages-bye');
    T.apres(1300, () => { const o = { duration: 260, easing: 'cubic-bezier(.6,0,.9,.4)', fill: 'forwards' };
      $('.haut', e).animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], o); $('.bas', e).animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], o);
      $('.trait', e).animate([{ transform: 'scaleX(1)', opacity: 0 }, { transform: 'scaleX(1)', opacity: 1, offset: .45 }, { transform: 'scaleX(.01)', opacity: 1, offset: .9 }, { transform: 'scaleX(0)', opacity: 0 }], { duration: 560, easing: 'ease-in', fill: 'both' }); T.apres(600, ferme); });
  }
  function rallumer(e) {
    if (noir !== e) return; noir = null; e.onclick = null; e.classList.remove('noir', 'demarre', 'attend'); T.reveiller(); if (T.calme) return e.remove();
    const o = { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' };
    $('.haut', e).animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], o); $('.bas', e).animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], o).onfinish = () => e.remove();
  }

  const TUILES = [['theme', 'Thème', PALETTE], ['wifi', 'Wi-Fi', null], ['telephone', 'Téléphone', TELEPHONE], ['arret', 'Éteindre', MARCHE]];
  return {
    html: `<button class="grandface" aria-label="Pixel"></button>
      <div class="tout">
        <button class="touche barre" data-quoi="lumiere" role="slider" aria-label="Lumière" aria-valuemin="10" aria-valuemax="100" style="--i:0"></button>
        <button class="touche barre" data-quoi="son" role="slider" aria-label="Son" aria-valuemin="0" aria-valuemax="100" style="--i:1"></button>
        ${TUILES.map(([id, nom], i) => `<button class="touche tuile" data-ouvre="${id}" style="--i:${i + 2};--x:${i % 2};--y:${i / 2 | 0}"><span class="nom2">${nom}</span></button>`).join('')}
      </div><div class="derriere"></div>`,
    css: `
      .penombre{position:fixed;inset:0;z-index:900;background:#000;opacity:0;pointer-events:none;transition:opacity .15s}
      /* clair : l'ivoire remplit, comme dans Lumières ; thème sombre : c'est l'encre, la plus claire des deux */
      #reglages:not([data-vue=tout]) .tout{display:none}
      /* de retour d'un cran plus bas : tout est déjà à sa place, on peut toucher tout de suite */
      #reglages .revient{animation:reglages-revient .3s var(--sortie)}
      @keyframes reglages-revient{from{opacity:0;scale:.94}}
      #reglages .barre{position:absolute;left:392px;top:calc(28px + var(--n,0)*98px);width:376px;height:84px;overflow:hidden;background:var(--creux);color:var(--encre)}
      #reglages .barre[data-quoi=son]{--n:1}
      #reglages .barre:active{transform:none}
      #reglages .barre .signe{position:absolute;left:22px;top:50%;translate:0 -50%}
      #reglages .barre .niveau,#reglages .barre .niveau>.dans{position:absolute;inset:0;transition:transform .35s var(--ressort-doux)}
      #reglages .barre .niveau{background:var(--plein);color:var(--surplein);overflow:hidden;transform:translateX(calc(-1*var(--vide)))}
      #reglages .barre .dans{transform:translateX(var(--vide))}
      #reglages .barre.tire .niveau,#reglages .barre.tire .dans{transition:none}
      #reglages .barre :is(.o1,.o2,.x){transition:opacity .12s}
      #reglages .barre:not([data-cran="0"]) .x,#reglages .barre[data-cran="0"] :is(.o1,.o2),#reglages .barre[data-cran="1"] .o2{opacity:0}
      #reglages .tuile{position:absolute;left:calc(392px + var(--x)*195px);top:calc(224px + var(--y)*125px);width:181px;height:111px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;font-weight:700;font-size:var(--p);white-space:nowrap}
      #reglages .signal>*{opacity:.22}
      #reglages .signal>.s1,#reglages .signal[data-force="2"]>.s2,#reglages .signal[data-force="3"]>:is(.s2,.s3){opacity:1}
      #reglages .cherche .signal>*{animation:reglages-onde .9s steps(1) infinite;opacity:.22}
      #reglages .cherche .signal>.s2{animation-delay:.2s}#reglages .cherche .signal>.s3{animation-delay:.4s}
      @keyframes reglages-onde{0%{opacity:1}60%{opacity:.22}}
      #reglages .rangee{top:93px}
      #reglages .reseau{position:absolute;left:392px;top:calc(58px + var(--i)*126px);width:376px;height:112px;display:flex;align-items:center;gap:20px;padding:0 26px;font-size:var(--g);font-weight:700;white-space:nowrap;text-align:left}
      #reglages .reseau .oui{margin-left:auto;opacity:0}
      #reglages .reseau[aria-pressed=true]{background:var(--encre);color:var(--ivoire)}
      #reglages .reseau[aria-pressed=true] .oui{opacity:1}
      /* toujours foncé sur clair, quel que soit le thème : sinon un téléphone ne le lit pas */
      #reglages .qr{position:absolute;left:430px;top:40px;width:300px;height:300px;padding:26px;border-radius:26px;background:var(--qr-clair);color:var(--qr-fonce)}
      #reglages .scanne{position:absolute;left:430px;width:300px;top:366px;text-align:center;font-size:var(--g);line-height:1.2;white-space:nowrap}
      #reglages .fin{position:absolute;left:392px;top:calc(72px + var(--i)*175px);width:376px;height:161px;display:flex;align-items:center;justify-content:center;gap:22px;font-size:var(--g);font-weight:700;white-space:nowrap}
      #reglages .fin.fort{background:var(--encre);color:var(--c)}
      html[data-format=couche] #reglages .barre{left:420px;top:calc(16px + var(--n,0)*86px);width:451px;height:72px}
      html[data-format=couche] #reglages .tuile{left:calc(420px + var(--x)*232px);top:calc(188px + var(--y)*109px);width:219px;height:97px;gap:5px}
      html[data-format=couche] #reglages .rangee{top:70px}
      html[data-format=couche] #reglages .reseau{left:420px;top:calc(41px + var(--i)*114px);width:451px;height:100px}
      html[data-format=couche] #reglages .qr{left:506px;top:32px;width:280px;height:280px;padding:24px}
      html[data-format=couche] #reglages .scanne{left:506px;width:280px;top:330px}
      html[data-format=couche] #reglages .fin{left:420px;top:calc(48px + var(--i)*164px);width:451px;height:150px}
      html[data-format=debout] #reglages .grandface{left:43px;top:0;width:325px;height:406px}
      html[data-format=debout] #reglages .barre{left:20px;top:calc(416px + var(--n,0)*82px);width:371px;height:70px}
      html[data-format=debout] #reglages .tuile{left:calc(20px + var(--x)*192.5px);top:calc(580px + var(--y)*112px);width:178.5px;height:100px;gap:6px}
      html[data-format=debout] #reglages .rangee{top:480px}
      html[data-format=debout] #reglages .reseau{left:20px;top:calc(440px + var(--i)*114px);width:371px;height:102px}
      html[data-format=debout] #reglages .qr{left:65px;top:422px;width:281px;height:281px;padding:24px}
      html[data-format=debout] #reglages .scanne{left:65px;width:281px;top:722px}
      html[data-format=debout] #reglages .fin{left:20px;top:calc(452px + var(--i)*164px);width:371px;height:150px}
      .eteint{position:fixed;inset:0;z-index:950;overflow:hidden;color:#fff}
      .eteint>i{position:absolute;left:0;right:0;height:50.5%;background:#000;transform:scaleY(0)}
      .eteint .haut{top:0;transform-origin:50% 0}.eteint .bas{bottom:0;transform-origin:50% 100%}
      .eteint .trait{top:calc(50% - 3px);height:6px;background:#fff;opacity:0;transform:none}
      .eteint.noir{background:#000}
      .eteint :is(.points,.mot){position:absolute;left:0;right:0;display:none;justify-content:center;pointer-events:none}
      .eteint .points{top:calc(50% - 8px);gap:12px}.eteint .points i{width:16px;height:16px;background:var(--surnuit);opacity:.2}
      .eteint.demarre .points{display:flex}.eteint.demarre .points i{animation:reglages-demarre .01s forwards;animation-delay:calc(var(--d)*340ms + 300ms)}
      .eteint .points i:nth-child(1){--d:0}.eteint .points i:nth-child(2){--d:1}.eteint .points i:nth-child(3){--d:2}.eteint .points i:nth-child(4){--d:3}.eteint .points i:nth-child(5){--d:4}
      @keyframes reglages-demarre{to{opacity:1}}
      .eteint.attend .mot{display:flex;bottom:44px;font-size:var(--p);opacity:.6;animation:fondu .8s backwards}
    `,
    entrer() {
      if (!v) {
        v = T.pixel($('.grandface'));
        $$('.barre').forEach(b => {
          const signe = encre => { const s = document.createElement('span'); s.className = 'signe'; s.append(b.dataset.quoi === 'son' ? pile(46, { hp: HP, o1: ONDE1, o2: ONDE2, x: CROIX }, encre) : T.dessin(SOLEIL, 46, encre)); return s; };
          const n = document.createElement('span'), d = document.createElement('span'); n.className = 'niveau'; d.className = 'dans'; d.append(signe('currentColor')); n.append(d); b.append(signe('currentColor'), n); barre(b);
        });
        $$('.tuile').forEach((b, i) => { const [id, , l] = TUILES[i]; b.prepend(l ? T.dessin(l, 44) : signal(3, 44)); b.onclick = () => montrer(id); });
        $('.grandface').onclick = () => joue('rire');
      }
      this.theme(); peindre(); montrer('tout'); joue('salut');
    },
    sortir() { essai++; v.humeur(null); if (noir) { noir.remove(); noir = null; } },
    retour() { if (vue === 'tout') return false; const de = vue; montrer('tout', true); if (de === 'arret') joue('succes'); else v.repos(); return true; },
    format() { if (vue !== 'tout') $$('.derriere .entre').forEach(b => b.classList.remove('entre')); },
    /* le code à scanner et les barres prennent l'encre et l'ivoire du thème, dans le bon sens */
    theme() {
      const s = getComputedStyle(T.section), a = s.getPropertyValue('--encre').trim(), b = s.getPropertyValue('--ivoire').trim(), l = h => [1, 3, 5].reduce((t, i, k) => t + parseInt(h.slice(i, i + 2), 16) * [.3, .59, .11][k], 0), sombre = l(a) > l(b), [fonce, clair] = sombre ? [b, a] : [a, b], poser = (n, c) => T.section.style.setProperty('--' + n, c);
      poser('qr-fonce', fonce); poser('qr-clair', clair); poser('plein', clair); poser('surplein', fonce); poser('creux', sombre ? 'var(--ivoire)' : 'var(--cf)');
      $$('[data-choix]').forEach(x => x.setAttribute('aria-pressed', x.dataset.choix === document.documentElement.dataset.theme));
    },
  };
};
