/* RUN THE RAFTERS: THE CLUB'S HOME, a small model town drawn into pixels.
   Solid shapes (blocks, roofs, barrels, balls) are set down in three dimensions and drawn once by the little renderer here: a depth buffer,
   real cast shadows from the hour's sun, lit windows and lamps after dark, five bit colour steps. That picture is kept; only the living
   things (people, cars, flags, lights) are drawn each frame, and each is tested against the picture's own depth, so a man walks
   behind a wall and out the other side. The camera is the site's golf tycoon's, so its trees and cars can stand here too. */
(function () {
const { cv, rgb, mix } = PPL, EL = .66, SE = Math.sin(EL), CE = Math.cos(EL), Q = Math.SQRT1_2, S = 23.26;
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
function raster(list, cam, W, H, ox, oy, sc, zb, cb) {
  const o = { t: 0, n: [0, 0, 0] }, O = [0, 0, 0];
  for (let q = 0; q < list.length; q++) { const p = list[q]; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < 8; i++) { const P = [i & 1 ? p.a[0] : p.b[0], i & 2 ? p.a[1] : p.b[1], i & 4 ? p.a[2] : p.b[2]], X = ox + dot(P, cam.r) * sc, Y = oy - dot(P, cam.u) * sc; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
    x0 = Math.max(0, Math.floor(x0)); x1 = Math.min(W - 1, Math.ceil(x1)); y0 = Math.max(0, Math.floor(y0)); y1 = Math.min(H - 1, Math.ceil(y1));
    for (let y = y0; y <= y1; y++) { const v = (oy - y - .5) / sc; for (let x = x0; x <= x1; x++) { const u = (x + .5 - ox) / sc; O[0] = cam.r[0] * u + cam.u[0] * v; O[1] = cam.r[1] * u + cam.u[1] * v; O[2] = cam.r[2] * u + cam.u[2] * v; if (!hit(p, O, cam.f, o)) continue; const i = y * W + x; if (o.t <= zb[i]) continue; zb[i] = o.t; if (cb) cb(i, p, o, O); } } }
}
const HOURS = {
  morning: { sun: norm([.75, .28, .62]), c: [1.02, .92, .74], sky: [.50, .55, .66], glow: .0, tint: [1.02, 1, .95] },
  dusk: { sun: norm([.2, .95, .42]), c: [1.02, .60, .36], sky: [.46, .40, .56], glow: .75, tint: [.98, .82, .78] },
  night: { sun: norm([-.35, .8, .8]), c: [.15, .18, .32], sky: [.25, .28, .48], glow: 1, tint: [.52, .55, .82] }
};
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/* list: shapes. props: the site's pictures, [name, x, y]. lamps: [x, y, z, reach, colour]. Gives the lit picture and its depth. */
function bake(list, props, lamps, hour, W, H, ox, oy, G) {
  const n = W * H, L = HOURS[hour];
  if (!G) { G = { z: new Float32Array(n).fill(-1e9), al: new Float32Array(n * 3), nr: new Float32Array(n * 3), gl: new Float32Array(n), id: new Uint16Array(n), pr: new Uint8Array(n) }; let cur = -1, k = 0; const ids = new Map();
    raster(list, ISO, W, H, ox, oy, S, G.z, (i, p, o, O) => { const P = [O[0] + ISO.f[0] * o.t, O[1] + ISO.f[1] * o.t, O[2] + ISO.f[2] * o.t], f = Math.abs(o.n[2]) > .6 ? 2 : o.n[0] > o.n[1] ? 0 : 1; GLOW.v = 0; const c = typeof p.m === 'function' ? p.m(f === 0 ? p.b[1] - P[1] : P[0] - p.a[0], f === 2 ? P[1] - p.a[1] : P[2] - p.a[2], f, P, p) : p.m; G.al[i * 3] = c[0]; G.al[i * 3 + 1] = c[1]; G.al[i * 3 + 2] = c[2]; G.nr[i * 3] = o.n[0]; G.nr[i * 3 + 1] = o.n[1]; G.nr[i * 3 + 2] = o.n[2]; G.gl[i] = GLOW.v; if (!ids.has(p)) ids.set(p, ++k); G.id[i] = ids.get(p); });
    const A = PPL.props; for (const [m, x, y, tint] of props) { const q = PROPS[m], X = Math.round(ox + (x - y) * Q * S - q[4]), Y = Math.round(oy + (x + y) * Q * SE * S - q[5]), d = (x + y) * Q * CE; k++;
      for (let j = 0; j < q[3]; j++) for (let e = 0; e < q[2]; e++) { const a = X + e, b = Y + j; if (a < 0 || b < 0 || a >= W || b >= H) continue; const s = ((q[1] + j) * A.w + q[0] + e) * 4; if (A.d[s + 3] < 128) continue; const i = b * W + a, dz = d + Math.max(0, q[5] - j) / S * SE * .95 / CE * .8 + .25; if (dz < G.z[i]) continue; G.z[i] = dz; G.pr[i] = 1; G.id[i] = k; G.gl[i] = 0; const c = [A.d[s], A.d[s + 1], A.d[s + 2]]; if (tint && c[1] > c[0] && c[1] > c[2]) { const g = c[1]; c[0] = g * tint[0]; c[1] = g * tint[1]; c[2] = g * tint[2]; } if (m === 'postlamp' && j < 14 && c[0] > 150) G.gl[i] = 1.2; G.al[i * 3] = c[0]; G.al[i * 3 + 1] = c[1]; G.al[i * 3 + 2] = c[2]; } } }
  /* the sun's own view, for what stands in whose shadow */
  const SW = 520, SH = 520, sc = 13, cam = camFrom(L.sun), sz = new Float32Array(SW * SH).fill(-1e9), blk = list.filter(p => !p.flat);
  for (const [m, x, y] of props) { if (m.startsWith('tree-b')) { const h = { 'tree-b5': 4.6, 'tree-b2': 5.4, 'tree-b0': 6 }[m]; blk.push(can(x, y, 0, .3, 3, 0), ball(x, y, h - .8, 2.1, 0)); } else if (m.startsWith('tree-p')) blk.push(can(x, y, .4, 1.6, 1.6, 0), can(x, y, 2, 1.1, 1.8, 0), can(x, y, 3.8, .5, 1.6, 0)); else if (m.startsWith('car')) blk.push(box(x - .8, y - 1.4, .2, 1.6, 2.8, .9, 0)); else if (m === 'hedge' || m.startsWith('shrub') || m === 'planter') blk.push(ball(x, y, .45, .6, 0)); else if (m === 'postlamp') blk.push(can(x, y, 0, .1, 2.6, 0)); else if (m === 'blossom') blk.push(ball(x, y, 1.6, .9, 0)); }
  raster(blk, cam, SW, SH, SW / 2, SH / 2, sc, sz);
  const c = cv(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), o = im.data, lm = lamps.map(l => ({ p: l, X: ox + (l[0] - l[1]) * Q * S, Y: oy + (l[0] + l[1]) * Q * SE * S - l[2] * CE * S, r: l[3] * S, c: rgb(l[4]).map(v => v / 255) }));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, t = G.z[i]; if (t < -1e8) continue; const u = (x + .5 - ox) / S, v = (oy - y - .5) / S, P = [ISO.r[0] * u + ISO.u[0] * v + ISO.f[0] * t, ISO.r[1] * u + ISO.u[1] * v + ISO.f[1] * t, ISO.u[2] * v + ISO.f[2] * t], pr = G.pr[i], N = [G.nr[i * 3], G.nr[i * 3 + 1], G.nr[i * 3 + 2]];
    let d = pr ? .62 : Math.max(0, dot(N, L.sun)), lit = 1; if (d > 0) { const a = Math.floor(SW / 2 + dot(P, cam.r) * sc), b = Math.floor(SH / 2 - dot(P, cam.u) * sc); if (a >= 0 && b >= 0 && a < SW && b < SH && sz[b * SW + a] > dot(P, L.sun) + (pr ? 1.6 : .16)) lit = pr ? .55 : 0; }
    const am = pr ? .92 : .62 + .38 * Math.max(0, N[2]) + .1 * N[0]; let k = [0, 1, 2].map(q => L.sky[q] * am + L.c[q] * d * lit);
    if (L.glow) for (const l of lm) { const dx = x - l.X, dy = (y - l.Y); if (Math.abs(dx) > l.r || Math.abs(dy) > l.r) continue; const w = [P[0] - l.p[0], P[1] - l.p[1], P[2] - l.p[2]], ds = Math.hypot(...w); if (ds > l.p[3]) continue; const f = pr ? .7 : Math.max(.12, -dot(N, w) / Math.max(.01, ds)); let e = Math.pow(1 - ds / l.p[3], 1.5) * 1.5 * f * L.glow; e = Math.floor(e * 7 + BAY[(y & 3) * 4 + (x & 3)] / 16) / 7; k = [k[0] + l.c[0] * e, k[1] + l.c[1] * e, k[2] + l.c[2] * e]; }
    const gl = G.gl[i] * L.glow; if (gl) k = k.map((q, z) => Math.max(q, gl * [1.12, 1.02, .9][z]));
    /* an edge: dark where something nearer ends, light along the top of a wall */
    let e = 1; if (x && y && x < W - 1 && y < H - 1) { const far = Math.max(t - G.z[i - 1], t - G.z[i + 1], t - G.z[i + W], t - G.z[i - W]), near = Math.max(G.z[i - 1] - t, G.z[i + 1] - t, G.z[i - W] - t); if (!pr) { if (far > .55) e = .72; else if (near > .8) e = .84; else if (N[2] > .9 && G.id[i + W] === G.id[i] && G.nr[(i + W) * 3 + 2] < .5) e = 1.16; else if (N[0] > .9 && G.nr[(i - 1) * 3 + 1] > .9 && G.id[i - 1] === G.id[i]) e = 1.13; } }
    for (let q = 0; q < 3; q++) o[i * 4 + q] = Math.max(0, Math.min(255, G.al[i * 3 + q] * k[q] * e)); o[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); return { c, G, z: G.z, W, H, ox, oy, L, hour };
}
const at = (B, x, y, z) => [B.ox + (x - y) * Q * S, B.oy + (x + y) * Q * SE * S - (z || 0) * CE * S];

/* A PERSON OR A THING SET DOWN IN A BAKED SCENE, hidden where something in the picture is nearer. Most of the time nothing is near him, and the
   picture's own coarse map of depths says so at once: then he is one ready picture, in the hour's light. Only a man behind something is cut out by hand.
   o: noshade, lamp (light on him), raw (his own colours), alpha */
const MW = 80, MH = 112, scr = cv(MW, MH), sg = scr.getContext('2d'), out = sg.createImageData(MW, MH), data = new WeakMap(), lit = new WeakMap(), pix = c => { let d = c.pix || data.get(c); if (!d) data.set(c, d = c.getContext('2d').getImageData(0, 0, c.width, c.height)); return d; };
const coarse = B => { const T = 8, w = Math.ceil(B.W / T), h = Math.ceil(B.H / T), m = new Float32Array(w * h).fill(-1e9); for (let y = 0; y < B.H; y++) for (let x = 0; x < B.W; x++) { const i = (y >> 3) * w + (x >> 3), v = B.z[y * B.W + x]; if (v > m[i]) m[i] = v; } B.tw = w; B.th = h; return B.tz = m; };
const inLight = (B, spr, lamp, raw) => { let l = lit.get(spr); if (!l) lit.set(spr, l = {}); const k = B.hour + lamp + (raw ? 'r' : ''); if (l[k]) return l[k]; const t = raw ? [1, 1, 1] : B.L.tint, s = pix(spr), c = cv(spr.width, spr.height), g = c.getContext('2d'), im = g.createImageData(spr.width, spr.height), a = s.data, b = im.data; for (let i = 0; i < a.length; i += 4) { if (a[i + 3] < 128) continue; b[i] = Math.min(255, a[i] * (t[0] + lamp)); b[i + 1] = Math.min(255, a[i + 1] * (t[1] + lamp * .8)); b[i + 2] = Math.min(255, a[i + 2] * (t[2] + lamp * .45)); b[i + 3] = 255; } g.putImageData(im, 0, 0); c.pix = im; return l[k] = c; };
let dark = null; const shade0 = () => { dark = cv(24, 11); const g = dark.getContext('2d'); g.fillStyle = 'rgba(16,14,40,.30)'; for (let j = -5; j <= 5; j++) { const r = Math.round(11.5 * Math.sqrt(1 - j * j / 30)); g.fillRect(12 - r, j + 5, r * 2, 1); } return dark; };
function stand(g, B, spr, ax, ay, x, y, o) {
  const n = g.fine || 1, [fx, fy] = at(B, x, y, (o && o.z) || 0), X = Math.round(fx - ax), Y = Math.round(fy - ay), w = spr.width, h = spr.height; if (X > B.W || Y > B.H || X + w < 0 || Y + h < 0) return; const px = Math.round((fx - ax) * n) / n, py = Math.round((fy - ay - (o && o.up || 0)) * n) / n, d = (x + y) * Q * CE + .3, pic = inLight(B, spr, o && o.lamp || 0, o && o.raw), tz = B.tz || coarse(B); let clear = true;
  for (let b = Math.max(0, Y >> 3); clear && b <= Math.min(B.th - 1, (Y + h - 1) >> 3); b++) for (let a = Math.max(0, X >> 3); a <= Math.min(B.tw - 1, (X + w - 1) >> 3); a++) if (tz[b * B.tw + a] > d + Math.max(0, ay - ((b << 3) + 7 - Y)) / S * SE / CE * .8) { clear = false; break; }
  if (o && o.alpha != null) g.globalAlpha = o.alpha; const sx0 = Math.round(fx), sy0 = Math.round(fy); if (!(o && o.noshade) && sx0 >= 0 && sy0 >= 0 && sx0 < B.W && sy0 < B.H && B.z[sy0 * B.W + sx0] <= d + .05) g.drawImage(dark || shade0(), px + ax - 10, Math.round((fy - 5) * n) / n);
  if (clear) g.drawImage(pic, px, py); else { const a = pic.pix.data, b = out.data; b.fill(0); let any = 0; for (let j = 0; j < h; j++) { const sy = Y + j; if (sy < 0 || sy >= B.H) continue; const lim = d + Math.max(0, ay - j) / S * SE / CE * .8; for (let i = 0; i < w; i++) { const k = (j * w + i) * 4; if (!a[k + 3]) continue; const sx = X + i; if (sx < 0 || sx >= B.W || B.z[sy * B.W + sx] > lim) continue; const q = (j * MW + i) * 4; b[q] = a[k]; b[q + 1] = a[k + 1]; b[q + 2] = a[k + 2]; b[q + 3] = 255; any = 1; } } if (any) { sg.putImageData(out, 0, 0, 0, 0, w, h); g.drawImage(scr, 0, 0, w, h, px, py, w, h); } }
  g.globalAlpha = 1;
}
window.R3 = { box, hull, gable, ball, can, vault, bake, at, stand, hash, GLOW, C, shade, HOURS, ISO, S, Q, SE, CE, raster };
})();
