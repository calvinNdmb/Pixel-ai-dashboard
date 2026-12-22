/* solide.js: small maths, springs, and how a flat drawing made of right angles becomes a soft solid.
   Everything of the 3D Pixel lives in one object, P3. Plain scripts, loaded in the order of index.html; three.js (r160) is the global THREE. */
window.P3 = window.P3 || {};
((P3, T) => {
'use strict';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a), mix = (a, b, t) => a + (b - a) * t;
const sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };       // a smooth step from 0 (at a) to 1 (at b)

/** A spring: no duration, only a stiffness and a damping. t is where it wants to go, x where it is. */
class Spring {
  constructor(k, z, x = 0, feel = true) { this.k0 = k; this.z0 = z; this.k = k; this.z = z; this.x = x; this.v = 0; this.a = 0; this.t = x; this.feel = feel; }
  step(h) { this.a = -this.k * (this.x - this.t) - 2 * this.z * Math.sqrt(this.k) * this.v; this.v += this.a * h; this.x += this.v * h; }
}

/* ---------- the solid ----------
   A flat drawing given by its outline (right angles only) becomes a solid: the outline is pushed back to give it a
   thickness, and the edge between the faces and the sides is rounded. Nothing is blurred: the steps stay sharp.
   The two flat faces are cut into small squares, so the solid can bend, twist and stretch like rubber.
   Every edge of the outline can also slide in and out on its own spring: that is what makes the border alive. */
