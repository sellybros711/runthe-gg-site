/* The nine fielders and the runners, for the ball in play: light bodies, posed by hand.
 *
 * One body is built once from the catcher's skinned meshes (the same MakeHuman body, rigged the same
 * way): skin, hair, the uniform, the undershirt, socks, belt and shoes merged into ONE skinned mesh,
 * a cap and a glove baked on as rigid parts of it (weighted to the head and the hand). Each figure is
 * that one geometry on its own skeleton, drawn in one draw call with one shared shader: the colour of
 * each part comes from the figure's kit (people.js kitFor: the closer's club for the fielders, the
 * hitters' club for the runners). Eyes, brows and the jersey's words are left off: at broadcast
 * distance they are a pixel or two. Shadows are soft blobs on the grass (the sun's shadow map covers
 * the plate only).
 *
 * The motion (crew.setMotion, assets/fielder.glb, built by lab/pipeline/build_people.py 'fielder'):
 *   the run      Mixamo's Jog Forward, Fast Run and Sprint (the owner's downloads), blended by speed,
 *                in place (the clip's own travel taken out), the stride's phase advanced by the
 *                distance covered, so the feet move as far as the body does
 *   standing     a little of Mixamo's Baseball Milling Idle on the trunk, arms and head
 *   the throw    the trunk and arms of the CMU Graphics Lab's baseball pitch (subject 124, take 1),
 *                its release on the plan's release, quickened for a fielder
 * and procedural posing for everything Mixamo has no clip of: the ready crouch, fielding a grounder,
 * a catch (two bone IK puts the glove's pocket on the ball), taking a throw, a tag, a dive, a leap at
 * the wall, a slide, the legs' stride in a throw. Without the clips the run and the throw are
 * procedural too. Every pose is a pure function of the plan's time, so slow motion and a skip land
 * on the same frame.
 *
 *   const crew = new Crew(scene, catcherPerson)
 *   const f = crew.figure()            a new body (hidden), crew.dress(f, kit, { tone, glove, helmet })
 *   f.place(x, y, yaw, lift)           field feet, yaw in radians (0 faces centre field)
 *   f.pose(spec)                       see Figure.pose
 */
import * as THREE from 'three';
import { figure, LIGHT } from './gfx.js?v=5';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { twoBoneIK, wpos } from './rig.js?v=1';
import { P, FT } from './units.js?v=1';
import { gloveHandWeights, GLOVE_HAND_W } from './people.js?v=72';

const PART = { skin: 0, hair: 1, uniform: 2, trim: 3, shoes: 4, belt: 5, cap: 6, gloveL: 7, gloveR: 8, brim: 9, pants: 10 };
const NPART = 11;
const HEIGHT_M = 1.86;                 // a fielder, 6 ft 1
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const lerpV = (a, b, k) => a.clone().lerp(b, k);
const dirL = (a, b, k) => a.clone().lerp(b, k).normalize();

/** What a mesh of the loaded body is, from its material (people.js loadPerson renamed them). */
function partOf(o) {
  const n = (o.material && o.material.name || '').toLowerCase(), part = o.userData.part;
  if (n.includes('eye') || n.includes('lash') || n.includes('brow') || part === 'number' || part === 'gloves') return null;
  if (n === 'skin') return PART.skin;
  // (the pants are a 'uniform' too, people.js dress: only the jersey's node is named so. A part of their own,
  // so an umpire's slacks can be grey under his dark shirt; a player's are his kit's own colour)
  if (part === 'uniform') return o.parent && /jersey/i.test(o.parent.name) ? PART.uniform : PART.pants;
  if (part === 'socks' || part === 'undershirt') return PART.trim;
  if (part === 'belt') return PART.belt;
  if (n.includes('hair') || n.includes('short')) return PART.hair;
  return PART.shoes;
}

/** A rigid piece on one bone, as merged geometry: position and normal in skeleton space. */
function rigid(geo, bone, part) {
  geo = geo.index ? geo : geo;
  const n = geo.attributes.position.count;
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4).map((_, i) => (i % 4 === 0 ? bone : 0)), 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(n * 4).map((_, i) => (i % 4 === 0 ? 1 : 0)), 4));
  geo.setAttribute('part', new THREE.Float32BufferAttribute(new Float32Array(n).fill(part), 1));
  geo.setAttribute('gloveHand', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
  geo.deleteAttribute('uv');
  return geo;
}

/** The shared body: one geometry, the bind skeleton, the measurements the poses need. */
function buildTemplate(person) {
  const meshes = person.meshes.filter((m) => m.isSkinnedMesh);
  const sk = meshes[0].skeleton;
  const bindM = meshes[0].bindMatrix.clone();
  const names = sk.bones.map((b) => b.name);
  const index = Object.fromEntries(names.map((n, i) => [n, i]));
  const parts = [];
  for (const m of meshes) {
    const part = partOf(m);
    if (part == null) continue;
    const g = new THREE.BufferGeometry();
    // (the body as loaded: the set's own may be the finer surface, gfx.js smoothGeometry)
    const src = m.geometry.userData.coarse || m.geometry;
    // meshopt stores positions and normals quantized: read them out as plain floats
    const f32 = (a) => { const o = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { o[i * 3] = a.getX(i); o[i * 3 + 1] = a.getY(i); o[i * 3 + 2] = a.getZ(i); } return new THREE.Float32BufferAttribute(o, 3); };
    g.setAttribute('position', f32(src.attributes.position));
    g.setAttribute('normal', f32(src.attributes.normal));
    // skinIndex comes as whatever type glTF stored; one type for the merge
    const si = src.attributes.skinIndex, sw = src.attributes.skinWeight;
    const siA = new Uint16Array(si.count * 4), swA = new Float32Array(sw.count * 4);
    for (let i = 0; i < si.count; i++) for (let k = 0; k < 4; k++) { siA[i * 4 + k] = si.getComponent(i, k); swA[i * 4 + k] = sw.getComponent(i, k); }
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(siA, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(swA, 4));
    g.setAttribute('part', new THREE.Float32BufferAttribute(new Float32Array(si.count).fill(part), 1));
    // each vertex's weight on the glove hand's bones, left and right (people.js gloveHandWeights): the
    // hand under a glove is not drawn (figureMaterial), the bare one is
    const hl = gloveHandWeights(src, names, 'l'), hr = gloveHandWeights(src, names, 'r'), gh = new Float32Array(si.count * 2);
    for (let i = 0; i < si.count; i++) { gh[i * 2] = hl[i]; gh[i * 2 + 1] = hr[i]; }
    g.setAttribute('gloveHand', new THREE.Float32BufferAttribute(gh, 2));
    // (the whole body: the set's catcher draws his own without his glove hand, people.js gloveHandOff)
    const ix = src.userData.fullIndex || src.index;
    g.setIndex(ix ? new THREE.Uint32BufferAttribute(Uint32Array.from(ix.array), 1) : null);
    g.applyMatrix4(m.bindMatrix);              // into skeleton space
    parts.push(g);
  }
  // the bones' bind pose in skeleton space, from the inverse bind matrices. gltfpack quantizes the
  // positions (the skeleton space is then in its integer units): everything is brought to metres
  // here (a 1.8 m body), so the glove, the cap and every offset below can be said in metres
  let world = sk.boneInverses.map((m) => m.clone().invert());
  const box0 = new THREE.Box3();
  for (const g of parts) { g.computeBoundingBox(); box0.union(g.boundingBox); }
  const S = 1.8 / (box0.max.y - box0.min.y);
  const Sm = new THREE.Matrix4().makeScale(S, S, S);
  for (const g of parts) g.applyMatrix4(Sm);
  // (the skeleton space scaled: every bone's frame keeps its own units, so a clip's pelvis travel,
  // given in the root bone's frame, still means what it meant)
  world = world.map((m) => Sm.clone().multiply(m));
  // measure the head and the left hand from the skin they carry (bind pose)
  const merged0 = mergeGeometries(parts.map((g) => (g.index ? g : g)));
  const box = (boneName, minW = 0.5) => {
    const b = new THREE.Box3(), bi = index[boneName], pos = merged0.attributes.position, si = merged0.attributes.skinIndex, sw = merged0.attributes.skinWeight, pt = merged0.attributes.part, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      if (pt.getX(i) !== PART.skin) continue;
      let w = 0; for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === bi) w += sw.getComponent(i, k);
      if (w >= minW) b.expandByPoint(v.fromBufferAttribute(pos, i));
    }
    return b;
  };
  const all = new THREE.Box3().setFromBufferAttribute(merged0.attributes.position);
  const modelH = all.max.y - all.min.y;
  const head = box('head');
  const hc = head.getCenter(V()), hs = head.getSize(V());
  // the cap: a crown over the top of the skull, a brim out over the brows (the bind pose faces +z)
  const crown = new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI * 0.55);
  crown.scale(hs.x * 0.56, hs.y * 0.5, hs.z * 0.6).translate(hc.x, hc.y + hs.y * 0.08, hc.z - hs.z * 0.03);
  const brim = new THREE.CylinderGeometry(hs.x * 0.5, hs.x * 0.5, hs.y * 0.025, 14, 1, false, -Math.PI * 0.42, Math.PI * 0.84);
  brim.scale(1, 1, 1.25).translate(hc.x, hc.y + hs.y * 0.16, hc.z + hs.z * 0.18);
  for (const g of [crown, brim]) g.deleteAttribute('uv');
  parts.push(rigid(crown, index.head, PART.cap), rigid(brim, index.head, PART.brim));
  // the gloves: a leather pad on each hand's palm side, fingers up (one is hidden per figure). Each
  // glove's frame and half sizes in skeleton space are kept (gloves) for lab/pipeline/check-mitt.mjs
  const gloves = {};
  for (const s of ['l', 'r']) {
    const hb = box(`hand_${s}`, 0.3), c = hb.getCenter(V());
    const hand = world[index[`hand_${s}`]], mid = world[index[`middle_01_${s}`]];
    const hp = V().setFromMatrixPosition(hand), mp = V().setFromMatrixPosition(mid);
    const along = mp.clone().sub(hp).normalize();
    const out = V(s === 'l' ? 1 : -1, 0, 0);           // the A pose: the palm faces the body
    const side = V().crossVectors(along, out).normalize();
    // a fielder's glove is far bigger than the hand: about 28 cm long, 20 wide, a pocket in front of the palm
    const g = new THREE.SphereGeometry(1, 14, 10), half = V(0.09, 0.135, 0.05);
    g.scale(half.x, half.y, half.z);
    const frame = new THREE.Matrix4().makeBasis(side, along, out).setPosition(c.clone().addScaledVector(along, 0.075).addScaledVector(out, -0.045));
    g.applyMatrix4(frame);
    gloves[s] = { frame, half };
    g.deleteAttribute('uv');
    parts.push(rigid(g, index[`hand_${s}`], s === 'l' ? PART.gloveL : PART.gloveR));
  }
  for (const g of parts) {
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
    else if (!(g.index.array instanceof Uint32Array)) g.setIndex(new THREE.Uint32BufferAttribute(Uint32Array.from(g.index.array), 1));
    for (const k of ['position', 'normal']) { const a = g.attributes[k]; if (!(a.array instanceof Float32Array)) g.setAttribute(k, new THREE.Float32BufferAttribute(Float32Array.from(a.array), 3)); }
  }
  const geometry = mergeGeometries(parts);
  geometry.computeBoundingSphere();
  merged0.dispose();
  // the same body for a figure far off (crew.lod): about a tenth of the triangles
  const lod = clusterLod(geometry, LOD_CELL);
  // where the glove's pocket and the bare hand's ball sit, in each hand's own frame
  const pocket = (s) => {
    const hb = box(`hand_${s}`, 0.3), c = hb.getCenter(V());
    return c.applyMatrix4(world[index[`hand_${s}`]].clone().invert());
  };
  return { geometry, lod, names, index, parents: sk.bones.map((b) => names.indexOf(b.parent && b.parent.name)), world, inverses: world.map((m) => m.clone().invert()), modelH, foot: Math.min(world[index.foot_l].elements[13], world[index.foot_r].elements[13]) - all.min.y, minY: all.min.y, pocketL: pocket('l'), pocketR: pocket('r'), gloves };
}

