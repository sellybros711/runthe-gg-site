/* Run The Pub: the rendered look (the owner, 2026-12-02, of the 3D pour mark: "I want our game to have the
 * same rendered 3d look to it").
 *
 * Everything shiny in the game reflects one small studio: a soft box overhead, a warm card on the right, a pink
 * neon wall on the left and an amber glow low behind. (WHY.md) */
import * as THREE from './three.min.js?v=1';

const made = new WeakMap();
export function studio(renderer) {
  if (made.has(renderer)) return made.get(renderer);
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x1a0d12);
  const card = (w, h, x, y, z, c, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
  };
  card(8, 3, 0, 9, 2, 0xffffff, 3.2);      // the soft box overhead
  card(3, 8, 7, 2, 4, 0xfff2e0, 2.2);      // a warm card on the right
  card(4, 8, -8, 1, 1, 0xff3d8b, 2.6);     // the pink neon wall on the left
  card(5, 5, 6, -2, -6, 0xffb43d, 2.0);    // amber, low and behind
  card(10, 2, 0, -6, 4, 0x3a1a14, 1);      // the floor's dark warmth
  card(2.2, 6, -2, 3, 8, 0xffffff, 2.2);   // a strip light behind the camera
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(env, 0.02).texture;
  pm.dispose();
  env.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  made.set(renderer, tex);
  return tex;
}

/* ONLY WHAT SHINES REFLECTS. (WHY.md) */
let lite = /[?&]lite\b/.test(typeof location !== 'undefined' ? location.search : '');
export const isLite = () => lite;
const shines = (m) => m && (m.isMeshPhysicalMaterial || (m.isMeshStandardMaterial && m.metalness >= 0.5));
export function shine(root, env, k) {
  root.traverse(o => {
    for (const m of [].concat(o.material || [])) {
      if (!shines(m) || m.userData.shine) continue;
      m.userData.shine = { k: m.envMapIntensity, cc: m.clearcoat || 0 };
      if (lite) { strip(m); continue; }
      m.envMap = env; m.envMapIntensity = m.userData.shine.k * k; m.needsUpdate = true;
    }
  });
}
function strip(m) { m.envMap = null; if (m.isMeshPhysicalMaterial) m.clearcoat = 0; m.needsUpdate = true; }
/* the same material with no shine, for its shader to be made ahead (ready.js). `clone` leaves the shader's own changes behind, so they are handed over */
export function bare(m) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; if (m.userData.shine) strip(c); else c.needsUpdate = true; return c; }
/* what changes when the shine goes: a surface that reflects, and one whose relief is worked out in its shader */
export const fades = (m) => !!(m && (m.userData.shine || m.userData.relief));
/* for as long as `f` runs a shader asked for is the plain one: the surfaces ask `isLite` as theirs is made */
export function asLite(f) { const was = lite; lite = true; try { return f(); } finally { lite = was; } }
/* turn lite on for good: every material already shining is stripped, and everything built after starts stripped */
export function goLite(...roots) {
  lite = true;
  for (const r of roots) r.traverse(o => { for (const m of [].concat(o.material || [])) if (m && m.userData.shine) strip(m); else if (m && m.userData.relief) m.needsUpdate = true; });
}

/* the shared surfaces */
export const chrome = () => new THREE.MeshStandardMaterial({ color: 0xf2eeee, metalness: 1, roughness: 0.12 });
export const lacquer = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.06, ...o });
export const glassy = (o) => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.2, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide, ...o });

/* A TAP HANDLE: tapered, rounded at the top, with a gold band near the top and one at the collar. Height 1, foot at 0. */
export function handleGeometry(segs = 28) {
  const pts = [[0, 0], [0.09, 0], [0.1, 0.07], [0.14, 0.84], [0.15, 0.9], [0.14, 0.95], [0.085, 0.995], [0, 1]];
  return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), segs);
}
/* A NONIC PINT, from the brand mark: the profile of its outside wall, foot at 0, rim at 1. */
export function pintGeometry(segs = 20) {
  const pts = [[0, 0], [0.245, 0], [0.255, 0.02], [0.337, 0.79], [0.372, 0.857], [0.357, 0.94], [0.367, 1], [0.347, 1], [0.337, 0.94], [0.32, 0.8], [0.235, 0.1], [0, 0.09]];
  return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), segs);
}

