/* ecran.js: the old screen. When nobody plays with him, he goes into it, and there he is a flat drawing in four greens: it costs next to nothing, so
   the computer rests. It is the same character: the same springs, the same animations, the same words. Only the way he is drawn changes: here every
   number of his body becomes a whole number of big pixels (a row that shifts, a row that is wider, a row less), so his steps always stay clean. */
((P3) => {
'use strict';
const { clamp, sm, rnd, BODY, J, Y0, Y1, INK, HANDS } = P3;
const U = 0.6, AX = J.axis;                                           // the size of a pixel of the screen, in his units; and where the middle of him is
const NONE = 4, GREENS = [[2, 10, 5], [10, 62, 26], [34, 150, 62], [120, 255, 140]];      // the four greens: the dark of the screen, his skin, his edges, what shines
const DYE = new Uint32Array([...GREENS.map(([r, g, b]) => (255 << 24 | b << 16 | g << 8 | r) >>> 0), 0]);
const within = (P, x, y) => { let k = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) k = !k; } return k; };

/* ---------- his drawing, cut into rows ----------
   Rows and columns are counted from the middle of him (row 0 is just above it). Each row is a few runs of pixels. The curl on his head and the three
   lobes of his hem are kept apart, because they move by themselves. */
const LOW = Math.floor(Y0 / U), HIGH = Math.ceil(Y1 / U), HEM = -21, CURL = { col: 8, row: 20, wide: 6, tall: 4 };
const ROWS = []; for (let r = LOW; r < HIGH; r++) {
  const runs = []; for (let a = -24; a < 24; a++) { if (!within(BODY, (a + 0.5) * U + AX, (r + 0.5) * U) || (r >= CURL.row && r < CURL.row + CURL.tall && a >= CURL.col)) continue; const l = runs[runs.length - 1]; if (l && l[1] === a) l[1]++; else runs.push([a, a + 1]); }
  ROWS.push({ r, y: (r + 0.5) * U, runs });
}
const TUFT = []; for (let r = 0; r < CURL.tall; r++) for (let a = 0; a < CURL.wide; a++) if (within(BODY, (CURL.col + a + 0.5) * U + AX, (CURL.row + r + 0.5) * U)) TUFT.push([a, r]);
const GLOSS = { 8: [-13, 1, 2], 9: [-13, 2, 2], 10: [-12, 2, 3], 11: [-12, 3, 3], 12: [-11, 3, 3], 13: [-10, 3, 2], 14: [-9, 3, 2], 15: [-7, 3, 2] };      // the shine on the top left of his head: row: [first column, how many, which green]
const SMALL = { 0: '111101111', 1: '110010111', '>': '110001110', '<': '011100011', '{': '011110011', '}': '110011110', '(': '011100011', ')': '110001110', '=': '111000111', '/': '001010100', ';': '010000110', '_': '000000111', '+': '010111010', '#': '101010101', '★': '010111101', '♥': '101111010', '?': '110010010', '!': '010010000', Z: '110010011' };      // the signs of his cubes, on three pixels by three
const RAIN = { 0: '111101101101111', 1: '010110010010111', '>': '100010001010100', '<': '001010100010001', '{': '011010110010011', '}': '110010011010110', '=': '000111000111000', ';': '000010000010100', '+': '000010111010000' }, DROPS = Object.values(RAIN);
const LETTERS = {}; for (const ch in P3.FONT) { const f = P3.FONT[ch]; if (typeof f === 'string') LETTERS[ch] = { w: f.length / 5, h: 5, bits: f }; else LETTERS[ch] = { w: f[0].length, h: f.length, bits: f.join('').replace(/#/g, '1').replace(/\./g, '0') }; }
const TINY = { '★': '0010011111011100111010001', '♥': '0101011111111110111000100', '♪': '0111101001010011101111011', '✓': '0000100011101100111000100', '✗': '1000101010001000101010001' };      // the wide signs, smaller, for the cubes that are not big
for (const ch in TINY) TINY[ch] = { w: 5, h: 5, bits: TINY[ch] };
const GLOVE = new Uint8Array(20 * 34);

class Ecran {
  constructor(canvas) { this.canvas = canvas; this.ctx = canvas.getContext('2d', { alpha: true }); this.fit = 1; this.W = this.H = 0; this.rainAt = 0; this.columns = []; this.map = new Float64Array(9); }
  /** The page has a new size (w by h, in its pixels): the old screen covers all of it. mx, my: where the middle of the 3D picture is on it, and scale: how many
      pixels of the page one of his units takes in 3D, so that he has the same place and the same size here. */
  size(w, h, mx, my, view, scale) {
    const dpr = window.devicePixelRatio || 1, px = this.px = Math.max(1, Math.round(U * scale * dpr)) / dpr, x = mx + (AX - view.cx) / U * px, y = my + view.cy / U * px, cv = this.canvas;      // x, y: where his middle is on the page
    this.fit = px / U / scale; this.low = view.cy - (h - my) / px * U; this.high = view.cy + my / px * U; this.left = view.cx - mx / px * U; this.right = view.cx + (w - mx) / px * U;      // the four edges of the page, in the room
    this.CX = Math.ceil(x / px); this.CY = Math.ceil(y / px); this.top = Math.round((y - this.CY * px) * dpr) / dpr; const left = Math.round((x - this.CX * px) * dpr) / dpr;
    const W = this.W = Math.ceil((w - left) / px), H = this.H = Math.ceil((h - this.top) / px); cv.width = W; cv.height = H; Object.assign(cv.style, { left: left + 'px', top: this.top + 'px', width: W * px + 'px', height: H * px + 'px' });
    this.idx = new Uint8Array(W * H); this.back = new Uint8Array(W * H); this.mask = new Uint8Array(W * H); this.sheet = null; this.image = this.ctx.createImageData(W, H); this.out = new Uint32Array(this.image.data.buffer);
    this.columns = Array.from({ length: Math.ceil(W / 5) }, () => ({ at: Math.floor(rnd(-14, H / 6)), long: Math.floor(rnd(4, 13)), slow: Math.random() < 0.5 ? 2 : 1, on: Math.random() < 0.55, seed: Math.floor(rnd(0, 1e6)) })); this.beat = 0; this.rainAt = 0;
  }

  /* ---------- small tools ---------- */
  dot(i, j, ink) { if (i >= 0 && j >= 0 && i < this.W && j < this.H) this.idx[i + j * this.W] = ink; }
  rect(i, j, w, h, ink) { for (let b = Math.max(0, j); b < Math.min(this.H, j + h); b++) for (let a = Math.max(0, i); a < Math.min(this.W, i + w); a++) this.idx[a + b * this.W] = ink; }
  /** Marks a run of pixels of the shape being drawn. i: from the middle of the screen; t: the row, upwards. */
  mark(i0, i1, t) { const j = this.CY - 1 - t; if (j < 0 || j >= this.H) return; const a = Math.max(0, i0 + this.CX), b = Math.min(this.W, i1 + this.CX); if (a >= b) return; this.mask.fill(1, a + j * this.W, b + j * this.W); if (a < this.x0) this.x0 = a; if (b > this.x1) this.x1 = b; if (j < this.y0) this.y0 = j; if (j >= this.y1) this.y1 = j + 1; }
  start() { this.x0 = this.y0 = 1e9; this.x1 = this.y1 = -1; }
  /** Draws the shape that has been marked. thick: how much of its side is seen, to the right (or to the left if negative); lit: from this row of the screen down, it is one green brighter (a colour rises in him). */
  paint(thick, lit = 1e9) {
    const { W, H, idx, mask } = this; if (this.x1 < 0) return; const n = Math.abs(thick), s = thick < 0 ? -1 : 1, x0 = Math.max(0, this.x0 - n - 1), x1 = Math.min(W, this.x1 + n + 1), y0 = Math.max(0, this.y0 - 1), y1 = Math.min(H, this.y1 + 1), at = (i, j) => i >= 0 && j >= 0 && i < W && j < H && mask[i + j * W] === 1;
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
      const k = i + j * W;
      if (mask[k]) { idx[k] = (at(i - 1, j) && at(i + 1, j) && at(i, j - 1) && at(i, j + 1) ? 1 : 2) + (j > lit || (j === lit && i % 2) ? 1 : 0); continue; }
      for (let t = 1; t <= n; t++) if (at(i - t * s, j) || at(i - t * s, j - 1)) { idx[k] = t === n ? 2 : 1; break; }
    }
    for (let j = this.y0; j < this.y1; j++) mask.fill(0, this.x0 + j * W, this.x1 + j * W);
  }

  /* ---------- the code that falls behind him ---------- */
  rain(time) {
    if (time < this.rainAt) return; this.rainAt = time + 0.26; this.beat++; const { W, H, back } = this, rows = Math.ceil(H / 6) + 1; back.fill(0);
    this.columns.forEach((c, k) => {
      if (this.beat % c.slow === 0) c.at++; if (c.at - c.long > rows) { c.at = -Math.floor(rnd(0, 12)); c.long = Math.floor(rnd(4, 13)); c.on = Math.random() < 0.6; c.seed = Math.floor(rnd(0, 1e6)); } if (!c.on) return;
      for (let d = 0; d <= c.long; d++) { const r = c.at - d; if (r < 0 || r >= rows || (d > c.long * 0.6 && (r + c.seed) % 2)) continue; const b = DROPS[(c.seed + r * 7919 + (d === 0 ? this.beat : 0)) % DROPS.length], ink = d === 0 ? 2 : 1, x = k * 5 + 1, y = r * 6 - 1; for (let q = 0; q < 15; q++) if (b[q] === '1') { const i = x + q % 3, j = y + Math.floor(q / 3); if (i < W && j >= 0 && j < H) back[i + j * W] = ink; } }
    });
  }

  /* ---------- him ---------- */
  /** Everything about the way he is bent, worked out once per picture, in whole pixels. When he turns on himself he is as thin as a sheet of paper; when he
      only looks to one side, he keeps his width and his face slides that way. */
  bend(P) {
    const R = P.rig.R, g = P.group, yaw = g.rotation.y, c = Math.cos(yaw), q = Math.round, roll = g.rotation.z - q(g.rotation.z / Math.PI / 2) * Math.PI * 2, h = Y1 - J.hip, sheet = Math.abs(P.turns) > 0.01, far = Math.abs(c), wide = sheet ? Math.max(0.03, far) : far > 0.7 ? Math.max(0.8, far) : Math.max(0.06, far / 0.7 * 0.8), tilt = Math.abs(g.rotation.x), fall = sm(0.4, 0.9, tilt);
    this.gx = q(g.position.x / U); this.gy = q(g.position.y / U); this.sx = g.scale.x * wide; this.sy = g.scale.y * (1 - fall + fall * Math.max(0.12, Math.cos(tilt))); this.flip = c < 0; this.look = q(Math.sin(yaw) * 4.6 * Math.min(1, g.scale.x));
    this.side = Math.max(1, q((sheet ? 3 * wide : 3 + Math.abs(Math.sin(yaw))) * Math.min(1, g.scale.x))) * (Math.sin(yaw) > 0.1 ? -1 : 1);
    this.lean = q((R.lean + 0.35 * R.twist) * h / 2 / U); this.tip = q(R.tip * (Y1 - J.tip) * 0.65 / U); this.sway = q(R.sway * (J.skirt - Y0) * 0.6 / U); this.roll = Math.abs(roll) > 0.32 ? roll : 0; this.tilt = this.roll || Math.abs(roll) < 0.02 ? 0 : -Math.tan(roll);
    this.lying = fall * (g.rotation.x < 0 ? 1.1 : 0);                 // he lies on his back: what comes out of his face goes up
    this.prow = R.chest > 0.3 && !sheet ? Math.sin(yaw) * Math.min(1.6, R.chest) * 7 / U : 0; this.held = null; if (P.pose.tient && !this.roll) { const v = P.inHand(P.hands[P.pose.tient === 'd' ? 1 : 0], 0, 1.7, 0.7); this.held = [q((v.x - AX) / U), q(v.y / U)]; }      // prow: from the side, his swollen chest sticks out; held: the hand that holds his curl
    this.fat = P.rig.swollen(); this.rig = P.rig; this.R = R; this.time = P.time; this.nod = q((R.nod + R.bow) * 2.2); const fl = P.now('flood'); this.flood = fl > 0.004 && P.ask('teinte') !== 'nuit' ? Y0 - 1.5 + fl * (Y1 + 4.5 - Y0) : -99;
  }
  /** How far the row at a height y is shifted sideways. */
  shift(y) {
    const { R } = this; let s = 0; const h = (y - J.hip) / (Y1 - J.hip), t = (y - J.tip) / (Y1 - J.tip), k = (J.skirt - y) / (J.skirt - Y0);
    if (h > 0) s += this.lean * h * h; if (t > 0) s += this.tip * t * t; if (k > 0) s += this.sway * k * k; s += this.tilt * y / U * this.sy; if (this.prow) { const c = (y - J.chest) / 6; s += this.prow * Math.exp(-c * c); }
    if (R.jelly) s += R.jelly / U * Math.sin(0.4 * y - R.wave * 15); if (R.glitch) s += R.glitch / U * this.rig.cut[clamp(Math.floor((y - Y0) / 2.1), 0, 15)]; return Math.round(s);
  }
  /** The row where a height goes. */
  rise(y) { return this.gy + Math.round(this.rig.lift(y) * this.sy / U); }
  /** The column where a point of the row goes. u: how far from his middle, in his units; level: what the volumes do at that height. */
  col(u, y) { let w = u; if (this.fat) w += this.rig.pushed(AX + u, this.map, 0); const low = clamp((J.skirt - y) / (J.skirt - Y0), 0, 1.2); if (low > 0) w *= 1 + this.R.flare * low * low; return Math.round((this.flip ? -w : w) * this.sx / U); }
  body(P) {
    const { R, gx } = this; this.start(); const gloss = [];
    const hem = [R.lobeg, R.lobec, R.lobed].map((v, i) => Math.round((v - (R.step ? R.step * 2.4 * Math.max(0, Math.sin(0.21 * J.lobes[i] + R.stride)) : 0)) / U));
    for (const row of ROWS) {
      const { r, y, runs } = row, t0 = this.rise(r * U), t1 = this.rise((r + 1) * U), s = gx + this.shift(y); if (this.fat) this.rig.level(y, this.map, 0);
      for (const [a, b] of runs) {
        let i0 = this.col(a * U, y), i1 = this.col(b * U, y); if (i0 > i1) [i0, i1] = [i1, i0]; if (i0 === i1) i1++;
        if (r < HEM) {                                                // a lobe of his hem: it lifts or hangs by itself
          const m = (a + b) / 2, d = hem[m < -8 ? 0 : m < 7 ? 1 : 2], from = r === LOW || d <= 0 ? t0 - d : t0 - d; for (let t = from; t < t1 - d; t++) this.mark(s + i0, s + i1, t); if (d > 0 && r === HEM - 1) for (let t = t1 - d; t < t1; t++) this.mark(s + i0, s + i1, t);
        } else for (let t = t0; t < t1; t++) this.mark(s + i0, s + i1, t);
      }
      const l = GLOSS[r]; if (l && !this.flip && this.sx > 0.5) { const i0 = this.col(l[0] * U, y); for (let t = t0; t < t1; t++) gloss.push(s + i0, t, l[1], l[2]); }
    }
    this.curl();
    this.paint(this.side, this.flood > -90 ? this.CY - 1 - this.rise(this.flood) : 1e9); for (let k = 0; k < gloss.length; k += 4) for (let a = 0; a < gloss[k + 2]; a++) this.dot(this.CX + gloss[k] + a, this.CY - 1 - gloss[k + 1], gloss[k + 3]);
    if (this.fat && (R.chest > 0.3 || R.belly > 0.3)) this.arc(R.chest > R.belly ? J.chest : J.belly, Math.max(R.chest, R.belly));
    if (R.bosse > 0.25) this.bump(R.bossex, R.bossey, Math.round(2 + 2 * Math.min(2, R.bosse)));
  }
  /** A bump in front of him: a ring, lit from its upper left. */
  bump(u, y, r) { const x = this.CX + this.gx + this.shift(y) + this.col(u, y), j = this.CY - 1 - this.rise(y); for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const d = Math.hypot(a, b); if (d <= r + 0.3) this.dot(x + a, j + b, d > r - 0.7 ? 2 : a + b < -r * 0.6 ? 3 : 1); } }
  /** The curl: it turns on its root, gets longer, or is pulled by its tip. */
  curl() {
    const { R } = this, y = (CURL.row + CURL.tall / 2) * U, s = this.gx + this.shift(y), t = this.rise(CURL.row * U), i = this.col(CURL.col * U, y), way = this.flip ? -1 : 1, angle = R.curl + this.tip * 0.02, long = 1 + Math.max(-0.6, R.meche), wide = this.sx < 0.5 ? 0.4 : 1;
    if (this.held) { const [hx, hz] = this.held, x1 = hx - s - i, z1 = hz - t, n = Math.max(1, Math.abs(x1), Math.abs(z1)); for (let k = 0; k <= n; k++) { const x = s + i + Math.round(x1 * k / n), z = t + Math.round(z1 * k / n); this.mark(x, x + 2, z); this.mark(x, x + 2, z + 1); } return; }
    if (Math.hypot(R.tirex, R.tirey) > 0.8) { const n = Math.ceil(Math.hypot(R.tirex + 4, R.tirey) / U); for (let k = 0; k <= n; k++) { const x = Math.round(k / n * (R.tirex / U + 5)), z = Math.round(k / n * R.tirey / U) + 1; this.mark(s + i + x * way, s + i + x * way + 2, t + z); this.mark(s + i + x * way, s + i + x * way + 2, t + z + 1); } return; }
    const n = Math.round(CURL.wide * long * wide), c = Math.cos(angle), v = Math.sin(angle);
    if (Math.abs(angle) < 0.95) { for (const [a, r] of TUFT) for (let k = Math.floor(a / CURL.wide * n); k < Math.floor((a + 1) / CURL.wide * n); k++) { const x = s + i + (way > 0 ? k : -k - 1); this.mark(x, x + 1, t + r + Math.round((k + 0.5) * v / Math.max(0.4, c))); } return; }
    for (let a = 0; a < n; a++) { const x = Math.round((a + 0.5) * c), z = Math.round((a + 0.5) * v); for (let r = 0; r < 3; r++) this.mark(s + i + (x - 1) * way - (way < 0 ? 3 : 0), s + i + (x - 1) * way + (way < 0 ? 0 : 3), t + z + r); }
  }
  /** The light on a chest or a belly that swells: a curved line on its upper left, as on a balloon. */
  arc(y, much) {
    this.rig.level(y, this.map, 0); const w = Math.abs(this.col(9 * U, y)) * 1.05, h = Math.round(5 + 2 * much), s = this.gx + this.shift(y), t = this.rise(y); if (w < 6) return;
    for (let k = 0; k <= 10; k++) { const a = Math.PI * (0.56 + 0.4 * k / 10), x = Math.round(Math.cos(a) * w), z = Math.round(Math.sin(a) * h); this.dot(this.CX + s + x, this.CY - 1 - t - z, k > 2 && k < 8 ? 3 : 2); this.dot(this.CX + s + x + 1, this.CY - 1 - t - z, 2); }
  }
  /** His face: the five drawings of visage.js, each brought to whole pixels. */
  face(P) {
    if (this.flip) return; const thin = this.sx < 0.3, F = P.face, seen = P.body.group.visible, INKS = [NONE, 3, 0, 3, 2, 2, 1];
    const put = (d, hang) => {
      if (!d.h || (thin && !(d.keep > 0.2))) return; const keep = d.keep || 0, sx = keep > 0.2 ? 1 : this.sx, sy = keep > 0.2 ? 1 : this.sy; if (this.fat) this.rig.level(d.y, this.map, 0);
      const own = (n, v) => (Math.abs(v - n) <= Math.max(1, n * 0.2) ? n : Math.max(1, Math.round(v))), pw = own(d.w, d.w * d.cw * sx / U), ph = own(d.h, d.h * d.ch * sy / U), low = this.gy + this.rig.lift(d.y) * this.sy / U - ph / 2 - this.nod, i0 = Math.round(this.gx + this.shift(d.y) + (d.x - AX + (this.fat ? this.rig.pushed(d.x, this.map, 0) * 0.6 : 0)) * this.sx / U - pw / 2), t0 = Math.round(low), off = d.hue === P3.COULEURS.eteint, deep = d.out > 0.35 ? Math.min(6, 1 + Math.round(d.out / 1.7)) : 0, bx = Math.round((d.bx || 0) / U), by = Math.round(((d.by || 0) + (d.out > 0.35 ? d.out * this.lying : 0)) / U), w = this.CX + i0 + (seen ? this.look : 0) + bx, j = this.CY - t0 - by, away = Math.max(Math.abs(bx), Math.abs(by));
      if (deep && away > 3) for (const [size, ink] of [[4, 0], [2, 2]]) for (let k = 0; k <= away; k++) this.rect(w - bx + (pw >> 1) + Math.round(bx * k / away) - size / 2, j + by - (ph >> 1) - Math.round(by * k / away) - size / 2, size, size, ink);      // an eye that is far from its place is on a stalk
      for (let k = deep; k >= 0; k--) for (let b = 0; b < ph; b++) for (let a = 0; a < pw; a++) {      // an eye that pops out: its side is seen, like the side of a block
        const ink = d.get(Math.floor((a + 0.5) * d.w / pw), Math.floor((b + 0.5) * d.h / ph)); if (!ink) continue; const x = w + a + (hang && ph > 3 ? Math.round((d.wag || 0) * (1 - b / ph) * 2) : 0), y = j - 1 - b;
        if (k) this.dot(x + k, y + Math.ceil(k / 2), k === deep ? 0 : 2); else this.dot(x, y, ink !== INK.OWN ? INKS[ink] : !off ? 3 : a && b && a < pw - 1 && b < ph - 1 ? 0 : 2);      // switched off: only its outline is left
      }
    };
    for (const d of F.cheeks) put(d); put(F.lips); if (F.tongue.h) put(F.tongue, true); for (const d of F.eyes) put(d);
  }
  /** A hand: the mitten of the picture, or the glove with its fingers. */
  hand(h) {
    const m = h.group.matrix.elements, px = Math.round((h.x.x - AX) / U), py = Math.round(h.y.x / U), CX = this.CX, CY = this.CY; if (Math.hypot(m[0], m[1], m[2]) < 0.05) return;
    if (h.round.x < 0.4) {
      const a = m[0], b = m[4], c = m[1], d = m[5], det = a * d - b * c; if (Math.abs(det) < 0.02) return; const O = HANDS[h.side > 0 ? 1 : 0].outline; this.start();
      for (let t = -9; t < 9; t++) for (let i = -9; i < 9; i++) { const x = (i + 0.5) * U, y = (t + 0.5) * U; if (within(O, (d * x - b * y) / det, (a * y - c * x) / det)) this.mark(px + i, px + i + 1, py + t); } this.paint(2); return;
    }
    this.glove(h, px, py, m);
  }
  /** The glove, drawn by hand in a small square: a palm eight pixels wide, three fingers of two pixels and a thumb. A finger that is folded is only a line on the
      fist. Then it is turned by quarters, and leans when it waves. */
  glove(h, px, py, m) {
    const s = h.side, G = GLOVE, F = h.fingers, big = Math.max(0.4, Math.hypot(m[4], m[5], m[6])), put = (i, j, w, t, ink) => { for (let b = j; b < j + t; b++) for (let a = i; a < i + w; a++) G[(a + 5) + (b + 3) * 20] = ink; }; G.fill(NONE);
    const flat = Math.hypot(m[4], m[5]) / big, up = [1, 2, 3].map((k) => { const f = F[k]; return flat > 0.45 && f.len.x > 0.3 && f.curl.x < 1.3 ? Math.round([0, 5, 6, 4][k] * Math.min(3.6, f.len.x)) : flat > 0.45 && f.len.x > 0.3 && f.curl.x < 2.6 ? 2 : 0; }), fist = up.every((n) => !n), long = Math.max(5, ...up), edge = Math.hypot(m[0], m[1]) / big, thin = edge < 0.7 ? Math.max(0.4, edge) : 1;      // thin: the hand is seen from its side
    put(3, 0, 6, 1, 2); put(2, 1, 8, 5, 2); if (up.every((n) => n)) put(4, 2, 4, 3, 1); put(3, -1, 6, 1, 1);
    up.forEach((n, k) => { const i = 2 + k * 3; if (n) { put(i, 6, 2, n, 2); return; } put(i, 6, 2, 1, 2); if (k && !up[k - 1]) { put(i - 1, 6, 1, 1, 2); put(i - 1, fist ? 3 : 4, 1, fist ? 3 : 2, 0); } });      // a folded finger: a knuckle, and a dark line between two of them
    if (thin < 1 && !fist) put(2, 6, 8, Math.max(...up), 2);
    if (fist) { put(2, 6, 1, 1, NONE); put(9, 6, 1, 1, NONE); }
    const t = F[0]; if (t.len.x > 0.3 && t.curl.x < 1.5) { if (t.ang.x > 78) { const n = Math.min(7, Math.round(4 * t.len.x)); put(2 - n, 2, n, 3, 2); put(2, 1, 1, 5, 2); } else { put(1, 2, 1, 3, 2); put(0, 3, 1, 3, 2); put(-1, 4, 1, 3, 2); } } else if (!up[1]) { put(1, 1, 6, 1, 2); put(1, 2, 2, 1, 2); put(2, 0, 5, 1, 2); if (fist) { put(3, 2, 5, 1, 0); put(7, 1, 1, 1, 0); } }      // the thumb: out, half open, or folded across the fist
    const angle = Math.atan2(-m[4], m[5]), near = flat > 0.45 ? angle : 0, turn = Math.round(near / (Math.PI / 2)), slope = Math.tan(clamp(near - turn * Math.PI / 2, -0.7, 0.7)), q = ((turn % 4) + 4) % 4, side = (m[0] * m[5] - m[1] * m[4]) * s / big / big, across = h.across = Math.abs(side) > 0.2 || !h.across ? (side < 0 ? -1 : 1) : h.across, n = Math.ceil((6 + long) * big), { idx, W, H, CX, CY } = this;      // across: is the thumb on the left, or on the right?
    const at = (i, j) => { let x = (i + 0.5) / big, y = (j + 0.5) / big; if (q === 1) [x, y] = [y, -x]; else if (q === 2) [x, y] = [-x, -y]; else if (q === 3) [x, y] = [-y, x]; x = (x + Math.round(slope * y)) / thin; const a = Math.floor(x * across + 6), b = Math.floor(y + 3); return a < -5 || b < -3 || a > 14 || b > 30 ? NONE : G[(a + 5) + (b + 3) * 20]; };
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      const x = CX + px + i, y = CY - 1 - py - j; if (x < 0 || y < 0 || x >= W || y >= H) continue; const ink = at(i, j);
      if (ink !== NONE) idx[x + y * W] = ink; else if (at(i - 1, j) !== NONE || at(i + 1, j) !== NONE || at(i, j - 1) !== NONE || at(i, j + 1) !== NONE) idx[x + y * W] = 0;      // a dark line around it
    }
  }
  /** His cubes, from one to another: those that hang under him (they come out from behind his hem), or the loose ones and all the effects (front: those that are before him, or those that are behind). */
  cubes(P, from, to, front) {
    const C = P.cubes, M = C.mesh.instanceMatrix.array;
    for (let k = from; k < to; k++) {
      const o = k * 16, z = Math.hypot(M[o], M[o + 1], M[o + 2]); if (z < 0.12 || (front !== undefined && front === M[o + 14] < -1.6)) continue; const [sign, colour] = C.what[k], x = this.CX + (M[o + 12] - AX) / U, f = sign && ((z < 5 && TINY[sign]) || LETTERS[sign]); let y = this.CY - M[o + 13] / U;
      if (k < C.trail.length) { const em = C.trail[k].em, top = this.CY - this.rise(em.y); y = top + (y - top) * 1.55; }      // they are drawn bigger than they are, to be read: so they fall further
      if (colour === 'peau') { const w = Math.max(1, Math.round(z / U)), i = Math.round(x - w / 2), j = Math.round(y - w / 2); this.rect(i, j, w, w, 2); if (w > 2) this.rect(i + 1, j + 1, w - 2, w - 2, 1); continue; }      // a piece of him
      const dim = colour === 'fer' ? 1 : colour === 'vapeur' || colour === 'eau' || colour === 'nuit' ? 2 : 3;
      if (f && z >= (k < C.trail.length ? 2.6 : 2.2)) {                                            // big enough to be read: a tile with its sign
        const big = z > 6 ? Math.floor(z / U / 8) : 1, w = (f.w + 2) * big, t = (f.h + 2) * big, i = Math.round(x - w / 2), j = Math.round(y - t / 2), ink = dim === 1 ? 2 : 3; this.rect(i + 1, j + 1, w, t, dim === 1 ? 1 : 2); this.rect(i, j, w, t, ink);
        for (let q = 0; q < f.bits.length; q++) if (f.bits[q] === '1') this.rect(i + (1 + q % f.w) * big, j + (1 + Math.floor(q / f.w)) * big, big, big, dim === 1 ? 0 : 0); continue;
      }
      const w = Math.max(1, Math.min(5, Math.round(z * 1.5 / U))), i = Math.round(x - w / 2), j = Math.round(y - w / 2); if (w > 1) this.rect(i + 1, j + 1, w, w, dim > 2 ? 2 : 1); this.rect(i, j, w, w, dim);
      const b = w > 4 && SMALL[sign]; if (b) for (let q = 0; q < 9; q++) if (b[q] === '1') this.dot(i + 1 + q % 3, j + 1 + Math.floor(q / 3), 0);
    }
  }
  /** He rolls over: he is drawn upright on a sheet apart, then the sheet is turned, pixel by pixel, as the old games did. */
  rolled(P, seen) {
    const { W, H, idx, CX, CY, gx, gy } = this, a = Math.round(this.roll / (Math.PI / 12)) * Math.PI / 12, c = Math.cos(a), s = Math.sin(a), n = 48, mx = W >> 1, my = H >> 1, sheet = this.sheet || (this.sheet = new Uint8Array(W * H));
    sheet.fill(NONE); this.idx = sheet; this.CX = mx; this.CY = my; this.gx = this.gy = 0; if (seen) this.body(P); this.face(P); Object.assign(this, { idx, CX, CY, gx, gy });
    for (let j = -n; j < n; j++) for (let i = -n; i < n; i++) {
      const x = CX + gx + i, y = CY - 1 - gy - j; if (x < 0 || y < 0 || x >= W || y >= H) continue; const u = mx + Math.round(i * c + j * s), v = my - 1 - Math.round(j * c - i * s); if (u < 0 || v < 0 || u >= W || v >= H) continue; const ink = sheet[u + v * W]; if (ink !== NONE) idx[x + y * W] = ink;
    }
  }
  /** The surface of the screen, while he is going through it. It returns the row where it is. */
  surface(y) { return clamp(Math.round(this.CY - y / U), 0, this.H); }

  /** One picture. level: the height of the surface of the screen, in the room, or null when he is wholly inside. It returns how many pixels of the page there are above the surface. */
  draw(P, level) {
    const { W, H, idx, out } = this; if (!W) return 0; const line = level === null ? 0 : this.surface(level); this.rain(P.time); idx.set(this.back); const { CX, CY } = this, shake = P.calm ? 0 : P.now('shake') / U; this.CX += Math.round(shake * Math.sin(P.time * 71)); this.CY += Math.round(shake * Math.cos(P.time * 57 + 1));
    this.bend(P); const seen = P.body.group.visible, hands = P.hands, hung = P.cubes.trail.length; this.cubes(P, 0, hung); this.cubes(P, hung, P.cubes.count, false); for (const h of hands) if (h.z.x < -1.5) this.hand(h); if (this.roll) this.rolled(P, seen); else { if (seen) this.body(P); this.face(P); } this.cubes(P, hung, P.cubes.count, true); for (const h of hands) if (h.z.x >= -1.5) this.hand(h); this.CX = CX; this.CY = CY;
    const mess = P.now('brouille'); if (mess > 0.02 && !P.calm) this.scramble(mess, line);
    if (level !== null) { idx.fill(NONE, 0, line * W); if (line < H) for (let i = 0; i < W; i++) { const q = Math.random(); if (q < 0.86) idx[i + line * W] = q < 0.6 ? 3 : 2; if (q > 0.8) this.dot(i, line + 1 + Math.floor((q - 0.8) * 20), q > 0.9 ? 3 : 2); if (q > 0.93 && line > 3) this.dot(i, line - 1 - Math.floor((q - 0.93) * 40), 3); } }
    for (let k = 0; k < out.length; k++) out[k] = DYE[idx[k]]; this.ctx.putImageData(this.image, 0, 0); return line * this.px + this.top;
  }
  /** A bug: slices of the picture slide sideways, and bits of code appear. */
  scramble(mess, line) {
    const { W, H, idx } = this, copy = this.mask; let j = line;
    while (j < H) { const h = 1 + Math.floor(rnd(1, 7)), s = Math.random() < mess ? Math.round(rnd(-16, 16) * mess) : 0; if (s) for (let r = j; r < Math.min(H, j + h); r++) { const o = r * W; copy.set(idx.subarray(o, o + W), o); for (let i = 0; i < W; i++) idx[o + i] = copy[o + (((i - s) % W) + W) % W]; copy.fill(0, o, o + W); } j += h; }
    for (let k = 0, n = Math.round(26 * mess); k < n; k++) { const b = DROPS[Math.floor(rnd(0, DROPS.length))], x = Math.floor(rnd(0, W - 3)), y = Math.floor(rnd(line, H - 5)), ink = Math.random() < 0.4 ? 3 : 2; if (y >= line) for (let q = 0; q < 15; q++) if (b[q] === '1') this.dot(x + q % 3, y + Math.floor(q / 3), ink); }
  }
}
Object.assign(P3, { Ecran, within });
})(window.P3);