/** A coarse copy of a skinned geometry by vertex clustering: every vertex snapped to a cell of `cell`
    metres (by part, so a cap never melts into a sleeve), the cell's vertices merged into one at their
    mean place and normal with the first one's bones, and the triangles that collapse dropped. For a
    body a few dozen pixels tall, where a cell is under a pixel. Pure, made once at load. */
function clusterLod(g, cell) {
  const pos = g.attributes.position, nor = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, pt = g.attributes.part, gh = g.attributes.gloveHand;
  const map = new Int32Array(pos.count), keys = new Map(), acc = [];
  for (let i = 0; i < pos.count; i++) {
    const k = Math.round(pos.getX(i) / cell) + ',' + Math.round(pos.getY(i) / cell) + ',' + Math.round(pos.getZ(i) / cell) + ',' + pt.getX(i);
    let c = keys.get(k);
    if (c == null) { c = acc.length; keys.set(k, c); acc.push({ i, n: 0, x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0 }); }
    const a = acc[c]; a.n++; a.x += pos.getX(i); a.y += pos.getY(i); a.z += pos.getZ(i); a.nx += nor.getX(i); a.ny += nor.getY(i); a.nz += nor.getZ(i);
    map[i] = c;
  }
  const n = acc.length, P = new Float32Array(n * 3), N = new Float32Array(n * 3), SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4), PT = new Float32Array(n), GH = new Float32Array(n * 2);
  acc.forEach((a, c) => {
    P[c * 3] = a.x / a.n; P[c * 3 + 1] = a.y / a.n; P[c * 3 + 2] = a.z / a.n;
    const l = Math.hypot(a.nx, a.ny, a.nz) || 1; N[c * 3] = a.nx / l; N[c * 3 + 1] = a.ny / l; N[c * 3 + 2] = a.nz / l;
    for (let k = 0; k < 4; k++) { SI[c * 4 + k] = si.getComponent(a.i, k); SW[c * 4 + k] = sw.getComponent(a.i, k); }
    PT[c] = pt.getX(a.i);
    GH[c * 2] = gh.getX(a.i); GH[c * 2 + 1] = gh.getY(a.i);
  });
  const idx = g.index.array, out = [], seen = new Set();
  for (let t = 0; t < idx.length; t += 3) {
    const a = map[idx[t]], b = map[idx[t + 1]], c = map[idx[t + 2]];
    if (a === b || b === c || a === c) continue;
    const key = [a, b, c].sort((x, y) => x - y).join(',');
    if (seen.has(key)) continue;
    seen.add(key); out.push(a, b, c);
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  o.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4));
  o.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
  o.setAttribute('part', new THREE.Float32BufferAttribute(PT, 1));
  o.setAttribute('gloveHand', new THREE.Float32BufferAttribute(GH, 2));
  o.setIndex(new THREE.Uint32BufferAttribute(Uint32Array.from(out), 1));
  o.computeBoundingSphere();
  return o;
}

/** The material all figures share the program of: a standard material coloured per part. */
function figureMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0 });
  const kit = Array.from({ length: NPART }, () => new THREE.Color(0.5, 0.5, 0.5));
  m.userData.kit = kit;
  m.userData.hide = { value: new THREE.Vector2(0, 0) };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uKit = { value: kit };
    sh.uniforms.uHide = m.userData.hide;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float part;\nattribute vec2 gloveHand;\nvarying float vPart;\nvarying vec2 vGloveHand;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPart = part;\nvGloveHand = gloveHand;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform vec3 uKit[${NPART}];\nuniform vec2 uHide;\nvarying float vPart;\nvarying vec2 vGloveHand;`)
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );', `int pi = int(vPart + 0.5);
        if ((pi == ${PART.gloveL} && uHide.x > 0.5) || (pi == ${PART.gloveR} && uHide.y > 0.5)) discard;
        // the glove replaces the hand it is on (people.js gloveHandOff: the same hand, cut here per pixel)
        if ((vGloveHand.x >= ${GLOVE_HAND_W.toFixed(2)} && uHide.x < 0.5) || (vGloveHand.y >= ${GLOVE_HAND_W.toFixed(2)} && uHide.y < 0.5)) discard;
        vec3 kc = uKit[0];
        for (int k = 1; k < ${NPART}; k++) if (k == pi) kc = uKit[k];
        vec4 diffuseColor = vec4( kc, opacity );`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nif (pi == ${PART.skin}) roughnessFactor = 0.55; else if (pi == ${PART.shoes} || pi == ${PART.belt} || pi == ${PART.brim}) roughnessFactor = 0.45;`);
  };
  m.customProgramCacheKey = () => 'std-figure-3';
  // the rim and the cheap occlusion every body takes (gfx.js)
  return figure(m, { rim: 1 });
}

// the far body's cell (metres): 2.5 cm, under a pixel on a body below LOD_PX (inplay.js) on a phone
const LOD_CELL = 0.025;

const SKIN = [new THREE.Color('#e0b393'), new THREE.Color('#5e3d29')];
const HAIR = new THREE.Color('#1c1712');
const LEATHER = new THREE.Color('#6b3d1f');

