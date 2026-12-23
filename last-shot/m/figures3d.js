/* THE 3D PLAYERS, for the shot cam (shotcam3d.js). First built 2026-11-22
 * as capsules on hinges; rebuilt 2026-12-10 (the owner: "still a very retro
 * look"): real proportions, two joint arms and legs, a tapered jersey with
 * its number and side piping, shorts that move with the thighs, sneakers
 * that stay flat on the floor, hair that differs man to man.
 *
 * There is still no rigged basketball model, so every figure is built in
 * code. Each rigid piece (a thigh with its shorts leg, a shin with its sock,
 * a forearm with its hand, the head with its hair) is ONE mesh: its parts
 * are merged once with their colours on the vertices, and every figure
 * shares one material. A figure is 15 draw calls. Home is navy with gold,
 * away is red (court2d.js HOME and AWAY, the board's own colours).
 *
 * THIS IS THE ONE MODULE A REAL MODEL REPLACES. The rest of the shot cam
 * only calls figureKit(THREE).build(team, number, i) for a figure (a Group
 * placed at the feet, facing +Z) and kit.pose(fig, p) once a frame with
 * what the sim says he is doing. A rigged GLB swaps in here: build() clones
 * the skinned mesh and its number decal, pose() drives its bones (or blends
 * its clips) from the same p. Nothing outside this file knows about limbs.
 *
 * pose(fig, p), p:
 *   code    the sim's pose code for him this frame (sim.js POSE):
 *             offense 0 stand, 1 run, 2 dribble on the move, 3 dribble
 *             standing, 4 shooting, 5 screen set, 6 hands up for the pass,
 *             7 pass thrown, 8 holding the ball
 *             defense 0 stance, 1 slide, 2 run, 3 stuck on a screen, 4 contest
 *   def     true for the defense
 *   gait    0 to 100, where he is in his stride (the sim's own, frame.g)
 *   speed   feet a second over the floor (the scene reads it off the frames),
 *           so a man who has stopped stands instead of freezing mid stride
 *   jump    the shooter only: seconds into his shot, the ball leaving at RELEASE
 *   finish  the shooter only: true at the rim (a layup: one hand, a knee up)
 *   close   a contesting defender: 0 to 1 into his close-out
 *   reach   how high his hand gets, 0 to 1 (1 on the shooter, 0 a long way off)
 *   cheer   1 on a made winner for the home side (arms up, bouncing), -1 for
 *           the side that lost it (hands to heads, heads down), 0 otherwise
 *   t       wall seconds, for the idle sway (never a position: those are the sim's)
 *   dt      wall seconds since his last pose: limbs ease to the new pose
 *           (0 or snap: they jump, as on a cut)
 *   i       which player, so the sway is not in step
 *
 * Nothing here moves a player across the floor. Where each one stands and
 * faces is the sim's frame; this only bends the limbs. The hips ride at the
 * height that keeps the lower foot on the floor, so no stance floats. */

/* THE SHOT, in seconds from leaving the floor: the gather (knees bend, the
   ball to the chest, then up past the face) runs before 0, the rise to the
   release at RELEASE, the follow through held in the air, the landing at
   AIR, and the knees taking it. The shot cam opens LEAD before the release
   (shotcam.js), so it shows all of it. */
export const GATHER = 0.3, RELEASE = 0.16, AIR = 0.56, JUMP_FT = 1.25;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

/* How high off the floor he is, and how far into the motion, at s seconds. */
export function jumper(s) {
  if (s < 0) { const u = clamp(1 + s / GATHER, 0, 1); return { lift: 0, dip: Math.sin(u * Math.PI / 2), arms: 'gather', u }; }
  if (s < AIR) { const u = s / AIR; return { lift: 4 * JUMP_FT * u * (1 - u), dip: 0, arms: s < RELEASE ? 'rise' : 'follow', u: s < RELEASE ? s / RELEASE : (s - RELEASE) / (AIR - RELEASE) }; }
  const l = s - AIR;
  return { lift: 0, dip: l < 0.32 ? Math.sin(clamp(l / 0.32, 0, 1) * Math.PI) * 0.6 : 0, arms: l < 0.7 ? 'follow' : 'down', u: clamp((l - 0.7) / 0.5, 0, 1) };
}

