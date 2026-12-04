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
 * THE LOOK (the owner, 2026-12-04: "I like our characters in [the golf course game] better than this game ... Rendered
 * cartoonish style characters"). Toys, like the golf course game's golfers: a round bean of a body, a big round head
 * with a simple face (dot eyes with a shine, brows, a smile, rosy cheeks), stubby arms with round mitten hands,
 * short legs in rounded shoes. They are lit in the studio (look.js) with a soft satin finish, so they read as
 * rendered toys, not flat ones. Every head is the same size; the build, height, hair, skin and clothes come from
 * the look, so no two are alike. Drawn here in code: nothing to load. */

/* the people are drawn in code, so they are ready at once (snap.js asks before it draws a portrait) */
export const peopleReady = () => true;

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

  const HEAD_R = 0.27;   // one head size for everyone: big and round, about a third of the figure
  const FY = 0.27, FZ = HEAD_R * 0.93;   // the face's centre on the front of the head
  const G = {
    /* the body: a round bean from the hips to the shoulders, a little flat front to back */
    torso: (() => {
      const pts = [[0.0, 0.0], [0.02, 0.17], [0.1, 0.235], [0.24, 0.255], [0.36, 0.245], [0.45, 0.21], [0.51, 0.13], [0.53, 0.0]].map(([y, r]) => new THREE.Vector2(r, y));
      const g = new THREE.LatheGeometry(pts, 20); g.scale(1, 1, 0.84); return g;
    })(),
    pelvis: merge([[sph(0.2, 14, 10), M(0, 0, 0, 1.05, 0.7, 0.86)]]),
    /* the head: a big ball, a button nose and ears, all skin, sat on a short neck */
    head: merge([
      [sph(HEAD_R, 24, 18), M(0, HEAD_R + 0.02, 0, 1, 0.96, 0.98)],
      [new THREE.CylinderGeometry(0.07, 0.08, 0.08, 10), M(0, 0.02, 0)],
      [sph(0.034, 10, 8), M(0, FY - 0.05, FZ + 0.012, 1.1, 0.9, 0.9)],
      [sph(0.05, 10, 8), M(-HEAD_R + 0.01, HEAD_R, -0.01, 0.5, 0.9, 0.75)], [sph(0.05, 10, 8), M(HEAD_R - 0.01, HEAD_R, -0.01, 0.5, 0.9, 0.75)],
    ]),
    /* the face, drawn dark: tall dot eyes and a smile */
    face: merge([
      [sph(0.036, 12, 10), M(-0.088, FY + 0.03, FZ - 0.012, 0.85, 1.25, 0.5)], [sph(0.036, 12, 10), M(0.088, FY + 0.03, FZ - 0.012, 0.85, 1.25, 0.5)],
      [new THREE.TorusGeometry(0.045, 0.01, 6, 14, Math.PI), M(0, FY - 0.075, FZ - 0.012, 1, 0.75, 1, -0.25, 0, Math.PI)],
    ]),
    /* the shine in each eye */
    shine: merge([[sph(0.012, 8, 6), M(-0.078, FY + 0.05, FZ + 0.004)], [sph(0.012, 8, 6), M(0.098, FY + 0.05, FZ + 0.004)]]),
    /* rosy cheeks, just proud of the skin */
    cheeks: merge([[sph(0.04, 10, 8), M(-0.15, FY - 0.045, FZ - 0.042, 1, 0.62, 0.35, 0, -0.55, 0)], [sph(0.04, 10, 8), M(0.15, FY - 0.045, FZ - 0.042, 1, 0.62, 0.35, 0, 0.55, 0)]]),
    brows: merge([[new THREE.CapsuleGeometry(0.011, 0.045, 2, 6), M(-0.09, FY + 0.105, FZ - 0.04, 1, 1, 1, -0.2, 0, Math.PI / 2 + 0.12)], [new THREE.CapsuleGeometry(0.011, 0.045, 2, 6), M(0.09, FY + 0.105, FZ - 0.04, 1, 1, 1, -0.2, 0, Math.PI / 2 - 0.12)]]),
    /* stubby arms and round mitten hands */
    upperArm: limb(0.078, 0.13), foreArm: limb(0.072, 0.11), hand: merge([[sph(0.082, 12, 10), M(0, -0.04, 0.005, 0.95, 1, 0.85)]]),
    /* short legs in round toy shoes */
    thigh: limb(0.105, 0.2), shin: limb(0.095, 0.2),
    shoe: merge([[new THREE.CapsuleGeometry(0.085, 0.1, 4, 10), M(0, -0.05, 0.045, 1.1, 0.95, 0.85, Math.PI / 2, 0, 0)]]),
    apron: merge([[new THREE.BoxGeometry(0.36, 0.3, 0.03), M(0, -0.14, 0, 1, 1, 1, -0.12)]]),
  };
  /* hairstyles, each drawn over the same head */
  const R0 = HEAD_R, HY = HEAD_R + 0.02;
  const cap = (r, f = 0.55) => new THREE.SphereGeometry(r, 20, 10, 0, TAU, 0, Math.PI * f);
  const HAIR = [
    /* short */ merge([[cap(R0 + 0.02, 0.5), M(0, HY + 0.02, -0.03, 1, 1.03, 1.04, -0.08)]]),
    /* long, past the shoulders */ merge([[cap(R0 + 0.024, 0.56), M(0, HY + 0.015, -0.03, 1.02, 1.05, 1.05, -0.06)], [new THREE.CapsuleGeometry(0.2, 0.16, 4, 12), M(0, HY - 0.14, -0.1, 1.2, 1, 0.6)]]),
    /* a bun */ merge([[cap(R0 + 0.018, 0.5), M(0, HY + 0.02, -0.03, 1, 1.03, 1.04, -0.08)], [sph(0.1, 12, 10), M(0, HY + 0.27, -0.12)]]),
    /* a cap, brim forward */ merge([[cap(R0 + 0.026, 0.48), M(0, HY + 0.02, 0, 1, 0.92, 1.02)], [new THREE.CylinderGeometry(0.2, 0.2, 0.022, 16, 1, false, -Math.PI / 2, Math.PI), M(0, HY + 0.07, 0.15, 1, 1, 1.15, 0.08)]]),
    /* buzzed, close to the head */ merge([[cap(R0 + 0.008, 0.46), M(0, HY + 0.02, -0.02, 1, 1.02, 1.02, -0.1)]]),
    /* curly: a cloud of little balls */ merge([...Array.from({ length: 13 }, (_, i) => { const a = i / 13 * TAU, b = (i % 3) * 0.25 + 0.2; return [sph(0.09, 10, 8), M(Math.sin(a) * R0 * Math.cos(b), HY + 0.05 + R0 * Math.sin(b) * 0.85, Math.cos(a) * R0 * Math.cos(b) - 0.05)]; }), [cap(R0 + 0.016, 0.5), M(0, HY + 0.02, -0.03, 1, 1.03, 1.03, -0.08)]]),
  ];

  /* ---------------------------------------------------------------- the instanced parts */
  const mat = (o) => new THREE.MeshStandardMaterial({ roughness: 0.55, ...o });   // a soft satin finish under the studio light: a rendered toy
  const part = (geo, m, n) => { const x = new THREE.InstancedMesh(geo, m, n); x.castShadow = true; x.count = 0; x.frustumCulled = false; scene.add(x); return x; };
  const P = {
    torso: part(G.torso, mat({ roughness: 0.85 }), MAXF), pelvis: part(G.pelvis, mat({ roughness: 0.85 }), MAXF),
    head: part(G.head, mat({ roughness: 0.5 }), MAXF), face: part(G.face, mat({ color: 0x1a110e, roughness: 0.25 }), MAXF), brows: part(G.brows, mat({ roughness: 0.9 }), MAXF),
    shine: part(G.shine, new THREE.MeshBasicMaterial({ color: 0xffffff }), MAXF), cheeks: part(G.cheeks, mat({ color: 0xf08a7a, roughness: 0.7, transparent: true, opacity: 0.6, depthWrite: false }), MAXF),
    upperArm: part(G.upperArm, mat({ roughness: 0.85 }), MAXF * 2), foreArm: part(G.foreArm, mat({ roughness: 0.75 }), MAXF * 2), hand: part(G.hand, mat({ roughness: 0.55 }), MAXF * 2),
    thigh: part(G.thigh, mat({ roughness: 0.85 }), MAXF * 2), shin: part(G.shin, mat({ roughness: 0.85 }), MAXF * 2), shoe: part(G.shoe, mat({ roughness: 0.5 }), MAXF * 2),
    apron: part(G.apron, mat({ color: 0x1b1b1b, roughness: 0.9 }), 8),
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
  const HIP_Y = 0.64, THIGH = 0.26, SHIN = 0.25, UPPER = 0.2, FORE = 0.17;
  spine.position.y = 0.04; neck.position.y = 0.5; apronN.position.set(0, 0.15, 0.2);
  for (const S of [L, Rt]) {
    S.sh.position.set(S.s * 0.25, 0.38, 0); S.el.position.y = -UPPER; S.hand.position.y = -FORE;
    S.hip.position.set(S.s * 0.11, -0.02, 0); S.knee.position.y = -THIGH; S.ankle.position.y = -SHIN;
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
    head.scale.set(1 / build, 1 / tall, 1 / Math.min(build, 1.05));   // the build and height are the body's: every head is the same size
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

    /* DRAW: every part into its instanced mesh */
    emit(P.pelvis, pelvisN, pants); emit(P.torso, chest, shirt);
    emit(P.head, head, skin); emit(P.face, head); emit(P.shine, head); emit(P.cheeks, head); emit(P.brows, head, hairC);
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

  function begin() { frame++; for (const m of counts.keys()) counts.set(m, 0); }
  function end() {
    for (const [m, n] of counts) { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    for (const [k, s] of mem) if (s.used !== frame) mem.delete(k);
  }
  function stats() {
    let calls = 0, tris = 0; for (const [m, n] of counts) if (n) { calls++; const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * n; }
    return { calls, tris };
  }
  return { put, begin, end, stats };
}
