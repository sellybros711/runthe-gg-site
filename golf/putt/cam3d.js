/* golf/putt/cam3d.js: THE CAMERA BEHIND THE BALL, how a themed hole is drawn and followed (and camera A, a lower one that looks
   north, reached by address only). putt.js falls back to hole3d.js's still picture wherever this cannot run.

   The hole's still picture is painted for one camera and cannot follow a ball. So the same hole and the same land
   (hole3d.js with opt.mesh, land.js) are handed over here as what they are, a ground made of heights and solids made of
   voxels, and become a WebGL mesh: painted once with the game's own ramps, sun and shadows, then drawn from anywhere
   every frame. What moves is still drawn by putt.js over it, through the same projection.

     slices(C) -> step(ms) and render(C): the hole as a scene, the same shape of answer hole3d.js gives
     attach(stage): the GL canvas, under the stage's own
     drive(V, q): moves the camera one frame toward what it should be looking at
     draw(V, q): draws the scene, and the moving bars and sails handed to it
     at(cam, x, y): the camera with its scale read at one point, for a painter that has one size

   Nothing here is asked by the physics. */
(function(){
var API = 1, D2R = Math.PI / 180, NORTH = -Math.PI / 2;
var LIGHT = (function(){ var v = [-0.55, -0.72, 0.72], l = Math.hypot(v[0], v[1], v[2]), a = v[0] / l, b = v[1] / l, c = v[2] / l, se = Math.sin(42 * D2R), ce = Math.cos(42 * D2R);
  return [a, b * se + c * ce, -b * ce + c * se]; })();   // hole3d.js's own light, turned from its camera into the world
var SUN = (function(){ var x = -0.62, y = -0.48, l = Math.hypot(x, y); return [x / l, y / l, 0.78]; })();
var clamp = function(v, a, b){ return v < a ? a : v > b ? b : v; };
var hq = function(x, y, s0){ var h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s0, 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
function rgbOf(c){ if (c.charAt(0) === '#'){ var n = parseInt(c.length === 4 ? c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c.slice(1, 7), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
  var m = /([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/.exec(c); return m ? [+m[1], +m[2], +m[3]] : [200, 200, 200]; }
function toneOf(nx, ny, nz){ var l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1, d = (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / l; return d > 0.80 ? 3 : d > 0.40 ? 2 : d > 0.08 ? 1 : 0; }
// the console look's grade (hole3d.js fxPass), as one packed colour
function graded(r, g, b, a){ var L = r * 0.3 + g * 0.59 + b * 0.11; r = L + (r - L) * 1.22; g = L + (g - L) * 1.22; b = L + (b - L) * 1.22;
  r = clamp(128 + (r - 128) * 1.07, 0, 255); g = clamp(128 + (g - 128) * 1.07, 0, 255); b = clamp(128 + (b - 128) * 1.07, 0, 255);
  return ((a << 24) | (b << 16) | (g << 8) | (r | 0)) >>> 0; }
// a growing buffer of quads: three floats and a packed colour a corner
function Mesh(n){ this.cap = n || 4096; this.buf = new ArrayBuffer(this.cap * 64); this.f = new Float32Array(this.buf); this.u = new Uint32Array(this.buf); this.n = 0; }
Mesh.prototype.quad = function(a, b, c, d, col, c2){ if (this.n === this.cap){ this.cap *= 2; var nb = new ArrayBuffer(this.cap * 64); new Uint8Array(nb).set(new Uint8Array(this.buf)); this.buf = nb; this.f = new Float32Array(nb); this.u = new Uint32Array(nb); }
  var o = this.n++ * 16, f = this.f, u = this.u; if (c2 == null) c2 = col;
  f[o] = a[0]; f[o + 1] = a[1]; f[o + 2] = a[2]; u[o + 3] = col; f[o + 4] = b[0]; f[o + 5] = b[1]; f[o + 6] = b[2]; u[o + 7] = col;
  f[o + 8] = c[0]; f[o + 9] = c[1]; f[o + 10] = c[2]; u[o + 11] = c2; f[o + 12] = d[0]; f[o + 13] = d[1]; f[o + 14] = d[2]; u[o + 15] = c2; };

function builder(C){
  var GROW = [24, 30, 24, 14], CELL = 0.25;
  var xs = C.allPts.map(function(p){ return p[0]; }), ys = C.allPts.map(function(p){ return p[1]; });
  var X0 = Math.min.apply(null, xs), X1 = Math.max.apply(null, xs), Y0 = Math.min.apply(null, ys), Y1 = Math.max.apply(null, ys);
  var B = { grow:GROW, course:false, sol:new Mesh(60000), chunks:[], out:null };
  /* how big a voxel is: the hole's own pieces fine, the land near it a little coarser, what is far off coarser still */
  B.sv = function(sv, x0, y0, z0, x1, y1, z1){ if (B.course) return Math.min(sv, 0.1);
    var dx = Math.max(0, X0 - x1, x0 - X1), dy = Math.max(0, Y0 - y1, y0 - Y1), d = Math.hypot(dx, dy), big = Math.max(x1 - x0, y1 - y0, z1 - z0);
    var m = big < 1.6 ? 0.125 : d < 9 ? 0.17 : d < 20 ? 0.22 : 0.28; if (d > 4 && B.sol.n > 90000) m *= 1.35;   // a jungle is a great many leaves: its later trees are a little coarser
    return Math.max(sv, m); };
  // every solid's columns, so the sun can be blocked by them and a ball can be behind them
  var cols = [];
  var PX = window.PXHD, PAL = {}, NB = []; (function(){ for (var dk = -1; dk <= 1; dk++) for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) if (di || dj || dk) NB.push([di, dj, dk]); NB.push([2, 0, 0], [-2, 0, 0], [0, 2, 0], [0, -2, 0], [0, 0, 2], [0, 0, -2]); })();
  function shades(c){ var v = PAL[c]; if (v) return v; var r = PX.ramp(c), out = []; for (var t = 0; t < 5; t++){ var q = rgbOf(Array.isArray(r) ? r[t] : r); var wm = 1 - 0.11 * Math.max(0, (Math.min(q[0], q[1], q[2]) - 150) / 105); out.push([q[0] * 1.07 * wm, q[1] * 1.05 * wm, q[2] * wm]); } return PAL[c] = out; }
  var FACE = [[1, 0, 0, 0.9], [-1, 0, 0, 1], [0, 1, 0, 0.95], [0, -1, 0, 0.86], [0, 0, 1, 1.05], [0, 0, -1, 0.7]];
  B.solid = function*(A, nx, ny, nz, x0, y0, z0, sv){
    var px = nx + 4, py = ny + 4, pz = nz + 4, G = new Uint16Array(px * py * pz), names = [null], ids = {}, i, j, k, q = 0, DJ = px, DK = px * py, any = false;
    for (k = 0; k < nz; k++) for (j = 0; j < ny; j++) for (i = 0; i < nx; i++){ var c = A[q++]; if (!c) continue; any = true; var id = ids[c]; if (!id){ id = ids[c] = names.length; names.push(c); } G[(k + 2) * DK + (j + 2) * DJ + i + 2] = id; }
    if (!any) return; yield; if (B.course) z0 += (B.chunks.length % 7) * 0.004;   // two pieces that overlap never fight for one pixel
    var off = NB.map(function(o){ return o[0] + o[1] * DJ + o[2] * DK; }), from = B.sol.n, LC = new Uint32Array(G.length), hs = sv / 2, lib = {};
    var N6 = [1, -1, DJ, -DJ, DK, -DK];
    for (k = 0; k < nz; k++){ var lowK = clamp(0.74 + (k * sv) * 0.4, 0, 1); for (j = 0; j < ny; j++) for (i = 0; i < nx; i++){ var g = (k + 2) * DK + (j + 2) * DJ + i + 2, v = G[g]; if (!v) continue;
        if (G[g + 1] && G[g - 1] && G[g + DJ] && G[g - DJ] && G[g + DK] && G[g - DK]) continue;
        var gx = 0, gy = 0, gz = 0; for (var u = 0; u < off.length; u++) if (!G[g + off[u]]){ var o = NB[u]; gx += o[0]; gy += o[1]; gz += o[2]; }
        var t = toneOf(gx, gy, gz || 0.0001), kk = v * 8 + t; LC[g] = kk; }
      if ((k & 7) === 7) yield; }
    // one strip a run of the same colour, a face at a time
    for (var fd = 0; fd < 6; fd++){ var F = FACE[fd], nb = N6[fd], alongY = fd < 2;
      if (fd === 5 && z0 + nz * sv < 4) continue;
      for (k = 0; k < nz; k++){ var zc = z0 + k * sv, sh = F[3] * clamp(0.76 + k * sv * 0.45, 0, 1), la = alongY ? nx : ny, lb = alongY ? ny : nx; if (fd === 5 && zc < 3.5) continue;
        for (var a = 0; a < la; a++){ var run = 0, rc = 0, b = 0;
          for (b = 0; b <= lb; b++){ var g2 = alongY ? (k + 2) * DK + (b + 2) * DJ + a + 2 : (k + 2) * DK + (a + 2) * DJ + b + 2, cc = b < lb && G[g2] && !G[g2 + nb] ? LC[g2] : 0;
            if (cc === rc && cc){ continue; }
            if (rc){ var key = rc * 1000 + ((sh * 100) | 0), col = lib[key]; if (col === undefined){ var s3 = shades(names[rc >> 3])[rc & 7]; col = lib[key] = graded(s3[0] * sh, s3[1] * sh, s3[2] * sh, 255); }
              var r0 = run * sv - hs, r1 = b * sv - hs, ac = a * sv;
              if (fd === 0 || fd === 1){ var X = x0 + ac + F[0] * hs; B.sol.quad([X, y0 + r0, zc - hs], [X, y0 + r1, zc - hs], [X, y0 + r1, zc + hs], [X, y0 + r0, zc + hs], col); }
              else if (fd < 4){ var Y = y0 + ac + F[1] * hs; B.sol.quad([x0 + r0, Y, zc - hs], [x0 + r1, Y, zc - hs], [x0 + r1, Y, zc + hs], [x0 + r0, Y, zc + hs], col); }
              else { var Zq = zc + F[2] * hs; B.sol.quad([x0 + r0, y0 + ac - hs, Zq], [x0 + r1, y0 + ac - hs, Zq], [x0 + r1, y0 + ac + hs, Zq], [x0 + r0, y0 + ac + hs, Zq], col); } }
            run = b; rc = cc; } } }
      yield; }
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++){ var lo = -1, hi = -1; for (k = 0; k < nz; k++) if (G[(k + 2) * DK + (j + 2) * DJ + i + 2]){ if (lo < 0) lo = k; hi = k; } if (hi >= 0) cols.push(x0 + i * sv, y0 + j * sv, z0 + lo * sv - hs, z0 + hi * sv + hs, B.course ? 1 : 0); }
    B.chunks.push({ a:from, n:B.sol.n - from, c:[x0 + nx * sv / 2, y0 + ny * sv / 2, z0 + nz * sv / 2], r:Math.hypot(nx, ny, nz) * sv / 2, land:!B.course, own:B.course, hx:nx * sv / 2, hy:ny * sv / 2 }); };

  /* A JUMP'S RAMP IS ONE SMOOTH PLANE (the owner, 2026-12-29: "Slopes need to be smooth"), where voxels made stairs of it. It rises from
     the carpet itself at its foot to the very height the ball leaves its lip at. Striped along the way it is ridden, on a plain base. */
  var wedges = [];
  B.wedge = function(rp, floor, col){ var L = rp.len, hw = rp.w / 2, hh = rp.h, dx = rp.dx, dy = rp.dy, from = B.sol.n, N = Math.max(2, Math.ceil(L / 0.6)), TRIM = 0.12, PALE = '#f4efe2', WOOD = '#5b4a3a', a, i, j, c;
    var at = function(a, s, z){ var x = rp.x + dx * a - dy * s, y = rp.y + dy * a + dx * s; return [x, y, floor(x, y) + z]; }, rise = function(a){ return hh * (1 + a / L); };
    var tint = function(c, nx, ny, nz, m){ var q = shades(c)[toneOf(nx, ny, nz)]; return graded(q[0] * m, q[1] * m, q[2] * m, 255); }, cuts = [-hw]; for (c = 0.625; c < rp.w - 0.01; c += 0.625) cuts.push(c - hw); cuts.push(hw);
    wedges.push({ on:function(x, y){ var a = (x - rp.x) * dx + (y - rp.y) * dy; return a <= 0 && a >= -L && Math.abs((y - rp.y) * dx - (x - rp.x) * dy) <= hw ? rise(a) : 0; } });
    for (j = 0; j < cuts.length - 1; j++){ var s0 = cuts[j], s1 = cuts[j + 1], cl = j % 2 ? PALE : col, top = tint(cl, -dx * hh / L, -dy * hh / L, 1, 1);
      for (i = 0; i < N; i++){ var a0 = -L + L * i / N, a1 = -L + L * (i + 1) / N; B.sol.quad(at(a0, s0, rise(a0)), at(a0, s1, rise(a0)), at(a1, s1, rise(a1)), at(a1, s0, rise(a1)), top); }
      B.sol.quad(at(0, s0, -0.3), at(0, s1, -0.3), at(0, s1, hh - TRIM), at(0, s0, hh - TRIM), tint(WOOD, dx, dy, 0, 0.9)); B.sol.quad(at(0, s0, hh - TRIM), at(0, s1, hh - TRIM), at(0, s1, hh), at(0, s0, hh), tint(cl, dx, dy, 0, 0.95)); }
    [-1, 1].forEach(function(sd){ var s = sd * hw, nx = -dy * sd, ny = dx * sd, ec = (sd < 0 ? 0 : cuts.length - 2) % 2 ? PALE : col; for (i = 0; i < N; i++){ var a0 = -L + L * i / N, a1 = -L + L * (i + 1) / N, t0 = rise(a0), t1 = rise(a1), u0 = Math.max(0, t0 - TRIM), u1 = Math.max(0, t1 - TRIM);
      B.sol.quad(at(a0, s, 0), at(a1, s, 0), at(a1, s, u1), at(a0, s, u0), tint(WOOD, nx, ny, 0, 0.9)); B.sol.quad(at(a0, s, u0), at(a1, s, u1), at(a1, s, t1), at(a0, s, t0), tint(ec, nx, ny, 0, 0.95)); } });
    // what the sun and the camera ask of it: its height every quarter foot, and one box
    for (a = -L; a <= 0; a += 0.12) for (c = -hw; c <= hw; c += 0.2){ var p = at(a, c, 0); cols.push(p[0], p[1], p[2], p[2] + rise(a), 1); }
    var m = at(-L / 2, 0, hh / 2), hx = (Math.abs(dx) * L + Math.abs(dy) * rp.w) / 2, hy = (Math.abs(dy) * L + Math.abs(dx) * rp.w) / 2; B.chunks.push({ a:from, n:B.sol.n - from, c:m, r:Math.hypot(hx, hy, hh / 2), land:false, own:true, hx:hx, hy:hy,
      past:function(x, y){ return (x - rp.x) * dx + (y - rp.y) * dy > 0; } }); };   // it is seen through only for a ball lying past its lip, never for the one riding it

  /* DAY OR NIGHT, asked of the world's own picture. Many lands paint a sky over their far edge (LD.after): it is run onto a small
     canvas and read off, top and bottom. A land that paints none keeps the ground's rule, but for the day worlds with a dark floor. */
  var DAY = { temple:1, wonderland:1, dino:1, oz:1, cyclops:1, medusa:1, olympus:1, beanstalk:1, lochness:1, himalayas:1, pacific:1, bigtop:1, notredame:1, treasure:1 };
  function skyOf(LD, D, C, night){ var o = { night:night, haze:null, sky:null }; try{ if (LD && LD.after){ var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d', { willReadFrequently:true }); LD.after(x, { pr:function(){ return [32, 46]; }, W:64, H:64, b:D.b, ART:0.25, se:0.67, oy:0 }); var d = x.getImageData(0, 0, 64, 46).data, at = function(y){ var s = [0, 0, 0], n = 0; for (var i = 0; i < 64; i++){ var k = (y * 64 + i) * 4; if (d[k + 3] < 200) continue; s[0] += d[k]; s[1] += d[k + 1]; s[2] += d[k + 2]; n++; } return n > 40 ? s.map(function(v){ return v / n; }) : null; }, a = at(3), b = at(34); if (a && b){ var L = a[0] * 0.3 + a[1] * 0.59 + a[2] * 0.11; o.night = L < 62; o.sky = a.map(function(v){ return v / 255; }); o.haze = b; return o; } } }catch(e){}
    if (night && DAY[C.theme]) o.night = false; return o; }
  B.done = function*(D){
    var b = D.b, st = D.st, GX = D.GX, GY = D.GY, T = D.T, M = D.M, LD = D.LD, K = D.K, TZ = D.TZ, F = D.F, i, j, k, n, x, y;
    var BGC = (LD && LD.bg) || T.bg || '#3a6a3a', h0 = rgbOf(BGC), night = h0[0] * 0.3 + h0[1] * 0.59 + h0[2] * 0.11 < 70;
    var SK = skyOf(LD, D, C, night); night = SK.night; var haze = SK.haze ? SK.haze : night ? [h0[0] * 0.6, h0[1] * 0.6, h0[2] * 0.7] : [h0[0] + (226 - h0[0]) * 0.72, h0[1] + (232 - h0[1]) * 0.72, h0[2] + (242 - h0[2]) * 0.76];
    // ---- the height of everything, from above: tops and undersides, the land's and the hole's own apart
    var HX = GX, HY = GY, TOP = new Float32Array(HX * HY).fill(-1e9), BOT = new Float32Array(HX * HY).fill(1e9), CT = new Float32Array(HX * HY).fill(-1e9), LH = new Float32Array(GX * GY), GR = new Float32Array(GX * GY);
    for (j = 0; j < GY; j++){ for (i = 0; i < GX; i++){ k = j * GX + i; var sd = D.SD[k]; GR[k] = D.GZ[k];
        LH[k] = typeof D.GM[k] === 'string' && D.GM[k] !== 'rail' ? D.GZ[k] : sd < -1 ? 0 : LD ? LD.h(b[0] + i * st, b[1] + j * st) : 0;
        if (D.GM[k] === 'rail'){ if (sd > -0.06) CT[k] = Math.max(D.GZ[k], D.surf(b[0] + i * st, b[1] + j * st) + 0.42); else GR[k] = D.surf(b[0] + i * st, b[1] + j * st); } } if ((j & 31) === 31) yield; }
    for (n = 0; n < cols.length; n += 5){ i = Math.round((cols[n] - b[0]) / st); j = Math.round((cols[n + 1] - b[1]) / st); if (i < 0 || j < 0 || i >= HX || j >= HY) continue; k = j * HX + i;
      if (cols[n + 4]){ if (cols[n + 3] > CT[k]) CT[k] = cols[n + 3]; } else { if (cols[n + 3] > TOP[k]) TOP[k] = cols[n + 3]; if (cols[n + 2] < BOT[k]) BOT[k] = cols[n + 2]; } }
    cols = null; yield;
    var HMAX = 0; for (k = 0; k < TOP.length; k++){ var hv = Math.max(TOP[k], CT[k], GR[k]); if (hv > HMAX) HMAX = hv; }
    var hAt = function(x, y){ var i = Math.round((x - b[0]) / st), j = Math.round((y - b[1]) / st); if (i < 0 || j < 0 || i >= HX || j >= HY) return -1e9; var k = j * HX + i, v = GR[k]; if (TOP[k] > v) v = TOP[k]; if (CT[k] > v) v = CT[k]; return v; };
    var groundAt = function(x, y){ return GR[clamp(Math.round((y - b[1]) / st), 0, GY - 1) * GX + clamp(Math.round((x - b[0]) / st), 0, GX - 1)]; };
    // the sun: march toward it over the heights, softened over two neighbouring rays
    function shadow(x, y, z){ var s = 0; for (var q = 0; q < 2; q++){ var ox = q ? 0.1 : -0.1, m = 0; for (var t = 0.25; t < 11; t += 0.25){ var lim = z + 0.05 + t * SUN[2]; if (lim >= HMAX) break; var ov = hAt(x + ox + SUN[0] * t, y - ox + SUN[1] * t) - lim; if (ov > 0){ m = Math.max(m, Math.min(1, ov / 0.25)); if (m >= 1) break; } } s += m / 2; } return s; }
    var A8 = []; for (n = 0; n < 8; n++) A8.push([Math.cos(n * Math.PI / 4), Math.sin(n * Math.PI / 4)]);
    function occl(x, y, z){ var ao = 0; for (var a = 0; a < 8; a++) ao += clamp((hAt(x + A8[a][0] * 0.5, y + A8[a][1] * 0.5) - z) / 0.5, 0, 1) * 0.6 + clamp((hAt(x + A8[a][0] * 1.1, y + A8[a][1] * 1.1) - z) / 1.1, 0, 1) * 0.4; return 1 - Math.min(0.35, ao / 8 * 0.8); }
    var mx = (b[0] + b[2]) / 2, my = (b[1] + b[3]) / 2, span = Math.max(8, Math.hypot(b[2] - b[0], b[3] - b[1]) / 2);
    function lit(q, x, y, z, a, nap){ var s = shadow(x, y, z), o = occl(x, y, z) * nap * (clamp(((x - mx) * SUN[0] + (y - my) * SUN[1]) / span, -1, 1) * (night ? 0.03 : 0.07) + 1); if (a === 0) s *= 0.35;
      return graded(q[0] * (1.07 - s * 0.47) * o, q[1] * (1.05 - s * 0.31) * o, q[2] * (1 - s * 0.12) * o, a); }
    var RGB = {}, pick = function(r, t){ var c = Array.isArray(r) ? r[clamp(t, 0, 4)] : r; return RGB[c] || (RGB[c] = rgbOf(c)); };
    var WET = { haz:1, flow:1, ice:1 }, wetT = /^t:(ms)?(water|ice|sea|sea0|lagoon|jpool|river|loch|lake|pond)/;

    // ---- the land's picture, a quarter foot a texel, and its mesh
    var land = new Uint32Array(GX * GY), gain = (LD && LD.gain) || 1;
    for (j = 0; j < GY; j++){ for (i = 0; i < GX; i++){ k = j * GX + i; x = b[0] + i * st; y = b[1] + j * st; var m = D.GM[k];
        if (D.SD[k] < -1.2){ land[k] = 0xff404040; continue; }
        var e = D.GE[k], key = m; if (typeof m !== 'string' || m === 'rail'){ if (LD){ var r9 = LD.mat(x, y); key = 't:' + r9[0]; e = r9[1]; } else key = 'ground'; }
        var zx = (LH[j * GX + Math.min(GX - 1, i + 1)] - LH[j * GX + Math.max(0, i - 1)]) / (2 * st), zy = (LH[Math.min(GY - 1, j + 1) * GX + i] - LH[Math.max(0, j - 1) * GX + i]) / (2 * st);
        var ti = Math.floor((x - b[0]) / D.TCELL + 1e-6), tj = Math.floor((y - b[1]) / D.TCELL + 1e-6), c = { m:key, z:LH[k], ti:ti, tj:tj, dt:key === 'ground' ? -1 : 0, bias:0 }; if (e) for (var q in e) c[q] = e[q];
        var t = c.t != null ? c.t : toneOf(-zx * gain, -zy * gain, 1) + (c.dt || 0), rgb; try{ rgb = pick(D.rampOf(c, i, j), t); }catch(_){ rgb = h0; }
        land[k] = lit(rgb, x, y, LH[k], wetT.test(key) ? 0 : 255, 1); } if ((j & 7) === 7) yield; }
    var gm = new Mesh(20000), WH = 0xff808080, S8 = 8;
    function lz(i, j){ return LH[Math.min(GY - 1, j) * GX + Math.min(GX - 1, i)]; }
    function lq(i, j, s){ var a = lz(i, j), c = lz(i + s, j), d = lz(i, j + s), e = lz(i + s, j + s), sd = D.SD[Math.min(GY - 1, j + (s >> 1)) * GX + Math.min(GX - 1, i + (s >> 1))];
      if (sd < -s * st - 0.6) return; if (a < -10 && c < -10 && d < -10 && e < -10) return;
      if (s > 1){ var bad = false, u, v; for (v = 0; v <= s && !bad; v += s > 2 ? 2 : 1) for (u = 0; u <= s; u += s > 2 ? 2 : 1){ var fu = u / s, fv = v / s, p = (a * (1 - fu) + c * fu) * (1 - fv) + (d * (1 - fu) + e * fu) * fv; if (Math.abs(lz(i + u, j + v) - p) > (s === 2 ? 0.07 : 0.045)){ bad = true; break; } }
        if (bad || (sd < 1.2 && s > 4)){ var h = s >> 1; lq(i, j, h); lq(i + h, j, h); lq(i, j + h, h); lq(i + h, j + h, h); return; } }
      var x0 = b[0] + i * st, y0 = b[1] + j * st, x1 = x0 + s * st, y1 = y0 + s * st; gm.quad([x0, y0, a], [x1, y0, c], [x1, y1, e], [x0, y1, d], WH); }
    for (j = 0; j < GY - 1; j += S8){ for (i = 0; i < GX - 1; i += S8) lq(i, j, S8); if ((j & 63) === 0) yield; }
    var landN = gm.n;
    // past the edge of the land it runs on, flat, into the haze
    var edge = []; for (i = 0; i < GX; i += 6) edge.push(LH[i]); for (j = 0; j < GY; j += 6) edge.push(LH[j * GX], LH[j * GX + GX - 1]); edge = edge.filter(function(v){ return v > -10; }).sort(function(p, q){ return p - q; });
    var rim = (edge.length ? edge[edge.length >> 1] : 0) - 0.06, FAR = 700, bgc = graded(h0[0], h0[1], h0[2], 255);
    // the haze starts from the colour the land really ends in, not only the one it is named for
    B.sol.quad([b[0] - FAR, b[1] - FAR, rim], [b[2] + FAR, b[1] - FAR, rim], [b[2] + FAR, b[1] + 0.5, rim], [b[0] - FAR, b[1] + 0.5, rim], bgc); B.sol.quad([b[0] - FAR, b[3] - 0.5, rim], [b[2] + FAR, b[3] - 0.5, rim], [b[2] + FAR, b[3] + FAR, rim], [b[0] - FAR, b[3] + FAR, rim], bgc);
    B.sol.quad([b[0] - FAR, b[1], rim], [b[0] + 0.5, b[1], rim], [b[0] + 0.5, b[3], rim], [b[0] - FAR, b[3], rim], bgc); B.sol.quad([b[2] - 0.5, b[1], rim], [b[2] + FAR, b[1], rim], [b[2] + FAR, b[3], rim], [b[2] - 0.5, b[3], rim], bgc);
    B.chunks.push({ a:B.sol.n - 4, n:4, c:null, r:0, land:false }); yield;

    // ---- the carpet: an eighth of a foot a cell, what it is made of and how high it lies
    var cs = 0.125, ox = Math.floor((X0 - 0.75) / cs) * cs, oy = Math.floor((Y0 - 0.75) / cs) * cs, NX = Math.ceil((X1 + 0.75 - ox) / cs), NY = Math.ceil((Y1 + 0.75 - oy) / cs);
    NX = Math.ceil(NX / 8) * 8; NY = Math.ceil(NY / 8) * 8;
    var MA = new Uint8Array(NX * NY), ZO = new Float32Array(NX * NY), FH = new Float32Array((NX + 1) * (NY + 1)), carpet = new Uint32Array(NX * NY), matAt = C.matFn || function(x, y){ return C.mats.at(x, y); };
    for (j = 0; j <= NY; j++){ for (i = 0; i <= NX; i++) FH[j * (NX + 1) + i] = F.h(ox + i * cs, oy + j * cs) * K; if ((j & 31) === 31) yield; }
    // a cell on a slope (C.slopeAt: a ramp lane, a river that runs down a level) is not flat at one height: its corners are each asked, so
    // the lane is one smooth surface and not a step to a landing. SL is which slope, ZO then only how far under the floor its water lies
    var slopeAt = C.slopeAt || function(){ return null; }, SLS = [], SL = new Uint8Array(NX * NY);
    for (j = 0; j < NY; j++){ for (i = 0; i < NX; i++){ k = j * NX + i; x = ox + (i + 0.5) * cs; y = oy + (j + 0.5) * cs; m = matAt(x, y); MA[k] = m === M.OUT ? 0 : m + 1;
        if (m !== M.OUT){ var sl = slopeAt(x, y); if (sl){ if (SLS.indexOf(sl) < 0) SLS.push(sl); SL[k] = SLS.indexOf(sl) + 1; } ZO[k] = (sl ? 0 : TZ(x, y)) + (m === M.WATER || m === M.ICE ? -0.22 : m === M.FLOW ? -0.16 : 0); } } if ((j & 7) === 7) yield; }
    // the water a bridge crosses lies under its deck, all of that water: a floor that dips would else have set the deck in it
    var DK = window.RTT_PUTT, decks = DK.deckZ ? (C.bridges || []).map(function(q){ return { b:q, z:DK.deckZ(C, q, D.surf) }; }) : [];
    decks.forEach(function(d){ var low = Math.fround(Math.min.apply(null, d.z) - 0.18 - D.CARP), W1 = M.WATER + 1, q = [], n2 = Math.floor(((d.b.y0 + d.b.y1) / 2 - oy) / cs) * NX + Math.floor(((d.b.x0 + d.b.x1) / 2 - ox) / cs);
      if (MA[n2] === W1 && ZO[n2] > low) q.push(n2); while (q.length){ var c = q.pop(); if (MA[c] !== W1 || ZO[c] <= low || SL[c]) continue; ZO[c] = low; q.push(c - 1, c + 1, c - NX, c + NX); } }); yield;
    // the carpet runs on a little way under the rail, whose inside face stands on the very line a ball is turned at
    for (n = 0; n < 3; n++){ var MB = MA.slice(); for (j = 1; j < NY - 1; j++) for (i = 1; i < NX - 1; i++){ k = j * NX + i; if (MB[k]) continue; var kn = MB[k - 1] ? k - 1 : MB[k + 1] ? k + 1 : MB[k - NX] ? k - NX : MB[k + NX] ? k + NX : -1; if (kn >= 0){ MA[k] = MB[kn]; ZO[k] = ZO[kn]; SL[k] = SL[kn]; } } }
    var KEY = {}; KEY[M.WATER] = 'haz'; KEY[M.ICE] = 'ice'; KEY[M.MUD] = 'slow'; KEY[M.SAND] = 'sand'; KEY[M.BELT] = 'belt'; KEY[M.FLOW] = 'flow';
    var flatM = function(m){ return m === M.WATER || m === M.ICE || m === M.FLOW; };
    var cz = function(i, j, k){ return D.CARP + ZO[k] + (SL[k] ? SLS[SL[k] - 1].z(ox + i * cs, oy + j * cs) : 0) + (flatM(MA[k] - 1) ? 0 : FH[j * (NX + 1) + i]); };
    // a slope takes the sun a little, more than life, so a green's fall can be read off the carpet
    for (j = 0; j < NY; j++){ for (i = 0; i < NX; i++){ k = j * NX + i; if (!MA[k]){ carpet[k] = 0; continue; } x = ox + (i + 0.5) * cs; y = oy + (j + 0.5) * cs; m = MA[k] - 1; key = KEY[m] || 'carpet';
        var f0 = FH[j * (NX + 1) + i], gx = (FH[j * (NX + 1) + i + 1] - f0) / cs, gy = (FH[(j + 1) * (NX + 1) + i] - f0) / cs, wet = WET[key];
        if (flatM(m)) gx = gy = 0; if (SL[k] && !wet){ f0 = cz(i, j, k); gx = (cz(i + 1, j, k) - f0) / cs; gy = (cz(i, j + 1, k) - f0) / cs; } ti = Math.floor((x - b[0]) / D.TCELL); tj = Math.floor((y - b[1]) / D.TCELL);
        rgb = pick(D.rampOf({ m:key, ti:ti, tj:tj, dt:0 }, ti * 2 + (i & 1), tj * 2 + (j & 1)), 3);
        var nap = key === 'carpet' ? ((Math.floor(y / 2.4) & 1) ? 0.965 : 1.035) * (hq(i, j, 41) < 0.07 ? 0.95 : 1) : 1; nap *= clamp(1 - (gx * SUN[0] + gy * SUN[1]) * 1.5, 0.72, 1.25);
        carpet[k] = lit(rgb, x, y, cz(i, j, k), wet ? 0 : 255, nap); } if ((j & 7) === 7) yield; }
    // the edge of the carpet runs on under the rail, so no dark thread shows beside it
    for (n = 0; n < 5; n++) for (j = 1; j < NY - 1; j++) for (i = 1; i < NX - 1; i++){ k = j * NX + i; if (carpet[k]) continue; carpet[k] = carpet[k - 1] || carpet[k + 1] || carpet[k - NX] || carpet[k + NX]; }
    function cq(i, j, s){ var k = j * NX + i, u, v; if (s === 1){ if (!MA[k]) return; } else { var any = 0, ok = true, z = ZO[k], fl = flatM(MA[k] - 1);
        for (v = 0; v < s; v++) for (u = 0; u < s; u++){ var kk = k + v * NX + u; if (MA[kk]) any = 1; if (!MA[kk] || Math.abs(ZO[kk] - z) > 1e-4 || SL[kk] !== SL[k] || flatM(MA[kk] - 1) !== fl) ok = false; }
        if (!any) return; if (ok && SL[k]){ var hh = s >> 1, z0 = cz(i, j, k), z1 = cz(i + s, j, k), z2 = cz(i, j + s, k), z3 = cz(i + s, j + s, k); if (Math.abs(cz(i + hh, j + hh, k) - (z0 + z1 + z2 + z3) / 4) > 0.006 || Math.abs(cz(i + hh, j, k) - (z0 + z1) / 2) > 0.006 || Math.abs(cz(i, j + hh, k) - (z0 + z2) / 2) > 0.006 || Math.abs(cz(i + hh, j + s, k) - (z2 + z3) / 2) > 0.006 || Math.abs(cz(i + s, j + hh, k) - (z1 + z3) / 2) > 0.006) ok = false; }
        else if (ok && !fl){ var W1 = NX + 1, c0 = j * W1 + i, a = FH[c0], c = FH[c0 + s], d = FH[c0 + s * W1], e = FH[c0 + s * W1 + s], h = s >> 1; if (Math.abs(FH[c0 + h * W1 + h] - (a + c + d + e) / 4) > 0.006 || Math.abs(FH[c0 + h] - (a + c) / 2) > 0.006 || Math.abs(FH[c0 + h * W1] - (a + d) / 2) > 0.006 || Math.abs(FH[c0 + s * W1 + h] - (d + e) / 2) > 0.006 || Math.abs(FH[c0 + h * W1 + s] - (c + e) / 2) > 0.006) ok = false; }
        if (!ok){ var g = s >> 1; cq(i, j, g); cq(i + g, j, g); cq(i, j + g, g); cq(i + g, j + g, g); return; } }
      var x0 = ox + i * cs, y0 = oy + j * cs, x1 = x0 + s * cs, y1 = y0 + s * cs; gm.quad([x0, y0, cz(i, j, k)], [x1, y0, cz(i + s, j, k)], [x1, y1, cz(i + s, j + s, k)], [x0, y1, cz(i, j + s, k)], WH); }
    for (j = 0; j < NY; j += 8){ for (i = 0; i < NX; i += 8) cq(i, j, 8); if ((j & 31) === 0) yield; }
    // the step from one floor to another, and the bank of a pond
    var wallLo = PX.ramp(T.wallLo), sideCol = function(t, m){ var q = pick(wallLo, t); return graded(q[0] * m, q[1] * m, q[2] * m, 255); }, from = B.sol.n;
    for (j = 0; j < NY; j++) for (i = 0; i < NX; i++){ k = j * NX + i; if (!MA[k]) continue; x = ox + i * cs; y = oy + j * cs;
      var za, zb, zc, zd;   // the two floors at each end of the cell's side, so a bank beside a slope runs with it
      if (i + 1 < NX && MA[k + 1]){ za = cz(i + 1, j, k); zb = cz(i + 1, j, k + 1); zc = SL[k] || SL[k + 1] ? cz(i + 1, j + 1, k) : za; zd = SL[k] || SL[k + 1] ? cz(i + 1, j + 1, k + 1) : zb; if (Math.max(Math.abs(za - zb), Math.abs(zc - zd)) > 0.03) B.sol.quad([x + cs, y, Math.min(za, zb)], [x + cs, y + cs, Math.min(zc, zd)], [x + cs, y + cs, Math.max(zc, zd)], [x + cs, y, Math.max(za, zb)], sideCol(za > zb ? 1 : 3, 1)); }
      if (j + 1 < NY && MA[k + NX]){ za = cz(i, j + 1, k); zb = cz(i, j + 1, k + NX); zc = SL[k] || SL[k + NX] ? cz(i + 1, j + 1, k) : za; zd = SL[k] || SL[k + NX] ? cz(i + 1, j + 1, k + NX) : zb; if (Math.max(Math.abs(za - zb), Math.abs(zc - zd)) > 0.03) B.sol.quad([x, y + cs, Math.min(za, zb)], [x + cs, y + cs, Math.min(zc, zd)], [x + cs, y + cs, Math.max(zc, zd)], [x, y + cs, Math.max(za, zb)], sideCol(za > zb ? 2 : 1, 1)); } }
    yield;

    // ---- the rail: one clean kerb along every edge, round at the joints, on its plinth
    var shade = new Uint8Array(NX * NY); for (j = 0; j < NY; j += 2){ for (i = 0; i < NX; i += 2){ x = ox + (i + 1) * cs; y = oy + (j + 1) * cs; var g3 = CT[clamp(Math.round((y - b[1]) / st), 0, HY - 1) * HX + clamp(Math.round((x - b[0]) / st), 0, HX - 1)], vv = 255; if (g3 > -1e8) vv = Math.round(255 * (1 - 0.36 * shadow(x, y, g3 + 0.04)));
        shade[j * NX + i] = vv; if (i + 1 < NX) shade[j * NX + i + 1] = vv; if (j + 1 < NY){ shade[(j + 1) * NX + i] = vv; if (i + 1 < NX) shade[(j + 1) * NX + i + 1] = vv; } } if ((j & 15) === 14) yield; }
    var wall = PX.ramp(T.wall), RW = D.RW, bev = 0.07, RAILF = 254;
    function rc(ramp, nx, ny, nz, m){ var t = nz > 0.9 ? 3 : toneOf(nx, ny, nz), q = pick(ramp, t); m = m || 1; var s = nz > 0.9 ? 1 : 0.9 + 0.1 * (-nx * 0.8 - ny * 0.6); return graded(q[0] * 0.97 * m * s, q[1] * 0.955 * m * s, q[2] * 0.93 * m * s, RAILF); }
    /* THE RAIL STANDS OUTSIDE THE LINE THE BALL IS TURNED AT. The painted hole centres it on that line, which from straight above
       reads as a ball against a rail; from behind the ball it read as a ball climbing onto one. */
    var RO = 0.78, PSS = (C.polys || [C.poly]).map(function(p){ return p.pts || p; }), topC = rc(wall, 0, 0, 1), ends = {};
    function off(p, n, w){ return [p[0] + n[0] * w, p[1] + n[1] * w]; }
    function face(a, c, a2, c2, nx, ny, top, z0, tc){ if (tc == null) tc = top; var A = function(p, z){ return [p[0], p[1], z]; }; B.sol.quad(A(a, z0), A(c, z0), A(c, tc - 0.5), A(a, top - 0.5), rc(wallLo, nx, ny, 0, 0.72), rc(wallLo, nx, ny, 0)); B.sol.quad(A(a, top - 0.5), A(c, tc - 0.5), A(c, tc - bev), A(a, top - bev), rc(wall, nx, ny, 0)); B.sol.quad(A(a, top - bev), A(c, tc - bev), A(c2, tc), A(a2, top), rc(wall, nx * 0.7, ny * 0.7, 0.7, 1.04)); }
    // a rail is the same height all along a room, and rises with the carpet where a hill would stand over it. Beside a slope it is cut
    // short enough to run down it as one line. Below the ground (a sunk room) it stays up at the ground's own level, as that room's does
    function besideSlope(x, y, n){ return slopeAt(x - n[0] * 0.06, y - n[1] * 0.06); }
    function railAt(p, t){ return Math.max(D.RAIL + t, D.CARP + t + F.h(p[0], p[1]) * K + 0.42); }
    C.edges.forEach(function(E){ var dx = E[2] - E[0], dy = E[3] - E[1], L = Math.hypot(dx, dy); if (L < 1e-6) return; dx /= L; dy /= L; var mx2 = (E[0] + E[2]) / 2, my2 = (E[1] + E[3]) / 2, n = [-dy, dx], P = window.RTT_PUTT; if (P.inAny(PSS, mx2 + n[0] * 0.06, my2 + n[1] * 0.06) >= 0) n = [dy, -dx];
      var nn = Math.max(1, Math.round(L / 1.5)), prev = null, q9; for (q9 = 0; q9 <= 12; q9++) if (besideSlope(E[0] + dx * L * (q9 + 0.5) / 13, E[1] + dy * L * (q9 + 0.5) / 13, n)){ nn = Math.max(nn, Math.ceil(L / 0.4)); break; }
       for (var s = 0; s <= nn; s++){ var last = s === nn, p0 = [E[0] + dx * L * Math.min(s, nn) / nn, E[1] + dy * L * Math.min(s, nn) / nn]; if (last) break; var p1 = [E[0] + dx * L * (s + 1) / nn, E[1] + dy * L * (s + 1) / nn], on = besideSlope((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, n), tr = on ? 0 : D.railTier((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2), top = railAt(p0, on ? Math.max(0, on.z(p0[0], p0[1])) : tr), tp1 = railAt(p1, on ? Math.max(0, on.z(p1[0], p1[1])) : tr);
        face(p0, p1, off(p0, n, bev), off(p1, n, bev), -n[0], -n[1], top, -1.4, tp1); face(off(p0, n, RO), off(p1, n, RO), off(p0, n, RO - bev), off(p1, n, RO - bev), n[0], n[1], top, -1.4, tp1);
        var t0 = off(p0, n, bev), t1 = off(p1, n, bev), t2 = off(p1, n, RO - bev), t3 = off(p0, n, RO - bev); B.sol.quad([t0[0], t0[1], top], [t1[0], t1[1], tp1], [t2[0], t2[1], tp1], [t3[0], t3[1], top], topC);
        if (prev != null && Math.abs(prev - top) > 0.03){ var lo = Math.min(prev, top) - 0.1, hi = Math.max(prev, top) - 0.03, u = off(p0, n, RO); B.sol.quad([p0[0], p0[1], lo], [u[0], u[1], lo], [u[0], u[1], hi], [p0[0], p0[1], hi], rc(wall, dx, dy, 0)); }
        prev = tp1; [[p0, s === 0, -1, top], [p1, s === nn - 1, 1, tp1]].forEach(function(q){ if (!q[1]) return; var kk = Math.round(q[0][0] * 25) + ',' + Math.round(q[0][1] * 25); (ends[kk] = ends[kk] || []).push({ p:q[0], n:n, d:[dx * q[2], dy * q[2]], top:q[3] }); }); } });
    // round the outside of a corner, and a square end where a rail stops at the mouth of a room
    Object.keys(ends).forEach(function(kk){ var e = ends[kk], q = e[0], w = RO; if (e.length === 1){ var a = q.p, c = off(q.p, q.n, w); face(a, c, a, c, q.d[0], q.d[1], q.top, -1.4); return; }
      for (var m = 1; m < e.length; m++){ var f2 = e[m]; if (q.d[0] * f2.n[0] + q.d[1] * f2.n[1] < 0.001) continue; var a0 = Math.atan2(q.n[1], q.n[0]), a1 = a0 + wrap(Math.atan2(f2.n[1], f2.n[0]) - a0), N = Math.max(1, Math.ceil(Math.abs(a1 - a0) / 0.3)), top = Math.max(q.top, f2.top);
        for (var i = 0; i < N; i++){ var b0 = a0 + (a1 - a0) * i / N, b1 = a0 + (a1 - a0) * (i + 1) / N, bm = (b0 + b1) / 2, u0 = [Math.cos(b0), Math.sin(b0)], u1 = [Math.cos(b1), Math.sin(b1)], i0 = off(q.p, u0, w - bev), i1 = off(q.p, u1, w - bev); face(off(q.p, u0, w), off(q.p, u1, w), i0, i1, Math.cos(bm), Math.sin(bm), top, -1.4); B.sol.quad([q.p[0], q.p[1], top], [i0[0], i0[1], top], [i1[0], i1[1], top], [q.p[0], q.p[1], top], topC); } } });
    B.chunks.push({ a:from, n:B.sol.n - from, c:null, r:0, land:false });
    /* WHETHER SOMETHING STANDS BETWEEN A POINT AND THE CAMERA, off the heights: read back off the picture's own depth it
       would stall the frame. only: 1 asks about the hole's own pieces and not the land */
    function blocked(x, y, z, e, only){ var dx = e[0] - x, dy = e[1] - y, dz = e[2] - z, L = Math.hypot(dx, dy), nn = Math.min(260, Math.ceil(L / 0.2)); if (L < 0.4) return false;
      for (var s = 2; s < nn; s++){ var f = s / nn, zz = z + dz * f, i = Math.round((x + dx * f - b[0]) / st), j = Math.round((y + dy * f - b[1]) / st); if (zz > HMAX) return false; if (i < 0 || j < 0 || i >= HX || j >= HY) return false; var k = j * HX + i;
        if (CT[k] > zz + 0.04) return true; if (!only && (GR[k] > zz + 0.08 || (TOP[k] > zz && BOT[k] < zz))) return true; } return false; }
    /* THE HEIGHT THE BALL IS DRAWN AT IS THE HEIGHT OF WHAT IS DRAWN UNDER IT. On a jump's ramp that is the ramp, on a bridge that is down
       (V.clk, the hole's clock) its deck. floorAt is the carpet and the water alone, and down asks for a bridge's deck as if it were
       down, which is where the aim line lies: a gauge does not jump as a bridge lifts. */
    function zAt(x, y, down){ var q, i, h = 0; for (i = 0; i < decks.length; i++){ q = decks[i].b; if (x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1 && (down || B.out.clk == null || DK.bridgeDown(q, B.out.clk))){ var e = decks[i].z, u = (x - q.x0) / (q.x1 - q.x0), v = (y - q.y0) / (q.y1 - q.y0); return (e[0] * (1 - u) + e[1] * u) * (1 - v) + (e[2] * (1 - u) + e[3] * u) * v; } }
      for (i = 0; i < wedges.length; i++) h = Math.max(h, wedges[i].on(x, y)); return D.surf(x, y) + h; }
    B.out = { cam3:true, C:C, sol:B.sol, chunks:B.chunks, gm:gm, landN:landN, land:{ d:land, w:GX, h:GY, x:b[0] - st / 2, y:b[1] - st / 2, s:st }, carpet:{ d:carpet, w:NX, h:NY, x:ox, y:oy, s:cs }, shade:shade, b:b, box:[X0, Y0, X1, Y1],
      haze:haze, skyc:SK.sky, bgc:h0, night:night, blocked:blocked, groundAt:groundAt, zAt:zAt, floorAt:D.surf, deck:deck, clk:null, mill:D.mill, amb:{ water:[], lights:D.lights, anim:(LD && LD.anim) || null }, bg:BGC, ART:1, K:K, tris:(gm.n + B.sol.n) * 2 };
    project(B.out); return B.out; };
  return B;
}
function slices(C){ return window.RTT_PUTT_3D.slices(C, { mesh:builder(C), art:0.25, fx:false }); }
function render(C){ var s = slices(C), o; while (!(o = s(1e9))); return o; }

/* ------------------------------------------------------------------------------- the projection */
function project(V){
  V.pc = { e:[0, 0, 10], yaw:NORTH, pitch:0.6, f:700, W:780, H:1400, cy:0.5 };
  V.aim3 = function(){ var p = V.pc, cY = Math.cos(p.yaw), sY = Math.sin(p.yaw), cP = Math.cos(p.pitch), sP = Math.sin(p.pitch); V.F = [cY * cP, sY * cP, -sP]; V.R = [-sY, cY, 0]; V.U = [cY * sP, sY * sP, cP]; };
  V.dep = function(x, y, z){ var e = V.pc.e, F = V.F; return (x - e[0]) * F[0] + (y - e[1]) * F[1] + (z - e[2]) * F[2]; };
  V.pr = function(x, y, z){ var p = V.pc, e = p.e, dx = x - e[0], dy = y - e[1], dz = z - e[2], cz = dx * V.F[0] + dy * V.F[1] + dz * V.F[2]; if (cz < 0.3) cz = 0.3;
    return [p.W / 2 + p.f * (dx * V.R[0] + dy * V.R[1]) / cz, p.H * p.cy - p.f * (dx * V.U[0] + dy * V.U[1] + dz * V.U[2]) / cz]; };
  V.un = function(X, Y, z){ var p = V.pc, a = (X - p.W / 2) / p.f, c = (p.H * p.cy - Y) / p.f, d = [0, 1, 2].map(function(q){ return V.F[q] + V.R[q] * a + V.U[q] * c; }), t = d[2] < -1e-3 ? ((z || 0) - p.e[2]) / d[2] : 200; return [p.e[0] + d[0] * t, p.e[1] + d[1] * t]; };
  V.hid = function(x, y, z){ return V.blocked(x, y, z, V.pc.e); };
  V.se = 0.6; V.ce = 0.8; V.aim3(); }
// the camera as a painter with one size sees it: its scale and how flat the ground lies, at one point
function at(cam, x, y, z){ var V = cam.v3.base || cam.v3, p = V.pc, zz = z == null ? V.zAt(x, y) : z, d = Math.max(0.8, V.dep(x, y, zz)), dx = x - p.e[0], dy = y - p.e[1], dz = p.e[2] - zz, W = Object.create(V);
  W.base = V; W.se = clamp(dz / (Math.hypot(dx, dy, dz) || 1), 0.12, 1); W.ce = Math.sqrt(1 - W.se * W.se); return { v3:W, k:1, ox:0, oy:0, s:p.f / d, d:V.dep(x, y, zz) }; }
/* A PULL ON THE SCREEN IS A DIRECTION ON THE HOLE. The way the ground lies under the ball in this picture is asked of the
   projection itself, and turned round: so the line drawn from the ball runs exactly opposite to the pull, in any camera. */
function heading(V, x, y, dx, dy){ var z = V.zAt(x, y), h = 0.04, o = V.pr(x, y, z), a = V.pr(x + h, y, z), b = V.pr(x, y + h, z), ax = a[0] - o[0], ay = a[1] - o[1], bx = b[0] - o[0], by = b[1] - o[1], det = ax * by - bx * ay;
  if (Math.abs(det) < 1e-9) return V.pc.yaw; return Math.atan2((ax * dy - ay * dx) / det, (by * dx - bx * dy) / det); }
var wrap = function(a){ while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

/* --------------------------------------------------------------------------------- the cameras */
// a value that eases to its mark and settles without going past it, at any frame rate
function ease(s, k, to, T, dt, max){ var v = s.v[k] || 0, x = s[k], w = 2 / T, q = w * dt, e = 1 / (1 + q + 0.48 * q * q + 0.235 * q * q * q), c = x - to; if (max) c = clamp(c, -max * T, max * T); var g = x - c, t = (v + w * c) * dt; s.v[k] = (v - w * t) * e; s[k] = g + (c + t) * e; }
var KEYS = ['x', 'y', 'z', 'yaw', 'back', 'h', 'pitch', 'row', 'f'];
function pathAt(sh, t){ var p = sh.pts, i = Math.min(p.length - 1, Math.max(0, Math.floor(t * 60))); while (i > 0 && p[i][2] > t) i--; while (i < p.length - 1 && p[i + 1][2] <= t) i++; return p[i]; }
function whole(V, W, H){ var k = W + 'x' + H; if (V.wh && V.wh.k === k) return V.wh; var B = V.box, port = H > W, f = port ? W * 1.7 : H * 1.5, pitch = 0.98, cx = (B[0] + B[2]) / 2, cy = (B[1] + B[3]) / 2, cP = Math.cos(pitch), sP = Math.sin(pitch), best = null;
  for (var D = 14; D < 260 && !best; D += 1) for (var q = 0; q <= 16; q++){ var fy = B[1] + (B[3] - B[1]) * (0.3 + q * 0.03), ok = true; for (var c = 0; c < 4; c++){ var x = (c & 1 ? B[2] + 1 : B[0] - 1), y = (c & 2 ? B[3] + 1 : B[1] - 1), z = (c & 2 ? 0 : 2.6), dx = x - cx, dy = y - (fy + D * cP), dz = z - (0.95 + D * sP), cz = -dy * cP - dz * sP; if (cz < 1){ ok = false; break; } var sx = f * dx / cz / W, sy = 0.52 - f * (-dy * sP + dz * cP) / cz / H; if (Math.abs(sx) > 0.47 || sy < 0.09 || sy > 0.95){ ok = false; break; } }
      if (ok){ best = { k:k, x:cx, y:fy, z:0.95, yaw:NORTH, back:D * cP, h:D * sP, pitch:pitch, row:0.52, f:f }; break; } }
  return V.wh = best || { k:k, x:cx, y:cy, z:0.95, yaw:NORTH, back:80, h:120, pitch:pitch, row:0.5, f:f }; }
// camera A: north up as today, lower and with depth, a little of the way ahead in the frame
function poseA(V, q, s){ var W = q.W, H = q.H, port = H > W, B = V.box, f = port ? W * 1.5 : H * 1.35, el = 0.64, wide = clamp(B[2] - B[0] + 3, 15, 22), D = port ? wide * f / W : 24, lm = port ? 6.5 : 5, tx, ty;
  if (q.shot){ var a = pathAt(q.shot, q.el + 0.55); tx = a[0]; ty = a[1]; lm = 4; } else { tx = q.cup[0]; ty = q.cup[1]; }
  var dx = tx - q.ball[0], dy = ty - q.ball[1], L = Math.hypot(dx, dy) || 1, l = Math.min(L * 0.5, lm), els = [0.64, 0.82, 1.02], i, cn = Math.hypot(q.cup[0] - q.ball[0], q.cup[1] - q.ball[1]) < 7;
  // a ball (or the cup it is close to) behind a block: the camera stands up until it can be seen
  for (i = 0; i < 2; i++){ var o = [Math.cos(els[i]) * D, Math.sin(els[i]) * D]; if (!V.blocked(q.ball[0], q.ball[1], q.gz + 0.2, [q.ball[0], q.ball[1] + o[0], q.gz + o[1]], 1) && !(cn && V.blocked(q.cup[0], q.cup[1], q.gz + 0.1, [q.cup[0], q.cup[1] + o[0], q.gz + o[1]], 1))) break; }
  if (s.elI == null || i > s.elI || q.now - s.elAt > 600){ s.elI = i; s.elAt = q.now; } else if (i === s.elI) s.elAt = q.now; el = els[s.elI];
  return { x:q.ball[0] + dx / L * l * (port ? 0.6 : 1), y:q.ball[1] + dy / L * l, z:q.gz, yaw:NORTH, back:D * Math.cos(el), h:D * Math.sin(el), pitch:el - 0.04, row:0.56, f:f }; }
// camera B: behind the ball, looking where it is going
var SPOTS = [[8.4, 5.2], [7.2, 6], [5.8, 7.2], [4.2, 8.4], [2.4, 9], [0.9, 9.6]];
function poseB(V, q, s){ var W = q.W, H = q.H, port = H > W, f = port ? W * 0.95 : Math.min(W * 0.62, H * 1.15), yaw = s.head, near = Math.hypot(q.cup[0] - q.ball[0], q.cup[1] - q.ball[1]), i;
  if (q.shot){ var left = q.shot.t - q.el, a = pathAt(q.shot, Math.min(q.shot.t, q.el + 0.85)), dx = a[0] - q.ball[0], dy = a[1] - q.ball[1];
    if (q.shot.holed && left < 0.9){} else if (left < 0.7 && !q.shot.water && !q.shot.out){ if (near > 0.6) yaw = Math.atan2(q.cup[1] - q.shot.rest[1], q.cup[0] - q.shot.rest[0]); } else if (Math.hypot(dx, dy) > 0.7) yaw = Math.atan2(dy, dx); }
  else if (q.state === 'aim'){ if (q.view){ s.yaw0 = s.yaw; } else if (q.aim2){ yaw = q.held && !q.look ? s.head : q.aim; s.yaw0 = s.yaw; } else if (q.held && q.drag){ var th = wrap(q.aim - s.yaw), g = th - clamp(th, -0.36, 0.36); yaw = q.pow > 0.05 ? s.yaw0 + g : s.yaw; } else { yaw = q.aim; s.yaw0 = s.yaw; } }
  s.head = yaw;
  if (q.view) return frameB(V, q, s, yaw, near);
  // the lowest place to stand that sees the ball: a block or a rail behind it lifts the camera over
  var pick = SPOTS.length - 1; for (i = 0; i < SPOTS.length; i++){ var e = [q.ball[0] - Math.cos(yaw) * SPOTS[i][0], q.ball[1] - Math.sin(yaw) * SPOTS[i][0], q.gz + SPOTS[i][1]]; if (!V.blocked(q.ball[0], q.ball[1], q.gz + 0.3, e, 1)){ pick = i; break; } }
  if (s.spot == null || pick > s.spot) { s.spot = pick; s.spotAt = q.now; } else if (pick < s.spot && q.now - s.spotAt > 500){ s.spot = pick; s.spotAt = q.now; } else if (pick === s.spot) s.spotAt = q.now;
  var sp = SPOTS[s.spot], back = sp[0], h = sp[1], pitch = port ? 0.35 : 0.28, row = port ? 0.7 : 0.72, el = Math.atan2(h, back); if (near < 7){ var c = 1 - near / 7; back -= c * 1.6; h += c * 0.5; pitch += c * 0.16; row -= c * 0.06; }
  pitch += Math.max(0, el - 0.55) * 0.75; row -= Math.max(0, el - 0.55) * 0.12; if (q.shot){ back += 0.8; h += 0.4; }
  return { x:q.ball[0], y:q.ball[1], z:q.gz + (q.bz || 0) * 0.5, yaw:yaw, back:back, h:h, pitch:pitch, row:row, f:f }; }
/* THE SECOND ROUND'S STAND (the owner, 2026-12-25: B "spins a little too much and it's a tad tad too low", and he wants to pan
   round it). The same lens and the same distance, a step higher and looking down a little more: view 1 is a tenth higher, 2 a fifth.
   IT TURNS AS LITTLE AS IT CAN. A pull never turns it, unless the line would leave the picture, and then slowly and only that far.
   A roll is followed by moving, not turning: it turns only once the ball has run straight for a while after its last bounce, by
   the part that is past TURN_FREE, no quicker than TURN_ROLL, and never round for a ball that comes back toward it. A view the
   player chose (q.cv) is never turned at all. What stands between it and the ball is seen through, so a tight pen no longer
   throws it overhead. */
var LIFT = [1, 1.1, 1.2], TURN_ROLL = 0.42, TURN_FREE = 0.3, TURN_LINE = 0.4, TURN_NEXT = 0.95;
/* WHERE IT STANDS (the owner, 2026-12-29: "The camera angle is too low"). h feet up and back feet behind the ball, looking down by pitch,
   the ball at row of the way down the screen, through a lens of f. Each is [upright, on its side]: a wide screen is short, so there it
   lifts less and sees wider, or the far end of the hole goes off the top. std is a higher stand than the one he had (low), so more of the
   carpet ahead and the cup are in the picture. ?cam=low is that one and ?cam=high goes a step further, to compare. */
var STANDS = { low:{ h:[5.72, 5.72], back:[8.4, 8.4], pitch:[0.58, 0.48], row:[0.72, 0.73], f:[1, 1] }, std:{ h:[7.2, 6.6], back:[8.8, 8.8], pitch:[0.68, 0.54], row:[0.73, 0.78], f:[1, 0.88] }, high:{ h:[8.8, 7.6], back:[9.2, 9.2], pitch:[0.78, 0.6], row:[0.74, 0.81], f:[1, 0.8] } };
var STAND = STANDS[(typeof location !== 'undefined' && (/[?&]cam=(low|high)(&|$)/.exec(location.search || '') || [])[1]) || 'std'];
function frameB(V, q, s, yaw0, near){ var W = q.W, H = q.H, port = H > W, T = STAND, o = port ? 0 : 1, f = (port ? W * 0.95 : Math.min(W * 0.62, H * 1.15)) * T.f[o], up = LIFT[q.view] || 1.1, yaw = s.yawT == null ? s.yaw : s.yawT, r, t = 0.8, cap = TURN_NEXT;
  if (yaw == null) yaw = q.aim;
  if (q.cv){ yaw = q.cv.yaw; t = q.look ? 0.08 : 0.6; cap = q.look ? 0 : 1.6; }
  else if (q.shot){ cap = TURN_ROLL; t = 0.9; var a = pathAt(q.shot, q.el - 0.4), b = pathAt(q.shot, q.el), c = pathAt(q.shot, Math.min(q.shot.t, q.el + 0.5)), d1 = Math.atan2(b[1] - a[1], b[0] - a[0]), d2 = Math.atan2(c[1] - b[1], c[0] - b[0]);
    if (q.el > 0.5 && Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.5 && Math.hypot(c[0] - b[0], c[1] - b[1]) > 0.5 && Math.abs(wrap(d2 - d1)) < 0.2){ r = wrap(d1 - s.yaw); if (Math.abs(r) < 1.9) yaw = s.yaw + r - clamp(r, -TURN_FREE, TURN_FREE); else yaw = s.yaw; } }
  else if (q.state === 'aim'){ if (q.held){ r = wrap(q.aim - s.yaw); yaw = s.yaw + (q.pow > 0 ? r - clamp(r, port ? -0.68 : -1, port ? 0.68 : 1) : 0); cap = TURN_LINE; t = 0.6; } else { yaw = q.aim; t = q.look ? 0.08 : 0.75; cap = q.look ? 0 : TURN_NEXT; } }
  s.yawT = yaw; s.cap = cap; s.tau = t;
  var hh = T.h[o] * up / 1.1, back = T.back[o], pitch = T.pitch[o] + (up - 1.1) * 1.2, row = T.row[o], st = V.blocked(q.ball[0], q.ball[1], q.gz + 0.35, [q.ball[0] - Math.cos(yaw) * back, q.ball[1] - Math.sin(yaw) * back, q.gz + hh], 1) ? 1 : 0;
  if (s.spot == null || s.spot > 1 || st > s.spot || q.now - s.spotAt > 900){ s.spot = st; s.spotAt = q.now; } else if (st === s.spot) s.spotAt = q.now;
  if (s.spot){ hh += 1.6; back -= 0.6; pitch += 0.12; }
  var n = clamp(1 - near / 7, 0, 1); back -= n * 1.2; hh += n * 0.3; pitch += n * 0.1; row -= n * 0.04; if (q.shot){ back += 0.7; hh += 0.6; pitch += 0.05; }
  // the player's own tilt: round the ball at the same distance, never lower than a rail's height over the carpet
  if (q.cv && q.cv.tilt){ var D = Math.hypot(back, hh), el = clamp(Math.atan2(hh, back) + q.cv.tilt, 0.34, 1.15); pitch += (el - Math.atan2(hh, back)) * 0.9; back = D * Math.cos(el); hh = D * Math.sin(el); }
  return { x:q.ball[0], y:q.ball[1], z:q.gz + (q.bz || 0) * 0.5, yaw:yaw, back:back, h:hh, pitch:pitch, row:row, f:f }; }
/* THE CAMERA GETS ROUND TO FACE THE HOLE AT ONCE (the owner, 2026-12-28: "The automatic panning to get you to face the hole needs
   to be much much faster"). Every move it makes on its own while a putt is waiting goes through panTo: in from the look at the whole
   hole, round to the cup once the ball has stopped (or gone back after water), Face the cup, a pull called off, and in and out of
   View. These are all its times, in ms on the clock, so a slow phone is no slower to turn:
     hold    the whole hole is shown this long as a hole starts, or starts again
     sweep   down from there to the ball, and in and out of View
     least   the smallest move, and turn is added for half a circle (330 in all), far for a ball PAN_FAR ft away or more
   It leaves softly and lands without a stop. It holds nothing up: a pull begun part way is measured from where the camera is going
   (facing), and the pan finishes under it. The roll is still followed by TURN_ROLL, and a pull still turns it by TURN_LINE. */
var PAN = { hold:350, sweep:450, least:120, turn:210, far:120 }, PAN_FAR = 20;
function panMs(turn, dist, sweep){ return sweep ? PAN.sweep : PAN.least + Math.max(PAN.turn * Math.min(1, Math.abs(turn) / Math.PI), PAN.far * Math.min(1, dist / PAN_FAR)); }
function panEase(u){ var o = 1 - Math.pow(1 - clamp(u, 0, 1), 1.5); return o * o * (3 - 2 * o); }
function facing(P){ var s = P.cam3; return s && s.pan ? s.pan.yaw : s && s.over && !P.overview ? P.aimAng : P.v3.pc.yaw; }
// one frame of a pan, begun here if there is one to make: true while it has the camera
function panTo(s, w, q){ var A = s.pan, k, swung = s.was !== undefined && s.was !== s.over;
  if (q.state !== 'aim' || (q.look && !s.over)){ s.pan = null; return false; }
  if (swung || (!A && !s.over && (s.st !== 'aim' || (!q.held && Math.abs(wrap(w.yaw - s.yaw)) > 0.02)))){ A = s.pan = { t0:s.last0, sweep:swung, from:{}, yaw:q.held && q.P.ci ? q.P.ci.yaw0 : w.yaw }; for (k = 0; k < KEYS.length; k++) A.from[KEYS[k]] = s[KEYS[k]]; s.v = {}; }
  if (!A) return false; if (!q.held || s.over) A.yaw = w.yaw;
  var turn = wrap(A.yaw - A.from.yaw), u = (q.now - A.t0) / panMs(turn, Math.hypot(w.x - A.from.x, w.y - A.from.y), A.sweep), e = panEase(u);
  for (k = 0; k < KEYS.length; k++) s[KEYS[k]] = A.from[KEYS[k]] + (w[KEYS[k]] - A.from[KEYS[k]]) * e; s.yaw = A.from.yaw + turn * e;
  if (u >= 1) s.pan = null; return true; }
function drive(V, q){ var s = q.P.cam3, first = !s; if (first){ s = q.P.cam3 = { v:{}, born:q.now, head:q.aim, yaw0:q.aim }; } if (q.held) s.born = -1e9;   // a touch ends the opening look for good
  s.over = !!q.overview || (q.now - s.born < (q.mode === 'b' && q.view ? PAN.hold : 1500) && q.state === 'aim' && !q.held && !q.P.strokes && !q.skipIntro);
  var po = q.mode === 'b' ? poseB(V, q, s) : poseA(V, q, s), w = s.over ? whole(V, q.W, q.H) : po, dt = first ? 0 : clamp((q.now - s.last) / 1000, 0, 0.05), k; s.last0 = first ? q.now : Math.max(s.last, q.now - 34); s.last = q.now;
  if (first || s.size !== q.W + 'x' + q.H){ for (k = 0; k < KEYS.length; k++) s[KEYS[k]] = w[KEYS[k]]; s.v = {}; s.pan = null; s.size = q.W + 'x' + q.H; }
  else if (q.mode === 'b' && q.view && s.wasM === q.mode && panTo(s, w, q)){}
  else { var turn = s.yaw + wrap(w.yaw - s.yaw), sw = q.now - (s.swAt || -1e9) < 1300; if (s.was !== undefined && (s.was !== s.over || s.wasM !== q.mode)) s.swAt = q.now, sw = true;
    var ft = sw ? 0.42 : q.shot ? (q.mode === 'b' ? 0.2 : 0.26) : 0.34; ease(s, 'x', w.x, ft, dt); ease(s, 'y', w.y, ft, dt); ease(s, 'z', w.z, 0.35, dt); if (q.view && q.mode === 'b' && !s.over && !sw){ var y0 = s.yaw; ease(s, 'yaw', turn, s.tau, dt, s.cap); if (s.cap){ var ym = s.cap * dt; if (Math.abs(s.yaw - y0) > ym){ s.yaw = y0 + clamp(s.yaw - y0, -ym, ym); s.v.yaw = clamp(s.v.yaw, -s.cap, s.cap); } } } else ease(s, 'yaw', turn, sw ? 0.45 : q.look ? 0.09 : q.held ? 0.3 : 0.5, dt, q.look ? 0 : q.view ? 1.6 : 2.6);
    for (k = 4; k < KEYS.length; k++) ease(s, KEYS[k], w[KEYS[k]], sw ? 0.45 : q.look ? 0.1 : 0.6, dt); }
  s.was = s.over; s.wasM = q.mode; s.st = q.state;
  var p = V.pc; p.W = q.W; p.H = q.H; p.yaw = s.yaw; p.pitch = s.pitch; p.f = s.f; p.e = [s.x - Math.cos(s.yaw) * s.back, s.y - Math.sin(s.yaw) * s.back, s.z + s.h];
  var gnd = V.groundAt(p.e[0], p.e[1]); if (gnd > -10 && p.e[2] < gnd + 1.6) p.e[2] = gnd + 1.6;   // never under a hill
  p.cy = s.row - s.f * Math.tan(Math.atan2(p.e[2] - s.z, s.back) - s.pitch) / q.H; V.aim3(); V.ball = [q.ball[0], q.ball[1], q.gz]; V.over = s.over; V.see = !!q.view && q.mode === 'b' && !s.over; }

/* ------------------------------------------------------------------------------------- the GL */
var G = null, dead = false;
var HEAD = '#version 300 es\nprecision highp float;\n', FOG = 'uniform vec3 uHaze;uniform vec2 uFog;uniform vec2 uRes;\nvec3 haze(vec3 c,float d){float f=max(0.,d-uFog.x)/uFog.y;f*=f;return mix(c,uHaze,f/(.55+f));}\nvec3 vig(vec3 c){vec2 q=gl_FragCoord.xy/uRes-vec2(.5,.48);q*=vec2(.92,.8);float v=clamp((dot(q,q)-.15)*2.2,0.,1.);return mix(c,vec3(.03,.04,.09),v*.3);}\n';
var VS = HEAD + 'layout(location=0) in vec3 p;layout(location=1) in vec4 c;uniform mat4 uM;out vec4 vC;out vec3 vP;out float vD;void main(){gl_Position=uM*vec4(p,1.);vC=c;vP=p;vD=gl_Position.w;}';
var FS_S = HEAD + FOG + 'in vec4 vC;in vec3 vP;in float vD;uniform vec4 uClear;uniform vec4 uTR;uniform sampler2D uShade;out vec4 o;\n' +
  'float bay(vec2 q){ivec2 i=ivec2(q)&3;int k=i.x+i.y*4;int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(m[k])+.5)/16.;}\n' +
  'void main(){vec3 c=vC.rgb;float nr=1.-smoothstep(8.,34.,vD);vec3 g=floor(vP*8.+.01);g=fract(g*.1031);g+=dot(g,g.zyx+31.32);float n=fract((g.x+g.y)*g.z);c*=.985-n*.07*nr;if(vC.a<.999&&vC.a>.9)c*=texture(uShade,(vP.xy-uTR.xy)/uTR.zw).r;\n' +
  // what stands between the camera and the ball dissolves: the ball is never lost behind a tree
  '#ifdef CLEAR\nif(uClear.w>0.){float a=smoothstep(uClear.w*.62,uClear.w*.93,vD),k=1.-uClear.z;if(uClear.y>0.)a=step(uClear.w-.25,vD);float side=smoothstep(.30*k,.52*k,abs(gl_FragCoord.x/uRes.x-uClear.x));a=max(max(a,side*smoothstep(1.5,5.,vD)),uClear.y);if(a<bay(gl_FragCoord.xy))discard;}\n#endif\n' +
  'o=vec4(vig(haze(c,vD)),1.);}';
var FS_G = HEAD + FOG + 'in vec4 vC;in vec3 vP;in float vD;uniform sampler2D uT;uniform vec4 uTR;uniform vec4 uB;uniform vec3 uBg;uniform vec3 uSky;uniform vec3 uE;uniform float uTime;uniform float uEdge;out vec4 o;\n' +
  'float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}\n' +
  'void main(){vec4 t=texture(uT,(vP.xy-uTR.xy)/uTR.zw);vec3 c=t.rgb;float near=1.-smoothstep(9.,34.,vD);\n' +
  'c*=1.+(h2(floor(vP.xy*16.))-.5)*.075*near;\n' +
  'if(t.a<.5){vec3 v=normalize(uE-vP);float fr=.10+.55*pow(1.-clamp(v.z,0.,1.),3.);c=mix(c,uSky,fr);vec2 w=floor(vP.xy*8.)/8.;float r=sin(w.x*2.1+w.y*3.7+uTime*1.1)+sin(w.x*-3.3+w.y*2.3-uTime*1.4)+sin(w.y*5.1+uTime*.8);c*=1.+r*.022;c+=step(2.55,r)*vec3(.24,.26,.28)*(1.-smoothstep(20.,60.,vD));}\n' +
  'if(uEdge>.5){float e=min(min(vP.x-uB.x,uB.z-vP.x),min(vP.y-uB.y,uB.w-vP.y));c=mix(uBg,c,smoothstep(0.,9.,e));}\n' +
  'o=vec4(vig(haze(c,vD)),1.);}';
var VS_K = HEAD + 'out vec2 q;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);q=p;gl_Position=vec4(p,.99999,1.);}';
var FS_K = HEAD + FOG + 'in vec2 q;uniform vec3 uF,uR,uU,uSky,uBg;uniform vec4 uL;uniform float uNight;out vec4 o;\n' +
  'uniform sampler2D uT;void main(){vec3 d=normalize(uF+uR*(q.x*uL.x)+uU*((q.y-uL.z)*uL.y));float e=d.z;if(e<0.){o=vec4(vig(uHaze),1.);return;}vec3 c=mix(uHaze,uSky,smoothstep(0.,.22,e));vec4 t=texture(uT,vec2(atan(d.y,d.x)/6.28318+.5,e));\n' +
  'c=uNight>.5?c+vec3(.8,.85,1.)*t.b*smoothstep(.05,.2,e):mix(c,vec3(1.),t.r);if(e<t.g*.1)c=mix(uHaze,uBg,e<t.g*.055?.34:.22);o=vec4(vig(c),1.);}';
// the sky, painted once: clouds in r, the far hills' line in g, the stars in b. Round the compass by height
function skyPic(){ var W = 512, H = 128, D = new Uint8Array(W * H * 4), L = function(x, y, w){ var i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, m = function(a){ return ((a % w) + w) % w; }; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (hq(m(i), j, 5) * (1 - f) + hq(m(i + 1), j, 5) * f) * (1 - g) + (hq(m(i), j + 1, 5) * (1 - f) + hq(m(i + 1), j + 1, 5) * f) * g; }, ss = function(a, b, v){ v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  for (var x = 0; x < W; x++){ var hl = 0.3 + 0.4 * L(x / W * 24, 1, 24) + 0.12 * L(x / W * 120, 2, 120); for (var y = 0; y < H; y++){ var e = (y + 0.5) / H, k = L(x / W * 22, e * 9, 22) * 0.62 + L(x / W * 60, e * 24, 60) * 0.26 + L(x / W * 130, e * 54, 130) * 0.12, o = (y * W + x) * 4; D[o] = 255 * (ss(0.56, 0.6, k) * 0.5 + ss(0.63, 0.67, k) * 0.35) * ss(0.05, 0.14, e) * (1 - ss(0.45, 0.75, e)); D[o + 1] = 255 * hl; D[o + 2] = hq(x, y, 77) > 0.9965 ? 255 : 0; D[o + 3] = 255; } }
  return { w:W, h:H, d:new Uint32Array(D.buffer) }; }
function prog(gl, v, f){ var p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function(q){ var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }); gl.linkProgram(p);
  var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (var i = 0; i < n; i++){ var a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p:p, u:u }; }
function setup(){ if (G || dead) return G; var cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha:false, antialias:(window.devicePixelRatio || 1) < 2, depth:true, stencil:false, powerPreference:'high-performance' }); if (!gl){ dead = true; return null; }
  try{ G = { cv:cv, gl:gl, S:prog(gl, VS, FS_S), L:prog(gl, VS, FS_S.replace('precision', '#define CLEAR\nprecision')), tk:gl.createTexture(), G:prog(gl, VS, FS_G), K:prog(gl, VS_K, FS_K), idx:gl.createBuffer(), idxN:0, vs:gl.createBuffer(), vg:gl.createBuffer(), vd:gl.createBuffer(), tl:gl.createTexture(), tc:gl.createTexture(), ts:gl.createTexture(), as:gl.createVertexArray(), ag:gl.createVertexArray(), ad:gl.createVertexArray(), ak:gl.createVertexArray(), scale:1, on:null }; }
  catch(e){ try{ console.warn('putt cameras', e); }catch(_){} dead = true; G = null; return null; }
  var kp = skyPic(); tex(G, G.tk, kp.w, kp.h, kp.d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  cv.className = 'pt-gl'; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  cv.addEventListener('webglcontextlost', function(e){ e.preventDefault(); dead = true; G = null; if (cv.parentNode) cv.parentNode.removeChild(cv); }); return G; }
function ok(){ return !dead && !!setup(); }
function attach(stage){ var g = setup(); if (!g || !stage) return; if (g.cv.parentNode !== stage) stage.insertBefore(g.cv, stage.firstChild); }   // behind everything on the stage. putt.js already has hold of its own canvas
function detach(){ if (G && G.cv.parentNode) G.cv.parentNode.removeChild(G.cv); }
function indices(g, n){ if (n <= g.idxN) return; var gl = g.gl, I = new Uint32Array(n * 6); for (var i = 0, o = 0; i < n; i++){ var v = i * 4; I[o++] = v; I[o++] = v + 1; I[o++] = v + 2; I[o++] = v; I[o++] = v + 2; I[o++] = v + 3; } gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.idx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); g.idxN = n; }
function layout(g, vao, buf){ var gl = g.gl; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 16, 12); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.idx); gl.bindVertexArray(null); }
function tex(g, t, w, h, d, one){ var gl = g.gl; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); if (one) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, d); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(d.buffer));
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, one ? gl.LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  var an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an && !one) gl.texParameteri(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
function use(g, V){ if (g.on === V) return; var gl = g.gl; indices(g, Math.max(V.sol.n, V.gm.n, 512));
  gl.bindBuffer(gl.ARRAY_BUFFER, g.vs); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(V.sol.buf, 0, V.sol.n * 64), gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, g.vg); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(V.gm.buf, 0, V.gm.n * 64), gl.STATIC_DRAW);
  layout(g, g.as, g.vs); layout(g, g.ag, g.vg); layout(g, g.ad, g.vd); tex(g, g.tl, V.land.w, V.land.h, V.land.d); tex(g, g.tc, V.carpet.w, V.carpet.h, V.carpet.d); tex(g, g.ts, V.carpet.w, V.carpet.h, V.shade, 1); g.on = V; }
function matrix(V){ var p = V.pc, e = p.e, n = 0.4, f = 900, a = 2 * p.f / p.W, b = 2 * p.f / p.H, o = 1 - 2 * p.cy, F = V.F, R = V.R, U = V.U, q = (f + n) / (f - n), w = -2 * f * n / (f - n), dt = function(v){ return -(v[0] * e[0] + v[1] * e[1] + v[2] * e[2]); }, r = dt(R), u = dt(U), z = dt(F), m = new Float32Array(16);
  for (var i = 0; i < 3; i++){ m[i * 4] = a * R[i]; m[i * 4 + 1] = b * U[i] + o * F[i]; m[i * 4 + 2] = q * F[i]; m[i * 4 + 3] = F[i]; } m[12] = a * r; m[13] = b * u + o * z; m[14] = q * z + w; m[15] = z; return m; }
// what moves and stands up: a bar from a to b, a post, a flat vane. Lit by the same light as the rest
function packed(c, m){ var q = rgbOf(c); return graded(clamp(q[0] * m, 0, 255), clamp(q[1] * m, 0, 255), clamp(q[2] * m, 0, 255), 255); }
var DYN = new Mesh(256);
function bar(x0, y0, x1, y1, w, za, zb, h, top, sd){ var dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2, ex = dx / L * w * 0.3, ey = dy / L * w * 0.3; x0 -= ex; y0 -= ey; x1 += ex; y1 += ey;
  var P = [[x0 + nx, y0 + ny, za], [x1 + nx, y1 + ny, zb], [x1 - nx, y1 - ny, zb], [x0 - nx, y0 - ny, za]], up = function(p){ return [p[0], p[1], p[2] + h]; }, T = P.map(up); DYN.quad(T[0], T[1], T[2], T[3], packed(top, 1.05));
  for (var i = 0; i < 4; i++){ var a = P[i], b = P[(i + 1) % 4], fx = b[1] - a[1], fy = a[0] - b[0], l = Math.hypot(fx, fy) || 1, s = 0.92 - (fx / l * 0.7 + fy / l * 0.5) * 0.14 * (i % 2 ? 1 : 1); DYN.quad(a, b, T[(i + 1) % 4], T[i], packed(sd, s * 0.8), packed(sd, s)); } }
function post(x, y, r, z, h, top, sd){ for (var i = 0; i < 10; i++){ var a = i / 10 * 6.2832, b = (i + 1) / 10 * 6.2832, p = [x + Math.cos(a) * r, y + Math.sin(a) * r, z], q = [x + Math.cos(b) * r, y + Math.sin(b) * r, z], P = [p[0], p[1], z + h], Q = [q[0], q[1], z + h]; DYN.quad(p, q, Q, P, packed(sd, 0.9 - Math.cos(a) * 0.1)); DYN.quad(P, Q, [x, y, z + h], [x, y, z + h], packed(top, 1.05)); } }
function vane(a, b, c, d, col){ DYN.quad(a, b, c, d, packed(col, 1)); }
// a bridge's deck (putt.js deckAt): its top is the plane the ball rolls on, in five planks, and its thickness hangs under it
function deck(c){ var T = 0.14, at = function(u, v, z){ var p = [0, 0, z]; for (var i = 0; i < 3; i++) p[i] += (c[0][i] * (1 - u) + c[1][i] * u) * (1 - v) + (c[3][i] * (1 - u) + c[2][i] * u) * v; return p; }, top = '#8a6a44', side = '#5a4128', i;
  for (i = 0; i < 5; i++){ var a = i / 5, b = (i + 1) / 5, g = i ? 0.012 : 0; if (i) DYN.quad(at(0, a - g, 0), at(1, a - g, 0), at(1, a + g, 0), at(0, a + g, 0), packed('#3b2a18', 1)); DYN.quad(at(0, a + g, 0), at(1, a + g, 0), at(1, b - (i < 4 ? 0.012 : 0), 0), at(0, b - (i < 4 ? 0.012 : 0), 0), packed(top, i % 2 ? 1.02 : 1.09)); }
  [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 1], [0, 0, 1, 0]].forEach(function(e){ DYN.quad(at(e[0], e[1], -T), at(e[2], e[3], -T), at(e[2], e[3], 0), at(e[0], e[1], 0), packed(side, 0.95)); }); DYN.quad(at(0, 0, -T), at(1, 0, -T), at(1, 1, -T), at(0, 1, -T), packed(side, 0.85)); }
function begin(){ DYN.n = 0; }
function draw(V, q){ var g = setup(); if (!g) return false; var gl = g.gl, W = Math.max(2, Math.round(q.W * g.scale)), H = Math.max(2, Math.round(q.H * g.scale)), i; if (g.cv.width !== W || g.cv.height !== H){ g.cv.width = W; g.cv.height = H; }
  use(g, V); gl.viewport(0, 0, W, H); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT);
  var m = matrix(V), c = function(a){ return [a[0] / 255, a[1] / 255, a[2] / 255]; }, hz = c(V.haze), sky = V.night ? [hz[0] * 0.5, hz[1] * 0.5, hz[2] * 0.6 + 0.05] : [0.40, 0.66, 0.92], p = V.pc, bd0 = (V.skyc && (sky = V.skyc)), bd = V.dep(V.ball[0], V.ball[1], V.ball[2] + 0.2), fog0 = bd + (V.over ? 60 : 14), bs = V.pr(V.ball[0], V.ball[1], V.ball[2]);
  var bg = [0, 1, 2].map(function(k){ return clamp(V.bgc[k] / 255, 0, 1); }), tm = q.now / 1000 % 1000;
  function common(P){ gl.useProgram(P.p); gl.uniform3fv(P.u.uHaze, hz); gl.uniform2f(P.u.uFog, fog0, V.night ? 95 : 80); gl.uniform2f(P.u.uRes, W, H); if (P.u.uM) gl.uniformMatrix4fv(P.u.uM, false, m); if (P.u.uSky) gl.uniform3fv(P.u.uSky, sky); if (P.u.uTime) gl.uniform1f(P.u.uTime, tm); if (P.u.uBg) gl.uniform3fv(P.u.uBg, bg); }
  function chunk(a, n){ gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_INT, a * 24); }
  gl.activeTexture(gl.TEXTURE0);
  // the hole first and the land after it, so what is hidden is never painted
  function solids(P){ common(P); gl.uniform4f(P.u.uTR, V.carpet.x, V.carpet.y, V.carpet.w * V.carpet.s, V.carpet.h * V.carpet.s); gl.uniform1i(P.u.uShade, 0); if (P.u.uClear) gl.uniform4f(P.u.uClear, bs[0] / p.W, 0, 0, V.over ? 0 : bd); }
  solids(g.S); gl.bindTexture(gl.TEXTURE_2D, g.ts);
  if (DYN.n){ gl.bindBuffer(gl.ARRAY_BUFFER, g.vd); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(DYN.buf, 0, DYN.n * 64), gl.DYNAMIC_DRAW); gl.bindVertexArray(g.ad); chunk(0, DYN.n); }
  gl.bindVertexArray(g.as); var drawn = 0, hx = p.W / 2 / p.f, tU = p.cy * p.H / p.f, tD = (1 - p.cy) * p.H / p.f, sx = Math.sqrt(1 + hx * hx), su = Math.sqrt(1 + tU * tU), sd = Math.sqrt(1 + tD * tD);
  function seen(k){ if (!k.c) return true; var dx = k.c[0] - p.e[0], dy = k.c[1] - p.e[1], dz = k.c[2] - p.e[2], cz = dx * V.F[0] + dy * V.F[1] + dz * V.F[2], cx = dx * V.R[0] + dy * V.R[1], cu = dx * V.U[0] + dy * V.U[1] + dz * V.U[2]; return cz > -k.r && Math.abs(cx) - cz * hx < k.r * sx && cu - cz * tU < k.r * su && -cu - cz * tD < k.r * sd; }
  // a piece of the hole that stands on the line from the camera to the ball
  function inWay(k){ var ax = V.ball[0], ay = V.ball[1], ex = p.e[0] - ax, ey = p.e[1] - ay, l2 = ex * ex + ey * ey || 1, t = clamp(((k.c[0] - ax) * ex + (k.c[1] - ay) * ey) / l2, 0.03, 1), dx = k.c[0] - ax - ex * t, dy = k.c[1] - ay - ey * t; return Math.abs(dx) < k.hx + 0.25 && Math.abs(dy) < k.hy + 0.25 && V.ball[2] + (p.e[2] - V.ball[2]) * t < k.c[2] + k.r + 1; }
  // 0 the hole's own, 1 the land behind the ball, 2 the land that may stand between it and the camera, which can dissolve
  for (i = 0; i < V.chunks.length; i++){ var k = V.chunks[i]; k.on = !seen(k) ? -1 : !k.land ? (V.see && k.own && (!k.past || (!V.air && k.past(V.ball[0], V.ball[1]))) && inWay(k) ? 3 : 0) : V.over || V.dep(k.c[0], k.c[1], k.c[2]) - k.r > bd ? 1 : 2; }
  for (var ps = 0; ps < 4; ps++){ if (ps === 2) solids(g.L); if (ps === 3){ solids(g.L); gl.uniform4f(g.L.u.uClear, bs[0] / p.W, 0.3, 0.45, bd); } var a = -1, n = 0; for (i = 0; i < V.chunks.length; i++){ k = V.chunks[i]; if (k.on !== ps) continue; drawn += k.n; if (a >= 0 && a + n === k.a) n += k.n; else { if (n) chunk(a, n); a = k.a; n = k.n; } } if (n) chunk(a, n); }
  common(g.G); gl.uniform1i(g.G.u.uT, 0); gl.uniform3fv(g.G.u.uE, p.e); gl.uniform4f(g.G.u.uB, V.b[0], V.b[1], V.b[2], V.b[3]); gl.bindVertexArray(g.ag);
  [[V.carpet, g.tc, V.landN, V.gm.n - V.landN, 0], [V.land, g.tl, 0, V.landN, 1]].forEach(function(r){ var T = r[0]; gl.uniform4f(g.G.u.uTR, T.x, T.y, T.w * T.s, T.h * T.s); gl.uniform1f(g.G.u.uEdge, r[4]); gl.bindTexture(gl.TEXTURE_2D, r[1]); if (r[3]) chunk(r[2], r[3]); });
  common(g.K); gl.uniform3fv(g.K.u.uF, V.F); gl.uniform3fv(g.K.u.uR, V.R); gl.uniform3fv(g.K.u.uU, V.U); gl.uniform4f(g.K.u.uL, hx, p.H / 2 / p.f, 1 - 2 * p.cy, 0); gl.uniform1f(g.K.u.uNight, V.night ? 1 : 0); gl.uniform1i(g.K.u.uT, 0); gl.bindTexture(gl.TEXTURE_2D, g.tk); gl.bindVertexArray(g.ak); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
  V.drawn = drawn * 2 + V.gm.n * 2;
  // a device that cannot hold the rate is given fewer pixels, never fewer frames
  if (q.dt > 0 && q.dt < 200 && !q.fixed){ g.avg = (g.avg || 16) * 0.93 + q.dt * 0.07; g.cnt = (g.cnt || 0) + 1; if (g.cnt > 40 && g.avg > 25 && g.scale > 0.5){ g.scale = Math.max(0.5, g.scale * 0.82); g.cnt = 0; g.avg = 16; } }
  return true; }
