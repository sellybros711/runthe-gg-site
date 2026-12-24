/* Run The Floor: the men on the court, as a retro sprite set.
 *
 * THE OWNER'S CALL (2026-12-24): the players on the court should look a lot
 * more like a retro video game. The rig in baller.js still draws every room,
 * the front page, the Locker and the shop, and nothing here touches it. This
 * file draws the same men for the court: a possession (possession-ui.js) and
 * the court moments (court.js), through the camera in court3p.js.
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
 * smoothed. He is big hands, big shoes, a wide back and a head you can see;
 * a few hard tones a colour, one dark outline round him and a line where one
 * part crosses another; and MAX_COLORS colours at most (the old men took 32). The poses are
 * few and far apart, and he snaps from one to the next.
 *
 * It is cheap enough to paint while the game runs (a man is well under a
 * millisecond), so no worker traces anything for the court any more.
 *
 * ONLY THE INVENTED HAVE FACES. `faceless` is the same rule as baller.js: one
 * skin, no hair, no features, and nothing he bought.
 *
 * window.RTF_COURTMAN (and node): kit(look, o), paint(kit, pose, dir, h),
 * hand(kit, pose, side), POSES, STYLES, MAX_COLORS.
 */
(function(){
'use strict';
var B = typeof window !== 'undefined' && window.RTF_BALLER ? window.RTF_BALLER : typeof require !== 'undefined' ? require('./baller.js') : null;
if (!B) return;

var MAX_COLORS = 24;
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
  o.hip = m(p.hip); o.side = -p.side; o.rh = m(p.lh); o.lh = m(p.rh); o.rf = m(p.lf); o.lf = m(p.rf);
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
  sad2: P([0, 24, -5], 42, 0, [8, 17, 7], [-8, 17, 7], [8, 0, 1], [-8, 0, 1], { nod: 4 }),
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
/* the names court.js and the old rig use, so a clip is the same clip */
[['walk0', 'jog0'], ['walk1', 'jog1'], ['walk2', 'jog3'], ['walk3', 'jog4'], ['shake0', 'stand'], ['shake1', 'pass1'], ['shake2', 'pass1'], ['wave0', 'cheer0'], ['wave1', 'cheer0'], ['wave2', 'cheer0'], ['slide0', 'block0'], ['back2', 'back0'], ['back3', 'back1'], ['suit', 'stand'], ['cap', 'stand'], ['trophy', 'shot1']].forEach(function(a){ POSES[a[0]] = POSES[a[1]]; });
/* a pose with a dash after it is that pose the other way round (run0- is his
   left): the ball changes hands on a crossover */
function poseOf(name){
  if (POSES[name]) return POSES[name];
  var s = String(name || '');
  if (s.charAt(s.length - 1) === '-' && POSES[s.slice(0, -1)]) return POSES[name] = flip(POSES[s.slice(0, -1)]);
  return POSES.stand;
}

// ─── the build ───────────────────────────────────────────────────────────────

/* A is the one the game draws. B and C are the other two directions the owner
   was shown (2026-12-24): B a bigger head and a bolder line, C longer and
   leaner. Same skeleton, same poses. */
var STYLES = {
  A: { head: 6.5, legs: 1, limb: 1, wide: 1, foot: 1, hand: 1, tone: [0.7, 0.18, -0.32], line: 1, top: 66 },
  B: { head: 9.2, legs: 0.8, limb: 1.2, wide: 1.1, foot: 1.22, hand: 1.25, tone: [0.82, 0.3, -2], line: 1.5, top: 64 },
  C: { head: 4.9, legs: 1.09, limb: 0.8, wide: 0.92, foot: 0.9, hand: 0.85, tone: [0.86, 0.36, -0.12], line: 0.8, top: 67, soft: true },
};
var KITS = 0;
/* A man, dressed: the look baller.js keeps and what he plays in. Everything a
   sprite needs that does not change from frame to frame. */
function kit(look, o){
  o = o || {};
  var L = B.normal(look), S = STYLES[o.style] || STYLES.A, face = !o.faceless, cw = face && o.cwear && B.cwearNorm ? B.cwearNorm(o.cwear) : null;
  var c1 = o.c1 || '#c8102e', c2 = o.c2 || '#ffffff', soft = S.soft;
  var fixed = { white: '#f2f2f0', black: '#1d1f24', red: '#d13a32', gold: '#e8b33c', club: c1 };
  var pal = [], ramps = {}, add = function(n, hex){ ramps[n] = pal.length; var t = tones(hex, soft, n === 'skin');
    /* four tones for his skin and his kit, three for his hair and a shoe, two for anything
       smaller, one for the number: a small palette, spent where it shows */
    (n === 'skin' || n === 'jersey' ? t : n === 'shoe' || n === 'hair' ? [t[1], t[1], t[2], t[3]] : n === 'num' ? [rgb(hex), rgb(hex), rgb(hex), rgb(hex)] : [t[1], t[1], t[2], t[2]]).forEach(function(c){ pal.push(pack(c)); }); };
  var skin = face ? B.SKINS[L.skin] : FACELESS, hair = B.HAIR_COLORS[L.hc][1];
  if (o.age >= 33) hair = hexMix(hair, '#c9c9c4', Math.min(0.75, (o.age - 32) / 12));
  /* two tones that would read as one on the back of a shirt are pulled apart */
  var trim = c2; if (Math.abs(lum(rgb(c1)) - lum(rgb(c2))) < 0.16) trim = lum(rgb(c1)) > 0.5 ? '#23253a' : '#f2efe4';
  /* the number is whatever reads on the shirt: the club's second colour when
     that stands off it, else white or near black */
  var gap = function(h){ return Math.abs(lum(rgb(c1)) - lum(rgb(h))); }, ink1 = gap(c2) > 0.34 ? c2 : lum(rgb(c1)) > 0.55 ? '#1c1830' : '#fbf7ea';
  add('skin', skin); add('jersey', c1); add('trim', trim); add('hair', hair); add('num', ink1);
  var cc = function(slot, i, d){ var it = cw && cw[slot]; return it && it.c && it.c[i] ? it.c[i] : d; };
  var shoe = face ? fixed[L.shoes] || '#f2f2f0' : lum(rgb(c1)) > 0.75 ? '#23253a' : '#f2f2f0';
  add('shoe', cc('cshoes', 0, shoe));
  add('sock', cc('csocks', 0, '#ecebe4'));
  /* what he put on, as blocks of colour: a band, a sleeve, tights, a brace */
  var gear = {};
  if (face) {
    var band = cw && cw.band ? cc('band', 0, '#f2f2f0') : L.band !== 'none' ? (L.band === 'club' ? trim : fixed[L.band]) : null;
    var slR = cw && cw.sleeveR ? cc('sleeveR', 0, '#1d1f24') : null, slL = cw && cw.sleeveL ? cc('sleeveL', 0, '#1d1f24') : L.sleeve !== 'none' ? (L.sleeve === 'club' ? trim : fixed[L.sleeve]) : null;
    if (band) { add('band', band); gear.band = 1; }
    if (slL) { add('sleeveL', slL); gear.sleeveL = cw && cw.sleeveL && cw.sleeveL.k === 'half' ? 'half' : 'arm'; }
    if (slR) { add('sleeveR', slR); gear.sleeveR = cw && cw.sleeveR && cw.sleeveR.k === 'half' ? 'half' : 'arm'; }
    if (cw && cw.tights) { add('tights', cc('tights', 0, '#1d1f24')); gear.tights = cw.tights.k; }
    if (cw && cw.knee) { add('knee', cc('knee', 0, '#1d1f24')); gear.knee = cw.knee.k; }
    if (cw && cw.wrist) { add('wrist', cc('wrist', 0, '#f2f2f0')); gear.wrist = 1; }
    if (cw && cw.goggles) gear.goggles = 1;
  }
  var ink = pal.length; pal.push(pack(INK));
  var line = pal.length; pal.push(pack(toward(rgb(skin), INK, 0.72)));
  var bd = { lean: -0.1, standard: 0, strong: 0.13 }[L.build] || 0, ht = L.ht || 79, wt = L.wt ? clamp((L.wt - (195 + (ht - 75) * 8)) / 120, -0.25, 0.35) : 0;
  var K = { id: ++KITS, key: '', look: L, S: S, pal: pal, R: ramps, ink: ink, line: line, gear: gear, faceless: !face, num: String(o.num == null || o.num === 0 && !face ? '' : o.num), beard: face ? L.beard : 'none', hair: face ? L.hair : 'bald',
    tall: ht / 79, wide: (1 + bd + wt * 0.5) * S.wide, limb: (1 + bd * 0.8 + wt * 0.35) * S.limb };
  K.key = JSON.stringify([L, c1, c2, K.num, o.faceless ? 1 : 0, o.age >= 33 ? o.age : 0, face ? cw : null, o.style || 'A']);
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
  var pd = pole[0] * d[0] + pole[1] * d[1] + pole[2] * d[2], q = [pole[0] - d[0] * pd, pole[1] - d[1] * pd, pole[2] - d[2] * pd], qn = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2]) || 1;
  return { mid: [a[0] + d[0] * m + q[0] / qn * h, a[1] + d[1] * m + q[1] / qn * h, a[2] + d[2] * m + q[2] / qn * h], end: t };
}
/* his joints in his own space, for a pose and a build */
function bones(K, name){
  var p = poseOf(name), S = K.S, t = K.tall, lg = S.legs * t, w = K.wide;
  var y = function(v){ return v > 40 ? 40 * lg + (v - 40) * t : v * lg; };   /* a longer leg lifts everything over it */
  var hip = [p.hip[0], p.hip[1] * lg, p.hip[2]], a = p.lean * Math.PI / 180, b = p.side * Math.PI / 180;
  var up = [Math.sin(b), Math.cos(a) * Math.cos(b), Math.sin(a)], along = function(k){ return [hip[0] + up[0] * k, hip[1] + up[1] * k, hip[2] + up[2] * k]; };
  var TL = 20.5 * t, chest = along(TL * 0.72), neck = along(TL + 1.4), sh = 8.3 * w, tilt = Math.sin(b) * 0.6;
  var head = [neck[0] + up[0] * S.head * 0.9, neck[1] + S.head * 0.98 - (p.nod || 0) * 0.35, neck[2] + up[2] * S.head * 0.5 + 0.6 + (p.nod || 0) * 0.7];
  var J = { hip: hip, up: up, chest: chest, neck: neck, head: head, arms: {}, legs: {}, TL: TL, ball: p.ball || 0 };
  [1, -1].forEach(function(s){
    var h = s > 0 ? p.rh : p.lh, f = s > 0 ? p.rf : p.lf, top = along(TL * 0.93), so = [top[0] + s * sh, top[1] - s * tilt * sh * 0.5, top[2]];
    /* a hand that goes up lifts the shoulder with it */
    var hy = y(h[1]) + (hip[1] - y(p.hip[1])); if (hy > so[1] + 6) so = [so[0] - s * 0.8, so[1] + 1.8, so[2]];
    var A = bend(so, [h[0] * (0.6 + 0.4 * w), hy, h[2]], 10.6 * t, 10.4 * t, hy > so[1] + 4 ? [s * 1, 0.1, 0.25] : [s * 0.75, -0.5, -0.8]);
    J.arms[s] = { sh: so, el: A.mid, hand: A.end };
    var ho = [hip[0] + s * 4.1 * w, hip[1] - 1, hip[2]], ft = [f[0], f[1] * lg + 3.4 * S.foot, f[2]];
    var G = bend(ho, ft, 15 * lg, 14.6 * lg, [s * 0.28, 0, 1]);
    J.legs[s] = { hip: ho, kn: G.mid, an: G.end, toe: f[3] || 0 };
  });
  return J;
}

