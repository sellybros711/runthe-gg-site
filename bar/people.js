/* Run The Pub: the people.
 *
 * Every person in the room (you, your staff, the patrons, the morning's visitor) is one posed rig whose
 * parts are drawn as instanced meshes: a handful of draw calls for the whole crowd.
 *
 * THE RIG: hips, a shaped torso, a neck and head, a face with its own joints (two eyes, two brows, a mouth),
 * upper and lower arms with hands, thighs, shins and shoes, and a hairstyle. Builds, heights, skin, hair, clothes and sleeves come from the
 * person's `look` number, so a crowd is varied and the same person always looks the same.
 *
 * THE MOTION: the legs stride by the distance actually walked (no sliding feet), with knees that bend
 * on the swing, a bob and a counter-swing of the arms. The upper body does its own thing at the same
 * time: carry a tray while walking, pour, sip a drink, cheer. Standing still breathes and shifts its
 * weight; a drunk sways. All of it is drawing: the sim never reads any of it.
 *
 * THE LOOK (the owner, 2026-12-04: "Rendered cartoonish style characters", then "make them as detailed and stylized
 * as real video games do"). Stylized characters, drawn here in code: nothing to load.
 *   The head is shaped (full cheeks, a chin, a flat face), never a ball, and every head is the same size.
 *   The eyes are soft and friendly: a small white, a big iris in the person's own colour that nearly fills it, a
 *   pupil, a thin lid line and two shines. Never a wide stare (the owner, 2026-12-04: "a little scary").
 *   They blink. The brows and the mouth move with what the person is doing: a grin with teeth for a wave or a
 *   cheer, happy shut eyes for a cheer, an O for talking and sipping, heavy lids when sloppy.
 *   Hair is sculpted: a cap that follows the skull plus chunky tufts. Thirteen styles, beards, moustaches, glasses.
 *   The body is one silhouette, not parts (the owner, 2026-12-04: "shapes thrown together"): the shirt has a soft
 *   cap over each shoulder, the hips sit flush under its hem, and each limb keeps one width through its joint. No
 *   rings at the hems.
 *   Clothes have detail: crew necks, collars with buttons, hoodies, hoops, open jackets, trainers on a pale sole,
 *   an apron with a bib and a pocket.
 *   Every surface has a soft rim of light in its own colour, and they are lit in the studio (look.js).
 * The build, height, hair, skin, eyes and clothes come from the look, so no two are alike. */

/* the people are drawn in code, so they are ready at once (snap.js asks before it draws a portrait) */
export const peopleReady = () => true;

