/* The picture's finish, shared by the game (stage.js) and the lab (lab/scene.js).
 *
 *   classify(renderer)     what this device can afford, read once: GFX.cls, GFX.cap (the best tier it
 *                          may run), GFX.start (the tier a first visit starts on), GFX.lite (the cheap
 *                          shaders, fixed at load: a tier change never compiles a shader)
 *   TIERS                  the quality ladder, best first: pixel ratio, shadow map, post (0 none, 1 the
 *                          HDR chain with bloom, 2 that plus screen space ambient occlusion)
 *   Post                   the HDR chain: the scene drawn linear into a half float target (multisampled),
 *                          then bloom, ACES filmic, a light vignette, sRGB and a dither, onto the canvas.
 *                          Without it the renderer tone maps with the same ACES curve itself.
 *   figure(m, opts)        marks a material as a body's: a fresnel rim from the sky and the sun, a cheap
 *                          ambient occlusion (surfaces facing down and near the ground take less sky),
 *                          and back light through thin cloth and skin. Constants only, no uniforms: the
 *                          shader chunks are patched once (patchChunks), switched on by a define.
 *   sky(scene)             the sky: a gradient, the sun's glow and procedural clouds, on a dome
 *   normalFrom, fbmCanvas  procedural detail drawn at load (nothing downloaded): heights to normals
 *   NOISE_GLSL             the value noise and fbm the ground, the wall and the sky share
 *
 * Nothing here decides anything: it is all picture. No random numbers but seeded hashes, so two
 * devices draw the same folds, clouds and grass.
 */
import * as THREE from 'three';

export const TIERS = [
  { dpr: 2, shadow: 2048, post: 2 },
  { dpr: 2, shadow: 2048, post: 1 },
  { dpr: 1.5, shadow: 1024, post: 1 },
  { dpr: 1.5, shadow: 1024, post: 0 },
  { dpr: 1.2, shadow: 1024, post: 0 },
];
/* the checks' own profile (software GL, the stepped clock): the pixels and the shadows as they always
   were, no post chain (it is held by the lab's stills instead: a software frame is slow enough) */
export const TEST_TIER = { dpr: 2, shadow: 2048, post: 0 };
/* smooth: how many of the set's three bodies take the finer surface (smoothGeometry; the batter first) */
export const GFX = { cls: 'desktop', cap: 0, start: 0, lite: false, float: true, gpu: '', known: false, smooth: 0 };

/** What this device can afford. Read once, from the first renderer. */
export function classify(renderer) {
  if (GFX.known) return GFX;
  GFX.known = true;
  const nav = typeof navigator !== 'undefined' ? navigator : {};
  const ua = nav.userAgent || '';
  let gpu = '';
  try {
    const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info');
    gpu = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || '');
  } catch (e) { /* no name: judged by the rest */ }
  GFX.gpu = gpu;
  GFX.float = !!(renderer.capabilities.isWebGL2 !== false && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')));
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (nav.maxTouchPoints > 1 && /Mac/i.test(nav.platform || ''));
  const mem = Number.isFinite(nav.deviceMemory) ? nav.deviceMemory : null, cores = nav.hardwareConcurrency || 4;
  const soft = /swiftshader|llvmpipe|software|basic render/i.test(gpu);
  const oldGpu = /Adreno \(TM\) [2-5]\d\d|Mali-[4T]|Mali-G[3-5]\d|PowerVR|Apple A([7-9]|10)\b/i.test(gpu);
  let cls, start, lite = false;
  if (soft) { cls = 'software'; start = 3; }
  else if (mobile) {
    if ((mem != null && mem <= 3) || cores <= 4 || oldGpu) { cls = 'phone-low'; start = 3; lite = true; }
    else if ((mem != null && mem >= 8 && cores >= 8) || (mem == null && cores >= 6)) { cls = 'phone-high'; start = 1; }
    else { cls = 'phone-mid'; start = 2; }
  } else if (/Intel.*(HD|UHD) Graphics|Mesa Intel/i.test(gpu) || cores <= 2) { cls = 'desktop-low'; start = 1; }
  else { cls = 'desktop'; start = 0; }
  if (!GFX.float) start = Math.max(start, 3);
  GFX.cls = cls; GFX.start = start; GFX.cap = start; GFX.lite = lite;
  // (a software renderer keeps the bodies as they were: the checks measure those, and skin them on the CPU)
  GFX.smooth = cls === 'desktop' ? 3 : cls === 'desktop-low' || cls === 'phone-high' ? 1 : 0;
  // (a measurement can force it: the lab's ?smooth=0..3, or window.STD_GFX_SMOOTH on any page, as STD_STAGE_TIER does a tier)
  try {
    const q = new URLSearchParams(location.search).get('smooth');
    if (q != null && /lab\//.test(location.pathname)) GFX.smooth = +q || 0;
    if (Number.isFinite(window.STD_GFX_SMOOTH)) GFX.smooth = window.STD_GFX_SMOOTH | 0;
  } catch (e) { /* no page */ }
  return GFX;
}

/* The key light, for whoever draws a shadow of their own (park.js addSun sets it): dir points at the sun. */
export const LIGHT = { dir: new THREE.Vector3(0.6, 0.6, -0.5).normalize() };

/* Where bodies touch the ground, for the field's shader (field.js): x, z and a radius in metres, and a
   strength (0 none). Whoever poses bodies writes them (people.js contact); the ground only reads. */
export const CONTACT = { v: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, 1, 0)) };

