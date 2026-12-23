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
 * A BROADCAST CAMERA (the owner's call, 2026-12-23). A raised three-quarter
 * camera behind the play, the rim at the top: up on the stick is toward the
 * rim. The floor, the hoop and the stands are one real perspective (layout),
 * painted once as the widest shot, and the camera is a pan and a zoom inside
 * that picture, so a frame still costs one drawImage. It frames you, the ball,
 * the rim and your teammates in what the bar and the controls leave, eases in
 * on a shot, and a make is shown again. A man is scaled by how far off he is.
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
/* THE BUG: one bar over the picture, the two clubs, how it stands and the clock.
   A small arrow is the side with the ball. The card's title runs under it for
   the first few seconds and goes. */
'.ps-hud{position:absolute;left:0;right:0;top:0;height:50px;z-index:3;display:flex;flex-direction:column;align-items:center;padding-top:calc(8px + env(safe-area-inset-top,0px));font-family:var(--pixel,"Press Start 2P",monospace);pointer-events:none;}',
'.ps:before{content:"";position:absolute;left:0;right:0;top:0;height:120px;z-index:2;pointer-events:none;background:linear-gradient(180deg,rgba(5,7,13,.72),rgba(5,7,13,0));}',
'.ps:after{content:"";position:absolute;inset:0;z-index:2;pointer-events:none;background:radial-gradient(ellipse 85% 70% at 50% 46%,rgba(5,7,13,0) 55%,rgba(5,7,13,.5) 100%);}',
'.ps-bug{position:relative;flex:none;display:flex;align-items:stretch;height:32px;font-size:11px;line-height:1;background:#0b0e1a;box-shadow:0 0 0 2px #05070d,0 0 0 3px rgba(205,214,244,.35),0 6px 0 0 rgba(5,7,13,.45);}',
'.ps-bug span{position:relative;display:flex;align-items:center;padding:0 9px;white-space:nowrap;}',
'.ps-bug .tm,.ps-bug .op{padding:0 11px 0 13px;box-shadow:inset 0 -4px 0 0 rgba(5,7,13,.28);}',
'.ps-bug .tm{background:var(--c1);color:var(--ink1);}.ps-bug .op{background:var(--oc);color:var(--ink2);}',
'.ps-bug .has:before{content:"";position:absolute;left:4px;top:50%;margin-top:-4px;border:4px solid transparent;border-left-color:currentColor;border-right:0;}',
'.ps-bug .op{border-left:2px solid #05070d;}.ps-bug .cx{color:#cdd6f4;font-size:9px;}',
'.ps-tag{flex:none;margin-top:9px;max-width:min(92vw,560px);padding:5px 9px;box-sizing:border-box;font-size:8px;line-height:1.5;color:#cdd6f4;text-align:center;background:rgba(5,7,13,.78);transition:opacity .4s;}',
'.ps-tag:empty,.ps-tag.gone{opacity:0;}',
'.ps-bug .ps-clk{justify-content:center;min-width:46px;background:#ffd166;color:#05070d;}',
'.ps-clk b{font-size:14px;line-height:1;font-weight:400;}',
'.ps-bug .ps-clk.hot{background:#e02b2b;color:#fff;}',
'@media (prefers-reduced-motion:no-preference){.ps-clk.hot b{animation:psHot .5s steps(1) infinite;}}',
/* the replay: two bars and a word, in on the cut and out on it */
'.ps-rep{position:absolute;inset:0;z-index:4;pointer-events:none;visibility:hidden;}',
'.ps.rep .ps-rep{visibility:visible;}.ps.rep .ps-hud{visibility:hidden;}',
'.ps-rep i{position:absolute;left:0;right:0;height:11%;background:#05070d;transform:translateY(-101%);}.ps-rep i+i{bottom:0;transform:translateY(101%);}.ps-rep i:first-child{top:0;}',
'.ps.rep .ps-rep i{transform:none;transition:transform .22s cubic-bezier(.2,.8,.2,1);}',
'.ps-rep b{position:absolute;left:14px;top:calc(11% + 14px);padding:8px 11px;font:400 11px/1 var(--pixel,"Press Start 2P",monospace);text-transform:uppercase;color:var(--ink1);background:var(--c1);box-shadow:0 0 0 2px #05070d,0 0 0 3px rgba(205,214,244,.35);}',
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
'.ps-keys{position:absolute;left:50%;bottom:calc(10px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);font-family:var(--pixel,"Press Start 2P",monospace);font-size:8px;line-height:1.6;color:#cdd6f4;padding:4px 9px;background:rgba(5,7,13,.72);text-align:center;white-space:nowrap;pointer-events:none;}',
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
/* THE SAME MAN, TURNED. The rig is drawn from any side, so a man who runs is
   the poses he always had seen from where he is going: across the floor from
   his side, up it from behind, back down it from the front. */
var SIDE_YAW = 90, STEPS = ['walk0', 'walk1', 'walk2', 'walk3'], BOUNCE = ['dribble0', 'dribble1', 'dribble2', 'dribble3'];
function turnKit(k, yaw){
  if (k.o.yaw === yaw) return k;
  var c = k.turns || (k.turns = {});
  return c[yaw] || (c[yaw] = kit('turn', k.look, Object.assign({}, k.o, { yaw: yaw })));
}
function hasFrame(k, pose, R){ var key = k.key + '|' + pose; return !!(FINE[key + '|' + R] || COARSE[key]); }
var ME_POSES = ['block1', 'dribble0', 'dribble1', 'dribble2', 'dribble3', 'walk0', 'walk1', 'walk2', 'walk3', 'stand', 'shot0', 'shot1', 'shot2', 'shot3', 'shot4', 'cheer0', 'cheer1', 'sad0', 'dunk2', 'dunk3', 'dunk4'];
var MATE_POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'ball', 'shot1', 'shot2', 'shot3', 'shot4', 'cheer0'];
/* their five with the ball, when you are the one defending */
var OPP_POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'dribble0', 'dribble1', 'dribble2', 'dribble3', 'ball', 'shot0', 'shot1', 'shot2', 'shot3', 'shot4', 'cheer0', 'sad0'];
var DEF_POSES = ['block0', 'walk0', 'walk1', 'walk2', 'walk3', 'stand', 'block1', 'block2', 'sad2', 'sad0', 'cheer0'];

/* THE CAMERA. Device pixels throughout. It stands behind the play, up PITCH
   degrees and a few to one side (YAW), and looks at the top of the key: near
   men are bigger, far ones smaller, and the lines run together toward the rim.
   Heights are drawn a little tall (TALL), the way the men always were.

   layout() is the WIDEST SHOT, the whole play in what the bar and the controls
   leave. The floor is painted for it once and the camera (cameraTo) pans and
   zooms inside it. at(x, y, z) is a point of the floor, in feet, on that
   picture, with its scale: s device pixels a foot across, k how much shallower
   a foot is going away from the camera. R is the whole number of device pixels
   a cell of a man is traced at, C the same for a cell of the floor. */
var CELL_FT = 8.8, PAD_PHONE = 196, PAD_DESK = 112, HUD = 50;
var PITCH = 37, YAW = 9, FAR = 68, LOOK = { x: 0, y: 20 }, TALL = 1.36, ZMAX = 1.7;
function isDesk(w){ return w >= 760 && !(window.matchMedia && window.matchMedia('(pointer:coarse)').matches); }
/* A camera: FAR feet from the point it looks at, up `pitch`, round `yaw`, and
   how tall heights are drawn. This screen has one (ARENA). court.js has its own,
   from the corner, and hands it to the same painter (L.cam). */
function cameraAt(pitch, yaw, far, at, tall){
  var p = pitch * Math.PI / 180, a = yaw * Math.PI / 180, sa = Math.sin(a), ca = Math.cos(a), sp = Math.sin(p), cp = Math.cos(p);
  return { C: [at.x + far * sa * cp, at.y + far * ca * cp, far * sp], r: [ca, -sa], u: [-sa * sp, -ca * sp, cp], f: [-sa * cp, -ca * cp, -sp], zk: tall / cp };
}
var ARENA = cameraAt(PITCH, YAW, FAR, LOOK, TALL);
function project(L, x, y, z){
  var CAM = L.cam || ARENA;
  var qx = x - CAM.C[0], qy = y - CAM.C[1], qz = (z || 0) * CAM.zk - CAM.C[2];
  var D = qx * CAM.f[0] + qy * CAM.f[1] + qz * CAM.f[2], s = L.f0 / D;
  var v = qx * CAM.u[0] + qy * CAM.u[1] + qz * CAM.u[2];
  return { x: L.ox + s * (qx * CAM.r[0] + qy * CAM.r[1]), y: L.oy - s * v, s: s, D: D, k: (CAM.C[2] - (z || 0) * CAM.zk) / D };
}
function layout(w, h, dpr){
  var desk = isDesk(w), pad = desk ? PAD_DESK : PAD_PHONE;
  var dw = Math.max(1, Math.round(w * dpr)), dh = Math.max(1, Math.round(h * dpr));
  var top = Math.round((HUD + 4) * dpr), bot = dh - Math.round(pad * dpr);
  var L = { dw: dw, dh: dh, dpr: dpr, f0: 1, ox: 0, oy: 0 };
  /* what the widest shot has to hold: the corners, the wings, a trailer at
     half court, and the top of the glass */
  var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  [[-24.5, 3], [24.5, 3], [-23.5, 22], [23.5, 22], [0, 46], [0, 4, 15.2]].forEach(function(q){ var a = project(L, q[0], q[1], q[2] || 0); x0 = Math.min(x0, a.x); x1 = Math.max(x1, a.x); y0 = Math.min(y0, a.y); y1 = Math.max(y1, a.y); });
  var aw = dw - 8 * dpr, ah = Math.max(60 * dpr, bot - top);
  L.f0 = Math.min(aw / (x1 - x0), ah / (y1 - y0));
  L.ox = Math.round(dw / 2 - L.f0 * (x0 + x1) / 2);
  /* rows to spare on a tall phone go two thirds over the glass, to the stands */
  L.oy = Math.round(top - L.f0 * y0 + (ah - L.f0 * (y1 - y0)) * 0.62);
  var m = project(L, 0, 22), cell = m.s * TALL / CELL_FT;
  /* three on a phone, what it always traced: a fourth costs the workers near
     twice the time, and the men would stand coarse for longer to gain nothing
     an eye can see at that density */
  L.R = clamp(Math.round(cell * 1.3), 1, desk ? 4 : 3);
  L.C = clamp(Math.round(dpr), 1, 3) + (dpr < 1.5 ? 1 : 0);
  L.S = m.s; L.V = m.s * TALL; L.F = m.k; L.pad = pad; L.desk = desk; L.top = top; L.bot = bot;
  L.at = function(x, y, z){ return project(L, x, y, z); };
  return L;
}

