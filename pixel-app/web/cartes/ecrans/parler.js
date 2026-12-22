/* Parler, avec le vrai Pixel. Sur son écran (le Pi) on touche Pixel ou le micro : il écoute (pixel/voix.py), les mots s'écrivent, puis il répond.
   Partout, des phrases toutes prêtes envoient de vraies commandes (cmd, pixel/commands.py) qui marchent sans clé Claude ; au téléphone et dans un navigateur, on peut aussi écrire.
   La réponse vient de Claude (chat), d'une blague (habitudes.rire), d'une phrase du serveur (toast) ou de son corps.
   Une chose à la fois : repos → écoute → réflexion → réponse → repos. Pendant qu'il parle, toucher passe à la suite. */
(window.Ecrans ||= {}).parler = T => {
  const { $, $$, C } = T;

  /* les six idées : ce qu'on lit, ce qui part à Pixel (rien : la page a déjà la réponse), et son numéro */
  const PHRASES = [
    { dit: 'Raconte une blague', cmd: 'raconte une blague', fait: 'blague' },
    { dit: 'Fais le poisson', cmd: 'fais le poisson', fait: 'poisson' },
    { dit: 'Quel temps fait-il ?', fait: 'meteo' },
    { dit: 'Fais une grimace', cmd: 'fais une grimace', fait: 'grimace' },
    { dit: 'Fais dodo', cmd: 'fais dodo', fait: 'dodo' },
    { dit: 'Un bisou', cmd: 'bisou', fait: 'amour' },
  ];
  /* ses blagues sont écrites dans la page de ses scènes : le serveur n'envoie que leur numéro (la même lecture que pixel/habitudes.py) */
  let blagues = window.PixelHabitudesPack?.blagues || [];
  if (!blagues.length && T.ici !== 'local') fetch('/app/scenes/habitudes.js').then(r => r.ok ? r.text() : '').then(s => {
    blagues = [...s.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/B\('((?:[^'\\]|\\.)*)',\s*'((?:[^'\\]|\\.)*)'\)/g)].map(m => [m[1], m[2]].map(x => x.replace(/\\'/g, "'")));
    if (blagues.length && etat === 'repos' && v) garnir();
  }, () => {});

  /* ---------- ses numéros ---------- */
  const mains = o => ({ mains: o });
  /* des bulles (poisson) : des cubes marqués « o » qui montent à côté de sa bouche */
  const bulles = (cote, n = 3) => ({ fx: P => { const F = window.P3.FACE; for (let i = 0; i < n; i++) P.cubes.spawn(null, null, { life: 1.3, late: i * .16, sign: 'o', colour: 'eau', path: age => { const p = P.onBody(F.axis, F.mouthY, 9); return [p.x + cote * (6.5 + age * 4) + Math.sin(age * 8 + i) * .8, p.y + age * (9 + i * 2), p.z + 3, 2.2 + i * .6 + age, [0, 0, 0]]; } }); } });
  /* de grosses gouttes, de chaque côté de lui : elles se voient mieux que la pluie fine du nuage */
  const averse = { fx: P => { for (let i = 0; i < 26; i++) { const c = i % 2 ? 1 : -1, x = P.group.position.x + c * (11.5 + (i * 3.7) % (c > 0 ? 3.5 : 6)) + .8, t = .9 + (i % 3) * .05; P.cubes.spawn(null, null, { life: t, late: i * .12, sign: '', colour: 'eau', path: age => [x, 17 - age * 14 - age * age * 24, 3, 1.5, [0, 0, 0]] }); } } };
  /* des petits coups de tête : « oui, oui, je t'entends » */
  const hoche = t => [[t, '~vif', { nod: .28, squash: -.05 }], [t + .18, { nod: -.02, squash: .04 }]];
  const oreille = { d: { at: [14.6, 5, 2], vers: 'haut', palm: [-.5, 0, 1], doigts: 'ouverte', size: 1.75 }, g: { at: [13.2, -8.5, 2], vers: 'bas', palm: 'dedans', doigts: 'ouverte', size: 1 } };
  T.animations({
    /* la main à l'oreille, penché vers les mots ; dure plus que la plus longue question */
    'parler-ecoute': { nom: 'Écoute', temps: [
      [0, '~vif', { squash: -.1, lean: -.08 }, 'yeux:grands', 'bouche:sourire'],
      [.14, '~sec', { lean: .2, tip: .14, bow: .1, yaw: -.12, lookX: 1, squash: .06, jolt: [0, 30] }, oreille],
      [.45, '~vif', { squash: 0 }],
      ...hoche(.9), [1.3, 'bouche:ronde'], ...hoche(1.9), [2.3, 'bouche:sourire'], ...hoche(2.9), ...hoche(4.1), ...hoche(5.3), ...hoche(6.5), [8, null]] },
    /* le doigt sur la bouche, les yeux au plafond */
    'parler-pense': { nom: 'Réfléchit', temps: [
      [0, '~vif', { lean: -.14, tip: -.2, lookX: -1, lookY: -1.3, nod: -.12 }, 'yeux:grands', { yeux: { dy: .9 } }, 'bouche:coin',
        { d: { at: [7.6, -5.6, 6], vers: [-.6, 1, 0], palm: 'arriere', doigts: 'index', size: 1.75 }, g: { at: [13.4, -8, 2], vers: [-1, -.2, 0], palm: 'arriere', doigts: 'poing', size: 1.1 } }],
      [.45, '~sec', { d: { up: -3.8 } }], [.6, { d: { up: -5.6 } }], [.85, { d: { up: -3.8 } }], [1, { d: { up: -5.6 } }, { lookX: 1, tip: .1, lean: .06 }], [3, null]] },
    /* joues gonflées, mains en nageoires, il nage d'un côté puis de l'autre */
    'parler-poisson': { nom: 'Poisson', temps: [
      [0, '~vif', { squash: -.18, cheeks: .3 }, 'yeux:enormes', 'bouche:bisou', { bouche: { up: [.7, .5, 1.2], down: [.7, .5, 1.2] } }],
      [.2, '~sec', { squash: .04, cheeks: 1, round: .22 }, mains({ at: [11.8, -5, 3], vers: 'dehors', palm: 'avant', doigts: 'ecartee', size: 1.3, turn: [0, .55, 2.6] }), 'fx:eclats:6'],
      [.6, '~mou', { x: -1, lean: -.14, yaw: -.1, lookX: -.8 }, bulles(-1)],
      [1.4, { x: .4, lean: .14, yaw: .5, lookX: .8 }, bulles(1)],
      [2.35, { x: -1, lean: -.14, yaw: -.1, lookX: -.8 }, bulles(-1)],
      [3.3, { x: 0, lean: 0, yaw: .3, lookX: 0 }, bulles(1, 4)],
      [4.4, '~sec', { cheeks: 0, round: 0, squash: -.12 }, 'visage:joie', 'mains:repos'], [4.6, '~elastique', { squash: 0 }], [5.2, null]] },
    /* il raconte (l'index levé, l'air malin), se tait et guette, se retient de rire ; la chute est jouée par « fourire » */
    'parler-blague': { nom: 'Blague', temps: [
      [0, '~vif', { bow: .16, lean: -.1, lookX: .5 }, 'yeux:malins', 'bouche:rire', { bouche: { down: [2, .9, 3] } }, { d: { at: [14.6, 4, 3], vers: 'haut', palm: 'avant', doigts: 'index', size: 1.6 }, g: { at: [13.4, -7, 3], vers: 'dehors', palm: 'haut', doigts: 'ouverte', size: 1.2 } }],
      [.3, { d: { up: 7 } }], [.5, { d: { up: 4 } }], [.7, { nod: .15 }], [.9, { nod: 0, lean: .08 }], [1.1, { d: { up: 7 } }], [1.3, { d: { up: 4 } }],
      [1.5, { lean: -.04, nod: .15 }], [1.7, { nod: 0 }],
      /* le silence : il se penche et attend */
      [2.15, '~sec', { bow: .34, lean: 0, lookX: 0, squash: -.04 }, 'yeux:grands', { yeux: { dy: .8 } }, 'bouche:coin', mains({ at: [13.6, -3.5, 3], vers: [1, .5, 0], palm: [0, .5, 1], doigts: 'ouverte', size: 1.4 })],
      [2.8, 'oeild:fermes'],
      /* il n'y tient plus */
      [3.5, '~vif', { cheeks: .8, squash: -.1, x: [0, .3, 5.5] }, 'yeux:serres', 'bouche:serree'], [6, null]] },
    /* un nuage, la pluie ; il se ratatine sous ses deux mains et regarde en l'air */
    'parler-pluie': { nom: 'Pluie', temps: [
      [0, '~vif', { x: 4.6, lookY: -1.4, nod: -.25 }, 'yeux:grands', 'bouche:ronde'],
      [.3, 'fx:pluie:3.6', averse],
      [.6, '~sec', { y: -5.2, squash: -.14, lookY: 0, nod: .12, jolt: [0, 20] }, 'yeux:serres', 'bouche:tremble', mains({ at: [8.2, 16.4, 4], vers: [-1, .35, 0], palm: 'bas', doigts: 'ouverte', size: 1.7 })],
      [1.2, '~vif', { x: [4.6, .3, 5.5] }],
      [1.7, { x: 4.6, lookY: -1.5, lookX: .8, tip: .1 }, 'yeux:grands', 'bouche:coin'],
      [2.6, { lookX: -.8, tip: -.1 }],
      [3.2, { lookX: 0, tip: 0, x: [4.6, .3, 5.5] }, 'yeux:serres', 'bouche:tremble'],
      [4.1, '~sec', { x: 0, y: 1.5, squash: .14, lookY: 0, nod: 0 }, 'visage:joie', mains({ at: [15, 6, 2], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.3 })],
      [4.35, '~elastique', { y: 0, squash: 0 }], [4.9, null]] },
    /* un grand bâillement, puis la joue sur la main : l'humeur « parler-dort » garde la pose */
    'parler-nuit': { nom: 'Bonne nuit', temps: [
      [0, '~mou', { squash: -.06, nod: .1 }, 'yeux:fermes', 'bouche:baille'],
      [.3, { squash: .14, nod: -.3, bow: -.12, jaw: .2 }, mains({ at: [13, 8, 1], vers: [.7, 1, 0], palm: 'avant', doigts: 'ecartee', size: 1.2 })],
      [1.6, '~mou', { squash: -.1, nod: .2, bow: .05, jaw: 0, tip: .2 }, 'bouche:serree', { d: { at: [12.6, -2.5, 4], vers: [-.6, 1, 0], palm: [-.3, .2, 1], doigts: 'ouverte', size: 1.7 }, g: { at: [13, -9.5, 1], vers: 'bas', palm: 'dedans', doigts: 'molle', size: 1 } }],
      [2.6, null]] },
  });
  T.humeurs({ 'parler-dort': { nom: 'Dort', yeux: 'closed', bouche: 'small', joues: 1.1, vie: .45, signes: 'Z', teinte: 'nuit', fx: ['zzz', 2.2],
    tenue: [{ tip: .26, lean: .12, nod: .24, squash: -.1, curl: -.4 }, { d: { at: [12.6, -2.5, 4], vers: [-.6, 1, 0], palm: [-.3, .2, 1], doigts: 'ouverte', size: 1.7 }, g: { at: [13, -9.5, 1], vers: 'bas', palm: 'dedans', doigts: 'molle', size: 1 } }] } });

  /* ---------- l'écran ---------- */
  const MICRO = [
    '................', '......####......', '.....######.....', '.....######.....', '.....######.....', '.....######.....',
    '..##.######.##..', '..##.######.##..', '..##..####..##..', '...##......##...', '....########....', '......####......',
    '.......##.......', '.......##.......', '....########....', '................'];
  const RESSORT = 'cubic-bezier(.34,1.56,.64,1)';
  let v = null, etat = 'repos', depuis = 0, texte = '', passer = null, boucles = [], dort = false, tour = 0;
  let base = null, fait = null, parLaVoix = false, pris = 0, morceaux = [], rang = 0, morceau = 0;
  const micro = () => T.ici === 'pi' && T.S.voix.ok, ecrit = T.ici !== 'pi';
  const jouer = id => v.joue(id);
  const dans = (ms, fn) => { const moi = depuis; T.apres(ms, () => { if (moi === depuis) fn(); }); };      // un minuteur d'un état dépassé ne fait rien
  function passe(nom, suite) { etat = nom; depuis++; passer = suite; T.section.dataset.etat = nom; $('.suite').dataset.t = performance.now(); }

  /* ---------- les mots en énorme : une, deux ou trois lignes équilibrées, aussi grands que la place le permet ---------- */
  const regle = document.createElement('canvas').getContext('2d');
  /* « ? », « ! » et « h. » restent avec le mot d'avant, « à » avec le mot d'après */
  const enMots = s => s.split(' ').reduce((l, m) => (l.length && (/^([?!…]|h\.)$/.test(m) || /(^| )à$/.test(l[l.length - 1])) ? l[l.length - 1] += ' ' + m : l.push(m), l), []);
  function couper(mots, boiteL, boiteH, max) {
    regle.font = '900 100px ' + getComputedStyle(T.section).fontFamily;
    const large = l => regle.measureText(l.join(' ')).width;
    let mieux = null;
    const essayer = lignes => { const s = Math.min(max, boiteL * .97 / Math.max(...lignes.map(large)) * 100, boiteH / (lignes.length * 1.08)); if (!mieux || s > mieux.s * (lignes.length > mieux.lignes.length ? 1.16 : 1.005)) mieux = { s, lignes }; };      /* une ligne de plus seulement si on y gagne vraiment */
    const n = mots.length;
    essayer([mots]);
    for (let i = 1; i < n; i++) essayer([mots.slice(0, i), mots.slice(i)]);
    for (let i = 1; i < n; i++) for (let j = i + 1; j < n; j++) essayer([mots.slice(0, i), mots.slice(i, j), mots.slice(j)]);
    return mieux;
  }
  /** Écrit la phrase ; rend les éléments des mots, cachés tant qu'on ne les a pas montrés. */
  function ecrire(phrase) {
    texte = phrase; const z = $('.mots'); z.innerHTML = ''; z.classList.toggle('long', phrase.length > 44); z.style.fontSize = '';
    if (!phrase) return [];
    if (phrase.length > 44) {
      const e = document.createElement('p'); e.textContent = phrase; z.append(e);
      let s = T.fmt() === 'pi' ? 44 : 36; z.style.fontSize = s + 'px';
      while (s > 20 && (e.offsetHeight > z.clientHeight || e.scrollWidth > z.clientWidth)) z.style.fontSize = --s + 'px';
      return [e];
    }
    const { s, lignes } = couper(enMots(phrase), z.clientWidth, z.clientHeight, T.fmt() === 'pi' ? 170 : T.fmt() === 'couche' ? 150 : 132);
    z.style.fontSize = Math.floor(s) + 'px';
    return lignes.flatMap(l => { const d = document.createElement('div'); z.append(d); return l.map((m, i) => { const e = document.createElement('span'); e.textContent = m; if (i) d.append(' '); d.append(e); return e; }); });
  }
  const surgir = (e, i = 0) => { e.classList.add('la'); T.anime(e, [{ opacity: 0, transform: 'translateY(46px) scale(.3) rotate(-7deg)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: i * 70, easing: RESSORT, fill: 'backwards' }); };
  const montrer = phrase => ecrire(phrase).forEach(surgir);

  /* une longue réponse (Claude) se lit par morceaux : des phrases entières tant qu'elles tiennent */
  function decouper(s, max = 96) {
    const l = []; let m = '';
    for (const mot of s.replace(/[*_`#>]+/g, '').replace(/\s+/g, ' ').trim().replace(/« /g, '«\u00a0').replace(/ ([»?!:;])/g, '\u00a0$1').split(' ')) {
      if (m && (m.length + mot.length >= max || (m.length > max * .55 && /[.!?…]$/.test(m)))) { l.push(m); m = ''; }
      m = m ? m + ' ' + mot : mot.slice(0, max);
    }
    return m ? [...l, m] : l;
  }
  /** Les phrases du serveur sont parfois en majuscules. */
  const lisible = t => { t = String(t || '').trim(); return /[a-zà-ÿ]/.test(t) ? t : t.charAt(0) + t.slice(1).toLowerCase(); };

  /* ---------- les cinq barres de la voix ---------- */
  function voix(oui) {
    boucles.forEach(a => a.cancel()); boucles = [];
    if (!oui) return;
    $$('.voix i').forEach((b, i) => { const a = T.anime(b, [{ transform: 'scaleY(.32)' }, { transform: `scaleY(${[.75, 1, .6, .95, .7][i]})`, offset: .3 }, { transform: 'scaleY(.45)', offset: .55 }, { transform: `scaleY(${[1, .65, .95, .55, .85][i]})`, offset: .8 }, { transform: 'scaleY(.32)' }], { duration: [820, 640, 900, 700, 760][i], iterations: Infinity, delay: -i * 130 }); if (a) boucles.push(a); });
  }

  /* ---------- un échange ---------- */
  const visibles = () => PHRASES.filter(p => (p.fait !== 'blague' || blagues.length) && (p.fait !== 'meteo' || C.meteo));
  function garnir() {
    const l = visibles();
    $$('.idee').forEach((b, i) => { const p = l[(tour + i) % l.length]; b.dataset.q = PHRASES.indexOf(p); b.textContent = p.dit; b.classList.remove('entre'); void b.offsetWidth; b.classList.add('entre'); });
  }
  function repos(reveil) {
    const dormait = dort; dort = false; morceaux = []; base = null;
    passe('repos', null); voix(false); ecrire(''); $('.plus').textContent = '';
    v.humeur(null);
    if (reveil) { if (dormait) jouer('k-oh'); else v.repos(); }
    $('.micro').hidden = !micro(); $('.champ').hidden = !ecrit;
    garnir();
    const m = $('.micro'); m.classList.remove('entre'); void m.offsetWidth; m.classList.add('entre');
  }
  /* ce que Pixel savait avant la demande : tout ce qui change ensuite est sa réponse */
  const repere = () => { const S = T.S; return { toast: S.toast?.id || 0, rire: S.habitudes?.rire?.id || 0, n: S.chat.messages.length, chat: false, occupe: S.chat.phase !== 'idle', voix: S.voix.last?.id || 0 }; };
  const deviner = s => { const t = s.toLowerCase(); return /poisson/.test(t) ? 'poisson' : /dodo|sieste/.test(t) ? 'dodo' : /bisou/.test(t) ? 'amour' : /grimace/.test(t) ? 'grimace' : /blague/.test(t) ? 'blague' : null; };
  const pasLa = () => T.annoncer('Pixel ne répond pas.');
  function demander(p) {
    if (etat !== 'repos') return;
    const avant = repere();
    if (p.cmd && !T.agir('cmd', { text: p.cmd })) return pasLa();
    base = avant; fait = p.fait; parLaVoix = false; tour = (tour + 1) % visibles().length;      // celle qui vient de servir laisse sa place
    passe('ecoute', () => reflechir()); v.humeur(null); jouer('parler-ecoute'); voix(true);
    const mots = ecrire(p.dit), pas = 180, debut = 120;
    if (T.calme || mots.length === 1) { mots.forEach(surgir); dans(900, reflechir); return; }
    mots.forEach((m, i) => dans(debut + i * pas, () => surgir(m)));
    dans(debut + mots.length * pas + 300, reflechir);
  }
  /* le micro du Pi */
  function ecouter() {
    if (etat !== 'repos') return;
    if (!micro()) { if (T.ici === 'pi') T.annoncer(T.S.voix.why || 'Pas de micro.'); else jouer('rire'); return; }
    const avant = repere();
    if (!T.agir('voix.start')) return pasLa();
    ecouteVoix(avant);
  }
  function ecouteVoix(avant) {
    base = avant; fait = null; parLaVoix = true;
    passe('ecoute', () => T.agir('voix.stop') || repos(true)); v.humeur(null); jouer('parler-ecoute'); ecrire(''); niveau(0);
    dans(3000, () => { if (!T.S.voix.on && (T.S.voix.last?.id || 0) === base.voix) repos(true); });      // il n'a pas pu ouvrir le micro : sa phrase est en haut
  }
  /* la voix, la vraie : les barres suivent le niveau du micro */
  function niveau(n) { $$('.voix i').forEach((b, i) => { b.style.transform = `scaleY(${(.2 + Math.min(1, n) * [.6, .8, .5, .75, .55][i]).toFixed(2)})`; }); }
  function reflechir() {
    passe('pense', () => { if (performance.now() - pense > 4000) repos(true); }); const pense = performance.now();
    voix(false); jouer('parler-pense');
    $$('.mots span, .mots p').forEach(e => { e.classList.add('la'); e.getAnimations().forEach(a => a.finish()); });
    dans(900, () => voir(false));
    dans(3000, () => voir(true));
    dans(90000, () => voir(true, true));
  }
  /* la réponse est-elle là ? assez : on a assez attendu une phrase ; trop : on n'attend plus Claude */
  function voir(assez, trop) {
    if (etat !== 'pense') return;
    const S = T.S, r = S.habitudes?.rire, t = S.toast;
    if (base.chat) {
      const m = S.chat.messages[S.chat.messages.length - 1];
      if (m?.role === 'assistant' && (S.chat.phase === 'idle' || trop)) return dit(m.text || '…');
      if (t && t.id !== base.toast) return dit(lisible(t.msg));
      return;
    }
    if (r && r.id !== base.rire) return rigoler(r);
    if (t && t.id !== base.toast) return dit(lisible(t.msg));
    /* rien à lire : son corps répond (une blague, elle, peut mettre un peu plus de temps) */
    if (assez || (fait && fait !== 'blague')) repondre();
  }
  function entendre() {
    const S = T.S, V = S.voix, t = S.toast;
    if (etat === 'repos') { if (T.ouvert && V.on && T.ici === 'pi') ecouteVoix(repere()); return; }
    if (!base) return;
    if (t && t.id !== base.toast) pris = t.id;
    if (S.chat.phase === 'idle') base.occupe = false;
    if ((S.chat.phase !== 'idle' && !base.occupe) || S.chat.messages.length !== base.n) base.chat = true;      // une vieille réponse qui s'écrit encore n'est pas la sienne
    if (etat === 'ecoute' && parLaVoix) {
      if (V.on) { const p = V.partial.length > 42 ? '…' + V.partial.slice(-40).replace(/^\S*\s/, '') : V.partial; niveau(V.level); if (p !== texte) ecrire(p).forEach(e => e.classList.add('la')); return; }
      if (!V.last || V.last.id === base.voix) return;
      if (V.last.text) { fait = deviner(V.last.text); montrer(V.last.text.length > 42 ? '…' + V.last.text.slice(-40) : V.last.text); }
      reflechir();
    }
    if (etat === 'pense') voir(false);
  }
  const fin = ms => dans(ms, () => repos(true));
  const repondu = () => { passe('reponse', () => repos(true)); voix(false); ecrire(''); };
  /* une phrase à lire : courte en énorme, longue par morceaux, au toucher */
  function dit(s) {
    repondu(); morceaux = decouper(s); rang = 0; jouer('k-oui'); lire();
  }
  function lire() {
    const m = morceaux[rang] || '…', dernier = rang >= morceaux.length - 1;
    montrer(m); $('.plus').textContent = dernier ? '' : `${rang + 1} sur ${morceaux.length} ▸`;
    passe('reponse', () => { if (rang < morceaux.length - 1) { rang++; lire(); } else repos(true); });
    if (dernier) fin(Math.min(30000, 3500 + m.length * 70));
  }
  function chute(q, r) {
    repondu(); jouer('parler-blague'); dans(120, () => montrer(q));
    const tombe = () => { passe('chute', () => repos(true)); montrer(r); fin(Math.max(4, jouer('fourire')) * 1000); };
    passer = tombe; dans(4100, tombe);
  }
  function rigoler(r) {
    if (r.kind === 'blague') { const b = blagues[r.n % blagues.length]; return b ? chute(b[0], b[1]) : dit('Ha ha !'); }
    repondu(); jouer('fourire'); dans(200, () => montrer(r.kind === 'bruit' ? 'Pouet !' : 'Bleuh !')); fin(3500);
  }
  /* la réponse sans phrase du serveur : chacune a son moment */
  function repondre() {
    if (fait === 'meteo') {
      if (!C.meteo) return dit('Je ne sais pas encore.');
      const { temp, ciel, heures } = C.meteo, s = `${temp}° ${heures[0].conseil}`;
      if (ciel !== 'pluie' && ciel !== 'orage') return dit(s);
      repondu(); const d = jouer('parler-pluie'); dans(900, () => montrer(s)); fin(d * 1000 + 800);
      return;
    }
    if (fait === 'dodo') { repondu(); dort = true; v.humeur('parler-dort'); const d = jouer('parler-nuit'); montrer('Bonne nuit…'); fin((d + 4.5) * 1000); return; }
    if (fait === 'poisson') { repondu(); const d = jouer('parler-poisson'); dans(250, () => montrer('Blub blub !')); fin(d * 1000 + 200); return; }
    if (fait === 'amour') { repondu(); const d = jouer('amour'); dans(900, () => montrer('Moi aussi !')); fin(d * 1000); return; }
    dit('D’accord !');
  }

  T.ecoute(['voix', 'toast', 'chat', 'habitudes'], () => entendre());

  return {
    html: `<button class="grandface" aria-label="Pixel"></button>
      <div class="idees">${[0, 1, 2].map(i => `<button class="touche idee" style="--i:${i}"></button>`).join('')}</div>
      <button class="micro" aria-label="Parler à Pixel"></button>
      <div class="voix" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
      <form class="champ" hidden><input class="touche" type="text" maxlength="200" placeholder="Écris ici…" aria-label="Écris à Pixel" autocomplete="off" enterkeyhint="send"><button class="touche envoi" aria-label="Envoyer">${FLECHE}</button></form>
      <div class="mots" aria-live="polite"></div>
      <div class="plus" aria-hidden="true"></div>
      <button class="suite" aria-label="Passer"></button>`,
    css: `
#parler .grandface{top:42px}
html[data-format=couche] #parler .grandface{top:10px}
html[data-format=debout] #parler .grandface{top:8px}
#parler .micro{position:absolute;left:496px;top:36px;width:168px;height:168px;border-radius:50%;background:var(--encre);display:flex;align-items:center;justify-content:center;transition:transform .2s,opacity .2s,visibility .2s}
#parler .micro:active{transform:scale(.9)}
#parler .idee{position:absolute;left:384px;width:392px;height:66px;top:calc(232px + var(--i)*78px);font-weight:700;font-size:28px;white-space:nowrap}
#parler .voix{position:absolute;pointer-events:none;left:518px;top:212px;width:124px;height:56px;display:flex;justify-content:space-between;opacity:0;transition:opacity .15s}
#parler .voix i{width:16px;height:100%;border-radius:8px;background:var(--encre);transform:scaleY(.35)}
#parler .mots{position:absolute;left:384px;width:392px;top:24px;height:432px;display:flex;flex-direction:column;justify-content:center;align-items:center;font-weight:900;line-height:1.08;text-align:center;pointer-events:none}
#parler[data-etat=ecoute] .mots,#parler[data-etat=pense] .mots{top:272px;height:188px}
#parler .mots div{white-space:nowrap}
#parler .mots span{display:inline-block;opacity:0}
#parler .mots p{margin:0;width:100%;opacity:0;overflow-wrap:anywhere;line-height:1.2;font-weight:700}
#parler .mots span.la,#parler .mots p.la{opacity:1}
#parler .micro[hidden],#parler .champ[hidden]{display:none}
#parler .voix i{transition:transform .12s}
#parler .plus{position:absolute;pointer-events:none;left:384px;width:392px;bottom:6px;text-align:center;font-size:var(--p);font-weight:700}
#parler .champ{position:absolute;left:384px;top:100px;width:392px;height:64px;display:flex;gap:10px;margin:0}
#parler .champ input{flex:1;min-width:0;border:0;padding:0 20px;font:700 24px var(--police);color:var(--encre);user-select:text;-webkit-user-select:text;touch-action:manipulation}
#parler .champ input::placeholder{color:var(--encre);opacity:.55}
#parler .envoi{flex:none;width:64px;display:flex;align-items:center;justify-content:center;color:var(--encre)}
#parler .envoi svg{width:28px;height:28px;rotate:180deg}
#parler:not([data-etat=repos]) .champ{visibility:hidden}
#parler[data-etat=ecoute] .voix{opacity:1}
#parler:not([data-etat=repos]) .idees{visibility:hidden}
#parler[data-etat=pense] .micro,#parler[data-etat=reponse] .micro,#parler[data-etat=chute] .micro{opacity:0;visibility:hidden;transform:scale(.4)}
#parler .suite{position:absolute;inset:var(--partout);z-index:200;display:none}
#parler:not([data-etat=repos]) .suite{display:block}
#parler .suite:focus-visible{outline-offset:-6px}
html[data-format=couche] #parler .champ{left:420px;top:62px;width:450px}
html[data-format=couche] #parler .plus{left:420px;width:450px}
html[data-format=debout] #parler .champ{left:20px;top:486px;width:371px}
html[data-format=debout] #parler .plus{left:20px;width:371px;bottom:74px}
html[data-format=couche] #parler .micro{left:579px;top:18px;width:136px;height:136px}
html[data-format=couche] #parler .idee{left:420px;width:450px;height:60px;top:calc(182px + var(--i)*72px);font-size:25px}
html[data-format=couche] #parler .voix{left:585px;top:160px;height:46px}
html[data-format=couche] #parler .mots{left:420px;width:450px;top:16px;height:379px}
html[data-format=couche][data-format] #parler[data-etat=ecoute] .mots,html[data-format=couche] #parler[data-etat=pense] .mots{top:208px;height:192px}
html[data-format=debout] #parler .micro{left:138px;top:438px;width:136px;height:136px}
html[data-format=debout] #parler .idee{left:20px;width:371px;height:62px;top:calc(590px + var(--i)*73px);font-size:24px}
html[data-format=debout] #parler .voix{left:144px;top:582px;height:48px}
html[data-format=debout] #parler .mots{left:20px;width:371px;top:448px;height:342px}
html[data-format=debout] #parler[data-etat=ecoute] .mots,html[data-format=debout] #parler[data-etat=pense] .mots{top:634px;height:162px}`,
    entrer() {
      if (!v) {
        v = T.pixel($('.grandface'), {});
        $('.micro').append(T.dessin(MICRO, 96, 'var(--c)'));
        $('.grandface').onclick = ecouter;
        $('.micro').onclick = ecouter;
        $$('.idee').forEach(b => b.onclick = () => demander(PHRASES[+b.dataset.q]));
        $('.champ').onsubmit = e => {
          e.preventDefault(); const i = $('.champ input'), s = i.value.trim(); if (!s || etat !== 'repos') return;
          const avant = repere(); if (!T.agir('cmd', { text: s })) return pasLa();
          i.value = ''; i.blur(); base = avant; fait = deviner(s); parLaVoix = false; montrer(s.length > 42 ? s.slice(0, 40) + '…' : s); reflechir();
        };
        /* le délai évite qu'un double toucher saute tout d'un coup */
        $('.suite').onclick = e => { if (performance.now() - e.currentTarget.dataset.t > 350) passer?.(); };
      }
      repos(); if (T.S.voix.on && T.ici === 'pi') ecouteVoix(repere()); else jouer('salut');
    },
    sortir() { if (etat === 'ecoute' && parLaVoix) T.agir('voix.stop'); depuis++; etat = 'repos'; base = null; dort = false; voix(false); v?.humeur(null); },
    format() {
      if (!texte) return; const dits = $$('.mots .la').length; ecrire(texte).forEach((e, i) => { if (i < dits || etat !== 'ecoute') e.classList.add('la'); });
    },
    /** Cette phrase du serveur, la grande bulle la montre déjà : pas la peine de l'annoncer en haut (aller.js). */
    prend: t => pris === t.id,
    info: () => 'Vas-y !',
  };
};
