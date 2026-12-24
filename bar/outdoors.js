/* Run The Pub: what stands on the street and at the pub's front, made on the same bench as the furniture (`props.js`).
 *
 * The owner, 2026-12-22: "We need alot more detail and refined furniture and decorations", and of the street before it:
 * "the scenery needs to have the exact same design treatment as the bar". `street.js` puts these in its own unlit
 * batches and `front.js` in its lit ones, so nothing here has a material. Each is built facing the road, around where
 * `p` stands. `w` is the batch for wood, `s` the one for iron and stone: out on the street they are the same. The side
 * that faces away from the road is left off: no camera is ever behind it. */
import { WOOD, PLAIN, CROSS, STONE } from './props.js?v=31';

const Q = Math.PI / 2, IRON = 0x1c1d21, STEEL = 0xaab0b8;

/* a park bench: scrolled iron ends, slats with gaps, a back that leans */
export function bench(w, s, L = 1.5) {
  const wood = 0x8a5a32;
  w.as(WOOD);
  for (const z of [-0.12, 0.0, 0.12]) w.bx(-L / 2, L / 2, 0.41, 0.445, z - 0.05, z + 0.05, wood, { r: 0, off: 'back' });
  w.push(0, 0.44, -0.19, -0.2); for (const y of [0.1, 0.23, 0.36]) w.bx(-L / 2, L / 2, y - 0.045, y + 0.045, -0.015, 0.015, y > 0.3 ? 0x9a683c : wood, { r: 0, off: 'back' }); w.pop();
  s.as(PLAIN);
  for (const x of [-L / 2 + 0.12, L / 2 - 0.12]) { s.push(x, 0, 0, 0, -Q).sawn([[-0.2, 0], [-0.13, 0.36], [0.1, 0.36], [0.17, 0], [0.16, 0.4], [0.13, 0.61], [0.2, 0.655], [-0.1, 0.655], [-0.16, 0.5], [-0.26, 0.86], [-0.2, 0.4]], -0.022, 0.022, IRON, { back: true }).pop(); }
}
/* an oak barrel with a belly, hoops, staves drawn on, and a head you can stand a pint on */
export function barrel(w, s, h = 0.92, r = 0.3) {
  w.as(CROSS).lathe([[r * 0.84, 0], [r * 0.97, h * 0.24], [r, h * 0.5], [r * 0.97, h * 0.76], [r * 0.85, h * 0.985], [r * 0.85, h], [r * 0.79, h], [r * 0.79, h - 0.025]], 12, 0x7a4e2a);
  w.as(WOOD).disc(0, h - 0.024, 0, r * 0.79, 0x9a6a3e, 'roundclean', 12);
  s.as(PLAIN); for (const [y, k] of [[0.05, 0.875], [0.26, 0.995], [0.68, 1.0], [0.89, 0.915]]) s.lathe([[r * k + 0.006, y * h], [r * (k + (y < 0.5 ? 0.02 : -0.02)) + 0.006, y * h + 0.045]], 12, 0x34343a);
}
/* a plastic crate with its hand holes and the necks of its empties */
export function crate(w, col, full) {
  w.as(PLAIN); const d = 0.72, dk = (c) => ((c >> 16 & 255) * d << 16) | ((c >> 8 & 255) * d << 8) | (c & 255) * d;
  w.bx(-0.33, 0.33, 0, 0.27, -0.24, 0.24, col, { r: 0, off: 'back', top: dk(col) }); w.bx(-0.345, 0.345, 0.225, 0.28, -0.255, 0.255, col, { r: 0, off: 'back top' });
  w.patch(-0.1, 0.1, 0.165, 0.205, 0.243, 0x121216); for (const x of [-0.22, 0, 0.22]) w.patch(x - 0.075, x + 0.075, 0.035, 0.13, 0.243, dk(col));
  w.push(0.333, 0, 0, 0, Q).patch(-0.08, 0.08, 0.165, 0.205, 0, 0x121216).pop();
  if (full) for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) w.push(-0.22 + i * 0.147, 0.24, -0.13 + k * 0.13).lathe([[0.03, 0], [0.012, 0.09], [0, 0.12]], 3, (i + k) % 3 ? 0x5a3318 : 0x2f5a34).pop();
}
/* a wheelie bin, its lid not quite shut on what is in it */
export function wheelie(s, col = 0x35553f) {
  s.as(PLAIN); const lo = 0.24, hi = 0.31;
  s.push(0, 0.08, 0).lathe([[lo * 1.414, 0], [hi * 1.414, 0.88], [hi * 1.414 + 0.035, 0.89], [hi * 1.414 + 0.035, 0.94]], 4, col, { ph: Q / 2, flat: true }).pop();
  s.lathe([[0.2, 0.98], [0.17, 1.08], [0, 1.12]], 6, 0x1c1c20); s.push(0, 1.02, -0.3, -0.24).bx(-0.35, 0.35, 0, 0.045, 0, 0.68, 0x2c4835, { r: 0.018 }).pop();
  for (const x of [-0.24, 0.24]) s.push(x, 0.1, -0.24, 0, 0, Q).lathe([[0.1, -0.03], [0.1, 0.03], [0, 0.034]], 7, 0x141416).pop();
  s.patch(-0.13, 0.13, 0.42, 0.62, 0.312, 0xd8d2c0); s.patch(-0.09, 0.09, 0.49, 0.52, 0.3135, 0x6a6458);
}
/* a steel keg: rolled rims, two ribs, a spear in the top */
export function keg(s) {
  s.as(PLAIN).lathe([[0.18, 0], [0.2, 0.17], [0.218, 0.19], [0.2, 0.21], [0.2, 0.36], [0.218, 0.38], [0.2, 0.4], [0.175, 0.57], [0.155, 0.53], [0, 0.53]], 9, STEEL);
  s.lathe([[0.04, 0.53], [0, 0.575]], 6, 0x6a7078); s.patch(-0.07, 0.07, 0.24, 0.33, 0.202, 0xb23a2e);
}
/* a hanging basket: a coir bowl on three chains, a mound of leaf, flowers and trailing ivy. `h` is the bracket's height */
export function basket(s, h, snow) {
  s.as(PLAIN); s.tube([[0, h - 0.2, -0.5], [0, h + 0.02, -0.46], [0, h + 0.04, -0.1], [0, h, 0], [0, h - 0.05, 0.02]], 0.012, IRON, 4); s.rod([0, h - 0.24, -0.46], [0, h + 0.02, -0.14], 0.009, IRON, 4);
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; s.rod([0, h - 0.05, 0], [Math.cos(a) * 0.17, h - 0.4, Math.sin(a) * 0.17], 0.005, IRON, 3); }
  s.push(0, h - 0.4, 0); s.as(STONE).lathe([[0, -0.17], [0.1, -0.15], [0.165, -0.07], [0.185, 0], [0.175, 0.02]], 10, 0x6a4a2c);
  if (snow) { s.lathe([[0.18, 0.01], [0.14, 0.08], [0, 0.11]], 9, 0xe6ecf3).pop(); return; }
  leaves(s, 0.2, 0.17, 14, 7); s.as(PLAIN); const F = [0xe8485a, 0xf4cf4c, 0xf09ac8, 0xc09ae8, 0xfff4e8];
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.07 + (i % 3) * 0.055; s.ball(Math.cos(a) * r, 0.17 - r * 0.45, Math.sin(a) * r, 0.036, F[i % 5], 4, 2); }
  for (const [a, n] of [[1.1, 4], [1.9, 5], [2.6, 3], [0.3, 4]]) for (let k = 0; k < n; k++) { const x = Math.cos(a) * 0.2, z = Math.sin(a) * 0.2, y = -k * 0.075; s.leaf([x, y, z], [x + (k % 2 ? 0.05 : -0.05), y - 0.08, z + 0.03], 0.03, k % 2 ? 0x4a9a50 : 0x3a8444); }
  s.pop();
}
/* a mound of leaves: a dark dome with leaves standing out of it */
export function leaves(p, r, h, n, seed = 1, col = [0x2f6f3a, 0x3f8a4a, 0x58a85c]) {
  p.as(STONE).lathe([[r, 0], [r * 0.85, h * 0.6], [0, h]], 5, col[0]); p.as(PLAIN);
  for (let i = 0; i < n; i++) { const a = i * 2.4 + seed, t = (i + 0.5) / n, q = r * Math.sqrt(1 - t * t * 0.9), y = h * t; p.leaf([Math.cos(a) * q * 0.85, y, Math.sin(a) * q * 0.85], [Math.cos(a) * (q + r * 0.22), y + h * 0.16, Math.sin(a) * (q + r * 0.22)], r * 0.16, col[1 + i % 2]); }
}
/* a flower box: a painted trough on two brackets, geraniums over the edge */
export function windowBox(w, s, L, k, snow) {
  w.as(WOOD).bx(-L / 2, L / 2, 0, 0.15, -0.02, 0.22, 0x4a2c1a, { r: 0.012, off: 'back' }); s.as(PLAIN);
  const n = Math.max(3, Math.round(L / 0.24)), F = [0xe8485a, 0xf4cf4c, 0xf09ac8, 0xfff4e8, 0xe87a3a];
  /* a row of clumps that spill over the front, not one hedge: snow lies on them in winter, flowers stand on them the rest of the year */
  for (let i = 0; i < n; i++) {
    const x = -L / 2 + (i + 0.5) * L / n, r = 0.12 + (i * 5 + k) % 3 * 0.016;
    if (snow) { s.push(x, 0.14, 0.1).lathe([[r * 1.15, -0.02], [r, r * 0.6], [0, r]], 6, 0xe6ecf3).pop(); continue; }
    s.push(x, 0.15, 0.12).lathe([[r * 0.95, -0.07], [r * 1.2, 0.03], [r * 0.8, r * 0.95], [0, r * 1.25]], 6, [0x4e9a4a, 0x3a8444, 0x62ac54][(i + k) % 3], { ph: i }).pop();
    for (const [a, b, c] of [[-0.05, 0.13, 0.07], [0.06, 0.09, 0.12], [0.01, 0.03, 0.15]]) s.ball(x + a, 0.15 + b, 0.12 + c, 0.036, F[(i + k + (a > 0 ? 1 : 0)) % 5], 4, 2);
  }
}
/* a swan neck lamp over a sign: a rose on the wall, a bent arm and an enamel shade. The bulb is the caller's */
export function swan(s, out = 0.5) { s.as(PLAIN).bx(-0.04, 0.04, 0.28, 0.38, 0, 0.02, IRON, { r: 0, off: 'back' }); s.tube([[0, 0.33, 0], [0, 0.36, out * 0.6], [0, 0.31, out * 0.96], [0, 0.17, out]], 0.018, IRON, 3); s.push(0, 0, out).lathe([[0.125, 0.03], [0.06, 0.12], [0.025, 0.17]], 8, IRON).pop(); }