const ROUNDS = 4, ARC = 4;                                            // steps in the rounding of the edge, and round an outer corner
function buildSolid(outline, o) {
  const P = outline.map((p) => [p[0], p[1]]), n = P.length, R = o.bevel, D = o.depth, HALF = Math.PI / 2;
  let area = 0; for (let i = 0; i < n; i++) { const q = P[(i + 1) % n]; area += P[i][0] * q[1] - q[0] * P[i][1]; }
  if (area < 0) P.reverse();                                          // counter-clockwise, seen from the front
  const E = P.map((p, i) => {                                         // the edges, each with the direction it faces
    const q = P[(i + 1) % n], horiz = Math.abs(p[1] - q[1]) < 1e-6, dir = Math.sign(horiz ? q[0] - p[0] : q[1] - p[1]), len = Math.abs(horiz ? q[0] - p[0] : q[1] - p[1]);
    return { i, horiz, dir, len, c0: horiz ? p[1] : p[0], out: horiz ? -dir : dir, nx: horiz ? 0 : dir, ny: horiz ? -dir : 0, x0: p[0], y0: p[1], x1: q[0], y1: q[1], mx: (p[0] + q[0]) / 2, my: (p[1] + q[1]) / 2, o: 0, v: 0, t: 0, f: 0, u: 0, min: 0 };
  });
  const total = E.reduce((s, e) => s + e.len, 0); let run = 0;
  for (const e of E) { e.u = (run + e.len / 2) / total; run += e.len; }                         // how far along the outline it sits, from 0 to 1
  const C = P.map((p, i) => {                                         // the corners: 'a' is the edge that arrives, 'b' the one that leaves; (qx, qy) is the same corner on the flat face
    const a = E[(i + n - 1) % n], b = E[i];
    return { a, b, convex: a.nx * b.ny - a.ny * b.nx > 0, x: p[0], y: p[1], qx: p[0] - (a.nx + b.nx) * R, qy: p[1] - (a.ny + b.ny) * R };
  });
  E.forEach((e, i) => { e.min = Math.min(e.len, Math.max(0.5 * e.len, (C[i].convex ? R : 0) + (C[(i + 1) % n].convex ? R : 0) + 0.15)); });      // an edge may not shrink below this

  // the flat face: a grid whose lines pass through every corner, with no square wider than o.cell
  const grid = (vals) => {
    const u = [...vals].sort((a, b) => a - b).filter((v, k, s) => !k || v - s[k - 1] > 1e-4), out = [u[0]];
    for (let k = 1; k < u.length; k++) { const gap = u[k] - u[k - 1], m = Math.max(1, Math.ceil(gap / o.cell - 1e-6)); for (let s = 1; s <= m; s++) out.push(u[k - 1] + gap * s / m); }
    return out;
  };
  const seams = o.seams ? E.filter((e) => e.horiz && e.c0 > o.seams[0] && e.c0 < o.seams[1]).map((e) => e.c0 - e.ny * (R + 0.06)) : [];      // a second line just inside the level edges of his sides: when a step turns over, the faces above and below it part there
  const X = grid(C.map((c) => c.qx)), Y = grid([...C.map((c) => c.qy), ...seams]), nx = X.length - 1, ny = Y.length - 1;
  const inside = (x, y) => { let k = false; for (let i = 0, j = n - 1; i < n; j = i++) { const a = C[i], b = C[j]; if ((a.qy > y) !== (b.qy > y) && x < (b.qx - a.qx) * (y - a.qy) / (b.qy - a.qy) + a.qx) k = !k; } return k; };
  const cell = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) cell[i + j * nx] = inside((X[i] + X[i + 1]) / 2, (Y[j] + Y[j + 1]) / 2) ? 1 : 0;
  const filled = (i, j) => i >= 0 && j >= 0 && i < nx && j < ny && cell[i + j * nx] === 1;
  const nid = (i, j) => i + j * (nx + 1), node = new Int32Array((nx + 1) * (ny + 1)).fill(-1);
  const rest = [], shade = [], rim = [], idx = [], sides = [], behind = [], wx = [], wy = [];      // positions at rest, how dark and how lit each point is, triangles (the front, then the rest), and which edges move each point (sideways, up and down)
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) if (filled(i - 1, j - 1) || filled(i, j - 1) || filled(i - 1, j) || filled(i, j)) { node[nid(i, j)] = rest.length / 3; rest.push(X[i], Y[j], D / 2); shade.push(1); rim.push(0, 0); }
  const NC = rest.length / 3;                                         // the back face is the same grid, further back
  for (let k = 0; k < NC; k++) { rest.push(rest[k * 3], rest[k * 3 + 1], -D / 2); shade.push(1); rim.push(0, 0); }
  const next = new Map();                                             // the rim of the flat face, from one grid point to the next, counter-clockwise
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (!filled(i, j)) continue;
    const a = node[nid(i, j)], b = node[nid(i + 1, j)], c = node[nid(i + 1, j + 1)], d = node[nid(i, j + 1)];
    idx.push(a, b, c, a, c, d); behind.push(a + NC, c + NC, b + NC, a + NC, d + NC, c + NC);
    if (!filled(i, j - 1)) next.set(nid(i, j), [i + 1, j]);
    if (!filled(i + 1, j)) next.set(nid(i + 1, j), [i + 1, j + 1]);
    if (!filled(i, j + 1)) next.set(nid(i + 1, j + 1), [i, j + 1]);
    if (!filled(i - 1, j)) next.set(nid(i, j + 1), [i, j]);
  }
  const loop = []; { let [key] = next.keys(), i = key % (nx + 1), j = Math.floor(key / (nx + 1)); do { loop.push([i, j]); [i, j] = next.get(nid(i, j)); } while (nid(i, j) !== key && loop.length <= next.size); }
  if (loop.length !== next.size) throw new Error('the outline is too thin somewhere for this edge rounding');
  const L = loop.length, seg = loop.map(([i, j], k) => {              // which edge of the outline each piece of that rim belongs to
    const [i2, j2] = loop[(k + 1) % L], horiz = j === j2, dir = Math.sign(horiz ? X[i2] - X[i] : Y[j2] - Y[j]), at = horiz ? Y[j] : X[i], mid = horiz ? (X[i] + X[i2]) / 2 : (Y[j] + Y[j2]) / 2;
    return E.find((e) => { const c0 = C[e.i], c1 = C[(e.i + 1) % n], lo = horiz ? c0.qx : c0.qy, hi = horiz ? c1.qx : c1.qy; return e.horiz === horiz && e.dir === dir && Math.abs((horiz ? c0.qy : c0.qx) - at) < 1e-3 && mid > Math.min(lo, hi) - 1e-3 && mid < Math.max(lo, hi) + 1e-3; });
  });
  if (seg.includes(undefined)) throw new Error('a piece of the rim matches no edge of the outline');

  // the rounded edge and the side: a column of points at every point of the rim (a fan of columns round an outer corner, two at an inner corner, where the two sides meet in a crease)
  const cols = [], moved = new Set(), pinned = new Map();
  const rule = (v, e, t, c) => {                                      // a point on an edge follows that edge, and slides along it with its two ends; a point at a corner follows both edges of the corner
    if (c) { const h = c.a.horiz ? c.a : c.b, w = c.a.horiz ? c.b : c.a; wx.push(v, w.i, 1); wy.push(v, h.i, 1); return; }
    const a = E[(e.i + n - 1) % n], b = E[(e.i + 1) % n];
    if (e.horiz) { wy.push(v, e.i, 1); wx.push(v, a.i, 1 - t, v, b.i, t); } else { wx.push(v, e.i, 1); wy.push(v, a.i, 1 - t, v, b.i, t); }
  };
  loop.forEach(([i, j], k) => {
    const eIn = seg[(k + L - 1) % L], eOut = seg[k], base = node[nid(i, j)], x = X[i], y = Y[j];
    if (eIn === eOut) {
      const e = eIn, c0 = C[e.i], c1 = C[(e.i + 1) % n], t = e.horiz ? (x - c0.qx) / (c1.qx - c0.qx) : (y - c0.qy) / (c1.qy - c0.qy);
      const s = clamp(((x - e.x0) * (e.x1 - e.x0) + (y - e.y0) * (e.y1 - e.y0)) / (e.len * e.len), 0, 1);      // how far along the edge, from 0 to 1
      let nook = null;                                                // close to an inner corner, the rounding of this edge runs into the rounding of the other edge of that corner: the column stops at the crease between the two
      for (const c of [c0, c1]) if (!c.convex) { const m = Math.hypot(x - c.qx, y - c.qy); if (m < R - 1e-6) nook = { c, m, f: c === c0 ? c.a : c.b }; }
      cols.push({ base, x, y, ox: e.nx, oy: e.ny, e, t, c: null, join: true, nook, shade: 1 - 0.5 * Math.max(c0.convex ? 0 : 1 - s, c1.convex ? 0 : s) });      // the sides get darker towards an inner corner, where less light comes in
      return;
    }
    const c = C[eOut.i];
    if (c.convex) for (let s = 0; s <= ARC; s++) { const ph = s / ARC * HALF; cols.push({ base, x, y, ox: eIn.nx * Math.cos(ph) + eOut.nx * Math.sin(ph), oy: eIn.ny * Math.cos(ph) + eOut.ny * Math.sin(ph), c, join: true, nook: null, shade: 1 }); }
    else for (let s = 0; s < 2; s++) cols.push({ base, x, y, ox: eIn.nx + eOut.nx, oy: eIn.ny + eOut.ny, c, join: s === 1, nook: null, shade: 0.5 });
  });
  const LIT = o.lit;                                                  // how much the rounded edge shines by itself, ring after ring, from the face to the side
  for (const cl of cols) {
    cl.v = [cl.base];
    for (let side = 1; side >= -1; side -= 2) for (let q = 1; q <= ROUNDS; q++) {
      const r = side > 0 ? q : ROUNDS + 1 - q, th = (1 - r / ROUNDS) * HALF, d = R * Math.cos(th), v = rest.length / 3, lit = LIT[r];
      const past = cl.nook && d > cl.nook.m + 1e-6 ? d - cl.nook.m : 0, dark = past ? 0.5 : cl.shade;      // past the crease: the point stays on the crease
      rest.push(cl.x + cl.ox * d + (past ? cl.nook.f.nx * past : 0), cl.y + cl.oy * d + (past ? cl.nook.f.ny * past : 0), side * (D / 2 - R + R * Math.sin(th)));
      shade.push(dark); rim.push(lit * (0.4 + 0.6 * dark), 0);
      cl.v.push(v); if (past) pinned.set(v, cl.nook.c);
    }
    cl.v.push(cl.base + NC);
    for (const v of cl.v) if (!moved.has(v)) { moved.add(v); rule(v, cl.e, cl.t, pinned.get(v) || cl.c); }
    const facing = (1 - 0.95 * Math.max(0, cl.ox)) * (1 - 0.7 * Math.max(0, -cl.oy));      // the light comes from the left and from above: less glow on the edges that face right or down
    rim[cl.base * 2] = LIT[0]; rim[(cl.base + NC) * 2] = LIT[0];
    if (o.own) { rim[cl.base * 2 + 1] = Math.max(rim[cl.base * 2 + 1], o.own[0] * facing); rim[(cl.base + NC) * 2 + 1] = Math.max(rim[(cl.base + NC) * 2 + 1], o.own[1] * facing); }
  }
  cols.forEach((a, k) => {
    if (!a.join) return; const b = cols[(k + 1) % cols.length];
    for (let r = 0; r < a.v.length - 1; r++) { const p = a.v[r], q = b.v[r], s = b.v[r + 1], t = a.v[r + 1], into = r < ROUNDS ? idx : sides; if (p !== q) into.push(p, s, q); if (t !== s) into.push(p, t, s); }
  });
  const front = idx.length; for (const v of sides) idx.push(v); const seen = idx.length; for (const v of behind) idx.push(v);
  if (o.lift) for (let v = 1; v < rim.length; v += 2) rim[v] += o.lift;      // the whole of it a little lighter

  // the points inside the faces follow the edges near them, less and less with distance: the faces stretch like a sheet of rubber
  const near = R + 0.1, far = near + 1.3, count = rest.length / 3;
  for (let v = 0; v < 2 * NC; v++) {
    if (moved.has(v)) continue;
    const x = rest[v * 3], y = rest[v * 3 + 1], found = [[], []]; let sum = [0, 0];
    for (const e of E) {
      const px = clamp(x, Math.min(e.x0, e.x1), Math.max(e.x0, e.x1)), py = clamp(y, Math.min(e.y0, e.y1), Math.max(e.y0, e.y1)), w = 1 - sm(near, far, Math.hypot(x - px, y - py));
      if (w > 0) { found[e.horiz ? 1 : 0].push(e.i, w); sum[e.horiz ? 1 : 0] += w; }
    }
    for (let ax = 0; ax < 2; ax++) for (let k = 0; k < found[ax].length; k += 2) (ax ? wy : wx).push(v, found[ax][k], found[ax][k + 1] / Math.max(1, sum[ax]));
  }
  const twins = []; if (seams.length) { const at = new Map(); for (let v = 0; v < 2 * NC; v++) at.set(rest[v * 3].toFixed(3) + '|' + rest[v * 3 + 1].toFixed(3) + '|' + (rest[v * 3 + 2] > 0), v); for (let v = 0; v < 2 * NC; v++) for (const y of seams) if (Math.abs(rest[v * 3 + 1] - y) < 1e-4) for (const d of [0.06, -0.06]) { const w = at.get(rest[v * 3].toFixed(3) + '|' + (y + d).toFixed(3) + '|' + (rest[v * 3 + 2] > 0)); if (w !== undefined && !moved.has(w)) twins.push(v, w); } }      // two points that are almost the same share their shading
  const thin = (v) => seams.some((y) => Math.abs(rest[v * 3 + 1] - y) < 0.061), shaded = []; let shown = 0; for (let k = 0; k < idx.length; k += 3) { if (k === seen) shown = shaded.length; const [a, b, c] = [idx[k], idx[k + 1], idx[k + 2]], ys = [a, b, c].map((v) => rest[v * 3 + 1]); if (!(seams.length && Math.max(...ys) - Math.min(...ys) < 0.061 && thin(a) && thin(b) && thin(c) && a < 2 * NC && b < 2 * NC && c < 2 * NC)) shaded.push(a, b, c); }      // the triangles that count for the shading: not the slivers along the seams
  const uv = new Float32Array(count * 2);
  if (o.uv) for (let v = 0; v < count; v++) if (rest[v * 3 + 2] > 0) { uv[v * 2] = (rest[v * 3] - o.uv.x0) / o.uv.w; uv[v * 2 + 1] = (rest[v * 3 + 1] - o.uv.y0) / o.uv.h; }
  const pack = (list) => { const m = list.length / 3, v = new Uint16Array(m), e = new Uint16Array(m), w = new Float32Array(m); for (let k = 0; k < m; k++) { v[k] = list[k * 3]; e[k] = list[k * 3 + 1]; w[k] = list[k * 3 + 2]; } return { v, e, w }; };
    // when he swells, every upright edge slides sideways as one piece, so the steps of his outline stay steps: the points of the rounding follow it (hang), and those further in are pushed as if they were at the height of that edge (band)
  const band = new Float32Array(count), hung = new Uint8Array(count), hang = []; for (const v of moved) hung[v] = 1; for (let k = 0; k < wx.length; k += 3) if (hung[wx[k]]) hang.push(wx[k], wx[k + 1], wx[k + 2]);
  for (let v = 0; v < count; v++) { const x = rest[v * 3], y = rest[v * 3 + 1]; let far = 1e9; band[v] = y; for (const e of E) { const ya = C[e.i].qy, yb = C[(e.i + 1) % n].qy; if (!e.horiz && e.nx * x > 0 && y >= Math.min(ya, yb) - 1e-4 && y <= Math.max(ya, yb) + 1e-4 && (e.x0 - x) * e.nx >= -1e-3 && Math.abs(e.x0 - x) < far) { far = Math.abs(e.x0 - x); band[v] = e.my; } } }
  const inset = []; for (let k = 0; k < wy.length; k += 3) if (hung[wy[k]]) { const e = E[wy[k + 1]], w = wy[k + 2]; inset.push(wy[k], wy[k + 1], w > 0.999 ? rest[wy[k] * 3 + 1] - e.c0 : -e.ny * R * w); }      // how far from its level edge a point is, because of the rounding
  if (o.seams) for (const e of E) {                                   // along each level edge of his sides, two lines of points almost touch: the first follows the part of him beyond that edge, the second the part before it. What is above and what is below can then slide apart cleanly
    if (!e.horiz || e.c0 < o.seams[0] || e.c0 > o.seams[1]) continue;
    const p = E[(e.i + n - 1) % n], q = E[(e.i + 1) % n], far = (p.my - e.c0) * e.ny > 0 ? p : q, edge = far.x0 - far.nx * R, xa = C[e.i].qx, xb = C[(e.i + 1) % n].qx, line = e.c0 - e.ny * R;
    for (let v = 0; v < 2 * NC; v++) {
      const x = rest[v * 3], off = (line - rest[v * 3 + 1]) * e.ny; if (hung[v] || x * e.mx <= 0 || (Math.abs(off) > 1e-4 && Math.abs(off - 0.06) > 1e-4)) continue;
      const near = Math.abs(x) < Math.abs(edge) + 1e-3; if (near && Math.abs(off) < 1e-4) band[v] = far.my;
      if (near || (x > Math.min(xa, xb) - 1e-3 && x < Math.max(xa, xb) + 1e-3)) { const w = near ? sm(5.2, 7.4, Math.abs(x)) : 1; if (w > 0) inset.push(v, e.i, (rest[v * 3 + 1] - e.c0) * w); }
    }
  }
  const high = new Float32Array(count); for (let v = 0; v < count; v++) high[v] = o.high === undefined ? rest[v * 3 + 1] : o.high;      // how high each point is on him: a colour can rise in him like in a thermometer
  return { E, count, rest: new Float32Array(rest), shade: new Float32Array(shade), rim: new Float32Array(rim), uv, high, band, hung, twins, shaded: new Uint16Array(shaded), shown, index: new Uint16Array(idx), front, seen, back: Uint8Array.from({ length: count }, (_, v) => (v >= NC && v < 2 * NC && !moved.has(v) ? 1 : 0)), wx: pack(wx), wy: pack(wy), hang: pack(hang), inset: pack(inset) };
}
class Solid {
  constructor(outline, o, front, behind = front) {
    const B = buildSolid(outline, o), g = new T.BufferGeometry();
    this.B = B; this.E = B.E; this.play = o.play; this.rig = null; this.stale = true; this.backs = true;
    this.pos = new Float32Array(B.rest); this.nor = new Float32Array(B.count * 3);
    this.dx = new Float32Array(B.count); this.dy = new Float32Array(B.count); this.val = new Float32Array(B.E.length); this.push = new Float32Array(B.E.length); this.fold = new Float32Array(B.E.length); this.swollen = false; this.swell = new Float32Array(B.count);
    this.aPos = new T.BufferAttribute(this.pos, 3); this.aPos.setUsage(T.DynamicDrawUsage);
    this.aNor = new T.BufferAttribute(this.nor, 3); this.aNor.setUsage(T.DynamicDrawUsage);
    g.setAttribute('position', this.aPos); g.setAttribute('normal', this.aNor); g.setAttribute('shade', new T.BufferAttribute(B.shade, 1)); g.setAttribute('uv', new T.BufferAttribute(B.uv, 2)); g.setAttribute('rim', new T.BufferAttribute(B.rim, 2)); g.setAttribute('high', new T.BufferAttribute(B.high, 1));
    g.setIndex(new T.BufferAttribute(B.index, 1)); g.addGroup(0, B.front, 0); g.addGroup(B.front, B.index.length - B.front, 1);
    this.geo = g; const mesh = new T.Mesh(g, [front, behind]); mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false; mesh.matrix.set(1, 0, 0, 0, 0, 1, o.slant || 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
    this.group = new T.Group(); this.group.add(mesh);
    this.refresh();
  }
  /** One step of time for the border: every edge is a small mass on a spring, pulled towards where it should be. */
  step(h, k, z) {
    const d = 2 * z * Math.sqrt(k), m = this.play;
    for (const e of this.E) {
      e.v += (-k * (e.o - e.t) - d * e.v + e.f) * h; e.o += e.v * h;
      if (e.o > m) { e.o = m; if (e.v > 0) e.v = 0; } else if (e.o < -m) { e.o = -m; if (e.v < 0) e.v = 0; }
      if (e.o !== 0 || e.v !== 0) this.stale = true;
    }
  }
  /** A sudden push on all the edges that face a given direction (he was thrown the other way). */
  kick(vx, vy) { for (const e of this.E) e.v += vx * e.nx + vy * e.ny; this.stale = true; }
  /** No edge may get too short: when one does, its two neighbours are pushed apart. */
  hold() {
    const E = this.E, n = E.length;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {
      const e = E[i], a = E[(i + n - 1) % n], b = E[(i + 1) % n], lack = e.min - e.dir * ((b.c0 + b.out * b.o) - (a.c0 + a.out * a.o));
      if (lack > 0) { const pa = -0.5 * lack * e.dir * a.out, pb = 0.5 * lack * e.dir * b.out; a.o += pa; b.o += pb; if (a.v * pa < 0) a.v = 0; if (b.v * pb < 0) b.v = 0; }
    }
  }
  /** What never changes for the points of a body that bends: their weights, and at which height each one is. */
  prepare() {
    const B = this.B, rest = B.rest, h = this.levels = this.rig.heights([...this.E.map((e) => e.my), ...Array.from(B.band), ...Array.from({ length: B.count }, (_, i) => rest[i * 3 + 1])]);
    this.weights = this.rig.weights(rest); this.own = Uint32Array.from({ length: B.count }, (_, i) => h.of(rest[i * 3 + 1])); this.step1 = Uint32Array.from(B.band, (y) => h.of(y)); this.rank = this.E.map((e) => h.of(e.my));
    this.outer = Float32Array.from({ length: B.count }, (_, i) => sm(5, 8.2, Math.abs(rest[i * 3])));
  }
  /** Writes the surface: every point goes where its edges take it, then through the bending of the body (if it has one); the shading follows.
      swollen: his volumes push his points sideways. */
  refresh() {
    if (!this.stale && !this.rig) return; this.stale = false; const g = this.geo, backs = this.backs, last = g.groups[1], many = (backs ? this.B.index.length : this.B.seen) - this.B.front; if (last.count !== many) last.count = many;      // backs: his flat back may be seen
    const B = this.B, E = this.E, val = this.val, dx = this.dx, dy = this.dy, pos = this.pos, nor = this.nor, rest = B.rest, N = B.count, rig = this.rig, ix = B.shaded, skip = backs ? null : B.back, swollen = rig !== null && this.swollen, { push, fold, swell } = this;
    for (let i = 0; i < E.length; i++) val[i] = E[i].out * E[i].o;
    dx.fill(0); dy.fill(0);
    for (let k = 0, w = B.wx, m = w.v.length; k < m; k++) dx[w.v[k]] += w.w[k] * val[w.e[k]];
    for (let k = 0, w = B.wy, m = w.v.length; k < m; k++) dy[w.v[k]] += w.w[k] * val[w.e[k]];
    if (rig !== null && !this.weights) this.prepare();
    if (swollen) {
      const n = E.length, c = this.levels.c, { own, step1, outer, rank } = this; rig.tune(this.levels); for (let i = 0; i < n; i++) push[i] = E[i].horiz ? 0 : rig.pushed(E[i].c0, c, rank[i]);
      for (let i = 0; i < n; i++) { const e = E[i]; fold[i] = e.horiz ? clamp((e.len + (push[(i + 1) % n] - push[(i + n - 1) % n]) * e.dir) / Math.min(e.len, 1.2), 0, 1) - 1 : 0; }      // a step that gets narrower than its rounding loses it; a step that turns over becomes a flat ledge, seen from below
      for (let i = 0, j = 0; i < N; i++, j += 3) { if (B.hung[i] || (skip && skip[i])) { swell[i] = 0; continue; } const x = rest[j], g = outer[i]; swell[i] = (g < 1 ? (1 - g) * rig.pushed(x, c, own[i]) : 0) + (g > 0 ? g * rig.pushed(x, c, step1[i]) : 0); }
      for (let k = 0, w = B.hang, m = w.v.length; k < m; k++) swell[w.v[k]] += w.w[k] * push[w.e[k]];
      for (let k = 0, w = B.inset, m = w.v.length; k < m; k++) dy[w.v[k]] += w.w[k] * fold[w.e[k]];
    }
    for (let i = 0, j = 0; i < N; i++, j += 3) { pos[j] = rest[j] + dx[i]; pos[j + 1] = rest[j + 1] + dy[i]; pos[j + 2] = rest[j + 2]; }
    if (rig !== null) rig.move(pos, N, this.weights, swollen ? swell : null, skip);
    nor.fill(0);
    for (let k = 0, m = backs ? ix.length : B.shown; k < m; k += 3) {
      const a = ix[k] * 3, b = ix[k + 1] * 3, c = ix[k + 2] * 3;
      const e1x = pos[b] - pos[a], e1y = pos[b + 1] - pos[a + 1], e1z = pos[b + 2] - pos[a + 2], e2x = pos[c] - pos[a], e2y = pos[c + 1] - pos[a + 1], e2z = pos[c + 2] - pos[a + 2];
      const x = e1y * e2z - e1z * e2y, y = e1z * e2x - e1x * e2z, z = e1x * e2y - e1y * e2x;
      nor[a] += x; nor[a + 1] += y; nor[a + 2] += z; nor[b] += x; nor[b + 1] += y; nor[b + 2] += z; nor[c] += x; nor[c + 1] += y; nor[c + 2] += z;
    }
    for (let k = 0, w = B.twins; k < w.length; k += 2) { const a = w[k] * 3, b = w[k + 1] * 3; for (let i = 0; i < 3; i++) nor[a + i] = nor[b + i] = nor[a + i] + nor[b + i]; }
    for (let j = 0, m = N * 3; j < m; j += 3) { const x = nor[j], y = nor[j + 1], z = nor[j + 2], l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); nor[j] = x * l; nor[j + 1] = y * l; nor[j + 2] = z * l; }
    this.aPos.needsUpdate = true; this.aNor.needsUpdate = true;
  }
}
/** A cube with rounded edges, one unit wide. */
function softCube(r = 0.13, seg = 4) {
  const geo = new T.BoxGeometry(1, 1, 1, seg, seg, seg), p = geo.attributes.position, n = geo.attributes.normal, lim = 0.5 - r, v = new T.Vector3(), q = new T.Vector3();
  const glow = new Float32Array(p.count * 2), FACES = [0.4, 0.6, 1.05, 0.5, 1, 0.4], per = p.count / 6;      // how bright each face is: right, left, top, bottom, front, back
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); q.set(clamp(v.x, -lim, lim), clamp(v.y, -lim, lim), clamp(v.z, -lim, lim));
    v.sub(q).normalize(); n.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, q.x + v.x * r, q.y + v.y * r, q.z + v.z * r);
    glow[i * 2 + 1] = FACES[Math.floor(i / per)];
  }
  geo.setAttribute('rim', new T.BufferAttribute(glow, 2));
  return geo;
}

Object.assign(P3, { TAU, clamp, rnd, mix, sm, Spring, Solid, softCube });
})(window.P3, window.THREE);
