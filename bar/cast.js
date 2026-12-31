/* Run The Pub: the cast. The strangers who walk in, and Ellie who hosts Trivia: who they are to look at, the one thing each carries or
 * wears, a small flat picture of it for an order bubble, and thirteen more things a body can do. Drawing only: the sim never reads this.
 *
 * It loads late, like acts.js: `import('./cast.js')`. Loading it teaches `people.js` the poses (`POSES` there), and until then a pose
 * nobody knows is the everyday one, so a page without this file still draws everyone.
 *   castOf(id)       who they are: { id, name, look, wear, people, build(), icon }. Null for an id it does not know.
 *   createCast(group) draws them. Between people.begin() and people.end(): begin(), then put() once a person, then end().
 *   opts.pose        one of POSE_NAMES, on anybody. The body still stands, walks or sits by its mode.
 *
 * A NEW FACE IS A ROW HERE. Nobody gets a mesh of their own for a body or for clothes. The one thing they carry is one mesh, one draw call.
 * Units in a prop are the figure's: 2 cm. x is their left, y up, z out of their front (figure.js). */
import * as THREE from './three.min.js?v=1';
import { Prop, PLAIN, painted } from './room.js?v=141';
import { U, bodyAt } from './figure.js?v=21';
import { POSES } from './people.js?v=63';

const PI = Math.PI, TAU = PI * 2, Q = PI / 2, CREAM = 0xf2ede2, WHITE = 0xfffaf0, INK = 0x2a1c18, GOLD = 0xf2c23a, BRASS = 0xe0a83a;
const mix = (a, b, k) => a + (b - a) * k, clamp = (k) => Math.max(0, Math.min(1, k)), ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };

/* ================================================================ the bench for small things */
/* a sheet of cloth or card bent any way: f(u, v) is a spot, col(i, j) its colour. Seen from both sides unless `one` */
function cloth(B, f, nu, nv, col, one) {
  const P = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(f(i / nu, j / nv));
  const w = nu + 1, sub = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]], N = P.map((_, k) => { const i = k % w, j = (k - i) / w, a = sub(P[i ? k - 1 : k], P[i < nu ? k + 1 : k]), b = sub(P[j ? k - w : k], P[j < nv ? k + w : k]); return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; });
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * w + i, q = [a, a + 1, a + w + 1, a, a + w + 1, a + w], c = typeof col === 'function' ? col(i, j) : col; if (c == null) continue;
    for (const k of q) B.point(P[k], N[k], c); if (!one) for (const k of [q[0], q[2], q[1], q[3], q[5], q[4]]) B.point(P[k], N[k].map(x => -x), c);
  }
}
/* their own chest, whatever they weigh: a spot X units round from the middle, y up, standing t off the body */
const WEIGHT = { slim: -0.3, medium: 0.05, broad: 0.3, heavy: 1 };
const chestOf = (w) => { const cut = w.known && w.known.her ? 1 : 0, k = WEIGHT[w.body]; return (X, y, t) => { const a = bodyAt(cut, X / 8.6, y, t, 0), b = bodyAt(cut, X / 8.6, y, t, 1); return a.map((v, i) => mix(v, b[i], k)); }; };
const ROUND = 8.6 * PI;   // half way round, in X
/* cloth over the shoulders, and an end of it hanging down the front */
const drape = (B, at, y0, y1, t, col, n = 18, m = 4) => cloth(B, (u, v) => at(mix(-ROUND, ROUND, u), mix(y0, y1, v), t + 1.1 * Math.sin(v * PI) - 0.4 * v), n, m, col);
const tail = (B, at, X, w, y0, y1, t, col, n = 8) => cloth(B, (u, v) => { const y = mix(y0, y1, v), q = at(X + (u - 0.5) * w, Math.max(0, y), t); return [q[0], y, q[2] + (y < 0 ? -y * 0.05 : 0)]; }, 2, n, col);
/* a dart, its point toward +z: a steel point, a fat brass barrel, a shaft and four flights */
function dart(B, flight, two) {
  B.as(PLAIN).push(0, 0, 0, Q).lathe([[0, -9.5, 0xe8ecf0], [0.7, -5, 0xe8ecf0]].map(([r, y, c]) => [r, -y, c]).reverse(), 6, 0xe8ecf0).lathe([[0.8, -3], [1.6, -2, BRASS], [1.6, 0, 0xffd76a], [1.35, 0.4, 0x9a6a1c], [1.6, 0.8, BRASS], [1.6, 4, 0xffd76a], [0.7, 5.2, BRASS]], 8, BRASS).pop();
  B.rod([0, 0, -2], [0, 0, -9], 0.6, INK, 5);
  for (let k = 0; k < 4; k++) { const a = k * Q + Q / 2, x = Math.cos(a), y = Math.sin(a); cloth(B, (u, v) => { const r = v * 3.6, z = mix(-6.4, -12, u) - v * (1 - u) * 1.6; return [x * r, y * r, z]; }, 1, 1, k % 2 ? two || flight : flight); }
}
const pencil = (B, col = 0xf6b81e) => { B.rod([0, 0, -7], [0, 0, 6], 1.05, col, 6); B.tube([[0, 0, 6], [0, 0, 8.6]], [1.05, 0.3], 0xf0d0a0, 6); B.tube([[0, 0, 8.4], [0, 0, 9.6]], [0.42, 0.05], INK, 5); B.rod([0, 0, -8], [0, 0, -7], 1.12, 0xc8ced4, 6); B.ball(0, 0, -8.8, 1.15, 0xf08a90, 6, 3); };
const book = (B, open) => {
  const cover = 0xd8502e;
  if (!open) { B.bx(-5, 5, -7.5, 7.5, -1.5, 1.5, WHITE, { r: 0.2, under: true }); for (const s of [-1, 1]) { B.bx(-5.6, 5.6, -8, 8, s * 1.5 - 0.3, s * 1.5 + 0.3, cover, { r: 0.1, under: true }); } B.bx(-5.9, -5.1, -8, 8, -1.8, 1.8, cover, { r: 0.2, under: true }); for (const z of [1.95, -1.95]) { for (const [x0, x1, y0, y1, c] of [[-4, 4, 2.6, 5.6, CREAM], [-2.4, 2.4, -4.6, -0.4, GOLD]]) { if (z > 0) B.patch(x0, x1, y0, y1, z, c); else B.push(0, 0, 0, 0, PI).patch(x0, x1, y0, y1, -z, c).pop(); } } return; }
  /* open in the hands: two boards, two thick curves of page with lines on them */
  for (const s of [-1, 1]) { cloth(B, (u, v) => [s * u * 9.4, (v - 0.5) * 15, -0.9 + u * 1.9], 2, 1, cover); cloth(B, (u, v) => [s * u * 8.6, (v - 0.5) * 13.6, 0.1 + Math.sin(u * PI * 0.8) * 1.4 + u * 1.2], 5, 9, (i, j) => (j % 2 && j < 8 && i > 0 && i < 4 ? 0x9a8a78 : WHITE)); }
};
const coin = (B, x, y, z, a = 0, b = 0, r = 1.9) => { const lo = 0xb8700c, hi = 0xffcf2e; B.push(x, y, z, a, 0, b).lathe([[0, -0.4, hi], [r * 0.72, -0.4, hi], [r * 0.72, -0.5, lo], [r, -0.5, lo], [r, 0.5, lo], [r * 0.72, 0.5, lo], [r * 0.72, 0.4, lo], [0, 0.4, hi]], 11, hi); for (const y2 of [0.46, -0.46]) B.bx(-r * 0.14, r * 0.14, y2 - 0.05, y2 + 0.05, -r * 0.42, r * 0.42, lo, { r: 0, under: true }); B.pop(); };
const glassy = (B, y, r, h, col) => B.lathe([[r * 0.7, y], [r, y + h], [r * 0.86, y + h, WHITE], [r * 0.6, y + 1.2, col], [0, y + 1.1, col]], 9, col);

/* ================================================================ the one thing each has. `on` is where: 'head' and 'chest' are worn.
   'hand' is held in the free hand, so the other can drink. Each is given the batch and the person's own chest. */
