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
 * THE LOOK: smooth rounded bodies with the detail painted on in pixels (the owner, 2026-12-07, after the characters
 * built from cubes: "Let's try smooth maybe that will look good"). Built here in code: nothing to load.
 *   THE SHAPES are smooth. Every part is a `loft`: rings stacked up an axis, each its own size and roundness, with
 *   smooth normals. The torso has hips, a waist, a chest and sloping shoulders. Limbs swell and taper. The head is
 *   round with a jaw. Hair is a cap that swells off the head from its hairline (`hairCap`). Nothing is a box.
 *   THE DETAIL is pixel art, painted in code onto a small texture a part (`Tex`), and shown with hard pixel edges.
 *   A pixel is either a fixed colour (a white eye, a brass buckle) or one of three colours the person brings
 *   (`slot` 1 to 3: say shirt, trim and skin) times a shade, so one texture dresses everyone. The shader picks.
 *   That is what makes a new look cheap: a new shirt, face or print is a few painted pixels, never a new shape.
 *   The face changes by swapping a painted layer that floats just off the head: eyes open, heavy, shut or happy;
 *   four mouths; brows that lift; blush; a beard, a moustache, glasses.
 *   Every head is the same size (the owner, 2026-12-03). The build and height are the body's.
 * The build, height, hair, skin, eyes and clothes come from the look, so no two are alike. */

/* the people are drawn in code, so they are ready at once (snap.js asks before it draws a portrait) */
export const peopleReady = () => true;

const U = 0.02;   // the unit every part is measured in (and about one painted pixel), in metres
const HH = 24, TH = 26, CREAM = 0xf2ede2;
/* THE PARTS are made once a page, each the first time someone needs it, and shared: the room, the portraits
   (snap.js) and the pour view (pov.js) draw their own people from the same shapes and textures. */
