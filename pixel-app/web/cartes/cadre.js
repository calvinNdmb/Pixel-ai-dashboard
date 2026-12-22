/* L'image entière, quel que soit l'écran. Les écrans sont dessinés pour trois tailles : pi (800 × 480), couche (891 × 411) et debout (411 × 891).
   Ici : on prend la plus proche de la forme de l'écran, le navigateur la réduit ou l'agrandit (la largeur de <meta name="viewport">) jusqu'à ce qu'elle tienne
   entière, et elle est centrée. Autour, chaque .ecran a une bordure transparente (cartes.css) : sa couleur va jusqu'au bord et sous la caméra, mais ses
   boutons gardent exactement les places dessinées. Le Pi (800 × 480) n'a ni réduction ni bordure. Un navigateur d'ordinateur ignore la largeur demandée : l'image y est seulement centrée.
     Cadre.format              pi, couche ou debout (aussi sur html[data-format])
     Cadre.x, Cadre.y          où commence l'image dessinée : une place lue sur la page (clientX, getBoundingClientRect) moins elle = une place dans l'écran
     Cadre.bords({ left, top, right, bottom, width, height })   l'appli Android : ce que la caméra et les coins prennent, dans une fenêtre de cette taille
   À charger dans <head>, avant tout ce qui lit la taille de la page. */
window.Cadre = (() => {
  'use strict';
  const TAILLES = { pi: [800, 480], couche: [891, 411], debout: [411, 891] }, root = document.documentElement, meta = document.querySelector('meta[name=viewport]');
  if (new URLSearchParams(location.search).has('kiosk')) root.dataset.ici = 'pi';      // dès maintenant : la flèche de la souris ne se montre pas le temps que le reste se charge (cartes.css)
  const C = { format: '', x: 0, y: 0, bords, caler }; let pris = null, forme = 0, sens = '', demandee = 0, sonde = null, verif = 0;
  /* les parts de l'écran à laisser libres : celles que l'appli donne, sinon celles du navigateur */
  function libres() {
    if (pris) return pris; if (!document.body) return [0, 0, 0, 0];
    if (!sonde) { sonde = document.createElement('i'); sonde.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.append(sonde); }
    const s = getComputedStyle(sonde); return [parseFloat(s.paddingLeft) / innerWidth, parseFloat(s.paddingTop) / innerHeight, parseFloat(s.paddingRight) / innerWidth, parseFloat(s.paddingBottom) / innerHeight].map(v => v > 0 && v < .3 ? v : 0);
  }
  /* un clavier ouvert raccourcit la page : l'image ne rapetisse pas pour autant. IFRAME : l'ancienne page, dans son cadre */
  const ecrit = () => { const a = document.activeElement; return !!a && (/^(TEXTAREA|IFRAME)$/.test(a.tagName) || (a.tagName === 'INPUT' && !/^(button|checkbox|radio|range|submit)$/.test(a.type))); };
  const tourne = () => (screen.orientation?.type || '').split('-')[0] || (screen.width > screen.height ? 'landscape' : 'portrait');
  function caler() {
    const W = innerWidth, H = innerHeight; if (!W || !H) return; const f = W / H, s = tourne();
    if (C.format && f > forme * 1.02 && s === sens && ecrit()) { clavier(H); return; }
    root.classList.remove('clavier'); root.style.setProperty('--leve', '0px'); root.style.setProperty('--page', H + 'px');
    const [g, h, d, b] = libres(), l = 1 - g - d, k = 1 - h - b, r = f * l / k; forme = f; sens = s;
    C.format = r < .88 ? 'debout' : r < 1.9 ? 'pi' : 'couche'; root.dataset.format = C.format;
    const [w, t] = TAILLES[C.format], large = Math.ceil(Math.max(w / l, t * f / k) - .01);
    if (meta && Math.abs(large - demandee) > 1) { demandee = large; meta.content = `width=${large}, user-scalable=no, viewport-fit=cover`; }      // la page change alors de taille : « resize » revient ici
    const x = Math.round(W * g + Math.max(0, (W * l - w) / 2)), y = Math.round(H * h + Math.max(0, (H * k - t) / 2)); C.x = x; C.y = y;
    const v = { '--cg': x, '--ch': y, '--cd': Math.max(0, W - w - x), '--cb': Math.max(0, H - t - y), '--sg': W * g, '--sh': H * h, '--sd': W * d, '--sb': H * b };      // c. : autour de l'image ; s. : la caméra et les coins
    for (const n in v) root.style.setProperty(n, v[n] + 'px');
    clearTimeout(verif); verif = setTimeout(entiere, 250);
  }
  /* le clavier est ouvert : l'écran garde sa hauteur, et monte juste assez pour que le champ reste visible */
  function clavier(H) {
    root.classList.add('clavier'); const a = document.activeElement; if (a.tagName === 'IFRAME') return;
    const leve = parseFloat(root.style.getPropertyValue('--leve')) || 0, bas = a.getBoundingClientRect().bottom + leve; root.style.setProperty('--leve', Math.max(0, Math.round(bas + 14 - H)) + 'px');
  }
  /* une vue web peut garder l'agrandissement d'avant (le téléphone vient de tourner) : on le lui impose */
  function entiere() {
    const v = window.visualViewport; if (!meta || !v || ecrit() || v.width > innerWidth * .985) return;
    const e = (v.scale * v.width / innerWidth).toFixed(4); meta.content = `width=${demandee}, initial-scale=${e}, minimum-scale=${e}, maximum-scale=${e}, user-scalable=no, viewport-fit=cover`;
  }
  function bords(b) {
    const n = [b.left / b.width, b.top / b.height, b.right / b.width, b.bottom / b.height].map(v => (v > 0 && v < .3 ? v : 0));
    if (pris && n.every((v, i) => Math.abs(v - pris[i]) < .001)) return; pris = n; caler(); dispatchEvent(new Event('resize'));
  }
  caler(); addEventListener('resize', caler); document.addEventListener('focusin', () => setTimeout(caler, 60)); document.addEventListener('DOMContentLoaded', caler);
  return C;
})();
