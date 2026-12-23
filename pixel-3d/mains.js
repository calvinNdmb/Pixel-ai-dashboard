/* mains.js: his hands. At rest, each one is the small pixel mitten of the picture. When an animation needs fingers, the mitten
   swells into a round cartoon glove (three fingers and a thumb, in the same green), and it goes back to its pixels afterwards. */
((P3, T) => {
'use strict';
const { clamp, sm, Spring, Solid, HANDS, DEPTH, HAND, LIT, SLANT } = P3;

/* ---------- the glove at rest: one smooth skin around a palm, a cuff and four fingers ----------
   Drawn for the hand on the right of the screen, open, palm towards us, fingers up: the thumb is on the left. The other hand is its mirror. */
const DEG = Math.PI / 180;
const FINGERS = [                                                     // where a finger starts, its angle from straight up (towards the thumb), its length, its thickness, and the side it folds to
  { b: [-1.35, -0.55, 0.2], a: 64, L: 2.35, r: 0.74, n: [0.5, 0.35, 0.79] },
  { b: [-1.28, 1.0, 0], a: 21, L: 2.75, r: 0.7, n: [0, 0, 1] },
  { b: [0.03, 1.25, 0], a: 0, L: 3.05, r: 0.73, n: [0, 0, 1] },
  { b: [1.32, 0.95, 0], a: -21, L: 2.65, r: 0.69, n: [0, 0, 1] },
].map((f) => {
  const d = new T.Vector3(-Math.sin(f.a * DEG), Math.cos(f.a * DEG), 0), n = new T.Vector3(...f.n); n.addScaledVector(d, -n.dot(d)).normalize();
  return { ...f, b: new T.Vector3(...f.b), d, n, l: new T.Vector3().crossVectors(d, n) };      // d: along the finger, n: towards the palm, l: sideways
});
const NATURAL = [58, 9, 0, -9];                                       // the angles of an open hand that is not stretched
const len2 = (x, y) => Math.hypot(x, y);
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };      // the smaller of two distances, rounded where they meet
const along = (f, x, y, z) => clamp((x - f.b.x) * f.d.x + (y - f.b.y) * f.d.y + (z - f.b.z) * f.d.z, 0, f.L);
function finger(f, x, y, z) {                                         // how far a point is from a finger: a sausage, a little fatter at the tip
  const s = along(f, x, y, z);
  return Math.hypot(x - f.b.x - f.d.x * s, y - f.b.y - f.d.y * s, z - f.b.z - f.d.z * s) - f.r * (1 + 0.16 * sm(0.2, 1, s / f.L));
}
function gloveAt(x, y, z) {
  const w = 1 + 0.07 * y, qx = Math.abs(x) / w - 0.86, qy = Math.abs(y + 0.12) - 0.72, qz = Math.abs(z) - 0.1;
  const palm = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - 1.06;
  let d = palm; for (const f of FINGERS) d = Math.min(d, smin(palm, finger(f, x, y, z), 0.55));
  const zz = z / 0.84, ring = len2(len2(x, zz) - 1.02, y + 2.16) - 0.5, wrist = Math.hypot(x, (y + 2.1) * 1.5, zz) - 1.12;      // the rolled cuff, and what closes it
  return Math.min(smin(d, wrist, 0.3), ring);
}
/** The surface where a distance is 0, as a mesh ("surface nets": one point per small box the surface goes through). */
function skinOf(dist, lo, hi, cell) {
  const n = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / cell) + 1), at = (i, j, k) => i + n[0] * (j + n[1] * k), D = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) D[at(i, j, k)] = dist(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const id = new Int32Array(D.length).fill(-1), pos = [], idx = [];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let x = 0, y = 0, z = 0, m = 0;
    for (let e = 0; e < 12; e++) {                                    // the 12 edges of the box: where the surface crosses them
      const ax = e >> 2, u = e & 1, v = (e >> 1) & 1, c = [0, 0, 0]; c[(ax + 1) % 3] = u; c[(ax + 2) % 3] = v;
      const a = D[at(i + c[0], j + c[1], k + c[2])], o = c.slice(); o[ax] = 1; const b = D[at(i + o[0], j + o[1], k + o[2])];
      if ((a < 0) === (b < 0)) continue; const t = a / (a - b); m++;
      x += c[0] + (ax === 0 ? t : 0); y += c[1] + (ax === 1 ? t : 0); z += c[2] + (ax === 2 ? t : 0);
    }
    if (m) { id[at(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / m) * cell, lo[1] + (j + y / m) * cell, lo[2] + (k + z / m) * cell); }
  }
  const step = [1, n[0], n[0] * n[1]];
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) for (let ax = 0; ax < 3; ax++) {
    const a = at(i, j, k), inA = D[a] < 0; if (inA === (D[a + step[ax]] < 0)) continue;
    const u = step[(ax + 1) % 3], v = step[(ax + 2) % 3], q = [id[a], id[a - u], id[a - u - v], id[a - v]]; if (!inA) q.reverse();
    idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  }
  return { pos, idx };
}
/** Where the pixel mitten is, seen from its middle in a given direction. */
function mittenAt(outline) {
  const n = outline.length, R = 0.5, half = HAND / 2;
  const dist = (x, y, z) => {
    let d = 1e9, inside = false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [ax, ay] = outline[j], [bx, by] = outline[i], ex = bx - ax, ey = by - ay, t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey), 0, 1);
      d = Math.min(d, Math.hypot(x - ax - ex * t, y - ay - ey * t)); if ((ay > y) !== (by > y) && x < ex * (y - ay) / ey + ax) inside = !inside;
    }
    const a = (inside ? -d : d) + R, b = Math.abs(z) - half + R;
    return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - R;
  };
  return (x, y, z) => { const l = Math.hypot(x, y, z) || 1; let t = 0.3; for (let i = 0; i < 60; i++) { const d = dist(x / l * t, y / l * t, z / l * t); if (d > -0.004) break; t += Math.max(0.006, -d); } return [x / l * t, y / l * t, z / l * t]; };
}
let MODEL = null;
/** The glove, once for all: its points, which finger each one belongs to, and how dark the creases are. */
function model() {
  if (MODEL) return MODEL;
  const { pos, idx } = skinOf(gloveAt, [-5, -3.1, -1.9], [3.4, 5.6, 2], 0.27), N = pos.length / 3, e = 0.02;
  const fin = new Int8Array(N), S = new Float32Array(N), A = new Float32Array(N), B = new Float32Array(N), W = new Float32Array(N), dark = new Float32Array(N);
  for (let v = 0; v < N; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2]; let best = 0.4; fin[v] = -1;
    FINGERS.forEach((f, k) => { const d = Math.abs(finger(f, x, y, z)); if (d < best) { best = d; fin[v] = k; } });
    if (fin[v] >= 0) {
      const f = FINGERS[fin[v]], dx = x - f.b.x, dy = y - f.b.y, dz = z - f.b.z;
      S[v] = dx * f.d.x + dy * f.d.y + dz * f.d.z; A[v] = dx * f.l.x + dy * f.l.y + dz * f.l.z; B[v] = dx * f.n.x + dy * f.n.y + dz * f.n.z; W[v] = sm(-0.35, 0.95, S[v]);
      if (W[v] === 0) fin[v] = -1;
    }
    const nx = gloveAt(x + e, y, z) - gloveAt(x - e, y, z), ny = gloveAt(x, y + e, z) - gloveAt(x, y - e, z), nz = gloveAt(x, y, z + e) - gloveAt(x, y, z - e), l = Math.hypot(nx, ny, nz) || 1;
    dark[v] = 0.42 + 0.58 * clamp(gloveAt(x + nx / l * 0.6, y + ny / l * 0.6, z + nz / l * 0.6) / 0.6, 0, 1);      // a point with skin close in front of it gets less light
  }
  return (MODEL = { N, pos: new Float32Array(pos), idx: new Uint16Array(idx), fin, S, A, B, W, dark });
}

