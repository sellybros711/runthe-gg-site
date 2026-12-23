/* Run The Pub: the furniture and the things on the walls, each built the way the real one is.
 *
 * The owner, 2026-12-22: "We need alot more detail and refined furniture and decorations". Every piece here is made on
 * the bench in `props.js` and paints from the sheet in `art.js`. `B` is painted and wooden things, `M` is polished
 * metal, `G` is what glows, and each is one mesh for the whole room however many pieces it holds. A piece stands on
 * its own middle (`go`), keeps the size of its place on the floor, and keeps the heights a guest and a glass use: a
 * seat at 0.5, a table at 0.8, a high top at 1.1. The front of a piece looks south, toward the street. Drawing only. */
import { cellsOf } from './map.js?v=32';
import { Prop, WOOD, PLAIN, CROSS, CLOTH, STONE } from './props.js?v=28';

const TAU = Math.PI * 2, Q = Math.PI / 2, BR = 0xc99a4a, GD = 0xffc83d, STEEL = 0xc7ccd1;
const OAK = 0x6b3f22, WALNUT = 0x5a3420, DARK = 0x3a2114, INK = 0x1c1512, IRON = 0x2c2a2c, CREAM = 0xf0e2c0;

/* the level of the tables being drawn (`CONFIG.upgrade.pieces.tables`), set by whoever builds the decor */
let tableLv = 1;
export const setTableLevel = (lv) => { const was = tableLv; tableLv = Math.max(1, lv | 0); return was; };

/* ---------------------------------------------------------------- a chair, a table's foot, and what sits on a table */
/* A LADDER BACK CHAIR: splayed legs, stretchers, a scooped seat, two slats and a top rail. It faces out of its front */
function chair(p) {
  p.as(CROSS);
  for (const s of [-1, 1]) {
    p.rod([s * 0.185, 0, 0.19], [s * 0.155, 0.45, 0.155], 0.021, DARK, 5);
    p.tube([[s * 0.18, 0, -0.215], [s * 0.16, 0.46, -0.17], [s * 0.165, 0.93, -0.235]], 0.021, DARK, 5);
    p.rod([s * 0.175, 0.2, 0.175], [s * 0.172, 0.2, -0.195], 0.011, DARK, 4);
  }
  p.as(WOOD);
  p.rod([-0.17, 0.27, 0.17], [0.17, 0.27, 0.17], 0.012, DARK, 4);
  p.bx(-0.205, 0.205, 0.445, 0.5, -0.19, 0.205, OAK, { r: 0.022, top: 0x8a5630, t: { top: 'seatwood' } });
  p.bx(-0.19, 0.19, 0.8, 0.92, -0.245, -0.215, OAK, { r: 0.014, under: true });
  p.bx(-0.165, 0.165, 0.62, 0.69, -0.21, -0.19, 0x7d4a28, { r: 0, under: true });
}
const seatAt = (B, x, z, turn) => { B.push(x, 0, z, 0, turn); B.stamp('chair', chair); B.pop(); };
const FACE = { e: Q, w: -Q, n: Math.PI, s: 0 };

/* the post and foot a table stands on. Level 1 is a square post on two crossed planks. A cast foot comes at 4, in brass
   at 5, and a collar at 7 */
function pedestal(B, M, tl, h, tm, wide = 1) {
  if (tl < 4) {
    B.as(WOOD);
    B.push(0, 0, 0, 0, Math.PI / 4); for (const t of [0, Q]) { B.push(0, 0, 0, 0, t); B.bx(-0.3 * wide, 0.3 * wide, t ? 0.055 : 0, t ? 0.1 : 0.06, -0.045, 0.045, DARK, { r: 0.012 }); B.pop(); } B.pop();
    B.as(CROSS).bx(-0.05, 0.05, 0.08, h, -0.05, 0.05, 0x4a2c1a, { r: 0.012 }).as(WOOD);
    if (tl < 2) B.push(0.17, 0, 0.17, 0, 0.6).bx(-0.05, 0.05, 0, 0.018, -0.035, 0.035, 0xd8c8a0, { r: 0 }).pop();   // the folded beer mat that stops it rocking
    return;
  }
  B.as(PLAIN).lathe([[0.075, 0.09], [0.052, 0.14], [0.045, 0.2], [0.06, 0.28], [0.045, 0.35], [0.04, h * 0.72], [0.062, h - 0.1], [0.1, h]], 10, INK);
  const foot = [[0.25 * wide, 0], [0.25 * wide, 0.018], [0.225 * wide, 0.032], [0.13, 0.05], [0.09, 0.09], [0.07, 0.1]];
  if (tl >= 5) M.lathe(foot, 16, tm); else B.lathe(foot, 14, 0x3a3a3e);
  if (tl >= 7) M.lathe([[0.075, h - 0.15], [0.09, h - 0.13], [0.09, h - 0.05], [0.13, h - 0.015], [0.13, h]], 12, tm);
  B.as(WOOD);
}
/* a candle in a dish (level 8), or the salt and pepper before that */
function onTable(B, M, G, tl, tm, h, x, z) {
  if (tl >= 8) {
    M.push(x, h, z).lathe([[0.05, 0], [0.082, 0.014], [0.086, 0.03], [0.04, 0.02], [0.034, 0.045], [0, 0.045]], 12, tm).pop();
    B.as(PLAIN).push(x, h + 0.04, z).lathe([[0.024, 0], [0.024, 0.075], [0.016, 0.082], [0, 0.078]], 7, CREAM).pop().as(WOOD);
    G.push(x, h + 0.118, z).lathe([[0.004, 0], [0.019, 0.02], [0.012, 0.045], [0, 0.075]], 6, 0xffd070).pop();
  } else if (tl >= 2) {
    B.as(PLAIN).push(x, h, z, 0, 0.5);
    B.bx(-0.055, 0.055, 0, 0.015, -0.035, 0.035, 0x2a1a12, { r: 0 });
    for (const [s, c] of [[-1, 0xf4f0e8], [1, 0x3a3230]]) B.push(s * 0.027, 0.015, 0).lathe([[0.018, 0], [0.014, 0.05], [0.016, 0.052, 0xb8bec4], [0.012, 0.068, 0xd8dee2], [0, 0.07, 0xd8dee2]], 6, c).pop();
    B.pop().as(WOOD);
  }
}
/* coasters where a glass is set down */
const coasters = (B, h, list) => list.forEach(([x, z], i) => B.disc(x, h + 0.004, z, 0.068, 0xffffff, i % 2 ? 'coaster2' : 'coaster', 8, 1, 0.4));

function squareTable(B, M, G, tl, tm) {
  const h = 0.8, a = 0.58, worn = tl < 2;
  B.bx(-a, a, 0.748, h, -a, a, worn ? 0x4a3222 : OAK, { r: 0.018, top: worn ? 0x6a4a34 : 0x8a5230, t: { top: worn ? 'topworn' : 'topclean' } });
  if (tl >= 3) B.bx(-a - 0.028, a + 0.028, 0.715, 0.765, -a - 0.028, a + 0.028, 0x2a1810, { r: 0.014 });
  for (const s of [-1, 1]) { B.bx(-0.45, 0.45, 0.655, 0.75, s * 0.45 - 0.016, s * 0.45 + 0.016, DARK, { r: 0 }); B.as(CROSS).bx(s * 0.45 - 0.016, s * 0.45 + 0.016, 0.655, 0.75, -0.45, 0.45, DARK, { r: 0 }).as(WOOD); }
  pedestal(B, M, tl, 0.75, tm, 1.15);
  if (tl >= 6) { const I = tl >= 10 ? M : B, c = tl >= 10 ? tm : 0xd09a58, w = tl >= 10 ? 0.03 : 0.024, q = 0.47; for (const s of [-1, 1]) { I.lay(-q, q, s * q - w / 2, s * q + w / 2, h + 0.003, c); I.lay(s * q - w / 2, s * q + w / 2, -q, q, h + 0.0034, c); } for (const x of [-1, 1]) for (const z of [-1, 1]) I.disc(x * q, h + 0.004, z * q, 0.05, tl >= 10 ? tm : 0x3a2014, null, 4); }
  /* level 7 caps its corners in brass, over the collar on its post: the collar alone is under the top, out of sight */
  if (tl >= 7) for (const x of [-1, 1]) for (const z of [-1, 1]) { const o = a + 0.034, i = a - 0.075; M.bx(...(x > 0 ? [i, o] : [-o, -i]), 0.705, h + 0.008, ...(z > 0 ? [i, o] : [-o, -i]), tm, { r: 0.012 }); }
  if (tl >= 9) { B.as(CLOTH); for (const [z0, z1] of [[-a, 0], [0, a]]) B.mat(-0.15, 0.15, z0, z1, h + 0.006, 'runner', 0x8a2430, true); for (const s of [-1, 1]) { B.push(0, 0, 0, 0, s > 0 ? 0 : Math.PI); B.pic(-0.15, 0.15, 0.7, h + 0.006, a + 0.004, 'runner', 0x8a2430); B.pic(-0.15, 0.15, 0.665, 0.7, a + 0.004, 'fringe'); B.pop(); } B.as(WOOD); }
  if (tl >= 2) coasters(B, h + (tl >= 9 ? 0.006 : 0.001), [[-0.38, 0.05], [0.38, -0.05], [0.05, 0.38], [-0.05, -0.38]]);
  onTable(B, M, G, tl, tm, h + 0.006, 0.02, tl >= 8 ? 0 : -0.03);
}
function roundTable(B, M, G, tl, tm, r, h, worn) {
  const c = worn ? 0x4a3222 : OAK;
  B.lathe([[r - 0.03, h - 0.05], [r - 0.004, h - 0.042], [r, h - 0.025], [r, h - 0.012], [r - 0.012, h]], 16, c);
  B.disc(0, h, 0, r - 0.012, worn ? 0x6a4a34 : 0x8a5230, worn ? 'roundworn' : 'roundclean', 16);
  if (tl >= 3) { B.as(PLAIN); B.lathe([[r - 0.04, h - 0.078], [r + 0.018, h - 0.072], [r + 0.022, h - 0.04], [r, h - 0.034]], 16, 0x2a1810); B.as(WOOD); }
  if (tl >= 7) M.lathe([[r + 0.024, h - 0.07], [r + 0.03, h - 0.055], [r + 0.03, h - 0.04], [r + 0.02, h - 0.03]], 16, tm);   // and a round one gets a brass band
  if (tl >= 6) { const I = tl >= 10 ? M : B; I.ring(0, h + 0.003, 0, r * 0.76, r * 0.76 + (tl >= 10 ? 0.034 : 0.026), tl >= 10 ? tm : 0xd09a58, 16); }
}

