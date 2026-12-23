/* cubes.js: his cubes. They come out of his hem and fall, each with a sign of code engraved on it; and every effect is made
   of them too: tears, steam, stars, hearts, words in the air. There is nothing else: no smoke, no speech bubble. */
((P3, T) => {
'use strict';
const { clamp, rnd, sm, mix, TAU, DEPTH, EMIT, FACE, J, softCube } = P3;

/* ---------- what is written on them ---------- */
const FONT = {                                                        // five rows of 3, 4 or 5 pixels; '>', '_', '0', '1', '{', '}' are the ones of the picture
  '0': '01101001100110010110', '1': '010110010010111', '2': '11100001011010001111', '3': '11100001011000011110', '4': '10011001111100010001', '5': '11111000111000011110', '6': '01101000111010010110', '7': '11110001001001000100', '8': '01101001011010010110', '9': '01101001011100010110',
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '1000111011101011000110001',
  N: '10011101101110011001', O: '010101101101010', P: '110101110100100', Q: '010101101111011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '1000110001101011101110001', X: '101101010101101', Y: '101101010010010', Z: '1111100010001000100011111',
  '>': '11000110001101101100', '<': '00110110110001100011', '_': '00000000000000001111', ':': '000010000010000', '!': '010010010000010', '?': '111001010000010', '{': '001010110010001', '}': '100010011010100', '(': '001010010010001', ')': '100010010010100', '[': '110100100100110', ']': '011001001001011',
  ';': '000010000010100', '.': '000000000000010', '+': '000010111010000', '-': '000000111000000', '/': '001001010100100', '=': '000111000111000', '*': '101010111010101', '#': '0101011111010101111101010', '%': '10010001011010001001',
  '♥': ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'], '★': ['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '..#####..', '.###.###.', '.#.....#.'],
  '♪': ['..####', '..####', '..#..#', '..#..#', '###.##', '###.##'], '✓': ['......#', '.....##', '#...##.', '##.##..', '.###...', '..#....'], '✗': ['##...##', '.##.##.', '..###..', '..###..', '.##.##.', '##...##'],
};
const SIGNS = Object.keys(FONT), CODE = '0101{}<>;/=_()#01+'.split(''), CELL = 64, GRID = 8;
const signOf = (ch) => { const k = SIGNS.indexOf(ch); return k >= 0 ? k : SIGNS.indexOf(String(ch).toUpperCase()); };
function atlas() {
  const cv = document.createElement('canvas'); cv.width = cv.height = CELL * GRID; const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#fff';
  SIGNS.forEach((ch, k) => {
    const rows = Array.isArray(FONT[ch]), bits = rows ? FONT[ch].join('').replace(/#/g, '1') : FONT[ch], w = rows ? FONT[ch][0].length : bits.length / 5, tall = bits.length / w, u = rows ? 48 / Math.max(w, tall) : 8, x0 = (k % GRID) * CELL + (CELL - w * u) / 2, y0 = Math.floor(k / GRID) * CELL + (CELL - tall * u) / 2;
    for (let b = 0; b < bits.length; b++) if (bits[b] === '1') c.fillRect(x0 + (b % w) * u, y0 + Math.floor(b / w) * u, u + 0.4, u + 0.4);
  });
  const tex = new T.CanvasTexture(cv); tex.anisotropy = 4; return tex;
}
const COLOURS = {                                                     // the colour of a cube, and how its edges shine
  lime: [0x86d400, [0.38, 0.85, 0]], eau: [0x3fb4ff, [0.12, 0.6, 1]], vapeur: [0xd6f5e2, [0.5, 0.75, 0.62]], rose: [0xff6f9f, [1, 0.32, 0.5]],
  or: [0xffb81f, [1, 0.66, 0.1]], feu: [0xff4a35, [1, 0.24, 0.12]], menthe: [0x59e39a, [0.2, 0.9, 0.5]], nuit: [0x5a6cff, [0.3, 0.36, 1]], fer: [0x5d6872, [0.3, 0.36, 0.4]], peau: [0x0a5a24, [0.1, 0.75, 0.25]],      // peau: a piece of him, in the colour of his skin (dress)
};
const NAMES = Object.keys(COLOURS), colourOf = (name) => Math.max(0, NAMES.indexOf(name));
function cubeSkin() {
  const tint = NAMES.map((n) => { const c = new T.Color(COLOURS[n][0]); return new T.Vector3(c.r, c.g, c.b); }), shine = NAMES.map((n) => new T.Vector3(...COLOURS[n][1])), N = NAMES.length;
  return P3.matter('cube', {
    uniforms: { uTint: { value: tint }, uShine: { value: shine }, uSigns: { value: atlas() } },
    vertex: `attribute vec2 rim, info;\nuniform vec3 uTint[${N}], uShine[${N}];\nvarying float vInk;\nvarying vec2 vSign;\nvarying vec3 vTint, vShine;`,
    place: 'int k = int(info.y + 0.5); float s = info.x; vTint = uTint[k]; vShine = uShine[k] * rim.y; vInk = s < -0.5 ? 0.0 : 1.0; vSign = (vec2(mod(s, 8.0), 7.0 - floor(s / 8.0)) + uv) / 8.0;',
    fragment: 'uniform sampler2D uSigns;\nvarying float vInk;\nvarying vec2 vSign;\nvarying vec3 vTint, vShine;',
    paint: 'float ink = vInk * smoothstep(0.25, 0.75, texture2D(uSigns, vSign).r); colour = vTint * mix(1.0, 0.07, ink); glow = vShine * mix(1.0, 0.05, ink);',
  });
}

/* ---------- the columns that fall from his hem, and the loose cubes ---------- */
const PER = 4, GAP = 0.95, LIFE = PER * GAP, HOLD = 1.75 * GAP;       // cubes in a column, seconds between two of them, and how long one stays attached
const LOOSE = 150, HIDE = new T.Matrix4().makeScale(0, 0, 0), GROUND = -22.6;
const M = new T.Matrix4(), V = new T.Vector3(), Q = new T.Quaternion(), Q2 = new T.Quaternion(), SC = new T.Vector3(), EU = new T.Euler();
class Cubes {
  /** P: the character (its body, its place in the room, its settings). */
  constructor(P, scene) {
    this.P = P;
    this.emitters = EMIT.map(([x, y, size, drift]) => {               // each column hangs under one edge of the hem: the one above it
      const edge = P.body.E.filter((e) => e.horiz && e.ny < 0 && Math.abs(e.mx - x) < e.len / 2).sort((a, b) => Math.abs(a.c0 - y) - Math.abs(b.c0 - y))[0];
      return { x, y: edge ? edge.c0 : y, size, drift, edge };
    });
    this.trail = []; this.emitters.forEach((em, n) => { for (let k = 0; k < PER; k++) this.trail.push({ em, age: k * GAP + n * 0.23, free: false, p: new T.Vector3(), q: new T.Quaternion(), vx: 0, vy: 0, spin: rnd(-1, 1) }); });
    this.loose = Array.from({ length: LOOSE }, (_, k) => ({ i: this.trail.length + k, on: false, p: new T.Vector3(), v: new T.Vector3(), rot: new T.Euler(), w: new T.Vector3() }));
    this.streams = []; this.what = []; this.signs = CODE; this.dye = 'lime'; const count = this.count = this.trail.length + LOOSE, geo = softCube();
    this.info = new T.InstancedBufferAttribute(new Float32Array(count * 2), 2); this.info.setUsage(T.DynamicDrawUsage); geo.setAttribute('info', this.info);
    this.mesh = new T.InstancedMesh(geo, cubeSkin(), count); this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); this.mesh.frustumCulled = false; scene.add(this.mesh);
    for (let i = 0; i < this.trail.length; i++) this.write(i, CODE[(i * 5) % CODE.length], 'lime');
  }
  write(i, sign, colour) { this.what[i] = [sign, colour]; this.info.setXY(i, sign === '' || sign === undefined || sign === null ? -1 : signOf(sign), colourOf(colour)); this.info.needsUpdate = true; }
  /** The cubes that are pieces of him take the colour he has now. */
  dress() { const u = this.mesh.material.uniforms, k = colourOf('peau'), own = this.P.skins.skin.uniforms; u.uTint.value[k].copy(own.skin.value).multiplyScalar(0.13); u.uShine.value[k].copy(own.rimTint.value).multiplyScalar(0.4); }
  code() { return this.signs[Math.floor(rnd(0, this.signs.length))]; }
  /** One loose cube. o: size, life, sign, colour (both may be a function of its age), g (gravity), drag, grow, late (seconds before it appears), path (age, share of its life) => [x, y, z, size, turn] in the room,
      after ('tombe': it falls when its path is over; or a function that receives the cube, to throw it somewhere). */
  spawn(p, v, o = {}) {
    const b = this.loose.find((c) => !c.on); if (!b) return null;
    b.on = true; b.age = -(o.late || 0); b.max = o.life || rnd(0.8, 1.3); b.size = o.size || 1; b.g = o.g === undefined ? 70 : o.g; b.drag = o.drag || 0; b.path = o.path || null; b.after = o.after; b.grow = o.grow || 0; b.floor = o.floor !== false; b.keep = o.keep || 0.5; b.id = o.id; b.last = 0; b.sign = typeof o.sign === 'function' ? o.sign : null; b.colour = typeof o.colour === 'function' ? o.colour : null; b.shown = '';
    if (p) b.p.copy(p); if (v) b.v.copy(v); else b.v.set(0, 0, 0); if (o.still) b.w.set(0, 0, 0); else b.w.set(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)); b.rot.set(0, 0, 0); if (o.facing) b.rot.set(P3.PITCH, P3.YAW * 0.7, 0);
    this.write(b.i, b.sign ? b.sign(0) : o.sign === undefined ? this.code() : o.sign, b.colour ? b.colour(0) : o.colour || 'lime');
    return b;
  }
  /** A burst, from under him or from a point of his front. */
  pop(n, power = 1, at = null, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU), p = at ? this.P.onBody(at[0], at[1], DEPTH / 2 + 0.4) : this.P.onBody(Math.cos(a) * rnd(2, 9), rnd(-13, -6), rnd(-1, 1.2)), q = V.copy(p).clone();
      this.spawn(q, new T.Vector3(Math.cos(a) * rnd(8, 20) * power, (at ? Math.sin(a) * 14 + 12 : rnd(14, 30)) * power, rnd(2, 10)), { size: rnd(0.6, 1.4), ...o });
    }
  }
  /** One edge of his border pulls in sharply and lets go of a cube. */
  spit(e, power = 1) {
    e.v -= 5.5 * power; this.P.body.stale = true; const p = this.P.onBody(e.mx + e.nx * 0.6, e.my + e.ny * 0.6, 0).clone();
    const d = new T.Vector3(e.nx, e.ny, 0).transformDirection(this.P.group.matrixWorld).multiplyScalar(rnd(7, 13) * power); d.y += 7;
    this.spawn(p, d, { size: rnd(0.7, 1.15) });
  }
  /** Cubes thrown from a point of his body, one after the other: tears, sweat, steam, dust. from: a point of him, or a function; speed: [out, up, front] with a spread. */
  stream(o) { this.streams.push({ rate: 14, seconds: 1, size: [0.5, 0.9], spread: 3, ...o, left: o.seconds || 1, due: 0 }); }
  /** A cube leaves its path and falls, as big as it was. */
  free(b) { b.path = b.sign = b.colour = null; b.age = 0; b.max = rnd(0.8, 1.2); b.g = 70; b.size = b.last || b.size; b.w.set(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)); }
  /** Takes back every cube that was sent under a name (or all those that follow a path). */
  drop(id) { for (const b of this.loose) if (b.on && b.path && (id === undefined || b.id === id)) { if (b.age < 0) b.on = false; else this.free(b); } if (id === undefined) this.streams.length = 0; }
  /** All the cubes that hang under him fall at once. */
  release() {
    this.trail.forEach((c, i) => { if (c.age <= 0) return; this.mesh.getMatrixAt(i, M); M.decompose(V, Q, SC); const [sign, colour] = this.what[i], b = this.spawn(V, new T.Vector3(0, 0, 0), { size: SC.x, sign, colour, life: 1.5 }); if (b) { b.rot.setFromQuaternion(Q); b.w.multiplyScalar(0.3); } });
    this.trail.forEach((c, i) => { c.age = -(i % PER) * GAP; c.free = false; });
  }
  step(dt, flow, wheel, vx, vy) {
    const P = this.P, mesh = this.mesh, zc = DEPTH / 2 - 0.5, big = clamp(P.now('size'), 0.1, 1.4); let i = 0;      // big: they are as big as he is
    for (const em of this.emitters) { em.go = dt * flow; if (flow < 0) { let old = -9; for (const c of this.trail) if (c.em === em) old = Math.max(old, c.age); em.go = -Math.min(-em.go, Math.max(0, old)); } }      // backwards, they climb back into him, and wait inside in the same order
    for (const c of this.trail) {
      const em = c.em, half = em.size / 2, was = c.age; c.age += em.go;
      if (c.age <= 0) { c.free = false; mesh.setMatrixAt(i++, HIDE); continue; }
      if (was <= 0) this.write(i, this.code(), this.dye);
      if (c.age >= LIFE) { c.age -= LIFE; c.free = false; this.write(i, this.code(), this.dye); if (em.edge) { em.edge.v += 2.2 * P.border().jolt; P.body.stale = true; } }      // a new cube: the edge above it is pushed down
      const top = em.edge ? em.edge.c0 + em.edge.out * em.edge.o : em.y, speed = em.size / GAP;
      if (wheel > 0.01) {                                             // he runs: the cubes under him turn like the legs of a cartoon runner
        const k = i % 8, side = i < 8 ? -1 : 1, a = k / 8 * TAU - P.time * 19 + (side > 0 ? 0.4 : 0), r = 3.1; V.copy(P.onBody(J.axis + side * 4.8 + Math.cos(a) * r * 1.15, -17.4 + Math.sin(a) * r, 0));
        if (!c.free) { SC.copy(P.onBody(em.x, top + half - speed * c.age, zc - half)); } else SC.copy(V); V.lerpVectors(SC, V, Math.min(1, wheel)); EU.set(0, 0, a); Q.copy(P.group.quaternion).multiply(Q2.setFromEuler(EU));
        mesh.setMatrixAt(i++, M.compose(V, Q, SC.set(em.size * 1.15, em.size * 0.75, em.size * 0.8))); continue;
      }
      if (c.free && flow < 0) { c.p.lerp(P.onBody(em.x, top + half - speed * HOLD, zc - half), Math.min(1, dt * 14)); if (c.age < HOLD) c.free = false; }
      if (!c.free && c.age < HOLD) {                                  // still held: it slides out of him like out of a printer
        mesh.setMatrixAt(i++, M.compose(P.onBody(em.x, top + half - speed * c.age, zc - half), P.group.quaternion, SC.setScalar(em.size * big))); continue;
      }
      if (!c.free) { c.free = true; c.big = big; c.p.copy(P.onBody(em.x, top + half - speed * HOLD, zc - half)); c.q.copy(P.group.quaternion); c.vx = vx * 0.3 + em.drift; c.vy = Math.min(0, vy * 0.3) - speed; }
      const a = c.age - HOLD, left = 1 - a / (LIFE - HOLD), k = em.size * (c.big || 1) * (0.3 + 0.7 * Math.pow(left, 0.8)) * Math.min(1, left * 9);
      V.set(c.p.x + c.vx * a, c.p.y + c.vy * a - 0.55 * a * a, c.p.z); EU.set(c.spin * a * 0.2, c.spin * a * 0.3, c.spin * a * 0.26); Q.copy(c.q).multiply(Q2.setFromEuler(EU));
      mesh.setMatrixAt(i++, M.compose(V, Q, SC.setScalar(k)));
    }
    for (const s of this.streams) {
      s.left -= dt; s.due += dt * s.rate;
      while (s.due >= 1 && s.left > 0) {
        s.due--; const from = typeof s.from === 'function' ? s.from() : P.onBody(s.from[0], s.from[1], s.from[2]).clone(), k = s.spread;
        this.spawn(from, new T.Vector3(s.speed[0] + rnd(-k, k), s.speed[1] + rnd(-k, k), s.speed[2] + rnd(-k, k)), { size: rnd(s.size[0], s.size[1]), ...s.o });
      }
    }
    this.streams = this.streams.filter((s) => s.left > 0);
    for (const b of this.loose) {
      if (!b.on) { mesh.setMatrixAt(i++, HIDE); continue; }
      b.age += dt; if (b.age < 0) { mesh.setMatrixAt(i++, HIDE); continue; }
      if (b.sign || b.colour) { const a = b.sign ? b.sign(b.age) : this.what[b.i][0], c = b.colour ? b.colour(b.age) : this.what[b.i][1], k = a + '|' + c; if (k !== b.shown) { b.shown = k; this.write(b.i, a, c); } }
      if (b.age >= b.max) { if (b.path && b.after) { const r = b.path(b.max, 1); b.p.set(r[0], r[1], r[2]); if (r[3] !== undefined) b.last = r[3]; this.free(b); if (typeof b.after === 'function') b.after(b); } else { b.on = false; mesh.setMatrixAt(i++, HIDE); continue; } }
      const left = b.max - b.age; let size = b.size * (1 + b.grow * b.age) * Math.min(1, left / (b.max * b.keep));
      if (b.path) {                                                   // it follows a path: a word, a ring of stars, a medal
        const r = b.path(b.age, b.age / b.max); b.v.set((r[0] - b.p.x) / Math.max(dt, 1e-3), (r[1] - b.p.y) / Math.max(dt, 1e-3), (r[2] - b.p.z) / Math.max(dt, 1e-3)).clampLength(0, 60); b.p.set(r[0], r[1], r[2]); size = b.last = (r[3] === undefined ? b.size : r[3]); if (!b.after) size *= Math.min(1, left / 0.18);
        if (r[4]) { if (r[4].isQuaternion) { mesh.setMatrixAt(i++, M.compose(b.p, r[4], SC.setScalar(Math.max(1e-4, size)))); continue; } b.rot.set(r[4][0], r[4][1], r[4][2]); }
      } else {
        b.v.y -= b.g * dt; if (b.drag) b.v.multiplyScalar(Math.max(0, 1 - b.drag * dt)); b.p.addScaledVector(b.v, dt); b.rot.x += b.w.x * dt; b.rot.y += b.w.y * dt; b.rot.z += b.w.z * dt;
        if (b.floor && b.p.y < GROUND + size / 2 && b.v.y < 0) { b.p.y = GROUND + size / 2; b.v.y *= -0.45; b.v.x *= 0.7; b.v.z *= 0.7; b.w.multiplyScalar(0.6); }      // they bounce on the floor
      }
      mesh.setMatrixAt(i++, M.compose(b.p, Q.setFromEuler(b.rot), SC.setScalar(Math.max(1e-4, size))));
    }
    let last = LOOSE; while (last && !this.loose[last - 1].on) last--; mesh.count = this.trail.length + last;      // the graphics chip is given only the cubes that exist
    mesh.instanceMatrix.needsUpdate = true;
  }
}
Object.assign(P3, { Cubes, COLOURS, CODE, GROUND, FONT });
})(window.P3, window.THREE);
