/* The faults that can be measured on a screen, in the page: texts too small, cut or on top of each other, buttons too small, an empty screen. Used by shots.js and ecran.js. */
module.exports = ([f]) => {
  const min = f === 'pi' ? 17 : 14, W = innerWidth, H = innerHeight, r = [], T = [];
  const vu = el => { for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const s = getComputedStyle(n); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity < .15) return false; } return true; };
  if (document.scrollingElement.scrollWidth > W + 1) r.push('la page déborde en largeur');
  if (!document.body.innerText.trim()) r.push('ÉCRAN VIDE');
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = tw.nextNode())) {
    const t = n.textContent.trim(), el = n.parentElement; if (!t || /^(SCRIPT|STYLE)$/.test(el.tagName) || !vu(el)) continue;
    const g = document.createRange(); g.selectNodeContents(n); const q = g.getBoundingClientRect(); if (q.width < 2 || q.right < 1 || q.bottom < 1 || q.left > W - 1 || q.top > H - 1) continue;
    const m = document.elementFromPoint(Math.min(W - 1, Math.max(0, q.left + q.width / 2)), Math.min(H - 1, Math.max(0, q.top + q.height / 2)));
    const dessus = m && (el.contains(m) || m.contains(el)); if (!dessus && getComputedStyle(el).pointerEvents !== 'none') continue;
    const s = parseFloat(getComputedStyle(el).fontSize), k = t.slice(0, 30);
    if (s < min) r.push(`texte trop petit ${s}px « ${k} »`);
    if (q.left < -1 || q.right > W + 1 || q.top < -1 || q.bottom > H + 1) r.push(`texte coupé par le bord « ${k} »`);
    for (let c = el; c && c !== document.body; c = c.parentElement) { const cs = getComputedStyle(c); if (/hidden|clip/.test(cs.overflowX + cs.overflowY)) { const z = c.getBoundingClientRect(); if (q.right > z.right + 2 || q.bottom > z.bottom + 3 || q.left < z.left - 2 || q.top < z.top - 3) { r.push(`texte rogné par sa boîte « ${k} »`); break; } } }
    T.push([k, q, el]);
  }
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const [a, p, x] = T[i], [b, q, y] = T[j]; if (x === y || x.contains(y) || y.contains(x)) continue; const ox = Math.min(p.right, q.right) - Math.max(p.left, q.left), oy = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (ox > 4 && oy > Math.min(p.height, q.height) * .35) r.push(`textes l’un sur l’autre « ${a} » / « ${b} »`); }
  document.querySelectorAll('button,a[href],[role=button]').forEach(x => { if (!vu(x)) return; const q = x.getBoundingClientRect(); if (q.width && q.right > 0 && q.left < W && q.bottom > 0 && q.top < H && (q.width < 43 || q.height < 43)) r.push(`touche trop petite ${q.width | 0}x${q.height | 0} « ${(x.textContent.trim() || x.ariaLabel || '').slice(0, 20)} »`); });
  /* something that cannot be touched lies on the middle of a button */
  document.querySelectorAll('button').forEach(x => {
    if (!vu(x) || getComputedStyle(x).pointerEvents === 'none') return; const q = x.getBoundingClientRect(), cx = q.left + q.width / 2, cy = q.top + q.height / 2; if (cx < 0 || cy < 0 || cx > W || cy > H) return;
    const m = document.elementFromPoint(cx, cy); if (m && !x.contains(m) && !m.contains(x) && !m.closest('button') && !m.closest('.p3') && !vu(m)) r.push(`touche bloquée par « ${m.className} » : « ${(x.textContent.trim() || x.getAttribute('aria-label') || '').slice(0, 24)} »`);
  });
  return [...new Set(r)];
};
