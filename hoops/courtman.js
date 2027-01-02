/* Run The Floor: the men on the court, as a retro sprite set.
 *
 * THE OWNER'S CALL (2026-12-24): the players on the court should look a lot
 * more like a retro video game. This file draws them for the court: a
 * possession (possession-ui.js) and the court moments (court.js), through the
 * camera in court3p.js. roomman.js draws the same man off it, in the rooms, on
 * the front page and in the Locker (the owner, 2026-12-24): street clothes, a
 * suit, the idles. It hands its poses and its clothes in through poseOf and
 * wearer(), and nothing here changes for a man who is on the court.
 *
 * WHAT MADE THE OLD MEN NOT READ AS RETRO, on the court:
 *   - the proportions of a mannequin: a small head and thin arms, so at 60
 *     cells tall there was no silhouette to read;
 *   - light traced per pixel into five close tones a colour, with an outline
 *     only a shade darker than what it was round, so nothing had an edge;
 *   - a fine trace drawn at any scale at all, smoothed, so no two men on the
 *     floor had the same size of pixel, and none had a hard one;
 *   - a four frame walk seen from a few fixed sides, eased between.
 *
 * WHAT THIS DOES INSTEAD. A man is a small skeleton in a pose (POSES), seen
 * from one of EIGHT sides, painted at exactly the height he is on the screen,
 * one sprite pixel to one pixel of the picture. Nothing is ever scaled or
 * smoothed, and there is one dark outline round him and a line where one part
 * crosses another.
 *
 * AND THEN A TON MORE DETAIL (the owner, the same day, on the three styles he
 * was shown: "C is good proportions but we need a ton more detail"). He is C's
 * build now, longer and leaner, painted nearly twice as fine: muscle, hands,
 * knees, a kit with trim and folds that goes round him, a face, a rim of light,
 * MAX_COLORS colours at most, and a frame between any two things he does.
 *
 * He is under a millisecond, so the page paints the man you play as he is
 * wanted and one worker (court3p.js) paints everybody else.
 *
 * ONLY THE INVENTED HAVE FACES. `faceless` is the same rule as baller.js: one
 * skin, no hair, no features, and nothing he bought.
 *
 * window.RTF_COURTMAN (and node): kit(look, o), paint(kit, pose, dir, h),
 * hand(kit, pose, side), between(memory, pose, now), next(pose), plain(pose),
 * POSES, MAX_COLORS.
 */