/* lean a facing by a slope given along a painting's own two ways */
export const LEAN = `
vec3 lean(vec3 n, vec2 uv, vec2 g) {
  vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition); vec2 s = dFdx(uv), t = dFdy(uv);
  vec3 q = cross(b, n), p = cross(n, a), T = q * s.x + p * t.x, B = q * s.y + p * t.y; float m = max(dot(T, T), dot(B, B));
  return m == 0.0 ? n : normalize(n + (T * g.x + B * g.y) * inversesqrt(m));
}
`;
export const after = (s, at, add) => { if (!s.includes(at)) throw new Error('no ' + at); return s.replace(at, at + '\n' + add); };
export const HASH2 = 'float h21(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\n';
/* POLISHED METAL HAS BEEN TOUCHED: duller in soft blotches, so it shines here and not there */
export function prints(mat) {
  mat.userData.relief = true;
  mat.onBeforeCompile = (sh) => {
    if (lite) return;
    sh.vertexShader = after(after(sh.vertexShader, '#include <common>', 'varying vec3 vPr;'), '#include <begin_vertex>', 'vPr = position * 9.0;');
    sh.fragmentShader = after(after(sh.fragmentShader, '#include <common>', 'varying vec3 vPr;'), '#include <roughnessmap_fragment>', 'roughnessFactor += 0.15 * smoothstep(0.1, 0.9, 0.5 + 0.5 * sin(vPr.x * 0.9 + 2.1 * sin(vPr.z * 0.37)) * sin(vPr.z * 0.61 + 1.9 * sin(vPr.y * 0.8 + vPr.z * 0.23)));');
  };
  mat.customProgramCacheKey = () => 'pr' + lite;
  return mat;
}

/* the bench's things in relief. (WHY.md) */
const CUT = (k) => `
 if (vMapUv.x < 0.0) {
 float w = 1.0 - smoothstep(0.7, 1.6, max(fwidth(pxu.x), fwidth(pxu.y)) * 38.0); bool cr = pxk > 1.5 && pxk < 2.5; vec2 q = (cr ? pxu.yx : pxu) * 38.0, s = vec2(0.0), pf = floor(q + 0.001);
 if (pxk < 0.5 || cr) { float e = fract(q.y / 2.0); s = vec2(0.0, (fract(sin(floor(pf.y / 2.0) * 57.3) * 917.1) - 0.5) * 0.16 + (e < 0.2 ? -0.17 : e > 0.8 ? 0.17 : 0.0) * w); }
 else if (pxk > 2.5 && pxk < 3.5) s = 0.45 * w * vec2(sin(q.x * 3.14159), sin(q.y * 3.14159));
 else if (pxk > 3.5) s = 0.6 * w * (vec2(h21(floor(pf / 4.0)), h21(floor(pf / 4.0) + 7.0)) - 0.5);
 s *= ${k.toFixed(2)}; if (cr) s = s.yx;
 pxG = pxa.y > pxa.x && pxa.y > pxa.z ? vec3(s.x, 0.0, s.y) : pxa.x > pxa.z ? vec3(0.0, s.y, s.x) : vec3(s.x, s.y, 0.0);
 } else {
 vec2 dx = dFdx(vMapUv), dy = dFdy(vMapUv); const vec3 lum = vec3(0.35, 0.5, 0.15); float l0 = dot(sampledDiffuseColor.rgb, lum), o = 0.6 / 512.0;
 pxB = 1.1 * vec2(l0 - dot(textureGrad(map, vMapUv + vec2(o, 0.0), dx, dy).rgb, lum), l0 - dot(textureGrad(map, vMapUv + vec2(0.0, o), dx, dy).rgb, lum));
 }`;
