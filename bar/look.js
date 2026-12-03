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
export function handleGeometry() {
  const pts = [[0, 0], [0.09, 0], [0.1, 0.07], [0.14, 0.84], [0.15, 0.9], [0.14, 0.95], [0.085, 0.995], [0, 1]];
  return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 28);
}
/* A NONIC PINT, from the brand mark: the profile of its outside wall, foot at 0, rim at 1. */
export function pintGeometry(segs = 20) {
  const pts = [[0, 0], [0.245, 0], [0.255, 0.02], [0.337, 0.79], [0.372, 0.857], [0.357, 0.94], [0.367, 1], [0.347, 1], [0.337, 0.94], [0.32, 0.8], [0.235, 0.1], [0, 0.09]];
  return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), segs);
}