// ─── the floor and the arena around it ──────────────────────────────────────

/* THE ARENA, IN PERSPECTIVE. Painted once a size, a cell at a time, into one
   offscreen canvas. Every cell is a line of sight from the camera: it lands on
   the floor (boards, the lane in the home colour, the lines, the apron, the
   far side of half court), on the boards around it, on the benches and the
   scorer's table, or on the stands, which climb away from the floor on three
   sides with people in them.

   THE LIGHT IS PAINTED, NOT COMPUTED: a warm pool on the half court in banded,
   Bayer dithered steps, the overhead lights shining back up off the lacquer,
   the board's glow on the floor under it, and stands that fall to navy and
   never to black. Nobody in the stands is a figure: a fan is a few cells of
   head, shirt and arms. */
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
function floorKey(Ly, c1, c2, mine, theirs){ return [Ly.dw, Ly.dh, Ly.C, Ly.f0, Ly.ox, Ly.oy, Ly.small ? 1 : 0, c1, c2, mine, theirs].join('|'); }
function floorCanvas(Ly, c1, c2, mine, theirs){
  var key = floorKey(Ly, c1, c2, mine, theirs);
  if (FLOORS[key]) return FLOORS[key];
  if (!FLOORJOB || FLOORJOB.key !== key) FLOORJOB = floorPainter(key, Ly, c1, c2, mine, theirs);
  var t0 = window.performance ? performance.now() : 0, big = FLOORJOB.step(1e9);
  if (t0) FLOOR_MS = Math.round(performance.now() - t0);
  return big;
}
/* the ball's four turns, traced before they are needed, one at a time: each is
   40ms on a slow phone, and they were traced as the ball first turned in play */
