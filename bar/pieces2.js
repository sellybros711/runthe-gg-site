/* Run The Pub: twelve more pieces, each in several finishes (the owner, 2026-12-22: "I want all 12. I want to give players as
 * much opportunity to customize their bar as we can"). Made as `pieces.js` is, into the room's own three batches, plus `L`, light
 * lying on the floor. Loaded only when a pub has one or somebody opens the shop (`loadNew` in room.js).
 *
 * A FINISH IS A ROW OF NUMBERS. One model reads it, so a new finish is a line here and its name in `CONFIG.items`, never a new model.
 * WHAT MOVES COSTS NO DRAW CALL. It is a run of corners in those meshes with a pose for the time (`moves`). Drawing only. */
import * as THREE from './three.min.js?v=1';
import { Prop, WOOD, PLAIN, CROSS, CLOTH, STONE, W, Zof } from './props.js?v=56';
import { ART } from './art.js?v=47';
import { canvasTex } from './room.js?v=108';
import { wallSpot, facing } from './pieces.js?v=56';
import { placeOf } from './map.js?v=51';
import { late } from './late.js?v=3';
/* a late file too, so it is asked for as this one was (late.js) */
const { hang, PINS } = await late('./art2.js?v=47');

hang(canvasTex);

const TAU = Math.PI * 2, Q = Math.PI / 2, BR = 0xc99a4a, GD = 0xffc83d, STEEL = 0xc7ccd1;
const INK = 0x1c1512, IRON = 0x2c2a2c, CREAM = 0xf0e2c0, DARK = 0x3a2114;
const tone = (c, k) => { const f = (s) => Math.max(0, Math.min(255, (c >> s & 255) * k)) | 0; return f(16) << 16 | f(8) << 8 | f(0); };

/* `h` is how tall it stands, for its shade. The rest of a piece is in `CONFIG.items`, and its finishes are named there. */
export const NEW_PIECES = {
  /* a house act's photo, one for each of them: [behind, clothes, skin, hair, how the hair sits] */
  frame: { styles: {
    gloria: { p: [0x7a3a4a, 0x6a1f5a, 0xe6b48c, 0xd8d2ca, 'bun'] }, otto: { p: [0x3a5a5a, 0x7a2430, 0xf2c9a1, 0x8a8884, 'thin'] }, mabel: { p: [0x7a4a2a, 0xe0a030, 0x7a4b2e, 0x1c1512, 'big'] }, linus: { p: [0x8a6a3a, 0x26407a, 0xe6b48c, 0x15120f, ''] },
    teddy: { p: [0x3a5a4a, 0xb8542a, 0xf0c4a8, 0x6a4a2c, 'hat'], g: 1 }, josie: { p: [0x5a3a2a, 0x2f6f6a, 0xf6d7b8, 0xa8432a, 'long'], g: 1 }, wes: { p: [0x7a5a3a, 0x2a2422, 0x8f5b3a, 0x1c1512, 'long'], g: 1 }, nan: { p: [0x4a4a6a, 0x8a9a5a, 0xe6b48c, 0xc9c4ba, 'long'], g: 1 },
    halfpast: { p: [0x24344a, 0x7a35c8, 0x8f5b3a, 0xe8c860, ''], d: 1 }, nora: { p: [0x7a3a3a, 0x1f8a5a, 0xf0c4a8, 0xc05a26, 'long'], m: 1 },
    wetcoats: { p: [0x4a5a6a], four: [[-0.145, 0.105, 0xe88a2c, 0xf0c4a8, 0x2a3a4a], [0.145, 0.115, 0x24508a, 0xe6b48c, 0x1c3a66], [0.075, -0.035, 0x3f8a4a, 0x7a4b2e, 0x15120f], [-0.07, -0.05, 0xd23c2a, 0xa86f48, 0x1c1512]] } } },
  piano: { h: 1, styles: {
    walnut: { wood: 0x6b3a20, top: 0x8a5230, seat: 0x7a1f28 },
    ebony: { wood: 0x1c181a, top: 0x2c2628, seat: 0xa8262b },
    cream: { wood: 0xe8dcc0, top: 0xf4ecd8, seat: 0x2f6f78, gilt: 1 },
    barn: { wood: 0x8e2a22, top: 0xa83a2c, seat: 0x3a2a20, gilt: 1 },
    teal: { wood: 0x1f6468, top: 0x2f7f80, seat: 0xd8973a } } },
  fireplace: { h: 1.1, styles: {
    brick: { face: 'zbrick', stone: 0xa4553c, mantel: 0x5a3420, arch: 1, over: 'zhills' },
    stone: { face: 'zstone', stone: 0x9c9080, mantel: 0x7a5432, arch: 1, over: 'zhills', rough: 1 },
    marble: { face: 'zmarble', stone: 0xf0eade, mantel: 0xf4eee2, over: 0 },
    tile: { face: 'ztile', stone: 0x1d5a5c, mantel: 0x4a2a1a, over: 0, iron: 1 } } },
  barrel: { h: 0.88, styles: {
    oak: { wood: 0xb0743c, hoop: 0x70787e, top: 0xc08a50 },
    char: { wood: 0x4a3226, hoop: BR, top: 0x7a5232 },
    green: { wood: 0x2a6644, hoop: BR, top: 0xc08a50 },
    red: { wood: 0x8a2a30, hoop: 0xd8dde2, top: 0x9a6236 } } },
  sofa: { h: 0.75, styles: {
    oxblood: { hide: 0x8a1e26, wood: 0x4a2816, throw: 0xf0e2c0 },
    bottle: { hide: 0x1f5a3c, wood: 0x5a3420, throw: 0xd8973a },
    tan: { hide: 0xa8642e, wood: 0x3a2114, throw: 0x2f6f78 },
    navy: { hide: 0x24406e, wood: 0x6b3f22, throw: 0xe0a83a },
    rose: { hide: 0xb86a72, wood: 0x4a2816, throw: 0xf4ecd8 } } },
  shuffle: { h: 0.7, styles: {
    maple: { wood: 0x5a3420, lane: 0xe8b878, felt: 0x1f4a3a, trim: BR },
    black: { wood: 0x1e1a1c, lane: 0xe8c088, felt: 0x7a1f28, trim: GD },
    sea: { wood: 0x2f5f86, lane: 0xf0d0a0, felt: 0xe8dcc0, trim: STEEL },
    barn: { wood: 0x8a7258, lane: 0xc8945a, felt: 0x3a2a20, trim: 0x7c8286 } } },
  pinball: { h: 1.35, styles: {
    goat: { art: 'goat', side: 0x0c1a4a, edge: 0xffd24a, lamp: 0x8ad0ff },
    kraken: { art: 'kraken', side: 0x06303c, edge: 0xff7a3a, lamp: 0x38d6c0 },
    noodle: { art: 'noodle', side: 0x3a0a3c, edge: 0xff4f9a, lamp: 0xffe45a },
    moth: { art: 'moth', side: 0x1c1440, edge: 0xb06aff, lamp: 0xffb84a } } },
  cues: { styles: {
    oak: { wood: 0x8a5630, trim: BR, butts: [0x1f3a6a, 0x7a1f28, 0x1a1412] },
    mahogany: { wood: 0x5a2418, trim: GD, butts: [0x1a1412, 0x1f5a3c, 0x1a1412] },
    black: { wood: 0x242022, trim: STEEL, butts: [0xa8262b, 0xe8dcc0, 0xa8262b] },
    green: { wood: 0x1f4a34, trim: BR, butts: [0x7a1f28, 0xd8973a, 0x1f3a6a] } } },
  coats: { h: 1.35, styles: {
    bent: { wood: 0x7a4526, bin: BR, coats: [0xc8a068, 0x3a5a3c] },
    black: { wood: 0x222024, bin: 0x3a3a3e, coats: [0xd8b22a, 0x2c3a55] },
    white: { wood: 0xf0e8d8, bin: 0x8ab8b0, coats: [0x8a2430, 0xb8a890] },
    brass: { wood: BR, metal: 1, bin: BR, coats: [0x4a4a52, 0x7a4a2a] } } },
  books: { h: 1.5, styles: {
    walnut: { wood: 0x5a3420, back: 0x3a2114, spines: [0x8a2a2a, 0x24506a, 0xc89a3a, 0x2f5a3c, 0x5a3a5a] },
    pine: { wood: 0xc08a50, back: 0x8a5e34, spines: [0x2f6f78, 0xc0502e, 0xe0b04a, 0x4a6a3a, 0x7a2a3a] },
    black: { wood: 0x262224, back: 0x141214, spines: [0xe8dcc0, 0xa8262b, 0xc99a4a, 0x8a8f96, 0xe8dcc0] },
    sage: { wood: 0x7f9a80, back: 0xe8e0cc, spines: [0xb0503a, 0x3a5a6a, 0xe0b04a, 0x8a5a6a, 0x4a4a3a] } } },
  /* a breed is its coat, its ears, its nose and how much of it there is */
  dog: { h: 0.3, styles: {
    golden: { coat: 0xd89a4a, pale: 0xf0c88a, ear: 'flop', earC: 0xb87a34, nose: 0.13, size: 1.16, fluff: 1.3, bed: 0 },
    collie: { coat: 0x262226, pale: 0xf8f4ec, blaze: 1, ear: 'tip', earC: 0x1a181a, nose: 0.14, size: 1.12, fluff: 1.35, bed: 1 },
    beagle: { coat: 0xb8683a, pale: 0xf8f0e0, blaze: 1, saddle: 0x2a2020, ear: 'long', earC: 0x9a5428, nose: 0.13, size: 1.02, fluff: 0.7, bed: 2 },
    frenchie: { coat: 0x8a8088, pale: 0xe8e0dc, blaze: 1, ear: 'bat', earC: 0x6a6068, nose: 0.055, size: 0.98, fluff: 0, bed: 3 },
    scruff: { coat: 0xa8987c, pale: 0xe0d4b8, ear: 'tip', earC: 0x7a6a54, nose: 0.1, size: 1, fluff: 0.8, beard: 1, bed: 0 },
    lab: { coat: 0x3a3438, pale: 0x4c4448, lid: 0x8a7c7c, ear: 'flop', earC: 0x2a2428, nose: 0.14, size: 1.18, fluff: 0.8, bed: 2 } } },
  parasol: { h: 1.6, styles: {
    red: { cloth: [0xc0302c, 0xf4ead0], pole: 0x8a5630, heat: 0x8c9499 },
    green: { cloth: [0x2a6a48, 0xf0e6cc], pole: 0x6b3f22, heat: 0xc47a46 },
    navy: { cloth: [0x24406e, 0xf4f0e4], pole: 0xe8e0d0, heat: 0x8c9499 },
    sunset: { cloth: [0xe8622e, 0xf0a83a, 0xd83a5a, 0xf8d070], pole: 0x3a2a24, heat: 0x4a4a50 } } },
  stained: { styles: {
    hops: { frame: 0x5a3420, art: 'hops' }, harbor: { frame: 0x4a2a1a, art: 'harbor' },
    fox: { frame: 0x3a2114, art: 'fox' }, sunrise: { frame: 0x6b3f22, art: 'sunrise' } } },
};

/* ---------------------------------------------------------------- tools the twelve share */
/* `c` is what a model is handed: the four batches, the finish `s`, and the lists of what moves and what glows. A pose and a gain are
   handed the time and `I`, what is going on in the pub (`tick`): empty for a picture in the shop */
const both = (c, f) => { for (const k of 'BMGL') f(c[k]); };
const inn = (c, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => both(c, p => p.push(x, y, z, rx, ry, rz, s)), out = (c) => both(c, p => p.pop());
const runs = (c, f) => { const a = {}; both(c, p => a[p.key] = p.n); f(); const r = []; both(c, p => { if (p.n > a[p.key]) r.push([p.key, a[p.key], p.n - a[p.key]]); }); return r; };
/* what `make` draws is held by `pose(m, t)`, which sets `m`, a matrix in the piece's own metres, for a time in seconds */
const moving = (c, pose, make) => c.moves.push({ runs: runs(c, make), pose });
/* what `make` draws has its brightness set by `gain(t, hour)` */
const shining = (c, gain, make) => c.glows.push({ runs: runs(c, make), gain });
const pv = new THREE.Matrix4(), pr = new THREE.Matrix4(), pe = new THREE.Euler();
/* turn and stretch round a point */
const about = (m, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { m.makeTranslation(x, y, z); pr.makeRotationFromEuler(pe.set(rx, ry, rz)); m.multiply(pr); m.multiply(pr.makeScale(sx, sy, sz)); m.multiply(pv.makeTranslation(-x, -y, -z)); };
/* a face covered with a picture laid again and again, cut where it runs out. It faces out of the front. */
function tiled(p, x0, x1, y0, y1, z, cell, w, h, col = 0xffffff) {
  const R = ART[cell]; for (let y = y0; y < y1 - 1e-4; y += h) for (let x = x0; x < x1 - 1e-4; x += w) {
    const a = Math.min(x1, x + w), b = Math.min(y1, y + h), u = R[0] + (a - x) / w * (R[2] - R[0]), v = R[1] + (b - y) / h * (R[3] - R[1]);
    p.tri([x, y, z], [a, y, z], [a, b, z], col, [R[0], R[1], u, R[1], u, v]); p.tri([x, y, z], [a, b, z], [x, b, z], col, [R[0], R[1], u, v, R[0], v]);
  }
}
/* a picture wrapped round: a band from one ring to another, `reps` times about */
function band(p, r0, y0, r1, y1, n, cell, reps, col = 0xffffff, sz = 1) {
  const R = ART[cell]; for (let i = 0; i < n; i++) {
    const a = i / n * TAU, b = (i + 1) / n * TAU, f = (i * reps / n) % 1, u = R[0] + f * (R[2] - R[0]), w = R[0] + Math.min(1, f + reps / n) * (R[2] - R[0]), P = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r * sz];
    p.tri(P(b, r0, y0), P(a, r0, y0), P(a, r1, y1), col, [w, R[1], u, R[1], u, R[3]]); p.tri(P(b, r0, y0), P(a, r1, y1), P(b, r1, y1), col, [w, R[1], u, R[3], w, R[3]]);
  }
}
/* light on the floor: bright in the middle, nothing at the rim */
function pool(L, x, y, z, rx, rz, col, k = 1) {
  const n = 20, c = new THREE.Color(col).multiplyScalar(k), R = [0, 0.3, 0.6, 1].map(r => { const f = (1 - r) * (1 - r) * (1 + r * 0.6); return [r, [c.r * f, c.g * f, c.b * f]]; });
  const v = (i, [r, q]) => L.v(x + Math.cos(i / n * TAU) * rx * r, y, z + Math.sin(i / n * TAU) * rz * r, 0, 1, 0, q, -2, 0.5);
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const a = R[j], b = R[j + 1]; v(i, a); v(i + 1, b); v(i, b); if (j) { v(i, a); v(i + 1, a); v(i + 1, b); } }
}
/* DEEP BUTTONING: a cushion of diamonds, each swelling between four buttons. In the front's own plane, x0 to x1 and y0 to y1. */
function quilted(p, x0, x1, y0, y1, nx, ny, deep, col, stud) {
  const w = (x1 - x0) / nx, h = (y1 - y0) / ny, k = -1 - PLAIN, kc = new THREE.Color(col), hi = [kc.r, kc.g, kc.b], lo = hi.map(v => v * 0.5), md = hi.map(v => v * 0.78);
  const cl = (x, y) => [Math.max(x0, Math.min(x1, x)), Math.max(y0, Math.min(y1, y))];
  for (let j = 0; j <= ny * 2; j++) for (let i = 0; i <= nx; i++) {
    const cx = x0 + (i + (j % 2 ? 0.5 : 0)) * w, cy = y0 + j * h / 2; if (cx > x1 + 1e-6) continue;
    const ring = [[0, 1, 0], [0.5, 0.5, 1], [1, 0, 0], [0.5, -0.5, 1], [0, -1, 0], [-0.5, -0.5, 1], [-1, 0, 0], [-0.5, 0.5, 1]].map(([a, b, e]) => { const q = cl(cx + a * w / 2, cy + b * h / 2); return [q[0], q[1], e ? deep * 0.4 : 0, a * 0.8, b * 0.8, e ? md : lo]; });
    const m = cl(cx, cy);
    for (let t = 0; t < 8; t++) { const a = ring[(t + 1) % 8], b = ring[t], ar = (a[0] - m[0]) * (b[1] - m[1]) - (a[1] - m[1]) * (b[0] - m[0]); if (Math.abs(ar) < 1e-7) continue; p.v(m[0], m[1], deep, 0, 0, 1, hi, k, 0.5); for (const q of ar > 0 ? [a, b] : [b, a]) p.v(q[0], q[1], q[2], q[3], q[4], 0.75, q[5], k, 0.5); }
    if (stud != null) for (const [bx, by] of [[cx, cy + h / 2]]) if (bx > x0 + 0.02 && bx < x1 - 0.02 && by < y1 - 0.02) p.push(bx, by, 0.004, Q).lathe([[0.016, 0], [0, 0.013]], 5, stud).pop();
  }
}
/* fire: leaves of flame, each leaning and stretching on its own beat */
function flame(c, x, y, z, h, r, col, base, n = 5) {
  const s = x * 31 + z * 17 + h * 7;
  moving(c, (m, t, I) => { const big = I.wx === 'snow' ? 1.35 : 1, a = Math.sin(t * 9 + s) * 0.12 + Math.sin(t * 15.7 + s * 2) * 0.08, l = Math.sin(t * 6.1 + s * 3) * 0.14; about(m, x, y, z, 0, Math.sin(t * 2.3 + s) * 0.5, l, big - a * 0.4, big * (1 + a * 1.6), big - a * 0.4); }, () => {
    c.G.push(x, y, z); const R = [[0.55, 0, 0], [1, 0.24, 0.1], [0.72, 0.52, -0.1], [0.3, 0.78, 0.18]], P = (t, [q, u, d]) => [Math.cos(t) * r * q + d * r * Math.sin(s * 3), u * h, Math.sin(t) * r * q], tip = [Math.sin(s) * r * 0.6, h, 0];
    for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; for (let j = 0; j < 3; j++) c.G.quad(P(b, R[j]), P(a, R[j]), P(a, R[j + 1]), P(b, R[j + 1]), j ? col : base); c.G.tri(P(b, R[3]), P(a, R[3]), tip, tone(col, 1.12)); } c.G.pop();
  });
}
/* a candle: wax, wick and a flame that will not sit still */
function candle(c, x, y, z, h = 0.1) { c.B.as(PLAIN).push(x, y, z).lathe([[0.02, 0], [0.019, h], [0.012, h + 0.006], [0, h]], 7, CREAM).pop(); flame(c, x, y + h + 0.006, z, 0.075, 0.017, 0xffe08a, 0xffa03a, 4); }
/* books standing in a row, from x0 to x1, each its own height and lean */
function row(p, x0, x1, y, z, h, cols, seed) {
  p.as(PLAIN); let x = x0, i = seed; while (x < x1 - 0.02) { const w = Math.min(x1 - x, 0.032 + (i * 7 % 5) * 0.008), t = h * (0.78 + (i * 11 % 7) * 0.035); p.bx(x + 0.002, x + w - 0.002, y, y + t, z - 0.19, z - (i % 3) * 0.012, cols[i % cols.length], { r: 0, t: { front: 'zspine' }, top: 0xe8dcc0 }); x += w; i++; }
}
const nut = (M, x, y, z, r, col) => M.push(x, y, z, Q).lathe([[r, 0], [0, r * 0.8]], 5, col).pop();

