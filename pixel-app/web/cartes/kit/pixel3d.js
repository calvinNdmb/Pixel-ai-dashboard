/* The 3D Pixel inside a layout. His engine (pixel-3d/) is a copy that nobody changes here: see pixel-3d/SOURCE.md.
     const { poser } = Kit.pixel3d({ occupe: () => enVol });
     const v = poser(element, { ombre: '#3a1030', force: .3 });      // element: a positioned box, higher than wide (4 : 5)
     v.joue('succes');  v.part();  v.bouche();
   Held for half a second, he goes flat (2D), or back to 3D: this screen remembers it. vue(plat): told each time.
   ombre, force: his shadow. tient: true, he holds something in front of him (the cards) when he does nothing. humeur: the mood he comes back to. image(px, unite): told after each picture.
   One page has one Pixel and one canvas: he goes to the box that calls him. He is not drawn at all when his box is hidden, once he has left (part),
   or while "occupe" says that something heavier is moving. Load order: kit.js, then this file; accessoires.js too if he can wear something. */
window.Kit.pixel3d = (o = {}) => {
  const base = window.Kit.pixel3d.base;
  const FICHIERS = ['three.min', 'solide', 'lumiere', 'corps', 'mains', 'visage', 'cubes', 'effets', 'poses', 'langage', 'animations', 'animations/gestes-a', 'animations/gestes-b', 'animations/gestes-c', 'animations/emotions-a', 'animations/emotions-b', 'animations/gags-a', 'animations/gags-b', 'animations/ecran', 'ecran', 'pixel'];

  /* ---------- what he plays when a layout asks for something: one of his animations, or one of the short ones below ---------- */
  const ROLES = {
    salut: 'k-salut', bonjour: 'coucou', succes: 'k-oui', fier: 'bravo', confus: 'k-presque', surpris: 'k-oh', idee: 'k-idee',
    'petit-creux': 'k-faim', mange: 'k-mange', repu: 'k-repu', amoureux: 'k-merci', notification: 'k-bus', content: null,
  };
  const GAGS = ['fourire', 'fierte', 'danse', 'ballon', 'atchoum', 'tourne', 'pouce', 'machoire', 'saute'];      // touched: never the same twice in a row

  /* ---------- short reactions, written in his language (pixel-3d: README of the original). His rule too: a face lasts at least 0.6 second, so it comes with the first move (tools/visages.js) ---------- */
  const courtes = () => ({
    'k-salut': { nom: 'Petit salut', temps: [
      [0, '~vif', { squash: -0.14, lean: -0.12, lookX: 0.6 }, 'visage:joie', { d: { la: [13.6, -8, 4], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.2 } }],
      [0.2, '~sec', { squash: 0.12, lean: 0.06, lookX: 0, jolt: [0, 40] }, { d: { la: [14.6, 10.8, 4], doigts: 'ecartee', size: 1.5 } }],
      [0.4, '~vif', { squash: 0, d: { turn: [0, 0.42, 2.4] } }], [1.6, null]] },
    'k-oui': { nom: 'Oui !', temps: [
      [0, '~vif', 'tasse', 'yeux:etoiles', 'bouche:rire', { mains: { de: [-1.5, -1, 2] } }],
      [0.18, '~sec', 'droit', { squash: 0.2, y: 3, jolt: [0, 50] }, { mains: { at: [13.4, 5.5, 4], vers: 'dehors', palm: 'avant', doigts: 'pouce', size: 1.5 } }],
      [0.42, '~elastique', { squash: 0, y: 0 }], [1.5, null]] },
    'k-presque': { nom: 'Presque', temps: [
      [0, '~vif', { squash: -0.08, tip: -0.18, lean: -0.08, lookX: 0.7, lookY: -1 }, 'yeux:grands', 'bouche:coin', { d: { at: [3.2, -4.2, 4.4], vers: [-0.7, 0.8, 0], palm: 'arriere', doigts: 'index', size: 1.2 } }],
      [1.05, '~sec', { squash: 0.08, tip: 0.1, lean: 0.05, lookX: 0, lookY: 0, jolt: [0, 30] }, 'visage:doux', { d: { la: [14, 9.5, 4], vers: 'haut', palm: 'avant', doigts: 'index', size: 1.4 } }],
      [1.25, '~vif', { squash: 0 }], [2.3, null]] },
    'k-oh': { nom: 'Oh', temps: [
      [0, '~sec', { y: 3.5, squash: 0.16, jolt: [0, 40] }, 'visage:choc', { mains: { at: [14, 6, 2], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.3 } }],
      [0.3, '~vif', { y: 0, squash: 0 }], [0.88, 'visage:joie'], [1.5, null]] },
    'k-idee': { nom: 'Regarde l’heure', temps: [
      [0, '~vif', { squash: -0.1, lean: 0.08 }, 'yeux:grands', 'bouche:sourire'],
      [0.18, '~sec', { squash: 0.06, lean: -0.08, lookX: -0.9, lookY: -0.9 }, { g: { la: [-15, 11, 4], vers: [0.5, 1, 0], palm: 'avant', doigts: 'index', size: 1.45 } }],
      [0.4, '~vif', { squash: 0 }], [1.8, null]] },
    'k-faim': { nom: 'Petit creux', temps: [
      [0, '~mou', { belly: -0.9, waist: 0.35, bow: 0.12, lookY: 0.9 }, 'yeux:doux', 'bouche:bouh', { mains: { at: [6, -7.6, 5.5], vers: 'dedans', palm: 'arriere', doigts: 'ouverte', size: 1.1 } }],
      [0.6, { jelly: 0.45, belly: [-0.8, 0.2, 5] }, 'bouche:tremble'], [1.5, '~vif', { jelly: 0, belly: -0.8 }],
      [1.7, { bow: 0, lookY: 1, waist: 0.2 }, 'yeux:grands', 'bouche:langue'], [2.9, null]] },
    'k-mange': { nom: 'Mange', temps: [      // the dish leaves the finger at 0 and is in his mouth at 0.6
      [0, '~vif', { squash: -0.08, lookY: 1 }, 'yeux:grands', 'bouche:gouffre'],
      [0.22, { squash: 0.14, jaw: 0.35, bow: -0.08, lookY: 0.4 }, { mains: { de: [1.4, 5, 1] } }],
      [0.62, '~sec', { squash: -0.24, jaw: 0, bow: 0, cheeks: 0.9, lookY: 0, shake: 0.2 }, 'yeux:heureux', 'bouche:serree', { mains: { at: [8.4, -1, 4], vers: [-0.3, 1, 0], palm: 'arriere', doigts: 'ouverte' } }],
      [0.75, '~vif', { squash: 0, shake: 0, cheeks: [0.6, 0.35, 4] }],
      [1.5, '~sec', { cheeks: 0, neck: -1.5, belly: 0.4, squash: -0.05 }], [1.72, '~elastique', { neck: 0, belly: 0.2, squash: 0 }, 'visage:joie', 'mains:repos'],
      [2.5, null]] },
    'k-repu': { nom: 'Plus faim', temps: [
      [0, '~vif', { belly: 0.6, round: 0.35, squash: -0.05 }, 'visage:doux', { mains: { at: [7.4, -8, 6.5], vers: 'dedans', palm: 'arriere', doigts: 'ouverte', size: 1.1 } }],
      [0.35, { yaw: [0.436, 0.4, 1.6], belly: [0.6, 0.1, 2.6] }], [1.7, { yaw: 0 }], [2.1, null]] },
    'k-merci': { nom: 'Merci', temps: [
      [0, '~vif', { squash: -0.12, bow: 0.1 }, 'visage:amour', { mains: { at: [2.6, -5.4, 4.4], vers: [-0.5, 1, 0], palm: 'arriere', doigts: 'ouverte', size: 1.15 } }],
      [0.35, '~elastique', { squash: 0.06, bow: 0, tip: 0.14, lean: 0.06, rougir: 1 }, 'fx:coeurs:3'], [2.2, null]] },
    'k-lire': { nom: 'Lit', temps: [      // his two hands are an open book
      [0, '~vif', { bow: 0.1, lookY: 0.9, lookX: -0.8, mains: { at: [5, -7.5, 7], vers: [0.35, 0.8, 0.4], palm: 'arriere', doigts: 'ouverte', size: 1.5 } }, 'yeux:grands', 'bouche:serree'],
      [0.5, { lookX: 0.8 }], [1.0, '~sec', { lookX: -0.8 }], [1.15, '~vif', { lookX: 0.8 }], [1.75, '~sec', { lookX: 0, lookY: 0, bow: -0.06, squash: 0.08, jolt: [0, 30] }, 'visage:joie', { mains: { at: [13.4, 4, 4], vers: 'dehors', palm: 'avant', doigts: 'pouce', size: 1.4 } }],
      [2.0, { squash: 0 }], [3.0, null]] },
    'k-parle': { nom: 'Parle', temps: [
      [0, '~vif', { squash: -0.08, lookX: -0.4 }, 'yeux:normaux', 'bouche:rire', { bouche: { down: [2, 0.9, 3] } }, { d: { at: [13, 3, 4], vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 1.35, turn: [0, 0.3, 2.2] } }],
      [0.2, 'fx:dit:SALUT:0.16', { lean: [0, 0.06, 2.2] }], [1.3, 'visage:joie'], [2.4, null]] },
    'k-skin': { nom: 'Nouveau skin', temps: [
      [0, '~vif', { squash: -0.16, teinte: 'skin', coupe: { flood: 0 } }, 'yeux:grands', 'bouche:ronde', { mains: { de: [-1, -1, 1] } }],
      [0.2, '~normal', { flood: 1, squash: 0.06 }, { mains: { at: [13.5, 2, 3], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.3 } }],
      [1.05, '~vif', { fx: () => peindre(), coupe: { flood: 0 }, flood: 0, tour: 1, y: 2, jolt: [0, 40] }, 'visage:joie', 'mains:repos'], [1.4, { y: 0 }], [2.1, null]] },
    'k-bus': { nom: 'Le bus !', temps: [
      [0, '~sec', { y: 1.5, squash: 0.12, jolt: [0, 30] }, 'visage:choc', { mains: { at: [14, 5, 3], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.5 } }],
      [0.6, '~vif', { y: 0, squash: 0, lookX: -1 }, 'bouche:rire', 'yeux:grands', { g: { la: [-13, 4, 6], vers: 'dehors', palm: 'avant', doigts: 'index', size: 1.6, turn: [0, 0.12, 3] }, d: { at: [14.5, 6, 3], turn: [0, 0.4, 2.6], doigts: 'ecartee', size: 1.4 } }],
      [2.15, '~vif', 'visage:joie', { lookX: 0 }], [2.8, null]] },
  });

  /* ---------- his skins: his body and the light of his edges. His eyes and his cubes stay lime: that is how one knows it is him ---------- */
  const SKINS = {      // vif: how much brighter than the colour written, since the light of the scene darkens it
    violet: { nom: 'Violet', peau: '#7a3cff', vif: 3, bord: [0.72, 0.5, 1] },
    corail: { nom: 'Corail', peau: '#ff3a52', vif: 3.4, bord: [1, 0.5, 0.36] },
    ocean: { nom: 'Océan', peau: '#0b7bff', vif: 3, bord: [0.3, 0.85, 1] },
    menthe: { nom: 'Menthe', peau: '#06a04a', vif: 2.6, bord: [0.1, 1, 0.24] },
    mangue: { nom: 'Mangue', peau: '#ff6a00', vif: 2.8, bord: [1, 0.72, 0.1] },
    nuit: { nom: 'Nuit', peau: '#2f2450', vif: 1.6, bord: [0.55, 1, 0.1] },
    rose: { nom: 'Rose', peau: '#ff2f8e', vif: 3, bord: [1, 0.62, 0.86] },
    /* flat: the drawing of the engine's old screen, without the screen. encres: what is dark in him, his skin, his edges, what shines */
    retro: { nom: 'Rétro', peau: '#0f7a34', vif: 1.6, bord: [0.3, 1, 0.45], plat: true, encres: ['#020a05', '#0a3e1a', '#22963e', '#78ff8c'] },
  };
  let skin = o.skin && SKINS[o.skin] ? o.skin : 'violet';
  try { const garde = localStorage.getItem('pixel-skin'); if (SKINS[garde]) skin = garde; } catch { /* private page */ }
  /* what he wears (accessoires.js): one thing at a time, kept from one visit to the next like his skin */
  const HABITS = (window.Kit.accessoires || { LISTE: {} }).LISTE; let habit = null, garderobe = null; try { const g = localStorage.getItem('pixel-habit'); if (HABITS[g]) habit = g; } catch { /* private page */ }
  function habillerDe(id) { habit = HABITS[id] ? id : null; try { habit ? localStorage.setItem('pixel-habit', habit) : localStorage.removeItem('pixel-habit'); } catch { /* private page */ } if (garderobe) garderobe.mettre(habit); }
  /* flat or not: the skin says it (retro is flat), unless a long press on him said otherwise */
  let vueVoulue = ''; try { const g = localStorage.getItem('pixel-vue'); if (g === '2d' || g === '3d') vueVoulue = g; } catch { /* private page */ }
  const enPlat = () => vueVoulue ? vueVoulue === '2d' : !!SKINS[skin].plat;
  const lin = s => { const c = new window.THREE.Color(s.peau); return [c.r * s.vif, c.g * s.vif, c.b * s.vif]; };
  function peindre() { const u = px.skins.skin.uniforms, s = SKINS[skin]; u.skin.value.set(...lin(s)); u.rimTint.value.set(...s.bord); aPeindre = false; aAplatir = true; teindre(); }

  /* ---------- flat: a machine without 3D, or a skin that wants it. He keeps his place, his size and all his animations; around him one sees the page ---------- */
  let teintes = null, dehors = null, pile = null, encres = null, aPeindre = false, aAplatir = false;      // aPeindre: a new skin is on its way; aAplatir: flat or not, to be looked at between two pictures (in the middle of one, the engine would undo half of it)
  function aplatir(oui) { if (!px.renderer || px.only2d === oui) return; px.only2d = oui; px.cut(oui ? 1 : 0); px.shown = ''; }
  function teindre() {
    const s = SKINS[skin], n = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), p = n(s.peau);
    const l = s.plat ? ((encres && encres(hote && hote.el)) || s.encres).map(n) : [p.map(v => v * .16), p.map(v => v * .8), p.map(v => v + (255 - v) * .42), [214, 255, 196]];
    teintes = new Uint32Array([...l.map(([r, g, b]) => (255 << 24 | b << 16 | g << 8 | r) >>> 0), 0]);
  }
  /** Paints him again in his own inks. What is dark and touches the edge of the picture is not him: it is left empty. */
  function repeindre() {
    const { W, H, idx, out, ctx, image } = px.ecran, N = W * H; if (!N || !teintes) return; if (!dehors || dehors.length !== N) { dehors = new Uint8Array(N); pile = new Int32Array(N); } dehors.fill(0); let n = 0;
    const va = k => { if (!dehors[k] && (idx[k] === 0 || idx[k] === 4)) { dehors[k] = 1; pile[n++] = k; } };
    for (let i = 0; i < W; i++) { va(i); va(i + N - W); } for (let j = 0; j < N; j += W) { va(j); va(j + W - 1); }
    while (n) { const k = pile[--n], x = k % W; if (x) va(k - 1); if (x < W - 1) va(k + 1); if (k >= W) va(k - W); if (k < N - W) va(k + W); }
    for (let k = 0; k < N; k++) out[k] = dehors[k] ? 0 : teintes[idx[k]]; ctx.putImageData(image, 0, 0);
  }
  function garderVue(v) { vueVoulue = v; try { v ? localStorage.setItem('pixel-vue', v) : localStorage.removeItem('pixel-vue'); } catch { /* private page */ } }
  /** From 3D to flat and back: he turns on himself like a card. False: this machine has no 3D, he is always flat. */
  function basculer() {
    if (!px || !px.renderer || px.lost) return false; const plat = !enPlat(), mince = 'scaleX(.04) scaleY(1.05)'; garderVue(plat === !!SKINS[skin].plat ? '' : plat ? '2d' : '3d');
    const faire = () => { teindre(); aAplatir = true; if (o.vue) o.vue(plat); }; if (Kit.calme) { faire(); return true; }
    boite.animate([{ transform: 'none' }, { transform: mince }], { duration: 140, easing: 'ease-in', fill: 'forwards' }).onfinish = e => { faire(); requestAnimationFrame(() => requestAnimationFrame(() => { e.target.cancel(); boite.animate([{ transform: mince }, { transform: 'scaleX(1.1) scaleY(.96)', offset: .55 }, { transform: 'none' }], { duration: 340, easing: 'ease-out' }); })); };
    return true;
  }
  /** Another skin: the colour rises in him from his feet, then it is his. */
  function changer(nom) {
    if (!SKINS[nom]) return 0; skin = nom; try { localStorage.setItem('pixel-skin', nom); } catch { /* private page */ } if (vueVoulue === '3d') garderVue('');      // the retro skin is flat again the next time
    if (!px) return 0; const s = SKINS[nom]; window.P3.TINTS.skin = [lin(s), s.bord]; const d = px.play('k-skin'); aPeindre = true; return d;
  }

  /* ---------- his box: the two canvases of the engine ---------- */
  const st = document.createElement('style');
  st.textContent = '.p3{position:absolute;inset:0}.p3 canvas{position:absolute}.p3 .p3-scene{inset:0;width:100%;height:100%;touch-action:none;outline:0}.p3 .p3-ecran{display:none;image-rendering:pixelated;pointer-events:none}';
  document.head.append(st);
  const boite = document.createElement('div'); boite.className = 'p3'; boite.setAttribute('aria-hidden', 'true');
  boite.innerHTML = '<canvas class="p3-ecran"></canvas><canvas class="p3-scene"></canvas>';
  const [ecran, scene] = boite.children;
  /* two paces. The engine plays his animations slower than they are written (tempo), it is calmer; those of this file and of the screens go with something on the page (a dish that arrives, a card that turns): they keep their exact time */
  const miennes = new Set(); let calme = 1; const dure = (nom, d) => miennes.has(nom) ? d : d / calme;
  const plus = [], humeurs = [];      // what the screens add to him: animations, and moods he keeps
  let px = null, hote = null, attente = null, parti = false, large = 0, depart = 0, dernierGag = '';
  /* turned with the finger: that is not a touch */
  let d0 = null; boite.addEventListener('pointerdown', e => { d0 = [e.clientX, e.clientY]; }, true);
  boite.addEventListener('click', e => { if (d0 && e.detail && Math.hypot(e.clientX - d0[0], e.clientY - d0[1]) > 8) e.stopPropagation(); }, true);
  /* held in place: 2D or 3D. The finger that lets go then is not a touch either, for the page or for him */
  let tenu = false, appui = 0; const lache = () => clearTimeout(appui);
  addEventListener('pointerdown', () => { tenu = false; lache(); }, true); addEventListener('click', e => { if (tenu && e.detail) { e.stopImmediatePropagation(); e.preventDefault(); } tenu = false; }, true);      // on the page, not on him: his picture has changed under the finger, the browser gives the touch to what holds him
  boite.addEventListener('pointerdown', e => { if (e.button) return; appui = setTimeout(() => { if (o.occupe && o.occupe()) return; if (px && px.drag) px.drag.moved = true; tenu = basculer(); }, 550); }, true);
  boite.addEventListener('pointermove', e => { if (d0 && Math.hypot(e.clientX - d0[0], e.clientY - d0[1]) > 8) lache(); }, true);
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) boite.addEventListener(n, lache, true);
  boite.addEventListener('contextmenu', e => e.preventDefault());      // a long touch also asks for the menu of the browser

  // the Android app's single offline file (tools/build_cartes_bundle.py) already holds the engine: nothing to load
  const charge = window.PIXEL_3D_DEDANS === true ? Promise.resolve() : FICHIERS.reduce((p, f) => { const s = document.createElement('script'); s.src = base + f + '.js'; s.async = false; const q = new Promise((ok, non) => { s.onload = ok; s.onerror = () => non(new Error('Pixel 3D : ' + f + '.js manque')); }); document.head.append(s); return p.then(() => q); }, Promise.resolve());
  function naitre() {
    if (px || !boite.isConnected || !boite.offsetWidth || !window.P3 || !window.P3.Pixel) return;
    if (!window.P3.ANIMATIONS['k-oui']) { window.P3.TINTS.skin = [[0, 0, 0], [0, 0, 0]]; window.P3.animations(courtes()); const siennes = new Set(Object.keys(window.P3.ANIMATIONS).filter(n => !n.startsWith('k-')));
      window.P3.HUMEURS.tient = { ...window.P3.HUMEURS.content, nom: 'Tient ses cartes', tenue: [{ mains: { at: [12.6, -11.4, 5], vers: [0.15, 1, 0], palm: 'dedans', doigts: 'poing', size: 1.15 } }] };
      plus.forEach(a => window.P3.animations(a)); for (const n in window.P3.ANIMATIONS) if (!siennes.has(n)) miennes.add(n); humeurs.forEach(h => { for (const n in h) window.P3.HUMEURS[n] = { ...window.P3.HUMEURS.content, ...h[n] }; }); }
    px = new window.P3.Pixel(scene, { ecran, veille: 0, onplay: nom => { if (px && nom) px.tempo = miennes.has(nom) ? 1 : calme; if (aPeindre && nom !== 'k-skin') peindre(); } }); calme = px.tempo;      // (another animation took the place of the new skin: he has it all the same)
    const vrai = px.frame.bind(px); large = boite.offsetWidth;
    peindre();
    /* flat, he is measured without the scale of the box he is in, no code falls behind him, and he is painted in his inks */
    const taille = px.ecran.size.bind(px.ecran), dessine = px.ecran.draw.bind(px.ecran); px.ecran.rain = () => {};
    px.ecran.size = (w, h, x, y, vue, echelle) => { const W = boite.offsetWidth, H = boite.offsetHeight; if (W && H) taille(W, H, W / 2, H / 2, vue, echelle); };
    px.ecran.draw = (P, niveau) => { const r = dessine(P, niveau); if (niveau === null) repeindre(); return r; }; px.resize();
    px.frame = now => { if (parti || !large || (o.occupe && o.occupe())) { px.last = now; return; } vrai(now); if (aAplatir) { aAplatir = false; aplatir(enPlat()); } if (hote && hote.o.image) hote.o.image(px, boite.offsetHeight / 50.16); };      // nobody can see him: nothing is computed
    new ResizeObserver(() => { large = boite.offsetWidth; }).observe(boite); scene.addEventListener('webglcontextrestored', () => { if (enPlat()) { px.stop(); aAplatir = true; } });
    if (window.Kit.accessoires) { garderobe = window.Kit.accessoires.porter(px); garderobe.mettre(habit); }
    Kit.pixel = px; if (attente) { const a = attente; attente = null; habiller(a.v); lancer(a.id); }
  }
  const pret = charge.then(naitre).catch(e => console.error(e));
  function habiller(v) { px.name = v.o.humeur || (v.o.tient ? 'tient' : 'content'); px.lifeAt = px.time + 1.2; const m = px.shadow.material; m.color.set((typeof v.o.ombre === 'function' ? v.o.ombre() : v.o.ombre) || '#2b0f38'); m.userData.alpha = v.o.force === undefined ? 0.35 : v.o.force; if (px.only2d) teindre(); }
  function lancer(id) {
    const r = id in ROLES ? ROLES[id] : id;
    if (r === null) { px.stop(); return 0; }
    if (r === 'rire') { let g; do g = GAGS[Math.random() * GAGS.length | 0]; while (g === dernierGag); dernierGag = g; return dure(g, px.play(g)); }
    return dure(r, px.play(r));
  }
  function venir(v) {
    clearTimeout(depart); const neuf = parti || boite.parentElement !== v.el; parti = false; hote = v; if (boite.parentElement !== v.el) v.el.append(boite);
    if (neuf && !Kit.calme) boite.animate([{ transform: 'translateY(16%) scale(.6)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], { duration: 460, easing: 'cubic-bezier(.34,1.5,.64,1)' });      // he pops up
    large = boite.offsetWidth; if (px) { habiller(v); px.resize(); } else if (window.P3 && window.P3.Pixel) { naitre(); if (px) habiller(v); }      // born right here: with the mood of this place
  }
  return {
    pret, SKINS, changer, get skin() { return skin; },
    /** The place where he is now (what poser gave), null once he has left. */
    get hote() { return parti ? null : hote; }, basculer, get plat() { return enPlat(); },
    /** What he can wear, what he wears, and to put it on (null: nothing). */
    HABITS, habiller: habillerDe, get habit() { return habit; },
    /** Other inks for the flat skin: fn(the box he is in) gives four colours, or nothing for his greens. Called again when the page has new colours: his shadow follows too. */
    encres(fn) { encres = fn; if (px && hote) habiller(hote); },
    /** Before he is born only (while the page loads): more animations, { name: { nom, temps: [...] } }, and more moods, { name: { yeux, bouche, tenue... } }. */
    animations(a) { plus.push(a); }, humeurs(h) { humeurs.push(h); },
    /** A place where he can be. el: a positioned box. ombre, force: the colour and the strength of his shadow. */
    poser(el, opt = {}) {
      const v = { el, o: opt,
        /** Comes here and plays. Gives how long it lasts, in seconds. */
        joue(id) { venir(v); if (!px) { attente = { v, id }; return 2; } return lancer(id) || 0; },
        /** The mood he comes back to after each animation: content, dodo, fier, surpris, amoureux, clin, or one of humeurs(). null: content. */
        humeur(nom) { opt.humeur = nom; if (px && hote === v) habiller(v); },
        repos() { venir(v); if (px) px.stop(); else attente = { v, id: 'content' }; },
        /** He leaves: he is no longer drawn, once the page has finished hiding him. */
        part(ms = 500) { if (boite.parentElement !== el) return; clearTimeout(depart); depart = setTimeout(() => { parti = true; }, ms); },
        /** Where his mouth is on the page. */
        bouche() { const r = el.getBoundingClientRect(); return { x: r.left + r.width * .5, y: r.top + r.height * .46 }; },
      };
      return v;
    },
  };
};

window.Kit.pixel3d.base = (document.currentScript?.src || '').replace(/pixel3d\.js.*$/, 'pixel-3d/');

/* ---------- his outline, in one ink, for a card: the very drawing of the 3D engine (corps.js), the face cut out ---------- */
window.Kit.silhouette = (taille, encre) => {
  const C = [1.12,15.67,5.07,15.67,5.07,14.39,8.51,14.39,8.51,12.68,7.6,12.68,7.6,12.03,4.11,12.03,4.11,10.46,6.51,10.46,6.51,9.05,8.16,9.05,8.16,7.7,9.41,7.7,9.41,5.5,10.36,5.5,10.36,3.23,11.13,3.23,11.13,.31,10.22,.31,10.22,-2.67,8.67,-2.67,8.67,-4.8,9.79,-4.8,9.79,-7.53,10.95,-7.53,10.95,-9.23,12.02,-9.23,12.02,-12.3,9.27,-12.3,9.27,-13.48,8.06,-13.48,8.06,-14.54,5.11,-14.54,5.11,-13.32,4.06,-13.32,4.06,-12.32,1.61,-12.32,1.61,-13.27,.73,-13.27,.73,-14.43,-.33,-14.43,-.33,-15.63,-3.34,-15.63,-3.34,-14.43,-4.76,-14.43,-4.76,-12.55,-5.65,-12.55,-5.65,-11.62,-8.16,-11.62,-8.16,-12.55,-9.2,-12.55,-9.2,-13.71,-11.41,-13.71,-11.41,-12.42,-12.55,-12.42,-12.55,-8.98,-11.37,-8.98,-11.37,-7.17,-10.15,-7.17,-10.15,-4.32,-8.98,-4.32,-8.98,-2.09,-10.47,-2.09,-10.47,.8,-11.52,.8,-11.52,3.68,-10.75,3.68,-10.75,6.25,-9.58,6.25,-9.58,8.4,-8.27,8.4,-8.27,10.54,-6.7,10.54,-6.7,11.81,-4.11,11.81,-4.11,12.93,-1.04,12.93,-1.04,14.41,1.12,14.41];
  const G = [-12.41,-3.9,-11.5,-3.9,-11.5,-6.41,-12.59,-6.41,-12.59,-7.69,-15.55,-7.69,-15.55,-6.86,-16.61,-6.86,-16.61,-4.67,-15.51,-4.67,-15.51,-3.19,-12.41,-3.19];
  const D = [15.87,-4.27,16.84,-4.27,16.84,-6.69,15.99,-6.69,15.99,-8.01,12.84,-8.01,12.84,-7.21,11.72,-7.21,11.72,-4.69,12.8,-4.69,12.8,-3.61,15.87,-3.61];
  const trace = l => { let s = ''; for (let i = 0; i < l.length; i += 2) s += (i ? 'L' : 'M') + l[i] + ' ' + -l[i + 1]; return s + 'Z'; };
  const r = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`, a = .26;
  const visage = r(a - 6.1, -6.2, 2.6, 5) + r(a + 3.5, -6.2, 2.6, 5) + r(a - 2.6, -1.6, 1.3, 1.3) + r(a - 1.3, -.3, 2.6, 1.3) + r(a + 1.3, -1.6, 1.3, 1.3);
  const e = document.createElement('span'); e.style.cssText = `display:block;flex:none;width:${taille}px;height:${taille}px`; e.setAttribute('aria-hidden', 'true');
  e.innerHTML = `<svg viewBox="-17 -16.9 34 34" width="100%" height="100%" shape-rendering="crispEdges"><path fill="${encre}" fill-rule="evenodd" d="${trace(C) + trace(G) + trace(D) + visage}"/></svg>`;
  return e;
};