/* a varnished top is old and glasses have stood on it */
const DENTS = (k) => `
 if (pxa.y > 0.9) { const float old = ${k.toFixed(2)};
 pxG += 0.05 * old * vec3(cos(vPxW.x * 11.0 + 2.0 * sin(vPxW.z * 5.0)), 0.0, cos(vPxW.z * 9.0 + 2.0 * sin(vPxW.x * 6.0)));
 for (int i = 0; i < 2; i++) { float c = i == 0 ? 0.31 : 0.43; vec2 g = floor(vPxW.xz / c), r = vPxW.xz - (g + 0.25 + 0.5 * vec2(h21(g + 3.0), h21(g + 9.0))) * c; float d = length(r), R = i == 0 ? 0.03 : 0.046; vec2 n = r / max(d, 1e-4);
 if (i == 0) pxG += vec3(n.x, 0.0, n.y) * -0.22 * old * smoothstep(0.0, R, d) * (1.0 - smoothstep(R, R * 1.6, d));
 else if (h21(g) < 0.42) { float k = 1.0 - smoothstep(0.003, 0.009, abs(d - R)); pxG += vec3(n.x, 0.0, n.y) * k * sign(d - R) * 0.7 * old; diffuseColor.rgb *= 1.0 - 0.4 * k * old; } }
 }`;
/* AND THE DARK BETWEEN THINGS, in the room only (`uTop.w`). (WHY.md) */
const DEEP = `
 if (uTop.w > 0.0) {
 float zin = step(uRoom.z - 0.1, vPxW.z) * step(vPxW.z, uRoom.w + 0.1), bd = vPxW.x - uRoom.y, up = step(pxa.y, 0.6), k = 1.0 - 0.32 * up * exp(-max(0.0, vPxW.y) * 10.0);
 if (vPxW.y < uTop.x - 0.05 && bd < 0.2 && bd > -0.04) k *= 1.0 - 0.62 * zin * smoothstep(0.42, 0.0, uTop.x - 0.07 - vPxW.y) * (1.0 - smoothstep(0.05, 0.2, bd));
 if (vPxW.y > 0.6 && vPxW.x < -3.4) k *= 1.0 - 0.5 * zin * exp(-max(0.0, vPxW.x + 4.0) * 7.0) * step(vPxW.y, 2.1);
 diffuseColor.rgb *= k;
 }`;
