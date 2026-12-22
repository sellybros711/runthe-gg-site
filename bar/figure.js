/* Run The Pub: what a person is made of. The shapes, the paintings and the shader. `people.js` poses them.
 *
 * A FAMILY is one kind of part: all the heads, all the hair and hats, all the limbs. Everyone in the room draws from the
 * same nine, one draw call each, whatever they wear.
 *   THE SHAPES of a family share one grid of points. Where each point goes is written on a SHAPE SHEET, a texture of
 *   positions the vertex shader reads, one stretch a shape. So a cap, an afro and a ponytail are one mesh and one call,
 *   and a new shape is a function here, never a new mesh.
 *   THE PAINT is pixel art on a PAINT SHEET, one cell a painting. A pixel is a fixed colour, or one of four colours the
 *   person brings (`slot` 1 to 4) times a shade.
 *   Both sheets are filled in the first time somebody wears the thing.
 * NEAR AND FAR. The same shape functions are read on a fine grid for a close look (the home, the Look panel, portraits, the
 * pour) and on a coarse one for the room, where a person is about 80 dots tall and there can be fifty.
 *
 * A shape is a list of surfaces. A surface is f(u, v, heavy): u runs round to the right as you face it, v runs up, and it
 * gives [x, y, z, paint x, paint y, shade]. Units are 2 cm. x is their left, y up, z out of their front. */
export const U = 0.02, HH = 24, TH = 26;
const TAU = Math.PI * 2, DEG = Math.PI / 180;
const INK = 0x2a1c18, WHITE = 0xffffff, CREAM = 0xf2ede2, BRASS = 0xd8b24a;
const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const bump = (x, y, w, h) => Math.exp(-(x * x) / (w * w) - (y * y) / (h * h));
const mix = (a, b, t) => a + (b - a) * t;
const cl = (x, a, b) => Math.max(a, Math.min(b, x));
/* a line through points [[x, y], ...], read at x */
const pl = (pts) => (x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return pts[pts.length - 1][1]; };
const pw = (s, p) => Math.sign(s) * Math.pow(Math.abs(s), 2 / p);

/* ---------------------------------------------------------------- pixels
   A cell of a paint sheet. A pixel is a hex number (a fixed colour), [slot, shade, shine], or null (clear). Alpha says
   which: 0 clear, 1 to 6 eighths a slot, 7 eighths a fixed colour that shines, full a fixed colour. */
class Tex {
  constructor(d, at, w, h) { this.d = d; this.at = at; this.w = w; this.h = h; }
  set(x, y, c) {
    if (y < 0 || y >= this.h || c === undefined) return this;
    x = ((x % this.w) + this.w) % this.w; const i = this.at + (y * this.w + x) * 4, d = this.d;
    if (c === null) d[i + 3] = 0;
    else if (typeof c === 'number') { d[i] = (c >> 16) & 255; d[i + 1] = (c >> 8) & 255; d[i + 2] = c & 255; d[i + 3] = c > 0xffffff ? 223 : 255; }
    else { d[i] = Math.min(255, Math.round(c[1] * 127.5)); d[i + 1] = Math.round((c[2] || 0) * 255); d[i + 2] = 0; d[i + 3] = c[0] * 32; }
    return this;
  }
  box(x0, y0, x1, y1, c) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) this.set(x, y, typeof c === 'function' ? c(x, y) : c); return this; }
  /* darken or lighten what is painted already: a fold, a seam's shadow */
  tint(x, y, k) { if (y < 0 || y >= this.h) return; x = ((x % this.w) + this.w) % this.w; const i = this.at + (y * this.w + x) * 4, d = this.d; if (d[i + 3] < 200) d[i] = Math.min(255, d[i] * k); else for (let j = 0; j < 3; j++) d[i + j] = Math.min(255, d[i + j] * k); }
}
const s1 = (k, g) => [1, k, g], s2 = (k, g) => [2, k, g], s3 = (k) => [3, k], s4 = (k, g) => [4, k, g], S1 = s1(1), S2 = s2(1), S3 = s3(1), S4 = s4(1);
const shiny = (c) => c + 0x1000000;   // brass, pearl, a buckle: a fixed colour that shines

/* ---------------------------------------------------------------- surfaces */
/* a closed tube round a line of points: [x, y, z, r across, r deep] each. `face` turns the cross section */
const sweep = (pts, paint, o = {}) => (u, v) => {
  const n = pts.length - 1, t = v * n, i = Math.min(n - 1, t | 0), k = t - i, e = o.straight ? k : k * k * (3 - 2 * k) * 0.4 + k * 0.6, A = pts[i], B = pts[i + 1], c = [0, 1, 2, 3, 4].map(j => mix(A[j], B[j] == null ? B[3] : B[j], e) || 0), rz = mix(A[4] == null ? A[3] : A[4], B[4] == null ? B[3] : B[4], e);
  const P = pts[Math.max(0, i - (k < 0.5 ? 1 : 0))], Q = pts[Math.min(n, i + (k < 0.5 ? 1 : 2))]; let d = [Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]], l = Math.hypot(...d) || 1; d = d.map(x => x / l);
  /* two directions across the line: `s` along x unless the line runs that way */
  let s = Math.abs(d[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]; const dt = s[0] * d[0] + s[1] * d[1] + s[2] * d[2]; s = s.map((x, j) => x - d[j] * dt); l = Math.hypot(...s); s = s.map(x => x / l);
  const w = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]], a = (u - 0.5) * TAU, x = pw(Math.sin(a), o.p || 2) * c[3], z = pw(Math.cos(a), o.p || 2) * rz, q = paint(u, v);
  return [c[0] + s[0] * x + w[0] * z, c[1] + s[1] * x + w[1] * z, c[2] + s[2] * x + w[2] * z, q[0], q[1], q[2] == null ? 1 : q[2]];
};
/* a ball: a closed sweep up its middle */
const ball = (x, y, z, rx, ry, rz, paint) => (u, v) => { const a = (u - 0.5) * TAU, b = (v - 0.5) * Math.PI, c = Math.cos(b), q = paint(u, v); return [x + rx * c * Math.sin(a), y + ry * Math.sin(b), z + rz * c * Math.cos(a), q[0], q[1], q[2] == null ? 1 : q[2]]; };
const mir = (f) => f && ((u, v, h) => { const p = f(1 - u, v, h); return [-p[0], ...p.slice(1)]; });
/* RINGS up an axis: [y, across, deep, forward, squareness, shade]. Between two rings a steep step stays a step. */
const loft = (rings, paint, heavy) => (u, v, f) => {
  const n = rings.length - 1, t = v * n, i = Math.min(n - 1, t | 0), k = t - i, A = rings[i], B = rings[i + 1], g = (j, d) => { const a = A[j] == null ? d : A[j], b = B[j] == null ? d : B[j]; return mix(a, b, k); };
  const y = g(0); let rx = g(1), rz = mix(A[2] == null ? A[1] : A[2], B[2] == null ? B[1] : B[2], k), cz = g(3, 0);
  /* rounder between the rings than a straight line */
  const r = 1 + 0.02 * Math.sin(k * Math.PI) * (Math.abs(A[1] - B[1]) < 0.6 ? 1 : 0); rx *= r; rz *= r;
  if (f && heavy) { const h = heavy(y); rx = rx * (h[2] || 1) + (rx > 0.1 ? h[0] : 0); rz = rz * (h[2] || 1) + (rz > 0.1 ? h[1] : 0); cz += h[3] || 0; }
  const a = (u - 0.5) * TAU, p = g(4, 2), q = paint(u, y, v);
  return [rx * pw(Math.sin(a), p), y, cz + rz * pw(Math.cos(a), p), q[0], q[1], g(5, 1) * (q[2] == null ? 1 : q[2])];
};

/* ---------------------------------------------------------------- the head: 26 wide, 24 tall, 24 deep, round, with a jaw that
   narrows. Every head is the same size (the owner, 2026-12-03). A face spot is (X, Y): X is units round from the nose. */
const HP = 2.3, JAWS = [[0.03, 0.015], [0.047, 0.012], [0.014, 0.012]];
const headR = (y, jaw = 0) => { const t = Math.abs(y - 12) / 12, s = Math.pow(Math.max(0, 1 - Math.pow(t, 2.6)), 1 / 2.6), j = y < 9 ? y - 9 : 0, J = JAWS[jaw]; return [13 * s * (1 + j * J[0]), 12 * s * (1 + j * J[1])]; };
const headPt = (a, y, yr = y, jaw = 0) => { const [rx, rz] = headR(cl(yr, 0, 24), jaw); return [rx * pw(Math.sin(a), HP), y, rz * pw(Math.cos(a), HP)]; };
const headOut = (q) => { const d = [q[0], (q[1] - 12) * (q[1] < 8 ? 0 : 1), q[2]], l = Math.hypot(...d) || 1; return d.map(x => x / l); };
const off = (a, y, t, yr) => { const q = headPt(a, y, yr), o = headOut(q); return [q[0] + o[0] * t, q[1] + o[1] * t, q[2] + o[2] * t]; };
/* a spot on the face, `t` off the skin */
const onFace = (X, Y, t) => off(X / 96 * TAU, Y, t);
const NOSES = [[1.4, 1.15, 1.15, 8.1], [1.9, 1.25, 1.2, 7.9], [1.25, 1.8, 1.4, 8.3], [1.1, 0.9, 0.9, 8.2]];
const headShape = (jaw, nose) => {
  const [nx, ny, nz, nh] = NOSES[nose], skin = () => [40, 10], ear = (u, v) => [40, 10, 0.8 + 0.22 * Math.min(1, Math.abs(u - 0.52) * 5 + Math.abs(v - 0.5) * 1.6)];
  return [(u, v, h) => {
    const s = 2 * u - 1, a = Math.PI * s * (0.55 + 0.45 * s * s), y = 12 - 12 * Math.cos(Math.PI * v), q = headPt(a, y, y, jaw), X = a / TAU * 96, x = Math.abs(X);
    /* eye sockets, cheeks, a chin, a soft brow */
    const d = -0.55 * bump(x - 6, y - 11.4, 2.8, 2.6) + 0.5 * bump(x - 8.4, y - 6.2, 3, 2.4) + 0.45 * bump(x, y - 1.6, 3, 1.5) + 0.3 * bump(x - 5.6, y - 15.4, 4, 1.3) + (h ? 0.8 * bump(x - 13, y - 5, 9, 3.6) : 0), o = headOut(q);
    return [q[0] + o[0] * d, y, q[2] + o[2] * d, X, y, 0.72 + 0.28 * sm(y / 4)];
  }, mir(ball(12.9, 10.8, -0.3, 1.5, 2.7, 2.0, ear)), ball(12.9, 10.8, -0.3, 1.5, 2.7, 2.0, ear), ball(0, nh, headPt(0, nh)[2] + 0.05, nx, ny, nz, () => [44, 10])];
};

/* ---------------------------------------------------------------- the face, painted. A tile is 64 by 40 pixels, two a unit, X
   -16 to 16 and Y 0 to 20. Slots: 1 skin, 2 iris, 3 hair, 4 lips, 6 the white of an eye (the iris shows through it, so
   they can look about). */
const FW = 64, FHT = 40, EX = 6, EY = 11.3;
const faceTile = (f) => (t) => t.box(0, 0, FW - 1, FHT - 1, (i, j) => f((i + 0.5) / 2 - 16, (j + 0.5) / 2));
const EYE_SHAPES = [[2.6, 2.9, 2.3, 0], [2.85, 2.6, 2.1, 0.12], [2.55, 2.6, 2.5, -0.1], [2.7, 3.05, 2.2, 0.05]];
/* `kind` 0 open, 1 heavy, 2 shut, 3 happy. The outer corner is +x. `lash` is a softer look. */
const eyeTile = (shape, kind, lash) => faceTile((X, Y) => {
  const x = Math.abs(X) - EX, [w, h, p, tilt] = EYE_SHAPES[shape], y = Y - EY - x * tilt, e = Math.pow(Math.abs(x) / w, p) + Math.pow(Math.abs(y) / h, p);
  if (kind === 2) { const c = y + 1.2 - x * x * 0.11; return Math.abs(x) < 3 && Math.abs(c) < 0.5 ? INK : lash && x > 2 && x < 3.7 && Math.abs(c + 0.7) < 0.4 ? INK : Math.abs(x) < 2.6 && c > 0.5 && c < 1.1 ? s1(0.9) : undefined; }
  if (kind === 3) { const c = y - 0.9 + x * x * 0.24; return Math.abs(x) < 3.1 && Math.abs(c) < 0.6 ? INK : lash && x > 2.4 && x < 3.8 && Math.abs(y + 0.6) < 0.35 ? INK : undefined; }
  const lid = kind === 1 ? 0.2 + 0.05 * x : 99, top = h * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / (w + 0.55), p)), 1 / p);
  if (kind === 1 && y > lid - 0.35) return y < lid + 0.6 && Math.abs(x) < w + 0.4 ? INK : e < 1.12 ? s1(y > h * 0.75 ? 0.78 : 0.88) : undefined;
  if (y > 0 && y > top - 0.95 && y <= top + 0.35 && Math.abs(x) < w + 0.55) return INK;
  if (lash && ((x > w - 0.4 && x < w + 1.5 && y > h * 0.32 && y < h * 0.32 + 0.9) || (x > w - 0.6 && x < w + 0.8 && y > h * 0.62 && y < h * 0.62 + 0.9))) return INK;
  if (e < 1) return y > top - 1.6 ? [6, 0.78] : [6, 1];
  if (y > 0 && y > top + 0.8 && y < top + 1.3 && Math.abs(x) < w - 0.4) return s1(0.84);
  return y < 0 && e < 1.35 && Math.abs(x) < w - 0.6 ? s1(0.82) : undefined;
});
/* the iris and its light. Both lights are on the same side of both eyes, as one lamp would put them */
const irisTile = faceTile((X, Y) => {
  const c = X < 0 ? -EX : EX, x = X - c + (X < 0 ? -0.25 : 0.25), y = Y - EY + 0.15, e = Math.hypot(x / 2.3, y / 2.75);
  if ((x > -1.6 && x < -0.6 && y > 0.6 && y < 1.8) || (x > 0.8 && x < 1.3 && y > -1.5 && y < -0.9)) return WHITE;
  if (e > 1) return undefined;
  if (Math.hypot(x / 1.2, (y + 0.05) / 1.5) < 1) return 0x140c0c;
  return e > 0.84 ? s2(0.4) : y < -0.9 ? s2(1.7) : y > 1.1 ? s2(0.55) : s2(1.05);
});
/* 0 even, 1 a fine arch, 2 heavy, 3 a flat line, 4 bushy */
const browTile = (k) => faceTile((X, Y) => {
  const x = Math.abs(X) - 5.9, y = Y - 16.1, mid = k === 1 ? 0.55 - x * x * 0.1 : k === 3 ? 0 : 0.35 - (x + 0.3) * (x + 0.3) * 0.07, th = [0.72, 0.42, 0.98, 0.6, 1.1][k] * (1 - 0.35 * sm((x - 0.6) / 2.6)), w = k === 2 || k === 4 ? 3.4 : 3;
  return Math.abs(x) < w && Math.abs(y - mid) < th + (k === 4 && hash(X * 2 | 0, 3, 5) > 0.5 ? 0.4 : 0) ? s3(k === 1 ? 0.72 : 0.62 + 0.2 * hash(X * 2 | 0, Y * 2 | 0, 1)) : undefined;
});
/* `kind` 0 a small smile, 1 a grin, 2 open, 3 a flat line, 4 one side up, 5 pursed on a glass */
const mouthTile = (kind, lips) => faceTile((X, Y) => {
  const x = Math.abs(X), y = Y - 4.3, M = lips ? s4(0.5) : 0x7a2f2c, L = lips ? s4(1.3) : s1(0.78);
  if (kind === 0 || kind === 4) { const c = y + 0.5 - (kind === 4 ? (X + 1) * (X + 1) * 0.05 + X * 0.06 : X * X * 0.075); if (x < 3.4 && Math.abs(c) < 0.3) return M; if (lips ? c < -0.3 && c > -0.25 - 1.15 * Math.sqrt(Math.max(0, 1 - x * x / 6)) && x < 2.4 : x < 1.8 && c < -0.3 && c > -0.9) return L; if (lips && x < 2.4 && c > 0.3 && c < 0.95 - x * 0.18 - (x < 0.4 ? 0.3 : 0)) return s4(1.08); return x > 3.3 && x < 4 && Math.abs(c) < 0.6 ? s1(0.82) : undefined; }
  if (kind === 1) { const top = 0.75, bot = -2.5 * Math.sqrt(Math.max(0, 1 - x * x / 14)) + 0.4; if (x > 3.8 || y > top || y < bot - 0.5) return x < 4.5 && y > 0.1 && y < 1.1 && x > 3.7 ? s1(0.8) : undefined; if (y < bot || y > top - 0.5 || x > 3.3) return lips ? s4(0.8) : 0x6a2624; return y > -0.45 ? WHITE : y < bot + 1 && x < 1.7 ? 0xe0736c : 0x4a1518; }
  if (kind === 2) { const e = Math.hypot(X / 1.9, (y + 0.3) / 1.9); return e < 0.72 ? (y < -1 ? 0xd96a66 : 0x4a1518) : e < 1 ? M : undefined; }
  if (kind === 5) { const e = Math.hypot(X / 1.2, (y + 0.2) / 1); return e < 0.5 ? 0x4a1518 : e < 1 ? M : undefined; }
  return x < 2.6 && Math.abs(y + 0.4) < 0.3 ? M : x < 1.5 && y < -0.7 && y > -1.2 ? L : undefined;
});
/* what the skin wears: 1 plain, 2 freckles, 3 lines of age, 4 stubble, 5 a beauty mark, 6 painted lids, 7 age and stubble */
const skinTile = (k) => faceTile((X, Y) => {
  const x = Math.abs(X), i = Math.floor(X * 2), j = Math.floor(Y * 2);
  if (k === 2 && x > 1.6 && x < 10 && Y > 5.6 && Y < 9 - x * 0.12 && hash(i, j, 4) > 0.83) return s1(0.74);
  if (k === 5 && i === 9 && j === 12) return 0x4a2a20;
  if (k === 6 && Math.hypot((x - 6.2) / 3.2, (Y - 13.8) / 1.5) < 1) return s1(0.7);
  if ((k === 3 || k === 7) && ((x > 8.8 && x < 11 && Math.abs(Math.abs(Y - 11) - (x - 8.6) * 0.5) < 0.28) || (x < 5 && (j === 38 || (j === 35 && x < 3.6))) || (Math.abs(x - 5 + (Y - 5) * 0.55) < 0.3 && Y > 3.8 && Y < 7) || (Math.abs(x - 6) < 2 && Math.abs(Y - 7.4 - (x - 6) * 0.12) < 0.28))) return s1(0.84);
  if (k === 4 || k === 7) { const top = x > 10 ? 9.5 : x > 4 ? 5.8 : 2.4 + (x < 3.6 && Y > 5.2 && Y < 6.6 ? 9 : 0); if (Y < top) return s1(0.76 + 0.16 * hash(i, j, 1)); }
  /* a little shade under the hair, under the nose and under the lip */
  if (x < 1.4 && Y > 6 && Y < 6.6) return s1(0.8);
  if (x < 1.3 && Y > 1.9 && Y < 2.4) return s1(0.88);
  return undefined;
});
const EYE = (shape, lash, kind) => 6 + shape * 8 + (lash ? 4 : 0) + kind, FACE = [];
for (let k = 0; k < 6; k++) FACE.push(k ? skinTile(k) : () => {});
for (let s = 0; s < 4; s++) for (let l = 0; l < 2; l++) for (let k = 0; k < 4; k++) FACE.push(eyeTile(s, k, l));
const IRIS_AT = FACE.length; FACE.push(irisTile);
const BROW = FACE.length; for (let k = 0; k < 5; k++) FACE.push(browTile(k));
const MOUTH = FACE.length; for (let l = 0; l < 2; l++) for (let k = 0; k < 6; k++) FACE.push(mouthTile(k, l));
const LIDS = FACE.length; FACE.push(skinTile(6), skinTile(7));
export const faceCell = { eyes: EYE, brow: (k) => BROW + k, mouth: (k, lips) => MOUTH + (lips ? 6 : 0) + k, skin: (k) => (k === 6 || k === 7 ? LIDS + k - 6 : k) };