/* ---------------------------------------------------------------- the street's own */
/* A STREET LAMP: a fluted foot, a post with a collar, a scrolled arm each side of a four sided lantern */
export function lampPost(s, H = 3.3) {
  s.as(PLAIN).lathe([[0.19, 0], [0.18, 0.09], [0.11, 0.14], [0.11, 0.5], [0.14, 0.54], [0.055, 0.64], [0.05, H - 0.32]], 5, 0x20262a);
  for (const k of [-1, 1]) s.tube([[0, H - 0.75, 0], [k * 0.24, H - 0.68, 0], [k * 0.14, H - 0.54, 0]], 0.014, 0x20262a, 3);
  s.push(0, H - 0.3, 0).lathe([[0.07, 0], [0.13, 0.03]], 4, 0x20262a, { ph: Q / 2, flat: true }).lathe([[0.24, 0.36], [0.24, 0.385], [0.1, 0.5], [0.03, 0.53], [0.03, 0.6], [0, 0.62]], 4, 0x20262a, { ph: Q / 2, flat: true });
  for (let i = 0; i < 4; i++) { const c = Math.cos(Q / 2 + i * Q), d = Math.sin(Q / 2 + i * Q); s.rod([c * 0.13, 0.02, d * 0.13], [c * 0.22, 0.37, d * 0.22], 0.012, 0x20262a, 3); } s.pop();
}
/* the lantern's glass: four faces for the lit batch, [corner, corner, corner, corner] each, from the lamp's own foot */
export const lanternPanes = (H = 3.3) => [0, 1, 2, 3].map(i => { const P = (r, y, k) => [Math.cos(Q / 2 + (i + k) * Q) * r, H - 0.3 + y, Math.sin(Q / 2 + (i + k) * Q) * r]; return [P(0.12, 0.03, 1), P(0.12, 0.03, 0), P(0.21, 0.36, 0), P(0.21, 0.36, 1)]; });
export function hydrant(s) { s.as(PLAIN).lathe([[0.13, 0], [0.13, 0.05], [0.085, 0.06], [0.085, 0.4], [0.118, 0.42], [0.115, 0.46], [0.07, 0.54], [0.03, 0.57], [0, 0.61]], 8, 0xc8372c); for (const [x, z, t] of [[0, 0.085, 0], [0.085, 0, Q], [-0.085, 0, -Q]]) s.push(x, 0.31, z, 0, t).push(0, 0, 0, Q).lathe([[0.045, 0], [0.045, 0.05], [0, 0.055]], 7, 0xe8c24a).pop().pop(); }
/* a blue letter box: a rounded hood, a pull down flap, legs */
export function letterBox(s) {
  const b = 0x2c5a9c; s.as(PLAIN); const o = [[-0.25, 0.16], [-0.25, 0.86]]; for (let i = 0; i <= 6; i++) { const a = Math.PI * (1 - i / 6); o.push([Math.cos(a) * 0.25, 0.86 + Math.sin(a) * 0.23]); } o.push([0.25, 0.16]);
  s.push(0, 0, 0, 0, Q).sawn(o, -0.25, 0.25, b, { back: true, side: 0x3868ac }).pop(); for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) s.bx(x - 0.025, x + 0.025, 0, 0.17, z - 0.025, z + 0.025, 0x22262c, { r: 0 });
  s.push(0, 0.86, 0.251); s.patch(-0.19, 0.19, -0.13, 0.0, 0.0, 0x1f4478); s.patch(-0.13, 0.13, -0.03, -0.012, 0.003, 0xd8dee4); s.patch(-0.12, 0.12, -0.42, -0.24, 0.001, 0xf0ece0); s.patch(-0.1, 0.1, -0.35, -0.31, 0.002, 0x2c5a9c); s.pop();
}
/* a litter bin: slats round a liner, a domed lid with a mouth */
export function litter(s, col = 0x2f5a44) { s.as(PLAIN).lathe([[0.2, 0], [0.215, 0.66], [0.24, 0.7], [0.17, 0.87], [0, 0.95]], 8, col); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; if (Math.sin(a) < -0.3) continue; s.push(Math.cos(a) * 0.212, 0.36, Math.sin(a) * 0.212, 0, Q - a).patch(-0.018, 0.018, -0.25, 0.25, 0.002, 0x47806a).pop(); } s.push(0, 0.8, 0.198, -0.42).patch(-0.09, 0.09, -0.035, 0.035, 0.004, 0x0e1412).pop(); }
/* a bicycle leaning on what is behind it: two wheels, the frame, a basket, a saddle */
export function bicycle(s, col = 0x2f8a86) {
  s.as(PLAIN).push(0, 0, 0, -0.14); for (const x of [-0.42, 0.42]) { s.push(x, 0.27, 0, Q).hoop(0, 0, 0, 0.26, 0.014, 0x17171a, 10, 3).pop(); for (const a of [0.3, 1.35, 2.4]) s.rod([x + Math.cos(a) * 0.25, 0.27 + Math.sin(a) * 0.25, 0], [x - Math.cos(a) * 0.25, 0.27 - Math.sin(a) * 0.25, 0], 0.004, 0xc8ccd2, 3); }
  for (const [a, b] of [[[-0.42, 0.27], [-0.06, 0.25]], [[-0.06, 0.25], [-0.18, 0.6]], [[-0.42, 0.27], [-0.15, 0.53]], [[-0.15, 0.53], [0.3, 0.55]], [[-0.06, 0.25], [0.3, 0.49]], [[0.42, 0.27], [0.27, 0.68]]]) s.rod([a[0], a[1], 0], [b[0], b[1], 0], 0.017, col, 4);
  s.tube([[0.16, 0.7, 0.18], [0.27, 0.7, 0.06], [0.27, 0.7, -0.06], [0.16, 0.7, -0.18]], 0.013, 0xaab0b8, 4); s.bx(-0.3, -0.06, 0.6, 0.65, -0.06, 0.06, 0x3a2216, { r: 0.02 }); s.bx(0.33, 0.55, 0.5, 0.68, -0.11, 0.11, 0xa87444, { r: 0.012, off: 'back' }); s.pop();
}
/* A SHOP'S AWNING, from its wall out over the pavement: stripes, a scalloped hem, a pole and an arm at each end */
export function awning(s, x0, x1, y, out, drop, c1, c2) {
  s.as(PLAIN); const n = Math.max(6, Math.round((x1 - x0) / 0.42)), w = (x1 - x0) / n, y1 = y - drop;
  for (let i = 0; i < n; i++) { const a = x0 + i * w, c = i % 2 ? c2 : c1; s.quad([a, y, 0], [a, y1, out], [a + w, y1, out], [a + w, y, 0], c); s.quad([a, y1, out], [a + w * 0.5, y1 - 0.17, out + 0.005], [a + w, y1, out], [a + w * 0.5, y1, out], c); }
  for (const x of [x0, x1]) { const A = [x, y, 0], B = [x, y1, out], C = [x, y1, 0]; if (x === x1) s.tri(A, B, C, c1); else s.tri(A, C, B, c1); s.rod([x, y1, 0], [x, y1, out], 0.014, IRON, 3); }
}
/* A CAR, x forward, y up, z the side to the kerb. Its side is one outline with the arches cut out of it and the edge rolled
   over, the cabin another. `lamps` is the batch for what is lit. `far` drives the other way, so its other side is made. */
