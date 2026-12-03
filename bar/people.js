/* Run The Pub: the people.
 *
 * Every person in the room (you, your staff, the patrons, the morning's visitor) is one posed rig whose
 * parts are drawn as instanced meshes: a handful of draw calls for the whole crowd.
 *
 * THE RIG: hips, a shaped torso, a neck and head with a face, upper and lower arms with hands, thighs,
 * shins and shoes, and a hairstyle. Builds, heights, skin, hair, clothes and sleeves come from the
 * person's `look` number, so a crowd is varied and the same person always looks the same.
 *
 * THE MOTION: the legs stride by the distance actually walked (no sliding feet), with knees that bend
 * on the swing, a bob and a counter-swing of the arms. The upper body does its own thing at the same
 * time: carry a tray while walking, pour, sip a drink, cheer. Standing still breathes and shifts its
 * weight; a drunk sways. All of it is drawing: the sim never reads any of it.
 *
 * THE PEOPLE YOU SEE (the owner, 2026-12-03: "I like the protagonist ones with the bigger heads ... I like that
 * they have more realistic anatomy", then "B, but there are 2 outliers with massive heads ... Every character in
 * the game should be unique, and have the same head size"). Everyone is drawn as one of Kenney's Animated
 * Characters Protagonists (CC0, bar/models/): four bodies, each head sized to the same 1.3 times, and a skin
 * painted from the person's look (skin tone, hair, face, beard, shirt, sleeves, apron, pants, shoes), so no two
 * are alike. The rig above still does the posing: its joints drive the model's bones. Until the models load (a
 * moment on a first visit) the rig is drawn as it always was. */
import { GLTFLoader } from '/assets/vendor/three-0.180.0/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from '/assets/vendor/three-0.180.0/addons/utils/SkeletonUtils.js';

const BODIES = ['character-medium', 'character-feminine', 'character-large', 'character-small'];
const HEAD = 1.3;            // every head, this many times the feminine body's as made
let models = null, loading = null;
export const peopleReady = () => !!models;
function loadModels() {
  if (!loading) loading = Promise.all(BODIES.map(b => new GLTFLoader().loadAsync('/bar/models/' + b + '.glb?v=1'))).then(list => { models = list; }).catch(() => {});
  return loading;
}

