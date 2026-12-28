/* Run The Floor: the broadcast layer.
 *
 * Run The Tour plays the moments a golf career is remembered for as scenes: a
 * room, a cast of broadcasters, a line typed out a few letters at a time, and
 * a decision asked in the middle of it. This is that layer arriving at a
 * basketball career. Draft night is a stage and a podium, a ring is confetti
 * on the floor, Game 7 is the last shot with the building on its feet, and a
 * press conference is a microphone and four ways to answer it.
 *
 * NOTHING HERE DECIDES ANYTHING. Every outcome is career.js's. A scene is told
 * after the engine has moved, off the beats it returned, and a decision in a
 * scene is the engine's own pending card, answered through the same
 * C.choose() the plain card uses. So a scene skipped, closed or switched off
 * leaves the career exactly where it was: the card is still on the table
 * underneath, and the screen behind the overlay is the ordinary one.
 *
 * THE BROADCASTERS ARE INVENTED, AND EVERYBODY ELSE IS WHO THE CAREER SAYS.
 * Every broadcaster and outlet here is made up. The coach on the plate is
 * the real coach of your club, or the generated coach of your school, and the
 * commissioner is generated with the rest of the career's people: both come
 * from career.js (C.myCoach, C.say), so a scene and a card always name the
 * same man. check-career reads this file for every real player's name: a
 * real person reaches a scene through the career, never typed in here.
 *
 * THE PLAYER IS THE PICTURE AND THE WORLD IS THE VOICE, which is Run The
 * Tour's rule: nobody but you is drawn, apart from your draft-class rival,
 * who is invented too. The only words you say are the answers you chose.
 */