let MAKERS = null; const GEO = new Map();
function makers(THREE) {
  const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
  const sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const mixk = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
  const TAU = Math.PI * 2, DEG = Math.PI / 180;
  /* a line through points [[x, y], ...], read at x */
  const pl = (pts) => (x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return pts[pts.length - 1][1]; };

  /* ---------------------------------------------------------------- pixels
     A small texture, painted in code. A pixel is a hex number (a fixed colour), [slot, k] (the person's colour 1, 2
     or 3, times k), or null (clear). The alpha channel carries which: 0 clear, 64/128/192 a slot, 255 fixed. */
  class Tex {
    constructor(w, h, c) { this.w = w; this.h = h; this.d = new Uint8Array(w * h * 4); if (c !== undefined) this.box(0, 0, w - 1, h - 1, c); }
    set(x, y, c) {
      if (y < 0 || y >= this.h || c === undefined) return this;
      x = ((x % this.w) + this.w) % this.w; const i = (y * this.w + x) * 4, d = this.d;
      if (c === null) d[i + 3] = 0;
      else if (typeof c === 'number') { d[i] = (c >> 16) & 255; d[i + 1] = (c >> 8) & 255; d[i + 2] = c & 255; d[i + 3] = 255; }
      else { d[i] = d[i + 1] = d[i + 2] = Math.min(255, Math.round(c[1] * 127.5)); d[i + 3] = c[0] * 64; }
      return this;
    }
    box(x0, y0, x1, y1, c) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) this.set(x, y, typeof c === 'function' ? c(x, y) : c); return this; }
    tex() { const t = new THREE.DataTexture(this.d, this.w, this.h, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; return t; }
  }
  const S1 = [1, 1], S2 = [2, 1], S3 = [3, 1], s1 = (k) => [1, k], s2 = (k) => [2, k];
  const BRASS = 0xd8b24a, INK = 0x2a1c18, WHITE = 0xffffff;
  const solid = (c) => new Tex(2, 2, c);

  /* ---------------------------------------------------------------- shapes
     `Geo` gathers smooth surfaces into one mesh. A surface is a grid of points: f(i, j) gives a point (in units), its
     place on the texture, and which way is out. Normals come from the grid, so the surface shades smooth. */
  class Geo {
    constructor() { this.P = []; this.N = []; this.T = []; this.I = []; this.M = []; }
    grid(cols, rows, wrap, f) {
      const pts = [], base = this.P.length / 3, at = (i, j) => pts[j * (cols + 1) + i];
      for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) pts.push(f(i, j));
      const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const ns = [];
      for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
        const iA = wrap ? (i + cols - 1) % cols : Math.max(0, i - 1), iB = wrap ? (i + 1) % cols : Math.min(cols, i + 1);
        let n = cross(sub(at(iB, j).p, at(iA, j).p), sub(at(i, Math.min(rows, j + 1)).p, at(i, Math.max(0, j - 1)).p));
        const o = at(i, j).o; if (at(i, j).n) n = at(i, j).n; let l = Math.hypot(n[0], n[1], n[2]);
        if (l < 1e-6) { n = o; l = Math.hypot(n[0], n[1], n[2]) || 1; } else if (dot(n, o) < 0) l = -l;
        ns.push([n[0] / l, n[1] / l, n[2] / l]);
      }
      pts.forEach((q, k) => { this.P.push(q.p[0] * U, q.p[1] * U, q.p[2] * U); const m = q.m || q.p; this.M.push((m[0] - q.p[0]) * U, (m[1] - q.p[1]) * U, (m[2] - q.p[2]) * U); this.N.push(...ns[k]); this.T.push(q.uv[0], q.uv[1]); });
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1;
        for (const [x, y, z] of [[a, b, d], [a, d, c]]) {
          const fn = cross(sub(pts[y].p, pts[x].p), sub(pts[z].p, pts[x].p)); if (Math.hypot(fn[0], fn[1], fn[2]) < 1e-9) continue;
          const vn = [ns[x][0] + ns[y][0] + ns[z][0], ns[x][1] + ns[y][1] + ns[z][1], ns[x][2] + ns[y][2] + ns[z][2]];
          if (dot(fn, vn) >= 0) this.I.push(base + x, base + y, base + z); else this.I.push(base + x, base + z, base + y);
        }
      }
      return this;
    }
    /* RINGS STACKED UP AN AXIS: each ring is { y, rx, rz, cx, cz, p } (p 2 is round, higher is squarer). The texture
       wraps once round (its middle is the front, +z) and runs v0 to v1 up the stack. The ends are closed. */
    loft(rings, seg, v0, v1, open) {
      const y0 = rings[0].y, y1 = rings[rings.length - 1].y, mid = (y0 + y1) / 2;
      const shut = (r) => ({ ...r, rx: 0, rz: 0, f: r.f && { ...r.f, rx: 0, rz: 0 } });
      const R = open ? rings : [shut(rings[0]), ...rings, shut(rings[rings.length - 1])];
      return this.grid(seg, R.length - 1, true, (i, j) => {
        const r = R[j], a = (i / seg - 0.5) * TAU, p = r.p || 2, s = Math.sin(a), c = Math.cos(a);
        const sx = Math.sign(s) * Math.pow(Math.abs(s), 2 / p), cz = Math.sign(c) * Math.pow(Math.abs(c), 2 / p);
        const end = !open && (j === 0 || j === R.length - 1);
        const f = r.f;
        return { n: r.rim && !end ? [sx * (r.rz || 1), 0, cz * (r.rx || 1)] : null, p: [(r.cx || 0) + r.rx * sx, r.y, (r.cz || 0) + r.rz * cz], m: f && [(r.cx || 0) + f.rx * sx, r.y, (f.cz != null ? f.cz : r.cz || 0) + f.rz * cz], uv: [i / seg, v0 + (v1 - v0) * (r.y - y0) / (y1 - y0 || 1)], o: end ? [0, j ? 1 : -1, 0] : [sx * (r.rz || 1), (r.y - mid) * 0.15, cz * (r.rx || 1)] };
      });
    }
    /* a ball, painted with one pixel of the texture */
    ball(cx, cy, cz, rx, ry, rz, uv, seg = 10) {
      return this.grid(seg, seg >> 1, true, (i, j) => { const a = i / seg * TAU, b = (j / (seg >> 1) - 0.5) * Math.PI, d = [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)]; return { p: [cx + rx * d[0], cy + ry * d[1], cz + rz * d[2]], uv, o: d }; });
    }
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.T, 2)); g.setAttribute('bulge', new THREE.Float32BufferAttribute(this.M, 3)); g.setIndex(this.I); return g;
    }
  }
  const part = (geo, tex, o) => ({ geo: geo.geo(), tex: tex.tex(), px: tex, ...o });
  /* A SHEET: parts that share one shape (every torso, every face layer) with their paintings stacked in one texture, the
     first at the bottom. So a room where everyone is dressed differently draws all its torsos in one go. */
  const sheet = (names) => {
    const all = names.map(n => M[n]()), t = new Tex(all[0].px.w, all[0].px.h * all.length);
    all.forEach((q, i) => { if (q.px.w !== t.w || q.px.h * all.length !== t.h) throw new Error('a sheet needs one size: ' + names[i]); t.d.set(q.px.d, i * q.px.d.length); q.tex.dispose(); });
    return { geo: all[0].geo, tex: t.tex(), cells: all.length };
  };

  /* ---------------------------------------------------------------- the head: 26 wide, 24 tall, 24 deep, round, with
     a jaw that narrows. Its texture is 96 pixels round and 24 up, so a pixel is about one unit. The face is the
     middle 26 columns: `fx` puts an old face column (0 to 25) on it. */
  const HP = 2.3, FW = 96, fx = (x) => 35 + x;
  const headR = (y) => { const t = Math.abs(y - 12) / 12, s = Math.pow(Math.max(0, 1 - Math.pow(t, 2.6)), 1 / 2.6), j = y < 9 ? y - 9 : 0; return [13 * s * (1 + j * 0.03), 12 * s * (1 + j * 0.015)]; };
  const headPt = (a, y, yr = y) => { const [rx, rz] = headR(Math.max(0, Math.min(24, yr))), s = Math.sin(a), c = Math.cos(a); return [rx * Math.sign(s) * Math.pow(Math.abs(s), 2 / HP), y, rz * Math.sign(c) * Math.pow(Math.abs(c), 2 / HP)]; };
  const headOut = (q) => { const d = [q[0], (q[1] - 12) * (q[1] < 8 ? 0 : 1), q[2]], l = Math.hypot(d[0], d[1], d[2]) || 1; return [d[0] / l, d[1] / l, d[2] / l]; };
  const HEAD_YS = Array.from({ length: 13 }, (_, k) => 12 - 12 * Math.cos(Math.PI * k / 12));
  /* a patch of the head's surface, lifted off it: what a painted face layer is drawn on */
  const headPatch = (deg, y0, y1, off, seg = 12, rows = 6) => new Geo().grid(seg, rows, false, (i, j) => {
    const a = (i / seg * 2 - 1) * deg * DEG, y = y0 + (y1 - y0) * j / rows, q = headPt(a, y), o = headOut(q);
    return { p: [q[0] + o[0] * off, q[1] + o[1] * off, q[2] + o[2] * off], uv: [a / TAU + 0.5, y / HH], o };
  });
  const face = (t, x, y, c) => t.set(fx(x), y, c);
  const faceBox = (t, x0, y0, x1, y1, c) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) face(t, x, y, typeof c === 'function' ? c(x, y) : c); return t; };
  /* pixels from rows of letters, top row first. `mirror` draws it again on the other side of the face. */
  const stamp = (t, x, yTop, rows, ink, mirror) => { rows.forEach((r, i) => [...r].forEach((ch, j) => { const c = ink[ch]; if (c === undefined) return; face(t, x + j, yTop - i, c); if (mirror) face(t, 25 - (x + j), yTop - i, c); })); return t; };
  const layer = () => new Tex(FW, HH);
  const head = () => {
    const g = new Geo().loft(HEAD_YS.slice(1, -1).map(y => { const [rx, rz] = headR(y); return { y, rx, rz, p: HP }; }), 24, HEAD_YS[1] / HH, HEAD_YS[11] / HH);
    for (const s of [-1, 1]) g.ball(s * 12.6, 11, 0.5, 1.7, 2.5, 1.9, [0.02, 0.5], 8);   // ears
    const t = new Tex(FW, HH, S1); t.box(0, 20, FW - 1, HH - 1, s1(0.93)); t.box(0, 0, FW - 1, 0, s1(0.9)); faceBox(t, 12, 6, 13, 7, s1(0.9));   // a little shade under the hair and the chin
    face(t, 12, 5, s1(0.82)); face(t, 13, 5, s1(0.82));   // a small nose, and its shadow
    return part(g, t);
  };
  /* THE EYES: 6 wide and 6 tall, the outer corner first. A lash line, a white, an iris with a pupil and a highlight. */
  const EYE_INK = { L: INK, W: WHITE, I: S1, D: s1(0.3), i: s1(1.5), H: WHITE, K: s2(0.78) };
  const EYES = [
    ['.LLLLL', 'LWHIIW', 'LWIDDW', '.WIDDW', '.WiIIW', '..iii.'],   // open
    ['.KKKKK', '.KKKKK', 'LLLLLL', '.WIDDW', '.WiIIW', '..iii.'],   // heavy lids
    ['......', '......', '......', 'L....L', '.LLLL.', '......'],   // shut
    ['......', '......', '.LLLL.', 'L....L', '......', '......'],   // happy
  ];
  const LASH = [
    ['L.....', '.LLLLL', 'LWHIIW', 'LWIDDW', '.WIDDW', '.WiIIW', '..iii.'],   // open, with lashes
    ['L.....', '.KKKKK', '.KKKKK', 'LLLLLL', '.WIDDW', '.WiIIW', '..iii.'],   // heavy lids
  ];
  const FACE = () => headPatch(62, 1, 19, 0.12);
  const eyes = (kind) => part(FACE(), stamp(layer(), 4, 14, EYES[kind], EYE_INK, true));
  const lashes = (kind) => part(FACE(), stamp(layer(), 4, 15, LASH[kind], EYE_INK, true));
  const brows = (thin) => part(FACE(), stamp(layer(), 3, 17, thin ? ['.BBBBB'] : ['.BBBBB', 'BB....'], { B: S1 }, true));
  const freckles = () => { const t = layer(), k = s1(0.8); for (const [x, y] of [[5, 8], [7, 9], [6, 7], [8, 8], [11, 9]]) { face(t, x, y, k); face(t, 25 - x, y, k); } return part(FACE(), t); };
  const mouth = (kind) => {
    const t = layer(), M = 0x7a2a2a;
    if (kind === 0) { faceBox(t, 10, 3, 15, 3, M); face(t, 9, 4, M); face(t, 16, 4, M); }
    if (kind === 1) { faceBox(t, 9, 4, 16, 4, WHITE); faceBox(t, 10, 3, 15, 3, 0x8a2f2f); faceBox(t, 12, 3, 13, 3, 0xd96a6a); faceBox(t, 11, 2, 14, 2, 0x8a2f2f); }
    if (kind === 2) { faceBox(t, 11, 3, 14, 4, 0x5a1f1f); faceBox(t, 12, 2, 13, 5, 0x5a1f1f); }
    if (kind === 3) faceBox(t, 10, 3, 15, 3, M);
    return part(FACE(), t);
  };
  const cheeks = (big) => {
    const t = layer(), R = 0xf0705e;
    if (big) { faceBox(t, 2, 4, 7, 7, R); faceBox(t, 18, 4, 23, 7, R); faceBox(t, 12, 6, 13, 7, R); } else { faceBox(t, 3, 5, 5, 6, R); faceBox(t, 20, 5, 22, 6, R); }
    return part(headPatch(62, 1, 19, 0.08), t);
  };
  const beard = () => {
    const t = layer();
    for (let x = 14; x <= 81; x++) for (let y = 0; y <= 10; y++) {
      const side = Math.abs(x - 47.5), top = side > 18 ? 10 : side > 15 ? 9 : 8;   // it climbs to the sideburn in steps, not in one block
      if (y > top - (side <= 14 && hash(x, 7, 1) > 0.6 ? 1 : 0)) continue;   // a ragged edge on the cheek, a clean one up the sideburn
      if (side < 4.5 && y >= 3 && y <= 4) continue;   // the mouth shows
      if (side < 7 && y >= 6) continue;               // and the nose
      t.set(x, y, s1(0.86 + hash(x, y, 3) * 0.24));
    }
    return part(headPatch(128, 0.2, 11, 0.55, 28, 8), t);
  };
  const stache = () => { const t = layer(), k = (x, y) => s1(0.86 + hash(x, y, 5) * 0.24); faceBox(t, 8, 5, 17, 5, k); faceBox(t, 9, 6, 11, 6, k); faceBox(t, 14, 6, 16, 6, k); face(t, 7, 4, k(7, 4)); face(t, 18, 4, k(18, 4)); return part(headPatch(45, 2, 9, 0.45, 10, 4), t); };
  /* 0 square frames, 1 round frames, 2 shades */
  const ROUND = ['..XXXX..', '.X....X.', 'X......X', 'X......X', 'X......X', 'X......X', '.X....X.', '..XXXX..'];
  const glasses = (kind) => () => {
    const t = layer(), g = 0x1c1a1e;
    if (kind === 1) for (const x of [3, 15]) stamp(t, x, 15, ROUND, { X: g });
    else for (const x of [4, 16]) faceBox(t, x - 1, 7, x + 6, 15, (X, Y) => (X === x - 1 || X === x + 6 || Y === 7 || Y === 15) ? g : kind === 2 ? ((X - x + Y === 13 || X - x + Y === 14) ? 0x55556a : 0x26242c) : undefined);
    faceBox(t, 11, 12, 14, 12, g); t.box(24, 12, fx(2), 12, g); t.box(fx(23), 12, 71, 12, g);   // the arms, back to the ears
    return part(headPatch(100, 5, 17, 0.9, 24, 6), t);
  };

  /* HAIR is a cap that swells off the head. `line(deg, a)` is the hairline: how low the hair comes at that angle
     from the front (0 the nose, 180 the back). `th(deg, y, a)` is how thick it is. It thins to nothing at its
     hairline, so it meets the head. Below the jaw it hangs straight down. `lump` breaks it into soft locks. */
  const HT = 48;
  const strands = (f) => { const t = new Tex(HT, HH); for (let x = 0; x < HT; x++) for (let y = 0; y < HH; y++) t.set(x, y, f ? f(x, y) : s1(0.84 + hash(x >> 1, 3, 0) * 0.16 * sm((22 - y) / 4) + 0.08 * (1 - sm((22 - y) / 4)) + Math.max(0, y - 12) * 0.012)); return t; };
  const hairCap = (g, { line, th, top = 24, lump = 0, seg = 28, rows = 12 }) => {
    let lo = top; for (let i = 0; i <= seg; i++) { const a = (i / seg - 0.5) * TAU; lo = Math.min(lo, line(Math.abs(a) / DEG, a)); }
    return g.grid(seg, rows, true, (i, j) => {
      const a = (i / seg - 0.5) * TAU, deg = Math.abs(a) / DEG, L = Math.min(top, line(deg, a)), y = Math.min(top, Math.max(L, lo + (top - lo) * Math.sin(j / rows * Math.PI / 2)));
      const q = headPt(a, y, Math.max(y, 7)), o = headOut(q);
      const t = 0.15 + th(deg, y, a) * sm((y - L) / 2.5) * (1 + lump * sm((23.5 - y) / 5) * Math.sin(a * 5 + y * 0.8) * Math.sin(y * 0.9 - a * 3));
      return { p: [q[0] + o[0] * t, q[1] + o[1] * t, q[2] + o[2] * t], uv: [i / seg, Math.max(0.02, Math.min(0.98, y / HH))], o };
    });
  };
  const crown = (y) => sm((y - 14) / 8);
  const hair = (f, tex) => () => { const g = new Geo(); f(g); return part(g, tex ? tex() : strands(), { both: true }); };
  const KNOT = [0.5 / HT, 0.9];
  const HAIR = [
    /* 0 short, a textured crop */ hair(g => hairCap(g, { line: pl([[0, 18], [40, 19], [62, 15], [95, 11], [135, 6], [180, 5]]), th: (d, y) => 2 + 1.4 * crown(y), lump: 0.3 })),
    /* 1 long, past the shoulders */ hair(g => hairCap(g, { line: pl([[0, 18], [42, 18], [58, 4], [74, -10], [180, -13]]), th: (d, y) => 2.2 + 0.6 * crown(y), lump: 0.12, rows: 16 })),
    /* 2 a bun */ hair(g => { hairCap(g, { line: pl([[0, 19], [45, 19], [70, 15], [100, 11], [140, 7], [180, 6]]), th: () => 1.5, lump: 0.08 }); g.ball(0, 26.5, -5, 5, 4.6, 5, KNOT); }),
    /* 3 a cap, brim forward */ hair(g => {
      hairCap(g, { line: () => 17.5, th: () => 1.3 }); g.ball(0, 25.4, 0, 1.6, 1, 1.6, KNOT, 8);
      g.loft([{ y: 17.6, rx: 11.5, rz: 11, cz: 11, p: 2.3 }, { y: 18.6, rx: 11.5, rz: 11, cz: 11, p: 2.3 }], 16, 0.74, 0.76);
    }, () => { const t = new Tex(HT, HH, S1); t.box(0, 17, HT - 1, 18, s1(0.8)); t.box(19, 19, 28, 22, CREAM); t.box(22, 20, 25, 21, 0xf0a020); return t; }),
    /* 4 buzzed, close to the head */ hair(g => hairCap(g, { line: pl([[0, 21], [50, 20], [70, 17], [100, 13], [140, 8], [180, 7]]), th: () => 0.45 }), () => strands((x, y) => s1(0.92 + hash(x, y, 2) * 0.12))),
    /* 5 curly: a cloud of curls */ hair(g => hairCap(g, { line: pl([[0, 18], [50, 18], [70, 14], [100, 11], [140, 6], [180, 5]]), th: () => 3.6, lump: 0.22, seg: 32, rows: 16 }), () => strands((x, y) => s1(0.9 + hash(x >> 1, y >> 1, 1) * 0.14))),
    /* 6 a quiff, swept up */ hair(g => hairCap(g, { line: pl([[0, 19], [40, 19], [62, 15], [95, 11], [135, 6], [180, 5]]), th: (d, y) => 1.8 + 3.4 * sm((y - 14) / 8) * sm((95 - d) / 70), lump: 0.12 })),
    /* 7 a bob with a fringe */ hair(g => hairCap(g, { line: pl([[0, 18], [42, 18], [58, 6], [72, 2], [180, 2]]), th: (d, y) => 2.6 + (y < 8 ? 0.6 : 0), lump: 0.1 })),
    /* 8 a ponytail */ hair(g => { hairCap(g, { line: pl([[0, 19], [45, 18], [70, 15], [100, 11], [140, 7], [180, 6]]), th: () => 1.5, lump: 0.08 }); g.ball(0, 17, -13.5, 2.6, 2.6, 2.2, KNOT, 8); g.ball(0, 8.5, -16, 3.2, 9.5, 2.8, KNOT); }),
    /* 9 a side part with a swoop */ hair(g => hairCap(g, { line: (d, a) => a < 0 ? pl([[0, 16], [45, 15], [62, 14], [95, 11], [135, 6], [180, 5]])(d) : pl([[0, 18], [40, 19], [62, 15], [95, 11], [135, 6], [180, 5]])(d), th: (d, y, a) => 1.8 + 3.2 * crown(y) * sm((a / DEG + 30) / 60) * sm((150 - d) / 60), lump: 0.15 })),
    /* 10 an afro */ hair(g => hairCap(g, { line: pl([[0, 18], [50, 17], [75, 8], [180, 5]]), th: () => 6.5, seg: 32, rows: 16 }), () => strands((x, y) => s1(0.9 + hash(x >> 1, y >> 1, 1) * 0.14))),
    /* 11 a beanie with a turn-up and a bobble */ hair(g => { hairCap(g, { line: pl([[0, 18], [60, 17], [180, 16]]), th: (d, y) => y < 20 ? 2.4 : 1.7 }); g.ball(0, 27.2, 0, 3.2, 3.2, 3.2, [1.5 / HT, 0.76]); },
      () => { const t = new Tex(HT, HH, S1); t.box(0, 0, HT - 1, 19, (x) => s1(x % 2 ? 1.28 : 1.1)); return t; }),
  ];
  /* the hair that shows under a hat */
  const under = hair(g => hairCap(g, { line: pl([[0, 99], [70, 99], [78, 12], [110, 9], [150, 6], [180, 5]]), th: () => 0.7, top: 17.5 }));

  /* ---------------------------------------------------------------- the body. The torso is 26 tall: hips, a waist, a
     chest, and shoulders that slope up to the neck. Its texture is 64 round and 28 up (the top two rows are the
     neck). `F` paints the front in the old 20 columns, `B` the back, `R` a ring all the way round. */
  const halfW = (y) => y <= 9 ? mixk(8.2, 7.3, sm(y / 9)) : y <= 19 ? mixk(7.3, 9.0, sm((y - 9) / 10)) : y <= 21 ? 9.0 : y <= 22 ? 8.8 : [8.0, 6.6, 4.8][Math.min(2, Math.round(y) - 23)];
  const halfD = (y) => y <= 9 ? mixk(5.0, 4.6, sm(y / 9)) : y <= 19 ? mixk(4.6, 5.4, sm((y - 9) / 10)) : y <= 22 ? 5.3 : [4.7, 4.0, 3.2][Math.min(2, Math.round(y) - 23)];
  /* THE HEAVY SHAPE: every body ring has a second, bigger one (a belly out front, wider hips, a fuller chest). The
     shader slides each point between the two by the person's weight, so one mesh dresses every build. */
  const fatW = (y) => y >= 23 ? 0.4 : 1.4 + 2.2 * Math.exp(-(((y - 7) / 7) ** 2)), fatD = (y) => y >= 23 ? 0.4 : 1.1 + 4.4 * Math.exp(-(((y - 8) / 6.5) ** 2)), fatC = (y) => y >= 23 ? 0 : 2.3 * Math.exp(-(((y - 8) / 6.5) ** 2));
  const bodyRing = (y, pad = 0) => { const q = Math.max(0, Math.min(25, y)), rx = halfW(q) + pad, rz = halfD(q) + pad; return { y, rx, rz, p: 2.4, f: { rx: rx + fatW(q), rz: rz + fatD(q), cz: fatC(q) } }; };
  const TW = 64, TR = 28, BODY_YS = [0, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 22, 23, 24, 25];
  const torsoGeo = () => new Geo().loft([...BODY_YS.map(y => bodyRing(y)), { y: 25.6, rx: 3.4, rz: 3.4, f: { rx: 3.9, rz: 3.9 } }, { y: 28, rx: 3.2, rz: 3.2, f: { rx: 3.6, rz: 3.6 } }], 20, 0, 1);
  const SEVEN = ['11111', '00011', '00110', '00110', '01100', '01100', '01100'];
  /* colours: 1 the shirt, 2 its second colour, 3 skin.
     WHAT PEOPLE WEAR TO A BAR (the owner, 2026-12-07: "more realistic bar outfit variance. I don't like the beer
     shirts that the customers wear"). Nothing has a print on it.
     0 a plain tee, 1 a button-up shirt, 2 a hoodie, 3 a striped tee, 4 an open jacket over a tee, 5 a flannel,
     6 a team jersey, 7 a knit sweater over a collar, 8 a suit and tie, 9 a dress, 10 a polo, 11 a v-neck tee,
     12 a tank top, 13 a blazer over a tee
     And seven only you wear, from the daily gift (`CONFIG.gift.pieces`): 14 an argyle sweater, 15 a fair isle sweater,
     16 a waistcoat over a shirt, 17 a gingham shirt, 18 a cardigan over a tee, 19 a raglan, 20 a shirt with small flowers */
  /* the all-over patterns of the gift pieces, a pixel at a time. They meet round the back (64 divides by each) */
  const ISLE = ['1010', '0100', '1010'], WOVEN = {
    14: (x, y) => { const d = Math.abs((x + 8) % 16 - 7.5) / 8 + Math.abs((y + 1) % 12 - 5.5) / 6; return d < 0.72 ? S2 : d > 1.02 && d < 1.2 ? s1(1.5) : S1; },
    15: (x, y) => { if (y === 6 || y === 12 || y === 16 || y === 22) return S2; if (y >= 7 && y <= 11) { const d = Math.abs(x % 8 - 3.5) + Math.abs(y - 9); return d < 2 ? S2 : d > 3.4 && d < 4.6 ? s1(1.5) : s1(0.72); } if (y >= 18 && y <= 20) return ISLE[y - 18][x % 4] === '1' ? S2 : S1; return (x + y) % 4 === 0 && y < 5 ? S2 : S1; },
    16: (x, y) => ((x + y) % 4 === 0 ? s1(0.86) : (x - y + 64) % 8 === 0 ? s1(1.2) : S1),
    17: (x, y) => { const a = x % 4 < 2, b = y % 4 < 2; return a && b ? S1 : a || b ? s1(1.5) : S2; },
    18: (x) => (x % 2 ? s1(0.93) : S1),
    19: (x, y) => { const d = Math.min(Math.abs(x - 15.5), Math.abs(x - 47.5)); return y >= 14 && d < (y - 12) * 0.62 ? S2 : S1; },
    20: (x, y) => { const row = y >> 3, i = (x + (row % 2) * 4) % 8 - 3, j = y % 8 - 3; return i === 0 && j === 0 ? BRASS : Math.abs(i) + Math.abs(j) === 1 ? S2 : (i === 2 && j === -1) || (i === -2 && j === 1) ? s1(1.6) : (i === 4 && j === 4) ? s2(0.8) : S1; },
  };
  const torso = (kind) => () => {
    const t = new Tex(TW, TR), tucked = [1, 4, 10, 17].includes(kind), rib = (x) => s1(x % 2 ? 0.78 : 0.92);
    for (let x = 0; x < TW; x++) for (let y = 0; y < TR; y++) t.set(x, y, y >= 26 ? [3, y === 26 ? 0.84 : 0.94] :
      (y <= 1 && tucked) ? INK : kind === 3 ? (((y / 3) | 0) % 2 ? S1 : S2) : kind === 5 ? ((x % 5 === 2 && y % 5 === 3) ? s1(0.5) : (x % 5 === 2 || y % 5 === 3) ? S2 : S1) : kind === 7 ? ((x + y) % 2 ? s1(0.95) : S1) : WOVEN[kind] ? WOVEN[kind](x, y) : S1);
    const F = (x0, y0, x1, y1, c) => t.box(22 + x0, y0, 22 + x1, y1, c), B = (x0, y0, x1, y1, c) => t.box(73 - x1, y0, 73 - x0, y1, c), R = (y0, y1, c) => t.box(0, y0, TW - 1, y1, c);
    const glyph = (rows, x, yTop, ink, P = F) => rows.forEach((r, i) => [...r].forEach((ch, j) => { if (ink[ch] !== undefined) P(x + j, yTop - i, x + j, yTop - i, ink[ch]); }));
    const crew = (c) => { F(8, 25, 11, 25, S3); F(7, 25, 7, 25, c); F(12, 25, 12, 25, c); F(8, 24, 11, 24, c); };
    const shirtFront = () => { F(9, 24, 10, 25, S3); F(6, 23, 8, 25, s1(1.25)); F(11, 23, 13, 25, s1(1.25)); F(9, 2, 10, 23, s1(0.9)); for (const y of [5, 9, 13, 17, 21]) F(9, y, 10, y, CREAM); };
    if (tucked) F(9, 0, 10, 1, BRASS);   // a belt and its buckle
    if (kind === 0 || kind === 3) { crew(s1(0.8)); R(0, 0, s1(0.84)); }
    /* a neckline: `h` is half its width by row from the top down, skin inside and a darker edge round it */
    const neck = (hs, edge) => { hs.forEach((h, i) => { const y = 25 - i; F(10 - h, y, 9 + h, y, S3); F(9 - h, y, 9 - h, y, edge); F(10 + h, y, 10 + h, y, edge); }); const y = 25 - hs.length, h = hs[hs.length - 1]; F(10 - h, y, 9 + h, y, edge); };
    if (kind === 11) { R(0, 0, s1(0.84)); neck([4, 4, 4, 3, 3, 2, 2, 1], s1(0.78)); }
    if (kind === 10) { for (const y of [23, 24, 25]) { F(5, y, 8, y, s1(1.25)); F(11, y, 14, y, s1(1.25)); } F(5, 22, 8, 22, s1(0.78)); F(11, 22, 14, 22, s1(0.78)); B(5, 24, 14, 25, s1(1.25)); F(9, 23, 10, 25, S3); F(9, 17, 10, 22, s1(0.86)); F(9, 18, 10, 18, CREAM); F(9, 21, 10, 21, CREAM); }
    if (kind === 12) {
      R(22, 25, S3); R(0, 0, s1(0.84)); F(7, 21, 12, 21, S3); F(8, 20, 11, 20, S3); F(7, 20, 7, 20, s1(0.82)); F(12, 20, 12, 20, s1(0.82));
      for (const P of [F, B]) { P(5, 22, 6, 25, S1); P(13, 22, 14, 25, S1); } B(7, 22, 12, 22, S1);
    }
    if (kind === 13) {
      /* open over a tee: a wide front, a lapel down each side */
      for (let y = 10; y <= 25; y++) { const w = Math.min(4, (y - 8) >> 1); F(9 - w, y, 10 + w, y, S2); F(8 - w, y, 8 - w, y, s1(1.3)); F(11 + w, y, 11 + w, y, s1(1.3)); F(7 - w, y, 7 - w, y, s1(0.7)); F(12 + w, y, 12 + w, y, s1(0.7)); }
      F(8, 24, 11, 25, S3); F(7, 23, 12, 23, s2(0.8)); F(7, 24, 7, 25, s2(0.8)); F(12, 24, 12, 25, s2(0.8)); F(9, 6, 10, 6, INK); F(2, 7, 5, 7, s1(0.75)); F(14, 7, 17, 7, s1(0.75));
    }
    if (kind === 1) { shirtFront(); F(12, 15, 15, 19, s1(0.9)); F(12, 19, 15, 19, s1(1.2)); }
    if (kind === 5) shirtFront();
    if (kind === 2) {
      R(0, 2, s1(0.8)); F(9, 25, 10, 25, S3); F(8, 18, 8, 23, WHITE); F(11, 18, 11, 23, WHITE); F(4, 4, 15, 9, s1(0.86)); F(4, 5, 5, 8, s1(0.6)); F(14, 5, 15, 8, s1(0.6));
      B(3, 17, 16, 25, s1(0.86)); B(5, 18, 14, 24, s1(0.78));   // the hood, down the back
    }
    if (kind === 4) {
      F(7, 2, 12, 25, S2); F(9, 25, 10, 25, S3); F(6, 18, 6, 25, s1(0.7)); F(13, 18, 13, 25, s1(0.7)); F(7, 21, 7, 25, s1(0.7)); F(12, 21, 12, 25, s1(0.7));
      F(6, 2, 6, 17, 0xb8b8b8); F(13, 2, 13, 17, 0xb8b8b8); F(2, 8, 4, 8, s1(0.7)); F(15, 8, 17, 8, s1(0.7)); F(15, 20, 15, 20, BRASS); R(0, 1, s1(0.8)); F(7, 0, 12, 1, S2);
    }
    if (kind === 6) { R(0, 2, S2); F(8, 25, 11, 25, S3); F(7, 25, 7, 25, S2); F(12, 25, 12, 25, S2); F(8, 24, 11, 24, S2); glyph(SEVEN, 8, 19, { 1: WHITE }); glyph(SEVEN, 8, 19, { 1: WHITE }, (x0, y0, x1, y1, c) => B(19 - x0, y0, 19 - x0, y1, c)); }
    if (kind === 7) { R(0, 2, rib); F(7, 25, 12, 25, rib); F(8, 24, 11, 24, rib); F(8, 25, 11, 25, S3); F(6, 24, 7, 25, S2); F(12, 24, 13, 25, S2); }
    if (kind === 8) {
      for (let y = 13; y <= 25; y++) { const w = Math.min(3, ((y - 12) >> 2)); F(9 - w, y, 10 + w, y, WHITE); F(8 - w, y, 8 - w, y, s1(0.72)); F(11 + w, y, 11 + w, y, s1(0.72)); }
      F(9, 14, 10, 23, S2); F(9, 23, 10, 23, s2(0.8)); F(9, 13, 9, 13, S2); F(9, 24, 10, 25, S3); F(8, 24, 8, 25, WHITE); F(11, 24, 11, 25, WHITE);
      F(9, 5, 10, 5, INK); F(9, 9, 10, 9, INK); F(14, 19, 15, 19, WHITE); F(2, 7, 5, 7, s1(0.75)); F(14, 7, 17, 7, s1(0.75));
    }
    if (kind === 9) { neck([5, 5, 5, 4, 3], s1(0.8)); R(1, 2, s1(0.78)); }
    if (kind === 14 || kind === 15) { R(0, 2, rib); F(7, 25, 12, 25, rib); F(8, 24, 11, 24, rib); F(8, 25, 11, 25, S3); }
    if (kind === 16) {
      /* a shirt in the deep V, its collar, a pocket with a chain, and the points at the bottom */
      for (let y = 14; y <= 25; y++) { const h = Math.min(5, (y - 12) >> 1); F(10 - h, y, 9 + h, y, CREAM); F(9 - h, y, 9 - h, y, s1(0.7)); F(10 + h, y, 10 + h, y, s1(0.7)); }
      F(9, 24, 10, 25, S3); F(6, 23, 8, 25, WHITE); F(11, 23, 13, 25, WHITE); F(9, 20, 9, 20, 0xc9c0ae); F(9, 17, 9, 17, 0xc9c0ae);
      F(9, 1, 9, 13, s1(0.7)); for (const y of [3, 6, 9, 12]) F(10, y, 10, y, S2); F(12, 8, 15, 8, s1(0.65)); F(4, 8, 7, 8, s1(0.65)); F(11, 7, 12, 7, S2); F(13, 6, 14, 6, S2); F(15, 7, 15, 7, S2); R(0, 0, s1(0.7));
    }
    if (kind === 17) shirtFront();
    if (kind === 18) {
      F(7, 0, 12, 25, S2); F(9, 25, 10, 25, S3); F(7, 24, 7, 25, s2(0.8)); F(12, 24, 12, 25, s2(0.8)); F(5, 0, 6, 25, s1(0.78)); F(13, 0, 14, 25, s1(0.78));
      for (const y of [4, 9, 14, 19]) F(13, y, 13, y, 0x5a3a22); F(1, 8, 4, 8, s1(0.7)); F(15, 8, 18, 8, s1(0.7)); R(0, 1, rib); F(7, 0, 12, 1, S2);
    }
    if (kind === 19) { crew(S2); R(0, 0, s1(0.84)); }
    if (kind === 20) { neck([4, 3, 3, 2, 1], s1(0.7)); F(4, 22, 5, 25, s1(1.3)); F(14, 22, 15, 25, s1(1.3)); F(9, 1, 9, 19, s1(0.75)); for (const y of [4, 9, 14, 18]) F(10, y, 10, y, CREAM); R(0, 0, s1(0.8)); }
    return part(torsoGeo(), t);
  };
  /* the apron lies over the torso and hangs below it: a skirt, a bib, a pocket, straps and a tie round the waist */
  const apron = () => {
    const t = new Tex(TW, 32), at = (x0, y0, x1, y1, c) => t.box(22 + x0, y0 + 6, 22 + x1, y1 + 6, c);
    at(2, -6, 17, 13, S1); at(5, 14, 14, 21, S1); at(6, 9, 13, 9, s1(1.5)); at(6, 4, 13, 4, s1(1.25)); at(6, 4, 6, 8, s1(1.25)); at(13, 4, 13, 8, s1(1.25));
    at(5, 22, 6, 25, s1(1.4)); at(13, 22, 14, 25, s1(1.4)); t.box(0, 19, TW - 1, 19, s1(1.4)); at(9, 17, 10, 18, 0xffc94a);   // a tie round the waist, and a pin
    const ys = [-6, -3, 0, 3, 6, 9, 11, 13, 15, 17, 19, 21, 22, 23, 24, 25, 26];
    return part(new Geo().loft(ys.map(y => bodyRing(y, 0.7)), 20, 0, 1, true), t);
  };
  const wide = (r, kx, kz, cz) => ({ ...r, f: { rx: r.rx * kx, rz: r.rz * kz, cz } });
  const pelvis = () => part(new Geo().loft([{ y: -5.6, rx: 3, rz: 2, p: 2.2 }, { y: -4.6, rx: 6.6, rz: 3.5, p: 2.4 }, { y: -3, rx: 7.8, rz: 4.7, p: 2.4 }, { y: 0.5, rx: 8.1, rz: 4.9, p: 2.4 }].map((r, i) => wide(r, 1.2, 1.3, i * 0.4)), 16, 0, 1), solid(S1));
  /* THE LIMBS hang from a joint. A limb's texture is 16 round and one row a unit.
     The upper arm: colours 1 the sleeve, 2 the arm below it (the sleeve again, or skin), 3 the stripe */
  /* A LIMB is rings up its length (`ys`), painted from a texture that covers rows `tr`. A JOINT (an elbow, a knee) is
     a ball on the LOWER half only (`end1: 1`): as wide as the limb and centred on the joint. The upper half stops flat
     at the joint (`end0: 'cut'`), its rim tangent to that ball and lit as the side of the limb (`rim`). So the two
     meet in a smooth line however far the joint bends, with no ring and no two surfaces in one place. Other ends
     close in a shallow dome. `fat` is how much thicker the heavy shape is, by height. */
  const limb = (ys, tr, r, o = {}) => {
    const z = o.rz || r, fk = o.fat || (() => 1), H = tr[1] - tr[0] + 1;
    const ring = (y, k, at) => ({ y, rx: r(at) * k, rz: z(at) * k, f: { rx: r(at) * k * fk(at), rz: z(at) * k * fk(at) } });
    const dome = (at, dir, h) => [[0.42, 0.91], [0.77, 0.64], [0.97, 0.26]].map(([s, c]) => ring(at + dir * h * r(at) * s, c, at));
    const body = ys.map(y => ring(y, 1, y)); if (o.end0 === 'cut') body[0].rim = true;
    const rings = [...(o.end0 === 'cut' ? [] : dome(ys[0], -1, o.end0 || 0.4).reverse()), ...body, ...dome(ys[ys.length - 1], 1, o.end1 || 0.4)];
    return new Geo().loft(rings, o.seg || 10, (rings[0].y - tr[0] + 0.5) / H, (rings[rings.length - 1].y - tr[0] + 0.5) / H);
  };
  const rows = (y0, y1, f) => { const t = new Tex(16, y1 - y0 + 1); for (let y = y0; y <= y1; y++) for (let x = 0; x < 16; x++) t.set(x, y - y0, f(y, x)); return t; };
  const upperArm = (striped) => () => part(limb([-10, -7, -4, -1, 2], [-11, 2], y => 2.5 + 0.5 * sm((y + 10) / 10), { end0: 'cut', end1: 0.55, fat: y => 1.15 + 0.13 * sm((y + 10) / 12) }), rows(-11, 2, y => y <= -7 ? S2 : striped ? (((3 - y) / 3) | 0) % 2 ? S3 : S1 : y === -6 ? S3 : S1));   // colour 3 on a plain arm is the hem of a short sleeve
  /* the forearm narrows to the wrist, then a round hand. Colours: 1 the sleeve (or skin), 2 skin, 3 the cuff */
  const thumb = (g) => g.ball(0, -11.4, 2.5, 1, 1.5, 1.3, [0.5, 2.5 / 16], 6);
  const HAND_X = [1.9, 2.2, 2.2, 1.9, 1.4], HAND_Z = [2.3, 2.8, 2.8, 2.5, 1.8];
  const foreArm = () => part(thumb(limb([-14, -13, -12, -11, -10, -9, -6, -3, 0], [-14, 1], y => y <= -10 ? HAND_X[-10 - y] : 2.1 + 0.4 * sm((y + 9) / 9), { rz: y => y <= -10 ? HAND_Z[-10 - y] : 2.1 + 0.4 * sm((y + 9) / 9), end1: 1, fat: y => y <= -10 ? 1.04 : 1.04 + 0.11 * sm((y + 9) / 9) })), rows(-14, 1, y => y <= -10 ? S2 : y <= -8 ? S3 : S1));
  /* LEGS. Colours: 1 the trousers, 2 skin (shorts), or 1 skin and 2 the sock (a bare shin) */
  const thighGeo = () => limb([-13, -10, -7, -4, -1], [-13, -1], y => 3.4 + 0.75 * sm((y + 13) / 11), { end0: 'cut', end1: 0.5, fat: y => 1.12 + 0.16 * sm((y + 13) / 12) });
  const shinGeo = () => limb([-12, -10, -8, -6, -4, -2, 0], [-12, 1], y => y >= -4 ? 3.55 - 0.15 * sm((y + 4) / 4) : 2.6 + 0.95 * sm((y + 12) / 8), { end0: 0.3, end1: 1, fat: y => 1 + 0.12 * sm((y + 12) / 12) });
  const thigh = () => part(thighGeo(), rows(-13, -1, () => S1));
  const thighShort = () => part(thighGeo(), rows(-13, -1, y => y <= -9 ? S2 : y === -8 ? s1(0.82) : S1));
  const shin = () => part(shinGeo(), rows(-12, 1, y => y === -12 ? s1(0.85) : S1));
  const shinCuff = () => part(shinGeo(), rows(-12, 1, y => y <= -11 ? s1(1.4) : y === -10 ? s1(0.8) : S1));
  const shinBare = () => part(shinGeo(), rows(-12, 1, y => y <= -10 ? S2 : S1));
  /* a skirt hangs from the hips and flares */
  const skirt = () => { const t = new Tex(32, 12); for (let x = 0; x < 32; x++) for (let y = 0; y < 12; y++) t.set(x, y, y === 0 ? s1(0.8) : y >= 10 ? s1(0.86) : x % 4 === 0 ? s1(0.9) : S1); return part(new Geo().loft([{ y: -9, rx: 10.6, rz: 7.8, p: 2.2 }, { y: -6, rx: 10.2, rz: 7.3, p: 2.2 }, { y: -2, rx: 9.2, rz: 6.2, p: 2.3 }, { y: 1.5, rx: 8.4, rz: 5.2, p: 2.4 }].map((r, i) => wide(r, 1.15, 1.22, 0.5 + i * 0.3)), 20, 0, 1), t); };
  /* a trainer: a pale sole, a toe cap, laces, a heel tab */
  /* 0 a trainer, 1 a boot, 2 a smart shoe */
  const shoe = (kind) => () => {
    const t = new Tex(32, 6);
    for (let x = 0; x < 32; x++) for (let y = 0; y < 6; y++) {
      const front = Math.abs(x - 15.5);
      t.set(x, y, kind === 0 ? (y === 0 ? CREAM : (y <= 2 && front < 5) ? s1(1.2) : (y >= 3 && y <= 4 && front < 2.5) ? WHITE : (y >= 4 && front > 13) ? s1(1.3) : S1)
        : kind === 1 ? (y === 0 ? 0x1c1614 : y === 1 ? s1(0.7) : (y >= 3 && front < 2.5) ? (y % 2 ? s1(1.5) : s1(0.7)) : y === 5 ? s1(1.25) : S1)
        : (y === 0 ? 0x161210 : (y === 2 && front < 4) ? s1(1.6) : (y >= 3 && front < 2.5) ? s1(0.7) : S1));
    }
    return part(new Geo().loft([{ y: -6, rx: 3.6, rz: 7.2, cz: 2, p: 2.5 }, { y: -5, rx: 3.8, rz: 7.4, cz: 2, p: 2.5 }, { y: -4, rx: 3.7, rz: 7.2, cz: 2, p: 2.5 }, { y: -3, rx: 3.4, rz: 6.2, cz: 1.4, p: 2.4 }, { y: -2, rx: 3.1, rz: 4.6, cz: 0.2, p: 2.2 }, { y: -0.5, rx: 2.8, rz: 3.4, cz: -0.4, p: 2 }], 16, 0, 1), t);
  };

  const M = {
    head, brow: () => brows(false), brow1: () => brows(true), freckles, eyesL0: () => lashes(0), eyesL1: () => lashes(1), cheeks: () => cheeks(false), cheeksBig: () => cheeks(true), beard, stache, glasses: glasses(0), glassesRound: glasses(1), shades: glasses(2), under, apron, pelvis, skirt,
    upperArm: upperArm(false), upperArmStripe: upperArm(true), foreArm, thigh, thighShort, shin, shinCuff, shinBare, shoe: shoe(0), shoeBoot: shoe(1), shoeSmart: shoe(2),
  };
  EYES.forEach((_, i) => { M['eyes' + i] = () => eyes(i); }); [0, 1, 2, 3].forEach(i => { M['mouth' + i] = () => mouth(i); });
  HAIR.forEach((f, i) => { M['hair' + i] = f; }); for (let i = 0; i < OUTFITS; i++) M['torso' + i] = torso(i);
  for (const id in SHEETS) M[id] = () => sheet(SHEETS[id]);
  return M;
}
const HAIRS = 13, OUTFITS = 21;   // style 12 is shaved
/* the parts that are drawn together, and where each lies on its sheet. The face is several layers a person. */
const SHEETS = {
  'all:torso': Array.from({ length: OUTFITS }, (_, i) => 'torso' + i), 'all:cheeks': ['cheeks', 'cheeksBig'], 'all:glasses': ['glasses', 'glassesRound', 'shades'],
  'all:face': ['freckles', 'eyes0', 'eyes1', 'eyes2', 'eyes3', 'eyesL0', 'eyesL1', 'brow', 'brow1', 'mouth0', 'mouth1', 'mouth2', 'mouth3'],
  'all:upperArm': ['upperArm', 'upperArmStripe'], 'all:thigh': ['thigh', 'thighShort'], 'all:shin': ['shin', 'shinCuff', 'shinBare'], 'all:shoe': ['shoe', 'shoeBoot', 'shoeSmart'],
};
const CELL = new Map(); for (const id in SHEETS) SHEETS[id].forEach((n, i) => CELL.set(n, [id, i]));

