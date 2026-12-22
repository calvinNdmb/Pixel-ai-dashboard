/* Parler : on touche une idée (ou le micro, qui prend la suivante : la maquette n'écoute pas vraiment), les mots arrivent un par un,
   il réfléchit, et il répond avec son corps. Une chose à la fois : repos → écoute → réflexion → réponse → repos.
   Pendant qu'il parle, toucher n'importe où passe à la suite. */
(window.Ecrans ||= {}).parler = T => {
  const { $, $$, C } = T;

  /* ---------- ses numéros ---------- */
  const mains = o => ({ mains: o });
  /* des bulles (poisson) : des cubes marqués « o » qui montent à côté de sa bouche */
  const bulles = (cote, n = 3) => ({ fx: P => { const F = window.P3.FACE; for (let i = 0; i < n; i++) P.cubes.spawn(null, null, { life: 1.3, late: i * .16, sign: 'o', colour: 'eau', path: age => { const p = P.onBody(F.axis, F.mouthY, 9); return [p.x + cote * (6.5 + age * 4) + Math.sin(age * 8 + i) * .8, p.y + age * (9 + i * 2), p.z + 3, 2.2 + i * .6 + age, [0, 0, 0]]; } }); } });
  /* de grosses gouttes, de chaque côté de lui : elles se voient mieux que la pluie fine du nuage */
  const averse = { fx: P => { for (let i = 0; i < 26; i++) { const c = i % 2 ? 1 : -1, x = P.group.position.x + c * (11.5 + (i * 3.7) % (c > 0 ? 3.5 : 6)) + .8, t = .9 + (i % 3) * .05; P.cubes.spawn(null, null, { life: t, late: i * .12, sign: '', colour: 'eau', path: age => [x, 17 - age * 14 - age * age * 24, 3, 1.5, [0, 0, 0]] }); } } };
  /* des petits coups de tête : « oui, oui, je t'entends » */
  const hoche = t => [[t, '~vif', { nod: .28, squash: -.05 }], [t + .18, { nod: -.02, squash: .04 }]];
  const oreille = { d: { at: [14.6, 5, 2], vers: 'haut', palm: [-.5, 0, 1], doigts: 'ouverte', size: 1.75 }, g: { at: [13.2, -8.5, 2], vers: 'bas', palm: 'dedans', doigts: 'ouverte', size: 1 } };
  /* les doigts qui comptent */
  const compte = (t, main, doigts, plus = 0) => [[t, '~clac', { [main]: { doigts, size: 1.7 }, nod: .14 + plus, squash: -.05 }], [t + .1, '~vif', { nod: 0, squash: .03 }]];

  T.animations({
    /* la main à l'oreille, penché vers les mots ; dure plus que la plus longue question */
    'parler-ecoute': { nom: 'Écoute', temps: [
      [0, '~vif', { squash: -.1, lean: -.08 }, 'yeux:normaux', 'bouche:sourire'],
      [.14, '~sec', { lean: .2, tip: .14, bow: .1, yaw: -.12, lookX: 1, squash: .06, jolt: [0, 30] }, 'yeux:grands', 'bouche:sourire', oreille],
      [.45, '~vif', { squash: 0 }],
      ...hoche(.9), [1.3, 'bouche:ronde'], ...hoche(1.9), [2.3, 'bouche:sourire'], ...hoche(2.9), ...hoche(4.1), ...hoche(5.3), ...hoche(6.5), [8, null]] },
    /* le doigt sur la bouche, les yeux au plafond */
    'parler-pense': { nom: 'Réfléchit', temps: [
      [0, '~vif', { lean: -.14, tip: -.2, lookX: -1, lookY: -1.3, nod: -.12 }, 'yeux:grands', { yeux: { dy: .9 } }, 'bouche:coin',
        { d: { at: [7.6, -5.6, 6], vers: [-.6, 1, 0], palm: 'arriere', doigts: 'index', size: 1.75 }, g: { at: [13.4, -8, 2], vers: [-1, -.2, 0], palm: 'arriere', doigts: 'poing', size: 1.1 } }],
      [.45, '~sec', { d: { up: -3.8 } }], [.6, { d: { up: -5.6 } }], [.85, { d: { up: -3.8 } }], [1, { d: { up: -5.6 } }, { lookX: 1, tip: .1, lean: .06 }], [3, null]] },
    /* joues gonflées, mains en nageoires, il nage d'un côté puis de l'autre */
    'parler-poisson': { nom: 'Poisson', temps: [
      [0, '~vif', { squash: -.18, cheeks: .3 }, 'yeux:serres', 'bouche:serree'],
      [.2, '~sec', { squash: .04, cheeks: 1, round: .22 }, 'yeux:enormes', 'bouche:bisou', mains({ at: [12.8, -5, 1], vers: 'dehors', palm: 'avant', doigts: 'ecartee', size: 1.42, turn: [0, .55, 2.6] }), 'fx:eclats:6'],
      [.6, '~mou', { x: -1, lean: -.14, yaw: -.1, lookX: -.8 }, bulles(-1)], [.9, 'bouche:ronde'], [1.1, 'bouche:bisou'],
      [1.4, { x: 2, lean: .14, yaw: .5, lookX: .8 }, bulles(1)], [1.75, 'bouche:ronde'], [1.95, 'bouche:bisou'],
      [2.35, { x: -1, lean: -.14, yaw: -.1, lookX: -.8 }, bulles(-1)], [2.7, 'bouche:ronde'], [2.9, 'bouche:bisou'],
      [3.3, { x: 0, lean: 0, yaw: .3, lookX: 0 }, bulles(1, 4)], [3.6, 'bouche:ronde'], [3.8, 'bouche:bisou'],
      [4.4, '~sec', { cheeks: 0, round: 0, squash: -.12 }, 'visage:joie', 'mains:repos'], [4.6, '~elastique', { squash: 0 }], [5.2, null]] },
    /* il raconte (l'index levé, l'air malin), se tait et guette, se retient de rire ; la chute est jouée par « fourire » */
    'parler-blague': { nom: 'Blague', temps: [
      [0, '~vif', { bow: .16, lean: -.1, lookX: .5 }, 'yeux:malins', 'bouche:grin', { d: { at: [14.6, 4, 3], vers: 'haut', palm: 'avant', doigts: 'index', size: 1.6 }, g: { at: [13.4, -7, 3], vers: 'dehors', palm: 'haut', doigts: 'ouverte', size: 1.2 } }],
      [.3, 'bouche:ronde', { d: { up: 7 } }], [.5, 'bouche:grin', { d: { up: 4 } }], [.7, 'bouche:ronde', { nod: .15 }], [.9, 'bouche:rire', { nod: 0, lean: .08 }], [1.1, 'bouche:ronde', { d: { up: 7 } }], [1.3, 'bouche:grin', { d: { up: 4 } }],
      [1.5, 'bouche:ronde', { lean: -.04, nod: .15 }], [1.7, 'bouche:rire', { nod: 0 }], [1.9, 'bouche:ronde'],
      /* le silence : il se penche et attend */
      [2.15, '~sec', { bow: .34, lean: 0, lookX: 0, squash: -.04 }, 'yeux:grands', { yeux: { dy: .8 } }, 'bouche:coin', mains({ at: [13.6, -3.5, 3], vers: [1, .5, 0], palm: [0, .5, 1], doigts: 'ouverte', size: 1.4 })],
      [3, 'oeild:fermes'], [3.2, 'oeild:grands'],
      /* il n'y tient plus */
      [3.5, '~vif', { cheeks: .8, squash: -.1, x: [0, .25, 11] }, 'yeux:serres', 'bouche:serree'], [6, null]] },
    /* un nuage, la pluie ; il se ratatine sous ses deux mains et regarde en l'air */
    'parler-pluie': { nom: 'Pluie', temps: [
      [0, '~vif', { x: 4.6, lookY: -1.4, nod: -.25 }, 'yeux:grands', 'bouche:ronde'],
      [.3, 'fx:pluie:3.6', averse],
      [.5, '~sec', { y: -5.2, squash: -.14, lookY: 0, nod: .12, jolt: [0, 20] }, 'yeux:serres', 'bouche:tremble', mains({ at: [8.2, 16.4, 4], vers: [-1, .35, 0], palm: 'bas', doigts: 'ouverte', size: 1.7 })],
      [1.2, '~vif', { x: [4.6, .25, 12] }, 'bouche:bouh'],
      [1.7, { x: 4.6, lookY: -1.5, lookX: .8, tip: .1 }, 'yeux:grands', 'bouche:coin'],
      [2.6, { lookX: -.8, tip: -.1 }],
      [3.2, { lookX: 0, tip: 0, x: [4.6, .25, 12] }, 'yeux:serres', 'bouche:tremble'],
      [4.1, '~sec', { x: 0, y: 1.5, squash: .14, lookY: 0, nod: 0 }, 'visage:joie', mains({ at: [15, 6, 2], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.3 })],
      [4.35, '~elastique', { y: 0, squash: 0 }], [4.9, null]] },
    /* il compte sur ses doigts, une main puis l'autre, et tout à coup il a trouvé */
    'parler-calcul': { nom: 'Calcul', temps: [
      [0, '~vif', { lookX: -1, lookY: .4, tip: -.12, bow: .08 }, 'yeux:grands', 'bouche:coin', { g: { at: [14.8, 2.5, 4], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.7 }, d: { at: [14.8, -8, 3], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.4 } }],
      ...compte(.3, 'g', 'index'), ...compte(.55, 'g', 'deux'), ...compte(.8, 'g', 'trois'), ...compte(1.05, 'g', 'ecartee', .1),
      [1.25, '~vif', { lookX: 1, tip: .12, d: { at: [14.8, 2.5, 4] } }, 'bouche:ronde'],
      ...compte(1.45, 'd', 'index'), ...compte(1.68, 'd', 'deux'), ...compte(1.91, 'd', 'ecartee', .1),
      [2.15, '~sec', { lookX: 0, lookY: -1.3, tip: 0, nod: -.15, squash: -.18 }, 'yeux:serres', 'bouche:dents', mains({ doigts: 'poing', size: 1.5 }), 'fx:sueur:.5'],
      [2.6, '~sec', { y: 4, squash: .22, nod: -.1, lookY: 0, jolt: [0, 50] }, 'yeux:etoiles', 'bouche:rire', mains({ at: [14.5, 11, 3], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.6 }), 'fx:signe:!:1.3', 'fx:confettis:24'],
      [2.95, '~elastique', { y: 0, squash: 0 }],
      [3.3, '~vif', 'visage:fier', mains({ at: [14.8, 1, 4], vers: 'dehors', palm: 'avant', doigts: 'pouce', size: 1.6 })], [4.4, null]] },
    /* un grand bâillement, puis la joue sur la main : l'humeur « parler-dort » garde la pose */
    'parler-nuit': { nom: 'Bonne nuit', temps: [
      [0, '~mou', { squash: -.06, nod: .1 }, 'yeux:fermes', 'bouche:serree'],
      [.3, { squash: .14, nod: -.3, bow: -.12, jaw: .2 }, 'bouche:baille', mains({ at: [13, 8, 1], vers: [.7, 1, 0], palm: 'avant', doigts: 'ecartee', size: 1.2 })],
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
  let v = null, etat = 'repos', depuis = 0, idee = null, texte = '', passer = null, file = null, boucles = [];
  const jouer = id => v.joue(id);
  const dans = (ms, fn) => { const moi = depuis; T.apres(ms, () => { if (moi === depuis) fn(); }); };      // un minuteur d'un état dépassé ne fait rien
  function passe(nom, suite) { etat = nom; depuis++; passer = suite; T.section.dataset.etat = nom; $('.suite').dataset.t = performance.now(); }

  /* ---------- les mots en énorme : une, deux ou trois lignes équilibrées, aussi grands que la place le permet ---------- */
  const regle = document.createElement('canvas').getContext('2d');
  /* « ? », « ! » et « h. » restent avec le mot d'avant, « à » avec le mot d'après */
  const enMots = s => s.split(' ').reduce((l, m) => (l.length && (/^([?!…]|h\.)$/.test(m) || /(^| )à$/.test(l[l.length - 1])) ? l[l.length - 1] += ' ' + m : l.push(m), l), []);
  function couper(mots, boiteL, boiteH, max) {
    regle.font = '900 100px Rubik, system-ui, sans-serif';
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
    texte = phrase; const z = $('.mots'); z.innerHTML = '';
    if (!phrase) return [];
    const { s, lignes } = couper(enMots(phrase), z.clientWidth, z.clientHeight, T.fmt() === 'pi' ? 170 : T.fmt() === 'couche' ? 150 : 132);
    z.style.fontSize = Math.floor(s) + 'px';
    return lignes.flatMap(l => { const d = document.createElement('div'); z.append(d); return l.map((m, i) => { const e = document.createElement('span'); e.textContent = m; if (i) d.append(' '); d.append(e); return e; }); });
  }
  const surgir = (e, i = 0) => { e.classList.add('la'); T.anime(e, [{ opacity: 0, transform: 'translateY(46px) scale(.3) rotate(-7deg)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: i * 70, easing: RESSORT, fill: 'backwards' }); };
  const montrer = phrase => ecrire(phrase).forEach(surgir);

  /* ---------- les cinq barres de la voix ---------- */
  function voix(oui) {
    boucles.forEach(a => a.cancel()); boucles = [];
    if (!oui) return;
    $$('.voix i').forEach((b, i) => { const a = T.anime(b, [{ transform: 'scaleY(.32)' }, { transform: `scaleY(${[.75, 1, .6, .95, .7][i]})`, offset: .3 }, { transform: 'scaleY(.45)', offset: .55 }, { transform: `scaleY(${[1, .65, .95, .55, .85][i]})`, offset: .8 }, { transform: 'scaleY(.32)' }], { duration: [820, 640, 900, 700, 760][i], iterations: Infinity, delay: -i * 130 }); if (a) boucles.push(a); });
  }

  /* ---------- un échange ---------- */
  function repos(reveil) {
    const dormait = etat !== 'repos' && idee?.fait === 'dodo';
    passe('repos', null); voix(false); ecrire('');
    v.humeur(null);
    if (reveil) { if (dormait) jouer('k-oh'); else v.repos(); }
    $$('.idee').forEach((b, i) => {
      const q = C.parler.indexOf(file[i]); b.dataset.q = q; b.textContent = file[i].dit;
      b.classList.remove('entre'); void b.offsetWidth; b.classList.add('entre');
    });
    const m = $('.micro'); m.classList.remove('entre'); void m.offsetWidth; m.classList.add('entre');
  }
  function ecouter(q) {
    if (etat !== 'repos') return;
    idee = C.parler[q]; file = [...file.filter(x => x !== idee), idee];      // celle qui vient de servir repart au bout de la file
    passe('ecoute', () => reflechir()); v.humeur(null); jouer('parler-ecoute'); voix(true);
    const mots = ecrire(idee.dit), pas = 330, debut = 260;
    if (T.calme) { mots.forEach(surgir); dans(900, reflechir); return; }
    mots.forEach((m, i) => dans(debut + i * pas, () => surgir(m)));
    dans(debut + mots.length * pas + 450, reflechir);
  }
  function reflechir() {
    passe('pense', () => repondre()); voix(false); jouer('parler-pense');
    $$('.mots span').forEach(e => { e.classList.add('la'); e.getAnimations().forEach(a => a.finish()); });
    dans(1300, repondre);
  }
  /* la réponse remplace la question ; chacune a son moment */
  function repondre() {
    const r = idee.repond, f = idee.fait;
    const finir = (s) => dans(s * 1000, () => repos());
    passe('reponse', () => repos(true)); ecrire('');
    if (f === 'blague') {
      jouer('parler-blague'); dans(120, () => montrer(r[0]));
      const chute = () => { passe('chute', () => repos(true)); montrer(r[1]); finir(Math.max(3.5, jouer('fourire'))); };
      passer = chute; dans(4100, chute);
    } else if (f === 'calcul') {
      const d = jouer('parler-calcul'); dans(2600, () => montrer(r[0])); finir(d + .5);
      passer = () => { passe('chute', () => repos(true)); montrer(r[0]); finir(jouer('k-oui') + .8); };
    } else if (f === 'dodo') {
      v.humeur('parler-dort'); const d = jouer('parler-nuit'); montrer(r[0]);
      dans((d + 4.5) * 1000, () => repos(true));
    } else if (f === 'amour') {
      const d = jouer('amour'); dans(1350, () => montrer(r[0])); finir(d);
      passer = () => { if (!$('.mots span')) { passe('chute', () => repos(true)); montrer(r[0]); finir(jouer('amoureux') + .5); } else repos(true); };
    } else {
      const d = jouer('parler-' + f); dans(f === 'pluie' ? 900 : 250, () => montrer(r[0])); finir(d + .2);
      passer = () => { if (!$('.mots span')) { montrer(r[0]); passer = () => repos(true); } else repos(true); };
    }
  }

  return {
    html: `<button class="grandface" aria-label="Pixel"></button>
      <div class="idees">${[0, 1, 2].map(i => `<button class="touche idee" style="--i:${i}"></button>`).join('')}</div>
      <button class="micro" aria-label="Parler à Pixel"></button>
      <div class="voix" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
      <div class="mots" aria-live="polite"></div>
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
#parler .mots span.la{opacity:1}
#parler[data-etat=ecoute] .voix{opacity:1}
#parler:not([data-etat=repos]) .idees{visibility:hidden}
#parler[data-etat=pense] .micro,#parler[data-etat=reponse] .micro,#parler[data-etat=chute] .micro{opacity:0;visibility:hidden;transform:scale(.4)}
#parler .suite{position:absolute;inset:0;z-index:200;display:none}
#parler:not([data-etat=repos]) .suite{display:block}
#parler .suite:focus-visible{outline-offset:-6px}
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
        v = T.pixel($('.grandface'), { ombre: '#175a86' }); file = [...C.parler];
        $('.micro').append(T.dessin(MICRO, 96, '#6CC6FF'));
        $('.grandface').onclick = () => jouer('rire');
        $('.micro').onclick = () => ecouter(C.parler.indexOf(file[0]));
        $$('.idee').forEach(b => b.onclick = () => ecouter(+b.dataset.q));
        /* le délai évite qu'un double toucher saute tout d'un coup */
        $('.suite').onclick = e => { if (performance.now() - e.currentTarget.dataset.t > 350) passer?.(); };
      }
      idee = null; repos(); jouer('salut');
    },
    sortir() { depuis++; voix(false); v?.humeur(null); },
    format() {
      if (!texte) return; const dits = $$('.mots span.la').length; ecrire(texte).forEach((e, i) => { if (i < dits || etat !== 'ecoute') e.classList.add('la'); });
    },
    info: () => 'Vas-y !',
  };
};