/* ---------------------------------------------------------------- the models. The front of each faces the street (z out), and it stands on its own middle */
const MAKE = {
  /* THE PHOTO: a gilt frame, a cream mount, and whoever it is with what they play */
  frame(c) {
    const { B, M, s } = c, [bg, top, skin, hair, how] = s.p, cy = 1.72, X = 0.3, Y = 0.37, z = 0.034, el = (x, y, rx, ry, col, dz) => { B.push(x, y, z + dz, Q, 0, 0, 1, 1, 1); B.disc(0, 0, 0, rx, col, null, 16, ry / rx); B.pop(); };
    B.as(WOOD).mould(0, cy, [[X + 0.05, Y + 0.05, 0], [X + 0.05, Y + 0.05, 0.045], [X + 0.03, Y + 0.03, 0.06], [X, Y, 0.032]], 0x4a2614); M.mould(0, cy, [[X + 0.004, Y + 0.004, 0.036], [X + 0.004, Y + 0.004, 0.044], [X - 0.012, Y - 0.012, 0.034]], GD);
    B.as(PLAIN).patch(-X, X, cy - Y, cy + Y, z - 0.004, CREAM); B.patch(-0.225, 0.225, cy - 0.22, cy + 0.3, z - 0.002, bg); B.patch(-0.225, 0.225, cy - 0.22, cy - 0.1, z - 0.001, tone(bg, 0.6)); el(0.06, cy + 0.12, 0.15, 0.15, tone(bg, 1.35), 0);
    /* a band is four of them in their coats, shoulder to shoulder */
    if (s.four) { s.four.forEach(([x, up, coat, face, hat], i) => { const q = cy + up, d = 0.002 + i * 0.007; B.push(0, 0, d); B.tri([x - 0.098, cy - 0.22, z], [x + 0.098, cy - 0.22, z], [x + 0.066, q - 0.052, z], coat); B.tri([x - 0.098, cy - 0.22, z], [x + 0.066, q - 0.052, z], [x - 0.066, q - 0.052, z], coat); B.patch(x - 0.004, x + 0.004, cy - 0.22, q - 0.06, z + 0.001, tone(coat, 0.6)); el(x, q + 0.02, 0.061, 0.06, hat, 0.001); el(x, q, 0.052, 0.058, face, 0.002); B.patch(x - 0.05, x + 0.05, q + 0.026, q + 0.05, z + 0.003, hat); for (const k of [-1, 1]) B.patch(x + k * 0.02 - 0.006, x + k * 0.02 + 0.006, q - 0.004, q + 0.011, z + 0.004, INK); B.patch(x - 0.016, x + 0.016, q - 0.032, q - 0.024, z + 0.004, 0x9a3a34); B.pop(); }); M.bx(-0.07, 0.07, cy - 0.3, cy - 0.265, z - 0.002, z + 0.004, GD, { r: 0.004 }); return; }
    const y = cy + 0.09; if (how === 'big') el(0, y + 0.035, 0.125, 0.12, hair, 0.002); if (how === 'long') { el(0, y - 0.01, 0.098, 0.125, hair, 0.002); }
    B.tri([-0.15, cy - 0.22, z + 0.003], [0.15, cy - 0.22, z + 0.003], [0.1, y - 0.1, z + 0.003], top); B.tri([-0.15, cy - 0.22, z + 0.003], [0.1, y - 0.1, z + 0.003], [-0.1, y - 0.1, z + 0.003], top); B.patch(-0.028, 0.028, y - 0.12, y - 0.05, z + 0.004, tone(skin, 0.86));
    if (how !== 'thin') el(0, y + 0.026, 0.083, 0.083, hair, 0.005); el(0, y, 0.072, 0.082, skin, 0.006); if (how !== 'thin') B.patch(-0.066, 0.066, y + 0.05, y + 0.078, z + 0.007, hair); else for (const k of [-1, 1]) el(k * 0.07, y + 0.01, 0.016, 0.03, hair, 0.007);
    if (how === 'bun') el(0, y + 0.115, 0.036, 0.034, hair, 0.007); if (how === 'hat') { B.patch(-0.115, 0.115, y + 0.045, y + 0.062, z + 0.008, tone(hair, 0.8)); B.patch(-0.066, 0.066, y + 0.06, y + 0.125, z + 0.008, hair); }
    for (const k of [-1, 1]) B.patch(k * 0.028 - 0.008, k * 0.028 + 0.008, y - 0.004, y + 0.016, z + 0.008, INK); B.patch(-0.024, 0.024, y - 0.044, y - 0.034, z + 0.008, 0x9a3a34);
    if (s.g) { B.push(0, 0, 0, 0, 0, 0); el(-0.03, cy - 0.15, 0.062, 0.05, 0xd98a3a, 0.008); el(-0.03, cy - 0.15, 0.016, 0.016, INK, 0.009); B.pop(); B.push(0.03, cy - 0.135, z + 0.009, 0, 0, 0.35).patch(0, 0.19, -0.009, 0.009, 0, 0x3a2014).pop(); }
    /* a DJ: his headphones, and a deck each side of him */
    else if (s.d) { for (const k of [-1, 1]) { el(k * 0.08, y, 0.022, 0.034, 0x2ad0c8, 0.009); el(k * 0.105, cy - 0.17, 0.066, 0.036, 0x18161c, 0.009); el(k * 0.105, cy - 0.17, 0.022, 0.013, k < 0 ? 0xe84a9a : 0x2ad0c8, 0.01); } B.patch(-0.062, 0.062, y + 0.083, y + 0.097, z + 0.009, 0x24222c); B.patch(-0.225, 0.225, cy - 0.22, cy - 0.204, z + 0.011, 0x24222c); }
    /* a comic: the microphone up, and round glasses */
    else if (s.m) { B.push(0.05, cy - 0.085, z + 0.009, 0, 0, 0.35).patch(-0.011, 0.011, -0.09, 0.05, 0, 0x1c1a1e).pop(); el(0.03, cy - 0.028, 0.024, 0.026, 0xb4bac2, 0.01); el(0.058, cy - 0.11, 0.024, 0.022, skin, 0.011); for (const k of [-1, 1]) B.push(k * 0.028, y + 0.006, z + 0.009, Q).hoop(0, 0, 0, 0.021, 0.0035, INK, 10, 3).pop(); }
    else { B.patch(-0.19, 0.19, cy - 0.215, cy - 0.17, z + 0.008, 0xf8f2e4); for (let i = 0; i < 12; i++) B.patch(-0.18 + i * 0.031, -0.168 + i * 0.031, cy - 0.197, cy - 0.17, z + 0.009, INK); }
    M.bx(-0.07, 0.07, cy - 0.3, cy - 0.265, z - 0.002, z + 0.004, GD, { r: 0.004 });
  },
  /* THE UPRIGHT */
  piano(c) {
    const { B, M, G, s } = c, w = s.wood, dk = tone(w, 0.72), gl = s.gilt ? GD : BR;
    B.bx(-0.8, 0.8, 0.07, 1.24, -0.6, -0.27, w, { r: 0.014 }); B.bx(-0.85, 0.85, 0, 0.07, -0.61, -0.2, dk, { r: 0.012 });
    B.bx(-0.83, 0.83, 1.235, 1.262, -0.61, -0.21, dk, { r: 0.008, under: true }); B.bx(-0.87, 0.87, 1.262, 1.3, -0.615, -0.18, w, { r: 0.014, top: s.top, under: true });
    /* the cheeks */
    B.as(CROSS); for (const k of [-1, 1]) { B.push(k * 0.81, 0, 0, 0, -Q); B.sawn([[-0.6, 0.05], [-0.6, 1.24], [-0.24, 1.24], [-0.225, 0.93], [-0.12, 0.89], [0.03, 0.87], [0.075, 0.81], [0.07, 0.72], [0.02, 0.64], [-0.12, 0.61], [-0.22, 0.56], [-0.24, 0.05]], -0.035, 0.035, w, { back: true, side: dk }); B.pop();
      B.push(k * 0.8, 0, 0.015).lathe([[0.045, 0], [0.05, 0.03], [0.026, 0.07], [0.052, 0.16], [0.03, 0.26], [0.056, 0.42], [0.036, 0.54], [0.052, 0.6], [0.052, 0.65]], 9, w).pop(); B.bx(k * 0.8 - 0.045, k * 0.8 + 0.045, 0.02, 0.08, -0.24, 0.06, dk, { r: 0.012 }); M.ball(k * 0.8, 0.02, 0.055, 0.022, BR, 6, 3); }
    B.as(WOOD).bx(-0.78, 0.78, 0.62, 0.705, -0.3, 0.07, w, { r: 0.014, top: dk, under: true });
    /* the keys */
    B.as(PLAIN).bx(-0.7, 0.7, 0.7, 0.736, -0.19, 0.04, 0xf8f2e4, { r: 0.006 }); B.mat(-0.7, 0.7, -0.19, 0.034, 0.7375, 'zkeys');
    for (let o = 0; o < 5; o++) for (const k of [0, 1, 3, 4, 5]) { const x = -0.7 + (o * 7 + k + 1) * 0.04; B.bx(x - 0.012, x + 0.012, 0.735, 0.762, -0.19, -0.055, 0x18141a, { r: 0.004 }); }
    for (const k of [-1, 1]) B.as(WOOD).bx(k * 0.74 - 0.035, k * 0.74 + 0.035, 0.7, 0.752, -0.2, 0.045, dk, { r: 0.01 });
    B.bx(-0.7, 0.7, 0.736, 0.748, -0.2, -0.188, 0xa8262b, { r: 0 });
    /* the fall */
    B.push(0, 0.755, -0.2, -0.16).bx(-0.77, 0.77, 0, 0.145, -0.028, 0, w, { r: 0.01 }).pic(-0.21, 0.21, 0.05, 0.12, 0.002, 'zname').pop(); M.rod([-0.76, 0.9, -0.222], [0.76, 0.9, -0.222], 0.007, gl, 4);
    B.pic(-0.74, 0.74, 0.925, 1.2, -0.262, 'zfret', s.gilt ? tone(s.top, 1) : s.top); M.mould(0, 1.0625, [[0.755, 0.152, -0.27], [0.755, 0.152, -0.25], [0.735, 0.133, -0.258]], gl);
    /* the desk */
    B.bx(-0.3, 0.3, 0.925, 0.945, -0.26, -0.185, dk, { r: 0.006, under: true }); B.push(0, 0.945, -0.2, -0.2).pic(-0.21, 0.21, 0, 0.27, 0.004, 'zmusic').bx(-0.21, 0.21, 0, 0.27, -0.006, 0.002, 0xe8dcbc, { r: 0 }).pop();
    /* the lower board */
    for (const k of [-1, 1]) { B.mould(k * 0.385, 0.35, [[0.35, 0.24, -0.269], [0.35, 0.24, -0.258], [0.325, 0.215, -0.248], [0.3, 0.19, -0.262]], dk); B.patch(k * 0.385 - 0.29, k * 0.385 + 0.29, 0.17, 0.53, -0.262, s.top); }
    M.patch(-0.13, 0.13, 0.03, 0.09, -0.199, gl); for (const x of [-0.08, 0, 0.08]) { M.push(x, 0.045, -0.19, 0.1).bx(-0.012, 0.012, 0, 0.014, 0, 0.09, BR, { r: 0.004 }).bx(-0.022, 0.022, 0, 0.018, 0.09, 0.15, BR, { r: 0.008 }).pop(); }
    /* a candle each side on a brass arm */
    for (const k of [-1, 1]) { M.push(k * 0.56, 1.06, -0.25); M.push(0, 0, 0, Q).lathe([[0.035, 0], [0.03, 0.008], [0, 0.014]], 9, BR).pop(); M.tube([[0, 0, 0], [0, -0.03, 0.05], [k * 0.02, -0.02, 0.1], [k * 0.02, 0.01, 0.11]], 0.008, BR, 5); M.push(k * 0.02, 0.01, 0.11).lathe([[0.012, 0], [0.04, 0.012], [0.042, 0.02], [0.02, 0.016]], 9, BR).pop(); M.pop(); candle(c, k * 0.58, 1.082, -0.14, 0.085); }
    /* on the lid */
    B.as(PLAIN); for (const [y, a, col, l] of [[0, 0.1, 0x7a1f28, 0.15], [0.026, -0.12, 0x2f5f78, 0.14], [0.052, 0.3, 0xc99a4a, 0.13]]) B.push(-0.56, 1.3 + y, -0.4, 0, a).bx(-l, l, 0, 0.024, -0.1, 0.1, col, { r: 0.004 }).pop();
    B.push(0.12, 1.3, -0.4); B.lathe([[0.1, 0], [0.1, 0.02], [0.085, 0.025], [0.045, 0.2], [0, 0.225]], 4, 0x5a2a18, { ph: Q / 2, flat: true }); B.pop();
    M.push(0.12, 1.33, -0.33); M.rod([0, 0, 0], [0, 0.2, -0.045], 0.005, STEEL, 4); M.push(0, 0.13, -0.03).bx(-0.017, 0.017, -0.012, 0.012, -0.008, 0.008, GD, { r: 0.003 }).pop(); M.pop();
    B.push(0.52, 1.3, -0.4).lathe([[0.05, 0], [0.066, 0.02], [0.07, 0.1], [0.076, 0.105], [0.066, 0.1], [0.06, 0.03]], 12, 0xd09a48).pop(); B.push(0.52, 1.37, -0.4).disc(0, 0, 0, 0.064, 0x2f8a4a, null, 9).pop(); for (const [a, r] of [[0.4, 0.4], [2.1, -0.3], [3.9, 0.2]]) B.push(0.52 + Math.cos(a) * 0.025, 1.36, -0.4 + Math.sin(a) * 0.025, r, a).bx(-0.03, 0.03, 0, 0.08, -0.002, 0.002, 0x4aa868, { r: 0 }).pop();
    /* the stool */
    B.as(WOOD).push(0.06, 0, 0.4); M.push(0.06, 0, 0.4); B.lathe([[0.045, 0.12], [0.06, 0.16], [0.036, 0.22], [0.055, 0.3], [0.05, 0.34]], 9, w); M.lathe([[0.02, 0.34], [0.02, 0.43]], 7, STEEL);
    for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.5, u = Math.cos(a), v = Math.sin(a); B.tube([[u * 0.03, 0.2, v * 0.03], [u * 0.11, 0.17, v * 0.11], [u * 0.16, 0.05, v * 0.16], [u * 0.2, 0.02, v * 0.2]], [0.024, 0.022, 0.018, 0.02], w, 6); M.ball(u * 0.2, 0.018, v * 0.2, 0.02, BR, 5, 3); }
    B.lathe([[0.1, 0.42], [0.185, 0.43], [0.19, 0.46], [0.18, 0.47]], 16, dk); B.as(PLAIN).lathe([[0.18, 0.465], [0.196, 0.485], [0.19, 0.51], [0.13, 0.53], [0.03, 0.522], [0, 0.516]], 16, s.seat); B.hoop(0, 0.47, 0, 0.19, 0.008, gl, 16, 4); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; B.ball(Math.cos(a) * 0.1, 0.528, Math.sin(a) * 0.1, 0.01, tone(s.seat, 0.6), 5, 2); } B.pop(); M.pop();
  },

  /* THE FIREPLACE */
  fireplace(c) {
    const { B, M, G, L, s } = c, m = s.mantel, dk = tone(m, 0.7), F = -0.2, op = 0.44, sh = 0.62, white = !s.arch && !s.iron;
    /* the opening's outline */
    const arch = []; if (s.arch) for (let i = 0; i <= 10; i++) { const a = Math.PI - i / 10 * Math.PI; arch.push([Math.cos(a) * op, sh + Math.sin(a) * 0.17]); } else arch.push([-op, 0.74], [op, 0.74]);
    const lift = 0.07; B.as(STONE);
    /* the face */
    const T = (x0, x1, y0, y1) => tiled(B, x0, x1, y0, y1, F, s.face, 0.66, 0.55); T(-0.9, -op, lift, 1.12); T(op, 0.9, lift, 1.12);
    { const R = ART[s.face], uv = (x, y) => { const u = ((x + 0.9) % 0.66) / 0.66, v = ((y - lift) % 0.55) / 0.55; return [R[0] + u * (R[2] - R[0]), R[1] + v * (R[3] - R[1])]; }; for (let i = 0; i + 1 < arch.length; i++) { const [a, b] = [arch[i], arch[i + 1]], n = s.arch ? 1 : 3; for (let k = 0; k < n; k++) { const x0 = a[0] + (b[0] - a[0]) * k / n, x1 = a[0] + (b[0] - a[0]) * (k + 1) / n, u0 = uv(x0, 0)[0], u1 = u0 + (x1 - x0) / 0.66 * (R[2] - R[0]), v = (y) => R[1] + Math.min(1, (y - 0.62) / 0.55) * (R[3] - R[1]), y0 = a[1] + (b[1] - a[1]) * k / n, y1 = a[1] + (b[1] - a[1]) * (k + 1) / n; const d = u1 > R[2] ? R[2] - u1 : 0; B.tri([x0, y0, F], [x1, y1, F], [x1, 1.12, F], 0xffffff, [u0 + d, v(y0), u1 + d, v(y1), u1 + d, v(1.12)]); B.tri([x0, y0, F], [x1, 1.12, F], [x0, 1.12, F], 0xffffff, [u0 + d, v(y0), u1 + d, v(1.12), u0 + d, v(1.12)]); } } }
    for (const k of [-1, 1]) { B.push(k * 0.9, 0, -0.41, 0, k * Q); tiled(B, -0.21, 0.21, lift, 1.12, 0, s.face, 0.66, 0.55, 0xe0d8d0); B.pop(); }
    /* the box behind it */
    B.as(PLAIN); { const z0 = F, z1 = -0.56, p = [[-op, lift], ...arch, [op, lift]]; for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]]; B.quad([a[0], a[1], z0], [a[0] * 0.86, a[1], z1], [b[0] * 0.86, b[1], z1], [b[0], b[1], z0], i && i < p.length - 2 ? 0x1c1210 : 0x4a2c20); } B.pic(-op, op, lift, 0.82, z1, 'zsoot'); }
    B.lay(-op, op, -0.56, F + 0.01, lift + 0.004, 0x3a2620);
    /* what frames the opening */
    if (s.arch) { const n = 11; B.as(STONE); for (let i = 0; i < n; i++) { const a = Math.PI - (i + 0.5) / n * Math.PI, key = i === 5, x = Math.cos(a) * (op + 0.045), y = sh + Math.sin(a) * (0.17 + 0.05); B.push(x, y, F, 0, 0, a - Q).bx(-0.064, 0.064, -0.055, key ? 0.12 : 0.075, -0.02, key ? 0.05 : 0.028, key ? tone(s.stone, 1.12) : i % 2 ? s.stone : tone(s.stone, 0.86), { r: 0.012, under: true }).pop(); }
      for (const k of [-1, 1]) for (let j = 0; j < 4; j++) { const e = j % 2 ? 0.1 : 0.15; B.bx(k < 0 ? -op - e : op, k < 0 ? -op : op + e, lift + j * 0.137, lift + (j + 1) * 0.137 - 0.006, F - 0.02, F + 0.026, j % 2 ? tone(s.stone, 0.88) : s.stone, { r: 0.012 }); }
      if (s.rough) for (const [x, y, r] of [[-0.77, 0.28, 0.1], [-0.74, 0.88, 0.12], [0.76, 0.5, 0.11], [0.7, 0.97, 0.1], [-0.79, 0.58, 0.08], [0.79, 0.2, 0.09]]) B.push(x, y, F, 0, 0, x * 0.2).bx(-r, r, -r * 0.6, r * 0.6, -0.03, 0.035, [0xa89c8a, 0x8a8478, 0xb0a08c][(y * 10 | 0) % 3], { r: 0.03, under: true }).pop();
    } else if (white) { for (const k of [-1, 1]) { const x = k * 0.72; B.as(PLAIN).bx(x - 0.13, x + 0.13, lift, 0.2, F - 0.02, F + 0.085, s.stone, { r: 0.014 }); B.bx(x - 0.105, x + 0.105, 0.2, 0.95, F - 0.02, F + 0.055, s.stone, { r: 0.01 }); for (let j = -2; j <= 2; j++) B.rod([x + j * 0.038, 0.25, F + 0.056], [x + j * 0.038, 0.88, F + 0.056], 0.012, 0xe0d8ca, 5); B.bx(x - 0.135, x + 0.135, 0.93, 1.0, F - 0.02, F + 0.09, s.stone, { r: 0.018 }); B.push(x, 1.05, F + 0.05, Q).lathe([[0.05, 0], [0.045, 0.02], [0.02, 0.012], [0, 0.03]], 10, s.stone).pop(); }
      B.bx(-0.58, 0.58, 0.8, 0.98, F - 0.02, F + 0.045, s.stone, { r: 0.012 }); M.mould(0, 0.89, [[0.5, 0.065, F + 0.044], [0.5, 0.065, F + 0.054], [0.485, 0.05, F + 0.05]], BR); for (const k of [-1, 0, 1]) B.push(k * 0.22, 0.89, F + 0.045, Q).lathe([[k ? 0.03 : 0.045, 0], [k ? 0.024 : 0.036, 0.018], [0, 0.026]], 9, 0xe6dece).pop(); M.mould(0, 0.4, [[op + 0.045, 0.375, F], [op + 0.045, 0.375, F + 0.03], [op, 0.335, F + 0.02]], BR); }
    else { B.as(PLAIN).mould(0, 0.42, [[op + 0.075, 0.4, F], [op + 0.075, 0.4, F + 0.035], [op + 0.02, 0.35, F + 0.045], [op - 0.01, 0.32, F + 0.01]], 0x24242a); const h = []; for (let i = 0; i <= 8; i++) { const a = Math.PI - i / 8 * Math.PI; h.push([Math.cos(a) * op, 0.6 + Math.sin(a) * 0.15]); } B.sawn([[-op, 0.75], ...h, [op, 0.75]], F - 0.02, F + 0.012, 0x2a2a30, { side: 0x18181c }); B.tube(h.map(([x, y]) => [x * 0.99, y, F + 0.016]), 0.012, 0x4a4a52, 5); for (const k of [-1, 1]) M.push(k * 0.34, 0.715, F + 0.012, Q).lathe([[0.026, 0], [0.02, 0.012], [0, 0.018]], 8, BR).pop(); for (const k of [-1, 1]) { B.as(CROSS).bx(k * 0.83 - 0.07, k * 0.83 + 0.07, lift, 1.0, F - 0.02, F + 0.06, m, { r: 0.016 }).patch(k * 0.83 - 0.035, k * 0.83 + 0.035, 0.2, 0.88, F + 0.061, tone(m, 1.35)); } }
    /* the hearth */
    B.as(STONE).bx(-1.02, 1.02, 0, lift, -0.6, 0.27, white ? 0xd8d0c4 : s.iron ? 0x3a4a4c : tone(s.stone, 0.82), { r: 0.018 }); if (s.iron) { B.as(PLAIN); B.mat(-0.66, 0.66, -0.14, 0.2, lift + 0.003, 'ztile'); B.mat(-1, -0.66, -0.14, 0.2, lift + 0.003, 'ztile'); B.mat(0.66, 1, -0.14, 0.2, lift + 0.003, 'ztile'); }
    const mk = white ? PLAIN : WOOD; B.as(mk); for (const k of [-1, 1]) B.push(k * (white ? 0.72 : 0.7), 1.12, F, 0, -Q).sawn([[0, 0], [0.18, 0], [0.18, -0.045], [0.12, -0.07], [0.075, -0.15], [0, -0.21]], -0.05, 0.05, m, { back: true, side: tone(m, 0.85) }).pop();
    if (s.arch) B.bx(-1.03, 1.03, 1.1, 1.22, -0.61, 0.06, m, { r: 0.03, top: tone(m, 1.25), under: true }); else { B.bx(-0.94, 0.94, 1.08, 1.13, -0.61, -0.05, dk, { r: 0.012, under: true }); B.bx(-0.99, 0.99, 1.13, 1.165, -0.61, 0.0, m, { r: 0.012, under: true }); B.bx(-1.04, 1.04, 1.165, 1.21, -0.61, 0.05, m, { r: 0.016, top: tone(m, 1.15), under: true }); }
    const t = s.arch ? 1.22 : 1.21;
    /* the breast going on up behind what hangs on it */
    B.as(STONE); { const u = 2.2, zb = -0.54, plain = !s.arch, col = white ? 0xe4dccc : 0x3f6a66; if (plain) { B.as(PLAIN).bx(-0.8, 0.8, t, u, -0.6, zb, col, { r: 0.01 }); B.mould(0, (t + u) / 2, [[0.72, (u - t) / 2 - 0.08, zb], [0.72, (u - t) / 2 - 0.08, zb + 0.016], [0.69, (u - t) / 2 - 0.11, zb + 0.004]], tone(col, 1.15)); } else { tiled(B, -0.78, 0.78, t, u, zb, s.face, 0.66, 0.55, 0xe8e0dc); for (const k of [-1, 1]) B.quad([k * 0.78, t, k > 0 ? zb : -0.62], [k * 0.78, t, k > 0 ? -0.62 : zb], [k * 0.78, u, k > 0 ? -0.62 : zb], [k * 0.78, u, k > 0 ? zb : -0.62], tone(s.stone, 0.7)); } B.as(s.arch ? WOOD : PLAIN).bx(-0.86, 0.86, u, u + 0.05, -0.61, zb + 0.05, plain ? tone(col, 1.1) : dk, { r: 0.014, under: true }); }
    /* over it */
    if (s.over) { B.as(WOOD).push(0, t + 0.5, -0.535, -0.04).mould(0, 0, [[0.52, 0.34, 0], [0.52, 0.34, 0.04], [0.49, 0.31, 0.055], [0.45, 0.27, 0.035]], 0x4a2a16).pic(-0.45, 0.45, -0.27, 0.27, 0.034, s.over).pop(); M.push(0, t + 0.5, -0.535, -0.04).mould(0, 0, [[0.462, 0.282, 0.046], [0.43, 0.25, 0.036]], BR).pop(); }
    else { M.push(0, t + 0.5, -0.535, Q); M.lathe([[0.42, 0], [0.42, 0.03], [0.39, 0.055], [0.35, 0.045], [0.335, 0.022]], 24, 0xc99a3a); B.as(PLAIN).push(0, t + 0.5, -0.535, Q).disc(0, 0.024, 0, 0.336, 0x8fa4ae, null, 24).disc(-0.06, 0.026, 0.05, 0.2, 0xa8bcc4, null, 18).pop(); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; M.ball(Math.cos(a) * 0.385, 0.055, Math.sin(a) * 0.385, 0.02, 0xe8c06a, 4, 2); } M.pop(); B.push(0, t + 0.5, -0.506); for (const [a, w] of [[-0.12, 0.07], [0.02, 0.03]]) B.quad([a - 0.1, -0.2, 0], [a - 0.1 + w, -0.2, 0], [a + 0.12 + w, 0.22, 0], [a + 0.12, 0.22, 0], 0xf0f8fa); B.pop(); }
    /* on the shelf */
    const z = -0.26; B.as(WOOD).push(0.05, t, z + 0.06); B.sawn([[-0.12, 0], [-0.12, 0.05], [-0.08, 0.07], [-0.075, 0.16], [0, 0.215], [0.075, 0.16], [0.08, 0.07], [0.12, 0.05], [0.12, 0]], -0.045, 0.045, white ? 0x2a2024 : 0x6b3a20, { side: 0x3a2014 }); B.pop(); M.push(0.05, t + 0.125, z + 0.106, Q).lathe([[0.056, 0], [0.056, 0.01], [0.046, 0.012]], 14, BR).pop(); B.push(0.05, t + 0.125, z + 0.107, Q).disc(0, 0.005, 0, 0.047, 0xf8f0dc, null, 14).pop(); B.push(0.05, t + 0.125, z + 0.113).patch(-0.004, 0.004, 0, 0.034, 0, INK).push(0, 0, 0, 0, 0, -1.9).patch(-0.004, 0.004, 0, 0.026, 0, INK).pop().pop();
    for (const x of [-0.72, 0.76]) { M.push(x, t, z + 0.06).lathe([[0.055, 0], [0.05, 0.014], [0.016, 0.03], [0.024, 0.06], [0.013, 0.09], [0.013, 0.12], [0.036, 0.13], [0.024, 0.145]], 10, BR).pop(); candle(c, x, t + 0.14, z + 0.06, x < 0 ? 0.13 : 0.09); }
    B.as(PLAIN).push(-0.36, t, z + 0.05); B.bx(-0.06, 0.06, 0, 0.012, -0.03, 0.03, 0x3a2114, { r: 0 }); B.push(0, 0.03, 0).sawn([[-0.1, 0.05], [-0.07, 0], [0.07, 0], [0.12, 0.06], [0.05, 0.045], [-0.05, 0.045]], -0.022, 0.022, 0x7a4526, { back: true }).pop(); B.rod([0, 0.06, 0], [0, 0.27, 0], 0.005, 0x3a2114, 4); for (const [y, w] of [[0.1, 0.075], [0.175, 0.055]]) B.quad([-w, y, 0.004], [w * 0.7, y, 0.03], [w * 0.55, y + 0.07, 0.02], [-w * 0.7, y + 0.07, 0.002], 0xf4ecd8); B.pop();
    /* THE FIRE */
    const fz = -0.36, fy = lift; for (const k of [-1, 1]) { M.push(k * 0.29, fy, F - 0.04); M.lathe([[0.03, 0], [0.012, 0.03], [0.012, 0.16], [0.022, 0.175], [0.03, 0.2], [0.012, 0.225], [0, 0.23]], 8, BR); M.pop(); B.as(PLAIN).rod([k * 0.29, fy + 0.05, F - 0.05], [k * 0.29, fy + 0.05, -0.52], 0.012, IRON, 4); } for (const y of [0.06, 0.1]) B.rod([-0.3, fy + y, F - 0.05], [0.3, fy + y, F - 0.05], 0.009, IRON, 4);
    shining(c, (q) => 0.86 + Math.sin(q * 2.1) * 0.1 + Math.sin(q * 5.3) * 0.05, () => { G.mat(-0.34, 0.34, -0.53, -0.27, fy + 0.03, 'zember'); G.push(0, fy + 0.03, -0.27).pic(-0.27, 0.27, -0.02, 0.05, 0.02, 'zember').pop(); });
    B.as(CROSS); for (const [x0, x1, y0, y1, dz, r] of [[-0.31, 0.29, 0.1, 0.11, -0.08, 0.052], [-0.28, 0.32, 0.12, 0.09, 0.05, 0.048], [-0.24, 0.2, 0.2, 0.17, -0.02, 0.045]]) { const a = [x0, fy + y0, fz + dz], b = [x1, fy + y1, fz + dz + 0.03]; B.tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.008, (a[2] + b[2]) / 2], b], r, 0x4a2c1c, 7); for (const [e, k] of [[a, -1], [b, 1]]) { B.push(e[0], e[1], e[2], 0, 0, -k * Q).disc(0, 0.002, 0, r, 0xd8a868, null, 7).disc(0, 0.004, 0, r * 0.55, 0xa8703a, null, 6).pop(); } G.push((a[0] + b[0]) / 2, a[1] - r * 0.6, a[2] + r * 0.82).patch(-0.12, 0.1, 0, 0.012, 0, 0xff7a1a).pop(); }
    flame(c, 0.0, fy + 0.1, fz, 0.42, 0.1, 0xffdf7a, 0xffb040, 6); flame(c, -0.15, fy + 0.1, fz + 0.02, 0.29, 0.075, 0xffb03a, 0xff7a22); flame(c, 0.16, fy + 0.1, fz, 0.32, 0.08, 0xffa030, 0xff6a1a); flame(c, 0.06, fy + 0.12, fz + 0.09, 0.2, 0.05, 0xffc850, 0xff8a2a); flame(c, -0.07, fy + 0.12, fz + 0.08, 0.24, 0.055, 0xff8a2a, 0xf0501a); flame(c, 0.25, fy + 0.08, fz - 0.04, 0.17, 0.05, 0xff8a2a, 0xe8501a); flame(c, -0.25, fy + 0.08, fz - 0.03, 0.19, 0.05, 0xffb040, 0xf0601a);
    for (let k = 0; k < 5; k++) { const x = -0.18 + k * 0.09; moving(c, (q, u) => { const f = (u * 0.42 + k * 0.23) % 1; about(q, x, fy + 0.3, fz + 0.06, 0, 0, 0, f > 0.75 ? 0.001 : 1 - f, f > 0.75 ? 0.001 : 1 - f, 1); q.elements[13] += f * 0.42; q.elements[12] += Math.sin(u * 3 + k * 2) * 0.03; }, () => G.push(x, fy + 0.3, fz + 0.06, 0, 0, 0.78).patch(-0.007, 0.007, -0.007, 0.007, 0, 0xffd060).pop()); }
    shining(c, (q, h, I) => (I.wx === 'snow' ? 1.05 : 0.84) + Math.sin(q * 9.1) * 0.06 + Math.sin(q * 5.7) * 0.07 + Math.sin(q * 14.3) * 0.04, () => { pool(L, 0, 0.075, 0.02, 0.85, 0.25, 0xff9a44, 0.55); pool(L, 0, 0.016, 0.9, 1.8, 1.35, 0xff9040, 0.42); });
    /* the irons */
    M.push(0.86, lift, 0.1); M.lathe([[0.085, 0], [0.08, 0.014], [0.014, 0.03], [0.011, 0.5], [0.024, 0.51], [0.02, 0.55], [0, 0.565]], 9, BR); M.hoop(0, 0.44, 0, 0.055, 0.006, BR, 10, 3); M.pop(); for (const [a, k] of [[0.7, 0], [2.6, 1], [4.6, 2]]) { const x = 0.86 + Math.cos(a) * 0.058, zz = 0.1 + Math.sin(a) * 0.058; M.rod([x, lift + 0.05, zz], [x, lift + 0.46, zz], 0.008, 0x6a6e74, 4); M.ball(x, lift + 0.48, zz, 0.016, BR, 6, 3); if (k === 1) B.as(CROSS).push(x, lift + 0.03, zz).lathe([[0.022, 0], [0.03, 0.05], [0.012, 0.09]], 6, 0xa87a44).pop(); if (k === 2) M.push(x, lift + 0.07, zz, 0.15, 0.4).bx(-0.03, 0.03, -0.06, 0.03, -0.004, 0.004, 0x4a4e54, { r: 0.003, under: true }).pop(); }
    B.as(PLAIN).push(-0.8, lift, 0.07); band(B, 0.12, 0, 0.16, 0.15, 14, 'zweave', 5, 0xb88a52, 0.8); band(B, 0.155, 0.15, 0.115, 0.001, 10, 'zweave', 5, 0x5a3a20, 0.8); B.hoop(0, 0.155, 0, 0.16, 0.012, 0x8a5e30, 14, 4, 0.8); B.as(CROSS); for (const [x, y, zz, r] of [[-0.05, 0.1, 0, 0.045], [0.05, 0.1, 0.02, 0.042], [0, 0.17, 0, 0.043]]) { B.tube([[x, y, zz - 0.15], [x, y + 0.01, zz + 0.15]], r, 0x6a4428, 7); B.push(x, y + 0.01, zz + 0.151, Q).disc(0, 0, 0, r, 0xe0b478, null, 7).disc(0, 0.002, 0, r * 0.5, 0xb07a40, null, 6).pop(); } B.pop().as(WOOD);
  },

  /* A CASK ON END with a head let into the top to stand a glass on */
  barrel(c) {
    const { B, M, s } = c, n = 16, H = 1.03, prof = [[0.275, 0], [0.312, 0.16], [0.338, 0.36], [0.345, 0.51], [0.338, 0.66], [0.312, 0.86], [0.285, H]]; B.as(CROSS);
    for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.012, b = (i + 1) / n * TAU - 0.012, e = (i + 1) / n * TAU + 0.012, col = tone(s.wood, [1, 0.86, 1.1, 0.94, 1.04][i * 3 % 5]), j = tone(s.wood, 0.4), P = (t, [r, y]) => [Math.cos(t) * r, y, Math.sin(t) * r]; for (let k = 0; k + 1 < prof.length; k++) { const p = prof[k], q = prof[k + 1]; B.quad(P(b, p), P(a, p), P(a, q), P(b, q), col); B.quad(P(e, p), P(b, p), P(b, q), P(e, q), j); } }
    for (const [y, r] of [[0.05, 0.293], [0.24, 0.329], [0.76, 0.33], [0.95, 0.305]]) { B.as(PLAIN).lathe([[r - 0.004, y - 0.03], [r + 0.008, y - 0.026], [r + 0.009, y + 0.026], [r - 0.004, y + 0.03]], 22, s.hoop); M.hoop(0, y + 0.026, 0, r + 0.006, 0.006, s.hoop, 18, 3); B.as(CROSS); for (const a of [0.7, 0.86]) { M.push(Math.cos(a) * (r + 0.008), y, Math.sin(a) * (r + 0.008), 0, Q - a); nut(M, 0, 0, 0, 0.012, s.hoop); M.pop(); } }
    B.as(WOOD).lathe([[0.3, H], [0.4, H + 0.014], [0.425, H + 0.03], [0.425, H + 0.055], [0.41, 1.1]], 22, tone(s.top, 0.72)); B.disc(0, 1.1, 0, 0.41, s.top, 'zhead', 22); M.lathe([[0.424, H + 0.03], [0.431, H + 0.034], [0.431, H + 0.05], [0.424, H + 0.054]], 22, s.hoop);
    /* the bung in its stave */
    { const a = 0.78, r = 0.343; B.as(PLAIN).push(Math.cos(a) * r, 0.51, Math.sin(a) * r, 0, Q - a).push(0, 0, 0, Q).lathe([[0.034, 0], [0.03, 0.02], [0, 0.022]], 9, 0xd8b078).pop().pop(); const f = 1.2, q = 0.318; M.push(Math.cos(f) * q, 0.18, Math.sin(f) * q, 0, Q - f); M.push(0, 0, 0, Q).lathe([[0.026, 0], [0.018, 0.012], [0.014, 0.1], [0.019, 0.105], [0, 0.112]], 8, BR).pop(); M.rod([0, 0, 0.075], [0, -0.05, 0.08], 0.011, BR, 6); M.rod([0, 0.01, 0.06], [0, 0.05, 0.06], 0.007, BR, 5); M.rod([-0.03, 0.055, 0.06], [0.03, 0.055, 0.06], 0.009, BR, 5); M.pop(); }
    M.hoop(0, 0.17, 0, 0.42, 0.013, s.hoop, 20, 4); for (let k = 0; k < 4; k++) { const a = k * Q + 0.3; M.rod([Math.cos(a) * 0.3, 0.17, Math.sin(a) * 0.3], [Math.cos(a) * 0.42, 0.17, Math.sin(a) * 0.42], 0.01, s.hoop, 4); }
    /* a bowl of nuts */
    B.as(PLAIN).push(0.12, 1.1, -0.17).lathe([[0.045, 0], [0.09, 0.035], [0.098, 0.05], [0.086, 0.042]], 12, 0x2f6f78).disc(0, 0.043, 0, 0.087, 0xffffff, 'znuts', 10).pop(); M.push(-0.16, 1.1, -0.16).lathe([[0.05, 0], [0.056, 0.01], [0.04, 0.014]], 10, BR).pop(); candle(c, -0.16, 1.11, -0.16, 0.06); B.as(WOOD);
  },

  /* THE CHESTERFIELD */
  sofa(c) {
    const { B, M, s } = c, h = s.hide, hi = tone(h, 1.16), dk = tone(h, 0.66);
    B.mat(-1.22, 1.22, -1.0, 1.15, 0.01, 'zrug'); for (const k of [-1, 1]) for (let i = 0; i < 16; i++) B.lay(k > 0 ? 1.22 : -1.28, k > 0 ? 1.28 : -1.22, -0.98 + i * 0.133, -0.925 + i * 0.133, 0.009, 0xe8d8b0);
    inn(c, 0, 0, -0.62); B.as(WOOD); for (const x of [-0.94, 0.94]) for (const z of [-0.33, 0.32]) { B.push(x, 0, z).lathe([[0.028, 0.02], [0.048, 0.04], [0.05, 0.07], [0.032, 0.1], [0.05, 0.13]], 9, s.wood).pop(); M.ball(x, 0.018, z, 0.02, BR, 6, 3); }
    B.as(PLAIN).bx(-1.0, 1.0, 0.12, 0.3, -0.38, 0.35, h, { r: 0.03, off: 'front' }); quilted(B.push(0, 0, 0.35), -0.98, 0.98, 0.13, 0.3, 8, 1, 0.02, h, dk); B.pop(); B.rod([-0.99, 0.13, 0.356], [0.99, 0.13, 0.356], 0.011, hi, 5);
    for (const k of [-1, 1]) { B.bx(k < 0 ? -0.86 : 0.004, k < 0 ? -0.004 : 0.86, 0.3, 0.485, -0.24, 0.385, h, { r: 0.05, top: hi }); for (const y of [0.335, 0.455]) B.rod([k * 0.045, y, 0.386], [k * 0.82, y, 0.386], 0.009, hi, 5); }
    /* the back */
    B.push(0, 0.44, -0.24, -0.12); quilted(B, -0.88, 0.88, 0, 0.4, 7, 2, 0.045, h, dk); B.pop(); B.bx(-0.96, 0.96, 0.28, 0.8, -0.42, -0.3, h, { r: 0.02 }); B.rod([-1.0, 0.85, -0.345], [1.0, 0.85, -0.345], 0.088, hi, 9); B.rod([-0.97, 0.79, -0.262], [0.97, 0.79, -0.262], 0.01, dk, 4);
    for (const k of [-1, 1]) {
      B.bx(k * 0.93 - 0.07, k * 0.93 + 0.07, 0.28, 0.8, -0.38, 0.35, h, { r: 0.02 }); B.push(k * 0.862, 0.48, 0, 0, -k * Q); quilted(B, -0.36, 0.3, 0, 0.32, 2, 1, 0.03, h, dk); B.pop(); B.rod([k * 0.96, 0.85, -0.345], [k * 0.96, 0.85, 0.36], 0.088, hi, 9);
      /* the scroll: a disc, its welt, and the panel under it, all nailed round */
      B.push(k * 0.96, 0.85, 0.36, Q).lathe([[0.088, 0], [0.078, 0.016], [0.03, 0.012], [0.028, 0.022], [0, 0.026]], 14, h).pop(); B.sawn([[k * 0.96 - 0.09, 0.14], [k * 0.96 + 0.09, 0.14], [k * 0.96 + 0.075, 0.5], [k * 0.96 + 0.09, 0.82], [k * 0.96 - 0.09, 0.82], [k * 0.96 - 0.075, 0.5]], 0.34, 0.366, h, { side: dk }); for (let i = 0; i < 7; i++) for (const e of [-1, 1]) { const y = 0.18 + i * 0.086; nut(M, k * 0.96 + e * (0.066 + Math.abs(y - 0.5) * 0.03), y, 0.366, 0.0095, BR); }
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; nut(M, k * 0.96 + Math.cos(a) * 0.066, 0.85 + Math.sin(a) * 0.066, 0.374, 0.009, BR); }
    }
    /* a cushion in the corner */
    B.as(CLOTH).push(-0.66, 0.65, -0.1, -0.35, 0.35, 0.2); for (const f of [1, -1]) { const n = 4, P = (i, j) => { const u = i / n * 2 - 1, v = j / n * 2 - 1; return [u * 0.19 * (1 - v * v * 0.08), v * 0.19 * (1 - u * u * 0.08), f * 0.08 * Math.sqrt((1 - u * u) * (1 - v * v))]; }; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; B.quad(...(f > 0 ? q : q.reverse()), s.throw); } } B.pop();
    { const R = 0.1, pts = []; for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; pts.push([0.96 - Math.cos(a) * R, 0.85 + Math.sin(a) * R]); } pts.unshift([0.852, 0.6]); pts.push([1.072, 0.42]); const U = ART.zplaid; let run = 0; for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.12, v0 = U[1] + run * (U[3] - U[1]), v1 = U[1] + Math.min(1, run + l) * (U[3] - U[1]); run += l; const z0 = -0.12, z1 = 0.24; B.tri([a[0], a[1], z1], [b[0], b[1], z1], [b[0], b[1], z0], 0xffffff, [U[0], v0, U[0], v1, U[2], v1]); B.tri([a[0], a[1], z1], [b[0], b[1], z0], [a[0], a[1], z0], 0xffffff, [U[0], v0, U[2], v1, U[2], v0]); } for (let i = 0; i < 10; i++) B.rod([1.073, 0.425, -0.1 + i * 0.036], [1.08, 0.375, -0.1 + i * 0.036], 0.006, 0xf0d080, 3); }
    out(c);
    /* the low table */
    inn(c, 0, 0, 0.62); B.as(WOOD); for (const x of [-0.48, 0.48]) for (const z of [-0.19, 0.19]) { B.push(x, 0, z).lathe([[0.022, 0], [0.034, 0.02], [0.02, 0.06], [0.036, 0.13], [0.024, 0.2], [0.04, 0.29], [0.04, 0.36]], 8, s.wood).pop(); M.push(x, 0, z).lathe([[0.026, 0], [0.03, 0.03], [0.024, 0.035]], 8, BR).pop(); }
    B.bx(-0.49, 0.49, 0.29, 0.355, -0.2, 0.2, s.wood, { r: 0.008 }); B.bx(-0.57, 0.57, 0.355, 0.395, -0.27, 0.27, tone(s.wood, 1.2), { r: 0.016, top: tone(s.wood, 1.7), under: true }); B.bx(-0.47, 0.47, 0.1, 0.122, -0.18, 0.18, s.wood, { r: 0.006, under: true }); B.pic(-0.2, 0.2, 0.3, 0.348, 0.2015, 'zspine', s.wood); nut(M, 0, 0.322, 0.202, 0.014, BR);
    B.as(PLAIN).push(0.14, 0.395, 0, 0, 0.18); B.bx(-0.17, 0.17, 0, 0.022, -0.17, 0.17, 0x3a2014, { r: 0.006 }); B.mat(-0.15, 0.15, -0.15, 0.15, 0.0235, 'zchess'); for (const [i, j, w, t] of [[0, 7, 1, 0], [2, 6, 1, 1], [3, 4, 1, 0], [5, 6, 1, 2], [6, 7, 1, 0], [4, 7, 1, 2], [1, 1, 0, 0], [3, 0, 0, 2], [4, 3, 0, 0], [6, 1, 0, 1], [5, 2, 0, 0], [7, 0, 0, 1]]) { const H = 0.03 + t * 0.014; B.push(-0.131 + i * 0.0375, 0.024, -0.131 + j * 0.0375).lathe([[0.013, 0], [0.006, 0.014], [0.011, H * 0.85], [0, H + 0.008]], 4, w ? 0xf8ecd0 : 0x2a1a14).pop(); } B.pop();
    B.push(-0.33, 0.396, 0.02, 0, -0.3).bx(-0.1, 0.1, 0, 0.012, -0.13, 0.13, 0xefe8d4, { r: 0, t: { top: 'zpaper' } }).pop(); B.push(-0.3, 0.41, 0.09, 0, 0.6); M.push(-0.3, 0.413, 0.09, 0, 0.6); for (const x of [-0.03, 0.03]) M.push(x, 0, 0).hoop(0, 0, 0, 0.022, 0.0035, BR, 9, 3).pop(); M.rod([-0.008, 0, 0], [0.008, 0, 0], 0.003, BR, 3); M.pop(); B.pop();
    for (const [y, a, col] of [[0, 0.1, 0x8a2a2a], [0.028, -0.1, 0x24506a], [0.056, 0.2, 0xc89a3a]]) B.push(0.2, 0.122 + y, 0, 0, a).bx(-0.13, 0.13, 0, 0.026, -0.09, 0.09, col, { r: 0.004 }).pop(); out(c); B.as(WOOD);
  },

  /* THE LONG TABLE */
  shuffle(c) {
    const { B, M, s } = c, X = 1.72, w = s.wood, dk = tone(w, 0.7), y = 0.82;
    for (const k of [-1, 1]) { const x = k * 1.12; B.as(WOOD).bx(x - 0.1, x + 0.1, 0.03, 0.11, -0.33, 0.33, dk, { r: 0.02 }); for (const z of [-0.29, 0.29]) M.push(x, 0, z).lathe([[0.04, 0], [0.036, 0.014], [0.014, 0.02], [0.014, 0.04]], 9, s.trim).pop(); for (const z of [-0.18, 0.18]) B.as(CROSS).push(x, 0.1, z).lathe([[0.05, 0], [0.062, 0.03], [0.036, 0.08], [0.066, 0.24], [0.04, 0.38], [0.062, 0.43], [0.062, 0.49]], 10, w).pop(); B.as(WOOD).bx(x - 0.13, x + 0.13, 0.57, 0.64, -0.29, 0.29, dk, { r: 0.016, under: true }); }
    B.as(WOOD).bx(-1.1, 1.1, 0.24, 0.31, -0.035, 0.035, w, { r: 0.012, under: true }); for (const x of [-0.5, 0, 0.5]) { M.rod([x, 0.6, -0.27], [x, 0.6, 0.27], 0.011, 0x7c8286, 5); M.ball(x, 0.6, 0.285, 0.02, s.trim, 6, 3); }
    /* the cradle */
    B.bx(-X, X, 0.63, 0.7, -0.33, 0.33, dk, { r: 0.012, under: true }); for (const k of [-1, 1]) { B.bx(-X, X, 0.66, 0.875, k * 0.335 - 0.03, k * 0.335 + 0.03, w, { r: 0.012 }); B.as(CROSS).bx(k * X - 0.03, k * X + 0.03, 0.66, 0.875, -0.365, 0.365, w, { r: 0.012 }).as(WOOD); M.rod([-X + 0.02, 0.72, k * 0.367], [X - 0.02, 0.72, k * 0.367], 0.007, s.trim, 4); B.as(PLAIN).rod([-X, 0.878, k * 0.335], [X, 0.878, k * 0.335], 0.031, tone(s.felt, 0.8), 8); B.rod([k * X, 0.878, -0.335], [k * X, 0.878, 0.335], 0.031, tone(s.felt, 0.8), 8).as(WOOD); for (const z of [-0.335, 0.335]) M.ball(k * X, 0.882, z, 0.038, s.trim, 8, 4); }
    B.as(CLOTH).lay(-X, X, -0.31, 0.31, 0.72, s.felt).as(WOOD); B.bx(-1.6, 1.6, 0.72, y, -0.225, 0.225, tone(s.lane, 0.62), { r: 0.006, off: 'top' }); B.mat(0, 1.6, -0.225, 0.225, y, 'zlane', s.lane); B.push(0, 0, 0, 0, Math.PI).mat(0, 1.6, -0.225, 0.225, y, 'zlane', s.lane).pop();
    /* the weights */
    for (const [x, z, k] of [[1.38, -0.08, 0], [1.2, 0.1, 1], [0.96, -0.03, 0], [1.5, 0.08, 1], [0.62, 0.12, 0], [-1.34, -0.1, 1], [-1.44, 0.03, 0], [-1.33, 0.13, 1]]) { M.push(x, y, z).lathe([[0.05, 0], [0.05, 0.022], [0.034, 0.03]], 10, STEEL).pop(); B.as(PLAIN).push(x, y + 0.028, z).lathe([[0.034, 0], [0.034, 0.012], [0.013, 0.02], [0, 0.032]], 8, k ? 0x2f6fd0 : 0xd8302a).pop(); }
    /* one more slides down the lane now */
    moving(c, (m, t, I) => { const u = (t + 4) % 17 / 2.4, e = I.open && u < 1 ? 1 - Math.pow(1 - u, 3) : 1; m.makeTranslation((e - 1) * 2.1, 0, Math.sin(Math.floor((t + 4) / 17) * 2.4) * 0.07 * (I.open ? 1 : 0)); }, () => { M.push(1.05, y, -0.12).lathe([[0.05, 0], [0.05, 0.022], [0.034, 0.03]], 10, STEEL).pop(); B.as(PLAIN).push(1.05, y + 0.028, -0.12).lathe([[0.034, 0], [0.034, 0.012], [0.013, 0.02], [0, 0.032]], 8, 0xe0a83a).pop(); });
    /* beads on a wire at the middle */
    B.as(WOOD); for (const x of [-0.42, 0.42]) B.bx(x - 0.018, x + 0.018, 0.87, 1.13, -0.36, -0.31, w, { r: 0.006 }); for (const [h, col, n] of [[1.09, 0xd8302a, 5], [1.01, 0x2f6fd0, 7]]) { M.rod([-0.42, h, -0.335], [0.42, h, -0.335], 0.006, s.trim, 4); for (let i = 0; i < 15; i++) B.as(PLAIN).push((i < n ? -0.39 + i * 0.042 : 0.39 - (14 - i) * 0.042), h, -0.335, 0, 0, Q).lathe([[0.012, -0.017], [0.026, 0], [0.012, 0.017]], 5, i % 5 === 4 ? CREAM : col).pop(); }
    M.push(-0.6, 0.905, 0.335).lathe([[0.03, 0], [0.03, 0.09], [0.033, 0.095], [0.02, 0.118], [0, 0.12]], 10, STEEL).pop(); B.as(PLAIN).push(-0.6, 0.905, 0.335).lathe([[0.0312, 0.02], [0.0312, 0.07]], 10, 0xe0a83a).pop().as(WOOD);
  },

  /* PINBALL */
  pinball(c) {
    const { B, M, G, L, s } = c, T = PINS[s.art], ed = s.edge, X = 0.33, tilt = Math.atan2(0.17, 0.86);
    /* the body */
    const S = [[-0.46, 0.46], [-0.46, 0.98], [0.42, 0.8], [0.5, 0.78], [0.5, 0.44]]; B.as(PLAIN); for (const k of [-1, 1]) { B.push(k * X, 0, 0, 0, k * Q); B.sawn(S.map(([z, y]) => [-k * z, y]), -0.02, 0.02, 0xffffff, { front: 'zside_' + s.art, side: s.side }); B.pop(); M.beam([k * (X + 0.005), 0.988, -0.44], [k * (X + 0.005), 0.808, 0.44], 0.045, 0.022, STEEL, { r: 0.006 }); }
    B.bx(-X, X, 0.44, 0.78, 0.47, 0.5, s.side, { r: 0.006 }); B.bx(-X, X, 0.44, 0.7, -0.46, 0.47, tone(s.side, 0.6), { r: 0 }); M.bx(-X - 0.03, X + 0.03, 0.775, 0.812, 0.435, 0.52, STEEL, { r: 0.014, under: true });
    /* legs */
    for (const x of [-1, 1]) for (const z of [-0.4, 0.45]) { M.tube([[x * X, 0.6, z], [x * (X + 0.012), 0.45, z], [x * (X + 0.03), 0.03, z + (z > 0 ? 0.03 : -0.03)]], [0.034, 0.03, 0.02], STEEL, 5); M.push(x * (X + 0.03), 0, z + (z > 0 ? 0.03 : -0.03)).lathe([[0.034, 0], [0.03, 0.014], [0.01, 0.03]], 8, 0x9aa0a6).pop(); for (const y of [0.56, 0.5]) nut(M, x * (X - 0.02), y, z > 0 ? 0.502 : 0.5, 0.012, STEEL); }
    /* the front */
    B.pic(-0.12, 0.12, 0.48, 0.7, 0.5015, 'zcoin'); G.push(-0.24, 0.66, 0.5, Q).lathe([[0.022, 0], [0.018, 0.01], [0, 0.014]], 8, ed).pop(); M.push(0.24, 0.66, 0.5, Q); M.lathe([[0.03, 0], [0.026, 0.012], [0.01, 0.016], [0.01, 0.07], [0.022, 0.078], [0.026, 0.1], [0.014, 0.112], [0, 0.114]], 9, STEEL); M.pop(); for (const k of [-1, 1]) G.push(k * (X + 0.02), 0.72, 0.38, 0, 0, -k * Q).lathe([[0.02, 0], [0.017, 0.012], [0, 0.016]], 8, 0xff4a3a).pop();
    /* the field */
    inn(c, 0, 0.868, 0.0, tilt); G.mat(-0.3, 0.3, -0.45, 0.43, 0, 'zfield_' + s.art, 0xe8e8f0); for (const k of [-1, 1]) B.bx(k * 0.305 - 0.012, k * 0.305 + 0.012, -0.03, 0.05, -0.46, 0.44, 0x18141c, { r: 0 });
    const at = (px, py) => [-0.3 + px / 34 * 0.6, -0.45 + py / 62 * 0.88];
    [[9, 15], [20, 15], [15, 22]].forEach(([u, v], i) => { const [x, z] = at(u, v); B.push(x, 0, z).lathe([[0.034, 0], [0.034, 0.03]], 9, 0xf4f0e8).pop(); M.push(x, 0.012, z).hoop(0, 0, 0, 0.044, 0.006, STEEL, 12, 4).pop(); shining(c, (t) => 0.62 + (Math.sin(t * 3 + i * 2.1) > 0.2 ? 0.75 : 0), () => G.push(x, 0.03, z).lathe([[0.056, 0], [0.056, 0.012], [0.04, 0.022, T.hi ? parseInt(T.hi.slice(1), 16) : ed], [0, 0.027, ed]], 10, s.lamp).pop()); });
    for (const k of [-1, 1]) { const [x, z] = at(k < 0 ? 6.5 : 23.5, 45), A = [x + k * 0.028, 0.03, z - 0.07], D = [x + k * 0.028, 0.03, z + 0.05], E = [x - k * 0.035, 0.03, z + 0.09]; if (k > 0) G.tri(A, E, D, ed); else G.tri(A, D, E, ed); for (const [p, q] of [[A, E], [A, D], [D, E]]) B.rod(p, q, 0.007, 0xf4f0e8, 4); }
    /* the flippers */
    for (const k of [-1, 1]) { const [x, z] = at(k < 0 ? 10 : 20, 56.5); moving(c, (m, t) => { const u = (t * 0.23 + (k > 0 ? 0.08 : 0)) % 1, f = u < 0.03 ? u / 0.03 : u < 0.07 ? 1 : u < 0.1 ? (0.1 - u) / 0.03 : 0; pv.copy(tiltM); about(m, x, 0.03, z, 0, k * f * 0.95, 0); m.premultiply(tiltM).multiply(tiltI); }, () => { B.push(x, 0.03, z, 0, k < 0 ? -0.5 : Math.PI + 0.5); B.bx(0, 0.085, -0.004, 0.02, -0.012, 0.012, 0xf8f4ec, { r: 0.006, under: true }); B.lathe([[0.018, -0.004], [0.018, 0.02], [0, 0.024]], 8, parseInt(T.a.slice(1), 16)); B.pop(); }); }
    M.ball(...((p) => [p[0], 0.02, p[1]])(at(31.5, 55)), 0.017, 0xf4f8fa, 7, 4); for (const [u, v] of [[4, 12], [26, 12], [3.6, 40], [26.6, 40]]) { const [x, z] = at(u, v); B.push(x, 0, z).lathe([[0.012, 0], [0.012, 0.04], [0, 0.046]], 6, parseInt(T.c.slice(1), 16)).pop(); }
    /* the glass */
    out(c); inn(c, 0, 0.915, 0, tilt); for (const [a, w] of [[-0.2, 0.05], [-0.1, 0.016]]) L.quad([a, 0, 0.3], [a + w, 0, 0.3], [a + w + 0.22, 0, -0.3], [a + 0.22, 0, -0.3], 0x141820); out(c);
    /* the head */
    B.as(PLAIN).bx(-0.3, 0.3, 0.94, 1.1, -0.56, -0.4, tone(s.side, 0.7), { r: 0.01 }); B.bx(-0.39, 0.39, 1.06, 1.78, -0.6, -0.36, s.side, { r: 0.014, under: true }); M.mould(0, 1.42, [[0.39, 0.36, -0.362], [0.39, 0.36, -0.348], [0.368, 0.338, -0.344], [0.35, 0.32, -0.356]], STEEL); shining(c, (t) => 0.94 + Math.sin(t * 1.7) * 0.05, () => G.pic(-0.352, 0.352, 1.14, 1.74, -0.355, 'zglass_' + s.art)); B.pic(-0.352, 0.352, 1.1, 1.14, -0.3548, 'zmesh', 0x4a4a52); B.bx(-0.41, 0.41, 1.775, 1.81, -0.61, -0.345, ed, { r: 0.01, under: true }); for (const k of [-1, 1]) B.push(k * 0.392, 0, 0, 0, k * Q).pic(k > 0 ? 0.36 : -0.6, k > 0 ? 0.6 : -0.36, 1.12, 1.7, 0, 'zside_' + s.art).pop();
    /* chase lights round the head */
    for (let i = 0; i < 14; i++) { const u = i / 13, x = -0.34 + u * 0.68; shining(c, (t) => (Math.floor(t * 5) + i) % 4 ? 0.4 : 1.25, () => G.push(x, 1.822, -0.37).lathe([[0.014, -0.01], [0.012, 0.01], [0, 0.02]], 5, i % 2 ? s.lamp : ed).pop()); }
    shining(c, (t) => 0.8 + Math.sin(t * 1.7) * 0.12, () => pool(L, 0, 0.014, 0.42, 0.62, 0.5, s.lamp, 0.2)); B.as(WOOD);
  },

  /* THE CUE RACK */
  cues(c) {
    const { B, M, G, L, s } = c, w = s.wood, dk = tone(w, 0.66), y0 = 0.92, y1 = 2.42;
    B.as(CROSS).bx(-0.56, 0.56, y0, y1, 0, 0.035, dk, { r: 0.01, off: 'back' }); for (const x of [-0.54, -0.215, 0.215, 0.54]) B.bx(x - 0.03, x + 0.03, y0, y1, 0.02, 0.065, w, { r: 0.01, off: 'back' }); B.as(WOOD);
    B.bx(-0.6, 0.6, y1, y1 + 0.05, 0, 0.1, w, { r: 0.012, under: true }); B.bx(-0.64, 0.64, y1 + 0.05, y1 + 0.085, 0, 0.13, w, { r: 0.012, under: true }); B.sawn([[-0.4, 0], [-0.3, 0.055], [-0.1, 0.06], [0, 0.13], [0.1, 0.06], [0.3, 0.055], [0.4, 0]].map(([x, y]) => [x, y + y1 + 0.085]), 0.02, 0.06, w, { side: dk }); M.push(0, y1 + 0.135, 0.06, Q).lathe([[0.035, 0], [0.03, 0.012], [0, 0.02]], 10, s.trim).pop();
    /* the foot the butts stand in */
    for (const k of [-1, 1]) { const m = k * 0.378; B.bx(m - 0.15, m + 0.15, y0 + 0.02, y0 + 0.075, 0.03, 0.15, w, { r: 0.012, under: true }); B.bx(m - 0.14, m + 0.14, 1.98, 2.02, 0.03, 0.09, w, { r: 0.008, under: true }); M.rod([m - 0.14, y0 + 0.05, 0.152], [m + 0.14, y0 + 0.05, 0.152], 0.006, s.trim, 4);
      for (let i = 0; i < 3; i++) { const x = m + (i - 1) * 0.095, b = s.butts[i]; B.as(CROSS).push(x, y0 + 0.075, 0.095); B.lathe([[0.02, 0, INK], [0.021, 0.012, INK], [0.02, 0.16, b], [0.0195, 0.17, CREAM], [0.019, 0.3, INK], [0.0185, 0.312, CREAM], [0.018, 0.4, b], [0.017, 0.42, CREAM], [0.009, 1.2, 0xe0b070], [0.0085, 1.225, 0xf8f4ec], [0.008, 1.24, 0x2f6fb8], [0, 1.243, 0x2f6fb8]], 7, b); B.pop(); B.as(PLAIN); for (const e of [-1, 1]) M.push(x + e * 0.02, 2.0, 0.095).bx(-0.006, 0.006, -0.014, 0.014, -0.02, 0.018, s.trim, { r: 0.003 }).pop(); B.as(WOOD); } }
    /* the slate */
    B.mould(0, 1.72, [[0.19, 0.42, 0.03], [0.19, 0.42, 0.075], [0.172, 0.402, 0.085], [0.15, 0.38, 0.06]], w); B.pic(-0.152, 0.152, 1.34, 2.1, 0.058, 'zslate'); B.bx(-0.17, 0.17, 1.265, 1.285, 0.03, 0.12, w, { r: 0.006, under: true }); B.as(PLAIN); for (const [x, col] of [[-0.08, 0xffffff], [0.0, 0xf08a8a]]) B.rod([x, 1.293, 0.09], [x + 0.05, 1.293, 0.095], 0.008, col, 5); B.bx(0.08, 0.135, 1.285, 1.315, 0.05, 0.1, 0x2f5fb8, { r: 0.008, top: 0x8ab8f0 });
    /* the triangle */
    { const A = [[-0.14, 1.03], [0.14, 1.03], [0, 1.25]]; A.forEach((a, i) => { const b = A[(i + 1) % 3]; B.beam([a[0], a[1], 0.07], [b[0], b[1], 0.07], 0.05, 0.022, 0xc88a48); }); M.push(0, 1.215, 0.04, Q).lathe([[0.01, 0], [0.01, 0.07], [0.018, 0.075], [0, 0.085]], 7, s.trim).pop(); }
    B.as(WOOD).bx(-0.19, 0.19, y0 + 0.0, y0 + 0.022, 0.03, 0.15, w, { r: 0.006, under: true }); M.rod([-0.19, y0 + 0.05, 0.148], [0.19, y0 + 0.05, 0.148], 0.005, s.trim, 4); B.as(PLAIN); [0xffd21f, 0x1f4aff, 0xe02a2a, 0x111114, 0x1f8a3a].forEach((col, i) => { B.ball(-0.15 + i * 0.075, y0 + 0.058, 0.09, 0.035, col, 9, 5); B.push(-0.15 + i * 0.075, y0 + 0.064, 0.122, Q - 0.25).disc(0, 0.002, 0, 0.013, 0xffffff, null, 7).pop(); });
    /* a brass picture lamp over the slate */
    M.tube([[0, 2.2, 0.05], [0, 2.26, 0.1], [0, 2.25, 0.18]], 0.009, s.trim, 5); M.push(0, 2.245, 0.18, 0, 0, Q).lathe([[0, -0.13], [0.024, -0.125], [0.03, 0], [0.024, 0.125], [0, 0.13]], 9, s.trim).pop(); G.push(0, 2.222, 0.186).bx(-0.11, 0.11, -0.008, 0, -0.012, 0.012, 0xfff0c0, { r: 0, under: true }).pop(); L.quad([-0.15, 1.34, 0.062], [0.15, 1.34, 0.062], [0.12, 2.1, 0.062], [-0.12, 2.1, 0.062], 0x2a1e0c); B.as(WOOD);
  },

  /* THE COAT STAND */
  coats(c) {
    const { B, M, s } = c, w = s.wood, P = s.metal ? M : B; inn(c, -0.12, 0, -0.08);
    P.as(s.metal || w === 0x222024 ? PLAIN : CROSS); P.lathe([[0.03, 0.2], [0.036, 0.24], [0.026, 0.3], [0.024, 0.9], [0.034, 0.93], [0.034, 0.97], [0.023, 1.0], [0.021, 1.62], [0.034, 1.66], [0.03, 1.72], [0.018, 1.76], [0.03, 1.8], [0.026, 1.84], [0, 1.86]], 10, w);
    for (let k = 0; k < 4; k++) { const a = k * Q + Q / 2, u = Math.cos(a), v = Math.sin(a); P.tube([[u * 0.03, 0.42, v * 0.03], [u * 0.07, 0.26, v * 0.07], [u * 0.17, 0.15, v * 0.17], [u * 0.28, 0.09, v * 0.28], [u * 0.33, 0.025, v * 0.33], [u * 0.36, 0.02, v * 0.36]], [0.014, 0.018, 0.018, 0.017, 0.016, 0.012], w, 5); } P.hoop(0, 0.155, 0, 0.165, 0.011, w, 15, 4);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.26, u = Math.cos(a), v = Math.sin(a), hi = k % 2 ? 0 : 0.03; P.tube([[u * 0.02, 1.6 + hi, v * 0.02], [u * 0.09, 1.57 + hi, v * 0.09], [u * 0.16, 1.62 + hi, v * 0.16], [u * 0.17, 1.71 + hi, v * 0.17], [u * 0.2, 1.76 + hi, v * 0.2]], 0.013, w, 4); P.ball(u * 0.2, 1.765 + hi, v * 0.2, 0.021, s.metal ? w : s.wood === 0x222024 ? BR : tone(w, 1.15), 5, 3); }
    /* a coat on a hook */
    const coat = (a, len, col, k) => { B.as(CLOTH).push(Math.cos(a) * 0.17, 1.6, Math.sin(a) * 0.17, 0, Q - a); const n = 14, D = tone(col, 0.7), R = [[0.02, 0.03, 0.02], [-0.035, 0.09, 0.05], [-0.085, 0.165, 0.068], [-0.22, 0.165, 0.078], [-0.42, 0.155, 0.08], [-0.62, 0.18, 0.09], [-len, 0.215, 0.105]], pt = ([y, rx, rz], i) => { const t = i / n * TAU, f = 1 + Math.cos(t * 5 + k) * 0.13 * Math.min(1, -y * 1.6 + 0.02); return [Math.cos(t) * rx * f, y, 0.045 + Math.sin(t) * rz * f]; };
      for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < n; i++) { const c1 = Math.cos((i + 0.5) / n * TAU * 5 + k) < -0.35 && j > 1 ? tone(col, 0.84) : col; B.quad(pt(R[j + 1], i + 1), pt(R[j + 1], i), pt(R[j], i), pt(R[j], i + 1), c1); } for (let i = 0; i < n; i++) B.tri(pt(R[6], i), pt(R[6], i + 1), [0, -len + 0.02, 0.045], D);
      for (const e of [-1, 1]) { B.tube([[e * 0.13, -0.1, 0.05], [e * 0.2, -0.2, 0.06], [e * 0.215, -0.4, 0.075], [e * 0.2, -0.58, 0.095]], [0.05, 0.052, 0.046, 0.044], col, 6); B.push(e * 0.2, -0.58, 0.095).lathe([[0.05, -0.012], [0.05, 0.03], [0.044, 0.034]], 6, D).pop(); }
      /* lapels, the opening, buttons, a pocket each side */
      const F = 0.128; B.quad([0.0, -0.33, F + 0.01], [0.012, -0.33, F + 0.012], [0.012, -len + 0.02, F + 0.044], [0, -len + 0.02, F + 0.044], D); for (const e of [-1, 1]) { const q = [[e * 0.012, -0.34, F + 0.014], [e * 0.1, -0.13, F - 0.004], [e * 0.062, -0.04, 0.1], [e * 0.028, -0.06, 0.105]]; B.quad(...(e > 0 ? q : q.reverse()), tone(col, 1.18)); const z = 0.142; B.push(e * 0.1, -0.52, z - 0.012, -0.05, e * 0.5).patch(-0.045, 0.045, -0.012, 0.012, 0, D).pop(); } for (const y of [0.4, 0.52, 0.64]) if (y < len - 0.04) B.push(-0.028, -y, F + 0.012 + y * 0.022, Q).lathe([[0.012, 0], [0.008, 0.006], [0, 0.006]], 6, CREAM).pop(); B.pop(); };
    coat(1.72, 0.92, s.coats[0], 0); coat(0.12, 0.74, s.coats[1], 1.6);
    /* on a wet night more of them hang here as the room fills */
    [[3.0, 0.8, 0x4a5a6e], [4.45, 0.7, 0x7a3a34], [5.4, 0.84, 0x5a5448]].forEach(([a, l, col], i) => moving(c, (m, t, I) => about(m, -0.12, 1.6, -0.08, 0, 0, 0, ...(I.wx && I.wx !== 'clear' && I.full > i * 0.22 + 0.05 ? [1, 1, 1] : [0, 0, 0])), () => coat(a, l, col, a)));
    /* the scarf */
    { const a = 0.92; B.as(PLAIN).push(Math.cos(a) * 0.17, 1.62, Math.sin(a) * 0.17, 0, Q - a + 0.4); for (const [x, l, z] of [[-0.045, 0.62, 0.02], [0.05, 0.46, 0.035]]) { B.push(x, 0, z).pic(-0.05, 0.05, -l, 0.02, 0.012, 'zplaid'); B.push(0, 0, 0, 0, Math.PI).pic(-0.05, 0.05, -l, 0.02, 0.0, 'zplaid').pop(); for (let i = 0; i < 6; i++) B.rod([-0.04 + i * 0.016, -l, 0.006], [-0.042 + i * 0.017, -l - 0.045, 0.006], 0.004, 0xf0d080, 3); B.pop(); } B.tube([[-0.05, 0.0, 0.026], [0, 0.03, 0.028], [0.05, 0.0, 0.04]], 0.026, 0xa82c2c, 6); B.pop(); }
    /* a felt hat on the top */
    B.as(CLOTH).push(0.01, 1.83, 0, 0.1, 0.4, -0.08); B.lathe([[0.02, 0], [0.17, -0.012], [0.185, 0.0], [0.17, 0.008], [0.102, 0.012], [0.1, 0.09], [0.075, 0.115], [0.03, 0.1], [0, 0.098]], 18, 0x4a3a30, { sz: 1.15 }); B.lathe([[0.1035, 0.012], [0.1035, 0.042]], 18, 0x1a1412, { sz: 1.15 }); B.pop(); { const a = 4.0; B.push(Math.cos(a) * 0.19, 1.73, Math.sin(a) * 0.19, 0.9, Q - a); B.lathe([[0.09, 0], [0.112, 0.02], [0.095, 0.05], [0, 0.06]], 12, 0x6a7078, { sz: 1.2 }); B.pop(); }
    out(c);
    /* the bin */
    inn(c, 0.36, 0, 0.3); { const P2 = B; P2.as(PLAIN); P2.lathe([[0.1, 0], [0.128, 0.012], [0.12, 0.03], [0.118, 0.36], [0.13, 0.375], [0.134, 0.39], [0.122, 0.392], [0.112, 0.37], [0.108, 0.05]], 15, s.bin); for (const y of [0.075, 0.32]) M.hoop(0, y, 0, 0.121, 0.007, s.bin === BR ? GD : BR, 15, 3); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; B.as(PLAIN).push(Math.cos(a) * 0.1195, 0.2, Math.sin(a) * 0.1195, 0, Q - a).push(0, 0, 0, 0, 0, Q / 2).patch(-0.022, 0.022, -0.022, 0.022, 0.002, tone(s.bin, 0.3)).pop().pop(); } }
    [[0.4, 0xb02a30, 0.02, 0.11], [2.5, 0x24406e, -0.1, 0.05], [4.5, 0xe0a83a, 0.1, 0.0]].forEach(([a, col, lean, up]) => { B.as(CLOTH).push(Math.cos(a) * 0.045, 0.04 + up, Math.sin(a) * 0.045, Math.sin(a) * 0.12, a, -0.1 + lean); for (let i = 0; i < 7; i++) { const t = i / 7 * TAU, e = t + 0.62, m = t + 0.4, V = (q, r, y) => [Math.cos(q) * r, y, Math.sin(q) * r]; B.quad(V(m, 0.044, 0.3), V(t, 0.026, 0.3), V(t, 0.006, 0.0), V(m, 0.01, 0.0), col); B.quad(V(e + 0.28, 0.026, 0.3), V(m, 0.044, 0.3), V(m, 0.01, 0), V(e + 0.28, 0.006, 0), tone(col, 0.72)); B.tri(V(t, 0.026, 0.3), V(m, 0.044, 0.3), [0, 0.54, 0], col); B.tri(V(m, 0.044, 0.3), V(e + 0.28, 0.026, 0.3), [0, 0.54, 0], tone(col, 0.72)); } B.as(CROSS).tube([[0, 0.5, 0], [0, 0.66, 0], [0.01, 0.71, 0], [0.045, 0.73, 0], [0.078, 0.705, 0], [0.08, 0.665, 0]], 0.012, 0x7a4526, 5); B.pop(); });
    out(c); B.as(WOOD);
  },

  /* THE BOOKSHELF */
  books(c) {
    const { B, M, s } = c, w = s.wood, dk = tone(w, 0.74), X = 0.54, z0 = -0.6, z1 = -0.22; B.as(CROSS);
    for (const k of [-1, 1]) { B.bx(k * X - 0.028, k * X + 0.028, 0.08, 1.86, z0, z1, w, { r: 0.01 }); B.rod([k * X, 0.14, z1 + 0.002], [k * X, 1.8, z1 + 0.002], 0.012, dk, 5); } B.as(CROSS).patch(-X, X, 0.08, 1.86, z0 + 0.02, s.back); B.as(WOOD).bx(-X - 0.05, X + 0.05, 0, 0.1, z0 - 0.01, z1 + 0.03, dk, { r: 0.016 }); B.bx(-X - 0.04, X + 0.04, 1.85, 1.89, z0, z1 + 0.025, dk, { r: 0.01, under: true }); B.bx(-X - 0.075, X + 0.075, 1.89, 1.935, z0 - 0.01, z1 + 0.055, w, { r: 0.014, under: true });
    B.sawn([[-0.45, 0], [-0.3, 0.02], [-0.16, 0.085], [0, 0.11], [0.16, 0.085], [0.3, 0.02], [0.45, 0]].map(([x, y]) => [x, y + 1.76]), z1 - 0.01, z1 + 0.012, w, { side: dk }); { const Y = [0.1, 0.45, 0.8, 1.14, 1.47]; for (const y of Y) { B.bx(-X, X, y - 0.028, y, z0 + 0.02, z1 - 0.006, w, { r: 0.006, under: true, top: tone(w, 1.12) }); } M.push(0, 1.815, z1 + 0.012, Q).lathe([[0.026, 0], [0.02, 0.01], [0, 0.014]], 9, BR).pop();
      const Z = z1 - 0.03, box = (n, x, y, wd, col, a = 0) => B.as(PLAIN).push(x, y, Z - 0.14, 0, a).bx(-wd / 2, wd / 2, 0, 0.076, -0.14, 0.14, col, { r: 0.004, tc: 0xffffff, t: { front: 'zbox_' + n } }).pop();
      /* the games, bottom and middle, the tallest pile a little crooked */
      box('BIG BOAT', -0.17, 0.1, 0.56, 0xc0432a); box('OWL HOUR', -0.16, 0.177, 0.54, 0x4a2f7a, 0.05); box('SOUP WAR', -0.18, 0.254, 0.5, 0xd8962a, -0.06); B.as(PLAIN).push(0.31, 0.1, Z - 0.05, -0.12).bx(-0.16, 0.16, 0, 0.24, -0.05, 0, 0x2f7a4a, { r: 0.004, tc: 0xffffff, t: { front: 'zlid' } }).pop();
      row(B, -0.5, 0.18, 0.45, Z, 0.27, s.spines, 1); B.as(PLAIN).push(0.24, 0.45, Z - 0.1, 0, 0, 0.24).bx(-0.02, 0.02, 0, 0.25, -0.1, 0.09, s.spines[1], { r: 0, t: { front: 'zspine' } }).pop(); for (let i = 0; i < 3; i++) B.push(0.4, 0.45 + i * 0.036, Z - 0.09, 0, i * 0.12 - 0.1).bx(-0.1, 0.1, 0, 0.034, -0.08, 0.08, s.spines[(i + 2) % 5], { r: 0.004 }).pop(); M.push(0.4, 0.558, Z - 0.09).lathe([[0.035, 0], [0.03, 0.012], [0.012, 0.02], [0.012, 0.05], [0.034, 0.07], [0.038, 0.11], [0.032, 0.11]], 9, BR).pop();
      box('TEN TOADS', 0.2, 0.8, 0.54, 0x2f7a4a); box('BIG BOAT', 0.18, 0.877, 0.5, 0xc0432a, 0.07); row(B, -0.5, -0.12, 0.8, Z, 0.27, s.spines, 7);
      /* dominoes in a run along the top of the pile, a hand of cards */
      for (let i = 0; i < 5; i++) B.as(PLAIN).push(0.02 + i * 0.05, 0.953, Z - 0.07, 0, 0, i > 2 ? -0.5 : 0).bx(-0.007, 0.007, 0, 0.055, -0.014, 0.014, 0xf8f2e4, { r: 0.002 }).pop();
      row(B, -0.5, 0.02, 1.14, Z, 0.26, s.spines, 4); /* the fern */ B.as(PLAIN).push(0.3, 1.14, Z - 0.08).lathe([[0.05, 0], [0.075, 0.08], [0.082, 0.1], [0.07, 0.095]], 10, 0xc06a3e).disc(0, 0.09, 0, 0.07, 0x2c1a10, null, 8); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + 0.2, l = 0.13 + (i % 3) * 0.03, u = Math.cos(a), v = Math.sin(a) * 0.8; B.leaf([0, 0.1, 0], [u * l, 0.13 + (i % 4) * 0.035, v * l], 0.028, i % 2 ? 0x4f9a48 : 0x3a7a3a, 0x24502a, 0.07); } B.pop();
      row(B, -0.12, 0.5, 1.47, Z, 0.25, s.spines, 9); B.as(PLAIN).push(-0.33, 1.47, Z - 0.06, -0.14).bx(-0.15, 0.15, 0, 0.09, -0.015, 0, 0x2a2020, { r: 0.004, tc: 0xffffff, t: { front: 'zplay' } }).pop(); }
    /* ONE LENT OUT */
    moving(c, (m, t, I) => { const g = I.game; if (!g) { m.makeScale(0, 0, 0); return false; } m.makeRotationY(0.35).setPosition(g[0], g[1], g[2]); return true; }, () => { B.as(PLAIN).bx(-0.15, 0.09, 0.002, 0.012, -0.1, 0.1, 0xf0dcb0, { r: 0, t: { top: 'zchess' } }).push(0.17, 0.002, 0.03, 0, 0.5).bx(-0.055, 0.055, 0, 0.03, -0.075, 0.075, 0x2f7a4a, { r: 0.003 }).pop(); for (const [x, z, q] of [[-0.1, -0.04, 0x6ac04a], [-0.02, 0.05, 0xe8b03a], [0.05, -0.02, 0xd8504a]]) B.push(x, 0.012, z).lathe([[0.016, 0], [0.013, 0.014], [0, 0.024]], 6, q).pop(); });
    /* on the top */
    M.push(0.24, 1.935, -0.4); M.lathe([[0.085, 0], [0.08, 0.014], [0.02, 0.026], [0.013, 0.06]], 12, BR); { const a = []; for (let i = 0; i <= 8; i++) { const t = -1.9 + i / 8 * 3.3; a.push([Math.cos(t) * 0.135, 0.19 + Math.sin(t) * 0.135, 0]); } M.tube(a, 0.008, BR, 4); } M.pop(); B.as(PLAIN).push(0.24, 2.125, -0.4, 0, 0.6, 0.4); B.ball(0, 0, 0, 0.118, 0x3a7a9a, 14, 8); for (const [y, a, r] of [[0.3, 0.4, 0.05], [0.5, 1.2, 0.045], [-0.2, 1.0, 0.055], [0.1, 2.6, 0.05], [0.4, 3.6, 0.05], [-0.4, 3.0, 0.04], [0.0, 5.0, 0.055], [0.55, 5.6, 0.04], [-0.35, 5.4, 0.035]]) { const u = Math.cos(a) * Math.cos(y), v = Math.sin(a) * Math.cos(y); B.push(u * 0.115, Math.sin(y) * 0.115, v * 0.115, 0, Q - a).push(0, 0, 0, Q - y).disc(0, 0.004, 0, r, 0xc8a85a, null, 6, 0.8).pop().pop(); } B.pop();
    B.as(WOOD).push(-0.26, 1.935, -0.4, 0, 0.45, 0, 1.35); B.bx(-0.06, 0.06, 0, 0.02, -0.04, 0.04, dk, { r: 0.004 }); B.rod([0, 0.02, 0], [0, 0.06, 0], 0.006, INK, 4); B.push(0, 0.1, 0).sawn([[-0.13, 0.03], [-0.05, 0.045], [0.02, 0.055], [0.06, 0.085], [0.095, 0.08], [0.13, 0.062], [0.09, 0.05], [0.06, -0.01], [0, -0.04], [-0.06, -0.015]], -0.028, 0.028, 0xc0733a, { back: true, side: 0x8a4a24 }); B.sawn([[-0.07, 0.03], [0.02, 0.04], [0.035, 0.0], [-0.01, -0.015]], 0.028, 0.036, 0x2f6f78); B.pop(); B.ball(0.083, 0.165, 0.028, 0.006, INK, 4, 2); B.pop();
  },

  /* THE PUB DOG, curled in a wicker bed on a plaid */
  dog(c) {
    const { B, M, s } = c, k = s.size, co = s.coat, pa = s.pale; B.as(PLAIN);
    /* the bed */
    band(B, 0.4, 0, 0.46, 0.15, 20, 'zweave', 11, 0xc89858, 0.84); band(B, 0.44, 0.15, 0.4, 0.05, 20, 'zweave', 11, 0x8a6236, 0.84); B.hoop(0, 0.155, 0, 0.452, 0.024, 0xa87840, 22, 5, 0.84); B.hoop(0, 0.012, 0, 0.405, 0.016, 0x8a5e30, 18, 3, 0.84);
    const cloth = [0xa83a34, 0x2f6f78, 0x3a6a44, 0xd8973a][s.bed]; B.as(CLOTH).push(0, 0, 0, 0, 0, 0, 1, 1, 0.84).lathe([[0.42, 0.07], [0.4, 0.115], [0.3, 0.135], [0.12, 0.12], [0, 0.115]], 16, cloth).pop(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; B.push(Math.cos(a) * 0.35, 0.128, Math.sin(a) * 0.295, 0, -a).lay(-0.05, 0.05, -0.012, 0.012, 0, tone(cloth, 1.5)).pop(); }
    B.as(CLOTH); inn(c, -0.03, 0.12, -0.02, 0, 0, 0, k);
    const egg = (x, y, z, r, sx, sy, sz, col, ry = 0, rz = 0, n = 9, m = 5) => B.push(x, y, z, 0, ry, rz, sx, sy, sz).ball(0, 0, 0, r, col, n, m).pop();
    /* the body */
    const breath = (t) => Math.sin(t * 1.9) * 0.5 + Math.sin(t * 1.9 * 2 - 0.6) * 0.12, up = (t, I) => { const u = (t + 3) % 13; const e = (v) => v * v * (3 - 2 * v), h = (u) => Math.max(0, Math.min(1, u < 0 ? 0 : u < 1.1 ? u / 1.1 : u < 4.4 ? 1 : 1 - (u - 4.4) / 1.4)); return e(Math.max(h(u), h((t - (I.greet == null ? -99 : I.greet)) * 1.6))); };   // now and then by itself, and at once for a regular or a scratch
    const O = (x, y, z) => [(-0.03) + x * k, 0.12 + y * k, -0.02 + z * k];
    moving(c, (m, t) => { const b = breath(t); about(m, ...O(-0.06, 0, -0.03), 0, 0, 0, 1 + b * 0.012, 1 + b * 0.04, 1 + b * 0.025); }, () => {
      egg(-0.07, 0.11, -0.05, 0.155, 1.5, 0.88, 1.02, s.saddle || co, 0.1, 0.03, 11, 7); egg(-0.225, 0.105, 0.02, 0.13, 1.05, 0.94, 1.05, co, 0.5); /* haunch */ egg(0.1, 0.105, -0.015, 0.125, 1.1, 0.95, 1, s.saddle ? co : co); egg(0.13, 0.08, 0.075, 0.09, 1, 0.9, 0.8, pa);
      if (s.fluff > 1) for (const [x, y, z, q] of [[0.1, 0.15, 0.04, 0.075], [0.03, 0.13, 0.085, 0.07], [-0.13, 0.06, 0.1, 0.075], [-0.27, 0.07, 0.06, 0.07]]) egg(x, y, z, q, 1.2, 0.9, 0.8, x < 0 ? tone(co, 1.1) : pa, 0.5, 0.2, 9, 5);
      if (s.fluff > 0) egg(0.155, 0.075, 0.055, 0.075, 0.9, 1.05, 0.9, pa, 0, 0, 9, 5);
    });
    /* legs */
    egg(-0.16, 0.05, 0.115, 0.055, 1.6, 0.75, 0.9, co, -0.2); egg(-0.06, 0.03, 0.15, 0.036, 1.5, 0.8, 1, pa, -0.1, 0, 9, 5);
    for (const [x0, z0, x1, z1] of [[0.17, 0.05, 0.3, 0.17], [0.11, 0.09, 0.2, 0.235]]) { B.tube([[x0, 0.055, z0], [(x0 + x1) / 2, 0.05, (z0 + z1) / 2], [x1, 0.052 , z1]], [0.05, 0.04, 0.034], s.blaze ? pa : co, 8); egg(x1 + 0.012, 0.05, z1 + 0.014, 0.042, 1.1, 0.8, 1.1, pa, -0.9, 0, 9, 5); for (const e of [-0.4, 0.4]) B.push(x1 + 0.012, 0.05, z1 + 0.014, 0, 0.75 + e).patch(-0.003, 0.003, -0.012, 0.016, 0.049, tone(co, 0.45)).pop(); }
    /* the tail */
    if (s.fluff) moving(c, (m, t, I) => { const q = up(t, I); about(m, ...O(-0.3, 0.07, 0.03), Math.sin(t * 11) * 0.13 * q, Math.sin(t * 11) * 0.16 * q, 0); }, () => { const f = s.fluff; B.tube([[-0.3, 0.09, 0.02], [-0.33, 0.07, 0.1], [-0.27, 0.05, 0.19], [-0.17, 0.045, 0.225], [-0.09, 0.05, 0.22]], [0.03, 0.036 * f, 0.042 * f, 0.036 * f, 0.004], co, 8); if (s.blaze || f > 1) egg(-0.115, 0.05, 0.222, 0.03 * f, 1.5, 0.8, 0.8, pa, 0.1, 0, 8, 5); }); else egg(-0.31, 0.12, 0.0, 0.03, 1, 1, 1, co, 0, 0, 7, 4);
    /* THE HEAD */
    const hx = 0.215, hy = 0.135, hz = 0.12, pose = (m, t, I) => { const q = up(t, I), look = Math.sin((t + 3) % 13 * 1.6) * 0.45 * q; about(m, ...O(0.12, 0.09, 0.04), -0.06 * q, look - 0.1 * q, 0.34 * q); m.elements[13] += (breath(t) * 0.004 + q * 0.07) * k; };
    moving(c, pose, () => {
      B.tube([[0.09, 0.11, 0.0], [0.15, 0.125, 0.06], [hx - 0.01, hy + 0.005, hz - 0.01]], [0.085, 0.08, 0.07], co, 9);
      B.push(0.13, 0.125, 0.045, 0.3, 0.8, 0).push(0, 0, 0, Q - 0.5).hoop(0, 0, 0, 0.084, 0.012, [0x2f5fb8, 0xc0302c, 0x2f7a4a, 0xc0302c][s.bed], 14, 5).pop().pop(); 
      inn(c, hx, hy, hz, 0, -0.62 + Q, 0); /* now the nose points out of the front */
      egg(0, 0.012, 0, 0.09, 1, 0.92, 1.02, co, 0, 0, 12, 7); egg(0, -0.018, 0.075, 0.056, 0.92, 0.78, 0.6 + s.nose * 6, s.blaze || s.beard || s.fluff > 1 ? pa : co, 0, 0, 10, 6); if (s.blaze) { egg(0, 0.045, 0.045, 0.05, 0.42, 1.0, 0.85, pa, 0, 0, 8, 5); } for (const e of [-1, 1]) egg(e * 0.045, -0.012, 0.045, 0.045, 0.9, 0.85, 0.9, s.blaze ? pa : co, 0, 0, 8, 5);
      const nz = 0.075 + 0.056 * (0.6 + s.nose * 6); B.as(PLAIN); egg(0, 0.0, nz - 0.004, 0.021, 1.15, 0.8, 0.8, 0x161214, 0, 0, 8, 5); M.push(0.004, 0.0125, nz + 0.004).ball(0, 0, 0, 0.0042, 0xffffff, 4, 2).pop(); B.push(0, -0.026, nz - 0.006).patch(-0.003, 0.003, -0.02, 0.01, 0, 0x2a1c1c).pop(); for (const e of [-1, 1]) B.tube([[0, -0.045, nz - 0.012], [e * 0.018, -0.052, nz - 0.026], [e * 0.036, -0.043, nz - 0.055]], 0.0036, 0x2a1c1c, 3); B.as(CLOTH);
      if (s.beard) for (let i = 0; i < 9; i++) { const e = (i - 4) / 4; B.push(e * 0.042, -0.036, nz - 0.03 - Math.abs(e) * 0.03, 0.4, e * 0.9, e * -0.4).push(0, 0, 0, Math.PI).lathe([[0.014, 0], [0.01, 0.03], [0, 0.055]], 5, i % 2 ? pa : tone(pa, 0.88)).pop().pop(); } if (s.beard) for (const e of [-1, 1]) for (let i = 0; i < 3; i++) B.push(e * (0.024 + i * 0.012), 0.062, 0.072, 0.9, e * 0.3 * i).lathe([[0.012, 0], [0, 0.045]], 4, pa).pop();
      for (const e of [-1, 1]) { const y0 = 0.05;
        if (s.ear === 'flop' || s.ear === 'long') { const l = s.ear === 'long' ? 1.35 : 1; B.push(e * 0.07, y0, -0.012, 0.1, 0, e * 0.34); egg(0, -0.052 * l, 0, 0.052, 0.36, 1.12 * l, 0.82, s.earC, 0, 0, 9, 6); B.pop(); }
        else if (s.ear === 'tip') { B.push(e * 0.055, y0 + 0.018, -0.012, -0.1, e * 0.3, -e * 0.28); B.quad([-0.03, 0, 0.012], [0.03, 0, 0.012], [0.017, 0.05, 0.02], [-0.017, 0.05, 0.02], s.earC); B.quad([0.03, 0, -0.012], [-0.03, 0, -0.012], [-0.017, 0.05, 0.0], [0.017, 0.05, 0.0], s.earC); for (const f of [-1, 1]) B.quad(...(f > 0 ? [[0.03, 0, 0.012], [0.03, 0, -0.012], [0.017, 0.05, 0], [0.017, 0.05, 0.02]] : [[-0.03, 0, -0.012], [-0.03, 0, 0.012], [-0.017, 0.05, 0.02], [-0.017, 0.05, 0]]), s.earC); B.tri([-0.018, 0.05, 0.02], [0.018, 0.05, 0.02], [0, 0.012, 0.055], tone(s.earC, 1.4)); B.tri([-0.018, 0.05, 0.0], [0, 0.014, 0.05], [0.018, 0.05, 0.0], s.earC); B.pop(); }
        else { B.push(e * 0.05, y0 + 0.01, -0.012, -0.12, e * 0.2, -e * 0.24); egg(0, 0.045, 0, 0.042, 0.72, 1.45, 0.3, s.earC, 0, 0, 10, 6); egg(0, 0.043, 0.009, 0.03, 0.66, 1.4, 0.24, 0xe0a8a0, 0, 0, 8, 5); B.pop(); }
        /* a brow, and the shut eye: a soft line */
        egg(e * 0.036, 0.05, 0.068, 0.013, 1.1, 0.7, 0.6, s.blaze && !s.saddle ? co : pa, 0, 0, 6, 3); } });
    /* the eyes open as the head comes up */
    const eyes = (open) => moving(c, (m, t, I) => { pose(m, t, I); const q = up(t, I), a = (t * 0.9) % 1 < 0.04 ? 0 : Math.max(0, Math.min(1, q * 2.4 - 0.5)), f = Math.max(0.001, open ? a : 1 - a), P = O(hx, hy, hz); m.multiply(ey.compose(ep.set(P[0], P[1], P[2]), eq, es.set(f, f, f)).multiply(pv.makeTranslation(-P[0], -P[1], -P[2]))); }, () => { B.as(PLAIN); for (const e of [-1, 1]) { const x = e * 0.036, y = 0.028, z = 0.083; if (open) { egg(x, y, z, 0.0145, 1, 1.05, 0.7, 0x1c1210, 0, 0, 8, 5); M.push(x + 0.004, y + 0.005, z + 0.0095).ball(0, 0, 0, 0.0044, 0xffffff, 4, 2).pop(); } else B.tube([[x - 0.014, y + 0.001, z + 0.004], [x, y - 0.006, z + 0.009], [x + 0.014, y + 0.001, z + 0.004]], 0.0044, s.lid || 0x1c1210, 4); } });
    eyes(false); eyes(true); out(c); out(c);
    /* the bowl */
    B.as(PLAIN); M.push(0.42, 0, 0.42).lathe([[0.1, 0], [0.088, 0.045], [0.08, 0.05], [0.07, 0.044], [0.062, 0.02]], 16, STEEL).pop(); B.disc(0.42, 0.036, 0.42, 0.068, 0x6aa8c8, null, 12); B.push(0.42, 0, 0.42).lathe([[0.0985, 0.012], [0.0925, 0.036]], 16, cloth).pop(); B.ball(-0.4, 0.042, 0.42, 0.042, 0xd8302a, 10, 6); B.push(-0.4, 0.042, 0.42, 0.4, 0, 0.5).lathe([[0.043, -0.007], [0.043, 0.007]], 10, 0xf8f0dc).pop(); B.as(WOOD);
  },

  /* THE PATIO SET */
  parasol(c) {
    const { B, M, G, L, s } = c, N = 8; inn(c, -0.52, 0, -0.02);
    B.as(STONE).lathe([[0.27, 0], [0.275, 0.05], [0.25, 0.08], [0.1, 0.1], [0.05, 0.12]], 18, 0x6a645e); M.lathe([[0.05, 0.1], [0.045, 0.3], [0.036, 0.31]], 10, 0x7c8286); nut(M, 0, 0.22, 0.046, 0.02, BR); B.as(CROSS).lathe([[0.028, 0.12], [0.028, 1.35]], 9, s.pole).lathe([[0.024, 1.35], [0.024, 2.46]], 9, tone(s.pole, 1.1)); M.lathe([[0.034, 1.32], [0.034, 1.4]], 10, BR);
    B.as(WOOD).lathe([[0.03, 0.93], [0.2, 0.94], [0.26, 0.955], [0.26, 0.975], [0.25, 0.985], [0, 0.985]], 18, s.pole); B.as(PLAIN).push(0.13, 0.985, 0.08).lathe([[0.028, 0], [0.034, 0.05], [0.028, 0.05], [0.024, 0.02]], 9, 0xe8dcc0).pop();
    /* the winder */ M.push(0.03, 1.2, 0, 0, 0, -Q).lathe([[0.024, 0], [0.024, 0.03], [0, 0.034]], 8, 0x7c8286).pop(); M.tube([[0.06, 1.2, 0], [0.075, 1.2, 0.03], [0.075, 1.14, 0.05], [0.12, 1.14, 0.05]], 0.007, 0x7c8286, 4);
    /* the canvas */
    const R = 0.98, yt = 2.42, ye = 2.06, seg = 3, at = (i, u, f) => { const a = (i + u) / N * TAU + 0.2, r = R * f * (1 - 0.045 * Math.sin(u * Math.PI)), y = yt - (yt - ye) * Math.pow(f, 1.25) - 0.035 * Math.sin(u * Math.PI) * f; return [Math.cos(a) * r, y, Math.sin(a) * r]; }; B.as(CLOTH);
    for (let i = 0; i < N; i++) { const col = s.cloth[i % s.cloth.length], un = tone(col, 0.55); for (let j = 0; j < seg; j++) for (let q = 0; q < 4; q++) { const f0 = j / seg, f1 = (j + 1) / seg, u0 = q / 4, u1 = (q + 1) / 4, a = at(i, u0, f0), b = at(i, u1, f0), d = at(i, u1, f1), e = at(i, u0, f1), dn = (p) => [p[0], p[1] - 0.008, p[2]]; if (j) B.quad(a, b, d, e, col); else B.tri(a, d, e, col); if (j) B.quad(dn(b), dn(a), dn(e), dn(d), un); else B.tri(dn(a), dn(e), dn(d), un); }
      /* the skirt, scalloped, bound in the other colour */ const o = s.cloth[(i + 1) % s.cloth.length]; for (let q = 0; q < 4; q++) { const a = at(i, q / 4, 1), b = at(i, (q + 1) / 4, 1), h = (e) => 0.1 + 0.045 * Math.abs(Math.sin(e * Math.PI / 2)), la = [a[0] * 1.01, a[1] - h(q), a[2] * 1.01], lb = [b[0] * 1.01, b[1] - h(q + 1), b[2] * 1.01]; B.quad(lb, la, a, b, col); B.quad(la, lb, b, a, un); B.quad([lb[0] * 1.003, lb[1] - 0.004, lb[2] * 1.003], [la[0] * 1.003, la[1] - 0.004, la[2] * 1.003], [la[0] * 1.003, la[1] + 0.018, la[2] * 1.003], [lb[0] * 1.003, lb[1] + 0.018, lb[2] * 1.003], o); }
      { const a = at(i, 0, 1), m = at(i, 0, 0.55); B.as(CROSS).rod([0, yt - 0.03, 0], [a[0] * 0.98, a[1] - 0.012, a[2] * 0.98], 0.009, s.pole, 4).rod([0, 1.96, 0], [m[0], m[1] - 0.02, m[2]], 0.008, s.pole, 4).as(CLOTH); shining(c, (t, h) => 0.35 + 0.75 * (h ? 1 - h.golden * 0.6 : 1) + Math.sin(t * 2 + i * 1.7) * 0.04, () => G.push(a[0] * 0.985, a[1] - 0.05, a[2] * 0.985).ball(0, 0, 0, 0.024, 0xffd890, 6, 4).pop()); } }
    B.as(CROSS).push(0, 1.95, 0).lathe([[0.025, 0], [0.045, 0.01], [0.045, 0.04], [0.025, 0.05]], 9, s.pole).pop(); M.push(0, yt - 0.01, 0).lathe([[0.05, 0], [0.03, 0.02], [0.018, 0.04], [0.03, 0.07], [0.022, 0.1], [0, 0.115]], 9, BR).pop(); out(c);
    candle(c, -0.39, 0.99, 0.06, 0.03);   // in the glass on the shelf
    /* the heater */
    inn(c, 0.82, 0, 0.05); { const P = B, h = s.heat, tr = h === 0x4a4a50 ? 0x9aa0a6 : h; M.hoop(0, 2.0, 0, 0.438, 0.011, tr, 22, 4); M.hoop(0, 0.57, 0, 0.17, 0.01, tr, 16, 3); M.hoop(0, 0.075, 0, 0.176, 0.01, tr, 16, 3); M.lathe([[0.036, 0.9], [0.036, 0.94]], 10, tr); P.as(PLAIN); P.lathe([[0.22, 0.02], [0.225, 0.04], [0.21, 0.06], [0.17, 0.08], [0.17, 0.56], [0.155, 0.6], [0.06, 0.64], [0.032, 0.68], [0.03, 1.62], [0.05, 1.64], [0.075, 1.68]], 14, h); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.4; B.as(PLAIN).push(Math.cos(a) * 0.19, 0.02, Math.sin(a) * 0.19, 0, -a).lathe([[0.02, -0.02], [0.024, 0], [0.02, 0.02]], 7, INK).pop(); }
      B.push(0, 0, 0.1).pic(-0.05, 0.05, 0.2, 0.44, 0.0705, 'zspine', 0x8a9298).pop(); for (let i = 0; i < 4; i++) B.push(0, 0.5 - i * 0.022, 0.1705).patch(-0.045, 0.045, 0, 0.008, 0, 0x1a1a1c).pop(); nut(M, 0.1, 0.52, 0.138, 0.016, 0xd8302a);
      shining(c, (t) => 1 + Math.sin(t * 7) * 0.05 + Math.sin(t * 11.3) * 0.05, () => { band(G, 0.075, 1.69, 0.1, 1.94, 14, 'zmesh', 4); G.disc(0, 1.94, 0, 0.1, 0xffc860, null, 12); }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; P.rod([Math.cos(a) * 0.085, 1.67, Math.sin(a) * 0.085], [Math.cos(a) * 0.112, 1.96, Math.sin(a) * 0.112], 0.005, h, 3); }
      P.lathe([[0.112, 1.955], [0.118, 1.975], [0.06, 1.98]], 14, h); P.lathe([[0.43, 1.985], [0.44, 2.0], [0.4, 2.025], [0.24, 2.075], [0.08, 2.1], [0.05, 2.12], [0, 2.13]], 20, h); G.push(0, 1.984, 0, Math.PI).disc(0, 0, 0, 0.4, 0xc85a20, null, 18).pop(); }
    shining(c, (t, h) => (h ? 1 - h.golden * 0.45 : 1) * (0.9 + Math.sin(t * 7) * 0.06), () => pool(L, 0, 0.016, 0, 1.5, 1.5, 0xff8a3a, 0.42)); out(c); B.as(WOOD);
  },

  /* STAINED GLASS */
  stained(c) {
    const { B, M, G, L, s } = c, cy = 1.72, X = 0.42, Y = 0.58, D = GLASS[s.art](X, Y), z = 0.05;
    B.as(WOOD).mould(0, cy, [[X + 0.085, Y + 0.085, 0], [X + 0.085, Y + 0.085, 0.055], [X + 0.06, Y + 0.06, 0.075], [X + 0.018, Y + 0.018, 0.07], [X, Y, 0.045]], s.frame); for (const k of [-1, 1]) for (const e of [-1, 1]) { M.push(k * (X + 0.045), cy + e * (Y + 0.045), 0.07).bx(-0.032, 0.032, -0.032, 0.032, 0, 0.01, BR, { r: 0.004 }).pop(); nut(M, k * (X + 0.045), cy + e * (Y + 0.045), 0.08, 0.011, GD); }
    for (const k of [-1, 1]) { for (let i = 0; i < 5; i++) M.push(k * 0.3, cy + Y + 0.1 + i * 0.036, 0.03, Q, 0, i % 2 ? Q : 0).hoop(0, 0, 0, 0.014, 0.0045, BR, 7, 3, 1.7).pop(); M.push(k * 0.3, cy + Y + 0.285, 0, Q).lathe([[0.02, 0], [0.012, 0.01], [0.01, 0.045], [0.018, 0.05], [0, 0.056]], 7, BR).pop(); }
    B.as(PLAIN).patch(-X, X, cy - Y, cy + Y, 0.02, 0x0c0a0c);
    const glow = (t, h) => 0.5 + (h ? h.golden * 0.95 + h.blue * 0.18 : 0.42) + Math.sin(t * 0.7) * 0.02, R = ART.zpane;
    /* a pane is its colour */
    shining(c, glow, () => D.forEach(([col, pts], i) => { const zz = z + (pts.up || 0) * 0.008, F = THREE.ShapeUtils.triangulateShape(pts.map(q => new THREE.Vector2(q[0], q[1])), []), c1 = tone(col, 0.94 + (i * 7 % 5) * 0.04), u = (q) => [R[0] + ((q[0] + X) * 0.9 + (i * 0.13) % 0.2) / (X * 2) * (R[2] - R[0]) * 0.8, R[1] + (q[1] + Y) / (Y * 2) * (R[3] - R[1])]; for (const f of F) { const [a, b, d] = f.map(k => pts[k]), o = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) > 0 ? f : [f[0], f[2], f[1]]; G.tri(...o.map(k => [pts[k][0], cy + pts[k][1], zz]), c1, o.flatMap(k => u(pts[k]))); } }));
    const seen = new Set(); D.forEach(([, pts]) => pts.forEach((a, k) => { const b = pts[(k + 1) % pts.length], key = [a, b].map(q => (q[0] * 500 | 0) + ',' + (q[1] * 500 | 0)).sort().join('|'); if (seen.has(key) || Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.012) return; seen.add(key); const zz = z + (pts.up || 0) * 0.008 + 0.001, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l * 0.0075, ny = dx / l * 0.0075, q = (p, e, h) => [p[0] + nx * e, cy + p[1] + ny * e, zz + h]; B.quad(q(a, 1, 0), q(a, 0, 0.007), q(b, 0, 0.007), q(b, 1, 0), 0x4a4a52); B.quad(q(a, 0, 0.007), q(a, -1, 0), q(b, -1, 0), q(b, 0, 0.007), 0x2a2a30); }));
    /* its colours on the floor */
    shining(c, (t, h) => h ? h.golden * 0.9 : 0, () => { for (let j = 0; j < 3; j++) for (const e of [-1, 1]) { const u = e * X * 0.45, v = Y * (0.55 - j * 0.55), near = D.filter(([, q]) => !(q.up > 1)).map(([col, q]) => [Math.hypot(q[0][0] + (q[2][0] - q[0][0]) / 2 - u, q[0][1] + (q[2][1] - q[0][1]) / 2 - v), col]).sort((p, q) => p[0] - q[0])[0][1]; pool(L, u * 1.4 + (j - 1) * 0.12, 0.017, 0.95 + j * 0.42, 0.42, 0.42, near, 0.5); } });
    B.as(WOOD);
  },
};
/* the pinball's field is drawn on a slope: its flippers turn about the slope's own upright */
const tiltM = new THREE.Matrix4().makeRotationX(Math.atan2(0.17, 0.86)).setPosition(0, 0.868, 0), tiltI = tiltM.clone().invert();
const ey = new THREE.Matrix4(), ep = new THREE.Vector3(), eq = new THREE.Quaternion(), es = new THREE.Vector3();

