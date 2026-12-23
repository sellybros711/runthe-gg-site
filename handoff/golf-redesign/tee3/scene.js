/* The country club, as one scene for the game's own voxel renderer (golf/putt/hole3d.js, fine, with the fx pass).
   Feet, x east (right), y south (toward the camera), z up; the ground is at about z 0.
   The camera is lower than a trail's (25 degrees, not 42) and closer in, so the clubhouse is the hero: you arrive up the
   avenue, round the drive and its fountain, to the porch. At the fork near the bottom the left branch goes to the
   championship hole (rolling fairway, a big green and its flag, bunkers, a grandstand, the leaderboard) and the right
   branch into the mini golf (the windmill, carpet holes, a bridge, a castle, a lighthouse). */
window.CLUB = (function(){
var CT = window.__CT, PT = window.RTT_PUTT;
var BUILD = CT.BUILD, box = CT.box, gable = CT.gable, hash = CT.hash, vn = CT.vn, fbm = CT.fbm;
var ELEV = 25, TCELL = 0.125, SVC = 0.044;
var ART = 0.05, B0 = [-41, -44, 41, 38];   // set per picture by picture()
var FORK = [0, 24];
/* THE MINI GOLF CORNER WEARS THE PLAYER'S WORLD. THEME is the world (null draws the base: the corner left as plain lawn);
   STY is that world's look, read off the game's own tables: THEMES (carpet, rail, flag, stream, bumper and decor skins)
   and the trail's KIT (the ground, the trees, the landmarks). Everything outside the corner never reads it. */
var THEME = null, STY = null;
var log = function(){ console.log('[club] ' + Array.prototype.join.call(arguments, ' ')); };

/* ------------------------------------------------------------------ shapes */
function sm(a, b, x){ var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
function segD(px, py, ax, ay, bx, by){ var ex = bx - ax, ey = by - ay, l2 = ex * ex + ey * ey || 1e-9, t = Math.max(0, Math.min(1, ((px - ax) * ex + (py - ay) * ey) / l2)); return Math.hypot(px - ax - ex * t, py - ay - ey * t); }
function plD(pl, x, y){ var d = 1e9; for (var i = 0; i + 1 < pl.length; i++){ var v = segD(x, y, pl[i][0], pl[i][1], pl[i + 1][0], pl[i + 1][1]); if (v < d) d = v; } return d; }
function bez(a, c, e, n){ var o = []; for (var i = 0; i <= n; i++){ var t = i / n, u = 1 - t; o.push([u * u * a[0] + 2 * u * t * c[0] + t * t * e[0], u * u * a[1] + 2 * u * t * c[1] + t * t * e[1]]); } return o; }
function ell(x, y, cx, cy, rx, ry){ return Math.hypot((x - cx) / rx, (y - cy) / ry); }
function rrect(x, y, x0, y0, x1, y1, r){ var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hw = (x1 - x0) / 2, hd = (y1 - y0) / 2, qx = Math.max(Math.abs(x - cx) - (hw - r), 0), qy = Math.max(Math.abs(y - cy) - (hd - r), 0);
  var ox = Math.abs(x - cx) - (hw - r), oy = Math.abs(y - cy) - (hd - r); return Math.hypot(qx, qy) + Math.min(Math.max(ox, oy), 0) - r; }

/* ------------------------------------------------------------------ the layout */
var CLUB = { x0:-8.6, x1:8.6, y0:-20, y1:-10, wh:8.4, rr:3.8 };     // the main block, its porch on the front (y1)
var WING = { x0:8.6, x1:15.8, y0:-18.6, y1:-11.4, wh:6.6, rr:2.9 };
var DRIVE = [0, -1.6, 2.8, 6.4];                                     // the circular drive: centre, the island's and the outer radius
var FOUNTAIN = [0, -1.6];
var AV = [[0, 40], [0, 3]], AV_W = 2.3;
var LB = bez([0, 24], [-8, 24.6], [-15, 23.4], 16).concat(bez([-15, 23.4], [-19, 22.6], [-22.6, 24.4], 8).slice(1)), LB_W = 1.7;
var RB = bez([0, 24], [7, 24.4], [11.2, 20.6], 16).concat(bez([11.2, 20.6], [13.6, 19.2], [17.4, 19.4], 8).slice(1)), RB_W = 1.6;
var APRON = [-16.6, -11.8, 16.6, -7.6];
var CARTP = [[-22.6, 24.4], [-14.4, 19.4], [-8.2, 12.6], [-7.2, 6.4], [-7.6, -0.4], [-8.2, -7.8]], CARTP_W = 0.95;
// the championship hole: the tee down in the front left, the fairway rolling up to the green
var TEE = [-31.2, 23.2, -24.6, 27.2], FAIR = [[-27.6, 23], [-26.6, 15.6], [-21, 10], [-16.4, 6.2]];
var GREEN = [-13.2, 1.8, 5.8, 3.3], PIN = [-10.8, 1.3];
var BUNK = [[-8.6, 5.4, 1.5, 0.85], [-20.8, 4.0, 2.2, 1.25], [-16.4, -2.7, 3.2, 0.95], [-31.8, 11.6, 2.4, 1.3], [-21.6, 13.4, 1.6, 0.9]];
var POND = [-35.6, 18.4, 5.2, 3.4];
var STANDS = [[-19.4, -7.6, 11, 5], [-33.6, -1.6, 9, 4.6]], BOARD = [-27.4, -3.4];
// the mini golf: each hole a union of rounded boxes on its plinth, with its rail
var MG = [
  { col:['#2fae5c', '#28a052'], rooms:[[8.5, 2.4, 11.5, 15.4]], tee:[10, 14.1], cup:[10, 3.3] },                                // the windmill hole
  { col:['#2f86d8', '#2a78c4'], rooms:[[13.8, 3.2, 16.8, 15.6], [13.8, 3.2, 25.6, 6.2]], tee:[15.3, 14.3], cup:[24, 4.7] },     // over the bridge
  { col:['#e0503e', '#cc4434'], rooms:[[12.6, 26.6, 27.4, 29.6], [24.4, 18.6, 27.4, 29.6]], tee:[14.2, 28.1], cup:[25.9, 20] },
  { col:['#8a5ad8', '#7a4ec4'], rooms:[[18.4, 14.8, 29, 17.6]], tee:[19.8, 16.2], cup:[28.6, 16.2] },                            // into the castle
  { col:['#18a8a0', '#14968e'], rooms:[[24.2, -4.2, 32.4, -1.4], [29.4, -4.2, 32.4, 6.6]], tee:[30.9, 5.4], cup:[25.6, -2.8] },  // round the lighthouse pool
  { col:['#f0a028', '#dc8e1c'], rooms:[[30.6, 21.6, 39.8, 24.6]], tee:[38.4, 23.1], cup:[32, 23.1] }
];
var STREAM = [[6.2, 10.4], [10, 9.6], [13.4, 9.4], [17.4, 10.8], [22, 10], [27, 11.8], [32, 10.8], [37, 12], [43, 11]], STREAM_W = 1.0;
var LPOOL = [36.2, -5.8, 3.4, 2.4];
var MGX = 7.4, WMILL = [10, 1.2], CASTLE = [31.6, 16.2], LHOUSE = [36.2, -6.2];

/* ------------------------------------------------------------------ the ground */
function mgSD(h, x, y){ var d = 1e9; for (var i = 0; i < h.rooms.length; i++){ var r = h.rooms[i], v = rrect(x, y, r[0], r[1], r[2], r[3], 0.45); if (v < d) d = v; } return d; }
function streamC(x){ for (var i = 0; i + 1 < STREAM.length; i++){ var a = STREAM[i], c = STREAM[i + 1]; if (x >= a[0] && x <= c[0]){ var t = (x - a[0]) / (c[0] - a[0]); return a[1] + (c[1] - a[1]) * (t * t * (3 - 2 * t)); } } return 10.8; }
function streamD(x, y){ return plD(STREAM, x, y) - STREAM_W; }
function hump(x, y){ var c = streamC(x), u = (y - c) / 2.3; return u > -1 && u < 1 ? 0.95 * Math.cos(u * Math.PI / 2) : 0; }
function fairHW(y){ return 4.6 + sm(24, 4, y) * 1.4; }
function fairD(x, y){ return plD(FAIR, x, y) - fairHW(y); }
function pondD(x, y){ return ell(x, y, POND[0], POND[1], POND[2], POND[3]) - 1 + (vn(x * 0.35, y * 0.35, 9) - 0.5) * 0.3; }
function lpoolD(x, y){ return ell(x, y, LPOOL[0], LPOOL[1], LPOOL[2], LPOOL[3]) - 1 + (vn(x * 0.5, y * 0.5, 19) - 0.5) * 0.22; }
function bunkD(x, y){ var d = 9; for (var i = 0; i < BUNK.length; i++){ var k = BUNK[i], v = ell(x, y, k[0], k[1], k[2], k[3]) - 1 + (vn(x * 0.9, y * 0.9, i + 3) - 0.5) * 0.22; if (v < d) d = v; } return d; }
function driveD(x, y){ var r = Math.hypot(x - DRIVE[0], y - DRIVE[1]); return Math.abs(r - (DRIVE[2] + DRIVE[3]) / 2) - (DRIVE[3] - DRIVE[2]) / 2; }
function walkD(x, y){ return Math.min(plD(AV, x, y) - AV_W, plD(LB, x, y) - LB_W, plD(RB, x, y) - RB_W, driveD(x, y), rrect(x, y, APRON[0], APRON[1], APRON[2], APRON[3], 1.2)); }
var BEDS = [[-11.6, 22.4, 1.1], [12.4, 23.8, 1.0], [-7.6, -8.6, 0.9], [7.6, -8.6, 0.9]];
function bedD(x, y){ var d = 9; for (var i = 0; i < BEDS.length; i++){ var k = BEDS[i], v = Math.hypot(x - k[0], y - k[1]) - k[2]; if (v < d) d = v; }
  var fr = Math.abs(Math.hypot(x - FOUNTAIN[0], y - FOUNTAIN[1]) - 2.55) - 0.3; if (fr < d) d = fr;
  if (y > -10.0 && y < -9.4 && Math.abs(x) < 8.4 && Math.abs(x) > 3.4) d = Math.min(d, -0.1);     // the bed under the front windows
  if (y > -11.4 && y < -10.8 && Math.abs(x) > 8.8 && Math.abs(x) < 15.6) d = Math.min(d, -0.1);   // and under the wings'
  if (THEME && Math.abs(x - MGX) < 0.4 && y > -7.4 && y < 17.2 && Math.abs(streamD(x, y)) > 0.8) d = Math.min(d, -0.1);   // a low border of flowers along the mini golf
  return d; }
function zoneD(x, y){ var w = (vn(x * 0.3, y * 0.3, 41) - 0.5) * 0.9; return Math.max(MGX + 0.4 - x, (-7.2 - 3.4 * sm(16, 22, x)) - y) + w; }   // < 0 inside the corner
function inMG(x, y){ return zoneD(x, y) < 0; }
function mgOn(x, y){ return THEME && inMG(x, y); }
function golfSide(x, y){ return x < -6 && y > -12; }

function H(x, y){
  if (mgOn(x, y)){
    for (var i = 0; i < MG.length; i++){ var sd = mgSD(MG[i], x, y); if (sd < 0){ var hu = hump(x, y), cu = Math.hypot(x - MG[i].cup[0], y - MG[i].cup[1]);
      if (sd > -0.5) return 0.8 + hu; if (cu < 0.22) return 0.3 + hu; return 0.44 + hu; } }
    var sdw = streamD(x, y); if (sdw < 0.5) return sdw < 0 ? -0.42 : -0.42 * (1 - sdw / 0.5);
    var lp = lpoolD(x, y); if (lp < 0.12) return lp < 0 ? -0.5 : -0.5 * (1 - lp / 0.12); }
  var pd = pondD(x, y); if (pd < 0.1) return pd < 0 ? -0.6 : -0.6 * (1 - pd / 0.1);
  var fd = Math.hypot(x - FOUNTAIN[0], y - FOUNTAIN[1]); if (fd < 2.25) return 0.5;
  var w = walkD(x, y); if (w < 0) return 0.02;
  var bed = bedD(x, y); if (bed < 0) return 0.16;
  var bd = bunkD(x, y); if (bd < 0.25) return bd < 0 ? -0.34 + bd * 0.12 : -0.34 * (1 - bd / 0.25) + 0.18 * Math.sin(bd / 0.25 * Math.PI);
  var tz = rrect(x, y, TEE[0], TEE[1], TEE[2], TEE[3], 0.6); if (tz < 0.5) return tz < 0 ? 0.48 : 0.48 * (1 - tz / 0.5);
  var g = ell(x, y, GREEN[0], GREEN[1], GREEN[2], GREEN[3]); if (g < 1.25) return 0.32 + 0.18 * Math.max(0, 1 - g * g) - (g > 1 ? 0.3 * (g - 1) / 0.25 : 0);
  // the land rolls away from what is laid on it: gently by the clubhouse, in long swells out on the golf course
  var away = sm(0.4, 4, Math.min(w, bed + 0.5, inMG(x, y) ? 1.5 : 9, Math.abs(pd) + 0.6)), roll = (fbm(x * 0.05, y * 0.05, 5) - 0.45) * 1.4;
  if (golfSide(x, y)){ roll = (fbm(x * 0.07, y * 0.09, 11) - 0.45) * 2.4 + Math.sin(y * 0.33 + x * 0.12) * 0.35; roll *= sm(0, 3, g - 1.25); }
  if (y < -24 || x < -34 || x > 40) roll *= 1.5;
  if (Math.abs(x) < 18 && y < -6 && y > -23) roll *= 0.15;
  return roll * away;
}

/* ------------------------------------------------------------------ the ground's colours */
function wx(c){ return B0[0] + (c.ti + 0.5) * TCELL; }
function wy(c){ return B0[1] + (c.tj + 0.5) * TCELL; }
function shd(col, f){ var n = parseInt(col.slice(1), 16), r = n >> 16, g2 = n >> 8 & 255, b2 = n & 255; f = 1 - f; return '#' + ((1 << 24) + (Math.round(r * f * 0.92) << 16) + (Math.round(g2 * f) << 8) + Math.round(b2 * Math.min(1, f * 1.08))).toString(16).slice(1); }
var FL = ['#f7e36b', '#ffffff', '#f48fb1', '#e5483a', '#b39ddb', '#ff9a3c'];
function MATS(){
  var out = CT.mats({ spec:{ theme:'clubhouse~home', T:PT.THEMES.clubhouse }, themeAt:function(){ return 'clubhouse~home'; }, L:0, creek:null, gym:null, feet:[], sea:null });
  out.fair = ['', '', '', 0, function(c, R, h3){ var x = wx(c), y = wy(c), band = Math.floor((x * 0.35 + y * 0.94) / 2.4) & 1, n = h3(c.ti, c.tj, 61);
    return R(band ? (n < 0.05 ? '#8ccb63' : '#86c45d') : (n < 0.05 ? '#7ab554' : '#76af51')); }];
  out.rough = ['', '', '', 0, function(c, R, h3){ var a = vn(c.ti * 0.04, c.tj * 0.04, 71), b = vn(c.ti * 0.12, c.tj * 0.12, 72), n = h3(c.ti, c.tj, 62);
    var col = a > 0.68 ? '#62a24a' : a < 0.3 ? '#4f8e3e' : b > 0.66 ? '#5c9a46' : '#579542'; if (n < 0.01) col = '#6eae52'; return R(col); }];
  out.pgreen = ['', '', '', 0, function(c, R){ var x = wx(c), y = wy(c), q = (Math.floor(x / 1.2) + Math.floor(y / 1.2)) & 1; return R(q ? '#93d870' : '#88cf66'); }];
  out.fringe = ['', '', '', 0, function(c, R){ return R('#6fb456'); }];
  out.tee = ['', '', '', 0, function(c, R){ var y = wy(c); return R((Math.floor(y / 0.9) & 1) ? '#8fd46c' : '#84c862'); }];
  out.cup = ['#141414', '#202020', '#141414', 0];
  out.bunker = ['', '', '', 0, function(c, R, h3){ var x = wx(c), y = wy(c), n = h3(c.ti, c.tj, 63); return R(Math.sin(y * 5.5 + vn(x * 0.4, y * 0.4, 4) * 5) > 0.82 ? '#dcc68a' : n < 0.08 ? '#e4d096' : '#f0dea6'); }];
  out.lawn = ['', '', '', 0, function(c, R, h3){ var x = wx(c), n = h3(c.ti, c.tj, 64), band = Math.floor((x + 100) / 2.2) & 1;
    var col = band ? (n < 0.05 ? '#82be5e' : '#7cb85a') : (n < 0.05 ? '#74b054' : '#70ab51'); if (c.edge) col = shd(col, 0.12); return R(col); }];
  var LG = STY && STY.lawn;   // the world's own ground (its KIT g: base, light, dark, how much of the light and dark)
  out.mglawn = ['', '', '', 0, function(c, R, h3){ var n = h3(c.ti >> 1, c.tj >> 1, 65), a = vn(c.ti * 0.05, c.tj * 0.05, 66);
    if (LG) return R(a > 0.66 ? LG[1] : a < 0.28 ? LG[2] : n < 0.04 ? LG[1] : LG[0]); return R(a > 0.66 ? '#86c262' : n < 0.04 ? '#94cc6c' : '#7dba5c'); }];
  out.pave = ['', '', '', 0, function(c, R, h3){ var p = ['#e2d8c0', '#ece4d0', '#c8bca0'], sx = c.ti % 8, sy = (c.tj + (Math.floor(c.ti / 8) % 2) * 4) % 8, n = h3(c.ti, c.tj, 5);
    var col = (sx === 0 || sy === 0) ? p[2] : n < 0.16 ? p[1] : p[0]; if (c.edge) col = shd(col, 0.16); return R(col); }];
  // the drive: pale gravel with a dressed stone kerb
  out.drive = ['', '', '', 0, function(c, R, h3){ var n = h3(c.ti, c.tj, 8), m = h3(c.ti >> 1, c.tj >> 1, 9); var col = n < 0.1 ? '#cfc2a4' : m < 0.2 ? '#e6dcc4' : '#dcd0b4'; if (c.edge) col = '#b8ac90'; return R(col); }];
  out.cartpath = ['', '', '', 0, function(c, R, h3){ var n = h3(c.ti, c.tj, 7); var col = n < 0.2 ? '#9a9890' : '#8e8c84'; if (c.edge) col = '#7a786f'; return R(col); }];
  out.bed = ['', '', '', 0, function(c, R, h3){ var n = h3(c.ti, c.tj, 67), m = h3(c.ti >> 1, c.tj >> 1, 68), fq = h3(c.ti >> 1, c.tj >> 1, 69);
    if (m < 0.42 && ((c.ti & 1) + (c.tj & 1)) !== 2) return R(FL[(fq * FL.length) | 0]); return R(n < 0.5 ? '#2f6e2e' : '#3b7e36'); }];
  var SC2 = STY ? STY.stream : ['#3a8ec4', '#7cc4e8'];
  out.stream = ['', '', '', 0, function(c, R){ return R(((c.ti * 3 + c.tj * 5) % 13) < 2 ? SC2[1] : SC2[0]); }];
  out.bank = ['#9a8a6e', '#a89878', '#7e705a', 0.3];
  out.fpool = ['', '', '', 0, function(c, R){ return R(((c.ti * 3 + c.tj * 5) % 13) < 2 ? '#7cc4e8' : '#3a8ec4'); }];   // the fountain's water, the same in every world
  var RL = STY ? STY.rail : '#f4efe2'; out.rail = ['', '', '', 0, function(c, R){ return R(RL); }];
  out.tmat = ['', '', '', 0, function(c, R){ return R('#3a3f48'); }];
  for (var i = 0; i < MG.length; i++) (function(col, i){ out['mg' + i] = ['', '', '', 0, function(c, R, h3){ var n = h3(c.ti, c.tj, 70 + i); return R(n < 0.1 ? col[1] : col[0]); }]; })(STY ? STY.carpets[i] : MG[i].col, i);
  return seasonMats(out);
}
function MAT(x, y){
  if (mgOn(x, y)){
    for (var i = 0; i < MG.length; i++){ var h = MG[i], sd = mgSD(h, x, y); if (sd < 0){ if (sd > -0.5) return ['rail'];
      if (Math.hypot(x - h.cup[0], y - h.cup[1]) < 0.22) return ['cup'];
      if (Math.abs(x - h.tee[0]) < 0.55 && Math.abs(y - h.tee[1]) < 0.35) return ['tmat']; return ['mg' + i]; } }
    var sdw = streamD(x, y); if (sdw < 0) return ['stream']; if (sdw < 0.4) return ['bank'];
    var lp = lpoolD(x, y); if (lp < 0) return ['stream']; if (lp < 0.1) return ['bank']; }
  var pd = pondD(x, y); if (pd < 0) return ['water']; if (pd < 0.09) return ['bank'];
  var fd = Math.hypot(x - FOUNTAIN[0], y - FOUNTAIN[1]); if (fd < 2.25) return ['fpool'];
  var dd = driveD(x, y); if (dd < 0) return ['drive', dd > -0.3 ? { edge:1 } : null];
  var w = walkD(x, y); if (w < 0) return ['pave', w > -0.3 ? { edge:1 } : null];
  if (plD(CARTP, x, y) < CARTP_W) return ['cartpath', plD(CARTP, x, y) > CARTP_W - 0.2 ? { edge:1 } : null];
  if (bedD(x, y) < 0) return ['bed'];
  if (bunkD(x, y) < 0) return ['bunker'];
  if (rrect(x, y, TEE[0], TEE[1], TEE[2], TEE[3], 0.6) < 0) return ['tee'];
  var g = ell(x, y, GREEN[0], GREEN[1], GREEN[2], GREEN[3]); if (g < 1) return Math.hypot(x - PIN[0], y - PIN[1]) < 0.24 ? ['cup'] : ['pgreen']; if (g < 1.16) return ['fringe'];
  if (mgOn(x, y)) return ['mglawn', walkD(x, y) < 0.3 ? { edge:1 } : null];
  var fdd = fairD(x, y); if (fdd < 0) return ['fair'];
  if (x < -6 && y > -12 || x < -30 || y < -24) return ['rough'];
  return ['lawn', w < 0.3 ? { edge:1 } : null];
}

/* ------------------------------------------------------------------ the pieces */
var GLOWS = [], MARKS = {}, POSTS = [];
var XF = null, ARCH = [17.4, 18.2];   // XF: a moved builder's transform, so its lights land where it is drawn
function glow(x, y, z, kind, r, col){ if (XF){ x = XF[0] + x * XF[3]; y = XF[1] + y * XF[3]; z = XF[2] + z * XF[3]; r = (r || 1) * Math.max(0.5, XF[3] * 1.4); } GLOWS.push({ x:x, y:y, z:z, kind:kind, r:r || 1, col:col || '255,200,120' }); }
// a solid too big for one job is built in slices along x, on one grid so the slices meet exactly
function big(B, x0, y0, z0, x1, y1, z1, fn){ var ny = Math.ceil((y1 - y0) / SVC) + 1, nz = Math.ceil((z1 - z0) / SVC) + 1, per = Math.max(16, Math.floor(7e6 / (ny * nz))), nx = Math.ceil((x1 - x0) / SVC) + 1;
  for (var s = 0; s < nx; s += per){ var a = x0 + s * SVC, e = Math.min(x1, x0 + (s + per - 1) * SVC); B.solid(a, y0, z0, e, y1, z1, fn, SVC); } }

var WALL = ['#f8f5ee', '#ece7da'], STONE = '#cfc8b6', TRIM = '#1f4a2c', ROOF = ['#2f6b3e', '#2a6038'], CAP = '#22502f', FRAME = '#ffffff', LIT = ['#ffd27a', '#ffe7a6', '#f0b45a'];
function win(u, t, w, z0, z1){ if (Math.abs(u) > w / 2 + 0.12 || t < z0 - 0.12 || t > z1 + 0.12) return null; if (Math.abs(u) > w / 2 || t < z0 || t > z1) return FRAME;
  if (Math.abs(u) < 0.06 || Math.abs(t - (z0 + (z1 - z0) * 0.62)) < 0.06) return FRAME; return t < z0 + (z1 - z0) * 0.3 ? LIT[2] : (u < 0 ? LIT[0] : LIT[1]); }

function clubhouse(B){
  var C = CLUB, fy = C.y1, cyM = (C.y0 + C.y1) / 2, hd = (C.y1 - C.y0) / 2, hw = (C.x1 - C.x0) / 2, wh = C.wh, slope = C.rr / hd;
  var topMain = function(x, y){ var dy = Math.abs(y - cyM), dx = Math.abs(x); var hip = wh + Math.min(hd + 0.5 - dy, hw + 0.5 - dx) * slope; hip = Math.min(hip, wh + C.rr);
    var cross = (y > cyM && dx < 4.9) ? wh + (4.9 - dx) * (3.4 / 4.9) : -1; return Math.max(hip, Math.min(cross, wh + 3.4)); };
  big(B, C.x0 - 0.6, C.y0 - 0.6, 0, C.x1 + 0.6, C.y1 + 0.7, wh + C.rr + 0.4, function(x, y, z){
    var inW = x > C.x0 && x < C.x1 && y > C.y0 && y < C.y1;
    if (z < wh && inW){ var front = y > fy - 0.3, u = x;
      if (front){ var t = z;
        if (Math.abs(u) < 1.5 && t < 3.8) return Math.abs(u) < 1.32 && t < 3.66 ? (t > 3.0 ? (Math.abs(u) < 0.05 ? FRAME : LIT[1]) : (Math.abs(u) < 0.06 ? '#2a1a10' : '#5a3420')) : FRAME;
        if (Math.abs(t - 4.3) < 0.14) return TRIM;
        var slot = ((u % 2.15) + 2.15) % 2.15 - 1.075;
        if (Math.abs(u) > 2.2){ var wv = t < 4.2 ? win(slot, t, 1.05, 1.0, 3.5) : win(slot, t, 0.95, 5.1, 7.3); if (wv) return wv; }
        else if (t > 4.5){ var wv2 = win(u, t, 1.5, 5.0, 7.5); if (wv2) return wv2; }
        if (Math.abs(Math.abs(u) - 2.2) < 0.14) return '#f4f1ea';
      }
      if (z < 0.7) return STONE; if (z > wh - 0.3) return '#f4f1ea'; return (z * 1.6 | 0) % 2 ? WALL[0] : WALL[1]; }
    // the pediment over the porch, the clock in it
    if (z >= wh && y > fy - 0.32 && y < fy + 0.02 && Math.abs(x) < 4.6){ var top = wh + (4.6 - Math.abs(x)) * (3.2 / 4.6); if (z > top) return null;
      if (z > top - 0.25) return '#f4f1ea'; var cr = Math.hypot(x, z - wh - 1.35); if (cr < 0.78) return cr < 0.62 ? (cr < 0.08 || (Math.abs(x) < 0.05 && z > wh + 1.35 && z < wh + 1.85) || (Math.abs(z - wh - 1.35) < 0.05 && x > 0 && x < 0.4) ? TRIM : '#fbf6e6') : '#c9a24a'; return WALL[0]; }
    if (z >= wh - 0.05){ var tz = topMain(x, y); if (x < C.x0 - 0.5 || x > C.x1 + 0.5 || y < C.y0 - 0.5 || y > C.y1 + 0.5) return null; if (z > tz) return null;
      if (z > tz - 0.22 && Math.abs(tz - (wh + C.rr)) < 0.05) return CAP;
      if (z < wh + 0.22 && (y > C.y1 + 0.2 || y < C.y0 - 0.2 || x > C.x1 + 0.2 || x < C.x0 - 0.2)) return '#f4f1ea';
      return ((z - wh) * 3.2 | 0) % 2 ? ROOF[0] : ROOF[1]; }
    return null; });
  // dormers on the front slope, lit
  [-6.2, 6.2].forEach(function(dx0){ var y1 = C.y1 - 1.1, zr = wh + (hd + 0.5 - Math.abs(y1 - cyM)) * slope;
    B.solid(dx0 - 1.2, y1 - 2.4, zr - 1.6, dx0 + 1.2, y1 + 0.2, zr + 1.6, function(x, y, z){ var u = x - dx0, t = z - (zr - 1.6), ax = Math.abs(u);
      if (ax > 1.1 || y > y1 + 0.1) return null; var peak = 2.3 + (1.1 - ax) * 0.75; if (t > peak) return null;
      if (t > 2.3) return ((t * 3.2) | 0) % 2 ? ROOF[0] : ROOF[1];
      if (y > y1 - 0.25){ var wv = win(u, t, 1.0, 0.8, 2.1); if (wv) return wv; return WALL[0]; } return WALL[1]; }, SVC);
    glow(dx0, y1, zr - 1.6 + 1.45, 'window', 0.7); });
  // the cupola on the ridge, its windows lit, the club flag above it
  var rz = wh + C.rr, qx = 0, qy = cyM;
  B.solid(qx - 1.5, qy - 1.5, rz - 0.6, qx + 1.5, qy + 1.5, rz + 4.2, function(x, y, z){ var dx = Math.abs(x - qx), dy = Math.abs(y - qy), t = z - rz;
    if (t < 2.4){ if (dx > 1.05 || dy > 1.05) return null; if (t < 0.25) return '#f4f1ea'; if (y - qy > 0.85 && dx < 0.7 && t > 0.55 && t < 2.0) return dx < 0.06 ? FRAME : (t > 1.3 ? LIT[1] : LIT[0]); return t > 2.15 ? '#f4f1ea' : WALL[0]; }
    var pr = (t - 2.4) / 1.6; if (pr < 1 && dx < 1.3 * (1 - pr) && dy < 1.3 * (1 - pr)) return ((t * 4) | 0) % 2 ? ROOF[0] : ROOF[1]; return null; }, SVC);
  glow(qx, qy + 1.05, rz + 1.3, 'window', 0.9);
  var pz = rz + 3.6, ptop = pz + 4.2;
  B.solid(qx - 0.2, qy - 0.2, pz, qx + 2.9, qy + 0.2, ptop + 0.2, function(x, y, z){ var dx = x - qx, dy = y - qy;
    if (Math.hypot(dx, dy) < 0.07 && z < ptop) return '#f4f4f4'; if (Math.hypot(dx, dy, z - ptop) < 0.14) return '#e8c23a';
    if (dx > 0.06 && dx < 2.7 && z > ptop - 1.75 && z < ptop - 0.15 && Math.abs(dy - 0.12 * Math.sin(dx * 2.6)) < 0.06){ var vz = z - (ptop - 1.75); return Math.abs(vz - 0.8) < 0.16 ? '#f1d04a' : '#2f7d3e'; }
    return null; }, SVC);
  MARKS.roofFlag = [qx + 1.4, qy, ptop - 0.95]; MARKS.roofFlagPole = [qx, qy, ptop];
  // the porch: four white columns, a flat roof with a white balustrade, three steps down to the drive
  var py0 = fy, py1 = fy + 2.4;
  B.solid(-4.6, py0 - 0.1, 0, 4.6, py1 + 1.4, 5.6, function(x, y, z){ var ax = Math.abs(x);
    if (y > py1 && y < py1 + 1.3 && ax < 3.2){ var st = Math.floor((y - py1) / 0.43); if (z < 0.42 - st * 0.14 && z > -0.1) return (z % 0.14 < 0.03) ? '#bdb6a2' : '#e8e2d2'; return null; }
    if (y > py1) return null;
    if (z < 0.42) return ax < 4.5 ? ((y * 2 | 0) % 2 ? '#e8e2d2' : '#ded8c6') : null;
    if (z > 4.2 && z < 4.75 && ax < 4.5) return z > 4.62 ? '#f4f1ea' : (y > py1 - 0.18 ? '#f4f1ea' : '#e4dece');
    if (z >= 4.75 && z < 5.5 && ax < 4.5 && y > py1 - 0.16){ if (z > 5.36) return '#f4f1ea'; return (((x + 9) * 3.2) | 0) % 2 ? '#f4f1ea' : null; }
    for (var k = 0; k < 4; k++){ var cxk = -3.75 + k * 2.5; if (Math.hypot(x - cxk, y - (py1 - 0.45)) < (z < 0.8 || z > 3.9 ? 0.3 : 0.22)) return z < 0.8 || z > 3.9 ? '#ece7da' : ((Math.atan2(y - py1, x - cxk) * 4 | 0) % 2 ? '#ffffff' : '#f0ece2'); }
    return null; }, SVC);
  glow(0, fy, 3.3, 'door', 1.2); MARKS.doorGlow = [0, fy, 3.3];
  [-4.3, 4.3, -7.0, 7.0].forEach(function(u){ glow(u, fy, Math.abs(u) < 5 ? 2.3 : 6.2, 'window', 0.8); });
  [-1.9, 1.9].forEach(function(u){ B.solid(u - 0.3, fy, 2.2, u + 0.3, fy + 0.5, 3.3, function(x, y, z){ var t = z - 2.2, r = Math.hypot(x - u, y - fy - 0.25); if (r > 0.24) return null; if (t > 0.95 || t < 0.12) return '#2a2a30'; return '#ffe6a0'; }, SVC); glow(u, fy + 0.25, 2.8, 'lamp', 1.0, '255,214,140'); });
  // the wings: the dining room on the left with its terrace, the pro shop on the right with its awning
  [-1, 1].forEach(function(sgn){ var x0 = sgn > 0 ? WING.x0 : -WING.x1, x1 = sgn > 0 ? WING.x1 : -WING.x0, y0 = WING.y0, y1 = WING.y1, ww = WING.wh, cxw = (x0 + x1) / 2, cyw = (y0 + y1) / 2, hdw = (y1 - y0) / 2, hww = (x1 - x0) / 2, sl = WING.rr / hdw;
    big(B, x0 - 0.5, y0 - 0.5, 0, x1 + 0.5, y1 + 0.6, ww + WING.rr + 2.6, function(x, y, z){ var inW = x > x0 && x < x1 && y > y0 && y < y1;
      if (z < ww && inW){ if (y > y1 - 0.3){ var u = x - cxw;
          if (sgn > 0 && Math.abs(u + 0.6) < 0.9 && z < 3.7) return Math.abs(u + 0.6) < 0.78 && z < 3.56 ? (z > 2.9 ? LIT[1] : (Math.abs(u + 0.6) < 0.05 ? '#2a1a10' : '#5a3420')) : FRAME;
          var slot = ((u + 0.6) % 2.0 + 2.0) % 2.0 - 1.0; if (!(sgn > 0 && Math.abs(u + 0.6) < 1.4)){ var wv = sgn < 0 ? win(slot, z, 1.3, 0.8, 4.4) : win(slot, z, 1.1, 1.2, 4.0); if (wv) return wv; } }
        if (z < 0.7) return STONE; if (z > ww - 0.3) return '#f4f1ea'; return (z * 1.6 | 0) % 2 ? WALL[0] : WALL[1]; }
      var chx = cxw + sgn * 1.6, chy = cyw - 1.2; if (Math.abs(x - chx) < 0.55 && Math.abs(y - chy) < 0.45 && z < ww + WING.rr + 2.2){ if (z > ww + WING.rr + 1.95) return '#5a4a42'; var row = Math.floor(z * 3.4); return ((z * 3.4) % 1 < 0.15) ? '#c9b49c' : (hash(row, Math.floor(x * 3), 3) < 0.3 ? '#9a3624' : '#ac422e'); }
      if (z >= ww - 0.05){ if (x < x0 - 0.45 || x > x1 + 0.45 || y < y0 - 0.45 || y > y1 + 0.45) return null; var tz = ww + Math.min(hdw + 0.45 - Math.abs(y - cyw), hww + 0.45 - Math.abs(x - cxw)) * sl; tz = Math.min(tz, ww + WING.rr); if (z > tz) return null;
        if (z < ww + 0.2 && (y > y1 + 0.15 || x < x0 - 0.15 || x > x1 + 0.15)) return '#f4f1ea'; if (z > tz - 0.2 && tz >= ww + WING.rr - 0.02) return CAP; return ((z - ww) * 3.2 | 0) % 2 ? ROOF[0] : ROOF[1]; }
      return null; });
    for (var k = 0; k < 3; k++){ var gu = cxw - 0.6 + (k - 1) * 2 + (sgn > 0 ? 2 : 0.6); glow(gu, y1, 2.6, 'window', 0.75); }
  });
  // the awnings: green and white over the pro shop, green and gold over the dining room's doors
  box(B, (WING.x0 + WING.x1) / 2 - 0.6, WING.y1 + 0.8, 3.4, 1.6, 4.6, function(dx, dy, tt){ if (Math.abs(tt - (4.3 - (dy + 0.8) * 0.75)) > 0.13) return null; return Math.floor((dx + 9) * 1.5) % 2 ? '#2f7d3e' : '#f8f4ec'; }, 0.125);
  box(B, -(WING.x0 + WING.x1) / 2, WING.y1 + 0.9, 6.6, 1.8, 5.2, function(dx, dy, tt){ if (Math.abs(tt - (4.9 - (dy + 0.9) * 0.7)) > 0.13) return null; if (dy > 0.75 && ((dx * 2.4 + 20) | 0) % 2) return null; return Math.floor((dx + 9) * 1.5) % 2 ? '#2f7d3e' : '#f1d04a'; }, 0.125);
}

function fountain(B){ var x = FOUNTAIN[0], y = FOUNTAIN[1];
  B.solid(x - 2.6, y - 2.6, -0.1, x + 2.6, y + 2.6, 4.2, function(px, py, pz){ var r = Math.hypot(px - x, py - y), t = pz;
    if (r > 1.95 && r < 2.35 && t < 0.95) return t > 0.82 ? '#ece6d6' : ((Math.atan2(py - y, px - x) * 6 | 0) % 2 ? '#d8d0bc' : '#cfc6b0');
    if (r < 0.3 && t < 2.1) return '#d8d0bc';
    if (t > 1.9 && t < 2.3 && r < 1.05){ if (r < 0.86 && t > 2.12) return '#5fb3e6'; return '#e4dccb'; }
    if (r < 0.15 && t >= 2.3 && t < 2.8) return '#d8d0bc';
    if (t > 2.7 && t < 3.7 && r < 0.2 * (1 + (t - 2.7))) return hash(px * 9 | 0, pz * 9 | 0, 4) < 0.5 ? '#e8f6ff' : '#bfe4f6';
    if (t > 0.5 && t < 2.1 && Math.abs(r - 1.02 - (2.1 - t) * 0.16) < 0.06 && hash(Math.floor(Math.atan2(py - y, px - x) * 12), 1, 2) < 0.7) return '#d6eefa';
    return null; }, SVC); }

function lamp(B, x, y, banner){ BUILD.lamp(B, { x:x, y:y, th:'clubhouse' }, 0); glow(x, y, 6.5, 'lamp', 1.6, '255,226,160'); POSTS.push([x, y, 6.7]);
  if (banner) B.solid(x, y - 0.1, 3.6, x + 1.1, y + 0.1, 5.8, function(px, py, pz){ var dx = px - x; if (dx < 0.14 || dx > 1.0) return null; if (Math.abs(pz - 5.65) < 0.08) return '#2a2a30';
    if (pz < 3.9 + (dx > 0.57 ? (1 - dx) : dx - 0.14) * 0.6) return null; return dx < 0.26 || dx > 0.9 || pz > 5.4 ? '#f1d04a' : (Math.abs(pz - 4.7) < 0.22 && Math.abs(dx - 0.57) < 0.18 ? '#f4f1ea' : '#2f6b3e'); }, SVC); }
function post(B, x, y, h){ var zb = B.gz(x, y); B.solid(x - 0.2, y - 0.2, zb, x + 0.2, y + 0.2, zb + h + 0.2, function(px, py, pz){ var r = Math.hypot(px - x, py - y), t = pz - zb; if (t > h) return r < 0.16 ? '#e8c23a' : null; return r < 0.1 ? '#3a3036' : null; }, SVC); POSTS.push([x, y, zb + h]); }
function hedge(B, x0, y0, x1, y1, hgt){ var cols = ['#2f7d3e', '#3b8f4a', '#25693a', '#2a7438'];
  B.solid(x0, y0, -0.3, x1, y1, hgt + 0.5, function(px, py, pz){ var t = pz - B.gz(px, py); var ex = Math.min(px - x0, x1 - px, py - y0, y1 - py); if (ex < 0) return null;
    var top = hgt - Math.max(0, 0.35 - ex) * 1.2 + (vn(px * 2.2, py * 2.2, 8) - 0.5) * 0.16; if (t > top || t < -0.2) return null;
    var n = hash(Math.floor(px * 3.5), Math.floor(pz * 3.5) * 7 + Math.floor(py * 3.5), 11); return n < 0.16 ? cols[1] : n < 0.28 ? cols[2] : n > 0.93 ? '#4a9c52' : cols[0]; }, SVC); }

function windmillTower(B){ var x = WMILL[0], y = WMILL[1], zb = 0.44, Ht = 6.4, M = STY.mill;
  B.solid(x - 2.2, y - 1.9, zb - 0.2, x + 2.2, y + 1.9, zb + Ht + 2.6, function(px, py, pz){ var dx = px - x, dy = py - y, t = pz - zb, ax = Math.abs(dx);
    if (t < Ht){ var hw = 1.95 - t * 0.12, hd = 1.5 - t * 0.09; var oc = Math.max(ax / hw, Math.abs(dy) / hd, (ax + Math.abs(dy)) / (hw + hd) * 1.32); if (oc > 1) return null;
      if (dy > hd * 0.6 && ax < 0.95 && t < 1.7) return t > 1.5 || ax > 0.82 ? M.band : '#1d1410';
      if (dy > hd * 0.6 && ax < 0.42 && Math.abs(t - 4.0) < 0.5) return Math.abs(t - 4.0) < 0.4 && ax < 0.32 ? LIT[0] : M.band;
      if (Math.abs(t - 2.6) < 0.12) return M.band;
      return ((Math.floor(t / 0.45)) % 2) ? M.tower[0] : M.tower[1]; }
    var rt = (t - Ht) / 2.3; if (rt < 1){ var r2 = Math.hypot(dx / 1.6, dy / 1.3); if (r2 > 1.05 * (1 - rt)) return null; if (M.drip && r2 > 0.8 * (1 - rt) && rt < 0.25 && ((dx * 3 + 9) | 0) % 2) return M.drip; return ((Math.atan2(dy, dx) * 3 + 9) | 0) % 2 ? M.roof[0] : M.roof[1]; }
    return null; }, SVC);
  glow(x, y + 0.95, zb + 4.0, 'window', 0.7);
}
// the sails turn in a plane square to the camera, so on screen they are a true circle and turn as a flat sprite
var SAIL = { r:3.7 };
function hub(){ return [WMILL[0], WMILL[1] + 1.5, 0.44 + 6.0]; }
/* each world's turning piece, all in the same plane square to the camera about the same hub: the clubhouse's sails, a
   ship's wheel for the pirates, a swirl lollipop for the candy works; a world with none of its own gets sails in its colours */
var DISC = null;
function disc(B, R, paint){ if (DISC){ DISC = [R, paint]; return; } var h = hub(), se = Math.sin(ELEV * Math.PI / 180), ce = Math.cos(ELEV * Math.PI / 180);
  B.vox(h[0] - R - 0.5, h[1] - R, h[2] - R - 0.5, h[0] + R + 0.5, h[1] + R, h[2] + R + 0.5, function(set){ var s = set.st * 0.5;
    for (var v = -R; v <= R; v += s) for (var u = -R; u <= R; u += s){ var col = paint(u, v); if (!col) continue; for (var w = 0; w <= 0.12; w += s) set(h[0] + u, h[1] - v * se + w * ce, h[2] + v * ce + w * se, col); } }, SVC); }
function helm(B, ang){ var R = 3.2, rim = 2.3;
  disc(B, R, function(u, v){ var r = Math.hypot(u, v), an = Math.atan2(v, u) - ang, k = Math.round(an / (Math.PI / 4)), da = an - k * Math.PI / 4, across = r * Math.sin(da), along = r * Math.cos(da);
    if (r < 0.55) return r < 0.3 ? '#c9a227' : '#6a4426';
    if (Math.abs(r - rim) < 0.26) return Math.abs(r - rim) < 0.1 ? '#a8763e' : '#7a4c2a';
    if (Math.abs(r - 1.1) < 0.12) return '#7a4c2a';
    if (Math.abs(across) < (along > rim ? 0.16 + (along - rim) * 0.12 : 0.13) && along < R - 0.05) return along > rim + 0.3 ? (along > R - 0.35 ? '#c9a227' : '#9a6a3e') : '#8a5a34';
    return null; }); }
function lolly(B, ang){ var R = 2.9, C2 = ['#ff3b7a', '#fff6f0', '#3fbfd8'];
  disc(B, R + 0.1, function(u, v){ var r = Math.hypot(u, v); if (r > R) return null; if (r > R - 0.22) return '#e8233f'; if (r < 0.28) return '#ffe14a';
    var a = Math.atan2(v, u) - ang, q = ((a + r * 1.9) / (Math.PI * 2 / 3) % 1 + 1) % 1; return q < 0.36 ? C2[0] : q < 0.5 ? C2[2] : C2[1]; }); }
function star(B, ang){ var R = 3.1, C = ['#ff2bd6', '#2bf0ff', '#ffe02b', '#7cff4a'];   // the arcade's neon wheel: two lit rings and eight lit spokes
  disc(B, R, function(u, v){ var r = Math.hypot(u, v), an = Math.atan2(v, u) - ang, k = Math.round(an / (Math.PI / 4)), da = an - k * Math.PI / 4, ac = Math.abs(r * Math.sin(da)), q = ((k % 4) + 4) % 4;
    if (r < 0.5) return r < 0.26 ? '#ffffff' : '#ff2bd6'; if (Math.abs(r - 2.72) < 0.17) return '#2bf0ff'; if (Math.abs(r - 1.55) < 0.13) return '#ff2bd6';
    if (r < 2.95 && ac < 0.13) return C[q]; if (Math.abs(r - 2.72) < 0.34) return '#1a1440'; if (r < 2.6 && ((Math.floor(r * 3) + k) & 1)) return null; return null; }); }
function bones(B, ang){ var R = 3.2, W = ['#f6ecd2', '#dccfa8'];   // the valley's bone mill: four long bones crossed on a stone hub
  disc(B, R, function(u, v){ var r = Math.hypot(u, v), an = Math.atan2(v, u) - ang, k = Math.round(an / (Math.PI / 2)), da = an - k * Math.PI / 2, al = r * Math.cos(da), ac = r * Math.sin(da);
    if (r < 0.62) return r < 0.28 ? '#5a4a32' : '#a8946a'; if (al < 2.5 && Math.abs(ac) < 0.24) return ac > 0.08 ? W[1] : W[0];
    if (Math.hypot(al - 2.62, Math.abs(ac) - 0.3) < 0.4) return ac > 0.3 ? W[1] : W[0]; return null; }); }
function mover(B, ang){ var m = STY && STY.mill.mover; if (m === 'helm') helm(B, ang); else if (m === 'lolly') lolly(B, ang); else if (m === 'star') star(B, ang); else if (m === 'bones') bones(B, ang); else sails(B, ang); }
function sails(B, ang){ var h = hub(), se = Math.sin(ELEV * Math.PI / 180), ce = Math.cos(ELEV * Math.PI / 180), R = SAIL.r, SC3 = (STY && STY.mill.sail) || ['#f4efe2', '#ffd23f'];
  B.vox(h[0] - R - 0.5, h[1] - R, h[2] - R - 0.5, h[0] + R + 0.5, h[1] + R, h[2] + R + 0.5, function(set){ var s = set.st * 0.5;
    for (var v = -R; v <= R; v += s) for (var u = -R; u <= R; u += s){ var r = Math.hypot(u, v); if (r > R) continue; var col = null;
      if (r < 0.4) col = r < 0.19 ? '#e8c23a' : '#3a2a1e';
      else { var an = Math.atan2(v, u) - ang, k = Math.round(an / (Math.PI / 2)), da = an - k * Math.PI / 2, along = r * Math.cos(da), across = r * Math.sin(da);
        if (Math.abs(across) < 0.12) col = '#5a3a24';
        else if (along > 0.85 && across > 0.08 && across < 1.0){ col = (along * 1.8) % 1 < 0.16 || (across * 3.4) % 1 < 0.22 ? '#6a4a2e' : ((k & 1) ? SC3[0] : SC3[1]); } }
      if (!col) continue; for (var w = 0; w <= 0.12; w += s) set(h[0] + u, h[1] - v * se + w * ce, h[2] + v * ce + w * se, col); } }, SVC);
}

function castle(B){ var x = CASTLE[0], y = CASTLE[1];
  B.solid(x - 3.4, y - 2.8, -0.1, x + 3.4, y + 2.6, 8.6, function(px, py, pz){ var dx = px - x, dy = py - y, t = pz, ax = Math.abs(dx);
    var stone = function(){ var row = Math.floor(t * 2.2), cu = Math.floor(dx * 1.3 + (row % 2) * 0.5); if ((t * 2.2) % 1 < 0.12) return '#8e8a86'; return hash(cu, row, 5) < 0.3 ? '#b4aea6' : '#c4beb4'; };
    for (var s = -1; s <= 1; s += 2){ var tx = x + s * 2.4, r = Math.hypot(px - tx, py - (y + 0.4));
      if (t < 5.6 && r < 1.05){ if (t > 5.1 && ((Math.atan2(py - y - 0.4, px - tx) * 5 + 9) | 0) % 2) return null; if (Math.abs(t - 3.6) < 0.3 && py - y - 0.4 > 0.8 && Math.abs(px - tx) < 0.18) return LIT[0]; return stone(); }
      if (t >= 5.6 && t < 7.9 && r < 1.1 * (1 - (t - 5.6) / 2.3)) return ((t * 3) | 0) % 2 ? '#d8433a' : '#c23a30';
      if (t >= 7.9 && t < 8.5 && r < 0.06) return '#3a3036'; }
    if (ax < 2.2 && Math.abs(dy) < 1.6 && t < 4.4){ if (t > 3.9 && ((dx * 2.4 + 9) | 0) % 2) return null;
      if (dy > 1.3 && ax < 0.9 && t < 2.1){ if (t > 1.85 - ax * ax * 0.3) return stone(); return '#1a1410'; }
      return stone(); }
    return null; }, SVC);
  [-1, 1].forEach(function(s){ var tx = x + s * 2.4, ty = y + 0.4; B.solid(tx, ty - 0.1, 7.9, tx + 1.2, ty + 0.1, 8.7, function(px, py, pz){ var dx = px - tx; if (dx < 0.05 || dx > 1.1) return null; if (Math.abs(pz - 8.3) > 0.3 * (1 - dx / 1.1)) return null; return s < 0 ? '#ffd23f' : '#2f86d8'; }, SVC); });
  glow(x - 2.4, y + 1.4, 3.6, 'window', 0.6); glow(x + 2.4, y + 1.4, 3.6, 'window', 0.6);
}
function lighthouse(B){ var x = LHOUSE[0], y = LHOUSE[1], zb = -0.1, Hh = 8.4;
  B.solid(x - 2.2, y - 2.2, zb - 0.4, x + 2.2, y + 2.2, zb + Hh + 2.6, function(px, py, pz){ var r = Math.hypot(px - x, py - y), t = pz - zb;
    if (t < 0.7) return r < 2.0 + (vn(px * 2, py * 2, 3) - 0.5) * 0.5 ? (hash(px * 3 | 0, py * 3 | 0, 2) < 0.3 ? '#6e6e6a' : '#8a8a86') : null;
    if (t < Hh){ var R = 1.45 - t / Hh * 0.5; if (r > R) return null; if (py - y > R - 0.2 && Math.abs(px - x) < 0.3 && t < 1.8) return '#3a2a22';
      if (Math.abs(t - Hh * 0.55) < 0.22 && py - y > R - 0.2 && Math.abs(px - x) < 0.2) return LIT[0]; return (Math.floor(t / 1.3) % 2) ? '#d23a32' : '#f4f1ea'; }
    if (t < Hh + 0.25) return r < 1.25 ? '#2a2a30' : null; if (t < Hh + 0.55 && r < 1.25 && r > 1.15) return '#2a2a30';
    if (t < Hh + 1.4){ if (r > 0.72) return null; return (Math.abs(px - x) < 0.07 || Math.abs(py - y) < 0.07) ? '#2a2a30' : '#ffe27a'; }
    if (t < Hh + 2.1 && r < 0.82 * (1 - (t - Hh - 1.4) / 0.7)) return '#c4302a'; if (t < Hh + 2.4 && r < 0.07) return '#2a2a30'; return null; }, SVC);
  glow(x, y + 0.2, zb + Hh + 0.95, 'beacon', 2.4, '255,226,140');
}
function arch(B){ var x = ARCH[0], y = ARCH[1];   // the mini golf's gate where the right branch comes in: striped legs, a board with a ball and a flag, a scalloped top
  B.solid(x - 2.8, y - 0.4, 0, x + 2.8, y + 0.4, 7.8, function(px, py, pz){ var dy = px - x, t = pz, ady = Math.abs(dy), dx = py - y;
    if (Math.abs(dx) > 0.34) return null;
    var AC = STY.arch; if (Math.abs(ady - 2.3) < 0.3 && t < 6.2) return ((t * 2.2) | 0) % 2 ? AC[0] : AC[1];
    if (t > 5.6 && t < 7.4 && ady < 2.6){ if (t > 7.15 || t < 5.85 || ady > 2.4) return AC[2]; var bx = dy + 0.9, bz = t - 6.5; if (Math.hypot(bx, bz) < 0.45) return '#f4f4f0';
      if (Math.abs(dy - 0.7) < 0.05 && bz > -0.6 && bz < 0.6) return '#3a3036'; if (dy > 0.7 && dy < 1.5 && bz > 0.1 && bz < 0.6 - (dy - 0.7) * 0.3) return STY.flag; return AC[3]; }
    if (t > 7.4 && t < 7.8 && ady < 2.7) return (t > 7.6 && ((dy * 3 + 9) | 0) % 2) ? null : AC[0];
    return null; }, SVC);
  MARKS.archTop = [x - 2.3, y, 7.6];
}
function kiosk(B){ var x = 18.6, y = 22.4;
  gable(B, x, y, 4.2, 3.0, 4.4, 2.0, function(dx, dy, tt){ if (dy > 1.2 && Math.abs(dx) < 1.2 && tt > 1.8 && tt < 3.4) return tt > 3.25 || Math.abs(dx) > 1.08 ? '#ffffff' : LIT[0]; return (Math.floor((dx + 9) * 1.4) % 2) ? '#f4efe2' : '#e8e2d0'; },
    function(dx, dy, tt){ return ((tt * 2.6) | 0) % 2 ? '#d8433a' : '#c23a30'; }, '#5a3420');
  box(B, x, y + 2.2, 3.4, 1.4, 4.4, function(dx, dy, tt){ if (Math.abs(tt - (4.1 - (dy + 0.7) * 0.7)) > 0.13) return null; return Math.floor((dx + 9) * 1.5) % 2 ? '#2f86d8' : '#f8f4ec'; }, 0.125);
  glow(x, y + 1.6, 2.6, 'window', 0.8);
}
function flagPin(B, x, y, col, Hp){ var zb = B.gz(x, y) - 0.1;
  B.solid(x - 0.2, y - 0.2, zb, x + 2.8, y + 0.2, zb + Hp + 0.2, function(px, py, pz){ var dx = px - x, dy = py - y, t = pz - zb;
    if (Math.hypot(dx, dy) < 0.06 && t < Hp) return ((t * 2.2) | 0) % 2 ? '#ffffff' : '#f0f0f0'; if (Math.hypot(dx, dy, t - Hp) < 0.1) return '#ffffff';
    var fl = Hp * 0.25; if (dx > 0.05 && dx < 2.4 && t > Hp - fl - 0.05 && t < Hp - 0.05 && Math.abs(dy - 0.13 * Math.sin(dx * 2.4)) < 0.06) return col; return null; }, SVC); }
function miniPin(B, x, y, col){ var zb = B.gz(x, y); B.solid(x - 0.1, y - 0.1, zb, x + 0.9, y + 0.1, zb + 2.4, function(px, py, pz){ var t = pz - zb, dx = px - x;
  if (Math.hypot(dx, py - y) < 0.05 && t < 2.3) return '#ffffff'; if (dx > 0.03 && dx < 0.78 && t > 1.7 && t < 2.25 && Math.abs(py - y) < 0.05) return col; return null; }, SVC); }
function bagRack(B, x, y){ var BC = ['#1d2a44', '#d8433a', '#f4f4f0', '#2f6b3e', '#e8b83a'];
  B.solid(x - 2.0, y - 0.6, 0, x + 2.0, y + 0.6, 3.4, function(px, py, pz){ var dx = px - x, dy = py - y, t = pz;
    if (Math.abs(dy) < 0.12 && (Math.abs(t - 1.6) < 0.1 || Math.abs(t - 0.4) < 0.1) && Math.abs(dx) < 1.9) return '#2f5d3a'; if (Math.abs(Math.abs(dx) - 1.85) < 0.1 && Math.abs(dy) < 0.1 && t < 1.7) return '#2f5d3a';
    for (var k = 0; k < 5; k++){ var bx = -1.45 + k * 0.72, r = Math.hypot(dx - bx, dy - 0.05 - (t - 1.5) * 0.12); if (t < 2.5 && r < 0.3){ if (t > 2.3) return '#3a3036'; return Math.abs(t - 1.9) < 0.1 ? '#f4f4f0' : BC[k]; }
      if (t > 2.5 && t < 3.3 && Math.hypot(dx - bx + ((k % 3) - 1) * 0.1, dy + 0.2 - (t - 1.5) * 0.12) < 0.1) return (k % 2) ? '#c8c8c8' : '#9a9aa0'; }
    return null; }, SVC); }
function teeMarkers(B){ [[-29.4, 23.9], [-26.4, 23.9]].forEach(function(p){ var zb = B.gz(p[0], p[1]); B.solid(p[0] - 0.3, p[1] - 0.3, zb, p[0] + 0.3, p[1] + 0.3, zb + 0.6, function(px, py, pz){ return Math.hypot(px - p[0], py - p[1], (pz - zb - 0.2) * 1.2) < 0.26 ? '#2f86d8' : null; }, SVC); });
  var x = -32.4, y = 25.4, zb = B.gz(x, y); B.solid(x - 0.4, y - 0.4, zb, x + 0.4, y + 0.4, zb + 3.2, function(px, py, pz){ var r = Math.hypot(px - x, py - y), t = pz - zb; if (t < 2.4) return r < 0.08 ? '#2a2a30' : null; if (t < 3.0 && r < 0.3) return t > 2.85 ? '#2a2a30' : '#2f6b3e'; return null; }, SVC); }
/* THE LEADERBOARD: the big tour board on two legs. A green frame and header, each player's country flag, a slot for the
   name and the score in red: all blocks of colour, no names and no numbers on it. */
function leaderboard(B){ var x = BOARD[0], y = BOARD[1], zb = B.gz(x, y), W = 8.4, H0 = 2.4, H1 = 9.6;
  B.solid(x - W / 2 - 0.3, y - 0.5, zb - 0.2, x + W / 2 + 0.3, y + 0.5, zb + H1 + 0.6, function(px, py, pz){ var dx = px - x, dy = py - y, t = pz - zb, ax = Math.abs(dx);
    if (t < H0){ return Math.abs(ax - W * 0.32) < 0.22 && Math.abs(dy) < 0.22 ? '#24402c' : null; }
    if (ax > W / 2 || Math.abs(dy) > 0.3) return null; if (dy < 0.1) return '#24402c';
    if (ax > W / 2 - 0.25 || t < H0 + 0.25 || t > H1 - 0.25) return '#1f4a2c';
    if (t > H1 - 1.4) return Math.abs(t - (H1 - 0.82)) < 0.28 && ax < W / 2 - 1.2 ? ((((dx + 9) * 1.6) | 0) % 2 ? '#f1d04a' : '#e6c23e') : '#2f6b3e';
    var rows = 6, rh = (H1 - 1.4 - H0 - 0.25) / rows, ri = Math.floor((t - H0 - 0.25) / rh), rv = (t - H0 - 0.25) - ri * rh; if (rv < 0.12 || rv > rh - 0.1) return '#f4f1ea';
    var u = dx + W / 2 - 0.25; if (u < 0.35) return '#f4f1ea';
    if (u < 0.95){ var FLG = [['#d8433a', '#f4f4f0'], ['#2f5aa8', '#f4f4f0'], ['#2f8a4a', '#f1d04a'], ['#1d2a44', '#d8433a'], ['#e8b83a', '#2f5aa8'], ['#f4f4f0', '#d8433a']][Math.max(0, Math.min(5, ri))]; return rv < rh * 0.55 ? FLG[0] : FLG[1]; }
    var nameEnd = 1.25 + 3.4 * (0.55 + hash(ri, 3, 7) * 0.45); if (u > 1.25 && u < nameEnd && Math.abs(rv - rh / 2) < rh * 0.22) return '#2a3a5a';
    if (u > W - 2.1 && u < W - 0.7 && Math.abs(rv - rh / 2) < rh * 0.28) return (((u * 3.4) | 0) % 3) ? '#d8433a' : '#f4f1ea';
    return '#f4f1ea'; }, SVC);
  glow(x, y + 0.3, zb + 6, 'board', 2.2, '255,236,200');
}
/* A GRANDSTAND: tiers stepping up away from the course, club green seats, people in about a third of them (a head and a
   shirt each, small enough to read as a crowd), a canopy on posts, the club's banner along the front rail. */
function stand(B, x, y, w, d, k){ var n = 5, td = d / n, tr = 0.62, zb = B.gz(x, y), CR = ['#e53935', '#1e88e5', '#ffffff', '#ffd23f', '#43a047', '#ff8a3c', '#1d2a44', '#f48fb1'], SK = ['#e8c8a0', '#c89a70', '#8a5a3a', '#f0d4b0'];
  B.solid(x - w / 2 - 0.3, y - d / 2 - 0.3, zb - 0.2, x + w / 2 + 0.3, y + d / 2 + 0.3, zb + n * tr + 3.6, function(px, py, pz){ var dx = px - x, dy = py - y, t = pz - zb, ax = Math.abs(dx), back = d / 2 - dy;
    if (ax > w / 2 + 0.2 || Math.abs(dy) > d / 2 + 0.2) return null;
    var fd = d / 2 - dy, top = n * tr + 3.0;   // fd: how far back from the front rail
    if (t > top - 0.3 && t < top && fd > d * 0.55 && fd < d + 0.2) return t > top - 0.1 ? '#2a6038' : ((((px + 50) * 1.3) | 0) % 2 ? '#2f6b3e' : '#f4f1ea');   // the canopy over the back rows
    if (Math.abs(ax - w / 2 + 0.15) < 0.12 && (Math.abs(fd - d * 0.58) < 0.12 || Math.abs(fd - d + 0.1) < 0.12) && t < top) return '#e8e2d0';                   // its posts
    if (fd < 0 || fd > d) return null; var row = Math.floor(fd / td), lvl = row + 1, ft = lvl * tr, back = fd; if (row < 0 || row >= n) return null;
    if (row === 0 && t < ft + 0.5 && fd < 0.16) return t > ft + 0.36 ? '#f1d04a' : '#2f6b3e';                                                                       // the banner on the front rail
    if (t < ft - 0.1) return ax > w / 2 - 0.2 ? '#2a3a5a' : ((t / tr | 0) % 2 ? '#3a4a66' : '#334260');
    if (t < ft) return '#c8c4b8';
    var sx = Math.floor((dx + 50) / 0.62), sf = (dx + 50) / 0.62 - sx, rf = (back - row * td) / td, hv = hash(sx, row, 17 + k);
    if (ax > w / 2 - 0.3 || rf < 0.25 || rf > 0.75) return null;
    if (hv < 0.42 && sf > 0.2 && sf < 0.8){ if (t < ft + 0.62) return CR[(hash(sx, row, 3 + k) * CR.length) | 0]; if (t < ft + 0.92 && sf > 0.3 && sf < 0.7) return SK[(hash(sx, row, 5) * SK.length) | 0]; return null; }
    if (t < ft + 0.36 && sf > 0.15 && sf < 0.85) return rf > 0.6 ? '#2a6038' : '#2f7d3e'; return null; }, SVC); }
function trees(B, x0, x1){ var i = 0, T = [];
  var add = function(k, x, y, h, cr){ if (x < x0 - 6 || x > x1 + 6) return; T.push({ k:k, x:x, y:y, h:h, cr:cr }); };
  // the wood behind the clubhouse, lower in the middle so the cupola and the flag stand against the sky
  for (var x = -50; x <= 50; x += 4.6){ var jx = x + (hash(x * 7 | 0, 3, 41) - 0.5) * 2.4, jy = -33 + (hash(x * 5 | 0, 9, 43) - 0.5) * 4, mid = Math.abs(jx) < 17;
    var k = hash(jx * 3 | 0, 1, 3) < 0.4 ? 'pine' : 'broad', h = (k === 'pine' ? 7.5 : 6.5) + hash(jx | 0, 2, 7) * 2.5; if (mid) h *= 0.8;
    if (hash(jx | 0, 8, 2) < 0.18 && !mid) continue;
    add(k, jx, jy, h, k === 'pine' ? 2.6 : 3.0 + hash(jx | 0, 4, 5) * 0.5);
    if (hash(jx | 0, 5, 9) < 0.45) add('broad', jx + 2.1, -40 + hash(jx | 0, 6, 1) * 2, h * 1.05, 3.2); }
  [[-38.5, -19], [-30.5, -25.5], [-40, -9.4], [-40.5, 4.5], [-41, 27], [22.4, -22.6], [41.5, -14], [41.6, 3.6], [42.4, 18.4], [-20.6, -24.6], [27.4, -15.4]]
    .forEach(function(p, j){ var k = (j % 3 === 1) ? 'pine' : 'broad'; add(k, p[0], p[1], (k === 'pine' ? 10 : 8.5) + hash(j, 2, 3) * 2.5, k === 'pine' ? 3.0 : 3.6); });
  // inside the mini golf corner: the world's own trees (palms on the cove, candy trees at the works)
  if (THEME && THEME !== 'clubhouse') [[23.4, -3.4], [38.8, 8.6], [34.6, 31.2], [43.4, 26]].forEach(function(p, j){ add('broad', p[0], p[1], 7 + hash(j, 7, 3) * 2, 3.0); });
  // each tree keeps its own seed (its place in the list) whether or not the corner is drawn
  T.forEach(function(t, idx){ i = idx; var inC = inMG(t.x, t.y); if (inC && !THEME) return; var k = inC && THEME !== 'clubhouse' ? STY.trees[i % STY.trees.length] : t.k;
    if (!BUILD[k]) k = 'broad';
    try{ BUILD[k](B, { x:t.x, y:t.y, h:t.h, cr:t.cr, th:inC ? THEME : 'clubhouse' }, i); }catch(e){ BUILD.broad(B, { x:t.x, y:t.y, h:t.h, cr:t.cr, th:'clubhouse' }, i); } i++; });
  log('trees', T.length);
}
function bushes(B, x0, x1){ var cols = ['#2f7d3e', '#3b8f4a', '#25693a'], fl = ['#2f7d3e', '#ffffff', '#3b8f4a', '#e53935'];
  [[-17.4, -9.6], [17.4, -9.6], [-3.4, -8.6], [3.4, -8.6], [-9.2, -6.6], [9.4, -6.6], [-37.4, 10], [-36.6, 25.6], [-23.4, 30.4], [-11, 27.4], [22.6, 31.6], [30.8, 28.8],
   [39.4, 9.8], [36.4, 17.6], [21, 8.2], [12.2, -4.8], [20.6, -5.4], [27, -7.6], [-24.8, -11.6], [-12.2, -12.8]].forEach(function(p, j){ if (p[0] < x0 - 2 || p[0] > x1 + 2) return;
    var inC = inMG(p[0], p[1]); if (inC && !THEME) return; var lv = inC ? STY.leaves || cols : cols;
    CT.bushAt(B, p[0], p[1], 0.85 + hash(j, 1, 2) * 0.45, j % 3 === 0 ? [lv[0], '#ffffff', lv[1], '#e53935'] : [lv[0], lv[1], lv[2] || lv[0]]); }); }

function lum(c){ var n = parseInt(c.slice(1), 16); return ((n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11) / 255; }
var MILLS = {
  clubhouse:{ tower:['#d8433a', '#c23a30'], band:'#f4efe2', roof:['#f4efe2', '#e8e2d0'], mover:'sails', sail:['#f4efe2', '#ffd23f'] },
  pirate:{ tower:['#8a5a34', '#7a4c2a'], band:'#c9a227', roof:['#2a2a30', '#3a3a42'], mover:'helm' },
  candy:{ tower:['#ff5fa2', '#fff6f0'], band:'#ffe14a', roof:['#7a4422', '#6a3a1c'], drip:'#fff6f0', mover:'lolly' },
  neon:{ tower:['#2a2058', '#1e1746'], band:'#ff2bd6', roof:['#2bf0ff', '#1a9ec0'], mover:'star' },
  dino:{ tower:['#7a5a36', '#694c2c'], band:'#e8a23a', roof:['#4f8a2a', '#3f7222'], mover:'bones' }
};
// the corner's two other landmarks (where the castle and the lighthouse stand at the clubhouse), and how big
var SLOTS = { clubhouse:[{ k:'castle' }, { k:'lighthouse' }], pirate:[{ k:'skullrock', w:5.6, d:4.4, h:6 }, { k:'mooredship', s:0.56 }], candy:[{ k:'factory', s:0.62 }, { k:'gumballs', s:0.95 }], neon:[{ k:'cabinets', s:0.95 }, { k:'sign', s:0.75 }], dino:[{ k:'longneck', s:0.72 }, { k:'dinoskel', s:0.72 }] };
function style(th){ var T = PT.THEMES[th] || PT.THEMES.clubhouse, K = CT.KIT[th] || CT.KIT.clubhouse, s = { th:th };
  if (th === 'clubhouse'){ s.carpets = MG.map(function(h){ return h.col; }); s.rail = '#f4efe2'; s.lawn = null; s.stream = ['#3a8ec4', '#7cc4e8']; s.flag = '#ffd23f'; s.trees = ['broad', 'pine']; s.bump = null;
    s.leaves = ['#2f7d3e', '#3b8f4a', '#25693a']; s.arch = ['#d8433a', '#f4efe2', '#2f86d8', '#ffd23f']; }
  else { var seen = {}, P = [T.carpet, T.acc, T.kicker, T.loopCol && T.loopCol[0], T.river && T.river[0], T.wallHi, T.slowCol, T.hazCol2].filter(function(c){ if (!c || !/^#[0-9a-f]{6}$/i.test(c) || seen[c.toLowerCase()]) return false; seen[c.toLowerCase()] = 1; var l = lum(c); return l > 0.2 && l < 0.86; });
    if (!P.length) P = [T.carpet || '#2f8f4e'];
    s.carpets = MG.map(function(h, i){ var c = P[i % P.length]; return [c, shd(c, 0.08)]; });
    s.rail = T.wall || '#f4efe2'; s.lawn = K.g; s.stream = T.river || [T.hazCol || '#3a8ec4', T.hazCol2 || '#7cc4e8']; s.flag = T.flag || '#e53935'; s.trees = K.tree && K.tree.length ? K.tree : ['broad'];
    s.bump = [T.bumper].concat(T.decor || []).filter(function(k){ return k && PT.SKIN[k]; }); s.leaves = K.leaves; s.arch = [T.wall, T.wallHi || T.wall, T.carpet, T.acc || T.wallHi]; }
  s.mill = MILLS[th] || { tower:[T.wall, T.wallHi || T.wall], band:T.acc || '#f4efe2', roof:[T.acc || T.wallLo, shd(T.acc || T.wallLo, 0.15)], mover:'sails', sail:[T.wallHi || '#f4efe2', T.acc || '#ffd23f'] };
  s.slots = SLOTS[th] || (K.lm || []).filter(function(k){ return BUILD[k] && k !== 'lamps' && k !== 'lamp'; }).slice(0, 2).map(function(k){ var z = CT.LMSIZE[k] || [5, 5, 8]; return { k:k, s:Math.min(1, 7 / Math.max(z[0], z[1]), 9 / z[2]) }; });
  return s; }
// a builder drawn smaller about (ax, ay): every solid and voxel it asks for is scaled toward that point, the ground under it flat
function scaled(B, ax, ay, s){ var zb = B.gz(ax, ay), B2 = Object.create(B);
  B2.gz = function(){ return zb; };
  B2.solid = function(x0, y0, z0, x1, y1, z1, fn, sv){ return B.solid(ax + (x0 - ax) * s, ay + (y0 - ay) * s, zb + (z0 - zb) * s, ax + (x1 - ax) * s, ay + (y1 - ay) * s, zb + (z1 - zb) * s,
    function(px, py, pz){ return fn(ax + (px - ax) / s, ay + (py - ay) / s, zb + (pz - zb) / s); }, sv); };
  B2.vox = function(x0, y0, z0, x1, y1, z1, draw, sv){ return B.vox(ax + (x0 - ax) * s, ay + (y0 - ay) * s, zb + (z0 - zb) * s, ax + (x1 - ax) * s, ay + (y1 - ay) * s, zb + (z1 - zb) * s,
    function(set){ var s2 = function(x, y, z, c){ set(ax + (x - ax) * s, ay + (y - ay) * s, zb + (z - zb) * s, c); }; s2.st = set.st / s; draw(s2); }, sv); };
  return B2; }
function slot(B, sl, x, y, i){ if (!sl) return; if (sl.k === 'castle') return castle(B); if (sl.k === 'lighthouse') return lighthouse(B);
  var z = CT.LMSIZE[sl.k] || [5, 5, 8], t = { x:x, y:y, w:sl.w || z[0], d:sl.d || z[1], h:sl.h || z[2], th:THEME, cr:3, tx:1, ty:0, half:2 };
  try{ BUILD[sl.k](sl.s && sl.s !== 1 ? scaled(B, x, y, sl.s) : B, t, i, { spec:{ T:PT.THEMES[THEME], theme:THEME }, feet:[], fence:null }); }catch(e){ log('slot', sl.k, e.message); } }
// a bumper on a carpet, built from the same skin the hole's painter uses (hole3d.js prop(): a lathe or a flat cut-out)
var LATHE = { pumpkin:1, ghost:1, pine:1, snowman:1, egg:1, snowball:1, beachball:1, pie:1, potgold:1, umbrella:1, cloud:1, neonpost:1, kickball:1, gumball:1, dinoegg:1, moon:1, cyceye:1 };
function bumper(B, cx, cy, s, kind){ var fn = PT.SKIN[kind], zb = B.gz(cx, cy) - 0.05, Hb = 2 * s, lathe = LATHE[kind], Rr = {}; if (!fn) return;
  if (lathe) for (var r = 0; r <= 40; r++){ var vv = -1 + r / 20, mx = 0; for (var u = 0; u <= 1; u += 0.02) if (fn(u, vv) || fn(-u, vv)) mx = u; Rr[r] = mx; }
  B.solid(cx - s, cy - s, zb, cx + s, cy + s, zb + Hb, function(x, y, z){ var u = (x - cx) / s, w = (y - cy) / s, v = 1 - 2 * (z - zb) / Hb;
    if (lathe){ var rr = Rr[Math.round((v + 1) * 20)] || 0; if (Math.hypot(u, w) > rr) return null; return fn(u, v); }
    if (Math.abs(w) > 0.28) return null; return fn(u, v); }, SVC); }
var BUMPS = [[10, 12.4], [20.2, 4.7], [15.3, 6.4], [19.4, 28.1], [25.9, 24.2], [24, 16.2], [30.9, 1.6], [35.4, 23.1]];
function corner(B, vis){
  if (vis(WMILL[0], 4)) windmillTower(B);
  if (vis(CASTLE[0], 4)) slot(B, STY.slots[0], CASTLE[0], CASTLE[1], 0);
  if (vis(LHOUSE[0], 4)) slot(B, STY.slots[1], LHOUSE[0], LHOUSE[1], 1);
  if (vis(17.4)) arch(B);
  MG.forEach(function(h, k){ if (k !== 0 && k !== 3 && vis(h.cup[0], 1)) miniPin(B, h.cup[0], h.cup[1], STY.flag); });
  if (STY.bump && STY.bump.length) BUMPS.forEach(function(p, k){ if (vis(p[0], 1)) bumper(B, p[0], p[1], 0.62, STY.bump[k % STY.bump.length]); });
  [[16.4, 7.4, 8.4], [26.4, 12.8, 8.4], [35.8, 13.6, 8.4], [21.2, 24.6, 8.0], [30.4, 26.4, 8.0]].forEach(function(p){ if (vis(p[0], 1)) post(B, p[0], p[1], p[2]); });
}
function buildScene(B){ var x0 = B0[0], x1 = B0[2], vis = function(x, r){ return x + (r || 3) > x0 && x - (r || 3) < x1; };
  clubhouse(B); fountain(B);
  if (THEME) corner(B, vis);
  if (vis(BOARD[0], 5)) leaderboard(B);
  STANDS.forEach(function(s, k){ if (vis(s[0], 6)) stand(B, s[0], s[1], s[2], s[3], k); });
  lamp(B, -7.4, -2.6, true); lamp(B, 7.4, -2.6, true); lamp(B, -5.6, -8.2, true); lamp(B, 5.6, -8.2, true); lamp(B, -10.6, 21.2); lamp(B, 11.4, 17.2); lamp(B, -15.6, 25.8); lamp(B, 21.6, 19.6);
  hedge(B, -16.2, -11.2, -9.2, -10.6, 1.1); hedge(B, 9.2, -11.2, 16.2, -10.6, 1.1);
  
  if (vis(-11.6, 4)) BUILD.cluTerrace(B, { x:-12.2, y:-9.0, w:7.2, d:2.6, h:5 }, 1);
  BUILD.cluCart(B, { x:12.8, y:-8.6, w:4, d:2.4, h:3.5 }, 0); if (vis(-14)) BUILD.cluCart(B, { x:-15.4, y:18.6, w:4, d:2.4, h:3.5 }, 2);
  bagRack(B, -3.6, -8.0);
  if (vis(-28.6, 8)) BUILD.cluCars(B, { x:-30.6, y:-17.4, w:14, d:9, h:3.2 }, 2);
  flagPin(B, PIN[0], PIN[1], '#e53935', 7.4); MARKS.greenFlag = [PIN[0] + 1.2, PIN[1], 7.4 * 0.87]; MARKS.greenPin = [PIN[0], PIN[1], 0.4];
  if (vis(-28)) teeMarkers(B);
  trees(B, x0, x1); bushes(B, x0, x1);
}

/* ------------------------------------------------------------------ the picture */
function sceneC(){ return { T:PT.THEMES.clubhouse, field:{ h:function(){ return 0; } }, poly:[[0, 0], [1, 0], [1, 1]], allPts:[[0, 0], [1, 1]], mats:{ at:function(){ return 0; } }, bounds:[1e9, 1e9, -1e9, -1e9], seed:7,
  bumpers:[], blocks:[], ramps:[], loops:[], movers:[] }; }
function renderMain(){ var land = { gain:1.4, bg:'#6eac54', h:H, mat:MAT, build:buildScene, mats:MATS() };
  return window.RTT_PUTT_3D.render(sceneC(), { elev:ELEV, art:ART, fine:true, tcell:TCELL, fx:true, scene:{ b:B0, land:land, zMax:22, clearAt:function(x, y){ return walkD(x, y) - 0.5; } } }); }
function renderSails(ang){ var mv = STY ? STY.mill.mover : null, land = { gain:1.4, bg:'#6eac54', h:function(){ return 0; }, mat:function(){ return ['g']; }, mats:{ g:['#6eac54', '#6eac54', '#6eac54', 0] },
    build:function(B){ if (mv === 'helm') helm(B, ang); else if (mv === 'lolly') lolly(B, ang); else if (mv) sails(B, ang); else B.solid(0, 0, 0, 0.01, 0.01, 0.01, function(){ return null; }); } };
  return window.RTT_PUTT_3D.render(sceneC(), { elev:ELEV, art:ART, fine:true, tcell:TCELL, fx:true, scene:{ b:B0, land:land, zMax:22, noGround:true } }); }
function cutout(r){ var cv = r.cv, W = cv.width, Hh = cv.height, ctx = cv.getContext('2d'), img = ctx.getImageData(0, 0, W, Hh), d = img.data;
  for (var y = 0; y < Hh; y++) for (var x = 0; x < W; x++){ var k = (y + r.zy0) * r.ZW + x; if (!(r.Z[k] > -1e8)) d[(y * W + x) * 4 + 3] = 0; }
  var o = document.createElement('canvas'); o.width = W; o.height = Hh; o.getContext('2d').putImageData(img, 0, 0); return o; }

/* GOLDEN HOUR. The renderer's sun stays where the game keeps it (low, upper left); this regrades the picture: warm light,
   violet shade, a warm haze on the far land. */
function grade(cv, rowFar, rowNear){ if (SEA !== 'summer') return gradeNight(cv, rowFar, rowNear); var ctx = cv.getContext('2d'), W = cv.width, Hh = cv.height, img = ctx.getImageData(0, 0, W, Hh), d = img.data;
  for (var y = 0; y < Hh; y++){ var far = Math.max(0, Math.min(1, (rowNear - y) / (rowNear - rowFar))), hz = Math.pow(far, 3) * 0.3;
    for (var x = 0; x < W; x++){ var i = (y * W + x) * 4; if (!d[i + 3]) continue; var r = d[i], g = d[i + 1], b = d[i + 2], L = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
      var hi = sm(0.35, 0.95, L), lo = 1 - sm(0.05, 0.45, L);
      r = r * (1.0 + 0.1 * hi) + 20 * hi + 6; g = g * (0.94 + 0.03 * hi) + 6 * hi; b = b * (0.8 + 0.02 * hi);
      var sun = Math.max(0, 1 - Math.hypot(x / W - 0.1, y / Hh - 0.3) / 0.9) * 0.12; r += (255 - r) * sun; g += (200 - g) * sun * 0.7;
      r += 6 * lo; g -= 3 * lo; b += 16 * lo;
      r += (255 - r) * hz * 0.9; g += (190 - g) * hz; b += (160 - b) * hz;
      var vx = (x / W - 0.5), vg = 1 - Math.min(0.16, (vx * vx) * 0.45 + Math.max(0, y / Hh - 0.8) * 0.22);
      d[i] = Math.max(0, Math.min(255, r * vg)); d[i + 1] = Math.max(0, Math.min(255, g * vg)); d[i + 2] = Math.max(0, Math.min(255, b * vg)); } }
  ctx.putImageData(img, 0, 0); }

var BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
/* THE SKY on the scene's own pixel grid (cell is one sky pixel): a dusk gradient in dithered bands, the glow where the sun
   went down on the left (the side the game's light comes from), long clouds lit from below, a far ridge, birds. */
function sky(W, Hh, horizon, cell, sunX, seed, o){ if (SEA !== 'summer') return nightSky(W, Hh, horizon, cell, seed, o); var c = document.createElement('canvas'); c.width = W; c.height = Hh; var x2 = c.getContext('2d'), img = x2.createImageData(W, Hh), d = img.data;
  var STOPS = [[0, [58, 80, 148]], [0.35, [108, 114, 184]], [0.58, [178, 134, 178]], [0.76, [240, 154, 140]], [0.9, [255, 188, 128]], [1, [255, 214, 152]]];
  function at(t){ for (var i = 0; i + 1 < STOPS.length; i++){ var a = STOPS[i], b = STOPS[i + 1]; if (t <= b[0]){ var u = (t - a[0]) / (b[0] - a[0]); return [a[1][0] + (b[1][0] - a[1][0]) * u, a[1][1] + (b[1][1] - a[1][1]) * u, a[1][2] + (b[1][2] - a[1][2]) * u]; } } return STOPS[STOPS.length - 1][1]; }
  var BANDS = 22;
  for (var y = 0; y < Hh; y++) for (var x = 0; x < W; x++){ var cx = Math.floor(x / cell), cy = Math.floor(y / cell), t = Math.min(1, (cy * cell) / horizon), f = t * BANDS, b0 = Math.floor(f), fr = f - b0;
    var th = (BAYER[cy & 3][cx & 3] + 0.5) / 16, col = at(Math.min(1, (fr > th ? b0 + 1 : b0) / BANDS));
    var dx = (cx * cell - sunX) / W, dyy = (horizon - cy * cell) / horizon, sg = Math.exp(-(dx * dx) / 0.03 - (dyy * dyy) / 0.06) * 0.6, q = Math.max(0, Math.round(sg * 6 + th - 0.5)) / 6;
    col = [col[0] + (255 - col[0]) * q, col[1] + (226 - col[1]) * q * 0.8, col[2] + (170 - col[2]) * q * 0.5];
    var i = (y * W + x) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255; }
  var CL = o.f === 'd' ? [[0.06, 0.45, 0.11, 0.07], [0.25, 0.42, 0.1, 0.06], [0.14, 0.72, 0.1, 0.045], [0.74, 0.44, 0.1, 0.06], [0.93, 0.4, 0.1, 0.07], [0.84, 0.72, 0.1, 0.045]] : [[0.15, 0.27, 0.17, 0.07], [0.6, 0.17, 0.2, 0.065], [0.9, 0.36, 0.13, 0.06], [0.38, 0.46, 0.15, 0.05], [0.76, 0.58, 0.15, 0.045], [0.04, 0.6, 0.11, 0.04]];
  var asp = W / horizon;
  for (var cy2 = 0; cy2 < Hh / cell; cy2++) for (var cx2 = 0; cx2 < W / cell; cx2++){ var px = cx2 * cell / W, py = cy2 * cell / horizon; if (py > 0.9) continue; var best = 0, under = 0;
    for (var k = 0; k < CL.length; k++){ var cl = CL[k], ux = (px - cl[0]) / (cl[2] * Math.min(1, 1.6 / asp + 0.4)), uy = (py - cl[1]) / cl[3]; var v = 1 - ux * ux - uy * uy * (uy > 0 ? 2.2 : 1) + (vn(cx2 * 0.16 + k * 9, cy2 * 0.3, seed + k) - 0.5) * 0.9 + (vn(cx2 * 0.05, cy2 * 0.12, seed + 7) - 0.5) * 0.6; if (v > best){ best = v; under = uy; } }
    if (best < 0.18) continue; var col2 = under > 0.35 ? [255, 206, 156] : under > -0.1 ? [244, 168, 150] : under > -0.6 ? [204, 148, 172] : [168, 132, 180];
    if (best < 0.3 && ((cx2 + cy2) & 1)) continue; if (under > 0.55 && best > 0.5) col2 = [255, 232, 190];
    for (var yy = 0; yy < cell; yy++) for (var xx = 0; xx < cell; xx++){ var X = cx2 * cell + xx, Y = cy2 * cell + yy; if (X >= W || Y >= Hh) continue; var j = (Y * W + X) * 4; d[j] = col2[0]; d[j + 1] = col2[1]; d[j + 2] = col2[2]; } }
  // the sun, half down behind the far ridge: a pale core in a ring of gold, on the sky's own pixels
  var sR = Math.max(10, horizon * 0.075), sY = horizon - horizon * 0.06;
  for (var cy4 = Math.floor((sY - sR) / cell); cy4 * cell < sY + sR; cy4++) for (var cx4 = Math.floor((sunX - sR) / cell); cx4 * cell < sunX + sR; cx4++){ var rr = Math.hypot(cx4 * cell + cell / 2 - sunX, cy4 * cell + cell / 2 - sY) / sR; if (rr > 1) continue;
    var sc4 = rr < 0.72 ? [255, 246, 214] : rr < 0.88 ? [255, 228, 160] : [255, 204, 128];
    for (var yy4 = 0; yy4 < cell; yy4++) for (var xx4 = 0; xx4 < cell; xx4++){ var X4 = cx4 * cell + xx4, Y4 = cy4 * cell + yy4; if (X4 < 0 || Y4 < 0 || X4 >= W || Y4 >= Hh) continue; var j4 = (Y4 * W + X4) * 4; d[j4] = sc4[0]; d[j4 + 1] = sc4[1]; d[j4 + 2] = sc4[2]; } }
  // a far ridge of hills and woods just over the horizon, in the haze
  for (var cx3 = 0; cx3 < W / cell; cx3++){ var hh = (vn(cx3 * 0.035, 1, seed + 21) * 0.7 + vn(cx3 * 0.12, 2, seed + 22) * 0.3) * horizon * 0.09 + horizon * 0.02;
    for (var cy3 = Math.floor((horizon - hh) / cell); cy3 * cell < Hh; cy3++){ var dep = (cy3 * cell - (horizon - hh)) / Math.max(1, hh), cc = dep < 0.12 ? [214, 150, 150] : [196, 138, 150];
      for (var yy3 = 0; yy3 < cell; yy3++) for (var xx3 = 0; xx3 < cell; xx3++){ var X3 = cx3 * cell + xx3, Y3 = cy3 * cell + yy3; if (X3 >= W || Y3 >= Hh) continue; var j3 = (Y3 * W + X3) * 4; d[j3] = cc[0]; d[j3 + 1] = cc[1]; d[j3 + 2] = cc[2]; } } }
  x2.putImageData(img, 0, 0);
  var BIRD = ['x...x', '.x.x.', '..x..'], BIRD2 = ['xx.xx', '..x..'];
  var flock = o.f === 'd' ? [[0.2, 0.62], [0.212, 0.58], [0.226, 0.63], [0.29, 0.5], [0.302, 0.54], [0.7, 0.62], [0.712, 0.66], [0.8, 0.55]] : [[0.30, 0.20], [0.33, 0.17], [0.36, 0.21], [0.39, 0.155], [0.42, 0.19], [0.70, 0.28], [0.735, 0.31], [0.14, 0.44]];
  x2.fillStyle = '#3a2a44';
  flock.forEach(function(p, k){ var s = k % 2 ? BIRD2 : BIRD, bx = Math.round(p[0] * W / cell), by = Math.round(p[1] * horizon / cell);
    s.forEach(function(row, j){ for (var i = 0; i < row.length; i++) if (row[i] === 'x') x2.fillRect((bx + i) * cell, (by + j) * cell, cell, cell); }); });
  return { cv:c, birds:flock.map(function(p){ return [Math.round(p[0] * W + 2 * cell), Math.round(p[1] * horizon + cell)]; }) }; }

// whether a light is behind something: a lamp or a beacon is asked from just in front of its glass, which would hide its own middle
function hidG(r, g){ var lit = g.kind === 'lamp' || g.kind === 'beacon'; return r.hid(g.x, g.y + (lit ? 0.8 : 0), g.z + 0.05); }
function lights(ctx, r, ox, oy, strings, sc){
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  GLOWS.forEach(function(g){ if (hidG(r, g) || (g.kind === 'board' && SEA !== 'summer')) return; var p = r.pr(g.x, g.y, g.z), x = p[0] + ox, y = p[1] + oy, R = g.r * 26 * sc * SX().glowR, ga = SX().glowA * (g.kind === 'window' || g.kind === 'door' || g.kind === 'star' ? GK : 1);
    var gr = ctx.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, 'rgba(' + g.col + ',' + ga + ')'); gr.addColorStop(0.35, 'rgba(' + g.col + ',' + ga * 0.38 + ')'); gr.addColorStop(1, 'rgba(' + g.col + ',0)');
    ctx.fillStyle = gr; ctx.fillRect(x - R, y - R, 2 * R, 2 * R); });
  ctx.restore();
  var BUL = ['#ffd36a', '#ff8a5a', '#fff1b8', '#ffb347', '#ff6f8a', '#8fe0ff'];
  strings.forEach(function(s){ if (!s[0] || !s[1]) return; var a = r.pr(s[0][0], s[0][1], s[0][2]), b = r.pr(s[1][0], s[1][1], s[1][2]), ax = a[0] + ox, ay = a[1] + oy, bx = b[0] + ox, by = b[1] + oy, L = Math.hypot(bx - ax, by - ay), sag = L * 0.08 + 4 * sc, n = Math.ceil(L), pts = [];
    ctx.fillStyle = 'rgba(40,30,40,0.7)';
    for (var i = 0; i <= n; i++){ var t = i / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t + sag * 4 * t * (1 - t); pts.push([x, y]); ctx.fillRect(Math.round(x), Math.round(y), 1, 1); }
    var step = Math.max(6, Math.round(11 * sc));
    for (var j = step >> 1, q = 0; j < pts.length; j += step, q++){ var p = pts[j], col = BUL[q % BUL.length], bs = Math.max(2, Math.round(sc * 2.4));
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; var g2 = ctx.createRadialGradient(p[0], p[1] + bs, 0, p[0], p[1] + bs, 8 * sc); g2.addColorStop(0, 'rgba(255,200,120,0.32)'); g2.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = g2; ctx.fillRect(p[0] - 8 * sc, p[1] + bs - 8 * sc, 16 * sc, 16 * sc); ctx.restore();
      ctx.fillStyle = col; ctx.fillRect(Math.round(p[0] - bs / 2), Math.round(p[1] + 1), bs, bs); ctx.fillStyle = '#fffbe8'; ctx.fillRect(Math.round(p[0] - bs / 2), Math.round(p[1] + 1), Math.max(1, bs >> 1), Math.max(1, bs >> 1)); } });
  bulbs(ctx, r, ox, oy, BULBS, Math.max(2, Math.round(sc * 2.6)));
}
function crop(cv, sx, sy, w, h){ var o = document.createElement('canvas'); o.width = Math.max(1, w); o.height = Math.max(1, h); o.getContext('2d').drawImage(cv, -sx, -sy); return o; }
function trimBox(cv){ var d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (var y = 0; y < cv.height; y++) for (var x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3]){ if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return [x0, y0, x1 + 1, y1 + 1]; }

/* one picture: the club rendered at art feet a pixel over the bounds b, the fork put at (fx, fy) of a W x Hh image */
function picture(o){ var t0 = performance.now(); ART = o.art; B0 = o.b; GLOWS = []; POSTS = []; MARKS = {}; THEME = o.theme === undefined ? 'clubhouse' : o.theme; STY = THEME ? style(THEME) : null;
  var r = renderMain(), sr = renderSails(o.sailAng); log(o.tag, THEME || 'base', 'rendered', r.cv.width + 'x' + r.cv.height, Math.round(performance.now() - t0), 'ms');
  var fk = r.pr(FORK[0], FORK[1], 0), ox = Math.round(o.fx - fk[0]), oy = Math.round(o.fy - fk[1]), W = o.W, Hh = o.H;
  var horizonRow = oy + r.pr(0, B0[1], 0)[1], nearRow = oy + fk[1];
  var tall = POSTS.filter(function(p){ return p[2] > 7.9; });
  var strings = [[[15.8, -11.4, 6.6], tall[0]], [tall[0], tall[1]], [tall[1], tall[2]], [tall[1], tall[3]], [tall[3], tall[4]], [tall[0], MARKS.archTop ? [MARKS.archTop[0], MARKS.archTop[1], 6.2] : null],
    [[-8.6, -10, 8.2], [-7.4, -2.6, 6.7]], [[8.6, -10, 8.2], [7.4, -2.6, 6.7]], [[-4.6, -7.6, 5.4], [-5.6, -8.2, 6.7]], [[4.6, -7.6, 5.4], [5.6, -8.2, 6.7]]];
  var scene = cutout(r), sp = sr.pr(0, 0, 0), mp = r.pr(0, 0, 0), sdx = Math.round(mp[0] - sp[0]), sdy = Math.round(mp[1] - sp[1]);
  var S = sky(W, Hh, Math.max(60, horizonRow - 4), o.cell, o.sunX, 31);
  var make = function(withSails){ var c = document.createElement('canvas'); c.width = W; c.height = Hh; var x = c.getContext('2d'); x.drawImage(scene, ox, oy); if (withSails) x.drawImage(sr.cv, ox + sdx, oy + sdy);
    grade(c, horizonRow, nearRow); lights(x, r, ox, oy, strings, o.sc); var f = document.createElement('canvas'); f.width = W; f.height = Hh; var fx = f.getContext('2d'); fx.drawImage(S.cv, 0, 0); fx.drawImage(c, 0, 0); return { full:f, scene:c }; };
  var a = make(true), b = make(false);
  var sl = document.createElement('canvas'); sl.width = W; sl.height = Hh; sl.getContext('2d').drawImage(sr.cv, ox + sdx, oy + sdy); grade(sl, horizonRow, nearRow);
  var q = function(w){ var p = r.pr(w[0], w[1], w[2]); return [Math.round(p[0] + ox), Math.round(p[1] + oy)]; };
  var inImg = function(p){ return p[0] >= 0 && p[0] < W && p[1] >= 0 && p[1] < Hh; };
  var seen = GLOWS.filter(function(g){ return !hidG(r, g); }).map(function(g){ return { kind:g.kind, at:q([g.x, g.y, g.z]) }; }).filter(function(g){ return inImg(g.at); });
  var pick = [{ kind:'clubhouse door', at:q(MARKS.doorGlow) }].concat(seen.filter(function(g){ return g.kind === 'lamp'; }).slice(0, 3), seen.filter(function(g){ return g.kind === 'window'; }).slice(0, 3), seen.filter(function(g){ return g.kind === 'beacon' || g.kind === 'board'; }));
  var hubP = q(hub()), bb = trimBox(sl), sprite = bb[2] > bb[0] ? crop(sl, bb[0], bb[1], bb[2] - bb[0], bb[3] - bb[1]) : null;
  var L = { size:[W, Hh], windmillHub:hubP, windmillHubVisible:inImg(hubP), roofFlag:q(MARKS.roofFlag), roofFlagPoleTop:q(MARKS.roofFlagPole), greenFlag:q(MARKS.greenFlag), greenCup:q(MARKS.greenPin), fork:q([FORK[0], FORK[1], 0]),
    horizonRow:Math.round(horizonRow), glows:pick, birds:S.birds, sails:sprite ? { size:[sprite.width, sprite.height], place:[bb[0], bb[1]], pivot:[hubP[0] - bb[0], hubP[1] - bb[1]] } : null };
  log(o.tag, 'done', Math.round(performance.now() - t0), 'ms');
  return { full:a.full, base:b.full, scene:b.scene, sky:S.cv, sprite:sprite, L:L }; }

/* THE WORLDS. The base is the club with the mini golf corner left as plain lawn. A world's overlay is every pixel of that
   world's picture that differs from the base (the corner itself, and wherever its pieces stand in front of or shade the
   base), so base + overlay + the turning piece is that world's picture, aligned by construction. */
function overlay(sceneC, baseC){ var W = sceneC.width, Hh = sceneC.height, a = sceneC.getContext('2d').getImageData(0, 0, W, Hh), b = baseC.getContext('2d').getImageData(0, 0, W, Hh), A = a.data, Bd = b.data, n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (var i = 0; i < A.length; i += 4){ if (A[i] === Bd[i] && A[i + 1] === Bd[i + 1] && A[i + 2] === Bd[i + 2] && A[i + 3] === Bd[i + 3]){ A[i + 3] = 0; continue; }
    if (!A[i + 3]){ continue; } n++; var p = i >> 2, x = p % W, y = (p / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  var c = document.createElement('canvas'); c.width = W; c.height = Hh; c.getContext('2d').putImageData(a, 0, 0); return { cv:c, px:n, box:[x0, y0, x1 + 1, y1 + 1] }; }
function mismatch(c1, c2){ var a = c1.getContext('2d').getImageData(0, 0, c1.width, c1.height).data, b = c2.getContext('2d').getImageData(0, 0, c2.width, c2.height).data, n = 0;
  for (var i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 6) n++; return n; }
var FMT = {
  d:{ tag:'desktop', art:0.05, b:[-40.5, -44, 40.5, 36], W:1600, H:1000, fx:800, fy:900, cell:2, sunX:300, sc:1, sailAng:0.35 },
  p:{ tag:'phone', art:0.034, b:[-13.6, -44, 13.6, 38], W:780, H:1688, fx:390, fy:1520, cell:3, sunX:110, sc:1.4, sailAng:0.35 } };
function buildWorlds(themes){ var files = {}, png = function(c){ return c.toDataURL('image/png'); }, webp = function(c){ return c.toDataURL('image/webp', 0.9); }, layers = { camera:{ elevationDeg:ELEV, desktopFtPerPx:0.05, phoneFtPerPx:0.034 }, base:{}, worlds:{} }, times = {};
  ['d', 'p'].forEach(function(f){ var o = FMT[f], t0 = performance.now(), base = picture(Object.assign({}, o, { theme:null })); times['base-' + f] = Math.round(performance.now() - t0);
    files['worlds/base-' + f + '.png'] = png(base.full); var L = base.L; delete L.sails; delete L.windmillHub; delete L.windmillHubVisible; layers.base[f] = L;
    themes.forEach(function(th){ var t1 = performance.now(), P = picture(Object.assign({}, o, { theme:th })), ov = overlay(P.scene, base.scene);
      var comp = document.createElement('canvas'); comp.width = o.W; comp.height = o.H; var cx = comp.getContext('2d'); cx.drawImage(base.full, 0, 0); cx.drawImage(ov.cv, 0, 0);
      if (P.sprite) cx.drawImage(P.sprite, P.L.sails.place[0], P.L.sails.place[1]);
      var miss = mismatch(comp, P.full);
      files['worlds/mini-' + th + '-' + f + '.png'] = png(ov.cv); files['worlds/mini-' + th + '-' + f + '.webp'] = webp(ov.cv); files['worlds/club-' + th + '-' + f + '.png'] = png(comp);
      if (P.sprite) files['worlds/mover-' + th + '-' + f + '.png'] = png(P.sprite);
      var W = layers.worlds[th] = layers.worlds[th] || { mover:STY.mill.mover };
      W[f] = { overlayBox:ov.box, overlayPixels:ov.px, mover:P.sprite ? { file:'mover-' + th + '-' + f + '.png', hub:P.L.windmillHub, size:P.L.sails.size, place:P.L.sails.place, pivot:P.L.sails.pivot } : null, compositeVsDirectRenderPixelsOff:miss };
      times[th + '-' + f] = Math.round(performance.now() - t1); log(th, f, 'overlay px', ov.px, 'box', ov.box.join(','), 'composite vs render off by', miss, 'px'); }); });
  layers.buildMs = times;
  return { files:files, layers:layers }; }
function build(only){ if (only && only.worlds) return buildWorlds(only.worlds);
  var files = {}, png = function(c){ return c.toDataURL('image/png'); }, jpg = function(c){ return c.toDataURL('image/jpeg', 0.78); }, layers = { note:'Pixel coordinates are [x, y] from the top left of each image. desktop is club-d.* (1600x1000), phone is club-p.* (780x1688). sails.place is where the sprite\'s top left sits in that image, sails.pivot the hub inside the sprite. The sails face the camera, so they turn as a flat sprite about the pivot; club-d.png and club-p.png have them drawn at rest, the -nosails images leave them out.',
    camera:{ elevationDeg:ELEV, desktopFtPerPx:0.05, phoneFtPerPx:0.034 } };
  if (!only || only === 'd'){
    // DESKTOP 1600 x 1000: one art pixel an image pixel, 0.05 ft a pixel (80 ft across), the fork at (800, 900)
    var D = picture({ tag:'desktop', art:0.05, b:[-40.5, -44, 40.5, 36], W:1600, H:1000, fx:800, fy:900, cell:2, sunX:300, sc:1, sailAng:0.35 });
    files['club-d.png'] = png(D.full); files['club-d.jpg'] = jpg(D.full); files['club-d-nosails.png'] = png(D.base); files['sky-d.png'] = png(D.sky); files['scene-d.png'] = png(D.scene); files['windmill-sails-d.png'] = png(D.sprite);
    files['windmill-sails.png'] = files['windmill-sails-d.png']; layers.desktop = D.L; }
  if (!only || only === 'p'){
    // PHONE 780 x 1688: closer in, 0.034 ft a pixel (26.5 ft across), the fork at (390, 1520)
    var P = picture({ tag:'phone', art:0.034, b:[-13.6, -44, 13.6, 38], W:780, H:1688, fx:390, fy:1520, cell:3, sunX:110, sc:1.4, sailAng:0.35 });
    files['club-p.png'] = png(P.full); files['club-p.jpg'] = jpg(P.full); files['club-p-nosails.png'] = png(P.base); files['sky-p.png'] = png(P.sky); files['scene-p.png'] = png(P.scene); files['windmill-sails-p.png'] = png(P.sprite);
    layers.phone = P.L; }
  return { files:files, layers:layers };
}
/* ============================================================================ ON THE TEE
   The golf home's backdrop: you stand on a championship tee at golden hour, the hole falling away ahead of you.
   It is two renders by the same renderer, in the same light, graded together:
     the TEE, close in (a 4 ft golfer, the game's own scale, stands about half the screen tall): the tee box, its markers,
       the ball washer, the bench, the yardage stone, the ball on its peg. It ends in a lip, and past the lip is nothing.
     the HOLE, from above the lip, far smaller: the fairway rolling out to the green and its flag, bunkers, a pond, trees down
       both sides, a grandstand and the leaderboard by the green, the clubhouse small on the far rise, and to the right, down
       the path, the mini golf in the Putt Putt world's style (the clubhouse world: the windmill, carpets, a bridge, a castle).
   The golfer is not drawn: the page stands the player's own golfer at the feet point. */
var TEE_ELEV = 24;
// a builder drawn at s times its size with its own origin moved to (ox, oy): the far clubhouse, built by clubhouse() as it is
function moved(B, ox, oy, s){ var zb = B.gz(ox, oy), B2 = Object.create(B);
  B2.gz = function(){ return zb; };
  B2.solid = function(x0, y0, z0, x1, y1, z1, fn, sv){ return B.solid(ox + x0 * s, oy + y0 * s, zb + z0 * s, ox + x1 * s, oy + y1 * s, zb + z1 * s, function(px, py, pz){ return fn((px - ox) / s, (py - oy) / s, (pz - zb) / s); }, sv); };
  B2.vox = function(x0, y0, z0, x1, y1, z1, draw, sv){ return B.vox(ox + x0 * s, oy + y0 * s, zb + z0 * s, ox + x1 * s, oy + y1 * s, zb + z1 * s,
    function(set){ var s2 = function(x, y, z, c){ set(ox + x * s, oy + y * s, zb + z * s, c); }; s2.st = set.st / s; draw(s2); }, sv); };
  B2.xf = [ox, oy, zb, s]; return B2; }
function xfP(p){ return XF ? [XF[0] + p[0] * XF[3], XF[1] + p[1] * XF[3], XF[2] + p[2] * XF[3]] : p; }

/* ---------------------------------------------------------------- the hole (the far render) */
var HOLE = { far:-36 };
var BFAIR = [[1.5, 12], [1.0, 0], [-4.2, -13], [-10.6, -23.6]];
var BGREEN = [-13.4, -27.6, 6.4, 3.4], BPIN = [-12.2, -28.2];
var BBUNK = [[-19.4, -26.2, 2.6, 1.3], [-5.2, -31.2, 3.0, 1.0], [-15.8, -22.4, 2.0, 0.9], [8.8, -9.6, 2.4, 1.1], [-7.4, -4.8, 1.8, 0.9]];
var BPOND = [-21, -5, 7.2, 3.4], FTEE = [-14.4, 6.4, -7.4, 9.6];   // the forward tee, down the slope on the left
var BPATH = bez([7.6, 12.6], [9.6, 9.2], [12.4, 7.6], 12).concat(bez([12.4, 7.6], [14.6, 6.4], [15.8, 3.4], 8).slice(1));
var TMG = [
  { col:['#2fae5c', '#28a052'], rooms:[[15.4, -4.0, 18.2, 6.2]], tee:[16.8, 5.0], cup:[16.8, -3.2] },                         // the windmill hole
  { col:['#2f86d8', '#2a78c4'], rooms:[[21.2, -11, 24, 4.4], [21.2, -11, 31.4, -8.2]], tee:[22.6, 3.2], cup:[30, -9.6] },       // over the bridge
  { col:['#e0503e', '#cc4434'], rooms:[[26.6, 0.6, 40, 3.4]], tee:[38.6, 2.0], cup:[28.2, 2.0] },
  { col:['#8a5ad8', '#7a4ec4'], rooms:[[33.8, -13.6, 36.6, -3.2]], tee:[35.2, -4.4], cup:[35.2, -13] },                        // into the castle
  { col:['#18a8a0', '#14968e'], rooms:[[38.6, -9, 46, -6.2]], tee:[45, -7.6], cup:[40, -7.6] },
  { col:['#f0a028', '#dc8e1c'], rooms:[[100, 100, 101, 101]], tee:[100.5, 100.5], cup:[100.5, 100.5] }
];
var TSTREAM = [[13.6, -1.2], [18, -2.4], [22.6, -1.4], [27, -3], [32, -1.8], [38, -3.4], [46, -2.2]];
function tZone(x, y){ var w = (vn(x * 0.3, y * 0.3, 41) - 0.5) * 0.9; return Math.max(13.2 - x + 0.06 * Math.max(0, y - 2) * 2, -18 - y, WIDE ? x - 47.4 : -99) + w; }
var WIDE = false, G2 = [[-52.6, -17, 5.4, 3.0, '#ffd23f'], [55.4, -13, 5.2, 2.9, '#2f86d8']], F2 = [[[-66, 12], [-58, 0], [-53, -13]], [[66, 14], [60, 2], [56, -9]]];
function g2D(x, y){ return WIDE ? Math.min(ell(x, y, G2[0][0], G2[0][1], G2[0][2], G2[0][3]), ell(x, y, G2[1][0], G2[1][1], G2[1][2], G2[1][3])) : 9; }   // < 0: the mini golf
function tFairD(x, y){ var d = plD(BFAIR, x, y) - (4.6 + sm(-24, 10, y) * 2.4); return WIDE ? Math.min(d, plD(F2[0], x, y) - 4.2, plD(F2[1], x, y) - 4.2) : d; }
function tPondD(x, y){ return ell(x, y, BPOND[0], BPOND[1], BPOND[2], BPOND[3]) - 1 + (vn(x * 0.35, y * 0.35, 9) - 0.5) * 0.3; }
function tBunkD(x, y){ var d = 9; for (var i = 0; i < BBUNK.length; i++){ var k = BBUNK[i], v = ell(x, y, k[0], k[1], k[2], k[3]) - 1 + (vn(x * 0.9, y * 0.9, i + 3) - 0.5) * 0.22; if (v < d) d = v; } return d; }
function tStreamD(x, y){ return plD(TSTREAM, x, y) - 0.95; }
function tPathD(x, y){ return plD(BPATH, x, y) - 1.4; }
function bz0(x, y, z0){ var fd = tFairD(x, y); return z0 * (fd < 0 ? 0.55 : 1) + (fd > 4 ? Math.min(1.2, (fd - 4) * 0.12) : 0); }
function holeH(x, y){
  var z0 = (fbm(x * 0.045, y * 0.05, 5) - 0.45) * 2.6 + Math.sin(y * 0.21 + x * 0.09) * 0.5;   // the land rolls in long swells
  if (THEME && tZone(x, y) < 0){
    for (var i = 0; i < MG.length; i++){ var sd = mgSD(MG[i], x, y); if (sd < 0){ var hu = Math.max(0, 1 - Math.abs(y - (-2)) / 2.2) * (tStreamD(x, y) < 1.6 ? 0.9 : 0), cu = Math.hypot(x - MG[i].cup[0], y - MG[i].cup[1]);
      if (sd > -0.5) return 0.8 + hu; if (cu < 0.22) return 0.3 + hu; return 0.44 + hu; } }
    var sdw = tStreamD(x, y); if (sdw < 0.5) return sdw < 0 ? -0.42 : -0.42 * (1 - sdw / 0.5);
    return z0 * 0.15; }
  var pd = tPondD(x, y); if (pd < 0.1) return pd < 0 ? -0.6 : -0.6 * (1 - pd / 0.1);
  if (tPathD(x, y) < 0) return z0 * 0.3 + 0.02;
  var ft = rrect(x, y, FTEE[0], FTEE[1], FTEE[2], FTEE[3], 0.6); if (ft < 0.5) return z0 * 0.3 + (ft < 0 ? 0.45 : 0.45 * (1 - ft / 0.5));
  var bd = tBunkD(x, y); if (bd < 0.25) return bz0(x, y, z0) + (bd < 0 ? -0.36 + bd * 0.12 : -0.36 * (1 - bd / 0.25) + 0.18 * Math.sin(bd / 0.25 * Math.PI));
  var g = ell(x, y, BGREEN[0], BGREEN[1], BGREEN[2], BGREEN[3]); if (g < 1.25) return 0.5 + 0.2 * Math.max(0, 1 - g * g) - (g > 1 ? 0.4 * (g - 1) / 0.25 : 0) + z0 * 0.2;
  var gg = g2D(x, y); if (gg < 1.25) return 0.5 + 0.2 * Math.max(0, 1 - gg * gg) - (gg > 1 ? 0.4 * (gg - 1) / 0.25 : 0) + z0 * 0.2;
  var fd = tFairD(x, y); return z0 * (fd < 0 ? 0.55 : 1) + (fd > 4 ? Math.min(1.2, (fd - 4) * 0.12) : 0);   // the rough rises a little off the fairway
}
function holeMat(x, y){
  if (THEME && tZone(x, y) < 0){
    for (var i = 0; i < MG.length; i++){ var h = MG[i], sd = mgSD(h, x, y); if (sd < 0){ if (sd > -0.5) return ['rail']; if (Math.hypot(x - h.cup[0], y - h.cup[1]) < 0.22) return ['cup'];
      if (Math.abs(x - h.tee[0]) < 0.55 && Math.abs(y - h.tee[1]) < 0.35) return ['tmat']; return ['mg' + i]; } }
    var sdw = tStreamD(x, y); if (sdw < 0) return ['stream']; if (sdw < 0.4) return ['bank'];
    if (tPathD(x, y) < 0) return ['pave', tPathD(x, y) > -0.3 ? { edge:1 } : null];
    return ['mglawn']; }
  var pd = tPondD(x, y); if (pd < 0) return ['water']; if (pd < 0.09) return ['bank'];
  var pa = tPathD(x, y); if (pa < 0) return ['pave', pa > -0.3 ? { edge:1 } : null];
  if (tBunkD(x, y) < 0) return ['bunker'];
  if (rrect(x, y, FTEE[0], FTEE[1], FTEE[2], FTEE[3], 0.6) < 0) return ['tee'];
  var g = ell(x, y, BGREEN[0], BGREEN[1], BGREEN[2], BGREEN[3]); if (g < 1) return Math.hypot(x - BPIN[0], y - BPIN[1]) < 0.26 ? ['cup'] : ['pgreen']; if (g < 1.16) return ['fringe'];
  var gg = g2D(x, y); if (gg < 1) return ['pgreen']; if (gg < 1.16) return ['fringe'];
  var fd = tFairD(x, y); if (fd < 0) return ['fair']; if (fd < 2.2) return ['lawn'];
  return ['rough'];
}
function wideTrees(add){
  // the far wood: low where the title's buttons and the clubhouse stand against it, tall out to the sides
  for (var x = -66; x <= 66; x += 3.5){ var j = Math.round(x * 5), side = sm(20, 34, Math.abs(x)), club = x > 7 && x < 28; if (hash(j, 1, 9) < 0.12) continue;
    add(hash(j, 2, 3) < 0.45 ? 'pine' : 'broad', x + (hash(j, 3, 3) - 0.5) * 2, -40.6 + hash(j, 4, 4) * 2.4, 3.7 + side * 2.6 + hash(j, 5, 5) * (0.8 + side * 2.2), 2.1 + side * 0.9);
    if (side > 0.6 && !club && hash(j, 6, 2) < 0.7) add(hash(j, 7, 3) < 0.4 ? 'pine' : 'broad', x + 1.7, -36.6 + hash(j, 8, 4) * 2, 6 + hash(j, 9, 5) * 2.2, 2.9); }
  // the wood between the two holes on the left, down to the tee; the spine between the fairway and the mini golf; and round the right hole
  [[-43.4, -26, 8], [-45, -20, 8.4], [-41.6, -11.4, 7.6], [-39.8, -5, 7], [-43.6, -4.6, 9], [-39.6, 2.6, 8.6], [-46.4, 5.6, 9.4], [-34.4, 8.6, 7], [-43, 11.4, 9], [-27.2, 5.2, 5.6], [-20.4, 9.4, 6], [-56.4, 9, 9], [-62, -12, 9], [-60.4, -25, 8.4], [-46.4, -28, 8], [-51.4, 11, 8.4],
   [9.6, -9.4, 5.4], [11.4, -15.6, 5.6], [8.4, -20.4, 5], [5.8, -27.4, 4.6], [30.2, -30.6, 6.4], [34.6, -26.4, 7.2], [40.6, -28.6, 7.6], [45.4, -23.4, 8], [48.6, -17, 8.2], [50.4, -5.4, 7.6], [62.4, -18, 8.8], [49.6, 5, 8.2], [53.4, 10.4, 8.6], [62, -30, 8], [51, -29, 7.6], [64, 4, 8]].forEach(function(p, k){ add(k % 3 === 1 ? 'pine' : 'broad', p[0], p[1], p[2], p[2] * 0.4); }); }
function holeTrees(B, x0, x1){ var T = [], add = function(k, x, y, h, cr){ if (x < x0 - 6 || x > x1 + 6) return; T.push({ k:k, x:x, y:y, h:h, cr:cr }); };
  if (WIDE){ wideTrees(add); T.forEach(function(t, i){ if (inCorner(t.x, t.y)) return; seasonTree(B, t, i); }); return; }
  // down the left of the hole, two deep, and past the pond
  for (var y = 12; y > HOLE.far - 2; y -= 4.6){ var j = Math.round(y * 3);
    add(hash(j, 1, 3) < 0.4 ? 'pine' : 'broad', -27 - hash(j, 2, 5) * 4 + (y < -14 ? 5 : 0), y + hash(j, 3, 7) * 1.6, 7 + hash(j, 4, 2) * 2.4, 3.6);
    add(hash(j, 5, 3) < 0.5 ? 'pine' : 'broad', -36 - hash(j, 6, 5) * 4, y + 2 + hash(j, 7, 7) * 1.4, 7.6 + hash(j, 8, 2) * 2.4, 3.8); }
  // a spine of trees between the fairway and the mini golf, thinning toward the front so the path shows
  [[11.4, -14.6, 9], [10.2, -21.6, 9.6], [13.6, -26.4, 8.6], [9.4, -30.4, 8], [12.4, -6.4, 7.4]].forEach(function(p, k){ add(k % 2 ? 'pine' : 'broad', p[0], p[1], p[2], 3.4); });
  // behind the green and along the far rise, lower in the middle so the clubhouse shows
  for (var x = -50; x <= 52; x += 4.2){ var j2 = Math.round(x * 5), mid = Math.abs(x - 6) < 9; if (mid && hash(j2, 1, 9) < 0.7) continue;
    add(hash(j2, 2, 3) < 0.45 ? 'pine' : 'broad', x + (hash(j2, 3, 3) - 0.5) * 2, HOLE.far - 1 + hash(j2, 4, 4) * 3, (mid ? 5 : 6.5) + hash(j2, 5, 5) * 2.4, 3.0); }
  [[44, -16], [47, -4], [49, 8], [41, 10]].forEach(function(p, k){ add('broad', p[0], p[1], 8 + k, 3.6); });
  T.forEach(function(t, i){ if (inCorner(t.x, t.y) || clearD(t.x, t.y)) return; seasonTree(B, t, i); });
}
function person(B, x, y, shirt, cap, o){ o = o || {}; var zb = B.gz(x, y) + (o.up || 0), S = (o.s || 1) * 0.9, sk = ['#e8c8a0', '#c89a70', '#8a5a3a', '#f0d4b0'][(hash(x * 9 | 0, y * 9 | 0, 3) * 4) | 0], lg = o.legs || '#24304c';
  B.solid(x - 1.5 * S, y - 0.5 * S, zb - 0.05, x + 1.5 * S, y + 0.5 * S, zb + 4.4 * S, function(px, py, pz){ var dx = (px - x) / S, dy = (py - y) / S, t = (pz - zb) / S, ax = Math.abs(dx);
    if (Math.abs(dy) > 0.42) return null; if (t < 1.1) return Math.abs(ax - 0.22) < 0.17 && Math.abs(dy) < 0.24 ? (t < 0.18 ? '#f4f4f0' : lg) : o.club && Math.abs(dx - 0.86 - t * 0.02) < 0.05 && Math.abs(dy) < 0.06 ? '#d8dce4' : null;
    if (t < 2.4){ if (ax < 0.46 && Math.abs(dy) < 0.27) return t < 1.2 ? '#20242e' : shirt; if (ax < 0.66 && ax > 0.46 && Math.abs(dy) < 0.18 && t > 1.35) return t < 1.6 ? sk : shd(shirt, -0.14); if (o.club && Math.abs(dx - 0.86) < 0.05 && Math.abs(dy) < 0.06 && t < 1.7) return '#d8dce4'; return null; }
    if (t < 3.7 && ax < 0.56 && Math.abs(dy) < 0.42) return t > 3.2 ? cap : dy > 0.32 && Math.abs(ax - 0.2) < 0.07 && t > 2.8 && t < 3.02 ? '#20242e' : sk; return null; }, SVC); }
function pole(B, x, y, h, col){ var zb = B.gz(x, y); B.solid(x - 0.12, y - 0.12, zb, x + 0.12, y + 0.12, zb + h, function(px, py){ return Math.hypot(px - x, py - y) < 0.1 ? col : null; }, SVC); }
/* what fills the wide plate: players on the course, carts on the path, the halfway hut, the range, the two outer flags */
function wideBuild(B){ var W1 = SEA === 'winter', H1 = SEA === 'harvest';
  flagPin(B, G2[0][0] + 1, G2[0][1] - 0.6, G2[0][4], 8.4); flagPin(B, G2[1][0] - 1, G2[1][1] - 0.6, G2[1][4], 8.4);
  person(B, -30.2, -28.6, '#d8433a', '#f4f4f0', { club:1 }); person(B, -23.2, -29.2, '#2f86d8', '#ffd23f', {}); person(B, -21.4, -28.4, '#f4f4f0', '#2f6b3e', { legs:'#f4f4f0' });
  person(B, -10.6, -11.8, '#ffd23f', '#d8433a', { club:1 }); BUILD.cluCart(B, { x:-15.4, y:-10.4, w:4, d:2.4, h:3.5 }, 1);
  person(B, -49.6, -15.6, '#8a5ad8', '#f4f4f0', { club:1 }); person(B, 53, -11.6, '#43a047', '#f4f4f0', { club:1 }); BUILD.cluCart(B, { x:58.6, y:-3.4, w:4, d:2.4, h:3.5 }, 0);
  try{ BUILD.cluHut(moved(B, -34.2, -16.2, 0.9), { x:0, y:0, w:6, d:5, h:8, th:'clubhouse' }, 0, { spec:{ T:PT.THEMES.clubhouse, theme:'clubhouse' }, feet:[], fence:null }); }catch(e){ log('hut', e.message); }
  if (THEME){ [[14.6, 1.4, '#ff8a3c', '#2f86d8', 1], [20.2, 0.4, '#f48fb1', '#f4f4f0', 0], [25.2, -5.4, '#43a047', '#ffd23f', 1], [34.4, 4.9, '#2f86d8', '#d8433a', 1], [44.4, -4.4, '#e53935', '#f4f4f0', 1]].forEach(function(q){ person(B, q[0], q[1], q[2], q[3], { club:q[4], s:0.72 }); }); }
  if (W1){ person(B, BPOND[0] - 2.4, BPOND[1] - 0.3, '#d8433a', '#f4f4f0', { up:0.1, s:0.86 }); person(B, BPOND[0] + 1.8, BPOND[1] + 0.7, '#2f8a4a', '#d8433a', { up:0.1, s:0.86 }); } }
function holeBuild(B){ var x0 = B0[0], x1 = B0[2], vis = function(x, r){ return x + (r || 3) > x0 && x - (r || 3) < x1; };
  // the clubhouse small on the far rise (its own builder, at four tenths of its size)
  var CH = FMTO.club, cB = moved(B, CH[0], HOLE.far + CH[1], CH[2]); XF = cB.xf; clubhouse(cB); if (SEA === 'winter') eaves(cB); XF = null;
  MARKS.farRoofFlag = [CH[0] + 1.4 * CH[2], HOLE.far + CH[1] - 15 * CH[2], cB.xf[2] + (CLUB.wh + CLUB.rr + 3.6 + 4.2 - 0.95) * CH[2]];
  MARKS.club = [[CH[0] - 15.8 * CH[2], HOLE.far + CH[1] - 10 * CH[2], cB.xf[2]], [CH[0] + 15.8 * CH[2], HOLE.far + CH[1] - 15 * CH[2], cB.xf[2] + (CLUB.wh + CLUB.rr + 4.4) * CH[2]]];
  // the championship green: its flag, a grandstand behind it, the leaderboard to the left
  var PH = FMTO.pin || 7.6; flagPin(B, BPIN[0], BPIN[1], '#e53935', PH); MARKS.greenFlag = [BPIN[0] + 1.2, BPIN[1], B.gz(BPIN[0], BPIN[1]) + PH * 0.87]; MARKS.pinTop = [BPIN[0], BPIN[1], B.gz(BPIN[0], BPIN[1]) + PH];
  if (WIDE){ stand(moved(B, -14.6, -36.2, 0.9), 0, 0, 11, 4.4, 0); stand(moved(B, -38.6, -34, 0.8), 0, 0, 7, 4.4, 1); var lW = moved(B, -34.4, -27.6, 0.74); XF = lW.xf; leaderboard(lW); XF = null; wideBuild(B); }
  else if (FMTO.f === 'p'){ if (vis(-20, 6)) stand(B, -20.4, -33.4, 10, 4.4, 0); } else { stand(moved(B, -14.4, -34.2, 0.8), 0, 0, 10, 4.4, 0); var lB = moved(B, -31.4, -28.6, 0.62); leaderboard(lB); }
  // the mini golf down the slope on the right
  if (THEME) teeCorner(B, vis);
  if (THEME) [[19.6, 3.0, 8.2], [27.4, -5.6, 8.2], [33.6, 4.6, 8.0], [40.6, -3.6, 8.2]].forEach(function(p){ if (vis(p[0], 1)) post(B, p[0], p[1], p[2]); });
  if (vis(13)) lamp(B, 12.8, 9.6); if (THEME && vis(25)) lamp(B, 25.2, 6.6);
  if (vis(10) && !WIDE) BUILD.cluCart(B, { x:10.6, y:11.2, w:4, d:2.4, h:3.5 }, 0);
  // the forward tee: its markers, the bench and a ball washer beside it
  [[-12.6, 7.0], [-9.2, 7.0]].forEach(function(p){ var zb = B.gz(p[0], p[1]); B.solid(p[0] - 0.3, p[1] - 0.3, zb, p[0] + 0.3, p[1] + 0.3, zb + 0.6, function(px, py, pz){ return Math.hypot(px - p[0], py - p[1], (pz - zb - 0.22) * 1.2) < 0.26 ? '#2f86d8' : null; }, SVC); });
  BUILD.bench(B, { x:-16.4, y:7.2 }, 0);
  (function(){ var x = -5.8, y = 7.4, zb = B.gz(x, y); B.solid(x - 0.4, y - 0.4, zb, x + 0.4, y + 0.4, zb + 3.2, function(px, py, pz){ var r = Math.hypot(px - x, py - y), t = pz - zb; if (t < 2.4) return r < 0.08 ? '#2a2a30' : null; if (t < 3.0 && r < 0.3) return t > 2.85 ? '#2a2a30' : '#2f6b3e'; return null; }, SVC); })();
  holeTrees(B, x0, x1);
  seasonHole(B, vis);
  [[-24, 2.6], [-17, 8.8], [6.4, -18], [14.2, 9.6], [29.6, 8.4], [37, -15], [-8, -36]].forEach(function(p, j){ if (p[0] > 14 && !THEME) return; if (vis(p[0], 2)) CT.bushAt(B, p[0], p[1], 0.9 + hash(j, 1, 2) * 0.4, p[0] > 14 && STY.leaves && THEME !== 'clubhouse' ? STY.leaves : SX().bush[j % 2]); });
}

/* ---------------------------------------------------------------- the tee (the near render) */
var TEEB = [-12, -9, 12, 4];                       // the tee box: wider than the frame, so only its far lip shows
var LIP = -5.5; var LIPC = 0.03; function lipY(x){ return LIP + LIPC * x * x; }   // the far edge of the tee's ground: past it, the hole
var TEEP = { feet:[0, 0], ball:[1.15, -0.95], bag:[2.0, 0.45] };
var DIVOTS = [[0.7, -2.2, 0.22, 0.1], [1.9, -1.9, 0.2, 0.09], [-0.5, -2.9, 0.24, 0.1], [2.6, -3.1, 0.2, 0.09], [1.3, -3.6, 0.22, 0.09], [-1.6, -2.0, 0.18, 0.08], [3.6, -2.4, 0.2, 0.09]];
var TEEPROPS = { markers:[[-2.9, -4.3], [2.9, -4.3]], washer:[4.9, -4.3], stone:[-4.5, -4.7] };
function teeH(x, y){ if (y < lipY(x)) return -40; if (y < lipY(x) + 0.35) return 0.32 - (lipY(x) + 0.35 - y) * 0.5 + (hash(Math.floor(x * 30), Math.floor(y * 30), 7) - 0.5) * 0.06;
  var t = rrect(x, y, TEEB[0], TEEB[1], TEEB[2], TEEB[3], 1.0), base = (fbm(x * 0.25, y * 0.25, 13) - 0.5) * 0.18 - 0.15;
  if (t < 0) return 0.32 + (fbm(x * 0.6, y * 0.6, 3) - 0.5) * 0.03; if (t < 0.6) return base + (0.32 - base) * (1 - sm(0, 0.6, t)); return base - Math.min(0.5, (t - 0.6) * 0.12); }
function teeMat(x, y){ if (y < lipY(x) + 0.35) return ['trough'];   // a fringe of longer grass along the lip
  var t = rrect(x, y, TEEB[0], TEEB[1], TEEB[2], TEEB[3], 1.0); if (t >= 0) return [t < 0.6 ? 'teebank' : 'trough'];
  // old divots, refilled with sand and seed, and a worn patch where every golfer stands
  for (var k = 0; k < DIVOTS.length; k++){ var dk = DIVOTS[k], e = ell(x, y, dk[0], dk[1], dk[2], dk[3]) + (vn(x * 9, y * 9, k) - 0.5) * 0.5; if (e < 1) return [e < 0.6 ? 'divot' : 'divot2']; }
  return ['teeturf']; }
function teeMats(){ var out = MATS();
  out.teeturf = ['', '', '', 0, function(c, R, h3){ var x = B0[0] + (c.ti + 0.5) * TCELL, y = B0[1] + (c.tj + 0.5) * TCELL, a = Math.floor((y + 50) / 1.3) & 1, b = Math.floor((x + 50) / 1.3) & 1, n = h3(c.ti, c.tj, 81), m = scat(c.ti, c.tj, 82);
    var T4 = a ? (b ? ['#94d870', '#a2e27c', '#86ca64'] : ['#8ed26a', '#9cdc76', '#80c45e']) : (b ? ['#80c45e', '#8ed06a', '#72b654'] : ['#7abe5a', '#88ca66', '#6cb050']);
    var col = n < 0.16 ? T4[1] : n > 0.84 ? T4[2] : T4[0]; if (m < 0.012) col = '#a6e07e'; return R(col); }];
  out.teebank = ['', '', '', 0, function(c, R, h3){ var n = h3(c.ti, c.tj, 83); return R(n < 0.2 ? '#78b858' : n > 0.85 ? '#64a24a' : '#6eae52'); }];
  out.trough = ['', '', '', 0, function(c, R, h3){ var n = h3(c.ti, c.tj, 84), m = h3(c.ti >> 1, c.tj >> 2, 85); var col = m < 0.3 ? '#5c9a46' : m > 0.8 ? '#4f8e3e' : '#579542'; if (n < 0.08) col = '#6aaa50'; if (n > 0.96) col = '#f7e36b'; return R(col); }];
  out.divot = ['', '', '', 0, function(c, R, h3){ var n = h3(c.ti, c.tj, 86); return R(n < 0.25 ? '#6fb456' : n < 0.6 ? '#cdb98a' : '#bda878'); }];
  out.divot2 = ['', '', '', 0, function(c, R, h3){ return R(h3(c.ti, c.tj, 87) < 0.5 ? '#76ae52' : '#6aa04a'); }];
  return seasonTeeMats(out); }
function sphere(B, x, y, zc, r, paint){ B.solid(x - r, y - r, zc - r, x + r, y + r, zc + r, function(px, py, pz){ var dx = px - x, dy = py - y, dz = pz - zc; if (dx * dx + dy * dy + dz * dz > r * r) return null; return paint(dx / r, dy / r, dz / r); }, SVC); }
function teeBuild(B, small){
  // the ball on its peg
  var bx = TEEP.ball[0], by = TEEP.ball[1], bz = B.gz(bx, by), pr = 0.072;
  B.solid(bx - 0.03, by - 0.03, bz - 0.1, bx + 0.03, by + 0.03, bz + 0.13, function(px, py, pz){ var r = Math.hypot(px - bx, py - by), t = pz - bz; if (t > 0.1) return r < 0.028 ? '#ffffff' : null; return r < 0.017 ? '#f4f1ea' : null; }, SVC);
  sphere(B, bx, by, bz + 0.13 + pr, pr, function(u, v, w){ var d = hash(Math.floor(u * 9 + 9), Math.floor(w * 9 + 9) * 3 + Math.floor(v * 9 + 9), 5); return SEA === 'winter' ? (d < 0.12 ? '#f0a81e' : '#ffc62e') : d < 0.12 ? '#e6e6ea' : '#ffffff'; });
  MARKS.ball = [bx, by, bz + 0.13 + pr];
  // the tee markers: big gold balls, dimpled
  seasonTee(B, small);
  var mk = small ? (SEA === 'summer' ? [[-1.62, -3.5], [1.62, -3.5]] : [[-1.62, -3.5]]) : TEEPROPS.markers;
  mk.forEach(function(p){ var zb = B.gz(p[0], p[1]), R = 0.25; sphere(B, p[0], p[1], zb + R * 0.82, R, function(u, v, w){   // a big gold ball, dimpled in rows
    var a = Math.atan2(w, u), q = Math.acos(Math.max(-1, Math.min(1, v))), di = Math.abs(((a * 7 / Math.PI) % 1 + 1) % 1 - 0.5) < 0.18 && Math.abs(((q * 7 / Math.PI) % 1 + 1) % 1 - 0.5) < 0.18;
    return SEA === 'summer' ? (di ? '#dcaa26' : '#f4cc40') : (di ? '#b8881e' : '#e0aa34'); }); });
  return;
  // the yardage stone (the first desktop's; the new one is closer in and leaves it out): a block of granite with a bronze plate, the hole drawn on it (no numbers)
  var sx = TEEPROPS.stone[0], sy = TEEPROPS.stone[1], sz = B.gz(sx, sy);
  B.solid(sx - 0.8, sy - 0.4, sz - 0.2, sx + 0.8, sy + 0.4, sz + 1.0, function(px, py, pz){ var dx = px - sx, dy = py - sy, t = pz - sz, ax = Math.abs(dx);
    var top = 0.78 - dx * dx * 0.2 + (hash(Math.floor(px * 8), 1, 4) - 0.5) * 0.04; if (ax > 0.7 || Math.abs(dy) > 0.26 || t > top) return null;
    if (dy > 0.18 && ax < 0.46 && t > 0.2 && t < 0.62){ var u = dx / 0.46, v = (t - 0.41) / 0.21; if (ax > 0.42 || Math.abs(v) > 0.82) return '#8a5a22';
      if (Math.hypot(u + 0.45, v - 0.45) < 0.2) return '#3a8a3a'; if (Math.abs(v - (-0.6 + (u + 0.6) * 0.95)) < 0.1 && u > -0.7 && u < 0.4) return '#5a9a4a'; return (u + v) * 3 % 1 < 0.5 ? '#c08a3a' : '#b47e32'; }
    var n = hash(Math.floor(px * 6), Math.floor(pz * 6), 9); return n < 0.25 ? '#8a8a86' : n > 0.85 ? '#b4b4ae' : '#9e9e98'; }, SVC);
}

/* ============================================================================ THE SEASONS
   SEA is the season the scene wears: 'summer' (golden hour, as first made), 'winter' (Winter Wonderlinks in its Christmas
   dress) or 'harvest' (Halloween and the harvest). A season is built, not filtered: its own ground, trees and props go into
   the render, snow settles on whatever faces up (snowPass reads the renderer's own depth), and only then is it graded. */
var SEA = 'summer', BULBS = [], FMTO = null;
var SXS = {
  summer:{ glowR:1, glowA:0.4, haze:'255,214,170', bush:[['#2f7d3e', '#ffffff', '#3b8f4a', '#e53935'], ['#2f7d3e', '#3b8f4a', '#25693a']] },
  winter:{ glowR:1.55, glowA:0.5, haze:'190,200,240', bush:[['#2a5a46', '#f4f8ff', '#2f6a50', '#e53935'], ['#2a5a46', '#f4f8ff', '#234a3a']] },
  harvest:{ glowR:1.6, glowA:0.62, haze:'255,150,70', bush:[['#c8641e', '#e08a2a', '#a84e18'], ['#a8482a', '#c8641e', '#7a3a1e']] } };
function SX(){ return SXS[SEA]; }
var GK = 1;   // the phone's far clubhouse is all windows, so its glows are held back
var KC = CT.KIT.clubhouse;
CT.KIT['s-winter'] = Object.assign({}, KC, { leaves:['#2c6048', '#377356', '#234e3a'], bark:'#4a382e', snow:true });
CT.KIT['s-dead'] = Object.assign({}, KC, { bark:'#4e4048' });
CT.KIT['s-h0'] = Object.assign({}, KC, { leaves:['#d8701e', '#f0962e', '#b45418'], bark:'#4a3024' });
CT.KIT['s-h1'] = Object.assign({}, KC, { leaves:['#c0442a', '#d85e34', '#9a3222'], bark:'#4a3024' });
CT.KIT['s-h2'] = Object.assign({}, KC, { leaves:['#e0a02c', '#f4bc44', '#bc7e1e'], bark:'#4a3024' });
CT.KIT['s-hp'] = Object.assign({}, KC, { leaves:['#4a5a30', '#5a6a38', '#3c4a28'], bark:'#4a3024' });
function inCorner(x, y){ return THEME && tZone(x, y) < 0; }
function clearD(x, y){ if (FMTO.f === 'p') return Math.abs(x - 14.2) < 7.6 && y < -20 && y > -42; if (x > 2 && x < 15 && y < -13) return true; if (x < -15 && x > -30.5 && y < -9 && y > -32.5) return true; return Math.abs(x - 8.4) < 5 && y > -36 && y < -20; }
function seasonTree(B, t, i){ var k = t.k, th = 'clubhouse', h = t.h, cr = t.cr, hv = hash(i, 11, 77);
  if (SEA === 'winter'){ if (k === 'broad'){ k = hv < 0.68 ? 'pine' : 'dead'; cr = k === 'pine' ? Math.min(cr, 3.3) : cr; if (k === 'pine') h *= 1.12; } th = k === 'dead' ? 's-dead' : 's-winter'; }
  if (SEA === 'harvest'){ if (k === 'broad' && hv < 0.3){ k = 'dead'; th = 's-dead'; h *= 1.1; } else th = k === 'pine' ? 's-hp' : 's-h' + (i * 2 + (hash(i, 5, 31) < 0.3 ? 1 : 0)) % 3; }
  if (SEA === 'winter' && k === 'pine' && hash(i, 3, 91) < 0.3 && Math.abs(t.x - BPIN[0]) > 4.5){ xmasTree(B, t.x, t.y, h, cr * 0.95, { plain:1 }); return; }
  BUILD[k](B, { x:t.x, y:t.y, h:h, cr:cr, th:th }, i); }

/* ------------------------------------------------------------------ the ground in each season */
function R4(cols, seed){ return ['', '', '', 0, function(c, R, h3){ var a = vn(c.ti * 0.04, c.tj * 0.04, seed), b = vn(c.ti * 0.13, c.tj * 0.13, seed + 1), n = h3(c.ti, c.tj, seed);
  return R(n < 0.012 ? cols[3] : a > 0.66 ? cols[1] : a < 0.32 ? cols[2] : b > 0.68 ? cols[1] : cols[0]); }]; }
function bands(c1, c2, w, k, fl){ return ['', '', '', 0, function(c, R, h3){ var x = wx(c), y = wy(c), b = Math.floor((x * 0.35 + y * 0.94) / w) & 1; if (fl){ var l = fl(c, h3); if (l) return R(l); } return R(b ? c1 : c2); }]; }
var LEAF = ['#e0782a', '#c8442a', '#f0b03a', '#a8481e'];
function scat(i, j, s){ return hash((hash(i, 7, s) * 1e6) | 0, (hash(j, 3, s + 5) * 1e6) | 0, s + 9); }   // hashed twice: one pass leaves the scatter in diagonal lines
function leaf(p){ return function(c){ return scat(c.ti, c.tj, 131) < p ? LEAF[(scat(c.ti, c.tj, 132) * 4) | 0] : null; }; }
function seasonMats(out){ var LG = STY && THEME !== 'clubhouse' && STY.lawn;
  if (SEA === 'winter'){
    out.rough = R4(['#e6edf8', '#f4f8ff', '#d6e1f0', '#ffffff'], 171); out.lawn = R4(['#eaf1fa', '#f6faff', '#dce6f3', '#ffffff'], 173);
    out.fair = bands('#a6d2ba', '#8ec0a6', 2.4); out.fringe = ['', '', '', 0, function(c, R){ return R('#9acca4'); }];
    out.pgreen = ['', '', '', 0, function(c, R){ var x = wx(c), y = wy(c); return R((Math.floor(x / 1.2) + Math.floor(y / 1.2)) & 1 ? '#74cc66' : '#62ba58'); }];
    out.tee = bands('#d8e8e2', '#c8dcd6', 0.9); out.bunker = ['', '', '', 0, function(c, R){ var y = wy(c), x = wx(c); return R(Math.sin(y * 5.5 + vn(x * 0.4, y * 0.4, 4) * 5) > 0.7 ? '#cbd8ea' : '#f4f8ff'); }];
    out.water = ['', '', '', 0, function(c, R, h3){ var a = vn(c.ti * 0.07, c.tj * 0.11, 9), l = Math.abs(vn(c.ti * 0.05, c.tj * 0.05, 12) - 0.5); return R(l < 0.012 ? '#ffffff' : a > 0.62 ? '#a8d8f4' : a < 0.34 ? '#5fa0d0' : '#7ebce4'); }];
    out.bank = ['#d8e2f0', '#eef4fc', '#b8c6da', 0.3];
    var pv = out.pave[4]; out.pave = ['', '', '', 0, function(c, R, h3){ return h3(c.ti >> 1, c.tj >> 1, 141) < (c.edge ? 0.7 : 0.22) ? R('#eef4fc') : pv(c, R, h3); }];
    out.mglawn = ['', '', '', 0, function(c, R, h3){ var a = vn(c.ti * 0.045, c.tj * 0.06, 66), n = h3(c.ti, c.tj, 65);
      if (LG && a + (n - 0.5) * 0.06 < 0.56) return R(a < 0.24 ? LG[2] : n < 0.08 ? LG[1] : LG[0]); return R(a > 0.72 ? '#f6faff' : n < 0.05 ? '#ffffff' : '#e4ecf8'); }];
    var rl = STY ? STY.rail : '#f4efe2'; out.rail = ['', '', '', 0, function(c, R){ return R(vn(c.ti * 0.09, c.tj * 0.09, 143) > 0.52 ? '#ffffff' : rl); }];
    if (THEME === 'clubhouse') out.stream = ['', '', '', 0, function(c, R){ return R(((c.ti * 3 + c.tj * 5) % 17) < 3 ? '#e0f4ff' : '#8cc6ea'); }];
  }
  if (SEA === 'harvest'){
    out.rough = ['', '', '', 0, function(c, R, h3){ var l = leaf(0.045)(c, h3), a = vn(c.ti * 0.04, c.tj * 0.04, 71); return R(l || (a > 0.66 ? '#8a8a3c' : a < 0.32 ? '#5c6a30' : '#707a36')); }];
    out.lawn = ['', '', '', 0, function(c, R, h3){ var l = leaf(0.035)(c, h3), a = vn(c.ti * 0.05, c.tj * 0.05, 73); return R(l || (a > 0.62 ? '#8a9440' : '#7c8a3c')); }];
    out.fair = bands('#9cbc50', '#84a644', 2.4, 0, leaf(0.008)); out.fringe = ['', '', '', 0, function(c, R){ return R('#80a046'); }];
    out.pgreen = ['', '', '', 0, function(c, R){ var x = wx(c), y = wy(c); return R((Math.floor(x / 1.2) + Math.floor(y / 1.2)) & 1 ? '#a8d460' : '#96c454'); }];
    out.tee = bands('#a2ac54', '#929e4a', 0.9);
    if (!LG) out.mglawn = out.lawn; else { var mg = out.mglawn[4], lf = leaf(0.02); out.mglawn = ['', '', '', 0, function(c, R, h3){ var l = lf(c, h3); return l ? R(l) : mg(c, R, h3); }]; }
  }
  return out; }
function seasonTeeMats(out){ var X = function(c){ return B0[0] + (c.ti + 0.5) * FMTO.teeCell; }, Y = function(c){ return B0[1] + (c.tj + 0.5) * FMTO.teeCell; };
  if (SEA === 'winter'){
    // fresh snow over the mown bands, grass showing where the golfer has walked in, and his footprints
    var snow = ['', '', '', 0, function(c, R, h3){ var x = X(c), y = Y(c), a = Math.floor((y + 50) / 0.33) & 1, n = h3(c.ti, c.tj, 81), v = vn(x * 3.6, y * 6.4, 82), d = vn(x * 8.8 + 9, y * 13.6, 88);
      var near = Math.hypot(x / 1.25, (y + 0.05) / 0.42) + (vn(x * 5, y * 7, 83) - 0.5) * 0.7;
      if (near < 0.62) return R(n < 0.3 ? '#8fc08c' : n > 0.86 ? '#dcebe4' : '#7fb27e'); if (near < 0.86) return R(n < 0.5 ? '#c6ddd2' : '#dbe8ea');
      for (var k = 0; k < STEPS.length; k++){ var s = STEPS[k], e = ell(x, y, s[0], s[1], 0.075, 0.075); if (e < 1) return R(e < 0.6 ? '#a8bcd8' : '#c0d0e6'); }
      if (n < 0.006) return R('#ffffff'); return R(d > 0.7 ? '#fbfdff' : v > 0.6 ? (a ? '#f2f7ff' : '#eaf1fb') : v < 0.34 ? '#d8e3f2' : a ? '#e9f0fa' : '#e0e9f6'); }];
    out.teeturf = snow; out.divot = snow; out.divot2 = snow;
    out.teebank = snow; out.trough = ['', '', '', 0, function(c, R, h3){ var n = h3(c.ti, c.tj, 84), m = h3(c.ti >> 1, c.tj >> 2, 85); return R(m < 0.12 ? '#8aa896' : n < 0.3 ? '#ffffff' : '#dbe5f3'); }];
  }
  if (SEA === 'harvest'){
    out.teeturf = ['', '', '', 0, function(c, R, h3){ var y = Y(c), x = X(c), a = Math.floor((y + 50) / 0.33) & 1, b = Math.floor((x + 50) / 0.33) & 1, n = h3(c.ti, c.tj, 81), l = scat(c.ti >> 1, c.tj >> 1, 133);
      if (l < 0.014 && h3(c.ti, c.tj, 134) < 0.8) return R(LEAF[(scat(c.ti >> 1, c.tj >> 1, 135) * 4) | 0]); var T4 = a ? (b ? ['#98ac4e', '#a6ba58', '#8aa046'] : ['#92a64a', '#a0b454', '#869a42']) : (b ? ['#849a44', '#92a84e', '#788c3c'] : ['#7e9440', '#8ca24a', '#728638']);
      return R(n < 0.16 ? T4[1] : n > 0.84 ? T4[2] : T4[0]); }];
    out.trough = ['', '', '', 0, function(c, R, h3){ var n = h3(c.ti, c.tj, 84), m = h3(c.ti >> 1, c.tj >> 2, 85); return R(n > 0.93 ? LEAF[(m * 4) | 0] : m < 0.3 ? '#8a8440' : m > 0.8 ? '#6c6a32' : '#7a783a'); }];
    out.divot2 = ['', '', '', 0, function(c, R, h3){ return R(h3(c.ti, c.tj, 87) < 0.5 ? '#8a8a44' : '#7a7a3a'); }];
  }
  return out; }
var STEPS = []; (function(){ for (var k = 0; k < 16; k++) STEPS.push([0.62 + k * 0.23 + (k & 1) * 0.02, 0.35 - k * 0.145 + (k & 1 ? 0.085 : -0.085)]); })();

/* ------------------------------------------------------------------ the props */
var BC = ['#ff4d5a', '#ffd24d', '#4dd27a', '#5fc0ff', '#ff9a3a'];   // the winter home's own bulb colours (WL_BULB_COL)
function bulb(x, y, z, col){ if (XF){ x = XF[0] + x * XF[3]; y = XF[1] + y * XF[3]; z = XF[2] + z * XF[3]; } BULBS.push([x, y, z, col]); }
/* a decorated tree: five skirts of needles, snow along each skirt's edge, a garland of bulbs wound round it, a gold star */
function xmasTree(B, x, y, H, R, o){ o = o || {}; var zb = B.gz(x, y), T = 5, lv = ['#2f8a4a', '#28763f', '#38995a'], tr = 0.09;
  function rad(h){ var q = (h - tr) / (1 - tr), tier = q * T, f = tier - Math.floor(tier); return R * (1 - q) * (0.7 + 0.42 * (1 - f)) + R * 0.03; }
  var sc = H / 10;
  B.solid(x - R * 1.15, y - R * 1.15, zb - 0.02, x + R * 1.15, y + R * 1.15, zb + H * 1.02, function(px, py, pz){ var dx = px - x, dy = py - y, rr = Math.hypot(dx, dy), h = (pz - zb) / H; if (h < 0 || h > 1) return null;
    if (h < tr) return rr < R * 0.14 ? '#6a4426' : null; var an = Math.atan2(dy, dx), rr2 = rad(h) * (0.94 + 0.06 * Math.sin(an * 11 + h * 40)); if (rr > rr2) return null;
    var q = (h - tr) / (1 - tr) * T, f = q - Math.floor(q); if (f < 0.2 && rr > rr2 * 0.82 && hash(Math.floor(an * 7), Math.floor(q), 6) < 0.75) return '#f4f8ff';
    var n = hash(Math.floor(px * 5 / sc), Math.floor(pz * 5 / sc) * 7 + Math.floor(py * 5 / sc), 9); return n < 0.22 ? lv[1] : n > 0.8 ? lv[2] : lv[0]; }, SVC);
  if (!o.plain){ var sr = R * 0.24, sz = zb + H * 1.03; B.solid(x - sr, y - sr * 0.4, sz - sr, x + sr, y + sr * 0.4, sz + sr, function(px, py, pz){ var u = px - x, v = pz - sz, r = Math.hypot(u, v), a = Math.atan2(v, u) - Math.PI / 2, m = Math.cos(((a * 5 / 2) % Math.PI + Math.PI) % Math.PI - Math.PI / 2 + Math.PI / 2); return r < sr * (0.42 + 0.58 * Math.pow(Math.abs(Math.cos(a * 2.5)), 1.6)) ? '#ffe27a' : null; }, SVC); glow(x, y, sz, 'star', o.near ? 0.8 : 0.7, '255,226,130'); }
  var N = o.near ? 40 : 18; for (var k = 0; k < N; k++){ var h2 = tr + 0.05 + (k + 0.5) / N * (0.94 - tr), an2 = (k * 2.399) % (Math.PI * 2); if (Math.sin(an2) < -0.05) an2 = -an2; var r3 = rad(h2) * 1.02; bulb(x + Math.cos(an2) * r3, y + Math.sin(an2) * r3 + 0.02, zb + H * h2, BC[k % 5]); }
  glow(x, y + R, zb + H * 0.35, 'tree', o.near ? 1.4 : 0.6, '255,190,100'); }
function gift(B, x, y, w, d, h, c1, c2, rib){ var zb = B.gz(x, y);
  B.solid(x - w / 2 - 0.02, y - d / 2 - 0.02, zb, x + w / 2 + 0.02, y + d / 2 + 0.02, zb + h * 1.5, function(px, py, pz){ var dx = px - x, dy = py - y, t = pz - zb, ax = Math.abs(dx), ay = Math.abs(dy);
    if (t < h){ var lid = t > h * 0.76, e = lid ? 0.02 : 0; if (ax > w / 2 + e || ay > d / 2 + e) return null; if (ax < w * 0.09 || ay < d * 0.09) return rib; return lid ? c1 : ((Math.floor((dx + dy + t) / (w * 0.13)) & 3) === 0 ? c2 : c1); }
    var u = (ax - w * 0.17) / (w * 0.17), v = (t - h * 1.17) / (h * 0.17); if (ay < d * 0.1 && u * u + v * v < 1 && u * u + v * v > 0.12) return rib; if (ax < w * 0.07 && ay < d * 0.1 && t < h * 1.25) return rib; return null; }, SVC); }
/* a jack-o'-lantern: ribbed, a crooked stem, a cut face lit from inside */
function jack(B, x, y, r, face){ var zb = B.gz(x, y), H = r * 0.82, zc = zb + H * 0.94;
  B.solid(x - r * 1.05, y - r * 1.05, zb - 0.01, x + r * 1.05, y + r * 1.05, zb + r * 2.3, function(px, py, pz){ var dx = px - x, dy = py - y, dz = pz - zc, an = Math.atan2(dy, dx);
    if (dz > H * 0.8 && Math.hypot(dx - (dz - H) * 0.25, dy) < r * 0.11 && dz < H * 1.42) return dz > H * 1.3 ? '#6e7a34' : '#50602a';
    var rb = 1 - 0.07 * Math.pow(Math.abs(Math.cos(an * 5)), 6), d = Math.hypot(dx / (r * rb), dy / (r * 0.94 * rb), dz / H); if (d > 1) return null;
    if (face && dy > 0){ var u = dx / r, v = dz / H, e = Math.abs(Math.abs(u) - 0.34); var cut = (v > 0.08 && v < 0.5 && e < 0.2 * (0.5 - v) / 0.42) || (Math.abs(u) < 0.09 * (0.1 - v) / 0.18 && v < 0.1 && v > -0.08);
      var my = -0.42 + u * u * 0.62; if (Math.abs(u) < 0.64 && Math.abs(v - my) < 0.16 * (1 - u * u * 1.4) && !(Math.abs(Math.abs(u) - 0.22) < 0.07 && v > my) && !(Math.abs(u) < 0.07 && v < my)) cut = true; if (cut) return d > 0.9 ? (v < -0.1 ? '#ffcf4a' : '#ffe27a') : '#ffd860'; }
    var rib = Math.abs(Math.cos(an * 5)); return rib > 0.94 ? '#b4501a' : dz > H * 0.35 ? '#f08a2c' : rib > 0.6 ? '#dc6c1e' : '#e87a22'; }, SVC);
  if (face) glow(x, y + r, zc, 'jack', face === 2 ? 4.5 : 1.3, '255,170,60'); }
function balls(B, x, y, s){ var zb = B.gz(x, y);   // summer's: a wire basket of practice balls
  B.solid(x - 0.4 * s, y - 0.4 * s, zb, x + 0.4 * s, y + 0.4 * s, zb + 0.95 * s, function(px, py, pz){ var dx = (px - x) / s, dy = (py - y) / s, t = (pz - zb) / s, r = Math.hypot(dx, dy), R = 0.27 + t * 0.12, an = Math.atan2(dy, dx);
    if (t < 0.42){ if (r < R && r > R - 0.035) return Math.abs((an * 9 / Math.PI + 30) % 1 - 0.5) < 0.2 || t > 0.37 || t < 0.05 || Math.abs(t - 0.2) < 0.02 ? '#2f5d3a' : (r < R - 0.02 ? '#f2f2ee' : null); if (r < R - 0.035) return t < 0.36 ? '#e6e6e2' : null; return null; }
    if (t < 0.62 && Math.hypot(dx, dy) < 0.32){ var g = 0.13, gx = Math.round(dx / g) * g, gy = Math.round(dy / g) * g, hh = 0.42 + 0.1 * (1 - Math.hypot(gx, gy) / 0.32); if (Math.hypot(gx, gy) < 0.27 && Math.hypot(dx - gx, dy - gy, t - hh) < 0.068) return hash(gx * 20 | 0, gy * 20 | 0, 3) < 0.2 ? '#ffd84a' : '#ffffff'; }
    if (Math.abs(Math.hypot(dx, t - 0.42) - 0.38) < 0.022 && Math.abs(dy) < 0.025 && t > 0.42) return '#2f5d3a'; return null; }, SVC); }
// a snowman golfer: a club cap, coal eyes, a carrot, a red scarf, a putter
function snowGolfer(B, x, y, H){ var zb = B.gz(x, y), a = H * 0.25, b = H * 0.19, c = H * 0.145;
  B.solid(x - a * 1.3, y - a * 1.2, zb - 0.02, x + a * 1.9, y + a * 1.2, zb + H * 1.1, function(px, py, pz){ var dx = px - x, dy = py - y, t = pz - zb, z1 = a * 0.86, z2 = a * 1.62 + b * 0.8, z3 = z2 + b * 0.86 + c * 0.72;
    var hd = Math.hypot(dx, dy, t - z3); if (t > z3 + c * 0.38 && Math.hypot(dx, dy, t - z3 - c * 0.2) < c * 1.02) return '#d8343a'; if (Math.abs(t - z3 - c * 0.4) < c * 0.1 && dy > 0 && Math.hypot(dx, dy * 0.62) < c * 1.05) return '#a8242a';
    if (hd < c){ if (dy > c * 0.6 && Math.abs(t - z3 - c * 0.12) < c * 0.13 && Math.abs(Math.abs(dx) - c * 0.36) < c * 0.13) return '#20242e'; return '#f6faff'; }
    if (dy > 0 && dy < c * 1.7 && Math.hypot(dx, t - z3 + c * 0.2) < c * 0.17 * (1.8 - dy / c)) return '#f08a2c';
    if (Math.abs(t - z3 + c * 0.92) < c * 0.24 && Math.hypot(dx, dy) < c * 1.02) return Math.floor(Math.atan2(dy, dx) * 4) & 1 ? '#3a78c8' : '#f4f8ff';
    if (Math.hypot(dx, dy, t - z2) < b){ if (dy > b * 0.8 && Math.abs(dx) < b * 0.13 && Math.abs(((t - z2) / b * 2.2) % 1) < 0.34) return '#20242e'; return '#f2f7ff'; } if (Math.hypot(dx, dy, (t - z1) * 1.04) < a) return '#eef4fd';
    var g = dx - a * 1.15 - (z2 - t) * 0.18; if (Math.abs(g) < 0.022 && Math.abs(dy) < 0.022 && t < z2) return t > z2 - 0.18 ? '#20242e' : '#c8d0dc'; if (t < 0.075 && g > -0.02 && g < 0.2 && Math.abs(dy) < 0.05) return '#e0aa34';
    if (Math.abs(t - z2 - (dx - b * 0.7) * 0.06) < 0.02 && dx > b * 0.7 && dx < a * 1.2 && Math.abs(dy) < 0.024) return '#5a3c28'; return null; }, SVC); }
function bale(B, x, y, w, d, h){ var zb = B.gz(x, y); B.solid(x - w / 2, y - d / 2, zb - 0.02, x + w / 2, y + d / 2, zb + h, function(px, py, pz){ if (Math.abs(Math.abs(px - x) - w * 0.25) < 0.025) return '#8a5a2a'; var n = hash(Math.floor(px * 34), Math.floor(pz * 60) + Math.floor(py * 30) * 7, 1); return n < 0.25 ? '#c0963e' : n > 0.85 ? '#eccc70' : '#dcb452'; }, SVC); }
function stoneAt(B, sx, sy, k){ var sz = B.gz(sx, sy); B.solid(sx - 0.8, sy - 0.4, sz - 0.1, sx + 0.8, sy + 0.4, sz + 1, function(px, py, pz){ var dx = px - sx, dy = py - sy, t = pz - sz, ax = Math.abs(dx), top = 0.78 - dx * dx * 0.2 + (hash(Math.floor(px * 8), 1, 4) - 0.5) * 0.04; if (ax > 0.62 || Math.abs(dy) > 0.24 || t > top) return null;
    if (dy > 0.17 && ax < 0.42 && t > 0.2 && t < 0.62){ var u = dx / 0.42, v = (t - 0.41) / 0.21; if (ax > 0.385 || Math.abs(v) > 0.82) return '#8a5a22'; if (Math.hypot(u + 0.45, v - 0.45) < 0.2) return '#3a8a3a'; if (Math.abs(v - (-0.6 + (u + 0.6) * 0.95)) < 0.1 && u > -0.7 && u < 0.4) return '#5a9a4a'; return '#c08a3a'; }
    var n = hash(Math.floor(px * 6), Math.floor(pz * 6), 9); return n < 0.25 ? '#8a8a86' : n > 0.85 ? '#b4b4ae' : '#9e9e98'; }, SVC); }
/* what stands on the tee itself, in the gap the page leaves beside the golfer */
function seasonTee(B, small){
  if (SEA === 'winter'){ if (small){ xmasTree(B, 1.29, -3.52, 0.92, 0.34, { near:1 }); gift(B, 0.99, -3.2, 0.21, 0.19, 0.17, '#d8343a', '#c42a32', '#ffd27a'); gift(B, 1.52, -3.24, 0.24, 0.2, 0.2, '#3a78c8', '#3068b4', '#f4f8ff'); gift(B, 1.25, -3.06, 0.17, 0.16, 0.12, '#2f8a4a', '#28763f', '#ffffff'); }
    else { xmasTree(B, -2.3, -0.7, 2.7, 0.78, { near:1 }); gift(B, -3.1, -0.3, 0.5, 0.42, 0.42, '#d8343a', '#c42a32', '#ffd27a'); gift(B, -1.72, -0.34, 0.4, 0.36, 0.3, '#3a78c8', '#3068b4', '#f4f8ff'); gift(B, -2.36, -0.04, 0.38, 0.34, 0.24, '#2f8a4a', '#28763f', '#ffffff'); gift(B, -3.7, -0.12, 0.3, 0.28, 0.22, '#f0f4fc', '#e0e8f6', '#d8343a');
      teeCart(B, -5.15, -0.5); snowGolfer(B, 4.5, -0.3, 1.4); gift(B, 5.7, -0.2, 0.42, 0.38, 0.34, '#d8343a', '#c42a32', '#f4f8ff'); gift(B, 6.15, -0.05, 0.3, 0.28, 0.22, '#2f8a4a', '#28763f', '#ffd27a'); xmasTree(B, 7.9, -0.5, 2.0, 0.6, { near:1 }); xmasTree(B, -8.5, -0.5, 2.3, 0.68, { near:1 }); } }
  if (SEA === 'harvest'){ if (small){ jack(B, 1.27, -3.1, 0.27, 2); jack(B, 1.6, -2.8, 0.16, 0); jack(B, 0.97, -2.85, 0.13, 0); }
    else { jack(B, -2.4, -0.55, 0.66, 2); jack(B, -1.55, -0.35, 0.32, 1); jack(B, -3.3, -0.2, 0.36, 1); jack(B, -3.9, -0.05, 0.22, 0); teeCart(B, -5.2, -0.5); bale(B, 4.6, -0.62, 1.1, 0.62, 0.56); jack(B, 4.2, 0.0, 0.26, 0); jack(B, 5.0, -0.1, 0.34, 1); jack(B, 6.1, -0.2, 0.2, 0); bale(B, 7.9, -0.5, 1.2, 0.62, 0.56); jack(B, 7.9, -0.1, 0.42, 1); bale(B, -8.6, -0.5, 1.2, 0.62, 0.56); jack(B, -8.2, 0, 0.36, 1); } }
  if (SEA === 'summer' && !small){ balls(B, -1.95, -0.5, 1.15); stoneAt(B, -3.2, -0.75, 1); teeCart(B, -5.1, -0.5); planter(B, 4.5, -0.55, 1.2); planter(B, 7.9, -0.5, 1.4); planter(B, -8.4, -0.5, 1.4); balls(B, 5.7, -0.25, 0.8); } }
/* a golf cart up close: round wheels with white hubs, a cream body with a green stripe, a bench seat, a raked windscreen, a striped roof on thin posts, a bag strapped on behind */
function teeCart(B, x, y){ var k = 0.52, zb = B.gz(x, y); B.solid(x - 2.35 * k, y - 0.95 * k, zb - 0.02, x + 2.2 * k, y + 1.0 * k, zb + 3.75 * k, function(px, py, pz){ var dx = (px - x) / k, dy = (py - y) / k, t = (pz - zb) / k, ay = Math.abs(dy);
    if (ay > 0.92) return null;
    for (var w = -1; w <= 1; w += 2){ var r = Math.hypot(dx - w * 1.22, t - 0.42); if (r < 0.42 && ay > 0.6 && ay < 0.92) return r < 0.1 ? '#8a8f98' : r < 0.24 ? '#f0f0ea' : '#24262c'; if (r < 0.52 && ay > 0.55) return null; }
    // the roof, its edge striped, and four posts
    if (t > 3.3 && t < 3.52) return dx > -1.5 && dx < 1.55 ? (dy > 0.8 ? (Math.floor((dx + 9) * 2.6) & 1 ? '#2f6b3e' : '#f8f5ee') : '#f8f5ee') : null;
    if (t > 1.0 && t <= 3.3){ if (ay > 0.76 && ay < 0.86 && (Math.abs(dx + 1.34) < 0.05 || Math.abs(dx - 1.62 + (t - 1.1) * 0.12) < 0.05)) return '#d8dce4'; if (Math.abs(dx - 1.62 + (t - 1.1) * 0.12) < 0.035 && t > 1.5 && ay < 0.76 && (ay > 0.7 || t > 3.1 || t < 1.6)) return '#b8d8ea'; }
    // the bag behind, its clubs standing out of it
    if (dx < -1.62 && dx > -2.24){ var rb = Math.hypot(dx + 1.92, dy - 0.3); if (t > 0.62 && t < 2.1 && rb < 0.3) return t > 1.96 ? '#e8b83a' : t > 1.2 && t < 1.32 ? '#f4f4f0' : '#c8343a'; for (var c = 0; c < 3; c++){ var cx = -2.08 + c * 0.16, hh = 2.62 + (c & 1) * 0.2; if (Math.hypot(dx - cx, dy - 0.3) < 0.035 && t >= 2.1 && t < hh) return '#c8d0dc'; if (Math.hypot(dx - cx, dy - 0.3, t - hh) < 0.12) return ['#ffd23f', '#2f86d8', '#f4f4f0'][c]; } return null; }
    // body: a low sill, a sloped nose, the seat box, the bench and its back
    if (t > 0.36 && t < 0.62 && dx > -1.7 && dx < 1.86) return dy > 0.7 && t > 0.44 && t < 0.54 ? '#2f6b3e' : '#ece7da';
    if (dx > 1.0 && dx < 1.86 && t >= 0.62 && t < 1.36 - (dx - 1.0) * 0.34) return dy > 0.7 && Math.abs(dx - 1.62) < 0.1 && Math.abs(t - 0.88) < 0.08 ? '#ffe27a' : '#f8f5ee';
    if (dx < 0.12 && dx > -1.62 && t >= 0.62 && t < 1.16) return dy > 0.8 && t > 0.98 ? '#2f6b3e' : '#f8f5ee';
    if (dx < 0.2 && dx > -0.9 && t >= 1.16 && t < 1.38) return '#c89a5a'; if (dx < -0.78 - (t - 1.38) * 0.14 && dx > -1.04 - (t - 1.38) * 0.14 && t >= 1.38 && t < 2.2) return '#d8aa68';
    if (Math.hypot(dx - 0.86, (t - 1.72) * 0.8) < 0.24 && Math.hypot(dx - 0.86, (t - 1.72) * 0.8) > 0.15 && Math.abs(dy - 0.3) < 0.3) return '#2a2a30'; return null; }, SVC); }
function planter(B, x, y, w){ var zb = B.gz(x, y), F = ['#ff6b8a', '#ffd23f', '#ffffff', '#b06ae0', '#ff8a3c']; B.solid(x - w / 2 - 0.1, y - 0.32, zb - 0.02, x + w / 2 + 0.1, y + 0.32, zb + 0.85, function(px, py, pz){ var dx = px - x, dy = py - y, t = pz - zb; if (t < 0.34) return Math.abs(dx) < w / 2 && Math.abs(dy) < 0.24 ? (Math.floor(t / 0.115) & 1 ? '#8a5a34' : '#7a4c2a') : null;
    var a = Math.round(dx / 0.17), b = Math.round(dy / 0.17), hh = 0.44 + hash(a + 20, b + 9, 4) * 0.2; if (Math.abs(a * 0.17) > w / 2 || Math.abs(b) > 1) return null; if (Math.hypot(dx - a * 0.17, dy - b * 0.17, t - hh) < 0.085) return Math.hypot(dx - a * 0.17, dy - b * 0.17 - 0.06, t - hh - 0.03) < 0.045 ? '#fff0a0' : F[(hash(a + 7, b + 3, 6) * 5) | 0]; return t < hh - 0.04 && hash(px * 26 | 0, (py * 26 | 0) + (pz * 26 | 0) * 7, 2) < 0.7 ? (hash(a, b, 8) < 0.5 ? '#3f8f46' : '#2f7d3e') : null; }, SVC); }
function seasonHole(B, vis){ var p = FMTO.f === 'p';
  if (WIDE){ if (SEA === 'winter'){ xmasTree(B, 6.6, -30, 5.6, 1.9); xmasTree(B, 28.6, -26, 7, 2.2); xmasTree(B, -46.8, -9, 8, 2.6); BUILD.snowman(B, { x:-19.8, y:-21, w:3, d:3, h:5.5 }, 0); BUILD.snowman(B, { x:-56.4, y:-8, w:3, d:3, h:5.5 }, 0); BUILD.snowman(B, { x:51, y:-0.4, w:3, d:3, h:5.5 }, 0); }
    if (SEA === 'harvest'){ BUILD.cornfield(B, { x:-28.6, y:1.4, w:11, d:6 }, 2); BUILD.scarecrow(B, { x:-21.4, y:-1.6, w:3, d:2, h:7 }, 0); BUILD.hay(B, { x:-19.4, y:-20.4 }, 0); BUILD.hay(B, { x:-41, y:-8.6 }, 1); BUILD.hay(B, { x:8.6, y:-5 }, 2); BUILD.hay(B, { x:52.6, y:-1 }, 0); BUILD.cornfield(B, { x:-60, y:3, w:9, d:6 }, 1);
      [[-19.4, 2.4, 1, 1], [-17.4, 3.4, 0.7, 0], [-22.6, -20, 0.8, 0], [7.6, -2.2, 0.9, 1], [10.6, -1.4, 0.7, 0], [-9, 9.4, 0.8, 1], [-36.4, -12.6, 0.8, 1], [-49, -9, 1, 1], [55, 1.4, 0.9, 1], [9.8, -24.6, 0.7, 1], [24.6, -24, 0.7, 1]].forEach(function(q){ jack(B, q[0], q[1], q[2], q[3]); }); }
    return; }
  if (SEA === 'winter'){ if (p) xmasTree(B, 4.4, HOLE.far + 9.2, 8.6, 2.6); else xmasTree(B, -9.6, HOLE.far + 4.4, 7.4, 2.3);
    if (p) BUILD.snowman(B, { x:4.6, y:-6, w:3, d:3, h:5.5 }, 0); else BUILD.snowman(B, { x:-26.4, y:-13.6, w:3, d:3, h:5.5 }, 0); }
  if (SEA === 'harvest'){ [[-17.6, 2.2, 1.0, 1], [-15.6, 3.6, 0.75, 0], [-19.4, 3.8, 0.8, 1], [p ? -9.2 : -24.6, p ? -13 : -13.4, 0.8, 0], [7.6, -4.4, 0.9, 1], [9.4, -3.2, 0.7, 0], [-3, 9.6, 0.8, 1]].forEach(function(q){ if (vis(q[0], 1)) jack(B, q[0], q[1], q[2], q[3]); });
    BUILD.hay(B, { x:-20.4, y:0.8 }, 0); BUILD.hay(B, { x:-12.6, y:-15.2 }, 1); BUILD.scarecrow(B, { x:FMTO.f === 'p' ? -13.4 : -20.4, y:FMTO.f === 'p' ? -9.6 : -11.4, w:3, d:2, h:7 }, 0); if (vis(-28)) BUILD.cornfield(B, { x:-25.4, y:6.6, w:9, d:6 }, 2); BUILD.hay(B, { x:8.2, y:-7 }, 2); } }
function eaves(B){ var C = CLUB; for (var i = 0; i < 26; i++) bulb(C.x0 - 0.4 + i * (C.x1 - C.x0 + 0.8) / 25, C.y1 + 1.0, C.wh - 0.1, BC[i % 5]);
  [-1, 1].forEach(function(s){ for (var k = 0; k < 11; k++) bulb(s * (WING.x0 + 0.3 + k * (WING.x1 - WING.x0) / 10), WING.y1 + 0.9, WING.wh - 0.1, BC[k % 5]); });
  for (var j = 0; j < 14; j++) bulb(-4.4 + j * 8.8 / 13, C.y1 + 2.7, 4.4, BC[(j + 2) % 5]); }

/* the mini golf corner, in the player's world */
function teeCorner(B, vis){ var p = FMTO.f === 'p', club = THEME === 'clubhouse';
  if (vis(WMILL[0], 4)) windmillTower(B);
  if (!p && vis(CASTLE[0], 4)) slot(B, STY.slots[0], CASTLE[0], CASTLE[1], 0);
  if (!(p && club) && vis(LHOUSE[0], 4)){ if (club) lighthouse(B); else slot(B, p && THEME === 'dino' ? { k:'longneck', s:0.82 } : STY.slots[p && THEME === 'candy' ? 0 : 1], LHOUSE[0], LHOUSE[1], 1); }
  if (vis(ARCH[0], 3)) arch(B);
  if (THEME === 'neon'){ var h = hub(); glow(h[0], h[1] + 2, h[2], 'neon', 2.6, '255,70,220'); if (!p) glow(CASTLE[0], CASTLE[1] + 3, 4, 'neon', 3, '60,220,255'); glow(LHOUSE[0], LHOUSE[1] + 3, 7, 'neon', 2.6, '255,70,220'); glow(22.6, 2.4, 1.6, 'neon', 1.8, '255,70,220'); }
  MG.forEach(function(h, k){ if (k !== 0 && k !== 3 && h.cup[0] < 60 && vis(h.cup[0], 1)) miniPin(B, h.cup[0], h.cup[1], STY.flag); });
  if (STY.bump && STY.bump.length && !club) [[16.8, 3.0], [22.6, -4.6], [25.6, -9.6], [33.4, 2], [22.6, 0.6]].forEach(function(q, k){ if (vis(q[0], 1)) bumper(B, q[0], q[1], 0.62, STY.bump[k % STY.bump.length]); });
  var tr = p ? (THEME === 'candy' ? [[22.4, -8.4, 6.4]] : THEME === 'dino' ? [[14.6, -9.6, 6.2], [23.2, -7.4, 6.6]] : []) : club ? [[36.4, -11, 7.4], [42.6, 3.4, 7], [44.6, -13.4, 7.6]] : WIDE ? [[36.4, -11, 7.4], [43, 3.6, 6.8], [33.2, 8, 6], [44.6, -13.4, 7]] : [[35.4, -8.4, 7.6], [28, -16.2, 6.6], [33.2, 7, 6], [20.2, -12.6, 6]];
  tr.forEach(function(q, j){ if (!vis(q[0], 3) || (THEME === 'dino' && j === 1 && !p) || (THEME === 'neon' && j > 1)) return; if (club){ seasonTree(B, { k:j ? 'pine' : 'broad', x:q[0], y:q[1], h:q[2], cr:2.8 }, 40 + j); return; }
    var k = STY.trees[j % STY.trees.length]; if (!BUILD[k]) k = 'broad'; try{ BUILD[k](B, { x:q[0], y:q[1], h:q[2], cr:2.5, th:THEME }, j); }catch(e){} });
  if (SEA === 'winter'){ [[21.2, 4.4], [15.4, 6.2]].forEach(function(a, i){ if (vis(a[0], 1)) for (var k = 0; k < 9; k++) bulb(a[0], a[1] - k * 1.15 + 0.1, 1.0, BC[(k + i) % 5]); }); }
  if (SEA === 'harvest') [[19.8, 6.4, 0.8, 1], [26.4, 5.6, 0.7, 0], [30.2, -6.2, 0.8, 1], [14.2, 7.2, 0.6, 1]].forEach(function(q){ if (vis(q[0], 1)) jack(B, q[0], q[1], q[2], q[3]); }); }

/* ------------------------------------------------------------------ snow settles on what faces up
   Every pixel of the render has a depth, and with the camera's angle that is its place in the world. Where the surface under a
   pixel runs level (its height hardly changes as the picture climbs) it faces the sky, so snow lies on it: roofs, tree
   crowns, castle walls, a ship's deck, whatever a world puts there. The ground is painted snow already and is left alone. */
function snowPass(cv, r, lift){ var W = cv.width, Hh = cv.height, ctx = cv.getContext('2d'), img = ctx.getImageData(0, 0, W, Hh), d = img.data, src = new Uint8ClampedArray(d), A = r.ART, se = r.se, ce = r.ce, oy = r.raw.oy, ZW = r.ZW, Z = r.Z, n = 3;
  var zOf = function(x, row){ var q = Z[row * ZW + x]; return q > -1e8 ? q * se - (row - oy) * A * ce : -1e9; }, yOf = function(x, row){ return Z[row * ZW + x] * ce + (row - oy) * A * se; };
  for (var y = 0; y < Hh; y++) for (var x = 0; x < W; x++){ var i = (y * W + x) * 4; if (!d[i + 3]) continue; var row = y + r.zy0, z = zOf(x, row); if (z < -1e8) continue; var yy = yOf(x, row), xx = r.b[0] + (x + 0.5) * A;
    if (z - r.zAt(xx, yy) < lift) continue;
    var up = -1; for (var s = -1; s <= 1; s += 2){ var rw = row + s * n; if (rw < 0 || rw >= Hh + r.zy0) continue; var z2 = zOf(x, rw); if (z2 < -1e8) continue; var y2 = yOf(x, rw), dy = Math.abs(y2 - yy), dz = Math.abs(z2 - z); if (dy > 14 * A / se || dz > 14 * A / ce) continue; var u = dy / Math.hypot(dy, dz); if (u > up) up = u; }
    if (up < 0 || (lift < 0.2 && src[i] > src[i + 2] + 60 && up < 0.93) || (src[i + 1] > src[i] + 22 && src[i + 1] > src[i + 2] + 12 && lift < 0.2)) continue; var g = (vn(x * 0.16, y * 0.22, 5) - 0.5) * 0.36; if (up + g < 0.74) continue;
    var L = (src[i] * 0.3 + src[i + 1] * 0.59 + src[i + 2] * 0.11) / 255; if (lift < 0.2 && L > 0.72 && Math.abs(src[i] - src[i + 2]) < 24) continue; var k = up + g < 0.8 ? 0.55 : 0.92, sh = 0.84 + Math.min(0.16, L * 0.3);
    d[i] += (244 * sh - d[i]) * k; d[i + 1] += (249 * sh - d[i + 1]) * k; d[i + 2] += (255 * Math.min(1, sh + 0.05) - d[i + 2]) * k; }
  ctx.putImageData(img, 0, 0); }

/* ------------------------------------------------------------------ the light of each season */
var NG = {
  winter:{ lo:[16, 20, 62], hi:[200, 214, 252], tint:[0.70, 0.79, 1.04], mix:0.5, gam:1.35, far:[142, 146, 206], hz:0.34, sun:[0.3, 0.1, 0.10] },
  harvest:{ lo:[38, 16, 54], hi:[255, 206, 140], tint:[1.02, 0.86, 0.68], mix:0.3, gam:1.12, far:[214, 104, 66], hz:0.4, sun:[0.44, 0.2, 0.14] } };
function gradeNight(cv, rowFar, rowNear){ var G = NG[SEA], ctx = cv.getContext('2d'), W = cv.width, Hh = cv.height, img = ctx.getImageData(0, 0, W, Hh), d = img.data;
  for (var y = 0; y < Hh; y++){ var far = Math.max(0, Math.min(1, (rowNear - y) / (rowNear - rowFar))), hz = Math.pow(far, 2.6) * G.hz;
    for (var x = 0; x < W; x++){ var i = (y * W + x) * 4; if (!d[i + 3]) continue; var r = d[i], g = d[i + 1], b = d[i + 2], L = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
      // what is lit from inside (window panes, lanterns, neon) keeps its own colour
      var mx = Math.max(r, g, b), mn = Math.min(r, g, b), lit = (r > 226 && g > 160 && g < 236 && b < 190 && r - b > 62) || (mx > 236 && mn < 90 && mx - mn > 170 && (THEME === 'neon' || r > 236 && g > 60)), red = !lit && r > 165 && g < 100 && b < 95 && r - g > 95;
      var t = Math.pow(L, G.gam), nr = G.lo[0] + (G.hi[0] - G.lo[0]) * t, ng = G.lo[1] + (G.hi[1] - G.lo[1]) * t, nb = G.lo[2] + (G.hi[2] - G.lo[2]) * t, sat = (mx - mn) / (mx + 1), m = G.mix * (1 - 0.6 * sat), tk = 0.6 * sat;
      var r2 = nr * m + r * (G.tint[0] + (0.96 - G.tint[0]) * tk) * (1 - m), g2 = ng * m + g * (G.tint[1] + (0.96 - G.tint[1]) * tk) * (1 - m), b2 = nb * m + b * (G.tint[2] + (1 - G.tint[2]) * tk) * (1 - m);
      var sn = Math.max(0, 1 - Math.hypot(x / W - G.sun[0], y / Hh - G.sun[1]) / 0.9) * G.sun[2]; r2 += (G.hi[0] - r2) * sn; g2 += (G.hi[1] - g2) * sn; b2 += (G.hi[2] - b2) * sn;
      r2 += (G.far[0] - r2) * hz; g2 += (G.far[1] - g2) * hz; b2 += (G.far[2] - b2) * hz;
      if (red){ r2 = r2 * 0.35 + r * 0.68; g2 = g2 * 0.35 + g * 0.5; b2 = b2 * 0.35 + b * 0.6; }
      if (lit){ r2 = r2 * 0.15 + r * 0.87; g2 = g2 * 0.15 + g * 0.85; b2 = b2 * 0.15 + b * 0.8; }
      var vx = x / W - 0.5, vg = 1 - Math.min(0.2, vx * vx * 0.5 + Math.max(0, y / Hh - 0.8) * 0.3); d[i] = Math.min(255, r2 * vg); d[i + 1] = Math.min(255, g2 * vg); d[i + 2] = Math.min(255, b2 * vg); } }
  ctx.putImageData(img, 0, 0); }
var NS = {
  winter:{ stops:[[0, [8, 13, 42]], [0.3, [16, 28, 76]], [0.56, [38, 56, 122]], [0.76, [84, 90, 162]], [0.9, [150, 138, 200]], [1, [214, 200, 236]]], cloud:[[176, 184, 226], [118, 130, 188], [84, 98, 158], [62, 76, 134]], ridge:[[168, 180, 220], [138, 152, 200]], stars:1, moon:['#ffffff', '#e6eefc', '#c4d2ea', '#9fb0d0', '#d4e0f4', '#b0c0dc'], halo:[180, 205, 255] },
  harvest:{ stops:[[0, [30, 14, 52]], [0.3, [62, 26, 84]], [0.56, [124, 44, 88]], [0.76, [200, 80, 66]], [0.9, [244, 138, 62]], [1, [255, 186, 96]]], cloud:[[238, 128, 76], [156, 62, 92], [104, 40, 92], [72, 30, 80]], ridge:[[120, 48, 70], [96, 38, 64]], stars:0.5, moon:['#fff2c8', '#ffe0a0', '#ffcc80', '#f0b060', '#ffe8b8', '#eebc70'], halo:[255, 190, 100], bats:1 } };
function nightSky(W, Hh, horizon, cell, seed, o){ var N = NS[SEA], c = document.createElement('canvas'); c.width = W; c.height = Hh; var x2 = c.getContext('2d'), hx = function(q){ return 'rgb(' + q.map(Math.round).join(',') + ')'; }, px = function(cx, cy, col){ x2.fillStyle = col; x2.fillRect(cx * cell, cy * cell, cell, cell); };
  function at(t){ for (var i = 0; i + 1 < N.stops.length; i++){ var a = N.stops[i], b = N.stops[i + 1]; if (t <= b[0]){ var u = (t - a[0]) / (b[0] - a[0]); return [0, 1, 2].map(function(k){ return a[1][k] + (b[1][k] - a[1][k]) * u; }); } } return N.stops[N.stops.length - 1][1]; }
  var M = o[SEA].moon, BN = 26, img = x2.createImageData(W, Hh), d = img.data;
  for (var y = 0; y < Hh; y++) for (var x = 0; x < W; x++){ var cx = Math.floor(x / cell), cy = Math.floor(y / cell), t = Math.min(1, cy * cell / horizon) * BN, b0 = Math.floor(t), th = (BAYER[cy & 3][cx & 3] + 0.5) / 16, col = at(Math.min(1, (t - b0 > th ? b0 + 1 : b0) / BN));
    var md = Math.hypot(cx * cell - M[0], cy * cell - M[1]) / M[2], q = Math.max(0, Math.round(Math.exp(-Math.pow(md / 2.3, 2)) * 0.62 * 7 + th - 0.5)) / 7, i = (y * W + x) * 4;
    for (var k = 0; k < 3; k++) d[i + k] = col[k] + (N.halo[k] - col[k]) * q; d[i + 3] = 255; }
  x2.putImageData(img, 0, 0);
  for (var s = 0; s < W * horizon / (cell * cell) * 0.006 * N.stars; s++){ var sx = Math.floor(hash(s, 1, seed) * W / cell), sy = Math.floor(hash(s, 2, seed) * horizon * 0.8 / cell), br = hash(s, 3, seed); px(sx, sy, 'rgba(232,240,255,' + (0.3 + br * 0.65) * (1 - sy * cell / horizon) + ')'); if (br > 0.95){ var st = 'rgba(220,232,255,0.4)'; px(sx - 1, sy, st); px(sx + 1, sy, st); px(sx, sy - 1, st); px(sx, sy + 1, st); } }
  // the moon, on the sky's own pixels
  var mr = M[2] / cell, mx = Math.round(M[0] / cell), my = Math.round(M[1] / cell);
  for (var j = -Math.ceil(mr); j <= mr; j++) for (var i2 = -Math.ceil(mr); i2 <= mr; i2++){ var dd = Math.hypot(i2, j) / mr; if (dd > 1) continue; var lit = (-i2 * 0.6 - j * 0.6) / mr, cl = lit > 0.35 ? N.moon[0] : lit > -0.25 ? N.moon[1] : lit > -0.6 ? N.moon[2] : N.moon[3];
    [[-0.3, -0.35, 0.2], [0.32, 0.18, 0.26], [-0.2, 0.42, 0.14], [0.4, -0.42, 0.13]].forEach(function(a){ if (Math.hypot(i2 / mr - a[0], j / mr - a[1]) < a[2]) cl = i2 / mr - a[0] + j / mr - a[1] < 0 ? N.moon[5] : N.moon[4]; }); px(mx + i2, my + j, cl); }
  var CL = o.f === 'd' ? [[0.06, 0.52, 0.1, 0.05], [0.24, 0.42, 0.1, 0.05], [0.115, 0.76, 0.1, 0.035], [0.93, 0.5, 0.1, 0.05], [0.83, 0.82, 0.09, 0.03]] : [[0.13, 0.3, 0.16, 0.055], [0.62, 0.22, 0.17, 0.05], [0.92, 0.45, 0.13, 0.05], [0.34, 0.66, 0.15, 0.04], [0.76, 0.72, 0.15, 0.04]], asp = W / horizon;
  for (var c2 = 0; c2 < horizon * 0.9 / cell; c2++) for (var c1 = 0; c1 < W / cell; c1++){ var u = c1 * cell / W, v = c2 * cell / horizon, best = 0, un = 0; for (var q2 = 0; q2 < CL.length; q2++){ var a2 = CL[q2], ux = (u - a2[0]) / (a2[2] * Math.min(1, 1.6 / asp + 0.4)), uy = (v - a2[1]) / a2[3], vv = 1 - ux * ux - uy * uy * (uy > 0 ? 2.2 : 1) + (vn(c1 * 0.16 + q2 * 9, c2 * 0.3, seed + q2) - 0.5) * 0.9 + (vn(c1 * 0.05, c2 * 0.12, seed + 7) - 0.5) * 0.6; if (vv > best){ best = vv; un = uy; } }
    if (best < 0.2 || (best < 0.32 && ((c1 + c2) & 1))) continue; x2.globalAlpha = 0.72; px(c1, c2, hx(un > 0.4 ? N.cloud[0] : un > 0 ? N.cloud[1] : un > -0.6 ? N.cloud[2] : N.cloud[3])); x2.globalAlpha = 1; }
  for (var c3 = 0; c3 < W / cell; c3++){ var hh = (vn(c3 * 0.035, 1, seed + 21) * 0.7 + vn(c3 * 0.12, 2, seed + 22) * 0.3) * horizon * 0.1 + horizon * 0.02; for (var c4 = Math.floor((horizon - hh) / cell); c4 * cell < Hh; c4++) px(c3, c4, hx((c4 * cell - horizon + hh) / hh < 0.16 ? N.ridge[0] : N.ridge[1])); }
  if (N.bats){ var BT = ['x.....x', 'xx.x.xx', '.xxxxx.', '..x.x..'], P = o[SEA].bats; x2.fillStyle = '#180a20'; P.forEach(function(p){ BT.forEach(function(row, j){ for (var i = 0; i < 7; i++) if (row[i] === 'x') x2.fillRect(Math.round(p[0] / cell + i) * cell, Math.round(p[1] / cell + j) * cell, cell, cell); }); }); }
  return { cv:c, birds:[] }; }
function bulbs(ctx, r, ox, oy, list, bs){ list.forEach(function(q, k){ if (r.hid(q[0], q[1] + 0.12 * bs * r.ART * 4, q[2])) return; var p = r.pr(q[0], q[1], q[2]), x = p[0] + ox, y = p[1] + oy, R = bs * (bs > 5 ? 2.2 : 2.6), n = parseInt(q[3].slice(1), 16), c = (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; var g = ctx.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(' + c + ',' + (bs > 5 ? 0.34 : 0.4) + ')'); g.addColorStop(1, 'rgba(' + c + ',0)'); ctx.fillStyle = g; ctx.fillRect(x - R, y - R, 2 * R, 2 * R); ctx.restore();
    ctx.fillStyle = q[3]; ctx.fillRect(Math.round(x - bs / 2), Math.round(y - bs / 2), bs, bs); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(Math.round(x - bs / 2), Math.round(y - bs / 2), Math.max(1, Math.round(bs * 0.45)), Math.max(1, Math.round(bs * 0.45))); }); }
// ground fog in dithered banks, lying over the hole
function fog(ctx, W, y0, y1, cell, col, amt, seed){ for (var cy = Math.floor(y0 / cell); cy * cell < y1; cy++) for (var cx = 0; cx < W / cell; cx++){ var t = (cy * cell - y0) / (y1 - y0), v = fbm(cx * cell * 0.0032, cy * cell * 0.017, seed) * 1.5 - 0.42, a = Math.max(0, v) * Math.sin(Math.PI * t) * amt, q = Math.floor(a * 8 + (BAYER[cy & 3][cx & 3] + 0.5) / 16) / 8; if (q <= 0) continue; ctx.fillStyle = 'rgba(' + col + ',' + Math.min(0.62, q) + ')'; ctx.fillRect(cx * cell, cy * cell, cell, cell); } }

/* ------------------------------------------------------------------ one season at one size: the base, then each world's corner */
function renderLand(land, b, art, tcell, zMax, noGround){ B0 = b; ART = art;
  return window.RTT_PUTT_3D.render(sceneC(), { elev:TEE_ELEV, art:art, fine:true, tcell:tcell, fx:true, scene:{ b:b, land:land, zMax:zMax, noGround:!!noGround, clearAt:function(){ return 9; } } }); }
var TFMT = {
  // the desktop's camera stands back over a plate far wider than most windows: the page fits it by height, so a wider window sees more of the course
  d:{ f:'d', W:2400, H:1000, fx:1200, fy:893, lip:-1.75, lipc:0.012, holeArt:0.052, holeHalf:63, far:-40, teeArt:0.0082, teeHalf:9.95, teeNear:2.7, teeVox:0.014, teeCell:0.03125, cell:2, sunX:560, sc:0.95, small:false, bag:[1.22, 0.02], ball:[-1.2, -0.02],
      markers:[[-6.85, -0.3], [3.35, -0.55]], pin:9.6, club:[17.4, 12.6, 0.47], winter:{ moon:[1836, 206, 42] }, harvest:{ moon:[1800, 206, 74], bats:[[560, 200], [640, 170], [700, 232], [1640, 250], [1690, 300], [1930, 170], [2100, 220], [300, 240]] } },
  p:{ f:'p', W:780, H:1688, fx:390, fy:1560, lip:-5.5, holeArt:0.06, holeHalf:24.5, far:-47, teeArt:0.00433, teeHalf:1.95, teeNear:1.4, teeVox:0.008, teeCell:0.03125, cell:3, sunX:110, sc:1.5, small:true, bag:[1.32, 0.3], ball:[1.15, -0.95], club:[14.4, 19.2, 0.42],
      winter:{ moon:[-900, 300, 40] }, harvest:{ moon:[-900, 432, 40], bats:[[40, 330], [96, 296], [690, 280], [716, 352], [60, 420]] } } };
var TMGD = JSON.parse(JSON.stringify(TMG)); TMGD[1].rooms = [[21.2, -11, 24, 4.4], [21.2, -11, 28, -8.2]]; TMGD[1].cup = [26.8, -9.6]; TMGD[2].rooms = [[26.6, 0.6, 38, 3.4]]; TMGD[3] = { col:TMG[3].col, rooms:[[29.4, -13.6, 32.2, -3.2]], tee:[30.8, -4.4], cup:[30.8, -13] };
function canvas(W, H){ var c = document.createElement('canvas'); c.width = W; c.height = H; return c; }
function diff(a, b){ var W = a.width, H = a.height, A = a.getContext('2d').getImageData(0, 0, W, H), B = b.getContext('2d').getImageData(0, 0, W, H).data, d = A.data, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, n = 0;
  for (var i = 0; i < d.length; i += 4){ if (Math.abs(d[i] - B[i]) + Math.abs(d[i + 1] - B[i + 1]) + Math.abs(d[i + 2] - B[i + 2]) < 4){ d[i] = d[i + 1] = d[i + 2] = d[i + 3] = 0; continue; } n++; var p = i >> 2, x = p % W, y = (p / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  var c = canvas(W, H); c.getContext('2d').putImageData(A, 0, 0); if (x1 < 0) return null; return { cv:crop(c, x0, y0, x1 + 1 - x0, y1 + 1 - y0), box:[x0, y0, x1 + 1, y1 + 1], px:n }; }
function flatMover(x, h, art){ DISC = []; mover(null, 0.35); var R = DISC[0], paint = DISC[1], n = Math.ceil(R / art) + 1, at = function(i, j){ return paint(i * art, -j * art); }; DISC = null;
  for (var j = -n; j <= n; j++) for (var i = -n; i <= n; i++){ var c = at(i, j); if (!c){ if (at(i + 1, j) || at(i - 1, j) || at(i, j - 1) || at(i, j + 1)) { x.fillStyle = 'rgba(26,18,32,0.75)'; x.fillRect(h[0] + i, h[1] + j, 1, 1); } continue; }
    x.fillStyle = c; x.fillRect(h[0] + i, h[1] + j, 1, 1); var up = !at(i, j - 2) || !at(i - 2, j), dn = !at(i, j + 2) || !at(i + 2, j); if (up !== dn){ x.fillStyle = up ? 'rgba(255,255,255,0.28)' : 'rgba(20,10,30,0.3)'; x.fillRect(h[0] + i, h[1] + j, 1, 1); } } }
function set(f, season, themes){ var o = FMTO = TFMT[f], W = o.W, Hh = o.H, files = {}, T = {}, clock = performance.now(), lap = function(k){ T[k] = Math.round(performance.now() - clock); clock = performance.now(); };
  SEA = season; GK = f === 'p' && season === 'winter' ? 0.55 : 1; ELEV = TEE_ELEV; LIP = o.lip; LIPC = o.lipc || 0.03; WIDE = f === 'd'; TEEP.ball = o.ball; if (o.markers) TEEPROPS.markers = o.markers; if (f === 'd') DIVOTS = [[0.55, -0.62, 0.16, 0.07], [2.2, -0.3, 0.18, 0.08], [2.9, 0.12, 0.18, 0.08]];
  MG = f === 'd' ? TMGD : TMG; WMILL = [16.8, -5.4]; CASTLE = [30.8, -15.4]; ARCH = [13.8, 4.6]; LHOUSE = f === 'd' ? [24.6, -15.2] : [20.9, -15.4]; BOARD = [0, 0]; if (f === 'd'){ BFAIR = [[1, 12], [-3, 0], [-13, -13], [-23, -25]]; BGREEN = [-27, -30, 6.8, 3.6]; BPIN = [-26.6, -30.6]; BBUNK = [[-34.6, -30.6, 2.0, 1.1], [-17.6, -29.8, 2.6, 1.0], [-28.8, -24.2, 2.2, 1.0], [9, -13, 2.2, 1.0], [-14.6, -3.6, 2, 1], [2, -17.6, 2.4, 1.1], [-1.6, -27, 2.8, 1.1], [-46.4, -14.6, 2, 1], [49.6, -12.4, 1.8, 1]]; BPOND = [-28, -9.4, 6.8, 3.2]; FTEE = [-13.4, 6.8, -6.8, 9.8]; } HOLE.far = o.far;
  var hb = [-o.holeHalf, o.far - 10, o.holeHalf, WIDE ? 21 : 16];
  // the tee, once
  THEME = null; STY = null; GLOWS = []; MARKS = {}; POSTS = []; BULBS = []; window.__SVMIN = o.teeVox; SVC = o.teeVox; window.__HMS = o.teeArt * 4;
  var tr = renderLand({ gain:1.4, bg:season === 'winter' ? '#dce6f4' : season === 'harvest' ? '#8c8c44' : '#82c660', h:teeH, mat:teeMat, build:function(B){ teeBuild(B, o.small); }, mats:teeMats() }, [-o.teeHalf, lipY(o.teeHalf) - 0.6, o.teeHalf, o.teeNear], o.teeArt, o.teeCell, 4);
  var tGlow = GLOWS, tBulb = BULBS, tMarks = MARKS, fp = tr.pr(0, 0, teeH(0, 0)), tox = Math.round(o.fx - fp[0]), toy = Math.round(o.fy - fp[1]), lipRow = toy + tr.pr(0, lipY(0), teeH(0, lipY(0) + 0.01))[1];
  var tee = cutout(tr); if (season === 'winter') snowPass(tee, tr, 0.05); var tc = canvas(W, Hh); tc.getContext('2d').drawImage(tee, tox, toy); grade(tc, -1e6, -1e6 + 1);
  var tl = canvas(W, Hh); if (tBulb.length || (tGlow.length && season !== 'summer')){ GLOWS = tGlow; BULBS = []; lights(tc.getContext('2d'), tr, tox, toy, [], o.f === 'p' ? 1.9 : 1.6); bulbs(tc.getContext('2d'), tr, tox, toy, tBulb, o.f === 'p' ? 7 : 8); }
  lap('tee'); window.__SVMIN = 0.044; SVC = 0.044; window.__HMS = 0.25;
  var S = null, L = null;
  function pic(theme){ THEME = theme; STY = style(theme || 'clubhouse'); GLOWS = []; MARKS = {}; POSTS = []; BULBS = [];
    var hr = renderLand({ gain:1.4, bg:season === 'winter' ? '#dce6f4' : season === 'harvest' ? '#7e7a3a' : '#6eac54', h:holeH, mat:holeMat, build:holeBuild, mats:MATS() }, hb, o.holeArt, TCELL, 20);
    var hp = hr.pr(0, 12, holeH(0, 12)), hox = Math.round(o.fx - hp[0]), hoy = Math.round(lipRow + 26 - hp[1]), hor = hoy + hr.pr(0, hb[1], 0)[1], hole = cutout(hr); if (season === 'winter') snowPass(hole, hr, 0.35);
    if (!S) S = sky(W, Hh, Math.max(60, hor - 4), o.cell, o.sunX, 31, o);
    var P = POSTS.filter(function(p){ return p[2] > 7.9; }), strings = [[P[0], P[1]], [P[1], P[3]], [P[0], P[2]], [P[2], P[3]]].filter(function(s){ return s[0] && s[1]; });
    if (theme && MARKS.archTop && P[0]) strings.push([MARKS.archTop, P[0]]);
    var hc = canvas(W, Hh), hx = hc.getContext('2d'); hx.drawImage(hole, hox, hoy); grade(hc, hor, lipRow); lights(hx, hr, hox, hoy, strings, o.sc);
    var full = canvas(W, Hh), x = full.getContext('2d'); x.drawImage(S.cv, 0, 0); x.drawImage(hc, 0, 0);
    if (season === 'harvest'){ fog(x, W, hor - 10, hor + (lipRow - hor) * 0.5, o.cell, '255,196,150', 0.7, 3); fog(x, W, hor + (lipRow - hor) * 0.45, lipRow + 30, o.cell, '236,180,170', 0.62, 8); }
    if (season === 'winter') fog(x, W, hor - 20, hor + (lipRow - hor) * 0.45, o.cell, '190,204,246', 0.4, 5);
    var gr = x.createLinearGradient(0, lipRow - 70 * o.sc, 0, lipRow + 4); gr.addColorStop(0, 'rgba(' + SX().haze + ',0)'); gr.addColorStop(1, 'rgba(' + SX().haze + ',0.16)'); x.fillStyle = gr; x.fillRect(0, lipRow - 70 * o.sc, W, 74 * o.sc + 40); x.drawImage(tc, 0, 0);
    var qh = function(w){ var p = hr.pr(w[0], w[1], w[2]); return [Math.round(p[0] + hox), Math.round(p[1] + hoy)]; };
    return { full:full, hr:hr, hox:hox, hoy:hoy, hor:hor, qh:qh }; }
  var base = pic(null), qt = function(w){ var p = tr.pr(w[0], w[1], w[2]); return [Math.round(p[0] + tox), Math.round(p[1] + toy)]; }; lap('base');
  var win = GLOWS.filter(function(g){ return !hidG(base.hr, g); }).map(function(g){ return [g.kind].concat(base.qh([g.x, g.y, g.z])); }).filter(function(g){ return g[1] > 0 && g[1] < W && g[2] < lipRow; });
  L = { size:[W, Hh], feet:qt([0, 0, teeH(0, 0)]), bag:qt([o.bag[0], o.bag[1], teeH(o.bag[0], o.bag[1])]), ball:qt(tMarks.ball), pxPerFoot:Math.round(Math.cos(TEE_ELEV * Math.PI / 180) / o.teeArt * 10) / 10, lipRow:Math.round(lipRow), horizon:Math.round(base.hor), greenFlag:base.qh(MARKS.greenFlag), greenCup:base.qh([BPIN[0], BPIN[1], 0.4]), clubFlag:base.qh(MARKS.farRoofFlag), club:(function(){ var a = base.qh(MARKS.club[0]), b = base.qh(MARKS.club[1]); return [a[0], b[1], b[0], a[1]]; })(), glows:win, teeGlows:tGlow.map(function(g){ return [g.kind].concat(qt([g.x, g.y, g.z])); }), worlds:{} };
  files['base-' + season + '-' + f + '.webp'] = base.full.toDataURL('image/webp', 0.86); files['base-' + season + '-' + f + '.png'] = base.full.toDataURL('image/png');
  themes.forEach(function(th){ var p = pic(th), ov = diff(p.full, base.full);
    files['mini-' + th + '-' + season + '-' + f + '.webp'] = ov.cv.toDataURL('image/webp', 0.88);
    var mg = GLOWS.filter(function(g){ return g.x > 12.4 && !hidG(p.hr, g); }).map(function(g){ return [g.kind].concat(p.qh([g.x, g.y, g.z])); }).filter(function(g){ return g[1] > 0 && g[1] < W && g[2] < lipRow; });
    var hb0 = p.qh(hub()), sl = canvas(W, Hh);
    if (STY.mill.mover === 'sails'){ var sr = renderLand({ gain:1.4, bg:'#6eac54', h:function(){ return 0; }, mat:function(){ return ['g']; }, build:function(B){ mover(B, 0.35); }, mats:{ g:['#6eac54', '#6eac54', '#6eac54', 0] } }, hb, o.holeArt, TCELL, 20, true), a = p.hr.pr(0, 0, 0), b = sr.pr(0, 0, 0);
      sl.getContext('2d').drawImage(sr.cv, p.hox + Math.round(a[0] - b[0]), p.hoy + Math.round(a[1] - b[1])); } else flatMover(sl.getContext('2d'), hb0, o.holeArt); grade(sl, p.hor, lipRow);
    var bb = trimBox(sl), hb2 = p.qh(hub()); files['mover-' + th + '-' + season + '-' + f + '.png'] = crop(sl, bb[0], bb[1], bb[2] - bb[0], bb[3] - bb[1]).toDataURL('image/png');
    var foot = p.qh([WMILL[0], WMILL[1] + 1.4, 0.4]); L.worlds[th] = { name:PT.THEMES[th].name, box:ov.box, px:ov.px, mover:{ place:[bb[0], bb[1]], size:[bb[2] - bb[0], bb[3] - bb[1]], pivot:[hb2[0] - bb[0], hb2[1] - bb[1]] }, landmark:[Math.min(bb[0], foot[0] - 40), bb[1], Math.max(bb[2], foot[0] + 40), foot[1]], glows:mg }; lap(th); });
  L.buildMs = T; return { files:files, layers:L }; }

return { set:set };

})();
