/* pixel.js: the character himself. It puts together his body, his hands, his face and his cubes, keeps all his springs, and plays the
   animations written in animations.js. A page only needs:
     const pixel = new P3.Pixel(canvas, { ecran: canvas2 }); pixel.play('fierte');
   canvas: where he is seen in 3D. canvas2, of the same size, right under it: the old screen he goes into when nobody plays with him (ecran.js). */
((P3, T) => {
'use strict';
const { TAU, clamp, rnd, mix, sm, Spring, Solid, BODY, HANDS, DEPTH, BEVEL, FACE, YAW, PITCH, SLANT, Y0, Y1, BOX, LIT, J, TINTS, ux, uy, DECORS, GROUND } = P3;
const { RESSORTS, BODILY, OTHERS, EYE, LIPS, HAND1, OPEN, CHANNELS, readAnimation, readPose, first } = P3;

/* ---------- the living border ---------- */
const BORDERS = {                                                     // how far the edges sway, how fast, how hard they take a jolt, and how often one spits a cube
  fixes: { wave: 0, speed: 0, jolt: 0, spit: [0, 0] },
  vivantes: { wave: 0.5, speed: 1, jolt: 1, spit: [2.2, 4.5] },
  folles: { wave: 1, speed: 2.4, jolt: 1.7, spit: [0.25, 0.7] },
};
const FEELS = { mou: [0.42, 0.62], moyen: [1, 1], vif: [2.3, 1.25] };
const TEMPO = 0.8;                                                   // how fast he plays an animation: 1 is exactly as it is written, less is calmer. Everything slows down together, so nothing comes apart
const VIEW = { cx: 1.16, cy: -1.4, halfH: 25.08, halfW: 19.8 };       // the frame of the picture, in his units
const SHINE = [[454, 370], [485, 352], [515, 334]].map(([x, y]) => [ux(x), uy(y)]);      // three small lamps close to him lay the long soft shine on the top left of his face
const BENDS = ['lean', 'bow', 'twist', 'tip', 'nod', 'sway', 'swish', 'flare', 'step', 'lobeg', 'lobec', 'lobed', 'curl', 'meche', 'tirex', 'tirey', 'prop', 'chest', 'belly', 'cheeks', 'round', 'waist', 'head', 'long', 'pend', 'jaw', 'bosse', 'bossex', 'bossey', 'jelly'];      // what goes straight from his springs to his body
const EYES = [CHANNELS.oeilg, CHANNELS.oeild].flatMap((N) => Object.keys(EYE).map((n) => N[n])), MOUTH = Object.keys(LIPS).map((n) => CHANNELS.bouche[n]), NOTHING = () => {};
const V = new T.Vector3(), W = new T.Vector3(), L = new T.Vector3(), P0 = new Float64Array(3), Q = new T.Quaternion(), EU = new T.Euler();

/** Is this a small computer? A Raspberry Pi is known by the name of its graphics chip (V3D); a machine that has none draws everything with its processor.
    Then he moves at 30 pictures a second. It is also decided later, if 60 are too many for the machine. */
const small = (gl) => { const more = gl.getExtension('WEBGL_debug_renderer_info'); return /V3D|VideoCore|SwiftShader|llvmpipe/i.test(gl.getParameter(more ? more.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''); };

class Pixel {
  /** o.ecran: the canvas of the old screen. o.veille: after how many seconds without anybody he goes into it (300; 0: never). o.eco: true or false, to decide in place of "small".
      o.gestes: false, or { meche: false }: what the finger cannot do to him.
      o.onplay(name or null): told when an animation starts and when it ends. o.onworld('2d' or '3d'): told when he goes in or comes out, at the very instant he changes. */
  constructor(canvas, o = {}) {
    if (P3.twice) throw new Error(P3.twice);
    this.canvas = canvas; this.onplay = o.onplay || NOTHING; this.onworld = o.onworld || NOTHING; this.veille = o.veille === undefined ? 300 : o.veille;
    let renderer = null; try { renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { if (!o.ecran) throw e; }
    this.renderer = renderer; this.only2d = !renderer; this.lost = false; this.auto = o.eco === undefined; this.eco = this.auto ? !!renderer && small(renderer.getContext()) : !!o.eco;      // no 3D on this machine: he lives in the old screen
    if (renderer) {
      renderer.setClearColor(0x000000, 0); renderer.toneMapping = T.LinearToneMapping;          // no film curve: the lime stays lime
      canvas.addEventListener('webglcontextlost', () => { this.lost = true; if (this.ecran) { this.only2d = true; this.back = !this.world; this.stop(); this.cut(1); if (!this.back) this.onworld('2d'); } });      // the graphics chip was reset: he lives in the old screen until it is back
      canvas.addEventListener('webglcontextrestored', () => { this.lost = this.only2d = false; this.light.renew(); this.light.use(this.decorName); if (this.back) this.leave(); else if (this.ecran) this.onworld('2d'); });
    }
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(8, 1, 10, 2000);          // a long lens, far away: almost no perspective, as in the picture
    this.light = renderer ? P3.makeLight(renderer) : null; this.face = new P3.Face(); const skins = this.skins = P3.makeSkins(this.face.uniforms); this.ecran = o.ecran ? new P3.Ecran(o.ecran) : null;

    // his body, and what comes out of his face, which bends with it
    const g = this.group = new T.Group(); this.scene.add(g);
    this.body = new Solid(BODY, { depth: DEPTH, bevel: BEVEL, cell: 0.9, play: 0.6, uv: BOX, lit: LIT, own: [0, 0.3], slant: SLANT, seams: [-9.5, 7] }, skins.front, skins.skin); g.add(this.body.group);
    this.rig = P3.makeRig(); this.body.rig = this.rig; if (renderer) this.face.light(this.body.E);
    const relief = new T.Group(); relief.matrixAutoUpdate = false; relief.matrix.set(1, 0, 0, 0, 0, 1, SLANT, 0, 0, 0, 1, 0, 0, 0, 0, 1); relief.add(this.face.mesh); g.add(relief);
    this.at = (x, y, z) => { P0[0] = x; P0[1] = y; P0[2] = z; this.rig.rig(P0); return L.set(P0[0], P0[1], P0[2]); };
    this.hands = HANDS.map((h, k) => { const hand = new P3.Hand(k, skins); this.scene.add(hand.group); return hand; });
    this.shadow = P3.makeShadow(); this.shadow.position.set(0, GROUND, -8); this.scene.add(this.shadow);

    // his springs
    this.s = {}; this.osc = {}; this.rest = {};
    const add = (name, [x, k, z], feel) => { this.s[name] = new Spring(k, z, x, feel); this.rest[name] = x; };
    for (const n in BODILY) add(n, BODILY[n], true);
    for (const n in OTHERS) add(n, OTHERS[n], false);
    for (const e of ['oeilg', 'oeild']) for (const n in EYE) add(e + '.' + n, EYE[n], false);
    for (const n in LIPS) add('bouche.' + n, LIPS[n], false);
    this.s.yaw.x = this.s.yaw.t = YAW; this.s.pitch.x = this.s.pitch.t = PITCH;
    this.springs = [...Object.values(this.s), ...this.hands.flatMap((h) => h.springs)];

    this.gestes = o.gestes === false ? {} : { meche: true, ...o.gestes }; this.grab = null; this.tug = [0, 0, 0];      // what the finger can do; what it holds; how far it pulls: to the right, upwards, and how much of the most he can take
    this.clips = {}; for (const n in P3.ANIMATIONS) this.clips[n] = readAnimation(n, P3.ANIMATIONS[n]);
    this.moods = {}; for (const n in P3.HUMEURS) { const m = P3.HUMEURS[n]; this.moods[n] = { ...m, pose: readPose(m.tenue), bob: m.vie || 1 }; }
    this.time = 0; this.name = 'content'; this.pose = {}; this.clip = null; this.turns = 0; this.dragYaw = 0; this.dragPitch = 0; this.stride = 0; this.minois = null; this.minoisEnd = 0; this.air = false; this.drag = null; this.calm = false; this.life = 0; this.rolls = 0; this.snap = false; this.hold = { x: 0, y: 0 }; this.frameBox = { x0: -18, x1: 20, y0: -26, y1: 23 };
    this.feelName = 'moyen'; this.clipFeel = RESSORTS.normal; this.borderName = 'vivantes'; this.edge = { k: 150, z: 0.26 }; this.ripples = [];
    this.blinkAt = 2.5; this.glanceAt = 5; this.spitAt = 3; this.lifeAt = 0; this.last = performance.now(); this.was = new T.Vector3();
    this.world = 0; this.touched = 0; this.boredAt = 0; this.busyUntil = 2; this.after = null; this.did = ''; this.odd = false; this.tempo = TEMPO; this.pace = 16.7; this.tick = 0; this.shown = ''; this.stats = { images: 0, ms: 0 }; this.count = [0, 0, 0];
    this.cubes = new P3.Cubes(this, this.scene);
    this.decor('studio'); this.feel('moyen'); this.touch(); this.resize();
    if (window.ResizeObserver) { const o = new ResizeObserver(() => this.resize()); o.observe(canvas); if (this.ecran) o.observe(this.ecran.canvas.parentElement); }
    const still = window.matchMedia('(prefers-reduced-motion: reduce)'), quiet = () => { this.calm = still.matches; this.tune(); }; still.addEventListener('change', quiet); quiet();
    if (this.only2d) this.cut(1); this.run();
  }

  /* ---------- the clock ----------
     He may stay on for months: a picture is drawn only when it is useful. 60 a second while something happens, 30 when he only breathes (or on a small
     computer), about ten inside the old screen, none at all when nobody can see the page. */
  busy() { return !!this.clip || !!this.drag || this.time < this.busyUntil; }
  run() {
    const draw = (now) => { try { this.frame(now); } catch (e) { console.error(e); this.stop(); } };      // an animation that breaks is given up: he must go on for months
    const again = () => {
      if (document.hidden) { this.asleep = true; return; }
      if (this.flat()) setTimeout(() => { draw(performance.now()); again(); }, this.busy() ? 72 : 125);
      else requestAnimationFrame((now) => {
        const busy = this.busy(), d = now - this.tick; this.tick = now; if (busy && this.auto && !this.eco && d < 100) { this.pace += (d - this.pace) * 0.004; if (this.pace > 23) { this.eco = true; this.resize(); } }      // 60 are too many for this machine: 30 even ones look better
        if (now - this.last > (busy && !this.eco ? 12 : 28)) draw(now); again();
      });
    };
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.asleep) { this.asleep = false; this.last = performance.now(); again(); } }); again();
  }

  /* ---------- the two worlds ---------- */
  /** Is he wholly inside the old screen? Then nothing of the 3D is computed. */
  flat() { return this.world === 1 && this.s.ecran.x > 0.999; }
  /** Is he inside, or on his way in or out? */
  away() { return !this.only2d && (this.world === 1 || this.s.ecran.t > 0.01 || (!!this.clip && this.clip.name === 'entre')); }
  /** He is there at once, without the animation. */
  cut(world) { this.live2d(world); const e = this.s.ecran; e.x = e.t = world; e.v = 0; const y = this.s.yaw; y.x = y.t = YAW + this.rest.yaw; y.v = 0; }
  /** In the middle of an animation, he is in the other world at this very instant, as he stands. Without 3D he stays where he is. */
  flip(to) { const world = to === 'autre' ? 1 - this.world : to === '2d' ? 1 : 0; if (world ? !this.ecran : !this.renderer || this.lost) return; if (!world) this.only2d = false; this.live2d(world); const e = this.s.ecran; e.x = e.t = world; e.v = 0; this.body.stale = true; }
  live2d(world) { if (this.world === world) return; this.world = world; this.rest.ecran = world; this.rest.yaw = world ? -YAW : 0; this.boredAt = this.time + rnd(4, 7); this.touched = this.time; this.onworld(world ? '2d' : '3d'); }      // inside, he faces us
  /** He comes out of the old screen; then: the animation to play once he is out. */
  leave(then) { if (this.clip && this.clip.name === 'sort') { if (then) this.after = then; return; } this.begin(this.calm ? 'sort-calme' : 'sort'); this.after = then || null; }

  /* ---------- what a page can ask him ---------- */
  /** Plays an animation of animations.js. If it belongs to the other world, he goes there first. */
  play(name) {
    const c = this.clips[name]; if (!c) throw new Error(`« ${name} » n’est pas une animation. Il existe : ${Object.keys(this.clips).join(', ')}`); this.touched = this.time;
    if (/^entre|^sort/.test(name)) { if (this.only2d) return 0; if (this.away()) this.leave(); else if (name[0] === 'e') this.enter(); return c.length; }      // the same button sends him in and calls him out
    if (c.passe && this.renderer && !this.lost && this.ecran && c.passe === (this.world ? '2d' : '3d')) { this.begin(c.passe === '2d' ? 'regonfle' : 'aplati'); this.after = name; return c.length; }      // he is already there: he goes back first
    if (c.passe || (c.geste && this.world)) { this.begin(name); return c.length; }
    if (!this.only2d) { if (this.away() && !c.screen) { this.leave(name); return c.length; } if (c.screen && !this.world) { if (this.clip && /^entre/.test(this.clip.name)) this.after = name; else this.enter(name); return c.length; } }
    this.begin(name); return c.length;
  }
  begin(name) { this.stop(); this.clip = { ...this.clips[name], at: this.time, i: 0 }; if (this.clip.geste) this.grab = { kind: this.clip.geste, from: this.time, at: new T.Vector3() }; this.onplay(name); }      // nobody holds him yet: a finger that cannot be seen shows how it goes (ghost)
  /** He goes into the old screen; then: what he does once inside. */
  enter(then) { if (!this.ecran || this.world) return; if (this.clip && this.clip.name === 'entre') { if (then) this.after = then; return; } this.begin(this.calm ? 'entre-calme' : 'entre'); this.after = then || null; }
  /** Back to rest. */
  stop() { this.pose = {}; this.grab = null; this.clipFeel = RESSORTS.normal; this.tune(); this.turns = Math.round(this.turns); this.cubes.drop(); this.minois = null; this.air = false; this.rolls = Math.round(this.rolls); this.after = null; this.busyUntil = this.time + 1.5; if (this.clip) { this.clip = null; this.onplay(null); } }
  mood(name) {
    const m = this.moods[name]; this.stop(); this.name = name; this.lifeAt = this.time + 1.2; this.touched = this.time;
    if (m.entree) this.play(m.entree); else if (this.away()) this.leave(); else this.s.squash.v += 3;
  }
  borders(name) { this.borderName = name; this.spitAt = this.time + 0.6; if (name !== 'fixes') for (const e of this.body.E) e.v += rnd(-3, 3); this.body.stale = true; this.touched = this.time; this.busyUntil = this.time + 1; }
  border() { return BORDERS[this.borderName]; }
  feel(name) { this.feelName = name; this.tune(); }
  decor(name) {
    const d = DECORS[name], m = this.shadow.material; this.decorName = name; if (this.light && !this.lost) this.light.use(name); this.skins.lampTint.value.set(...P3.LAMP).multiplyScalar(95 * d.glint);
    m.color.set(d.shadow); m.blending = d.additive ? T.AdditiveBlending : T.NormalBlending; m.userData.alpha = d.shadowAlpha; m.needsUpdate = true;
  }
  /** A little hop, to feel the springs. */
  hop() { this.touched = this.time; this.busyUntil = this.time + 1.5; if (this.away()) { this.leave(); return; } this.s.squash.v += 7; this.jolt(0, 60); }
  /** He was touched, somewhere on his front (in his own units), or by the keyboard. */
  poke(at) {
    this.touched = this.time; this.busyUntil = this.time + 1.5; if (this.away()) { this.leave(); return; }
    const s = this.s; if (!this.clip) { this.minois = 'surpris'; this.minoisEnd = this.time + 0.7; }
    s.squash.v -= 8; this.jolt(0, 45); s.roll.v += rnd(-2.5, 2.5); s.curl.v += rnd(-6, 6);
    if (at) { this.ripples.push({ x: at[0], y: at[1], t0: this.time }); s.lean.v += clamp(-at[0] * 0.25, -3, 3); s.bow.v -= 2.5; }
    this.cubes.pop(8, 1, at);
  }

  /* ---------- the springs ---------- */
  tune() {
    const [k, z] = FEELS[this.feelName], [k2, z2] = this.clipFeel, calm = this.calm, least = this.clipFeel === RESSORTS.normal ? 0.2 : 0;      // with soft springs, his lock of hair would still swing long after the end
    for (const s of this.springs) if (s.feel) { s.k = Math.min(9000, s.k0 * k * k2); s.z = calm ? 1 : Math.min(1, Math.max(least, s.z0 * z * z2)); }
    this.edge.k = 150 * k; this.edge.z = calm ? 1 : Math.min(0.9, 0.26 * z);
  }
  /** What is asked for, in this order: by the animation, by his mood, else his rest. */
  ask(name) { const p = this.pose, m = this.moods[this.name].pose, part = name.indexOf('.'); if (part > 0 && p[name.slice(0, part)] === null) return this.rest[name]; return p[name] !== undefined ? p[name] : m[name] !== undefined && !(part > 0 && name.endsWith('.on')) ? m[name] : this.rest[name]; }
  /** Where a spring is, with its shaking. */
  now(name) { const o = this.osc[name]; return this.s[name].x + (o && Math.abs(o.amp) > 1e-4 ? o.amp * Math.sin(o.a + o.p) : 0); }
  aimAt(name, v, dt, live = 0) {
    const s = this.s[name]; let o = this.osc[name];
    if (Array.isArray(v)) { if (!o) o = this.osc[name] = { amp: 0, a: 0, p: 0 }; if (!o.want && Math.abs(o.amp) < 0.2 * Math.abs(v[1])) o.a = 0; o.want = v[1] * (this.calm && v[2] > 2 ? 0.2 : 1); o.a += TAU * v[2] * dt; o.p = v[3] || 0; o.hz = v[2]; v = v[0]; } else if (o) { o.want = 0; o.a += TAU * o.hz * dt; }
    if (o) o.amp += (o.want - o.amp) * Math.min(1, dt * 14);
    s.t = v + live;
  }
  /** A sudden push: he goes one way, his edges lag behind. */
  jolt(vx, vy) { if (this.calm) { vx *= 0.4; vy *= 0.4; } this.s.x.v += vx; this.s.y.v += vy; const g = -0.045 * this.border().jolt; this.body.kick(vx * g, vy * g); for (const h of this.hands) h.mitt.kick(vx * g * 0.6, vy * g * 0.6); }
  /** One moment of an animation. */
  act(m) {
    if (m.clear) { this.pose = {}; this.clipFeel = RESSORTS.normal; this.tune(); this.rolls = Math.round(this.rolls); this.turns = Math.round(this.turns); }
    for (const k in m.set) { this.pose[k] = m.set[k]; const at = k.indexOf('.'); if (at > 0 && this.pose[k.slice(0, at)] === null) delete this.pose[k.slice(0, at)]; if (m.set[k] === null) for (const n in this.pose) if (n.startsWith(k + '.')) delete this.pose[n]; }
    if (m.feel) { this.clipFeel = m.feel; this.tune(); }
    const o = m.once; if (o.jolt) this.jolt(o.jolt[0], o.jolt[1]); if (o.air) this.air = true; if (o.tour && !this.calm) this.turns += o.tour; if (o.roule) this.rolls += o.roule;
    if (o.coupe) for (const k in o.coupe) { if (k === 'mains') { this.snap = true; continue; } const q = this.s[k]; q.x = q.t = o.coupe[k] + (k === 'yaw' ? YAW + this.turns * TAU : k === 'pitch' ? PITCH : k === 'roll' ? this.rolls * TAU : 0); q.v = 0; if (k === 'x' || k === 'y') this.was[k] = q.x; }
    if (o.pousse) for (const k in o.pousse) this.s[k].v += o.pousse[k]; if (o.minois && this.name !== 'dodo') { this.minois = o.minois[0]; this.minoisEnd = this.time + o.minois[1]; }
    if (o.monde) this.live2d(o.monde === '2d' ? 1 : 0); if (o.bascule) this.flip(o.bascule); for (const [fx, args] of m.fx) fx(this, ...args);
  }
  /** A point of his body at rest: where it is now in the room. */
  onBody(x, y, z) { P0[0] = x; P0[1] = y; P0[2] = z; this.rig.rig(P0); return this.group.localToWorld(V.set(P0[0], P0[1] + SLANT * P0[2], P0[2])); }

  /* ---------- the border ---------- */
  drive(solid, ax, ay, spin, amount, phase) {
    const t = this.time, B = this.border(), live = this.calm ? 0 : 1, a = this.life * 0.33 * B.speed, body = solid === this.body;
    for (const e of solid.E) {
      let target = solid.play * B.wave * live * amount * (0.62 * Math.sin(TAU * (3 * e.u - a) + phase) + 0.38 * Math.sin(TAU * (7 * e.u + a * 0.63) + 1.7 + phase));
      if (body) for (const r of this.ripples) { const ph = (t - r.t0) * 26 - Math.hypot(e.mx - r.x, e.my - r.y); if (ph > 0 && ph < 8) target -= solid.play * 0.9 * Math.sin(ph / 8 * TAU) * Math.exp(-(t - r.t0) * 1.6); }
      e.t = target; e.f = B.jolt * (-0.07 * (ax * e.nx + ay * e.ny) + 0.004 * spin * spin * e.mx * e.nx);          // he is thrown one way: his edges lag behind; he spins: they fly outwards
    }
  }

  /* ---------- one frame ---------- */
  frame(clock) {
    const from = performance.now(), gone = clamp((clock - this.last) / 1000, 0.001, 0.13), real = gone * (this.clip ? this.tempo : 1); let flat = this.flat(); this.last = clock; const t = this.time += real;
    if (this.ecran && !this.clip && !this.drag) { if (!this.world) { if (this.veille && t - this.touched > this.veille) this.enter(); } else if (t > this.boredAt) this.pastime(); }      // nobody has played with him for a while: he goes into the old screen; there, he finds something to do from time to time
    const { s, calm } = this, live = calm ? 0 : 1, m = this.moods[this.name], B = this.border();
    if (this.clip) {                                                  // the animation in progress says its next moment
      const c = this.clip; if (this.grab) { if (this.grab.from !== undefined) this.ghost(t - this.grab.from); if (this.grab && t - c.at > c.hold - 0.01) c.at = t - c.hold + 0.01; }      // as long as the finger holds him, the story waits
      while (this.clip === c && c.i < c.list.length && t - c.at >= c.list[c.i].t) this.act(c.list[c.i++]);
      if (this.clip === c && c.i >= c.list.length) { const then = this.after; this.clip = null; this.after = null; this.busyUntil = t + 1.2; this.boredAt = t + rnd(5, 14); this.onplay(null); if (then) this.play(then); }
      flat = this.flat();                                             // he may just have changed worlds
    }
    const stop = !!this.pose.gel, still = stop || !!this.pose.raide, dt = stop ? 0 : real; if (!still) this.life += real; const l = this.life;      // two clocks: the one of the animation never stops; the one of what he does without thinking (he breathes, he bobs) does when he holds his breath
    // what he does by himself: he blinks, looks around, lets a cube go
    if (still || this.pose['oeilg.on'] || this.pose['oeild.on']) { this.blinkAt = Math.max(this.blinkAt, t + 0.8); if (this.shut) { this.shut = false; s.open.t = 1; } }      // never while an animation is using his eyes
    if (t > this.blinkAt) { s.open.t = 0; this.shut = true; if (t > this.blinkAt + 0.09) { s.open.t = 1; this.shut = false; this.blinkAt = t + rnd(2.2, 5.5); } }
    if (!this.drag && t > this.glanceAt && live && !still) { this.glance = [rnd(-0.8, 0.8), rnd(-0.3, 0.3), t + 0.9]; this.glanceAt = t + rnd(2.5, 6); }
    if (this.glance && t > this.glance[2]) this.glance = null;
    if (B.spit[1] && live && !still && !flat && t > this.spitAt) { const pick = this.body.E[Math.floor(rnd(0, this.body.E.length))]; if (pick.len > 0.9) this.cubes.spit(pick); this.spitAt = t + rnd(B.spit[0], B.spit[1]); }
    if (m.fx && !this.clip && t > this.lifeAt) { P3.FX[m.fx[0]](this, ...(m.fx[2] || [])); this.lifeAt = t + m.fx[1]; }
    while (this.ripples.length && t - this.ripples[0].t0 > 1.6) this.ripples.shift();

    // where the springs should go: what is asked for, plus what his own movement does to him (his head and his skirt trail behind)
    const vx = s.x.v, vy = s.y.v, spin = s.yaw.v, going = !!(this.pose.pas && live), free = live * (1 - Math.min(1, Math.max(0, Math.abs(first(this.ask('squash'))) - 0.4) * 3));
    if (going) this.stride += dt * 9 * (this.pose.pas || 1);
    const face = t < this.minoisEnd && this.minois ? this.moods[this.minois] : m;
    for (const n in BODILY) {
      let more = 0, ask = this.ask(n);
      if (n === 'x' && this.pose.allure) { const v = first(ask); ask = s.x.t + clamp(v - s.x.t, -this.pose.allure * dt, this.pose.allure * dt); } else if (n === 'step' && going) ask = 1.1;      // he walks at his own pace towards where he is going
      if (n === 'yaw') more = YAW + this.turns * TAU + this.dragYaw; else if (n === 'pitch') more = PITCH + this.dragPitch;
      else if (n === 'roll') more = this.rolls * TAU + clamp(-vx * 0.006, -0.25, 0.25);
      else if (n === 'squash') more = free * (Math.sin(l * 2.1 * m.bob + 1) * 0.012 + (going ? Math.sin(this.stride * 2) * 0.03 : 0));
      else if (n === 'lean') more = free * (clamp(-vx * 0.011, -0.35, 0.35) + Math.sin(l * 0.9) * 0.02);
      else if (n === 'nod') more = s.lookY.x * 0.05;
      else if (n === 'twist') more = free * clamp(-spin * 0.03, -0.4, 0.4);
      else if (n === 'tip') more = free * (s.lookX.x * 0.08 + clamp(-vx * 0.012, -0.3, 0.3));
      else if (n === 'sway') more = free * (clamp(-vx * 0.02, -0.55, 0.55) + Math.sin(l * 1.3 + 1) * 0.03);
      else if (n === 'swish') more = free * Math.sin(l * 1.1) * 0.04;
      else if (n === 'flare') more = free * (clamp(-vy * 0.006, -0.2, 0.3) + Math.min(0.16, Math.abs(spin) * 0.015));
      else if (n === 'curl') more = live * (clamp(-vx * 0.02 + vy * 0.012, -0.7, 0.7) + Math.sin(l * 1.7) * 0.05);
      if (this.grab && live) more += n === 'x' ? this.tug[0] * 0.12 : n === 'y' ? this.tug[1] * 0.12 : n === 'tip' ? this.tug[0] * 0.022 : n === 'lean' ? this.tug[0] * 0.012 : n === 'squash' ? clamp(this.tug[1] * 0.014, -0.12, 0.2) : 0;      // the whole of him follows what is pulled
      this.aimAt(n, ask, dt, more);
    }
    for (const n in OTHERS) {
      if (n === 'open') continue; let more = 0;
      if (n === 'lookX') more = this.finger ? this.finger[0] : this.glance ? this.glance[0] : 0; else if (n === 'lookY') more = this.finger ? this.finger[1] : this.glance ? this.glance[1] : 0;
      else if (n === 'cheek') more = face.joues - 1 + (face.yeux === 'heart' && live ? Math.sin(t * 6) * 0.12 : 0);
      this.aimAt(n, n === 'flow' ? first(this.ask(n)) * (0.6 + 0.4 * m.bob) : this.ask(n), dt, more);
    }
    for (const n of EYES) this.aimAt(n, this.ask(n), dt); for (const n of MOUTH) this.aimAt(n, this.ask(n), dt);
    if (this.snap) { this.snap = false; this.pose3d(live, going, 0); for (const h of this.hands) { this.handGoal(h, l, live, going, vx, m.bob, dt); h.here(); } }      // a cut: his hands are there at once too
    for (const h of this.hands) this.handGoal(h, l, live, going, vx, m.bob, dt);
    if (!flat) { this.drive(this.body, s.x.a, s.y.a, spin, 1, 0); this.hands.forEach((h, k) => this.drive(h.mitt, h.x.a, h.y.a, 0, 0.8, 1 + k * 2.1)); }
    const n = Math.ceil(dt * (flat ? 120 : 240)), h = dt / n, { k, z } = this.edge;
    for (let i = 0; i < n; i++) { for (const q of this.springs) q.step(h); if (flat) continue; this.body.step(h, k, z); for (const hd of this.hands) hd.mitt.step(h, k * 1.3, z); }
    for (const q of this.springs) if (Math.abs(q.x - q.t) < 1e-6 && Math.abs(q.v) < 1e-6) { q.x = q.t; q.v = 0; }      // it has arrived: an endless smaller and smaller number costs as much as a movement
    if (this.air && s.y.x < 0.4 && s.y.v < 0) { this.air = false; s.squash.v -= 7; s.flare.v += 5; this.cubes.pop(6, 0.7); }       // he lands: he flattens, his skirt opens, cubes fly
    if (Math.abs(s.yaw.x - s.yaw.t) < 0.01 && this.turns) { s.yaw.x -= this.turns * TAU; s.yaw.t -= this.turns * TAU; this.turns = 0; }
    if (this.rolls && Number.isInteger(this.rolls) && Math.abs(s.roll.x - s.roll.t) < 0.01) { s.roll.x -= this.rolls * TAU; s.roll.t -= this.rolls * TAU; this.rolls = 0; }

    this.pose3d(live, going, dt); this.face.shape(this, face); if (!flat) this.face.show(this);
    const g = this.group.position, own = this.pose; this.cubes.signs = own.ecrit || m.signes || P3.CODE; this.cubes.dye = own.encre || m.teinte || 'lime';
    this.cubes.step(dt, this.now('flow'), this.now('course'), clamp((g.x - this.was.x) / real, -60, 60), clamp((g.y - this.was.y) / real, -60, 60)); this.was.copy(g);
    this.picture(flat); const c = this.count; c[0]++; c[1] += performance.now() - from; c[2] += gone; if (c[2] > 1) { this.stats.images = Math.round(c[0] / c[2]); this.stats.ms = c[1] / c[0]; c.fill(0); }
  }
  /** Something to do inside the old screen: one of the animations made for it, never the same twice in a row. */
  pastime() {
    const all = Object.values(this.clips).filter((c) => c.screen && c.often && c.name !== this.did); if (!all.length || this.calm) { this.boredAt = this.time + 30; return; }
    let k = Math.random() * all.reduce((a, c) => a + c.often, 0); const c = all.find((q) => (k -= q.often) < 0) || all[0]; this.did = c.name; this.begin(c.name);
  }
  /** Draws him: in 3D above the surface of the old screen, in pixels below it. */
  picture(flat) {
    const e = this.s.ecran.x, both = !flat && this.ecran && e > 0.002, r = this.renderer, shown = flat ? '2d' : both ? 'both' : '3d';
    if (shown !== this.shown) { this.shown = shown; this.canvas.style.opacity = flat ? 0 : 1; if (this.ecran) this.ecran.canvas.style.display = shown === '3d' ? 'none' : 'block'; if (r) r.setScissorTest(false); }
    if (flat) { this.ecran.draw(this, null); return; }
    if (!both) { if (r && !this.lost) r.render(this.scene, this.camera); return; }
    const { low, high } = this.ecran, y = e < 0.1 ? mix(low - 1.5, -26, e / 0.1) : e < 0.9 ? mix(-26, 23, (e - 0.1) / 0.8) : mix(23, high + 1.5, (e - 0.9) / 0.1), line = Math.min(this.canvas.clientHeight, this.ecran.draw(this, y) - this.above); if (!r || this.lost) return;
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; r.setScissorTest(false); r.clear(); if (line > 0) { r.setScissor(0, h - line, w, line); r.setScissorTest(true); r.render(this.scene, this.camera); }
  }
  /** Where a hand should go: beside him, or where the animation wants it; it runs there late, and overshoots. */
  handGoal(h, t, live, going, vx, bob, dt) {
    const p = this.pose, m = this.moods[this.name].pose, off = p[h.key] === null, N = CHANNELS[h.key], osc = this.osc, slow = this.calm;
    const get = (n) => { const k = N[n]; let v = off ? undefined : p[k]; if (v === undefined) v = m[k]; return v === undefined ? HAND1[n] : v; };
    const wave = (n, v, i = '') => { if (!Array.isArray(v)) return v; const key = N[n] + i, o = osc[key] || (osc[key] = { a: 0, at: 0 }); if (this.time - o.at > 0.3) o.a = 0; o.at = this.time; o.a += TAU * v[2] * dt;      // a wave always starts from the middle, so that an animation is the same each time
      return v[0] + v[1] * (slow && v[2] > 2 ? 0.2 : 1) * Math.sin(o.a + (v[3] || 0)); };
    const out = get('out'), away = out !== null, rel = get('rel'), x = away ? (rel ? h.home[0] : J.axis) + h.side * wave('out', out) : h.home[0]; let y = away ? wave('up', get('up')) + (rel ? h.home[1] : 0) : h.home[1], z = (away ? wave('front', get('front')) : 0) + h.home[2];
    const fixe = get('fixe'); h.fix += ((fixe ? 1 : 0) - h.fix) * Math.min(1, dt * 24);
    if (!away) y += live * Math.sin(t * 2.1 * bob + (h.side > 0 ? 2.2 : 0.6)) * 0.55;
    if (going && !away) { const a = this.stride + (h.side > 0 ? 0 : Math.PI); y += Math.sin(a) * 1.6; z += Math.cos(a) * 1.2; }
    if (fixe) V.set(away ? h.side * wave('out', out) : h.still.x, away ? y : h.still.y, away ? z - h.home[2] : h.still.z); else if (get('libre')) V.set(x, y, z).applyQuaternion(this.group.quaternion).add(this.group.position); else { this.rig.beside = true; this.onBody(x, y, z); this.rig.beside = false; }
    if (away) h.homeAt = this.time + 0.8; const soft = !away && this.time < h.homeAt ? 0.65 : 0.4; if (h.x.z0 !== soft) { h.x.z0 = h.y.z0 = soft; this.tune(); }      // on its way home it hardly overshoots, or it would dip into his hem
    h.x.t = V.x; h.y.t = V.y; h.z.t = V.z; h.look(get('dir'), get('palm')); h.turn.t = wave('turn', get('turn')) * h.side + (away ? 0 : clamp(-vx * 0.012, -0.5, 0.5));
    h.round.t = get('round'); h.size.t = wave('size', get('size'));
    const glove = h.round.t > 0, len = get('len') || OPEN.len, curl = get('curl') || OPEN.curl, ang = get('ang') || OPEN.ang;
    for (let i = 0; i < 4; i++) { const f = h.fingers[i]; f.len.t = glove ? wave('len', len[i], i) : 0; f.curl.t = wave('curl', curl[i], i); f.ang.t = wave('ang', ang[i], i); }
  }
  /** His body, his hands, his shadow and the camera, where the springs have put them. */
  pose3d(live, going, dt) {
    const { s, group: g, rig } = this, t = this.life, R = rig.R, bob0 = this.moods[this.name].bob, sq = clamp(this.now('squash'), -0.955, 1.6), sy = 1 + sq, sx = sq <= 0.4 ? 1 - sq * 0.5 : 0.8 / (1 + (sq - 0.4) * 0.55), size = Math.max(0.02, this.now('size')), flat = Math.max(0, -sq - 0.3), wide = 1 + this.now('wide');
    for (const n of BENDS) R[n] = this.now(n);
    R.neck = Math.max(-3.2, this.now('neck')); R.glitch = this.now('glitch'); if (R.glitch > 0.02 && this.time > (this.cutAt || 0)) { for (let i = 0; i < 16; i++) rig.cut[i] = Math.random() < 0.5 ? 0 : rnd(-3, 3); this.cutAt = this.time + 0.07; }
    R.crepe = sm(0.5, 0.88, -sq); R.waist = Math.min(0.8, R.waist); R.long = Math.max(-3, R.long); R.stride = this.stride; R.flutter = live * (0.1 + Math.min(0.25, Math.abs(s.x.v) * 0.012)); R.phase = t * 3.1; R.wave = this.time; R.breath = live * Math.sin(t * 1.7 * bob0) * 0.016;
    rig.ready(); this.body.swollen = rig.swollen();
    const calmBob = 1 - sm(0.25, 0.6, Math.abs(sq)), bob = live * calmBob * Math.sin(t * 2.1 * bob0) * 0.7 + (going ? Math.abs(Math.sin(this.stride)) * 0.9 : 0);
    g.position.set(this.now('x'), this.now('y') + bob + Y0 * (1 - sy * size) * this.now('pied'), 0); g.scale.set(size * sx * wide, size * sy, size * (sx + flat * 6)); g.rotation.set(this.now('pitch'), this.now('yaw'), this.now('roll'), 'XYZ'); g.updateMatrixWorld(true);
    this.grip(dt); this.body.group.visible = this.pose.corps !== 0;
    const inside = this.flat(), still = inside || (this.eco && !this.busy() && (this.odd = !this.odd));      // when he only breathes, a small computer rewrites his shape every other picture
    if (!still) { this.body.backs = g.matrixWorld.elements[10] < 0.75 * g.scale.z; this.body.hold(); this.body.refresh(); }
    const small = (1 - 0.35 * flat) * Math.min(1.25, size); for (const h of this.hands) h.place(g.quaternion, mix((1 - clamp(sq, -0.3, 0.4) * 0.2) * small, 1, h.fix), mix((1 + clamp(sq, -0.3, 0.4) * 0.4) * small, 1, h.fix), this.calm, still); if (inside) return;
    const f = this.skins.flood, tint = TINTS[this.ask('teinte')]; if (tint) { f.skin.value.set(...tint[0]); f.rim.value.set(...tint[1]); } const fl = this.now('flood'); f.at.value.set(fl > 0.004 ? mix(Y0 - 1.5, Y1 + 3, fl) : -60, this.time * 5 % TAU);
    const turn = g.rotation.y, thin = Math.min(1.1, (Math.abs(Math.cos(turn)) * wide + 0.13 * Math.abs(Math.sin(turn))) / 0.961);      // seen from the side, or squeezed, he makes less shadow
    const high = clamp((g.position.y + 2) / 30, -0.1, 1), dark = this.now('ombre'), w = 34 * thin * (1 - high * 0.4) * (0.4 + 0.6 * size) * (1 + flat * 0.5) * Math.max(0.05, dark), sh = this.shadow; sh.visible = dark > 0.02; sh.position.x = g.position.x + VIEW.cx; sh.scale.set(w, w * 0.13, 1); sh.material.opacity = Math.min(1, (sh.material.userData.alpha || 0.4) * (1 - high * 0.6) * sm(0.03, 0.25, size) * (this.body.group.visible ? 1 : 0.4) * clamp(0.4 + 0.6 * dark, 0, 1.6));
    const zoom = Math.max(0.3, this.now('zoom')) * (this.ecran ? mix(1, this.ecran.fit, sm(0, 0.3, s.ecran.x)) : 1), shake = calmShake(this), c = this.camera, q = this.time; if (Math.abs(c.zoom - zoom) > 1e-4) { c.zoom = zoom; c.updateProjectionMatrix(); } c.position.x = VIEW.cx + this.now('camx') + shake * Math.sin(q * 71); c.position.y = VIEW.cy + this.now('camy') + shake * Math.cos(q * 57 + 1);
  }
  /** A hand holds the tip of his curl: how far must it be pulled to follow the hand? Let go, it springs back by itself. */
  grip(dt) {
    const k = this.pose.tient, pull = this.grab && this.grab.kind === 'meche', R = this.rig.R, was = this.held || 0; this.held = k || pull ? Math.min(1, was + dt * 14) : 0; if (!k && !pull) return;
    const to = this.group.worldToLocal(pull ? this.reach() : this.inHand(this.hands[k === 'd' ? 1 : 0], 0, 1.7, 0.7)), at = (x, y) => { R.tirex = x; R.tirey = y; P0[0] = 8.3; P0[1] = 13.4; P0[2] = 0; this.rig.rig(P0); return [P0[0], P0[1]]; };
    const [ax, ay] = at(0, 0), [bx, by] = at(1, 0), [cx, cy] = at(0, 1), dx = to.x - ax, dy = to.y - SLANT * to.z - ay, m = bx - ax, n = cx - ax, o = by - ay, p = cy - ay, det = m * p - n * o || 1, want = [(dx * p - n * dy) / det, (m * dy - dx * o) / det];
    ['tirex', 'tirey'].forEach((name, i) => { const s = this.s[name], x = mix(s.x, want[i], this.held); s.v = dt > 0 ? clamp((x - s.x) / dt, -90, 90) : 0; s.x = s.t = x; R[name] = x; });
  }
  /** Where the finger pulls the tip of his curl to. It resists: the further the finger goes, the less it follows. */
  reach() {
    const { x, y } = this.grab.at, R = this.rig.R; R.tirex = R.tirey = 0; const p = this.onBody(8.3, 13.4, 0), dx = x - p.x, dy = y - p.y, far = Math.hypot(dx, dy), k = far > 1e-3 ? 15 * (1 - Math.exp(-far / 15)) / far : 0;
    this.tug[0] = dx * k; this.tug[1] = dy * k; this.tug[2] = Math.min(1, far * k / 11); p.x += dx * k; p.y += dy * k; return p;
  }
  /** Where the tip of his curl is, in the room. */
  tipOf() { return this.onBody(8.3, 13.4, 0); }
  /** The finger that cannot be seen: it takes the curl, pulls it, and lets go. */
  ghost(t) { const k = sm(0.35, 1.1, t); this.grab.at.set(9 + 5.5 * k + 0.7 * Math.sin(t * 5) * k, 14 + 6 * k, 1); if (t > 2.1) this.letGo(); }
  /** The finger lets go of him: the story goes on. */
  letGo() { this.grab = null; const c = this.clip; if (c && c.hold) c.at = Math.min(c.at, this.time - c.hold); }
  /** A point given in the frame of a hand (x: away from the thumb, y: along the fingers, z: out of the palm): where it is in the room. */
  inHand(h, x, y, z) { return V.set(x * h.side, y, z).applyMatrix4(h.group.matrix); }

  /* ---------- framing ---------- */
  aim() {                                                             // puts the three small lamps where the camera sees their shine at the right place on his face
    const rot = new T.Quaternion().setFromEuler(new T.Euler(PITCH, YAW, 0, 'XYZ')), n = new T.Vector3(0, 0, 1).applyQuaternion(rot), eye = W.set(VIEW.cx, VIEW.cy, this.far || 400);
    SHINE.forEach(([x, y], k) => { const p = new T.Vector3(x, y + SLANT * DEPTH / 2, DEPTH / 2).applyQuaternion(rot), v = eye.clone().sub(p).normalize(), r = n.clone().multiplyScalar(2 * n.dot(v)).sub(v); this.skins.lamps.value[k].copy(p).addScaledVector(r, P3.REACH); });
  }
  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight, c = this.camera; if (!w || !h) return;
    if (this.renderer) { this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.eco ? 1.5 : 2)); this.renderer.setSize(w, h, false); }
    const t = Math.tan(T.MathUtils.degToRad(c.fov / 2)), d = this.far = Math.max(VIEW.halfH / t, VIEW.halfW / (t * w / h));
    c.aspect = w / h; c.position.set(VIEW.cx, VIEW.cy, d); c.lookAt(VIEW.cx, VIEW.cy, 0); c.updateProjectionMatrix(); this.aim();
    const hh = d * t, hw = hh * w / h; this.frameBox = { x0: VIEW.cx - hw, x1: VIEW.cx + hw, y0: VIEW.cy - hh, y1: VIEW.cy + hh };      // the edges of the picture, in the room
    if (this.ecran) { const a = this.canvas.getBoundingClientRect(), b = this.ecran.canvas.parentElement.getBoundingClientRect(); this.above = a.top - b.top; this.ecran.size(b.width, b.height, a.left - b.left + w / 2, this.above + h / 2, VIEW, h / (2 * hh)); } this.shown = ''; if (this.time) this.picture(this.flat());      // a canvas whose size has changed is empty: he is drawn again at once
  }

  /* ---------- the finger ---------- */
  touch() {
    const cv = this.canvas, ray = new T.Raycaster(), ndc = new T.Vector2(), inv = new T.Matrix4();
    const aimed = (e) => { const r = cv.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1)); this.camera.updateMatrixWorld(); ray.setFromCamera(ndc, this.camera); return ray.ray; };
    const spot = (e, to) => { const { origin: o, direction: d } = aimed(e), k = (1 - o.z) / d.z; return to.set(o.x + d.x * k, o.y + d.y * k, 1); };      // the point of the room that is under the finger
    const curl = (e) => { const p = spot(e, W); return this.gestes.meche && (!this.clip || this.clip.geste) && Math.hypot(p.x - this.tipOf().x, p.y - V.y) < 5; };
    const where = (e) => {                                            // the point of his front that is under the finger, in his own units
      aimed(e); ray.ray.applyMatrix4(inv.copy(this.group.matrixWorld).invert()); const o = ray.ray.origin, d = ray.ray.direction, k = (DEPTH / 2 - o.z) / d.z;
      return [clamp(o.x + d.x * k, -14, 14), clamp(o.y + d.y * k, -18, 18)];
    };
    cv.addEventListener('pointerdown', (e) => { this.touched = this.time; if (this.drag && this.drag.held) return; if (this.away()) { this.leave(); return; } this.drag = { x: e.clientX, y: e.clientY, yaw: this.dragYaw, pitch: this.dragPitch, moved: false, id: e.pointerId, curl: curl(e) }; try { cv.setPointerCapture(e.pointerId); } catch (err) { /* not everywhere */ } });
    cv.addEventListener('pointermove', (e) => {
      const r = cv.getBoundingClientRect(); this.finger = [clamp(((e.clientX - r.left) / r.width - 0.5) * 2.4, -1, 1), clamp(((e.clientY - r.top) / r.height - 0.45) * 2.4, -1, 1)];
      this.touched = this.time; const d = this.drag; if (!d || (d.held && d.id !== e.pointerId)) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (Math.hypot(dx, dy) > 7) d.moved = true;
      if (d.moved && d.curl) { if (!d.held) { d.held = true; this.begin('meche'); delete this.grab.from; } if (this.grab) spot(e, this.grab.at); return; }
      if (d.moved) { this.dragYaw = d.yaw + dx * 0.011; this.dragPitch = clamp(d.pitch + dy * 0.007, -0.77, 0.63); }
    });
    const release = (e) => {
      const d = this.drag; if (d && d.held && d.id !== e.pointerId) return; this.drag = null; if (d && d.held) { if (this.grab) this.letGo(); if (e.pointerType !== 'mouse') this.finger = null; return; } this.busyUntil = this.time + 1.5; if (e.pointerType !== 'mouse') this.finger = null; if (!d) return;
      if (!d.moved) this.poke(e.type === 'pointerup' ? where(e) : null); this.turns += Math.round(this.dragYaw / TAU); this.dragYaw = 0; this.dragPitch = 0;      // also when he was only touched: another finger may have turned him
    };
    cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release); cv.addEventListener('pointerleave', () => { if (!this.drag) this.finger = null; }); cv.addEventListener('click', (e) => { if (!e.detail) this.poke(null); });      // a click without a finger: a screen reader
    cv.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) this.poke(null); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { this.touched = this.time; if (this.away()) this.leave(); else { this.s.yaw.v += e.key === 'ArrowLeft' ? -6 : 6; this.busyUntil = this.time + 1.5; } } });
  }
}
const calmShake = (p) => (p.calm ? 0 : p.now('shake'));
Object.assign(P3, { Pixel });
})(window.P3, window.THREE);
