/* visage.js: his face. Whatever he does, it stays made of pixels, as in the picture: his cheeks, his mouth and his eyes are five small drawings laid on his
   front. An animation only gives numbers (how wide, how open, how angry...) and here they become pixels. What comes out of his face (eyes that pop
   out of his head, a tongue that hangs) is made of blocks: the same drawings, with a thickness. */
((P3, T) => {
'use strict';
const { clamp, BOX, BEVEL, DEPTH, FACE } = P3;

/* ---------- what is drawn ---------- */
const LIME = '#bbfc13', MINT = '#8cfabf', ROSE = '#ff86ae', C = 0.6;      // C: the size of one pixel of his face, in his units
const MOUTHS = { smile: ['#...#', '.###.'], big: ['#.....#', '##...##', '.#####.'], o: ['.##.', '#..#', '#..#', '.##.'], small: ['##', '##'] };      // the faces of his moods
const CHEEK = ['.##.', '####', '.##.'], CLOSED = ['####'], ARCH = ['.####.', '##..##', '#....#'];
const HAPPY = ['.####.', '######', '##..##', '#....#'], TIGHT = ['##...', '.##..', '..###', '.##..', '##...'], mirror = (rows) => rows.map((r) => [...r].reverse().join(''));
const SIGNS = {                                                       // what an eye can turn into ("sign" in poses.js)
  coeur: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
  etoile: ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'],
  croix: ['##...##', '.##.##.', '..###..', '..###..', '.##.##.', '##...##'],
  spirale: ['#######', '......#', '#####.#', '#...#.#', '#.###.#', '#.....#', '#######'],
};
const NIGHT = 2, TOOTH = 3, TOOTH2 = 4, TONGUE = 5, TONGUE2 = 6, OWN = 1;      // the inks: 1 is the colour of the drawing itself, the others are what is inside his mouth
const rgb = (hex) => { const c = new T.Color(hex); return [c.r, c.g, c.b]; };
const INKS = [[0, 0, 0], null, rgb('#04120a'), rgb('#f4ffe8'), rgb('#cfe9b8'), rgb('#ff5f93'), rgb('#e0447a')];

/** A small drawing: its pixels (from the bottom up), where its middle is, how big its pixels are, how far it comes out of him. */
class Drawing {
  constructor(k, tx, ty, mw, mh) { this.k = k; this.tx = tx; this.ty = ty; this.mw = mw; this.mh = mh; this.g = new Uint8Array(mw * mh); this.old = new Uint8Array(mw * mh); this.key = -1; this.w = this.h = 0; this.x = this.y = 0; this.cw = this.ch = C; this.out = this.bx = this.by = this.keep = this.round = 0; this.hue = LIME; this.rgb = rgb(LIME); }
  size(w, h) { this.w = clamp(Math.round(w), 1, this.mw); this.h = clamp(Math.round(h), 1, this.mh); this.g.fill(0); return this; }
  set(i, j, ink) { this.g[i + j * this.mw] = ink; }
  get(i, j) { return i < 0 || j < 0 || i >= this.w || j >= this.h ? 0 : this.g[i + j * this.mw]; }
  /** A drawing made of rows of text, turned by quarters. */
  stamp(rows, cw, ch, turn = 0) {
    const a = rows[0].length, b = rows.length; turn = ((turn % 4) + 4) % 4; if (turn % 2) this.size(b, a); else this.size(a, b);
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) { const x = turn === 0 ? i : turn === 1 ? j : turn === 2 ? a - 1 - i : a - 1 - j, y = turn === 0 ? b - 1 - j : turn === 1 ? i : turn === 2 ? j : b - 1 - i; if (rows[y][x] === '#') this.set(i, j, OWN); }
    this.cw = cw; this.ch = ch; return this;
  }
  tint(hex) { if (hex !== this.hue) { this.hue = hex; this.rgb = rgb(hex); this.key = -1; } }
}

const W = 64, H = 64, F = DEPTH / 2, MOST = 300;                      // the texture: the drawings, and above them their glow; and how many blocks at most
const O = new T.Vector3(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), M = new T.Matrix4(), VX = new T.Vector3(), VY = new T.Vector3(), VZ = new T.Vector3(), KEEP = new T.Vector3(), ONE = new T.Vector3(1, 1, 1);
const RECTS = Array.from({ length: 160 }, () => [0, 0, 0, 0, 0]);
/** Cuts a drawing into as few rectangles as possible: [x0, y0, x1, y1, ink]. */
function cutUp(d) {
  let n = 0, row = 0;
  for (let j = 0; j < d.h; j++) {
    const from = row; row = n;
    for (let i = 0; i < d.w;) {
      const ink = d.get(i, j); let e = i + 1; while (e < d.w && d.get(e, j) === ink) e++;
      if (ink) { let k = from; for (; k < n; k++) { const r = RECTS[k]; if (r[3] === j && r[0] === i && r[2] === e && r[4] === ink) break; } if (k < n) { RECTS[k][3] = j + 1; row = Math.min(row, k); } else if (n < RECTS.length) { const r = RECTS[n++]; r[0] = i; r[1] = j; r[2] = e; r[3] = j + 1; r[4] = ink; } }
      i = e;
    }
  }
  return n;
}
class Face {
  constructor() {
    this.data = new Uint8Array(W * H * 2 * 4); const tex = this.tex = new T.DataTexture(this.data, W, H * 2, T.RGBAFormat, T.UnsignedByteType); tex.minFilter = tex.magFilter = T.LinearFilter; tex.needsUpdate = true;
    this.cheeks = [new Drawing(0, 30, 32, 4, 3), new Drawing(1, 38, 32, 4, 3)]; this.lips = new Drawing(2, 2, 2, 24, 30); this.eyes = [new Drawing(3, 30, 2, 14, 24), new Drawing(4, 48, 2, 14, 24)]; this.tongue = new Drawing(5, 0, 0, 7, 24);
    this.all = [...this.cheeks, this.lips, ...this.eyes]; const five = () => ({ value: this.all.map(() => new T.Vector4()) });
    this.uniforms = { face: { value: tex }, halo: { value: null }, spot: five(), tile: five(), gleam: five() };
    const geo = new T.BoxGeometry(1, 1, 1), n = geo.attributes.normal, side = new Float32Array(n.count); for (let i = 0; i < n.count; i++) side[i] = n.getZ(i) > 0.5 ? 1 : n.getX(i) > 0.5 ? 0.46 : n.getX(i) < -0.5 ? 0.62 : n.getY(i) > 0.5 ? 0.8 : 0.4; geo.setAttribute('side', new T.BufferAttribute(side, 1));
    this.mesh = new T.InstancedMesh(geo, P3.matter('cube', { vertex: 'attribute float side;\nvarying vec3 vTint;', place: 'vTint = instanceColor * side;', fragment: 'varying vec3 vTint;', paint: 'colour = vTint * 0.25; glow = vTint * 0.92; dull = 0.2;' }), MOST);
    this.mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(MOST * 3), 3); this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); this.mesh.instanceColor.setUsage(T.DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.count = 0;
  }
  /** The light of his edges runs into his face and fades with the distance from his outline (the two fades were measured on the picture).
      Computed once: for every point, how far the outline is, and which way the nearest edges face (those that face right or down give less). */
  light(E) {
    const PER = 12, w = Math.ceil(BOX.w * PER), h = Math.ceil(BOX.h * PER), n = E.length, D = new Float32Array(n), px = new Uint8Array(w * h), lo = E.map((e) => [Math.min(e.x0, e.x1), Math.max(e.x0, e.x1), Math.min(e.y0, e.y1), Math.max(e.y0, e.y1), e.horiz, e.nx > 0 ? 0.03 : e.ny < 0 ? 0.25 : 1]);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = BOX.x0 + (i + 0.5) / w * BOX.w, y = BOX.y0 + (j + 0.5) / h * BOX.h; let inside = false, near = 1e9;
      for (let k = 0; k < n; k++) {
        const e = lo[k], dx = x < e[0] ? e[0] - x : x > e[1] ? x - e[1] : 0, dy = y < e[2] ? e[2] - y : y > e[3] ? y - e[3] : 0, d = dx * dx + dy * dy; D[k] = d; if (d < near) near = d;
        if (!e[4] && e[0] > x && y > e[2] && y <= e[3]) inside = !inside;
      }
      if (!inside || near > 16) continue; near = Math.sqrt(near);
      let all = 0, side = 0; for (let k = 0; k < n; k++) { const d = Math.sqrt(D[k]) - near; if (d < 1.2) { const q = Math.exp(-d * 4); all += q; side += q * lo[k][5]; } }
      const deep = near - BEVEL, v = (deep >= 0 ? 0.6 * Math.exp(-deep / 0.21) + 0.123 * Math.exp(-deep / 0.98) : 0.723 * near / BEVEL) * side / all; px[j * w + i] = Math.round(255 * Math.sqrt(v));      // its square root: the dark end keeps its nuances
    }
    const tex = new T.DataTexture(px, w, h, T.RedFormat, T.UnsignedByteType); tex.minFilter = tex.magFilter = T.LinearFilter; tex.unpackAlignment = 1; tex.needsUpdate = true; this.uniforms.halo.value = tex;
  }

  /** An eye: the pixel eye of his mood, or the one an animation asks for. */
  eye(d, side, key, P, mood, open, lx, ly) {
    const N = P3.CHANNELS[key], q = (n) => P.now(N[n]), wanted = (n) => P.s[N[n]].t > 0.5, on = clamp(q('on'), 0, 1); d.round = 0; d.out = 0; d.bx = 0; d.by = 0; d.keep = 0; d.x = FACE.axis + side * FACE.eyeDX + lx; d.y = FACE.eyeY + ly;
    const full = (w, h) => { d.size(w / C, h / C); for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) d.set(i, j, OWN); d.cw = w / d.w; d.ch = h / d.h; };
    if (on < 0.02) { d.drawn = false;
      const kind = mood.yeux === 'wink' ? (side > 0 ? 'arc' : 'rect') : mood.yeux; d.tint(kind === 'heart' ? ROSE : LIME);
      if (kind === 'heart') d.stamp(SIGNS.coeur, 0.55 * (0.9 + 0.1 * open), 0.55 * (0.9 + 0.1 * open));
      else if (kind === 'arc') { d.stamp(ARCH, C, C); d.y += 0.2; }
      else if (kind === 'closed' || open < 0.14) { d.stamp(CLOSED, 0.65, 0.56); if (kind === 'closed') d.y -= 0.9; }
      else { const h = FACE.eyeH * (mood.eh || 1) * open, w = FACE.eyeW * (mood.ew || 1) * (1 + (1 - Math.min(1, open)) * 0.25); full(w, h); d.round = Math.min(0.24, h / 2); }
      return;
    }
    const sign = wanted('signOn') ? P.ask(N.sign) : null, drawn = !!sign || wanted('arch') || wanted('chev'); if (d.drawn && !drawn) { const s = P.s[N.w]; s.x = s.t; s.v = 0; } d.drawn = drawn;      // a drawn eye is wide: when it opens again it does so upwards, or it would be a round dot for a moment
    const w = Math.max(0.3, q('w')), h = Math.max(0.3, q('h'));      // what kind of eye it is changes at once, as pixels do; how big it is does not
    d.tint(P3.COULEURS[P.ask(N.colour)] || LIME); d.x += side * q('dx') + lx; d.y += q('dy') + ly; d.out = Math.max(0, q('pop')); d.keep = clamp(q('garde'), 0, 1);
    d.bx = q('bx') * side + clamp(-P.s.x.v * 0.03, -4, 4); d.by = q('by') + clamp(-P.s.y.v * 0.03, -4, 4);
    if (sign) { const s = SIGNS[sign], a = w / Math.max(s.length, s[0].length); d.stamp(s, a, a * h / w, Math.round(q('roll') / (Math.PI / 2))); return; }
    if (wanted('arch')) { d.stamp(HAPPY, C * w / 4, C * h / 3); return; }
    if (wanted('chev')) { d.stamp(side < 0 ? TIGHT : mirror(TIGHT), C * w / 2.2, C * h / 3.4); return; }
    full(w, open < 0.14 ? C : Math.max(C * 0.6, h * open)); if (on < 0.5) d.round = 0.24 * (1 - on * 2);
    const a = d.w, b = d.h, ang = q('ang'), low = Math.round(clamp(q('squint'), 0, 1) * b * 0.45), cut = b >= 5 && a >= 5 ? 1 : 0;
    for (let r = 0; r < b; r++) for (let i = 0; i < a; i++) {         // r: the row, from the top
      const e = Math.min(i, a - 1 - i), t = a > 1 ? i / (a - 1) : 0.5, nose = side < 0 ? t : 1 - t, top = b * 0.62 * (ang > 0 ? ang * nose : -ang * (1 - nose));
      if (r < top - 0.01 || r >= b - low || (cut && !e && (!r || r === b - 1))) d.set(i, b - 1 - r, 0);
    }
  }
  /** His mouth. From one corner (t = -1) to the other (t = 1): a line that bends (smile), opened upwards (up) and downwards (down). n: 2 is round, 6 is square. */
  mouth(P, mood, lx, ly) {
    const d = this.lips, N = P3.CHANNELS.bouche, q = (n) => P.now(N[n]), hang = this.tongue; d.out = 0; d.h = 0; d.x = FACE.axis + lx * 0.5; d.y = FACE.mouthY + ly * 0.4; hang.h = 0;
    if (q('on') < 0.02 || (P.s[N.on].t < 0.5 && q('up') + q('down') < 0.5)) { d.stamp(MOUTHS[mood.bouche], 0.58, 0.54); if (mood.bouche === 'o') d.y -= 0.5; return; }
    if (q('w') < 0.15) return;                                        // no mouth at all
    const w = Math.max(0.3, q('w')), up = Math.max(0, q('up')), down = Math.max(0, q('down')), n = clamp(q('n'), 1.6, 9), smile = q('smile'), gap = up + down; d.x += q('x'); d.y += q('y') - 0.275;
    const line = gap < 0.5, wide = 2 * w + (line ? 0 : C * Math.min(1, gap)), cols = clamp(Math.round(wide / C), 1, d.mw), lo = LO, hi = HI, wave = q('wave') > 0.05 ? Math.floor(P.time * 9) : -1; let min = 1e9, max = -1e9;
    for (let i = 0; i < cols; i++) {
      const t = (i + 0.5) / cols * 2 - 1, e = line ? 0 : Math.pow(1 - Math.pow(Math.abs(t) * 0.98, n), 1 / n), mid = smile * t * t * (line ? 1 : 0.9) + (wave >= 0 && (i + wave) % 2 ? C : 0);
      lo[i] = mid - down * e - 0.27; hi[i] = mid + up * e + 0.27; min = Math.min(min, lo[i]); max = Math.max(max, hi[i]);
    }
    d.size(cols, (max - min) / C); d.cw = wide / cols; d.ch = (max - min) / d.h; d.y += (min + max) / 2; let last = -1;
    for (let i = 0; i < cols; i++) {
      let a = clamp(Math.round((lo[i] - min) / d.ch), 0, d.h - 1), b = clamp(Math.round((hi[i] - min) / d.ch), a + 1, d.h);
      if (line) { b = a + 1; if (last >= 0 && Math.abs(a - last) > 1) { if (a > last) for (let j = last + 1; j < a; j++) d.set(i, j, OWN); else for (let j = a + 1; j < last; j++) d.set(i - 1, j, OWN); } last = a; }      // a steep line has no hole
      for (let j = a; j < b; j++) d.set(i, j, OWN);
    }
    if (line) return;
    // what is inside: the dark, a row of teeth under the upper lip (and one above the lower lip), the tongue
    const teeth = q('teeth'), tongue = q('tongue'), R = d.h, inside = (i, j) => d.get(i, j) && d.get(i - 1, j) && d.get(i + 1, j) && d.get(i, j - 1) && d.get(i, j + 1), deep = IN; deep.fill(0); let low = R;
    for (let j = 1; j < R - 1; j++) for (let i = 1; i < cols - 1; i++) if (inside(i, j)) { deep[i + j * 32] = 1; low = Math.min(low, j); }
    const tall = R > 14 ? 2 : 1, fat = R > 9 ? 2 : 1, half = Math.max(1, cols / 2 - 3);
    for (let j = 1; j < R - 1; j++) for (let i = 1; i < cols - 1; i++) {
      if (!deep[i + j * 32]) continue; let ink = NIGHT; const m = i + 0.5 - cols / 2, top = !deep[i + (j + 1) * 32] || (tall > 1 && !deep[i + (j + 2) * 32]), bottom = !deep[i + (j - 1) * 32];
      if (teeth > 0.5 && top) ink = Math.floor(Math.abs(m) / 2) % 2 ? TOOTH2 : TOOTH; else if (teeth > 1.5) { if (bottom) ink = Math.floor(Math.abs(m) / 2) % 2 ? TOOTH2 : TOOTH; } else if (tongue > 0.3 && j < low + fat && Math.abs(m) < half) ink = TONGUE;
      d.set(i, j, ink);
    }
    if (tongue > 1.4 && low < R) {                                    // it hangs out: a drawing of its own, with a thickness
      const long = tongue - 0.6, tw = clamp(cols - 6, 3, 5); hang.size(tw, long / C); hang.cw = C; hang.ch = long / hang.h; hang.x = d.x; hang.y = d.y + (low + 1 - R / 2) * d.ch - long / 2; hang.wag = q('wag');
      for (let j = 0; j < hang.h; j++) for (let i = 0; i < tw; i++) if (j || (i && i < tw - 1)) hang.set(i, j, i === (tw - 1) / 2 && j > 1 ? TONGUE2 : TONGUE);
    }
  }
  /** Works out the five drawings of his face as it is now; mood: the pixel face of his mood. */
  shape(P, mood) {
    const open = clamp(P.s.open.x, 0, 1.15), lx = P.now('lookX') * 0.5, ly = -P.now('lookY') * 0.4, size = P.now('cheek'), pink = Math.round(clamp(P.now('rougir'), 0, 1) * 12);
    this.eyes.forEach((d, i) => this.eye(d, i ? 1 : -1, i ? 'oeild' : 'oeilg', P, mood, open, lx, ly)); this.mouth(P, mood, lx, ly);
    const push = Math.max(0, this.lips.w * this.lips.cw / 2 + 0.9 - FACE.cheekDX);                                                  // a very wide mouth pushes his cheeks aside
    this.cheeks.forEach((d, i) => { if (size < 0.1) { d.h = 0; return; } d.stamp(CHEEK, 0.64 * size, 0.51 * size); d.x = FACE.axis + (i ? 1 : -1) * (FACE.cheekDX + push); d.y = FACE.cheekY; d.tint(pink ? BLUSH[pink] : MINT); });
  }
  /** Lays them on his front, in 3D. */
  show(P) {
    const away = !P.body.group.visible; this.n = 0;
    for (const d of this.all) {
      if (!d.h) { this.uniforms.tile.value[d.k].set(0, 0, -9, -9); continue; }
      const block = away || d.out > 0.35 || d.keep > 0.2, U = this.uniforms, k = d.k;
      if (block) { this.block(P, d, Math.max(d.out, away ? 0.4 : 0.7)); U.tile.value[k].set(0, 0, -9, -9); continue; }
      this.print(d); const c = GLEAM[d.hue] || d.rgb; U.spot.value[k].set(d.x - d.w * d.cw / 2, d.y - d.h * d.ch / 2, 1 / d.cw, 1 / d.ch); U.tile.value[k].set(d.tx, d.ty, d.w, d.h); U.gleam.value[k].set(c[0], c[1], c[2], d.round);
    }
    if (this.tongue.h) { const d = this.tongue; d.keep = 0; d.bx = d.by = 0; this.block(P, d, 0.6); }
    const m = this.mesh; m.count = this.n; m.visible = this.n > 0; if (this.n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  }
  /** Writes a drawing in the texture, if it has changed, with its glow. */
  print(d) {
    const { g, old, mw, mh } = d, key = d.w + d.h * 64; let same = key === d.key; if (same) for (let k = 0; k < g.length; k++) if (g[k] !== old[k]) { same = false; break; } if (same) return;
    d.key = key; old.set(g); const px = this.data, up = W * H * 4, on = (i, j) => (d.get(i, j) === OWN ? 1 : 0);
    for (let j = -2; j < mh + 2; j++) for (let i = -2; i < mw + 2; i++) {
      const at = ((d.ty + j) * W + d.tx + i) * 4, ink = d.get(i, j), c = ink === OWN ? d.rgb : INKS[ink]; px[at] = c[0] * 255; px[at + 1] = c[1] * 255; px[at + 2] = c[2] * 255; px[at + 3] = ink > OWN ? 255 : 0;
      px[at + up] = 178 * (0.49 * on(i, j) + 0.105 * (on(i - 1, j) + on(i + 1, j) + on(i, j - 1) + on(i, j + 1)) + 0.0225 * (on(i - 1, j - 1) + on(i + 1, j - 1) + on(i - 1, j + 1) + on(i + 1, j + 1)));
    }
    this.tex.needsUpdate = true;
  }
  /** The same drawing in blocks, that comes out of him by a given length. One that bends is a staircase: each step is shifted by whole pixels. */
  block(P, d, long) {
    O.copy(P.at(d.x, d.y, F)); X.copy(P.at(d.x + C, d.y, F)).sub(O).divideScalar(C); Y.copy(P.at(d.x, d.y + C, F)).sub(O).divideScalar(C); Z.crossVectors(X, Y).normalize();
    if (d.keep > 0.01) { const s = P.group.scale; KEEP.set(1 / s.x, 1 / s.y, 1 / s.z).lerp(ONE, 1 - d.keep); X.multiply(KEEP); Y.multiply(KEEP); Z.multiply(KEEP); }      // it is not squashed with him
    const n = cutUp(d), bent = Math.hypot(d.bx, d.by) / C, slices = d === this.tongue || long < 2 || bent < 2 ? 1 : clamp(Math.round(bent) + 1, 3, 8), mesh = this.mesh, col = mesh.instanceColor.array;
    for (let s = 0; s < slices; s++) {
      const z0 = s ? long * s / slices : -0.4, z1 = long * (s + 1) / slices, t = slices > 1 ? (s + 1) / slices : 0, dx = Math.round(d.bx * t * t / C) * C, dy = Math.round(d.by * t * t / C) * C, shade = s < slices - 1 ? 0.8 : 1;
      for (let k = 0; k < n && this.n < MOST; k++) {
        const [i0, j0, i1, j1, ink] = RECTS[k], c = ink === OWN ? d.rgb : INKS[ink]; let x = ((i0 + i1) / 2 - d.w / 2) * d.cw + dx; const y = ((j0 + j1) / 2 - d.h / 2) * d.ch + dy, z = (z0 + z1) / 2;
        if (d === this.tongue) { const f = 1 - (j0 + j1) / 2 / d.h; x += Math.round((d.wag || 0) * f * f * d.h * 0.14 / 0.3) * 0.3; }      // it swings, pixel by pixel
        VX.copy(O).addScaledVector(X, x).addScaledVector(Y, y).addScaledVector(Z, z); M.makeBasis(VY.copy(X).multiplyScalar((i1 - i0) * d.cw), VZ.copy(Y).multiplyScalar((j1 - j0) * d.ch), TMP.copy(Z).multiplyScalar(z1 - z0)); M.setPosition(VX);
        mesh.setMatrixAt(this.n, M); col[this.n * 3] = c[0] * shade; col[this.n * 3 + 1] = c[1] * shade; col[this.n * 3 + 2] = c[2] * shade; this.n++;
      }
    }
  }
}
const TMP = new T.Vector3(), LO = new Float32Array(32), HI = new Float32Array(32), IN = new Uint8Array(32 * 32), GLEAM = { [LIME]: rgb('#beff3c').map((v) => v * 0.93), [MINT]: rgb('#beff3c').map((v) => v * 0.93) };
const BLUSH = Array.from({ length: 13 }, (_, i) => '#' + (i < 5 ? new T.Color(MINT).lerp(new T.Color('#ffd9e4'), i / 5) : new T.Color('#ffd9e4').lerp(new T.Color('#ff5f93'), (i - 5) / 7)).getHexString());      // from mint to pink through a very light pink: straight across, they would turn grey
Object.assign(P3, { LIME, MINT, ROSE, SIGNS, Face, INK: { OWN, NIGHT, TOOTH, TOOTH2, TONGUE, TONGUE2 } });
})(window.P3, window.THREE);