/* ---------------------------------------------------------------- hair and hats. A shape is a cap that swells off the head and
   two extra pieces (a bun, a tail, a brim). `line(deg, a)` is the hairline: how low the hair comes at that angle from the
   front (0 the nose, 180 the back). `th(deg, y, a)` is how thick it is. `lock` is [how many locks round, how deep, how
   they lean, how far their tips drop], so the hair breaks into locks with points, not one shell.
   Paint is 96 round and 48 up. Slots: 1 the hair or the hat, 2 the hair under a hat, 3 skin, 4 a band or a flower. */
const HT = 96, hairY = (y) => (y >= 0 ? 8 + y / 24 * 31 : Math.max(1, 8 + y * 0.5));
const cap = ({ line, th, top = 24, lock, lump, y1 = 24, hold = 7, grow = 2.2 }) => (u, v) => {
  const a = (u - 0.5) * TAU, deg = Math.abs(a) / DEG, lk = lock ? Math.pow(Math.abs(Math.sin(a * lock[0] / 2 + 0.4)), 0.75) : 0, L = Math.min(top - 0.1, line(deg, a) - (lock ? (lock[3] || 0) * (lk - 0.4) : 0)), y = L + (top - L) * Math.sin(v * Math.PI / 2);
  const lean = lock ? Math.pow(Math.abs(Math.sin(a * lock[0] / 2 + 0.4 + (y - L) * (lock[2] || 0))), 0.75) : 0, k = sm((y - L) / grow), f = sm((23.6 - y) / 6);
  let t = 0.12 + th(deg, y, a) * (0.25 + 0.75 * k) + (lock ? lock[1] * (lean - 0.5) * f * (0.35 + 0.65 * k) : 0); if (L >= top - 0.1) t = -0.9; else if (lump) t += lump * f * k * Math.sin(a * 7 + y * 0.9) * Math.sin(y * 1.05 - a * 3);
  if (y > 22 && top > 23) t = mix(t, th(90, 24, Math.PI / 2), sm((y - 22) / 1.9));   // the crown is one point, whichever side it is come at from
  const q = off(a, Math.min(y, y1), t < 0 ? t : Math.max(0.08, t), Math.max(y, hold));
  return [q[0], q[1], q[2], u * HT, hairY(y), (lock ? 1 - 0.26 * (1 - Math.min(1, lean * 1.5)) * f : 1) * (0.72 + 0.28 * sm((y - L) / 3))];
};
/* a hat: under its edge the lower part of the cap is hair (or skin), and above it the hat stands off it */
const hatOn = ({ rim, th, low, hair = 0.9, tall = 0 }) => (u, v) => {
  const a = (u - 0.5) * TAU, deg = Math.abs(a) / DEG;
  if (v < 0.36) { const L = Math.min(rim + 0.4, low(deg)), y = L + (rim + 0.6 - L) * v / 0.36, q = off(a, y, hair * sm((y - L) / 1.6) + (deg < 60 ? -0.4 : 0.1), Math.max(y, 7)); return [q[0], q[1], q[2], u * HT, 1 + v / 0.36 * 9, 0.8]; }
  const k = (v - 0.36) / 0.64, y = rim + (24 - rim) * Math.sin(k * Math.PI / 2), q = off(a, y, th(k, deg, a));
  return [q[0], q[1] + tall * sm(k * 2), q[2], u * HT, 12 + k * 28, 0.8 + 0.2 * sm(k * 5)];
};
const low = pl([[0, 99], [68, 99], [78, 11], [110, 8.5], [150, 5.5], [180, 5]]);
const hp = (u, v) => [u * 40, 41 + v * 2.4], ac = (u, v) => [u * 40, 45 + v * 2];   // the two swatches: hair, and the band or flower
const short_ = pl([[0, 19.8], [36, 19], [56, 15.8], [74, 9.8], [84, 9.6], [97, 12], [118, 9], [140, 6], [180, 5]]), tied = pl([[0, 19], [45, 18.4], [66, 14.5], [76, 10.5], [88, 11], [102, 11.4], [140, 7.4], [180, 6.4]]);
const part = (a) => mix(sm((a / DEG + 34) / 26), 0.5, sm((Math.abs(a) / DEG - 110) / 60));   // which side of the parting, and neither at the back
const curl = (n, x, y, z, r, w) => sweep(Array.from({ length: 9 }, (_, i) => [x + Math.sin(i * n) * w, y - i * 1.6, z + Math.cos(i * n) * w * 0.6, r * (i === 0 ? 0.3 : i > 6 ? (9 - i) / 3 : 1)]), hp);
const loose = pl([[0, 99], [62, 99], [70, 5], [82, -5], [180, -8]]);   // long hair, under a hat
const HAIR = [
  /* 0 short, a textured crop */ [cap({ line: short_, th: (d, y) => 0.8 + 1.9 * sm((y - 13) / 8), lock: [13, 1.7, 0.2, 1.6] })],
  /* 1 long, past the shoulders, parted in the middle */ [cap({ line: pl([[0, 20.4], [10, 19.4], [34, 16], [50, 9], [60, -2], [74, -11], [180, -14]]), th: (d, y) => 1.7 + 0.5 * sm((y - 14) / 8) - 0.5 * bump(d, y - 24, 14, 5), lock: [15, 0.9, 0.02, 2] })],
  /* 2 a bun, with a wrap round it */ [cap({ line: tied, th: () => 1.25, lock: [16, 0.55, -0.02, 0.5] }), ball(0, 27.4, -4.4, 5, 4.7, 5, (u, v) => [u * 40 + v * 12, 41 + 2.9 * v]), ball(0, 23.7, -3.9, 4, 1.2, 4, ac)],
  /* 3 a ball cap, brim forward */ [hatOn({ rim: 17, low, th: (k) => 1.5 + 0.5 * sm(k * 3) }), sweep([[0, 17.5, 9.5, 12, 0.5], [0, 17.6, 14, 11.6, 0.6], [0, 17, 18, 9.6, 0.55], [0, 16.4, 20.4, 6.4, 0.3], [0, 16.3, 21, 0.1, 0.1]], (u) => [60 + u * 30, 43, Math.abs(u - 0.5) > 0.25 ? 0.72 : 1], { p: 2.2 }), ball(0, 25.7, 0, 1.3, 0.8, 1.3, hp)],
  /* 4 buzzed, close to the head */ [cap({ line: pl([[0, 20.4], [44, 20], [60, 17], [76, 11.5], [96, 12], [140, 7.5], [180, 6.5]]), th: () => 0.42 })],
  /* 5 curly: a cloud of curls */ [cap({ line: pl([[0, 17.4], [50, 17.6], [70, 13], [100, 10.6], [140, 5.6], [180, 4.6]]), th: () => 3.5, lump: 1.1, grow: 5, lock: [9, 0.9, 0.3, 1.6] })],
  /* 6 a quiff, swept up */ [cap({ line: pl([[0, 19.2], [40, 19.2], [60, 15.4], [76, 10], [96, 12], [135, 6.4], [180, 5.4]]), th: (d, y) => 1.1 + 4.2 * sm((y - 15) / 7) * sm((100 - d) / 75), lock: [10, 1.3, 0.1, 1.2] })],
  /* 7 a bob with a fringe */ [cap({ line: pl([[0, 16.8], [38, 16.6], [48, 13], [56, 4], [70, 1.6], [180, 0.8]]), th: (d, y) => 2.1 + 1.1 * bump(0, y - 4.5, 1, 4), lock: [16, 0.6, 0, 1] })],
  /* 8 a ponytail */ [cap({ line: tied, th: () => 1.3, lock: [16, 0.55, 0.03, 0.6] }), sweep([[0, 18.6, -12.6, 0.8], [0, 20.4, -15.4, 2.6], [0, 17, -18, 3.1, 2.7], [0, 11, -17.6, 3.2, 2.5], [0, 5, -16, 2.5, 1.9], [0, 0.5, -16.6, 0.2]], hp), ball(0, 18.8, -13.6, 2.2, 2.2, 1.4, ac)],
  /* 9 a side part with a swoop */ [cap({ line: (d, a) => mix(pl([[0, 19.4], [30, 17.6], [58, 14.5], [74, 9.4], [97, 12], [135, 6], [180, 5]])(d), pl([[0, 19.4], [40, 17], [62, 14], [76, 9.4], [97, 12], [135, 6], [180, 5]])(d), part(a)), th: (d, y, a) => 1.3 + 2.8 * sm((y - 13) / 8) * part(a) * sm((165 - d) / 70), lock: [9, 1.1, 0.16, 1] })],
  /* 10 an afro */ [cap({ line: pl([[0, 17.6], [50, 17], [70, 9.5], [100, 7], [180, 4]]), th: (d, y) => 6.2 - 0.6 * sm((y - 18) / 6), lump: 0.5, grow: 11, hold: 4 })],
  /* 11 a beanie with a turn-up and a bobble */ [hatOn({ rim: 16.2, low, th: (k) => (k < 0.3 ? 2.7 - Math.pow(k / 0.3 - 0.5, 2) * 1.4 : 1.7 + 0.9 * sm((k - 0.3) * 2)), tall: 0.8 }), ball(0, 28.6, -0.6, 3.5, 3.4, 3.5, ac)],
  /* 12 shaved: never drawn */ [],
  /* 13 a flat cap */ [hatOn({ rim: 16.8, low, th: (k, d) => 1.2 + 2.6 * Math.sin(Math.min(1, k * 1.4) * Math.PI) * (0.5 + 0.5 * sm(d / 90)) }), sweep([[0, 18, 8.5, 11.5, 0.7], [0, 17.8, 13, 11, 0.8], [0, 17, 15.8, 8.8, 0.5], [0, 16.8, 16.6, 0.1, 0.1]], (u) => [60 + u * 30, 43]), ball(0, 25.4, 1.5, 1, 0.6, 1, hp)],
  /* 14 locs, to the jaw */ [cap({ line: pl([[0, 17.6], [40, 16.6], [54, 9], [64, 2], [90, -3], [180, -6]]), th: (d, y) => 2.3 + 0.7 * sm((y - 14) / 8), lock: [17, 2.2, 0.03, 3.4] }), ball(0, 23, -9, 4.4, 3.4, 3.4, hp)],
  /* 15 two braids */ [cap({ line: tied, th: (d, y) => 1.3 - 0.7 * bump(d, y - 24, 14, 6), lock: [16, 0.5, 0, 0.6] }), curl(1.6, -10.6, 7.5, 1.5, 1.9, 0.6), curl(1.6, 10.6, 7.5, 1.5, 1.9, 0.6)],
  /* 16 a flat top, faded at the sides */ [cap({ line: pl([[0, 19], [44, 19], [58, 16], [76, 10.4], [96, 12], [140, 8], [180, 7]]), th: (d, y) => 0.4 + 4.6 * sm((y - 17.6) / 2.4), y1: 23.4 })],
  /* 17 long waves */ [cap({ line: pl([[0, 19.6], [14, 18.8], [36, 15], [50, 7], [60, -2], [76, -8], [180, -11]]), th: (d, y) => 2.3 + 0.9 * Math.sin(y * 0.62 + d * 0.05) * sm((15 - y) / 8), lock: [11, 1.5, 0.12, 3] })],
  /* 18 a top knot over shaved sides */ [cap({ line: pl([[0, 19.4], [44, 19], [60, 16], [76, 10.8], [96, 12], [140, 8], [180, 7]]), th: (d, y) => 0.35 + 1.1 * sm((y - 16.4) / 1.6), lock: [13, 0.5, 0, 0] }), ball(0, 26.8, -5, 3.1, 2.9, 3.1, hp), ball(0, 24.6, -4.4, 2.2, 1, 2.2, ac)],
  /* 19 two buns up high */ [cap({ line: pl([[0, 17.4], [40, 17], [54, 12], [66, 9], [88, 11], [102, 11.4], [140, 7.4], [180, 6.4]]), th: (d, y) => 1.5 - 0.8 * bump(d, y - 24, 14, 6), lock: [15, 0.6, 0, 1.4] }), ball(-9.4, 25, -1, 4, 3.8, 4, hp), ball(9.4, 25, -1, 4, 3.8, 4, hp)],
  /* 20 combed back */ [cap({ line: pl([[0, 20.2], [24, 19.4], [44, 20], [60, 15.6], [76, 9], [97, 11.6], [135, 5.4], [180, 4]]), th: (d, y) => 1.3 + 1.2 * sm((y - 15) / 7) + 0.7 * sm((d - 120) / 40), lock: [15, 0.75, 0, 0.4] })],
  /* 21 a soft crest */ [cap({ line: pl([[0, 19.4], [44, 19.4], [60, 16], [76, 10.4], [96, 12], [140, 7.4], [180, 6]]), th: (d, y, a) => { const x = Math.abs(headPt(a, y)[0]); return 0.4 + 5.4 * sm((6.5 - x) / 4) * sm((y - 13) / 4); }, lock: [18, 1, 0.1, 0.4] })],
  /* 22 a pixie cut */ [cap({ line: (d, a) => pl([[0, 17], [40, 15.4], [56, 11], [66, 8], [80, 10.4], [100, 11.6], [140, 5.4], [180, 3.6]])(d) + 1.8 * (1 - part(a)) * sm((70 - d) / 40), th: (d, y, a) => 1.6 + 1.5 * sm((y - 14) / 8) * (0.5 + 0.5 * part(a)), lock: [12, 1.1, 0.12, 2] })],
  /* 23 a bucket hat */ [hatOn({ rim: 16.4, low, th: (k) => (k < 0.32 ? 6 - 14 * k : 1.7 + 0.9 * sm((k - 0.6) * 3)) })],
  /* 24 what is left at the sides */ [cap({ line: pl([[0, 30], [62, 30], [72, 16], [80, 9.6], [96, 11.4], [140, 5.4], [180, 4.4]]), top: 17.6, th: (d, y) => 1.7 * Math.sin(cl((y - 5) / 12.6, 0, 1) * Math.PI) * sm((d - 60) / 16), lock: [18, 0.6, 0.05, 1] })],
  /* 25 a trucker's cap: a tall foam front, a flat brim */ [hatOn({ rim: 17, low, th: (k, d) => 1.7 + 2.1 * sm(k * 3) * sm((95 - d) / 50), tall: 0.7 }), sweep([[0, 17.6, 9.5, 12.4, 0.6], [0, 17.8, 15, 12.2, 0.7], [0, 17.6, 19.6, 10.8, 0.6], [0, 17.4, 21.8, 7.4, 0.3], [0, 17.4, 22.2, 0.1, 0.1]], (u) => [60 + u * 30, 43, Math.abs(u - 0.5) > 0.25 ? 0.72 : 1], { p: 2.4 }), ball(0, 26.6, 0, 1.4, 0.8, 1.4, hp)],
  /* 26 a watch cap, rolled up short */ [hatOn({ rim: 17.6, low, hair: 1.4, th: (k) => (k < 0.42 ? 3.2 - Math.pow(k / 0.42 - 0.5, 2) * 2 : 1.6 + 0.6 * sm((k - 0.4) * 2)) })],
  /* 27 long waves and a flower */ [cap({ line: pl([[0, 19.6], [14, 18.8], [36, 15], [50, 7], [60, -4], [76, -11], [180, -14]]), th: (d, y) => 2.6 + 1.1 * Math.sin(y * 0.62 + d * 0.05) * sm((15 - y) / 8), lock: [11, 1.6, 0.12, 3] }), (u, v) => { const p = ball(12.6, 17.4, 7.4, 3.7, 3.7, 2, ac)(u, v), k = 0.72 + 0.34 * Math.abs(Math.cos(Math.atan2(p[1] - 17.4, p[0] - 12.6) * 2.5)); return [12.6 + (p[0] - 12.6) * k, 17.4 + (p[1] - 17.4) * k, p[2], p[3], p[4], k]; }, ball(13.6, 17.4, 9, 1.3, 1.3, 1, () => [70, 46])],
  /* 28 a great round afro */ [cap({ line: pl([[0, 17.6], [48, 16.6], [66, 8], [100, 4], [180, 1]]), th: (d, y) => 9.4 - 0.8 * sm((y - 18) / 6), lump: 0.6, grow: 13, hold: 2 })],
  /* 29 a scarf tied over the hair */ [hatOn({ rim: 18.2, low: pl([[0, 17.4], [50, 15], [62, 8], [80, 1], [180, -2]]), hair: 2, th: (k) => 2.2 - 0.6 * k }), sweep([[7, 18.6, -10, 0.4], [9, 18, -12, 2, 1.4], [12, 15, -13, 1.8, 0.8], [13, 11, -13.4, 0.2]], (u, v) => [u * 40, 13 + v * 6]), ball(6.4, 18.6, -11, 1.7, 1.6, 1.4, (u, v) => [u * 40, 13 + v * 4])],
];
/* 30 to 32: a ball cap, a beanie and a bucket hat over long hair */
HAIR.push([hatOn({ rim: 17, low: loose, hair: 1.6, th: (k) => 1.5 + 0.5 * sm(k * 3) }), HAIR[3][1], HAIR[3][2]], [hatOn({ rim: 16.2, low: loose, hair: 1.6, th: (k) => (k < 0.3 ? 2.7 - Math.pow(k / 0.3 - 0.5, 2) * 1.4 : 1.7 + 0.9 * sm((k - 0.3) * 2)), tall: 0.8 }), HAIR[11][1]], [hatOn({ rim: 16.4, low: loose, hair: 1.6, th: (k) => (k < 0.32 ? 6 - 14 * k : 1.7 + 0.9 * sm((k - 0.6) * 3)) })]);
export const HATS = new Set([3, 11, 13, 23, 25, 26, 29, 30, 31, 32]), SOFT = new Set([1, 2, 7, 8, 15, 17, 19, 22, 27, 29, 30, 31, 32]);   // hats take a colour of their own, and the softer styles go without a beard
/* locks painted down the cap: light and dark strands, a dark gap between locks, and a ring of shine round the crown */
const strands = (gap, shine, f) => (t) => {
  t.box(0, 0, HT - 1, 47, (x, y) => { const c = x / gap | 0, n = hash(c, 1, 0), g = mix(x % gap === 0 ? 0.74 : x % gap === 1 ? 0.9 : 1, 0.95, 0.75 * sm((y - 29) / 6)), z = 30 + 2.4 * Math.sin(x * 0.7) + 2 * n, on = shine && y > z - 2 && y < z + 1 + n * 2 && g > 0.8;
    return y > 39 ? s1((0.86 + 0.2 * hash(x >> 1, 2, 1)) * (y % 3 ? 1 : 0.9), 0.3) : s1(mix(0.84 + 0.2 * hash(x, 0, 2) + 0.08 * n, 0.92, 0.7 * sm((y - 30) / 7)) * g * (on ? shine : 1) * (y < 10 ? 1.06 : 1), on ? 0.7 : 0.3); });
  t.box(0, 44, HT - 1, 47, S4); t.box(66, 44, 74, 47, BRASS); if (f) f(t);
};
const curls = (t) => { t.box(0, 0, HT - 1, 47, (x, y) => { const j = y / 5 | 0, X = (x + (j % 2) * 3) % 6 - 2.5, Y = y % 5 - 2, d = Math.hypot(X, Y) + hash(x / 6 | 0, j, 3) * 0.9; return s1((d > 2.9 ? 0.8 : d > 1.7 ? 1.02 : 0.92) + 0.1 * hash(x, y, 1), 0.12); }); t.box(0, 44, HT - 1, 47, S4); };
const cropped = (fade, top) => (t) => { t.box(0, 0, HT - 1, 47, (x, y) => (y < fade && hash(x, y, 7) > (y - 14) / (fade - 14) ? s3(0.9) : s1(0.84 + 0.26 * hash(x, y, 2), 0.1))); if (top) t.box(0, fade, HT - 1, 40, (x, y) => s1(0.86 + 0.2 * hash(x >> 1, 0, 2) + 0.12 * hash(x, y, 1), 0.2)); t.box(0, 44, HT - 1, 47, S4); };
const hatPaint = (f) => (t) => { t.box(0, 0, HT - 1, 47, S1); t.box(0, 0, HT - 1, 10, (x, y) => s2((0.8 + 0.24 * hash(x, 0, 3)) * (y > 8 ? 0.7 : 1), 0.2)); t.box(0, 44, HT - 1, 47, S4); f(t); };
const seams = (t) => { for (let i = 0; i < 6; i++) t.box(i * 16, 12, i * 16, 41, s1(0.82)); for (let i = 0; i < 6; i++) t.set(i * 16 + 8, 30, s1(0.6)); t.box(0, 12, HT - 1, 13, s1(0.8)); t.box(60, 42, 90, 43, (x) => s1(x % 5 === 0 ? 0.8 : 0.94)); };
const hairPaint = (i) => {
  i = { 30: 3, 31: 11, 32: 23 }[i] || i;
  if (i === 5 || i === 10 || i === 28) return curls;
  if (i === 4) return cropped(24);
  if (i === 16 || i === 18 || i === 21) return cropped(29, true);
  if (i === 24) return strands(4, 0);
  if (i === 14) return strands(6, 0, (t) => { for (let c = 0; c < 16; c++) for (let y = 2; y < 34; y += 4) { t.box(c * 6 + 1, y, c * 6 + 5, y, s1(0.7)); if (c % 5 === 2 && y === 6) t.box(c * 6 + 1, y, c * 6 + 5, y + 1, BRASS); } });
  if (i === 3) return hatPaint((t) => { seams(t); t.box(40, 18, 55, 31, CREAM); t.box(40, 18, 55, 18, 0xcfc4ac); t.box(45, 20, 50, 26, 0xf0a020); t.box(45, 26, 50, 28, WHITE); t.box(51, 21, 52, 25, 0xf0a020); });
  if (i === 25) return hatPaint((t) => { t.box(0, 14, HT - 1, 41, (x, y) => (x > 30 && x < 66 ? CREAM : (x + y) % 2 ? s1(0.62) : s1(0.95))); t.box(0, 12, HT - 1, 14, s1(0.8)); t.box(40, 18, 56, 28, 0xb8372e); t.box(42, 20, 54, 26, 0xe8c25a); t.box(44, 22, 52, 24, 0xb8372e); t.box(60, 42, 90, 43, S1); });
  if (i === 11 || i === 26) return hatPaint((t) => { t.box(0, 12, HT - 1, 43, (x, y) => s1((x % 3 === 0 ? 0.74 : x % 3 === 1 ? 1.06 : 0.94) * (i === 11 && y < 21 ? 1.18 : 1) * (y === (i === 11 ? 21 : 25) ? 0.62 : 1))); if (i === 11) { t.box(0, 26, HT - 1, 28, (x, y) => ((x + y) % 4 < 2 ? S4 : S1)); t.box(0, 44, HT - 1, 47, (x, y) => s4(0.82 + 0.3 * hash(x, y, 1))); } });
  if (i === 13) return hatPaint((t) => { t.box(0, 12, HT - 1, 43, (x, y) => s1((x + y) % 4 === 0 ? 0.78 : (x - y + 96) % 6 === 0 ? 1.18 : 0.98)); for (let a = 0; a < 8; a++) t.box(a * 12, 16, a * 12, 41, s1(0.74)); });
  if (i === 23) return hatPaint((t) => { t.box(0, 12, HT - 1, 43, (x, y) => (y === 13 || y === 16 || y === 19 ? s1(0.8) : y === 21 ? s1(0.62) : s1(0.96 + 0.06 * (x % 2)))); t.box(0, 22, HT - 1, 25, S4); });
  if (i === 29) return hatPaint((t) => { t.box(0, 12, HT - 1, 43, (x, y) => { const X = (x + ((y / 6 | 0) % 2) * 4) % 8, Y = y % 6; return X > 2 && X < 5 && Y > 1 && Y < 4 ? S4 : s1(1); }); });
  return strands(i === 2 || i === 8 || i === 15 || i === 19 ? 5 : 7, 1.32);
};

