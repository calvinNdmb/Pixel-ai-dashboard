/* Minuteur : le temps est un niveau, et Pixel flotte dessus. On le tire vers le haut ou le bas (ou − et +), puis « C’est parti » :
   le niveau descend avec les secondes. À la fin il se pose par terre et sonne. Le vrai minuteur est chez Pixel (T.S.timer, pixel/timer.py) :
   il continue ailleurs, se lance aussi du Stream Deck, du téléphone ou à la voix, et c'est Pixel qui donne les pièces. */
(window.Ecrans ||= {}).minuteur = T => {
  const { $ } = T, DEPART = 25, MAX = 60, PLEIN = 10800;      // MAX : ce que le doigt règle ; PLEIN : le plus long chez Pixel (secondes)
  /* les réglages permis : à la minute jusqu'à 10, puis de 5 en 5. Ils sont à égale distance sur la hauteur : le doigt reste précis en bas */
  const CRANS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60];
  const rang = m => m <= 10 ? m - 1 : 9 + (m - 10) / 5;                      // 1 → 0, 60 → 19
  const minutesAu = k => { const i = Math.floor(k); return i >= CRANS.length - 1 ? MAX : CRANS[i] + (k - i) * (CRANS[i + 1] - CRANS[i]); };
  /* par format : où est le niveau à 60 min (haut) et à 1 min (bas), où est le sol */
  const GEO = { pi: { haut: 232, bas: 390, sol: 464 }, couche: { haut: 200, bas: 323, sol: 402 }, debout: { haut: 485, bas: 630, sol: 712 } };
  const FLOTTE = .73, PIEDS = .92;                                            // dans sa boîte : la ligne d'eau, puis le sol

  /* ce qu'on sait du sien : sa dernière parole, ou ce qu'on vient de lui demander, en attendant qu'il confirme */
  let tm = { ...T.S.timer }, etat = 'regle', minutes = DEPART, veille = 0;
  /* ce qui ne vaut que pour la visite */
  let v = null, geste = null, libre = 0, garde = 0, sonnerie = 0;
  const opt = { ombre: T.ombre, force: .001 };       // (0 voudrait dire « comme d'habitude » : .001, pas d'ombre sur l'eau)

  T.animations({ 'minuteur-sonne': { nom: 'Sonne', temps: [
    [0, '~sec', { squash: -0.2 }, 'visage:joie', { mains: { de: [-1, -1, 2] } }],
    [0.16, '~sec', { squash: 0.18, y: 3, jolt: [0, 45] }, { mains: { at: [13.4, 8, 3], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.45 } }],
    [0.36, '~vif', { y: 0, squash: 0, lean: [0, 0.16, 5.5], tip: [0, 0.14, 5.5] }, { g: { turn: [0, 0.4, 3] }, d: { turn: [0, 0.4, 3] } }, 'fx:notes:4'],
    [1.9, '~normal', { lean: 0, tip: 0 }], [2.3, null]] } });
  T.humeurs({ 'minuteur-calme': { nom: 'Concentré', vie: .55, eh: .68, ew: 1.12, bouche: 'small', joues: .8, tenue: [{ nod: .12, curl: -.2 }] } });
  T.animations({ 'minuteur-stop': { nom: 'Arrêt', temps: [[0, '~sec', { squash: -.16, jolt: [0, -25] }], [.14, '~elastique', { squash: 0 }], [.6, null]] } });

  const lire = t => t.running ? 'tourne' : t.left <= 0 ? 'fini' : t.left < t.total - .5 ? 'pause' : 'regle';
  /** Ce qu'il reste, en ms : calculé ici, depuis la fin écrite à l'heure du serveur. */
  const restant = () => etat === 'tourne' ? Math.max(0, tm.ends_at - Pont.maintenant()) : etat === 'fini' ? 0 : etat === 'regle' ? minutes * 60000 : tm.left * 1000;
  const mot = () => etat === 'tourne' ? Math.max(1, Math.ceil(restant() / 60000)) + ' min' : '';
  let dit = '';
  const infos = () => { if (mot() !== dit) T.infos(); };
  /** Ce que Pixel a donné pour ce minuteur-ci (et rien pour un autre). */
  function gain() {
    const g = T.S.boutique?.gain;
    $('.temps p').replaceChildren(...(g && g.raison === 'minuteur' && Math.abs(g.t - tm.ends_at) < 15000 ? [T.sous('+' + g.n, 26)] : []));
  }
  /* chaque quart de seconde tant qu'il tourne : les chiffres, le niveau, le mot de sa carte */
  function battre() {
    infos(); if (!T.ouvert || geste) return;
    if (ecrire()) { if (Date.now() > libre) placer('lent'); $('.cinq').classList.toggle('bout', tm.total >= PLEIN); }
  }
  function veiller() {
    if (etat === 'tourne') veille ||= setInterval(battre, 250);
    else { clearInterval(veille); veille = 0; }
  }
  /** Prend ce que dit t : l'état, les minutes réglées, le battement. */
  function prendreEtat(t) {
    const neuf = t.total !== tm.total || lire(t) !== 'regle' || etat !== 'regle';      // un réglage d'ici n'est pas défait pour rien
    tm = { ...t }; etat = lire(tm);
    if (etat === 'fini') minutes = DEPART; else if (neuf) minutes = T.clamp(Math.round(tm.total / 60), 1, MAX);
    veiller();
  }
  function suivre(S) {
    const avant = etat, fige = JSON.stringify(tm); if (JSON.stringify(S.timer) === fige) { if (etat === 'fini' && v) gain(); return; }
    prendreEtat(S.timer);
    const vientDeFinir = etat === 'fini' && avant === 'tourne';
    if (T.ouvert && v) {
      if (geste) { geste = null; T.section.classList.remove('tire'); }
      if (etat === 'fini') gain();
      montrer(vientDeFinir ? 'tombe' : 'saut');
      if (vientDeFinir) sonner(); else if (avant === 'fini' || (avant === 'regle' && etat === 'tourne')) v.joue('succes');
    } else {
      infos();
      if (vientDeFinir && !T.prevenir('Minuteur fini !')) T.annoncer('Minuteur fini !');
    }
  }
  /** Le geste répond tout de suite ; Pixel confirme ou corrige. S'il n'est pas là, rien ne change. */
  function demander(action, args, prevu) {
    if (!T.agir(action, args)) { T.annoncer('Pixel ne répond pas.'); montrer('saut'); return false; }
    prendreEtat({ ...tm, ...prevu }); montrer('saut'); return true;
  }

  /* ---------- où sont le niveau et lui ---------- */
  const hauteur = () => $('.pose').offsetHeight;
  const niveau = m => { const g = GEO[T.fmt()]; return g.bas - rang(Math.min(MAX, m)) / 19 * (g.bas - g.haut); };
  function places() {
    const g = GEO[T.fmt()], h = hauteur(), sol = g.sol - PIEDS * h, dessous = innerHeight - Cadre.y + 10;
    if (etat === 'fini') return [dessous, sol];
    const m = restant() / 60000;
    if (m >= 1) { const s = niveau(m); return [s, s - FLOTTE * h]; }
    /* la dernière minute : le niveau s'en va, il se pose */
    const k = 1 - m, a = g.bas - FLOTTE * h; return [g.bas + k * (dessous - g.bas), a + k * (sol - a)];
  }
  /* mouv : « aucun » (le doigt, l'arrivée), « saut » (un rebond), « lent » (chaque seconde), « tombe » (la fin) */
  function placer(mouv, p = places()) {
    T.section.dataset.mouv = T.calme ? 'aucun' : mouv;
    if (mouv === 'saut' || mouv === 'tombe') libre = Date.now() + 700;
    $('.pose').style.transform = `translateY(${p[1].toFixed(1)}px)`;
    T.$$('.niveau').forEach(n => n.style.transform = `translateY(${p[0].toFixed(1)}px)`);
  }

  /* ---------- ce qui est écrit ---------- */
  function ecrire() {
    const b = $('.temps b'), s = Math.ceil(restant() / 1000);
    const t = etat === 'fini' ? 'Fini !' : etat === 'regle' ? String(minutes) : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    if (b.textContent === t) return false; b.textContent = t; T.section.classList.toggle('long', t.length > 5 && etat !== 'fini'); return true;
  }
  function montrer(mouv) {
    T.section.dataset.etat = etat;
    ecrire();
    $('.principal').textContent = { regle: 'C’est parti', tourne: 'Pause', pause: 'Reprendre', fini: 'Merci !' }[etat];
    $('.moins').classList.toggle('bout', minutes <= 1); $('.plus').classList.toggle('bout', minutes >= MAX);
    $('.cinq').classList.toggle('bout', (etat === 'tourne' || etat === 'pause') && tm.total >= PLEIN);
    opt.force = etat === 'fini' ? .3 : .001;
    v.humeur(etat === 'tourne' ? 'minuteur-calme' : null);
    placer(mouv); infos();
  }
  function sonner() {
    const tour = ++sonnerie; v.joue('minuteur-sonne');
    const encore = n => T.apres(3600, () => { if (etat !== 'fini' || tour !== sonnerie) return; v.joue('minuteur-sonne'); if (n > 1) encore(n - 1); });
    if (!T.calme) encore(5);
  }
  const rebond = (el, k = [{ scale: 1 }, { scale: 1.07 }, { scale: 1 }]) => T.anime(el, k, { duration: 260, easing: 'ease-out' });
  const non = el => T.anime(el, [{ translate: '0 0' }, { translate: '-8px 0' }, { translate: '7px 0' }, { translate: '0 0' }], { duration: 260 });

  /* ---------- les touches ---------- */
  function regler(m) { minutes = m; montrer('saut'); rebond($('.temps b')); }
  function pas(sens, el) {
    if (etat !== 'regle') return;
    const i = CRANS.indexOf(minutes) + sens;
    if (i < 0 || i >= CRANS.length) return non(el);
    regler(CRANS[i]);
  }
  function principal() {
    if (Date.now() - garde < 350) return; garde = Date.now();                 // deux touchers trop vite : un seul compte
    const ici = Pont.maintenant();
    if (etat === 'regle') { const m = minutes; if (demander('timer.start', { minutes: m, mode: 'TRAVAIL' }, { mode: 'TRAVAIL', total: m * 60, left: m * 60, running: true, ends_at: ici + m * 60000 })) v.joue('succes'); }
    else if (etat === 'tourne') { if (demander('timer.toggle', {}, { running: false, left: restant() / 1000 })) v.joue('minuteur-stop'); }
    else if (etat === 'pause') { if (demander('timer.toggle', {}, { running: true, ends_at: ici + tm.left * 1000 })) v.joue('succes'); }
    else if (demander('timer.reset', {}, { mode: 'TRAVAIL', total: DEPART * 60, left: DEPART * 60, running: false, ends_at: 0 })) v.joue('salut');
  }
  function cinq() {
    if (etat !== 'tourne' && etat !== 'pause') return;
    if (tm.total >= PLEIN) return non($('.cinq'));                                // déjà au bout
    const total = Math.min(PLEIN, tm.total + 300);
    if (demander('timer.add', { minutes: 5 }, etat === 'tourne' ? { total, ends_at: tm.ends_at + 300000 } : { total, left: Math.min(total, tm.left + 300) })) { v.joue('surpris'); rebond($('.temps b')); }
  }

  /* ---------- le doigt sur lui ---------- */
  function prendre(e) {
    if (geste) return;
    const couche = e.currentTarget; try { couche.setPointerCapture(e.pointerId); } catch { /* not everywhere */ }
    const m = new DOMMatrix(getComputedStyle($('.pose')).transform);
    geste = { id: e.pointerId, y: e.clientY, haut: m.m42, tire: false };
  }
  function tirer(e) {
    if (!geste || e.pointerId !== geste.id) return;
    const dy = e.clientY - geste.y;
    if (!geste.tire) {
      if (etat !== 'regle' || Math.abs(dy) < 6) return;
      geste.tire = true; T.section.classList.add('tire'); v.humeur('surpris');
    }
    const h = hauteur(), g = GEO[T.fmt()];
    const haut = T.clamp(geste.haut + dy, g.haut - FLOTTE * h, g.bas - FLOTTE * h), s = haut + FLOTTE * h;
    const m = minutesAu((g.bas - s) / (g.bas - g.haut) * 19);
    const cran = CRANS.reduce((a, c) => Math.abs(rang(c) - rang(m)) < Math.abs(rang(a) - rang(m)) ? c : a);
    placer('aucun', [s, haut]);
    if (cran !== minutes) { minutes = cran; ecrire(); infos(); $('.moins').classList.toggle('bout', cran <= 1); $('.plus').classList.toggle('bout', cran >= MAX); }
  }
  function poser(e) {
    if (!geste || e.pointerId !== geste.id) return;
    const g = geste; geste = null; T.section.classList.remove('tire');
    if (g.tire) return montrer('saut');
    if (e.type !== 'pointerup' || Math.abs(e.clientY - g.y) > 8) return;
    if (etat === 'fini') sonner(); else v.joue(etat === 'tourne' ? 'surpris' : 'salut');
  }

  /* le bord : des marches de pixels, un motif de 192 px répété plus large que l'écran */
  const marches = [16, 16, 8, 8, 0, 0, 0, 0, 8, 8, 16, 16];
  let d = 'M0 900V16'; for (let p = 0; p < 6; p++) marches.forEach(y => { d += `V${y}h16`; }); d += 'V900Z';
  const vague = `<svg width="1152" height="900" viewBox="0 0 1152 900" shape-rendering="crispEdges" aria-hidden="true"><path d="${d}"/></svg>`;
  const signe = plus => T.dessin(plus ? ['..##..', '..##..', '######', '######', '..##..', '..##..'] : ['......', '......', '######', '######', '......', '......'], 30);

  T.ecoute(['timer', 'boutique'], suivre);
  prendreEtat(T.S.timer);

  return {
    html: `<div class="niveau fond">${vague}</div>
<div class="pose"><div class="houle"><div class="corps"></div><button class="prise" aria-label="Pixel : tire-le pour régler le temps"></button></div></div>
<div class="niveau devant">${vague}</div>
<div class="temps"><button class="chiffres"><b></b><span>min</span></button><p></p></div>
<div class="touches"><button class="principal"></button><button class="touche moins" aria-label="Moins"></button><button class="touche plus" aria-label="Plus"></button><button class="touche cinq">+5 min</button></div>`,
    css: `
#minuteur .niveau{position:absolute;left:calc(-1*var(--cg));top:0;right:calc(-1*var(--cd));height:0;pointer-events:none}
#minuteur .niveau svg{position:absolute;left:0;top:-8px;fill:var(--cf);animation:minuteur-vague 11s linear infinite}
#minuteur .fond{z-index:0}
#minuteur .devant{z-index:2;opacity:.72}
@keyframes minuteur-vague{to{transform:translateX(-192px)}}
#minuteur .pose{position:absolute;left:484px;top:0;width:272px;height:340px;z-index:1}
#minuteur .houle,#minuteur .corps{position:absolute;inset:0}
#minuteur .houle{animation:minuteur-houle 2.8s ease-in-out infinite alternate}
@keyframes minuteur-houle{from{translate:0 -4px;rotate:-1.2deg}to{translate:0 4px;rotate:1.2deg}}
#minuteur[data-etat=fini] .houle,#minuteur.tire .houle,#minuteur.calme .houle,#minuteur.calme .niveau svg{animation:none}
#minuteur .prise{position:absolute;left:12%;right:12%;top:10%;bottom:16%;z-index:2;border-radius:80px;cursor:grab;touch-action:none}
#minuteur.tire .prise{cursor:grabbing}
#minuteur[data-mouv=saut] :is(.pose,.niveau){transition:transform .6s var(--ressort)}
#minuteur[data-mouv=lent] :is(.pose,.niveau){transition:transform 1s linear}
#minuteur[data-mouv=tombe] :is(.pose,.niveau){transition:transform .8s cubic-bezier(.45,0,.3,1.25)}
#minuteur .temps{position:absolute;left:32px;top:108px;width:416px;height:240px;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:3;pointer-events:none}
#minuteur .chiffres{display:flex;align-items:baseline;gap:12px;white-space:nowrap;font-weight:900;cursor:default;line-height:1}
#minuteur .chiffres b{display:block;font-size:220px;font-weight:900;font-variant-numeric:tabular-nums;letter-spacing:-6px}
#minuteur .chiffres span{font-size:48px;font-weight:700}
#minuteur:is([data-etat=tourne],[data-etat=pause]) .chiffres b{font-size:146px;letter-spacing:-4px}
#minuteur[data-etat=fini] .chiffres b{font-size:148px;letter-spacing:-3px}
#minuteur:not([data-etat=regle]) .chiffres span{display:none}
#minuteur .temps p{display:none;margin:8px 0 0;font-size:var(--g);font-weight:700;line-height:1.2}
#minuteur[data-etat=fini] .temps p{display:block}
#minuteur .temps p:empty{display:none!important}
#minuteur.long .chiffres b{font-size:112px!important;letter-spacing:-3px!important}
html[data-format=debout] #minuteur.long .chiffres b{font-size:100px!important}
#minuteur .touches{position:absolute;left:32px;top:364px;width:416px;height:84px;z-index:4}
#minuteur .touches button{position:absolute;top:0;height:100%;display:flex;align-items:center;justify-content:center;font-size:var(--g);font-weight:700;white-space:nowrap}
#minuteur .principal{left:0;width:232px;border-radius:28px;background:var(--encre);color:var(--c);transition:transform .12s}
#minuteur .principal:active{transform:scale(.94)}
#minuteur .moins{left:244px;width:80px}
#minuteur .plus{left:336px;width:80px}
#minuteur .cinq{left:244px;width:172px}
#minuteur .touches .bout>*{opacity:.3}
#minuteur .touches .cinq.bout{color:color-mix(in srgb,var(--encre) 40%,transparent)}
#minuteur[data-etat=regle] .cinq,#minuteur:not([data-etat=regle]) :is(.moins,.plus),#minuteur[data-etat=fini] .cinq{display:none}
#minuteur[data-etat=fini] .principal{width:100%}
html[data-format=couche] #minuteur .pose{left:570px;width:240px;height:300px}
html[data-format=couche] #minuteur .temps{left:20px;top:78px;width:468px;height:224px}
html[data-format=couche] #minuteur .chiffres b{font-size:200px}
html[data-format=couche] #minuteur:is([data-etat=tourne],[data-etat=pause]) .chiffres b{font-size:156px}
html[data-format=couche] #minuteur[data-etat=fini] .chiffres b{font-size:140px}
html[data-format=couche] #minuteur .touches{left:20px;top:313px;width:468px;height:78px}
html[data-format=couche] #minuteur .principal{width:276px}
html[data-format=couche] #minuteur .moins{left:288px;width:84px}
html[data-format=couche] #minuteur .plus{left:384px;width:84px}
html[data-format=couche] #minuteur .cinq{left:288px;width:180px}
html[data-format=couche] #minuteur[data-etat=fini] .principal{width:100%}
html[data-format=debout] #minuteur .pose{left:54px;width:304px;height:380px}
html[data-format=debout] #minuteur .temps{left:0;top:24px;width:411px;height:226px}
html[data-format=debout] #minuteur .chiffres b{font-size:200px}
html[data-format=debout] #minuteur:is([data-etat=tourne],[data-etat=pause]) .chiffres b{font-size:124px;letter-spacing:-3px}
html[data-format=debout] #minuteur[data-etat=fini] .chiffres b{font-size:128px}
html[data-format=debout] #minuteur .touches{left:20px;top:718px;width:371px;height:80px}
html[data-format=debout] #minuteur .principal{width:207px}
html[data-format=debout] #minuteur .moins{left:219px;width:70px}
html[data-format=debout] #minuteur .plus{left:301px;width:70px}
html[data-format=debout] #minuteur .cinq{left:219px;width:152px}
html[data-format=debout] #minuteur[data-etat=fini] .principal{width:100%}`,
    entrer() {
      if (!v) {
        v = T.pixel($('.corps'), opt);
        const p = $('.prise'); p.addEventListener('pointerdown', prendre); p.addEventListener('pointermove', tirer);
        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => p.addEventListener(n, poser));
        $('.moins').append(signe(false)); $('.plus').append(signe(true));
        $('.moins').onclick = e => pas(-1, e.currentTarget); $('.plus').onclick = e => pas(1, e.currentTarget);
        $('.principal').onclick = principal; $('.cinq').onclick = cinq;
        T.section.classList.toggle('calme', T.calme);
      }
      geste = null; libre = 0; garde = 0; T.section.classList.remove('tire');
      prendreEtat(T.S.timer); if (etat === 'fini') gain();
      /* le niveau monte du bas jusqu'à sa place, et lui avec */
      montrer('aucun');
      if (etat === 'fini') sonner(); else v.joue(etat === 'tourne' ? 'content' : 'salut');
      if (!T.calme && etat !== 'fini') { const [s, haut] = places(); placer('aucun', [s + 120, haut + 120]); void T.section.offsetWidth; placer('saut', [s, haut]); }
    },
    sortir() { geste = null; T.section.classList.remove('tire'); },
    format() { if (v) placer('aucun'); },
    info: () => (dit = mot()),
  };
};