/* ---------------------------------------------------------------- the seating */
/* ONE BOOTH BENCH, facing out of its front: a toe kick, a boxed seat, two sprung cushions, a buttoned back under a
   rolled top, and shaped ends. Its outside is panelled, because you see it from behind */
const VINYL = 0x9a2028, VINYL2 = 0xb02a32;
function bench(p) {
  p.as(WOOD);
  p.bx(-0.86, 0.86, 0, 0.09, -0.9, -0.55, INK, { r: 0 });
  p.bx(-0.89, 0.89, 0.09, 0.33, -0.93, -0.52, WALNUT, { r: 0.012, top: DARK });
  for (const k of [-1, 0, 1]) { p.pic(k * 0.58 - 0.26, k * 0.58 + 0.26, 0.115, 0.305, -0.518, 'drawer', 0x7a4526); }
  p.bx(-0.89, 0.89, 0.3, 1.13, -0.95, -0.87, WALNUT, { r: 0.012 });
  p.push(0, 0, -0.9, 0, Math.PI); for (const k of [-1, 0, 1]) p.pic(k * 0.58 - 0.25, k * 0.58 + 0.25, 0.36, 1.05, 0.0515, 'panel', 0x8a5230); p.pop();
  p.as(PLAIN);
  for (const s of [-1, 1]) {
    p.bx(s < 0 ? -0.86 : 0.006, s < 0 ? -0.006 : 0.86, 0.33, 0.48, -0.84, -0.49, VINYL2, { r: 0.04, t: { top: 'cushion' } });
    p.rod([s * 0.03, 0.352, -0.488], [s * 0.84, 0.352, -0.488], 0.009, CREAM, 4);
    p.bx(s < 0 ? -0.86 : 0.006, s < 0 ? -0.006 : 0.86, 0.47, 1.08, -0.88, -0.76, VINYL, { r: 0.04, off: 'back', t: { front: 'tuft' } });
  }
  p.rod([-0.87, 1.125, -0.865], [0.87, 1.125, -0.865], 0.062, VINYL2, 8);
  p.as(CROSS);
  for (const s of [-1, 1]) { p.push(s * 0.895, 0, 0, 0, -Q); p.sawn([[-0.96, 0], [-0.96, 1.14], [-0.9, 1.21], [-0.81, 1.2], [-0.75, 1.1], [-0.73, 0.74], [-0.66, 0.6], [-0.5, 0.56], [-0.48, 0.5], [-0.5, 0]], -0.028, 0.028, 0x6b3a22, { back: true, side: DARK }); p.pop(); }
  p.as(WOOD);
}
function booth(B, M) {
  for (const t of [Q, -Q]) { B.push(0, 0, 0, 0, t); B.stamp('bench', bench); B.pop();
    for (const z of [-0.895, 0.895]) { M.push(0, 0, 0, 0, t); M.ball(z, 1.115, -0.86, 0.034, BR, 7, 3); M.pop(); } }
  B.bx(-0.4, 0.4, 0.735, 0.78, -0.75, 0.75, OAK, { r: 0.02, top: 0x8a5230, t: { top: 'topclean' } });
  M.bx(-0.406, 0.406, 0.745, 0.765, -0.756, 0.756, BR, { r: 0 });
  pedestal(B, M, 5, 0.735, BR, 1.1);
  coasters(B, 0.781, [[-0.3, -0.4], [-0.3, 0.4], [0.3, -0.4], [0.3, 0.4]]);
  /* the end of the table: sauce, vinegar and the menu in its stand */
  B.as(PLAIN).push(0, 0.78, -0.02);
  B.bx(-0.09, 0.09, 0, 0.02, -0.05, 0.05, INK, { r: 0 });
  for (const [x, c, d] of [[-0.05, 0xc0261f, 0xf4f0e0], [0.0, 0xe0a81f, 0xc0261f]]) B.push(x, 0.02, 0.015).lathe([[0.021, 0], [0.021, 0.075], [0.008, 0.095], [0.008, 0.11, d], [0, 0.125, d]], 7, c).pop();
  B.push(0.055, 0.02, 0, 0, -0.4).bx(-0.03, 0.03, 0, 0.14, -0.006, 0.006, 0x1f3a2c, { r: 0 }).patch(-0.02, 0.02, 0.09, 0.115, 0.0065, 0xf0d8a0).pop();
  B.pop().as(WOOD);
}
function picnic(B, M) {
  const pw = 0x9a6a3c, leg = 0x6a4426;
  for (let i = 0; i < 5; i++) { const z = (i - 2) * 0.163; B.bx(-0.85, 0.85, 0.725, 0.78, z - 0.073, z + 0.073, i % 2 ? pw : 0x8c5e34, { r: 0.012 }); }
  for (const s of [-1, 1]) for (const k of [0, 1]) { const z = s * (0.68 + k * 0.155); B.bx(-0.85, 0.85, 0.405, 0.46, z - 0.07, z + 0.07, k ? pw : 0x8c5e34, { r: 0.012 }); }
  for (const x of [-0.62, 0.62]) {
    for (const s of [-1, 1]) { B.beam([x, 0, s * 0.7], [x, 0.73, s * 0.22], 0.05, 0.09, leg); for (const [y, z] of [[0.36, 0.475], [0.68, 0.262]]) M.push(x + 0.026, y, s * z, 0, 0, -Q).lathe([[0.017, 0], [0.011, 0.012], [0, 0.014]], 6, 0x9aa0a4).pop(); }
    B.beam([x, 0.37, -0.88], [x, 0.37, 0.88], 0.05, 0.08, leg); B.beam([x, 0.69, -0.4], [x, 0.69, 0.4], 0.05, 0.06, leg);
  }
  B.beam([-0.6, 0.38, 0], [-0.08, 0.7, 0], 0.045, 0.045, leg); B.beam([0.6, 0.38, 0], [0.08, 0.7, 0], 0.045, 0.045, leg);
  /* a bucket of cutlery and the sauces, up one end and out of the way of the glasses */
  B.as(PLAIN);
  B.push(0, 0.78, -0.02);
  B.lathe([[0.045, 0], [0.058, 0.085], [0.062, 0.088]], 9, 0xb8c0c4); B.disc(0, 0.07, 0, 0.055, 0x3a4044, null, 8);
  for (const [a, c] of [[0.3, 0xd8dee2], [1.7, 0xd8dee2], [3.1, 0xf4f0e8], [4.4, 0xd8dee2]]) B.rod([Math.cos(a) * 0.02, 0.05, Math.sin(a) * 0.02], [Math.cos(a) * 0.045, 0.145, Math.sin(a) * 0.045], 0.007, c, 4);
  for (const [x, c, d] of [[0.11, 0xc0261f, 0xf4f0e0], [0.165, 0xe0a81f, 0xc0261f]]) B.push(x, 0, 0.02).lathe([[0.021, 0], [0.021, 0.08], [0.008, 0.1], [0.008, 0.115, d], [0, 0.13, d]], 7, c).pop();
  B.pop().as(WOOD);
}

