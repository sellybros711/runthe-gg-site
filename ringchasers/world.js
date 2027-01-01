/* RUN THE RAFTERS: THE CLUB'S HOME, a small model town drawn into pixels.
   Solid shapes (blocks, roofs, barrels, balls) are set down in three dimensions and drawn once by the little renderer here: a depth buffer,
   real cast shadows from the hour's sun, lit windows and lamps after dark, five bit colour steps. That picture is kept; only the living
   things (people, cars, flags, lights) are drawn each frame, and each is tested against the picture's own depth, so a man walks
   behind a wall and out the other side. The camera is the site's golf tycoon's, so its trees and cars can stand here too. */
(function () {
const { cv, rgb, mix, blit } = PPL, EL = .66, SE = Math.sin(EL), CE = Math.cos(EL), Q = Math.SQRT1_2, S = 23.26;
/* a camera: right, up and toward the eye */
const ISO = { r: [Q, -Q, 0], u: [-Q * SE, -Q * SE, CE], f: [Q * CE, Q * CE, SE] };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const camFrom = f => { f = norm(f); const r = norm(cross([0, 0, 1], f)); return { r, u: cross(f, r), f }; };
const C = (h) => rgb(h), shade = (c, k) => c.map(v => v * k), GLOW = { v: 0 };
const hash = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };

/* SHAPES. m: a colour or fn(u, v, face, P) for the surface: u along it, v up it, face 0 right wall, 1 left wall, 2 top */
const box = (x, y, z, w, d, h, m, o) => ({ k: 0, a: [x, y, z], b: [x + w, y + d, z + h], m, ...o });
const hull = (pl, bb, m, o) => ({ k: 1, pl, a: bb.slice(0, 3), b: bb.slice(3), m, ...o });       // planes [nx, ny, nz, d]: inside is n.P <= d
const gable = (x, y, z, w, d, h, m, along) => { const n = along ? norm([h, 0, w / 2]) : norm([0, h, d / 2]), cx = x + w / 2, cy = y + d / 2, top = [cx, cy, z + h]; const m1 = along ? [-n[0], 0, n[2]] : [0, -n[1], n[2]]; return hull([[...n, dot(n, top)], [...m1, dot(m1, top)], [0, 0, -1, -z], [1, 0, 0, x + w], [-1, 0, 0, -x], [0, 1, 0, y + d], [0, -1, 0, -y]], [x, y, z, x + w, y + d, z + h], m); };
const ball = (x, y, z, r, m, o) => ({ k: 2, c: [x, y, z], r, a: [x - r, y - r, z - r], b: [x + r, y + r, z + r], m, ...o });
const can = (x, y, z, r, h, m, o) => ({ k: 3, c: [x, y], r, a: [x - r, y - r, z], b: [x + r, y + r, z + h], m, ...o });
/* a barrel roof: half a pipe laid along x (or y) */
const vault = (x, y, z, w, d, h, m, along) => ({ k: 4, along, c: along ? [x + w / 2, z] : [y + d / 2, z], rr: along ? [w / 2, h] : [d / 2, h], a: [x, y, z], b: [x + w, y + d, z + h], m });

function hit(p, O, F, out) {                                                            // the first surface met coming in from the eye
  let t1 = 1e9, t0 = -1e9, ax = -1, sg = 0;
  if (p.k === 0 || p.k === 4 || p.k === 3) for (let i = p.k === 3 ? 2 : 0; i < 3; i++) { if (Math.abs(F[i]) < 1e-6) { if (O[i] < p.a[i] || O[i] > p.b[i]) return false; continue; } const u = (p.a[i] - O[i]) / F[i], v = (p.b[i] - O[i]) / F[i], hi = u > v ? u : v, lo = u > v ? v : u; if (hi < t1) { t1 = hi; ax = i; sg = F[i] > 0 ? 1 : -1; } if (lo > t0) t0 = lo; }
  if (p.k === 0) { if (t1 < t0) return false; out.t = t1; out.n[0] = out.n[1] = out.n[2] = 0; out.n[ax] = sg; return true; }
  if (p.k === 1) { let pi = -1; for (let i = 0; i < p.pl.length; i++) { const q = p.pl[i], d = q[0] * F[0] + q[1] * F[1] + q[2] * F[2], e = q[3] - q[0] * O[0] - q[1] * O[1] - q[2] * O[2]; if (Math.abs(d) < 1e-6) { if (e < 0) return false; } else if (d > 0) { if (e / d < t1) { t1 = e / d; pi = i; } } else if (e / d > t0) t0 = e / d; } if (t1 < t0 || pi < 0) return false; out.t = t1; const q = p.pl[pi]; out.n[0] = q[0]; out.n[1] = q[1]; out.n[2] = q[2]; return true; }
  if (p.k === 2) { const x = O[0] - p.c[0], y = O[1] - p.c[1], z = O[2] - p.c[2], b = x * F[0] + y * F[1] + z * F[2], c = x * x + y * y + z * z - p.r * p.r, d = b * b - c; if (d < 0) return false; const t = -b + Math.sqrt(d); out.t = t; out.n[0] = (x + F[0] * t) / p.r; out.n[1] = (y + F[1] * t) / p.r; out.n[2] = (z + F[2] * t) / p.r; return true; }
  if (p.k === 3) { const x = O[0] - p.c[0], y = O[1] - p.c[1], a = F[0] * F[0] + F[1] * F[1], b = x * F[0] + y * F[1], c = x * x + y * y - p.r * p.r, d = b * b - a * c; if (d < 0) return false; const s = Math.sqrt(d), hi = (-b + s) / a, lo = (-b - s) / a; if (Math.min(hi, t1) < Math.max(lo, t0)) return false; if (hi < t1) { out.t = hi; out.n[0] = (x + F[0] * hi) / p.r; out.n[1] = (y + F[1] * hi) / p.r; out.n[2] = 0; } else { out.t = t1; out.n[0] = out.n[1] = 0; out.n[2] = sg; } return true; }
  if (p.k === 4) { const i = p.along ? 0 : 1, x = (O[i] - p.c[0]) / p.rr[0], z = (O[2] - p.c[1]) / p.rr[1], fx = F[i] / p.rr[0], fz = F[2] / p.rr[1], a = fx * fx + fz * fz, b = x * fx + z * fz, c = x * x + z * z - 1, d = b * b - a * c; if (d < 0) return false; const s = Math.sqrt(d), hi = (-b + s) / a, lo = (-b - s) / a; if (Math.min(hi, t1) < Math.max(lo, t0)) return false; out.n[0] = out.n[1] = out.n[2] = 0; if (hi < t1) { out.t = hi; const nx = (x + fx * hi) / p.rr[0], nz = (z + fz * hi) / p.rr[1], l = Math.hypot(nx, nz); out.n[i] = nx / l; out.n[2] = nz / l; } else { out.t = t1; out.n[ax] = sg; } return true; }
}
/* draw shapes through a camera into a depth buffer; cb is told of every nearer surface */
/* both of these stop now and then (yield), so a page that is being tapped can make a picture in slices. run() goes straight through */
const run = g => { let r = g.next(); while (!r.done) r = g.next(); return r.value; }, ROWS = 4, FEW = 3;   // FEW: rows of the whole picture at a time, where each pixel is a lot of work
/* some rows of one shape. The loops that do the work are plain functions: inside one that stops they run several times slower */
function rowsOf(p, cam, W, ox, oy, sc, zb, cb, x0, x1, y0, y1, o, O) { for (let y = y0; y <= y1; y++) { const v = (oy - y - .5) / sc; for (let x = x0; x <= x1; x++) { const u = (x + .5 - ox) / sc; O[0] = cam.r[0] * u + cam.u[0] * v; O[1] = cam.r[1] * u + cam.u[1] * v; O[2] = cam.r[2] * u + cam.u[2] * v; if (!hit(p, O, cam.f, o)) continue; const i = y * W + x; if (o.t <= zb[i]) continue; zb[i] = o.t; if (cb) cb(i, p, o, O); } } }
function* rasterIn(list, cam, W, H, ox, oy, sc, zb, cb) {
  let rows = 0;
  const o = { t: 0, n: [0, 0, 0] }, O = [0, 0, 0];
  for (let q = 0; q < list.length; q++) { const p = list[q]; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < 8; i++) { const P = [i & 1 ? p.a[0] : p.b[0], i & 2 ? p.a[1] : p.b[1], i & 4 ? p.a[2] : p.b[2]], X = ox + dot(P, cam.r) * sc, Y = oy - dot(P, cam.u) * sc; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
    x0 = Math.max(0, Math.floor(x0)); x1 = Math.min(W - 1, Math.ceil(x1)); y0 = Math.max(0, Math.floor(y0)); y1 = Math.min(H - 1, Math.ceil(y1));
    for (let y = y0; y <= y1; y += ROWS) { rowsOf(p, cam, W, ox, oy, sc, zb, cb, x0, x1, y, Math.min(y1, y + ROWS - 1), o, O); if ((rows += x1 - x0) > 160) { rows = 0; yield; } } }
}
const raster = (...a) => run(rasterIn(...a));
const HOURS = {
  morning: { sun: norm([.75, .28, .62]), c: [1.02, .92, .74], sky: [.50, .55, .66], glow: .0, tint: [1.02, 1, .95] },
  dusk: { sun: norm([.2, .95, .42]), c: [1.02, .60, .36], sky: [.46, .40, .56], glow: .75, tint: [.98, .82, .78] },
  night: { sun: norm([-.35, .8, .8]), c: [.15, .18, .32], sky: [.25, .28, .48], glow: 1, tint: [.52, .55, .82] }
};
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/* list: shapes. props: the site's pictures, [name, x, y]. lamps: [x, y, z, reach, colour]. Gives the lit picture and its depth. */
/* a picture's rows below the point it stands on are nearer than that point, by as much as the ground there is. Without this the road hid the front of every car, and took the bottom off the flower tubs */
const front = rows => Math.max(0, rows) / S * CE / SE;
const bake = (...a) => run(bakeIn(...a));
function* bakeIn(list, props, lamps, hour, W, H, ox, oy, G) {
  const n = W * H, L = HOURS[hour];
  if (!G) { G = { z: new Float32Array(n).fill(-1e9), al: new Float32Array(n * 3), nr: new Float32Array(n * 3), gl: new Float32Array(n), id: new Uint16Array(n), pr: new Uint8Array(n) }; let k = list.length;
    /* first who is in front, then his color. A wall behind a wall is not painted */ const T = new Float64Array(n), F = new Uint8Array(n); const nth = new Map(list.map((p, i) => [p, i + 1]));
    yield* rasterIn(list, ISO, W, H, ox, oy, S, G.z, (i, p, o) => { T[i] = o.t; F[i] = Math.abs(o.n[2]) > .6 ? 2 : o.n[0] > o.n[1] ? 0 : 1; G.nr[i * 3] = o.n[0]; G.nr[i * 3 + 1] = o.n[1]; G.nr[i * 3 + 2] = o.n[2]; G.id[i] = nth.get(p); });
    const colors = (y0, y1) => { for (let y = y0; y < y1; y++) { const v = (oy - y - .5) / S; for (let x = 0; x < W; x++) { const i = y * W + x; if (!G.id[i]) continue; const u = (x + .5 - ox) / S, t = T[i], f = F[i], p = list[G.id[i] - 1], P = [ISO.r[0] * u + ISO.u[0] * v + ISO.f[0] * t, ISO.r[1] * u + ISO.u[1] * v + ISO.f[1] * t, ISO.r[2] * u + ISO.u[2] * v + ISO.f[2] * t]; GLOW.v = 0; const c = typeof p.m === 'function' ? p.m(f === 0 ? p.b[1] - P[1] : P[0] - p.a[0], f === 2 ? P[1] - p.a[1] : P[2] - p.a[2], f, P, p) : p.m; G.al[i * 3] = c[0]; G.al[i * 3 + 1] = c[1]; G.al[i * 3 + 2] = c[2]; G.gl[i] = GLOW.v; } } }; for (let y = 0; y < H; y += FEW) { colors(y, Math.min(H, y + FEW)); yield; }
    const A = PPL.props; for (const [m, x, y, tint] of props) { const q = PROPS[m], X = Math.round(ox + (x - y) * Q * S - q[4]), Y = Math.round(oy + (x + y) * Q * SE * S - q[5]), d = (x + y) * Q * CE; k++;
      for (let j = 0; j < q[3]; j++) for (let e = 0; e < q[2]; e++) { const a = X + e, b = Y + j; if (a < 0 || b < 0 || a >= W || b >= H) continue; const s = ((q[1] + j) * A.w + q[0] + e) * 4; if (A.d[s + 3] < 128) continue; const i = b * W + a, dz = d + Math.max(0, q[5] - j) / S * SE * .95 / CE * .8 + front(j - q[5]) + .25; if (dz < G.z[i]) continue; G.z[i] = dz; G.pr[i] = 1; G.id[i] = k; G.gl[i] = 0; const c = [A.d[s], A.d[s + 1], A.d[s + 2]]; if (tint && c[1] > c[0] && c[1] > c[2]) { const g = c[1]; c[0] = g * tint[0]; c[1] = g * tint[1]; c[2] = g * tint[2]; } if (m === 'postlamp' && j < 14 && c[0] > 150) G.gl[i] = 1.2; G.al[i * 3] = c[0]; G.al[i * 3 + 1] = c[1]; G.al[i * 3 + 2] = c[2]; } yield; } }
  /* the sun's own view, for what stands in whose shadow */
  const SW = 520, SH = 520, sc = 13, cam = camFrom(L.sun), sz = new Float32Array(SW * SH).fill(-1e9), blk = list.filter(p => !p.flat);
  for (const [m, x, y] of props) { if (m.startsWith('tree-b')) { const h = { 'tree-b5': 4.6, 'tree-b2': 5.4, 'tree-b0': 6 }[m]; blk.push(can(x, y, 0, .3, 3, 0), ball(x, y, h - .8, 2.1, 0)); } else if (m.startsWith('tree-p')) blk.push(can(x, y, .4, 1.6, 1.6, 0), can(x, y, 2, 1.1, 1.8, 0), can(x, y, 3.8, .5, 1.6, 0)); else if (m.startsWith('car')) blk.push(box(x - .8, y - 1.4, .2, 1.6, 2.8, .9, 0)); else if (m === 'hedge' || m.startsWith('shrub') || m === 'planter') blk.push(ball(x, y, .45, .6, 0)); else if (m === 'postlamp') blk.push(can(x, y, 0, .1, 2.6, 0)); else if (m === 'blossom') blk.push(ball(x, y, 1.6, .9, 0)); }
  yield* rasterIn(blk, cam, SW, SH, SW / 2, SH / 2, sc, sz);
  const c = cv(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), o = im.data, lm = lamps.map(l => ({ p: l, X: ox + (l[0] - l[1]) * Q * S, Y: oy + (l[0] + l[1]) * Q * SE * S - l[2] * CE * S, r: l[3] * S, c: rgb(l[4]).map(v => v / 255) }));
  const lit_ = (y0, y1) => { for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) { const i = y * W + x, t = G.z[i]; if (t < -1e8) continue; const u = (x + .5 - ox) / S, v = (oy - y - .5) / S, P = [ISO.r[0] * u + ISO.u[0] * v + ISO.f[0] * t, ISO.r[1] * u + ISO.u[1] * v + ISO.f[1] * t, ISO.u[2] * v + ISO.f[2] * t], pr = G.pr[i], N = [G.nr[i * 3], G.nr[i * 3 + 1], G.nr[i * 3 + 2]];
    let d = pr ? .62 : Math.max(0, dot(N, L.sun)), lit = 1; if (d > 0) { const a = Math.floor(SW / 2 + dot(P, cam.r) * sc), b = Math.floor(SH / 2 - dot(P, cam.u) * sc); if (a >= 0 && b >= 0 && a < SW && b < SH && sz[b * SW + a] > dot(P, L.sun) + (pr ? 1.6 : .16)) lit = pr ? .55 : 0; }
    const am = pr ? .92 : .62 + .38 * Math.max(0, N[2]) + .1 * N[0]; let k = [0, 1, 2].map(q => L.sky[q] * am + L.c[q] * d * lit);
    if (L.glow) for (const l of lm) { const dx = x - l.X, dy = (y - l.Y); if (Math.abs(dx) > l.r || Math.abs(dy) > l.r) continue; const w = [P[0] - l.p[0], P[1] - l.p[1], P[2] - l.p[2]], ds = Math.hypot(...w); if (ds > l.p[3]) continue; const f = pr ? .7 : Math.max(.12, -dot(N, w) / Math.max(.01, ds)); let e = Math.pow(1 - ds / l.p[3], 1.5) * 1.5 * f * L.glow; e = Math.floor(e * 7 + BAY[(y & 3) * 4 + (x & 3)] / 16) / 7; k = [k[0] + l.c[0] * e, k[1] + l.c[1] * e, k[2] + l.c[2] * e]; }
    const gl = G.gl[i] * L.glow; if (gl) k = k.map((q, z) => Math.max(q, gl * [1.12, 1.02, .9][z]));
    /* an edge: dark where something nearer ends, light along the top of a wall */
    let e = 1; if (x && y && x < W - 1 && y < H - 1) { const far = Math.max(t - G.z[i - 1], t - G.z[i + 1], t - G.z[i + W], t - G.z[i - W]), near = Math.max(G.z[i - 1] - t, G.z[i + 1] - t, G.z[i - W] - t); if (!pr) { if (far > .55) e = .72; else if (near > .8) e = .84; else if (N[2] > .9 && G.id[i + W] === G.id[i] && G.nr[(i + W) * 3 + 2] < .5) e = 1.16; else if (N[0] > .9 && G.nr[(i - 1) * 3 + 1] > .9 && G.id[i - 1] === G.id[i]) e = 1.13; } }
    for (let q = 0; q < 3; q++) o[i * 4 + q] = Math.max(0, Math.min(255, G.al[i * 3 + q] * k[q] * e)); o[i * 4 + 3] = 255; } };
  for (let y = 0; y < H; y += FEW) { lit_(y, Math.min(H, y + FEW)); yield; }
  g.putImageData(im, 0, 0); return { c, G, z: G.z, W, H, ox, oy, L, hour };
}
const at = (B, x, y, z) => [B.ox + (x - y) * Q * S, B.oy + (x + y) * Q * SE * S - (z || 0) * CE * S];

