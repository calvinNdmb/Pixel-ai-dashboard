/* Météo : je m'habille comment ? Une température énorme, quelques mots, quatre tuiles, et Pixel qui vit le temps qu'il fait.
   Toucher une tuile : tout l'écran prend ce ciel. Les ciels sont des voiles et des dessins qu'on montre par leur seule opacité. */
(window.Ecrans ||= {}).meteo = T => {
  const { C } = T;

  /* les six temps, 16 × 16, d'un même poids */
  const DESSINS = {
    nuage: ['................', '................', '................', '......####......', '....########....', '....#########...', '...##########...', '..#############.', '.##############.', '################', '################', '################', '.##############.', '................', '................', '................'],
    soleil: ['.......##.......', '.......##.......', '..##........##..', '..###......###..', '...#..####..#...', '.....######.....', '....########....', '###.########.###', '###.########.###', '....########....', '.....######.....', '...#..####..#...', '..###......###..', '..##........##..', '.......##.......', '.......##.......'],
    pluie: ['......####......', '....########....', '...##########...', '..#############.', '.##############.', '################', '################', '.##############.', '................', '...##...##...##.', '...##...##...##.', '..##...##...##..', '..##...##...##..', '................', '.##...##...##...', '.##...##...##...'],
    neige: ['.......##.......', '.....#.##.#.....', '......####......', '.#.....##.....#.', '..##...##...##..', '.####..##..####.', '....########....', '################', '################', '....########....', '.####..##..####.', '..##...##...##..', '.#.....##.....#.', '......####......', '.....#.##.#.....', '.......##.......'],
    nuit: ['......#####.....', '....#####.......', '...####.........', '..####......#...', '.#####.....###..', '.####.......#...', '#####...........', '#####...........', '######..........', '######..........', '.######.........', '.########.....##', '..#############.', '...###########..', '....#########...', '......#####.....'],
    orage: ['......####......', '....########....', '...##########...', '..#############.', '.##############.', '################', '################', '.##############.', '................', '.......####.....', '......####......', '.....####.......', '....########....', '.......####.....', '......###.......', '.....##.........'],
  };

  /* ---------- ce qu'il fait, temps par temps ---------- */
  const frotte = { at: [2.3, -5.2, 7], vers: [-0.35, 1, 0.1], palm: 'dedans', doigts: 'ouverte', size: 1.45 };
  const toit = { at: [6.4, 15.6, 4], vers: [-1, 0.42, 0], palm: 'avant', doigts: 'ouverte', size: 1.7 };
  /* un flocon fait de cinq cubes : il descend en se balançant, se pose sur sa main et fond */
  const flocon = P => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([i, j]) => P.cubes.spawn(null, null, { life: 2.3, sign: '', colour: 'vapeur', path: age => {
    const k = Math.min(1, age / 0.95), fond = age < 1.55 ? 1 : Math.max(0.05, 1 - (age - 1.55) / 0.7), s = 1.7 * fond;
    return [13.4 + Math.sin(k * 9) * 2.6 * (1 - k) + i * s, 19 - 17.2 * k + j * s, 9, s, [0, 0, 0]];
  } }));
  T.animations({
    'meteo-nuage': { nom: 'Il frissonne', temps: [
      [0, '~sec', { squash: -0.2, wide: -0.07, bow: 0.1, x: [0, 0.6, 5.5], yaw: 0.436, curl: -0.6 }, 'yeux:serres', 'bouche:tremble', { bouche: { w: 3, wave: 0.55 } }, { mains: { at: [9.5, -4, 5.5], vers: [-1, 0.45, 0], palm: 'arriere', doigts: 'poing', size: 1.3 } }],
      [0.95, '~vif', { x: [0, 0.12, 5.5], squash: -0.06, bow: 0.12 }, 'yeux:doux', 'bouche:ronde', { mains: frotte }],
      [1.05, '~sec', { g: { up: [-5.2, 2.3, 4], turn: [0, 0.16, 4] }, d: { up: [-5.2, 2.3, 4, 3.14], turn: [0, 0.16, 4, 3.14] } }],
      [2.75, null]] },
    'meteo-soleil': { nom: 'Il s’étire', temps: [
      [0, '~vif', { squash: -0.16, curl: -0.3 }, 'yeux:serres', 'bouche:baille', { mains: { at: [6, -4, 6], doigts: 'poing', size: 1.2 } }],
      [0.25, '~mou', { squash: 0.16, long: 1.1, bow: -0.22, nod: -0.24, chest: 0.5, curl: 0.8 }, { mains: { at: [14.6, 6.5, 3], vers: [0.7, 1, 0], palm: 'avant', doigts: 'poing', size: 1.4 } }],
      [1.05, { lean: 0.16, tip: 0.1 }], [1.4, { lean: -0.16, tip: -0.1 }],
      [1.75, '~elastique', { squash: -0.05, long: 0, bow: 0, nod: 0, lean: 0, tip: 0.12, chest: 0.2, jolt: [0, 30] }, 'visage:joie', { mains: { at: [14.2, 5, 3], vers: [1, 0.6, 0], palm: 'avant', doigts: 'ecartee', size: 1.45 } }],
      [2.7, null]] },
    'meteo-pluie': { nom: 'Il s’abrite', temps: [
      [0, '~sec', { squash: -0.3, wide: 0.06, curl: -0.8, flow: 0.4 }, 'yeux:serres', 'bouche:dents', { mains: toit }],
      [0.6, '~vif', { squash: -0.16, nod: -0.22, bow: -0.08, lookY: -1.6, lookX: -0.9 }, 'yeux:grands', 'bouche:coin'],
      [1.35, { lookX: 0.9 }],
      [1.9, { lookX: 0, squash: -0.24 }, 'yeux:serres', 'bouche:tremble'],
      [2.6, null]] },
    'meteo-nuit': { nom: 'Il bâille', temps: [
      [0, '~mou', { nod: 0.2, bow: 0.08, curl: -0.6 }, 'yeux:serres', 'bouche:baille'],
      [0.3, { chest: 0.6, nod: -0.22, bow: -0.16, squash: 0.1, long: 1.4 }, { g: { at: [13.5, 12, 3], vers: [0.4, 1, 0], palm: 'avant', doigts: 'poing', size: 1.35 } }],
      [0.55, '~vif', { d: { at: [4.6, -3.6, 8.5], vers: [-0.55, 1, 0], palm: 'arriere', doigts: 'ouverte', size: 1.55 } }],
      [0.75, { d: { turn: [0, 0.2, 3] } }],
      [1.65, '~mou', { chest: -0.1, nod: 0.26, bow: 0.12, squash: -0.1, long: 0, tip: 0.2, lean: 0.06 }, 'yeux:fermes', 'bouche:sourire', { d: { at: [5.4, 1.8, 6.5], vers: [-0.3, 1, 0], doigts: 'poing', size: 1.35, turn: [0, 0.35, 3.4] } }, { g: { at: [13, -8, 2], vers: 'bas', doigts: 'molle', size: 1.1 } }],
      [2.2, 'fx:zzz:2'],
      [3, null]] },
    'meteo-neige': { nom: 'Un flocon', temps: [
      [0, '~vif', { squash: -0.18 }, 'yeux:etoiles', 'bouche:rire'],
      [0.15, '~sec', { squash: 0.2, y: 3, jolt: [0, 45] }, { mains: { at: [14.5, 9, 4], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.4 } }],
      [0.5, '~elastique', { y: 0, squash: 0 }],
      [0.75, '~vif', { tip: 0.14, lean: 0.07, lookX: 1.6, lookY: -1.2 }, 'yeux:grands', 'bouche:ronde', { fx: flocon }, { d: { la: [13.4, -0.6, 8], vers: 'dehors', palm: [0, 1, 0.75], doigts: 'ouverte', size: 1.65, turn: 0 }, g: { at: [12.5, -7, 2], vers: 'bas', palm: 'dedans', doigts: 'molle', size: 1.1 } }],
      [1.35, { lookY: 0.4 }],
      [1.75, '~sec', { squash: 0.1, jolt: [0, 30] }, 'visage:joie'],
      [3.2, null]] },
    'meteo-orage': { nom: 'Le tonnerre', temps: [
      [0, '~sec', { squash: 0.18, y: 4, jolt: [0, 55] }, 'yeux:grands', 'bouche:ronde', { mains: { at: [13.5, 8, 4], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.4 } }],
      [0.6, '~vif', { y: 0, squash: -0.28, curl: -0.8 }, 'yeux:serres', 'bouche:tremble', { mains: toit }],
      [1.6, { lookY: -1.4, lookX: 0.9 }, 'yeux:grands', 'bouche:coin'],
      [2.3, { lookY: 0, lookX: 0 }],
      [2.8, null]] },
  });
  /* et la mine qu'il garde ensuite */
  T.humeurs({
    'meteo-frais': { yeux: 'rect', bouche: 'small', tenue: [{ squash: -0.05, curl: -0.3 }, { mains: { at: [2.6, -7, 6.5], vers: [-0.4, 1, 0], palm: 'dedans', doigts: 'ouverte', size: 1.15 } }] },
    'meteo-beau': { yeux: 'arc', bouche: 'big', joues: 1.2, tenue: [{ bow: -0.08, nod: -0.06, curl: 0.3 }] },
    'meteo-mouille': { yeux: 'rect', bouche: 'small', tenue: [{ squash: -0.14, nod: -0.08 }, { mains: toit }] },
    'meteo-soir': { yeux: 'closed', bouche: 'small', vie: 0.55, signes: 'z', tenue: [{ bow: 0.12, nod: 0.18, tip: 0.14, curl: -0.4 }] },
    'meteo-inquiet': { yeux: 'rect', bouche: 'small', tenue: [{ squash: -0.14, curl: -0.5 }, { mains: toit }] },
    'meteo-flocons': { yeux: 'arc', bouche: 'big', joues: 1.3, vie: 1.3, signes: '*', tenue: [{ tip: 0.08, curl: 0.3 }] },
  });
  const VIT = { nuage: ['meteo-nuage', 'meteo-frais'], soleil: ['meteo-soleil', 'meteo-beau'], pluie: ['meteo-pluie', 'meteo-mouille'], nuit: ['meteo-nuit', 'meteo-soir'], neige: ['meteo-neige', 'meteo-flocons'], orage: ['meteo-orage', 'meteo-inquiet'] };
  const DIT = { nuage: 'Nuageux', soleil: 'Soleil', pluie: 'Pluie', nuit: 'Nuit', neige: 'Neige', orage: 'Orage' };
  const deg = t => (t < 0 ? '−' : '') + Math.abs(t) + '°';

  /* ---------- ce qui tombe : créé une fois. [x, retard, durée, devant]. Devant, c'est au-dessus de Pixel, sur les côtés de son visage ---------- */
  const PLUIE = [[4, .1, .9], [17, .62, 1.02], [31, .33, .86], [44, .8, .96], [52, .05, .9], [61, .5, 1.04], [70, .22, .88], [79, .72, .98], [88, .4, .92], [97, .9, 1], [7, .45, .8, 1], [14, .95, .84, 1], [36, .15, .78, 1], [41, .66, .82, 1]];
  const NEIGE = [[5, .2, 5.2], [21, 2.9, 4.6], [38, 1.4, 5.6], [55, 3.8, 4.8], [66, .7, 5.4], [77, 2.2, 4.4], [87, 4.4, 5], [96, 1.8, 5.8], [8, 3.3, 3.8, 1], [15, .9, 4.2, 1], [36, 4.1, 4, 1], [42, 2.4, 3.6, 1]];
  const tombe = (liste, sorte, devant) => `<div class="tombe ${sorte}${devant ? ' devant' : ''}" aria-hidden="true">` + liste.map(([x, d, s, f], i) => !!f === devant ? `<i style="left:${x}%;--y:${(i * 37) % 90 + 4}vh;animation-duration:${s}s;animation-delay:-${d}s"></i>` : '').join('') + '</div>';
  const CIELS = ['soleil', 'nuage', 'pluie', 'nuit', 'neige', 'orage'];
  const sur = k => CIELS.includes(k) ? k : 'nuage';
  const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const ETOILES = [[9, 30], [24, 21], [41, 9], [3, 55], [44, 47], [57, 6], [96, 27], [68, 3]];

  let v = null, jours = false, ici = 0, dernier = 0, vu = '';
  const liste = () => (C.meteo ? (jours ? C.meteo.jours : C.meteo.heures) : []).slice(0, 4);

  function vivre() {
    dernier = Date.now();
    if (!C.meteo) { v.humeur(null); return v.joue('confus'); }
    const [anim, humeur] = VIT[sur(liste()[ici].ciel)]; v.humeur(humeur); v.joue(anim);
  }
  function tuiles() {
    const l = liste();
    T.$$('.moment').forEach((b, i) => {
      const m = l[i]; b.hidden = !m; b.classList.toggle('jour', jours); if (!m) return;
      b.querySelector('b').textContent = m.h; b.querySelector('strong').textContent = deg(m.t);
      b.querySelector('.image').replaceChildren(T.dessin(DESSINS[sur(m.ciel)], 48, 'currentColor'));
      b.setAttribute('aria-pressed', i === ici); b.setAttribute('aria-label', `${m.h}, ${DIT[sur(m.ciel)]}, ${m.t} degrés`);
    });
  }
  function ciel() {
    const m = liste()[ici], s = T.section;
    CIELS.forEach(c => s.classList.toggle('c-' + c, !!m && c === sur(m.ciel)));
    if (!m) return;
    const d = T.$('.degres'); d.textContent = deg(m.t); d.classList.toggle('large', deg(m.t).length > 3);
    T.$('.conseil').textContent = (!jours && !ici && C.meteo.note) || m.conseil;
  }
  /* rien à montrer : une phrase ; sans Pi, de quoi taper sa ville */
  function vide() {
    const w = T.S.weather, err = String(w?.error || ''), seul = T.ici === 'local', p = T.$('.rien p');
    const t = !seul ? (err || 'La météo arrive.') : err.startsWith('Ville introuvable') ? 'Ville introuvable.' : err.startsWith('Météo de') ? 'La météo arrive.' : 'Où habites-tu ?';
    p.innerHTML = esc(t); T.$('.rien form').hidden = !seul;
  }
  /** Tout ce qui se voit, depuis C.meteo. */
  function dessiner() {
    vu = JSON.stringify([C.meteo, C.meteo ? 0 : T.S.weather]);
    T.section.classList.toggle('sans', !C.meteo);
    if (!C.meteo) { jours = false; ici = 0; vide(); tuiles(); ciel(); return; }
    if (jours && !C.meteo.jours.length) jours = false;
    ici = T.clamp(ici, 0, liste().length - 1);
    const n = C.meteo.jours.length, a = T.$('.autre'); a.hidden = !n; a.textContent = jours ? 'Aujourd’hui' : n > 1 ? n + ' jours' : 'Demain';
    tuiles(); ciel();
  }
  /* la météo change pendant qu'on regarde : on ne redessine que si c'est vrai */
  function suivre() {
    if (!v || !T.ouvert || vu === JSON.stringify([C.meteo, C.meteo ? 0 : T.S.weather])) return;
    const etait = T.section.classList.contains('sans'), avant = liste()[ici]?.ciel; dessiner();
    if (etait !== !C.meteo || avant !== liste()[ici]?.ciel) { rebond(); vivre(); }
  }
  function rebond() {
    T.anime(T.$('.degres'), [{ transform: 'scale(.62)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.34,1.9,.5,1)' });
    T.anime(T.$('.conseil'), [{ transform: 'translateY(14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, delay: 60, easing: 'cubic-bezier(.34,1.5,.64,1)', fill: 'backwards' });
  }
  function choisir(i) { if (!liste()[i]) return; ici = i; tuiles(); ciel(); rebond(); vivre(); }
  T.ecoute(['weather'], suivre);

  return {
    html: CIELS.map(c => `<div class="air v-${c}"></div>`).join('')
      + `<div class="decor" aria-hidden="true"><span class="grand g-soleil"></span><span class="grand g-nuage"></span><span class="grand g-pluie"></span><span class="grand g-nuit"></span><span class="grand g-neige"></span><span class="grand g-orage"></span><span class="eclair"></span><span class="nuitee">${ETOILES.map(([x, y]) => `<i style="left:${x}%;top:${y}%"></i>`).join('')}</span></div>`
      + tombe(PLUIE, 'gouttes', false) + tombe(NEIGE, 'flocons', false)
      + '<button class="grandface" aria-label="Pixel"></button>'
      + tombe(PLUIE, 'gouttes', true) + tombe(NEIGE, 'flocons', true)
      + '<div class="degres" aria-live="polite"></div><div class="conseil" aria-live="polite"></div>'
      + '<button class="touche autre"></button>'
      + '<div class="rien"><p aria-live="polite"></p><form autocomplete="off"><input name="ville" maxlength="60" placeholder="Ta ville" aria-label="Ta ville"><button class="touche">OK</button></form></div>'
      + '<div class="moments">' + [0, 1, 2, 3].map(i => `<button class="touche moment" style="--i:${i}"><b></b><span class="image"></span><strong></strong></button>`).join('') + '</div>',
    css: `
      #meteo .air{position:absolute;inset:var(--partout);pointer-events:none;opacity:0;transition:opacity .35s}
      #meteo .v-nuage{background:#4F638C;opacity:0}#meteo.c-nuage .v-nuage{opacity:.3}
      #meteo .v-pluie{background:#2E3F78}#meteo.c-pluie .v-pluie{opacity:.5}
      #meteo .v-nuit{background:var(--nuit)}#meteo.c-nuit .v-nuit{opacity:.9}
      #meteo .v-neige{background:#6A62C8}#meteo.c-neige .v-neige{opacity:.34}
      #meteo .v-orage{background:var(--nuit)}#meteo.c-orage .v-orage{opacity:.78}
      #meteo .eclair{position:absolute;inset:var(--partout);background:var(--surnuit);opacity:0;pointer-events:none}
      #meteo.c-orage:not(.calme) .eclair{animation:meteo-eclair 5s linear infinite}
      @keyframes meteo-eclair{0%,88%,100%{opacity:0}90%{opacity:.3}95%{opacity:0}}
      #meteo .g-orage{left:0;top:26px;color:#565C86}
      #meteo.c-orage :is(.degres,.conseil){color:var(--surnuit)}
      #meteo.sans :is(.degres,.conseil,.autre,.moment),#meteo:not(.sans) .rien,#meteo .moment[hidden],#meteo .autre[hidden],#meteo .rien form[hidden]{display:none}
      #meteo .rien{position:absolute;left:392px;width:376px;top:150px;text-align:center}
      #meteo .rien p{margin:0 0 20px;font-size:32px;font-weight:900;line-height:1.2;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
      #meteo .rien form{display:flex;gap:12px;justify-content:center}
      #meteo .rien input{width:240px;height:64px;box-sizing:border-box;border:0;border-radius:28px;padding:0 22px;font:700 var(--g) inherit;font-family:inherit;background:var(--cf);color:var(--encre)}
      #meteo .rien input::placeholder{color:var(--encre);opacity:.6}
      #meteo .rien button{width:96px;height:64px;border-radius:28px;font-weight:700;font-size:var(--g)}
      html[data-format=couche] #meteo .rien{left:420px;width:451px;top:120px}
      html[data-format=couche] #meteo .g-orage{left:22px;top:4px}
      html[data-format=debout] #meteo .rien{left:20px;width:371px;top:480px}
      html[data-format=debout] #meteo .g-orage{left:25px;top:14px}
      #meteo .degres.large{font-size:150px}
      html[data-format=couche] #meteo .degres.large{font-size:140px}
      html[data-format=debout] #meteo .degres.large{font-size:150px}
      #meteo .decor,#meteo .nuitee{position:absolute;inset:0;pointer-events:none}
      #meteo .grand{position:absolute;opacity:0;transform:translateY(26px) scale(.9);transition:opacity .35s,transform .5s var(--ressort)}
      #meteo.c-soleil .g-soleil,#meteo.c-nuage .g-nuage,#meteo.c-pluie .g-pluie,#meteo.c-nuit .g-nuit,#meteo.c-neige .g-neige,#meteo.c-orage .g-orage{opacity:1;transform:none}
      #meteo .g-soleil{left:214px;top:52px;color:#C9EAFF}
      #meteo .g-nuage,#meteo .g-pluie,#meteo .g-neige{left:0;top:26px}
      #meteo .g-nuage{color:#B4D2EE}#meteo .g-pluie{color:#4C6599}#meteo .g-neige{color:#B9C6F6}
      #meteo .g-nuit{left:262px;top:96px;color:#6C4A86}
      #meteo .nuitee{opacity:0;transition:opacity .35s}#meteo.c-nuit .nuitee{opacity:1}
      #meteo .nuitee i{position:absolute;width:8px;height:8px;background:#A98CC4}

      #meteo .tombe{position:absolute;inset:var(--partout);pointer-events:none;display:none;overflow:hidden}
      #meteo:is(.c-pluie,.c-orage) .gouttes,#meteo.c-neige .flocons{display:block;animation:fondu .3s}
      #meteo .tombe i{position:absolute;top:0;transform:translateY(var(--y));animation-iteration-count:infinite;animation-timing-function:linear}
      #meteo .gouttes i{width:6px;height:38px;border-radius:3px;background:#D3EBFF;opacity:.85;rotate:11deg;animation-name:meteo-goutte}
      #meteo .flocons i{width:11px;height:11px;background:#fff;animation-name:meteo-flocon}
      #meteo .flocons i:nth-child(even){width:8px;height:8px}
      @keyframes meteo-goutte{from{transform:translate(0,-60px)}to{transform:translate(-22vh,112vh)}}
      @keyframes meteo-flocon{0%{transform:translate(0,-30px)}25%{transform:translate(20px,26vh)}50%{transform:translate(-6px,52vh)}75%{transform:translate(18px,78vh)}100%{transform:translate(0,106vh)}}

      #meteo .grandface{left:16px;top:46px;background:none;border:0;padding:0}
      #meteo .degres{position:absolute;left:392px;width:376px;top:90px;height:156px;text-align:center;font-size:200px;font-weight:900;line-height:156px;letter-spacing:-6px;white-space:nowrap;pointer-events:none;padding-left:24px;box-sizing:border-box;transform-origin:50% 70%}
      #meteo .conseil{position:absolute;left:380px;width:400px;top:254px;text-align:center;font-size:var(--g);font-weight:700;line-height:38px;white-space:nowrap;pointer-events:none}
      #meteo.c-nuit .degres,#meteo.c-nuit .conseil{color:var(--surnuit)}
      #meteo .autre{position:absolute;right:32px;top:28px;width:180px;height:56px;border-radius:28px;font-weight:700;font-size:var(--p);white-space:nowrap}
      #meteo .moments{position:absolute;left:392px;width:376px;top:310px;display:flex;justify-content:center;gap:8px}
      #meteo .moment:first-child:not(.jour){width:112px}
      #meteo .moment{flex:none;width:80px;height:142px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;line-height:1.1;white-space:nowrap}
      #meteo .moment b{font-size:var(--p);font-weight:700}
      #meteo .moment:first-child:not(.jour) b{font-size:17px}
      html[data-format=couche] #meteo .moment:first-child:not(.jour) b{font-size:16px}
      html[data-format=debout] #meteo .moment:first-child:not(.jour) b{font-size:14px}
      #meteo .moment strong{font-size:var(--g);font-weight:900}
      #meteo .moment.jour{width:88px}
      #meteo .moment .image{display:block;width:48px;height:48px}
      #meteo .moment[aria-pressed=true]{background:var(--encre);color:var(--ivoire)}
      #meteo .moment.tourne{animation:tour .36s var(--sortie);animation-delay:calc(var(--i)*40ms)}

      html[data-format=couche] #meteo .grandface{left:44px;top:14px}
      html[data-format=debout] #meteo .grandface{left:35px;top:12px}
      html[data-format=couche] #meteo .degres{left:420px;width:451px;top:74px;height:134px;line-height:134px;font-size:172px}
      html[data-format=couche] #meteo .conseil{left:420px;width:451px;top:212px;line-height:32px}
      html[data-format=couche] #meteo .autre{right:20px;top:16px}
      html[data-format=couche] #meteo .moments{left:420px;width:451px;top:258px;gap:9px}
      html[data-format=couche] #meteo .moment,html[data-format=couche] #meteo .moment:first-child:not(.jour){width:106px;height:137px;gap:6px}
      html[data-format=couche] #meteo .g-soleil{left:232px;top:30px}
      html[data-format=couche] #meteo :is(.g-nuage,.g-pluie,.g-neige){left:22px;top:4px}
      html[data-format=couche] #meteo .g-nuit{left:288px;top:80px}

      html[data-format=debout] #meteo .degres{left:0;width:411px;top:452px;height:140px;line-height:140px;font-size:180px}
      html[data-format=debout] #meteo .conseil{left:0;width:411px;top:604px;line-height:32px}
      html[data-format=debout] #meteo .autre{right:20px;top:811px;width:190px}
      html[data-format=debout] #meteo .moments{left:20px;width:371px;top:658px}
      html[data-format=debout] #meteo .moment{width:81px;height:134px;gap:7px}
      html[data-format=debout] #meteo .moment:first-child:not(.jour){width:104px}
      html[data-format=debout] #meteo .moment.jour{width:86px}
      html[data-format=couche] #meteo .moment.jour{width:106px}
      html[data-format=debout] #meteo .g-soleil{left:236px;top:26px}
      html[data-format=debout] #meteo :is(.g-nuage,.g-pluie,.g-neige){left:25px;top:14px}
      html[data-format=debout] #meteo .g-nuit{left:272px;top:44px}
      html[data-format=debout] #meteo .gouttes.devant i,html[data-format=debout] #meteo .flocons.devant i{translate:6vw 0}
      #meteo.net :is(.air,.grand,.nuitee){transition:none}
      html[data-pixels] #meteo .degres{font-size:168px;margin-top:10px}
      html[data-pixels] #meteo .degres.large{font-size:124px}
      /* un thème d'une seule couleur, ou sombre : le ciel ne change que de force, et ses dessins sont d'un ton du fond */
      html:is([data-mono],[data-theme=neon]) #meteo .grand{color:color-mix(in srgb,var(--cf) 45%,var(--c))}
      html:is([data-mono],[data-theme=neon]) #meteo.c-nuit .grand{color:color-mix(in srgb,var(--surnuit) 22%,var(--nuit))}
      html:is([data-mono],[data-theme=neon]) #meteo .air{background:var(--nuit)}
      html:is([data-mono],[data-theme=neon]) #meteo:is(.c-nuage .v-nuage,.c-neige .v-neige){opacity:0}
      html:is([data-mono],[data-theme=neon]) #meteo.c-pluie .v-pluie{opacity:.3}
      html:is([data-mono],[data-theme=neon]) #meteo :is(.gouttes i,.flocons i,.nuitee i){background:var(--vif)}
    `,
    entrer() {
      if (!v) {
        v = T.pixel(T.$('.grandface'), { force: 0.3 });
        const tailles = { soleil: 200, nuage: 360, pluie: 360, nuit: 124, neige: 360, orage: 360 };
        CIELS.forEach(c => T.$('.g-' + c).append(T.dessin(DESSINS[['pluie', 'neige', 'orage'].includes(c) ? 'nuage' : c], tailles[c], 'currentColor')));
        T.$$('.moment').forEach((b, i) => b.onclick = () => { b.classList.remove('entre', 'tourne'); choisir(i); });
        T.$('.grandface').onclick = () => vivre();
        T.$('.autre').onclick = () => {
          if (!C.meteo?.jours.length) return;
          jours = !jours; ici = 0; const n = C.meteo.jours.length; T.$('.autre').textContent = jours ? 'Aujourd’hui' : n > 1 ? n + ' jours' : 'Demain';
          T.$$('.moment').forEach(b => { b.classList.remove('entre', 'tourne'); void b.offsetWidth; if (!T.calme) b.classList.add('tourne'); });
          T.apres(T.calme ? 0 : 180, tuiles); ciel(); rebond(); vivre();
        };
        T.$('.rien form').onsubmit = e => {
          e.preventDefault(); const i = T.$('.rien input'), ville = i.value.trim(); if (!ville) return i.focus();
          if (!T.agir('cmd', { text: 'météo ' + ville })) return T.annoncer('Pixel ne répond pas.');
          i.value = ''; i.blur(); T.$('.rien p').textContent = 'La météo arrive.';
        };
        T.section.classList.toggle('calme', T.calme);
      }
      jours = false; ici = T.moment.tranche || 0;
      T.section.classList.add('net'); dessiner(); void T.section.offsetWidth; T.section.classList.remove('net');
      T.$$('.moment').forEach(b => { b.classList.remove('entre', 'tourne'); void b.offsetWidth; b.classList.add('entre'); });
      rebond(); vivre();
      /* de temps en temps, il recommence ; et l'heure qui tourne change les tuiles */
      T.chaque(500, () => { suivre(); if (!T.calme && C.meteo && Date.now() - dernier > 7500) vivre(); });
    },
    dessins: DESSINS,
  };
};