export function createPeople(THREE, scene, opt) {
  const { W, Zof, C, MAXF } = opt;
  const TAU = Math.PI * 2;

  /* ---------------------------------------------------------------- geometry */
  /* join a few small shapes into one geometry (non-indexed), each placed by its own matrix */
  function merge(list) {
    const pos = [], nor = [];
    const m3 = new THREE.Matrix3(), v = new THREE.Vector3();
    for (const [g0, m] of list) {
      const g = g0.index ? g0.toNonIndexed() : g0;
      m3.getNormalMatrix(m);
      const p = g.attributes.position, n = g.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m); pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(n, i).applyMatrix3(m3).normalize(); nor.push(v.x, v.y, v.z);
      }
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    return out;
  }
  const M = (x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  /* a limb: a capsule hanging down from its joint */
  const limb = (r, len) => { const g = new THREE.CapsuleGeometry(r, len, 3, 8); g.translate(0, -len / 2, 0); return g; };
  const sph = (r, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h);

  const HEAD_R = 0.17, HEAD_K = 1.2;   // the head is built at life size, then drawn a little big: it reads better from above
  const G = {
    /* the torso: a lathe from waist to shoulders, flattened front to back */
    torso: (() => {
      const pts = [[0.0, 0.16], [0.06, 0.175], [0.2, 0.19], [0.34, 0.225], [0.44, 0.235], [0.5, 0.21], [0.54, 0.12], [0.56, 0.0]].map(([y, r]) => new THREE.Vector2(r, y));
      const g = new THREE.LatheGeometry(pts, 14); g.scale(1, 1, 0.68); return g;
    })(),
    pelvis: merge([[sph(0.185, 12, 8), M(0, 0, 0, 1, 0.62, 0.74)]]),
    /* the head, with its neck, ears and nose, all skin */
    head: merge([
      [sph(HEAD_R, 16, 12), M(0, 0.2, 0, 1, 1.08, 1.02)],
      [new THREE.CylinderGeometry(0.058, 0.066, 0.14, 10), M(0, 0.04, -0.01)],
      [sph(0.032, 8, 6), M(0, 0.185, HEAD_R + 0.008, 1, 1.1, 1)],
      [sph(0.034, 8, 6), M(-HEAD_R, 0.2, 0, 0.55, 1, 0.8)], [sph(0.034, 8, 6), M(HEAD_R, 0.2, 0, 0.55, 1, 0.8)],
    ]),
    /* the face: eyes and a little smile, drawn dark */
    face: merge([
      [sph(0.024, 8, 6), M(-0.058, 0.225, 0.152, 1, 1.25, 0.6)], [sph(0.024, 8, 6), M(0.058, 0.225, 0.152, 1, 1.25, 0.6)],
      [new THREE.TorusGeometry(0.03, 0.007, 4, 10, Math.PI), M(0, 0.15, 0.163, 1, 0.8, 1, 0, 0, Math.PI)],
    ]),
    brows: merge([[new THREE.BoxGeometry(0.05, 0.012, 0.016), M(-0.058, 0.27, 0.153, 1, 1, 1, 0, 0, 0.12)], [new THREE.BoxGeometry(0.05, 0.012, 0.016), M(0.058, 0.27, 0.153, 1, 1, 1, 0, 0, -0.12)]]),
    upperArm: limb(0.07, 0.21), foreArm: limb(0.062, 0.19), hand: merge([[sph(0.068, 10, 8), M(0, -0.035, 0.005, 0.8, 1.05, 0.66)]]),
    thigh: limb(0.095, 0.31), shin: limb(0.078, 0.31),
    shoe: merge([[new THREE.CapsuleGeometry(0.065, 0.13, 3, 8), M(0, -0.035, 0.05, 1.05, 1, 0.8, Math.PI / 2, 0, 0)]]),
    apron: merge([[new THREE.BoxGeometry(0.36, 0.5, 0.02), M(0, -0.2, 0)]]),
  };
  /* hairstyles, each drawn over the same head */
  const cap = (r, f = 0.55) => new THREE.SphereGeometry(r, 16, 8, 0, TAU, 0, Math.PI * f);
  const HAIR = [
    /* short */ merge([[cap(HEAD_R + 0.016, 0.5), M(0, 0.21, -0.006, 1, 1.12, 1.06, -0.12)]]),
    /* long, past the shoulders */ merge([[cap(HEAD_R + 0.02, 0.55), M(0, 0.21, -0.01, 1.02, 1.12, 1.08, -0.1)], [new THREE.CapsuleGeometry(0.15, 0.14, 3, 10), M(0, 0.12, -0.07, 1.12, 1, 0.55)]]),
    /* a bun */ merge([[cap(HEAD_R + 0.014, 0.5), M(0, 0.21, -0.006, 1, 1.1, 1.05, -0.12)], [sph(0.075, 10, 8), M(0, 0.36, -0.1)]]),
    /* a cap, brim forward */ merge([[cap(HEAD_R + 0.022, 0.48), M(0, 0.22, 0, 1, 0.95, 1.04)], [new THREE.CylinderGeometry(0.13, 0.13, 0.016, 14, 1, false, -Math.PI / 2, Math.PI), M(0, 0.25, 0.09, 1, 1, 1.1)]]),
    /* buzzed, close to the head */ merge([[cap(HEAD_R + 0.006, 0.47), M(0, 0.205, -0.004, 1, 1.1, 1.04, -0.15)]]),
    /* curly: a cloud of little spheres */ merge([...Array.from({ length: 11 }, (_, i) => { const a = i / 11 * TAU, b = (i % 3) * 0.22 + 0.15; return [sph(0.07, 8, 6), M(Math.sin(a) * HEAD_R * Math.cos(b), 0.24 + HEAD_R * Math.sin(b) * 0.9, Math.cos(a) * HEAD_R * Math.cos(b) - 0.02)]; }), [cap(HEAD_R + 0.012, 0.5), M(0, 0.21, -0.006, 1, 1.1, 1.04)]]),
  ];

  /* the whole head (neck, face, brows, every hairstyle) scaled up together from the base of the neck */
  for (const g of [G.head, G.face, G.brows, ...HAIR]) g.scale(HEAD_K, HEAD_K, HEAD_K);

  /* ---------------------------------------------------------------- the instanced parts */
  const mat = (o) => new THREE.MeshStandardMaterial({ roughness: 0.6, ...o });   // a soft satin finish under the studio light
  const part = (geo, m, n) => { const x = new THREE.InstancedMesh(geo, m, n); x.castShadow = true; x.count = 0; x.frustumCulled = false; scene.add(x); return x; };
  const P = {
    torso: part(G.torso, mat({ roughness: 0.85 }), MAXF), pelvis: part(G.pelvis, mat({ roughness: 0.85 }), MAXF),
    head: part(G.head, mat({ roughness: 0.55 }), MAXF), face: part(G.face, mat({ color: 0x1d1210, roughness: 0.4 }), MAXF), brows: part(G.brows, mat({ roughness: 0.9 }), MAXF),
    upperArm: part(G.upperArm, mat({ roughness: 0.85 }), MAXF * 2), foreArm: part(G.foreArm, mat({ roughness: 0.75 }), MAXF * 2), hand: part(G.hand, mat({ roughness: 0.55 }), MAXF * 2),
    thigh: part(G.thigh, mat({ roughness: 0.85 }), MAXF * 2), shin: part(G.shin, mat({ roughness: 0.85 }), MAXF * 2), shoe: part(G.shoe, mat({ roughness: 0.5 }), MAXF * 2),
    apron: part(G.apron, mat({ color: 0x1b1b1b, roughness: 0.9 }), 6),
  };
  const hairParts = HAIR.map(g => part(g, mat({ roughness: 0.9 }), MAXF));
  const counts = new Map(); [...Object.values(P), ...hairParts].forEach(m => counts.set(m, 0));
  const col = new THREE.Color();
  function emit(mesh, node, hex) {
    const i = counts.get(mesh); if (i >= mesh.instanceMatrix.count) return;
    mesh.setMatrixAt(i, node.matrixWorld); if (hex != null) mesh.setColorAt(i, col.setHex(hex));
    counts.set(mesh, i + 1);
  }

  /* ---------------------------------------------------------------- the skeleton, reused for everyone */
  const O = () => new THREE.Object3D();
  const root = O(), hips = O(), pelvisN = O(), spine = O(), chest = O(), neck = O(), head = O(), apronN = O();
  const side = (s) => ({ sh: O(), up: O(), el: O(), fore: O(), hand: O(), hip: O(), thigh: O(), knee: O(), shin: O(), ankle: O(), shoe: O(), s });
  const L = side(-1), Rt = side(1);
  root.add(hips); hips.add(pelvisN, spine); spine.add(chest); chest.add(neck); neck.add(head); spine.add(apronN);
  for (const S of [L, Rt]) {
    chest.add(S.sh); S.sh.add(S.up); S.up.add(S.el); S.el.add(S.fore); S.fore.add(S.hand);
    hips.add(S.hip); S.hip.add(S.thigh); S.thigh.add(S.knee); S.knee.add(S.shin); S.shin.add(S.ankle); S.ankle.add(S.shoe);
  }
  const HIP_Y = 0.92, THIGH = 0.4, SHIN = 0.39, UPPER = 0.28, FORE = 0.25;
  spine.position.y = 0.04; neck.position.y = 0.53; apronN.position.set(0, 0.06, 0.13);
  for (const S of [L, Rt]) {
    S.sh.position.set(S.s * 0.245, 0.46, 0); S.el.position.y = -UPPER; S.hand.position.y = -FORE;
    S.hip.position.set(S.s * 0.105, -0.02, 0); S.knee.position.y = -THIGH; S.ankle.position.y = -SHIN;
  }
  const rest = () => {
    hips.position.set(0, HIP_Y, 0); hips.rotation.set(0, 0, 0); spine.rotation.set(0, 0, 0); chest.rotation.set(0, 0, 0); chest.scale.set(1, 1, 1);
    neck.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0);
    for (const S of [L, Rt]) { S.sh.rotation.set(0, 0, S.s * 0.08); S.up.rotation.set(0, 0, 0); S.el.rotation.set(0, 0, 0); S.hip.rotation.set(0, 0, 0); S.thigh.rotation.set(0, 0, 0); S.knee.rotation.set(0, 0, 0); S.ankle.rotation.set(0, 0, 0); }
  };

  /* ---------------------------------------------------------------- per person: where they are shown, and their stride */
  const mem = new Map();
  let frame = 0;
  const ease = (k) => k * k * (3 - 2 * k);
  const handW = new THREE.Vector3(), handLW = new THREE.Vector3(), headW = new THREE.Vector3();

  /* mode: 'stand' | 'walk' | 'sit' | 'head-down' | 'pour' | 'carry' | 'cheer'. opts: lift, shirt, pants,
     apron, tray (how many in hand), sip (seated with a drink: lift it now and then), talk, wave (a hand up to order), size (a kid is smaller) */
  function put(key, x, y, yaw, mode, t, sway, look, opts, dt) {
    let s = mem.get(key);
    if (!s) { s = { x, y, yaw, phi: 0, speed: 0, moving: 0 }; mem.set(key, s); }
    const k = Math.min(1, dt * 14), ox = s.x, oy = s.y;
    s.x += (x - s.x) * k; s.y += (y - s.y) * k;
    let dy = yaw - s.yaw; while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU; s.yaw += dy * Math.min(1, dt * 10);
    s.used = frame;
    /* THE STRIDE: by distance walked, so the feet keep to the floor; walking blends in and out */
    const moved = Math.sqrt((s.x - ox) * (s.x - ox) + (s.y - oy) * (s.y - oy));
    s.speed += (moved / Math.max(dt, 0.001) - s.speed) * Math.min(1, dt * 8);
    const seated = mode === 'sit' || mode === 'head-down' || mode === 'cheer';
    const wantMove = !seated && (mode === 'walk' || s.speed > 0.35) ? 1 : 0;
    s.moving += (wantMove - s.moving) * Math.min(1, dt * 8);
    s.phi += moved / 0.62 * Math.PI;
    const w = s.moving, phi = s.phi;

    /* WHO THEY ARE: build, height, hair, clothes, from their look */
    const pick = (arr, sh) => arr[((look >>> sh) & 0xffff) % arr.length];
    const bit = (sh, n) => ((look >>> sh) & 0xffff) % n;
    const build = 0.92 + bit(13, 5) * 0.05, tall = 0.95 + bit(17, 5) * 0.025;
    const hairStyle = opts.hair != null ? opts.hair : bit(21, HAIR.length);   // the rig draws a shaved head as buzzed
    const shirt = opts.shirt != null ? opts.shirt : pick(C.shirts, 0), pants = opts.pants != null ? opts.pants : pick(C.pants, 3);
    const skin = opts.skin != null ? opts.skin : pick(C.skin, 6), hairC = opts.hairColor != null ? opts.hairColor : pick(C.hair, 9);
    const shoes = pick(C.shoes || [0x1a1a1a, 0x3a2a1c, 0xe8e4dc, 0x5a1a1a], 25), shortSleeves = opts.sleeves != null ? !opts.sleeves : bit(27, 3) === 0;

    rest();
    root.position.set(W(s.x), opts.lift || 0, Zof(s.y)); root.rotation.set(0, s.yaw, 0); root.scale.set(build, tall, Math.min(build, 1.05));
    if (opts.size) root.scale.multiplyScalar(opts.size);   // a kid, in the opening
    const sn = Math.sin(phi), cs = Math.cos(phi);

    /* LEGS */
    if (seated) {
      hips.position.y = 0.86; hips.position.z = -0.04;
      for (const S of [L, Rt]) { S.thigh.rotation.x = -1.42; S.knee.rotation.x = 1.32 + S.s * 0.06; S.ankle.rotation.x = 0.1; S.hip.rotation.y = S.s * 0.08; }
    } else {
      /* standing: a little weight shift; walking: thighs swing, knees bend on the swing, a heel lifts */
      const shift = Math.sin(t * 0.7 + look) * 0.025 * (1 - w);
      hips.position.x = shift; hips.rotation.z = -shift * 1.2;
      for (const S of [L, Rt]) {
        const ph = S.s < 0 ? phi : phi + Math.PI, a = Math.sin(ph), fwd = Math.cos(ph);
        S.thigh.rotation.x = -a * 0.48 * w + (S.s * shift > 0 ? -0.04 : 0.02) * (1 - w);
        S.knee.rotation.x = (0.08 + 0.75 * Math.max(0, fwd) * Math.max(0, fwd)) * w + 0.03 * (1 - w);
        S.ankle.rotation.x = (-a * 0.25 - Math.max(0, fwd) * 0.2) * w;
      }
      hips.position.y = HIP_Y - (0.035 - Math.abs(cs) * 0.045) * w;
      hips.rotation.y = sn * 0.12 * w;
      spine.rotation.y = -sn * 0.18 * w; spine.rotation.x = 0.06 * w;
    }
    /* breathing, and the head looking about now and then */
    chest.scale.set(1, 1 + Math.sin(t * 1.8 + look) * 0.012, 1);
    head.rotation.y = (Math.sin(t * 0.37 + look * 0.01) * 0.35 + Math.sin(t * 0.91 + look) * 0.1) * (1 - w * 0.7);
    head.rotation.x = Math.sin(t * 0.53 + look) * 0.06 - 0.04;

    /* ARMS: swing with the walk, or hang relaxed, unless the hands are busy */
    for (const S of [L, Rt]) {
      const ph = S.s < 0 ? phi + Math.PI : phi;
      S.up.rotation.x = -Math.sin(ph) * 0.42 * w + 0.03; S.el.rotation.x = -0.18 - Math.max(0, -Math.sin(ph)) * 0.35 * w;
      S.sh.rotation.z = S.s * (0.1 + 0.02 * Math.sin(t * 1.8 + look));
    }
    let sipping = false;
    if (seated) {
      /* elbows on the bar */
      for (const S of [L, Rt]) { S.up.rotation.x = -0.55; S.up.rotation.z = -S.s * 0.15; S.el.rotation.x = -1.05; S.el.rotation.y = -S.s * 0.25; }
      spine.rotation.x = 0.12;
    }
    if (mode === 'pour') { Rt.up.rotation.x = -1.25; Rt.el.rotation.x = -0.5; L.up.rotation.x = -0.5; L.el.rotation.x = -1.1; }
    else if (mode === 'carry' || (opts.tray || 0) > 0) {
      /* a tray (or a glass) held out on the right forearm; two hands for a full tray */
      Rt.up.rotation.x = -0.35; Rt.el.rotation.x = -1.25; Rt.up.rotation.z = 0.12;
      if ((opts.tray || 0) > 1) { L.up.rotation.x = -0.35; L.el.rotation.x = -1.25; L.up.rotation.z = -0.12; }
    }
    if (mode === 'cheer') { Rt.up.rotation.x = -2.8; Rt.up.rotation.z = 0.2; Rt.el.rotation.x = -0.25; spine.rotation.x = -0.05; }
    if (mode === 'head-down') { spine.rotation.x = 0.75; neck.rotation.x = 0.35; for (const S of [L, Rt]) { S.up.rotation.x = -1.55; S.el.rotation.x = -0.9; S.el.rotation.y = -S.s * 0.6; } }
    if (opts.sip && mode === 'sit') {
      /* a sip every so often: the glass comes up to the mouth and back down */
      const c = (t * 0.22 + (look & 1023) / 1023) % 1;
      if (c < 0.16) { const e = Math.sin(c / 0.16 * Math.PI); Rt.up.rotation.x = -0.55 - e * 0.55; Rt.up.rotation.z = -0.15 - e * 0.25; Rt.el.rotation.x = -1.05 - e * 1.1; head.rotation.x = -e * 0.25; sipping = e > 0.35; }
    }
    if (opts.wave) {
      /* ready to order: a hand up, waving you over */
      const k = Math.sin(t * 5 + look);
      Rt.up.rotation.x = -2.5; Rt.up.rotation.z = 0.35 + k * 0.18; Rt.el.rotation.x = -0.35; Rt.el.rotation.z = k * 0.25; head.rotation.y = 0;
    }
    if (opts.talk) { head.rotation.y = 0; head.rotation.x = Math.sin(t * 6) * 0.04; L.el.rotation.x = -0.6 - Math.max(0, Math.sin(t * 2.3)) * 0.5; }

    /* DRUNK: the body sways and the head wobbles a beat behind */
    if (sway) { spine.rotation.z = Math.sin(t * 2.1 + look) * sway; head.rotation.z = Math.sin(t * 1.7 + look) * sway * 1.6; if (!seated) hips.position.x += Math.sin(t * 1.3 + look) * sway * 0.4; }
    root.updateMatrixWorld(true);

    /* THE MODEL, once loaded: its bones follow the rig's joints */
    if (bodies) return drive(key, s, look, opts, { skin, hairC, shirt, pants, shoes, shortSleeves, hairStyle }, sipping);

    /* DRAW: every part into its instanced mesh */
    emit(P.pelvis, pelvisN, pants); emit(P.torso, chest, shirt);
    emit(P.head, head, skin); emit(P.face, head); emit(P.brows, head, hairC);
    emit(hairParts[hairStyle], head, hairStyle === 3 ? (opts.capColor != null ? opts.capColor : shirt) : hairC);
    if (opts.apron) emit(P.apron, apronN);
    for (const S of [L, Rt]) {
      emit(P.upperArm, S.up, shirt); emit(P.foreArm, S.el, shortSleeves ? skin : shirt); emit(P.hand, S.hand, skin);
      emit(P.thigh, S.thigh, pants); emit(P.shin, S.knee, pants); emit(P.shoe, S.ankle, shoes);
    }
    Rt.hand.getWorldPosition(handW); L.hand.getWorldPosition(handLW); head.getWorldPosition(headW);
    return { hand: handW, handL: handLW, head: headW, sipping };
  }
  /* the torso's lathe starts at the chest node's origin: draw it from the hips up */
  chest.position.y = 0.0;

  /* ---------------------------------------------------------------- the models
     Each body is made ready once: its arms and legs straightened to hang down like the rig's at rest (the
     models come in a T pose), its hips set at the rig's height, its head sized. Then for every bone we keep
     its rest turn in the model's space and the rig joint that moves it. */
  let bodies = null;
  const MAP = { Hips: hips, Spine: spine, Chest: chest, Neck: neck, Head: head };
  const SIDE = { Shoulder: 'sh', Arm: 'up', ForeArm: 'el', Hand: 'hand', UpLeg: 'thigh', Leg: 'knee', Foot: 'ankle' };
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), va = new THREE.Vector3(), vb = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0);
  const worldQ = (o, q) => o.getWorldQuaternion(q);
  function prepare(gltf, i) {
    const sc = gltf.scene; sc.updateMatrixWorld(true);
    const bone = (n) => sc.getObjectByName(n);
    /* which of the model's sides is the rig's +x (Rt) */
    const lx = bone('LeftArm').getWorldPosition(va).x, plus = lx > 0 ? 'Left' : 'Right', minus = lx > 0 ? 'Right' : 'Left';
    /* straighten: each limb bone turned so its child hangs straight down */
    for (const sd of ['Left', 'Right']) for (const [b, c] of [['Arm', 'ForeArm'], ['ForeArm', 'Hand'], ['UpLeg', 'Leg'], ['Leg', 'Foot']]) {
      sc.updateMatrixWorld(true);
      const B = bone(sd + b), Cb = bone(sd + c); B.getWorldPosition(va); Cb.getWorldPosition(vb);
      qa.setFromUnitVectors(vb.sub(va).normalize(), down);
      worldQ(B.parent, qb); const wq = worldQ(B, new THREE.Quaternion());
      B.quaternion.copy(qb.clone().invert().multiply(qa).multiply(wq));
    }
    sc.updateMatrixWorld(true);
    /* the size: hips at the rig's height; the head measured from its bone to the top of the model */
    const hipY = bone('Hips').getWorldPosition(va).y, headY = bone('Head').getWorldPosition(vb).y;
    const top = new THREE.Box3().setFromObject(sc).max.y, k = HIP_Y / hipY;
    const info = { sc, k, headH: (top - headY) * k, bones: [] };
    sc.traverse(o => {
      if (!o.isBone) return;
      let node = MAP[o.name] || null;
      for (const sd of [plus, minus]) if (o.name.startsWith(sd) && SIDE[o.name.slice(sd.length)]) node = (sd === plus ? Rt : L)[SIDE[o.name.slice(sd.length)]];
      info.bones.push({ name: o.name, node, rest: worldQ(o, new THREE.Quaternion()), parentRest: worldQ(o.parent, new THREE.Quaternion()) });
    });
    info.hipsRest = bone('Hips').position.clone();
    info.hipsParentInv = bone('Hips').parent.matrixWorld.clone().invert();
    info.hipsWorld = bone('Hips').getWorldPosition(new THREE.Vector3());
    info.hands = { Rt: plus + 'Hand', L: minus + 'Hand' };
    return info;
  }
  loadModels().then(() => {
    if (!models) return;
    bodies = models.map(prepare);
    /* the same head on everyone: the feminine body's head, HEAD times, at the rig's size */
    const want = bodies[1].headH * HEAD;
    bodies.forEach(b => {
      b.sc.getObjectByName('Head').scale.setScalar(want / b.headH);
      for (const h of ['LeftHand', 'RightHand']) b.sc.getObjectByName(h).scale.setScalar(0.8);   // the models' mitten hands, a little smaller
    });
  });

  /* A SKIN, painted from a look on the models' shared layout (1024 square): the head runs round x 0-640, the face
     at x 320; the shirt and its sleeves below; the shoes top right; the pants bottom right. */
  const css = (h) => '#' + new THREE.Color(h).getHexString();
  function paint(P) {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.scale(0.5, 0.5);
    const hb = (n) => ((P.look * 2654435761 + n * 40503) >>> 0) % 997 / 997;
    g.fillStyle = P.skin; g.fillRect(0, 0, 1024, 1024);
    /* hair: short, long down the back, a bun, a cap, buzzed or curly; some are bald */
    const style = P.hairStyle, bald = P.bald != null ? P.bald : !P.female && hb(1) < 0.12;
    if (!bald) {
      g.fillStyle = P.hair; g.globalAlpha = style === 4 ? 0.75 : 1;
      const back = style === 1 || style === 2 ? 470 : 250, side = style === 1 ? 330 : style === 4 ? 160 : 190, fr = 150 + hb(2) * 25;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(640, 0); g.lineTo(640, back);
      g.bezierCurveTo(560, back, 500, side, 470, side - 10); g.bezierCurveTo(440, fr, 400, fr, 380, fr + 15);
      g.bezierCurveTo(340, fr, 300, fr, 260, fr + 15); g.bezierCurveTo(230, fr, 190, fr, 170, side - 10); g.bezierCurveTo(140, side, 80, back, 0, back); g.closePath(); g.fill();
      if (style === 5) { g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(hb(i + 10) * 640, hb(i + 80) * (fr - 10), 9, 0, 7); g.fill(); } }
      g.globalAlpha = 1;
    }
    if (style === 3) { g.fillStyle = P.cap; g.fillRect(0, 0, 640, 120); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, 112, 640, 8); }
    /* the face: brows, eyes, a nose, a mouth, cheeks; spacing and shapes vary person to person */
    const sp = 30 + hb(3) * 8, ey = 220 + hb(4) * 8, eyeC = ['#3a2414', '#4a7a3a', '#3a6a9a', '#6a4a2a', '#2a2a2a'][Math.floor(hb(5) * 5)];
    g.fillStyle = 'rgba(200,90,80,.16)'; for (const x of [322 - sp - 30, 322 + sp + 30]) { g.beginPath(); g.ellipse(x, ey + 42, 20, 12, 0, 0, 7); g.fill(); }
    for (const x of [322 - sp, 322 + sp]) {
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, ey, 14, 11, 0, 0, 7); g.fill();
      g.fillStyle = eyeC; g.beginPath(); g.arc(x + 1, ey + 1, 8, 0, 7); g.fill();
      g.fillStyle = '#111'; g.beginPath(); g.arc(x + 1, ey + 1, 4, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 4, ey - 3, 2.2, 0, 7); g.fill();
      const tilt = (hb(6) - 0.5) * 10 * (x < 322 ? 1 : -1);
      g.strokeStyle = P.hair; g.lineWidth = 4 + hb(7) * 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 15, ey - 22 + tilt); g.quadraticCurveTo(x, ey - 31, x + 15, ey - 21 - tilt); g.stroke();
      if (P.female) { g.strokeStyle = '#2a1a14'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, ey, 15, 12, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); }
    }
    if (hb(8) < 0.14) { g.strokeStyle = '#1a1a1a'; g.lineWidth = 4; for (const x of [322 - sp, 322 + sp]) g.strokeRect(x - 20, ey - 15, 40, 30); g.beginPath(); g.moveTo(322 - sp + 20, ey); g.lineTo(322 + sp - 20, ey); g.stroke(); }
    if (hb(9) < 0.2) { g.fillStyle = 'rgba(140,70,40,.35)'; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(322 + (hb(i + 30) - 0.5) * 110, ey + 30 + hb(i + 50) * 25, 2.5, 0, 7); g.fill(); } }
    g.strokeStyle = 'rgba(120,60,40,.45)'; g.lineWidth = 3; g.beginPath(); g.moveTo(322, ey + 12); g.quadraticCurveTo(315 - hb(10) * 6, ey + 34, 326, ey + 38); g.stroke();
    const mw = 14 + hb(11) * 10, smile = 4 + hb(12) * 12;
    g.strokeStyle = P.female ? '#b85060' : 'rgba(120,50,40,.9)'; g.lineWidth = 5; g.beginPath(); g.moveTo(322 - mw, ey + 60); g.quadraticCurveTo(322, ey + 60 + smile, 322 + mw, ey + 60); g.stroke();
    const beard = P.face ? P.face === 'beard' : !P.female && hb(13) < 0.3, stache = P.face ? P.face === 'stache' : !P.female && !beard && hb(14) < 0.15;
    if (beard) { g.fillStyle = P.hair; g.globalAlpha = 0.9; g.beginPath(); g.moveTo(240, ey + 30); g.quadraticCurveTo(322, ey + 140, 404, ey + 30); g.quadraticCurveTo(390, ey + 80, 322, ey + 92); g.quadraticCurveTo(254, ey + 80, 240, ey + 30); g.fill(); g.globalAlpha = 1; }
    if (beard || stache) { g.fillStyle = P.hair; g.fillRect(322 - mw - 6, ey + 46, (mw + 6) * 2, 9); }
    /* the shirt and its sleeves (x 30-610, y 660-815 run down the arms) */
    g.fillStyle = P.shirt; g.fillRect(150, 490, 340, 534); g.fillRect(0, 490, 640, 160);
    if (!P.short) g.fillRect(0, 650, 640, 170); else { g.fillRect(150, 650, 340, 170); g.fillRect(60, 650, 90, 170); g.fillRect(490, 650, 90, 170); }
    const pat = P.pattern ? { plain: 1, stripes: 0.1, check: 0.2, collar: 0.4 }[P.pattern] : hb(15);
    if (pat < 0.15) { g.fillStyle = 'rgba(255,255,255,.18)'; for (let y = 500; y < 1024; y += 44) g.fillRect(150, y, 340, 16); }
    else if (pat < 0.3) { g.fillStyle = 'rgba(0,0,0,.14)'; for (let x = 150; x < 490; x += 40) g.fillRect(x, 490, 14, 534); for (let y = 500; y < 1024; y += 40) g.fillRect(150, y, 340, 14); }
    else if (pat < 0.45) { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.moveTo(270, 490); g.lineTo(322, 560); g.lineTo(374, 490); g.fill(); }
    if (P.apron) { g.fillStyle = P.apronColor || '#1b1b1b'; g.fillRect(230, 760, 180, 264); g.fillRect(150, 790, 340, 18); }
    /* pants, shoes and their soles */
    g.fillStyle = P.pants; g.fillRect(610, 765, 414, 259);
    g.fillStyle = P.shoes; g.fillRect(640, 130, 185, 395); g.fillStyle = '#2a2420'; g.fillRect(640, 0, 384, 130);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return t;
  }

  const crowd = new Map();
  const Wq = new THREE.Quaternion(), rootInv = new THREE.Quaternion(), hand3 = new THREE.Vector3(), hand3L = new THREE.Vector3(), head3 = new THREE.Vector3();
  /* the rig joint's turn in the rig's own space: its local turns multiplied up to the root */
  function rigTurn(node, out) { out.identity(); for (let n = node; n && n !== root; n = n.parent) out.premultiply(n.quaternion); return out; }
  function drive(key, s, look, opts, col, sipping) {
    const hb = (n) => ((look * 2246822519 + n * 3266489917) >>> 0) % 1000 / 1000;
    const kid = opts.size && opts.size < 0.9, female = !kid && hb(1) < 0.42, large = !kid && !female && hb(2) < 0.3;
    const bi = kid ? 3 : opts.body === 'slim' ? 1 : opts.body === 'broad' ? 2 : opts.body === 'medium' ? 0 : female ? 1 : large ? 2 : 0, B = bodies[bi];
    const texKey = [bi, col.skin, col.hairC, col.shirt, col.pants, col.shoes, col.shortSleeves, col.hairStyle, !!opts.apron, opts.capColor, opts.bald, opts.face, opts.pattern, opts.apronColor].join(',');
    let P = crowd.get(key);
    if (P && P.bi !== bi) { drop(P); crowd.delete(key); P = null; }
    if (!P) {
      const obj = cloneSkinned(B.sc), holder = new THREE.Group(); holder.scale.setScalar(B.k); holder.add(obj);
      const person = new THREE.Group(); person.add(holder); scene.add(person);
      const mat = new THREE.MeshStandardMaterial({ roughness: 0.72 });
      obj.traverse(o => { if (o.isMesh) { o.material = mat; o.castShadow = true; o.frustumCulled = false; } });
      const byName = {}; obj.traverse(o => { if (o.isBone) byName[o.name] = o; });
      const bones = B.bones.map(b => ({ ...b, bone: byName[b.name], w: new THREE.Quaternion(), o: new THREE.Quaternion(), up: -1 }));
      bones.forEach(b => { b.up = bones.findIndex(x => x.bone === b.bone.parent); });
      P = { bi, person, mat, bones, byName, texKey: null };
      crowd.set(key, P);
    }
    if (P.texKey !== texKey) {
      if (P.mat.map) P.mat.map.dispose();
      P.mat.map = paint({ look, female: bi === 1, skin: css(col.skin), hair: css(col.hairC), shirt: css(col.shirt), pants: css(col.pants), shoes: css(col.shoes), short: col.shortSleeves, hairStyle: col.hairStyle, apron: !!opts.apron, apronColor: opts.apronColor, cap: css(opts.capColor != null ? opts.capColor : col.shirt), bald: opts.bald, face: opts.face, pattern: opts.pattern });
      P.mat.needsUpdate = true; P.texKey = texKey;
    }
    P.used = frame; P.person.visible = true;
    /* where they stand: the rig's root, its build and height */
    P.person.position.copy(root.position); P.person.quaternion.copy(root.quaternion); P.person.scale.copy(root.scale);
    /* every bone: the rig joint's turn carried onto the bone's rest, in the model's space */
    const bs = P.bones;
    for (const b of bs) {
      const pb = b.up >= 0 ? bs[b.up] : null;
      if (b.node) rigTurn(b.node, b.o); else if (pb) b.o.copy(pb.o); else b.o.identity();
      b.w.copy(b.o).multiply(b.rest);
      b.bone.quaternion.copy(Wq.copy(pb ? pb.w : b.parentRest).invert().multiply(b.w));
    }
    /* the hips move with the rig's (seated lower, the weight shifting), in the model's own units */
    const hp = P.byName.Hips;
    va.set(hips.position.x, hips.position.y - HIP_Y, hips.position.z).divideScalar(B.k).add(B.hipsWorld);
    hp.position.copy(va.applyMatrix4(B.hipsParentInv));
    P.person.updateMatrixWorld(true);
    P.byName[B.hands.Rt].getWorldPosition(hand3); P.byName[B.hands.L].getWorldPosition(hand3L); P.byName.Head.getWorldPosition(head3);
    return { hand: hand3, handL: hand3L, head: head3, sipping };
  }
  function drop(P) { scene.remove(P.person); if (P.mat.map) P.mat.map.dispose(); P.mat.dispose(); }

  function begin() { frame++; for (const m of counts.keys()) counts.set(m, 0); }
  function end() {
    for (const [m, n] of counts) { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    for (const [k, s] of mem) if (s.used !== frame) mem.delete(k);
    for (const [k, P] of crowd) if (P.used !== frame) { if (P.used < frame - 120) { drop(P); crowd.delete(k); } else P.person.visible = false; }
  }
  function stats() {
    let calls = 0, tris = 0; for (const [m, n] of counts) if (n) { calls++; const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * n; }
    for (const P of crowd.values()) if (P.person.visible) { calls++; tris += 1100; }
    return { calls, tris };
  }
  return { put, begin, end, stats };
}