/* ---------------------------------------------------------------- beards. Volume, shut round the jaw, with the mouth left clear.
   0 full, 1 trimmed, 2 goatee, 3 long, 4 moustache, 5 handlebar, 6 walrus, 7 mutton chops, 8 pencil moustache */
const chin = (deg, top, th, long = 0) => (u, v) => {
  const a = (u * 2 - 1) * deg * DEG, d = Math.abs(a) / DEG, T = top(d), lk = Math.abs(Math.sin(a * 9)), y = mix(T, -0.2, Math.sin((1 - v) * Math.PI / 2)), e = Math.min(1, (T - y) / 1.4) * sm((deg - d) / 14), n = th * e * (0.8 + 0.3 * lk), q = off(a, y, 0.1 + n, Math.max(y, 1.6));
  const w = long * sm((3.4 - y) / 3.6) * sm((70 - d) / 40);
  return [q[0] * (1 - 0.34 * w / (long || 1)), q[1] - w, q[2] + 0.2 * w, u * 60, 2 + v * 24, 0.72 + 0.28 * Math.min(1, lk * 1.4)];
};
const lip = (w, h, drop, y = 5.9, d = 1.1) => sweep(Array.from({ length: 9 }, (_, i) => { const x = (i - 4) / 4, X = x * w, k = Math.sqrt(Math.max(0.02, 1 - x * x)), q = onFace(X, y - drop * x * x + (typeof h === 'object' ? h[1] * Math.pow(Math.abs(x), 3) : 0), 0.35 * k); return [q[0], q[1], q[2], (typeof h === 'object' ? h[0] : h) * k * (Math.abs(x) < 0.1 ? 0.7 : 1), d * k]; }), (u, v) => [v * 60, 4 + u * 20]);
const jawline = pl([[0, 2.4], [14, 2.6], [24, 5.6], [48, 6.2], [64, 8], [74, 11]]);
const BEARDS = [
  [chin(84, jawline, 1.5), lip(4.4, 0.85, 0.5, 6.1)], [chin(80, pl([[0, 1.9], [16, 2.1], [26, 4.2], [50, 4.6], [66, 7], [74, 10.6]]), 0.7), lip(3.9, 0.55, 0.4, 5.9, 0.7)], [chin(24, pl([[0, 2.3], [24, 3.4]]), 1.7, 1.2), lip(3.8, 0.65, 0.6, 6, 0.9)],
  [chin(84, jawline, 2.3, 5), lip(4.8, 1.1, 0.9, 6.1, 1.5)], [null, lip(4.5, 0.8, 0.5, 6)], [null, lip(7.4, [0.95, 3.4], 1.6, 5.7, 1.2)], [null, lip(5.4, 1.75, 2.4, 5.4, 1.7)], [chin(82, pl([[0, -2], [22, -2], [34, 5.4], [50, 6.4], [66, 9], [74, 11]]), 1.7), lip(4.4, 0.8, 0.5, 6.1)], [null, lip(4, 0.42, 0.7, 5.9, 0.5)],
];

/* ---------------------------------------------------------------- glasses, and what hangs from an ear.
   0 square, 1 round, 2 shades, 3 aviators, 4 half moons low on the nose, 5 cat eye, 6 hoops, 7 studs, 8 round and tinted */