(function(){
'use strict';
/* on the page and in node it dresses a man (kit) out of baller.js; in a worker
   (court3p.js) it only paints one that was dressed already, and needs nothing */
var ROOT = typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : null, WORKER = typeof window === 'undefined' && typeof importScripts === 'function';
var B = ROOT && ROOT.RTF_BALLER ? ROOT.RTF_BALLER : typeof require !== 'undefined' ? require('./baller.js') : null;
if (!B && !WORKER) return;

var MAX_COLORS = 64;
/* the one skin every real man is given (baller.js, the owner, 2026-10-16) */
var FACELESS = '#9a6b4f';
function clamp(v, a, b){ return v < a ? a : v > b ? b : v; }
function rgb(h){ h = String(h || '#888888').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
/* a pixel, packed the way ImageData reads it on every machine we run on */
function pack(c){ return ((255 << 24) | (clamp(Math.round(c[2]), 0, 255) << 16) | (clamp(Math.round(c[1]), 0, 255) << 8) | clamp(Math.round(c[0]), 0, 255)) >>> 0; }
function rgb8(p){ return [p & 255, (p >>> 8) & 255, (p >>> 16) & 255]; }
function lum(c){ return (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255; }
function toward(c, t, k){ return [c[0] + (t[0] - c[0]) * k, c[1] + (t[1] - c[1]) * k, c[2] + (t[2] - c[2]) * k]; }

/* THREE TONES AND A GLINT, by hand rather than by light: shade goes toward
   violet and light toward cream, the way a console's palette did it. A colour
   that is nearly black or nearly white keeps room for its folds. */
function tones(hex, soft, warm){
  var c = rgb(hex), l = lum(c), SH = warm ? [44, 12, 28] : [26, 16, 58], HI = [255, 244, 214];
  if (l < 0.16) c = toward(c, [86, 92, 122], 0.26);
  else if (l > 0.9) c = toward(c, [214, 218, 232], 0.22);
  return [toward(c, SH, soft ? 0.5 : 0.58), toward(c, SH, soft ? 0.24 : 0.3), c, toward(c, HI, l > 0.7 ? 0.75 : l < 0.16 ? 0.28 : soft ? 0.3 : 0.36)];
}
var INK = [18, 12, 26];

// ─── the poses ───────────────────────────────────────────────────────────────

/* A pose, in units of a tenth of a foot (a man is about 66 tall), from his own
   point of view: [right, up, forward]. hip is the middle of him, lean and side
   are degrees he tips from it, rh, lh, rf and lf his hands and feet (a foot's
   fourth number is how far his toe points down). The elbows and the knees are
   worked out. `ball` says which hand has it, 2 for both. */
function P(hip, lean, side, rh, lh, rf, lf, x){ var o = { hip: hip, lean: lean, side: side, rh: rh, lh: lh, rf: rf, lf: lf }; for (var k in x || {}) o[k] = x[k]; return o; }
/* the other way round: his left does what his right did */
function flip(p){
  var m = function(v){ return v && [-v[0], v[1], v[2], v[3]]; }, o = {};
  for (var k in p) o[k] = p[k];
  o.hip = m(p.hip); o.side = -p.side; if (p.rs || p.ls) { o.rs = p.ls; o.ls = p.rs; } o.rh = m(p.lh); o.lh = m(p.rh); o.rf = m(p.lf); o.lf = m(p.rf);
  if (p.ball) o.ball = p.ball === 2 ? 2 : -p.ball;
  if (p.turn) o.turn = -p.turn;
  return o;
}
var POSES = {
  stand: P([0, 32.4, 0], 3, 0, [12, 28, 3], [-12, 28, 3], [5.5, 0, 1], [-5.5, 0, -1]),
  /* on his toes, watching */
  ready: P([0, 27.5, -1], 12, 0, [12, 31, 9], [-12, 31, 9], [7, 0, 2], [-7, 0, -1]),
  ball: P([0, 26, -2], 18, 3, [7, 33, 10], [1.5, 35, 12], [8, 0, 3], [-8, 0, -2], { ball: 2 }),
  up: P([0, 32, 0], 2, 0, [9, 69, 5], [-9, 69, 5], [6, 0, 1], [-6, 0, 0]),
  shot0: P([0, 23.5, -4], 24, 0, [4.5, 29, 13], [-3.5, 29, 13], [6, 0, 3], [-6, 0, 0], { ball: 2 }),
  shot1: P([0, 25.5, -3], 10, 0, [5, 51, 10], [-3, 49, 11], [6, 0, 2], [-6, 0, 0], { ball: 2 }),
  shot2: P([0, 31, 0], -2, 0, [5.5, 68, 4], [-3, 65, 6], [4.5, 1, 1, 5], [-4.5, 1, -2, 5], { ball: 2 }),
  shot3: P([0, 32, 1], 0, 0, [5.5, 74, 8], [-7, 62, 7], [4, 2, 0, 6], [-4, 1, -4, 6], { ball: 1 }),
  shot4: P([0, 30, 0], 2, 0, [6, 71, 12], [-10, 47, 8], [6, 0, 2], [-5, 0, -2]),
  /* the hook: side on, the far arm holding him off */
  hook0: P([0, 28, 0], 4, -10, [12, 34, 4], [-9, 44, 11], [6, 0, -1], [-6, 9, 5, 4], { ball: 1 }),
  hook1: P([0, 32, 0], 0, -14, [9, 75, 2], [-12, 47, 8], [4, 1, -1, 5], [-5, 12, 6, 4], { ball: 1 }),
  /* the last step, the load, the rise, the slam, hanging on the rim */
  dunk0: P([0, 27, 0], 20, 0, [9, 33, 9], [2, 35, 12], [5, 1, 12], [-5, 5, -11, 6], { ball: 2 }),
  dunk1: P([0, 22.5, -2], 26, 0, [7, 30, 10], [-2, 31, 12], [6, 0, 3], [-6, 0, -3], { ball: 2 }),
  dunk2: P([0, 32, 0], -8, 0, [8, 72, -5], [-12, 55, 9], [6, 10, -6, 5], [-6, 13, 4, 4], { ball: 1 }),
  dunk3: P([0, 33, 0], 10, 0, [5, 75, 11], [-9, 60, 10], [9, 8, -4, 6], [-9, 11, -2, 6], { ball: 1 }),
  dunk4: P([0, 34, 3], -8, 0, [5, 80, 2], [-5, 80, 2], [6, 9, 9, 4], [-6, 13, 7, 4]),
  /* a layup: the gather, the drive up off one foot, the ball laid up */
  lay0: P([0, 28, 1], 20, 4, [9, 36, 8], [3, 38, 11], [5, 0, 11], [-5, 5, -10, 6], { ball: 2 }),
  lay1: P([0, 32, 1], 4, 6, [7, 62, 10], [-9, 50, 9], [6, 14, 8, 3], [-4, 1, -4, 6], { ball: 1 }),
  lay2: P([0, 33, 1], 2, 8, [6, 77, 9], [-12, 48, 5], [6, 15, 7, 4], [-4, 2, -5, 7], { ball: 1 }),
  pass0: P([0, 27, -1], 10, 0, [5, 43, 11], [-5, 43, 11], [6, 0, 3], [-6, 0, -2], { ball: 2 }),
  pass1: P([0, 27, 3], 20, 0, [4, 46, 21], [-4, 46, 21], [6, 0, 11], [-6, 1, -6, 3]),
  /* the stance, the hand up, the block, the landing */
  block0: P([0, 23, -3], 22, 0, [17, 34, 9], [-17, 34, 9], [10.5, 0, 1], [-10.5, 0, 1]),
  slide1: P([0, 24, -3], 20, 5, [17, 37, 8], [-16, 31, 10], [13, 1, 1], [-7, 0, 1]),
  slide2: P([0, 24.5, -3], 20, 0, [16, 35, 9], [-16, 35, 9], [7, 0, 2], [-7, 1, 0]),
  slide3: P([0, 24, -3], 20, -5, [16, 31, 10], [-17, 37, 8], [7, 0, 1], [-13, 1, 1]),
  block1: P([0, 28, 0], 6, -4, [8, 71, 9], [-15, 42, 8], [7, 0, 3], [-7, 0, -2]),
  block2: P([0, 32, 0], 0, -6, [8, 78, 7], [-14, 55, 5], [6, 3, -5, 6], [-6, 9, 1, 5]),
  block3: P([0, 25, -2], 20, 0, [14, 33, 9], [-14, 33, 9], [8, 0, 2], [-8, 0, 0]),
  /* a hand at the ball */
  reach: P([0, 23, 1], 30, 6, [7, 26, 22], [-15, 36, 0], [8, 0, 10], [-8, 0, -6]),
  /* beaten: his weight on his heels and his arms out for it */
  stumble: P([0, 25, -5], -16, -8, [17, 47, 2], [-18, 38, 3], [7, 4, 9, -4], [-7, 0, -3]),
  /* a screen: planted, arms in */
  screen: P([0, 26, 0], 4, 0, [-1, 40, 8], [1, 43, 8], [10, 0, 0], [-10, 0, 0]),
  /* backing him down: his seat into the man, the off arm holding the ball away */
  back0: P([0, 23, -3], -4, 5, [14, 30, 7], [-15, 36, -3], [10, 0, 2], [-10, 0, -1], { ball: 1 }),
  back1: P([0, 22, -4], -6, 5, [15, 24, 7], [-15, 37, -3], [10, 0, 4], [-10, 1, -3], { ball: 1 }),
  /* the moves */
  cross0: P([2, 23, -1], 26, 12, [9, 24, 11], [-14, 30, 8], [11, 0, 3], [-7, 1, -3], { ball: 1 }),
  cross1: P([-2, 21.5, 0], 28, -6, [2, 19, 14], [-6, 20, 14], [10, 0, -2], [-9, 0, 5], { ball: 2 }),
  cross2: P([-4, 23, 1], 26, -16, [13, 32, 6], [-15, 24, 9], [9, 2, -6, 4], [-12, 0, 6], { ball: -1 }),
  stepb: P([0, 27, -2], -8, 0, [9, 32, 10], [2, 34, 12], [5, 5, 10, -2], [-5, 4, -5, 5], { ball: 2 }),
  hesi: P([0, 29.5, 0], 2, 3, [13, 35, 6], [-12, 33, 8], [6, 0, 5], [-6, 1, -5, 3], { ball: 1 }),
  /* a fist, both arms, a point, a flex */
  cheer0: P([0, 32, 0], 0, 0, [11, 72, 2], [-12, 28, 6], [7, 0, 1], [-7, 0, -1]),
  cheer1: P([0, 32.4, 0], -4, 0, [14, 72, 0], [-14, 72, 0], [8, 0, 0], [-8, 0, 0]),
  cheer2: P([0, 32, 0], 0, 4, [17, 60, 9], [-9, 31, 2], [7, 0, 2], [-7, 0, -1]),
  cheer3: P([0, 27, 0], 8, 0, [12, 60, 5], [-12, 60, 5], [9, 0, 1], [-9, 0, 0]),
  /* hands on hips, on his head, on his knees */
  sad0: P([0, 31, -1], 12, 0, [8.5, 32, 3], [-8.5, 32, 3], [6, 0, 1], [-6, 0, 0], { nod: 5 }),
  sad1: P([0, 32, 0], -2, 0, [5, 65, -1], [-5, 65, -1], [6, 0, 1], [-6, 0, 0], { nod: 2 }),
  sad2: P([0, 24, -5], 40, 0, [9, 18.5, 12], [-9, 18.5, 12], [8, 0, 1], [-8, 0, 1], { nod: 4 }),
  /* WHAT THE MAN ON YOU IS DOING, in his whole body (possession.js stanceOf): his
     weight gone to his right foot, the left dragging; giving ground on his heels;
     a forearm in your back; going down, and down */
  lean1: P([6.5, 21, -2], 18, 19, [23, 27, 7], [-7, 43, 9], [13.5, 0, 2], [-13, 0, -2, 4]),
  heels: P([0, 28.5, -6], -13, 0, [15, 32, 9], [-15, 32, 9], [6, 1, 8, -5], [-6, 1, 4, -4]),
  push: P([0, 23.5, 3], 27, 0, [5, 41, 14], [-5, 39, 14], [7, 0, 7], [-8, 0, -11, 5]),
  fall0: P([-2, 15, -8], -30, -12, [15, 25, -12], [-17, 14, -17], [9, 8, 13, -5], [-8, 2, 10, -5]),
  fall: P([0, 5.5, -7], -38, 0, [14, 1, -20], [-14, 1, -20], [9, 1, 21, -8], [-8, 2, 14, -4]),
  /* the man you are guarding, showing you one side before he goes the other */
  jab: P([5, 22.5, 0], 27, 17, [15, 26, 9], [-11, 31, 10], [14, 0, 7], [-8, 0, -4, 3], { ball: 1 }),
  /* boxing out: low, wide, and his arms back round the man behind him */
  box: P([0, 22, -5], 21, 0, [20, 31, -7], [-20, 31, -7], [12.5, 0, 2], [-12.5, 0, 1]),
  /* a lob goes up off his fingers; a bounce pass is pushed at the floor */
  lob1: P([0, 31, 1], 3, 0, [5, 73, 11], [-5, 72, 11], [5, 1, 3, 3], [-5, 1, -3, 5]),
  bnc1: P([0, 22, 2], 33, 0, [5, 21, 20], [-4, 21, 20], [9, 0, 11], [-7, 0, -6, 4]),
  /* THE MOVES THAT WORE SOMETHING ELSE (round two, 2026-12-26). A spin: the foot
     planted and the shoulder in his chest, the turn on one foot with the ball
     dragged round behind it, the long step out with an arm still on him. (He is
     turned all the way round as he goes: possession-ui.js.) */
  spin0: P([1, 22, 2], 28, 13, [11, 28, -3], [-13, 40, 11], [10, 0, 9], [-8, 2, -9, 6], { ball: 1 }),
  spin1: P([0, 25, 0], 16, -13, [13, 25, -8], [-11, 45, 9], [3, 0, 1], [-13, 8, -7, 6], { ball: 1 }),
  spin2: P([0, 23, 4], 33, -7, [13, 23, 15], [-15, 38, -9], [7, 1, 17, -3], [-6, 4, -14, 7], { ball: 1 }),
  /* round a man at the rim: the ball swung wide with the first step, over his
     head and away with the second */
  euro0: P([5, 23.5, 2], 20, 19, [18, 38, 8], [10, 42, 11], [18, 0, 7], [-9, 4, -11, 7], { ball: 2 }),
  euro1: P([-3, 26.5, 3], 12, -17, [-3, 56, 11], [-13, 53, 8], [6, 5, -12, 7], [-15, 0, 9], { ball: 2 }),
  /* through a man at the rim: the shoulder down and the ball on the far side of
     it, the hit taken in the air, and up over him anyway */
  hit0: P([0, 25, 3], 26, 13, [13, 36, 1], [-4, 48, 14], [6, 10, 10, 3], [-5, 0, -7, 6], { ball: 1 }),
  hit1: P([0, 31, -1], -13, 12, [14, 57, 5], [-10, 47, 14], [10, 13, 9, 3], [-9, 6, -5, 7], { ball: 1 }),
  hit2: P([0, 33, 1], -3, 15, [12, 76, 8], [-15, 46, 9], [9, 15, 7, 4], [-9, 3, -10, 8], { ball: 1 }),
  /* going up to get a lob: both hands reaching, then it is his */
  oop0: P([0, 33, 0], -6, -5, [6, 78, 7], [-6, 75, 8], [6, 8, -9, 7], [-6, 14, 4, 4]),
  oop1: P([0, 33, 0], -13, 0, [6, 76, -2], [-4, 76, -1], [7, 13, -9, 6], [-7, 15, -4, 5], { ball: 2 }),
  /* the man passing to your man: a real one starts with a step at him, and a
     fake is all arms, his feet where they were */
  pstep: P([0, 24.5, 5], 20, 0, [8, 41, 7], [-1, 42, 9], [6, 1, -10, 6], [-5, 0, 17, -3], { ball: 2 }),
  pfake: P([0, 28, 0], 7, 0, [4, 47, 18], [-4, 47, 18], [7, 0, 1], [-7, 0, 0], { ball: 2 }),
};
/* THE RUN, six frames: a foot down in front, over it, driving off it, and the
   same on the other side. The arms go against the legs. */
(function(){
  var legs = [
    { hip: [0, 28.5, 0], rf: [4, 1, 13, -3], lf: [-4, 8, -12, 7] },
    { hip: [0, 26, 1], rf: [4, 0, 3], lf: [-4, 12, -7, 6] },
    { hip: [0, 31, 1], rf: [4, 2, -10, 6], lf: [-4, 12, 8, 2] },
  ];
  var arms = [[[10, 34, -8], [-9, 41, 12]], [[11, 32, 0], [-11, 34, 6]], [[9, 43, 11], [-10, 34, -7]]];
  for (var i = 0; i < 3; i++) {
    var L = legs[i], A = arms[i], run = P(L.hip, 18, 0, A[0], A[1], L.rf, L.lf);
    POSES['run' + i] = run; POSES['run' + (i + 3)] = flip(run);
    /* a jog: the same feet, half as far, and he is upright */
    var j = P([0, L.hip[1] + 1, 0], 8, 0, [11, 33, A[0][2] * 0.5], [-11, 33, A[1][2] * 0.4], [5, L.rf[1] * 0.45, L.rf[2] * 0.55, (L.rf[3] || 0) * 0.5], [-5, L.lf[1] * 0.45, L.lf[2] * 0.55, (L.lf[3] || 0) * 0.5]);
    POSES['jog' + i] = j; POSES['jog' + (i + 3)] = flip(j);
  }
  /* THE DRIBBLE is two hands' worth on the run's feet: up with the ball, and
     down after it (u and d); standing, a low wide stance (dribble0 to 3) */
  for (var k = 0; k < 6; k++) ['u', 'd'].forEach(function(h){
    var r = POSES['run' + k], o = {}; for (var q in r) o[q] = r[q];
    o.lean = 24; o.rh = h === 'u' ? [14, 35, 11] : [14, 24, 12]; o.lh = [-11, 35, r.lh[2] > 0 ? 9 : 2]; o.ball = 1;
    POSES['drun' + k + h] = o;
  });
  [[36, 7, 23.5], [28, 9, 22.5], [21, 10, 22.5], [29, 9, 23]].forEach(function(d, i){
    POSES['dribble' + i] = P([0, d[2], -2], 24, 5, [14, d[0], d[1]], [-12, 33, 13], [9.5, 0, 0], [-8.5, 0, 5], { ball: 1 });
  });
})();
/* WHAT A MAN COMING OFF A SCREEN IS AFTER, in how he carries it (the owner's call,
   2026-12-28, on whether the court should say it: "Work it out"). One who wants the
   jumper stands tall, his back straight and the ball up at his hip, his eyes on the rim. One who
   wants the rim is down over it, a shoulder dropped, the ball at his knee and the
   other arm out in front of it. */
(function(){
  [[46, 5, 31], [39, 7, 30.4], [31, 8, 30.2], [40, 7, 30.6]].forEach(function(d, i){
    POSES['tall' + i] = P([0, d[2], 0], 3, 0, [15, d[0], d[1]], [-12, 29, 3], [6, 0, 1], [-6, 0, -1], { ball: 1 });
  });
  [[25, 9, 18.6], [19, 11, 17.4], [14, 12, 17.2], [20, 11, 17.8]].forEach(function(d, i){
    POSES['low' + i] = P([1, d[2], -4], 41, 13, [18, d[0], d[1]], [-19, 35, 13], [14.5, 0, -3], [-11, 0, 8], { ball: 1, nod: 2 });
  });
})();
/* CALLING THE BIG UP: the dribble goes on and the other arm goes up, standing or on
   the run */
(function(){
  for (var k = 0; k < 4; k++) { var d = POSES['dribble' + k], o = {}; for (var q in d) o[q] = d[q]; o.hip = [0, d.hip[1] + 3, -1]; o.lean = 14; o.side = 7; o.lh = [-10, 75, 4]; POSES['call' + k] = o; }
  for (var j = 0; j < 6; j++) ['u', 'd'].forEach(function(h){ var r = POSES['drun' + j + h], o = {}; for (var q in r) o[q] = r[q]; o.lean = 17; o.lh = [-10, 75, 5]; POSES['crun' + j + h] = o; });
})();
/* THE FRAMES BETWEEN (the owner, 2026-12-24, on the smoother motion). A pose is
   numbers, so the one halfway between two is worked out, not drawn. mix() is a
   straight one, for one thing turning into another ('shot1>shot2', any two
   poses there are). A CYCLE has a curve through its keys, so a foot comes off
   the floor and goes round rather than being dragged, and every half step has a
   name of its own: run0, run0.5, run1. What he wears is a beat behind him: a
   short's hem is thrown back by the leg that is going forward (rs, ls), and the
   folds in his shirt move on (ph). */
function lerpA(a, b, u){ if (!a || !b) return a || b; var o = []; for (var i = 0; i < Math.max(a.length, b.length); i++) o.push((a[i] || 0) + ((b[i] || 0) - (a[i] || 0)) * u); return o; }
var LIMBS = ['hip', 'rh', 'lh', 'rf', 'lf'], NUMS = ['lean', 'side', 'nod', 'rs', 'ls', 'ph', 'puff'];
function mix(a, b, u){
  var o = {}, near = u < 0.5 ? a : b; for (var k in near) o[k] = near[k];
  LIMBS.forEach(function(q){ o[q] = lerpA(a[q], b[q], u); }); NUMS.forEach(function(q){ if (a[q] || b[q]) o[q] = (a[q] || 0) + ((b[q] || 0) - (a[q] || 0)) * u; });
  /* going up his shorts stay down, coming down they fill */
  o.puff = (o.puff || 0) + clamp((a.hip[1] - b.hip[1]) * 0.12, -0.3, 0.7); o.ph = (o.ph || 0) + 0.6;
  return o;
}
function curve(p0, p1, p2, p3, u){ var o = []; for (var i = 0; i < Math.max(p1.length, p2.length); i++) { var a = p0[i] || 0, b = p1[i] || 0, c = p2[i] || 0, d = p3[i] || 0; o.push(b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)))); } return o; }
function cycle(names, half){
  var n = names.length, K = names.map(function(q){ return POSES[q]; });
  K.forEach(function(k, i){ var a = K[(i + n - 1) % n], b = K[(i + 1) % n]; k.rs = clamp((a.rf[2] - b.rf[2]) * 0.07, -1.7, 1.7); k.ls = clamp((a.lf[2] - b.lf[2]) * 0.07, -1.7, 1.7); k.ph = i * Math.PI * 2 / n; });
  K.forEach(function(k, i){
    var a = K[(i + n - 1) % n], b = K[(i + 1) % n], c = K[(i + 2) % n], o = {}; for (var q in k) o[q] = k[q];
    LIMBS.forEach(function(l){ o[l] = curve(a[l], k[l], b[l], c[l], 0.5); }); ['rf', 'lf'].forEach(function(l){ o[l][1] = Math.max(0, o[l][1]); });
    ['lean', 'side', 'rs', 'ls'].forEach(function(l){ o[l] = ((k[l] || 0) + (b[l] || 0)) / 2; }); o.ph = (i + 0.5) * Math.PI * 2 / n;
    POSES[half(names[i])] = o;
  });
}
(function(){
  var six = [0, 1, 2, 3, 4, 5], add = function(tail){ return function(q){ return q.slice(0, q.length - tail) + '.5' + q.slice(q.length - tail); }; };
  /* and the ball halfway down on the run */
  six.forEach(function(k){ var u = POSES['drun' + k + 'u'], d = POSES['drun' + k + 'd'], m = {}; for (var q in u) m[q] = u[q]; m.rh = lerpA(u.rh, d.rh, 0.5); POSES['drun' + k + 'm'] = m; });
  cycle(six.map(function(k){ return 'run' + k; }), add(0)); cycle(six.map(function(k){ return 'jog' + k; }), add(0));
  ['u', 'm', 'd'].forEach(function(h){ cycle(six.map(function(k){ return 'drun' + k + h; }), add(1)); });
  ['dribble', 'tall', 'low'].forEach(function(c){ cycle([0, 1, 2, 3].map(function(k){ return c + k; }), add(0)); });
  POSES.slide0 = {}; for (var q in POSES.block0) POSES.slide0[q] = POSES.block0[q];
  cycle(['slide0', 'slide1', 'slide2', 'slide3'], add(0));
  /* coming down, and hanging in the air: the shorts fill */
  POSES.shot3.puff = 0.35; POSES.shot4.puff = 0.6; POSES.dunk4.puff = 0.5; POSES.block3.puff = 0.7; POSES.lay2.puff = 0.3; POSES.dunk2.rs = POSES.dunk2.ls = -1.2; POSES.lay1.ls = -1;
})();
/* the hands that are open (nothing in them and held up or out), and what is on
   his face: 1 a shout, -1 a long mouth */
['up', 'shot4', 'dunk4', 'pass1', 'block0', 'slide1', 'slide2', 'slide3', 'block1', 'block2', 'block3', 'reach', 'stumble', 'cheer1', 'ready', 'lean1', 'heels', 'push', 'fall0', 'fall', 'box', 'lob1', 'bnc1', 'oop0'].forEach(function(n){ POSES[n].open = 1; });
['cheer0', 'cheer1', 'cheer2', 'cheer3', 'dunk3', 'dunk4', 'hit1', 'hit2', 'oop1'].forEach(function(n){ POSES[n].mood = 1; });
['sad0', 'sad1', 'sad2', 'stumble', 'fall0', 'fall'].forEach(function(n){ POSES[n].mood = -1; });
/* the names court.js and the old rig use, so a clip is the same clip */
[['walk0', 'jog0'], ['walk1', 'jog1'], ['walk2', 'jog3'], ['walk3', 'jog4'], ['shake0', 'stand'], ['shake1', 'pass1'], ['shake2', 'pass1'], ['wave0', 'cheer0'], ['wave1', 'cheer0'], ['wave2', 'cheer0'], ['back2', 'back0'], ['back3', 'back1'], ['suit', 'stand'], ['cap', 'stand'], ['trophy', 'shot1']].forEach(function(a){ POSES[a[0]] = POSES[a[1]]; });
/* a pose with a dash after it is that pose the other way round (run0- is his
   left): the ball changes hands on a crossover */
function poseOf(name){
  if (name && typeof name === 'object') return name;   /* a pose worked out by roomman.js, in the same numbers */
  if (POSES[name]) return POSES[name];
  var s = String(name || '');
  if (s.indexOf('>') > 0) { var ab = s.split('>'); return POSES[name] = mix(poseOf(ab[0]), poseOf(ab[1]), 0.5); }
  if (s.charAt(s.length - 1) === '-' && POSES[s.slice(0, -1)]) return POSES[name] = flip(POSES[s.slice(0, -1)]);
  return POSES.stand;
}
/* THE FRAME BETWEEN TWO POSES, for whoever draws him. mem is his to keep (an
   empty object the first time), pose what he should be in now, now in seconds.
   For a beat after he changes it is the one halfway there. A step of a cycle has
   its own halves, so that is not a change. */
var STEP = 0.066;
var FAM = {}, NXT = {}, PLN = {};   /* asked for every man in every frame: worked out once a name */
function family(n){ return FAM[n] || (FAM[n] = family0(n)); }
function family0(n){ var m = /^(run|jog|slide|drun|crun|call|dribble|tall|low|walk|back)[\d.]+[umd]?(-?)$/.exec(n); return m ? m[1] + m[2] : n; }
function between(mem, pose, now){
  var f = family(pose);
  if (mem.f == null || now < mem.at) { mem.f = f; mem.p = pose; mem.at = -9; }
  if (f !== mem.f) { mem.w = mem.p; mem.f = f; mem.at = now; }
  mem.p = pose;
  return now - mem.at < STEP && mem.w && has(mem.w) && has(pose) ? mem.w + '>' + pose : pose;
}
function has(n){ return !!POSES[n] || !!POSES[String(n).replace(/-$/, '')]; }
/* the step after this one in a stride or a dribble, or null: painted ahead */
function next(n){ var q = NXT[n]; return q === undefined ? NXT[n] = next0(n) : q; }
function next0(n){ var m = /^(run|jog|slide|drun|dribble|tall|low)(\d)(\.5)?([umd]?)(-?)$/.exec(n); if (!m) return null; var c = m[1] === 'run' || m[1] === 'jog' || m[1] === 'drun' ? 6 : 4; return m[1] + (m[3] ? (+m[2] + 1) % c : m[2] + '.5') + m[4] + m[5]; }
/* the plain pose a frame between stands in for */
function plain(n){ return PLN[n] || (PLN[n] = plain0(n)); }
function plain0(n){ n = String(n); var k = n.indexOf('>'); if (k > 0) n = n.slice(k + 1); return n.replace('.5', ''); }

// ─── the build ───────────────────────────────────────────────────────────────

/* THE BUILD IS C (the owner, 2026-12-24: "C is good proportions but we need a
   ton more detail"): longer in the leg, a head a sixth and a half of him, arms
   that taper. A and B, the other two he was shown, are gone. */
var S = { head: 4.9, legs: 1.09, foot: 0.9, wide: 0.92, top: 67 };
/* a colour is a row of eight: the line where another part crosses it, five
   tones from deep to a glint, the light off the floor behind him, and a spare */
var ROW = 8, LINE = 0, BASE = 3, RIM = 6;
function ramp(hex, warm){
  var c = rgb(hex), l = lum(c), SH = warm ? [48, 10, 26] : [22, 14, 58], HI = warm ? [255, 226, 176] : [255, 250, 232];
  if (l < 0.16) c = toward(c, [86, 92, 122], 0.2); else if (l > 0.9) c = toward(c, [206, 212, 230], 0.16);
  var up = l > 0.7 ? 0.62 : l < 0.16 ? 0.17 : 0.27;
  return [toward(c, INK, 0.7), toward(c, SH, 0.6), toward(c, SH, 0.34), c, toward(c, HI, up), toward(c, HI, up * 1.9 > 0.95 ? 0.95 : up * 1.9), toward(c, [176, 208, 255], l > 0.7 ? 0.5 : 0.52), c];
}
var KITS = 0;
/* A man, dressed: the look baller.js keeps and what he plays in. Everything a
   sprite needs that does not change from frame to frame. o.hero is the one you
   play: a pale line outside his dark one. */
function kit(look, o){
  o = o || {};
  var L = B.normal(look), face = !o.faceless, cw = face && o.cwear && B.cwearNorm ? B.cwearNorm(o.cwear) : null;
  var c1 = o.c1 || '#c8102e', c2 = o.c2 || '#ffffff';
  var fixed = { white: '#f2f2f0', black: '#1d1f24', red: '#d13a32', gold: '#e8b33c', club: c1 };
  var pal = [], R = {}, add = function(n, hex, flat){ R[n] = pal.length; if (flat) { var p = pack(rgb(hex)); for (var i = 0; i < ROW; i++) pal.push(p); } else ramp(hex, n === 'skin' || n === 'shave').forEach(function(c){ pal.push(pack(c)); }); };
  var skin = face ? B.SKINS[L.skin] : FACELESS, hair = B.HAIR_COLORS[L.hc][1];
  if (o.age >= 33) hair = hexMix(hair, '#c9c9c4', Math.min(0.75, (o.age - 32) / 12));
  /* two tones that would read as one on the back of a shirt are pulled apart */
  var trim = c2; if (Math.abs(lum(rgb(c1)) - lum(rgb(c2))) < 0.16) trim = lum(rgb(c1)) > 0.5 ? '#23253a' : '#f2efe4';
  /* the number is whatever reads on the shirt: the club's second colour when
     that stands off it, else white or near black */
  var gap = function(h){ return Math.abs(lum(rgb(c1)) - lum(rgb(h))); }, ink1 = gap(c2) > 0.34 ? c2 : lum(rgb(c1)) > 0.55 ? '#1c1830' : '#fbf7ea';
  add('skin', skin); add('jersey', c1); add('trim', trim); add('num', ink1, true);
  if (face) { add('hair', hair); add('shave', hexMix(skin, hair, 0.55)); add('eye', '#f4f1ea', true); add('lip', hexMix(skin, '#8a2b34', 0.42), true); }
  var cc = function(slot, i, d){ var it = cw && cw[slot]; return it && it.c && it.c[i] ? it.c[i] : d; };
  var shoe = face ? fixed[L.shoes] || '#f2f2f0' : lum(rgb(c1)) > 0.75 ? '#23253a' : '#f2f2f0'; shoe = cc('cshoes', 0, shoe);
  add('shoe', shoe);
  /* the sole and the stripe stand off the shoe: pale on a dark one, the club's on a pale one */
  add('sole', cc('cshoes', 1, lum(rgb(shoe)) > 0.62 ? (lum(rgb(c1)) > 0.7 ? trim : c1) : '#f0efe8'));
  add('sock', cc('csocks', 0, '#ecebe4'));
  if (o.room && cw && cw.cshoes) add('strim', cc('cshoes', 1, '#16181f')), R.sole = R.strim, add('sole2', cc('cshoes', 2, '#e8e2d4'));
  var gear = { sock: cw && cw.csocks ? { high: 0.34, crew: 0.6, low: 0.84 }[cw.csocks.k] || 0.6 : 0.6, top: cw && cw.cshoes ? cw.cshoes.k : 'sneaker' };
  if (face) {
    var band = cw && cw.band ? cc('band', 0, '#f2f2f0') : L.band !== 'none' ? (L.band === 'club' ? trim : fixed[L.band]) : null;
    var slR = cw && cw.sleeveR ? cc('sleeveR', 0, '#1d1f24') : null, slL = cw && cw.sleeveL ? cc('sleeveL', 0, '#1d1f24') : L.sleeve !== 'none' ? (L.sleeve === 'club' ? trim : fixed[L.sleeve]) : null;
    if (band) { add('band', band); gear.band = cw && cw.band ? cw.band.k : 'band'; }
    if (slL) { add('sleeveL', slL); gear.sleeveL = cw && cw.sleeveL && cw.sleeveL.k === 'half' ? 'half' : 'arm'; }
    if (slR) { add('sleeveR', slR); gear.sleeveR = cw && cw.sleeveR && cw.sleeveR.k === 'half' ? 'half' : 'arm'; }
    if (cw && cw.tights) { add('tights', cc('tights', 0, '#1d1f24')); gear.tights = cw.tights.k; }
    if (cw && cw.knee) { add('knee', cc('knee', 0, '#1d1f24')); gear.knee = cw.knee.k; }
    if (cw && cw.wrist) { add('wrist', cc('wrist', 0, '#f2f2f0')); gear.wrist = 1; }
    if (cw && cw.under) { add('under', cc('under', 0, '#1d1f24')); gear.under = cw.under.k; }
    if (cw && cw.ankle) { add('ankle', cc('ankle', 0, '#1d1f24')); gear.ankle = 1; }
    if (cw && cw.goggles) { add('glass', cc('goggles', 0, '#1d1f24')); gear.goggles = 1; if (o.room) add('lens', cc('goggles', 1, '#b9d8f0')); }
    if (cw && cw.tape) { add('tape', cc('tape', 0, '#f4f2ec')); gear.tape = 1; }
    if (cw && cw.guard) { add('guard', cc('guard', 0, '#f4f2ec')); gear.guard = 1; }
  }
  /* what he wears off the court (roomman.js): a colour to a row, by name */
  if (o.rows) for (var rn in o.rows) add(rn, o.rows[rn]);
  var ink = pal.length; pal.push(pack(INK));
  var halo = pal.length; pal.push(pack([255, 226, 150]));
  /* how the shirt is cut: a panel down the side, two lines of piping, or a
     yoke, one to a club, so two teams differ by more than their colours */
  var ch = 0, cs = c1 + c2; for (var q = 0; q < cs.length; q++) ch = (ch * 31 + cs.toLowerCase().charCodeAt(q)) >>> 0;
  var bd = { lean: -0.09, standard: 0, strong: 0.13 }[L.build] || 0, ht = L.ht || 79, wt = L.wt ? clamp((L.wt - (195 + (ht - 75) * 8)) / 120, -0.25, 0.35) : 0;
  var K = { id: ++KITS, key: '', look: L, S: S, pal: pal, R: R, ink: ink, halo: halo, hero: !!o.hero, cut: ch % 3, gear: gear, faceless: !face, num: String(o.num == null || o.num === 0 && !face ? '' : o.num), beard: face ? L.beard : 'none', hair: face ? L.hair : 'bald',
    tall: ht / 79, wide: (1 + bd + wt * 0.5) * S.wide, limb: 1 + bd * 0.9 + wt * 0.35 };
  if (o.st) K.st = o.st;
  if (o.room) K.room = 1;
  K.key = JSON.stringify([L, c1, c2, K.num, o.faceless ? 1 : 0, o.age >= 33 ? o.age : 0, face ? cw : null, o.hero ? 1 : 0]);
  return K;
}
function hexMix(a, b, t){ var x = rgb(a), y = rgb(b); return '#' + x.map(function(v, i){ var q = Math.round(v + (y[i] - v) * t); return (q < 16 ? '0' : '') + q.toString(16); }).join(''); }

// ─── the skeleton ────────────────────────────────────────────────────────────

/* the bend in an arm or a leg: from a to t, both bones, toward the pole */
function bend(a, t, l1, l2, pole){
  var d = [t[0] - a[0], t[1] - a[1], t[2] - a[2]], n = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]) || 0.01, mx = (l1 + l2) * 0.995;
  if (n > mx) { t = [a[0] + d[0] / n * mx, a[1] + d[1] / n * mx, a[2] + d[2] / n * mx]; n = mx; }
  d = [(t[0] - a[0]) / n, (t[1] - a[1]) / n, (t[2] - a[2]) / n];
  var m = (l1 * l1 - l2 * l2 + n * n) / (2 * n), h = Math.sqrt(Math.max(0, l1 * l1 - m * m));
  var pd = pole[0] * d[0] + pole[1] * d[1] + pole[2] * d[2], q = unit([pole[0] - d[0] * pd, pole[1] - d[1] * pd, pole[2] - d[2] * pd]);
  return { mid: [a[0] + d[0] * m + q[0] * h, a[1] + d[1] * m + q[1] * h, a[2] + d[2] * m + q[2] * h], end: t };
}
function unit(v){ var n = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return [v[0] / n, v[1] / n, v[2] / n]; }
function plus(a, b, k){ return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
/* his joints in his own space, for a pose and a build */
function bones(K, name){
  var p = poseOf(name), t = K.tall, lg = S.legs * t, w = K.wide;
  var y = function(v){ return v > 40 ? 40 * lg + (v - 40) * t : v * lg; };   /* a longer leg lifts everything over it */
  var hip = [p.hip[0], p.hip[1] * lg, p.hip[2]], a = p.lean * Math.PI / 180, b = p.side * Math.PI / 180;
  var up = [Math.sin(b), Math.cos(a) * Math.cos(b), Math.sin(a)], along = function(k){ return plus(hip, up, k); };
  var TL = 20.5 * t + (p.rise || 0), neck = along(TL + 1.4), sh = 8.3 * w, tilt = Math.sin(b) * 0.6;
  var head = [neck[0] + up[0] * S.head * 0.9, neck[1] + S.head * 0.98 - (p.nod || 0) * 0.35, neck[2] + up[2] * S.head * 0.5 + 0.6 + (p.nod || 0) * 0.7];
  var J = { hip: hip, up: up, neck: neck, head: head, arms: {}, legs: {}, TL: TL, ball: p.ball || 0, open: !p.ball && !!p.open, mood: p.mood || 0, blink: p.blink || 0, ph: p.ph || 0, puff: p.puff || 0 };
  [1, -1].forEach(function(s){
    var h = s > 0 ? p.rh : p.lh, f = s > 0 ? p.rf : p.lf, top = along(TL * 0.93 - (K.slope || 0)), so = [top[0] + s * sh, top[1] - s * tilt * sh * 0.5, top[2]];
    /* a hand that goes up lifts the shoulder with it */
    var hy = y(h[1]) + (hip[1] - y(p.hip[1])); if (hy > so[1] + 6) so = [so[0] - s * 0.8, so[1] + 1.8, so[2]];
    var A = bend(so, [h[0] * (0.6 + 0.4 * w), hy, h[2]], 10.6 * t, 10.4 * t, hy > so[1] + 4 ? [s * 1, 0.1, 0.25] : [s * 0.75, -0.5, -0.8]);
    /* an arm given joint by joint (an idle, roomman.js), from the shoulder */
    var X = p.arm && p.arm[s]; if (X) { if (X.up) so = [so[0] - s * 0.8, so[1] + 1.8, so[2]]; A = { mid: plus(so, X.el, 1), end: plus(so, X.hand, 1) }; }
    J.arms[s] = { sh: so, el: A.mid, hand: A.end };
    var ho = [hip[0] + s * 4.1 * w, hip[1] - 1, hip[2]], ft = [f[0], f[1] * lg + 3.4 * S.foot, f[2]];
    var G2 = bend(ho, ft, 15 * lg, 14.6 * lg, [s * 0.28, 0, 1]);
    J.legs[s] = { hip: ho, kn: G2.mid, an: G2.end, toe: f[3] || 0, sway: s > 0 ? p.rs || 0 : p.ls || 0 };
  });
  return J;
}

// ─── the paint ───────────────────────────────────────────────────────────────

var SIN = [0, 0.7071, 1, 0.7071, 0, -0.7071, -1, -0.7071], COS = [1, 0.7071, 0, -0.7071, -1, -0.7071, 0, 0.7071];
/* the camera looks down on him a little: what is nearer sits lower */
var DOWN = 0.3;
/* where the light is: over his left shoulder as the screen has it, always */
var LX = -0.52, LY = 0.68, LZ = 0.52;
/* the numbers: a block letter five by seven, and three by five for a man far off */
var DIG7 = { 0: [14, 27, 27, 27, 27, 27, 14], 1: [6, 14, 6, 6, 6, 6, 15], 2: [30, 3, 3, 14, 24, 24, 31], 3: [30, 3, 3, 14, 3, 3, 30], 4: [27, 27, 27, 31, 3, 3, 3], 5: [31, 24, 24, 30, 3, 3, 30], 6: [14, 24, 24, 30, 27, 27, 14], 7: [31, 3, 3, 6, 6, 12, 12], 8: [14, 27, 27, 14, 27, 27, 14], 9: [14, 27, 27, 15, 3, 3, 14] };
var DIG = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 2, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7] };
/* scratch, big enough for the biggest man there is: how near each pixel is,
   its colour and tone, and which part of him it belongs to */
