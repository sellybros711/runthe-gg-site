/* Run The Pub: snapshots. A character or a piece of furniture, rendered once in the studio light and kept as
 * a picture, for the screens that are not the game: an applicant's portrait on the hire card, and in the shop every
 * piece, upgrade, level, surface and wall there is to buy. Each is built by the room's own code, never drawn again here, so
 * a new one gets its picture with nothing to add.
 *
 * It draws on its own small offscreen canvas, so the room's renderer and camera are never touched. Pictures are
 * made one at a time between frames (`fill` finds the <img data-snap> that are waiting and fills them), and kept
 * for the visit. */
import * as THREE from './three.min.js?v=1';
import { createPeople, peopleReady } from './people.js?v=43';
import { studio, chrome } from './look.js?v=12';
import { W, Zof, Prop, buildPiece, buildRoom, setTableLevel, patch, painted, polished, isLate, newModels, loadNew } from './room.js?v=78';
import { createBottleSet, stockOf } from './bottles.js?v=7';
import { C, drawUpgrade, wellOfLine, openBottle } from './render.js?v=133';
import { buildMap, defaultLayout } from './map.js?v=32';

export function createSnap(cfg) {
  let R = null, people = null, scene = null, cam = null, env = null, rim = null;
  const cache = new Map(), size = 384, KEEP = 200;   // more than any one page shows; past it the oldest picture goes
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
    rim = new THREE.DirectionalLight(0xff7ab0, 1.6); rim.position.set(-2.5, 2, -2); scene.add(rim);
    cam = new THREE.PerspectiveCamera(22, 1, 0.1, 40);
    people = createPeople(THREE, scene, { W: (x) => x, Zof: (y) => y, C, MAXF: 4, near: 1 });
    return true;
  }
  const shot = () => { R.render(scene, cam); return R.domElement.toDataURL('image/png'); };

  /* a person from the waist up, turned a little toward you: their own look, or a uniform in opts. `full` stands them in
     the picture head to toe, for a build. */
  function person(look, opts, full) {
    if (!peopleReady() || !init()) return null;
    people.begin(); const at = people.put('snap', 0, 0, 0.35, 'stand', 0.6, 0, look, opts || {}, 1); people.end();
    /* frame the head and shoulders around the head bone the rig reports */
    const hy = at && at.head && isFinite(at.head.y) && at.head.y > 0.3 && at.head.y < 4 ? at.head.y : 1.6;
    cam.fov = 24; cam.near = 0.1; cam.far = 40; cam.updateProjectionMatrix();
    if (full) { cam.position.set(0.6, hy * 0.6 + 0.4, 4.4); cam.lookAt(0, hy * 0.6, 0); }
    else { cam.position.set(0.35, hy + 0.36, 2.5); cam.lookAt(0, hy + 0.12, 0); }
    const url = shot();
    people.begin(); people.end();
    return url;
  }

  /* ANYTHING ELSE. The model stands where the room puts it. The camera looks at it from the side it faces and backs off until
     every corner of it is inside the picture. */
  const FROM = { floor: [1.9, 1.55, 2.4], wall: [0.55, 0.3, 2.4], bar: [2.4, 1.2, 1.6], top: [1.6, 2.2, 1.1], side: [2.6, 0.1, 0.5], flat: [0, 0, 1], floor2: [0.7, 2.6, 1.2], room: [1.9, 2.4, 2.4] };
  const v = new THREE.Vector3(), box = new THREE.Box3();
  /* its corners: every point of every mesh (a glow is light, not a shape) */
  function points(g) {
    const out = [];
    g.updateMatrixWorld(true);
    g.traverse(o => {
      if (!o.isMesh || !o.geometry.attributes.position) return;
      const p = o.geometry.attributes.position, put = (m) => { for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); out.push(v.x, v.y, v.z); } };
      if (o.isInstancedMesh) for (let k = 0; k < o.count; k++) { const m = new THREE.Matrix4(); o.getMatrixAt(k, m); put(m.premultiply(o.matrixWorld)); }
      else put(o.matrixWorld);
    });
    return out;
  }
  /* only the triangles whose middle passes: the end of a long thing, or the part of it that says what it is */
  function trim(g, keep) {
    g.updateMatrixWorld(true);
    g.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh) return;
      const src = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = src.attributes.position, mid = new THREE.Vector3(), out = new THREE.BufferGeometry(), on = [];
      for (let i = 0; i < p.count; i += 3) { mid.set(0, 0, 0); for (let k = 0; k < 3; k++) mid.add(v.fromBufferAttribute(p, i + k)); if (keep(mid.divideScalar(3).applyMatrix4(o.matrixWorld))) on.push(i, i + 1, i + 2); }
      for (const k in src.attributes) { const a = src.attributes[k], n = a.itemSize, arr = new Float32Array(on.length * n); on.forEach((from, to) => { for (let j = 0; j < n; j++) arr[to * n + j] = a.array[from * n + j]; }); out.setAttribute(k, new THREE.BufferAttribute(arr, n)); }
      o.geometry = out;
    });
  }
  function frame(pts, from, fill = 0.88) {
    box.makeEmpty(); for (let i = 0; i < pts.length; i += 3) box.expandByPoint(v.set(pts[i], pts[i + 1], pts[i + 2]));
    const at = box.getCenter(new THREE.Vector3()), dir = new THREE.Vector3(...from).normalize();
    let d = Math.max(0.6, box.getSize(new THREE.Vector3()).length() * 2);
    cam.fov = 24; cam.near = 0.05; cam.far = 90; cam.updateProjectionMatrix();
    for (let k = 0; k < 6; k++) {
      cam.position.copy(at).addScaledVector(dir, d); cam.lookAt(at); cam.updateMatrixWorld(true);
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      for (let i = 0; i < pts.length; i += 3) { v.set(pts[i], pts[i + 1], pts[i + 2]).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
      const half = d * Math.tan(cam.fov * Math.PI / 360), e = cam.matrixWorld.elements, mx = (x0 + x1) / 2 * half, my = (y0 + y1) / 2 * half;
      at.x += e[0] * mx + e[4] * my; at.y += e[1] * mx + e[5] * my; at.z += e[2] * mx + e[6] * my;
      d *= Math.max(x1 - x0, y1 - y0) / 2 / fill;
    }
    cam.position.copy(at).addScaledVector(dir, d); cam.lookAt(at);
  }
  /* Take the picture and let the model go. Its own lamps are left out (this studio has its own light, and one light more or
     less builds every shader again). A metal the room's renderer has given its reflections to is lent back without them: they
     live on the other canvas. */
  function take(g, from, { fill, keep, glow } = {}) {
    const lent = [];
    if (keep) trim(g, keep);
    g.traverse(o => { if (o.isLight || (o.isSprite && !(glow && keep(o.position)))) o.visible = false; for (const m of o.material ? [].concat(o.material) : []) if (m.envMap) { lent.push([m, m.envMap, m.envMapIntensity]); m.envMap = null; m.envMapIntensity = 1; } });
    scene.add(g); frame(points(g), from, fill);
    /* the pink of the neon flatters a face. On a table top it is only the wrong colour. */
    const pink = rim.color.getHex(), was = rim.intensity; rim.color.setHex(0xfff0dc); rim.intensity = 1; scene.environmentIntensity = 0.9;
    const url = shot();
    rim.color.setHex(pink); rim.intensity = was; scene.environmentIntensity = 1;
    scene.remove(g); for (const [m, e, k] of lent) { m.envMap = e; m.envMapIntensity = k; }
    g.traverse(o => { if (o.geometry) o.geometry.dispose(); for (const m of o.material ? [].concat(o.material) : []) { const own = m.map && m.map.userData.temp; if (own) m.map.dispose(); if (!m.map || own || m.map.userData.sheet) m.dispose(); } });
    return url;
  }
  /* a pub to stand things in: the one you start with, in the styles you have, with one stool, a short length of bar and a short
     shelf, so a picture of the bar top is not a picture of ten metres of it */
  const pub = (styles, more) => { const L = defaultLayout(); return { ...L, ...more, styles: { ...L.styles, ...styles }, items: [] }; };
  const short = (id) => { const m = buildMap(pub()); m.stools = m.stools.slice(0, 1); m.counter = { ...m.counter, y0: id === 'shelf' ? 11.4 : 10.6, y1: 12.2 }; return m; };

  /* something you furnish with, on the floor or on the wall. A table wears its level. */
  const PART = { disco: (q) => q.y < 2.78, stage: (q) => q.y < 1.55 && !(q.z < Zof(1.6) && Math.abs(Math.abs(q.x - W(1)) - 0.9) < 0.12 && q.y > 0.4) };   // most of a mirror ball is its cord, and the truss over the stage would shrink what stands on it
  function piece(id, lv, fin) {
    const def = cfg.items[id]; if (!def || !init()) return null;
    const wall = def.cat === 'wall', was = setTableLevel(lv || 1);
    const g = buildPiece(wall ? buildMap(pub()) : null, wall ? { id, fin, wall: 'b', at: 6.5 } : { id, fin, gx: 0, gy: 0, rot: 0 }, cfg);
    setTableLevel(was);
    return take(g, wall ? FROM.wall : FROM.floor, { keep: PART[id] });
  }
  /* an upgrade, or one of the three pieces that come as one, at a level */
  const UP_FROM = { jukebox: FROM.wall, tv: FROM.wall, kitchen: FROM.wall, boards: FROM.top, glassware: FROM.top, tray4: FROM.top, tray5: FROM.top, tray6: FROM.top };
  const POURS = { shelf: 'rocks', mixers: 'rail', wine: 'wine' };
  /* the top shelf comes with a bucket of ice across the lane: the shelf is the one to look at */
  const UP_PART = { shelf: (q) => q.x < W(1), wine: (q) => q.y < 2.45 };   // and the wine's glass rack hangs on long rods
  function upgrade(id, lv = 1) {
    if (!init()) return null;
    const u = drawUpgrade(id, buildMap(pub()), cfg, () => lv, chrome());
    if (u.b.p.length) u.g.add(u.b.mesh(painted({ roughness: 0.7 })));
    if (u.m.p.length) u.g.add(u.m.mesh(polished()));
    if (u.anim) u.anim(7.6);
    /* the bottles it brings, where they will stand */
    if (POURS[id]) {
      const map = buildMap(pub()), mine = Object.values(stockOf(cfg, map, { [id]: 1 }, map, {})).filter(b => b.where === POURS[id]), set = createBottleSet(env);
      set.set(mine.map((b, i) => openBottle(b, b.where, wellOfLine(b.where, map.counter), mine.length, i))); u.g.add(set.group);
    }
    return take(u.g, UP_FROM[id] || FROM.bar, { keep: UP_PART[id] });
  }
  /* a piece of the room at a level, in the styles given: a stool, a length of the bar, a lamp */
  const AS_UP = { jukebox: 'jukebox', tv: 'tv', pass: 'kitchen' };
  const LV_FROM = { stools: FROM.floor, lamps: FROM.side, door: FROM.floor, open: FROM.wall, floor: FROM.floor2, neon: FROM.flat };
  /* the lamps hang in a row in one mesh: the first of them. The washer without its rack on the bar. */
  const LV_PART = { lamps: (q) => q.z > Zof(6) && q.y < 3.15, washer: (q) => q.x < W(1.5) };
  function level(id, lv, styles) {
    if (AS_UP[id]) return upgrade(AS_UP[id], lv);
    if (id === 'tables') return piece('table4', lv);
    if (!init()) return null;
    const room = buildRoom(short(id), pub(styles), cfg, { only: id, lv: { [id]: lv } });
    if (id === 'lamps') room.group.traverse(o => { if (o.isSprite) o.scale.multiplyScalar(0.45); });   // a halo round the bulb, inside the picture
    if (id === 'open') for (const o of room.openSign.children) o.material.opacity = 1;
    return take(room.group, LV_FROM[id] || FROM.bar, { fill: id === 'neon' ? 1 : id === 'lamps' ? 0.7 : 0.88, keep: LV_PART[id], glow: id === 'lamps' });   // a bare bulb is only a bulb once it is lit
  }
  /* a style: what wears it, a level or two up so the colour is not the dull one a new pub starts with */
  function style(kind, id) {
    if (kind === 'floor' || kind === 'walls') return init() ? take(patch(kind, id), FROM.flat, { fill: 1.02 }) : null;
    return level(kind, 3, { [kind]: id });
  }
  /* a bigger pub: the room itself with that much more of it, or the stool */
  function grown(id) {
    if (/^stool/.test(id)) return level('stools', 1);
    if (!init()) return null;
    const more = {}; for (let k = id; k; k = cfg.expand[k].needs) more[k] = 1;
    const L = pub({}, more), map = buildMap(L), cn = map.counter, g = buildRoom(map, L, cfg).group;
    /* what is new in it is lit up, so the four rooms can be told apart */
    const was = { ...more }; delete was[id]; const old = buildMap(pub({}, was)), B = new Prop(40), pb = map.patioBox;
    if (id === 'barExt') B.box(cn.x0 - 0.1, map.stoolX + 0.4, cn.y0, old.counter.y0, 0.01, 1.2, 0xffb84a);
    else if (id === 'patio') B.box(pb.x0, pb.x1, pb.y0, pb.y1, 0.01, 0.06, 0xffb84a);
    else B.box(old.w + 0.2, map.w + 0.2, 0, 14, 0.01, 0.06, 0xffb84a);
    g.add(B.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.6, depthWrite: false })));
    return take(g, FROM.room, { fill: 0.93 });
  }
  function make(key) {
    const [kind, a, b, c] = key.split(':'), read = (t) => t ? JSON.parse(decodeURIComponent(t)) : {};
    if (kind === 'p') return person(+a, read(b), c === 'full');
    if (kind === 'i') return piece(a, +b, c);
    if (kind === 'u') return upgrade(a);
    if (kind === 'l') return level(a, +b, read(c));
    if (kind === 's') return style(a, b);
    if (kind === 'x') return grown(a);
    return null;
  }
  /* the key for a piece at a level, in the pub's own styles */
  /* FILL THE PICTURES in a container: what is kept at once, the rest one per frame, those on screen first. More than one
     container can be waiting (a card over the shop), and the last to ask goes first. `stop` forgets one that has closed. */
  const roots = [];
  let busy = false;
  const put = (im) => { const u = cache.get(im.dataset.snap); if (u && im.src !== u) { im.src = u; im.classList.add('on'); } };
  const stop = (root) => { const i = roots.indexOf(root); if (i >= 0) roots.splice(i, 1); };
  function fill(root) { stop(root); roots.push(root); for (const im of root.querySelectorAll('img[data-snap]')) put(im); go(); }
  let asked = false; const lateKey = (k) => k[0] === 'i' && isLate(cfg.items[k.split(':')[1]]);
  function go() {
    if (busy) return;
    let next = null;
    while (roots.length && !next) {
      const all = [...roots[roots.length - 1].querySelectorAll('img[data-snap]')].filter(im => !cache.has(im.dataset.snap)), left = newModels() ? all : all.filter(im => !lateKey(im.dataset.snap));
      /* only pieces that have not arrived are left: ask for them, and come back */
      if (all.length && !left.length) { if (!asked) { asked = true; loadNew().then((N) => setTimeout(() => { asked = false; go(); }, N ? 0 : 3000)); } return; }
      next = left.find(im => { const b = im.getBoundingClientRect(); return b.width && b.bottom > 0 && b.top < innerHeight; }) || left[0] || null;
      if (!next) roots.pop();
    }
    if (!next) return;
    busy = true;
    requestAnimationFrame(() => {
      const k = next.dataset.snap, u = make(k);
      busy = false;
      if (!u && k[0] === 'p') { setTimeout(go, 400); return; }   // a person waits for the models
      if (cache.size >= KEEP) cache.delete(cache.keys().next().value);
      cache.set(k, u || '');   // '' is a thing that cannot be drawn: its place stays empty, and the browser check says so
      for (const r of roots) for (const im of r.querySelectorAll('img[data-snap]')) if (im.dataset.snap === k) put(im);
      go();
    });
  }
  /* PICTURES TAKEN AHEAD, one at a time and only while no page is waiting for its own: a card then opens with them already on it */
  let ahead = [], walking = false;
  function warm(keys) {
    ahead = ahead.concat(keys.filter(k => !cache.has(k) && !ahead.includes(k))); if (walking) return; walking = true;
    const next = () => { if (!ahead.length) { walking = false; return; } if (busy || roots.length || document.hidden) { setTimeout(next, 400); return; } const k = ahead.shift(); if (!cache.has(k)) { const u = make(k); if (u) cache.set(k, u); } setTimeout(next, 160); }; next();
  }
  return { fill, stop, warm, get: (k) => cache.get(k) };
}