const rims = (w, h, p, y, r, tilt = 0, lens = false, sag = 0) => {
  const at = (a, k, t) => { const c = pw(Math.cos(a), p) * w * k, s = pw(Math.sin(a), p) * h * k; return onFace(6.1 + c, y + s + c * tilt - (s < 0 ? sag * (1 - c / w) : 0) * k, t); };
  const rim = (u, v) => { const a = v * TAU, b = -u * TAU, q = at(a, 1 + Math.cos(b) * r / w, 1.15 + Math.sin(b) * r * 1.2); return [...q, 2, 2]; };
  const arm = sweep([onFace(6 + w, y + h * 0.35, 1.2), onFace(6 + w + 3.4, y + h * 0.3, 1.3), onFace(20.5, y + 0.3, 1.2), onFace(26, y - 0.4, 0.8)].map(q => [...q, r * 0.9, r * 1.1]), () => [2, 2]);
  const glass = lens ? (u, v) => { const a = u * TAU, q = at(a, 1 - v, 1.1 + v * 0.25), X = pw(Math.cos(a), p) * (1 - v), Y = pw(Math.sin(a), p) * (1 - v); return [...q, 16 + X * 7, 8 + Y * 7]; } : null;
  return [mir(rim), rim, sweep([onFace(-6 + w, y + 0.7, 1.4), onFace(0, y + 1.1, 1.9), onFace(6 - w, y + 0.7, 1.4)].map(q => [...q, r]), () => [2, 2]), mir(arm), arm, mir(glass), glass];
};
const lobes = (f) => [mir(f), f];
const GLASSES = [rims(4.1, 3.3, 4.5, 11.2, 0.42), rims(3.7, 3.7, 2, 11.1, 0.34), rims(4.4, 3.2, 3.4, 11.4, 0.5, 0.06, true), rims(4.5, 3.6, 2.5, 11, 0.26, 0.02, true, 0.7), rims(3.4, 1.9, 2.6, 8.8, 0.28, 0, false, 0), rims(4.3, 3, 2.8, 11.4, 0.5, 0.2),
  lobes((u, v) => { const a = v * TAU, b = u * TAU, r = 2 + Math.cos(b) * 0.32; return [13.6 + Math.sin(b) * 0.32, 6.4 + Math.cos(a) * r, 0.2 - Math.sin(a) * r, 2, 2]; }), lobes(ball(13.9, 8.3, 0.4, 0.7, 0.7, 0.7, () => [2, 2])), rims(3.8, 3.8, 2, 11.1, 0.36, 0, true)];

/* ---------------------------------------------------------------- the body. The torso is 26 tall, then the neck. Its paint is
   128 round: 0 to 55 up the body (two a unit), 56 to 63 the collar, 64 to 79 the flaps and the hood. `cut` 1 is a finer
   frame: narrower shoulders, more waist. */
const HEM = [0, 1.5, 4, 7, 10, 13, 16, 18.5, 20.5, 22.2, 23.6, 24.6, 25.3];
const WIDE = [pl([[0, 8.7], [3, 8.4], [8, 8], [13, 8.7], [17, 9.5], [19.5, 9.8], [21, 9.6], [22.3, 8.3], [23.5, 6.3], [24.6, 4.8], [25.3, 4.3]]), pl([[0, 8.8], [3, 8.3], [8, 7], [13, 7.7], [17, 8.4], [19.5, 8.6], [21, 8.4], [22.3, 7.3], [23.5, 5.6], [24.6, 4.4], [25.3, 3.9]])];
const DEEP = [pl([[0, 5.4], [8, 5], [13, 5.5], [17.5, 5.9], [20, 5.6], [22, 5], [23.6, 4.4], [25.3, 4]]), pl([[0, 5.6], [8, 4.7], [13, 5.5], [16, 5.9], [19, 5.3], [22, 4.6], [23.6, 4], [25.3, 3.7]])];
/* the heavy shape: a belly out front, wider hips, a fuller chest */
const heavy = (y) => [y >= 23.4 ? 0.4 : 1.4 + 2.2 * bump(y - 7, 0, 7, 1), y >= 23.4 ? 0.4 : 1.1 + 4.2 * bump(y - 8, 0, 6.5, 1), 1, y >= 23.4 ? 0 : 2.3 * bump(y - 8, 0, 6.5, 1)];
const bodyAt = (cut, a, y, t, f) => { let rx = WIDE[cut](y) + t, rz = DEEP[cut](y) + t, cz = 0; if (f) { const h = heavy(y); rx += h[0]; rz += h[1]; cz = h[3]; } return [rx * pw(Math.sin(a), 2.4), y, cz + rz * pw(Math.cos(a), 2.4)]; };
/* `o.pad` how thick the cloth is, `o.hem` how low it hangs, `o.flare` how wide it stands there, `o.puff` quilted rolls */
const trunk = (cut, o) => {
  const hem = o.hem || -0.6, pad = o.pad || 0, R = HEM.map(y => { const Y = y < 7 ? mix(hem, 7, y / 7) : y, q = Math.max(0, Y), P = pad * sm((25.4 - y) / 3) + (o.flare || 0) * sm((5 - Y) / 9) + (o.puff && y < 23 ? o.puff * (HEM.indexOf(y) % 2 ? 1 : -0.6) : 0) + (o.rib && y < 1 ? -0.5 : 0); return [Y, WIDE[cut](q) + P, DEEP[cut](q) + P, 0, 2.4, y > 24 ? 0.86 : 1]; });
  const first = R[0], nk = cut ? 3.3 : 3.8;
  const rings = [[first[0] + 0.5, first[1] - 1.4, first[2] - 1.4, 0, 2.4, 0.5], ...R, [25.35, nk, nk, 0, 2, 0.7], [29, nk - 0.1, nk - 0.1, 0.3, 2, 0.72]];
  return loft(rings, (u, y, v) => [u * 128, y >= 25.34 && v > 0.9 ? 54 : cl(y < 7 ? (y - hem) / (7 - hem) * 14 : y * 2, 0.2, 51.8)], heavy);
};
/* a ring of cloth round the neck, shut at the back. v runs up the outside, over the top and down inside.
   `gap` leaves the front open (degrees each side), `out` how far the fold falls, `point` how low its corners hang */
const collar = (cut, { gap = 0, out = 1.4, tall = 1.8, point = 0, drop = 1.6, r = 0 }) => (u, v, f) => {
  const s = 2 * u - 1, a = s * (Math.PI - gap * DEG) + Math.PI, front = sm((Math.abs(((a % TAU) + TAU) % TAU - Math.PI) / DEG - 90) / 90), nk = (cut ? 3.9 : 4.4) + r + (f ? 0.4 : 0);
  const hang = drop + point * front, k = v < 0.62 ? v / 0.62 : 1 - (v - 0.62) / 0.38, R = v < 0.62 ? nk + 0.3 + out * (1 - k) * (1 - k * 0.3) : nk - 0.35, y = v < 0.62 ? 25.6 - hang + (hang + tall) * k : 24.6 + (tall + 1) * k;
  return [Math.sin(a) * R, y, Math.cos(a) * R + 0.25 * front, u * 128, 56.5 + cl(v, 0, 0.99) * 7, 0.86 + 0.14 * (1 - v)];
};
/* a soft roll round the neck: a crew neck's rib, a turtleneck, a scarf */
const roll = (cut, y, r, t, o = {}) => (u, v, f) => { const a = (u - 0.5) * TAU, b = v * TAU + 2.4, R = (cut ? 3.7 : 4.2) + r + (f ? 0.4 : 0) + t * Math.cos(b), w = o.lump ? o.lump * Math.sin(a * 3 + 1) : 0; return [Math.sin(a) * R * (o.wide || 1), y + (t * (o.tall || 1) + w) * Math.sin(b) - (o.dip || 0) * Math.max(0, Math.cos(a)), Math.cos(a) * R + 0.2, u * 128, 56.5 + v * 6.9]; };
/* a panel laid on the body: across `x0(k)` to `x1(k)` (units round from the middle) and up y0 to y1, standing `t` off it */
const panel = (cut, y0, y1, x0, x1, t, at, lean = 0) => (u, v, f) => { const k = v, y = mix(y0, y1, v) + lean * u, X = mix(x0(k), x1(k), u), e = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 12), q = bodyAt(cut, X / 8.6, y, t[0] + t[1] * e, f); return [...q, at[0] + 0.5 + u * (at[1] - 1), 64.5 + v * 15, 0.7 + 0.3 * e]; };
const num = (k) => () => k, both = (f) => [mir(f), f];
/* the hood, down between the shoulders */
const hood = (x = 0) => ball(0, 21.8, -6.2, 7 + x, 4.4, 3.1, (u, v) => [64.5 + u * 63, 64.5 + v * 15, 0.8 + 0.2 * v]);
const lapel = (cut, y0, y1, w, t = 0.5) => both(panel(cut, y0, y1, (k) => 0.4 + 3 * Math.pow(k, 0.8), (k) => 0.9 + (k > 0.72 ? mix(w, 4.6, (k - 0.72) / 0.28) : w * Math.pow(k / 0.72, 0.7)), [t, 0.35], [0, 32]));
const pocket = (cut, x0, x1, y0, y1, t, at = [32, 32]) => panel(cut, y0, y1, num(x0), num(x1), [t, 0.45], at);
/* one a kind of cloth, each in two cuts: the body, the neck, a left and a right piece, and one more */
const KINDS = {
  tee: (c) => [trunk(c, { pad: 0.35 }), roll(c, 25.1, 0.45, 0.5)],
  shirt: (c) => [trunk(c, { pad: 0.3 }), collar(c, { gap: 13, out: 2, point: 1.7 }), null, pocket(c, 2.6, 6.4, 14.5, 18.6, 0.3)],
  bare: (c) => [trunk(c, {}), null],
  hoodie: (c) => [trunk(c, { pad: 1, hem: -1.4, rib: 1 }), roll(c, 24.8, 1.6, 1.4, { dip: 1.5, tall: 1.1, wide: 1.12 }), ...both(panel(c, 2, 9, num(0), (k) => 7 - 3 * k, [1, 0.6], [0, 32])), hood()],
  sweater: (c) => [trunk(c, { pad: 0.75, hem: -1.2, rib: 1 }), roll(c, 25.2, 0.6, 0.8)],
  roll: (c) => [trunk(c, { pad: 0.85, hem: -1.2, rib: 1 }), roll(c, 26, 0.2, 1, { tall: 1.9 })],
  jacket: (c) => [trunk(c, { pad: 0.9, hem: -0.8, rib: 1 }), collar(c, { gap: 24, out: 2.4, point: 1.2, drop: 1.4, r: 0.5 }), ...both(panel(c, 11, 23.6, (k) => 2.3 + 1.2 * k, (k) => 3 + 3.2 * Math.pow(k, 0.7), [0.9, 0.5], [0, 32]))],
  blazer: (c) => [trunk(c, { pad: 0.7, hem: -4, flare: 1.2 }), collar(c, { gap: 40, out: 1.8, point: 0.6, tall: 1.2, r: 0.4 }), ...lapel(c, 9, 23.6, 3.6), pocket(c, 3, 5.6, 16.4, 18.4, 0.7)],
  coat: (c) => [trunk(c, { pad: 1.1, hem: -8.5, flare: 2.6 }), collar(c, { gap: 16, out: 2.4, tall: 2.6, drop: 1, r: 0.8 }), ...both(panel(c, -1.4, 3, num(2.8), num(7.2), [1.1, 0.7], [0, 32], 0.6)), hood(0.6)],
  puffer: (c) => [trunk(c, { pad: 1.6, hem: -1.8, puff: 0.45 }), roll(c, 26, 0.9, 1.2, { tall: 1.7 }), null, null, null],
  vest: (c) => [trunk(c, { pad: 0.5, hem: -1.6 }), collar(c, { gap: 13, out: 1.9, point: 1.6 }), ...both(panel(c, 6.4, 8.4, num(2.8), num(6.2), [0.5, 0.35], [0, 32]))],
  gilet: (c) => [trunk(c, { pad: 1.4, hem: -1.2, puff: 0.35 }), collar(c, { gap: 13, out: 2, point: 1.6 })],
  bib: (c) => [trunk(c, { pad: 0.7 }), roll(c, 25.6, 0.4, 0.9, { tall: 1.7 }), ...both(panel(c, 17.6, 20.4, num(3.4), num(5.6), [0.7, 0.4], [0, 32])), pocket(c, -3, 3, 11, 15.6, 0.7)],
  scarf: (c) => [trunk(c, { pad: 1, hem: -8, flare: 2.4 }), roll(c, 25.4, 1.4, 1.7, { lump: 0.35, dip: 0.6 }), panel(c, 9, 23, num(1.2), num(4.6), [1.3, 0.8], [0, 32]), null, null],
  dress: (c) => [trunk(c, {}), null],
  /* sat down: the skirts of a coat stop at the lap */
  blazerSit: (c) => [trunk(c, { pad: 0.7, hem: -1, flare: 0.8 }), ...KINDS.blazer(c).slice(1)], coatSit: (c) => [trunk(c, { pad: 1.1, hem: -1, flare: 1.2 }), KINDS.coat(c)[1], null, null, hood(0.6)], scarfSit: (c) => [trunk(c, { pad: 1, hem: -1, flare: 1.2 }), ...KINDS.scarf(c).slice(1)],
};
const KIND = Object.keys(KINDS);
/* the apron: a second body over the first. Its paint is clear where there is no cloth. A pocket and a bar towel stand off it. */
const apronShape = (c, towel, over) => [
  loft([-7.5, -6, -3.5, -1, 1.5, 4, 6.5, 9, 11, 13, 15, 17, 19, 21, 23].map(y => { const q = Math.max(0, y), p = 0.95 + over + (0.7 + over * 0.4) * sm((3 - y) / 9); return [y, WIDE[c](q) + p, DEEP[c](q) + p, 0, 2.4]; }), (u, y) => [u * 128, (y + 7.5) * 1.8], heavy), roll(c, 25.4, 1.1, 0.32),
  pocket(c, -5, 5, 2.4, 7.6, 0.95 + over, [0, 32]), towel ? panel(c, -5.5, 5, num(6), num(9.4), [1.1 + over * 1.2, 0.6], [32, 32]) : null, null];

/* ---------------------------------------------------------------- what the tops look like, by number.
   0 a plain tee, 1 a button-up, 2 a hoodie, 3 a striped tee, 4 an open jacket over a tee, 5 a flannel, 6 a team jersey, 7 a knit
   sweater over a collar, 8 a suit and tie, 9 a dress, 10 a polo, 11 a v-neck tee, 12 a tank top, 13 a blazer over a tee
   Seven only you wear, from the daily gift (`CONFIG.gift.pieces`): 14 an argyle sweater, 15 a fair isle sweater, 16 a waistcoat
   over a shirt, 17 a gingham shirt, 18 a cardigan over a tee, 19 a raglan, 20 a shirt with small flowers.
   Then more for the crowd: 21 a turtleneck, 22 dungarees over a tee, 23 a denim jacket, 24 a raincoat, 25 a puffer, 26 a long coat and a
   scarf, 27 a henley, 28 a gilet over a shirt, 29 a linen shirt, 30 a two colour jacket, 31 a wrap top.
   And for the regulars: 32 a flannel with braces, 33 a cardigan and pearls, 34 a suit with an open collar and a medallion
   Nothing a guest wears has a print on it (the owner, 2026-12-07).
   Slots: 1 the cloth, 2 its second colour, 3 skin, 4 a third colour (a scarf, a lining, a tie). */
