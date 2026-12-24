/* Run The Floor: the building, from behind the man you play.
 *
 * THE OWNER'S CALL (2026-12-24): the playable game needs a third person point
 * of view. The camera stands behind him and a little over his head and looks
 * up the floor at the basket he attacks, and it goes where he goes. So the
 * floor cannot be one picture any more: it is seen from somewhere new every
 * frame.
 *
 * IT IS DRAWN THE WAY A CONSOLE DREW ONE. The court is a flat texture painted
 * once from above (a few rows at a time, tex().step) and laid under the camera
 * a row of the picture at a time; the boards and the stands are walls, a
 * column at a time. The picture is small, one of its pixels is several of the
 * screen's (a whole number of them), and everything in it, the men
 * (courtman.js), the ball, the basket, the marks on the floor, is painted at
 * that one size, so nothing on the court has a finer pixel than anything else.
 * It is put on the canvas in one go and the browser scales it up, unsmoothed.
 * There is no canvas drawing and no tracing in a frame, which is what keeps it
 * cheap on a slow phone.
 *
 * UPRIGHTS STAY UPRIGHT: looking down moves the horizon up the picture
 * (cam.hy), it does not tip the camera. So a man, a post and the glass are
 * always drawn straight, and a wall is always a column.
 *
 * Feet throughout, on the possession's own floor (possession.js): x across, y
 * out from the baseline, z up. A camera is { x, y, h, yaw, f, hy, cx }: yaw 0
 * looks straight at the baseline and turns toward +x; f is how many cells a
 * foot is, a foot away.
 *
 * window.RTF_3P (and node, for the checks): make(canvas, colours), project.
 */
