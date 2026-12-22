/* corps.js: his drawing (measured on the reference picture), his skin, and everything his body can do:
   bend, twist, swell, stretch, sink. At rest every number of the rig is 0 and he has exactly the shape of the picture. */
((P3, T) => {
'use strict';
const { clamp, sm } = P3;

/* ---------- the drawing: measured on the reference picture ----------
   One unit of the scene is one "pixel" of the character (25 pixels of the picture). The picture shows him turned by 25 degrees
   and seen a little from below, through a long lens: its upright lines are exactly upright. His outline and his hands were
   measured corner by corner on the picture, then carried back onto his front through the camera of this page, so that at
   rest every corner lands where the picture shows it. Clockwise from the top of his head, right angles only. */
const pairs = (flat) => { const out = []; for (let i = 0; i < flat.length; i += 2) out.push([flat[i], flat[i + 1]]); return out; };
const BODY = pairs([
  1.124,15.668, 5.072,15.668, 5.072,14.387, 8.506,14.387, 8.506,12.678, 7.595,12.678, 7.595,12.032, 4.109,12.032, 4.109,10.457, 6.508,10.457, 6.508,9.05, 8.156,9.05, 8.156,7.704, 9.409,7.704,      // the top of his head, the curl, then his right side
  9.409,5.501, 10.356,5.501, 10.356,3.231, 11.129,3.231, 11.129,0.313, 10.223,0.313, 10.223,-2.668, 8.668,-2.668, 8.668,-4.798, 9.788,-4.798, 9.788,-7.529, 10.948,-7.529, 10.948,-9.229, 12.018,-9.229, 12.018,-12.296,
  9.266,-12.296, 9.266,-13.476, 8.056,-13.476, 8.056,-14.542, 5.106,-14.542, 5.106,-13.316, 4.06,-13.316, 4.06,-12.322, 1.609,-12.322, 1.609,-13.274, 0.73,-13.274, 0.73,-14.429, -0.327,-14.429, -0.327,-15.628,      // the hem: three lobes, and two notches the cubes come out of
  -3.337,-15.628, -3.337,-14.433, -4.761,-14.433, -4.761,-12.549, -5.654,-12.549, -5.654,-11.623, -8.163,-11.623, -8.163,-12.545, -9.196,-12.545, -9.196,-13.712, -11.409,-13.712, -11.409,-12.419, -12.545,-12.419,
  -12.545,-8.982, -11.37,-8.982, -11.37,-7.171, -10.151,-7.171, -10.151,-4.315, -8.981,-4.315, -8.981,-2.092, -10.474,-2.092, -10.474,0.798, -11.518,0.798, -11.518,3.675, -10.752,3.675, -10.752,6.245, -9.579,6.245,      // his left side, back up to the top
  -9.579,8.399, -8.273,8.399, -8.273,10.542, -6.701,10.542, -6.701,11.812, -4.107,11.812, -4.107,12.932, -1.041,12.932, -1.041,14.412, 1.124,14.412,
]);
const HANDS = [
  [-12.413,-3.902, -11.504,-3.902, -11.504,-6.41, -12.59,-6.41, -12.59,-7.69, -15.551,-7.69, -15.551,-6.863, -16.607,-6.863, -16.607,-4.668, -15.511,-4.668, -15.511,-3.189, -12.413,-3.189],
  [15.865,-4.265, 16.838,-4.265, 16.838,-6.691, 15.987,-6.691, 15.987,-8.007, 12.835,-8.007, 12.835,-7.206, 11.723,-7.206, 11.723,-4.69, 12.796,-4.69, 12.796,-3.614, 15.865,-3.614],
].map((flat) => {                                                     // each hand around its own middle, and where that middle is
  const pts = pairs(flat), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  return { home: [cx, cy], outline: pts.map(([x, y]) => [x - cx, y - cy]) };
});
// What is drawn on his front (eyes, mouth, text) was measured in pixels of the picture too: these two turn a pixel into his units.
const REF = { cx: 585.13, cy: 588.43, cell: 25, wide: 1.1, tall: 0.997 };
const ux = (x) => (x - REF.cx) / REF.cell * REF.wide, uy = (y) => (REF.cy - y) / REF.cell * REF.tall;
const DEPTH = 2.8, BEVEL = 0.6, HAND = 2.6;                           // how thick he is, from front to back, how round his edges are, and how thick his hands are
const FACE = { axis: ux(591), eyeDX: 4.81, eyeY: uy(503.5), eyeW: 1.85, eyeH: 3.66, mouthY: uy(560.5), cheekDX: 6.45, cheekY: uy(578) };
const EMIT = [                                                        // where a cube comes out of the hem: x, y, size, sideways drift
  [ux(434), uy(880), 1.9, -0.15], [ux(654), uy(897), 1.9, 0.12], [ux(548), uy(980), 2.4, 0], [ux(826), uy(896), 1.8, 0.7],
];

const YAW = -0.436, PITCH = -0.034;                                   // how the picture shows him: turned to his right on his own axis, then seen a little from below
const SLANT = 0.15;                                                   // his thickness does not go straight back but a little downwards: that is how the picture shows the underside of every step
const xs = BODY.map((p) => p[0]), ys = BODY.map((p) => p[1]), Y0 = Math.min(...ys), Y1 = Math.max(...ys);
const BOX = { x0: Math.min(...xs) - 0.5, y0: Y0 - 0.5, w: Math.max(...xs) - Math.min(...xs) + 1, h: Y1 - Y0 + 1 };      // the sheet his face is drawn on
const LIT = [0, 0.41, 0.69, 0.75, 0.1];                               // the shine of the rounded edge, ring after ring: none next to the face (the light drawn on his front takes over), most on the crest, almost none on the side

/* ---------- his skin ----------
   A deep green under a clear varnish; the light comes from the photographs of lumiere.js. The rounded edges shine by themselves (as light does through
   the rim of a sweet): each point says how much. In the picture the light comes from the left, from above and from below: the edges turned that way
   shine most, those turned to the right least. */
const TINTS = {                                                       // the colours that can rise in him: his skin, then the light of his edges
  rouge: [[0.5, 0.012, 0.008], [1, 0.16, 0.06]], lime: [[0.42, 0.8, 0.02], [0.7, 1, 0.1]], rose: [[0.72, 0.1, 0.24], [1, 0.4, 0.6]], bleu: [[0.012, 0.13, 0.42], [0.16, 0.6, 1]], pale: [[0.34, 0.5, 0.41], [0.62, 0.95, 0.78]], or: [[0.62, 0.33, 0.02], [1, 0.78, 0.22]], nuit: [[0.004, 0.02, 0.012], [0.02, 0.22, 0.09]],
};
const GREEN = 0x06853c;
const SKIN_V = 'attribute vec2 rim;\nattribute float shade, high;\nuniform vec2 floodAt;\nvarying vec2 vRim;\nvarying float vShade, vFlood;';
const SKIN_P = 'vRim = rim; vShade = shade; vFlood = floodAt.x - high + 0.45 * sin(position.x * 0.8 + floodAt.y);';                       // a colour rises in him, with a wavy surface
const SKIN_F = 'uniform vec3 skin, rimTint, floodSkin, floodRim;\nuniform float mute;\nvarying vec2 vRim;\nvarying float vShade, vFlood;';
const SKIN = 'float flood = smoothstep(-0.35, 0.35, vFlood); vec3 shine = mix(rimTint, floodRim, flood); colour = mix(skin, floodSkin, flood) * vShade;';
const EDGES = [                                                       // how much an edge shines, from the way it faces on the screen (measured on the four sides of the picture)
  'float lit = max(max(smoothstep(0.45, 0.7, -n.x), smoothstep(0.2, 0.42, n.y)), max(smoothstep(0.2, 0.75, -n.y), 0.05 + 0.35 * smoothstep(0.0, 0.7, n.x) * smoothstep(0.35, 0.7, n.z)));',
  'glow = shine * (vRim.x * lit + vRim.y);'].join('\n  ');
const ROUND = [                                                       // the same light on something round (his gloves): it shines where the surface turns away from us
  'float turn = 1.0 - clamp(n.z, 0.0, 1.0);',
  'float lit = max(max(smoothstep(0.1, 0.75, -n.x), smoothstep(0.05, 0.7, n.y)), max(0.75 * smoothstep(0.2, 0.8, -n.y), 0.22 + 0.2 * smoothstep(0.0, 0.8, n.x)));',
  'glow = shine * (0.045 + (0.07 * turn + 0.62 * pow(turn, 2.4)) * lit) * vShade;'].join('\n  ');
const HALO = 'float h = texture2D(halo, vAt2).r; glow += shine * h * h; dull = 1.0 - 0.92 * smoothstep(0.0, 0.28, -n.y) * (1.0 - smoothstep(0.0, 0.25, vRim.x));';      // the light of his edges runs into his front; and when his belly swells, the lime light from below must not leave a stain on it
const PLAIN = [                                                       // something flat is a mirror: turned towards a lamp, the whole of his front would become a grey or a white sheet. So where it is flat it does not reflect the lamps; where it swells it does, and shines like a balloon
  'float swell = length(fwidth(n)) / max(length(fwidth(vRest)), 0.0001), lamps3 = max(max(smoothstep(0.5, 0.72, -n.x), smoothstep(0.16, 0.24, n.x)), smoothstep(0.16, 0.3, n.y));',
  'dull *= 1.0 - 0.95 * lamps3 * (1.0 - smoothstep(0.03, 0.09, swell)) * (1.0 - smoothstep(0.0, 0.25, vRim.x));'].join('\n  ');
const MUTE = 'dull *= 1.0 - 0.92 * mute * smoothstep(0.5, 0.75, -n.x) * (1.0 - smoothstep(0.0, 0.25, vRim.x));';      // the same for his hands and his sides, when he is turned far to the left (mute: how far)
const FACE_F = 'uniform sampler2D halo, face;\nuniform vec4 spot[5], tile[5], gleam[5];\nuniform vec3 lamps[3], lampTint;\nvarying vec2 vAt2, vRest;\nvarying vec3 vWorld;';
const FACE_V = 'uniform vec4 sheet;\nvarying vec2 vAt2, vRest;\nvarying vec3 vWorld;', FACE_P = 'vAt2 = uv; vRest = sheet.xy + uv * sheet.zw; vWorld = (modelMatrix * vec4(pos, 1.0)).xyz;';
const FACE_P5 = [                                                     // his cheeks, his mouth, his eyes: five small drawings laid on his front (visage.js), sharp at any size, each with a soft glow around what is lit
  'vec2 wide = fwidth(vRest);',
  'for (int k = 0; k < 5; k++) {',
  '  vec2 p = (vRest - spot[k].xy) * spot[k].zw, size = tile[k].zw;',
  '  if (p.x > -1.5 && p.y > -1.5 && p.x < size.x + 1.5 && p.y < size.y + 1.5) {',
  '    vec2 s = p - 0.5, i = floor(s); vec4 ink = textureLod(face, (tile[k].xy + i + 0.5 + clamp((s - i - 0.5) / (wide * spot[k].zw) + 0.5, 0.0, 1.0)) * vec2(0.015625, 0.0078125), 0.0);',
  '    if (gleam[k].w > 0.0) { vec2 d = (abs(p - size * 0.5) - size * 0.5) / spot[k].zw + gleam[k].w; ink *= clamp(0.5 - (length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - gleam[k].w) / wide.x, 0.0, 1.0); }',
  '    float g = textureLod(face, (tile[k].xy + p) * vec2(0.015625, 0.0078125) + vec2(0.0, 0.5), 0.0).r, full = min(1.0, max(ink.a, max(ink.r, ink.g) * 1.03));',
  '    glow = mix(glow + gleam[k].rgb * g * g, ink.rgb, full); colour *= 1.0 - ink.a; dull *= 1.0 - 0.75 * ink.a;',
  '  }',
  '}'].join('\n  ');
const LAMPS = [                                                       // three small lamps close to him lay the long soft shine on the top left of his face
  'vec3 v = normalize(cameraPosition - vWorld); float lamp = 0.0, gloss = 0.0;',
  'for (int k = 0; k < 3; k++) { vec3 l = lamps[k] - vWorld; float d = dot(l, l); l *= inversesqrt(d); float nl = dot(n, l), nh = dot(n, normalize(l + v)), q = 1.0 - nh * nh * 0.99895; if (nl > 0.0) { lamp += nl / d; gloss += 0.00105 / (q * q * d); } }',
  'glow += colour * lampTint * lamp * 0.3183; more = lampTint * gloss * 0.003183 / max(n.z, 0.1) * dull;'].join('\n  ');
/** His three skins: his front (the face is drawn on it), the rest of him and his pixel hands, his round gloves. face: the uniforms of visage.js. flood: the colour that rises in him. */
function makeSkins(face) {
  const lin = (hex) => { const c = new T.Color(hex); return new T.Vector3(c.r, c.g, c.b); }, v3 = (x, y, z) => ({ value: new T.Vector3(x, y, z) });
  const flood = { skin: v3(0, 0, 0), rim: v3(0, 0, 0), at: { value: new T.Vector2(-60, 0) } }, lamps = { value: [0, 1, 2].map(() => new T.Vector3()) }, lampTint = v3(0, 0, 0), mute = { value: 0 };
  const own = { skin: { value: lin(GREEN) }, rimTint: v3(0.06, 1, 0.18), floodSkin: flood.skin, floodRim: flood.rim, floodAt: flood.at, mute };
  return {
    flood, lamps, lampTint, mute,
    front: P3.matter('front', { vertex: SKIN_V + '\n' + FACE_V, place: SKIN_P + FACE_P, fragment: SKIN_F + '\n' + FACE_F, paint: [SKIN, EDGES, HALO, PLAIN, FACE_P5, LAMPS].join('\n  '), uniforms: { ...own, ...face, lamps, lampTint, sheet: { value: new T.Vector4(BOX.x0, BOX.y0, BOX.w, BOX.h) } } }),
    skin: P3.matter('peau', { vertex: SKIN_V, place: SKIN_P, fragment: SKIN_F, paint: [SKIN, EDGES, MUTE].join('\n  '), uniforms: own }),
    glove: P3.matter('peau', { vertex: SKIN_V.replace('attribute vec2 rim;', '').replace('varying vec2 vRim;', ''), place: SKIN_P.replace('vRim = rim;', ''), fragment: SKIN_F.replace('varying vec2 vRim;', ''), paint: SKIN + '\n  ' + ROUND, uniforms: own }),
  };
}

/* ---------- what his body can do ----------
   The points of his body go through this on every frame. First the volumes (his chest swells, his head shrinks, his neck stretches...),
   then the bends. A bend follows an arc of circle, so nothing is stretched: his back leans and bows from the hips, the tip of his head from
   above the eyes, his skirt swings from under the belly, the curl turns on its root, and the lobes of the hem lift one after the other when he walks.
   His eyes, his mouth, his hands and his cubes go through the same function: whatever he does, they stay in place on him. */
const J = { hip: uy(700), tip: uy(430), skirt: uy(800), breath: uy(720), root: [ux(708), uy(262)], axis: ux(591), chest: -5.6, belly: -8.8, waist: -7.2, neck: -3.6, lobes: [-8.9, -1.7, 7.4] };
const NUMBERS = [                                                     // every number of the rig, all 0 at rest
  'lean', 'bow', 'twist', 'tip', 'nod', 'sway', 'swish', 'flare', 'step', 'lobeg', 'lobec', 'lobed',                   // the bends (angles, in radians; flare and step in units), and the three lobes of his hem (left, middle, right): + is longer, in units
  'curl', 'meche', 'tirex', 'tirey', 'prop',                                                                           // the curl on his head: its angle, how much longer it is (1 = twice), how far its tip is pulled (units), and how it turns, like a blade
  'chest', 'belly', 'cheeks', 'round', 'waist', 'head', 'neck', 'long', 'pend', 'jaw', 'jelly', 'glitch',              // the volumes (1 = the full cartoon effect; in units: neck, long: his trunk grows and lifts his head, pend: it grows and lets his hem down)
  'crepe', 'bosse', 'bossex', 'bossey',                                                                                         // crepe 1: flattened on the floor, his steps line up into a round pancake; a bump that can be anywhere on him: how big, and where
  'stride', 'flutter', 'phase', 'wave', 'breath',                                                                      // what never stops: the walk, the shiver of the hem, his breath
];
const VOLUMES = ['chest', 'belly', 'cheeks', 'round', 'waist', 'head', 'neck', 'long', 'pend', 'jaw', 'bosse', 'crepe'];
const EDGE = [-1, 1].map((s) => Array.from({ length: 64 }, (_, i) => {   // how far his outline is from his axis, on each side, at every height
  const y = Y0 + (i + 0.5) / 64 * (Y1 - Y0); let far = 1; BODY.forEach(([x0, y0], k) => { const [x1, y1] = BODY[(k + 1) % BODY.length]; if (x0 === x1 && y > Math.min(y0, y1) && y < Math.max(y0, y1)) far = Math.max(far, s * (x0 - J.axis)); }); return far; }));
/* Each point of him keeps a few numbers that never change, because they depend only on where it is at rest: how far it is inside his chest, how close to his
   hem... They are computed once: on a small computer that is most of the work saved. */
const KN = 17;                                                        // front, low (his skirt), breath, the curl (its height, then itself), twist, chest, belly, cheeks, balloon, head, neck, long, rise of the chest, the three lobes
function weigh(x, y, z, w, k) {
  const u = x - J.axis, v = Math.abs(u) - 6.7, c = y - J.chest, b = y - J.belly, q = y + 0.4, a = y - J.breath, bulge = (r) => (r > 0 ? r * Math.sqrt(r) : 0);
  w[k] = clamp(0.5 + z / DEPTH, 0, 1);                                // 1 on his front (and on what is before it), 0 on his back
  w[k + 1] = clamp((J.skirt - y) / (J.skirt - Y0), 0, 1.2); w[k + 2] = Math.exp(-a * a / 40);
  const up = sm(uy(302), uy(284), y); w[k + 3] = up; w[k + 4] = sm(ux(698), ux(745), x) * up; w[k + 5] = sm(J.hip, Y1, y);
  w[k + 6] = bulge(1 - u * u / 106 - c * c / (c > 0 ? 33 : 40)); w[k + 7] = bulge(1 - u * u / 112 - b * b / 34); w[k + 8] = bulge(1 - v * v / 15 - q * q / 13);
  { const r = Math.max(0, 1 - u * u / 190 - y * y / 285); w[k + 9] = Math.sqrt(r) * (0.35 + 0.65 * Math.sqrt(r)) * 9.5; }
  w[k + 10] = sm(-5.5, 1, y); w[k + 11] = sm(-7, -1, y); w[k + 12] = sm(-11.5, -4.5, y); w[k + 13] = sm(-12, -1.5, y);
  const hem = y < -10.4 ? sm(-10.4, -13.4, y) : 0; for (let i = 0; i < 3; i++) { const d = (x - J.lobes[i]) / 3.5; w[k + 14 + i] = hem ? hem * Math.exp(-d * d * d * d) : 0; }
}
function makeRig() {
  const R = {}; for (const n of NUMBERS) R[n] = 0;
  const hinge = new Float64Array(3), tall = new Float64Array(3), kbend = new Float64Array(6);
  const cut = new Float32Array(16);                                   // when he bugs: how far each slice of him is shifted
  const lift = (y) => {                                               // how the volumes move a point up or down
    let v = y;
    if (R.head) v = y + (y - J.neck) * R.head * sm(-5.5, 1, y);
    if (R.neck) v += R.neck * sm(-7, -1, y);
    if (R.long || R.pend) v += (R.long + R.pend) * sm(-11.5, -4.5, y) - R.pend;
    if (R.chest > 0) v += R.chest * 2.3 * sm(-12, -1.5, y);
    if (R.jaw) v -= R.jaw * Math.min(9, Math.max(0, FACE.mouthY - y));
    return v;
  };
  const H = { tip: J.tip, hip: J.hip, skirt: J.skirt, top: Y1, foot: Y0, root: J.root[1] };
  /** To call once per frame, when the numbers have changed: where the hinges are now. */
  function ready() { for (const n of VOLUMES) if (Math.abs(R[n]) < 1e-3) R[n] = 0; H.tip = lift(J.tip); H.hip = lift(J.hip); H.skirt = lift(J.skirt); H.top = lift(Y1); H.foot = lift(Y0); H.root = lift(J.root[1]); }
  /* How far the volumes push a point sideways. Most of it depends only on its height: so it is worked out once for each height (LN numbers), then used for all the points
     that are at that height. What is beside him (his hands) is pushed as far as his side is. */
  function level(y, c, k) {
    const chest = y - J.chest, belly = y - J.belly, cheek = y + 0.4, bump = y - R.bossey, waist = y - J.waist, grow = R.long + R.pend; let q = (y + 6.6) / 3.2; q *= q;
    c[k] = R.chest * (R.chest > 0 ? 0.42 : 0.3) * Math.exp(-chest * chest / 17) + R.belly * (R.belly > 0 ? 0.34 : 0.26) * Math.exp(-belly * belly / 15) + 0.2 * R.round * Math.max(0, 1 - y * y / 285);
    c[k + 1] = R.cheeks * 2.3 * Math.exp(-cheek * cheek / 9); const b = R.bosse * 1.9 * Math.exp(-bump * bump / 7); c[k + 2] = b * sm(-4, 0, -R.bossex); c[k + 3] = b * sm(-4, 0, R.bossex);
    c[k + 4] = (1 - R.waist * Math.exp(-waist * waist / (waist > 0 ? 8 : 4))) * (grow > 0 ? 1 - 0.8 * grow / (grow + 6) * Math.exp(-q * q) : 1);
    c[k + 5] = R.head * sm(-5.5, 1, y);
    if (R.crepe) { const t = clamp((y - Y0) / (Y1 - Y0), 0, 0.999), e = t * 2 - 1, wide = 12.6 * Math.sqrt(1 - e * e * 0.8), i = Math.floor(t * 64); c[k + 6] = (wide / EDGE[0][i] - 1) * R.crepe; c[k + 7] = (wide / EDGE[1][i] - 1) * R.crepe; } else c[k + 6] = c[k + 7] = 0;
    const w = sm(-7, -1, y); c[k + 8] = (R.neck > 0 ? 1 - 3.1 * R.neck / (R.neck + 9) * w * (1 - w) : 1) * (R.jaw > 0 ? 1 - 0.1 * R.jaw * sm(FACE.mouthY + 1, FACE.mouthY - 3, y) * sm(-13, -7, y) : 1);
  }
  function pushed(x, c, k) {
    const u0 = x - J.axis, m = u0 < -10.5 ? -10.5 : u0 > 10.5 ? 10.5 : u0, right = u0 >= 0, far = right ? u0 : -u0, s = right ? 1 : -1, bump = c[k + (right ? 3 : 2)]; let u = u0 + m * c[k];
    if (c[k + 1] !== 0) u += s * c[k + 1] * sm(3.5, 9.5, far); if (bump !== 0) u += s * bump * sm(4.5, 9.5, far);
    return (u * c[k + 4] + m * c[k + 5] + u0 * c[k + (right ? 7 : 6)]) * c[k + 8] - u0;
  }
  const LN = 9, here = new Float64Array(LN), side = (x, y) => { level(y, here, 0); return pushed(x, here, 0); };
  /** The heights of a list of points, each one once: which points are at which height, and what the volumes do there (to be renewed with "tune" when the numbers have changed). */
  const heights = (list) => { const ys = [...new Set(list.map((y) => Math.round(y * 1e4) / 1e4))], at = new Map(ys.map((y, i) => [y, i * LN])); return { ys, c: new Float64Array(ys.length * LN), of: (y) => at.get(Math.round(y * 1e4) / 1e4) }; };
  const tune = (h) => { for (let i = 0; i < h.ys.length; i++) level(h.ys[i], h.c, i * LN); };
  /** Moves n points in place. p: x, y, z of each, at rest; w: their weights; push: how far each is pushed sideways, or null; skip: the points to leave alone (1), or null. */
  function move(p, n, w, push, skip) {
    const { lean, bow, twist, tip, nod, sway, swish, flare, step, lobeg, lobec, lobed, curl, meche, tirex, tirey, prop, chest, belly, cheeks, round, head, neck, long, pend, jaw, jelly, glitch, bosse, bossex, bossey, stride, flutter, phase, wave, breath } = R;
    const axis = J.axis, rootX = J.root[0], root = H.root, turned = Math.abs(twist) > 1e-5, lobes = lobeg || lobec || lobed, volumes = chest || belly || cheeks || round || head || neck || long || pend || jaw || bosse;
    const cc = Math.cos(curl), cs = Math.sin(curl), far = Math.hypot(tirex, tirey), tuft = !me.beside, grow = long + pend, chestLift = Math.max(0, chest) * 2.3;
    hinge[0] = H.tip; hinge[1] = H.hip; hinge[2] = H.skirt; tall[0] = H.top - H.tip; tall[1] = H.top - H.hip; tall[2] = H.skirt - H.foot; kbend[0] = tip / tall[0]; kbend[1] = nod / tall[0]; kbend[2] = lean / tall[1]; kbend[3] = bow / tall[1]; kbend[4] = sway / tall[2]; kbend[5] = swish / tall[2];
    for (let i = 0, j = 0, k = 0; i < n; i++, j += 3, k += KN) {
      if (skip !== null && skip[i] === 1) continue;
      const x0 = p[j], y0 = p[j + 1], u0 = x0 - axis, front = w[k]; let u = push === null ? u0 : u0 + push[i], y = y0, z = p[j + 2];      // u: how far from his axis
      if (volumes) {
        const back = 1 - front;
        if (chest) z += chest * w[k + 6] * (chest > 0 ? front * 6.6 - back * 1.2 : front * 2 + back * 0.4);                              // his chest: a barrel that comes forward; emptied when negative
        if (belly) z += belly * w[k + 7] * (belly > 0 ? front * 6.6 - back * 0.8 : front * 2 + back * 0.4);                              // his belly: the same, lower
        if (cheeks) z += front * cheeks * 4 * w[k + 8];                                                                                 // his cheeks: two balls, one on each side of the mouth
        if (bosse) { const dx = u0 - bossex, dy = y0 - bossey, r = 1 - dx * dx / 21 - dy * dy / 17; if (r > 0) z += front * bosse * 5 * r * Math.sqrt(r); }      // the bump
        if (round) z += round * w[k + 9] * (front - back);                                                                              // the whole of him, like a balloon
        if (head) { z *= 1 + 0.6 * head * w[k + 10]; y += (y0 - J.neck) * head * w[k + 10]; }
        y += neck * w[k + 11] + grow * w[k + 12] - pend + chestLift * w[k + 13]; if (jaw) { const d = FACE.mouthY - y0; if (d > 0) y -= jaw * (d < 9 ? d : 9); }
      }
      const low = w[k + 1], wide = breath * w[k + 2] + flare * low * low; u *= 1 + wide; z *= 1 + wide * 0.6;                              // he breathes; his skirt opens or closes
      if (jelly) { u += jelly * Math.sin(0.4 * y0 - wave * 15); z += jelly * 0.6 * Math.sin(0.33 * y0 - wave * 13.6 + 1); }
      if (glitch) u += glitch * cut[clamp(Math.floor((y0 - Y0) / 2.1), 0, 15)];
      let x = axis + u;
      if (low > 0) { const q = low < 1 ? low : 1; if (step) y += step * q * q * Math.max(0, Math.sin(0.21 * x + stride)); if (flutter) z += flutter * q * Math.sin(0.5 * x + phase); if (lobes) y -= lobeg * w[k + 14] + lobec * w[k + 15] + lobed * w[k + 16]; }
      if (tuft && w[k + 4] > 0) {                                     // the curl
        const cw = w[k + 4]; if (meche) x += meche * Math.max(0, x0 - rootX) * w[k + 3];
        if (prop) { const a = prop * cw, c = Math.cos(a), s = Math.sin(a), dx = x - rootX + 1; x = rootX - 1 + dx * c + z * s; z = -dx * s + z * c; }      // it turns like the blade of a helicopter
        const whole = cw > 0.999, c = whole ? cc : Math.cos(curl * cw), s = whole ? cs : Math.sin(curl * cw), dx = x - rootX, dy = y - root; x = rootX + dx * c - dy * s; y = root + dx * s + dy * c;
        if (far > 1e-3) { const q = clamp((x0 - 5.1) / 3.1, 0, 1), thin = 1 - 0.55 * far / (far + 7) * Math.sin(Math.PI * Math.min(1, q * 1.1)), mid = y - (y0 - J.root[1]) * cc; y = mid + (y - mid) * thin + tirey * q; z *= thin; x += tirex * q; }      // someone pulls it by the tip: it gets longer and thinner, like chewing gum
      }
      // the bends: the top of his head, then all of him above his hips, or else his skirt. Each one is an arc of circle sideways, then another one forwards (the two series are as good as Math.sin and Math.cos here, and faster)
      let b = y > hinge[0] ? 0 : y > hinge[1] ? 1 : y < hinge[2] ? 2 : 3;
      while (b < 3) {
        const up = b === 2 ? -1 : 1, H1 = tall[b]; let h = (y - hinge[b]) * up, u1 = x - axis;
        for (let q = 0; q < 2; q++) {
          const hh = h < H1 ? h : H1, over = h - hh, th = kbend[b * 2 + q] * hh, t2 = th * th; let S, C;                                       // S: sin(th) / th, C: 2 (1 - cos(th)) / th²
          if (t2 > 2.6) { S = Math.sin(th) / th; C = 2 * (1 - Math.cos(th)) / t2; } else { S = 1 - t2 * 0.16666667 * (1 - t2 * 0.05 * (1 - t2 * 0.02380952)); C = 1 - t2 * 0.08333333 * (1 - t2 * 0.03333333 * (1 - t2 * 0.01785714)); }
          const sn = th * S, cs1 = 1 - 0.5 * t2 * C, v = u1; u1 = 0.5 * hh * th * C + v * cs1 + over * sn; h = hh * S - v * sn + over * cs1;
          if (q === 0) { x = axis + u1; u1 = z; } else z = u1;
        }
        y = hinge[b] + up * h;
        if (b === 1 && turned) { const a = twist * w[k + 5], c = Math.cos(a), s = Math.sin(a), dx = x - axis; x = axis + dx * c + z * s; z = -dx * s + z * c; }
        b = b === 0 ? 1 : 3;
      }
      p[j] = x; p[j + 1] = y; p[j + 2] = z;
    }
  }
  const one = new Float64Array(KN), aside = new Float64Array(1);
  /** One point, given at rest: p is moved in place. It is not a point of his skin but something that goes with him: his face, a cube, a hand (then "beside" is true: it does not follow his curl). */
  const rig = (p) => { weigh(p[0], p[1], p[2], one, 0); const s = swollen(); if (s) aside[0] = side(p[0], p[1]); move(p, 1, one, s ? aside : null, null); };
  /** The weights of all the points of a solid. */
  const weights = (rest) => { const n = rest.length / 3, w = new Float32Array(n * KN); for (let i = 0; i < n; i++) weigh(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2], w, i * KN); return w; };
  const swollen = () => VOLUMES.some((n) => R[n] !== 0), me = { R, rig, move, weights, side, pushed, level, lift, heights, tune, swollen, ready, cut, beside: false };
  return me;
}

Object.assign(P3, { BODY, HANDS, ux, uy, DEPTH, BEVEL, HAND, FACE, EMIT, YAW, PITCH, SLANT, Y0, Y1, BOX, LIT, J, TINTS, makeSkins, makeRig });
})(window.P3, window.THREE);