export const TOPS = ['tee', 'shirt', 'hoodie', 'tee', 'jacket', 'shirt', 'tee', 'sweater', 'blazer', 'dress', 'shirt', 'bare', 'bare', 'blazer', 'sweater', 'sweater', 'vest', 'shirt', 'sweater', 'tee', 'shirt', 'roll', 'bib', 'jacket', 'coat', 'puffer', 'scarf', 'tee', 'gilet', 'shirt', 'jacket', 'dress', 'shirt', 'sweater', 'blazer'];
const ISLE = ['1010', '0100', '1010'], fl = Math.floor;
/* cloth that is a pattern all over, on bodies and sleeves alike. They meet round the back (128 divides by each) */
const WOVEN = {
  3: (x, y) => (fl(y / 6) % 2 ? S1 : S2),
  5: (x, y) => { const a = x % 16, b = y % 16, w = a < 5, h = b < 5; return a === 10 || b === 10 ? s1(1.34) : w && h ? s1(0.36) : w || h ? ((x + y) % 2 ? s1(0.52) : s1(0.68)) : S1; },
  7: (x, y) => (x % 8 === 0 ? s1(0.74) : x % 8 < 4 ? s1(((x % 8) + y) % 4 < 2 ? 1.1 : 0.92) : s1((x + y) % 2 ? 0.92 : 1)),
  14: (x, y) => { const d = Math.abs((x + 8) % 16 - 7.5) / 8 + Math.abs((y + 4) % 18 - 8.5) / 9; return d < 0.72 ? ((x + y) % 2 ? S2 : s2(0.9)) : d > 1.0 && d < 1.16 ? s1(1.6) : (x + y) % 2 ? S1 : s1(0.93); },
  15: (x, y) => { const X = x >> 1, Y = (y >> 1) % 26, st = (x + y) % 2 ? 1 : 0.94; if (Y === 6 || Y === 12 || Y === 16 || Y === 22) return s2(st); if (Y >= 7 && Y <= 11) { const d = Math.abs(X % 8 - 3.5) + Math.abs(Y - 9); return d < 2 ? s2(st) : d > 3.4 && d < 4.6 ? s1(1.5) : s1(0.72 * st); } if (Y >= 18 && Y <= 20) return ISLE[Y - 18][X % 4] === '1' ? s2(st) : s1(st); return (X + Y) % 4 === 0 && Y < 5 ? s2(st) : s1(st); },
  16: (x, y) => ((x + y) % 4 === 0 ? s1(0.84) : (x - y + 128) % 8 === 0 ? s1(1.2) : S1),
  17: (x, y) => { const a = x % 8 < 4, b = y % 8 < 4; return a && b ? S1 : a || b ? s1((x + y) % 2 ? 1.5 : 1.62) : S2; },
  18: (x, y) => (x % 4 === 0 ? s1(0.8) : s1(y % 4 === (x % 4) ? 1.06 : 0.96)),
  20: (x, y) => { const row = fl(y / 12), i = (x + (row % 2) * 8) % 16 - 7, j = y % 12 - 5, d = Math.abs(i) + Math.abs(j); return Math.abs(i) < 1 && Math.abs(j) < 1 ? BRASS : d < 4 && !(Math.abs(i) === Math.abs(j) && d > 1) && d > 0 ? s2(d === 3 ? 0.88 : 1) : (i === 4 && (j === -2 || j === -3)) || (i === 3 && j === -3) || (i === -4 && j === 3) ? s1(1.65) : (i === 7 && j === 5) ? s2(0.8) : S1; },
  23: (x, y) => s1((x + y * 3) % 5 === 0 ? 0.86 : 0.98 + 0.08 * hash(x, y >> 2, 1)),
  29: (x, y) => s1((x % 3 === 0 ? 0.94 : 1) * (y % 4 === 0 ? 0.96 : 1)),
};
WOVEN[32] = WOVEN[5]; WOVEN[33] = WOVEN[18]; WOVEN[21] = (x, y) => (x % 6 === 0 ? s1(0.82) : s1((x + y) % 2 ? 0.95 : 1.02));
const button = (P, x, y, c = CREAM) => { P(x, y, x + 1, y + 1, c); P(x, y - 1, x + 1, y - 1, s1(0.7)); };
const torsoPaint = (kind) => (t) => {
  const W = WOVEN[kind] || (() => S1), tucked = [1, 5, 10, 17, 20, 29, 32].includes(kind), rib = (x) => s1(x % 3 ? 0.94 : 0.72);
  t.box(0, 0, 127, 55, W); t.box(0, 52, 127, 55, (x, y) => s3(y < 54 ? 0.84 : 0.96));
  /* F paints the front in columns 0 to 39, the middle between 19 and 20. B the same on the back. R a ring all the way round */
  const F = (x0, y0, x1, y1, c) => t.box(44 + x0, y0, 44 + x1, y1, c), B = (x0, y0, x1, y1, c) => { for (let x = x0; x <= x1; x++) t.box(19 - x + 128, y0, 19 - x + 128, y1, c); }, R = (y0, y1, c) => t.box(0, y0, 127, y1, c), M = (x0, y0, x1, y1, c) => { F(x0, y0, x1, y1, c); F(39 - x1, y0, 39 - x0, y1, c); };
  const collarIs = (c) => t.box(0, 56, 127, 63, c), flap = (c, x0 = 0) => { t.box(x0, 64, x0 + 31, 79, c); }, edge = (x0, k, c = 1) => { t.box(x0, 64, x0 + 31, 65, [c, k]); t.box(x0, 78, x0 + 31, 79, [c, k]); t.box(x0, 64, x0 + 1, 79, [c, k]); t.box(x0 + 30, 64, x0 + 31, 79, [c, k]); };
  /* a front that opens on what is under it, `w(y)` columns each side of the middle */
  const open = (y0, w, c, trim) => { for (let y = y0; y <= 51; y++) { const h = w(y); F(20 - h, y, 19 + h, y, c); if (trim) { F(19 - h, y, 19 - h, y, trim); F(20 + h, y, 20 + h, y, trim); } } };
  const placket = (y0, y1, c = CREAM) => { F(17, y0, 22, y1, (x, y) => { const q = W(x, y); return typeof q === 'number' ? q : [q[0], q[1] * 1.05]; }); F(17, y0, 17, y1, s1(0.66)); F(22, y0, 22, y1, s1(0.82)); for (let y = y0 + 4; y < y1 - 2; y += 8) button(F, 19, y, c); };
  /* what the shapes stand off the body start as the cloth itself */
  collarIs(W); flap(W); flap(W, 32); t.box(64, 64, 127, 79, W);
  if (tucked) { R(0, 3, (x, y) => (y === 3 ? 0x4a382c : y === 0 ? 0x16100c : INK)); F(17, 0, 22, 3, shiny(BRASS)); F(18, 1, 21, 2, INK); for (const x of [6, 32]) F(x, 0, x + 1, 3, s1(0.5)); }
  else if (kind !== 9 && kind !== 31) { R(0, 0, s1(0.7)); R(1, 1, s1(0.9)); R(2, 2, s1(0.78)); }
  if ([0, 3, 6, 11, 12, 19, 27].includes(kind)) collarIs((x, y) => s1(y % 2 ? 0.78 : 0.88));
  if ([1, 5, 17, 29, 32].includes(kind)) { open(46, (y) => 1 + (y - 46 >> 1), S3); placket(4, 46); collarIs((x, y) => { const q = W(x, y); return typeof q === 'number' ? q : [q[0], q[1] * 1.14]; }); t.box(0, 57, 127, 57, s1(0.76)); edge(32, 0.72); t.box(34, 74, 61, 75, s1(0.8)); button((a, b, c, d, k) => t.box(a, b, c, d, k), 47, 74); B(0, 40, 39, 40, s1(0.74)); B(19, 4, 20, 40, s1(0.88)); }
  if (kind === 32) { M(5, 4, 8, 51, 0x3a2a22); M(5, 4, 5, 51, 0x5a4434); B(17, 30, 22, 36, 0x3a2a22); for (let y = 4; y < 52; y++) { const w = y < 30 ? 4 + y * 0 : 0; B(9 + (y < 32 ? 0 : (32 - y) >> 1), y, 12 + (y < 32 ? 0 : (32 - y) >> 1), y, 0x3a2a22); B(27 + (y < 32 ? 0 : (y - 32) >> 1), y, 30 + (y < 32 ? 0 : (y - 32) >> 1), y, 0x3a2a22); } M(5, 4, 8, 6, shiny(BRASS)); }
  if (kind === 2) { R(0, 5, rib); collarIs((x, y) => s1(y < 60 ? 0.84 : 0.7)); open(46, (y) => y - 45, S3); flap((x, y) => s1((x + y) % 2 ? 0.92 : 0.96)); edge(0, 0.66); t.box(64, 64, 127, 79, (x) => s1(x === 95 ? 0.66 : 0.88)); for (const x of [15, 23]) { F(x, 28, x + 1, 46, CREAM); F(x, 26, x + 1, 27, BRASS); F(x + 1, 30, x + 1, 46, 0xcfc8b8); } }
  if (kind === 4 || kind === 23 || kind === 30) {
    /* open over a tee: the zip or the buttons down each side, pockets, the lining at the neck */
    R(0, 5, kind === 23 ? s1(0.86) : kind === 30 ? (x) => (x % 3 ? S2 : s2(0.74)) : rib); open(0, (y) => 5 + (y >> 4), kind === 30 ? CREAM : S2, kind === 23 ? s1(0.7) : shiny(0xb8bcc4)); F(14, 44, 25, 51, (x, y) => (y > 47 && x > 44 + 15 && x < 44 + 24 ? S3 : kind === 30 ? 0xd8d0c0 : s2(0.84)));
    for (const x of [0, 32]) edge(x, 0.72); collarIs(kind === 30 ? (x) => (x % 3 ? S2 : s2(0.74)) : (x, y) => s1(y === 57 ? 0.7 : 1.08, 0.3));
    if (kind === 4) { t.box(0, 6, 127, 51, (x, y) => (t.d[t.at + (y * 128 + x) * 4 + 3] === 32 ? s1(1, 0.45) : undefined)); M(4, 12, 11, 13, s1(0.6)); M(4, 14, 11, 14, shiny(0xb8bcc4)); B(0, 38, 39, 38, s1(0.7)); }
    if (kind === 23) { M(3, 26, 11, 34, s1(1.12)); M(3, 34, 11, 35, s1(0.7)); M(3, 26, 11, 26, s1(0.7)); for (const x of [6, 32]) button(F, x, 31, shiny(0xc98a4a)); M(12, 6, 12, 40, 0xd89a4a); for (let y = 8; y < 44; y += 8) button(F, 11, y, shiny(0xc98a4a)); B(0, 38, 39, 38, 0xd89a4a); B(9, 6, 9, 38, 0xd89a4a); B(30, 6, 30, 38, 0xd89a4a); t.box(2, 66, 29, 66, 0xd89a4a); }
    if (kind === 30) { M(4, 10, 11, 12, S2); for (let y = 8; y < 36; y += 8) button(F, 11, y, CREAM); }
  }
  if (kind === 6) {
    R(0, 5, (x, y) => (y === 5 ? CREAM : S2)); collarIs((x, y) => (y < 60 ? S2 : CREAM)); const seven = ['11111', '00011', '00110', '00110', '01100', '01100', '01100'];
    for (const P of [F, B]) seven.forEach((r, i) => [...r].forEach((c, j) => { if (c === '1') P(P === B ? 27 - j * 3 - 2 + 2 : 12 + j * 3, 38 - i * 3 - 2, (P === B ? 27 - j * 3 - 2 + 2 : 12 + j * 3) + 2, 38 - i * 3, WHITE); }));
    M(0, 6, 1, 40, S2); B(12, 42, 27, 45, WHITE);
  }
  if (kind === 7 || kind === 14 || kind === 15) { R(0, 5, rib); R(6, 6, s1(0.66)); collarIs(rib); if (kind === 7) { for (let x = 12; x < 28; x += 8) for (let y = 7; y < 50; y++) { const k = Math.sin(y * 0.55), a = Math.round(k * 2); F(x, y, x + 5, y, s1(0.8)); F(x + 2 + a, y, x + 3 + a, y, s1(1.2)); F(x + 2 - a, y, x + 3 - a, y, s1(k > 0 ? 1.02 : 1.2)); } M(14, 48, 17, 51, S2); } }
  if (kind === 21) { R(0, 5, rib); collarIs((x) => s1(x % 4 ? 0.98 : 0.76)); }
  if (kind === 8 || kind === 34) {
    const sh = kind === 8 ? WHITE : CREAM; open(22, (y) => Math.min(9, 1 + ((y - 22) >> 2) + (y > 40 ? 1 : 0)), sh, s1(0.62));
    if (kind === 8) { F(17, 24, 22, 45, (x, y) => ((x + y) % 6 < 2 ? s4(0.74) : S4)); F(16, 44, 23, 47, s4(0.8)); F(18, 22, 21, 23, S4); collarIs(WHITE); F(14, 48, 25, 51, WHITE); }
    else { for (let y = 30; y < 52; y++) { const h = 1 + ((y - 30) * 0.42 | 0); F(20 - h, y, 19 + h, y, S3); } for (let i = 0; i < 9; i++) { F(19 - i, 34 + i * 2, 19 - i, 35 + i * 2, shiny(0xf0c040)); F(20 + i, 34 + i * 2, 20 + i, 35 + i * 2, shiny(0xf0c040)); } F(17, 28, 22, 33, shiny(0xf0c040)); F(18, 29, 21, 32, 0xb8862a); collarIs(CREAM); }
    button(F, 19, 17, INK); button(F, 19, 9, INK); F(19, 0, 19, 21, s1(0.66)); M(3, 11, 10, 12, s1(0.62)); M(3, 13, 10, 13, s1(1.14)); edge(0, 0.72); flap((x, y) => (y > 73 ? (kind === 8 ? S4 : BRASS) : s1(0.7)), 32); B(19, 0, 20, 14, s1(0.6)); M(0, 6, 0, 44, s1(0.84));
  }
  if (kind === 13) { open(18, (y) => Math.min(10, 1 + ((y - 18) >> 1)), S2, s1(0.66)); F(13, 46, 26, 51, (x, y) => (y > 48 ? S3 : s2(0.8))); collarIs(s1(0.96)); button(F, 19, 13, INK); F(19, 0, 19, 17, s1(0.66)); M(3, 11, 10, 12, s1(0.62)); M(3, 13, 10, 13, s1(1.14)); edge(0, 0.72); flap((x, y) => (y > 74 ? S2 : s1(0.7)), 32); B(19, 0, 20, 14, s1(0.6)); }
  /* a neckline cut in the cloth itself: half its width by row from the top down */
  const neckline = (hs, c) => hs.forEach((h, i) => { const y = 51 - i; F(20 - h, y, 19 + h, y, S3); F(18 - h, y, 19 - h, y, c); F(20 + h, y, 21 + h, y, c); if (i === hs.length - 1) F(18 - h, y - 2, 21 + h, y - 1, c); });
  if (kind === 9) { neckline([13, 13, 12, 12, 11, 11, 10, 8, 6], s1(0.8)); R(48, 51, (x) => (Math.abs(x - 64) < 30 || x > 118 || x < 10 ? S3 : S1)); neckline([13, 13, 12, 12, 11, 11, 10, 8, 6], s1(0.8)); R(3, 5, s1(0.62)); F(18, 2, 23, 6, shiny(BRASS)); for (let x = 2; x < 128; x += 9) t.box(x, 6, x, 12, s1(0.8)); }
  if (kind === 31) { for (let y = 26; y < 52; y++) { const a = (y - 26) >> 1; F(20 - (a * 0.8 | 0), y, 20 + (a * 0.9 | 0), y, S3); F(18 - (a * 0.8 | 0), y, 19 - (a * 0.8 | 0), y, s1(0.74)); F(21 + (a * 0.9 | 0), y, 22 + (a * 0.9 | 0), y, s1(1.2)); } R(4, 9, S2); R(4, 4, s2(0.7)); F(9, 0, 12, 9, s2(0.86)); for (let i = 0; i < 6; i++) F(12 + i * 3, 10 + i * 2, 13 + i * 3, 11 + i * 2, s1(0.78)); }
  if (kind === 10) { open(34, () => 3, s1(0.86), s1(0.66)); open(46, (y) => 1 + ((y - 46) >> 1), S3); button(F, 19, 36); button(F, 19, 42); collarIs((x, y) => (y === 57 ? CREAM : s1(1.16))); flap((x, y) => W(x, y), 32); F(27, 30, 29, 32, CREAM); }
  if (kind === 11) { neckline([10, 10, 9, 9, 8, 8, 7, 6, 6, 5, 4, 4, 3, 2, 1], s1(0.76)); }
  if (kind === 27) { open(32, () => 3, s1(1.16), s1(0.66)); for (const y of [34, 39, 44]) button(F, 19, y); F(18, 47, 21, 51, S3); R(1, 2, s1(0.8)); }
  if (kind === 12) { R(44, 51, S3); neckline([10, 10, 10, 10, 9, 9, 9, 9, 8, 7, 6, 5], s1(0.78)); for (const P of [F, B]) { P(9, 44, 12, 51, S1); P(27, 44, 30, 51, S1); P(9, 44, 9, 51, s1(0.78)); P(30, 44, 30, 51, s1(0.78)); } B(13, 44, 26, 47, S1); R(43, 43, (x) => (t.d[t.at + (43 * 128 + x) * 4 + 3] === 32 ? s1(0.8) : undefined)); }
  if (kind === 16) {
    /* the shirt in the V and its collar, the points, five buttons, a watch chain */
    open(26, (y) => Math.min(11, 1 + ((y - 26) >> 1)), CREAM, s1(0.62)); F(19, 28, 19, 47, 0xcfc6b2); for (const y of [32, 40]) button(F, 19, y, 0xb8ad98); F(18, 48, 21, 51, S3); collarIs((x, y) => (y === 57 ? 0xd8cfbc : WHITE)); F(19, 0, 19, 27, s1(0.6)); for (let y = 3; y < 26; y += 5) button(F, 20, y, S2);
    flap((x, y) => s1(0.7)); edge(0, 1.2); for (let i = 0; i < 7; i++) F(21 + i, 14 - Math.round(Math.sin(i / 6 * Math.PI) * 4), 21 + i, 15 - Math.round(Math.sin(i / 6 * Math.PI) * 4), shiny(BRASS)); R(0, 1, s1(0.66)); B(0, 0, 39, 51, S2); B(14, 14, 25, 16, s1(0.8));
  }
  if (kind === 18 || kind === 33) {
    open(0, () => 5, kind === 33 ? CREAM : S2, S1); M(11, 0, 14, 51, s1(0.8)); M(11, 0, 11, 51, s1(0.62)); for (let y = 6; y < 40; y += 9) button(F, 26, y, kind === 33 ? shiny(0xf4ead8) : 0x5a3a22); R(0, 5, (x) => (Math.abs(x - 63.5) < 5 ? undefined : rib(x))); M(2, 14, 9, 15, s1(0.66)); F(16, 46, 23, 51, S3); collarIs((x) => s1(x % 3 ? 0.94 : 0.76));
    if (kind === 33) for (let i = -5; i <= 5; i++) { const y = 44 - Math.round(Math.sqrt(30 - i * i) * 0.9); F(19 + i * 2, y, 20 + i * 2, y + 1, i % 2 ? shiny(0xfff6e8) : shiny(0xe8dcc8)); }
  }
  if (kind === 19) { t.box(0, 26, 127, 51, (x, y) => { const d = Math.min(Math.abs(x - 31.5), Math.abs(x - 95.5)); return d < (y - 24) * 0.62 ? (d > (y - 24) * 0.62 - 1.2 ? s2(0.74) : S2) : undefined; }); collarIs((x, y) => s2(y % 2 ? 0.86 : 1)); R(0, 1, s1(0.8)); M(6, 26, 7, 27, s2(1)); }
  if (kind === 20) { open(28, (y) => 1 + ((y - 28) >> 2), S3, s1(0.62)); F(19, 4, 19, 28, s1(0.66)); for (let y = 7; y < 28; y += 8) button(F, 20, y); collarIs((x, y) => (y === 57 ? s1(0.7) : s1(1.2))); edge(32, 0.72); }
  if (kind === 22) {
    /* the bib, its straps and buckles over a tee. The pocket on the chest is a shape. */
    R(0, 30, S2); F(6, 30, 33, 40, S2); M(6, 40, 11, 51, S2); F(6, 40, 33, 40, s2(0.7)); M(6, 30, 6, 40, s2(0.7)); R(30, 30, (x) => (x > 50 && x < 78 ? undefined : s2(0.7))); B(8, 30, 13, 51, S2); B(26, 30, 31, 51, S2); collarIs((x) => s1(x % 4 ? 0.98 : 0.76)); flap(s2(0.86)); t.box(4, 66, 27, 77, shiny(BRASS)); t.box(9, 69, 22, 74, s2(0.7)); flap((x, y) => (y > 77 || y < 66 || x < 34 || x > 61 ? s2(0.7) : y === 74 ? CREAM : S2), 32); F(0, 6, 1, 28, s2(0.7)); F(38, 6, 39, 28, s2(0.7));
  }
  if (kind === 24) { t.box(0, 0, 127, 79, (x, y) => (y > 51 && y < 56 ? undefined : s1(1, 0.55))); F(17, 0, 22, 51, s1(1.08, 0.55)); F(17, 0, 17, 51, s1(0.7)); F(22, 0, 22, 51, s1(0.8)); for (let y = 5; y < 50; y += 11) { F(18, y, 21, y + 1, shiny(0xd8dde2)); } R(0, 1, s1(0.72)); R(38, 38, s1(0.74)); edge(0, 0.68); t.box(0, 74, 31, 75, s1(0.68)); collarIs((x, y) => (y > 60 ? S4 : s1(1.06, 0.5))); t.box(64, 74, 127, 79, S4); }
  if (kind === 25) { for (let j = 0; j < 7; j++) R(2 + j * 7, 2 + j * 7, s1(0.62)); t.box(0, 0, 127, 51, (x, y) => ((y - 2) % 7 === 5 ? s1(1.18, 0.4) : undefined)); F(18, 0, 21, 51, s1(0.7)); F(19, 0, 20, 51, (x, y) => (y % 2 ? shiny(0xc8ccd2) : 0x6a6e74)); collarIs((x, y) => (y === 59 ? s1(0.64) : y > 61 ? S4 : S1)); M(4, 8, 5, 16, s1(0.56)); }
  if (kind === 26) { t.box(0, 0, 127, 51, (x, y) => s1((x + y) % 3 === 0 ? 0.92 : 1)); F(21, 0, 21, 46, s1(0.62)); for (let y = 12; y < 44; y += 9) { button(F, 16, y, INK); button(F, 24, y, INK); } M(3, 13, 10, 14, s1(0.64)); collarIs((x) => (x % 16 < 3 ? CREAM : x % 2 ? S4 : s4(0.88))); flap((x, y) => (y < 67 ? (x % 3 ? S4 : null) : y === 70 || y === 71 || y === 74 ? CREAM : x % 2 ? S4 : s4(0.88))); B(14, 6, 25, 8, s1(0.8)); }
  if (kind === 28) { for (let j = 0; j < 7; j++) R(2 + j * 7, 2 + j * 7, s2(0.6)); t.box(0, 0, 127, 51, (x, y) => { const j = (y - 2) % 7; return j === 0 ? s2(0.58) : j === 5 ? s2(1.2, 0.3) : s2(1, 0.2); }); open(0, (y) => 2 + (y > 40 ? (y - 40) >> 1 : 0), S1, shiny(0xc8ccd2)); for (let y = 5; y < 44; y += 9) button(F, 19, y); F(18, 47, 21, 51, S3); M(4, 9, 11, 10, s2(0.56)); M(0, 24, 1, 51, s2(0.56)); collarIs((x, y) => s1(y === 57 ? 0.7 : 1.1)); }
  /* the way cloth hangs: a crease from each armpit, a pull at the waist, soft shade down the sides */
  for (let y = 4; y < 46; y++) for (let x = 0; x < 128; x++) { const side = Math.abs(((x + 32) % 64) - 32), q = 32 - side; let k = 1; if (Math.abs(q - (44 - y) * 0.55) < 0.8 && y > 30) k = 0.88; if (q < 3) k *= 0.93; if (k !== 1) t.tint(x, y, k); }
};
const apronPaint = (t) => {
  const at = (x0, y0, x1, y1, c) => t.box(44 + x0, y0, 44 + x1, y1, c), cl_ = (x, y) => s1((x + y) % 2 ? 0.96 : 1.02);
  t.box(0, 0, 127, 79, null); at(1, 0, 38, 32, cl_); at(-5, 0, 0, 24, cl_); at(39, 0, 44, 24, cl_); at(9, 33, 30, 52, cl_); at(8, 33, 8, 40, cl_); at(31, 33, 31, 40, cl_); at(7, 33, 7, 36, cl_); at(32, 33, 32, 36, cl_);
  t.box(0, 24, 127, 26, s1(0.7)); at(-5, 0, 44, 1, s1(1.4)); at(9, 51, 30, 52, s1(1.45)); at(9, 33, 9, 50, s1(1.35)); at(30, 33, 30, 50, s1(1.35)); at(9, 48, 11, 50, shiny(BRASS)); at(28, 48, 30, 50, shiny(BRASS));
  at(23, 43, 28, 46, CREAM); at(24, 44, 27, 45, 0x8a6a3a);   // a name badge
  for (const s of [0, 1]) { t.box(s ? 122 : 2, 14, s ? 125 : 5, 24, s1(1.1)); } t.box(126, 21, 129, 27, s1(1.35));   // the bow at the back
  t.box(0, 56, 127, 63, s1(1.35)); t.box(0, 64, 31, 79, (x, y) => (y > 77 || y < 66 || x < 2 || x > 29 ? s1(1.4) : x === 15 || x === 16 ? s1(0.7) : cl_(x, y))); t.box(6, 74, 8, 79, 0xe8c25a); t.box(6, 79, 8, 79, 0xf0a0a0);
  t.box(32, 64, 63, 79, (x, y) => (y === 66 || y === 68 ? 0xc0392b : (x + y) % 2 ? 0xf2ede2 : 0xe6dfd0));
};
/* ---------------------------------------------------------------- below the belt. 0 trousers, 1 jeans, 2 shorts, 3 a skirt, 4 a skirt
   sat down in, 5 a dress's skirt, 6 the same sat down in. Slots: 1 the cloth, 2 the belt or the top's own hem */
