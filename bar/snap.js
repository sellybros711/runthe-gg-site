/* Run The Pub: snapshots. A character or a piece of furniture, rendered once in the studio light and kept as
 * a picture, for the screens that are not the game: an applicant's portrait on the hire card, a piece's
 * picture in the shop.
 *
 * It draws on its own small offscreen canvas, so the room's renderer and camera are never touched. Pictures are
 * made one at a time between frames (`fill` finds the <img data-snap> that are waiting and fills them), and kept
 * for the visit. */
import * as THREE from '/assets/vendor/three-0.180.0/three.module.min.js';
import { createPeople, peopleReady } from './people.js?v=25';
import { studio } from './look.js?v=4';
import { buildPiece } from './room.js?v=41';
import { C } from './render.js?v=96';

export function createSnap(cfg) {
  let R = null, people = null, scene = null, cam = null, env = null;
  const cache = new Map(), size = 384;
  function init() {
    if (R) return true;
    try {
      const canvas = document.createElement('canvas'); canvas.width = size; canvas.height = size;
      R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
      R.setPixelRatio(1); R.setSize(size, size, false);
      R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.2;
      R.setClearColor(0x000000, 0);
    } catch (e) { R = null; return false; }
    scene = new THREE.Scene(); env = studio(R); scene.environment = env;
    scene.add(new THREE.HemisphereLight(0xffe2c4, 0x2a1810, 1.1));
    const key = new THREE.DirectionalLight(0xffd2a0, 2.4); key.position.set(1.6, 3, 3); scene.add(key);
    const rim = new THREE.DirectionalLight(0xff7ab0, 1.6); rim.position.set(-2.5, 2, -2); scene.add(rim);
    cam = new THREE.PerspectiveCamera(22, 1, 0.1, 40);
    people = createPeople(THREE, scene, { W: (x) => x, Zof: (y) => y, C, MAXF: 4 });
    return true;
  }
  const shot = () => { R.render(scene, cam); return R.domElement.toDataURL('image/png'); };

  /* a person from the waist up, turned a little toward you: their own look, or a uniform in opts */
  /* `full` is head to toe, for a piece worn below the belt */
  function person(look, opts, full) {
    if (!peopleReady() || !init()) return null;
    people.begin(); const at = people.put('snap', 0, 0, 0.35, 'stand', 0.6, 0, look, opts || {}, 1); people.end();
    /* frame the head and shoulders around the head bone the rig reports */
    const hy = at && at.head && isFinite(at.head.y) && at.head.y > 0.3 && at.head.y < 4 ? at.head.y : 1.6;
    cam.fov = 24; cam.updateProjectionMatrix();
    cam.position.set(0.35, hy + 0.36, 2.5); cam.lookAt(0, hy + 0.12, 0);
    if (full) { cam.fov = 26; cam.updateProjectionMatrix(); cam.position.set(1.0, 1.35, 3.9); cam.lookAt(0, 0.84, 0); }
    const url = shot();
    people.begin(); people.end();
    return url;
  }
  /* a floor piece, from up and to the side, framed to fit */
  function piece(id) {
    if (!init() || !cfg.items[id] || cfg.items[id].cat === 'wall') return null;
    const g = buildPiece(null, { id, gx: 0, gy: 0, rot: 0 }, cfg); scene.add(g);
    const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    const r = Math.max(s.x, s.y, s.z) * 0.62 + 0.1;
    cam.fov = 30; cam.updateProjectionMatrix();
    cam.position.set(c.x + r * 1.9, c.y + r * 1.55, c.z + r * 2.4); cam.lookAt(c);
    const url = shot();
    scene.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    return url;
  }
  function make(key) {
    const [kind, a, b] = key.split(':');
    if (kind === 'p') { const o = b ? JSON.parse(decodeURIComponent(b)) : {}; return person(+a, o); }
    if (kind === 'f') return person(+a, JSON.parse(decodeURIComponent(b || '{}')), true);
    if (kind === 'i') return piece(a);
    return null;
  }
  /* the key for a person: their look, and the options people.js draws them with */
  const personKey = (look, opts, full) => (full ? 'f:' : 'p:') + (look | 0) + ':' + encodeURIComponent(JSON.stringify(opts || {}));
  /* fill the pictures in a container: what is kept at once, the rest one per frame */
  let busy = false;
  function fill(root) {
    const imgs = [...root.querySelectorAll('img[data-snap]')];
    for (const im of imgs) { const u = cache.get(im.dataset.snap); if (u && im.src !== u) { im.src = u; im.classList.add('on'); } }
    if (busy) return;
    const next = imgs.find(im => !cache.has(im.dataset.snap));
    if (!next) return;
    busy = true;
    requestAnimationFrame(() => {
      busy = false;
      const k = next.dataset.snap, u = make(k);
      if (u) cache.set(k, u);
      else if (k[0] === 'i') cache.set(k, '');   // a piece that cannot be drawn: its icon stays
      if (u || k[0] === 'i') fill(root); else setTimeout(() => fill(root), 400);   // a person waits for the models
    });
  }
  return { fill, personKey, get: (k) => cache.get(k) };
}