(function(){
'use strict';
var root = typeof window !== 'undefined' ? window : null;
var B = root && root.RTF_BALLER ? root.RTF_BALLER : typeof require !== 'undefined' ? require('./baller.js') : null;
var M = root && root.RTF_COURTMAN ? root.RTF_COURTMAN : typeof require !== 'undefined' ? require('./courtman.js') : null;
if (!B || !M) return;

/* the building, in feet: the board behind the baseline, the ones down the
   sides, how high a board is, how steep the stands are */
var YB = -9, XB = 34, HB = 2.8, RISE = 1.05, RW = Math.sqrt(1 + RISE * RISE), RIM = { x: 0, y: 5.25 }, RIMZ = 10;
function clamp(v, a, b){ return v < a ? a : v > b ? b : v; }
function rgb(h){ h = String(h || '#000').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mixc(a, b, t){ return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
/* fifteen bit colour, the way the picture has it: eight steps a channel */
function pack(c){ var q = function(v){ v = clamp(Math.round(v / 8) * 8, 0, 255); return v; }; return ((255 << 24) | (q(c[2]) << 16) | (q(c[1]) << 8) | q(c[0])) >>> 0; }
function hex(h){ return M.pack(rgb(h)); }
function ih(a, b){ var h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; }
var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function band(v, n, x, y){ return Math.min(n, Math.floor(clamp(v, 0, 1) * n + BAYER[(y & 3) * 4 + (x & 3)] / 16)) / n; }

var GLYPH = { ' ': ['00', '00', '00', '00', '00'], ':': ['0', '1', '0', '1', '0'], '-': ['000', '000', '111', '000', '000'], '!': ['1', '1', '1', '0', '1'],
  A: ['0110', '1001', '1111', '1001', '1001'], B: ['1110', '1001', '1110', '1001', '1110'], C: ['0111', '1000', '1000', '1000', '0111'], D: ['1110', '1001', '1001', '1001', '1110'],
  E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'], G: ['0111', '1000', '1011', '1001', '0111'], H: ['1001', '1001', '1111', '1001', '1001'],
  I: ['111', '010', '010', '010', '111'], J: ['0011', '0001', '0001', '1001', '0110'], K: ['1001', '1010', '1100', '1010', '1001'], L: ['100', '100', '100', '100', '111'],
  M: ['10001', '11011', '10101', '10001', '10001'], N: ['1001', '1101', '1011', '1001', '1001'], O: ['0110', '1001', '1001', '1001', '0110'], P: ['1110', '1001', '1110', '1000', '1000'],
  Q: ['0110', '1001', '1001', '1011', '0111'], R: ['1110', '1001', '1110', '1010', '1001'], S: ['0111', '1000', '0110', '0001', '1110'], T: ['111', '010', '010', '010', '010'],
  U: ['1001', '1001', '1001', '1001', '0110'], V: ['101', '101', '101', '101', '010'], W: ['10001', '10001', '10101', '11011', '10001'], X: ['101', '101', '010', '101', '101'],
  Y: ['101', '101', '010', '010', '010'], Z: ['1111', '0001', '0110', '1000', '1111'],
  0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '111', '001', '111'], 4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'], 6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '111'], '.': ['0', '0', '0', '0', '1'] };
function wordRows(w){ var out = ['', '', '', '', '']; String(w).split('').forEach(function(ch){ var g = GLYPH[ch] || GLYPH[' ']; for (var i = 0; i < 5; i++) out[i] += g[i] + '0'; }); return out; }

// ─── the textures ────────────────────────────────────────────────────────────

/* The court from above: 8 texels a foot, from X0 to -X0 and from the baseline
   board to half court and past it. The far half is the near one, mirrored. */
var T = 8, X0 = -36, FY0 = -10, FW = 576, FH = 472;
/* the stands: a fan is 7 texels by 9 a row, 3 texels a foot */
var CT = 3, CW = 336, CROWS = 30, CH = CROWS * 9;
var BT = 8, BW = 192, BH = 23;
var CACHE = [], MADE = 0;
/* the words on the boards behind the basket: ours, unless whoever is playing on
   the floor says otherwise (a name of up to 16 letters) */
function wordOf(c){ return String(c.boards || 'RUN THE FLOOR').toUpperCase().slice(0, 16); }
function texKey(c){ return [c.c1, c.c2, c.mine, c.theirs, c.small ? 1 : 0].join('|'); }
function tex(c){
  var key = texKey(c);
  for (var i = 0; i < CACHE.length; i++) if (CACHE[i].key === key) return CACHE[i];
  var t = painter(c); t.key = key;
  CACHE.unshift(t); CACHE.length = Math.min(3, CACHE.length);
  return t;
}
function painter(co){
  var c1 = rgb(co.c1 || '#c8102e'), c2 = rgb(co.c2 || '#ffffff'), NAVY = [16, 18, 34], INK = [250, 244, 224];
  if (c1[0] + c1[1] + c1[2] < 90) c1 = mixc(c1, [58, 64, 92], 0.45);   /* a black club's paint is charcoal, so its lines and its men stand off it */
  var wood = [[232, 178, 108], [222, 166, 97], [212, 154, 87]], seamC = [176, 118, 62];
  var lane = mixc(c1, [196, 138, 82], 0.12), lane2 = mixc(lane, NAVY, 0.14), apron = mixc(c1, NAVY, 0.34), apron2 = mixc(apron, NAVY, 0.2), out = [44, 40, 62], out2 = [38, 34, 54];
  var floor = [new Uint32Array(FW * FH)], crowd = [new Uint32Array(CW * CH), new Uint32Array(CW * CH)], board = new Uint32Array(BW * BH), side = new Uint32Array(BW * BH);
  var sq = function(a, b){ return Math.sqrt(a * a + b * b); }, LW = 0.13;
  function row(ty){
    var y = FY0 + (ty + 0.5) / T;
    for (var tx = 0; tx < FW; tx++) {
      var x = X0 + (tx + 0.5) / T, ax = Math.abs(x), c, inb = ax <= 25 && y >= 0, rr = sq(x, y - RIM.y);
      if (ax > 29.4 || y < -5.6) c = (Math.floor(x / 1.5) + Math.floor(y / 1.5)) & 1 ? out : out2;
      else if (!inb) { c = Math.floor((x + 40) / 2) & 1 ? apron : apron2; if (ax < 26.4 && y > -1.4 && (ax > 25.6 && y > -0.6 || y < -0.8)) c = mixc(c, c2, 0.0); }
      else {
        var bd = Math.floor((x + 40) / 0.75), off = ih(bd, 5) % 9, joint = (y + 40 + off) / 9, h = ih(bd, Math.floor(joint)) % 7;
        c = ax < 8 && y < 19 || sq(x, y - 47) < 6 ? (h & 1 ? lane : lane2) : wood[h < 3 ? 0 : h < 5 ? 1 : 2];
        if (((x + 40) / 0.75 - bd) * 6 < 1 && h > 3 || (joint - Math.floor(joint)) * 72 < 1) c = c === lane || c === lane2 ? mixc(lane2, NAVY, 0.12) : seamC;
        /* inside the arc the wood is a shade deeper, so the three reads at a glance */
        else if (rr < 23.75 && (ax < 22 || y > 14.2) && c !== lane && c !== lane2) c = mixc(c, [186, 112, 58], 0.3);
        var fc = sq(x, y - 19);
        if (y < LW * 2 || ax > 25 - LW * 2 || Math.abs(y - 47) < LW || Math.abs(ax - 8) < LW && y <= 19 || Math.abs(y - 19) < LW && ax <= 8
          || Math.abs(ax - 22) < LW && y <= 14.2 || Math.abs(sq(x, y - 47) - 6) < LW || y > 14.2 && Math.abs(rr - 23.75) < LW || y >= RIM.y && Math.abs(rr - 4) < LW
          || Math.abs(fc - 6) < LW && (y > 19 || Math.floor(Math.atan2(x, 19 - y) * 4.8 + 20.5) & 1)
          || ax > 8 && ax < 8.8 && (Math.abs(y - 7) < 0.4 || Math.abs(y - 11) < LW || Math.abs(y - 14) < LW || Math.abs(y - 17) < LW)) c = INK;
      }
      /* the lights: a pool on the half court in hard steps, and the board's
         own glow on the floor under it */
      var pl = 1 - Math.min(1, sq(x / 42, (y - 17) / 40)), m = 0.58 + 0.5 * band(pl * 1.3, 6, tx, ty), sh = 0;
      [[-12, 26, 6, 10], [12, 26, 6, 10], [0, 9, 6, 7], [-20, 9, 4, 8], [20, 9, 4, 8]].forEach(function(g){ var a = (x - g[0]) / g[2], b = (y - g[1]) / g[3], q = a * a + b * b; if (q < 1) sh += (1 - q) * (1 - q); });
      sh = band(sh * 0.9, 4, tx, ty) * 30;
      var gl = Math.max(0, 1 - (y + 9) / 7) * 0.5, v = [c[0] * m + sh, c[1] * m + sh * 0.95, c[2] * m + sh * 0.8];
      if (gl > 0) v = mixc(v, mixc(c1, [255, 255, 255], 0.2), band(gl, 4, tx, ty));
      floor[0][ty * FW + tx] = pack(v);
    }
  }
  /* A fan is a head, a shirt and sometimes two arms, seven texels wide. The
     second picture is the same people on their feet. */
  function fans(up, r0){
    var d = crowd[up], skins = B.SKINS.map(rgb), hair = [[27, 23, 20], [43, 29, 20], [74, 48, 32], [150, 110, 60], [110, 106, 104]];
    var shirts = [c1, mixc(c1, [255, 255, 255], 0.25), c1, mixc(c1, NAVY, 0.3), c2, mixc(c2, c1, 0.4), [226, 230, 238], [98, 108, 150], [172, 88, 66], [70, 122, 104], c1];
    var r = r0; {
      /* rows from the floor up: the lower bowl, the ribbon between, the upper bowl, the roof */
      var lower = r < 8, rib = r === 8, upper = r > 8 && r < 26, light = lower ? 0.88 - r * 0.04 : Math.max(0.16, 0.5 - (r - 9) * 0.024);
      for (var y = 0; y < 9; y++) for (var x = 0; x < CW; x++) {
        var ty = CH - 1 - (r * 9 + y), c = NAVY, k = 1;   /* y 0 is the bottom of the row */
        if (co.small && r > 4) {
          /* a school gym: five rows and a block wall with a stripe */
          var bk = r * 9 + y; c = r === 7 ? (y > 2 && y < 6 ? c2 : c1) : bk % 5 === 0 || (x + ((bk / 5 | 0) & 1) * 5) % 10 === 0 ? [92, 96, 116] : [116, 120, 140]; k = 0.62;
        } else if (rib) { c = y < 2 || y > 6 ? NAVY : Math.floor(x / 12) & 1 ? mixc(c1, [255, 255, 255], 0.3) : c1; k = y < 2 || y > 6 ? 1 : 0.92; }
        else if (lower || upper) {
          var ais = x % 112 < 7;
          if (ais) { c = y % 4 < 2 ? [66, 70, 96] : [48, 52, 76]; k = light; }
          else {
            var col = Math.floor(x / 7), fx = x - col * 7 + (r & 1 ? 0 : 0), h = ih(r * 7 + 3, col), on = h % 100 < 91, st = up && h % 5 < 4 ? 2 : 0, yy = y - st + ((h >>> 5) % 3 === 0 ? 1 : 0), arms = (h >>> 17) % (up ? 2 : 6) === 0;
            c = mixc(c1, NAVY, 0.72); k = light;   /* his seat */
            if (on) {
              var sk = skins[(h >>> 13) % skins.length], shr = shirts[(h >>> 20) % shirts.length];
              if (yy < 4 && fx > 0 && fx < 6) c = fx === 1 || fx === 5 ? mixc(shr, NAVY, 0.3) : shr;
              else if (yy >= 4 && yy < 7 && fx > 1 && fx < 5) c = yy === 6 || (h >>> 9) % 7 === 0 && yy > 4 ? hair[(h >>> 9) % hair.length] : sk;
              else if (arms && (fx === 1 || fx === 5) && yy >= 3 && yy < 8) c = sk;
            } else if (y < 4 && fx > 0 && fx < 6) c = mixc(c1, NAVY, 0.5);
          }
        } else { /* the roof: dark, with the lights hung in it */ c = r === 27 && y > 2 && y < 6 ? (x % 24 < 9 ? [255, 246, 214] : [44, 48, 72]) : (x + y * 3) % 28 === 0 ? [26, 30, 50] : [18, 21, 38]; k = 1; }
        d[ty * CW + x] = pack(k === 1 ? c : mixc(NAVY, c, k));
      }
    }
  }
  function boards(){
    var dk = mixc(c1, [8, 9, 18], 0.5), lt = mixc(c1, [255, 255, 255], 0.35);
    for (var y = 0; y < BH; y++) for (var x = 0; x < BW; x++) {
      var z = BH - 1 - y, c = z < 2 || z > BH - 3 ? lt : dk;
      if (z > BH - 2) c = [206, 210, 226];
      if (x < 6 || x >= BW - 6) c = z < 2 || z > BH - 3 ? lt : c1;
      board[y * BW + x] = pack(c);
      var pn = Math.floor(x / 48) & 1; side[y * BW + x] = pack(z > BH - 2 ? [206, 210, 226] : z < 2 || z > BH - 3 ? lt : pn ? dk : mixc(c1, [8, 9, 18], 0.15));
    }
  }
  /* halved, by averaging, for the floor that is far off: a line fades with
     distance instead of flickering in and out of the rows */
  function half(s, w, h){
    var o = new Uint32Array((w >> 1) * (h >> 1)), W = w >> 1, H = h >> 1;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var a = s[y * 2 * w + x * 2], b = s[y * 2 * w + x * 2 + 1], c = s[(y * 2 + 1) * w + x * 2], d = s[(y * 2 + 1) * w + x * 2 + 1], v = 0;
      for (var sft = 0; sft < 24; sft += 8) v |= ((((a >>> sft) & 255) + ((b >>> sft) & 255) + ((c >>> sft) & 255) + ((d >>> sft) & 255) + 2) >> 2) << sft;
      o[y * W + x] = (v | (255 << 24)) >>> 0;
    }
    return o;
  }
  var at = 0, todo = [boards, function(){ floor.push(half(floor[0], FW, FH)); }, function(){ floor.push(half(floor[1], FW >> 1, FH >> 1)); }];
  for (var rr = 0; rr < CROWS * 2; rr++) todo.push(fans.bind(null, rr & 1, rr >> 1));
  var P = { ready: false, floor: floor, crowd: crowd, board: board, side: side, slices: 0,
    progress: function(){ return P.ready ? 1 : at / (FH + todo.length); },
    /* paint for up to ms, true once it is whole */
    step: function(ms){
      if (P.ready) return true;
      P.slices++;
      var t1 = Date.now() + ms;
      while (at < FH + todo.length) { if (at < FH) row(at); else todo[at - FH](); at++; if (at < FH + todo.length && Date.now() >= t1) return false; }
      P.ready = true; MADE++; return true;
    } };
  return P;
}

// ─── the ball ────────────────────────────────────────────────────────────────

var BALLS = {};
/* r cells across the middle: three oranges, two seams that turn, a dark line */
function ballArt(r, spin){
  r = clamp(Math.round(r * 2) / 2, 1.5, 24); spin = ((spin | 0) % 4 + 4) % 4;
  var k = r + '|' + spin; if (BALLS[k]) return BALLS[k];
  var n = Math.ceil(r) * 2 + 3, d = new Uint32Array(n * n), c = n / 2, a = spin * Math.PI / 4, cs = Math.cos(a), sn = Math.sin(a), O = M.tones('#ee7f2c').map(M.pack), ink = M.pack([18, 12, 26]), seam = M.pack([86, 34, 22]);
  for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
    var ex = (x + 0.5 - c) / r, ey = (y + 0.5 - c) / r, q = 1 - ex * ex - ey * ey;
    if (q <= 0) continue; q = Math.sqrt(q);
    var l = -0.5 * ex - 0.7 * ey + 0.5 * q, v = l > 0.8 ? O[3] : l > 0.2 ? O[2] : l > -0.25 ? O[1] : O[0], u = ex * cs + ey * sn, w = -ex * sn + ey * cs, sw = 0.55 / r;
    if (r > 2.6 && (Math.abs(u) < sw || r > 4 && (Math.abs(w) < sw || Math.abs(Math.sqrt((Math.abs(u) - 1.15) * (Math.abs(u) - 1.15) + w * w) - 0.72) < sw))) v = seam;
    d[y * n + x] = v;
  }
  var o = d.slice();
  for (var j = 1; j < n - 1; j++) for (var i = 1; i < n - 1; i++) { var p = j * n + i; if (!d[p] && (d[p - 1] || d[p + 1] || d[p - n] || d[p + n])) o[p] = ink; }
  return BALLS[k] = { w: n, h: n, d: o, ax: c, ay: c };
}

// ─── the men, kept ───────────────────────────────────────────────────────────

/* Painted when first wanted and kept, oldest dropped. How tall a man is steps
   by a few pixels, and he keeps the size he has until he is well past a step, so
   one walking away is a handful of sprites and nobody flickers between two. */
var MEN = new Map(), MAXMEN = 1500, SPENT = 0, LATE = 0;
function stepH(h, was){ var q = h < 36 ? 2 : h < 72 ? 3 : 4; if (was && Math.abs(h - was) < q * 0.8) return was; return Math.round(h / q) * q; }
function manArt(K, pose, dir, h, peek){
  var k = K.key + '|' + pose + '|' + dir + '|' + h, s = MEN.get(k);
  if (s) return s;
  if (peek) return null;
  s = M.paint(K, pose, dir, h); SPENT++;
  MEN.set(k, s);
  if (MEN.size > MAXMEN) MEN.delete(MEN.keys().next().value);
  return s;
}

// ─── the camera and the picture ──────────────────────────────────────────────

function dirs(cam){ var s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); return { fx: s, fy: -c, rx: c, ry: s }; }
/* a point of the building in the picture: x, y, how many cells a foot is there
   (s) and how far off it is (d) */
function project(cam, x, y, z){
  var D = dirs(cam), ax = x - cam.x, ay = y - cam.y, d = Math.max(0.6, ax * D.fx + ay * D.fy), s = cam.f / d;
  return { x: cam.cx + s * (ax * D.rx + ay * D.ry), y: cam.hy + s * (cam.h - (z || 0)), s: s, d: ax * D.fx + ay * D.fy };
}

/* THE CAMERA BEHIND HIM. v is the shape of the picture: { w, man (how tall he is
   in it), feet (the row he stands on) } and how it stands: { dist, h, lat }.
   He is a little left of the middle, so his ball hand and the lane are clear.
   In a corner it stands past the boards, which are not drawn from behind. */
var DIST = 12.5, HIGH = 10.5, LAT = 1.3;
/* which way it looks from a spot: at the rim, most of the way, and less the
   nearer he is, so it never spins under him at the basket */
function yawAt(x, y){ var a = Math.atan2(RIM.x - x, Math.max(1.5, y - RIM.y + 3)); return clamp(a * 0.82, -1.2, 1.2); }
function behind(x, y, v){
  var dist = v.dist || DIST, h = v.h || HIGH, lat = v.lat == null ? LAT : v.lat, f = v.f || v.man * DIST / 6.6, yaw = v.yaw == null ? yawAt(x, y) : v.yaw;
  var c = { yaw: yaw, h: h, f: f, big: 1, w: v.w, cx: v.w / 2, hy: v.feet - v.man * HIGH / 6.6, x: 0, y: 0 };
  /* the rim is never off the side of the picture */
  for (var i = 0; i < 3; i++) {
    var D = dirs(c); c.x = clamp(x - D.fx * dist + D.rx * lat, -3.5 - XB, XB + 3.5); c.y = y - D.fy * dist + D.ry * lat;
    c.yaw = keepRim(c);
  }
  return c;
}
/* the nearest way of looking to this one that has the whole glass in it */
function keepRim(c){
  var a = Math.atan2(RIM.x - c.x, c.y - RIM.y), m = Math.atan(3.6 / Math.max(6, Math.hypot(RIM.x - c.x, RIM.y - c.y))) + 0.02, l = Math.atan(c.cx / c.f) - m, r = Math.atan(((c.w || c.cx * 2) - c.cx) / c.f) - m;
  return clamp(c.yaw, a - Math.max(0.05, r), a + Math.max(0.05, l));
}
/* A SHOT THAT HOLDS EVERYBODY ASKED FOR. men are the spots ({ x, y, z }) that
   have to be in it, head to foot; the whole glass always is. v is the picture:
   { w, top, feet (the rows it has between the bar and the controls), man, yaw
   (the way it would rather look) }. It starts from behind men[0] and backs up
   and rises until they fit, turning as little as it can, and gives the camera,
   with ok false if nothing held them all. The farther back it stands the
   bigger the men are drawn for the floor, so nobody turns into a dot. */
function holds(c, men, v){
  var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, add = function(x, y){ if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }, big = c.big || 1;
  for (var i = 0; i < men.length; i++) { var p = project(c, men[i].x, men[i].y, 0); if (p.d < 7) return null; var hw = 1.9 * p.s * big; add(p.x - hw, p.y + 2); add(p.x + hw, p.y - (6.9 * big + (men[i].z || 0)) * p.s - 9); }
  [[-3.2, 12.9], [3.2, 12.9]].forEach(function(q){ var g = project(c, q[0], 4, q[1]); if (g.d < 7) x1 = 1e9; add(g.x, g.y); });
  return { x0: x0, x1: x1, y0: y0, y1: y1 };
}
function wide(men, v){
  var f = v.man * DIST / 6.6, lead = men[0], cx = 0, i, best = null, want = v.yaw == null ? yawAt(lead.x, lead.y) : v.yaw;
  men.forEach(function(m){ cx += m.x / men.length; });
  for (var t = 0; t <= 1.0001; t += 0.04) {
    var dist = DIST + t * 62, h = HIGH + t * 26, big = 1 + t * 0.6;
    for (var k = 0; k <= 12; k++) for (var sg = k ? -1 : 1; sg <= 1; sg += 2) {
      var yaw = want * (1 - t * 0.7) + sg * k * 0.09; if (Math.abs(yaw) > 1.25) continue;
      var D = { fx: Math.sin(yaw), fy: -Math.cos(yaw) }, a = { x: lead.x + (cx - lead.x) * Math.min(1, t * 3), y: lead.y }, c = { yaw: yaw, h: h, f: f, cx: v.w / 2, w: v.w, hy: 0, big: big, x: clamp(a.x - D.fx * dist, -3.5 - XB, XB + 3.5), y: a.y - D.fy * dist };
      var b = holds(c, men, v); if (!b) continue;
      var over = Math.max(0, b.x1 - b.x0 - (v.w - 8)) + Math.max(0, b.y1 - b.y0 - (v.feet - v.top - 2));
      if (over > 0 && best && over >= best.over) continue;
      /* slid so what it holds is in the middle, standing on the controls */
      c.cx += clamp((v.w - b.x0 - b.x1) / 2, 4 - b.x0, v.w - 4 - b.x1); c.hy = Math.min(v.feet - b.y1, v.top + 1 - b.y0 + (v.feet - v.top - 2 - b.y1 + b.y0) * 0.75);
      c.over = over; c.ok = over <= 0; if (c.ok) return c; best = c;
    }
  }
  return best;
}
/* STEP ROUND HIM TO SEE. The man guarding you stands on the line from you to the
   rim, which is the line this camera looks down, so he was behind your back and
   a third man in front of it made a pile. lean() says how far round you to
   stand (radians, a turn of the view): far enough that your back is clear and
   the man on you shows beside you, no farther than that, and it would rather
   stay where it is (was). men are everybody else ({ x, y }). */
var LEAN = 0.44;
function boxOf(c, m, k){ var p = project(c, m.x, m.y, 0); return p.d < 2 ? null : { x0: p.x - 1.25 * p.s * k, x1: p.x + 1.25 * p.s * k, y0: p.y - 6.2 * p.s, y1: p.y - 2.2 * p.s, d: p.d }; }
function over(a, b){ var w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0); return w <= 0 || h <= 0 ? 0 : w * h; }
function area(b){ return (b.x1 - b.x0) * (b.y1 - b.y0); }
/* how much of your back is behind somebody, and how much of the man in front of
   you (the nearest within 7 feet) is behind you: 0 is none, 1 is all of it */
