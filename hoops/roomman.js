/* Run The Floor: the court's man, off the court.
 *
 * THE OWNER'S CALL (2026-12-24, "Yes"): the new court sprite look comes to the
 * rooms, the front page and the Locker, so the game reads as one art style.
 * courtman.js draws the man. This file is what he needs away from the floor:
 *
 *   his poses   standing, a suit's stillness, a trophy, a wave, a handshake, a
 *               standing dribble, and every idle in idles.js, whose keys are
 *               angles and are turned into his joints here (fromAngles);
 *   his clothes every piece in catalog.js a man can wear: ten tops, seven
 *               jackets, five pairs of legs, six shoes, four hats, glasses,
 *               chains, a watch, a bag, headphones, what is in his hand, and
 *               the suit and the draft cap a ceremony puts him in;
 *   his place   the 44 by 64 grid of baller.js with his feet on the same spot,
 *               so no room, no page and no card moved to take him.
 *
 * IT IS HANDED TO baller.js (use), which is where every screen already asks for
 * a man. The old rig is in that file, unchanged, and check-sprite still holds
 * it: a page or a check that does not load this file draws him.
 *
 * ONE PIXEL IS ONE PIXEL. A man is painted at the size he is shown, `res` pixels
 * to a cell, by the same paint as on the court: the dark line round him, the
 * same light, nothing smoothed. He is a few milliseconds where the old trace was
 * a few hundred, and the same worker pool (baller.js) still takes it off the page.
 *
 * ONLY THE INVENTED HAVE FACES, AND A REAL MAN IS NEVER DRESSED: faceless drops
 * the street look, the court gear and the hair, as it does in baller.js. He may
 * stand in a suit, because a coach does.
 *
 * window.RTF_ROOMMAN (and node, and the paint worker): shot, rows, hand, held,
 * ball, poseFor, kitFor, H, SPOT.
 */