export class Crew {
  constructor(scene, person) {
    this.scene = scene;
    this.t = buildTemplate(person);
    this.figures = [];
    // the soft shadows: one instanced quad for every figure and the ball. A figure's is a shadow the
    // sun throws: dark and round at his feet (the left of the texture), a long soft tail away from the
    // sun (shadows lays it along the light). The ball's is the round part alone.
    const c = document.createElement('canvas'); c.width = 128; c.height = 64;
    const g = c.getContext('2d');
    const tail = g.createLinearGradient(14, 0, 126, 0);
    tail.addColorStop(0, 'rgba(0,0,0,0.55)'); tail.addColorStop(0.55, 'rgba(0,0,0,0.36)'); tail.addColorStop(1, 'rgba(0,0,0,0)');
    g.filter = 'blur(5px)';
    g.fillStyle = tail; g.beginPath(); g.ellipse(66, 32, 52, 13, 0, 0, 7); g.fill();
    g.filter = 'none';
    const grd = g.createRadialGradient(22, 32, 1, 22, 32, 20);
    grd.addColorStop(0, 'rgba(0,0,0,0.5)'); grd.addColorStop(0.55, 'rgba(0,0,0,0.24)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 12, 44, 40);
    const tex = new THREE.CanvasTexture(c);
    this.blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), 48);
    // (each shadow's strength rides its instance colour: the texture is black, so the colour is free)
    this.blobs.setColorAt(0, new THREE.Color(1, 1, 1));
    this.blobs.material.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n#if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )\n  diffuseColor.a *= vColor.r;\n#endif');
    };
    this.blobs.renderOrder = 3; this.blobs.frustumCulled = false; this.blobs.count = 0;
    this.blobs.visible = false;
    scene.add(this.blobs);
    this._m = new THREE.Matrix4();
  }

  /** The clips (assets/fielder.glb, parsed): their tracks by bone, and for each run its stride (the
      distance its own capture travels in one cycle, taken out so it runs in place). */
  setMotion(gltf) {
    const names = this.t.names, idx = Object.fromEntries(names.map((n, i) => [n, i]));
    const LOOP = { sprint: 16 / 30, run: 16 / 30, jog: 25 / 30 };
    const clips = {};
    for (const a of gltf.animations) {
      const tracks = [];
      for (const tr of a.tracks) {
        const [node, prop] = tr.name.split('.');
        if (!(node in idx) || (prop !== 'quaternion' && prop !== 'position')) continue;
        if (prop === 'position' && node !== 'pelvis') continue;
        tracks.push({ i: idx[node], q: prop === 'quaternion', interp: tr.createInterpolant() });
      }
      const c = { name: a.name, dur: a.duration, period: LOOP[a.name] || a.duration, tracks };
      // (a loop's legs and pelvis close the cycle: the capture's pose a period on is not its start (the
      // thighs 18-21 degrees off in the run and the sprint), and each new stride began with that jump in one
      // frame, the runner's foot at 40-45 m/s, check-jolt.mjs. The miss, q(period)^-1 q(0), is taken in
      // over the cycle (layerClips) while it cannot be seen: a leg's while its foot is in the air, the
      // pelvis' while both are (loopFix). Spread evenly, a planted foot slid with it. The trunk and arms
      // keep their own blend over the wrap)
      if (LOOP[a.name]) { c.fix = loopFix(this.t, tracks, c.period); c.lock = c.fix.lock; }
      // the pelvis' travel over one cycle (a run goes forward; it is taken out, the bob kept)
      const pt = tracks.find((x) => !x.q);
      if (pt) {
        const p0 = V().fromArray(pt.interp.evaluate(0)), p1 = V().fromArray(pt.interp.evaluate(c.period));
        c.p0 = p0; c.drift = LOOP[a.name] ? p1.clone().sub(p0) : V();
      }
      clips[a.name] = c;
    }
    this.clips = clips;
    // a stride (two steps) in field feet, at this body's size
    const rs = new THREE.Vector3().setFromMatrixScale(this.t.world[this.t.index.Root]).x;   // the root bone's frame
    const sc = rs * HEIGHT_M / this.t.modelH;
    for (const k of ['sprint', 'run', 'jog']) if (clips[k]) clips[k].strideFt = clips[k].drift.length() * sc / FT;
  }

  /** The run's mix at a speed (feet a second): weights of jog, run and sprint, and the stride that
      mix covers. A trot is the jog whatever the speed. */
  runMix(v, trot) {
    const C = this.clips;
    let w;
    if (trot) w = { jog: 1, run: 0, sprint: 0 };
    else if (v < 9) w = { jog: 1, run: 0, sprint: 0 };
    else if (v < 16) { const k = smooth((v - 9) / 7); w = { jog: 1 - k, run: k, sprint: 0 }; }
    else { const k = smooth((v - 16) / 7); w = { jog: 0, run: 1 - k, sprint: k }; }
    const stride = w.jog * C.jog.strideFt + w.run * C.run.strideFt + w.sprint * C.sprint.strideFt;
    return { w, stride };
  }

  /** How much of the run's capture his legs take (0..1) at speed v (ft/s) and acceleration acc (ft/s^2).
      Under LEG_V a stride shortens with the speed, as a player's does: the legs a share sqrt(v / LEG_V) of the
      way from his set to the capture's stride, and (phaseTable) the stride's phase turning over at the
      speed that share of a stride covers, so the planted foot stays put. (Before, the capture came in on
      smooth(v / 6.5) while the phase ran at the whole stride's rate: at 3 ft/s the legs were less than half
      a stride and the feet slid along the grass with him.) Braking, his steps are shorter and quicker: up to
      LEG_DRIVE shorter at LEG_ACC ft/s^2. (Speeding up they are the capture's: quicker there, his head bobbed
      faster than a head moves, check-jolt.mjs pop fielder -) */
  legShare(v, acc = 0) {
    const sp = v >= LEG_V ? 1 : Math.sqrt(Math.max(0, v) / LEG_V);
    // (the drive's shorter steps at a run, not in his last slow steps onto a spot: there the stride is the
    // speed's alone. Shortened there too, the runner's planted foot slid against his foot lock as he came
    // to a stop, check-jolt.mjs skate runner run)
    // (and not on a dead stop, a pull up harder than LEG_ACC: there the set he stops into takes the legs, and his
    // steps shortened as well slid the planted foot, check-jolt.mjs skate fielder field)
    const b = -acc, k = clamp(b / LEG_ACC, 0, 1) * (1 - smooth((b - LEG_ACC) / (ACC_MAX - LEG_ACC)));
    return sp * (1 - LEG_DRIVE * k * smooth((v - LEG_V) / LEG_V));
  }

  /** A body's stride over the play: at each moment its phase (radians), the share of the capture's stride his
      legs take (legShare), his acceleration (ft/s^2: his speed's change each frame, no more than ACC_MAX, eased
      twice over ACC_N frames either side, so it never steps) and how long since he set off and until he stands.
      speedAt is his speed as drawn (a pure function of the play's time); baseAt his speed as the plan times it
      (Track.drawn off: the straight ramps). One table over the play.
      The phase is the plan's own (the base: it advances with the distance at the stride the plan's speed calls
      for, as it always has) wherever his stride is steady; through a start or a stop it turns over at the
      rate his drawn speed and shortened stride want (the planted foot stays put), its extra over the base made
      a whole number of cycles by the end of the start or stop (none when it comes to less than half of one).
      So after it he is at the very point of his stride the plan's speed has him, and every pose outside a
      start or a stop is what it was. (Integrated whole, a start's own pace moved his stride for the rest of
      his run, and with it every pose after: a head or a foot over a check-jolt.mjs limit that it had been just
      under, anywhere in the play.) shorten false: the stride as it was, its legs smooth(v / LEG_V) and its
      phase the base's (a runner: his foot lock, Figure.pose footLock, holds his planted foot instead, and
      under it the shorter strides' new touchdowns were held and let go a frame off, check-jolt.mjs skate
      runner run). */
  phaseTable(speedAt, t0, t1, trot, baseAt = speedAt, { shorten = true, plainFrom = Infinity, plain = null } = {}) {
    const dt = 1 / 60, n = Math.ceil((t1 - t0) / dt) + 2, out = new Float32Array(n), legs = new Float32Array(n), acc = new Float32Array(n);
    const v = new Float64Array(n + 2 * ACC_N);
    for (let i = 0; i < v.length; i++) v[i] = speedAt(t0 + (i - ACC_N) * dt);
    // (his acceleration each frame, no more than ACC_MAX either way, then eased twice over ACC_N frames either
    // side: a step in his speed (a walk off starting, a run carried on past the plate) reads as a push that
    // comes in and goes over a third of a second, never all at once. A plain difference over the window
    // came in whole at its edge and the lean with it, a lurch of the head, check-jolt.mjs pop runner run)
    const m = v.length, a1 = new Float64Array(m), a2 = new Float64Array(m);
    for (let i = 1; i < m - 1; i++) a1[i] = clamp((v[i + 1] - v[i - 1]) / (2 * dt), -ACC_MAX, ACC_MAX);
    const box = (src, dst) => { for (let i = 0; i < m; i++) { let sum = 0, k = 0; for (let j = Math.max(1, i - ACC_N); j <= Math.min(m - 2, i + ACC_N); j++) { sum += src[j]; k++; } dst[i] = k ? sum / k : 0; } };
    box(a1, a2); box(a2, a1);
    // the base's step and the wanted step, each frame
    const base = new Float64Array(n), want = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const t = t0 + i * dt, vi = v[i + ACC_N], vb = baseAt === speedAt ? vi : baseAt(t);
      acc[i] = a1[i + ACC_N];
      // (from plainFrom on, the stride as it always was: a fielder's glide past his track, inplay.js poseFielder;
      // the braking's shorter steps given up over PLAIN_IN before it, never in a frame)
      // (and around the moments plain(t) gives a share of, 0 to 1: a fielder's takes, inplay.js phases)
      const kp = plain ? clamp(plain(t), 0, 1) : 0, flat = t >= plainFrom || kp >= 1, kd = smooth((plainFrom - t) / PLAIN_IN);
      legs[i] = shorten && !flat ? this.legShare(vi, acc[i] * kd) * (1 - kp) + smooth(vi / LEG_V) * kp : smooth(vi / LEG_V);
      if (!this.clips) continue;
      base[i] = 2 * Math.PI * vb * dt / this.runMix(vb, trot).stride;
      want[i] = shorten && !flat ? (2 * Math.PI * vi * dt / (this.runMix(vi, trot).stride * Math.max(legs[i], LEG_MIN))) * (1 - kp) + base[i] * kp : base[i];
    }
    // each start or stop (a stretch of frames where they differ): its extra over the base, in whole cycles
    const step = new Float64Array(base);
    for (let i = 0; i < n;) {
      if (Math.abs(want[i] - base[i]) <= 1e-12) { i++; continue; }
      let j = i, extra = 0;
      while (j < n && Math.abs(want[j] - base[j]) > 1e-12) { extra += want[j] - base[j]; j++; }
      const whole = Math.round(extra / (2 * Math.PI)) * 2 * Math.PI, k = Math.abs(extra) > 1e-9 ? whole / extra : 0;
      for (let q = i; q < j; q++) step[q] = base[q] + k * (want[q] - base[q]);
      i = j;
    }
    let ph = 0;
    for (let i = 0; i < n; i++) { out[i] = ph; ph += step[i]; }
    // (seconds since he last set off from a standstill, and to his next standstill: Figure.transition)
    const since = new Float32Array(n), until = new Float32Array(n);
    for (let i = 0, last = -1e9; i < n; i++) { if (v[i + ACC_N] < STILL_V) last = i; since[i] = (i - last) * dt; }
    for (let i = n - 1, next = 1e9; i >= 0; i--) { if (v[i + ACC_N] < STILL_V) next = i; until[i] = (next - i) * dt; }
    const read = (T) => (t) => { const x = clamp((t - t0) / dt, 0, n - 1.001), i = Math.floor(x); return T[i] + (T[i + 1] - T[i]) * (x - i); };
    return { t0, dt, out, shorten, at: read(out), legs: read(legs), acc: read(acc), since: read(since), until: read(until) };
  }

  /** A new body on its own skeleton (hidden until placed). */
  figure() {
    const T = this.t;
    const bones = T.names.map((n) => { const b = new THREE.Bone(); b.name = n; return b; });
    const root = new THREE.Group();
    T.names.forEach((n, i) => {
      const p = T.parents[i];
      const local = p < 0 ? T.world[i].clone() : T.world[p].clone().invert().multiply(T.world[i]);
      local.decompose(bones[i].position, bones[i].quaternion, bones[i].scale);
      (p < 0 ? root : bones[p]).add(bones[i]);
    });
    const mat = figureMaterial();
    const mesh = new THREE.SkinnedMesh(T.geometry, mat);
    mesh.bind(new THREE.Skeleton(bones, T.inverses.map((m) => m.clone())), new THREE.Matrix4());
    mesh.boundingSphere = new THREE.Sphere(V(0, T.minY + T.modelH / 2, 0), T.modelH * 0.9);
    mesh.castShadow = false; mesh.receiveShadow = false;
    root.add(mesh);
    root.visible = false;
    this.scene.add(root);
    const f = new Figure(this, root, mesh, Object.fromEntries(bones.map((b) => [b.name, b])));
    this.figures.push(f);
    return f;
  }

  /** The body's detail for its size on screen (CSS px tall): the coarse body under px, with a margin
      either way so a figure at the edge of it does not switch every frame. */
  detail(f, px, lodPx) {
    const far = f.mesh.geometry === this.t.lod;
    const want = far ? px < lodPx * 1.15 : px < lodPx * 0.85;
    if (want !== far) f.mesh.geometry = want ? this.t.lod : this.t.geometry;
  }

  /** Colour a figure: kit from people.js kitFor, tone 0..1 the skin, glove 'l' | 'r' | null, the cap
      a batting helmet's colour on a runner (kit.cap either way). */
  dress(f, kit, o = {}) {
    const k = f.mesh.material.userData.kit;
    k[PART.skin].copy(SKIN[0]).lerp(SKIN[1], o.tone ?? 0.3);
    k[PART.hair].copy(HAIR);
    k[PART.uniform].copy(kit.base);
    k[PART.pants].copy(kit.pants || kit.base);
    k[PART.trim].copy(kit.trim);
    k[PART.shoes].set('#1a1a1a');
    k[PART.belt].copy(kit.belt);
    k[PART.cap].copy(kit.cap);
    k[PART.brim].copy(kit.cap).multiplyScalar(0.8);
    k[PART.gloveL].copy(LEATHER); k[PART.gloveR].copy(LEATHER);
    if (o.glove === 'l') f.mesh.material.userData.kit[PART.gloveL].copy(o.gloveColor || LEATHER);
    f.mesh.material.userData.hide.value.set(o.glove === 'l' ? 0 : 1, o.glove === 'r' ? 0 : 1);
    f.glove = o.glove || null;
    f.scale = (o.heightM ?? HEIGHT_M) / this.t.modelH;
  }

  /** The blobs under every visible figure, and one under the ball (fainter, smaller as it climbs). */
  shadows(ball) {
    let n = 0;
    const m = this._m, q = new THREE.Quaternion(), s = V(), o = V(), FOOT = 22 / 128, MAX = this.blobs.instanceMatrix.count - 1;
    // one tail a light (gfx.js LIGHT.tails: the sun by day, two tower banks at night), each along the
    // ground away from its light, as long as a standing man's shadow is under it and as dark as its share
    const tails = LIGHT.tails.length ? LIGHT.tails : [[LIGHT.dir, 1]];
    const col = new THREE.Color();
    let ax0 = 1, az0 = 0;
    tails.forEach(([L, k], ti) => {
      const hl = Math.hypot(L.x, L.z) || 1, ax = -L.x / hl, az = -L.z / hl;
      if (!ti) { ax0 = ax; az0 = az; }
      const len = Math.min(4.2, 0.9 + 1.75 * hl / Math.max(0.2, L.y));
      q.setFromAxisAngle(V(0, 1, 0), Math.atan2(-az, ax));
      for (const f of this.figures) {
        if (!f.root.visible || n >= MAX) continue;
        const pel = f.at;
        s.set(len, 1, 1.05);
        o.copy(P(pel.x, pel.y, 0.03));
        o.x += ax * len * (0.5 - FOOT); o.z += az * len * (0.5 - FOOT);
        m.compose(o, q, s);
        this.blobs.setMatrixAt(n, m);
        this.blobs.setColorAt(n++, col.setScalar(k));
      }
    });
    if (ball && ball.z < 70 && n <= MAX) {
      // (the ball's: the round part only, its tail squeezed away, under it as it always was)
      const r = 0.12 + Math.min(0.5, ball.z * 0.012);
      q.setFromAxisAngle(V(0, 1, 0), Math.atan2(-az0, ax0));
      s.set(r * 2.9, 1, r * 1.6);
      o.copy(P(ball.x, ball.y, 0.035));
      o.x += ax0 * r * 2.9 * (0.5 - FOOT); o.z += az0 * r * 2.9 * (0.5 - FOOT);
      m.compose(o, q, s);
      this.blobs.setMatrixAt(n, m);
      this.blobs.setColorAt(n++, col.setScalar(1));
    }
    this.blobs.count = n;
    this.blobs.instanceMatrix.needsUpdate = true;
    if (this.blobs.instanceColor) this.blobs.instanceColor.needsUpdate = true;
    this.blobs.visible = n > 0;
  }

  hide() { for (const f of this.figures) f.root.visible = false; this.blobs.visible = false; }
}

