/* Run The Pub: the people.
 *
 * Every person in the room (you, your staff, the patrons, the morning's visitor) is one posed rig whose
 * parts are drawn as instanced meshes: a handful of draw calls for the whole crowd.
 *
 * THE RIG: hips, a torso, a neck and head, upper and lower arms with hands, thighs, shins and shoes, a hairstyle and
 * a face. Builds, heights, skin, hair, clothes and sleeves come from the person's `look` number, so a crowd is
 * varied and the same person always looks the same.
 *
 * THE MOTION: the legs stride by the distance actually walked (no sliding feet), with knees that bend
 * on the swing, a bob and a counter-swing of the arms. The upper body does its own thing at the same
 * time: carry a tray while walking, pour, sip a drink, cheer. Standing still breathes and shifts its
 * weight; a drunk sways. All of it is drawing: the sim never reads any of it.
 *
 * THE LOOK: 3D pixel characters with a rendered feel (the owner, 2026-12-05: "3d pixel characters so we can add a
 * lot more detail", "This, but finer", "I don't want them to have block heads. Or blocky bodies", "Round the limbs a
 * bit more", then three references and "I want a 3d rendered look and feel"). Built here in code from small cubes
 * (voxels, `U` across, 2 cm): nothing to load, and nothing copied from the references.
 *   Every part is a little voxel model (`Vox`): you set cubes, it joins the outside faces into one mesh.
 *   The body is a body: sloping shoulders, a chest, a waist and hips, arms and legs that taper, round hands,
 *   trainers with a sole. The head is round with a jaw. Nothing is a box.
 *   The face is drawn in pixels: big eyes with a lash line, an iris, a pupil and a highlight; brows; a small nose;
 *   blush; beards with a gap for the mouth; glasses you see the eyes through.
 *   Hair is thick and chunky, in strands, lighter toward the crown.
 *   Clothes carry detail: a print on a tee, collars, buttons, pockets, hoods, lapels, a tie, laces.
 *   THE RENDERED FEEL is light, not shape. Corners take a normal that leans away from the cubes round them, so a
 *   form shades as one smooth surface. Creases are darkened where cubes crowd a face (baked ambient occlusion).
 *   The material has a soft sheen under the studio light.
 *   A cube's colour is either fixed (a white eye, a brass buckle) or one of three colours the person brings
 *   (`slot` 1 to 3: say shirt, trim and skin), so one mesh dresses everyone. The shader picks the colour.
 *   The face changes by swapping pixels: eyes open, heavy, shut or happy; four mouths; brows that lift.
 *   Every head is the same size (the owner, 2026-12-03). The build and height are the body's.
 * The build, height, hair, skin, eyes and clothes come from the look, so no two are alike. */

/* the people are drawn in code, so they are ready at once (snap.js asks before it draws a portrait) */
export const peopleReady = () => true;

const U = 0.02;   // one voxel, in metres
const HH = 24, TH = 26, CREAM = 0xf2ede2;
/* THE MODELS are sculpted once a page, each the first time someone needs it, and shared: the room, the portraits
   (snap.js) and the pour view (pov.js) draw their own people from the same geometry. */
