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
 * BEHIND THE MAN YOU PLAY (the owner's call, 2026-12-24). The camera stands
 * behind him and over his head and looks up the floor at the basket he is
 * going at (court3p.js), so you see his back, the man between him and the rim,
 * the others spread out ahead and the building behind the glass. It goes where
 * he goes, turns to keep the rim in front of him, comes in over his shoulder
 * while a shot is held and holds there until the ball is down. A make is shown
 * again from the side, the way a broadcast would. The men are the retro sprite
 * set (courtman.js). On defense it stands the same way, behind the ball, so
 * the rim is always up the screen and you are the man in front of it.
 *
 * THE STICK IS THE SCREEN'S. Up is up the floor as the camera sees it, which
 * is at the rim: from the wing it runs him at the basket and not at the
 * baseline. Straight on it is what it always was. A dribble move still reads
 * the thumb itself (sideways, forward, at rest), so the moves are the moves.
 *
 * ONLY THE INVENTED HAVE FACES. You, and an invented teammate, are drawn as
 * yourselves. Anybody on a real roster, and every defender, is the faceless
 * rig in his club's kit.
 *
 * THE PAD (the owner's call, 2026-12-24: "a ton more detail and better gameplay
 * mechanics"). The moves are one disc by the right thumb: flick it, or tap the
 * word. A side is a crossover (a drop step for a big), up a spin, down a step
 * back, the middle a hesitation (a fake). Which one to use is what the man on
 * you is doing, and a mark over his head says it (stanceOf): an arrow the way he
 * leans, ! when his hand is out, up when he backs off, down when he pushes. Pass
 * flicks up for a lob and down for a bounce, and asks for the ball back once it
 * is gone. Screen calls the big up, on the side the stick is on. Tapping the
 * stick twice and holding is Sprint, so the other thumb is free. ? is the guide:
 * it stops the play, and nothing opens it but a press. On a keyboard: Q cross, F
 * spin, C hesitate, R step back, J pass, K lob, L bounce, X screen, H the guide.
 *
 * ON DEFENSE THERE IS A READ ON EVERY CARD (round two, 2026-12-26). A screen set
 * on you shows the two ways round it on the floor, and your feet pick. The
 * passer steps before a real pass. The runner looks back, and an arrow says
 * which side he is going. No new button: it is the stick, Contest and Steal.
 *
 * THE CAMERA LEADS THE DRIBBLE (lead, carry). It steps sideways so you are carried
 * on the near side of the way you are going, with more floor ahead of you than
 * behind. It is a step sideways and nothing else, so nobody changes size, and on defense it does nothing.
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
 * FOR ANOTHER PAGE THAT PLAYS ON THIS FLOOR. It loads, in order: util.js,
 * baller.js, sound.js (or no sound), possession.js, courtman.js, court3p.js,
 * then this. play()'s options, past the ones a card needs:
 *   word     what the bar says between the clubs and the clock
 *   hide     ['shoot', 'pass']: a button that is not a choice (its key too)
 *   panel    false: no result panel. ended(res) is called when it would go up,
 *            and the picture stays until stop()
 *   boards   the words on the boards behind the basket
 *   frame    who has to be in the picture from the start (live.frame)
 *   smart    true: the camera opens up for a wide open man by itself. A career's
 *            possession does. A page that asks the player to find him must not.
 * and on what it hands back: word(t), hide(list), frame(list or null), still()
 * (a canvas of the last picture, sized like the live one) and look().
 *
 * window.RTF_POSS_UI: API_VERSION, ok(), play(host, o), warm(o), practice(kind),
 * live() (for the checks: the state on screen), PRACTICE.
 */
(function(){
'use strict';
var B = window.RTF_BALLER, P = window.RTF_POSSESSION, CM = window.RTF_COURTMAN, W3 = window.RTF_3P;
if (!B || !P || !CM || !W3 || typeof document === 'undefined') return;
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
'.ps-bug .op{border-left:2px solid #05070d;}.ps-bug .cx{color:#cdd6f4;font-size:10px;}',
'.ps-tag{flex:none;margin-top:9px;max-width:min(92vw,560px);padding:5px 9px;box-sizing:border-box;font-size:10px;line-height:1.5;color:#cdd6f4;text-align:center;background:rgba(5,7,13,.78);transition:opacity .4s;}',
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
'.ps-call{position:absolute;left:0;right:0;bottom:calc(26px + env(safe-area-inset-bottom,0px));z-index:4;padding:9px 12px;text-align:center;pointer-events:none;font-family:var(--display,Impact);font-size:clamp(22px,7vw,44px);letter-spacing:.03em;text-transform:uppercase;color:#fff;text-shadow:2px 2px 0 #05070d;background:linear-gradient(90deg,rgba(5,7,13,0),rgba(5,7,13,.8) 18%,rgba(5,7,13,.8) 82%,rgba(5,7,13,0));}',
'.ps-call:empty{display:none;}','.ps[data-ph="ready"] .ps-call{bottom:auto;top:calc(104px + env(safe-area-inset-top,0px));}',
'.ps-call.g{color:#ffd166;}.ps-call.b{color:#ff8a7a;}',
'@media (prefers-reduced-motion:no-preference){.ps-call{animation:psCall .3s cubic-bezier(.2,.8,.2,1) both;}}',
'@keyframes psCall{0%{transform:translateX(-12%);opacity:0}100%{transform:none;opacity:1}}',
/* what just happened is said over the stands: he stands where it used to be */
'.ps-fbk{position:absolute;left:50%;top:calc(104px + env(safe-area-inset-top,0px));z-index:4;transform:translateX(-50%);padding:7px 10px;background:rgba(5,7,13,.85);box-shadow:0 0 0 2px #05070d;white-space:pre;text-align:center;line-height:1.5;font-family:var(--pixel,"Press Start 2P",monospace);font-size:12px;text-transform:uppercase;pointer-events:none;}',
'.ps-fbk[hidden]{display:none;}',
'.ps-fbk.p{color:#ffd166;box-shadow:0 0 0 2px #ffd166;}.ps-fbk.g{color:#8ff0c2;}.ps-fbk.b{color:#ff8a7a;}',
/* the release: the word comes up off the shooter, not out of a box */
'.ps-fbk.rise{white-space:pre;line-height:1.5;text-align:center;transform:translate(-50%,-100%);}',
'@media (prefers-reduced-motion:no-preference){.ps-fbk.rise{animation:psRise .9s cubic-bezier(.2,.8,.2,1) both;}}',
'@keyframes psRise{0%{transform:translate(-50%,-70%);opacity:0}12%{opacity:1}80%{opacity:1}100%{transform:translate(-50%,-100%) translateY(-36px);opacity:0}}',
'.ps-pad{position:absolute;left:0;right:0;bottom:0;z-index:5;height:var(--padh,190px);}',
'.ps-pad[hidden]{display:none;}',
'.ps-zone{position:absolute;left:0;bottom:0;top:0;width:44%;touch-action:none;}',
'.ps-base{position:absolute;width:112px;height:112px;margin:-56px 0 0 -56px;border-radius:50%;background:rgba(11,14,26,.55);box-shadow:inset 0 0 0 3px rgba(205,214,244,.28);pointer-events:none;}',
'.ps-knob{position:absolute;left:50%;top:50%;width:50px;height:50px;margin:-25px 0 0 -25px;border-radius:50%;background:#cdd6f4;box-shadow:inset 0 -4px 0 0 #7f8bb3,0 0 0 3px #05070d;}',
'.ps-zone.on .ps-base{background:rgba(11,14,26,.7);box-shadow:inset 0 0 0 3px rgba(255,209,102,.6);}',
'.ps-btns{position:absolute;right:0;bottom:0;top:0;width:48%;pointer-events:none;}',
'.ps-b{position:absolute;pointer-events:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;border:0;border-radius:50%;color:#05070d;font-family:var(--pixel,"Press Start 2P",monospace);font-size:10px;text-transform:uppercase;touch-action:none;-webkit-tap-highlight-color:transparent;box-shadow:inset 0 -5px 0 0 rgba(0,0,0,.28),0 0 0 3px #05070d;}',
'.ps-b small{font-size:8px;opacity:.7;}',
'.ps-b.dn{transform:translateY(2px);box-shadow:inset 0 -2px 0 0 rgba(0,0,0,.28),0 0 0 3px #05070d;}',
'.ps-b.off{opacity:.45;}',
'.ps-shoot{right:max(14px,env(safe-area-inset-right,0px));bottom:calc(20px + env(safe-area-inset-bottom,0px));width:88px;height:88px;background:#ffd166;font-size:10px;}',
'.ps-pass{right:118px;bottom:calc(30px + env(safe-area-inset-bottom,0px));width:66px;height:66px;background:#8ff0c2;}',
'.ps-mv{width:60px;height:60px;background:#cdd6f4;font-size:9px;line-height:1.25;text-align:center;}',
'.ps-mv span{position:relative;z-index:1;}',
'.ps-mv0{right:120px;bottom:calc(112px + env(safe-area-inset-bottom,0px));}',
'.ps-mv1{right:34px;bottom:calc(124px + env(safe-area-inset-bottom,0px));}',
'.ps-mv2{right:192px;bottom:calc(46px + env(safe-area-inset-bottom,0px));width:52px;height:52px;background:#ff9f6b;font-size:8px;}',
/* the cooldown: the face fills back up as the move comes back */
'.ps-mv:before{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(rgba(5,7,13,.62) calc(var(--cd,0) * 360deg),transparent 0);pointer-events:none;}',
'.ps-mv.cd{color:rgba(5,7,13,.55);}',
/* THE PAD: one disc, five words on it. Flick it or tap one. */
'.ps-disc{position:absolute;pointer-events:auto;right:104px;bottom:calc(6px + env(safe-area-inset-bottom,0px));width:130px;height:130px;border-radius:50%;background:rgba(11,14,26,.62);box-shadow:inset 0 0 0 3px rgba(205,214,244,.3);touch-action:none;-webkit-tap-highlight-color:transparent;}',
'.ps-disc .ps-seg{right:auto;bottom:auto;width:46px;height:40px;border-radius:12px;font-size:8px;gap:2px;padding:0;box-shadow:inset 0 -3px 0 0 rgba(0,0,0,.28),0 0 0 2px #05070d;}',
'.ps-disc .ps-seg:before{border-radius:12px;}','.ps-disc .ps-seg.dn{background:#ffd166;}',
'.ps-disc .ps-seg.sg-left{left:0;top:45px;}.ps-disc .ps-seg.sg-right{right:0;top:45px;}.ps-disc .ps-seg.sg-up{left:42px;top:1px;}.ps-disc .ps-seg.sg-down{left:42px;bottom:1px;}.ps-disc .ps-seg.sg-mid{left:48px;top:46px;width:34px;height:38px;}',
'.ps-seg i{position:relative;z-index:1;width:0;height:0;border:4px solid transparent;}.sg-left i{border-right-color:currentColor;border-left:0;}.sg-right i{border-left-color:currentColor;border-right:0;}.sg-up i{border-bottom-color:currentColor;border-top:0;}.sg-down i{border-top-color:currentColor;border-bottom:0;order:3;}.sg-mid i{display:none;}',
'.ps.rich .ps-zone{width:40%;}.ps.rich .ps-btns{width:62%;}',
'.ps.rich .ps-shoot{right:max(10px,env(safe-area-inset-right,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));width:86px;height:86px;}',
/* Pass is three passes: up over the top, the middle straight, down off the floor */
'.ps.rich .ps-pass{right:20px;bottom:calc(110px + env(safe-area-inset-bottom,0px));width:66px;height:84px;border-radius:18px;gap:0;overflow:hidden;padding:0;}',
'.ps-pass em{font-style:normal;flex:1;display:flex;width:100%;align-items:center;justify-content:center;gap:3px;font-size:8px;}.ps-pass em.on{background:rgba(5,7,13,.22);}.ps-pass em.mid{font-size:10px;flex:1.2;box-shadow:inset 0 2px 0 0 rgba(5,7,13,.25),inset 0 -2px 0 0 rgba(5,7,13,.25);}',
'.ps.rich .ps-mv2{right:96px;bottom:calc(141px + env(safe-area-inset-bottom,0px));}',
'.ps-call-scr{right:156px;bottom:calc(144px + env(safe-area-inset-bottom,0px));width:60px;height:46px;border-radius:14px;background:#b9a7ff;font-size:8px;}','.ps-call-scr.gone{visibility:hidden;}',
/* the stick says it can do more than move */
'.ps-base b{position:absolute;left:0;right:0;top:100%;margin-top:5px;text-align:center;font:400 8px/1.3 var(--pixel,"Press Start 2P",monospace);color:#cdd6f4;opacity:.75;text-transform:uppercase;text-shadow:1px 1px 0 #05070d;}','.ps-zone.fast .ps-base{box-shadow:inset 0 0 0 3px #ff9f6b;}','.ps-zone.on .ps-base b{opacity:0;}',
'.ps.desk.rich .ps-zone{width:44%;}.ps.desk.rich .ps-btns{width:420px;}','.ps.desk .ps-disc{right:112px;bottom:8px;width:150px;height:146px;}','.ps.desk .ps-disc .ps-seg{width:56px;height:44px;right:auto;bottom:auto;}','.ps.desk .ps-disc .ps-seg.sg-left,.ps.desk .ps-disc .ps-seg.sg-right{top:51px;}','.ps.desk .ps-disc .ps-seg.sg-right{right:0;}','.ps.desk .ps-disc .ps-seg.sg-up,.ps.desk .ps-disc .ps-seg.sg-down{left:47px;}','.ps.desk .ps-disc .ps-seg.sg-down{bottom:1px;}','.ps.desk .ps-base b{display:none;}','.ps.desk .ps-disc .ps-seg.sg-mid{left:57px;top:51px;width:36px;height:44px;}','.ps.desk .ps-disc .ps-k{position:relative;z-index:1;font-size:9px;opacity:1;}','.ps.desk .ps-disc i{display:none;}',
'.ps.desk.rich .ps-shoot{width:82px;height:82px;right:16px;bottom:14px;}','.ps.desk.rich .ps-pass{right:14px;bottom:106px;width:86px;height:84px;}','.ps.desk .ps-pass em .ps-k{font-size:9px;opacity:.85;}','.ps.desk.rich .ps-mv2{right:276px;bottom:14px;width:60px;height:60px;}','.ps.desk .ps-call-scr{right:272px;bottom:88px;width:68px;height:50px;}',
/* the guide: behind a button, always */
'.ps-q{position:absolute;right:max(8px,env(safe-area-inset-right,0px));top:calc(8px + env(safe-area-inset-top,0px));z-index:5;width:40px;height:40px;border:0;border-radius:50%;background:rgba(11,14,26,.8);box-shadow:inset 0 0 0 2px rgba(205,214,244,.4);color:#cdd6f4;font:400 13px/1 var(--pixel,"Press Start 2P",monospace);}',
'.ps[data-ph="result"] .ps-q,.ps[data-ph="end"] .ps-q,.ps[data-ph="replay"] .ps-q{display:none;}',
'.ps-guide{position:absolute;inset:0;z-index:9;display:flex;align-items:center;justify-content:center;background:rgba(5,7,13,.8);padding:14px;box-sizing:border-box;touch-action:pan-y;}','.ps-guide[hidden]{display:none;}',
'.ps-guide>div{width:min(560px,100%);max-height:100%;overflow:auto;box-sizing:border-box;padding:16px;background:#111629;box-shadow:0 0 0 2px #05070d,0 0 0 4px #ffd166;}',
'.ps-guide h3{margin:0 0 10px;font:400 13px/1.4 var(--pixel,"Press Start 2P",monospace);color:#ffd166;text-transform:uppercase;}','.ps-guide dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:7px 12px;font-size:14px;line-height:1.35;}','.ps-guide dt{font-weight:800;color:#fff;}','.ps-guide dt u{display:block;text-decoration:none;font-weight:600;font-size:12px;color:#8ff0c2;}','.ps-guide dd{margin:0;color:rgba(255,255,255,.82);}',
'.ps-guide button{margin-top:14px;width:100%;min-height:48px;border:0;font-weight:800;font-size:15px;background:#ffd166;color:#05070d;}',
'.ps-keys{position:absolute;left:50%;bottom:calc(10px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);font-family:var(--pixel,"Press Start 2P",monospace);font-size:8px;line-height:1.6;color:#cdd6f4;padding:4px 9px;background:rgba(5,7,13,.72);text-align:center;white-space:nowrap;pointer-events:none;}',
'.ps.desk .ps-b{width:62px;height:62px;}',
'.ps.desk .ps-shoot{width:74px;height:74px;bottom:18px;}',
'.ps.desk .ps-pass{right:100px;bottom:22px;}',
'.ps.desk .ps-mv{width:58px;height:58px;}',
'.ps.desk .ps-mv0{right:104px;bottom:96px;}','.ps.desk .ps-mv1{right:28px;bottom:102px;}','.ps.desk .ps-mv2{right:176px;bottom:26px;width:54px;height:54px;}',
'@media (min-width:1200px){.ps-keys{font-size:10px;}}',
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

// ─── the picture's shape ────────────────────────────────────────────────────

var PAD_PHONE = 196, PAD_DESK = 112, HUD = 50;
function isDesk(w){ return w >= 760 && !(window.matchMedia && window.matchMedia('(pointer:coarse)').matches); }
/* THE PICTURE. Its pixel (a cell) is a whole number of the screen's, about
   one and a third CSS pixels on a phone and two on a desk (court3p.js, cellOf). The man you play
   stands on the row over the controls and is about a third of what the bar and
   the controls leave. dw, dh, top and bot are the screen's own pixels. */
function layout(w, h, dpr){
  var desk = isDesk(w), pad = desk ? PAD_DESK : PAD_PHONE, cell = W3.cellOf(desk, dpr);
  var dw = Math.max(1, Math.round(w * dpr)), dh = Math.max(1, Math.round(h * dpr)), top = Math.round((HUD + 4) * dpr), bot = dh - Math.round(pad * dpr);
  var tall = clamp((bot - top) / dpr * (desk ? 0.4 : 0.345), 60, 300) * dpr / cell;
  return { dw: dw, dh: dh, dpr: dpr, desk: desk, pad: pad, top: top, bot: bot, cell: cell, w: Math.ceil(dw / cell), h: Math.ceil(dh / cell), man: tall, feet: (bot - 8 * dpr) / cell };
}
/* REDUCED MOTION GETS ONE SHOT THAT HOLDS STILL: from high behind half court,
   the whole of it in the picture, and the men drawn bigger than the floor. */
function stillCamera(L){
  var Y = 84, h = 44, f = Math.min(L.w * 0.48 / 25 * (Y - 22), (L.feet - L.top / L.cell - 6) / (h / (Y - 47) - (h - 13) / (Y - 4)));
  return { yaw: 0, x: 0, y: Y, h: h, f: f, cx: L.w / 2, hy: L.feet - f * h / (Y - 47), big: 1.5 };
}

// ─── the side court's camera (court.js) ─────────────────────────────────────

/* A camera: FAR feet from the point it looks at, up `pitch`, round `yaw`, and
   how tall heights are drawn. court.js plays some of its moments from the corner
   and hands this painter its own (L.cam). */
function cameraAt(pitch, yaw, far, at, tall){
  var p = pitch * Math.PI / 180, a = yaw * Math.PI / 180, sa = Math.sin(a), ca = Math.cos(a), sp = Math.sin(p), cp = Math.cos(p);
  return { C: [at.x + far * sa * cp, at.y + far * ca * cp, far * sp], r: [ca, -sa], u: [-sa * sp, -ca * sp, cp], f: [-sa * cp, -ca * cp, -sp], zk: tall / cp };
}
function project(L, x, y, z){
  var CAM = L.cam, qx = x - CAM.C[0], qy = y - CAM.C[1], qz = (z || 0) * CAM.zk - CAM.C[2];
  var D = qx * CAM.f[0] + qy * CAM.f[1] + qz * CAM.f[2], s = L.f0 / D;
  var v = qx * CAM.u[0] + qy * CAM.u[1] + qz * CAM.u[2];
  return { x: L.ox + s * (qx * CAM.r[0] + qy * CAM.r[1]), y: L.oy - s * v, s: s, D: D, k: (CAM.C[2] - (z || 0) * CAM.zk) / D };
}

// ─── the floor and the arena around it ──────────────────────────────────────

/* THE ARENA FROM THE SIDE, for court.js (the possession's own is court3p.js).
   Painted once a size, a cell at a time, into one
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
var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/* an integer hash for a cell, cheap enough for every cell of a screen */
function ih(a, b){ var h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; }
/* a light level banded into n steps, dithered between steps on the cell grid */
function band(v, n, cx, cy){ return Math.min(n, Math.floor(clamp(v, 0, 1) * n + BAYER[(cy & 3) * 4 + (cx & 3)] / 16)) / n; }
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
  var CAM = Ly.cam, corner = true, pm = Ly.people || 1, hb = HB * (Ly.boards || 1), hs = HS * (Ly.boards || 1), small = !!Ly.small, xb = Ly.wall || XB, xs = xb - XB + XS, thin = Ly.line || 0.17;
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
  /* the board at the floor's edge: u along it, z up it. */
  function board(u, z, named){
    if (z > HB - 0.25 || z < 0.15) return dark;
    var s = Math.floor(u / 24), lu = u - s * 24;
    /* no words from this corner: at this slant a letter is two or three pixels
       wide and reads as noise. The boards behind him are lettered (court3p.js). */
    if (named) {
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
  dstop: ['LOCKED UP!', 'NO GOOD!', 'GREAT D!'], dopen: ['NO GOOD!'], dscore: ['HE BURIES IT', 'HE GOT HIS SPOT'], dblock: ['PINNED!', 'GET THAT OUT!'], dlay: ['AND THE LAYUP'], dpick: ['PICKED OFF!', 'JUMPED IT!'],
  contact: ['THROUGH HIM!', 'STRONG FINISH!', 'HE COULD NOT STOP IT!'], euro: ['AROUND HIM!', 'SO SMOOTH!'], oop: ['THE LOB. YES!', 'UP TOP. THROWS IT IN!'],
  dbite: ['BACKDOOR'], dfoul: ['FOUL'], dlet: ['TWO FOR THEM'], ddouble: ['THE DOUBLE WORKS!'], dkick: ['THE OPEN MAN HITS'],
};
var MOVE_WORD = { cross: 'Crossover', spin: 'Spin move', hesi: 'Hesitation', stepback: 'Step back', drop: 'Drop step', fake: 'Pump fake' };
/* WHY IT DID NOT WORK, in the fewest words: the move against what he was doing */
var WRONG = { cross: { reach: 'His hand was out', lean: 'Into his lean' }, stepback: { reach: 'He came with you' }, spin: { back: 'He waited on it' }, hesi: { lean: 'He was already going' }, drop: { lean: 'Wrong shoulder', back: 'He gave ground' }, fake: { lean: 'He never looked' } };
var COVER_WORD = { drop: 'Their big drops back', under: 'He goes under it', show: 'Their big shows', chase: 'He fights over it', double: 'They send two' };
/* THE SCREEN ON YOU: how you went round it, and what he was after. It is said once
   you have gone, so the next one can be read: before that it is in how he carries
   the ball (carryOf) and nowhere in words. The owner's call, 2026-12-28, asked if
   the callout should tell you or you should have to work it out: "Work it out". */
var WAY = { over: ['Over it. He wanted the jumper', 'Over it. He wanted the rim'], under: ['Under it. He wanted the rim', 'Under it. He wanted the jumper'] };
/* the pass you went for: what you read, then where you were */
function laneWord(e){
  if (e.early) return { fake: 'Bit on the fake', cheat: 'He saw you leaning', guess: 'He never threw it' }[e.how];
  if (e.how2 === 'lob') return e.when === 'early' ? 'Too soon\nIt went over you' : e.when === 'late' ? 'Too late\nHe came down with it' : e.off > e.reach ? 'On time\nToo far off it' : 'You waited\nRight under it';
  return (e.sat ? 'Gone on his step' : e.react > 0.72 ? 'Read it' : e.react > 0.45 ? 'A beat late' : 'Too late') + '\n' + (e.off > e.reach ? 'Too far off it' : e.off > e.reach * 0.45 ? 'At full stretch' : 'Right in the lane');
}
/* and the shot you chased */
function chaseWord(e){
  if (!e.jumped) return 'You let him go';
  if (e.flew) return 'You bit\nYou flew by him';
  return { on: 'On time', early: 'Jumped early', late: 'Jumped late', none: 'Jumped early' }[e.when] + '\n' + (e.d > 4.4 ? e.fin === 'side' ? 'Wrong side of him' : 'Not close enough' : e.contest > 0.6 ? 'Right on it' : 'A hand up');
}
/* what took the most off the green, when something did (meterOf) */
var SHORT = [['legs', 'Tired legs'], ['hurry', 'Rushed'], ['feet', 'Off balance'], ['deep', 'Too deep']];
function shortWord(m){ var w = '', v = 0.87; SHORT.forEach(function(q){ if (m[q[0]] < v) { v = m[q[0]]; w = q[1]; } }); return w; }
/* how open the shot was, said with the release */
function lookWord(op){ return op > 0.6 ? 'Wide open' : op > 0 ? 'Open' : op > -0.6 ? 'Contested' : 'Smothered'; }
var CTX_WORD = { buzzer: 'TIED', clutch: 'TIED', post: 'DOWN 1', poster: 'RUNOUT', stop: 'UP 1', steal: 'DEFENSE', block: 'CHASE' };
var KEYS = { w: [0, 1], arrowup: [0, 1], s: [0, -1], arrowdown: [0, -1], a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0] };

/* EVERYONE'S KIT FOR ONE POSSESSION, the same for the play and for the warm-up
   while its card is read. They were worked out twice, and the warm-up dressed
   an offense for every card: on a defensive one it traced men nobody drew. */
function kitsOf(o){
  var me = o.me || {}, real = B.lookFor('rtf:mates');
  /* two kits that read alike on the floor: the road team wears white, as
     it does in the league (courtman.js, the same rule the one-press moments use) */
  o = CM.apart(o);
  var ours = { c1: o.c1, c2: o.c2, num: 0, faceless: true }, theirs = { c1: o.oc || '#3a4566', c2: o.oc2 || '#c9ccd6', num: 0, faceless: true };
  var mine = { c1: me.c1 || o.c1, c2: me.c2 || o.c2, num: me.num, age: me.age, cwear: me.cwear, hero: true };
  var K = { o: o, me: CM.kit(me.look, mine), def: CM.kit(B.lookFor('rtf:def'), theirs), real: CM.kit(real, ours), mates: [null], opts: { me: mine, def: theirs, mates: [] } };
  for (var mi = 0; mi < 4; mi++) {
    var md = (o.mates || [])[mi] || {}, sm = o.spec.mates[mi] || {}, plain = md.faceless || sm.real || !md.look, mo = plain ? ours : { c1: o.c1, c2: o.c2, num: md.num || 0 };
    K.mates.push(plain ? K.real : CM.kit(md.look, mo)); K.opts.mates.push(mo);
  }
  return K;
}
/* the building's colours: the floor's own club, and who sits where */
function roomOf(o){ return { c1: o.room1 || o.c1 || '#c8102e', c2: o.c2 || '#ffffff', mine: o.c1 || '#c8102e', theirs: o.oc || '#3a4566', small: !!o.small, boards: o.boards || '' }; }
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
  /* THE PAD and the rest of it are the possession's own. A page with its own play
     (st.driver) has its own buttons, and gets the plain ones. */
  var OWN = !st.driver, PADS = OWN && P.padOf ? P.padOf(st) : null, SCR = !!(PADS && st.screen);
  var PKEY = { cross: 'Q', drop: 'Q', stepback: 'R', fake: 'R', spin: 'F', hesi: 'C' };
  var disc = !PADS ? '' : '<div class="ps-disc" role="group" aria-label="Moves. Flick or tap">' + ['up', 'left', 'mid', 'right', 'down'].map(function(d){ var id = PADS[d]; if (!id) return ''; var n = MV[0].id === id && d === 'right' ? ' ps-mv0' : MV[1] && MV[1].id === id ? ' ps-mv1' : ''; return '<button type="button" class="ps-b ps-mv ps-seg sg-' + d + n + '" data-mv="' + id + '" data-dir="' + d + '" aria-label="' + esc(P.MOVE_NAME[id]) + (d === 'left' || d === 'right' ? ' ' + d : '') + '"><i></i><span>' + esc(P.MOVE_NAME[id]) + '</span><small class="ps-k">' + PKEY[id] + '</small></button>'; }).join('') + '</div>';
  var passIn = !PADS ? PASS_WORD + '<small class="ps-k">J</small>' : [['up', 'lob', 'K'], ['mid', 'chest', 'J'], ['down', 'bounce', 'L']].map(function(q){ return '<em class="' + q[0] + '" data-dir="' + q[0] + '">' + P.PASSES[q[1]].label + '<small class="ps-k">' + q[2] + '</small></em>'; }).join('');
  var root = document.createElement('div');
  root.className = 'ps sc-court' + (PADS ? ' rich' : '');
  root.setAttribute('data-kind', kind);
  root.style.setProperty('--c1', o.c1 || '#c8102e'); root.style.setProperty('--oc', o.oc || '#3a4566');
  root.style.setProperty('--ink1', B.inkOn(o.c1 || '#c8102e')); root.style.setProperty('--ink2', B.inkOn(o.oc || '#3a4566'));
  root.style.setProperty('--oc2', o.c2 || '#f0782d');
  root.innerHTML = '<canvas class="ps-cv" aria-hidden="true"></canvas>'
    + '<div class="ps-hud"><div class="ps-bug"><span class="tm' + (DEFM ? '' : ' has') + '">' + esc(o.home || 'YOU') + '</span><span class="op' + (DEFM ? ' has' : '') + '">' + esc(o.away || 'OPP') + '</span><span class="cx">' + esc(o.word != null ? o.word : CTX_WORD[kind] || '') + '</span><span class="ps-clk"><b>0.0</b></span></div>'
    + '<div class="ps-tag">' + esc(o.tag || '') + '</div></div><div class="ps-rep" aria-hidden="true"><i></i><i></i><b>Replay</b></div>'
    + '<div class="ps-call" aria-live="polite"></div><div class="ps-fbk" hidden></div>'
    + '<div class="ps-pad"><div class="ps-zone" aria-label="Move"><div class="ps-base"><i class="ps-knob"></i>' + (OWN ? '<b>Tap twice: sprint</b>' : '') + '</div></div>'
    + '<div class="ps-btns">' + disc + (SCR ? '<button type="button" class="ps-b ps-call-scr" aria-label="Call for a screen">Screen<small class="ps-k">X</small></button>' : '') + MV.map(function(m, i){ return PADS && m.id !== 'burst' ? '' : '<button type="button" class="ps-b ps-mv ps-mv' + (DEFM && m.id === 'burst' ? 2 : i) + '" data-mv="' + m.id + '" aria-label="' + esc(m.label) + '"><span>' + esc(m.label) + '</span><small class="ps-k">' + MVKEY[i] + '</small></button>'; }).join('')
    + '<button type="button" class="ps-b ps-pass" aria-label="' + PASS_WORD + '"' + (DEFM && kind === 'block' ? ' hidden style="display:none"' : '') + '>' + passIn + '</button>'
    + '<button type="button" class="ps-b ps-shoot ct-go" aria-label="' + (DEFM ? SHOOT_WORD + ': press as he goes up' : 'Shoot: hold, let go in the green') + '">' + SHOOT_WORD + '<small class="ps-k">Space</small></button></div>'
    + '<div class="ps-keys"></div></div>'
    + (OWN ? '<button type="button" class="ps-q" aria-label="Controls">?</button><div class="ps-guide" hidden role="dialog" aria-label="Controls"><div></div></div>' : '')
    + '<div class="ps-end" hidden><div class="eye"></div><p></p><div class="row"><button type="button" class="ps-cont">Continue</button><button type="button" class="sec ps-again" hidden>Again</button></div></div>';
  host.appendChild(root);
  var $ = function(s){ return root.querySelector(s); };
  /* a button that is not a choice is not there, and neither is its key */
  var HID = {};
  function hide(l){ HID = {}; (l || []).forEach(function(k){ HID[k] = 1; }); $('.ps-shoot').style.display = HID.shoot ? 'none' : ''; $('.ps-pass').style.display = HID.pass || DEFM && kind === 'block' ? 'none' : ''; }
  hide(o.hide);
  var cv = $('.ps-cv');
  var clkEl = $('.ps-clk'), clkB = clkEl.querySelector('b'), callEl = $('.ps-call'), fbk = $('.ps-fbk');
  var tagEl = $('.ps-tag');
  var pad = $('.ps-pad'), zone = $('.ps-zone'), base = $('.ps-base'), knob = $('.ps-knob');
  var bShoot = $('.ps-shoot'), bPass = $('.ps-pass'), endEl = $('.ps-end');
  var bMv = [].slice.call(root.querySelectorAll('.ps-mv'));

  var Ly = null, W = null, dead = false, SLICES = 0, MADE0 = W3.made(), raf = 0, last = 0, acc = 0, slow = 1 / 60;
  /* A GREEN RELEASE PAYS OFF: pixel sparks off the rim and the rim gold for
     three frames when your green goes down, on the cell grid like the men.
     The word comes up off you either way (a green that rims out still says
     Green, never a make). Reduced motion gets the word only. */
  var FX = { green: false, spawned: 0, flashed: 0, flash: 0, word: '', wordAt: null, sparks: [] }, meAt = null, fdt = 1 / 60;
  var phase = 'ready', readyT = REDUCED ? 0.5 : 0.8, resT = 0, res = null, ans = null, out = null;
  var seedH = B.hash(String(spec.seed));
  var pick = function(list, k){ return list[(seedH + (k || 0)) % list.length]; };

  /* the kits, and the colours they settled (kitsOf) */
  var K5 = kitsOf(o), meKit = K5.me, defKit = K5.def, realMates = K5.real, mateKits = K5.mates;
  o = K5.o;
  /* the bug wears what they wear: a club in its road white is white on it too */
  root.style.setProperty('--oc', o.oc || '#3a4566'); root.style.setProperty('--ink2', B.inkOn(o.oc || '#3a4566'));
  /* each man's stride, and the way he faces (0 is up the floor at the rim, the
     camera's own angle, turning toward +x) */
  var anim = { off: [], def: [] };
  for (var a0 = 0; a0 < 5; a0++) { anim.off.push({ ph: a0 * 0.17, face: 0, hand: 1 }); anim.def.push({ ph: a0 * 0.23, face: Math.PI, hand: 1 }); }

  /* ── input ── */
  var IN = { stick: [0, 0], ptr: null, keys: {}, pass: 0, move: null, shoot: null, holding: false, holdT: 0, zone: 0.08, pos: 0, dribble: 0, sprint: false, sprintMin: 0, contest: false, steal: false, dir: 0, how: null, back: false, call: false, side: 0, M: null };
  /* HOW FAST THE CLOCK RUNS ON THE SCREEN: 1, slower for the beat a man goes
     down, 0 behind the guide */
  var BREAK = 0, HELD = false;
  var keyStick = function(){ var x = 0, y = 0; for (var k in IN.keys) if (IN.keys[k] && KEYS[k]) { x += KEYS[k][0]; y += KEYS[k][1]; } var m = hyp(x, y); return m ? [x / m, y / m] : null; };
  var thumb = function(){ return keyStick() || IN.stick; };
  /* THE THUMB, TURNED TO THE FLOOR: up the screen is the way the camera looks */
  var turned = function(s){ var c = Math.cos(CAM ? CAM.yaw : 0), n = Math.sin(CAM ? CAM.yaw : 0); return [s[0] * c + s[1] * n, s[1] * c - s[0] * n]; };
  var stickNow = function(){ return turned(thumb()); };
  /* where the stick sits when no thumb is on it */
  function restStick(){ var r = zone.getBoundingClientRect(); var bx = Math.min(r.width * 0.42, 96), by = r.height - Math.min(r.height * 0.45, 92); base.style.left = bx + 'px'; base.style.top = by + 'px'; knob.style.transform = ''; }
  function stickDown(e){
    if (phase !== 'play' && phase !== 'ready') return;
    if (IN.ptr != null) return;
    e.preventDefault();
    IN.ptr = e.pointerId;
    /* twice, and held: run */
    var tn = performance.now(); if (OWN && tn - (IN.upAt || -1e9) < 280) { IN.twice = true; zone.classList.add('fast'); sprintOn(); }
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
  function stickUp(e){ if (IN.ptr !== e.pointerId) return; IN.ptr = null; IN.upAt = performance.now(); if (IN.twice) { IN.twice = false; zone.classList.remove('fast'); sprintOff(); } IN.stick = [0, 0]; zone.classList.remove('on'); restStick(); }
  zone.addEventListener('pointerdown', stickDown);
  zone.addEventListener('pointermove', stickMove);
  zone.addEventListener('pointerup', stickUp);
  zone.addEventListener('pointercancel', stickUp);
  zone.addEventListener('lostpointercapture', stickUp);

  /* SHOOT: held and let go. The fill climbs while you hold and the touch is
     where it stopped, court.js's hold meter to the number. */
  var lastDown = -1e9;   // not 0: a click in the page's first 1.5s has no pointerdown before it and must still shoot
  function haveBall(){ return !DEFM && st.ball.at === 0 && !st.ball.fly && !st.end; }
  /* THE GREEN, as wide as this shot leaves it (possession.js meterOf), and it moves
     while you hold: a man closing out closes it */
  function meterNow(){ var m = IN.M = P.meterOf(st); return zoneFor(m.rate) * m.k; }
  function holdStart(){
    if (HID.shoot) return false;
    /* on defense the button is a press: you leave your feet now */
    if (DEFM) { if (phase === 'play') { IN.contest = true; SND().cue('squeak'); } return false; }
    if (phase !== 'play' || IN.holding || !haveBall()) return false;
    IN.holding = true; IN.shotN = (IN.shotN || 0) + 1; IN.holdT = 0; IN.pos = 0; JUMP = 0; IN.zone = meterNow(); IN.side = 0;
    bShoot.classList.add('dn');
    return true;
  }
  function holdRelease(){
    if (!IN.holding) return;
    IN.holding = false; bShoot.classList.remove('dn');
    if (phase !== 'play' || !haveBall()) return;
    IN.zone = meterNow();
    var q = Math.round(holdTouch(IN.pos, IN.zone) * 100) / 100, d = IN.pos - HOLD_C;
    var words = IN.pos >= 1 ? 'Held too long' : q >= 1 ? 'Green' : (q >= 0.4 ? 'Just ' : q < -0.5 ? 'Way ' : '') + (d < 0 ? 'early' : 'late'), why = shortWord(IN.M);
    /* the release and the look, together: what the shot was */
    var said = words.charAt(0).toUpperCase() + words.slice(1) + ' \u00b7 ' + (st.gather && st.gather.past ? 'Around him' : st.gather && st.gather.hit ? 'Through him' : lookWord(P.openOf(st, st.off[0]))) + (why ? '\n' + why : '');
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
  function target(how){
    if (!haveBall()) return 0;
    if (P.passTarget) return P.passTarget(st, stickNow());
    var bv = -9, best = 1;
    for (var k = 1; k < 5; k++) { var v = (P.openOf(st, st.off[k]) + 1) / 2 * (P.laneSafe ? P.laneSafe(st, k) : 1); if (v > bv) { bv = v; best = k; } }
    return best;
  }
  function doPass(how){
    if (HID.pass || HELD) return;
    if (DEFM) { if (phase === 'play' && kind !== 'block') IN.steal = true; return; }
    if (phase !== 'play') return;
    /* it is in somebody else's hands: ask for it back */
    /* (or on its way there: but not the second half of a nervous double tap) */
    if (OWN && (st.ball.at > 0 || st.ball.fly && st.ball.fly.to > 0 && st.ball.fly.t > 0.18)) { IN.back = true; return; }
    if (!haveBall() || (IN.holding && !OWN)) return;
    IN.pass = target(how); IN.how = how || null;
    /* on the way up he can still give it up */
    if (IN.holding) { IN.holding = false; IN.shootPtr = null; bShoot.classList.remove('dn'); }
  }
  /* A FLICK OR A TAP on one control: `go` is told which way, or which word was under
     the thumb. It answers as soon as it knows, and a tap that lingers is a tap. */
  function flicks(el, go, near){
    var f = null;
    var fire = function(d){ if (!f || f.done) return; f.done = true; clearTimeout(f.t); go(d); near.forEach(function(x){ x.classList.toggle(x.tagName === 'EM' ? 'on' : 'dn', x.getAttribute('data-dir') === d); }); setTimeout(function(){ near.forEach(function(x){ x.classList.remove('on', 'dn'); }); }, 160); };
    var under = function(e){ var q = e.target && e.target.closest ? e.target.closest('[data-dir]') : null; return q ? q.getAttribute('data-dir') : null; };
    el.addEventListener('pointerdown', function(e){
      e.preventDefault(); e.stopPropagation(); el._t = performance.now();
      f = { id: e.pointerId, x: e.clientX, y: e.clientY, on: under(e), done: false };
      try { el.setPointerCapture(e.pointerId); } catch (x) {}
      f.t = setTimeout(function(){ if (f && f.on) fire(f.on); }, 110);
    });
    el.addEventListener('pointermove', function(e){
      if (!f || f.done || e.pointerId !== f.id) return;
      var dx = e.clientX - f.x, dy = e.clientY - f.y;
      if (hyp(dx, dy) > 13) fire(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
    });
    el.addEventListener('pointerup', function(e){ if (f && e.pointerId === f.id) { fire(f.on || 'mid'); f = null; } });
    el.addEventListener('pointercancel', function(){ if (f) { clearTimeout(f.t); f = null; } });
    el.addEventListener('click', function(e){ e.stopPropagation(); if (performance.now() - (el._t || -1e9) < 1500) return; f = { done: false }; fire(under(e) || 'mid'); f = null; });
    el.addEventListener('contextmenu', function(e){ e.preventDefault(); });
  }
  if (PADS) flicks(bPass, function(d){ doPass(d === 'up' ? 'lob' : d === 'down' ? 'bounce' : null); }, [].slice.call(bPass.querySelectorAll('em')));
  else bPass.addEventListener('pointerdown', function(e){ e.preventDefault(); e.stopPropagation(); bPass.classList.add('dn'); bPass._t = performance.now(); doPass(); });
  bPass.addEventListener('pointerup', function(){ bPass.classList.remove('dn'); });
  bPass.addEventListener('pointercancel', function(){ bPass.classList.remove('dn'); });
  if (!PADS) bPass.addEventListener('click', function(e){ e.stopPropagation(); if (performance.now() - (bPass._t || 0) < 1500) return; doPass(); });

  /* THE MOVES: a tap is the move. Each button darkens as it cools down and
     fills back up as it comes back (st.cool). */
  var cdMax = {};
  /* SPRINT is held: down is on, up is off, and a tap is a few quick steps */
  function doMove(id, dir){
    if (phase !== 'play' || HELD || !id) return;
    if (IN.holding) {
      /* the ball is up: at the rim a side is the long step around him, and a big can
         bring it back down for a fake */
      if (OWN && !DEFM && st.gather) IN.side = dir || IN.side;
      else if (OWN && id === 'fake') { IN.holding = false; IN.shootPtr = null; bShoot.classList.remove('dn'); IN.move = id; }
      return;
    }
    IN.dir = dir || 0; if (DEFM && id !== 'burst') { IN.move = id; return; } if (id === 'burst') { IN.sprintMin = Math.max(IN.sprintMin, 40); return; } IN.move = id; }
  function sprintOn(){ if (phase !== 'play') return; IN.sprint = true; IN.sprintMin = Math.max(IN.sprintMin, 12); }
  function sprintOff(){ IN.sprint = false; }
  if (PADS) flicks($('.ps-disc'), function(d){ var id = PADS[d]; if (id) doMove(id, d === 'left' ? -1 : d === 'right' ? 1 : 0); }, bMv.filter(function(b){ return b.hasAttribute('data-dir'); }));
  var bScr = $('.ps-call-scr');
  function doCall(){ if (phase === 'play' && !HELD && SCR) IN.call = true; }
  if (bScr) { bScr.addEventListener('pointerdown', function(e){ e.preventDefault(); e.stopPropagation(); bScr._t = performance.now(); doCall(); }); bScr.addEventListener('click', function(e){ e.stopPropagation(); if (performance.now() - (bScr._t || -1e9) < 1500) return; doCall(); }); }
  bMv.forEach(function(bt){
    var id = bt.getAttribute('data-mv');
    if (bt.hasAttribute('data-dir')) return;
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
    if (phase === 'end') { if ((k === 'enter' || k === ' ') && !e.repeat && o.panel !== false) { e.preventDefault(); e.stopPropagation(); finish(); } return; }
    if (KEYS[k] && !HELD) { IN.keys[k] = true; e.preventDefault(); e.stopPropagation(); return; }
    if (k === ' ' || k === 'spacebar') { e.preventDefault(); e.stopPropagation(); if (!e.repeat && !HELD) holdStart(); return; }
    if (OWN && (k === 'h' || k === '?')) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) guide(!HELD); return; }
    if (HELD) { if (k === 'escape' || k === 'enter') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) guide(false); } return; }
    if (k === 'j' || k === 'e') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) doPass(); return; }
    if (PADS && (k === 'k' || k === 'l')) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) doPass(k === 'k' ? 'lob' : 'bounce'); return; }
    if (PADS && (k === 'f' || k === 'c')) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) doMove(k === 'f' ? PADS.up : PADS.mid); return; }
    if (SCR && k === 'x') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) doCall(); return; }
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
  function blurAll(){ if (IN.holding) { IN.holding = false; IN.shootPtr = null; bShoot.classList.remove('dn'); } blur(); }
  function blur(){ IN.keys = {}; IN.stick = [0, 0]; IN.ptr = null; zone.classList.remove('on'); restStick(); holdRelease(); moveUp(); sprintOff(); IN.twice = false; zone.classList.remove('fast'); }
  window.addEventListener('keydown', keyDown, true);
  window.addEventListener('keyup', keyUp, true);
  window.addEventListener('blur', blur);
  document.addEventListener('visibilitychange', vis);
  /* THE GUIDE: the ? stops the play and says what everything does. Every line is
     read off the simulation's own tables. Nothing opens it but a press. */
  var qEl = $('.ps-q'), gEl = $('.ps-guide');
  function guide(on){
    if (!gEl || (on && phase !== 'play' && phase !== 'ready')) return;
    if (on) { blurAll(); gEl.firstChild.innerHTML = guideHtml(); gEl.querySelector('button').addEventListener('click', function(e){ e.stopPropagation(); guide(false); }); }
    HELD = on; gEl.hidden = !on;
    if (on) gEl.querySelector('button').focus({ preventScroll: true });
  }
  var SEES = { lean: 'he leans. Go the other way', reach: 'he reaches', back: 'he backs up', set: 'he sits in his stance', push: 'he pushes back' };
  function guideHtml(){
    var d = !!(Ly && Ly.desk), R = [], row = function(n, how, what){ R.push('<dt>' + esc(n) + '<u>' + esc(how) + '</u></dt><dd>' + esc(what) + '</dd>'); };
    row('Move', d ? 'WASD or arrows' : 'Left thumb', 'Up is at the rim.');
    row('Sprint', d ? 'Hold Shift' : 'Tap the stick twice and hold', 'It runs out. Tired legs shrink the green.');
    if (DEFM) {
      row(SHOOT_WORD, d ? 'Space' : SHOOT_WORD, kind === 'block' ? 'Leave your feet as he goes up. Not when he stops short.' : 'Jump as he lets it go. Not on the fake.');
      if (kind === 'stop') { row('Screens', d ? 'Your feet' : 'Your stick', 'Go in front of it to take away the jumper. Go behind it to take away the rim. Stay put and you switch.'); row('What he wants', 'Watch his body', 'Standing tall with a slow, high dribble? The jumper. Down low with a shoulder dropped? The rim.'); row('Box out', d ? 'Space again' : 'Same button', 'The shot is up. Get a body on somebody.'); row('Double', d ? 'Q' : 'Double', 'A teammate comes. Somebody is left open.'); }
      if (kind === 'steal') row('The lane', 'On the floor', 'Green, you can reach it. Red, he sees you. Back up.');
      if (kind === 'block') row('The arrow', 'Over his head', 'The side he is going to finish on. Two bars, he stops.');
      if (kind === 'block') row('His ring', 'On the floor', 'Green, he is in reach. Orange, get closer.');
      if (kind !== 'block') row('Steal', d ? 'J' : 'Steal', kind === 'steal' ? 'He steps before a real pass. A fake is all arms. Wait on one over the top.' : 'Go when the ! is up. Miss and he is gone.');
    } else {
      row('Shoot', d ? 'Hold Space' : 'Hold Shoot', 'Let go in the gold. Open and rested makes it bigger.');
      if (st.set.run) row('The big', 'In the lane', 'He waits there. He leans to one side. Go around the other one, pull up, or find a man running with you.');
      row('At the rim', d ? 'Hold Space on a drive' : 'Hold Shoot on a drive', 'Push up to go through him. Push to a side to go around.');
      ['left', 'up', 'down', 'mid'].forEach(function(k){ var id = PADS && PADS[k]; if (!id) return; row(P.MOVE_NAME[id], d ? PKEY[id] : { left: 'Flick to a side', up: 'Flick up', down: 'Flick down', mid: 'Tap the middle' }[k], 'When ' + P.BEATS[id].beats.map(function(b){ return SEES[b]; }).join(', or ') + '.'); });
      row('Pass', d ? 'J, K lob, L bounce' : 'Tap. Flick up or down', 'Lob it over the top. Bounce it past a hand. Press again to get it back.');
      if (SCR) row('Screen', d ? 'X' : 'Screen', 'Your big comes up. Read what they do with it.');
    }
    return '<h3>Controls</h3><dl>' + R.join('') + '</dl><button type="button">Back to it</button>';
  }
  if (qEl) qEl.addEventListener('click', function(e){ e.stopPropagation(); guide(true); });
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
    /* the pad's keys are on the pad */
    keysEl.textContent = L2.desk && PADS ? 'WASD: move · H: controls' : L2.desk ? 'WASD: move · Space: ' + SHOOT_WORD.toLowerCase() + (DEFM && kind === 'block' ? '' : ' · J: ' + PASS_WORD.toLowerCase()) + ' · ' + MV.map(function(m, i){ return MVKEY[i] + ': ' + m.label.toLowerCase(); }).join(' · ') + (OWN ? ' · H: controls' : '') : '';
    keysEl.hidden = !L2.desk;
    root.querySelectorAll('.ps-k').forEach(function(x){ x.hidden = !L2.desk; });
    if (Ly && L2.dw === Ly.dw && L2.dh === Ly.dh) return;
    Ly = L2; CAM = null;
    if (!W) W = W3.make(cv, roomOf(o));
    W.size(w, h, dpr, Ly.cell);
    /* what he will be doing first, painted before the clock starts */
    WARM = warmList(K5, DEFM, Ly.man); MORE = Math.max(0, WARM.length - 40);
    restStick();
  }
  var WARM = [], MORE = 0, PRE = 0, TOGO = 1e9;   /* TOGO: how many are still to be painted */
  var ro = window.ResizeObserver ? new ResizeObserver(fit) : null;
  if (ro) ro.observe(root); else window.addEventListener('resize', fit);

  /* ── the tick ── */
  function step(){
    var inp = {};
    var s = IN.holding ? [0, 0] : stickNow();
    inp.stick = [s[0], s[1]];
    if (IN.pass) { inp.pass = IN.pass; IN.pass = 0; if (IN.how) { inp.how = IN.how; IN.how = null; } }
    if (IN.back) { inp.back = true; IN.back = false; }
    if (IN.call) { inp.call = true; IN.call = false; inp.stick = thumb().slice(); }
    /* at the rim the thumb says how he finishes: as the screen has it, up is at the man */
    if (OWN && !DEFM && (IN.holding || IN.shoot)) inp.aim = IN.side ? [IN.side, 0] : thumb().slice();
    /* a move reads the thumb as it is: sideways is a cross however the camera stands */
    if (IN.move) { inp.move = IN.move; IN.move = null; inp.stick = thumb().slice(); if (IN.dir) { inp.dir = IN.dir; IN.dir = 0; } }
    if (IN.shoot) { inp.shoot = IN.shoot; IN.shoot = null; }
    if (IN.holding) inp.hold = true;
    if (IN.sprint || IN.sprintMin > 0) inp.sprint = true;
    if (IN.contest) { inp.contest = true; IN.contest = false; }
    if (IN.steal) { inp.steal = true; IN.steal = false; IN.reach = 0.3; }
    if (IN.sprintMin > 0) IN.sprintMin--;
    var n0 = st.events.length;
    P.step(st, inp);
    for (var i = n0; i < st.events.length; i++) {
      var ev = st.events[i];
      if (DEFM) {
        if (ev.kind === 'fake' && kind !== 'block') feedback(ev.bit ? 'You bit!' : 'Pump fake', ev.bit ? 'b' : 'g');
        else if (ev.kind === 'stayed') feedback('A fake. You stayed home', 'g');
        else if (ev.kind === 'seen') feedback('He sees you. Back up', 'b');
        else if (ev.kind === 'sit') { feedback('Going on his step', 'g'); IN.reach = 0.5; SND().cue('squeak'); }
        /* a screen is coming, and which side. What he wants off it is yours to see */
        else if (ev.kind === 'pick') { feedback('Screen ' + (ev.side > 0 ? 'right' : 'left'), 'p', null, 1400); SND().cue('squeak'); }
        else if (ev.kind === 'way') feedback(ev.as === 'switch' ? 'Switch!\nTake their big' : WAY[ev.as][ev.right ? 0 : 1], ev.as === 'switch' ? 'p' : ev.right ? 'g' : 'b', null, 1000);
        else if (ev.kind === 'reject') feedback('You went too soon\nHe goes the other way', 'b', null, 1000);
        else if (ev.kind === 'bodied') { SND().cue('squeak'); if (!REDUCED) KICK = Math.max(KICK, 0.06); }
        else if (ev.kind === 'look') { feedback(ev.as === 'stop' ? 'He is slowing down' : ev.as === 'side' ? 'He goes ' + (ev.side > 0 ? 'right' : 'left') : 'Straight up', 'p', null, 800); LOOKT = 0.75; SND().cue('squeak'); }
        else if (ev.kind === 'fake' && kind === 'block') feedback(ev.bit ? 'You bit!' : 'You stayed down', ev.bit ? 'b' : 'g');
        else if (ev.kind === 'poke') { feedback('Poked it loose', 'g'); SND().cue('squeak'); }
        else if (ev.kind === 'double') feedback('Double coming', 'g');
        else if (ev.kind === 'cross' && ev.bit) { feedback('Crossed you up', 'b'); SND().cue('squeak'); }
        else if (ev.kind === 'gone') feedback('You reached. He is by you', 'b');
        else if (ev.kind === 'board') { feedback('Box out!', 'p'); SND().cue('swish'); }
        else if (ev.kind === 'box') { feedback('Body on him', 'g'); SND().cue('squeak'); }
        else if (ev.kind === 'cross' || ev.kind === 'stepback') SND().cue('squeak');
        else if (ev.kind === 'pass') { SND().cue('swish'); if (kind === 'steal' && ev.how === 'lob') feedback('Over the top\nWait for it', 'p', null, 600); else if (st.pick && st.pick.fed) feedback('To the big!', 'b'); }
      }
      else if (ev.kind === 'cross' || ev.kind === 'stepback' || ev.kind === 'drop' || ev.kind === 'fake') {
        var mid0 = ev.as || ev.kind, no = !ev.bit && ev.read === 'wrong' && WRONG[mid0] && WRONG[mid0][ev.on];
        feedback(ev.broke ? 'He is on the floor!' : ev.bit ? 'Bit!' : no || MOVE_WORD[mid0], ev.broke ? 'p' : ev.bit ? 'g' : 'b'); SND().cue('squeak');
        /* the building saw it too */
        if (ev.broke) { BREAK = REDUCED ? 0 : 0.7; if (!o.road) SND().cue('roar'); if (!REDUCED) KICK = 0.12; }
      }
      else if (ev.kind === 'call') { feedback('Screen coming', 'g'); anim.off[0].call = 0.62; }
      else if (ev.kind === 'cover' && COVER_WORD[ev.as]) feedback(COVER_WORD[ev.as], 'b');
      else if (ev.kind === 'euro') feedback(ev.bit ? 'Around him' : ev.on === 'him' ? 'He stayed with you' : 'Long step', ev.bit ? 'g' : 'b');
      else if (ev.kind === 'bump') { feedback('Through him', 'g'); SND().cue('squeak'); if (!REDUCED) KICK = Math.max(KICK, 0.1); }
      else if (ev.kind === 'back') SND().cue('swish');
      else if (ev.kind === 'screen') feedback('Screen set', 'g');
      else if (ev.kind === 'switch') feedback('They switch', 'b');
      else if (ev.kind === 'roll') feedback('He rolls', 'g');
      else if (ev.kind === 'cut') feedback(ev.back ? 'Backdoor' : 'Cutter', 'g');
      else if (ev.kind === 'backdown') feedback('Backing down', 'g');
      else if (ev.kind === 'burst' && !ev.held) feedback('Burst', 'g');
      else if (ev.kind === 'pass') SND().cue('swish');
    }
  }
  /* `at` (css pixels over a man's head) sends the word up from him; kept on the screen */
  function feedback(t, tone, at, ms){
    fbk.hidden = false; fbk.className = 'ps-fbk ' + (tone || '') + (at ? ' rise' : ''); fbk.textContent = at ? t.replace(' \u00b7 ', '\n') : t;
    if (at) { FX.wordAt = null; wordOver(at);
    } else { fbk.style.left = ''; fbk.style.top = ''; }
    clearTimeout(fbk._t); fbk._t = setTimeout(function(){ fbk.hidden = true; }, ms || (at ? 900 : 700));
  }
  /* how far to step it aside so the glass, and the ball on its way there, stay clear */
  function offGlass(at, hw, hh){
    if (!SEEN || !SEEN.hp) return 0;
    var z = Ly.cell / Ly.dpr, h = SEEN.hp, x = h.x * z, r = 3.4 * h.s * z, top = (h.y - 3.2 * h.s) * z, bot = (h.y + 1.8 * h.s) * z;
    if (at.y - hh > bot + 40 || at.y < top || Math.abs(at.x - x) > r + hw) return 0;
    return Math.min(74, Math.max(0, at.x + hw - (x - r)));
  }
  /* the word stays over him while the camera moves */
  function wordOver(at){
    var w = FX.wordAt, hw = (w ? w.hw : fbk.offsetWidth / 2) + (w ? 0 : 6), hh = w ? w.hh : fbk.offsetHeight, ww = Ly.dw / Ly.dpr;
    var lx = Math.round(clamp(at.x - offGlass(at, hw, hh), hw, Math.max(hw, ww - hw))), ty = Math.round(Math.max(HUD + 14 + hh, at.y));
    /* no room beside it (he is at the rim): over the glass and its clock instead */
    if (SEEN && SEEN.hp) { var z = Ly.cell / Ly.dpr, h = SEEN.hp, hx = h.x * z, hr = 3.2 * h.s * z; if (Math.abs(lx - hx) < hr + hw - 8 && ty > (h.y - 3 * h.s) * z && ty - hh < (h.y + 1.8 * h.s) * z) ty = Math.round(Math.max(HUD + 14 + hh, (h.y - 5.6 * h.s) * z)); }
    if (w && w.x === lx && w.y === ty) return;
    fbk.style.left = lx + 'px'; fbk.style.top = ty + 'px'; FX.wordAt = { x: lx, y: ty, hw: hw, hh: hh };
  }
  /* the burst at the rim: a few cells of gold and white thrown up and out */
  function burst(x, y){
    if (REDUCED) return;
    FX.flash = 3;
    for (var k = 0; k < 24; k++) {
      var h = B.hash(String(spec.seed) + ':spark' + k), a = Math.PI * (1.05 + ((h & 255) / 255) * 0.9), v = (7 + ((h >>> 8) & 15)) * RIMS;
      FX.sparks.push({ x: x, y: y, vx: Math.cos(a) * v * 0.9, vy: Math.sin(a) * v * 0.8, t: 0, life: 0.35 + ((h >>> 12) & 7) * 0.05, c: ['#fff7dc', '#ffd166', '#ffd166', '#e8a530'][(h >>> 16) & 3], big: (h >>> 20) % 2 === 0 });
    }
    FX.spawned += 24;
  }
  function sparks(){
    if (!FX.sparks.length) return;
    var gr = 34 * RIMS, keep = [];
    FX.sparks.forEach(function(p){
      p.t += fdt; if (p.t >= p.life) return;
      p.vy += gr * fdt; p.x += p.vx * fdt; p.y += p.vy * fdt;
      var sz = (p.big && p.t < p.life * 0.6 ? 3 : 2) * W.u;
      W.rect(p.x, p.y, sz, sz, p.c);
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
      if (!HELD) readyT -= dt;
      /* the building first, a few rows a frame, then the men he starts with */
      if (!W.tex().ready) { W.tex().step(6); SLICES++; } else TOGO = warmSome(WARM, 5);
      /* THE CAMERAS IT HAS NOT USED YET, once each, under the picture: the replay's
         from both sides, the one that backs up, the building on its feet. The
         first frame of each was the browser meeting that view cold, and on a slow
         phone it was fifty milliseconds in the middle of a play. */
      if (W.tex().ready && PRE < 8 && !REDUCED) { var s0 = st.off[0], pv = PRE & 1 ? 1 : -1; W.begin(PRE < 4 ? sideCamera({ x: s0.x * 0.5, y: 8 + PRE * 3 }, 25, pv) : W3.wide([{ x: s0.x, y: s0.y }, { x: pv * 21, y: 6 }], shape()), { t: PRE, up: PRE & 2 ? 0.8 : 0 }); PRE++; }
      if (!HELD && readyT <= 0 && W.tex().ready && (TOGO <= MORE || readyT < -1.2)) { phase = 'play'; callEl.textContent = ''; }
    } else if (phase === 'play' && !HELD) {
      if (BREAK > 0) { BREAK -= dt; dt *= 0.4; }
      if (IN.holding) {
        IN.holdT += dt; IN.zone = meterNow();
        var dur = (REDUCED ? 1.6 : 1) * 0.95;
        var u = IN.holdT / dur; IN.pos = holdPos(u);
        if (u >= 1 && IN.holdT > dur + 0.18) { IN.pos = 1; holdRelease(); }
      }
      acc += dt;
      while (acc >= P.DT && !st.end) { step(); acc -= P.DT; }
      if (st.end) ended();
    } else if (phase !== 'replay') { resT += dt; if (out && out.cut && resT >= out.cut.dur) cutOver(); }
    if (phase === 'replay') drawReplay(dt);
    else if (!W.tex().ready) { W.fill('#121624'); W.end(); }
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
      out.dunk = e.oop || e.who === 0 && e.zone === 'rim' && !e.around && (kind === 'poster' || e.fin === 'dunk');
      out.layup = e.zone === 'rim' && !out.dunk && !e.hook;
      out.fly = clamp(0.5 + dist * 0.02, 0.5, 1.15) * (out.dunk ? 0.55 : out.layup ? 0.8 : 1);
      out.rise = e.who === 0 ? (IN.relPos || 0.7) : 0.7;
      out.hook = !!(e.hook && e.who === 0);
      out.up = e.who === 0 ? JUMP : e.oop ? 2.6 : 0;
      out.call = e.who === 0 ? (made ? pick(out.hook ? CALLS.hook : e.contact ? CALLS.contact : e.around ? CALLS.euro : out.layup ? CALLS.layup : e.fin === 'floater' ? CALLS.floater : CALLS[e.zone] || CALLS.mid) : pick(CALLS.miss)) : (made ? pick(e.oop ? CALLS.oop : CALLS.mate) : pick(CALLS.mateMiss));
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
      /* a jumper was in the air before the possession was over (the board): the
         ball goes on along the arc it is already on */
      if (st.board) { out.arc = arcOf(); out.fly = out.arc.tf - st.board.dur; out.land = out.fly + (REDUCED ? 0.3 : 0.15); }
      /* when you left your feet, and what it did to the shot */
      if (kind === 'block' && meAt) feedback(chaseWord(e), e.flew ? 'b' : e.jumped && e.contest > 0.6 ? 'p' : e.jumped && e.contest > 0.3 ? 'g' : 'b', meAt);
      else if (e.byBig && meAt) feedback('Your big was on him \u00b7 ' + (e.contest > 0.45 ? 'Bothered him' : 'Clean look'), e.contest > 0.45 ? 'g' : 'b', meAt);
      else if (e.when && meAt) feedback({ on: 'On time', early: 'Jumped early', late: 'Jumped late', none: 'No hand up' }[e.when] + ' \u00b7 ' + (e.contest > 0.6 ? 'In his face' : e.contest > 0.3 ? 'Bothered him' : 'Clean look'), e.contest > 0.6 ? 'p' : e.contest > 0.3 ? 'g' : 'b', meAt);
      out.call = let0 ? pick(CALLS.dlet) : good ? pick(out.blocked ? CALLS.dblock : e.doubled ? CALLS.ddouble : e.contest > 0.3 ? CALLS.dstop : CALLS.dopen) : pick(e.doubled ? CALLS.dkick : out.layup ? CALLS.dlay : CALLS.dscore);
    } else if (e.kind === 'jump') {
      if (meAt) feedback(laneWord(e), e.early ? 'b' : e.q > 0.65 ? 'p' : e.q > 0.4 ? 'g' : 'b', meAt, 1300);
      if (good) { out.thief = 0; out.call = pick(CALLS.dpick); }
      else {
        /* HE GOES BACKDOOR, AND YOU SEE IT. The call used to go up with the ball
           still in the passer's hands and the layup never drawn. Now the man you
           left cuts, the pass finds him on the way, and he lays it in. */
        var cm = st.off[1], sd = cm.x < P.RIM.x ? -1 : 1, tx = P.RIM.x + sd * 2.4, ty = P.RIM.y + 3.2;
        out.call = pick(CALLS.dbite); out.told = e; out.land = 9;
        out.cut = { x0: cm.x, y0: cm.y, x1: tx, y1: ty, dur: clamp(hyp(cm.x - tx, cm.y - ty) / 21, 0.7, 1.15), to: 1 };
      }
    } else out.call = pick(CALLS.dfoul);
  }
  /* THE WHOLE ARC of a jumper that goes up while you are still playing (st.board):
     from his hand to the rim, and how long it takes */
  function arcOf(){
    var b = st.board; if (b.arc) return b.arc;
    var m = st.off[b.end.who], far = hyp(b.end.at.x - P.RIM.x, b.end.at.y - P.RIM.y);
    return b.arc = { x: HAD ? HAD.x : m.x, y: HAD ? HAD.y : m.y, z: Math.max(7, HAD ? HAD.z : 7), tf: b.dur + clamp(0.35 + far * 0.012, 0.4, 0.75), ap: clamp(3 + far * 0.2, 3.5, 8.5) };
  }
  function onArc(A, t){ var u = clamp(t / A.tf, 0, 1); return { x: A.x + (P.RIM.x - A.x) * u, y: A.y + (P.RIM.y - A.y) * u, z: A.z + (W3.RIMZ + 0.3 - A.z) * u + 4 * A.ap * u * (1 - u) }; }
  /* how far through the cut they are, 0 to 1, and the layup it ends in */
  function cutU(){ return clamp(resT / out.cut.dur, 0, 1); }
  function cutOver(){
    var c = out.cut, m = st.off[c.to];
    m.x = c.x1; m.y = c.y1; m.vx = m.vy = 0; st.ball = { at: c.to, fly: null };
    out.e = { kind: 'shot', who: c.to, zone: 'rim', d: out.told }; out.shooter = c.to; out.goes = true; out.layup = true; out.cut = null;
    out.fly = 0.5; out.rise = 0.7; out.land = out.fly + (REDUCED ? 0.3 : 0.15); resT = 0;
  }
  function showEnd(){
    if (phase !== 'result') return;
    phase = 'end';
    if (o.panel === false) { callEl.textContent = ''; if (o.ended) o.ended(res); return; }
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
  /* What the court says under the play: the engine's text, which knows a ball
     that never got to a shot from one that did (extra.how), so the outcome
     after this reads the same line. */
  function endText(){ return res && res.text ? res.text : ''; }
  function finish(){
    if (phase !== 'end') return;
    var r = res, f = o.done;
    stop();
    if (f) f(r);
  }

  /* ── the animation of everyone, from the sim's state ──
     Few frames, far apart, and a man snaps from one to the next. His stride is
     measured on the floor (a full one is nine feet), so his feet do not skate. */
  function wayTo(m, x, y){ return Math.atan2(x - m.x, m.y - y); }
  function turnTo(a, want, dt, now){ var d = want - a.face; d = Math.atan2(Math.sin(d), Math.cos(d)); a.face += now ? d : clamp(d, -14 * dt, 14 * dt); }
  function animate(dt){
    /* where the ball is, for everyone's eyes */
    var bk = st.ball.at != null ? st.ball.at : st.ball.fly ? st.ball.fly.to : 0, bm = st.off[bk] || st.off[0], live = phase === 'play' || phase === 'ready', scr = st.screen;
    ['off', 'def'].forEach(function(side){ st[side].forEach(function(m, i){
      var a = anim[side][i], sp = live ? hyp(m.vx || 0, m.vy || 0) : 0, mine = side === 'off' && i === bk && !st.ball.fly, want;
      a.ph += live ? dt * Math.max(sp > 1 ? 1 : 0.35, sp / 9) : crashing() || out && out.cut && side === 'off' && i === out.cut.to ? dt * 1.7 : dt * 0.35;
      var go = Math.atan2(m.vx || 0, -(m.vy || 0)), rim = wayTo(m, P.RIM.x, P.RIM.y);
      /* A man with the ball looks where he runs, and at the rim when he slows.
         Off it he watches it: a defender slides with his chest to the ball until
         he has to turn and run, a teammate jogging to a spot keeps his eyes on
         you, and a screener plants himself across the man he is screening. */
      if (mine) want = side === 'off' && i === 0 && st.backing ? rim + Math.PI : sp > 5 ? go : rim;
      else if (side === 'def') want = sp > 9 ? go : wayTo(m, bm.x, bm.y);
      else if (DEFM && st.pick && st.pick.k === i && side === 'off' && (st.pick.phase === 'set' || st.pick.phase === 'go')) want = wayTo(m, st.def[0].x, st.def[0].y);
      else if (scr && scr.k === i && scr.phase === 'set') want = wayTo(m, st.def[0].x, st.def[0].y);
      else want = sp > 6 ? go : wayTo(m, bm.x, bm.y);
      if (mine && (IN.holding || out)) want = rim;
      if (st.board) want = rim;
      if (out && phase !== 'play') {
        want = side === 'off' && i === out.shooter ? wayTo(st.off[i], P.RIM.x, P.RIM.y) : wayTo(m, P.RIM.x, P.RIM.y);
        if (out.cut && side === 'off' && i !== out.cut.to) want = wayTo(m, out.cut.x1, out.cut.y1);
        if (side === 'def' && out.thief === i) want = resT > 0.3 ? Math.PI : wayTo(m, bm.x, bm.y);
        else if (resT > out.land + 0.3 && CAM && (side + i === ME || i === out.shooter && side === 'off')) want = wayTo(m, CAM.x, CAM.y);   /* he turns round to you with it */
      }
      turnTo(a, want, dt, !live && resT < 0.02);
      /* a spin goes the whole way round */
      var mv = side === 'off' && i === 0 && phase === 'play' ? st.move : null;
      a.spin = mv && (mv.as === 'spin' || mv.id === 'drop') ? clamp(mv.t / Math.max(0.01, mv.dur), 0, 1) * Math.PI * 2 * (mv.vx < 0 ? -1 : 1) : 0;
      /* the ball changes hands on a crossover: he goes to the side it ends on */
      if (mv && mv.id === 'cross' && mv.as === 'cross' && a.mv !== mv) { var over = mv.vx * Math.cos(CAM ? CAM.yaw : 0) > 0 ? 1 : -1; a.from = -over; a.hand = over; a.crossed = 0; }
      a.mv = mv; if (a.crossed != null) { a.crossed += dt; if (a.crossed > 0.26) a.crossed = null; }
      a.threw = Math.max(0, (a.threw || 0) - dt); a.call = Math.max(0, (a.call || 0) - dt);
      a.sp = sp;
    }); });
    if (st.ball.fly && st.ball.fly !== animate.f) { animate.f = st.ball.fly; anim.off[st.ball.fly.from].threw = 0.24; anim.off[st.ball.fly.from].how = st.ball.fly.how; }
    IN.reach = Math.max(0, (IN.reach || 0) - dt); LOOKT = Math.max(0, LOOKT - dt);
    /* the dribble, a little quicker on the run */
    if (live) IN.dribble += dt * (2.15 + (bm ? hyp(bm.vx || 0, bm.vy || 0) : 0) * 0.045) * (PACE[carryOf()] || 1);
  }
  /* a shot is up: for a beat everybody goes to the glass */
  function crashing(){ return !!(out && out.e.kind === 'shot' && (phase === 'result' || phase === 'end') && resT < 0.9); }
  function playing0(){ return phase === 'play'; }
  function leg(a, n){ return ((Math.floor(a.ph * n) % n) + n) % n; }
  /* down is how far the dribble is to the floor, 0 in the hand, 1 on the boards */
  function bounce(){ var u = IN.dribble % 1; return 1 - Math.abs(1 - 2 * u); }
  function dribbling(a, as){
    var hn = a.hand < 0 ? '-' : '', b = bounce();
    if (a.sp > 3.5 && !as) return 'drun' + leg(a, 6) + (b < 0.4 ? 'u' : 'd') + hn;
    var u = IN.dribble % 1; return (as || 'dribble') + (u < 0.14 || u > 0.9 ? 0 : u < 0.32 ? 1 : u < 0.66 ? 2 : 3) + hn;
  }
  /* calling the big up: the dribble goes on, the other arm goes up */
  /* WHAT THE MAN COMING OFF THE SCREEN IS AFTER is in how he carries it, from the
     moment the big is on his way until he goes: stood up tall with a slow, high
     dribble he wants the jumper, down over a quick, low one he wants the rim. It is
     always the truth. '' is his plain dribble. */
  function carryOf(){ var p = st.pick; return DEFM && phase === 'play' && p && st.ball.at === 0 && !st.shot && !(st.ai && st.ai.tell) && (p.phase === 'come' || p.phase === 'set') ? (p.wants === 'shot' ? 'tall' : 'low') : ''; }
  var PACE = { tall: 0.74, low: 1.42 };
  function calling(a){ var hn = a.hand < 0 ? '-' : '', u = IN.dribble % 1; return a.sp > 3.5 ? 'crun' + leg(a, 6) + (bounce() < 0.4 ? 'u' : 'd') + hn : 'call' + (u < 0.14 || u > 0.9 ? 0 : u < 0.32 ? 1 : u < 0.66 ? 2 : 3) + hn; }
  function moving(a){ return (a.sp > 7 ? 'run' : 'jog') + leg(a, 6); }
  function poseOf(side, i){
    var a = anim[side][i], m = side === 'off' ? st.off[i] : st.def[i];
    var reacting = (phase === 'result' || phase === 'end') && resT > (out ? out.land + 0.25 : 9), run = 'run' + leg(a, 6);
    if (reacting && DEFM) {
      /* your five are the ones in the stance */
      if (side === 'def') return out.thief === i ? run : out.made ? (i === 0 ? 'cheer' + (Math.floor(resT * 4) % 2 ? 3 : 1) : 'cheer0') : (i === 0 ? 'sad0' : 'stand');
      return out.made ? 'sad0' : 'cheer0';
    }
    if (reacting) {
      var good = out.made;
      if (side === 'off') return good ? (i === 0 || i === out.shooter ? 'cheer' + (Math.floor(resT * 4) % 2 ? 3 : 1) : 'cheer0') : (i === 0 ? 'sad1' : 'stand');
      if (out.thief === i) return run;
      return good ? 'sad0' : 'cheer0';
    }
    if (side === 'off') {
      if (out && out.cut && phase === 'result') { if (i === out.cut.to) return run; if (i === 0) return cutU() < 0.3 ? 'pass0' : cutU() < 0.6 ? 'pass1' : 'stand'; }
      if (out && i === out.shooter && phase !== 'play') {
        if (out.dunk && out.e.oop) return resT < out.fly * 0.45 ? 'oop1' : resT < out.land ? 'dunk3' : 'dunk4';
        if (out.layup && out.e.contact) return resT < 0.14 ? 'hit1' : 'hit2';
        if (out.dunk) return resT < out.fly * 0.7 ? 'dunk2' : resT < out.land ? 'dunk3' : 'dunk4';
        if (out.hook) return resT < 0.1 ? 'hook0' : 'hook1';
        if (out.layup) return resT < 0.12 ? 'lay1' : 'lay2';
        return resT < 0.3 ? 'shot3' : 'shot4';
      }
      /* their man going up: the ball comes up, and a fake looks the same until it is not */
      if (DEFM && phase === 'play' && st.shot && st.shot.who === i) { var su = st.shot.t; return st.shot.zone === 'rim' ? (su < 0.12 ? 'lay0' : 'lay1') : su < 0.12 ? 'shot0' : su < st.shot.dur * 0.7 ? 'shot1' : 'shot2'; }
      if (DEFM && phase === 'play' && i === 0 && st.swing && st.swing.step && !st.swing.thrown) return 'pstep';
      if (DEFM && phase === 'play' && i === 0 && st.swing && st.swing.faked && !st.swing.thrown && st.t - st.swing.fakeAt < 0.34) return 'pfake';
      if (DEFM && phase === 'play' && st.pick && st.pick.k === i && (st.pick.phase === 'set' || st.pick.phase === 'go')) return 'screen';
      if (st.board && i === st.board.end.who) return st.board.t < 0.28 ? 'shot3' : 'shot4';
      if (st.board && i === st.board.k) return run;
      if (a.threw > 0) return a.how === 'lob' ? 'lob1' : a.how === 'bounce' ? 'bnc1' : 'pass1';
      /* he shows you a side before he goes the other one: his right is your left */
      if (DEFM && phase === 'play' && st.ai && st.ai.who === i && st.ai.tell) return st.ai.tell.dir > 0 ? 'jab' : 'jab-';
      /* a gather is the last step, and then he is up */
      /* round him: a long step out with the ball swung wide, a second one across him with it over his head */
      if (i === 0 && IN.holding && st.gather && st.gather.side && IN.pos < 0.7) return (st.gather.st > 0.03 ? 'euro0' : 'euro1') + (st.gather.side < 0 ? '-' : '');
      /* through him: the shoulder, then the hit in the air */
      if (i === 0 && IN.holding && st.gather && st.gather.hit) return IN.pos < 0.6 ? 'hit0' : 'hit1';
      if (i === 0 && IN.holding && st.gather) return IN.pos < 0.3 ? 'lay0' : IN.pos < 0.62 ? 'dunk1' : 'lay1';
      if (i === 0 && IN.holding) return IN.pos < 0.18 ? 'shot0' : IN.pos < 0.52 ? 'shot1' : 'shot2';
      /* the moves, as they run */
      if (i === 0 && phase === 'play' && a.crossed != null) return (a.crossed < 0.07 ? 'cross0' : a.crossed < 0.15 ? 'cross1' : 'cross2') + (a.from < 0 ? '-' : '');
      if (i === 0 && st.move && phase === 'play') {
        var mu = st.move.t / Math.max(0.01, st.move.dur);
        if (st.move.id === 'fake') return mu < 0.6 ? 'shot1' : 'shot0';
        if (st.move.id === 'stepback') return 'stepb';
        if (st.move.as === 'hesi') return 'hesi' + (a.hand < 0 ? '-' : '');
        if (st.move.id === 'drop') return mu < 0.7 ? (mu < 0.36 ? 'spin0' : 'spin2') + (st.move.side > 0 ? '-' : '') : 'lay0';
        if (st.move.as === 'spin') return (mu < 0.3 ? 'spin0' : mu < 0.68 ? 'spin1' : 'spin2') + (st.move.side > 0 ? '-' : '');
        return 'drun' + (Math.floor(mu * 5) % 6) + 'd' + (a.hand < 0 ? '-' : '');
      }
      if (i === 0 && st.backing && phase === 'play') return 'back' + (Math.floor(IN.dribble * 2) % 2);
      if (i === 0 && a.call > 0 && st.ball.at === 0 && !st.ball.fly) return calling(a);
      if (st.ball.at === i && !st.ball.fly) return i === 0 || DEFM ? dribbling(a, i === 0 ? carryOf() : '') : 'ball';
      if (lobTo(i) > 0) return 'oop0';
      if (st.ball.fly && st.ball.fly.to === i) return a.sp > 6 && st.ball.fly.dur - st.ball.fly.t > 0.3 ? moving(a) : st.ball.fly.how === 'lob' ? 'oop0' : 'pass0';
      if (crashing()) return run;
      if (st.screen && st.screen.k === i && st.screen.phase === 'set') return 'screen';
      return a.sp > 1.4 ? moving(a) : P.openOf(st, m) > 0.3 && !DEFM ? 'ready' : 'stand';
    }
    if (out && out.shooter >= 0 && phase !== 'play' && i === closest(st.off[out.shooter]) && resT < out.fly) return resT < 0.12 ? 'block1' : 'block2';
    if (out && out.thief === i && phase !== 'play') return resT < 0.3 ? 'reach' : run;
    if (out && out.e.how === 'charge' && out.e.by === i) return 'stumble';
    /* a man who bit: off his feet on a fake, on his heels on a cross */
    if (m.air > 0) return 'block2';
    /* you, on defense: in the air, reaching, or lunging */
    if (DEFM && i === 0 && phase === 'play') { if (st.board) return st.boxed ? 'box' : st.jump > 0 ? 'block2' : 'block3'; if (st.shook && st.froze > 0) return 'stumble'; if (st.jump > 0) return 'block2'; if (IN.reach > 0 || st.froze > 0) return 'reach'; }
    /* down is down; a man who only leaned the wrong way is on his heels; a hand out is a hand out */
    if (m.down > 0.15) return m.down > 1.3 ? 'fall0' : 'fall';
    if (m.reach > 0) return 'reach';
    if (m.bite > 0) return 'stumble';
    if (crashing()) return run;
    /* and before he bites, what he is doing is in his whole body: the lean, his
       heels, his weight on your back. He faces you, so your right is his left. */
    if (OWN && !DEFM && i === st.on && playing0() && haveBall() && !IN.holding) { var S = P.stanceOf(st); if (S.id === 'lean') return S.dir > 0 ? 'lean1-' : 'lean1'; if (S.id === 'push') return 'push'; if (S.id === 'back') return leg(a, 4) === 2 ? 'slide2' : 'heels'; }
    if (!DEFM && i === st.on && IN.holding && hyp(m.x - st.off[0].x, m.y - st.off[0].y) < 6) return 'block1';
    return a.sp > 9 ? run : a.sp > 1.5 ? 'slide' + leg(a, 4) : 'block0';
  }
  function closest(m){ var b = 0, bd = 1e9; for (var i = 0; i < 5; i++) { var d = hyp(st.def[i].x - m.x, st.def[i].y - m.y); if (d < bd) { bd = d; b = i; } } return b; }
  function kitOf(side, i){ if (DEFM) return side === 'off' ? defKit : i === 0 ? meKit : mateKits[i] || realMates; return side === 'def' ? defKit : i === 0 ? meKit : mateKits[i] || realMates; }

  /* how high he was when he let it go; and how long until a lob at the rim is in his
     hands, for the man going up to get it (0: it is not for him, or not yet) */
  var JUMP = 0, LOOKT = 0;
  function lobTo(i){ var f = st.ball.fly; if (!f || f.how !== 'lob' || f.to !== i || DEFM) return 0; var C2 = f.at || st.off[i], left = f.dur - f.t; return left < 0.36 && hyp(C2.x - P.RIM.x, C2.y - P.RIM.y) < 8 ? Math.max(0.001, left) : 0; }
  /* where the man the camera is on ended up: worked out once a frame */
  var SPOT = null;
  function starSpot(side, i){ if (SPOT && SPOT.t === resT && SPOT.id === side + i) return SPOT.p; var keep = STAR; STAR = ''; var p = placeOf(side, i); STAR = keep; SPOT = { t: resT, id: side + i, p: p }; return p; }
  /* where a man is drawn, with the result's own moves added */
  function placeOf(side, i){
    var m = side === 'off' ? st.off[i] : st.def[i], x = m.x, y = m.y, jump = 0;
    if (out && phase !== 'play') {
      if (out.cut && side === 'off' && i === out.cut.to) { var uc = cutU(); x = out.cut.x0 + (out.cut.x1 - out.cut.x0) * uc; y = out.cut.y0 + (out.cut.y1 - out.cut.y0) * uc; }
      if (side === 'off' && i === out.shooter) {
        if (out.dunk) { var u = clamp(resT / (out.fly * 0.8), 0, 1); x = m.x + (P.RIM.x - m.x) * u * 0.8; y = m.y + (P.RIM.y + 1 - m.y) * u * 0.8; jump = Math.max((out.up || 0) * (1 - clamp(resT / out.land, 0, 1)), Math.sin(clamp(resT / out.land, 0, 1) * Math.PI) * 3.2); }
        else if (out.layup) { var ul = clamp(resT / (out.fly * 0.9), 0, 1); x = m.x + (P.RIM.x - m.x) * ul * 0.55; y = m.y + (P.RIM.y + 1.5 - m.y) * ul * 0.55; jump = Math.max((out.up || 0) * (1 - clamp(resT / out.land, 0, 1)), Math.sin(clamp(resT / out.land, 0, 1) * Math.PI) * 2.6); }
        else jump = Math.max(0, 1.6 * (1 - resT / 0.4)) * out.rise;
      }
      if (side === 'def' && out.thief === i) { var t = Math.max(0, resT - 0.3); y = Math.min(52, m.y + t * 13); }
      /* the shot is up: everyone but the shooter takes a few steps to the glass,
         the defense a little farther (they box out), the men out deep less */
      if (out.e.kind === 'shot' && !(side === 'off' && i === out.shooter) && !REDUCED) {
        var cr = hyp(P.RIM.x - m.x, P.RIM.y - m.y), ca = Math.min(side === 'def' ? 3 : 2.4, Math.max(0, cr - 5)) * clamp(resT / 0.9, 0, 1) * (cr > 20 ? 0.4 : 1);
        if (cr > 0.1) { x += (P.RIM.x - m.x) / cr * ca; y += (P.RIM.y - m.y) / cr * ca; }
      }
    } else if (side === 'off' && i === 0 && IN.holding && st.gather) jump = JUMP = IN.pos < 0.45 ? 0 : Math.sin(Math.min(1, (IN.pos - 0.45) / 0.55) * Math.PI / 2) * 2.4;
    else if (side === 'off' && i === 0 && IN.holding) jump = JUMP = Math.sin(Math.min(1, IN.pos) * Math.PI / 2) * 1.6;
    else if (side === 'off' && lobTo(i) > 0) jump = Math.sin(clamp(1 - lobTo(i) / 0.36, 0, 1) * Math.PI / 2) * 2.6;
    else if (side === 'off' && i === 0 && st.move && st.move.id === 'stepback') jump = Math.sin(clamp(st.move.t / st.move.dur, 0, 1) * Math.PI) * 0.8;
    else if (DEFM && side === 'def' && i === 0 && st.jump > 0) jump = Math.sin(clamp((0.55 - st.jump) / 0.55, 0, 1) * Math.PI) * 2.6;
    else if (DEFM && side === 'off' && st.shot && st.shot.who === i) jump = Math.sin(clamp(st.shot.t / st.shot.dur, 0, 1) * Math.PI / 2) * (st.shot.zone === 'rim' ? 2.4 : 1.8);
    else if (side === 'def' && m.air > 0) jump = Math.sin(clamp((0.75 - m.air) / 0.75, 0, 1) * Math.PI) * 2.4;
    /* THE PLAY IS OVER AND EVERYBODY STEPS OFF HIM: the man it is on (STAR) turns
       round with it, and whoever finished on top of him backs away across the picture */
    if (out && phase !== 'play' && STAR && side + i !== STAR && CAM && resT > out.land + 0.1) {
      var ss = STAR.slice(0, 3), sm = st[ss][+STAR.slice(3)], sp = side + i === STAR ? null : starSpot(ss, +STAR.slice(3)) || sm, D0 = W3.dirs(CAM), lx = (x - sp.x) * D0.rx + (y - sp.y) * D0.ry, dq = hyp(x - sp.x, y - sp.y);
      if (dq < 6 && Math.abs(lx) < 3.4) { var gox = ((lx || (i % 2 ? 1 : -1)) < 0 ? -3.4 : 3.4) - lx, uk = clamp((resT - out.land - 0.1) / 0.45, 0, 1); x += D0.rx * gox * uk; y += D0.ry * gox * uk; }
    }
    return { x: x, y: y, jump: jump };
  }

  /* ── the camera ──
     Behind the man you play, eased: it goes with him, turns after him, and
     whatever the easing is behind on, he and the whole glass are in it. When
     the ball is in somebody else's hands (a pass, or the man you are guarding)
     it backs up until both of you are. */
  var STAR = '', CAM = null, KICK = 0, RIMS = 4, LEAN = null, LEANT = 0;
  /* WHO HAS TO BE IN IT. frame(list) backs the camera up until every man named
     (1 to 4 is a teammate, or 'off2', 'def0') is in the picture with whoever has
     the ball, you and the glass, clear of the bar and the controls, and
     frame(null) sends it back in behind you. The one that asks is the page
     (a play held for a decision). The possession asks for itself twice: see smart(). */
  var ASKED = o.frame || null, OPEN = null, OPENT = 0, WIDE = null;
  function frameOn(l){ ASKED = l && l.length ? l.slice() : null; }
  function idOf(k){ return typeof k === 'number' ? 'off' + k : String(k); }
  /* THE SMART PASS IS NEVER OUT OF SIGHT. On a phone a man in the corner is off
     the side of a camera this close, and a shooter you cannot see is a pass
     nobody makes. So when the ball stops with a man on you and somebody is
     wide open with a clean lane, the camera backs off until he is in it. It has
     to hold for a beat first and it stays a while, so it never pumps in and out,
     and once you go at the rim it is behind you again. It is for a man who has
     stopped: on the move the camera is leading you (carry), not looking round. */
  function smart(dt){
    var on = 0, me = st.off[0];
    if (o.smart && !DEFM && phase === 'play' && haveBall() && !IN.holding && !st.move && !st.backing && !(st.set && st.set.run) && !HID.pass && P.passTarget && P.laneSafe) {
      var k = P.passTarget(st, [0, 0]), m = st.off[k];
      if (m && P.openOf(st, m) > 0.5 && P.laneSafe(st, k) > 0.84 && P.openOf(st, me) < 0.1 && hyp(me.vx || 0, me.vy || 0) < (OPEN ? 9.5 : 6.5) && hyp(me.x - P.RIM.x, me.y - P.RIM.y) > 8) on = k;
    }
    if (on) { OPENT = Math.min(1, OPENT + dt); if (OPENT > 0.3) { if (!OPEN || OPEN.k === on || OPEN.t > 0.8) OPEN = { k: on, t: OPEN && OPEN.k === on ? OPEN.t + dt : 0 }; else OPEN.t += dt; } }
    else { OPENT = Math.max(0, OPENT - dt * 2); if (OPEN) { OPEN.t += dt; if (OPENT <= 0 && OPEN.t > 0.7 || !haveBall() || IN.holding) OPEN = null; } }
    return OPEN ? ['off' + OPEN.k] : null;
  }
  /* worked out again only when somebody has walked out of it, or they have all
     moved on, so it does not hunt */
  function inShot(c, list, v){ var b = W3.holds(c, list, v); return !!b && b.x0 >= 0 && b.x1 <= v.w && b.y0 >= v.top - 1 && b.y1 <= v.feet + 1; }
  function shape(){ return { w: Ly.w, top: Math.ceil(Ly.top / Ly.cell) + 2, feet: Ly.feet, man: Ly.man }; }
  function wideShot(list){
    var key = list.map(function(m){ return m.id; }).join(), v = shape();
    if (WIDE && WIDE.key === key && WIDE.w === Ly && list.every(function(m, i){ return hyp(m.x - WIDE.at[i][0], m.y - WIDE.at[i][1]) < 5; }) && inShot(WIDE.c, list, v)) return WIDE.c;
    var c = W3.wide(list, v);
    WIDE = { key: key, w: Ly, c: c, at: list.map(function(m){ return [m.x, m.y]; }) };
    return c;
  }
  /* THE PASSING LANE HAS A PLACE OF ITS OWN TO STAND (the owner's call, 2026-12-28,
     asked for a closer camera on a phone that is still behind the ball: "yes"). The
     two men camera stood off the lane and turned to the rim, which put the passer,
     the lane and you in a strip across the middle of a phone, and your man off the
     side of it. This one is over the passer's shoulder, turned along the lane: him
     close, then the lane going away from you to your man, and the glass past them.
     It is worked out from where they start and holds still until somebody has the
     ball, so nobody changes size but by walking. A desk is wide enough to look
     across the lane, so there it stands round the other way, with your man in it. */
  var LANECAM = { phone: { x: -8.1, y: 43.1, yaw: 0.55, h: 10.5, wide: 1.0, big: 1.24, slide: -0.013 }, desk: { x: 10, y: 38, yaw: -0.3, h: 10.5, wide: 0.33, big: 1.06, slide: 0 } };
  function laneCam(){
    var q = LANECAM[Ly.desk ? 'desk' : 'phone'], s = st.sideX, a = st.home[0], b = st.home[1], c = { x: q.x * s, y: q.y, h: q.h, yaw: q.yaw * s, f: Math.min(Ly.man * W3.DIST / 6.6, Ly.w * q.wide), hy: 0, cx: Ly.w * (0.5 + q.slide * s), w: Ly.w, big: q.big };
    /* (room for him to drift two feet nearer and still have his feet over the controls) */
    c.hy = Ly.feet - 2 - Math.max(W3.project(c, a.x, a.y + 2, 0).y, W3.project(c, b.x, b.y + 2, 0).y);
    return c;
  }
  function wanted(men, dt){
    var by = {}; men.forEach(function(m){ by[m.side + m.i] = m; });
    var me = by[ME], v = { w: Ly.w, man: Ly.man, feet: Ly.feet }, bk = st.ball.at != null ? st.ball.at : st.ball.fly ? st.ball.fly.to : 0, bm = by['off' + bk] || me, half = Ly.w * 0.38, f = Ly.man * W3.DIST / 6.6;
    if (out && phase !== 'play') {
      /* over the shooter's shoulder at the rim until the ball is down, then on whoever made it */
      var star = out.cut ? by['off' + out.cut.to] : out.thief != null ? by['def' + out.thief] : out.shooter >= 0 ? by['off' + out.shooter] : me, sh = out.e.kind === 'shot';
      if (DEFM && sh) star = Math.hypot(me.x - star.x, me.y - star.y) < 9 ? mid(me, star) : star;
      if (DEFM && sh && out.made && resT > out.land + 0.3) star = me;   /* you got the stop: it ends on you */
      v.dist = sh ? 11 : 13; v.lat = sh ? 2.6 : 1.3; v.f = f * (sh ? 1.18 : 1); v.h = 10; if (sh && star === me && LEAN) v.yaw = W3.yawAt(me.x, me.y) + LEAN;
      var c0 = W3.behind(star.x, Math.min(star.y, 46), v); c0.hy = Math.min(c0.hy, Ly.h - 7 - c0.f * c0.h / v.dist);   /* his feet stay in it */
      STAR = star.id || ''; return { c: c0, rate: 4.5, me: me, star: star };
    }
    var see = ASKED || smart(dt);
    if (see) { var l = [me], put = function(m){ if (m && l.indexOf(m) < 0) l.push(m); }; put(bm); see.forEach(function(k){ put(by[idOf(k)]); }); return { c: wideShot(l), rate: !ASKED ? 4.5 : CAM && inShot(CAM, l, shape()) ? 6 : 13, me: me }; }
    if (kind === 'steal' && !st.ai && phase !== 'result' && phase !== 'end') return { c: laneCam(), rate: 6, me: me };
    /* round him far enough that his back is clear and the man on him shows beside
       him, worked out against everybody on the floor. A shot is taken from where
       he was being watched: the view never swings while the meter is up. */
    if (bm === me && !st.ball.fly) {
      if (!IN.holding) { LEANT -= dt; if (LEANT <= 0 || LEAN == null) { LEANT = 0.12; LEAN = W3.lean(me, men.filter(function(m){ return m !== me; }), v, LEAN || 0); } }
      v.yaw = W3.yawAt(me.x + (AIM ? AIM.x : 0), Math.max(P.RIM.y + 2, me.y + (AIM ? AIM.y : 0))) + (LEAN || 0);
    }
    if (!DEFM && IN.holding) { v.dist = W3.DIST * 0.86; v.lat = 2.3; return { c: W3.behind(me.x, me.y, v), rate: 5, me: me }; }
    if (bm === me && !st.ball.fly) return { c: W3.behind(me.x, me.y, v), rate: 9, me: me, mine: true };
    /* two men: stand far enough back for both */
    var at = mid(me, bm), yaw = W3.yawAt(at.x, at.y), c = Math.cos(yaw), s = Math.sin(yaw), wide = Math.abs((me.x - bm.x) * c + (me.y - bm.y) * s) / 2, deep = Math.abs((me.x - bm.x) * s - (me.y - bm.y) * c) / 2;
    v.dist = Math.min(34, Math.max(W3.DIST + deep, (wide + 1.6) * f / half + deep * 0.4)); v.lat = DEFM ? 0.6 + 1.6 * clamp(1 - wide / 3, 0, 1) : 0.6; v.yaw = yaw; v.h = DEFM ? 11.5 : 10.5;
    /* and if that does not hold you both, the one that does */
    var two = W3.behind(at.x, at.y, v), b = W3.holds(two, [me, bm], v);
    if (!b || b.x0 < 2 || b.x1 > Ly.w - 2 || b.y1 > Ly.feet + 3) two = wideShot([me, bm]);
    return { c: two, rate: DEFM && kind !== 'steal' ? 6 : 4, me: me };
  }
  /* THE CAMERA LEADS THE DRIBBLE. It used to trail him: going across at a run put
     you on the edge of the picture you were running at, with the floor you had
     left behind you taking up the rest. PAN is where he is carried instead, in the
     picture's pixels off the middle, against the way he is going: up to an eighth
     of it. The camera steps sideways to keep him there, and a step sideways
     changes nobody's distance, so nobody changes size. It comes up slowly, goes
     back slower, and is gone as the camera comes in for a shot. AIM turns the view
     with him: it looks at the rim from where he will be in a third of a second. */
  var PAN = 0, AIM = null;
  function lead(dt){
    if (DEFM || REDUCED || phase !== 'play') { PAN += (0 - PAN) * Math.min(1, dt * 3); AIM = null; return; }
    var m = st.off[0], D = W3.dirs(CAM || { yaw: 0 }), live = haveBall() && !(st.move && st.move.id !== 'burst'), v = live && !IN.holding ? (m.vx || 0) * D.rx + (m.vy || 0) * D.ry : 0;
    /* a shot has its own place to stand (over his shoulder): the slide goes as it comes in */
    if (IN.holding) PAN += (0 - PAN) * Math.min(1, dt * 5);
    else { var want = Math.abs(v) < 4 ? 0 : -clamp((v - (v > 0 ? 4 : -4)) / 9, -1, 1) * Ly.w * (Ly.desk ? 0.1 : 0.125); PAN += (want - PAN) * Math.min(1, dt * (Math.abs(want) > Math.abs(PAN) ? 3.2 : 1.9)); }
    var ax = live ? clamp(m.vx || 0, -14, 14) * 0.3 : 0, ay = live ? clamp(m.vy || 0, -14, 14) * 0.3 : 0;
    if (!AIM) AIM = { x: 0, y: 0 }; if (!IN.holding) { var ka = Math.min(1, dt * 3.5); AIM.x += (ax - AIM.x) * ka; AIM.y += (ay - AIM.y) * ka; }
  }
  /* (from where the camera is looking NOW, so a turn it is still making never throws
     him off the side, and his distance is eased on its own) */
  function carry(m, dt, k){
    var most = Ly.w * (Ly.desk ? 0.1 : 0.125), p = W3.project(CAM, m.x, m.y, 0), D = W3.dirs(CAM), want = Ly.w / 2 - W3.LAT * p.s * (1 - Math.min(1, Math.abs(PAN) / most)) + PAN;
    var off = (p.x - want) / p.s * (1 - Math.exp(-16 * dt)), on = (p.d - W3.DIST) * k;
    CAM.x = clamp(CAM.x + D.rx * off + D.fx * on, -3.5 - W3.XB, W3.XB + 3.5); CAM.y += D.ry * off + D.fy * on;
  }
  /* he and all of him in the picture, whatever the easing is behind on */
  function keepIn(m, low){
    for (var n = 0; n < 2; n++) {
      var p = W3.project(CAM, m.x, m.y, 0), D = W3.dirs(CAM), hw = 2.1 * p.s, off = p.x - hw < 2 ? p.x - hw - 2 : p.x + hw > Ly.w - 2 ? p.x + hw - Ly.w + 2 : 0;
      if (off) { CAM.x += D.rx * off / p.s; CAM.y += D.ry * off / p.s; }
      if (p.y > low) { var need = CAM.f * CAM.h / Math.max(20, low - CAM.hy) - p.d; CAM.x -= D.fx * need; CAM.y -= D.fy * need; }
    }
  }
  function mid(a, b){ return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  function cameraTo(men, dt){
    if (REDUCED) return CAM || (CAM = stillCamera(Ly));
    lead(dt);
    var w = wanted(men, dt), c = w.c;
    if (!CAM) CAM = Object.assign({}, c);
    var k = 1 - Math.exp(-w.rate * dt), ky = 1 - Math.exp(-Math.min(w.rate, 4.2) * dt);
    var led = w.mine && !DEFM && !IN.holding && phase === 'play';
    if (!led) ['x', 'y'].forEach(function(q){ CAM[q] += (c[q] - CAM[q]) * k; });
    ['h', 'f', 'hy', 'yaw', 'cx', 'big'].forEach(function(q){ CAM[q] += (c[q] - CAM[q]) * (c.ok ? k : ky); });
    if (phase === 'result' && w.star) keepIn(w.star, Ly.h - 5);
    if (phase === 'play' || phase === 'ready') {
      if (led) carry(w.me, dt, k);
      CAM.yaw = W3.keepRim(CAM);
      /* and you, head to foot, inside the picture and over the controls */
      if (kind === 'steal' && st.ai && st.ball.at === 1) keepIn(men[1], Ly.feet + 3);
      keepIn(w.me, Ly.feet + 3);
    }
    if (KICK > 0) KICK = Math.max(0, KICK - dt);
    return CAM;
  }
  /* the camera as it is drawn: a dunk and a block knock it, in whole pixels */
  function shaken(c){ return KICK > 0 ? Object.assign({}, c, { hy: c.hy + Math.round(Math.sin(KICK * 70) * KICK * 14) * W.u }) : c; }

  /* ── drawing ── */
  /* THE FRAME A POSE IS DRAWN IN. poseOf says what he is doing; this is how far
     through it he is: the half steps of a stride and of a dribble, and for a
     beat after he changes, the frame between the two (courtman.js, between). */
  function frameOf(a, pose){
    var m = /^(run|jog|slide|drun)(\d)([ud]?)(-?)$/.exec(pose), u = IN.dribble % 1;
    if (REDUCED) return pose;
    if (m) { var n = m[1] === 'slide' ? 4 : 6, f = ((a.ph * n) % n + n) % n, b = bounce(); pose = m[1] + m[2] + (Math.floor(f) === +m[2] && f % 1 >= 0.5 ? '.5' : '') + (m[3] && b > 0.28 && b < 0.62 ? 'm' : m[3]) + m[4]; }
    else if (m = /^(dribble|tall|low)\d/.exec(pose)) pose = m[1] + (u < 0.06 || u > 0.94 ? '0' : u < 0.18 ? '0.5' : u < 0.3 ? '1' : u < 0.42 ? '1.5' : u < 0.58 ? '2' : u < 0.7 ? '2.5' : u < 0.82 ? '3' : '3.5') + (/-$/.test(pose) ? '-' : '');
    /* a shot is held as long as you hold it, so its frames go by the meter */
    else if (IN.holding && a === anim.off[0] && /^shot[012]$/.test(pose)) { var h = IN.pos; pose = h < 0.1 ? 'shot0' : h < 0.25 ? 'shot0>shot1' : h < 0.42 ? 'shot1' : h < 0.6 ? 'shot1>shot2' : 'shot2'; }
    return CM.between(a.fr || (a.fr = {}), pose, performance.now() / 1000);
  }
  /* who is where, in what frame, this instant */
  function menNow(){
    var men = [];
    ['off', 'def'].forEach(function(side){ for (var i = 0; i < 5; i++) { var a = anim[side][i], pl = placeOf(side, i); men.push({ side: side, i: i, id: side + i, k: kitOf(side, i), pose: frameOf(a, poseOf(side, i)), face: a.face + (a.spin || 0), x: pl.x, y: pl.y, jump: pl.jump }); } });
    return men;
  }
  /* what the basket is doing: a net that snaps, a rim that shakes, gold on a green */
  function hoopNow(){
    var goes = out && (out.goes != null ? out.goes : out.made), H = { snap: 1, shake: 0, gold: FX.flash > 0, through: false, clock: clockWord(), hot: st.clock <= 0 };
    if (out && phase !== 'play' && goes && resT > out.fly && resT < out.fly + 0.35) { H.snap = resT < out.fly + 0.12 ? 1.35 : 0.8; H.through = true; if (out.dunk && !REDUCED) H.shake = Math.floor(resT * 30) % 2 ? 1 : -1; }
    return H;
  }
  /* THE BALL is a spot in the building, or a hand it is in: { x, y, z } or
     { in: who, hand: 1, -1 or 2, down: how far a dribble is to the floor }. */
  function spot(b, drawn){
    if (!b) return null;
    if (b.in == null) return b;
    var m = drawn[b.in]; if (!m) return null;
    var h = m.hand(b.hand || 1), lift = b.hand === 2 ? 0.25 : b.top ? 0.45 : -0.38;
    if (b.down != null) return { x: h.x, y: h.y, z: (h.z - 0.42) * (1 - b.down) + 0.47 * b.down, by: h.behind ? -0.4 : 0.6 };
    return { x: h.x, y: h.y, z: h.z + lift, by: h.behind ? -0.4 : 0.6 };
  }
  /* the picture: the building, the marks on the floor, then everybody far to
     near with the basket and the ball at their own depth */
  var TURN = 0, THIN = false;
  function paintScene(men, ball, hs, cam, marks){
    var goes = out && (out.goes != null ? out.goes : out.made) && phase !== 'play' && resT > out.fly, ours = out && phase !== 'play' && out.made && resT > (out.land || 0), wild = (goes && !DEFM || ours) && !o.road, now = performance.now() / 1000;
    W.begin(cam, { t: now, up: wild && !REDUCED ? clamp(1.2 - (resT - (out.land || 0)) * 0.18, 0.3, 1) : 0 });
    if (!REDUCED) W.flashes(now, wild ? 5 : 1);
    var big = cam.big || 1, drawn = {}, q = null;
    men.forEach(function(m){ W.shadow(m.x, m.y, 1.25 * big, m.jump); });
    if (marks) marks();
    /* the replay is shot from the side: whoever stands between that camera and the
       man it is on would be half a body across the bottom of the picture */
    if (!marks && RP) { var sr = men.filter(function(m){ return m.id === RP.who; })[0], sd = sr ? W3.project(cam, sr.x, sr.y, 0).d : 0; men = men.filter(function(m){ return m === sr || W3.project(cam, m.x, m.y, 0).d > sd * 0.78; }); }
    /* whoever is asked first is likeliest to get a new frame painted, so it goes round */
    var turn = TURN++ % men.length; men.slice(turn).concat(men.slice(0, turn)).forEach(function(m){ drawn[m.id] = W.man(m.k, m.pose, m.x, m.y, m.jump, m.face, { big: big, id: m.id, first: m.id === ME }); });
    /* somebody between the camera and you is seen through, a pixel in two, and
       three in four once he is so near that he would cover you whole (never the
       man you guard: you are reading him, and he is solid but for where you are) */
    var me = drawn[out && phase !== 'play' && drawn[STAR] ? STAR : ME];
    if (me && marks) men.forEach(function(m){ var d = drawn[m.id]; if (d && d !== me && (d.d < me.d - 0.8 && Math.abs(d.x - me.x) < (d.h + me.h) * 0.27 || out && d.d < me.d * 0.62)) d.mesh = m.id !== ME && !(DEFM && m.side === 'off') && d.d < me.d * 0.86 ? 2 : 1; if (d && d.mesh === 1 && DEFM && m.side === 'off' && phase === 'play') d.under = me; });
    /* chasing a man down you are on the line from the camera to him: you are seen
       through while you cover him, or there is nothing to read */
    if (DEFM && kind === 'block' && marks && phase === 'play' && me && drawn.off0 && me.d < drawn.off0.d) { var ov = Math.abs(me.x - drawn.off0.x) / me.h; THIN = ov < (THIN ? 0.3 : 0.2); if (THIN) me.mesh = 1; }
    if (ball) { q = spot(ball, drawn); if (q) { W.shadow(q.x, q.y, 0.5 * big, q.z * 0.6); var bp = W.ball(q.x, q.y, q.z, Math.floor(now * 11), q.by, 0.47 * big); if (bp) q = { x: q.x, y: q.y, z: q.z, px: bp.x, py: bp.y, s: bp.s }; } }
    var hp = W.hoop(hs); RIMS = hp.s;
    W.flush();
    return { drawn: drawn, hp: hp, ball: q };
  }

  var SEEN = null, HAD = null;
  function draw(){
    var playing = phase === 'play' || phase === 'ready', men = menNow(), cam = shaken(cameraTo(men, fdt)), by = {};
    men.forEach(function(m){ by[m.id] = m; });
    /* the ball first: going down on a green it turns the rim gold in this frame */
    var ball = ballNow();
    if (FX.flash > 0) FX.flashed++;
    var hs = hoopNow(), tg = playing && haveBall() && !IN.holding ? target() : 0, mine = by[ME], big = cam.big || 1;
    var pic = paintScene(men, ball, hs, cam, function(){
      /* the pass: who it goes to, and how safe the lane is, before you let go */
      if (tg) {
        var tm = by['off' + tg], safe = P.laneSafe ? P.laneSafe(st, tg) : 1, col = safe >= 0.85 ? '#3ecf8e' : safe >= 0.6 ? '#ffd166' : '#ff4b4b';
        var ld = OWN ? P.leadOf(st, tg) : tm;
        W.path(mine.x, mine.y, ld.x, ld.y, col, REDUCED ? 0 : performance.now() / 160);
        W.ring(tm.x, tm.y, 1.6 * big, col);
        root.setAttribute('data-target', String(tg)); root.setAttribute('data-safe', safe.toFixed(2)); root.setAttribute('data-lane', col);
      } else root.removeAttribute('data-target');
      /* on defense: the man who is yours, in their colour, so you know who to stay with */
      if (DEFM && playing) { var mm = by['off' + (st.pick && st.gd[0] === st.pick.k ? st.pick.k : st.ai ? st.ai.who : st.gd[0])]; if (mm) { var got = kind === 'block' && hyp(mm.x - mine.x, mm.y - mine.y) < 3.2; W.ring(mm.x, mm.y, 1.5 * big, got ? '#3ecf8e' : '#ff9f6b', !got); } }
      if (DEFM && playing) floorRead(mine);
      /* you: a gold ring on the floor */
      if (!(out && out.thief != null)) W.ring(mine.x, mine.y, 1.6 * big, '#ffd166');
    });
    var drawn = pic.drawn, md = drawn[ME], cssOf = Ly.cell / Ly.dpr;
    SEEN = { drawn: drawn, hp: pic.hp, ball: pic.ball, cam: cam }; if (pic.ball) HAD = pic.ball;
    root.setAttribute('data-drawn', String(Object.keys(drawn).filter(function(k){ return drawn[k]; }).length));
    if (FX.flash > 0) FX.flash--;
    if (md) meAt = { x: md.x * cssOf, y: (md.top - 3) * cssOf };
    if (md && FX.wordAt && !fbk.hidden && fbk.classList.contains('rise')) wordOver(meAt);
    /* over their heads: who is open, and you */
    if (playing && !DEFM) for (var j = 1; j < 5; j++) { var d = drawn['off' + j]; if (d && (OWN ? P.passLook(st, j) : P.openOf(st, st.off[j])) > 0.3) { var u1 = W.u, e = Math.max(2 * u1, Math.round(d.h / 14)); W.rect(d.x - e / 2 - u1, d.top - e - 3 * u1, e + 2 * u1, e + 2 * u1, '#120c1a'); W.rect(d.x - e / 2, d.top - e - 2 * u1, e, e, '#3ecf8e'); } }
    /* WHAT THE MAN ON YOU IS DOING, over his head: an arrow the way he leans, ! for
       a hand at the ball, up as he backs off, down as he pushes back */
    if (OWN && playing && !DEFM && haveBall() && !IN.holding) { var S = P.stanceOf(st), dd = drawn['def' + st.on]; if (dd) mark(S.id, S.dir, dd.x, dd.top - 4 * W.u); root.setAttribute('data-stance', S.id); }
    /* on defense: the beat the ball is there to be had */
    if (DEFM && playing && st.kind === 'stop' && st.ai && st.ai.exposed > 0 && !st.shot && st.gd[0] === 0 && drawn.off0) mark('reach', 0, drawn.off0.x, drawn.off0.top - 4 * W.u);
    if (DEFM && playing) headRead(drawn);
    if (md && playing && OWN) legs(md);
    /* the arrow goes while a shot is up: the ball is where it was */
    if (md && playing && !IN.holding) W.tri(md.x, md.top - 3 * W.u + (REDUCED ? 0 : Math.round(Math.sin(performance.now() / 180) * W.u)), 5, '#ffd166');
    /* the man you would pass to, off the side of the picture: a flag at the edge says where */
    var td = tg && drawn['off' + tg];
    if (tg && (!td || td.x < 4 || td.x > Ly.w - 4)) {
      var D = W3.dirs(cam), tm2 = by['off' + tg], left = (tm2.x - cam.x) * D.rx + (tm2.y - cam.y) * D.ry < 0, col2 = root.getAttribute('data-lane') || '#3ecf8e', fl = 7 * W.u, fy = Math.round(clamp(td ? td.y - td.h * 0.5 : Ly.feet - 30 * W.u, Ly.top / Ly.cell + fl * 2, Ly.bot / Ly.cell - fl * 2));
      for (var z = -fl; z <= fl; z++) { var ln = fl + 1 - Math.abs(z); W.rect(left ? 2 : Ly.w - 2 - ln - 1, fy + z, ln + 1, 1, '#120c1a'); if (ln > 2) W.rect(left ? 3 : Ly.w - 2 - ln + 1, fy + z, ln - 2, 1, col2); }
      root.setAttribute('data-flag', left ? 'l' : 'r');
    } else root.removeAttribute('data-flag');
    meter(md);
    sparks();
    W.end();
    if (phase === 'play' && WARM.length && !W3.spent()) warmSome(WARM, 0);
    keepFilm(men, ball, hs);
    if (phase === 'result' && resT >= out.land + 0.9) { if (canReplay()) startReplay(); else showEnd(); }
  }
  /* a mark over a man's head, a few whole pixels, dark round the edge */
  function mark(id, dir, x, y){
    var u = W.u, n = 6, i, c = { lean: '#ff9f6b', reach: '#ff4b4b', back: '#8ff0c2', push: '#ffd166', stop: '#ff4b4b', screen: '#b9a7ff' }[id];
    if (!c) return;
    x = Math.round(x); y = Math.round(Math.max(Ly.top / Ly.cell + n * 2.4 * u, y));
    /* rows (or columns) of one arrow, the dark ones first and a pixel bigger */
    var r = function(a0, b0, w, h, col){ W.rect(x + a0 * u, y + b0 * u, w * u, h * u, col); };
    if (id === 'stop' || id === 'screen') { [-5, 2].forEach(function(q){ r(q - 1, -n * 2 + 1, 5, n * 2, '#120c1a'); r(q, -n * 2 + 2, 3, n * 2 - 2, c); }); if (id === 'screen') r(-5, -n - 2, 10, 3, c); return; }
    if (id === 'reach') { r(-2, -n * 2 - 1, 5, n * 2 + 2, '#120c1a'); r(-1, -n * 2, 3, n + 1, c); r(-1, -3, 3, 3, c); return; }
    for (var k = 0; k < 2; k++) for (i = k ? 0 : -1; i < (k ? n : n + 1); i++) {
      var g = k ? 0 : 1, col = k ? c : '#120c1a', half = i + g;
      if (id === 'back') r(-half, i - n, half * 2 + 1, 1, col);
      else if (id === 'push') r(-half, -i - 1, half * 2 + 1, 1, col);
      else r(dir * (n * 2 - 1 - i), -n - half, 1, half * 2 + 1, col);
    }
  }
  /* WHAT THERE IS TO READ ON DEFENSE, on the floor. The two ways round a screen,
     from where you stand, each with its name; and the lane a pass is going to
     take: green when you can get a hand on it from here, gold when you cannot,
     red when he can see you leaning. */
  function floorRead(me){
    var run = REDUCED ? 0 : performance.now() / 160, p = st.pick;
    if (p && p.pos && (p.phase === 'set' || p.phase === 'go') && !p.way) ['over', 'under'].forEach(function(w){ var q = P.pickPath(st, w), c = w === 'over' ? '#ff9f6b' : '#8ff0c2'; W.path(me.x, me.y, q[0].x, q[0].y, c, run); W.path(q[0].x, q[0].y, q[1].x, q[1].y, c, run); });
    if (kind === 'steal' && !st.ai && P.laneOf) { var ln = P.laneOf(st), A = st.off[0], M = st.off[1]; if (st.ball.fly && st.ball.fly.how === 'lob') { var u = 0.8, x = A.x + (M.x - A.x) * u, y = A.y + (M.y - A.y) * u; W.ring(x, y, 1.5, '#ffd166'); } else W.path(A.x, A.y, M.x, M.y, ln.seen > 0 ? '#ff4b4b' : ln.good ? '#3ecf8e' : '#ffd166', run); }
  }
  /* and over their heads: the names of the two ways, who has seen you, the step
     before a real pass, and which way the runner is going to finish */
  var READ = '';
  function headRead(drawn){
    var p = st.pick, u = W.u, r = p && p.pos && (p.phase === 'set' || p.phase === 'go') && !p.way ? 'screen' : kind === 'steal' && !st.ai ? (st.swing.cheat > 0 ? 'seen' : st.swing.step && !st.swing.thrown ? 'step' : st.ball.fly ? 'pass' : 'lane') : kind === 'block' && LOOKT > 0 ? st.ai.fin : '';
    if (READ !== r) { READ = r; root.setAttribute('data-read', r); }
    if (p && p.pos && (p.phase === 'set' || p.phase === 'go') && !p.way) {
      var sd = drawn['off' + p.k]; if (sd) mark('screen', 0, sd.x, sd.top - 4 * u);
      ['over', 'under'].forEach(function(w){ var q = P.pickPath(st, w)[1], s0 = W3.project(SEEN.cam, q.x, q.y, 0), t = w.toUpperCase(), n = t.length * 5 * u; if (s0.d < 4) return; var x = Math.round(clamp(s0.x - n / 2, 3 * u, Ly.w - n - 3 * u)), y = Math.round(s0.y + 2 * u); W.rect(x - 2 * u, y - 2 * u, n + 3 * u, 9 * u, '#120c1a'); W.digits(t, x, y, u, w === 'over' ? '#ff9f6b' : '#8ff0c2'); });
    }
    if (kind === 'steal' && !st.ai && drawn.off0) { if (st.swing.cheat > 0) mark('reach', 0, drawn.off0.x, drawn.off0.top - 4 * u); else if (st.swing.step && !st.swing.thrown && drawn.off1) mark('lean', drawn.off1.x > drawn.off0.x ? 1 : -1, drawn.off0.x, drawn.off0.top - 4 * u); }
    if (kind === 'block' && LOOKT > 0 && drawn.off0) { if (st.ai.fin === 'side') mark('lean', st.ai.side, drawn.off0.x, drawn.off0.top - 4 * u); else if (st.ai.fin === 'stop') mark('stop', 0, drawn.off0.x, drawn.off0.top - 4 * u); else mark('back', 0, drawn.off0.x, drawn.off0.top - 4 * u); }
  }
  /* THE LEGS, under your feet, while they are not full: green, gold, then red */
  function legs(md){
    var v = st.stamina; if (v == null || v > 0.97) return;
    var u = W.u, w = Math.round(md.h * 0.42), x = Math.round(md.x - w / 2), y = Math.round(Math.min(md.fy + 5 * u, Ly.h - 4 * u));
    W.rect(x - u, y - u, w + 2 * u, 4 * u, '#120c1a'); W.rect(x, y, Math.max(u, Math.round(w * v)), 2 * u, st.tired || v < 0.25 ? '#ff4b4b' : v < 0.55 ? '#ffd166' : '#3ecf8e');
  }
  /* which side of you the meter goes: the one with fewer men behind it, picked
     as the shot goes up and kept to the end, so it never hops across you */
  var MSIDE = 0, MFOR = 0;
  function meterSide(md, mw){
    if (MSIDE && MFOR === IN.shotN) return MSIDE;
    MFOR = IN.shotN; var c = [0, 0], w = md.h * 0.3 + mw;
    Object.keys(SEEN.drawn).forEach(function(id){ var d = SEEN.drawn[id]; if (!d || d === md) return; [-1, 1].forEach(function(s, k){ var q = md.x + s * (md.h * 0.36 + mw / 2); c[k] += Math.max(0, w - Math.abs(d.x - q)); }); });
    var hx = SEEN.hp ? SEEN.hp.x : 0; if (Math.abs(md.x + md.h * 0.36 - hx) < 3.6 * SEEN.hp.s) c[1] += w; if (md.x - md.h * 0.36 - mw < 3) c[0] += w * 2; if (md.x + md.h * 0.36 + mw > Ly.w - 3) c[1] += w * 2;
    return MSIDE = c[1] < c[0] ? 1 : -1;
  }
  /* the shot meter, beside you while you hold */
  function meter(md){
    if (DEFM || !md || !(IN.holding || (phase === 'result' && resT < 0.35 && out && out.shooter === 0))) return;
    var u2 = W.u, mh = Math.round(clamp(md.h * 0.62, 24 * u2, 90 * u2)), mw = Math.max(4, Math.round(mh / 9)), side = meterSide(md, mw), mx = Math.round(side < 0 ? md.x - md.h * 0.36 - mw : md.x + md.h * 0.36), my = Math.round(clamp(md.fy - md.h * 0.95, Ly.top / Ly.cell + 4, Ly.feet - mh)), pos = IN.holding ? IN.pos : (IN.relPos || 0), y = function(q){ return Math.round(my + mh * (1 - q)); };
    mx = clamp(mx, 3 * u2, Ly.w - mw - 3 * u2);
    W.rect(mx - 2 * u2, my - 2 * u2, mw + 4 * u2, mh + 4 * u2, '#120c1a'); W.rect(mx - u2, my - u2, mw + 2 * u2, mh + 2 * u2, '#f4f6fb'); W.rect(mx, my, mw, mh, '#1b2036');
    var z0 = HOLD_C - IN.zone, z1 = HOLD_C + IN.zone, c0 = HOLD_C - IN.zone * 0.3, c1 = HOLD_C + IN.zone * 0.3;
    W.rect(mx, y(pos), mw, my + mh - y(pos), '#7f8bb3');
    W.rect(mx, y(z1), mw, Math.max(1, y(z0) - y(z1)), '#3ecf8e'); W.rect(mx, y(c1), mw, Math.max(1, y(c0) - y(c1)), '#ffd166');
    W.rect(mx - 2 * u2, y(pos) - u2, mw + 4 * u2, 3 * u2, '#120c1a'); W.rect(mx - 2 * u2, y(pos), mw + 4 * u2, u2, '#ffffff');
  }

  /* where the ball is this instant */
  function ballNow(){
    if (out && phase !== 'play') return resultBall();
    if (st.board) return onArc(arcOf(), st.board.t);
    if (st.ball.fly) {
      var f = st.ball.fly, u = clamp(f.t / f.dur, 0, 1), A = st.off[f.from], C2 = f.at || st.off[f.to], h0 = f.z0 || (f.z0 = { x: A.x, y: A.y, z: 4.4 });
      /* off the floor, two thirds of the way there; or over the top of everybody */
      if (f.how === 'bounce') { var bu = u < 0.62 ? u / 0.62 : (u - 0.62) / 0.38; return { x: h0.x + (C2.x - h0.x) * u, y: h0.y + (C2.y - h0.y) * u, z: u < 0.62 ? h0.z + (0.47 - h0.z) * bu * bu : 0.47 + (3.4 - 0.47) * (1 - (1 - bu) * (1 - bu)) }; }
      if (f.how === 'lob') { var hi = hyp(C2.x - P.RIM.x, C2.y - P.RIM.y) < 8 ? 9.6 : 6.4; return { x: h0.x + (C2.x - h0.x) * u, y: h0.y + (C2.y - h0.y) * u, z: h0.z + 1.6 * (1 - u) + (hi - h0.z) * u + Math.sin(u * Math.PI) * 5.5 }; }
      return { x: h0.x + (C2.x - h0.x) * u, y: h0.y + (C2.y - h0.y) * u, z: h0.z + (4.4 - h0.z) * u + Math.sin(u * Math.PI) * 1.1 };
    }
    var i = st.ball.at, id = 'off' + i, a = anim.off[i];
    if (i === 0 && IN.holding) return { in: id, hand: st.gather && (st.gather.hit || IN.pos >= (st.gather.side ? 0.7 : 0.62)) ? 1 : 2, top: IN.pos > 0.52 };
    /* a spin drags it round on his hip, and a drop step turns with it */
    if (i === 0 && st.move && (st.move.as === 'spin' || st.move.id === 'drop' && st.move.t <= st.move.dur * 0.7)) return { in: id, hand: st.move.side > 0 ? -1 : 1 };
    if (DEFM && kind === 'steal' && i === 0 && st.swing && !st.swing.thrown && (st.swing.step || st.swing.faked && st.t - st.swing.fakeAt < 0.34)) return { in: id, hand: 2 };
    if (DEFM && st.shot && st.shot.who === i) return { in: id, hand: st.shot.zone === 'rim' && st.shot.t >= 0.12 ? 1 : 2, top: true };
    if (i === 0 && st.move && (st.move.id === 'fake' || st.move.id === 'stepback' || st.move.id === 'drop' && st.move.t > st.move.dur * 0.7)) return { in: id, hand: 2 };
    if (i === 0 && a.crossed != null && a.crossed < 0.15) return a.crossed < 0.07 ? { in: id, hand: a.from, down: 0.55 } : { in: id, hand: 2, down: 0.8 };
    if (i === 0 && st.backing) return { in: id, hand: 1, down: bounce() };
    if (i === 0 || DEFM) return { in: id, hand: a.hand, down: bounce() };
    return { in: id, hand: 2 };
  }

  /* ── the replay ──
     A make, a block or a pick is shown again, once, and slow: the frames that
     were just drawn, kept as who stood where, and drawn again from the side of
     the floor, the way a broadcast would have had it. A press skips it. Reduced
     motion never sees one, and neither does a phone that is under 20 frames a
     second: it goes on to the result. */
  var FILM = [], RP = null;
  function keepFilm(men, ball, hs){
    if (REDUCED || (phase !== 'play' && phase !== 'result')) return;
    var t = phase === 'play' ? -st.clock : resT, tag = phase === 'play' ? 0 : 1, l = FILM[FILM.length - 1];
    if (l && l.tag === tag && t - l.t < 0.012) return;
    FILM.push({ tag: tag, t: t, men: men, ball: ball, hs: hs });
    if (FILM.length > 260) FILM.splice(0, 60);
  }
  function canReplay(){ return !REDUCED && slow < 0.05 && !!(out && out.made && (out.e.kind === 'shot' || out.thief != null)) && FILM.length > 20; }
  /* the side camera: over the near sideline, looking across at the play. It
     stands on the side the play is not on, and pans with the ball to the rim. */
  function sideCamera(at, dist, side){
    var h = 13, f = Ly.man * (Ly.desk ? 0.8 : 1.12) * dist / 6.6, x = side * Math.min(W3.XB - 2, dist), yaw = Math.atan2(at.x - x, (at.y + dist * 0.42) - at.y);
    return { side: 1, x: x, y: at.y + dist * 0.42, h: h, yaw: yaw, f: f, cx: Ly.w / 2, hy: Ly.h * (Ly.desk ? 0.56 : 0.62) - f * (h - 5) / Math.hypot(at.x - x, dist * 0.42) };
  }
  function startReplay(){
    var end = -st.clock, film = [];
    FILM.forEach(function(f){ var t = f.tag ? f.t : f.t - end; if (t >= -0.55 && t <= out.land + 0.42) film.push({ t: t, men: f.men, ball: f.ball, hs: f.hs }); });
    if (film.length < 8) return showEnd();
    phase = 'replay';
    var span = film[film.length - 1].t - film[0].t, w = out.thief != null ? 'def' + out.thief : 'off' + out.shooter, s0 = film[0].men.filter(function(m){ return m.id === w; })[0];
    RP = { film: film, t: -0.16, rate: Math.max(0.55, span / 2.3), span: span, at: 0, cam: null, who: w, side: s0 && s0.x > 0 ? -1 : 1 };
    callEl.textContent = '';
    fbk.hidden = true;
    root.classList.add('rep');
  }
  function drawReplay(dt){
    RP.t += dt * RP.rate;
    if (RP.t >= RP.span + 0.05) return endReplay();
    var want = RP.film[0].t + Math.max(0, RP.t);
    while (RP.at < RP.film.length - 1 && RP.film[RP.at + 1].t <= want) RP.at++;
    var f = RP.film[RP.at], star = f.men.filter(function(m){ return m.id === RP.who; })[0], on = out.thief != null || !f.ball ? star : f.ball.in != null ? star : { x: f.ball.x, y: f.ball.y }, at = { x: (star.x + on.x) / 2, y: (star.y + on.y) / 2 };
    if (out.e.kind === 'shot') at = { x: (star.x + (P.RIM.x - star.x) * clamp((want + 0.3) / Math.max(0.4, out.fly), 0, 1) * 0.85), y: star.y + (P.RIM.y - star.y) * clamp((want + 0.3) / Math.max(0.4, out.fly), 0, 1) * 0.85 };
    var c = sideCamera(at, 25, RP.side);
    if (!RP.cam) RP.cam = c; else { var k = 1 - Math.exp(-7 * dt); ['x', 'y', 'yaw', 'f', 'hy'].forEach(function(q){ RP.cam[q] += (c[q] - RP.cam[q]) * k; }); }
    var pic = paintScene(f.men, f.ball, f.hs, RP.cam, null);
    SEEN = { drawn: pic.drawn, hp: pic.hp, ball: pic.ball, cam: RP.cam };
    W.end();
  }
  function endReplay(){ if (phase !== 'replay') return; root.classList.remove('rep'); RP = null; phase = 'result'; showEnd(); }
  root.addEventListener('pointerdown', function(){ if (phase === 'replay' && RP && RP.t > 0.1) endReplay(); });

  /* THE SHOT, going in or out as the engine said, a teammate's shot, a steal:
     the ball in the building, in feet, from the hand it left to the floor */
  function resultBall(){
    var e = out.e, RX = P.RIM.x, RY = P.RIM.y, RZ = W3.RIMZ, t = resT, u;
    /* the backdoor pass: out of his hands as the cutter goes, and into his on the run */
    if (out.cut) {
      u = cutU(); if (u < 0.3) return { in: 'off0', hand: 2 };
      if (u > 0.85) return { in: 'off' + out.cut.to, hand: 2 };
      var pa = st.off[0], pu = (u - 0.3) / 0.55, cx = out.cut.x0 + (out.cut.x1 - out.cut.x0) * 0.85, cy = out.cut.y0 + (out.cut.y1 - out.cut.y0) * 0.85;
      return { x: pa.x + (cx - pa.x) * pu, y: pa.y + (cy - pa.y) * pu, z: 4.4 + Math.sin(pu * Math.PI) * 1.6 };
    }
    if (e.kind === 'shot') {
      /* where it left his hand: the spot it was last drawn */
      if (!out.from) { var s0 = placeOf('off', e.who); out.from = HAD && e.who === (st.ball.at == null ? e.who : st.ball.at) ? { x: HAD.x, y: HAD.y, z: Math.max(HAD.z, 6) } : { x: s0.x, y: s0.y, z: 7.4 }; }
      var F = out.from, fly = out.fly;
      /* pinned: it never gets there. It comes off your hand and away. */
      if (out.blocked && t >= fly * 0.3) {
        var kb = Math.min(1, (t - fly * 0.3) / 0.6), bx = F.x + (RX - F.x) * 0.3, by = F.y + (RY - F.y) * 0.3, bz = F.z + (RZ - F.z) * 0.3 + 1;
        if (!out.called) { out.called = 1; callEl.className = 'ps-call g'; callEl.textContent = out.call; SND().cue('clank'); if (!REDUCED) KICK = 0.28; if (!o.road) SND().cue('roar'); }
        return { x: bx + kb * 9 * (F.x < RX ? -1 : 1), y: by + kb * 9, z: bz * (1 - kb) + 0.5 * kb + Math.sin(kb * Math.PI) * 2.5 };
      }
      if (t < fly && out.arc) return onArc(out.arc, st.board.dur + t);
      if (t < fly) {
        if (out.dunk) return { in: 'off' + e.who, hand: e.oop && t < fly * 0.45 ? 2 : 1, top: true };
        u = t / fly;
        var far = hyp(F.x - RX, F.y - RY), ap = out.layup ? 1.6 : out.hook ? 4 : clamp(3 + far * 0.2, 3.5, 8.5);
        return { x: F.x + (RX - F.x) * u, y: F.y + (RY - F.y) * u, z: F.z + (RZ + 0.3 - F.z) * u + 4 * ap * u * (1 - u) };
      }
      var k2 = t - fly, goes = out.goes != null ? out.goes : out.made;
      if (!out.called) {
        out.called = 1; callEl.className = 'ps-call ' + (out.made ? 'g' : 'b'); callEl.textContent = out.call; SND().cue(goes ? 'swish' : 'clank');
        if (out.green && goes && SEEN) burst(SEEN.hp.x, SEEN.hp.y);
        /* the building: its own team's basket brings it up out of its seats */
        if (out.made) { if (!o.road) SND().cue('roar'); if (!REDUCED && (out.dunk || out.green)) KICK = out.dunk ? 0.3 : 0.16; }
        else if (!o.road) SND().cue('groan');
      }
      if (goes) {
        if (k2 < 0.24) return { x: RX, y: RY, z: RZ - k2 / 0.24 * 2.2, by: 0 };
        u = Math.min(1, (k2 - 0.24) / 0.34); if (u < 1) return { x: RX, y: RY + u * 0.6, z: 7.8 * (1 - u * u) + 0.47 * u * u };
        u = Math.min(1, (k2 - 0.58) / 0.5); return { x: RX + u * 1.4, y: RY + 0.6 + u * 1.6, z: 0.47 + Math.abs(Math.sin(u * Math.PI)) * 2.4 * (1 - u * 0.5) };
      }
      var side = (B.hash(String(spec.seed) + 'm') % 2) ? 1 : -1; u = Math.min(1, k2 / 0.85);
      return { x: RX + side * (0.7 + u * 5), y: RY + u * 5.5, z: (RZ + 0.4) * (1 - u * u) + 0.47 * u * u + Math.sin(u * Math.PI) * 2.6 };
    }
    if (!out.called) { out.called = 1; callEl.className = 'ps-call ' + (out.made ? 'g' : 'b'); callEl.textContent = out.call; SND().cue('whistle'); }
    if (out.thief != null) {
      if (!out.from) out.from = HAD ? { x: HAD.x, y: HAD.y, z: HAD.z } : { x: st.off[0].x, y: st.off[0].y, z: 3 };
      u = clamp(resT / 0.3, 0, 1); var th = placeOf('def', out.thief);
      if (u >= 1) return { in: 'def' + out.thief, hand: 1, down: bounce() };
      return { x: out.from.x + (th.x - out.from.x) * u, y: out.from.y + (th.y - out.from.y) * u, z: out.from.z + (3.4 - out.from.z) * u };
    }
    return { in: 'off' + (st.ball.at == null ? 0 : st.ball.at), hand: 2 };
  }

  /* the checks: the camera, and where it has everybody, the ball and the
     glass, in the screen's own pixels, in the frame that was just drawn. A man
     is [left, top, right, bottom, how tall in CSS pixels, the side we see (0
     his back), how far off he is in feet, how tall he was painted in cells]. */
  function view(){ var c = CAM || { x: 0, y: 0, f: 1, yaw: 0, h: 0 }, f0 = REDUCED ? c.f : Ly.man * W3.DIST / 6.6; return { z: c.f / f0, x: c.x, y: c.y, yaw: c.yaw, h: c.h, asked: !!ASKED, open: OPEN ? OPEN.k : 0, big: c.big || 1 }; }
  function still(){ var c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.style.cssText = cv.style.cssText; try { c.getContext('2d').drawImage(cv, 0, 0); } catch (e) {} return c; }
  function look(){
    if (!SEEN) return { z: 1, x: 0, y: 0, yaw: 0, me: ME, men: {}, rim: null, hoop: null, ball: null };
    var q = Ly.cell, men = {}, s = SEEN.hp.s, S1 = SEEN;
    Object.keys(S1.drawn).forEach(function(id){ var d = S1.drawn[id]; men[id] = d ? [(d.x - d.h * 0.16) * q, (d.fy - d.h) * q, (d.x + d.h * 0.16) * q, d.fy * q].map(Math.round).concat([d.h * q / Ly.dpr, d.dir, +d.d.toFixed(2), d.ah]) : null; });
    var g1 = W3.project(S1.cam, -3, 4, 12.7), g2 = W3.project(S1.cam, 3, 4, 9);
    return { z: view().z, x: S1.cam.x, y: S1.cam.y, yaw: S1.cam.yaw, me: ME, men: men, rim: [Math.min(g1.x, g2.x) * q, Math.min(g1.y, g2.y) * q, Math.max(g1.x, g2.x) * q, Math.max(g1.y, S1.hp.y) * q].map(Math.round), hoop: [Math.round(S1.hp.x * q), Math.round(S1.hp.y * q)], ball: S1.ball && S1.ball.px != null ? [Math.round(S1.ball.px * q), Math.round(S1.ball.py * q)] : null };
  }
  function clockWord(){ var c = Math.max(0, st.clock); return c >= 10 ? c.toFixed(0) : c.toFixed(1); }
  var HUDPH = '';
  /* written only when it moves: a style set is a style worked out again */
  function setCd(b, v){ if (b._cd !== v) { b._cd = v; b.style.setProperty('--cd', v); } }
  function hud(){
    if (HUDPH !== phase) root.setAttribute('data-ph', HUDPH = phase);
    if (clkB._t !== (clkB._t = clockWord())) clkB.textContent = clkB._t;
    clkEl.classList.toggle('hot', st.clock < 3 && phase === 'play');
    tagEl.classList.toggle('gone', !(phase === 'ready' || phase === 'play' && st.t < 2.4));
    bShoot.classList.toggle('off', DEFM ? st.cool.contest > 0 : !haveBall());
    bPass.classList.toggle('off', DEFM ? st.cool.steal > 0 : !haveBall() && !(OWN && st.ball.at !== 0 && st.back < 1));
    if (bScr) bScr.classList.toggle('gone', !(st.screen.phase === 'come' && !st.screen.called && haveBall()));
    if (DEFM && kind === 'stop') { var bw = st.board ? 'Box out' : SHOOT_WORD; if (bShoot._w !== bw) { bShoot._w = bw; bShoot.firstChild.nodeValue = bw; bShoot.setAttribute('aria-label', bw); } if (st.board) bShoot.classList.toggle('off', !!st.boxed); }
    bMv.forEach(function(bt){
      var id = bt.getAttribute('data-mv'), c = (st.cool && st.cool[id]) || 0;
      /* Sprint shows the legs: it empties as you run and is dark while you are spent */
      if (id === 'burst') { setCd(bt, (1 - (st.stamina == null ? 1 : st.stamina)).toFixed(2)); bt.classList.toggle('cd', !!st.tired); bt.classList.toggle('dn', !!st.sprinting); return; }
      if (c > (cdMax[id] || 0)) cdMax[id] = c;
      if (c <= 0) cdMax[id] = 0;
      setCd(bt, cdMax[id] ? (c / cdMax[id]).toFixed(2) : '0');
      bt.classList.toggle('cd', c > 0);
      bt.classList.toggle('off', DEFM ? (id === 'double' && !!st.doubled) : id !== 'burst' && !haveBall());
    });
  }

  function stop(){
    if (dead) return;
    dead = true;
    if (B.rest) B.rest(false);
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
  var api = { st: st, root: root, stop: stop, phase: function(){ return phase; }, answer: function(){ return ans; }, result: function(){ return res; }, layout: function(){ return Ly; }, view: view, look: look, frame: frameOn, still: still, hide: hide, word: function(t){ root.querySelector('.ps-bug .cx').textContent = t || ''; }, target: target, stick: function(s){ return turned(s); }, clear: function(){ var l = menNow(), m = l.filter(function(q){ return q.id === ME; })[0]; return W3.hidden(CAM, m, l.filter(function(q){ return q !== m; })); }, signs: function(){ return W.signs(); }, painted: function(){ return CM.paints(); }, texPaints: function(){ return W3.made() - MADE0; }, texSlices: function(){ return SLICES; }, texReady: function(){ return !!(W && W.tex().ready); },
    fx: function(){ return { green: FX.green, spawned: FX.spawned, flashed: FX.flashed, word: FX.word, wordAt: FX.wordAt, me: meAt, rise: fbk.classList.contains('rise') }; },
    hold: function(){ return { on: IN.holding, pos: IN.pos, zone: IN.zone, m: IN.M }; },
    guide: function(on){ if (on != null) guide(on); return HELD; }, carry: carryOf,
    kits: function(){ return K5.opts; } };
  LIVE = api;
  if (B.rest) B.rest(true);
  fit();
  raf = requestAnimationFrame(frame);
  return api;
}

/* THE FIRST FRAMES OF A POSSESSION, painted before its clock starts: the man
   you play from behind, and one look at everybody else. A sprite is under a
   millisecond on a desk and two or three on a slow phone, and the rest are
   painted one a frame behind the play, while a frame has not had to paint one
   itself, so most are there before they are first seen. */
function warmList(K, DEFM, h){
  var out = [], seen = {}, add = function(k, poses, ds, hs){ hs.forEach(function(q){ var hh = W3.stepH(h * q); poses.forEach(function(p){ ds.forEach(function(d){ var id = k.key + p + d + hh; if (!seen[id]) { seen[id] = 1; out.push([k, p, d, hh]); } }); }); }); };
  var DR = ['dribble0', 'dribble1', 'dribble2', 'dribble3'], DRUN = ['drun0u', 'drun1d', 'drun2d', 'drun3u', 'drun4d', 'drun5d', 'drun0d', 'drun1u', 'drun2u', 'drun3d', 'drun4u', 'drun5u'], ST = ['block0', 'slide1', 'slide2', 'slide3'], RUN = ['run0', 'run1', 'run2', 'run3', 'run4', 'run5'], JOG = ['jog0', 'jog1', 'jog2', 'jog3', 'jog4', 'jog5'];
  var mate = K.mates[1] || K.real, far = [0.34, 0.42, 0.52, 0.62];
  if (DEFM) {
    add(K.me, ST.concat(['block1', 'block2', 'reach']), [4, 3, 5], [0.8]); add(K.def, DR.concat(DRUN), [0, 1, 7], [1]);
    add(K.def, ['stand', 'ready'].concat(JOG), [4, 3, 5], far); add(mate, ST.concat(RUN.slice(0, 3)), [4, 5, 3], far); add(K.def, ['screen', 'pstep', 'pfake'], [0, 1, 7, 4], [0.8, 1]); add(K.def, ['tall0', 'tall1', 'tall2', 'tall3', 'low0', 'low1', 'low2', 'low3'], [0, 1, 7], [1]);
  } else {
    add(K.me, DR.concat(DRUN), [0], [1]); add(K.def, ST, [4], [0.8]);
    /* what he shows you is painted before he shows it */
    add(K.def, ['lean1', 'lean1-', 'heels', 'reach', 'stumble', 'push'], [4, 3, 5], [0.8]);
    add(K.me, ['shot0', 'shot1', 'shot2', 'cross0', 'cross1', 'cross2'], [0], [1, 1.16]); add(K.me, ['shot3', 'shot4'], [0], [1.25]);
    /* what everybody else is in for most of it: the defense in its stance and
       on the run, your side jogging to its spots */
    add(K.def, ST, [4, 3, 5], [0.8, 0.52, 0.42, 0.62]); add(mate, ['stand', 'ready'].concat(JOG), [4, 3, 5], [0.52, 0.42, 0.34]); add(K.me, DRUN.slice(0, 6), [1, 7, 2, 6], [1]); add(K.def, RUN, [4, 3, 5, 0], [0.42, 0.52, 0.8]); add(mate, RUN, [0, 1, 7], [0.42, 0.52]);
    /* and the moves only you make: a spin is seen from all the way round */
    add(K.me, ['spin0', 'spin0-'], [0, 1, 7], [1]); add(K.me, ['spin1', 'spin1-'], [2, 3, 4, 5, 6], [1]); add(K.me, ['spin2', 'spin2-', 'call0', 'call1', 'call2', 'call3', 'euro0', 'euro0-', 'hit0'], [0, 1, 7], [1]);
  }
  /* and then the half step after every stride in it */
  out.slice().forEach(function(q){ var nx = CM.next(q[1]); if (nx) out.push([q[0], nx, q[2], q[3]]); });
  return out;
}
/* the worker takes the whole list if there is one; gives how many are left */
function warmSome(l, ms){
  var n = W3.ahead(l.length ? l.splice(0) : null); if (n >= 0) return n;
  var t = performance.now() + ms; while (l.length) { var q = l.shift(); W3.manArt(q[0], q[1], q[2], q[3]); if (performance.now() >= t) break; }
  return l.length;
}
/* THE BUILDING IS PAINTED WHILE THE CARD IS READ, only in the time a frame has
   left over, a few rows at a go. The press paints what is left, if anything
   is, behind "Your ball", before the clock starts. */
var WARMING = null;
function warm(o){
  try {
    var ric = window.requestIdleCallback, K = kitsOf(o), t = W3.tex(roomOf(K.o)), L = layout(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
    WARMING = t;
    if (!ric) return;
    var men = warmList(K, !!(P.DKINDS && P.DKINDS[o.spec.kind]), L.man);
    ric(function go(dl){
      if (LIVE || WARMING !== t) return;
      var left = dl.timeRemaining();
      if (left < 2) return ric(go);
      if (!t.ready) t.step(Math.min(8, left - 1)); else warmSome(men, Math.min(6, left - 1));
      if (!t.ready || men.length) ric(go);
    });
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
    smart: true, small: !team && !(L.am && L.am.college), room1: road && ok ? ok.primary : k.primary, road: road, home: home, away: away, mates: mates, tag: card.eyebrow || '' };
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
  /* a Game 7 here is the Finals, against a club from the other side */
  var clubs = (C.CLUBS || []).filter(function(c){ return c !== L.team && (kind !== 'clutch' || !C.confOf || C.confOf(c) !== C.confOf(L.team)); });
  var opp = clubs[h % Math.max(1, clubs.length)] || 'BOS';
  var nick = E && E.TEAM_NAMES ? E.TEAM_NAMES[opp] || opp : opp;
  var mates = [];
  try { mates = C.matesOf(L, L.team).filter(function(m){ return m.n !== L.name; }); } catch (e) { mates = []; }
  var mate = mates.length ? mates[h % Math.min(4, mates.length)] : null;
  var home = (h >>> 3) % 2;
  if (kind === 'clutch') {
    var looks = Object.keys(LOOK_LINE), look = looks[(h >>> 5) % looks.length];
    /* THE LAST ROUND, so winning it asks for no next opponent. It was the first
       one, of a season with no bracket behind it, and the engine threw looking
       for who comes next: the court ended on a call and no words. */
    L.season = Object.assign({ awards: [], box: [] }, L.season || {}, { po: { cf: C.confOf ? C.confOf(L.team) : 'East', seed: 1, round: 3, field: {}, cur: { round: 3, opp: opp, w: 3, l: 3, home: !!home, games: [1, 0, 1, 0, 1, 0] }, results: [], out: false } });
    return { id: 'clutch', kind: 'clutch', key: key, eyebrow: 'Practice · Game 7', scene: 'Game 7', title: "Tied, nine seconds, your ball. What's the play?",
      text: 'Against the ' + nick + '. ' + LOOK_LINE[look], ctx: { round: 3, opp: opp, home: home, look: look, mate: mate ? mate.n : 'A teammate', mateReal: mate && mate.real ? 1 : undefined },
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
  play: play, warm: warm, optsFor: optsFor, practice: practice, layout: layout, stillCamera: stillCamera,
  live: function(){ return LIVE; },
  /* the checks: how much of the building the card's warm-up has painted (1 is
     all of it) */
  texWarm: function(){ return WARMING ? WARMING.progress() : 0; },
  /* the line under a card's Play it button: what you will be doing */
  how: function(card){ var k = P.kindOf(card); return P.DKINDS && P.DKINDS[k] ? (k === 'block' ? 'One possession. Sprint, then time the block.' : k === 'steal' ? 'One possession. Read the pass. Jump it or stay home.' : 'One possession. Stay in front. Get a hand up. Box out.') : 'One possession. Read your man. Beat him or find somebody.'; },
  /* the checks: the longest things it says over a play on defense */
  words: function(){ var l = []; for (var k in WAY) l = l.concat(WAY[k]); return l.concat(['Screen right', 'Screen left', 'You went too soon\nHe goes the other way', 'Switch!\nTake their big', 'A fake. You stayed home', 'He sees you. Back up', 'Going on his step', 'He is slowing down', 'You reached. He is by you']); },
  /* the checks: a throwaway life and a made-up card, as practice makes them */
  practiceLife: practiceLife, practiceCard: practiceCard,
};
})();