/* ------------------------------------------------------------------ one body */

const X = V(1, 0, 0), Y = V(0, 1, 0);
// the trunk, arms and head: what the throw and the idle lay on (the legs stay the run's or our own)
const UPPER = new Set(['spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'clavicle_l', 'clavicle_r', 'deltoid_l', 'deltoid_r',
  ...['l', 'r'].flatMap((s) => ['upperarm', 'upperarm_twist', 'lowerarm', 'lowerarm_twist', 'hand', 'index_01', 'index_02', 'index_03', 'middle_01', 'middle_02', 'middle_03', 'ring_01', 'ring_02', 'ring_03', 'pinky_01', 'pinky_02', 'pinky_03', 'thumb_01', 'thumb_02', 'thumb_03'].map((b) => `${b}_${s}`))]);
const _q = new THREE.Quaternion();
const _qf = new THREE.Quaternion();

/** A looped clip's seam, closed where it cannot be seen. For every bone below the trunk: the miss
    r = q(period)^-1 q(0), and g, its share taken in by each point of the cycle (LOOP_N steps, 0 at the
    start, 1 at the end). The feet are followed through the cycle by the clip's own rotations on the
    bind pose, in the root's frame, where the capture still travels: a planted foot stands still there.
    A leg takes its miss in while its foot is in the air (moving at over a fifth of its fastest, and up
    a third of its lift), the pelvis while both are (or evenly, a clip with no flight). */
const LOOP_N = 64, LOCK_IN = 3, LOCK_OUT = 16;
// the stride by speed and braking (Crew.legShare): the whole capture's stride from LEG_V ft/s; braking at
// LEG_ACC ft/s^2 and over, steps LEG_DRIVE shorter and so quicker; never under
// LEG_MIN of a stride for the phase (a body barely moving turns his stride over slowly, never fast)
const LEG_V = 6.5, LEG_DRIVE = 0.2, LEG_ACC = 25, LEG_MIN = 0.12;
// his acceleration, no more than ACC_MAX ft/s^2, eased over ACC_N frames either side (phaseTable)
const ACC_N = 6, ACC_MAX = 30;
// the lean with it: a share of the angle a body leans to push (or brake) at that rate, tan = acc / g, in
// the trunk (forward pushing, back braking)
// (a push at 0.5 of it threw a breaking fielder's head forward just over a head's speed, check-jolt.mjs pop fielder -)
const LEAN_PUSH = 0.3, LEAN_BRAKE = 0.25, G_FT = 32.17;
// a start or stop clip gives way to the cycle over its last TRANS_OUT seconds (Figure.transition)
const TRANS_OUT = 0.25;
// the braking steps of Run To Stop are played over the last STOP_SPAN seconds before he stands (the plan's pull up
// is 0.6 s where it can be), the clip's own length when that is shorter
const STOP_SPAN = 0.8, STOP_OUT = 0.2;
// the pose layers of a clip held over the run (slide, leap): a leap lays only the legs and trunk (the arms are his
// glove's reach or his raised arms)
const LEAP_BONES = new Set(['pelvis', 'spine_01', 'spine_02', 'spine_03', ...['l', 'r'].flatMap((s) => ['thigh', 'calf', 'foot', 'ball'].map((b) => `${b}_${s}`))]);
// standing still: under this speed (ft/s)
const STILL_V = 0.3;
const PLAIN_IN = 0.3;
// (the runner's foot lock: how fast the held point may follow the capture's own foot, and how far it may be
// off it, field feet a second and feet; under the skate's 4 m/s, check-jolt.mjs)
const LOCK_SLIP = 3.3, LOCK_OFF = 2.0;
function loopFix(t, tracks, period) {
  const n = t.names.length, ix = t.index;
  const local = t.world.map((w, i) => (t.parents[i] >= 0 ? t.inverses[t.parents[i]].clone().multiply(w) : w.clone()));
  const rest = local.map((m) => { const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.decompose(p, q, s); return { p, q, s }; });
  const qT = tracks.filter((x) => x.q), pT = tracks.find((x) => !x.q);
  const footAt = (time) => {
    const q = rest.map((r) => r.q.clone()), pp = rest[ix.pelvis].p.clone();
    for (const tr of qT) q[tr.i].fromArray(tr.interp.evaluate(time));
    if (pT) pp.fromArray(pT.interp.evaluate(time));
    const M = new Array(n), out = {};
    const mat = (i) => {
      if (M[i]) return M[i];
      const m = new THREE.Matrix4().compose(i === ix.pelvis ? pp : rest[i].p, q[i], rest[i].s);
      // (in the root's frame: the root and anything above the pelvis stand still)
      M[i] = i === ix.pelvis || t.parents[i] < 0 ? m : mat(t.parents[i]).clone().multiply(m);
      return M[i];
    };
    for (const s of ['l', 'r']) out[s] = new THREE.Vector3().setFromMatrixPosition(mat(ix[`foot_${s}`]));
    out.pel = new THREE.Vector3().setFromMatrixPosition(mat(ix.pelvis));
    return out;
  };
  const P = [];
  for (let k = 0; k <= LOOP_N; k++) P.push(footAt((k / LOOP_N) * period));
  // (up in the root's frame: the axis the feet hang below the pelvis along)
  const hang = new THREE.Vector3();
  for (const f of P) hang.add(f.pel.clone().sub(f.l)).add(f.pel.clone().sub(f.r));
  const ax = ['x', 'y', 'z'].sort((a, b) => Math.abs(hang[b]) - Math.abs(hang[a]))[0], sg = Math.sign(hang[ax]) || 1;
  const moving = {};
  for (const s of ['l', 'r']) {
    const v = [], h = P.map((f) => f[s][ax] * sg);
    for (let k = 0; k < LOOP_N; k++) v.push(P[k + 1][s].distanceTo(P[k][s]));
    const vmax = Math.max(...v) || 1, h0 = Math.min(...h), h1 = Math.max(...h);
    // (clear of the ground too: at toe off and touchdown a foot still low counts as planted, and the seam
    // taken in there slid it)
    moving[s] = v.map((x, k) => (x > 0.2 * vmax && Math.min(h[k], h[k + 1]) > h0 + 0.33 * (h1 - h0) ? 1 : 0));
  }
  const share = (w) => {
    const sum = w.reduce((a, x) => a + x, 0), g = new Float32Array(LOOP_N + 1);
    if (sum < 1) { for (let k = 0; k <= LOOP_N; k++) g[k] = k / LOOP_N; return g; }
    for (let k = 0; k < LOOP_N; k++) g[k + 1] = g[k] + w[k] / sum;
    g[LOOP_N] = 1;
    return g;
  };
  // (and none of it on a leg while its foot is down: the share is counted from the middle of its stance, so a
  // planted leg is the capture's own pose and the swing takes the whole seam. Counted from the cycle's start,
  // the share already taken in stood on the planted leg, and as the stride gave way to a set pose it slid
  // the foot, check-jolt.mjs skate fielder set)
  const anchor = (w, g) => {
    let best = -1, bestLen = 0;
    for (let k = 0; k < LOOP_N; k++) {
      if (w[k] || !w[(k + LOOP_N - 1) % LOOP_N]) continue;
      let len = 0;
      while (len < LOOP_N && !w[(k + len) % LOOP_N]) len++;
      if (len > bestLen) { bestLen = len; best = k; }
    }
    if (best < 0) return 0.5;
    const mid = (best + Math.floor(bestLen / 2)) % LOOP_N;
    return g[mid];
  };
  const gL = share(moving.l), gR = share(moving.r), gP = share(moving.l.map((x, k) => x * moving.r[k]));
  // (where each foot is down, for the runner's foot lock, Figure.pose footLock: the lower of the two, as the
  // pose puts the lower foot on the ground (its g0), from when it comes below the other until the other comes
  // below it, the longest such run of the cycle. Low in its own lift only, the foot the ground was set on came
  // down still swinging and skidded until the capture's own touchdown. Its weight comes in over LOCK_IN steps
  // and goes over LOCK_OUT steps after, as the swing takes the foot up and away)
  const lock = {};
  for (const s of ['l', 'r']) {
    const o = s === 'l' ? 'r' : 'l', h = P.map((f) => f[s][ax] * sg), ho = P.map((f) => f[o][ax] * sg);
    const down = []; for (let k = 0; k < LOOP_N; k++) down.push(h[k] < ho[k] ? 1 : 0);
    let td = -1, len = 0;
    for (let k = 0; k < LOOP_N; k++) {
      if (!down[k] || down[(k + LOOP_N - 1) % LOOP_N]) continue;
      let n = 0; while (n < LOOP_N && down[(k + n) % LOOP_N]) n++;
      if (n > len) { len = n; td = k; }
    }
    // (and no further than the capture's own stance: from the touchdown the foot skids to a stop, stands, and
    // the first step it moves again is the lift. Held to the end of its time as the lower foot, it was held
    // well into its swing, two feet behind where the capture had it)
    if (td >= 0) {
      const v = []; for (let k = 0; k < LOOP_N; k++) v.push(P[k + 1][s].distanceTo(P[k][s]));
      const still = (k) => v[k % LOOP_N] <= 0.2 * (Math.max(...v) || 1);
      let n = 0;
      while (n < len && !still(td + n)) n++;
      while (n < len && still(td + n)) n++;
      len = Math.max(1, n);
    }
    const w = new Float32Array(LOOP_N + 1);
    if (td >= 0) {
      for (let j = 0; j < len; j++) w[(td + j) % LOOP_N] = Math.min(1, (j + 1) / LOCK_IN);
      for (let j = 0; j < LOCK_OUT; j++) { const x = 1 - (j + 1) / (LOCK_OUT + 1); w[(td + len + j) % LOOP_N] = Math.max(w[(td + len + j) % LOOP_N], x * x * (3 - 2 * x)); }
    }
    w[LOOP_N] = w[0];
    lock[s] = { w, td: td < 0 ? 0 : td / LOOP_N };
  }
  const oL = anchor(moving.l, gL), oR = anchor(moving.r, gR);
  const fix = [];
  for (const tr of qT) {
    const name = t.names[tr.i];
    if (UPPER.has(name)) continue;
    const q0 = new THREE.Quaternion().fromArray(tr.interp.evaluate(0)), q1 = new THREE.Quaternion().fromArray(tr.interp.evaluate(period));
    const r = q1.invert().multiply(q0);
    if (r.w < 0) r.set(-r.x, -r.y, -r.z, -r.w);
    const ang = 2 * Math.acos(Math.min(1, r.w)), sn = Math.sqrt(Math.max(0, 1 - r.w * r.w));
    const axis = sn > 1e-6 ? new THREE.Vector3(r.x / sn, r.y / sn, r.z / sn) : new THREE.Vector3(1, 0, 0);
    const side = /_l$/.test(name) ? 'l' : /_r$/.test(name) ? 'r' : null;
    fix.push({ i: tr.i, axis, ang, g: side === 'l' ? gL : side === 'r' ? gR : gP, off: side === 'l' ? oL : side === 'r' ? oR : 0.5 });
  }
  fix.lock = lock;
  return fix;
}
/** A seam's correction at a share u of the cycle (loopFix): its rotation turned by the share taken in, less
    the share at the anchor. Any constant there leaves the loop closed: it is the same at both ends. */
