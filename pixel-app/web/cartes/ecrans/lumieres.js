/* Lumières : la lumière de l'écran est celle de la maison (les lampes Hue du Pi, pixel/hue.py). Quatre pièces au plus par page
   (toucher : allume ou éteint ; glisser : règle), les autres pages et les ambiances derrière une touche, une touche pour tout,
   et Pixel qui vit dans cette lumière. Le doigt répond tout de suite ; l'état du serveur confirme ou corrige. */
(window.Ecrans ||= {}).lumieres = T => {
  const { $, $$, C } = T;
  const SEUIL = 4;                                                          // en dessous, c'est éteint
  const PAR_PAGE = 4;
  let v = null, dort = false, endormi = 0, humeur = null, page = 0, forme = '', pris = 0, jumelage = '', attendu = 0;
  const doigts = new Map();                                                 // tuile -> le geste en cours
  const voulu = {}, envois = {};                                            // par pièce : ce qu'on a demandé (le temps que le pont le dise), et les envois

  /* ---------- lui ---------- */
  const paume = (at, plus) => ({ at, vers: 'haut', palm: 'avant', doigts: 'ecartee', ...plus });
  T.animations({
    'lumieres-baille': { nom: 'Lumières : il bâille', temps: [
      [0, '~mou', { nod: 0.2, bow: 0.1, curl: -0.5 }, 'yeux:serres', 'bouche:baille'],
      [0.3, { nod: -0.22, bow: -0.14, chest: 0.35, squash: 0.08, curl: 0.2 }, { d: { at: [3, -1.5, 8], vers: [-0.5, 1, 0], palm: 'arriere', doigts: 'ouverte', size: 1.35 }, g: paume([13.5, 9, 2], { doigts: 'poing', size: 1.25 }) }],
      [1.35, '~mou', { nod: 0.26, bow: 0.16, chest: -0.2, squash: -0.07, curl: -0.4 }, 'yeux:fermes', 'bouche:sourire', 'mains:repos'],
      [2.1, null]] },
    'lumieres-sursaut': { nom: 'Lumières : réveil en sursaut', temps: [
      [0, '~clac', { y: 1.6, squash: 0.14, curl: 0.8, jolt: [0, 35] }, 'yeux:enormes', 'bouche:ronde', { mains: paume([14, 4, 2], { size: 1.2 }) }, 'fx:eclats:10'],
      [0.35, '~elastique', { y: 0, squash: -0.1, curl: 0.3 }],
      [0.8, '~vif', { squash: 0, lookX: 0 }, 'yeux:serres', 'bouche:serree', { mains: { at: [5.6, 2.2, 6], vers: [-0.2, 1, 0], palm: 'arriere', doigts: 'poing', size: 1.2 } }],
      [1.45, 'visage:joie', 'mains:repos', { jolt: [0, 25] }],
      [2.1, null]] },
    'lumieres-hop': { nom: 'Lumières : une de plus', temps: [
      [0, '~vif', { squash: -0.12, lookX: 0.9 }, 'visage:joie'],
      [0.14, '~sec', { squash: 0.1, y: 1.8, jolt: [0, 30] }],
      [0.4, '~vif', { y: 0, squash: 0 }],
      [0.95, null]] },
    'lumieres-tiens': { nom: 'Lumières : une de moins', temps: [
      [0, '~vif', { lookX: 1, lookY: -0.3, tip: 0.14, lean: 0.06 }, 'yeux:grands', 'bouche:coin'],
      [0.75, { lookX: 0, lookY: 0, tip: 0, lean: 0 }],
      [1.1, null]] },
    'lumieres-grogne': { nom: 'Lumières : il remue en dormant', temps: [
      [0, '~mou', { lean: 0.13, tip: 0.22, jolt: [0, 20] }, 'yeux:fermes', 'bouche:coin'],
      [0.45, { lean: -0.07, tip: -0.08 }],
      [0.65, 'bouche:sourire', { lean: 0, tip: 0 }],
      [1.3, null]] },
  });
  T.humeurs({ 'lumieres-somnole': { nom: 'Somnole', yeux: 'rect', bouche: 'smile', joues: 0.8, vie: 0.6, eh: 0.42, ew: 1.15, tenue: [{ bow: 0.1, nod: 0.14, curl: -0.4 }, ] } });
  const joue = id => T.calme ? v.repos() : v.joue(id);

  /* ---------- ce qu'on sait de la maison ---------- */
  const pieces = () => C.lumieres;
  /** Ce qu'on montre : ce que dit Pixel, sauf tant que le doigt est là ou qu'il n'a pas encore suivi (le pont arrondit à 1 ou 2 près). */
  function niveau(l) {
    const w = voulu[l.id];
    if (!w) return l.niveau;
    if (!w.tenu && (Math.abs(l.niveau - w.n) <= 2 || Date.now() > w.fin)) { delete voulu[l.id]; return l.niveau; }
    return w.n;
  }
  const allumees = () => pieces().filter(l => niveau(l) > 0).length;
  const moyenne = () => pieces().reduce((a, l) => a + niveau(l), 0) / (pieces().length || 1) / 100;
  const voile = () => !pieces().length ? 0.86 : 0.86 * Math.pow(T.clamp((0.7 - moyenne()) / 0.7, 0, 1), 2.6);      // reste orange longtemps, puis tombe vite : jamais de brun terne
  const info = () => { if (!pieces().length) return ''; const n = allumees(); return n ? `${n} allumée${n > 1 ? 's' : ''}` : 'Tout éteint'; };
  const mot = n => n ? `${n}\u00a0%` : 'Éteinte';
  const ecrit = (e, t) => { if (e.textContent !== t) e.textContent = t; };

  /* ---------- les pages : les pièces par quatre, puis les ambiances par quatre ---------- */
  function pages() {
    const l = [], couper = (liste, sorte) => { for (let i = 0; i < liste.length; i += PAR_PAGE) l.push({ sorte, liste: liste.slice(i, i + PAR_PAGE) }); };
    couper(pieces(), 'pieces'); if (pieces().length) couper(C.scenes, 'scenes');
    return l;
  }
  const laPage = () => { const l = pages(); page = Math.min(page, Math.max(0, l.length - 1)); return l[page]; };

  function peindre() {
    const l = pages(), p = laPage(), vide = !p;
    $$('.tuile').forEach((b, i) => {
      const piece = p?.sorte === 'pieces' ? p.liste[i] : null; b.hidden = !piece; if (!piece) { delete b.dataset.id; return; }
      const n = niveau(piece);
      b.dataset.id = piece.id; ecrit($('.piece', b), piece.nom); b.setAttribute('aria-label', piece.nom);
      $('.niveau', b).style.transform = `translateY(${100 - n}%)`;
      b.classList.toggle('allumee', n > 0);
      ecrit($('.pc', b), `${n}\u00a0%`);
      b.setAttribute('aria-valuenow', n); b.setAttribute('aria-valuetext', mot(n));
    });
    $$('.scene').forEach((b, i) => { const nom = p?.sorte === 'scenes' ? p.liste[i] : null; b.hidden = !nom; ecrit($('span', b), nom || ''); b.dataset.nom = nom || ''; });
    T.section.dataset.n = p?.sorte === 'pieces' ? p.liste.length : '';
    const t = $('.tout'), autre = $('.autre'); t.hidden = vide; autre.hidden = l.length < 2; t.classList.toggle('seul', l.length < 2);
    ecrit(t, allumees() ? 'Tout éteindre' : 'Tout allumer');
    if (l.length > 1) { const s = l[(page + 1) % l.length].sorte; ecrit(autre, s === 'scenes' ? 'Ambiances' : p.sorte === 'scenes' ? 'Les pièces' : 'La suite ▸'); }
    rien(vide);
    const k = voile(); $('.nuit').style.opacity = k.toFixed(3); $$('.sombre').forEach(e => { e.style.opacity = (k * .32).toFixed(3); });
    ombrer(k / 0.86);
  }
  /* aucune lampe : pourquoi, en une phrase, et de quoi y remédier là où c'est possible */
  const relie = () => T.ici === 'pi' || T.ici === 'telephone';
  function rien(vide) {
    $('.vide').hidden = !vide; if (!vide) return;
    const s = C.lampes, phrase = T.ici === 'local' ? 'Les lampes se règlent avec ton Pi.' : jumelage ? jumelage
      : !s ? 'Je cherche les lampes…' : s === 'pont injoignable' ? 'Le pont Hue ne répond pas.' : s === 'ok' || s === 'démo' ? 'Aucune pièce sur le pont Hue.'
      : relie() ? 'Aucune lampe reliée.' : 'Associe le pont Hue sur ton Pi.';
    ecrit($('.vide p'), phrase);
    const b = $('.associer'); b.hidden = !relie() || !s; b.disabled = !!attendu;
  }
  /* son ombre fonce avec la pièce : sur la nuit, une ombre orange ferait une tache */
  function ombrer(d) {
    if (!v) return; const n = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), jour = n(T.ombre()), nuit = [12, 2, 20];
    v.o.ombre = '#' + jour.map((c, i) => Math.round(c + (nuit[i] - c) * d).toString(16).padStart(2, '0')).join('');
    v.o.force = 0.35 + 0.2 * d;
    const m = window.Kit.pixel?.shadow.material; if (m && T.ouvert) { m.color.set(v.o.ombre); m.userData.alpha = v.o.force; }
  }
  function changerHumeur(nom) { if (nom !== humeur) { humeur = nom; v.humeur(nom); } }
  /* après un changement : comment il le vit. geste : ce qu'il joue s'il ne s'endort ni ne se réveille */
  function vivre(geste) {
    const eteint = !pieces().length || !allumees();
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

  /* ---------- ce qu'on demande à Pixel ---------- */
  const pasLa = () => T.annoncer('Pixel ne répond pas.');
  function agir(action, args) {
    if (!T.agir(action, args)) return pasLa(), false;
    if (C.lampes === 'pont injoignable') T.annoncer('Pont Hue injoignable.');
    return true;
  }
  const attendre = (id, n, tenu) => { voulu[id] = { n, tenu, fin: Date.now() + 3000 }; if (!tenu) setTimeout(() => { if (T.ouvert) change(); }, 3100); };
  /* en glissant : 4 envois par seconde au plus, et la dernière valeur toujours (même si on quitte l'écran) */
  function regler(id, n) {
    const e = envois[id] ||= { t: 0, n: null, plus: 0 };
    e.n = n; if (e.plus) return;
    const partir = () => { e.plus = 0; e.t = performance.now(); agir('lights.set', { room: id, bri: e.n }); };
    const reste = 260 - (performance.now() - e.t);
    if (reste <= 0) partir(); else e.plus = setTimeout(partir, reste);
  }
  /** Allume ou éteint ; l'intensité d'avant revient (le pont la garde). */
  function mettre(piece, allume) {
    if (!agir('lights.set', { room: piece.id, on: allume })) return false;
    attendre(piece.id, allume ? piece.avant : 0); return true;
  }
  const trouver = b => pieces().find(l => l.id === b.dataset.id);

  function basculer(b) {
    const piece = trouver(b); if (!piece) return;
    const allume = !niveau(piece);
    if (!mettre(piece, allume)) return;
    peindre(); vivre(allume ? 'lumieres-hop' : 'lumieres-tiens'); T.infos();
  }

  /* ---------- le doigt sur une tuile ---------- */
  function poser(b, e) {
    const piece = trouver(b); if (e.button > 0 || doigts.has(b) || !piece) return;
    try { b.setPointerCapture(e.pointerId); } catch { /* le doigt est déjà parti */ }
    b.classList.remove('entre');
    doigts.set(b, { id: e.pointerId, piece: piece.id, x: e.clientX, y: e.clientY, n: niveau(piece), tire: false });
  }
  function tirer(b, e) {
    const d = doigts.get(b); if (!d || d.id !== e.pointerId) return;
    if (!d.tire) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) <= 10) return;
      d.tire = true; b.classList.add('tire', 'vu'); T.section.classList.add('direct');
    }
    let n = Math.round(T.clamp(d.n + (d.y - e.clientY) / b.offsetHeight * 100, 0, 100)); if (n < SEUIL) n = 0;
    if (voulu[d.piece]?.n === n) return;
    attendre(d.piece, n, true); regler(d.piece, n); change();
  }
  function lacher(b, e) {
    const d = doigts.get(b); if (!d || (e && d.id !== e.pointerId)) return;
    doigts.delete(b); b.classList.remove('tire', 'vu');
    if (![...doigts.values()].some(x => x.tire)) T.section.classList.remove('direct');
    if (!d.tire) { if (e && e.type === 'pointerup') basculer(b); return; }
    if (voulu[d.piece]) attendre(d.piece, voulu[d.piece].n);
    change();
  }
  const montrer = [];
  function touches(b, i, e) {
    const piece = trouver(b); if (!piece) return;
    const n = niveau(piece), k = { ArrowUp: n + 10, ArrowRight: n + 10, ArrowDown: n - 10, ArrowLeft: n - 10, PageUp: n + 25, PageDown: n - 25, Home: 0, End: 100 }[e.key];
    if (k === undefined) return; e.preventDefault();
    const m = T.clamp(k, 0, 100) < SEUIL ? 0 : T.clamp(k, 0, 100);
    attendre(piece.id, m); regler(piece.id, m); change();
    const tour = montrer[i] = (montrer[i] || 0) + 1; b.classList.add('vu'); T.apres(1100, () => { if (tour === montrer[i] && !doigts.has(b)) b.classList.remove('vu'); });
  }
  function tout() {
    const allume = !allumees();
    if (!agir('lights.set', { room: '*', on: allume })) return;
    pieces().forEach(l => attendre(l.id, allume ? l.avant : 0));
    peindre(); vivre('lumieres-hop'); T.infos();
  }
  function ambiance(b) {
    if (!b.dataset.nom || !agir('lights.scene', { name: b.dataset.nom })) return;
    Object.keys(voulu).forEach(k => delete voulu[k]);
    b.classList.add('choisie'); T.apres(1200, () => b.classList.remove('choisie')); joue('lumieres-hop');
  }
  function associer() {
    if (!agir('lights.pair')) return;
    attendu = setTimeout(() => { attendu = 0; jumelage = ''; peindre(); }, 45000); jumelage = 'Je cherche le pont Hue…'; peindre(); joue('lumieres-tiens');
  }
  /* ce que le serveur dit pendant qu'on associe (hue.py, pair) */
  const REPONSES = [[/APPUIE/, 'Appuie sur le bouton du pont Hue.', false], [/ASSOCIÉ/, 'Pont Hue associé !', true], [/NON PRESSÉ/, 'Bouton pas pressé : réessaie.', true], [/INTROUVABLE/, 'Pont Hue introuvable.', true], [/DÉMO/, 'En démo, il n’y a pas de pont Hue.', true]];
  T.ecoute(['toast'], S => {
    if (!attendu || !S.toast) return; const r = REPONSES.find(([re]) => re.test(S.toast.msg)); if (!r) return;
    jumelage = r[1]; if (T.ouvert) pris = S.toast.id;
    if (r[2]) { clearTimeout(attendu); attendu = 0; }
    if (T.ouvert) { peindre(); if (!pieces().length) return; T.annoncer(r[1]); }
  });
  /* la maison change (le téléphone, le Stream Deck, le pont) : seulement ce qui bouge */
  T.ecoute(['lights'], () => {
    T.infos(); if (!T.ouvert || !v) return;
    const avant = forme, n = allumees(); forme = dire();
    peindre(); if (avant !== forme) vivre(); else if (n !== allumees()) vivre();
  });
  const dire = () => JSON.stringify([pieces().map(l => [l.id, niveau(l) > 0]), C.scenes]);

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
      ${[0, 1, 2, 3].map(i => `<button class="touche tuile" role="slider" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100" style="--x:${i % 2};--y:${i / 2 | 0};--i:${i}" hidden>
        <span class="sombre"></span><span class="niveau"></span><span class="haut"><span class="lampe on"></span><span class="lampe off"></span><b class="pc"></b></span><span class="piece"></span></button>`).join('')}
      ${[0, 1, 2, 3].map(i => `<button class="touche scene" style="--x:${i % 2};--y:${i / 2 | 0};--i:${i}" hidden><span></span></button>`).join('')}
      <div class="vide" hidden><p></p><button class="touche associer">Associer</button></div>
      <button class="touche tout" hidden></button><button class="touche autre" hidden></button>`,
    css: `
      #lumieres .nuit{position:absolute;inset:var(--partout);background:var(--nuit);opacity:0;pointer-events:none;transition:opacity .5s}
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
      #lumieres .piece{position:absolute;left:10px;right:10px;overflow:hidden;text-overflow:ellipsis;bottom:18px;font-size:var(--g);font-weight:700;line-height:1.2;white-space:nowrap}
      #lumieres [hidden]{display:none}
      #lumieres .tout,#lumieres .autre{position:absolute;left:392px;top:396px;width:181px;height:64px;font-size:var(--p);font-weight:700;white-space:nowrap}
      #lumieres .autre{left:587px}
      #lumieres .tout.seul{width:376px;font-size:var(--g)}
      #lumieres .scene{position:absolute;left:calc(392px + var(--x)*195px);top:calc(28px + var(--y)*184px);width:181px;height:170px;padding:0 10px;font-size:var(--g);font-weight:700;line-height:1.15;overflow:hidden;overflow-wrap:anywhere}
      #lumieres .scene.choisie{background:var(--encre);color:var(--c)}
      #lumieres[data-n="1"] .tuile,#lumieres[data-n="2"] .tuile{height:354px}
      #lumieres[data-n="1"] .tuile{width:376px}
      #lumieres[data-n="1"] .haut,#lumieres[data-n="2"] .haut{top:100px}
      html[data-format][data-format] #lumieres[data-n="1"] .haut,html[data-format][data-format] #lumieres[data-n="2"] .haut{top:90px}
      #lumieres .vide{position:absolute;left:392px;width:376px;top:130px;display:flex;flex-direction:column;align-items:center;gap:28px;text-align:center}
      #lumieres .vide p{margin:0;font-size:var(--g);font-weight:700;line-height:1.3;color:var(--surnuit)}
      #lumieres .associer{width:220px;height:64px;font-size:var(--g);font-weight:700}
      #lumieres .associer:disabled{opacity:.5}
      html[data-format=couche] #lumieres .tuile{left:calc(421px + var(--x)*232px);top:calc(16px + var(--y)*158px);width:218px;height:146px}
      html[data-format=couche] #lumieres .haut{top:16px;height:72px}
      html[data-format=couche] #lumieres .piece{bottom:14px}
      html[data-format=couche] #lumieres .tout,html[data-format=couche] #lumieres .autre{left:421px;top:332px;width:218px;height:62px}
      html[data-format=couche] #lumieres .autre{left:653px}
      html[data-format=couche] #lumieres .tout.seul{width:450px}
      html[data-format=couche] #lumieres .scene{left:calc(421px + var(--x)*232px);top:calc(16px + var(--y)*158px);width:218px;height:146px}
      html[data-format=couche][data-format] #lumieres[data-n="1"] .tuile,html[data-format=couche][data-format] #lumieres[data-n="2"] .tuile{height:304px}
      html[data-format=couche][data-format] #lumieres[data-n="1"] .tuile{width:450px}
      html[data-format=couche] #lumieres .vide{left:421px;width:450px;top:110px}
      html[data-format=debout] #lumieres .grandface{left:40px;top:4px;width:330px;height:412px}
      html[data-format=debout] #lumieres .tuile{left:calc(20px + var(--x)*192.5px);top:calc(420px + var(--y)*150px);width:178.5px;height:138px}
      html[data-format=debout] #lumieres .haut{top:12px;height:70px}
      html[data-format=debout] #lumieres .piece{bottom:14px}
      html[data-format=debout] #lumieres .tout,html[data-format=debout] #lumieres .autre{left:20px;top:726px;width:178.5px;height:64px}
      html[data-format=debout] #lumieres .autre{left:212.5px}
      html[data-format=debout] #lumieres .tout.seul{width:371px}
      html[data-format=debout] #lumieres .scene{left:calc(20px + var(--x)*192.5px);top:calc(420px + var(--y)*150px);width:178.5px;height:138px}
      html[data-format=debout][data-format] #lumieres[data-n="1"] .tuile,html[data-format=debout][data-format] #lumieres[data-n="2"] .tuile{height:288px}
      html[data-format=debout][data-format] #lumieres[data-n="1"] .tuile{width:371px}
      html[data-format=debout] #lumieres .vide{left:20px;width:371px;top:470px}
    `,
    entrer() {
      doigts.clear(); T.section.classList.remove('direct'); T.section.classList.add('net'); page = 0; if (!attendu) jumelage = '';
      if (!v) {
        v = T.pixel($('.grandface'));
        $$('.tuile').forEach((b, i) => {
          $('.lampe.on', b).append(T.dessin(ALLUMEE, 72)); $('.lampe.off', b).append(T.dessin(ETEINTE, 72));
          b.onpointerdown = e => poser(b, e); b.onpointermove = e => tirer(b, e);
          b.onpointerup = b.onpointercancel = b.onlostpointercapture = e => lacher(b, e);
          b.onkeydown = e => touches(b, i, e);
          b.onclick = e => { if (e.detail === 0) basculer(b); };
          b.oncontextmenu = e => e.preventDefault();
        });
        $('.tout').onclick = tout;
        $('.autre').onclick = () => { page = (page + 1) % pages().length; doigts.clear(); peindre(); $$('.tuile, .scene').forEach(b => { b.classList.remove('entre'); void b.offsetWidth; b.classList.add('entre'); }); };
        $$('.scene').forEach(b => b.onclick = () => ambiance(b));
        $('.associer').onclick = associer;
        $('.grandface').onclick = () => joue(dort ? 'lumieres-grogne' : 'rire');
      }
      $$('.tuile, .scene').forEach(b => { b.classList.remove('tire', 'vu', 'choisie'); b.classList.add('entre'); });
      $('.ciel').classList.toggle('vit', !T.calme);
      format(); peindre(); forme = dire();
      /* rouvert dans le noir : il dort déjà */
      dort = !pieces().length || !allumees(); endormi = 0; humeur = dort ? 'dodo' : moyenne() < 0.2 ? 'lumieres-somnole' : null;
      v.humeur(humeur); $('.ciel').classList.toggle('on', dort);
      if (dort) v.repos(); else joue('salut');
      void T.section.offsetWidth; T.section.classList.remove('net');
    },
    /* parti au milieu d'un geste : le réglage reste, et tout est rangé */
    sortir() {
      $$('.tuile').forEach(b => lacher(b)); $('.ciel').classList.remove('on');
    },
    format,
    theme: peindre,
    info,
    /** La phrase du pont est déjà dans l'écran : pas la peine de l'annoncer en haut (aller.js). */
    prend: t => pris === t.id,
  };
};
