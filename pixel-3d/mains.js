/* mains.js: his hands. At rest, each one is the small pixel mitten of the picture. When an animation needs fingers, they
   come out of the mitten, and it becomes a plump cartoon glove (three fingers and a thumb) drawn in the same pixels as him; it goes back afterwards. */
((P3, T) => {
'use strict';
const { clamp, sm, Spring, Solid, HANDS, DEPTH, HAND, LIT, SLANT } = P3, DEG = Math.PI / 180;

/* ---------- a slab of pixels ----------
   Every part of the glove is, like him, a small pixel drawing with a thickness: a pile of layers from the bottom to the top. Where two layers meet, the outline makes a step.
   The edge between the faces and the sides is rounded, and it carries the line of light. */
const SHINE = [0, 0.52, 0.76, 0.1], RINGS = SHINE.length - 1;         // the shine of the rounded edge, ring after ring, from the face to the side (LIT does the same for his body)
const CORNER = 0.35, BEND = CORNER + (1 - CORNER) * Math.SQRT1_2;     // how square the corners of the drawing stay (1: sharp, 0: as round as the edge), and where their middle is
const order = (back, list) => (back ? list.reverse() : list);
/** layers: [its top, its left side, its right side, how many more lines of points cross it]. base: where the first one starts; half(y): half the thickness; edge, deep: how far the rounded edge
    goes on the face and into the thickness; mids: the upright lines of points of the faces; open: its foot is hidden; grows: is each layer narrower than the next one? (given to make the same slab
    again with other sizes, point for point). Gives the heights of its lines; its points: their line, how far they are from it (e), across (a), in the thickness (b), the way they face, their light; and its triangles. */
function slab(layers, { base, half, edge = 0.26, deep = 0.48, mids = [0], open = false, grows = layers.map((l, i) => i + 1 < layers.length && layers[i + 1][2] > l[2]) }) {
  const pts = [], tri = [], ys = [], light = [], right = [], left = [], foot = [], head = [];
  const put = (row, a, e, b, na, ne, nb, rim, shade, halo = 0) => pts.push({ row, a, e, b, na, ne, nb, rim, shade, halo }) - 1;
  const line = (y, xs, lit = 1) => { const row = ys.push(y) - 1, h = half(y); light.push(lit); return xs.map((x) => { const halo = mids.includes(x) ? 0 : 1, k = put(row, x, 0, h, 0, 0, 1, 0, 1, halo); put(row, x, 0, -h, 0, 0, -1, 0, 1, halo); return k; }); };      // a line of points across the front face; each one is followed by its twin on the back
  const column = (k, oa, oe, na, ne, shade = 1) => {                  // from a point of the front face, over the rounded edge, along the side, to the back
    const { row, a, b: h } = pts[k], v = [k];
    for (const z of [1, -1]) for (let q = 1; q <= RINGS; q++) {
      const r = z > 0 ? q : RINGS + 1 - q, t = r / RINGS * Math.PI / 2, s = Math.sin(t), c = Math.cos(t); v.push(put(row, a + oa * edge * s, oe * edge * s, z * (h - deep * (1 - c)), na * s, ne * s, z * c, SHINE[r] * shade * light[row], shade));
    }
    return [...v, k + 1];
  };
  // an outer corner is round (three columns), an inner one is a sharp crease with less light in it (two columns); big: how big the step is, when it is smaller than the rounding (0: no step at all, the side is flat)
  const corner = (list, k, s, up, big = 1) => list.push(...order(up < 0, [[1, CORNER, 0], [BEND, BEND, 1], [CORNER, 1, 2]].map(([oa, oe, t]) => column(k, s * Math.max(oa, 1 - big), up * oe, s * Math.cos(t * big * Math.PI / 4), up * Math.sin(t * big * Math.PI / 4)))));
  const crease = (list, k, s, up, big) => list.push(...order(up > 0, [0, big].map((t) => column(k, s, up, s * Math.cos(t * Math.PI / 2), up * Math.sin(t * Math.PI / 2), 1 - 0.4 * big))));
  const inner = (l) => [l[1] + edge, l[2] - edge], full = (l) => { const [a, b] = inner(l); return [a, ...mids, b]; };
  const ends = (y, l, up, list) => { const p = line(y, full(l), l[4]); corner(left, p[0], -1, up); corner(right, p[p.length - 1], 1, up); for (const k of p.slice(1, -1)) list.push(column(k, 0, up, 0, up)); return p; };
  const plain = (y, l) => { const p = line(y, full(l)); left.push(column(p[0], -1, 0, -1, 0)); right.push(column(p[p.length - 1], 1, 0, 1, 0)); return p; };
  const zip = (p, q) => { for (let i = 0, j = 0; i < p.length - 1 || j < q.length - 1;) { const low = j === q.length - 1 || (i < p.length - 1 && pts[p[i + 1]].a <= pts[q[j + 1]].a), a = p[i], c = q[j], b = low ? p[++i] : q[++j]; tri.push(a, b, c, a + 1, c + 1, b + 1); } };      // the triangles between two lines of the faces
  let under = open ? plain(base, layers[0]) : ends(base + edge, layers[0], -1, foot);
  layers.forEach((l, i) => {
    const next = layers[i + 1], up = grows[i] ? -1 : 1, y0 = ys[ys.length - 1], y1 = l[0] - up * edge;
    for (let j = 1; j <= l[3]; j++) { const p = plain(y0 + (y1 - y0) * j / (l[3] + 1), l); zip(under, p); under = p; }
    if (!next) { zip(under, ends(y1, l, 1, head)); return; }
    const [thin, wide] = up < 0 ? [l, next] : [next, l], t = inner(thin), w = inner(wide), all = line(y1, [w[0], t[0], ...mids, t[1], w[1]], l[4]), most = all.slice(1, -1), n = all.length;
    for (const [list, a, b, s] of [[left, all[1], all[0], -1], [right, all[n - 2], all[n - 1], 1]]) { const big = clamp((pts[b].a - pts[a].a) * s / edge, 0, 1); if (up < 0) crease(list, a, s, up, big); corner(list, b, s, up, big); if (up > 0) crease(list, a, s, up, big); }
    zip(under, up < 0 ? most : all); under = up < 0 ? all : most;
  });
  const loop = [...foot, ...right, ...head.reverse(), ...left.reverse()];      // all the way round the outline
  loop.forEach((p, i) => { const q = loop[(i + 1) % loop.length]; if (open && i === loop.length - 1) return; for (let r = 0; r < p.length - 1; r++) { if (p[r] !== q[r]) tri.push(p[r], q[r + 1], q[r]); if (p[r + 1] !== q[r + 1]) tri.push(p[r], p[r + 1], q[r + 1]); } });
  return { pts, tri, ys, grows };
}

/* ---------- the glove at rest ----------
   Drawn for the hand on the right of the screen, open, palm towards us, fingers up: the thumb is on the left. The other hand is its mirror. */
const TIP = 0.85, IN = 0.9, LIFT = 0.045;                             // how far a finger goes beyond its length, how deep it starts inside the palm; and how much the whole of it is lighter (as the mitten)
/* Where a finger starts, its length, where it bends (up to which part of its length, and how much more than the others), and half its width: at its root, at its knuckle, at its end, then the two steps of its round tip; "fist": the same when it is folded (the thumb keeps its own). */
const FINGERS = [
  { x: -1.3, y: -0.55, L: 2.35, arc: 0.68, gain: 1.3, lean: 0, open: [0.82, 0.82, 1, 0.76, 0.48] },
  { x: -1.45, y: 0.98, L: 2.75, arc: 1, gain: 1, lean: 2.5, open: [0.76, 0.76, 0.89, 0.67, 0.42], fist: [0.76, 0.56, 0.76, 0.6, 0.38] },
  { x: 0, y: 1.22, L: 3.05, arc: 1, gain: 1, lean: 0, open: [0.76, 0.76, 0.91, 0.68, 0.42], fist: [0.76, 0.56, 0.76, 0.6, 0.38] },
  { x: 1.45, y: 0.94, L: 2.65, arc: 1, gain: 1, lean: -2.5, open: [0.76, 0.76, 0.89, 0.67, 0.42], fist: [0.76, 0.56, 0.76, 0.6, 0.38] },
];
const STEPS = [[0.2, 0, 4], [0.42, 0, 3], [1, 0.24, 2, 0.5], [1, 0.55, 0, 0.5], [1, TIP, 0, 0.8]], FOLDED = [[0.3, 0, 4], [0.55, 0, 3], ...STEPS.slice(2)];      // where its layers end (a share of its length, and more), how many more lines of points cross them, and the light of the small steps; when it is folded, its knuckle is the second one
const NATURAL = [58, 9, 0, -9];                                       // the angles of an open hand that is not stretched
const PALM = [[-1.5, -1.2, 1.2, 0], [-1, -1.75, 1.75, 0], [0.95, -2.05, 2.25, 3], [1.1, -1.95, 1.95, 0], [1.25, -1.8, 1.8, 0]], CUFF = [[-1.68, -1.58, 1.58, 0]];
/** The layers of the pixel mitten: from its outline, at each height, how far it goes on each side. */
const layersOf = (outline) => {
  const ys = [...new Set(outline.map((p) => p[1]))].sort((a, b) => a - b), at = (y) => outline.flatMap(([x0, y0], i) => { const [x1, y1] = outline[(i + 1) % outline.length]; return x0 === x1 && y > Math.min(y0, y1) && y < Math.max(y0, y1) ? [x0] : []; });
  return ys.slice(1).map((y, i) => { const xs = at((y + ys[i]) / 2); return [y, Math.min(...xs), Math.max(...xs)]; });
};

/** A turn that behaves like a spring: it overshoots, then settles. */
class Turner {
  constructor(k, z) { this.k0 = this.k = k; this.z0 = this.z = z; this.feel = true; this.q = [0, 0, 0, 1]; this.v = [0, 0, 0, 0]; this.t = [0, 0, 0, 1]; }
  step(h) {
    const { q, v, t } = this; let dot = 0; for (let i = 0; i < 4; i++) dot += q[i] * t[i];
    const s = dot < 0 ? -1 : 1, d = 2 * this.z * Math.sqrt(this.k); let l = 0;
    for (let i = 0; i < 4; i++) { v[i] += (-this.k * (q[i] - s * t[i]) - d * v[i]) * h; q[i] += v[i] * h; l += q[i] * q[i]; }
    l = Math.sqrt(l) || 1; for (let i = 0; i < 4; i++) q[i] /= l;
  }
}
class Glove {
  constructor(side, outline, mat, high) {
    const parts = [], g = new T.BufferGeometry(), mitten = layersOf(side > 0 ? outline : outline.map(([x, y]) => [-x, y])), PH = 1.12;
    // the palm is the mitten itself, whose steps slide; the cuff comes out of it
    const both = (now, o, was, p) => { const A = slab(now, o), B = slab(was.map((l, i) => [...l, now[i][3]]), { ...o, ...p, grows: A.grows }); parts.push({ A, B }); };
    both(PALM, { base: -1.95, half: () => PH, mids: [-0.75, 0, 0.75] }, mitten, { base: Math.min(...outline.map((p) => p[1])), half: () => HAND / 2, edge: 0.5, deep: 0.5 });
    both(CUFF, { base: -2.75, half: () => 1.26, mids: [-0.8, 0, 0.8] }, [[-1.1, -1.2, 1.2]], { base: -1.95, half: () => 0.9 });
    for (const f of FINGERS) {
      const L = f.L, fat = (s) => 1.04 - 0.2 * sm(f.arc < 1 ? 0.8 : 0.2, 1.8, s) - 0.14 * sm(L, L + 0.6, s);      // half its thickness: that of the palm where it leaves it, then thinner
      const make = (w, steps, grows) => slab(steps.map(([a, b, ...more], i) => [a * L + b, -w[i], w[i], ...more]), { base: -IN, half: fat, open: true, grows }), A = make(f.open, STEPS, STEPS.map((_, i) => i === 1)); parts.push({ A, B: make(f.fist || f.open, f.fist ? FOLDED : STEPS, A.grows), f });
    }
    const N = parts.reduce((n, p) => n + p.A.pts.length, 0), idx = [], arr = (k) => new Float32Array(N * k);
    this.side = side; this.pos = arr(3); this.nor = arr(3); this.rim = arr(2); this.now = arr(8); this.was = arr(8); this.rows = new Uint8Array(N); this.parts = [];      // now: the glove, or the open finger; was: the mitten, or the folded finger
    const shade = arr(1); let v = 0;
    for (const { A, B, f } of parts) {
      const from = v; for (let k = 0; k < A.tri.length; k += 3) idx.push(v + A.tri[k], v + A.tri[k + (side > 0 ? 1 : 2)], v + A.tri[k + (side > 0 ? 2 : 1)]);      // a mirror turns the triangles inside out
      A.pts.forEach((p, i) => {
        const q = B.pts[i]; shade[v] = p.shade; this.rim[v * 2] = p.rim; this.rim[v * 2 + 1] = LIFT;
        if (f) { this.now.set([p.a, p.e, p.b, p.na, p.ne, p.nb], v * 8); this.was.set([q.a - p.a, q.e, q.b, q.na - p.na, q.ne - p.ne], v * 8); this.rows[v++] = p.row; return; }
        const x = p.a, y = A.ys[p.row] + p.e; let { b, rim } = p;
        if (y > -1.6) FINGERS.forEach((g, k) => {                     // under the root of a finger, the palm goes down a little and loses its light: the finger comes out of it without a seam
          const a = (NATURAL[k] + g.lean) * DEG, dx = x - g.x, dy = y - g.y; if (Math.abs(dx * Math.cos(a) + dy * Math.sin(a)) < g.open[0] + 0.06 && dy * Math.cos(a) - dx * Math.sin(a) > (k ? -0.4 : 0.1)) { b = clamp(b, -0.97, 0.97); if (k) rim = 0; }
        });
        this.now.set([x * side, y, b, p.na * side, p.ne, p.nb, rim, LIFT], v * 8); this.was.set([q.a * side, B.ys[q.row] + q.e + SLANT * q.b, q.b, q.na * side, q.ne, q.nb, q.rim, LIFT + q.halo * (q.a * side < 0 ? 0.42 : 0.1)], v * 8); v++;
      });
      if (f) this.parts.push({ f, from, to: v, ys: Float32Array.from(A.ys), folds: Float32Array.from(B.ys, (y, i) => y - A.ys[i]), frame: new Float32Array(A.ys.length * 6), was: [9, 9, 9] }); else this.fixed = v;
    }
    this.aPos = new T.BufferAttribute(this.pos, 3); this.aPos.setUsage(T.DynamicDrawUsage); this.aNor = new T.BufferAttribute(this.nor, 3); this.aNor.setUsage(T.DynamicDrawUsage);
    g.setAttribute('position', this.aPos); g.setAttribute('normal', this.aNor); g.setAttribute('rim', (this.aRim = new T.BufferAttribute(this.rim, 2))); g.setAttribute('shade', new T.BufferAttribute(shade, 1)); g.setAttribute('high', new T.BufferAttribute(new Float32Array(N).fill(high), 1)); g.setIndex(idx);
    this.mesh = new T.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.visible = false; this.round = 9;
  }
  /** Writes the glove: round (0 = the pixel mitten, 1 = the glove), and for each finger its length, its curl (radians) and its angle (degrees). What has not moved is not written again. */
  shape(round, fingers) {
    const { pos, nor, rim, now, was } = this, out = sm(0.25, 1, round), turned = Math.abs(round - this.round) > 0.003; let wrote = turned;
    if (turned) {                                                     // the shape may go a little too far, as a spring does; the light may not
      const mix = Math.max(round, sm(0, 0.75, round)); this.round = round;
      for (let v = 0, j = 0, q = 0; v < this.fixed; v++, j += 3, q += 8) { for (let i = 0; i < 3; i++) { pos[j + i] = was[q + i] + (now[q + i] - was[q + i]) * mix; nor[j + i] = was[q + 3 + i] + (now[q + 3 + i] - was[q + 3 + i]) * mix; } for (let i = 0; i < 2; i++) rim[v * 2 + i] = was[q + 6 + i] + (now[q + 6 + i] - was[q + 6 + i]) * Math.min(1, mix); }
      this.aRim.needsUpdate = true;
    }
    for (let k = 0; k < 4; k++) {
      const p = this.parts[k], g = fingers[k], old = p.was, len = Math.max(0, g.len.x) * out;
      if (Math.max(Math.abs(old[0] - len), Math.abs(old[1] - g.curl.x), Math.abs(old[2] - g.ang.x) * DEG) < 0.004) continue;
      old[0] = len; old[1] = g.curl.x; old[2] = g.ang.x; this.finger(p, len, g.curl.x, g.ang.x * DEG); wrote = true;
    }
    if (wrote) { this.aPos.needsUpdate = true; this.aNor.needsUpdate = true; }
  }
  /** One finger: first its lines of points, which follow an arc of circle, then its points. */
  finger({ f, from, to, ys, folds, frame }, len, bend, ang) {
    const { pos, nor, now, was, rows, side } = this, thumb = f.arc < 1;
    const curl = bend * f.gain * sm(0.1, 0.6, len), L = f.L * len, arc = Math.max(0.05, L * f.arc), K = curl / arc, fold = sm(1.8, 3.2, curl), fat = clamp(1.12 - 0.12 * len, 0.8, 1), fist = thumb ? 0 : fold;
    const a = thumb ? ang + (95 * DEG - ang) * sm(1.2, 2.6, curl) : ang + f.lean * DEG * (1 - fold), lift = thumb ? 0.3 * fold : 0, dx = -Math.sin(a), dy = Math.cos(a), hidden = -1.9 * (1 - sm(0, 0.6, len)), thin = fat * (0.86 + 0.14 * sm(0.55, 0.85, len));      // hardly out: its tip is still inside the palm, and it is thinner than the palm, so as not to show through it
    for (let i = 0, j = 0; i < ys.length; i++, j += 6) {
      const y = ys[i] + folds[i] * fist, s = Math.max(-IN, (y < 0 ? y : y < f.L ? y * len : L + (y - f.L) * fat) + hidden), t = clamp(s, 0, arc), th = K * t, c = Math.cos(th), n = Math.sin(th), flat = Math.abs(K) < 1e-3;
      frame[j] = (flat ? t : n / K) + (s - t) * c; frame[j + 1] = (flat ? 0 : (1 - c) / K) + (s - t) * n; frame[j + 2] = c; frame[j + 3] = n; frame[j + 4] = s < 0 || s > arc ? 0 : K; frame[j + 5] = K > 0.01 && frame[j + 4] ? 0.97 / K : 9;      // where it is along the finger and in front of it, which way it goes, how much it bends there, and how deep a point may be before it crosses the middle of the bend
    }
    for (let v = from, j = from * 3, q = from * 8; v < to; v++, j += 3, q += 8) {
      const r = rows[v] * 6, c = frame[r + 2], n = frame[r + 3], b = Math.min(now[q + 2] * thin, frame[r + 5]), e = now[q + 1] * (1 - b * frame[r + 4]) * fat, x = (now[q] + was[q] * fist) * fat, u = frame[r] + e * c - b * n;
      pos[j] = (f.x + dx * u + dy * x) * side; pos[j + 1] = f.y + dy * u - dx * x; pos[j + 2] = frame[r + 1] + e * n + b * c + lift;
      const na = now[q + 3] + was[q + 3] * fist, ne = now[q + 4] + was[q + 4] * fist, nb = now[q + 5], w = ne * c - nb * n; nor[j] = (dx * w + dy * na) * side; nor[j + 1] = dy * w - dx * na; nor[j + 2] = ne * n + nb * c;
    }
  }
}

/* ---------- one hand: the mitten, the glove, where it is and how it is turned ----------
   An animation says where a hand goes with [out, up, front]: how far from his axis on its own side, how high, how far in front of him; and
   how it is turned with two directions: where the fingers point and where the palm looks. The same words then work for both hands. */
const WAYS = { haut: [0, 1, 0], bas: [0, -1, 0], dehors: [1, 0, 0], dedans: [-1, 0, 0], avant: [0, 0, 1], arriere: [0, 0, -1] };
const way = (w) => (Array.isArray(w) ? w : WAYS[w] || WAYS.haut);
const MX = new T.Matrix4(), VX = new T.Vector3(), VY = new T.Vector3(), VZ = new T.Vector3(), QA = new T.Quaternion(), QB = new T.Quaternion(), SV = new T.Vector3(), NONE = new T.Quaternion();
class Hand {
  constructor(k, skins) {
    const hd = HANDS[k]; this.side = k ? 1 : -1; this.key = k ? 'd' : 'g';
    this.mitt = new Solid(hd.outline, { depth: HAND, bevel: 0.5, cell: 0.6, play: 0.3, lit: LIT, own: [0.45, 0.3], lift: 0.045, slant: SLANT, high: hd.home[1] }, skins.skin);
    this.glove = new Glove(this.side, hd.outline, skins.glove, hd.home[1]);
    this.group = new T.Group(); this.group.matrixAutoUpdate = false; this.group.add(this.mitt.group, this.glove.mesh);
    this.home = [hd.home[0], hd.home[1], (DEPTH - HAND) / 2];
    this.x = new Spring(120, 0.4); this.y = new Spring(120, 0.4); this.z = new Spring(120, 0.5); this.turn = new Spring(160, 0.35); this.way = new Turner(190, 0.5);
    this.round = new Spring(420, 0.62); this.size = new Spring(260, 0.4, 1);
    this.fingers = FINGERS.map((f, i) => { const k2 = 300 + i * 45; return { len: new Spring(k2, 0.42, 0), curl: new Spring(k2, 0.5, 0.3), ang: new Spring(k2, 0.5, NATURAL[i]) }; });      // the fingers do not arrive together
    this.springs = [this.x, this.y, this.z, this.turn, this.way, this.round, this.size, ...this.fingers.flatMap((f) => [f.len, f.curl, f.ang])];
    this.stretch = 0; this.dir = new T.Vector3(0, 1, 0); this.fix = 0; this.homeAt = 0;
    this.still = new T.Vector3(...this.home).applyEuler(new T.Euler(P3.PITCH, P3.YAW, 0, 'XYZ'));      // where it is in the room when he is at rest
  }
  /** The fingers point one way, the palm looks another way. */
  look(up, palm) {
    const u = way(up), p = way(palm), s = this.side;
    VY.set(u[0] * s, u[1], u[2]).normalize(); VZ.set(p[0] * s, p[1], p[2]); VZ.addScaledVector(VY, -VZ.dot(VY)); if (VZ.lengthSq() < 1e-6) VZ.set(0, 0, 1).addScaledVector(VY, -VY.z); VZ.normalize();
    QA.setFromRotationMatrix(MX.makeBasis(VX.crossVectors(VY, VZ), VY, VZ)); this.way.t = [QA.x, QA.y, QA.z, QA.w];
  }
  /** It is where it should be, at once. */
  here() { for (const s of [this.x, this.y, this.z]) { s.x = s.t; s.v = 0; } this.way.q = [...this.way.t]; this.way.v = [0, 0, 0, 0]; }
  /** Puts the hand in place: with him, turned its own way, stretched along its path when it goes fast. */
  place(bodyQ, sx, sy, calm, still = false) {
    const v = SV.set(this.x.v, this.y.v, this.z.v), speed = v.length(), want = calm ? 0 : clamp((speed - 45) * 0.0045, 0, 0.75); this.stretch += (want - this.stretch) * 0.5;
    if (speed > 20) this.dir.copy(v).multiplyScalar(1 / speed);
    const g = this.group.matrix, s = this.size.x, w = this.way.q;
    QB.set(w[0], w[1], w[2], w[3]); QA.copy(bodyQ); if (this.fix > 0.001) QA.slerp(NONE, Math.min(1, this.fix)); QA.multiply(QB); QB.setFromAxisAngle(VZ.set(0, 0, 1), this.turn.x); QA.multiply(QB);
    g.compose(VX.set(0, 0, 0), QA, VY.set(s * sx, s * sy, s * sx));
    if (this.stretch > 0.004) {                                       // longer along its path, thinner across
      const a = 1 + this.stretch, b = 1 / Math.sqrt(a), d = this.dir, k = a - b;
      MX.set(b + k * d.x * d.x, k * d.x * d.y, k * d.x * d.z, 0, k * d.x * d.y, b + k * d.y * d.y, k * d.y * d.z, 0, k * d.x * d.z, k * d.y * d.z, b + k * d.z * d.z, 0, 0, 0, 0, 1); g.premultiply(MX);
    }
    g.elements[12] = this.x.x; g.elements[13] = this.y.x; g.elements[14] = this.z.x; this.group.matrixWorldNeedsUpdate = true;
    const r = this.round.x, glove = r > 0.05; this.mitt.group.visible = !glove; this.glove.mesh.visible = glove;
    if (still) return; if (glove) this.glove.shape(clamp(r, 0, 1.12), this.fingers); else { this.mitt.hold(); this.mitt.refresh(); }      // still: only where it is has changed (or he is inside the old screen, which draws it in its own way)
  }
}
Object.assign(P3, { Hand, NATURAL, way });
})(window.P3, window.THREE);