/* WHAT LIES FLAT ON THE CARPET IS PAINTED OVER THE PICTURE, so the rails and the blocks are cut back out of it: a raft or a
   river then passes behind the rail, as it should. Anything low on the ground that a standing thing covers is behind it. */
function hull(P){ P.sort(function(a, b){ return a[0] - b[0] || a[1] - b[1]; }); var H = [], half = function(it){ var s = H.length; for (var i = 0; i < P.length; i++){ var p = P[it ? P.length - 1 - i : i]; while (H.length >= s + 2){ var a = H[H.length - 2], b = H[H.length - 1]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; H.pop(); } H.push(p); } H.pop(); }; half(0); half(1); return H; }
function cutOut(ctx, V, d0, d1){ var C = V.C, L = V.cuts; if (!L){ L = V.cuts = []; C.edges.forEach(function(e){ var dx = e[2] - e[0], dy = e[3] - e[1], l = Math.hypot(dx, dy); if (l < 1e-6) return; dx /= l; dy /= l; var x = 0.3, ps = (C.polys || [C.poly]).map(function(p){ return p.pts || p; }), sg = window.RTT_PUTT.inAny(ps, (e[0] + e[2]) / 2 - dy * 0.06, (e[1] + e[3]) / 2 + dx * 0.06) >= 0 ? -1 : 1, sl = C.slopeAt && C.slopeAt((e[0] + e[2]) / 2 + dy * sg * 0.1, (e[1] + e[3]) / 2 - dx * sg * 0.1), n = Math.max(1, Math.ceil(l / (sl ? 0.5 : 2.5))); for (var i = 0; i < n; i++){ var a = i ? l * i / n : -x, b = i === n - 1 ? l + x : l * (i + 1) / n, q = []; [a, b].forEach(function(t){ [0, 0.78 * sg].forEach(function(s){ q.push([e[0] + dx * t - dy * s, e[1] + dy * t + dx * s]); }); }); var z = V.floorAt(e[0] + dx * l * (i + 0.5) / n + dy * sg * 0.1, e[1] + dy * l * (i + 0.5) / n - dx * sg * 0.1); L.push({ q:q, z0:z - 0.1, z1:z + 0.6 }); } });
    (C.blocks || []).forEach(function(b){ var zt = 0.95 + (b.tri ? 1.9 : b.low ? 0.7 : 1.5), q = b.rot; if (b.tri){ L.push({ q:b.tri, z0:0.95, z1:zt }); return; }
    if (q){ L.push({ q:[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function(k){ return [q.cx + q.c * q.hl * k[0] - q.s * q.hw * k[1], q.cy + q.s * q.hl * k[0] + q.c * q.hw * k[1]]; }), z0:0.95, z1:zt }); return; } var nx = Math.max(1, Math.ceil((b.x1 - b.x0) / 1.5)), ny = Math.max(1, Math.ceil((b.y1 - b.y0) / 1.5)); for (var i = 0; i < nx; i++) for (var j = 0; j < ny; j++){ if (i && j && i < nx - 1 && j < ny - 1) continue; var X = function(q){ return b.x0 + (b.x1 - b.x0) * q / nx; }, Y = function(q){ return b.y0 + (b.y1 - b.y0) * q / ny; }; L.push({ q:[[X(i), Y(j)], [X(i + 1), Y(j)], [X(i + 1), Y(j + 1)], [X(i), Y(j + 1)]], z0:0.95, z1:zt }); } });
    (C.bumpers || []).forEach(function(u){ var z = V.zAt(u.x, u.y), q = []; for (var a = 0; a < 8; a++) q.push([u.x + Math.cos(a * Math.PI / 4) * u.r * 0.8, u.y + Math.sin(a * Math.PI / 4) * u.r * 0.8]); L.push({ q:q, z0:z, z1:z + u.r * 1.5 }); }); }
  ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; ctx.globalAlpha = 1; ctx.beginPath();
  L.forEach(function(k){ var P = [], near = 1e9; k.q.forEach(function(p){ near = Math.min(near, V.dep(p[0], p[1], k.z1)); P.push(V.pr(p[0], p[1], k.z0), V.pr(p[0], p[1], k.z1)); }); if (near < 0.4 || (d0 != null && (near >= d0 || near < d1))) return; var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; P.forEach(function(p){ x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }); if (x1 < 0 || y1 < 0 || x0 > V.pc.W || y0 > V.pc.H) return;
    hull(P).forEach(function(p, i){ i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.closePath(); }); ctx.fill(); ctx.restore(); }
// keep what follows on the course: each room as the camera sees it, cut where it passes behind the camera
function clipTo(ctx, V){ ctx.beginPath(); (V.C.polys || [V.C.poly]).forEach(function(pl){ var P = (pl.pts || pl).map(function(p){ return [p[0], p[1], V.zAt(p[0], p[1])]; }), Q = []; for (var i = 0; i < P.length; i++){ var a = P[i], b = P[(i + 1) % P.length], da = V.dep(a[0], a[1], a[2]) - 0.35, db = V.dep(b[0], b[1], b[2]) - 0.35; if (da >= 0) Q.push(a); if ((da >= 0) !== (db >= 0)){ var t = da / (da - db); Q.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); } }
    if (Q.length < 3) return; Q = Q.map(function(p){ return V.pr(p[0], p[1], p[2]); }); var A = 0; Q.forEach(function(p, i){ var n = Q[(i + 1) % Q.length]; A += p[0] * n[1] - n[0] * p[1]; }); if (A < 0) Q.reverse(); Q.forEach(function(p, i){ i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.closePath(); }); ctx.clip(); }
window.RTT_PUTT_CAM = { canvas:function(){ return G ? G.cv : null; }, quality:function(q){ if (G) G.scale = Math.min(G.scale, q); }, cutOut:cutOut, clipTo:clipTo, API_VERSION:API, ok:ok, slices:slices, render:render, attach:attach, detach:detach, drive:drive, facing:facing, STANDS:STANDS, PAN:PAN, panMs:panMs, draw:draw, at:at, heading:heading, wrap:wrap, begin:begin, bar:bar, post:post, vane:vane, _gl:function(){ return G; } };
})();
