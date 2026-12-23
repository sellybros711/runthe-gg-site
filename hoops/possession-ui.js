/* Run The Floor: one possession, played. The picture, the controls and the flow.
 *
 * THE OWNER'S CALL (2026-11-30): an offensive moment is a possession you play.
 * A stick to move and dribble, buttons to pass and shoot, the clock running.
 * possession.js is the simulation (no DOM, sixty ticks a second); this file
 * draws it, reads the thumbs and the keys, and hands what happened to the
 * engine the way a one-press moment always did:
 *
 *   P.answerOf(card, st) -> { i, extra }  then  C.choose(L, i, extra)
 *
 * The engine rolls the shot. What the court shows after is what it said: the
 * ball goes in when res.made says so, and the text is res.text.
 *
 * THE WHOLE HALF COURT IS ON THE SCREEN. The camera sits behind half court,
 * three quarters up, the rim at the top: up on the stick is toward the rim. The
 * floor is fitted into what the controls leave, so nothing on it ever sits
 * under a thumb. Every man is baller.js's rig traced at a whole number of
 * device pixels a cell (R), so the men are as sharp as the cutscenes.
 *
 * ONLY THE INVENTED HAVE FACES. You, and an invented teammate, are drawn as
 * yourselves. Anybody on a real roster, and every defender, is the faceless
 * rig in his club's kit.
 *
 * THE CONTROLS. A phone: a thumb stick bottom left that follows the thumb,
 * with a dead zone; Shoot, Pass and Move bottom right. Shoot is held and let
 * go: the same hold meter as court.js (holdTouch, zoneFor, HOLD_C), its touch
 * is the release and a touch of 1 is a green. Pass goes to the teammate the
 * stick points at, or with the stick at rest the most open man with a safe
 * lane; the target and how safe the lane is are drawn before you let it go.
 * The dribble move reads the stick (sideways a crossover, into the man a
 * spin, at rest a hesitation). Sprint is held, and its button empties as the
 * legs go (st.stamina). Shoot held on the way to the rim is a gather: you keep
 * going and it is a layup or a dunk. Keys: WASD or the arrows, Space to shoot
 * (held), J or E to pass, Q and R the moves, Shift to sprint (held). A bare click on Shoot (a checker's element.click()) is a press and
 * an instant release, the court.js rule, so every walker that clicks .ct-go
 * still finishes a possession.
 *
 * NOTHING OPENS BY ITSELF. A possession plays from a card's Play it button,
 * or from the practice address (#play=buzzer, post, poster or clutch), which
 * nothing links to. A practice is played on a throwaway copy of the life and
 * saves nothing.
 *
 * Reduced motion still plays: it is a game. It drops the pops, the pulse and
 * the bob, and gives the shot meter more time.
 *
 * window.RTF_POSS_UI: API_VERSION, ok(), play(host, o), warm(o), practice(kind),
 * live() (for the checks: the state on screen), PRACTICE.
 */