/** A turn that behaves like a spring: it overshoots, then settles. */
class Turner {
  constructor(k, z) { this.k0 = this.k = k; this.z0 = this.z = z; this.feel = true; this.q = [0, 0, 0, 1]; this.v = [0, 0, 0, 0]; this.t = [0, 0, 0, 1]; }
  step(h) {
    const { q, v, t } = this; let dot = 0; for (let i = 0; i < 4; i++) dot += q[i] * t[i];
    const s = dot < 0 ? -1 : 1, d = 2 * this.z * Math.sqrt(this.k); let l = 0;
    for (let i = 0; i < 4; i++) { v[i] += (-this.k * (q[i] - s * t[i]) - d * v[i]) * h; q[i] += v[i] * h; l += q[i] * q[i]; }
    l = Math.sqrt(l) || 1; for (let i = 0; i < 4; i++) { q[i] /= l; if (Math.abs(q[i] - s * t[i]) < 1e-200 && Math.abs(v[i]) < 1e-200) { q[i] = s * t[i]; v[i] = 0; } }
  }
}
class Glove {
  constructor(side, outline, mat, high) {
    const m = model(), g = new T.BufferGeometry(); this.side = side; this.m = m;
    this.rest = new Float32Array(m.pos); this.pos = new Float32Array(m.N * 3); this.nor = new Float32Array(m.N * 3);
    const idx = new Uint16Array(m.idx), hit = mittenAt(side > 0 ? outline : outline.map(([x, y]) => [-x, y])); this.box = new Float32Array(m.N * 3);
    for (let v = 0, j = 0; v < m.N; v++, j += 3) { this.box.set(hit(m.pos[j], m.pos[j + 1], m.pos[j + 2]), j); }
    if (side < 0) for (let k = 0; k < idx.length; k += 3) { const a = idx[k]; idx[k] = idx[k + 1]; idx[k + 1] = a; }      // a mirror turns the triangles inside out
    this.idx = idx; this.aPos = new T.BufferAttribute(this.pos, 3); this.aPos.setUsage(T.DynamicDrawUsage); this.aNor = new T.BufferAttribute(this.nor, 3); this.aNor.setUsage(T.DynamicDrawUsage);
    g.setAttribute('position', this.aPos); g.setAttribute('normal', this.aNor); g.setAttribute('shade', new T.BufferAttribute(m.dark, 1)); g.setAttribute('high', new T.BufferAttribute(new Float32Array(m.N).fill(high), 1)); g.setIndex(new T.BufferAttribute(idx, 1));
    this.mesh = new T.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  /** Writes the glove: round (0 = the pixel mitten, 1 = the glove), and for each finger its length, its curl (radians) and its angle (degrees). */
  shape(round, fingers) {
    const was = this.was || (this.was = new Float64Array(13).fill(9)); let moved = Math.abs(was[12] - round); for (let k = 0; k < 4; k++) { const f = fingers[k]; moved = Math.max(moved, Math.abs(was[k * 3] - f.len.x), Math.abs(was[k * 3 + 1] - f.curl.x), Math.abs(was[k * 3 + 2] - f.ang.x) * DEG); }
    if (moved < 0.004) return; was[12] = round; for (let k = 0; k < 4; k++) { const f = fingers[k]; was[k * 3] = f.len.x; was[k * 3 + 1] = f.curl.x; was[k * 3 + 2] = f.ang.x; }      // his fingers have not moved: nothing to write
    const { N, pos: P, fin, S, A, B, W } = this.m, { pos, nor, box, idx, side } = this, out = sm(0.25, 1, round);
    const F = FINGERS.map((f, k) => {
      const w = fingers[k], len = Math.max(0, w.len.x) * out, L = Math.max(0.02, f.L * len), a = (w.ang.x - f.a) * DEG;
      return { f, len, L, fat: sm(0, 0.4, len) * clamp(1.12 - 0.12 * len, 0.8, 1.1), curl: w.curl.x, a };
    });
    for (let v = 0, j = 0; v < N; v++, j += 3) {
      let x = P[j], y = P[j + 1], z = P[j + 2]; const k = fin[v];
      if (k >= 0) {
        const { f, len, L, fat, curl, a } = F[k], w = W[v], s = S[v], over = Math.max(0, s - f.L), st = s < 0 ? s : Math.min(s, f.L) * len, th = curl * clamp(st / L, 0, 1);
        const flat = Math.abs(curl) < 1e-3, along = flat ? st : (st < 0 ? st : Math.sin(th) * L / curl), rise = flat || st < 0 ? 0 : (1 - Math.cos(th)) * L / curl;
        const c = Math.cos(th), sn = Math.sin(th), e = over * fat, r1 = along + e * c - B[v] * fat * sn, r2 = rise + e * sn + B[v] * fat * c, r0 = A[v] * fat;
        const ca = Math.cos(a * w), sa = Math.sin(a * w), d1 = r1 * ca + r0 * sa, l1 = r0 * ca - r1 * sa;                   // the finger turned on its root; the turn fades out in the palm
        x += (f.b.x + f.d.x * d1 + f.l.x * l1 + f.n.x * r2 - x) * w; y += (f.b.y + f.d.y * d1 + f.l.y * l1 + f.n.y * r2 - y) * w; z += (f.b.z + f.d.z * d1 + f.l.z * l1 + f.n.z * r2 - z) * w;
      }
      pos[j] = (box[j] + (x - box[j]) * round) * side; pos[j + 1] = box[j + 1] + (y - box[j + 1]) * round; pos[j + 2] = box[j + 2] + (z - box[j + 2]) * round;
    }
    nor.fill(0);
    for (let k = 0, m = idx.length; k < m; k += 3) {
      const a = idx[k] * 3, b = idx[k + 1] * 3, c = idx[k + 2] * 3, e1x = pos[b] - pos[a], e1y = pos[b + 1] - pos[a + 1], e1z = pos[b + 2] - pos[a + 2], e2x = pos[c] - pos[a], e2y = pos[c + 1] - pos[a + 1], e2z = pos[c + 2] - pos[a + 2];
      const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
      nor[a] += nx; nor[a + 1] += ny; nor[a + 2] += nz; nor[b] += nx; nor[b + 1] += ny; nor[b + 2] += nz; nor[c] += nx; nor[c + 1] += ny; nor[c + 2] += nz;
    }
    for (let j = 0, m = N * 3; j < m; j += 3) { const x = nor[j], y = nor[j + 1], z = nor[j + 2], l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); nor[j] = x * l; nor[j + 1] = y * l; nor[j + 2] = z * l; }
    this.aPos.needsUpdate = true; this.aNor.needsUpdate = true;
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
    this.stretch = 0; this.dir = new T.Vector3(0, 1, 0); this.fix = 0; this.homeAt = 0; this.goal = [0, 0]; this.away = this.wasFixed = false;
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
Object.assign(P3, { Hand, NATURAL, way, WAYS });
})(window.P3, window.THREE);
