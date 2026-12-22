/* Nuit et Réveil.
   Nuit : l'écran est presque noir, l'heure, l'heure du réveil, et Pixel qui dort. On touche l'écran : il ouvre un œil, la lumière monte un peu, et on règle le réveil. Puis il se rendort.
   Réveil : le jour se lève et Pixel tend la main. On lui tape dans la main, et ça s'arrête ; ou « Encore 5 min », et la nuit revient. */
(window.Ecrans ||= {}).nuit = T => {
  const { $, $$ } = T;
  let v = null, vue = 'dort', dernier = 0, seul = false;      // seul : sur le Pi, il s'est couché sans qu'on le demande (repos.js)
  const local = !T.reveil.possible, JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];      // 0 = lundi, comme pixel/reveil.py
  let brouillon = null, envoi = 0, vise = null;      // ce qu'on règle et que Pixel n'a pas encore confirmé ; le matin qu'on règle


  T.animations({
    'nuit-oeil': { nom: 'Il ouvre un œil', temps: [
      [0, '~mou', { nod: .1, bow: .1, tip: .1 }, 'oeilg:doux', 'oeild:fermes', 'bouche:coin'],
      [.5, { lookX: .6, lookY: -.4 }], [1.9, '~mou', { nod: .24, bow: .16, lookX: 0, lookY: 0 }, 'yeux:fermes', 'bouche:sourire'], [2.7, null]] },
    /* pas de réveil demain : il se tourne et sourit en dormant */
    'nuit-ouf': { nom: 'Pas de réveil', temps: [
      [0, '~mou', { lean: .12, tip: .16, squash: -.1, chest: .4 }, 'yeux:fermes', 'bouche:rire'],
      [.7, { lean: 0, tip: .08, squash: 0, chest: 0 }], [1.5, null]] },
    /* un réveil : d'accord, sans ouvrir les yeux */
    'nuit-oui': { nom: 'D’accord', temps: [
      [0, '~vif', { nod: .3, bow: .18 }, 'yeux:fermes', 'bouche:sourire', { d: { at: [13.6, .5, 4], vers: 'haut', palm: 'avant', doigts: 'pouce', size: 1.3 } }],
      [.35, { nod: .1 }], [.65, { nod: .28 }], [1.5, null]] },
  });
  T.humeurs({ 'nuit-dort': { nom: 'Dort', yeux: 'closed', bouche: 'small', joues: .8, vie: .4, signes: 'z', teinte: 'nuit', fx: ['zzz', 4], tenue: [{ bow: .2, nod: .28, tip: .12, squash: -.06, curl: -.4 }, { mains: { de: [-.6, -1.8, 0] } }] } });
  const joue = id => T.calme ? v.repos() : v.joue(id);

  const CLOCHE = ['................', '.......##.......', '......####......', '....########....', '...##########...', '...##########...', '...##########...', '...##########...', '..############..', '..############..', '.##############.', '.##############.', '................', '......####......', '.......##.......', '................'];
  const MUETTE = CLOCHE.map((l, y) => [...l].map((c, x) => { const d = x - (y); return Math.abs(d) <= 1 ? '#' : Math.abs(d) <= 3 ? '.' : c; }).join(''));
  const ETOILES = [[8, 14], [30, 7], [47, 20], [68, 9], [88, 16], [94, 58], [57, 90]];

  /* ---------- la lumière du Pi : basse tant qu'il dort, celle d'avant dès qu'on le touche. La valeur d'avant est gardée : une page rechargée la rend ---------- */
  const CLE = 'pixel_nuit_lumiere', garde = { lit() { try { return +localStorage.getItem(CLE) || 0; } catch { return 0; } }, ecrit(n) { try { n ? localStorage.setItem(CLE, n) : localStorage.removeItem(CLE); } catch { /* page privée */ } } };
  let avantNuit = garde.lit(), baisse = false;
  function baisser() {
    if (T.ici !== 'pi' || baisse) return; const b = T.S.sys.bright ?? 1; if (!avantNuit && b <= .3) return;
    avantNuit ||= b; garde.ecrit(avantNuit); baisse = T.agir('sys.bright', { to: .3 });
  }
  function relever() { if (!avantNuit || !T.agir('sys.bright', { to: avantNuit })) return; avantNuit = 0; baisse = false; garde.ecrit(0); }
  const dort = () => T.ouvert && vue === 'dort';
  T.ecoute(['sys'], () => { if (avantNuit && !dort()) relever(); });
  Pont.pret.then(() => setTimeout(() => { if (!dort()) relever(); }, 500));

  /* ---------- le réveil du Pi (S.reveil) : on règle le prochain matin ---------- */
  const lu = () => { const r = T.S.reveil || {}; return { times: Array.isArray(r.times) && r.times.length === 2 ? r.times : ['07:00', '09:00'], days: Array.isArray(r.days) ? r.days : [] }; };
  const reglage = () => brouillon || lu();
  const jourDe = d => (d.getDay() + 6) % 7, minutes = h => T.enMin(h);
  /** Le matin qu'on règle : celui qui va sonner s'il est dans les 24 h, sinon le prochain (aujourd'hui tôt, ou demain). Rend le jour de la semaine et l'écart. */
  function prochain() {
    const d = new Date(Pont.maintenant()), m = d.getHours() * 60 + d.getMinutes(), auj = jourDe(d);
    const a = d.getHours() < 12 && minutes(lu().times[auj >= 5 ? 1 : 0]) > m ? 0 : 1;
    return { jour: (auj + a) % 7, dans: a };
  }
  const matin = () => vise || prochain();
  const caseDe = j => j >= 5 ? 1 : 0;
  const actif = () => reglage().days.includes(matin().jour);
  const heureReglee = () => reglage().times[caseDe(matin().jour)].replace(/^0/, '');

  function ecrire() {
    $('.heure2').textContent = T.moment.heure;
    const b = $('.sonne');
    if (local) { b.replaceChildren(T.dessin(CLOCHE, 40, 'currentColor'), Object.assign(document.createElement('b'), { textContent: 'Réveil' })); b.setAttribute('aria-label', 'Ouvrir le réveil du téléphone'); return; }
    const on = actif(), encore = !brouillon && !!T.S.reveil.snooze, h = encore ? (T.S.reveil.next || heureReglee()).replace(/^0/, '') : heureReglee();
    const sig = [on || encore, h].join();
    if (b.dataset.sig !== sig) { b.dataset.sig = sig; b.replaceChildren(T.dessin(on || encore ? CLOCHE : MUETTE, 40, 'currentColor'), Object.assign(document.createElement('b'), { textContent: h })); }
    b.setAttribute('aria-pressed', on || encore); b.setAttribute('aria-label', on || encore ? `Réveil à ${h}` : 'Pas de réveil'); T.section.classList.toggle('sans', !on && !encore);
    const r = reglage(), m = matin();
    $$('.jours button').forEach((x, i) => { x.setAttribute('aria-pressed', r.days.includes(i)); x.classList.toggle('vise', i === m.jour); });
  }
  /* un effet tout de suite, un seul envoi une seconde après le dernier appui */
  function changer(fn) {
    dernier = Date.now(); vise ||= prochain(); const r = reglage(), neuf = { times: [...r.times], days: [...r.days], envoye: null };
    fn(neuf, vise.jour); brouillon = neuf; clearTimeout(envoi); envoi = setTimeout(envoyer, 1000); ecrire();
  }
  function envoyer() {
    clearTimeout(envoi); envoi = 0; const b = brouillon; if (!b || b.envoye !== null) return;
    const version = T.S.reveil.version;
    if (!T.agir('reveil.set', { times: b.times, days: b.days, version })) { brouillon = null; T.annoncer('Pixel ne répond pas.'); ecrire(); return; }
    b.envoye = version; setTimeout(() => { if (brouillon === b) { brouillon = null; if (T.ouvert) ecrire(); } }, 4000);
  }
  T.ecoute(['reveil'], S => { if (brouillon && brouillon.envoye !== null && S.reveil.version !== brouillon.envoye) brouillon = null; if (T.ouvert) ecrire(); });
  const avec = (n, j) => { if (!n.days.includes(j)) n.days = [...n.days, j].sort(); };
  function regler(d) {
    changer((n, j) => { const c = caseDe(j), m = (minutes(n.times[c]) + d + 1440) % 1440; n.times[c] = T.enHeure(m).padStart(5, '0'); avec(n, j); });
    T.anime($('.sonne b'), [{ transform: `translateY(${d > 0 ? 12 : -12}px)`, opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 180, easing: 'ease-out' });
  }
  /* un appui long va plus vite */
  let repete = 0, fois = 0;
  const lacher = () => { clearTimeout(repete); repete = 0; };
  function tenir(b, d) {
    const encore = () => { dernier = Date.now(); regler(++fois > 8 ? d * 3 : d); repete = setTimeout(encore, 160); };
    b.onpointerdown = e => { if (e.button > 0 || vue === 'dort') return; lacher(); fois = 0; regler(d); repete = setTimeout(encore, 500); };
    b.onpointerup = b.onpointercancel = b.onpointerleave = lacher; b.oncontextmenu = e => e.preventDefault();
    b.onclick = e => { if (e.detail === 0) regler(d); };      // au clavier
  }
  function cloche() {
    dernier = Date.now(); if (local) return Pont.app({ ouvre: 'reveil' });
    /* pendant les « encore 5 min », la cloche l'arrête : enregistrer les mêmes horaires efface le rappel */
    if (T.S.reveil.snooze && !brouillon) { changer(() => {}); envoyer(); return joue('nuit-ouf'); }
    changer((n, j) => { if (n.days.includes(j)) n.days = n.days.filter(x => x !== j); else avec(n, j); });
    joue(actif() ? 'nuit-oui' : 'nuit-ouf');
  }
  function montrer(nom) { vue = nom; T.section.dataset.vue = nom; dernier = Date.now(); $$('.alarme button, .jours button, .grandface').forEach(b => b.tabIndex = nom === 'dort' && !b.classList.contains('grandface') ? -1 : 0); }
  function eveiller() { if (vue === 'oeil') { dernier = Date.now(); return; } relever(); vise = prochain(); montrer('oeil'); ecrire(); joue('nuit-oeil'); }
  function rendormir() { lacher(); envoyer(); vise = null; montrer('dort'); v.repos(); baisser(); ecrire(); }

  return {
    html: `<div class="etoiles2">${ETOILES.map(([x, y], i) => `<i style="left:${x}%;top:${y}%;--i:${i}"></i>`).join('')}</div>
<button class="grandface" aria-label="Pixel"></button><div class="heure2"></div>
<div class="alarme${local ? ' seule' : ''}"><button class="moins" aria-label="Plus tôt"></button><button class="sonne"></button><button class="plus" aria-label="Plus tard"></button></div>
<div class="jours">${local ? '' : JOURS.map(j => `<button aria-label="Réveil le ${j}">${j[0].toUpperCase()}</button>`).join('')}</div><div class="noirceur"></div>`,
    css: `
#nuit .etoiles2 i{position:absolute;width:6px;height:6px;background:var(--encre);opacity:.7;animation:nuit-brille 4.5s ease-in-out infinite alternate;animation-delay:calc(var(--i)*-1.3s)}
@keyframes nuit-brille{from{opacity:.75}to{opacity:.15}}
#nuit .grandface{left:14px;top:26px}
#nuit .heure2{position:absolute;left:392px;width:384px;top:116px;text-align:center;font-size:120px;line-height:150px;font-weight:900;letter-spacing:-4px;white-space:nowrap}
#nuit .alarme{position:absolute;left:392px;width:384px;top:300px;height:76px;display:flex;gap:10px;justify-content:center}
#nuit .alarme button{height:100%;border-radius:26px;background:var(--ivoire);display:flex;align-items:center;justify-content:center;gap:14px;font-size:38px;font-weight:700;white-space:nowrap;transition:opacity .4s,transform .12s,background-color .4s}
#nuit .alarme button:active{transform:scale(.93)}
#nuit .alarme :is(.moins,.plus){width:76px}#nuit .alarme .sonne{width:196px}
#nuit.sans .sonne b{opacity:.45}
/* presque noir : il reste l'heure, le réveil, et lui */
#nuit .noirceur{position:absolute;inset:var(--partout);z-index:320;background:#000;opacity:0;pointer-events:none;transition:opacity 1.1s}
#nuit[data-vue=dort] .noirceur{opacity:.45}
#nuit[data-vue=dort] :is(.moins,.plus,.retour){opacity:0;pointer-events:none}
#nuit[data-vue=dort] .sonne{background:none;pointer-events:none;box-shadow:none}
#nuit .alarme.seule :is(.moins,.plus){display:none}
#nuit .jours{position:absolute;left:392px;width:384px;top:400px;display:flex;justify-content:center;gap:6px;transition:opacity .4s}
#nuit .jours button{position:relative;width:49px;height:56px;border-radius:18px;background:var(--ivoire);color:var(--encre);font-size:22px;font-weight:700;touch-action:manipulation}
#nuit .jours button[aria-pressed=true]{background:var(--encre);color:var(--ivoire)}
#nuit .jours button.vise::after{content:'';position:absolute;left:14px;right:14px;bottom:7px;height:5px;background:currentColor}
#nuit .alarme button{touch-action:none;user-select:none;-webkit-user-select:none}
#nuit[data-vue=dort] .jours{opacity:0;pointer-events:none}
#nuit[data-vue=dort] .grandface{pointer-events:none}
html[data-format=couche] #nuit .grandface{left:48px;top:4px}
html[data-format=couche] #nuit .heure2{left:420px;width:451px;top:82px}
html[data-format=couche] #nuit .alarme{left:420px;width:451px;top:254px}
html[data-format=couche] #nuit .jours{left:420px;width:451px;top:342px}
html[data-format=debout] #nuit .heure2{left:0;width:411px;top:96px}
html[data-format=debout] #nuit .grandface{left:35px;top:200px}
html[data-format=debout] #nuit .alarme{left:0;width:411px;top:636px}
html[data-format=debout] #nuit .jours{left:0;width:411px;top:730px}`,
    entrer() {
      seul = !!window.Repos?.seul; if (seul) Repos.seul = false;
      if (!v) {
        v = T.pixel($('.grandface'), { force: .2 }); v.humeur('nuit-dort');
        const signe = p => T.dessin(p ? ['..##..', '..##..', '######', '######', '..##..', '..##..'] : ['......', '......', '######', '######', '......', '......'], 26, 'currentColor');
        $('.moins').append(signe(false)); $('.plus').append(signe(true)); tenir($('.moins'), -5); tenir($('.plus'), 5);
        $('.sonne').onclick = cloche;
        $$('.jours button').forEach((b, i) => b.onclick = () => changer(n => { if (n.days.includes(i)) n.days = n.days.filter(x => x !== i); else avec(n, i); }));
        $('.grandface').onclick = () => { dernier = Date.now(); joue('lumieres-grogne'); };
        T.section.addEventListener('pointerdown', () => { if (vue !== 'dort') dernier = Date.now(); else if (seul) { Repos.bloquer(); T.aller('accueil'); } else eveiller(); });
        T.section.addEventListener('keydown', () => { if (vue === 'dort') eveiller(); });
      }
      if (T.moment.nom !== 'nuit') T.moment.changer('nuit'); vise = null; montrer('dort'); ecrire(); v.repos(); baisse = false; baisser();
      if (!local && T.S.reveil.error) T.annoncer(T.S.reveil.error, 6000);
      T.chaque(500, () => { if (vue === 'oeil' && !repete && Date.now() - dernier > 8000) rendormir(); else if ($('.heure2').textContent !== T.moment.heure) ecrire(); });
    },
    sortir() { lacher(); envoyer(); vise = null; v.repos(); baisse = false; relever(); },
    retour() { T.moment.changer(momentIci()); T.paupieres(() => T.aller('accueil')); return true; },
    format() { T.moment.changer('nuit'); ecrire(); },
  };
};

