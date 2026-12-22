/* lumiere.js: the light and the two backdrops. A photo studio painted on a sphere, then turned into reflections:
   each lamp is a soft patch of the sky, with where it is, how wide and how tall (in degrees), and how strong. Then the light is
   photographed once, so that it costs almost nothing afterwards. */
((P3, T) => {
'use strict';
const { TAU, clamp } = P3;

function studio(pmrem, room, lamps) {
  const W = 512, H = 256, data = new Uint16Array(W * H * 4), half = T.DataUtils.toHalfFloat, one = half(1);
  const L = lamps.map((l) => {
    const c = new T.Vector3(...l.at).normalize(), right = new T.Vector3(0, 1, 0).cross(c); if (right.lengthSq() < 1e-6) right.set(1, 0, 0); right.normalize();
    return { c, right, up: new T.Vector3().crossVectors(c, right), w: l.w, h: l.h, soft: l.soft || 0.35, rgb: l.color.map((v) => v * l.power) };
  });
  const d = new T.Vector3(), DEG = 180 / Math.PI;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const lat = ((j + 0.5) / H - 0.5) * Math.PI, lon = ((i + 0.5) / W - 0.5) * TAU; d.set(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon));
    let r = room[0], g = room[1], b = room[2];
    for (const l of L) {
      const f = d.dot(l.c); if (f <= 0.05) continue;
      const q = Math.hypot(Math.atan2(d.dot(l.right), f) * DEG / l.w, Math.atan2(d.dot(l.up), f) * DEG / l.h), k = 1 - T.MathUtils.smoothstep(q, 1 - l.soft, 1 + l.soft);
      r += l.rgb[0] * k; g += l.rgb[1] * k; b += l.rgb[2] * k;
    }
    const o = (j * W + i) * 4; data[o] = half(r); data[o + 1] = half(g); data[o + 2] = half(b); data[o + 3] = one;
  }
  const tex = new T.DataTexture(data, W, H, T.RGBAFormat, T.HalfFloatType);
  tex.mapping = T.EquirectangularReflectionMapping; tex.colorSpace = T.LinearSRGBColorSpace; tex.minFilter = tex.magFilter = T.LinearFilter; tex.needsUpdate = true;
  const env = pmrem.fromEquirectangular(tex); tex.dispose();
  return env;
}
const DECORS = {
  studio: {
    room: [0.03, 0.03, 0.028], lamps: [
      { at: [-0.3, 1, -0.35], w: 55, h: 10, power: 8, color: [1, 1, 1] },              // a long strip above him: it draws every top edge
      { at: [-1, 0.3, -0.6], w: 14, h: 40, power: 6, color: [1, 1, 1] },               // a tall one on his left
      { at: [0.62, 0.05, 0.78], w: 2.5, h: 30, power: 8, color: [1, 0.97, 0.95] },     // a thin one on his right: a line of light on the right edges
      { at: [-0.2, -1, 0.1], w: 50, h: 12, power: 2, soft: 1, color: [0.55, 1, 0.12] },         // and from below, the lime of the cubes: it lights the underside of every step
    ], shadow: 0x4d3a33, shadowAlpha: 0.56, additive: false, glint: 1,
  },
  appli: {
    room: [0.02, 0.07, 0.04], lamps: [
      { at: [-0.3, 1, -0.35], w: 55, h: 10, power: 7, color: [0.75, 1, 0.84] },
      { at: [-1, 0.3, -0.6], w: 14, h: 40, power: 5, color: [0.6, 1, 0.75] },
      { at: [0.62, 0.05, 0.78], w: 2.5, h: 30, power: 7, color: [0.6, 1, 0.75] },
      { at: [-0.2, -1, 0.1], w: 50, h: 12, power: 2, soft: 1, color: [0.45, 1, 0.2] },
    ], shadow: 0x46ff82, shadowAlpha: 0.2, additive: true, glint: 0.7,
  },
};
/* ---------- the light, taken once as a photograph ----------
   His skin is a varnished plastic: it reflects the whole studio, which is far too heavy to compute for every dot of every picture on a small computer
   that stays on day and night. But the camera never turns and the lamps never move, so what a surface looks like depends only on the way it faces.
   So a ball of each matter is photographed once, in black and in white, by the full light of three.js; then every dot only reads the two photographs:
   colour = black + (white - black) * its own colour. The picture is the same, for a small part of the work. */