var MW = 460, MH = 500, MAXH = 250, Z = new Float32Array(MW * MH), C = new Uint8Array(MW * MH), G = new Uint8Array(MW * MH), OUT = new Uint32Array(MW * MH);
var PAINTS = 0;
/* the parts */
var P_TORSO = 11, P_NECK = 14, P_HEAD = 15;
/* a sine off a table: a fold is asked for at every pixel of a short */
var WAVE = new Float32Array(256); (function(){ for (var i = 0; i < 256; i++) WAVE[i] = Math.sin(i / 256 * Math.PI * 2); })();
function wave(v){ return WAVE[(v * 40.7437) & 255]; }
function toneOf(d){ return d > 0.93 ? 5 : d > 0.66 ? 4 : d > 0.2 ? 3 : d > -0.2 ? 2 : 1; }

/* paint(kit, pose, dir, h): dir is which side of him we see, in eighths of a
   turn: 0 his back, 2 he faces right, 4 his front, 6 he faces left. h is how
   tall he would stand, in pixels. Gives { w, h, d (packed pixels, 0 is
   nothing), ax, ay (the spot he stands on) }.
   HOW IT IS DRAWN: every part is a round solid with muscle on it, laid into a
   depth buffer with a colour and one of five tones; cloth has folds, which are
   a push on the light and nothing else. Then the picture is gone over once:
   what a near part throws on a far one is a tone darker, a line runs where one
   crosses another, the edge away from the light catches a rim of the building's
   own, and a dark line goes all the way round. */