function loopTurn(f, u, out) {
  const x = Math.min(LOOP_N - 1e-6, Math.max(0, u * LOOP_N)), k = Math.floor(x);
  const g = f.g[k] + (f.g[k + 1] - f.g[k]) * (x - k);
  return out.setFromAxisAngle(f.axis, f.ang * (g - f.off));
}

export class Figure {
  constructor(crew, root, mesh, bones) {
    Object.assign(this, { crew, root, mesh, bones });
    this.bind = Object.values(bones).map((b) => [b, b.position.clone(), b.quaternion.clone()]);
    this.list = crew.t.names.map((n) => bones[n]);
    this.qa = this.list.map(() => new THREE.Quaternion()); this.qb = this.list.map(() => new THREE.Quaternion()); this.qc = this.list.map(() => new THREE.Quaternion());
    this.qp = this.list.map(() => new THREE.Quaternion());
    this.at = { x: 0, y: 0 };
    this.scale = HEIGHT_M / crew.t.modelH;
    root.updateMatrixWorld(true);
    const B = bones;
    this.len = {
      thigh: wpos(B.thigh_l).distanceTo(wpos(B.calf_l)), shin: wpos(B.calf_l).distanceTo(wpos(B.foot_l)),
      upper: wpos(B.upperarm_l).distanceTo(wpos(B.lowerarm_l)), fore: wpos(B.lowerarm_l).distanceTo(wpos(B.hand_l)),
      hip: wpos(B.pelvis).y, shoulder: wpos(B.upperarm_l).y,
    };
    this.ankle0 = Math.min(wpos(B.foot_l).y, wpos(B.foot_r).y);
    // the body over its own spot: the skeleton's root bone carries an offset of its own (0.6 m to the
    // side in the model), so the body stood two feet off the point it was placed at, and every turn
    // swung it round a circle about that point, a slide or a pop of the whole body
    // (lab/pipeline/check-jolt.mjs). Its bind position is moved by it once, here.
    const rb = B.pelvis.parent;
    if (rb && rb.isBone && rb.parent) {
      const pl = root.worldToLocal(wpos(B.pelvis));
      const o = root.localToWorld(V(pl.x, 0, pl.z)).sub(root.localToWorld(V(0, 0, 0)));
      const at = rb.parent.worldToLocal(wpos(rb).sub(o));
      const e = this.bind.find((x) => x[0] === rb);
      if (e) e[1].copy(at);
      rb.position.copy(at);
      root.updateMatrixWorld(true);
    }
  }

  /** Where the figure stands (field feet) and which way it faces (yaw 0: centre field; + toward
      first base), lift (feet) off the ground, pitch (radians, a dive leans the whole body forward). */
  place(x, y, yaw, o = {}) {
    this.at = { x, y };
    this.yaw = yaw;
    this.root.visible = true;
    this.o = o;
  }

  /** Model frame: the body faces +z, its left is +x, metres of the model (scale 1), standing at the origin. */
  toModel(fieldPt) {
    // field feet (x, y, z) to the model frame of this figure where it stands now
    const dx = fieldPt.x - this.at.x, dy = fieldPt.y - this.at.y;
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    // world: -x right... the figure faces field heading yaw: forward f = (sin yaw, cos yaw), its left l = (-cos yaw, sin yaw)
    const fwd = dx * s + dy * c, left = -dx * c + dy * s;
    const v = V(left * FT / this.scale, ((fieldPt.z ?? 0) * FT - (this.lift || 0)) / this.scale + (this.g0 || 0), fwd * FT / this.scale);
    // a dive pitches the body about the root: a target is aimed at in that pitched frame (the glove
    // reached the right spot before the body was laid out, and the dive then carried it off)
    if (this.pitch) v.applyAxisAngle(X, -this.pitch);
    return v;
  }

  /** Model frame point to field feet (x, y, z). */
  toField(v) {
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    const left = v.x * this.scale / FT, fwd = v.z * this.scale / FT;
    return { x: this.at.x + fwd * s - left * c, y: this.at.y + fwd * c + left * s, z: (v.y - (this.g0 || 0)) * this.scale / FT + (this.lift || 0) / FT };
  }