const PROP = {
  dart: { on: 'head', at: [16.4, 15.5, -1, 0.42, 0.1, 0], make: (B) => { B.push(0, 0, 0, 0, 0, 0, 1.12); dart(B, 0xe0322e, 0xffe9c0); B.pop(); } },
  paperback: { on: 'hand', at: [0, 3, 2, -0.45, 0.15, 0], make: (B) => book(B) },
  coins: { on: 'hand', at: [0, 1, 1.6, 0, 0, 0], make: (B) => {
    /* white paper with a teal sleeve and a coin on it, and coins standing out of the top, face on */
    B.lathe([[0, -6.5, 0x1f8f96], [3.8, -6.5], [4.2, -4, WHITE], [4.3, -4, 0x1f8f96], [5.2, 2.6, 0x1f8f96], [5.1, 2.6, WHITE], [5.5, 5.4, WHITE], [6, 5.6, WHITE], [6, 6.5, WHITE], [5.2, 6.5, WHITE], [4.9, 4.4, 0x8a5a10], [0, 4.4, 0x8a5a10]], 14, WHITE);
    for (const a of [-0.2, 1.6, 3.1, 4.6]) { B.push(Math.sin(a) * 4.8, -0.8, Math.cos(a) * 4.8, 0, a, 0); coin(B, 0, 0, 0, Q + 0.1, 0, 2.3); B.pop(); }
    for (const [x, y, z, a, b, k] of [[-3, 7.6, 0.8, 1.15, 0.25, 2.9], [2.8, 7.8, 0.6, 1.3, -0.3, 2.9], [0, 9.6, -0.4, 1.35, 0.1, 3.1], [-1.6, 7, 3, 0.95, 0.1, 2.7], [1.8, 6.8, 3.2, 0.8, -0.2, 2.6], [0.4, 7.4, -3, 1.9, 0.1, 2.8]]) coin(B, x, y, z, a, b, k);
  } },
  capcap: { on: 'head', at: [0, -1, 2.6, -0.2, 0, 0.05], make: (B) => {
    B.lathe([[14.9, 15], [15.1, 20.4], [15.1, 20.6, GOLD], [15.4, 21.4, GOLD], [18.2, 24, WHITE], [18, 26, WHITE], [15, 28.2, WHITE], [0, 29, WHITE]], 22, 0x1c2a4a);
    cloth(B, (u, v) => { const a = mix(-1.15, 1.15, u), r = 14.6 + v * 7.4 * Math.cos(a * 1.25); return [Math.sin(a) * r, 16.4 - v * 2.6, Math.cos(a) * r]; }, 10, 2, (i, j) => (j ? 0x2c2c34 : 0x14141a));
    B.ball(0, 21.6, 15.6, 2.9, GOLD, 10, 5, 1.1); B.ball(0, 21.6, 17.6, 1.3, 0xc8302a, 8, 4); for (const s of [-1, 1]) B.leaf([s * 1.6, 20.4, 16.6], [s * 6.6, 22.6, 14.8], 1.3, GOLD, GOLD, 0.6);
  } },
  scarftwo: { on: 'both', make: (B, at) => drape(B, at, 16.4, 25.4, 1.7, (i) => (i % 4 < 2 ? 0xd8352e : CREAM), 24, 4) },
  cuecase: { on: 'chest', make: (B, at) => {
    const a = [9, -9, -11.5], b = [-25, 43, -11.5], p = (k) => a.map((v, i) => mix(v, b[i], k));
    B.tube([a, p(0.12), p(0.5), p(0.88), b], 2.9, 0xb0702c, 9); for (const [k, e, c] of [[0, 0.05, 0x26262c], [0.56, 0.6, 0x26262c], [0.95, 1.01, 0x26262c]]) B.tube([p(k), p(e)], 3.05, c, 9); B.ball(...b, 2.9, 0x26262c, 8, 4); B.ball(...a, 2.9, 0x26262c, 8, 4);
    /* the sticker: a yellow star on a red round, on both sides of the case */
    for (const s of [1, -1]) { const q = p(0.8); B.push(q[0], q[1], q[2] + s * 3, 0, s < 0 ? PI : 0, 0); B.push(0, 0, 0, Q).lathe([[4.6, 0], [4.6, 0.3, 0xe0322e], [0, 0.35, 0xe0322e]], 14, WHITE).pop(); star(B, 0, 0, 0.5, 3.9, GOLD); B.pop(); }
    cloth(B, (u, v) => at(mix(7.5, -5, v) + (u - 0.5) * 2.4, mix(3, 23.6, v), 1.5), 1, 8, 0xb0702c);
  } },
  bell: { on: 'chest', make: (B, at) => { const [x, y, z] = at(5, 16, 1.7); B.push(x, y, z + 0.6, -0.12, 0.3, 0, 1.15);
    for (const s of [-1, 1]) { const f = [[0, 4.4], [s * 6.2, 7.8], [s * 6.2, 2]]; B.sawn(f, -0.5, 0.7, 0xe8386e, { back: true, side: 0xa8204a }); }
    B.lathe([[0, -3.8, 0x8a5a10], [4.7, -3.8, 0xc98a1c], [4.9, -3.1], [3.6, -1.4, 0xffd95a], [3, 2], [1.7, 3.8, 0xffe98a], [0, 4.2]], 14, GOLD); B.ball(0, -4.5, 0.3, 1.5, 0x9a6414, 8, 4); B.ball(0, 4.8, 0.2, 1.2, 0xff6a92, 7, 4); B.pop(); } },
  blanket: { on: 'chest', make: (B, at) => {
    const C = [0x2f7f8a, 0xf2e4c4, 0xe08a4a, 0x2f7f8a], c = (i, j) => (i % 4 === 3 ? 0xf2e4c4 : j % 3 === 1 ? 0xe08a4a : (i % 4 === 1 && j % 3) ? 0x1f5f6a : C[0]);
    cloth(B, (u, v) => { const X = mix(-ROUND, ROUND, u), y = mix(7 + 2 * Math.cos(X / 8.6 * 3), 25.8, v); return at(X, y, 2.7 + 1.5 * Math.sin(v * PI) + 0.5 * Math.sin(u * 40)); }, 28, 7, c);
    tail(B, at, -3.4, 8, -7, 21, 5.4, (i, j) => c(i + 2, j + 1), 10); for (let k = 0; k < 5; k++) { const q = at(-6.8 + k * 1.7, 0, 5.6); B.rod([q[0], -6.6, q[2] + 0.3], [q[0], -9.8, q[2] + 0.5], 0.5, CREAM, 4); }
  } },
  crown: { on: 'head', at: [0, 0, -0.6, -0.12, 0, 0.1], make: (B, at, i) => {
    const [c, d] = [[GOLD, 0xe0408a], [0x3fc0b8, 0xffe06a], [0xff7a5a, 0xfff0c0], [0x8fd04a, 0xe0408a], [0xa07af0, 0xffe06a]][i || 0], n = 16;
    cloth(B, (u, v) => { const a = (u - 0.5) * TAU, k = Math.round(u * n), r = 13.9 + v * 1.1; return [Math.sin(a) * r, v < 0.4 ? mix(17.6, 20.4, v / 0.34) : k % 2 ? 29.6 : 22.8, Math.cos(a) * r]; }, n, 3, (i2, j) => (j ? c : d));
    for (let k = 1; k < n; k += 2) { const a = (k / n - 0.5) * TAU; B.ball(Math.sin(a) * 15, 30, Math.cos(a) * 15, 1.35, d, 6, 4); }
  } },
  pencil: { on: 'head', at: [18.6, 14.5, 1, -0.5, 0.12, 0], make: (B) => { B.push(0, 0, 0, 0, 0, 0, 1.3); pencil(B); B.pop(); } },
  treats: { on: 'chest', make: (B, at) => {
    const q = at(5.4, 1.5, 2.4); cloth(B, (u, v) => at(mix(6.2, -5.4, v) + (u - 0.5) * 2.2, mix(5, 24, v), 2.6), 1, 8, 0x7a4a26); cloth(B, (u, v) => at(mix(-5.4, -13, v) + (u - 0.5) * 2.2, mix(24, 21, v), 2.4), 1, 4, 0x7a4a26);
    B.push(q[0], q[1], q[2] + 1.6, 0, 0.3, 0); B.bx(-6.4, 6.4, -6.4, 5, -2.6, 2.6, 0xb8763a, { r: 1, under: true }); B.bx(-6.7, 6.7, 1, 5.4, -2.9, 3, 0x8a5226, { r: 0.8, under: true });
    const bone = (s) => { B.push(0, 0, 0, 0, 0, 0.35, s); B.bx(-2.6, 2.6, -1, 1, -0.7, 0.7, 0xfff0cc, { r: 0.4, under: true }); for (const x of [-1, 1]) for (const y of [-1, 1]) B.ball(x * 3.2, y * 1.15, 0, 1.6, 0xfff0cc, 7, 4); B.pop(); };
    B.push(0, -2.6, 3); bone(0.95); B.pop(); B.push(-2.6, 7, 0, 0, 0, 1.1); bone(1); B.pop(); B.push(3, 6.6, 0.6, 0, 0, -1.3); bone(0.9); B.pop(); B.pop();
  } },
  notebook: { on: 'hand', at: [0, 3.4, 1.6, -0.7, 0.1, 0], make: (B) => { B.bx(-4.8, 4.8, -5.8, 5.8, -0.8, 0.8, WHITE, { r: 0.2, under: true }); B.bx(-5.2, 5.2, -6.2, 6.2, 0.8, 1.3, 0xc0202c, { r: 0.2, under: true }); for (let y = 0; y < 4; y++) B.push(0, 0, 0, 0, PI).patch(-3.6, y === 3 ? 0 : 3.6, 3.4 - y * 2.2, 4.1 - y * 2.2, 0.86, 0x5a4a44).pop(); for (let k = -4; k <= 4; k += 2) B.push(k, 6.2, 0.2, 0, 0, Q).hoop(0, 0, 0, 1.2, 0.3, 0xd8dde2, 7, 4).pop(); B.push(6.4, 1, 1, -Q, 0, 0, 0.72); pencil(B, 0x1c1c22); B.pop(); } },
  flower: { on: 'hand', at: [0, 0, 1, 0.22, 0, -0.12], make: (B) => {
    B.tube([[0, -8, 0], [0.4, 0, 0], [0, 11, 0.6]], 0.75, 0x3f9a3a, 5); B.leaf([0.3, 0, 0], [5.4, 4.6, 1], 1.6, 0x5fbf4a, 0x3f9a3a, 1); B.leaf([0.3, -2, 0], [-5, 2.4, 1], 1.5, 0x5fbf4a, 0x3f9a3a, 1);
    B.push(0, 12.4, 1.2, 0.8, 0, 0); for (let k = 0; k < 11; k++) { const a = k / 11 * TAU; B.leaf([Math.cos(a) * 1.4, 0, Math.sin(a) * 1.4], [Math.cos(a) * 7, 0.7, Math.sin(a) * 7], 1.5, WHITE, 0xe8e0d0, 0.8); } B.ball(0, 0.6, 0, 2.5, 0xffc22e, 9, 4, 0.7); B.pop();
  } },
  /* two caps off one peg. They wear them as their hats, so this is only for a picture of one */
  flatcap: { on: 'look', make: (B) => { const c = 0x7f8f4a; B.lathe([[9, 0], [11.4, 0.4], [12.6, 3], [10.4, 6.6], [5, 8.2], [0, 8.6]], 18, c, { sz: 1.15 }); cloth(B, (u, v) => { const a = mix(-1, 1, u), r = 10.8 + v * 6.6 * Math.cos(a * 1.4); return [Math.sin(a) * r, 1.4 - v * 1.6, Math.cos(a) * r * 1.12]; }, 8, 1, 0x5f6d36); B.ball(0, 8.6, 0, 1.1, 0x5f6d36, 7, 3); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; B.tube([[Math.cos(a) * 12.5, 3, Math.sin(a) * 14.4], [Math.cos(a) * 10.5, 6.7, Math.sin(a) * 12], [0, 8.75, 0]], 0.18, 0xc8b86a, 4); } } },
  /* Gravy Comet, a band nobody has heard of but her: a gold star and three streaks, on the front and bigger on the back */
  bandshirt: { on: 'chest', make: (B, at) => { for (const back of [0, 1]) {
    const o = back ? ROUND : 0, f = back ? 1.45 : 1.22, p = (x, y, t) => at(x * f + o, 13.4 + y * f, t);
    [0xff4f9a, 0x3fd0e0, 0xffffff].forEach((c, k) => cloth(B, (u, v) => p(mix(-6.8 + k * 0.5, 2.4, u), mix(3.4 - k * 2.9, 1.2 - k * 1.3, u) + (v - 0.5) * 1.9 - u * 1.4, 0.75), 6, 1, c, true));
    const R = (k) => (k % 2 ? 2 : 4.9); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + Q, b = (k + 1) / 10 * TAU + Q, C = p(3.2, -1.6, 1.5), A = p(3.2 + Math.cos(a) * R(k), -1.6 + Math.sin(a) * R(k), 1.1), D = p(3.2 + Math.cos(b) * R(k + 1), -1.6 + Math.sin(b) * R(k + 1), 1.1); B.tri(C, A, D, k % 2 ? 0xffb01e : 0xffd23a); }
  } } },
  wrongdart: { on: 'hand', at: [0, 1, 2, -1.05, 0.5, 0.2], make: (B) => { B.push(0, 0, 5, 0, PI, 0, 1.15); dart(B, 0x2f8af0, 0xfff0c0); B.pop(); } },
  hivis: { on: 'chest', make: (B, at) => {
    const lime = 0xd8ff2e, tape = 0xf4f6f8, trim = 0xff7a1e;
    cloth(B, (u, v) => { const X = mix(-ROUND, ROUND, u), y = mix(-2.4, 23, v); return at(X, Math.max(0, y), 2 + (y < 0 ? 0.2 : 0)).map((q, i) => (i === 1 ? y : q)); }, 32, 12, (i, j) => (i === 15 || i === 16 || j === 0 ? trim : j === 3 || j === 6 ? tape : j > 6 && (i === 12 || i === 19 || i === 3 || i === 28) ? tape : lime));
  } },
  sketch: { on: 'hand', at: [2, 3, 3, -0.75, 0.05, 0], make: (B) => {
    B.bx(-8.6, 8.6, -6.4, 6.4, -0.9, 0.6, 0x3a2a22, { r: 0.2, under: true });
    for (const s of [1, -1]) { B.push(0, 0, s > 0 ? 0.62 : -0.92, 0, s > 0 ? 0 : PI); B.patch(-7.9, 7.9, -5.8, 5.4, 0.05, WHITE); /* a pint and a face, in three lines */ B.tube([[-5.6, 3, 0.2], [-4.9, -3.6, 0.2], [-1.7, -3.6, 0.2], [-1, 3, 0.2], [-5.6, 3, 0.2]], 0.4, 0x24407a, 4); B.patch(-5.2, -1.4, -3, 1.4, 0.12, 0xf0b040); B.push(3.6, 0, 0.2, Q).hoop(0, 0, 0, 2.7, 0.4, 0x24407a, 10, 4).pop(); B.tube([[2.2, -0.8, 0.3], [3.6, -1.7, 0.3], [5, -0.8, 0.3]], 0.35, 0x24407a, 4); B.pop(); }
    for (let k = -7; k <= 7; k += 2) B.push(k, 6.4, 0, 0, 0, Q).hoop(0, 0, 0, 1.1, 0.3, 0xd8dde2, 7, 4).pop(); B.push(9.6, 2.4, 2, 0.9, 0.4, 0, 1.05); pencil(B, 0xe0322e); B.pop();
  } },
  coinroll: { on: 'hand', at: [0, 1.6, 2, -0.5, 0.9, 0], make: (B) => { B.push(0, 0, 0, Q); B.lathe([[0, -7.4, 0xffdc6a], [2.9, -7.4], [2.9, -5.6], [3.2, -5.6, 0xf07a2a], [3.2, -1.6, 0xf07a2a], [3.22, -1.6, CREAM], [3.22, 1.6, CREAM], [3.2, 1.6, 0xf07a2a], [3.2, 5.6, 0xf07a2a], [2.9, 5.6], [2.9, 7.4], [0, 7.4, 0xffdc6a]], 14, GOLD); B.pop(); coin(B, 1.6, 3.8, 3, 0.3, 0.3, 2.9); } },
  map: { on: 'hand', at: [-4, 1.5, 3, -0.7, 0.25, 0], make: (B) => {
    const land = [0x9fd06a, 0xf6e6b0, 0x9fd06a, 0xf6e6b0], f = (u, v) => [(u - 0.5) * 22, (v - 0.5) * 16, Math.abs(((u * 4) % 2) - 1) * 2.4];
    cloth(B, f, 8, 6, (i, j) => ((i === 2 || i === 3) && j < 4 && j > 1 || i === 6 && j > 3 ? 0x5fb0e0 : j === 0 || j === 5 || i === 0 || i === 7 ? WHITE : land[i >> 1]));
    for (const s of [0.35, -0.35]) { B.tube([[-9, -4, 2.2], [-4, 1, 0.8], [2, -1.4, 1.6], [7, 3.4, 1.2]].map(([x, y, z]) => [x, y, z + s]), 0.55, 0xe0322e, 4); B.ball(7, 4.4, 1.2 + s * 3, 1.7, 0xe0322e, 7, 4); }
  } },
  camera: { on: 'chest', make: (B, at) => {
    const q = at(3.4, 13.5, 2); for (const s of [-1, 1]) B.tube([[s * 5.6, 24.6, at(s * 5, 23, 1.4)[2]], at(s * 5.4, 18, 1.8), [q[0] + s * 5.4, q[1] + 3, q[2] + 1]], 0.62, 0xe0a83a, 4);
    B.push(q[0], q[1], q[2] + 2, -0.1, 0, 0); B.bx(-6, 6, -3.8, 3.4, -2, 2, 0x24242a, { r: 0.7, under: true }); B.bx(-6.1, 6.1, 1.4, 3.8, -2.1, 2.1, 0xc8ced4, { r: 0.6 }); B.bx(-2, 2, 3.6, 5.2, -1.4, 1.6, 0xc8ced4, { r: 0.4 }); B.push(0, -0.6, 2, Q).lathe([[3.4, 0], [3.4, 2.6], [2.8, 3, 0xc8ced4], [2.4, 2.4, 0x14141a], [0, 2.3, 0x3f7ad0]], 14, 0x3a3a42).pop(); B.ball(4.6, 2.6, 2, 0.9, 0xfff3c0, 6, 3); B.pop();
  } },
  bigscarf: { on: 'chest', make: (B, at) => {
    const c = (i, j) => ((i + j) % 6 === 0 ? GOLD : (i + j) % 6 === 3 ? 0xff7ab0 : 0xe02a7a); cloth(B, (u, v) => at(mix(-ROUND, ROUND, u), mix(17.5 + 1.4 * Math.sin(u * 19), 25.8, v), 1.6 + 1.5 * Math.sin(v * PI)), 24, 4, c);
    for (const [X, y0, w] of [[5, -5, 6.4], [-5, 3, 5.6]]) { tail(B, at, X, w, y0, 21, 2.9, c, 9); for (let k = 0; k < 4; k++) { const q = at(X - w / 2 + 0.7 + k * (w - 1.4) / 3, Math.max(0, y0), 3.1); B.rod([q[0], y0, q[2]], [q[0], y0 - 3, q[2] + 0.2], 0.5, GOLD, 4); } }
  } },
  scratch: { on: 'hand', at: [0, 4.4, 2, -0.55, 0.05, 0.08], make: (B) => {
    B.bx(-7, 7, -5.2, 5.2, -0.3, 0.3, 0x2fa04a, { r: 0.1, under: true }); for (const s of [0, 1]) { B.push(0, 0, 0, 0, s * PI); B.patch(-6.4, 6.4, 1.7, 4.6, 0.36, 0xffd23a); star(B, -4.4, 3.1, 0.5, 1.5, 0xe0322e); star(B, 4.4, 3.1, 0.5, 1.5, 0xe0322e); for (let k = 0; k < 3; k++) { const x = -6 + k * 4.2; B.patch(x, x + 3.6, -4.2, 0.8, 0.36, k === 2 ? 0xc4cad2 : WHITE); if (k < 2) leaf4(B, x + 1.8, -1.7, 0.5); } B.pop(); }
  } },
  rainhat: { on: 'head', at: [0, 1, 3.4, -0.42, 0, 0], make: (B) => {
    const c = 0xff8fb0, d = 0xe8688f; B.lathe([[15.4, 13.4, d], [21.4, 10.4, d], [21.8, 11, WHITE], [16.6, 14.8, c], [16.6, 14.8, WHITE], [16.6, 17, WHITE], [15.8, 21.4, c], [11.6, 26, c], [5, 28, c], [0, 28.4, c]], 24, c);
    for (const [a, y, r] of [[0, 20, 16.1], [0.9, 23.4, 14], [1.8, 20, 16.1], [2.7, 23.4, 14], [3.6, 20, 16.1], [4.5, 23.4, 14], [5.4, 20, 16.1], [0.4, 26.6, 9], [2.5, 26.6, 9], [4.6, 26.6, 9]]) B.ball(Math.sin(a) * r, y, Math.cos(a) * r, 1.5, WHITE, 7, 4); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; B.ball(Math.sin(a) * 19.2, 13, Math.cos(a) * 19.2, 1.3, WHITE, 6, 3); }
  } },
  backpack: { on: 'chest', make: (B, at) => { const z = at(ROUND, 10, 0.6)[2]; B.bx(-7.6, 7.6, 0.6, 19, z - 7.6, z, 0x9a8a68, { r: 1.6, under: true }); B.bx(-5.6, 5.6, 2.4, 9.4, z - 9.4, z - 6, 0x7f7154, { r: 1, under: true }); B.bx(-7.8, 7.8, 14.4, 19.6, z - 8, z - 1, 0x7f7154, { r: 1.2 }); for (const s of [-1, 1]) { B.bx(s * 3.6 - 0.7, s * 3.6 + 0.7, 9, 15, z - 8.8, z - 7.6, 0x4a3a2a, { r: 0.2, under: true }); cloth(B, (u, v) => at(s * (5.8 + v * 0.4) + (u - 0.5) * 2, mix(7, 24, v), 1.1), 1, 8, 0x6a5d44); } } },
  slip: { on: 'hand', at: [0, 5, 2, -0.35, 0.1, 0.1], make: (B) => { for (const s of [0, 1]) cloth(B, (u, v) => [(u - 0.5) * 8.6, s ? v * 8 : -v * 6.4, s ? v * 0.8 : v * 1.8], 5, 5, (i, j) => (s && j > 2 ? 0x2f8a4a : j % 2 && i > 0 && i < 4 ? 0x6a5a50 : WHITE)); for (const z of [0.9, -0.9]) B.push(0, -2.4, 1, 0, z < 0 ? PI : 0).tube([[-2.4, 0, 0.6], [-0.8, -1.6, 0.5], [2.6, 2, 0.6]], 0.6, 0xe0322e, 5).pop(); } },
  luckyscarf: { on: 'chest', make: (B, at) => {
    const c = (i) => (i % 4 < 2 ? 0xff8a1e : 0xfff6e4); drape(B, at, 18.2, 25.4, 1.7, (i) => c(i), 24, 3); for (const [X, y0] of [[4.8, 0], [-4.8, 4]]) { tail(B, at, X, 5.2, y0, 20.5, 2.2, (_, j) => c(j), 10); for (let k = 0; k < 4; k++) { const q = at(X - 2 + k * 1.33, Math.max(0, y0), 2.4); B.rod([q[0], y0, q[2]], [q[0], y0 - 2.4, q[2] + 0.1], 0.45, 0xff8a1e, 4); } }
  } },
  clipboard: { on: 'hand', at: [0, 5, 2, -0.55, 0.1, 0.04], make: (B) => {
    B.bx(-6.4, 6.4, -8.6, 8.6, -0.5, 0.5, 0x9a5a2a, { r: 0.4, under: true }); for (const s of [0, 1]) { B.push(0, 0, 0, 0, s * PI); if (s) { B.patch(-5.4, 5.4, -7.6, 6.6, 0.6, WHITE); for (let k = 0; k < 5; k++) { B.patch(-2.6, 4.4, 4.2 - k * 2.4, 5 - k * 2.4, 0.7, 0x5a4a44); B.patch(-4.6, -3.4, 4 - k * 2.4, 5.2 - k * 2.4, 0.7, k < 3 ? 0x2fa04a : 0xe0322e); } } else { B.push(0, -0.6, 0.6).tube([[-2.6, 2.6, 0], [-1.4, 4.8, 0], [1.6, 4.7, 0], [2.6, 2.4, 0], [0, 0, 0], [0, -2, 0]], 0.95, 0xffd23a, 6).ball(0, -4.8, 0, 1.2, 0xffd23a, 7, 4).pop(); } B.pop(); }
    B.bx(-3, 3, 7, 10, -1, 1, 0xd0d6dc, { r: 0.5, under: true });
  } },
  mic: { on: 'mic', at: [0, 0, 0, 0, 0, 0], make: (B) => { B.push(0, 0, 0, -0.35, 0, 0); B.lathe([[0, -8], [1.3, -8], [1.7, 1], [2, 1.6, 0xe0408a], [2, 2.8, 0xe0408a]], 10, 0x2a2a32); B.ball(0, 5, 0, 3.1, 0xd8dee6, 11, 6); B.push(0, 5, 0).hoop(0, 0, 0, 3.15, 0.4, 0x6a727c, 11, 4).pop(); B.pop(); } },
};
function star(B, x, y, z, r, col) { for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + Q, b = (k + 1) / 10 * TAU + Q, p = k % 2 ? r * 0.42 : r, q = k % 2 ? r : r * 0.42; B.tri([x, y, z], [x + Math.cos(a) * p, y + Math.sin(a) * p, z], [x + Math.cos(b) * q, y + Math.sin(b) * q, z], col); } }
function leaf4(B, x, y, z) { for (const [a, b] of [[-1, 0.8], [1, 0.8], [0, -0.9]]) B.push(x + a * 0.75, y + b * 0.8, z, Q).disc(0, 0, 0, 0.95, 0x2fa04a, null, 7).pop(); }
/* what a pose needs in hand, for anybody who strikes it */
const TOOL = {
  dart: (B) => { B.push(0, 0, 0, 0, 0, 0, 1.3); dart(B, 0xe0322e, 0xffe9c0); B.pop(); },
  cue: (B) => { B.tube([[0, 0, -34], [0, 0, -4], [0, 0, 39], [0, 0, 40.5]], [1.35, 1.15, 0.62, 0.62], 0xe8c088, 7); B.tube([[0, 0, -35], [0, 0, -14]], [1.9, 1.6], 0x5a2418, 7); B.rod([0, 0, -14.6], [0, 0, -13.4], 1.65, 0xf2ede2, 7); B.rod([0, 0, 40.4], [0, 0, 41.4], 0.66, 0x3f8ad0, 6); },
  book: (B) => book(B, true),
  plate: (B) => { B.lathe([[0, 0], [4.6, 0], [9.6, 1.7], [9.6, 2.2], [5, 0.9], [0, 0.9]], 18, WHITE); B.hoop(0, 2, 0, 9.4, 0.32, 0x3f7ad0, 18, 4); B.lathe([[0, 0.9], [4, 0.9], [4.4, 2], [0, 2, 0x5fae3a]], 12, 0xd89a4a); B.lathe([[3.9, 2.4], [4.3, 3.2], [3.4, 5], [0, 5.9]], 12, 0xe0a04a, { sz: 0.95 }); B.lathe([[4.6, 1.9], [4.7, 2.5], [0, 2.6]], 12, 0x5fae3a); for (let k = 0; k < 6; k++) B.rod([5.6 + (k % 2) * 0.9, 1.6, -3.5 + k * 1.3], [7.6, 3 + (k % 3) * 0.7, -4 + k * 1.5], 0.5, 0xffd05a, 4); },
  cloth: (B) => { cloth(B, (u, v) => [(u - 0.5) * 11, 0.5 + 0.8 * Math.sin(u * 7) * Math.cos(v * 5) + 0.6, (v - 0.5) * 9], 6, 5, (i, j) => (i === 1 || i === 4 ? 0x3f7ad0 : WHITE)); },
  stack: (B) => { for (let k = 0; k < 6; k++) { const y = k * 4.4, r = 3.5; B.lathe([[r * 0.74, y], [r * 0.78, y + 0.8, 0xeaf6fa], [r, y + 7.2], [r * 1.02, y + 7.6, 0xffffff], [r * 0.86, y + 7.6, 0xffffff], [r * 0.66, y + 1.4, 0x9cc4d2], [0, y + 1.3, 0x9cc4d2]], 11, k % 2 ? 0xbfe0ea : 0xd4eef4); } },
};