/* ---------------------------------------------------------------- noise -------------------------- */

export const NOISE_GLSL = `
  float gHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float gNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(gHash(i), gHash(i + vec2(1.0, 0.0)), f.x), mix(gHash(i + vec2(0.0, 1.0)), gHash(i + vec2(1.0, 1.0)), f.x), f.y); }
  float gFbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * gNoise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; } return s; }
  float gFbm2(vec2 p) { return 0.62 * gNoise(p) + 0.38 * gNoise(p * 2.03 + vec2(17.1, 9.2)); }
`;

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/** A tiling height field (0..1), S x S: value noise on lattices that wrap, summed over octaves.
    stretch = [sx, sy] squeezes the lattice one way (folds run across it). ridged: creases. */
export function tileNoise(S, seed, octaves, stretch = [1, 1], ridged = false, base = 4) {
  const out = new Float32Array(S * S);
  let amp = 0.5, norm = 0;
  for (let o = 0; o < octaves; o++) {
    const nx = Math.max(1, Math.round(base * stretch[0] * (1 << o))), ny = Math.max(1, Math.round(base * stretch[1] * (1 << o)));
    const r = rng(seed + o * 101), lat = new Float32Array(nx * ny);
    for (let i = 0; i < lat.length; i++) lat[i] = r();
    for (let y = 0; y < S; y++) {
      const fy = (y / S) * ny, y0 = Math.floor(fy), ty = fy - y0, wy = ty * ty * (3 - 2 * ty), ya = (y0 % ny) * nx, yb = ((y0 + 1) % ny) * nx;
      for (let x = 0; x < S; x++) {
        const fx = (x / S) * nx, x0 = Math.floor(fx), tx = fx - x0, wx = tx * tx * (3 - 2 * tx), xa = x0 % nx, xb = (x0 + 1) % nx;
        let v = (lat[ya + xa] * (1 - wx) + lat[ya + xb] * wx) * (1 - wy) + (lat[yb + xa] * (1 - wx) + lat[yb + xb] * wx) * wy;
        if (ridged) v = 1 - Math.abs(2 * v - 1);
        out[y * S + x] += amp * v;
      }
    }
    norm += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= norm;
  return out;
}

/** A tiling normal map from a height field: RG the slope, B the height itself (a cavity mask: low
    is a crease). strength is the height's depth in texels. */
export function normalFrom(h, S, strength, opts = {}) {
  const cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'), im = g.createImageData(S, S), d = im.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const l = h[y * S + ((x + S - 1) % S)], r = h[y * S + ((x + 1) % S)], u = h[((y + S - 1) % S) * S + x], b = h[((y + 1) % S) * S + x];
    let nx = (l - r) * strength, ny = (u - b) * strength; const k = 1 / Math.hypot(nx, ny, 1);
    nx *= k; ny *= k;
    const i = (y * S + x) * 4;
    d[i] = Math.round((nx * 0.5 + 0.5) * 255); d[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
    d[i + 2] = Math.round(Math.max(0, Math.min(1, h[y * S + x])) * 255); d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = opts.anisotropy ?? 4;
  return t;
}

const made = new Map();
const once = (k, f) => { if (!made.has(k)) made.set(k, f()); return made.get(k); };
/** Cloth's folds: long soft creases with a finer crumple, RG slope and B cavity. Drawn once. */
export function foldsTexture() {
  return once('folds', () => {
    const S = GFX.lite ? 128 : 256;
    const a = tileNoise(S, 11, 2, [1, 4], true, 2), b = tileNoise(S, 29, 3, [1, 1], false, 5);
    const h = new Float32Array(S * S);
    for (let i = 0; i < h.length; i++) h[i] = 0.7 * (1 - a[i] * a[i] * a[i] * a[i]) + 0.3 * b[i];   // (broad and flat, the creases thin valleys)
    return normalFrom(h, S, S / 26);
  });
}
/** Pebbled grain for leather, moulded plastic and padding: a fine even bump. */
export function grainTexture(rep = 1) {
  return once(`grain${rep}`, () => {
    const S = 128, a = tileNoise(S, 53, 2, [1, 1], true, 24);
    const t = normalFrom(a, S, 2.2);
    t.repeat.set(rep, rep);
    return t;
  });
}

/* ---------------------------------------------------------------- bodies ------------------------- */

/* The body's finish, in the shared light chunk (once, before any shader compiles). In view space:
   `normal`, `vViewPosition` (the fragment to the eye, not normalised) and `viewMatrix` are the
   standard material's own. GFX_FIGURE: the rim and the ambient occlusion. GFX_THIN: light through
   cloth and skin from behind (a wrapped back lobe, tinted by the surface). */
let patched = false;
export function patchChunks() {
  if (patched) return;
  patched = true;
  const C = THREE.ShaderChunk;
  C.lights_fragment_end = `${C.lights_fragment_end}
#ifdef GFX_FIGURE
  {
    vec3 gfxV = normalize( vViewPosition );
    vec3 gfxNw = inverseTransformDirection( normal, viewMatrix );
    vec3 gfxPw = cameraPosition + inverseTransformDirection( -vViewPosition, viewMatrix );
    // ambient occlusion, cheap: what faces down (under an arm, a jaw, the crotch, a pad's underside)
    // and what is near the dirt sees less of the sky
    float gfxAo = mix( 0.5, 1.0, smoothstep( -0.9, 0.35, gfxNw.y ) ) * mix( 0.72, 1.0, smoothstep( 0.0, 0.45, gfxPw.y ) );
    reflectedLight.indirectDiffuse *= gfxAo;
    reflectedLight.indirectSpecular *= mix( gfxAo, 1.0, 0.35 );
    // the rim: the sky on every edge turned up, warmer and stronger toward the sun
    float gfxF = pow( 1.0 - saturate( dot( normal, gfxV ) ), 3.5 );
    vec3 gfxRim = vec3( 0.62, 0.74, 0.95 ) * ( 0.25 + 0.75 * saturate( gfxNw.y * 0.5 + 0.5 ) ) * GFX_RIM;
    #if NUM_DIR_LIGHTS > 0
      vec3 gfxL = directionalLights[ 0 ].direction;
      float gfxSun = saturate( dot( normal, gfxL ) * 0.5 + 0.5 ) * saturate( 0.4 - dot( gfxV, gfxL ) );
      gfxRim += directionalLights[ 0 ].color * vec3( 1.0, 0.86, 0.7 ) * gfxSun * GFX_RIM * 0.22;
      #ifdef GFX_THIN
        // light through it from behind: the far side of the wrap, in the surface's own colour
        float gfxBack = saturate( ( -dot( normal, gfxL ) + 0.55 ) / 1.55 ) * pow( saturate( -dot( gfxV, gfxL ) * 0.5 + 0.5 ), 2.0 );
        reflectedLight.directDiffuse += material.diffuseColor * GFX_THIN_TINT * directionalLights[ 0 ].color * gfxBack * GFX_THIN * 0.3183;
      #endif
    #endif
    reflectedLight.indirectSpecular += gfxRim * gfxF * gfxAo;
  }
#endif
`;
}

/** Mark a material as part of a body or its gear. rim: the edge light's strength (1 cloth and skin,
    less for the dull, more for the glossy). thin: back light through it (0 none; cloth 0.5, skin 0.35),
    tint its colour through (skin reddens). */
export function figure(m, opts = {}) {
  patchChunks();
  const f = (v) => { const s = String(+v.toFixed(3)); return s.includes('.') ? s : `${s}.0`; };
  const d = { ...(m.defines || {}), GFX_FIGURE: '', GFX_RIM: f(opts.rim ?? 1) };
  if (opts.thin) {
    const t = opts.tint || [1, 1, 1];
    d.GFX_THIN = f(opts.thin); d.GFX_THIN_TINT = `vec3(${t.map(f).join(', ')})`;
  }
  // (the defines are part of three's own program key, beside any custom key the material has)
  m.defines = d;
  m.needsUpdate = true;
  return m;
}

/** Every lit material under root that is not yet a body's: gear, pads, helmets, a bat. The glossy take a
    stronger rim than the dull. */
export function figureAll(root, opts = {}) {
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m.isMeshStandardMaterial || (m.defines && 'GFX_FIGURE' in m.defines)) continue;
      figure(m, { rim: opts.rim ?? (m.roughness < 0.5 ? 1.25 : 0.8) });
    }
  });
}

