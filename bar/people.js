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
 * THE LOOK (the owner, 2026-12-05: "Maybe we do 3d pixel characters so we can add a lot more detail? These just
 * look so clunky", then picked "This, but finer"). 3D pixel characters, built here in code from small cubes
 * (voxels, `U` across): nothing to load.
 *   Every part is a little voxel model (`Vox`): you set cubes, it joins the outside faces into one mesh.
 *   Nothing is a box (the owner, 2026-12-05: "I don't want them to have block heads. Or blocky bodies"): the head, the
 *   torso and the limbs are rounded forms sculpted out of the cubes, and hair and hats follow the head's curve.
 *   Detail is pixels: eyes with a white and an iris, brows, a nose that stands out, blush, beards with a gap for
 *   the mouth, glasses you see the eyes through, strands in the hair, collars, buttons, pockets, hoods, laces.
 *   A cube's colour is either fixed (a white eye, a brass buckle) or one of three colours the person brings
 *   (`slot` 1 to 3: say shirt, trim and skin), so one mesh dresses everyone. The shader picks the colour.
 *   The face changes by swapping pixels: eyes open, heavy, shut or happy; four mouths; brows that lift.
 *   Every head is the same size (the owner, 2026-12-03). The build and height are the body's.
 * The build, height, hair, skin, eyes and clothes come from the look, so no two are alike. */

/* the people are drawn in code, so they are ready at once (snap.js asks before it draws a portrait) */
export const peopleReady = () => true;

const U = 0.03;   // one voxel, in metres
/* THE MODELS are built once a page and shared: the room, the portraits (snap.js) and the pour view (pov.js) each
   draw their own people from the same geometry, so only the first pays for the sculpting. */
let MODELS = null;
function buildModels(THREE) {
  /* ---------------------------------------------------------------- voxels */
  const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
  const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const lin = new THREE.Color();
  /* A voxel model. A cube's colour is a hex number (fixed), or [slot, k]: the person's colour 1, 2 or 3, times k. */
  class Vox {
    constructor() { this.m = new Map(); }
    set(x, y, z, c) { const k = ((x + 64) << 14) | ((y + 64) << 7) | (z + 64); if (c === null) this.m.delete(k); else if (c !== undefined) this.m.set(k, c); return this; }
    has(x, y, z) { return this.m.has(((x + 64) << 14) | ((y + 64) << 7) | (z + 64)); }
    box(x0, y0, z0, x1, y1, z1, c) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) this.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c); return this; }
    /* the outside faces, with flat runs of one colour joined into big quads. `only`: just the faces that point this
       way (a face drawn on a head). `push`: lift them off the surface by this many voxels. */
    geo(ox, oy, oz, only, push = 0) {
      const P = [], N = [], Cl = [], Sl = [], soft = new Map();
      /* SOFT LIGHT: a corner's normal leans away from the cubes round it, so a rounded form shades as one smooth
         shape and its steps do not catch the light as stripes. The silhouette stays pixel. */
      const normal = (p, dx, dy, dz) => {
        if (only) return [dx, dy, dz];
        const k = ((p[0] + 64) << 14) | ((p[1] + 64) << 7) | (p[2] + 64); let n = soft.get(k);
        if (!n) {
          n = [0, 0, 0];
          for (let x = -2; x < 2; x++) for (let y = -2; y < 2; y++) for (let z = -2; z < 2; z++) if (this.has(p[0] + x, p[1] + y, p[2] + z)) { n[0] -= x + 0.5; n[1] -= y + 0.5; n[2] -= z + 0.5; }
          const l = Math.hypot(n[0], n[1], n[2]) || 1; n = [n[0] / l, n[1] / l, n[2] / l]; soft.set(k, n);
        }
        const m = [n[0] * 0.55 + dx * 0.45, n[1] * 0.55 + dy * 0.45, n[2] * 0.55 + dz * 0.45], l = Math.hypot(m[0], m[1], m[2]) || 1;
        return [m[0] / l, m[1] / l, m[2] / l];
      };
      for (const [dx, dy, dz] of DIRS) {
        if (only && (only[0] !== dx || only[1] !== dy || only[2] !== dz)) continue;
        const a = dx ? 0 : dy ? 1 : 2, b = (a + 1) % 3, c = (a + 2) % 3, layers = new Map();
        for (const [k, val] of this.m) {
          const p = [(k >> 14) - 64, ((k >> 7) & 127) - 64, (k & 127) - 64];
          if (this.has(p[0] + dx, p[1] + dy, p[2] + dz)) continue;
          let L = layers.get(p[a]); if (!L) layers.set(p[a], L = new Map());
          L.set(((p[b] + 64) << 7) | (p[c] + 64), val);
        }
        for (const [layer, L] of layers) {
          const done = new Set(), keyOf = (v) => v === undefined ? '' : typeof v === 'number' ? 'f' + v : v[0] + ':' + v[1], at2 = (u, v) => ((u + 64) << 7) | (v + 64);
          for (const [uv, val] of L) {
            if (done.has(uv)) continue;
            const u0 = (uv >> 7) - 64, v0 = (uv & 127) - 64, K = keyOf(val);
            let u1 = u0; while (!done.has(at2(u1 + 1, v0)) && keyOf(L.get(at2(u1 + 1, v0))) === K) u1++;
            let v1 = v0; grow: for (;;) { for (let u = u0; u <= u1; u++) if (done.has(at2(u, v1 + 1)) || keyOf(L.get(at2(u, v1 + 1))) !== K) break grow; v1++; }
            for (let u = u0; u <= u1; u++) for (let v = v0; v <= v1; v++) done.add(at2(u, v));
            const at = layer + (dx + dy + dz > 0 ? 1 : 0), q = [[u0, v0], [u1 + 1, v0], [u1 + 1, v1 + 1], [u0, v1 + 1]].map(([u, v]) => { const p = [0, 0, 0]; p[a] = at; p[b] = u; p[c] = v; return p; });
            if (dx + dy + dz < 0) q.reverse();
            const slot = typeof val === 'number' ? 0 : val[0];
            if (slot) lin.setScalar(val[1]); else lin.setHex(val);
            for (const i of [0, 1, 2, 0, 2, 3]) {
              P.push((q[i][0] - ox + dx * push) * U, (q[i][1] - oy + dy * push) * U, (q[i][2] - oz + dz * push) * U);
              N.push(...normal(q[i], dx, dy, dz)); Cl.push(lin.r, lin.g, lin.b); Sl.push(slot);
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
  const CREAM = 0xf2ede2, BRASS = 0xd8b24a, INK = 0x2a1c18, WHITE = 0xffffff;

  /* ---------------------------------------------------------------- shapes
     Nothing is a box (the owner, 2026-12-05: "I don't want them to have block heads. Or blocky bodies"). Every part is
     a rounded form sculpted out of the cubes: `sup` is a rounded solid (p 2 is a ball, higher is squarer). */
  const sup = (dx, dy, dz, a, b, c, p) => Math.pow(Math.abs(dx) / a, p) + Math.pow(Math.abs(dy) / b, p) + Math.pow(Math.abs(dz) / c, p) <= 1;
  const ball = (v, cx, cy, cz, rx, ry, rz, k) => { for (let x = Math.floor(cx - rx); x <= cx + rx; x++) for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let z = Math.floor(cz - rz); z <= cz + rz; z++) if (sup(x + 0.5 - cx, y + 0.5 - cy, z + 0.5 - cz, rx, ry, rz, 2)) v.set(x, y, z, typeof k === 'function' ? k(x, y, z) : k); return v; };
  /* a limb: a column with its corners off, so it reads round */
  const column = (v, x0, y0, z0, x1, y1, z1, c) => v.box(x0, y0, z0, x1, y1, z1, (x, y, z) => ((x === x0 || x === x1) && (z === z0 || z === z1)) ? undefined : typeof c === 'function' ? c(x, y, z) : c);

  /* ---------------------------------------------------------------- the head: 18 wide, 16 tall, 16 deep, rounded, with
     a jaw that narrows. +z is the face. `g` grows it (hair and hats sit in the gap between the head and a bigger one). */
  const HW = 18, HH = 16, HD = 16, HO = [HW / 2, 0, HD / 2], FRONT = [0, 0, 1];
  const inHead = (x, y, z, g = 0) => {
    const dx = x + 0.5 - 9, dy = y + 0.5 - 8, dz = z + 0.5 - 8, jaw = dy < -2 ? 1 + (dy + 2) * 0.04 : 1;
    return sup(dx, dy, dz, (9 + g) * jaw, 8 + g, (8 + g) * (dy < -2 ? 1 + (dy + 2) * 0.02 : 1), 2.8);
  };
  /* the face's surface at a pixel: the frontmost cube of the head there */
  const zs = (x, y) => { for (let z = HD; z >= 0; z--) if (inHead(x, y, z)) return z; return null; };
  const face = (v, x, y, c, out = 0) => { const z = zs(x, y); if (z != null) v.set(x, y, z + out, c); return v; };
  const faceBox = (v, x0, y0, x1, y1, c, out = 0) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) face(v, x, y, typeof c === 'function' ? c(x, y) : c, out); return v; };
  const headVox = () => {
    const v = new Vox();
    for (let x = -1; x <= HW; x++) for (let y = 0; y < HH; y++) for (let z = -1; z <= HD; z++) {
      if (inHead(x, y, z)) v.set(x, y, z, S1);
      else if (y >= 6 && y <= 8 && z >= 7 && z <= 8 && inHead(x, y, z, 1.3)) v.set(x, y, z, s1(0.92));   // ears
    }
    faceBox(v, 8, 5, 9, 6, s1(0.9), 1);   // a nose that stands out
    return v;
  };
  /* a face is pixels drawn on the front of the head. Each eye is 4 wide and 3 tall. */
  const EX = [3, 11];
  const eyes = (kind) => {
    const v = new Vox(), D = s1(0.5);
    for (const x of EX) {
      if (kind === 0) faceBox(v, x, 7, x + 3, 9, (X, Y) => (X === x || X === x + 3) ? WHITE : Y === 9 ? D : S1);
      if (kind === 1) faceBox(v, x, 7, x + 3, 9, (X, Y) => Y === 9 ? s2(0.78) : (X === x || X === x + 3) ? WHITE : Y === 8 ? D : S1);   // heavy lids
      if (kind === 2) faceBox(v, x, 8, x + 3, 8, INK);   // shut
      if (kind === 3) { face(v, x + 1, 9, INK); face(v, x + 2, 9, INK); face(v, x, 8, INK); face(v, x + 3, 8, INK); }   // happy
    }
    return v.geo(...HO, FRONT, 0.12);
  };
  const brows = () => { const v = new Vox(); for (const x of EX) faceBox(v, x, 11, x + 3, 11, S1); return v.geo(...HO, FRONT, 0.12); };
  const mouth = (kind) => {
    const v = new Vox(), M = 0x7a2a2a;
    if (kind === 0) { faceBox(v, 7, 2, 10, 2, M); face(v, 6, 3, M); face(v, 11, 3, M); }
    if (kind === 1) { faceBox(v, 6, 3, 11, 3, WHITE); faceBox(v, 7, 2, 10, 2, 0x8a2f2f); }
    if (kind === 2) faceBox(v, 8, 2, 9, 3, 0x5a1f1f);
    if (kind === 3) faceBox(v, 7, 2, 10, 2, M);
    return v.geo(...HO, FRONT, 0.12);
  };
  const cheeks = (big) => {
    const v = new Vox(), R = 0xf0705e;
    if (big) { faceBox(v, 2, 4, 5, 6, R); faceBox(v, 12, 4, 15, 6, R); faceBox(v, 8, 5, 9, 6, R, 1); } else { faceBox(v, 3, 5, 4, 6, R); faceBox(v, 13, 5, 14, 6, R); }
    return v.geo(...HO, FRONT, 0.1);
  };

  /* HAIR sits in the gap between the head and a slightly bigger head. `shell` fills it where the rule says there is
     hair: `back` and `side` are how far down it comes, `sideZ` where the side stops and the temple starts, `fr(x)`
     the line of the fringe. Below the jaw it hangs straight down. */
  const strand = (x, y, z) => s1(0.86 + hash(x >> 1, 3, z >> 1) * 0.24);
  const shell = (v, { back, side, sideZ = 8, temple = 12, fr, max = 99, thick = 1, keep, k = strand }) => {
    const g = thick + 0.35;
    for (let x = -thick - 1; x <= HW + thick; x++) for (let y = Math.min(back, side, 0); y <= HH + thick; y++) for (let z = -thick - 1; z <= HD + thick; z++) {
      const yc = Math.max(y, 4);
      if (y > max || inHead(x, yc, z) || !inHead(x, yc, z, g)) continue;
      const dz = z + 0.5 - 8, cx = Math.max(0, Math.min(HW - 1, x));
      const ok = dz > 4.5 ? y >= (typeof fr === 'function' ? fr(cx) : fr) : dz < -4.5 ? y >= back : y >= (z <= sideZ ? side : temple);
      if (ok && (!keep || keep(x, y, z))) v.set(x, y, z, k(x, y, z));
    }
    return v;
  };
  const beard = () => {
    const v = new Vox();
    shell(v, { back: 99, side: 0, sideZ: 99, fr: 0, max: 5, k: (x, y, z) => s1(0.86 + hash(x, y, z) * 0.24), keep: (x, y, z) => z >= 5 && !(z > 12 && x >= 6 && x <= 11 && y >= 2 && y <= 4) && !(y === 5 && z > 12 && x >= 5 && x <= 12) });
    return v.geo(...HO);
  };
  const stache = () => { const v = new Vox(), k = (x, y) => s1(0.86 + hash(x, y, 5) * 0.24); faceBox(v, 5, 4, 12, 4, k, 1); faceBox(v, 6, 5, 7, 5, k, 1); faceBox(v, 10, 5, 11, 5, k, 1); face(v, 4, 3, k(4, 3), 1); face(v, 13, 3, k(13, 3), 1); return v.geo(...HO); };
  const glasses = () => {
    const v = new Vox(), g = 0x1c1a1e;
    for (const x of EX) faceBox(v, x - 1, 6, x + 4, 10, (X, Y) => (X === x - 1 || X === x + 4 || Y === 6 || Y === 10) ? g : undefined, 1);
    faceBox(v, 8, 9, 9, 9, g, 1);
    shell(v, { back: 99, side: 9, sideZ: 99, fr: 99, max: 9, k: () => g, keep: (x, y, z) => z >= 8 });   // the arms, back to the ears
    return v.geo(...HO);
  };
  const hairGeo = (f) => { const v = new Vox(); f(v); return v.geo(...HO); };
  const curl = (x, y, z) => s1(0.8 + hash(x >> 1, y >> 1, z >> 1) * 0.36);
  const HAIR = [
    /* 0 short, a textured crop */ hairGeo(v => { shell(v, { back: 5, side: 9, fr: x => (x < 4 || x > 13) ? 11 : [5, 6, 10, 11].includes(x) ? 12 : 13 }); shell(v, { back: 14, side: 14, temple: 14, fr: 15, thick: 2, keep: (x, y, z) => hash(x >> 1, 9, z >> 1) > 0.45 }); }),
    /* 1 long, past the shoulders */ hairGeo(v => { shell(v, { back: -9, side: -7, sideZ: 6, temple: 12, fr: x => x <= 2 ? 3 : x <= 7 ? 12 : x <= 11 ? 13 : x <= 14 ? 12 : 3 }); shell(v, { back: -9, side: 99, temple: 99, fr: 99, thick: 2, max: 13 }); }),
    /* 2 a bun */ hairGeo(v => { shell(v, { back: 6, side: 10, fr: 13 }); ball(v, 9, 19, 4.5, 3.6, 3.4, 3.6, strand); }),
    /* 3 a cap, brim forward */ hairGeo(v => {
      shell(v, { back: 12, side: 12, temple: 12, fr: 12, k: () => S1 }); ball(v, 9, 17.6, 8, 1.2, 0.9, 1.2, s1(0.75));
      for (let x = 0; x < HW; x++) for (let z = 11; z <= 23; z++) if (!inHead(x, 12, z, 1.35) && sup(x + 0.5 - 9, 0, z + 0.5 - 9, 8.6, 1, 14, 2)) v.set(x, 12, z, s1(0.78));
      for (let x = 6; x <= 11; x++) for (let y = 13; y <= 15; y++) for (let z = HD + 1; z >= 8; z--) if (v.has(x, y, z)) { v.set(x, y, z, y === 15 ? WHITE : (x === 8 || x === 9) ? 0xf0a020 : CREAM); break; }
    }),
    /* 4 buzzed, close to the head */ hairGeo(v => shell(v, { back: 7, side: 11, temple: 13, fr: 14, k: (x, y, z) => s1(0.9 + hash(x, y, z) * 0.14) })),
    /* 5 curly: a cloud of curls */ hairGeo(v => { shell(v, { back: 5, side: 8, temple: 11, fr: 12, k: curl }); shell(v, { back: 5, side: 8, temple: 11, fr: 13, thick: 2, k: curl, keep: (x, y, z) => hash(x >> 1, y >> 1, z >> 1) > 0.38 }); }),
    /* 6 a quiff, swept up */ hairGeo(v => { shell(v, { back: 5, side: 9, fr: 13 }); ball(v, 9, 17, 11.5, 6, 2.6, 5.5, strand); ball(v, 9, 18.5, 14, 4.5, 2.4, 3.6, strand); }),
    /* 7 a bob with a fringe */ hairGeo(v => { shell(v, { back: 1, side: 1, sideZ: 11, temple: 12, fr: 12 }); shell(v, { back: 1, side: 1, sideZ: 11, temple: 99, fr: 99, max: 4, thick: 2 }); }),
    /* 8 a ponytail */ hairGeo(v => { shell(v, { back: 6, side: 10, fr: x => x < 8 ? 13 : 12 }); ball(v, 9, 11.5, -1.5, 2, 2, 1.6, s1(0.6)); ball(v, 9, 5, -3.5, 2.4, 6.5, 1.8, strand); }),
    /* 9 a side part with a swoop */ hairGeo(v => { shell(v, { back: 5, side: 9, fr: x => x < 5 ? 10 : x < 9 ? 11 : x < 13 ? 12 : 13 }); shell(v, { back: 13, side: 13, temple: 13, fr: 12, thick: 2, keep: (x) => x <= 9 }); }),
    /* 10 an afro */ hairGeo(v => { for (let x = -5; x < HW + 5; x++) for (let y = 3; y < HH + 8; y++) for (let z = -6; z < HD + 3; z++) { if (inHead(x, y, z) || (z + 0.5 - 8 > 4.5 && y < 12)) continue; if (sup(x + 0.5 - 9, y + 0.5 - 10.5, z + 0.5 - 7, 13, 12.5, 13, 2)) v.set(x, y, z, curl(x, y, z)); } }),
    /* 11 a beanie with a turn-up and a bobble */ hairGeo(v => {
      shell(v, { back: 11, side: 11, temple: 11, fr: 12, k: () => S1 });
      shell(v, { back: 11, side: 11, temple: 11, fr: 12, max: 12, thick: 2, k: (x, y, z) => s1((x + z) % 2 ? 1.28 : 1.1) });
      ball(v, 9, 18.6, 8, 2.4, 2.4, 2.4, s1(1.4));
    }),
    /* 12 shaved */ null,
  ];
  /* the hair that shows under a hat */
  const UNDER = hairGeo(v => shell(v, { back: 5, side: 8, temple: 99, fr: 99, max: 11 }));
  const HATS = new Set([3, 11]), SOFT = new Set([1, 2, 7, 8]);   // a hat takes the outfit's colour; these styles go without a beard

  /* ---------------------------------------------------------------- the body. The torso is 12 wide, 17 tall and 7 deep,
     round in section, wider at the chest than the waist, with shoulders that slope to the neck. */
  const TW = 12, TH = 17, TD = 7, TO = [TW / 2, 0, TD / 2];
  const inTorso = (x, y, z, g = 0) => {
    if (y < 0 || y >= TH) return false;
    const a = (y > 14 ? 6 - (y - 14) * 0.4 : 5.3 + Math.min(1, y / 9) * 0.7) + g, c = (y > 14 ? 3.5 - (y - 14) * 0.4 : 3.5) + g;
    return Math.pow(Math.abs(x + 0.5 - 6) / a, 2.6) + Math.pow(Math.abs(z + 0.5 - 3.5) / c, 2.6) <= 1;
  };
  const zt = (x, y) => { for (let z = TD; z >= 0; z--) if (inTorso(x, y, z)) return z; return null; };
  const zb = (x, y) => { for (let z = -1; z <= TD; z++) if (inTorso(x, y, z)) return z; return null; };
  /* colours: 1 the shirt, 2 its second colour, 3 skin */
  const torso = (kind) => {
    const v = new Vox(), tucked = kind !== 2 && kind !== 6;
    for (let x = 0; x < TW; x++) for (let y = 0; y < TH; y++) for (let z = 0; z < TD; z++) if (inTorso(x, y, z)) v.set(x, y, z,
      (y === 0 && tucked) ? INK : kind === 3 ? ((y >> 1) % 2 ? S1 : S2) : kind === 5 ? ((x % 4 === 1 && y % 4 === 2) ? s1(0.5) : (x % 4 === 1 || y % 4 === 2) ? S2 : S1) : S1);
    column(v, 4, TH, 2, 7, TH, 5, [3, 0.94]);   // the neck
    /* F paints the front of the shirt, B the back, R a ring all the way round */
    const F = (x0, y0, x1, y1, c, out = 0) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { const z = zt(x, y); if (z != null) v.set(x, y, z + out, c); } };
    const B = (x0, y0, x1, y1, c, out = 0) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { const z = zb(x, y); if (z != null) v.set(x, y, z - out, c); } };
    const R = (y0, y1, c) => { for (let x = 0; x < TW; x++) for (let y = y0; y <= y1; y++) for (let z = 0; z < TD; z++) if (inTorso(x, y, z)) v.set(x, y, z, c); };
    if (tucked) F(5, 0, 6, 0, BRASS);   // a belt and its buckle
    if (kind === 0 || kind === 3) { F(4, 16, 7, 16, S3); F(3, 16, 3, 16, s1(0.8)); F(8, 16, 8, 16, s1(0.8)); F(4, 15, 7, 15, s1(0.8)); if (kind === 0) { F(8, 12, 9, 12, s1(0.8)); R(1, 1, s1(0.9)); } }
    if (kind === 1 || kind === 5) {
      F(5, 16, 6, 16, S3); F(3, 15, 4, 16, s1(1.25)); F(7, 15, 8, 16, s1(1.25)); F(5, 1, 6, 15, s1(0.88));
      for (const y of [3, 6, 9, 12]) F(5, y, 6, y, CREAM);
      if (kind === 1) { F(8, 10, 9, 12, s1(0.88)); F(8, 12, 9, 12, s1(1.2)); }
    }
    if (kind === 2) {
      R(0, 1, s1(0.8)); F(5, 16, 6, 16, S3); F(4, 12, 4, 15, WHITE); F(7, 12, 7, 15, WHITE); F(2, 2, 9, 5, s1(0.86)); F(2, 3, 2, 4, s1(0.6)); F(9, 3, 9, 4, s1(0.6));
      B(1, 11, 10, 16, s1(0.86), 1); B(2, 12, 9, 15, s1(0.86), 2);   // the hood, down the back
    }
    if (kind === 4) {
      F(4, 1, 7, 16, S2); F(5, 16, 6, 16, S3); F(3, 12, 3, 16, s1(0.7)); F(8, 12, 8, 16, s1(0.7)); F(4, 14, 4, 16, s1(0.7)); F(7, 14, 7, 16, s1(0.7));
      F(3, 1, 3, 11, 0xb8b8b8); F(8, 1, 8, 11, 0xb8b8b8); F(1, 5, 2, 5, s1(0.7)); F(9, 5, 10, 5, s1(0.7)); F(9, 13, 9, 13, BRASS);
    }
    if (kind === 6) {
      R(0, 1, S2); F(4, 16, 7, 16, S3); F(3, 16, 3, 16, S2); F(8, 16, 8, 16, S2); F(4, 15, 7, 15, S2);
      ['11111', '00011', '00110', '00110', '01100', '01100', '01100'].forEach((r, i) => [...r].forEach((b, j) => { if (b === '1') F(3 + j, 12 - i, 3 + j, 12 - i, WHITE); }));
      ['111', '001', '010', '010', '010'].forEach((r, i) => [...r].forEach((b, j) => { if (b === '1') B(7 - j, 13 - i, 7 - j, 13 - i, WHITE); }));
    }
    if (kind === 7) {
      R(1, 5, S2); F(4, 16, 7, 16, S3); F(3, 16, 3, 16, s1(0.8)); F(8, 16, 8, 16, s1(0.8));
      F(3, 6, 8, 12, S2); F(5, 8, 6, 10, s2(0.8)); F(5, 10, 6, 10, s2(1.25)); F(3, 13, 3, 16, S2); F(8, 13, 8, 16, S2); F(3, 12, 3, 12, BRASS); F(8, 12, 8, 12, BRASS);
      B(3, 6, 3, 16, S2); B(8, 6, 8, 16, S2); F(1, 3, 2, 3, s2(0.8)); F(9, 3, 10, 3, s2(0.8));
    }
    return v.geo(...TO);
  };
  /* the apron wraps the front: a skirt, a bib, a pocket, straps and a tie round the waist */
  const apron = () => {
    const v = new Vox(), at = (x, y, c) => { const z = zt(x, Math.max(0, y)); if (z != null) v.set(x, y, z + 1, c); };
    for (let x = 1; x <= 10; x++) for (let y = -4; y <= 9; y++) at(x, y, S1);
    for (let x = 3; x <= 8; x++) for (let y = 10; y <= 14; y++) at(x, y, S1);
    for (let x = 4; x <= 7; x++) { at(x, 6, s1(1.5)); at(x, 2, s1(1.25)); } for (let y = 2; y <= 5; y++) { at(4, y, s1(1.25)); at(7, y, s1(1.25)); }
    for (const x of [3, 8]) for (const y of [15, 16]) at(x, y, s1(1.4));
    for (let x = -1; x <= TW; x++) for (let z = -1; z <= TD; z++) if (!inTorso(x, 9, z) && inTorso(x, 9, z, 1.3) && !v.has(x, 9, z)) v.set(x, 9, z, s1(1.4));
    at(5, 11, 0xffc94a); at(6, 11, 0xffc94a); at(5, 12, 0xffc94a); at(6, 12, 0xffc94a);   // a pin
    return v.geo(...TO);
  };
  const pelvis = () => { const v = new Vox(); for (let x = 0; x < TW; x++) for (let y = -2; y <= 0; y++) for (let z = 0; z < TD; z++) if (inTorso(x, 0, z)) v.set(x, y, z, S1); for (const x of [2, 9]) for (const y of [-1, 0]) v.set(x, y, zt(x, 0), s1(0.75)); return v.geo(TW / 2, 1, TD / 2); };
  /* LIMBS are round and they taper (the owner, 2026-12-05: "Round the limbs a bit more"). `tube` stacks discs down a
     limb, each with its own radius: a soft cap over the shoulder, a forearm that narrows to the wrist, a round hand,
     a calf that narrows to the ankle. A limb is centred on a cube, so its discs come out round: 1.5 is 3 across,
     2 is a 5 across diamond, 2.5 is 5 across with the corners off. */
  const tube = (v, y0, y1, r, c) => { for (let y = y0; y <= y1; y++) { const R = typeof r === 'function' ? r(y) : r; for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (x * x + z * z <= R * R) v.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c); } return v; };
  /* the upper arm. Colours: 1 the sleeve, 2 the arm below it (the sleeve again, or skin), 3 the stripe */
  const upperArm = (striped) => { const v = new Vox(); tube(v, -8, 1, y => y === 1 ? 1.5 : y >= -1 ? 2.5 : 2, (x, y) => y <= -5 ? S2 : striped ? ((1 - y) >> 1) % 2 ? S3 : S1 : y === -4 ? s1(0.86) : S1); return v.geo(0.5, 0, 0.5); };
  /* the forearm and the hand. Colours: 1 the sleeve (or skin), 2 skin, 3 the cuff */
  const foreArm = () => { const v = new Vox(); tube(v, -6, 0, y => y >= -3 ? 2 : 1.5, (x, y) => y === -6 ? S3 : S1); tube(v, -9, -7, y => y === -9 ? 1.5 : 2, S2); return v.geo(0.5, 0, 0.5); };
  const thigh = () => { const v = new Vox(); tube(v, -9, 0, 2.5, (x, y, z) => (z === 2 && x === 0 && y < -1) ? s1(0.92) : S1); return v.geo(0.5, 0, 0.5); };
  const shin = () => { const v = new Vox(); tube(v, -8, 0, y => y >= -4 ? 2.5 : 2, (x, y) => y === -8 ? s1(1.3) : S1); return v.geo(0.5, 0, 0.5); };
  const shoe = () => {
    const v = new Vox(), inShoe = (x, z, g = 0) => sup(x, 0, z - 1, 2.6 + g, 1, 4.3 + g, 2.4);
    for (let x = -3; x <= 3; x++) for (let z = -4; z <= 6; z++) {
      if (inShoe(x, z)) { v.set(x, -4, z, CREAM); v.set(x, -3, z, z >= 3 ? s1(1.2) : S1); }
      if (inShoe(x, z, -0.5)) v.set(x, -2, z, z >= 3 ? s1(1.2) : S1);
      if (inShoe(x, z, -0.5) && z <= 2) v.set(x, -1, z, (z >= 0 && Math.abs(x) <= 1) ? WHITE : S1);
    }
    return v.geo(0.5, 0, 0.5);
  };

  const G = {
    head: headVox().geo(...HO), eyes: [0, 1, 2, 3].map(eyes), brow: brows(), mouths: [0, 1, 2, 3].map(mouth), cheeks: cheeks(false), cheeksBig: cheeks(true),
    beard: beard(), stache: stache(), glasses: glasses(), torsos: [0, 1, 2, 3, 4, 5, 6, 7].map(torso), apron: apron(), pelvis: pelvis(),
    upperArm: upperArm(false), upperArmStripe: upperArm(true), foreArm: foreArm(), thigh: thigh(), shin: shin(), shoe: shoe(),
  };

  return { G, HAIR, UNDER, HATS, SOFT, HH, TH, CREAM };
}