function paint(K, name, dir, h){
  PAINTS++;
  dir = ((dir % 8) + 8) % 8; h = Math.min(h, MAXH);
  var J = bones(K, name), s = h / S.top, sn = SIN[dir], cs = COS[dir], R = K.R, gear = K.gear, lm = K.limb, i;
  var ax = Math.ceil(35 * s) + 4, w = Math.min(MW, ax * 2 + 1), ay = Math.min(MH - Math.ceil(16 * s) - 4, Math.ceil(104 * s) + 4), hh = Math.min(MH, ay + Math.ceil(15 * s) + 4), n = w * hh, bx0 = w, bx1 = 0, by0 = hh, by1 = 0;
  if (sn === undefined) { sn = Math.sin(dir * Math.PI / 4); cs = Math.cos(dir * Math.PI / 4); }   /* between two of the eight: the rooms' corner */
  G.fill(0, 0, n);   /* a depth is only read where something has been drawn */
  var fine = s > 1.15;
  /* his own space to the screen's: x right, y down in pixels, z to us */
  var V = function(p){ var x = p[0] * cs + p[2] * sn, z = p[0] * sn - p[2] * cs; return [ax + x * s, ay - (p[1] - z * DOWN) * s, z * s]; };
  /* a limb: round, from A to B2, ra thick at one end and rb at the other, with
     a muscle on it (m: how much, where along it, how long, and which way it
     sits). mat is a colour or asked for one (along, across, up); fold pushes the
     light. cut leaves the far end open (a short's hem). */
  var limb = function(A, B2, ra, rb, mat, g, m, fold, cut, near){
    var a = V(A), b = V(B2), dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L2 = dx * dx + dy * dy, fn = typeof mat === 'function';
    ra = Math.max(0.75, ra * s); rb = Math.max(0.75, rb * s);
    var amp = m ? m[0] * s : 0, mc = m ? m[1] : 0, mw = m ? 1 / m[2] : 0, ox = 0, oy = 0;
    if (m && m[3]) { ox = (m[3][0] * cs + m[3][2] * sn) * amp; oy = -(m[3][1] - (m[3][0] * sn - m[3][2] * cs) * DOWN) * amp; }
    var rm = Math.max(ra, rb) + amp * 1.6, x0 = Math.max(1, Math.floor(Math.min(a[0], b[0]) - rm)), x1 = Math.min(w - 2, Math.ceil(Math.max(a[0], b[0]) + rm)), y0 = Math.max(1, Math.floor(Math.min(a[1], b[1]) - rm)), y1 = Math.min(hh - 2, Math.ceil(Math.max(a[1], b[1]) + rm));
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
      var px = x + 0.5 - a[0], py = y + 0.5 - a[1], t = L2 > 0.5 ? (px * dx + py * dy) / L2 : 0;
      if (t > 1) { if (cut) continue; t = 1; } else if (t < 0) t = 0;
      var ex = px - dx * t, ey = py - dy * t, r = ra + (rb - ra) * t;
      if (amp) { var bu = (t - mc) * mw; bu = 1 - bu * bu; if (bu > 0) { r += amp * bu; ex -= ox * bu; ey -= oy * bu; } }
      var q = r * r - ex * ex - ey * ey; if (q <= 0) continue;
      q = Math.sqrt(q);
      var k = y * w + x, z = a[2] + dz * t + q + (near || 0) * s; if (G[k] && z <= Z[k]) continue;
      ex /= r; ey /= r; q /= r;
      var c = fn ? mat(t, ex, ey, q) : mat; if (c < 0) continue;
      var d = ex * LX - ey * LY + q * LZ; if (fold) d += fold(t, ex, ey, q);
      Z[k] = z; G[k] = g; C[k] = c + toneOf(d);
      if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
    }
  };
  /* a ball of him, wider than tall or the other way, narrowing toward its foot (jaw) */
  var ball = function(p, rx, ry, mat, g, fold, jaw, near){
    var v = V(p), fn = typeof mat === 'function'; rx = Math.max(0.8, rx * s); ry = Math.max(0.8, ry * s);
    var y0 = Math.max(1, Math.floor(v[1] - ry)), y1 = Math.min(hh - 2, Math.ceil(v[1] + ry)), x0 = Math.max(1, Math.floor(v[0] - rx)), x1 = Math.min(w - 2, Math.ceil(v[0] + rx));
    for (var y = y0; y <= y1; y++) { var ey = (y + 0.5 - v[1]) / ry, sq = jaw && ey > 0 ? 1 / (1 - jaw * ey * ey) : 1;
      for (var x = x0; x <= x1; x++) {
        var ex = (x + 0.5 - v[0]) / rx * sq, q = 1 - ex * ex - ey * ey; if (q <= 0) continue;
        q = Math.sqrt(q);
        var k = y * w + x, z = v[2] + q * rx + (near || 0) * s; if (G[k] && z <= Z[k]) continue;
        var c = fn ? mat(ex, ey, q) : mat; if (c < 0) continue;
        var d = ex * LX - ey * LY + q * LZ; if (fold) d += fold(ex, ey, q);
        Z[k] = z; G[k] = g; C[k] = c + toneOf(d);
        if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
      } }
  };

  /* a stack of slices from A to B2, each an oval as deep as he is: a shirt that
     hangs, a jacket, a coat's skirt. prof(t) is half its width, half its depth
     and how far in front of what is under it it is held; mat(X, F, t, front) its colour, X across his back and F to his
     front; fold the push on the light. The jersey below is one written out. */
  var slab = function(A, B2, prof, mat, g, fold, near){
    var a = V(A), b = V(B2), rows = Math.max(1, a[1] - b[1]), y0 = Math.max(1, Math.floor(b[1])), y1 = Math.min(hh - 2, Math.ceil(a[1]));
    for (var y = y0; y <= y1; y++) {
      var t = clamp((a[1] - y - 0.5) / rows, 0, 1), q2 = prof(t), hw = q2[0], hd = q2[1], hs = Math.sqrt(hw * hw * cs * cs + hd * hd * sn * sn), half = hs * s, mid = a[0] + (b[0] - a[0]) * t, zc = a[2] + (b[2] - a[2]) * t, dep = Math.sqrt(hd * hd * cs * cs + hw * hw * sn * sn) * s, ea = hw * cs / hs, eb = hd * sn / hs;
      var x0 = Math.max(1, Math.floor(mid - half)), x1 = Math.min(w - 2, Math.ceil(mid + half));
      for (var x = x0; x <= x1; x++) {
        var u = (x + 0.5 - mid) / half; if (u <= -1 || u >= 1) continue;
        var q = Math.sqrt(1 - u * u), X = hw * (u * ea + q * eb), F = hd * (u * eb - q * ea), k = y * w + x, z = zc + q * dep + ((near || 0) + (q2[2] || 0)) * s; if (G[k] && z <= Z[k]) continue;
        var c = mat(X, F, t, F > 0); if (c < 0) continue;
        var d = u * LX + (t > 0.86 ? 0.5 : 0.05) * LY + q * LZ; if (fold) d += fold(X, F, t, F > 0);
        Z[k] = z; G[k] = g; C[k] = c + toneOf(d);
        if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
      }
    }
  };

  /* off the court he is dressed by roomman.js, with the same solids */
  var W = K.st && WEARER ? WEARER({ K: K, J: J, V: V, R: R, s: s, cs: cs, sn: sn, fine: fine, limb: limb, ball: ball, slab: slab, over: null }) : null;
  if (W) { W.body(); arms(K, J, limb, ball, s, fine); W.arms(); } else {
  legs(K, J, limb, ball, s, cs, sn, fine);

  /* THE SHIRT: a stack of slices from his waist to his shoulders, each an oval
     as deep as he is. Every pixel knows where on him it is (X across his back, F
     to his front), so the panel, the armholes, the neck and the number are on
     the shirt and go round with it. */
  var lo = plus(J.hip, J.up, 1), hi = plus(J.hip, J.up, J.TL + 0.6);
  var a0 = V(lo), a1 = V(hi), rows = Math.max(1, a0[1] - a1[1]), TL = J.TL, wide = K.wide, num = numberOn(K, J, V, s, cs, sn), under = gear.under ? R.under : R.skin;
  var y0t = Math.max(1, Math.floor(a1[1])), y1t = Math.min(hh - 2, Math.ceil(a0[1]));
  for (var y = y0t; y <= y1t; y++) {
    var t = clamp((a0[1] - y - 0.5) / rows, 0, 1), hw = (t < 0.1 ? 6.5 : t < 0.66 ? 6.5 + (t - 0.1) / 0.56 * 2.7 : t < 0.84 ? 9.2 - (t - 0.66) * 1.5 : 8.93 - (t - 0.84) / 0.16 * 4.4) * wide;
    var hd = (4.3 + 1.7 * Math.sin(Math.min(1, t * 1.2) * Math.PI * 0.82)) * (0.68 + 0.32 * wide) * (t > 0.86 ? 1 - (t - 0.86) * 2 : 1);
    var hs = Math.sqrt(hw * hw * cs * cs + hd * hd * sn * sn), half = hs * s, mid = a0[0] + (a1[0] - a0[0]) * t, zc = a0[2] + (a1[2] - a0[2]) * t, dep = Math.sqrt(hd * hd * cs * cs + hw * hw * sn * sn) * s;
    var ea = hw * cs / hs, eb = hd * sn / hs, down = (1 - t) * TL, arm = t < 0.6 ? 99 : 9.4 - Math.pow((t - 0.6) / 0.4, 0.55) * 4.5, ex2 = a0[1] - y;
    var x0t = Math.max(1, Math.floor(mid - half)), x1t = Math.min(w - 2, Math.ceil(mid + half));
    for (var x = x0t; x <= x1t; x++) {
      var u = (x + 0.5 - mid) / half; if (u <= -1 || u >= 1) continue;
      var q = Math.sqrt(1 - u * u), X = hw * (u * ea + q * eb), F = hd * (u * eb - q * ea), aX = Math.abs(X) / wide, front = F > 0, k = y * w + x, z = zc + q * dep; if (G[k] && z <= Z[k]) continue;
      var m = R.jersey, d = u * LX + (t > 0.84 ? 0.5 : 0.05) * LY + q * LZ, nk = front ? 4.6 : 1.9, ne = aX * aX / 11.6 + down * down / (nk * nk);
      if (t < 0.075) { m = R.trim; d -= 0.1; }                                       /* the waistband */
      else if (ne < 1) m = gear.under && down > 0.8 ? under : R.skin;                 /* his neck */
      else if (ne < (fine ? 1.75 : 2)) m = R.trim;
      else if (aX > arm) { m = gear.under ? under : R.skin; }                         /* his shoulder, bare */
      else if (aX > arm - 0.95) m = R.trim;
      else {
        var side = Math.abs(F) / hd;
        if (K.cut === 0 ? side < 0.36 && t < 0.62 : K.cut === 1 ? t < 0.64 && (side > 0.3 && side < 0.46 || side < 0.1) : t > 0.8 && down < 4.2 - aX * 0.1 || side < 0.26 && t < 0.6) m = R.trim;
        /* cloth: it hangs off his chest and gathers where it is tucked in, and
           pulls from under the arm to the hip when he is on the move */
        var lift = t < 0.34 ? (0.34 - t) * 1.1 : 0;
        d += wave(X * 1.35 + J.ph * 2.1 + t * 3) * lift * 0.9 + wave((X * 0.62 + down * 0.42) + J.ph * 1.6) * 0.1 * (t < 0.66 ? 1 : 0.3);
        /* the back under it: a groove down the middle and two blades */
        if (!front) { if (aX < 0.9 && t > 0.2) d -= 0.16; else if (t > 0.62 && aX > 2 && aX < 5.4) d += 0.14; } else if (t > 0.56 && t < 0.62) d -= 0.16;
      }
      var tn = toneOf(d), c = m + tn;
      if (num && m === R.jersey) { var nn = num(x, y, X, front); if (nn === 1) c = R.num + BASE; else if (nn === 2) c = R.jersey + 1; }
      Z[k] = z; G[k] = P_TORSO; C[k] = c;
      if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
    }
  }
  arms(K, J, limb, ball, s, fine);
  }
  /* what is drawn on him after everything: a face. Only where the part it is on
     is what we see, so an arm across it covers it */
  var over = function(x, y, c, g){ x = Math.round(x); y = Math.round(y); if (x > 0 && y > 0 && x < w - 1 && y < hh - 1 && G[y * w + x] === g) C[y * w + x] = c; };
  head(K, J, V, limb, ball, over, s, cs, sn, R, fine);
  if (W) W.head(over);
  if (K.extra) K.extra({ K: K, J: J, V: V, R: R, s: s, cs: cs, sn: sn, fine: fine, limb: limb, ball: ball });   /* a ball or a trophy in his hands */

  /* THE SECOND PASS, once over the box he fills */
  var out = OUT, pal = K.pal, ink = pal[K.ink], th = 1.7 * s, cast = Math.max(1, Math.round(1.1 * s)), cs1 = Math.max(1, Math.round(0.55 * s)), rimw = s > 2.9 ? 2 : 1, rim = s > 0.8;
  out.fill(0, 0, n);
  for (var yy = by0; yy <= by1; yy++) for (var xx = bx0, ii = yy * w + bx0; xx <= bx1; xx++, ii++) {
    var g0 = G[ii]; if (!g0) continue;
    var z0 = Z[ii], c0 = C[ii], e = 0, g1, dz0;
    if ((g1 = G[ii - 1]) && g1 !== g0 && (dz0 = Z[ii - 1] - z0) > th) e = dz0;
    if ((g1 = G[ii + 1]) && g1 !== g0 && (dz0 = Z[ii + 1] - z0) > th && dz0 > e) e = dz0;
    if ((g1 = G[ii - w]) && g1 !== g0 && (dz0 = Z[ii - w] - z0) > th && dz0 > e) e = dz0;
    if ((g1 = G[ii + w]) && g1 !== g0 && (dz0 = Z[ii + w] - z0) > th && dz0 > e) e = dz0;
    if (e) { out[ii] = e > th * 2.6 ? ink : pal[(c0 & 248) | LINE]; continue; }
    var tn0 = c0 & 7;
    if (rim && tn0 && (!G[ii + rimw] || !G[ii - w * rimw + rimw]) && !(G[ii + 1] && G[ii + 1] !== g0)) { out[ii] = pal[(c0 & 248) | RIM]; continue; }
    if (tn0 > 1 && tn0 < 6 && c0 < K.ink) {
      /* what stands between it and the light */
      var j = ii - cast * w - cs1; if (j > 0 && (g1 = G[j]) && g1 !== g0 && Z[j] - z0 > th * 0.7) c0--;
    }
    out[ii] = pal[c0];
  }
  /* the dark line round him, and yours outside it */
  var bx = Math.max(1, bx0 - 1), ex1 = Math.min(w - 2, bx1 + 1), top = Math.max(1, by0 - 1), bot = Math.min(hh - 2, by1 + 1), thick = 1;
  for (yy = top; yy <= bot; yy++) for (xx = bx, i = yy * w + xx; xx <= ex1; xx++, i++) if (!G[i] && (G[i - 1] || G[i + 1] || G[i - w] || G[i + w])) out[i] = ink;
  if (K.hero && s > 0.8) { thick = 2; var gold = pal[K.halo]; for (yy = Math.max(1, top - 1); yy <= Math.min(hh - 2, bot + 1); yy++) for (xx = Math.max(1, bx - 1), i = yy * w + xx; xx <= Math.min(w - 2, ex1 + 1); xx++, i++) if (!out[i] && (out[i - 1] === ink || out[i + 1] === ink || out[i - w] === ink || out[i + w] === ink)) out[i] = gold; }
  var cut = trimmed(out, w, hh, bx0 - thick, bx1 + thick, by0 - thick, by1 + thick, ax, ay), at = function(p){ var v = V(p); return [v[0] - ax, v[1] - ay, v[2]]; };
  /* his hands and feet, in pixels from the spot he stands on, and how far to our side */
  cut.rh = at(J.arms[1].grip || J.arms[1].hand); cut.lh = at(J.arms[-1].grip || J.arms[-1].hand); cut.rf = at(J.legs[1].an); cut.lf = at(J.legs[-1].an);
  return cut;
}