let MAKERS = null; const GEO = new Map();
function makers(THREE) {
  /* ---------------------------------------------------------------- voxels */
  const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
  const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const lin = new THREE.Color(), KEY = (x, y, z) => ((x + 64) << 14) | ((y + 64) << 7) | (z + 64);
  /* A voxel model. A cube's colour is a hex number (fixed), or [slot, k]: the person's colour 1, 2 or 3, times k. */
  class Vox {
    constructor() { this.m = new Map(); this.g = new Set(); this.l = new Set(); }
    set(x, y, z, c) { const k = KEY(x, y, z); if (c === null) this.m.delete(k); else if (c !== undefined) this.m.set(k, c); return this; }
    has(x, y, z) { const k = KEY(x, y, z); return this.m.has(k) || this.g.has(k); }
    /* what it joins (the leg under a hip): never drawn and hides nothing, but the light treats the two as one form */
    by(inside, x0, y0, z0, x1, y1, z1) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) if (inside(x, y, z)) this.l.add(KEY(x, y, z)); return this; }
    /* what it sits on (a head under hair): never drawn, but it hides the faces against it and shapes the light */
    on(inside, x0, y0, z0, x1, y1, z1) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) if (inside(x, y, z) && !this.m.has(KEY(x, y, z))) this.g.add(KEY(x, y, z)); return this; }
    box(x0, y0, z0, x1, y1, z1, c) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) this.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c); return this; }
    /* the outside faces, with flat runs of one colour joined into big quads. `only`: just the faces that point this
       way (a face drawn on a head). `push`: lift them off the surface by this many voxels. */
    geo(ox, oy, oz, only, push = 0, puff = 0) {
      const P = [], N = [], Cl = [], Sl = [], soft = new Map();
      /* SOFT LIGHT: a corner's normal leans away from the cubes round it, so a rounded form shades as one smooth
         shape and its steps do not catch the light as stripes. The silhouette stays pixel. */
      const normal = (p, dx, dy, dz) => {
        if (only) return [dx, dy, dz, 1, 0, 0, 0];
        const k = KEY(p[0], p[1], p[2]); let n = soft.get(k);
        if (!n) {
          n = [0, 0, 0, 0]; let full = 0;
          for (let x = -3; x < 3; x++) for (let y = -3; y < 3; y++) for (let z = -3; z < 3; z++) if (this.has(p[0] + x, p[1] + y, p[2] + z) || this.l.has(KEY(p[0] + x, p[1] + y, p[2] + z))) { n[0] -= x + 0.5; n[1] -= y + 0.5; n[2] -= z + 0.5; full++; }
          const l = Math.hypot(n[0], n[1], n[2]) || 1;
          /* A CREASE IS DARKER: a corner with more than half its surroundings full sits in a hollow */
          n = [n[0] / l, n[1] / l, n[2] / l, 1 - Math.max(0, Math.min(0.42, (full / 216 - 0.6) * 2.2))]; soft.set(k, n);
        }
        const m = [n[0] * 0.78 + dx * 0.22, n[1] * 0.78 + dy * 0.22, n[2] * 0.78 + dz * 0.22], l = Math.hypot(m[0], m[1], m[2]) || 1;
        return [m[0] / l, m[1] / l, m[2] / l, n[3], n[0] * puff, n[1] * puff, n[2] * puff];
      };
      for (const [dx, dy, dz] of DIRS) {
        if (only && (only[0] !== dx || only[1] !== dy || only[2] !== dz)) continue;
        const a = dx ? 0 : dy ? 1 : 2, b = (a + 1) % 3, c = (a + 2) % 3, layers = new Map(), q0 = [0, 0, 0];
        for (const [k, val] of this.m) {
          const p = [(k >> 14) - 64, ((k >> 7) & 127) - 64, (k & 127) - 64];
          if (this.has(p[0] + dx, p[1] + dy, p[2] + dz)) continue;
          let L = layers.get(p[a]); if (!L) layers.set(p[a], L = new Map());
          L.set(((p[b] + 64) << 7) | (p[c] + 64), [val, 0]);
        }
        for (const [layer, L] of layers) {
          const done = new Set(), keyOf = (e) => e === undefined ? '' : (typeof e[0] === 'number' ? 'f' + e[0] : e[0][0] + ':' + e[0][1]) + '|' + e[1], at2 = (u, v) => ((u + 64) << 7) | (v + 64);
          for (const [uv, e] of L) {
            if (done.has(uv)) continue;
            const u0 = (uv >> 7) - 64, v0 = (uv & 127) - 64, K = keyOf(e), val = e[0];
            /* faces join only where the light on them is the same, so a join never shows as a streak */
            const at = layer + (dx + dy + dz > 0 ? 1 : 0), vtx = (u, v) => { const p = [0, 0, 0]; p[a] = at; p[b] = u; p[c] = v; return normal(p, dx, dy, dz); };
            const like = (r, u, v) => { if (only) return true; const n = vtx(u, v); return n[0] * r[0] + n[1] * r[1] + n[2] * r[2] > 0.97 && Math.abs(n[3] - r[3]) < 0.05; };
            const r = vtx(u0, v0), ru = vtx(u0 + 1, v0), rv = vtx(u0, v0 + 1), same = (u, v) => like(r, u, v), free = (u, v) => !done.has(at2(u, v)) && keyOf(L.get(at2(u, v))) === K;
            const flat = same(u0 + 1, v0) && same(u0, v0 + 1) && same(u0 + 1, v0 + 1);
            let u1 = u0, v1 = v0;
            if (flat) {
              while (free(u1 + 1, v0) && same(u1 + 2, v0) && same(u1 + 2, v0 + 1)) u1++;
              grow: for (;;) { for (let u = u0; u <= u1; u++) if (!free(u, v1 + 1)) break grow; for (let u = u0; u <= u1 + 1; u++) if (!same(u, v1 + 2)) break grow; v1++; }
            } else {
              /* round a limb the light changes one way and holds the other: join along the way it holds */
              while (free(u1 + 1, v0) && same(u1 + 2, v0) && like(rv, u1 + 2, v0 + 1) && like(rv, u0 + 1, v0 + 1)) u1++;
              if (u1 === u0) while (free(u0, v1 + 1) && same(u0, v1 + 2) && like(ru, u0 + 1, v1 + 2) && like(r, u0, v0 + 1)) v1++;
            }
            for (let u = u0; u <= u1; u++) for (let v = v0; v <= v1; v++) done.add(at2(u, v));
            /* each quad runs a hair past its edge, so no crack of light shows between two */
            const q = [[u0, v0, -1, -1], [u1 + 1, v0, 1, -1], [u1 + 1, v1 + 1, 1, 1], [u0, v1 + 1, -1, 1]].map(([u, v, eu, ev]) => { const p = [0, 0, 0]; p[a] = at; p[b] = u; p[c] = v; p.e = [0, 0, 0]; p.e[b] = eu * 0.04; p.e[c] = ev * 0.04; return p; });
            if (dx + dy + dz < 0) q.reverse();
            const slot = typeof val === 'number' ? 0 : val[0];
            if (slot) lin.setScalar(val[1]); else lin.setHex(val);
            for (const i of [0, 1, 2, 0, 2, 3]) {
              const n = normal(q[i], dx, dy, dz);
              P.push((q[i][0] + q[i].e[0] + n[4] - ox + dx * push) * U, (q[i][1] + q[i].e[1] + n[5] - oy + dy * push) * U, (q[i][2] + q[i].e[2] + n[6] - oz + dz * push) * U); N.push(n[0], n[1], n[2]); Cl.push(lin.r * n[3], lin.g * n[3], lin.b * n[3]); Sl.push(slot);
            }
          }
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3)); g.setAttribute('slot', new THREE.Float32BufferAttribute(Sl, 1));
      return g;
    }
  }
  const S1 = [1, 1], S2 = [2, 1], S3 = [3, 1], s1 = (k) => [1, k], s2 = (k) => [2, k];
  const BRASS = 0xd8b24a, INK = 0x2a1c18, WHITE = 0xffffff;

  /* ---------------------------------------------------------------- shapes
     Nothing is a box. `sup` is a rounded solid (p 2 is a ball, higher is squarer), `ball` fills one, `tube` stacks
     discs down a limb, each with its own radius, so a limb swells and tapers like one. */
  const sup = (dx, dy, dz, a, b, c, p) => Math.pow(Math.abs(dx) / a, p) + Math.pow(Math.abs(dy) / b, p) + Math.pow(Math.abs(dz) / c, p) <= 1;
  const ball = (v, cx, cy, cz, rx, ry, rz, k) => { for (let x = Math.floor(cx - rx); x <= cx + rx; x++) for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let z = Math.floor(cz - rz); z <= cz + rz; z++) if (sup(x + 0.5 - cx, y + 0.5 - cy, z + 0.5 - cz, rx, ry, rz, 2)) v.set(x, y, z, typeof k === 'function' ? k(x, y, z) : k); return v; };
  const tube = (v, y0, y1, r, c, rz) => { for (let y = y0; y <= y1; y++) { const R = typeof r === 'function' ? r(y) : r, Z = rz ? rz(y) : R; for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) if (x * x / (R * R) + z * z / (Z * Z) <= 1) v.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c); } return v; };
  const sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const disc = (r) => (x, y, z) => x * x + z * z <= r * r, ends = (v, y0, r0, y1, r1) => v.by(disc(r0), -6, y0 - 3, -6, 6, y0 - 1, 6).by(disc(r1), -6, y1 + 1, -6, 6, y1 + 3, 6);
  const mixk = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));

  /* ---------------------------------------------------------------- the head: 26 wide, 24 tall, 24 deep, round, with a
     jaw that narrows. +z is the face. `g` grows it (hair and hats sit in the gap between the head and a bigger one). */
  const HW = 26, HD = 24, HO = [HW / 2, 0, HD / 2], FRONT = [0, 0, 1];
  const inHead = (x, y, z, g = 0) => {
    const dx = x + 0.5 - 13, dy = y + 0.5 - 12, dz = z + 0.5 - 12, j = dy < -3 ? dy + 3 : 0;
    return sup(dx, dy, dz, (13 + g) * (1 + j * 0.034), 12 + g, (12 + g) * (1 + j * 0.018), 2.3);
  };
  /* the face's surface at a pixel: the frontmost cube of the head there */
  const zs = (x, y) => { for (let z = HD; z >= 0; z--) if (inHead(x, y, z)) return z; return null; };
  const face = (v, x, y, c, out = 0) => { const z = zs(x, y); if (z != null) v.set(x, y, z + out, c); return v; };
  const faceBox = (v, x0, y0, x1, y1, c, out = 0) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) face(v, x, y, typeof c === 'function' ? c(x, y) : c, out); return v; };
  /* pixels from rows of letters, top row first. `mirror` draws it again on the other side of the face. */
  const stamp = (v, x, yTop, rows, ink, mirror, out = 0) => rows.forEach((r, i) => [...r].forEach((ch, j) => { const c = ink[ch]; if (c === undefined) return; face(v, x + j, yTop - i, c, out); if (mirror) face(v, HW - 1 - (x + j), yTop - i, c, out); }));
  const headVox = () => {
    const v = new Vox();
    for (let x = -2; x <= HW + 1; x++) for (let y = 0; y < HH; y++) for (let z = -1; z <= HD; z++) {
      if (inHead(x, y, z)) v.set(x, y, z, S1);
      else if (y >= 9 && y <= 13 && z >= 10 && z <= 13 && inHead(x, y, z, 1.6) && !((y === 9 || y === 13) && (z === 10 || z === 13))) v.set(x, y, z, s1(0.92));   // ears
    }
    faceBox(v, 12, 6, 13, 7, s1(0.92), 1);   // a small nose
    return v;
  };
  /* THE EYES: 5 wide and 5 tall, the outer corner first. A lash line, a white, an iris with a pupil and a highlight. */
  const EYE_INK = { L: INK, W: WHITE, I: S1, D: s1(0.3), i: s1(1.5), H: WHITE, K: s2(0.78) };
  const EYES = [
    ['.LLLLL', 'LWHIIW', 'LWIDDW', '.WIDDW', '.WiIIW', '..iii.'],   // open
    ['.KKKKK', '.KKKKK', 'LLLLLL', '.WIDDW', '.WiIIW', '..iii.'],   // heavy lids
    ['......', '......', '......', 'L....L', '.LLLL.', '......'],   // shut
    ['......', '......', '.LLLL.', 'L....L', '......', '......'],   // happy
  ];
  const eyes = (kind) => { const v = new Vox(); stamp(v, 4, 14, EYES[kind], EYE_INK, true); return v.geo(...HO, FRONT, 0.12); };
  const brows = () => { const v = new Vox(); stamp(v, 3, 17, ['.BBBBB', 'BB....'], { B: S1 }, true); return v.geo(...HO, FRONT, 0.12); };
  const mouth = (kind) => {
    const v = new Vox(), M = 0x7a2a2a;
    if (kind === 0) { faceBox(v, 10, 3, 15, 3, M); face(v, 9, 4, M); face(v, 16, 4, M); }
    if (kind === 1) { faceBox(v, 9, 4, 16, 4, WHITE); faceBox(v, 10, 3, 15, 3, 0x8a2f2f); faceBox(v, 12, 3, 13, 3, 0xd96a6a); faceBox(v, 11, 2, 14, 2, 0x8a2f2f); }
    if (kind === 2) { faceBox(v, 11, 3, 14, 4, 0x5a1f1f); faceBox(v, 12, 2, 13, 5, 0x5a1f1f); }
    if (kind === 3) faceBox(v, 10, 3, 15, 3, M);
    return v.geo(...HO, FRONT, 0.12);
  };
  const cheeks = (big) => {
    const v = new Vox(), R = 0xf0705e;
    if (big) { faceBox(v, 2, 4, 7, 7, R); faceBox(v, 18, 4, 23, 7, R); faceBox(v, 12, 6, 13, 7, R, 1); } else { faceBox(v, 3, 5, 5, 6, R); faceBox(v, 20, 5, 22, 6, R); }
    return v.geo(...HO, FRONT, 0.1);
  };

  /* HAIR sits in the gap between the head and a slightly bigger head. `shell` fills it where the rule says there is
     hair: `back` and `side` are how far down it comes, `sideZ` where the side stops and the temple starts, `fr(x)`
     the line of the fringe. Below the jaw it hangs straight down. Strands run front to back, lighter at the crown. */
  const strand = (x, y, z) => s1(0.8 + hash(x >> 1, 3, z >> 2) * 0.2 + Math.max(0, (y - 12) >> 2) * 0.045);
  const curl = (x, y, z) => s1(0.78 + hash((x + 40) / 3 | 0, (y + 40) / 3 | 0, (z + 40) / 3 | 0) * 0.34);
  const shell = (v, { back, side, sideZ = 12, temple = 18, fr, max = 99, thick = 2, keep, k = strand }) => {
    const g = thick + 0.35;
    for (let x = -thick - 1; x <= HW + thick; x++) for (let y = Math.min(back, side, 0); y <= HH + thick; y++) for (let z = -thick - 1; z <= HD + thick; z++) {
      const yc = Math.max(y, 6);
      if (y > max || inHead(x, yc, z) || !inHead(x, yc, z, g)) continue;
      const dz = z + 0.5 - 12, cx = Math.max(0, Math.min(HW - 1, x));
      const ok = dz > 6.5 ? y >= (typeof fr === 'function' ? fr(cx) : fr) : dz < -6.5 ? y >= back : y >= (z <= sideZ ? side : temple);
      if (ok && (!keep || keep(x, y, z))) v.set(x, y, z, k(x, y, z));
    }
    return v;
  };
  /* chunky tufts on top of a style, so it is not a smooth cap */
  const tufts = (v, o, cut = 0.45) => { shell(v, { ...o, thick: 3 }); return shell(v, { ...o, thick: 4, keep: (x, y, z) => hash((x + 40) >> 2, y >> 2, (z + 40) >> 2) > cut }); };
  const onHead = (v) => v.on(inHead, 0, 0, 0, HW - 1, HH - 1, HD - 1);
  const beard = () => {
    const v = new Vox();
    shell(v, { back: 99, side: 0, sideZ: 99, fr: 0, max: 8, thick: 1, k: (x, y, z) => s1(0.86 + hash(x, y, z) * 0.24), keep: (x, y, z) => z >= 7 && !(z > 17 && x >= 9 && x <= 16 && y >= 2 && y <= 5) && !(y >= 6 && z > 17 && x >= 8 && x <= 17) });
    return onHead(v).geo(...HO, null, 0, 0.3);
  };
  const stache = () => { const v = new Vox(), k = (x, y) => s1(0.86 + hash(x, y, 5) * 0.24); faceBox(v, 8, 5, 17, 5, k, 1); faceBox(v, 9, 6, 11, 6, k, 1); faceBox(v, 14, 6, 16, 6, k, 1); face(v, 7, 4, k(7, 4), 1); face(v, 18, 4, k(18, 4), 1); return onHead(v).geo(...HO); };
  const glasses = () => {
    const v = new Vox(), g = 0x1c1a1e;
    for (const x of [4, 16]) faceBox(v, x - 1, 7, x + 6, 15, (X, Y) => (X === x - 1 || X === x + 6 || Y === 7 || Y === 15) ? g : undefined, 1);
    faceBox(v, 11, 12, 14, 12, g, 1);
    shell(v, { back: 99, side: 12, sideZ: 99, fr: 99, max: 12, thick: 1, k: () => g, keep: (x, y, z) => z >= 12 });   // the arms, back to the ears
    return onHead(v).geo(...HO);
  };
  const hairGeo = (f) => () => { const v = new Vox(); f(v); return onHead(v).geo(...HO, null, 0, 0.3); };   // a layer worn over another swells a touch, so no seam shows what is under it
  const SHORT = { back: 8, side: 14, fr: x => (x < 5 || x > 20) ? 16 : [8, 9, 15, 16].includes(x) ? 18 : 19 };
  const HAIR = [
    /* 0 short, a textured crop */ hairGeo(v => { shell(v, SHORT); tufts(v, { back: 14, side: 18, temple: 19, fr: 20 }); }),
    /* 1 long, past the shoulders */ hairGeo(v => { shell(v, { back: -13, side: -10, sideZ: 9, fr: x => x <= 3 ? 5 : x <= 10 ? 18 : x <= 16 ? 19 : x <= 21 ? 18 : 5 }); shell(v, { back: -13, side: 99, temple: 99, fr: 99, thick: 3, max: 20 }); }),
    /* 2 a bun */ hairGeo(v => { shell(v, { back: 9, side: 15, fr: 19 }); ball(v, 13, 28.5, 7, 5, 4.6, 5, strand); }),
    /* 3 a cap, brim forward */ hairGeo(v => {
      shell(v, { back: 18, side: 18, temple: 18, fr: 18, k: () => S1 }); ball(v, 13, 26.6, 12, 1.8, 1.2, 1.8, s1(0.75));
      for (let x = 0; x < HW; x++) for (let z = 16; z <= 34; z++) if (!inHead(x, 18, z, 2.35) && sup(x + 0.5 - 13, 0, z + 0.5 - 13, 12.4, 1, 20, 2)) { v.set(x, 18, z, s1(0.78)); v.set(x, 19, z, s1(0.86)); }
      for (let x = 9; x <= 16; x++) for (let y = 20; y <= 23; y++) for (let z = HD + 3; z >= 12; z--) if (v.has(x, y, z)) { v.set(x, y, z, y === 23 ? WHITE : (x >= 11 && x <= 14) ? 0xf0a020 : CREAM); break; }
    }),
    /* 4 buzzed, close to the head */ hairGeo(v => shell(v, { back: 10, side: 16, temple: 19, fr: 21, thick: 1, k: (x, y, z) => s1(0.9 + hash(x, y, z) * 0.14) })),
    /* 5 curly: a cloud of curls */ hairGeo(v => { shell(v, { back: 8, side: 12, temple: 16, fr: 18, k: curl }); shell(v, { back: 8, side: 12, temple: 16, fr: 19, thick: 4, k: curl, keep: (x, y, z) => hash((x + 40) >> 2, (y + 40) >> 2, (z + 40) >> 2) > 0.36 }); }),
    /* 6 a quiff, swept up */ hairGeo(v => { shell(v, { back: 8, side: 14, fr: 19 }); ball(v, 13, 25.5, 17, 9, 3.8, 8, strand); ball(v, 13, 27.5, 21, 6.5, 3.4, 5, strand); }),
    /* 7 a bob with a fringe */ hairGeo(v => { shell(v, { back: 2, side: 2, sideZ: 17, fr: 18 }); shell(v, { back: 2, side: 2, sideZ: 17, temple: 99, fr: 99, max: 6, thick: 3 }); }),
    /* 8 a ponytail */ hairGeo(v => { shell(v, { back: 9, side: 15, fr: x => x < 12 ? 19 : 18 }); ball(v, 13, 17, -2.5, 3, 3, 2.4, s1(0.6)); ball(v, 13, 8, -5.5, 3.4, 9.5, 2.6, strand); }),
    /* 9 a side part with a swoop */ hairGeo(v => { const o = { back: 8, side: 14, fr: x => x < 7 ? 15 : x < 13 ? 16 : x < 19 ? 18 : 19 }; shell(v, o); shell(v, { ...o, back: 19, side: 19, temple: 19, thick: 4, keep: (x) => x <= 14 }); }),
    /* 10 an afro */ hairGeo(v => { for (let x = -8; x < HW + 8; x++) for (let y = 4; y < HH + 12; y++) for (let z = -10; z < HD + 5; z++) { if (inHead(x, y, z) || (z + 0.5 - 12 > 6.5 && y < 18)) continue; if (sup(x + 0.5 - 13, y + 0.5 - 15.5, z + 0.5 - 10.5, 17.5, 17, 17.5, 2)) v.set(x, y, z, curl(x, y, z)); } }),
    /* 11 a beanie with a turn-up and a bobble */ hairGeo(v => {
      shell(v, { back: 16, side: 16, temple: 16, fr: 18, k: () => S1 });
      shell(v, { back: 16, side: 16, temple: 16, fr: 18, max: 19, thick: 3, k: (x, y, z) => s1(((x + z) >> 1) % 2 ? 1.28 : 1.1) });
      ball(v, 13, 28.2, 12, 3.4, 3.4, 3.4, s1(1.4));
    }),
  ];
  /* the hair that shows under a hat */
  const under = hairGeo(v => shell(v, { back: 8, side: 12, temple: 99, fr: 99, max: 16, thick: 1 }));

  /* ---------------------------------------------------------------- the body. The torso is 26 tall: hips, a waist, a
     chest, and shoulders that slope up to the neck. Round in section. */
  const TO = [10, 0, 6];
  const halfW = (y) => y <= 9 ? mixk(8.2, 7.3, sm(y / 9)) : y <= 19 ? mixk(7.3, 9.0, sm((y - 9) / 10)) : y <= 21 ? 9.0 : y === 22 ? 8.8 : [8.0, 6.6, 4.8][Math.min(2, y - 23)];
  const halfD = (y) => y <= 9 ? mixk(5.0, 4.6, sm(y / 9)) : y <= 19 ? mixk(4.6, 5.4, sm((y - 9) / 10)) : y <= 22 ? 5.3 : [4.7, 4.0, 3.2][Math.min(2, y - 23)];
  const inTorso = (x, y, z, g = 0) => y >= 0 && y < TH && Math.pow(Math.abs(x + 0.5 - 10) / (halfW(y) + g), 2.4) + Math.pow(Math.abs(z + 0.5 - 6) / (halfD(y) + g), 2.4) <= 1;
  const zt = (x, y) => { for (let z = 12; z >= 0; z--) if (inTorso(x, y, z)) return z; return null; };
  const zb = (x, y) => { for (let z = -1; z <= 12; z++) if (inTorso(x, y, z)) return z; return null; };
  const COLLAR = 1.25, PRINT = ['.WWWW.', 'WWWWWW', 'AAAAAA', 'AAAAAA', 'AAAAAA', '.AAAA.', '.AAAA.'], SEVEN = ['11111', '00011', '00110', '00110', '01100', '01100', '01100'];
  /* colours: 1 the shirt, 2 its second colour, 3 skin.
     0 a tee with a print, 1 a collared shirt, 2 a hoodie, 3 stripes, 4 an open jacket, 5 a check shirt, 6 a jersey,
     7 overalls, 8 a suit and tie */
  const torso = (kind) => () => {
    const v = new Vox(), tucked = ![2, 6, 8].includes(kind);
    for (let x = 0; x < 20; x++) for (let y = 0; y < TH; y++) for (let z = 0; z < 12; z++) if (inTorso(x, y, z)) v.set(x, y, z,
      (y <= 1 && tucked) ? INK : kind === 3 ? (((y / 3) | 0) % 2 ? S1 : S2) : kind === 5 ? ((x % 5 === 2 && y % 5 === 3) ? s1(0.5) : (x % 5 === 2 || y % 5 === 3) ? S2 : S1) : S1);
    for (let x = 6; x <= 13; x++) for (let z = 2; z <= 9; z++) if (sup(x + 0.5 - 10, 0, z + 0.5 - 6, 3.3, 1, 3.3, 2)) v.box(x, TH, z, x, TH + 1, z, [3, 0.94]);   // the neck
    /* F paints the front of the shirt, B the back, R a ring all the way round */
    const F = (x0, y0, x1, y1, c, out = 0) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { const z = zt(x, y); if (z != null) v.set(x, y, z + out, c); } };
    const B = (x0, y0, x1, y1, c, out = 0) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { const z = zb(x, y); if (z != null) v.set(x, y, z - out, c); } };
    const R = (y0, y1, c) => { for (let x = 0; x < 20; x++) for (let y = y0; y <= y1; y++) for (let z = 0; z < 12; z++) if (inTorso(x, y, z)) v.set(x, y, z, c); };
    const glyph = (rows, x, yTop, ink, P = F) => rows.forEach((r, i) => [...r].forEach((ch, j) => { if (ink[ch] !== undefined) P(x + j, yTop - i, x + j, yTop - i, ink[ch]); }));
    const crew = (c) => { F(8, 25, 11, 25, S3); F(7, 25, 7, 25, c); F(12, 25, 12, 25, c); F(8, 24, 11, 24, c); };
    const shirtFront = () => { F(9, 24, 10, 25, S3); F(6, 23, 8, 25, s1(COLLAR)); F(11, 23, 13, 25, s1(COLLAR)); F(9, 2, 10, 23, s1(0.9)); for (const y of [5, 9, 13, 17, 21]) F(9, y, 10, y, CREAM); };
    if (tucked) F(9, 0, 10, 1, BRASS);   // a belt and its buckle
    if (kind === 0) { crew(s1(0.8)); R(2, 2, s1(0.9)); glyph(PRINT, 7, 19, { W: WHITE, A: 0xf0a020 }); }
    if (kind === 3) crew(s1(0.8));
    if (kind === 1) { shirtFront(); F(12, 15, 15, 19, s1(0.9)); F(12, 19, 15, 19, s1(1.2)); }
    if (kind === 5) shirtFront();
    if (kind === 2) {
      R(0, 2, s1(0.8)); F(9, 25, 10, 25, S3); F(8, 18, 8, 23, WHITE); F(11, 18, 11, 23, WHITE); F(4, 4, 15, 9, s1(0.86)); F(4, 5, 5, 8, s1(0.6)); F(14, 5, 15, 8, s1(0.6));
      B(3, 17, 16, 25, s1(0.86), 1); B(4, 18, 15, 24, s1(0.86), 2); B(6, 19, 13, 23, s1(0.86), 3);   // the hood, down the back
    }
    if (kind === 4) {
      F(7, 2, 12, 25, S2); F(9, 25, 10, 25, S3); F(6, 18, 6, 25, s1(0.7)); F(13, 18, 13, 25, s1(0.7)); F(7, 21, 7, 25, s1(0.7)); F(12, 21, 12, 25, s1(0.7));
      F(6, 2, 6, 17, 0xb8b8b8); F(13, 2, 13, 17, 0xb8b8b8); F(2, 8, 4, 8, s1(0.7)); F(15, 8, 17, 8, s1(0.7)); F(15, 20, 15, 20, BRASS); R(0, 1, s1(0.8)); F(7, 0, 12, 1, S2);
    }
    if (kind === 6) { R(0, 2, S2); F(8, 25, 11, 25, S3); F(7, 25, 7, 25, S2); F(12, 25, 12, 25, S2); F(8, 24, 11, 24, S2); glyph(SEVEN, 8, 19, { 1: WHITE }); glyph(SEVEN, 8, 19, { 1: WHITE }, (x0, y0, x1, y1, c) => B(19 - x0, y0, 19 - x0, y1, c)); }
    if (kind === 7) {
      crew(s1(0.8)); R(2, 8, S2); F(5, 9, 14, 18, S2); F(8, 12, 11, 16, s2(0.8)); F(8, 16, 11, 16, s2(1.25)); F(5, 19, 6, 25, S2); F(13, 19, 14, 25, S2); F(5, 18, 6, 18, BRASS); F(13, 18, 14, 18, BRASS);
      B(5, 9, 6, 25, S2); B(13, 9, 14, 25, S2); F(2, 5, 4, 5, s2(0.8)); F(15, 5, 17, 5, s2(0.8));
    }
    if (kind === 8) {
      for (let y = 13; y <= 25; y++) { const w = Math.min(3, ((y - 12) >> 2)); F(9 - w, y, 10 + w, y, WHITE); F(8 - w, y, 8 - w, y, s1(0.72)); F(11 + w, y, 11 + w, y, s1(0.72)); }
      F(9, 14, 10, 23, S2); F(9, 23, 10, 23, s2(0.8)); F(9, 13, 9, 13, S2); F(9, 24, 10, 25, S3); F(8, 24, 8, 25, WHITE); F(11, 24, 11, 25, WHITE);
      F(9, 5, 10, 5, INK); F(9, 9, 10, 9, INK); F(14, 19, 15, 19, WHITE); F(2, 7, 5, 7, s1(0.75)); F(14, 7, 17, 7, s1(0.75));
    }
    return v.by((x, y, z) => inTorso(x, 0, z, -0.2), 0, -4, 0, 19, -1, 11).geo(...TO);
  };
  /* the apron wraps the front: a skirt, a bib, a pocket, straps and a tie round the waist */
  const apron = () => {
    const v = new Vox(), at = (x, y, c) => { const z = zt(x, Math.max(0, y)); if (z != null) v.set(x, y, z + 1, c); };
    for (let x = 2; x <= 17; x++) for (let y = -6; y <= 13; y++) at(x, y, S1);
    for (let x = 5; x <= 14; x++) for (let y = 14; y <= 21; y++) at(x, y, S1);
    for (let x = 6; x <= 13; x++) { at(x, 9, s1(1.5)); at(x, 4, s1(1.25)); } for (let y = 4; y <= 8; y++) { at(6, y, s1(1.25)); at(13, y, s1(1.25)); }
    for (const x of [5, 6, 13, 14]) for (let y = 22; y <= 25; y++) at(x, y, s1(1.4));
    for (let x = -1; x <= 20; x++) for (let z = -1; z <= 12; z++) if (!inTorso(x, 13, z) && inTorso(x, 13, z, 1.3) && !v.has(x, 13, z)) v.set(x, 13, z, s1(1.4));
    for (const x of [9, 10]) for (const y of [17, 18]) at(x, y, 0xffc94a);   // a pin
    return v.on(inTorso, 0, 0, 0, 19, TH - 1, 11).geo(...TO, null, 0, 0.3);
  };
  const pelvis = () => { const v = new Vox(); for (let x = 0; x < 20; x++) for (let y = -6; y <= -1; y++) for (let z = 0; z < 12; z++) if (inTorso(x, 0, z, y < -3 ? -0.5 : -0.15)) v.set(x, y, z, S1); return v.by((x, y, z) => inTorso(x, 0, z, -0.3), 0, -10, 0, 19, 3, 11).geo(10, 0, 6); };
  /* THE LIMBS are centred on a cube, so their discs come out round.
     The upper arm: a cap over the shoulder, then a taper to the elbow. Colours: 1 the sleeve, 2 the arm below it (the
     sleeve again, or skin), 3 the stripe */
  const upperArm = (striped) => () => { const v = new Vox(); tube(v, -11, 2, y => y === 2 ? 1.9 : 2.45 + 0.55 * sm((y + 11) / 10), (x, y) => y <= -7 ? S2 : striped ? (((3 - y) / 3) | 0) % 2 ? S3 : S1 : y === -6 ? s1(0.86) : S1); return ends(v, -11, 2.45, 2, 2.6).geo(0.5, 0, 0.5); };
  /* the forearm narrows to the wrist, then a round hand with a thumb. Colours: 1 the sleeve (or skin), 2 skin, 3 the cuff */
  const foreArm = () => {
    const v = new Vox(); tube(v, -9, 1, y => 2.15 + 0.6 * sm((y + 9) / 8), (x, y) => y <= -8 ? S3 : S1);
    tube(v, -14, -10, y => [1.9, 2.1, 2.1, 1.9, 1.5][-10 - y], S2, y => [2.3, 2.8, 2.8, 2.5, 1.9][-10 - y]); v.box(0, -12, 3, 0, -11, 3, [2, 0.92]);
    return ends(v, -40, 0, 1, 2.75).geo(0.5, 0, 0.5);
  };
  const thigh = () => { const v = new Vox(); tube(v, -13, -1, y => 3.4 + 0.75 * sm((y + 13) / 11), S1); return ends(v, -13, 3.4, -1, 4.15).geo(0.5, 0, 0.5); };
  const shin = () => { const v = new Vox(); tube(v, -12, 1, y => y >= -4 ? 3.55 - 0.25 * sm((y + 4) / 5) : 2.6 + 0.95 * sm((y + 12) / 8), (x, y) => y === -12 ? s1(1.3) : S1); return ends(v, -12, 2.6, 1, 3.3).geo(0.5, 0, 0.5); };
  /* a trainer: a pale sole, a toe cap, laces, a heel tab */
  const shoe = () => {
    const v = new Vox(), inShoe = (x, z, g = 0) => sup(x, 0, z - 2, 3.7 + g, 1, 7.3 + g, 2.5);
    for (let x = -4; x <= 4; x++) for (let z = -6; z <= 9; z++) {
      if (inShoe(x, z)) { v.set(x, -6, z, CREAM); v.set(x, -5, z, z >= 6 ? s1(1.2) : S1); v.set(x, -4, z, z >= 6 ? s1(1.2) : S1); }
      if (inShoe(x, z, -0.5) && z <= 7) v.set(x, -3, z, z >= 6 ? s1(1.2) : (z >= 1 && Math.abs(x) <= 1) ? WHITE : S1);
      if (inShoe(x, z, -0.9) && z <= 3) { v.set(x, -2, z, (z >= 1 && Math.abs(x) <= 1) ? WHITE : z <= -4 ? s1(1.3) : S1); v.set(x, -1, z, z <= -4 ? s1(1.3) : S1); }
    }
    return v.geo(0.5, 0, 0.5);
  };

  const M = {
    head: () => headVox().geo(...HO), brow: brows, cheeks: () => cheeks(false), cheeksBig: () => cheeks(true), beard, stache, glasses, under, apron, pelvis,
    upperArm: upperArm(false), upperArmStripe: upperArm(true), foreArm, thigh, shin, shoe,
  };
  EYES.forEach((_, i) => { M['eyes' + i] = () => eyes(i); }); [0, 1, 2, 3].forEach(i => { M['mouth' + i] = () => mouth(i); });
  HAIR.forEach((f, i) => { M['hair' + i] = f; }); for (let i = 0; i < 9; i++) M['torso' + i] = torso(i);
  return M;
}
const HAIRS = 13, OUTFITS = 9;   // style 12 is shaved