/* A bump from a slope (a normal map's xy, or any height's gradient) on any uv, with no tangents: the
   frame comes from the screen derivatives, as three.js does for its own normal maps. In view space. */
export const BUMP_GLSL = `
  vec3 gfxBump(vec3 N, vec3 eyePos, vec2 uv, vec2 slope) {
    vec3 q0 = dFdx(eyePos), q1 = dFdy(eyePos); vec2 st0 = dFdx(uv), st1 = dFdy(uv);
    vec3 q1p = cross(q1, N), q0p = cross(N, q0);
    vec3 T = q1p * st0.x + q0p * st1.x, B = q1p * st0.y + q0p * st1.y;
    float det = max(dot(T, T), dot(B, B));
    float sc = det == 0.0 ? 0.0 : inversesqrt(det);
    return normalize(N + (T * slope.x + B * slope.y) * sc);
  }
`;

/* ---------------------------------------------------------------- smoother bodies --------------- */

/** A skinned mesh's surface, once finer and rounder: every triangle becomes four, and each new vertex
    (an edge's middle) is pushed out onto the curve its two ends' normals describe (Phong tessellation,
    Boubekeur and Alexa 2008), so a shoulder or a thigh's outline is a curve, not a run of straight
    edges. The old vertices do not move (what was measured on them still holds). A new vertex takes the
    mean of its ends' uv and morph offsets, and their skin weights joined (the four heaviest, summing to
    one), so it moves between them exactly as the edge did. Vertices that share a place (a uv seam)
    share one welded normal for the push, so no seam opens. Returns a new geometry; the old one is kept
    on userData.coarse (fielders.js builds its far bodies from it). */