/* THE GLASS DRAWINGS: [colour, corners], x to X and y to Y either side of the middle. `up` lays a pane over the ones before it */
const pane = (col, pts, up = 0) => { pts.up = up; return [col, pts]; };
const oval = (x, y, rx, ry, n = 8, a0 = 0) => { const p = []; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU; p.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry]); } return p; };
/* a border of small panes all round, leaving `b` */
function border(o, X, Y, b, a, d) { const nx = 4, ny = 6; for (let i = 0; i < nx; i++) for (const e of [-1, 1]) { const u0 = -X + b + (X - b) * 2 * i / nx, u1 = u0 + (X - b) * 2 / nx, y0 = e > 0 ? Y - b : -Y; o.push(pane(i % 2 ? a : d, [[u0, y0], [u1, y0], [u1, y0 + b], [u0, y0 + b]])); } for (let i = 0; i < ny; i++) for (const e of [-1, 1]) { const v0 = -Y + b + (Y - b) * 2 * i / ny, v1 = v0 + (Y - b) * 2 / ny, x0 = e > 0 ? X - b : -X; o.push(pane(i % 2 ? d : a, [[x0, v0], [x0 + b, v0], [x0 + b, v1], [x0, v1]])); } for (const e of [-1, 1]) for (const f of [-1, 1]) { const x0 = e > 0 ? X - b : -X, y0 = f > 0 ? Y - b : -Y; o.push(pane(0xd8302a, [[x0, y0], [x0 + b, y0], [x0 + b, y0 + b], [x0, y0 + b]])); } }
/* rays from a point out to the edge of a box */
function rays(o, x0, x1, y0, y1, cx, cy, n, cols, r0) { const hit = (a) => { const c = Math.cos(a), s = Math.sin(a), t = Math.min(c > 1e-6 ? (x1 - cx) / c : c < -1e-6 ? (x0 - cx) / c : 9, s > 1e-6 ? (y1 - cy) / s : s < -1e-6 ? (y0 - cy) / s : 9); return [cx + c * t, cy + s * t]; }, K = [[x1, y1], [x0, y1], [x0, y0], [x1, y0]].map(q => [((Math.atan2(q[1] - cy, q[0] - cx) + TAU) % TAU), q]); for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.0001, b = (i + 1) / n * TAU + 0.0001, m = K.filter(([t]) => t > a + 0.001 && t < b - 0.001).sort((p, q) => p[0] - q[0]).map(q => q[1]); o.push(pane(cols[i % cols.length], [[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], hit(a), ...m, hit(b), [cx + Math.cos(b) * r0, cy + Math.sin(b) * r0]])); } }
const GLASS = {
  /* two hop cones hanging in a round window of leaves */
  hops(X, Y) { const o = [], b = 0.07; border(o, X, Y, b, 0x2a7a4a, 0xe8b03a); rays(o, -X + b, X - b, -Y + b, Y - b, 0, 0.02, 12, [0xf8dc8a, 0xf0c45a], 0.12); o.push(pane(0xfff0b8, oval(0, 0.02, 0.12, 0.12, 12, 0.0001)));
    const leaf = (x, y, a, l, col) => { const P = [[0, 0], [0.35, 0.3], [0.62, 0.26], [1, 0], [0.62, -0.26], [0.35, -0.3]], c = Math.cos(a), s = Math.sin(a), T = ([u, v]) => [x + (u * c - v * s) * l, y + (u * s + v * c) * l]; o.push(pane(col, [P[0], P[1], P[2], P[3]].map(T), 1)); o.push(pane(tone(col, 0.78), [P[0], P[3], P[4], P[5]].map(T), 1)); };
    for (const [x, y, a, l, col] of [[0, 0.3, 0.35, 0.3, 0x3fa050], [0, 0.3, 2.79, 0.3, 0x3fa050], [0, 0.34, 1.05, 0.18, 0x6ac04a], [0, 0.34, 2.09, 0.18, 0x6ac04a], [0.02, 0.27, -0.45, 0.3, 0x2f8a48], [-0.02, 0.27, 3.59, 0.3, 0x2f8a48]]) leaf(x, y, a, l, col);
    for (const [cx, cy, k] of [[-0.12, -0.06, 1], [0.13, -0.17, 0.92]]) { const rows = [[0.035, 0.2], [0.08, 0.13], [0.1, 0.045], [0.085, -0.05], [0.055, -0.135]]; rows.forEach(([w, y], r) => { const n = r === 0 || r === 4 ? 1 : 2; for (let i = 0; i < n; i++) { const x0 = cx + (n > 1 ? (i ? 0 : -w) : -w) * k, x1 = cx + (n > 1 ? (i ? w : 0) : w) * k, m = (x0 + x1) / 2, yy = cy + y * k, h = 0.095 * k; o.push(pane([0xa8dc4a, 0x7ec23e, 0xc4e86a][(r + i) % 3], [[x0, yy], [x1, yy], [x1 * 0.8 + m * 0.2, yy - h * 0.6], [m, yy - h], [x0 * 0.8 + m * 0.2, yy - h * 0.6]], 2)); } }); }
    return o; },
  /* a boat coming in under a low sun */
  harbor(X, Y) { const o = [], b = 0.06, x0 = -X + b, x1 = X - b; border(o, X, Y, b, 0x24608a, 0x8ad0d8); const h = -0.14, sx = 0.12; { const n = 9, C = [0xf8a03a, 0xffc85a, 0xf07a3a]; const hit = (a) => { const c = Math.cos(a), s = Math.sin(a), t = Math.min(c > 1e-6 ? (x1 - sx) / c : c < -1e-6 ? (x0 - sx) / c : 9, s > 1e-6 ? (Y - b - h) / s : 9); return [sx + c * t, h + s * t]; }; for (let i = 0; i < n; i++) { const a = i / n * Math.PI, e = (i + 1) / n * Math.PI, m = [[x1, Y - b], [x0, Y - b]].filter(q => { const t = Math.atan2(q[1] - h, q[0] - sx); return t > a + 0.001 && t < e - 0.001; }); o.push(pane(i === 0 || i === n - 1 ? 0xc84a5a : C[i % 3], [[sx + Math.cos(a) * 0.13, h + Math.sin(a) * 0.13], hit(a), ...m, hit(e), [sx + Math.cos(e) * 0.13, h + Math.sin(e) * 0.13]])); } o.push(pane(0xfff0a0, Array.from({ length: 9 }, (_, i) => [sx + Math.cos(i / 8 * Math.PI) * 0.13, h + Math.sin(i / 8 * Math.PI) * 0.13]))); }
    const S = [0x2f7aa8, 0x1f5a8a, 0x3a9ab0, 0x24487a], ys = [h, -0.23, -0.33, -0.43, -Y + b]; for (let r = 0; r < 4; r++) { const m = [-0.1, 0.16, -0.16, 0.05][r]; o.push(pane(S[r], [[x0, ys[r]], [m, ys[r]], [m + 0.05, ys[r + 1]], [x0, ys[r + 1]]])); o.push(pane(S[(r + 2) % 4], [[m, ys[r]], [x1, ys[r]], [x1, ys[r + 1]], [m + 0.05, ys[r + 1]]])); }
    for (const [u, v, w] of [[0.06, -0.19, 0.12], [0.1, -0.28, 0.09], [0.12, -0.38, 0.06]]) o.push(pane(0xffc85a, [[sx - w, v], [sx, v + 0.022], [sx + w, v], [sx, v - 0.022]], 1));
    o.push(pane(0x8a3a24, [[-0.27, -0.12], [0.1, -0.12], [0.04, -0.22], [-0.21, -0.22]], 2)); o.push(pane(0xf8f0dc, [[-0.075, -0.09], [-0.075, 0.33], [-0.27, -0.09]], 2)); o.push(pane(0xe0483a, [[-0.055, -0.09], [0.11, -0.09], [-0.055, 0.25]], 2)); o.push(pane(0xffd24a, [[-0.075, 0.33], [0.02, 0.37], [-0.075, 0.41]], 2)); for (const [x, y] of [[0.22, 0.26], [0.28, 0.33]]) o.push(pane(0xffffff, [[x - 0.06, y + 0.03], [x, y], [x + 0.06, y + 0.03], [x, y + 0.018]], 2)); return o; },
  /* the fox: all flat planes, looking straight at you */
  fox(X, Y) { const o = [], b = 0.06; border(o, X, Y, b, 0x24508f, 0x3a9a8a); rays(o, -X + b, X - b, -Y + b, Y - b, 0, -0.02, 16, [0x1f5a5a, 0x2f7a6a, 0x24686a], 0.06); const m = (col, p, up = 1) => { o.push(pane(col, p, up)); o.push(pane(col === 0xf4ead8 ? 0xe6dac4 : tone(col, 0.86), p.map(([x, y]) => [-x, y]), up)); };
    m(0xe8702a, [[0, 0.14], [0.13, 0.17], [0.25, 0.0], [0.1, -0.02], [0, -0.06]]); m(0xd8581e, [[0.13, 0.17], [0.24, 0.39], [0.29, 0.13], [0.25, 0.0]]); m(0x3a2420, [[0.18, 0.18], [0.235, 0.32], [0.255, 0.13], [0.225, 0.08]], 2); m(0xf09a3a, [[0, 0.14], [0.13, 0.17], [0.05, 0.27], [0, 0.22]]); m(0xf4ead8, [[0.1, -0.02], [0.25, 0.0], [0.2, -0.15], [0.055, -0.27]]); m(0xe8702a, [[0, -0.06], [0.1, -0.02], [0.055, -0.27], [0, -0.3]]); m(0xffe45a, [[0.05, 0.045], [0.1, 0.075], [0.15, 0.05], [0.1, 0.025]], 2); m(0x1a1210, [[0.088, 0.066], [0.112, 0.066], [0.112, 0.034], [0.088, 0.034]], 3); o.push(pane(0x1a1210, [[-0.05, -0.255], [0.05, -0.255], [0.025, -0.32], [-0.025, -0.32]], 3)); for (const [x, y] of [[0.24, -0.33], [-0.24, -0.33], [0.24, 0.45], [-0.24, 0.45]]) o.push(pane(0xe04a5a, oval(x, y, 0.045, 0.045, 6), 1)), o.push(pane(0xffd24a, oval(x, y, 0.017, 0.017, 6), 2)); return o; },
  /* sunrise behind a pint */
  sunrise(X, Y) { const o = [], b = 0.06; border(o, X, Y, b, 0xb0302c, 0xf0b03a); rays(o, -X + b, X - b, -Y + b, Y - b, 0, -0.08, 18, [0xf8b03a, 0xf4dc9a, 0xe8622e], 0.2); o.push(pane(0xffe070, oval(0, -0.08, 0.2, 0.2, 18, 0.0001))); const g = (y) => 0.085 + (y + 0.3) * 0.09;
    const lv = [-0.3, -0.17, -0.03, 0.1]; for (let i = 0; i < 3; i++) for (const e of [-1, 1]) o.push(pane([0xc86a1a, 0xe08a1e, 0xf0a42a][i], [[0, lv[i]], [e * g(lv[i]), lv[i]], [e * g(lv[i + 1]), lv[i + 1]], [0, lv[i + 1]]], 1)); for (const [x, y, r] of [[-0.08, 0.15, 0.062], [0.0, 0.18, 0.075], [0.085, 0.15, 0.06]]) o.push(pane(0xfffaf0, oval(x, y, r, r * 0.86, 9), 2)); o.push(pane(0xf4ead8, [[-g(0.1) - 0.012, 0.09], [g(0.1) + 0.012, 0.09], [g(0.1) + 0.012, 0.13], [-g(0.1) - 0.012, 0.13]], 3)); { const a = [], r = []; for (let i = 0; i <= 6; i++) { const t = -1.25 + i / 6 * 2.5; a.push([0.115 + Math.cos(t) * 0.115, -0.09 + Math.sin(t) * 0.115]); r.unshift([0.105 + Math.cos(t) * 0.065, -0.09 + Math.sin(t) * 0.075]); } o.push(pane(0xa8dcd8, a.concat(r), 1)); } o.push(pane(0x7a3a1a, [[-0.12, -0.3], [0.12, -0.3], [0.14, -0.35], [-0.14, -0.35]], 1)); return o; },
};