(function(){
'use strict';
var B = window.RTF_BALLER, P = window.RTF_POSSESSION;
if (!B || !P || typeof document === 'undefined') return;
var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
var esc = window.RTF_UTIL ? window.RTF_UTIL.esc : function(s){ return String(s == null ? '' : s); };
var SND = function(){ return window.RTF_SOUND || { cue: function(){}, crowd: function(){}, bed: function(){}, hold: function(){} }; };
var clamp = function(v, a, b){ return Math.max(a, Math.min(b, v)); };
var hyp = Math.hypot;

/* The hold meter is court.js's: the same curve, the same green. */
var HOLD_C = 0.78;
function holdTouch(pos, zone){ var CT = window.RTF_COURT; return CT && CT.holdTouch ? CT.holdTouch(pos, zone) : (pos >= 1 ? -1 : 1 - Math.min(2, Math.abs(pos - HOLD_C) / Math.max(0.01, zone))); }
function zoneFor(r){ var CT = window.RTF_COURT; return CT && CT.zoneFor ? CT.zoneFor(r) : clamp(0.035 + (r - 30) * 0.0012, 0.035, 0.115); }
function holdPos(u){ return u <= 0 ? 0 : u >= 1 ? 1 : Math.pow(u, 1.3); }
function rgb(h){ h = String(h || '#000').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function hex(c){ return '#' + c.map(function(v){ v = clamp(Math.round(v), 0, 255); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
function mix(a, b, t){ var x = rgb(a), y = rgb(b); return hex(x.map(function(v, i){ return v + (y[i] - v) * t; })); }

// ─── the look ───────────────────────────────────────────────────────────────

var CSS = [
'.ps{position:absolute;inset:0;z-index:30;overflow:hidden;background:#05070d;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;color:#fff;}',
'.ps.sc-court{top:0;}',
'.ps canvas.ps-cv{position:absolute;left:0;top:0;image-rendering:pixelated;image-rendering:crisp-edges;}',
'.ps-hud{position:absolute;left:0;right:0;top:0;height:50px;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 10px;padding-top:env(safe-area-inset-top,0px);background:#05070d;box-shadow:0 3px 0 0 #0b0e1a;font-family:var(--pixel,"Press Start 2P",monospace);}',
'.ps-bug{display:flex;align-items:stretch;font-size:9px;line-height:1;box-shadow:0 0 0 2px #2d3a66;}',
'.ps-bug span{display:flex;align-items:center;padding:7px 7px;}',
'.ps-bug .tm{background:var(--c1);color:var(--ink1);}.ps-bug .op{background:var(--oc);color:var(--ink2);}',
'.ps-bug .cx{background:#0b0e1a;color:#ffd166;}',
'.ps-tag{flex:1 1 auto;min-width:0;font-size:8px;line-height:1.4;color:#9aa6cf;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
'.ps-clk{display:flex;flex-direction:column;align-items:flex-end;gap:3px;}',
'.ps-clk b{font-size:16px;font-weight:400;color:#ffd166;min-width:4ch;text-align:right;}',
'.ps-clk small{font-size:7px;color:#7f8bb3;text-transform:uppercase;}',
'.ps-clk.hot b{color:#ff4b4b;}',
'@media (prefers-reduced-motion:no-preference){.ps-clk.hot b{animation:psHot .5s steps(1) infinite;}}',
'@keyframes psHot{50%{color:#ffd166}}',
'.ps-call{position:absolute;left:0;right:0;bottom:calc(var(--padh,190px) + 10px);z-index:4;padding:9px 12px;text-align:center;pointer-events:none;font-family:var(--display,Impact);font-size:clamp(22px,7vw,44px);letter-spacing:.03em;text-transform:uppercase;color:#fff;text-shadow:2px 2px 0 #05070d;background:linear-gradient(90deg,rgba(5,7,13,0),rgba(5,7,13,.8) 18%,rgba(5,7,13,.8) 82%,rgba(5,7,13,0));}',
'.ps-call:empty{display:none;}',
'.ps-call.g{color:#ffd166;}.ps-call.b{color:#ff8a7a;}',
'@media (prefers-reduced-motion:no-preference){.ps-call{animation:psCall .3s cubic-bezier(.2,.8,.2,1) both;}}',
'@keyframes psCall{0%{transform:translateX(-12%);opacity:0}100%{transform:none;opacity:1}}',
'.ps-fbk{position:absolute;left:50%;bottom:calc(var(--padh,190px) + 70px);z-index:4;transform:translateX(-50%);padding:7px 10px;background:rgba(5,7,13,.85);box-shadow:0 0 0 2px #05070d;white-space:nowrap;font-family:var(--pixel,"Press Start 2P",monospace);font-size:12px;text-transform:uppercase;pointer-events:none;}',
'.ps-fbk[hidden]{display:none;}',
'.ps-fbk.p{color:#ffd166;box-shadow:0 0 0 2px #ffd166;}.ps-fbk.g{color:#8ff0c2;}.ps-fbk.b{color:#ff8a7a;}',
/* the release: the word comes up off the shooter, not out of a box */
'.ps-fbk.rise{bottom:auto;transform:translate(-50%,-100%);}',
'@media (prefers-reduced-motion:no-preference){.ps-fbk.rise{animation:psRise .9s cubic-bezier(.2,.8,.2,1) both;}}',
'@keyframes psRise{0%{transform:translate(-50%,-70%);opacity:0}12%{opacity:1}80%{opacity:1}100%{transform:translate(-50%,-100%) translateY(-36px);opacity:0}}',
'.ps-pad{position:absolute;left:0;right:0;bottom:0;z-index:5;height:var(--padh,190px);}',
'.ps-pad[hidden]{display:none;}',
'.ps-zone{position:absolute;left:0;bottom:0;top:0;width:44%;touch-action:none;}',
'.ps-base{position:absolute;width:112px;height:112px;margin:-56px 0 0 -56px;border-radius:50%;background:rgba(11,14,26,.55);box-shadow:inset 0 0 0 3px rgba(205,214,244,.28);pointer-events:none;}',
'.ps-knob{position:absolute;left:50%;top:50%;width:50px;height:50px;margin:-25px 0 0 -25px;border-radius:50%;background:#cdd6f4;box-shadow:inset 0 -4px 0 0 #7f8bb3,0 0 0 3px #05070d;}',
'.ps-zone.on .ps-base{background:rgba(11,14,26,.7);box-shadow:inset 0 0 0 3px rgba(255,209,102,.6);}',
'.ps-btns{position:absolute;right:0;bottom:0;top:0;width:48%;pointer-events:none;}',
'.ps-b{position:absolute;pointer-events:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;border:0;border-radius:50%;color:#05070d;font-family:var(--pixel,"Press Start 2P",monospace);font-size:9px;text-transform:uppercase;touch-action:none;-webkit-tap-highlight-color:transparent;box-shadow:inset 0 -5px 0 0 rgba(0,0,0,.28),0 0 0 3px #05070d;}',
'.ps-b small{font-size:7px;opacity:.7;}',
'.ps-b.dn{transform:translateY(2px);box-shadow:inset 0 -2px 0 0 rgba(0,0,0,.28),0 0 0 3px #05070d;}',
'.ps-b.off{opacity:.45;}',
'.ps-shoot{right:max(14px,env(safe-area-inset-right,0px));bottom:calc(20px + env(safe-area-inset-bottom,0px));width:88px;height:88px;background:#ffd166;font-size:10px;}',
'.ps-pass{right:118px;bottom:calc(30px + env(safe-area-inset-bottom,0px));width:66px;height:66px;background:#8ff0c2;}',
'.ps-mv{width:60px;height:60px;background:#cdd6f4;font-size:8px;line-height:1.25;text-align:center;}',
'.ps-mv span{position:relative;z-index:1;}',
'.ps-mv0{right:120px;bottom:calc(112px + env(safe-area-inset-bottom,0px));}',
'.ps-mv1{right:34px;bottom:calc(124px + env(safe-area-inset-bottom,0px));}',
'.ps-mv2{right:192px;bottom:calc(46px + env(safe-area-inset-bottom,0px));width:52px;height:52px;background:#ff9f6b;font-size:7px;}',
/* the cooldown: the face fills back up as the move comes back */
'.ps-mv:before{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(rgba(5,7,13,.62) calc(var(--cd,0) * 360deg),transparent 0);pointer-events:none;}',
'.ps-mv.cd{color:rgba(5,7,13,.55);}',
'.ps-keys{position:absolute;left:50%;bottom:calc(10px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);font-family:var(--pixel,"Press Start 2P",monospace);font-size:8px;line-height:1.6;color:#7f8bb3;text-align:center;white-space:nowrap;pointer-events:none;}',
'.ps.desk .ps-b{width:62px;height:62px;}',
'.ps.desk .ps-shoot{width:74px;height:74px;bottom:18px;}',
'.ps.desk .ps-pass{right:100px;bottom:22px;}',
'.ps.desk .ps-mv{width:54px;height:54px;}',
'.ps.desk .ps-mv0{right:104px;bottom:96px;}','.ps.desk .ps-mv1{right:28px;bottom:102px;}','.ps.desk .ps-mv2{right:176px;bottom:26px;width:48px;height:48px;}',
'.ps.desk .ps-base{width:92px;height:92px;margin:-46px 0 0 -46px;}',
'.ps-end{position:absolute;left:0;right:0;bottom:0;z-index:6;padding:14px 16px calc(16px + env(safe-area-inset-bottom,0px));background:var(--k-panel,#111629);box-shadow:0 -3px 0 0 var(--oc2,#f0782d),0 -6px 0 0 #05070d;}',
'.ps-end[hidden]{display:none;}',
'@media (prefers-reduced-motion:no-preference){.ps-end{animation:psUp .25s ease-out both;}}',
'@keyframes psUp{0%{transform:translateY(24px);opacity:0}100%{transform:none;opacity:1}}',
'.ps-end .eye{font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:#ffd166;font-weight:900;margin:0 0 4px;}',
'.ps-end .eye.b{color:#ff8a7a;}',
'.ps-end p{margin:0 0 12px;font-size:15px;line-height:1.45;color:rgba(255,255,255,.88);}',
'.ps-end .row{display:flex;gap:8px;}',
'.ps-end button{flex:1 1 0;min-height:50px;border:0;border-radius:0;font-weight:800;font-size:15px;color:#05070d;background:#ffd166;box-shadow:0 -2px 0 0 #c99a2e,0 2px 0 0 #c99a2e,-2px 0 0 0 #c99a2e,2px 0 0 0 #c99a2e;}',
'.ps-end button.sec{background:var(--k-panel-2,#18203a);color:#fff;box-shadow:0 -2px 0 0 #202a4a,0 2px 0 0 #202a4a,-2px 0 0 0 #202a4a,2px 0 0 0 #202a4a;}',
'.ps-end button[hidden]{display:none;}',
'@media (min-width:760px){.ps-end{max-width:720px;margin:0 auto;}}',
/* the card that puts a possession to you, inside a scene's caption */
'.sc-ch.ps-ask{flex-direction:row;}',
'.sc-ch.ps-ask button{flex:1 1 0;}',
'.sc-ch.ps-ask button.ps-go{background:#ffd166;color:#05070d;box-shadow:0 -2px 0 0 #c99a2e,0 2px 0 0 #c99a2e,-2px 0 0 0 #c99a2e,2px 0 0 0 #c99a2e;}',
'.sc-ch.ps-ask button.ps-go small{color:rgba(5,7,13,.7);}',
'.ps-how{margin:-4px 0 10px;font-size:12.5px;color:rgba(255,255,255,.6);}',
].join('');
function cssOnce(){
  if (document.getElementById('ps-css')) return;
  var s = document.createElement('style'); s.id = 'ps-css'; s.textContent = CSS; document.head.appendChild(s);
}

// ─── the men, traced ────────────────────────────────────────────────────────

/* Offense is seen from behind (it faces the rim, which is up the screen) and
   the defense from the front, as a broadcast camera behind half court sees a
   possession. A man is mirrored to face the way he moves. */
var OFF_YAW = 150, DEF_YAW = 30;
var FINE = {}, ASKED = {}, COARSE = {}, NFINE = 0;
/* A kit: the look and how it is dressed. Real men on one side share a kit,
   so ten men are four traces, not ten. */
function kit(id, look, o){
  var oo = { c1: o.c1, c2: o.c2, num: o.num, age: o.age, dress: o.dress, faceless: !!o.faceless, yaw: o.yaw, cwear: o.faceless ? null : o.cwear || null };
  return { key: id + '|' + JSON.stringify([look, oo]), look: look, o: oo, build: look };
}
function paintOpts(k, pose, res){ var o = {}; for (var x in k.o) o[x] = k.o[x]; o.pose = pose; if (res) o.res = res; return o; }
/* The fine trace when the worker has handed it back, else the coarse stand-in
   drawn R times bigger, else nothing yet.

   THE STAND-INS ARE PAINTED BY THE WORKERS TOO (2026-12-23). They were
   painted here, on the main thread, up to three in a frame of the live play,
   and each one is 45ms on a slow phone: up to thirty of them ran a possession
   at a few frames a second. Now one is asked for at the front of the queue,
   and the man holds the frame he was in until it is back (drawMan), which is a
   frame or two on a phone that keeps up. `now` paints it here all the same:
   for a man with no frame to hold yet, so nobody is ever left out, and for a
   page with no workers. */
var CASK = {}, NSYNC = 0;
function paintStandIn(k, pose, key){
  NSYNC++;
  try { COARSE[key] = B.gridCanvas(B._gridData(B.paint(k.look, paintOpts(k, pose)))); } catch (e) { return false; }
  return true;
}
function askStandIn(k, pose, key, first){
  if (COARSE[key] || !B.paintAsync || CASK[key] === 'no') return;
  /* asked for early and drawn now: it moves to the front */
  if (CASK[key]) { if (first !== true || CASK[key].first || !B.paintDrop || !B.paintDrop(CASK[key].j)) return; }
  var ask = CASK[key] = { first: first === true, j: null };
  ask.j = B.paintAsync(k.look, paintOpts(k, pose), function(img){
    if (!img) { CASK[key] = 'no'; return; }
    delete CASK[key]; COARSE[key] = B.gridCanvas(img);
  }, first);
}
function askSharp(k, pose, R, fk){
  if (!(R > 1 && B.paintAsync) || ASKED[fk]) return;
  ASKED[fk] = 1;
  B.paintAsync(k.look, paintOpts(k, pose, R), function(img){ if (!img) return; if (++NFINE > 500) { FINE = {}; ASKED = {}; NFINE = 0; } FINE[fk] = B.gridCanvas(img); }, false);
}
function sprite(k, pose, R, now){
  var key = k.key + '|' + pose, fk = key + '|' + R;
  if (FINE[fk]) return { cv: FINE[fk], s: 1 };
  askSharp(k, pose, R, fk);
  if (!COARSE[key]) {
    askStandIn(k, pose, key, true);
    if (!COARSE[key] && (now || !B.paintAsync || CASK[key] === 'no')) paintStandIn(k, pose, key);
  }
  return COARSE[key] ? { cv: COARSE[key], s: R } : null;
}
/* Ahead of time: every stand-in first (small, a ninth of a fine trace on a
   phone), then the fine ones behind them. Nothing is painted here. */
function warmKit(k, poses, R){
  poses.forEach(function(p){
    var key = k.key + '|' + p, fk = key + '|' + R;
    if (FINE[fk]) return;
    askStandIn(k, p, key, 2);
    askSharp(k, p, R, fk);
  });
}
var ME_POSES = ['block1', 'dribble0', 'dribble1', 'dribble2', 'dribble3', 'walk0', 'walk1', 'walk2', 'walk3', 'stand', 'shot0', 'shot1', 'shot2', 'shot3', 'shot4', 'cheer0', 'cheer1', 'sad0', 'dunk2', 'dunk3', 'dunk4'];
var MATE_POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'ball', 'shot1', 'shot2', 'shot3', 'shot4', 'cheer0'];
/* their five with the ball, when you are the one defending */
var OPP_POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'dribble0', 'dribble1', 'dribble2', 'dribble3', 'ball', 'shot0', 'shot1', 'shot2', 'shot3', 'shot4', 'cheer0', 'sad0'];
var DEF_POSES = ['block0', 'walk0', 'walk1', 'walk2', 'walk3', 'stand', 'block1', 'block2', 'sad2', 'sad0', 'cheer0'];

/* THE FIT. Device pixels throughout: a cell is R whole device pixels, the
   floor is S device pixels a foot across and S*F deep (the camera looks down
   about 37 degrees), and a man stands V = 8.8 cells a foot tall, so the rig's
   64 cells are a 6'7" man. R is the most the screen can give while the men
   stay in proportion to the floor. */
var F = 0.6, CELL_FT = 8.8, PAD_PHONE = 196, PAD_DESK = 112, HUD = 50;
function isDesk(w){ return w >= 760 && !(window.matchMedia && window.matchMedia('(pointer:coarse)').matches); }
function layout(w, h, dpr){
  var desk = isDesk(w), pad = desk ? PAD_DESK : PAD_PHONE;
  var dw = Math.max(1, Math.round(w * dpr)), dh = Math.max(1, Math.round(h * dpr));
  var top = Math.round((HUD + 4) * dpr), bot = Math.round(pad * dpr);
  var aw = dw - Math.round(16 * dpr), ah = Math.max(60, dh - top - bot);
  var R = 1, S = 1, F0 = 0.6;
  for (var r = 4; r >= 1; r--) {
    var V = CELL_FT * r, s = Math.min(aw / 53, (ah - 13.4 * V) / (48 * F0));
    if (s >= r * 7 || r === 1) { R = r; S = Math.max(2, s); break; }
  }
  /* A tall phone has rows to spare once the width has set the scale: the
     camera looks further down and the floor gets them, rather than the dark. */
  var V2 = CELL_FT * R, Fk = clamp((ah - 13.4 * V2) / (48 * S), F0, 0.86);
  var up = 13.4 * V2 - 4 * Fk * S, contentH = up + 48 * Fk * S;
  return { dw: dw, dh: dh, dpr: dpr, R: R, S: S, V: V2, F: Fk, ox: Math.round(dw / 2), oy: Math.round(top + Math.max(0, (ah - contentH) / 2) + up), pad: pad, desk: desk, top: top, bot: dh - bot };
}

// ─── the floor and the arena around it ──────────────────────────────────────

/* THE POSSESSION FILLS THE SCREEN. Painted once a size, a cell at a time on
   the same R grid as the men, into one offscreen canvas: a frame costs one
   drawImage, the same as before. On the floor: boards running up it, the lane
   in the home colour, the lines and the apron. Around it, the arena: an LED
   board at the edge of the apron, the scorer's table on the near side, both
   benches in their clubs' colours (beside the table on a phone, along the
   sidelines on a desk, where there is room), and tiers of stands in the home
   colours, each tier a step darker, falling to navy and never to black.

   THE LIGHT IS PAINTED, NOT COMPUTED: a warm pool on the half court that
   fades to the baselines and spills into the stands, in banded steps with a
   4x4 Bayer dither between them, per cell, done once here instead of every
   frame. Nobody is drawn on the
   benches or in the stands: the crowd is pixels, never a figure. */
var FLOORS = {};
var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/* an integer hash for a cell, cheap enough for every cell of a screen */
function ih(a, b){ var h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; }
/* a light level banded into n steps, dithered between steps on the cell grid */
function band(v, n, cx, cy){ return Math.min(n, Math.floor(clamp(v, 0, 1) * n + BAYER[(cy & 3) * 4 + (cx & 3)] / 16)) / n; }
var FLOOR_MS = 0, FLOOR_N = 0, FLOORJOB = null;
/* THE FLOOR IS PAINTED WHILE THE CARD IS READ (2026-12-23). It is every cell
   of the screen, 0.4 seconds on a slow phone, and it was painted on the press
   of Play it. Now warm() starts it when the card goes up and works at it only
   in the time a frame has left over, a few rows at a go. The press paints what
   is left, if anything is, so the floor is there from the first frame. */
function floorKey(Ly, c1, c2, mine, theirs){ return [Ly.dw, Ly.dh, Ly.R, Ly.S, Ly.F, Ly.ox, Ly.oy, c1, c2, mine, theirs].join('|'); }
function floorCanvas(Ly, c1, c2, mine, theirs){
  var key = floorKey(Ly, c1, c2, mine, theirs);
  if (FLOORS[key]) return FLOORS[key];
  if (!FLOORJOB || FLOORJOB.key !== key) FLOORJOB = floorPainter(key, Ly, c1, c2, mine, theirs);
  var t0 = window.performance ? performance.now() : 0, big = FLOORJOB.step(1e9);
  if (t0) FLOOR_MS = Math.round(performance.now() - t0);
  return big;
}
function warmFloor(Ly, c1, c2, mine, theirs){
  var key = floorKey(Ly, c1, c2, mine, theirs), ric = window.requestIdleCallback;
  if (FLOORS[key] || !ric || LIVE) return;
  if (!FLOORJOB || FLOORJOB.key !== key) FLOORJOB = floorPainter(key, Ly, c1, c2, mine, theirs);
  var job = FLOORJOB;
  if (job.warming) return;
  job.warming = true;
  ric(function go(dl){
    if (FLOORJOB !== job) return;
    var left = dl.timeRemaining();
    if (left < 2 || !job.step(Math.min(8, left - 1))) ric(go);
  });
}
function floorPainter(key, Ly, c1, c2, mine, theirs){
  var F = Ly.F;
  /* Math.hypot is slow in a loop over every cell of a screen */
  var sq = function(a, b){ return Math.sqrt(a * a + b * b); };
  var R = Ly.R, cw = Math.ceil(Ly.dw / R), ch = Math.ceil(Ly.dh / R);
  var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  var c = cv.getContext('2d'), img = c.createImageData(cw, ch), d = img.data;
  var wood = B.ramp('#c48a52'), paint = B.ramp(mix(c1, '#c48a52', 0.35)), apron = B.ramp(mix(c1, '#1a1f33', 0.55)), ink = rgb('#f2ead6');
  var RIM = P.RIM, S = Ly.S, SF = S * F;
  var W = 25, A = 3.2, EDGE = W + A, TOP = -4.5, NEAR = 50;
  /* the arena's colours, as numbers, once */
  var hr = function(r){ return r.map(rgb); };
  var home = hr(B.ramp(c1)), ours = hr(B.ramp(mine || c1)), away = hr(B.ramp(theirs || '#3a4566')), trim = hr(B.ramp(c2 || '#ffffff'));
  var NAVY = rgb('#161a2a'), DEEP = rgb('#121624'), seat = rgb(mix(c1, '#2a3150', 0.55)), back = rgb(mix(c1, '#1b2036', 0.72)), riser = rgb('#20263c'), apr0 = rgb(apron[0]);
  /* the strip of floor between the apron and the stands, a shade under the apron */
  var strip = rgb(apron[1]), strip0 = rgb(apron[0]);
  var tableTop = hr(B.ramp('#b9b2a2')), screen = rgb('#1b2036'), towel = rgb('#e9ecf2');
  var SHIRT = [home[2], home[3], home[2], home[1], home[2], trim[2], trim[3], rgb('#e9ecf2'), rgb('#3a4566'), rgb('#7f8bb3')];
  var HEAD = B.SKINS ? B.SKINS.map(rgb) : [rgb('#c88c60'), rgb('#8b5735'), rgb('#efc39f'), rgb('#6c4027')];
  HEAD.push(rgb('#1b1714'), rgb('#3b2618'));
  /* the crowd is quieter than the floor: every colour in it is pulled toward the seats */
  var soft = function(cs, t){ return cs.map(function(q){ return [q[0] + (seat[0] - q[0]) * t, q[1] + (seat[1] - q[1]) * t, q[2] + (seat[2] - q[2]) * t]; }); };
  SHIRT = soft(SHIRT, 0.4); HEAD = soft(HEAD, 0.18);
  var trimS = soft([trim[2]], 0.3)[0];
  /* where the benches go: along the sidelines when the screen has the feet
     for them beside the floor (a desk), else either side of the table */
  var sideFt = Ly.dw / 2 / S - EDGE, sideBench = sideFt >= 7;
  /* the floor's own grain, the same hashes as ever, looked up once each */
  var HJ = {}, HK = {}, WOOD = [rgb(wood[3]), rgb(wood[2])], PNT = [rgb(paint[3]), rgb(paint[2])], APR = [rgb(apron[3]), rgb(apron[2])];
  var put = function(i, r, g, b){ d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; };
  var lw = 0.62 * R / S, lh = 0.62 * R / SF, LK = 0.62 * R;
  function circ(x, y, ox, oy, r){ var dx = x - ox, dy = y - oy, dd = sq(dx, dy) || 1; return Math.abs(dd - r) * sq(dx / dd * S, dy / dd * SF) < LK; }
  /* a chair, `u` along the bench (0..1 inside one seat) and `v` out from the
     floor (0 the seat's front, 1 its back): the seat, its back in the kit and
     now and then a towel */
  function chair(u, v, ramp, n){
    var lu = u - Math.floor(u);
    if (lu < 0.16 || lu > 0.84 || v < 0 || v > 1) return lu > 0.1 && lu < 0.9 && v > 1 && v < 1.18 ? strip0 : strip;
    if (v > 0.7) return v > 0.9 ? ramp[4] : ramp[2];
    if (ih(n, 77) % 3 === 0 && lu > 0.32 && lu < 0.68 && v > 0.2 && v < 0.6) return towel;
    return v < 0.1 ? ramp[0] : ramp[1];
  }
  /* the crowd: a person is two cells of head over three of shirt, four wide,
     in rows of five cells, the rows offset; an empty seat shows the seat */
  function crowd(cx, cy){
    var row = (cy / 5) | 0, sx = cx + (row & 1) * 2, col = (sx / 5) | 0, u = sx - col * 5, v = cy - row * 5;
    var h = ih(row, col);
    if (u === 4) return back;
    if (h % 100 >= 84) return v < 2 ? back : seat;
    if (v < 2) return u === 0 || u === 3 ? (v === 0 ? back : seat) : HEAD[(h >>> 8) % HEAD.length];
    return SHIRT[(h >>> 12) % SHIRT.length];
  }
  function row(cy){ for (var cx = 0; cx < cw; cx++) {
    var i = (cy * cw + cx) * 4, px = cx * R + R / 2, py = cy * R + R / 2;
    var x = (px - Ly.ox) / S, y = (py - Ly.oy) / SF;
    /* the pool of light, 1 under the middle of the half court */
    var pool = 1 - Math.min(1.4, sq(x / 34, (y - 22) / 30)) / 1.4;
    if (y < TOP || y > NEAR || Math.abs(x) > EDGE + 0.01) {
      /* how far out, in feet, from the ring the stands start at: the near
         side and (with benches) the sidelines keep a strip of floor first */
      var gx = Math.abs(x) - EDGE, gt = TOP - y, gn = y - NEAR;
      var eS = gx - (sideBench ? 4.1 : 0), eN = gn - 4.5, gap = Math.max(eS, gt, eN);
      var reg = gap === eS ? 's' : gap === gt ? 'f' : 'n';
      var col = strip, lit = 0.9;
      if (gap < 0) {
        /* the strip: the scorer's table, and the benches in the clubs' colours */
        if (reg === 'n' && Math.abs(x) < 9.5 && gn > 0.6 && gn < 4.2) {
          var tu = (x + 9.5) % 3.2;
          col = gn < 1.6 ? (tu > 0.7 && tu < 2.1 && gn > 0.75 && gn < 1.4 ? screen : tableTop[gn < 0.8 ? 4 : 3])
            : gn < 1.9 || gn > 3.9 ? trim[3] : ((cx & 1) === 0 && (cy & 1) === 0) ? home[4] : gn > 2.6 && gn < 3.2 ? home[3] : home[2];
          lit = 1;
        } else if (reg === 'n' && !sideBench && Math.abs(x) >= 11 && gn > 0.8 && gn < 4) {
          var hb = x < 0;
          col = chair((Math.abs(x) - 11) / 2.4, (gn - 1) / 2.4, hb ? ours : away, ((Math.abs(x) - 11) / 2.4 | 0) + (hb ? 0 : 50));
        } else if (reg === 's' && sideBench && y > 18 && y < 46 && gx > 0.5 && gx < 3.6) {
          var lb = x < 0;
          col = chair((y - 18) / 2.4, (gx - 0.8) / 2.2, lb ? ours : away, ((y - 18) / 2.4 | 0) + (lb ? 0 : 50));
        }
      } else if (gap < 1.3) {
        /* the LED board in front of the stands, in the home colour */
        var fu = gap / 1.3;
        col = fu < 0.18 || fu > 0.86 ? home[0] : (cx & 1) === 0 && (cy & 1) === 0 && ih((reg === 's' ? cy : cx) >> 3, 5) % 3 ? home[4] : fu > 0.35 && fu < 0.6 ? home[3] : home[2];
      } else {
        /* the stands: tiers four and a half feet deep, each a step darker, a
           lit rail on every riser and a ribbon board in the home colour on every fourth */
        var tf = (gap - 1.5) / 4.5, tier = tf | 0, fr = tf - tier;
        if (gap < 1.5) col = riser;
        else if (fr < 0.1 && tier > 0) col = fr < 0.035 ? trimS : tier % 4 === 3 ? ((cx & 1) ? home[2] : home[3]) : riser;
        else col = crowd(cx, cy);
        lit = Math.max(0.3, 0.92 - tier * 0.13);
      }
      /* the spill of the pool, banded and dithered, then the fall to navy. A
         black club (its LED trim, its seats) bottoms out at a deep navy too:
         nothing around the floor is ever the frame's black. */
      var k = lit * (0.42 + 0.66 * band(pool * 1.3, 6, cx, cy));
      put(i, Math.max(DEEP[0], NAVY[0] + (col[0] - NAVY[0]) * k), Math.max(DEEP[1], NAVY[1] + (col[1] - NAVY[1]) * k), Math.max(DEEP[2], NAVY[2] + (col[2] - NAVY[2]) * k));
      continue;
    }
    var out = y < 0 || Math.abs(x) > W || y > 47;
    var bnd = Math.floor((x + 40) / 0.75), inb = ((x + 40) / 0.75) - bnd;
    var hj = HJ[bnd]; if (hj == null) hj = HJ[bnd] = B.hash(bnd * 31) % 37;
    var seam = inb * 0.75 * S < R, joint = ((y + hj) % 11 + 11) % 11 < R / SF;
    var inLane = Math.abs(x) < 8 && y >= 0 && y < 19;
    var base = out ? apron : inLane ? paint : wood;
    var hrow = HK[bnd] || (HK[bnd] = []), yb = Math.floor((y + 50) / 6), hv = hrow[yb]; if (hv == null) hv = hrow[yb] = B.hash(bnd * 977 + yb) % 4;
    var lite = base === apron ? APR[0] : base === paint ? PNT[0] : WOOD[0], mid = base === apron ? APR[1] : base === paint ? PNT[1] : WOOD[1], k0 = hv * 0.09 + (seam || joint ? 0.45 : 0);
    var r0 = lite[0] + (mid[0] - lite[0]) * k0, g1 = lite[1] + (mid[1] - lite[1]) * k0, b2 = lite[2] + (mid[2] - lite[2]) * k0;
    /* the lines, a cell wide whichever way they run on screen */
    var line = false;
    if (Math.abs(y) < lh && Math.abs(x) <= W) line = true;                                   /* the baseline */
    else if (Math.abs(Math.abs(x) - W) < lw && y >= 0 && y <= 47) line = true;              /* the sidelines */
    else if (Math.abs(y - 47) < lh && Math.abs(x) <= W) line = true;                         /* half court */
    else if (Math.abs(Math.abs(x) - 8) < lw && y >= 0 && y <= 19) line = true;              /* the lane */
    else if (Math.abs(y - 19) < lh && Math.abs(x) <= 8) line = true;                         /* the free throw line */
    else if (y > 19 && circ(x, y, 0, 19, 6)) line = true;                                   /* the circle */
    else if (Math.abs(Math.abs(x) - 22) < lw && y >= 0 && y <= 14.2) line = true;           /* the corners */
    else if (y > 14.2 && circ(x, y, RIM.x, RIM.y, 23.75)) line = true;                      /* the arc */
    else if (y < 47 && y > 41 && circ(x, y, 0, 47, 6)) line = true;                         /* centre circle */
    else if (y > RIM.y && circ(x, y, RIM.x, RIM.y, 4)) line = true;                         /* restricted area */
    if (line && !out) { r0 += (ink[0] - r0) * 0.86; g1 += (ink[1] - g1) * 0.86; b2 += (ink[2] - b2) * 0.86; }
    /* the back of the floor is in shadow, and the pool lights the middle in steps */
    var sh = clamp(1 - (14 - y) / 60, 0.72, 1), lv = band(pool, 6, cx, cy), m = sh * (0.8 + 0.28 * lv);
    put(i, r0 * m + 10 * lv, g1 * m + 6 * lv, b2 * m);
  } }
  var at = 0;
  return { key: key, warming: false, at: function(){ return at / ch; },
    /* paint rows for up to `ms`, and hand back the floor once it is whole */
    step: function(ms){
      var t1 = Date.now() + ms;
      while (at < ch) { row(at++); if (at < ch && Date.now() >= t1) return null; }
      c.putImageData(img, 0, 0);
      var big = document.createElement('canvas'); big.width = Ly.dw; big.height = Ly.dh;
      var b = big.getContext('2d'); b.imageSmoothingEnabled = false; b.drawImage(cv, 0, 0, cw * R, ch * R);
      FLOORS = {}; FLOORS[key] = big; FLOORJOB = null;
      FLOOR_N++;
      return big;
    } };
}

// ─── a possession on the screen ─────────────────────────────────────────────

var LIVE = null;
var CALLS = {
  three: ['BANG!', 'FROM DEEP!', 'SPLASH!'], mid: ['GOT IT!', 'MONEY!', 'WET!'], rim: ['THROWS IT DOWN!', 'AND THE FINISH!', 'HAMMER!'],
  mate: ['FOUND HIM. BUCKET!', 'WHAT A PASS!', 'THE OPEN MAN. YES!'],
  miss: ['NO GOOD', 'OFF THE IRON', 'RIMS OUT'], mateMiss: ['GOOD LOOK. NO GOOD.', 'OFF THE RIM'],
  picked: ['PICKED OFF'], stripped: ['STRIPPED'], charge: ['CHARGE'], hook: ['HOOK SHOT. GOOD!', 'SKY HOOK!'], layup: ['LAYS IT IN!', 'OFF THE GLASS!', 'AND THE FINISH!'], floater: ['THE FLOATER. GOOD!', 'TEARDROP!'], out: ['OUT OF BOUNDS'], clock: ['OUT OF TIME'],
  /* on defense: the stop, the block, the pick, and the nights it goes the other way */
  dstop: ['LOCKED UP!', 'NO GOOD!', 'GREAT D!'], dscore: ['HE BURIES IT', 'HE GOT HIS SPOT'], dblock: ['PINNED!', 'GET THAT OUT!'], dlay: ['AND THE LAYUP'], dpick: ['PICKED OFF!', 'JUMPED IT!'],
  dbite: ['BACKDOOR'], dfoul: ['FOUL'], dlet: ['TWO FOR THEM'], ddouble: ['THE DOUBLE WORKS!'], dkick: ['THE OPEN MAN HITS'],
};
var MOVE_WORD = { cross: 'Crossover', spin: 'Spin move', hesi: 'Hesitation', stepback: 'Step back', drop: 'Drop step', fake: 'Pump fake' };
/* how open the shot was, said with the release */
function lookWord(op){ return op > 0.6 ? 'Wide open' : op > 0 ? 'Open' : op > -0.6 ? 'Contested' : 'Smothered'; }
var CTX_WORD = { buzzer: 'TIED', clutch: 'TIED', post: 'DOWN 1', poster: 'RUNOUT', stop: 'UP 1', steal: 'DEFENSE', block: 'CHASE' };
var KEYS = { w: [0, 1], arrowup: [0, 1], s: [0, -1], arrowdown: [0, -1], a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0] };

/* EVERYONE'S KIT FOR ONE POSSESSION, the same for the play and for the warm-up
   while its card is read. They were worked out twice, and the warm-up dressed
   an offense for every card: on a defensive one it traced men nobody drew. */
function kitsOf(o, DEFM){
  var me = o.me || {}, mk = { c1: me.c1 || o.c1, c2: me.c2 || o.c2, num: me.num, age: me.age, dress: me.dress, cwear: me.cwear };
  var dressed = function(yaw){ return Object.assign({}, mk, { yaw: yaw }); };
  var meKit = kit('me', B.normal(me.look), dressed(DEFM ? DEF_YAW : OFF_YAW));
  /* a big backing his man down has his back to the rim: seen from the front */
  var meBack = kit('meback', B.normal(me.look), dressed(DEF_YAW));
  var realMates = kit(DEFM ? 'matesd' : 'mates', B.normal(B.lookFor('rtf:mates')), { c1: o.c1, c2: o.c2, num: 0, faceless: true, yaw: DEFM ? DEF_YAW : OFF_YAW });
  /* two kits that read alike on the floor: the road team wears white, as
     it does in the league */
  var near = function(a, b){ var x = rgb(a), y = rgb(b); return hyp(x[0] - y[0], x[1] - y[1], x[2] - y[2]) < 120; };
  if (near(o.oc || '#3a4566', o.c1 || '#c8102e')) o = Object.assign({}, o, { oc2: o.oc || '#3a4566', oc: '#f2f2f0' });
  var defKit = kit(DEFM ? 'defo' : 'def', B.normal(B.lookFor('rtf:def')), { c1: o.oc || '#3a4566', c2: o.oc2 || '#c9ccd6', num: 0, faceless: true, yaw: DEFM ? OFF_YAW : DEF_YAW });
  var mates = [null];
  for (var mi = 0; mi < 4; mi++) {
    var md = (o.mates || [])[mi] || {}, sm = o.spec.mates[mi] || {};
    if (md.faceless || sm.real || !md.look) mates.push(realMates);
    else mates.push(kit((DEFM ? 'mated' : 'mate') + mi, B.normal(md.look), { c1: o.c1, c2: o.c2, num: md.num || 0, yaw: DEFM ? DEF_YAW : OFF_YAW }));
  }
  return { o: o, me: meKit, back: meBack, def: defKit, real: realMates, mates: mates };
}
function floorOf(o, Ly){ return [Ly, o.room1 || o.c1 || '#c8102e', o.c2 || '#ffffff', o.c1 || '#c8102e', o.oc || '#3a4566']; }
/* o: { spec, card, me {look,c1,c2,num,age,cwear,dress}, c1, c2 (your kit), oc,
   oc2 (theirs), room1 (the floor's colour), home, away (the bug), mates [{look,
   faceless,num}], tag, practice, resolve(answer) -> res, done(res), again() } */
function play(host, o){
  cssOnce();
  if (LIVE) LIVE.stop();
  var spec = o.spec, card = o.card, kind = spec.kind;
  /* YOUR MOVES ARE YOUR POSITION'S: the buttons are the ones possession.js
     gives this man (guards and wings cross and step back, bigs drop step and
     fake), in its order, on Q, R and Shift */
  var st = P.start(spec);
  var MV = (P.movesOf ? P.movesOf(st) : [{ id: 'cross', label: 'Cross' }, { id: 'burst', label: 'Sprint' }]).slice(0, 3);
  /* ON DEFENSE (possession.js, st.side) you are st.def[0]: the big button is
     Contest (Block on a chase), the other one Steal, and nothing is held */
  var DEFM = st.side === 'def', ME = DEFM ? 'def0' : 'off0';
  var SHOOT_WORD = DEFM ? (kind === 'block' ? 'Block' : 'Contest') : 'Shoot', PASS_WORD = DEFM ? 'Steal' : 'Pass';
  var MVKEY = DEFM ? (MV.length > 1 ? ['Q', 'Shift'] : ['Shift']) : ['Q', 'R', 'Shift'];
  var root = document.createElement('div');
  root.className = 'ps sc-court';
  root.setAttribute('data-kind', kind);
  root.style.setProperty('--c1', o.c1 || '#c8102e'); root.style.setProperty('--oc', o.oc || '#3a4566');
  root.style.setProperty('--ink1', B.inkOn(o.c1 || '#c8102e')); root.style.setProperty('--ink2', B.inkOn(o.oc || '#3a4566'));
  root.style.setProperty('--oc2', o.c2 || '#f0782d');
  root.innerHTML = '<canvas class="ps-cv" aria-hidden="true"></canvas>'
    + '<div class="ps-hud"><div class="ps-bug"><span class="tm">' + esc(o.home || 'YOU') + '</span><span class="cx">' + esc(CTX_WORD[kind] || '') + '</span><span class="op">' + esc(o.away || 'OPP') + '</span></div>'
    + '<div class="ps-tag">' + esc(o.tag || '') + '</div><div class="ps-clk"><b>0.0</b><small>Clock</small></div></div>'
    + '<div class="ps-call" aria-live="polite"></div><div class="ps-fbk" hidden></div>'
    + '<div class="ps-pad"><div class="ps-zone" aria-label="Move"><div class="ps-base"><i class="ps-knob"></i></div></div>'
    + '<div class="ps-btns">' + MV.map(function(m, i){ return '<button type="button" class="ps-b ps-mv ps-mv' + (DEFM && m.id === 'burst' ? 2 : i) + '" data-mv="' + m.id + '" aria-label="' + esc(m.label) + '"><span>' + esc(m.label) + '</span><small class="ps-k">' + MVKEY[i] + '</small></button>'; }).join('')
    + '<button type="button" class="ps-b ps-pass" aria-label="' + PASS_WORD + '"' + (DEFM && kind === 'block' ? ' hidden style="display:none"' : '') + '>' + PASS_WORD + '<small class="ps-k">J</small></button>'
    + '<button type="button" class="ps-b ps-shoot ct-go" aria-label="' + (DEFM ? SHOOT_WORD + ': press as he goes up' : 'Shoot: hold, let go in the green') + '">' + SHOOT_WORD + '<small class="ps-k">Space</small></button></div>'
    + '<div class="ps-keys"></div></div>'
    + '<div class="ps-end" hidden><div class="eye"></div><p></p><div class="row"><button type="button" class="ps-cont">Continue</button><button type="button" class="sec ps-again" hidden>Again</button></div></div>';
  host.appendChild(root);
  var $ = function(s){ return root.querySelector(s); };
  var cv = $('.ps-cv'), g = cv.getContext('2d');
  var clkEl = $('.ps-clk'), clkB = clkEl.querySelector('b'), callEl = $('.ps-call'), fbk = $('.ps-fbk');
  var pad = $('.ps-pad'), zone = $('.ps-zone'), base = $('.ps-base'), knob = $('.ps-knob');
  var bShoot = $('.ps-shoot'), bPass = $('.ps-pass'), endEl = $('.ps-end');
  var bMv = [].slice.call(root.querySelectorAll('.ps-mv'));

  var R = 1, Ly = null, floor = null, dead = false, raf = 0, last = 0, acc = 0;
  /* A GREEN RELEASE PAYS OFF: pixel sparks off the rim and the rim gold for
     three frames when your green goes down, on the cell grid like the men.
     The word comes up off you either way (a green that rims out still says
     Green, never a make). Reduced motion gets the word only. */
  var FX = { green: false, spawned: 0, flashed: 0, flash: 0, word: '', wordAt: null, sparks: [] }, meAt = null, fdt = 1 / 60;
  var phase = 'ready', readyT = REDUCED ? 0.5 : 0.8, resT = 0, res = null, ans = null, out = null;
  var seedH = B.hash(String(spec.seed));
  var pick = function(list, k){ return list[(seedH + (k || 0)) % list.length]; };

  /* the kits, and the colours they settled (kitsOf) */
  var K5 = kitsOf(o, DEFM), meKit = K5.me, meBack = K5.back, defKit = K5.def, realMates = K5.real, mateKits = K5.mates;
  o = K5.o;
  /* each man's walk cycle, and which way he faces */
  var anim = { off: [], def: [] };
  for (var a0 = 0; a0 < 5; a0++) { anim.off.push({ ph: 0, flip: a0 % 2 === 1 }); anim.def.push({ ph: 0, flip: a0 % 2 === 0 }); }

  /* ── input ── */
  var IN = { stick: [0, 0], ptr: null, keys: {}, pass: 0, move: null, shoot: null, holding: false, holdT: 0, zone: 0.08, pos: 0, dribble: 0, sprint: false, sprintMin: 0, contest: false, steal: false };
  var keyStick = function(){ var x = 0, y = 0; for (var k in IN.keys) if (IN.keys[k] && KEYS[k]) { x += KEYS[k][0]; y += KEYS[k][1]; } var m = hyp(x, y); return m ? [x / m, y / m] : null; };
  var stickNow = function(){ return keyStick() || IN.stick; };
  /* where the stick sits when no thumb is on it */
  function restStick(){ var r = zone.getBoundingClientRect(); var bx = Math.min(r.width * 0.42, 96), by = r.height - Math.min(r.height * 0.45, 92); base.style.left = bx + 'px'; base.style.top = by + 'px'; knob.style.transform = ''; }
  function stickDown(e){
    if (phase !== 'play' && phase !== 'ready') return;
    if (IN.ptr != null) return;
    e.preventDefault();
    IN.ptr = e.pointerId;
    try { zone.setPointerCapture(e.pointerId); } catch (x) {}
    var r = zone.getBoundingClientRect();
    IN.cx = e.clientX - r.left; IN.cy = e.clientY - r.top;
    base.style.left = IN.cx + 'px'; base.style.top = IN.cy + 'px';
    zone.classList.add('on');
    stickMove(e);
  }
  function stickMove(e){
    if (IN.ptr !== e.pointerId) return;
    /* full speed a little inside the rim of the base, so a short push is a full one */
    var r = zone.getBoundingClientRect(), rad = (base.offsetWidth / 2 || 56) * 0.8;
    var dx = e.clientX - r.left - IN.cx, dy = e.clientY - r.top - IN.cy, d = hyp(dx, dy);
    /* the stick follows the thumb: dragged past the rim, the base comes along */
    if (d > rad) { var k = (d - rad) / d; IN.cx += dx * k; IN.cy += dy * k; dx -= dx * k; dy -= dy * k; d = rad; base.style.left = IN.cx + 'px'; base.style.top = IN.cy + 'px'; }
    knob.style.transform = 'translate(' + Math.round(dx) + 'px,' + Math.round(dy) + 'px)';
    var m = d / rad, DZ = 0.1;
    if (m < DZ) { IN.stick = [0, 0]; return; }
    var s = (m - DZ) / (1 - DZ) / m;
    IN.stick = [clamp(dx / rad * s, -1, 1), clamp(-dy / rad * s, -1, 1)];
  }
  function stickUp(e){ if (IN.ptr !== e.pointerId) return; IN.ptr = null; IN.stick = [0, 0]; zone.classList.remove('on'); restStick(); }
  zone.addEventListener('pointerdown', stickDown);
  zone.addEventListener('pointermove', stickMove);
  zone.addEventListener('pointerup', stickUp);
  zone.addEventListener('pointercancel', stickUp);
  zone.addEventListener('lostpointercapture', stickUp);

  /* SHOOT: held and let go. The fill climbs while you hold and the touch is
     where it stopped, court.js's hold meter to the number. */
  var lastDown = 0;
  function haveBall(){ return !DEFM && st.ball.at === 0 && !st.ball.fly && !st.end; }
  function shotRating(){
    var rt = spec.you.rt || {}, z = P.zoneOf(st.off[0]);
    return z === 'rim' ? ((rt.fin || 60) + (rt.ath || 60)) / 2 : z === 'mid' ? ((rt.sho || 60) + (rt.iq || 60)) / 2 : (rt.sho || 60);
  }
  function holdStart(){
    /* on defense the button is a press: you leave your feet now */
    if (DEFM) { if (phase === 'play') { IN.contest = true; SND().cue('squeak'); } return false; }
    if (phase !== 'play' || IN.holding || !haveBall()) return false;
    IN.holding = true; IN.holdT = 0; IN.pos = 0; IN.zone = zoneFor(shotRating());
    bShoot.classList.add('dn');
    return true;
  }
  function holdRelease(){
    if (!IN.holding) return;
    IN.holding = false; bShoot.classList.remove('dn');
    if (phase !== 'play' || !haveBall()) return;
    var q = Math.round(holdTouch(IN.pos, IN.zone) * 100) / 100, d = IN.pos - HOLD_C;
    var words = IN.pos >= 1 ? 'Held too long' : q >= 1 ? 'Green' : (q >= 0.4 ? 'Good, ' : '') + (d < 0 ? 'early' : 'late');
    /* the release and the look, together: what the shot was */
    var said = words.charAt(0).toUpperCase() + words.slice(1) + ' \u00b7 ' + lookWord(P.openOf(st, st.off[0]));
    FX.green = q >= 1; FX.word = said;
    feedback(said, q >= 1 ? 'p' : q >= 0.4 ? 'g' : 'b', meAt);
    IN.shoot = { rel: q, green: q >= 1 };
    IN.relPos = IN.pos;
  }
  bShoot.addEventListener('pointerdown', function(e){ e.preventDefault(); e.stopPropagation(); lastDown = performance.now(); try { bShoot.setPointerCapture(e.pointerId); } catch (x) {} IN.shootPtr = e.pointerId; holdStart(); });
  var shootUp = function(e){ if (IN.shootPtr == null || (e && e.pointerId !== IN.shootPtr)) return; IN.shootPtr = null; holdRelease(); };
  bShoot.addEventListener('pointerup', shootUp);
  bShoot.addEventListener('pointercancel', shootUp);
  /* a thumb that slides off the button still lets go */
  window.addEventListener('pointerup', shootUp, true);
  window.addEventListener('pointercancel', shootUp, true);
  /* a bare click (no pointer down before it) is a press and an instant release */
  bShoot.addEventListener('click', function(e){ e.stopPropagation(); if (performance.now() - lastDown < 1500) return; if (holdStart()) holdRelease(); });
  bShoot.addEventListener('contextmenu', function(e){ e.preventDefault(); });

  /* PASS: to the man the stick points at, or the most open man with a safe lane */
  function target(){
    if (!haveBall()) return 0;
    if (P.passTarget) return P.passTarget(st, stickNow());
    var bv = -9, best = 1;
    for (var k = 1; k < 5; k++) { var v = (P.openOf(st, st.off[k]) + 1) / 2 * (P.laneSafe ? P.laneSafe(st, k) : 1); if (v > bv) { bv = v; best = k; } }
    return best;
  }
  function doPass(){ if (DEFM) { if (phase === 'play' && kind !== 'block') IN.steal = true; return; } if (phase !== 'play' || IN.holding || !haveBall()) return; IN.pass = target(); }
  bPass.addEventListener('pointerdown', function(e){ e.preventDefault(); e.stopPropagation(); bPass.classList.add('dn'); bPass._t = performance.now(); doPass(); });
  bPass.addEventListener('pointerup', function(){ bPass.classList.remove('dn'); });
  bPass.addEventListener('pointercancel', function(){ bPass.classList.remove('dn'); });
  bPass.addEventListener('click', function(e){ e.stopPropagation(); if (performance.now() - (bPass._t || 0) < 1500) return; doPass(); });

  /* THE MOVES: a tap is the move. Each button darkens as it cools down and
     fills back up as it comes back (st.cool). */
  var cdMax = {};
  /* SPRINT is held: down is on, up is off, and a tap is a few quick steps */
  function doMove(id){ if (phase !== 'play' || IN.holding || !id) return; if (DEFM && id !== 'burst') { IN.move = id; return; } if (id === 'burst') { IN.sprintMin = Math.max(IN.sprintMin, 40); return; } IN.move = id; }
  function sprintOn(){ if (phase !== 'play') return; IN.sprint = true; IN.sprintMin = Math.max(IN.sprintMin, 12); }
  function sprintOff(){ IN.sprint = false; }
  bMv.forEach(function(bt){
    var id = bt.getAttribute('data-mv');
    bt.addEventListener('pointerdown', function(e){ e.preventDefault(); e.stopPropagation(); bt.classList.add('dn'); bt._t = performance.now(); if (id === 'burst') sprintOn(); else doMove(id); });
    var up = function(){ bt.classList.remove('dn'); if (id === 'burst') sprintOff(); };
    bt.addEventListener('pointerup', up); bt.addEventListener('pointercancel', up); bt.addEventListener('pointerleave', up);
    bt.addEventListener('click', function(e){ e.stopPropagation(); if (performance.now() - (bt._t || 0) < 1500) return; doMove(id); });
    bt.addEventListener('contextmenu', function(e){ e.preventDefault(); });
  });
  function moveUp(){ bMv.forEach(function(bt){ bt.classList.remove('dn'); }); }

  /* the keys */
  function keyDown(e){
    var k = String(e.key || '').toLowerCase();
    if (phase === 'end') { if ((k === 'enter' || k === ' ') && !e.repeat) { e.preventDefault(); e.stopPropagation(); finish(); } return; }
    if (KEYS[k]) { IN.keys[k] = true; e.preventDefault(); e.stopPropagation(); return; }
    if (k === ' ' || k === 'spacebar') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) holdStart(); return; }
    if (k === 'j' || k === 'e') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) doPass(); return; }
    var mk = DEFM ? (k === 'shift' ? MV.length - 1 : k === 'q' && MV.length > 1 ? 0 : -1) : k === 'q' ? 0 : k === 'r' ? 1 : k === 'shift' ? 2 : -1;
    if (mk >= 0) { e.preventDefault(); e.stopPropagation(); if (!e.repeat && MV[mk]) { if (MV[mk].id === 'burst') sprintOn(); else doMove(MV[mk].id); } return; }
    if (k === 'escape' || k === 'enter') { e.preventDefault(); e.stopPropagation(); }
  }
  function keyUp(e){
    var k = String(e.key || '').toLowerCase();
    if (KEYS[k]) { IN.keys[k] = false; e.preventDefault(); return; }
    if (k === 'shift') { sprintOff(); return; }
    if (k === ' ' || k === 'spacebar') { e.preventDefault(); holdRelease(); }
  }
  /* losing the window lets every press go, so a call never leaves a shot held */
  function blur(){ IN.keys = {}; IN.stick = [0, 0]; IN.ptr = null; zone.classList.remove('on'); restStick(); holdRelease(); moveUp(); sprintOff(); }
  window.addEventListener('keydown', keyDown, true);
  window.addEventListener('keyup', keyUp, true);
  window.addEventListener('blur', blur);
  document.addEventListener('visibilitychange', vis);
  var cont = $('.ps-cont'), again = $('.ps-again');
  cont.addEventListener('click', function(e){ e.stopPropagation(); finish(); });
  again.addEventListener('click', function(e){ e.stopPropagation(); var f = o.again; stop(); if (f) f(); });
  root.addEventListener('click', function(e){ e.stopPropagation(); });
  var keysEl = $('.ps-keys');

  /* ── fit ── */
  function fit(){
    var w = root.clientWidth || window.innerWidth, h = root.clientHeight || window.innerHeight, dpr = window.devicePixelRatio || 1;
    var L2 = layout(w, h, dpr);
    root.classList.toggle('desk', L2.desk);
    root.style.setProperty('--padh', L2.pad + 'px');
    keysEl.textContent = L2.desk ? 'WASD: move · Space: ' + SHOOT_WORD.toLowerCase() + (DEFM && kind === 'block' ? '' : ' · J: ' + PASS_WORD.toLowerCase()) + ' · ' + MV.map(function(m, i){ return MVKEY[i] + ': ' + m.label.toLowerCase(); }).join(' · ') : '';
    root.querySelectorAll('.ps-k').forEach(function(x){ x.hidden = !L2.desk; });
    if (Ly && L2.dw === Ly.dw && L2.dh === Ly.dh) return;
    Ly = L2; R = Ly.R; F = Ly.F;
    cv.width = Ly.dw; cv.height = Ly.dh; cv.style.width = (Ly.dw / dpr) + 'px'; cv.style.height = (Ly.dh / dpr) + 'px';
    floor = floorCanvas.apply(null, floorOf(o, Ly));
    restStick();
    [[meKit, DEFM ? DEF_POSES : ME_POSES], [defKit, DEFM ? OPP_POSES : DEF_POSES]].forEach(function(p){ warmKit(p[0], p[1], R); });
    mateKits.forEach(function(k){ if (k) warmKit(k, DEFM ? DEF_POSES : MATE_POSES, R); });
    if (st.role === 'big') warmKit(meBack, ['dribble0', 'dribble1', 'dribble2', 'dribble3'], R);
  }
  var ro = window.ResizeObserver ? new ResizeObserver(fit) : null;
  if (ro) ro.observe(root); else window.addEventListener('resize', fit);

  /* ── world to screen ── */
  var X = function(x){ return Ly.ox + x * Ly.S; };
  var Y = function(y){ return Ly.oy + y * Ly.S * F; };

  /* ── the tick ── */
  function step(){
    var inp = {};
    var s = IN.holding ? [0, 0] : stickNow();
    inp.stick = [s[0], s[1]];
    if (IN.pass) { inp.pass = IN.pass; IN.pass = 0; }
    if (IN.move) { inp.move = IN.move; IN.move = null; }
    if (IN.shoot) { inp.shoot = IN.shoot; IN.shoot = null; }
    if (IN.holding) inp.hold = true;
    if (IN.sprint || IN.sprintMin > 0) inp.sprint = true;
    if (IN.contest) { inp.contest = true; IN.contest = false; }
    if (IN.steal) { inp.steal = true; IN.steal = false; }
    if (IN.sprintMin > 0) IN.sprintMin--;
    var n0 = st.events.length;
    P.step(st, inp);
    for (var i = n0; i < st.events.length; i++) {
      var ev = st.events[i];
      if (DEFM) {
        if (ev.kind === 'fake') feedback(ev.bit ? 'You bit!' : 'Pump fake', ev.bit ? 'b' : 'g');
        else if (ev.kind === 'pfake') feedback('Pass fake', 'b');
        else if (ev.kind === 'poke') { feedback('Poked it loose', 'g'); SND().cue('squeak'); }
        else if (ev.kind === 'double') feedback('Double coming', 'g');
        else if (ev.kind === 'cross' || ev.kind === 'stepback') SND().cue('squeak');
        else if (ev.kind === 'pass') SND().cue('swish');
      }
      else if (ev.kind === 'cross' || ev.kind === 'stepback' || ev.kind === 'drop' || ev.kind === 'fake') { feedback(ev.bit ? 'Bit!' : MOVE_WORD[ev.as || ev.kind], ev.bit ? 'g' : 'b'); SND().cue('squeak'); }
      else if (ev.kind === 'screen') feedback('Screen set', 'g');
      else if (ev.kind === 'switch') feedback('Switch', 'b');
      else if (ev.kind === 'roll') feedback('He rolls', 'g');
      else if (ev.kind === 'cut') feedback('Cutter', 'g');
      else if (ev.kind === 'backdown') feedback('Backing down', 'g');
      else if (ev.kind === 'burst' && !ev.held) feedback('Burst', 'g');
      else if (ev.kind === 'pass') SND().cue('swish');
    }
  }
  /* `at` (css pixels over a man's head) sends the word up from him; kept on the screen */
  function feedback(t, tone, at){
    fbk.hidden = false; fbk.className = 'ps-fbk ' + (tone || '') + (at ? ' rise' : ''); fbk.textContent = t;
    if (at) {
      var hw = fbk.offsetWidth / 2 + 6, ww = root.clientWidth || window.innerWidth;
      var lx = Math.round(clamp(at.x, hw, Math.max(hw, ww - hw))), ty = Math.round(Math.max(64 + fbk.offsetHeight, at.y));
      fbk.style.left = lx + 'px'; fbk.style.top = ty + 'px'; FX.wordAt = { x: lx, y: ty };
    } else { fbk.style.left = ''; fbk.style.top = ''; }
    clearTimeout(fbk._t); fbk._t = setTimeout(function(){ fbk.hidden = true; }, at ? 900 : 700);
  }
  /* the burst at the rim: a few cells of gold and white thrown up and out */
  function burst(x, y){
    if (REDUCED) return;
    FX.flash = 3;
    for (var k = 0; k < 24; k++) {
      var h = B.hash(String(spec.seed) + ':spark' + k), a = Math.PI * (1.05 + ((h & 255) / 255) * 0.9), v = (7 + ((h >>> 8) & 15)) * Ly.S;
      FX.sparks.push({ x: x, y: y, vx: Math.cos(a) * v * 0.9, vy: Math.sin(a) * v * 0.8, t: 0, life: 0.35 + ((h >>> 12) & 7) * 0.05, c: ['#fff7dc', '#ffd166', '#ffd166', '#e8a530'][(h >>> 16) & 3], big: (h >>> 20) % 2 === 0 });
    }
    FX.spawned += 24;
  }
  function sparks(){
    if (!FX.sparks.length) return;
    var gr = 34 * Ly.S, keep = [];
    FX.sparks.forEach(function(p){
      p.t += fdt; if (p.t >= p.life) return;
      p.vy += gr * fdt; p.x += p.vx * fdt; p.y += p.vy * fdt;
      var sz = (p.big && p.t < p.life * 0.6 ? 2 : 1) * R;
      g.fillStyle = p.c; g.fillRect(Math.round(p.x / R) * R, Math.round(p.y / R) * R, sz, sz);
      keep.push(p);
    });
    FX.sparks = keep;
  }

  function frame(now){
    if (dead) return;
    raf = requestAnimationFrame(frame);
    if (!Ly) { fit(); if (!Ly) return; }
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60; last = now; fdt = dt;
    if (phase === 'ready') {
      readyT -= dt;
      if (readyT <= 0) { phase = 'play'; callEl.textContent = ''; }
    } else if (phase === 'play') {
      if (IN.holding) {
        IN.holdT += dt;
        var dur = (REDUCED ? 1.6 : 1) * 0.95;
        var u = IN.holdT / dur; IN.pos = holdPos(u);
        if (u >= 1 && IN.holdT > dur + 0.18) { IN.pos = 1; holdRelease(); }
      }
      acc += dt;
      while (acc >= P.DT && !st.end) { step(); acc -= P.DT; }
      if (st.end) ended();
    } else resT += dt;
    animate(dt);
    draw();
    hud();
    soundBed();
  }
  /* THE BED (sound.js): a crowd under the possession that rises over the last
     five seconds, holds through the shot and lets go once the result is in;
     a tone that climbs with the meter while a shot is held. Set only when it
     moves, and silent whenever the tab is hidden. */
  var bedAt = -1, holdAt = -1;
  function soundBed(){
    var S0 = SND(); if (!S0.bed) return;
    var hidden = document.hidden, lv = 0;
    if (!hidden && (phase === 'ready' || phase === 'play')) lv = 0.35 + 0.65 * clamp((5 - st.clock) / 5, 0, 1);
    else if (!hidden && phase === 'result') lv = resT < (out ? out.land : 0) + 0.6 ? Math.max(bedAt, 0.35) : 0;
    lv = Math.round(lv * 20) / 20;
    if (lv !== bedAt) { bedAt = lv; S0.bed(lv); }
    var hv = !hidden && IN.holding ? Math.round(IN.pos * 20) / 20 : -1;
    if (hv !== holdAt) { holdAt = hv; S0.hold(hv >= 0, hv); }
  }
  function hush(){ bedAt = 0; holdAt = -1; var S0 = SND(); if (S0.bed) { S0.bed(0); S0.hold(false); } }
  function vis(){ if (document.hidden) hush(); }

  /* ── the end: the engine is asked once, and the court plays its answer ── */
  function ended(){
    if (phase !== 'play') return;
    phase = 'result'; resT = 0;
    IN.holding = false; bShoot.classList.remove('dn');
    pad.hidden = true; bShoot.classList.remove('ct-go');
    ans = P.answerOf(card, st);
    try { res = o.resolve ? o.resolve(ans) : null; } catch (e) { res = null; }
    var e = st.end, made = !!(res && (res.made === true || res.made > 0));
    if (DEFM) return endedDef(e, made);
    out = { e: e, made: made, shooter: e.kind === 'shot' ? e.who : -1, at: e.at || null, green: e.kind === 'shot' && e.who === 0 && FX.green };
    if (e.kind === 'shot') {
      var from = st.off[e.who], dist = hyp(from.x - P.RIM.x, from.y - P.RIM.y);
      /* at the rim: a dunk when the sim says so (and a runout is always one), else a layup off the glass */
      out.dunk = e.who === 0 && e.zone === 'rim' && (kind === 'poster' || e.fin === 'dunk');
      out.layup = e.zone === 'rim' && !out.dunk && !e.hook;
      out.fly = clamp(0.5 + dist * 0.02, 0.5, 1.15) * (out.dunk ? 0.55 : out.layup ? 0.8 : 1);
      out.rise = e.who === 0 ? (IN.relPos || 0.7) : 0.7;
      out.hook = !!(e.hook && e.who === 0);
      out.call = e.who === 0 ? (made ? pick(out.hook ? CALLS.hook : out.layup ? CALLS.layup : e.fin === 'floater' ? CALLS.floater : CALLS[e.zone] || CALLS.mid) : pick(CALLS.miss)) : (made ? pick(CALLS.mate) : pick(CALLS.mateMiss));
      out.land = out.fly + (REDUCED ? 0.3 : 0.15);
    } else {
      var how = e.kind === 'clock' ? 'clock' : e.how;
      out.call = pick(CALLS[how] || CALLS.picked);
      out.land = 0.05;
      if (how === 'picked' || how === 'stripped') out.thief = e.by != null ? e.by : 0;
    }
    if (e.kind === 'shot' && e.who === 0 && st.ball.at === 0) st.ball = { at: 0, fly: null };
  }
  /* ON DEFENSE the engine's `made` is yours: the stop, the pick, the block.
     So their shot goes in when it is false, and the court shows that. */
  function endedDef(e, good){
    out = { e: e, made: good, goes: false, shooter: -1, at: e.at || null, land: 0.05 };
    if (e.kind === 'dshot') {
      var from = st.off[e.who], dist = hyp(from.x - P.RIM.x, from.y - P.RIM.y), let0 = kind === 'block' && !e.jumped;
      out.e = { kind: 'shot', who: e.who, zone: e.zone, d: e };
      out.shooter = e.who; out.goes = !good; out.layup = e.zone === 'rim';
      out.blocked = good && kind === 'block' && e.jumped;
      out.fly = clamp(0.5 + dist * 0.02, 0.5, 1.15) * (out.layup ? 0.8 : 1); out.rise = 0.7;
      out.land = out.fly + (REDUCED ? 0.3 : 0.15);
      out.call = let0 ? pick(CALLS.dlet) : good ? pick(out.blocked ? CALLS.dblock : e.doubled ? CALLS.ddouble : CALLS.dstop) : pick(e.doubled ? CALLS.dkick : out.layup ? CALLS.dlay : CALLS.dscore);
    } else if (e.kind === 'jump') {
      if (good) { out.thief = 0; out.call = pick(CALLS.dpick); }
      else { out.call = pick(CALLS.dbite); st.ball = { at: 1, fly: null }; }
    } else out.call = pick(CALLS.dfoul);
  }
  function showEnd(){
    if (phase !== 'result') return;
    phase = 'end';
    var eye = endEl.querySelector('.eye'), p = endEl.querySelector('p');
    eye.textContent = out.call; eye.className = 'eye' + (out.made ? '' : ' b');
    p.textContent = endText();
    again.hidden = !o.again;
    cont.textContent = o.practice ? 'Done' : 'Continue';
    endEl.hidden = false;
    callEl.textContent = '';
    cont.classList.add('ct-go');
    try { cont.focus({ preventScroll: true }); } catch (x) {}
  }
  /* What the court says under the play. The engine's text, unless the ball
     never got to a shot: the engine has no line for a lost ball yet, and its
     shot line ("off the back iron") would describe a shot nobody took. Then
     the play is said, and the game's result is the engine's. */
  function endText(){
    var e = out.e, lost = e.kind === 'turnover' || e.kind === 'clock';
    if (DEFM) {
      var dl = e.kind === 'foul' ? (e.how === 'and1' ? 'You got him on the arm. And one.' : e.how === 'bit' ? 'You left your feet on the fake and fouled him.' : 'You reached. Foul.')
        : e.kind === 'jump' && e.early ? (e.how === 'fake' ? 'You jumped the fake. Backdoor layup.' : e.how === 'cheat' ? 'You sat in the lane. He went backdoor.' : 'You went before he threw it. Backdoor layup.') : '';
      if (!dl) return res && res.text ? res.text : '';
      var w2 = res ? res.won : undefined;
      return dl + (w2 === true ? ' You win it anyway.' : w2 === false ? ' A loss.' : '');
    }
    if (!lost) return res && res.text ? res.text : '';
    var what = e.kind === 'clock' ? 'The clock ran out before a shot went up.' : e.how === 'picked' ? 'The pass was picked off.' : e.how === 'out' ? 'You stepped out of bounds.' : e.how === 'charge' ? 'Offensive foul. He held his ground.' : 'He took it off your dribble.';
    var won = res ? res.won : undefined;
    return what + (won === true ? ' You win it anyway.' : won === false ? ' A loss.' : '');
  }
  function finish(){
    if (phase !== 'end') return;
    var r = res, f = o.done;
    stop();
    if (f) f(r);
  }

  /* ── the animation of everyone, from the sim's state ── */
  function animate(dt){
    var all = [['off', st.off], ['def', st.def]];
    /* where the ball is, for everyone's eyes */
    var bk = st.ball.at != null ? st.ball.at : st.ball.fly ? st.ball.fly.to : 0, bx = (st.off[bk] || st.off[0]).x;
    all.forEach(function(p){
      p[1].forEach(function(m, i){
        var a = anim[p[0]][i], sp = hyp(m.vx || 0, m.vy || 0);
        if (phase === 'play' || phase === 'ready') a.ph += dt * (sp > 1 ? 1.6 + sp * 0.18 : 0.9);
        else if (crashing()) a.ph += dt * 2.6;
        /* A man off the ball watches it. A defender slides with his chest to
           the ball until he has to turn and run; a teammate jogging to a spot
           keeps his eyes on you. Only a man at a run faces where he is going. */
        var watch = !(p[0] === 'off' && i === bk) && (p[0] === 'def' ? sp < 9 : sp < 5);
        if (p[0] === 'off' && i === 0 && st.move && st.move.id === 'drop') a.flip = Math.floor(st.move.t / 0.09) % 2 === 0;
        else if (watch) { if (Math.abs(bx - m.x) > 1.5) a.flip = p[0] === 'off' ? bx < m.x : bx > m.x; }
        else if (Math.abs(m.vx || 0) > 1.2) a.flip = p[0] === 'off' ? m.vx < 0 : m.vx > 0;
        a.sp = phase === 'play' ? sp : 0;
      });
    });
  }
  /* a shot is up: for a beat everybody goes to the glass */
  function crashing(){ return !!(out && out.e.kind === 'shot' && (phase === 'result' || phase === 'end') && resT < 0.9); }
  function poseOf(side, i){
    var a = anim[side][i], m = side === 'off' ? st.off[i] : st.def[i];
    var walk = 'walk' + (Math.floor(a.ph * 2) % 4);
    var reacting = (phase === 'result' || phase === 'end') && resT > (out ? out.land + 0.25 : 9);
    if (reacting && DEFM) {
      /* your five are the ones in the stance */
      if (side === 'def') return out.thief === i ? walk : out.made ? (i === 0 ? 'cheer' + (Math.floor(resT * 3) % 2) : 'cheer0') : (i === 0 ? 'sad0' : 'stand');
      return out.made ? 'sad0' : 'cheer0';
    }
    if (reacting) {
      var good = out.made;
      if (side === 'off') return good ? (i === 0 || i === out.shooter ? 'cheer' + (Math.floor(resT * 3) % 2) : 'cheer0') : (i === 0 ? 'sad0' : 'stand');
      if (out.thief === i) return walk;
      return good ? 'sad0' : 'cheer0';
    }
    if (side === 'off') {
      if (out && i === out.shooter && phase !== 'play') {
        if (out.dunk) return resT < out.fly * 0.6 ? 'dunk2' : resT < out.land + 0.2 ? 'dunk3' : 'dunk4';
        if (out.hook) return resT < 0.4 ? 'block1' : 'shot4';
        return resT < 0.12 ? 'shot2' : resT < 0.45 ? 'shot3' : 'shot4';
      }
      /* a gather is two more steps and then the ball goes up */
      /* their man going up: the ball comes up, and a fake looks the same until it is not */
      if (DEFM && phase === 'play' && st.shot && st.shot.who === i) return st.shot.t < 0.14 ? 'shot0' : st.shot.t < st.shot.dur * 0.8 ? 'shot1' : 'shot2';
      if (DEFM && phase === 'play' && i === 0 && st.swing && st.swing.faked && !st.swing.thrown && st.t - st.swing.fakeAt < 0.3) return 'shot0';
      if (i === 0 && IN.holding && st.gather) return IN.pos < 0.45 ? 'walk' + (Math.floor(IN.holdT / 0.08) % 4) : 'shot1';
      if (i === 0 && IN.holding) return IN.pos < 0.25 ? 'shot0' : 'shot1';
      /* the moves, as they run: a pump fake is the ball up and down, a step
         back a hop, a drop step a spin */
      if (i === 0 && st.move && phase === 'play') {
        var mu = st.move.t / Math.max(0.01, st.move.dur);
        if (st.move.id === 'fake') return mu < 0.55 ? 'shot1' : 'shot0';
        if (st.move.id === 'drop') return 'walk' + (Math.floor(st.move.t / 0.09) % 4);
        return 'dribble1';
      }
      if (st.ball.at === i && !st.ball.fly) {
        if (i === 0 || DEFM) return 'dribble' + (Math.floor(IN.dribble * 4) % 4);
        return 'ball';
      }
      if (crashing() && i !== out.shooter) return walk;
      return a.sp > 1 ? walk : 'stand';
    }
    if (out && out.shooter >= 0 && phase !== 'play' && i === closest(st.off[out.shooter]) && resT < out.fly) return resT < 0.15 ? 'block1' : 'block2';
    if (out && out.thief === i && phase !== 'play') return walk;
    if (out && out.e.how === 'charge' && out.e.by === i) return 'sad2';
    /* a man who bit: off his feet on a fake, off balance on a cross */
    if (m.air > 0) return 'block2';
    /* you, on defense: in the air, or reaching */
    if (DEFM && i === 0 && phase === 'play') { if (st.jump > 0) return 'block2'; if (st.froze > 0) return 'block1'; }
    if (m.bite > 0) return 'sad2';
    if (crashing()) return walk;
    return a.sp > 1.5 ? walk : 'block0';
  }
  function closest(m){ var b = 0, bd = 1e9; for (var i = 0; i < 5; i++) { var d = hyp(st.def[i].x - m.x, st.def[i].y - m.y); if (d < bd) { bd = d; b = i; } } return b; }
  function kitOf(side, i){ if (DEFM) return side === 'off' ? defKit : i === 0 ? meKit : mateKits[i] || realMates; return side === 'def' ? defKit : i === 0 ? (st.backing && phase === 'play' ? meBack : meKit) : mateKits[i] || realMates; }

  /* where a man is drawn, with the result's own moves added */
  function placeOf(side, i){
    var m = side === 'off' ? st.off[i] : st.def[i], x = m.x, y = m.y, jump = 0;
    if (out && phase !== 'play') {
      if (side === 'off' && i === out.shooter) {
        if (out.dunk) { var u = clamp(resT / (out.fly * 0.8), 0, 1); x = m.x + (P.RIM.x - m.x) * u * 0.8; y = m.y + (P.RIM.y + 1 - m.y) * u * 0.8; jump = Math.sin(clamp(resT / out.land, 0, 1) * Math.PI) * 3.2; }
        else if (out.layup) { var ul = clamp(resT / (out.fly * 0.9), 0, 1); x = m.x + (P.RIM.x - m.x) * ul * 0.55; y = m.y + (P.RIM.y + 1.5 - m.y) * ul * 0.55; jump = Math.sin(clamp(resT / out.land, 0, 1) * Math.PI) * 2.6; }
        else jump = Math.max(0, 2.2 * (1 - resT / 0.4)) * out.rise;
      }
      if (side === 'def' && out.thief === i) { var t = Math.max(0, resT - 0.3); y = Math.min(52, m.y + t * 13); }
      /* the shot is up: everyone but the shooter takes a few steps to the glass,
         the defense a little farther (they box out), the men out deep less */
      if (out.e.kind === 'shot' && !(side === 'off' && i === out.shooter) && !REDUCED) {
        var cr = hyp(P.RIM.x - m.x, P.RIM.y - m.y), ca = Math.min(side === 'def' ? 3 : 2.4, Math.max(0, cr - 5)) * clamp(resT / 0.9, 0, 1) * (cr > 20 ? 0.4 : 1);
        if (cr > 0.1) { x += (P.RIM.x - m.x) / cr * ca; y += (P.RIM.y - m.y) / cr * ca; }
      }
    } else if (side === 'off' && i === 0 && IN.holding && st.gather) jump = IN.pos < 0.45 ? 0 : Math.sin(Math.min(1, (IN.pos - 0.45) / 0.55) * Math.PI / 2) * 2.4;
    else if (side === 'off' && i === 0 && IN.holding) jump = Math.sin(Math.min(1, IN.pos) * Math.PI / 2) * 2.2;
    else if (side === 'off' && i === 0 && st.move && st.move.id === 'stepback') jump = Math.sin(clamp(st.move.t / st.move.dur, 0, 1) * Math.PI) * 0.8;
    else if (DEFM && side === 'def' && i === 0 && st.jump > 0) jump = Math.sin(clamp((0.55 - st.jump) / 0.55, 0, 1) * Math.PI) * 2.6;
    else if (DEFM && side === 'off' && st.shot && st.shot.who === i) jump = Math.sin(clamp(st.shot.t / st.shot.dur, 0, 1) * Math.PI / 2) * (st.shot.zone === 'rim' ? 2.4 : 1.8);
    else if (side === 'def' && m.air > 0) jump = Math.sin(clamp((0.75 - m.air) / 0.75, 0, 1) * Math.PI) * 2.4;
    /* a defender in his stance is on the balls of his feet */
    else if (side === 'def' && phase === 'play' && !REDUCED && !(m.bite > 0)) jump = Math.abs(Math.sin(anim.def[i].ph * 2.4 + i * 1.3)) * 0.16;
    return { x: x, y: y, jump: jump };
  }

  /* ── drawing ── */
  /* the longest a man has held a frame for his next one, in ms (the checks) */
  var HOLD = 0;
  function drawMan(side, i, pl){
    var k = kitOf(side, i), pose = poseOf(side, i), a = anim[side][i];
    /* his frame, or the one he was in until it is back from the workers, or
       (the first time he is drawn) his stand, painted here if it has to be */
    var sp = sprite(k, pose, R, false);
    if (sp) { a.held = sp; a.since = 0; }
    else if (a.held) { sp = a.held; var tn = performance.now(); if (!a.since) a.since = tn; HOLD = Math.max(HOLD, tn - a.since); }
    else sp = a.held = sprite(k, 'stand', R, true);
    if (!sp) return null;
    var fx = Math.round(X(pl.x)), fy = Math.round(Y(pl.y)), lift = Math.round(pl.jump * Ly.V);
    /* the shadow: a patch on the floor, smaller and fainter in the air */
    var sw = Math.max(4, 1.25 * Ly.S - lift * 0.08);
    g.fillStyle = 'rgba(0,0,0,' + Math.max(0.12, 0.36 - lift / 600).toFixed(2) + ')';
    g.beginPath(); g.ellipse(fx, fy, sw, sw * F * 0.7, 0, 0, Math.PI * 2); g.fill();
    var w = 44 * R, h = 64 * R, x0 = fx - 22 * R, y0 = fy - 61 * R - lift;
    g.save();
    if (a.flip) { g.translate(fx * 2, 0); g.scale(-1, 1); }
    g.drawImage(sp.cv, 0, 0, sp.cv.width, sp.cv.height, x0, y0, w, h);
    g.restore();
    return { fx: fx, fy: fy, top: y0, lift: lift, pose: pose, flip: a.flip, k: k };
  }
  function ring(x, y, rx, col, wd, dash){
    g.save(); g.strokeStyle = col; g.lineWidth = wd; if (dash) g.setLineDash(dash);
    g.beginPath(); g.ellipse(x, y, rx, rx * F, 0, 0, Math.PI * 2); g.stroke(); g.restore();
  }
  function hoop(){
    var V = Ly.V, rx = X(P.RIM.x), ry = Y(P.RIM.y) - 10 * V, by = Y(4);
    /* the stanchion behind the baseline, the arm, the glass, the rim, the net */
    var px = X(0), pb = Y(-3.6);
    g.fillStyle = '#2b3242'; g.fillRect(px - 3 * R, by - 12.6 * V, 6 * R, pb - (by - 12.6 * V));
    g.fillStyle = mix(o.room1 || o.c1 || '#c8102e', '#05070d', 0.3); g.fillRect(px - 7 * R, pb - 14 * R, 14 * R, 14 * R);
    var gl = X(-3), gr = X(3), gt = by - 12.6 * V, gb = by - 9 * V;
    g.fillStyle = 'rgba(200,225,255,.28)'; g.fillRect(gl, gt, gr - gl, gb - gt);
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = R; g.strokeRect(gl + R / 2, gt + R / 2, gr - gl - R, gb - gt - R);
    g.strokeRect(X(-1), by - 11.5 * V, X(1) - X(-1), 1.5 * V);
    var rr = 0.78 * Ly.S, shake = out && phase !== 'play' && out.made && out.dunk && resT > out.fly && resT < out.fly + 0.3 && !REDUCED ? (Math.floor(resT * 30) % 2 ? R : -R) : 0;
    /* the net hangs from the rim and snaps when the ball goes through */
    var snap = out && (out.goes != null ? out.goes : out.made) && resT > out.fly && resT < out.fly + 0.35 ? 1.25 : 1;
    g.strokeStyle = 'rgba(238,241,246,.85)'; g.lineWidth = Math.max(1, R * 0.75);
    for (var n = -3; n <= 3; n++) { g.beginPath(); g.moveTo(rx + n * rr / 3, ry + shake); g.lineTo(rx + n * rr / 5.5, ry + 1.6 * V * snap + shake); g.stroke(); }
    g.beginPath(); g.moveTo(rx - rr * 0.62, ry + 0.8 * V * snap + shake); g.lineTo(rx + rr * 0.62, ry + 0.8 * V * snap + shake); g.stroke();
    g.strokeStyle = FX.flash > 0 ? '#ffd166' : '#e8641c'; g.lineWidth = (FX.flash > 0 ? 2 : 1.6) * R;
    g.beginPath(); g.ellipse(rx, ry + shake, rr, rr * F, 0, 0, Math.PI * 2); g.stroke();
    return { x: rx, y: ry };
  }
  function ballAt(x, y, spin){
    var bc = B.propCanvas('ball', { spin: (spin | 0) % 4, r: 5, w: 12, h: 12, res: R });
    var w = (bc.cw || 12) * R, h = (bc.chh || 12) * R;
    g.drawImage(bc, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
  }
  function handPt(d, side){
    var hd = B.handAt(d.pose, side == null ? 1 : side, d.k.look, d.k.o.yaw);
    if (!hd) return { x: d.fx, y: d.top + 34 * R };
    var hx = d.flip ? 44 - hd[0] : hd[0];
    return { x: d.fx + (hx - 22) * R, y: d.top + hd[1] * R };
  }

  function draw(){
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, Ly.dw, Ly.dh);
    if (floor) g.drawImage(floor, 0, 0);
    var me = DEFM ? st.def[0] : st.off[0], playing = phase === 'play' || phase === 'ready';
    /* a pool of light on the ball */
    var bm = st.off[st.ball.at == null ? 0 : st.ball.at] || me;
    var lg = g.createRadialGradient(X(bm.x), Y(bm.y), 2, X(bm.x), Y(bm.y), 9 * Ly.S);
    lg.addColorStop(0, 'rgba(255,236,196,.16)'); lg.addColorStop(1, 'rgba(255,236,196,0)');
    g.fillStyle = lg; g.fillRect(0, 0, Ly.dw, Ly.dh);

    /* the pass: who it goes to, and how safe the lane is, before you let go */
    var tg = playing && haveBall() && !IN.holding ? target() : 0;
    if (tg) {
      var tm = st.off[tg], safe = P.laneSafe ? P.laneSafe(st, tg) : 1;
      var col = safe >= 0.85 ? '#3ecf8e' : safe >= 0.6 ? '#ffd166' : '#ff4b4b';
      g.save(); g.strokeStyle = col; g.globalAlpha = 0.85; g.lineWidth = 2 * R; g.setLineDash([5 * R, 4 * R]);
      g.beginPath(); g.moveTo(X(me.x), Y(me.y)); g.lineTo(X(tm.x), Y(tm.y)); g.stroke(); g.restore();
      ring(X(tm.x), Y(tm.y), 1.5 * Ly.S, col, 2 * R);
      root.setAttribute('data-target', String(tg)); root.setAttribute('data-safe', safe.toFixed(2));
    } else root.removeAttribute('data-target');
    /* on defense: the man who is yours, in their colour, so you know who to stay with */
    if (DEFM && playing) { var mm = st.off[st.ai ? st.ai.who : st.gd[0]]; ring(X(mm.x), Y(mm.y), 1.3 * Ly.S, '#ff9f6b', 2 * R, [4 * R, 3 * R]); }
    /* you: a gold ring on the floor */
    if (!(out && out.thief != null)) ring(X(me.x), Y(me.y), 1.45 * Ly.S, '#ffd166', 2 * R);

    /* everybody, back to front, with the basket at its own depth */
    var list = [];
    for (var i = 0; i < 5; i++) { list.push(['off', i, placeOf('off', i)]); list.push(['def', i, placeOf('def', i)]); }
    list.sort(function(a, b){ return a[2].y - b[2].y; });
    var drawn = {}, hooped = null;
    list.forEach(function(it){
      if (!hooped && it[2].y > P.RIM.y + 0.4) hooped = hoop();
      drawn[it[0] + it[1]] = drawMan(it[0], it[1], it[2]);
    });
    if (!hooped) hooped = hoop();
    root.setAttribute('data-drawn', String(Object.keys(drawn).filter(function(k){ return drawn[k]; }).length));

    /* over their heads: you, and who is open */
    var md = drawn[ME];
    if (FX.flash > 0) { FX.flash--; FX.flashed++; }
    if (md) meAt = { x: md.fx / Ly.dpr, y: (md.top - 2 * R) / Ly.dpr };
    if (md && !(out && out.thief != null)) {
      var bob = REDUCED || !playing ? 0 : Math.round(Math.sin(performance.now() / 180) * R);
      var tx = md.fx, ty = md.top + 2 * R + bob;
      g.fillStyle = '#ffd166';
      g.beginPath(); g.moveTo(tx - 4 * R, ty - 6 * R); g.lineTo(tx + 4 * R, ty - 6 * R); g.lineTo(tx, ty - R); g.closePath(); g.fill();
    }
    if (playing && !DEFM) for (var j = 1; j < 5; j++) {
      var d = drawn['off' + j]; if (!d) continue;
      if (P.openOf(st, st.off[j]) > 0.3) { g.fillStyle = '#3ecf8e'; g.fillRect(d.fx - 2 * R, d.top + 2 * R, 4 * R, 4 * R); g.fillStyle = '#05070d'; g.fillRect(d.fx - R, d.top + 3 * R, 2 * R, 2 * R); }
    }

    /* the ball */
    IN.dribble += (playing ? 1 / 60 : 0) * (2.1 + hyp(me.vx || 0, me.vy || 0) * 0.05);
    var spin = Math.floor(performance.now() / 90);
    if (out && phase !== 'play') drawResultBall(drawn, hooped, spin);
    else if (st.ball.fly) {
      var f = st.ball.fly, A = drawn['off' + f.from], Bd = drawn['off' + f.to];
      if (A && Bd) {
        var u = clamp(f.t / f.dur, 0, 1), ha = handPt(A), hb = { x: Bd.fx, y: Bd.top + 30 * R };
        ballAt(ha.x + (hb.x - ha.x) * u, ha.y + (hb.y - ha.y) * u - Math.sin(u * Math.PI) * 10 * R, spin);
      }
    } else {
      var h0 = drawn['off' + st.ball.at];
      if (h0) {
        if (st.ball.at === 0 && st.move && st.move.id === 'fake') { var hf = handPt(h0); ballAt(hf.x, hf.y, 0); }
        else if (DEFM && st.shot && st.shot.who === st.ball.at) { var hs = handPt(h0); ballAt(hs.x, hs.y, 0); }
        else if ((st.ball.at === 0 || DEFM) && !IN.holding) {
          var hp = handPt(h0), uu = IN.dribble % 1, fl = h0.fy - 3 * R, bh = 1 - Math.abs(1 - 2 * uu);
          ballAt(hp.x, hp.y + (fl - hp.y) * bh, spin);
        } else if (st.ball.at === 0) { ballAt(h0.fx, h0.top + 4 * R, 0); }
        else { var hq = handPt(h0); ballAt(hq.x, hq.y, 0); }
      }
    }

    /* the shot meter, beside you while you hold */
    if (!DEFM && md && (IN.holding || (phase === 'result' && resT < 0.6 && out && out.shooter === 0))) {
      var mx = md.fx + 15 * R, my = md.top + 8 * R, mh = 40 * R, mw = 5 * R, pos = IN.holding ? IN.pos : (IN.relPos || 0);
      g.fillStyle = '#05070d'; g.fillRect(mx - R, my - R, mw + 2 * R, mh + 2 * R);
      g.fillStyle = '#0b0e1a'; g.fillRect(mx, my, mw, mh);
      var z0 = HOLD_C - IN.zone, z1 = HOLD_C + IN.zone, c0 = HOLD_C - IN.zone * 0.3, c1 = HOLD_C + IN.zone * 0.3;
      g.fillStyle = '#3ecf8e'; g.fillRect(mx, my + mh * (1 - z1), mw, mh * (z1 - z0));
      g.fillStyle = '#ffd166'; g.fillRect(mx, my + mh * (1 - c1), mw, mh * (c1 - c0));
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(mx + R, my + mh * (1 - pos), mw - 2 * R, mh * pos);
      g.fillStyle = '#ffffff'; g.fillRect(mx - 2 * R, Math.round(my + mh * (1 - pos)) - R, mw + 4 * R, 2 * R);
    }
    sparks();
    if (phase === 'result' && resT >= out.land + 0.9) showEnd();
  }
  /* the shot going in or out as the engine said, a teammate's shot, a steal */
  function drawResultBall(drawn, hp, spin){
    var e = out.e;
    if (e.kind === 'shot') {
      var sd = drawn['off' + e.who]; if (!sd) return;
      var start = out.dunk ? { x: sd.fx, y: sd.top + 4 * R } : handPt(sd);
      if (!out.from) out.from = start;
      var t = resT, fly = out.fly;
      /* pinned: it never gets there. It comes off your hand and away. */
      if (out.blocked && t >= fly * 0.3) {
        var s1 = out.from, kb = Math.min(1, (t - fly * 0.3) / 0.6), bx0 = s1.x + (hp.x - s1.x) * 0.3, by0 = s1.y + (hp.y - s1.y) * 0.3 - 10 * R;
        if (!out.called) { out.called = 1; callEl.className = 'ps-call g'; callEl.textContent = out.call; SND().cue('clank'); }
        ballAt(bx0 + kb * 9 * Ly.S * (s1.x < hp.x ? -1 : 1), by0 - Math.sin(kb * Math.PI) * 14 * R + kb * (Y(P.RIM.y + 9) - by0), spin);
        return;
      }
      if (t < fly) {
        var u = t / fly, s0 = out.from, ex = hp.x, ey = hp.y - 2 * R;
        var apex = out.dunk ? 6 * R : out.layup ? 12 * R : out.hook ? 44 * R : clamp(Math.abs(s0.y - ey) * 0.4 + 26 * R, 20 * R, 70 * R);
        ballAt(s0.x + (ex - s0.x) * u, s0.y + (ey - s0.y) * u - Math.sin(u * Math.PI) * apex, spin);
        if (!out.shotCue) { out.shotCue = 1; }
      } else {
        var k2 = t - fly, rr = 0.78 * Ly.S;
        var goes = out.goes != null ? out.goes : out.made;
        if (!out.called) { out.called = 1; callEl.className = 'ps-call ' + (out.made ? 'g' : 'b'); callEl.textContent = out.call; SND().cue(goes ? 'swish' : 'clank'); if (out.green && goes) burst(hp.x, hp.y); }
        if (goes) {
          var drop = Math.min(1, k2 / 0.3), fy = hp.y + drop * 1.9 * Ly.V;
          if (k2 < 0.3) ballAt(hp.x, fy, spin);
          else { var b2 = Math.min(1, (k2 - 0.3) / 0.5), floorY = Y(P.RIM.y + 1.5); ballAt(hp.x + b2 * 3 * R, fy + (floorY - fy) * b2 - Math.sin(b2 * Math.PI) * 8 * R, spin); }
        } else {
          var side = (B.hash(String(spec.seed) + 'm') % 2) ? 1 : -1, b3 = Math.min(1, k2 / 0.8);
          var ox2 = hp.x + side * rr + side * b3 * 4 * Ly.S, oy2 = hp.y - Math.sin(b3 * Math.PI) * 16 * R + b3 * (Y(P.RIM.y + 5) - hp.y);
          ballAt(ox2, oy2, spin);
        }
      }
      return;
    }
    if (!out.called) { out.called = 1; callEl.className = 'ps-call b'; callEl.textContent = out.call; SND().cue('whistle'); }
    if (out.thief != null) {
      var td = drawn['def' + out.thief], from = out.from;
      if (!from) { var f = st.ball.fly, md = drawn[DEFM ? 'off' + (st.ball.at == null ? 0 : st.ball.at) : 'off0']; out.from = from = md ? handPt(md) : { x: X(st.off[0].x), y: Y(st.off[0].y) }; if (f) { var A = drawn['off' + f.from], Bd = drawn['off' + f.to]; if (A && Bd) { var u0 = clamp(f.t / f.dur, 0, 1); out.from = from = { x: A.fx + (Bd.fx - A.fx) * u0, y: A.top + 30 * R + (Bd.top - A.top) * u0 }; } } }
      if (!td) return;
      var u2 = clamp(resT / 0.3, 0, 1), hq = handPt(td);
      ballAt(from.x + (hq.x - from.x) * u2, from.y + (hq.y - from.y) * u2, spin);
      return;
    }
    var hd = drawn['off' + (st.ball.at == null ? 0 : st.ball.at)];
    if (hd) { var hh = handPt(hd); ballAt(hh.x, hh.y, 0); }
  }

  function hud(){
    var c = Math.max(0, st.clock);
    clkB.textContent = c >= 10 ? c.toFixed(0) : c.toFixed(1);
    clkEl.classList.toggle('hot', c < 3 && phase === 'play');
    bShoot.classList.toggle('off', DEFM ? st.cool.contest > 0 : !haveBall());
    bPass.classList.toggle('off', DEFM ? st.cool.steal > 0 : !haveBall());
    bMv.forEach(function(bt){
      var id = bt.getAttribute('data-mv'), c = (st.cool && st.cool[id]) || 0;
      /* Sprint shows the legs: it empties as you run and is dark while you are spent */
      if (id === 'burst') { bt.style.setProperty('--cd', (1 - (st.stamina == null ? 1 : st.stamina)).toFixed(3)); bt.classList.toggle('cd', !!st.tired); bt.classList.toggle('dn', !!st.sprinting); return; }
      if (c > (cdMax[id] || 0)) cdMax[id] = c;
      if (c <= 0) cdMax[id] = 0;
      bt.style.setProperty('--cd', cdMax[id] ? (c / cdMax[id]).toFixed(3) : '0');
      bt.classList.toggle('cd', c > 0);
      bt.classList.toggle('off', DEFM ? (id === 'double' && !!st.doubled) : id !== 'burst' && !haveBall());
    });
  }

  function stop(){
    if (dead) return;
    dead = true;
    cancelAnimationFrame(raf);
    if (ro) ro.disconnect(); else window.removeEventListener('resize', fit);
    window.removeEventListener('keydown', keyDown, true);
    window.removeEventListener('keyup', keyUp, true);
    window.removeEventListener('blur', blur);
    document.removeEventListener('visibilitychange', vis);
    hush();
    window.removeEventListener('pointerup', shootUp, true);
    window.removeEventListener('pointercancel', shootUp, true);
    clearTimeout(fbk._t);
    if (root.parentNode) root.parentNode.removeChild(root);
    if (LIVE === api) LIVE = null;
  }

  callEl.className = 'ps-call';
  callEl.textContent = o.intro || ({ buzzer: 'Your ball', post: 'On the block', poster: 'Runout', clutch: 'Your ball' }[kind] || 'Your ball');
  try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (x) {}
  var api = { st: st, root: root, stop: stop, phase: function(){ return phase; }, answer: function(){ return ans; }, result: function(){ return res; }, layout: function(){ return Ly; }, target: target, floorMs: function(){ return FLOOR_MS; }, standIns: function(){ return NSYNC; }, heldFor: function(){ return Math.round(HOLD); }, floorPaints: function(){ return FLOOR_N; },
    fx: function(){ return { green: FX.green, spawned: FX.spawned, flashed: FX.flashed, word: FX.word, wordAt: FX.wordAt, me: meAt, rise: fbk.classList.contains('rise') }; },
    hold: function(){ return { on: IN.holding, pos: IN.pos, zone: IN.zone }; },
    kits: function(){ return { me: meKit.o, def: defKit.o, mates: mateKits.slice(1).map(function(k){ return k.o; }) }; } };
  LIVE = api;
  fit();
  raf = requestAnimationFrame(frame);
  return api;
}