  /** The pose. spec (all optional):
      run      { phase (radians), amp 0..1 }      the stride, its size from the speed (amp * 26 ft/s), and
               from the phase table (Crew.phaseTable): legs (the stride's share, Crew.legShare), acc (ft/s^2,
               his lean into it), since and until (seconds since he set off, to standing: a start or stop
               clip, Figure.transition)
      crouch   0..1    knees and hips bent (ready 0.35, fielding a grounder 1)
      wide     0..1    feet apart (fielding)
      lean     radians the trunk forward
      twist    radians the trunk turned (a throw closes it, negative, then opens it)
      stride   { l, r } radians: a leg out in front (+) or back (-) when not running
      glove    a field point { x, y, z } the glove's pocket goes to, or null (arms from the run/ready)
      gloveW   0..1
      hand     a field point the bare hand goes to
      handW    0..1
      throw    0..1..2 the throwing arm: 0 back and up, 1 release out in front, 2 follow through
      throwW   0..1
      look     a field point he looks at
      dive     0..1    the body laid out forward (the root pitched), arms out to the glove
      armsUp   0..1    a leap: arms straight up
      slide    0..1    feet first into a bag: legs out in front, the trunk laid back, the seat on the dirt
               (slideT: seconds into Mixamo's Running Slide when the clip is there; leapW, leapT the same for a leap's legs and trunk)
      signal   { kind: 'out' | 'safe', k: 0..1 through it, w: 0..1 }  an umpire's call: out, the right fist up
               and a hammer down; safe, both arms swept out flat to the sides (laid over everything else)
      settle   0..1    the run's capture gives way to this pose (getting down to field a ball) */
  pose(spec) {
    const B = this.bones, root = this.root;
    for (const [b, p, q] of this.bind) { b.position.copy(p); b.quaternion.copy(q); }
    root.position.set(0, 0, 0); root.quaternion.identity(); root.scale.setScalar(1);
    root.updateMatrixWorld(true);
    const sp = spec; this.lastSpec = spec;
    const clips = this.crew.clips;
    const run = sp.run || { phase: 0, amp: 0 };
    // with the clips the stride is the capture's (laid over this standing pose below)
    const aRun = clamp(run.amp, 0, 1.2), a = clips ? 0 : aRun;
    const useThrowClip = clips && clips.throw && sp.throwW > 0 && this.glove !== 'r';   // (the capture throws right handed)
    const crouch = sp.crouch || 0, wide = sp.wide || 0;
    const lean = (sp.lean || 0) + 0.2 * a - 0.95 * (sp.slide || 0);
    // ---- the trunk: lean forward, turn
    const tw = useThrowClip ? 0 : (sp.twist || 0), runTw = 0.12 * a * Math.sin(run.phase);
    rotY(B.pelvis, tw * 0.35 - runTw * 0.6);
    rotX(B.spine_01, lean * 0.35); rotX(B.spine_02, lean * 0.35); rotX(B.spine_03, lean * 0.3);
    rotY(B.spine_02, tw * 0.35 + runTw * 0.5); rotY(B.spine_03, tw * 0.3 + runTw * 0.5);
    // (the trunk's world matrices brought up to date once: every aim below reads them as they stand)
    root.updateMatrixWorld(true);
    // ---- the legs
    for (const s of ['l', 'r']) {
      const side = s === 'l' ? 1 : -1;
      const ph = run.phase + (s === 'l' ? 0 : Math.PI);
      // running: the thigh swings (more forward than back), the knee folds through the swing
      let th = (0.22 * a) + (0.3 + 0.35 * a) * a * Math.sin(ph);
      let kn = a > 0 ? (0.25 + 1.25 * Math.pow(0.5 + 0.5 * Math.cos(ph - 0.4), 1.6)) * a : 0;
      // standing: a crouch bends hips and knees together (the shins tip forward, the hips go back)
      th += crouch * 1.05 + (sp.stride ? sp.stride[s] || 0 : 0);
      kn += crouch * 1.75 + (sp.stride ? Math.max(0, -(sp.stride[s] || 0)) * 0.6 : 0);
      if (sp.slide > 0) {
        // the lead leg straight out in front, the other folded under it
        const k = sp.slide, lead = s === 'l';
        th = th * (1 - k) + (lead ? 1.45 : 1.25) * k;
        kn = kn * (1 - k) + (lead ? 0.1 : 1.9) * k;
      }
      const splay = 0.06 + 0.22 * wide + 0.08 * crouch;
      aimFast(B[`thigh_${s}`], B[`calf_${s}`], V(splay * side, -Math.cos(th), Math.sin(th)));
      aimFast(B[`calf_${s}`], B[`foot_${s}`], V(splay * side * 0.4, -Math.cos(th - kn), Math.sin(th - kn)));
      // the foot: level on the ground, the toe down as it comes off it
      const toe = a > 0 ? 0.35 * a * Math.max(0, -Math.sin(ph)) : 0;
      aimFast(B[`foot_${s}`], B[`ball_${s}`], V(side * 0.08 * (crouch + wide), -0.25 - toe, 1));
    }
    // ---- the arms: hanging, swinging with the stride, or reaching
    for (const s of ['l', 'r']) {
      const side = s === 'l' ? 1 : -1;
      const ph = run.phase + (s === 'l' ? Math.PI : 0);
      const sw = 0.9 * a * Math.sin(ph);
      const hangOut = 0.16 + 0.25 * crouch;
      const fwd0 = 0.25 * crouch + lean * 0.6;
      const up = V(hangOut * side, -Math.cos(sw + fwd0), Math.sin(sw + fwd0));
      const elbow = 0.35 + 1.1 * a + 0.4 * crouch;
      const fo = V(hangOut * side * 0.4 - 0.12 * side * a, -Math.cos(sw + fwd0 + elbow), Math.sin(sw + fwd0 + elbow));
      aimFast(B[`upperarm_${s}`], B[`lowerarm_${s}`], up);
      aimFast(B[`lowerarm_${s}`], B[`hand_${s}`], fo);
    }
    // a throw: the throwing arm is the one without the glove
    const thr = this.glove === 'r' ? 'l' : 'r', gl = thr === 'l' ? 'r' : 'l', ts = thr === 'l' ? 1 : -1;
    if (sp.throwW > 0 && !useThrowClip) {
      const k = clamp(sp.throw, 0, 2);
      // three keys: cocked (behind, up), release (high in front), follow (across, down)
      const U0 = V(0.85 * ts, 0.35, -0.55), F0 = V(0.1 * ts, 1, -0.25);
      const U1 = V(0.35 * ts, 0.55, 0.8), F1 = V(0.1 * ts, 0.35, 1);
      const U2 = V(-0.35 * ts, -0.75, 0.6), F2 = V(-0.65 * ts, -0.55, 0.45);
      const U = k < 1 ? dirL(U0, U1, smooth(k)) : dirL(U1, U2, smooth(k - 1));
      const F = k < 1 ? dirL(F0, F1, smooth(k)) : dirL(F1, F2, smooth(k - 1));
      blendAim(B[`upperarm_${thr}`], B[`lowerarm_${thr}`], U, sp.throwW);
      blendAim(B[`lowerarm_${thr}`], B[`hand_${thr}`], F, sp.throwW);
      // the glove arm points at the target as he closes, then tucks
      const gU = k < 1 ? dirL(V(-0.15 * ts, 0.15, 1), V(-0.1 * ts, -0.3, 0.6), smooth(k)) : dirL(V(-0.1 * ts, -0.3, 0.6), V(-0.25 * ts, -0.9, 0.1), smooth(k - 1));
      const gF = k < 1 ? dirL(V(-0.1 * ts, 0.15, 1), V(0.4 * ts, -0.1, 0.7), smooth(k)) : dirL(V(0.4 * ts, -0.1, 0.7), V(0.3 * ts, 0.3, 0.6), smooth(k - 1));
      // (as the glove's own reach gives way: it switched over whole as that weight reached 0, a jump of
      // the glove hand of three feet in a frame, lab/pipeline/check-jolt.mjs)
      const gw = sp.throwW * (sp.glove ? 1 - clamp(sp.gloveW || 0, 0, 1) : 1);
      if (gw > 0) {
        blendAim(B[`upperarm_${gl}`], B[`lowerarm_${gl}`], gU, gw);
        blendAim(B[`lowerarm_${gl}`], B[`hand_${gl}`], gF, gw);
      }
    }
    if (sp.armsUp > 0) {
      for (const s of ['l', 'r']) {
        const side = s === 'l' ? 1 : -1;
        blendAim(B[`upperarm_${s}`], B[`lowerarm_${s}`], V(0.15 * side, 1, 0.15), sp.armsUp);
        blendAim(B[`lowerarm_${s}`], B[`hand_${s}`], V(0.05 * side, 1, 0.1), sp.armsUp);
      }
    }
    // ---- the clips over the standing pose: the run by speed, a little idle life, the throw's trunk and arms
    const layered = clips ? this.layerClips(sp, aRun, useThrowClip) : false;
    // ---- the lean of a push or a brake (run.acc, ft/s^2): into a start, his trunk forward; pulling up, back.
    // Over the clips (the capture runs upright at its own speed and would take a lean laid under it away),
    // given up to a slide, a dive, a set to field a ball and a throw's own trunk
    const ac = sp.run ? sp.run.acc || 0 : 0;
    if (ac) {
      // (the throw's smoothly: given up to it at twice its weight, the throwing hand went at 50 m/s)
      const k = (1 - clamp(sp.slide || 0, 0, 1)) * (1 - clamp(sp.settle || 0, 0, 1)) * (1 - smooth(sp.throwW || 0)) * (1 - clamp(sp.dive || 0, 0, 1));
      const ln = Math.atan(ac / G_FT) * (ac > 0 ? LEAN_PUSH : LEAN_BRAKE) * k;
      if (Math.abs(ln) > 1e-4) {
        if (!layered) root.updateMatrixWorld(true);
        rotX(B.spine_01, ln * 0.4); rotX(B.spine_02, ln * 0.35); rotX(B.spine_03, ln * 0.25);
      }
    }
    // ---- on the ground: where the soles are in this pose (the lowest foot at its bind height)
    // (layerClips brings the matrices up to date itself when it lays anything on)
    if (!layered) root.updateMatrixWorld(true);
    const low = Math.min(wpos(B.foot_l).y, wpos(B.foot_r).y, wpos(B.ball_l).y + 0.03, wpos(B.ball_r).y + 0.03);
    this.g0 = low - (this.ankle0 - this.crew.t.minY);       // the ground's height in the model frame
    if (sp.slide > 0 && !(clips && clips.slide && sp.slideT != null)) {
      // sliding, the seat is on the dirt: the ground is just under the hips
      const seat = wpos(B.pelvis).y - 0.13 / this.scale;
      this.g0 += (seat - this.g0) * sp.slide;
    }
    this.lift = ((this.o && this.o.lift) || 0) * FT;
    this.pitch = (sp.dive || 0) * 1.32;
    // ---- an umpire's call, over the clips' arms (the idle's life stays on the trunk and head)
    if (sp.signal && sp.signal.w > 0) { this.signalArms(sp.signal); root.updateMatrixWorld(true); }
    // ---- hands to points (two bone IK), the glove's pocket on its target
    if (sp.glove && sp.gloveW > 0 && this.glove) this.reachTo(this.glove, this.toModel(sp.glove), sp.gloveW, true);
    if (sp.hand && sp.handW > 0) this.reachTo(this.glove === 'r' ? 'l' : 'r', this.toModel(sp.hand), sp.handW, false);
    // ---- a runner's planted foot stays where it came down (spec.footLock). The capture's foot reaches the dirt
    // still swinging forward and skids five frames before it stops (skate runner run, the most common jolt
    // there is): from the touchdown to the lift the leg is held by two bone IK to where the foot landed, over
    // the ground only (the heel still rolls up), coming in over LOCK_IN steps and going over LOCK_OUT as the
    // swing lifts it. Where it landed is kept from the frame its weight comes in until it goes (locks), so the
    // same frames give the same pose; a phase that goes back (a replay) starts afresh
    // (footLock 'keep': a look at him at another moment, to fit a tag or a throw to where he is then: no lock is
    // used, made or let go, and the frame's own pose after it finds them as they were)
    if (sp.footLock === true && this.runAt && this.runAt.runW > 0.5 && !this.pitch && clips) {
      const R = this.runAt, ph = sp.run.phase / (2 * Math.PI);
      if (this.locks && ph < this.locks.ph - 1e-6) this.locks = null;
      this.locks = this.locks || { ph };
      this.locks.ph = ph;
      // (it gives way as the stride does: to a slide as the slide comes in, never cut in a frame, a held foot let
      // go at the first frame of a slide at 70 m/s)
      const c = Math.cos(this.yaw), sn = Math.sin(this.yaw), k = FT / this.scale, kr = smooth((R.runW - 0.5) / 0.3) * (1 - clamp(sp.slide || 0, 0, 1)) * (1 - (this.stopW || 0));
      for (const s of ['l', 'r']) {
        let w = 0, ws = 0;
        for (const name of ['jog', 'run', 'sprint']) {
          const m = R.w[name], L = clips[name] && clips[name].lock;
          if (!(m > 0.001) || !L) continue;
          const x = (R.uk ? R.uk[name] : R.u) * LOOP_N, i = Math.min(LOOP_N - 1, Math.floor(x));
          w += m * (L[s].w[i] + (L[s].w[i + 1] - L[s].w[i]) * (x - i)); ws += m;
        }
        w = ws > 0 ? (w / ws) * kr : 0;
        if (w <= 0.001) { this.locks[s] = null; continue; }
        const F = this.toField(wpos(B[`foot_${s}`]));
        // (a lock is made where the foot is as its weight first comes in, and kept until the weight is gone: by
        // the stride's number, read from the leading capture's touchdown, a run and a sprint landing a step apart
        // made it twice over one touchdown and the foot jumped to the second, 150 m/s)
        if (!this.locks[s]) this.locks[s] = { x: F.x, y: F.y, t: sp.t };
        // (a soft lock: where it is held follows the capture's foot at no more than LOCK_SLIP, and is never more than
        // LOCK_OFF off it. The capture's planted foot creeps on through its stance: held dead, it was a foot behind
        // the capture by the lift, out of the leg's reach, and let go it flew back at 60 m/s)
        const Lk = this.locks[s], dt = clamp((sp.t ?? Lk.t) - (Lk.t ?? 0), 0, 0.1);
        Lk.t = sp.t;
        let ox = Lk.x - F.x, oy = Lk.y - F.y, od = Math.hypot(ox, oy);
        const give = Math.min(od, LOCK_SLIP * dt);
        if (od > 1e-6) { ox -= ox / od * give; oy -= oy / od * give; od -= give; }
        if (od > LOCK_OFF) { ox *= LOCK_OFF / od; oy *= LOCK_OFF / od; }
        Lk.x = F.x + ox; Lk.y = F.y + oy;
        const o = { x: ox, y: oy };
        const side = s === 'l' ? 1 : -1;
        const tgt = wpos(B[`foot_${s}`]).add(V((-o.x * c + o.y * sn) * k, 0, (o.x * sn + o.y * c) * k));
        // (the knee stays in the capture's own plane: its pole is the knee itself, a hair forward so a straight
        // leg still has one. A pole out in front, as the tag's step has, turned the knee to it the frame the lock
        // came in, the foot at 150 m/s)
        const pole = wpos(B[`calf_${s}`]).add(V(0.01 * side, 0, 0.02));
        twoBoneIK(B[`thigh_${s}`], B[`calf_${s}`], B[`foot_${s}`], tgt, pole, w);
        root.updateMatrixWorld(true);
      }
    } else if (sp.footLock !== 'keep') this.locks = null;
    // ---- a foot kept off where the body puts it (a tag's lunge, inplay.js): two bone IK of the leg to its
    // posed place moved by { x, y } field feet over the ground and z up, the foot level again after
    if (sp.plant && sp.plant.w > 0 && !this.pitch) {
      const c = Math.cos(this.yaw), sn = Math.sin(this.yaw), k = FT / this.scale;
      for (const s of ['l', 'r']) {
        const o = sp.plant[s];
        if (!o) continue;
        const side = s === 'l' ? 1 : -1;
        // (o.turn: the foot where it would be had he not turned by that much since, about the root, a pivot)
        const tgt = wpos(B[`foot_${s}`]);
        if (o.turn) tgt.applyAxisAngle(Y, o.turn);
        tgt.add(V((-o.x * c + o.y * sn) * k, (o.z || 0) * k, (o.x * sn + o.y * c) * k));
        const pole = wpos(B[`calf_${s}`]).add(V(0.15 * side, 0, 1));
        twoBoneIK(B[`thigh_${s}`], B[`calf_${s}`], B[`foot_${s}`], tgt, pole, sp.plant.w);
        root.updateMatrixWorld(true);
        aimFast(B[`foot_${s}`], B[`ball_${s}`], V(side * 0.08 * (crouch + wide), -0.25, 1));
      }
    }
    // ---- the head: toward what he watches
    if (sp.look) this.lookAt(this.toModel(sp.look), sp.lookW ?? 1);
    // ---- now the real place: field position, heading, scale. A dive pitches the body forward about
    // the feet, laid out over the grass toward the ball
    const sc = this.scale, w = P(this.at.x, this.at.y, 0);
    root.scale.setScalar(sc);
    root.quaternion.setFromAxisAngle(Y, -this.yaw);
    if (this.pitch > 0) root.quaternion.multiply(_q.setFromAxisAngle(X, this.pitch));
    root.position.set(w.x, -this.g0 * sc + this.lift, w.z);
    root.updateMatrixWorld(true);
  }