export function createPeople(THREE, scene, opt) {
  const { W, Zof, C, MAXF } = opt;
  const TAU = Math.PI * 2;
  const partOf = (name) => { let g = GEO.get(name); if (!g) { MAKERS = MAKERS || makers(THREE); g = MAKERS[name](); GEO.set(name, g); } return g; };
  const HATS = new Set([3, 11]), SOFT = new Set([1, 2, 7, 8]);   // a hat takes the outfit's colour; these styles go without a beard

  /* ---------------------------------------------------------------- the instanced parts */
  /* ONE SHADER dresses everyone: a painted pixel says which of the person's three colours it takes, and the
     instance brings them (`palA`, `palB`, `palC`). A fixed pixel keeps its own colour. A clear one is not drawn.
     `fat` is how heavy this one is, and which painting on the sheet it wears. */
  const pixMat = (tex, cells, o) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.82, envMapIntensity: 0.45, ...o });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.pix = { value: tex }; sh.uniforms.cells = { value: cells };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 palA;\nattribute vec3 palB;\nattribute vec3 palC;\nattribute vec3 bulge;\nattribute vec2 fat;\nvarying vec3 vPalA;\nvarying vec3 vPalB;\nvarying vec3 vPalC;\nvarying vec3 vPix;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += bulge * fat.x;\n  vPalA = palA; vPalB = palB; vPalC = palC; vPix = vec3(uv, fat.y);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D pix;\nuniform float cells;\nvarying vec3 vPalA;\nvarying vec3 vPalB;\nvarying vec3 vPalC;\nvarying vec3 vPix;')
        .replace('#include <map_fragment>', '  vec4 px = texture2D(pix, vec2(vPix.x, (clamp(vPix.y, 0.0, 0.9999) + floor(vPix.z + 0.5)) / cells));\n  if (px.a < 0.1) discard;\n  float sl = floor(px.a * 3.984 + 0.5);\n  diffuseColor.rgb = sl > 3.5 ? pow(px.rgb, vec3(2.2)) : px.rgb * 2.0 * (sl < 1.5 ? vPalA : sl < 2.5 ? vPalB : vPalC);');
    };
    m.customProgramCacheKey = () => 'pix3'; return m;
  };
  /* THE SHADOW is thrown by a few plain shapes, never by the parts: a head, a body, four limbs. Nobody can tell on
     the floor, and a painted layer with clear pixels would throw a solid one. */
  const moved = (g, y) => { g.translate(0, y, 0); return g; };
  const CAST = { 'cast:head': () => moved(new THREE.SphereGeometry(0.27, 8, 6), 0.24), 'cast:body': () => moved(new THREE.CylinderGeometry(0.17, 0.16, 0.56, 8), 0.24), 'cast:limb': () => moved(new THREE.CylinderGeometry(0.07, 0.055, 0.27, 6), -0.13) };
  const unseen = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  /* how many of a part a full room needs */
  const MANY = { 'all:upperArm': 2, foreArm: 2, 'all:thigh': 2, 'all:shin': 2, 'all:shoe': 2, 'all:face': 4 };
  const counts = new Map(), meshes = new Map();
  /* a part is made the first time someone wears it */
  const mesh = (name) => {
    let x = meshes.get(name); if (x) return x;
    if (CAST[name]) {
      x = new THREE.InstancedMesh(CAST[name](), unseen, name === 'cast:limb' ? MAXF * 8 : MAXF); x.castShadow = true; x.count = 0; x.frustumCulled = false;
      /* it is there for the shadow and nothing else, so when its turn comes in the picture it has nobody to draw */
      let n = 0; x.onBeforeRender = () => { n = x.count; x.count = 0; }; x.onAfterRender = () => { x.count = n; };
      scene.add(x); meshes.set(name, x); counts.set(x, 0); return x;
    }
    const shared = partOf(name), geo = new THREE.BufferGeometry(), n = name === 'apron' ? 12 : MAXF * (MANY[name] || 1);
    for (const k in shared.geo.attributes) geo.setAttribute(k, shared.geo.attributes[k]);   // the shape is shared, the colours are this crowd's
    geo.setIndex(shared.geo.index);
    for (const k of ['palA', 'palB', 'palC']) geo.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3));
    geo.setAttribute('fat', new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2));   // how heavy this one is, and which painting
    const mat = pixMat(shared.tex, shared.cells || 1, name === 'all:cheeks' ? { transparent: true, opacity: 0.5, depthWrite: false } : shared.both ? { side: THREE.DoubleSide } : {});
    x = new THREE.InstancedMesh(geo, mat, n); x.count = 0; x.frustumCulled = false; x.name = name;
    scene.add(x); meshes.set(name, x); counts.set(x, 0); return x;
  };
  /* the bubbles that pop over a drunk head */
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0.85, depthWrite: false }), MAXF * 4);
  bubbles.count = 0; bubbles.frustumCulled = false; scene.add(bubbles); counts.set(bubbles, 0);
  const bubN = new THREE.Object3D();
  const col = new THREE.Color();
  let fatNow = 0;   // the weight of the person being drawn
  /* draw one part at a joint, in the person's colours */
  function emit(name, node, c1, c2, c3) {
    const c = CELL.get(name), m = name === bubbles ? bubbles : mesh(c ? c[0] : name), i = counts.get(m); if (i >= m.instanceMatrix.count) return;
    m.setMatrixAt(i, node.matrixWorld);
    if (m !== bubbles && m.material !== unseen) {
      const g = m.geometry.attributes; g.fat.setXY(i, fatNow, c ? c[1] : 0);
      col.setHex(c1 != null ? c1 : 0xffffff); g.palA.setXYZ(i, col.r, col.g, col.b);
      if (c2 != null) { col.setHex(c2); g.palB.setXYZ(i, col.r, col.g, col.b); }
      if (c3 != null) { col.setHex(c3); g.palC.setXYZ(i, col.r, col.g, col.b); }
    }
    counts.set(m, i + 1);
  }
  /* a colour, darker or lighter */
  const shade = (hex, k) => { const r = Math.min(255, ((hex >> 16) & 255) * k) | 0, g = Math.min(255, ((hex >> 8) & 255) * k) | 0, b = Math.min(255, (hex & 255) * k) | 0; return (r << 16) | (g << 8) | b; };
  const lum = (hex) => (((hex >> 16) & 255) * 0.3 + ((hex >> 8) & 255) * 0.59 + (hex & 255) * 0.11) / 255;
  const FLUSH = new THREE.Color(0xe2553f);
  /* EYE COLOUR: browns are the most common, as they are, and every one is bright enough to read at a pixel's size */
  const IRIS = [0x6b4423, 0x2f86d6, 0x3fa05a, 0x4a2c16, 0xb9862f, 0x6b4423, 0x7f9bb0, 0x5fb7e6, 0x4a2c16, 0x7a8f3a, 0x8a5a2a, 0x2f86d6], TIES = [0xb23a3a, 0x2a4a8a, 0x1f6b3a, 0x8a6a2a];
  /* the outfits, by number (the makers list them). A crowd is dealt from MIX, so tees and shirts are common and a suit
     is rare; a dress or a tank top goes to a softer look only, and the rest take one from EVERYDAY. */
  const PATTERN = { plain: 0, collar: 1, check: 5, stripes: 3, hoodie: 2, jacket: 4, sweater: 7, dress: 9, polo: 10, vneck: 11, tank: 12, blazer: 13, argyle: 14, fairisle: 15, vest: 16, gingham: 17, cardigan: 18, raglan: 19, garden: 20 };
  const LONG = new Set([2, 4, 5, 7, 8, 13, 14, 15, 16, 17, 18, 19]), SHORT = new Set([3, 6, 9, 10, 12, 20]);
  const MIX = [0, 0, 0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 7, 7, 8, 9, 9, 10, 10, 11, 11, 12, 13, 13], EVERYDAY = [0, 1, 2, 4, 5, 7, 10, 11], WORK = [0, 1, 10, 11];
  const GLASSES = ['glasses', 'glassesRound', 'glasses', 'shades'], SHOES = ['shoe', 'shoeBoot', 'shoeSmart'];
  /* a build: how wide the frame is, and how heavy (the shader's weight, 0 lean to 1 heavy) */
  const BUILDS = { slim: [0.9, -0.3], medium: [1, 0.05], broad: [1.1, 0.3], heavy: [1.1, 1] };
  const WEIGHTS = [-0.25, -0.1, 0, 0, 0.1, 0.2, 0.35, 0.5, 0.7, 0.9, 1, 0.05];
  const DENIM = [0x3f68a8, 0x2f4f7f, 0x5a7fb5];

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
    const B = BUILDS[opts.body], build = B ? B[0] : 0.92 + bit(13, 5) * 0.045, tall = 0.95 + bit(17, 5) * 0.025;
    /* WEIGHT: lean to heavy, apart from how wide the frame is */
    const fat = B ? B[1] : WEIGHTS[bit(23, WEIGHTS.length)];
    const hairStyle = opts.hair != null ? opts.hair : bit(21, HAIRS);
    const shirt = opts.shirt != null ? opts.shirt : pick(C.shirts, 0), pants = opts.pants != null ? opts.pants : pick(C.pants, 3);
    const skin = opts.skin != null ? opts.skin : pick(C.skin, 6), hairC = opts.hairColor != null ? opts.hairColor : pick(C.hair, 9);
    const shoes = pick(C.shoes || [0x1a1a1a, 0x3a2a1c, 0xe8e4dc, 0x5a1a1a, 0xc23b3b, 0x2f5fa8], 25);
    const bald = opts.bald || hairStyle === 12, hat = HATS.has(hairStyle);
    let outfit = opts.outfit != null ? opts.outfit : opts.pattern != null ? (PATTERN[opts.pattern] || 0) : opts.apron ? WORK[bit(5, WORK.length)] : MIX[bit(5, MIX.length)];
    const shortSleeves = SHORT.has(outfit) ? true : LONG.has(outfit) ? false : opts.sleeves != null ? !opts.sleeves : bit(27, 3) !== 0;
    const whiskers = opts.face != null ? opts.face : SOFT.has(hairStyle) ? 'clean' : ['beard', 'stache', 'clean', 'clean', 'clean', 'beard', 'clean'][bit(15, 7)];
    const specs = opts.glasses != null ? opts.glasses : bit(11, 6) === 0 ? GLASSES[bit(8, 4)] : null;
    /* a softer look: lashes, a finer brow, and the only ones a dress or a skirt is dealt to */
    const femme = SOFT.has(hairStyle) && whiskers === 'clean';
    if ((outfit === 9 || outfit === 12) && !femme && opts.outfit == null && opts.pattern == null) outfit = EVERYDAY[bit(7, EVERYDAY.length)];
    /* 0 trousers, 1 jeans with a turn-up, 2 shorts, 3 a skirt */
    const bottom = outfit === 9 ? 3 : opts.bottom != null ? opts.bottom : (opts.pants != null || outfit === 8 || outfit === 13) ? 0 : femme ? [0, 1, 2, 3, 3, 1][bit(9, 6)] : [0, 0, 1, 1, 2, 0][bit(9, 6)];

    rest();
    root.position.set(W(s.x), opts.lift || 0, Zof(s.y)); root.rotation.set(0, s.yaw, 0); root.scale.set(build, tall, Math.min(build, 1.05));
    if (opts.size) root.scale.multiplyScalar(opts.size);   // a kid, in the opening
    head.scale.set(1 / build, 1 / tall, 1 / Math.min(build, 1.05));   // the build and height are the body's: every head is the same size
    fatNow = fat;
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
      S.sh.rotation.z = S.s * (0.1 + Math.max(0, fat) * 0.1 + 0.02 * Math.sin(t * 1.8 + look));   // a bigger body holds its arms a little wider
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
    /* GUESTS SETTLE IN (the owner, 2026-12-13: a cozy game; "guests settle in" from the cozy plan). Small gestures, each
       0 to 1 as it plays: a look round on the way in, a scoot onto the seat, fingers tapping and a lean while they
       wait, a glass raised when the drink lands, a laugh with a neighbour, a wave on the way out. Drawing only. */
    if (opts.peer && !seated) head.rotation.y = Math.sin(t * 2.3 + look) * 0.75;
    if (opts.settle > 0 && seated) {
      /* down onto the seat with a bounce, and a shuffle to get comfortable */
      const e = opts.settle, b = Math.sin(e * Math.PI * 2.5) * (1 - e);
      hips.position.y += (1 - e) * 0.1 + b * 0.05; hips.position.x += b * 0.045; spine.rotation.z += b * 0.1; spine.rotation.x += (1 - e) * 0.12;
    }
    if (seated && mode === 'sit' && !opts.wave) {
      if (opts.tap) { const k = Math.max(0, Math.sin(t * 9 + look)); Rt.el.rotation.x += k * 0.16; head.rotation.y = head.rotation.y * 0.4 + (opts.gaze || 0) * 0.6; }
      if (opts.lean > 0) { spine.rotation.x += opts.lean * 0.2; neck.rotation.x -= opts.lean * 0.12; head.rotation.y = (opts.gaze || 0); L.up.rotation.x -= opts.lean * 0.15; }
      if (opts.chat != null && !opts.tap && !(opts.lean > 0)) {
        /* turned to whoever sits beside them, and now and then they both laugh */
        head.rotation.y = opts.chat * 0.8 + Math.sin(t * 0.6 + look) * 0.12; spine.rotation.y += opts.chat * 0.18;
        if (opts.laugh > 0) { const j = Math.sin(t * 17) * opts.laugh; neck.rotation.x -= opts.laugh * 0.28; chest.scale.y += j * 0.035; hips.position.y += Math.abs(j) * 0.012; for (const S of [L, Rt]) S.sh.rotation.z += S.s * Math.abs(j) * 0.06; }
      }
      if (opts.toast > 0) {
        /* the glass comes up to you: thanks */
        const e = Math.sin(Math.min(1, opts.toast) * Math.PI);
        Rt.up.rotation.x = -0.55 - e * 1.25; Rt.up.rotation.z = -0.15 + e * 0.3; Rt.el.rotation.x = -1.05 + e * 0.55; head.rotation.y = (opts.gaze || 0) * e + head.rotation.y * (1 - e); sipping = e > 0.25;
      }
    }
    if (opts.bye > 0 && !seated) {
      /* a wave on the way out, with a look back at you */
      const e = Math.sin(Math.min(1, opts.bye) * Math.PI), k = Math.sin(t * 7 + look);
      L.up.rotation.x = L.up.rotation.x * (1 - e) - 2.4 * e; L.up.rotation.z = -(0.3 + k * 0.2) * e; L.el.rotation.x = L.el.rotation.x * (1 - e) - 0.4 * e; L.el.rotation.z = -k * 0.25 * e;
      head.rotation.y = head.rotation.y * (1 - e) + (opts.gaze || 0) * e;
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
    else if (opts.toast > 0.15 && opts.toast < 0.85) { eyes = 3; mouth = 1; lift = 1; }
    else if (opts.laugh > 0.2) { eyes = 3; mouth = 2; lift = 1; }
    else if (opts.bye > 0.2 && opts.bye < 0.9) { mouth = 1; lift = 1; }
    else if (opts.lean > 0.5) { lift = -1; }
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
    const light = lum(shirt) > 0.62, legs = bottom === 1 && opts.pants == null ? DENIM[bit(2, DENIM.length)] : pants;
    const accent = opts.trim != null ? opts.trim : outfit === 3 ? (light ? shade(shirt, 0.55) : CREAM) : outfit === 4 ? (bit(7, 2) ? CREAM : 0x2a2a30) : outfit === 5 ? shade(shirt, 0.68) : outfit === 6 ? (light ? shade(shirt, 0.5) : 0xf2c94c) : outfit === 7 ? (bit(7, 2) ? CREAM : 0xdfe6ee) : outfit === 13 ? [CREAM, 0x2a2a30, 0x9aa7b5][bit(7, 3)] : outfit === 8 ? TIES[bit(7, TIES.length)] : shade(shirt, light ? 0.82 : 1.25);
    emit('pelvis', pelvisN, outfit === 9 ? shirt : legs); emit('torso' + outfit, chest, shirt, accent, skin);
    if (bottom === 3) emit('skirt', pelvisN, outfit === 9 ? shirt : legs);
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
    if (bit(3, 7) === 0) emit('freckles', head, face);   // first, so the eyes are painted over them
    emit((femme && eyes < 2 ? 'eyesL' : 'eyes') + eyes, head, opts.iris != null ? opts.iris : IRIS[bit(19, IRIS.length)], face); emit(femme || bit(6, 3) === 0 ? 'brow1' : 'brow', browN, shade(hairC, 0.8)); emit('mouth' + mouth, head);
    if (whiskers === 'beard') emit('beard', head, hairC); else if (whiskers === 'stache') emit('stache', head, hairC);
    if (specs) emit(specs === true ? 'glasses' : specs, head);
    if (hat) { emit('hair' + hairStyle, head, opts.capColor != null ? opts.capColor : hairStyle === 3 ? shirt : shade(pants, 1.5)); if (!opts.bald) emit('under', head, hairC); }
    else if (!bald) emit('hair' + hairStyle, head, hairC);
    if (opts.apron) emit('apron', chest, typeof opts.apronColor === 'string' ? parseInt(opts.apronColor.slice(1), 16) : opts.apronColor != null ? opts.apronColor : 0x1b1b1b);
    /* the sleeves: the top's own colour, but a waistcoat shows its shirt and a raglan its trim */
    const arm = outfit === 16 ? CREAM : outfit === 19 ? accent : shirt;
    const cuff = shade(arm, lum(arm) > 0.62 ? 0.82 : 1.25), shoeKind = opts.shoe != null ? SHOES[opts.shoe] || 'shoe' : outfit === 8 ? 'shoeSmart' : ['shoe', 'shoe', 'shoeBoot', 'shoe', 'shoeSmart'][bit(4, 5)], bare = outfit === 12;
    for (const S of [L, Rt]) {
      emit(outfit === 3 ? 'upperArmStripe' : 'upperArm', S.up, bare ? skin : arm, shortSleeves ? skin : arm, outfit === 3 ? accent : bare ? skin : shortSleeves ? shade(shirt, 0.86) : arm);
      emit('foreArm', S.el, shortSleeves ? skin : arm, skin, shortSleeves ? skin : cuff);
      for (const n of [S.up, S.el, S.thigh, S.knee]) emit('cast:limb', n);
      if (bottom === 3) emit('thigh', S.thigh, skin); else if (bottom === 2) emit('thighShort', S.thigh, legs, skin); else emit('thigh', S.thigh, legs);
      if (bottom >= 2) emit('shinBare', S.knee, skin, CREAM); else emit(bottom === 1 ? 'shinCuff' : 'shin', S.knee, legs);
      emit(shoeKind, S.ankle, opts.shoeColor != null ? opts.shoeColor : shoeKind === 'shoeSmart' ? (bit(25, 2) ? 0x1a1a1a : 0x3a2a1c) : shoes);
    }
    Rt.hand.getWorldPosition(handW); L.hand.getWorldPosition(handLW); head.getWorldPosition(headW);
    return { hand: handW, handL: handLW, head: headW, sipping };
  }

  function begin() { frame++; for (const m of counts.keys()) counts.set(m, 0); }
  function end() {
    for (const [m, n] of counts) {
      m.count = n; m.instanceMatrix.needsUpdate = true; 
      const g = m.geometry.attributes; if (g.palA) { g.palA.needsUpdate = true; g.palB.needsUpdate = true; g.palC.needsUpdate = true; g.fat.needsUpdate = true; }
    }
    for (const [k, s] of mem) if (s.used !== frame) mem.delete(k);
  }
  function stats() {
    let calls = 0, tris = 0; for (const [m, n] of counts) if (n) { calls++; const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * n; }
    return { calls, tris };
  }
  return { put, begin, end, stats };
}