/* ---------------------------------------------------------------- one piece, then a room of them */
const kept = new Map();
/* a piece in a finish, worked out once: its four batches at the middle of the floor, and what moves in it. On the east wall, which is
   cut away in play, it keeps the faces that look into the room (`facing`) */
export function piece(id, style, east) {
  const def = NEW_PIECES[id], st = def.styles[style] ? style : Object.keys(def.styles)[0], key = id + ':' + st + (east ? ':e' : ''); let k = kept.get(key);
  if (!k) { k = { B: new Prop(1500), M: new Prop(800), G: new Prop(300), L: new Prop(100), s: def.styles[st], moves: [], glows: [] }; for (const n of 'BMGL') { k[n].key = n; k[n].go(4, 7); k[n].as(n === 'B' ? WOOD : PLAIN); } k.B.foot = !!def.h; MAKE[id](k); if (east) { k.B = facing(k.B); k.M = facing(k.M); } kept.set(key, k); }
  return k;
}
/* The pieces here that stand in the pub, set down in the room's own batches (`all`: B, M, G). Gives back what is left to do once
   those are meshes: `floor`, a mesh of the light they lay on it, `bind` to say which meshes they went in, and `tick(time, hour, I)`,
   which moves what moves. `hour` is the light's own numbers (dusk.js). `map` null is a picture in the shop: the piece alone. */