const skirt = (cut, long, wide, sit) => (u, v, f) => {
  const s = (1 - v) * long, q = sm(s / long), a = (u - 0.5) * TAU, fold = 1 + 0.035 * q * Math.sin(a * 9), rx = (8.5 - (cut ? 0.2 : 0) + wide * q + (f ? 2 : 0)) * fold, rz = (5.4 + wide * 0.75 * q + (f ? 3 : 0)) * fold, x = rx * pw(Math.sin(a), 2.3), z = rz * pw(Math.cos(a), 2.3), uv = [u * 64, 1 + v * 30, 0.8 + 0.2 * v];
  if (!sit) return [x, 1.4 - s, z + (f ? 0.8 : 0), ...uv];
  /* over the knees: the front runs forward along the thighs, the back stays under */
  const b = sm(s / 5) * 1.36, y0 = 1.4 - Math.min(s, 2.4), L = Math.max(0, s - 2.4), Z = z * mix(1, 0.62, q);
  return [x, y0 - L * Math.cos(b) + Z * Math.sin(b) * 0.98, Z * Math.cos(b) + L * Math.sin(b) + (f ? 0.8 : 0), ...uv];
};
const seatOf = (c) => loft([[-5.4, 0.1, 0.1, 0], [-5, 2.2, 2.4, 0, 2.2, 0.8], [-3.6, 5.6, 3.2, -0.2, 2.4], [-1.6, 8, 3.9, -0.1, 2.4], [0.2, 8.4, 4.9, 0, 2.4], [1.4, 8.3 - c * 0.2, 5, 0, 2.4]], (u, y) => [u * 64, cl(17 + y * 2.4, 1, 20)], (y) => { const k = sm((y + 6.5) / 4); const b = sm((y + 1.6) / 2.4); return [1.5 * k, 0.4 * k + 1.1 * b, 1, 0.9 * b]; });
const HIPS = [(c) => [seatOf(c)], (c) => [skirt(c, 11.5, 3)], (c) => [skirt(c, 12, 2.2, 1)], (c) => [skirt(c, 13.5, 4.6)], (c) => [skirt(c, 13, 3, 1)]];
const hipsPaint = (k) => (t) => {
  t.box(0, 0, 63, 31, S1); const st = k === 1 ? 0xb07c40 : s1(0.76);
  if (k <= 2) { t.box(32, 5, 32, 16, s1(0.76)); if (k === 1) t.box(34, 8, 34, 16, s1(1.3)); for (const x of [18, 45]) for (let i = 0; i < 6; i++) t.set(x + (x < 32 ? i : -i) - 2, 16 - i, st); t.box(63, 2, 64, 16, s1(0.7)); for (const x of [52, 4]) { t.box(x, 8, x + 7, 14, s1(k === 1 ? 1.1 : 0.94)); t.box(x, 14, x + 7, 14, st); t.box(x, 8, x, 14, st); t.box(x + 7, 8, x + 7, 14, st); } t.box(0, 17, 63, 20, s1(0.86)); }
  else t.box(0, 0, 63, 31, (x, y) => (y < 2 ? s1(0.72) : y === 3 ? s1(1.2) : y > 28 ? s1(0.76) : x % 7 === 0 ? s1(0.78) : x % 7 === 1 ? s1(0.92) : S1));
};

/* ---------------------------------------------------------------- the limbs hang from a joint. A joint (an elbow, a knee) is a
   ball on the LOWER half only, as wide as the limb. The upper half stops open there, so the two meet in a smooth line however
   far it bends. Rings are [y, across, deep, forward]. Paint is 32 round and 32 up, two a unit, from `y0`. */