/* ---------------------------------------------------------------- the big things on the floor */
/* THE PALM: a glazed pot in its saucer, a ringed trunk that leans, and fronds of separate leaves. One has had it */
function palm(p) {
  p.as(PLAIN);
  p.lathe([[0.2, 0], [0.285, 0.02], [0.295, 0.045], [0.26, 0.04], [0.2, 0.035]], 14, 0x7a3a22);
  p.lathe([[0.15, 0.03], [0.165, 0.05], [0.235, 0.24], [0.25, 0.33], [0.245, 0.35, 0x2f6f78], [0.268, 0.36, 0x2f6f78], [0.275, 0.4, 0x3f8790], [0.262, 0.42, 0x3f8790], [0.232, 0.41, 0x1f4a52]], 14, 0xb85c34);
  p.lathe([[0.249, 0.2, 0xe8c48a], [0.254, 0.24, 0xe8c48a]].map((q, i) => i ? q : [0.226, 0.2]), 14, 0xe8c48a);
  p.disc(0, 0.385, 0, 0.24, 0x2c1a10, null, 12);
  p.as(CROSS);
  const top = [0.05, 1.04, -0.03], T = [[0, 0.36, 0], [0.015, 0.55, 0.012], [0.045, 0.79, 0], top];
  p.tube(T, [0.062, 0.05, 0.043, 0.036], 0x7a5432, 7); for (const [x, y, z, r] of [[0.006, 0.46, 0.006, 0.058], [0.018, 0.58, 0.011, 0.052], [0.032, 0.68, 0.006, 0.049], [0.047, 0.79, 0, 0.045], [0.05, 0.89, -0.015, 0.042]]) p.lathe([[r - 0.012, 0], [r + 0.006, 0.02], [r - 0.012, 0.03]].map(([a, b]) => [a, y + b]), 7, 0x5a3c22);
  p.as(PLAIN);
  const G = [0x3f8f45, 0x2f7a3a, 0x4fa04e, 0x35803f], F = 9, N = 8;
  for (let i = 0; i < F; i++) {
    /* the frond's own bow: up and out, then over. Down each side of it a comb of narrow leaves, longest in the middle */
    const dead = i === 7, a = i / F * TAU + 0.35, young = i % 3 === 0, len = young ? 0.42 : 0.6 + (i % 2) * 0.07, up = dead ? 0.14 : young ? 0.98 : 0.5 + (i % 3) * 0.12, drop = dead ? 0.88 : young ? 0.62 : 0.78, c = dead ? 0xa8843c : G[i % 4], d = dead ? 0x7a5c28 : 0x235c2e, ca = Math.cos(a), sa = Math.sin(a), S = [];
    for (let k = 0; k <= N; k++) { const t = k / N; S.push([top[0] + ca * len * t, top[1] + up * t - drop * t * t, top[2] + sa * len * t]); }
    for (let k = 1; k <= N; k++) {
      const o = S[k - 1], q = S[k], w = 0.155 * Math.sin(Math.PI * (0.14 + k / N * 0.8)), e = [o[0] + (q[0] - o[0]) * 0.72, o[1] + (q[1] - o[1]) * 0.72, o[2] + (q[2] - o[2]) * 0.72];
      for (const s of [-1, 1]) { const tip = [q[0] - sa * w * s + ca * 0.07, q[1] - 0.05 - w * 0.25, q[2] + ca * w * s + sa * 0.07]; if (s > 0) { p.tri(o, tip, e, c); p.tri(o, e, tip, d); } else { p.tri(o, e, tip, c); p.tri(o, tip, e, d); } }
    }
  }
  p.as(WOOD);
}
/* THE ARCADE CABINET: painted sides with a lit edge, a shaded screen, a sloped panel with a stick and buttons, coin doors */
function arcade(B, M, G) {
  const S = [[-0.32, 0], [0.3, 0], [0.3, 0.74], [0.44, 0.83], [0.42, 0.93], [0.19, 1.04], [0.12, 1.5], [0.3, 1.6], [0.28, 1.84], [-0.32, 1.84]];
  B.as(PLAIN);
  for (const s of [-1, 1]) { B.push(s * 0.31, 0, 0, 0, s > 0 ? Q : -Q); B.sawn(S.map(([z, y]) => [s > 0 ? -z : z, y]), -0.028, 0.022, 0xffffff, { front: 'arcside', back: true, side: 0xffb03d }); B.pop(); }
  B.bx(-0.29, 0.29, 0.06, 0.76, -0.3, 0.27, 0x20203c, { r: 0 }); B.bx(-0.29, 0.29, 0, 0.06, -0.28, 0.22, 0x0c0c10, { r: 0 });
  B.bx(-0.29, 0.29, 0.76, 1.82, -0.31, 0.0, 0x16162c, { r: 0 }); B.bx(-0.29, 0.29, 1.8, 1.85, -0.31, 0.27, 0x2a2a5a, { r: 0.01 });
  B.pic(-0.18, 0.18, 0.2, 0.62, 0.272, 'coindoor');
  /* the panel you play on */
  B.push(0, 0.87, 0.3, 0.42).bx(-0.29, 0.29, -0.05, 0.02, -0.13, 0.14, 0x26263e, { r: 0.012, top: 0x34345a });
  for (const x of [-0.16, 0.06]) { M.rod([x, 0.02, 0.01], [x, 0.09, 0.01], 0.008, 0xd8dee2, 5); B.ball(x, 0.105, 0.01, 0.026, x < 0 ? 0xe0302a : 0x2f6fe0, 7, 4); }
  for (const [x, z, c] of [[-0.09, -0.02, 0xffc83d], [-0.05, 0.03, 0x3fd07a], [0.13, -0.02, 0xffc83d], [0.17, 0.03, 0x3fd07a], [0.21, -0.02, 0xff4f8a]]) B.push(x, 0.02, z).lathe([[0.017, 0], [0.017, 0.01], [0, 0.014]], 7, c).pop();
  B.pop();
  /* the screen leans back inside a black hood */
  B.push(0, 1.27, 0.115, -0.16); B.bx(-0.285, 0.285, -0.25, 0.25, -0.05, 0, 0x0c0c12, { r: 0 }); G.push(0, 1.27, 0.115, -0.16).pic(-0.225, 0.225, -0.19, 0.2, 0.003, 'arcscreen').pop(); B.pop();
  G.push(0, 1.7, 0.27, 0.08).pic(-0.285, 0.285, -0.095, 0.095, 0.012, 'marquee').pop();
  B.bx(-0.29, 0.29, 1.56, 1.6, 0.05, 0.28, 0x0c0c12, { r: 0, under: true }); B.bx(-0.29, 0.29, 1.58, 1.83, 0.0, 0.265, 0x16162c, { r: 0 });
  G.patch(-0.07, -0.045, 0.45, 0.47, 0.275, 0xff6a4a); G.patch(0.045, 0.07, 0.45, 0.47, 0.275, 0xff6a4a);
  B.as(WOOD);
}
/* THE POOL TABLE: turned legs, a deep apron, cushions cut at the pockets, leather pockets with nets, sights in the rail,
   a rack of balls set for the break, the cue ball, a cue laid down and the chalk */
