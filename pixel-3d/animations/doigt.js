/* doigt: what the finger can do to him, one animation for each gesture of gestes.js. As long as the finger holds him the story waits at "attend"; then it
   goes on. Played by a button, a finger that cannot be seen shows how it goes. */
((P3) => {
'use strict';
const { both, clamp, mix, sm, rnd, J, FACE, Y1, PITCH, YAW, GROUND } = P3, FACING = [PITCH, YAW * 0.6, 0];
const story = (P, name) => (P.clip && P.clip.name === name ? P.time - P.clip.at : 99), out = (b) => { b.on = false; return [0, -40, 0, 0]; };      // where the story is; a cube that has finished
P3.effets({
  /** His curl is let go: the harder it was pulled, the more he shakes. */
  boing: (P) => { const k = 0.35 + 0.65 * P.tug[2], s = P.s; s.squash.v -= 9 * k; s.tip.v -= Math.sign(P.tug[0] || 1) * 5 * k; s.lean.v -= Math.sign(P.tug[0] || 1) * 3 * k; P.pose.jelly = 1.1 * k; if (!P.calm) P.jolt(-P.tug[0] * 2, -P.tug[1] * 2); },
  /** The stolen cube: it is under the finger; let go, it flies into his hand (prend), then he hugs it (serre), and it falls (lache). The times are those of the story. */
  vole: (P, prend = 1.1, serre = 1.9, lache = 3.7) => {
    const w = P.grab && P.grab.what, C = P.cubes, size = Math.max(2.6, (w && w.size) || 0); if (w) C.trail[w.i].age -= 3.8;      // the one that was falling is gone; the next one will come in its turn
    let x = 0, y = 0; const b = C.spawn(null, null, { life: 600, sign: (w && w.sign) || '1', path: () => {
      const t = story(P, 'vole'), h = P.hands[1]; if (t > +lache) { if (b.path) C.free(b); b.v.set(0, 4, 0); return [b.p.x, b.p.y, b.p.z, b.last]; }
      if (P.grab && P.grab.kind === 'vole') { x = P.grab.at.x; y = P.grab.at.y; return [x, y + 0.6, 6, size, FACING]; }
      const a = P.inHand(h, 0, P.world ? 5.6 : 0.6, 2.2), px = a.x, py = a.y, c = P.onBody(FACE.axis, -7.6, 6), k = sm(+prend - 0.2, +prend + 0.15, t), q = sm(+serre, +serre + 0.35, t); return [mix(mix(x, px, k), c.x, q), mix(mix(y + 0.6, py, k) + 5 * k * (1 - k), c.y, q), 7, size * (1 + 0.15 * q), FACING];
    } });
  },
  /** The snow globe: his cubes whirl around him as long as he is shaken, then come down slowly, like snow. One of them comes to rest on his head, and slides off when he leans. */
  neige: (P, n = 34, pose = 2.7, glisse = 4.7) => {
    for (let i = 0; i < +n; i++) {
      const a0 = rnd(0, 6.28), r = rnd(0.72, 1), way = rnd(5, 8) * (i % 2 ? 1 : -1), slow = rnd(4.6, 7.4), wide = rnd(0.8, 2.2), ph = rnd(0, 6), size = rnd(1, 1.9), side = (x) => (Math.abs(x - 1) > 14.5 ? 5 : -8); let t0 = null, x = 0, y = -12, last = 0;
      const b = P.cubes.spawn(null, null, { life: 600, path: (age) => {
        const box = P.frameBox, w = Math.min(18.5, box.x1 - 1.5); if (P.grab && P.grab.kind === 'neige') { const a = a0 + age * way, k = Math.min(1, age / 0.5); x = clamp(1 + Math.cos(a) * w * r * k, box.x0 + 1, box.x1 - 1); y = mix(-13, 1 + Math.sin(a * 1.3 + ph) * 21 * r, k); return [x, y, side(x), size]; }
        if (t0 === null) { t0 = age; last = age; } const t = age - t0; last = age; const fall = slow * (t - 0.6 * (1 - Math.exp(-t / 0.6))), up = 5 * (1 - Math.exp(-t * 2.5)) * r, yy = Math.max(GROUND + size / 2, y + up - fall), down = yy <= GROUND + size / 2 + 0.01; if (story(P, 'neige') > 5.6) return out(b);
        return [x + Math.sin(t * 1.4 + ph) * wide * Math.min(1, t) * (down ? 0 : 1) + (down ? Math.sin(ph) * wide : 0), yy, down ? 5 : side(x), size * (1 - sm(5, 5.6, story(P, 'neige')))];
      } });
    }
    const top = P.cubes.spawn(null, null, { life: 600, sign: '0', path: () => { const t = story(P, 'neige'), h = P.onBody(J.axis - 1.6, Y1 - 1.7, 0), k = sm(1, +pose, t), y = mix(P.frameBox.y1 + 3, h.y + 1.6, k); if (t > +glisse) { P.cubes.free(top); top.v.set(-9, 3, 0); } return [h.x + Math.sin(t * 2) * 2 * (1 - k), y, 1.5, t > 1 ? 3.2 : 0, [PITCH, YAW * 0.6, P.group.rotation.z + P.now('tip') * -0.6]]; } });
  },
  /** Let go like a stone from a slingshot: he flies the other way, and bounces off the edges of the picture. His hands stay where they were. */
  lance: (P, seconds = 1.7) => {
    const [x, y, k] = P.tug, far = Math.hypot(x, y) || 1, v = 26 + 38 * k; for (const h of P.hands) Object.assign(P.pose, { [h.key + '.fixe']: 1, [h.key + '.rel']: 0, [h.key + '.out']: h.side * h.x.x, [h.key + '.up']: h.y.x, [h.key + '.front']: -8 });
    if (!P.calm && k > 0.25) P.carry = P3.fly(P, -x / far * v, -y / far * v, +seconds);
  },
  /** Stretched, and let go: he snaps back, and wobbles. */
  relache: (P) => { const k = 0.4 + 0.6 * P.tug[2]; P.s.wide.v -= 2.5 * k; P.s.squash.v += 2 * k; P.pose.jelly = 0.9 * k; P.cubes.pop(6, 0.8); },
  /** The hand lets go of the finger: he falls where he is. */
  tombe: (P) => {
    const { x0, x1 } = P.frameBox, sol = -6.4; let x = clamp(P.s.x.x, x0 + 12, x1 - 14), y = P.s.y.x, u = clamp(P.s.x.v, -16, 16), v = clamp(P.s.y.v, -20, 12); P.carry = null; P.pose.x = x; if (P.calm) return;
    P.carry = (dt) => {                                               // faster and faster, until the ground
      v -= 170 * dt; y += v * dt; x = clamp(x + u * dt, x0 + 12, x1 - 14); P.pose.x = x; if (y > sol) return { x: [x, u], y: [y, v] };
      P.carry = null; const k = clamp(-v / 60, 0.3, 1); P.s.squash.v -= 9 * k; P.s.flare.v += 6 * k; P.cubes.pop(5, 0.7); P3.FX.poussiere(P, 8); return { x: [x, u * 0.4], y: [sol, 0] };
    };
  },
  /** The finger lets go of the line between the two worlds: it goes to the nearest edge, and he lives in the world that is left. */
  bord: (P) => {
    if (P.front === null) return; const { low, high } = P.ecran, { y0, y1 } = P.frameBox, from = P.front, up = from > (y0 + y1) / 2, to = up ? high + 1.5 : low - 1.5, time = 0.25 + 0.3 * Math.abs(to - from) / (high - low); let t = 0;
    P.carry = (dt) => { t += dt; const k = Math.min(1, t / time); P.front = mix(from, to, k * k * (3 - 2 * k)); if (k === 1) { P.carry = P.front = null; P.flip(up ? '2d' : '3d'); } return null; };
  },
});
P3.animations({
  /** Somebody pulls his curl: he squints at it. Let go: boing! All of him wobbles, and he steadies his head with both hands. */
  meche: { nom: 'Mèche', groupe: 'doigt', geste: 'meche', attend: 0.5, temps: [
    [0, '~vif', 'face', { yeux: { w: 2.2, h: 4.2, dx: -1.3, dy: 0.9 }, lookX: 0.6, lookY: -1, bouche: 'ronde' }, both({ de: [0.6, 4, 1], doigts: 'ecartee' })],
    [0.5, '~elastique', { fx: 'boing', lookX: 0, lookY: 0 }, 'yeux:serres', 'bouche:tremble'],
    [0.85, '~vif', 'mains:tete+ouverte', { mains: { front: 4, size: 1.25 } }],
    [1.25, '~normal', { jelly: 0.25 }], [1.6, { jelly: 0 }, 'yeux:normaux', 'bouche:coin', { lookY: -1 }],      // is it still there?
    [2.2, 'visage:doux', { lookY: 0 }, 'mains:repos'],
    [2.9, null]] },
  /** Somebody takes one of his cubes. Hey! He holds out his hand. He gets it back, and hugs it. */
  vole: { nom: 'Cube volé', groupe: 'doigt', geste: 'vole', attend: 0.8, souple: 1, temps: [
    [0, '~vif', 'face', 'fx:vole', 'yeux:grands', 'bouche:ronde', { squash: 0.1, y: 1.2, nod: 0.08 }], [0.24, '~normal', { squash: -0.04, y: 0 }], [0.42, { squash: 0 }],
    [0.55, { lookX: 0.8 }], [0.68, 'visage:mefiant', { lean: 0.1, x: 0.8, nod: 0 }, 'g:hanches+poing'], [0.76, { d: { la: [13.6, -5, 6], vers: [0.35, 1, 0], palm: 'avant', doigts: 'ouverte', size: 1.4, up: [-5, 0.7, 1.5] } }],      // give it back, he says, with the hand
    [0.98, '~vif', { d: { up: -7, turn: 0.1 }, squash: -0.05 }], [1.2, { d: { doigts: 'griffe', up: -4, turn: 0 }, squash: 0.06 }, 'yeux:normaux', 'bouche:sourire', { lean: 0, x: 0, lookX: 0 }], [1.4, { squash: 0 }],      // his hand goes down with the weight of it
    [1.72, '~normal', { squash: 0.05, nod: -0.06 }], [1.86, 'yeux:heureux', both({ at: [5.6, -9, 6], vers: [-0.5, 1, 0], palm: 'arriere', doigts: 'molle', size: 1.15 }), { squash: -0.09, nod: 0.12, round: 0.12, rougir: 1 }],      // he hugs it, with all of him
    [2.2, { squash: -0.04, roll: [0, 0.07, 0.8], lean: [0, 0.05, 0.8, -0.8] }],
    [3.3, { roll: 0, lean: 0, round: 0, rougir: 0, nod: 0.05 }], [3.48, '~vif', { squash: -0.12, mains: { up: -10.6 } }], [3.64, 'visage:doux', { squash: 0.07, nod: 0 }, both({ at: [9.5, -7.4, 6], vers: [0.8, 0.7, 0], palm: 'avant', doigts: 'ouverte' })], [3.86, '~normal', { squash: 0 }],      // off you go
    [4.3, 'mains:repos'], [5.1, null]] },
  /** The screen is a snow globe: shaken, his cubes fly everywhere, then come down slowly. He does not move any more. One lands on his head. */
  neige: { nom: 'Neige', groupe: 'doigt', geste: 'neige', attend: 0.3, souple: 1, temps: [
    [0, '~vif', 'face', 'fx:neige', { flow: -8 }, 'yeux:serres', 'bouche:tremble', both({ de: [0.6, 3, 1], doigts: 'ecartee' })],
    [0.35, '~normal', 'yeux:grands', 'bouche:ronde', { lookY: -1.4, jelly: 0.2, squash: -0.05 }], [0.5, { nod: -0.14, squash: 0 }], [0.9, { jelly: 0 }], [1, 'g:repos'], [1.12, 'd:repos'],
    [1.3, 'yeux:normaux', 'bouche:sourire', { lookY: -1.4, yeux: { dy: 0.8 }, lookX: [0, 0.8, 0.42], lean: [0, 0.035, 0.42, -0.9] }],      // he follows one of them with his eyes, from one side to the other
    [2.4, { lookX: 0, lean: 0 }], [2.65, { squash: -0.09, nod: 0.04 }, 'bouche:serree', { oeilg: { dx: -0.8 }, oeild: { dx: -0.8 }, yeux: { dy: 1 } }], [2.83, { squash: 0.03 }], [3.05, { squash: 0, nod: 0 }],      // poc. He squints at it
    [3.6, 'bouche:coin'], [4, { tip: 0.07, lean: 0.03 }], [4.35, '~lourd', { tip: -0.32, lean: -0.16, lookX: -0.8 }, 'yeux:normaux'],
    [4.86, '~normal', { tip: 0.05, lean: 0.03 }], [5.1, { tip: 0, lean: 0, lookX: 0, lookY: 0, flow: 1.6 }, 'visage:doux'],
    [6, null]] },
  /** Pulled far and let go, like a stone from a slingshot. He bounces off the edges. His hands arrive late. He tidies his hair, and he is offended. */
  lance: { nom: 'Fronde', groupe: 'doigt', geste: 'lance', attend: 0.5, souple: 1, temps: [
    [0, '~vif', 'face', 'yeux:grands', 'bouche:tremble', { flow: -6 }, both({ de: [1, 5, 1], doigts: 'ecartee' })],
    [0.5, '~normal', 'yeux:serres', 'bouche:ronde', { size: 0.7 }, 'fx:lance:1.7'],
    [2.25, { size: 1, lean: [0, 0.09, 1.3], tip: [0, 0.06, 1.3, -0.9] }, 'yeux:petits', 'bouche:serree'], [2.7, '~vif', 'yeux:normaux', { lookX: -0.8, lean: 0, tip: 0 }], [2.84, 'g:repos'], [3.02, 'd:repos', { lookX: 0.8 }], [3.12, { squash: -0.05 }],      // here they come, one after the other
    [3.3, '~normal', { lookX: 0, squash: 0 }], [3.44, { curl: 0.35, tip: 0.1, d: { la: [11.5, 14.4, 4], vers: [-0.8, 0.5, 0], palm: 'arriere', doigts: 'molle', size: 1.2 } }, 'yeux:fermes'],
    [3.82, { curl: -0.1, tip: 0.02, d: { la: [13.6, 12, 4], turn: 0.25 } }], [4.08, { curl: 0.4, tip: 0.1, d: { la: [11, 14.8, 4], turn: -0.1 } }], [4.4, { curl: -0.05, tip: 0, d: { la: [13.8, 11.6, 4], turn: 0.25 } }],      // he smooths his hair back, twice
    [4.72, '~vif', { squash: 0.05 }], [4.84, '~normal', { squash: -0.03, curl: 0, yaw: -0.15, lookX: -1.5, nod: -0.12, lean: -0.05 }, 'mains:hanches+poing', 'visage:mefiant', { bouche: 'bouh' }], [5.1, { squash: 0 }],
    [5.8, 'visage:doux', { nod: 0, lookX: 0, yaw: 0.2, lean: 0 }, 'mains:repos'], [6.4, null]] },
  /** Two fingers stretch him like dough. Let go, he snaps back; his eyes go on wobbling. */
  etirement: { nom: 'Étirement', groupe: 'doigt', geste: 'etirement', attend: 0.4, souple: 1, temps: [
    [0, '~normal', 'face', 'yeux:grands', 'bouche:coin', both({ de: [0.4, 2, 1], doigts: 'ecartee' })],
    [0.4, '~normal', 'fx:relache', 'bouche:tremble', { yeux: { w: [2.6, 0.7, 5.5], h: [4, 0.7, 5.5, 1.6] } }],
    [0.95, '~vif', { jelly: 0.12, lookX: -1 }, { g: { at: [12.6, -1.5, 4], vers: [-0.5, 1, 0], palm: 'arriere', doigts: 'ouverte', size: 1.2 } }], [1.15, { g: { up: -4.6, out: 11.6 }, lean: -0.05, pousse: { wide: -0.8 } }],      // is this side still there?
    [1.42, { lookX: 1, d: { at: [12.6, -1.5, 4], vers: [-0.5, 1, 0], palm: 'arriere', doigts: 'ouverte', size: 1.2 } }], [1.62, { d: { up: -4.6, out: 11.6 }, lean: 0.05, pousse: { wide: -0.8 } }],      // and the other one?
    [1.9, '~normal', 'yeux:normaux', 'bouche:coin', { jelly: 0, lookX: 0, lean: 0, squash: 0.04 }], [2.12, { squash: -0.03 }], [2.35, { squash: 0 }],
    [2.6, 'visage:doux', 'g:repos'], [2.74, 'd:repos'], [3.5, null]] },
  /** The finger stays beside him: he takes hold of it, and hangs from it. He swings, and likes it. Let go, he falls, and walks back to his place. */
  suspendu: { nom: 'Suspendu', groupe: 'doigt', geste: 'suspendu', attend: 0.6, souple: 1, temps: [
    [0, '~vif', 'face', 'yeux:grands', 'bouche:coin', { size: 0.8 }],
    [0.6, '~normal', 'fx:tombe', 'yeux:grands', 'bouche:ronde', { roll: 0, y: -6.4 }, both({ de: [1, 6, 1], doigts: 'ecartee', size: 1 })],
    [1.02, '~vif', { squash: -0.22, flare: 0.2 }, 'yeux:serres', 'bouche:serree', both({ de: [2.4, -3, 1] })], [1.3, '~normal', { squash: 0.05, flare: 0 }], [1.5, { squash: 0 }],
    [1.62, 'yeux:petits', { lean: [0, 0.1, 1.6], tip: [0, 0.06, 1.6, -0.9] }, 'mains:repos'],      // he shakes his head
    [2.2, '~vif', 'yeux:normaux', 'bouche:sourire', { lean: 0, tip: 0, squash: -0.1 }], [2.36, '~normal', { squash: 0, size: 1, y: -3, x: 0, allure: 11, pas: 1 }],
    [3.5, { pas: 0, squash: -0.12 }], [3.66, 'visage:joie', { y: 1.4, squash: 0.08 }, { d: { la: [14, 6, 4], vers: 'haut', palm: 'avant', doigts: 'ouverte', size: 1.2 } }], [3.9, { y: 0, squash: 0, d: { turn: [0, 0.4, 2] } }],      // again!
    [4.9, null]] },
  /** The finger pulls the line between the two worlds: above it he is in 3D, below it he is drawn. */
  frontiere: { nom: 'Frontière', groupe: 'doigt', geste: 'frontiere', passe: 'autre', attend: 0.3, souple: 1, temps: [
    [0, '~vif', 'face', 'yeux:grands', 'bouche:coin', { squash: 0.05 }],
    [0.3, 'fx:bord', { squash: 0.07 }], [0.62, '~vif', { squash: -0.1, lookY: 0 }], [0.8, '~normal', { squash: 0.03 }], [0.96, { squash: 0, lookY: 0.8 }, 'bouche:sourire', { g: { at: [6.8, -7.4, 5], vers: [-0.6, 1, 0], palm: 'arriere', doigts: 'ouverte' } }],      // so that is how I am now: one hand...
    [1.12, { lookX: -0.7, nod: 0.08 }, { d: { at: [6.8, -8.4, 5], vers: [-0.6, 1, 0], palm: 'arriere', doigts: 'ouverte' } }], [1.55, { lookX: 0.7, g: { turn: 0.2, up: -8.8 }, d: { up: -7, turn: -0.1 } }],      // ... then the other
    [2.05, 'visage:doux', { lookX: 0, lookY: 0, nod: 0 }, 'g:repos'], [2.18, 'd:repos'], [2.95, null]] },
});
})(window.P3);
