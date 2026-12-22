/* Run The Pub: the rendered look (the owner, 2026-12-02, of the 3D pour mark: "I want our game to have the
 * same rendered 3d look to it").
 *
 * Everything shiny in the game reflects one small studio: a soft box overhead, a warm card on the right, a pink
 * neon wall on the left and an amber glow low behind. It is the same studio the brand mark was rendered in, so
 * chrome, lacquer, glass and beer catch the same pink and amber light in the room, up close and in the logo.
 *
 * The studio is made once per renderer and turned into a prefiltered environment map. The shared materials are
 * here so the room, the close-up and the decor all read as one set. Drawing only. */
import * as THREE from '/assets/vendor/three-0.180.0/three.module.min.js';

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

/* ONLY WHAT SHINES REFLECTS. The studio is given to metal, lacquer and glass one material at a time, never to the
   whole scene, so the floor, the walls and the people (most of the screen) cost what they did before. `k` scales
   the reflection: the room takes it softly, the close-up at full strength.
   LITE (a phone that cannot keep up, or ?lite): no reflections and no clear coat anywhere, the look of before. */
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
/* turn lite on for good: every material already shining is stripped, and everything built after starts stripped */
export function goLite(...roots) {
  lite = true;
  for (const r of roots) r.traverse(o => { for (const m of [].concat(o.material || [])) if (m && m.userData.shine) strip(m); });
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

/* PIXEL SURFACES (the owner, 2026-12-07: "Yes pixel", of the room painted in big pixels to match the people).
   Furniture is built from plain coloured boxes, so its pixels are painted in the shader: the surface is cut
   into 7 cm squares in the room's own space, each a touch lighter or darker, in rows like boards, a few
   steps of the same hue. The light, the shadows and the shine on top stay rendered. */
export function pixelSurface(mat, size = 14) {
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
  };
  mat.customProgramCacheKey = () => 'px' + size + (mat.isMeshBasicMaterial ? 'b' : '');
  return mat;
}