/* a limb is eleven rings: a short list is filled in where its rings are furthest apart */
const eleven = (R) => { R = R.slice(); while (R.length < 11) { let b = 0; for (let i = 1; i < R.length - 1; i++) if (Math.abs(R[i + 1][0] - R[i][0]) > Math.abs(R[b + 1][0] - R[b][0])) b = i; const A = R[b], B = R[b + 1], m = (j, d) => ((A[j] == null ? d : A[j]) + (B[j] == null ? d : B[j])) / 2; R.splice(b + 1, 0, [m(0), m(1), (A[2] == null ? A[1] : A[2]) / 2 + (B[2] == null ? B[1] : B[2]) / 2, m(3, 0), 2, m(5, 1)]); } return R; };
const limb = (R, y0, k0, k1) => loft(eleven(R), (u, y) => [u * 32, cl((y - y0) * 2 + 0.2, 0.1, 31.9)], (y) => [0, 0, mix(k0, k1, sm((y + 12) / 12))]);
const top = (r, y, h) => [[y, r], [y + h * 0.55, r * 0.86], [y + h * 0.88, r * 0.5], [y + h, 0.01]];
const A0 = -12, ARM = (R) => limb(R, A0, 1.06, 1.2), FORE = (R) => limb(R, A0, 1.03, 1.14), LEG = (R) => limb(R, -13.5, 1.1, 1.24), SHIN = (R) => limb(R, -13, 1.04, 1.12);
const LIMBS = {
  /* upper arms: a long sleeve, a short one, a bare arm, a quilted one, a loose one */
  arm: ARM([[-10, 2.3], [-8, 2.45], [-5.5, 2.5], [-3, 2.65], [-0.8, 2.7], ...top(2.6, 0.4, 1.9)]), armShort: ARM([[-10, 2.1], [-6.4, 2.25], [-6.2, 2.3, 2.3, 0, 2, 0.6], [-6.5, 3.05], [-5.2, 3.1], [-3, 2.95], [-0.8, 2.8], ...top(2.65, 0.4, 1.9)]),
  armBare: ARM([[-10, 2.05], [-7.5, 2.2], [-5, 2.4], [-2.4, 2.4], [-0.6, 2.55], ...top(2.5, 0.5, 2)]), armPuff: ARM([[-10, 2.5], [-9, 3.3], [-7.4, 2.8, 2.8, 0, 2, 0.7], [-5.6, 3.6], [-3.8, 3, 3, 0, 2, 0.7], [-1.8, 3.7], [0, 3.1, 3.1, 0, 2, 0.8], [1.6, 2.8], [2.6, 1.6], [3, 0.01]]), armLoose: ARM([[-10, 2.75], [-8, 2.8], [-5.5, 2.85], [-3, 3.05], [-0.8, 3.15], ...top(2.8, 0.4, 2.1)]),
  /* forearms: a sleeve to a cuff, a bare arm, a sleeve rolled to the elbow, quilted, loose to a ribbed cuff */
  fore: FORE([[-9.8, 1.4, 1.4, 0, 2, 0.6], [-10, 2.35], [-8.3, 2.5], [-8.1, 2.15, 2.15, 0, 2, 0.75], [-6, 2.2], [-3, 2.3], [0, 2.3], [1.3, 1.95], [2.1, 1.1], [2.35, 0.01]]), foreBare: FORE([[-10.4, 1.45], [-9, 1.5], [-7, 1.72], [-4.6, 2.05], [-2, 2.1], [0, 2.08], ...top(2.05, 0.1, 2)]),
  foreRoll: FORE([[-10.4, 1.45], [-9, 1.5], [-6.5, 1.78], [-4.6, 2, 2, 0, 2, 0.6], [-4.8, 2.75], [-3.6, 2.95], [-2.5, 2.75], [-2.4, 2.35], [0, 2.3], [1.7, 1.6], [2.35, 0.01]]), forePuff: FORE([[-9.8, 1.4, 1.4, 0, 2, 0.6], [-10, 2.2], [-9, 2.4], [-7.6, 3.2], [-6, 2.7, 2.7, 0, 2, 0.7], [-4, 3.3], [-2, 2.8, 2.8, 0, 2, 0.7], [0, 2.7], [1.7, 1.9], [2.6, 0.01]]), foreLoose: FORE([[-9.8, 1.4, 1.4, 0, 2, 0.6], [-10, 2], [-8.6, 2.05], [-8.2, 2.75], [-6, 2.75], [-3, 2.75], [0, 2.75], [1.4, 2.3], [2.3, 1.3], [2.7, 0.01]]),
  /* thighs: trousers, shorts, bare */
  thigh: LEG([[-13, 3.2], [-10.5, 3.35], [-8, 3.55], [-5, 3.85], [-2.5, 4.15], [-0.8, 4.15], ...top(4, 0.4, 2)]), thighShort: LEG([[-13, 2.75], [-10.4, 2.85], [-9.1, 2.95, 2.95, 0, 2, 0.6], [-9.4, 4.35], [-7.8, 4.4], [-5, 4.35], [-2, 4.3], ...top(4.1, 0.4, 2)]), thighBare: LEG([[-13, 2.75], [-10.5, 2.85], [-8, 3.05], [-5, 3.3], [-2, 3.5], ...top(3.4, 0, 2)]),
  /* shins: trousers that break on the shoe, a turn-up, a bare leg in a sock, and a boot to the calf */
  shin: SHIN([[-11.4, 1.6, 1.6, 0, 2, 0.5], [-12.3, 3.3, 3.5, 0.2], [-11, 3.15, 3.3, 0.1], [-8, 3], [-4, 3.15], [-1.5, 3.2], [0, 3.2], [1.7, 2.65], [2.8, 1.5], [3.2, 0.01]]), shinCuff: SHIN([[-11, 1.6, 1.6, 0, 2, 0.5], [-11.4, 3.55], [-9.5, 3.6], [-9.3, 3, 3, 0, 2, 0.7], [-6, 2.95], [-2.5, 3.15], [0, 3.2], [1.7, 2.65], [2.8, 1.5], [3.2, 0.01]]),
  shinBare: SHIN([[-12.4, 2.1], [-9.2, 2.2], [-9, 2, 2, 0, 2, 0.8], [-6.5, 2.5, 2.6, -0.4], [-4, 2.75, 2.9, -0.5], [-1.5, 2.65], [0, 2.72], [1.4, 2.3], [2.4, 1.3], [2.75, 0.01]]), shinBoot: SHIN([[-12.6, 3], [-9, 2.9, 3, -0.1], [-5.6, 3.35, 3.35, -0.1], [-5.4, 3.4, 3.4, 0, 2], [-5.3, 2.6, 2.6, 0, 2, 0.6], [-3, 3.1], [0, 3.2], [1.7, 2.65], [2.8, 1.5], [3.2, 0.01]]),
};
/* sleeves and legs, painted. `rows` gives a pixel by its height in units (from the joint, up) and its column */
const limbPaint = (y0, f) => (t) => t.box(0, 0, 31, 31, (x, j) => f(j / 2 + y0, x, j));
/* sleeves. Slots: 1 the sleeve, 2 skin, 3 its trim */
const SLEEVES = [0, 3, 5, 7, 14, 15, 17, 18, 20, 21, 23, 25, 30];
const sleeve = (w) => { const W = WOVEN[w] || (() => S1); return (y, x, j) => (w === 25 ? (j % 7 === 3 ? s1(0.62) : j % 7 === 1 ? s1(1.18) : S1) : W(x, j + 26)); };
const LP = { bare: limbPaint(A0, () => S2) };
for (const w of SLEEVES) {
  const S = sleeve(w), knit = [7, 14, 15, 18, 21, 30].includes(w), k = (q, m) => (typeof q === 'number' ? q : [q[0], q[1] * m, q[2]]);
  LP['arm' + w] = limbPaint(A0, (y, x, j) => k(S(y, x, j), x === 31 || x === 0 ? 0.88 : y > -9.5 && y < -8.5 && x > 11 && x < 21 ? 0.88 : 1));
  LP['short' + w] = limbPaint(A0, (y, x, j) => (y < -6.4 ? S2 : y < -6 ? s3(0.86) : y < -5 ? S3 : y < -4.6 ? s3(0.76) : S(y, x, j)));
  LP['fore' + w] = limbPaint(A0, (y, x, j) => (y < -8.1 ? (knit ? s3(x % 3 ? 1 : 0.74) : w === 23 && (y === -8.5 || y === -10) ? 0xd89a4a : x === 27 && y > -9.6 && y < -8.6 ? CREAM : y < -9.6 ? s3(0.8) : S3) : k(S(y, x, j), y < -7.6 ? 0.74 : x === 31 || x === 0 ? 0.88 : 1)));
  LP['roll' + w] = limbPaint(A0, (y, x, j) => (y < -4.7 ? S2 : y < -2.5 ? (y === -3.5 ? s3(0.72) : S3) : k(S(y, x, j), 0.94)));
}
/* legs. Slots: 1 the cloth, 2 skin, 3 the sock or the boot */
const seam = (x, c, d) => (x === 0 ? s1(0.66) : x === 1 ? c : d);
Object.assign(LP, {
  thigh: limbPaint(-13.5, (y, x) => (x === 16 ? s1(1.12) : x === 0 ? s1(0.8) : S1)), thighJean: limbPaint(-13.5, (y, x) => (x === 24 ? 0xd89a4a : x === 23 ? s1(0.7) : s1((x > 10 && x < 22 && y < -3 ? 1.14 : 1) * (hash(x, y * 2, 3) > 0.7 ? 0.92 : 1)))),
  thighShort: limbPaint(-13.5, (y, x) => (y < -9.4 ? S2 : y < -8.4 ? s1(0.84) : y < -8 ? s1(0.7) : x === 24 ? s1(0.76) : S1)), thighBare: limbPaint(-13.5, () => S2),
  shin: limbPaint(-13, (y, x) => (y < -11.6 ? s1(0.76) : x === 16 ? s1(1.12) : y === -9.5 && x > 9 && x < 20 ? s1(0.84) : S1)), shinCuff: limbPaint(-13, (y, x) => (y < -9.3 ? (y < -10.9 ? s1(1.25) : s1((x + y * 2) % 2 ? 1.5 : 1.36)) : y < -8.8 ? s1(0.66) : x === 24 ? 0xd89a4a : s1((x > 10 && x < 22 && y > -5 ? 1.14 : 1) * (hash(x, y * 2, 3) > 0.7 ? 0.92 : 1)))),
  shinBare: limbPaint(-13, (y) => (y < -9 ? (y === -9.5 || y === -10.5 ? s3(0.76) : S3) : y > -0.5 && y < 1 ? s2(0.94) : S2)), shinBoot: limbPaint(-13, (y, x) => (y < -5.2 ? (y > -6.2 ? s3(1.3) : s3(1, 0.5)) : S1)),
});
/* ---------------------------------------------------------------- hands. The thumb is to the front and the palm to the body. A pose
   is how far the fingers curl and spread: 0 at rest, 1 round a glass, 2 open */
const hand = (pose) => (near) => {
  const curlBy = [0.5, 2.5, 0.12][pose], spread = [0, 0.05, 0.5][pose], skin = () => [4, 4];
  const finger = (z, len, r, rz, y0) => { const pts = []; let x = 0, y = y0, a = 0; for (let i = 0; i < 5; i++) { const k = i / 4, w = i === 0 ? 1 : i === 4 ? 0.02 : i === 3 ? 0.86 : 1; pts.push([x, y, z + spread * z * k, r * w, rz * w]); a = curlBy * (0.25 + k * 0.8); const s = i === 3 ? r * 0.7 : len / 3.4; x -= Math.sin(a) * s; y -= Math.cos(a) * s; } return pts; };
  const palm = sweep([[0, -9, 0, 1.2, 1.25], [0, -10.2, 0.05, 1.3, 1.75], [-0.05, -11.6, 0.05, 1.3, 2.3], [-0.05, -12.5, 0, 1.05, 2.2], [0, -13, 0, 0.1, 0.1]], skin, { p: 2.3 });
  const T = pose === 1 ? [[-0.2, -10.4, 1.6, 0.8], [-1.1, -11.4, 2.7, 0.8], [-2.3, -11.9, 2.8, 0.72], [-3.1, -11.9, 2.6, 0.02]] : [[-0.1, -10.2, 1.5, 0.8], [-0.5, -11.4, 2.7, 0.82], [-0.7, -12.4, 3.1 + spread, 0.7], [-0.8, -13, 3.2 + spread * 1.4, 0.02]];
  const thumb = sweep(T, skin), F = near ? [finger(1.6, 3.3, 0.66, 0.62, -11.9), finger(0.53, 3.8, 0.68, 0.62, -12), finger(-0.55, 3.6, 0.66, 0.6, -12), finger(-1.6, 2.9, 0.6, 0.56, -11.8)].map(p => sweep(p, skin)) : [sweep(finger(0, 3.1, 0.72, 2.2, -12.3), skin, { p: 2.8 })];
  return [palm, thumb, ...F];
};
/* ---------------------------------------------------------------- shoes: a sole that stands out from the upper, a heel, a tongue.
   0 a trainer, 1 a boot, 2 a smart shoe, 3 a high top. Slots: 1 the shoe, 2 its sole */
const shoeRings = [
  [[-6.3, 3.3, 6.6, 2], [-6.2, 3.9, 7.5, 2], [-4.9, 3.95, 7.6, 2], [-4.8, 3.55, 7.1, 1.9, 2.5, 0.8], [-3.7, 3.45, 6.7, 1.7], [-2.8, 3.2, 5.4, 0.9], [-2, 2.95, 4.2, 0.1], [-0.4, 2.8, 3.5, -0.4], [-0.6, 2.1, 2.6, -0.3, 2, 0.5]],
  [[-6.4, 3.4, 6.8, 1.9], [-6.3, 3.95, 7.5, 1.9], [-5, 3.95, 7.5, 1.9], [-4.9, 3.5, 7, 1.8, 2.5, 0.8], [-3.4, 3.5, 6.8, 1.6], [-2.4, 3.2, 5, 0.6], [-1, 3, 4, -0.2], [1.6, 3.15, 3.7, -0.4], [1.2, 2.2, 2.6, -0.3, 2, 0.5]],
  [[-6.4, 2.9, 7, 2.4], [-6.3, 3.3, 7.9, 2.4], [-5.6, 3.3, 7.9, 2.4], [-5.5, 3.15, 7.6, 2.3, 2.3, 0.8], [-4.2, 3.1, 6.9, 1.9], [-3.1, 2.95, 5.2, 0.9], [-2.2, 2.8, 4, 0], [-1, 2.7, 3.4, -0.4], [-1.2, 2, 2.6, -0.3, 2, 0.5]],
  [[-6.3, 3.3, 6.6, 2], [-6.2, 3.8, 7.3, 2], [-4.9, 3.85, 7.4, 2], [-4.8, 3.45, 6.9, 1.9, 2.5, 0.8], [-3.6, 3.4, 6.5, 1.7], [-2.4, 3.1, 4.8, 0.6], [-0.8, 2.9, 3.8, -0.2], [2.4, 2.95, 3.5, -0.3], [2, 2.1, 2.6, -0.3, 2, 0.5]],
];
const shoePaint = (k) => (t) => t.box(0, 0, 47, 15, (x, y) => {
  const f = Math.abs(x - 23.5), sole = y < 3;
  if (k === 0) return sole ? (y === 1 ? s2(0.9) : S2) : y === 3 ? s1(0.7) : f < 8 && y < 6 ? s1(1.24) : f < 4 && y >= 6 && y < 13 ? (y % 2 ? CREAM : s1(0.8)) : f > 9 && f < 16 && Math.abs(y - 6 - (f - 9) * 0.6) < 1 ? S2 : f > 20 && y > 8 ? s1(1.36) : y > 12 ? s1(0.76) : S1;
  if (k === 1) return sole ? (y === 0 || x % 3 === 0 ? 0x1c1614 : 0x33261e) : y === 3 ? 0xd8a85a : f < 8 && y === 7 ? s1(0.66) : f < 3.5 && y > 7 ? (y % 2 ? 0xe0b060 : s1(0.66)) : f > 21 && y > 12 ? s1(1.4) : y > 13 ? s1(1.35) : s1(1, 0.25);
  if (k === 2) return sole ? 0x161210 : f < 9 && y === 6 ? s1(0.6, 0.5) : f < 6 && y === 4 ? s1(1.7, 0.8) : f < 2.5 && y > 8 ? (y % 2 ? s1(0.5) : s1(1.1)) : y === 3 ? s1(0.62) : s1(1, 0.75);
  return sole ? (y === 1 ? 0xc0392b : CREAM) : f < 7 && y < 6 ? CREAM : f < 3 && y >= 6 ? (y % 2 ? WHITE : s1(0.7)) : f > 14 && f < 18 && y > 8 && y < 12 ? CREAM : y === 3 ? s1(0.7) : S1;
});

/* ================================================================ the families: how fine the grids are (columns round, rows
   up, for each surface), the shapes, and the paint sheet */