  /** Sample a clip at time t into q (local quaternions by bone index); its pelvis position into pos. */
  sample(c, t, q, pos) {
    for (const tr of c.tracks) {
      const v = tr.interp.evaluate(t);
      if (tr.q) q[tr.i].set(v[0], v[1], v[2], v[3]);
      else if (pos) pos.set(v[0], v[1], v[2]);
    }
  }

  layerClips(sp, aRun, useThrow) {
    const C = this.crew.clips, L = this.list, n = L.length;
    this.runAt = null;
    const qp = this.qp, qa = this.qa, qb = this.qb;
    for (let i = 0; i < n; i++) qp[i].copy(L[i].quaternion);
    const pel = this.bones.pelvis, pelP = pel.position.clone();
    // (settle: the stride gives way to a set pose, getting down to field a ball)
    // the legs and pelvis by the stride's share (Crew.legShare: run.legs from the phase table, else from the
    // speed); the trunk, arms and head as they were, smooth(v / 6.5)
    const v = aRun * 26, keep = (1 - (sp.slide || 0)) * (1 - clamp(sp.settle || 0, 0, 1));
    const legW = (sp.run.legs ?? (sp.run.shorten === false ? smooth(aRun * 4) : this.crew.legShare(v))) * keep, runW = smooth(aRun * 4) * keep;
    let any = false;
    if (runW > 0.001 || legW > 0.001) {
      // the mix of runs at this speed, each at the same share of its cycle
      const mix = this.crew.runMix(v, sp.run.trot);
      const u = ((sp.run.phase / (2 * Math.PI)) % 1 + 1) % 1, uk = {};
      for (const k of ['jog', 'run', 'sprint']) uk[k] = u;
      // (runW: the share a runner's planted foot is held by, Figure.pose footLock: by speed, not drive)
      this.runAt = { u, uk, w: mix.w, runW: (sp.run.shorten === false ? smooth(aRun * 4) : this.crew.legShare(v)) * keep };
      let wsum = 0;
      const pos = V(), pa = V();
      for (const k of ['jog', 'run', 'sprint']) {
        const w = mix.w[k], c = C[k], u = uk[k];
        if (!(w > 0.001) || !c) continue;
        for (let i = 0; i < n; i++) qb[i].copy(qp[i]);
        this.sample(c, u * c.period, qb, pa);
        // (the legs' and pelvis' loop closed, a share u of the seam: setMotion c.fix)
        if (c.fix) for (const f of c.fix) qb[f.i].multiply(loopTurn(f, u, _qf));
        // (the captures are not perfect loops: the pose a period on is not the pose at the start, and each new
        // cycle began with a jump of the arms, a hand at 40 m/s at the wrap, check-jolt.mjs. Over the start of a
        // cycle as long as the capture runs past its period (about two frames), the trunk, arms and head come
        // from the pose a period on into the cycle's own start. The legs and the pelvis keep the cycle's own:
        // eased, their jump became a planted foot sliding)
        const lb = (c.dur - c.period) / c.period;
        if (lb > 0 && u < lb) {
          const qc = this.qc, wl = smooth(1 - u / lb);
          for (let i = 0; i < n; i++) qc[i].copy(qb[i]);
          this.sample(c, (u + 1) * c.period, qc, null);
          for (let i = 0; i < n; i++) if (UPPER.has(L[i].name)) qb[i].slerp(qc[i], wl);
        }
        // in place: the cycle's travel out, the bob kept
        pa.sub(c.drift.clone().multiplyScalar(u)).sub(c.p0);
        const k2 = w / (wsum + w);
        for (let i = 0; i < n; i++) { if (wsum === 0) qa[i].copy(qb[i]); else qa[i].slerp(qb[i], k2); }
        pos.lerp(pa, wsum === 0 ? 1 : k2);
        wsum += w;
      }
      // a start or a stop clip over the cycle, where there is one (transition)
      this.transition(sp, qa, pos);
      // (a scoop on the run: the stride goes on under him, his trunk and arms bent down to the ball, the
      // run giving them up by sp.bend)
      const bend = clamp(sp.bend || 0, 0, 1);
      for (let i = 0; i < n; i++) L[i].quaternion.copy(qp[i]).slerp(qa[i], UPPER.has(L[i].name) ? runW * (1 - bend) : legW);
      pel.position.copy(pelP).addScaledVector(pos, legW);
      any = true;
    }
    // standing: a little of the idle's life on the trunk, arms and head (its feet wander, so not those).
    // It fades as he runs, crouches or throws (it once switched on and off at those edges, a pop of the
    // whole upper body, lab/pipeline/check-jolt.mjs)
    const idleW = C.idle ? 0.45 * (1 - runW) * (1 - smooth((((sp.crouch || 0) - 0.08) / 0.14))) * (1 - clamp((sp.throwW || 0) * 4, 0, 1)) : 0;
    if (idleW > 0.001) {
      const t = ((sp.idleT || 0) % (2 * C.idle.dur));
      for (let i = 0; i < n; i++) qa[i].copy(L[i].quaternion);
      this.sample(C.idle, t < C.idle.dur ? t : 2 * C.idle.dur - t, qa, null);
      for (let i = 0; i < n; i++) if (UPPER.has(L[i].name)) L[i].quaternion.slerp(qa[i], idleW);
      any = true;
    }
    // the slide (Mixamo's Running Slide, in place) over everything else by sp.slide, at clip time sp.slideT; a leap
    // (the goalkeeper's catch, at its apex) over the legs and trunk by sp.leapW, at sp.leapT
    for (const [key, w, t, only] of [['slide', sp.slide, sp.slideT, null], ['leap', sp.leapW, sp.leapT, LEAP_BONES]]) {
      const c = C[key];
      if (!c || !(w > 0.001) || t == null) continue;
      for (let i = 0; i < n; i++) qa[i].copy(L[i].quaternion);
      const pc = V();
      this.sample(c, clamp(t, 0, c.dur), qa, pc);
      const k = clamp(w, 0, 1);
      for (let i = 0; i < n; i++) if (!only || only.has(L[i].name)) L[i].quaternion.slerp(qa[i], k);
      if (!only && c.p0) pel.position.addScaledVector(pc.sub(c.p0), k);
      any = true;
    }
    if (useThrow) {
      // the pitch's trunk and arms, its release (0.9 s into the clip) on the plan's
      const c = C.throw, t = clamp(0.9 + (sp.throw - 1) * 0.55, 0, c.dur);
      for (let i = 0; i < n; i++) qa[i].copy(L[i].quaternion);
      this.sample(c, t, qa, null);
      for (let i = 0; i < n; i++) if (UPPER.has(L[i].name)) L[i].quaternion.slerp(qa[i], sp.throwW);
      any = true;
    }
    if (any) this.root.updateMatrixWorld(true);
    return any;
  }