/* Paint the men ahead of time, while the card is still being read. */
function warm(o){
  try {
    var w = window.innerWidth, h = window.innerHeight, Ly = layout(w, h, window.devicePixelRatio || 1);
    var DEFM = !!(P.DKINDS && P.DKINDS[o.spec.kind]), K = kitsOf(o, DEFM);
    warmKit(K.me, (DEFM ? DEF_POSES : ME_POSES).slice(0, 10), Ly.R);
    warmKit(K.def, (DEFM ? OPP_POSES : DEF_POSES).slice(0, DEFM ? 10 : 6), Ly.R);
    K.mates.forEach(function(k){ if (k) warmKit(k, (DEFM ? DEF_POSES : MATE_POSES).slice(0, 6), Ly.R); });
    warmFloor.apply(null, floorOf(K.o, Ly));
  } catch (e) {}
}

// ─── a possession from a career's card (scenes.js calls this) ───────────────

/* Everything the court needs from the life and the card: the kits, the bug,
   the floor's colour, and who your teammates are. */
function optsFor(L, card, me){
  cssOnce();
  var C = window.RTF_CAREER, E = window.RTF_ENGINE;
  var spec = P.specOf(C, L, card);
  if (!spec) return null;
  var k = C.colorsOf(L), cx = card.ctx || {};
  var ok = cx.opp && E && E.clubSkin ? E.clubSkin(cx.opp) : null;
  var road = cx.home === 0 || cx.home === false;
  var team = L.team || '';
  var school = L.am && (L.am.college || (L.am.hs && L.am.hs.name)) || '';
  var home = team || school.replace(/[^A-Za-z ]/g, '').split(' ').map(function(w){ return w[0] || ''; }).join('').slice(0, 3).toUpperCase() || 'YOU';
  var away = cx.opp || 'OPP';
  if (card.id === 'amclutch') { var m = /\d+ seed (.+)$/.exec(card.eyebrow || '') || /· (.+)$/.exec(card.eyebrow || ''); if (m) away = m[1].replace(/[^A-Za-z ]/g, '').split(' ').map(function(w){ return w[0] || ''; }).join('').slice(0, 3).toUpperCase() || 'OPP'; }
  var mates = spec.mates.map(function(m2, i){ return m2.real ? { faceless: true } : { look: B.lookFor('mate:' + m2.n + (i ? ':' + i : '')), num: B.hash(m2.n + i) % 40 + 1 }; });
  return { spec: spec, card: card, me: me || { look: L.look || B.lookFor(L.seed), c1: k.primary, c2: k.secondary, num: L.num, age: L.age },
    c1: k.primary, c2: k.secondary, oc: ok ? ok.primary : '#3a4566', oc2: ok ? ok.secondary : '#c9ccd6',
    room1: road && ok ? ok.primary : k.primary, home: home, away: away, mates: mates, tag: card.eyebrow || '' };
}

