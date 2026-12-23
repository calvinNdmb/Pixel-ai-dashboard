/* Réglages : la lumière et le son se tirent du doigt, et Pixel les vit ; quatre touches ouvrent le reste (thème, Wi-Fi, téléphone, éteindre).
   On y entre par la petite carte à la roue, en haut du menu. « Retour » remonte d'un cran. */
(window.Ecrans ||= {}).reglages = T => {
  const { $, $$ } = T;
  const etat = { lumiere: 100, son: 60 }, MINI = { lumiere: 30, son: 0 };     // 30 % : le plus bas que Pixel accepte (sys.bright)
  const pi = T.ici === 'pi', local = T.ici === 'local', dansAppli = local || T.ici === 'telephone';
  let v = null, vue = 'tout', essai = 0, voile = null, page = 0, saisie = null, dessine = '', suivi = null;
  const tenu = {}, attente = {};        // la barre sous le doigt ; la valeur envoyée que Pixel n'a pas encore confirmée
  const PERDU = () => T.annoncer('Pixel ne répond pas.');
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
  const LUNE = ['................', '......####......', '....####........', '...###..........', '..####..........', '..###...........', '.####...........', '.####...........', '.#####..........', '.######.........', '..#######....##.', '..############..', '...##########...', '....########....', '......####......', '................'];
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
  const ARRIVE = [VIDE, ...Array(5).fill('.......##.......'), '...##..##..##...', '...###.##.###...', '....########....', '.....######.....', '......####......', '.......##.......', '.##..........##.', '.##..........##.', '.##############.', '.##############.'];
  /** Plusieurs dessins l'un sur l'autre : chacun s'allume à part. */
  function pile(taille, parts, encre) {
    const e = document.createElement('span'); e.style.cssText = `position:relative;display:block;flex:none;width:${taille}px;height:${taille}px`;
    for (const [nom, l] of Object.entries(parts)) { const d = T.dessin(l, taille, encre); d.style.position = 'absolute'; d.style.inset = 0; d.classList.add(nom); e.append(d); } return e;
  }
  const signal = (force, taille) => { const e = pile(taille, { s1: POINT, s2: ARC1, s3: ARC2 }, 'currentColor'); e.classList.add('signal'); e.dataset.force = force; return e; };

  /* ---------- le son : une note par cran, plus aiguë quand on monte ---------- */
  const note = n => T.son.note(330 * 2 ** (n / 60), { volume: n });

  /* ---------- la lumière : le Pi baisse son rétroéclairage ; s'il ne peut pas (hw_bright faux), un voile noir fixe fait pareil ---------- */
  const penombre = document.createElement('div'); penombre.className = 'penombre'; document.body.append(penombre);
  function voiler() { const s = T.S.sys, b = attente.lumiere ? attente.lumiere.n / 100 : s.bright ?? 1; /* Nuit est déjà presque noir : par-dessus, à peine, sinon l'heure ne se lit plus */
    penombre.style.opacity = pi && !s.hw_bright ? Math.min(Math.max(0, 1 - b), document.querySelector('#nuit.on[data-vue=dort]') ? .25 : 1).toFixed(2) : 0; }
  /* ce que Pixel dit : sans toucher à la barre qu'on tient, ni remettre l'ancienne valeur juste après un envoi */
  function relire() {
    const lu = { lumiere: Math.round((T.S.sys.bright ?? 1) * 100), son: T.S.cartes.son ?? 60 }; let change = false;
    for (const q in lu) { const a = attente[q]; if (a && (lu[q] === a.n || Date.now() - a.t > 2500)) delete attente[q]; if (tenu[q] || attente[q] || etat[q] === lu[q]) continue; etat[q] = lu[q]; change = true; if (q === 'son') T.son.volume = lu[q]; }
    if (change) peindre(); voiler();
  }
  function envoyer(q) {
    const n = etat[q]; attente[q] = { n, t: Date.now() };
    if (!(q === 'son' ? T.agir('cartes.regle', { son: n }) : T.agir('sys.bright', { to: n / 100 }))) { delete attente[q]; PERDU(); relire(); return; }
    setTimeout(relire, 2600);
  }

  /* ---------- les deux barres ---------- */
  const zone = (quoi, n) => quoi === 'son' ? (n === 0 ? 'chut' : n > 90 ? 'fort' : 'notes') : (n <= 40 ? 'sombre' : n > 95 ? 'ebloui' : '');
  function peindre() {
    $$('.barre').forEach(b => {
      const q = b.dataset.quoi, n = etat[q]; b.style.setProperty('--vide', 100 - n + '%'); b.setAttribute('aria-valuenow', n); b.setAttribute('aria-valuetext', n ? n + '\u00a0%' : 'Coupé');
      b.dataset.cran = n === 0 ? 0 : n <= 50 ? 1 : 2;
    });
  }
  let dernierEnvoi = 0;
  function regler(quoi, n) {
    n = Math.round(T.clamp(n, MINI[quoi], 100)); if (quoi === 'son' && n < 5) n = 0; if (n > 97) n = 100; const avant = etat[quoi]; if (n === avant) return;
    etat[quoi] = n; peindre(); if (quoi === 'son') { T.son.volume = n; if (Math.round(n / 10) !== Math.round(avant / 10)) note(n); }
    else { attente.lumiere = { n, t: Date.now() }; voiler(); if (Date.now() - dernierEnvoi > 150) { dernierEnvoi = Date.now(); T.agir('sys.bright', { to: n / 100 }); } }
    const z = zone(quoi, n); if (z && z !== zone(quoi, avant)) joue('reglages-' + z);
  }
  function barre(b) {
    const q = b.dataset.quoi; let doigt = null, d0 = 0;
    const lire = e => { const r = b.getBoundingClientRect(); return (e.clientX - r.left - 14) / (r.width - 28) * 100; };
    b.onpointerdown = e => { if (e.button > 0 || doigt !== null) return; doigt = e.pointerId; tenu[q] = true; d0 = etat[q]; try { b.setPointerCapture(doigt); } catch { /* le doigt est déjà parti */ } b.classList.remove('entre'); regler(q, lire(e)); };
    b.onpointermove = e => { if (e.pointerId === doigt) { b.classList.add('tire'); regler(q, lire(e)); } };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = e => { if (e.pointerId !== doigt) return; doigt = null; tenu[q] = false; b.classList.remove('tire'); if (etat[q] !== d0) envoyer(q); if (q === 'son' && etat.son !== d0 && zone(q, etat.son) === 'notes' && zone(q, d0) === 'notes') joue('reglages-notes'); };
    b.onkeydown = e => { const n = etat[q], k = { ArrowRight: n + 10, ArrowUp: n + 10, ArrowLeft: n - 10, ArrowDown: n - 10, Home: 0, End: 100 }[e.key]; if (k === undefined) return; e.preventDefault(); regler(q, k); if (etat[q] !== n) envoyer(q); };
  }

  /* ---------- ce qu'il y a derrière les quatre touches ---------- */
  const VUES = {
    tout() { v.humeur(null); },
    theme(z) { const r = document.createElement('div'); r.className = 'rangee'; T.themes.forEach((id, i) => { const b = T.tuileTheme(id, v); b.classList.add('touche', 'plat', 'entre'); b.style.cssText = `--i:${i};--x:${i % 3};--y:${i / 3 | 0}`; r.append(b); }); const q = document.createElement('div'), a = document.createElement('button'); q.className = 'bourse'; a.className = 'achat non'; z.append(q, r, a); T.boutique(z, v); },
    wifi(z) { page = 0; dessine = ''; wifi(); if (!T.agir('wifi.scan')) PERDU(); },
    telephone(z) {
      const lignes = T.S.settings.qr; if (!Array.isArray(lignes) || !lignes.length) return rien(z, 'Pas de code pour l’instant.', 'Retour', () => montrer('tout', true));
      const q = document.createElement('div'); q.className = 'qr entre'; q.style.setProperty('--i', 0); const d = T.dessin(lignes.map(l => String(l).replace(/1/g, '#').replace(/0/g, '.')), 100, 'currentColor'); d.style.width = d.style.height = '100%'; q.append(d); q.setAttribute('role', 'img'); q.setAttribute('aria-label', 'Code à scanner avec le téléphone'); z.append(q); const m = document.createElement('b'); m.className = 'scanne'; m.textContent = 'Scanne-moi'; z.append(m); joue(T.fmt() === 'debout' ? 'reglages-la-bas' : 'reglages-la');
    },
    maj() { dessine = ''; etape = ''; maj(); if (['', 'ajour'].includes(T.S.maj.etat) && T.S.maj.ok && !T.agir('maj.chercher')) PERDU(); },
    arret(z) {
      [['Éteindre', MARCHE, 'fort', () => couper('poweroff')], ['Redémarrer', TOUR, '', () => couper('reboot')], ['Écran noir', LUNE, '', () => eteindre('noir')]].forEach(([nom, dessin, c, fn], i) => { const b = document.createElement('button'); b.className = 'touche fin entre ' + c; b.style.setProperty('--i', i); b.append(T.dessin(dessin, 48, 'currentColor'), nom); b.onclick = fn; z.append(b); });
      v.humeur('reglages-triste'); v.repos();
    },
  };
  /** Rien à montrer : une phrase courte et un bouton utile. */
  function rien(z, phrase, nom, fn) { const p = document.createElement('b'), b = document.createElement('button'); p.className = 'vide'; p.textContent = phrase; b.className = 'touche seul'; b.textContent = nom; b.onclick = fn; z.append(p, b); }
  function montrer(nom, retour) {
    fermerClavier(); T.fermerBoutique();     vue = nom; essai++; T.stop(); T.section.dataset.vue = nom; const z = $('.derriere'); z.replaceChildren(); $$('.tout > *').forEach(b => { b.classList.remove('entre', 'revient'); void b.offsetWidth; if (nom === 'tout') b.classList.add(retour ? 'revient' : 'entre'); });
    if (nom !== 'arret') v.humeur(null); VUES[nom](z);
  }

  /* ---------- le Wi-Fi (pixel/wifi.py) : trois réseaux à la fois ; rien n'est redessiné tant que rien ne change ---------- */
  const forceDe = s => s >= 66 ? 3 : s >= 40 ? 2 : 1;
  function wifi() {
    const w = T.S.wifi || {}, nets = Array.isArray(w.nets) ? w.nets : [], job = w.job, z = $('.derriere'), pages = Math.max(1, Math.ceil(nets.length / 3));
    page = Math.min(page, pages - 1); const vus = nets.slice(page * 3, page * 3 + 3), lie = job && job.state === 'connecting' ? job.ssid : '';
    if (suivi && job && job.ssid === suivi.ssid && job.id !== suivi.avant && job.state !== 'connecting') {      // le résultat de ce qu'on a demandé ici
      const s = suivi; suivi = null;
      if (job.state === 'ok') joue('succes'); else { joue('confus'); if (job.code === 'password') clavier(s.ssid, 'Mot de passe refusé : retape-le'); else T.annoncer(job.msg || 'Pas réussi.'); }
    }
    const sig = JSON.stringify([w.ok, w.perm === false, !!w.scanning, lie, page, pages, vus.map(n => [n.ssid, forceDe(n.signal), n.on])]);
    if (sig === dessine) return; const premier = !dessine; dessine = sig; z.replaceChildren();
    if (!w.ok) return rien(z, 'Pas de Wi-Fi ici.', 'Retour', () => montrer('tout', true));
    if (!vus.length) return rien(z, w.scanning ? 'Je cherche…' : 'Aucun réseau trouvé.', 'Chercher', chercher);
    vus.forEach((n, i) => {
      const b = document.createElement('button'), nom = document.createElement('span'); b.className = 'touche reseau' + (premier ? ' entre' : '') + (n.ssid === lie ? ' cherche' : ''); b.style.setProperty('--i', i); nom.className = 'nomr'; nom.textContent = n.ssid;
      const c = T.dessin(COCHE, 40, 'currentColor'); c.classList.add('oui'); b.append(signal(forceDe(n.signal), 48), nom, c); b.setAttribute('aria-pressed', !!n.on && !lie); b.onclick = () => choisir(n); z.append(b);
    });
    const bas = document.createElement('div'); bas.className = 'bas';
    for (const [nom, fn] of [[w.scanning ? 'Je cherche…' : 'Chercher', chercher], ...(window.Carton && w.perm !== false ? [['Avec l’appli', () => { if (!Carton.wifi()) PERDU(); }]] : []), ...(pages > 1 ? [['Autres', () => { page = (page + 1) % pages; wifi(); }]] : [])]) { const b = document.createElement('button'); b.className = 'touche'; b.textContent = nom; b.onclick = fn; bas.append(b); }
    z.append(bas);
  }
  function chercher() { if (!T.agir('wifi.scan')) PERDU(); else joue('reglages-cherche'); }
  function choisir(n) {
    if (n.on) return joue('succes');
    if (n.lock === 'entreprise') return T.annoncer('Ce réseau demande un identifiant : je ne sais pas.');
    if (n.lock === 'wep') return T.annoncer('Ce réseau est trop ancien pour moi.');
    if (T.S.wifi.perm === false) return T.annoncer('Il me manque un droit sur le Pi.');
    if (n.known || !n.lock) relier(n.ssid); else clavier(n.ssid);
  }
  function relier(ssid, password) {
    const avant = T.S.wifi.job?.id;
    if (!T.agir('wifi.connect', password == null ? { ssid } : { ssid, password })) return PERDU();
    suivi = { ssid, avant }; joue('reglages-cherche'); $$('.reseau').forEach(b => { const la = $('.nomr', b).textContent === ssid; b.classList.toggle('cherche', la); b.setAttribute('aria-pressed', false); }); dessine = 'x';
  }

  /* ---------- les mises à jour (pixel/maj.py) : ouvrir la page, c'est déjà chercher ; il dort pendant qu'il s'installe ---------- */
  const jour = t => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }).replace(/^1 /, '1er '), nouveautes = n => n > 1 ? `${n} nouveautés` : 'Une nouveauté';
  let etape = '';
  function maj() {
    const m = T.S.maj, sig = JSON.stringify([m.ok, m.etat, m.msg, m.n, m.nouv, m.date, m.afaire]); if (sig === dessine) return; dessine = sig;
    const e = m.ok ? m.etat : 'non', c = document.createElement('div'); c.className = 'mises' + (e === etape ? '' : ' entre'); c.style.setProperty('--i', 0);
    const met = (quoi, classe, texte) => { const x = document.createElement(quoi); x.className = classe; x.textContent = texte; c.append(x); return x; }, bouton = (nom, fn, fort) => { met('button', 'touche' + (fort ? ' fort' : ''), nom).onclick = fn; };
    const demande = a => () => { if (!T.agir(a)) PERDU(); }, points = () => { met('span', 'points', '').innerHTML = '<i></i>'.repeat(5); };
    if (e === 'non') { met('b', 'grand', 'Pas de mise à jour ici'); met('p', '', m.msg || 'Pixel ne répond pas.'); bouton('Retour', () => montrer('tout', true)); }
    else if (e === 'cherche') { met('b', 'grand', 'Je cherche…'); points(); }
    else if (e === 'installe' || e === 'redemarre') { met('b', 'grand', e === 'installe' ? 'J’installe…' : 'Je redémarre…'); points(); met('p', '', e === 'installe' ? m.msg : 'Je reviens tout de suite.').classList.add('suite'); met('p', 'doux', 'Ne me débranche pas.'); }
    else if (e === 'dispo') { met('b', 'grand', nouveautes(m.n)); const l = met('ul', '', ''); for (const n of m.nouv) { const x = document.createElement('li'); x.textContent = n; l.append(x); } bouton('Installer', demande('maj.installer'), true); }
    else if (e === 'erreur') { met('b', 'grand', 'Pas réussi'); met('p', '', m.msg); bouton('Réessayer', demande('maj.chercher')); }
    else { met('b', 'grand', pi ? 'Je suis à jour' : 'Pixel est à jour'); met('p', '', m.msg || `Version du ${jour(m.date)}`);
      if (m.afaire === 'redemarrer' && pi) { met('p', '', 'Il reste à me redémarrer.'); bouton('Redémarrer', () => couper('reboot'), true); }
      else { if (m.afaire) met('p', '', m.afaire === 'installer' ? 'Il reste un réglage à faire sur le Pi : « sh deploy/install.sh ».' : 'Il reste à redémarrer Pixel.'); bouton('Chercher', demande('maj.chercher')); } }
    $('.derriere').replaceChildren(c);
    if (e === etape) return; const de = etape; etape = e;
    v.humeur(e === 'installe' || e === 'redemarre' ? 'nuit-dort' : null);
    if (e === 'cherche') joue('reglages-cherche'); else if (e === 'dispo') joue(document.documentElement.dataset.format === 'debout' ? 'reglages-la-bas' : 'reglages-la'); else if (e === 'erreur') joue('confus'); else if (e === 'ajour' && de && de !== 'non') joue('succes');
    if (e === 'redemarre') T.apres(90e3, () => { const p = $('.mises .suite'); if (p && !Pont.enLigne) p.textContent = 'C’est long… Débranche-moi, puis rebranche-moi.'; });
  }
  /** La ligne des Réglages dit s'il y a du nouveau. */
  function ligneMaj() { const b = $('[data-ouvre=maj]'), m = T.S.maj; if (!b) return; const n = m.etat === 'dispo'; $('.nom2', b).textContent = n ? nouveautes(m.n) : 'Mises à jour'; b.classList.toggle('neuf', n); }

  /* ---------- le clavier : le mot de passe ne reste nulle part une fois envoyé ou abandonné ---------- */
  function fermerClavier() { if (saisie) { saisie.el.remove(); saisie = null; } }
  function clavier(ssid, note) {
    fermerClavier(); const el = document.createElement('div'); el.className = 'clavier'; T.section.append(el);
    const k = saisie = { el, mot: '', maj: false, signes: false, voir: false };
    const titre = document.createElement('div'), champ = document.createElement('div'), touches = document.createElement('div'); titre.className = 'pour'; titre.textContent = note || ssid; champ.className = 'champ'; touches.className = 'touches'; el.append(titre, champ, touches);
    const ecrit = () => { champ.textContent = k.mot ? (k.voir ? k.mot : '•'.repeat(k.mot.length)) : 'Mot de passe'; champ.classList.toggle('rien', !k.mot); };
    const tape = c => { if (k.mot.length < 63) k.mot += c; if (k.maj) { k.maj = false; poser(); } ecrit(); };
    function poser() {
      const lignes = k.signes ? ['-_.,;:!?@#', '/\\$€%&*+=', '()[]{}<>|^', '~`"\'éèàçù'] : ['1234567890', 'azertyuiop', 'qsdfghjklm', 'wxcvbn']; touches.replaceChildren();
      const touche = (l, nom, fn, c = '') => { const b = document.createElement('button'); b.className = 'touche ' + c; b.textContent = nom; b.onclick = fn; l.append(b); };
      lignes.forEach((t, i) => {
        const l = document.createElement('div'); if (i === 3 && !k.signes) touche(l, 'Maj', () => { k.maj = !k.maj; poser(); }, k.maj ? 'large mis' : 'large');
        for (let c of t) { if (k.maj) c = c.toUpperCase(); touche(l, c, () => tape(c)); }
        if (i === 3) touche(l, '⌫', () => { k.mot = k.mot.slice(0, -1); ecrit(); }, 'large'); touches.append(l);
      });
      const bas = document.createElement('div'); touches.append(bas);
      touche(bas, 'Annuler', fermerClavier, 'large'); touche(bas, k.signes ? 'abc' : '#+=', () => { k.signes = !k.signes; k.maj = false; poser(); }, 'large'); touche(bas, 'Espace', () => tape(' '), 'espace');
      touche(bas, k.voir ? 'Cacher' : 'Voir', () => { k.voir = !k.voir; poser(); ecrit(); }, 'large'); touche(bas, 'OK', () => { if (!k.mot) return; const m = k.mot; k.mot = ''; fermerClavier(); relier(ssid, m); }, 'large mis');
    }
    poser(); ecrit();
  }

  function couper(what) { if (!T.agir('sys.power', { what })) return PERDU(); eteindre(what === 'reboot' ? 'demarre' : 'attend'); }

  /* ---------- éteindre : l'écran se ferme comme une vieille télé ; on le touche, il se rallume ---------- */
  function eteindre(mode) {
    if (voile) return; const e = voile = document.createElement('button'); e.className = 'eteint'; e.setAttribute('aria-label', 'Rallumer'); e.innerHTML = '<i class="haut"></i><i class="bas"></i><i class="trait"></i><span class="points">' + '<i></i>'.repeat(5) + '</span><span class="mot">Touche l’écran</span>'; document.body.append(e); T.clavier('noir');
    const ferme = () => { if (voile !== e) return; e.classList.add('noir'); if (mode === 'noir') noir?.voiler(true); if (mode === 'demarre') { e.classList.add('demarre'); T.apres(T.calme ? 600 : 2100, () => e.onclick = () => rallumer(e)); } else { if (mode === 'attend') T.apres(1400, () => e.classList.add('attend')); e.onclick = () => rallumer(e); } };
    if (T.calme) return ferme();
    if (mode !== 'noir') v.joue('reglages-bye');
    T.apres(mode === 'noir' ? 0 : 1300, () => { const o = { duration: 260, easing: 'cubic-bezier(.6,0,.9,.4)', fill: 'forwards' };
      $('.haut', e).animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], o); $('.bas', e).animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], o);
      $('.trait', e).animate([{ transform: 'scaleX(1)', opacity: 0 }, { transform: 'scaleX(1)', opacity: 1, offset: .45 }, { transform: 'scaleX(.01)', opacity: 1, offset: .9 }, { transform: 'scaleX(0)', opacity: 0 }], { duration: 560, easing: 'ease-in', fill: 'both' }); T.apres(600, ferme); });
  }
  function rallumer(e) {
    if (voile !== e) return; voile = null; noir?.voiler(false); T.clavier('reglages'); e.onclick = null; e.classList.remove('noir', 'demarre', 'attend'); montrer('tout', true); if (T.calme) return e.remove();
    const o = { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' };
    $('.haut', e).animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], o); $('.bas', e).animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], o).onfinish = () => e.remove();
  }

  /* seulement ce qui existe sur cet appareil : le Wi-Fi, le code et l'arrêt sont ceux du Pi, à son écran */
  const TUILES = [['theme', 'Thème', PALETTE], ...(pi ? [['wifi', 'Wi-Fi', null], ['telephone', 'Téléphone', TELEPHONE], ['arret', 'Éteindre', MARCHE]] : []), ...(dansAppli ? [['appli', 'Appli', TELEPHONE]] : [])], COTE = TUILES.length;
  if (!local) TUILES.push(['maj', 'Mises à jour', ARRIVE]);      // une ligne à elle, sous les autres
  const BARRES = local ? ['son'] : ['lumiere', 'son'];
  /* le voile suit Pixel même quand l'écran est fermé */
  T.ecoute(['sys', 'cartes'], relire); T.ecoute(['wifi'], () => { if (T.ouvert && vue === 'wifi') wifi(); }); T.ecoute(['maj'], () => { if (!T.ouvert) return; ligneMaj(); if (vue === 'maj') maj(); }); Pont.pret.then(relire);
  return {
    html: `<button class="grandface" aria-label="Pixel"></button>
      <div class="tout">
        ${BARRES.map((q, i) => `<button class="touche barre" data-quoi="${q}" role="slider" aria-label="${q === 'son' ? 'Son' : 'Lumière'}" aria-valuemin="${MINI[q]}" aria-valuemax="100" style="--i:${i};--n:${i}"></button>`).join('')}
        ${TUILES.map(([id, nom], i) => `<button class="touche tuile${id === 'maj' ? ' toute ligne' : i === COTE - 1 && COTE % 2 ? ' toute' : ''}" data-ouvre="${id}" style="--i:${i + 2};--x:${id === 'maj' ? 0 : i % 2};--y:${id === 'maj' ? Math.ceil(COTE / 2) : i / 2 | 0}"><span class="nom2">${nom}</span></button>`).join('')}
        ${local ? '' : '<button class="ancien">L’ancien Pixel</button>'}
      </div><div class="derriere"></div>`,
    css: `
      .penombre{position:fixed;inset:0;z-index:900;background:#000;opacity:0;pointer-events:none;transition:opacity .15s}
      /* clair : l'ivoire remplit, comme dans Lumières ; thème sombre : c'est l'encre, la plus claire des deux */
      #reglages:not([data-vue=tout]) .tout{display:none}
      /* de retour d'un cran plus bas : tout est déjà à sa place, on peut toucher tout de suite */
      #reglages .revient{animation:reglages-revient .3s var(--sortie)}
      @keyframes reglages-revient{from{opacity:0;scale:.94}}
      #reglages .barre{position:absolute;left:392px;top:calc(28px + var(--n,0)*80px);width:376px;height:68px;overflow:hidden;background:var(--creux);color:var(--encre)}
      #reglages .tuile.toute{width:376px}
      #reglages .ancien{position:absolute;left:32px;bottom:8px;height:56px;padding:0 20px;border-radius:28px;background:var(--cf);color:var(--encre);font-weight:700;font-size:var(--p)}
      html[data-format=debout] #reglages .ancien{left:auto;right:20px;bottom:24px}
      #reglages .barre:active{transform:none}
      #reglages .barre .signe{position:absolute;left:22px;top:50%;translate:0 -50%}
      #reglages .barre .niveau,#reglages .barre .niveau>.dans{position:absolute;inset:0;transition:transform .35s var(--ressort-doux)}
      #reglages .barre .niveau{background:var(--plein);color:var(--surplein);overflow:hidden;transform:translateX(calc(-1*var(--vide)))}
      #reglages .barre .dans{transform:translateX(var(--vide))}
      #reglages .barre.tire .niveau,#reglages .barre.tire .dans{transition:none}
      #reglages .barre :is(.o1,.o2,.x){transition:opacity .12s}
      #reglages .barre:not([data-cran="0"]) .x,#reglages .barre[data-cran="0"] :is(.o1,.o2),#reglages .barre[data-cran="1"] .o2{opacity:0}
      #reglages .tuile{position:absolute;left:calc(392px + var(--x)*195px);top:calc(188px + var(--y)*108px);width:181px;height:96px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;font-weight:700;font-size:var(--p);white-space:nowrap}
      #reglages .tuile.ligne{flex-direction:row;height:60px;gap:14px;border-radius:26px}
      #reglages .tuile.neuf,#reglages .mises .fort{background:var(--encre);color:var(--c)}
      #reglages .mises{position:absolute;left:392px;top:28px;width:376px;height:432px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;text-align:center}
      #reglages .mises>*{flex:none;margin:0}
      #reglages .mises .grand{font-size:var(--g)}
      #reglages .mises :is(p,li){font-size:var(--p);line-height:1.3;max-width:340px}
      #reglages .mises .doux{opacity:.6}
      #reglages .mises button{min-width:240px;height:72px;padding:0 32px;margin-top:8px;border-radius:36px;font-weight:700;font-size:var(--g)}
      #reglages .mises ul{list-style:none;padding:0;width:100%;display:grid;gap:12px;text-align:left}
      #reglages .mises li{position:relative;padding-left:28px;max-width:none;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
      #reglages .mises li::before{content:'';position:absolute;left:4px;top:.45em;width:10px;height:10px;background:currentColor}
      #reglages .mises .points{display:flex;gap:12px;padding:6px 0}
      #reglages .mises .points i{width:14px;height:14px;background:currentColor;opacity:.22;animation:reglages-onde 1.5s steps(1) infinite}
      #reglages .mises .points i:nth-child(2){animation-delay:.2s}#reglages .mises .points i:nth-child(3){animation-delay:.4s}#reglages .mises .points i:nth-child(4){animation-delay:.6s}#reglages .mises .points i:nth-child(5){animation-delay:.8s}
      #reglages .signal>*{opacity:.22}
      #reglages .signal>.s1,#reglages .signal[data-force="2"]>.s2,#reglages .signal[data-force="3"]>:is(.s2,.s3){opacity:1}
      #reglages .cherche .signal>*{animation:reglages-onde .9s steps(1) infinite;opacity:.22}
      #reglages .cherche .signal>.s2{animation-delay:.2s}#reglages .cherche .signal>.s3{animation-delay:.4s}
      @keyframes reglages-onde{0%{opacity:1}60%{opacity:.22}}
      #reglages .rangee{top:93px}
      #reglages .bourse{top:36px}
      #reglages .reseau{position:absolute;left:392px;top:calc(40px + var(--i)*108px);width:376px;height:96px;display:flex;align-items:center;gap:18px;padding:0 24px;font-size:var(--g);font-weight:700;text-align:left}
      #reglages .nomr{flex:1;font-size:var(--p);min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
      #reglages .bas{position:absolute;left:392px;top:374px;width:376px;height:64px;display:flex;gap:12px}
      #reglages .bas button{flex:1 1 auto;border-radius:26px;font-weight:700;font-size:var(--p);white-space:nowrap}
      #reglages .vide{position:absolute;left:392px;width:376px;top:150px;text-align:center;font-size:var(--g)}
      #reglages .seul{position:absolute;left:460px;width:240px;top:220px;height:72px;border-radius:36px;font-weight:700;font-size:var(--g)}
      #reglages .clavier{position:absolute;inset:0;z-index:320;background:var(--c);display:flex;flex-direction:column;gap:6px;padding:8px}
      #reglages .pour{text-align:center;font-weight:700;font-size:var(--p);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:none}
      #reglages .champ{flex:none;height:52px;line-height:52px;border-radius:18px;background:var(--cf);text-align:center;font-size:26px;font-weight:700;white-space:pre;overflow:hidden;direction:rtl;unicode-bidi:plaintext}
      #reglages .champ.rien{opacity:.6}
      #reglages .touches{flex:1;display:flex;flex-direction:column;gap:6px;min-height:0}
      #reglages .touches>div{flex:1;display:flex;gap:5px;justify-content:center;min-height:0}
      #reglages .touches button{flex:1 1 0;min-width:0;padding:0;border-radius:14px;font-size:24px;font-weight:700}
      #reglages .touches .large{flex-grow:1.6;font-size:var(--p)}#reglages .touches .espace{flex-grow:3;font-size:var(--p)}
      #reglages .touches .mis{background:var(--encre);color:var(--c)}
      html[data-format=debout] #reglages .clavier{padding:8px 4px}html[data-format=debout] #reglages .touches{flex:0 0 380px;margin-top:auto}html[data-format=debout] #reglages .touches>div{gap:3px}
      #reglages .reseau .oui{display:none!important}
      #reglages .reseau[aria-pressed=true]{background:var(--encre);color:var(--ivoire)}
      #reglages .reseau[aria-pressed=true] .oui{display:block!important}
      /* toujours foncé sur clair, quel que soit le thème : sinon un téléphone ne le lit pas */
      #reglages .qr{position:absolute;left:430px;top:40px;width:300px;height:300px;padding:26px;border-radius:26px;background:var(--qr-clair);color:var(--qr-fonce)}
      #reglages .scanne{position:absolute;left:430px;width:300px;top:366px;text-align:center;font-size:var(--g);line-height:1.2;white-space:nowrap}
      #reglages .fin{position:absolute;left:392px;top:calc(46px + var(--i)*136px);width:376px;height:120px;display:flex;align-items:center;justify-content:center;gap:22px;font-size:var(--g);font-weight:700;white-space:nowrap}
      #reglages .fin.fort{background:var(--encre);color:var(--c)}
      html[data-format=couche] #reglages .barre{left:420px;top:calc(16px + var(--n,0)*86px);width:451px;height:72px}
      html[data-format=couche] #reglages .tuile{left:calc(420px + var(--x)*232px);top:calc(188px + var(--y)*109px);width:219px;height:97px;gap:5px}
      html[data-format=couche] #reglages .tuile.ligne{height:76px;gap:14px}
      html[data-format=couche] #reglages .mises{left:420px;top:16px;width:451px;height:379px;gap:14px}html[data-format=couche] #reglages .mises :is(p,li){max-width:420px}
      html[data-format=couche] #reglages .rangee{top:70px}
      html[data-format=couche] #reglages .bourse{top:20px}
      html[data-format=couche] #reglages .reseau{left:420px;top:calc(16px + var(--i)*98px);width:451px;height:88px}
      html[data-format=couche] #reglages .bas{left:420px;top:320px;width:451px}
      html[data-format=couche] #reglages .vide{left:420px;width:451px;top:120px}html[data-format=couche] #reglages .seul{left:525px;top:190px}
      html[data-format=couche] #reglages .qr{left:506px;top:32px;width:280px;height:280px;padding:24px}
      html[data-format=couche] #reglages .scanne{left:506px;width:280px;top:330px}
      html[data-format=couche] #reglages .fin{left:420px;top:calc(22px + var(--i)*128px);width:451px;height:112px}
      html[data-format=debout] #reglages .grandface{left:43px;top:0;width:325px;height:406px}
      html[data-format=debout] #reglages .barre{left:20px;top:calc(416px + var(--n,0)*82px);width:371px;height:70px}
      html[data-format=debout] #reglages .tuile{left:calc(20px + var(--x)*192.5px);top:calc(580px + var(--y)*112px);width:178.5px;height:100px;gap:6px}
      html[data-format=debout] #reglages .tuile.ligne{height:76px;gap:14px}
      html[data-format=debout] #reglages .mises{left:20px;top:410px;width:371px;height:384px}
      html[data-format=debout] #reglages .rangee{top:480px}
      html[data-format=debout] #reglages .bourse{top:428px}
      html[data-format=debout] #reglages .reseau{left:20px;top:calc(420px + var(--i)*100px);width:371px;height:90px}
      html[data-format=debout] #reglages .bas{left:20px;top:724px;width:371px}
      html[data-format=debout] #reglages .vide{left:20px;width:371px;top:520px}html[data-format=debout] #reglages .seul{left:85px;top:580px}
      html[data-format=debout] #reglages .qr{left:65px;top:422px;width:281px;height:281px;padding:24px}
      html[data-format=debout] #reglages .scanne{left:65px;width:281px;top:722px}
      html[data-format=debout] #reglages .fin{left:20px;top:calc(432px + var(--i)*126px);width:371px;height:112px}
      html[data-format=couche] #reglages .tuile.toute{width:451px}html[data-format=debout] #reglages .tuile.toute{width:371px}
      /* le Pi sur un écran très large ou debout : ses cinq touches y tiennent aussi */
      html[data-format=couche] #reglages[data-pi] .barre{top:calc(16px + var(--n,0)*70px);height:60px}html[data-format=couche] #reglages[data-pi] .tuile{top:calc(156px + var(--y)*92px);height:82px;gap:2px}html[data-format=couche] #reglages[data-pi] .tuile.ligne{height:56px;gap:14px}
      html[data-format=debout] #reglages[data-pi] .barre{top:calc(416px + var(--n,0)*70px);height:60px}html[data-format=debout] #reglages[data-pi] .tuile{top:calc(556px + var(--y)*88px);height:78px;gap:0}html[data-format=debout] #reglages[data-pi] .tuile.ligne{height:60px;gap:14px}
      .eteint{position:fixed;inset:0;z-index:950;border:0;padding:0;width:100%;height:100%;overflow:hidden;color:#fff}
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
        v = T.pixel($('.grandface')); T.section.toggleAttribute('data-pi', pi);
        $$('.barre').forEach(b => {
          const signe = encre => { const s = document.createElement('span'); s.className = 'signe'; s.append(b.dataset.quoi === 'son' ? pile(46, { hp: HP, o1: ONDE1, o2: ONDE2, x: CROIX }, encre) : T.dessin(SOLEIL, 46, encre)); return s; };
          const n = document.createElement('span'), d = document.createElement('span'); n.className = 'niveau'; d.className = 'dans'; d.append(signe('currentColor')); n.append(d); b.append(signe('currentColor'), n); barre(b);
        });
        $$('.tuile').forEach((b, i) => { const [id, , l] = TUILES[i]; b.prepend(l ? T.dessin(l, id === 'maj' ? 32 : 44, 'currentColor') : signal(3, 44)); b.onclick = () => id === 'appli' ? Pont.app({ ouvre: 'menu' }) : montrer(id); });
        const vieux = $('.ancien'); if (vieux) vieux.onclick = () => window.Ancien?.ouvrir();
        $('.grandface').onclick = () => joue('rire');
      }
      relire(); this.theme(); peindre(); ligneMaj(); montrer('tout'); joue('salut');
    },
    sortir() { essai++; suivi = null; fermerClavier(); v.humeur(null); if (voile) { voile.remove(); voile = null; noir?.voiler(false); } },
    retour() { if (saisie) { fermerClavier(); return true; } if (vue === 'tout') return false; const de = vue; montrer('tout', true); if (de === 'arret') joue('succes'); else v.repos(); return true; },
    format() { if (vue !== 'tout') $$('.derriere .entre').forEach(b => b.classList.remove('entre')); },
    /* le code à scanner et les barres prennent l'encre et l'ivoire du thème, dans le bon sens */
    theme() {
      const s = getComputedStyle(T.section), a = s.getPropertyValue('--encre').trim(), b = s.getPropertyValue('--ivoire').trim(), l = h => [1, 3, 5].reduce((t, i, k) => t + parseInt(h.slice(i, i + 2), 16) * [.3, .59, .11][k], 0), sombre = l(a) > l(b), [fonce, clair] = sombre ? [b, a] : [a, b], poser = (n, c) => T.section.style.setProperty('--' + n, c);
      poser('qr-fonce', fonce); poser('qr-clair', clair); poser('plein', clair); poser('surplein', fonce); poser('creux', sombre ? 'var(--ivoire)' : 'var(--cf)');
      
    },
  };
};