function pool(B, M) {
  const X = 1.25, Z = 0.75, rail = 0x5a2f18;
  for (const x of [-1.02, 1.02]) for (const z of [-0.56, 0.56]) B.push(x, 0, z).lathe([[0.06, 0], [0.072, 0.03], [0.045, 0.1], [0.085, 0.24], [0.06, 0.42], [0.1, 0.47], [0.1, 0.62]], 8, 0x4a2612).pop();
  B.bx(-1.18, 1.18, 0.58, 0.72, -0.68, 0.68, 0x3f2010, { r: 0.01 });
  B.bx(-1.3, 1.3, 0.7, 0.84, -0.8, 0.8, rail, { r: 0.02, off: 'top' });
  B.as(CLOTH).mat(-1.2, 1.2, -0.7, 0.7, 0.842, 'felt', 0x2c8a4c).as(WOOD);
  /* the rails, and the green cushions inside them, each cut at the ends to let a ball into the pocket */
  for (const s of [-1, 1]) {
    B.bx(-X - 0.1, X + 0.1, 0.8, 0.9, s * 0.8 - 0.075, s * 0.8 + 0.075, rail, { r: 0.022, top: 0x7a4220 });
    B.as(CROSS).bx(s * 1.3 - 0.075, s * 1.3 + 0.075, 0.8, 0.9, -Z, Z, rail, { r: 0.022, top: 0x7a4220 }).as(WOOD);
    for (const h of [-1, 1]) for (const [y, w, c] of [[0.842, 0, 0x1f6b3a], [0.888, 0.045, 0x38a05a]]) if (w) { const a = h * 0.09, b = h * 1.12, z0 = s * 0.728, z1 = s * (0.728 - 0.062), i = 0.05 * h;
      B.quad(...(s * h > 0 ? [[a, y, z0], [b, y, z0], [b - i, y, z1], [a + i, y, z1]] : [[b, y, z0], [a, y, z0], [a + i, y, z1], [b - i, y, z1]]), c); B.quad(...(s * h > 0 ? [[a + i, y, z1], [b - i, y, z1], [b - i, 0.842, z1], [a + i, 0.842, z1]] : [[b - i, y, z1], [a + i, y, z1], [a + i, 0.842, z1], [b - i, 0.842, z1]]), 0x24703e); }
    { const y = 0.888, x0 = s * 1.228, x1 = s * (1.228 - 0.062), a = -0.61, b = 0.61; B.quad(...(s > 0 ? [[x0, y, a], [x1, y, a + 0.05], [x1, y, b - 0.05], [x0, y, b]] : [[x0, y, b], [x1, y, b - 0.05], [x1, y, a + 0.05], [x0, y, a]]), 0x38a05a); B.quad(...(s > 0 ? [[x1, y, a + 0.05], [x1, 0.842, a + 0.05], [x1, 0.842, b - 0.05], [x1, y, b - 0.05]] : [[x1, y, b - 0.05], [x1, 0.842, b - 0.05], [x1, 0.842, a + 0.05], [x1, y, a + 0.05]]), 0x24703e); }
    for (const x of [-0.92, -0.62, -0.32, 0.32, 0.62, 0.92]) M.disc(x, 0.902, s * 0.815, 0.017, 0xf0e8d8, null, 4);
    for (const z of [-0.36, 0, 0.36]) M.disc(s * 1.315, 0.902, z, 0.017, 0xf0e8d8, null, 4);
  }
  B.as(PLAIN);
  for (const [x, z] of [[-1.25, -0.75], [1.25, -0.75], [-1.25, 0.75], [1.25, 0.75], [0, -0.785], [0, 0.785]]) {
    B.disc(x, 0.904, z, 0.082, 0x0a0806, null, 12); M.push(x, 0.904, z).lathe([[0.1, -0.02], [0.104, 0.002], [0.082, 0.004]], 12, BR).pop();
    const ox = Math.sign(x) * 0.04, oz = Math.sign(z) * 0.05; B.push(x + ox, 0, z + oz).lathe([[0.03, 0.52], [0.062, 0.55], [0.074, 0.62], [0.08, 0.8]], 8, 0x2a1a12).pop();
    B.hoop(x + ox, 0.64, z + oz, 0.077, 0.007, 0x6a4a30, 8, 3);
  }
  const C = [0xffd21f, 0x1f4aff, 0xe02a2a, 0x7a1fd0, 0x111114, 0xff8a1f, 0x1f8a3a, 0x8a1f1f, 0xffd21f, 0x2f6aff], r = 0.041; let n = 0;
  for (let i = 0; i < 4; i++) for (let j = 0; j <= i; j++) { B.push(0.52 + i * 0.073, 0.842 + r, (j - i / 2) * 0.084).stamp('ball' + n, (q) => { q.as(PLAIN).ball(0, 0, 0, r, C[n], 7, 4); if (n > 7) q.lathe([[r + 0.001, -0.012], [r + 0.001, 0.012]], 7, 0xf8f4e8); q.disc(0.006, r - 0.002, 0.008, 0.013, 0xffffff, null, 5); }).pop(); n++; }
  B.ball(-0.62, 0.842 + r, 0.05, r, 0xfffaf0, 8, 5);
  /* the wooden triangle, left on the baulk end, a cue across the corner and two cubes of chalk */
  B.as(WOOD); { const A = [[-0.86, 0.36], [-1.02, 0.46], [-0.86, 0.56]]; A.forEach((a, i) => { const b = A[(i + 1) % 3]; B.beam([a[0], 0.862, a[1]], [b[0], 0.862, b[1]], 0.016, 0.03, 0xc08a4a); }); }
  B.tube([[-0.95, 0.915, -0.5], [-0.4, 0.912, -0.1], [0.32, 0.905, 0.42], [0.33, 0.905, 0.427]], [0.019, 0.015, 0.009, 0.009], 0xd8a86a, 5); B.as(PLAIN).tube([[-0.98, 0.915, -0.522], [-0.72, 0.9145, -0.333]], [0.021, 0.018], 0x1a1412, 5);
  for (const [x, z] of [[0.45, 0.8], [-0.5, -0.8]]) { B.bx(x - 0.02, x + 0.02, 0.9, 0.935, z - 0.02, z + 0.02, 0x2f5fb8, { r: 0.005 }); }
  B.as(WOOD);
}
/* THE POPCORN CART: two spoked wheels, a striped tub, a lit glass case with its kettle, a scalloped canopy and a handle */
function popcorn(B, M, G) {
  B.as(PLAIN);
  for (const s of [-1, 1]) {
    M.push(s * 0.335, 0.21, -0.05, 0, 0, Q); M.hoop(0, 0, 0, 0.19, 0.016, BR, 16, 4); M.lathe([[0.034, -0.02], [0.034, 0.02], [0, 0.026]], 8, BR); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; M.rod([Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18], [-Math.cos(a) * 0.18, 0, -Math.sin(a) * 0.18], 0.007, BR, 3); } M.pop();
    B.rod([s * 0.2, 0, 0.17], [s * 0.2, 0.34, 0.17], 0.018, 0x2a2224, 5);
  }
  M.rod([-0.34, 0.21, -0.05], [0.34, 0.21, -0.05], 0.013, STEEL, 5);
  B.bx(-0.3, 0.3, 0.32, 0.84, -0.25, 0.25, 0xc8262b, { r: 0.014, tc: 0xffffff, t: { front: 'stripes', east: 'stripes', west: 'stripes' } });
  M.bx(-0.325, 0.325, 0.825, 0.865, -0.275, 0.275, BR, { r: 0.01 });
  /* the case: its corn lit from inside, brass corners, and the kettle hanging in it */
  G.bx(-0.255, 0.255, 0.865, 1.33, -0.215, 0.215, 0xfff0c8, { r: 0, t: { front: 'popcorn', east: 'popcorn', west: 'popcorn', back: 'popcorn' } });
  for (const x of [-0.262, 0.262]) for (const z of [-0.222, 0.222]) M.rod([x, 0.86, z], [x, 1.34, z], 0.014, BR, 5);
  M.tube([[-0.262, 0.99, 0.226], [0.262, 0.99, 0.226]], 0.007, BR, 4);
  B.bx(-0.32, 0.32, 1.33, 1.44, -0.27, 0.27, 0xc8262b, { r: 0.012, tc: 0xffffff, t: { front: 'poplid', east: 'poplid', west: 'poplid' } });
  for (let k = 0; k < 8; k++) { const x = -0.32 + k * 0.08, c = k % 2 ? 0xf8f0dc : 0xc8262b; B.tri([x, 1.335, 0.285], [x + 0.04, 1.275, 0.29], [x + 0.08, 1.335, 0.285], c); }
  for (let k = 0; k < 7; k++) { const z = 0.27 - k * 0.077, c = k % 2 ? 0xf8f0dc : 0xc8262b; B.tri([0.335, 1.335, z], [0.34, 1.275, z - 0.0385], [0.335, 1.335, z - 0.077], c); }
  B.lathe([[0.29, 1.44], [0.2, 1.52], [0.09, 1.55], [0.05, 1.56], [0.05, 1.59, BR], [0, 1.62, BR]], 12, 0xe8e0cc, { sz: 0.84 });
  M.tube([[-0.3, 0.76, -0.24], [-0.42, 0.8, -0.24], [-0.42, 0.8, 0.24], [-0.3, 0.76, 0.24]], 0.013, BR, 5);
  /* paper cones in their holder on the front, one of them full */
  for (const [x, f] of [[0.2, 1], [0.27, 0]]) B.push(x, 0.865, 0.24).lathe([[0.012, 0], [0.034, 0.1]], 7, 0xf4ead0).lathe(f ? [[0.03, 0.095], [0.036, 0.115], [0, 0.135]] : [[0.03, 0.09], [0, 0.085]], 6, f ? 0xffe9a0 : 0x8a7a5a).pop();
  B.as(WOOD);
}
/* THE FIRE PIT: a ring of dressed stone under a flat cap, an iron bowl, crossed logs on a bed of embers, and the flames */
function firepit(B, M, G) {
  const n = 12; B.as(STONE);
  for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; B.push(0, 0, 0, 0, -a + Q); B.pic(-0.187, 0.187, 0, 0.27, 0.695, 'ashstone', i % 2 ? 0xc4b6a6 : 0xb0a498); B.pop(); }
  for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.13; B.push(0, 0, 0, 0, -a + Q); B.bx(-0.182, 0.182, 0.26, 0.345, 0.5, 0.75, [0x8a7e72, 0x7a7066, 0x968a7c][i % 3], { r: 0.022 }); B.pop(); }
  B.as(PLAIN).lathe([[0.5, 0.345], [0.52, 0.36], [0.5, 0.365], [0.43, 0.25], [0, 0.22]], 14, 0x1c1614);
  G.disc(0, 0.255, 0, 0.42, 0xffffff, 'embers', 14);
  B.as(WOOD);
  for (const [a, y, t] of [[0.3, 0.3, 0.1], [1.35, 0.33, -0.12], [2.4, 0.37, 0.14], [0.9, 0.41, 0]]) { const c = Math.cos(a) * 0.36, s = Math.sin(a) * 0.36; B.tube([[-c, y - t * 0.4, -s], [c, y + t * 0.4, s]], 0.055, 0x4a2c1c, 7); for (const k of [-1, 1]) { B.push(c * k * 1.003, y + t * 0.4 * k, s * k * 1.003, 0, Q - a + (k < 0 ? Math.PI : 0), 0).push(0, 0, 0, Q).disc(0, 0, 0, 0.054, 0xffffff, 'bark', 7).pop().pop(); } }
  /* the flames: leaves of fire leaning together, white hot in the middle */
  const F = (x, z, h, r, c, d) => { G.push(x, 0.3, z); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, b = (i + 1) / 5 * TAU, P = (t, q) => [Math.cos(t) * q, 0, Math.sin(t) * q]; const p = P(a, r * 0.7), q = P(b, r * 0.7), u = P(a, r), w = P(b, r); u[1] = w[1] = h * 0.35; const tip = [-x * 0.5 + 0.02, h, -z * 0.5]; G.quad(q, p, u, w, d); G.tri(w, u, tip, c); } G.pop(); };
  F(0, 0, 0.66, 0.12, 0xfff0a8, 0xffc850); F(0.15, 0.05, 0.44, 0.085, 0xffc04a, 0xff8a2a); F(-0.13, 0.08, 0.5, 0.09, 0xffb03a, 0xff7a22); F(0.0, -0.15, 0.46, 0.085, 0xff9a30, 0xf2601a); F(-0.05, 0.17, 0.25, 0.07, 0xffd060, 0xff8a2a); F(0.13, -0.1, 0.27, 0.07, 0xff8a2a, 0xe8501a);
  /* split logs stacked against the stone, and a toasting fork */
  B.push(-0.86, 0, 0.5, 0, 0.9); for (const [y, z] of [[0.05, -0.1], [0.05, 0], [0.05, 0.1], [0.13, -0.05], [0.13, 0.05]]) { B.tube([[-0.2, y, z], [0.2, y, z]], 0.05, 0x6a4428, 6); B.push(0.201, y, z, 0, Q).push(0, 0, 0, Q).disc(0, 0, 0, 0.049, 0xffffff, 'bark', 6).pop().pop(); } B.pop();
}
/* THE STAGE: a planked riser with a lit lip, a rug, a mic on its stand, an amp with its knobs, a guitar on a rest, a
   wedge, and a goalpost of truss holding the lights and the neon bar */