  /** A start or a stop clip over the run's cycle (qa, pos: the cycle's pose and pelvis offset, changed in
      place). None is in fielder.glb yet: this is where they go. A clip named 'start' (Mixamo's Standing Run
      Forward or Start Running, in place, 30 fps) is laid over the first of a run from a standstill, by
      sp.run.since (seconds since he set off, inplay.js from the phase table), and one named 'stop' (Run To
      Stop, in place) over the end of a run that pulls up, by sp.run.until (seconds to standing). Each is
      played over its own length from his first or last stride and given up over TRANS_OUT, in step with the
      cycle's touchdowns because both are timed to the plan's speed, not the clip's. Without them the cycle
      itself starts and stops, shortened by legShare. */
  transition(sp, qa, pos) {
    const C = this.crew.clips, r = sp.run, L = this.list, n = L.length;
    this.stopW = 0;
    for (const [key, t] of [['start', r.since], ['stop', r.until]]) {
      const c = C[key];
      if (!c || t == null || !(t >= 0) || t > c.dur) continue;
      // (a stop plays over the last STOP_SPAN seconds: its clip time runs a little fast when the plan's pull up is shorter)
      const span = key === 'stop' ? Math.min(c.dur, STOP_SPAN) : c.dur;
      if (t > span) continue;
      const tc = t * (c.dur / span);
      // (a stop gives itself up to the standing pose as he stands, over STOP_OUT: standing, until is 0 and stays 0, and
      // when he sets off it jumps to the next stop, so a weight of 1 there was cut in a frame)
      const w = (1 - smooth((tc - (c.dur - TRANS_OUT)) / TRANS_OUT)) * (key === 'stop' ? smooth(t / STOP_OUT) : 1), qc = this.qc, pc = V();
      if (!(w > 0.001)) continue;
      for (let i = 0; i < n; i++) qc[i].copy(qa[i]);
      this.sample(c, key === 'start' ? tc : c.dur - tc, qc, pc);
      for (let i = 0; i < n; i++) qa[i].slerp(qc[i], w);
      if (key === 'stop') this.stopW = w;
      if (c.p0) pos.lerp(pc.sub(c.p0), w);
    }
  }

  /** An umpire's call (pose's spec.signal), in the model frame (+x his left, +y up, +z the way he faces).
      out: his right upper arm comes up and out, the forearm straight up beside his head (the fist, as w
      comes in), then the forearm hammers forward and down through k 0.45-0.7 and holds. safe: both arms
      come together in front at chest height, then sweep out flat to the sides by k 0.6 and hold. w fades
      it in and out (inplay.js poseUmp: k runs over half a second). */
  signalArms(sg) {
    const B = this.bones, w = clamp(sg.w, 0, 1), k = clamp(sg.k, 0, 1);
    if (sg.kind === 'out') {
      const ham = smooth((k - 0.45) / 0.25);
      blendAim(B.upperarm_r, B.lowerarm_r, V(-0.5, 0.35 + 0.1 * ham, 0.75), w);
      blendAim(B.lowerarm_r, B.hand_r, dirL(V(-0.1, 1, 0.15), V(-0.15, 0.25, 1), ham), w);
    } else {
      const sw = smooth((k - 0.1) / 0.5);
      for (const s of ['l', 'r']) {
        const side = s === 'l' ? 1 : -1;
        const dir = dirL(V(-0.25 * side, -0.05, 1), V(side, 0.02, 0.12), sw);
        blendAim(B[`upperarm_${s}`], B[`lowerarm_${s}`], dir, w);
        blendAim(B[`lowerarm_${s}`], B[`hand_${s}`], dir, w);
      }
    }
  }

  /** Two bone IK of one arm to a model frame point, the glove's pocket (or the hand) on it. */
  reachTo(s, target, w, pocket) {
    const B = this.bones, side = s === 'l' ? 1 : -1;
    const sh = wpos(B[`upperarm_${s}`]);
    // keep it within reach: an arm never stretches
    const reachMax = (this.len.upper + this.len.fore) * 0.97;
    const d = target.clone().sub(sh);
    if (d.length() > reachMax) target = sh.clone().addScaledVector(d.normalize(), reachMax);
    const pole = sh.clone().add(V(side * 0.5, -0.6, -0.35));
    const off = pocket ? (s === 'l' ? this.crew.t.pocketL : this.crew.t.pocketR) : null;
    let tgt = target.clone();
    const save = [B[`upperarm_${s}`], B[`lowerarm_${s}`], B[`hand_${s}`]].map((b) => b.quaternion.clone());
    for (let it = 0; it < (off ? 2 : 1); it++) {
      [B[`upperarm_${s}`], B[`lowerarm_${s}`], B[`hand_${s}`]].forEach((b, i) => b.quaternion.copy(save[i]));
      B[`upperarm_${s}`].updateMatrixWorld(true);
      twoBoneIK(B[`upperarm_${s}`], B[`lowerarm_${s}`], B[`hand_${s}`], tgt, pole, w);
      if (!off) break;
      B[`hand_${s}`].updateMatrixWorld(true);
      const pk = off.clone().applyMatrix4(B[`hand_${s}`].matrixWorld);
      tgt.add(target.clone().sub(pk).multiplyScalar(w));
    }
  }

  /** A bone's joint, in field feet, as posed (the shoulder, for the reach at a catch). */
  jointPoint(name) {
    const v = new THREE.Vector3().setFromMatrixPosition(this.bones[name].matrixWorld);
    return { x: -v.x / FT, y: v.z / FT, z: v.y / FT };
  }

  /** The glove's pocket (or the throwing hand), in field feet, as posed. */
  handPoint(which) {
    const s = which === 'glove' ? this.glove || 'l' : (this.glove === 'r' ? 'l' : 'r');
    const off = which === 'glove' ? (s === 'l' ? this.crew.t.pocketL : this.crew.t.pocketR) : (s === 'l' ? this.crew.t.pocketL : this.crew.t.pocketR);
    const v = off.clone().applyMatrix4(this.bones[`hand_${s}`].matrixWorld);
    return { x: -v.x / FT, y: v.z / FT, z: v.y / FT };
  }

  lookAt(target, w) {
    const B = this.bones;
    const h = wpos(B.head);
    const d = target.clone().sub(h);
    // (a target behind him: past the neck's 1.3 rad the head comes back toward straight ahead as it goes round,
    // none at all straight behind. Clamped, it flipped from one shoulder to the other in a frame as a ball
    // crossed behind him, the head at 18 m/s, check-jolt.mjs pop runner run)
    const ya = Math.atan2(d.x, d.z), yb = Math.abs(ya) <= 1.3 ? ya : Math.sign(ya) * 1.3 * smooth((Math.PI - Math.abs(ya)) / (Math.PI - 1.3));
    const yaw = yb * w;
    const pitch = clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.9, 0.7) * w;
    rotY(B.neck_01, yaw * 0.45); rotY(B.head, yaw * 0.55);
    rotX(B.neck_01, pitch * 0.4); rotX(B.head, pitch * 0.6);
  }
}

function rotX(b, a) { if (!a) return; rotWorld(b, X, a); }
function rotY(b, a) { if (!a) return; rotWorld(b, Y, a); }
const _pq = new THREE.Quaternion(), _bq = new THREE.Quaternion();
function rotWorld(bone, axis, a) {
  bone.parent.getWorldQuaternion(_pq);
  bone.getWorldQuaternion(_bq);
  _q.setFromAxisAngle(axis, a).multiply(_bq);
  bone.quaternion.copy(_pq.invert().multiply(_q));
  bone.updateMatrixWorld(true);
}
function blendAim(bone, child, dir, w) {
  if (w <= 0) return;
  aimFast(bone, child, dir, Math.min(1, w));
}

/** rig.js aimBone, for a skeleton whose world matrices are already current (pose keeps them so): the
    same rotation, read off matrixWorld instead of walking up and recomposing every parent on each read.
    With nine fielders and four runners in one high wide shot, that walk was most of the frame's posing. */
const _fa = new THREE.Vector3(), _fb = new THREE.Vector3(), _fq = new THREE.Quaternion(), _fpq = new THREE.Quaternion(), _fbq = new THREE.Quaternion(), _fs = new THREE.Vector3(), _fp = new THREE.Vector3(), _fd = new THREE.Vector3(), _fI = new THREE.Quaternion();
function aimFast(bone, child, dir, weight = 1) {
  _fa.setFromMatrixPosition(bone.matrixWorld);
  _fb.setFromMatrixPosition(child.matrixWorld).sub(_fa).normalize();
  _fq.setFromUnitVectors(_fb, _fd.copy(dir).normalize());
  if (weight < 1) _fq.slerp(_fI.identity(), 1 - weight);
  if (bone.parent) bone.parent.matrixWorld.decompose(_fp, _fpq, _fs); else _fpq.identity();
  bone.matrixWorld.decompose(_fp, _fbq, _fs);
  bone.quaternion.copy(_fpq.invert().multiply(_fq.multiply(_fbq)));
  bone.updateMatrixWorld(true);
}

export { PART };