/* LIGHT THROUGH A THING: beer in a glass, a lampshade over its bulb. (WHY.md) */
export function backlit(mat, k, y0, y1) {
 mat.userData.relief = true;
 mat.onBeforeCompile = (sh) => {
 if (lite) return;
 sh.vertexShader = after(after(sh.vertexShader, '#include <common>', 'varying float vBk;'), '#include <begin_vertex>', `vBk = 1.0 - clamp((position.y - ${y0.toFixed(3)}) / ${(y1 - y0).toFixed(3)}, 0.0, 1.0);`);
 sh.fragmentShader = after(after(sh.fragmentShader, '#include <common>', 'varying float vBk;'), '#include <emissivemap_fragment>', `{ vec3 c = diffuseColor.rgb; float hi = max(c.r, max(c.g, c.b)), sat = (hi - min(c.r, min(c.g, c.b))) / max(hi, 0.02), e = abs(dot(normal, normalize(vViewPosition))); totalEmissiveRadiance += c * (0.25 + c * vec3(1.5, 1.1, 0.8)) * sat * ${k.toFixed(2)} * (0.35 + 0.65 * e * e) * (0.3 + 0.9 * vBk * vBk); }`);
 };
 mat.customProgramCacheKey = () => 'bk' + k + y0 + y1 + lite;
 return mat;
}
/* PIXEL SURFACES (the owner, 2026-12-07: "Yes pixel", of the room painted in big pixels to match the people). (WHY.md) */
export function pixelSurface(mat, size = 14) {
  const lit = !mat.isMeshBasicMaterial; if (lit) mat.userData.relief = true;
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPxW;\nvarying vec3 vPxN;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 pxw = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\npxw = instanceMatrix * pxw;\n#endif\nvPxW = (modelMatrix * pxw).xyz;\nvPxN = normalize(mat3(modelMatrix) * ' + (mat.isMeshBasicMaterial ? 'normal' : 'objectNormal') + ');');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPxW;\nvarying vec3 vPxN;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 pxa = abs(vPxN); vec2 pxu = pxa.y > pxa.x && pxa.y > pxa.z ? vPxW.xz : pxa.x > pxa.z ? vPxW.zy : vPxW.xy;
        #ifdef USE_MAP
        /* furniture made on the bench (props.js): a u below 0 names the grain, and a painted face has none of its own */
        float pxk = floor(-vMapUv.x - 0.5);
        if (vMapUv.x < 0.0) {
          vec2 pxf = floor((pxk > 1.5 && pxk < 2.5 ? pxu.yx : pxu) * 38.0 + 0.001);
          float pxs = fract(sin(dot(pxf, vec2(12.9898, 78.233))) * 43758.5453);
          float pxl = fract(sin(floor(pxf.y / 2.0) * 91.7 + floor(pxf.x / 13.0 + pxf.y * 0.37) * 17.3) * 4375.85);
          float pxt = pxk < 0.5 || pxk > 1.5 && pxk < 2.5 ? 0.86 + 0.045 * floor((0.75 * pxl + 0.25 * pxs) * 6.0)
            : pxk < 1.5 ? 0.97 + 0.03 * floor(pxs * 2.0) : pxk < 3.5 ? 0.9 + 0.1 * mod(pxf.x + pxf.y, 2.0) + 0.04 * floor(pxs * 2.0)
            : 0.8 + 0.07 * floor((0.6 * fract(sin(dot(floor(pxf / 4.0), vec2(41.3, 17.9))) * 9471.3) + 0.4 * pxs) * 5.0);
          /* far off a square is smaller than a dot on the screen: let it settle into its middle tone, so it never crawls */
          diffuseColor.rgb *= mix(pxt, 0.95, smoothstep(0.7, 1.6, max(fwidth(pxu.x), fwidth(pxu.y)) * 38.0));
        }
        #else
        vec3 pxq = floor(vPxW * ${size.toFixed(1)} + 0.001);
        vec2 pxc = pxa.y > pxa.x && pxa.y > pxa.z ? pxq.xz : pxa.x > pxa.z ? pxq.zy : pxq.xy;
        float pxh = fract(sin(dot(pxc, vec2(12.9898, 78.233))) * 43758.5453);
float pxr = fract(sin(floor(pxc.y / 2.0) * 91.7 + floor(pxc.x / 7.0) * 17.3) * 4375.85);
        /* one hue, a few steps of light and dark: long boards first, a little speckle on top */
        diffuseColor.rgb *= 0.82 + 0.06 * floor((0.7 * pxr + 0.3 * pxh) * 6.0);
        #endif`);
    if (!lit) return;
    let f = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nvec3 pxG = vec3(0.0); vec2 pxB = vec2(0.0);');
    f = f.replace('        #else\n        vec3 pxq', (lite ? '' : CUT(mat.userData.cut || 1) + (mat.userData.old ? DENTS(mat.userData.old) : '')) + DEEP + '\n        #else\n        vec3 pxq').replace('void main() {', HASH2 + LEAN + 'void main() {');
    if (!lite) f = after(f, '#include <clearcoat_normal_fragment_maps>', `normal = lean(normalize(normal + mat3(viewMatrix) * pxG), vMapUv, pxB);
      #ifdef USE_CLEARCOAT
      clearcoatNormal = normalize(mix(clearcoatNormal, normal, 0.35));
      #endif`);
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => 'px' + size + (lit ? '' + lite + !!mat.map + mat.userData.old + mat.userData.cut : 'b');
  return mat;
}