/* ================================================================ the small flat pictures, in the way of icons.js: 24 by 24 */
const line = (d, w, c) => '<path d="' + d + '" fill="none" stroke="' + (c || '#fff3df') + '" stroke-width="' + (w || 1.5) + '" stroke-linecap="round" stroke-linejoin="round"/>', fill = (d, c) => '<path d="' + d + '" fill="' + c + '"/>', dot = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>', box = (x, y, w, h, r, c) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + c + '"/>';
const turn = (a, s) => '<g transform="rotate(' + a + ' 12 12)">' + s + '</g>', STAR = 'M12 3.500l2.500 5.500 6 .700-4.400 4.100 1.200 5.900L12 16.800l-5.300 2.900 1.200-5.900L3.500 9.700l6-.700z';
const flatDart = (c, a) => turn(a, line('M12 1.500v5', 1.3, '#e8ecf0') + box(10.300, 6, 3.400, 7, 1, '#f2c23a') + line('M10.500 8h3M10.500 10.500h3', 0.8, '#8a5a1c') + line('M12 13v5', 1.300, '#e8ecf0') + fill('M12 15.500l4.500 3v4L12 20l-4.500 2.500v-4z', c));
const flatPencil = (c, a) => turn(a, box(10, 5, 4, 13, 0.4, c) + fill('M10 18h4l-2 4.500z', '#f6dcb0') + fill('M11.300 21h1.400L12 22.500z', '#2a1c18') + box(10, 3.500, 4, 2, 0.2, '#c8ced4') + box(10, 1.500, 4, 2.500, 1, '#f08a90'));
const stripes = (d, w, a, b) => line(d, w, a) + '<path d="' + d + '" fill="none" stroke="' + b + '" stroke-width="' + w + '" stroke-dasharray="2 2.600"/>';
const ICON = {
  dart: () => flatDart('#e0322e', 45),
  paperback: () => box(5, 2.500, 14, 19, 1.200, '#fff3df') + box(4, 2.500, 13.500, 19, 1.200, '#d8502e') + box(7, 5, 8, 4, 0.5, '#fff3df') + dot(11, 14.500, 3, '#f2c23a'),
  coins: () => dot(8, 6, 3.200, '#e89a18') + dot(8, 6, 2, '#ffd23a') + dot(16, 6, 3.200, '#e89a18') + dot(16, 6, 2, '#ffd23a') + dot(12, 4, 3.300, '#e89a18') + dot(12, 4, 2.100, '#ffd23a') + fill('M4.500 8h15l-2 14.500h-11z', '#fffaf0') + fill('M5.100 11.500h13.800l-1 7.500H6.100z', '#1f8f96') + dot(12, 15.200, 2.600, '#ffd23a'),
  capcap: () => fill('M2.500 9c0-4 5-5.500 9.500-5.500S21.500 5 21.500 9L18.500 12.500h-13z', '#fff3df') + box(5, 12, 14, 4, 0.5, '#2c4a86') + fill('M5 16h14c1.500 1 1.500 3.500.5 4-4-2-11-2-15 0-1-.5-1-3 .5-4z', '#14141a') + line('M5 16.300h14', 1, '#f2c23a') + dot(12, 11.500, 2.300, '#f2c23a'),
  scarftwo: () => stripes('M3 5c2 5 16 5 18 0', 4.600, '#d8352e', '#fff3df') + stripes('M6 8.500V20', 4.600, '#d8352e', '#fff3df') + stripes('M18 8.500V20', 4.600, '#d8352e', '#fff3df') + fill('M12 17.500s-3-2-3-4a1.600 1.600 0 0 1 3-.8 1.600 1.600 0 0 1 3 .8c0 2-3 4-3 4z', '#ff6a92'),
  cuecase: () => turn(40, box(9.300, 0.500, 5.400, 23, 2.600, '#4a4a56') + box(9.300, 0.500, 5.400, 3, 1.500, '#e0a83a') + box(9.300, 20.500, 5.400, 3, 1.500, '#e0a83a') + dot(12, 9.500, 4, '#e0322e')) + '<g transform="translate(6.700 4) scale(.62)"><path d="' + STAR + '" fill="#ffd23a"/></g>',
  bell: () => fill('M12 5L4.500 1.500v6zM12 5l7.500-3.500v6z', '#ff5a8a') + fill('M12 5c4 0 5 3.500 5.300 7.500l2.200 4.500H4.500l2.200-4.500C7 8.500 8 5 12 5z', '#f2c23a') + line('M9.500 9c-.6 1.500-.7 3-.8 4.500', 1.200, '#fff3c0') + dot(12, 19, 2.200, '#c98a1c'),
  blanket: () => box(3, 3, 18, 15, 2, '#2f8f9a') + box(3, 8, 18, 3, 0, '#f0a05a') + box(8, 3, 2.500, 15, 0, '#fff3df') + box(15, 3, 2.500, 15, 0, '#fff3df') + line('M5 19v2.500M8.500 19v2.500M12 19v2.500M15.500 19v2.500M19 19v2.500', 1.300, '#fff3df'),
  crown: () => fill('M3 19V7l4.500 5L12 4l4.500 8L21 7v12z', '#ffd23a') + box(3, 16, 18, 4, 0.6, '#e0408a') + dot(3, 6.500, 1.700, '#e0408a') + dot(12, 3.500, 1.700, '#e0408a') + dot(21, 6.500, 1.700, '#e0408a'),
  pencil: () => flatPencil('#f6b81e', 45),
  treats: () => turn(-30, dot(5, 9.500, 3.200, '#fff0cc') + dot(5, 14.500, 3.200, '#fff0cc') + dot(19, 9.500, 3.200, '#fff0cc') + dot(19, 14.500, 3.200, '#fff0cc') + box(5, 9.200, 14, 5.600, 1, '#fff0cc') + line('M9.500 12h5', 1.200, '#d8a860')),
  notebook: () => box(4.500, 4, 12, 17, 1.200, '#d0242e') + box(7, 8, 7, 4, 0.5, '#fff3df') + line('M6.500 2.500v3M9.200 2.500v3M11.900 2.500v3M14.500 2.500v3', 1.200, '#d8dde2') + line('M20 5v12', 2, '#fff3df') + line('M20 18.500v1.500', 1.200, '#c8ced4'),
  flower: () => line('M12 11c.5 4 0 8-1 11.500', 1.700, '#4fae3a') + fill('M12 18c1-3 4-4 6.500-3.500C18 17.500 15 19 12 18z', '#5fbf4a') + [0, 45, 90, 135].map(a => '<ellipse cx="12" cy="8" rx="2.200" ry="7" fill="#fffaf0" transform="rotate(' + a + ' 12 8)"/>').join('') + dot(12, 8, 2.700, '#ffc22e'),
  flatcap: () => fill('M2.500 12.500C3 6 8 4 12.500 4.500S21 8 21 12.500z', '#9aab58') + line('M11.500 4.500C9.500 7 9 10 9 12.500M13 4.500c2 2.500 2.500 5 2.500 8', 0.8, '#5f6d36') + fill('M1.500 13c5-2.500 15-2.500 19.500-.5l1.500 3c-6-1.500-14-1.500-20 1z', '#6f7f3e') + dot(12.300, 4.300, 1.100, '#5f6d36'),
  bandshirt: () => fill('M8 3l-6 3.500 2 5 3-1V21h10V10.500l3 1 2-5L16 3c-1.500 2.200-6.500 2.200-8 0z', '#3a3a46') + line('M8.500 9.500l5 3', 1.300, '#ff4f9a') + line('M8.500 12.500l4 1.500', 1.300, '#3fd0e0') + '<g transform="translate(8.200 8.700) scale(.47)"><path d="' + STAR + '" fill="#ffd23a"/></g>',
  wrongdart: () => flatDart('#2f8af0', 215),
  hivis: () => fill('M5 2.500h4l3 5 3-5h4V9l1.500 1.500V21.500h-17V10.500L5 9z', '#d8ff2e') + line('M12 7.500v14', 1.200, '#ff7a1e') + box(3.500, 12, 17, 2.400, 0, '#f4f6f8') + box(3.500, 16.800, 17, 2.400, 0, '#f4f6f8') + line('M7 2.500v9.500M17 2.500v9.500', 1.800, '#f4f6f8'),
  sketch: () => box(2, 4.500, 16, 16.500, 1, '#5a4434') + box(3.300, 6, 13.400, 13.700, 0.4, '#fffaf0') + line('M4.500 3v3M7.500 3v3M10.500 3v3M13.500 3v3', 1.100, '#d8dde2') + fill('M6 10h4.500l-.6 6H6.600z', '#f0b040') + '<circle cx="13.200" cy="12" r="1.700" fill="none" stroke="#24407a" stroke-width=".9"/>' + '<g transform="translate(9 5.500) scale(.75)">' + flatPencil('#e0322e', 35) + '</g>',
  coinroll: () => turn(-35, box(2, 7.500, 20, 9, 1, '#f2c23a') + box(5, 7, 14, 10, 0.6, '#f07a2a') + box(10, 7, 4, 10, 0, '#fff3df')) + dot(18, 18, 4, '#ffd23a') + '<circle cx="18" cy="18" r="2.500" fill="none" stroke="#c98a1c" stroke-width=".9"/>',
  map: () => fill('M2 5l6.500-2v16L2 21z', '#9fd06a') + fill('M8.500 3L15.500 5v16l-7-2z', '#f6e6b0') + fill('M15.500 5L22 3v16l-6.500 2z', '#9fd06a') + fill('M2 13l6.500-2.500v5L2 17.500z', '#5fb0e0') + line('M5 17.500l5-5 4 2 3.500-4', 1.200, '#e0322e') + fill('M17.800 11.500s-3-2.800-3-5a3 3 0 0 1 6 0c0 2.200-3 5-3 5z', '#e0322e') + dot(17.800, 6.500, 1.100, '#fff3df'),
  bigscarf: () => line('M3.500 4.500c3 5 14 5 17 0', 4.800, '#e02a7a') + line('M8 8.500c1.500 4-2 7-.5 11', 5, '#e02a7a') + line('M15.500 8.500c-1 3 1 4.500 0 7', 4.600, '#ff7ab0') + line('M6 13.500l4.500 1M6 17l4 .8M13.800 12.500l4 .4', 1.100, '#ffd23a') + line('M6 21v1.500M8 21.200v1.500M10 21v1.500M14 18v1.500M16 18.200v1.500', 1, '#ffd23a'),
  scratch: () => turn(-10, box(2, 5, 20, 14, 1.400, '#2fa04a') + box(3.500, 6.500, 17, 3.800, 0.6, '#ffd23a') + box(3.500, 11.500, 5, 6, 0.6, '#fffaf0') + box(9.500, 11.500, 5, 6, 0.6, '#fffaf0') + box(15.500, 11.500, 5, 6, 0.6, '#c4cad2') + dot(6, 14.500, 1.500, '#2fa04a') + dot(12, 14.500, 1.500, '#2fa04a') + line('M16.500 16l3-3.500', 0.900, '#8a9298')),
  rainhat: () => fill('M6 14C6 7 8.500 3.500 12 3.500S18 7 18 14z', '#ff8fb0') + fill('M1.500 18c1.500-3.500 6-5 10.500-5s9 1.500 10.500 5c-6-1.800-15-1.800-21 0z', '#f0709a') + line('M6.200 13.300c4-.9 7.600-.9 11.600 0', 1.600, '#fffaf0') + dot(9.500, 9.500, 1, '#fffaf0') + dot(14.200, 8, 1, '#fffaf0') + dot(12, 5.800, 0.9, '#fffaf0') + line('M4 21v1.500M12 19.500V21M20 21v1.500', 1.300, '#8fd0f0'),
  backpack: () => line('M9 4.500a3 3 0 0 1 6 0', 1.600, '#6a5d44') + box(4.500, 4.500, 15, 17, 3.500, '#b8a67e') + box(4.500, 4.500, 15, 6.500, 3, '#94845f') + box(7, 13.500, 10, 6.500, 1.200, '#94845f') + line('M9.500 9v4M14.500 9v4', 1.300, '#4a3a2a'),
  slip: () => box(5, 1.500, 13, 20.500, 0.8, '#fffaf0') + box(5, 1.500, 13, 5, 0.8, '#2f8a4a') + line('M7.500 9.500h8M7.500 12.500h8M7.500 15.500h4', 1.200, '#8a7a70') + line('M9.500 17.500l2.500 2.500 6.500-7', 2, '#e0322e') + line('M7.500 4h5', 1.200, '#fffaf0'),
  clipboard: () => box(3, 3.500, 13, 18.500, 1.400, '#a8652e') + box(4.500, 6, 10, 14.500, 0.4, '#fffaf0') + box(6.500, 2, 6, 3.500, 1, '#d0d6dc') + line('M6.500 9.500h5M6.500 12.500h4M6.500 15.500h3', 1.200, '#8a7a70') + turn(25, box(16.200, 10, 3, 10.500, 1.300, '#4a4a56') + box(16, 10, 3.400, 1.800, 0.4, '#ff5a9a') + dot(17.700, 7, 3.300, '#d8dee6') + line('M15.500 7h4.400M17.700 4.800v4.400', 0.7, '#6a727c')),
};