/* A PERSON OR A THING SET DOWN IN A BAKED SCENE, hidden where something in the picture is nearer. His picture is made once for the hour's light and the
   size he is drawn, in the screen's own pixels, and never touched again. The part of him that shows is drawn straight from it in a few oblongs.
   It used to be cut out on one scratch canvas that every hidden man shared. A browser may hold a drawImage back and do it later (Safari on a phone
   does its drawing in another process), and by then the scratch held somebody else. So: NEVER draw from a canvas that is written to again.
   o: k (his size against his picture), noshade, lamp (light on him), raw (his own colours), alpha, up (off the floor), big (his size for the shadow, when his picture was drawn at this size already) */
const data = new WeakMap(), ready = new WeakMap(), pix = c => { let d = c.pix || data.get(c); if (!d) data.set(c, d = c.getContext('2d').getImageData(0, 0, c.width, c.height)); return d; };
/* spr at k screen pixels to one of its own, cut close. x, y: where the picture's corner is from the spot (ax, ay) in it that is put down. Each new pixel is the mean of what it covers */
function sized(spr, ax, ay, k, t, key) {
  let l = ready.get(spr); if (!l) ready.set(spr, l = {}); key += '/' + k; if (l[key]) return l[key]; const s = pix(spr), a = s.data, w = spr.width, h = spr.height; let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[(y * w + x) * 4 + 3] >= 128) { if (x < x0) x0 = x; if (x >= x1) x1 = x + 1; if (y < y0) y0 = y; if (y >= y1) y1 = y + 1; }
  if (x1 <= x0) return l[key] = { c: null, x: 0, y: 0, w: 0, h: 0 }; const X = Math.floor((x0 - ax) * k), Y = Math.floor((y0 - ay) * k), W = Math.max(1, Math.ceil((x1 - ax) * k) - X), H = Math.max(1, Math.ceil((y1 - ay) * k) - Y), c = cv(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), b = im.data;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u0 = ax + (X + i) / k, u1 = u0 + 1 / k, v0 = ay + (Y + j) / k, v1 = v0 + 1 / k; let r = 0, e = 0, q = 0, n = 0; for (let y = Math.max(0, Math.floor(v0)); y < Math.min(h, v1 - 1e-6); y++) for (let x = Math.max(0, Math.floor(u0)); x < Math.min(w, u1 - 1e-6); x++) { const o = (y * w + x) * 4; if (a[o + 3] < 128) continue; const m = (Math.min(u1, x + 1) - Math.max(u0, x)) * (Math.min(v1, y + 1) - Math.max(v0, y)); r += a[o] * m; e += a[o + 1] * m; q += a[o + 2] * m; n += m; }
    if (n * k * k < .36) continue; const o = (j * W + i) * 4; b[o] = Math.min(255, r / n * t[0]); b[o + 1] = Math.min(255, e / n * t[1]); b[o + 2] = Math.min(255, q / n * t[2]); b[o + 3] = 255; }
  g.putImageData(im, 0, 0); return l[key] = { c, x: X, y: Y, w: W, h: H };
}
/* the same small picture in its own colours, its middle on x, y */
function chip(g, spr, x, y, k) { const n = g.fine || 1, p = sized(spr, spr.width / 2, spr.height / 2, k * n, [1, 1, 1], 'raw'); if (p.c) blit(g, p.c, 0, 0, p.w, p.h, (Math.round(x * n) + p.x) / n, (Math.round(y * n) + p.y) / n, p.w / n, p.h / n); }
const darks = {}; function shade0(k) { if (darks[k]) return darks[k]; const r = Math.max(2, 11.5 * k), q = Math.max(1, Math.round(5 * k)), w = Math.ceil(r) * 2, c = cv(w, q * 2 + 1), g = c.getContext('2d'); g.fillStyle = 'rgba(16,14,40,.34)'; for (let j = -q; j <= q; j++) { const e = Math.round(r * Math.sqrt(1 - j * j / ((q + .5) * (q + .5)))); g.fillRect(w / 2 - e, j + q, e * 2, 1); } return darks[k] = c; }
function stand(g, B, spr, ax, ay, x, y, o) {
  o = o || {}; const n = g.fine || 1, k = (o.k || 1) * n, [fx, fy] = at(B, x, y, o.z || 0), l = o.lamp || 0, t = o.raw ? [1, 1, 1] : [B.L.tint[0] + l, B.L.tint[1] + l * .8, B.L.tint[2] + l * .45], p = sized(spr, ax, ay, k, t, o.raw ? 'raw' : B.hour + l); if (!p.c || !isFinite(fx + fy)) return;
  const d = (x + y) * Q * CE + .3, X = Math.round(fx * n) + p.x, Y = Math.round((fy - (o.up || 0)) * n) + p.y, m = g.getTransform(); if (X >= B.W * n || Y >= B.H * n || X + p.w <= 0 || Y + p.h <= 0) return;
  g.setTransform(1, 0, 0, 1, m.e, m.f); if (o.alpha != null) g.globalAlpha = o.alpha;
  const sx = Math.round(fx), sy = Math.round(fy); if (!o.noshade && sx >= 0 && sy >= 0 && sx < B.W && sy < B.H && B.z[sy * B.W + sx] <= d + .05) { const s = shade0(o.big || k); g.drawImage(s, Math.round(fx * n + 2 * (o.big || k) - s.width / 2), Math.round(fy * n - s.height / 2)); }
  /* row by row of the scene, which stretches of him nothing is in front of. Rows that read the same go down as one piece */
  let was = [], wk = '', from = 0; const a0 = Math.max(0, Math.floor(X / n)), a1 = Math.min(B.W, Math.ceil((X + p.w) / n)), b0 = Math.max(0, Math.floor(Y / n)), b1 = Math.min(B.H, Math.ceil((Y + p.h) / n)), put = to => { const v0 = Math.max(Y, from * n), v1 = Math.min(Y + p.h, to * n); for (let i = 0; i < was.length; i += 2) { const u0 = Math.max(X, was[i] * n), u1 = Math.min(X + p.w, was[i + 1] * n); blit(g, p.c, u0 - X, v0 - Y, u1 - u0, v1 - v0, u0, v0, u1 - u0, v1 - v0); } };
  for (let b = b0; b < b1; b++) { const lim = d + Math.max(0, fy - b) / S * SE / CE * .8 + front(b - fy), r = []; let on = false; for (let a = a0, i = b * B.W + a0; a < a1; a++, i++) { const v = B.z[i] <= lim; if (v !== on) { r.push(a); on = v; } } if (on) r.push(a1); const rk = r.join(); if (rk !== wk || b === b0) { if (b > b0) put(b); was = r; wk = rk; from = b; } } if (b1 > b0) put(b1);
  g.setTransform(m); g.globalAlpha = 1;
}
window.R3 = { box, hull, gable, ball, can, vault, bake, bakeIn, run, at, stand, chip, hash, GLOW, C, shade, HOURS, ISO, S, Q, SE, CE, raster };
})();
