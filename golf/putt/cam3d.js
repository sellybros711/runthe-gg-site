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
var SUN_ = (function(){ var x = -0.62, y = -0.48, l = Math.hypot(x, y); return [x / l, y / l, 0.78]; })();
var clamp = function(v, a, b){ return v < a ? a : v > b ? b : v; };
var hq = function(x, y, s0){ var h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s0, 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
function rgbOf(c){ if (c.charAt(0) === '#'){ var n = parseInt(c.length === 4 ? c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c.slice(1, 7), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
  var m = /([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/.exec(c); return m ? [+m[1], +m[2], +m[3]] : [200, 200, 200]; }
function toneOf(nx, ny, nz){ var l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1, d = (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / l; return d > 0.80 ? 3 : d > 0.40 ? 2 : d > 0.08 ? 1 : 0; }
// the console look's grade (hole3d.js fxPass), as one packed colour
function graded(r, g, b, a){ var L = r * 0.3 + g * 0.59 + b * 0.11; r = L + (r - L) * 1.22; g = L + (g - L) * 1.22; b = L + (b - L) * 1.22;
  r = clamp(128 + (r - 128) * 1.07, 0, 255); g = clamp(128 + (g - 128) * 1.07, 0, 255); b = clamp(128 + (b - 128) * 1.07, 0, 255);
  return ((a << 24) | (b << 16) | (g << 8) | (r | 0)) >>> 0; }
var NOSKIN = false;   // set while a piece that is round, or has a face, is built: it is not a building, and is left as it is
// a growing buffer of quads: three floats and a packed colour a corner
function Mesh(n){ this.cap = n || 4096; this.buf = new ArrayBuffer(this.cap * 64); this.f = new Float32Array(this.buf); this.u = new Uint32Array(this.buf); this.n = 0; }
Mesh.prototype.quad = function(a, b, c, d, col, c2){ if (this.n === this.cap){ this.cap *= 2; var nb = new ArrayBuffer(this.cap * 64); new Uint8Array(nb).set(new Uint8Array(this.buf)); this.buf = nb; this.f = new Float32Array(nb); this.u = new Uint32Array(nb); }
  var o = this.n++ * 16, f = this.f, u = this.u; if (c2 == null) c2 = col;
  f[o] = a[0]; f[o + 1] = a[1]; f[o + 2] = a[2]; u[o + 3] = col; f[o + 4] = b[0]; f[o + 5] = b[1]; f[o + 6] = b[2]; u[o + 7] = col;
  f[o + 8] = c[0]; f[o + 9] = c[1]; f[o + 10] = c[2]; u[o + 11] = c2; f[o + 12] = d[0]; f[o + 13] = d[1]; f[o + 14] = d[2]; u[o + 15] = c2; };

// o.scene: a scene with no hole in it (a walk between holes, trail.js). o.near(x, y) is how far a point is from where he walks
function builder(C, o){
  o = o || {}; var SUN = o.sun || SUN_, SCN = !!o.scene, GROW = SCN ? [0, 0, 0, 0] : [24, 30, 24, 14], CELL = 0.25;
  var xs = C.allPts.map(function(p){ return p[0]; }), ys = C.allPts.map(function(p){ return p[1]; });
  var X0 = Math.min.apply(null, xs), X1 = Math.max.apply(null, xs), Y0 = Math.min.apply(null, ys), Y1 = Math.max.apply(null, ys);
  var B = { grow:GROW, course:false, sol:new Mesh(60000), chunks:[], out:null };
  /* how big a voxel is: the hole's own pieces fine, the land near it a little coarser, what is far off coarser still */
  B.sv = function(sv, x0, y0, z0, x1, y1, z1){ if (B.course) return Math.min(sv, 0.1);
    var dx = Math.max(0, X0 - x1, x0 - X1), dy = Math.max(0, Y0 - y1, y0 - Y1), d = SCN ? Math.max(0, o.near((x0 + x1) / 2, (y0 + y1) / 2) - 1) : Math.hypot(dx, dy), big = Math.max(x1 - x0, y1 - y0, z1 - z0);
    var m = o.sv ? o.sv : big < 1.6 ? 0.125 : d < 9 ? (SCN ? 0.19 : 0.17) : d < 20 ? (SCN ? 0.25 : 0.22) : !SCN ? 0.28 : d > 60 ? 0.7 : d < 30 ? 0.3 : 0.4; if (d > 4 && B.sol.n > 90000) m *= 1.35;   // a jungle is a great many leaves: its later trees are a little coarser
    return Math.max(sv, m); };
  // every solid's columns, so the sun can be blocked by them and a ball can be behind them
  var cols = [];
  var PX = window.PXHD, PAL = {}, NB = []; (function(){ for (var dk = -1; dk <= 1; dk++) for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) if (di || dj || dk) NB.push([di, dj, dk]); NB.push([2, 0, 0], [-2, 0, 0], [0, 2, 0], [0, -2, 0], [0, 0, 2], [0, 0, -2]); })();
  function shades(c){ var v = PAL[c]; if (v) return v; var r = PX.ramp(c), out = []; for (var t = 0; t < 5; t++){ var q = rgbOf(Array.isArray(r) ? r[t] : r); var wm = 1 - 0.11 * Math.max(0, (Math.min(q[0], q[1], q[2]) - 150) / 105); out.push([q[0] * 1.07 * wm, q[1] * 1.05 * wm, q[2] * wm]); } return PAL[c] = out; }
  var FACE = [[1, 0, 0, 0.9], [-1, 0, 0, 1], [0, 1, 0, 0.95], [0, -1, 0, 0.86], [0, 0, 1, 1.05], [0, 0, -1, 0.7]];
  /* A BUILDING IS PAINTED ON ALL FOUR SIDES (a walk only). The land's art was made for a camera that never saw round the back, so many
     pieces paint their windows, beams and doors on the front face and leave the rest one plain colour. Where a boxy piece has a
     front with more on it than a side or its back has, that face takes the front's own art: read across from the near corner on a
     side, and the right way round on the back. What the face already has of its own is kept. */
  function skin(A, nx, ny, nz, sv){ if (nx * sv < 2 || nz * sv < 2.2 || ny * sv < 1.2) return; var N = nx * ny * nz, F = new Array(nx * nz), FJ = new Int16Array(nx * nz).fill(-1), i, j, k, c, hist = {}, n = 0, mode = 0, at = function(i, j, k){ return A[(k * ny + j) * nx + i]; };
    for (k = 0; k < nz; k++) for (i = 0; i < nx; i++) for (j = ny - 1; j >= 0; j--) if ((c = at(i, j, k))){ F[k * nx + i] = c; FJ[k * nx + i] = j; hist[j] = (hist[j] || 0) + 1; n++; break; }
    // boxy: most of its front lies in a plane or two, and fills its outline
    var hs = Object.keys(hist).map(function(q){ return [+q, hist[q]]; }).sort(function(a, b){ return b[1] - a[1]; }); if (!n || n < nx * nz * 0.42) return; var pl = 0; hs.forEach(function(q){ if (Math.abs(q[0] - hs[0][0]) * sv <= 1.5) pl += q[1]; }); if (pl < n * 0.62) return;
    function tally(get, a, b){ var t = {}, m = 0; for (var u = 0; u < a; u++) for (var v = 0; v < b; v++){ var q = get(u, v); if (q){ t[q[0]] = (t[q[0]] || 0) + 1; m++; } } t._ = m; return t; }
    var ft = tally(function(i, k){ var q = F[k * nx + i]; return q && [q]; }, nx, nz), sides = [
      [ny, function(j, k){ for (var i = 0; i < nx; i++) if ((c = at(i, j, k))) return [c, i]; }, function(j, k){ return ny - 1 - j; }],
      [ny, function(j, k){ for (var i = nx - 1; i >= 0; i--) if ((c = at(i, j, k))) return [c, i]; }, function(j, k){ return -(ny - j); }],
      [nx, function(i, k){ for (var j = 0; j < ny; j++) if ((c = at(i, j, k))) return [c, j]; }, null]];
    sides.forEach(function(S, si){ var t = tally(S[1], S[0], nz), more = 0, q; for (q in ft) if (q !== '_' && ft[q] > ft._ * 0.02 && !(t[q] > t._ * 0.01)) more++; if (more < 2 || !t._) return; var plain = {}; for (q in t) if (q !== '_' && t[q] > t._ * 0.16) plain[q] = 1;
      for (var k = 0; k < nz; k++){ // where this row of the front begins and ends
        var a = -1, b = -1; for (var i = 0; i < nx; i++) if (F[k * nx + i]){ if (a < 0) a = i; b = i; } if (a < 0) continue; var w = b - a + 1;
        for (var u = 0; u < S[0]; u++){ var h = S[1](u, k); if (!h || !plain[h[0]]) continue; var x; if (si === 2) x = a + b - u; else { var d = ny - 1 - u; d = d % w; x = si ? b - d : a + d; } var col = F[k * nx + Math.max(a, Math.min(b, x))]; if (!col) continue;
          if (si === 2) A[(k * ny + h[1]) * nx + u] = col; else A[(k * ny + u) * nx + h[1]] = col; } } }); }
  B.solid = function*(A, nx, ny, nz, x0, y0, z0, sv){
    if (SCN && !NOSKIN){ skin(A, nx, ny, nz, sv); yield; }
    var px = nx + 4, py = ny + 4, pz = nz + 4, G = new Uint16Array(px * py * pz), names = [null], ids = {}, i, j, k, q = 0, DJ = px, DK = px * py, any = false;
    for (k = 0; k < nz; k++) for (j = 0; j < ny; j++) for (i = 0; i < nx; i++){ var c = A[q++]; if (!c) continue; any = true; var id = ids[c]; if (!id){ id = ids[c] = names.length; names.push(c); } G[(k + 2) * DK + (j + 2) * DJ + i + 2] = id; }
    if (!any) return; yield; if (B.course) z0 += (B.chunks.length % 7) * 0.004;   // two pieces that overlap never fight for one pixel
    var off = NB.map(function(o){ return o[0] + o[1] * DJ + o[2] * DK; }), from = B.sol.n, LC = new Uint32Array(G.length), hs = sv / 2, lib = {};
    var N6 = [1, -1, DJ, -DJ, DK, -DK];
    for (k = 0; k < nz; k++){ var lowK = clamp(0.74 + (k * sv) * 0.4, 0, 1); for (j = 0; j < ny; j++) for (i = 0; i < nx; i++){ var g = (k + 2) * DK + (j + 2) * DJ + i + 2, v = G[g]; if (!v) continue;
        if (G[g + 1] && G[g - 1] && G[g + DJ] && G[g - DJ] && G[g + DK] && G[g - DK]) continue;
        var gx = 0, gy = 0, gz = 0; for (var u = 0; u < off.length; u++) if (!G[g + off[u]]){ var o = NB[u]; gx += o[0]; gy += o[1]; gz += o[2]; }
        var t = toneOf(gx, gy, gz || 0.0001); if (SCN && !t) t = 1; var kk = v * 8 + t; LC[g] = kk; }
      if ((k & 7) === 7) yield; }
    // one strip a run of the same colour, a face at a time
    var FO = [0]; for (var fd = 0; fd < 6; fd++){ if (fd) FO.push(B.sol.n - from); var F = FACE[fd], nb = N6[fd], alongY = fd < 2;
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
    B.chunks.push({ a:from, n:B.sol.n - from, c:[x0 + nx * sv / 2, y0 + ny * sv / 2, z0 + nz * sv / 2], r:Math.hypot(nx, ny, nz) * sv / 2, fo:SCN ? FO.concat(B.sol.n - from) : null, land:!B.course, own:B.course, hx:nx * sv / 2, hy:ny * sv / 2 }); };

  /* DAY OR NIGHT, asked of the world's own picture. Many lands paint a sky over their far edge (LD.after): it is run onto a small
     canvas and read off, top and bottom. A land that paints none keeps the ground's rule, but for the day worlds with a dark floor. */
  var DAY = { temple:1, wonderland:1, dino:1, oz:1, cyclops:1, medusa:1, olympus:1, beanstalk:1, lochness:1, himalayas:1, pacific:1, bigtop:1, notredame:1, treasure:1 };
  function skyOf(LD, D, C, night){ var o = { night:night, haze:null, sky:null }; try{ if (LD && LD.after){ var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d', { willReadFrequently:true }); LD.after(x, { pr:function(){ return [32, 46]; }, W:64, H:64, b:D.b, ART:0.25, se:0.67, oy:0 }); var d = x.getImageData(0, 0, 64, 46).data, at = function(y){ var s = [0, 0, 0], n = 0; for (var i = 0; i < 64; i++){ var k = (y * 64 + i) * 4; if (d[k + 3] < 200) continue; s[0] += d[k]; s[1] += d[k + 1]; s[2] += d[k + 2]; n++; } return n > 40 ? s.map(function(v){ return v / n; }) : null; }, a = at(3), b = at(34); if (a && b){ var L = a[0] * 0.3 + a[1] * 0.59 + a[2] * 0.11; o.night = L < 62; o.sky = a.map(function(v){ return v / 255; }); o.haze = b; return o; } } }catch(e){}
    if (night && DAY[C.theme]) o.night = false;
    // a walk's land paints no sky of its own: the worlds of the night and of space say so here, as their holes do
    if (SCN && o.sky == null){ if (/^(moon|saturn|crystara|underworld|volcano|neon|haunted|london|monster)/.test(C.theme)) o.night = true; if (/^mars/.test(C.theme)){ o.sky = [0.78, 0.5, 0.36]; o.haze = [232, 178, 138]; } if (/^(moon|saturn)/.test(C.theme)) o.haze = [26, 26, 44]; if (/^crystara/.test(C.theme)) o.haze = [58, 44, 92]; } return o; }
  B.done = function*(D){
    if (o.item) return B.out = { sol:B.sol };
    var b = D.b, st = D.st, GX = D.GX, GY = D.GY, T = D.T, M = D.M, LD = D.LD, K = D.K, TZ = D.TZ, F = D.F, i, j, k, n, x, y;
    var BGC = (LD && LD.bg) || T.bg || '#3a6a3a', h0 = rgbOf(BGC), night = h0[0] * 0.3 + h0[1] * 0.59 + h0[2] * 0.11 < 70;
    var SK = skyOf(LD, D, C, night); night = SK.night; var haze = SK.haze ? SK.haze : night ? [h0[0] * 0.6, h0[1] * 0.6, h0[2] * 0.7] : [h0[0] + (226 - h0[0]) * 0.72, h0[1] + (232 - h0[1]) * 0.72, h0[2] + (242 - h0[2]) * 0.76];
    // the kit's models stand on the land without being part of it: what they shade is told here, column by column
    if (o.casts){ var CS = o.casts(); for (n = 0; n < CS.length; n += 4) cols.push(CS[n], CS[n + 1], CS[n + 2], CS[n + 3], 0); yield; }
    // ---- the height of everything, from above: tops and undersides, the land's and the hole's own apart
    var HX = GX, HY = GY, TOP = new Float32Array(HX * HY).fill(-1e9), BOT = new Float32Array(HX * HY).fill(1e9), CT = new Float32Array(HX * HY).fill(-1e9), LOW9 = o.casts ? new Float32Array(HX * HY).fill(-1e9) : null, LH = new Float32Array(GX * GY), GR = new Float32Array(GX * GY);
    for (j = 0; j < GY; j++){ for (i = 0; i < GX; i++){ k = j * GX + i; var sd = D.SD[k]; GR[k] = D.GZ[k];
        LH[k] = typeof D.GM[k] === 'string' && D.GM[k] !== 'rail' ? D.GZ[k] : sd < -1 ? 0 : LD ? LD.h(b[0] + i * st, b[1] + j * st) : 0;
        if (D.GM[k] === 'rail'){ if (sd > -0.06) CT[k] = Math.max(D.GZ[k], D.surf(b[0] + i * st, b[1] + j * st) + 0.42); else GR[k] = D.surf(b[0] + i * st, b[1] + j * st); } } if ((j & 31) === 31) yield; }
    for (n = 0; n < cols.length; n += 5){ i = Math.round((cols[n] - b[0]) / st); j = Math.round((cols[n + 1] - b[1]) / st); if (i < 0 || j < 0 || i >= HX || j >= HY) continue; k = j * HX + i;
      if (cols[n + 4]){ if (cols[n + 3] > CT[k]) CT[k] = cols[n + 3]; } else if (LOW9 && cols[n + 3] < GR[k] + 2.6){ if (cols[n + 3] > LOW9[k]) LOW9[k] = cols[n + 3]; } else { if (cols[n + 3] > TOP[k]) TOP[k] = cols[n + 3]; if (cols[n + 2] < BOT[k]) BOT[k] = cols[n + 2]; } }
    cols = null; yield;
    var HMAX = 0; for (k = 0; k < TOP.length; k++){ var hv = Math.max(TOP[k], CT[k], GR[k]); if (hv > HMAX) HMAX = hv; }
    var hAt = function(x, y){ var i = Math.round((x - b[0]) / st), j = Math.round((y - b[1]) / st); if (i < 0 || j < 0 || i >= HX || j >= HY) return -1e9; var k = j * HX + i, v = GR[k]; if (TOP[k] > v) v = TOP[k]; if (CT[k] > v) v = CT[k]; return v; };
    var groundAt = function(x, y){ return GR[clamp(Math.round((y - b[1]) / st), 0, GY - 1) * GX + clamp(Math.round((x - b[0]) / st), 0, GX - 1)]; };
    // the sun: march toward it over the heights, softened over two neighbouring rays
    function shadow(x, y, z){ var s = 0; for (var q = 0; q < 2; q++){ var ox = q ? 0.1 : -0.1, m = 0; for (var t = 0.25; t < 11; t += 0.25){ var lim = z + 0.05 + t * SUN[2]; if (lim >= HMAX) break; var ov = hAt(x + ox + SUN[0] * t, y - ox + SUN[1] * t) - lim; if (ov > 0){ m = Math.max(m, Math.min(1, ov / 0.25)); if (m >= 1) break; } } s += m / 2; } return s; }
    var A8 = []; for (n = 0; n < 8; n++) A8.push([Math.cos(n * Math.PI / 4), Math.sin(n * Math.PI / 4)]);
    function occl(x, y, z){ var ao = 0; for (var a = 0; a < 8; a++) ao += clamp((hAt(x + A8[a][0] * 0.5, y + A8[a][1] * 0.5) - z) / 0.5, 0, 1) * 0.6 + clamp((hAt(x + A8[a][0] * 1.1, y + A8[a][1] * 1.1) - z) / 1.1, 0, 1) * 0.4; return 1 - Math.min(0.35, ao / 8 * 0.8); }
    var mx = (b[0] + b[2]) / 2, my = (b[1] + b[3]) / 2, span = Math.max(8, Math.hypot(b[2] - b[0], b[3] - b[1]) / 2);
    function lit(q, x, y, z, a, nap){ var s = shadow(x, y, z), o = occl(x, y, z) * nap * (clamp(((x - mx) * SUN[0] + (y - my) * SUN[1]) / span, -1, 1) * (night ? 0.03 : 0.07) + 1); if (SCN) s *= 0.62; if (a === 0) s *= 0.35;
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
      var x0 = b[0] + i * st, y0 = b[1] + j * st, x1 = x0 + s * st, y1 = y0 + s * st; if (SCN){ x0 -= 0.035; y0 -= 0.035; x1 += 0.035; y1 += 0.035; } gm.quad([x0, y0, a], [x1, y0, c], [x1, y1, e], [x0, y1, d], WH); }
    for (j = 0; j < GY - 1; j += S8){ for (i = 0; i < GX - 1; i += S8) lq(i, j, S8); if ((j & 63) === 0) yield; }
    var landN = gm.n;
    // past the edge of the land it runs on, flat, into the haze
    var edge = []; for (i = 0; i < GX; i += 6) edge.push(LH[i]); for (j = 0; j < GY; j += 6) edge.push(LH[j * GX], LH[j * GX + GX - 1]); edge = edge.filter(function(v){ return v > -10; }).sort(function(p, q){ return p - q; });
    /* THE LAND GOES ON (a walk only). Rings of ground from its edge out to the horizon, of the world's own ground, water and paths at each
       place, rising into hills a good way off. Wide apart far off, so all of it is a few thousand faces. */
    var far = new Mesh(4096); function pondBy(x, y){ for (var a = 0; a < 9; a++){ var r = a ? 3.6 : 0; if (wetT.test('t:' + o.ext.mat(x + Math.cos(a * 0.785) * r, y + Math.sin(a * 0.785) * r)[0])) return true; } return false; } function* farLand(){ var OF = [-9, -6, -3, 0, 2.5, 5, 8, 12, 18, 26, 36, 48, 63, 82, 106, 138, 180, 235, 310, 410, 560], NS = 72, w0 = b[2] - b[0], h9 = b[3] - b[1], prev = null, EX = o.ext;
      for (var q = 0; q < OF.length; q++){ var of = OF[q], X = b[0] - of, Y = b[1] - of, w = w0 + of * 2, h = h9 + of * 2, ring = [];
        for (var sd = 0; sd < 4; sd++) for (var u = 0; u < NS; u++){ var t = u / NS, x = sd === 0 ? X + w * t : sd === 1 ? X + w : sd === 2 ? X + w * (1 - t) : X, y = sd === 0 ? Y : sd === 1 ? Y + h * t : sd === 2 ? Y + h : Y + h * (1 - t), z = EX.h(x, y) - (of < 0 ? 0.3 : of < 1 ? 0.16 : of < 3 ? 0.04 : 0) - (of < 1 && pondBy(x, y) ? 2.2 : 0), mm = EX.mat(x, y), key = 't:' + mm[0], S = [0, 0, 0], N = 7, e = Math.max(0.5, of * 0.05);
          for (var g = 0; g < N; g++){ // each corner of it is the ground for a few feet round, so one patch of chips or paving is not smeared across a field
            var m0 = mm; if (g){ var sr = 2.5 + of * 0.12, m8 = EX.mat(x + Math.cos(g * 1.05) * sr * (0.4 + (g % 3) * 0.3), y + Math.sin(g * 1.05) * sr * (0.4 + (g % 3) * 0.3)); if (!wetT.test(key) && !wetT.test('t:' + m8[0])) m0 = m8; } var c = { m:'t:' + m0[0], z:z, ti:Math.floor((x - b[0]) / D.TCELL) + g * 3, tj:Math.floor((y - b[1]) / D.TCELL) + g * 5, dt:0, bias:0 }; if (m0[1]) for (var n in m0[1]) if (n !== 'edge') c[n] = m0[1][n]; var rgb; try{ rgb = pick(D.rampOf(c, c.ti * 2, c.tj * 2), 2 + (g & 1)); }catch(_){ rgb = h0; } if (of > 12 && rgb[0] + rgb[1] + rgb[2] < (h0[0] + h0[1] + h0[2]) * 0.45) rgb = h0; S[0] += rgb[0] / N; S[1] += rgb[1] / N; S[2] += rgb[2] / N; }
          var wet = wetT.test(key), zx = (EX.h(x + e, y) - EX.h(x - e, y)) / (2 * e), zy = (EX.h(x, y + e) - EX.h(x, y - e)) / (2 * e), l = 1 / Math.sqrt(zx * zx + zy * zy + 1), sh = wet ? 1 : clamp(0.62 + 0.5 * (-zx * SUN[0] - zy * SUN[1] + SUN[2]) * l, 0.62, 1.14); if (!wet && o.casts && !SK.night) sh *= 0.8 + 0.2 * clamp((of - 12) / 40, 0, 1);   // the woods past the edge shade their ground, as those inside it do
         
          ring.push([x, y, z, lit([S[0] * sh, S[1] * sh, S[2] * sh], x, y, z, wet ? 0 : 255, 1)]); }
        if (prev) for (var i = 0; i < ring.length; i++){ var j = (i + 1) % ring.length, A = prev[i], B0 = prev[j], C0 = ring[j], D0 = ring[i], at = far.n * 16; far.quad(A, B0, C0, D0, 0); far.u[at + 3] = A[3]; far.u[at + 7] = B0[3]; far.u[at + 11] = C0[3]; far.u[at + 15] = D0[3]; }
        prev = ring; if (q % 3 === 2) yield; }
      // a floor of the ground's own colour under it all, so a hairline between two faces never shows the sky
      var fc = graded(h0[0] * 0.9, h0[1] * 0.9, h0[2] * 0.9, 255); for (var fx = 0; fx < 8; fx++) for (var fy = 0; fy < 8; fy++){ var qx = b[0] + w0 * fx / 8, qy = b[1] + h9 * fy / 8, rx = qx + w0 / 8, ry = qy + h9 / 8, lo = 1e9; for (var sx9 = 0; sx9 <= 4; sx9++) for (var sy9 = 0; sy9 <= 4; sy9++) lo = Math.min(lo, LH[clamp(Math.round((qy + (ry - qy) * sy9 / 4 - b[1]) / st), 0, GY - 1) * GX + clamp(Math.round((qx + (rx - qx) * sx9 / 4 - b[0]) / st), 0, GX - 1)]); lo -= 0.5; far.quad([qx, qy, lo], [rx, qy, lo], [rx, ry, lo], [qx, ry, lo], fc); } }
    var rim = (edge.length ? edge[edge.length >> 1] : 0) - 0.06, FAR = 700, bgc = graded(h0[0], h0[1], h0[2], 255);
    if (SCN) yield* farLand(); else {
    // the haze starts from the colour the land really ends in, not only the one it is named for
    B.sol.quad([b[0] - FAR, b[1] - FAR, rim], [b[2] + FAR, b[1] - FAR, rim], [b[2] + FAR, b[1] + 0.5, rim], [b[0] - FAR, b[1] + 0.5, rim], bgc); B.sol.quad([b[0] - FAR, b[3] - 0.5, rim], [b[2] + FAR, b[3] - 0.5, rim], [b[2] + FAR, b[3] + FAR, rim], [b[0] - FAR, b[3] + FAR, rim], bgc);
    B.sol.quad([b[0] - FAR, b[1], rim], [b[0] + 0.5, b[1], rim], [b[0] + 0.5, b[3], rim], [b[0] - FAR, b[3], rim], bgc); B.sol.quad([b[2] - 0.5, b[1], rim], [b[2] + FAR, b[1], rim], [b[2] + FAR, b[3], rim], [b[2] - 0.5, b[3], rim], bgc);
    B.chunks.push({ a:B.sol.n - 4, n:4, c:null, r:0, land:false }); } yield;

    // ---- the carpet: an eighth of a foot a cell, what it is made of and how high it lies
    var cs = 0.125, ox = Math.floor((X0 - 0.75) / cs) * cs, oy = Math.floor((Y0 - 0.75) / cs) * cs, NX = Math.ceil((X1 + 0.75 - ox) / cs), NY = Math.ceil((Y1 + 0.75 - oy) / cs);
    NX = Math.ceil(NX / 8) * 8; NY = Math.ceil(NY / 8) * 8;
    var MA = new Uint8Array(NX * NY), ZO = new Float32Array(NX * NY), FH = new Float32Array((NX + 1) * (NY + 1)), carpet = new Uint32Array(NX * NY), matAt = C.matFn || function(x, y){ return C.mats.at(x, y); };
    for (j = 0; j <= NY; j++){ for (i = 0; i <= NX; i++) FH[j * (NX + 1) + i] = F.h(ox + i * cs, oy + j * cs) * K; if ((j & 31) === 31) yield; }
    for (j = 0; j < NY; j++){ for (i = 0; i < NX; i++){ k = j * NX + i; x = ox + (i + 0.5) * cs; y = oy + (j + 0.5) * cs; m = matAt(x, y); MA[k] = m === M.OUT ? 0 : m + 1;
        if (m !== M.OUT) ZO[k] = TZ(x, y) + (m === M.WATER || m === M.ICE ? -0.22 : m === M.FLOW ? -0.16 : 0); } if ((j & 7) === 7) yield; }
    // the carpet runs on a little way under the rail, whose inside face stands on the very line a ball is turned at
    for (n = 0; n < 3; n++){ var MB = MA.slice(); for (j = 1; j < NY - 1; j++) for (i = 1; i < NX - 1; i++){ k = j * NX + i; if (MB[k]) continue; var kn = MB[k - 1] ? k - 1 : MB[k + 1] ? k + 1 : MB[k - NX] ? k - NX : MB[k + NX] ? k + NX : -1; if (kn >= 0){ MA[k] = MB[kn]; ZO[k] = ZO[kn]; } } }
    var KEY = {}; KEY[M.WATER] = 'haz'; KEY[M.ICE] = 'ice'; KEY[M.MUD] = 'slow'; KEY[M.SAND] = 'sand'; KEY[M.BELT] = 'belt'; KEY[M.FLOW] = 'flow';
    var flatM = function(m){ return m === M.WATER || m === M.ICE || m === M.FLOW; };
    var cz = function(i, j, k){ return D.CARP + ZO[k] + (flatM(MA[k] - 1) ? 0 : FH[j * (NX + 1) + i]); };
    // a slope takes the sun a little, more than life, so a green's fall can be read off the carpet
    for (j = 0; j < NY; j++){ for (i = 0; i < NX; i++){ k = j * NX + i; if (!MA[k]){ carpet[k] = 0; continue; } x = ox + (i + 0.5) * cs; y = oy + (j + 0.5) * cs; m = MA[k] - 1; key = KEY[m] || 'carpet';
        var f0 = FH[j * (NX + 1) + i], gx = (FH[j * (NX + 1) + i + 1] - f0) / cs, gy = (FH[(j + 1) * (NX + 1) + i] - f0) / cs, wet = WET[key];
        if (flatM(m)) gx = gy = 0; ti = Math.floor((x - b[0]) / D.TCELL); tj = Math.floor((y - b[1]) / D.TCELL);
        rgb = pick(D.rampOf({ m:key, ti:ti, tj:tj, dt:0 }, ti * 2 + (i & 1), tj * 2 + (j & 1)), 3);
        var nap = key === 'carpet' ? ((Math.floor(y / 2.4) & 1) ? 0.965 : 1.035) * (hq(i, j, 41) < 0.07 ? 0.95 : 1) : 1; nap *= clamp(1 - (gx * SUN[0] + gy * SUN[1]) * 1.5, 0.72, 1.25);
        carpet[k] = lit(rgb, x, y, cz(i, j, k), wet ? 0 : 255, nap); } if ((j & 7) === 7) yield; }
    // the edge of the carpet runs on under the rail, so no dark thread shows beside it
    for (n = 0; n < 5; n++) for (j = 1; j < NY - 1; j++) for (i = 1; i < NX - 1; i++){ k = j * NX + i; if (carpet[k]) continue; carpet[k] = carpet[k - 1] || carpet[k + 1] || carpet[k - NX] || carpet[k + NX]; }
    function cq(i, j, s){ var k = j * NX + i, u, v; if (s === 1){ if (!MA[k]) return; } else { var any = 0, ok = true, z = ZO[k], fl = flatM(MA[k] - 1);
        for (v = 0; v < s; v++) for (u = 0; u < s; u++){ var kk = k + v * NX + u; if (MA[kk]) any = 1; if (!MA[kk] || Math.abs(ZO[kk] - z) > 1e-4 || flatM(MA[kk] - 1) !== fl) ok = false; }
        if (!any) return; if (ok && !fl){ var W1 = NX + 1, c0 = j * W1 + i, a = FH[c0], c = FH[c0 + s], d = FH[c0 + s * W1], e = FH[c0 + s * W1 + s], h = s >> 1; if (Math.abs(FH[c0 + h * W1 + h] - (a + c + d + e) / 4) > 0.006 || Math.abs(FH[c0 + h] - (a + c) / 2) > 0.006 || Math.abs(FH[c0 + h * W1] - (a + d) / 2) > 0.006 || Math.abs(FH[c0 + s * W1 + h] - (d + e) / 2) > 0.006 || Math.abs(FH[c0 + h * W1 + s] - (c + e) / 2) > 0.006) ok = false; }
        if (!ok){ var g = s >> 1; cq(i, j, g); cq(i + g, j, g); cq(i, j + g, g); cq(i + g, j + g, g); return; } }
      var x0 = ox + i * cs, y0 = oy + j * cs, x1 = x0 + s * cs, y1 = y0 + s * cs; gm.quad([x0, y0, cz(i, j, k)], [x1, y0, cz(i + s, j, k)], [x1, y1, cz(i + s, j + s, k)], [x0, y1, cz(i, j + s, k)], WH); }
    for (j = 0; j < NY; j += 8){ for (i = 0; i < NX; i += 8) cq(i, j, 8); if ((j & 31) === 0) yield; }
    // the step from one floor to another, and the bank of a pond
    var wallLo = PX.ramp(T.wallLo), sideCol = function(t, m){ var q = pick(wallLo, t); return graded(q[0] * m, q[1] * m, q[2] * m, 255); }, from = B.sol.n;
    for (j = 0; j < NY; j++) for (i = 0; i < NX; i++){ k = j * NX + i; if (!MA[k]) continue; x = ox + i * cs; y = oy + j * cs;
      if (i + 1 < NX && MA[k + 1]){ var za = cz(i + 1, j, k), zb = cz(i + 1, j, k + 1); if (Math.abs(za - zb) > 0.03) B.sol.quad([x + cs, y, Math.min(za, zb)], [x + cs, y + cs, Math.min(za, zb)], [x + cs, y + cs, Math.max(za, zb)], [x + cs, y, Math.max(za, zb)], sideCol(za > zb ? 1 : 3, 1)); }
      if (j + 1 < NY && MA[k + NX]){ za = cz(i, j + 1, k); zb = cz(i, j + 1, k + NX); if (Math.abs(za - zb) > 0.03) B.sol.quad([x, y + cs, Math.min(za, zb)], [x + cs, y + cs, Math.min(za, zb)], [x + cs, y + cs, Math.max(za, zb)], [x, y + cs, Math.max(za, zb)], sideCol(za > zb ? 2 : 1, 1)); } }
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
    // a rail is the same height all along a room, and rises with the carpet where a hill would stand over it
    function railAt(p, t){ return Math.max(D.RAIL + t, D.CARP + t + F.h(p[0], p[1]) * K + 0.42); }
    (C.edges || []).forEach(function(E){ var dx = E[2] - E[0], dy = E[3] - E[1], L = Math.hypot(dx, dy); if (L < 1e-6) return; dx /= L; dy /= L; var mx2 = (E[0] + E[2]) / 2, my2 = (E[1] + E[3]) / 2, n = [-dy, dx], P = window.RTT_PUTT; if (P.inAny(PSS, mx2 + n[0] * 0.06, my2 + n[1] * 0.06) >= 0) n = [dy, -dx];
      var nn = Math.max(1, Math.round(L / 1.5)), prev = null; for (var s = 0; s <= nn; s++){ var last = s === nn, p0 = [E[0] + dx * L * Math.min(s, nn) / nn, E[1] + dy * L * Math.min(s, nn) / nn]; if (last) break; var p1 = [E[0] + dx * L * (s + 1) / nn, E[1] + dy * L * (s + 1) / nn], tr = D.railTier((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2), top = railAt(p0, tr), tp1 = railAt(p1, tr);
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
        if (CT[k] > zz + 0.04) return true; if (!only && (GR[k] > zz + 0.08 || (TOP[k] > zz && BOT[k] < zz) || (LOW9 && LOW9[k] > zz + 0.04))) return true; } return false; }
    B.out = { cam3:true, C:C, sol:B.sol, far:far, chunks:B.chunks, gm:gm, landN:landN, land:{ d:land, w:GX, h:GY, x:b[0] - st / 2, y:b[1] - st / 2, s:st }, carpet:{ d:carpet, w:NX, h:NY, x:ox, y:oy, s:cs }, shade:shade, b:b, box:SCN ? b.slice() : [X0, Y0, X1, Y1],
      haze:haze, skyc:SK.sky, bgc:h0, night:night, blocked:blocked, groundAt:groundAt, zAt:SCN ? groundAt : D.surf, mill:D.mill, amb:{ water:[], lights:D.lights, anim:(LD && LD.anim) || null }, bg:BGC, ART:1, K:K, tris:(gm.n + B.sol.n) * 2 };
    project(B.out); return B.out; };
  return B;
}
function slices(C){ return window.RTT_PUTT_3D.slices(C, { mesh:builder(C), art:0.25, fx:false }); }
// a walk between two holes as a scene of the same kind: scene is hole3d.js's own opt.scene
function scene(C, o){ if (o.scene) return scene0(C, o); return null; }
/* ONE THING AS A SOLID OF ITS OWN (a chest, one of the folk, a far tree): the same voxels its sprite is made of, built once and then
   put down anywhere, turned and at any size. fn(B) builds it about 0, 0. Kept by key. */
var KEPT = {}, KN = 0;
function model(key, C, fn, w, d, h, sv){ var m = KEPT[key]; if (m) return m; var b = builder(C, { scene:1, item:1, sv:sv || 0, near:function(){ return 0; } }), s = window.RTT_PUTT_3D.slices(C, { mesh:b, art:0.25, fx:false, scene:{ b:[-w / 2 - 1, -d / 2 - 1, w / 2 + 1, d / 2 + 1], zMax:h + 1, noGround:true, land:{ build:fn, mats:{}, h:function(){ return 0; }, mat:function(){ return ['g']; } } } }), v = null, n = 0; try{ while (!v && n++ < 1e5) v = s(1e9); }catch(e){ v = null; }
  return KEPT[key] = { id:++KN, sol:v ? v.sol : new Mesh(1), gl:null }; }
// a picture in dots (a find, a coin) blown up into a solid: thickest in the middle, thin at its rim
function puffed(key, rows, pal, px, deep){ var m = KEPT[key]; if (m) return m; var H = rows.length, W = rows[0].length, on = function(i, j){ return j >= 0 && j < H && i >= 0 && i < W && rows[j][i] !== '.'; }, M = new Mesh(512), P = window.PXHD, L = [];
  for (var j = 0; j < H; j++){ L.push([]); for (var i = 0; i < W; i++){ var t = 0; if (on(i, j)){ var e = 9; for (var v = -4; v <= 4; v++) for (var u = -4; u <= 4; u++) if (!on(i + u, j + v)) e = Math.min(e, Math.hypot(u, v)); t = Math.max(1, Math.round(Math.sqrt(Math.min(e, 4) / 4) * deep)); } L[j].push(t); } }
  for (j = 0; j < H; j++) for (i = 0; i < W; i++){ var t2 = L[j][i]; if (!t2) continue; var c = pal[rows[j][i]] || pal.r, x0 = (i - W / 2) * px, x1 = x0 + px, z1 = (H - j) * px, z0 = z1 - px, y = t2 * px / 2, f = packed(c, 1.02), g = packed(c, 0.86); M.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], f); M.quad([x0, -y, z0], [x1, -y, z0], [x1, -y, z1], [x0, -y, z1], f);
    [[i - 1, j, 0], [i + 1, j, 1], [i, j - 1, 2], [i, j + 1, 3]].forEach(function(q){ var o = q[1] >= 0 && q[1] < H && q[0] >= 0 && q[0] < W ? L[q[1]][q[0]] : 0; if (o >= t2) return; var yo = o * px / 2; [[yo, y], [-y, -yo]].forEach(function(s){ if (q[2] < 2){ var X = q[2] ? x1 : x0; M.quad([X, s[0], z0], [X, s[1], z0], [X, s[1], z1], [X, s[0], z1], g); } else { var Z = q[2] === 2 ? z1 : z0; M.quad([x0, s[0], Z], [x1, s[0], Z], [x1, s[1], Z], [x0, s[1], Z], packed(c, q[2] === 2 ? 1.1 : 0.7)); } }); }); }
  return KEPT[key] = { id:++KN, sol:M, gl:null }; }
function scene0(C, o){ return window.RTT_PUTT_3D.slices(C, { mesh:builder(C, o), art:o.art || 0.25, tcell:o.tcell, fx:false, scene:o.scene }); }
/* THE CAMERA BEHIND THE GOLFER (?walk=b). It stands behind him and a little over him and goes where he goes. It turns the way
   he walks, but late, slowly and only by what is past a free angle, and not at all when he walks back toward it, so a wiggle
   of the thumb does not swing the world. A view he chose (q.look) stays until he has walked on for a while. */
var WK = { back:7.6, h:7, pitch:0.53, row:0.68, free:0.2, turn:0.6 };   // back and h: feet behind him and over the ground he stands on; pitch: how far it looks down. Change these three to move it
function walk(V, q){ var s = q.s, first = s.yaw == null, dt = first ? 0 : clamp(q.dt, 0, 0.05), W = q.W, H = q.H, port = H > W, k;
  if (first){ s.v = {}; s.yaw = q.yaw0; s.aim = q.yaw0; }
  var spd = Math.hypot(q.vx, q.vy); if (q.lookYaw != null){ s.aim = q.lookYaw; s.free = 0; } else if (!q.room && spd > 1.5 && !s.beh){ s.free = (s.free || 0) + dt; var r = wrap(Math.atan2(q.vy, q.vx) - s.yaw), a = Math.abs(r); if (s.free > (s.held ? 1.6 : 0.12)){ s.held = 0; s.aim = a > 2 || a < WK.free ? s.yaw : s.yaw + r - clamp(r, -WK.free, WK.free); } } else { s.free = 0; if (!s.held && !s.beh) s.aim = s.yaw; }
  if (q.lookYaw != null) s.held = 1; if (q.behind != null){ s.aim = q.behind; s.held = q.hold ? 1 : 0; s.beh = 1; }
  var f = port ? W * 0.98 : Math.min(W * 0.6, H * 0.78), w = { x:q.x, y:q.y, z:q.z, back:WK.back, h:WK.h, pitch:q.low ? WK.pitch - 0.05 : WK.pitch, row:port ? WK.row : q.low ? 0.8 : 0.7, f:f };
  if (q.tilt){ var D0 = Math.hypot(w.back, w.h), e0 = clamp(Math.atan2(w.h, w.back) + q.tilt, 0.3, 1.1); w.pitch += (e0 - Math.atan2(w.h, w.back)) * 0.9; w.back = D0 * Math.cos(e0); w.h = D0 * Math.sin(e0); }
  // in a gym the camera stands over the whole room, north up, as it always has
  if (q.room){ var R = q.room, P = 1.02, cx = (R.x0 + R.x1) / 2, cy = (R.y0 + R.y1) / 2, D = 8, fit = function(D){ for (var c = 0; c < 8; c++){ var x = c & 1 ? R.x1 : R.x0, y = c & 2 ? R.y1 : R.y0, z = R.z + (c & 4 ? 3.4 : 0), dx = x - cx, dy = y - cy - D * Math.cos(P), dz = z - R.z - D * Math.sin(P), cz = -dy * Math.cos(P) - dz * Math.sin(P), sx = f * dx / cz, sy = f * (-dy * Math.sin(P) + dz * Math.cos(P)) / cz; if (Math.abs(sx) > R.w / 2 || Math.abs(sy) > R.h / 2) return false; } return true; }; while (D < 120 && !fit(D)) D += 0.5;
    w = { x:cx, y:cy, z:R.z, back:D * Math.cos(P), h:D * Math.sin(P), pitch:P, row:R.cy / H, f:f }; s.aim = NORTH; }
  // it never stands inside a building or on the far side of one: it comes in to the wall that is in the way, and up a little as it does
  if (!q.room && V.bld){ var ey = s.yaw, dx9 = -Math.cos(ey), dy9 = -Math.sin(ey), B9 = w.back, m9 = 0.7; V.bld.forEach(function(k){ if (q.z + w.h > k.z + 1.2) return; var a = 0, z9 = B9 + 0.6, ax = [[q.x, dx9, k.x0 - m9, k.x1 + m9], [q.y, dy9, k.y0 - m9, k.y1 + m9]]; for (var i = 0; i < 2; i++){ var A = ax[i]; if (Math.abs(A[1]) < 1e-4){ if (A[0] < A[2] || A[0] > A[3]) return; continue; } var t0 = (A[2] - A[0]) / A[1], t1 = (A[3] - A[0]) / A[1]; a = Math.max(a, Math.min(t0, t1)); z9 = Math.min(z9, Math.max(t0, t1)); } if (a < z9 && a > 0.05) B9 = Math.min(B9, a); });
    if (B9 < w.back){ B9 = Math.max(3.2, B9); var u9 = 1 - B9 / w.back; w.h += u9 * 0.5; w.pitch = Math.min(0.7, Math.max(w.pitch, Math.atan2(w.h - 1.4, B9) - 0.3)); w.back = B9; s.tight = q.now; } }
  // a wall or a rise between him and the camera: it stands up over it
  else if (V.solidAt && V.blocked(q.x, q.y, q.z + 3, [q.x - Math.cos(s.yaw) * w.back, q.y - Math.sin(s.yaw) * w.back, q.z + w.h], 2)){ w.h += 2; w.pitch += 0.14; }
  if (first || s.size !== W + 'x' + H || q.snap){ for (k in w) s[k] = w[k]; s.v = {}; s.size = W + 'x' + H; if (q.room) s.yaw = NORTH; }
  else { var sw = s.room !== !!q.room ? (s.swAt = q.now) : s.swAt, big = q.now - (sw || -1e9) < 1200; ease(s, 'x', w.x, big ? 0.35 : 0.13, dt); ease(s, 'y', w.y, big ? 0.35 : 0.13, dt); ease(s, 'z', w.z, 0.4, dt); ['back', 'h', 'pitch', 'row', 'f'].forEach(function(n){ ease(s, n, w[n], big ? 0.4 : q.lookYaw != null ? 0.12 : q.now - (s.tight || -1e9) < 700 ? 0.22 : 0.5, dt); });
    var y0 = s.yaw, t = s.yaw + wrap(s.aim - s.yaw), cap = q.lookYaw != null ? 0 : s.beh || big ? 2.4 : WK.turn; ease(s, 'yaw', t, q.lookYaw != null ? 0.07 : big ? 0.4 : s.beh ? 0.35 : 0.8, dt, cap); if (cap && Math.abs(s.yaw - y0) > cap * dt) s.yaw = y0 + clamp(s.yaw - y0, -cap * dt, cap * dt); if (s.beh && Math.abs(wrap(s.aim - s.yaw)) < 0.03) s.beh = 0; }
  s.room = !!q.room; var p = V.pc; p.W = W; p.H = H; p.yaw = s.yaw; p.pitch = s.pitch; p.f = s.f; p.e = [s.x - Math.cos(s.yaw) * s.back, s.y - Math.sin(s.yaw) * s.back, s.z + s.h]; var gnd = V.groundAt(p.e[0], p.e[1]); if (gnd > -10 && p.e[2] < gnd + 1.8) p.e[2] = gnd + 1.8; if (V.ext){ var ge = V.ext.h(p.e[0], p.e[1]) + 1.8; if (p.e[2] < ge) p.e[2] = ge; }
  p.cy = s.row - s.f * Math.tan(Math.atan2(p.e[2] - s.z, s.back) - s.pitch) / H; V.aim3(); V.ball = [q.x, q.y, q.z + 1]; V.tall = q.tall || 2.5; V.over = !!q.room; V.see = false; V.walk = true; }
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
function frameB(V, q, s, yaw0, near){ var W = q.W, H = q.H, port = H > W, f = port ? W * 0.95 : Math.min(W * 0.62, H * 1.15), up = LIFT[q.view] || 1.1, yaw = s.yawT == null ? s.yaw : s.yawT, r, t = 0.8, cap = TURN_NEXT;
  if (yaw == null) yaw = q.aim;
  if (q.cv){ yaw = q.cv.yaw; t = q.look ? 0.08 : 0.6; cap = q.look ? 0 : 1.6; }
  else if (q.shot){ cap = TURN_ROLL; t = 0.9; var a = pathAt(q.shot, q.el - 0.4), b = pathAt(q.shot, q.el), c = pathAt(q.shot, Math.min(q.shot.t, q.el + 0.5)), d1 = Math.atan2(b[1] - a[1], b[0] - a[0]), d2 = Math.atan2(c[1] - b[1], c[0] - b[0]);
    if (q.el > 0.5 && Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.5 && Math.hypot(c[0] - b[0], c[1] - b[1]) > 0.5 && Math.abs(wrap(d2 - d1)) < 0.2){ r = wrap(d1 - s.yaw); if (Math.abs(r) < 1.9) yaw = s.yaw + r - clamp(r, -TURN_FREE, TURN_FREE); else yaw = s.yaw; } }
  else if (q.state === 'aim'){ if (q.held){ r = wrap(q.aim - s.yaw); yaw = s.yaw + (q.pow > 0 ? r - clamp(r, port ? -0.68 : -1, port ? 0.68 : 1) : 0); cap = TURN_LINE; t = 0.6; } else { yaw = q.aim; t = q.look ? 0.08 : 0.75; cap = q.look ? 0 : TURN_NEXT; } }
  s.yawT = yaw; s.cap = cap; s.tau = t;
  var hh = 5.2 * up, back = 8.4, pitch = (port ? 0.46 : 0.36) + (up - 1) * 1.2, row = port ? 0.72 : 0.73, st = V.blocked(q.ball[0], q.ball[1], q.gz + 0.35, [q.ball[0] - Math.cos(yaw) * back, q.ball[1] - Math.sin(yaw) * back, q.gz + hh], 1) ? 1 : 0;
  if (s.spot == null || s.spot > 1 || st > s.spot || q.now - s.spotAt > 900){ s.spot = st; s.spotAt = q.now; } else if (st === s.spot) s.spotAt = q.now;
  if (s.spot){ hh += 1.6; back -= 0.6; pitch += 0.12; }
  var n = clamp(1 - near / 7, 0, 1); back -= n * 1.2; hh += n * 0.3; pitch += n * 0.1; row -= n * 0.04; if (q.shot){ back += 0.7; hh += 0.6; pitch += 0.05; }
  // the player's own tilt: round the ball at the same distance, never lower than a rail's height over the carpet
  if (q.cv && q.cv.tilt){ var D = Math.hypot(back, hh), el = clamp(Math.atan2(hh, back) + q.cv.tilt, 0.34, 1.15); pitch += (el - Math.atan2(hh, back)) * 0.9; back = D * Math.cos(el); hh = D * Math.sin(el); }
  return { x:q.ball[0], y:q.ball[1], z:q.gz + (q.bz || 0) * 0.5, yaw:yaw, back:back, h:hh, pitch:pitch, row:row, f:f }; }
function drive(V, q){ var s = q.P.cam3, first = !s; if (first){ s = q.P.cam3 = { v:{}, born:q.now, head:q.aim, yaw0:q.aim }; }
  s.over = !!q.overview || (q.now - s.born < 1500 && q.state === 'aim' && !q.held && !q.P.strokes && !q.skipIntro);
  var po = q.mode === 'b' ? poseB(V, q, s) : poseA(V, q, s), w = s.over ? whole(V, q.W, q.H) : po, dt = first ? 0 : clamp((q.now - s.last) / 1000, 0, 0.05), k; s.last = q.now;
  if (first || s.size !== q.W + 'x' + q.H){ for (k = 0; k < KEYS.length; k++) s[KEYS[k]] = w[KEYS[k]]; s.v = {}; s.size = q.W + 'x' + q.H; }
  else { var turn = s.yaw + wrap(w.yaw - s.yaw), sw = q.now - (s.swAt || -1e9) < 1300; if (s.was !== undefined && (s.was !== s.over || s.wasM !== q.mode)) s.swAt = q.now, sw = true;
    var ft = sw ? 0.42 : q.shot ? (q.mode === 'b' ? 0.2 : 0.26) : 0.34; ease(s, 'x', w.x, ft, dt); ease(s, 'y', w.y, ft, dt); ease(s, 'z', w.z, 0.35, dt); if (q.view && q.mode === 'b' && !s.over && !sw){ var y0 = s.yaw; ease(s, 'yaw', turn, s.tau, dt, s.cap); if (s.cap){ var ym = s.cap * dt; if (Math.abs(s.yaw - y0) > ym){ s.yaw = y0 + clamp(s.yaw - y0, -ym, ym); s.v.yaw = clamp(s.v.yaw, -s.cap, s.cap); } } } else ease(s, 'yaw', turn, sw ? 0.45 : q.look ? 0.09 : q.held ? 0.3 : 0.5, dt, q.look ? 0 : q.view ? 1.6 : 2.6);
    for (k = 4; k < KEYS.length; k++) ease(s, KEYS[k], w[KEYS[k]], sw ? 0.45 : q.look ? 0.1 : 0.6, dt); }
  s.was = s.over; s.wasM = q.mode;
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
var FS_G = HEAD + FOG + 'in vec4 vC;in vec3 vP;in float vD;uniform sampler2D uT;uniform vec4 uTR;uniform vec4 uB;uniform vec3 uBg;uniform vec3 uSky;uniform vec3 uE;uniform float uTime;uniform float uEdge;uniform float uKit;out vec4 o;\n' +
  'float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}\n' +
  'void main(){vec4 t=texture(uT,(vP.xy-uTR.xy)/uTR.zw);' +
  // a kit walk's ground is laid in the same voxels as what stands on it: one colour to each, close to, and no smear
  'if(uKit>.5&&vD<34.)t=texelFetch(uT,ivec2(((floor(vP.xy*6.)+.5)/6.-uTR.xy)/uTR.zw*vec2(textureSize(uT,0))),0);vec3 c=t.rgb;float near=1.-smoothstep(9.,34.,vD);\n' +
  // where the walk's own ground ends it breaks up into the land beyond, in patches and then in single voxels, so there is no line across the grass
  'if(uKit>.5&&t.a>.5){float e=min(min(vP.x-uB.x,uB.z-vP.x),min(vP.y-uB.y,uB.w-vP.y));if(e<8.){vec2 g=floor(vP.xy*6.)/6.,a=g*.55,i=floor(a),f=fract(a);f*=f*(3.-2.*f);float m=mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y)*.75+h2(g*6.+3.)*.25;if(m>smoothstep(.2,8.,e)*1.02+.01)discard;}}\n' +
  'c*=uKit>.5?1.+(h2(floor(vP.xy*6.))-.5)*.12*(1.-smoothstep(16.,60.,vD)):1.+(h2(floor(vP.xy*16.))-.5)*.075*near;\n' +
  'if(t.a<.5){vec3 v=normalize(uE-vP);float fr=.10+.55*pow(1.-clamp(v.z,0.,1.),3.);c=mix(c,uSky,fr);vec2 w=floor(vP.xy*8.)/8.;float r=sin(w.x*2.1+w.y*3.7+uTime*1.1)+sin(w.x*-3.3+w.y*2.3-uTime*1.4)+sin(w.y*5.1+uTime*.8);c*=1.+r*.022;c+=step(2.55,r)*vec3(.24,.26,.28)*(1.-smoothstep(20.,60.,vD));}\n' +
  'if(uEdge>.5){float e=min(min(vP.x-uB.x,uB.z-vP.x),min(vP.y-uB.y,uB.w-vP.y));c=mix(uBg,c,smoothstep(0.,9.,e));}\n' +
  'o=vec4(vig(haze(c,vD)),1.);}';
// a walk's far ground, its models put down many times over, and the people on it
var FS_F = HEAD + FOG + 'in vec4 vC;in vec3 vP;in float vD;uniform vec3 uSky;uniform vec3 uE;uniform float uTime;out vec4 o;float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}void main(){vec3 c=vC.rgb;float n=1.-smoothstep(12.,80.,vD);' +
  'if(vC.a<.5){vec3 v=normalize(uE-vP);c=mix(c,uSky,.10+.55*pow(1.-clamp(v.z,0.,1.),3.));vec2 w=floor(vP.xy*8.)/8.;float r=sin(w.x*2.1+w.y*3.7+uTime*1.1)+sin(w.x*-3.3+w.y*2.3-uTime*1.4)+sin(w.y*5.1+uTime*.8);c*=1.+r*.022;c+=step(2.55,r)*vec3(.24,.26,.28)*(1.-smoothstep(20.,60.,vD));}' +
  'else{c*=1.+(h2(floor(vP.xy*6.))-.5)*.11*n+(h2(floor(vP.xy))-.5)*.025*n+(h2(floor(vP.xy*.16))-.5)*.05;}o=vec4(vig(haze(c,vD)),1.);}';
var VS_I = HEAD + 'layout(location=0) in vec3 p;layout(location=1) in vec4 c;layout(location=2) in vec4 iA;layout(location=3) in vec4 iB;uniform mat4 uM;out vec4 vC;out vec3 vP;out float vD;void main(){vec3 w=vec3(p.x*iB.x-p.y*iB.y,p.x*iB.y+p.y*iB.x,p.z*iB.z)*iA.w+iA.xyz;gl_Position=uM*vec4(w,1.);vC=vec4(c.rgb,c.a*iB.w);vP=p;vD=gl_Position.w;}';
var FS_I = HEAD + FOG + 'in vec4 vC;in vec3 vP;in float vD;out vec4 o;void main(){vec3 c=vC.rgb;float nr=1.-smoothstep(8.,34.,vD);vec3 g=floor(vP*8.+.01);g=fract(g*.1031);g+=dot(g,g.zyx+31.32);c*=.985-fract((g.x+g.y)*g.z)*.07*nr;o=vec4(vig(haze(c,vD)),vC.a);}';
/* THE KIT'S MODELS (kit3d.js). A face carries its colour, which way it looks and how much of the sun and the sky reaches it; the light is
   put together here, so a model turned about is still lit from where the sun is. Warm sun, blue shade, a grain on every voxel and a
   thin line where one meets the next, close to. */
var VS_M = HEAD + 'layout(location=0) in vec3 p;layout(location=1) in vec4 c;layout(location=2) in vec4 iA;layout(location=3) in vec4 iB;uniform mat4 uM;uniform vec3 uSun;uniform float uNight;uniform float uWind;uniform vec3 uMe;out vec3 vC;out vec3 vL;out vec3 vP;out float vD;flat out vec3 vN;void main(){vec3 w=vec3(p.x*iB.x-p.y*iB.y,p.x*iB.y+p.y*iB.x,p.z*iB.z)*iA.w+iA.xyz;' +
  // iB.w: 1, it grows and sways; 0.4, it is lit a little softer (people, so they read by night, and a thin kerb's far side)
  // what grows leans with the wind, its top the most, and a bush gives way to him as he pushes through it
  'if(iB.w>.5){float h=max(0.,w.z-iA.z),t=uWind*1.15+iA.x*.31+iA.y*.23;w.xy+=vec2(sin(t)+.35*sin(t*2.7+h*.4),.6*cos(t*.83))*(.014*h+.0011*h*h);vec2 e=w.xy-uMe.xy;float d=length(e);if(d<1.7&&h<2.6)w.xy+=e/max(d,.15)*(1.7-d)*.42*min(1.,h*.8);}' +
  'gl_Position=uM*vec4(w,1.);vD=gl_Position.w;vP=p;int q=int(c.a*255.+.5),f=q&7;float s=float((q>>3)&1),l=float(q>>4)/15.;vec3 n=f==0?vec3(1,0,0):f==1?vec3(-1,0,0):f==2?vec3(0,1,0):f==3?vec3(0,-1,0):f==4?vec3(0,0,1):vec3(0,0,-1);vN=n;vec3 r=vec3(n.x*iB.x-n.y*iB.y,n.x*iB.y+n.y*iB.x,n.z);float d=max(0.,dot(r,uSun))*s;if(f==6){vN=vec3(0,0,1);}' +
  'vec3 sky=mix(vec3(.58,.58,.60),vec3(.68,.72,.80),r.z*.5+.5)+vec3(.05,.045,.03)*r.x;vec3 sun=vec3(1.,.90,.70)*.72;if(uNight>.5){sky*=vec3(1.03,1.03,1.12);sun=vec3(.52,.55,.62)*.6;}vL=sky*l+sun*d*(.55+.45*l);if(f==6)vL=vec3(1.12);else if(iB.w>.2&&iB.w<.5)vL=max(vL,vL*.6+.36);vC=c.rgb;}';
var KIT_FS = 'in vec3 vC;in vec3 vL;in vec3 vP;in float vD;flat in vec3 vN;uniform float uU;out vec4 o;vec3 lit(){vec3 g=floor(vP/uU-vN*.5+.001);vec3 h=fract(g*.1031);h+=dot(h,h.zyx+31.32);float n=fract((h.x+h.y)*h.z),nr=1.-smoothstep(16.,60.,vD);vec3 c=vC*(1.+(n-.5)*.11*nr);vec3 q=vP/uU,w=fwidth(q);vec3 e=abs(fract(q+.5)-.5)/max(w,vec3(1e-4));e+=abs(vN)*99.;float m=min(e.x,min(e.y,e.z));c*=1.-(1.-smoothstep(.0,1.3,m))*.13*(1.-smoothstep(7.,20.,vD));return c*vL;}';
var FS_M = HEAD + FOG + KIT_FS + 'void main(){o=vec4(vig(haze(lit(),vD)),1.);}';
var FS_MV = HEAD + FOG + KIT_FS + 'uniform vec4 uW;uniform float uB9;uniform float uO;void main(){vec2 q=(gl_FragCoord.xy-uW.xy)/uW.zw;float a=max(mix(.16,uO,smoothstep(.62,1.,length(q))),smoothstep(uB9-.9,uB9-.3,vD));a*=smoothstep(1.,2.6,vD);o=vec4(vig(haze(lit(),vD)),a);}';
/* WHAT STANDS BETWEEN THE CAMERA AND HIM IS SEEN THROUGH, smoothly: a round window about him where it goes to a faint tint of itself, whole
   again outside it, and nothing at all right against the lens. Drawn last, its own depth first, so only its nearest face tints. */
var FS_V = HEAD + FOG + 'in vec4 vC;in vec3 vP;in float vD;uniform vec4 uW;uniform float uB9;uniform float uO;out vec4 o;void main(){vec3 c=vC.rgb;float nr=1.-smoothstep(8.,34.,vD);vec3 g=floor(vP*8.+.01);g=fract(g*.1031);g+=dot(g,g.zyx+31.32);c*=.985-fract((g.x+g.y)*g.z)*.07*nr;vec2 q=(gl_FragCoord.xy-uW.xy)/uW.zw;float a=max(mix(.16,uO,smoothstep(.62,1.,length(q))),smoothstep(uB9-.9,uB9-.3,vD));a*=smoothstep(1.,2.6,vD);o=vec4(vig(haze(c,vD)),a);}';
var VS_P = HEAD + 'layout(location=0) in vec2 p;uniform vec4 uR;uniform vec2 uZ;out vec2 q;void main(){q=p;vec2 s=mix(uR.xy,uR.zw,p);gl_Position=vec4(s*uZ.y,uZ.x,uZ.y);}';
var FS_P = HEAD + 'in vec2 q;uniform sampler2D uT;uniform float uA;out vec4 o;void main(){vec4 c=texture(uT,q);if(c.a<.5)discard;o=vec4(c.rgb,uA);}';
var FS_LY = HEAD + 'in vec2 q;uniform sampler2D uT;out vec4 o;void main(){o=texture(uT,q);}';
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
// why a walk was not drawn as it should have been, for the test's panel (putt.js walkBar): a file that did not load or parse, a shader refused
var WHY = ''; try{ window.addEventListener('error', function(e){ var u = e.filename || (e.target && e.target.src) || ''; if (/putt\/(kit|fig)/.test(u)) window.RTT_PUTT_KITERR = e.message ? e.message + ' (line ' + e.lineno + ')' : 'did not download'; }, true); }catch(e){}
function setup(){ if (G || dead) return G; var cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha:false, antialias:(window.devicePixelRatio || 1) < 2, depth:true, stencil:false, powerPreference:'high-performance' }); if (!gl){ WHY = 'no WebGL2'; dead = true; return null; }
  try{ G = { cv:cv, gl:gl, S:prog(gl, VS, FS_S), L:prog(gl, VS, FS_S.replace('precision', '#define CLEAR\nprecision')), tk:gl.createTexture(), G:prog(gl, VS, FS_G), K:prog(gl, VS_K, FS_K), F:null, vf:gl.createBuffer(), af:gl.createVertexArray(), vi:gl.createBuffer(), vq:gl.createBuffer(), aq:gl.createVertexArray(), pic:new Map(), idx:gl.createBuffer(), idxN:0, vs:gl.createBuffer(), vg:gl.createBuffer(), vd:gl.createBuffer(), tl:gl.createTexture(), tc:gl.createTexture(), ts:gl.createTexture(), as:gl.createVertexArray(), ag:gl.createVertexArray(), ad:gl.createVertexArray(), ak:gl.createVertexArray(), scale:1, on:null }; }
  catch(e){ WHY = String(e && e.message || e).slice(0, 90); try{ console.warn('putt cameras', e); }catch(_){} dead = true; G = null; return null; }
  var kp = skyPic(); tex(G, G.tk, kp.w, kp.h, kp.d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  cv.className = 'pt-gl'; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  cv.addEventListener('webglcontextlost', function(e){ e.preventDefault(); WHY = 'the picture was lost (webglcontextlost)'; dead = true; G = null; if (cv.parentNode) cv.parentNode.removeChild(cv); }); return G; }
function ok(){ return !dead && !!setup(); }
function attach(stage){ var g = setup(); if (!g || !stage) return; if (g.cv.parentNode !== stage) stage.insertBefore(g.cv, stage.firstChild); }   // behind everything on the stage. putt.js already has hold of its own canvas
function detach(){ if (G && G.cv.parentNode) G.cv.parentNode.removeChild(G.cv); }
function indices(g, n){ if (n <= g.idxN) return; var gl = g.gl, I = new Uint32Array(n * 6); for (var i = 0, o = 0; i < n; i++){ var v = i * 4; I[o++] = v; I[o++] = v + 1; I[o++] = v + 2; I[o++] = v; I[o++] = v + 2; I[o++] = v + 3; } gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.idx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); g.idxN = n; }
function layout(g, vao, buf){ var gl = g.gl; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 16, 12); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.idx); gl.bindVertexArray(null); }
function tex(g, t, w, h, d, one){ var gl = g.gl; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); if (one) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, d); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(d.buffer));
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, one ? gl.LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  var an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an && !one) gl.texParameteri(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
// the walk's own programs, made the first time a walk is drawn, so a hole never waits for them
function walkSetup(g){ if (g.F) return; var gl = g.gl; g.F = prog(gl, VS, FS_F); g.I = prog(gl, VS_I, FS_I); g.V = prog(gl, VS, FS_V); g.P = prog(gl, VS_P, FS_P); g.M = prog(gl, VS_M, FS_M); g.MV = prog(gl, VS_M, FS_MV); g.LY = prog(gl, VS_P, FS_LY); g.vm = gl.createBuffer(); g.vo = gl.createBuffer(); gl.bindVertexArray(g.aq); gl.bindBuffer(gl.ARRAY_BUFFER, g.vq); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); }
function modelGL(g, m){ if (m.gl && m.gl.g === g) return m.gl; var gl = g.gl, o = m.gl = { g:g, vb:gl.createBuffer(), va:gl.createVertexArray(), n:m.sol.n }; indices(g, Math.max(m.sol.n, 512)); gl.bindBuffer(gl.ARRAY_BUFFER, o.vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(m.sol.buf, 0, m.sol.n * 64), gl.STATIC_DRAW); layout(g, o.va, o.vb); gl.bindVertexArray(o.va); gl.enableVertexAttribArray(2); gl.vertexAttribDivisor(2, 1); gl.enableVertexAttribArray(3); gl.vertexAttribDivisor(3, 1); gl.bindVertexArray(null); return o; }
function placed(g, m, buf, off, n){ var gl = g.gl, o = modelGL(g, m); if (!o.n || !n) return; gl.bindVertexArray(o.va); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.idx); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, off * 32); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 32, off * 32 + 16); gl.drawElementsInstanced(gl.TRIANGLES, o.n * 6, gl.UNSIGNED_INT, 0, n); }
function picTex(g, im){ var t = g.pic.get(im); if (t) return t; var gl = g.gl; if (g.pic.size > 220){ g.pic.forEach(function(q){ gl.deleteTexture(q); }); g.pic.clear(); } t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function(q){ gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); }); g.pic.set(im, t); return t; }
function shadowDisc(){ var m = KEPT.disc; if (m) return m; var M = new Mesh(16); for (var i = 0; i < 14; i += 2){ var a = i / 14 * 6.2832, b = (i + 1) / 14 * 6.2832, c = (i + 2) / 14 * 6.2832; M.quad([0, 0, 0], [Math.cos(a), Math.sin(a), 0], [Math.cos(b), Math.sin(b), 0], [Math.cos(c), Math.sin(c), 0], 0x00140c08); M.u[(M.n - 1) * 16 + 3] = 0xff140c08; } return KEPT.disc = { id:++KN, sol:M, gl:null }; }
// what a walk put on the card goes when the next scene is drawn, and the models once there are a good many of them
function drop(g, V){ var gl = g.gl, o = g.on; if (o && o.herd && o.herd.vb){ gl.deleteBuffer(o.herd.vb); o.herd.vb = null; o.herd.g = null; } if (V.kit && window.RTT_PUTT_KIT) window.RTT_PUTT_KIT.sweep(V.kit, function(l){ if (l.gl && l.gl.g === g){ gl.deleteBuffer(l.gl.vb); gl.deleteVertexArray(l.gl.va); } l.gl = null; }); var K = Object.keys(KEPT); if (K.length < 240) return; var keep = {}; if (V.herd) V.herd.b.forEach(function(k){ keep[k.m.id] = 1; }); K.forEach(function(k){ var m = KEPT[k]; if (keep[m.id] || k === 'disc') return; if (m.gl && m.gl.g === g){ gl.deleteBuffer(m.gl.vb); gl.deleteVertexArray(m.gl.va); m.gl = null; } delete KEPT[k]; }); }
function use(g, V){ if (g.on === V) return; drop(g, V); var gl = g.gl; indices(g, Math.max(V.sol.n, V.gm.n, 512)); if (V.walk){ walkSetup(g); indices(g, V.far.n); gl.bindBuffer(gl.ARRAY_BUFFER, g.vf); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(V.far.buf, 0, V.far.n * 64), gl.STATIC_DRAW); layout(g, g.af, g.vf); }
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
function begin(){ DYN.n = 0; }
function draw(V, q){ var q9 = q, g = setup(); if (!g) return false; g.dprK = window.devicePixelRatio || 1; var gl = g.gl, W = Math.max(2, Math.round(q.W * g.scale)), H = Math.max(2, Math.round(q.H * g.scale)), i; if (g.cv.width !== W || g.cv.height !== H){ g.cv.width = W; g.cv.height = H; }
  use(g, V); gl.viewport(0, 0, W, H); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT);
  var m = matrix(V), c = function(a){ return [a[0] / 255, a[1] / 255, a[2] / 255]; }, hz = c(V.haze), sky = V.night ? [hz[0] * 0.5, hz[1] * 0.5, hz[2] * 0.6 + 0.05] : [0.40, 0.66, 0.92], p = V.pc, bd0 = (V.skyc && (sky = V.skyc)), bd = V.dep(V.ball[0], V.ball[1], V.ball[2] + 0.2), fog0 = bd + (V.over ? 60 : 14), bs = V.pr(V.ball[0], V.ball[1], V.ball[2]);
  var bg = [0, 1, 2].map(function(k){ return clamp(V.bgc[k] / 255, 0, 1); }), tm = q.now / 1000 % 1000;
  var veil = !!V.walk && !V.over;
  function common(P){ gl.useProgram(P.p); gl.uniform3fv(P.u.uHaze, hz); gl.uniform2f(P.u.uFog, V.walk ? 110 : fog0, V.walk ? 420 : V.night ? 95 : 80); gl.uniform2f(P.u.uRes, W, H); if (P.u.uM) gl.uniformMatrix4fv(P.u.uM, false, m); if (P.u.uSky) gl.uniform3fv(P.u.uSky, sky); if (P.u.uTime) gl.uniform1f(P.u.uTime, tm); if (P.u.uBg) gl.uniform3fv(P.u.uBg, bg); }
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
  /* a walk's solids are kept a side at a time (fo), so the sides of a piece that face away are not sent at all: a camera outside a box
     sees three sides of six at most. Neighbouring sides go in one call. */
  function faces(k){ var f = k.fo, e = p.e, c = k.c, m = 0.3, on = [e[0] > c[0] - k.hx - m, e[0] < c[0] + k.hx + m, e[1] > c[1] - k.hy - m, e[1] < c[1] + k.hy + m, true, e[2] < c[2] + k.r], a = -1, b = 0; for (var q = 0; q < 6; q++){ if (on[q] && f[q + 1] > f[q]){ if (a < 0) a = f[q]; b = f[q + 1]; } else if (a >= 0 && f[q + 1] - f[q] > 60){ chunk(k.a + a, b - a); drawn += b - a; a = -1; } } if (a >= 0){ chunk(k.a + a, b - a); drawn += b - a; } }
  // near the camera, or over the round window about him: that piece is drawn in the see-through pass, the rest as anything else
  function lensed(k){ var d = V.dep(k.c[0], k.c[1], k.c[2]); if (d - k.r < 2.8) return true; var hp = p.f * V.tall / bd, a = V.pr(k.c[0], k.c[1], k.c[2]), r = p.f * k.r / Math.max(1, d - k.r * 0.5), b = V.pr(V.ball[0], V.ball[1], V.ball[2]); return Math.abs(a[0] - b[0]) < r + hp * 1.15 && Math.abs(a[1] - b[1]) < r + hp * 1.25; }
  // 0 the hole's own, 1 the land behind the ball, 2 the land that may stand between it and the camera, which can dissolve
  for (i = 0; i < V.chunks.length; i++){ var k = V.chunks[i]; k.on = !seen(k) ? -1 : !k.land ? (V.see && k.own && inWay(k) ? 3 : 0) : V.over || V.dep(k.c[0], k.c[1], k.c[2]) - k.r > bd ? 1 : veil ? (lensed(k) ? 4 : 1) : 2; }
  for (var ps = 0; ps < 4; ps++){ if (ps === 2) solids(g.L); if (ps === 3){ solids(g.L); gl.uniform4f(g.L.u.uClear, bs[0] / p.W, 0.3, 0.45, bd); } var a = -1, n = 0; for (i = 0; i < V.chunks.length; i++){ k = V.chunks[i]; if (k.on !== ps) continue; if (k.fo && k.n > 700){ if (n) chunk(a, n); a = -1; n = 0; faces(k); continue; } drawn += k.n; if (a >= 0 && a + n === k.a) n += k.n; else { if (n) chunk(a, n); a = k.a; n = k.n; } } if (n) chunk(a, n); }
  common(g.G); gl.uniform1i(g.G.u.uT, 0); gl.uniform3fv(g.G.u.uE, p.e); gl.uniform4f(g.G.u.uB, V.b[0], V.b[1], V.b[2], V.b[3]); gl.bindVertexArray(g.ag);
  [[V.carpet, g.tc, V.landN, V.gm.n - V.landN, 0], [V.land, g.tl, 0, V.landN, 1]].forEach(function(r){ var T = r[0]; gl.uniform4f(g.G.u.uTR, T.x, T.y, T.w * T.s, T.h * T.s); gl.uniform1f(g.G.u.uEdge, V.walk ? 0 : r[4]); gl.uniform1f(g.G.u.uKit, V.kit ? 1 : 0); gl.bindTexture(gl.TEXTURE_2D, r[1]); if (r[3]) chunk(r[2], r[3]); });
  var late = null; if (V.walk){ common(g.F); gl.uniform3fv(g.F.u.uE, p.e); gl.bindVertexArray(g.af); chunk(0, V.far.n); late = walkDraw(); }
  common(g.K); gl.uniform3fv(g.K.u.uF, V.F); gl.uniform3fv(g.K.u.uR, V.R); gl.uniform3fv(g.K.u.uU, V.U); gl.uniform4f(g.K.u.uL, hx, p.H / 2 / p.f, 1 - 2 * p.cy, 0); gl.uniform1f(g.K.u.uNight, V.night ? 1 : 0); gl.uniform1i(g.K.u.uT, 0); gl.bindTexture(gl.TEXTURE_2D, g.tk); gl.bindVertexArray(g.ak); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); if (late) late();
  /* the walk's things: the far trees and houses in bunches by where they stand, so what is behind the camera is skipped, then what
     moves this frame (q.items), the shadows under them, the people, and last whatever has to be seen through */
  function walkDraw(){ common(g.I); gl.uniformMatrix4fv(g.I.u.uM, false, m); var I = q.items || [], n = 0;
    if (V.herd){ if (V.herd.g !== g){ V.herd.g = g; V.herd.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, V.herd.vb); gl.bufferData(gl.ARRAY_BUFFER, V.herd.d, gl.STATIC_DRAW); } V.herd.b.forEach(function(k){ if (seen(k)){ placed(g, k.m, V.herd.vb, k.a, k.n); drawn += k.n * k.m.sol.n; } }); }
    var mv9 = I.filter(function(a){ return a.m.lod; }), veil9 = V.kit ? kitDraw(q.layer ? [] : mv9) : null; if (q.layer){ floorLayer(q.layer); if (V.kit) kitDraw(mv9, 0); } if (V.kit) I = I.filter(function(a){ return !a.m.lod; }); common(g.I); gl.uniformMatrix4fv(g.I.u.uM, false, m);
    I.sort(function(a, b){ return a.m.id - b.m.id; }); var S = q.shadows || [], P = q.people || [], D = new Float32Array((I.length + S.length) * 8 + 8), put = function(a){ D.set([a.x, a.y, a.z, a.s, Math.cos(a.yaw || 0), Math.sin(a.yaw || 0), a.sz || 1, a.a == null ? 1 : a.a], n++ * 8); }; I.forEach(put); S.forEach(put);
    gl.bindBuffer(gl.ARRAY_BUFFER, g.vi); gl.bufferData(gl.ARRAY_BUFFER, D, gl.DYNAMIC_DRAW); for (var i = 0; i < I.length;){ var j = i; while (j < I.length && I[j].m === I[i].m) j++; placed(g, I[i].m, g.vi, i, j - i); i = j; }
    return function(){ gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); if (S.length){ common(g.I); gl.uniformMatrix4fv(g.I.u.uM, false, m); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -2); placed(g, shadowDisc(), g.vi, I.length, S.length); gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true); }
      var qn = (900 + 0.4) / (900 - 0.4), qw = -2 * 900 * 0.4 / (900 - 0.4); if (q.figs && q.figs.length) window.RTT_PUTT_FIG.draw(g, V, q.figs, { m:m, qn:qn, qw:qw, sun:V.sun3 || SUN, haze:hz, fog:[V.walk ? 110 : fog0, V.walk ? 420 : 95], night:!!V.night });   // people in pixels, lit by this sun (fig3d.js)
      gl.useProgram(g.P.p); gl.uniform1i(g.P.u.uT, 0); gl.bindVertexArray(g.aq);
      P.forEach(function(a){ var d = Math.max(0.5, a.d - 0.5); gl.bindTexture(gl.TEXTURE_2D, picTex(g, a.im)); gl.uniform1f(g.P.u.uA, a.a == null ? 1 : a.a); gl.uniform4f(g.P.u.uR, a.x / p.W * 2 - 1, 1 - a.y / p.H * 2, (a.x + a.w) / p.W * 2 - 1, 1 - (a.y + a.h) / p.H * 2); gl.uniform2f(g.P.u.uZ, d * qn + qw, d); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); });
      var L = V.chunks.filter(function(k){ return k.on === 4; }); if (L.length){ L.sort(function(a, b){ return V.dep(b.c[0], b.c[1], b.c[2]) - V.dep(a.c[0], a.c[1], a.c[2]); }); common(g.V); gl.uniformMatrix4fv(g.V.u.uM, false, m); var hp = p.f * V.tall / bd * g.scale, c0 = V.pr(V.ball[0], V.ball[1], V.ball[2] + V.tall * 0.1); gl.uniform4f(g.V.u.uW, c0[0] * g.scale, H - c0[1] * g.scale, hp * 1.15, hp * 1.25); gl.uniform1f(g.V.u.uB9, bd); gl.bindVertexArray(g.as);
        // a piece so near and so big that it would fill the picture goes faint all over, and comes back as gently
        L.forEach(function(k){ var dk = V.dep(k.c[0], k.c[1], k.c[2]), want = dk < bd - 0.8 && dk + k.r > 0 && p.f * k.hx * 2 / Math.max(1.5, dk - k.hx * 0.5) > p.W * 0.42 ? 0.24 : 1, st9 = clamp((q.dt || 16) / 260, 0, 1); k.fa = k.fa == null ? want : k.fa + clamp(want - k.fa, -st9, st9); gl.uniform1f(g.V.u.uO, k.fa); gl.colorMask(false, false, false, false); if (k.fo) faces(k); else chunk(k.a, k.n); gl.colorMask(true, true, true, true); if (k.fo) faces(k); else chunk(k.a, k.n); }); V.drawn = drawn * 2 + V.gm.n * 2; }
      if (veil9) veil9(); gl.disable(gl.BLEND); gl.bindVertexArray(null); }; }
  /* a gym's floor paint, and what is painted beyond him: the walk's own canvas as it stood before he was drawn, laid over the room and
     under everything that is a model. r: { cv, x, y, w, h } on the screen */
  function floorLayer(r){ var t = g.layT || (g.layT = gl.createTexture()); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, r.cv); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function(k){ gl.texParameteri(gl.TEXTURE_2D, k[0], k[1]); });
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(g.LY.p); gl.uniform1i(g.LY.u.uT, 0); gl.bindVertexArray(g.aq); gl.uniform4f(g.LY.u.uR, r.x / p.W * 2 - 1, 1 - r.y / p.H * 2, (r.x + r.w) / p.W * 2 - 1, 1 - (r.y + r.h) / p.H * 2); gl.uniform2f(g.LY.u.uZ, 0, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(null); }
  /* The kit's models: each is drawn as finely as it is near, all of one kind and one fineness together. V.kit is what stands on the land,
     [{ m, x, y, z, yaw, s }]; more is what moves this frame. What stands in front of him is kept for the see-through pass. */
  function kitLight(P){ common(P); gl.uniformMatrix4fv(P.u.uM, false, m); gl.uniform3fv(P.u.uSun, V.sun3); gl.uniform1f(P.u.uNight, V.night ? 1 : 0); gl.uniform1f(P.u.uU, V.unit); gl.uniform1f(P.u.uWind, q9.still ? 0 : tm); gl.uniform3f(P.u.uMe, V.ball[0], V.ball[1], V.ball[2]); }
  function kitDraw(more, base){ var B = new Map(), late = [], n = 0, ez = V.ease || 1, fk = Math.min(1.7, Math.max(0.8, p.f / g.dprK / 400)) * ez, hp = p.f * V.tall / bd, c0 = V.pr(V.ball[0], V.ball[1], V.ball[2]), room = V.over; function one(a, mv){ var M = a.m, zc = a.z + M.h * a.s * 0.5, r = Math.hypot(M.r, M.h * 0.5) * a.s, dx = a.x - p.e[0], dy = a.y - p.e[1], dz = zc - p.e[2], cz = dx * V.F[0] + dy * V.F[1] + dz * V.F[2]; if (cz < -r) return; var cx = dx * V.R[0] + dy * V.R[1], cu = dx * V.U[0] + dy * V.U[1] + dz * V.U[2]; if (!mv && !room && r * p.f < 4.4 / ez * g.dprK * cz) return; if (Math.abs(cx) - cz * hx > r * sx || cu - cz * tU > r * su || -cu - cz * tD > r * sd) return;
      var d = Math.max(0, cz - r * 0.6) / fk, big = M.turned && M.lod[0].sol.n > 5000, small = M.r < 1.4 && !mv, l = d < (big ? 12 : small ? 13 : M.turned ? 22 : 30) ? 0 : d < (big ? 36 : small ? 32 : 58) ? 1 : d < 120 ? 2 : 3; while (l > 0 && !M.lod[l].sol.n) l--; var L = M.lod[l];
      if (!room && !mv && M.h * a.s > 0.75 && cz - r < bd - 0.2){ var q = Math.max(1, cz), sz = p.f / q, X = p.W / 2 + cx * sz; if (cz - r < 2.8 || Math.abs(X - c0[0]) < M.r * a.s * sz + hp * 1.15){ late.push([a, L, cz, r]); return; } } var k = B.get(L); if (!k) B.set(L, k = []); k.push(a); n++; }
    if (base !== 0) V.kit.forEach(function(a){ one(a, 0); }); more.forEach(function(a){ one(a, 1); }); var D = new Float32Array((n + late.length) * 8 + 8), o = 0; function put(a){ D[o++] = a.x; D[o++] = a.y; D[o++] = a.z; D[o++] = a.s; D[o++] = Math.cos(a.yaw || 0); D[o++] = Math.sin(a.yaw || 0); D[o++] = a.sz || 1; D[o++] = a.m.sway || 0; } B.forEach(function(k){ k.forEach(put); }); late.sort(function(a, b){ return b[2] - a[2]; }); late.forEach(function(q){ put(q[0]); });
    gl.bindBuffer(gl.ARRAY_BUFFER, g.vm); gl.bufferData(gl.ARRAY_BUFFER, D, gl.DYNAMIC_DRAW); kitLight(g.M); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); var at = 0; B.forEach(function(k, L){ gl.uniform1f(g.M.u.uU, k[0].m.u || V.unit); placed(g, L, g.vm, at, k.length); drawn += L.sol.n * k.length; at += k.length; }); gl.disable(gl.CULL_FACE);
    return late.length ? function(){ kitLight(g.MV); var hq = hp * g.scale, c1 = V.pr(V.ball[0], V.ball[1], V.ball[2] + V.tall * 0.1); gl.uniform4f(g.MV.u.uW, c1[0] * g.scale, H - c1[1] * g.scale, hq * 1.15, hq * 1.25); gl.uniform1f(g.MV.u.uB9, bd); gl.enable(gl.CULL_FACE); late.forEach(function(q, i){ var a = q[0], wide = a.m.r * a.s, want = q[2] < bd - 0.8 && q[2] + q[3] > 0 && p.f * wide * 2 / Math.max(1.5, q[2] - wide * 0.5) > p.W * 0.42 && a.m.h * a.s > 3 ? 0.24 : 1, st9 = clamp((q9.dt || 16) / 260, 0, 1); a.fa = a.fa == null ? want : a.fa + clamp(want - a.fa, -st9, st9); gl.uniform1f(g.MV.u.uO, a.fa); gl.colorMask(false, false, false, false); placed(g, q[1], g.vm, n + i, 1); gl.colorMask(true, true, true, true); placed(g, q[1], g.vm, n + i, 1); drawn += q[1].sol.n; }); gl.disable(gl.CULL_FACE); } : null; }
  V.drawn = drawn * 2 + V.gm.n * 2;
  // a thick wood is a great many faces: past a ceiling the far trees go over to their rougher selves a little nearer, a little a frame, and come back when there is room
  if (V.kit) V.ease = clamp((V.ease || 1) * (V.drawn > 2.2e5 ? 0.985 : V.drawn < 1.8e5 ? 1.01 : 1), 0.55, 1);
  // a device that cannot hold the rate is given fewer pixels, never fewer frames
  if (q.dt > 0 && q.dt < 200 && !q.fixed){ g.avg = (g.avg || 16) * 0.93 + q.dt * 0.07; g.cnt = (g.cnt || 0) + 1; if (g.cnt > 40 && g.avg > 25 && g.scale > 0.5){ g.scale = Math.max(0.5, g.scale * 0.82); g.cnt = 0; g.avg = 16; } }
  // asked twice only, since asking makes the card stop and answer: did it refuse anything it was given?
  if (V.kit && (V.fr9 = (V.fr9 || 0) + 1) && (V.fr9 === 1 || V.fr9 === 40)){ var er9 = gl.getError(); if (er9 && !gl.isContextLost()) V.glerr = 'gl error ' + er9; }
  return true; }
