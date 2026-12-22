/* What Pixel can wear: small blocks, in his own units (pixel-3d/corps.js), held by a point of his body, so they bend, jump and turn with him. The engine is not touched.
     Kit.accessoires.LISTE               { id: { nom, sur, blocs } }
     Kit.accessoires.porter(px)          gives mettre(id or null) for the Pixel of the page (pixel3d.js calls it)
     Kit.accessoires.dessin(id, taille, mono)   the same thing as a drawing, seen from the front, for a tile. mono: one ink only, the one of the text
   A block: [x from, x to, y from, y to, z from, z to, colour]. sur: "tete" (0, 0 is the middle of the top of his head) or "cou" (under his mouth, z 0 is his front).
   tourne: the blocks that spin on their own, around x 0 z 0. */
window.Kit.accessoires = (() => {
  const ANCRES = { tete: [0.3, 11.5, 0], cou: [0.26, -4.9, 1.7] }, SLANT = 0.15, U = 0.6;
  /* each colour, and the ink it takes when he is flat (1 dark, 2 middle, 3 light) */
  const TEINTES = { rouge: ['#ff4436', 2], bordeaux: ['#b3202c', 1], creme: ['#fff3dc', 3], ciel: ['#8fd4ff', 3], acier: ['#8d7fb0', 3], bleu: ['#2f7bff', 2], nuit: ['#3450e0', 2], jaune: ['#ffd02e', 3], or: ['#ffb71a', 3], miel: ['#d98300', 2], vert: ['#35d07a', 2], rose: ['#ff5fa8', 2] };
  const deux = (l) => l.flatMap(([a, b, ...r]) => [[a, b, ...r], [-b, -a, ...r]]);      // the same block on both sides
  const LISTE = {
    casquette: { nom: 'Casquette', sur: 'tete', blocs: [
      [-6.4, 6.4, 0, 2.6, -2.8, 2.8, 'rouge'], [-5.2, 5.2, 2.6, 3.9, -2.4, 2.4, 'rouge'], [-3.4, 3.4, 3.9, 5, -1.9, 1.9, 'rouge'], [-0.8, 0.8, 5, 5.7, -0.8, 0.8, 'bordeaux'],
      [-5.6, 5.6, -0.7, 0.6, 2.4, 6.6, 'bordeaux'], [-1.5, 1.5, 1.4, 3.8, 2.7, 3.1, 'creme']] },
    noeud: { nom: 'Nœud', sur: 'cou', blocs: [
      [-1.1, 1.1, -1.1, 1.1, 0, 1.7, 'miel'], ...deux([[1.1, 2.6, -1.3, 1.3, 0, 1.1, 'jaune'], [2.6, 4.7, -2.3, 2.3, 0, 1.3, 'jaune']])] },
    bonnet: { nom: 'Bonnet', sur: 'tete', blocs: [
      [-7, 7, -0.6, 2.2, -3.1, 3.1, 'ciel'], [-6.2, 6.2, 2.2, 3.6, -2.7, 2.7, 'bleu'], [-5.2, 5.2, 3.6, 4.8, -2.4, 2.4, 'jaune'], [-3.6, 3.6, 4.8, 6, -2, 2, 'bleu'],
      [-2.2, 2.2, 6.6, 8.5, -2, 2, 'ciel'], [-1.4, 1.4, 5.9, 9.2, -1.4, 1.4, 'ciel']] },
    helice: { nom: 'Hélice', sur: 'tete', blocs: [
      [-6.4, -2.1, 0, 2.2, -2.8, 2.8, 'rouge'], [-2.1, 2.1, 0, 2.2, -2.8, 2.8, 'jaune'], [2.1, 6.4, 0, 2.2, -2.8, 2.8, 'bleu'], [-5, -1.6, 2.2, 3.5, -2.3, 2.3, 'rouge'], [-1.6, 1.6, 2.2, 3.5, -2.3, 2.3, 'jaune'], [1.6, 5, 2.2, 3.5, -2.3, 2.3, 'bleu'],
      [-0.5, 0.5, 3.5, 5.4, -0.5, 0.5, 'acier']], tourne: [[-5.6, -0.8, 5.4, 6.4, -0.8, 0.8, 'vert'], [0.8, 5.6, 5.4, 6.4, -0.8, 0.8, 'rose'], [-0.8, 0.8, 5.2, 6.8, -0.8, 0.8, 'acier']] },
    sorcier: { nom: 'Sorcier', sur: 'tete', blocs: [
      [-9.4, 9.4, -0.4, 0.9, -4.2, 4.2, 'nuit'], [-5.8, 5.8, 0.9, 2.4, -2.9, 2.9, 'or'], [-5.4, 5.4, 2.4, 4.3, -2.7, 2.7, 'nuit'], [-3.9, 4.1, 4.3, 6.2, -2.2, 2.2, 'nuit'], [-2.2, 3.6, 6.2, 7.8, -1.7, 1.7, 'nuit'], [0, 4.8, 7.8, 9.2, -1.2, 1.2, 'nuit'],
      [-2.5, -1.3, 3.4, 4.6, 2.5, 3, 'jaune'], [1.4, 2.6, 5, 6.2, 2, 2.5, 'jaune']] },
    couronne: { nom: 'Couronne', sur: 'tete', blocs: [
      [-6.2, 6.2, 0, 2.2, -2.9, 2.9, 'or'], ...[[-2.9, -1.7], [1.7, 2.9]].flatMap(([a, b]) => [...deux([[3.7, 6.2, 2.2, 4.9, a, b, 'or'], [1.3, 3.7, 2.2, 3.1, a, b, 'or']]), [-1.3, 1.3, 2.2, 5.9, a, b, 'or']]),
      [-0.8, 0.8, 0.4, 1.9, 2.9, 3.4, 'rouge'], ...deux([[3.3, 4.7, 0.5, 1.7, 2.9, 3.3, 'bleu']])] },
  };

  /* ---------- in 3D: all the blocks of a thing in one mesh ---------- */
  function maille(T, blocs, mat) {
    const P = [], N = [], C = [], B = [], I = [], F = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]];
    for (const [x0, x1, y0, y1, z0, z1, teinte] of blocs) {
      const lo = [x0, y0, z0], hi = [x1, y1, z1], c = new T.Color(TEINTES[teinte][0]);
      for (const [axe, sens] of F) {
        const a = (axe + 1) % 3, b = (axe + 2) % 3, n = P.length / 3, la = hi[a] - lo[a], lb = hi[b] - lo[b];
        for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const p = []; p[axe] = sens > 0 ? hi[axe] : lo[axe]; p[a] = i ? hi[a] : lo[a]; p[b] = j ? hi[b] : lo[b]; P.push(...p); const v = [0, 0, 0]; v[axe] = sens; N.push(...v); C.push(c.r, c.g, c.b); B.push(i * la, (1 - i) * la, j * lb, (1 - j) * lb); }
        I.push(...(sens > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map(k => n + k));
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('bords', new T.Float32BufferAttribute(B, 4)); g.setIndex(I);
    const m = new T.Mesh(g, mat); m.frustumCulled = false; return m;
  }

  function porter(px) {
    const T = window.THREE;
    /* a light of their own, like his: from the left and from above, and it shines on the edges (bords: how far each point is from the four edges of its face) */
    const mat = new T.ShaderMaterial({ vertexColors: true,
      vertexShader: 'attribute vec4 bords; varying vec4 vB; varying vec3 vN, vC; void main() { vB = bords; vC = color; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec4 vB; varying vec3 vN, vC; void main() { vec3 n = normalize(vN); float d = min(min(vB.x, vB.y), min(vB.z, vB.w)); float jour = 0.62 + 0.4 * max(0.0, dot(n, normalize(vec3(-0.45, 0.55, 0.7)))); float bord = (1.0 - smoothstep(0.08, 0.34, d)) * (0.25 + 0.75 * max(0.0, dot(n, normalize(vec3(-0.5, 0.7, 0.5))))); gl_FragColor = vec4(mix(vC * jour, vec3(1.0), 0.42 * bord), 1.0); \n#include <colorspace_fragment>\n }' });
    const tenus = {}, tout = new T.Group(); tout.matrixAutoUpdate = false; px.group.add(tout); let id = null, tour = 0, avant = 0;
    const A = [0, 0, 0], B = [0, 0, 0], C = [0, 0, 0], point = (p, x, y, z) => { p[0] = x; p[1] = y; p[2] = z; px.rig.rig(p); p[1] += SLANT * p[2]; };
    function suivre() {
      const seul = LISTE[id]; tout.visible = !!seul && px.body.group.visible; if (!tout.visible) return;
      const [x, y, z] = ANCRES[seul.sur], large = seul.sur === 'tete' ? 4 : 3, haut = seul.sur === 'tete' ? 2.6 : -2; point(A, x - large, y, z); point(B, x + large, y, z); point(C, x, y + haut, z);
      const ax = B[0] - A[0], ay = B[1] - A[1], az = B[2] - A[2], la = Math.hypot(ax, ay, az) || 1, mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, mz = (A[2] + B[2]) / 2, s = Math.min(1.5, Math.max(0.6, la / large / 2)), sg = Math.sign(haut);
      let ux = (C[0] - mx) * sg, uy = (C[1] - my) * sg, uz = (C[2] - mz) * sg; const k = (ux * ax + uy * ay + uz * az) / la / la; ux -= k * ax; uy -= k * ay; uz -= k * az; const lu = Math.hypot(ux, uy, uz) || 1, t = Math.min(1.25, Math.max(0.75, lu / Math.abs(haut)));      // upright on the line of his shoulders, squashed and stretched with him, but less
      const X = [ax / la * s, ay / la * s, az / la * s], Y = [ux / lu * t, uy / lu * t, uz / lu * t], e = [ax / la, ay / la, az / la], h = [ux / lu, uy / lu, uz / lu], Z = [e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2] + SLANT, e[0] * h[1] - e[1] * h[0]];
      tout.matrix.set(X[0], Y[0], Z[0], mx, X[1], Y[1], Z[1], my, X[2], Y[2], Z[2], mz, 0, 0, 0, 1); tout.matrixWorldNeedsUpdate = true;
      const g = tenus[id].children[1]; if (g) { const v = Math.hypot(px.s.x.v, px.s.y.v), dt = Math.min(0.1, Math.max(0, px.time - avant)); if (!px.calm) tour += dt * (2.2 + v * 0.5); g.rotation.y = tour; }      // the faster he moves, the faster it spins
      avant = px.time;
    }
    const image = px.picture.bind(px); px.picture = (flat) => { suivre(); image(flat); };

    /* ---------- flat: the same blocks, on the grid of the old screen (a dark line around what is worn on his body) ---------- */
    const E = px.ecran, visage = E && E.face.bind(E);
    if (E) E.face = (P) => {
      visage(P); const seul = LISTE[id]; if (!seul || !P.body.group.visible || (E.flip && seul.sur === 'cou')) return;
      const [ax, ay] = ANCRES[seul.sur], r0 = E.CY - 1 - E.rise(ay), bas = E.shift(ay), haut = bas - E.shift(ay - 5), x0 = E.CX + E.gx + bas, w = E.sx / U, sens = E.flip ? -1 : 1;
      const l = [...seul.blocs, ...(seul.tourne || []).map((b) => { const c = Math.cos(tour); const a = [b[0] * c, b[1] * c]; return [Math.min(...a), Math.max(...a), ...b.slice(2)]; })].sort((a, b) => sens * (a[5] - b[5]));
      if (seul.tourne && !P.calm) { const v = Math.hypot(P.s.x.v, P.s.y.v); tour += Math.min(0.1, Math.max(0, P.time - avant)) * (2.2 + v * 0.5); avant = P.time; }
      const boite = (b, plus, ink) => {
        let i0 = Math.round((b[0] + ax - 0.26) * w * sens), i1 = Math.round((b[1] + ax - 0.26) * w * sens); if (i0 > i1) [i0, i1] = [i1, i0]; if (i1 === i0) i1++;
        const j0 = Math.round(b[2] * E.sy / U), j1 = Math.max(j0 + 1, Math.round(b[3] * E.sy / U)); for (let j = j0 - plus; j < j1 + plus; j++) { const d = Math.round(haut * Math.max(0, j * U) / 5); for (let i = i0 - plus; i < i1 + plus; i++) E.dot(x0 + d + i, r0 - j, ink); }
      };
      if (seul.sur === 'cou') for (const b of l) boite(b, 1, 0); for (const b of l) boite(b, 0, TEINTES[b[6]][1]);
    };
    return {
      mettre(nom) {
        id = LISTE[nom] ? nom : null; for (const n in tenus) tenus[n].visible = n === id; if (!id || tenus[id]) return;
        const g = tenus[id] = new T.Group(); g.add(maille(T, LISTE[id].blocs, mat)); if (LISTE[id].tourne) g.add(maille(T, LISTE[id].tourne, mat)); tout.add(g);
      },
    };
  }

  /** The drawing of a tile. mono: shades of the ink of the text instead of its colours. */
  function dessin(id, taille, mono) {
    const l = [...LISTE[id].blocs, ...(LISTE[id].tourne || [])].sort((a, b) => a[5] - b[5]), x = Math.max(...l.flatMap(b => [-b[0], b[1]])), y0 = Math.min(...l.map(b => b[2])), y1 = Math.max(...l.map(b => b[3])), c = Math.max(2 * x, (y1 - y0) / .7, 12), h = c * .7, e = document.createElement('span');
    e.style.cssText = `display:block;flex:none;width:${taille}px;height:${taille * .7}px`; e.setAttribute('aria-hidden', 'true');
    e.innerHTML = `<svg viewBox="${-c / 2} ${-(y0 + y1) / 2 - h / 2} ${c} ${h}" width="100%" height="100%" shape-rendering="crispEdges">${l.map(b => { const [hex, ink] = TEINTES[b[6]]; return `<path d="M${b[0]} ${-b[3]}h${b[1] - b[0]}v${b[3] - b[2]}h${b[0] - b[1]}z" fill="${mono ? `color-mix(in srgb,currentColor ${[0, 55, 78, 100][ink]}%,var(--fond-tuile,transparent))` : hex}"/>`; }).join('')}</svg>`; return e;
  }
  return { LISTE, porter, dessin };
})();