export function createPeople(THREE, scene, opt) {
  const { W, Zof, C, MAXF } = opt;
  const TAU = Math.PI * 2;
  const geoOf = (name) => { let g = GEO.get(name); if (!g) { MAKERS = MAKERS || makers(THREE); g = MAKERS[name](); GEO.set(name, g); } return g; };
  const HATS = new Set([3, 11]), SOFT = new Set([1, 2, 7, 8]);   // a hat takes the outfit's colour; these styles go without a beard

  /* ---------------------------------------------------------------- the instanced parts */
  /* ONE MATERIAL dresses everyone: a vertex says which of the person's three colours it takes (`slot`), and the
     instance brings them (its colour, `palB`, `palC`). Slot 0 keeps the vertex's own colour. A soft sheen and a rim
     of light in its own colour give it the rendered feel. */
  const voxMat = (o) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.92, envMapIntensity: 0.4, vertexColors: true, ...o });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float slot;\nattribute vec3 palB;\nattribute vec3 palC;')
        .replace('#include <color_vertex>', 'vColor = color * (slot < 0.5 ? vec3(1.0) : slot < 1.5 ? instanceColor : slot < 2.5 ? palB : palC);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0), 3.0) * 0.06;');
    };
    m.customProgramCacheKey = () => 'vox2'; return m;
  };
  const SOLID = voxMat(), white = new THREE.Color(0xffffff);
  const blush = voxMat({ transparent: true, opacity: 0.5, depthWrite: false });
  /* how many of a part a full room needs, whether it throws a shadow, and its material */
  const TWO = new Set(['upperArm', 'upperArmStripe', 'foreArm', 'thigh', 'shin', 'shoe']);
  const counts = new Map(), meshes = new Map();
  /* a part is made the first time someone wears it */
  /* THE SHADOW is thrown by a few plain shapes, never by the cubes: a head, a body, four limbs. Nobody can tell on
     the floor, and it halves what a full room costs to draw. */
  const moved = (g, y) => { g.translate(0, y, 0); return g; };
  const CAST = { 'cast:head': () => moved(new THREE.SphereGeometry(0.27, 8, 6), 0.24), 'cast:body': () => moved(new THREE.CylinderGeometry(0.17, 0.16, 0.56, 8), 0.24), 'cast:limb': () => moved(new THREE.CylinderGeometry(0.07, 0.055, 0.27, 6), -0.13) };
  const unseen = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const mesh = (name) => {
    let x = meshes.get(name); if (x) return x;
    if (CAST[name]) { x = new THREE.InstancedMesh(CAST[name](), unseen, name === 'cast:limb' ? MAXF * 8 : MAXF); x.castShadow = true; x.count = 0; x.frustumCulled = false; scene.add(x); meshes.set(name, x); counts.set(x, 0); return x; }
    const shared = geoOf(name), geo = new THREE.BufferGeometry(), n = name === 'apron' ? 12 : TWO.has(name) ? MAXF * 2 : MAXF;
    for (const k in shared.attributes) geo.setAttribute(k, shared.attributes[k]);   // the shape is shared, the colours are this crowd's
    x = new THREE.InstancedMesh(geo, name.startsWith('cheeks') ? blush : SOLID, n); x.count = 0; x.frustumCulled = false;
    x.setColorAt(0, white); x.name = name;
    geo.setAttribute('palB', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('palC', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
    scene.add(x); meshes.set(name, x); counts.set(x, 0); return x;
  };
  /* the bubbles that pop over a drunk head */
  const bubbles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0.85, depthWrite: false }), MAXF * 4);
  bubbles.count = 0; bubbles.frustumCulled = false; scene.add(bubbles); counts.set(bubbles, 0);
  const bubN = new THREE.Object3D();
  const col = new THREE.Color();
  /* draw one part at a joint, in the person's colours */
  function emit(name, node, c1, c2, c3) {
    const m = name === bubbles ? bubbles : mesh(name), i = counts.get(m); if (i >= m.instanceMatrix.count) return;
    m.setMatrixAt(i, node.matrixWorld);
    if (m !== bubbles && m.material !== unseen) {
      m.setColorAt(i, col.setHex(c1 != null ? c1 : 0xffffff));
      const g = m.geometry.attributes;
      if (c2 != null) { col.setHex(c2); g.palB.setXYZ(i, col.r, col.g, col.b); }
      if (c3 != null) { col.setHex(c3); g.palC.setXYZ(i, col.r, col.g, col.b); }
    }
    counts.set(m, i + 1);
  }
  /* a colour, darker or lighter */
  const shade = (hex, k) => { const r = Math.min(255, ((hex >> 16) & 255) * k) | 0, g = Math.min(255, ((hex >> 8) & 255) * k) | 0, b = Math.min(255, (hex & 255) * k) | 0; return (r << 16) | (g << 8) | b; };
  const lum = (hex) => (((hex >> 16) & 255) * 0.3 + ((hex >> 8) & 255) * 0.59 + (hex & 255) * 0.11) / 255;
  const FLUSH = new THREE.Color(0xe2553f);
  const IRIS = [0x5a3a22, 0x3d6fb0, 0x4f8a4a, 0x8a6a3a, 0x3a2418, 0x6a7a8a, 0x5a3a22, 0x3a2418], TIES = [0xb23a3a, 0x2a4a8a, 0x1f6b3a, 0x8a6a2a];
  /* the outfits: 0 a tee with a print, 1 a collared shirt, 2 a hoodie, 3 stripes, 4 an open jacket, 5 a check shirt,
     6 a jersey, 7 overalls, 8 a suit and tie */
  const PATTERN = { plain: 0, collar: 1, check: 5, stripes: 3 }, LONG = new Set([2, 4, 5, 8]), SHORT = new Set([3, 6]);

  /* ---------------------------------------------------------------- the skeleton, reused for everyone */
  const O = () => new THREE.Object3D();
  const root = O(), hips = O(), pelvisN = O(), spine = O(), chest = O(), neck = O(), head = O();
  const side = (s) => ({ sh: O(), up: O(), el: O(), fore: O(), hand: O(), hip: O(), thigh: O(), knee: O(), shin: O(), ankle: O(), shoe: O(), s });
  const L = side(-1), Rt = side(1);
  root.add(hips); hips.add(pelvisN, spine); spine.add(chest); chest.add(neck); neck.add(head);
  /* the brows lift and drop a voxel with the mood */
  const browN = O(); head.add(browN);
  for (const S of [L, Rt]) {
    chest.add(S.sh); S.sh.add(S.up); S.up.add(S.el); S.el.add(S.fore); S.fore.add(S.hand);
    hips.add(S.hip); S.hip.add(S.thigh); S.thigh.add(S.knee); S.knee.add(S.shin); S.shin.add(S.ankle); S.ankle.add(S.shoe);
  }
  /* every length is a whole number of voxels, so the parts meet */
  const HIP_Y = 0.64, THIGH = 13 * U, SHIN = 12 * U, UPPER = 10 * U, FORE = 9 * U;
  spine.position.y = U; neck.position.y = (TH + 1) * U;
  for (const S of [L, Rt]) {
    S.sh.position.set(S.s * 10.5 * U, (TH - 5) * U, 0); S.el.position.y = -UPPER; S.hand.position.y = -FORE - 3 * U;
    S.hip.position.set(S.s * 4.5 * U, -0.02, 0); S.knee.position.y = -THIGH; S.ankle.position.y = -SHIN;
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
    const hairStyle = opts.hair != null ? opts.hair : bit(21, HAIRS);
    const shirt = opts.shirt != null ? opts.shirt : pick(C.shirts, 0), pants = opts.pants != null ? opts.pants : pick(C.pants, 3);
    const skin = opts.skin != null ? opts.skin : pick(C.skin, 6), hairC = opts.hairColor != null ? opts.hairColor : pick(C.hair, 9);
    const shoes = pick(C.shoes || [0x1a1a1a, 0x3a2a1c, 0xe8e4dc, 0x5a1a1a, 0xc23b3b, 0x2f5fa8], 25);
    const bald = opts.bald || hairStyle === 12, hat = HATS.has(hairStyle);
    const outfit = opts.pattern != null ? (PATTERN[opts.pattern] || 0) : bit(5, OUTFITS);
    const shortSleeves = SHORT.has(outfit) ? true : LONG.has(outfit) ? false : opts.sleeves != null ? !opts.sleeves : bit(27, 3) !== 0;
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
    /* THE FACE: a blink now and then, and a look for what they are doing. Eyes: 0 open, 1 heavy, 2 shut, 3 happy. */
    const bt = (t * 0.27 + (look % 89) / 89) % 1;
    let eyes = bt < 0.03 ? 2 : 0, mouth = 0, lift = 0;
    if (mode === 'cheer') { eyes = 3; mouth = 1; lift = 1; }
    else if (mode === 'head-down') { eyes = 2; mouth = 3; lift = -1; }
    else if (opts.wave) { mouth = 1; lift = 1; }
    else if (opts.talk) { mouth = Math.sin(t * 7) > 0 ? 2 : 0; }
    else if (sipping) { mouth = 2; }
    if (drunk > 0.15 && mode !== 'head-down') {
      if (eyes === 0 && drunk >= 0.45) eyes = 1;   // heavy lids
      mouth = hic > 0.3 ? 2 : drunk >= 0.45 ? 1 : mouth;
      if (drunk >= 0.8) lift = Math.sin(t * 1.3 + look) > 0 ? 1 : 0;
      head.rotation.z += Math.sin(t * 1.1 + look) * 0.22 * drunk;
    }
    browN.position.y = lift * U;
    root.updateMatrixWorld(true);

    /* DRAW: every part into its instanced mesh, in this person's colours */
    const light = lum(shirt) > 0.62, legs = outfit === 7 ? 0x3f68a8 : pants;
    const accent = outfit === 3 ? (light ? shade(shirt, 0.55) : CREAM) : outfit === 4 ? (bit(7, 2) ? CREAM : 0x2a2a30) : outfit === 5 ? shade(shirt, 0.68) : outfit === 6 ? (light ? shade(shirt, 0.5) : 0xf2c94c) : outfit === 7 ? legs : outfit === 8 ? TIES[bit(7, TIES.length)] : shade(shirt, light ? 0.82 : 1.25);
    emit('pelvis', pelvisN, legs); emit('torso' + outfit, chest, shirt, accent, skin);
    /* a face that goes red with the drink, and bubbles over the head */
    const face = drunk > 0.15 ? col.setHex(skin).lerp(FLUSH, drunk * 0.38).getHex() : skin;
    emit('head', head, face); emit('cast:head', head); emit('cast:body', chest); emit(drunk >= 0.45 ? 'cheeksBig' : 'cheeks', head);
    if (drunk >= 0.45) {
      head.getWorldPosition(headW);
      const n = drunk >= 0.8 ? 4 : 2, top = headW.y + (HH + 1) * U * root.scale.y * (opts.size || 1);
      for (let i = 0; i < n; i++) {
        const c = (t * 0.45 + i / n + (look % 31) / 31) % 1, a = c * 5 + i * 2.1 + look;
        bubN.position.set(headW.x + Math.sin(a) * 0.14, top + 0.05 + c * 0.55, headW.z + Math.cos(a) * 0.14);
        bubN.scale.setScalar((0.5 + (i % 2) * 0.35) * Math.sin(Math.min(1, c * 4) * Math.PI / 2) * (c > 0.85 ? (1 - c) / 0.15 : 1));
        bubN.rotation.set(a, a * 0.7, 0); bubN.updateMatrixWorld(true); emit(bubbles, bubN);
      }
    }
    emit('eyes' + eyes, head, IRIS[bit(19, IRIS.length)], face); emit('brow', browN, shade(hairC, 0.8)); emit('mouth' + mouth, head);
    if (whiskers === 'beard') emit('beard', head, hairC); else if (whiskers === 'stache') emit('stache', head, hairC);
    if (specs) emit('glasses', head);
    if (hat) { emit('hair' + hairStyle, head, opts.capColor != null ? opts.capColor : hairStyle === 3 ? shirt : shade(pants, 1.5)); if (!opts.bald) emit('under', head, hairC); }
    else if (!bald) emit('hair' + hairStyle, head, hairC);
    if (opts.apron) emit('apron', chest, typeof opts.apronColor === 'string' ? parseInt(opts.apronColor.slice(1), 16) : opts.apronColor != null ? opts.apronColor : 0x1b1b1b);
    const cuff = shade(shirt, light ? 0.82 : 1.25);
    for (const S of [L, Rt]) {
      emit(outfit === 3 ? 'upperArmStripe' : 'upperArm', S.up, shirt, shortSleeves ? skin : shirt, accent);
      emit('foreArm', S.el, shortSleeves ? skin : shirt, skin, shortSleeves ? skin : cuff);
      for (const n of [S.up, S.el, S.thigh, S.knee]) emit('cast:limb', n);
      emit('thigh', S.thigh, legs); emit('shin', S.knee, legs); emit('shoe', S.ankle, shoes);
    }
    Rt.hand.getWorldPosition(handW); L.hand.getWorldPosition(handLW); head.getWorldPosition(headW);
    return { hand: handW, handL: handLW, head: headW, sipping };
  }

  function begin() { frame++; for (const m of counts.keys()) counts.set(m, 0); }
  function end() {
    for (const [m, n] of counts) {
      m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
      const g = m.geometry.attributes; if (g.palB) { g.palB.needsUpdate = true; g.palC.needsUpdate = true; }
    }
    for (const [k, s] of mem) if (s.used !== frame) mem.delete(k);
  }
  function stats() {
    let calls = 0, tris = 0; for (const [m, n] of counts) if (n) { calls++; const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * n; }
    return { calls, tris };
  }
  return { put, begin, end, stats };
}
