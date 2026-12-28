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
  r = clamp(Math.round(r * 2) / 2, 1.5, 34); spin = ((spin | 0) % 4 + 4) % 4;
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
var MEN = new Map(), HAVE = 0, MAXPX = 9e6, SPENT = 0, LATE = 0;   /* kept by how many pixels they are: 36 MB of them */
function stepH(h, was){ var q = h < 36 ? 2 : h < 72 ? 3 : h < 124 ? 5 : 7; if (was && Math.abs(h - was) < q * 0.8) return was; return Math.round(h / q) * q; }
function manArt(K, pose, dir, h, peek){
  var k = K.key + '|' + pose + '|' + dir + '|' + h, s = MEN.get(k);
  if (s) return s;
  if (peek) return null;
  s = M.paint(K, pose, dir, h); SPENT++;
  keep(k, s);
  return s;
}

/* HOW BIG A PIXEL OF THE PICTURE IS, in the screen's own: about one and a third
   CSS pixels on a phone and two on a desk (it was two and a third, and three,
   until the owner asked for a ton more detail, 2026-12-24). A man is about 150
   of them tall. The possession and the one-press moments ask here, so they are
   always the same picture. */
function cellOf(desk, dpr){ return desk ? Math.max(1, Math.round(2 * dpr)) : Math.max(2, Math.round(1.34 * dpr)); }

/* a sprite k times the size, nearest pixel: a stand in, never kept */
function sized(s, k){
  var w = Math.max(1, Math.round(s.w * k)), h = Math.max(1, Math.round(s.h * k)), d = new Uint32Array(w * h), at = function(p){ return p && [p[0] * k, p[1] * k, p[2] * k]; };
  for (var y = 0; y < h; y++) { var r = Math.min(s.h - 1, (y / k) | 0) * s.w; for (var x = 0; x < w; x++) d[y * w + x] = s.d[r + Math.min(s.w - 1, (x / k) | 0)]; }
  return { w: w, h: h, d: d, ax: s.ax * k, ay: s.ay * k, rh: at(s.rh), lh: at(s.lh), rf: at(s.rf), lf: at(s.lf) };
}
/* THE OTHER NINE ARE PAINTED BESIDE THE GAME (2026-12-24). A man with this much
   on him is close to a millisecond on a desk and four on a slow phone, and a
   stride is twelve of them. So one worker paints them (courtman.js, the same
   paint, the same pixels) while the frame goes on without waiting: he is in the
   nearest frame there is until his comes back, a frame or two later. What is on
   the floor now goes first, newest first, and the list a possession reads ahead
   goes in the gaps. No worker, or one that fails: they are painted here, a
   couple a frame, as they always were. */
var DRAWING = false, WK = null, WKOK = typeof Worker !== 'undefined' && typeof Blob !== 'undefined' && !!root && !!M.SRC, SENT = {}, ASKED = {}, NOW = [], AHEAD = [], OUT_ = 0;
function keep(k, s){ if (MEN.has(k)) return; MEN.set(k, s); HAVE += s.w * s.h; while (HAVE > MAXPX) { var o = MEN.keys().next().value, was = MEN.get(o); HAVE -= was.w * was.h; MEN.delete(o); } }
function worker(){
  if (WK || !WKOK) return WK;
  try {
    var u = URL.createObjectURL(new Blob(['importScripts(' + JSON.stringify(M.SRC) + ');var K={};onmessage=function(e){var o=[],t=[];e.data.forEach(function(q){if(q.kit)K[q.id]=q.kit;var a=RTF_COURTMAN.paint(K[q.id],q.pose,q.dir,q.h);a.k=q.k;o.push(a);t.push(a.d.buffer)});postMessage(o,t)}'], { type: 'text/javascript' }));
    WK = new Worker(u);
    WK.onmessage = function(e){ OUT_ = 0; e.data.forEach(function(a){ delete ASKED[a.k]; keep(a.k, a); }); if (!NOW.length) pump(); };
    WK.onerror = function(){ WKOK = false; try { WK.terminate(); } catch (x) {} WK = null; ASKED = {}; NOW = []; OUT_ = 0; };
  } catch (x) { WKOK = false; WK = null; }
  return WK;
}
/* a message costs the page more than the sprite in it is worth, so they go a
   handful at a time, one lot out at once: at the end of a frame, or when the
   last lot is back and nobody on the floor is waiting */