/* the legs: a thigh and a knee under a short that swings, a calf with a muscle
   on the back of it, a sock with two stripes, and a shoe with a sole, a stripe,
   laces and a tab */
function legs(K, J, limb, ball, s, cs, sn, fine){
  var R = K.R, lm = K.limb, fo = S.foot, gear = K.gear, tights = gear.tights, sock = gear.sock, wide = K.wide;
  [1, -1].forEach(function(sd){
    var g = sd > 0 ? 2 : 3, L = J.legs[sd], skin = R.skin, low = tights === 'full' ? R.tights : skin, shin = unit([L.an[0] - L.kn[0], L.an[1] - L.kn[1], L.an[2] - L.kn[2]]);
    var knee = gear.knee && (gear.knee === 'pad' || sd > 0) ? R.knee : tights ? R.tights : skin, th = unit([L.kn[0] - L.hip[0], L.kn[1] - L.hip[1], L.kn[2] - L.hip[2]]);
    /* the back of the leg, square to the shin */
    var back = unit([0 - shin[0] * -shin[2], 0 + shin[1] * shin[2], -1 + shin[2] * shin[2]]);
    limb(L.hip, L.kn, 4 * lm, 2.75 * lm, tights ? R.tights : skin, g, [0.35 * lm, 0.5, 0.5, [0, 0, 1]]);
    ball(plus(L.kn, back, -0.55), 2.65 * lm, 2.8 * lm, knee, g);
    if (gear.knee === 'pad') ball(plus(L.kn, back, -1), 2.7 * lm, 3 * lm, knee, g);
    limb(L.kn, L.an, 2.55 * lm, 1.62 * lm, function(t){ return t > sock ? (fine && (t > sock + 0.07 && t < sock + 0.12 || t > sock + 0.17 && t < sock + 0.22) ? R.trim : R.sock) : tights === 'three' && t < 0.3 ? R.tights : gear.knee && t < 0.12 ? knee : low; }, g, [0.95 * lm, 0.3, 0.36, plus([0, 0, 0], back, 0.75)]);
    if (gear.ankle) ball(L.an, 2.1 * fo, 1.9 * fo, R.ankle, g, null, 0, 0.3);
    /* the shoe: heel to toe, tipping with the foot */
    var a = L.an, td = L.toe, toe = [a[0] + sd * 1.1, a[1] - 1 - td * 0.55, a[2] + 6.4 * fo * Math.cos(td * 0.11)], heel = [a[0], a[1] - 0.9 + td * 0.35, a[2] - 2 * fo], f = unit([toe[0] - heel[0], toe[1] - heel[1], toe[2] - heel[2]]), dn = [-f[1] * f[0], -(1 - f[1] * f[1]), -f[1] * f[2]];
    var hi = gear.top === 'hitop' ? 2.2 : 0.9;
    limb(a, plus(a, shin, -hi), 2.3 * fo, 2.15 * fo, R.shoe, g + 2);
    limb(heel, toe, 2.75 * fo, 2.55 * fo, function(t, ex, ey){
      if (fine) {
        if (t < 0.05 && ey < -0.1) return R.sole;                                          /* the tab */
        if (t > 0.42 && t < 0.72 && ey < -0.42) return (Math.floor(t * 34) & 1) ? R.sole : R.shoe;   /* laces */
        if (t > 0.36 && t < 0.6 && ey > -0.3 && ey < 0.62) return R.sole;                    /* a block of it across the middle */
      }
      return R.shoe;
    }, g + 2, null, fine ? function(t, ex, ey){ return t > 0.78 ? 0.1 : ey < -0.2 && t > 0.3 && t < 0.4 ? -0.3 : 0; } : null);
    limb(plus(plus(heel, dn, 1.05 * fo), f, -0.15), plus(plus(toe, dn, 0.95 * fo), f, 0.3), 2.7 * fo, 2.5 * fo, function(t, ex, ey){ return R.sole2 || R.sole; }, g + 2, null, function(t, ex, ey){ return 0.25; }, false, -1.2);
    /* the short: it hangs from the hip and swings behind the leg it is on */
    var kx = plus(plus(L.hip, [L.kn[0] - L.hip[0], L.kn[1] - L.hip[1], L.kn[2] - L.hip[2]], 0.9), [sd * 0.6, J.puff * 1.2, L.sway], 1), side = sd * cs, ph = J.ph * 2 + sd;
    limb(L.hip, kx, 5.2 * lm, 6 * lm + J.puff * 0.9, function(t, ex, ey, q){
      if (t > 0.93) return R.trim; if (fine && t > 0.86 && t < 0.895) return R.trim;
      var X = ex * cs + q * sn;   /* out to his side */
      if (t > 0.1 && X * sd > (K.cut === 1 ? 0.95 : 0.9)) return R.trim;
      return R.jersey;
    }, g + 4, null, function(t, ex, ey, q){ return wave(ex * 5.4 + ph + t * 1.6) * 0.26 * t + (t < 0.35 ? wave(ex * 3 - t * 16 + ph) * 0.13 : 0) - (t > 0.955 ? 0.12 : 0); }, true);
  });
  /* the seat of them, and the band they hang from */
  limb([J.hip[0] - 2.9 * wide, J.hip[1] + 0.6, J.hip[2]], [J.hip[0] + 2.9 * wide, J.hip[1] + 0.6, J.hip[2]], 4.7 * lm, 4.7 * lm, R.jersey, 10, null, function(t, ex, ey){ return wave(t * 14 + ey * 3) * 0.09 - (ey > 0.4 ? 0.2 : 0); });
}