(function(){
'use strict';
var ROOT = typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : null;
var node = typeof require !== 'undefined' && typeof module !== 'undefined';
var B = ROOT && ROOT.RTF_BALLER ? ROOT.RTF_BALLER : node ? require('./baller.js') : null;
var M = ROOT && ROOT.RTF_COURTMAN ? ROOT.RTF_COURTMAN : node ? require('./courtman.js') : null;
if (!B || !B.use || !M || !M.wearer) return;

/* CELL: cells of the grid to one unit of him (a tenth of a foot), so a man of
   6'7" stands as tall as he always did, crown to sole. SPOT is the cell he
   stands on: across it is baller.js's own, and down it puts his soles on the
   row the old ones were on, which is where every room and shadow expects them. */
var W = B.W, H = B.H, CELL = 0.743, TOP = M.SPACE.top, SPOT = { x: 21, y: 59 }, YAW = B.CAM.yaw;
var DOWN = M.SPACE.DOWN;
function clamp(v, a, b){ return v < a ? a : v > b ? b : v; }
function plus(a, b, k){ return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
function mixp(a, b, u){ return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
function unit(v){ var n = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return [v[0] / n, v[1] / n, v[2] / n]; }
function rgb(h){ var n = parseInt(String(h).slice(1), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function hexMix(a, b, t){ var x = rgb(a), y = rgb(b); return '#' + x.map(function(v, i){ var q = Math.round(v + (y[i] - v) * t); return (q < 16 ? '0' : '') + q.toString(16); }).join(''); }
function far(a, b){ var x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); }
var wave = M.wave;
/* which of his sides we see, in eighths of a turn: a stage's yaw is 0 facing us
   and grows as he turns to our right */
function dirOf(yaw){ yaw = yaw == null || !isFinite(+yaw) ? YAW : +yaw; return 4 - yaw / 45; }

// ─── the poses ───────────────────────────────────────────────────────────────

/* HIS SIDES. baller.js called the arm on our right 1, and he faces us, so that
   is his LEFT arm. Everything here is in his own terms (right, up, forward), so
   an arm or a pose from there comes in the other way round. */
function P(rh, lh, x){ var o = { hip: [0, 32.4, 0], lean: 2, side: 0, rh: rh, lh: lh, rf: [5.5, 0, 1.5], lf: [-5.5, 0, -0.5] }; for (var k in x || {}) o[k] = x[k]; return o; }
function flip(p){ var m = function(v){ return v && [-v[0], v[1], v[2], v[3]]; }, o = {}; for (var k in p) o[k] = p[k]; o.hip = m(p.hip); o.side = -(p.side || 0); o.rh = m(p.lh); o.lh = m(p.rh); o.rf = m(p.lf); o.lf = m(p.rf); o.rs = p.ls; o.ls = p.rs; if (p.ball) o.ball = p.ball === 2 ? 2 : -p.ball; return o; }
var REST_R = [11.6, 29, 2.5], REST_L = [-11.6, 29, 2.5];
var POSES = {
  stand: P(REST_R, REST_L),
  suit: P([11.4, 29.5, 3], [-11.4, 29.5, 3], { lean: 1 }),
  cap: P([11.4, 29.5, 3], [-11.4, 29.5, 3], { lean: 1, mood: 0 }),
  up: P([12, 73, 2], [-12, 73, 2], { open: 1, mood: 1, lean: -2, rf: [6.5, 0, 1], lf: [-6.5, 0, 0] }),
  /* held up in front of him, both hands on it */
  trophy: P([4.5, 42, 11], [-4.5, 42, 11], { mood: 1, lean: -2, take: 'trophy' }),
  ball: P(REST_R, [-14, 36, 9], { lean: 4, ball: -1, take: 'ball' }),
  hold: P([13.5, 42, 11.5], REST_L),
  /* his right hand out to the man he is meeting, and the pump: one of the two is
     turned the other way, so the hands meet between them */
  shake0: P([21, 41, 4], REST_L, { lean: 4, side: 3 }), shake1: P([25, 44, 4], REST_L, { lean: 5, side: 4 }), shake2: P([25, 40.5, 4], REST_L, { lean: 5, side: 4 }),
  wave0: P(REST_R, [-13, 70, 5], { open: 1, mood: 1 }), wave1: P(REST_R, [-17, 69, 5], { open: 1, mood: 1 }), wave2: P(REST_R, [-20, 66, 5], { open: 1, mood: 1 }),
};
/* a standing dribble, eight frames of the arm: the catch with the hand high, the
   push, the follow, and back up to wait for it (baller.js draws the ball) */
[[39, 0.5, 9], [33, 1.1, 10], [27, 1.6, 10.5], [24.5, 1.4, 10.5], [27, 1, 10], [31, 0.7, 10], [35.5, 0.5, 9.5], [38.5, 0.4, 9]].forEach(function(q, i){
  POSES['bounce' + i] = P([11.8, 32, 5], [-14.5, q[0], q[2]], { hip: [0, 31.6 - q[1], -0.5], lean: 7 + q[1] * 1.5, rf: [6.5, 0, 2.5], lf: [-6.5, 0, -1.5] });
});
/* a walk across a room, not the court's jog: a heel down in front, then over it,
   and the same on the other side */
POSES.walk0 = P([11.2, 30, -5], [-11.2, 31, 7], { hip: [0, 31.2, 0], lean: 4, rf: [4, 0.4, 8.5, -4], lf: [-4, 2.4, -8, 7], rs: 0.5, ls: -0.5, ph: 0 });
POSES.walk1 = P([11.6, 29, 0], [-11.6, 29, 1.5], { hip: [0, 32.3, 0.5], lean: 4, rf: [4, 0, 0.5], lf: [-4, 3.6, -2.5, 5], ph: 1.5 });
POSES.walk2 = flip(POSES.walk0); POSES.walk3 = flip(POSES.walk1);
/* the rest are the court's own, seen from the front */
['cheer', 'sad', 'shot', 'dunk', 'block', 'dribble'].forEach(function(n){ for (var i = 0; i < 6; i++) if (M.has(n + i) && !POSES[n + i]) POSES[n + i] = flip(M.poseOf(n + i)); });

/* AN IDLE'S KEY TO HIS JOINTS. An arm is two angles from straight down, outward
   positive, each with how much of it is square to us: what is left of its length
   is turned toward us. The hand of an arm that comes in across him is kept in
   front of what it crosses. */
var RAD = Math.PI / 180;
function armOf(q, sd, t, wide){
  var r1 = q[0] * RAD, r2 = q[1] * RAD, f1 = q[2] == null ? 1 : q[2], f2 = q[3] == null ? 1 : q[3], L1 = 10.6 * t, L2 = 10.4 * t;
  var el = [sd * Math.sin(r1) * L1 * f1, -Math.cos(r1) * L1 * f1, L1 * Math.sqrt(Math.max(0, 1 - f1 * f1)) - (Math.cos(r1) > 0 ? 1.2 : -0.6)];
  var hd = [el[0] + sd * Math.sin(r2) * L2 * f2, el[1] - Math.cos(r2) * L2 * f2, el[2] + L2 * Math.sqrt(Math.max(0, 1 - f2 * f2)) + (q[1] < 90 ? 2 : 1)];
  /* how far out from the middle of him the hand is, and what is there */
  var x = sd * hd[0] + 8.3 * wide, y = hd[1];
  if (y < 1 && y > -24 && x < 9.4 * wide) { var u = clamp(Math.abs(x) / (9.4 * wide), 0, 1); hd[2] = Math.max(hd[2], 6 * Math.sqrt(1 - u * u) + 2.6); if (q[1] < -60 && f2 < 1) hd[2] += sd > 0 ? 1.8 : 0; }
  /* folded right over his head and short: that is a salute, a hand at his brow */
  if (q[1] > 215 && f2 < 1) hd = [sd * (4.4 - 8.3 * wide), 7.4 * t, 5.5];
  return { el: el, hand: hd, up: hd[1] > 6 };
}
function fromAngles(f, K){
  var t = K.tall, dip = f.dip || 0, sp = f.sp || 0, lift = f.lift || {}, l1 = lift['1'] || 0, l2 = lift['-1'] || 0, air = Math.min(l1, l2), low = dip > 1.6 ? dip - 1.6 : 0;
  var foot = function(sd, l){ return [sd * (5.5 + sp * 1.4), l * 2.1, 1 + sd * 0.8 + (l - air) * 1.2, l > 0.3 ? 3.5 * Math.min(1, l) : 0]; };
  var o = { hip: [0, 32.4 - dip * 1.9 + air * 2.1, -dip * 0.5 - low * 1.2], lean: 2 + dip * 1.6 + low * 8, side: 0, rh: REST_R, lh: REST_L, rf: foot(1, l2), lf: foot(-1, l1), nod: low * 1.2, ph: dip };
  o.arm = { '-1': armOf(f.a['1'], -1, t, K.wide), '1': armOf(f.a['-1'], 1, t, K.wide) };
  var hi = function(a){ return a.hand[1] > 9; }; if (hi(o.arm[1]) || hi(o.arm[-1])) o.open = 1;
  if (hi(o.arm[1]) && hi(o.arm[-1])) o.mood = 1;
  return o;
}
/* HE STAYS ON HIS PICTURE. The grid is 44 cells across and 64 up, and a tall man
   with his arms out or up is bigger: the reach comes in a little at a time, and
   his elbow takes it, until his hands are on it. */
function keepIn(p, K, yaw){
  var d = dirOf(yaw) * Math.PI / 4, sn = Math.sin(d), cs = Math.cos(d), L = spotX(yaw) / CELL - 6.6, Rr = (W - spotX(yaw)) / CELL - 6.6, T = SPOT.y / CELL - 7.8, o = p;
  /* the crown of a very tall man, or of one off his toes, or in a hat: his jump
     is smaller, and then his knees give a little */
  var h = M.bones(K, p).head, over = h[1] + 1.1 * M.SPACE.head + (K.st && K.st.hat ? 3.4 : K.hair === 'afro' || K.hair === 'flattop' || K.hair === 'bun' ? 3.6 : 2.4) + (h[2] * cs < 0 ? 0 : 0.4) - (SPOT.y / CELL - 1.5);
  if (over > 0) { o = {}; for (var c in p) o[c] = p[c]; var a = Math.min(over, p.rf[1], p.lf[1]); o.rf = p.rf.slice(); o.lf = p.lf.slice(); [o.rf, o.lf].forEach(function(f){ var was = f[1]; f[1] -= a; if (was && f[3]) f[3] *= f[1] / was; }); o.hip = [p.hip[0], p.hip[1] - over, p.hip[2]]; p = o; }
  for (var i = 0; i < 28; i++) {
    var J = M.bones(K, o), bad = {}, any = 0;
    [1, -1].forEach(function(s){ var held = p.take === 'ball', q = J.arms[s].hand, x = q[0] * cs + q[2] * sn, up = q[1] - (q[0] * sn - q[2] * cs) * DOWN, e = J.arms[s].el; up = Math.max(up, e[1] - (e[0] * sn - e[2] * cs) * DOWN - 3); var room = held && s === p.ball ? 3.4 : 0, wide = x < -L + (s > 0 ? room : 0) || x > Rr - (s < 0 ? room : 0), high = up > T - (held && up > 45 ? 6.5 : 0); if (wide || high) { bad[s] = wide ? high ? 3 : 2 : 1; any = 1; } });
    if (!any) return o;
    if (o === p) { o = {}; for (var k in p) o[k] = p[k]; o.arm = {}; if (p.arm) { o.arm[1] = p.arm[1]; o.arm[-1] = p.arm[-1]; } }
    [1, -1].forEach(function(s){ if (!bad[s]) return; var a = J.arms[s], el = plus(a.el, a.sh, -1), h = plus(a.hand, a.sh, -1), u = 0.945; var y = bad[s] & 1 ? u : 1, z = bad[s] & 2 ? -0.4 : 0.5; o.arm[s] = { el: [el[0] * (bad[s] & 2 ? 0.96 : 0.985), el[1] * y, el[2]], hand: [h[0] * u, h[1] * y, h[2] + z] }; });
  }
  return o;
}

/* the pose for what a screen asked for: a named one, an idle's own numbers, how
   far his chest has risen (cells), and whether his eyes are shut */
function poseFor(o, K){
  var n = o.pose || 'stand', fr = !B.isFrame(n) && B._frOf(o.fr), p = fr ? fromAngles(fr, K) : POSES[n] || (B._frames[n] ? fromAngles(B._frames[n], K) : POSES.stand);
  var rise = o.breath != null ? +o.breath || 0 : o.frame === 1 && !B.isFrame(n) ? 0.55 : 0, q = {};
  for (var k in p) q[k] = p[k];
  /* a cup or a phone is held up where it is seen, not hung at his knee */
  if (K.st && K.st.held && p === POSES.stand) { q.rh = POSES.hold.rh; }
  if (rise) q.rise = rise / CELL * 1.25;
  if (o.blink) q.blink = 1;
  /* turned to our left he does it the other way round, so what he reaches for is
     where it was when his picture was turned over, and his number reads */
  if (+o.yaw < 0) { q = flip(q); if (q.arm) { var turn = function(a){ return a && { el: [-a.el[0], a.el[1], a.el[2]], hand: [-a.hand[0], a.hand[1], a.hand[2]], up: a.up }; }, was = q.arm; q.arm = { 1: turn(was[-1]), '-1': turn(was[1]) }; } }
  if (o.hold === 'ball') q.take = 'ball';
  if (q.take) q.ball = q.take === 'ball' ? (+o.yaw < 0 ? 1 : -1) : 2;
  q = keepIn(q, K, o.yaw);
  return q;
}

// ─── what he wears ───────────────────────────────────────────────────────────

/* a street outfit, or the suit, as rows of colour (kit's `rows`) and shapes */
var SUIT = { trouser: '#2a2e38', shoe: '#1c1f27' };
function dressOf(o, c1, c2){
  var real = !!o.faceless, n = o.pose || 'stand', frame = B.isFrame(n) || !!B._frOf(o.fr);
  var suit = n === 'suit' || n === 'cap' || frame && (o.dress === 'suit' || o.dress === 'cap'), cap = n === 'cap' || frame && o.dress === 'cap', rows = {}, st;
  if (o.ctx === 'street' && !real) {
    var w = B.wearNorm(o.wear), cc = function(slot, i, d){ var it = w[slot]; return it && it.c[i] ? it.c[i] : d; };
    st = { w: w, top: w.top.k, bottom: w.bottom.k, outer: w.outer ? w.outer.k : '', shoe: w.shoes ? w.shoes.k : 'sneaker', hat: w.hat ? w.hat.k : '', socks: w.socks ? w.socks.k : '', chain: w.chain ? w.chain.k : '', watch: !!w.watch, bag: w.bag ? w.bag.k : '', phones: !!w.phones, held: w.held ? w.held.k : '', eyes: w.eyes ? w.eyes.k : '', two: !!w.bottom.c[1] };
    var t0 = cc('top', 0, '#f1f0ea'), o0 = cc('outer', 0, '#1f3a6b'), b0 = cc('bottom', 0, '#3d5a86');
    rows.top = t0; rows.top2 = cc('top', 1, hexMix(t0, '#000000', 0.18)); st.print = st.top === 'tee' && w.top.c[1] && far(t0, w.top.c[1]) > 110;
    rows.btm = b0; if (st.two || st.bottom === 'jeans') rows.btm2 = cc('bottom', 1, hexMix(b0, '#f4f2ec', 0.35));
    if (st.outer) { rows.out1 = o0; rows.out2 = cc('outer', 1, '#f1ede2'); rows.out3 = cc('outer', 2, hexMix(o0, '#f4f2ec', 0.6)); }
    rows.shoe = w.shoes ? cc('shoes', 0, '#f2f2f0') : '#f2f2f0'; rows.strim = cc('shoes', 1, '#c9ccd3'); rows.sole2 = cc('shoes', 2, '#e8e2d4');
    if (st.hat) { rows.hat = cc('hat', 0, '#2a2e38'); rows.hat2 = cc('hat', 1, hexMix(rows.hat, '#000000', 0.25)); }
    if (st.eyes) { rows.frame = cc('eyes', 0, '#16181d'); if (st.eyes !== 'frames') rows.lens = cc('eyes', 1, '#1a1c22'); }
    if (st.chain) rows.chain = cc('chain', 0, '#e3a92f');
    if (st.socks) rows.socks = cc('socks', 0, '#f1f0ea');
    if (st.watch) { rows.wface = cc('watch', 0, '#c9ccd3'); rows.wband = cc('watch', 1, '#2a2e38'); }
    if (st.bag) { rows.bag = cc('bag', 0, '#2a2e38'); rows.bag2 = cc('bag', 1, hexMix(rows.bag, '#000000', 0.3)); }
    if (st.phones) { rows.phn = cc('phones', 0, '#1d1f24'); rows.phn2 = cc('phones', 1, hexMix(rows.phn, '#f4f2ec', 0.25)); }
    if (st.held) { rows.cup = cc('held', 0, '#f1f0ea'); rows.cup2 = cc('held', 1, '#8a5a32'); }
  } else if (suit) {
    var jk = hexMix(c1, '#14161c', 0.66), cloth = lumOf(jk) < 0.1 ? hexMix(jk, '#5a6078', 0.22) : jk;
    st = { suit: 1, top: 'shirt', bottom: 'trousers', outer: 'suit', shoe: 'dress', hat: cap && !real ? 'cap' : '', socks: '', chain: '', bag: '', held: '', eyes: '', tie: 1 };
    rows.top = '#f1f1ec'; rows.top2 = '#d8d8d0'; rows.out1 = cloth; rows.out2 = cloth; rows.out3 = hexMix(cloth, '#0b0d14', 0.55); rows.btm = SUIT.trouser; rows.shoe = SUIT.shoe; rows.strim = SUIT.shoe; rows.sole2 = '#8a8478';
    rows.tie = far(c1, cloth) > 70 ? c1 : c2; rows.pocket = c2;
    if (st.hat) { rows.hat = c1; rows.hat2 = c2; }
  }
  if (!st) return null;
  return { st: st, rows: rows };
}
function lumOf(h){ var c = rgb(h); return (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255; }

/* a man, dressed, kept: everything that does not change from frame to frame */
var KITS = {}, KN = 0;
/* what hair does under a hat: it is flat, or it hangs, or it stands out below it */
var UNDER = { bald: 'bald', long: 'long', braids: 'braids', afro: 'buzz' };
function kitFor(look, o){
  var L = B.normal(look), c1 = o.c1 || '#2b3242', c2 = B.contrastFix(c1, o.c2 || '#c9ccd6'), D = dressOf(o, c1, c2), take = o.hold === 'ball' || o.pose === 'ball' ? 'ball' : o.pose === 'trophy' ? 'trophy' : '';
  var key = JSON.stringify([L, c1, c2, o.num == null ? '' : o.num, o.age >= 33 ? o.age : 0, o.faceless ? 1 : 0, take, D ? [D.st, D.rows] : o.faceless ? 0 : o.cwear || 0]), K = KITS[key];
  if (K) return K;
  var rows = {}, k; if (D) for (k in D.rows) rows[k] = D.rows[k];
  if (take === 'ball') { rows.ball = '#ee7f2c'; rows.seam = '#56221a'; }
  if (take === 'trophy') { rows.gold = '#e3a92f'; rows.wood = '#3a2417'; }
  if (D && !o.faceless) { L = Object.assign({}, L, { band: 'none', sleeve: 'none' }); }
  /* the arm inside a sleeve is the sleeve's colour, so no skin shows at a seam */
  if (D && !o.faceless || D && D.st.suit) { k = D.st.outer ? OUTERS[D.st.outer] : null; rows.under = k ? (D.st.outer === 'varsity' ? rows.out2 : rows.out1) : rows.top; }
  K = M.kit(L, { c1: c1, c2: c2, num: take === 'trophy' ? '' : o.num, age: o.age, faceless: o.faceless, cwear: D ? null : o.cwear, room: 1, rows: rows, st: D ? D.st : null });
  if (D && D.st.hat) { K.puff = K.hair === 'afro'; K.hair = UNDER[K.hair] || 'buzz'; }
  if (D && !K.st.suit) K.num = '';
  if (D) K.slope = 1.5;
  if (D && (D.st.outer || TOPS[D.st.top].sleeve)) K.gear.under = D.st.outer || TOPS[D.st.top].sleeve === 2 ? 'long' : 'tee';
  if (take) K.extra = take === 'ball' ? ballIn : trophyIn;
  if (++KN > 60) { KITS = {}; KN = 1; }
  return KITS[key] = K;
}

/* ── the clothes, as solids over his own skeleton ──
   Called by courtman.js's paint in three turns: body (his legs and what covers
   the middle of him) before his arms, arms (sleeves, a watch, what he carries)
   after them, and head (a hat, glasses, headphones) over his face. */
var G_LEG = { 1: 2, '-1': 3 }, G_SHOE = { 1: 4, '-1': 5 }, G_SEAT = 10, G_TOP = 11, G_ARM = { 1: 12, '-1': 13 }, G_HEAD = 15, G_OUT = 16, G_HAT = 17, G_CANS = 18, G_CHAIN = 19, G_BAG = 20, G_HELD = 21, G_BALL = 22, G_LAPEL = 23;
/* neck: how the collar is cut; sleeve: 0 none, 1 short, 2 long; fit: how far it
   stands off him; hem: how far under his belt it hangs */
var TOPS = {
  tee: { neck: 'crew', sleeve: 1, fit: 0.5, hem: 3.4 }, longsleeve: { neck: 'crew', sleeve: 2, fit: 0.5, hem: 3.4 }, tank: { neck: 'scoop', sleeve: 0, fit: 0.2, hem: 3.4 },
  jersey: { neck: 'vee', sleeve: 0, fit: 0.9, hem: 5 }, polo: { neck: 'collar', sleeve: 1, fit: 0.5, hem: 3 }, buttonup: { neck: 'collar', sleeve: 2, fit: 0.6, hem: 4 },
  flannel: { neck: 'collar', sleeve: 2, fit: 0.8, hem: 4.6 }, knit: { neck: 'crew', sleeve: 2, fit: 1, hem: 2.6 }, turtleneck: { neck: 'turtle', sleeve: 2, fit: 0.5, hem: 2.8 },
  hoodie: { neck: 'hood', sleeve: 2, fit: 1.3, hem: 3 }, shirt: { neck: 'collar', sleeve: 2, fit: 0.3, hem: 1 },
};
var OUTERS = {
  varsity: { open: 2.6, fit: 1.5, hem: 3, rib: 1 }, bomber: { fit: 1.7, hem: 2.4, rib: 1 }, puffer: { fit: 3, hem: 3.6, quilt: 1 }, denim: { open: 2.4, fit: 1.3, hem: 2.4, collar: 1 },
  blazer: { open: 1.2, fit: 1.2, hem: 7, lapel: 1 }, suit: { open: 1, fit: 0.9, hem: 7, lapel: 1 }, trench: { open: 1.6, fit: 1.4, hem: 7, lapel: 1, long: 1 }, track: { fit: 1.1, hem: 3, stripe: 1 },
};
function dresser(X){
  var K = X.K, J = X.J, R = X.R, st = K.st, s = X.s, fine = X.fine, cs = X.cs, sn = X.sn, limb = X.limb, ball = X.ball, lm = K.limb, wide = K.wide, fo = M.SPACE.foot, T = TOPS[st.top] || TOPS.tee, O = OUTERS[st.outer] || null, TL = J.TL, hr = M.SPACE.head;
  var along = function(k){ return plus(J.hip, J.up, k); };
  /* a shape square to his trunk: right, forward and up of a point on his spine */
  var on = function(x, down, f){ var p = along(TL + 0.6 - down); return [p[0] + x * wide, p[1], p[2] + f]; };
  /* how wide and how deep a shirt is, `down` from his shoulders: it hangs from
     them in a straight line rather than following him in at the waist */
  var girth = function(down, fit, long){
    var u = clamp(down / (TL + 3), 0, 1.4), sh = down < 3 ? Math.pow(down / 3, 0.5) : 1, w = (9.5 - 0.7 * u) * wide + fit;
    return [5 * wide + fit * 0.7 + (w - 5 * wide - fit * 0.7) * sh, (5.8 - 0.2 * u) * (0.6 + 0.4 * wide) + fit * 0.8 - (1 - sh) * 1.7, Math.max(0, down - TL + 5) * 0.32];
  };
  /* how far forward of his spine the front of what he has on is */
  var chest = function(x, down){ var g = girth(down, O ? O.fit + 0.4 : T.fit); return g[1] * Math.sqrt(Math.max(0, 1 - Math.pow(x * wide / g[0], 2))); };
  var cloth = function(len, hang){ return function(X2, F, t){ var dn = (1 - t) * len; return wave(X2 * 1.15 + J.ph * 2 + t * 3.4) * (dn > len * 0.55 ? (dn / len - 0.55) * hang : 0) + wave(X2 * 0.55 + dn * 0.44 + J.ph) * 0.13 * (dn > 4 ? 1 : 0.2); }; };

  function neckline(x, down, front, w, d){ var nk = front ? d : 1.8; return x * x / (w * w) + down * down / (nk * nk); }

  function trouserLeg(sd){
    var g = G_LEG[sd], L = J.legs[sd], k = st.bottom, hip = [L.hip[0], L.hip[1] + 1, L.hip[2]], shin = unit(plus(L.an, L.kn, -1)), th = unit(plus(L.kn, hip, -1));
    var bare = k === 'shorts', roll = k === 'jeans' && st.socks, R1 = { jeans: [4.45, 3.35, 2.75], sweats: [4.6, 3.6, 2.5], cargos: [4.8, 3.9, 3.05], trousers: [4.2, 3.05, 2.6] }[k];
    var knee = function(t, ex){ return wave(t * 34 + ex * 2) * (t > 0.86 ? 0.2 : 0.05); };
    if (bare) {
      var back = unit([0, shin[2], -shin[1]]); if (back[2] > 0) back = [-back[0], -back[1], -back[2]];
      var top = st.socks === 'high' ? 0.3 : st.socks === 'ankle' ? 0.9 : 0.62;
      limb(L.hip, L.kn, 4 * lm, 2.75 * lm, R.skin, g, [0.35 * lm, 0.5, 0.5, [0, 0, 1]]); ball(L.kn, 2.65 * lm, 2.8 * lm, R.skin, g);
      limb(L.kn, L.an, 2.55 * lm, 1.62 * lm, function(t){ return t > top ? (st.socks ? R.socks : R.sock) : R.skin; }, g, [0.95 * lm, 0.3, 0.36, plus([0, 0, 0], back, 0.75)], function(t){ return t > top && t < top + 0.05 ? 0.4 : 0; });
      limb(hip, mixp(L.hip, L.kn, 0.86), 5 * lm, 5.1 * lm, R.btm, g + 4, null, function(t, ex, ey){ return wave(ex * 5 + t * 2 + sd) * 0.24 * t - (t > 0.93 ? 0.45 : 0); }, true);
      return;
    }
    /* the side seam of him, for a stripe or a pocket: out from his leg */
    var side = function(ex, ey, q){ return (ex * cs + q * sn) * sd; };
    limb(hip, L.kn, R1[0] * lm, R1[1] * lm, function(t, ex, ey, q){
      if (k === 'sweats' && st.two && side(ex, ey, q) > 0.8) return R.btm2;
      if (k === 'cargos') { if (st.two && camo(ex, t, sd)) return R.btm2; }
      return R.btm;
    }, g, null, function(t, ex, ey, q){
      var d = knee(t, ex);
      if (k === 'trousers' && Math.abs(ex * sn - q * cs - 1) < 0.02) d += 0.5;
      if (k === 'jeans') { if (t > 0.15 && t < 0.8 && ex * sn - q * cs > 0.8) d += 0.28; if (Math.abs(side(ex, ey, q) - 0.86) < 0.07) d -= 0.5; }
      return d;
    });
    ball(L.kn, R1[1] * lm, R1[1] * lm, R.btm, g);
    /* rolled over a pair of socks, higher over a tall pair, and sat on top of a tall shoe */
    var tallShoe = st.shoe === 'hitop' || st.shoe === 'boot', end = roll ? mixp(L.kn, L.an, st.socks === 'high' ? 0.48 : 0.66) : plus(L.an, shin, k === 'sweats' ? -0.6 : tallShoe ? -2 : 0.6);
    limb(L.kn, end, R1[1] * lm, (roll ? 3 : R1[2]) * lm, function(t, ex, ey, q){
      if (k === 'jeans' && t > 0.88) return R.btm2;
      if (k === 'sweats' && st.two && t < 0.9 && side(ex, ey, q) > 0.8) return R.btm2;
      if (k === 'cargos' && st.two && camo(ex, t + 1, sd)) return R.btm2;
      return R.btm;
    }, g, null, function(t, ex){
      if (k === 'sweats') return t > 0.88 ? (wave(ex * 9) > 0 ? -0.45 : 0.1) : wave(t * 30 + ex * 2) * (t > 0.6 ? 0.26 : 0.06);
      if (k === 'jeans') return t > 0.88 ? (t < 0.91 ? -0.6 : 0.2) : wave(t * 26 + ex * 2.4) * (t > 0.55 ? 0.22 : 0.05);
      return wave(t * 24 + ex * 2) * (t > 0.65 ? 0.2 : 0.05) - (t > 0.95 ? 0.4 : 0);
    }, true);
    if (roll) { var bareTo = st.socks === 'ankle' ? 0.6 : 0; limb(end, L.an, 2.1 * lm, 1.7 * lm, function(t){ return t < bareTo ? R.skin : R.socks; }, g, null, function(t){ return t > bareTo && t < bareTo + 0.16 ? 0.35 : 0; }); }
    if (k === 'cargos') { var pc = mixp(hip, L.kn, 0.66); limb([pc[0] + sd * 3.4 * lm, pc[1] + 2.4, pc[2] - 0.4], [pc[0] + sd * 3.2 * lm, pc[1] - 2.4, pc[2] - 0.2], 2 * lm, 2.1 * lm, st.two ? function(t, ex){ return camo(ex, t + 2, sd) ? R.btm2 : R.btm; } : R.btm, g, null, function(t){ return t > 0.2 && t < 0.36 ? -0.8 : t < 0.2 ? 0.12 : 0; }); }
  }
  /* woodland: broad blotches laid on the leg */
  function camo(ex, t, sd){ return wave(ex * 2.6 + t * 9 + sd * 1.7) * wave(t * 13 - ex * 2 + 0.6) + 0.5 * wave(ex * 3 - t * 7 + sd) > 0.3; }

  function shoe(sd){
    var g = G_SHOE[sd], L = J.legs[sd], a = L.an, k = st.shoe, td = L.toe, shin = unit(plus(L.an, L.kn, -1));
    var toe = [a[0] + sd * 1.1, a[1] - 1 - td * 0.55, a[2] + 6.4 * fo * Math.cos(td * 0.11)], heel = [a[0], a[1] - 0.9 + td * 0.35, a[2] - 2 * fo], f = unit(plus(toe, heel, -1)), dn = [-f[1] * f[0], -(1 - f[1] * f[1]), -f[1] * f[2]];
    var sole = function(r0, r1, m, drop){ limb(plus(plus(heel, dn, drop * fo), f, -0.15), plus(plus(toe, dn, drop * fo - 0.1), f, 0.3), r0 * fo, r1 * fo, m, g, null, function(){ return 0.25; }, false, -1.2); };
    if (k === 'slide') {
      sole(2.65, 2.7, R.sole2, 1.1);
      limb(heel, toe, 2 * fo, 2.1 * fo, st.socks ? R.socks : R.skin, g);
      limb(mixp(heel, toe, 0.44), mixp(heel, toe, 0.8), 2.75 * fo, 2.6 * fo, function(t){ return t > 0.42 && t < 0.62 ? R.strim : R.shoe; }, g, null, null, false, 0.3);
      return;
    }
    if (k === 'dress') {
      limb(heel, plus(toe, f, 0.5), 2.45 * fo, 2.05 * fo, function(t, ex, ey){ return ey > 0.55 ? R.strim : R.shoe; }, g, null, function(t, ex, ey){ return t > 0.7 && ey < -0.35 && ey > -0.75 ? 0.75 : t > 0.6 && t < 0.66 ? -0.5 : 0; });
      sole(2.35, 2, R.sole2, 0.9); return;
    }
    var hi = k === 'boot' ? 4.4 : k === 'hitop' ? 2.8 : k === 'runner' ? 0.5 : 0.9, fat = k === 'boot' ? 0.25 : 0;
    limb(a, plus(a, shin, -hi), (2.35 + fat) * fo, (hi > 2 ? 2.75 : 2.2 + fat) * fo, function(t){ return hi > 2 && t > 0.8 ? R.strim : R.shoe; }, g);
    limb(heel, toe, (2.75 + fat) * fo, (k === 'runner' ? 2.3 : 2.55 + fat) * fo, function(t, ex, ey){
      if (fine) {
        if (t < 0.05 && ey < -0.1) return R.strim;
        if (t > 0.42 && t < 0.72 && ey < -0.42) return (Math.floor(t * 34) & 1) ? (k === 'boot' ? R.strim : R.sole2) : R.shoe;
        if (k === 'boot') return R.shoe;
        if (k === 'runner' ? Math.abs(ey - 0.5 + t * 0.9) < 0.2 && t > 0.1 && t < 0.85 : t > 0.34 && t < 0.62 && ey > -0.3 && ey < 0.62) return R.strim;
      }
      return R.shoe;
    }, g, null, fine ? function(t, ex, ey){ return t > 0.78 ? (k === 'boot' ? 0.25 : 0.1) : k === 'boot' && t > 0.74 ? -0.5 : 0; } : null);
    sole(k === 'runner' ? 2.95 : 2.75 + fat, k === 'runner' ? 2.6 : 2.55 + fat, k === 'boot' ? function(t){ return R.sole2; } : R.sole2, k === 'runner' ? 1.25 : 1.05);
  }

  /* the shirt under everything: what colour a spot on it is. d2 is how far it is
     from his shoulders, x across him, both in his own units */
  function topMat(len, hem){
    var k = st.top;
    return function(X2, F, t, front){
      var x = Math.abs(X2) / wide, d2 = (1 - t) * len, sx = X2 / wide;
      if (T.neck === 'vee') { if (front && x < Math.max(0, 5.4 - d2) * 0.62 || neckline(x, d2, front, 3.4, 2) < 1) return R.skin; if (front && x < Math.max(0, 6.6 - d2) * 0.66 || neckline(x, d2, front, 4.3, 3) < 1) return R.top2; }
      else if (T.neck === 'scoop') { var a = neckline(x, d2, front, 4, 5.6); if (a < 1) return R.skin; if (a < 1.5) return R.top2; }
      else if (T.neck === 'turtle') { if (neckline(x, d2, front, 3.9, 3.4) < 1) return R.top2; }
      else { var b = neckline(x, d2, front, 3.4, st.tie ? 1.1 : T.neck === 'collar' ? 3.6 : 3); if (b < 1) return R.skin; if (b < 1.7 && (T.neck === 'crew')) return R.top2; }
      if (!T.sleeve) { var arm = d2 > 8.4 ? 99 : 9.2 - Math.pow(Math.max(0, 1 - d2 / 8.4), 0.55) * 4; if (x > arm) return R.skin; if (x > arm - 0.9) return R.top2; }
      if (st.tie && front && x < 0.55 + Math.min(0.75, d2 * 0.05)) return R.tie;
      if (T.neck === 'collar' && front && !st.tie && x < 0.42 && (d2 < (k === 'polo' ? 8 : 99))) return (Math.floor(d2 * 0.62) % 2 && Math.abs(((d2 * 0.62) % 1) - 0.5) < 0.28) ? R.top2 : R.top;
      if (k === 'flannel') { var gx = (((sx * 0.36) % 1) + 1) % 1 < 0.36, gy = (((d2 * 0.36) % 1) + 1) % 1 < 0.36; if (gx || gy) return R.top2; }
      if (k === 'jersey' && x > 7.1) return R.top2;
      if (k === 'knit' && d2 > len - 2.4) return R.top2;
      if (k === 'longsleeve' && Math.abs(d2 - 9.4) < 1 && far2(R.top, R.top2)) return R.top2;
      if (st.print && front && x < 3.6 && d2 > 6.4 && d2 < 12) { var u = Math.floor((sx + 3.6) / 1.2), v = Math.floor((d2 - 6.4) / 1.12); if (PRINT[v] && PRINT[v].charAt(u) === '#') return R.top2; }
      if (k === 'hoodie' && front && !O && Math.abs(x - 1.6) < 0.42 && d2 > 3 && d2 < 8.6) return R.top2;
      return R.top;
    };
  }
  function far2(a, b){ var p = K.pal[a + 3], q = K.pal[b + 3]; return Math.abs((p & 255) - (q & 255)) + Math.abs((p >> 8 & 255) - (q >> 8 & 255)) + Math.abs((p >> 16 & 255) - (q >> 16 & 255)) > 200; }
  function topFold(len){
    var k = st.top, base = cloth(len, k === 'hoodie' ? 1.5 : 1.1);
    return function(X2, F, t, front){
      var d = base(X2, F, t), x = Math.abs(X2) / wide, d2 = (1 - t) * len;
      if (d2 > len - 0.8) d -= 0.45;
      if (k === 'hoodie') { if (d2 > len - 2.4) d += wave(X2 * 6) > 0 ? -0.4 : 0; if (front && d2 > 13.6 && d2 < 20 && (Math.abs(d2 - 13.9) < 0.5 || Math.abs(x - (3.4 + (d2 - 13.6) * 0.42)) < 0.4 && d2 < 19)) d -= 0.6; }
      if (k === 'turtleneck' && neckline(x, d2, front, 3.9, 3.4) < 1) d += (d2 * 0.9 & 1) ? -0.5 : 0.15;
      if (k === 'knit') d += Math.abs(((x * 0.62) % 1) - 0.5) < 0.14 ? -0.42 : 0.06;
      if (k === 'jersey' && ((Math.floor(X2 * 1.6) + Math.floor(d2 * 1.6)) & 3) === 0) d -= 0.2;
      return d;
    };
  }
  function collar(m, r, fit, near){
    /* two points of a shirt, folded down either side of his throat */
    [1, -1].forEach(function(sd){ limb(on(sd * 3.7, -0.2, 0), on(sd * 1.9, 3.2, chest(2, 3.2) + fit), r, r * 0.8, m, G_LAPEL, null, function(t, ex, ey){ return ey > 0.35 ? -0.7 : 0.3; }, false, 1.6 + (near || 0)); });
    limb(on(3.4, -0.3, -1.6), on(-3.4, -0.3, -1.6), r + 0.3, r + 0.3, m, G_LAPEL);
  }

  function body(){
    [1, -1].forEach(function(sd){ trouserLeg(sd); shoe(sd); });
    /* the seat, and a belt or a drawn waist over it */
    limb([J.hip[0] - 2.6 * wide, J.hip[1] + 0.8, J.hip[2]], [J.hip[0] + 2.6 * wide, J.hip[1] + 0.8, J.hip[2]], 4.5 * lm, 4.5 * lm, R.btm, G_SEAT);
    var hem = O ? Math.min(T.hem, O.hem - 1.4) : T.hem, len = TL + 0.6 + hem;
    X.slab(along(-hem), along(TL + 0.6), function(t){ return girth((1 - t) * len, T.fit); }, topMat(len, hem), G_TOP, topFold(len));
    if (T.neck === 'collar') collar(R.top, st.tie ? 0.95 : 1.05, 0.2, st.tie ? 0.6 : 0);
    if (T.neck === 'turtle') limb(on(0, 1, -0.4), on(0, -2.4, 0), 3.5, 3.1, R.top2, G_TOP, null, function(t){ return wave(t * 13) * 0.3; }, true);
    if (T.neck === 'hood') { limb(on(-4.4, 0.6, -2.4), on(4.4, 0.6, -2.4), 2.9, 2.9, R.top, G_LAPEL, [0.8, 0.5, 0.6, [0, 0, -1]], function(t, ex, ey){ return ey > 0.3 ? -0.3 : 0.08; }); [1, -1].forEach(function(sd){ limb(on(sd * 4.5, 0.4, -1.4), on(sd * 1.3, 3.6, chest(1.3, 3.6)), 2.2, 1.2, R.top, G_LAPEL, null, function(t, ex, ey){ return ey < -0.2 ? 0.1 : -0.12; }); }); }
    if (O) outer();
    chain(); bag();
  }

  /* a jacket: over the shirt, open or shut */
  function outer(){
    var k = st.outer, fit = T.fit * 0.4 + O.fit, hem = O.hem, len = TL + 0.6 + hem;
    /* how far the front stands open at a height: closed at the button, wide at the collar */
    var gapAt = function(d2){ return !O.open ? 0 : O.lapel ? (d2 < 13 ? O.open * 0.2 + (13 - d2) * 0.36 : d2 > 17 ? (d2 - 17) * 0.24 : 0.05) : O.open + Math.max(0, 5 - d2) * 0.3; };
    X.slab(along(-hem), along(TL + 0.6), function(t){ var g = girth((1 - t) * len, fit); return g; }, function(X2, F, t, front){
      var x = Math.abs(X2) / wide, sx = X2 / wide, d2 = (1 - t) * len;
      if (neckline(x, d2, front, 3.7, O.open ? 3 : 2.2) < 1) return -1;
      if (O.open && front) { var gp = gapAt(d2); if (x < gp) return -1; if (O.lapel && x < gp + 1.9 && d2 < 13) return R.out2; if (!O.lapel && x < gp + 0.6) return O.rib ? R.out3 : R.out1; }
      if (O.rib && (d2 > len - 2.5 || neckline(x, d2, front, 5, 4) < 1)) return ((d2 * 1.15) & 1) ? R.out3 : R.out2;
      if (!O.open && front && x < 0.5) return R.out3;
      if (k === 'puffer' && neckline(x, d2, front, 4.8, 4) < 1) return R.out2;
      if (k === 'track' && x > 6.3 && d2 < 9 && Math.abs(F) < 3.4) return R.out2;
      if (k === 'track' && d2 > 9 && d2 < 10.4) return R.out2;
      if (k === 'varsity' && front && sx < -3.4 && sx > -6.4 && d2 > 6 && d2 < 10) return sx > -4 || sx < -5.8 || d2 < 6.6 ? R.out3 : R.out2;
      if (k === 'denim' && front && (Math.abs(x - 4.9) < 0.22 || Math.abs(d2 - 7) < 0.3 && x > 3)) return R.out2;
      if (st.suit) { if (front && sx < -4.2 && sx > -6.4 && d2 > 6.6 && d2 < 7.8) return R.pocket; }
      if (O.lapel && front && x < gapAt(d2) + 1.2 && x > gapAt(d2) + 0.3 && (Math.abs(d2 - 14.6) < 0.55 || Math.abs(d2 - 18) < 0.55)) return R.out3;
      return R.out1;
    }, G_OUT, function(X2, F, t, front){
      var x = Math.abs(X2) / wide, d2 = (1 - t) * len, d = cloth(len, 0.9)(X2, F, t);
      if (O.quilt) { var q = ((d2 - 3) / 3.7) % 1; d = q < 0.16 ? -0.9 : q > 0.45 && q < 0.75 ? 0.3 : 0; }
      if (O.lapel && front && d2 < 13) { var gp = gapAt(d2); if (Math.abs(x - gp - 1.9) < 0.3) d -= 0.9; else if (x < gp + 1.9) d += X2 * sn > 0 ? -0.14 : 0.2; }
      if (O.lapel && front && d2 >= 13 && x < gapAt(d2) + 0.35) d -= 0.8;
      if (O.lapel && front && Math.abs(d2 - 18.5) < 0.35 && x > 3.6 && x < 7) d -= 0.6;
      if (k === 'trench' && Math.abs(d2 - TL + 0.4) < 1.1) d -= 0.5;
      if (d2 > len - 0.8) d -= 0.4;
      return d;
    }, 0.1);
    if (O.long) {
      /* the coat's skirt, to the knee and split down the front */
      var kn = (J.legs[1].kn[1] + J.legs[-1].kn[1]) / 2 - 2.5, a = [J.hip[0], kn, J.hip[2] + 0.4], b = along(-hem + 1.2), h2 = b[1] - kn;
      X.slab(a, b, function(t){ var g = girth(TL + hem, fit); return [g[0] + (1 - t) * 1.6, g[1] + (1 - t) * 1.9, 3]; }, function(X2, F, t, front){ return front && Math.abs(X2) < 0.5 + (1 - t) * 1.5 ? -1 : R.out1; }, G_OUT, function(X2, F, t){ return wave(X2 * 1.2 + 1) * 0.3 * (1 - t) - (1 - t < 0.05 ? 0.5 : 0); }, 0.1);
      limb(on(-6, TL - 0.4, chest(6, TL) * 0.9), on(6, TL - 0.4, chest(6, TL) * 0.9), 0.8, 0.8, R.out3, G_OUT, null, null, false, 0.6);
    }
    if (O.collar) collar(R.out1, 1.3, 0.8, 0.5);
    if (O.lapel) limb(on(4, 0, -1.4), on(-4, 0, -1.4), 1.7, 1.7, R.out2, G_LAPEL);
    if (k === 'puffer') limb(on(0, 1.4, -0.5), on(0, -2, -0.3), 4.6, 4.1, R.out2, G_OUT, null, function(t){ return t > 0.4 && t < 0.52 ? -0.7 : 0.05; }, true, -0.4);
    if (k === 'track' || k === 'bomber') limb(on(0, 1.2, -0.5), on(0, -1.2, -0.2), 4, 3.7, k === 'track' ? R.out2 : R.out3, G_OUT, null, null, true, -0.4);
  }

  function chain(){
    if (!st.chain) return;
    /* it lies on what he has on, lowest in the middle of his chest */
    var k = st.chain, n = 18, drop = k === 'cuban' ? 6 : k === 'beads' ? 6.6 : 8.4, th = k === 'cuban' ? 1.02 : k === 'beads' ? 0.95 : 0.7, was = null, lift = O && !O.open ? 0.6 : 0;
    for (var i = 0; i <= n; i++) { var u = i / n * 2 - 1, x = u * 4.3, d = 0.6 + (1 - u * u) * drop, p = on(x, d, (O && O.open ? girth(d, T.fit + 0.6)[1] : chest(x, d) + lift) * (1 - Math.pow(u, 6) * 0.5) + 0.8);
      if (k === 'beads') { if (i % 2 === 0) ball(p, 1.05, 1.05, R.chain, G_CHAIN, null, 0, 0.8); }
      else if (was) limb(was, p, th, th, R.chain, G_CHAIN, null, k === 'cuban' ? (function(i){ return function(){ return i % 2 ? 0.5 : -0.25; }; })(i) : function(){ return 0.25; }, false, 0.8);
      was = p; }
    if (k === 'chain') { var q = on(0, 0.6 + drop + 1.3, (O && O.open ? girth(9, T.fit + 0.6)[1] : chest(0, 9) + lift) + 1); limb(q, [q[0], q[1] - 1.6, q[2]], 1.5, 1.3, R.chain, G_CHAIN, null, function(t, ex, ey){ return ey < 0 ? 0.6 : 0; }, false, 1); }
  }
  function bag(){
    var k = st.bag; if (!k) return;
    var F = function(x, d){ return chest(x, d) + 0.6; };
    if (k === 'backpack') {
      var back = girth(9, O ? O.fit : T.fit)[1];
      limb(on(0, 3.6, -back - 3), on(0, TL - 2, -back - 3.4), 6.6, 7, function(t, ex, ey){ return t > 0.48 && t < 0.56 ? R.bag2 : R.bag; }, G_BAG);
      [1, -1].forEach(function(sd){ var pts = [on(sd * 5.6, 0.6, -2), on(sd * 5.8, 1.3, F(5.8, 2)), on(sd * 6, 8, F(6, 8)), on(sd * 7.4, 13.5, F(7.4, 13.5) * 0.7)]; for (var i = 0; i < 3; i++) limb(pts[i], pts[i + 1], 1.05, 1.05, R.bag2, G_BAG, null, function(t, ex){ return ex > 0.4 ? -0.3 : 0.1; }, false, 0.7); });
      return;
    }
    /* a strap over his left shoulder and across him, to the bag at his right */
    var low = k === 'duffel' ? TL + 1 : TL - 3.4, path = [on(-5.4, 0.7, -1.4), on(-4.9, 1.8, F(4.9, 2)), on(-1.6, 7, F(1.6, 7)), on(3, 13, F(3, 13)), on(7, low, F(7, low) * 0.8)];
    for (var i = 0; i < 4; i++) limb(path[i], path[i + 1], 0.85, 0.85, R.bag2, G_BAG, null, null, false, 0.7);
    if (k === 'crossbody') { var c = on(5.6, TL - 1.2, F(5.6, TL) + 1.2); limb([c[0] - 2.8, c[1], c[2] + 0.3], [c[0] + 2.4, c[1], c[2] - 1], 3, 3, function(t, ex, ey){ return ey > -0.42 && ey < -0.16 ? R.bag2 : R.bag; }, G_BAG, null, null, false, 0.4); }
    else { var q = [J.hip[0] + 12.4 * wide, J.hip[1] - 1.5, J.hip[2]]; limb([q[0], q[1], q[2] - 5.6], [q[0] + 0.4, q[1], q[2] + 6], 4.3, 4.3, function(t){ return t < 0.12 || t > 0.88 || t > 0.44 && t < 0.56 ? R.bag2 : R.bag; }, G_BAG); limb(path[4], [q[0] - 0.6, q[1] + 3.6, q[2]], 0.85, 0.85, R.bag2, G_BAG); }
  }

  function sleeves(){
    var kd = st.top, long = O || T.sleeve === 2;
    [1, -1].forEach(function(sd){
      var g = G_ARM[sd], A = J.arms[sd], fit = O ? 0.55 + O.fit * 0.42 : 0.35 + T.fit * 0.4, ua = unit(plus(A.el, A.sh, -1)), f = unit(plus(A.hand, A.el, -1)), k = st.outer;
      if (O || T.sleeve) {
        var m = O ? (k === 'varsity' ? R.out2 : R.out1) : R.top, r0 = 2.75 * lm + fit, r1 = 2.15 * lm + fit, r2 = 1.6 * lm + fit * 0.85;
        var fold = function(t, ex, ey){ return (O && O.quilt ? (((t * 3.2) % 1) < 0.18 ? -0.9 : 0.12) : wave(t * 11 + ex * 2.6 + sd) * (t > 0.6 || t < 0.2 ? 0.16 : 0.05)) - (kd === 'knit' && !O && Math.abs(((ex * 1.6 + 4) % 1) - 0.5) < 0.16 ? 0.4 : 0); };
        /* a stripe down the outside of a track jacket's arm */
        var stripe = function(ex, ey, q){ return O && O.stripe && (ex * cs + q * sn) * sd > 0.62; }, plaid = function(t, ex){ return kd === 'flannel' && !O && ((((t * 4) % 1) < 0.36) || Math.abs(ex) < 0.26); };
        ball(plus(A.sh, ua, 1.5), 3 * lm + fit * 0.8, 3.2 * lm + fit * 0.7, function(ex, ey, q){ return stripe(ex, ey, q) ? R.out2 : m; }, g);
        if (long) {
          limb(A.sh, A.el, r0, r1, function(t, ex, ey, q){ return stripe(ex, ey, q) || plaid(t, ex) ? (O ? R.out2 : R.top2) : m; }, g, null, fold);
          limb(A.el, plus(A.hand, f, -0.4), r1, r2, function(t, ex, ey, q){
            if (t > 0.8) { if (O && O.rib) return ((t * 21) & 1) ? R.out3 : R.out2; if (st.suit && t > 0.93) return R.top; if (k === 'puffer' && t > 0.88) return R.out2; if (!O && kd === 'knit') return R.top2; }
            return stripe(ex, ey, q) || plaid(t, ex) ? (O ? R.out2 : R.top2) : m; }, g, null, function(t, ex, ey){ return t > 0.8 && !O && (kd === 'hoodie' || kd === 'longsleeve' || kd === 'turtleneck') ? (wave(ex * 9) > 0 ? -0.4 : 0) : t > 0.76 && t < 0.8 ? -0.5 : fold(t, ex, ey); }, true);
        } else limb(A.sh, mixp(A.sh, A.el, 0.66), r0, r1 + 0.9, function(t, ex){ return t > 0.84 ? R.top2 : m; }, g, null, function(t, ex, ey){ return t > 0.78 && t < 0.84 ? -0.4 : fold(t, ex, ey); }, true);
      }
      /* the watch, on the wrist that is nearer us */
      if (st.watch && sd === 1) { var w0 = plus(A.hand, f, -1.9), th = 1.9 * lm + (long ? fit * 0.9 : 0.1); limb(w0, plus(w0, f, 1.5), th, th, R.wband, G_HELD); ball([w0[0] + 0.9, w0[1] + 0.5, w0[2] + 1.5 + (long ? fit * 0.6 : 0)], 1.55, 1.6, R.wface, G_HELD, function(ex, ey){ return ex * ex + ey * ey > 0.55 ? -0.7 : 0.3; }, 0, 1); }
    });
    held();
  }
  function held(){
    if (!st.held || J.ball) return;
    var A = J.arms[1], g = A.grip || A.hand, up = A.hand[1] > A.sh[1] + 2;
    if (st.held === 'coffee') { var c = [g[0] + 0.3, g[1] - 1.6, g[2] + 1.7]; limb(c, [c[0], c[1] + 6.4, c[2]], 1.7, 2.15, function(t){ return t > 0.86 || t > 0.3 && t < 0.62 ? R.cup2 : R.cup; }, G_HELD, null, function(t){ return t > 0.86 ? 0.3 : 0; }, true, 0.6); }
    else { var p = [g[0] + 0.2, g[1] - 0.6, g[2] + 1.5]; X.limb(p, [p[0], p[1] + 5.2, p[2] + (up ? 0 : 1.2)], 1.8, 1.8, function(t, ex, ey){ return Math.abs(ex) < 0.62 && t > 0.06 && t < 0.94 ? R.cup2 : R.cup; }, G_HELD, null, function(t, ex){ return Math.abs(ex) < 0.62 ? 0.35 + (t > 0.5 ? 0.3 : 0) : -0.1; }, false, 1); }
  }

  /* everything on his head, over his face */
  function headwear(over){
    var h = J.head, r = hr, V = X.V, at = function(a, b, c){ return [h[0] + a * r, h[1] + b * r, h[2] + c * r]; }, hrf = function(fn){ return function(ex, ey, q){ return fn(ex * cs + q * sn, ey, ex * sn - q * cs); }; };
    var mark = function(rt, up, k, wd, ht, c, dx, dy){ var v = V(at(rt, up, k)), x0 = Math.round(v[0] - wd / 2) + (dx || 0), y0 = Math.round(v[1]) + (dy || 0); for (var a = 0; a < wd; a++) for (var b = 0; b < ht; b++) over(x0 + a, y0 + b, c, G_HEAD); };
    if (st.eyes && cs < 0.1) {
      var px = Math.max(1, Math.round(s * 0.42)), ew = Math.max(1, Math.round(1.35 * s)), eh = Math.max(1, Math.round(0.8 * s)), k = st.eyes, base = 3;
      if (!fine) { mark(0, 0.08, 0.86, Math.max(3, Math.round(4 * s)), 1, (R.lens || R.frame) + base); }
      else if (k === 'sport') { [-1, 0, 1].forEach(function(e){ mark(e * 0.34, 0.08, 0.86, ew + 3, eh + 2, R.lens + base, 0, -1); mark(e * 0.34, 0.08, 0.86, ew + 3, px, R.frame + base, 0, -1 - px); mark(e * 0.34, 0.08, 0.86, ew + 1, 1, R.lens + 5, 0, 0); }); }
      else { [-1, 1].forEach(function(e){
        var gw = ew + 3, gh = eh + (k === 'shades' ? 3 : 3);
        if (k === 'shades') { mark(e * 0.38, 0.08, 0.86, gw, gh, R.lens + base, 0, -1); mark(e * 0.38, 0.08, 0.86, Math.max(1, gw >> 1), px, R.lens + 5, -1, 0); mark(e * 0.38, 0.08, 0.86, gw + 1, px, R.frame + base, 0, -1 - px); mark(e * 0.38, 0.08, 0.86, gw, 1, R.frame + 2, 0, gh - 1); }
        else { mark(e * 0.38, 0.08, 0.86, gw, px, R.frame + base, 0, -1 - px); mark(e * 0.38, 0.08, 0.86, gw, 1, R.frame + base, 0, eh + 1); mark(e * 0.38, 0.08, 0.86, 1, gh, R.frame + base, -(gw >> 1), -1); mark(e * 0.38, 0.08, 0.86, 1, gh, R.frame + base, gw - 1 - (gw >> 1), -1); }
      }); mark(0, 0.1, 0.95, Math.max(2, ew), px, R.frame + base); }
      /* the arm of them, back to his ear */
      [-1, 1].forEach(function(e){ if (e * sn > -0.2) limb(at(e * 0.8, 0.1, 0.5), at(e * 0.93, 0.08, -0.05), 0.42, 0.4, R.frame, G_HEAD, null, null, false, 0.2); });
    }
    if (K.puff) [-1, 1].forEach(function(e){ ball(at(e * 0.78, 0.12, -0.42), r * 0.62, r * 0.6, R.hair, G_HEAD, function(ex, ey){ return ((Math.floor(ex * 6 + 20) * 7 + Math.floor(ey * 6 + 20) * 3) & 3) === 0 ? -0.35 : 0.05; }); });
    if (st.hat === 'beanie') {
      ball(at(0, 0.34, -0.1), r * 1.08, r * 1.14, hrf(function(x, ey, f){ var e = 0.12 - (f < 0 ? f * 0.3 : 0); return ey > e ? -1 : ey > e - 0.34 ? R.hat2 : R.hat; }), G_HAT, function(ex, ey, q){ var f = ex * sn - q * cs, e = 0.12 - (f < 0 ? f * 0.3 : 0); return ey > e - 0.34 ? (wave(ex * 16) > 0 ? -0.35 : 0.1) : Math.abs(ey - e + 0.36) < 0.06 ? -0.7 : wave(ex * 9 + ey * 3) * 0.16; }, 0, 0.6);
    } else if (st.hat === 'bucket') {
      limb(at(0, 0.42, -0.06), at(0, 1.06, -0.06), r * 1.08, r * 0.9, function(t){ return t < 0.36 ? R.hat2 : R.hat; }, G_HAT, null, null, true, 0.5);
      ball(at(0, 1.02, -0.06), r * 0.92, r * 0.42, function(ex, ey){ return ey > 0.3 ? -1 : R.hat; }, G_HAT, null, 0, 0.4);
      ball(at(0, 0.44, 0), r * 1.62, r * 0.46, R.hat, G_HAT, function(ex, ey){ return ey > 0.1 ? -0.4 : 0.1; }, 0, -r * 0.35);
    } else if (st.hat === 'cap') {
      ball(at(0, 0.34, -0.08), r * 1.04, r * 1.06, hrf(function(x, ey, f){ return ey > 0.06 ? -1 : f > 0.55 && Math.abs(x) < 0.34 && ey > -0.62 && ey < -0.14 ? R.hat2 : R.hat; }), G_HAT, function(ex, ey, q){ var x = ex * cs + q * sn; return Math.abs(x) < 0.05 && ey < -0.6 ? -0.5 : ey > -0.03 ? -0.35 : 0; }, 0, 0.6);
      ball(at(0, 0.36, 1.12), r * 0.84, r * 0.2, K.st.suit ? R.hat : R.hat2, G_HAT, function(ex, ey){ return ey > 0 ? -0.5 : 0.15; }, 0, 0.8);
      ball(at(0, 1.42, -0.08), 0.8, 0.6, R.hat2, G_HAT, null, 0, 0.6);
    } else if (st.hat === 'durag') {
      ball(at(0, 0.14, -0.06), r * 0.98, r * 1.13, hrf(function(x, ey, f){ return ey > (f > 0 ? -0.34 : -0.34 - f * 0.8) ? -1 : R.hat; }), G_HAT, function(ex, ey, q){ var x = ex * cs + q * sn; return Math.abs(x) < 0.07 ? -0.6 : ex < -0.2 && ex > -0.5 && ey < -0.6 ? 0.35 : 0; }, 0, 0.5);
      [-0.24, 0.3].forEach(function(q, i){ limb(at(q, -0.1, -0.98), at(q * 2.2 + 0.3, -1.85 + i * 0.3, -1.16), 1.2, 0.8, R.hat, G_HAT, null, function(t, ex){ return ex > 0.2 ? -0.35 : 0; }); });
      limb(at(-0.4, 0, -0.94), at(0.4, 0, -0.94), 1.1, 1.1, R.hat, G_HAT);
    }
    if (st.phones) {
      var was = null, big = st.hat ? 1.42 : K.hair === 'afro' ? 1.55 : 1.28; for (var i = 0; i <= 10; i++) { var a = i / 10 * Math.PI, p = at(Math.cos(a) * 1.08, 0.02 + Math.sin(a) * big, -0.12); if (was) limb(was, p, 0.95, 0.95, R.phn2, G_CANS, null, null, false, 0.6); was = p; }
      [-1, 1].forEach(function(e){ ball(at(e * 1.06, 0, -0.06), 2.1, 2.9, function(ex, ey){ return ex * ex + ey * ey < 0.22 ? R.phn2 : R.phn; }, G_CANS, null, 0, 0.8); });
    }
  }
  return { body: body, arms: sleeves, head: headwear };
}
/* a tee's print: a small ball in a box, six by five */
var PRINT = ['.####.', '##..##', '#.##.#', '##..##', '.####.'];

/* ── what is in his hands ── */
/* the ball, on his left: in front of the hand at his side, on it when it is up,
   between the two when both are there */
function ballAt(J){
  var sd = J.ball === 1 ? 1 : -1, a = J.arms[sd], b = J.arms[-sd], h = a.grip || a.hand, k = b.grip || b.hand;
  if (Math.hypot(h[0] - k[0], h[1] - k[1], h[2] - k[2]) < 13) return [(h[0] + k[0]) / 2, (h[1] + k[1]) / 2 + 1.5, Math.max(h[2], k[2]) + 1.5];
  if (h[1] > a.sh[1] + 5) return [h[0], h[1] + 4.6, h[2] + 0.8];
  return [h[0] + sd * 0.4, h[1] - 2.6, h[2] + 3.4];
}
var BALL_R = 4.7;
function ballIn(X){
  var c = ballAt(X.J), R = X.R, fine = X.fine;
  X.ball(c, BALL_R, BALL_R, function(ex, ey){ var w = fine ? 0.09 : 0.16, u = ex * 0.94 + ey * 0.34, v = -ex * 0.34 + ey * 0.94; return Math.abs(u) < w || Math.abs(v) < w || fine && Math.abs(Math.hypot(Math.abs(u) - 1.2, v) - 0.78) < w ? R.seam : R.ball; }, G_BALL);
}
function trophyIn(X){
  var J = X.J, R = X.R, a = J.arms[1].grip || J.arms[1].hand, b = J.arms[-1].grip || J.arms[-1].hand, c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 2.5, (a[2] + b[2]) / 2 + 1.6], g = G_BALL, y = function(k){ return [c[0], c[1] + k, c[2]]; };
  X.limb(y(-3), y(-0.4), 3.4, 3.1, R.wood, g, null, null, true);
  X.limb(y(-0.4), y(7), 2.2, 1.3, R.gold, g, null, function(t){ return wave(t * 9) * 0.3; });
  X.limb(y(6.5), y(10), 1.4, 3.4, R.gold, g);
  X.ball(y(13.2), 4.4, 4.4, function(){ return R.gold; }, g, function(ex, ey){ return Math.abs(ex + ey * 0.2) < 0.1 || Math.abs(ey - ex * 0.15) < 0.1 ? -0.8 : 0.1; });
}

/* HOW MANY PIXELS TO A CELL, for a man shown `scale` screen pixels to a cell: the
   court's own pixel (court3p.js cellOf, two of a desk's and a third over one of a
   phone's) as near as a whole number of the screen's allows, so a man in the
   Locker and the man on the floor are cut from the same cloth. */
function resAt(scale){
  if (typeof window === 'undefined' || !window.innerWidth) return scale < 3 ? 2 : scale === 4 ? 2 : Math.min(5, scale);
  var dpr = window.devicePixelRatio || 1, cell = window.innerWidth >= 760 ? Math.max(1, Math.round(2 * dpr)) : Math.max(2, Math.round(1.34 * dpr)), best = 0, far = 9;
  for (var r = 5; r >= 2; r--) { var k = scale * dpr / r, d = Math.abs(Math.log(k / cell)); if (Math.abs(k - Math.round(k)) < 0.01 && k >= 1 && d < far - 0.01) { far = d; best = r; } }
  return best || clamp(Math.round(scale), 2, 5);
}

// ─── onto the grid ───────────────────────────────────────────────────────────

/* turned to our left he stands on the mirror of his spot, where the page that
   used to flip his picture (and the number on it) had him */
function spotX(yaw){ return +yaw < 0 ? W - SPOT.x : SPOT.x; }
function sprite(look, o){
  var K = kitFor(look, o), R = clamp(Math.round(+o.res || 1), 1, 5);
  return { a: M.paint(K, poseFor(o, K), dirOf(o.yaw), TOP * CELL * R), R: R };
}
/* a man as an ImageData has him: { w, h, d } */
function shot(look, o){
  var q = sprite(look, o), a = q.a, R = q.R, w = W * R, h = H * R, u = new Uint32Array(w * h), x0 = Math.round(spotX(o.yaw) * R) - a.ax, y0 = Math.round(SPOT.y * R) - a.ay;
  for (var y = Math.max(0, -y0); y < a.h && y + y0 < h; y++) for (var x = Math.max(0, -x0), i = y * a.w + x, j = (y + y0) * w + x0 + x; x < a.w && x + x0 < w; x++, i++, j++) if (a.d[i]) u[j] = a.d[i];
  return { w: w, h: h, d: new Uint8ClampedArray(u.buffer) };
}
/* and as baller.js's paint hands one over: rows of colours, null where he is not */
var HEXES = {};
function hexOf(v){ return HEXES[v] || (HEXES[v] = '#' + (0x1000000 + ((v & 255) << 16 | (v & 0xff00) | (v >>> 16 & 255))).toString(16).slice(1)); }
function rows(look, o){
  var g = shot(look, o), u = new Uint32Array(g.d.buffer), out = [];
  for (var y = 0; y < g.h; y++) { var r = new Array(g.w); for (var x = 0; x < g.w; x++) { var v = u[y * g.w + x]; r[x] = v ? hexOf(v) : null; } out.push(r); }
  return out;
}
/* where a point of him is on the grid, in cells */
function spotOf(p, yaw){ var d = dirOf(yaw) * Math.PI / 4, sn = Math.sin(d), cs = Math.cos(d), z = p[0] * sn - p[2] * cs; return [spotX(yaw) + (p[0] * cs + p[2] * sn) * CELL, SPOT.y - (p[1] - z * DOWN) * CELL]; }
function lookAs(build){ return build && typeof build === 'object' ? B.normal(build) : B.normal({ build: build }); }
/* the hand on our right (1) or our left (-1), in cells, for a moving frame */
function hand(pose, s, build, yaw){
  if (!B.isFrame(pose)) return null;
  var K = kitFor(lookAs(build), { faceless: 1 }), J = M.bones(K, poseFor({ pose: pose, yaw: yaw }, K)), A = J.arms[s === -1 ? 1 : -1];
  return spotOf(plus(A.hand, unit(plus(A.hand, A.el, -1)), 1.4), yaw);
}
/* the dribbled ball for a bounce frame, in pixels: where it is while he has it,
   the height it meets the floor at, and the floor itself */
function held(pose, look, res){
  var K = kitFor(look, { faceless: 1 }), J = M.bones(K, poseFor({ pose: pose }, K)), A = J.arms[-1], h = plus(A.hand, unit(plus(A.hand, A.el, -1)), 1.4), c = [h[0] - 0.3, h[1] - BALL_R - 0.6, h[2] + 1], v = spotOf(c), f = spotOf([c[0], BALL_R - 1.6, c[2]]), g = spotOf([c[0], -1.6, c[2]]);
  return { x: v[0] * res, y: v[1] * res, fy: f[1] * res, gy: g[1] * res };
}
/* the ball he dribbles, in his own light and with his own line round it */
var BALLS = {};
function ball(res, spin, sq){
  var k = res + ':' + spin + ':' + (sq || 0); if (BALLS[k]) return BALLS[k];
  var r = BALL_R * CELL * res, rx = r * (1 + (sq || 0) * 0.7), ry = r * (1 - (sq || 0)), n = Math.ceil(rx) * 2 + 4, d = new Uint32Array(n * n), c = n / 2, a = spin * Math.PI / 4 + 0.35, cs = Math.cos(a), sn = Math.sin(a), O = M.tones('#ee7f2c').map(M.pack), ink = M.pack([18, 12, 26]), seam = M.pack([86, 34, 22]), sw = Math.max(0.09, 0.5 / r);
  for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
    var ex = (x + 0.5 - c) / rx, ey = (y + 0.5 - c) / ry, q = 1 - ex * ex - ey * ey; if (q <= 0) continue; q = Math.sqrt(q);
    var l = -0.5 * ex - 0.7 * ey + 0.5 * q, u = ex * cs + ey * sn, w = -ex * sn + ey * cs;
    d[y * n + x] = Math.abs(u) < sw || Math.abs(w) < sw || r > 4 && Math.abs(Math.hypot(Math.abs(u) - 1.2, w) - 0.78) < sw ? seam : l > 0.8 ? O[3] : l > 0.2 ? O[2] : l > -0.25 ? O[1] : O[0];
  }
  var o = d.slice(); for (var j = 1; j < n - 1; j++) for (var i = 1; i < n - 1; i++) { var p = j * n + i; if (!d[p] && (d[p - 1] || d[p + 1] || d[p - n] || d[p + n])) o[p] = ink; }
  var cv = document.createElement('canvas'); cv.width = cv.height = n; cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(o.buffer), n, n), 0, 0);
  return BALLS[k] = cv;
}

M.wearer(dresser);
var SRC = typeof document !== 'undefined' && document.currentScript && document.currentScript.src || '';
var api = { API_VERSION: 1, shot: shot, rows: rows, hand: hand, held: held, ball: ball, resAt: resAt, poseFor: poseFor, kitFor: kitFor, sprite: sprite, POSES: POSES, CELL: CELL, SPOT: SPOT, src: SRC && M.SRC ? [M.SRC, SRC] : null };
/* on a page and in the paint worker he is the man every screen draws. In node a
   check asks for him by name, and the old rig stays what baller.js paints. */
if (ROOT) { ROOT.RTF_ROOMMAN = api; B.use(api); }
if (node) module.exports = api;
})();