var BALLS = {};
function ballArt(spin, R){ BALLS[spin + '|' + R] = 1; return B.propCanvas('ball', { spin: spin, r: 5, w: 12, h: 12, res: R }); }
function nextBall(R){ for (var i = 0; i < 4; i++) if (!BALLS[i + '|' + R]) { ballArt(i, R); return false; } return true; }
function warmFloor(Ly, c1, c2, mine, theirs){
  var key = floorKey(Ly, c1, c2, mine, theirs), ric = window.requestIdleCallback;
  if (!ric || LIVE) return;
  ric(function balls(dl){ if (!LIVE && !(dl.timeRemaining() > 8 && nextBall(Ly.R))) ric(balls); });
  if (FLOORS[key]) return;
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
/* letters five cells high for the board at the baseline: our own name on it */
var GLYPH = { R: ['110', '101', '110', '101', '101'], U: ['101', '101', '101', '101', '111'], N: ['1001', '1101', '1011', '1001', '1001'], T: ['111', '010', '010', '010', '010'], H: ['101', '101', '111', '101', '101'], E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'], L: ['100', '100', '100', '100', '111'], O: ['111', '101', '101', '101', '111'], ' ': ['00', '00', '00', '00', '00'],
  0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '111', '001', '111'], 4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'], 6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '111'], '.': ['0', '0', '0', '0', '1'] };
function wordRows(w){ var out = ['', '', '', '', '']; String(w).split('').forEach(function(ch){ var gl = GLYPH[ch] || GLYPH[' ']; for (var i = 0; i < 5; i++) out[i] += gl[i] + '0'; }); return out; }
var SIGN = wordRows('RUN THE FLOOR');
/* where the arena's walls are, in feet: the board behind the baseline, the
   boards down the sides, the benches in front of them, how high a board is */
var YB = -9, XB = 34, XS = 30.4, HB = 2.7, HS = 2.4, RISE = 0.62;
function floorPainter(key, Ly, c1, c2, mine, theirs){
  var Q = Ly.C, cw = Math.ceil(Ly.dw / Q), ch = Math.ceil(Ly.dh / Q);
  /* Math.hypot is slow in a loop over every cell of a screen */
  var sq = function(a, b){ return Math.sqrt(a * a + b * b); }, abs = Math.abs;
  var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  var c = cv.getContext('2d'), img = c.createImageData(cw, ch), d = img.data;
  var hr = function(r){ return r.map(rgb); };
  var wood = hr(B.ramp('#c9904f')), paint = hr(B.ramp(mix(c1, '#c48a52', 0.18))), apron = hr(B.ramp(mix(c1, '#1a1f33', 0.42))), ink = rgb('#f6f0de');
  var home = hr(B.ramp(c1)), ours = hr(B.ramp(mine || c1)), away = hr(B.ramp(theirs || '#3a4566')), trim = hr(B.ramp(c2 || '#ffffff'));
  var NAVY = rgb('#141829'), DEEP = rgb('#121624'), seat = rgb(mix(c1, '#2a3150', 0.5)), seatLo = rgb(mix(c1, '#1b2036', 0.75)), step = rgb('#39415f'), strip = rgb(mix(c1, '#151a2c', 0.8));
  var dark = rgb('#1a2036'), table = hr(B.ramp('#b9b2a2')), LED = [rgb(mix(c1, '#05070d', 0.55)), home[2], home[4]];
  /* the crowd wears the home colours more than any other, and sits a step
     quieter than the men: every shirt is pulled toward the seats */
  var pull = function(q, k){ return [q[0] + (seat[0] - q[0]) * k, q[1] + (seat[1] - q[1]) * k, q[2] + (seat[2] - q[2]) * k]; };
  var SHIRT = [home[3], home[2], home[3], home[4], trim[2], trim[3], home[2], rgb('#e9ecf2'), rgb('#59627f'), rgb('#7f8bb3'), rgb('#b0563c'), rgb('#3f6d5b')].map(function(q){ return pull(q, 0.26); });
  var HEAD = (B.SKINS ? B.SKINS.map(rgb) : [rgb('#c88c60'), rgb('#8b5735'), rgb('#efc39f'), rgb('#6c4027')]).map(function(q){ return pull(q, 0.12); });
  var HAIR = [rgb('#1b1714'), rgb('#2b1d14'), rgb('#4a3020'), rgb('#8a6a3c'), rgb('#6d6a68'), home[2]].map(function(q){ return pull(q, 0.12); });
  var HJ = {}, HK = {}, WALL = [rgb(mix(c1, '#4a5068', 0.86)), rgb(mix(c1, '#5b6280', 0.88))];
  var put = function(i, r, g, b){ d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; };
  /* where it is seen from, and how big the people and the boards are against
     the floor (court.js draws its floor small under big men) */
  var CAM = Ly.cam || ARENA, corner = !!Ly.cam, pm = Ly.people || 1, hb = HB * (Ly.boards || 1), hs = HS * (Ly.boards || 1), small = !!Ly.small, xb = Ly.wall || XB, xs = xb - XB + XS, thin = Ly.line || 0.17;
  /* from a corner a row runs across the screen on a slope: he still sits up straight */
  var lean = corner ? 0.49 : 0;
  var RIM = P.RIM, Cx = CAM.C[0], Cy = CAM.C[1], Cz = CAM.C[2], f0 = Ly.f0;

  /* a fan: u along the row in feet, v up the slope in feet. A row is 3 feet
     and the one in front hides his legs. An aisle runs up every 24 feet. */
  function fan(u, v){
    var au = u - Math.floor(u / 24) * 24;
    if (au < 1.9) { var sv = v / 1.5; return sv - Math.floor(sv) < 0.45 ? step : seatLo; }
    var row = Math.floor(v / 3), fv = v - row * 3, uu = u + (row & 1) * 1.05 - lean * fv, col = Math.floor(uu / 2.1), h = ih(row * 7 + 3, col), du = uu - col * 2.1 - 1.05 + ((h & 15) - 7) * 0.022, a = abs(du);
    if (h % 100 >= 90) return fv < 1.7 && a < 0.82 ? (fv > 1.45 ? home[1] : seat) : seatLo;
    fv += ((h >>> 5) & 7) * 0.03;
    var hv = fv - 2.2, hd = du * du + hv * hv * 0.86;
    if (hd < 0.215) return hv > 0.12 || hd > 0.16 && hv > -0.1 ? HAIR[(h >>> 9) % HAIR.length] : HEAD[(h >>> 13) % HEAD.length];
    /* one in seven has his hands up */
    if ((h >>> 17) % 7 === 0 && a > 0.62 && a < 0.92 && fv > 1.2 && fv < 2.9) return HEAD[(h >>> 13) % HEAD.length];
    if (a < 0.86 && fv < 1.78 - a * a * 0.42) { var q = SHIRT[(h >>> 20) % SHIRT.length]; return a > 0.62 ? [q[0] * 0.74, q[1] * 0.74, q[2] * 0.74] : q; }
    return seatLo;
  }
  /* the stands up a wall: u along it, w feet up the slope */
  function stands(u, w, cx, cy, i, away2){
    var col, lit = 1; u /= pm; w /= pm;
    /* a school gym: a few rows of bleachers, then a block wall with a stripe */
    if (small && w > 13.5) {
      var bk = Math.floor(w / 1.1), sm = w / 1.1 - bk < 0.1 || (u + (bk & 1) * 1.2) / 2.4 - Math.floor((u + (bk & 1) * 1.2) / 2.4) < 0.05;
      col = w < 14.2 ? table[1] : w > 19 && w < 21.5 ? (w > 20.7 && w < 21 ? trim[2] : home[2]) : sm ? WALL[0] : WALL[1];
    } else if (w < 0.9) col = w < 0.4 ? table[1] : dark;
    else if (w > 24 && w < 27.4) {
      /* the ribbon between the decks */
      var ru = Math.floor(u / 1.5);
      col = w < 24.6 || w > 26.8 ? dark : (ru % 6 + 6) % 6 < 3 ? LED[2] : LED[1]; lit = 1.25;
    } else { col = fan(u, w > 27 ? w - 27.4 : w - 0.9); }
    var v = w > 27 ? 0.5 - (w - 27) * 0.011 : 0.98 - w * 0.0135;
    var k = lit * (0.24 + 0.7 * band(Math.max(0.05, v - away2), 7, cx, cy));
    put(i, Math.max(DEEP[0], NAVY[0] + (col[0] - NAVY[0]) * k), Math.max(DEEP[1], NAVY[1] + (col[1] - NAVY[1]) * k), Math.max(DEEP[2], NAVY[2] + (col[2] - NAVY[2]) * k));
  }
  /* the board at the floor's edge: u along it, z up it. Our name on the baseline. */
  function board(u, z, named){
    if (z > HB - 0.25 || z < 0.15) return dark;
    var s = Math.floor(u / 24), lu = u - s * 24;
    if (named) {
      /* our name, a plain panel, our name: the hoop stands in front of the plain one */
      if (lu > 5 && lu < 19) {
        var gx = Math.floor((lu - 12 + SIGN[0].length * 0.125) / 0.25), gy = 4 - Math.floor((z - 0.6) / 0.3);
        if (gy >= 0 && gy < 5 && gx >= 0 && SIGN[gy].charAt(gx) === '1') return ink;
      }
      return z < 0.32 || z > HB - 0.42 ? LED[2] : lu < 1 || lu > 23 ? LED[1] : LED[0];
    }
    return z < 0.32 || z > HB - 0.42 ? LED[2] : Math.floor(u / 6) & 1 ? LED[1] : LED[0];
  }
  /* the benches and the scorer's table, standing: u is how far from the
     baseline, right is their side. Warm-up tops hang on some of the chairs. */
  function side(u, z, right){
    if (u > 27.5) { if (z > HS - 0.3) return table[3]; return z < 0.3 ? dark : z > 1.5 && z < 1.8 ? LED[2] : Math.floor((u - 27.5) / 3) & 1 ? LED[1] : LED[0]; }
    var r = right ? away : ours, n = Math.floor(u / 2.4), lu = u / 2.4 - n;
    if (z < 0.9) return dark;
    if (z < 1.15) return r[0];
    if (lu < 0.14) return dark;
    return z > HS - 0.22 ? r[4] : ih(n, right ? 9 : 4) % 4 === 0 && z > 1.6 ? trim[3] : lu > 0.86 ? r[1] : r[2];
  }
  function glow(x, y, gx, gy, rx, ry){ var ax = (x - gx) / rx, ay = (y - gy) / ry, q = ax * ax + ay * ay; return q >= 1 ? 0 : (1 - q) * (1 - q); }

  function row(cy){
    var py = (cy + 0.5) * Q, b = (Ly.oy - py) / f0;
    var dz = Math.min(-0.02, CAM.f[2] + CAM.u[2] * b), bx = CAM.f[0] + CAM.u[0] * b, by = CAM.f[1] + CAM.u[1] * b;
    var t = -Cz / dz, sgn = 0;
    /* a cell in feet here, across and going away: a line is a third of a foot, never thinner than a cell */
    var fx = Q * t / f0, fy = fx * t / Cz, wx = Math.max(thin, fx * 0.52), wy = Math.max(thin, fy * 0.52);
    /* from a corner a line can run either way on the screen */
    if (corner) wx = wy = Math.max(thin, fx * 0.6);
    for (var cx = 0; cx < cw; cx++) {
      var i = (cy * cw + cx) * 4, a = ((cx + 0.5) * Q - Ly.ox) / f0, dx = bx + CAM.r[0] * a, dy = by + CAM.r[1] * a;
      var x = Cx + t * dx, y = Cy + t * dy, ax = abs(x), col = null, u, z, te;
      /* the benches and the table stand in front of what is behind them */
      if (ax > xs && dx * x > 0) {
        sgn = x < 0 ? -1 : 1; te = (sgn * xs - Cx) / dx; z = (Cz + te * dz) / CAM.zk; u = Cy + te * dy;
        if (te > 0 && z > 0 && z < hs && u > 4 && u < 46 && (col = side((u - 4) / pm + (corner ? 10 : 0), z * HS / hs, sgn > 0))) { put(i, Math.max(DEEP[0], col[0] * 0.86), Math.max(DEEP[1], col[1] * 0.86), Math.max(DEEP[2], col[2] * 0.86)); continue; }
      }
      /* a camera outside the bowl looks in over its near walls: only a far one is hit */
      if ((y < YB && dy < 0) || (ax > xb && dx * x > 0)) {
        /* past the edge of the bowl: which wall the line of sight left by */
        var tb = dy < 0 ? (YB - Cy) / dy : 1e9, ts = dx < 0 ? (-xb - Cx) / dx : dx > 0 ? (xb - Cx) / dx : 1e9, back = tb < ts;
        te = back ? tb : ts; sgn = dx < 0 ? -1 : 1; z = (Cz + te * dz) / CAM.zk;
        if (z < hb) {
          col = corner ? board(24 - (Cy + te * dy) / pm, z * HB / hb, true) : board((back ? Cx + te * dx : Cy + te * dy) + (back ? 24 : 0), z, back);
          put(i, Math.max(DEEP[0], col[0]), Math.max(DEEP[1], col[1]), Math.max(DEEP[2], col[2])); continue;
        }
        /* the slopes: from the top of the board, RISE feet up for each foot back */
        var hz = hb * CAM.zk, t1 = ((YB - Cy) * RISE + hz - Cz) / (dz + dy * RISE), t2 = ((sgn * Cx - xb) * RISE + hz - Cz) / (dz - sgn * dx * RISE);
        if (t1 <= 0 || dy >= 0) t1 = 1e9; if (t2 <= 0) t2 = 1e9;
        back = t1 < t2; te = Math.min(t1, t2);
        stands(back ? Cx + te * dx : Cy + te * dy, (back ? YB - (Cy + te * dy) : sgn * (Cx + te * dx) - xb) * 1.177, cx, cy, i, back ? Math.max(0, abs(Cx + te * dx) - 26) * 0.005 : 0.1);
        continue;
      }
      var r0, g1, b2, W = 25, inb = ax <= W && y >= 0;
      /* where a wall is set back (court.js) the apron runs out to the benches */
      if (ax > (corner && x < 0 ? Math.max(28.6, xs - 2.4) : 28.6) || y < -5.2) { r0 = strip[0]; g1 = strip[1]; b2 = strip[2]; }
      else {
        /* the boards run up the floor, each its own shade, with a seam and a joint */
        var bnd = Math.floor((x + 40) / 0.8), hj = HJ[bnd]; if (hj == null) hj = HJ[bnd] = B.hash(bnd * 31) % 37;
        var hrow = HK[bnd] || (HK[bnd] = []), yb = Math.floor((y + 50 + hj * 0.3) / 7), hv = hrow[yb]; if (hv == null) hv = hrow[yb] = B.hash(bnd * 977 + yb) % 5;
        var seam = (x + 40) / 0.8 - bnd < Math.min(0.5, fx / 0.8) && fx < 0.5, rr = sq(x - RIM.x, y - RIM.y);
        var lane = ax < 8 && y >= 0 && y < 19, mark = y > 41 && sq(x, y - 47) < 6;
        var bs = !inb ? apron : lane || mark ? paint : wood, lite = bs[3], mid = bs[2];
        /* inside the arc the wood is stained a shade deeper, so the three reads at a glance */
        var k0 = hv * 0.1 + (seam ? 0.34 : 0) + (bs === wood && (rr < 23.75 && ax < 22) ? 0.3 : 0);
        r0 = lite[0] + (mid[0] - lite[0]) * k0; g1 = lite[1] + (mid[1] - lite[1]) * k0; b2 = lite[2] + (mid[2] - lite[2]) * k0;
        var line = inb && (y < wy * 2 || ax > W - wx * 2 || abs(y - 47) < wy
          || (abs(ax - 8) < wx && y <= 19) || (abs(y - 19) < wy && ax <= 8) || (abs(ax - 22) < wx && y <= 14.2)
          || abs(sq(x, y - 47) - 6) < wx || (y > 14.2 && abs(rr - 23.75) < (ax > 16 ? wx : Math.max(wx, wy * (y - RIM.y) / 23.75)))
          || (y >= RIM.y && abs(rr - 4) < wx));
        if (!line && inb) { var fc = sq(x, y - 19); line = abs(fc - 6) < Math.max(wx, wy * 0.8) && (y > 19 || Math.floor(Math.atan2(x, 19 - y) * 4.8 + 20.5) & 1); }
        if (line) { r0 += (ink[0] - r0) * 0.9; g1 += (ink[1] - g1) * 0.9; b2 += (ink[2] - b2) * 0.9; }
      }
      /* the pool over the half court, and the lights overhead shining back off the lacquer */
      var pl = 1 - Math.min(1, sq(x / 40, (y - 20) / 34)), lv = band(pl * 1.25, 8, cx, cy), m = 0.6 + 0.46 * lv;
      var sh = glow(x, y, -11, 27, 5, 12) + glow(x, y, 11, 27, 5, 12) + glow(x, y, -19, 13, 4, 9) + glow(x, y, 19, 13, 4, 9) + glow(x, y, 0, 38, 7, 9) * 0.8;
      sh = sh > 0 ? band(sh, 8, cx, cy) * 34 : 0;
      r0 = r0 * m + sh; g1 = g1 * m + sh * 0.93; b2 = b2 * m + sh * 0.78;
      /* and the board's own light, lying on the floor under it */
      var near = corner ? 13 - xb - x : 5 - y;
      if (near > 0) { var bl = band(near / 14 * (0.7 + 0.3 * Math.sin(x * 0.9)), 6, cx, cy) * 0.55; r0 += (LED[2][0] - r0) * bl; g1 += (LED[2][1] - g1) * bl; b2 += (LED[2][2] - b2) * bl; }
      put(i, Math.max(DEEP[0], r0), Math.max(DEEP[1], g1), Math.max(DEEP[2], b2));
    }
  }
  var at = 0;
  return { key: key, warming: false, at: function(){ return at / ch; },
    /* paint rows for up to `ms`, and hand back the floor once it is whole */
    step: function(ms){
      var t1 = Date.now() + ms;
      while (at < ch) { row(at++); if (at < ch && Date.now() >= t1) return null; }
      c.putImageData(img, 0, 0);
      var big = document.createElement('canvas'); big.width = Ly.dw; big.height = Ly.dh;
      var b = big.getContext('2d'); b.imageSmoothingEnabled = false; b.drawImage(cv, 0, 0, cw * Q, ch * Q);
      if (!corner) { FLOORS = {}; FLOORS[key] = big; FLOORJOB = null; FLOOR_N++; }
      return big;
    } };
}

/* the crowd in strips, each on its own beat: a and b are the two ends of the
   top of the board in front of them, t seconds, amt feet */
function hop(g, pic, a, b, W, n, t, amt){
  for (var i = 0, w = W / n; i < n; i++) {
    var x = Math.floor(i * w), x2 = Math.floor((i + 1) * w), mx = (x + x2) / 2; if (mx < a.x || mx > b.x) continue;
    var yb = Math.floor(a.y + (b.y - a.y) * (mx - a.x) / (b.x - a.x)), h = B.hash('hop' + i) % 628 / 100, up = Math.round(Math.abs(Math.sin(t * 7.5 + h)) * amt * a.s);
    if (up > 0 && yb > up) g.drawImage(pic, x, up, x2 - x, yb - up, x, 0, x2 - x, yb - up);
  }
}
/* cameras going off up there: a few white cells for a blink, above yb */
function bulbs(g, t, n, W, yb, u){
  var b = Math.floor(t * 9);
  if (t * 9 - b > 0.45) return;
  g.fillStyle = 'rgba(255,255,255,.9)';
  for (var i = 0; i < n; i++) { var h = B.hash('fl' + b + ':' + i), x = Math.floor((h % 997) / 997 * W / u) * u, y = Math.floor(((h >>> 10) % 991) / 991 * yb * 0.9 / u) * u; g.fillRect(x, y - u, u, u * 3); g.fillRect(x - u, y, u * 3, u); }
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
    + '<div class="ps-hud"><div class="ps-bug"><span class="tm' + (DEFM ? '' : ' has') + '">' + esc(o.home || 'YOU') + '</span><span class="op' + (DEFM ? ' has' : '') + '">' + esc(o.away || 'OPP') + '</span><span class="cx">' + esc(CTX_WORD[kind] || '') + '</span><span class="ps-clk"><b>0.0</b></span></div>'
    + '<div class="ps-tag">' + esc(o.tag || '') + '</div></div><div class="ps-rep" aria-hidden="true"><i></i><i></i><b>Replay</b></div>'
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
  var tagEl = $('.ps-tag');
  var pad = $('.ps-pad'), zone = $('.ps-zone'), base = $('.ps-base'), knob = $('.ps-knob');
  var bShoot = $('.ps-shoot'), bPass = $('.ps-pass'), endEl = $('.ps-end');
  var bMv = [].slice.call(root.querySelectorAll('.ps-mv'));

  var R = 1, Ly = null, floor = null, dead = false, balls = false, SLICES = 0, raf = 0, last = 0, acc = 0, slow = 1 / 60;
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
  /* the bug wears what they wear: a club in its road white is white on it too */
  root.style.setProperty('--oc', o.oc || '#3a4566'); root.style.setProperty('--ink2', B.inkOn(o.oc || '#3a4566'));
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
    if (phase === 'replay') { e.preventDefault(); e.stopPropagation(); if (!e.repeat && RP && RP.t > 0.1) endReplay(); return; }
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
    keysEl.hidden = !L2.desk;
    root.querySelectorAll('.ps-k').forEach(function(x){ x.hidden = !L2.desk; });
    if (Ly && L2.dw === Ly.dw && L2.dh === Ly.dh) return;
    Ly = L2; R = Ly.R; VW.on = false;
    cv.width = Ly.dw; cv.height = Ly.dh; cv.style.width = (Ly.dw / dpr) + 'px'; cv.style.height = (Ly.dh / dpr) + 'px';
    /* pressed before the card's warm-up was through: the rest is painted a few
       rows a frame behind "Your ball", never in one go (layFloor) */
    if (phase === 'ready') { floor = null; layFloor(0); } else floor = floorCanvas.apply(null, floorOf(o, Ly));
    restStick();
    [[meKit, DEFM ? DEF_POSES : ME_POSES], [defKit, DEFM ? OPP_POSES : DEF_POSES]].forEach(function(p){ warmKit(p[0], p[1], R); });
    mateKits.forEach(function(k){ if (k) warmKit(k, DEFM ? DEF_POSES : MATE_POSES, R); });
    /* and turned, behind everything the play cannot start without */
    [OFF_YAW, SIDE_YAW, DEF_YAW].forEach(function(yaw){
      if (meKit.o.yaw !== yaw) warmKit(turnKit(meKit, yaw), DEFM ? STEPS : BOUNCE.concat(STEPS), R);
      [defKit].concat(mateKits).forEach(function(k){ if (k && k.o.yaw !== yaw) warmKit(turnKit(k, yaw), k === defKit && DEFM ? STEPS.concat(BOUNCE) : STEPS, R); });
    });
    if (st.role === 'big') warmKit(meBack, ['dribble0', 'dribble1', 'dribble2', 'dribble3'], R);
  }
  function layFloor(ms){
    var a = floorOf(o, Ly), key = floorKey.apply(null, a);
    if (!FLOORS[key]) {
      if (!FLOORJOB || FLOORJOB.key !== key) FLOORJOB = floorPainter.apply(null, [key].concat(a));
      if (ms) { var t0 = performance.now(); FLOORJOB.step(ms); FLOOR_MS = Math.round(performance.now() - t0); }
    }
    floor = FLOORS[key] || null;
  }
  var ro = window.ResizeObserver ? new ResizeObserver(fit) : null;
  if (ro) ro.observe(root); else window.addEventListener('resize', fit);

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
    if (at) { FX.wordAt = null; wordOver(at);
    } else { fbk.style.left = ''; fbk.style.top = ''; }
    clearTimeout(fbk._t); fbk._t = setTimeout(function(){ fbk.hidden = true; }, at ? 900 : 700);
  }
  /* the word stays over him while the camera moves */
  function wordOver(at){
    var hw = fbk.offsetWidth / 2 + 6, ww = root.clientWidth || window.innerWidth, w = FX.wordAt;
    var lx = Math.round(clamp(at.x, hw, Math.max(hw, ww - hw))), ty = Math.round(Math.max(HUD + 14 + fbk.offsetHeight, at.y));
    if (w && w.x === lx && w.y === ty) return;
    fbk.style.left = lx + 'px'; fbk.style.top = ty + 'px'; FX.wordAt = { x: lx, y: ty };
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
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60; if (last) slow += ((now - last) / 1000 - slow) * 0.08; last = now; fdt = dt;
    if (phase === 'ready') {
      readyT -= dt;
      if (!floor) { layFloor(10); SLICES++; } else if (!balls) balls = nextBall(R);
      if (readyT <= 0 && floor && balls) { phase = 'play'; callEl.textContent = ''; }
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
    } else if (phase !== 'replay') resT += dt;
    if (phase === 'replay') drawReplay(dt);
    else if (!floor) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#121624'; g.fillRect(0, 0, Ly.dw, Ly.dh); }
    else { animate(dt); draw(); }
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
        /* every figure is drawn facing right, from the front as from behind: the
           defense was turned the wrong way round, its back to the ball */
        else if (watch) { if (Math.abs(bx - m.x) > 1.5) a.flip = bx < m.x; }
        else if (Math.abs(m.vx || 0) > 1.2) a.flip = m.vx < 0;
        /* the side of him the camera sees: where he is going, once he has gone
           that way for a beat, so a jab step never spins him */
        var want = 0, vx = m.vx || 0, vy = m.vy || 0;
        if (!watch && sp > 4 && phase === 'play') want = Math.abs(vx) > Math.abs(vy) * 1.2 ? SIDE_YAW : vy < 0 ? OFF_YAW : DEF_YAW;
        if (want === a.want) a.wait = (a.wait || 0) + dt; else { a.want = want; a.wait = 0; }
        if (a.wait > 0.1) a.yaw = want;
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

  /* ── the camera ──
     A pan and a zoom inside the widest shot (layout), eased. It holds a box of
     what matters now in the space the bar and the controls leave: you, the
     ball, the rim and your teammates while you play, the shooter and the rim
     once a shot is held, whoever made the play after it. You, the ball and
     the basket are never let off the edge, whatever the easing is behind on. With reduced
     motion it is the widest shot and it holds still. */
  var VW = { z: 1, x: 0, y: 0, on: false, kick: 0 };
  function cellAt(p){ return p.s * TALL / CELL_FT; }
  /* the call is said across the bottom once the ball is gone: the picture stays over it */
  function callRoom(){ return phase === 'result' ? 74 * Ly.dpr : 0; }
  function boxOf(pts){
    var b = [1e9, 1e9, -1e9, -1e9];
    var add = function(x, y){ b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); };
    pts.forEach(function(q){
      if (q.rim) { var g0 = Ly.at(-3, 4, 14.9), g1 = Ly.at(3, 4, 9); add(g0.x, g0.y); add(g1.x, g1.y); return; }
      if (q.px) { add(q.x - q.r, q.y - q.r); add(q.x + q.r, q.y + q.r); return; }
      var p = Ly.at(q.x, q.y), cl = cellAt(p); add(p.x - 15 * cl, p.y - 66 * cl - (q.jump || 0) * p.s * TALL); add(p.x + 15 * cl, p.y + 5 * cl);
    });
    return b;
  }
  function viewFor(b, zmax){
    var rw = Ly.dw - 16 * Ly.dpr, rh = Ly.bot - callRoom() - Ly.top, z = clamp(Math.min(rw / (b[2] - b[0]), rh / (b[3] - b[1])), 1, zmax);
    return { z: z, x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 };
  }
  /* where the picture sits for a view: never past its own edge */
  function txOf(v){ return { z: v.z, x: clamp(Ly.dw / 2 - v.x * v.z, Ly.dw - Ly.dw * v.z, 0), y: clamp((Ly.top + Ly.bot - callRoom()) / 2 - v.y * v.z, Ly.dh - Ly.dh * v.z, 0) }; }
  function wanted(men){
    var by = {}; men.forEach(function(m){ by[m.side + m.i] = m; });
    var mine = by[ME], pts = [], zmax = 1.5, rate = 2.6;
    if (phase === 'ready' || phase === 'play') {
      if (!DEFM && IN.holding) { pts = [mine, { rim: 1 }]; rate = 2; zmax = VW.hold || (VW.hold = Math.min(ZMAX, VW.z * 1.16)); }
      else { VW.hold = 0; /* on a runout the men trailing the play are left behind it */
        for (var i = 0; i < 5; i++) { var om = by['off' + i]; if (i === st.ball.at || om.y < (st.set && st.set.run ? 30 : 60)) pts.push(om); }
        pts.push(mine, { rim: 1 }); if (phase === 'ready') rate = 1.8; }
    } else if (out && out.e.kind === 'shot' && resT < out.land + 0.35) { pts = [by['off' + out.shooter] || mine, { rim: 1 }]; if (BQ) pts.push({ px: 1, x: BQ.x, y: BQ.y, r: 8 * BQ.c }); zmax = ZMAX; rate = 3.4; }
    else { var star = out && out.thief != null ? by['def' + out.thief] : out && out.shooter > 0 && !DEFM ? by['off' + out.shooter] : mine; pts = [star]; if (star !== mine && !DEFM) pts.push(mine); zmax = ZMAX; rate = 2.2; }
    return { v: viewFor(boxOf(pts), zmax), rate: rate, hold: mine };
  }
  function cameraTo(men, dt){
    if (REDUCED) { VW.z = 1; VW.x = Ly.dw / 2; VW.y = Ly.dh / 2; VW.on = true; return txOf(VW); }
    var w = wanted(men);
    if (!VW.on) { VW.on = true; VW.z = 1; VW.x = w.v.x; VW.y = w.v.y; }
    var k = 1 - Math.exp(-w.rate * dt);
    /* out quicker than in: a play that spreads is never cut off by the easing */
    VW.z += (w.v.z - VW.z) * (w.v.z < VW.z ? 1 - Math.exp(-7 * dt) : k); VW.x += (w.v.x - VW.x) * k; VW.y += (w.v.y - VW.y) * k;
    var t = txOf(VW);
    /* the basket, whoever has the ball, and last of all you, are always in it */
    if (phase === 'play') {
      var keep = [{ rim: 1 }, w.hold], bh = st.ball.at != null ? men.filter(function(m){ return m.side === 'off' && m.i === st.ball.at; })[0] : null;
      if (bh && bh !== w.hold) keep.splice(1, 0, bh);
      keep.forEach(function(m){
        var b = boxOf([m]), e = 6 * Ly.dpr, l = b[0] * t.z + t.x - e, r = b[2] * t.z + t.x - (Ly.dw - e), u = b[1] * t.z + t.y - Ly.top, d = b[3] * t.z + t.y - Ly.bot;
        var sx = l < 0 ? -l : r > 0 ? -r : 0, sy = u < 0 ? -u : d > 0 ? -d : 0;
        if (sx || sy) { VW.x -= sx / t.z; VW.y -= sy / t.z; t = txOf(VW); }
      });
    }
    if (VW.kick > 0) { VW.kick = Math.max(0, VW.kick - dt); t.y = clamp(t.y + Math.round(Math.sin(VW.kick * 70) * VW.kick * 22 * Ly.dpr), Ly.dh - Ly.dh * t.z, 0); }
    return t;
  }

  /* ── drawing ──
     Everything is drawn in the picture's own pixels and the camera is the
     canvas's transform, so a man, the ball and the lines can never disagree
     about where the floor is. */
  /* the longest a man has held a frame for his next one, in ms (the checks) */
  var HOLD = 0;
  /* who is where, in what frame, this instant */
  function menNow(){
    var men = [];
    ['off', 'def'].forEach(function(side){ for (var i = 0; i < 5; i++) {
      var k = kitOf(side, i), pose = poseOf(side, i), a = anim[side][i], pl = placeOf(side, i);
      /* turned the way he runs, once that side of him is back from the workers */
      if (a.yaw && phase === 'play' && /^(walk|dribble)/.test(pose) && !(side === 'off' && i === 0 && !DEFM && (IN.holding || st.move || st.backing))) {
        var tk = turnKit(k, a.yaw); if (tk === k || hasFrame(tk, pose, R)) k = tk;
      }
      /* his frame, or the one he was in until it is back from the workers, or
         (the first time he is drawn) his stand, painted here if it has to be */
      var sp = sprite(k, pose, R, false);
      if (sp) { a.held = sp; a.since = 0; }
      else if (a.held) { sp = a.held; var tn = performance.now(); if (!a.since) a.since = tn; HOLD = Math.max(HOLD, tn - a.since); }
      else sp = a.held = sprite(k, 'stand', R, true);
      men.push({ side: side, i: i, k: k, pose: pose, flip: a.flip, sp: sp, x: pl.x, y: pl.y, jump: pl.jump });
    } });
    return men;
  }
  function placeMan(m){
    var p = Ly.at(m.x, m.y), c = cellAt(p), lift = m.jump * p.s * TALL;
    return { fx: p.x, fy: p.y, c: c, s: p.s, F: p.k, D: p.D, lift: lift, top: p.y - 61 * c - lift, pose: m.pose, flip: m.flip, k: m.k, sp: m.sp };
  }
  function blit(d, sy){
    g.save();
    /* a stand-in is cells, and stays cells: only a fine trace is smoothed */
    g.imageSmoothingEnabled = d.sp.s === 1;
    if (d.flip) { g.translate(d.fx * 2, 0); g.scale(-1, 1); }
    if (sy) { g.translate(0, d.fy + d.lift * 0.5); g.scale(1, -sy); g.drawImage(d.sp.cv, d.fx - 22 * d.c, -61 * d.c, 44 * d.c, 64 * d.c); }
    else g.drawImage(d.sp.cv, d.fx - 22 * d.c, d.top, 44 * d.c, 64 * d.c);
    g.restore();
  }
  function shade(d){
    /* the shadow: a patch on the floor, smaller and fainter in the air */
    var sw = Math.max(4, 11.5 * d.c - d.lift * 0.08);
    g.fillStyle = 'rgba(8,6,14,' + Math.max(0.14, 0.42 - d.lift / (400 * d.c)).toFixed(2) + ')';
    g.beginPath(); g.ellipse(d.fx, d.fy - d.c, sw, sw * d.F * 0.62, 0, 0, Math.PI * 2); g.fill();
  }
  function ring(d, ft, col, wd, dash){
    g.save(); g.strokeStyle = col; g.lineWidth = wd * d.c; if (dash) g.setLineDash(dash.map(function(v){ return v * d.c; }));
    g.beginPath(); g.ellipse(d.fx, d.fy - d.c, ft * d.s, ft * d.s * d.F, 0, 0, Math.PI * 2); g.stroke(); g.restore();
  }
  function poly(pts, fill, stroke, lw){
    g.beginPath(); pts.forEach(function(q, i){ var p = Ly.at(q[0], q[1], q[2]); if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); }); g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.lineJoin = 'miter'; g.stroke(); }
  }
  /* small numbers in cells, for the clock on the glass */
  function digits(txt, x, y, u, col){
    g.fillStyle = col; var at = 0;
    txt.split('').forEach(function(ch){ var gl = GLYPH[ch]; if (!gl) return; gl.forEach(function(r, j){ for (var i = 0; i < r.length; i++) if (r.charAt(i) === '1') g.fillRect(x + (at + i) * u, y + j * u, u + 0.5, u + 0.5); }); at += gl[0].length + 1; });
  }
  var padCol = mix(o.room1 || o.c1 || '#c8102e', '#05070d', 0.15), padLo = mix(o.room1 || o.c1 || '#c8102e', '#05070d', 0.5);
  /* the basket: the padded base behind the baseline, the arm, the glass with
     the clock on it, the rim and the net. H is what it is doing: snap, shake, gold. */
  function hoop(H){
    var m = Ly.at(P.RIM.x, P.RIM.y, 10), c = cellAt(m), yB = -6.4;
    var bs = Ly.at(0, yB + 1.4, 0);
    g.fillStyle = 'rgba(8,6,14,.4)'; g.beginPath(); g.ellipse(bs.x, bs.y, 3.4 * bs.s, 3.4 * bs.s * bs.k, 0, 0, Math.PI * 2); g.fill();
    poly([[1.5, yB, 0], [1.5, yB + 2.6, 0], [1.5, yB + 2.6, 3.4], [1.5, yB, 3.8]], padLo);
    poly([[-1.5, yB + 2.6, 0], [1.5, yB + 2.6, 0], [1.5, yB + 2.6, 3.4], [-1.5, yB + 2.6, 3.4]], padCol);
    poly([[-1.5, yB, 3.8], [1.5, yB, 3.8], [1.5, yB + 2.6, 3.4], [-1.5, yB + 2.6, 3.4]], '#39415f');
    poly([[-0.55, yB + 1.6, 3.4], [0.55, yB + 1.6, 3.4], [0.4, 3, 11.6], [-0.4, 3, 11.6]], '#4b556f');
    poly([[0.12, yB + 1.6, 3.4], [0.55, yB + 1.6, 3.4], [0.4, 3, 11.6], [0.05, 3, 11.6]], '#2b3242');
    poly([[-3, 4, 9.1], [3, 4, 9.1], [3, 4, 12.8], [-3, 4, 12.8]], 'rgba(206,226,250,.26)');
    poly([[-2.3, 4, 9.1], [-1.1, 4, 9.1], [0.5, 4, 12.8], [-0.7, 4, 12.8]], 'rgba(255,255,255,.12)');
    var out0 = st.clock <= 0;
    poly([[-3, 4, 9.1], [3, 4, 9.1], [3, 4, 12.8], [-3, 4, 12.8]], null, out0 ? '#ff4b4b' : '#f4f6fb', 1.5 * c);
    poly([[-1, 4, 10], [1, 4, 10], [1, 4, 11.5], [-1, 4, 11.5]], null, '#f4f6fb', 1.1 * c);
    poly([[-3.1, 4, 8.85], [3.1, 4, 8.85], [3.1, 4, 9.25], [-3.1, 4, 9.25]], padCol);
    poly([[-1.25, 4, 13], [1.25, 4, 13], [1.25, 4, 14.9], [-1.25, 4, 14.9]], '#05070d', '#2b3242', c);
    /* the possession's own clock, on the glass as it is in the bar */
    var tx = clockWord(), dw = tx.split('').reduce(function(s, ch){ return s + (GLYPH[ch] ? GLYPH[ch][0].length + 1 : 0); }, -1), db = Ly.at(0, 4, 13.95), u = Math.min(1.7 * c, 2.1 * db.s / dw);
    digits(tx, db.x - dw * u / 2, db.y - 2.5 * u, u, '#ff5a3c');
    var rr = 0.8 * m.s, ry = m.y + (H.shake || 0) * c;
    /* the back of the rim, and the net hanging off it */
    var col = H.gold ? '#ffd166' : '#ee6a1f'; H.col = col; H.rr = rr; H.ry = ry; H.c = c;
    g.strokeStyle = mix(col, '#05070d', 0.25); g.lineWidth = (H.gold ? 2 : 1.6) * c;
    g.beginPath(); g.ellipse(m.x, ry, rr, rr * m.k, 0, Math.PI, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(m.x, ry - rr * m.k); var gp = Ly.at(0, 4, 10); g.lineTo(gp.x, gp.y); g.stroke();
    net(m.x, H, m.k);
    return { x: m.x, y: ry, c: c, s: m.s, k: m.k, V: m.s * TALL };
  }
  function net(x, H, k){
    var rr = H.rr, c = H.c, ry = H.ry, len = 1.75 * rr * (H.snap || 1);
    g.strokeStyle = 'rgba(244,246,251,.9)'; g.lineWidth = Math.max(1, 0.62 * c);
    g.beginPath();
    for (var n = -3; n <= 3; n++) {
      var a = n / 3, bx = x + a * rr * 0.56, tx = x + a * rr;
      g.moveTo(tx, ry + Math.sqrt(Math.max(0, 1 - a * a)) * rr * k * 0.9); g.lineTo(bx, ry + len);
      if (n < 3) { g.moveTo(tx, ry + len * 0.12); g.lineTo(x + (n + 1) / 3 * rr * 0.72, ry + len * 0.62); g.moveTo(x + (n + 1) / 3 * rr, ry + len * 0.12); g.lineTo(x + a * rr * 0.72, ry + len * 0.62); }
    }
    g.stroke();
  }
  /* the front of the rim, over a ball that is dropping through it */
  function rimFront(hp, H){
    if (H.snap > 1 || H.through) net(hp.x, H, hp.k);
    g.strokeStyle = H.col; g.lineWidth = (H.gold ? 2 : 1.6) * hp.c;
    g.beginPath(); g.ellipse(hp.x, H.ry, H.rr, H.rr * hp.k, 0, 0, Math.PI); g.stroke();
  }
  function hoopNow(){
    var goes = out && (out.goes != null ? out.goes : out.made), H = { snap: 1, shake: 0, gold: FX.flash > 0, through: false };
    if (out && phase !== 'play' && goes && resT > out.fly && resT < out.fly + 0.35) { H.snap = 1.22; H.through = true; if (out.dunk && !REDUCED) H.shake = Math.floor(resT * 30) % 2 ? 1 : -1; }
    return H;
  }
  /* the ball, where the frame wants it: x and y in the picture, c its cell,
     and the spot on the floor it is over */
  var BQ = null;
  function ballAt(x, y, spin, c, gx, gy){ BQ = { x: x, y: y, spin: (spin | 0) % 4, c: c, gx: gx, gy: gy }; }
  function drawBall(q){
    if (!q) return;
    if (q.gx != null && q.gy - q.y > 6 * q.c) { var w0 = 4.4 * q.c; g.fillStyle = 'rgba(8,6,14,.3)'; g.beginPath(); g.ellipse(q.gx, q.gy, w0, w0 * 0.5, 0, 0, Math.PI * 2); g.fill(); }
    var bc = ballArt(q.spin, R), w = (bc.cw || 12) * q.c, h = (bc.chh || 12) * q.c;
    g.drawImage(bc, q.x - w / 2, q.y - h / 2, w, h);
  }
  function handPt(d, side){
    var hd = B.handAt(d.pose, side == null ? 1 : side, d.k.look, d.k.o.yaw);
    if (!hd) return { x: d.fx, y: d.top + 34 * d.c };
    var hx = d.flip ? 44 - hd[0] : hd[0];
    return { x: d.fx + (hx - 22) * d.c, y: d.top + hd[1] * d.c };
  }
  /* THE CROWD GETS UP. The stands behind the baseline are cut into strips and
     each hops on its own beat: the picture that is already painted, drawn again
     a few pixels up. Nothing is traced and nothing is kept. A building that is
     not yours stays in its seats when you score. */
  function crowdUp(t, amt){ hop(g, floor, Ly.at(-XB, YB, HB), Ly.at(XB, YB, HB), Ly.dw, Ly.desk ? 40 : 18, t, amt); }
  function flashes(t, n){ bulbs(g, t, n, Ly.dw, Ly.at(0, YB, HB).y, Ly.C); }

  /* the picture: the floor and the stands, then everybody back to front with
     the basket at its own depth. `live` is the play itself (its marks and
     lines); a replay is the men, the ball and the basket. */
  function paintScene(men, hs, v, live){
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = true;
    g.setTransform(v.z, 0, 0, v.z, v.x, v.y);
    /* a dense screen takes the floor as it is, which costs a phone less; on a
       plain one the cells are smoothed so they do not crawl as the camera moves */
    g.imageSmoothingEnabled = Ly.dpr < 2;
    if (floor) g.drawImage(floor, 0, 0);
    var goes = out && (out.goes != null ? out.goes : out.made) && phase !== 'play' && resT > out.fly, ours = out && phase !== 'play' && out.made && resT > (out.land || 0), wild = goes && !DEFM || ours;
    if (!REDUCED) {
      if (wild && !o.road) crowdUp(resT, Math.max(0.15, 1.1 - (resT - (out.land || 0)) * 0.25));
      flashes(performance.now() / 1000, wild ? 4 : 1);
    }
    var list = men.map(function(m){ var d = placeMan(m); d.id = m.side + m.i; return d; }), drawn = {};
    list.sort(function(a, b){ return b.D - a.D; });
    list.forEach(function(d){ drawn[d.id] = d.sp ? d : null; });
    /* the lacquer: everybody, upside down and faint, under everybody */
    g.globalAlpha = 0.13; list.forEach(function(d){ if (d.sp) blit(d, 0.72); }); g.globalAlpha = 1;
    list.forEach(shade);
    if (live) live(drawn);
    var rimD = Ly.at(P.RIM.x, P.RIM.y + 0.4).D, hp = null;
    list.forEach(function(d){ if (!hp && d.D < rimD) hp = hoop(hs); if (d.sp) blit(d); });
    if (!hp) hp = hoop(hs);
    return { drawn: drawn, hp: hp };
  }

  function draw(){
    var me = DEFM ? st.def[0] : st.off[0], playing = phase === 'play' || phase === 'ready', men = menNow(), v = VT = cameraTo(men, fdt);
    if (FX.flash > 0) FX.flashed++;
    var hs = hoopNow();
    var pic = paintScene(men, hs, v, function(drawn){
      var md = drawn[ME];
      /* the pass: who it goes to, and how safe the lane is, before you let go */
      var tg = playing && haveBall() && !IN.holding ? target() : 0;
      if (tg && drawn['off' + tg] && md) {
        var tm = drawn['off' + tg], safe = P.laneSafe ? P.laneSafe(st, tg) : 1;
        var col = safe >= 0.85 ? '#3ecf8e' : safe >= 0.6 ? '#ffd166' : '#ff4b4b';
        g.save(); g.strokeStyle = col; g.globalAlpha = 0.9; g.lineWidth = 1.6 * md.c; g.setLineDash([5 * md.c, 4 * md.c]);
        g.beginPath(); g.moveTo(md.fx, md.fy); g.lineTo(tm.fx, tm.fy); g.stroke(); g.restore();
        ring(tm, 1.5, col, 1.8);
        root.setAttribute('data-target', String(tg)); root.setAttribute('data-safe', safe.toFixed(2));
      } else root.removeAttribute('data-target');
      /* on defense: the man who is yours, in their colour, so you know who to stay with */
      if (DEFM && playing) { var mm = drawn['off' + (st.ai ? st.ai.who : st.gd[0])]; if (mm) ring(mm, 1.35, '#ff9f6b', 1.8, [4, 3]); }
      /* you: a gold ring on the floor */
      if (md && !(out && out.thief != null)) ring(md, 1.45, '#ffd166', 1.8);
    });
    var drawn = pic.drawn, hooped = pic.hp;
    root.setAttribute('data-drawn', String(Object.keys(drawn).filter(function(k){ return drawn[k]; }).length));

    /* over their heads: you, and who is open */
    var md = drawn[ME];
    if (FX.flash > 0) FX.flash--;
    if (md) meAt = { x: (md.fx * v.z + v.x) / Ly.dpr, y: ((md.top - 2 * md.c) * v.z + v.y) / Ly.dpr };
    if (md && FX.wordAt && !fbk.hidden && fbk.classList.contains('rise')) wordOver(meAt);
    if (md && !(out && out.thief != null)) {
      var bob = REDUCED || !playing ? 0 : Math.sin(performance.now() / 180) * md.c;
      var tx = md.fx, ty = md.top + 2 * md.c + bob, q = md.c;
      g.fillStyle = '#05070d'; g.beginPath(); g.moveTo(tx - 5.6 * q, ty - 7 * q); g.lineTo(tx + 5.6 * q, ty - 7 * q); g.lineTo(tx, ty + 0.6 * q); g.closePath(); g.fill();
      g.fillStyle = '#ffd166'; g.beginPath(); g.moveTo(tx - 4 * q, ty - 6 * q); g.lineTo(tx + 4 * q, ty - 6 * q); g.lineTo(tx, ty - q); g.closePath(); g.fill();
    }
    /* the man you would pass to, off the side of the picture: a flag at the edge says where */
    var tgt = +root.getAttribute('data-target') || 0, td = tgt && drawn['off' + tgt];
    if (playing && td) {
      var sx = td.fx * v.z + v.x, sy = (td.top + 34 * td.c) * v.z + v.y, eg = 10 * Ly.dpr;
      if (sx < eg || sx > Ly.dw - eg) {
        var dr = sx < eg ? -1 : 1, ex = (dr < 0 ? eg : Ly.dw - eg), ey = clamp(sy, Ly.top + 2 * eg, Ly.bot - 2 * eg), h = 8 * Ly.dpr;
        g.setTransform(1, 0, 0, 1, 0, 0);
        [['#05070d', 1.35], ['#3ecf8e', 1]].forEach(function(f){ g.fillStyle = f[0]; g.beginPath(); g.moveTo(ex + dr * h * f[1] * 0.8, ey); g.lineTo(ex - dr * h * f[1] * 0.7, ey - h * f[1]); g.lineTo(ex - dr * h * f[1] * 0.7, ey + h * f[1]); g.closePath(); g.fill(); });
        g.setTransform(v.z, 0, 0, v.z, v.x, v.y);
      }
    }
    if (playing && !DEFM) for (var j = 1; j < 5; j++) {
      var d = drawn['off' + j]; if (!d) continue;
      if (P.openOf(st, st.off[j]) > 0.3) { g.fillStyle = '#05070d'; g.fillRect(d.fx - 3 * d.c, d.top + d.c, 6 * d.c, 6 * d.c); g.fillStyle = '#3ecf8e'; g.fillRect(d.fx - 2 * d.c, d.top + 2 * d.c, 4 * d.c, 4 * d.c); }
    }

    /* the ball */
    IN.dribble += (playing ? 1 / 60 : 0) * (2.1 + hyp(me.vx || 0, me.vy || 0) * 0.05);
    var spin = Math.floor(performance.now() / 90);
    BQ = null;
    if (out && phase !== 'play') drawResultBall(drawn, hooped, spin);
    else if (st.ball.fly) {
      var f = st.ball.fly, A = drawn['off' + f.from], Bd = drawn['off' + f.to];
      if (A && Bd) {
        var u = clamp(f.t / f.dur, 0, 1), ha = handPt(A), hb = { x: Bd.fx, y: Bd.top + 30 * Bd.c }, fc = A.c + (Bd.c - A.c) * u;
        ballAt(ha.x + (hb.x - ha.x) * u, ha.y + (hb.y - ha.y) * u - Math.sin(u * Math.PI) * 10 * fc, spin, fc, A.fx + (Bd.fx - A.fx) * u, A.fy + (Bd.fy - A.fy) * u);
      }
    } else {
      var h0 = drawn['off' + st.ball.at];
      if (h0) {
        if (st.ball.at === 0 && st.move && st.move.id === 'fake') { var hf = handPt(h0); ballAt(hf.x, hf.y, 0, h0.c); }
        else if (DEFM && st.shot && st.shot.who === st.ball.at) { var hs0 = handPt(h0); ballAt(hs0.x, hs0.y, 0, h0.c); }
        else if ((st.ball.at === 0 || DEFM) && !IN.holding) {
          var hq0 = handPt(h0), uu = IN.dribble % 1, fl = h0.fy - 3 * h0.c, bh = 1 - Math.abs(1 - 2 * uu);
          ballAt(hq0.x, hq0.y + (fl - hq0.y) * bh, spin, h0.c, hq0.x, h0.fy);
        } else if (st.ball.at === 0) { ballAt(h0.fx, h0.top + 4 * h0.c, 0, h0.c); }
        else { var hq = handPt(h0); ballAt(hq.x, hq.y, 0, h0.c); }
      }
    }
    drawBall(BQ);
    rimFront(hooped, hs);
    keepFilm(men, hs);

    /* the shot meter, beside you while you hold */
    if (!DEFM && md && (IN.holding || (phase === 'result' && resT < 0.6 && out && out.shooter === 0))) {
      var c = md.c * 1.1, mx = md.fx + 15 * c, my = md.top + 6 * c, mh = 44 * c, mw = 6 * c, pos = IN.holding ? IN.pos : (IN.relPos || 0);
      g.fillStyle = '#05070d'; g.fillRect(mx - c, my - c, mw + 2 * c, mh + 2 * c);
      g.fillStyle = '#1b2036'; g.fillRect(mx, my, mw, mh);
      var z0 = HOLD_C - IN.zone, z1 = HOLD_C + IN.zone, c0 = HOLD_C - IN.zone * 0.3, c1 = HOLD_C + IN.zone * 0.3;
      g.fillStyle = '#3ecf8e'; g.fillRect(mx, my + mh * (1 - z1), mw, mh * (z1 - z0));
      g.fillStyle = '#ffd166'; g.fillRect(mx, my + mh * (1 - c1), mw, mh * (c1 - c0));
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(mx + c, my + mh * (1 - pos), mw - 2 * c, mh * pos);
      g.fillStyle = '#ffffff'; g.fillRect(mx - 2 * c, my + mh * (1 - pos) - c, mw + 4 * c, 2 * c);
    }
    sparks();
    if (phase === 'result' && resT >= out.land + 0.9) { if (canReplay()) startReplay(); else showEnd(); }
  }

  /* ── the replay ──
     A make, a block or a pick is shown again, once, close and slow: the frames
     that were just drawn, kept as who stood where, and drawn again from a tight
     camera on the ball. A press skips it. Reduced motion never sees one, and neither
     does a phone that is under 20 frames a second: it goes on to the result. */
  var FILM = [], RP = null, VT = { z: 1, x: 0, y: 0 };
  function keepFilm(men, hs){
    if (REDUCED || (phase !== 'play' && phase !== 'result')) return;
    var t = phase === 'play' ? -st.clock : resT, tag = phase === 'play' ? 0 : 1, l = FILM[FILM.length - 1];
    if (l && l.tag === tag && t - l.t < 0.012) return;
    FILM.push({ tag: tag, t: t, men: men, ball: BQ, hs: hs });
    if (FILM.length > 260) FILM.splice(0, 60);
  }
  function canReplay(){ return !REDUCED && slow < 0.05 && !!(out && out.made && (out.e.kind === 'shot' || out.thief != null)) && FILM.length > 20; }
  function startReplay(){
    phase = 'replay';
    var end = -st.clock, film = [];
    FILM.forEach(function(f){ var t = f.tag ? f.t : f.t - end; if (t >= -0.55 && t <= out.land + 0.42) film.push({ t: t, men: f.men, ball: f.ball, hs: f.hs }); });
    if (film.length < 8) { phase = 'result'; return showEnd(); }
    var span = film[film.length - 1].t - film[0].t;
    RP = { film: film, t: -0.16, rate: Math.max(0.55, span / 2.3), span: span, at: 0, v: null };
    callEl.textContent = '';
    fbk.hidden = true;
    root.classList.add('rep');
  }
  function drawReplay(dt){
    RP.t += dt * RP.rate;
    if (RP.t >= RP.span + 0.05) return endReplay();
    var want = RP.film[0].t + Math.max(0, RP.t);
    while (RP.at < RP.film.length - 1 && RP.film[RP.at + 1].t <= want) RP.at++;
    var f = RP.film[RP.at], star = null, w = out.thief != null ? 'def' + out.thief : 'off' + out.shooter;
    f.men.forEach(function(m){ if (m.side + m.i === w) star = m; m.sp = sprite(m.k, m.pose, R, false) || m.sp; });
    /* close on the man, then with the ball to the rim */
    var pts = out.thief != null ? [star] : want < 0.05 ? [star, { px: 1, x: f.ball ? f.ball.x : 0, y: f.ball ? f.ball.y : 0, r: 14 * (f.ball ? f.ball.c : 1) }] : f.ball ? [{ px: 1, x: f.ball.x, y: f.ball.y, r: 26 * f.ball.c }] : [star];
    if (!f.ball && pts.length > 1) pts.pop();
    var b = boxOf(pts), top = Ly.dh * 0.16, bot = Ly.dh * 0.8, z = clamp(Math.min(Ly.dw * 0.8 / (b[2] - b[0]), (bot - top) / (b[3] - b[1])), 1.4, 2.5);
    var v = { z: z, x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 }, k = RP.v ? 1 - Math.exp(-6 * dt) : 1;
    if (!RP.v) RP.v = v; RP.v = { z: RP.v.z + (v.z - RP.v.z) * k, x: RP.v.x + (v.x - RP.v.x) * k, y: RP.v.y + (v.y - RP.v.y) * k };
    var t = { z: RP.v.z, x: clamp(Ly.dw / 2 - RP.v.x * RP.v.z, Ly.dw - Ly.dw * RP.v.z, 0), y: clamp((top + bot) / 2 - RP.v.y * RP.v.z, Ly.dh - Ly.dh * RP.v.z, 0) };
    var hs = Object.assign({}, f.hs), pic = paintScene(f.men, hs, t, null);
    drawBall(f.ball);
    rimFront(pic.hp, hs);
  }
  function endReplay(){ if (phase !== 'replay') return; root.classList.remove('rep'); RP = null; phase = 'result'; showEnd(); }
  root.addEventListener('pointerdown', function(){ if (phase === 'replay' && RP && RP.t > 0.1) endReplay(); });
  /* the shot going in or out as the engine said, a teammate's shot, a steal */
  function drawResultBall(drawn, hp, spin){
    var e = out.e, under = Ly.at(P.RIM.x, P.RIM.y), cR = cellAt(under);
    if (e.kind === 'shot') {
      var sd = drawn['off' + e.who]; if (!sd) return;
      if (!out.from) { out.from = out.dunk ? { x: sd.fx, y: sd.top + 4 * sd.c } : handPt(sd); out.from.c = sd.c; out.from.gx = sd.fx; out.from.gy = sd.fy; }
      var t = resT, fly = out.fly, s0 = out.from;
      /* pinned: it never gets there. It comes off your hand and away. */
      if (out.blocked && t >= fly * 0.3) {
        var kb = Math.min(1, (t - fly * 0.3) / 0.6), bx0 = s0.x + (hp.x - s0.x) * 0.3, by0 = s0.y + (hp.y - s0.y) * 0.3 - 10 * s0.c, land = Ly.at(P.RIM.x, P.RIM.y + 9);
        if (!out.called) { out.called = 1; callEl.className = 'ps-call g'; callEl.textContent = out.call; SND().cue('clank'); if (!REDUCED) VW.kick = 0.28; if (!o.road) SND().cue('roar'); }
        ballAt(bx0 + kb * 9 * Ly.S * (s0.x < hp.x ? -1 : 1), by0 - Math.sin(kb * Math.PI) * 14 * s0.c + kb * (land.y - by0), spin, s0.c);
        return;
      }
      if (t < fly) {
        var u = t / fly, ex = hp.x, ey = hp.y - 2 * cR, c = s0.c + (cR - s0.c) * u;
        var apex = out.dunk ? 6 * cR : out.layup ? 12 * cR : out.hook ? 44 * cR : clamp(Math.abs(s0.y - ey) * 0.4 + 26 * cR, 20 * cR, 62 * cR);
        /* it goes away from the camera on the way up, so most of the shrinking is early */
        ballAt(s0.x + (ex - s0.x) * u, s0.y + (ey - s0.y) * u - Math.sin(u * Math.PI) * apex, spin, c, s0.gx + (under.x - s0.gx) * u, s0.gy + (under.y - s0.gy) * u);
      } else {
        var k2 = t - fly, rr = 0.8 * hp.s;
        var goes = out.goes != null ? out.goes : out.made;
        if (!out.called) {
          out.called = 1; callEl.className = 'ps-call ' + (out.made ? 'g' : 'b'); callEl.textContent = out.call; SND().cue(goes ? 'swish' : 'clank');
          if (out.green && goes) burst(hp.x, hp.y);
          /* the building: its own team's basket brings it up out of its seats */
          if (out.made) { if (!o.road) SND().cue('roar'); if (!REDUCED && (out.dunk || out.green)) VW.kick = out.dunk ? 0.3 : 0.16; }
          else if (!o.road) SND().cue('groan');
        }
        if (goes) {
          var drop = Math.min(1, k2 / 0.3), fy = hp.y + drop * 1.9 * hp.V;
          if (k2 < 0.3) ballAt(hp.x, fy, spin, cR, under.x, under.y);
          else { var b2 = Math.min(1, (k2 - 0.3) / 0.5), fl = Ly.at(P.RIM.x, P.RIM.y + 1.5).y - 3 * cR; ballAt(hp.x + b2 * 6 * cR, fy + (fl - fy) * b2 - Math.sin(b2 * Math.PI) * 8 * cR, spin, cR, under.x + b2 * 6 * cR, fl + 3 * cR); }
        } else {
          var side = (B.hash(String(spec.seed) + 'm') % 2) ? 1 : -1, b3 = Math.min(1, k2 / 0.8), to = Ly.at(P.RIM.x + side * 5, P.RIM.y + 5);
          ballAt(hp.x + side * rr + (to.x - hp.x - side * rr) * b3, hp.y - Math.sin(b3 * Math.PI) * 20 * cR + b3 * (to.y - 4 * cR - hp.y), spin, cR, under.x + (to.x - under.x) * b3, under.y + (to.y - under.y) * b3);
        }
      }
      return;
    }
    if (!out.called) { out.called = 1; callEl.className = 'ps-call b'; callEl.textContent = out.call; SND().cue('whistle'); }
    if (out.thief != null) {
      var td = drawn['def' + out.thief], from = out.from;
      if (!from) { var f = st.ball.fly, md = drawn[DEFM ? 'off' + (st.ball.at == null ? 0 : st.ball.at) : 'off0']; out.from = from = md ? handPt(md) : Ly.at(st.off[0].x, st.off[0].y); if (f) { var A = drawn['off' + f.from], Bd = drawn['off' + f.to]; if (A && Bd) { var u0 = clamp(f.t / f.dur, 0, 1); out.from = from = { x: A.fx + (Bd.fx - A.fx) * u0, y: A.top + 30 * A.c + (Bd.top - A.top) * u0 }; } } }
      if (!td) return;
      var u2 = clamp(resT / 0.3, 0, 1), hq = handPt(td);
      ballAt(from.x + (hq.x - from.x) * u2, from.y + (hq.y - from.y) * u2, spin, td.c);
      return;
    }
    var hd = drawn['off' + (st.ball.at == null ? 0 : st.ball.at)];
    if (hd) { var hh = handPt(hd); ballAt(hh.x, hh.y, 0, hd.c); }
  }

  /* the checks: where the camera has everybody, the ball and the glass, in the
     canvas's own pixels, in this frame */
  function look(){
    var on = function(b){ return [b[0] * VT.z + VT.x, b[1] * VT.z + VT.y, b[2] * VT.z + VT.x, b[3] * VT.z + VT.y].map(Math.round); }, men = {};
    menNow().forEach(function(m){ var d = placeMan(m); men[m.side + m.i] = on([d.fx - 9 * d.c, d.top + 6 * d.c, d.fx + 9 * d.c, d.fy]).concat([+(d.c * VT.z).toFixed(3), +(d.F).toFixed(3), m.k.o.yaw, m.flip ? 1 : 0]); });
    return { z: VT.z, x: VT.x, y: VT.y, me: ME, men: men, rim: on(boxOf([{ rim: 1 }])), ball: BQ ? [Math.round(BQ.x * VT.z + VT.x), Math.round(BQ.y * VT.z + VT.y)] : null };
  }
  function clockWord(){ var c = Math.max(0, st.clock); return c >= 10 ? c.toFixed(0) : c.toFixed(1); }
  function hud(){
    clkB.textContent = clockWord();
    clkEl.classList.toggle('hot', st.clock < 3 && phase === 'play');
    tagEl.classList.toggle('gone', !(phase === 'ready' || phase === 'play' && st.t < 2.4));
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
  var api = { st: st, root: root, stop: stop, phase: function(){ return phase; }, answer: function(){ return ans; }, result: function(){ return res; }, layout: function(){ return Ly; }, view: function(){ return VT; }, look: look, target: target, floorMs: function(){ return FLOOR_MS; }, standIns: function(){ return NSYNC; }, sharp: function(){ var n = 0; menNow().forEach(function(m){ if (m.sp && m.sp.s === 1) n++; }); return n; }, heldFor: function(){ return Math.round(HOLD); }, floorPaints: function(){ return FLOOR_N; }, floorSlices: function(){ return SLICES; }, ballsReady: function(){ return balls; },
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
    room1: road && ok ? ok.primary : k.primary, road: road, home: home, away: away, mates: mates, tag: card.eyebrow || '' };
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

/* THE SAME BUILDING, FOR court.js: the one-press moments are played in it from
   their own corner camera. painter() paints a few rows at a go, line() the top
   of the board in front of the far stands, which is where the crowd starts. */
var ARENA_API = { cameraAt: cameraAt, project: project, hop: hop, bulbs: bulbs,
  painter: function(L, c1, c2, mine, theirs){ return floorPainter('', L, c1, c2, mine, theirs); },
  line: function(L){ return [project(L, -(L.wall || XB), 90, HB * (L.boards || 1)), project(L, -(L.wall || XB), -60, HB * (L.boards || 1))]; } };
window.RTF_POSS_UI = {
  arena: ARENA_API,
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