/* the arms: a round shoulder, a bicep, a forearm that tapers to the wrist, and
   a hand with a thumb. No ball in it and his arms out, the fingers spread. */
function arms(K, J, limb, ball, s, fine){
  var R = K.R, lm = K.limb, gear = K.gear;
  [1, -1].forEach(function(sd){
    var g = sd > 0 ? 12 : 13, A = J.arms[sd], sl = sd > 0 ? gear.sleeveR : gear.sleeveL, sm = sd > 0 ? R.sleeveR : R.sleeveL, skin = R.skin, un = gear.under;
    var ua = unit([A.el[0] - A.sh[0], A.el[1] - A.sh[1], A.el[2] - A.sh[2]]), f = unit([A.hand[0] - A.el[0], A.hand[1] - A.el[1], A.hand[2] - A.el[2]]);
    /* the bicep sits on the inside of the bend */
    var mid = [(A.sh[0] + A.hand[0]) / 2 - A.el[0], (A.sh[1] + A.hand[1]) / 2 - A.el[1], (A.sh[2] + A.hand[2]) / 2 - A.el[2]], inn = unit(mid);
    ball(plus(A.sh, ua, 0.7), 3.15 * lm, 3.3 * lm, un ? R.under : skin, g);
    limb(A.sh, A.el, 2.7 * lm, 2.05 * lm, function(t){ return sl === 'arm' && t > 0.4 ? (fine && t < 0.47 ? sm - 0 : sm) : un && (un === 'long' || t < 0.62) ? R.under : skin; }, g, [0.55 * lm, 0.52, 0.4, plus([0, 0, 0], inn, 0.7)], sl === 'arm' && fine ? function(t){ return t > 0.4 && t < 0.46 ? -0.4 : 0; } : null);
    limb(A.el, A.hand, 2.05 * lm, 1.32 * lm, function(t){ return gear.wrist && t > 0.7 && t < 0.92 ? R.wrist : sl || un === 'long' ? sm || R.under : skin; }, g, [0.62 * lm, 0.24, 0.34, null]);
    /* the hand */
    var ref = Math.abs(f[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0], along = f[0] * ref[0] + f[1] * ref[1] + f[2] * ref[2], ac = unit(plus(ref, f, -along)), pm = plus(A.hand, f, 1.2);
    A.grip = plus(A.hand, f, 1.4);
    if (gear.tape) skin = function(t){ return (t * 2.5 & 1) ? R.tape : R.skin; };
    limb(A.hand, pm, 1.55 * lm, 1.8 * lm, skin, g);
    if (J.open && fine) for (var i = 0; i < 4; i++) { var k = (i - 1.5), o = plus(pm, ac, k * 0.95); limb(o, plus(plus(o, f, 3.5 - Math.abs(k) * 0.4), ac, k * 0.95), 0.62, 0.5, skin, g); }
    else limb(pm, plus(plus(pm, f, 1.8), [0, -0.3, 0.3], 1), 1.7 * lm, 1.25 * lm, skin, g, null, fine ? function(t, ex, ey){ return t > 0.25 && Math.abs(Math.abs(ex) - 0.36) < 0.16 ? -0.45 : 0; } : null);
    limb(pm, plus(plus(pm, ac, -sd * 2.4), f, 1.1), 0.75, 0.55, skin, g);
  });
}

/* the head: a skull with a jaw, ears, his hair, and a face if he is somebody */
function head(K, J, V, limb, ball, over, s, cs, sn, R, fine){
  var r = S.head, H = J.head, hair = K.hair, bald = hair === 'bald' || K.faceless, band = K.gear.band, glass = K.gear.goggles, h0 = R.hair, sv = R.shave;
  var at = function(rt, up, k){ return [H[0] + rt * r, H[1] + up * r, H[2] + k * r]; };
  /* the neck, and the muscle from it to each shoulder */
  limb([J.neck[0], J.neck[1] - 2.4, J.neck[2] - 0.2], [H[0], H[1] - r * 0.3, H[2] - 0.7], 2.75, 2.45, R.skin, P_NECK, null, function(t){ return -0.2 - t * 0.25; });
  [1, -1].forEach(function(sd){ var A = J.arms[sd].sh; limb([J.neck[0] + sd * 0.8, J.neck[1] - 0.2, J.neck[2] - 0.6], [J.neck[0] + (A[0] - J.neck[0]) * 0.72, A[1] + 1.1, A[2] - 0.4], 1.7, 1.5, K.gear.under ? R.under : R.skin, P_NECK); });
  /* hr to his right, hf the way he faces, for a point on the skull */
  var shape = hair === 'fade' || hair === 'flattop' || hair === 'curly' || hair === 'twists' || hair === 'bun', tex = Math.max(3, 2.4 * s);
  var isHair = function(hr, hf, ey){
    if (ey < -0.46) return true;                                                 /* over the forehead */
    if (hf > 0.62) return false;
    if (hf > 0.12) return ey < -0.2 && Math.abs(hr) > 0.55 || ey < 0.1 && hf < 0.3 && Math.abs(hr) > 0.7;   /* the temple, the sideburn */
    return ey < (hf < -0.4 ? 0.42 : 0.2);                                        /* round the back to the nape */
  };
  ball(H, r * 0.9, r * 1.08, function(ex, ey, q){
    var hr = ex * cs + q * sn, hf = ex * sn - q * cs;
    if (glass && ey > -0.12 && ey < 0.04 && hf < 0.5) return R.glass;
    if (!bald && isHair(hr, hf, ey)) return hair === 'buzz' || shape && ey > (hair === 'fade' ? -0.12 : -0.14) ? sv : h0;
    if (K.beard !== 'none') {
      var ch = ey > 0.3 && hf > 0.05, lip = hf > 0.72 && ey > 0.44 && ey < 0.62 && Math.abs(hr) < 0.3;
      if (K.beard === 'full' && (ch && !(hf > 0.6 && ey < 0.4 && Math.abs(hr) < 0.4) && !lip || ey > 0.02 && hf > 0.05 && hf < 0.34)) return h0;
      if (K.beard === 'stubble' && ch && !lip) return sv;
      if (K.beard === 'goatee' && hf > 0.72 && ey > 0.36 && !lip && Math.abs(hr) < 0.42) return h0;
    }
    return R.skin;
  }, P_HEAD, function(ex, ey, q){
    var hr = ex * cs + q * sn, hf = ex * sn - q * cs;
    if (!bald && isHair(hr, hf, ey)) {
      if (hair === 'braids') return Math.abs(((hr * 3.4 + 9.5) % 1) - 0.5) < 0.17 ? -0.75 : 0.12;   /* rows, front to back */
      return ((Math.floor(ex * tex) * 7 + Math.floor(ey * tex) * 13) & 3) === 0 ? 0.22 : -0.06;
    }
    /* the planes of a face, on anybody: under the brow, beside the nose, under the lip */
    if (hf > 0.5) { if (ey > -0.14 && ey < 0.02 && Math.abs(hr) > 0.12) return -0.2; if (ey > 0.7) return -0.2; }
    return Math.abs(hr) > 0.62 && ey > 0.12 && hf > 0 ? -0.12 : 0;
  }, 0.36);
  if (!bald) hairOn(K, J, at, ball, limb, s, cs, sn, r, h0, fine);
  /* a band goes over his hair, so it shows all the way round */
  if (band) { var b0 = band === 'wide' ? -0.62 : -0.54; ball(H, r * 0.99, r * 1.1, function(ex, ey){ return ey > b0 && ey < -0.2 ? R.band : -1; }, P_HEAD, function(ex, ey){ return ey > -0.27 ? -0.35 : 0; }, 0, hair === 'afro' || hair === 'long' ? 2.4 : 1); }
  if (band === 'tied') limb(at(0.1, 0.35, -0.9), at(0.35, -0.35, -1.25), 0.7, 0.4, R.band, P_HEAD);
  /* the ears */
  [1, -1].forEach(function(sd){ if (cs < -0.9 || cs > 0.9 || sd * sn > 0.3) ball(at(sd * 0.9, -0.08, -0.05), r * 0.2, r * 0.3, R.skin, P_HEAD, function(ex, ey, q){ return fine && q > 0.75 ? -0.5 : 0; }, 0, sd * sn > 0.3 ? 0.4 : 0); });
  if (cs > 0.1 || K.faceless) return;
  /* THE FACE: a nose that stands off it, then brows, eyes and a mouth in whole
     pixels, so two eyes are always the same eye */
  var side = Math.abs(cs) < 0.1, far = !side && Math.abs(sn) > 0.3 ? (sn > 0 ? -1 : 1) : 0, px = Math.max(1, Math.round(s * 0.42));
  if (fine) ball(at(0, -0.1, 0.86), r * 0.15, r * 0.24, R.skin, P_HEAD, function(ex, ey){ return ey > 0.45 ? -0.7 : 0.12; }, 0, 0.35);
  var mark = function(rt, up, k, wd, ht, c, dx, dy){ var v = V(at(rt, up, k)), x0 = Math.round(v[0] - wd / 2) + (dx || 0), y0 = Math.round(v[1]) + (dy || 0); for (var a = 0; a < wd; a++) for (var b = 0; b < ht; b++) over(x0 + a, y0 + b, c, P_HEAD); };
  var dark = R.hair + 1, lid = K.ink, mood = J.mood, shut = J.blink, room = K.room && far && !side;
  [-1, 1].forEach(function(e){
    if (side && e * sn < 0) return;
    var turned = far === e * -1 ? 0 : 0, rt = side ? e * 0.3 : e * 0.37, k = side ? 0.82 : 0.86, ew = Math.max(1, Math.round(1.35 * s) - (side || far && e * sn > 0 ? 1 : 0)), eh = Math.max(1, Math.round(0.8 * s));
    if (!fine) { mark(rt, 0.06, k, 1, Math.max(1, Math.round(s)), lid); return; }
    if (glass && R.lens) mark(rt, 0.08, k, ew + 3, eh + 3, R.lens + BASE, 0, -2);
    /* white, then the eye itself on the side he looks to, a lid over it, a brow over that */
    /* the far eye, seen from the rooms' corner, is the eye and not the white of it */
    if (shut) mark(rt, 0.08, k, ew, eh, R.skin + 1); else if (room && e === far) mark(rt + 0.06, 0.08, k, Math.max(1, ew - 1), eh, lid); else { mark(rt, 0.08, k, ew, eh, R.eye + BASE); mark(rt, 0.08, k, Math.max(1, ew >> 1), eh, lid, side ? (sn > 0 ? 1 : -1) * (ew >> 2) : far ? (sn > 0 ? 1 : -1) * (ew > 2 ? 1 : 0) : 0); }
    mark(rt, 0.08, k, ew + (side ? 0 : 1), px, lid, 0, -px);
    mark(rt, 0.08, k, ew + 1, px, dark, 0, -px - Math.max(2, Math.round(0.85 * s)) + (mood > 0 ? -1 : 0));
    if (shut) mark(rt, 0.08, k, ew, px, lid, 0, eh - px);
    if (glass) { var gw = ew + 3, gh = eh + 3; mark(rt, 0.08, k, gw, 1, R.glass + 2, 0, -2); mark(rt, 0.08, k, gw, 1, R.glass + 2, 0, eh + 1); mark(rt, 0.08, k, 1, gh, R.glass + 2, -(gw >> 1), -2); mark(rt, 0.08, k, 1, gh, R.glass + 2, gw - 1 - (gw >> 1), -2); }
  });
  var mw = Math.max(2, Math.round((side ? 1.3 : 2.5) * s)), my = -0.52, mk = side ? 0.74 : 0.84;
  if (!fine) { mark(0, my, mk, Math.max(1, mw), 1, R.skin + LINE); return; }
  if (K.gear.guard) { mark(0, my, mk, mw + 2, Math.max(3, Math.round(1.5 * s)), lid, 0, -px); mark(0, my, mk, mw, Math.max(2, Math.round(1.1 * s)), R.guard + BASE); mark(0, my, mk, mw, px, R.guard + BASE + 1); return; }
  if (mood > 0) { mark(0, my, mk, mw, Math.max(2, Math.round(0.95 * s)), lid); mark(0, my, mk, Math.max(1, mw - 1), px, R.eye + BASE); }   /* a shout, teeth and all */
  else { mark(0, my, mk, mw, px, R.skin + LINE); mark(0, my, mk, Math.max(1, mw - 2), px, R.lip + BASE, 0, px); if (mood < 0) { mark(0, my, mk, 1, px, R.skin + LINE, -(mw >> 1) - 1, 1); mark(0, my, mk, 1, px, R.skin + LINE, mw >> 1, 1); } }
}
/* his hair, a shape first */
function hairOn(K, J, at, ball, limb, s, cs, sn, r, h0, fine){
  var hair = K.hair, sw = (J.legs[1].sway - J.legs[-1].sway) * 0.03, tuft = function(ex, ey, q){ return ey < -0.2 ? 0.16 : ey > 0.4 ? -0.35 : 0; };
  var speck = function(ex, ey){ var a = Math.floor(ex * 7 + 40), b = Math.floor(ey * 7 + 40), v = (a * 73 + b * 151 + a * b * 7) & 7; return v < 2 ? -0.34 : v > 5 ? 0.26 : 0; };
  if (hair === 'fade') ball(at(0, 0.34, -0.06), r * 0.8, r * 0.82, function(ex, ey, q){ return ey > 0.12 ? -1 : h0; }, P_HEAD, fine ? speck : null, 0, 0.1);
  else if (hair === 'afro') ball(at(0, 0.42, -0.16), r * 1.32, r * 1.14, function(ex, ey, q){ var hf = ex * sn - q * cs; return hf > 0.4 && ey > 0.14 ? -1 : h0; }, P_HEAD, fine ? speck : null);
  else if (hair === 'curly') { for (var i = 0; i < 9; i++) { var a = i * 2.4, d = i ? 0.3 + (i % 3) * 0.2 : 0; ball(at(Math.cos(a) * d, 0.86 + (1 - d) * 0.26, wave(a) * d - 0.02), r * 0.36, r * 0.36, h0, P_HEAD, tuft); } }
  else if (hair === 'twists') { for (var j = 0; j < 11; j++) { var b = j * 2.4, e = j ? 0.34 + (j % 3) * 0.24 : 0, p = at(Math.cos(b) * e, 0.8 + (0.8 - e) * 0.3, wave(b) * e - 0.05); limb(p, [p[0] + Math.cos(b) * e * 1.3, p[1] + 1.9 - e * 1.6, p[2] + wave(b) * e * 1.3 + sw], r * 0.25, r * 0.19, h0, P_HEAD, null, function(t){ return t > 0.6 ? 0.25 : -0.15; }); } }
  else if (hair === 'flattop') limb(at(0, 0.5, -0.06), at(0, 1.42, -0.06), r * 0.82, r * 0.8, h0, P_HEAD, null, function(t, ex, ey){ return (t > 0.86 ? 0.4 : 0) + (fine ? speck(ex, t * 2) * 0.7 : 0); }, true);
  else if (hair === 'bun') { ball(at(0, 0.36, -0.08), r * 0.86, r * 0.8, function(ex, ey, q){ return ey > 0.1 ? -1 : h0; }, P_HEAD, function(ex, ey){ return Math.abs(((ex * 3 + 9) % 1) - 0.5) < 0.16 ? -0.3 : 0; }); ball(at(0, 1.02, -0.72), r * 0.42, r * 0.42, h0, P_HEAD, tuft); }
  else if (hair === 'long') { limb(at(0, 0.25, -0.34), [at(0, 0, -0.62)[0], at(0, -1.25, 0)[1], at(0, 0, -0.62)[2] + sw * 3], r * 0.9, r * 0.66, function(t, ex, ey, q){ var hf = ex * sn - q * cs; return hf > 0.25 ? -1 : h0; }, P_HEAD, null, function(t, ex){ return Math.abs(((ex * 3.2 + 9 + t * 0.4) % 1) - 0.5) < 0.17 ? -0.42 : 0; }); ball(at(0, 0.32, -0.1), r * 0.92, r * 0.86, function(ex, ey, q){ var hf = ex * sn - q * cs; return ey > -0.3 && hf > 0.3 ? -1 : h0; }, P_HEAD); }
  else if (hair === 'braids') [-0.6, -0.2, 0.2, 0.6].forEach(function(q){ limb(at(q, -0.05, -0.74), [at(q, 0, 0)[0], at(0, -1.12, 0)[1], at(0, 0, -0.86)[2] + sw * 3], r * 0.16, r * 0.12, h0, P_HEAD, null, function(t){ return wave(t * 24) * 0.4; }); });
}
/* THE NUMBER, on his back and on his chest: asked of a spot on the shirt, 1 if
   it is number there and 2 if it is the shade a number throws. A cell of it is
   a whole pixel or two seen square on, and it goes round him as he turns. */
function numberOn(K, J, V, s, cs, sn){
  if (!K.num || Math.abs(cs) < 0.5) return null;
  var str = K.num.slice(0, 2), big = s * 0.95 >= 1.15, W5 = big ? 5 : 3, H7 = big ? 7 : 5, D = big ? DIG7 : DIG, cell = s * (big ? 0.95 : 1.36); cell = cell > 1.6 ? Math.round(cell) : Math.max(1, cell);
  var gap = 1, wd = str.length * W5 + (str.length - 1) * gap, c = V(plus(J.hip, J.up, J.TL * (cs > 0 ? 0.62 : 0.56))), y0 = Math.round(c[1] - H7 * cell / 2), square = Math.abs(cs) > 0.9, u0 = cell / s * 0.86, x0 = Math.round(c[0] - wd * cell / 2);
  var on = function(gx, gy){ if (gx < 0 || gy < 0 || gx >= wd || gy >= H7) return false; var i = Math.floor(gx / (W5 + gap)), k = gx - i * (W5 + gap); if (k >= W5) return false; var g = D[str[i]]; return !!g && !!(g[gy] & (1 << (W5 - 1 - k))); };
  return function(x, y, X, front){
    if (front !== cs < 0) return 0;
    var gy = Math.floor((y - y0) / cell); if (gy < 0 || gy > H7) return 0;
    var gx = square ? Math.floor((x - x0) / cell) : Math.floor((front ? -X : X) / u0 + wd / 2);
    if (on(gx, gy)) return 1;
    return big && cell > 1.6 && (on(square ? Math.floor((x - 1 - x0) / cell) : gx - 1, Math.floor((y - 1 - y0) / cell))) ? 2 : 0;
  };
}
/* cut to the man, so a blit costs what he covers */
function trimmed(d, w, hh, x0, x1, y0, y1, ax, ay){
  x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(w - 1, x1); y1 = Math.min(hh - 1, y1);
  if (x1 < x0 || y1 < y0) return { w: 1, h: 1, d: new Uint32Array(1), ax: 0, ay: 0 };
  var W = x1 - x0 + 1, HH = y1 - y0 + 1, o = new Uint32Array(W * HH);
  for (var r = 0; r < HH; r++) o.set(d.subarray((y0 + r) * w + x0, (y0 + r) * w + x0 + W), r * W);
  return { w: W, h: HH, d: o, ax: ax - x0, ay: ay - y0 };
}

/* where a hand is, in feet from the spot he stands on, from his own point of
   view: right, up, forward. A ball in it is a ball there, from any camera. */
function hand(K, name, side){
  var A = bones(K, name).arms[side < 0 ? -1 : 1].hand, k = 6.6 / 66;
  return [A[0] * k, A[1] * k, A[2] * k];
}

/* TWO KITS THAT READ ALIKE ON THE FLOOR: the other side wears white with its own
   colour for a trim, as the road team does in the league. The one rule, for the
   possession you play and for the one-press moments: o is anything with c1 (your
   colour) and oc, oc2 (theirs), and comes back itself when they already differ. */
var ROAD_WHITE = '#f2f2f0', ALIKE = 120;
function apart(o){
  var x = rgb(o.oc || '#3a4566'), y = rgb(o.c1 || '#c8102e');
  if (Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) >= ALIKE) return o;
  return Object.assign({}, o, { oc2: o.oc || '#3a4566', oc: ROAD_WHITE });
}

/* who dresses a man off the court: roomman.js, once it is here */
var WEARER = null;
function wearer(f){ WEARER = f; }

var SRC = typeof document !== 'undefined' && document.currentScript && document.currentScript.src || '';
var api = { API_VERSION: 1, SRC: SRC, next: next, apart: apart, ALIKE: ALIKE, kit: kit, wearer: wearer, bones: bones, SPACE: { DOWN: DOWN, top: S.top, head: S.head, foot: S.foot }, wave: wave, paint: paint, hand: hand, poseOf: poseOf, has: has, between: between, plain: plain, POSES: POSES, MAXH: MAXH, MAX_COLORS: MAX_COLORS, tones: tones, pack: pack, paints: function(){ return PAINTS; } };
if (ROOT) ROOT.RTF_COURTMAN = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