const SHAPES = { limb: Object.keys(LIMBS), hips: HIPS.length }, LIMB_PAINT = Object.keys(LP);
const FAMILY = {
  head: { far: [[24, 12], [7, 4], [7, 4], [7, 4]], near: [[42, 26], [10, 7], [10, 7], [12, 7]], shape: (i) => headShape(i % 3, fl(i / 3)), shapes: 12, w: FW, h: FHT, paint: FACE, fat: 1, face: 1 },
  hair: { far: [[34, 12], [9, 6], [9, 6]], near: [[72, 20], [14, 12], [14, 12]], shape: (i) => HAIR[i], shapes: HAIR.length, w: HT, h: 48, paint: HAIR.map((_, i) => hairPaint(i)), both: 1 },
  beard: { far: [[20, 4], [5, 8]], near: [[48, 10], [8, 20]], shape: (i) => BEARDS[i], shapes: BEARDS.length, w: 60, h: 28, paint: [(t) => t.box(0, 0, 59, 27, (x, y) => s1((0.84 + 0.26 * hash(x, 0, 1)) * (x % 5 === 0 ? 0.8 : 1) * (hash(x, y, 2) > 0.8 ? 1.12 : 1), 0.12))], both: 1 },
  glasses: { far: [[3, 14], [3, 14], [3, 1], [3, 2], [3, 2], [12, 1], [12, 1]], near: [[6, 28], [6, 28], [5, 6], [5, 6], [5, 6], [24, 2], [24, 2]], shape: (i) => GLASSES[i], shapes: GLASSES.length, w: 24, h: 16, paint: [(t) => { t.box(0, 0, 7, 15, s1(1, 0.7)); t.box(8, 0, 23, 15, (x, y) => (x - y === 6 || x - y === 7 || x - y === 10 ? [2, 2, 0.9] : s2(1 + (y - 8) * 0.03, 0.9))); }], both: 1 },
  torso: { far: [[20, 15], [16, 3], [3, 4], [3, 4], [8, 4]], near: [[40, 30], [36, 9], [7, 9], [7, 9], [16, 8]], shape: (i) => (i < KIND.length * 2 ? KINDS[KIND[i >> 1]](i & 1) : apronShape(i & 1, (i - KIND.length * 2) & 2, i - KIND.length * 2 > 3 ? 1.15 : 0)), shapes: KIND.length * 2 + 8, w: 128, h: 80, paint: [...TOPS.map((_, i) => torsoPaint(i)), apronPaint], fat: 1, both: 1 },
  hips: { far: [[18, 5]], near: [[36, 14]], shape: (i) => HIPS[i >> 1](i & 1), shapes: HIPS.length * 2, w: 64, h: 32, paint: [0, 1, 2, 3].map(hipsPaint), fat: 1, both: 1 },
  limb: { far: [[9, 10]], near: [[16, 20]], shape: (i) => [LIMBS[SHAPES.limb[i]]], shapes: SHAPES.limb.length, w: 32, h: 32, paint: LIMB_PAINT.map(n => LP[n]), fat: 1 },
  hand: { far: [[7, 4], [5, 3], [8, 4]], near: [[12, 8], [8, 6], [7, 6], [7, 6], [7, 6], [7, 6]], shape: (i, near) => { const S = hand(i >> 1)(near); return i & 1 ? S : S.map(mir); }, shapes: 6, w: 8, h: 8, paint: [(t) => t.box(0, 0, 7, 7, S1)] },
  shoe: { far: [[14, 8]], near: [[26, 16]], shape: (i) => [loft(shoeRings[i].map(r => [r[0], r[1], r[2], r[3], r[4] || 2.5, r[5]]), (u, y, v) => [u * 48, v < 0.25 ? 0.3 + v * 10.5 : 3.2 + (v - 0.25) / 0.75 * 12.5])], shapes: shoeRings.length, w: 48, h: 16, paint: [0, 1, 2, 3].map(shoePaint) },
};
export const FAMILIES = Object.keys(FAMILY);
export const shapeAt = { limb: (n) => SHAPES.limb.indexOf(n), torso: (top, cut, sit) => { const k = KIND.indexOf(TOPS[top] + 'Sit'); return (sit && k > 0 ? k : KIND.indexOf(TOPS[top])) * 2 + cut; }, apron: (cut, towel, over) => KIND.length * 2 + (over ? 4 : 0) + (towel ? 2 : 0) + cut }, paintAt = { limb: (n) => LIMB_PAINT.indexOf(n), apron: TOPS.length };
export const sleeveOf = (top) => { const w = { 32: 5, 33: 18, 24: 0, 29: 0 }[top]; const k = w != null ? w : top; return SLEEVES.includes(k) ? k : 0; };

/* ---------------------------------------------------------------- the sheets, made once a page and shared by the room, the portraits
   (snap.js) and the pour (pov.js) */
const SHEET_W = 1024, made = new Map();
export function family(THREE, name, near) {
  const key = name + (near ? 1 : 0); let q = made.get(key); if (q) return q;
  const F = FAMILY[name], grids = near ? F.near : F.far, verts = grids.reduce((n, [c, r]) => n + (c + 1) * (r + 1), 0);
  const rows = Math.ceil(verts * 3 * F.shapes / SHEET_W), D = new Float32Array(SHEET_W * rows * 4), idx = [];
  let base = 0; for (const [c, r] of grids) { for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) { const a = base + j * (c + 1) + i, b = a + 1, d = a + c + 1, e = d + 1; idx.push(a, b, e, a, e, d); } base += (c + 1) * (r + 1); }
  const sheet = new THREE.DataTexture(D, SHEET_W, rows, THREE.RGBAFormat, THREE.FloatType); sheet.magFilter = sheet.minFilter = THREE.NearestFilter; sheet.generateMipmaps = false;
  /* the paint is the same near and far */
  const other = made.get(name + (near ? 0 : 1)); let paint = other && other.paint;
  if (!paint) { const d = new Uint8Array(F.w * F.h * F.paint.length * 4), t = new THREE.DataTexture(d, F.w, F.h * F.paint.length, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; paint = { t, d, done: new Set() }; }
  const id = new Float32Array(verts * 3); for (let i = 0; i < verts; i++) id[i * 3] = i;
  const done = new Set();
  /* write one shape: where each point is, which way it faces, how the heavy body moves it, and its spot on the paint */
  const shape = (s) => {
    done.add(s); const S = F.shape(s, near); let at = s * verts * 3;
    grids.forEach(([c, r], g) => {
      const f = S[g], P = [], H = [], N = [], w = c + 1;
      if (f) for (let j = 0; j <= r; j++) for (let i = 0; i <= c; i++) { P.push(f(i / c, j / r, 0)); if (F.fat) H.push(f(i / c, j / r, 1)); }
      if (!f) { at += w * (r + 1) * 3; return; }
      const dif = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]], far = (v) => Math.hypot(...v);
      for (let j = 0; j <= r; j++) { const wrap = far(dif(P[j * w], P[j * w + c])) < 1e-4; for (let i = 0; i <= c; i++) {
        const k = j * w + i, a = dif(P[i > 0 ? k - 1 : wrap ? k + c - 1 : k], P[i < c ? k + 1 : wrap ? k - c + 1 : k]), b = dif(P[j > 0 ? k - w : k], P[j < r ? k + w : k]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = far(n) || 1; N.push(n.map(x => x / l));
      } }
      /* where a ring closes to a point it faces the way the ring beside it does, taken together */
      for (const [j, by] of [[0, 1], [r, r - 1]]) if (far(dif(P[j * w], P[j * w + (c >> 1)])) < 0.03) { const n = [0, 0, 0]; for (let i = 0; i < c; i++) for (let d = 0; d < 3; d++) n[d] += N[by * w + i][d]; const l = far(n) || 1; for (let i = 0; i <= c; i++) N[j * w + i] = n.map(x => x / l); }
      for (let k = 0; k < P.length; k++, at += 3) {
        const o = at * 4, p = P[k], n = N[k];
        D[o] = p[0] * U; D[o + 1] = p[1] * U; D[o + 2] = p[2] * U; D[o + 3] = p[3];
        D[o + 4] = n[0]; D[o + 5] = n[1]; D[o + 6] = n[2]; D[o + 7] = p[4];
        if (F.fat) { const h = H[k]; D[o + 8] = (h[0] - p[0]) * U; D[o + 9] = (h[1] - p[1]) * U; D[o + 10] = (h[2] - p[2]) * U; }
        D[o + 11] = p[5] == null ? 1 : p[5];
      }
    });
  };
  const cell = (i) => { paint.done.add(i); F.paint[i](new Tex(paint.d, F.w * F.h * i * 4, F.w, F.h)); };
  if (F.face) F.paint.forEach((_, i) => { if (!paint.done.has(i)) cell(i); });   // a face changes all night: have them all
  if (F.face) paint.t.needsUpdate = true;
  q = { F, verts, id, idx: new Uint16Array(idx), sheet, paint, tris: idx.length / 3, need(s, c) { if (!done.has(s)) { shape(s); sheet.needsUpdate = true; } if (!paint.done.has(c)) { cell(c); paint.t.needsUpdate = true; } },
    fill(i, last) { if (i < F.shapes && !done.has(i)) shape(i); if (i < F.paint.length && !paint.done.has(i)) cell(i); if (last) sheet.needsUpdate = paint.t.needsUpdate = true; } };
  made.set(key, q); return q;
}

/* ---------------------------------------------------------------- one shader dresses everyone. `ins` is the weight, the shape, the
   painting and how red the face is. `feat` is the face's four layers, and `mood` moves the brows and the eyes. */
export function peopleMaterial(THREE, q, spare) {
  const F = q.F, m = new THREE.MeshStandardMaterial({ roughness: 0.84, envMapIntensity: 0.5, side: F.both ? THREE.DoubleSide : THREE.FrontSide, ...spare });
  const rep = (s, a, b) => { if (!s.includes(a)) throw new Error('no ' + a); return s.replace(a, b); }, VARY = ['vec3 vA', 'vec3 vB', 'vec3 vC', 'vec3 vD', 'vec3 vPix', 'float vAo', ...(F.face ? ['vec4 vFeat', 'vec4 vMood', 'float vRed'] : [])].map(v => 'varying ' + v + ';\n').join('');
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { shp: { value: q.sheet }, pix: { value: q.paint.t }, dim: { value: new THREE.Vector3(F.w, F.h, q.verts) } });
    let v = sh.vertexShader, f = sh.fragmentShader;
    v = rep(v, '#include <common>', '#include <common>\nuniform highp sampler2D shp;\nuniform vec3 dim;\nattribute vec3 palA, palB, palC, palD;\nattribute vec4 ins;\n' + (F.face ? 'attribute vec4 feat, mood;\n' : '') + VARY + `vec4 sheetAt(int k) { int n = (int(ins.y + 0.5) * int(dim.z) + int(position.x + 0.5)) * 3 + k; return texelFetch(shp, ivec2(n % ${SHEET_W}, n / ${SHEET_W}), 0); }`);
    v = rep(v, '#include <beginnormal_vertex>', 'vec4 sN = sheetAt(1); vec3 objectNormal = sN.xyz;');
    v = rep(v, '#include <begin_vertex>', 'vec4 sP = sheetAt(0), sF = sheetAt(2); vec3 transformed = sP.xyz + sF.xyz * ins.x;\nvA = palA; vB = palB; vC = palC; vD = palD; vPix = vec3(sP.w, sN.w, ins.z); vAo = sF.w;' + (F.face ? ' vFeat = feat; vMood = mood; vRed = ins.w;' : ''));
    f = rep(f, '#include <common>', '#include <common>\nuniform sampler2D pix;\nuniform vec3 dim;\n' + VARY + `
float shine = 0.0;
/* one pixel of the sheet, in this person's colours. No alpha: clear. */
vec4 inkAt(vec2 p, float cell) {
  vec4 t = texelFetch(pix, ivec2(int(mod(p.x, dim.x)), int(clamp(p.y, 0.0, dim.y - 0.01)) + int(cell + 0.5) * int(dim.y)), 0);
  int s = int(t.a * 8.0 + 0.5);
  if (s == 0) return vec4(0.0);
  if (s > 6) { shine += s == 7 ? 0.22 : 0.0; return vec4(pow(t.rgb, vec3(2.2)), 1.0); }
  shine += t.g * 0.25;
  return vec4(t.r * 2.0 * (s == 1 ? vA : s == 2 ? vB : s == 3 ? vC : s == 4 ? vD : vec3(0.92)), s == 6 ? 0.5 : 1.0);
}
` + (F.face ? `
vec4 tile(vec2 P, float cell) { return P.x < -16.0 || P.x >= 16.0 || P.y < 0.0 || P.y >= 20.0 ? vec4(0.0) : inkAt(vec2((P.x + 16.0) * 2.0, P.y * 2.0), cell); }
vec4 look(vec2 P) {
  vec3 c = vA; float x = abs(P.x);
  if (P.x > 42.0) return vec4(mix(c * vec3(0.95, 0.83, 0.79), vec3(0.72, 0.09, 0.05), max(0.0, vRed - 0.3) * 0.6), 1.0);   /* the nose */
  if (x > 16.0) return vec4(c, 1.0);
  /* the blush, in steps, and wider and redder with the drink */
  vec2 b = vec2(x - 8.6, P.y - 6.5); b = (floor(b * 2.0) + 0.5) * 0.5;
  float w = 1.0 - length(b / vec2(2.9 + vRed * 2.0, 1.9 + vRed)); c = mix(c, vec3(0.8, 0.13, 0.09), floor(clamp(w, 0.0, 1.0) * 3.0 + 0.6) / 3.0 * (0.24 + vRed * 0.42));
  vec4 t = tile(P, vFeat.w); c = mix(c, t.rgb, t.a);
  if (P.y > 6.9) {
    t = tile(P, vFeat.x);
    if (t.a > 0.4 && t.a < 0.6) { c = t.rgb; vec4 i = tile(P - vMood.zw, ${IRIS_AT.toFixed(1)}); c = mix(c, i.rgb * min(1.0, 0.45 + t.r * 0.6), i.a); }
    else c = mix(c, t.rgb, t.a);
    if (P.y > 13.0) { t = tile(P - vec2(0.0, vMood.x + vMood.y * (x - 6.0)), vFeat.z); c = mix(c, t.rgb, t.a); }
  } else { t = tile(P, vFeat.y); c = mix(c, t.rgb, t.a); }
  return vec4(c, 1.0);
}` : 'vec4 look(vec2 P) { return inkAt(P, vPix.z); }'));
    /* a few samples inside the dot being drawn (four on a face, two on cloth): near, a pixel keeps its hard edge without a stair. Far off they settle into one
       tone, so nothing crawls when they walk */
    f = rep(f, '#include <map_fragment>', `
  vec2 dx = dFdx(vPix.xy), dy = dFdy(vPix.xy); float lim = ${F.face ? '2.0' : '6.0'}; if (dot(dx, dx) > lim * lim * 4.0) dx = vec2(0.0); if (dot(dy, dy) > lim * lim * 4.0) dy = vec2(0.0);
  vec4 px = ${F.face ? 'look(vPix.xy + 0.125 * dx + 0.375 * dy) + look(vPix.xy - 0.375 * dx + 0.125 * dy) + look(vPix.xy + 0.375 * dx - 0.125 * dy) + look(vPix.xy - 0.125 * dx - 0.375 * dy)' : 'look(vPix.xy + 0.25 * dx + 0.25 * dy) + look(vPix.xy - 0.25 * dx - 0.25 * dy)'};
  if (px.a < 0.9) discard;
  diffuseColor.rgb = px.rgb / px.a * vAo;`);
    f = rep(f, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(roughnessFactor, 0.22, clamp(shine, 0.0, 1.0));');
    /* a soft light round the edge, so nobody sinks into a dark room, and it is warm on skin */
    f = rep(f, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  { float e = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); totalEmissiveRadiance += diffuseColor.rgb * (e * e * e * 0.3 + 0.03)' + (F.face ? ' * vec3(1.25, 0.95, 0.85)' : '') + '; }');
    sh.vertexShader = v; sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'folk' + (F.face ? 'f' : ''); return m;
}

/* everything the room could need, made a little at a time while the home is up, so nobody new holds up a frame. Each sheet goes
   to the card once, when it is whole. */
let warming = false;
export function warm(THREE) {
  if (warming) return; warming = true;
  const jobs = [], later = typeof requestIdleCallback === 'function' ? (f) => requestIdleCallback(f, { timeout: 400 }) : (f) => setTimeout(f, 40);
  for (const n of FAMILIES) for (let i = 0; i < Math.max(FAMILY[n].shapes, FAMILY[n].paint.length); i++) jobs.push([n, i]);
  const step = () => { const j = jobs.shift(); if (!j) return; family(THREE, j[0], 0).fill(j[1], !jobs.length || jobs[0][0] !== j[0]); later(step); };
  later(step);
}