export function createPeople(THREE, scene, opt) {
  const { W, Zof, C, MAXF } = opt;
  const TAU = Math.PI * 2;
  const { G, HAIR, UNDER, HATS, SOFT, HH, TH, CREAM } = MODELS || (MODELS = buildModels(THREE));

  /* ---------------------------------------------------------------- the instanced parts */
  /* ONE MATERIAL dresses everyone: a vertex says which of the person's three colours it takes (`slot`), and the
     instance brings them (its colour, `palB`, `palC`). Slot 0 keeps the vertex's own colour. */
  const voxMat = (o) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.92, envMapIntensity: 0.45, vertexColors: true, ...o });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float slot;\nattribute vec3 palB;\nattribute vec3 palC;')
        .replace('#include <color_vertex>', 'vColor = color * (slot < 0.5 ? vec3(1.0) : slot < 1.5 ? instanceColor : slot < 2.5 ? palB : palC);');
    };
    m.customProgramCacheKey = () => 'vox'; return m;
  };
  const SOLID = voxMat(), white = new THREE.Color(0xffffff);
  const part = (shared, n, shadow = true, m = SOLID) => {
    const geo = new THREE.BufferGeometry(); for (const k in shared.attributes) geo.setAttribute(k, shared.attributes[k]);   // the shape is shared, the colours are this crowd's
    const x = new THREE.InstancedMesh(geo, m, n); x.castShadow = shadow; x.count = 0; x.frustumCulled = false;
    x.setColorAt(0, white);
    geo.setAttribute('palB', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('palC', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
    scene.add(x); return x;
  };
  const blush = voxMat({ transparent: true, opacity: 0.5, depthWrite: false });
  const P = {
    pelvis: part(G.pelvis, MAXF), head: part(G.head, MAXF), brow: part(G.brow, MAXF, false),
    cheeks: part(G.cheeks, MAXF, false, blush), cheeksBig: part(G.cheeksBig, MAXF, false, blush),
    beard: part(G.beard, MAXF, false), stache: part(G.stache, MAXF, false), glasses: part(G.glasses, MAXF, false), under: part(UNDER, MAXF, false),
    upperArm: part(G.upperArm, MAXF * 2), upperArmStripe: part(G.upperArmStripe, MAXF * 2), foreArm: part(G.foreArm, MAXF * 2),
    thigh: part(G.thigh, MAXF * 2), shin: part(G.shin, MAXF * 2), shoe: part(G.shoe, MAXF * 2), apron: part(G.apron, 12),
  };
  const eyeParts = G.eyes.map(g => part(g, MAXF, false)), mouthParts = G.mouths.map(g => part(g, MAXF, false));
  const torsoParts = G.torsos.map(g => part(g, MAXF)), hairParts = HAIR.map(g => g && part(g, MAXF));
  /* the bubbles that pop over a drunk head */
  const bubbles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0.85, depthWrite: false }), MAXF * 4);
  bubbles.count = 0; bubbles.frustumCulled = false; scene.add(bubbles);
  const bubN = new THREE.Object3D();
  const counts = new Map(); [...Object.values(P), ...eyeParts, ...mouthParts, ...torsoParts, ...hairParts, bubbles].forEach(m => m && counts.set(m, 0));
  const col = new THREE.Color();
  /* draw one part at a joint, in the person's colours */
  function emit(mesh, node, c1, c2, c3) {
    const i = counts.get(mesh); if (i >= mesh.instanceMatrix.count) return;
    mesh.setMatrixAt(i, node.matrixWorld);
    if (mesh !== bubbles) {
      mesh.setColorAt(i, col.setHex(c1 != null ? c1 : 0xffffff));
      const g = mesh.geometry.attributes;
      if (c2 != null) { col.setHex(c2); g.palB.setXYZ(i, col.r, col.g, col.b); }
      if (c3 != null) { col.setHex(c3); g.palC.setXYZ(i, col.r, col.g, col.b); }
    }
    counts.set(mesh, i + 1);
  }
  /* a colour, darker or lighter */
  const shade = (hex, k) => { const r = Math.min(255, ((hex >> 16) & 255) * k) | 0, g = Math.min(255, ((hex >> 8) & 255) * k) | 0, b = Math.min(255, (hex & 255) * k) | 0; return (r << 16) | (g << 8) | b; };
  const lum = (hex) => (((hex >> 16) & 255) * 0.3 + ((hex >> 8) & 255) * 0.59 + (hex & 255) * 0.11) / 255;
  const FLUSH = new THREE.Color(0xe2553f);
  const EYES = [0x5a3a22, 0x3d6fb0, 0x4f8a4a, 0x8a6a3a, 0x3a2418, 0x6a7a8a, 0x5a3a22, 0x3a2418];
  /* the outfits: 0 a tee, 1 a collared shirt, 2 a hoodie, 3 stripes, 4 an open jacket, 5 a check shirt, 6 a jersey, 7 overalls */
  const PATTERN = { plain: 0, collar: 1, check: 5, stripes: 3 }, LONG = new Set([2, 4, 5]), SHORT = new Set([3, 6]);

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
  const HIP_Y = 0.64, THIGH = 9 * U, SHIN = 8 * U, UPPER = 7 * U, FORE = 6 * U;
  spine.position.y = U; neck.position.y = (TH + 1) * U;
  for (const S of [L, Rt]) {
    S.sh.position.set(S.s * 8.5 * U, (TH - 2) * U, 0); S.el.position.y = -UPPER; S.hand.position.y = -FORE - 2 * U;
    S.hip.position.set(S.s * 3.5 * U, -0.01, 0); S.knee.position.y = -THIGH; S.ankle.position.y = -SHIN;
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
    const shoes = pick(C.shoes || [0x1a1a1a, 0x3a2a1c, 0xe8e4dc, 0x5a1a1a, 0xc23b3b, 0x2f5fa8], 25);
    const bald = opts.bald || hairStyle === 12, hat = HATS.has(hairStyle);
    const outfit = opts.pattern != null ? (PATTERN[opts.pattern] || 0) : bit(5, 8);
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
    const accent = outfit === 3 ? (light ? shade(shirt, 0.55) : CREAM) : outfit === 4 ? (bit(7, 2) ? CREAM : 0x2a2a30) : outfit === 5 ? shade(shirt, 0.68) : outfit === 6 ? (light ? shade(shirt, 0.5) : 0xf2c94c) : outfit === 7 ? legs : shade(shirt, light ? 0.82 : 1.25);
    emit(P.pelvis, pelvisN, legs); emit(torsoParts[outfit], chest, shirt, accent, skin);
    /* a face that goes red with the drink, and bubbles over the head */
    const face = drunk > 0.15 ? col.setHex(skin).lerp(FLUSH, drunk * 0.38).getHex() : skin;
    emit(P.head, head, face); emit(drunk >= 0.45 ? P.cheeksBig : P.cheeks, head);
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
    emit(eyeParts[eyes], head, EYES[bit(19, EYES.length)], face); emit(P.brow, browN, shade(hairC, 0.8)); emit(mouthParts[mouth], head);
    if (whiskers === 'beard') emit(P.beard, head, hairC); else if (whiskers === 'stache') emit(P.stache, head, hairC);
    if (specs) emit(P.glasses, head);
    if (hat) { emit(hairParts[hairStyle], head, opts.capColor != null ? opts.capColor : hairStyle === 3 ? shirt : shade(pants, 1.5)); if (!opts.bald) emit(P.under, head, hairC); }
    else if (!bald) emit(hairParts[hairStyle], head, hairC);
    if (opts.apron) emit(P.apron, chest, typeof opts.apronColor === 'string' ? parseInt(opts.apronColor.slice(1), 16) : opts.apronColor != null ? opts.apronColor : 0x1b1b1b);
    const cuff = shade(shirt, light ? 0.82 : 1.25);
    for (const S of [L, Rt]) {
      emit(outfit === 3 ? P.upperArmStripe : P.upperArm, S.up, shirt, shortSleeves ? skin : shirt, accent);
      emit(P.foreArm, S.el, shortSleeves ? skin : shirt, skin, shortSleeves ? skin : cuff);
      emit(P.thigh, S.thigh, legs); emit(P.shin, S.knee, legs); emit(P.shoe, S.ankle, shoes);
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