// ─── the paint ───────────────────────────────────────────────────────────────

var SIN = [0, 0.7071, 1, 0.7071, 0, -0.7071, -1, -0.7071], COS = [1, 0.7071, 0, -0.7071, -1, -0.7071, 0, 0.7071];
/* the camera looks down on him a little: what is nearer sits lower */
var DOWN = 0.3;
/* where the light is, over his left shoulder as the screen has it */
var LX = -0.5, LY = 0.7, LZ = 0.51;
var DIG = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 2, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7] };
/* scratch, big enough for the biggest man there is */
var MW = 260, MH = 260, Z = new Float32Array(MW * MH), C = new Uint8Array(MW * MH), G = new Uint8Array(MW * MH);
var PAINTS = 0;

/* paint(kit, pose, dir, h): dir is which side of him we see, in eighths of a
   turn: 0 his back, 2 he faces right, 4 his front, 6 he faces left. h is how
   tall he would stand, in pixels. Gives { w, h, d (packed pixels, 0 is
   nothing), ax, ay (the spot he stands on) }. */
function paint(K, name, dir, h){
  PAINTS++;
  dir = ((dir % 8) + 8) % 8;
  var S = K.S, J = bones(K, name), s = h / S.top, sn = SIN[dir], cs = COS[dir], R = K.R, i;
  var ax = Math.ceil(33 * s) + 3, w = Math.min(MW, ax * 2 + 1), ay = Math.min(MH - Math.ceil(16 * s) - 3, Math.ceil(100 * s) + 3), hh = Math.min(MH, ay + Math.ceil(13 * s) + 3), n = w * hh, bx0 = w, bx1 = 0, by0 = hh, by1 = 0;
  G.fill(0, 0, n);   /* a depth is only read where something has been drawn */
  /* his own space to the screen's: x right, y down in pixels, z to us */
  var V = function(p){ var x = p[0] * cs + p[2] * sn, z = p[0] * sn - p[2] * cs; return [ax + x * s, ay - (p[1] - z * DOWN) * s, z * s]; };
  var T3 = S.tone[0], T2 = S.tone[1], T1 = S.tone[2];
  var tone = function(nx, ny, nz){ var d = nx * LX - ny * LY + nz * LZ; return d > T3 ? 3 : d > T2 ? 2 : d > T1 ? 1 : 0; };
  var put = function(x, y, z, c, g){ if (x < 1 || y < 1 || x >= w - 1 || y >= hh - 1) return; var k = y * w + x; if (!G[k] || z > Z[k]) { Z[k] = z; C[k] = c; G[k] = g; if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; } };
  /* a limb: round, fatter one end than the other. mat is a colour, or asked
     along it. cut leaves the far end open (a short's hem). */
  var limb = function(A, B2, ra, rb, mat, g, cut, bias){
    var a = V(A), b = V(B2); ra = Math.max(0.8, ra * s); rb = Math.max(0.8, rb * s);
    var dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, rm = Math.max(ra, rb), fn = typeof mat === 'function';
    var x0 = Math.floor(Math.min(a[0], b[0]) - rm), x1 = Math.ceil(Math.max(a[0], b[0]) + rm), y0 = Math.floor(Math.min(a[1], b[1]) - rm), y1 = Math.ceil(Math.max(a[1], b[1]) + rm);
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
      var px = x + 0.5 - a[0], py = y + 0.5 - a[1], t = L2 > 0.5 ? (px * dx + py * dy) / L2 : 0;
      if (t > 1) { if (cut) continue; t = 1; } else if (t < 0) t = 0;
      var ex = px - dx * t, ey = py - dy * t, r = ra + (rb - ra) * t, q = r * r - ex * ex - ey * ey;
      if (q <= 0) continue;
      q = Math.sqrt(q);
      var m = fn ? mat(t, ex / r, q / r) : mat; if (m < 0) continue;
      put(x, y, a[2] + (b[2] - a[2]) * t + q, m + tone(ex / r, ey / r + (bias || 0), q / r), g);
    }
  };
  var ball = function(c, rx, ry, mat, g, dz){
    var v = V(c), fn = typeof mat === 'function'; rx = Math.max(0.9, rx * s); ry = Math.max(0.9, ry * s);
    for (var y = Math.floor(v[1] - ry); y <= Math.ceil(v[1] + ry); y++) for (var x = Math.floor(v[0] - rx); x <= Math.ceil(v[0] + rx); x++) {
      var ex = (x + 0.5 - v[0]) / rx, ey = (y + 0.5 - v[1]) / ry, q = 1 - ex * ex - ey * ey; if (q <= 0) continue;
      q = Math.sqrt(q); var m = fn ? mat(ex, ey, q) : mat; if (m < 0) continue;
      put(x, y, v[2] + q * rx + (dz || 0) * s, m + tone(ex, ey, q), g);
    }
  };

  /* the legs: skin, a sock, a shoe with a pale sole, and a short that hangs
     wider than the leg in it with the trim down its side */
  var lm = K.limb, fo = S.foot;
  [1, -1].forEach(function(sd){
    var g = sd > 0 ? 2 : 3, L = J.legs[sd], gear = K.gear, tights = gear.tights, skin = R.skin;
    var low = tights === 'full' ? R.tights : skin, knee = gear.knee && (gear.knee === 'pad' || sd > 0) ? R.knee : tights ? R.tights : skin;
    limb(L.hip, L.kn, 4.6 * lm, 3.7 * lm, tights ? R.tights : skin, g);
    limb(L.kn, L.an, 3.6 * lm, 2.5 * lm, function(t){ return t < 0.16 ? knee : t > 0.62 ? R.sock : low; }, g);
    var a = L.an, td = L.toe, toe = [a[0] + sd * 1, a[1] - 0.6 - td * 0.55, a[2] + 6.2 * fo * Math.cos(td * 0.11)], heel = [a[0], a[1] - 0.5 + td * 0.35, a[2] - 2.2 * fo];
    limb(heel, toe, 3.3 * fo, 2.9 * fo, function(t, nx, nz){ return R.shoe; }, g + 2);
    /* the sole, a pale line under it */
    limb([heel[0], heel[1] - 2.3 * fo, heel[2] - 0.4], [toe[0], toe[1] - 2 * fo, toe[2] + 0.6], 1.5 * fo, 1.4 * fo, lum(rgb8(K.pal[R.shoe + 2])) > 0.7 ? R.jersey : R.sock, g + 2);
    var kx = [L.hip[0] + (L.kn[0] - L.hip[0]) * 0.92 + sd * 0.5, L.hip[1] + (L.kn[1] - L.hip[1]) * 0.92, L.hip[2] + (L.kn[2] - L.hip[2]) * 0.92];
    var side = sd * cs;   /* where his outside is on the screen */
    limb(L.hip, kx, 5.7 * lm, 6.4 * lm, function(t, nx, nz){ if (t > 0.9) return R.trim; if (Math.abs(cs) < 0.5) return sd * sn > 0 && Math.abs(nx) < 0.3 ? R.trim : R.jersey; return nx * side > 0.62 ? R.trim : R.jersey; }, g + 4, true);
  });
  /* the seat of them */
  limb([J.hip[0] - 3.4 * K.wide, J.hip[1] + 0.6, J.hip[2]], [J.hip[0] + 3.4 * K.wide, J.hip[1] + 0.6, J.hip[2]], 5.2 * lm, 5.2 * lm, R.jersey, 10);

  /* the shirt: a stack of slices from his waist to his shoulders, wide at the
     top, so the number has a flat back to sit on */
  var lo = [J.hip[0] + J.up[0] * 1.5, J.hip[1] + J.up[1] * 1.5, J.hip[2] + J.up[2] * 1.5], hi = [J.hip[0] + J.up[0] * J.TL, J.hip[1] + J.up[1] * J.TL, J.hip[2] + J.up[2] * J.TL];
  var a0 = V(lo), a1 = V(hi), rows = Math.max(1, a0[1] - a1[1]), prof = function(t){ return t < 0.12 ? 6.9 : t < 0.7 ? 6.9 + (t - 0.12) / 0.58 * 2.9 : t < 0.88 ? 9.8 : 9.8 - (t - 0.88) / 0.12 * 3.6; };
  var ac = Math.abs(cs), front = cs < 0, num = K.num;
  for (var y = Math.floor(a1[1]); y <= Math.ceil(a0[1]); y++) {
    var t = clamp((a0[1] - y - 0.5) / rows, 0, 1), hw = prof(t) * K.wide, hd = (4.6 + 1.5 * Math.sin(Math.min(1, t * 1.25) * Math.PI)) * (0.7 + 0.3 * K.wide);
    var half = Math.sqrt(hw * hw * cs * cs + hd * hd * sn * sn) * s, mid = a0[0] + (a1[0] - a0[0]) * t, zc = a0[2] + (a1[2] - a0[2]) * t, dep = Math.sqrt(hd * hd * cs * cs + hw * hw * sn * sn) * s;
    for (var x = Math.floor(mid - half); x <= Math.ceil(mid + half); x++) {
      var u = (x + 0.5 - mid) / half; if (u <= -1 || u >= 1) continue;
      var q = Math.sqrt(1 - u * u), m = R.jersey;
      /* the side panel, the waistband, and the neck, lower in front */
      if (t < 0.07) m = R.trim;
      else if (ac > 0.9 ? Math.abs(u) > 0.84 && t < 0.72 : ac < 0.1 ? Math.abs(u) < 0.24 && t < 0.74 : (u * (cs * sn > 0 ? 1 : -1) > 0.3 && u * (cs * sn > 0 ? 1 : -1) < 0.62) && t < 0.72) m = R.trim;
      var nk = Math.abs(u) * half / (s * K.wide), dn = front ? 1 - (1 - t) * J.TL / (6.2 - nk * 1.35) : 1 - (1 - t) * J.TL / (2.6 - nk * 0.5);
      if (ac > 0.5 && nk < 4.2 && dn > 0) m = dn > 0.34 ? R.skin : R.trim;
      put(x, y, zc + q * dep, m + tone(u, t > 0.86 ? -0.55 : -0.05, q), 11);
    }
  }
  /* the shoulders round off the top of it */
  [1, -1].forEach(function(sd){ var A = J.arms[sd].sh; ball([A[0] - sd * 1.2, A[1] - 0.6, A[2]], 3.9 * lm, 3.7 * lm, R.jersey, 11); });

  /* the arms: bare, thick at the shoulder, a fist you can see */
  [1, -1].forEach(function(sd){
    var g = sd > 0 ? 12 : 13, A = J.arms[sd], sl = sd > 0 ? K.gear.sleeveR : K.gear.sleeveL, sm = sd > 0 ? R.sleeveR : R.sleeveL, skin = R.skin, wr = K.gear.wrist;
    limb(A.sh, A.el, 3.6 * lm, 2.9 * lm, function(t){ return sl === 'arm' && t > 0.36 ? sm : skin; }, g);
    limb(A.el, A.hand, 2.9 * lm, 2.1 * lm, function(t){ return sl ? sm : wr && t > 0.72 && t < 0.92 ? R.wrist : skin; }, g);
    ball(A.hand, 2.75 * S.hand, 2.75 * S.hand, skin, g, 0.4);
  });

  /* what is drawn on him after the lines: a face, a number. Only where the
     part it belongs to is what we see, so an arm across his back covers it */
  var marks = [], over = function(x, y, c, g){ x = Math.round(x); y = Math.round(y); if (x > 0 && y > 0 && x < w - 1 && y < hh - 1) marks.push(y * w + x, c, g); };
  head(K, J, V, limb, ball, over, s, cs, sn, R);
  if (num && ac > 0.5) digits(K, J, V, over, s, cs, sn, front);

  /* THE LINE: dark all round him, and wherever one part of him crosses in
     front of another */
  var out = new Uint32Array(n), pal = K.pal, ink = pal[K.ink], dark = pal[K.line], th = 2.1 * s, thick = S.line * s > 2.3 ? 2 : 1;
  /* only over the box he fills, which is a third of the one he could */
  var nb = [-1, 1, -w, w];
  for (var yy = by0; yy <= by1; yy++) for (var xx = bx0; xx <= bx1; xx++) {
    i = yy * w + xx; var g0 = G[i]; if (!g0) continue;
    var z0 = Z[i], edge = 0;
    for (var j = 0; j < 4; j++) { var k = i + nb[j], gk = G[k]; if (gk && gk !== g0 && Z[k] - z0 > th) { edge = Z[k] - z0 > th * 1.6 || gk > 11 || g0 > 11 ? 2 : 1; break; } }
    out[i] = edge === 2 ? ink : edge ? dark : pal[C[i]];
  }
  for (i = 0; i < marks.length; i += 3) if (G[marks[i]] === marks[i + 2] && out[marks[i]] !== ink) out[marks[i]] = pal[marks[i + 1]];
  for (var pass = 0; pass < thick; pass++) {
    var src = pass ? out.slice() : G;
    for (yy = Math.max(1, by0 - 1 - pass); yy <= Math.min(hh - 2, by1 + 1 + pass); yy++) for (xx = Math.max(1, bx0 - 1 - pass), i = yy * w + xx; xx <= Math.min(w - 2, bx1 + 1 + pass); xx++, i++) if (!src[i] && (src[i - 1] || src[i + 1] || src[i - w] || src[i + w])) out[i] = ink;
  }
  var cut = trimmed(out, w, bx0 - thick, bx1 + thick, by0 - thick, by1 + thick, ax, ay), at = function(p){ var v = V(p); return [v[0] - ax, v[1] - ay, v[2]]; };
  /* his hands, in pixels from the spot he stands on, and how far to our side */
  cut.rh = at(J.arms[1].hand); cut.lh = at(J.arms[-1].hand);
  return cut;
}
/* the head: a skull, his hair on it, and a face if he is somebody */
function head(K, J, V, limb, ball, over, s, cs, sn, R){
  var S = K.S, r = S.head, H = J.head, hair = K.hair, f = function(k, up, rt){ return [H[0] + (rt || 0), H[1] + (up || 0), H[2] + k]; };
  limb([J.neck[0], J.neck[1] - 1.5, J.neck[2]], [H[0], H[1] - r * 0.4, H[2] - 0.5], 3.1, 3, R.skin, 14, false, 0.5);
  var bald = hair === 'bald' || K.faceless, h0 = R.hair;
  /* which way his face is on the screen: fx across, fz toward us */
  var fx = sn, fz = -cs, band = K.gear.band;
  ball(H, r * 0.9, r * 1.06, function(ex, ey, ez){
    var toFace = ex * fx * 0.9 + ez * fz, line = hair === 'fade' ? -0.42 : -0.3;
    if (band && ey > -0.5 && ey < -0.16) return R.band;
    if (!bald) {
      if (ey < line) { if (toFace < 0.9 || ey < -0.62) return h0; }
      if (toFace < (hair === 'fade' ? -0.1 : 0.12) && ey < (hair === 'fade' ? 0.12 : 0.36)) return h0;
      if (hair === 'braids' && toFace < 0.1 && ey < 0.6) return h0;
    }
    if (K.beard === 'full' && ey > 0.36 && toFace > 0.05) return R.hair;
    if (K.beard === 'goatee' && ey > 0.52 && toFace > 0.6) return R.hair;
    return R.skin;
  }, 15);
  if (!bald) {
    if (hair === 'afro') ball(f(-0.6, r * 0.5), r * 1.34, r * 1.12, function(ex, ey, ez){ return ex * fx * 0.9 + ez * fz > 0.42 && ey > 0.18 ? -1 : h0; }, 15);
    else if (hair === 'curly' || hair === 'twists') { [-0.62, -0.2, 0.24, 0.64].forEach(function(q, i){ ball(f(i % 2 ? 1.4 : -1.4, r * (0.86 + (i % 2) * 0.12), q * r), r * 0.42, r * 0.44, h0, 15, 1); }); if (hair === 'twists') [-0.7, 0.7].forEach(function(q){ ball(f(-1.5, r * 0.3, q * r), r * 0.4, r * 0.5, h0, 15); }); }
    else if (hair === 'flattop') limb(f(-0.6, r * 0.6), f(-0.6, r * 1.3), r * 0.84, r * 0.8, h0, 15, true);
    else if (hair === 'bun') ball(f(-r * 0.8, r * 0.95), r * 0.46, r * 0.46, h0, 15);
    else if (hair === 'long') { limb(f(-r * 0.35, r * 0.3), f(-r * 0.62, -r * 1.25), r * 0.92, r * 0.72, function(t, nx, nz){ return fz > 0.3 && Math.abs(nx) < 0.6 ? -1 : h0; }, 15, false); }
    if (hair === 'braids') [-0.5, 0, 0.5].forEach(function(q){ limb(f(-r * 0.7, -r * 0.1, q * r), f(-r * 0.72, -r * 1.1, q * r), r * 0.25, r * 0.2, h0, 15); });
  }
  /* an ear on the side we see */
  if (cs > -0.9) [1, -1].forEach(function(sd){ if (sd * sn < -0.3) return; if (Math.abs(sn) > 0.9 && sd * sn < 0) return; ball([H[0] + sd * r * 0.86, H[1] - r * 0.12, H[2] - 0.2], r * 0.22, r * 0.3, R.skin, 15); });
  if (cs > 0.1 || K.faceless) return;
  /* the face: two eyes, a brow and a mouth, a pixel or two each */
  var ey = function(rt, up, k){ return V([H[0] + rt, H[1] + up, H[2] + k]); }, w1 = Math.max(1, Math.round(1.7 * s)), h1 = Math.max(1, Math.round(2.1 * s)), sidey = Math.abs(cs) < 0.1;
  [-1, 1].forEach(function(e){
    if (sidey && e * sn > 0) return;
    var v = sidey ? ey(0, 0.4, r * 0.72) : ey(e * r * 0.4, 0.4, r * 0.84);
    for (var a = 0; a < w1; a++) { for (var b = 0; b < h1; b++) over(v[0] + a - w1 / 2, v[1] + b, K.ink, 15); }
    if (s > 0.9) for (var c = -1; c <= w1; c++) over(v[0] + c - w1 / 2, v[1] - Math.max(2, 1.6 * s), K.line, 15);
  });
  var mo = sidey ? ey(0, -r * 0.5, r * 0.7) : ey(0, -r * 0.5, r * 0.88), mw = Math.max(2, Math.round((sidey ? 1.8 : 3) * s));
  for (var m = 0; m < mw; m++) over(mo[0] + m - mw / 2, mo[1], K.line, 15);
}
/* the number: on his back, and smaller sense of it on his chest */
function digits(K, J, V, over, s, cs, sn, front){
  var str = K.num.slice(0, 2), q = Math.max(1, Math.round(1.42 * s)), dw = str.length * 3 * q + (str.length - 1) * Math.max(1, Math.round(q * 0.7)), skew = Math.abs(cs) < 0.9;
  var at = 0.6, c = V([J.hip[0] + J.up[0] * J.TL * at, J.hip[1] + J.up[1] * J.TL * at, J.hip[2] + J.up[2] * J.TL * at]);
  var qx = q; if (skew) { qx = Math.max(1, q - 1); dw = str.length * 3 * qx + (str.length - 1) * Math.max(1, Math.round(qx * 0.7)); }
  /* a three quarter back carries it round toward the side we see */
  var off = skew ? (front ? 1 : -1) * sn * 3 * s : 0, x0 = Math.round(c[0] + off - dw / 2), y0 = Math.round(c[1] - 2.5 * q), col = K.R.num;
  if (q === 1 && s < 0.5) { for (var a = 0; a < Math.max(2, Math.round(6 * s)); a++) for (var b = 0; b < Math.max(2, Math.round(6 * s)); b++) if ((a + b) % 2 === 0 || b === 0) over(x0 + a, y0 + b, col, 11); return; }
  for (var i = 0; i < str.length; i++) { var g = DIG[str[i]]; if (!g) continue;
    for (var y = 0; y < 5; y++) for (var x = 0; x < 3; x++) if (g[y] & (4 >> x)) for (var yy = 0; yy < q; yy++) for (var xx = 0; xx < qx; xx++) over(x0 + x * qx + xx, y0 + y * q + yy, col, 11);
    x0 += 3 * qx + Math.max(1, Math.round(qx * 0.7)); }
}
/* cut to the man, so a blit costs what he covers */
function trimmed(d, w, x0, x1, y0, y1, ax, ay){
  x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(w - 1, x1); y1 = Math.min(d.length / w - 1, y1);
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

var api = { API_VERSION: 1, apart: apart, ALIKE: ALIKE, kit: kit, paint: paint, hand: hand, poseOf: poseOf, has: function(n){ return !!POSES[n]; }, POSES: POSES, STYLES: STYLES, MAX_COLORS: MAX_COLORS, tones: tones, pack: pack, paints: function(){ return PAINTS; } };
if (typeof window !== 'undefined') window.RTF_COURTMAN = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