/* ================================================================ who they are. [the number people.js draws them from, what they always wear].
   `known` is the finer brush people.js keeps for the regulars. Nobody here wears a gift's top (14 to 20) or a regular's (32 to 34). */
const her = (o) => ({ her: 1, skin: 1, ...o }), him = (o) => ({ skin: 1, ...o });
const P = (name, look, body, skin, hair, hairColor, outfit, shirt, pants, known, more) => ({ name, look, wear: { body, skin, hair, hairColor, outfit, shirt, pants, face: known.beard != null ? 'beard' : 'clean', glasses: false, known, ...more } });
const CAST = {
  bullseye: { name: 'Fenwick "Bullseye" Pratt', props: ['dart'], people: [P('Fenwick', 52011, 'slim', 0xf2c9a1, 20, 0x9a4a22, 10, 0x1f6b4a, 0x2a2a30, him({ beard: 2, brow: 2 }))] },
  agnes: { name: 'Agnes Moon', props: ['paperback'], people: [P('Agnes', 30417, 'slim', 0x8f5b3a, 22, 0xd6d2ca, 21, 0x8a2f4a, 0x4a3a44, her({ specs: 4, frame: 0xe0b040, skin: 3, ear: 7, earC: 0xf4ead8, bottom: 3 }))] },
  coby: { name: '"Coins" Coby', props: ['coins'], people: [P('Coby', 41903, 'medium', 0xf0c4a8, 33, 0x6f4526, 23, 0x4a74ad, 0x3a3f47, him({ brow: 0, under: 0xf0b428 }), { shoe: 3, shoeColor: 0xc23b3b })] },
  bram: { name: 'Captain Bram', props: ['capcap'], people: [P('Bram', 77310, 'heavy', 0xc48a5e, 24, 0x9a9a9e, 21, 0xe9dfc4, 0x24304e, him({ beard: 7, brow: 4, skin: 3 }), { shoe: 1, shoeColor: 0x2a2422 })] },
  pipwren: { name: 'Pip and Wren', props: ['scarftwo'], people: [P('Pip', 18841, 'slim', 0xc48a5e, 6, 0x1c1512, 7, 0x2f6f52, 0x5b4a36, him({ brow: 0 })), P('Wren', 26555, 'slim', 0xf6d7b8, 19, 0xc8602a, 22, 0xf2cf6a, 0x4a74ad, her({ skin: 2, legs: 0x4a74ad, tie: 0xc8602a }), { shoe: 1, shoeColor: 0x8a4a2a })] },
  eddie: { name: 'Slow Eddie Marsh', props: ['cuecase'], people: [P('Eddie', 60177, 'slim', 0x7a4b2e, 16, 0x3a3a3e, 13, 0x6a2430, 0x26262c, him({ beard: 4, specs: 2, frame: 0x1c1a1e, under: 0x1c1c20 }), { shoe: 2, shoeColor: 0x1a1a1a })] },
  goldie: { name: 'Goldie Bell', props: ['bell'], people: [P('Goldie', 35522, 'heavy', 0xf0c4a8, 5, 0xe0a848, 13, 0x1f6f5a, 0x2a2430, her({ lips: 0xd02a4a, skin: 6, ear: 6, earC: 0xf2c23a, under: 0xfff3df }), { shoe: 2, shoeColor: 0x1f3f3a })] },
  pillow: { name: 'Mr. Pillow', props: ['blanket'], people: [P('Walter', 90433, 'heavy', 0xf6d7b8, 24, 0xe8e4da, 7, 0x5a6a86, 0x6a5a48, him({ specs: 1, frame: 0x5a3218, skin: 3, brow: 4, eyes: 1 }), { shoe: 2, shoeColor: 0x6a3a22 })] },
  bea: { name: 'Birthday Bea', props: ['crown'], people: [P('Bea', 12874, 'medium', 0xc48a5e, 8, 0x2b1d14, 9, 0xe83f8a, 0xe83f8a, her({ lips: 0xc02a5a, skin: 6, ear: 6, earC: 0xf2c23a, tie: 0xf2c23a }), { shoe: 2, shoeColor: 0xf2c23a }),
    P('a friend', 47119, 'broad', 0x8f5b3a, 4, 0x15120f, 1, 0x3fb0a8, 0x30384a, him({ beard: 1 })), P('a friend', 83207, 'slim', 0xf6d7b8, 1, 0xa8432a, 31, 0xf07a4a, 0xf07a4a, her({ lips: 0xb8404a, skin: 2 })), P('a friend', 29963, 'medium', 0xe6b48c, 9, 0x15120f, 10, 0x9ad04a, 0x3a3a3a, him({ specs: 0, frame: 0x1c1a1e })), P('a friend', 64518, 'heavy', 0x5f3a26, 28, 0x241812, 9, 0x8a5ae0, 0x8a5ae0, her({ lips: 0x9a3a4a, ear: 6, earC: 0xf2c23a }))] },
  quentin: { name: 'Quentin Sharp', props: ['pencil'], people: [P('Quentin', 55290, 'slim', 0x5f3a26, 10, 0x15120f, 28, 0xf4f0e4, 0x3a3f58, him({ specs: 1, frame: 0xe8c050, under: 0x3a2f7a, brow: 1 }), { shoe: 2, shoeColor: 0x3a2418 })] },
  joan: { name: 'Biscuit Joan', props: ['treats'], people: [P('Joan', 71662, 'broad', 0xf2c9a1, 29, 0x9a968e, 5, 0x4f8a5a, 0x6a4a34, her({ skin: 3, tie: 0xfff3df, ear: -1 }), { capColor: 0xd8453a, shoe: 1, shoeColor: 0x4a6a3a })] },
  lucien: { name: 'Lucien Vane', props: ['notebook'], people: [P('Lucien', 38046, 'slim', 0xf6d7b8, 9, 0xd2d0cc, 21, 0x1e1e24, 0x1e1e24, him({ beard: 8, brow: 1, whisk: 0x3a3a40 }), { shoe: 2, shoeColor: 0x8a1a22 })] },
  tessmilo: { name: 'Tess and Milo', props: ['flower'], holds: 1, people: [P('Tess', 22731, 'medium', 0x7a4b2e, 2, 0x1c1512, 31, 0xf0644a, 0xf0644a, her({ lips: 0xc03a48, ear: 7, earC: 0xf4ead8, tie: 0xffd23a }), { shoe: 2, shoeColor: 0xf4ead8 }), P('Milo', 19385, 'slim', 0xf6d7b8, 0, 0xd8b060, 1, 0x8fc4e8, 0x2c3a55, him({ skin: 2, brow: 0 }), { shoe: 2, shoeColor: 0x6a3a22 })] },
  alfreg: { name: 'Alf and Reg', props: ['flatcap'], people: [P('Alf', 44861, 'slim', 0xf2c9a1, 13, 0xe4e0d8, 7, 0xc8362e, 0x5a4a3a, him({ beard: 4, skin: 3, brow: 4 }), { capColor: 0x7f8f4a, shoe: 2, shoeColor: 0x5a3622 }), P('Reg', 93517, 'heavy', 0x7a4b2e, 13, 0xb4aea4, 7, 0x2f62b8, 0x5a4a3a, him({ beard: 1, skin: 3, brow: 4 }), { capColor: 0x7f8f4a, shoe: 2, shoeColor: 0x5a3622 })] },
  roxy: { name: 'Roxy Lane', props: ['bandshirt'], people: [P('Roxy', 80254, 'medium', 0xf0c4a8, 21, 0xe0308a, 0, 0x24242c, 0x1c1c22, her({ lips: 0x8a2a5a, skin: 6, ear: 6, earC: 0xe8e4dc }), { sleeves: false, shoe: 1, shoeColor: 0x2a2422 })] },
  wendy: { name: 'Wide Wendy', props: ['wrongdart'], people: [P('Wendy', 15098, 'broad', 0xa86f48, 30, 0x2b1d14, 3, 0xf08a2e, 0x3f68a8, her({ skin: 2, under: 0xfff3df }), { capColor: 0x2fb0b8, shoe: 0, shoeColor: 0xe8e4dc })] },
  dev: { name: 'Dev Okoro', props: ['hivis'], people: [P('Dev', 67723, 'broad', 0x5f3a26, 4, 0x15120f, 2, 0x4a5260, 0x2c3440, him({ beard: 1 }), { shoe: 1, shoeColor: 0xb8803a })] },
  inky: { name: 'Inky Lowe', props: ['sketch'], people: [P('Inky', 24609, 'slim', 0xe6b48c, 7, 0x2f78d8, 22, 0xf0ece0, 0x3a3f4a, her({ legs: 0x3a3f4a, skin: 5 }), { shoe: 3, shoeColor: 0x2a2a2c })] },
  tilt: { name: 'Tilt Tanaka', props: ['coinroll'], people: [P('Tilt', 58392, 'slim', 0xf0c4a8, 18, 0x15120f, 30, 0xe0402e, 0x26262c, him({ under: 0xfff3df, tie: 0xe0402e, brow: 0 }), { shoe: 3, shoeColor: 0xe0402e })] },
  gus: { name: 'Gus from Away', props: ['map', 'camera'], people: [P('Gus', 36270, 'heavy', 0xf0b496, 23, 0x8a5a30, 29, 0x3fb8d8, 0xc8b080, him({ beard: 4, bottom: 2 }), { capColor: 0xe8d8a8, shoe: 0, shoeColor: 0xe8e4dc })] },
  viv: { name: 'Big Voice Viv', props: ['bigscarf'], people: [P('Viv', 49538, 'heavy', 0x7a4b2e, 10, 0x9a4a22, 9, 0x2a3aa8, 0x2a3aa8, her({ lips: 0xd02a4a, skin: 6, ear: 6, earC: 0xf2c23a, tie: 0xf2c23a }), { shoe: 2, shoeColor: 0xf2c23a })] },
  len: { name: 'Lucky Len', props: ['scratch'], people: [P('Len', 87401, 'medium', 0xd9a47a, 3, 0x87868a, 27, 0x3f9a4a, 0x5b4a36, him({ skin: 7, brow: 4 }), { capColor: 0xf0c030, shoe: 0, shoeColor: 0x4f8a6a })] },
  mabel: { name: 'Mabel Rainey', props: ['rainhat'], people: [P('Mabel', 31186, 'slim', 0xf2c9a1, 7, 0xe4e0d8, 24, 0x8a9ac0, 0x4a4a66, her({ skin: 3, tie: 0xff8fb0, boots: 0xff8fb0, ear: -1, eyes: 0 }))] },
  newface: { name: 'The New Face', props: ['backpack'], people: [P('New Face', 20644, 'medium', 0xd9a47a, 0, 0x4a2e1c, 11, 0x8a9aa8, 0x3f5878, him({ brow: 0, bottom: 1 }), { shoe: 0, shoeColor: 0xe8e4dc })] },
  jordan: { name: 'Jordan', props: ['slip', 'luckyscarf'], people: [P('Jordan', 73840, 'medium', 0xf0c4a8, 34, 0x33211a, 6, 0x24407a, 0x3a3f47, him({ beard: 0, specs: 0, frame: 0x14121a, under: 0xff8a1e, brow: 2 }), { shoe: 0, shoeColor: 0xff8a1e })] },
  ellie: { name: 'Ellie', props: ['clipboard', 'mic'], people: [P('Ellie', 28977, 'slim', 0xf6d7b8, 17, 0xf4cc62, 13, 0xe8568e, 0x3f68a8, her({ lips: 0xd0506a, skin: 6, under: 0xfffaf0, bottom: 1, ear: 7, earC: 0xf2c23a, eyes: 3 }), { iris: 0x2f86d6, shoe: 0, shoeColor: 0xe8e4dc })] },
};
export const CAST_IDS = Object.keys(CAST);
/* one short line about each, for a tap on their name */
const ABOUT = {
  bullseye: 'Never misses. Says the board owes him.', agnes: 'One drink a chapter. She reads fast.', coby: 'Pockets full of quarters. All for the jukebox.', bram: 'Went to sea once. Never stops talking about it.',
  pipwren: 'One plate. Two forks. One scarf.', eddie: 'Says he hardly ever plays. Don\'t bet him.', goldie: 'Rings her bell and buys for her whole table.', pillow: 'Has a drink. Has a nap. Tips well for the quiet.',
  bea: 'It\'s always her birthday. Nobody\'s checked.', quentin: 'Comes for Trivia. Early, with a sharp pencil.', joan: 'Here to see the dog. Always has a treat.', lucien: 'Writes about bars. Orders the hard one.',
  tessmilo: 'First date. They keep ordering the same thing.', alfreg: 'Best friends. Haven\'t agreed since school.', roxy: 'Knows every word. Sings the loudest.', wendy: 'Great arm. No aim at all.',
  dev: 'Just off a late shift. Wants a seat and some peace.', inky: 'Draws everyone who sits still. Tips you a sketch.', tilt: 'Holds the high score. Won\'t let you forget it.', gus: 'Has a map. Still lost.',
  viv: 'Big voice. Bigger scarf. Never needs the mic.', len: 'His luck turns tonight. He says it every night.', mabel: 'Loves the rain. Dressed for it on dry nights too.', newface: 'New in town. Likes it here already.',
  jordan: 'Has a good feeling about this one. He always does.', ellie: 'Asks the questions. Knows all the answers.',
};
/* the prop alone, as a batch in metres: person `i` of them, for a thing cut to their own chest */
function build(name, wear, i) { const B = new Prop(400), D = PROP[name]; B.as(PLAIN).push(0, 0, 0, 0, 0, 0, U); D.make(B, chestOf(wear), i); B.pop(); return B; }
/* who has a thing in their free hand, so never a glass there too */
export const HAND = new Set(CAST_IDS.filter(id => CAST[id].props.some(p => PROP[p].on === 'hand')));
const kept = new Map();
export function castOf(id) {
  if (!Object.hasOwn(CAST, id)) return null; if (kept.has(id)) return kept.get(id); const c = CAST[id], one = c.people[0];
  const out = { id, name: c.name, look: one.look, wear: one.wear, people: c.people, props: c.props, holds: c.holds || 0, build: (k = 0, i = c.holds || 0) => build(c.props[k], c.people[i].wear, i), about: ABOUT[id], icon: '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[c.props[0]]() + '</svg>' };
  kept.set(id, out); return out;
}

/* ================================================================ what a body can do. Each is given the skeleton once the everyday pose
   is set (people.js `rig`), and gives back a face: eyes 0 open 1 heavy 2 shut 3 happy, mouth 0 to 5, lift. Every one loops. A hand goes where
   it is sent (`reach`): in the chest's space, the head's, or the floor's (`root`), in units. `tool` puts the thing they use where it is used. */
const HAPPY = { eyes: 3, mouth: 1, lift: 0.7 }, now = { rig: null, tool: null }, spot = new THREE.Object3D();
const tool = (name, bone, x, y, z, rx = 0, ry = 0, rz = 0) => { now.tool = name; now.bone = bone; spot.position.set(x * U, y * U, z * U); spot.rotation.set(rx, ry, rz); spot.scale.setScalar(1); };
/* a way through some spots: [when, x, y, z], when from 0 to 1 */
const along = (c, K) => { let i = 1; while (i < K.length - 1 && c > K[i][0]) i++; const a = K[i - 1], b = K[i], k = ease((c - a[0]) / (b[0] - a[0])); return [1, 2, 3].map(j => mix(a[j], b[j], k)); };
const beat = (t, s, o) => (t / s + ((o.look || 0) % 97) / 97) % 1, sat = (R) => R.hips.position.y > 0.78, belly = (o) => (WEIGHT[o.body] > 0.6 ? 4 : 0), tipsy = (o) => clamp(((o.drunk || 0) - 0.3) / 0.5);
const step = (R, back) => { if (sat(R)) return; for (const S of [R.L, R.Rt]) { S.thigh.rotation.x = -S.s * back; S.knee.rotation.x = 0.1 + (S.s < 0 ? back * 0.5 : 0.05); S.ankle.rotation.x = S.s < 0 ? back * 0.3 : -0.1; } };
const wipe = (R, t, o) => {
  const a = t * 4.2, far = Math.sin(t * 0.7) * 5, x = 6 + Math.cos(a) * 5 + far, z = 27 + Math.sin(a) * 4 + belly(o) * 0.5;
  R.spine.rotation.x = 0.52; R.spine.rotation.y = far * 0.02; R.neck.rotation.x = 0.1; R.head.rotation.set(0.12, far * 0.03, 0); step(R, 0.16);
  R.reach(R.L, R.root, -10, 43.5, 23, 1); R.reach(R.Rt, R.root, x, 44, z, 1); tool('cloth', R.root, x, 41.2, z + 1, 0, a * 0.12, 0); return { eyes: 0, mouth: 0, lift: 0.1, hold: 2 };
};
export const POSE = {
  /* aim, a small draw back, away it goes, and the hand stays out after it. With a few in them it goes wide, and they love it */
  throw(R, t, o) {
    const c = beat(t, 3, o), d = tipsy(o), w = Math.sin(t * 2.3) * d, q = along(c, [[0, 9, 14, 12], [0.14, 7.5, 31, 11], [0.44, 7.5, 31, 11], [0.52, 9, 32, 3], [0.58, 7, 32, 21], [0.74, 5, 20, 21], [1, 9, 14, 12]]), aim = c > 0.12 && c < 0.56 ? 1 : 0, pump = aim && c < 0.44 ? Math.sin(c * 58) * 0.9 : 0;
    q[0] += w * 4 * aim + (c > 0.52 && c < 0.8 ? d * 7 : 0); q[2] += pump; step(R, 0.22); R.spine.rotation.x = 0.08 + (c > 0.52 && c < 0.76 ? 0.12 : 0); R.spine.rotation.y = -0.16; R.spine.rotation.z += w * 0.1; R.head.rotation.set(-0.02, 0.14 + w * 0.1, -0.08 * aim);
    R.reach(R.Rt, R.chest, q[0], q[1], q[2], 1); R.reach(R.L, R.chest, -8, 9, 11, 0.8);
    /* the dart: in the fingers, then across the room, then the next one */
    const f = (c - 0.575) / 0.1; if (f < 0) tool('dart', R.chest, q[0] - 1, q[1] + 1.6, q[2] + 2, c < 0.12 ? 0.7 * (1 - c / 0.12) : -0.06); else if (f < 1) { tool('dart', R.chest, q[0] + f * d * 34, 33 + Math.sin(f * PI) * 5 - f * f * 6, 23 + f * 82, -0.12 + f * 0.3, f * d * 0.4); }
    return d > 0.3 && c > 0.62 ? { eyes: 3, mouth: 2, lift: 1, holdR: 0 } : c > 0.62 && c < 0.85 ? { eyes: 3, mouth: 1, lift: 0.8, holdR: 0 } : { eyes: 0, mouth: 0, lift: -0.2, holdR: f < 0 ? 1 : 2 };
  },
  /* down over the table: three slow strokes, and through the ball */
  cue(R, t, o) {
    const c = beat(t, 4.6, o), s = c < 0.66 ? Math.sin(c / 0.66 * PI * 6 - Q) * 2.6 - 2 : c < 0.72 ? mix(-4.6, 9, ease((c - 0.66) / 0.06)) : c < 0.88 ? 9 : mix(9, -4.6, ease((c - 0.88) / 0.12)), w = Math.sin(t * 2.1) * tipsy(o) * 2, up = c > 0.72 && c < 0.88 ? 1 : 0;
    R.hips.position.z -= 0.1; R.hips.position.y -= 0.03; R.hips.rotation.y = -0.25; R.spine.rotation.set(1.0, 0.2, w * 0.03); R.neck.rotation.x = -0.45; R.head.rotation.set(-0.35, 0.05, 0.06); step(R, 0.34); R.root.updateMatrixWorld(true);
    R.reach(R.L, R.root, -1 + w * 0.3, 44.5, 34, 1); R.reach(R.Rt, R.root, 6 - w * 0.4, 48.5, 2 + s, 1); const dy = Math.atan2(-7, 32), dx = Math.atan2(3.4, 32); tool('cue', R.root, 2.6, 46.6, 18 + s, dx, dy);
    return up ? { eyes: 0, mouth: 1, lift: 0.9, holdR: 1 } : { eyes: 0, mouth: 0, lift: -0.3, holdR: 1 };
  },
  /* one glass, kept level whatever the legs do: the renderer puts the drink in this hand (`carry: ['lager']`) */
  carry(R, t, o) { const w = Math.sin(t * 2) * tipsy(o); R.reach(R.Rt, R.chest, 9 + w * 2, 12 + w, 14 + belly(o), 1); R.head.rotation.x += 0.08; return { eyes: 0, mouth: 1, lift: 0.2, holdR: 1 }; },
  plate(R, t, o) { const w = Math.sin(t * 2) * tipsy(o), z = 14 + belly(o); R.reach(R.Rt, R.chest, 9, 14 + w, z, 1); R.Rt.palm.rotation.y = 1.35; tool('plate', R.chest, 8.4, 15.6 + w, z + 2.5, 0, 0, w * 0.12); return { eyes: 0, mouth: 1, lift: 0.4, holdR: 2 }; },
  /* asleep where they sit. The head sinks, comes up a little, and sinks again */
  nap(R, t, o) {
    const c = beat(t, 7, o), sink = c < 0.82 ? ease(c / 0.82) : 1 - ease((c - 0.82) / 0.18), b = Math.sin(t * 1.25); R.spine.rotation.x = 0.1 + b * 0.02 + sink * 0.06; R.chest.scale.set(1 + b * 0.012, 1 + b * 0.022, 1 + b * 0.03);
    R.neck.rotation.x = 0.1 + sink * 0.34; R.head.rotation.set(0.12, 0.1, 0.12 + sink * 0.16); const z = 8.5 + belly(o); R.reach(R.L, R.chest, 3.5, 9 + b * 0.3, z, 1); R.reach(R.Rt, R.chest, -2.5, 10.5 + b * 0.3, z + 1, 1);
    return { eyes: 2, mouth: b > 0.3 ? 5 : 0, lift: -0.2 };
  },
  /* a book up in both hands, and every so often a page */
  read(R, t, o) {
    const c = beat(t, 6.5, o), k = c > 0.84 ? (c - 0.84) / 0.16 : -1, z = 15 + belly(o), y = 14.5, f = k < 0 ? 0 : Math.sin(k * PI); R.spine.rotation.x = 0.05; R.neck.rotation.x = 0.14; R.head.rotation.set(0.2, Math.sin(t * 0.9) * 0.1, 0);
    R.reach(R.L, R.chest, -7, y, z, 1); R.reach(R.Rt, R.chest, k < 0 ? 7 : mix(7, -3, f), y + f * 4, z + f * -2, 1); tool('book', R.chest, 0, y + 1, z + 2, -2.3); return { eyes: c > 0.5 && c < 0.7 ? 3 : 0, mouth: c > 0.45 && c < 0.75 ? 1 : 0, lift: 0.1, holdR: k < 0 ? 1 : 0 };
  },
  cheer(R, t, o) {
    const b = Math.abs(Math.sin(t * 6.2)), s = Math.sin(t * 6.2), up = sat(R) ? 0.03 : 0.075; R.hips.position.y += b * up; if (!sat(R)) for (const S of [R.L, R.Rt]) { S.thigh.rotation.x = -0.28 * (1 - b); S.knee.rotation.x = 0.5 * (1 - b); S.ankle.rotation.x = 0.3 * b - 0.2 * (1 - b); }
    R.spine.rotation.x = -0.06; R.spine.rotation.z += s * 0.05; R.head.rotation.set(-0.16, 0, s * 0.08); for (const S of [R.L, R.Rt]) R.reach(S, R.chest, S.s * (20 - b * 2), 37 + b * 2, 4, 1); return { eyes: 3, mouth: 2, lift: 1, hold: 2 };
  },
  /* so close. Head in both hands, a slow shake of it, never for long */
  groan(R, t) { const s = Math.sin(t * 1.9); R.spine.rotation.x = 0.24; R.neck.rotation.x = 0.2; R.head.rotation.set(0.06, s * 0.2, s * 0.05); for (const S of [R.L, R.Rt]) { R.reach(S, R.head, S.s * 14, 13.5, 4.5, 1); S.palm.rotation.y = -S.s * 0.6; } return { eyes: 2, mouth: 3, lift: 0.9, hold: 2 }; },
  sing(R, t, o) {
    const s = Math.sin(t * 1.5), n = Math.sin(t * 3.1), w = tipsy(o); R.spine.rotation.x = -0.08; R.spine.rotation.z += s * 0.07 * (1 + w); R.neck.rotation.x = -0.14; R.head.rotation.set(-0.2 - Math.max(0, n) * 0.1, s * 0.16, s * 0.08 * (1 + w));
    R.reach(R.Rt, R.chest, 26, 35 + n * 4, 7 + s * 3, 1); R.reach(R.L, R.chest, 1.5, 15.5, 9.5 + belly(o), 1); return { eyes: n > 0.4 ? 2 : 3, mouth: Math.sin(t * 5.2) > -0.75 ? 2 : 1, lift: 0.9, hold: 2 };
  },
  /* over there. A look along the arm, then round at whoever is listening */
  point(R, t, o) {
    const c = beat(t, 5, o), out = ease(Math.min(c / 0.1, (0.72 - c) / 0.1)), y = 27 + Math.sin(t * 3) * 0.8; R.spine.rotation.y = 0.12 * out; R.head.rotation.set(-0.06, mix(-0.55, 0.35, out), 0);
    R.reach(R.Rt, R.chest, mix(13, 26, out), mix(20, y + 9, out), mix(12, 11, out), 1); return { eyes: out > 0.5 ? 0 : 3, mouth: Math.sin(t * 7) > 0 ? 2 : 1, lift: 0.7, holdR: out > 0.5 ? 0 : 2 };
  },
  /* both hands on the buttons, eyes on the ball, and a nudge with the hip when it goes the wrong way */
  pinball(R, t, o) {
    const c = beat(t, 3.4, o), k = c > 0.7 ? Math.sin((c - 0.7) / 0.3 * TAU) * (1 - c) * 3.4 : 0, ball = Math.sin(t * 2.6) * Math.cos(t * 1.1), tap = [Math.max(0, Math.sin(t * 9)), Math.max(0, Math.sin(t * 7 + 2))];
    R.hips.position.x += k * 0.12; R.hips.rotation.z += k * 0.2; R.spine.rotation.x = 0.2; R.spine.rotation.z = -k * 0.3; R.neck.rotation.x = 0.14; R.head.rotation.set(0.14, ball * 0.28, k * 0.2); step(R, 0.12);
    R.reach(R.L, R.root, -13, 46, 20 + tap[0], 1); R.reach(R.Rt, R.root, 13, 46, 20 + tap[1], 1); return Math.abs(k) > 0.3 ? { eyes: 0, mouth: 2, lift: 1, hold: 1 } : { eyes: 0, mouth: 0, lift: 0.1, hold: 1 };
  },
  sweep: wipe, wipe,
  /* a tower of empties, one hand under it and one up its side, and a look round the edge of it */
  stack(R, t, o) {
    const w = Math.sin(t * 2.4), k = 0.02 + tipsy(o) * 0.08, z = 14 + belly(o); R.spine.rotation.x = -0.08; R.head.rotation.set(-0.02, 0.4, 0.14); R.reach(R.L, R.chest, -2, 4.5, z, 1); R.reach(R.Rt, R.chest, 4.4, 17, z, 1); tool('stack', R.chest, -0.5, 5.6, z + 1.6, 0.03, 0, w * k); return { eyes: 0, mouth: tipsy(o) > 0.3 ? 1 : 0, lift: 0.5, hold: 1 };
  },
};
export const POSE_NAMES = Object.keys(POSE);
/* poses that want both hands, or the hands on the face: what they were holding is put down */
const BOTH = new Set(['cue', 'read', 'groan', 'pinball', 'stack', 'nap', 'sweep', 'wipe', 'sing', 'cheer']);

/* NOBODY SNAPS INTO A POSE. From the pose they were in (the everyday one, or another) into this one, and back out, over a third of a second.
   `s` is what people.js remembers about this person. */
const IN = 0.36, joints = (R) => R.joints || (R.joints = [R.hips, R.spine, R.chest, R.neck, R.head, ...[R.L, R.Rt].flatMap(S => [S.sh, S.up, S.el, S.palm, S.hip, S.thigh, S.knee, S.ankle])]);
const snapPose = (R, to) => { const J = joints(R); to = to || J.map(() => new THREE.Quaternion()); J.forEach((j, i) => to[i].copy(j.quaternion)); to.hipAt = (to.hipAt || new THREE.Vector3()).copy(R.hips.position); return to; };
function strike(R, t, o, s) {
  const want = POSE[o.pose] ? o.pose : null, name = want || (s.pose ? 'out' : null); now.tool = null; if (!name) return null;
  if (name !== s.pose) { s.from = s.was ? s.was.map(q => q.clone()) : snapPose(R); s.from.hipAt = (s.was || s.from).hipAt.clone(); s.pose = name; s.poseT = t; }
  const f = want ? POSE[want](R, t, o) : null, k = ease((t - s.poseT) / IN); s.poseK = want ? k : 1 - k;
  if (k < 1 && s.from) { joints(R).forEach((j, i) => { j.quaternion.copy(s.from[i].clone().slerp(j.quaternion, k)); }); R.hips.position.lerpVectors(s.from.hipAt, R.hips.position.clone(), k); }
  if (!want && k >= 1) { s.pose = s.was = s.from = null; return null; }
  s.was = snapPose(R, s.was); return f;
}
Object.assign(POSES, POSE, { $: strike });

/* ================================================================ drawing them */
const m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4(), va = new THREE.Vector3(), vb = new THREE.Vector3(), vd = new THREE.Vector3(), eu = new THREE.Euler();
const HOLD = [-9, 11.5, 13.5];   // where the free hand holds a thing, in the chest's space
export function createCast(group) {
  let mat = null, used = new Map(); const pool = new Map(), links = new Map();
  const mesh = (key, make) => { const n = used.get(key) || 0, k = key + '#' + n; used.set(key, n + 1); let m = pool.get(k); if (!m) { const twin = pool.get(key + '#0'); mat = mat || painted({ roughness: 0.6 }); m = twin ? new THREE.Mesh(twin.geometry, mat) : make().mesh(mat); m.matrixAutoUpdate = false; m.frustumCulled = false; m.name = 'cast:' + key; group.add(m); pool.set(k, m); } m.visible = true; return m; };
  /* the thing a pose uses is one call however many of them are out: four cues at the pool table are one mesh, drawn four times */
  const tools = new Map(), size4 = new THREE.Matrix4();
  function toolAt(name, at, k) {
    let m = tools.get(name); if (!m) { const B = new Prop(400); B.as(PLAIN).push(0, 0, 0, 0, 0, 0, U); TOOL[name](B); B.pop(); mat = mat || painted({ roughness: 0.6 }); const one = B.mesh(mat); m = new THREE.InstancedMesh(one.geometry, mat, 16); m.frustumCulled = false; m.name = 'cast:tool:' + name; m.count = 0; group.add(m); tools.set(name, m); }
    if (m.count >= 16) return; m.setMatrixAt(m.count++, size4.makeScale(k, k, k).premultiply(at)); m.visible = m.instanceMatrix.needsUpdate = true;
  }
  const set = (m, mw, a, size) => { m.matrix.copy(mw); if (a) m.matrix.multiply(m4.makeRotationFromEuler(eu.set(a[3], a[4], a[5])).setPosition(a[0] * U, a[1] * U, a[2] * U)); if (size != null) m.matrix.multiply(m5.makeScale(size, size, size)); m.matrixWorldNeedsUpdate = true; };
  /* one person. `put` is render.js putFigure (or people.put with its last argument given). `c` and `i` say who, or null for anybody with a pose */
  function person(put, c, i, key, x, y, yaw, mode, t, sway, look, opts) {
    const who = c && c.people[i], o = { ...opts, ...(who ? { hat: null, bottom: null, sleeves: null, ...who.wear } : null), look }, held = [], busy = BOTH.has(o.pose); let R = null, S = null;
    if (c) c.props.forEach((name, k) => { const D = PROP[name]; if (D.on === 'look' || D.on === 'both') return; if (name !== 'crown' && c.people.length > 1 && i !== c.holds) return; held.push([name, D]); });
    o.act = (rig, tt, oo, s) => {
      R = rig; S = s; let f = null; now.tool = null;
      const hand = held.some(h => h[1].on === 'hand'), mic = held.some(h => h[1].on === 'mic') && !oo.pose && !oo.wave && !(oo.toast > 0) && !(oo.bye > 0);
      /* an arm for what they hold. The other one waves goodbye */
      if (hand) { R.reach(R.L, R.chest, HOLD[0], HOLD[1], HOLD[2] + belly(oo), 1); if (!busy) { R.L.palm.rotation.y = 0.5; R.L.el.rotation.z = 0; } if (oo.bye > 0) { const e = Math.sin(Math.min(1, oo.bye) * PI); R.reach(R.Rt, R.chest, 15 + Math.sin(tt * 7) * 3, 38, 6, e); } }
      if (mic) { const n = Math.sin(tt * 1.3); R.reach(R.Rt, R.chest, 5.5, 20 + n * 0.4, 14, 1); f = { eyes: 0, mouth: Math.sin(tt * 7) > 0 ? 2 : 1, lift: 0.7, holdR: 1 }; }
      if (opts.act) return opts.act(rig, tt, oo, s) || f; if (oo.pose || s.pose) f = strike(rig, tt, oo, s) || f; return hand ? { holdL: 1, ...f } : f;
    };
    const r = put(key, x, y, yaw, mode, t, sway, look, o); if (!R) return r;
    /* two hands wanted: what they held goes down as the pose comes on, and comes up again as it goes off */
    const k = S.poseK || 0; if (busy) S.down = S.down === 2 || k >= 1 ? 2 : 1; else if (S.down && (o.pose ? k >= 1 : k <= 0)) S.down = 0;
    const up = !S.down ? 1 : busy ? (S.down === 2 ? 0 : 1 - k) : o.pose ? k : 1 - k;
    for (const [name, D] of held) {
      const free = D.on === 'hand' || D.on === 'mic'; if (free && up <= 0.01) continue;
      const m = mesh(name + (free ? '' : ':' + c.id + i), () => build(name, who.wear, i)), a = D.at;
      if (D.on === 'head') set(m, R.head.matrixWorld, a); else if (D.on === 'chest') set(m, R.chest.matrixWorld);
      else if (D.on === 'mic') set(m, R.Rt.el.matrixWorld, [0, -12.4, 0.6, 1.9, 0, 0], up);
      else set(m, R.chest.matrixWorld, [HOLD[0] + a[0], HOLD[1] + a[1], HOLD[2] + belly(o) + a[2], a[3], a[4], a[5]], up);
    }
    if (c && PROP[c.props[0]].on === 'both') { const l = links.get(c.id) || links.set(c.id, []).get(c.id); l[i] = [new THREE.Matrix4().copy(R.chest.matrixWorld), who.wear]; }
    /* the thing the pose needs. It leaves the hand as the pose does */
    if (now.tool) { spot.updateMatrix(); (S.toolAt = S.toolAt || new THREE.Matrix4()).multiplyMatrices(now.bone.matrixWorld, spot.matrix); S.tool = now.tool; } else if (o.pose || !(k > 0)) S.tool = null;
    if (S.tool && k > 0.01) toolAt(S.tool, S.toolAt, k);
    return r;
  }
  /* ONE SCARF ROUND TWO NECKS: one mesh, worked out again each frame from where the two of them are. Close, it hangs between them. Too far
     apart to share it, each keeps an end */
  const N = 14, LONG = 1.15;
  function scarf(key, two) {
    let L = pool.get('scarf' + key);
    if (!L) {
      const ends = two.map(e => e && build('scarftwo', e[1], 0)), n = ends.reduce((k, b) => k + b.n, 0) + N * 12, g = new THREE.BufferGeometry(), at = (k, w) => { const a = new THREE.BufferAttribute(new Float32Array(n * w), w); g.setAttribute(k, a); return a.array; }, pos = at('position', 3), nor = at('normal', 3), col = at('color', 3), uv = at('uv', 2); let o = 0;
      for (const b of ends) { col.set(b.C.subarray(0, b.n * 3), o * 3); uv.set(b.U.subarray(0, b.n * 2), o * 2); o += b.n; }
      const A = new THREE.Color(0xd8352e), B = new THREE.Color(CREAM); for (let i = 0; i < N * 12; i++) { const c = ((i / 12) | 0) % 2 ? B : A; col.set([c.r, c.g, c.b], (o + i) * 3); uv.set([-2, 0.5], (o + i) * 2); }
      mat = mat || painted({ roughness: 0.6 }); L = new THREE.Mesh(g, mat); L.frustumCulled = false; L.name = 'cast:scarf'; L.userData = { ends, pos, nor, at: o }; group.add(L); pool.set('scarf' + key, L);
    }
    L.visible = true; const { ends, pos, nor, at } = L.userData; let o = 0;
    ends.forEach((b, e) => { const M = two[e][0]; for (let i = 0; i < b.n; i++, o++) { va.fromArray(b.P, i * 3).applyMatrix4(M).toArray(pos, o * 3); va.fromArray(b.N, i * 3).transformDirection(M).toArray(nor, o * 3); } });
    va.set(0, 21 * U, 0).applyMatrix4(two[0][0]); vb.set(0, 21 * U, 0).applyMatrix4(two[1][0]); vd.subVectors(vb, va).setY(0); const gap = vd.length(); vd.normalize(); va.addScaledVector(vd, 0.2); vb.addScaledVector(vd, -0.2);
    const apart = ease((gap - 1.25) / 0.35), span = Math.max(0, gap - 0.4), sag = Math.min(0.3, Math.sqrt(Math.max(0, LONG * LONG - span * span)) * 0.42), side = [-vd.z, 0, vd.x], P = [];
    for (let i = 0; i <= N; i++) { const u = i / N, near = u < 0.5 ? va : vb, h = u < 0.5 ? u * 2 : (1 - u) * 2, link = [mix(va.x, vb.x, u), mix(va.y, vb.y, u) - Math.sin(u * PI) * sag, mix(va.z, vb.z, u)], hang = [near.x, near.y - h * 0.5, near.z]; P.push(link.map((v, j) => mix(v, hang[j], apart) + side[j] * 0.13 * (1 - apart))); }
    for (let i = 0; i < N; i++) { const a = P[i], b = P[i + 1], w = apart > 0 && i === N / 2 - 1 && apart > 0.5 ? 0 : 0.085, lean = 0.05, q = [[a, -w], [b, -w], [b, w], [a, -w], [b, w], [a, w]].map(([p, v]) => [p[0] + side[0] * v * lean * 10 * (apart > 0.5 ? 2 : 1), p[1] + v, p[2] + side[2] * v * lean * 10 * (apart > 0.5 ? 2 : 1)]);
      [q, [q[0], q[2], q[1], q[3], q[5], q[4]]].forEach((Q2, s) => Q2.forEach((p) => { pos.set(p, o * 3); nor.set([side[0] * (s ? 1 : -1) * -0.6, 0.6, side[2] * (s ? 1 : -1) * -0.6], o * 3); o++; })); }
    for (const k of ['position', 'normal']) L.geometry.attributes[k].needsUpdate = true;
  }
  return {
    begin() { used = new Map(); links.clear(); for (const m of pool.values()) m.visible = false; for (const m of tools.values()) { m.visible = false; m.count = 0; } },
    /* a member of the cast, `i` for which of a pair or a crew. Their own clothes win over anything in `opts`. Null for nobody we know */
    put(put, id, i, key, x, y, yaw, mode, t, sway, opts = {}) { const c = castOf(id); return c && c.people[i] ? person(put, c, i, key, x, y, yaw, mode, t, sway, c.people[i].look, opts) : null; },
    /* anybody at all in a pose, with what the pose needs in their hand */
    posed(put, key, x, y, yaw, mode, t, sway, look, opts = {}) { return person(put, null, 0, key, x, y, yaw, mode, t, sway, look, opts); },
    end() { for (const [k, two] of links) if (two[0] && two[1]) scarf(k, two); else two.forEach((e, i) => { if (e) set(mesh('alone:' + i, () => build('scarftwo', e[1], i)), e[0]); }); },
    /* draw calls this file has added to the frame */
    calls: () => [...pool.values(), ...tools.values()].filter(m => m.visible).length,
    dispose() { for (const m of pool.values()) { group.remove(m); m.geometry.dispose(); } pool.clear(); for (const m of tools.values()) { group.remove(m); m.geometry.dispose(); m.dispose(); } tools.clear(); if (mat) mat.dispose(); mat = null; },
  };
}