function pump(){
  if (!WK || OUT_) return;
  var out = [], n = NOW.length ? 8 : 5;
  while (out.length < n && NOW.length) {
    var q = NOW.pop(); if (MEN.has(q.k)) { delete ASKED[q.k]; continue; }
    ASKED[q.k] = 1; out.push({ id: q.K.id, kit: SENT[q.K.id] ? 0 : q.K, k: q.k, pose: q.pose, dir: q.dir, h: q.h }); SENT[q.K.id] = 1;
  }
  var quiet = !out.length; while (quiet && out.length < n && AHEAD.length) { var z = AHEAD.shift(); if (MEN.has(z.k) || ASKED[z.k]) continue; ASKED[z.k] = 1; out.push({ id: z.K.id, kit: SENT[z.K.id] ? 0 : z.K, k: z.k, pose: z.pose, dir: z.dir, h: z.h }); SENT[z.K.id] = 1; }
  if (out.length) { OUT_ = 1; WK.postMessage(out); }
}
function artKey(K, pose, dir, h){ return K.key + '|' + pose + '|' + dir + '|' + h; }
/* ask for one (soon: after what is wanted now): true if there is somebody to ask */
function ask(K, pose, dir, h, soon){
  if (!worker()) return false;
  var k = artKey(K, pose, dir, h); if (MEN.has(k) || ASKED[k]) return true;
  ASKED[k] = 1; NOW[soon ? 'unshift' : 'push']({ k: k, K: K, pose: pose, dir: dir, h: h }); while (NOW.length > 24) delete ASKED[NOW.shift().k];
  if (!DRAWING) pump(); return true;
}
/* is it painted? If not it is asked for, and whoever wants it does without */
function ready(K, pose, dir, h){ if (MEN.has(artKey(K, pose, dir, h))) return true; ask(K, pose, dir, h); return false; }
/* a list to paint ahead ([kit, pose, side, height] each), in its order: how many
   are still to come, or -1 if there is no worker to give them to */