window.Ecrans.reveil = T => {
  const { $ } = T;
  let v = null, etat = '', tours = 0, sonnerie = 0;
  /* la main qu'il tend : grande ouverte, vers nous */
  const tope = { at: [13.6, -10.5, 12], vers: [.1, 1, 0], palm: 'avant', doigts: 'ecartee', size: 2.1 };
  T.animations({
    'reveil-sonne': { nom: 'Debout !', temps: [
      [0, '~vif', { squash: -.18 }, 'yeux:heureux', 'bouche:rire', { bouche: { down: [2, .9, 3] } }, { mains: { de: [-1, -2, 1] } }],
      [.16, '~sec', { squash: .14, y: 4, jolt: [0, 50] }, { mains: { at: [14, 9, 4], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.5 } }, 'fx:notes:4'], [.45, '~elastique', { y: 0, squash: 0 }],
      [.85, '~vif', { squash: -.12 }], [1, '~sec', { squash: .12, y: 3 }], [1.25, '~elastique', { y: 0, squash: 0 }],
      [1.55, '~sec', { lean: -.07, lookX: 0, bouche: { down: 0 } }, 'visage:joie', { d: tope, g: { at: [13, -5, 2], vers: 'dehors', palm: 'arriere', doigts: 'poing', size: 1.2 } }],
      [1.9, '~normal', { d: { at: [13.6, [-10.5, .9, 1.6], 12] } }], [3.6, null]] },
    /* on lui a tapé dans la main */
    'reveil-tope': { nom: 'Tope là', temps: [
      [0, '~clac', { squash: -.12, lean: .1, jolt: [30, 20] }, 'yeux:etoiles', 'bouche:rire', { d: { at: [12.5, 7, 5], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.9 } }, 'fx:eclats:14'],
      [.3, '~elastique', { squash: .12, y: 3, lean: 0 }, { mains: { at: [13.8, 9.5, 4], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.4 } }], [.6, { y: 0, squash: 0 }],
      [1, '~vif', { tip: .08 }, 'visage:joie'], [1.9, null]] },
    /* encore cinq minutes : lui aussi, ça l'arrange */
    'reveil-encore': { nom: 'Encore 5 min', temps: [
      [0, '~mou', { nod: .16, bow: .08, curl: -.5, squash: -.06 }, 'yeux:doux', 'bouche:baille', { d: { at: [4.6, -3.6, 8], vers: [-.55, 1, 0], palm: 'arriere', doigts: 'ouverte', size: 1.4 } }],
      [.8, { nod: .28, bow: .18, tip: .14 }, 'yeux:fermes', 'bouche:sourire', 'mains:repos'], [1.8, null]] },
  });

  /* sans animations : il tend la main, et ne bouge pas */
  T.humeurs({ 'reveil-tend': { nom: 'Tend la main', yeux: 'arc', bouche: 'big', joues: 1.1, tenue: [{ lean: -.07 }, { d: tope }] } });

  /* une petite montée, douce d'abord, plus fort à chaque tour. Même si le son est coupé dans les réglages, un réveil se fait entendre un peu */
  const AIR = [[392, 0], [523, .16], [659, .32], [784, .48], [659, .8], [784, .96]];
  const sonner = () => AIR.forEach(([hz, quand]) => T.son.note(hz, { quand, duree: .14, force: Math.min(1.6, .5 + tours * .25), volume: Math.max(35, T.son.volume) }));
  function tour() {
    if (etat !== 'sonne') return; const muet = T.S.reveil.audio !== 'ready';      // le Pi sonne lui-même ; la page seulement s'il ne peut pas
    if (!T.calme) v.joue('reveil-sonne'); else if (!tours) { v.humeur('reveil-tend'); v.repos(); } if (muet) sonner(); tours++; T.anime($('.heure2'), [{ rotate: '0deg' }, { rotate: '-3deg' }, { rotate: '3deg' }, { rotate: '-2deg' }, { rotate: '0deg' }], { duration: 520, delay: 160 });
    T.apres(3700, tour);
  }
  const envoyer = action => { if (T.agir(action, { ring: sonnerie })) return true; T.annoncer('Pixel ne répond pas.'); return false; };
  const fin = e => { etat = e; T.section.dataset.etat = e; T.stop(); };
  function debout() { if (T.calme) { v.humeur(null); v.repos(); } else v.joue('reveil-tope'); T.apres(T.calme ? 700 : 1900, () => { T.moment.changer('lever'); T.reveiller(); }); }
  function toper() {
    if (etat !== 'sonne' || !envoyer('reveil.stop')) return; fin('debout'); debout(); [784, 1047].forEach((hz, i) => T.son.note(hz, { quand: i * .09, duree: .12 }));
  }
  function rendort() { if (T.calme) { v.humeur(null); v.repos(); } else v.joue('reveil-encore'); T.apres(T.calme ? 300 : 1300, () => T.paupieres(() => T.aller('nuit'))); }
  function encore() {
    if (etat !== 'sonne' || !envoyer('reveil.snooze')) return; fin('encore'); rendort();
  }
  /* arrêtée d'ailleurs (le téléphone, ou au bout d'un quart d'heure) : l'écran se ferme sans rien demander */
  T.ecoute(['reveil'], S => {
    if (!T.ouvert || etat !== 'sonne') return;
    if (S.reveil.ring) { sonnerie = S.reveil.ring; return; }
    if (S.reveil.snooze) { fin('encore'); rendort(); } else { fin('debout'); debout(); }
  });
  /* la page s'ouvre pendant que ça sonne : l'accueil ne passe pas devant */
  Pont.pret.then(() => setTimeout(() => { if (T.S.reveil.ring && !T.ouvert) T.aller('reveil'); }, 300));
  return {
    html: '<div class="aube"></div><button class="grandface" aria-label="Taper dans la main de Pixel"></button><div class="heure2"></div><button class="touche encore">Encore 5 min</button>',
    css: `
/* le jour se lève : la nuit s'efface de l'écran */
#reveil .aube{position:absolute;inset:var(--partout);background:var(--nuit);opacity:0;pointer-events:none;animation:reveil-aube 2.6s cubic-bezier(.3,0,.5,1) backwards}
@keyframes reveil-aube{from{opacity:1}}
#reveil .retour{display:none}
#reveil .grandface{left:8px;top:-34px;width:420px;height:525px}
#reveil .heure2{position:absolute;left:424px;width:352px;top:112px;text-align:center;font-size:138px;line-height:180px;font-weight:900;letter-spacing:-5px;white-space:nowrap}
#reveil .heure2.long{font-size:112px}
#reveil .encore{position:absolute;left:460px;width:280px;top:364px;height:76px;border-radius:38px;font-size:var(--g);font-weight:700;white-space:nowrap}
#reveil:not([data-etat=sonne]) .encore{opacity:0;pointer-events:none}
html[data-format=couche] #reveil .grandface{left:40px;top:-38px;width:376px;height:470px}
html[data-format=couche] #reveil .heure2{left:430px;width:441px;top:78px}
html[data-format=couche] #reveil .encore{left:510px;top:298px}
html[data-format=debout] #reveil .heure2{left:0;width:411px;top:64px}
html[data-format=debout] #reveil .grandface{left:-6px;top:232px;width:424px;height:530px}
html[data-format=debout] #reveil .encore{left:66px;top:786px}`,
    entrer() {
      if (!v) { v = T.pixel($('.grandface')); $('.grandface').onclick = toper; $('.encore').onclick = encore; }
      const s = T.S.reveil, h = (s.clock || T.moment.heure).replace(/^0/, ''); sonnerie = s.ring; tours = 0; fin('sonne'); T.moment.changer('lever'); $('.heure2').textContent = h; $('.heure2').classList.toggle('long', h.length > 4); const a = $('.aube'); a.style.animation = 'none'; void a.offsetWidth; a.style.animation = '';
      if (!sonnerie) { etat = ''; T.apres(0, () => T.aller('accueil')); return; }      // rien ne sonne : rien à faire ici
      tour();
    },
    sortir() { etat = ''; T.stop(); },
    retour: () => true,
  };
};