// ─── practice: #play=buzzer, post, poster, clutch, stop, steal or block ─────────────────────────

/* THE OWNER TESTS IT HERE, and nothing links to it. A throwaway copy of the
   career on this device (or a new draft night, played on into its first
   season), a made-up card of the kind asked for, and the possession at once.
   No save is written: the copy is dropped when it ends. */
var PRACTICE = ['buzzer', 'post', 'poster', 'clutch', 'stop', 'steal', 'block'];
var LOOK_LINE = { drop: 'Their big drops back into the paint.', switch: 'They switch their center onto you.', chase: 'Their best defender is glued to you.', double: 'They send two at you on the catch.' };
var practiceOn = null;
function practiceLife(){
  var C = window.RTF_CAREER, UI = window.RTF_CAREER_UI, PG = window.RTF_PAGE;
  var cur = null;
  try { cur = UI && UI.state ? UI.state().cur : null; } catch (e) { cur = null; }
  if (cur && !cur.retired && cur.stage === 'nba' && cur.team && cur.season && cur.season.box && cur.season.box.length) return JSON.parse(JSON.stringify(cur));
  var rows = [], d = PG && PG.data;
  if (d && d.allPlayers) for (var k in d.allPlayers) rows.push(d.allPlayers[k]);
  var league = rows.length ? C.seedLeague(rows, null) : undefined;
  var L = C.newLife({ start: 'draft', seed: 'practice:' + Date.now(), league: league });
  var n = 0;
  while (!(L.team && L.season && L.season.box && L.season.box.length) && n++ < 400 && !L.retired) { if (L.pending.length) C.choose(L, 0); else C.step(L); }
  /* your player, if there is one on this device */
  if (cur) ['name', 'look', 'num', 'pos', 'ht', 'wt', 'age'].forEach(function(f){ if (cur[f] != null) L[f] = JSON.parse(JSON.stringify(cur[f])); });
  if (cur && cur.rt) L.rt = Object.assign({}, cur.rt);
  return L;
}
function practiceCard(L, kind){
  var C = window.RTF_CAREER, E = window.RTF_ENGINE;
  var key = 'practice:' + kind + ':' + Date.now(), h = B.hash(key);
  var clubs = (C.CLUBS || []).filter(function(c){ return c !== L.team; });
  var opp = clubs[h % Math.max(1, clubs.length)] || 'BOS';
  var nick = E && E.TEAM_NAMES ? E.TEAM_NAMES[opp] || opp : opp;
  var mates = [];
  try { mates = C.matesOf(L, L.team).filter(function(m){ return m.n !== L.name; }); } catch (e) { mates = []; }
  var mate = mates.length ? mates[h % Math.min(4, mates.length)] : null;
  var home = (h >>> 3) % 2;
  if (kind === 'clutch') {
    var looks = Object.keys(LOOK_LINE), look = looks[(h >>> 5) % looks.length];
    L.season = Object.assign({ awards: [], box: [] }, L.season || {}, { po: { cur: { round: 0, opp: opp, w: 3, l: 3, games: [1, 0, 1, 0, 1, 0] }, results: [], out: false } });
    return { id: 'clutch', kind: 'clutch', key: key, eyebrow: 'Practice · Game 7', scene: 'Game 7', title: "Tied, nine seconds, your ball. What's the play?",
      text: 'Against the ' + nick + '. ' + LOOK_LINE[look], ctx: { round: 0, opp: opp, home: home, look: look, mate: mate ? mate.n : 'A teammate', mateReal: mate && mate.real ? 1 : undefined },
      options: [{ label: 'Pull up for three' }, { label: 'Drive to the rim' }, { label: 'Hit the mid-range fadeaway' }, { label: 'Find the open man' }] };
  }
  var T = {
    buzzer: [P.KINDS.buzzer.title || 'Tied. Last shot. Who takes it?', 'Tied with the ' + nick + '. The ball finds you.', ['Take the shot yourself', 'Drive and kick it out']],
    post: ['Down one. You have him on the block.', 'They feed you on the left block against the ' + nick + '.', ['Back him down and score', 'Kick it out to a shooter']],
    poster: ['One man between you and the rim', 'A runout against the ' + nick + '. Their big is planted in the lane.', ['Rise up and dunk on him', 'Lay it in']],
    stop: ['Up one, last possession. Who guards him?', 'The ' + nick + ' clear out a side for their best scorer.', ['Guard him yourself', 'Send the double team']],
    steal: ['You know this play. Jump it?', 'The ' + nick + ' run the same swing pass you watched on film all week.', ['Jump the passing lane', 'Stay in your stance']],
    block: ["He thinks he's gone. Chase him?", 'A steal at the other end and a ' + nick + " guard's all alone.", ['Chase him down', 'Let it go']],
  }[kind];
  return { id: 'moment', kind: 'moment', key: key, eyebrow: 'Practice · vs ' + nick, title: T[0], text: T[1],
    ctx: { m: kind, opp: opp, plays: [kind, null], won: (h >>> 7) % 2, g: (L.season && L.season.g) || 40, home: home, mate: mate ? mate.n : 'A teammate', mateReal: mate && mate.real ? 1 : undefined },
    options: T[2].map(function(l){ return { label: l }; }) };
}
function practice(kind, pos){
  var C = window.RTF_CAREER;
  if (PRACTICE.indexOf(kind) < 0 || !C) return false;
  var L = practiceLife();
  /* a position asked for in the address (&pos=C) plays that position, at
     that position's height, so the owner can try a guard and a big */
  if (pos && (C.POS || []).indexOf(pos) >= 0 && pos !== L.pos) {
    L.pos = pos;
    var sz = C.POS_SIZE && C.POS_SIZE[pos];
    if (sz) { L.ht = sz.mid; L.wt = 0; }
  }
  var card = practiceCard(L, kind);
  L.pending.unshift(card);
  var k = C.colorsOf(L);
  var me = { look: L.ht > 0 ? Object.assign({}, L.look || B.lookFor(L.seed), { ht: L.ht, wt: L.wt }) : L.look || B.lookFor(L.seed), c1: k.primary, c2: k.secondary, num: L.num, age: L.age };
  if (window.RTF_WARD) { try { me = window.RTF_WARD.dress(me, 'court'); } catch (e) {} }
  var o = optsFor(L, card, me);
  if (!o) return false;
  var ov = document.getElementById('ps-practice');
  if (!ov) { ov = document.createElement('div'); ov.id = 'ps-practice'; ov.style.cssText = 'position:fixed;inset:0;z-index:96;background:#05070d;'; document.body.appendChild(ov); }
  document.documentElement.style.overflow = 'hidden';
  o.practice = true;
  o.tag = 'Practice · ' + card.title;
  o.resolve = function(ans){ try { return C.choose(L, ans.i, ans.extra); } catch (e) { return null; } };
  var close = function(){ practiceOn = null; var v = document.getElementById('ps-practice'); if (v) v.parentNode.removeChild(v); document.documentElement.style.overflow = ''; };
  o.done = close;
  o.again = function(){ practice(kind, pos); };
  practiceOn = play(ov, o);
  return true;
}
/* The address is read once the career and the players are there, and then
   taken off, so a reload is the front page again. */