function ahead(list){ if (!worker()) return -1; if (list) { AHEAD = list.map(function(q){ return { k: artKey(q[0], q[1], q[2], q[3]), K: q[0], pose: q[1], dir: q[2], h: q[3] }; }); pump(); } return AHEAD.length; }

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
  var HELD = {}, U = 1, yb = null, yt = null, tw = null, uw = null, which = null;
  var S = { w: 0, h: 0, cell: 1, tex: function(){ return TX; },
    /* the picture for a box of the page: a cell is `cell` of the screen's own
       pixels, a whole number, and the canvas runs a hair past the box rather
       than ever being stretched to fit it */
    size: function(cssW, cssH, dpr, cell){
      W = S.w = Math.ceil(cssW * dpr / cell); H = S.h = Math.ceil(cssH * dpr / cell); S.cell = cell; S.dpr = dpr; U = S.u = Math.max(1, Math.round((cssW >= 760 ? 3 : 2.33) * dpr / cell));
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
    SPENT = 0; DRAWING = true; cam = c; o = o || {};
    list = [];
    var D = dirs(cam), f = cam.f, h = cam.h, hy = cam.hy, X = cam.x, Y = cam.y, x, y, k;
    var up = o.up || 0, tb = Math.floor((o.t || 0) * 7), CRa = TX.crowd[0], CRb = TX.crowd[1];
    /* where each column's floor stops and its wall starts */
    var lowest = 0;
    for (x = 0; x < W; x++) {
      var l = (x + 0.5 - cam.cx) / f, odd = x & 1, dx = D.fx + D.rx * l, dy = D.fy + D.ry * l;
      var t1 = dy < -1e-4 ? (YB - Y) / dy : 1e6, t2 = dx > 1e-4 && X < XB ? (XB - X) / dx : dx < -1e-4 && X > -XB ? (-XB - X) / dx : 1e6, back = t1 < t2, t = back ? t1 : t2;
      tw[x] = t; which[x] = back ? 0 : 1; uw[x] = back ? X + t * dx : Y + t * dy;
      yb[x] = hy + f * h / t; yt[x] = hy + f * (h - HB) / t; if (yb[x] > lowest) lowest = yb[x];
      /* the stands, up two slopes: whichever this line of sight meets first */
      var v1 = -dy, v2 = Math.abs(dx), stop = Math.min(H, Math.ceil(yt[x] - 0.5)), a1 = h - HB + t1 * v1 * RISE, a2 = h - HB + t2 * v2 * RISE, ok1 = t1 < 1e5, ok2 = t2 < 1e5, p = x;
      /* the two slopes meet once down a column, so it is one run up each and
         one division a pixel, not two */
      /* THE STANDS ARE DRAWN IN BIGGER PIXELS THAN THE MEN, two across and two
         down: they are far off, a crowd is most of what a frame costs, and it is
         what a man in front of it stands off */
      var b1 = v1 * RISE, b2 = v2 * RISE, turn = 0, low = Math.min(H, stop + 2);
      if (ok1 && ok2) { var ks = (a2 * b1 - a1 * b2) / (a1 - a2 || 1e-9); turn = Math.max(0, Math.min(stop, Math.ceil(ks * f + hy - 0.5))); }
      for (var run = odd ? 2 : 0; run < 2; run++) {
        var y0r = run ? turn & -2 : 0, y1r = run ? low : turn & -2; if (y1r <= y0r) continue;
        var ymid = ((y0r + y1r) / 2 + 0.5 - hy) / f, m1 = ok1 && ymid + b1 > 1e-4 ? a1 / (ymid + b1) : 1e6, m2 = ok2 && ymid + b2 > 1e-4 ? a2 / (ymid + b2) : 1e6, one = m1 < m2;
        var a0 = one ? a1 : a2, b0 = one ? b1 : b2, t0 = one ? t1 : t2, vw = (one ? v1 : v2) * RW * CT, du0 = (one ? dx : dy) * CT, u00 = ((one ? X + 60 : Y + 33) + 1120) * CT;
        for (y = y0r, p = y * W + x; y < y1r; y += 2, p += W * 2) {
          var qd = (y + 1 - hy) / f + b0, fan = 0xff261512; if (qd >= 1e-4 && (m1 <= 9e5 || m2 <= 9e5)) {
          var dd = a0 / qd, cy = ((dd - t0) * vw) | 0, cx = ((u00 + dd * du0) | 0) % CW; if (cy >= CH) cy = CH - 1; else if (cy < 0) cy = 0; if (cx < 0) cx += CW;
          fan = (up && ((ih((cx / 7) | 0, tb) & 255) < up * 200) ? CRb : CRa)[(CH - 1 - cy) * CW + cx]; }
          buf[p] = fan; if (x + 1 < W) buf[p + 1] = fan;
          if (y + 1 < H) { buf[p + W] = fan; if (x + 1 < W) buf[p + W + 1] = fan; }
        }
      }
      /* the board */
      var from = Math.max(0, stop), to = Math.min(H, Math.ceil(yb[x] - 0.5)), BD = back ? TX.board : TX.side, bu = ((uw[x] + 240 + (back ? 0.5 * (uw[x] < 0 ? 1 : -1) : -6)) * BT | 0) % BW, zs = t / f * BT; if (bu < 0) bu += BW;
      p = from * W + x;
      for (y = from; y < to; y++, p += W) { var bz = (h * BT - (y + 0.5 - hy) * zs) | 0; bz = bz < 0 ? 0 : bz >= BH ? BH - 1 : bz; buf[p] = BD[(BH - 1 - bz) * BW + bu]; }
    }
    paveUnder(lowest);
    signs();
  }
  /* the floor, a row at a time (its own function, so the browser warms the two up
     apart: one that meets a camera it has not seen starts over cold) */
  function paveUnder(lowest){
    var D = dirs(cam), f = cam.f, h = cam.h, hy = cam.hy, y;
    for (y = Math.max(0, Math.floor(hy) + 1); y < H; y++) {
      /* FAR OFF, A ROW OF THE PICTURE STEPS OVER MORE FLOOR THAN A LINE IS WIDE, so
         a line across it came and went as the camera moved. Those rows are read
         twice, half a row apart, and the brighter of the two is kept. */
      var far = f * h / (y + 0.5 - hy); if (far > 220 || far <= 0) continue;
      var twice = far * far / f / h * T > 2;
      row(D, y, twice ? y + 0.25 : y + 0.5, false, lowest); if (twice) row(D, y, y + 0.75, true, lowest);
    }
  }
  function row(D, y, at, second, lowest){
    var f = cam.f, h = cam.h, hy = cam.hy, X = cam.x, Y = cam.y, WW = W, B0 = buf, YB0 = yb, x, p;
    var d = f * h / Math.max(0.1, at - hy), s = d / f, x0 = X + D.fx * d + D.rx * s * (0.5 - cam.cx), y0 = Y + D.fy * d + D.ry * s * (0.5 - cam.cx), sx = D.rx * s, sy = D.ry * s;
    var foot = Math.sqrt(s * T * (d * s / h) * T), skip = d * s / h * T, lv = foot > 5 || skip > 5 ? 2 : foot > 2.4 || skip > 2 ? 1 : 0, FL = TX.floor[lv], TT = T / (1 << lv), fw = FW >> lv, fh = FH >> lv;
    var u0 = (x0 - X0) * TT, w0 = (y0 - FY0) * TT, du = sx * TT, dw = sy * TT, mir = (94 - 2 * FY0) * TT;
    p = y * WW;
    if (!second && y >= lowest + 1 && s * TT < 0.55) {   /* near enough that a texel is two pixels wide: two at a time */
      var d2 = du * 2, w2 = dw * 2, end = p + WW;
      for (; p < end; p += 2, u0 += d2, w0 += w2) {
        var un = u0 | 0, wn = w0 | 0; if (wn >= fh) { wn = (mir - w0) | 0; if (wn >= fh) wn = fh - 1; } if (wn < 0) wn = 0; if (un < 0) un = 0; else if (un >= fw) un = fw - 1;
        var tx1 = FL[wn * fw + un]; B0[p] = tx1; if (p + 1 < end) B0[p + 1] = tx1;
      }
      return;
    }
    if (!second && y >= lowest + 1) {   /* clear of the walls: nothing to ask but where it is */
      for (x = 0; x < WW; x++, p++, u0 += du, w0 += dw) {
        var uf = u0 | 0, wf = w0 | 0; if (wf >= fh) { wf = (mir - w0) | 0; if (wf >= fh) wf = fh - 1; } if (wf < 0) wf = 0; if (uf < 0) uf = 0; else if (uf >= fw) uf = fw - 1;
        B0[p] = FL[wf * fw + uf];
      }
      return;
    }
    for (x = 0; x < WW; x++, p++, u0 += du, w0 += dw) {
      if (y + 0.5 < YB0[x]) continue;
      var ui = u0 | 0, wi = w0 | 0; if (wi >= fh) { wi = (mir - w0) | 0; if (wi < 0) wi = 0; if (wi >= fh) wi = fh - 1; } else if (wi < 0) wi = 0;
      if (ui < 0) ui = 0; else if (ui >= fw) ui = fw - 1;
      var tx2 = FL[wi * fw + ui]; if (!second || (tx2 & 0xff00) > (B0[p] & 0xff00)) B0[p] = tx2;
    }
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
      /* and clear of the stanchion, which stands five feet in front of the board
         and so is over to one side of it from anywhere but straight on */
      var pads = q[4] ? [[-1.5, -4.2], [1.5, -4.2], [-1.5, -6.6], [1.5, -6.6]].map(function(c){ return S.at(c[0], c[1], 1).x; }) : null, clearL = pads && Math.min(m.x, Math.min.apply(null, pads)), clearR = pads && Math.max(m.x, Math.max.apply(null, pads));
      var x0 = q[4] ? (e2.x > e1.x ? Math.round(clearR) + 1 + U : Math.round(clearL) - wide * u - 1 - U) : Math.round(m.x - wide * u / 2), out = { word: word, u: u, x0: x0, x1: x0 + wide * u, letters: [] }, at = 0, wall = q[2] ? 0 : 1;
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
    for (var i = 0; i < n; i++) { var q = ih(b, i * 7 + 1), x = 2 + q % Math.max(1, W - 4), y = 2 + (q >>> 11) % Math.max(1, Math.floor(yt[x]) - 3); if (y < yt[x] - 2) { rect(x - U, y, 3 * U, U, '#ffffff'); rect(x, y - U, U, 3 * U, '#ffffff'); } }
  }

  /* ── marks on the floor, under everybody ── */
  function dim(p, k){ var c = buf[p]; buf[p] = ((255 << 24) | ((((c >>> 16) & 255) * k) << 16) | ((((c >>> 8) & 255) * k) << 8) | ((c & 255) * k)) >>> 0; }
  /* THE SHADOW: dark under him and soft at the edge (three steps, and the last of
     them a pixel in two), smaller and lighter the higher he is */
  function shadow(x, y, ft, z){
    var p = S.at(x, y, 0); if (p.d < 1) return;
    var rx = Math.max(1.5, ft * p.s * Math.max(0.5, 1 - (z || 0) * 0.09)), ry = Math.max(1, rx * clamp(cam.h / p.d, 0.16, 0.8));
    rx *= 1.12; ry *= 1.12; var X0 = Math.round(p.x), up = Math.min(0.2, (z || 0) * 0.05);
    for (var j = Math.floor(-ry); j <= ry; j++) { var a = (j / ry) * (j / ry), q = 1 - a; if (q <= 0) continue; var hw = Math.round(rx * Math.sqrt(q)), Y = Math.round(p.y) + j; if (Y < 0 || Y >= H) continue;
      for (var i = Math.max(-X0, -hw); i <= hw && X0 + i < W; i++) { var e = a + (i / rx) * (i / rx); if (e > 0.82 && (i + j) & 1) continue; dim(Y * W + X0 + i, (e < 0.4 ? 0.46 : e < 0.66 ? 0.58 : 0.72) + up); } }
  }
  function plot(x, y, n, c){ x = Math.round(x - (n - 1) / 2); y = Math.round(y - (n - 1) / 2); if (x >= W || y >= H || x + n <= 0 || y + n <= 0) return; for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) { var X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < W && Y < H) buf[Y * W + X] = c; } }
  /* a ring round a man's feet, thick enough to see, broken when dash is set */
  function ring(x, y, ft, col, dash){
    var c = hex(col), p = S.at(x, y, 0); if (p.d < 1) return;
    /* a man under the camera's feet would have a ring thicker than he is, and a million plots of it */
    var n = clamp(Math.round(ft * p.s * 7), 24, 420), th = clamp(Math.round(p.s * 0.17), 1, 6);
    for (var i = 0; i < n; i++) { if (dash && Math.floor(i / n * 16) & 1) continue; var a = i / n * Math.PI * 2, q = S.at(x + Math.cos(a) * ft, y + Math.sin(a) * ft, 0); plot(q.x, q.y, th, c); }
  }
  /* a dashed line along the floor from a to b; run slides the dashes along it */
  function path(ax, ay, bx, by, col, run){
    var c = hex(col), L = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay)), n = Math.ceil(L * 14);
    for (var i = 0; i <= n; i++) { var u = i / n, m = u * L - (run || 0); if (((m % 1.8) + 1.8) % 1.8 > 1.05) continue; var q = S.at(ax + (bx - ax) * u, ay + (by - ay) * u, 0); if (q.d > 1) plot(q.x, q.y, clamp(Math.round(q.s * 0.16), 1, 6), c); }
  }

  /* ── things that stand on it, drawn far to near ── */
  /* mesh: 1 lets half of what is behind him through, a pixel in two, and 2 three
     quarters of it, for a man so near the camera that he is most of the picture.
     under: a man already drawn (what man() gave). He is only let through where he is
     standing, and the one in front is solid everywhere else: there is something in
     how that one stands that you have to see */
  function blit(s, x, y, mesh, under){
    x = Math.round(x) - Math.round(s.ax); y = Math.round(y) - Math.round(s.ay);
    var j0 = Math.max(0, -y), j1 = Math.min(s.h, H - y), i0 = Math.max(0, -x), i1 = Math.min(s.w, W - x), d = s.d;
    if (!mesh) { for (var j2 = j0; j2 < j1; j2++) { var p2 = (y + j2) * W + x + i0, q2 = j2 * s.w + i0, e2 = j2 * s.w + i1; for (; q2 < e2; q2++, p2++) { var c2 = d[q2]; if (c2) buf[p2] = c2; } } return; }
    if (under) {
      var U2 = under.art, ux = x - Math.round(under.x) + Math.round(U2.ax), uy = y - Math.round(under.fy) + Math.round(U2.ay);
      for (var j3 = j0; j3 < j1; j3++) for (var i3 = i0, p3 = (y + j3) * W + x + i0, q3 = j3 * s.w + i0; i3 < i1; i3++, p3++, q3++) { var c3 = d[q3], a3 = i3 + ux, b3 = j3 + uy; if (c3 && !((i3 + j3 + x + y) & 1 && a3 >= 0 && b3 >= 0 && a3 < U2.w && b3 < U2.h && U2.d[b3 * U2.w + a3])) buf[p3] = c3; }
      return;
    }
    for (var j = j0; j < j1; j++) { var p = (y + j) * W + x + i0, q = j * s.w + i0; for (var i = i0; i < i1; i++, p++, q++) { var c = d[q]; if (c && !(mesh && (mesh === 2 ? !((i + x) & 1) || (j + y) & 1 : (i + j + x + y) & 1))) buf[p] = c; } }
  }
  /* a man at a spot, z feet off it, facing a way (the camera's own angles: 0
     is up the floor). Gives where he was drawn. */
  function man(K, pose, x, y, z, face, o){
    var p = S.at(x, y, 0); if (p.d < 2) return null;
    o = o || {};
    var big = o.big || 1, was = o.id && HELD[o.id], h = stepH(clamp(6.6 * p.s * big, 8, 240), was && was.h), since = was ? was.n + 1 : 9, dir = side8(cam, x, y, face), fy = p.y - (z || 0) * p.s;
    /* a size up and straight back down is a flicker: one step waits for the last
       one to settle (a tenth of a second), and a real jump does not wait */
    if (was && h !== was.h && since < 6 && Math.abs(h - was.h) <= (Math.max(h, was.h) < 72 ? 3 : Math.max(h, was.h) < 124 ? 5 : 7)) h = was.h;
    if (!was || h !== was.h) since = 0;
    /* A FRAME PAINTS ONLY SO MANY NEW SPRITES. Ten men can all want one at
       once (a shot goes up). You always get yours, and the step after anybody's
       is asked for ahead. Everybody else's comes from the worker (or, with none,
       is painted here while the frame has painted fewer than two). Until it does
       he is in the pose without its half step, or the frame he was in, or that
       pose a size up or down, in that order: a man a frame behind is not seen,
       and a man a size off is. */
    var a = manArt(K, pose, dir, h, true), pl = M.plain(pose), q1 = h < 72 ? 3 : h < 124 ? 5 : 7, ah = h, nx = M.next(pose);
    if (!a) a = manArt(K, pose, dir, h, !!was && !o.first && (ask(K, pose, dir, h) || SPENT > (Math.abs(was.ah - h) > h * 0.1 ? 2 : 1)));
    if (nx) ask(K, nx, dir, h, true);
    if (!a) a = manArt(K, pl, dir, h, true);
    if (!a && was.K === K && was.ah === h) { a = was.a; LATE++; }
    if (!a) [h - q1, h + q1].forEach(function(z2){ if (!a && (a = manArt(K, pose, dir, z2, true) || manArt(K, pl, dir, z2, true))) ah = z2; });
    if (!a && was.K === K && Math.abs(was.ah - h) < h * 0.4) { a = was.a; ah = was.ah; LATE++; }
    /* a cut (the replay, a camera that jumps in): everybody is a new size at
       once. The first two are painted; the rest are the frame they were in, blown
       up or down a pixel at a time, for the frame or two theirs takes. */
    if (!a && was.K === K && WK && SPENT > 1) { a = sized(was.a, h / was.ah); LATE++; }
    if (!a) a = manArt(K, pose, dir, h);
    if (o.id) HELD[o.id] = { a: a, K: K, h: h, ah: ah, n: since };
    var D = dirs(cam), m = { x: p.x, y: p.y, fy: fy, s: p.s, d: p.d, h: h, ah: ah, top: fy - a.ay, dir: dir, art: a, mesh: false };
    /* a hand of his (2 is between them), as a spot in the building: across from
       him and up, at his own distance. in is whether his body is in front of it. */
    m.hand = function(sd){ var q = sd === 2 ? [(a.rh[0] + a.lh[0]) / 2, (a.rh[1] + a.lh[1]) / 2, (a.rh[2] + a.lh[2]) / 2] : sd < 0 ? a.lh : a.rh, across = q[0] / p.s; return { x: x + D.rx * across, y: y + D.ry * across, z: (z || 0) - q[1] / p.s, behind: q[2] < -1.2 * p.s * big * 0.1 }; };
    list.push({ d: p.d, go: function(){ blit(a, p.x, fy, m.mesh, m.under); } });
    return m;
  }
  /* the ball: by is how much nearer than its spot it is drawn (a hand's ball is
     over the man, or behind him) */
  function ball(x, y, z, spin, by, r){
    var p = S.at(x, y, z); if (p.d < 1.5) return null;
    list.push({ d: p.d - (by == null ? 0.35 : by), go: function(){ var a = ballArt(clamp((r || 0.47) * p.s, 1.5, 34), spin); blit(a, p.x, p.y); } });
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
      if (o.clock) { var c0 = at(0, 4, 14.15), say = String(o.clock), u = Math.max(1, Math.min(Math.floor(2.8 * c0.s / widthOf(say)), Math.floor(1.6 * c0.s / 5))), wd = widthOf(say) * u; if (wd >= 3 * c0.s && say.indexOf('.') > 0) { say = say.split('.')[0]; wd = widthOf(say) * u; } S.clockSays = wd < 3 * c0.s ? say : ''; if (wd < 3 * c0.s) digits(say, Math.round(c0.x - wd / 2), Math.round(c0.y - 2.5 * u), u, '#ff5a3c'); }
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
      var D = dirs(cam), len = 1.55 * (q.snap || 1), th = Math.max(1, Math.round(rim.s * 0.055)), pt = function(a, k){ var r0 = 0.74 - 0.34 * k, lx = Math.cos(a) * r0, ly = Math.sin(a) * r0; return at(RIM.x + D.rx * lx - D.fx * ly, RIM.y + D.ry * lx - D.fy * ly, RIMZ - len * k); };
      var N = rim.s > 7 ? 6 : 4;
      for (var i = 0; i <= N; i++) { var a = Math.PI * i / N, a2 = Math.PI * Math.min(N, i + 1) / N, a0 = Math.PI * Math.max(0, i - 1) / N; line(pt(a, 0), pt(a2, 0.55), th, '#e8ecf6'); line(pt(a, 0), pt(a0, 0.55), th, '#c2c9de'); line(pt(a, 0.55), pt(a, 1), th, '#dfe4f2'); }
    }
  }
  function flush(){ list.sort(function(a, b){ return b.d - a.d; }); for (var i = 0; i < list.length; i++) list[i].go(); list = []; DRAWING = false; pump(); }

  /* ── flat things, over the picture ── */
  function rect(x, y, w, h, col){ var c = hex(col), x0 = Math.max(0, Math.round(x)), y0 = Math.max(0, Math.round(y)), x1 = Math.min(W, Math.round(x) + Math.round(w)), y1 = Math.min(H, Math.round(y) + Math.round(h)); for (var j = y0; j < y1; j++) buf.fill(c, j * W + x0, Math.max(j * W + x0, j * W + x1)); }
  /* an arrow pointing down at x, y, n rows of it, with a dark line round it */
  function tri(x, y, n, col){ n *= U; x = Math.round(x); y = Math.round(y); for (var i = -U; i <= n + U; i++) rect(x - (n - i) - 1 - U, y - n * 1 + i - 1, (n - i) * 2 + 3 + 2 * U, 1, '#120c1a'); for (var j = 0; j < n; j++) rect(x - (n - 1 - j), y - n + j, (n - 1 - j) * 2 + 1, 1, col); }
  function widthOf(t){ var n = -1; String(t).split('').forEach(function(ch){ if (GLYPH[ch]) n += GLYPH[ch][0].length + 1; }); return n; }
  function digits(t, x, y, u, col){ String(t).split('').forEach(function(ch){ var gl = GLYPH[ch]; if (!gl) return; gl.forEach(function(r, j){ for (var i = 0; i < r.length; i++) if (r.charAt(i) === '1') rect(x + i * u, y + j * u, u, u, col); }); x += (gl[0].length + 1) * u; }); }
  return S;
}

var api = { API_VERSION: 1, GLYPH: GLYPH, DIST: DIST, HIGH: HIGH, LAT: LAT, behind: behind, lean: lean, hidden: hidden, wide: wide, holds: holds, keepRim: keepRim, yawAt: yawAt, side8: side8, make: make, tex: tex, project: project, dirs: dirs, ballArt: ballArt, manArt: manArt, ahead: ahead, ready: ready, stepH: stepH, cellOf: cellOf, RIM: RIM, RIMZ: RIMZ, XB: XB, YB: YB, HB: HB, made: function(){ return MADE; }, cached: function(){ return MEN.size; }, spent: function(){ return SPENT; }, late: function(){ return LATE; } };
if (root) root.RTF_3P = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