export function smoothGeometry(src, alpha = 0.7) {
  const P = src.attributes.position, N = src.attributes.normal, ix = src.index;
  if (!ix || !P || !N) return src;
  const n = P.count, tris = ix.count / 3;
  // weld by place
  const weld = new Int32Array(n), at = new Map(); let nw = 0;
  for (let i = 0; i < n; i++) { const k = `${P.getX(i)},${P.getY(i)},${P.getZ(i)}`; let w = at.get(k); if (w === undefined) { w = nw++; at.set(k, w); } weld[i] = w; }
  const wn = new Float32Array(nw * 3);
  for (let i = 0; i < n; i++) { const w = weld[i] * 3; wn[w] += N.getX(i); wn[w + 1] += N.getY(i); wn[w + 2] += N.getZ(i); }
  for (let w = 0; w < nw * 3; w += 3) { const l = Math.hypot(wn[w], wn[w + 1], wn[w + 2]) || 1; wn[w] /= l; wn[w + 1] /= l; wn[w + 2] /= l; }
  // the edges' middles, one per pair of vertices
  const mid = new Map(), ea = [], eb = [];
  const midOf = (a, b) => { const k = a < b ? a * n + b : b * n + a; let m = mid.get(k); if (m === undefined) { m = n + ea.length; mid.set(k, m); ea.push(a); eb.push(b); } return m; };
  const out = new Uint32Array(tris * 12);
  for (let t = 0; t < tris; t++) {
    const a = ix.getX(t * 3), b = ix.getX(t * 3 + 1), c = ix.getX(t * 3 + 2);
    const ab = midOf(a, b), bc = midOf(b, c), ca = midOf(c, a);
    out.set([a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca], t * 12);
  }
  const m = ea.length, total = n + m;
  const g = new THREE.BufferGeometry();
  const lin = (A) => {
    const k = A.itemSize, o = new Float32Array(total * k);
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) o[i * k + j] = A.getComponent(i, j);
    for (let e = 0; e < m; e++) for (let j = 0; j < k; j++) o[(n + e) * k + j] = 0.5 * (o[ea[e] * k + j] + o[eb[e] * k + j]);
    return o;
  };
  const pos = lin(P), nor = lin(N);
  for (let e = 0; e < m; e++) {
    const a = ea[e], b = eb[e], i = (n + e) * 3, wa = weld[a] * 3, wb = weld[b] * 3;
    const mx = pos[i], my = pos[i + 1], mz = pos[i + 2];
    const da = (mx - pos[a * 3]) * wn[wa] + (my - pos[a * 3 + 1]) * wn[wa + 1] + (mz - pos[a * 3 + 2]) * wn[wa + 2];
    const db = (mx - pos[b * 3]) * wn[wb] + (my - pos[b * 3 + 1]) * wn[wb + 1] + (mz - pos[b * 3 + 2]) * wn[wb + 2];
    pos[i] = mx - alpha * 0.5 * (da * wn[wa] + db * wn[wb]);
    pos[i + 1] = my - alpha * 0.5 * (da * wn[wa + 1] + db * wn[wb + 1]);
    pos[i + 2] = mz - alpha * 0.5 * (da * wn[wa + 2] + db * wn[wb + 2]);
    const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l;
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  for (const [name, A] of Object.entries(src.attributes)) {
    if (name === 'position' || name === 'normal' || name === 'skinIndex' || name === 'skinWeight') continue;
    g.setAttribute(name, new THREE.BufferAttribute(lin(A), A.itemSize));
  }
  const SI = src.attributes.skinIndex, SW = src.attributes.skinWeight;
  if (SI && SW) {
    const si = new Uint16Array(total * 4), sw = new Float32Array(total * 4);
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { si[i * 4 + j] = SI.getComponent(i, j); sw[i * 4 + j] = SW.getComponent(i, j); }
    const bone = new Int32Array(8), wt = new Float32Array(8);
    for (let e = 0; e < m; e++) {
      let c = 0;
      for (const v of [ea[e], eb[e]]) for (let j = 0; j < 4; j++) {
        const w = sw[v * 4 + j] * 0.5, b = si[v * 4 + j];
        if (w <= 0) continue;
        let k = 0; while (k < c && bone[k] !== b) k++;
        if (k === c) { bone[c] = b; wt[c] = 0; c++; }
        wt[k] += w;
      }
      // the four heaviest, summing to one
      const o = (n + e) * 4; let sum = 0;
      for (let j = 0; j < 4; j++) {
        let best = -1;
        for (let k = 0; k < c; k++) if (wt[k] > 0 && (best < 0 || wt[k] > wt[best])) best = k;
        if (best < 0) { si[o + j] = 0; sw[o + j] = 0; continue; }
        si[o + j] = bone[best]; sw[o + j] = wt[best]; sum += wt[best]; wt[best] = -1;
      }
      if (sum > 0) for (let j = 0; j < 4; j++) sw[o + j] /= sum;
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  }
  for (const [name, list] of Object.entries(src.morphAttributes || {})) g.morphAttributes[name] = list.map((A) => new THREE.BufferAttribute(lin(A), A.itemSize));
  g.morphTargetsRelative = src.morphTargetsRelative;
  g.setIndex(new THREE.BufferAttribute(out, 1));
  for (const gr of src.groups) g.addGroup(gr.start * 4, gr.count * 4, gr.materialIndex);
  if (src.boundingBox) g.boundingBox = src.boundingBox.clone();
  if (src.boundingSphere) g.boundingSphere = src.boundingSphere.clone();
  g.userData = { coarse: src };
  return g;
}

/* ---------------------------------------------------------------- the sky ------------------------ */

/** The sky's colours, linear: also the fog's and the haze's, so the far stands fade into the same air. */
export const SKY = { zenith: new THREE.Color(0x2a63b6), mid: new THREE.Color(0x6f9fd6), horizon: new THREE.Color(0xaac6e0), haze: new THREE.Color(0xa9bfd2) };

/** A dome round the park: blue overhead paling to a hazy horizon, the sun's glow where the light comes
    from, and clouds drawn from noise (seeded, still). Behind everything, never fogged. */
export function sky(scene, sunDir) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: true, depthFunc: THREE.LessEqualDepth, fog: false,
    uniforms: { uSun: { value: sunDir.clone().normalize() }, uZen: { value: SKY.zenith }, uMid: { value: SKY.mid }, uHor: { value: SKY.horizon } },
    vertexShader: `varying vec3 vDir;
      void main() { vDir = position; vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `uniform vec3 uSun, uZen, uMid, uHor; varying vec3 vDir;
      ${NOISE_GLSL}
      void main() {
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.22, h));
        col = mix(col, uZen, smoothstep(0.12, 0.85, h));
        float sd = max(dot(d, uSun), 0.0);
        col += vec3(1.0, 0.82, 0.6) * (0.55 * pow(sd, 6.0) + 2.2 * pow(sd, 90.0) + 14.0 * pow(sd, 1800.0));
        ${GFX.lite ? '' : `// clouds: fair weather cumulus on a flat layer overhead, thinning to the horizon
        vec2 cp = d.xz / (d.y + 0.12) * 1.15;
        float c = gFbm(cp + vec2(3.7, 1.3)) * 0.65 + gFbm(cp * 2.7 + 9.0) * 0.35;
        float cov = smoothstep(0.52, 0.78, c) * smoothstep(0.02, 0.2, d.y);
        float lit = 0.72 + 0.28 * smoothstep(0.5, 0.8, gFbm(cp * 1.6 + uSun.xz * 0.6)) + 0.5 * pow(sd, 8.0);
        col = mix(col, mix(uHor * 1.02, vec3(1.0, 0.98, 0.95), 0.75) * lit * 1.15, cov * 0.86);`}
        col = mix(col, uHor, (1.0 - smoothstep(-0.02, 0.07, d.y)) * 0.85);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), mat);
  dome.name = 'sky'; dome.frustumCulled = false;
  // (after everything solid, at the far plane: only the pixels nothing covers pay for the clouds)
  dome.renderOrder = 1000;
  dome.matrixAutoUpdate = false;
  scene.add(dome);
  return dome;
}