function stage(B, M, G) {
  B.bx(-0.95, 0.95, 0, 0.3, -0.95, 0.95, 0x241610, { r: 0 });
  B.bx(-0.97, 0.97, 0.29, 0.35, -0.97, 0.97, 0x4a2a1a, { r: 0.018, top: 0xb07a4c, t: { top: 'deck' } });
  for (const t of [0, Q]) { B.push(0, 0, 0, 0, t); for (const k of [-1, 0, 1]) B.pic(k * 0.62 - 0.29, k * 0.62 + 0.29, 0.03, 0.27, 0.953, 'panel', 0x6a3c26); B.pop(); }
  for (const [a, b] of [[[-0.96, 0.96], [0.96, 0.96]], [[0.96, 0.96], [0.96, -0.96]]]) M.rod([a[0], 0.337, a[1] + 0.012], [b[0] + (a[0] === b[0] ? 0.012 : 0), 0.337, b[1]], 0.011, BR, 4);
  B.mat(-0.62, 0.62, -0.34, 0.66, 0.356, 'rug');
  /* the mic: a weighted foot, a pole with its clutch, a boom and a grille you could eat an ice cream off */
  B.as(PLAIN); M.push(0.02, 0.356, 0.42); M.lathe([[0.13, 0], [0.13, 0.012], [0.03, 0.035], [0.013, 0.05]], 14, 0x4a4e54); M.rod([0, 0.04, 0], [0, 0.95, 0], 0.011, STEEL, 6); M.lathe([[0.02, 0.55], [0.022, 0.62], [0.012, 0.64]], 8, 0x2a2c30); M.pop();
  B.push(0.02, 1.3, 0.42).rod([0, 0, 0], [0, 0.09, 0.09], 0.016, 0x18181a, 6).ball(0, 0.115, 0.115, 0.036, 0xa8b0b6, 8, 5).pop();
  B.tube([[0.03, 0.365, 0.42], [0.25, 0.362, 0.55], [0.5, 0.362, 0.3], [0.45, 0.362, -0.2], [0.62, 0.362, -0.5]], 0.009, 0x101012, 4);
  /* the amp */
  for (const p of [B, M, G]) p.push(-0.55, 0.356, -0.62, 0, 0.2); B.bx(-0.24, 0.24, 0, 0.62, -0.14, 0.14, 0x1c1a1c, { r: 0.02, top: 0x2a282a, tc: 0xffffff, t: { front: 'grille' } }); B.pic(-0.215, 0.215, 0.5, 0.6, 0.1412, 'amptop'); B.tube([[-0.08, 0.62, 0], [-0.07, 0.65, 0], [0.07, 0.65, 0], [0.08, 0.62, 0]], 0.012, 0x3a3436, 4); for (const x of [-0.225, 0.225]) for (const y of [0.015, 0.605]) M.ball(x, y, 0.125, 0.022, 0xb8bec4, 5, 3); G.patch(0.155, 0.185, 0.535, 0.565, 0.142, 0xff5a4a); for (const p of [B, M, G]) p.pop();
  /* the guitar on its rest */
  B.push(0.52, 0.356, -0.55, -0.2, -0.25);
  B.sawn([[-0.13, 0.1], [-0.155, 0.17], [-0.13, 0.25], [-0.1, 0.3], [-0.11, 0.37], [-0.15, 0.45], [-0.09, 0.42], [-0.035, 0.4], [0.035, 0.4], [0.07, 0.46], [0.13, 0.47], [0.1, 0.38], [0.095, 0.3], [0.13, 0.24], [0.15, 0.16], [0.12, 0.09], [0, 0.07]], -0.022, 0.022, 0xd0452a, { side: 0x7a2014 });
  B.sawn([[-0.05, 0.14], [-0.06, 0.3], [0.0, 0.36], [0.08, 0.3], [0.07, 0.16]], 0.022, 0.024, 0xf4ecd8);
  B.bx(-0.019, 0.019, 0.34, 0.88, 0.0, 0.03, 0x3a2216, { r: 0 }); B.sawn([[-0.03, 0.88], [-0.045, 0.99], [0.02, 1.03], [0.04, 0.9]], 0.0, 0.02, 0xd0452a); for (const y of [0.17, 0.25]) B.patch(-0.035, 0.045, y, y + 0.022, 0.026, 0x1a1a1c); for (const y of [0.5, 0.6, 0.7]) B.patch(-0.006, 0.006, y, y + 0.012, 0.0305, 0xf4ecd8);
  B.pop(); B.rod([0.4, 0.356, -0.4], [0.5, 0.5, -0.56], 0.01, 0x1a1a1c, 4); B.rod([0.64, 0.356, -0.42], [0.55, 0.5, -0.56], 0.01, 0x1a1a1c, 4);
  /* a wedge at the front for the singer to hear by */
  B.push(-0.52, 0.356, 0.6, 0, 0.35); B.push(0, 0, 0, 0, Q).sawn([[-0.12, 0], [-0.12, 0.06], [0.08, 0.2], [0.12, 0.2], [0.12, 0]], -0.18, 0.18, 0x1c1a1c, { back: true }).pop(); B.push(0, 0.132, -0.02, 0, 0, 0).push(0, 0, 0, -0.96).pic(-0.15, 0.15, -0.1, 0.1, 0.002, 'grille').pop().pop(); B.pop();
  /* the truss */
  for (const s of [-1, 1]) { M.rod([s * 0.9, 0.35, -0.9], [s * 0.9, 2.68, -0.9], 0.026, 0x8a9298, 6); B.push(s * 0.9, 0.35, -0.9).lathe([[0.09, 0], [0.09, 0.015], [0.04, 0.03]], 10, 0x2a2c30).pop(); }
  for (const y of [2.58, 2.72]) M.rod([-0.93, y, -0.9], [0.93, y, -0.9], 0.016, 0x8a9298, 5);
  for (let k = 0; k < 8; k++) { const x = -0.9 + k * 0.225; M.rod([x, k % 2 ? 2.72 : 2.58, -0.9], [x + 0.225, k % 2 ? 2.58 : 2.72, -0.9], 0.009, 0x8a9298, 4); }
  G.rod([-0.86, 2.65, -0.868], [0.86, 2.65, -0.868], 0.03, 0xff3d8b, 6);
  for (const [x, c] of [[-0.6, 0xffc060], [0, 0x7ad0ff], [0.6, 0xff7ab0]]) { B.push(x, 2.5, -0.84, 0.75).lathe([[0.062, -0.07], [0.075, 0.09], [0.05, 0.11], [0, 0.11]], 9, 0x18181a).pop(); G.push(x, 2.5, -0.84, 0.75).push(0, -0.068, 0, Math.PI).disc(0, 0, 0, 0.055, c, null, 9).pop().pop(); }
  B.as(WOOD);
}
/* THE MIRROR BALL: flat tiles, each its own tilt of the light, on a chain from a motor in the ceiling */
function disco(B, M, G) {
  const n = 16, m = 11, R = 0.24, y0 = 2.5, T = [0xf4faff, 0xc8d4e0, 0xffffff, 0xdce6f0, 0xb8c4d4];
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
    const a = -Q + Math.PI * i / m, b = -Q + Math.PI * (i + 1) / m, t = j / n * TAU, u = (j + 1) / n * TAU, P = (e, f) => [Math.cos(e) * Math.cos(f) * R, y0 + Math.sin(e) * R, Math.cos(e) * Math.sin(f) * R], h = ((i * 73 + j * 151) ^ (i * j * 31 + 5)) % 13, c = h === 3 ? 0xffb0d8 : h === 7 ? 0xffe8b0 : h === 9 ? 0xb0e0ff : T[(i * 5 + j * 3) % 5], q = h === 3 || h === 7 || h === 9 ? G : M;   // a few face a lamp and flare
    if (i) q.tri(P(a, u), P(a, t), P(b, t), c); if (i < m - 1) q.tri(P(a, u), P(b, t), P(b, u), c);
  }
  M.lathe([[0.05, y0 + R - 0.012], [0.05, y0 + R + 0.02], [0.02, y0 + R + 0.035]], 9, BR);
  for (let k = 0; k < 9; k++) { const y = y0 + R + 0.05 + k * 0.066; M.push(0, y, 0, Q, 0, k % 2 ? Q : 0).hoop(0, 0, 0, 0.017, 0.005, 0xb8bec4, 6, 3, 1.9).pop(); }
  B.as(PLAIN).lathe([[0.03, 3.3], [0.075, 3.31], [0.085, 3.39], [0.085, 3.4]], 10, 0x2a2c30).as(WOOD);
}

