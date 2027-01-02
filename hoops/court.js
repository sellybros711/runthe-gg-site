/* Run The Floor: the court, and the moments played on it.
 *
 * The owner's condition for cutscenes was that they MOVE: not a player
 * standing there breathing. So this is a small timeline player on a pixel
 * half court. Everything on it is drawn the same way as the man: the players
 * by baller.js's rig, and the ball, the rim, a trophy, a podium and a ring by
 * the same sphere tracer and the same ramps (B.propCanvas). The floor and the
 * stands are the building a possession is played in, painted by its painter
 * from this court's corner, with a reflection of whoever stands on it.
 *
 * THE MEN ON A COURT ARE THE RETRO SPRITE SET (the owner's call, 2026-12-24):
 * courtman.js, the men a possession is played with, on a grid where a pixel is
 * one cell and nothing is finer. A SHOT IS SEEN FROM BEHIND THE MAN TAKING IT
 * (a jumper, a free throw, a drive: MOMENTS says behind), through the
 * possession's own camera (court3p.js). A READ IS SEEN FROM THE SIDE (a stop, a
 * chase-down, a pass, a lob, the post, a lane), because what you are timing is
 * one man moving across another. The clips are the same clips either way: they
 * are written along the play line, and behindDraw() lays that line up the
 * floor. Everything below about fine traces and the paint workers is the rooms
 * and the ceremonies, which are drawn by baller.js as they always were.
 *
 * ONE GRID, TRACED FINE. Every coordinate here is a sprite cell, and the
 * canvas holds R fine pixels a cell (st.R, 2 to 4), chosen so a fine pixel
 * is a whole number of device pixels. The men, the ball, the rim and the
 * floor are traced at R (baller.js paint and prop take res), so a line is one
 * sharp device step, the way a console renders pixel art at its native
 * resolution rather than a postage stamp blown up. A man is drawn coarse the
 * first time and swapped for his fine trace when the paint worker hands it
 * back, so a moment never waits on the tracer. Motion is placed on the fine
 * grid, so a man slides a third of a cell at a time, not a whole one.
 *
 * BUT THE CLOCK IS NOT THE FRAME RATE. A clip ticks twelve times a second,
 * and drawn only on the tick a ball in flight jumped five cells at a time:
 * the court looked like stop motion. So every display frame blends where
 * things ARE between this tick and the next (blendState): the men, a jump,
 * the ball and the light pool slide a cell at a time, rounded to the grid.
 * The POSE still changes on the tick, because that is pixel art's own
 * rhythm. The next tick is asked for fresh every frame rather than cached,
 * because a press sets flags that at() reads, and a stale lookahead would
 * show the defender's real move a tick late. Anything that moves further
 * than a cut is drawn as the cut it is. at() must stay cheap and draw no
 * random number, which every clip here already does.
 *
 * A PLAYABLE MOMENT DECIDES NOTHING ON ITS OWN. Every press is a touch, a
 * number from -1 to 1, handed to the engine through C.choose(L, i, { touch })
 * (two free throws hand over { touches }). The engine rolls the shot with its
 * own seeded draw, so a perfect release can still rim out, and a career
 * played with the scenes off is the same career with a touch of nought. What
 * the court shows after the press is whatever the engine said, and on a duel
 * career that is two things: whether your shot went down, and how the game
 * went, which are not the same thing.
 *
 * THE SKILL IS IN TWO KINDS OF PRESS, and they read differently on purpose.
 *   A shot is a METER that swings like a pendulum, fastest through the middle
 *   where the green is, with a gold core inside the green. Under pressure the
 *   green drifts (nerves). A drive is two presses: the gather, then the rise.
 *   A stop, a chase-down and a pass are a READ: watch the court and press the
 *   moment he really goes. A jab or a gather that is not the real move is a
 *   fake, and pressing on it is biting. A lamp lights a beat AFTER the real
 *   move for anybody watching the lamp instead of the man, so reading the
 *   court is worth more than reacting to the lamp.
 *
 * ONLY THE INVENTED HAVE FACES. You, your invented teammates, your rival and
 * the commissioner are drawn as people. Anybody on a real roster is drawn in
 * his club's kit with no face and no hair (baller.js `faceless`): the rig and
 * the light, nothing that could be read as a likeness.
 *
 * window.RTF_COURT: stage(host, opts), moment(host, spec, cb), ceremony(...),
 * touchOf, reactTouch, zoneFor, MOMENTS, CLUTCH_KIND, VARIANTS.
 */