function hidden(c, me, men){
  var a = boxOf(c, me, 1), h = 0, g = 0, near = null, nd = 7; if (!a) return { you: 1, him: 1 };
  men.forEach(function(m){ var b = boxOf(c, m, 1.1); if (!b) return; if (b.d < a.d - 0.3) h += over(a, b) / area(a); else { var q = Math.hypot(m.x - me.x, m.y - me.y); if (q < nd) { nd = q; near = b; } } });
  if (near) g = over(a, near) / area(near);
  return { you: Math.min(1, h), him: g };
}
function lean(me, men, v, was){
  var y0 = yawAt(me.x, me.y), best = was || 0, bs = 1e9, v2 = {}; for (var k in v) v2[k] = v[k];
  for (var i = -8; i <= 8; i++) {
    var d = i / 8 * LEAN; v2.yaw = y0 + d;
    var c = behind(me.x, me.y, v2), h = hidden(c, me, men), sc = h.you * 4 + Math.max(0, h.him - 0.3) * 2.2 + Math.abs(d) * 0.5 + Math.abs(d - (was || 0)) * 0.55 + Math.abs(c.yaw - v2.yaw) * 2;
    if (sc < bs - 1e-9) { bs = sc; best = d; }
  }
  return best;
}
/* which eighth of a turn we see of a man facing `face` at x, y */
function side8(cam, x, y, face){ var toward = Math.atan2(x - cam.x, cam.y - y), k = Math.round((face - toward) / (Math.PI / 4)); return ((k % 8) + 8) % 8; }