export function addNew(all, map, items, cfg) {
  const L = new Prop(400), P = { ...all, L }, moves = [], glows = [], shades = [], at = new Map(), nothing = {};
  for (const it of items) {
    const def = cfg.items[it.id], c = map && !it.wall ? placeOf(map, def, it) : null; if (map && !it.wall && !c) continue;
    const k = piece(it.id, it.fin, map && it.wall === 'e'), [x, y, turn] = !map ? [4, 7, 0] : it.wall ? wallSpot(map, it) : [c.cx, c.cy, c.cw >= c.cd ? 0 : Q], off = {}, mat = new THREE.Matrix4().makeRotationY(turn).setPosition(W(x), 0, Zof(y));
    for (const n of 'BMGL') { off[n] = P[n].n; P[n].go(x, y, turn).put(k[n]).go(); }
    for (const m of k.moves) moves.push({ src: k, runs: m.runs, off, mat, pose: m.pose }); for (const g of k.glows) glows.push({ src: k, runs: g.runs, off, gain: g.gain });
    if (c) { at.set(it.id, [x, y]); shades.push([x, y, Math.max(0.34, Math.min(c.cw, c.cd) * 0.36), NEW_PIECES[it.id].h, 1]); }
  }
  let mesh = {}; const M4 = new THREE.Matrix4(), touch = (a, from, n) => { a.addUpdateRange(from * 3, n * 3); a.needsUpdate = true; };
  let floor = null; if (L.n && map) { floor = L.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); floor.renderOrder = 2; }
  function tick(time, hour, I = nothing) {
    for (const v of moves) { const free = v.pose(M4, time, I) === true, e = (free ? M4 : M4.premultiply(v.mat)).elements; for (const [n, from, , to, spans] of v.runs) { if (!mesh[n]) continue; const S = v.src[n], P = mesh[n].geometry.attributes.position, N = mesh[n].geometry.attributes.normal; for (let i = 0; i < to.length; i++) { const a = (from + i) * 3, b = to[i] * 3, x = S.P[a], y = S.P[a + 1], z = S.P[a + 2], p = S.N[a], q = S.N[a + 1], r = S.N[a + 2]; P.array[b] = e[0] * x + e[4] * y + e[8] * z + e[12]; P.array[b + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P.array[b + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; N.array[b] = e[0] * p + e[4] * q + e[8] * r; N.array[b + 1] = e[1] * p + e[5] * q + e[9] * r; N.array[b + 2] = e[2] * p + e[6] * q + e[10] * r; } for (const q of spans) { touch(P, ...q); touch(N, ...q); } } }
    for (const v of glows) { const k = v.gain(time, hour, I); for (const [n, from, , to, spans] of v.runs) { if (!mesh[n]) continue; const A = mesh[n].geometry.attributes.color, S = v.src[n].C; for (let i = 0; i < to.length; i++) for (let j = 0; j < 3; j++) A.array[to[i] * 3 + j] = S[(from + i) * 3 + j] * k; for (const q of spans) touch(A, ...q); } }
  }
  return { floor, shades, at, bind: (B, M, G) => {
    mesh = { B, M, G, L: floor }; const went = {};
    /* a mesh that casts a thin shadow has its triangles in another order (`thinShadow`): find where each moving corner went, and the
       few stretches of the mesh they lie in */
    for (const n of 'BMG') { const q = mesh[n] && mesh[n].userData.order; if (q) { went[n] = new Uint32Array(q.length); q.forEach((old, i) => { went[n][old] = i; }); } }
    for (const v of moves.concat(glows)) v.runs = v.runs.map(([n, from, len]) => { const to = new Uint32Array(len), w = went[n], o = v.off[n] + from, spans = []; for (let i = 0; i < len; i++) to[i] = w ? w[(o + i) / 3 | 0] * 3 + (o + i) % 3 : o + i; for (const i of to.slice().sort()) { const q = spans[spans.length - 1]; if (q && i - q[0] - q[1] < 60) q[1] = i - q[0] + 1; else spans.push([i, 1]); } return [n, from, len, to, spans]; });
  }, tick: (t, h, I) => { for (const n of 'BMGL') if (mesh[n]) for (const a of ['position', 'normal', 'color']) mesh[n].geometry.attributes[a].clearUpdateRanges(); tick(t, h, I); } };
}