(function(){
'use strict';
var B = window.RTF_BALLER, K = window.RTF_KIT, CM = window.RTF_COURTMAN, W3 = window.RTF_3P;
if (!B || !K || !CM || !W3) return;
var S = window.RTF_SOUND || { cue: function(){}, crowd: function(){}, on: function(){ return false; } };
var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
var TICK = 1000 / 12;

var esc = window.RTF_UTIL.esc;
function lerp(a, b, u){ return a + (b - a) * u; }
function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
function ease(u){ return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; }
function rgb(h){ h = String(h).replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function hex(c){ return '#' + c.map(function(v){ v = clamp(Math.round(v), 0, 255); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
function mix(a, b, t){ var x = rgb(a), y = rgb(b); return hex(x.map(function(v, i){ return v + (y[i] - v) * t; })); }
/* A seeded stream, so a moment shown twice is the same moment. */
function rngOf(seed){
  var h = B.hash(String(seed));
  return function(){ h = (h + 0x6D2B79F5) >>> 0; var t = h; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function pickOf(r, list){ return list[Math.floor(r() * list.length) % list.length]; }

var CSS = [
'.ct{position:absolute;inset:0;overflow:hidden;background:#05070d;z-index:3;}',
'.ct canvas{position:absolute;left:50%;bottom:0;transform:translateX(-50%);image-rendering:pixelated;image-rendering:crisp-edges;}',
'.ct.ct-bare{background:transparent;}','.ct.ct-bare canvas{transform:none;}',
'.ct-bug{position:absolute;left:8px;top:8px;z-index:4;display:flex;align-items:stretch;font-family:var(--k-f-pixel,"Press Start 2P",var(--display,Impact));font-size:10px;line-height:1;color:#fff;background:#05070d;box-shadow:0 -2px 0 0 #2d3a66,0 2px 0 0 #2d3a66,-2px 0 0 0 #2d3a66,2px 0 0 0 #2d3a66;}',
'.ct-bug span{display:flex;align-items:center;padding:6px 7px;}',
'.ct-bug .tm{background:var(--c1);color:var(--ink1);}',
'.ct-bug .op{background:var(--oc);color:var(--ink2);}',
'.ct-bug .clk{color:#ffd166;}',
'.ct-bug .clk.hot{animation:ctHot .5s steps(1) infinite;}',
'.ct-bug .fin{background:#ffd166;color:#05070d;}',
'.ct-bug .fin.w{background:#3ecf8e;}',
'.ct-bug .fin.l{background:#ff4b4b;color:#fff;}',
'@keyframes ctHot{50%{color:#ff4b4b}}',
'.ct-call{position:absolute;left:0;right:0;top:40px;z-index:4;padding:8px 12px;background:linear-gradient(90deg,rgba(5,7,13,0),rgba(5,7,13,.78) 18%,rgba(5,7,13,.78) 82%,rgba(5,7,13,0));box-shadow:inset 0 2px 0 0 color-mix(in srgb,var(--c1) 70%,transparent),inset 0 -2px 0 0 rgba(255,255,255,.08);animation:ctCall .32s cubic-bezier(.2,.8,.2,1) both;font-family:var(--k-f-display,var(--display,Impact));font-size:clamp(16px,4.6vw,24px);letter-spacing:.03em;text-transform:uppercase;color:#fff;text-shadow:2px 2px 0 #05070d;text-align:center;pointer-events:none;}',
'.ct-call:empty{display:none;}',
/* transform and opacity only: a clip-path wipe runs on the main thread, and
   a busy frame froze it half open ("AT THE HORN! BA") */
'@keyframes ctCall{0%{transform:translateX(-14%);opacity:0;}100%{transform:none;opacity:1;}}',
'.ct-call.big{text-shadow:2px 2px 0 #05070d,0 0 18px rgba(255,209,102,.55);box-shadow:inset 0 2px 0 0 #ffd166,inset 0 -2px 0 0 #ffd166;}',
'@media (prefers-reduced-motion:reduce){.ct-call{animation:none;}}',
'.ct-call.big{color:#ffd166;font-size:clamp(24px,8vw,46px);}',
'.ct-fbk{position:absolute;left:50%;top:40%;z-index:4;transform:translateX(-50%);padding:7px 10px;background:rgba(5,7,13,.82);box-shadow:0 0 0 2px #05070d;white-space:nowrap;font-family:var(--k-f-pixel,"Press Start 2P",var(--display,Impact));font-size:13px;letter-spacing:.04em;text-transform:uppercase;color:#fff;pointer-events:none;animation:ctPop .7s steps(6) both;}',
'.ct-fbk.p{color:#ffd166;font-size:16px;box-shadow:0 0 0 2px #ffd166;}.ct-fbk.g{color:#8ff0c2;}.ct-fbk.b{color:#ff8a7a;}',
'@keyframes ctPop{0%{transform:translate(-50%,8px) scale(.8);opacity:0}25%{transform:translate(-50%,0);opacity:1}80%{opacity:1}100%{transform:translate(-50%,-10px);opacity:0}}',
/* a release: the word comes up off the shooter, not out of a box (st.feedback's `at`) */
'.ct-fbk.rise{transform:translate(-50%,-100%);}',
'@media (prefers-reduced-motion:no-preference){.ct-fbk.rise{animation:ctRise .9s cubic-bezier(.2,.8,.2,1) both;}}',
'@keyframes ctRise{0%{transform:translate(-50%,-70%);opacity:0}12%{opacity:1}80%{opacity:1}100%{transform:translate(-50%,-100%) translateY(-36px);opacity:0}}',
'.ct-bars:before,.ct-bars:after{content:"";position:absolute;left:0;right:0;height:9%;background:#000;z-index:4;}',
'.ct-bars:before{top:0}.ct-bars:after{bottom:0}',
'.ct-rp{position:absolute;right:10px;top:12%;z-index:5;font-family:var(--k-f-pixel,"Press Start 2P",monospace);font-size:10px;color:#fff;background:#c8102e;padding:5px 7px;box-shadow:0 0 0 2px #05070d;}',
'.ct-rp[hidden]{display:none;}',
'.ct-ctl{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);z-index:5;width:min(92%,420px);display:flex;flex-direction:column;align-items:stretch;gap:8px;}',
'.ct-ctl[hidden]{display:none;}',
'.ct-ctl.ct-ctl-in{position:static;transform:none;width:100%;max-width:440px;margin:4px auto 0;}',
'.ct-lab{display:flex;justify-content:space-between;gap:8px;font-family:var(--k-f-pixel,"Press Start 2P",var(--display,Impact));font-size:9px;text-transform:uppercase;color:#cdd6f4;text-shadow:1px 1px 0 #05070d;}',
'.ct-bar{position:relative;height:18px;background:#0b0e1a;box-shadow:0 -2px 0 0 #2d3a66,0 2px 0 0 #2d3a66,-2px 0 0 0 #2d3a66,2px 0 0 0 #2d3a66;}',
'.ct-bar[hidden],.ct-cue[hidden]{display:none;}',
'.ct-zone{position:absolute;top:0;bottom:0;background:#3ecf8e;box-shadow:inset 0 3px 0 0 #8ff0c2,inset 0 -3px 0 0 #1e8c5b;}',
'.ct-perf{position:absolute;top:0;bottom:0;left:35%;width:30%;background:#ffd166;box-shadow:inset 0 3px 0 0 #fff1b8,inset 0 -3px 0 0 #c99a2e;}',
'.ct-cur{position:absolute;top:-5px;bottom:-5px;width:4px;margin-left:-2px;background:#fff;box-shadow:0 0 0 2px #05070d;}',
'.ct-cue{display:flex;align-items:center;justify-content:center;gap:10px;height:30px;background:#0b0e1a;font-family:var(--k-f-pixel,"Press Start 2P",var(--display,Impact));font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:#7f8bb3;box-shadow:0 -2px 0 0 #2d3a66,0 2px 0 0 #2d3a66,-2px 0 0 0 #2d3a66,2px 0 0 0 #2d3a66;}',
'.ct-cue i{width:12px;height:12px;background:#2d3a66;box-shadow:0 0 0 2px #05070d;}',
'.ct-cue.now{color:#05070d;background:#3ecf8e;}',
'.ct-cue.now i{background:#fff;}',
'.ct-go{border:0;border-radius:0;min-height:52px;font-family:var(--k-f-display,var(--display,Impact));font-size:22px;letter-spacing:.06em;text-transform:uppercase;color:#05070d;background:#ffd166;box-shadow:0 -3px 0 0 #05070d,0 3px 0 0 #05070d,-3px 0 0 0 #05070d,3px 0 0 0 #05070d,inset 0 -4px 0 0 #c99a2e;cursor:pointer;}',
'.ct-go:focus-visible{outline:3px solid #fff;outline-offset:4px;}',
'.ct-go:active{transform:translateY(2px);box-shadow:0 -3px 0 0 #05070d,0 3px 0 0 #05070d,-3px 0 0 0 #05070d,3px 0 0 0 #05070d,inset 0 -1px 0 0 #c99a2e;}',
/* the hold meter: a fill that climbs while you hold, the green near the top */
'.ct-fill{position:absolute;left:0;top:0;bottom:0;width:0;background:rgba(150,170,255,.38);box-shadow:inset -4px 0 0 0 #fff;pointer-events:none;}',
'.ct-bar.hold{height:22px;}',
'.ct-bar.hold .ct-zone{opacity:.9;}',
'.ct-bar.hold .ct-cur{display:none;}',
'.ct-bar.held .ct-fill{background:rgba(190,205,255,.5);}',
/* the launch bar: layup band, rim line, dunk window, help */
'.ct-band{position:absolute;top:0;bottom:0;pointer-events:none;}',
'.ct-band.soft{background:#24406e;box-shadow:inset 0 3px 0 0 #3d63a3;}',
'.ct-band.dunk{background:#3ecf8e;box-shadow:inset 0 3px 0 0 #8ff0c2,inset 0 -3px 0 0 #1e8c5b;}',
'.ct-band.top{background:#ffd166;box-shadow:inset 0 3px 0 0 #fff1b8,inset 0 -3px 0 0 #c99a2e;}',
'.ct-band.help{background:repeating-linear-gradient(135deg,#c8102e 0 6px,#7a0a1c 6px 12px);}',
'.ct-bar.launch{margin-bottom:12px;}',
'.ct-tag{position:absolute;top:calc(100% + 4px);font-family:var(--k-f-pixel,"Press Start 2P",monospace);font-size:7px;text-transform:uppercase;color:#cdd6f4;transform:translateX(-50%);white-space:nowrap;text-shadow:1px 1px 0 #05070d;pointer-events:none;}',
'.ct-tag.r{color:#ff8a7a;}',
/* the lanes: two doors, the eyes and the hands */
'.ct-lanes{display:grid;grid-template-columns:1fr 1fr;gap:10px;}',
'.ct-lanes[hidden]{display:none;}',
'.ct-lane{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:64px;font-size:18px;}',
'.ct-lane small{font-family:var(--k-f-pixel,"Press Start 2P",monospace);font-size:7px;letter-spacing:.04em;min-height:9px;color:#5a4410;}',
'.ct-lane.eyes{background:#f2e3b6;}',
'.ct-lane.eyes small{color:#05070d;}',
'.ct-lane.hands{background:#8ff0c2;box-shadow:0 -3px 0 0 #05070d,0 3px 0 0 #05070d,-3px 0 0 0 #05070d,3px 0 0 0 #05070d,inset 0 -4px 0 0 #1e8c5b;}',
'.ct-go.holding{transform:translateY(2px);background:#ffe29a;}',
'.ct-go{touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;}',
'.ct-hint{font-size:12px;text-align:center;color:rgba(255,255,255,.7);text-shadow:1px 1px 0 #05070d;}',
'.ct-l3{position:absolute;left:8px;bottom:8px;z-index:4;display:flex;align-items:stretch;max-width:calc(100% - 16px);background:#05070d;box-shadow:0 -2px 0 0 var(--c1),0 2px 0 0 var(--c1),-2px 0 0 0 var(--c1),2px 0 0 0 var(--c1);animation:ctL3 .35s steps(4) both;}',
'.ct-l3[hidden]{display:none;}',
'.ct-l3 b{display:block;padding:6px 9px 2px;font-family:var(--k-f-display,var(--display,Impact));font-weight:400;font-size:17px;letter-spacing:.03em;text-transform:uppercase;color:#fff;}',
'.ct-l3 small{display:block;padding:0 9px 7px;font-family:var(--k-f-pixel,var(--display,Impact));font-size:10px;text-transform:uppercase;color:#ffd166;}',
'.ct-l3 i{width:6px;background:var(--c1);box-shadow:inset -2px 0 0 0 #ffd166;}',
'@keyframes ctL3{from{transform:translateX(-110%)}to{transform:none}}',
'@media (prefers-reduced-motion:reduce){.ct-bug .clk.hot,.ct-l3,.ct-fbk{animation:none}}',
].join('\n');
/* ─── the men of the court ─── */
/* A man here is courtman.js's, painted at the court's own cell and kept as a
   canvas. The camera is off a corner, so a man going at the rim (to the right)
   is seen from his side and a little from the front; flip is the other way. */
var SIDE_H = 62, KITS = {}, ARTS = new Map();
function kitFor(who, hero){
  var k = who._ck || JSON.stringify([who.look, who.c1, who.c2, who.num, who.faceless ? 1 : 0, who.age >= 33 ? who.age : 0, who.faceless ? null : who.cwear || null, hero ? 1 : 0]);
  if (who._ck && hero) k += '|hero';
  return KITS[k] || (KITS[k] = CM.kit(who.look, { c1: who.c1, c2: who.c2, num: who.num, age: who.age, faceless: who.faceless, cwear: who.cwear, hero: hero }));
}
function artOf(who, pose, flip, R){
  var kt = kitFor(who), k = kt.key + '|' + pose + '|' + (flip ? 1 : 0) + '|' + R, c = ARTS.get(k);
  if (c) return c;
  var a = W3.manArt(kt, pose, flip ? 5 : 3, SIDE_H * R);
  c = { cv: canvasOf(a), ax: a.ax / R, ay: a.ay / R, w: a.w / R, h: a.h / R };
  ARTS.set(k, c); if (ARTS.size > 500) ARTS.delete(ARTS.keys().next().value);
  return c;
}
function canvasOf(a){ if (a.cv) return a.cv; var cv = document.createElement('canvas'), c, im; cv.width = a.w; cv.height = a.h; c = cv.getContext('2d'); im = c.createImageData(a.w, a.h); new Uint32Array(im.data.buffer).set(a.d); c.putImageData(im, 0, 0); return a.cv = cv; }
/* a dribble on the move is run, not stood through */
function strideOf(pose, moved, t){ if (moved < 0.7) return pose; var m = /^(dribble|walk)(\d)$/.exec(pose); if (!m) return pose; var f = ((Math.floor(t) % 6) + 6) % 6; if (t - Math.floor(t) >= 0.5) f += '.5'; return m[1] === 'walk' ? 'run' + f : 'drun' + f + (+m[2] % 2 ? 'd' : 'u'); }

function cssOnce(){
  if (document.getElementById('ct-css')) return;
  var st = document.createElement('style'); st.id = 'ct-css'; st.textContent = CSS; document.head.appendChild(st);
}

// ─── sprites, cached as canvases ─────────────────────────────────────────────

var SPR = {}, SPRN = 0;
/* THE CAMERA IS THE PLAYER'S: 30 degrees down, from a corner. On a court the
   men are turned to face along the court (COURT_YAW: toward the rim, a
   mirror image facing away), and the floor is laid out under the same view,
   so a man, the ball, the rim and the lines are one 3D picture. A room keeps
   the corner pose every other screen uses. YAW_NOW is the stage that is
   playing, read by hand() so a ball sits in the hand of the man as drawn. */
var CAM = B.CAM || { pitch: 30, yaw: 35 }, COURT_YAW = 60, YAW_NOW = CAM.yaw;
var SN_ = Math.sin(CAM.pitch * Math.PI / 180), PSI = COURT_YAW * Math.PI / 180;
/* court axes on screen, per world cell: U runs toward the rim, V across */
var UX = Math.sin(PSI), UY = Math.cos(PSI) * SN_, VX = -Math.cos(PSI), VY = Math.sin(PSI) * SN_;
/* clips are written along the play line; a step toward the rim on screen is
   also a step up or down it, by this much */
var SLOPE = UY / UX;
/* THE FINE TRACES, KEPT ACROSS MOMENTS: keyed by the look, the kit, the pose,
   the turn and the trace size, and dropped oldest first past FINE_MAX (about
   three moments' worth), so a career's next moment finds his whole vocabulary
   already traced. It was emptied outright at 300, which threw the moment
   that was playing away with it. */
var FINE = new Map(), FINE_MAX = 300, FINEASK = {}, FINEPEND = {};
function spriteKey(who, pose, yaw){
  return JSON.stringify([who.look, who.c1, who.c2, who.num, pose, who.age, who.dress || '', who.faceless ? 1 : 0, yaw == null ? CAM.yaw : yaw, who.faceless ? null : who.cwear || null]);
}
/* Has the worker handed back this figure's fine trace yet? */
var HITSTOP = 110;
function fineReady(who, pose, yaw, R){ return R < 2 || !B.paintAsync || FINE.has(spriteKey(who, pose, yaw) + '|' + R); }
function fineGet(fk){ var cv = FINE.get(fk); if (cv) { FINE.delete(fk); FINE.set(fk, cv); } return cv; }
function finePut(fk, cv){
  FINE.set(fk, cv);
  while (FINE.size > FINE_MAX) { var old = FINE.keys().next().value; FINE.delete(old); delete FINEASK[old]; }
}
/* Ask the worker for a fine trace, once, and paint nothing here. A warm-up
   (a clip read ahead, the cast, his vocabulary) only asks: painting the
   blocky stand-in on the main thread as well cost a desktop a second and a
   half of frozen page at the start of every moment, for frames most of which
   were never drawn blocky. */
function askFine(who, pose, yaw, R, urgent, owner, clip){
  if (yaw == null) yaw = CAM.yaw;
  if (!(R > 1 && B.paintAsync)) return null;
  var fk = spriteKey(who, pose, yaw) + '|' + R, have = fineGet(fk);
  if (have) return have;
  /* asked again sooner than it was (the reaction, once the play knows which
     way it went, asks for the cast's poses at the front): it moves up, rather
     than the second ask being dropped as a repeat */
  var rank = urgent === 2 ? 1 : urgent ? 2 : 0, pend = FINEPEND[fk];
  if (FINEASK[fk] && pend && rank > pend.rank && B.paintDrop(pend.j)) { delete FINEPEND[fk]; delete FINEASK[fk]; }
  if (!FINEASK[fk]) {
    FINEASK[fk] = 1;
    var job = B.paintAsync(who.look, { pose: pose, c1: who.c1, c2: who.c2, num: who.num, age: who.age, dress: who.dress, faceless: who.faceless, yaw: yaw, cwear: who.faceless ? null : who.cwear, res: R }, function(img){
      delete FINEPEND[fk];
      if (!img) return;
      finePut(fk, B.gridCanvas(img));
    }, urgent === 2 ? 2 : !!urgent);
    if (job && FINEASK[fk]) FINEPEND[fk] = { j: job, R: R, rank: rank, owner: owner || null, clip: !!clip, who: who, pose: pose, yaw: yaw };
  }
  return null;
}
/* A stage that lands on a new trace size takes back the frames it asked for
   at the old one and has not had traced yet, so the workers go straight to
   the size it draws. A frame taken back can be asked for again. */
function dropStale(R){ dropIf(function(p){ return p.R !== R; }); }
/* a frame still waiting at the front for a clip that has played moves to
   the back: wanted later (his frames come round again), not now */
function demote(fk){
  var p = FINEPEND[fk];
  if (!p || !B.paintDrop || !B.paintDrop(p.j)) return;
  delete FINEPEND[fk]; delete FINEASK[fk];
  askFine(p.who, p.pose, p.yaw, p.R, false, p.owner);
}
function dropIf(test){
  if (!B.paintDrop) return;
  Object.keys(FINEPEND).forEach(function(fk){
    var p = FINEPEND[fk];
    if (test(p) && B.paintDrop(p.j)) { delete FINEPEND[fk]; delete FINEASK[fk]; }
  });
}
function sprite(who, pose, yaw, R, urgent, noAsk, owner){
  if (yaw == null) yaw = CAM.yaw;
  var k = spriteKey(who, pose, yaw);
  /* the fine trace, if the worker has handed it back; asked for once (not
     before the stage has settled on its size: noAsk) */
  var fine = noAsk ? (R > 1 && B.paintAsync ? fineGet(k + '|' + R) : null) : askFine(who, pose, yaw, R, urgent, owner);
  if (fine) return fine;
  if (SPR[k]) return SPR[k];
  if (++SPRN > 400) { SPR = {}; SPRN = 0; }
  /* the court gear he chose (hoops/wardrobe.js); a real man has none */
  var g = B.paint(who.look, { pose: pose, c1: who.c1, c2: who.c2, num: who.num, age: who.age, dress: who.dress, faceless: who.faceless, yaw: yaw, cwear: who.faceless ? null : who.cwear });
  var cv = document.createElement('canvas'); cv.width = B.W; cv.height = B.H;
  var c = cv.getContext('2d');
  for (var y = 0; y < B.H; y++) for (var x = 0; x < B.W; x++) { var col = g[y][x]; if (col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); } }
  SPR[k] = cv;
  return cv;
}
/* The ball turns in the air: four frames of the same traced ball. */
function ballArt(spin, R){ return B.propCanvas('ball', { spin: (spin | 0) % 4, r: 3.7, w: 9, h: 9, res: R || 1 }); }

// ─── the floor ──────────────────────────────────────────────────────────────

/* THE SAME BUILDING AS A POSSESSION (the owner's call, 2026-12-23). The floor,
   the boards, the benches and the stands are possession-ui.js's own painter
   (RTF_POSS_UI.arena), seen from this screen's corner camera: 30 degrees down,
   turned so the court runs toward the rim on the right. Clips are written in
   cells, three to a foot of floor, with the rim's spot on the floor as the one
   point the picture hangs from, so the men, the ball and the hoop never moved.
   A long lens (130 feet) keeps a man his own size anywhere on the play line, and
   foot() puts him on the floor exactly where that lens draws it.

   Painted once a size and TALLER THAN THE SCREEN NEEDS, so the frame that grows
   when you let go finds its extra floor already there. */
var CELLS = 3, RIMY = 5.25, LENS = null, FLOORS = [], PAINTS = 0;
var DET = UX * VY - UY * VX;
function courtAt(dx, dy){ return [(dx * VY - dy * VX) / DET, (UX * dy - UY * dx) / DET]; }
function arena(){ return window.RTF_POSS_UI && window.RTF_POSS_UI.arena || null; }
function lensOf(cw, ch, rimX, playY, R, small){
  var A = arena(); if (!A) return null;
  if (!LENS) LENS = A.cameraAt(CAM.pitch, 180 - COURT_YAW, 130, { x: 0, y: RIMY }, 1.36);
  return { cam: LENS, dw: cw * R, dh: ch * R, dpr: 1, C: 1, f0: CELLS * R * 130, ox: rimX * R, oy: playY * R, people: 2, boards: 1.25, line: 0.22, small: small };
}
/* the floor for a lens and a club's colours: { cv } once it is painted, and
   step(ms) paints a few rows more until it is */
function arenaFloor(L, c1, c2, mine, theirs){
  var key = [L.dw, L.dh, L.f0, L.ox, L.oy, L.small ? 1 : 0, L.wall, c1, c2, mine, theirs].join('|');
  for (var i = 0; i < FLOORS.length; i++) if (FLOORS[i].key === key) return FLOORS[i];
  var job = arena().painter(L, c1, c2, mine, theirs), f = { key: key, cv: null, step: function(ms){ if (!f.cv && (f.cv = job.step(ms))) { job = null; PAINTS++; } return f.cv; } };
  FLOORS.unshift(f); FLOORS.length = Math.min(FLOORS.length, 2);
  return f;
}

// ─── the stage ───────────────────────────────────────────────────────────────

/* A court or a room, sized to its host: about 128 cells tall, one cell a
   whole number of pixels, so a 64-cell man stands about half the height.
     opts.room   'nba' | 'col' | 'hs' | 'gl' | 'intl' | 'draft' | 'hall' | 'press'...
     opts.hoop   draw the basket (a court) or not (a room)
     opts.c1, c2 the home colours (the building's), opts.oc the other club's
     opts.me     { look, c1, c2, num, age } */
/* two frames on: a stage fits again once its host has its real size, and
   a desk screen's first fit is a trace size coarser than where it lands */
function settle(fn){ if (typeof requestAnimationFrame === 'function') requestAnimationFrame(function(){ requestAnimationFrame(fn); }); else fn(); }
/* FINE PIXELS A CELL: the most (up to the tracer's 4) that make one fine
   pixel a whole number of device pixels at k CSS pixels a cell. A screen
   where none divides (a 5 pixel cell on a 1x desktop) gets 4 and a near
   even scale, which still reads finer than a whole cell. */
function fineRes(k){
  var d = k * (window.devicePixelRatio || 1);
  for (var r = 4; r >= 2; r--) { var q = d / r; if (q >= 1 && Math.abs(q - Math.round(q)) < 0.01) return r; }
  return Math.max(1, Math.min(4, Math.floor(d)));
}
/* the court's own grid: as many pixels to a cell as leave one a whole number of
   the screen's and no smaller than one of the page's (2 on a desk's own screen),
   so a man here is as fine as he is in a possession (the owner, 2026-12-24) */
function gridRes(k){ var dpr = window.devicePixelRatio || 1, d = k * dpr; for (var r = 4; r >= 2; r--) { var q = d / r; if (Math.abs(q - Math.round(q)) < 0.01 && q >= Math.max(1.5, dpr) - 0.01) return r; } return 1; }
function stage(host, opts){
  cssOnce();
  opts = opts || {};
  var retro = !!opts.hoop, back = retro && !!opts.behind;
  var el = document.createElement('div');
  el.className = 'ct';
  el.style.setProperty('--c1', opts.bug1 || opts.c1 || '#c8102e');
  el.style.setProperty('--oc', opts.oc || '#3a4566');
  el.style.setProperty('--ink1', B.inkOn(opts.bug1 || opts.c1 || '#c8102e'));
  el.style.setProperty('--ink2', B.inkOn(opts.oc || '#3a4566'));
  el.innerHTML = '<canvas aria-hidden="true"></canvas><div class="ct-call" aria-live="polite"></div><div class="ct-rp" hidden>Replay</div>';
  if (opts.grid) el.classList.add('ct-bare');
  host.appendChild(el);
  var cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  var st = { el: el, cw: 160, ch: 128, k: 3, R: 1, room: null, floor: null, fy: 70, floorY: 120, playY: 120, rim: [120, 30], tick: 0, state: {}, opts: opts, raf: 0, timer: 0, dead: false, slow: 1 };
  var road = !!(opts.roomC1 && opts.roomC1 !== opts.c1), roomC1 = opts.roomC1 || opts.c1, roomC2 = opts.roomC2 || opts.c2;
  function fit(){
    var W = el.clientWidth || 360, H = el.clientHeight || 280;
    /* A CEREMONY ON A 3D STAGE (opts.grid, from scenes.js): the room is the
       scene's own, traced behind this canvas, and this canvas is clear. The
       caller hands the cell (CSS pixels), where the room's cell grid falls on
       this box, where its stage floor is and where the man stands, so his
       feet land on the 3D stage, on its grid. No room is drawn here, no
       camera moves it: the scene's lens frames the shot. */
    var gd = opts.grid && opts.grid();
    if (gd) {
      var Rg = gd.R || fineRes(gd.k);
      if (st.bare && gd.cw === st.cw && gd.ch === st.ch && Rg === st.R && gd.k === st.k && gd.left === st.left && gd.top === st.top) return;
      st.bare = true; st.k = gd.k; st.cw = gd.cw; st.ch = gd.ch; st.R = Rg; st.left = gd.left; st.top = gd.top; st.H = H;
      cv.width = gd.cw * Rg; cv.height = gd.ch * Rg;
      cv.style.width = (gd.cw * gd.k) + 'px'; cv.style.height = (gd.ch * gd.k) + 'px';
      cv.style.left = gd.left + 'px'; cv.style.top = gd.top + 'px'; cv.style.bottom = 'auto';
      st.floorY = gd.floorY; st.playY = gd.floorY; st.fy = gd.ch; st.cx = gd.cx;
      st.yaw = CAM.yaw; st.rim = [gd.cx, 0]; st.floor = null; st.room = null; st.soft = null;
      if (st.warmCast) st.warmCast();
      rewarm();
      draw();
      return;
    }
    /* Wide enough for a three: 130 cells across at least, so a phone gets a
       smaller man on a real court rather than a big man cut off at the edge,
       and tall enough for a dunk. Whichever binds sets the cell. */
    /* THE FRAME HOLDS ONCE THE PLAY IS LIVE (st.hold, set at the press). The
       controls leave the screen when you let go, the box grows, and a refit
       here dropped the floor line a quarter of a phone screen in one frame,
       with the shot in the air. Held, the canvas keeps its cell, its top and
       every row it had, and only grows floor at the bottom. */
    if (back && st.W3 && st.W3.tex().ready && st.hold && Math.ceil(W / st.k) === st.cw) { if (H !== st.boxH) { backFit(W, H, true); draw(); } return; }
    if (st.hold && st.room && Math.ceil(W / st.k) === st.cw) {
      var top0 = st.top != null ? st.top : st.H - st.ch * st.k;
      var ch2 = Math.max(st.floorY + 8, Math.ceil((H - top0) / st.k));
      if (ch2 !== st.ch) {
        st.ch = ch2; cv.height = ch2 * st.R; cv.style.height = (ch2 * st.k) + 'px';
        if (ch2 > st.tall) pave();
      }
      st.top = top0; cv.style.top = top0 + 'px'; cv.style.bottom = 'auto';
      draw();
      return;
    }
    var k = Math.max(2, Math.min(Math.floor((H - (opts.pad || 0)) / 124), Math.floor(W / 130)));
    /* a five pixel cell on a plain screen halves into nothing: four does */
    if (retro && k > 3 && gridRes(k) === 1) k--;
    var cw = Math.ceil(W / k), ch = Math.floor(H / k);
    st.H = H;
    var R = retro ? gridRes(k) : fineRes(k);
    if (cw === st.cw && ch === st.ch && R === st.R && st.room) return;
    st.k = k; st.cw = cw; st.ch = ch; st.R = R;
    cv.width = cw * R; cv.height = ch * R;
    cv.style.width = (cw * k) + 'px'; cv.style.height = (ch * k) + 'px';
    /* pinned from the top where the bottom would put it: the box can grow a
       frame before this refit runs (the controls going away), and a canvas
       pinned to the bottom rode down with it for that frame */
    st.top = H - ch * k; cv.style.top = st.top + 'px'; cv.style.bottom = 'auto';
    /* Anything laid over the bottom of the court (the meter) pushes the
       floor up so it never covers the man. */
    st.floorY = ch - 6 - Math.ceil((opts.pad || 0) / k);
    if (opts.stand) st.floorY = Math.max(66, Math.min(st.floorY, Math.round(ch * opts.stand)));
    st.playY = st.floorY;
    /* A tall phone gives the court more rows than the play needs, and they
       went to the crowd: half the screen was blurred stands over a small man.
       A broadcast camera on a tall frame looks down, so the floor line moves
       up and the spare rows are floor around the play, never more stands. */
    var fa = opts.hoop ? 0.46 : 0.58;
    if (opts.hoop && ch > 160 && ch > cw * 0.9) fa = Math.max(0.3, Math.min(0.46, (st.floorY - 122) / ch));
    st.fy = Math.round(ch * fa);
    st.yaw = opts.hoop ? COURT_YAW : CAM.yaw;
    var rimX = Math.round(Math.min(cw * 0.8, cw / 2 + 74));
    st.rim = [rimX, Math.max(18, st.floorY - 86)];  /* ten feet, foreshortened by the camera looking down */
    st.floor = null;
    if (back) { st.fy = Math.round(ch * 0.4); backFit(W, H); draw(); return; }
    if (opts.hoop && arena()) {
      /* A TALL PHONE SPENDS ITS SPARE ROWS ON FLOOR: the play stands higher and
         the near side of the court runs down under it. st.fy is where the stands
         start behind the play, over the boards, and the building fits the frame:
         its wall is set back to meet it (setBack), far enough on a tall frame
         that the basket stands clear of the crowd. */
      if (ch > 160 && ch > cw * 0.9) { st.fy = Math.round(ch * 0.385); st.playY = st.floorY = Math.min(st.floorY, Math.max(124, st.fy + 88)); st.fy = Math.min(st.fy, st.playY - 88); st.rim[1] = Math.max(18, st.playY - 86); }
      setBack(cw, ch, rimX, R);
      pave();
    }
    if (st.warmCast) st.warmCast();
    rewarm();
    if (opts.hoop && arena()) { draw(); return; }
    var art = K.room(opts.room || 'nba', cw, ch, { c1: roomC1, c2: roomC2, floorAt: st.fy / ch, seed: 'court:' + (opts.room || 'nba'), spotAt: 0.5 });
    var im = new Image();
    im.onload = function(){ st.room = im; draw(); };
    im.src = art.url;
    draw();
  }
  st.fit = fit;
  /* THE PLAY STARTS ONCE THERE IS A COURT TO SEE. The floor is painted a few
     rows a frame, and the button was up and the read already running while the
     screen was still an empty panel, up to 0.7s on a desktop. Whatever plays
     here waits for the first whole picture. Never longer than 3s. */
  st.drawn = function(){ return back ? !!(st.W3 && st.W3.tex().ready) : !!st.room; };
  st.whenDrawn = function(then){
    var t0 = performance.now();
    (function look(){ if (st.dead) return; if (st.drawn() || performance.now() - t0 > 3000) return then(); requestAnimationFrame(look); })();
  };
  /* where the picture's floor starts, in CSS pixels down the court's box: the
     line of the stands from the side, the horizon from behind */
  st.line = function(){ return back ? (st.B3 ? st.B3.hy * st.W3.cell / st.W3.dpr : 0) : cv.offsetTop + st.fy * cv.offsetHeight / st.ch; };

  /* ── FROM BEHIND ──
     The same clips, up the floor instead of across it. A clip counts cells
     along the play line to the rim's own spot; FEET says how far out from the
     rim that is on a real floor (the side court is drawn short, so its line
     and an arm's reach at the rim agree). Up the picture 8.6 cells are a foot. */
  var FEET = [[0, 0], [12, 0.9], [26, 2.2], [34, 6], [46, 13], [54, 14.6], [58, 15.4], [70, 24.2], [82, 29], [98, 37], [130, 43]];
  function feetOut(c){ var sg = c < 0 ? -1 : 1; c = Math.abs(c); for (var i = 1; i < FEET.length; i++) if (c <= FEET[i][0] || i === FEET.length - 1) { var a = FEET[i - 1], b = FEET[i]; return sg * (a[1] + (b[1] - a[1]) * Math.min(1.2, (c - a[0]) / (b[0] - a[0]))); } return 0; }
  function backFit(W, H, keep){
    var dpr = window.devicePixelRatio || 1, cell = W3.cellOf(W >= 760, dpr);
    if (!st.W3) { st.W3 = W3.make(cv, { c1: roomC1, c2: roomC2, mine: opts.c1, theirs: opts.stands || opts.oc || '#3a4566', small: /^(hs|gl)$/.test(opts.room || '') }); }
    st.W3.size(W, H, dpr, cell); st.boxH = H;
    cv.style.left = '0'; cv.style.top = '0'; cv.style.bottom = 'auto'; cv.style.transform = 'none';
    /* the controls leave when you let go and the box grows: the picture keeps
       its horizon and only gets more floor under it */
    if (!keep || !st.B3) { var free = H - (opts.pad || 0) - 34; st.B3 = { w: st.W3.w, man: clamp(free * (W >= 760 ? 0.5 : 0.42), 60, 300) * dpr / cell, feet: (H - (opts.pad || 0) - 12) * dpr / cell }; st.B3.hy = st.B3.feet - st.B3.man * W3.HIGH / 6.6; }
    st.cam3 = null;
    if (!st.W3.tex().ready && !st.laying) {
      st.laying = true;
      (function more(){ if (st.dead) return; if (!st.W3.tex().step(10)) return requestAnimationFrame(more); st.laying = false; st.held = true; PAINTS++; st.floor = st.room = st.W3; draw(); })();
    } else if (st.W3.tex().ready) st.floor = st.room = st.W3;
  }
  /* where everybody in a clip is on the real floor */
  function seat(s){
    var t = st.tick || 0, rx = st.rim[0], n = 0, out = [], me = (s.actors || []).filter(function(a){ return a.who === 'me'; })[0];
    (s.actors || []).forEach(function(a){
      var who = a.who === 'me' ? opts.me : a.who; if (!who) return;
      var y = W3.RIM.y + feetOut(rx - a.x), x = 0, mine = a.who === 'me';
      if (!mine) {
        /* a man on the play line would stand inside you or behind the camera: his man is a step to
           the ball side, and a teammate who was behind you is out on the wing */
        if (who.c1 === (opts.me || {}).c1 && me && a.x < me.x) { x = -11; y = W3.RIM.y + feetOut(rx - me.x) - 6; }
        else x = (n++ % 2 ? -1.7 : 1.5);
        /* you have gone by him: he is a step wide of the camera's line to you */
        if (me && who.c1 !== (opts.me || {}).c1 && y > W3.RIM.y + feetOut(rx - me.x) + 0.8) x = x < 0 ? -4.4 : 4.4;
      }
      var was = st.last3 && st.last3[out.length], moved = was && was.who === a.who ? Math.abs(a.x - was.cx) : 0;
      if (moved > 0) st.run3 = (st.run3 || 0) + moved * 0.06;
      var turn = /^(cheer|sad)/.test(a.pose) && mine ? !a.flip : !!a.flip;
      out.push({ who: a.who, k: kitFor(who, mine), a: a, cx: a.x, x: x, y: y, z: (a.jump || 0) / 8.6, pose: strideOf(a.pose, moved * 3, st.run3 * 6), face: turn ? Math.PI : x === 0 || mine ? 0 : Math.atan2(-x, 8), id: 'a' + out.length });
    });
    st.last3 = out;
    return out;
  }
  function ball3(b, men){
    if (!b) return null;
    var best = null, bd = 1e9, z = Math.max(0.47, (st.playY - b.y) / 8.6);
    men.forEach(function(m){ var top = m.a.y - 96 - (m.a.jump || 0), d = Math.abs(b.x - m.a.x); if (d < 17 && b.y > top && d < bd) { bd = d; best = m; } });
    /* in somebody's hands, or bouncing under one */
    if (best && !/^(shot[34]|stand|cheer|sad|dunk4|block|up|walk|run)/.test(best.a.pose)) {
      if (/^dribble/.test(best.a.pose)) return { m: best, hand: 1, down: clamp(1 - (z - 0.5) / 2.6, 0, 1) };
      return { m: best, hand: /^dunk[23]/.test(best.a.pose) ? 1 : 2, top: /^(shot[12]|dunk)/.test(best.a.pose) };
    }
    var me = men.filter(function(m){ return m.who === 'me'; })[0], mate = men.filter(function(m){ return m.x < -5; })[0], rx = st.rim[0];
    if (mate && me && b.x < me.a.x) { var u0 = clamp((b.x - mate.a.x) / Math.max(1, me.a.x - mate.a.x), 0, 1); return { x: lerp(mate.x, me.x, u0), y: lerp(mate.y, me.y, u0), z: z }; }
    if (me && b.x <= rx + 1 && b.x > me.a.x && z > 3) { var u = clamp((b.x - me.a.x) / Math.max(1, rx - me.a.x), 0, 1); return { x: 0, y: lerp(me.y, W3.RIM.y, u), z: z }; }
    return { x: (b.x - rx) * 0.05, y: W3.RIM.y + feetOut(rx - b.x), z: z };
  }
  /* the frame between two poses, as a possession draws them (courtman.js) */
  var FR3 = {};
  function frame3(m, now){ return REDUCED ? m.pose : CM.between(FR3[m.id] || (FR3[m.id] = {}), m.pose, now); }
  function behindDraw(s){
    var w = st.W3, B3 = st.B3, now = performance.now() / 1000, dt = Math.min(0.1, st.t3 ? now - st.t3 : 0.016); st.t3 = now;
    if (!w.tex().ready) { w.fill('#121624'); w.end(); return; }
    var men = seat(s), me = men.filter(function(m){ return m.who === 'me'; })[0] || men[0] || { x: 0, y: 24, z: 0 }, b = ball3(s.ball, men);
    /* the camera: behind him, in over his shoulder once he goes up, then it
       holds there and lets the ball go */
    var up = !!me.a && /^(shot|dunk|lay)/.test(me.a.pose), v = { w: B3.w, man: B3.man, feet: B3.feet, dist: up ? 11.2 : W3.DIST, lat: (up ? 2.3 : W3.LAT) * (opts.centre ? 0.35 : 1), f: B3.man * W3.DIST / 6.6 * (up ? 1.08 : 1) }, c, k = REDUCED ? 1 : 1 - Math.exp(-6 * dt);
    /* his feet stay in it as it comes in, and the top of the glass does: on a
       low screen it stands back until both do */
    for (var n = 0; n < 12; n++) { c = W3.behind(me.x, Math.max(me.y, 9), v); c.hy = Math.min(B3.hy, B3.feet + 3 - c.f * c.h / v.dist); if (W3.project(c, 0, 4, 12.9).y > 2) break; v.dist += 1; }
    if (!st.cam3) st.cam3 = c; else ['x', 'y', 'yaw', 'f', 'h', 'hy'].forEach(function(q){ st.cam3[q] += (c[q] - st.cam3[q]) * k; });
    var shot = Object.assign({}, st.cam3), kick = s.rimShake ? (s.rimShake % 2 ? 1 : -1) : 0;
    if (st.shake > 0.25) { kick += (Math.floor(now * 60) % 2 ? -1 : 1) * Math.round(st.shake); st.shake *= 0.8; } else st.shake = 0;
    if (!REDUCED) shot.hy += kick * w.u;
    var wild = s.mood && (s.mood === 'us') !== road;
    w.begin(shot, { t: now, up: wild && !REDUCED ? 0.8 : 0 });
    if (!REDUCED) w.flashes(now, s.flash ? 5 : s.loud >= 3 ? 2 : 1);
    var cast = castBack(s), drawn = {};
    men.concat(cast).forEach(function(m){ w.shadow(m.x, m.y, 1.25, m.z); });
    if (s.dust) s.dust.forEach(function(d){ w.ring(0, W3.RIM.y + feetOut(st.rim[0] - d.x), 0.6 + d.t * 0.35, '#e6d6be', true); });
    men.concat(cast).forEach(function(m){ m.d = w.man(m.k, frame3(m, now), m.x, m.y, m.z, m.face, { id: m.id, first: m === me }); drawn[m.id] = m.d; });
    men.forEach(function(m){ if (m !== me && m.d && me.d && m.d.d < me.d.d - 0.8 && Math.abs(m.d.x - me.d.x) < me.d.h * 0.4) m.d.mesh = true; });
    if (b) {
      var q = b, by = 0.35;
      if (b.m) { var h = b.m.d && b.m.d.hand(b.hand); q = h ? { x: h.x, y: h.y, z: b.down != null ? (h.z - 0.42) * (1 - b.down) + 0.47 * b.down : h.z + (b.top ? 0.45 : 0.1) } : null; by = h && h.behind ? -0.4 : 0.6; }
      if (q) { w.shadow(q.x, q.y, 0.5, q.z * 0.6); st.ball3 = w.ball(q.x, q.y, q.z, Math.floor(now * 11), by); }
    }
    var net = s.net || 0;
    st.hoop3 = w.hoop({ gold: FX.flash > 0, snap: net === 1 ? 1.35 : net === 2 ? 0.8 : 1, through: net > 0, shake: REDUCED ? 0 : kick, clock: opts.clock || '' });
    w.flush();
    st.me3 = me.d;
    if (FX.sparks.length) sparks();
    if (FX.flash > 0) { FX.flash--; FX.flashed++; }
    if (s.confetti && !REDUCED) for (var i = 0; i < 46; i++) { var hh = B.hash('cf' + i), cx = (hh % 997) / 997 * w.w + Math.sin(now * 2 + i) * 4 * w.u, cy = ((now * w.u * (22 + (hh >>> 9) % 26) + (hh >>> 4) % 900) % (w.h + 20)) - 10; w.rect(cx, cy, 2 * w.u, (i % 3 ? 2 : 1) * w.u, [opts.c1, opts.c2, '#ffd166', '#ffffff'][i % 4]); }
    w.end();
    if (FX.up) carry(s);
  }
  /* the rest of the floor, spread up it on both sides (the side court only had
     room behind the play) */
  function castBack(s){
    var out = [], now = performance.now();
    if (!st.cast || s.noFloor) { st.castDrawn = 0; return out; }
    st.cast.forEach(function(c, i){
      if (!c.at) return;
      var t = (st.tick || 0) + c.ph, mood = s.mood, up = mood && ((mood === 'us') === (c.side === 'us'));
      var pose = !mood ? (c.side === 'us' && c.at[2] !== 1 ? 'ready' : c.at[2] === 1 ? 'ready' : 'block0') : up ? (Math.floor(t / 3) % 2 ? 'cheer1' : 'cheer0') : (c.ph % 2 ? 'sad0' : 'sad1');
      var me = st.last3 && st.last3[0] || { x: 0, y: 24 }, face = c.at[2] === 1 ? Math.atan2(-c.at[0], 0.4) : Math.atan2(me.x - c.at[0], c.at[1] - me.y);
      out.push({ who: c.who, k: kitFor(c.who), a: { x: 0, y: 0, pose: pose }, x: c.at[0], y: c.at[1], z: up && Math.floor(t / 3) % 2 ? 0.4 : 0, pose: pose, face: face, id: 'c' + i });
    });
    st.castDrawn = out.length; st.castMoved = out.filter(function(m){ return !/^(ready|block0|stand)/.test(m.pose); }).length;
    return out;
  }
  /* how far off the far wall is, in feet, for the stands to start at st.fy
     (read at the middle of the play: the wall runs down the screen to the rim) */
  function setBack(cw, ch, rimX, R){
    var L = lensOf(cw, ch, rimX, st.playY, R), lo = 29, hi = 80;
    for (var i = 0; i < 12; i++) {
      L.wall = (lo + hi) / 2;
      var q = arena().line(L), x = (rimX - 40) * R, y = q[0].y + (q[1].y - q[0].y) * (x - q[0].x) / (q[1].x - q[0].x);
      if (y > st.fy * R) lo = L.wall; else hi = L.wall;
    }
    st.wall = Math.round(hi * 2) / 2;
  }
  function pave(){
    st.tall = Math.max(st.ch, Math.ceil((window.innerHeight || 0) / st.k));
    st.lens = lensOf(st.cw, st.tall, st.rim[0], st.playY, st.R, /^(hs|gl)$/.test(opts.room || ''));
    st.lens.wall = st.wall;
    var f = arenaFloor(st.lens, roomC1 || '#c8102e', roomC2 || '#ffffff', opts.c1 || '#c8102e', opts.stands || opts.oc || '#3a4566');
    st.laid = f; st.floor = st.room = f.cv;
    /* painted a few rows a frame, so a slow phone never stops on the press; a
       refit in the middle of a play finishes it, since the play is on screen */
    if (!f.cv && st.held) st.floor = st.room = f.step(1e9);
    if (!f.cv && !st.laying) {
      st.laying = true;
      (function more(){
        if (st.dead) return;
        var g = st.laid; if (!g.step(10)) return requestAnimationFrame(more);
        st.laying = false; st.held = true; st.floor = st.room = g.cv; draw();
      })();
    }
  }
  /* where a man at (x, y) stands on the painted floor. Clips count cells evenly
     and the lens does not, by a few cells at the arc and none at the rim. */
  function foot(x, y){
    var ay = sy(x, y);
    if (!st.lens) return [x, ay];
    var q = courtAt(x - st.rim[0], ay - st.playY), p = arena().project(st.lens, q[1] / CELLS, RIMY - q[0] / CELLS, 0);
    return [p.x / st.R, p.y / st.R];
  }
  st.foot = foot;
  var ro = window.ResizeObserver ? new ResizeObserver(fit) : null;
  if (ro) ro.observe(el); else window.addEventListener('resize', fit);

  /* a position on the fine grid: a third or a quarter of a cell */
  function fine(v){ return Math.round(v * st.R) / st.R; }
  function rect(x, y, w, h, c){ ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  /* where a clip's point is on screen: a step toward the rim is also a step
     along the court's axis, which the corner camera sees rising or falling */
  function sy(x, y){ return opts.hoop ? y + Math.round((x - st.rim[0]) * SLOPE) : y; }
  /* filled and lined a pixel at a time: a canvas path has soft edges, and on
     this grid a soft edge is a smear */
  function quad(p, col){
    var u = 1 / st.R, y0 = 1e9, y1 = -1e9; ctx.fillStyle = col;
    p.forEach(function(q){ y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
    for (var y = Math.floor(y0 / u) * u; y < y1; y += u) { var xs = [], m = y + u / 2; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; if (a[1] <= m !== b[1] <= m) xs.push(a[0] + (m - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } if (xs.length > 1) { var l = fine(Math.min(xs[0], xs[1])), e = fine(Math.max(xs[0], xs[1])); if (e > l) ctx.fillRect(l, y, e - l, u); } }
  }
  function pline(p, col){ ctx.fillStyle = col; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length], n = Math.ceil(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]))) || 1; for (var j = 0; j <= n; j++) ctx.fillRect(Math.round(a[0] + (b[0] - a[0]) * j / n), Math.round(a[1] + (b[1] - a[1]) * j / n), 1, 1); } }
  function blob(x, y, rx, ry, col){ ctx.fillStyle = col; var u = 1 / st.R; for (var j = -ry; j <= ry; j += u) { var q = 1 - (j / ry) * (j / ry); if (q > 0) { var w = fine(rx * Math.sqrt(q)); ctx.fillRect(fine(x) - w, fine(y + j), w * 2, u); } } }
  var METAL = B.ramp('#4a5470'), GLASS = 'rgba(200,225,255,.30)';
  /* The basket: a stanchion with a padded base, the arm, the glass seen edge
     on with its frame and a glint, the rim traced in two halves so a ball can
     drop between them, and a net that snaps. */
  function hoopBack(s){
    /* the stanchion stands behind the baseline, further along the court, and
       the arm reaches back over it to the glass */
    var rx = st.rim[0], ry = st.rim[1] + (s.rimShake ? (s.rimShake % 2 ? -1 : 1) : 0);
    var gU = 7, pU = 22, gx = rx + gU * UX, gy = ry + gU * UY, px = Math.round(rx + pU * UX), base = Math.round(st.playY + pU * UY);
    rect(px - 2, ry - 6 + pU * UY, 4, base - (ry - 6 + pU * UY), METAL[2]); rect(px - 2, ry - 6 + pU * UY, 1, base - (ry - 6 + pU * UY), METAL[4]);
    rect(px - 5, base - 12, 10, 12, mix(roomC1 || '#c8102e', '#05070d', 0.25)); rect(px - 5, base - 12, 10, 1, mix(roomC1 || '#c8102e', '#ffffff', 0.25));
    quad([[gx, gy - 5], [px, ry - 6 + pU * UY], [px, ry - 3 + pU * UY], [gx, gy - 2]], METAL[2]);
    var back = rimArt('back');
    ctx.drawImage(back, Math.round(rx - back.cw / 2), Math.round(ry - back.chh / 2), back.cw, back.chh);
  }
  /* the glass, a pane across the court behind the rim, seen from the corner */
  function glass(s){
    var rx = st.rim[0], ry = st.rim[1] + (s.rimShake ? (s.rimShake % 2 ? -1 : 1) : 0);
    var gx = rx + 7 * UX, gy = ry + 7 * UY, hw = 13, top = -24, bot = 6;
    var a = [gx + VX * hw, gy + VY * hw], b = [gx - VX * hw, gy - VY * hw];
    quad([[a[0], a[1] + top], [b[0], b[1] + top], [b[0], b[1] + bot], [a[0], a[1] + bot]], GLASS);
    pline([[a[0], a[1] + top], [b[0], b[1] + top], [b[0], b[1] + bot], [a[0], a[1] + bot]], '#eef2fb'); var sq = 5;
    pline([[gx + VX * sq, gy + VY * sq - 9], [gx - VX * sq, gy - VY * sq - 9], [gx - VX * sq, gy - VY * sq - 1], [gx + VX * sq, gy + VY * sq - 1]], '#cfd8ec');
    if (!REDUCED && st.tick % 24 < 3) rect(Math.round(gx - 2 + (st.tick % 24) * 2), Math.round(gy + top + 3 + (st.tick % 24) * 5), 1, 4, '#ffffff');
  }
  function hoopFront(s){
    var rx = st.rim[0], ry = st.rim[1] + (s.rimShake ? (s.rimShake % 2 ? -1 : 1) : 0);
    var n = s.net || 0;
    var len = n === 1 ? 13 : n === 2 ? 8 : 10, wide = n === 2 ? 1 : 0;
    for (var i = 0; i < 7; i++) {
      var x0 = rx - 6 + i * 2, x1 = rx - 3 + i + (n === 1 ? 0 : wide * (i - 3) * 0.3);
      for (var y = 0; y < len; y++) {
        var u = y / len, xx = Math.round(lerp(x0, x1, u) + (y % 3 === 1 ? 0.5 : 0));
        rect(xx, ry + 1 + y, 1, 1, i < 2 ? '#aab2c4' : y % 2 ? '#eef1f6' : '#c3c9d6');
      }
    }
    for (var j = 0; j < 4; j++) rect(rx - 4 + j * 2, ry + 1 + Math.round(len * 0.45), 2, 1, '#aab2c4');
    var front = rimArt('front');
    ctx.drawImage(front, Math.round(rx - front.cw / 2), Math.round(ry - front.chh / 2), front.cw, front.chh);
  }

  /* A GREEN RELEASE PAYS OFF, as it does on a possession you play
     (possession-ui.js): when your green goes down the rim is gold for three
     frames and pixel sparks fly off it, in the men's own cells. The clip that
     shows the ball going through carries `green`, and st.play sets it off on
     the clip's first tick, never on a replay. A miss throws nothing, and
     reduced motion gets the word only. Nothing here is read by a clip, a
     meter or the engine. */
  var FX = st.fx = { green: false, word: '', wordAt: null, me: null, rise: false, up: null, spawned: 0, flashed: 0, flash: 0, sparks: [], t: 0 };
  function rimArt(half){
    var o = { half: half, res: st.R };
    if (FX.flash > 0) o.ink = { rim: '#ffd166' };
    return B.propCanvas('rim', o);
  }
  /* the gold rim is traced while the ball is in the air, not on the frame it
     is needed */
  st.warmGold = function(){
    if (REDUCED || !opts.hoop) return;
    var ric = window.requestIdleCallback || function(f){ return setTimeout(f, 60); };
    ric(function(){ if (!st.dead) ['back', 'front'].forEach(function(h){ B.propCanvas('rim', { half: h, res: st.R, ink: { rim: '#ffd166' } }); }); });
  };
  function burst(){
    if (REDUCED) return;
    FX.flash = 3; FX.t = performance.now();
    for (var k = 0; k < 24; k++) {
      var h = B.hash('spark:' + (FX.spawned + k)), a = Math.PI * (1.05 + ((h & 255) / 255) * 0.9), v = 45 + ((h >>> 8) & 15) * 6.5;
      FX.sparks.push({ x: back && st.hoop3 ? st.hoop3.x : st.rim[0], y: back && st.hoop3 ? st.hoop3.y : st.rim[1], vx: Math.cos(a) * v * 0.9, vy: Math.sin(a) * v * 0.8, t: 0, life: 0.35 + ((h >>> 12) & 7) * 0.05, c: ['#fff7dc', '#ffd166', '#ffd166', '#e8a530'][(h >>> 16) & 3], big: (h >>> 20) % 2 === 0 });
    }
    FX.spawned += 24;
  }
  function sparks(){
    if (!FX.sparks.length) return;
    var now = performance.now(), dt = Math.min(0.05, Math.max(0, (now - FX.t) / 1000)); FX.t = now;
    FX.sparks = FX.sparks.filter(function(p){
      p.t += dt; if (p.t >= p.life) return false;
      var g3 = back ? st.W3.u : 1; p.vy += 220 * dt; p.x += p.vx * dt * g3; p.y += p.vy * dt * g3;
      var z = p.big && p.t < p.life * 0.6 ? 2 : 1;
      if (back) { var u3 = st.W3.u; st.W3.rect(p.x, p.y, (z + 1) * u3, (z + 1) * u3, p.c); } else rect(p.x, p.y, z, z, p.c);
      return true;
    });
  }
  /* where the top of him is on the screen now (his hair, his hands or the
     ball over them), in CSS pixels of the court's box: the camera is a
     transform on the canvas, so the canvas is asked where it is */
  st.overMe = function(){
    var a = (st.state.actors || []).filter(function(x){ return x.who === 'me'; })[0];
    if (!a || !opts.me) return null;
    if (back) { var d = st.me3, z = st.W3.cell / st.W3.dpr; return d ? { jump: a.jump || 0, x: d.x * z - (st.hoop3 && Math.abs(d.x - st.hoop3.x) < 5 * st.hoop3.s + 20 ? 54 : 0), y: (d.top - 2) * z } : null; }   /* a step to his left when the glass is over him */
    var ft = foot(a.x, a.y), top = ft[1] - artOf(opts.me, a.pose, a.flip, st.R).ay - (a.jump || 0), b = st.state.ball;
    if (b && Math.abs(b.x - a.x) < 16) top = Math.min(top, ballOn(b)[1] - 5);
    var r = cv.getBoundingClientRect(), e0 = el.getBoundingClientRect();
    return { jump: a.jump || 0, x: r.left - e0.left + ft[0] / st.cw * r.width, y: r.top - e0.top + (top - 1) / st.ch * r.height };
  };

  /* he can go up after he lets go (a dunk is loaded on the floor), and he
     went up through his own word: it stays over him, and never comes down */
  function carry(s){
    var w = FX.up;
    if (!w || !w.el.parentNode) { FX.up = null; return; }
    var a = (s.actors || []).filter(function(x){ return x.who === 'me'; })[0], j = a ? a.jump || 0 : 0;
    var y = Math.max(w.roof, w.y - Math.max(0, j - w.jump) * (back ? st.B3.man * st.W3.cell / st.W3.dpr / 57 : st.k));
    if (y < w.at - 0.5) { w.at = y; w.el.style.top = Math.round(y) + 'px'; }
  }

  var conf = [];
  /* A MAN WHO FACES THE OTHER WAY IS PAINTED FACING IT (roomman.js, 2026-12-25).
     He was his own picture turned over, number and all: a 35 on a teammate at the
     title read as 2E. The old rig is still turned over. */
  function styled(){ return !!(B.styled && B.styled()); }
  function yawOf(flip){ return flip && styled() ? -st.yaw : st.yaw; }
  function drawActor(a, refl){
    var who = a.who === 'me' ? opts.me : a.who;
    if (!who) return;
    if (retro) {
      var fr = foot(a.x, a.y), px = fine(fr[0]), py = fine(fr[1]), art = artOf(who, a.fr || strideOf(a.pose, a.moved || 0, st.tick), a.flip, st.R), up = fine(a.jump || 0);
      if (refl) { ctx.save(); ctx.globalAlpha = 0.13; ctx.beginPath(); ctx.rect(0, py + 1, st.cw, 18); ctx.clip(); ctx.translate(0, py * 2 + 2 + up); ctx.scale(1, -1); ctx.drawImage(art.cv, px - fine(art.ax), py - fine(art.ay), art.w, art.h); ctx.restore(); return; }
      ctx.drawImage(art.cv, px - fine(art.ax), py - fine(art.ay) - up, art.w, art.h);
      return;
    }
    var ft = foot(a.x, a.y), ax = ft[0], ay = ft[1], turned = !!a.flip && styled(), flipped = a.flip && !turned, sp = sprite(who, a.pose, yawOf(a.flip), st.R, false, !st.settled, st);
    var j = a.jump || 0, x = fine(ax) - 22, y = fine(ay - 62 - j);
    if (refl) {
      /* the floor is varnished: a faint, upside-down copy under the feet */
      ctx.save(); ctx.globalAlpha = 0.13;
      ctx.beginPath(); ctx.rect(0, ay + 1, st.cw, 20); ctx.clip();
      ctx.translate(flipped ? x + 44 : x, ay * 2 + 2 + j); ctx.scale(flipped ? -1 : 1, -1);
      ctx.drawImage(sp, 0, fine(ay - 62), B.W, B.H);
      ctx.restore();
      return;
    }
    if (a.alpha != null) { ctx.save(); ctx.globalAlpha = a.alpha; }
    if (flipped) { ctx.save(); ctx.translate(x + 44, y); ctx.scale(-1, 1); ctx.drawImage(sp, 0, 0, B.W, B.H); ctx.restore(); }
    else ctx.drawImage(sp, x, y, B.W, B.H);
    if (a.alpha != null) ctx.restore();
  }
  /* the state between two ticks: positions slide, poses do not */
  function blendState(a, b, f){
    if (!b || f <= 0) return a;
    var r = Object.assign({}, a), near = function(p, q, lim){ return Math.abs(p - q) <= lim; };
    var L = function(p, q){ return fine(p + (q - p) * f); };
    if (a.actors && b.actors) r.actors = a.actors.map(function(x, i){
      var y = b.actors[i];
      if (!y || y.who !== x.who || !near(x.x, y.x, 24) || !near(x.y, y.y, 24)) return x;
      var o = Object.assign({}, x); o.x = L(x.x, y.x); o.y = L(x.y, y.y); o.moved = Math.abs(y.x - x.x);
      if (x.jump != null || y.jump != null) o.jump = L(x.jump || 0, y.jump || 0);
      return o;
    });
    if (a.ball && b.ball && near(a.ball.x, b.ball.x, 40) && near(a.ball.y, b.ball.y, 40)) { r.ball = Object.assign({}, a.ball); r.ball.x = L(a.ball.x, b.ball.x); r.ball.y = L(a.ball.y, b.ball.y); }
    if (a.focus != null && b.focus != null) r.focus = L(a.focus, b.focus);
    return r;
  }
  function draw(){
    var s = st.next ? blendState(st.state || {}, st.next, st.frac) : st.state || {};
    if (back) { if (st.W3) behindDraw(s); return; }
    ctx.setTransform(st.R, 0, 0, st.R, 0, 0);
    ctx.clearRect(0, 0, st.cw, st.ch);
    ctx.imageSmoothingEnabled = false;
    var fy = st.fy;
    /* the lights come up on a finished floor */
    if (opts.hoop && !st.floor && arena()) { rect(0, 0, st.cw, st.ch, '#121624'); return; }
    if (st.floor) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(st.floor, 0, 0);
      if (!REDUCED) {
        /* whoever the building is for, on their feet when it goes their way */
        var A = arena(), ln = A.line(st.lens), now = performance.now() / 1000;
        if (s.mood && (s.mood === 'us') !== road) A.hop(ctx, st.floor, ln[0], ln[1], cv.width, Math.round(st.cw / 9), now, 2);
        A.bulbs(ctx, now, s.flash ? 4 : s.loud >= 3 ? 2 : 1, cv.width, st.fy * st.R, st.R);
      }
      ctx.setTransform(st.R, 0, 0, st.R, 0, 0);
    } else if (st.room) {
      /* the top of the picture is the top of the room, never the whole room
         squeezed into it: drawn whole, a ceremony showed its floor twice, a
         black seam between (the walkout, the enshrinement) */
      ctx.drawImage(st.room, 0, 0, st.cw, fy, 0, 0, st.cw, fy);
      ctx.drawImage(st.room, 0, fy, st.cw, st.ch - fy, 0, fy, st.cw, st.ch - fy);
    } else if (!st.bare) rect(0, 0, st.cw, st.ch, '#0b0e1a');
    /* depth: a room's upper half falls into the dark (the arena's own light does it on a court) */
    if (!st.bare && !st.floor) {
      var gr = ctx.createLinearGradient(0, 0, 0, fy);
      gr.addColorStop(0, 'rgba(4,6,14,.62)'); gr.addColorStop(0.7, 'rgba(4,6,14,.18)'); gr.addColorStop(1, 'rgba(4,6,14,0)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, st.cw, fy);
    }
    if (s.flash && !REDUCED && !st.floor) for (var f = 0; f < 6; f++) { var fx2 = ((st.tick * 37 + f * 53) % st.cw), fyy = ((st.tick * 11 + f * 29) % Math.round(st.ch * 0.5)); rect(fx2, fyy, 1, 1, '#fffbe8'); rect(fx2 - 1, fyy, 3, 1, 'rgba(255,251,232,.5)'); rect(fx2, fyy - 1, 1, 3, 'rgba(255,251,232,.5)'); }
    if (s.spot) { ctx.fillStyle = 'rgba(5,7,13,.55)'; ctx.fillRect(0, 0, st.cw, st.ch); }
    if (opts.hoop) hoopBack(s);
    /* the frame between two poses, the way the possession has it, once the worker
       has it: a clip changes pose a few times a second and he used to snap */
    if (retro && !REDUCED) { var tnow = performance.now() / 1000; (s.actors || []).forEach(function(a, i){ var who = a.who === 'me' ? opts.me : a.who, ps = strideOf(a.pose, a.moved || 0, st.tick), id = a.who === 'me' ? 'me' : i; if (!who) return; var fr = CM.between(FR3[id] || (FR3[id] = {}), ps, tnow); a.fr = fr === ps || W3.ready(kitFor(who), fr, a.flip ? 5 : 3, SIDE_H * st.R) ? fr : ps; }); }
    var acts = (s.actors || []).concat(floorCast(s)).sort(function(a, b){ return (a.y + (a.z || 0)) - (b.y + (b.z || 0)); });
    /* how many men in this frame are still waiting on their fine trace
       (a checker reads it: a court should open with none waiting) */
    st.waiting = acts.filter(function(a){ var w = a.who === 'me' ? opts.me : a.who; return !retro && w && !fineReady(w, a.pose, yawOf(a.flip), st.R); }).length;
    if (st.floor) acts.forEach(function(a){ drawActor(a, true); });
    var ball = s.ball;
    if (!ball) trail = [];
    /* the ball's shadow on the floor, smaller and fainter the higher it is */
    if (ball && st.floor) { var gy = ball.floor || st.playY, bf = foot(ball.x, gy), hgt = Math.max(0, gy - ball.y), sw = Math.max(1, 4 - Math.round(hgt / 18));
      blob(bf[0], bf[1], sw, Math.max(1, sw * 0.4), 'rgba(12,8,20,.42)'); }
    if (ball && ball.behind) drawBall(ball);
    acts.forEach(function(a){
      var ft = foot(a.x, a.y), ax2 = ft[0], ay2 = ft[1];
      if (s.spot) { var sw2 = 30; ctx.fillStyle = 'rgba(255,236,196,.16)'; ctx.fillRect(Math.round(ax2) - sw2 / 2, 0, sw2, ay2 + 2); }
      var j = a.jump || 0;
      /* one hard blob on a court, smaller the higher he is */
      if (retro) { blob(ax2, ay2 - 1, Math.max(6, 12 - j / 5), Math.max(2, 4.4 - j / 12), 'rgba(12,8,20,.46)'); drawActor(a, false); return; }
      /* seen from above, a shadow is a patch on the floor, not a line */
      var shw = Math.max(5, 11 - j / 4), al = Math.max(0.12, 0.42 - j / 120);
      /* a soft contact shadow, an ellipse on the floor, fainter in the air */
      var sg = ctx.createRadialGradient(ax2, ay2, 0, ax2, ay2, shw);
      sg.addColorStop(0, 'rgba(0,0,0,' + al.toFixed(2) + ')'); sg.addColorStop(0.6, 'rgba(0,0,0,' + (al * 0.55).toFixed(2) + ')'); sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save(); ctx.translate(0, ay2); ctx.scale(1, 0.32); ctx.translate(0, -ay2);
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(ax2, ay2, shw, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      drawActor(a, false);
    });
    if (opts.hoop) hoopFront(s);
    if (ball && !ball.behind) drawBall(ball);
    if (opts.hoop) glass(s);
    if (opts.hoop) { sparks(); if (FX.flash > 0) { FX.flash--; FX.flashed++; } }
    if (s.dust) s.dust.forEach(function(d0){ var df = foot(d0.x, d0.y), d = { x: df[0], y: df[1], t: d0.t }, r = d.t; rect(d.x - r, d.y - 1, 1, 1, 'rgba(230,214,190,.7)'); rect(d.x + r, d.y - 1, 1, 1, 'rgba(230,214,190,.7)'); rect(d.x - r + 1, d.y - 2, 1, 1, 'rgba(230,214,190,.45)'); rect(d.x + r - 1, d.y - 2, 1, 1, 'rgba(230,214,190,.45)'); });
    if (s.props) s.props.forEach(function(p){ drawProp(p); });
    if (s.confetti && !REDUCED) {
      if (conf.length < 70) for (var c = 0; c < 4; c++) conf.push({ x: Math.random() * st.cw, y: -2, v: 0.6 + Math.random() * 0.9, c: [opts.c1, opts.c2, '#ffd166', '#ffffff'][(Math.random() * 4) | 0] });
      conf.forEach(function(p){ p.y += p.v; p.x += Math.sin((p.y + p.v * 9) / 6) * 0.4; rect(p.x, p.y, (p.y | 0) % 3 ? 2 : 1, 1, p.c); });
      conf = conf.filter(function(p){ return p.y < st.ch; });
    } else if (!s.confetti) conf = [];
    if (FX.up) carry(s);
    if (!st.bare) { lens(s); camera(s); }
  }
  /* THE BROADCAST CAMERA. It leans in when the building gets loud and further
     on a replay, toward wherever the ball is, and kicks when the rim shakes.
     It eases every frame, so a cut in the clip is a push, never a jump. It is
     a transform on the canvas, so the HUD over it never moves. Reduced motion
     gets the still camera. */
  var cam = { z: 1, x: 50, y: 60 };
  function camera(s){
    if (REDUCED) return;
    var tz = 1 + (s.loud >= 3 ? 0.07 : s.loud >= 2 ? 0.035 : 0) + (el.classList.contains('ct-bars') ? 0.06 : 0);
    var b = s.ball, fx = b ? b.x : (s.focus != null ? s.focus : st.rim[0] - 40), fyy = b ? sy(b.x, b.y) : st.playY - 40;
    var tx = clamp(fx / st.cw * 100, 15, 85), ty = clamp(fyy / st.ch * 100, 20, 85);
    cam.z += (tz - cam.z) * 0.08; cam.x += (tx - cam.x) * 0.06; cam.y += (ty - cam.y) * 0.06;
    var k = s.rimShake ? (s.rimShake % 2 ? 1 : -1) * st.k * 0.8 : 0;
    if (st.shake > 0.25) { k += (Math.random() < 0.5 ? -1 : 1) * st.shake * st.k * 0.5; st.shake *= 0.8; } else st.shake = 0;
    cv.style.transformOrigin = cam.x.toFixed(2) + '% ' + cam.y.toFixed(2) + '%';
    cv.style.transform = 'translateX(-50%) translate(' + k.toFixed(1) + 'px,' + (k * 0.5).toFixed(1) + 'px) scale(' + cam.z.toFixed(4) + ')';
  }
  /* THE LENS: what makes it read as a broadcast camera rather than a
     diagram. Two arena light shafts falling on the play (added light), and a
     vignette that pulls the corners down. Light, not pixels: nothing here is
     drawn on the grid, the way a console's post pass sits over its sprites. */
  function lens(s){
    var w = st.cw, h = st.ch;
    if (st.floor && !s.spot) {
      var fx = s.focus != null ? s.focus : st.rim[0] - 40;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      [[fx - 26, 0.05], [fx + 30, 0.04]].forEach(function(b){
        var g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, 'rgba(255,240,210,' + b[1] + ')'); g.addColorStop(0.8, 'rgba(255,240,210,' + (b[1] * 0.4).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,240,210,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(b[0] - 6, 0); ctx.lineTo(b[0] + 6, 0); ctx.lineTo(b[0] + 30, h); ctx.lineTo(b[0] - 30, h); ctx.closePath(); ctx.fill();
      });
      ctx.restore();
    }
    var v = ctx.createRadialGradient(w / 2, h * 0.55, Math.min(w, h) * 0.35, w / 2, h * 0.55, Math.max(w, h) * 0.78);
    v.addColorStop(0, 'rgba(3,4,10,0)'); v.addColorStop(1, 'rgba(3,4,10,.55)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
  }
  /* THE BALL CARRIES A TRAIL when it flies: the last few places it was,
     drawn as fading discs behind it, the motion streak a console puts on a
     fast object. A cut (a jump of more than a few cells) starts it over. */
  var trail = [];
  /* the ball is where the man under it is: moved with the floor below it */
  function ballOn(b){ var f = foot(b.x, st.playY); return [f[0], sy(b.x, b.y) + f[1] - sy(b.x, st.playY)]; }
  function drawBall(b){
    var on = ballOn(b), bx = fine(on[0]), by = fine(on[1]), last = trail[trail.length - 1];
    if (last && Math.hypot(bx - last[0], by - last[1]) > 14) trail = [];
    if (!last || last[0] !== bx || last[1] !== by) { trail.push([bx, by]); if (trail.length > 6) trail.shift(); }
    if (!REDUCED && trail.length > 2) {
      var moving = Math.hypot(bx - trail[0][0], by - trail[0][1]) > 6;
      if (moving) for (var i = 0; i < trail.length - 1; i++) {
        var q = (i + 1) / trail.length;
        blob(trail[i][0], trail[i][1], 1 + 2.4 * q, 1 + 2.4 * q, 'rgba(255,186,120,' + (0.24 * q).toFixed(3) + ')');
      }
    }
    if (retro) { var b3 = W3.ballArt(4 * st.R, Math.floor((b.spin || 0) / 2)); ctx.drawImage(canvasOf(b3), bx - fine(b3.ax / st.R), by - fine(b3.ay / st.R), b3.w / st.R, b3.h / st.R); return; }
    var a = ballArt(b.spin != null ? b.spin : 0, st.R); ctx.drawImage(a, bx - 4, by - 4, 9, 9);
  }
  /* A banner going up to the rafters, a ring box, a podium, a trophy. The
     solid ones are traced (B.propCanvas); the cloth ones are shaded here. */
  function drawProp(p){
    if (p.kind === 'banner') {
      var bw = 18, bh = 26, x = Math.round(p.x - bw / 2), y = Math.round(p.y), R = B.ramp(p.c1);
      rect(x + bw / 2, 0, 1, y, '#8a93a8');
      for (var i = 0; i < bw; i++) rect(x + i, y, 1, bh, R[i < 3 ? 3 : i > bw - 4 ? 1 : 2]);
      rect(x, y, bw, 1, R[4]);
      for (var i2 = 0; i2 < bw; i2 += 2) rect(x + i2, y + bh, 1, 2, p.c2);
      rect(x + 2, y + 3, bw - 4, 1, p.c2); rect(x + 2, y + bh - 4, bw - 4, 1, p.c2);
      if (p.text) drawDigits(String(p.text), x + bw / 2, y + 8, p.c2);
    } else if (p.kind === 'jersey') {
      var jx = Math.round(p.x - 8), jy = Math.round(p.y), J = B.ramp(p.c1);
      rect(jx + 3, jy, 10, 2, J[2]);
      for (var c = 0; c < 16; c++) rect(jx + c, jy + 2, 1, 16, J[c < 4 ? 3 : c > 12 ? 1 : 2]);
      rect(jx + 5, jy, 6, 3, '#05070d');
      rect(jx, jy + 2, 3, 6, '#05070d'); rect(jx + 13, jy + 2, 3, 6, '#05070d');
      rect(jx + 3, jy + 2, 10, 1, p.c2); rect(jx, jy + 17, 16, 1, J[0]);
      if (p.text) drawDigits(String(p.text), jx + 8, jy + 7, p.c2);
    } else {
      var opt = p.kind === 'podium' ? { c1: p.c1 || '#1a2445', c2: p.c2 || '#c9ccd6' } : {};
      opt.res = st.R;
      var art = B.propCanvas(p.kind, opt), aw = art.cw || art.width, ah = art.chh || art.height;
      var ax = Math.round(p.x - aw / 2), ay = p.kind === 'podium' ? sy(p.x, st.floorY) - ah + 1 : Math.round(sy(p.x, p.y) - ah / 2);
      ctx.drawImage(art, ax, ay, aw, ah);
    }
  }
  var FONT = { 0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '111', '001', '111'], 4: ['101', '101', '111', '001', '001'],
    5: ['111', '100', '111', '001', '111'], 6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '111'] };
  function drawDigits(t, cx, y, col){
    var w = t.length * 4 - 1, x0 = Math.round(cx - w / 2);
    for (var i = 0; i < t.length; i++) { var g = FONT[t[i]]; if (!g) continue; for (var yy = 0; yy < 5; yy++) for (var xx = 0; xx < 3; xx++) if (g[yy][xx] === '1') rect(x0 + i * 4 + xx, y + yy, 1, 1, col); }
  }

  /* Play a clip: a function of the tick that returns the state to draw, for
     `len` ticks, with sound cues at ticks. clip.slow plays it at a fraction of
     the speed (a replay). Reduced motion draws the key tick and holds it. */
  /* WARM BEFORE IT IS SEEN. Every pose a clip will show is asked of the
     paint worker the moment the clip is handed over, at the front of its
     queue, so the fine trace is usually back before the frame that needs it.
     at() is cheap and draws no random number, so reading ahead is free. */
  st.warm = function(clips, urgent){
    if (urgent && !clips.every(function(c){ return warmList.indexOf(c) >= 0; })) warmList = clips;
    /* nothing is asked until the stage has its real size (settled, two
       frames on): it is warmed then, at the size it will draw */
    if (urgent && !st.settled) return;
    if (urgent) warmR = st.R;
    if (retro || st.R < 2 || !B.paintAsync) return;
    var want = framesOf(clips);
    if (urgent) want.reverse();
    want.forEach(function(w){ askFine(w[0], w[1], yawOf(w[2]), st.R, urgent, st, true); });
  };
  /* every man and pose the clips show, first tick first, and the cast's
     answer to any mood they set */
  function framesOf(clips){
    var seen = {}, want = [], moods = {};
    st.warming = true;
    clips.forEach(function(c){
      if (!c || typeof c.at !== 'function') return;
      for (var t = 0; t < Math.min(c.len || 1, 120); t++) {
        var sx; try { sx = c.at(t); } catch (e) { return; }
        if (sx && sx.mood && !moods[sx.mood]) moods[sx.mood] = 1;
        (sx && sx.actors || []).forEach(function(a){
          var who = a.who === 'me' ? opts.me : a.who, k = a.pose + '|' + (a.flip ? 1 : 0) + '|' + (who && who.num) + '|' + (who && who.faceless ? 1 : 0) + '|' + (who && who.c1);
          if (!who || seen[k]) return; seen[k] = 1;
          want.push([who, a.pose, a.flip]);
        });
      }
    });
    /* an urgent ask goes to the FRONT of the worker's queue, so they are
       asked last tick first and the first frame's men are traced first */
    /* and a man who is not back yet cannot answer at all, so the stands
       come with them (asked last, so first) */
    Object.keys(moods).forEach(function(m){ want = want.concat(st.castPoses ? st.castPoses(m) : [], (st.cast || []).map(function(c){ return [c.who, 'stand']; })); });
    st.warming = false;
    return want;
  }
  /* THE PLAY IS ASKED AGAIN AT THE SIZE IT IS DRAWN. A desk screen's
     first fit is a trace size coarser, so the clips handed over then were
     asked at a size nothing draws, and the real size was only asked frame
     by frame from the back of the queue: the blocky first second (B4). */
  var warmList = [], warmR = 0, seenR = 0;
  function rewarm(){
    if (retro || !st.settled || seenR === st.R) return;
    seenR = st.R;
    dropStale(st.R);
    if (warmList.length && warmR !== st.R) st.warm(warmList, true);
  }
  /* THE FRONT OF THE QUEUE IS WHAT IS ABOUT TO PLAY. When a clip starts,
     the frames still waiting at the front for clips that have played (the
     dribble he was holding before the press) move to the back, so the play
     and the men on the floor are traced before them. The rest of a run
     keeps its place. */
  var runRest = [];
  function settleFront(clip, rest){
    if (retro || !st.settled || st.R < 2 || !B.paintAsync) return;
    var keep = {};
    framesOf([clip].concat(rest)).forEach(function(w){ keep[spriteKey(w[0], w[1], yawOf(w[2])) + '|' + st.R] = 1; });
    Object.keys(FINEPEND).forEach(function(fk){ var p = FINEPEND[fk]; if (p.owner === st && p.clip && p.rank === 2 && !keep[fk]) demote(fk); });
  }
  st.play = function(clip, done){
    cancelAnimationFrame(st.raf); clearTimeout(st.timer);
    var rest = runRest; runRest = [];
    settleFront(clip, rest);
    st.warm([clip], true);
    YAW_NOW = st.yaw; RETRO_NOW = retro ? st : null;
    var t = 0, last = 0, acc = 0, per = TICK * (clip.slow || 1);
    var cues = clip.cues || {};
    if (REDUCED) {
      st.next = null;
      st.tick = clip.key != null ? clip.key : clip.len - 1;
      st.state = clip.at(st.tick); draw();
      if (clip.call) st.say(clip.call, clip.big);
      Object.keys(cues).forEach(function(k){ if (+k <= st.tick && !clip.slow) S.cue(cues[k]); });
      st.timer = setTimeout(function(){ if (!st.dead && done) done(); }, clip.hold != null ? clip.hold : clip.loop ? 1e9 : 600);
      return;
    }
    if (clip.call) st.say(clip.call, clip.big);
    function frame(now){
      if (st.dead) return;
      if (!last) last = now;
      acc += now - last; last = now;
      while (acc >= per) {
        acc -= per;
        if (cues[t] && !clip.slow) S.cue(cues[t]);
        if (t === 0 && clip.green && !clip.slow) burst();
        /* CONTACT HAS WEIGHT: a dunk landing on the rim (the thud) or a block
           (clip.impact) holds that frame a beat and kicks the camera, the way
           a console sells the hit. Never on a replay. */
        if (!clip.slow && (cues[t] === 'thud' || clip.impact === t)) { acc -= HITSTOP; st.shake = 3.2; }
        st.tick = t;
        st.state = clip.at(t);
        t++;
        if (t >= clip.len && !clip.loop) { st.next = null; draw(); if (done) done(); return; }
        if (clip.loop && t >= clip.len) t = 0;
      }
      st.next = t < clip.len ? clip.at(t) : null; st.frac = acc / per;
      draw();
      st.raf = requestAnimationFrame(frame);
    }
    st.next = null;
    st.state = clip.at(0); draw();
    st.raf = requestAnimationFrame(frame);
  };
  /* A run of clips, one after another. */
  st.run = function(list, done){
    st.warm(list, true);
    var i = 0;
    (function next(){
      if (st.dead) return;
      if (i >= list.length) { if (done) done(); return; }
      var c = list[i++];
      if (typeof c === 'function') c = c();
      if (!c) return next();
      runRest = list.slice(i);
      st.play(c, next);
    })();
  };
  /* The lower third: a name plate on the home colour with a gold rule. */
  st.l3 = function(name, sub){
    var l = el.querySelector('.ct-l3');
    if (!name) { if (l) l.hidden = true; return; }
    if (!l) { l = document.createElement('div'); l.className = 'ct-l3'; el.appendChild(l); }
    l.hidden = false;
    l.innerHTML = '<i></i><div><b>' + esc(name) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>';
  };
  st.say = function(text, big){ var c = el.querySelector('.ct-call'); c.textContent = text || ''; c.classList.toggle('big', !!big); };
  /* How the press went, over the court for a beat. `at` (st.overMe) sends
     the word up from the shooter instead, kept inside the court's box and
     under the score bug. */
  st.feedback = function(text, tone, at){
    var o = el.querySelector('.ct-fbk'); if (o) o.parentNode.removeChild(o);
    FX.word = text || ''; FX.rise = !!(text && at); FX.me = at || null; FX.wordAt = null; FX.up = null;
    if (!text) return;
    o = document.createElement('div'); o.className = 'ct-fbk ' + (tone || '') + (at ? ' rise' : ''); o.textContent = text; el.appendChild(o);
    if (at) {
      var hw = o.offsetWidth / 2 + 6, ww = el.clientWidth || 360, bug = el.querySelector('.ct-bug');
      var roof = (bug ? bug.offsetTop + bug.offsetHeight : 0) + 6 + o.offsetHeight;
      var lx = Math.round(clamp(at.x, hw, Math.max(hw, ww - hw))), ty = Math.round(Math.max(roof, at.y));
      o.style.left = lx + 'px'; o.style.top = ty + 'px'; FX.wordAt = { x: lx, y: ty };
      FX.up = { el: o, y: ty, at: ty, roof: roof, jump: at.jump };
    }
    setTimeout(function(){ if (o.parentNode) o.parentNode.removeChild(o); }, 900);
  };
  /* THE REST OF THE FLOOR. A moment is two or three men, and the other
     seven or eight were nowhere: a free throw was one man and a hoop. The
     cast (st.cast) is everyone else, both kits, stood where a half court
     puts them, in court terms (along toward the rim, and across), so the
     camera foreshortens them like the floor. They breathe in place while
     the play is live and answer it when it is over: your side up, theirs
     down, or the other way (s.mood, set by the reaction). A man is only
     drawn once his fine trace is back, faded up, so the floor never shows a
     blocky man beside a sharp one; a pose not back yet stands him still. */
  st.cast = null;
  var castIn = {}, castT0 = 0;
  /* asked again whenever the stage settles on a new trace size (a desk
     screen lands on a finer one after the first fit), or the cast would wait
     behind the whole play's frames at the back of the queue */
  var castR = 0;
  st.warmCast = function(){
    if (retro || !st.cast || st.R < 2 || !B.paintAsync || castR === st.R) return;
    castR = st.R;
    st.cast.forEach(function(c){ askFine(c.who, 'stand', st.yaw, st.R, true, st); });
    /* and how they answer either way, traced while he lines it up */
    /* one pose each before anyone's second: a man with only cheer0 back
       pumps between it and standing, which still reads. And a whole floor's
       answer to one way the play can go before the other's: every man has a
       pose for one result after six traces, not twelve, and for the other
       after twelve as before */
    var us = st.castPoses('us'), them = st.castPoses('them'), first = function(l){ return l.filter(function(w){ return w[1] !== 'cheer1'; }); };
    first(us).concat(first(them), us, them).forEach(function(w){ askFine(w[0], w[1], st.yaw, st.R, 2, st); });
  };
  /* the poses the cast answers a mood with (floorCast), asked for by st.warm
     when it is handed the reaction, right behind the reaction's own men */
  st.castPoses = function(mood){
    var out = [];
    (st.cast || []).forEach(function(c){
      if ((mood === 'us') === (c.side === 'us')) { out.push([c.who, 'cheer0'], [c.who, 'cheer1']); }
      else out.push([c.who, c.ph % 2 ? 'sad0' : 'sad1']);
    });
    return out;
  };
  /* a frame later, once the stage has its real size: a desk screen first
     fits at a coarser trace for one frame, and frames traced at that size
     are thrown away */
  st.setCast = function(list){
    st.cast = list; castR = 0; castT0 = 0;
    settle(function(){ if (!st.dead) st.warmCast(); });
  };
  /* a point on the floor, u along the court toward the rim and v across it
     toward the camera, in cells from the rim's own spot on the floor */
  st.spot = function(u, v){
    var dx = u * UX + v * VX, dy = u * UY + v * VY;
    var x = st.rim[0] + dx, y = st.playY + dy - dx * SLOPE;
    var sy0 = st.playY + dy;
    return x > 10 && x < st.cw - 10 && sy0 > st.fy + 10 && sy0 < st.ch - 2 ? { x: x, y: y } : null;
  };
  function floorCast(s){
    if (!st.cast || !opts.hoop || s.noFloor) { st.castDrawn = 0; return []; }
    var out = [], now = performance.now();
    st.cast.forEach(function(c, i){
      if (!castT0 && st.drawn()) castT0 = now;
      /* a man trailing the play is still running up into it (with reduced
         motion he stands where he had got to) */
      var late = !c.run ? 0 : REDUCED ? (s.mood ? 0 : c.run * 0.5) : c.run * Math.max(0, 1 - (now - (castT0 || now)) / 3400);
      var p = st.spot(c.u - late, c.v);
      if (!p) return;
      var t = (st.tick || 0) + c.ph, mood = s.mood, up = mood && ((mood === 'us') === (c.side === 'us'));
      var pose = !mood ? 'stand' : up ? (Math.floor(t / 3) % 2 ? 'cheer1' : 'cheer0') : (c.ph % 2 ? 'sad0' : 'sad1');
      if (!retro && st.R > 1 && B.paintAsync) {
        /* asked for by st.warmCast at the right place in the queue; asked
           again here only after that (a first ask here would go to the back,
           and the warm's ask would then be dropped as a repeat) */
        var ask = castR === st.R;
        if (!fineReady(c.who, 'stand', st.yaw, st.R)) { if (ask) askFine(c.who, 'stand', st.yaw, st.R, true, st); return; }
        if (!castIn[i]) castIn[i] = now;
        if (!fineReady(c.who, pose, st.yaw, st.R)) { if (ask) askFine(c.who, pose, st.yaw, st.R, 2, st); pose = 'stand'; }
      } else if (!castIn[i]) castIn[i] = now - 1000;
      var a = Math.min(1, (now - castIn[i]) / 320);
      if (late > 1 && !REDUCED) pose = cyc('walk', t, 1);
      out.push({ who: c.who, x: p.x + (pose === 'stand' && !REDUCED ? Math.sin((t + c.ph * 3) / 7) * 0.5 : 0), y: p.y, pose: pose, jump: up && Math.floor(t / 3) % 2 ? 2 : 0, flip: c.flip, z: -3, alpha: a < 1 ? a : null });
    });
    st.castNow = out; st.castDrawn = out.length;
    st.castMoved = out.filter(function(a){ return a.pose !== 'stand'; }).length;
    return out;
  }
  /* THE CAST STAYS ON THE FLOOR. A reaction or a tip draws its own people;
     everyone else who was on the floor when the play ended is still there,
     come down from the air and standing, and a ball on the floor stays where
     it came to rest. Read once, when the clip first plays: a warm-up read
     ahead of time (st.warming) is not kept, because the clips before it in
     the run have not put their people on the floor yet. */
  st.others = function(skip){
    var s = st.state || {}, ball = s.ball && s.ball.y >= st.playY - 6 ? { x: s.ball.x, y: st.playY - 3, spin: 0 } : null;
    return { early: !!st.warming, ball: ball, actors: (s.actors || []).filter(function(a){ return a.who !== 'me' && (skip || []).indexOf(a.who) < 0; }).map(function(a){
      return { who: a.who, x: a.x, y: a.y, pose: /^(cheer|sad)/.test(a.pose) ? a.pose : 'stand', jump: 0, flip: a.flip, z: a.z };
    }) };
  };
  st.replay = function(on){ el.classList.toggle('ct-bars', !!on); el.querySelector('.ct-rp').hidden = !on; };
  /* a stage that is gone takes back the frames it wanted soon and never got
     (the reaction it did not play, the men of a play that is over), so the
     next screen's frames are not traced behind them; his vocabulary, asked
     for the next moment, stays in the background */
  st.stop = function(){ dropIf(function(p){ return p.owner === st && p.rank > 0; }); st.dead = true; cancelAnimationFrame(st.raf); clearTimeout(st.timer); if (ro) ro.disconnect(); if (el.parentNode) el.parentNode.removeChild(el); };
  fit();
  /* the paint workers start now, while the stage settles, rather than at
     its first ask */
  if (B.paintWarm && !retro && st.R > 1) B.paintWarm();
  settle(function(){
    if (st.dead) return;
    st.settled = true; seenR = st.R;
    dropStale(st.R);
    if (warmList.length) st.warm(warmList, true);
  });
  return st;
}

// ─── the moves ───────────────────────────────────────────────────────────────

/* A frame of a set, cycling at `per` ticks a frame. */
function cyc(set, t, per){ return set + (Math.floor(t / (per || 2)) % B.SETS[set]); }
function arc(p0, p1, h, u){ return [lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u) - Math.sin(Math.PI * u) * h]; }
var RETRO_NOW = null;
function hand(pose, a, build, s){
  if (RETRO_NOW) {
    /* on a court, the hand of the man as he is drawn there */
    var kt = kitFor({ look: typeof build === 'string' ? { build: build } : build, faceless: true, _ck: 'hand:' + (typeof build === 'string' ? build : JSON.stringify(build)) }), art = W3.manArt(kt, pose, a.flip ? 5 : 3, SIDE_H), q = s === -1 ? art.lh : art.rh;
    return [Math.round(a.x + q[0]), Math.round(a.y - (a.jump || 0) + q[1])];
  }
  var h = B.handAt(pose, s == null ? 1 : s, build, YAW_NOW) || [33, 30];
  if (a.flip) h = [44 - h[0], h[1]];
  return [Math.round(a.x) - 22 + h[0], Math.round(a.y - 62 - (a.jump || 0)) + h[1]];
}
/* The ball bouncing under a dribbling hand. It was linear both ways, which
   is a piston: pushed down it speeds up into the floor, and off the floor it
   slows into the hand. */
function dribbleBall(st, a, build, t){
  var hn = hand(a.pose, a, build);
  var ph = (t % 8) / 8, top = hn[1] + 3, fl = st.playY - 3, u;
  var by = ph < 0.5 ? (u = ph * 2, top + (fl - top) * (0.35 * u + 0.65 * u * u)) : (u = (ph - 0.5) * 2, fl - (fl - top) * (1 - (1 - u) * (1 - u)));
  return { x: hn[0] + (a.flip ? -1 : 1), y: by, spin: t };
}

/* The clips every moment is made of. */
var CLIPS = {
  /* dribbling in place, the ball going down and up off the floor */
  dribble: function(st, x, build, len, extra){
    return { len: len || 24, loop: !len, at: function(t){
      var p = cyc('dribble', t, 2), a = { who: 'me', x: x, y: st.playY, pose: p };
      return { actors: [a].concat(extra ? extra(t) : []), ball: dribbleBall(st, a, build, t), loud: 2, focus: x };
    }, cues: { 3: 'bounce', 11: 'bounce', 19: 'bounce' } };
  },
  /* gather, rise, release: the ball leaves at the last tick */
  rise: function(st, x, build, extra, drift){
    var seq = ['shot0', 'shot0', 'shot1', 'shot1', 'shot2', 'shot2'];
    return { len: 6, at: function(t){
      var p = seq[t], jmp = [0, 0, 3, 6, 9, 10][t], a = { who: 'me', x: x - (drift || 0) * t / 5, y: st.playY, pose: p, jump: jmp };
      var hn = hand(p, a, build);
      return { actors: [a].concat(extra ? extra(t) : []), ball: { x: hn[0], y: hn[1] - 2 }, loud: 3, focus: x };
    }, cues: { 1: 'squeak' } };
  },
  /* the ball in flight from a point to the rim, make or miss */
  flight: function(st, from, made, actors, len, hi){
    var rx = st.rim[0], ry = st.rim[1];
    len = len || 14;
    var end = made ? [rx, ry - 1] : [rx + 4, ry - 2];
    var h = Math.max(18, Math.abs(end[0] - from[0]) * 0.35) * (hi || 1);
    return { len: len, at: function(t){
      var u = t / (len - 1), b = arc(from, end, h, ease(u * 0.92 + 0.08 * u));
      return { actors: actors ? actors(t) : [], ball: { x: b[0], y: b[1], behind: u > 0.85 && made, spin: t }, loud: 3, focus: (from[0] + rx) / 2 };
    } };
  },
  /* through the net, or off the rim */
  result: function(st, made, actors){
    var rx = st.rim[0], ry = st.rim[1];
    if (made) return { len: 10, at: function(t){
      return { actors: actors ? actors(t) : [], ball: t < 7 ? { x: rx, y: ry + 2 + t * 2.2, behind: t < 4, spin: t } : { x: rx - (t - 6) * 2, y: st.playY - 3 - (t === 8 ? 3 : 0), spin: t }, net: t < 2 ? 1 : t < 4 ? 2 : 0, loud: 3, focus: rx };
    }, cues: { 0: 'swish', 8: 'bounce' } };
    return { len: 12, at: function(t){
      var b = t < 2 ? [rx + 4, ry - 2 - t * 2] : arc([rx + 4, ry - 6], [rx - 30, st.playY - 4], 22, (t - 2) / 9);
      return { actors: actors ? actors(t) : [], ball: { x: b[0], y: b[1], spin: t }, rimShake: t < 4 ? t + 1 : 0, loud: 1, focus: rx - 10 };
    }, cues: { 0: 'clank', 11: 'bounce' } };
  },
  /* A miss that a teammate tips back in at the horn. */
  /* theirs: the other side's man tips it in, and the building groans */
  tip: function(st, mate, me, theirs){
    var rx = st.rim[0], ry = st.rim[1], cast = null;
    return { len: 14, at: function(t){
      if (!cast || cast.early) cast = st.others([mate]);
      var mx = lerp(rx - 34, rx - 12, Math.min(1, t / 5));
      var m = { who: mate, x: mx, y: st.playY, pose: t < 5 ? cyc('walk', t, 1) : t < 9 ? 'block2' : 'cheer1', jump: t < 5 ? 0 : t < 9 ? [8, 22, 30, 26][t - 5] : 0 };
      var ball = t < 6 ? { x: lerp(rx - 6, rx - 14, t / 5), y: ry - 6 - Math.sin(t / 5 * Math.PI) * 8, spin: t } : t < 11 ? { x: rx, y: ry + (t - 7) * 3, behind: t < 9, spin: t } : { x: rx - (t - 10) * 2, y: st.playY - 3 };
      return { actors: cast.actors.concat([m], me ? [me] : []), ball: ball, mood: t > 8 ? (theirs ? 'them' : 'us') : '', net: t >= 8 && t < 10 ? 1 : 0, loud: theirs ? 1 : 3, flash: !theirs && t > 8, focus: rx - 10 };
    }, cues: { 0: 'squeak', 7: 'slap', 8: 'swish', 9: 'buzzer', 10: theirs ? 'groan' : 'roar' } };
  },
  /* After: one of several celebrations, or one of several ways to hurt. */
  react: function(st, x, made, len, style, mate){
    len = len || 18;
    var CELE = {
      roar: function(t){ return { p: ['cheer1', 'cheer1', 'cheer0', 'cheer0', 'cheer3', 'cheer3'][Math.floor(t / 3) % 6], j: t < 6 ? [0, 2, 4, 4, 2, 0][t] : 0 }; },
      flex: function(t){ return { p: t < 8 ? 'cheer3' : 'cheer2', j: 0 }; },
      point: function(t){ return { p: t < 5 ? 'cheer1' : 'cheer2', j: t < 4 ? 2 : 0, flip: t > 9 }; },
      shimmy: function(t){ return { p: Math.floor(t / 2) % 2 ? 'cheer1' : 'cheer3', j: 0 }; },
      chest: function(t){ return { p: t < 6 ? 'cheer0' : 'cheer1', j: t > 5 && t < 11 ? [3, 7, 9, 7, 3][t - 6] : 0, dx: t < 6 ? t * 1.5 : 9 }; },
      shush: function(t){ return { p: t < 12 ? 'cheer2' : 'stand', j: 0, flip: t > 3 && t < 12 }; },
      stare: function(t){ return { p: t < 4 ? 'cheer0' : 'stand', j: t < 3 ? [0, 3, 5][t] : 0, flip: t > 6 }; },
      salute: function(t){ return { p: t < 7 ? 'cheer1' : 'cheer3', j: t < 5 ? [0, 4, 8, 6, 2][t] : 0, dx: -Math.min(6, t) }; },
      head: function(t){ return { p: t < 9 ? 'sad1' : 'sad0', j: 0 }; },
      hips: function(){ return { p: 'sad0', j: 0 }; },
      knees: function(t){ return { p: t < 5 ? 'sad1' : 'sad2', j: 0 }; },
    };
    var f = CELE[style] || CELE[made ? 'roar' : 'head'], cast = null;
    return { len: len, key: len - 1, at: function(t){
      if (!cast || cast.early) cast = st.others(style === 'chest' && mate ? [mate] : []);
      var r = f(t), a = { who: 'me', x: x + (r.dx || 0), y: st.playY, pose: r.p, jump: r.j, flip: r.flip };
      var acts = cast.actors.concat([a]);
      if (style === 'chest' && mate) acts.push({ who: mate, x: x + 22 - (t < 6 ? t * 1.5 : 9), y: st.playY, pose: t < 6 ? 'cheer0' : 'cheer1', jump: a.jump, flip: true });
      return { actors: acts, ball: cast.ball, mood: made ? 'us' : 'them', loud: made ? 3 : 0, flash: made, confetti: made && st.opts.confetti, focus: x };
    }, cues: made ? { 0: 'roar' } : { 0: 'groan' } };
  },
};

// ─── the controls ────────────────────────────────────────────────────────────

/* THE METER. The cursor swings like a pendulum, so it is slowest at the ends
   and fastest through the middle where the green is: a press is an
   anticipation, not a wait at the edge. Inside the green is a gold core, a
   perfect release. Turn where the cursor stopped into a touch from -1 to 1:
   the core is 1, the edge of the green a half, and it falls away fast outside
   it to -1 at the far end of the bar. */
function touchOf(pos, zone, center){
  var c = center == null ? 0.5 : center, d = Math.abs(pos - c), core = zone * 0.3;
  if (d <= core) return 1;
  if (d <= zone) return 1 - 0.5 * (d - core) / (zone - core);
  if (d <= zone + 0.06) return 0.5 - 0.5 * (d - zone) / 0.06;
  var far = Math.max(c, 1 - c);
  return clamp(-(d - zone - 0.06) / Math.max(0.01, far - zone - 0.06), -1, 0);
}
/* The green: a rating of 30 is a sliver, 95 is under a quarter of the bar. */
function zoneFor(rating){ return clamp(0.035 + (rating - 30) * 0.0012, 0.035, 0.115); }
/* THE READ. ms after the real move; a press before it is a bite. A better
   rating buys a little time, never the read itself. */
function reactTouch(ms, rating){
  if (ms < 0) return -0.8;
  var d = ms - clamp((rating - 55) * 1.6, -40, 70);
  if (d <= 210) return 1;
  if (d <= 350) return 1 - 0.6 * (d - 210) / 140;
  if (d <= 560) return 0.4 - 0.8 * (d - 350) / 210;
  return -0.7;
}
function grade(q){ return q >= 0.97 ? ['Perfect', 'p'] : q >= 0.4 ? ['Good', 'g'] : q >= 0 ? ['Off', 'b'] : ['Way off', 'b']; }

/* THE HOLD. A shot is held, not tapped: the fill climbs while you hold and
   the ball goes when you let go, so the release is a release, the way the
   shot meter works in the games people know. It speeds up as it climbs, the
   way a jumper does at the top. The green sits near the top and is as wide as
   the rating says; the gold core inside it is a green light. Early is short,
   late is long, and held to the end it is a brick. */
var HOLD_C = 0.78;
function holdPos(u){ return u <= 0 ? 0 : u >= 1 ? 1 : Math.pow(u, 1.3); }
function holdTouch(pos, zone, center){
  var c = center == null ? HOLD_C : center, d = Math.abs(pos - c);
  if (pos >= 1) return -1;
  if (d <= zone + 0.06) return touchOf(pos, zone, c);
  var room = pos < c ? c - zone - 0.06 : 1 - c - zone - 0.06;
  return clamp(-(d - zone - 0.06) / Math.max(0.01, room), -1, 0);
}
/* THE LAUNCH. A dunk is not a jumper. Hold to load your legs: let go too soon
   and you only get high enough to lay it in, wait for the rim line and you
   throw it down, and the longer you wait the harder it goes. But the help is
   coming, and if he gets there first you are met at the rim. Bounce lowers
   the rim line and buys time; a big already under the rim takes it away. */
function launchLines(rating, pressure, poster){
  var R = clamp(0.62 - (rating - 60) * 0.004, 0.46, 0.74);
  var H = clamp(R + 0.17 + (rating - 60) * 0.0025 - (pressure || 0) * 0.04 - (poster ? 0.04 : 0), R + 0.08, 0.96);
  return { R: R, H: H, top: R + 0.72 * (H - R) };
}
function launchTouch(p, R, H){
  if (p >= H || p >= 1) return -0.9;
  if (p < 0.18) return -0.5;
  if (p < R) return Math.round((0.05 + 0.3 * (p - 0.18) / (R - 0.18)) * 100) / 100;
  var v = (p - R) / (H - R);
  return v >= 0.72 ? 1 : Math.round((0.6 + 0.4 * v / 0.72) * 100) / 100;
}
/* THE LANE. Two men he can throw to. His eyes go one way and the other; a
   look is not a pass, and biting on one leaves your man open. The man he is
   really going to shows his hands a beat before the ball leaves, which is the
   read: jump it then and it is yours. After the throw it is a race, and a
   guess before any of it is a gamble. */
function laneWindow(rating){ return clamp(300 + (rating - 60) * 5, 200, 480); }
function laneTouch(pick, target, phase, glance, ms, rating){
  if (phase === 'thrown') return pick === target ? reactTouch(ms, rating) : -0.9;
  if (phase === 'hands') return pick === target ? 1 : -0.9;
  if (pick === target) return 0.15;
  return pick === glance ? -0.8 : -0.9;
}

function controls(spec, st){
  var ctl = document.createElement('div');
  ctl.className = 'ct-ctl';
  ctl.innerHTML = '<div class="ct-lab"><span class="ct-rn"></span><span class="ct-tip"></span></div>'
    + '<div class="ct-bar" role="presentation"><i class="ct-zone"><i class="ct-perf"></i></i><i class="ct-marks"></i><i class="ct-fill"></i><i class="ct-cur"></i></div>'
    + '<div class="ct-cue" hidden><i></i><span>Read him</span><i></i></div>'
    + '<button class="ct-go" type="button">Go</button>'
    + '<div class="ct-lanes" hidden><button class="ct-go ct-lane ct-l1" type="button" data-lane="1"><span></span><small></small></button></div>'
    + '<div class="ct-hint">Tap, or press Space</div>';
  ctl.hidden = true;
  if (spec.ctlHost) { ctl.classList.add('ct-ctl-in'); spec.ctlHost.appendChild(ctl); } else st.el.appendChild(ctl);
  /* THE CONTROLS' ROOM IS KEPT FROM THE START. Below the court (a scene's
     caption) the meter coming and going changed the court's box, and every
     change refit the court: the floor jumped when the meter arrived after a
     drive's approach and again when it left with the ball in the air. The
     host keeps the meter's height for the whole moment, measured once here
     before anything is painted, and lets it go when the moment stops. */
  var bar = ctl.querySelector('.ct-bar'), zEl = ctl.querySelector('.ct-zone'), cEl = ctl.querySelector('.ct-cur'), go = ctl.querySelector('.ct-go:not(.ct-l1)');
  var fEl = ctl.querySelector('.ct-fill'), marks = ctl.querySelector('.ct-marks'), hint = ctl.querySelector('.ct-hint');
  var lanesEl = ctl.querySelector('.ct-lanes'), l1 = ctl.querySelector('.ct-l1');
  var cue = ctl.querySelector('.ct-cue'), cueTx = cue.querySelector('span');
  var cur = null, raf = 0, timers = [], downAt = 0;
  function clear(){ cancelAnimationFrame(raf); timers.forEach(clearTimeout); timers = []; }
  /* the tallest it gets is the launch, with its tags and a two-line tip */
  var keepH = '';
  if (spec.ctlHost) {
    var hostEl = spec.ctlHost;
    keepH = hostEl.style.minHeight; ctl.hidden = false;
    var h0 = hostEl.offsetHeight;
    label('Athleticism 99', 'Load up. Let go before the help gets there', 'Load up', 'Hold to load your legs. Let go to take off');
    bar.classList.add('hold', 'launch'); marks.innerHTML = '<i class="ct-tag" style="left:50%">Dunk</i>';
    var h1 = hostEl.offsetHeight;
    reset(); label('', '', 'Go'); ctl.hidden = true;
    hostEl.style.minHeight = Math.max(h0, h1) + 'px';
  }
  /* back to a plain bar and one button, whatever the last control was */
  function reset(){
    bar.className = 'ct-bar'; marks.innerHTML = ''; fEl.style.width = '0';
    zEl.hidden = false; cEl.hidden = false;
    lanesEl.hidden = true; go.classList.remove('ct-lane', 'eyes', 'hands', 'holding'); l1.classList.remove('eyes', 'hands');
    if (go.parentNode !== ctl) { ctl.insertBefore(go, lanesEl); go.innerHTML = 'Go'; }
    delete go.dataset.lane;
  }
  function label(rn, tip, btn, how){
    ctl.querySelector('.ct-rn').textContent = rn || ''; ctl.querySelector('.ct-tip').textContent = tip || '';
    go.textContent = btn || 'Go'; hint.textContent = how || 'Tap, or press Space';
  }
  function finish(q, words, tone, info){
    if (!cur) return;
    var done = cur.done; cur = null; clear();
    reset();
    st.hold = true;
    ctl.hidden = true; ctl.removeAttribute('data-armed');
    st.say('');
    /* a release (a hold or a launch: info says whether it was a green) sends
       its word up off the man who let it go; a read or a shot clock does not */
    var rel = !!(info && info.green != null);
    st.fx.green = rel && info.green;
    st.feedback(words, tone, rel ? st.overMe() : null);
    if (st.fx.green) st.warmGold();
    if (tone === 'p') S.cue('perfect');
    done(Math.round(q * 100) / 100, info || {});
  }
  /* armed once the court is on screen, the frame holds (see fit) */
  function arm(kind){ if (st.room && st.settled) st.hold = true; ctl.hidden = false; ctl.setAttribute('data-armed', kind); }
  var api = {
    el: ctl,
    /* o: { zone, speed (passes a second), nerves 0..1, rn, tip, btn } */
    meter: function(o, done){
      clear(); reset();
      cur = { kind: 'meter', done: done };
      label(o.rn, o.tip || 'Stop it in the gold', o.btn);
      bar.hidden = false; cue.hidden = true; arm('meter');
      var zone = o.zone, center = 0.5, phase = 0, pos = 0, last = 0, t0 = 0;
      var w = Math.PI * (o.speed || 1);
      var place = function(){ zEl.style.left = ((center - zone) * 100) + '%'; zEl.style.width = (zone * 200) + '%'; cEl.style.left = (pos * 100) + '%'; };
      cur.press = function(forced){
        var q = forced != null ? forced : touchOf(pos, zone, center), d = pos - center, right = Math.sin(phase) >= 0;
        var gr = grade(q), words = gr[0];
        if (gr[1] !== 'p' && Math.abs(d) > zone * 0.3) words = forced != null ? 'Shot clock' : ((d < 0) === right ? 'Early' : 'Late');
        if (gr[1] === 'g') words = 'Good, ' + words.toLowerCase();
        finish(q, words, gr[1]);
      };
      if (REDUCED) { pos = center - zone * 0.9; place(); return; }
      place();
      raf = requestAnimationFrame(function sw(now){
        if (!cur) return;
        if (!last) { last = now; t0 = now; }
        var dt = Math.min(0.05, (now - last) / 1000); last = now;
        phase += dt * w;
        pos = 0.5 - 0.5 * Math.cos(phase);
        /* nerves: the green will not hold still */
        center = 0.5 + (o.nerves || 0) * 0.08 * Math.sin((now - t0) / 1000 * 2.7);
        place();
        if (now - t0 > 6500) { cur.press(-0.7); return; }
        raf = requestAnimationFrame(sw);
      });
    },
    /* o: { zone, speed, nerves, rn, tip, btn, onHold(dur) }. Hold, let go. */
    hold: function(o, done){
      clear(); reset();
      cur = { kind: 'hold', done: done };
      label(o.rn, o.tip || 'Hold, let go in the green', o.btn || 'Shoot', 'Hold the button or Space. Let go in the green');
      bar.hidden = false; bar.classList.add('hold'); cue.hidden = true; arm('hold');
      var zone = o.zone, c = HOLD_C, center = c, pos = 0, held = false, t0 = performance.now(), tH = 0;
      var dur = (REDUCED ? 1.6 : 1) * 0.95 / (o.speed || 1);
      var place = function(){ zEl.style.left = ((center - zone) * 100) + '%'; zEl.style.width = (zone * 200) + '%'; fEl.style.width = (pos * 100) + '%'; };
      place();
      cur.start = function(){
        if (held) return;
        held = true; tH = performance.now();
        bar.classList.add('held'); go.classList.add('holding');
        if (o.onHold) o.onHold(dur);
      };
      cur.release = function(){
        if (!held || !cur) return;
        var q = holdTouch(pos, zone, center), d = pos - center, gr = grade(q), words;
        /* "Green" is the gold core and nothing beside it, because that is what
           the engine is told: a 0.98 read Green, and then could miss */
        if (gr[1] === 'p' && q < 1) gr = ['Good', 'g'];
        if (pos >= 1) words = 'Held too long';
        else if (gr[1] === 'p') words = 'Green';
        else words = (gr[1] === 'g' ? 'Good, ' : '') + (d < 0 ? 'early' : 'late');
        words = words.charAt(0).toUpperCase() + words.slice(1);
        finish(q, words, gr[1], { green: q >= 1, pos: pos });
      };
      cur.press = function(forced){ if (forced != null) return finish(forced, 'Shot clock', 'b'); cur.start(); cur.release(); };
      raf = requestAnimationFrame(function fl(now){
        if (!cur) return;
        if (held) {
          var u = (now - tH) / 1000 / dur;
          pos = holdPos(u);
          if (!REDUCED) center = c + (o.nerves || 0) * 0.04 * Math.sin((now - t0) / 1000 * 3.1);
          place();
          if (u >= 1 && now - tH > dur * 1000 + 180) { pos = 1; cur.release(); return; }
        } else if (now - t0 > 6500) { cur.press(-0.7); return; }
        raf = requestAnimationFrame(fl);
      });
    },
    /* o: { rating, pressure, poster, rn, tip, btn, onHold(dur), onTick(pos, help 0..1) } */
    launch: function(o, done){
      clear(); reset();
      cur = { kind: 'launch', done: done };
      var Ln = launchLines(o.rating || 60, o.pressure || 0, o.poster), R = Ln.R, H = Ln.H;
      label(o.rn, o.tip || 'Load up. Let go before the help gets there', o.btn || 'Load up', 'Hold to load your legs. Let go to take off');
      bar.hidden = false; bar.classList.add('hold', 'launch'); zEl.hidden = true; cue.hidden = true; arm('launch');
      var band = function(cls, a, b){ return '<i class="ct-band ' + cls + '" style="left:' + (a * 100) + '%;width:' + ((b - a) * 100) + '%"></i>'; };
      var tag = function(x, t, cls){ return '<i class="ct-tag ' + (cls || '') + '" style="left:' + (x * 100) + '%">' + t + '</i>'; };
      marks.innerHTML = band('soft', 0.18, R) + band('dunk', R, Ln.top) + band('top', Ln.top, H) + band('help', H, 1)
        + tag((0.18 + R) / 2, 'Layup') + tag((R + H) / 2, 'Dunk') + tag((H + 1) / 2, 'Help', 'r');
      var pos = 0, held = false, t0 = performance.now(), tH = 0, dur = (REDUCED ? 1.7 : 1) * 1.15;
      cur.start = function(){
        if (held) return;
        held = true; tH = performance.now(); bar.classList.add('held'); go.classList.add('holding');
        if (o.onHold) o.onHold(dur);
      };
      cur.release = function(){
        if (!held || !cur) return;
        var q = launchTouch(pos, R, H);
        var style = pos >= H || pos >= 1 ? 'met' : pos >= R ? 'dunk' : 'layup';
        var words = style === 'met' ? 'Met at the rim' : pos < 0.18 ? 'No lift' : style === 'layup' ? 'Laid it up' : q >= 1 ? (o.poster ? 'Posterized' : 'Threw it down') : 'Dunked it';
        finish(q, words, q >= 0.97 ? 'p' : q >= 0.4 ? 'g' : 'b', { green: q >= 1, style: style, pos: pos });
      };
      cur.press = function(forced){ if (forced != null) return finish(forced, 'Too slow', 'b', { style: 'met' }); cur.start(); cur.release(); };
      raf = requestAnimationFrame(function ld(now){
        if (!cur) return;
        if (held) {
          pos = Math.min(1, (now - tH) / 1000 / dur);
          fEl.style.width = (pos * 100) + '%';
          if (o.onTick) o.onTick(pos, Math.min(1, pos / H));
          if (pos >= 1) { cur.release(); return; }
        } else if (now - t0 > 6500) { cur.press(-0.7); return; }
        raf = requestAnimationFrame(ld);
      });
    },
    /* o: { names [a, b], target 0|1, glances [{ at, lane }], throwAt (ms),
       rating, rn, tip, wait, onGlance(lane), onHands(lane), onThrow(lane) } */
    lanes: function(o, done){
      clear(); reset();
      cur = { kind: 'lanes', done: done };
      label(o.rn, o.tip || 'Jump the lane he throws to', '', 'Tap a lane, or press 1 or 2');
      bar.hidden = true; cue.hidden = false; cue.classList.remove('now'); cueTx.textContent = o.wait || 'Read his eyes';
      lanesEl.hidden = false; lanesEl.insertBefore(go, l1); go.classList.add('ct-lane'); go.dataset.lane = '0';
      var btns = [go, l1];
      btns.forEach(function(b, i){ b.innerHTML = '<span>' + esc(o.names[i]) + '</span><small></small>'; });
      var say = function(i, cls, t){ var b = btns[i]; b.classList.remove('eyes', 'hands'); if (cls) b.classList.add(cls); b.querySelector('small').textContent = t || ''; };
      arm('lanes');
      var t0 = performance.now(), phase = 'read', glance = -1, thrownAt = 0, tgt = o.target;
      var win = (REDUCED ? 1.6 : 1) * laneWindow(o.rating || 60), throwAt = o.throwAt;
      (o.glances || []).forEach(function(g){
        if (g.at >= throwAt - win) return;
        timers.push(setTimeout(function(){
          if (phase !== 'read') return;
          if (glance >= 0) say(glance);
          glance = g.lane; say(g.lane, 'eyes', 'His eyes');
          if (o.onGlance) o.onGlance(g.lane);
          timers.push(setTimeout(function(){ if (phase === 'read' && glance === g.lane) { say(g.lane); glance = -1; if (o.onGlance) o.onGlance(-1); } }, 300));
        }, g.at));
      });
      timers.push(setTimeout(function(){
        phase = 'hands'; if (glance >= 0 && glance !== tgt) say(glance); glance = tgt;
        say(tgt, 'hands', 'Calling for it');
        if (o.onHands) o.onHands(tgt);
      }, throwAt - win));
      timers.push(setTimeout(function(){
        phase = 'thrown'; thrownAt = performance.now();
        cue.classList.add('now'); cueTx.textContent = 'Thrown';
        if (o.onThrow) o.onThrow(tgt);
        timers.push(setTimeout(function(){ if (cur) finish(-0.7, 'Too late', 'b', { lane: -1 }); }, 1100));
      }, throwAt));
      cur.pick = function(i){
        if (i !== 0 && i !== 1) return;
        var ms = phase === 'thrown' ? performance.now() - thrownAt + (REDUCED ? -200 : 0) : 0;
        var q = laneTouch(i, tgt, phase, glance, ms, o.rating || 60);
        var words = i !== tgt ? (phase === 'read' && i === glance ? 'Bit on the look' : 'Wrong lane')
          : phase === 'read' ? 'Lucky gamble' : phase === 'hands' ? 'Jumped the lane' : q >= 0.97 ? 'Picked it' : q >= 0.4 ? 'Got a hand on it' : 'A step late';
        finish(q, words, q >= 0.97 ? 'p' : q >= 0.4 ? 'g' : 'b', { lane: i });
      };
      cur.press = function(i){ cur.pick(i == null ? 0 : i); };
    },
    /* o: { at (ms to the real move), fakes [ms], rating, rn, tip, btn, onFake(i), onCue() } */
    react: function(o, done){
      clear(); reset();
      cur = { kind: 'react', done: done };
      label(o.rn, o.tip || 'Press when he goes', o.btn);
      bar.hidden = true; cue.hidden = false; cue.classList.remove('now'); cueTx.textContent = o.wait || 'Read him';
      arm('react');
      var t0 = performance.now(), cueAt = null;
      (o.fakes || []).forEach(function(ms, i){ timers.push(setTimeout(function(){ if (o.onFake) o.onFake(i); S.cue('squeak'); }, ms)); });
      timers.push(setTimeout(function(){
        cueAt = performance.now();
        if (o.onCue) o.onCue();
        /* the lamp is late on purpose: the man moves first */
        timers.push(setTimeout(function(){ cue.classList.add('now'); cueTx.textContent = 'Now'; }, REDUCED ? 0 : 160));
        timers.push(setTimeout(function(){ if (cur) cur.press(true); }, 1100));
      }, o.at));
      cur.press = function(timeout){
        if (timeout === true) return finish(-0.7, 'Too late', 'b');
        /* when, not how it went: "Bit on the fake" was said over a lob he then threw down */
        if (cueAt == null) return finish(-0.8, 'Too early', 'b');
        var ms = performance.now() - cueAt + (REDUCED ? -200 : 0);
        var q = reactTouch(ms, o.rating || 60);
        var gr = grade(q);
        finish(q, gr[1] === 'p' ? 'Perfect read' : gr[1] === 'g' ? 'Good read' : 'Late', gr[1]);
      };
    },
    /* the press goes down: a hold starts, a lane is picked, a tap is a tap */
    down: function(lane){
      if (!cur) return;
      if (cur.start) cur.start();
      else if (cur.pick) { if (lane != null) cur.pick(lane); }
      else if (cur.press) cur.press();
    },
    /* the press comes up: a hold lets go. Nothing else waits for it */
    up: function(){ if (cur && cur.release) cur.release(); },
    /* a press with no hold in it (a synthetic click, a stage tap) */
    press: function(lane){
      if (!cur) return;
      if (cur.pick) return cur.pick(lane == null ? 0 : lane);
      if (cur.start) { cur.start(); cur.release(); return; }
      if (cur.press) cur.press();
    },
    armed: function(){ return !!cur; },
    kind: function(){ return cur ? cur.kind : null; },
    stop: function(){ clear(); cur = null; window.removeEventListener('pointerup', onUp, true); window.removeEventListener('pointercancel', onUp, true); window.removeEventListener('blur', onUp); if (ctl.parentNode) ctl.parentNode.removeChild(ctl); if (spec.ctlHost) spec.ctlHost.style.minHeight = keepH; },
  };
  /* A hold is a pointer held anywhere it started: the release is heard on the
     window, so a thumb that slides off the button still lets go, and losing
     the window (a call, a tab switch) lets go too rather than holding for ever. */
  function onUp(){ api.up(); }
  window.addEventListener('pointerup', onUp, true);
  window.addEventListener('pointercancel', onUp, true);
  window.addEventListener('blur', onUp);
  function bindBtn(b, lane){
    b.addEventListener('pointerdown', function(e){ if (!cur) return; e.preventDefault(); e.stopPropagation(); downAt = performance.now(); api.down(lane == null ? (b.dataset.lane != null ? +b.dataset.lane : null) : lane); });
    b.addEventListener('click', function(e){ e.stopPropagation(); if (performance.now() - downAt < 1500) return; api.press(b.dataset.lane != null ? +b.dataset.lane : null); });
    b.addEventListener('contextmenu', function(e){ e.preventDefault(); });
  }
  bindBtn(go); bindBtn(l1, 1);
  st.el.addEventListener('pointerdown', function(e){ if (!cur || cur.pick) return; e.preventDefault(); downAt = performance.now(); api.down(null); });
  st.el.addEventListener('click', function(e){ if (!cur || cur.pick) return; e.stopPropagation(); if (performance.now() - downAt < 1500) return; api.press(null); });
  return api;
}

// ─── the moments ─────────────────────────────────────────────────────────────

/* What a moment is: where you stand, what the press is, and the variants the
   seed picks from, so the same card is not the same picture every time. */
var MOMENTS = {
  three: { at: -70, act: 'jumper', v: ['pullup', 'catch', 'stepback'], behind: 1 },
  mid: { at: -46, act: 'jumper', v: ['fade', 'pullup', 'stepback'], behind: 1 },
  drive: { at: -82, act: 'drive', v: ['dunk', 'layup', 'dunk', 'euro', 'reverse'], behind: 1 },
  pass: { at: -66, act: 'pass', v: ['corner', 'cut'] },
  buzzer: { at: -74, act: 'jumper', v: ['heave', 'stepback', 'pullup', 'catch'], behind: 1 },
  ft: { at: -54, act: 'ft', v: ['ft'], behind: 1 },
  poster: { at: -82, act: 'drive', v: ['poster'], behind: 1 },
  stop: { at: -30, act: 'stop', v: ['iso', 'iso'] },
  block: { at: -40, act: 'block', v: ['chase'] },
  post: { at: -58, act: 'post', v: ['hook', 'turn', 'dropstep'] },
  lob: { at: -70, act: 'lob', v: ['oop', 'oop'] },
  steal: { at: -62, act: 'steal', v: ['lane', 'lane'] },
};
var VARIANTS = MOMENTS;
/* Which moment a Game 7 option is. */
var CLUTCH_KIND = ['three', 'drive', 'mid', 'pass'];

/* Play a moment on a host. spec: { kind, rating, rateName, me, mate, c1, c2,
   oc, oc2, room, roomC1, roomC2, bug: { home, away, clock, period }, intro,
   makeCall(s), missCall(s), confetti, pressure, nerves, seed, variant, look }.
   cb.resolve(touch or { touch, touches }) returns { made, won, shots } from
   the engine. cb.done(made) when the court is finished. */
function moment(host, spec, cb){
  var M = MOMENTS[spec.kind] || MOMENTS.mid;
  /* two clubs in the same navy: the other side wears its road white, the way
     it does on a possession you play. The bug wears it too; their fans and the
     building keep the club's own colour (stands). */
  var worn = spec.oc; spec = CM.apart(spec);
  var R = rngOf(spec.seed || spec.kind);
  var variant = spec.variant || pickOf(R, M.v);
  var st = stage(host, { pad: spec.ctlHost ? 0 : 140, room: spec.room || 'nba', hoop: true, behind: !!M.behind, centre: M.act === 'ft', clock: (spec.bug && spec.bug.clock || '').replace(/^0:0?/, ''), c1: spec.c1, c2: spec.c2, roomC1: spec.roomC1, roomC2: spec.roomC2, oc: spec.oc, stands: worn, me: spec.me, confetti: spec.confetti });
  /* build is his whole look, so the hand the ball goes to is a tall man's hand */
  var el = st.el, build = spec.me && spec.me.look ? spec.me.look : 'standard';
  var bugFin = null;
  RETRO_NOW = st;
  if (spec.bug) {
    var bug = document.createElement('div');
    bug.className = 'ct-bug';
    bug.innerHTML = '<span class="tm">' + esc(spec.bug.home) + '</span><span class="op">' + esc(spec.bug.away) + '</span><span>' + esc(spec.bug.period || 'Q4') + '</span><span class="clk' + (REDUCED ? '' : ' hot') + '">' + esc(spec.bug.clock || '0:07') + '</span>';
    el.appendChild(bug);
    bugFin = function(won){ var c = bug.querySelector('.clk'); c.className = 'fin ' + (won ? 'w' : 'l'); c.textContent = 'Final · ' + (won ? 'W' : 'L'); };
  }
  var ctl = controls(spec, st);
  /* the controls have taken their room: the court is fitted to what is left
     before anybody is placed on it. A desktop fitted twice, and the shooter
     stood where the first fit's rim was, nine feet too far out. */
  st.fit();
  /* Space or Enter is the button: held for a hold, pressed for a tap. 1 and 2,
     or the arrows, pick a lane. A held key repeats, and a repeat is not a press. */
  function onKey(e){
    if (!ctl.armed()) return;
    var lane = e.key === '1' || e.key === 'ArrowLeft' ? 0 : e.key === '2' || e.key === 'ArrowRight' ? 1 : null;
    if (e.key === ' ' || e.key === 'Enter' || lane != null) {
      e.preventDefault(); e.stopPropagation();
      if (e.repeat) return;
      if (ctl.kind() === 'lanes') { if (lane != null) ctl.down(lane); }
      else if (lane == null) ctl.down(null);
    }
  }
  function onKeyUp(e){
    if (e.key === ' ' || e.key === 'Enter') { if (ctl.armed()) { e.preventDefault(); e.stopPropagation(); } ctl.up(); }
  }
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('keyup', onKeyUp, true);
  function calls(x){ return Array.isArray(x) ? pickOf(R, x) : x; }
  var rating = spec.rating || 60, pressure = spec.pressure || 0;
  var rn = (spec.rateName || 'Touch') + ' ' + (rating | 0);
  /* the people on the floor: a defender in the other kit, with no face, and
     a teammate in yours (faceless too when he is a real man) */
  var oppLook = B.lookFor('opp:' + (worn || '') + ':' + (spec.seed || ''));
  var opp = { look: oppLook, c1: spec.oc || '#3a4566', c2: spec.oc2 || '#c9ccd6', num: '', age: 26, faceless: true };
  var opp2 = { look: B.lookFor('opp2:' + (spec.seed || '')), c1: opp.c1, c2: opp.c2, num: '', age: 27, faceless: true };
  var mate = spec.mate && spec.mate.look ? { look: spec.mate.look, c1: spec.c1, c2: spec.c2, num: spec.mate.num || '', age: 26, faceless: !!spec.mate.faceless } : null;
  /* THE OTHER MEN ON THE FLOOR, in both kits and faceless (the cast,
     st.setCast). Offense spaced to the far corner, the far wing and the near
     corner, each with his man a step toward the rim; at the line, the lane
     lined both sides. On defense (a stop, a chase-down, a steal) your side
     guards and theirs spaces. */
  (function(){
    var def = /stop|block|steal/.test(M.act);
    var castOf = function(side, i){ var o = side === 'us' ? { c1: spec.c1, c2: spec.c2 } : { c1: opp.c1, c2: opp.c2 };
      return { look: B.lookFor('cast:' + side + i + ':' + (spec.seed || '')), c1: o.c1, c2: o.c2, num: '', age: 26, faceless: true }; };
    var list = [];
    /* spots in cells from the rim's spot, u along the court and v across
       (negative is the far side). From this camera the near side runs off the
       bottom of the screen and the far side off the right, so the floor that
       shows is the far half: the cast stands there, behind the play. */
    if (M.act === 'ft') {
      [[-18, -26, 'them'], [-30, -26, 'us'], [-42, -26, 'them'], [-112, -62, 'us'], [-100, -52, 'them']].forEach(function(p, i){
        list.push({ who: castOf(p[2], i), side: p[2], u: p[0], v: p[1], ph: i * 5, flip: p[2] !== 'us' });
      });
    } else if (M.act === 'lob') {
      /* TWO ON ONE IS TWO ON ONE. The card says one defender back and the rim
         wide open, and the half court's men stood packed under it. Everybody
         but you, the ball and the one man back is behind the play, running,
         and gets up to it as it is finished. */
      [[-84, -26, 'them'], [-68, -62, 'us'], [-112, -60, 'them'], [-122, -36, 'us']].forEach(function(p, i){
        list.push({ who: castOf(p[2], i), side: p[2], u: p[0], v: p[1], ph: i * 5, flip: false, run: 110 });
      });
    } else {
      var spots = M.act === 'steal' ? [[-112, -62]] : M.act === 'pass' ? [[-60, -60], [-112, -62]] : [[-6, -40], [-60, -60], [-112, -62]];
      spots.forEach(function(p, i){
        var o = def ? 'them' : 'us', d = def ? 'us' : 'them';
        list.push({ who: castOf(o, i), side: o, u: p[0], v: p[1], ph: i * 7, flip: false });
        list.push({ who: castOf(d, i), side: d, u: p[0] + 12, v: p[1] + 10, ph: i * 7 + 3, flip: true });
      });
    }
    /* from behind, the floor in front of him: the lane lined both sides at the
       line, and spacing with a man on each everywhere else */
    if (M.behind) {
      list = [];
      (M.act === 'ft' ? [[-8.6, 7, 'them', 1], [8.6, 7, 'them', 1], [-8.6, 10.6, 'us', 1], [8.6, 10.6, 'us', 1], [-8.6, 14, 'them', 1], [8.6, 14, 'them', 1]]
        : [[-20, 7, 'us'], [-14.5, 8.5, 'them'], [19, 14, 'us'], [13.5, 13, 'them'], [-17, 21, 'us'], [-12, 18.5, 'them'], [8.5, 7.5, 'us'], [5.4, 10, 'them']]).forEach(function(p, i){ list.push({ who: castOf(p[2], i), side: p[2], u: 0, v: 0, at: [p[0], p[1], p[3]], ph: i * 5, flip: false }); });
    }
    st.setCast(list);
  })();
  var celebrate = pickOf(R, mate ? ['roar', 'flex', 'point', 'chest', 'shimmy', 'shush', 'stare', 'salute'] : ['roar', 'flex', 'point', 'shimmy', 'shush', 'stare', 'salute']);
  var hurt = pickOf(R, ['head', 'hips', 'knees']);
  var rx = function(){ return st.rim[0]; }, x0 = function(){ return st.rim[0] + (variant === 'heave' ? -98 : M.at); };
  S.crowd(3, 2.4);

  var outcome = null, timersD = [];
  function resolve(arg){
    var res = cb.resolve ? cb.resolve(arg) : { made: (typeof arg === 'number' ? arg : arg.touch) > 0 };
    outcome = res || { made: false };
    st.hold = true;
    return outcome;
  }
  /* the end: the reaction, the final, the call */
  function finish(made, call, x){
    var won = outcome && outcome.won;
    var list = [];
    var shot = made === true || made === 2;
    if (won === true && !shot && mate && /jumper|drive|pass|ft/.test(M.act)) list.push(CLIPS.tip(st, mate, { who: 'me', x: x, y: st.playY, pose: 'shot4' }));
    /* A stop that still loses: you got it, and they tipped it in at the horn.
       Show the tip, or the screen shouts LOCKED UP over a loss it never shows. */
    var theirTip = won === false && shot && /stop|block/.test(M.act);
    if (theirTip) { st.say(call, true); call = ''; }
    if (won === false && shot) list.push(CLIPS.react(st, x, true, 6, celebrate, mate));
    if (theirTip) list.push(CLIPS.tip(st, opp2, { who: 'me', x: x, y: st.playY, pose: 'stand' }, true));
    var happy = won == null ? shot : won;
    list.push(CLIPS.react(st, x, happy, 20, happy ? (won != null && !shot ? 'roar' : celebrate) : hurt, mate));
    st.run(list, function(){
      if (won != null && bugFin) bugFin(won);
      st.say(call, true);
      setTimeout(function(){ document.removeEventListener('keydown', onKey, true); document.removeEventListener('keyup', onKeyUp, true); if (cb.done) cb.done(made); }, REDUCED ? 600 : 1400);
    });
  }
  /* A made shot at the horn is shown again, slower, between letterbox bars. */
  function withReplay(list, made, replay){
    if (!made || REDUCED || !(pressure >= 1 || spec.kind === 'buzzer')) return list;
    return list.concat([function(){ st.replay(true); var c = replay(); c.slow = 2.2; return c; }, function(){ st.replay(false); return null; }]);
  }
  /* the clip the ball goes through on, when it was a green and it went down */
  function pay(clip, green, made){ if (green && made) clip.green = true; return clip; }
  function callFor(made){ return made ? calls(spec.makeCall) : calls(spec.missCall); }

  /* ── a jumper: pull-up, catch-and-shoot, step-back, fadeaway or a heave ── */
  function jumper(){
    var x = x0(), dx = rx() - x;
    /* the closeout stands a step deeper on the floor, so he is beside you rather than on top of you */
    var defX = x + Math.min(24, dx * 0.4);
    var D = function(pose, jump){ return { who: opp, x: defX, y: st.playY - 7, pose: pose, jump: jump || 0, flip: true }; };
    var hi = variant === 'heave' ? 1.35 : 1;
    var speed = 0.9 + pressure * 0.3 + (variant === 'stepback' ? 0.18 : variant === 'heave' ? 0.3 : variant === 'catch' ? -0.12 : variant === 'fade' ? 0.1 : 0);
    var zone = zoneFor(rating) * (variant === 'catch' ? 1.15 : variant === 'heave' ? 0.7 : 1);
    var tip = { pullup: 'Pull up. Let go at the top', catch: 'Catch and shoot. Bigger green', stepback: 'Step back. Faster meter', fade: 'Fade away. Faster meter', heave: 'From the logo. Tiny green' }[variant];
    /* You hold and he rises: the meter and the jump are one motion, so letting
       go at the top of the green is letting go at the top of the jump. */
    var heldRise = false, step = variant === 'stepback', drift = variant === 'fade' ? 7 : 0;
    function riseClip(dur){
      var n = Math.max(5, Math.round(dur * 12)), seq = ['shot0', 'shot0', 'shot1', 'shot1', 'shot2', 'shot2'], jmp = [0, 0, 3, 6, 9, 10];
      return { len: n, at: function(t){
        var u = t / (n - 1), v = step ? Math.max(0, (u - 0.35) / 0.65) : u, k = Math.min(5, Math.floor(v * 6));
        var walking = step && u < 0.35, xx = (step ? x - Math.min(8, u / 0.35 * 8) : x) - drift * v;
        var a = { who: 'me', x: xx, y: st.playY, pose: walking ? cyc('walk', t, 1) : seq[k], jump: walking ? (t === 2 ? 2 : 0) : jmp[k] };
        var hn = hand(a.pose, a, build);
        return { actors: [a, D(k > 2 ? 'block1' : 'block0', k > 2 ? (k - 2) * 3 : 0)], ball: { x: hn[0], y: hn[1] - 2 }, loud: 3, focus: x };
      }, cues: { 0: 'squeak' } };
    }
    function arm(){
      ctl.hold({ zone: zone, speed: speed, nerves: spec.nerves || 0, rn: rn, tip: tip, btn: 'Shoot', onHold: function(dur){ heldRise = true; st.play(riseClip(dur)); } }, shoot);
    }
    if (variant === 'catch' && mate) {
      st.play({ len: 12, at: function(t){
        var m = { who: mate, x: Math.max(14, x - 46), y: st.playY + 1, pose: t < 4 ? cyc('dribble', t, 2) : 'shake1' };
        var me = { who: 'me', x: x, y: st.playY, pose: t < 8 ? 'stand' : 'shot0' };
        var mh = hand(m.pose, m, 'standard'), myh = hand('shot0', me, build);
        var ball = t < 4 ? dribbleBall(st, m, 'standard', t) : t < 9 ? { x: lerp(mh[0], myh[0], (t - 4) / 4), y: lerp(mh[1], myh[1], (t - 4) / 4) - Math.sin((t - 4) / 4 * Math.PI) * 3, spin: t } : { x: myh[0], y: myh[1] };
        return { actors: [m, me, D('block0')], ball: ball, loud: 2, focus: x };
      }, cues: { 5: 'slap' }, call: spec.intro || '' }, function(){
        st.play({ len: 2, loop: true, at: function(){ var me = { who: 'me', x: x, y: st.playY, pose: 'shot0' }, h = hand('shot0', me, build); return { actors: [{ who: mate, x: Math.max(14, x - 46), y: st.playY + 1, pose: 'stand' }, me, D('block0')], ball: { x: h[0], y: h[1] - 2 }, loud: 2, focus: x }; } });
        arm();
      });
    } else {
      st.play(Object.assign(CLIPS.dribble(st, x, build, null, function(){ return [D('block0')]; }), { call: spec.intro || '' }));
      arm();
    }
    function shoot(q, info){
      var green = !!(info && info.green), res = resolve({ touch: q, green: green }), made = !!res.made;
      var sx = heldRise && step ? x - 8 : x;
      var moves = [];
      if (variant === 'stepback' && !heldRise) {
        moves.push({ len: 5, at: function(t){ var a = { who: 'me', x: x - t * 2, y: st.playY, pose: cyc('walk', t, 1), jump: t === 2 ? 2 : 0 }; var hn = hand(a.pose, a, build); return { actors: [a, D('block0')], ball: { x: hn[0], y: hn[1] }, loud: 3, focus: x }; }, cues: { 0: 'squeak' } });
        sx = x - 8;
      }
      /* a good release beats the closeout; a bad one gets a hand in its face */
      var late = q >= 0.6 ? 3 : 0;
      if (!heldRise) moves.push(CLIPS.rise(st, sx, build, function(t){ var ju = Math.max(0, t - late); return [D(ju > 1 ? 'block1' : 'block0', [0, 0, 4, 9, 13, 15][ju] || 0)]; }, drift));
      var from = function(){ var a = { who: 'me', x: sx - drift, y: st.playY, pose: 'shot2', jump: 10 }, f = hand('shot2', a, build); return [f[0], f[1] - 2]; };
      var flyActors = function(t){ return [{ who: 'me', x: sx - drift - (drift ? Math.min(4, t) : 0), y: st.playY, pose: t < 5 ? 'shot3' : 'shot4', jump: Math.max(0, 10 - t * 2) }, D(t < 4 ? 'block2' : 'stand', Math.max(0, 15 - t * 4))]; };
      var flen = variant === 'heave' ? 20 : spec.kind === 'three' || spec.kind === 'buzzer' ? 16 : 13;
      moves.push(function(){ return CLIPS.flight(st, from(), made, flyActors, flen, hi); });
      moves.push(function(){ return pay(CLIPS.result(st, made, function(){ return [{ who: 'me', x: sx - drift, y: st.playY, pose: 'shot4' }, D('stand')]; }), green, made); });
      st.run(withReplay(moves, made, function(){ return CLIPS.flight(st, from(), made, flyActors, flen, hi); }), function(){
        if (spec.kind === 'buzzer' || spec.kind === 'three') S.cue('buzzer');
        finish(made, callFor(made), sx - drift);
      });
    }
  }

  /* ── a drive: the gather, then the rise. A dunk, a layup or a poster ── */
  function drive(){
    var x = x0(), end = rx() - 26;
    var poster = variant === 'poster', euro = variant === 'euro', rev = variant === 'reverse', layup = variant === 'layup' || euro || rev;
    var bigX = rx() - 16;
    var big = function(pose, jump, dx){ return { who: opp2, x: bigX + (dx || 0), y: st.playY - 1, pose: pose, jump: jump || 0, flip: true, z: -1 }; };
    var onball = function(t, x1){ return { who: opp, x: x1 + 12, y: st.playY - 2, pose: cyc('walk', t, 2), flip: true, z: -2 }; };
    var extra = function(t){ return poster ? [big('block0')] : [onball(t, x)]; };
    st.play(Object.assign(CLIPS.dribble(st, x, build, null, extra), { call: spec.intro || '' }));
    var zone = zoneFor(rating);
    /* where the help is (0 at the far block, 1 at the rim) and how loaded the legs are */
    var help = 0, load = 0, loading = false, dunker = !layup;
    var helpX = function(){ return poster ? bigX : lerp(bigX + 34, bigX, help); };
    var defend = function(t){
      if (poster) return [big(help >= 0.85 ? 'block1' : 'block0', help >= 0.85 ? Math.round((help - 0.85) * 60) : 0)];
      return dunker ? [onball(t, end - 18), { who: opp2, x: helpX(), y: st.playY - 1, pose: help > 0.05 ? cyc('walk', t, 1) : 'stand', jump: help >= 0.92 ? 8 : 0, flip: true, z: -1 }] : [onball(t, end - 14)];
    };
    /* the approach plays itself: what you decide is the finish */
    timersD.push(setTimeout(function(){
      if (st.dead) return;
      st.play({ len: 8, loop: false, at: function(t){
        /* a eurostep goes one way and then the other on the last two steps */
        var side = euro && t >= 4 ? (t < 6 ? 3 : -3) : 0;
        var p = cyc('dribble', t, 2), xx = lerp(x, end - 8, t / 7), a = { who: 'me', x: xx, y: st.playY + side, pose: t < 7 ? p : 'dunk0' };
        var acts = [a].concat(poster ? [big('block0')] : [onball(t, lerp(x, end - 14, t / 7))]);
        return { actors: acts, ball: t < 7 ? dribbleBall(st, a, build, t) : { x: hand('dunk0', a, build)[0], y: hand('dunk0', a, build)[1] }, loud: 3, dust: t === 7 ? [{ x: xx, y: st.playY, t: 3 }] : null, focus: xx };
      }, cues: { 0: 'squeak', 4: 'bounce' } }, function(){
        st.play({ len: 4, loop: true, at: function(t){
          var pose = loading ? (load < 0.45 ? 'dunk0' : 'dunk1') : 'dunk0';
          var a = { who: 'me', x: end - 8, y: st.playY + (loading ? 1 : 0), pose: pose }, h = hand(pose, a, build);
          return { actors: [a].concat(defend(t)), ball: { x: h[0], y: h[1] }, loud: 3, focus: end };
        } });
        if (dunker) {
          ctl.launch({ rating: rating, pressure: pressure, poster: poster, rn: rn, tip: poster ? 'He is under the rim. Load up, beat him up' : 'Load up. Beat the help to the rim', btn: poster ? 'Rise up' : 'Load up',
            onHold: function(){ loading = true; S.cue('squeak'); },
            onTick: function(p, h){ load = p; help = h; } }, function(q, info){ finishDrive(q, info); });
        } else {
          ctl.hold({ zone: zone * 1.05, speed: 0.95 + pressure * 0.25, nerves: spec.nerves || 0, rn: rn, tip: euro ? 'Euro step. Let go at the top' : rev ? 'Reverse. Let go under the rim' : 'Layup. Let go at the top', btn: 'Finish' }, function(q, info){ finishDrive(q, info); });
        }
      });
    }, REDUCED ? 300 : 900));
    function finishDrive(q, info){
      info = info || {};
      var res = resolve({ touch: q, green: !!info.green }), made = !!res.made;
      /* a dunk you did not load for is laid in, and one met at the rim is
         either blocked or scooped around him */
      if (dunker && (info.style === 'layup' || (info.style === 'met' && made))) layup = true;
      if (dunker && info.style === 'met' && !made) poster = true;
      if (!poster && !layup) bigX = helpX();
      var seq = layup ? ['shot0', 'shot1', 'shot1', 'shot2', 'shot2', 'shot2', 'shot3', 'shot3', 'shot3', 'shot4'] : ['dunk0', 'dunk1', 'dunk1', 'dunk2', 'dunk2', 'dunk2', 'dunk2', 'dunk3', 'dunk3', 'dunk3'];
      var top = layup ? 24 : 40, jumps = layup ? [0, 0, 6, 12, 18, 22, 24, 24, 22, 18] : [0, 0, 0, 10, 22, 32, 38, 40, 40, 40];
      /* the men guarding the drive stay where they were when you went up */
      var guards = st.others().actors;
      var withG = function(acts){ return guards.concat(acts); };
      var list = [
        { len: 10, at: function(t){
          /* a reverse goes under the rim and finishes on the far side */
          var xx = rev ? lerp(end - 8, st.rim[0] + 7, Math.min(1, t / 7)) : lerp(end - 8, end, Math.min(1, t / 6));
          var a = { who: 'me', x: xx, y: st.playY, pose: seq[t], jump: jumps[t], flip: rev && t > 4 };
          var hn = hand(seq[t], a, build);
          var acts = [a].concat(poster ? [big(t > 4 ? 'block1' : 'block0', t > 4 ? (t - 4) * 4 : 0)] : guards);
          return { actors: acts, ball: { x: hn[0] - 1, y: hn[1] - 2 }, loud: 3, focus: xx };
        }, cues: { 2: 'squeak' } },
        function(){ return pay(made
          ? (layup ? CLIPS.result(st, true, function(t){ return withG([{ who: 'me', x: rev ? st.rim[0] + 7 : end, y: st.playY, pose: 'shot4', jump: Math.max(0, top - t * 6), flip: rev }]); })
            : { len: 14, key: 3, at: function(t){
              var a = { who: 'me', x: end, y: st.playY, pose: t < 8 ? 'dunk4' : 'shot4', jump: t < 8 ? top : Math.max(0, top - (t - 7) * 12) };
              var acts = [a].concat(poster ? [big(t < 3 ? 'block1' : 'sad2', t < 3 ? 6 : 0, -Math.min(10, t * 2))] : guards);
              return { actors: acts, ball: t < 6 ? { x: st.rim[0], y: st.rim[1] + 3 + t * 3, behind: t < 3 } : { x: st.rim[0] - (t - 5) * 2, y: st.playY - 3 }, net: t < 2 ? 1 : t < 4 ? 2 : 0, rimShake: t < 6 ? t + 1 : 0, loud: 3, flash: true, dust: poster && t > 2 && t < 8 ? [{ x: bigX - t * 2, y: st.playY, t: t - 2 }] : null, focus: end };
            }, cues: { 0: 'thud', 1: 'swish', 9: 'bounce' } })
          : poster ? { len: 14, key: 4, at: function(t){
            var a = { who: 'me', x: end - Math.min(8, t), y: st.playY, pose: t < 5 ? 'dunk3' : 'sad1', jump: Math.max(0, top - t * 8) };
            return { actors: [a, big('block0')], ball: { x: lerp(st.rim[0] - 10, st.rim[0] - 40, t / 13), y: st.playY - 3 - Math.max(0, 20 - t * 3), spin: t }, loud: 1, focus: end };
          }, cues: { 1: 'thud', 3: 'whistle' } }
            : CLIPS.result(st, false, function(t){ return withG([{ who: 'me', x: end, y: st.playY, pose: 'shot4', jump: Math.max(0, top - t * 10) }]); }), !!info.green, made); },
      ];
      st.run(withReplay(list, made && (!layup || euro || rev), function(){ return list[0]; }), function(){ finish(made, callFor(made), rev ? st.rim[0] + 7 : end); });
    }
  }

  /* ── two free throws: two presses, a breath between ── */
  function ft(){
    var x = x0();
    var crowd = function(t){ return { loud: 2, flash: t % 9 < 2 }; };
    st.play(Object.assign({ len: 24, loop: true, at: function(t){ var p = cyc('dribble', t, 3), a = { who: 'me', x: x, y: st.playY, pose: p }; return Object.assign({ actors: [a], ball: dribbleBall(st, a, build, t), focus: x }, crowd(t)); }, cues: { 4: 'bounce', 16: 'bounce' } }, { call: spec.intro || '' }));
    var zone = zoneFor(rating) * 1.1, speed = 0.8 + pressure * 0.3;
    /* at the line he only sets and lets go: the jump is drawn after both */
    var setUp = function(dur){ var n = Math.max(4, Math.round(dur * 12)); st.play({ len: n, at: function(t){ var p = t < n / 2 ? 'shot0' : 'shot1', a = { who: 'me', x: x, y: st.playY, pose: p }, hn = hand(p, a, build); return Object.assign({ actors: [a], ball: { x: hn[0], y: hn[1] - 2 }, focus: x }, crowd(t)); } }); };
    ctl.hold({ zone: zone, speed: speed, nerves: spec.nerves || 0, rn: rn, tip: 'First shot', btn: 'Shoot', onHold: setUp }, function(a, ia){
      st.say('Breathe.');
      setTimeout(function(){
        if (st.dead) return;
        st.say('');
        ctl.hold({ zone: zone, speed: speed + 0.12, nerves: Math.min(1, (spec.nerves || 0) + 0.25), rn: rn, tip: 'Second shot', btn: 'Shoot', onHold: setUp }, function(b, ib){
          var res = resolve({ touch: (a + b) / 2, touches: [a, b], greens: [!!ia.green, !!ib.green] });
          var n = typeof res.made === 'number' ? res.made : res.made ? 2 : 0;
          var shots = res.shots || (n === 2 ? [true, true] : n === 1 ? [true, false] : [false, false]);
          var seq = [];
          shots.forEach(function(mk, si){
            seq.push(CLIPS.dribble(st, x, build, 8));
            seq.push(CLIPS.rise(st, x, build));
            seq.push(function(){ var aa = { who: 'me', x: x, y: st.playY, pose: 'shot2', jump: 10 }; var f = hand('shot2', aa, build); return CLIPS.flight(st, [f[0], f[1] - 2], mk, function(t){ return [{ who: 'me', x: x, y: st.playY, pose: t < 5 ? 'shot3' : 'shot4', jump: Math.max(0, 10 - t * 2) }]; }, 12); });
            seq.push(function(){ return pay(Object.assign(CLIPS.result(st, mk, function(){ return [{ who: 'me', x: x, y: st.playY, pose: 'shot4' }]; }), { call: si === 0 ? (mk ? 'One.' : 'Off the front.') : '' }), si ? !!ib.green : !!ia.green, mk); });
          });
          st.run(seq, function(){ finish(n, n === 2 ? calls(spec.makeCall) : n === 1 ? spec.halfCall || calls(spec.missCall) : calls(spec.missCall), x); });
        });
      }, REDUCED ? 200 : 700);
    });
  }

  /* ── the pass: read the cutter, hit him in stride ── */
  function pass(){
    var x = x0();
    var m = mate || { look: B.lookFor('mate:' + (spec.seed || '')), c1: spec.c1, c2: spec.c2, num: '', age: 26 };
    var dbl = spec.look === 'double';
    var defs = function(t){ var a = [{ who: opp, x: x + 11, y: st.playY - 1, pose: 'block0', flip: true, z: -1 }]; if (dbl) a.push({ who: opp2, x: x - 10, y: st.playY - 2, pose: cyc('walk', t, 2), z: -2 }); return a; };
    var cut = { x: variant === 'corner' ? rx() - 104 : rx() - 96, open: false, t0: 0 };
    var startX = cut.x;
    st.play(Object.assign({ len: 24, loop: true, at: function(t){
      var a = { who: 'me', x: x, y: st.playY, pose: cyc('dribble', t, 2) };
      if (cut.open) cut.x = Math.min(rx() - 30, cut.x + 1.2);
      var mm = { who: m, x: cut.open ? cut.x : startX + Math.sin(t / 4) * 2, y: st.playY + 4, pose: cut.open ? (cut.x >= rx() - 31 ? 'up' : cyc('walk', t, 1)) : 'stand', z: 2 };
      return { actors: [a, mm].concat(defs(t)), ball: dribbleBall(st, a, build, t), loud: 2, focus: x };
    } }, { call: spec.intro || '' }));
    var at = 900 + Math.floor(R() * 900);
    ctl.react({ at: at, fakes: dbl ? [] : [Math.floor(at * 0.45)], rating: rating, rn: rn, tip: 'Hit him the moment he cuts', btn: 'Pass', wait: 'Find him',
      onFake: function(){ st.say(''); }, onCue: function(){ cut.open = true; S.cue('squeak'); } }, function(q){
      var res = resolve(q), made = !!res.made;
      var mx = rx() - 30;
      var list = [
        { len: 6, at: function(t){ var a = { who: 'me', x: x, y: st.playY, pose: t < 3 ? 'shot0' : 'shake1' }, hn = hand(a.pose, a, build); return { actors: [a, { who: m, x: mx, y: st.playY + 4, pose: 'up', z: 2 }].concat(defs(t)), ball: { x: lerp(hn[0], mx, t / 5), y: lerp(hn[1], st.playY - 36, t / 5) - Math.sin(t / 5 * Math.PI) * 4, spin: t }, loud: 3, focus: (x + mx) / 2 }; }, cues: { 0: 'slap' } },
        function(){ return CLIPS.flight(st, [mx + 2, st.playY - 44], made, function(t){ return [{ who: 'me', x: x, y: st.playY, pose: 'stand' }, { who: m, x: mx, y: st.playY + 4, pose: t < 3 ? 'shot2' : 'shot4', jump: Math.max(0, 14 - t * 3), z: 2 }].concat(defs(t)); }, 9); },
        function(){ return CLIPS.result(st, made, function(){ return [{ who: 'me', x: x, y: st.playY, pose: 'stand' }, { who: m, x: mx, y: st.playY + 4, pose: 'shot4', z: 2 }].concat(defs(0)); }); },
      ];
      st.run(list, function(){ finish(made, callFor(made), x); });
    });
  }

  /* ── the last stop: he jabs, he jabs, he goes. Slide with the real one ── */
  function stop(){
    var ox = rx() - 60, mx = rx() - 34;
    var st8 = { off: 0, go: false, cross: false };
    var O = function(pose, dx, jump){ return { who: opp, x: ox + (dx || 0), y: st.playY, pose: pose, jump: jump || 0 }; };
    st.play(Object.assign({ len: 24, loop: true, at: function(t){
      var o = O(cyc('dribble', t, 2), st8.off);
      var me = { who: 'me', x: mx, y: st.playY - 1, pose: 'block0', flip: true, z: -1 };
      var b = dribbleBall(st, o, 'standard', t);
      if (st8.cross) b.x -= 8;
      return { actors: [o, me], ball: b, loud: 2, focus: (ox + mx) / 2, dust: st8.go ? [{ x: ox, y: st.playY, t: 3 }] : null };
    } }, { call: spec.intro || '' }));
    var fakes = [], n = pressure >= 1 ? 2 : 1 + Math.floor(R() * 2);
    for (var i = 0; i < n; i++) fakes.push(500 + i * 520 + Math.floor(R() * 200));
    var at = fakes[fakes.length - 1] + 520 + Math.floor(R() * 500);
    ctl.react({ at: at, fakes: fakes, rating: rating, rn: rn, tip: 'Jabs are fakes. Slide when the ball crosses', btn: 'Slide', wait: 'Stay down',
      onFake: function(){ st8.off = 4; setTimeout(function(){ st8.off = 0; }, 260); },
      onCue: function(){ st8.cross = true; st8.go = true; st8.off = 6; } }, function(q){
      var res = resolve(q), made = !!res.made;
      var end = rx() - 20;
      var list = [
        { len: 10, at: function(t){
          var u = t / 9, o = { who: opp, x: lerp(ox + 6, end, u), y: st.playY, pose: t < 6 ? cyc('dribble', t, 2) : 'shot2', jump: t < 6 ? 0 : (t - 5) * 3 };
          var me = made ? { who: 'me', x: lerp(mx, end + 9, u), y: st.playY - 1, pose: t < 6 ? cyc('walk', t, 1) : 'block1', jump: t < 6 ? 0 : (t - 5) * 4, flip: true, z: -1 }
            : { who: 'me', x: lerp(mx, mx - 6, u), y: st.playY - 1, pose: t < 3 ? 'block0' : cyc('walk', t, 1), flip: true, z: -1 };
          var hn = hand(o.pose, o, 'standard');
          return { actors: [o, me], ball: { x: hn[0], y: hn[1] - 1, spin: t }, loud: 3, focus: end };
        }, cues: { 0: 'squeak', 6: 'squeak' } },
        function(){ return { len: 14, key: 2, at: function(t){
          var o = { who: opp, x: end, y: st.playY, pose: made ? 'shot4' : 'shot3', jump: Math.max(0, 15 - t * 3) };
          var me = { who: 'me', x: made ? end + 9 : mx - 6, y: st.playY - 1, pose: made ? (t < 6 ? 'block2' : 'block3') : 'sad0', jump: made ? Math.max(0, 16 - t * 3) : 0, flip: made, z: -1 };
          var ball = made ? (t < 4 ? { x: end + 4 + t * 3, y: st.rim[1] - 2 - t, spin: t } : { x: st.rim[0] + 4 - (t - 4) * 4, y: st.rim[1] + (t - 4) * (t - 4) * 0.8, spin: t })
            : (t < 6 ? { x: lerp(end + 4, st.rim[0], t / 5), y: st.rim[1] - 8 + t, behind: t > 3, spin: t } : { x: st.rim[0] - (t - 5) * 2, y: Math.min(st.playY - 3, st.rim[1] + (t - 5) * 5) });
          return { actors: [o, me], ball: ball, net: !made && t > 5 && t < 9 ? 1 : 0, rimShake: made && t > 3 && t < 7 ? t : 0, loud: made ? 3 : 1, flash: made && t > 4, focus: end };
        }, cues: made ? { 4: 'clank', 6: 'roar' } : { 6: 'swish', 8: 'groan' } }; },
      ];
      st.run(list, function(){ finish(made, callFor(made), made ? end + 9 : mx - 6); });
    });
  }

  /* ── the chase-down: he is gone, you are four steps behind. Go up when he does ── */
  function block(){
    var ox0 = rx() - 96, end = rx() - 14;
    var stB = { t: 0, up: false };
    st.play(Object.assign({ len: 60, at: function(t){
      stB.t = t;
      var ox = Math.min(end - 12, lerp(ox0, end - 12, t / 40));
      var o = { who: opp, x: ox, y: st.playY, pose: stB.up ? 'dunk1' : cyc('dribble', t, 1) };
      var me = { who: 'me', x: Math.min(ox - 6, lerp(ox0 - 40, end - 26, t / 40)), y: st.playY + 2, pose: cyc('walk', t, 1), z: 1 };
      return { actors: [o, me], ball: stB.up ? { x: hand('dunk1', o, 'standard')[0], y: hand('dunk1', o, 'standard')[1] } : dribbleBall(st, o, 'standard', t), loud: 2, focus: ox };
    } }, { call: spec.intro || '' }));
    var at = 1500 + Math.floor(R() * 900), fakes = pressure >= 0.5 ? [Math.floor(at * 0.6)] : [];
    ctl.react({ at: at, fakes: fakes, rating: rating, rn: rn, tip: 'Go up when he leaves the floor', btn: 'Swat', wait: 'Chase',
      onFake: function(){ st.say('Hesitation...'); setTimeout(function(){ st.say(''); }, 400); },
      onCue: function(){ stB.up = true; S.cue('squeak'); } }, function(q){
      var res = resolve(q), made = !!res.made;
      st.run([
        { len: 10, at: function(t){
          var o = { who: opp, x: end - 6 + t * 0.6, y: st.playY, pose: t < 3 ? 'dunk1' : 'dunk2', jump: t < 3 ? 0 : Math.min(30, (t - 2) * 6) };
          var me = { who: 'me', x: lerp(end - 26, end - 14, t / 9), y: st.playY + 2, pose: t < 4 ? cyc('walk', t, 1) : 'block1', jump: t < 4 ? 0 : (t - 3) * (made ? 7 : 5), z: 1 };
          var hn = hand(o.pose, o, 'standard');
          return { actors: [o, me], ball: { x: hn[0], y: hn[1] - 1 }, loud: 3, focus: end };
        }, cues: { 0: 'squeak', 5: 'squeak' } },
        function(){ return { len: 14, key: 2, at: function(t){
          var o = { who: opp, x: end, y: st.playY, pose: made ? 'shot4' : 'dunk3', jump: Math.max(0, 28 - t * 5) };
          var me = { who: 'me', x: end - 12, y: st.playY + 2, pose: made ? (t < 6 ? 'block2' : 'block3') : 'block3', jump: made ? Math.max(0, 40 - t * 6) : Math.max(0, 24 - t * 6), z: 1 };
          var ball = made ? (t < 3 ? { x: st.rim[0] + 7, y: st.rim[1] - 8, spin: 0 } : { x: st.rim[0] + 7 - (t - 2) * 4, y: st.rim[1] - 8 + (t - 2) * (t - 2) * 0.7, spin: t }) : (t < 6 ? { x: st.rim[0], y: st.rim[1] + 2 + t * 2.5, behind: t < 3 } : { x: st.rim[0] - (t - 5) * 2, y: st.playY - 3 });
          return { actors: [o, me], ball: ball, net: !made && t < 4 ? (t < 2 ? 1 : 2) : 0, loud: made ? 3 : 1, flash: made, focus: end };
        }, impact: made ? 0 : null, cues: made ? { 0: 'slap', 1: 'roar' } : { 1: 'swish', 2: 'whistle' } }; },
      ], function(){ finish(made, callFor(made), end - 12); });
    });
  }


  /* ── the post: back him down, then a hook, a turnaround or a drop step ── */
  function post(){
    var x0p = rx() - 58, mx = x0p;
    var D = function(xx, pose, jump){ return { who: opp, x: xx + 9, y: st.playY - 1, pose: pose || 'block0', jump: jump || 0, flip: true, z: -1 }; };
    st.play(Object.assign({ len: 36, loop: true, at: function(t){
      /* each bump gains a little ground, up to the edge of the paint */
      mx = Math.min(rx() - 42, mx + (t % 6 === 0 ? 1.5 : 0));
      var a = { who: 'me', x: mx, y: st.playY, pose: cyc('dribble', t, 2), flip: true };
      return { actors: [a, D(mx, t % 6 < 2 ? 'block1' : 'block0')], ball: dribbleBall(st, a, build, t), loud: 2, focus: mx, dust: t % 6 === 0 ? [{ x: mx + 5, y: st.playY, t: 2 }] : null };
    }, cues: { 0: 'thud', 12: 'thud', 24: 'thud' } }, { call: spec.intro || '' }));
    var zone = zoneFor(rating) * (variant === 'hook' ? 1.1 : 1);
    var speed = 0.9 + pressure * 0.3 + (variant === 'turn' ? 0.15 : variant === 'dropstep' ? 0.08 : 0);
    var tip = { hook: 'Hook shot. Let go at the top', turn: 'Turnaround. Faster meter', dropstep: 'Drop step. Hold to spin, let go to rise' }[variant];
    var heldRise = false;
    ctl.hold({ zone: zone, speed: speed, nerves: spec.nerves || 0, rn: rn, tip: tip, btn: variant === 'dropstep' ? 'Spin' : 'Shoot', onHold: function(dur){
      if (variant === 'dropstep') return;
      heldRise = true;
      var n = Math.max(5, Math.round(dur * 12)), dr = variant === 'turn' ? 5 : 0, seq = ['shot0', 'shot0', 'shot1', 'shot1', 'shot2', 'shot2'], jmp = [0, 0, 3, 6, 9, 10];
      st.play({ len: n, at: function(t){ var k = Math.min(5, Math.floor(t / (n - 1) * 6)), a = { who: 'me', x: mx - dr * t / (n - 1), y: st.playY, pose: seq[k], jump: jmp[k] }, hn = hand(seq[k], a, build); return { actors: [a, D(mx, k > 2 ? 'block1' : 'block0', k > 2 ? (k - 2) * 3 : 0)], ball: { x: hn[0], y: hn[1] - 2 }, loud: 3, focus: mx }; }, cues: { 0: 'squeak' } });
    } }, function(q, info){
      var green = !!(info && info.green), res = resolve({ touch: q, green: green }), made = !!res.made;
      var sx = mx, list = [];
      if (variant === 'dropstep') {
        var end = rx() - 22;
        list.push({ len: 6, at: function(t){ var xx = lerp(sx, end, t / 5), a = { who: 'me', x: xx, y: st.playY + (t < 3 ? 2 : 0), pose: cyc('walk', t, 1), flip: t < 2 }; var hn = hand(a.pose, a, build); return { actors: [a, D(sx, 'block0')], ball: { x: hn[0], y: hn[1] }, loud: 3, focus: xx }; }, cues: { 0: 'squeak' } });
        list.push({ len: 8, at: function(t){ var seq = ['dunk0', 'dunk1', 'dunk2', 'dunk2', 'dunk3', 'dunk3', 'dunk3', 'dunk3'], a = { who: 'me', x: end, y: st.playY, pose: seq[t], jump: [0, 4, 12, 22, 28, 30, 30, 30][t] }, hn = hand(seq[t], a, build); return { actors: [a, D(sx, t > 2 ? 'block1' : 'block0', t > 2 ? (t - 2) * 3 : 0)], ball: { x: hn[0], y: hn[1] - 1 }, loud: 3, focus: end }; } });
        list.push(function(){ return pay(CLIPS.result(st, made, function(t){ return [{ who: 'me', x: end, y: st.playY, pose: made ? 'dunk4' : 'shot4', jump: Math.max(0, 30 - t * 8) }, D(sx, 'stand')]; }), green, made); });
        st.run(withReplay(list, made, function(){ return list[1]; }), function(){ finish(made, callFor(made), end); });
        return;
      }
      var drift = variant === 'turn' ? 5 : 0;
      if (!heldRise) list.push(CLIPS.rise(st, sx, build, function(t){ return [D(sx, t > 2 ? 'block1' : 'block0', t > 2 ? (t - 2) * 3 : 0)]; }, drift));
      var from = function(){ var a = { who: 'me', x: sx - drift, y: st.playY, pose: 'shot2', jump: 10 }, f = hand('shot2', a, build); return [f[0], f[1] - 2]; };
      var fly = function(t){ return [{ who: 'me', x: sx - drift, y: st.playY, pose: t < 5 ? 'shot3' : 'shot4', jump: Math.max(0, 10 - t * 2) }, D(sx, 'block2', Math.max(0, 9 - t * 3))]; };
      list.push(function(){ return CLIPS.flight(st, from(), made, fly, 11, variant === 'hook' ? 1.3 : 0.9); });
      list.push(function(){ return pay(CLIPS.result(st, made, function(){ return [{ who: 'me', x: sx - drift, y: st.playY, pose: 'shot4' }, D(sx, 'stand')]; }), green, made); });
      st.run(withReplay(list, made, function(){ return CLIPS.flight(st, from(), made, fly, 11, variant === 'hook' ? 1.3 : 0.9); }), function(){ finish(made, callFor(made), sx - drift); });
    });
  }

  /* ── the lob: run the lane, go up the moment he lets it go ── */
  function lob(){
    var m = mate || { look: B.lookFor('mate:' + (spec.seed || '')), c1: spec.c1, c2: spec.c2, num: '', age: 26 };
    var L8 = { mx: rx() - 100, me: rx() - 50, thrown: 0, pump: 0 };
    /* the one man back, stood between the ball and you with his eyes on the
       ball: he was under the rim with you, in your shoes */
    var back = { who: opp, x: rx() - 66, y: st.playY - 12, pose: 'block0', flip: true, z: -2 };
    st.play(Object.assign({ len: 60, at: function(t){
      L8.mx = Math.min(rx() - 82, L8.mx + 0.6); L8.me = Math.min(rx() - 32, L8.me + 0.7);
      var mm = { who: m, x: L8.mx, y: st.playY + 3, pose: L8.pump ? 'shot1' : cyc('dribble', t, 1), z: 1 };
      var me = { who: 'me', x: L8.me, y: st.playY - 1, pose: cyc('walk', t, 1), z: -1 };
      return { actors: [mm, me, back], ball: L8.pump ? { x: hand('shot1', mm, 'standard')[0], y: hand('shot1', mm, 'standard')[1] } : dribbleBall(st, mm, 'standard', t), loud: 2, focus: (L8.mx + L8.me) / 2 };
    } }, { call: spec.intro || '' }));
    var at = 900 + Math.floor(R() * 700), fakes = pressure >= 0.3 ? [Math.floor(at * 0.5)] : [];
    ctl.react({ at: at, fakes: fakes, rating: rating, rn: rn, tip: 'Go up when he lets it fly. Not on the pump', btn: 'Go up', wait: 'Run the lane',
      onFake: function(){ L8.pump = 1; st.say('Pump fake...'); setTimeout(function(){ L8.pump = 0; st.say(''); }, 300); },
      onCue: function(){ L8.thrown = 1; S.cue('slap'); } }, function(q){
      var res = resolve(q), made = !!res.made;
      var mx = L8.mx, x1 = L8.me, end = rx() - 14;
      var from = [mx + 6, st.playY - 40];
      st.run([
        { len: 10, at: function(t){
          var u = t / 9, me = { who: 'me', x: lerp(x1, end, u), y: st.playY - 1, pose: t < 5 ? cyc('walk', t, 1) : made ? 'dunk2' : 'dunk1', jump: t < 5 ? 0 : (t - 4) * (made ? 9 : 6), z: -1 };
          var b = arc(from, [st.rim[0] - 4, st.rim[1] - 14], 26, u);
          return { actors: [{ who: m, x: mx, y: st.playY + 3, pose: 'shot4', z: 1 }, me, Object.assign({}, back, { pose: 'block1', jump: t > 6 ? 4 : 0 })], ball: { x: b[0], y: b[1], spin: t }, loud: 3, focus: (mx + end) / 2 };
        }, cues: { 3: 'squeak' } },
        function(){ return made
          ? { len: 14, key: 2, at: function(t){
            var a = { who: 'me', x: end, y: st.playY - 1, pose: t < 7 ? 'dunk4' : 'shot4', jump: t < 7 ? 45 : Math.max(0, 45 - (t - 6) * 12), z: -1 };
            return { actors: [{ who: m, x: mx, y: st.playY + 3, pose: 'cheer1', z: 1 }, a, back], ball: t < 6 ? { x: st.rim[0], y: st.rim[1] + 3 + t * 3, behind: t < 3 } : { x: st.rim[0] - (t - 5) * 2, y: st.playY - 3 }, net: t < 2 ? 1 : t < 4 ? 2 : 0, rimShake: t < 6 ? t + 1 : 0, loud: 3, flash: true, focus: end };
          }, cues: { 0: 'thud', 1: 'swish', 10: 'bounce' } }
          : { len: 12, key: 3, at: function(t){
            var a = { who: 'me', x: end, y: st.playY - 1, pose: t < 4 ? 'dunk1' : 'sad1', jump: Math.max(0, 30 - t * 7), z: -1 };
            var b = arc([st.rim[0] - 4, st.rim[1] - 14], [st.rim[0] + 40, st.playY - 4], 10, t / 11);
            return { actors: [{ who: m, x: mx, y: st.playY + 3, pose: 'stand', z: 1 }, a, back], ball: { x: b[0], y: b[1], spin: t }, loud: 1, focus: end };
          }, cues: { 11: 'bounce' } }; },
      ], function(){ finish(made, callFor(made), end); });
    });
  }

  /* ── the passing lane: two men he can throw to. His eyes go both ways; the
     one he is really going to shows his hands a beat early. Jump that lane ── */
  function steal(){
    var px = rx() - 96, mx0 = rx() - 62;
    var spots = [{ x: rx() - 40, y: st.playY - 6, z: -1, name: 'Wing' }, { x: rx() - 12, y: st.playY + 5, z: 2, name: 'Corner' }];
    var tgt = R() < 0.5 ? 0 : 1;
    var S8 = { look: -1, hands: -1 };
    var recv = [opp2, { look: B.lookFor('opp3:' + (spec.seed || '')), c1: opp.c1, c2: opp.c2, num: '', age: 25, faceless: true }];
    var passer = function(pose){ return { who: opp, x: px, y: st.playY + 1, pose: pose }; };
    var man = function(i, pose, dx){ var sp = spots[i]; return { who: recv[i], x: sp.x + (dx || 0), y: sp.y, pose: pose || 'stand', flip: true, z: sp.z }; };
    var mid = function(i){ return [lerp(px, spots[i].x, 0.55), lerp(st.playY, spots[i].y, 0.55)]; };
    st.play(Object.assign({ len: 24, loop: true, at: function(t){
      var eyes = S8.look >= 0 || S8.hands >= 0;
      var p = passer(eyes ? 'shake1' : cyc('dribble', t, 2));
      var me = { who: 'me', x: mx0 + Math.sin(t / 4) * 1.5, y: st.playY, pose: 'block0', flip: true };
      var ms = [0, 1].map(function(i){ return man(i, S8.hands === i ? 'up' : 'stand', S8.hands === i ? 0 : Math.sin((t + i * 7) / 3)); });
      var hn = hand('shake1', p, 'standard'), ball = eyes ? { x: hn[0], y: hn[1] } : dribbleBall(st, p, 'standard', t);
      /* once it is thrown it is in the air toward his man, and you are racing it */
      if (S8.tt) { var u = Math.min(0.9, (performance.now() - S8.tt) / 900), sp = spots[tgt]; ball = { x: lerp(hn[0], sp.x - 6, u), y: lerp(hn[1], sp.y - 30, u) - Math.sin(u * Math.PI) * 8, spin: t }; }
      return { actors: [p, me].concat(ms), ball: ball, loud: 2, focus: (px + spots[1].x) / 2 };
    } }, { call: spec.intro || '' }));
    /* he looks one way and the other, then he finds his man */
    var glances = [], n = (pressure >= 1 ? 2 : 1) + Math.floor(R() * 2), lane = R() < 0.5 ? 0 : 1, t = 450;
    for (var i = 0; i < n; i++) { glances.push({ at: t, lane: lane }); t += 520 + Math.floor(R() * 160); lane = R() < 0.7 ? 1 - lane : lane; }
    var throwAt = t + laneWindow(rating) + 120 + Math.floor(R() * 300);
    ctl.lanes({ names: [spots[0].name, spots[1].name], target: tgt, glances: glances, throwAt: throwAt, rating: rating, rn: rn,
      tip: 'Eyes lie. Jump the man who shows his hands', wait: 'Read his eyes',
      onGlance: function(l){ S8.look = l; if (l >= 0) S.cue('squeak'); },
      onHands: function(l){ S8.look = -1; S8.hands = l; },
      onThrow: function(){ S8.tt = performance.now(); S.cue('slap'); } }, function(q, info){
      var res = resolve({ touch: q }), made = !!res.made;
      var pick = info && info.lane >= 0 ? info.lane : tgt, end = rx() - 22, m = mid(tgt), w = mid(pick);
      if (made) {
        st.run([
          { len: 6, at: function(t){
            var u = t / 5, me = { who: 'me', x: lerp(mx0, m[0], u), y: lerp(st.playY, m[1], u), pose: t < 4 ? cyc('walk', t, 1) : 'block1', jump: t > 3 ? 4 : 0 };
            return { actors: [passer('shot4'), me, man(tgt, 'up'), man(1 - tgt, 'stand')], ball: { x: lerp(px + 6, m[0], u), y: lerp(st.playY - 24, m[1] - 22, u), spin: t }, loud: 3, focus: m[0] };
          }, cues: { 5: 'slap' } },
          { len: 14, at: function(t){
            var xx = lerp(m[0], end, t / 13), a = { who: 'me', x: xx, y: lerp(m[1], st.playY, t / 13), pose: cyc('dribble', t, 1) };
            return { actors: [passer('stand'), a, man(tgt, 'sad0'), man(1 - tgt, 'stand')], ball: dribbleBall(st, a, build, t), loud: 3, focus: xx, dust: t === 0 ? [{ x: m[0], y: m[1], t: 3 }] : null };
          }, cues: { 0: 'roar', 4: 'bounce', 10: 'bounce' } },
          { len: 8, at: function(t){ var seq = ['dunk0', 'dunk1', 'dunk2', 'dunk2', 'dunk3', 'dunk3', 'dunk3', 'dunk3'], a = { who: 'me', x: end, y: st.playY, pose: seq[t], jump: [0, 6, 16, 28, 36, 38, 38, 38][t] }, hn = hand(seq[t], a, build); return { actors: [a, passer('stand'), man(tgt, 'sad0', -6), man(1 - tgt, 'stand')], ball: { x: hn[0], y: hn[1] - 1 }, loud: 3, focus: end }; } },
          function(){ return { len: 12, key: 2, at: function(t){ var a = { who: 'me', x: end, y: st.playY, pose: t < 6 ? 'dunk4' : 'shot4', jump: t < 6 ? 38 : Math.max(0, 38 - (t - 5) * 12) }; return { actors: [a, passer('stand'), man(tgt, 'sad0', -6), man(1 - tgt, 'stand')], ball: t < 6 ? { x: st.rim[0], y: st.rim[1] + 3 + t * 3, behind: t < 3 } : { x: st.rim[0] - (t - 5) * 2, y: st.playY - 3 }, net: t < 2 ? 1 : t < 4 ? 2 : 0, rimShake: t < 6 ? t + 1 : 0, loud: 3, flash: true, focus: end }; }, cues: { 0: 'thud', 1: 'swish' } }; },
        ], function(){ finish(true, callFor(true), end); });
      } else {
        /* you went where he did not throw, or got there a step late */
        st.run([
          { len: 10, at: function(t){
            var u = t / 9, me = { who: 'me', x: lerp(mx0, w[0] - 4, Math.min(1, u * 1.5)), y: lerp(st.playY, w[1], Math.min(1, u * 1.5)), pose: t < 5 ? 'block1' : 'sad1', jump: t < 4 ? 3 : 0 };
            var sp = spots[tgt];
            return { actors: [passer('shot4'), me, man(tgt, t < 6 ? 'up' : 'stand'), man(1 - tgt, 'stand')], ball: { x: lerp(px + 6, sp.x - 6, u), y: lerp(st.playY - 30, sp.y - 30, u) - Math.sin(u * Math.PI) * 10, spin: t }, loud: 2, focus: (px + sp.x) / 2 };
          }, cues: { 0: 'slap' } },
          function(){ return CLIPS.result(st, true, function(){ return [passer('stand'), man(tgt, 'shot4'), man(1 - tgt, 'stand'), { who: 'me', x: w[0] - 4, y: w[1], pose: 'sad0' }]; }); },
        ], function(){ finish(false, callFor(false), w[0] - 4); });
      }
    });
  }

  st.whenDrawn(({ jumper: jumper, drive: drive, ft: ft, pass: pass, stop: stop, block: block, post: post, lob: lob, steal: steal })[M.act]);

  return { stop: function(){ timersD.forEach(clearTimeout); document.removeEventListener('keydown', onKey, true); document.removeEventListener('keyup', onKeyUp, true); ctl.stop(); st.stop(); }, press: function(lane){ ctl.press(lane); }, down: function(lane){ ctl.down(lane); }, up: function(){ ctl.up(); }, armed: function(){ return ctl.armed(); }, kind: function(){ return ctl.kind(); }, stage: st, variant: variant, touchOf: touchOf };
}

// ─── the ceremonies ──────────────────────────────────────────────────────────

/* The moments a career is remembered for, played rather than told: the walk
   across a draft stage and the handshake, the All-Star intro under one light,
   the podium, ring night with a banner going up, a number going to the
   rafters, the Hall. Each is a list of clips against a stage, and c is the
   scene's context (the player, his colours, the year, the commissioner).

   The commissioner is drawn because he is invented: career.js makes him up
   with the rest of the career's people, and so are the teammates who join a
   title celebration. Nobody real is drawn. */
function suitOf(who, dress){ var o = {}; for (var k in who) o[k] = who[k]; o.dress = dress; return o; }
function walkTo(st, who, x0, x1, len, extra){
  return { len: len, at: function(t){
    var a = { who: who, x: lerp(x0, x1, t / (len - 1)), y: st.floorY, pose: cyc('walk', t, 2), flip: x1 < x0 };
    return { actors: [a].concat(extra ? extra(t) : []) };
  }, cues: { 2: 'squeak' } };
}
function mates(c, n){
  var out = [];
  for (var i = 0; i < n; i++) out.push({ look: B.lookFor('team:' + (c.nick || '') + ':' + (c.year || '') + ':' + i), c1: c.c1, c2: c.c2, num: String((B.hash('n:' + i + (c.nick || '')) % 40) + 1), age: 25 + i });
  return out;
}
var CEREMONY = {
  jersey: function(st, c){
    var me = suitOf(st.opts.me, 'suit'), cap = suitOf(st.opts.me, 'cap'), cx = st.cx != null ? st.cx : Math.round(st.cw / 2);
    /* the commissioner is the man who read the pick at the podium a beat
       before (c.com, from scenes.js): the same face and the same suit */
    var com = c.com && c.com.look ? { look: c.com.look, c1: c.com.c1, c2: c.com.c2, num: '', dress: 'suit' } : { look: B.lookFor('commish:' + (c.commish || '')), c1: '#1b2238', c2: '#c9ccd6', num: '', age: 58, dress: 'suit' };
    var comA = function(pose){ return { who: com, x: cx + 16, y: st.floorY, pose: pose || 'suit' }; };
    st.l3(c.name, c.pick ? 'Pick ' + c.pick + ' · ' + (c.teamName || '') : (c.teamName || ''));
    return [
      walkTo(st, me, -26, cx - 16, 16, function(){ return [comA()]; }),
      { len: 10, at: function(t){ return { actors: [{ who: me, x: cx - 16, y: st.floorY, pose: 'shake' + (Math.floor(t / 2) % 3), flip: true }, { who: com, x: cx + 16, y: st.floorY, pose: 'shake' + (Math.floor(t / 2) % 3) }], flash: true }; }, cues: { 0: 'flash', 4: 'flash' } },
      { len: 22, key: 21, at: function(t){ return { actors: [{ who: cap, x: cx - 16, y: st.floorY, pose: 'cheer1' }, comA()], props: [{ kind: 'jersey', x: cx - 16, y: st.floorY - 82 - (t < 4 ? 4 - t : 0), c1: c.c1, c2: c.c2, text: c.num }], flash: true, loud: 2 }; }, cues: { 0: 'chime', 3: 'flash', 9: 'flash' } },
    ];
  },
  allstar: function(st, c){
    var cx = Math.round(st.cw / 2), me = st.opts.me;
    st.l3(c.name, 'All-Star · #' + c.num);
    return [
      walkTo(st, me, st.cw + 26, cx, 18, null),
      { len: 22, key: 14, at: function(t){ return { actors: [{ who: me, x: cx, y: st.floorY, pose: t < 12 ? 'wave' + (Math.floor(t / 2) % 3) : 'cheer1' }], spot: true, flash: t > 4, loud: 3 }; }, cues: { 0: 'organ', 12: 'roar' } },
    ].map(function(cl){ var at = cl.at; cl.at = function(t){ var s = at(t); s.spot = true; return s; }; return cl; });
  },
  award: function(st, c){
    var me = suitOf(st.opts.me, 'suit'), px = Math.round(st.cw / 2) + 18;
    st.l3(c.name, c.award || 'Most Valuable Player');
    var pod = { kind: 'podium', x: px, c1: c.c1, c2: c.c2 };
    return [
      { len: 18, at: function(t){ return { actors: [{ who: me, x: lerp(-26, px - 24, t / 17), y: st.floorY, pose: cyc('walk', t, 2) }], props: [pod] }; }, cues: { 2: 'squeak' } },
      { len: 24, key: 20, at: function(t){ return { actors: [{ who: me, x: px - 24, y: st.floorY, pose: t < 8 ? 'suit' : 'cheer0' }], props: [pod, { kind: 'trophy', x: px - 2, y: st.floorY - 40 - (t < 6 ? 6 - t : 0) }], flash: true, loud: 2 }; }, cues: { 0: 'chime', 8: 'flash', 14: 'flash' } },
    ];
  },
  ring: function(st, c){
    var me = st.opts.me, cx = Math.round(st.cw / 2), team = mates(c, 2);
    st.l3(c.name, 'Ring night · ' + (c.year - 1));
    var bx = Math.round(st.cw * 0.22);
    return [
      walkTo(st, me, -26, cx, 16, function(t){ return [{ who: team[0], x: cx - 30, y: st.floorY - 3, pose: 'stand', z: -1 }, { who: team[1], x: cx + 30, y: st.floorY - 3, pose: 'stand', z: -1 }]; }),
      { len: 30, key: 29, at: function(t){
        var by = Math.max(4, st.floorY - 40 - t * 4);
        return { actors: [{ who: me, x: cx, y: st.floorY, pose: t < 10 ? 'stand' : 'up' }, { who: team[0], x: cx - 30, y: st.floorY - 3, pose: t < 12 ? 'stand' : 'cheer1', z: -1 }, { who: team[1], x: cx + 30, y: st.floorY - 3, pose: t < 14 ? 'stand' : 'cheer0', z: -1 }],
          props: [{ kind: 'banner', x: bx, y: by, c1: c.c1, c2: c.c2, text: String(c.year - 1).slice(2) }, { kind: 'ring', x: cx, y: st.floorY - 66 + (t < 10 ? 30 - t * 3 : 0) }], loud: 3, flash: true, confetti: t > 10 };
      }, cues: { 0: 'organ', 10: 'roar', 12: 'flash' } },
    ];
  },
  rafters: function(st, c){
    var me = suitOf(st.opts.me, 'suit'), cx = Math.round(st.cw / 2);
    st.l3(c.name, 'Number ' + c.num + ' · ' + (c.jerseyName || c.teamName || ''));
    return [
      { len: 34, key: 33, at: function(t){
        var by = Math.max(3, st.floorY - 52 - t * 3);
        return { actors: [{ who: me, x: cx + 22, y: st.floorY, pose: t < 10 ? 'suit' : 'wave' + (Math.floor(t / 2) % 3), dress: 'suit' }], props: [{ kind: 'banner', x: cx - 20, y: by, c1: c.jc1 || c.c1, c2: c.jc2 || c.c2, text: c.num }], loud: 3, flash: t > 8 };
      }, cues: { 0: 'organ', 8: 'roar' } },
    ];
  },
  hall: function(st, c){
    var me = suitOf(st.opts.me, 'suit'), px = Math.round(st.cw / 2) + 16;
    st.l3(c.name, 'Hall of Fame · ' + (c.from || '') + (c.to ? ' to ' + c.to : ''));
    var pod = { kind: 'podium', x: px, c1: '#3a2a12', c2: '#e3a92f' };
    return [
      { len: 18, at: function(t){ return { actors: [{ who: me, x: lerp(-26, px - 24, t / 17), y: st.floorY, pose: cyc('walk', t, 2) }], props: [pod] }; }, cues: { 2: 'squeak' } },
      { len: 20, key: 12, at: function(t){ return { actors: [{ who: me, x: px - 24, y: st.floorY, pose: t < 12 ? 'wave' + (Math.floor(t / 2) % 3) : 'suit', dress: 'suit' }], props: [pod], flash: t < 10 }; }, cues: { 0: 'chime', 2: 'flash' } },
    ];
  },
  title: function(st, c){
    var me = st.opts.me, cx = Math.round(st.cw / 2), team = mates(c, 3);
    st.l3(c.name, (c.nick || 'Champions').toUpperCase() + ' · CHAMPIONS');
    var spots = [-34, 30, -14];
    return [{ len: 34, key: 14, at: function(t){
      var p = ['cheer1', 'cheer1', 'cheer0', 'cheer0', 'cheer3', 'cheer3', 'cheer1', 'cheer2'][Math.floor(t / 3) % 8];
      var acts = [{ who: me, x: cx, y: st.floorY, pose: t < 24 ? p : 'trophy', jump: t < 24 && Math.floor(t / 3) % 2 ? 4 : 0 }];
      team.forEach(function(m, i){ var run = Math.min(1, t / (8 + i * 3)); acts.push({ who: m, x: lerp(i % 2 ? st.cw + 24 : -24, cx + spots[i], run), y: st.floorY - 3 - i, pose: run < 1 ? cyc('walk', t, 1) : ['cheer1', 'cheer0', 'cheer3'][(Math.floor(t / 3) + i) % 3], jump: run >= 1 && (Math.floor(t / 3) + i) % 2 ? 3 : 0, flip: i % 2 === 1, z: -1 }); });
      return { actors: acts, loud: 3, flash: true, confetti: true };
    }, cues: { 0: 'buzzer', 2: 'roar' } }];
  },
  debut: function(st, c){
    var me = st.opts.me, cx = Math.round(st.cw / 2);
    st.l3(c.name, 'Number ' + c.num + ' · ' + (c.teamName || ''));
    return [{ len: 24, key: 20, at: function(t){
      var xx = Math.round(lerp(-24, cx, Math.min(1, t / 18))), a = { who: me, x: xx, y: st.floorY, pose: cyc('dribble', t, 2) };
      var hn = hand(a.pose, a, 'standard');
      return { actors: [a], ball: { x: hn[0] + 1, y: t % 4 < 2 ? hn[1] + 3 : st.floorY - 4, spin: t, floor: st.floorY }, loud: 2, flash: t > 10 };
    }, cues: { 3: 'bounce', 7: 'bounce', 11: 'bounce', 15: 'bounce' } }];
  },
};
/* Play a ceremony on a host. Returns { stop }. */
function ceremony(host, name, c, opts){
  var make = CEREMONY[name];
  if (!make) return null;
  var STAND = { draft: 0.585, hall: 0.73 };
  var st = stage(host, { room: opts.room || 'nba', hoop: false, c1: c.c1, c2: c.c2, me: opts.me, confetti: true, stand: STAND[opts.room], grid: opts.grid || null });
  var clips = make(st, c);
  st.run(clips, function(){ if (opts.done) opts.done(); });
  return { stop: st.stop, stage: st };
}

window.RTF_COURT = { API_VERSION: 2, paints: function(){ return PAINTS; }, holdTouch: holdTouch, launchTouch: launchTouch, launchLines: launchLines, laneTouch: laneTouch, laneWindow: laneWindow, HOLD_C: HOLD_C, stage: stage, moment: moment, ceremony: ceremony, CEREMONY: CEREMONY, CLIPS: CLIPS, MOMENTS: MOMENTS, VARIANTS: VARIANTS, CLUTCH_KIND: CLUTCH_KIND, touchOf: touchOf, reactTouch: reactTouch, zoneFor: zoneFor };
})();