const SPAN = 1.2, SIZE = 128;                                         // the photographs show a little more than what faces us
const COAT = [0.04, 0.96];                                            // how much the varnish hides what is under it: seen from the front, and seen from the side
const MATTERS = {
  peau: { roughness: 0.6, metalness: 0, specularIntensity: 0, clearcoat: 1, clearcoatRoughness: 0.18, lamps: true },      // his skin and his gloves (lamps: the three small lamps close to him light them a little, but do not shine on them)
  front: { roughness: 0.6, metalness: 0, specularIntensity: 0, clearcoat: 1, clearcoatRoughness: 0.18 },                   // his front: the same, but the three lamps close to him are computed (their shine moves on his face)
  cube: { roughness: 0.4, metalness: 0, specularIntensity: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2, lamps: true },
};
const PHOTOS = {}; for (const n in MATTERS) PHOTOS[n] = { black: { value: null }, white: { value: null } };      // shared by all the materials: when the backdrop changes, they all follow
const LAMP = [0.55, 1, 0.76], REACH = 30;                             // the colour of the three small lamps, and how far they are from him
function photographer(renderer) {
  const scene = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); cam.position.z = 1; scene.add(quad); quad.frustumCulled = false;
  const n = new T.Vector3(0, 0, 1).applyEuler(new T.Euler(P3.PITCH, P3.YAW, 0, 'XYZ')), from = n.clone().multiplyScalar(2 * n.z).sub(new T.Vector3(0, 0, 1));      // where the three small lamps are, seen from him
  return (env, name, glint) => {
    const { lamps, ...look } = MATTERS[name], mat = quad.material = new T.MeshPhysicalMaterial(look); scene.environment = env; const lamp = lamps ? 3 * 95 * glint / (REACH * REACH * Math.PI) * 0.75 : 0;
    mat.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', `float faceDirection = 1.0; vec2 q = -vViewPosition.xy * ${SPAN.toFixed(2)}; float qq = dot(q, q); vec3 normal = vec3(2.0 * q, 1.0 - qq) / (1.0 + qq), nonPerturbedNormal = normal;`)
        .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance *= max(0.0, dot(normal, vec3(${from.toArray().map((v) => v.toFixed(4)).join(', ')})));`)
        .replace('#include <lights_physical_fragment>', T.ShaderChunk.lights_physical_fragment.replace(/vec3 dxy = [^;]+;/, 'vec3 dxy = vec3(0.0);'));
    };
    const shot = (colour) => { const rt = new T.WebGLRenderTarget(SIZE, SIZE, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: false }); mat.color.set(colour); mat.emissive.setRGB(...LAMP).multiplyScalar(colour ? lamp : 0); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); return rt.texture; };
    const out = { black: shot(0x000000), white: shot(0xffffff) }; mat.dispose(); return out;
  };
}
/** The light of a backdrop. Its photographs are taken the first time it is asked for; renew(): they were lost (the graphics chip was reset). */
function makeLight(renderer) {
  let done = {};
  const use = (name) => {
    if (!done[name]) {
      const pmrem = new T.PMREMGenerator(renderer), env = studio(pmrem, DECORS[name].room, DECORS[name].lamps), shoot = photographer(renderer); done[name] = {};
      for (const n in MATTERS) done[name][n] = shoot(env.texture, n, DECORS[name].glint); env.dispose(); pmrem.dispose();
    }
    for (const n in MATTERS) { PHOTOS[n].black.value = done[name][n].black; PHOTOS[n].white.value = done[name][n].white; }
  };
  return { use, renew: () => { done = {}; } };
}
/** A material that reads the photographs. vertex, fragment: what it declares; place: how it moves its points (pos, nor); paint: what it does with "colour" (its own colour) and "glow" (the light it gives), knowing n, the way it faces. */
function matter(name, { vertex = '', place = '', fragment = '', paint = '', uniforms = {}, ...rest }) {
  return new T.ShaderMaterial({
    uniforms: { black: PHOTOS[name].black, white: PHOTOS[name].white, ...uniforms }, ...rest,
    vertexShader: `varying vec3 vFace;\n${vertex}\nvoid main() {
  vec3 pos = position, nor = normal;
  ${place}
  #ifdef USE_INSTANCING
    mat3 im = mat3(instanceMatrix); nor = im * (nor / vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]))); pos = (instanceMatrix * vec4(pos, 1.0)).xyz;
  #endif
  vFace = normalMatrix * nor; gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}`,
    fragmentShader: `uniform sampler2D black, white;\nvarying vec3 vFace;\n${fragment}\nvoid main() {
  vec3 n = normalize(vFace), colour = vec3(1.0), glow = vec3(0.0), more = vec3(0.0); float veil = ${(MATTERS[name].clearcoat * COAT[0]).toFixed(4)} + ${(MATTERS[name].clearcoat * COAT[1]).toFixed(4)} * pow(1.0 - clamp(n.z, 0.0, 1.0), 5.0), dull = 1.0; vec3 tint = vec3(1.0);
  ${paint}
  vec2 at = 0.5 + n.xy * ${(0.5 / SPAN).toFixed(5)} / (1.0 + max(n.z, -0.15));
  vec3 dark = texture2D(black, at).rgb; tint *= dull; gl_FragColor = vec4(mix(dark * tint, texture2D(white, at).rgb - dark * (1.0 - tint), colour) + glow * (1.0 - veil) + more, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
}
/** The soft shadow on the floor. */
function makeShadow() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const c = cv.getContext('2d'), gr = c.createRadialGradient(64, 64, 2, 64, 64, 64);
  for (const [at, a] of [[0, 1], [0.35, 0.92], [0.6, 0.7], [0.85, 0.25], [1, 0]]) gr.addColorStop(at, `rgba(255,255,255,${a})`);
  c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
  const mat = new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthWrite: false, toneMapped: false });
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), mat); mesh.renderOrder = -1;
  return mesh;
}
Object.assign(P3, { DECORS, LAMP, REACH, makeLight, matter, makeShadow });
})(window.P3, window.THREE);