export function car(c, lamps, color, o = {}) {
  const dk = (k) => ((color >> 16 & 255) * k << 16) | ((color >> 8 & 255) * k << 8) | (color & 255) * k, dark = dk(0.7), CH = 0xc4c8ce, GL = 0x1d2c40, S = o.far ? -1 : 1, H = 1.0;
  c.as(PLAIN); if (o.far) { c.push(0, 0, 0, 0, Math.PI); lamps.push(0, 0, 0, 0, Math.PI); }
  const X = (x) => x * S;   // the model is always seen from +z, so a car going the other way is built nose left
  const arch = (cx) => { const a = []; for (let i = 0; i <= 6; i++) { const t = Math.PI * (1 - i / 6); a.push([cx + Math.cos(t) * 0.43, 0.34 + Math.sin(t) * 0.4]); } return a; };
  const side = [[-2.42, 0.34], ...arch(-1.5), ...arch(1.5), [2.44, 0.34], [2.5, 0.44], [2.5, 0.72], [2.42, 0.85], [2.1, 0.93], [1.2, 0.99], [-1.3, 0.99], [-2.2, 0.96], [-2.44, 0.88], [-2.5, 0.72], [-2.5, 0.44]];
  rolled(c, side.map(([x, y]) => [X(x), y]), H, 0.07, color, dark);
  /* the cabin: glass in a painted frame. The roof and its pillars are the colour, the rest is dark glass with the sky on it */
  const cab = [[-1.42, 0.98], [-1.02, 1.4], [-0.86, 1.47], [0.42, 1.47], [0.6, 1.41], [1.2, 0.98]]; rolled(c, cab.map(([x, y]) => [X(x), y]), 0.88, 0.09, o.snow ? 0xeef2f7 : color, o.snow ? 0xdfe6ee : color);
  const zg = 0.884, glass = (P) => c.sawn(P.map(([x, y]) => [X(x), y]), zg, zg, GL), shine = (P) => c.sawn(P.map(([x, y]) => [X(x), y]), zg + 0.004, zg + 0.004, 0x5a7ea8);
  glass([[-1.24, 1.02], [-0.92, 1.37], [-0.28, 1.37], [-0.28, 1.02]]); glass([[-0.18, 1.02], [-0.18, 1.37], [0.44, 1.37], [0.95, 1.02]]); shine([[-0.8, 1.02], [-0.58, 1.37], [-0.46, 1.37], [-0.68, 1.02]]); shine([[0.02, 1.02], [0.24, 1.37], [0.34, 1.37], [0.12, 1.02]]);
  for (const [xa, ya, xb, yb, k] of [[1.17, 1.01, 0.62, 1.395, 1], [-1.39, 1.01, -1.04, 1.375, -1]]) { const p = (x, y, z) => [X(x + 0.012 * k), y + 0.012, z], q = [p(xa, ya, 0.78), p(xa, ya, -0.78), p(xb, yb, -0.68), p(xb, yb, 0.68)]; c.quad(...(k * S > 0 ? q : q.slice().reverse()), GL); const m = [p(xa + 0.006 * k, ya, 0.3), p(xa + 0.006 * k, ya, 0.05), p(xb + 0.006 * k, yb, 0.2), p(xb + 0.006 * k, yb, 0.4)]; c.quad(...(k * S > 0 ? m : m.slice().reverse()), 0x5a7ea8); }
  /* wheels: a tyre with a wall, a rim and a hub cap */
  for (const x of [-1.5, 1.5]) { c.patch(X(x) - 0.46, X(x) + 0.46, 0.3, 0.8, 0.76, 0x0b0b0d); c.push(X(x), 0.33, 0.8, Q).lathe([[0.33, 0], [0.33, 0.14], [0.19, 0.17]], 12, 0x141416).lathe([[0.2, 0.17], [0.13, 0.13], [0, 0.19]], 8, CH).pop(); c.push(X(x), 0.33, -0.9, Q).lathe([[0.33, 0], [0.33, 0.12]], 6, 0x141416).pop(); }
  /* bumpers, a chrome line, the doors, handles, a mirror, the flap and the wipers */
  for (const [x, k] of [[2.5, 1], [-2.5, -1]]) { const a = Math.min(X(x), X(x + 0.1 * k)), b = Math.max(X(x), X(x + 0.1 * k)); c.bx(a, b, 0.36, 0.5, -0.97, 0.99, CH, { r: 0.035, off: 'back' }); }
  c.patch(...[X(-2.38), X(2.36)].sort((a, b) => a - b), 0.735, 0.76, H + 0.004, CH);
  for (const x of [-1.32, -0.23, 1.02]) c.patch(X(x) - 0.012, X(x) + 0.012, x < -1 ? 0.76 : 0.4, 0.96, H + 0.003, dark); for (const x of [-0.42, 0.72]) c.bx(X(x) - 0.08, X(x) + 0.08, 0.84, 0.875, H, H + 0.025, CH, { r: 0, off: 'back' });
  c.bx(X(1.0) - 0.08, X(1.0) + 0.08, 1.0, 1.1, H - 0.08, H + 0.1, dark, { r: 0.02, off: 'back' });
  c.patch(...[X(-1.1), X(1.1)].sort((a, b) => a - b), 0.345, 0.4, H + 0.002, dark);
  /* the nose and the tail: a grille, plates, and the lamps in chrome rings */
  for (const [x, k] of [[2.5, 1], [-2.5, -1]]) { const f = k * S, e = (z, y, w, h, col, b, d = 0.004) => { const X0 = X(x) + f * d, P = [[X0, y - h, z + w * f], [X0, y - h, z - w * f], [X0, y + h, z - w * f], [X0, y + h, z + w * f]]; b.quad(...P, col); };
    if (k > 0) { e(0, 0.63, 0.46, 0.1, 0x101216, c); for (let i = 0; i < 4; i++) e(0, 0.56 + i * 0.046, 0.46, 0.008, CH, c, 0.008); } e(0, k > 0 ? 0.43 : 0.62, 0.19, 0.055, 0xf4f2e4, c, k > 0 ? 0.106 : 0.006); e(0, k > 0 ? 0.43 : 0.62, 0.13, 0.02, 0x2a4a8a, c, k > 0 ? 0.108 : 0.008);
    for (const z of [-0.7, 0.7]) { e(z, 0.64, 0.19, 0.115, CH, c, 0.006); e(z, 0.64, 0.155, 0.085, k > 0 ? 0xfff2c4 : 0xff3a34, lamps, 0.012); } }
  if (o.taxi) { for (let i = 0; i < 20; i++) for (const r of [0, 1]) if ((i + r) % 2) c.patch(-1.05 + i * 0.105, -0.945 + i * 0.105, 0.6 + r * 0.055, 0.655 + r * 0.055, H + 0.004, 0x17181c); lamps.push(0, 1.47, 0).pic(-0.3, 0.3, 0.03, 0.2, 0.12, 'taxi').pop(); lamps.push(0, 1.47, 0, 0, Q).pic(-0.12, 0.12, 0.03, 0.2, 0.3, 'taxi').pop(); c.bx(-0.33, 0.33, 1.46, 1.505, -0.13, 0.13, 0x17181c, { r: 0 }); lamps.lay(-0.3, 0.3, -0.12, 0.12, 1.67, 0xfff2c0); }
  if (o.far) { c.pop(); lamps.pop(); }
}
/* an outline pushed out to `h` each side with its edge rolled over by `r`: the near side, the skin over the top, no far side */
export function rolled(p, pts, h, r, col, low) {
  let A = 0; pts.forEach(([x, y], i) => { const [a, b] = pts[(i + 1) % pts.length]; A += x * b - a * y; }); const P = A < 0 ? pts.slice().reverse() : pts, n = P.length;
  const nr = P.map((q, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], f = (u, w) => { const x = w[1] - u[1], y = u[0] - w[0], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }, s = f(a, q), t = f(q, b), x = s[0] + t[0], y = s[1] + t[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; });
  const I = P.map(([x, y], i) => [x - nr[i][0] * r, y - nr[i][1] * r]); p.sawn(I, h, h, col);
  const V = (i, k) => k ? [P[i][0], P[i][1], (k > 1 ? -1 : 1) * (h - r)] : [I[i][0], I[i][1], h], Nn = (i, k) => k ? [nr[i][0], nr[i][1], 0] : [nr[i][0] * 0.3, nr[i][1] * 0.3, 1];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; if ((nr[i][1] + nr[j][1]) < -1.2) continue; for (const [a, b] of [[0, 1], [1, 2]]) for (const [u, k] of [[i, a], [i, b], [j, b], [i, a], [j, b], [j, a]]) p.point(V(u, k), Nn(u, k), nr[i][1] + nr[j][1] < 0.4 && low != null && P[i][1] < 0.5 ? low : col); }
}