export const HOME = { jersey: '#1f4e79', dark: '#163a5c', trim: '#ffd23f', num: '#ffffff', edge: '#ffd23f', shoe: '#f4f4f1', sole: '#ffd23f', sock: '#f4f4f1' };
export const AWAY = { jersey: '#d9473a', dark: '#a8342a', trim: '#f4efe4', num: '#f4efe4', edge: '#7a1d16', shoe: '#24262b', sole: '#f4efe4', sock: '#24262b' };
const SKIN = ['#8d5a3b', '#c58c62', '#5a3825', '#e0b18c', '#6e4630'];
const HAIR = ['#1a1310', '#2a1a10', '#0e0c0b', '#4a3020', '#15110f'];
/* Away numbers, so their five read as a team, not as blanks. */
export const AWAY_NUMBERS = [11, 23, 4, 32, 50];

/* The body, in feet. Standing he is about 6 ft 4. */
const THIGH = 1.6, SHIN = 1.55, ANKLE = 0.22, HIP_X = 0.34;
const SHOULDER_X = 0.8, SHOULDER_Y = 1.8, UPPER = 1.1, FORE = 1.0, HEAD_Y = 2.5;
export const PARTS = 15;   // meshes a figure (the check counts the scene's draw calls against it)

/* The joints of a pose, as one flat list, so a pose can ease into the next. */
const J = { lift: 0, lean: 1, twist: 2, head: 3, rs: 4, ra: 5, rt: 6, re: 7, ls: 8, la: 9, lt: 10, le: 11, rh: 12, rb: 13, rk: 14, lh: 15, lb: 16, lk: 17, roll: 18, N: 19 };

