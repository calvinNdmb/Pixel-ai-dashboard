/* gestes.js: what the finger can do to him. Touched, he starts; dragged, he turns (that is all in "touch", below). And seven gestures, each with its
   animation of the same name in animations/doigt.js: as long as the finger holds him, the story waits (its "attend"); then it goes on.
   Each one can be switched off: new P3.Pixel(canvas, { gestes: { lance: false } }), or pixel.gestes.lance = false at any time. */
((P3, T) => {
'use strict';
const { TAU, clamp, mix, sm, rnd, within, BODY, DEPTH, readPose } = P3;
const V = new T.Vector3(), M = new T.Matrix4(), SC = new T.Vector3(), Q = new T.Quaternion();
const soft = (far, most) => most * (1 - Math.exp(-far / most));       // he resists: the further the finger goes, the less he follows
const inside = (P, p, more = 0) => { V.copy(p); P.group.worldToLocal(V); const { x, y } = V; return within(BODY, x, y) || (more > 0 && [[more, 0], [-more, 0], [0, more], [0, -more]].some(([a, b]) => within(BODY, x + a, y + b))); };
const wear = (P, ...words) => Object.assign(P.pose, readPose(words));

/* spot(P, p, d): a finger was put down at p, in the room. Can it be the start of this gesture? What it returns is kept in grab.what.
   start(P, d): it moves, or stays there. Is it this gesture? d: x, y: where it started, on the page; at, from: where it is and where it started, in the room; dx, dy: how far it has gone, in pixels; since: for how long.
   ghost(P, t, g): played by a button, a finger that cannot be seen shows how it goes; it lets go after "demo" seconds.
   pull(P, g, dt): what it does to him while it holds: what is added to his springs. */
const GESTES = {
  /** The tip of his curl is pulled. */
  meche: {
    demo: 2.1, spot: (P, p) => Math.hypot(p.x - P.tipOf().x, p.y - P.tipOf().y) < 5, start: (P, d) => d.moved,
    ghost(P, t, g) { const k = sm(0.35, 1.1, t); g.at.set(9 + 5.5 * k + 0.7 * Math.sin(t * 5) * k, 14 + 6 * k, 1); },
    pull(P) { const [x, y] = P.tug; return { x: x * 0.12, y: y * 0.12, tip: x * 0.022, lean: x * 0.012, squash: clamp(y * 0.014, -0.12, 0.2) }; },      // the whole of him follows what is pulled
  },
  /** One of the cubes that fall from him is stolen. */
  vole: {
    demo: 2.3, start: () => true,
    spot(P, p) { let best = null, far = 2.3; P.cubes.trail.forEach((c, i) => { if (c.age <= 0.2) return; P.cubes.mesh.getMatrixAt(i, M); M.decompose(V, Q, SC); const d = Math.hypot(V.x - p.x, V.y - p.y) - SC.x / 2; if (SC.x > 0.7 && d < far) { far = d; best = { i, size: SC.x, sign: P.cubes.what[i][0] }; } }); return best; },
    ghost(P, t, g) { const k = sm(0.2, 1, t); g.at.set(mix(1.5, 15, k), mix(-18.5, 6, k) + Math.sin(t * 3) * 0.6, 3); },
    pull: () => null,
  },
  /** The line between the two worlds follows the finger: in 3D above, in pixels below. It starts at the bottom edge of the picture when he is in 3D, at the top edge when he is drawn. */
  frontiere: {
    demo: 2.4, spot: (P, p, d) => !!P.renderer && !P.lost && !!P.ecran && (P.world ? d.high < 0.09 : d.high > 0.91), start: (P, d) => d.moved && Math.abs(d.dy) > Math.abs(d.dx) && (P.world ? d.dy > 0 : d.dy < 0),
    ghost(P, t, g) { const { y0, y1 } = P.frameBox, k = 0.62 * sm(0.1, 1.2, t) + 0.08 * Math.sin(Math.max(0, t - 1.2) * 4); g.at.set(0, P.world ? mix(y1, y0, k) : mix(y0, y1, k), 1); },
    pull(P, g) { if (!P.renderer || P.lost || !P.ecran) return null; if (P.front === null) P.body.stale = true; P.front = clamp(g.at.y, P.ecran.low - 1.5, P.ecran.high + 1.5); wear(P, { lookY: clamp((3 - P.front) / 9, -1.5, 1.5) }); return null; },
  },
  /** He is shaken from side to side, like a snow globe: the finger changes its mind four times in a second and a half. */
  neige: {
    demo: 1.7, spot: () => true,
    start(P, d) { const far = d.x + d.dx, dir = Math.sign(far - (d.edge === undefined ? d.x : d.edge)); if (!d.way) { if (Math.abs(d.dx) > 24) { d.way = dir; d.edge = far; d.flips = []; } return false; } if ((far - d.edge) * d.way > 0) d.edge = far; else if (Math.abs(far - d.edge) > 24) { d.way = -d.way; d.edge = far; d.flips.push(d.since); } while (d.flips.length && d.since - d.flips[0] > 1.5) d.flips.shift(); return d.flips.length > 3; },
    ghost(P, t, g) { g.at.set(g.from.x + 10 * Math.sin(t * 9) * sm(0, 0.2, t), g.from.y, 1); },
    pull(P, g, dt) { const x = g.at.x - g.from.x, k = Math.sign(x) * soft(Math.abs(x), 7); g.fast = mix(g.fast || 0, Math.min(1, Math.abs(k - (g.was || 0)) / Math.max(dt, 1e-3) / 60), Math.min(1, dt * 6)); g.was = k; return { x: k * 0.8, roll: -k * 0.02, jelly: 0.5 * g.fast }; },
  },
  /** He is pulled far down (or up), and let go like a stone from a slingshot. A shorter pull only tilts him, a pull to the side turns him. */
  lance: {
    demo: 1.5, spot: (P, p) => inside(P, p, 1), start: (P, d) => Math.abs(d.at.y - d.from.y) > 9.5 && Math.abs(d.dy) > Math.abs(d.dx) * 1.2,
    ghost(P, t, g) { const k = sm(0.2, 1.1, t); g.at.set(g.from.x - 7 * k, g.from.y - 19 * k + 0.4 * Math.sin(t * 6) * k, 1); },
    pull(P, g) {
      const x = g.at.x - g.from.x, y = g.at.y - g.from.y, far = Math.hypot(x, y) || 1e-3, r = soft(far, 13), ux = x / far, uy = y / far, k = r / 13; P.tug[0] = ux * r; P.tug[1] = uy * r; P.tug[2] = k;
      return { x: ux * r * 0.75, y: uy * r * 0.75, squash: 0.42 * k * uy * uy - 0.1 * k * ux * ux, wide: 0.16 * k * ux * ux, lean: ux * k * (uy > 0 ? 0.35 : -0.35), sway: ux * k * 0.4, waist: 0.3 * k, size: -0.12 * k };
    },
  },
  /** Two fingers: he is stretched like dough, or squeezed. */
  etirement: {
    demo: 2.2, spot: () => false,
    ghost(P, t, g) { const k = 17 * sm(0.2, 1.3, t) * (1 + 0.08 * Math.sin(t * 5)); g.at.set(8 + k, 0, 1); g.other.set(-6 - k, 0, 1); },
    pull(P, g) {
      const a = g.at, b = g.other, far = Math.hypot(a.x - b.x, a.y - b.y), more = far - (g.span || (g.span = far)), c = Math.abs(a.x - b.x) / (far || 1), d = c * c, k = more > 0 ? soft(more, 22) / 22 : -soft(-more, 9) / 9, box = P.frameBox, room = Math.min(box.x1 - 1.2, 1.2 - box.x0) - 1;
      if (g.mid === undefined) g.mid = (a.x + b.x) / 2; P.tug[2] = Math.abs(k); const w = k > 0 ? 1.15 * k * d : 0.5 * k * d, tall = k > 0 ? 0.42 * k * (1 - d) : 0.4 * k * (1 - d), size = Math.min(1, room / (13.9 * (1 + w)));      // he stays in the picture: the wider, the smaller
      return { wide: w, squash: tall - 0.12 * Math.max(0, w), size: size - 1, waist: Math.max(0, 0.45 * k), x: ((a.x + b.x) / 2 - g.mid) * 0.4 };
    },
  },
  /** The finger stays beside him: his nearest hand takes hold of it. He hangs from it, and goes where it goes. */
  suspendu: {
    demo: 3.6, spot: (P, p) => !inside(P, p, 1.6) && p.y > -17 && P.hands.some((h) => Math.hypot(p.x - h.x.x, p.y - h.y.x) < 11), start: (P, d) => !d.moved && d.since > 0.3,
    ghost(P, t, g) { const k = sm(0.5, 1.3, t); g.at.set(13 - 11 * k + 7 * Math.sin((t - 1.3) * 2.4) * sm(1.3, 1.7, t), 2 + 14 * k, 1); },
    pull(P, g, dt) {
      const age = g.age = (g.age || 0) + dt, h = g.hand || (g.hand = [...P.hands].sort((a, b) => Math.hypot(a.x.x - g.at.x, a.y.x - g.at.y) - Math.hypot(b.x.x - g.at.x, b.y.x - g.at.y))[0]), key = h.key;
      if (!g.on) { g.on = true; wear(P, { [key]: { la: [h.side * g.at.x, g.at.y, 5], vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 1.2 } }); }
      P.pose[key + '.out'] = h.side * g.at.x; P.pose[key + '.up'] = g.at.y;
      if (age > 0.28 && !g.shut) { g.shut = true; wear(P, { [key]: { doigts: 'poing' } }); g.p = { x: P.s.x.x, y: P.s.y.x, r: P.s.roll.x, a: 0, w: 0, ax: g.at.x, ay: g.at.y, vx: 0, k: 0 }; P.carry = (dt) => swing(P, g, h, dt); }
      if (age > 1.5 && !g.glad) { g.glad = true; wear(P, 'yeux:heureux', 'bouche:rire'); }      // in fact it is fun
      return null;
    },
  },
};
/** He hangs from his hand by one shoulder, and swings. */
const ARM = [7.5, 13.5], LONG = Math.hypot(...ARM), TILT = Math.atan2(ARM[0], ARM[1]);
function swing(P, g, h, dt) {
  const q = g.p, d = Math.max(dt, 1e-3); q.k = Math.min(1, q.k + dt * 2.6); const ease = Math.min(1, dt * 16), ax = mix(q.ax, g.at.x, ease), vx = clamp((ax - q.ax) / d, -60, 60), push = clamp((vx - q.vx) / d, -160, 160); q.ax = ax; q.ay = mix(q.ay, g.at.y, ease); q.vx = vx;
  q.w += (-(120 * Math.sin(q.a) + push * Math.cos(q.a)) / LONG - 1.3 * q.w) * d; q.w = clamp(q.w, -7, 7); q.a = clamp(q.a + q.w * d + h.side * TILT, -0.8, 0.8) - h.side * TILT;
  const size = P.now('size'), box = P.frameBox, turn = q.a + h.side * TILT, c = Math.cos(turn), s = Math.sin(turn), x0 = ARM[0] * h.side * size, y0 = ARM[1] * size, k = q.k * q.k * (3 - 2 * q.k), x = clamp(mix(q.x, q.ax - (x0 * c - y0 * s), k), box.x0 + 8, box.x1 - 10), y = Math.max(-7, mix(q.y, q.ay - (x0 * s + y0 * c), k)), r = mix(q.r, turn, k), was = q.last || [x, y, r]; q.last = [x, y, r];
  return { x: [x, (x - was[0]) / d], y: [y, (y - was[1]) / d], roll: [r, (r - was[2]) / d] };
}
/** He flies across the picture and bounces off its edges. He has a weight: he goes up slower and slower, and comes down faster and faster. */
function fly(P, vx, vy, seconds) {
  let x = P.s.x.x, y = P.s.y.x, left = seconds;
  return (dt) => {
    left -= dt; if (left < 0) { P.carry = null; return null; }
    const b = P.frameBox, size = P.now('size'), w = 13.4 * size, h = 15.2 * size, slow = Math.exp(-0.35 * dt); vx *= slow; vy = vy * slow - 46 * dt; x += vx * dt; y += vy * dt;
    const hit = (nx, ny) => { P.s.squash.v -= ny ? 5.5 : -2; if (nx) P.s.wide.v -= 5; P.s.roll.v += (nx * vy - ny * vx) * 0.07 + nx; if (!P.flat()) P.body.kick(-nx * 3, -ny * 3); P.cubes.pop(5, 0.7); };
    if (x + 1 + w > b.x1 && vx > 0) { x = b.x1 - 1 - w; vx = -vx * 0.86; hit(-1, 0); } else if (x + 1 - w < b.x0 && vx < 0) { x = b.x0 - 1 + w; vx = -vx * 0.86; hit(1, 0); }
    if (y + h > b.y1 && vy > 0) { y = b.y1 - h; vy = -vy * 0.86; hit(0, -1); } else if (y - h < b.y0 + 3.5 && vy < 0) { y = b.y0 + 3.5 + h; vy = -vy * 0.86; hit(0, 1); }
    return { x: [x, vx], y: [y, vy] };
  };
}

Object.assign(P3.Pixel.prototype, {
  /** The finger has him: the animation of that gesture starts, and waits for it. */
  take(kind, d) { const g = { kind, at: d.at.clone(), from: d.from.clone(), other: d.other ? d.other.clone() : null, what: d.may[kind] }; d.held = kind; d.moved = true; this.turns += Math.round(this.dragYaw / TAU); this.dragYaw = 0; this.dragPitch = 0; this.begin(kind); this.grab = g; },
  /** Nobody holds him: a finger that cannot be seen shows how it goes. */
  show(kind) { const p = new T.Vector3(1, 0, 1); this.grab = { kind, since: this.time, at: p, from: p.clone(), other: p.clone(), what: null }; },
  /** The finger lets go of him: the story goes on. */
  letGo() { this.grab = null; const c = this.clip; if (c && c.hold) c.at = Math.min(c.at, this.time - c.hold); },
  /** On each picture: what the finger does to him now. */
  pulled(dt) {
    const d = this.drag, g = this.grab; if (d && !d.held && !d.moved && d.may.suspendu) { d.since = this.time - d.t0; if (this.gestes.suspendu && GESTES.suspendu.start(this, d)) this.take('suspendu', d); }
    if (!g) return null; const G = GESTES[g.kind]; if (g.since !== undefined) { const t = this.time - g.since; if (t > G.demo) { this.letGo(); return null; } G.ghost(this, t, g); } return G.pull(this, g, dt);
  },

  touch() {
    const cv = this.canvas, ray = new T.Raycaster(), ndc = new T.Vector2(), inv = new T.Matrix4();
    const aimed = (e) => { const r = cv.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1)); this.camera.updateMatrixWorld(); ray.setFromCamera(ndc, this.camera); return ray.ray; };
    const spot = (e, to = new T.Vector3()) => { const { origin: o, direction: d } = aimed(e), k = (1 - o.z) / d.z; return to.set(o.x + d.x * k, o.y + d.y * k, 1); };      // the point of the room that is under the finger
    const where = (e) => {                                            // the point of his front that is under the finger, in his own units
      aimed(e); ray.ray.applyMatrix4(inv.copy(this.group.matrixWorld).invert()); const o = ray.ray.origin, d = ray.ray.direction, k = (DEPTH / 2 - o.z) / d.z;
      return [clamp(o.x + d.x * k, -14, 14), clamp(o.y + d.y * k, -18, 18)];
    };
    const free = () => !this.clip || !!this.clip.geste, begins = (d) => { for (const kind in d.may) if (this.gestes[kind] && GESTES[kind].start && GESTES[kind].start(this, d)) { this.take(kind, d); return true; } return false; };
    cv.addEventListener('pointerdown', (e) => {
      this.touched = this.time; const p = this.drag;
      if (p && p.held) return; if (p && p.id !== e.pointerId && this.gestes.etirement && free() && !p.out) { p.second = e.pointerId; p.other = spot(e); p.span = p.other.distanceTo(p.at); this.dragYaw = p.yaw; this.dragPitch = p.pitch; return; }      // two fingers
      const r = cv.getBoundingClientRect(), at = spot(e), d = { x: e.clientX, y: e.clientY, dx: 0, dy: 0, yaw: this.dragYaw, pitch: this.dragPitch, moved: false, id: e.pointerId, t0: this.time, since: 0, at, from: at.clone(), high: (e.clientY - r.top) / r.height, may: {}, out: this.away() };
      if (free()) for (const kind in GESTES) if (this.gestes[kind] && (!d.out || kind === 'frontiere')) { const what = GESTES[kind].spot(this, at, d); if (what) d.may[kind] = what; }
      if (d.out && !d.may.frontiere) { this.leave(); return; } this.drag = d; try { cv.setPointerCapture(e.pointerId); } catch (err) { /* not everywhere */ } if (d.may.frontiere) delete d.may.vole; if (d.may.vole) this.take('vole', d);      // at the edge of the picture, the line comes first
    });
    cv.addEventListener('pointermove', (e) => {
      const r = cv.getBoundingClientRect(); this.finger = [clamp(((e.clientX - r.left) / r.width - 0.5) * 2.4, -1, 1), clamp(((e.clientY - r.top) / r.height - 0.45) * 2.4, -1, 1)];
      this.touched = this.time; const d = this.drag; if (!d || (e.pointerId !== d.id && e.pointerId !== d.second)) return; const first = e.pointerId === d.id; spot(e, first ? d.at : d.other); d.since = this.time - d.t0;
      if (d.held) { if (this.grab) { this.grab.at.copy(d.at); if (d.other && this.grab.other) this.grab.other.copy(d.other); } return; }
      if (d.second !== undefined) { if (Math.abs(d.other.distanceTo(d.at) - d.span) > 2) this.take('etirement', d); return; }
      if (!first) return; d.dx = e.clientX - d.x; d.dy = e.clientY - d.y; if (Math.hypot(d.dx, d.dy) > 7) d.moved = true; if (begins(d) || d.out) return;
      if (d.moved) { this.dragYaw = d.yaw + d.dx * 0.011; this.dragPitch = clamp(d.pitch + d.dy * 0.007, -0.77, 0.63); }
    });
    const release = (e) => {
      const d = this.drag; if (d && e.pointerId !== d.id && e.pointerId !== d.second) return; if (e.pointerType !== 'mouse') this.finger = null;
      if (d && d.second === e.pointerId && !d.held) { d.second = d.other = undefined; d.moved = true; d.x = 1e9; d.may = {}; this.drag = null; return; }      // only one finger is left, and nothing happened: it is not a touch
      this.drag = null; if (d && d.held) { if (this.grab && this.grab.since === undefined) this.letGo(); return; } if (d && d.out) { if (!d.moved) this.leave(); return; } this.busyUntil = this.time + 1.5; if (!d) return;
      if (!d.moved && d.second === undefined) this.poke(e.type === 'pointerup' ? where(e) : null); this.turns += Math.round(this.dragYaw / TAU); this.dragYaw = 0; this.dragPitch = 0;      // also when he was only touched: another finger may have turned him
    };
    cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release); cv.addEventListener('pointerleave', () => { if (!this.drag) this.finger = null; }); cv.addEventListener('click', (e) => { if (!e.detail) this.poke(null); });      // a click without a finger: a screen reader
    cv.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) this.poke(null); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { this.touched = this.time; if (this.away()) this.leave(); else { this.s.yaw.v += e.key === 'ArrowLeft' ? -6 : 6; this.busyUntil = this.time + 1.5; } } });
  },
});
Object.assign(P3, { GESTES, fly });
})(window.P3, window.THREE);