function floorPiece(B, M, G, it, c) {
  const turn = c.cw >= c.cd ? 0 : Q;
  for (const p of [B, M, G]) { p.go(c.cx, c.cy, 0); p.kind = WOOD; }
  B.foot = true;
  switch (it.id) {
    case 'table2': {
      const tl = tableLv, tm = tl >= 10 ? GD : BR, r = 0.46;
      for (const p of [B, M, G]) p.go(c.cx, c.cy, turn);
      roundTable(B, M, G, tl, tm, r, 0.8, tl < 2); pedestal(B, M, tl, 0.76, tm);
      if (tl >= 9) { B.as(CLOTH).mat(-0.14, 0.14, -0.445, 0.445, 0.806, 'runner', 0x8a2430, true); for (const s of [-1, 1]) { B.push(0, 0, 0, 0, s > 0 ? 0 : Math.PI).pic(-0.14, 0.14, 0.7, 0.806, 0.462, 'runner', 0x8a2430).pic(-0.14, 0.14, 0.665, 0.7, 0.462, 'fringe').pop(); } B.as(WOOD); }
      if (tl >= 2) coasters(B, tl >= 9 ? 0.806 : 0.801, [[-0.31, 0.03], [0.31, -0.03]]);
      onTable(B, M, G, tl, tm, 0.806, 0, tl >= 8 ? 0 : 0.0);
      seatAt(B, -0.7, 0, FACE.e); seatAt(B, 0.7, 0, FACE.w); break;
    }
    case 'table4': { const tl = tableLv; squareTable(B, M, G, tl, tl >= 10 ? GD : BR); seatAt(B, -0.75, 0, FACE.e); seatAt(B, 0.75, 0, FACE.w); seatAt(B, 0, 0.75, FACE.n); seatAt(B, 0, -0.75, FACE.s); break; }
    case 'hightop': {
      const tl = tableLv, tm = tl >= 10 ? GD : BR;
      roundTable(B, M, G, tl, tm, 0.36, 1.1, tl < 2); pedestal(B, M, tl, 1.06, tm);
      /* somewhere to put your foot, and a hook for a bag */
      M.hoop(0, 0.3, 0, 0.17, 0.012, tl >= 5 ? tm : 0x6a6e72, 14, 4); for (const a of [0.6, 2.7, 4.8]) M.rod([Math.cos(a) * 0.04, 0.3, Math.sin(a) * 0.04], [Math.cos(a) * 0.17, 0.3, Math.sin(a) * 0.17], 0.008, tl >= 5 ? tm : 0x6a6e72, 4);
      if (tl >= 9) { B.as(CLOTH).disc(0, 1.104, 0, 0.21, 0x8a2430, null, 14); B.ring(0, 1.1045, 0, 0.18, 0.205, 0xffe08a, 14); B.as(WOOD); }
      if (tl >= 2) coasters(B, 1.105, [[-0.1, 0.12], [0.12, 0.1]]);
      onTable(B, M, G, tl, tm, 1.105, 0, -0.17); break;
    }
    case 'booth': booth(B, M); break;
    case 'picnic': for (const p of [B, M]) p.go(c.cx, c.cy, turn); picnic(B, M); break;
    case 'plant': B.stamp('palm', palm); break;
    case 'arcade': arcade(B, M, G); break;
    case 'pool': for (const p of [B, M]) p.go(c.cx, c.cy, turn); pool(B, M); break;
    case 'popcorn': popcorn(B, M, G); break;
    case 'firepit': firepit(B, M, G); break;
    case 'stage': stage(B, M, G); break;
    case 'disco': disco(B, M, G); break;
  }
  B.foot = false; for (const p of [B, M, G]) { p.go(); p.kind = WOOD; }
}

/* ---------------------------------------------------------------- on the walls
   Each hangs at its spot: x runs right as you look at it, y is its height, z comes off the wall. */