function practiceLink(){
  var m = /^#play=(buzzer|post|poster|clutch|stop|steal|block)(?:&pos=(PG|SG|SF|PF|C))?$/i.exec(location.hash || '');
  if (!m) return;
  var kind = m[1].toLowerCase(), pos = m[2] ? m[2].toUpperCase() : null, tries = 0;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  (function go(){
    var PG = window.RTF_PAGE, ready = window.RTF_CAREER && PG && PG.data && PG.data.allPlayers;
    if (!ready && tries++ < 120) { setTimeout(go, 250); return; }
    practice(kind, pos);
  })();
}
window.addEventListener('hashchange', practiceLink);
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', practiceLink); else setTimeout(practiceLink, 0);

window.RTF_POSS_UI = {
  API_VERSION: 1, PRACTICE: PRACTICE,
  ok: function(){ return !!(window.RTF_POSSESSION && window.RTF_CAREER); },
  play: play, warm: warm, optsFor: optsFor, practice: practice, layout: layout,
  /* the checks: the floor and the arena, painted for a layout and a club's colours */
  floor: function(Ly, c1, c2, mine, theirs){ var cv = floorCanvas(Ly, c1, c2, mine, theirs); FLOORS = {}; return cv; },
  live: function(){ return LIVE; },
  /* the checks: how much of the floor the card's warm-up has painted (1 is all
     of it), and a floor painted a row at a time, to hold against one in one go */
  floorWarm: function(){ return FLOORJOB ? FLOORJOB.at() : Object.keys(FLOORS).length ? 1 : 0; },
  floorSliced: function(Ly, c1, c2, mine, theirs){ var j = floorPainter('', Ly, c1, c2, mine, theirs), cv; while (!(cv = j.step(0))) {} FLOORS = {}; return cv; },
  /* the line under a card's Play it button: what you will be doing */
  how: function(card){ var k = P.kindOf(card); return P.DKINDS && P.DKINDS[k] ? (k === 'block' ? 'One possession. Sprint, then time the block.' : k === 'steal' ? 'One possession. Read the pass. Jump it or stay home.' : 'One possession. Stay in front. Get a hand up.') : 'One possession. Move, pass, shoot.'; },
  /* the checks: a throwaway life and a made-up card, as practice makes them */
  practiceLife: practiceLife, practiceCard: practiceCard,
};
})();