/* WHAT LIES FLAT ON THE CARPET IS PAINTED OVER THE PICTURE, so the rails and the blocks are cut back out of it: a raft or a
   river then passes behind the rail, as it should. Anything low on the ground that a standing thing covers is behind it. */
function hull(P){ P.sort(function(a, b){ return a[0] - b[0] || a[1] - b[1]; }); var H = [], half = function(it){ var s = H.length; for (var i = 0; i < P.length; i++){ var p = P[it ? P.length - 1 - i : i]; while (H.length >= s + 2){ var a = H[H.length - 2], b = H[H.length - 1]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; H.pop(); } H.push(p); } H.pop(); }; half(0); half(1); return H; }
function cutOut(ctx, V, d0, d1){ var C = V.C, L = V.cuts; if (!L){ L = V.cuts = []; C.edges.forEach(function(e){ var dx = e[2] - e[0], dy = e[3] - e[1], l = Math.hypot(dx, dy); if (l < 1e-6) return; dx /= l; dy /= l; var n = Math.max(1, Math.ceil(l / 2.5)), x = 0.3, ps = (C.polys || [C.poly]).map(function(p){ return p.pts || p; }), sg = window.RTT_PUTT.inAny(ps, (e[0] + e[2]) / 2 - dy * 0.06, (e[1] + e[3]) / 2 + dx * 0.06) >= 0 ? -1 : 1; for (var i = 0; i < n; i++){ var a = i ? l * i / n : -x, b = i === n - 1 ? l + x : l * (i + 1) / n, q = []; [a, b].forEach(function(t){ [0, 0.78 * sg].forEach(function(s){ q.push([e[0] + dx * t - dy * s, e[1] + dy * t + dx * s]); }); }); var z = V.zAt(e[0] + dx * l * (i + 0.5) / n + dy * sg * 0.1, e[1] + dy * l * (i + 0.5) / n - dx * sg * 0.1); L.push({ q:q, z0:z - 0.1, z1:z + 0.6 }); } });
    (C.blocks || []).forEach(function(b){ var zt = 0.95 + (b.tri ? 1.9 : b.low ? 0.7 : 1.5), q = b.rot; if (b.tri){ L.push({ q:b.tri, z0:0.95, z1:zt }); return; }
    if (q){ L.push({ q:[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function(k){ return [q.cx + q.c * q.hl * k[0] - q.s * q.hw * k[1], q.cy + q.s * q.hl * k[0] + q.c * q.hw * k[1]]; }), z0:0.95, z1:zt }); return; } var nx = Math.max(1, Math.ceil((b.x1 - b.x0) / 1.5)), ny = Math.max(1, Math.ceil((b.y1 - b.y0) / 1.5)); for (var i = 0; i < nx; i++) for (var j = 0; j < ny; j++){ if (i && j && i < nx - 1 && j < ny - 1) continue; var X = function(q){ return b.x0 + (b.x1 - b.x0) * q / nx; }, Y = function(q){ return b.y0 + (b.y1 - b.y0) * q / ny; }; L.push({ q:[[X(i), Y(j)], [X(i + 1), Y(j)], [X(i + 1), Y(j + 1)], [X(i), Y(j + 1)]], z0:0.95, z1:zt }); } });
    (C.bumpers || []).forEach(function(u){ var z = V.zAt(u.x, u.y), q = []; for (var a = 0; a < 8; a++) q.push([u.x + Math.cos(a * Math.PI / 4) * u.r * 0.8, u.y + Math.sin(a * Math.PI / 4) * u.r * 0.8]); L.push({ q:q, z0:z, z1:z + u.r * 1.5 }); }); }
  ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; ctx.globalAlpha = 1; ctx.beginPath();
  L.forEach(function(k){ var P = [], near = 1e9; k.q.forEach(function(p){ near = Math.min(near, V.dep(p[0], p[1], k.z1)); P.push(V.pr(p[0], p[1], k.z0), V.pr(p[0], p[1], k.z1)); }); if (near < 0.4 || (d0 != null && (near >= d0 || near < d1))) return; var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; P.forEach(function(p){ x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }); if (x1 < 0 || y1 < 0 || x0 > V.pc.W || y0 > V.pc.H) return;
    hull(P).forEach(function(p, i){ i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.closePath(); }); ctx.fill(); ctx.restore(); }
// keep what follows on the course: each room as the camera sees it, cut where it passes behind the camera
function clipTo(ctx, V){ ctx.beginPath(); (V.C.polys || [V.C.poly]).forEach(function(pl){ var P = (pl.pts || pl).map(function(p){ return [p[0], p[1], V.zAt(p[0], p[1])]; }), Q = []; for (var i = 0; i < P.length; i++){ var a = P[i], b = P[(i + 1) % P.length], da = V.dep(a[0], a[1], a[2]) - 0.35, db = V.dep(b[0], b[1], b[2]) - 0.35; if (da >= 0) Q.push(a); if ((da >= 0) !== (db >= 0)){ var t = da / (da - db); Q.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); } }
    if (Q.length < 3) return; Q = Q.map(function(p){ return V.pr(p[0], p[1], p[2]); }); var A = 0; Q.forEach(function(p, i){ var n = Q[(i + 1) % Q.length]; A += p[0] * n[1] - n[0] * p[1]; }); if (A < 0) Q.reverse(); Q.forEach(function(p, i){ i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.closePath(); }); ctx.clip(); }
window.RTT_PUTT_CAM = { WK:WK, prog:prog, why:function(w){ if (w) WHY = w; return WHY; }, skin:function(on){ NOSKIN = !on; }, scene:scene, model:model, puffed:puffed, walk:walk, canvas:function(){ return G ? G.cv : null; }, quality:function(q){ if (G) G.scale = Math.min(G.scale, q); }, cutOut:cutOut, clipTo:clipTo, API_VERSION:API, ok:ok, slices:slices, render:render, attach:attach, detach:detach, drive:drive, draw:draw, at:at, heading:heading, wrap:wrap, begin:begin, bar:bar, post:post, vane:vane, _gl:function(){ return G; } };
})();