/* a frame with a bevel, a mount and a nail with its wire showing over the top */
function framed(B, M, y, w, h, col, { fw = 0.045, d = 0.05, wire = true, lip } = {}) {
  B.as(WOOD).mould(0, y, [[w, h, 0], [w, h, d * 0.8], [w - fw * 0.35, h - fw * 0.35, d], [w - fw * 0.8, h - fw * 0.8, d * 0.78], [w - fw, h - fw, d * 0.45]], col);
  if (lip) M.mould(0, y, [[w - fw * 0.8, h - fw * 0.8, d * 0.79], [w - fw, h - fw, d * 0.5]], lip);
  if (wire) { M.tube([[-w * 0.6, y + h, 0.012], [0, y + h + 0.11, 0.02], [w * 0.6, y + h, 0.012]], 0.005, 0x9aa0a4, 3); M.push(0, y + h + 0.11, 0, Q).lathe([[0.007, 0], [0.007, 0.03], [0.016, 0.032], [0, 0.038]], 6, BR).pop(); }
}
/* a string of bulbs on a sagging wire, each in its cap */
export function bulbString(B, G, pts, r, cols) {
  B.as(PLAIN).tube(pts, 0.007, 0x14181a, 3).as(WOOD);
  pts.forEach(([x, y, z], i) => { if (i === 0 && pts.skip) return; B.push(x, y - 0.035, z).lathe([[0.017, -0.012], [0.008, 0.035]], 5, 0x1c2224).pop(); G.push(x, y - 0.05, z).lathe([[0, -r * 2.1], [r * 0.9, -r * 1.1], [r * 0.35, 0]], 6, cols[i % cols.length]).pop(); });
}
/* where a piece hangs. Over a window it hangs off the frame: any closer to the wall and it would be behind the glass */
export function wallSpot(map, it) { const pane = it.wall === 'e' && (map.patio ? [3.2, 12] : [5.5, 9.5]).some(y => Math.abs(y - it.at) < 1.35); return it.wall === 'b' ? [it.at, 14.18, 0] : [map.w + (pane ? 0.115 : 0.18), it.at, -Q]; }
function bass(B, M) {
  B.as(WOOD).sawn([[-0.36, 1.72], [-0.33, 1.64], [-0.2, 1.58], [0, 1.56], [0.2, 1.58], [0.33, 1.64], [0.36, 1.72], [0.36, 1.92], [0.3, 1.99], [0.12, 2.02], [0, 2.05], [-0.12, 2.02], [-0.3, 1.99], [-0.36, 1.92]], 0, 0.035, 0x7a4526, { side: DARK });
  B.sawn([[-0.32, 1.73], [-0.29, 1.67], [-0.18, 1.62], [0, 1.6], [0.18, 1.62], [0.29, 1.67], [0.32, 1.73], [0.32, 1.91], [0.27, 1.96], [0.1, 1.985], [-0.1, 1.985], [-0.27, 1.96], [-0.32, 1.91]], 0.035, 0.045, 0x5a3018, { side: 0x9a6236 });
  /* the fish: a body turned on its side and flattened, green over a pale belly, leaping */
  B.as(PLAIN).push(0.005, 1.815, 0.1, 0, 0, 0.12, 1.02);
  const P = [[-0.27, 0.035, 0.012], [-0.23, 0.062, 0], [-0.15, 0.088, 0], [-0.05, 0.1, 0], [0.05, 0.088, 0], [0.13, 0.06, 0.004], [0.2, 0.03, 0.01]], n = 9, ring = P.map(([x, r, y]) => { const o = []; for (let j = 0; j <= n; j++) { const a = j / n * TAU; o.push([x, y + Math.cos(a) * r, Math.sin(a) * r * 0.62]); } return o; });
  for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j < n; j++) { const a = (j + 0.5) / n * TAU, h = Math.cos(a), c = h > 0.55 ? 0x33481e : h > 0.05 ? 0x5f7c36 : h > -0.4 ? 0x9aa860 : 0xe8e0b8; B.quad(ring[i][j], ring[i][j + 1], ring[i + 1][j + 1], ring[i + 1][j], c); }
  for (let k = 0; k < 6; k++) B.push(-0.13 + k * 0.05, 0.012, 0.0655 - Math.abs(k - 1.6) * 0.0035).patch(-0.012, 0.014, -0.012, 0.014, 0, 0x26361a).pop();
  B.tri([-0.25, 0.055, 0.03], [-0.315, 0.034, 0.012], [-0.25, 0.012, 0.036], 0x5f7c36); B.tri([-0.25, -0.045, 0.03], [-0.25, -0.004, 0.036], [-0.305, -0.034, 0.012], 0xe8e0b8); B.tri([-0.262, 0.03, 0.028], [-0.262, -0.02, 0.028], [-0.232, 0.004, 0.036], 0xa8483a);
  B.sawn([[0.19, 0.03], [0.31, 0.12], [0.285, 0.01], [0.31, -0.1], [0.19, -0.015]], -0.006, 0.006, 0x4a6428); B.sawn([[-0.1, 0.09], [-0.05, 0.165], [0.0, 0.135], [0.05, 0.15], [0.1, 0.07]], -0.005, 0.005, 0x4a6428); B.sawn([[-0.12, -0.03], [-0.07, -0.13], [-0.03, -0.06]], 0.045, 0.053, 0x6e8a42); B.sawn([[0.06, -0.075], [0.1, -0.14], [0.13, -0.05]], -0.004, 0.004, 0x4a6428);
  B.push(-0.205, 0.03, 0.036, Q).disc(0, 0.003, 0, 0.02, 0xf4e8b0, null, 7).disc(0, 0.006, 0, 0.011, 0x0c0a08, null, 6).pop();
  B.pop(); B.as(WOOD).pic(-0.12, 0.12, 1.61, 1.655, 0.048, 'bassplate');
}
function wallPiece(B, M, G, it) {
  for (const p of [B, M, G]) p.kind = WOOD;
  switch (it.id) {
    case 'uncle': framed(B, M, 1.75, 0.34, 0.37, 0x4a2a16, { fw: 0.07, d: 0.06, lip: BR }); B.as(PLAIN).mould(0, 1.75, [[0.272, 0.302, 0.03], [0.235, 0.265, 0.026]], 0xf0e6d0).pic(-0.236, 0.236, 1.484, 2.016, 0.0255, 'uncle'); M.bx(-0.09, 0.09, 1.4, 1.435, 0.05, 0.064, BR, { r: 0.004 }); break;
    case 'poster': {   // four strips of tape and a corner that has come away
      B.as(PLAIN).push(0, 1.7, 0, 0, 0, 0.022).pic(-0.35, 0.35, -0.5, 0.5, 0.012, 'poster');
      for (const [x, y, t] of [[-0.33, 0.48, 0.7], [0.33, 0.48, -0.7], [-0.33, -0.48, -0.7]]) B.push(x, y, 0, 0, 0, t).patch(-0.06, 0.06, -0.02, 0.02, 0.016, 0xe8dcb0).pop();
      B.tri([0.25, -0.5, 0.013], [0.35, -0.4, 0.013], [0.27, -0.41, 0.075], 0xe8e2d4); B.pop(); break;
    }
    case 'pennant': {   // felt flags with a stitched band, on a cord with a sag in it
      const pts = []; for (let k = 0; k <= 6; k++) { const u = -0.52 + k * 0.1733; pts.push([u, 2.52 + Math.abs(k - 3) * 0.018, 0.02]); }
      B.as(PLAIN).tube(pts, 0.008, 0xf4ecd8, 3).as(CLOTH);
      [0xd94f4f, 0x3d7fd9, 0xffc83d, 0x2fa89a, 0xf4f0e4].forEach((c, k) => { const u = (k - 2) * 0.198, h = 2.522 + Math.abs(k - 2) * 0.024, d = 0.024 + (k % 2) * 0.012, e = k === 4 ? 0xc0392b : 0xfff4dc; B.tri([u - 0.092, h, d], [u, h - 0.34, d + 0.03], [u + 0.092, h, d], c); B.patch(u - 0.095, u + 0.095, h - 0.045, h + 0.004, d + 0.006, e); B.push(u, h - 0.12, d + 0.016); B.push(0, 0, 0.004, 0, 0, Math.PI / 4).patch(-0.026, 0.026, -0.026, 0.026, 0, e).pop(); B.pop(); });
      for (const s of [-1, 1]) M.ball(s * 0.52, 2.575, 0.02, 0.018, BR, 6, 3); break;
    }
    case 'clock': {
      B.push(0, 2.28, 0, Q); M.push(0, 2.28, 0, Q);
      B.as(PLAIN).lathe([[0.27, 0], [0.285, 0.02], [0.285, 0.05]], 18, 0x7a1f1f); M.lathe([[0.285, 0.05], [0.28, 0.068], [0.25, 0.074], [0.234, 0.056]], 18, BR);
      B.disc(0, 0.056, 0, 0.236, 0xffffff, 'clock', 18); B.pop(); M.pop();
      B.push(0, 2.28, 0.061); B.push(0, 0, 0, 0, 0, 0.9).patch(-0.012, 0.012, -0.02, 0.115, 0, 0x1a1210).pop(); B.push(0, 0, 0, 0, 0, -0.75).patch(-0.008, 0.008, -0.03, 0.175, 0.003, 0x1a1210).pop(); B.push(0, 0, 0.004, Q).disc(0, 0, 0, 0.018, 0xc0392b, null, 7).pop(); B.pop();
      B.bx(-0.03, 0.03, 1.93, 2.0, 0.005, 0.035, 0x5a1616, { r: 0.008 }); break;
    }
    case 'chalk': framed(B, M, 1.77, 0.46, 0.46, 0x7a4a28, { fw: 0.055 }); B.pic(-0.408, 0.408, 1.362, 2.178, 0.022, 'specials'); B.bx(-0.42, 0.42, 1.29, 1.315, 0.02, 0.085, 0x7a4a28, { r: 0.006 }); B.as(PLAIN); for (const [x, c] of [[-0.25, 0xffffff], [-0.19, 0xffd070], [-0.12, 0xf08a8a]]) B.rod([x, 1.324, 0.055], [x + 0.045, 1.324, 0.06], 0.008, c, 5); B.bx(0.17, 0.28, 1.315, 1.345, 0.035, 0.078, 0x3a2a24, { r: 0.006, top: 0xc8b89a }); break;
    case 'bass': bass(B, M); break;
    case 'dart': {   // the board on its backing, a score slate each side, wire, a lamp's worth of darts in it
      B.bx(-0.41, 0.41, 1.36, 2.24, 0, 0.03, 0x4a2a18, { r: 0.01, off: 'back' }); for (const x of [-0.3, 0.3]) { B.as(WOOD).bx(x - 0.105, x + 0.105, 1.4, 2.2, 0.02, 0.045, 0x6b3f22, { r: 0.008, off: 'back' }); B.pic(x - 0.082, x + 0.082, 1.43, 2.17, 0.0465, x < 0 ? 'scoreslate' : 'scoreslate2'); }
      B.as(PLAIN).push(0, 1.8, 0, Q); M.push(0, 1.8, 0, Q); B.lathe([[0.3, 0.02], [0.3, 0.075], [0.275, 0.085]], 20, 0x14110f); B.disc(0, 0.0855, 0, 0.277, 0xffffff, 'dart', 20); M.hoop(0, 0.087, 0, 0.2, 0.0035, 0xd8dee2, 20, 3); M.hoop(0, 0.087, 0, 0.125, 0.0035, 0xd8dee2, 16, 3); B.pop(); M.pop();
      for (const [x, y, c] of [[0.012, 1.812, 0xffd24a], [-0.07, 1.9, 0xe04a3a], [0.1, 1.7, 0x4a9ae0]]) { M.rod([x, y, 0.08], [x + 0.01, y + 0.03, 0.17], 0.01, 0xd8dee4, 5); B.push(x + 0.013, y + 0.04, 0.2, -0.25, 0, 0.5); for (const t of [0, Q]) B.push(0, 0, t ? 0.002 : 0, 0, 0, t).patch(-0.036, 0.036, -0.008, 0.008, 0, c).pop(); B.pop(); }
      B.rod([0.24, 1.385, 0.05], [0.3, 1.385, 0.05], 0.01, 0xffffff, 5); break;
    }
    case 'lights': { const p = []; for (let k = 0; k <= 8; k++) p.push([-0.5 + k * 0.125, 2.72 - Math.sin(k / 8 * Math.PI) * 0.22, 0.035]); bulbString(B, G, p, 0.032, [0xffd58a, 0xff9a6a, 0xfff2c0]); for (const s of [-1, 1]) M.push(s * 0.5, 2.73, 0, Q).lathe([[0.008, 0], [0.008, 0.035], [0.017, 0.037], [0, 0.044]], 6, BR).pop(); break; }
    case 'mirror': {   // a gilt pub mirror: a carved top, a bevelled glass and the light across it
      M.push(0, 0, 0); M.mould(0, 1.85, [[0.42, 0.55, 0], [0.42, 0.55, 0.045], [0.4, 0.53, 0.06], [0.36, 0.49, 0.045], [0.345, 0.475, 0.022]], 0xc99a3a); M.sawn([[-0.4, 2.39], [-0.36, 2.44], [-0.22, 2.43], [-0.14, 2.5], [0, 2.56], [0.14, 2.5], [0.22, 2.43], [0.36, 2.44], [0.4, 2.39]], 0.01, 0.05, 0xc99a3a, {}); M.ball(0, 2.475, 0.05, 0.032, 0xe8c06a, 8, 4); for (const x of [-0.4, 0.4]) for (const y of [1.32, 2.38]) M.ball(x, y, 0.05, 0.026, 0xe8c06a, 7, 3);
      M.mould(0, 1.85, [[0.345, 0.475, 0.022], [0.31, 0.44, 0.03]], 0xe8f0f6); M.patch(-0.31, 0.31, 1.41, 2.29, 0.03, 0xb8c4cc);
      for (const [a, b] of [[-0.24, 0.07], [-0.12, 0.03]]) M.quad([a, 1.41, 0.031], [a + b, 1.41, 0.031], [a + b + 0.34, 2.29, 0.031], [a + 0.34, 2.29, 0.031], 0xffffff); M.pop();
      B.as(PLAIN).push(0, 1.86, 0.0325); B.patch(-0.17, 0.17, -0.004, 0.004, 0, 0xd8b24a); for (const s of [-1, 1]) B.push(0, s * 0.055, 0, Q).disc(0, 0, 0, 0.018, 0xd8b24a, null, 4).pop(); B.pop(); break;
    }
    case 'jersey': framed(B, M, 1.8, 0.42, 0.51, 0x1e1a1a, { fw: 0.05, d: 0.07, lip: BR }); B.pic(-0.372, 0.372, 1.338, 2.262, 0.03, 'jersey'); M.bx(-0.11, 0.11, 1.355, 1.4, 0.03, 0.036, BR, { r: 0.003 }); break;
    case 'tvwall': B.as(PLAIN).bx(-0.12, 0.12, 1.95, 2.25, 0, 0.05, 0x2a2a2e, { r: 0, off: 'back' }); B.bx(-0.56, 0.56, 1.76, 2.45, 0.045, 0.1, 0x17171a, { r: 0.016, off: 'back' }); G.pic(-0.52, 0.52, 1.81, 2.41, 0.101, 'match2'); G.patch(0.47, 0.49, 1.778, 1.79, 0.1015, 0x5affa0); B.patch(-0.05, 0.05, 1.778, 1.79, 0.1012, 0x9aa0a6); B.bx(-0.34, 0.34, 1.66, 1.725, 0.02, 0.09, 0x202024, { r: 0.012 }); for (let k = -5; k <= 5; k++) B.patch(k * 0.055 - 0.018, k * 0.055 + 0.018, 1.68, 1.705, 0.091, 0x3c3c42); break;
    case 'beer': {   // the pint in glass tube: a mug, a head of foam and a handle, held off a black board by clips
      B.as(PLAIN).bx(-0.4, 0.42, 1.5, 2.34, 0, 0.02, 0x14100e, { r: 0.008, off: 'back', tc: 0xffffff, t: { front: 'beerwood' } }); const z = 0.06, a = 0xffb03d, w = 0xfff6e0;
      G.tube([[-0.25, 2.08, z], [-0.21, 1.62, z], [-0.18, 1.59, z], [0.1, 1.59, z], [0.13, 1.62, z], [0.17, 2.08, z]], 0.02, a, 6); G.tube([[0.16, 1.98, z], [0.29, 1.96, z], [0.33, 1.88, z], [0.31, 1.76, z], [0.25, 1.71, z], [0.145, 1.71, z]], 0.018, a, 6);
      const f = []; for (let k = 0; k <= 12; k++) { const t = k / 12; f.push([-0.28 + t * 0.48, 2.1 + Math.abs(Math.sin(t * Math.PI * 3)) * 0.1, z]); } G.tube(f, 0.02, w, 5); G.tube([[-0.27, 2.1, z], [0.19, 2.1, z]], 0.014, w, 5);
      for (const x of [-0.1, -0.02, 0.06]) G.tube([[x, 1.7, z], [x, 1.96, z]], 0.011, 0xff7a3a, 5);
      B.bx(-0.12, 0.1, 1.46, 1.52, 0.02, 0.07, 0x26262a, { r: 0.008 }); B.tube([[0.1, 1.49, 0.04], [0.19, 1.47, 0.035], [0.24, 1.42, 0.03], [0.25, 1.36, 0.035]], 0.008, 0x18181a, 4); B.bx(0.2, 0.3, 1.27, 1.37, 0, 0.02, 0xe8e0d0, { r: 0.006 }); for (const [x, y] of [[-0.23, 1.85], [0.15, 1.85], [-0.02, 1.59]]) M.rod([x, y, 0.02], [x, y, z], 0.008, 0xb8bec4, 4); break;
    }
  }
}

