/* The models bake-world.mjs paints. A plain script for the baker's page (never loaded by the game).
 *
 * A model is drawn in its own frame: x east, y SOUTH, z up, in the game's own units, its foot at (0, 0, 0).
 * The game looks at the land from the south east, so a model is turned an eighth of a turn as it is built: its
 * south face shows on the left of its picture and its east face on the right. A model with `flat:true` is
 * round enough not to need turning (a tree, a lamp) and is built as it stands.
 *
 * COLOURS THE PLAYER PICKS (the club colour, the roof, the walls) are painted in the neutral greys of TINT, and a
 * second painting of the same model marks where they are. The game multiplies the player's colour in.
 */
window.WORLD = (function(){
'use strict';
var ART = 0.043;                       // a picture's pixel, in the game's units: an art pixel at the walking zoom
var ELEV = 0.66 * 180 / Math.PI;       // render.js ELEV
var DMIN = -24, DMAX = 24;             // the depth picture's range either side of the foot (render.js WS_D)
var S45 = Math.SQRT1_2;
var CT = window.__CT, PT = window.RTT_PUTT, BUILD = CT.BUILD, hash = CT.hash;
var TINT = { wall:'#c9c8c9', wall2:'#b9b8b9', roof:'#8d8c8d', roof2:'#7b7a7b', club:'#a5a4a5', club2:'#919091' };
var CODE = {}; CODE[TINT.wall] = CODE[TINT.wall2] = '#2040ff'; CODE[TINT.roof] = CODE[TINT.roof2] = '#20d040'; CODE[TINT.club] = CODE[TINT.club2] = '#ff3020';

/* a builder turned to the game's camera, about the model's foot */
function turn(B){ var B2 = Object.create(B);
  B2.gz = function(){ return 0; };
  B2.solid = function(x0, y0, z0, x1, y1, z1, fn, sv){ var X0 = 1e9, Y0 = 1e9, X1 = -1e9, Y1 = -1e9;
    [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].forEach(function(p){ var X = (p[0] - p[1]) * S45, Y = (p[0] + p[1]) * S45; if (X < X0) X0 = X; if (X > X1) X1 = X; if (Y < Y0) Y0 = Y; if (Y > Y1) Y1 = Y; });
    return B.solid(X0, Y0, z0, X1, Y1, z1, function(X, Y, Z){ var mx = (X + Y) * S45, my = (Y - X) * S45; if (mx < x0 - 1e-6 || mx > x1 + 1e-6 || my < y0 - 1e-6 || my > y1 + 1e-6) return null; return fn(mx, my, Z); }, sv); };
  B2.vox = function(x0, y0, z0, x1, y1, z1, draw, sv){ var X0 = 1e9, Y0 = 1e9, X1 = -1e9, Y1 = -1e9;
    [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].forEach(function(p){ var X = (p[0] - p[1]) * S45, Y = (p[0] + p[1]) * S45; if (X < X0) X0 = X; if (X > X1) X1 = X; if (Y < Y0) Y0 = Y; if (Y > Y1) Y1 = Y; });
    return B.vox(X0, Y0, z0, X1, Y1, z1, function(set){ var s2 = function(x, y, z, c){ set((x - y) * S45, (x + y) * S45, z, c); }; s2.st = set.st * 0.7; draw(s2); }, sv); };
  return B2; }
function flatB(B){ var B2 = Object.create(B); B2.gz = function(){ return 0; }; return B2; }
/* every colour a builder gives passes through `map` (the second painting swaps the player's colours for their marks) */
function mapped(B, map){ var B2 = Object.create(B);
  B2.solid = function(x0, y0, z0, x1, y1, z1, fn, sv){ return B.solid(x0, y0, z0, x1, y1, z1, function(x, y, z){ var c = fn(x, y, z); return c ? map(c) : c; }, sv); };
  B2.vox = function(x0, y0, z0, x1, y1, z1, draw, sv){ return B.vox(x0, y0, z0, x1, y1, z1, function(set){ var s2 = function(x, y, z, c){ set(x, y, z, c ? map(c) : c); }; s2.st = set.st; draw(s2); }, sv); };
  return B2; }

var MODELS = {};
function model(name, r, h, draw, o){ MODELS[name] = { r:r, h:h, draw:draw, flat:!!(o && o.flat), tint:!!(o && o.tint), sheet:(o && o.sheet) || name.split('-')[0] }; }

/* ---- the land's trees: the country club's own broadleaf and pine, in the clubhouse world's greens */
[[0, 7.4, 3.0], [1, 8.6, 3.4], [2, 6.4, 2.7], [3, 9.6, 3.7], [4, 7.8, 3.2], [5, 5.4, 2.3]].forEach(function(t, k){
  model('tree-b' + k, t[2] * 1.6, t[1] + 1, function(B){ BUILD.broad(B, { x:0, y:0, h:t[1], cr:t[2], th:'clubhouse' }, 11 + t[0] * 7); }, { flat:true, sheet:'land' }); });
[[0, 8.6, 2.7], [1, 10.4, 3.1], [2, 7.0, 2.3], [3, 5.6, 1.9]].forEach(function(t, k){
  model('tree-p' + k, t[2] * 1.2, t[1] + 1, function(B){ BUILD.pine(B, { x:0, y:0, h:t[1], cr:t[2], th:'clubhouse' }, 5 + t[0] * 3); }, { flat:true, sheet:'land' }); });
[0, 1, 2].forEach(function(k){ var cols = ['#2f7d3e', '#3b8f4a', '#25693a'];
  model('bush-' + k, 1.6, 2, function(B){ CT.bushAt(B, 0, 0, 0.8 + k * 0.2, k === 1 ? [cols[0], '#ffffff', cols[1], '#e53935'] : cols); }, { flat:true, sheet:'land' }); });
model('rock-0', 1.6, 2, function(B){ CT.rockAt(B, 0, 0, 1.0, ['#8a8a86', '#6e6e6a', '#a4a49c'], 3); }, { flat:true, sheet:'land' });
model('lamp', 1.2, 8, function(B){ BUILD.lamp(B, { x:0, y:0, th:'clubhouse' }, 0); }, { flat:true, sheet:'land' });

/* ---- BUILDINGS, in the country club's own manner (handoff/country-club/scene.js): a stone base, boards in two tones a
   course apart, shingles in rows, white trim, windows with a frame, two bars and a warm light behind them. Every
   building is made of the same few parts, so they read as one club. u runs along a face (east on the south face, south
   on the east face), t is the height above the ground. */
var SV = 0.044;
var STONE = '#cfc8b6', STONE2 = '#bdb6a2', WHITE = '#f4f1ea', FRAME = '#ffffff', LIT = ['#ffd27a', '#ffe7a6', '#f0b45a'], GOLD = ['#e9b93a', '#cf9f2a'], DARK = '#2a2a30';
var WOOD = ['#b98a5a', '#a67848'], DOOR = ['#5a3420', '#2a1a10'], BRICKS = ['#ac422e', '#9a3624', '#c9b49c'], LEAF = ['#2f7d3e', '#3b8f4a', '#25693a'], BLOOM = ['#e53935', '#ffffff', '#f1d04a', '#b06ad8', '#ff8fb0'];
function win(u, t, w, z0, z1){ if (Math.abs(u) > w / 2 + 0.1 || t < z0 - 0.1 || t > z1 + 0.1) return null; if (Math.abs(u) > w / 2 || t < z0 || t > z1) return FRAME;
  if (Math.abs(u) < 0.05 || Math.abs(t - (z0 + (z1 - z0) * 0.62)) < 0.05) return FRAME; return t < z0 + (z1 - z0) * 0.3 ? LIT[2] : (u < 0 ? LIT[0] : LIT[1]); }
function door(u, t, w, h, glass){ if (Math.abs(u) > w / 2 + 0.1 || t > h + 0.1) return null; if (Math.abs(u) > w / 2 || t > h) return FRAME;
  if (glass && t > h * 0.42) return Math.abs(u) < 0.05 ? FRAME : LIT[1]; return Math.abs(u) < 0.04 ? DOOR[1] : DOOR[0]; }
function boards(t, c){ return (t * 2.5 | 0) % 2 ? c[0] : c[1]; }
function shingle(t, c){ return (t * 4.4 | 0) % 2 ? c[0] : c[1]; }
function brick(x, t){ var row = Math.floor(t * 4.6); return (t * 4.6) % 1 < 0.16 ? BRICKS[2] : (hash(row, Math.floor(x * 4 + (row & 1) * 0.5), 3) < 0.3 ? BRICKS[1] : BRICKS[0]); }
/* a walled block under a roof. o: x y w d (its middle and its size), wh (the wall's top), base (the stone's top), wall and roofC (two tones each),
   roof { k:'hip' | 'ns' (ridge north to south, a gable end to the south) | 'ew' (ridge east to west, a gable end to the east) | 'flat' | 'lean' (falls to the south), rise, ov },
   S(u, t) and E(u, t): what is on the south and east faces (a colour, or nothing for plain boards), G(u, t): the same on a gable end, cap: the ridge's colour, band: a trim line at a height */
function block(B, o){ var hw = o.w / 2, hd = o.d / 2, wh = o.wh, R = o.roof || { k:'hip', rise:2, ov:0.5 }, ov = R.ov === undefined ? 0.5 : R.ov, rise = R.rise || 0, base = o.base === undefined ? 0.5 : o.base, z0 = o.z0 || 0;
  var wall = o.wall || [TINT.wall, TINT.wall2], roofC = o.roofC || [TINT.roof, TINT.roof2], cap = o.cap || roofC[1], th = R.k === 'flat' ? 0.22 : 0;
  var top = function(dx, dy){ var ax = Math.abs(dx), ay = Math.abs(dy);
    if (R.k === 'hip') return wh + Math.min(rise, Math.min(hd + ov - ay, hw + ov - ax) * rise / (Math.min(hw, hd) + ov));
    if (R.k === 'ns') return wh + (hw + ov - ax) * rise / (hw + ov);
    if (R.k === 'ew') return wh + (hd + ov - ay) * rise / (hd + ov);
    if (R.k === 'lean') return wh + (hd + ov - dy) * rise / (2 * (hd + ov));
    return wh + th; };
  B.solid(o.x - hw - ov - 0.05, o.y - hd - ov - 0.05, z0, o.x + hw + ov + 0.05, o.y + hd + ov + 0.05, wh + Math.max(rise, th) + 0.3, function(x, y, z){ var dx = x - o.x, dy = y - o.y, ax = Math.abs(dx), ay = Math.abs(dy), inW = ax <= hw && ay <= hd, t = z, c;
    if (inW && z < wh){
      if (dy > hd - 0.2 && o.S){ c = o.S(dx, t); if (c) return c; }
      if (dx > hw - 0.2 && o.E){ c = o.E(dy, t); if (c) return c; }
      if (o.band && Math.abs(t - o.band) < 0.09) return WHITE;
      if (t < base) return (t * 5 | 0) % 2 || base < 0.3 ? STONE : STONE2; if (t > wh - 0.22 && R.k !== 'none') return WHITE;
      if ((ax > hw - 0.16 && ay > hd - 0.16) && o.corner !== false) return WHITE;
      return o.brick ? brick(dx + dy, t) : o.plain ? wall[0] : boards(t, wall); }
    if (R.k === 'none' || z < wh - 0.02) return null;
    if (ax > hw + ov || ay > hd + ov) return null; var tz = top(dx, dy); if (z > tz) return null;
    /* a gable end is wall, with its barge board, up to the roof */
    if (R.k === 'ns' && inW && (dy > hd - 0.2 || dy < -hd + 0.2) && z < tz - 0.12){ c = dy > 0 && o.G ? o.G(dx, t - wh) : null; return c || (o.plain ? wall[0] : boards(t, wall)); }
    if (R.k === 'ew' && inW && (dx > hw - 0.2 || dx < -hw + 0.2) && z < tz - 0.12){ c = dx > 0 && o.G ? o.G(dy, t - wh) : null; return c || (o.plain ? wall[0] : boards(t, wall)); }
    /* the barge board: the roof's white edge over a gable end */
    if ((R.k === 'ns' && ay > hd + ov - 0.16 || R.k === 'ew' && ax > hw + ov - 0.16) && z < tz - 0.06) return WHITE;
    if (R.k === 'flat') return z > wh + th - 0.08 ? roofC[1] : WHITE;
    if (z < wh + 0.2 && !inW) return WHITE;                                    // the eave board
    if (rise > 0.5 && z > tz - 0.2 && tz > wh + rise - 0.2) return cap;         // the ridge
    return shingle(t - wh, roofC); }, SV); }
/* a dormer looking south (f = 'S') or east (f = 'E'), standing on a roof at height zb */
function dormer(B, x, y, zb, f, w, h){ w = w || 1.6; h = h || 1.5; var len = 2.2;
  B.solid(x - (f === 'S' ? w / 2 + 0.3 : len), y - (f === 'S' ? len : w / 2 + 0.3), zb, x + (f === 'S' ? w / 2 + 0.3 : 0.15), y + (f === 'S' ? 0.15 : w / 2 + 0.3), zb + h + 1.0, function(px, py, pz){
    var u = f === 'S' ? px - x : py - y, v = f === 'S' ? py - y : px - x, t = pz - zb, au = Math.abs(u); if (v > 0.1 || au > w / 2 + 0.25) return null;
    var peak = h + (w / 2 + 0.25 - au) * 0.7; if (t > peak) return null; if (t > peak - 0.18 || (t > h && au > w / 2)) return t > peak - 0.18 && au < 0.12 ? TINT.roof2 : shingle(t, [TINT.roof, TINT.roof2]);
    if (au > w / 2) return null;
    if (v > -0.2){ var c = win(u, t, w - 0.6, 0.35, h - 0.1); return c || WHITE; } return TINT.wall2; }, SV); }
/* round posts under a flat roof, open underneath: a porch or a veranda. cols: [[x, y], ...] in its own frame */
function porch(B, x, y, w, d, h, cols, o){ o = o || {}; var roofC = o.roofC || [TINT.roof, TINT.roof2];
  B.solid(x - w / 2 - 0.2, y - d / 2 - 0.2, 0, x + w / 2 + 0.2, y + d / 2 + 0.2, h + 1.1, function(px, py, pz){ var dx = px - x, dy = py - y, ax = Math.abs(dx), ay = Math.abs(dy);
    if (o.deck && pz < o.deck) return ax < w / 2 && ay < d / 2 ? ((py * 3 | 0) % 2 ? '#e8e2d2' : '#ded8c6') : null;
    if (pz > h && pz < h + 0.36) return pz > h + 0.24 ? roofC[1] : WHITE;
    if (o.rail && pz >= h + 0.36 && pz < h + 1.0 && (ay > d / 2 - 0.12 || ax > w / 2 - 0.12)){ if (pz > h + 0.88) return WHITE; return (((dx + dy + 40) * 3.4) | 0) % 2 ? WHITE : null; }
    if (pz > h) return null;
    for (var k = 0; k < cols.length; k++){ var r = Math.hypot(dx - cols[k][0], dy - cols[k][1]), fat = pz < (o.deck || 0) + 0.35 || pz > h - 0.3; if (r < (fat ? 0.24 : 0.16)) return fat ? '#ece7da' : FRAME; }
    return null; }, SV); }
/* a sloping cloth awning in stripes, falling toward the south (f = 'S') or the east (f = 'E') */
function awning(B, x, y, w, d, zt, drop, f, c){ B.solid(x - (f === 'S' ? w / 2 : 0) - 0.05, y - (f === 'S' ? 0 : w / 2) - 0.05, zt - drop - 0.4, x + (f === 'S' ? w / 2 : d) + 0.05, y + (f === 'S' ? d : w / 2) + 0.05, zt + 0.15, function(px, py, pz){
    var u = f === 'S' ? px - x : py - y, v = f === 'S' ? py - y : px - x; if (Math.abs(u) > w / 2 || v < 0 || v > d) return null; var zz = zt - v / d * drop, st = Math.floor((u + 40) * 1.6) % 2;
    if (v > d - 0.1 && pz < zz && pz > zz - 0.3) return ((u + 40) * 3.2 | 0) % 2 ? c[st] : null;      // the scalloped edge
    return Math.abs(pz - zz) < 0.07 ? c[st] : null; }, SV); }
function chimney(B, x, y, z0, z1){ B.solid(x - 0.6, y - 0.6, z0, x + 0.6, y + 0.6, z1 + 0.3, function(px, py, pz){ var ax = Math.abs(px - x), ay = Math.abs(py - y); if (pz > z1) return ax < 0.58 && ay < 0.58 ? (pz > z1 + 0.18 ? '#5a4a42' : STONE) : null; if (ax > 0.48 || ay > 0.48) return null; return brick(px + py, pz); }, SV); }
/* a pole with the club's flag, flying east */
function flag(B, x, y, z0, h){ B.solid(x - 0.15, y - 0.15, z0, x + 1.75, y + 0.15, z0 + h + 0.2, function(px, py, pz){ var dx = px - x, dy = py - y, t = pz - z0;
    if (Math.hypot(dx, dy) < 0.06 && t < h) return '#f4f4f4'; if (Math.hypot(dx, dy, t - h) < 0.12) return GOLD[0];
    if (dx > 0.06 && dx < 1.6 && t > h - 1.05 && t < h - 0.1 && Math.abs(dy - 0.07 * Math.sin(dx * 3.4)) < 0.05) return Math.abs(t - (h - 0.58)) < 0.11 ? WHITE : (dx > 1.1 ? TINT.club2 : TINT.club);
    return null; }, SV); }
/* a square tower on a roof: lit windows, a clock to the south, a pyramid roof */
function tower(B, x, y, zb, h, o){ o = o || {}; var hw = (o.w || 2) / 2; var trc = o.roofC || [TINT.roof, TINT.roof2], twc = o.wall || [TINT.wall, TINT.wall2], rh = o.rh || 1.7;
  B.solid(x - hw - 0.3, y - hw - 0.3, zb, x + hw + 0.3, y + hw + 0.3, zb + h + rh + 0.2, function(px, py, pz){ var dx = px - x, dy = py - y, ax = Math.abs(dx), ay = Math.abs(dy), t = pz - zb;
    if (t < h){ if (ax > hw || ay > hw) return null; if (t > h - 0.2) return WHITE;
      if (o.clock && dy > hw - 0.2){ var cr = Math.hypot(dx, t - h * 0.62); if (cr < 0.62) return cr < 0.5 ? ((Math.abs(dx) < 0.045 && t > h * 0.62 && t < h * 0.62 + 0.36) || (Math.abs(t - h * 0.62) < 0.045 && dx > 0 && dx < 0.3) || cr < 0.07 ? '#1f4a2c' : '#fbf6e6') : (o.gold ? GOLD[0] : '#c9a24a'); }
      if (dx > hw - 0.2 && ay < hw - 0.35 && t > h * 0.3 && t < h * 0.8) return Math.abs(dy) < 0.05 ? FRAME : LIT[1];
      if (!o.clock && dy > hw - 0.2 && ax < hw - 0.35 && t > h * 0.3 && t < h * 0.8) return ax < 0.05 ? FRAME : LIT[0];
      return ax > hw - 0.14 && ay > hw - 0.14 ? WHITE : boards(pz, twc); }
    var pr = (t - h) / rh, m = (hw + 0.28) * (1 - pr); if (pr < 1 && ax < m && ay < m) return pr > 0.78 && o.gold ? GOLD[0] : shingle(t, trc); return null; }, SV); }
/* a bed of flowers on the ground */
function bed(B, x, y, w, d, seed){ B.solid(x - w / 2, y - d / 2, 0, x + w / 2, y + d / 2, 0.75, function(px, py, pz){ var dx = (px - x) / (w / 2), dy = (py - y) / (d / 2); if (dx * dx + dy * dy > 1) return null; if (pz < 0.16) return '#6b4a32';
    var ci = Math.floor(px * 3.2), cj = Math.floor(py * 3.2), hq = hash(ci, cj, seed), top = 0.3 + hq * 0.4; if (pz > top || hash(ci, cj, seed + 5) < 0.25) return null; return pz > top - 0.16 && hq > 0.3 ? BLOOM[(hash(ci, cj, seed + 9) * BLOOM.length) | 0] : LEAF[(hq * 3) | 0]; }, SV); }
function slab(B, x, y, w, d, z0, z1, fn){ B.solid(x - w / 2, y - d / 2, z0, x + w / 2, y + d / 2, z1, function(px, py, pz){ return fn(px - x, py - y, pz); }, SV); }

/* THE CLUBHOUSE, level by level (config economy.looks.clubhouse): twelve by eight, its counter wall to the south. Level 2 a stone
   terrace, 3 dormers, 4 the west porch, 5 a balcony, 6 a bay window, 7 the clock tower and the flag, 8 a second storey,
   9 the forecourt (paving: the land's), 10 gold trim and flower beds. Its foot is the middle of its floor (map.clubhouse). */
function clubhouse(B, lv){ var W = 12, D = 8, H = 4.6 + (lv >= 8 ? 2.4 : 0), hw = W / 2, hd = D / 2, RISE = 3.0, OV = 0.75, gold = lv >= 10;
  var winsS = [-4.6, -2.5, -0.4], upS = [-4.6, -2.5, -0.4, 1.7, 3.8], uy = H - 2.4 + 0.75;
  block(B, { x:0, y:0, w:W, d:D, wh:H, roof:{ k:'ns', rise:RISE, ov:OV }, band:lv >= 8 ? H - 2.4 : 0, 
    S:function(u, t){ var c, k;
      for (k = 0; k < winsS.length; k++){ c = win(u - winsS[k], t, 1.06, 1.42, 3.18); if (c) return c; if (Math.abs(Math.abs(u - winsS[k]) - 0.86) < 0.18 && t > 1.3 && t < 3.3) return (t * 7 | 0) % 2 ? TINT.roof : TINT.roof2; }   // shutters
      if (lv >= 8) for (k = 0; k < upS.length; k++){ c = win(u - upS[k], t, 0.96, uy + 0.1, uy + 1.25); if (c) return c; if (Math.abs(Math.abs(u - upS[k]) - 0.78) < 0.15 && t > uy && t < uy + 1.35) return (t * 7 | 0) % 2 ? TINT.roof : TINT.roof2; }
      if (gold && Math.abs(t - (H - 0.34)) < 0.07) return GOLD[0]; return null; },
    E:function(u, t){ var c, k, ys = lv >= 6 ? [0.2, 2.5] : [-2.4, 0.2, 2.5];
      for (k = 0; k < ys.length; k++){ c = win(u - ys[k], t, 1.0, 1.42, 3.18); if (c) return c; }
      if (lv >= 8) for (k = -1; k <= 1; k++){ c = win(u + k * 2.4, t, 0.96, uy + 0.1, uy + 1.25); if (c) return c; }
      if (gold && Math.abs(t - (H - 0.34)) < 0.07) return GOLD[0]; return null; },
    G:function(u, t){ if (lv >= 5){ var c = door(u, t - 0.42, 1.06, 1.75, true); if (c && t > 0.42) return c; return null; }
      var r = Math.hypot(u, t - 1.25); return r < 0.62 ? (r < 0.46 ? (Math.abs(u) < 0.045 || Math.abs(t - 1.25) < 0.045 ? FRAME : LIT[1]) : FRAME) : null; } });
  chimney(B, -4.4, -1.6, H + 0.4, H + 3.0);
  /* window boxes under the three tall windows */
  winsS.forEach(function(wx, i){ B.solid(wx - 0.75, hd, 0.95, wx + 0.75, hd + 0.5, 1.6, function(px, py, pz){ if (pz < 1.25) return (px * 5 | 0) % 2 ? WOOD[0] : WOOD[1]; var q = Math.floor(px * 3.4); return hash(q, i, 7) < 0.75 && pz < 1.3 + hash(q, i, 8) * 0.28 ? (hash(q, i, 9) < 0.6 ? BLOOM[(q + i * 2 + 40) % 5] : LEAF[0]) : null; }, SV); });
  if (lv >= 2) slab(B, -3.1, hd + 1.5, 7.0, 2.9, 0, 0.72, function(dx, dy, z){ if (z < 0.16) return ((dx * 2.2 + 20 | 0) + (dy * 2.2 + 20 | 0)) % 2 ? '#e2d8c0' : '#d6ccb2';
    var wall = (dx < -3.2 && dx > -3.46) || (dy > 1.08 && dy < 1.33 && (dx < -1.0 || dx > 1.1)); return wall ? (z > 0.6 ? WHITE : (z * 6 | 0) % 2 ? STONE : STONE2) : null; });
  if (lv >= 3){ var dz = function(dx){ return H + (hw + OV - dx) * RISE / (hw + OV) - 0.75; }; dormer(B, 4.9, 1.9, dz(3.9), 'E'); dormer(B, 4.9, -1.7, dz(3.9), 'E'); }
  if (lv >= 4) porch(B, -hw - 1.5, 0, 3.0, D - 1.0, 3.1, [[-1.2, -2.9], [-1.2, 0], [-1.2, 2.9], [1.2, 2.9]], { deck:0.42 });
  if (lv >= 5){ /* the balcony on the gable end: a deck on brackets, a white rail */
    slab(B, 0, hd + 0.62, 3.9, 1.25, H - 0.3, H + 1.3, function(dx, dy, z){ var t = z - H; if (t < 0.3) return Math.abs(Math.abs(dx) - 1.6) < 0.09 && dy < 0.2 && t < 0.3 - (dy + 0.62) * 0.4 ? WHITE : null;
      if (t < 0.46) return (dy * 6 | 0) % 2 ? WOOD[0] : WOOD[1]; if (dy < 0.46 && Math.abs(dx) < 1.82) return null; if (t > 1.14) return WHITE; return ((dx + dy + 30) * 4.2 | 0) % 2 ? WHITE : null; }); }
  if (lv >= 6){ block(B, { x:hw + 0.45, y:-2.3, w:0.9, d:3.0, wh:3.2, base:0.5, roof:{ k:'flat', ov:0.18 }, E:function(u, t){ return win(u, t, 2.3, 1.2, 2.8) || (Math.abs(Math.abs(u) - 0.4) < 0.04 && t > 1.2 && t < 2.8 ? FRAME : null); }, S:function(u, t){ return win(u, t, 0.5, 1.2, 2.8); } }); }
  if (lv >= 7){ tower(B, -0.6, -0.2, H + 1.3, 3.0, { clock:true, gold:gold }); flag(B, -0.6, -0.2, H + 5.9, 2.5); }
  if (gold){ bed(B, 5.2, hd + 2.6, 2.0, 1.5, 31); bed(B, -5.2, hd + 2.6, 2.0, 1.5, 29); }
}
for (var lv = 1; lv <= 10; lv++) (function(lv){ model('clubhouse-' + lv, 9.6, 17, function(B){ clubhouse(B, lv); }, { tint:true, sheet:'clubhouse' + (lv <= 5 ? 'a' : 'b') }); })(lv);

/* THE MOWER SHED (config economy.looks.shed), five by four: wooden, then a red barn. 2 barn doors, 5 a lean-to, 6 a fuel store,
   7 red boards and white corners, 8 a loft, 10 a workshop beside it and a cupola. (The apron, the wash bay and the bays are the land's.) */
var SLATE = ['#4c5d6e', '#3b4a5a'], BARN = ['#b3442f', '#a03a28'], PLANK = ['#a67848', '#946a3e'], GREEN = ['#2f5c3c', '#27503a'];
function shed(B, lv){ var W = 5, D = 4, H = 3.5 + (lv >= 8 ? 0.9 : 0), hw = W / 2, hd = D / 2, red = lv >= 7, wall = red ? BARN : PLANK;
  block(B, { x:0, y:0, w:W, d:D, wh:H, base:0.4, wall:wall, roofC:SLATE, corner:red, roof:{ k:'ns', rise:1.8, ov:0.55 },
    S:function(u, t){ var au = Math.abs(u); if (au < 1.1 && t < 2.2) return '#22262c'; if (au < 1.2 && t < 2.3) return lv >= 2 ? DARK : FRAME;
      if (lv >= 2 && au > 1.15 && au < 2.29 && t < 2.26){ var q = au - 1.72; if (Math.abs(q) > 0.5 || t < 0.12 || t > 2.14 || Math.abs(t - 1.13) < 0.06 || Math.abs(Math.abs(q) - (t > 1.13 ? (t - 1.13) : (1.13 - t)) * 0.48) < 0.05) return WHITE; return (u * 6 | 0) % 2 ? GREEN[0] : GREEN[1]; } return null; },
    E:function(u, t){ return win(u, t, 0.9, 1.5, 2.6); },
    G:function(u, t){ if (lv < 8) return null; var c = Math.abs(u) < 0.6 && t > 0.0 && t < 1.0 ? (Math.abs(u) > 0.5 || t > 0.9 || t < 0.08 ? WHITE : GREEN[0]) : null; return c; } });
  if (lv >= 5 && lv < 10) porch(B, -hw - 1.6, 0, 3.2, 4.0, 2.3, [[-1.4, -1.8], [-1.4, 1.8]], { roofC:SLATE });
  if (lv >= 6) block(B, { x:hw + 0.55, y:0.7, w:1.0, d:1.6, wh:1.6, base:0.3, plain:true, corner:false, wall:['#e5483b', '#c23a2e'], roofC:SLATE, roof:{ k:'flat', ov:0.1 }, S:function(u, t){ return Math.abs(u) < 0.25 && t > 1.0 && t < 1.34 ? WHITE : null; }, E:function(u, t){ return Math.abs(u) < 0.36 && t > 0.4 && t < 1.4 ? (Math.abs(u) > 0.3 ? '#8a2a20' : '#c23a2e') : null; } });
  if (lv >= 10){ block(B, { x:-hw - 1.7, y:0, w:3.0, d:3.6, wh:2.5, base:0.4, wall:BARN, roofC:SLATE, roof:{ k:'ns', rise:1.26, ov:0.5 }, S:function(u, t){ return door(u + 0.5, t - 0.4, 0.9, 1.8) || win(u - 0.75, t, 0.7, 1.3, 2.1); } });
    tower(B, 0, 0, H + 1.35, 0.7, { w:0.9, roofC:SLATE, wall:[WHITE, WHITE], rh:0.9, gold:true }); }
}
for (var lv = 1; lv <= 10; lv++) (function(lv){ model('shed-' + lv, 6.6, 9, function(B){ shed(B, lv); }, { sheet:'shed' }); })(lv);

/* THE STARTER'S HUT (config economy.looks.starter) from level 4, when the desk becomes a hut: 5 a serving hatch, 6 a veranda,
   7 a gable clock, 8 a bigger house and a chimney, 9 a cupola, 10 a gold roof and flowers */
function starter(B, lv){ var hw = lv >= 8 ? 2.7 : 1.8, hd = hw / 2, H = 2.5, gold = lv >= 10, roofC = gold ? GOLD : [TINT.roof, TINT.roof2], wx = hw * 0.12 + 0.35, dxr = -hw * 0.22;
  block(B, { x:0, y:0, w:hw, d:hw, wh:H, base:0.4, wall:['#f8f5ee', '#ece7da'], roofC:roofC, roof:{ k:'ns', rise:0.9 + hw * 0.12, ov:0.5 },
    S:function(u, t){ var c = door(u - dxr, t - 0.4, Math.min(0.8, hw * 0.3), 1.75); if (c && t > 0.4) return c; c = win(u - wx, t, 0.62, 1.2, 2.05); if (c) return c;
      if (lv >= 5 && Math.abs(Math.abs(u - wx) - 0.52) < 0.11 && t > 1.1 && t < 2.15) return (t * 7 | 0) % 2 ? '#2f8a5a' : '#27754c'; return null; },
    E:function(u, t){ return win(u, t, 0.7, 1.2, 2.05); },
    G:function(u, t){ if (lv < 7) return null; var r = Math.hypot(u, t - 0.55); return r < 0.4 ? (r < 0.31 ? ((Math.abs(u) < 0.04 && t > 0.55 && t < 0.8) || (Math.abs(t - 0.55) < 0.04 && u > 0 && u < 0.2) ? '#1f4a2c' : '#fbf6e6') : DARK) : null; } });
  if (lv >= 5) slab(B, wx, hd + 0.2, 0.9, 0.4, 0.95, 1.1, function(dx, dy, z){ return (dx * 6 + 20 | 0) % 2 ? WOOD[0] : WOOD[1]; });
  if (lv >= 6) porch(B, 0, hd + 0.62, hw + 0.5, 1.25, 2.15, [[-(hw / 2 + 0.1), 0.45], [hw / 2 + 0.1, 0.45]], { roofC:roofC });
  if (lv >= 8) chimney(B, hw * 0.3, -0.4, H + 0.2, H + 1.9);
  if (lv >= 9) tower(B, 0, 0.3, H + 0.9 + hw * 0.12 - 0.5, 0.75, { w:0.7, roofC:roofC, wall:[WHITE, WHITE], rh:0.8, gold:true });
  if (gold) bed(B, 0, hd + 1.9, 1.7, 1.2, 21);
}
for (var lv = 4; lv <= 10; lv++) (function(lv){ model('starter-' + lv, 3.6, 7, function(B){ starter(B, lv); }, { tint:true, sheet:'huts' }); })(lv);

/* THE CART BARN: wider with each tier, white under the club's roof, one wide door with a cart inside it */
function cartbarn(B, t){ var W = 7 + t, D = 5, H = 3.5, hw = W / 2;
  block(B, { x:0, y:0, w:W, d:D, wh:H, base:0.4, wall:['#f8f5ee', '#ece7da'], roof:{ k:'ns', rise:1.3 + W * 0.12, ov:0.55 },
    S:function(u, tt){ var au = Math.abs(u); if (au < 1.8 && tt < 2.3){ if (au < 0.75 && tt > 0.25 && tt < 1.5) return tt > 1.35 ? TINT.club : tt < 0.5 ? '#1e1e22' : tt < 0.95 ? '#f4f1e6' : (au < 0.6 ? '#3a4048' : '#f4f1e6'); return '#22262c'; } if (au < 1.92 && tt < 2.42) return FRAME;
      return au > 2.4 ? win(au - (hw - 0.9), tt, 0.8, 1.4, 2.5) : null; },
    E:function(u, tt){ return win(u - 1.2, tt, 0.9, 1.4, 2.5) || win(u + 1.2, tt, 0.9, 1.4, 2.5); },
    G:function(u, tt){ var r = Math.hypot(u, tt - 0.75); return r < 0.5 ? (r < 0.38 ? TINT.club : WHITE) : null; } }); }
for (var t = 0; t <= 3; t++) (function(t){ model('cartbarn-' + t, 7.6, 9, function(B){ cartbarn(B, t); }, { tint:true, sheet:'barns' }); })(t);

/* THE SNACK SHACK: cream under a red roof, a wide lit hatch, a counter and a striped awning */
model('snack', 5, 8, function(B){ var RED = ['#e5483b', '#cf3d31'];
  block(B, { x:0, y:0, w:5, d:4, wh:3.1, base:0.4, wall:['#fff1d0', '#f3e3bc'], roofC:RED, roof:{ k:'ns', rise:1.8, ov:0.55 },
    S:function(u, t){ if (Math.abs(u) < 1.6 && t > 1.15 && t < 2.3) return Math.abs(u) > 1.5 || t > 2.2 ? FRAME : (Math.abs(u - 0.5) < 0.04 || Math.abs(u + 0.5) < 0.04 ? FRAME : (t < 1.5 ? LIT[2] : LIT[1])); return null; },
    E:function(u, t){ return win(u, t, 0.9, 1.3, 2.4); },
    G:function(u, t){ return Math.abs(u) < 0.9 && t > 0.3 && t < 0.95 ? (Math.abs(u) > 0.82 || t > 0.88 || t < 0.37 ? DARK : (((u + 5) * 5 | 0) % 2 ? RED[0] : '#fbf6e6')) : null; } });
  slab(B, 0, 2.1, 3.4, 0.6, 0, 1.12, function(dx, dy, z){ return z > 1.02 ? '#e8d8b0' : (dx * 5 + 20 | 0) % 2 ? WOOD[0] : WOOD[1]; });
  awning(B, 0, 2.0, 5.0, 1.4, 2.95, 0.6, 'S', [RED[0], '#fbf6e6']); }, { sheet:'huts' });

/* ---- THE LATE BUILDS (render.js, config economy.late): each stands where the game's own shape stood, the same size */
var CREAM = ['#fff1d0', '#f3e3bc'], PAPER = ['#f8f5ee', '#ece7da'];
model('bar', 5.4, 8, function(B){
  block(B, { x:0, y:0, w:6, d:4, wh:3.1, base:0.4, brick:true, roofC:SLATE, roof:{ k:'ns', rise:1.82, ov:0.55 },
    S:function(u, t){ var c = door(u + 1.3, t - 0.4, 0.95, 1.85, true); if (c && t > 0.4) return c; c = win(u - 1.1, t, 1.5, 1.2, 2.3); if (c) return c; return null; },
    E:function(u, t){ return win(u, t, 1.0, 1.2, 2.3); },
    G:function(u, t){ var r = Math.hypot(u, t - 0.7); return r < 0.45 ? (r < 0.34 ? LIT[1] : FRAME) : null; } });
  slab(B, 0, 2.3, 4.6, 0.5, 2.3, 2.62, function(dx, dy, z){ return Math.abs(dx) > 2.2 || z > 2.56 || z < 2.36 ? GOLD[1] : (((dx + 9) * 3 | 0) % 3 ? GOLD[0] : '#5a3420'); }); }, { sheet:'late' });
model('halfway', 5, 8, function(B){
  block(B, { x:0, y:0, w:5, d:4, wh:2.9, base:0.4, wall:CREAM, roofC:BARN, roof:{ k:'ns', rise:1.7, ov:0.55 },
    S:function(u, t){ var c = door(u + 1.5, t - 0.4, 0.8, 1.8); if (c && t > 0.4) return c; if (Math.abs(u - 0.6) < 1.2 && t > 1.1 && t < 2.2) return Math.abs(u - 0.6) > 1.1 || t > 2.1 ? FRAME : (Math.abs(u - 0.6) < 0.04 ? FRAME : t < 1.4 ? LIT[2] : LIT[0]); return null; },
    E:function(u, t){ return win(u, t, 0.9, 1.2, 2.2); } });
  slab(B, 0.6, 2.2, 2.6, 0.4, 0.95, 1.1, function(dx, dy, z){ return (dx * 6 + 20 | 0) % 2 ? WOOD[0] : WOOD[1]; });
  awning(B, 0.6, 2.0, 3.0, 1.1, 2.75, 0.5, 'S', [BARN[0], '#fbf6e6']); }, { sheet:'late' });
model('fleet', 6.4, 9, function(B){
  block(B, { x:0, y:0, w:7, d:5, wh:3.7, base:0.4, wall:BARN, roofC:SLATE, roof:{ k:'ns', rise:2.24, ov:0.55 },
    S:function(u, t){ var au = Math.abs(u); if (au < 1.7 && t < 2.6) return au > 1.6 || t > 2.5 ? WHITE : (t < 0.12 || Math.abs(t - 1.3) < 0.05 || Math.abs(au - 0.02) < 0.04 || Math.abs(Math.abs(au - 0.85) - Math.abs(t - 1.3) * 0.62) < 0.05 ? WHITE : (u * 6 + 30 | 0) % 2 ? GREEN[0] : GREEN[1]); return win(au - 2.6, t, 0.8, 1.5, 2.6); },
    E:function(u, t){ return win(u - 1.2, t, 0.9, 1.5, 2.6) || win(u + 1.2, t, 0.9, 1.5, 2.6); },
    G:function(u, t){ return Math.abs(u) < 0.55 && t > 0.2 && t < 1.1 ? (Math.abs(u) > 0.45 || t > 1.0 || t < 0.3 ? WHITE : '#22262c') : null; } }); }, { sheet:'late' });
model('pump', 3.6, 5, function(B){
  block(B, { x:0, y:0, w:2.6, d:2.4, wh:2.3, base:0.4, wall:PAPER, roofC:['#3f9fe0', '#3489c6'], roof:{ k:'ns', rise:1.0, ov:0.4 }, S:function(u, t){ var c = door(u, t - 0.4, 0.8, 1.6); return c && t > 0.4 ? c : null; }, E:function(u, t){ return win(u, t, 0.7, 1.0, 1.8); } });
  B.solid(1.45, -0.75, 0, 2.95, 0.75, 2.6, function(x, y, z){ var r = Math.hypot(x - 2.2, y); if (r > 0.7) return null; if (z > 2.4) return r < 0.6 ? '#8a9398' : null; return Math.abs(z - 0.8) < 0.06 || Math.abs(z - 1.7) < 0.06 ? '#7a8388' : (Math.atan2(y, x - 2.2) * 5 | 0) % 2 ? '#a6aeb3' : '#9aa3a8'; }, SV); }, { sheet:'late' });
/* an open pavilion: a deck, six posts, a white roof whose ridge runs east to west */
model('pavilion', 7.4, 6, function(B){
  slab(B, 0, 0, 9.8, 6.8, 0, 5.1, function(dx, dy, z){ var ax = Math.abs(dx), ay = Math.abs(dy);
    if (z < 0.3) return ax < 4.5 && ay < 3.0 ? ((dy * 3 + 20 | 0) % 2 ? WOOD[0] : WOOD[1]) : null;
    if (z < 3.1){ for (var sy = -1; sy <= 1; sy++) if (Math.abs(ax - 4.2) < 0.17 && Math.abs(dy - sy * 2.6) < 0.17) return z < 0.6 || z > 2.8 ? '#ece7da' : FRAME; return null; }
    var tz = 3.1 + (3.3 - ay) * 1.6 / 3.3; if (ax > 4.8 || ay > 3.3 || z > tz) return null; if (z < 3.3 && ay < 3.1 && ax < 4.6) return null; if (z < tz - 0.3 && ax < 4.6) return null;
    return z > tz - 0.14 && ay < 0.2 ? '#d9d4c6' : ((ax * 2.2 | 0) % 2 ? '#fbf8f0' : '#efeadc'); }); }, { sheet:'late' });
/* THE GRANDSTAND: five rows the fans sit on (the game seats them itself), a dark back wall, the club's flags */
model('stands', 7.6, 8, function(B){
  slab(B, 0, 0, 10.4, 5.8, 0, 7.2, function(dx, dy, z){ var ax = Math.abs(dx);
    if (dy < -2.65 && dy > -2.85 && ax < 5) return z < 4.3 ? ((z * 3 | 0) % 2 ? SLATE[0] : SLATE[1]) : null;
    if (Math.abs(ax - 4.8) < 0.06 && Math.abs(dy + 2.75) < 0.06 && z < 6.0) return '#f4f4f4';
    if (dx * (dx > 0 ? 1 : -1) > 0 && Math.abs(dy + 2.75) < 0.05 && z > 5.4 && z < 5.9){ var q = dx > 0 ? dx - 4.8 : dx + 4.8; if (q > 0.05 && q < 0.95) return TINT.club; }
    if (Math.abs(ax - 5.06) < 0.07 && Math.abs(dy) < 2.3 && z < 1.3) return DARK;
    if (ax > 5) return null; var i = Math.floor((2.25 - dy) / 0.9); if (i < 0 || i > 4) return null; var top = 0.5 + i * 0.55; if (z > top) return null;
    return z > top - 0.12 ? ((dx * 1.34 + 20 | 0) % 2 ? '#f7f5ee' : '#e6e2d6') : '#9aa3a8'; }); }, { tint:true, sheet:'late' });
/* THE TV TOWER and the leaderboard south of it */
model('tvtower', 6.6, 8, function(B){
  slab(B, 0, 0, 3.2, 3.2, 0, 6.6, function(dx, dy, z){ var ax = Math.abs(dx), ay = Math.abs(dy);
    if (z < 5){ if (Math.hypot(ax - 1.1, ay - 1.1) < 0.1) return '#9aa3a8'; if ((Math.abs(z - 1.65) < 0.05 || Math.abs(z - 3.35) < 0.05) && ((Math.abs(dy - 1.1) < 0.05 && ax < 1.1) || (Math.abs(dx - 1.1) < 0.05 && ay < 1.1))) return '#8a9398'; return null; }
    if (z < 5.2) return ax < 1.4 && ay < 1.4 ? WOOD[0] : null;
    if (z < 5.9 && (ay > 1.3 || ax > 1.3) && ax < 1.4 && ay < 1.4) return (dy > 1.3 || dx > 1.3) ? '#f7f5ee' : null;
    if (Math.hypot(dx + 0.3, dy + 0.3) < 0.07 && z < 6.0) return DARK; if (Math.abs(dx + 0.3) < 0.26 && Math.abs(dy + 0.3) < 0.5 && z > 6.0 && z < 6.45) return DARK; return null; });
  slab(B, 0, 4.5, 5.6, 0.5, 0, 4.9, function(dx, dy, z){ var ax = Math.abs(dx); if (z < 1.4) return Math.hypot(ax - 2.2, dy) < 0.1 ? DARK : null; if (ax > 2.7 || Math.abs(dy) > 0.16) return null;
    if (dy > 0.08){ if (z > 4.15 && z < 4.65 && ax < 2.5) return TINT.club; for (var i = 0; i < 5; i++){ var t = z - (1.6 + i * 0.5); if (t > 0 && t < 0.36){ if (dx > -2.3 && dx < 1.1) return (dx * 4 + 20 | 0) % 5 ? '#f7f5ee' : '#c9c4b6'; if (dx > 1.45 && dx < 2.35) return i > 2 ? '#e5483b' : '#f7f5ee'; } } }
    return DARK; }); }, { tint:true, sheet:'late' });
/* THE HOSPITALITY MARQUEE: a deck, a white tent with two peaks, the club's band and flags */
model('marquee', 7.8, 8, function(B){
  slab(B, 0, 0, 10.8, 6.8, 0, 6.2, function(dx, dy, z){ var ax = Math.abs(dx), ay = Math.abs(dy);
    if (z < 0.2) return ax < 5 && ay < 3 ? ((dx * 2 + 30 | 0) % 2 ? WOOD[0] : WOOD[1]) : null;
    if (z < 2.8){ if (dy < -2.84 && dy > -2.96 && ax < 5) return (dx * 2 + 30 | 0) % 2 ? '#fbf8f0' : '#efeadc'; for (var sx = -1; sx <= 1; sx++) if (Math.abs(dx - sx * 4.7) < 0.14 && Math.abs(ay - 2.8) < 0.14) return FRAME;
      if (dy > 3.22 && dy < 3.34 && ax < 5.3 && z > 2.4) return TINT.club; return null; }
    if (ax > 5.3 || ay > 3.3) return null; var top = 2.95; for (var k = -1; k <= 1; k += 2){ var r = Math.hypot(dx - k * 2.6, dy), pk = 2.95 + Math.max(0, 1 - r / 3.2) * 2.1; if (pk > top) top = pk;
      if (Math.hypot(dx - k * 2.6, dy) < 0.06 && z < 6.0) return '#f4f4f4'; if (Math.abs(dy) < 0.05 && dx - k * 2.6 > 0.05 && dx - k * 2.6 < 0.8 && z > 5.5 && z < 5.95) return TINT.club; }
    if (z > top) return null; return ((Math.atan2(dy, dx - (dx > 0 ? 2.6 : -2.6)) * 3 + 20 | 0) % 2) ? '#fbf8f0' : '#efeadc'; }); }, { tint:true, sheet:'late' });
/* THE MEMBERS' LOUNGE (config economy.looks.lounge), from the level it is built: 3 a deck, 4 an awning, 5 a roof lantern, 6 a gold crest */
function lounge(B, lv){ var W = 4.2, D = 3.4, H = 3.3, hd = D / 2;
  block(B, { x:0, y:0, w:W, d:D, wh:H, base:0.4, roof:{ k:'ns', rise:1.5, ov:0.55 },
    S:function(u, t){ var c = door(u + 0.85, t - 0.4, 0.95, 1.85, true); if (c && t > 0.4) return c; c = win(u - 0.9, t, 1.0, 1.2, 2.4); if (c) return c; if (lv >= 6 && Math.abs(t - (H - 0.36)) < 0.07) return GOLD[0]; return null; },
    E:function(u, t){ var c = win(u, t, 1.1, 1.2, 2.4); if (c) return c; if (lv >= 6 && Math.abs(t - (H - 0.36)) < 0.07) return GOLD[0]; return null; },
    G:function(u, t){ if (lv < 6) return null; var r = Math.hypot(u, t - 0.6); return r < 0.34 ? GOLD[r < 0.2 ? 1 : 0] : null; } });
  if (lv >= 3) slab(B, 0, hd + 1.0, 4.6, 1.8, 0, 0.85, function(dx, dy, z){ if (z < 0.25) return (dy * 4 + 20 | 0) % 2 ? WOOD[0] : WOOD[1]; return Math.abs(Math.abs(dx) - 2.2) < 0.06 ? WHITE : null; });
  if (lv >= 4){ awning(B, 0, hd, 4.2, 1.7, 2.75, 0.35, 'S', [TINT.club, '#fbf6e6']); B.solid(-2.1, hd + 1.5, 0.25, 2.1, hd + 1.7, 2.5, function(x, y, z){ return Math.hypot(Math.abs(x) - 2.0, y - hd - 1.6) < 0.07 ? FRAME : null; }, SV); }
  if (lv >= 5) tower(B, 0, 0, H + 0.95, 0.8, { w:1.0, rh:0.75, gold:lv >= 6 }); }
for (var lv = 2; lv <= 6; lv++) (function(lv){ model('lounge-' + lv, 4.6, 7, function(B){ lounge(B, lv); }, { tint:true, sheet:'late' }); })(lv);

function sceneC(){ return { T:PT.THEMES.clubhouse, field:{ h:function(){ return 0; } }, poly:[[0, 0], [1, 0], [1, 1]], allPts:[[0, 0], [1, 1]], mats:{ at:function(){ return 0; } }, bounds:[1e9, 1e9, -1e9, -1e9] }; }
function render(m, map){ var R = m.r * (m.flat ? 1 : 1.42), b = [-R, -R, R, R];
  var land = { gain:1.4, bg:'#6eac54', h:function(){ return 0; }, mat:function(){ return ['g']; }, mats:{ g:['#6eac54', '#6eac54', '#6eac54', 0] },
    build:function(B){ var B1 = m.flat ? flatB(B) : turn(B); m.draw(map ? mapped(B1, map) : B1); } };
  return window.__V3D.render(sceneC(), { elev:ELEV, art:ART, fine:true, tcell:0.125, fx:!map, scene:{ b:b, land:land, zMax:m.h + 1, noGround:true } }); }

function paint(name){ var m = MODELS[name]; if (!m) return null;
  var r = render(m, null), W = r.cv.width, H = r.cv.height, ctx = r.cv.getContext('2d'), d = ctx.getImageData(0, 0, W, H).data, Z = r.Z, y0 = r.zy0 || 0;
  var mk = null; if (m.tint){ var r2 = render(m, function(c){ return CODE[c] || '#777777'; }); if (r2.cv.width !== W || r2.cv.height !== H || (r2.zy0 || 0) !== y0) throw new Error(name + ': the mark painting is another size'); mk = r2.cv.getContext('2d').getImageData(0, 0, W, H).data; }
  var x0 = W, x1 = -1, yA = H, yB = -1, x, y, k;
  for (y = 0; y < H; y++) for (x = 0; x < W; x++){ k = (y * W + x) * 4; if (d[k + 3] >= 128 && Z[(y + y0) * W + x] > -1e8){ if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < yA) yA = y; if (y > yB) yB = y; } }
  if (x1 < 0) return null;
  var w = x1 - x0 + 1, h = yB - yA + 1, c1 = document.createElement('canvas'), c2 = document.createElement('canvas'); c1.width = c2.width = w; c1.height = c2.height = h;
  var g1 = c1.getContext('2d'), g2 = c2.getContext('2d'), i1 = g1.createImageData(w, h), i2 = g2.createImageData(w, h), a = i1.data, zz = i2.data, lo = 1e9, hi = -1e9;
  for (y = 0; y < h; y++) for (x = 0; x < w; x++){ k = ((y + yA) * W + x + x0) * 4; var o = (y * w + x) * 4, dp = Z[(y + yA + y0) * W + x + x0];
    if (d[k + 3] < 128 || dp < -1e8) continue;
    a[o] = d[k]; a[o + 1] = d[k + 1]; a[o + 2] = d[k + 2]; a[o + 3] = 255;
    if (dp < lo) lo = dp; if (dp > hi) hi = dp;
    var v = Math.max(0, Math.min(65535, Math.round((dp - DMIN) / (DMAX - DMIN) * 65535))), cls = 0;
    if (mk){ var mr = mk[k], mg = mk[k + 1], mb = mk[k + 2], mx = Math.max(mr, mg, mb), mn = Math.min(mr, mg, mb); if (mx - mn > 40) cls = mr === mx ? 1 : mg === mx ? 2 : 3; }
    zz[o] = v >> 8; zz[o + 1] = v & 255; zz[o + 2] = cls * 80; zz[o + 3] = 255; }
  if (lo < DMIN || hi > DMAX) throw new Error(name + ': deeper than the depth picture holds (' + lo.toFixed(1) + ' to ' + hi.toFixed(1) + ')');
  g1.putImageData(i1, 0, 0); g2.putImageData(i2, 0, 0);
  var p0 = r.pr(0, 0, 0);
  return { c1:c1, c2:c2, meta:{ w:w, h:h, ax:+(p0[0] - x0).toFixed(2), ay:+(p0[1] - yA).toFixed(2) } }; }
/* a sheet: its models side by side in rows, a clear pixel between them, the colour picture and the depth picture laid out alike */
function sheet(id, only){ var names = Object.keys(MODELS).filter(function(n){ return MODELS[n].sheet === id && (!only || only.indexOf(n) >= 0); }), got = [], MAXW = 1024, x = 1, y = 1, rh = 0, W = 0;
  names.forEach(function(n){ var p = paint(n); if (!p){ console.log('[world] EMPTY ' + n); return; } if (x + p.meta.w + 1 > MAXW && x > 1){ x = 1; y += rh + 1; rh = 0; }
    p.meta.x = x; p.meta.y = y; p.name = n; got.push(p); x += p.meta.w + 1; if (x > W) W = x; if (p.meta.h > rh) rh = p.meta.h; });
  if (!got.length) return null;
  var H = y + rh + 1, c1 = document.createElement('canvas'), c2 = document.createElement('canvas'); c1.width = c2.width = W; c1.height = c2.height = H;
  var g1 = c1.getContext('2d'), g2 = c2.getContext('2d'), models = {};
  got.forEach(function(p){ g1.drawImage(p.c1, p.meta.x, p.meta.y); g2.drawImage(p.c2, p.meta.x, p.meta.y); models[p.name] = p.meta; });
  return { col:c1.toDataURL('image/png'), z:c2.toDataURL('image/png'), w:W, h:H, models:models }; }

return { ART:ART, TINT:TINT, sheets:function(){ var o = {}; Object.keys(MODELS).forEach(function(n){ o[MODELS[n].sheet] = 1; }); return Object.keys(o); }, sheet:sheet };
})();