(function(){
'use strict';

var E = window.RTF_ENGINE, C = window.RTF_CAREER, B = window.RTF_BALLER;
/* The Arena Arcade kit draws the rooms as pixel sets. Without it the rooms
   fall back to the CSS sets below, so a blocked kit never blanks a scene. */
var K = window.RTF_KIT;
if (!E || !C || !B) return;

var KEY = 'rtf.scenes.v1';
var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
var esc = window.RTF_UTIL.esc;
/* SCENES ARE ALWAYS ON, the owner's call. There is no switch a player can
   reach. The stored 'off' is read only under automation (navigator.webdriver),
   because the walks that answer a hundred cards would otherwise sit through a
   hundred cutscenes. A player who switched them off before this sees them again. */
function on(){ try { return !(navigator.webdriver && localStorage.getItem(KEY) === 'off'); } catch (e) { return true; } }

// ─── the cast ───────────────────────────────────────────────────────────────

var OUTLETS = {
  night: { name: 'Hardwood Tonight', c: '#f0782d' },
  wire: { name: 'The Floor Wire', c: '#6aa9ff' },
  studio: { name: 'The Paint Room', c: '#c06bff' },
  pod: { name: 'Off the Glass', c: '#3ddc97' },
  prep: { name: 'Rising Rim', c: '#f2c14e' },
  timeline: { name: 'The Timeline', c: '#9aa4b2' },
  team: { name: 'Locker room', c: '#c9ccd6' },
  phone: { name: 'Incoming call', c: '#3ddc97' },
  home: { name: 'Off the clock', c: '#9fb6ff' },
  office: { name: 'Front office', c: '#c9a23a' },
};
var CAST = {
  vance: { name: 'Rocco Vance', role: 'Play-by-play', outlet: 'night' },
  bell: { name: 'Amara Bell', role: 'Sideline reporter', outlet: 'wire' },
  hollis: { name: 'Jerome Hollis', role: 'Studio analyst', outlet: 'studio' },
  sato: { name: 'Priya Sato', role: 'Numbers', outlet: 'studio' },
  whit: { name: 'Dex Whitlow', role: 'Host', outlet: 'pod' },
  kim: { name: 'June Kimura', role: 'Press room', outlet: 'wire' },
  greer: { name: 'Tasha Greer', role: 'Prep scout', outlet: 'prep' },
  commish: { name: function(c){ return c.commish; }, role: 'Commissioner', outlet: 'night' },
  coach: { name: function(c){ return c.coach; }, role: function(c){ return c.level === 'NBA' ? 'Head coach, ' + c.nick : 'Your coach'; }, outlet: 'team' },
  feed: { name: 'The Timeline', role: 'Fan reaction', outlet: 'timeline' },
  /* The people a trade reaches you through. All invented: the career names
     them (career.js tradePeople), never this file. */
  narr: { name: '', role: '', outlet: 'home' },
  agent: { name: function(c){ return c.agent; }, role: 'Your agent', outlet: 'phone' },
  oldgm: { name: function(c){ return c.oldgm; }, role: function(c){ return 'General manager, ' + c.fromNick; }, outlet: 'office' },
  newgm: { name: function(c){ return c.newgm; }, role: function(c){ return 'General manager, ' + c.toNick; }, outlet: 'office' },
  fam: { name: function(c){ return c.fam; }, role: function(c){ return c.famRole === 'mom' ? 'Mom' : 'At home'; }, outlet: 'home' },
  vet: { name: function(c){ return c.vet; }, role: function(c){ return 'Veteran, ' + c.nick; }, outlet: 'team' },
  mate: { name: function(c){ return c.oldmate; }, role: function(c){ return 'Teammate, ' + c.fromNick; }, outlet: 'team' },
};

/* Who can stand on the stage when a line is theirs. A suit for the people
   in offices and on air, the club's kit for a teammate. The rig draws men,
   so only people the career names from its men's list stand here (the
   commissioner and the GMs are personName's default), plus the two studio
   hosts and the play-by-play man, in the studio. `rooms` limits a speaker to
   the rooms he belongs in: an announcer on the court is a mistake. */
var SPEAKER = {
  commish: { pose: 'suit' }, oldgm: { pose: 'suit' }, newgm: { pose: 'suit' },
  hollis: { pose: 'suit', rooms: { studio: 1 } }, whit: { pose: 'suit', rooms: { studio: 1 } }, vance: { pose: 'suit', rooms: { studio: 1 } },
  coach: { pose: 'suit', team: 1, real: 1 }, vet: { pose: 'stand', team: 1 }, mate: { pose: 'stand', team: 1 }
};
/* A reporter or an agent talking to him, anywhere but the studio, is a shot of
   him: it is his story, and he is the one being asked. */
var ASKS_HIM = { kim: 1, bell: 1, sato: 1, greer: 1, agent: 1, vance: 1 };

/* Fan handles, invented, for the feed. */
var HANDLES = ['@fadeawayfran', '@courtside_carla', '@benchmob_mike', '@splashzone88', '@glasscleaner_t', '@nightcapnina',
  '@bucketsbelow', '@hoopsdad_92', '@and1andy', '@lobcityleah', '@backdoor_bo', '@pumpfakepat'];

// ─── the stylesheet ─────────────────────────────────────────────────────────

var CSS = [
'.scov{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;background:#06080d;color:#f1f3f8;font-family:var(--body,system-ui);-webkit-tap-highlight-color:transparent;user-select:none;}',
'.scov[hidden]{display:none;}',
'.sc-stage{position:relative;flex:1 1 auto;min-height:0;overflow:hidden;}',
'.sc-room{position:absolute;inset:0;transition:opacity .35s ease;}',
'.sc-room.out{opacity:0;}',
'.sc-cast{position:absolute;left:0;right:0;top:58px;bottom:6%;display:flex;justify-content:center;align-items:flex-end;gap:4%;z-index:3;pointer-events:none;}',
'.sc-cast img,.sc-cast canvas{height:min(46vh,320px);max-height:100%;width:auto;image-rendering:pixelated;filter:drop-shadow(0 6px 10px rgba(0,0,0,.45));transition:opacity .3s,transform .3s;}',
'.sc-cast img.dim,.sc-cast canvas.dim{opacity:.5;transform:scale(.94);}',
'.sc-cast img.in,.sc-cast canvas.in{animation:scIn .45s ease-out both;}',
'@keyframes scIn{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}',
'.sc-front{position:absolute;inset:0;z-index:4;pointer-events:none;}',
'.sc-hud{position:absolute;top:0;left:0;right:0;z-index:6;display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top,0px)) 12px 8px;background:linear-gradient(180deg,rgba(0,0,0,.6),transparent);}',
'.sc-out{display:inline-flex;align-items:center;gap:6px;white-space:nowrap;flex:0 0 auto;font-family:var(--k-f-pixel,monospace);font-size:10px;text-transform:uppercase;padding:7px 8px;background:#05070d;color:#fff;box-shadow:0 -2px 0 0 var(--oc,#888),0 2px 0 0 var(--oc,#888),-2px 0 0 0 var(--oc,#888),2px 0 0 0 var(--oc,#888);}',
'.sc-out i{width:6px;height:6px;background:#ff4b4b;box-shadow:0 0 8px #ff4b4b;animation:scLive 1.4s ease-in-out infinite;}',
'@keyframes scLive{50%{opacity:.35}}',
'.sc-when{flex:1 1 auto;min-width:0;font-size:11.5px;color:rgba(255,255,255,.75);font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
'.sc-skip{flex:0 0 auto;background:#05070d;border:0;color:#fff;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;padding:9px 12px;border-radius:0;min-height:40px;box-shadow:0 -2px 0 0 var(--k-frame,#2d3a66),0 2px 0 0 var(--k-frame,#2d3a66),-2px 0 0 0 var(--k-frame,#2d3a66),2px 0 0 0 var(--k-frame,#2d3a66);}',
'.sc-skip[hidden]{display:none;}',
'.sc-cap{position:relative;z-index:5;flex:0 0 auto;max-height:52vh;overflow:auto;padding:14px 16px calc(14px + env(safe-area-inset-bottom,0px));background:var(--k-panel,#111629);box-shadow:0 -3px 0 0 var(--oc,#f0782d),0 -6px 0 0 #05070d;}',
'.sc-who{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin:0 0 6px;}',
'.sc-who b{font-family:var(--k-f-display,var(--display,Impact));font-weight:400;font-size:19px;letter-spacing:.02em;text-transform:uppercase;color:var(--oc,#fff);}',
'.sc-who span{font-family:var(--k-f-pixel,monospace);font-size:10px;letter-spacing:.02em;text-transform:uppercase;color:var(--k-ink-3,#8fa0d6);}',
'.sc-tx{font-size:16.5px;line-height:1.5;min-height:3em;margin:0;}',
'.sc-tx .q{font-style:italic;}',
'.sc-caret{display:inline-block;margin-left:1px;animation:scLive .8s steps(1) infinite;color:var(--oc,#fff);}',
'.sc-tap{margin:10px 0 0;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.4);font-weight:800;text-align:right;}',
'.sc-tap[hidden]{display:none;}',
'.sc-q h3{font-family:var(--display,Impact);font-weight:400;font-size:21px;text-transform:uppercase;line-height:1.1;margin:0 0 4px;}',
'.sc-q .eye{font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--oc,#f0782d);font-weight:900;}',
'.sc-q p{margin:0 0 10px;color:rgba(255,255,255,.75);font-size:14.5px;line-height:1.45;}',
'.sc-ch{display:flex;flex-direction:column;gap:7px;}',
'.sc-ch button{text-align:left;background:var(--k-panel-2,#18203a);border:0;color:#fff;padding:12px 13px;margin:2px;border-radius:0;font-weight:700;font-size:15px;line-height:1.35;min-height:52px;box-shadow:0 -2px 0 0 var(--k-panel-3,#202a4a),0 2px 0 0 var(--k-panel-3,#202a4a),-2px 0 0 0 var(--k-panel-3,#202a4a),2px 0 0 0 var(--k-panel-3,#202a4a);}',
'.sc-ch button:hover{background:var(--k-panel-3,#202a4a);}','.sc-ch button:focus-visible{outline:2px solid var(--k-gold,#ffd166);outline-offset:3px;}',
'.sc-ch button small{display:block;font-weight:500;font-size:12.5px;color:rgba(255,255,255,.6);margin-top:2px;}',
'.sc-ch button .tone{display:inline-block;font-family:var(--k-f-pixel,monospace);font-size:10px;text-transform:uppercase;color:#0b0f18;background:var(--oc,#f0782d);padding:4px 6px;margin:0 0 6px;}',
'.sc-feed{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:7px;}',
'.sc-feed li{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:11px;padding:8px 10px;font-size:14px;line-height:1.4;animation:scIn .35s ease-out both;}',
'.sc-feed li b{display:block;font-size:12px;color:rgba(255,255,255,.6);font-weight:800;margin-bottom:1px;}',
'.sc-feed li small{display:block;font-size:11px;color:rgba(255,255,255,.4);margin-top:3px;}',
/* rooms */
'.rm-arena{background:radial-gradient(60% 50% at 50% 0,rgba(255,255,255,.08),transparent 70%),linear-gradient(#090c14,#141a28 58%,#000 58%);}',
'.rm-arena .crowd{position:absolute;left:0;right:0;top:12%;height:46%;background:radial-gradient(circle,rgba(255,255,255,.26) 1.4px,transparent 2px) 0 0/10px 9px,radial-gradient(circle,var(--c1) 1.6px,transparent 2.2px) 5px 4px/10px 9px;opacity:.55;-webkit-mask:linear-gradient(transparent,#000 30%);mask:linear-gradient(transparent,#000 30%);}',
'.rm-arena .crowd.loud{animation:scCrowd .5s steps(2) infinite;}',
'@keyframes scCrowd{50%{transform:translateY(-2px);opacity:.75}}',
'.rm-arena .board{position:absolute;left:50%;top:7%;transform:translateX(-50%);width:min(38%,240px);aspect-ratio:2.2;border-radius:8px;background:#05070b;border:3px solid var(--c1);box-shadow:0 0 30px rgba(0,0,0,.6),0 0 22px var(--c1);display:flex;align-items:center;justify-content:center;font-family:var(--display,Impact);font-size:clamp(18px,4.4vw,34px);letter-spacing:.06em;color:#ffd36b;text-shadow:0 0 10px rgba(255,190,60,.7);}',
'.rm-arena .floor{position:absolute;left:-10%;right:-10%;bottom:0;height:44%;background:repeating-linear-gradient(90deg,#c68b4d 0 5.5%,#bd8244 5.5% 11%);clip-path:polygon(16% 0,84% 0,100% 100%,0 100%);}',
'.rm-arena .floor:before{content:"";position:absolute;left:30%;right:30%;top:22%;height:44%;border:3px solid rgba(255,255,255,.75);border-radius:50%;}',
'.rm-arena .floor:after{content:"";position:absolute;left:0;right:0;top:0;height:7%;background:var(--c1);}',
'.rm-arena .beam{position:absolute;top:-10%;width:30%;height:90%;background:linear-gradient(180deg,rgba(255,240,200,.18),transparent 80%);clip-path:polygon(40% 0,60% 0,100% 100%,0 100%);}',
'.rm-press{background:linear-gradient(rgba(231,234,240,.55),rgba(207,212,222,.7)),radial-gradient(circle,var(--c1) 0 5px,transparent 6px) 0 0/38px 38px,radial-gradient(circle,var(--c2) 0 3px,transparent 4px) 19px 19px/38px 38px,linear-gradient(#e7eaf0,#cfd4de);}',
'.rm-press .table{position:absolute;left:4%;right:4%;bottom:0;height:24%;z-index:4;background:linear-gradient(#1b2130,#10141d);border-top:4px solid var(--c1);}',
'.rm-press .table:after{content:"";position:absolute;left:38%;right:38%;top:22%;height:30%;background:#f4f4f1;border-radius:3px;box-shadow:inset 0 -6px 0 var(--c1);}',
'.rm-press .mic{position:absolute;bottom:22%;z-index:5;width:7px;height:16%;background:#2a2e38;border-radius:3px;}',
'.rm-press .mic:before{content:"";position:absolute;left:-5px;top:-14px;width:17px;height:20px;border-radius:7px;background:#3a3f4b;box-shadow:inset 0 0 0 2px #555b68;}',
'.rm-press .flash{position:absolute;width:42px;height:42px;border-radius:50%;background:radial-gradient(#fff,rgba(255,255,255,0) 70%);opacity:0;animation:scFlash 2.6s infinite;}',
'@keyframes scFlash{0%,86%,100%{opacity:0}88%{opacity:1}}',
'.rm-draft{background:radial-gradient(70% 60% at 50% 100%,rgba(80,120,255,.25),transparent 70%),linear-gradient(#030512,#0b1636 70%,#05070f 70%);}',
'.rm-draft .screen{position:absolute;left:50%;top:7%;transform:translateX(-50%);width:min(70%,460px);aspect-ratio:3.2;border-radius:6px;background:linear-gradient(135deg,var(--c1),#05070f);border:2px solid rgba(255,255,255,.3);display:flex;align-items:center;justify-content:center;font-family:var(--display,Impact);font-size:clamp(18px,4.6vw,38px);letter-spacing:.08em;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.5);}',
'.rm-draft .stage{position:absolute;left:0;right:0;bottom:0;height:30%;background:linear-gradient(#1a2445,#0a0f20);border-top:3px solid rgba(160,190,255,.4);}',
'.rm-draft .beam{position:absolute;top:0;width:34%;height:100%;background:linear-gradient(180deg,rgba(170,200,255,.22),transparent 85%);clip-path:polygon(44% 0,56% 0,100% 100%,0 100%);}',
'.rm-draft .podium{position:absolute;right:12%;bottom:6%;z-index:4;width:14%;height:30%;background:linear-gradient(#2a3555,#151c33);border:2px solid rgba(160,190,255,.35);border-radius:4px 4px 0 0;}',
'.rm-studio{background:linear-gradient(135deg,#120a1f,#05060c);}',
'.rm-studio .screens{position:absolute;left:6%;right:6%;top:10%;height:44%;display:grid;grid-template-columns:repeat(3,1fr);gap:3%;}',
'.rm-studio .screens i{border-radius:6px;background:linear-gradient(135deg,var(--oc,#c06bff),#0b0f18 75%);opacity:.65;border:1px solid rgba(255,255,255,.18);}',
'.rm-studio .screens i:nth-child(2){background:repeating-linear-gradient(90deg,transparent 0 14%,rgba(255,255,255,.55) 14% 19%),linear-gradient(#0b0f18,#0b0f18);background-size:100% 70%,100% 100%;background-position:0 100%,0 0;background-repeat:no-repeat;}',
'.rm-studio .logo{position:absolute;left:50%;top:58%;transform:translateX(-50%);font-family:var(--display,Impact);letter-spacing:.14em;font-size:clamp(14px,3.4vw,22px);color:var(--oc,#c06bff);opacity:.55;white-space:nowrap;}',
'.rm-studio .desk{position:absolute;left:8%;right:8%;bottom:0;height:22%;z-index:4;background:linear-gradient(#232a3d,#0d111a);border-top:3px solid var(--oc,#c06bff);border-radius:14px 14px 0 0;}',
'.rm-gym{background:repeating-linear-gradient(0deg,transparent 0 18px,rgba(0,0,0,.25) 18px 20px),repeating-linear-gradient(90deg,#8d3b2c 0 40px,#7f3426 40px 42px),#8d3b2c;}',
'.rm-gym .banner{position:absolute;top:6%;width:13%;height:26%;background:var(--c1);clip-path:polygon(0 0,100% 0,100% 75%,50% 100%,0 75%);box-shadow:inset 0 -10px 0 var(--c2);}',
'.rm-gym .bleach{position:absolute;left:0;right:0;top:36%;height:26%;background:repeating-linear-gradient(0deg,#5a6070 0 10px,#3a3f4b 10px 13px);}',
'.rm-gym .floor{position:absolute;left:0;right:0;bottom:0;height:40%;background:repeating-linear-gradient(90deg,#d9a463 0 6%,#cf995a 6% 12%);}',
'.rm-gym .floor:after{content:"";position:absolute;left:0;right:0;top:0;height:6%;background:var(--c1);}',
'.rm-locker{background:linear-gradient(#1a1f2b,#0f131b);}',
'.rm-locker .lockers{position:absolute;left:0;right:0;top:8%;height:62%;background:repeating-linear-gradient(90deg,var(--c1) 0 17%,#0c0f16 17% 18%);opacity:.75;}',
'.rm-locker .lockers:after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,transparent 0 12px,rgba(0,0,0,.2) 12px 14px);}',
'.rm-locker .bench{position:absolute;left:10%;right:10%;bottom:12%;height:5%;z-index:4;background:#6b4a2b;border-radius:3px;}',
'.rm-hall{background:radial-gradient(50% 60% at 50% 30%,rgba(255,215,120,.35),transparent 70%),repeating-linear-gradient(90deg,#2a2212 0 9%,#3a2f18 9% 11%,#2a2212 11% 20%),#1d170c;}',
'.rm-hall .floor{position:absolute;left:0;right:0;bottom:0;height:26%;background:linear-gradient(#5a4a26,#2a2212);border-top:3px solid #e8b33c;}',
'.rm-hall .plaque{position:absolute;left:50%;top:6%;transform:translateX(-50%);padding:6px 14px;border:2px solid #e8b33c;border-radius:6px;background:rgba(0,0,0,.4);font-family:var(--display,Impact);letter-spacing:.12em;color:#ffd36b;font-size:clamp(14px,3.6vw,22px);white-space:nowrap;}',
'.sc-pix{overflow:hidden;background:#05070d;}',
/* the room is not clipped to its own box: the lens scales and moves that box,
   and a clipped one showed a dark band at the foot of a medium shot. The
   stage clips, and the room's canvas is held over every edge of it (lens). */
'.sc-3d{overflow:visible;background:#05070d;}',
'.sc-3d .sc-pflash{z-index:5;}',
'.st3{position:absolute;}',
'.st3 canvas{position:absolute;left:0;top:0;width:100%;height:100%;image-rendering:pixelated;image-rendering:crisp-edges;pointer-events:none;}',
'.st3 .st-back{z-index:1;}',
'.scov.sc-hold .sc-lens,.scov.sc-hold .sc-cap,.scov.sc-hold .sc-tape{visibility:hidden;}',
'.st3 .st-glow{z-index:1;image-rendering:auto;mix-blend-mode:screen;opacity:.55;filter:blur(10px);}',
'.st3 .st-l1{z-index:3;}',
'.st3 .st-l2{z-index:5;}',
'.sc-3d::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:5;background:radial-gradient(ellipse 80% 75% at 50% 55%,rgba(3,4,10,0) 62%,rgba(3,4,10,.3) 100%);}',
'.scov.s3 .sc-cast{display:block;inset:0;top:0;bottom:0;z-index:auto;}',
/* the camera: the room and the cast move as one picture (a medium shot is a
   whole-pixel scale of both), so the figures stay between the furniture */
'.sc-lens{position:absolute;inset:0;transform-origin:0 0;}',
'.scov.s3 .sc-cast img,.scov.s3 .sc-cast canvas{position:absolute;max-height:none;filter:none;}',
'.scov.s3 .sc-cast .st-sh{z-index:2;opacity:1;animation:none;}',
'.scov.s3:has(.sc-3d) .sc-hud{background:#05070d;box-shadow:0 3px 0 0 #0b0e1a;}',
'.sc-pset{position:absolute;left:50%;top:var(--hud,58px);transform:translateX(-50%);}',
'.sc-pfront{z-index:4;}',
'.sc-pfront .sc-pset{clip-path:inset(var(--cut) 0 0 0);}',
'.scov:has(.sc-pix) .sc-hud{background:#05070d;box-shadow:0 3px 0 0 #0b0e1a;}',
'.sc-pset img{display:block;width:100%;height:100%;image-rendering:pixelated;image-rendering:crisp-edges;}',
/* THE LENS (court.js does the same): the set behind the cast is a little out
   of focus and darker, the furniture in front of them stays sharp, and the
   corners fall off, so the sharp traced figures are the picture */
'.sc-pix > .sc-pset img{filter:brightness(.8) saturate(1.1);}',
'.sc-pix::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:3;background:radial-gradient(ellipse 75% 70% at 50% 52%,rgba(3,4,10,0) 55%,rgba(3,4,10,.5) 100%);}',
'@media (prefers-reduced-motion:reduce){.sc-pix > .sc-pset img{filter:brightness(.86);}}',
'.sc-pboard{position:absolute;left:50%;transform:translateX(-50%);padding:calc(var(--px,4px)*1.5) calc(var(--px,4px)*3);background:#05070d;color:#ffd36b;font-family:var(--k-f-pixel,"Press Start 2P",monospace);font-size:max(9px,calc(var(--px,4px)*2.2));line-height:1;white-space:nowrap;text-shadow:0 0 6px rgba(255,190,60,.6);',
'  box-shadow:0 calc(var(--px,4px)*-1) 0 0 var(--c1),0 var(--px,4px) 0 0 var(--c1),calc(var(--px,4px)*-1) 0 0 0 var(--c1),var(--px,4px) 0 0 0 var(--c1);}',
'.sc-pboard.sc-pscreen{background:transparent;box-shadow:none;color:#fff;text-shadow:calc(var(--px,4px)*.6) calc(var(--px,4px)*.6) 0 rgba(0,0,0,.6);font-size:max(11px,calc(var(--px,4px)*3.4));}',
'.sc-pboard.sc-pgold{background:#2a2212;color:#ffd166;box-shadow:0 calc(var(--px,4px)*-1) 0 0 #e8b33c,0 var(--px,4px) 0 0 #e8b33c,calc(var(--px,4px)*-1) 0 0 0 #e8b33c,var(--px,4px) 0 0 0 #e8b33c;}',
'.sc-pboard.sc-plogo{background:transparent;box-shadow:none;color:var(--oc);text-shadow:none;opacity:.85;}',
'.sc-pflash{position:absolute;inset:0;pointer-events:none;background:radial-gradient(60% 40% at 50% 0,rgba(255,236,196,.18),transparent 70%);animation:scLive 1.2s steps(2) infinite;}',
'.sc-cast img,.sc-cast canvas{image-rendering:pixelated;image-rendering:crisp-edges;}',
'.sc-confetti{position:absolute;inset:0;z-index:5;pointer-events:none;overflow:hidden;}',
'.sc-court{position:absolute;left:0;right:0;bottom:0;top:var(--hud,58px);z-index:5;}',
'.sc-shot{pointer-events:none;}',
'.sc-tape{position:absolute;left:50%;top:calc(var(--hud,58px) + 8px);transform:translateX(-50%);z-index:6;width:min(88%,360px);background:rgba(5,7,13,.92);padding:8px 10px;box-shadow:0 -2px 0 0 #ffd166,0 2px 0 0 #ffd166,-2px 0 0 0 #ffd166,2px 0 0 0 #ffd166;font-family:var(--k-f-pixel,"Press Start 2P",var(--display,Impact));font-size:9px;text-transform:uppercase;}',
'.sc-tape .tp-h{display:flex;justify-content:space-between;align-items:baseline;gap:6px;margin:0 0 6px;}',
'.sc-tape .tp-h b{font-family:var(--k-f-display,var(--display,Impact));font-weight:400;font-size:18px;color:#fff;letter-spacing:.02em;}',
'.sc-tape .tp-h span{color:#ffd166;font-size:7px;}',
'.sc-tape .tp-r{display:grid;grid-template-columns:1fr auto 1fr;gap:8px;padding:5px 0;border-top:2px solid #1d2440;}',
'.sc-tape .tp-r span{color:#cdd6f4;}','.sc-tape .tp-r span:last-child{text-align:right;}',
'.sc-tape .tp-r span.w{color:#3ecf8e;}','.sc-tape .tp-r i{font-style:normal;color:#8fa0d6;font-size:7px;}',
'.sc-confetti i{position:absolute;top:-8%;width:8px;height:12px;animation:scFall linear infinite;}',
'@keyframes scFall{to{transform:translateY(120vh) rotate(540deg)}}',
'@media (prefers-reduced-motion:reduce){.sc-pflash{animation:none}.sc-confetti,.rm-press .flash{display:none}.sc-cast img.in,.sc-cast canvas.in,.sc-feed li{animation:none}.rm-arena .crowd.loud{animation:none}}',
'@media (min-width:760px){.sc-cap{max-width:720px;margin:0 auto;width:100%;}}',
/* a wide screen: the 3D room runs behind the caption, edge to edge (fitPix sets .sc-full) */
'.scov.sc-full .sc-stage{position:absolute;inset:0;}','.scov.sc-full .sc-cap{margin-top:auto;}',
].join('\n');
function cssOnce(){
  if (document.getElementById('sc-css')) return;
  var st = document.createElement('style'); st.id = 'sc-css'; st.textContent = CSS; document.head.appendChild(st);
}

// ─── rooms ──────────────────────────────────────────────────────────────────

/* A pixel room: the kit's 132 by 80 set, scaled by a whole number so every
   cell is the same size, big enough to cover the stage and cropped from the
   middle. Text on a board or a screen sits in the set's own coordinates. */
var PIX_ROOM = { arena: 1, press: 1, draft: 1, studio: 1, gym: 1, locker: 1, hall: 1, home: 1, office: 1, hotel: 1 };
var STAGE_ROOM = PIX_ROOM;
function pixKind(room, c){
  if (room === 'arena') return c.level === 'College' ? 'col' : c.level === 'High school' ? 'hs' : c.level === 'Pro' ? 'gl' : 'nba';
  if (room === 'gym') return 'hs';
  return room;
}
/* Sets with furniture in front of the speaker (a press table, a studio desk):
   the same picture is laid over the cast, cut to the furniture, so whoever is
   talking stands behind it. The share is where the furniture starts. */
var FRONT = { press: '74%', studio: '67%' };
function pixRoomHTML(room, c){
  var kind = pixKind(room, c);
  var col1 = room === 'studio' ? c.oc : room === 'hall' ? '#a8761c' : c.c1, col2 = room === 'hall' ? '#ffd166' : c.c2;
  var lab = '';
  if (c.board && (kind === 'nba' || kind === 'col' || kind === 'gl')) lab = '<span class="sc-pboard" style="top:calc(var(--px) * 1)">' + esc(c.board) + '</span>';
  else if (c.board && kind === 'hs') lab = '<span class="sc-pboard" style="top:calc(var(--px) * 6)">' + esc(c.board) + '</span>';
  else if (kind === 'draft') lab = '<span class="sc-pboard sc-pscreen" style="top:calc(var(--px) * 13)">' + esc(c.board || 'DRAFT') + '</span>';
  else if (kind === 'hall') lab = '<span class="sc-pboard sc-pgold" style="top:calc(var(--px) * 3)">' + esc(c.board || 'HALL OF FAME') + '</span>';
  else if (kind === 'studio' && c.outlet) lab = '<span class="sc-pboard sc-plogo" style="bottom:calc(var(--px) * 2)">' + esc(c.outlet) + '</span>';
  return '<div class="sc-room sc-pix rm-' + room + '" style="--c1:' + c.c1 + ';--c2:' + c.c2 + ';--oc:' + c.oc + '">'
    + '<div class="sc-pset" data-kind="' + kind + '" data-c1="' + col1 + '" data-c2="' + col2 + '" data-seed="' + room + '">'
    + '<img class="k-px" alt="" draggable="false">' + lab + '</div>'
    + (FRONT[kind] ? '<div class="sc-front sc-pfront" style="--cut:' + FRONT[kind] + '"><div class="sc-pset"><img class="k-px" alt="" draggable="false"></div></div>' : '')
    + (c.loud ? '<i class="sc-pflash"></i>' : '') + '</div>';
}
/* Where the cast stands, and how big. One answer for the size and for the
   trace: a figure traced at 3 fine pixels a cell and shown at 5 CSS pixels on
   a 2x screen is resampled by 3.33 and goes soft. So the size is chosen as a
   whole number of device pixels for every fine pixel, at the finest trace
   (up to 4 fine pixels a cell) that still fills most of the room there is.
   A room with a stage (STAND) puts his feet on the stage line, not in the
   seats in front of it. */
var STAND = { draft: 0.56 };
/* the court ceremonies played on a 3D room's own stage: ceremony to room */
var CER3 = { jersey: 'draft' };
function castPlan(ov){
  var st = ov.querySelector('.sc-stage'); if (!st) return null;
  var H = st.clientHeight || 600, set = ov.querySelector('.sc-pset'), hud = ov.querySelector('.sc-hud'), hh = hud ? hud.offsetHeight : 58;
  var kind = set && set.getAttribute('data-kind'), bottom = null, avail;
  if (set && STAND[kind]) {
    var sh = parseFloat(set.style.height) || Math.max(80, H - hh), line = hh + Math.round(sh * STAND[kind]);
    bottom = Math.max(0, H - line); avail = Math.min(line - hh - 8, 330);
  } else {
    var h2 = set ? Math.max(80, H - hh) : H;
    avail = Math.min(h2 * 0.94 - 58, 330);
  }
  avail = Math.max(64, avail);
  var dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1, best = null;
  for (var r = 4; r >= 1; r--) {
    var q = Math.floor(avail * dpr / (64 * r)); if (q < 1) continue;
    var h = 64 * r * q / dpr;
    if (!best || (h >= avail * 0.8 && best.h < avail * 0.8) || (h > best.h && !(best.h >= avail * 0.8))) best = { res: r, h: h, w: 44 * r * q / dpr };
  }
  if (!best) best = { res: 1, h: 64 / dpr, w: 44 / dpr };
  best.bottom = bottom;
  return best;
}
/* A wide screen fills the window with a 3D room, the caption over its foot; a
   playable moment keeps the stage above the caption, where its meter is. */
function wideRoom(ov){ return !!ov.querySelector('.sc-3d') && !ov._mom && (window.innerWidth || 0) >= 760; }
/* THE OBSERVER NEVER RESIZES WHAT IT WATCHES (2026-12-24). .sc-full takes the
   stage out of the column, so switching it changes the size of the very box
   the observer reports on. When a court moment ended, nothing refitted the
   scene until the observer did, inside its own callback, and the browser
   called the loop an error: a red banner across the foot of every desktop
   career. Whoever changes the layout refits it there and then (playMoment);
   if a turned or dragged window still gets here first, the switch waits for
   the next frame, outside the callback. */
function seenResize(ov){
  if (ov.hidden) return;
  if (ov.classList.contains('sc-full') === wideRoom(ov)) return fitPix(ov);
  requestAnimationFrame(function(){ if (!ov.hidden) fitPix(ov); });
}
/* The set is drawn at the stage's own shape, so a tall phone gets a tall room
   rather than a wide one blown up and cropped. One cell is a whole number of
   pixels, about a hundredth of the short side, close to the sprite's own. */
function fitPix(ov){
  var st = ov.querySelector('.sc-stage'), set = ov.querySelector('.sc-pset');
  if (!st) return;
  ov.classList.toggle('s3', !!ov.querySelector('.sc-3d'));
  ov.classList.toggle('sc-full', wideRoom(ov));
  if (fit3(ov)) return;
  var W = st.clientWidth, H = st.clientHeight;
  if (!W || !H) return;
  /* The broadcast bar sits over the top of the stage, so the set starts under
     it and nothing on the set's wall is hidden by it. */
  var hud = ov.querySelector('.sc-hud'), hh = hud ? hud.offsetHeight : 58;
  ov.style.setProperty('--hud', hh + 'px');
  if (set) {
    H = Math.max(80, H - hh);
    var k = Math.max(3, Math.round(Math.min(W, H) / 100));
    var cw = Math.ceil(W / k), ch = Math.ceil(H / k);
    var key = cw + 'x' + ch;
    if (set.getAttribute('data-at') !== key) {
      var art = K.room(set.getAttribute('data-kind'), cw, ch, { c1: set.getAttribute('data-c1'), c2: set.getAttribute('data-c2'), spotAt: 0.5, seed: set.getAttribute('data-seed') });
      set.querySelector('img').src = art.url;
      set.setAttribute('data-at', key);
    }
    set.style.width = (cw * k) + 'px'; set.style.height = (ch * k) + 'px';
    set.style.setProperty('--px', k + 'px');
    var fr = ov.querySelector('.sc-pfront .sc-pset');
    if (fr) { fr.querySelector('img').src = set.querySelector('img').src; fr.style.width = set.style.width; fr.style.height = set.style.height; }
  }
  var imgs = ov.querySelectorAll('.sc-cast img,.sc-cast canvas'), plan = castPlan(ov), cast = ov.querySelector('.sc-cast');
  if (!plan) return;
  if (cast) cast.style.bottom = plan.bottom == null ? '' : plan.bottom + 'px';
  /* A figure kept across beats was traced for the room it was drawn in. If
     this room's plan wants another trace, it is sized on its own trace's
     whole pixels instead, a little smaller rather than soft. */
  var dpr = window.devicePixelRatio || 1;
  for (var i = 0; i < imgs.length; i++) {
    var r = imgs[i].width ? imgs[i].width / 44 : plan.res, h = plan.h, w = plan.w;
    if (imgs[i].tagName === 'CANVAS' && r !== plan.res) { var q = Math.max(1, Math.floor(plan.h * dpr / (64 * r))); h = 64 * r * q / dpr; w = 44 * r * q / dpr; }
    imgs[i].style.height = h + 'px'; imgs[i].style.width = w + 'px'; imgs[i].style.maxHeight = 'none';
  }
}
/* THE 3D STAGE (stage3d.js). A room is a small 3D world traced from the
   character's own camera and painted with his ramps; a figure stands on a
   floor spot with his feet on it, between the furniture layers. A page whose
   stage3d.js is blocked or stale gets the flat pixel sets above. */
function S3(){ var S = window.RTF_STAGE; return S && S.API_VERSION >= 1 && B && B.paint ? S : null; }
function stageRoom(room, c){ var kind = pixKind(room, c); return room === 'arena' && kind === 'hs' ? 'gym' : room; }
/* rows traced above and below the stage, so it can grow without a new trace */
var PAD3 = 40;
/* the longest a beat waits for its room to be drawn (see paint) */
var HOLD_MAX = 1500;
function stageO(room, c){
  var o = { c1: c.c1, c2: c.c2, oc: c.oc, board: c.board || '', nick: c.nick || '', kind: pixKind(room, c), loud: !!c.loud, tex: c.tex || '' };
  /* the studio wears its show's name over the video wall */
  if (room === 'studio' && c.outlet) o.outlet = c.outlet;
  return o;
}
function stageHTML(room, c){
  var o = stageO(room, c);
  return '<div class="sc-room sc-3d rm-' + room + '" data-room="' + stageRoom(room, c) + '" data-o="' + esc(JSON.stringify(o)) + '">'
    + '<div class="st3"><canvas class="st-back"></canvas><canvas class="st-glow"></canvas><canvas class="st-l1"></canvas><canvas class="st-l2"></canvas></div>'
    + (c.loud ? '<i class="sc-pflash"></i>' : '') + '</div>';
}
/* The size of a cell and the trace, chosen together: a cell is a whole
   number of fine pixels and a fine pixel a whole number of device pixels, so
   the room, the furniture and the man are one grid. About 92 cells across a
   phone and 128 down the stage, so two people and the room around them fit. */
function plan3(ov){
  var st = ov.querySelector('.sc-stage'); if (!st) return null;
  var W = st.clientWidth || 390, H = st.clientHeight || 600, hud = ov.querySelector('.sc-hud'), hh = hud ? hud.offsetHeight : 58;
  /* The cell is sized off the WINDOW, never off the stage: the stage
     shrinks whenever the caption grows (a decision is taller than a line),
     and a cell that moved with it would leave a figure traced for one size
     shown at another, soft. */
  var vh = (typeof window !== 'undefined' && window.innerHeight) || H + 260;
  /* On a wide screen the room runs on behind the caption (.sc-full), so the
     stage is the whole window and the caption floats over its foot. under is
     how much of the stage the caption covers: the picture is framed on what
     is left above it, and traced down to the bottom of the window. */
  var cap = ov.querySelector('.sc-cap'), full = ov.classList.contains('sc-full');
  var under = full && cap ? Math.max(0, Math.round(st.getBoundingClientRect().bottom - cap.getBoundingClientRect().top)) : 0;
  var Hs = Math.max(80, H - hh - under);
  /* A desktop's cell was set by a phone's budget (two thirds of the window
     over 120 rows), four pixels at 1440 by 900: the room was a small lit box
     in a lot of dark. Behind the caption it is sized on the window's own
     visible height, about 110 rows, so the room fills the frame. */
  var kd = Math.max(2.5, Math.min(W / 80, full ? Math.max(160, vh - hh - 170) / 110 : Math.max(160, vh * 0.66 - hh) / 120, 9));
  var dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1, best = null;
  for (var r = 3; r >= 1; r--) {
    /* behind the caption the trace also covers the pad rows and the caption's
       foot, so they count: a desktop chose two fine pixels a cell and took
       five seconds to draw its first room */
    var q = Math.max(1, Math.round(kd * dpr / r)), k = r * q / dpr, cost = (W / k * r) * ((Hs / k + (full ? PAD3 * 2 + (vh * 0.52 + 24) / k : 0)) * r);
    if (cost > 160000 && r > 1) continue;
    var sc = Math.abs(k - kd) / kd - r * 0.05;
    if (!best || sc < best.sc) best = { sc: sc, r: r, k: k };
  }
  return { k: best.k, r: best.r, cw: Math.ceil(W / best.k), ch: Math.ceil(Hs / best.k), W: W, Hs: Hs, hh: hh, dpr: dpr, under: under, full: full,
    /* rows traced under the framed ones: the PAD, and on a wide screen the
       tallest caption there can be (52vh) plus a row, so its foot is room */
    below: full ? Math.ceil((vh * 0.52 + 24) / best.k) : 0 };
}
/* A MAN IS NEVER COARSER THAN HE IS ON THE COURT (2026-12-25). A desk's room is
   traced at one pixel a cell, six of the screen's, because a finer one takes
   seconds; a man cut that coarse has no eyes and no number. He costs nothing, so
   he has the court's own pixel, and the room behind him is the coarser one, as
   the stands are behind him on the floor. */
function figRes(pl){ var RM = window.RTF_ROOMMAN; return RM && pl.k ? Math.max(pl.r, RM.resAt(pl.k)) : pl.r; }
function fit3(ov){
  var rm = ov.querySelector('.sc-3d'), S = S3();
  if (!rm || !S) return false;
  var pl = plan3(ov); if (!pl) return true;
  ov.style.setProperty('--hud', pl.hh + 'px');
  var o = JSON.parse(rm.getAttribute('data-o') || '{}'), spec = S.build(rm.getAttribute('data-room'), o);
  if (!spec) return true;
  var box = rm.querySelector('.st3'), left = Math.round((pl.W - pl.cw * pl.k) / 2 * pl.dpr) / pl.dpr;
  /* One canvas per room, taller than the stage by PAD rows above and below,
     traced once with the camera pinned. When the stage changes height (the
     caption under it grows for a decision) the picture slides by the
     difference in where the focus belongs, whole device pixels, and nothing
     is traced again. */
  var PAD = PAD3, key = spec.key + '@' + pl.cw + 'x' + pl.r + 'x' + pl.k + 'x' + pl.below;
  if (rm._key !== key) {
    rm._key = key; rm.removeAttribute('data-fine'); if (rm._stop) rm._stop();
    var c0 = S.frame(spec, pl.cw, pl.ch);
    rm._cam = { ox: c0.ox, oy: c0.oy + PAD }; rm._ch0 = pl.ch; rm._rows = pl.ch + PAD * 2 + pl.below;
    var put = function(out, fine){
      if (rm._key !== key || (!fine && rm._fine)) return;
      [['st-back', out.back], ['st-glow', out.glow], ['st-l1', out.l1], ['st-l2', out.l2]].forEach(function(a){
        var el = box.querySelector('.' + a[0]);
        if (el !== a[1]) { a[1].className = a[0]; if (el) box.replaceChild(a[1], el); else box.appendChild(a[1]); }
      });
      rm.setAttribute('data-res', out.res); if (fine) rm.setAttribute('data-fine', '1');
    };
    rm._fine = false;
    /* the fine trace first: one traced ahead (warmNext) comes back at once,
       and then no coarse preview is traced at all */
    rm._stop = S.draw(spec, pl.cw, rm._rows, pl.r, function(out){ rm._fine = true; put(out, true); }, rm._cam);
    if (pl.r > 1 && !rm._fine) S.draw(spec, pl.cw, rm._rows, 1, function(out){ put(out, false); }, rm._cam);
  }
  var slide = S.frame(spec, pl.cw, pl.ch).oy - S.frame(spec, pl.cw, rm._ch0).oy;
  var top = pl.hh + Math.round((slide - PAD) * pl.k * pl.dpr) / pl.dpr;
  box.style.left = left + 'px'; box.style.top = top + 'px'; box.style.width = pl.cw * pl.k + 'px'; box.style.height = rm._rows * pl.k + 'px';
  rm.setAttribute('data-cam', rm._cam.ox + ',' + rm._cam.oy);
  /* the cast: each figure on its spot, its feet on the floor there, its
     shadow under it, between the layers its spot belongs to */
  var cam = { ox: rm._cam.ox, oy: rm._cam.oy, cw: pl.cw, ch: rm._rows }, cast = ov.querySelector('.sc-cast');
  if (cast) cast.style.bottom = '';
  var figs = ov.querySelectorAll('.sc-cast [data-slot]');
  for (var i = 0; i < figs.length; i++) {
    var el = figs[i], slot = el.getAttribute('data-slot'), spot = spec.spots[slot] || spec.spots.main, p = S.project(cam, spot);
    var fr = el.width ? el.width / 44 : pl.r;
    var fx = Math.round((p[0] - S.FOOT_X) * fr) / fr, fy = Math.round((p[1] - S.FOOT_Y) * fr) / fr;
    el.style.left = (left + fx * pl.k) + 'px'; el.style.top = (top + fy * pl.k) + 'px';
    el.style.width = 44 * pl.k + 'px'; el.style.height = 64 * pl.k + 'px';
    el.style.zIndex = slot === 'main' ? 4 : 2;
    var sh = el.previousElementSibling && el.previousElementSibling.classList.contains('st-sh') ? el.previousElementSibling : null;
    if (!sh) { sh = document.createElement('canvas'); sh.className = 'st-sh'; el.parentNode.insertBefore(sh, el); }
    var sc = S.shadow(fr);
    if (sh.width !== sc.width) { sh.width = sc.width; sh.height = sc.height; sh.getContext('2d').drawImage(sc, 0, 0); }
    sh.style.left = (left + Math.round((p[0] - 13) * fr) / fr * pl.k) + 'px'; sh.style.top = (top + Math.round((p[1] - 4.2) * fr) / fr * pl.k) + 'px';
    sh.style.width = 30 * pl.k + 'px'; sh.style.height = 10 * pl.k + 'px';
    sh.style.zIndex = slot === 'main' ? 4 : 2;
  }
  lens(ov);
  return true;
}
/* THE CAMERA CUTS TO WHOEVER IS TALKING. Every beat used to be one wide
   shot of the whole room, two small men in it. A beat after the room has
   been shown cuts to a medium shot on the speaker (or on you, when you are
   the one asked): the room and the cast scaled together by a whole number of
   device pixels a fine pixel, so nothing is resampled soft, and held so the
   room still fills the frame. The first beat in a room stays wide, to show
   where you are. ov._shot names the figure's slot, or nothing for wide. */
var SHOT_ZOOM = 1.75, SHOT_FILL = 0.72;
/* THE DRAFT WALK IS SHOT ON THE DRAFT STAGE (B19). It played on the court's
   flat set: a dark wall, a grey screen with nothing on it, and half a phone
   of seat squares under two men 54 cells of a 130 cell frame. Now the walk is
   drawn over the 3D room the pick was read in (court.js, opts.grid): the LED
   wall with the club on it, the podium, the families' tables. The camera
   pushes in on the handshake, between the player and the commissioner and
   up to the jersey over them, by the least zoom of at least CER_ZOOM that
   keeps every fine pixel of the room and of the men whole. */
var CER_ZOOM = 1.2, CER_COM = 32, CER_UP = 52;
/* The zoom and the men's trace: the least zoom of at least CER_ZOOM whose
   cell holds the walk from the feet to the top of the jersey (CER_TALL rows)
   in what the caption leaves, else the most that does, never under 1; and
   the finest trace (4 down to 1 fine pixels a cell) that lands every fine
   pixel on whole device pixels. */
var CER_TALL = 104;
function cerScale(pl){
  var q = Math.max(1, Math.round(pl.k / pl.r * pl.dpr)), fits = [];
  for (var n = q; n <= Math.ceil(1.8 * q); n++) if (n === q || CER_TALL * n / q * pl.k <= pl.Hs) fits.push(n);
  var pick = fits.filter(function(n){ return n / q >= CER_ZOOM; })[0] || fits[fits.length - 1];
  var d = pick / q * pl.k * pl.dpr, res = 1;
  for (var r = 4; r >= 1; r--) { var f = d / r; if (f >= 1 && Math.abs(f - Math.round(f)) < 0.01) { res = r; break; } }
  return { s: pick / q, R: res };
}
function cerLens(ov, L, rm, st){
  var S = S3(), pl = plan3(ov), box = rm.querySelector('.st3');
  if (!S || !pl || !box || !box.style.width || !rm._cam) return;
  var spec = S.build(rm.getAttribute('data-room'), JSON.parse(rm.getAttribute('data-o') || '{}'));
  if (!spec || !spec.spots || !spec.spots.main) return;
  var cz = cerScale(pl), s = cz.s, n = function(v){ return parseFloat(v) || 0; };
  var W = st.clientWidth, H = st.clientHeight, bl = n(box.style.left), bt = n(box.style.top), bw = n(box.style.width), bh = n(box.style.height);
  var pa = S.project(rm._cam, spec.spots.main);
  var mx = bl + (pa[0] + CER_COM / 2) * pl.k, my = bt + (pa[1] - CER_UP) * pl.k;
  var tx = W / 2 - s * mx, ty = pl.hh + pl.Hs * 0.5 - s * my;
  /* where the walk is taller than what the caption leaves (a desktop's close
     wide shot), his feet sit just above the caption rather than under it */
  ty = Math.min(ty, pl.hh + pl.Hs - 4 * s * pl.k - s * (bt + pa[1] * pl.k));
  tx = Math.min(-s * bl, Math.max(W - s * (bl + bw), tx));
  ty = Math.min(-s * bt, Math.max(H - s * (bt + bh), ty));
  tx = Math.round((s * bl + tx) * pl.dpr) / pl.dpr - s * bl;
  ty = Math.round((s * bt + ty) * pl.dpr) / pl.dpr - s * bt;
  L.style.transform = 'translate(' + tx.toFixed(3) + 'px,' + ty.toFixed(3) + 'px) scale(' + s + ')';
  /* the court canvas on the room's cell grid: K CSS pixels a cell, from the
     whole cell at or above and left of the stage's corner */
  var K = s * pl.k, X0 = tx + s * bl, Y0 = ty + s * bt, a = Math.floor(-X0 / K), b = Math.floor((pl.hh - Y0) / K);
  var left = X0 + a * K, top = Y0 + b * K - pl.hh;
  ov._cerG = { k: K, left: Math.round(left * pl.dpr) / pl.dpr, top: Math.round(top * pl.dpr) / pl.dpr, cw: Math.ceil((W - left) / K) + 1, ch: Math.ceil((H - pl.hh - top) / K) + 1,
    /* court.js stands a man 22 cells right of x and his sprite's top 62 above
       y; the room's spot is his feet, FOOT_X and FOOT_Y into the sprite */
    floorY: pa[1] - b - S.FOOT_Y + 62, cx: pa[0] - a + (22 - S.FOOT_X) + CER_COM / 2, zoom: s, R: cz.R };
  if (ov._cerFit) ov._cerFit();
}
/* A WIDE SHOT KEEPS EVERYONE ABOVE THE CAPTION. On a wide screen the room
   runs on under the caption, and a room whose spot is near the front (the
   office) stood the man with his feet behind it. The picture rises by whole
   device pixels until the lowest feet clear the caption, never so far that
   the room's foot leaves the bottom of the window. */
function liftWide(ov, L, rm, st){
  var pl = plan3(ov), box = rm.querySelector('.st3'); if (!pl || !box || !box.style.height) return;
  var n = function(v){ return parseFloat(v) || 0; }, low = 0;
  ov.querySelectorAll('.sc-cast [data-slot]').forEach(function(f){ low = Math.max(low, n(f.style.top) + n(f.style.height) * 0.93); });
  var over = low - (pl.hh + pl.Hs - 6); if (over <= 0) return;
  var room = n(box.style.top) + n(box.style.height) - st.clientHeight;
  var ty = -Math.min(over, Math.max(0, room));
  ty = Math.round(ty * pl.dpr) / pl.dpr;
  if (ty < 0) L.style.transform = 'translate(0px,' + ty.toFixed(3) + 'px)';
}
function lens(ov){
  var L = ov.querySelector('.sc-lens'); if (!L) return;
  L.style.transform = '';
  var slot = ov._shot, rm = ov.querySelector('.sc-3d'), st = ov.querySelector('.sc-stage');
  if (ov._cer && rm && st) { cerLens(ov, L, rm, st); return; }
  if (!slot && rm && st) { liftWide(ov, L, rm, st); return; }
  if (!slot || !rm || !st) return;
  var fig = ov.querySelector('.sc-cast [data-slot="' + slot + '"]'), box = rm.querySelector('.st3');
  if (!fig || !fig.style.width || !box || !box.style.width) return;
  var pl = plan3(ov); if (!pl) return;
  /* SHOT_ZOOM, or less where his whole height would not fit in what the
     caption leaves (a desktop's wide shot is already close): the man at
     most SHOT_FILL of it, on whole device pixels */
  var q = Math.max(1, Math.round(pl.k / pl.r * pl.dpr));
  var s = Math.min(Math.round(SHOT_ZOOM * q), Math.floor(SHOT_FILL * pl.Hs / (54 * pl.k) * q)) / q;
  if (s <= 1) return;
  var n = function(v){ return parseFloat(v) || 0; };
  var W = st.clientWidth, H = st.clientHeight;
  var px = n(fig.style.left) + n(fig.style.width) / 2, py = n(fig.style.top) + n(fig.style.height) * 0.4;
  var tx = W / 2 - s * px, ty = pl.hh + pl.Hs * 0.46 - s * py;
  var bl = n(box.style.left), bt = n(box.style.top), bw = n(box.style.width), bh = n(box.style.height);
  tx = Math.min(-s * bl, Math.max(W - s * (bl + bw), tx));
  ty = Math.min(-s * bt, Math.max(H - s * (bt + bh), ty));
  /* the room's first fine pixel on a whole device pixel, so all of them are */
  tx = Math.round((s * bl + tx) * pl.dpr) / pl.dpr - s * bl;
  ty = Math.round((s * bt + ty) * pl.dpr) / pl.dpr - s * bt;
  L.style.transform = 'translate(' + tx.toFixed(3) + 'px,' + ty.toFixed(3) + 'px) scale(' + s + ')';
}
function roomHTML(room, c){
  if (K && STAGE_ROOM[room] && S3()) return stageHTML(room, c);
  if (K && PIX_ROOM[room]) return pixRoomHTML(room, c);
  var v = 'style="--c1:' + c.c1 + ';--c2:' + c.c2 + '"';
  switch (room) {
    case 'arena':
      return '<div class="sc-room rm-arena" ' + v + '><div class="crowd' + (c.loud ? ' loud' : '') + '"></div><i class="beam" style="left:4%"></i><i class="beam" style="right:4%"></i>'
        + '<div class="board">' + esc(c.board || '') + '</div><div class="floor"></div></div>';
    case 'press': {
      var mics = '';
      for (var m = 0; m < 3; m++) mics += '<i class="mic" style="left:' + (44 + m * 5) + '%"></i>';
      var fl = '';
      if (!REDUCED) for (var f = 0; f < 6; f++) fl += '<i class="flash" style="left:' + (8 + f * 15) + '%;top:' + (30 + (f % 3) * 12) + '%;animation-delay:' + (f * 0.43).toFixed(2) + 's"></i>';
      return '<div class="sc-room rm-press" ' + v + '>' + fl + '<div class="sc-front"><div class="table"></div>' + mics + '</div></div>';
    }
    case 'draft':
      return '<div class="sc-room rm-draft" ' + v + '><i class="beam" style="left:8%"></i><i class="beam" style="right:8%"></i>'
        + '<div class="screen">' + esc(c.board || 'DRAFT') + '</div><div class="stage"></div><div class="sc-front"><div class="podium"></div></div></div>';
    case 'studio':
      return '<div class="sc-room rm-studio" style="--oc:' + c.oc + '"><div class="screens"><i></i><i></i><i></i></div><div class="logo">' + esc(c.outlet || '') + '</div><div class="sc-front"><div class="desk"></div></div></div>';
    case 'gym': {
      var bn = '';
      for (var b = 0; b < 4; b++) bn += '<i class="banner" style="left:' + (8 + b * 23) + '%"></i>';
      return '<div class="sc-room rm-gym" ' + v + '>' + bn + '<div class="bleach"></div><div class="floor"></div></div>';
    }
    case 'locker':
      return '<div class="sc-room rm-locker" ' + v + '><div class="lockers"></div><div class="sc-front"><div class="bench"></div></div></div>';
    case 'hall':
      return '<div class="sc-room rm-hall"><div class="plaque">' + esc(c.board || 'HALL OF FAME') + '</div><div class="floor"></div></div>';
    default:
      return '<div class="sc-room rm-studio" style="--oc:' + c.oc + '"></div>';
  }
}
function confettiHTML(c){
  if (REDUCED) return '';
  var out = '', cols = [c.c1, c.c2, '#e8b33c', '#ffffff'];
  for (var i = 0; i < 46; i++) {
    out += '<i style="left:' + ((i * 37) % 100) + '%;background:' + cols[i % 4] + ';animation-duration:' + (2.2 + (i % 7) * 0.35).toFixed(2) + 's;animation-delay:' + (-(i % 11) * 0.31).toFixed(2) + 's"></i>';
  }
  return '<div class="sc-confetti">' + out + '</div>';
}

// ─── the context a scene is told in ─────────────────────────────────────────

function last(name){ var p = String(name || '').trim().split(/\s+/); return p[p.length - 1] || name; }
/* WHERE HE IS DECIDES WHAT HE WEARS. Off the floor (his place, a hotel, the
   front office, the podium) he is in his own clothes; on it, in the uniform
   and his court gear. A suit or the draft cap is the scene's call and stays.
   Only he is dressed: a rival or a real man is drawn as he always was. */
var STREET_ROOMS = { home: 1, hotel: 1, office: 1, press: 1 };
function wearCtx(room, pose){ return pose === 'suit' || pose === 'cap' ? 'suit' : STREET_ROOMS[room] ? 'street' : 'court'; }
function dressMe(o, lookCtx){ return window.RTF_WARD && lookCtx !== 'suit' ? window.RTF_WARD.dress(o, lookCtx) : o; }
function ctxOf(L, extra){
  var k = C.colorsOf(L);
  var team = L.team || (L.draft && L.draft.team) || null;
  var rv = C.roadView ? C.roadView(L) : null;
  var c = {
    L: L, name: L.name, last: last(L.name), num: L.num, look: L.ht > 0 ? Object.assign({}, L.look || B.lookFor(L.seed), { ht: L.ht, wt: L.wt }) : L.look || B.lookFor(L.seed), age: L.age,
    c1: k.primary, c2: k.secondary, year: L.year, team: team,
    teamName: team ? E.teamName(team) : '', nick: team ? (E.TEAM_NAMES[team] || team) : '',
    school: L.am && L.am.college ? L.am.college : (L.am && L.am.hs ? L.am.hs.name : ''),
    level: rv ? rv.level : 'NBA', persona: C.personaOf ? C.personaOf(L) : '',
    rival: L.rival || null,
    coach: C.myCoach ? C.myCoach(L) : '', commish: C.say ? C.say(L, '{commish}') : '',
  };
  if (L.final && L.final.jersey) {
    var jk = E.clubSkin ? E.clubSkin(L.final.jersey) : null;
    c.jerseyName = E.teamName(L.final.jersey); c.jc1 = jk ? jk.primary : c.c1; c.jc2 = jk ? jk.secondary : c.c2;
  }
  for (var x in extra || {}) c[x] = extra[x];
  return c;
}
function T(tx, c){ var n = 0; while (typeof tx === 'function' && n++ < 4) tx = tx(c); return tx; }
/* One of a few lines, the same one for the whole showing. */
function vary(list){ return function(c){ return list[(c.vseed || 0) % list.length]; }; }

// ─── the scenes ─────────────────────────────────────────────────────────────

/* A scene is a list of beats: { who, room, pic, pose, tx, loud, confetti,
   board, feed }. `pic` is me, rival, both or none. The intro beats for a
   decision (a press conference, Game 7, signing day) are in CARD_INTROS,
   keyed on the engine's card id, and the decision itself is appended by the
   player, so the words on the buttons are always the engine's. */
var SCENES = {
  draft: [
    { who: 'commish', room: 'draft', pic: null, board: function(c){ return 'DRAFT ' + (c.year - 1); },
      tx: function(c){ return 'With the ' + C.ordinal(c.pick) + ' pick in the ' + (c.year - 1) + ' draft, the ' + c.teamName + ' select...'; } },
    { who: 'commish', room: 'draft', pic: 'me', pose: 'cap', shot: 'jersey', board: function(c){ return c.nick.toUpperCase(); },
      tx: function(c){ return c.name + '.'; } },
    { who: 'vance', room: 'draft', pic: 'me', pose: 'cap', shot: 'jersey', board: function(c){ return c.nick.toUpperCase(); },
      tx: vary([
        function(c){ return 'He walks across the stage in a ' + c.nick + ' cap. Somewhere a family is losing its mind.'; },
        function(c){ return 'The handshake, the hat, the photo. ' + c.last + ' is a ' + c.nick.replace(/s$/, '') + '.'; },
      ]) },
  ],
  undrafted: [
    { who: 'bell', room: 'locker', pic: 'me', pose: 'suit',
      tx: function(c){ return 'Sixty names. Not ' + c.last + '. The suit stays on until the phone rings.'; } },
    { who: 'whit', room: 'studio', pic: null, tx: 'Undrafted is a door, not a wall. Ask anybody who walked through it.' },
  ],
  /* A FIRST NBA NIGHT IS WHERE YOU ARE ON THE DEPTH CHART. pickScene picks
     one off the role the engine gave you: a starter is introduced, a rotation
     player checks in off the bench, the end of the bench waves a towel and
     waits, and a two-way rookie opens the season in the G League. A
     checking-in-on-opening-night scene for an undrafted two-way player was
     the bug report. */
  debut_start: [
    { who: 'narr', room: 'locker', pic: 'me', pose: 'stand', name: function(c){ return c.home ? '6:58 PM' : '7:04 PM'; }, role: 'Opening night',
      tx: vary([
        function(c){ return 'Your name is on the whiteboard in the starting five. ' + c.vet.split(' ')[0] + ' taps it twice on his way out.'; },
        function(c){ return 'Tape, shoes, tape again. ' + c.vet.split(' ')[0] + ' sits down next to you. "Breathe. They pay you for the fourth quarter, not the first minute."'; },
      ]) },
    { who: 'vance', room: 'arena', pic: 'me', pose: 'ball', shot: 'debut', loud: true, board: function(c){ return '#' + c.num; },
      tx: function(c){ return c.home ? 'And starting, from ' + c.from + '. Number ' + c.num + '. ' + c.name + '!' : 'On the road for his first one. ' + c.name + ' starts. The boos are a compliment.'; } },
    { who: 'bell', room: 'arena', pic: 'me', pose: 'stand', board: function(c){ return '#' + c.num; },
      tx: function(c){ return c.fam ? c.fam + ' is in section 112 with a sign nobody can read from here.' : 'Somebody back home has this on a phone propped against a cereal box.'; } },
  ],
  debut_bench: [
    { who: 'narr', room: 'arena', pic: 'me', pose: 'stand', name: 'First quarter', role: 'Opening night',
      tx: vary([
        function(c){ return 'Four minutes left in the first. ' + c.coach + ' looks down the bench and says your name.'; },
        function(c){ return 'First timeout. An assistant taps your knee. You are in.'; },
      ]) },
    { who: 'vance', room: 'arena', pic: 'me', pose: 'ball', shot: 'debut', board: function(c){ return '#' + c.num; },
      tx: vary([
        function(c){ return 'Checking in for the ' + c.nick + ', the rookie. ' + c.name + '. Number ' + c.num + '.'; },
        function(c){ return 'Here comes ' + c.last + ' off the bench. First NBA minutes. Let\'s see what he\'s got.'; },
      ]) },
    { who: 'bell', room: 'arena', pic: 'me', pose: 'stand', board: function(c){ return '#' + c.num; },
      tx: function(c){ return c.older ? 'He took the long way here. ' + c.age + ' years old, first minute in the league.' : 'His first touch goes right back out. Nerves. The second one goes in.'; } },
  ],
  debut_dnp: [
    { who: 'narr', room: 'arena', pic: 'me', pose: 'stand', name: 'Opening night', role: 'End of the bench',
      tx: vary([
        function(c){ return 'You are in uniform. You are not in the game. Forty-eight minutes of standing up for timeouts.'; },
        function(c){ return 'Fifteenth man. You get a towel and the best seat in the house.'; },
      ]) },
    { who: 'vet', room: 'locker', pic: 'me', pose: 'stand',
      tx: function(c){ return 'Hey. I sat for a month my first year. Stay ready so you don\'t have to get ready.'; } },
    { who: 'narr', room: 'arena', pic: 'me', pose: 'ball', shot: 'debut', name: function(c){ return c.when; }, role: 'Garbage time',
      tx: function(c){ return 'Up ' + c.margin + ' with three minutes left, the crowd starts chanting your name before ' + c.coach + ' even looks down the bench. You check in. Your first NBA bucket counts the same as any other.'; } },
  ],
  debut_gl: [
    { who: 'narr', room: 'arena', pic: 'me', pose: 'stand', name: 'Opening night', role: 'G League',
      tx: vary([
        function(c){ return 'The ' + c.nick + ' open the season without you. You watch it on a laptop in a hotel near the G League arena.'; },
        function(c){ return 'Two-way life. The big club opens at home. You open in a gym that seats three thousand, and two thousand came.'; },
      ]) },
    { who: 'narr', room: 'arena', pic: 'me', pose: 'ball', name: 'G League', role: 'Week one',
      tx: function(c){ return 'Thirty-four minutes a night down here. Every one of them gets cut up and sent to the front office.'; } },
    { who: 'agent', room: 'hotel', pic: 'me', pose: 'up',
      tx: function(c){ return 'It\'s ' + c.agent.split(' ')[0] + '. Pack a bag. The ' + c.nick + ' are short a body tomorrow and they asked for you.'; } },
  ],
  title: [
    { who: 'vance', room: 'arena', pic: 'me', pose: 'up', loud: true, confetti: true, shot: 'title', board: 'CHAMPIONS',
      tx: vary([function(c){ return 'The ' + c.nick + ' are champions! ' + c.last + ' is on the scorer\'s table with both arms up.'; },
        function(c){ return 'It\'s over! The ' + c.nick + ' win the title! ' + c.last + ' is sprinting toward the corner and nobody can catch him.'; },
        function(c){ return 'Champions! Confetti everywhere. ' + c.last + ' drops to the floor and just lies there, smiling at the rafters.'; }]) },
    { who: 'bell', room: 'arena', pic: 'me', pose: 'trophy', confetti: true, board: 'CHAMPIONS',
      tx: function(c){ return c.fmvp ? vary(['Finals MVP too. He has not let go of the trophy and nobody is asking him to.', 'Finals MVP. He holds the little trophy up next to the big one for the cameras.'])(c)
        : vary(['The trophy comes down the line. ' + c.last + ' holds it like it might leave.', 'Somebody hands ' + c.last + ' the trophy. He kisses it and hands it straight back to the vets.', c.last + ' finds his family in the crowd and points at them with the trophy.'])(c); } },
  ],
  ring2: [
    { who: 'vance', room: 'arena', pic: 'me', pose: 'trophy', loud: true, confetti: true, shot: 'title', board: 'CHAMPIONS',
      tx: function(c){ return 'Ring number ' + c.ring + ' for ' + c.last + '. This is starting to look like a habit.'; } },
  ],
  finals_loss: [
    { who: 'vance', room: 'arena', pic: 'me', pose: 'stand', board: 'FINAL',
      tx: vary([function(c){ return 'The other bench pours onto the floor. ' + c.last + ' stands at half court and watches them celebrate.'; },
        function(c){ return c.last + ' shakes every hand on the other side, then walks off without looking back.'; },
        function(c){ return 'Two wins short. ' + c.last + ' sits on the bench with a towel over his head until the arena empties out.'; }]) },
  ],
  g7_make: [
    { who: 'vance', room: 'arena', pic: 'me', pose: 'up', loud: true, board: function(c){ return c.single ? 'WINNERS' : 'GAME 7'; },
      tx: function(c){ return c.single ? vary(['BANG! At the buzzer! They advance!', 'Rises, fires... GOT IT! Ballgame!', 'He did it! Survive and advance!'])(c) : vary(['BANG! At the buzzer! Series over!', 'Rises, fires... GOT IT! Ballgame! Series!', 'For the series... GOOD! Pandemonium!'])(c); } },
    { who: 'hollis', room: 'studio', pic: null, tx: function(c){ return c.passed ? 'Everybody in the building thought ' + c.last + ' was shooting it. He found the open man.' : vary([function(c){ return 'Every kid in a driveway counts down from three. ' + c.last + ' just did it for real.'; },
      function(c){ return 'They knew it was going to him. He knew they knew. Didn\'t matter.'; },
      function(c){ return 'Pressure is a privilege. ' + c.last + ' just cashed it in.'; }])(c); } },
  ],
  g7_make_lost: [
    { who: 'vance', room: 'arena', pic: 'me', pose: 'up', loud: true, board: 'GAME 7',
      tx: vary(['GOT IT! He hit it! ...Wait. They are pushing it up the floor.', 'Rises, fires, GOOD! And the other bench is already sprinting.']) },
    { who: 'vance', room: 'arena', pic: 'me', pose: 'stand', board: 'FINAL',
      tx: function(c){ return 'They got one last shot, and it tied it. Then overtime got away. ' + c.last + ' did his job. It wasn\'t enough.'; } },
    { who: 'hollis', room: 'studio', pic: null, tx: function(c){ return c.passed ? 'Nobody will remember that pass. He will. That one is his.' : 'Nobody will remember the shot he made. He will. That one is his.'; } },
  ],
  g7_miss_won: [
    { who: 'vance', room: 'arena', pic: 'me', pose: 'stand', board: 'GAME 7',
      tx: function(c){ return 'Off the rim! Loose ball! ' + (c.mate ? c.mate.split(' ').pop() : 'A teammate') + ' flies in... TIPS IT IN AT THE HORN!'; } },
    { who: 'bell', room: 'arena', pic: 'me', pose: 'up', loud: true, board: 'WINNERS',
      tx: function(c){ return c.last + ' is the first one to reach ' + (c.mate ? c.mate.split(' ')[0] : 'him') + '. He owes him dinner for a year.'; } },
  ],
  g7_miss: [
    { who: 'vance', room: 'arena', pic: 'me', pose: 'stand', board: 'GAME 7',
      tx: function(c){ return c.home === false || c.home === 0 ? 'Off the rim. Overtime goes the other way. Their building erupts all at once.' : 'Off the rim. Overtime goes the other way. The building goes quiet all at once.'; } },
    { who: 'coach', room: 'locker', pic: 'me', pose: 'stand', tx: function(c){ return c.lost ? 'You lost the ball. It happens to everybody who ever had it that late. We don\'t get here without you.' : c.passed ? 'That was the right pass. Every time. Some nights it doesn\'t fall.' : vary(['I would give you that shot again tomorrow. Every time.', 'Look at me. That was the right shot. Some nights it doesn\'t fall.', 'We don\'t get here without you. Remember that before you remember the miss.'])(c); } },
  ],
  mvp: [
    { who: 'hollis', room: 'studio', pic: null, tx: function(c){ return 'It is official. ' + c.name + ' is the Most Valuable Player.'; } },
    { who: 'sato', room: 'draft', pic: 'me', pose: 'trophy', shot: 'award', tx: function(c){ return c.line ? c.line + ' a night. The numbers made the case. The tape closed it.' : 'The numbers made the case. The tape closed it.'; } },
  ],
  allstar: [
    { who: 'hollis', room: 'arena', pic: 'me', pose: 'ball', shot: 'allstar', loud: true, board: 'ALL-STAR', tx: vary([function(c){ return 'First All-Star nod for ' + c.name + '. The coaches saw it before the fans did.'; },
      function(c){ return c.name + ' is an All-Star. He found out in the trainer\'s room and called home before he called anybody else.'; },
      function(c){ return 'First All-Star weekend for ' + c.last + '. He is going to need a bigger suitcase.'; }]) },
  ],
  ncaa: [
    { who: 'vance', room: 'arena', pic: 'me', pose: 'up', loud: true, confetti: true, shot: 'title', board: 'NATIONAL CHAMPS',
      tx: function(c){ return c.school + ' is national champion! ' + c.last + ' is climbing the ladder with scissors.'; } },
  ],
  state: [
    { who: 'greer', room: 'gym', pic: 'me', pose: 'up', confetti: true, shot: 'title',
      tx: function(c){ return c.school + ' wins state. The whole town is on the floor. ' + c.last + ' is somewhere in the middle of it.'; } },
  ],
  /* A TRADE IS TOLD THE WAY IT REACHES YOU, and that is almost never a
     podium. pickScene picks one of these off when it happened and how, and
     every one of them ends on trade_arrive, in the new colours. */
  trade_home: [
    { who: 'narr', room: 'home', pic: 'me', pose: 'stand', name: '11:42 PM', role: 'Home',
      tx: vary([
        function(c){ return 'The house is quiet. ' + (c.famRole === 'mom' ? 'Your mom is staying the week.' : c.fam + ' fell asleep on the couch an hour ago.') + ' Your phone lights up the ceiling.'; },
        function(c){ return 'You are halfway through a movie you will never finish. The phone buzzes on the table. Then again. Then again.'; },
      ]) },
    { who: 'agent', room: 'home', pic: 'me', pose: 'sad1',
      tx: function(c){ return 'It\'s ' + c.agent.split(' ')[0] + '. You sitting down? The ' + c.fromNick + ' just traded you to the ' + c.toNick + '.'; } },
    { who: 'agent', room: 'home', pic: 'me', pose: 'sad1',
      tx: function(c){ return (c.back ? c.back + ' goes the other way. ' : '') + 'It\'s done. There is a flight at nine. I\'m sorry nobody called you first.'; } },
    { who: 'fam', room: 'home', pic: 'me', pose: 'stand',
      tx: vary([
        function(c){ var w = c.city || 'The ' + c.toNick; return c.famRole === 'mom' ? 'Baby. ' + w + '? Okay. Okay. I\'ll help you pack.' : c.kids ? (c.city ? c.city + '? ' : '') + 'What do we tell the kids?' : (c.city ? 'So we\'re moving to ' + c.city + '. Tonight?' : 'So we\'re moving. Tonight?'); },
        function(c){ return c.famRole === 'mom' ? 'They don\'t know what they just gave away. Go show them.' : 'Hey. Look at me. They wanted you. That\'s what this means.'; },
      ]) },
  ],
  trade_practice: [
    { who: 'narr', room: 'locker', pic: 'me', pose: 'stand', name: '10:15 AM', role: 'Shootaround', club: 'from',
      tx: function(c){ return 'A staffer walks onto the floor and waits by the baseline. Everybody stops. Everybody knows what that means.'; } },
    { who: 'oldgm', room: 'office', pic: 'me', pose: 'stand', club: 'from',
      tx: function(c){ return 'Close the door. I wanted you to hear it from me. We traded you to the ' + c.toNick + '.'; } },
    { who: 'oldgm', room: 'office', pic: 'me', pose: 'sad1', club: 'from',
      tx: function(c){ return (c.back ? 'We get ' + c.back + '. ' : '') + 'It was a basketball decision. It wasn\'t about you. Thank you for everything.'; } },
    { who: 'mate', room: 'locker', pic: 'me', pose: 'stand', club: 'from',
      tx: vary([
        function(c){ return 'Your stuff is already in a bag. ' + c.oldmate.split(' ')[0] + ' is sitting on it. "Go kill it over there. Just not against us."'; },
        function(c){ return c.oldmate.split(' ')[0] + ' is waiting at your locker. A hug. "You were the best part of this place. Don\'t forget to call."'; },
      ]) },
  ],
  trade_road: [
    { who: 'narr', room: 'hotel', pic: 'me', pose: 'stand', name: '1:08 AM', role: 'Road trip', club: 'from',
      tx: function(c){ return 'Hotel room. A knock at the door. The traveling secretary, holding a plane ticket and a sad smile.'; } },
    { who: 'oldgm', room: 'hotel', pic: 'me', pose: 'sad1', club: 'from',
      tx: function(c){ return 'Sorry about the hour. Deadline\'s at three. We sent you to the ' + c.toNick + (c.back ? ' for ' + c.back : '') + '. You don\'t play tomorrow.'; } },
    { who: 'agent', room: 'hotel', pic: 'me', pose: 'stand',
      tx: function(c){ return 'I heard twenty minutes ago. Get some sleep. The ' + c.toNick + ' want you for the stretch run, and they mean it.'; } },
  ],
  trade_leak: [
    { who: 'narr', room: 'home', pic: 'me', pose: 'stand', name: '9:47 PM', role: 'Home',
      tx: function(c){ return 'You are on the couch scrolling. Your name is on the screen before your phone rings.'; } },
    { who: 'feed', room: 'home', pic: 'me', pose: 'sad1', tx: '',
      feed: function(c){ return [
        { h: '@thefloorwire', t: 'Sources: the ' + c.fromNick + ' are trading ' + c.name + ' to the ' + c.toNick + (c.back ? ' for ' + c.back : '') + '.', likes: 4100 + (c.vseed || 0) * 13 },
        { h: HANDLES[(c.vseed || 0) % HANDLES.length], t: c.fromNick + ' fans in shambles right now.', likes: 380 + (c.vseed || 0) },
      ]; } },
    { who: 'agent', room: 'home', pic: 'me', pose: 'stand',
      tx: function(c){ return 'I know. I know. It leaked before they called me. It\'s real. Pack light, you can send for the rest.'; } },
  ],
  trade_ask: [
    { who: 'narr', room: 'home', pic: 'me', pose: 'stand', name: '2:30 PM', role: 'The summer',
      tx: 'You asked out in the spring. The phone has been face down on the counter ever since.' },
    { who: 'agent', room: 'home', pic: 'me', pose: 'up',
      tx: function(c){ return 'You got your wish. You\'re a ' + c.toNick.replace(/s$/, '') + '. They gave up real stuff for you, so make them right.'; } },
  ],
  trade_arrive: [
    { who: 'newgm', room: 'office', pic: 'me', pose: 'suit',
      tx: vary([
        function(c){ return 'Welcome to ' + (c.city || 'the ' + c.toNick) + '. We have wanted you for a year. Your locker is ready.'; },
        function(c){ return 'Big day for us. You make us better the second you walk in. Let\'s go to work.'; },
        function(c){ return 'Glad you\'re here. We traded for who you are, not who you were. Show us.'; },
      ]) },
    { who: 'bell', room: 'arena', pic: 'me', pose: 'ball', board: function(c){ return c.toNick.toUpperCase(); },
      tx: function(c){ return 'First practice with the ' + c.toNick + '. New jersey. ' + (c.num ? 'Number ' + c.num + ', if he can keep it.' : 'Same game.'); } },
  ],
  milestone: [
    { who: 'sato', room: 'studio', pic: 'me', pose: 'ball', tx: function(c){ return c.text + ' Only a few have been there.'; } },
  ],
  retire: [
    { who: 'kim', room: 'press', pic: 'me', pose: 'suit', tx: vary([function(c){ return c.name + ' steps to the podium in a suit and no jersey. Everybody knows why.'; },
      function(c){ return 'Every seat is taken. ' + c.last + ' taps the microphone twice and smiles. He has been rehearsing this one.'; },
      function(c){ return c.last + ' walks out with a cup of coffee and a piece of paper he never looks at.'; }]) },
    { who: 'hollis', room: 'studio', pic: null, tx: function(c){ return c.verdict ? 'The word around the league: ' + c.verdict.toLowerCase() + '.' : 'An era ends.'; } },
  ],
  hall: [
    { who: 'vance', room: 'hall', pic: 'me', pose: 'suit', shot: 'hall', board: 'HALL OF FAME',
      tx: function(c){ return 'Enshrined. ' + c.name + ', ' + c.from + ' to ' + c.to + '.'; } },
    { who: 'hollis', room: 'hall', pic: 'me', pose: 'suit', board: 'HALL OF FAME', tx: function(c){ return c.blurb || 'A career for the ages.'; } },
  ],
  /* The night the ring is handed out and a banner goes up, the first home
     game after a title. */
  ring_night: [
    { who: 'vance', room: 'arena', pic: 'me', pose: 'stand', shot: 'ring', loud: true, board: 'RING NIGHT',
      tx: function(c){ return 'Ring night. The lights go down and the ' + c.nick + ' raise a banner for ' + (c.year - 1) + '.'; } },
    { who: 'bell', room: 'arena', pic: 'me', pose: 'stand', shot: 'ring', loud: true, board: 'RING NIGHT',
      tx: function(c){ return c.last + ' gets the loudest one. He puts the ring on and does not take it off for warmups.'; } },
  ],
  /* A number going to the rafters, told on the way out of a career. */
  rafters: [
    { who: 'vance', room: 'arena', pic: 'me', pose: 'suit', shot: 'rafters', loud: true, board: function(c){ return '#' + c.num; },
      tx: function(c){ return 'Number ' + c.num + ' goes up. Nobody in ' + (c.jerseyName || 'the building') + ' will wear it again.'; } },
  ],
  /* Draft night's other half: the man you will be measured against. */
  tape: [
    { who: 'sato', room: 'studio', pic: 'both', pose: 'cap', tape: true,
      tx: function(c){ return c.rival ? 'Same class. ' + c.rival.name + ' went ' + C.ordinal(c.rival.pick) + '. Remember the name. You will hear it for fifteen years.' : ''; } },
  ],
  rival_mvp: [
    { who: 'whit', room: 'studio', pic: 'rival', pose: 'trophy', tx: function(c){ return c.rival.name + ' wins MVP. You came into the league together. Just saying.'; } },
  ],
};
/* Until you land, you are still in the old club's colours: every beat of a
   trade scene before trade_arrive is set at the club you are leaving. */
['trade_home', 'trade_practice', 'trade_road', 'trade_leak', 'trade_ask'].forEach(function(id){ SCENES[id].forEach(function(b){ b.club = 'from'; }); });
/* What is said before a decision is put to you. */
var CARD_INTROS = {
  presser: function(card, c){ return [{ who: c.level === 'College' ? 'greer' : 'kim', room: 'press', pic: 'me', pose: card.topic === 'draft' ? 'cap' : card.topic === 'title' || card.topic === 'mvp' ? 'trophy' : 'stand',
    tx: card.topic === 'finals_loss' ? vary(['The microphones are on. Nobody wants to go first.', 'A long pause. Somebody in the back clears his throat.', 'He sits down. Puts the cap on backwards. Waits.'])
      : vary(['The microphones are on. Here we go.', 'Twenty cameras, one chair. He sits down.', 'The room goes quiet when he walks in.', 'Somebody shouts his name. Then the questions start.']) }]; },
  clutch: function(card, c){ return [{ who: 'vance', room: 'arena', pic: 'me', pose: 'ball', loud: true, board: 'GAME 7',
    tx: vary([function(){ return 'Game 7. Tied. Nine seconds left. The ball is in ' + c.last + '\'s hands and nobody in the building is sitting down.'; },
      function(){ return 'Timeout. Game 7, all square. Everybody in the building knows where this ball is going.'; },
      function(){ return 'Nine seconds. Season on the line. ' + c.last + ' takes the inbound and looks up at the clock.'; }]) },
    { who: 'hollis', room: 'arena', pic: 'me', pose: 'ball', loud: true, board: 'GAME 7', tx: function(){ return LOOK_SAY[card.ctx && card.ctx.look] || 'Watch the defense. They will show you something.'; } }]; },
  amclutch: function(card, c){ return [{ who: c.level === 'High school' ? 'greer' : 'vance', room: c.level === 'High school' ? 'gym' : 'arena', pic: 'me', pose: 'ball', loud: true,
    board: 'TIED', tx: vary(['Tied. Last possession. Everybody knows who is getting the ball.', 'All square, six seconds. The student section is on its feet.', 'Last shot. Win or go home.']) },
    { who: c.level === 'High school' ? 'greer' : 'hollis', room: c.level === 'High school' ? 'gym' : 'arena', pic: 'me', pose: 'ball', board: 'TIED', tx: function(){ return LOOK_SAY[card.ctx && card.ctx.look] || 'Here it comes.'; } }]; },
  offers: function(card, c){ return [{ who: 'greer', room: 'gym', pic: 'me', pose: 'stand', tx: 'The offers are on the table. Every coach in the gym is pretending not to look at you.' }]; },
  /* THE ENDINGS (career/endings.js) are the biggest moments in a career, so
     they are told before they are asked: the injury in an office with the
     scans on the wall, the walk away at home with what he just won. No line
     here is anybody's but the narrator's: the surgeon is the card's. */
  careerinj: function(card, c){ return [
    { who: 'narr', room: 'office', pic: 'me', pose: 'sad1', name: 'Injury report', role: 'The scans',
      tx: vary(['The scans are on the light board. Nobody in the room is looking at them anymore.', 'Three doctors in the room. Nobody is smiling.']) },
    { who: 'narr', room: 'office', pic: 'me', pose: 'sad1', name: 'Injury report', role: 'The question',
      tx: function(){ return 'It is worse than a ' + ((card.ctx && card.ctx.kind) || 'bad injury') + '. ' + c.last + ' already knows the question.'; } }]; },
  ontop: function(card, c){ var ring = card.ctx && /ring/.test(card.ctx.won || ''); return [
    { who: 'narr', room: 'home', pic: 'me', pose: ring ? 'trophy' : 'stand', name: 'The summer', role: 'Home',
      tx: ring ? vary(['The trophy is on the coffee table. ' + c.last + ' looks at it for a long time.', 'The parade was a week ago. The confetti is still in the car.'])
        : 'The MVP trophy is on the shelf. The phone has not stopped since.' },
    { who: 'narr', room: 'home', pic: 'me', pose: 'stand', name: 'The summer', role: 'Home',
      tx: 'The best ones know when. Most of them only know after.' }]; },
  commit: function(card, c){ return [{ who: 'greer', room: 'gym', pic: 'me', pose: 'stand', tx: 'Decision day. The hats are on the table. The cameras are rolling.' }]; },
  signing: function(card, c){ return [{ who: 'greer', room: 'gym', pic: 'me', pose: 'stand', tx: 'Signing day. The pen is right there.' }]; },
  declare: function(card, c){ return [{ who: 'hollis', room: 'studio', pic: 'me', pose: 'stand', tx: function(){ return 'The deadline is here. Does ' + c.last + ' stay, or is he gone?'; } }]; },
  after: function(card, c){ return [{ who: 'kim', room: 'press', pic: 'me', pose: 'suit', tx: 'One last question. What comes next?' }]; },
};
/* A MOMENT IS SET UP SEVERAL WAYS, so a fifth buzzer-beater does not open
   like the first: a timeout huddle, the studio's read, the sideline, or the
   crowd, picked off the card's own key, then the call. The coach is never
   quoted, because he is real: the huddle is told, not said. */
var MOMENT_SETUP = {
  huddle: function(k){ return { who: 'narr', room: 'arena', pic: 'me', pose: 'stand', name: 'Timeout', role: 'The bench',
    tx: { buzzer: 'A whiteboard, five guys, one play. Every arrow on it ends with you.', stop: 'The coach draws one name on the board. Yours.', post: 'The play is simple. Get it to you on the block. Go to work.', ft: 'Nobody says a word to you. That is the plan.' }[k] || 'One play drawn up. Everybody knows who it is for.' }; },
  studio: function(k){ return { who: 'hollis', room: 'studio', pic: null,
    tx: { post: 'He has had his way down low all night. Watch the block.', lob: 'When this team runs, look up. Somebody is going to the rim.', steal: 'They have run that swing pass all night. Somebody is going to jump it.', block: 'Never give up on a play. Watch the trailer.', poster: 'Their big man wants to take a charge. Bold.', stop: 'Their best scorer wants the last shot. Who guards him?' }[k] || 'This is the moment you play for.' }; },
  sideline: function(k, road){ return { who: 'bell', room: 'arena', pic: 'me', pose: 'ball', board: 'LIVE',
    tx: { ft: road ? 'They are waving everything they have behind that basket.' : 'Nobody in this building is breathing. They want this one for him.', buzzer: 'Both benches are on their feet. Nobody is sitting.', lob: 'He told me before the game he wanted to get up tonight.', steal: 'He was in the film room until midnight this week.' }[k] || 'You can feel it down here. The floor is shaking.' }; },
};
var MOMENT_SETUPS = { buzzer: ['huddle', 'sideline', 'studio'], ft: ['huddle', 'sideline'], stop: ['huddle', 'studio'], post: ['huddle', 'studio'], poster: ['studio'], block: ['studio'], lob: ['studio', 'sideline'], steal: ['studio', 'sideline'] };
CARD_INTROS.moment = function(card, c){
  var k = card.ctx && card.ctx.m, ways = MOMENT_SETUPS[k] || [], h = B.hash(String(card.key || '') + ':setup');
  /* a playoff night says which game it is on the board, the way a Game 7 does.
     A phone's shot does not reach the board, so the plate says it too. */
  var po = card.ctx && card.ctx.po, board = po ? 'GAME ' + po.n : 'LIVE', set = null;
  var live = { who: 'vance', room: 'arena', pic: 'me', pose: 'ball', loud: true, board: board, tx: card.text || 'It comes down to this.' };
  if (po) live.role = (C.ROUNDS[po.round] ? C.ROUNDS[po.round] + ' · ' : '') + 'Game ' + po.n;
  /* About one moment in four goes straight to the call. */
  if (!ways.length || h % 4 === 0) return [live];
  set = MOMENT_SETUP[ways[h % ways.length]](k, !!card.ctx && card.ctx.home === 0);
  if (set.board) set.board = board;
  return [set, live];
};
/* YOUR CLUB'S MOMENTS (the tm_ cards in career.js). The engine wrote down
   what the summer, the deadline or the season did to your club, and the card
   it dealt is set up here before it is put to you: the office, the empty
   locker, the introduction, the meeting. The names of the men who moved are
   the trade and the signing; everybody who speaks is invented. */
var tw = function(c){ return (c.L.flags && c.L.flags.twNow) || {}; };
var gmOf = function(c){ return C.say(c.L, '{gm}'); };
var vetOf = function(c){ return C.say(c.L, '{tvet}'); };
var gmBeat = function(room, tx){ return { who: 'narr', room: room || 'office', pic: 'me', pose: 'suit', name: gmOf, role: function(c){ return 'General manager, ' + c.nick; }, tx: tx }; };
var vetBeat = function(room, tx, pose){ return { who: 'narr', room: room || 'locker', pic: 'me', pose: pose || 'stand', name: vetOf, role: function(c){ return 'Veteran, ' + c.nick; }, tx: tx }; };
var recOf = function(c){ var s = c.L.season; return s ? s.w + '-' + s.l : ''; };
var TEAM_INTROS = {
  tm_lost_camp: function(card, c){ return [
    { who: 'narr', room: 'locker', pic: null, name: 'Training camp', role: function(){ return 'Day one'; },
      tx: vary([function(){ return 'The nameplate is gone. The hook where ' + tw(c).n + ' hung his jacket is empty.'; },
        function(){ return 'Somebody already moved a rookie into ' + tw(c).n + '\'s old locker. It looks wrong.'; }]) },
    { who: 'bell', room: 'gym', pic: 'me', pose: 'stand', tx: function(){ return tw(c).n + ' is a ' + E.TEAM_NAMES[tw(c).to] + ' now. The ' + c.nick + ' are a different team.'; } }]; },
  tm_lost_media: function(card, c){ return [
    { who: 'kim', room: 'press', pic: 'me', pose: 'suit', tx: vary(['Media day. Every question so far has been about who is not here.', 'Bright lights, a sponsor wall, and one question everybody wants answered.']) }]; },
  tm_retire_locker: function(card, c){ return [
    { who: 'narr', room: 'locker', pic: null, name: 'The locker room', role: 'First week',
      tx: function(){ return 'For years ' + tw(c).n + ' talked first. Now the room is quiet, waiting for somebody.'; } },
    vetBeat('locker', 'Somebody has to say it. Might as well be you.')]; },
  tm_star_practice: function(card, c){ return [
    { who: 'whit', room: 'studio', pic: null, tx: function(){ return 'The ' + c.nick + ' just landed ' + tw(c).n + '. Somebody\'s touches are going down.'; } },
    { who: 'narr', room: 'gym', pic: 'me', pose: 'ball', name: 'First practice', role: function(){ return c.teamName; },
      tx: vary([function(){ return tw(c).n + ' walks in. The whole gym stops for a second, then pretends it didn\'t.'; },
        function(){ return 'Scrimmage, first five. ' + tw(c).n + ' calls for the ball on the first trip.'; }]) }]; },
  tm_star_presser: function(card, c){ return [
    { who: 'kim', room: 'press', pic: null, tx: function(){ return 'New jersey, new number, a podium full of microphones. ' + tw(c).n + ' is a ' + c.nick.replace(/s$/, '') + '.'; } },
    { who: 'hollis', room: 'studio', pic: 'me', pose: 'suit', tx: function(){ return 'Here is the question nobody up there will ask. Whose team is it? Ask ' + c.last + '.'; } }]; },
  tm_rook_camp: function(card, c){ return [
    { who: 'sato', room: 'studio', pic: null, tx: function(){ return C.ordinal(tw(c).pk) + ' pick. ' + tw(c).n + '. The ' + c.nick + ' drafted for the future, and the future plays your spot.'; } },
    { who: 'narr', room: 'gym', pic: 'me', pose: 'stand', name: 'Training camp', role: 'Rookies report',
      tx: function(){ return 'He is nineteen, six foot something, and he keeps looking at you.'; } }]; },
  tm_rook_drill: function(card, c){ return [
    { who: 'narr', room: 'gym', pic: 'me', pose: 'ball', name: 'Last drill of camp', role: 'One on one',
      tx: function(){ return tw(c).n + ' points at you. The whole gym says oooh.'; } }]; },
  tm_rebuild_office: function(card, c){ return [
    gmBeat('office', vary(['Shut the door. Sit down. I want to be straight with you.', 'We looked at the books. We looked at the West and the East. We are starting over.'])),
    gmBeat('office', 'Picks, kids, cap space. Two years of it, maybe three. I need to know where you are.')]; },
  tm_rebuild_media: function(card, c){ return [
    { who: 'whit', room: 'studio', pic: null, tx: function(){ return 'The ' + c.nick + ' sold everything not nailed down this summer. Is ' + c.last + ' nailed down?'; } }]; },
  tm_allin_office: function(card, c){ return [
    gmBeat('office', vary(['We spent. We traded picks we will miss. This is the year.', 'Ownership signed off on the tax bill. That is how serious this is.'])),
    { who: 'sato', room: 'studio', pic: null, tx: function(){ return 'The ' + c.nick + ' are all in. The window is now, and windows close.'; } }]; },
  tm_dl_buy: function(card, c){ return [
    { who: 'bell', room: 'studio', pic: null, board: 'DEADLINE', tx: function(){ return 'Breaking. The ' + c.nick + ' add ' + tw(c).n + '. They are going for it.'; } },
    { who: 'narr', room: 'gym', pic: 'me', pose: 'ball', name: 'Shootaround', role: 'The next morning',
      tx: function(){ return tw(c).n + ' walks in still wearing his old warmups. Somebody hands him a reversible.'; } }]; },
  tm_dl_sell_room: function(card, c){ return [
    { who: 'bell', room: 'studio', pic: null, board: 'DEADLINE', tx: function(){ return 'The ' + c.nick + ' are sellers. ' + tw(c).n + ' is headed to the ' + E.TEAM_NAMES[tw(c).to] + '.'; } },
    vetBeat('locker', 'Half the guys on the bus this morning won\'t be on it tonight. That is the job.')]; },
  tm_dl_sell_phone: function(card, c){ return [
    { who: 'narr', room: 'hotel', pic: 'me', pose: 'stand', name: function(){ return C.say(c.L, '{agent}'); }, role: 'Your agent',
      tx: vary(['You see the news? They are blowing it up. We should talk.', 'Two teams called me today. About you. Thought you should know.']) }]; },
  tm_hot_start: function(card, c){ return [
    { who: 'vance', room: 'arena', pic: 'me', pose: 'up', loud: true, board: recOf, tx: vary([function(){ return 'Another one! The ' + c.nick + ' just keep rolling!'; }, function(){ return recOf(c) + '! Who saw this coming?'; }]) },
    { who: 'hollis', room: 'studio', pic: null, tx: 'Nobody had them here. Now everybody does.' }]; },
  tm_hot_target: function(card, c){ return [
    { who: 'vance', room: 'arena', pic: 'me', pose: 'ball', board: recOf, tx: 'Sold out on the road again. The home team is playing like it is May.' }]; },
  tm_cold_room: function(card, c){ return [
    { who: 'vance', room: 'arena', pic: 'me', pose: 'stand', board: recOf, tx: vary(['Another loss. The boos started in the third quarter.', 'Empty seats in the upper deck. It is December.']) },
    { who: 'kim', room: 'press', pic: 'me', pose: 'suit', tx: 'The postgame podium. Everybody wants to know what is wrong.' }]; },
  tm_cold_meeting: function(card, c){ return [
    vetBeat('locker', vary(['Coaches out. Door shut. We are going to talk.', 'Nobody leaves until we figure this out.']))]; },
  tm_top_seed: function(card, c){ return [
    { who: 'sato', room: 'studio', pic: null, board: recOf, tx: function(){ return 'At the break, the best record in the ' + C.confOf(c.L.team) + ' belongs to the ' + c.nick + '.'; } },
    { who: 'hollis', room: 'studio', pic: 'me', pose: 'stand', tx: 'Great. Now every team in the league circles your name.' }]; },
  tm_race_meeting: function(card, c){ return [
    { who: 'sato', room: 'studio', pic: null, board: recOf, tx: function(){ return 'The race for the last spots is a mess. The ' + c.nick + ' are right in it.'; } },
    vetBeat('locker', 'Thirty games left. Every one of them is a playoff game. Let us talk.')]; },
  tm_race_film: function(card, c){ return [
    { who: 'narr', room: 'office', pic: 'me', pose: 'stand', name: 'The film room', role: 'After practice',
      tx: 'Clip after clip of the last two minutes. Every one ends with the ball in the wrong hands.' }]; },
};
for (var tid in TEAM_INTROS) CARD_INTROS[tid] = TEAM_INTROS[tid];
/* The wild paths (career.js, WILD PATHS). Every person here is invented. */
CARD_INTROS.wp_bet = function(card, c){ return [
  { who: 'narr', room: 'hotel', pic: 'me', pose: 'stand', name: 'Your phone', role: 'Game day, noon',
    tx: vary(['Your phone buzzes on the nightstand. The contact says Nicky. Just Nicky.', 'A text from a number you never should have saved. Three dots, then a question.']) }]; };
CARD_INTROS.arc_bet_2 = function(card, c){ return [
  { who: 'narr', room: 'home', pic: 'me', pose: 'stand', name: 'Your front door', role: '7:02 in the morning',
    tx: vary(['Two knocks. Then two more. Nobody you know knocks like that.', 'A dark sedan in the driveway. Two men, two badges, one folder.']) }]; };
CARD_INTROS.wp_rocket = function(card, c){ return [
  { who: 'whit', room: 'studio', pic: null, tx: function(){ return 'You heard it here first. ' + c.last + ' might be the first hooper in space.'; } }]; };
CARD_INTROS.wp_wrestle = function(card, c){ return [
  { who: 'narr', room: 'arena', pic: 'me', pose: 'stand', name: 'Pro wrestling', role: 'Backstage', board: 'LIVE',
    tx: 'Pyro, a fog machine, and a man in a cape asking if you are ready to bleed. Kidding. Mostly.' }]; };
/* THE SEASON'S BEATS (career/beats.js). The few a season is remembered by are
   put to you in a room: the studio, the podium, the locker room with the door
   shut. The line is the card's own, so nothing here can disagree with it. */
var BEAT_POSE = { ringnight: 'trophy', reunion: 'ball', sunday: 'ball', roytalk: 'suit', mvptalk: 'suit', snub: 'suit' };
CARD_INTROS.beat_room = function(card, c){
  var x = card.ctx || {};
  return [{ who: 'narr', room: x.room || 'arena', pic: 'me', pose: BEAT_POSE[x.b] || 'stand',
    name: card.scene || 'This season', role: card.eyebrow || '', tx: card.text }];
};
var PRESENTABLE = Object.keys(CARD_INTROS);
/* What the analyst sees in the defense on a duel career's last possession:
   the read the card asks for, said in the booth's words. */
var LOOK_SAY = {
  drop: 'Look at their big. He is way back in the paint. That is daring him to shoot it.',
  switch: 'They just switched their center onto him. A big man, on an island, out there.',
  chase: 'Their best defender is all over him beyond the arc. No room to breathe out there.',
  double: 'Here comes the double team. Somebody is going to be wide open.',
};

/* ─── playable moments (hoops/court.js) ─────────────────────────────────
   A Game 7 option, a tournament tie and every moment card is played on the
   court rather than read: the choice is still the engine's card, the press
   on the meter is a touch handed to the engine with it, and what the court
   shows next is what the engine said. */
var PLAY_CLOCK = { buzzer: ['Q4', '0:08'], ft: ['Q4', '0:02'], stop: ['Q4', '0:12'], poster: ['Q3', '4:51'], block: ['Q3', '1:38'], post: ['Q4', '0:21'], lob: ['Q2', '3:17'], steal: ['Q4', '1:05'] };
/* What the booth says, several ways, picked by the moment's seed. A line about
   the building is a function of whose it is (road). */
var CALLS = {
  three: [['BANG! From way downtown!', 'Rises, fires... GOT IT!', 'Splash! Nothing but nylon!', 'From the parking lot! Good!', 'Cash money from deep!'], ['Off the rim.', 'Rattles out.', 'Front iron.', 'Halfway down and out!', 'Long. Off the back.']],
  mid: [['Fadeaway... GOT IT!', 'Pull-up, money!', 'Over the top. Good!', 'Elbow jumper. Wet!', 'Shoulder fake, rise... yes!'], ['Short.', 'In and out!', 'Too strong.', 'Off the side of the rim.', 'Rimmed out.']],
  drive: [['HAMMER DOWN!', 'Throws it DOWN!', 'Finishes through contact!', 'Euro step... and the finish!', 'Under and up the other side! Reverse!'], ['Rolls off.', 'Can\'t finish!', 'Hangs on the rim and out.', 'Spun it too hard.', 'Off the glass and out.']],
  pass: [['The open man... YES!', 'Found him! Splash!', 'What a pass!', 'Threaded the needle!', 'Look-away dime! Bucket!'], ['Off the rim.', 'Rushed it.', 'Can\'t get it to go.', 'Wide open, and he misses.', 'Good pass. No finish.']],
  buzzer: [['At the horn! BANG!', 'He got it off... GOOD!', 'Answer the bell! At the buzzer!', 'Red light. Ball in. Ballgame!', 'BUZZER BEATER!'], ['Off the back iron.', 'No good at the horn.', 'Long. That\'s the buzzer.', 'Short at the horn.', 'Rims out. Overtime.']],
  ft: [['Two for two. Ice.', 'Both down. Cold blooded.', 'Nothing but net. Twice.', 'Ice water in the veins.'], ['Both off.', 'Two misses. Ouch.', 'Front rim. Both of them.', function(road){ return road ? 'The building got to him.' : 'All that quiet got to him.'; }]],
  poster: [['ON HIS HEAD!', 'Posterized!', 'Put him in the frame!', 'Oh, he did NOT just do that!', 'That one goes on a wall!'], ['Offensive foul.', 'He took the charge.', 'Stonewalled at the rim.', 'Charge. Big man held his spot.']],
  block: [['PINNED!', 'Get that outta here!', 'Off the glass, block!', 'From behind! Swatted!', function(road){ return road ? 'Not tonight!' : 'Not in this house!'; }], ['A step late.', 'And one.', 'Couldn\'t get there.', 'Foul on the way up.']],
  stop: [['STOP! Ballgame!', 'Locked up!', 'Big-time defense!', 'Stayed in front! No good!', 'Shut the door!'], ['He buries it.', 'Too quick. Bucket.', 'Got a step and scored.', 'Contested, and it goes!']],
  post: [['Baby hook... GOOD!', 'Drop step, two hands!', 'Turnaround, money!', 'Bullied him! Bucket!', 'Old-school post move. Good!'], ['Rolls around and out.', 'He held his ground.', 'Off the front of the rim.', 'Too much traffic.', 'Blocked at the rim!']],
  lob: [['ALLEY-OOP!', 'From the clouds!', 'Caught it at the top of the square!', 'Lob city! Slam!', 'Threw it up, he threw it down!'], ['Too high!', 'Mistimed it.', 'Out of bounds.', 'Off his fingertips.', 'Overthrown.']],
  steal: [['Picked off! He\'s gone!', 'Read it the whole way!', 'Jumped the lane! Slam!', 'Pick six! Coast to coast!', 'Saw it coming! Steal!'], ['Bit on the look.', 'Backdoor! Easy two.', 'Gambled and lost.', 'Too early on the jump.', 'Back cut. Layup.']],
};
var INTRO = {
  three: ['Clock running.', 'Ball\'s in his hands.', 'Here\'s the look.', 'Coming off the screen.', 'Room to breathe out there.'],
  mid: ['Clock running.', 'Isolation up top.', 'Working the elbow.', 'One on one at the elbow.', 'Cleared out a side.'],
  drive: ['Clock running.', 'He sees a lane.', 'Attack mode.', 'Downhill.', 'Heading for the rim.'],
  pass: ['Clock running.', 'Eyes up.', 'They are loading up on him.', 'Two coming at him.', 'Somebody is open.'],
  buzzer: ['Eight seconds.', 'Nobody\'s sitting.', 'Last shot.', 'Inbound. Clock starts on the catch.', 'This is it.'],
  ft: ['Two shots.', function(road){ return road ? 'Two shots. Loud in here.' : 'Two shots. Quiet in here.'; }, function(road){ return road ? 'The whole building is waving.' : 'The whole building is holding its breath.'; }, 'They called timeout to ice him.', 'Deep breath.'],
  poster: ['Fast break!', 'Off and running!', 'He\'s got a head of steam.', 'One man back.', 'Runout!'],
  stop: ['Here he comes.', 'Clear out. One on one.', 'Get a stop.', 'Their best scorer has it.', 'Everybody on their feet.'],
  block: ['Breakaway!', 'He\'s gone. Or is he?', 'Turnover. Run!', 'Somebody chase him!', 'Wide-open layup coming.'],
  post: ['Fed on the block.', 'Down low.', 'Back to the basket.', 'Posting up.', 'Deep position.'],
  lob: ['Two on one!', 'Running the floor!', 'Look up!', 'Fast break, he\'s got company.', 'Somebody is flying in.'],
  steal: ['They swing it around.', 'Same set again.', 'Eyes on the passer.', 'Watch the swing pass.', 'He has seen this before.'],
};
function playSpec(card, n, c){
  var CT = window.RTF_COURT;
  if (!CT) return null;
  var L = c.L, rt = L.rt || {};
  var kind = null, rating = 60, rn = 'Touch';
  if (card.id === 'clutch' || card.id === 'amclutch') {
    kind = CT.CLUTCH_KIND[n];
    var R = [[rt.sho, 'Shooting'], [Math.round(((rt.fin || 60) + (rt.ath || 60)) / 2), 'Finishing'], [Math.round(((rt.sho || 60) + (rt.iq || 60)) / 2), 'Touch'], [rt.pla, 'Playmaking']][n] || [60, 'Touch'];
    rating = R[0]; rn = R[1];
  } else if (card.id === 'moment') {
    kind = card.ctx && card.ctx.plays ? card.ctx.plays[n] : null;
    var RM = { buzzer: [rt.sho, 'Shooting'], ft: [rt.sho, 'Shooting'], poster: [rt.ath, 'Athleticism'], block: [rt.def, 'Defense'], stop: [rt.def, 'Defense'], post: [Math.round(((rt.fin || 60) + (rt.iq || 60)) / 2), 'Post moves'], lob: [rt.ath, 'Athleticism'], steal: [Math.round(((rt.def || 60) + (rt.iq || 60)) / 2), 'Defense'] }[kind];
    if (RM) { rating = RM[0]; rn = RM[1]; }
  }
  if (!kind) return null;
  var cx = card.ctx || {};
  var opp = cx.opp, ok = opp && E.clubSkin ? E.clubSkin(opp) : null;
  var clock = card.id === 'moment' ? PLAY_CLOCK[kind] || ['Q4', '0:09'] : card.id === 'clutch' ? ['Q4', '0:09'] : ['Q4', '0:07'];
  var home = c.team ? c.team : (c.school || 'HOME').replace(/[^A-Za-z ]/g, '').split(' ').map(function(w){ return w[0]; }).join('').slice(0, 3).toUpperCase();
  var room = c.level === 'College' ? 'col' : c.level === 'High school' ? 'hs' : c.level === 'Pro' ? 'gl' : 'nba';
  var seed = (L.seed || '') + ':' + card.key + ':' + n;
  var vs = B.hash(seed);
  /* a road game is played in the other building, in their colours */
  var road = cx.home === 0 || cx.home === false;
  var venue = function(x){ return typeof x === 'function' ? x(road) : x; };
  var calls = CALLS[kind] || CALLS.mid;
  var mate = cx.mate ? { look: B.lookFor('mate:' + cx.mate), num: String(B.hash(cx.mate) % 40 + 1), name: cx.mate, faceless: !!cx.mateReal } : null;
  var pressure = card.id === 'moment' ? 0.4 : 1;
  var morale = L.m ? L.m.morale : 60;
  var nerves = clamp01(pressure * (1 - (morale - 40) / 70) - (C.hasTrait && C.hasTrait(L, 'clutch') ? 0.35 : 0));
  return { kind: kind, rating: rating || 60, rateName: rn, room: room, c1: c.c1, c2: c.c2, oc: ok ? ok.primary : '#3a4566', oc2: ok ? ok.secondary : '#c9ccd6',
    roomC1: road && ok ? ok.primary : c.c1, roomC2: road && ok ? ok.secondary : c.c2,
    confetti: card.id !== 'moment', seed: seed, look: cx.look || null, mate: mate, nerves: nerves,
    me: dressMe({ look: c.look, c1: c.c1, c2: c.c2, num: c.num, age: c.age }, 'court'),
    bug: { home: home || 'YOU', away: opp || 'OPP', period: clock[0], clock: clock[1] },
    pressure: pressure,
    intro: venue((INTRO[kind] || INTRO.mid)[vs % (INTRO[kind] || INTRO.mid).length]),
    makeCall: calls[0].map(venue), missCall: calls[1].map(venue), halfCall: 'One of two.' };
}
/* Is this card one you play, a possession or a press on the court, rather than
   one you read? career-ui.js asks when a career is opened with one waiting. */
function plays(L, card){
  var PK = window.RTF_POSSESSION, PU = window.RTF_POSS_UI;
  if (PK && PU && PU.ok() && PK.kindOf(card)) return true;
  if (card.id !== 'moment' && card.id !== 'clutch' && card.id !== 'amclutch') return false;
  var c = ctxOf(L, null);
  return card.options.some(function(o, n){ return !!playSpec(card, n, c); });
}
function clamp01(v){ return v < 0 ? 0 : v > 1 ? 1 : v; }

/* The fans, after you answer. Three posts, picked by the tone and the seed. */
var FEED = {
  up: ['{last} said what he said and I respect it', 'running this clip back all week', 'that is my guy. no notes', 'put it on a shirt', '{last} gets it'],
  down: ['who asked {last}', 'save it for the court', 'this is going to age badly', 'somebody take the microphone away', 'humble yourself {last}'],
  mid: ['ok {last}', 'the podium version of a bounce pass', 'fair enough honestly', 'boring but correct', 'he is not wrong'],
};
var TONE_FEED = { humble: 'up', team: 'up', loyal: 'up', confident: 'mid', showman: 'up', fiery: 'mid', cold: 'mid', cocky: 'down' };
function feedFor(tone, c, bad){
  var bank = bad ? FEED.down : FEED[TONE_FEED[tone] || 'mid'];
  var mixd = bank.concat(tone === 'cocky' && !bad ? FEED.up.slice(0, 2) : []);
  var out = [];
  for (var i = 0; i < 3; i++) {
    var t = mixd[(c.vseed + i * 3) % mixd.length].replace('{last}', c.last);
    out.push({ h: HANDLES[(c.vseed + i * 5) % HANDLES.length], t: t, likes: ((c.vseed * (i + 3)) % 900 + 40) * (i === 0 ? 7 : 1) });
  }
  return out;
}

/* ─── which scene, from what the engine just did ──────────────────────────
   A step's beats or a choice's result. The first match wins, in the order a
   fan would rank the moments. */
/* Which way a trade reaches you, off when it happened and how. Seeded on the
   career and the year, so a reload tells the same story. */
function tradeScene(b, L){
  var to = b.to || L.team, from = b.from || '';
  var toNick = E.TEAM_NAMES[to] || to, fromNick = from ? (E.TEAM_NAMES[from] || from) : 'club';
  var tm = E.team ? E.team(to) : null, city = (tm && tm.city) || '';
  var x = { from: from, to: to, back: b.back || '', fromNick: fromNick, toNick: toNick, city: city,
    oldgm: b.oldgm || 'The general manager', newgm: b.newgm || 'The general manager', agent: b.agent || 'Your agent',
    fam: b.fam || 'Mom', famRole: b.famRole || 'mom', kids: b.kids || 0, oldmate: b.oldmate || 'Your teammate' };
  var fk = from && E.clubSkin ? E.clubSkin(from) : null;
  if (fk) { x.fc1 = fk.primary; x.fc2 = fk.secondary; x.teamName = fromNick + ' to ' + toNick; }
  var n = B.hash(L.seed + ':trade:' + L.year + ':' + to);
  var pool = b.how === 'ask' ? ['trade_ask']
    : b.when === 'summer' ? ['trade_home', 'trade_leak', 'trade_home']
      : b.when === 'deadline' ? ['trade_road', 'trade_practice', 'trade_home', 'trade_leak']
        : ['trade_practice', 'trade_home', 'trade_leak'];
  if (!from) pool = ['trade_ask'];
  return { id: pool[n % pool.length], x: x, then: 'trade_arrive' };
}
/* The first night, told from where the engine put you. Nothing here decides
   anything: the role is already set, and this reads it. */
function debutScene(L){
  var r = (L.season && L.season.role) || {}, ct = L.contract || {};
  var n = B.hash(L.seed + ':debut');
  var x = { home: n % 2 === 0, vet: C.say ? C.say(L, '{tvet}') : '', agent: C.say ? C.say(L, '{agent}') : 'Your agent',
    older: L.age >= 24, from: (L.am && L.am.college) || (C.say ? C.say(L, '{town}') : 'home'),
    margin: 18 + n % 15, when: ['Game 4', 'Game 6', 'Game 9', 'Game 11'][n % 4] };
  var life = L.life || {};
  if (life.pn && (life.rel === 'married' || life.rel === 'engaged')) x.fam = C.say ? C.say(L, '{partner}') : '';
  else if (n % 3) x.fam = 'Your mom';
  if (ct.tw) { x.level = 'Pro'; return { id: 'debut_gl', x: x }; }
  if (r.starter) return { id: 'debut_start', x: x };
  if (r.min != null && r.min < 12) return { id: 'debut_dnp', x: x };
  return { id: 'debut_bench', x: x };
}
function pickScene(res, L){
  if (!res) return null;
  var beats = (res.beats || []).slice();
  var has = function(k, f){ return beats.filter(function(b){ return b.kind === k && (!f || f(b)); })[0]; };
  /* Game 7, read off the choice that decided it. */
  if (res.card && (res.card.id === 'clutch' || res.card.id === 'amclutch')) {
    var made = res.tone === 'gold';
    var champ = has('champ');
    /* a duel career: the shot and the game are two answers */
    if (res.won != null) {
      var pre = made ? (res.won ? 'g7_make' : 'g7_make_lost') : (res.won ? 'g7_miss_won' : 'g7_miss');
      var gx = { home: res.card.ctx && res.card.ctx.home, mate: res.card.ctx && res.card.ctx.mate, single: res.card.id === 'amclutch', passed: res.picked === 3, lost: !!res.lost };
      if (champ && res.card.id === 'clutch') return { id: champ.ring > 1 ? 'ring2' : 'title', pre: pre, x: { ring: champ.ring, fmvp: champ.fmvp, mate: gx.mate, single: false } };
      if (champ && champ.level === 'ncaa') return { id: 'ncaa', pre: pre, x: gx };
      if (champ && champ.level === 'hs') return { id: 'state', pre: pre, x: gx };
      return { id: pre, x: gx };
    }
    if (champ && res.card.id === 'clutch') return { id: champ.ring > 1 ? 'ring2' : 'title', pre: made ? 'g7_make' : null, x: { ring: champ.ring, fmvp: champ.fmvp } };
    if (champ && champ.level === 'ncaa') return { id: 'ncaa', pre: made ? 'g7_make' : null };
    if (champ && champ.level === 'hs') return { id: 'state', pre: made ? 'g7_make' : null };
    return { id: made ? 'g7_make' : 'g7_miss', x: { home: res.card.ctx && res.card.ctx.home } };
  }
  var b;
  if ((b = has('champ'))) {
    if (b.level === 'ncaa') return { id: 'ncaa' };
    if (b.level === 'hs') return { id: 'state' };
    return { id: b.ring > 1 ? 'ring2' : 'title', x: { ring: b.ring, fmvp: b.fmvp } };
  }
  if ((b = has('draft'))) return b.pick ? { id: 'draft', x: { pick: b.pick }, then: L.rival ? 'tape' : null } : { id: 'undrafted' };
  if ((b = has('award', function(x){ return x.award === 'mvp'; }))) {
    var v = C.view(L);
    return { id: 'mvp', x: { line: v.line ? v.line.pts + ' points' : '' } };
  }
  if (has('finals_loss')) return { id: 'finals_loss' };
  if ((b = has('award', function(x){ return x.award === 'star' && x.n === 1; }))) return { id: 'allstar' };
  if ((b = has('trade'))) return tradeScene(b, L);
  if ((b = has('retire'))) return { id: 'retire', x: { verdict: L.final && L.final.verdict }, then: L.final && L.final.jersey ? 'rafters' : null };
  if ((b = has('milestone'))) return { id: 'milestone', x: { text: b.text } };
  if ((b = has('rival', function(x){ return /wins MVP/.test(x.text); })) && L.rival) return { id: 'rival_mvp' };
  /* Ring night: the first press of a season after a title, once. */
  var h0 = L.history && L.history[L.history.length - 1];
  if ((b = has('role')) && L.stage === 'nba' && h0 && h0.aw && h0.aw.indexOf('champ') >= 0 && h0.t === L.team && L.flags && L.flags.ringNight !== L.year) { L.flags.ringNight = L.year; return { id: 'ring_night' }; }
  if ((b = has('role')) && L.seasonsDone === 0 && L.stage === 'nba' && !(L.flags && L.flags.debutSeen)) { L.flags.debutSeen = 1; return debutScene(L); }
  return null;
}

// ─── the player ─────────────────────────────────────────────────────────────

var ov = null, live = null;

/* Plays a list of beats. A beat with `choice` puts the engine's pending card
   (opts.card()) to you, and opts.choose(i) answers it and hands back the
   result, from which the answer, the reaction and the feed are added on the
   spot. opts.follow(res) can add more: the title after a Game 7 winner, and
   the podium after the title. */
function play(beats, ctx, opts){
  opts = opts || {};
  cssOnce();
  if (live) live.stop(true);
  if (!ov) {
    ov = document.createElement('div');
    ov.className = 'scov'; ov.id = 'scov';
    ov.innerHTML = '<div class="sc-stage"><div class="sc-lens"><div class="sc-rooms"></div><div class="sc-cast"></div></div><div class="sc-conf"></div>'
      + '<div class="sc-hud"><span class="sc-out"><i></i><span></span></span><span class="sc-when"></span><button class="sc-skip" type="button">Skip</button></div></div>'
      + '<div class="sc-cap"><div class="sc-who"><b></b><span></span></div><div class="sc-body"></div><p class="sc-tap">Tap to continue</p></div>';
    document.body.appendChild(ov);
    /* The caption grows and shrinks with what it says (a decision is taller
       than a line), so the set is refitted whenever the stage changes size. */
    var stg = ov.querySelector('.sc-stage');
    /* On a wide screen the stage is the whole window and keeps its size while
       the caption over it grows, so the caption is watched too: the framing
       keeps everyone above it. */
    if (window.ResizeObserver) { var ro3 = new ResizeObserver(function(){ seenResize(ov); }); ro3.observe(stg); ro3.observe(ov.querySelector('.sc-cap')); }
    else window.addEventListener('resize', function(){ if (ov && !ov.hidden) fitPix(ov); });
  }
  ov.hidden = false;
  document.documentElement.style.overflow = 'hidden';
  var $ = function(s){ return ov.querySelector(s); };
  var list = beats.slice(), i = 0, timer = null, typing = false, choosing = false, room = null, roomName = 'studio', castKey = '', walked = false, done = false, playing = false, telling = false, moment = null;
  ctx.vseed = ctx.vseed != null ? ctx.vseed : B.hash(ctx.L.seed + ':' + ctx.L.year + ':' + (ctx.sceneId || '')) % 997;

  function stopType(){ if (timer) { clearInterval(timer); timer = null; } }
  function finish(){
    if (done) return;
    done = true; stopType();
    if (moment) { moment.stop(); moment = null; }
    ov._mom = false;
    clearShot(); setTape({});
    var ch = ov.querySelector('.sc-court'); if (ch) ch.parentNode.removeChild(ch);
    ov.hidden = true;
    document.documentElement.style.overflow = '';
    $('.sc-rooms').innerHTML = ''; $('.sc-cast').innerHTML = ''; $('.sc-conf').innerHTML = '';
    live = null;
    if (opts.done) opts.done();
  }
  /* The studio talks about him with his face on the video wall: a bust off
     his own sprite, the network's colour behind, his name on a lower third. */
  function portraitTex(oc){
    var S = S3(); if (!S) return '';
    var name = 'me:' + B.hash(JSON.stringify([ctx.look, ctx.c1, ctx.c2, ctx.num, oc, ctx.name]));
    if (portraitTex[name]) return name;
    var g = B.paint(ctx.look, dressMe({ c1: ctx.c1, c2: ctx.c2, num: ctx.num, pose: 'stand', age: ctx.age, res: 1 }, 'court'));
    /* his name over the picture, or his number when the name is longer than
       the two panels hold (seven letters): never a name cut in half */
    var last = String(ctx.last || ctx.name || '').toUpperCase(), label = last.length <= 7 ? last : '#' + ctx.num;
    var nm = S.textTex(label, '#ffffff', 1, { sh: '#05070d' });
    /* The wall shows a texel at 1.25 cells (stage3d's WT), so 43 by 26
       texels fill the two middle panels. The name runs along the top and the
       bust sits left of middle, so the hosts' heads in front of the wall
       never cover either. */
    var W = 43, H = 26, bx = -6, by = -3;
    S.setTex(name, { w: W, h: H, at: function(x, y){
      if (y < 10) { if (y === 9) return oc; var u = x - 3, v = y - 1; var c = u >= 0 && u < nm.w && v >= 0 && v < nm.h ? nm.at(u, v) : null; return c || (x < 2 ? oc : '#0d0b18'); }
      var gx = x - bx, gy = y + by, row = g[gy];
      var c2 = row && gx >= 0 && gx < row.length ? row[gx] : null;
      if (c2) return c2;
      var band = (x + y) % 9 < 1;
      return band ? '#21173a' : (y < 18 ? '#1c1430' : '#160f28');
    } });
    portraitTex[name] = 1;
    return name;
  }
  /* the room a beat is set in: its name, its key and what it is drawn from */
  function roomOf(bt, r){
    var oc = OUTLETS[CAST[bt.who] ? CAST[bt.who].outlet : 'night'].c;
    /* A beat set at the club you are leaving wears that club's colours. */
    var k1 = bt.club === 'from' && ctx.fc1 ? ctx.fc1 : ctx.c1, k2 = bt.club === 'from' && ctx.fc2 ? ctx.fc2 : ctx.c2;
    var key = r + '|' + T(bt.board, ctx) + '|' + (bt.loud ? 1 : 0) + '|' + (r === 'studio' ? oc : '') + '|' + k1;
    var on2 = OUTLETS[CAST[bt.who] ? CAST[bt.who].outlet : 'night'];
    return { r: r, key: key, c: { c1: k1, c2: k2, oc: oc, level: ctx.level, loud: bt.loud, board: T(bt.board, ctx), outlet: on2 ? on2.name.toUpperCase() : '', nick: ctx.nick || ctx.teamName || '', tex: r === 'studio' ? portraitTex(oc) : '' } };
  }
  function setRoom(bt){
    var r = bt.room || roomName;
    roomName = r;
    var rk = roomOf(bt, r);
    if (rk.key !== room) {
      room = rk.key;
      /* the same room with something new on its wall (draft night's LED wall
         turning from the year to the club): the last picture holds until the
         new one is traced, rather than an empty box under the walk */
      var was = ov.querySelector('.sc-3d'), held = was && was.getAttribute('data-room') === stageRoom(r, rk.c) ? [].slice.call(was.querySelectorAll('.st3 canvas')) : [], hs = held.length ? was.querySelector('.st3').style.cssText : '';
      $('.sc-rooms').innerHTML = roomHTML(r, rk.c);
      var nb = ov.querySelector('.sc-3d .st3');
      if (nb && held.length) { nb.innerHTML = ''; held.forEach(function(c){ nb.appendChild(c); }); nb.style.cssText = hs; ov.querySelector('.sc-3d')._held = true; }
    }
    $('.sc-conf').innerHTML = bt.confetti ? confettiHTML(ctx) : '';
    fitPix(ov);
  }
  /* THE NEXT ROOM IS TRACED WHILE THIS LINE IS READ. Draft night changes the
     LED wall from DRAFT 2026 to the club between two beats, and the new room
     was traced on the main thread while the walk played: the walk skipped
     half its frames and the stage swapped from coarse to fine under his
     feet. stage3d.js keeps what it traced, so the next beat's room is drawn
     ahead, at the size and camera fit3 will ask for. That size is read off
     the stage, which the caption shapes, so it runs once the line is all
     on the screen. */
  function warmNext(){
    var S = S3(), nx = list[i + 1];
    if (!S || !nx || !ov.querySelector('.sc-3d')) return;
    var r = nx.room || roomName, rk = roomOf(nx, r);
    if (rk.key === room || !STAGE_ROOM[r]) return;
    var spec = S.build(stageRoom(r, rk.c), stageO(r, rk.c)), pl = plan3(ov);
    if (!spec || !pl) return;
    var c0 = S.frame(spec, pl.cw, pl.ch);
    S.draw(spec, pl.cw, pl.ch + PAD3 * 2 + pl.below, pl.r, function(){}, { ox: c0.ox, oy: c0.oy + PAD3 }, true);
  }
  function setCast(bt){
    var old = bt.club === 'from' && ctx.fc1;
    var lookCtx = wearCtx(bt.room || roomName, bt.pose);
    /* A line with nobody on the stage is said by somebody: the commissioner,
       a reporter, an agent, a GM. A console cutscene shows the person
       talking, so the speaker stands there in the same 3D pixel style. All of
       them are invented. The coach is a real person, so he is drawn faceless,
       the same as every real man on the court. Family and the narrator stay
       off the stage. */
    var rm = bt.room || roomName, sd = SPEAKER[bt.who];
    var spk = !bt.pic && !bt.shot && sd && (!sd.rooms || sd.rooms[rm]) ? bt.who : '';
    var pic = bt.pic || (!spk && !bt.shot && ASKS_HIM[bt.who] && rm !== 'studio' ? 'me' : '');
    var s3 = !!ov.querySelector('.sc-3d');
    if (s3) return setCast3(bt, rm, sd, old, lookCtx);
    var k = (pic || (spk ? 'spk:' + spk : '')) + '|' + (bt.pose || '') + '|' + (old ? 'from' : '') + '|' + lookCtx;
    var el = $('.sc-cast');
    if (k === castKey) {
      var imgs = el.querySelectorAll('img,canvas');
      for (var n = 0; n < imgs.length; n++) imgs[n].classList.toggle('dim', bt.who !== 'me' && pic === 'both' && n === 0);
      return;
    }
    /* the first beat of a scene walks him on; later beats only change pose */
    var enter = !walked && !!B.live && pic === 'me';
    if (pic) walked = true;
    castKey = k;
    var html = '';
    /* the figures on the stage are live (baller.js): the ball is dribbled,
       the chest breathes a pixel, the eyes blink. A cached baller.js older
       than live() still draws them the old way. */
    var fig = B.live || B.img, cp = castPlan(ov) || { res: 2 }, cres = figRes({ r: cp.res, k: cp.h / 64 });
    var me = function(){ return fig(ctx.look, dressMe({ c1: old ? ctx.fc1 : ctx.c1, c2: old ? ctx.fc2 : ctx.c2, num: ctx.num, pose: bt.pose || 'stand', age: ctx.age, scale: 6, res: cres, enter: enter }, lookCtx), enter ? '' : 'in'); };
    var rv = function(){
      var r = ctx.rival, last = r && r.seasons && r.seasons[r.seasons.length - 1];
      var k2 = last && E.clubSkin ? E.clubSkin(last.team) : { primary: '#2b3242', secondary: '#c9ccd6' };
      return fig(B.lookFor(r ? r.name : 'rival'), { c1: k2.primary, c2: k2.secondary, num: r ? (B.hash(r.name) % 99) : 0, pose: bt.pose || 'stand', scale: 6, res: cres, enter: enter }, enter ? '' : 'in');
    };
    var sp = function(){
      var d = SPEAKER[spk], w = CAST[spk], nm = T(w.name, ctx) || spk;
      var team = d.team, c1 = team ? (old ? ctx.fc1 : ctx.c1) : (OUTLETS[w.outlet] || OUTLETS.night).c, c2 = team ? (old ? ctx.fc2 : ctx.c2) : '#11141f';
      return fig(B.lookFor('speaker:' + nm), { c1: c1, c2: c2, num: B.hash(nm) % 60 + 1, pose: d.pose, faceless: !!d.real, scale: 6, res: cres }, 'in');
    };
    if (spk) html = sp();
    else if (pic === 'me') html = me();
    else if (pic === 'rival') html = rv();
    else if (pic === 'both') html = rv() + me();
    el.innerHTML = html;
    fitPix(ov);
  }
  /* On the 3D stage the shot is two people in a room rather than one man
     cut out: whoever is talking stands at his place (the commissioner at the
     podium, the GM behind his desk, a veteran at his stall) and the player
     at his, both lit by the room. The studio always has its two hosts at the
     desk, and the player on the video wall behind them. */
  function setCast3(bt, rm, sd, old, lookCtx){
    var spk = !bt.shot && sd && (!sd.rooms || sd.rooms[rm]) ? bt.who : '';
    var pic = bt.shot ? '' : bt.pic || (ASKS_HIM[bt.who] && rm !== 'studio' ? 'me' : '');
    var who = [];
    if (rm === 'studio') { if (!bt.shot) who = [['host', 'hollis'], ['host2', 'whit']]; }
    else {
      if (spk) who.push(['host', 'spk:' + spk]);
      if (pic === 'me' || pic === 'both') who.push(['main', 'me']);
      if ((pic === 'rival' || pic === 'both') && !spk) who.push(['host', 'rival']);
      if (!who.length && !bt.shot && (rm === 'home' || rm === 'hotel' || rm === 'locker' || rm === 'office')) who.push(['main', 'me']);
    }
    var k = JSON.stringify(who) + '|' + (bt.pose || '') + '|' + (old ? 'from' : '') + '|' + lookCtx + '|' + rm;
    if (k === castKey) return;
    var enter = !walked && !!B.live && who.some(function(w){ return w[1] === 'me'; });
    if (enter) walked = true;
    castKey = k;
    var fig = B.live || B.img, cres = figRes(plan3(ov) || { r: 2 });
    var slot = function(html, sl){ return html.replace(/^<(canvas|img)/, '<$1 data-slot="' + sl + '"'); };
    var html = '';
    who.forEach(function(w){
      var sl = w[0], id = w[1];
      if (id === 'me') html += slot(fig(ctx.look, dressMe({ c1: old ? ctx.fc1 : ctx.c1, c2: old ? ctx.fc2 : ctx.c2, num: ctx.num, pose: bt.pose || 'stand', age: ctx.age, scale: 6, res: cres, enter: enter }, lookCtx), enter ? '' : 'in'), sl);
      else if (id === 'rival') {
        var r = ctx.rival, last = r && r.seasons && r.seasons[r.seasons.length - 1];
        var k2 = last && E.clubSkin ? E.clubSkin(last.team) : { primary: '#2b3242', secondary: '#c9ccd6' };
        html += slot(fig(B.lookFor(r ? r.name : 'rival'), { c1: k2.primary, c2: k2.secondary, num: r ? (B.hash(r.name) % 99) : 0, pose: bt.pose || 'stand', scale: 6, res: cres }, 'in'), sl);
      } else {
        var sid = id.replace(/^spk:/, ''), d = SPEAKER[sid] || SPEAKER.hollis, cw = CAST[sid] || CAST.hollis, nm = T(cw.name, ctx) || sid;
        var team = d.team, c1 = team ? (old ? ctx.fc1 : ctx.c1) : (OUTLETS[cw.outlet] || OUTLETS.night).c, c2 = team ? (old ? ctx.fc2 : ctx.c2) : '#11141f';
        if (!team) c1 = mix3(c1);
        html += slot(fig(B.lookFor('speaker:' + nm), { c1: c1, c2: c2, num: B.hash(nm) % 60 + 1, pose: d.pose, faceless: !!d.real, scale: 6, res: cres }, 'in'), sl);
      }
    });
    $('.sc-cast').innerHTML = html;
    fitPix(ov);
  }
  /* a suit in the outlet's colour, darkened to a suit */
  function mix3(c){ var x = parseInt(String(c).slice(1), 16); var r = (x >> 16) & 255, g = (x >> 8) & 255, b = x & 255; var f = function(v){ return Math.round(v * 0.42 + 12); }; return '#' + [f(r), f(g), f(b)].map(function(v){ return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  /* A beat with a shot plays it on the court player (hoops/court.js): the
     same room, the man moving through it. The shot carries on across beats
     that name the same shot, so the caption can change while he walks. */
  var shotKey = '', shotLive = null;
  function clearShot(){
    if (shotLive) { shotLive.stop(); shotLive = null; }
    var h = ov.querySelector('.sc-shot'); if (h) h.parentNode.removeChild(h);
    $('.sc-cast').style.visibility = '';
    shotKey = ''; ov._cer = null; ov._cerG = null; ov._cerFit = null; ov._shotStage = null;
  }
  function setShot(bt){
    var CT = window.RTF_COURT;
    var key = bt.shot && CT ? bt.shot : '';
    if (key === shotKey) return;
    clearShot();
    if (!key) return;
    shotKey = key;
    var host = document.createElement('div');
    host.className = 'sc-court sc-shot';
    $('.sc-stage').appendChild(host);
    $('.sc-cast').style.visibility = 'hidden';
    var x = {}; for (var k in ctx) x[k] = ctx[k];
    for (var k2 in bt.sx || {}) if (bt.sx[k2] != null) x[k2] = bt.sx[k2];
    /* the walk on the 3D draft stage, by the commissioner who read the pick */
    var grid = null;
    if (CER3[key] && ov.querySelector('.sc-3d.rm-' + CER3[key]) && CT.API_VERSION >= 2) {
      ov._cer = key; ov._cerG = null; lens(ov);
      if (ov._cerG) grid = function(){ return ov._cerG; };
      else ov._cer = null;
      var cw2 = CAST.commish, nm2 = T(cw2.name, ctx) || 'commish';
      x.com = { look: B.lookFor('speaker:' + nm2), c1: mix3((OUTLETS[cw2.outlet] || OUTLETS.night).c), c2: '#11141f' };
    }
    shotLive = CT.ceremony(host, key, x, { room: pixKind(bt.room || roomName, ctx), me: dressMe({ look: ctx.look, c1: ctx.c1, c2: ctx.c2, num: ctx.num, age: ctx.age }, 'court'), grid: grid });
    if (shotLive && grid) ov._cerFit = function(){ if (shotLive && shotLive.stage && shotLive.stage.fit) shotLive.stage.fit(); };
    /* the checker's: the court stage the shot is playing on */
    ov._shotStage = shotLive ? shotLive.stage : null;
    if (!shotLive) clearShot();
  }
  /* Tale of the tape: you and your draft-class rival, side by side, on the
     same five lines. Both men are invented, so both are drawn. */
  function setTape(bt){
    var t = ov.querySelector('.sc-tape');
    if (!bt.tape || !ctx.rival) { if (t) t.parentNode.removeChild(t); return; }
    if (t) return;
    var r = ctx.rival, L = ctx.L, me = C.ovrOf ? C.show(C.ovrOf(L)) : 0;
    var rows = [['OVR', me, C.show(r.ovr)], ['Ceiling', C.show(L.pot), C.show(r.pot)], ['Pick', L.draft && L.draft.pick || '-', r.pick], ['Age', L.age, r.age], ['Position', L.pos, r.pos]];
    var el = document.createElement('div');
    el.className = 'sc-tape';
    el.innerHTML = '<div class="tp-h"><b>' + esc(ctx.last) + '</b><span>Tale of the tape</span><b>' + esc(last(r.name)) + '</b></div>'
      + rows.map(function(rw){ var a = +rw[1], b2 = +rw[2], lead = isFinite(a) && isFinite(b2) && a !== b2 ? (rw[0] === 'Pick' || rw[0] === 'Age' ? (a < b2 ? 0 : 1) : (a > b2 ? 0 : 1)) : -1;
        return '<div class="tp-r"><span class="' + (lead === 0 ? 'w' : '') + '">' + esc(rw[1]) + '</span><i>' + esc(rw[0]) + '</i><span class="' + (lead === 1 ? 'w' : '') + '">' + esc(rw[2]) + '</span></div>'; }).join('');
    $('.sc-stage').appendChild(el);
  }
  function plate(bt){
    var who = bt.who === 'me' ? { name: ctx.name, role: 'Number ' + ctx.num, outlet: 'team' } : (CAST[bt.who] || CAST.vance);
    var out = OUTLETS[who.outlet] || OUTLETS.night;
    ov.style.setProperty('--oc', bt.who === 'me' ? ctx.c2 : out.c);
    $('.sc-out span').textContent = bt.who === 'me' ? 'Live' : out.name;
    $('.sc-who b').textContent = T(bt.name != null ? bt.name : who.name, ctx) || '';
    $('.sc-who span').textContent = T(bt.role != null ? bt.role : who.role, ctx) || '';
  }
  function paint(){
    var bt = list[i];
    stopType();
    choosing = false;
    /* THE OUTCOME (2026-12-23). What an answer did is told by the Career
       screen, over the room it was given in, before the story goes on. */
    if (bt.outcome) {
      telling = true;
      $('.sc-skip').hidden = true; $('.sc-tap').hidden = true;
      $('.sc-body').innerHTML = '';
      return opts.tell(bt.outcome, function(){ telling = false; if (!done) advance(); });
    }
    var was = room;
    setRoom(bt); setCast(bt); setShot(bt); setTape(bt); plate(bt);
    frame(bt, was !== room);
    $('.sc-when').textContent = ctx.when || '';
    $('.sc-skip').hidden = false;
    /* A SCENE WAITS FOR ITS ROOM (2026-12-21). A fresh room is traced off the
       main thread and lands a beat later, and until it did the scene showed
       its people standing in a black void, the first thing draft night ever
       showed (0.3 to 0.7s on a slow phone, longer on a desktop). So the beat
       is held: the broadcast bar is up, the room, the cast and the caption
       wait, and all of them arrive together once the room is drawn. A held
       picture of the same room counts as drawn. Never longer than HOLD_MAX,
       so a slow trace can only cost that much. */
    var rm3 = ov.querySelector('.sc-3d');
    if (rm3 && !rm3.hasAttribute('data-res') && !rm3._held) {
      var t0 = Date.now(), mine = bt;
      ov.classList.add('sc-hold');
      /* and what the caption said before is gone while it waits: the last
         scene's choices stayed in the page under the hold, hidden but there */
      $('.sc-body').innerHTML = ''; typing = false; $('.sc-tap').hidden = true;
      var wait = function(){
        if (done || list[i] !== mine) { ov.classList.remove('sc-hold'); return; }
        if (rm3.hasAttribute('data-res') || !rm3.isConnected || Date.now() - t0 >= HOLD_MAX) { ov.classList.remove('sc-hold'); ov._held = Date.now() - t0; return say(bt); }
        setTimeout(wait, 30);
      };
      return wait();
    }
    ov.classList.remove('sc-hold');
    say(bt);
  }
  function say(bt){
    var body = $('.sc-body');
    if (bt.choice) return paintChoice(bt);
    var full = T(bt.tx, ctx) || '';
    var feed = bt.feed ? '<ul class="sc-feed">' + bt.feed.map(function(p){ return '<li><b>' + esc(p.h) + '</b>' + esc(p.t) + '<small>' + p.likes.toLocaleString('en-US') + ' likes</small></li>'; }).join('') + '</ul>' : '';
    var cls = bt.quote ? ' q' : '';
    if (REDUCED || !full) {
      body.innerHTML = '<p class="sc-tx' + cls + '">' + esc(full) + '</p>' + feed;
      typing = false;
      $('.sc-tap').hidden = false;
      warmNext();
      return;
    }
    body.innerHTML = '<p class="sc-tx' + cls + '"></p>';
    var tx = body.querySelector('.sc-tx'), shown = 0;
    typing = true;
    $('.sc-tap').hidden = true;
    timer = setInterval(function(){
      shown += 2;
      if (shown >= full.length) {
        stopType(); typing = false;
        tx.textContent = full;
        if (feed) body.insertAdjacentHTML('beforeend', feed);
        $('.sc-tap').hidden = false;
        warmNext();
        return;
      }
      tx.innerHTML = esc(full.slice(0, shown)) + '<span class="sc-caret">|</span>';
    }, 18);
    bt._full = full; bt._feed = feed;
  }
  /* which shot this beat is: wide when the room is new, a court shot or the
     tale of the tape is up, or in the studio (the desk and the wall are the
     picture); else the speaker if he is drawn, else you */
  function frame(bt, fresh){
    var has = function(sl){ return !!ov.querySelector('.sc-cast [data-slot="' + sl + '"]'); };
    var sd = SPEAKER[bt.who];
    ov._shot = fresh || bt.shot || bt.tape || roomName === 'studio' ? null
      : !bt.choice && sd && has('host') ? 'host' : has('main') ? 'main' : has('host') ? 'host' : null;
    lens(ov);
  }
  function paintChoice(bt){
    var card = opts.card && opts.card();
    if (!card) { advance(); return; }
    choosing = true;
    if (possessionOf(card)) return paintPossession(card);
    $('.sc-skip').hidden = true;
    $('.sc-tap').hidden = true;
    var tones = card.id === 'presser';
    $('.sc-body').innerHTML = '<div class="sc-q"><div class="eye">' + esc(card.eyebrow || '') + '</div><h3>' + esc(card.title) + '</h3>'
      + (card.text ? '<p>' + esc(card.text) + '</p>' : '')
      + '<div class="sc-ch">' + card.options.map(function(o, n){
        return '<button type="button" data-i="' + n + '">' + (tones && o.hint ? '<span class="tone">' + esc(o.hint) + '</span><br>' : '')
          + esc(tones ? '"' + o.label + '"' : o.label) + (!tones && o.hint ? '<small>' + esc(o.hint) + '</small>' : '') + '</button>';
      }).join('') + '</div></div>';
    $('.sc-body').querySelectorAll('[data-i]').forEach(function(btn){
      btn.onclick = function(e){
        e.stopPropagation();
        if (!choosing) return;
        choosing = false;
        var n = +btn.getAttribute('data-i');
        var spec = playSpec(card, n, ctx);
        if (spec) return playMoment(card, n, spec);
        var res = opts.choose ? opts.choose(n) : null;
        var tail = aftermath(card, card.options[n], res).concat(opts.follow && res ? opts.follow(res) || [] : []);
        list.splice.apply(list, [i + 1, 0].concat(tail));
        advance();
      };
    });
  }
  /* A POSSESSION YOU PLAY (possession.js, possession-ui.js). An offensive
     moment the sim knows is put as its title and text with Play it and Skip.
     Play it hands the whole screen to the possession; at its end the sim's
     answer goes to the engine through opts.choose, exactly as a press did, and
     the court shows what the engine said. Skip answers it the way a one-press
     moment did with no press: the first answer, no touch. */
  function possessionOf(card){
    var PK = window.RTF_POSSESSION, PU = window.RTF_POSS_UI;
    return !!(PK && PU && PU.ok() && PK.kindOf(card) && ctx.L);
  }
  function paintPossession(card){
    var PU = window.RTF_POSS_UI;
    $('.sc-skip').hidden = true;
    $('.sc-tap').hidden = true;
    var me = dressMe({ look: ctx.look, c1: ctx.c1, c2: ctx.c2, num: ctx.num, age: ctx.age }, 'court');
    var po = null;
    try { po = PU.optsFor(ctx.L, card, me); } catch (e) { po = null; }
    $('.sc-body').innerHTML = '<div class="sc-q"><div class="eye">' + esc(card.eyebrow || '') + '</div><h3>' + esc(card.title) + '</h3>'
      + (card.text ? '<p>' + esc(card.text) + '</p>' : '')
      + '<p class="ps-how">' + esc(PU.how ? PU.how(card) : 'One possession. Move, pass, shoot.') + '</p>'
      + '<div class="sc-ch ps-ask"><button type="button" class="ps-go" data-ps="play">Play it<small>The clock is running</small></button>'
      + '<button type="button" data-ps="skip">Skip<small>' + esc(card.options[0] ? card.options[0].label : '') + '</small></button></div></div>';
    if (po) PU.warm(po);
    $('.sc-body').querySelectorAll('[data-ps]').forEach(function(btn){
      btn.onclick = function(e){
        e.stopPropagation();
        if (!choosing) return;
        choosing = false;
        if (btn.getAttribute('data-ps') === 'play' && po) return playPossession(card, po);
        var res = opts.choose ? opts.choose(0) : null;
        /* a Game 7 nobody played is called first, and its outcome told after
           the call; one you played was seen, so its outcome comes straight on */
        var tail = opts.follow && res ? opts.follow(res) || [] : [], at = 0;
        if (opts.tell) while (at < tail.length && tail[at].call) at++;
        Array.prototype.splice.apply(tail, [at, 0].concat(aftermath(card, card.options[0], res)));
        list.splice.apply(list, [i + 1, 0].concat(tail));
        advance();
      };
    });
  }
  function playPossession(card, po){
    playing = true;
    po.resolve = function(ans){ return opts.choose ? opts.choose(ans.i, ans.extra) : null; };
    po.done = function(res){
      playing = false;
      moment = null;
      castKey = ''; room = null;
      /* the court said the result and its text; what follows is the engine's */
      var tail = told(res).concat(seen(opts.follow && res ? opts.follow(res) || [] : []));
      list.splice.apply(list, [i + 1, 0].concat(tail));
      advance();
    };
    moment = window.RTF_POSS_UI.play(ov, po);
  }
  /* The court takes the stage, the meter takes the caption. The engine is
     asked once, at the press, and everything after is its answer. */
  function playMoment(card, n, spec){
    var host = document.createElement('div');
    host.className = 'sc-court';
    ov._mom = true; ov.classList.remove('sc-full');
    $('.sc-stage').appendChild(host);
    $('.sc-cast').style.visibility = 'hidden';
    var body = $('.sc-body');
    body.innerHTML = '<div class="sc-q"><div class="eye">' + esc(card.options[n].label) + '</div></div>';
    playing = true;
    var res = null;
    moment = window.RTF_COURT.moment(host, Object.assign({ ctlHost: body }, spec), {
      resolve: function(q){
        var ex = typeof q === 'object' && q ? { touch: q.touch, touches: q.touches, green: q.green, greens: q.greens } : { touch: q };
        res = opts.choose ? opts.choose(n, ex) : null;
        var m = res ? res.made : false;
        return { made: m == null ? res && res.tone === 'gold' : m, won: res ? res.won : undefined, shots: res ? res.shots : undefined };
      },
      done: function(){
        playing = false;
        if (moment) { moment.stop(); moment = null; }
        if (host.parentNode) host.parentNode.removeChild(host);
        ov._mom = false;
        $('.sc-cast').style.visibility = '';
        fitPix(ov);
        castKey = ''; room = null;
        var tail = aftermath(card, card.options[n], res).concat(seen(opts.follow && res ? opts.follow(res) || [] : []));
        list.splice.apply(list, [i + 1, 0].concat(tail));
        advance();
      },
    });
  }
  /* a play you played was seen on the court and told on the outcome: the booth
     does not call it a third time. What people say about it still plays. */
  function seen(tail){ return opts.tell ? tail.filter(function(b){ return !b.call; }) : tail; }
  function told(res){ return res && opts.tell ? [{ outcome: res }] : []; }
  function aftermath(card, opt, res){
    var out = [];
    if (!res) return out;
    if (card.id === 'presser') {
      out.push({ who: 'me', room: 'press', pic: 'me', pose: CARD_INTROS.presser(card, ctx)[0].pose, tx: '"' + opt.label + '"', quote: true });
      if (opts.tell) out = out.concat(told(res));
      else out.push({ who: 'hollis', room: 'studio', pic: null, tx: res.text });
      out.push({ who: 'feed', room: 'studio', pic: null, tx: 'The Timeline has thoughts.', feed: feedFor(opt.tone, ctx, res.tone === 'bad') });
      var pr = C.personaOf ? C.personaOf(ctx.L) : '';
      if (pr && pr !== ctx.persona) out.push({ who: 'whit', room: 'studio', pic: 'me', pose: 'stand', tx: 'New word on ' + ctx.last + ' around the league: ' + pr.toLowerCase() + '.' });
      return out;
    }
    /* told by the outcome; the scene that follows a Game 7 plays after it */
    if (opts.tell) return told(res);
    if (card.id === 'clutch' || card.id === 'amclutch') return out;   /* the scene that follows tells it */
    out.push({ who: CARD_INTROS[card.id] ? CARD_INTROS[card.id](card, ctx)[0].who : 'bell', room: CARD_INTROS[card.id] ? CARD_INTROS[card.id](card, ctx)[0].room : 'studio',
      pic: 'me', pose: 'stand', tx: res.text || opt.label });
    return out;
  }
  function advance(){
    /* a tap while the beat waits for its room would pass a line nobody saw */
    if (choosing || playing || telling || ov.classList.contains('sc-hold')) return;
    var bt = list[i];
    if (typing && bt) {
      stopType(); typing = false;
      var body = $('.sc-body');
      body.innerHTML = '<p class="sc-tx' + (bt.quote ? ' q' : '') + '">' + esc(bt._full) + '</p>' + (bt._feed || '');
      $('.sc-tap').hidden = false;
      warmNext();
      return;
    }
    i++;
    if (i >= list.length) { finish(); return; }
    paint();
  }
  /* Skip never skips a decision or what one did: it jumps to the next, or out. */
  function skip(e){
    if (e) e.stopPropagation();
    for (var k = i + 1; k < list.length; k++) if (list[k].choice || list[k].outcome) { i = k; paint(); return; }
    if (playing || telling || (list[i] && list[i].choice)) return;
    finish();
  }
  ov.querySelector('.sc-stage').onclick = advance;
  ov.querySelector('.sc-cap').onclick = function(e){ if (e.target.closest('button')) return; advance(); };
  $('.sc-skip').onclick = skip;
  ov.onkeydown = null;
  live = { stop: function(silent){ if (silent) { done = true; stopType(); live = null; } else finish(); }, skip: skip, advance: advance };
  paint();
  return live;
}
function keys(e){
  if (!live || !ov || ov.hidden) return;
  if (e.key === 'Escape') { e.preventDefault(); live.skip(); }
  else if (e.key === ' ' || e.key === 'Enter') { if (document.activeElement && document.activeElement.closest && document.activeElement.closest('.sc-ch')) return; e.preventDefault(); live.advance(); }
}
document.addEventListener('keydown', keys);

/* The beats for a moment, then the intro and the decision for whatever card
   the engine has put on the table, so a draft night runs straight into the
   podium and a title runs straight into the press room. */
function build(L, pick, card){
  var c = ctxOf(L, pick ? pick.x : null);
  c.sceneId = pick ? pick.id : card ? card.key : '';
  if (L.final) { c.verdict = L.final.verdict; c.blurb = L.final.blurb; }
  c.when = (c.level === 'NBA' ? (c.year - 1) + '-' + String(c.year).slice(2) : c.level + ' · ' + c.year) + (c.teamName && c.level === 'NBA' ? ' · ' + c.teamName : c.school ? ' · ' + c.school : '');
  var beats = [];
  if (pick && pick.pre && SCENES[pick.pre]) beats = beats.concat(SCENES[pick.pre]);
  if (pick && SCENES[pick.id]) beats = beats.concat(SCENES[pick.id]);
  /* where the play itself is told (g7_make and the rest): the booth's lines
     in it are the call, everybody else's are what it meant */
  var calls = !pick ? 0 : pick.pre && SCENES[pick.pre] ? SCENES[pick.pre].length : /^g7_/.test(pick.id) && SCENES[pick.id] ? SCENES[pick.id].length : 0;
  if (pick && pick.then && SCENES[pick.then]) beats = beats.concat(SCENES[pick.then]);
  if (card && CARD_INTROS[card.id]) {
    var intro = CARD_INTROS[card.id](card, c);
    beats = beats.concat(intro, [{ who: intro[0].who, room: intro[0].room, pic: 'me', pose: intro[0].pose, choice: true }]);
  }
  /* Every line is resolved here, against this moment's own context, so a
     scene chained onto another (the title after a Game 7 winner) tells its
     own facts rather than the first scene's. */
  c.vseed = B.hash(L.seed + ':' + L.year + ':' + c.sceneId) % 997;
  beats = beats.map(function(b, bi){ var o = {}; for (var k in b) o[k] = b[k]; if (bi < calls && b.who === 'vance') o.call = 1; o.tx = T(b.tx, c); o.board = T(b.board, c); if (b.feed) o.feed = T(b.feed, c);
    /* the name plate too: a trade's GMs are named off this moment's facts
       (oldgm, fromNick), which the scene's opening context does not carry, and
       read there the plate said "General manager, undefined" over no name */
    var cw = b.who !== 'me' && CAST[b.who];
    if (b.name != null || (cw && typeof cw.name === 'function')) o.name = T(b.name != null ? b.name : cw.name, c) || '';
    if (b.role != null || (cw && typeof cw.role === 'function')) o.role = T(b.role != null ? b.role : cw.role, c) || '';
    /* A shot is played against this moment's own facts too (the pick on
       draft night, the award at the podium), not the scene's opening ones. */
    if (b.shot) o.sx = { pick: c.pick, award: c.sceneId === 'mvp' ? 'Most Valuable Player' : c.award, teamName: c.teamName, nick: c.nick, year: c.year, num: c.num, from: c.from, to: c.to };
    return o; });
  return { beats: beats, ctx: c };
}
/* What follows a decision made in a scene: the moment it produced, then the
   next decision if the engine put one on the table. `seen` keeps a card from
   being put twice. */
function chain(L, res, seen){
  var pick = pickScene(res, L);
  var card = L.pending[0];
  var present = card && PRESENTABLE.indexOf(card.id) >= 0 && !(seen && seen[card.key]) ? card : null;
  if (present && seen) seen[present.key] = 1;
  if (!pick && !present) return [];
  return build(L, pick, present).beats;
}

window.RTF_SCENES = {
  CAST: CAST, OUTLETS: OUTLETS, SCENES: SCENES, CARD_INTROS: CARD_INTROS, PRESENTABLE: PRESENTABLE,
  on: on, plays: plays, playSpec: playSpec, pickScene: pickScene, build: build, chain: chain, play: play, ctxOf: ctxOf, feedFor: feedFor,
  isOpen: function(){ return !!(ov && !ov.hidden); },
  /* paint the walk-on ahead of the first scene, with the scene's own colours */
  warm: function(L){ if (!on() || !B.warm || !L) return; var c = ctxOf(L); B.warm(c.look, { c1: c.c1, c2: c.c2, num: c.num, age: c.age, scale: 6 }); },
};
})();