/* THE EAST WALL IS CUT AWAY while you play, so what hangs on it is seen from behind. It keeps only what faces into the room:
   an edge left over would hang in the air like a bent wire. What is lit stays whole, so a neon still shows through. */
export const facing = (b) => b.some(i => { const P = b.P, a = i * 9; return (P[a + 3] - P[a]) * (P[a + 7] - P[a + 1]) - (P[a + 4] - P[a + 1]) * (P[a + 6] - P[a]) > 1e-7; });
/* ONE PLACED PIECE into the three batches. Each is worked out once and kept (its level and its turn are in its name), so
   building the room again to move a chair only sets the finished pieces down. */
const made = new Map();
export function drawPiece(B, M, G, map, it, def) {
  const c = it.gx != null ? cellsOf(def, it) : null, key = it.id + (c ? (c.cw >= c.cd ? 'x' : 'y') + (def.seats ? tableLv : '') : it.wall === 'e' ? 'e' : '');
  let k = made.get(key);
  if (!k) { made.set(key, k = [new Prop(500), new Prop(200), new Prop(60)]); if (c) floorPiece(...k, it, { ...c, cx: 4, cy: 7 }); else wallPiece(...k, it); if (it.wall === 'e') k.splice(0, 2, facing(k[0]), facing(k[1])); }
  const at = c ? [c.cx, c.cy] : wallSpot(map, it); [B, M, G].forEach((b, i) => { b.go(...at).put(k[i]).go(); });
}