/* ---------------------------------------------------------------- the post chain ----------------- */

const TRI_VERT = `in vec3 position; out vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const HEAD = 'precision highp float; precision highp sampler2D; in vec2 vUv; out vec4 o;';
const pass = (frag, uniforms, extra = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: TRI_VERT, fragmentShader: `${HEAD}\n${frag}`,
  uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra });

/* the first step down takes only what is bright (a soft knee over the threshold) and weighs each tap
   by 1 / (1 + luma), so one hot pixel (a glint on a helmet) cannot flicker the whole glow */
const F_BRIGHT = `uniform sampler2D t; uniform vec2 px; uniform float thr;
  vec3 pre(vec3 c) { float l = max(c.r, max(c.g, c.b)); float k = clamp(l - thr + 0.5, 0.0, 1.0); k = k * k * 0.5; return c * max(k, l - thr) / max(l, 1e-4); }
  void main() { vec3 s = vec3(0.0); float w = 0.0;
    for (int i = 0; i < 4; i++) { vec2 d = vec2(i == 0 || i == 2 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0);
      vec3 c = pre(min(texture(t, vUv + d * px).rgb, vec3(24.0))); float k = 1.0 / (1.0 + dot(c, vec3(0.2126, 0.7152, 0.0722))); s += c * k; w += k; }
    o = vec4(s / w, 1.0); }`;
const F_DOWN = `uniform sampler2D t; uniform vec2 px;
  void main() { vec3 a = texture(t, vUv).rgb * 4.0;
    a += texture(t, vUv + px * vec2(-1.0, -1.0)).rgb + texture(t, vUv + px * vec2(1.0, -1.0)).rgb + texture(t, vUv + px * vec2(-1.0, 1.0)).rgb + texture(t, vUv + px * vec2(1.0, 1.0)).rgb;
    o = vec4(a / 8.0, 1.0); }`;
const F_UP = `uniform sampler2D t; uniform vec2 px;
  void main() { vec3 a = texture(t, vUv + px * vec2(-1.0, 0.0)).rgb + texture(t, vUv + px * vec2(1.0, 0.0)).rgb + texture(t, vUv + px * vec2(0.0, -1.0)).rgb + texture(t, vUv + px * vec2(0.0, 1.0)).rgb;
    a = a * 2.0 + texture(t, vUv + px * vec2(-1.0, -1.0)).rgb + texture(t, vUv + px * vec2(1.0, -1.0)).rgb + texture(t, vUv + px * vec2(-1.0, 1.0)).rgb + texture(t, vUv + px * vec2(1.0, 1.0)).rgb;
    o = vec4(a / 12.0, 1.0); }`;
/* ACES filmic, the fit three.js uses for ACESFilmicToneMapping (Stephen Hill's), so a device without
   the chain gets the same curve from the renderer itself */
const F_OUT = `uniform sampler2D t, bloom; uniform float exposure, bloomK, vig; uniform vec2 res;
  vec3 fit(vec3 v) { vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
  vec3 aces(vec3 c) {
    const mat3 I = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
    const mat3 O = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
    c *= exposure / 0.6; c = I * c; c = fit(c); c = O * c; return clamp(c, 0.0, 1.0); }
  void main() {
    vec3 c = texture(t, vUv).rgb + texture(bloom, vUv).rgb * bloomK;
    vec2 q = vUv - 0.5; c *= 1.0 - vig * smoothstep(0.25, 0.95, dot(q, q) * 2.0);
    c = aces(c);
    c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
    vec2 p = gl_FragCoord.xy; float n = fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
    o = vec4(c + (n - 0.5) / 255.0, 1.0); }`;
/* ambient occlusion from the depth alone, at half size: the view position from depth, its normal from
   the position's own slope, twelve taps on a spiral turned per pixel, each counted by how far it rises
   over the surface's plane and dropped when it is far behind (a body in front of the wall) */
const F_AO = `uniform sampler2D depth; uniform mat4 invP; uniform vec2 px; uniform float radius, projK, aspect;
  vec3 vpos(vec2 uv) { float d = texture(depth, uv).x; vec4 p = invP * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
  void main() {
    float d0 = texture(depth, vUv).x;
    if (d0 >= 0.99999) { o = vec4(1.0); return; }
    vec3 p = vpos(vUv);
    vec3 dx1 = vpos(vUv + vec2(px.x, 0.0)) - p, dx0 = p - vpos(vUv - vec2(px.x, 0.0));
    vec3 dy1 = vpos(vUv + vec2(0.0, px.y)) - p, dy0 = p - vpos(vUv - vec2(0.0, px.y));
    vec3 dx = abs(dx1.z) < abs(dx0.z) ? dx1 : dx0, dy = abs(dy1.z) < abs(dy0.z) ? dy1 : dy0;
    vec3 n = normalize(cross(dx, dy));
    float rs = radius * projK / max(-p.z, 0.05);          // the radius on screen, in uv
    rs = min(rs, 0.08);
    float a0 = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    float occ = 0.0;
    for (int i = 0; i < 12; i++) {
      float fi = (float(i) + 0.5) / 12.0, a = a0 + float(i) * 2.399963;
      vec2 uv = vUv + vec2(cos(a), sin(a) * aspect) * rs * sqrt(fi);
      vec3 v = vpos(uv) - p; float l = length(v);
      occ += max(0.0, dot(n, v) / max(l, 1e-4) - 0.2) * (1.0 - smoothstep(radius * 0.6, radius * 1.6, l));
    }
    o = vec4(clamp(1.0 - occ / 12.0 * 2.4, 0.0, 1.0)); }`;
/* a 4 x 4 box over the half size occlusion (the spiral's turn repeats every few pixels), kept to the
   same surface by depth, laid over the picture by multiplying */
const F_AO_BLUR = `uniform sampler2D ao, depth; uniform vec2 px; uniform float k;
  void main() { float d0 = texture(depth, vUv).x, s = 0.0, w = 0.0;
    for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec2 uv = vUv + (vec2(float(x), float(y)) + 0.5) * px;
      float d = texture(depth, uv).x, ww = 1.0 / (1.0 + abs(d - d0) / max(1e-7, 1.0 - d0) * 60.0); s += texture(ao, uv).r * ww; w += ww; }
    float a = mix(1.0, s / max(w, 1e-4), k); o = vec4(vec3(a), 1.0); }`;

export class Post {
  constructor(renderer) {
    this.r = renderer;
    this.ok = classify(renderer).float;
    this.level = 0;                 // 0 off, 1 bloom, 2 bloom and occlusion
    this.size = new THREE.Vector2();
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.quad = new THREE.Mesh(tri, null);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
    this.rt = null; this.mips = []; this.aoRT = null; this.proved = false; this.noMsaa = false;
    const v2 = () => ({ value: new THREE.Vector2() });
    this.m = {
      bright: pass(F_BRIGHT, { t: { value: null }, px: v2(), thr: { value: 1.25 } }),
      down: pass(F_DOWN, { t: { value: null }, px: v2() }),
      up: pass(F_UP, { t: { value: null }, px: v2() }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true }),
      out: pass(F_OUT, { t: { value: null }, bloom: { value: null }, exposure: { value: 1 }, bloomK: { value: 0.09 }, vig: { value: 0.16 }, res: v2() }),
      ao: pass(F_AO, { depth: { value: null }, invP: { value: new THREE.Matrix4() }, px: v2(), radius: { value: 0.32 }, projK: { value: 1 }, aspect: { value: 1 } }),
      aoBlur: pass(F_AO_BLUR, { ao: { value: null }, depth: { value: null }, px: v2(), k: { value: 0.8 } },
        { blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendEquation: THREE.AddEquation, transparent: true }),
    };
  }

  /** The chain's level for a tier (0 where the device cannot hold a float target). */
  set(level) { this.level = this.ok ? level : 0; if (!this.level) this.free(); }

  free() {
    if (this.rt) { this.rt.dispose(); if (this.rt.depthTexture) this.rt.depthTexture.dispose(); this.rt = null; }
    for (const m of this.mips) m.dispose();
    this.mips.length = 0;
    if (this.aoRT) { this.aoRT.dispose(); this.aoRT = null; }
  }

  targets() {
    const r = this.r, s = r.getDrawingBufferSize(new THREE.Vector2());
    const wantDepth = this.level >= 2;
    if (this.rt && this.size.equals(s) && !!this.rt.depthTexture === wantDepth) return;
    this.free();
    this.size.copy(s);
    const gl = r.getContext();
    const samples = this.noMsaa ? 0 : Math.min(4, gl.getParameter(gl.MAX_SAMPLES) || 0);
    this.rt = new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, colorSpace: THREE.LinearSRGBColorSpace,
      samples, depthBuffer: true, stencilBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
    if (wantDepth) { this.rt.depthTexture = new THREE.DepthTexture(s.x, s.y, THREE.UnsignedIntType); this.rt.depthTexture.minFilter = this.rt.depthTexture.magFilter = THREE.NearestFilter; }
    let w = s.x, h = s.y;
    for (let i = 0; i < 5; i++) {
      w = Math.max(2, w >> 1); h = Math.max(2, h >> 1);
      this.mips.push(new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, colorSpace: THREE.LinearSRGBColorSpace,
        depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }));
    }
    if (wantDepth) this.aoRT = new THREE.WebGLRenderTarget(Math.max(2, s.x >> 1), Math.max(2, s.y >> 1), { type: THREE.UnsignedByteType, format: THREE.RGBAFormat,
      colorSpace: THREE.LinearSRGBColorSpace, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  }

  /** Can this device draw into the target it was just given (asked once, the target bound)? A float
      target some driver will not complete is tried again without multisampling, and failing that the
      chain is off for good and the frame is the plain draw: never a black canvas. */
  prove() {
    const r = this.r, gl = r.getContext();
    const done = () => { r.setRenderTarget(null); r.setRenderTarget(this.rt); return gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; };
    let ok = false;
    try {
      ok = done();
      if (!ok && this.rt.samples > 0) { this.noMsaa = true; this.free(); this.targets(); ok = done(); }
    } catch (e) { ok = false; }
    this.proved = true;
    if (!ok) { this.ok = false; this.level = 0; this.free(); console.warn('post chain off: no float target here'); }
    return ok;
  }

  blit(mat, target) {
    this.quad.material = mat;
    this.r.setRenderTarget(target);
    this.r.render(this.scene, this.cam);
  }

  /** Draw a frame: the scene, then over() (the first person's own scene, on the same target), then the
      chain. With the chain off this is the plain draw it always was. */
  render(scene, camera, over) {
    const r = this.r;
    if (!this.level) { r.render(scene, camera); if (over) over(); return; }
    this.targets();
    const auto = r.autoClear, info = r.info.autoReset;
    r.info.autoReset = false; r.info.reset();
    r.setRenderTarget(this.rt);
    if (!this.proved && !this.prove()) { r.setRenderTarget(null); r.info.autoReset = info; r.render(scene, camera); if (over) over(); return; }
    r.autoClear = true;
    r.render(scene, camera);
    r.autoClear = false;
    if (this.level >= 2 && this.aoRT) this.occlude(camera);
    if (over) { r.setRenderTarget(this.rt); over(); }
    const calls = r.info.render.calls, tris = r.info.render.triangles;
    // bloom: bright down the chain, then back up it, each level added to the one above
    const M = this.m, mips = this.mips;
    M.bright.uniforms.t.value = this.rt.texture; M.bright.uniforms.px.value.set(0.5 / this.size.x, 0.5 / this.size.y);
    this.blit(M.bright, mips[0]);
    for (let i = 1; i < mips.length; i++) { M.down.uniforms.t.value = mips[i - 1].texture; M.down.uniforms.px.value.set(1 / mips[i - 1].width, 1 / mips[i - 1].height); this.blit(M.down, mips[i]); }
    for (let i = mips.length - 1; i > 0; i--) { M.up.uniforms.t.value = mips[i].texture; M.up.uniforms.px.value.set(1 / mips[i].width, 1 / mips[i].height); this.blit(M.up, mips[i - 1]); }
    M.out.uniforms.t.value = this.rt.texture; M.out.uniforms.bloom.value = mips[0].texture;
    M.out.uniforms.exposure.value = r.toneMappingExposure;
    this.blit(M.out, null);
    r.autoClear = auto;
    r.info.render.calls = calls; r.info.render.triangles = tris;   // (what the scene cost, for the lab's counters)
    r.info.autoReset = info;
  }

  /** Ambient occlusion over the scene just drawn (before the first person's glove goes over it). */
  occlude(camera) {
    const M = this.m, r = this.r;
    M.ao.uniforms.depth.value = this.rt.depthTexture;
    M.ao.uniforms.invP.value.copy(camera.projectionMatrixInverse);
    M.ao.uniforms.px.value.set(1 / this.size.x, 1 / this.size.y);
    M.ao.uniforms.projK.value = camera.projectionMatrix.elements[0] * 0.5;
    M.ao.uniforms.aspect.value = this.size.x / this.size.y;
    this.blit(M.ao, this.aoRT);
    M.aoBlur.uniforms.ao.value = this.aoRT.texture; M.aoBlur.uniforms.depth.value = this.rt.depthTexture;
    M.aoBlur.uniforms.px.value.set(1 / this.aoRT.width, 1 / this.aoRT.height);
    this.blit(M.aoBlur, this.rt);
  }
}
