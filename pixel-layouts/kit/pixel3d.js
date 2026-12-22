/* The 3D Pixel inside a layout. His engine (pixel-3d/) is a copy that nobody changes here: see pixel-3d/SOURCE.md.
     const { poser } = Kit.pixel3d({ occupe: () => enVol });
     const v = poser(element, { ombre: '#3a1030', force: .3 });      // element: a positioned box, higher than wide (4 : 5)
     v.joue('succes');  v.part();  v.bouche();
   ombre, force: his shadow. tient: true, he holds something in front of him (the cards) when he does nothing. humeur: the mood he comes back to. image(px, unite): told after each picture.
   One page has one Pixel and one canvas: he goes to the box that calls him. He is not drawn at all when his box is hidden, once he has left (part),
   or while "occupe" says that something heavier is moving. Load order: kit.js, then this file. */
window.Kit.pixel3d = (o = {}) => {
  const base = window.Kit.pixel3d.base;
  const FICHIERS = ['three.min', 'solide', 'lumiere', 'corps', 'mains', 'visage', 'cubes', 'effets', 'poses', 'langage', 'animations', 'animations/gestes-a', 'animations/gestes-b', 'animations/gestes-c', 'animations/emotions-a', 'animations/emotions-b', 'animations/gags-a', 'animations/gags-b', 'animations/ecran', 'ecran', 'pixel'];

  /* ---------- what he plays when a layout asks for something: one of his animations, or one of the short ones below ---------- */
  const ROLES = {
    salut: 'k-salut', bonjour: 'coucou', succes: 'k-oui', fier: 'bravo', confus: 'k-presque', surpris: 'k-oh', idee: 'k-idee',
    'petit-creux': 'k-faim', mange: 'k-mange', repu: 'k-repu', amoureux: 'k-merci', notification: 'k-bus', content: null,
  };
  const GAGS = ['fourire', 'fierte', 'danse', 'ballon', 'atchoum', 'tourne', 'pouce', 'machoire', 'saute'];      // touched: never the same twice in a row

  /* ---------- short reactions, written in his language (pixel-3d: README of the original) ---------- */
  const courtes = () => ({
    'k-salut': { nom: 'Petit salut', temps: [
      [0, '~vif', { squash: -0.14, lean: -0.12, lookX: 0.6 }, 'bouche:sourire', { d: { la: [13.6, -8, 4], vers: 'haut', palm: 'avant', doigts: 'poing', size: 1.2 } }],
      [0.2, '~sec', { squash: 0.12, lean: 0.06, lookX: 0, jolt: [0, 40] }, 'visage:joie', { d: { la: [14.6, 10.8, 4], doigts: 'ecartee', size: 1.5 } }],
      [0.4, '~vif', { squash: 0, d: { turn: [0, 0.42, 2.4] } }], [1.6, null]] },
    'k-oui': { nom: 'Oui !', temps: [
      [0, '~vif', 'tasse', 'yeux:serres', 'bouche:serree', { mains: { de: [-1.5, -1, 2] } }],
      [0.18, '~sec', 'droit', { squash: 0.2, y: 3, jolt: [0, 50] }, 'yeux:etoiles', 'bouche:rire', { mains: { at: [13.4, 5.5, 4], vers: 'dehors', palm: 'avant', doigts: 'pouce', size: 1.5 } }],
      [0.42, '~elastique', { squash: 0, y: 0 }], [1.5, null]] },
    'k-presque': { nom: 'Presque', temps: [
      [0, '~vif', { squash: -0.08, tip: -0.18, lean: -0.08, lookX: 0.7, lookY: -1 }, 'yeux:grands', 'bouche:coin', { d: { at: [3.2, -4.2, 4.4], vers: [-0.7, 0.8, 0], palm: 'arriere', doigts: 'index', size: 1.2 } }],
      [1.05, '~sec', { squash: 0.08, tip: 0.1, lean: 0.05, lookX: 0, lookY: 0, jolt: [0, 30] }, 'visage:doux', { d: { la: [14, 9.5, 4], vers: 'haut', palm: 'avant', doigts: 'index', size: 1.4 } }],
      [1.25, '~vif', { squash: 0 }], [2.3, null]] },
    'k-oh': { nom: 'Oh', temps: [
      [0, '~sec', { y: 3.5, squash: 0.16, jolt: [0, 40] }, 'visage:choc', { mains: { at: [14, 6, 2], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.3 } }],
      [0.3, '~vif', { y: 0, squash: 0 }], [0.95, 'visage:joie'], [1.5, null]] },
    'k-idee': { nom: 'Regarde l’heure', temps: [
      [0, '~vif', { squash: -0.1, lean: 0.08 }, 'yeux:normaux', 'bouche:sourire'],
      [0.18, '~sec', { squash: 0.06, lean: -0.08, lookX: -0.9, lookY: -0.9 }, 'yeux:grands', 'bouche:sourire', { g: { la: [-15, 11, 4], vers: [0.5, 1, 0], palm: 'avant', doigts: 'index', size: 1.45 } }],
      [0.4, '~vif', { squash: 0 }], [1.8, null]] },
    'k-faim': { nom: 'Petit creux', temps: [
      [0, '~mou', { belly: -0.9, waist: 0.35, bow: 0.12, lookY: 0.9 }, 'yeux:doux', 'bouche:bouh', { mains: { at: [6, -7.6, 5.5], vers: 'dedans', palm: 'arriere', doigts: 'ouverte', size: 1.1 } }],
      [0.6, { jelly: 0.45, belly: [-0.8, 0.2, 5] }, 'bouche:tremble'], [1.5, '~vif', { jelly: 0, belly: -0.8 }],
      [1.7, { bow: 0, lookY: 1, waist: 0.2 }, 'yeux:grands', 'bouche:langue'], [2.9, null]] },
    'k-mange': { nom: 'Mange', temps: [      // the dish leaves the finger at 0 and is in his mouth at 0.6
      [0, '~vif', { squash: -0.08, lookY: 1 }, 'yeux:grands', 'bouche:ronde'],
      [0.22, { squash: 0.14, jaw: 0.35, bow: -0.08, lookY: 0.4 }, 'yeux:enormes', 'bouche:gouffre', { mains: { de: [1.4, 5, 1] } }],
      [0.62, '~sec', { squash: -0.24, jaw: 0, bow: 0, cheeks: 0.9, lookY: 0, shake: 0.2 }, 'yeux:serres', 'bouche:serree', { mains: { at: [8.4, -1, 4], vers: [-0.3, 1, 0], palm: 'arriere', doigts: 'ouverte' } }],
      [0.75, '~vif', { squash: 0, shake: 0, cheeks: [0.6, 0.35, 4] }, 'yeux:heureux'],
      [1.5, '~sec', { cheeks: 0, neck: -1.5, belly: 0.4, squash: -0.05 }, 'bouche:serree'], [1.72, '~elastique', { neck: 0, belly: 0.2, squash: 0 }, 'visage:joie', 'mains:repos'],
      [2.5, null]] },
    'k-repu': { nom: 'Plus faim', temps: [
      [0, '~vif', { belly: 0.6, round: 0.35, squash: -0.05 }, 'visage:doux', { mains: { at: [7.4, -8, 6.5], vers: 'dedans', palm: 'arriere', doigts: 'ouverte', size: 1.1 } }],
      [0.35, { yaw: [0.436, 0.4, 1.6], belly: [0.6, 0.1, 2.6] }], [1.7, { yaw: 0 }], [2.1, null]] },
    'k-merci': { nom: 'Merci', temps: [
      [0, '~vif', { squash: -0.12, bow: 0.1 }, 'yeux:fermes', 'bouche:sourire', { mains: { at: [2.6, -5.4, 4.4], vers: [-0.5, 1, 0], palm: 'arriere', doigts: 'ouverte', size: 1.15 } }],
      [0.35, '~elastique', { squash: 0.06, bow: 0, tip: 0.14, lean: 0.06, rougir: 1 }, 'visage:amour', 'fx:coeurs:3'], [2.2, null]] },
    'k-lire': { nom: 'Lit', temps: [      // his two hands are an open book
      [0, '~vif', { bow: 0.1, lookY: 0.9, lookX: -0.8, mains: { at: [5, -7.5, 7], vers: [0.35, 0.8, 0.4], palm: 'arriere', doigts: 'ouverte', size: 1.5 } }, 'yeux:grands', 'bouche:serree'],
      [0.5, { lookX: 0.8 }], [1.0, '~sec', { lookX: -0.8 }], [1.15, '~vif', { lookX: 0.8 }], [1.75, '~sec', { lookX: 0, lookY: 0, bow: -0.06, squash: 0.08, jolt: [0, 30] }, 'visage:joie', { mains: { at: [13.4, 4, 4], vers: 'dehors', palm: 'avant', doigts: 'pouce', size: 1.4 } }],
      [2.0, { squash: 0 }], [3.0, null]] },
    'k-parle': { nom: 'Parle', temps: [
      [0, '~vif', { squash: -0.08, lookX: -0.4 }, 'yeux:normaux', 'bouche:ronde', { d: { at: [13, 3, 4], vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 1.35, turn: [0, 0.3, 2.2] } }],
      [0.2, 'bouche:rire', 'fx:dit:SALUT:0.16', { lean: [0, 0.06, 2.2] }], [0.45, 'bouche:ronde'], [0.65, 'bouche:rire'], [0.9, 'bouche:ronde'], [1.1, 'visage:joie'], [2.4, null]] },
    'k-skin': { nom: 'Nouveau skin', temps: [
      [0, '~vif', { squash: -0.16, teinte: 'skin', coupe: { flood: 0 } }, 'yeux:fermes', 'bouche:serree', { mains: { de: [-1, -1, 1] } }],
      [0.2, '~normal', { flood: 1, squash: 0.06 }, 'yeux:grands', 'bouche:ronde', { mains: { at: [13.5, 2, 3], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.3 } }],
      [1.05, '~vif', { fx: () => peindre(), coupe: { flood: 0 }, flood: 0, tour: 1, y: 2, jolt: [0, 40] }, 'visage:joie', 'mains:repos'], [1.4, { y: 0 }], [2.1, null]] },
    'k-bus': { nom: 'Le bus !', temps: [
      [0, '~sec', { y: 1.5, squash: 0.12, jolt: [0, 30] }, 'visage:choc', { mains: { at: [14, 5, 3], vers: 'haut', palm: 'avant', doigts: 'ecartee', size: 1.5 } }],
      [0.6, '~vif', { y: 0, squash: 0, lookX: -1 }, 'bouche:rire', 'yeux:grands', { g: { la: [-13, 4, 6], vers: 'dehors', palm: 'avant', doigts: 'index', size: 1.6, turn: [0, 0.12, 3] }, d: { at: [14.5, 6, 3], turn: [0, 0.4, 2.6], doigts: 'ecartee', size: 1.4 } }],
      [2.4, '~vif', 'visage:joie', { lookX: 0 }], [2.8, null]] },
  });

  /* ---------- his skins: his body and the light of his edges. His eyes and his cubes stay lime: that is how one knows it is him ---------- */
  const SKINS = {      // vif: how much brighter than the colour written, since the light of the scene darkens it
    violet: { nom: 'Violet', peau: '#7a3cff', vif: 3, bord: [0.72, 0.5, 1] },
    corail: { nom: 'Corail', peau: '#ff3a52', vif: 3.4, bord: [1, 0.5, 0.36] },
    ocean: { nom: 'Océan', peau: '#0b7bff', vif: 3, bord: [0.3, 0.85, 1] },
    menthe: { nom: 'Menthe', peau: '#06a04a', vif: 2.6, bord: [0.1, 1, 0.24] },
    mangue: { nom: 'Mangue', peau: '#ff6a00', vif: 2.8, bord: [1, 0.72, 0.1] },
    nuit: { nom: 'Nuit', peau: '#2f2450', vif: 1.6, bord: [0.55, 1, 0.1] },
  };
  let skin = o.skin && SKINS[o.skin] ? o.skin : 'violet';
  try { const garde = localStorage.getItem('pixel-skin'); if (SKINS[garde]) skin = garde; } catch { /* private page */ }
  const lin = s => { const c = new window.THREE.Color(s.peau); return [c.r * s.vif, c.g * s.vif, c.b * s.vif]; };
  function peindre() { const u = px.skins.skin.uniforms, s = SKINS[skin]; u.skin.value.set(...lin(s)); u.rimTint.value.set(...s.bord); }
  /** Another skin: the colour rises in him from his feet, then it is his. */
  function changer(nom) {
    if (!SKINS[nom]) return 0; skin = nom; try { localStorage.setItem('pixel-skin', nom); } catch { /* private page */ }
    if (!px) return 0; const s = SKINS[nom]; window.P3.TINTS.skin = [lin(s), s.bord]; return px.play('k-skin');
  }

  /* ---------- his box: the two canvases of the engine ---------- */
  const st = document.createElement('style');
  st.textContent = '.p3{position:absolute;inset:0}.p3 canvas{position:absolute}.p3 .p3-scene{inset:0;width:100%;height:100%;touch-action:none;outline:0}.p3 .p3-ecran{display:none;image-rendering:pixelated;pointer-events:none}.p3.plat{overflow:hidden;border-radius:28px;inset:9% 15% 17%}';
  document.head.append(st);
  const boite = document.createElement('div'); boite.className = 'p3'; boite.setAttribute('aria-hidden', 'true');
  boite.innerHTML = '<canvas class="p3-ecran"></canvas><canvas class="p3-scene"></canvas>';
  const [ecran, scene] = boite.children;
  const plus = [], humeurs = [];      // what the screens add to him: animations, and moods he keeps
  let px = null, hote = null, attente = null, parti = false, large = 0, depart = 0, dernierGag = '';
  /* turned with the finger: that is not a touch */
  let d0 = null; boite.addEventListener('pointerdown', e => { d0 = [e.clientX, e.clientY]; }, true);
  boite.addEventListener('click', e => { if (d0 && e.detail && Math.hypot(e.clientX - d0[0], e.clientY - d0[1]) > 8) e.stopPropagation(); }, true);

  const charge = FICHIERS.reduce((p, f) => { const s = document.createElement('script'); s.src = base + f + '.js'; s.async = false; const q = new Promise((ok, non) => { s.onload = ok; s.onerror = () => non(new Error('Pixel 3D : ' + f + '.js manque')); }); document.head.append(s); return p.then(() => q); }, Promise.resolve());
  function naitre() {
    if (px || !boite.isConnected || !boite.offsetWidth || !window.P3 || !window.P3.Pixel) return;
    if (!window.P3.ANIMATIONS['k-oui']) { window.P3.TINTS.skin = [[0, 0, 0], [0, 0, 0]]; window.P3.animations(courtes());
      window.P3.HUMEURS.tient = { ...window.P3.HUMEURS.content, nom: 'Tient ses cartes', tenue: [{ mains: { at: [12.6, -11.4, 5], vers: [0.15, 1, 0], palm: 'dedans', doigts: 'poing', size: 1.15 } }] };
      plus.forEach(a => window.P3.animations(a)); humeurs.forEach(h => { for (const n in h) window.P3.HUMEURS[n] = { ...window.P3.HUMEURS.content, ...h[n] }; }); }
    px = new window.P3.Pixel(scene, { ecran, veille: 0 }); const vrai = px.frame.bind(px); large = boite.offsetWidth;
    peindre();
    if (px.only2d) {      // no 3D here: he lives in his old green screen. It is measured without the scale of the box it is in
      boite.classList.add('plat'); const taille = px.ecran.size.bind(px.ecran);
      px.ecran.size = (w, h, x, y, vue) => { const W = boite.offsetWidth, H = boite.offsetHeight; if (W && H) taille(W, H, W / 2, H / 2, vue, Math.min(W / 37, H / 44)); };
      px.resize();
    }
    px.frame = now => { if (parti || !large || (o.occupe && o.occupe())) { px.last = now; return; } vrai(now); if (hote && hote.o.image) hote.o.image(px, boite.offsetHeight / 50.16); };      // nobody can see him: nothing is computed
    new ResizeObserver(() => { large = boite.offsetWidth; }).observe(boite);
    Kit.pixel = px; if (attente) { const a = attente; attente = null; habiller(a.v); lancer(a.id); }
  }
  const pret = charge.then(naitre).catch(e => console.error(e));
  function habiller(v) { px.name = v.o.humeur || (v.o.tient ? 'tient' : 'content'); px.lifeAt = px.time + 1.2; const m = px.shadow.material; m.color.set(v.o.ombre || '#2b0f38'); m.userData.alpha = v.o.force === undefined ? 0.35 : v.o.force; }
  function lancer(id) {
    const r = id in ROLES ? ROLES[id] : id;
    if (r === null) { px.stop(); return 0; }
    if (r === 'rire') { let g; do g = GAGS[Math.random() * GAGS.length | 0]; while (g === dernierGag); dernierGag = g; return px.play(g); }
    return px.play(r);
  }
  function venir(v) {
    clearTimeout(depart); const neuf = parti || boite.parentElement !== v.el; parti = false; hote = v; if (boite.parentElement !== v.el) v.el.append(boite);
    if (neuf && !Kit.calme) boite.animate([{ transform: 'translateY(16%) scale(.6)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], { duration: 460, easing: 'cubic-bezier(.34,1.5,.64,1)' });      // he pops up
    large = boite.offsetWidth; if (px) { habiller(v); px.resize(); } else if (window.P3 && window.P3.Pixel) naitre();
  }
  return {
    pret, SKINS, changer, get skin() { return skin; },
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

window.Kit.pixel3d.base = document.currentScript.src.replace(/pixel3d\.js.*$/, 'pixel-3d/');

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