function make(cv, colours){
  var g = cv && cv.getContext ? cv.getContext('2d') : null, W = 0, H = 0, buf = null, img = null, TX = tex(colours), cam = null, list = [];
  var HELD = {}, yb = null, yt = null, tw = null, uw = null, which = null;
  var S = { w: 0, h: 0, cell: 1, tex: function(){ return TX; },
    /* the picture for a box of the page: a cell is `cell` of the screen's own
       pixels, a whole number, and the canvas runs a hair past the box rather
       than ever being stretched to fit it */
    size: function(cssW, cssH, dpr, cell){
      W = S.w = Math.ceil(cssW * dpr / cell); H = S.h = Math.ceil(cssH * dpr / cell); S.cell = cell; S.dpr = dpr;
      if (g) { cv.width = W; cv.height = H; cv.style.width = (W * cell / dpr) + 'px'; cv.style.height = (H * cell / dpr) + 'px'; img = g.createImageData(W, H); buf = new Uint32Array(img.data.buffer); }
      else buf = new Uint32Array(W * H);
      yb = new Float32Array(W); yt = new Float32Array(W); tw = new Float32Array(W); uw = new Float32Array(W); which = new Uint8Array(W);
    },
    buf: function(){ return buf; }, cam: function(){ return cam; },
    at: function(x, y, z){ return project(cam, x, y, z); },
    begin: begin, end: function(){ if (g) g.putImageData(img, 0, 0); }, fill: function(c){ buf.fill(hex(c)); },
    shadow: shadow, ring: ring, path: path, man: man, ball: ball, hoop: hoop, flush: flush, rect: rect, flashes: flashes, digits: digits, tri: tri };

  /* the floor, the boards and the stands for a camera. up is the crowd on its
     feet: 0 to 1, and t is the time it bounces on. */
  function begin(c, o){
    SPENT = 0; cam = c; o = o || {};
    list = [];
    var D = dirs(cam), f = cam.f, h = cam.h, hy = cam.hy, X = cam.x, Y = cam.y, x, y, k;
    var up = o.up || 0, tb = Math.floor((o.t || 0) * 7), CRa = TX.crowd[0], CRb = TX.crowd[1];
    /* where each column's floor stops and its wall starts */
    var lowest = 0;
    for (x = 0; x < W; x++) {
      var l = (x + 0.5 - cam.cx) / f, dx = D.fx + D.rx * l, dy = D.fy + D.ry * l;
      var t1 = dy < -1e-4 ? (YB - Y) / dy : 1e6, t2 = dx > 1e-4 && X < XB ? (XB - X) / dx : dx < -1e-4 && X > -XB ? (-XB - X) / dx : 1e6, back = t1 < t2, t = back ? t1 : t2;
      tw[x] = t; which[x] = back ? 0 : 1; uw[x] = back ? X + t * dx : Y + t * dy;
      yb[x] = hy + f * h / t; yt[x] = hy + f * (h - HB) / t; if (yb[x] > lowest) lowest = yb[x];
      /* the stands, up two slopes: whichever this line of sight meets first */
      var v1 = -dy, v2 = Math.abs(dx), stop = Math.min(H, Math.ceil(yt[x] - 0.5)), a1 = h - HB + t1 * v1 * RISE, a2 = h - HB + t2 * v2 * RISE, ok1 = t1 < 1e5, ok2 = t2 < 1e5, p = x;
      /* the two slopes meet once down a column, so it is one run up each and
         one division a pixel, not two */
      var b1 = v1 * RISE, b2 = v2 * RISE, turn = 0;
      if (ok1 && ok2) { var ks = (a2 * b1 - a1 * b2) / (a1 - a2 || 1e-9); turn = Math.max(0, Math.min(stop, Math.ceil(ks * f + hy - 0.5))); }
      for (var run = 0; run < 2; run++) {
        var y0r = run ? turn : 0, y1r = run ? stop : turn; if (y1r <= y0r) continue;
        var ymid = ((y0r + y1r) / 2 + 0.5 - hy) / f, m1 = ok1 && ymid + b1 > 1e-4 ? a1 / (ymid + b1) : 1e6, m2 = ok2 && ymid + b2 > 1e-4 ? a2 / (ymid + b2) : 1e6, one = m1 < m2;
        var a0 = one ? a1 : a2, b0 = one ? b1 : b2, t0 = one ? t1 : t2, vw = (one ? v1 : v2) * RW * CT, du0 = (one ? dx : dy) * CT, u00 = ((one ? X + 60 : Y + 33) + 1120) * CT;
        for (y = y0r, p = y * W + x; y < y1r; y++, p += W) {
          var qd = (y + 0.5 - hy) / f + b0; if (qd < 1e-4 || m1 > 9e5 && m2 > 9e5) { buf[p] = 0xff261512; continue; }
          var dd = a0 / qd, cy = ((dd - t0) * vw) | 0, cx = ((u00 + dd * du0) | 0) % CW; if (cy >= CH) cy = CH - 1; else if (cy < 0) cy = 0; if (cx < 0) cx += CW;
          buf[p] = (up && ((ih((cx / 7) | 0, tb) & 255) < up * 200) ? CRb : CRa)[(CH - 1 - cy) * CW + cx];
        }
      }
      /* the board */
      var from = Math.max(0, stop), to = Math.min(H, Math.ceil(yb[x] - 0.5)), BD = back ? TX.board : TX.side, bu = ((uw[x] + 240 + (back ? 0.5 * (uw[x] < 0 ? 1 : -1) : -6)) * BT | 0) % BW, zs = t / f * BT; if (bu < 0) bu += BW;
      p = from * W + x;
      for (y = from; y < to; y++, p += W) { var bz = (h * BT - (y + 0.5 - hy) * zs) | 0; bz = bz < 0 ? 0 : bz >= BH ? BH - 1 : bz; buf[p] = BD[(BH - 1 - bz) * BW + bu]; }
    }
    /* the floor, a row at a time */
    for (y = Math.max(0, Math.floor(hy) + 1); y < H; y++) {
      var d = f * h / (y + 0.5 - hy); if (d > 220 || d <= 0) continue;
      var s = d / f, x0 = X + D.fx * d + D.rx * s * (0.5 - cam.cx), y0 = Y + D.fy * d + D.ry * s * (0.5 - cam.cx), sx = D.rx * s, sy = D.ry * s;
      var foot = Math.sqrt(s * T * (d * s / h) * T), lv = foot > 5 ? 2 : foot > 2.4 ? 1 : 0, FL = TX.floor[lv], TT = T / (1 << lv), fw = FW >> lv, fh = FH >> lv;
      var u0 = (x0 - X0) * TT, w0 = (y0 - FY0) * TT, du = sx * TT, dw = sy * TT, mir = (94 - 2 * FY0) * TT;
      p = y * W;
      if (y >= lowest + 1) {   /* clear of the walls: nothing to ask but where it is */
        for (x = 0; x < W; x++, p++, u0 += du, w0 += dw) {
          var uf = u0 | 0, wf = w0 | 0; if (wf >= fh) { wf = (mir - w0) | 0; if (wf >= fh) wf = fh - 1; } if (wf < 0) wf = 0; if (uf < 0) uf = 0; else if (uf >= fw) uf = fw - 1;
          buf[p] = FL[wf * fw + uf];
        }
        continue;
      }
      for (x = 0; x < W; x++, p++, u0 += du, w0 += dw) {
        if (y + 0.5 < yb[x]) continue;
        var ui = u0 | 0, wi = w0 | 0; if (wi >= fh) { wi = (mir - w0) | 0; if (wi < 0) wi = 0; if (wi >= fh) wi = fh - 1; } else if (wi < 0) wi = 0;
        if (ui < 0) ui = 0; else if (ui >= fw) ui = fw - 1;
        buf[p] = FL[wi * fw + ui];
      }
    }
    signs();
  }
  /* THE WORDS ON THE BOARDS ARE SET, NOT PROJECTED (2026-12-24). They were
     painted on the boards' texture and laid out with it, and a letter five
     pixels high seen at a slant comes out with its strokes doubled and dropped:
     RUN THE FLOOR read as RUF THE FICJR. Now a word is lettered straight onto
     the picture, whole pixels, one size for the word, each letter stepped down
     the board's own slope. It is the biggest that fits the board from end to
     end, and where the board is too far round for even the smallest there is no
     word at all, only the panels. The stanchion stands in front of a plain one. */
  var SIGNS = [];
  function signs(){
    SIGNS = [];
    var word = wordOf(colours), rows = wordRows(word), wide = rows[0].length - 1, ink = hex('#faf4e0');
    /* the two behind the basket hang from the stanchion, one each side of it, so
       both are whole on a phone; the ones down the sides sit in their panels */
    var set = [[-3, YB, 1, 0, -1], [3, YB, 1, 0, 1]]; [6, 30, 54].forEach(function(y){ set.push([-XB, y, 0, -1, 0], [XB, y, 0, 1, 0]); });
    set.forEach(function(q){
      var far = q[4] ? 24 * q[4] : 0, m = S.at(q[0], q[1], HB / 2), e1 = S.at(q[0], q[1] - q[3] * 10.5, 0), e2 = S.at(q[0] + far, q[1] + q[3] * 10.5, 0);
      if (m.d < 4 || e1.d < 4 || e2.d < 4) return;
      var span = Math.abs(e2.x - e1.x), tall = Math.min(e1.s, e2.s) * HB, u = Math.min(Math.floor(span / (wide + 2)), Math.floor((tall - 2) / 5), Math.max(1, Math.floor(W * 0.36 / wide)));
      /* a wall seen along its length would let the letters down like a stair */
      if (u < 1 || Math.abs(e2.y - e1.y) > span * 0.42) return;
      var x0 = q[4] ? (e2.x > e1.x ? Math.round(m.x) + 1 : Math.round(m.x) - wide * u - 1) : Math.round(m.x - wide * u / 2), out = { word: word, u: u, x0: x0, x1: x0 + wide * u, letters: [] }, at = 0, wall = q[2] ? 0 : 1;
      for (var i = 0; i < word.length; i++) {
        var g = GLYPH[word[i]] || GLYPH[' '], gx = x0 + at * u, c = Math.round(gx + g[0].length * u / 2); at += g[0].length + 1;
        if (word[i] === ' ' || c < 0 || c >= W || which[c] !== wall) continue;
        var gy = Math.round((yt[c] + yb[c]) / 2 - 2.5 * u); out.letters.push([word[i], gx, gy]);
        for (var r = 0; r < 5; r++) for (var k = 0; k < g[r].length; k++) if (g[r].charAt(k) === '1') for (var a = 0; a < u; a++) for (var b = 0; b < u; b++) { var px = gx + k * u + b, py = gy + r * u + a; if (px >= 0 && px < W && py >= 0 && py < H) buf[py * W + px] = ink; }
      }
      if (out.letters.length) SIGNS.push(out);
    });
  }
  S.signs = function(){ return SIGNS; };
  /* cameras going off in the stands: a cross of white for a blink */
  function flashes(t, n){
    var b = Math.floor(t * 9); if (t * 9 - b > 0.45) return;
    for (var i = 0; i < n; i++) { var q = ih(b, i * 7 + 1), x = 2 + q % Math.max(1, W - 4), y = 2 + (q >>> 11) % Math.max(1, Math.floor(yt[x]) - 3); if (y < yt[x] - 2) { rect(x - 1, y, 3, 1, '#ffffff'); rect(x, y - 1, 1, 3, '#ffffff'); } }
  }

  /* ── marks on the floor, under everybody ── */
  function dim(p, k){ var c = buf[p]; buf[p] = ((255 << 24) | ((((c >>> 16) & 255) * k) << 16) | ((((c >>> 8) & 255) * k) << 8) | ((c & 255) * k)) >>> 0; }
  /* THE SHADOW: one hard blob, smaller the higher he is */
  function shadow(x, y, ft, z){
    var p = S.at(x, y, 0); if (p.d < 1) return;
    var rx = Math.max(1.5, ft * p.s * Math.max(0.5, 1 - (z || 0) * 0.09)), ry = Math.max(1, rx * clamp(cam.h / p.d, 0.16, 0.8));
    for (var j = Math.floor(-ry); j <= ry; j++) { var q = 1 - (j / ry) * (j / ry); if (q <= 0) continue; var hw = Math.round(rx * Math.sqrt(q)), Y = Math.round(p.y) + j; if (Y < 0 || Y >= H) continue;
      for (var i = Math.max(0, Math.round(p.x) - hw); i <= Math.min(W - 1, Math.round(p.x) + hw); i++) dim(Y * W + i, 0.52); }
  }
  function plot(x, y, n, c){ x = Math.round(x - (n - 1) / 2); y = Math.round(y - (n - 1) / 2); for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) { var X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < W && Y < H) buf[Y * W + X] = c; } }
  /* a ring round a man's feet, thick enough to see, broken when dash is set */
  function ring(x, y, ft, col, dash){
    var c = hex(col), p = S.at(x, y, 0); if (p.d < 1) return;
    var n = Math.max(24, Math.round(ft * p.s * 7)), th = Math.max(1, Math.round(p.s * 0.17));
    for (var i = 0; i < n; i++) { if (dash && Math.floor(i / n * 16) & 1) continue; var a = i / n * Math.PI * 2, q = S.at(x + Math.cos(a) * ft, y + Math.sin(a) * ft, 0); plot(q.x, q.y, th, c); }
  }
  /* a dashed line along the floor from a to b; run slides the dashes along it */
  function path(ax, ay, bx, by, col, run){
    var c = hex(col), L = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay)), n = Math.ceil(L * 14);
    for (var i = 0; i <= n; i++) { var u = i / n, m = u * L - (run || 0); if (((m % 1.8) + 1.8) % 1.8 > 1.05) continue; var q = S.at(ax + (bx - ax) * u, ay + (by - ay) * u, 0); if (q.d > 1) plot(q.x, q.y, Math.max(1, Math.round(q.s * 0.16)), c); }
  }

  /* ── things that stand on it, drawn far to near ── */
  /* mesh: 1 lets half of what is behind him through, a pixel in two, and 2 three
     quarters of it, for a man so near the camera that he is most of the picture */
  function blit(s, x, y, mesh){
    x = Math.round(x) - Math.round(s.ax); y = Math.round(y) - Math.round(s.ay);
    var j0 = Math.max(0, -y), j1 = Math.min(s.h, H - y), i0 = Math.max(0, -x), i1 = Math.min(s.w, W - x), d = s.d;
    for (var j = j0; j < j1; j++) { var p = (y + j) * W + x + i0, q = j * s.w + i0; for (var i = i0; i < i1; i++, p++, q++) { var c = d[q]; if (c && !(mesh && (mesh === 2 ? !((i + x) & 1) || (j + y) & 1 : (i + j + x + y) & 1))) buf[p] = c; } }
  }
  /* a man at a spot, z feet off it, facing a way (the camera's own angles: 0
     is up the floor). Gives where he was drawn. */
  function man(K, pose, x, y, z, face, o){
    var p = S.at(x, y, 0); if (p.d < 2) return null;
    o = o || {};
    var big = o.big || 1, was = o.id && HELD[o.id], h = stepH(clamp(6.6 * p.s * big, 8, 170), was && was.h), dir = side8(cam, x, y, face), a = manArt(K, pose, dir, h, !!was && !o.first && SPENT > 0), fy = p.y - (z || 0) * p.s;
    /* A FRAME PAINTS ONLY SO MANY NEW SPRITES. Ten men can all want one at
       once (a shot goes up): past a few, the rest hold the one they are in for a
       frame. You never do. */
    if (!a) { a = was.K === K && Math.abs(was.h - h) < h * 0.4 ? was.a : manArt(K, pose, dir, h); LATE++; } else if (o.id) HELD[o.id] = { a: a, K: K, h: h };
    var D = dirs(cam), m = { x: p.x, y: p.y, fy: fy, s: p.s, d: p.d, h: h, top: fy - a.ay, dir: dir, art: a, mesh: false };
    /* a hand of his (2 is between them), as a spot in the building: across from
       him and up, at his own distance. in is whether his body is in front of it. */
    m.hand = function(sd){ var q = sd === 2 ? [(a.rh[0] + a.lh[0]) / 2, (a.rh[1] + a.lh[1]) / 2, (a.rh[2] + a.lh[2]) / 2] : sd < 0 ? a.lh : a.rh, across = q[0] / p.s; return { x: x + D.rx * across, y: y + D.ry * across, z: (z || 0) - q[1] / p.s, behind: q[2] < -1.2 * p.s * big * 0.1 }; };
    list.push({ d: p.d, go: function(){ blit(a, p.x, fy, m.mesh); } });
    return m;
  }
  /* the ball: by is how much nearer than its spot it is drawn (a hand's ball is
     over the man, or behind him) */
  function ball(x, y, z, spin, by, r){
    var p = S.at(x, y, z); if (p.d < 1.5) return null;
    list.push({ d: p.d - (by == null ? 0.35 : by), go: function(){ var a = ballArt(clamp((r || 0.47) * p.s, 1.5, 24), spin); blit(a, p.x, p.y); } });
    return { x: p.x, y: p.y, s: p.s };
  }
  /* an upright panel between two spots on the floor, z0 to z1 high: solid, or
     laid over what is behind it (mix 0 to 1) */
  function panel(ax, ay, bx, by, z0, z1, col, mx){
    var a = S.at(ax, ay, 0), b = S.at(bx, by, 0), c = hex(col); if (a.d < 1 || b.d < 1) return; if (a.x > b.x) { var q = a; a = b; b = q; }
    var x0 = Math.max(0, Math.round(a.x)), x1 = Math.min(W - 1, Math.max(x0, Math.round(b.x) - 1)), n = Math.max(1, b.x - a.x);
    for (var x = x0; x <= x1; x++) { var s = a.s + (b.s - a.s) * clamp((x + 0.5 - a.x) / n, 0, 1), y0 = Math.max(0, Math.round(cam.hy + s * (cam.h - z1))), y1 = Math.min(H - 1, Math.round(cam.hy + s * (cam.h - z0)));
      for (var y = y0, p = y0 * W + x; y <= y1; y++, p += W) buf[p] = mx ? blend(buf[p], c, mx) : c; }
  }
  function blend(a, b, k){ var r = (a & 255) + ((b & 255) - (a & 255)) * k, gg = ((a >>> 8) & 255) + (((b >>> 8) & 255) - ((a >>> 8) & 255)) * k, bb = ((a >>> 16) & 255) + (((b >>> 16) & 255) - ((a >>> 16) & 255)) * k; return ((255 << 24) | (bb << 16) | (gg << 8) | r) >>> 0; }
  function line(a, b, th, col){ var n = Math.max(1, Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)))), c = hex(col); for (var i = 0; i <= n; i++) plot(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, th, c); }
  /* THE BASKET. H is what it is doing: { gold, snap, shake, clock, hot }. The
     base and the glass stand behind the rim, the front of the rim and the net
     in front of a ball that is dropping through it. */
  function hoop(o){
    o = o || {};
    var sh = o.shake || 0, home = rgb(colours.c1 || '#c8102e'), hx = function(c){ return '#' + c.map(function(v){ v = clamp(Math.round(v), 0, 255); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); };
    if (home[0] + home[1] + home[2] < 90) home = [58, 62, 86];
    var pad = hx(home), padLo = hx(mixc(home, [10, 10, 24], 0.45)), at = function(x, y, z){ return S.at(x, y, z + (z > 6 ? sh * 0.12 : 0)); };
    var g0 = S.at(0, 4, 11), rim = at(RIM.x, RIM.y, RIMZ);
    list.push({ d: S.at(0, -4.4, 0).d, go: function(){
      panel(-1.5, -4.2, 1.5, -4.2, 0, 3.6, pad); panel(1.5, -6.6, 1.5, -4.2, 0, 3.6, padLo); panel(-1.5, -6.6, -1.5, -4.2, 0, 3.6, padLo);
      panel(-1.5, -4.2, 1.5, -4.2, 3.2, 3.6, '#eef0f8');
      line(S.at(0, -4.8, 3.4), S.at(0, 3.4, 11), Math.max(2, Math.round(g0.s * 0.5)), '#121022'); line(S.at(0, -4.8, 3.4), S.at(0, 3.4, 11), Math.max(1, Math.round(g0.s * 0.3)), '#5a648c');
    } });
    list.push({ d: S.at(0, 4, 0).d, go: function(){
      var th = Math.max(1, Math.round(g0.s * 0.14)), rail = o.hot ? '#ff4b4b' : '#ffffff';
      panel(-3, 4, 3, 4, 9, 12.7, '#cfe2ff', 0.34);
      var box = function(x0, x1, z0, z1, t, c){ var a = at(x0, 4, z0), b = at(x1, 4, z0), e = at(x0, 4, z1), d = at(x1, 4, z1); line(a, b, t, c); line(e, d, t, c); line(a, e, t, c); line(b, d, t, c); };
      box(-3.02, 3.02, 8.95, 12.75, th + 2, '#121022'); box(-3, 3, 9, 12.7, th, rail); box(-1, 1, 10, 11.5, Math.max(1, th - 1), rail);
      panel(-3.1, 4, 3.1, 4, 8.6, 9, pad);
      /* the clock, on top of the glass */
      panel(-1.5, 4, 1.5, 4, 13.1, 15.2, '#0b0a16');
      /* from the far end of the floor a tenth does not fit, and the box went
         black: it says the whole seconds instead */
      if (o.clock) { var c0 = at(0, 4, 14.15), u = Math.max(1, Math.floor(3 * c0.s / 14)), say = String(o.clock), wd = widthOf(say) * u; if (wd >= 3 * c0.s && say.indexOf('.') > 0) { say = say.split('.')[0]; wd = widthOf(say) * u; } S.clockSays = wd < 3 * c0.s ? say : ''; if (wd < 3 * c0.s) digits(say, Math.round(c0.x - wd / 2), Math.round(c0.y - 2.5 * u), u, '#ff5a3c'); }
      loop(rim, true, o); net(o);
    } });
    list.push({ d: S.at(RIM.x, RIM.y + 0.8, 0).d - 0.01, go: function(){ if (o.through || o.snap > 1) net(o); loop(rim, false, o); } });
    return { x: rim.x, y: rim.y, s: rim.s };
    function loop(r, backHalf, q){
      var col = hex(q.gold ? '#ffd166' : backHalf ? '#b8420f' : '#ff6a1f'), n = Math.max(16, Math.round(r.s * 5)), th = Math.max(1, Math.round(r.s * (q.gold ? 0.2 : 0.14)));
      var D = dirs(cam);
      for (var i = 0; i <= n; i++) { var a = i / n * Math.PI, lx = Math.cos(a) * 0.78, ly = Math.sin(a) * 0.78 * (backHalf ? 1 : -1), p = at(RIM.x + D.rx * lx + D.fx * ly, RIM.y + D.ry * lx + D.fy * ly, RIMZ); plot(p.x, p.y, th, col); }
      if (backHalf) line(at(0, 4, RIMZ), at(0, RIM.y - 0.78, RIMZ), th, '#b8420f');
    }
    function net(q){
      var D = dirs(cam), len = 1.55 * (q.snap || 1), th = 1, pt = function(a, k){ var r0 = 0.74 - 0.34 * k, lx = Math.cos(a) * r0, ly = Math.sin(a) * r0; return at(RIM.x + D.rx * lx - D.fx * ly, RIM.y + D.ry * lx - D.fy * ly, RIMZ - len * k); };
      var N = rim.s > 7 ? 6 : 4;
      for (var i = 0; i <= N; i++) { var a = Math.PI * i / N, a2 = Math.PI * Math.min(N, i + 1) / N, a0 = Math.PI * Math.max(0, i - 1) / N; line(pt(a, 0), pt(a2, 0.55), th, '#e8ecf6'); line(pt(a, 0), pt(a0, 0.55), th, '#c2c9de'); line(pt(a, 0.55), pt(a, 1), th, '#dfe4f2'); }
    }
  }
  function flush(){ list.sort(function(a, b){ return b.d - a.d; }); for (var i = 0; i < list.length; i++) list[i].go(); list = []; }

  /* ── flat things, over the picture ── */
  function rect(x, y, w, h, col){ var c = hex(col), x0 = Math.max(0, Math.round(x)), y0 = Math.max(0, Math.round(y)), x1 = Math.min(W, Math.round(x) + Math.round(w)), y1 = Math.min(H, Math.round(y) + Math.round(h)); for (var j = y0; j < y1; j++) buf.fill(c, j * W + x0, Math.max(j * W + x0, j * W + x1)); }
  /* an arrow pointing down at x, y, n rows of it, with a dark line round it */
  function tri(x, y, n, col){ x = Math.round(x); y = Math.round(y); for (var i = -1; i <= n + 1; i++) rect(x - (n - i) - 2, y - n * 1 + i - 1, (n - i) * 2 + 5, 1, '#120c1a'); for (var j = 0; j < n; j++) rect(x - (n - 1 - j), y - n + j, (n - 1 - j) * 2 + 1, 1, col); }
  function widthOf(t){ var n = -1; String(t).split('').forEach(function(ch){ if (GLYPH[ch]) n += GLYPH[ch][0].length + 1; }); return n; }
  function digits(t, x, y, u, col){ String(t).split('').forEach(function(ch){ var gl = GLYPH[ch]; if (!gl) return; gl.forEach(function(r, j){ for (var i = 0; i < r.length; i++) if (r.charAt(i) === '1') rect(x + i * u, y + j * u, u, u, col); }); x += (gl[0].length + 1) * u; }); }
  return S;
}

var api = { API_VERSION: 1, GLYPH: GLYPH, DIST: DIST, HIGH: HIGH, LAT: LAT, behind: behind, lean: lean, hidden: hidden, wide: wide, holds: holds, keepRim: keepRim, yawAt: yawAt, side8: side8, make: make, tex: tex, project: project, dirs: dirs, ballArt: ballArt, manArt: manArt, stepH: stepH, RIM: RIM, RIMZ: RIMZ, XB: XB, YB: YB, HB: HB, made: function(){ return MADE; }, cached: function(){ return MEN.size; }, spent: function(){ return SPENT; } };
if (root) root.RTF_3P = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
