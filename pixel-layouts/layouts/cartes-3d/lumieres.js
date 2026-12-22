/* Lumières : la lumière de l'écran est celle de la maison. Quatre tuiles (toucher : allume ou éteint ; glisser : règle),
   une touche pour tout, et Pixel qui vit dans cette lumière. */
(window.Ecrans ||= {}).lumieres = T => {
  const { $, $$, C } = T;
  const SEUIL = 4;                                                          // en dessous, c'est éteint
  const niveaux = C.lumieres.map(l => l.niveau), memo = niveaux.map(n => n || 70);      // gardés d'une visite à l'autre
  let v = null, dort = false, endormi = 0, humeur = null;
  const doigts = new Map();                                                 // tuile -> le geste en cours

  /* ---------- lui ---------- */
  const paume = (at, plus) => ({ at, vers: 'haut', palm: 'avant', doigts: 'ecartee', ...plus });
  T.animations({
    'lumieres-baille': { nom: 'Lumières : il bâille', temps: [
      [0, '~mou', { nod: 0.2, bow: 0.1, curl: -0.5 }, 'yeux:mefiants', 'bouche:serree'],
      [0.3, { nod: -0.22, bow: -0.14, chest: 0.35, squash: 0.08, curl: 0.2 }, 'yeux:serres', 'bouche:baille', { d: { at: [3, -1.5, 8], vers: [-0.5, 1, 0], palm: 'arriere', doigts: 'ouverte', size: 1.35 }, g: paume([13.5, 9, 2], { doigts: 'poing', size: 1.25 }) }],
      [1.35, '~mou', { nod: 0.26, bow: 0.16, chest: -0.2, squash: -0.07, curl: -0.4 }, 'yeux:fermes', 'bouche:sourire', 'mains:repos'],
      [2.1, null]] },
    'lumieres-sursaut': { nom: 'Lumières : réveil en sursaut', temps: [
      [0, '~clac', { y: 1.6, squash: 0.14, curl: 0.8, jolt: [0, 35] }, 'yeux:enormes', 'bouche:ronde', { mains: paume([14, 4, 2], { size: 1.2 }) }, 'fx:eclats:10'],
      [0.35, '~elastique', { y: 0, squash: -0.1, curl: 0.3 }],
      [0.8, '~vif', { squash: 0, lookX: 0 }, 'yeux:serres', 'bouche:serree', { mains: { at: [5.6, 2.2, 6], vers: [-0.2, 1, 0], palm: 'arriere', doigts: 'poing', size: 1.2 } }],
      [1.45, 'visage:joie', 'mains:repos', { jolt: [0, 25] }],
      [2.1, null]] },
    'lumieres-hop': { nom: 'Lumières : une de plus', temps: [
      [0, '~vif', { squash: -0.12, lookX: 0.9 }, 'visage:doux'],
      [0.14, '~sec', { squash: 0.1, y: 1.8, jolt: [0, 30] }, 'visage:joie'],
      [0.4, '~vif', { y: 0, squash: 0 }],
      [0.95, null]] },
    'lumieres-tiens': { nom: 'Lumières : une de moins', temps: [
      [0, '~vif', { lookX: 1, lookY: -0.3, tip: 0.14, lean: 0.06 }, 'yeux:grands', 'bouche:coin'],
      [0.75, { lookX: 0, lookY: 0, tip: 0, lean: 0 }],
      [1.1, null]] },
    'lumieres-grogne': { nom: 'Lumières : il remue en dormant', temps: [
      [0, '~mou', { lean: 0.13, tip: 0.22, jolt: [0, 20] }, 'yeux:fermes', 'bouche:coin'],
      [0.45, { lean: -0.07, tip: -0.08 }, 'bouche:ronde'],
      [0.9, 'bouche:sourire', { lean: 0, tip: 0 }],
      [1.3, null]] },
  });
  T.humeurs({ 'lumieres-somnole': { nom: 'Somnole', yeux: 'rect', bouche: 'smile', joues: 0.8, vie: 0.6, eh: 0.42, ew: 1.15, tenue: [{ bow: 0.1, nod: 0.14, curl: -0.4 }, ] } });
  const joue = id => T.calme ? v.repos() : v.joue(id);

  /* ---------- ce qu'on sait de la maison ---------- */
  const allumees = () => niveaux.filter(n => n > 0).length;
  const moyenne = () => niveaux.reduce((a, n) => a + n, 0) / niveaux.length / 100;
  const voile = () => 0.86 * Math.pow(T.clamp((0.7 - moyenne()) / 0.7, 0, 1), 2.6);      // reste orange longtemps, puis tombe vite : jamais de brun terne
  const info = () => { const n = allumees(); return n ? `${n} allumée${n > 1 ? 's' : ''}` : 'Éteintes'; };
  const mot = n => n ? `${n}\u00a0%` : 'Éteinte';

  function peindre() {
    $$('.tuile').forEach((b, i) => {
      const n = niveaux[i];
      $('.niveau', b).style.transform = `translateY(${100 - n}%)`;
      b.classList.toggle('allumee', n > 0);
      $('.pc', b).textContent = `${n}\u00a0%`;
      b.setAttribute('aria-valuenow', n); b.setAttribute('aria-valuetext', mot(n));
    });
    const k = voile(); $('.nuit').style.opacity = k.toFixed(3); $$('.sombre').forEach(e => { e.style.opacity = (k * .32).toFixed(3); });
    const texte = allumees() ? 'Tout éteindre' : 'Tout allumer', t = $('.tout'); if (t.textContent !== texte) t.textContent = texte;
    ombrer(k / 0.86);
  }
  /* son ombre fonce avec la pièce : sur la nuit, une ombre orange ferait une tache */
  function ombrer(d) {
    if (!v) return; const n = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), jour = n(T.ombre()), nuit = [12, 2, 20];
    v.o.ombre = '#' + jour.map((c, i) => Math.round(c + (nuit[i] - c) * d).toString(16).padStart(2, '0')).join('');
    v.o.force = 0.35 + 0.2 * d;
    const m = window.Kit.pixel?.shadow.material; if (m && T.section.classList.contains('on')) { m.color.set(v.o.ombre); m.userData.alpha = v.o.force; }
  }
  function changerHumeur(nom) { if (nom !== humeur) { humeur = nom; v.humeur(nom); } }
  /* après un changement : comment il le vit. geste : ce qu'il joue s'il ne s'endort ni ne se réveille */
  function vivre(geste) {
    const eteint = !allumees();
    $('.ciel').classList.toggle('on', eteint && !doigts.size);
    if (eteint) {
      if (dort || doigts.size) return;                                      // le doigt peut encore remonter
      dort = true; endormi = Date.now() + (T.calme ? 0 : 2200); changerHumeur('dodo'); joue('lumieres-baille');
      return;
    }
    changerHumeur(moyenne() < 0.2 ? 'lumieres-somnole' : null);
    if (dort) { dort = false; joue(Date.now() > endormi ? 'lumieres-sursaut' : 'lumieres-hop'); } else if (geste) joue(geste);
  }
  function change() { peindre(); vivre(); T.infos(); }

  function basculer(i) {
    const allume = !niveaux[i];
    if (allume) niveaux[i] = memo[i]; else { memo[i] = niveaux[i]; niveaux[i] = 0; }
    peindre(); vivre(allume ? 'lumieres-hop' : 'lumieres-tiens'); T.infos();
  }

  /* ---------- le doigt sur une tuile ---------- */
  function poser(b, i, e) {
    if (e.button > 0 || doigts.has(b)) return;
    try { b.setPointerCapture(e.pointerId); } catch { /* le doigt est déjà parti */ }
    b.classList.remove('entre');
    doigts.set(b, { id: e.pointerId, x: e.clientX, y: e.clientY, n: niveaux[i], tire: false });
  }
  function tirer(b, i, e) {
    const d = doigts.get(b); if (!d || d.id !== e.pointerId) return;
    if (!d.tire) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) <= 10) return;
      d.tire = true; b.classList.add('tire', 'vu'); T.section.classList.add('direct');
    }
    const n = Math.round(T.clamp(d.n + (d.y - e.clientY) / b.offsetHeight * 100, 0, 100));
    if (n === niveaux[i]) return;
    niveaux[i] = n; change();
  }
  function lacher(b, i, e) {
    const d = doigts.get(b); if (!d || (e && d.id !== e.pointerId)) return;
    doigts.delete(b); b.classList.remove('tire', 'vu');
    if (![...doigts.values()].some(x => x.tire)) T.section.classList.remove('direct');
    if (!d.tire) { if (e && e.type === 'pointerup') basculer(i); return; }
    if (niveaux[i] < SEUIL) { niveaux[i] = 0; if (d.n) memo[i] = d.n; } else memo[i] = niveaux[i];
    change();
  }
  const montrer = [];
  function touches(b, i, e) {
    const n = niveaux[i], k = { ArrowUp: n + 10, ArrowRight: n + 10, ArrowDown: n - 10, ArrowLeft: n - 10, PageUp: n + 25, PageDown: n - 25, Home: 0, End: 100 }[e.key];
    if (k === undefined) return; e.preventDefault();
    const m = T.clamp(k, 0, 100) < SEUIL ? 0 : T.clamp(k, 0, 100);
    if (m) memo[i] = m; else if (n) memo[i] = n;
    niveaux[i] = m; change();
    const tour = montrer[i] = (montrer[i] || 0) + 1; b.classList.add('vu'); T.apres(1100, () => { if (tour === montrer[i] && !doigts.has(b)) b.classList.remove('vu'); });
  }

  /* ---------- les dessins ---------- */
  const ALLUMEE = [
    '.......##.......',
    '.......##.......',
    '..##........##..',
    '...##.####.##...',
    '.....######.....',
    '....########....',
    '##..########..##',
    '##..########..##',
    '....########....',
    '.....######.....',
    '......####......',
    '................',
    '......####......',
    '................',
    '......####......',
    '.......##.......'];
  const ETEINTE = [
    '................',
    '................',
    '................',
    '......####......',
    '.....#....#.....',
    '....#......#....',
    '....#......#....',
    '....#......#....',
    '....#......#....',
    '.....#....#.....',
    '......#..#......',
    '................',
    '......####......',
    '................',
    '......####......',
    '.......##.......'];
  /* les étoiles : [x, y, côté] en pixels de l'écran, loin de ce qui se touche */
  const CIEL = {
    pi: [[206, 40, 6], [330, 112, 8], [46, 148, 5], [22, 318, 7], [344, 292, 5], [784, 118, 5], [300, 456, 4], [600, 466, 5]],
    couche: [[212, 34, 6], [352, 92, 8], [40, 128, 5], [28, 290, 7], [382, 258, 5], [880, 160, 4], [396, 22, 5]],
    debout: [[226, 34, 6], [356, 82, 8], [34, 146, 5], [24, 318, 7], [382, 286, 5], [300, 16, 4], [220, 798, 5], [364, 866, 6]],
  };
  const format = () => $$('.ciel i').forEach((e, i) => { const s = CIEL[T.fmt()][i]; e.style.cssText = s ? `left:${s[0]}px;top:${s[1]}px;width:${s[2]}px;height:${s[2]}px;--i:${i}` : 'display:none'; });

  return {
    html: `<div class="nuit"></div><div class="ciel" aria-hidden="true">${'<i></i>'.repeat(8)}</div>
      <button class="grandface" aria-label="Pixel"></button>
      ${C.lumieres.map((l, i) => `<button class="touche tuile" role="slider" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100" aria-label="${l.nom}" style="--x:${i % 2};--y:${i / 2 | 0};--i:${i}">
        <span class="sombre"></span><span class="niveau"></span><span class="haut"><span class="lampe on"></span><span class="lampe off"></span><b class="pc"></b></span><span class="piece">${l.nom}</span></button>`).join('')}
      <button class="touche tout"></button>`,
    css: `
      #lumieres .nuit{position:absolute;inset:0;background:var(--nuit);opacity:0;pointer-events:none;transition:opacity .5s}
      #lumieres.direct .nuit{transition:none}
      #lumieres .ciel{position:absolute;inset:0;pointer-events:none;opacity:0;visibility:hidden;transition:opacity .3s,visibility .3s}
      #lumieres .ciel.on{opacity:1;visibility:visible;transition:opacity 1.2s 1s}
      #lumieres .ciel i{position:absolute;background:var(--surnuit);opacity:.6}
      #lumieres .ciel.on.vit i{animation:lumieres-scintille 2.8s ease-in-out infinite alternate;animation-delay:calc(var(--i)*-.73s)}
      @keyframes lumieres-scintille{from{opacity:.2}to{opacity:.8}}
      /* éteinte : elle s'assombrit un peu avec la pièce ; allumée : ce qui reste à remplir est pâle */
      #lumieres .sombre{position:absolute;inset:0;background:var(--nuit);opacity:0;transition:opacity .5s}
      #lumieres .allumee .sombre{visibility:hidden}
      #lumieres .tuile.allumee{background:color-mix(in srgb,var(--c) 36%,var(--ivoire))}
      #lumieres button:focus-visible{outline-color:var(--ivoire)}
      #lumieres .grandface:focus-visible{outline-offset:-24px;border-radius:40px}
      #lumieres .tuile{position:absolute;left:calc(392px + var(--x)*195px);top:calc(28px + var(--y)*184px);width:181px;height:170px;overflow:hidden;background:var(--cf);border-radius:26px;isolation:isolate}
      #lumieres .tuile.tire{transform:none}
      #lumieres .niveau{position:absolute;inset:0;background:var(--ivoire);transition:transform .45s var(--ressort)}
      #lumieres .niveau::after{content:'';position:absolute;left:0;right:0;top:100%;height:40px;background:inherit}
      #lumieres .tire .niveau,#lumieres.net .niveau{transition:none}
      #lumieres .haut{position:absolute;left:0;right:0;top:22px;height:80px}
      #lumieres .lampe,#lumieres .lampe>span{position:absolute;left:50%;top:50%;translate:-50% -50%}
      #lumieres .lampe{inset:0;left:0;top:0;translate:none;transition:opacity .15s,transform .35s var(--ressort)}
      #lumieres .lampe.on,#lumieres .allumee .lampe.off{opacity:0;transform:scale(.6)}
      #lumieres .allumee .lampe.on{opacity:1;transform:none}
      #lumieres .pc{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:56px;font-weight:900;letter-spacing:-2px;white-space:nowrap;opacity:0}
      #lumieres .tuile.vu .lampe{opacity:0}
      #lumieres .tuile.vu .pc{opacity:1}
      #lumieres .piece{position:absolute;left:0;right:0;bottom:18px;font-size:var(--g);font-weight:700;line-height:1.2;white-space:nowrap}
      #lumieres .tout{position:absolute;left:392px;top:396px;width:376px;height:64px;font-size:var(--g);font-weight:700;white-space:nowrap}
      html[data-format=couche] #lumieres .tuile{left:calc(421px + var(--x)*232px);top:calc(16px + var(--y)*158px);width:218px;height:146px}
      html[data-format=couche] #lumieres .haut{top:16px;height:72px}
      html[data-format=couche] #lumieres .piece{bottom:14px}
      html[data-format=couche] #lumieres .tout{left:421px;top:332px;width:450px;height:62px}
      html[data-format=debout] #lumieres .grandface{left:40px;top:4px;width:330px;height:412px}
      html[data-format=debout] #lumieres .tuile{left:calc(20px + var(--x)*192.5px);top:calc(420px + var(--y)*150px);width:178.5px;height:138px}
      html[data-format=debout] #lumieres .haut{top:12px;height:70px}
      html[data-format=debout] #lumieres .piece{bottom:14px}
      html[data-format=debout] #lumieres .tout{left:20px;top:726px;width:371px;height:64px}
    `,
    entrer() {
      doigts.clear(); T.section.classList.remove('direct'); T.section.classList.add('net');
      if (!v) {
        v = T.pixel($('.grandface'));
        $$('.tuile').forEach((b, i) => {
          $('.lampe.on', b).append(T.dessin(ALLUMEE, 72)); $('.lampe.off', b).append(T.dessin(ETEINTE, 72));
          b.onpointerdown = e => poser(b, i, e); b.onpointermove = e => tirer(b, i, e);
          b.onpointerup = b.onpointercancel = b.onlostpointercapture = e => lacher(b, i, e);
          b.onkeydown = e => touches(b, i, e);
          b.onclick = e => { if (e.detail === 0) basculer(i); };
          b.oncontextmenu = e => e.preventDefault();
        });
        $('.tout').onclick = () => {
          const eteindre = allumees() > 0;
          niveaux.forEach((n, i) => { if (eteindre) { if (n) memo[i] = n; niveaux[i] = 0; } else niveaux[i] = memo[i]; });
          peindre(); vivre('lumieres-hop'); T.infos();
        };
        $('.grandface').onclick = () => joue(dort ? 'lumieres-grogne' : 'rire');
      }
      $$('.tuile').forEach(b => { b.classList.remove('tire', 'vu'); b.classList.add('entre'); });
      $('.ciel').classList.toggle('vit', !T.calme);
      format(); peindre();
      /* rouvert dans le noir : il dort déjà */
      dort = !allumees(); endormi = 0; humeur = dort ? 'dodo' : moyenne() < 0.2 ? 'lumieres-somnole' : null;
      v.humeur(humeur); $('.ciel').classList.toggle('on', dort);
      if (dort) v.repos(); else joue('salut');
      void T.section.offsetWidth; T.section.classList.remove('net');
    },
    /* parti au milieu d'un geste : le réglage reste, et tout est rangé */
    sortir() {
      $$('.tuile').forEach((b, i) => lacher(b, i)); $('.ciel').classList.remove('on');
    },
    format,
    theme: peindre,
    info,
  };
};
