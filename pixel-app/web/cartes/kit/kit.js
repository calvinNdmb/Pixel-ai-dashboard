/* The kit every layout shares: Pixel (his real face, from his 75 animations, and a small Pixel with a body), the pixel icons,
   the same content everywhere (so the layouts can be compared), the three screens, and the talk with the gallery.
   Load order: pixel52.js, icones.js, contenu.js, kit.js, then the layout's own script. */
window.Kit = (() => {
  'use strict';
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- the screen: html[data-format] is pi (800x480), couche (891x411) or debout (411x891) ---------- */
  const root = document.documentElement;
  const lire = () => window.Cadre?.format || (innerHeight > innerWidth ? 'debout' : innerHeight < 445 ? 'couche' : 'pi');      // cadre.js : la taille la plus proche, l'image ajustée à l'écran
  const suivre = []; let vu = '';
  function format() { const f = lire(); root.dataset.format = f; if (vu !== f) { vu = f; suivre.forEach(fn => fn(f)); } return f; }
  format(); addEventListener('resize', format);

  /* ---------- springs, as CSS easings ---------- */
  const st = document.createElement('style');
  st.textContent = `:root{--ressort:linear(0,.0544,.188,.3617,.5447,.7154,.8602,.9727,1.0518,1.1001,1.1227,1.1254,1.1145,1.0953,1.0726,1.0498,1.0292,1.0122,.9995,.9909,.986,.9841,.9845,.9863,.9889,.9918,.9947,.9971,.9991,1.0005,1);
    --ressort-doux:linear(0,.0357,.1247,.2438,.3753,.5065,.6285,.7362,.827,.9001,.9565,.9976,1.0256,1.0429,1.0518,1.0543,1.0523,1.0475,1.0411,1.0339,1.0268,1.0202,1.0143,1.0094,1.0054,1.0024,1);
    --sortie:cubic-bezier(.16,1,.3,1)}
    html,body{height:100%;margin:0;overflow:hidden}*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
    .kit-pixels{image-rendering:pixelated;display:block}`;
  document.head.prepend(st);

  /* ---------- icons ---------- */
  const cache = new Map();
  function peindre(art, pal) {
    const key = art.join() + JSON.stringify(pal); if (cache.has(key)) return cache.get(key);
    const h = art.length, w = art[0].length, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    art.forEach((r, y) => { for (let x = 0; x < w; x++) { const v = pal[r[x]]; if (v) { g.fillStyle = v; g.fillRect(x, y, 1, 1); } } });
    const url = c.toDataURL(); cache.set(key, url); return url;
  }
  function image(url, taille, alt) { const i = new Image(); i.src = url; i.alt = alt || ''; i.className = 'kit-pixels'; i.draggable = false; i.style.flex = 'none'; i.style.objectFit = 'contain'; if (taille) { i.style.width = i.style.height = taille + 'px'; } return i; }
  /* Kit.url(nom, pal) -> data URL; Kit.icone(nom, taille, pal) -> <img>. pal overrides letters: {a:'#fff', d:'#ccc'};
     pal as a string makes a one-colour icon. taille: a multiple of 16 stays crisp. */
  function url(nom, pal) {
    const i = PixelIcones[nom]; if (!i) throw new Error('Icône inconnue : ' + nom);
    let p = { ...i.pal, ...(typeof pal === 'object' ? pal : {}) };
    if (typeof pal === 'string') p = Object.fromEntries(Object.keys(i.pal).map(k => [k, 'wk'.includes(k) && Object.keys(i.pal).length > 2 ? null : pal]));
    return peindre(i.art, p);
  }
  const icone = (nom, taille = 48, pal) => image(url(nom, pal), taille);
  const PLAT = { o: '#4a2438', a: '#ffb13d', p: '#ff6f91', d: '#6fae5a', l: '#fff4dc', k: '#4a2438' };
  const PLATS = { pomme: { a: '#ff5a5f', o: '#8f1f33' }, pizza: { d: '#d98a3d', p: '#ff5a5f', a: '#ffd05c' }, glace: { d: '#d98a3d', a: '#ffc276' }, cookie: { a: '#dea05f', o: '#7a4523', k: '#5a2f17' }, burger: { a: '#eba24a', k: '#7a3b22', p: '#ff5a5f', o: '#6b3418' }, sushi: { p: '#ff8a5c', d: '#2f4a3c' } };
  const plat = (id, taille = 48, pal) => image(peindre(PixelPlats[id].art, { ...PLAT, ...(PLATS[id] || {}), ...(pal || {}) }), taille, PixelPlats[id].label);
  /* <i data-icone="bus" data-taille="48"></i> and <i data-plat="pizza"></i> become images */
  function poserIcones(el = document) {
    el.querySelectorAll('i[data-icone],i[data-plat]').forEach(i => {
      if (i.firstChild) return; const t = +i.dataset.taille || 0, d = i.dataset;
      i.style.display = i.style.display || 'inline-block'; i.setAttribute('aria-hidden', 'true');
      i.append(d.icone ? icone(d.icone, t, d.couleur || undefined) : plat(d.plat, t));
      if (!t) i.firstChild.style.width = '100%';
    });
  }

  /* ---------- one clock for every Pixel on the page ---------- */
  const vivants = new Set(); let raf = 0, dernier = 0;
  function tic(now) { raf = requestAnimationFrame(tic); if (now - dernier < 48) return; const dt = Math.min(.12, (now - dernier) / 1000); dernier = now; vivants.forEach(v => { if (v.canvas.isConnected && v.canvas.offsetParent !== null) v.pas(dt, now); }); }
  const doigt = { x: 0, y: 0, t: -1e9 };
  ['pointermove', 'pointerdown'].forEach(e => addEventListener(e, p => { doigt.x = p.clientX; doigt.y = p.clientY; doigt.t = performance.now(); }, { passive: true }));
  function vivre(v) { vivants.add(v); if (!raf) raf = requestAnimationFrame(tic); v.pas(0, performance.now()); return v; }
  function regard(canvas, now, etat) {               // where he looks: your finger for 1.5 s, else around him
    if (now - doigt.t < 1500) { const r = canvas.getBoundingClientRect(); return { x: clamp((doigt.x - r.left - r.width / 2) / 260, -1.4, 1.4), y: clamp((doigt.y - r.top - r.height / 2) / 200, -1, 1), suit: true }; }
    if (now > etat.apres) { etat.apres = now + rand(1800, 5200); etat.x = Math.random() < .5 ? 0 : rand(-1, 1); etat.y = Math.random() < .6 ? 0 : rand(-.6, .6); }
    return { x: etat.x, y: etat.y, suit: false };
  }
  function clignement(etat, now) { if (now > etat.cil) { etat.cil0 = now; etat.cil = now + (Math.random() < .2 ? 320 : rand(2200, 5600)); } const k = (now - etat.cil0) / 170; return k < 1 ? Math.sin(Math.PI * k) : 0; }

  /* ---------- his face: the real one, from Pixel's 75 animations ----------
     const v = Kit.visage(canvas, { couleurs: {1:'#fff', 2:..., 3:...}, cadre: {x,y,w,h}, arrondi: 0..0.5, espace: 0..0.3 })
     v.joue('succes') once then back to idle; v.joue('sommeil', true) loops; v.repos() idles. Ids: Pixel52.animations.
     The canvas needs a CSS size with the ratio of cadre (default 72 x 42: x 12, y 6). It has no background of its own.
     couleurs: 1 eyes and mouth, 2 shine, 3 cheeks, 4 gold, 5 blue, 6 dim, 7 dimmer. */
  function visage(canvas, o = {}) {
    const P = window.Pixel52, cadre = o.cadre || { x: 12, y: 6, w: 72, h: 42 };
    let col = { 1: '#42ff84', 2: '#a4ffc2', 3: '#ff80ad', 4: '#eac27c', 5: '#74d6e8', 6: '#176542', 7: '#437052', ...(o.couleurs || {}) };
    const idles = P.animations.filter(a => a.group === 'Idle' && /^(idle|content|curieux)/.test(a.id) && !/somnole|impatient/.test(a.id));
    let id = o.anim || 'content', t = 1, boucle = !!o.boucle, avant = null, fondu = 1;
    const e = { apres: 0, x: 0, y: 0, cil: performance.now() + 1500, cil0: -1e9 };
    canvas.classList.add('kit-pixels'); canvas.style.imageRendering = 'auto';
    canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Pixel');
    const change = n => { if (!P.animations.some(a => a.id === n)) throw new Error('Animation inconnue : ' + n); avant = { id, t }; fondu = 0; id = n; t = 0; };
    const duree = n => P.animations.find(a => a.id === n).duration;
    const v = {
      canvas,
      joue(n, enBoucle = false) { change(n); boucle = enBoucle; if (calme) { t = duree(n) * .45; fondu = 1; v.pas(0, performance.now()); } return v; },
      repos() { change('content'); boucle = false; return v; },
      couleurs(c) { col = { ...col, ...c }; return v; },
      get anim() { return id; },
      pas(dt, now) {
        if (!calme) { t += dt; fondu = Math.min(1, fondu + dt * 4.5); }
        if (t >= duree(id) && !boucle && !calme) change(idles[Math.random() * idles.length | 0].id);
        const r = regard(canvas, now, e), vie = calme ? null : { blink: clignement(e, now), lx: r.x, ly: r.y, follow: r.suit };
        const f = P.frame(id, t, null, vie), g0 = fondu < 1 && avant ? P.frame(avant.id, avant.t, null, vie) : null;
        const dpr = Math.min(2, devicePixelRatio || 1), W = canvas.clientWidth || 300, cell = Math.max(1, Math.round(W * dpr / cadre.w));
        if (canvas.width !== cell * cadre.w || canvas.height !== cell * cadre.h) { canvas.width = cell * cadre.w; canvas.height = cell * cadre.h; }
        const g = canvas.getContext('2d'); g.clearRect(0, 0, canvas.width, canvas.height);
        const esp = cell * (o.espace ?? .08), s = cell - esp, ar = s * (o.arrondi ?? 0);
        for (let k = 1; k < 8; k++) {
          if ((id === 'notification' && k === 4 && cadre.x + cadre.w < 94) || (id === 'petit-creux' && k > 5)) continue;   // the envelope would be cut by a tighter frame; his tummy’s rumble looks like a beard
          g.fillStyle = col[k]; g.beginPath(); let un = false;
          for (let y = 0; y < cadre.h; y++) for (let x = 0; x < cadre.w; x++) {
            const i = (y + cadre.y) * 96 + x + cadre.x, src = g0 && ((x * 7 + y * 13) % 17) / 17 > fondu ? g0 : f;
            if (src[i] !== k || (id === 'petit-creux' && k === 1 && y + cadre.y > 46)) continue; un = true;
            if (ar) g.roundRect(x * cell + esp / 2, y * cell + esp / 2, s, s, ar); else g.rect(x * cell + esp / 2, y * cell + esp / 2, s, s);
          }
          if (un) g.fill();
        }
      },
    };
    return vivre(v);
  }

  /* ---------- small Pixel: a body of 24 x 24 pixels, who walks, jumps, sleeps ----------
     const p = Kit.petit(canvas, { couleurs: { a, d, w, k, c } }); p.fait('marche'), 'repos', 'content', 'saut', 'coucou', 'bravo',
     'dodo', 'surpris', 'triste', 'reflechit', 'parle'; p.sens(-1) looks left. p.fait('bravo', 1200) goes back to repos after 1200 ms.
     Give the canvas a square CSS size, a multiple of 24 for crisp pixels (72, 96, 120, 144, 192...). */
  function petit(canvas, o = {}) {
    let c = { a: '#42ff84', d: '#1fae58', w: '#c8ffda', k: '#0b2116', c: '#ff80ad', o: '#ffffff', ...(o.couleurs || {}) }, pose = o.pose || 'repos', dir = 1, t = 0, fin = 0;
    const e = { apres: 0, x: 0, y: 0, cil: performance.now() + 1200, cil0: -1e9 };
    canvas.width = canvas.height = 24; canvas.classList.add('kit-pixels'); canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Pixel');
    const g = canvas.getContext('2d'), CORPS = [[8, 15], [6, 17], [5, 18], [4, 19], [4, 19], [4, 19], [4, 19], [4, 19], [4, 19], [4, 19], [4, 19], [4, 19], [4, 19], [4, 19], [4, 19]];
    const p = {
      canvas,
      fait(n, ms = 0) { pose = n; t = 0; fin = ms ? performance.now() + ms : 0; if (calme) p.pas(0, performance.now()); return p; },
      sens(s) { dir = s < 0 ? -1 : 1; return p; }, couleurs(n) { c = { ...c, ...n }; return p; }, get pose() { return pose; },
      pas(dt, now) {
        if (!calme) t += dt; if (fin && now > fin) { fin = 0; pose = 'repos'; t = 0; }
        const r = regard(canvas, now, e), cil = pose === 'dodo' ? 1 : calme ? 0 : clignement(e, now), px = (x, y, w, h, k) => { g.fillStyle = c[k]; g.fillRect(dir < 0 ? 24 - x - w : x, y, w, h); };
        const marche = pose === 'marche', saut = pose === 'saut' || pose === 'bravo', pas = Math.floor(t * 8) % 4;
        const b = calme ? 0 : marche ? [0, -1, 0, -1][pas] : saut ? -Math.round(Math.abs(Math.sin(t * 7)) * 3) : pose === 'surpris' ? (t < .25 ? -2 : 0) : Math.sin(t * (pose === 'dodo' ? 1.6 : 3)) > .3 ? 1 : 0;
        g.clearRect(0, 0, 24, 24); const Y = 4 + b, tasse = !marche && !saut && b === 1;
        CORPS.forEach(([x0, x1], i) => { const y = Y + i - (tasse && i > 9 ? 1 : 0); if (y < 0) return; px(x0, y, x1 - x0 + 1, 1, 'a'); px(x1 - (i > 2 ? 1 : 0), y, i > 2 ? 2 : 1, 1, 'd'); });
        const bas = Y + 15 - (tasse ? 1 : 0), f = calme ? 0 : Math.floor(t * (marche ? 8 : 2.5)) % 2;   // the wavy hem
        for (let x = 4; x < 20; x++) { const n = (x + f * 2) % 4 < 2 ? 2 : 1; px(x, bas, 1, n, x > 17 ? 'd' : 'a'); }
        if (marche) { px(7 + (pas < 2 ? 1 : -1), bas + 2, 3, 1, 'd'); px(14 + (pas < 2 ? -1 : 1), bas + 2, 3, 1, 'd'); }
        px(6, Y + 2, 2, 1, 'w'); px(5, Y + 3, 1, 3, 'w');
        const haut = pose === 'bravo' || pose === 'surpris', main = pose === 'coucou' ? Math.floor(t * 6) % 2 : 0;   // hands
        px(2, haut ? Y + 3 : Y + 9 + (marche && pas < 2 ? -1 : 0), 2, 3, 'a'); px(20, haut ? Y + 3 : pose === 'coucou' ? Y + 2 + main : Y + 9 + (marche && pas > 1 ? -1 : 0), 2, 3, 'd');
        const lx = Math.round(clamp(r.x * dir, -1, 1)) + (marche ? 1 : 0), ly = Math.round(clamp(r.y, -1, 1)), ex = 8 + lx, fx = 14 + lx, ey = Y + 5 + (pose === 'reflechit' ? -1 : ly > 0 ? 1 : 0);
        if (pose === 'content' || pose === 'bravo') [ex, fx].forEach(x => { px(x - 1, ey + 2, 1, 1, 'k'); px(x, ey + 1, 2, 1, 'k'); px(x + 2, ey + 2, 1, 1, 'k'); });
        else if (cil > .5) [ex, fx].forEach(x => px(x - 1, ey + 2, 3, 1, 'k'));
        else { const h = pose === 'surpris' ? 5 : 4; [ex, fx].forEach(x => { px(x, ey, 2, h, 'k'); px(x, ey, 1, 1, 'o'); }); if (pose === 'triste') { px(ex + 1, ey - 2, 2, 1, 'k'); px(ex - 1, ey - 1, 2, 1, 'k'); px(fx - 1, ey - 2, 2, 1, 'k'); px(fx + 1, ey - 1, 2, 1, 'k'); } }
        const m = Y + 11; if (pose === 'surpris' || (pose === 'parle' && Math.floor(t * 7) % 2)) px(11 + lx, m - 1, 2, 2, 'k'); else if (pose === 'triste') { px(11 + lx, m - 1, 2, 1, 'k'); px(10 + lx, m, 1, 1, 'k'); px(13 + lx, m, 1, 1, 'k'); }
        else if (pose === 'dodo') px(11, m, 2, 1, 'k'); else { px(10 + lx, m - 1, 1, 1, 'k'); px(13 + lx, m - 1, 1, 1, 'k'); px(11 + lx, m, 2, 1, 'k'); if (saut) px(11 + lx, m - 1, 2, 1, 'c'); }
        px(5 + (lx > 0 ? 1 : 0), m - 1, 2, 1, 'c'); px(16 + (lx < 0 ? -1 : 0), m - 1, 2, 1, 'c');
        if (pose === 'dodo' && !calme) { const z = Math.floor(t * 1.5) % 3; px(19 + z, 3 - z, 2, 1, 'o'); px(20 + z, 2 - z, 1, 1, 'o'); }
      },
    };
    return vivre(p);
  }

  /* ---------- the talk with the gallery ----------
     Kit.pret(aller): aller(ecran) shows one of ECRANS. Call Kit.ici(ecran) each time the layout itself changes screen. */
  const ECRANS = ['accueil', 'menu', 'ecole', 'exo', 'pixel', 'alerte'];
  let montre = null, courant = '';
  function ici(ecran) { courant = ecran; if (parent !== window) parent.postMessage({ type: 'ecran', ecran }, '*'); }
  function pret(aller) { montre = aller; const vers = ECRANS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'accueil'; aller(vers); ici(vers); poserIcones(); if (parent !== window) parent.postMessage({ type: 'pret' }, '*'); }
  addEventListener('message', m => { const d = m.data; if (d && d.type === 'aller' && ECRANS.includes(d.ecran) && montre) { montre(d.ecran); ici(d.ecran); } });

  return { calme, visage, petit, icone, url, plat, poserIcones, pret, ici, ECRANS, format, surFormat: fn => { suivre.push(fn); fn(format()); }, get ecran() { return courant; }, aller: e => { montre(e); ici(e); }, rand, clamp };
})();