export function createPeople(THREE, scene, opt) {
  const { W, Zof, C, MAXF } = opt;
  const TAU = Math.PI * 2;

  /* ---------------------------------------------------------------- geometry */
  /* join a few small shapes into one geometry (non-indexed), each placed by its own matrix */
  function merge(list) {
    const pos = [], nor = [], colr = [], tint = list.some(e => e[2] != null);
    const m3 = new THREE.Matrix3(), v = new THREE.Vector3(), c = new THREE.Color();
    for (const [g0, m, hex] of list) {
      const g = g0.index ? g0.toNonIndexed() : g0;
      m3.getNormalMatrix(m); c.setHex(hex != null ? hex : 0xffffff);
      const p = g.attributes.position, n = g.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m); pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(n, i).applyMatrix3(m3).normalize(); nor.push(v.x, v.y, v.z);
        if (tint) colr.push(c.r, c.g, c.b);
      }
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    if (tint) out.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    return out;
  }
  const M = (x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  /* a limb: a capsule hanging down from its joint */
  const limb = (r, len) => { const g = new THREE.CapsuleGeometry(r, len, 3, 8); g.translate(0, -len / 2, 0); return g; };
  const sph = (r, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h);

  const HEAD_R = 0.27;   // one head size for everyone: big, about a third of the figure
  const R0 = HEAD_R, HY = HEAD_R + 0.02;   // the head's centre over the neck joint
  /* THE HEAD'S SHAPE: not a ball. Full cheeks low down, a chin that tapers, a flatter face, a taller crown. Hair,
     beards and everything on the face are bent by the same rule, so they sit on it. */
  const sm = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  function warpPoint(v, R) {
    const ny = v.y / R;
    if (ny < 0) {
      const d = (ny + 0.28) / 0.25;
      v.x *= (1 - 0.2 * sm((-ny - 0.35) / 0.65)) * (1 + 0.07 * Math.exp(-d * d));
      v.z *= 1 - 0.1 * sm((-ny - 0.5) / 0.5); v.y *= 0.95;
    } else v.y *= 1.03;
    if (v.z > 0) v.z *= 0.95;
    return v;
  }
  function headWarp(g, R) {
    const p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { warpPoint(v.fromBufferAttribute(p, i), R); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); return g;
  }
  /* a point on the head: `ax` round from the nose, `ay` up from the eye line, `out` proud of the skin */
  function onHead(ax, ay, out = 0) {
    const d = new THREE.Vector3(Math.sin(ax) * Math.cos(ay), Math.sin(ay), Math.cos(ax) * Math.cos(ay));
    const v = warpPoint(d.clone().multiplyScalar(R0), R0).addScaledVector(d, out); v.y += HY; return v;
  }
  /* a matrix that lays a shape on the head there, facing out */
  const MH = (ax, ay, out, sx = 1, sy = 1, sz = 1, rz = 0) => new THREE.Matrix4().compose(onHead(ax, ay, out), new THREE.Quaternion().setFromEuler(new THREE.Euler(-ay, ax, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
  const seat = (node, ax, ay, out) => { node.position.copy(onHead(ax, ay, out)); node.rotation.set(-ay, ax, 0, 'YXZ'); };

  /* THE BODY'S SHAPE: the shirt, hips to shoulders, as a profile turned on a lathe and a little flat front to back */
  const TORSO = [[-0.06, 0.203], [0.04, 0.212], [0.2, 0.228], [0.33, 0.236], [0.41, 0.216], [0.47, 0.165], [0.505, 0.11], [0.525, 0.078]], TZ = 0.82;
  const torsoR = (y) => { for (let i = 1; i < TORSO.length; i++) if (y <= TORSO[i][0]) { const [y0, r0] = TORSO[i - 1], [y1, r1] = TORSO[i]; return r0 + (r1 - r0) * Math.max(0, (y - y0) / (y1 - y0)); } return TORSO[TORSO.length - 1][1]; };
  /* a patch of cloth lying on the front of the shirt: from y0 to y1, as wide as half(y) each side */
  function frontPatch(half, y0, y1, off = 0.008, nx = 6, ny = 6) {
    const pos = [], idx = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const y = y0 + (y1 - y0) * j / ny, r = torsoR(Math.max(y, -0.03)), x = Math.min(r * 0.97, half(y)) * (i / nx * 2 - 1);
      pos.push(x, y, TZ * Math.sqrt(Math.max(0, r * r - x * x)) + off);
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  /* a band right round the shirt at a height */
  const band = (y, tube, fat = 2.4) => [new THREE.TorusGeometry(torsoR(y) - 0.006, tube, 6, 24), M(0, y, 0, 1, 1, TZ, Math.PI / 2, 0, 0).multiply(new THREE.Matrix4().makeScale(1, 1, fat))];
  /* a limb that tapers: round at the joint, slimmer at the far end, hanging down */
  const taper = (r1, r2, len) => {
    const pts = []; for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a) * r1, Math.cos(a) * r1)); }
    for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r2, -len - Math.sin(a) * r2)); }
    return new THREE.LatheGeometry(pts.reverse(), 12);
  };
  const I4 = new THREE.Matrix4();
  const WHITE = 0xffffff, INK = 0x1a110e;

  const G = {
    /* the shirt, with a soft cap over each shoulder so the arm grows out of it */
    torso: (() => { const g = new THREE.LatheGeometry(TORSO.map(([y, r]) => new THREE.Vector2(r, y)), 24); g.scale(1, 1, TZ); return merge([[g, I4], [sph(0.098, 14, 10), M(-0.212, 0.388, 0, 1, 0.92, 0.86)], [sph(0.098, 14, 10), M(0.212, 0.388, 0, 1, 0.92, 0.86)]]); })(),
    /* the hips: the top of the trousers, flush with the shirt's hem and rounded under */
    pelvis: (() => { const g = new THREE.LatheGeometry([[-0.115, 0.0], [-0.105, 0.1], [-0.075, 0.17], [-0.035, 0.198], [0.04, 0.2]].map(([y, r]) => new THREE.Vector2(r, y)), 24); g.scale(1, 1, TZ); return g; })(),
    /* the head: the shaped skull, a neck, a button nose and ears */
    head: merge([
      [headWarp(sph(R0, 32, 22), R0), M(0, HY, 0)],
      [new THREE.CylinderGeometry(0.07, 0.085, 0.1, 12), M(0, 0.02, 0)],
      [sph(0.03, 10, 8), MH(0, -0.28, 0.004, 1.1, 0.85, 0.9)],
      [sph(0.052, 10, 8), M(-R0 * 1.02, HY - 0.02, -0.015, 0.42, 0.92, 0.7)], [sph(0.052, 10, 8), M(R0 * 1.02, HY - 0.02, -0.015, 0.42, 0.92, 0.7)],
    ]),
    /* AN EYE, drawn flat on its own joint so it can blink: the white, then the iris (the person's colour) with its
       pupil and the lash line over the top, then two shines */
    eyeWhite: merge([[sph(1, 16, 12), M(0, 0, -0.004, 0.042, 0.052, 0.016)]]),
    eye: merge([
      [sph(1, 16, 10), M(0, -0.002, 0.008, 0.034, 0.045, 0.012), WHITE],
      [sph(1, 12, 8), M(0, -0.002, 0.014, 0.022, 0.031, 0.008), INK],
      [new THREE.TorusGeometry(0.046, 0.005, 6, 16, Math.PI * 0.7), M(0, 0.006, 0.008, 1, 1.15, 1, 0, 0, Math.PI * 0.15), 0x3a2418],
    ]),
    shine: merge([[sph(0.012, 8, 6), M(-0.011, 0.016, 0.026)], [sph(0.005, 6, 5), M(0.011, -0.016, 0.026)]]),
    brow: merge([[new THREE.CapsuleGeometry(0.009, 0.046, 3, 8), M(0, 0, 0, 1, 1, 0.55, 0, 0, Math.PI / 2)]]),
    /* MOUTHS, on their own joint: a smile, an open grin with teeth and a tongue, a little O, a flat line */
    mouths: [
      merge([[new THREE.TorusGeometry(0.05, 0.0095, 6, 16, Math.PI), M(0, 0.02, 0, 1, 0.72, 1, 0, 0, Math.PI), INK], [sph(0.0095, 6, 6), M(-0.05, 0.02, 0), INK], [sph(0.0095, 6, 6), M(0.05, 0.02, 0), INK]]),
      merge([[new THREE.CircleGeometry(0.056, 20, Math.PI, Math.PI), M(0, 0.022, 0.002, 1, 1.05, 1), 0x3a1016], [new THREE.BoxGeometry(0.084, 0.016, 0.006), M(0, 0.014, 0.004), 0xfdf8f0],
        [sph(1, 10, 8), M(0, -0.022, 0.003, 0.03, 0.016, 0.005), 0xe8707a], [new THREE.CapsuleGeometry(0.007, 0.112, 2, 6), M(0, 0.023, 0.003, 1, 1, 0.6, 0, 0, Math.PI / 2), INK]]),
      merge([[sph(1, 12, 8), M(0, 0, 0, 0.024, 0.028, 0.006), 0x3a1016]]),
      merge([[new THREE.CapsuleGeometry(0.008, 0.05, 2, 6), M(0, 0, 0, 1, 1, 0.6, 0, 0, Math.PI / 2), INK]]),
    ],
    cheeks: merge([[sph(0.042, 10, 8), MH(-0.7, -0.36, -0.014, 1, 0.6, 0.3)], [sph(0.042, 10, 8), MH(0.7, -0.36, -0.014, 1, 0.6, 0.3)]]),
    /* a beard that hugs the jaw, and a moustache */
    beard: (() => { const g = headWarp(new THREE.SphereGeometry(R0 * 1.035, 24, 8, Math.PI / 2 - 1.75, 3.5, Math.PI * 0.64, Math.PI * 0.36), R0 * 1.035); return merge([[g, M(0, HY, 0.006)], [sph(0.05, 10, 8), MH(-0.95, -0.28, 0.0, 0.5, 1.5, 0.3)], [sph(0.05, 10, 8), MH(0.95, -0.28, 0.0, 0.5, 1.5, 0.3)]]); })(),
    stache: merge([[sph(1, 10, 8), MH(-0.11, -0.33, 0.008, 0.042, 0.017, 0.014, 0.3)], [sph(1, 10, 8), MH(0.11, -0.33, 0.008, 0.042, 0.017, 0.014, -0.3)]]),
    /* glasses: two round frames, a bridge and the arms back to the ears */
    glasses: merge([
      [new THREE.TorusGeometry(0.06, 0.007, 6, 20), MH(-0.36, -0.1, 0.026)], [new THREE.TorusGeometry(0.06, 0.007, 6, 20), MH(0.36, -0.1, 0.026)],
      [new THREE.CapsuleGeometry(0.006, 0.04, 2, 6), MH(0, -0.08, 0.03, 1, 1, 1, Math.PI / 2)],
      [new THREE.CapsuleGeometry(0.006, 0.2, 2, 6), M(-R0 * 0.99, HY - 0.022, 0.1, 1, 1, 1, Math.PI / 2)], [new THREE.CapsuleGeometry(0.006, 0.2, 2, 6), M(R0 * 0.99, HY - 0.022, 0.1, 1, 1, 1, Math.PI / 2)],
    ]),
    /* arms: one smooth sleeve from shoulder to wrist, and a mitten with a thumb */
    upperArm: taper(0.085, 0.079, 0.13),
    foreArm: taper(0.079, 0.071, 0.11),
    hand: merge([[sph(0.079, 12, 10), M(0, -0.038, 0.004, 0.94, 1, 0.84)], [sph(0.032, 8, 8), M(0, -0.04, 0.056, 0.9, 1.3, 1, 0.4)]]),
    /* legs: tapered trousers, and a trainer on a pale sole */
    thigh: taper(0.108, 0.101, 0.2),
    shin: taper(0.101, 0.093, 0.2),
    shoe: merge([[new THREE.CapsuleGeometry(0.084, 0.11, 4, 10), M(0, -0.042, 0.052, 1.06, 1, 1, Math.PI / 2).multiply(new THREE.Matrix4().makeScale(1, 1, 0.8))]]),
    sole: merge([[new THREE.CapsuleGeometry(0.088, 0.11, 4, 10), M(0, -0.096, 0.052, 1.06, 1, 1, Math.PI / 2).multiply(new THREE.Matrix4().makeScale(1, 1, 0.24))]]),
    /* WHAT THEY WEAR over the shirt: a crew neck, a collar with buttons, a hood and pocket, hoops, an open front */
    outfits: [
      merge([[new THREE.TorusGeometry(0.086, 0.017, 6, 18), M(0, 0.512, 0, 1, 1, 0.9, Math.PI / 2)]]),
      merge([
        [new THREE.BoxGeometry(0.1, 0.055, 0.022), M(-0.052, 0.487, TZ * torsoR(0.487) - 0.004, 1, 1, 1, -0.75, 0.25, 0.55), WHITE], [new THREE.BoxGeometry(0.1, 0.055, 0.022), M(0.052, 0.487, TZ * torsoR(0.487) - 0.004, 1, 1, 1, -0.75, -0.25, -0.55), WHITE],
        [new THREE.TorusGeometry(0.084, 0.016, 6, 18, Math.PI), M(0, 0.515, 0, 1, 1, 0.9, Math.PI / 2, 0, 0), WHITE],
        [frontPatch(() => 0.02, -0.02, 0.46, 0.006, 2, 8), I4, WHITE],
        ...[0.12, 0.23, 0.34].map(y => [sph(0.012, 8, 6), M(0, y, TZ * torsoR(y) + 0.012, 1, 1, 0.6), 0x2a2420]),
      ]),
      merge([
        [new THREE.TorusGeometry(0.115, 0.05, 8, 16, Math.PI * 1.25), M(0, 0.5, -0.02, 1, 1, 0.75, Math.PI / 2, 0, Math.PI * 0.875)],
        [frontPatch(() => 0.115, 0.03, 0.17, 0.012, 6, 3), I4],
        [new THREE.CapsuleGeometry(0.006, 0.09, 2, 5), M(-0.035, 0.42, TZ * torsoR(0.42) + 0.006, 1, 1, 1, -0.3)], [new THREE.CapsuleGeometry(0.006, 0.09, 2, 5), M(0.035, 0.42, TZ * torsoR(0.42) + 0.006, 1, 1, 1, -0.3)],
      ]),
      merge([band(0.08, 0.012), band(0.19, 0.012), band(0.3, 0.012)]),
      merge([
        [frontPatch((y) => 0.014 + Math.max(0, y - 0.02) * 0.19, -0.08, 0.5, 0.007, 4, 8), I4],
      ]),
    ],
    /* the apron: a bib on its neck strap, a skirt to the thighs, a pocket */
    apron: merge([
      [frontPatch(() => 0.115, 0.1, 0.41, 0.014, 6, 5), I4], [frontPatch(() => 0.2, -0.2, 0.11, 0.016, 8, 4), I4],
      [frontPatch(() => 0.075, -0.1, 0.01, 0.024, 4, 2), I4],
      [new THREE.CapsuleGeometry(0.009, 0.14, 2, 5), M(-0.085, 0.455, TZ * torsoR(0.455) + 0.004, 1, 1, 1, -0.55, 0, -0.35)], [new THREE.CapsuleGeometry(0.009, 0.14, 2, 5), M(0.085, 0.455, TZ * torsoR(0.455) + 0.004, 1, 1, 1, -0.55, 0, 0.35)],
      band(0.1, 0.014, 1.4),
    ]),
  };

  /* HAIR. Each style is a cap that follows the skull, tipped back so the hairline is high in front and low behind,
     with chunky tufts for the fringe and the shape. `null` is a shaved head. */
  const shell = (s, f, tilt) => { const g = new THREE.SphereGeometry(R0 * s, 28, 12, 0, TAU, 0, Math.PI * f); g.rotateX(tilt); return [headWarp(g, R0 * s), M(0, HY, 0)]; };
  const tuft = (ax, ay, out, sx, sy, sz, rz = 0) => [sph(1, 10, 8), MH(ax, ay, out, sx, sy, sz, rz)];
  const blob = (x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => [sph(1, 12, 10), M(x, HY + y, z, sx, sy, sz, rx, ry, rz)];
  const fringe = (lean) => [-0.62, -0.22, 0.2, 0.6].map((ax, i) => tuft(ax + lean * 0.1, 0.5 - Math.abs(ax) * 0.12, 0.012, 0.085, 0.052, 0.045, lean * (0.35 + i * 0.05)));
  const HAIR = [
    /* 0 short, a textured crop */ merge([shell(1.06, 0.52, -0.5), ...fringe(1)]),
    /* 1 long, past the shoulders */ merge([shell(1.06, 0.58, -0.44), blob(0, -0.17, -0.13, 0.255, 0.27, 0.13), blob(-0.238, -0.11, 0.05, 0.06, 0.18, 0.075), blob(0.238, -0.11, 0.05, 0.06, 0.18, 0.075),
      tuft(-0.36, 0.5, 0.012, 0.13, 0.055, 0.05, 0.5), tuft(0.36, 0.5, 0.012, 0.13, 0.055, 0.05, -0.5)]),
    /* 2 a bun */ merge([shell(1.045, 0.52, -0.5), blob(0, 0.31, -0.07, 0.105, 0.1, 0.105), [new THREE.TorusGeometry(0.06, 0.018, 6, 12), M(0, HY + 0.24, -0.06, 1, 1, 1, Math.PI / 2 - 0.2)], tuft(-0.3, 0.5, 0.01, 0.12, 0.05, 0.045, 0.45), tuft(0.34, 0.5, 0.01, 0.1, 0.05, 0.045, -0.4)]),
    /* 3 a cap, brim forward */ merge([shell(1.09, 0.5, -0.24), blob(0, 0.095, 0.3, 0.185, 0.016, 0.15, 0.14), blob(0, 0.3, 0, 0.026, 0.016, 0.026)]),
    /* 4 buzzed, close to the head */ merge([shell(1.02, 0.5, -0.5)]),
    /* 5 curly: a cloud of curls */ merge([shell(1.03, 0.5, -0.5),
      ...Array.from({ length: 9 }, (_, i) => { const ax = (i - 4) / 4 * 2.9; return tuft(ax, 0.58 - Math.abs(ax) * 0.12, 0.03, 0.092, 0.092, 0.08); }),
      ...Array.from({ length: 7 }, (_, i) => tuft(i / 7 * TAU + 0.3, 1.02, 0.03, 0.098, 0.09, 0.08)), tuft(0, 1.5, 0.03, 0.1, 0.1, 0.08),
      ...Array.from({ length: 5 }, (_, i) => tuft(Math.PI + (i - 2) * 0.5, 0.25, 0.03, 0.09, 0.09, 0.075))]),
    /* 6 a quiff, swept up */ merge([shell(1.04, 0.52, -0.5), blob(0.01, 0.225, 0.13, 0.17, 0.1, 0.12, -0.55)]),
    /* 7 a bob with a fringe */ merge([shell(1.07, 0.5, -0.46), blob(-0.252, -0.075, -0.02, 0.07, 0.165, 0.15), blob(0.252, -0.075, -0.02, 0.07, 0.165, 0.15), blob(0, -0.085, -0.185, 0.24, 0.175, 0.1),
      tuft(-0.3, 0.46, 0.014, 0.1, 0.06, 0.045, 0.1), tuft(0, 0.47, 0.014, 0.1, 0.06, 0.045), tuft(0.3, 0.46, 0.014, 0.1, 0.06, 0.045, -0.1)]),
    /* 8 a ponytail */ merge([shell(1.045, 0.52, -0.5), [taper(0.075, 0.03, 0.3), M(0, HY + 0.13, -0.27, 1, 1, 0.8, -0.55)], blob(0, 0.14, -0.25, 0.05, 0.04, 0.05), tuft(-0.25, 0.5, 0.012, 0.15, 0.055, 0.05, 0.4), tuft(0.4, 0.48, 0.01, 0.08, 0.05, 0.045, -0.5)]),
    /* 9 a side part with a swoop */ merge([shell(1.05, 0.52, -0.5), tuft(-0.2, 0.52, 0.03, 0.2, 0.075, 0.07, 0.42), tuft(0.62, 0.42, 0.008, 0.06, 0.07, 0.04, -0.3)]),
    /* 10 an afro */ merge([blob(0, 0.12, -0.09, 0.335, 0.32, 0.325), shell(1.03, 0.5, -0.5)]),
    /* 11 a beanie with a turn-up and a bobble */ merge([shell(1.1, 0.55, -0.32), [new THREE.TorusGeometry(R0 * 1.08, 0.035, 8, 24), M(0, HY + 0.035, -0.012, 1, 1.04, 1.5, Math.PI / 2 - 0.32)], blob(0, 0.335, -0.02, 0.06, 0.06, 0.06)]),
    /* 12 shaved */ null,
  ];
  const HATS = new Set([3, 11]), SOFT = new Set([1, 2, 7, 8]);   // a hat takes the outfit's colour over a buzz cut; these styles go without a beard

  /* ---------------------------------------------------------------- the instanced parts */
  /* A RIM OF LIGHT: every surface glows a little in its own colour where it turns away from the eye, the soft edge a
     rendered character has. Free on a phone: one more term in the shader. */
  const rimmed = (m, k = 0.55) => {
    m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0), 3.0) * ' + k.toFixed(2) + ';'); };
    m.customProgramCacheKey = () => 'rim' + k; return m;
  };
  const mat = (o) => rimmed(new THREE.MeshStandardMaterial({ roughness: 0.55, ...o }));   // a soft satin finish under the studio light: a rendered toy
  const inked = () => new THREE.MeshStandardMaterial({ roughness: 0.35, vertexColors: true });
  const part = (geo, m, n, shadow = true) => { const x = new THREE.InstancedMesh(geo, m, n); x.castShadow = shadow; x.count = 0; x.frustumCulled = false; scene.add(x); return x; };
  const P = {
    torso: part(G.torso, mat({ roughness: 0.85, side: THREE.DoubleSide }), MAXF), pelvis: part(G.pelvis, mat({ roughness: 0.85 }), MAXF),
    head: part(G.head, mat({ roughness: 0.5 }), MAXF),
    eyeWhite: part(G.eyeWhite, new THREE.MeshStandardMaterial({ color: 0xfbf7f0, roughness: 0.3, emissive: 0xfbf7f0, emissiveIntensity: 0.45 }), MAXF * 2, false),
    eye: part(G.eye, new THREE.MeshStandardMaterial({ roughness: 0.2, vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0.04 }), MAXF * 2, false),
    shine: part(G.shine, new THREE.MeshBasicMaterial({ color: 0xffffff }), MAXF * 2, false),
    brow: part(G.brow, mat({ roughness: 0.9 }), MAXF * 2, false),
    cheeks: part(G.cheeks, new THREE.MeshStandardMaterial({ color: 0xf0806e, roughness: 0.7, transparent: true, opacity: 0.5, depthWrite: false }), MAXF, false),
    beard: part(G.beard, mat({ roughness: 0.95 }), MAXF, false), stache: part(G.stache, mat({ roughness: 0.95 }), MAXF, false),
    glasses: part(G.glasses, new THREE.MeshStandardMaterial({ color: 0x1c1a1e, roughness: 0.3, metalness: 0.4 }), MAXF, false),
    upperArm: part(G.upperArm, mat({ roughness: 0.85 }), MAXF * 2), foreArm: part(G.foreArm, mat({ roughness: 0.75 }), MAXF * 2), hand: part(G.hand, mat({ roughness: 0.55 }), MAXF * 2),
    thigh: part(G.thigh, mat({ roughness: 0.85 }), MAXF * 2), shin: part(G.shin, mat({ roughness: 0.85 }), MAXF * 2), shoe: part(G.shoe, mat({ roughness: 0.5 }), MAXF * 2),
    sole: part(G.sole, mat({ color: 0xefe9df, roughness: 0.6 }), MAXF * 2),
    apron: part(G.apron, mat({ roughness: 0.9, side: THREE.DoubleSide }), 12),
  };
  const mouthParts = G.mouths.map(g => part(g, inked(), MAXF, false));
  const outfitParts = G.outfits.map((g, i) => part(g, i === 1 ? rimmed(new THREE.MeshStandardMaterial({ roughness: 0.85, vertexColors: true, side: THREE.DoubleSide })) : mat({ roughness: 0.85, side: THREE.DoubleSide }), MAXF, false));
  const hairParts = HAIR.map(g => g && part(g, mat({ roughness: 0.9 }), MAXF));
  /* the bubbles that pop over a drunk head */
  const bubbles = part(sph(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0.8, depthWrite: false }), MAXF * 4, false);
  const bubN = new THREE.Object3D();
  const counts = new Map(); [...Object.values(P), ...mouthParts, ...outfitParts, ...hairParts, bubbles].forEach(m => m && counts.set(m, 0));
  const col = new THREE.Color();
  function emit(mesh, node, hex) {
    const i = counts.get(mesh); if (i >= mesh.instanceMatrix.count) return;
    mesh.setMatrixAt(i, node.matrixWorld); if (hex != null) mesh.setColorAt(i, col.setHex(hex));
    counts.set(mesh, i + 1);
  }
  /* a colour, darker or lighter */
  const shade = (hex, k) => { const r = Math.min(255, ((hex >> 16) & 255) * k) | 0, g = Math.min(255, ((hex >> 8) & 255) * k) | 0, b = Math.min(255, (hex & 255) * k) | 0; return (r << 16) | (g << 8) | b; };
  const lum = (hex) => (((hex >> 16) & 255) * 0.3 + ((hex >> 8) & 255) * 0.59 + (hex & 255) * 0.11) / 255;
  const FLUSH = new THREE.Color(0xe2553f);
  const EYES = [0x5a3a22, 0x3d6fb0, 0x4f8a4a, 0x8a6a3a, 0x2b1d14, 0x6a7a8a, 0x5a3a22, 0x2b1d14];
  const PATTERN = { plain: 0, collar: 1, check: 1, stripes: 3 };

  /* ---------------------------------------------------------------- the skeleton, reused for everyone */
  const O = () => new THREE.Object3D();
  const root = O(), hips = O(), pelvisN = O(), spine = O(), chest = O(), neck = O(), head = O();
  const side = (s) => ({ sh: O(), up: O(), el: O(), fore: O(), hand: O(), hip: O(), thigh: O(), knee: O(), shin: O(), ankle: O(), shoe: O(), s });
  const L = side(-1), Rt = side(1);
  root.add(hips); hips.add(pelvisN, spine); spine.add(chest); chest.add(neck); neck.add(head);
  /* the face's own joints: an eye and a brow each side, and the mouth */
  const eyeL = O(), eyeR = O(), browL = O(), browR = O(), mouthN = O();
  head.add(eyeL, eyeR, browL, browR, mouthN);
  const EYE_AX = 0.36, EYE_AY = -0.1, BROW_AY = 0.16;
  seat(eyeL, -EYE_AX, EYE_AY, 0.004); seat(eyeR, EYE_AX, EYE_AY, 0.004); seat(mouthN, 0, -0.45, 0.006);
  const onHeadBrow = [onHead(-EYE_AX, BROW_AY, 0.008), onHead(EYE_AX, BROW_AY, 0.008)];
  for (const S of [L, Rt]) {
    chest.add(S.sh); S.sh.add(S.up); S.up.add(S.el); S.el.add(S.fore); S.fore.add(S.hand);
    hips.add(S.hip); S.hip.add(S.thigh); S.thigh.add(S.knee); S.knee.add(S.shin); S.shin.add(S.ankle); S.ankle.add(S.shoe);
  }
  const HIP_Y = 0.64, THIGH = 0.26, SHIN = 0.25, UPPER = 0.2, FORE = 0.17;
  spine.position.y = 0.04; neck.position.y = 0.5;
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
    const hairStyle = opts.hair != null ? opts.hair : bit(21, HAIR.length);
    const shirt = opts.shirt != null ? opts.shirt : pick(C.shirts, 0), pants = opts.pants != null ? opts.pants : pick(C.pants, 3);
    const skin = opts.skin != null ? opts.skin : pick(C.skin, 6), hairC = opts.hairColor != null ? opts.hairColor : pick(C.hair, 9);
    const shoes = pick(C.shoes || [0x1a1a1a, 0x3a2a1c, 0xe8e4dc, 0x5a1a1a, 0xc23b3b, 0x2f5fa8], 25), shortSleeves = opts.sleeves != null ? !opts.sleeves : bit(27, 3) === 0;
    const bald = opts.bald || hairStyle === 12, hat = HATS.has(hairStyle);
    const outfit = opts.pattern != null ? (PATTERN[opts.pattern] || 0) : bit(5, 5);
    const whiskers = opts.face != null ? opts.face : SOFT.has(hairStyle) ? 'clean' : ['beard', 'stache', 'clean', 'clean', 'clean', 'beard', 'clean'][bit(15, 7)];
    const specs = opts.glasses != null ? opts.glasses : bit(11, 6) === 0;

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
    /* DRUNK, and it shows (the owner, 2026-12-04: "I also want the characters to get visibly drunk"). Warm and funny:
       they lean and loll, hiccup, go red in the face, and bubbles pop over their head. `drunk` is 0 to 1. */
    const drunk = Math.max(0, Math.min(1, opts.drunk || 0));
    let hic = 0;
    if (drunk >= 0.4) {
      const c = (t * (0.32 + drunk * 0.22) + (look % 53) / 53) % 1;
      if (c < 0.07) hic = Math.sin(c / 0.07 * Math.PI);
      hips.position.y += hic * 0.035; chest.scale.y += hic * 0.06; neck.rotation.x -= hic * 0.22;
      spine.rotation.x += Math.sin(t * 0.8 + look) * 0.1 * drunk;
      for (const S of [L, Rt]) S.sh.rotation.z += S.s * 0.1 * drunk;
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
    /* THE FACE: a blink now and then, and a look for what they are doing */
    const bt = (t * 0.27 + (look % 89) / 89) % 1;
    let open = bt < 0.03 ? 0.08 : 1, mouth = 0, lift = 0, tiltB = 0.1, gape = 1;
    if (mode === 'cheer') { open = 0.14; mouth = 1; lift = 0.014; }
    else if (mode === 'head-down') { open = 0.08; mouth = 3; tiltB = -0.05; }
    else if (opts.wave) { mouth = 1; lift = 0.012; }
    else if (opts.talk) { mouth = 2; gape = 0.55 + Math.abs(Math.sin(t * 7)) * 0.9; }
    else if (sipping) { mouth = 2; gape = 0.7; }
    let openL = 0;
    if (drunk > 0.15 && mode !== 'head-down') {
      open = Math.min(open, 1 - drunk * 0.55); openL = drunk > 0.7 ? 0.5 : 0;   // heavy lids, and one eye lower than the other
      mouth = hic > 0.3 ? 2 : drunk >= 0.45 ? 1 : mouth; tiltB = 0.1 + Math.sin(t * 1.3 + look) * 0.2 * drunk;
      head.rotation.z += Math.sin(t * 1.1 + look) * 0.22 * drunk;
    }
    eyeL.scale.set(1, open * (1 - openL), 1); eyeR.scale.set(1, open, 1); mouthN.scale.set(0.78, 0.78 * gape, 1);
    const by = (open < 0.3 ? -0.012 : 0) + lift;
    browL.position.copy(onHeadBrow[0]); browL.position.y += by; browR.position.copy(onHeadBrow[1]); browR.position.y += by;
    browL.rotation.set(-BROW_AY, -EYE_AX, tiltB, 'YXZ'); browR.rotation.set(-BROW_AY, EYE_AX, -tiltB, 'YXZ');
    root.updateMatrixWorld(true);

    /* DRAW: every part into its instanced mesh */
    emit(P.pelvis, pelvisN, pants); emit(P.torso, chest, shirt);
    const light = lum(shirt) > 0.62;
    emit(outfitParts[outfit], chest, outfit === 0 ? shade(shirt, light ? 0.82 : 1.25) : outfit === 1 ? shade(shirt, light ? 0.9 : 1.22) : outfit === 2 ? shade(shirt, 0.84) : outfit === 3 ? (light ? shade(shirt, 0.55) : 0xf2ede2) : (bit(7, 2) ? 0xf2ede2 : 0x2a2a30));
    if (opts.pattern === 'check') emit(outfitParts[3], chest, shade(shirt, 0.6));
    /* a face that goes red with the drink, and bubbles over the head */
    const face = drunk > 0.15 ? col.setHex(skin).lerp(FLUSH, drunk * 0.42).getHex() : skin;
    emit(P.head, head, face); emit(P.cheeks, head); if (drunk >= 0.45) emit(P.cheeks, head);
    if (drunk >= 0.45) {
      head.getWorldPosition(headW);
      const n = drunk >= 0.8 ? 4 : 2, top = headW.y + (HY + R0) * root.scale.y * (opts.size || 1);
      for (let i = 0; i < n; i++) {
        const c = (t * 0.45 + i / n + (look % 31) / 31) % 1, a = c * 5 + i * 2.1 + look;
        bubN.position.set(headW.x + Math.sin(a) * 0.14, top + 0.05 + c * 0.55, headW.z + Math.cos(a) * 0.14);
        bubN.scale.setScalar((0.5 + (i % 2) * 0.35) * Math.sin(Math.min(1, c * 4) * Math.PI / 2) * (c > 0.85 ? (1 - c) / 0.15 : 1));
        bubN.updateMatrixWorld(true); emit(bubbles, bubN);
      }
    }
    const iris = EYES[bit(19, EYES.length)];
    for (const e of [eyeL, eyeR]) { emit(P.eyeWhite, e); emit(P.eye, e, iris); emit(P.shine, e); }
    emit(P.brow, browL, shade(hairC, 0.85)); emit(P.brow, browR, shade(hairC, 0.85));
    emit(mouthParts[mouth], mouthN);
    if (whiskers === 'beard') emit(P.beard, head, hairC); else if (whiskers === 'stache') emit(P.stache, head, hairC);
    if (specs) emit(P.glasses, head);
    if (hat) { emit(hairParts[hairStyle], head, opts.capColor != null ? opts.capColor : hairStyle === 3 ? shirt : shade(pants, 1.5)); if (!opts.bald) emit(hairParts[4], head, hairC); }
    else if (!bald) emit(hairParts[hairStyle], head, hairC);
    if (opts.apron) emit(P.apron, chest, typeof opts.apronColor === 'string' ? parseInt(opts.apronColor.slice(1), 16) : opts.apronColor != null ? opts.apronColor : 0x1b1b1b);
    for (const S of [L, Rt]) {
      emit(P.upperArm, S.up, shirt); emit(P.foreArm, S.el, shortSleeves ? skin : shirt); emit(P.hand, S.hand, skin);
      emit(P.thigh, S.thigh, pants); emit(P.shin, S.knee, pants); emit(P.shoe, S.ankle, shoes); emit(P.sole, S.ankle);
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