export function figureKit(THREE) {
  const body = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 });
  const C = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
  const at = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0) => new THREE.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, 0, 0)), S.set(sx, sy, sz));
  /* the primitives every piece is cut from (thrown away once the pieces are merged) */
  const prim = {
    ball: new THREE.SphereGeometry(1, 12, 8),
    head: new THREE.SphereGeometry(1, 16, 12),
    cap: new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, 1.35),
    tube: new THREE.CylinderGeometry(1, 1, 1, 12),
    taper: new THREE.CylinderGeometry(0.94, 1, 1, 12),
    box: new THREE.BoxGeometry(1, 1, 1),
    torso: new THREE.LatheGeometry([[0.5, 0], [0.535, 0.25], [0.5, 0.62], [0.585, 1.1], [0.665, 1.5], [0.66, 1.72], [0.46, 1.9], [0.2, 1.97], [0, 1.98]].map(q => new THREE.Vector2(q[0], q[1])), 16),
    pelvis: new THREE.LatheGeometry([[0, -0.5], [0.42, -0.5], [0.6, -0.3], [0.585, 0], [0.52, 0.3], [0, 0.3]].map(q => new THREE.Vector2(q[0], q[1])), 14)
  };
  const made = [];
  /* Merge pieces into one geometry, each with its colour on its vertices.
     list: [primitive, colour, matrix] */
  function merge(list) {
    const gs = list.map(([g, col, m]) => { const q = g.index ? g.toNonIndexed() : g.clone(); if (m) q.applyMatrix4(m); return [q, col]; });
    const n = gs.reduce((s, q) => s + q[0].attributes.position.count, 0);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
    let o = 0;
    for (const [q, c] of gs) {
      pos.set(q.attributes.position.array, o * 3); nor.set(q.attributes.normal.array, o * 3);
      C.set(c);
      for (let k = 0; k < q.attributes.position.count; k++) { col[(o + k) * 3] = C.r; col[(o + k) * 3 + 1] = C.g; col[(o + k) * 3 + 2] = C.b; }
      o += q.attributes.position.count; q.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    made.push(out);
    return out;
  }
  /* a limb hanging len under its joint, round at both ends, as thick down
     its length as shape says: [how far down 0 to 1, radius] */
  function limb(len, shape) {
    const a = shape[0][1], b = shape[shape.length - 1][1];
    const pts = [[0, -len - b * 0.7], [b * 0.72, -len - b * 0.42], ...shape.slice().reverse().map(q => [q[1], -len * q[0]]), [a * 0.72, a * 0.5], [0, a * 0.72]];
    const g = new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[0], q[1])), 10);
    made.push(g);
    return g;
  }

  const cache = new Map();
  const once = (key, make) => { let v = cache.get(key); if (!v) cache.set(key, (v = make())); return v; };
  const mats = new Map();
  function numberMat(n, T) {
    const key = T.jersey + n;
    let m = mats.get(key);
    if (m) return m;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    g.font = '900 92px Outfit, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 10; g.lineJoin = 'round'; g.strokeStyle = T.edge; g.strokeText(String(n), 64, 70);
    g.fillStyle = T.num; g.fillText(String(n), 64, 70);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    m = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
    mats.set(key, m);
    return m;
  }
  const numGeo = new THREE.PlaneGeometry(0.86, 0.86);

  /* The pieces of one team and one skin (five skins, two teams). */
  function pieces(T, tk, si, hi) {
    const skin = SKIN[si], hair = HAIR[hi % HAIR.length];
    const team = once('team' + tk, () => ({
      torso: merge([[prim.torso, T.jersey, at(0, 0, 0, 1, 1, 0.64)],
        [prim.box, T.trim, at(-0.5, 0.85, 0, 0.09, 1.25, 0.3)], [prim.box, T.trim, at(0.5, 0.85, 0, 0.09, 1.25, 0.3)],
        [prim.tube, T.trim, at(0, 0.06, 0, 0.52, 0.12, 0.34)]]),
      pelvis: merge([[prim.pelvis, T.jersey, at(0, 0, 0, 1, 1, 0.7)]]),
      foot: merge([[prim.ball, T.shoe, at(0, -0.03, 0.1, 0.2, 0.2, 0.34)], [prim.ball, T.shoe, at(0, -0.07, 0.42, 0.19, 0.13, 0.3)], [prim.box, T.sole, at(0, -0.17, 0.2, 0.4, 0.1, 1.02)], [prim.box, T.trim, at(0, 0.0, 0.3, 0.26, 0.1, 0.3)]])
    }));
    const mine = once('skin' + tk + si, () => ({
      thigh: merge([[limb(THIGH, [[0, 0.28], [0.5, 0.255], [1, 0.19]]), skin], [prim.taper, T.jersey, at(0, -0.5, 0, 0.37, 1.04, 0.36)], [prim.tube, T.trim, at(0, -1.01, 0, 0.378, 0.1, 0.368)]]),
      shin: merge([[limb(SHIN, [[0, 0.19], [0.28, 0.215], [0.7, 0.15], [1, 0.125]]), skin], [prim.tube, T.sock, at(0, -SHIN + 0.24, 0, 0.15, 0.5, 0.15)]]),
      upper: merge([[prim.ball, skin, at(0, 0.02, 0, 0.24, 0.23, 0.24)], [limb(UPPER, [[0, 0.2], [0.45, 0.185], [1, 0.14]]), skin]]),
      fore: merge([[limb(FORE, [[0, 0.145], [0.3, 0.152], [1, 0.1]]), skin], [prim.ball, skin, at(0, -FORE - 0.13, 0.02, 0.075, 0.2, 0.13)]]),
      foreBand: merge([[limb(FORE, [[0, 0.145], [0.3, 0.152], [1, 0.1]]), skin], [prim.ball, skin, at(0, -FORE - 0.13, 0.02, 0.075, 0.2, 0.13)], [prim.tube, T.trim, at(0, -FORE + 0.12, 0, 0.12, 0.22, 0.12)]])
    }));
    const head = once('head' + tk + si + 'h' + hi, () => {
      const list = [[prim.head, skin, at(0, 0, 0, 0.37, 0.43, 0.4)], [prim.tube, skin, at(0, -0.48, -0.02, 0.17, 0.4, 0.17)],
        [prim.ball, skin, at(-0.37, -0.02, 0, 0.06, 0.1, 0.08)], [prim.ball, skin, at(0.37, -0.02, 0, 0.06, 0.1, 0.08)]];
      const style = hi % 5;
      if (style === 0) list.push([prim.cap, hair, at(0, 0.03, -0.02, 0.385, 0.44, 0.415)]);
      else if (style === 1) list.push([prim.cap, hair, at(0, 0.03, -0.02, 0.385, 0.44, 0.415)], [prim.tube, hair, at(0, 0.36, -0.02, 0.33, 0.22, 0.36)]);
      else if (style === 2) list.push([prim.tube, T.trim, at(0, 0.16, 0, 0.375, 0.1, 0.405)]);
      else if (style === 3) list.push([prim.cap, hair, at(0, 0.03, -0.02, 0.385, 0.44, 0.415)], [prim.tube, T.trim, at(0, 0.14, 0, 0.39, 0.1, 0.42)]);
      else list.push([prim.head, hair, at(0, 0.2, -0.06, 0.47, 0.4, 0.46)]);
      return merge(list);
    });
    return Object.assign({ head }, team, mine);
  }

  /* One figure. team: 'home' or 'away'. Feet at the origin, facing +Z. */
  function build(team, n, i) {
    const T = team === 'home' ? HOME : AWAY, G = pieces(T, team, i % SKIN.length, (i * 3 + (team === 'home' ? 0 : 2)) % 5);
    const mesh = (g, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, body); m.position.set(x, y, z); parent.add(m); return m; };
    const joint = (parent, x, y, z = 0) => { const p = new THREE.Group(); p.position.set(x, y, z); parent.add(p); return p; };
    const fig = new THREE.Group();
    const hips = joint(fig, 0, THIGH + SHIN + ANKLE);
    mesh(G.pelvis, hips);
    const chest = joint(hips, 0, 0.12);
    mesh(G.torso, chest);
    const head = joint(chest, 0, HEAD_Y); mesh(G.head, head);
    const nm = numberMat(n, T);
    // the number lies on the chest and the back, tipped to the jersey's taper
    for (const z of [0.41, -0.41]) { const p = new THREE.Mesh(numGeo, nm); p.position.set(0, 1.1, z); if (z < 0) p.rotation.set(-0.11, Math.PI, 0); else p.rotation.x = 0.11; chest.add(p); }
    const legs = [-1, 1].map(sx => {
      const hip = joint(hips, sx * HIP_X, 0); mesh(G.thigh, hip);
      const knee = joint(hip, 0, -THIGH); mesh(G.shin, knee);
      const foot = joint(knee, 0, -SHIN); mesh(G.foot, foot);
      return { hip, knee, foot, sx };
    });
    const arms = [-1, 1].map(sx => {
      const sh = joint(chest, sx * SHOULDER_X, SHOULDER_Y); mesh(G.upper, sh);
      const el = joint(sh, 0, -UPPER); mesh((i + (sx > 0 ? 1 : 0)) % 3 === 0 ? G.foreBand : G.fore, el);
      return { sh, el, sx };
    });
    fig.userData = { hips, chest, head, legs, arms, team, cur: new Float32Array(J.N), tgt: new Float32Array(J.N), fresh: true, lift: 0, feet: [0, 0, 0, 0, 0, 0] };
    return fig;
  }

  /* ---------- the poses ---------- */
  const arm = (a, o, s, ab, tw, e) => { a[o] = s; a[o + 1] = ab; a[o + 2] = tw; a[o + 3] = e; };
  const leg = (a, o, h, ab, k) => { a[o] = h; a[o + 1] = ab; a[o + 2] = k; };
  /* the stride, at this much of a full run (0 to 1) */
  function stride(a, ph, amt, armsToo) {
    const s = Math.sin(ph), c = Math.cos(ph);
    leg(a, J.rh, -0.12 * amt - s * 0.8 * amt, 0.03, 0.2 * amt + Math.max(0, c) * 1.35 * amt);
    leg(a, J.lh, -0.12 * amt + s * 0.8 * amt, 0.03, 0.2 * amt + Math.max(0, -c) * 1.35 * amt);
    if (armsToo) { arm(a, J.rs, s * 0.75 * amt + 0.05, 0.14, 0, 0.35 + 1.1 * amt); arm(a, J.ls, -s * 0.75 * amt + 0.05, 0.14, 0, 0.35 + 1.1 * amt); }
    a[J.lean] = 0.16 * amt; a[J.twist] = s * 0.12 * amt;
  }

  /* The joints he wants this frame. */
  function target(a, p) {
    a.fill(0);
    const ph = (p.gait || 0) / 100 * Math.PI * 2, t = p.t || 0, i = p.i || 0, c = p.code | 0;
    const sway = Math.sin(t * 1.4 + i * 1.7), go = clamp((p.speed == null ? 14 : p.speed) / 13, 0, 1);
    // standing easy: a little bend, arms hanging
    leg(a, J.rh, -0.05, 0.05, 0.1); leg(a, J.lh, -0.05, 0.05, 0.1);
    arm(a, J.rs, 0.05, 0.13, 0, 0.3); arm(a, J.ls, 0.05, 0.13, 0, 0.3);
    if (p.jump != null) return shoot(a, p, ph, go);
    if (!p.def) {
      if (c === 1) stride(a, ph, Math.max(0.25, go), true);
      else if (c === 2) { stride(a, ph, Math.max(0.3, go) * 0.9, true); arm(a, J.rs, -0.55, 0.2, 0, 0.75 + Math.sin(ph * 2) * 0.35); a[J.lean] += 0.08; }
      else if (c === 3) {
        // the handler waiting: knees bent, the ball pounding, the off arm out
        leg(a, J.rh, -0.42, 0.16, 0.72); leg(a, J.lh, -0.3, 0.16, 0.6);
        arm(a, J.rs, -0.5, 0.22, 0, 0.85 + Math.sin(ph * 2) * 0.4); arm(a, J.ls, -0.7, 0.55, 0, 1.0); a[J.lean] = 0.24;
      }
      else if (c === 5) {
        // the screen: wide, low, arms folded in
        leg(a, J.rh, -0.3, 0.26, 0.52); leg(a, J.lh, -0.3, 0.26, 0.52);
        arm(a, J.rs, -0.5, -0.16, 0, 2.15); arm(a, J.ls, -0.62, -0.16, 0, 2.05); a[J.lean] = 0.1;
      }
      else if (c === 6) { if (go > 0.2) stride(a, ph, go, false); arm(a, J.rs, -1.5, 0.22, 0, 0.75); arm(a, J.ls, -1.5, 0.22, 0, 0.75); a[J.head] = -0.12; }
      else if (c === 7) { arm(a, J.rs, -1.5, 0.02, 0, 0.12); arm(a, J.ls, -1.5, 0.02, 0, 0.12); leg(a, J.rh, -0.5, 0.04, 0.45); leg(a, J.lh, 0.25, 0.04, 0.2); a[J.lean] = 0.22; }
      else if (c === 8) { if (go > 0.2) stride(a, ph, go, false); else { leg(a, J.rh, -0.32, 0.14, 0.58); leg(a, J.lh, -0.32, 0.14, 0.58); } arm(a, J.rs, -0.85, -0.05, 0, 1.75); arm(a, J.ls, -0.85, -0.05, 0, 1.75); a[J.lean] += 0.12; }
      else { arm(a, J.rs, 0.05 + sway * 0.04, 0.13, 0, 0.3); arm(a, J.ls, 0.05 - sway * 0.04, 0.13, 0, 0.3); a[J.twist] = sway * 0.05; leg(a, J.rh, -0.1 - Math.max(0, sway) * 0.03, 0.07, 0.2); leg(a, J.lh, -0.1, 0.07, 0.2); }
    } else {
      if (c === 4) {
        // the close out: chop the feet, then one hand goes up as the ball does
        // reach: how far up the hand gets (1 on the shooter, 0 a long way off him)
        const k = ease(p.close == null ? 1 : p.close), chop = Math.sin(ph * 2) * 0.12 * (1 - k), r = p.reach == null ? 1 : p.reach;
        leg(a, J.rh, lerp(-0.62, -0.1, k) + chop, lerp(0.26, 0.1, k), lerp(1.05, 0.2, k)); leg(a, J.lh, lerp(-0.62, -0.22, k) - chop, lerp(0.26, 0.1, k), lerp(1.05, 0.4, k));
        arm(a, J.rs, lerp(-0.5, lerp(-1.25, -2.9, r), k), lerp(0.8, lerp(0.45, 0.1, r), k), 0, lerp(0.7, lerp(0.5, 0.05, r), k)); arm(a, J.ls, lerp(-0.5, -0.5, k), lerp(0.8, 0.5, k), 0, 0.6);
        a[J.lean] = lerp(0.26, lerp(0.3, 0.1, r), k); a[J.lift] = Math.sin(clamp(k, 0, 1) * Math.PI) * 0.5 * r; a[J.head] = -0.2 * k;
      }
      else if (c === 2) stride(a, ph, Math.max(0.3, go), true);
      else if (c === 3) { leg(a, J.rh, -0.3, 0.1, 0.4); leg(a, J.lh, 0.1, 0.1, 0.25); arm(a, J.rs, -1.0, 0.1, 0, 1.15); arm(a, J.ls, -0.9, 0.2, 0, 1.2); a[J.lean] = -0.08; }
      else {
        // the stance, and the slide: low and wide, hands out
        const sl = c === 1 ? Math.sin(ph) * 0.1 : 0;
        leg(a, J.rh, -0.6, 0.27 + sl, 1.0); leg(a, J.lh, -0.6, 0.27 - sl, 1.0);
        arm(a, J.rs, -0.35, 0.95, 0, 0.55); arm(a, J.ls, -0.35, 0.95, 0, 0.55); a[J.lean] = 0.27 + sway * 0.015; a[J.twist] = sway * 0.03; a[J.head] = -0.2;
      }
    }
    if (p.cheer > 0) {
      // won it: arms up, bouncing (one fist for some, both for the rest)
      const b = Math.sin(t * 9 + i * 1.3);
      a[J.lift] = Math.abs(Math.sin(t * 6 + i)) * 0.7; a[J.lean] = -0.08; a[J.head] = -0.25; a[J.twist] = b * 0.1;
      arm(a, J.rs, -2.85 + b * 0.18, 0.28, 0, 0.25 + Math.max(0, b) * 0.5);
      if (i % 3 === 1) arm(a, J.ls, -0.4, 0.3, 0, 1.6); else arm(a, J.ls, -2.85 - b * 0.18, 0.28, 0, 0.25 + Math.max(0, -b) * 0.5);
      leg(a, J.rh, -0.2, 0.08, 0.35); leg(a, J.lh, -0.2, 0.08, 0.35);
    } else if (p.cheer < 0) {
      // lost it: hands to the head, or the head down and hands on the knees
      if (i % 2) { arm(a, J.rs, -2.2, 0.5, 0, 2.2); arm(a, J.ls, -2.2, 0.5, 0, 2.2); a[J.head] = -0.2; a[J.lean] = -0.05; }
      else { arm(a, J.rs, -0.75, 0.1, 0, 0.1); arm(a, J.ls, -0.75, 0.1, 0, 0.1); a[J.lean] = 0.62; a[J.head] = 0.45; leg(a, J.rh, -0.42, 0.14, 0.6); leg(a, J.lh, -0.42, 0.14, 0.6); }
      a[J.lift] = 0;
    }
  }

  /* The shot. The shooting hand is his right. */
  function shoot(a, p, ph, go) {
    const Jm = jumper(p.jump);
    if (p.finish) {
      /* at the rim: off the left foot, the right knee up, the ball laid up
         with the right hand, the left arm keeping his man off */
      if (Jm.arms === 'gather') {
        const u = ease(Jm.u);
        stride(a, ph, lerp(Math.max(0.5, go), 0, u), false);
        leg(a, J.lh, lerp(a[J.lh], -0.35, u), 0.04, lerp(a[J.lk], 0.7, u)); leg(a, J.rh, lerp(a[J.rh], -0.7, u), 0.04, lerp(a[J.rk], 1.3, u));
        arm(a, J.rs, lerp(-0.8, -1.25, u), 0.02, 0, lerp(1.7, 1.95, u)); arm(a, J.ls, lerp(-0.8, -1.1, u), 0.02, 0, 1.8); a[J.lean] = 0.14;
      } else {
        const up = Jm.arms === 'rise' ? ease(Jm.u) : 1, dn = Jm.arms === 'down' ? ease(Jm.u) : 0, late = Jm.arms === 'follow' ? Jm.u : Jm.arms === 'down' ? 1 : 0;
        leg(a, J.lh, lerp(-0.35, 0.16, up), 0.04, lerp(0.7, 0.14, up)); leg(a, J.rh, lerp(-0.7, -1.3, up) + late * 0.5 + dn * 0.7, 0.04, lerp(1.3, 1.6, up) - late * 0.6 - dn * 0.8);
        arm(a, J.rs, lerp(lerp(-1.25, -2.95, up), 0.05, dn), 0.1, 0, lerp(lerp(1.95, 0.06, up), 0.3, dn)); arm(a, J.ls, lerp(-1.0, 0.05, dn), 0.5, 0, lerp(1.25, 0.3, dn));
        a[J.lean] = -0.06; a[J.head] = -0.3 * (1 - dn);
        a[J.lift] = Jm.lift * 1.5;
        if (Jm.dip) { leg(a, J.lh, -0.3 * Jm.dip, 0.08, 0.6 * Jm.dip); leg(a, J.rh, -0.4 * Jm.dip, 0.08, 0.7 * Jm.dip); }
      }
      return;
    }
    a[J.lift] = Jm.lift;
    if (Jm.arms === 'gather') {
      // the knees load, the ball comes from the chest up past the face
      const u = Jm.dip;
      leg(a, J.rh, -0.5 * u, 0.09, 0.95 * u); leg(a, J.lh, -0.5 * u, 0.09, 0.95 * u);
      arm(a, J.rs, lerp(-0.85, -1.45, u), 0.04, 0, lerp(1.75, 2.2, u)); arm(a, J.ls, lerp(-0.85, -1.35, u), 0.0, 0, lerp(1.75, 2.1, u));
      a[J.lean] = 0.1 * u;
    } else if (Jm.arms === 'rise') {
      // up: the legs straighten, the ball to the set point, then the elbow fires
      const u = Jm.u, e = u < 0.55 ? lerp(2.2, 1.6, u / 0.55) : lerp(1.6, 0.12, ease((u - 0.55) / 0.45));
      leg(a, J.rh, lerp(-0.5, -0.04, ease(u)), 0.07, lerp(0.95, 0.12, ease(u))); leg(a, J.lh, lerp(-0.5, -0.04, ease(u)), 0.07, lerp(0.95, 0.12, ease(u)));
      arm(a, J.rs, lerp(-1.45, -2.5, ease(u)), 0.04, 0, e); arm(a, J.ls, lerp(-1.35, -2.2, ease(u)), 0.1, 0, lerp(2.1, 1.2, u));
      a[J.lean] = -0.04; a[J.head] = -0.12;
    } else if (Jm.arms === 'follow') {
      // held: the shooting arm up and through, the guide hand falling away
      leg(a, J.rh, -0.1 - Jm.dip * 0.4, 0.07, 0.25 + Jm.dip * 0.8); leg(a, J.lh, -0.02 - Jm.dip * 0.4, 0.07, 0.2 + Jm.dip * 0.8);
      arm(a, J.rs, -2.55, 0.04, 0, 0.05); arm(a, J.ls, lerp(-2.2, -1.5, ease(Jm.u)), lerp(0.1, 0.4, Jm.u), 0, lerp(1.2, 0.8, Jm.u));
      a[J.lean] = -0.05 + Jm.dip * 0.12; a[J.head] = -0.15;
    } else {
      const u = ease(Jm.u);
      arm(a, J.rs, lerp(-2.55, 0.05, u), 0.1, 0, lerp(0.05, 0.3, u)); arm(a, J.ls, lerp(-1.5, 0.05, u), lerp(0.4, 0.13, u), 0, lerp(0.8, 0.3, u));
    }
  }

  /* The limbs for this frame (see the header for p). Index 0 is his right side. */
  function pose(fig, p) {
    const U = fig.userData, cur = U.cur, tgt = U.tgt;
    target(tgt, p);
    const k = U.fresh || p.snap || !p.dt ? 1 : 1 - Math.exp(-Math.min(0.1, p.dt) * (p.jump != null ? 26 : 13));
    for (let n = 0; n < J.N; n++) cur[n] += (tgt[n] - cur[n]) * k;
    if (p.jump != null) cur[J.lift] = tgt[J.lift];   // the jump is the shot's own clock, never a lag behind it
    U.fresh = false;
    let low = 0;
    for (let s = 0; s < 2; s++) {
      const L = U.legs[s], o = s ? J.lh : J.rh, h = cur[o], ab = cur[o + 1], kn = cur[o + 2];
      L.hip.rotation.set(h, 0, L.sx * ab); L.knee.rotation.x = kn;
      const drop = (THIGH * Math.cos(h) + SHIN * Math.cos(h + kn)) * Math.cos(ab);
      U.feet[s * 3 + 2] = drop;
      U.feet[s * 3] = L.sx * (HIP_X + (THIGH + SHIN) * Math.sin(ab)); U.feet[s * 3 + 1] = -(THIGH * Math.sin(h) + SHIN * Math.sin(h + kn)) + 0.15;
      if (drop > low) low = drop;
    }
    const lift = cur[J.lift];
    for (let s = 0; s < 2; s++) {
      const L = U.legs[s], o = s ? J.lh : J.rh, up = low - U.feet[s * 3 + 2] + lift;
      // a foot on the floor lies flat; one in the air lets its toe drop
      L.foot.rotation.set(-(cur[o] + cur[o + 2]) + clamp(up * 0.9, 0, 0.55), 0, -L.sx * cur[o + 1]);
      U.feet[s * 3 + 2] = up;
    }
    U.hips.position.y = low + ANKLE + lift;
    U.chest.rotation.set(cur[J.lean], cur[J.twist], 0);
    U.head.rotation.set(cur[J.head] - cur[J.lean] * 0.5, -cur[J.twist] * 0.6, 0);
    for (let s = 0; s < 2; s++) {
      const A = U.arms[s], o = s ? J.ls : J.rs;
      A.sh.rotation.set(cur[o], A.sx * cur[o + 2], A.sx * cur[o + 1]); A.el.rotation.x = -cur[o + 3];
    }
    U.lift = lift;
    return lift;
  }

  function dispose() {
    for (const g of Object.values(prim)) g.dispose();
    for (const g of made) g.dispose();
    numGeo.dispose(); body.dispose();
    for (const m of mats.values()) { if (m.map) m.map.dispose(); m.dispose(); }
  }
  /* the primitives are only templates: let them go once every figure is built */
  function seal() { for (const g of Object.values(prim)) g.dispose(); }

  return { build, pose, seal, dispose, material: body };
}
