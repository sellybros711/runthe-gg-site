/* Run The Floor: one possession, played.
 *
 * THE OWNER'S CALL (2026-11-30): a playable moment becomes a real possession
 * you play. Move and dribble with a stick, pass and shoot with buttons. One
 * possession, a few seconds of clock. How you play it decides the shot; the
 * team still decides the game (the duel, career/season.js).
 *
 * THIS FILE IS THE SIMULATION, NOT THE PICTURE. No DOM, no canvas, no clock of
 * its own: the court (court.js, the art agent's) calls step() sixty times a
 * second with what the thumbs are doing and draws what it hands back. The
 * same file runs headless in node, so hoops/check-possession.mjs plays
 * thousands of possessions with bots.
 *
 * IT DECIDES NOTHING THE ENGINE DECIDES. A possession ends in what happened
 * (your shot, a pass that became a teammate's shot, a turnover, the clock),
 * and answerOf() turns that into the card's answer and a touch, the same
 * contract a one-press moment always had: C.choose(L, i, { touch, green,
 * lost }). The engine rolls the shot with its own seeded draw. A career
 * played with scenes off sends nothing and is the same career.
 *
 * SEEDED. Every random thing (a defender's read, a steal, a pass picked off)
 * is drawn from the card's own stream, so a possession played the same way
 * plays out the same.
 *
 * THE FLOOR is a half court in feet: x across (-25 to 25), y out from the
 * baseline (0 to 47). The rim is at (0, 5.25).
 *
 * YOUR MOVES ARE YOUR POSITION'S (the owner's call, 2026-11-30, after
 * playing the first build). Guards and wings (PG, SG, SF) handle it: a
 * crossover, a step back, a burst. Bigs (PF, C) play in the post: they
 * start on the block, back their man down by driving into him, and have a
 * drop step, a pump fake and a hook (any shot from the post is a hook). How
 * well a move works is the man's ratings: the handle for a cross and a step
 * back, strength (athleticism and rebounding) to back a man down, the
 * finish for a drop step, the IQ for a fake. MOVES[role] lists them, in the
 * order the court lays out its buttons; movesOf(st) is what this possession
 * offers.
 *
 * THE OFFENSE PLAYS LIKE BASKETBALL (the owner's call, 2026-12-09: "play
 * like a phone basketball sim and feel authentically basketball").
 *   A SCREEN. On a set play a guard or a wing gets a ball screen: the big
 *     comes up from the elbow, sets it on the man guarding you, and rolls to
 *     the rim once you come off it. The look decides what the defense does
 *     with it (drop, switch, chase over, double), so reading the look is
 *     reading the pick and roll.
 *   TEAMMATES MOVE. When you drive they space the floor (the strong side
 *     wing drifts to the corner, the weak side fills behind you), a man whose
 *     passing lane is covered slides into the window, and when a big holds it
 *     on the block a man cuts through the lane.
 *   A SHOT ON THE MOVE IS A FINISH. Hold Shoot going at the rim and you
 *     gather and keep going: a layup, a dunk when the lane is clear and the
 *     legs are there, a floater if you let it go early.
 *   SPRINT IS HELD and it runs out (st.stamina). A dribble move reads the
 *     stick: sideways is a crossover, into the man is a spin, at rest is a
 *     hesitation.
 *
 * NOBODY STANDS STILL (the owner's call, 2026-12-09, after playing the
 * offense pass: "the players should all move around more naturally on both
 * sides"). Off the ball a teammate works to get open: a step in and a pop
 * back out, a shuffle along the arc, room made for you when you dribble at
 * him, and the weak side wing and corner trade places. A defender off the
 * ball follows his man a beat late and shifts his feet; when one man helps,
 * the next one over sinks to cover for him. All of it draws from its own
 * seeded stream (st.rm), so the play's own draws are what they were.
 *
 * YOU READ HIM (the owner's call, 2026-12-24: "a ton more detail and better
 * gameplay mechanics"). A move used to be a coin the ratings tossed, whatever
 * the man in front of you was doing. Now he is always doing something you can
 * see (stanceOf), every move beats one thing and loses to another (BEATS), and
 * the ratings say how well it works once you have read it:
 *     he leans the way you were going    cross him over the other way
 *     he sits in his stance              hesitate, and he stands up
 *     he reaches for the ball            spin off his arm
 *     he backs up on his heels           step back into the space
 *     he sits on your shoulder (a post)  drop step to the other one
 *     he pushes back (a post)            spin off him
 *   A deep mistake read right can put him on the floor (`broke`). The wrong
 *   move costs you: a hand on the ball, or nothing where a drive was.
 * THE METER IS THE SHOT (meterOf): his rating from there, how open he is as
 * the ball comes up, his legs, his feet, how deep. court.js still judges the
 * release. AT THE RIM the stick says how: at the man is through him, sideways
 * is around him. THREE PASSES (PASSES): straight, over the top, off the floor,
 * each led to where he is going. THE SCREEN is yours to call, on the side you
 * want, and the defense picks a coverage you can see. THE LEGS (st.stamina)
 * pay for the sprint and for every move. NO PRESS IS LOST: a move pressed a
 * beat early waits (st.buf).
 *
 * window.RTF_POSSESSION (and module.exports): KINDS, ROLES, MOVES, roleOf,
 * movesOf, kindOf(card), specOf(C, L, card), start(spec), step(st, input),
 * answerOf(card, st), bots, zoneOf, openOf, passTarget, RIM.
 */
(function(root){
'use strict';

var DT = 1 / 60;
var RIM = { x: 0, y: 5.25 };
var W = 25, H = 47;
var clamp = function(v, a, b){ return Math.max(a, Math.min(b, v)); };
var dist = function(a, b){ return Math.hypot(a.x - b.x, a.y - b.y); };

/* A seeded stream, the same hash the court uses. */
function hash(s){ var h = 2166136261 >>> 0; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
function rngOf(seed){
  var h = hash(seed);
  return function(){ h = (h + 0x6D2B79F5) >>> 0; var t = h; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

/* Where a shot is from: at the rim, a two from range, or a three. */
function zoneOf(p){
  var d = dist(p, RIM);
  if (d <= 6) return 'rim';
  if (Math.abs(p.x) >= 22 && p.y <= 14) return 'three';
  return d >= 23.75 ? 'three' : 'mid';
}

/* THE KINDS OF POSSESSION. `clock` is the game clock it starts on (the card
   says so); `set` places the ten men; `answer` reads what happened. The
   one-press moments that are not here (free throws, the lob) stay one
   press. The defensive ones are DKINDS, below. */
var KINDS = {
  /* Tied, the ball finds you up top. Option 0 is your shot, option 1 the kick. */
  buzzer: { clock: 8, title: 'Tied, eight seconds left. Who takes it?',
    set: { you: [0, 30], mates: [[-17, 24], [17, 24], [-22, 4], [7, 17]], screen: 4 } },
  /* Down one on the left block, back to the rim. 0 is your shot, 1 the kick out. */
  post: { clock: 8, set: { you: [-8, 8], mates: [[0, 28], [-18, 22], [17, 22], [22, 3]] } },
  /* A runout with one man back, and he is planted in the lane (PLANT). 0 is going at him
     (a shot at the rim with him in front), 1 is the layup past him, the pull up or the pass. */
  poster: { clock: 6, set: { you: [0, 38], mates: [[-14, 42], [14, 44], [-20, 46], [20, 46]], run: true } },
  /* Game 7 or a tournament tie: four plays (the three, the drive, the fadeaway,
     the open man), read off what you did. */
  clutch: { clock: 9, set: { you: [0, 30], mates: [[-17, 24], [17, 24], [-22, 4], [7, 17]], screen: 4 } },
};
/* A big who gets the ball on a set play gets it where bigs get it: on the
   block, back to the rim, with the floor spaced around him. */
var BIG_SET = { you: [-8, 9], mates: [[0, 28], [-18, 22], [17, 22], [22, 3]] };

/* WHO YOU ARE ON THE FLOOR. A guard or a wing handles it; a big posts up. */
var ROLES = { PG: 'guard', SG: 'guard', SF: 'wing', PF: 'big', C: 'big' };
var MOVES = {
  guard: [{ id: 'cross', label: 'Cross' }, { id: 'stepback', label: 'Step back' }, { id: 'burst', label: 'Sprint' }],
  wing: [{ id: 'cross', label: 'Cross' }, { id: 'stepback', label: 'Step back' }, { id: 'burst', label: 'Sprint' }],
  big: [{ id: 'drop', label: 'Drop step' }, { id: 'fake', label: 'Fake' }, { id: 'burst', label: 'Sprint' }],
};
/* THE PAD: the same moves by the way you flick, for the thumb that is not on the
   stick. A move here is a move his position has. */
var PAD = {
  guard: { left: 'cross', right: 'cross', up: 'spin', down: 'stepback', mid: 'hesi' },
  wing: { left: 'cross', right: 'cross', up: 'spin', down: 'stepback', mid: 'hesi' },
  big: { left: 'drop', right: 'drop', up: 'spin', mid: 'fake' },
};
var MOVE_NAME = { cross: 'Cross', stepback: 'Step back', hesi: 'Hesi', spin: 'Spin', drop: 'Drop step', fake: 'Fake' };
/* what each move beats, and what beats it (stanceOf's words) */
var BEATS = {
  cross: { beats: ['lean'], loses: ['reach'] },
  hesi: { beats: ['set'], loses: ['lean'] },
  spin: { beats: ['reach', 'push'], loses: ['back'] },
  stepback: { beats: ['back'], loses: ['reach'] },
  drop: { beats: ['lean'], loses: ['back'] },
  fake: { beats: ['set', 'push'], loses: ['lean'] },
};
/* THREE PASSES. rad is how near a defender has to be to the ball's path to get a
   hand on it, p how often he does. A lob goes over everybody but the men at the
   end of it; a bounce is slow and goes under arms. */
var PASSES = { chest: { label: 'Pass', v: 40, add: 0.12, rad: 1.6, p: 0.45 }, bounce: { label: 'Bounce', v: 31, add: 0.16, rad: 1.05, p: 0.34 }, lob: { label: 'Lob', v: 34, add: 0.5, rad: 2.7, p: 0.5 } };
/* what the defense does with a ball screen. A card that shows a look has said
   which; the rest are drawn, and none of those switches */
var COVERS = ['show', 'drop', 'under'];
function padOf(st){ return st.side === 'def' || st.driver || !PAD[st.role] ? null : PAD[st.role]; }
function roleOf(spec){ return ROLES[spec && spec.you && spec.you.pos] || 'wing'; }
function movesOf(st){ return st.side === 'def' ? DMOVES[st.kind] : MOVES[st.role]; }
function can(st, id){ var m = MOVES[st.role]; for (var i = 0; i < m.length; i++) if (m[i].id === id) return true; var d = PAD[st.role]; for (var k in d) if (d[k] === id) return true; return false; }
/* where you start: a big on a set play starts on the block */
function setOf(kind, role){
  var K = KINDS[kind];
  return (role === 'big' && (kind === 'buzzer' || kind === 'clutch')) ? BIG_SET : K.set;
}

/* Which possession a card is, or null when it stays one press. */
function kindOf(card){
  if (!card) return null;
  if (card.id === 'clutch' || card.id === 'amclutch') return 'clutch';
  if (card.id === 'moment' && card.ctx && (KINDS[card.ctx.m] || DKINDS[card.ctx.m])) return card.ctx.m;
  return null;
}

/* THE SPEC is everything the sim needs from the career, read once: your
   ratings, your teammates and the other club (real men are drawn faceless,
   which is the court's business; here they are only numbers), the look the
   defense shows, and the card's key for the seed. */
function specOf(C, L, card){
  var kind = kindOf(card);
  if (!kind) return null;
  var ctx = card.ctx || {};
  var mates = [];
  try {
    var m = (L.team && C.matesOf) ? C.matesOf(L, L.team) : [];
    for (var i = 0; i < m.length && mates.length < 4; i++) if (m[i].n !== L.name) mates.push({ n: m[i].n, ovr: m[i].ovr || 75, real: m[i].real ? 1 : 0 });
  } catch (e) { mates = []; }
  while (mates.length < 4) mates.push({ n: ctx.mate || 'A teammate', ovr: 72, real: 0 });
  /* The named teammate on the card is the one who gets the ball first on a kick. */
  var opp = 75;
  try {
    var o = (ctx.opp && C.matesOf) ? C.matesOf(L, ctx.opp) : [];
    if (o.length) { var top = o.slice(0, 5), s = 0; for (var j = 0; j < top.length; j++) s += top[j].ovr || 75; opp = s / top.length; }
  } catch (e) { opp = 75; }
  return {
    kind: kind, side: DKINDS[kind] ? 'def' : 'off', seed: String(card.key || card.id) + ':' + (L.seed || ''),
    you: { n: L.name, rt: Object.assign({}, L.rt), pos: L.pos },
    mates: mates, opp: opp, look: ctx.look || null, home: !!ctx.home,
  };
}

/* ── the possession ───────────────────────────────────────────────────── */

function man(x, y, side, k){ return { x: x, y: y, vx: 0, vy: 0, side: side, k: k, bite: 0, air: 0, lean: 0, heels: 0, reach: 0, wise: 0 }; }
/* Where a defender stands on his man: between him and the rim, `gap` feet off. */
function guardSpot(m, gap){
  var dx = RIM.x - m.x, dy = RIM.y - m.y, d = Math.hypot(dx, dy) || 1;
  return { x: m.x + dx / d * Math.min(gap, d * 0.6), y: m.y + dy / d * Math.min(gap, d * 0.6) };
}

function start(spec){
  if (DKINDS[spec.kind]) return startDef(spec);
  var K = KINDS[spec.kind], rt = spec.you.rt, role = roleOf(spec), S = setOf(spec.kind, role);
  var st = {
    spec: spec, kind: spec.kind, role: role, set: S, rng: rngOf(spec.seed), t: 0, clock: K.clock, tick: 0,
    off: [], def: [], ball: { at: 0, fly: null }, end: null, events: [], hist: [],
    cool: { cross: 0, burst: 0, stepback: 0, drop: 0, fake: 0, hesi: 0, spin: 0 }, burst: 0, shooting: null, catchAt: null, passer: null,
    /* a move in progress carries you along its own path: { id, t, dur, vx, vy } */
    move: null, lastMove: null, backing: false,
    /* the legs: sprinting spends them, anything else gives them back */
    stamina: 1, tired: false, sprinting: false,
    /* a shot held on the way to the rim: { t, v } while you gather */
    gather: null,
    /* a press that came a beat early, and which hand the ball is in */
    buf: null, hand: 1, asked: false, load: null, hurry: 0, back: 0,
    /* the man on you: when he next goes for the ball, and which shoulder he sits on */
    reachAt: 0, shade: 0, shadeAt: 0, pushT: 0,
    /* where each teammate wants to stand right now (it moves: see matesMove) */
    home: S.mates.map(function(p){ return { x: p[0], y: p[1] }; }), slid: [0, 0, 0, 0], drove: false, cutter: 0,
    /* which defender is on you (a switch changes it) */
    on: 0,
    /* the men off the ball: each teammate's step off his spot (mo), each
       defender's smoothed target and shuffle (dtg, dj), and their own stream */
    rm: rngOf(spec.seed + ':motion'), mo: [0, 1, 2, 3].map(function(k){ return { next: 0.2 + k * 0.23, ph: k % 2, ox: 0, oy: 0 }; }),
    dtg: [null, null, null, null, null], dj: [0, 1, 2, 3, 4].map(function(k){ return { next: 0.3 + k * 0.17, x: 0, y: 0 }; }), swapped: false, swapAt: 0,
    /* how you move: speed and handle off your ratings */
    vmax: 13 + ((rt.ath || 60) - 60) * 0.12, handle: ((rt.pla || 60) + (rt.ath || 60)) / 2,
    /* a big's strength on the block, his finish, and his read */
    strength: ((rt.ath || 60) + (rt.reb || 60)) / 2, finish: ((rt.fin || 60) + (rt.ath || 60)) / 2, iq: rt.iq || 60,
    dq: clamp((spec.opp - 75) / 20, -0.5, 0.5),
  };
  st.off.push(man(S.you[0], S.you[1], 'off', 0));
  S.mates.forEach(function(p, i){ st.off.push(man(p[0], p[1], 'off', i + 1)); });
  /* a defender on every man; on a runout only one is back, the rest trail */
  for (var i = 0; i < 5; i++) {
    var o = st.off[i], g;
    if (S.run) g = i === 0 ? { x: 0, y: RIM.y + PLANT.off } : { x: o.x * 0.8, y: Math.min(H, o.y - 2) };
    else g = guardSpot(o, i === 0 ? 3 : 5);
    st.def.push(man(g.x, g.y, 'def', i));
  }
  if (S.run) st.off[0].vy = -12;
  st.swapAt = 1.8 + st.rm() * 1.4;
  st.reachAt = 0.9 + st.rm() * 1.2; st.shadeAt = 0.3 + st.rm() * 0.4;
  st.cover = spec.look || COVERS[Math.floor(st.rm() * COVERS.length)];
  /* half the time somebody off the ball is denied, and goes behind his man for it */
  if (!S.run && role !== 'big' && st.rm() < 0.5) st.deny = { at: 0.9 + st.rm() * 1.2, k: 0, t: 0 };
  /* the ball screen: the screener, the side he sets it on, and where he is in it */
  if (S.screen && role !== 'big') st.screen = { k: S.screen, side: st.rng() < 0.5 ? -1 : 1, phase: 'come', wait: SCREEN_WAIT, called: false, t: 0, at: 0, used: false, pos: null, hang: 0 };
  return st;
}

/* THE BIG WAITS TO BE CALLED, and comes by himself if you just stand there */
var SCREEN_WAIT = 1.5;

/* YOUR FRAME: toward the rim, and your right as you face it. The camera looks the
   same way, so a flick to the right is this right wherever you are. */
function frameOf(m){ var dx = RIM.x - m.x, dy = RIM.y - m.y, n = Math.hypot(dx, dy) || 1; return { ux: dx / n, uy: dy / n, rx: -dy / n, ry: dx / n, d: n }; }
/* WHAT THE MAN ON YOU IS DOING, in one word: { id, dir, q }. dir is a side as you
   see it (1 your right), q how far gone he is, 0 to 1.
     lean   his weight is going one way with you
     reach  his hand is out for the ball
     back   on his heels, giving ground
     push   (a post) leaning into you
     set    in his stance, on balance
     beat   behind the play, or in the air
     off    not close enough to matter */
function stanceOf(st){
  var d = st.side === 'def' || st.driver || st.on == null ? null : st.def[st.on], you = st.off[0];
  if (!d) return { id: 'off', dir: 0, q: 0 };
  var gap = dist(d, you);
  if (d.bite > 0 || d.air > 0) return { id: 'beat', dir: 0, q: 1 };
  if (gap > (st.set.run ? PLANT.read : 7.5)) return { id: 'off', dir: 0, q: 0 };
  if (dist(d, RIM) > dist(you, RIM) + 0.8) return { id: 'beat', dir: 0, q: 0.5 };
  if (d.reach > 0) return { id: 'reach', dir: 0, q: 1 };
  if (Math.abs(d.lean) > 0.5) return { id: 'lean', dir: d.lean > 0 ? 1 : -1, q: clamp((Math.abs(d.lean) - 0.5) * 2, 0, 1) };
  if (st.pushT > 0.45) return { id: 'push', dir: 0, q: clamp(st.pushT - 0.45, 0, 1) };
  if (d.heels > 0.5) return { id: 'back', dir: 0, q: clamp((d.heels - 0.5) * 2, 0, 1) };
  return { id: 'set', dir: 0, q: 0.5 };
}
/* a move against what he is doing: 'right', 'wrong' or 'even'. A cross or a drop
   step only beats a lean when it goes the other way from it. */
function readOf(id, dir, s){
  var B = BEATS[id];
  if (!B) return 'even';
  if (s.id === 'lean' && B.beats.indexOf('lean') >= 0) return dir === -s.dir ? 'right' : 'wrong';
  return B.beats.indexOf(s.id) >= 0 ? 'right' : B.loses.indexOf(s.id) >= 0 ? 'wrong' : 'even';
}
/* does he buy it: the read first, then your rating against him, then your legs */
function biteP(st, read, skill){
  var sk = skill - (st.tired ? 14 : 0);
  return read === 'right' ? clamp(0.62 + (sk - 60) * 0.011 - st.dq * 0.15, 0.3, 0.95) : read === 'wrong' ? 0.03 : clamp(0.26 + (sk - 60) * 0.009 - st.dq * 0.15, 0.04, 0.55);
}
/* a deep mistake, read right, by a man who can handle it: he goes down */
function breaks(st, d, s, read, bit, skill){
  if (!bit || read !== 'right' || s.q < 0.55 || st.rng() >= clamp(0.18 + (skill - 60) * 0.011, 0.04, 0.5)) return false;
  d.bite = 1.5; d.down = 1.5; d.vx *= 0.3; d.vy *= 0.3;
  return true;
}
/* every move costs the legs something, a guess more than a read. And guesses
   thrown one on top of another are a man in a HURRY (st.hurry, 0 to 1): his
   next pass is off target and his next shot has less green in it. It passes. */
function spend(st, read){
  if (read !== 'right') st.hurry = Math.min(1, st.hurry + 0.4);
  st.stamina = Math.max(0, st.stamina - (read === 'right' ? 0.05 : 0.11)); if (st.stamina === 0) st.tired = true; }

/* The defense's read of you is a beat late: it reacts to where you were. */
var REACT = 0.18;
function lagged(st){
  var n = Math.round((spec_react(st)) / DT), h = st.hist;
  return h.length > n ? h[h.length - 1 - n] : (h[0] || st.off[0]);
}
function spec_react(st){ return st.spec.look === 'chase' ? 0.1 : REACT - st.dq * 0.08; }

/* THE BIG IS PLANTED IN THE LANE (the owner's call, 2026-12-28: "Yes", to a big who
   stands where the poster card says he does). He used to run out to half court to
   meet you, and a straight sprint was past him at 20 feet. Now he waits `off` feet in
   front of the rim on the line you are coming down, slides across it on slow feet,
   and leaves it only for a man who has pulled up inside `out`. From `read` feet he
   shows the side he is cheating to (readMan). */
var PLANT = { off: 4.4, wide: 5.5, slide: 7.5, out: 17, read: 15, body: 2.6, back: 11.4 };
function plantSpot(st){
  var you = st.off[0], d = dist(you, RIM) || 1, fr = frameOf(you);
  if (st.load && !st.gather && d < PLANT.out) return guardSpot(you, 3);
  var off = Math.min(PLANT.off, d * 0.7), l = st.def[0].lean * 0.5;
  return { x: clamp(RIM.x + (you.x - RIM.x) / d * off + fr.rx * l, -PLANT.wide, PLANT.wide), y: Math.max(RIM.y - 1, RIM.y + (you.y - RIM.y) / d * off + fr.ry * l) };
}

/* Who is guarding whom this tick, and where each defender wants to be. */
function defTargets(st){
  var you = st.off[0], ballMan = st.off[st.ball.at == null ? 0 : st.ball.at] || you;
  var look = st.cover || st.spec.look, T = [], on = st.on, sc = st.screen;
  var beaten = st.ball.at === 0 && dist(you, RIM) < 15 && dist(st.def[on], RIM) > dist(you, RIM) + 1;
  /* the nearest other defender helps when you have beaten your man */
  var helper = -1;
  if (beaten) { var best = 1e9; for (var i = 0; i < 5; i++) { if (i === on) continue; var d = dist(st.def[i], you); if (d < best) { best = d; helper = i; } } }
  for (var j = 0; j < 5; j++) {
    /* whose man he is: after a switch the screener's man has you, and yours has the screener */
    var mi = j === on ? 0 : (on !== 0 && j === 0) ? on : j;
    var o = st.off[mi], gap = mi === (st.ball.at == null ? -1 : st.ball.at) ? (look === 'chase' ? 2 : 3) : (look === 'switch' ? 4 : 6);
    if (mi === 0 && st.ball.at === 0) { gap += 1.3 * clamp((st.def[j].heels - 0.4) * 1.6, 0, 1); if (sc && look === 'under' && sc.used && st.t - sc.at < 1.5) gap += 4; }
    var tg = guardSpot(mi === 0 ? lagged(st) : o, gap);
    /* his weight takes him past where he meant to be */
    if (mi === 0 && st.ball.at === 0 && !st.set.run && Math.abs(st.def[j].lean) > 0.35) { var fr = frameOf(you), ol = st.def[j].lean * 1.1; tg.x += fr.rx * ol; tg.y += fr.ry * ol; }
    /* denied: he plays in the lane between his man and the ball, with his back to the rim */
    if (st.deny && st.deny.k === mi && mi > 0 && st.deny.t < 0.75 && st.ball.at === 0) { var dl = dist(you, o) || 1; tg = { x: o.x + (you.x - o.x) / dl * 4.5, y: o.y + (you.y - o.y) / dl * 4.5 }; }
    if (mi !== 0 && st.ball.at === 0) {
      /* off the ball, sag toward the ball: the farther from it, the more */
      var dBall = dist(o, ballMan);
      tg = { x: tg.x + (ballMan.x - tg.x) * clamp(dBall / 60, 0, 0.35), y: tg.y + (ballMan.y - tg.y) * clamp(dBall / 60, 0, 0.35) };
    }
    /* a runout: the big waits in the lane, and the rest of them run back, on the ball side
       of your teammates, so a pass behind you is through them */
    if (st.set.run && j === 0 && st.ball.at === 0) tg = plantSpot(st);
    if (st.set.run && j !== 0 && st.t < 2.5) tg = { x: o.x * 0.76, y: Math.min(H, o.y - 4) };
    if (j === helper) tg = { x: you.x + (RIM.x - you.x) * 0.25, y: you.y + (RIM.y - you.y) * 0.25 };
    if (look === 'double' && j === 1 && st.ball.at === 0 && you.y < 32) tg = { x: you.x + 2.5, y: you.y - 1.5 };
    if (look === 'drop' && j === 4 && j !== on) tg = { x: 0, y: 9 };
    /* the screener's man shows on a screen he is not dropping or switching: a step out at you, then back */
    if (sc && j === sc.k && j !== on && look !== 'drop' && sc.phase === 'set' && st.ball.at === 0 && j !== helper) { var hs = look === 'show' ? 0.55 : 0.3; tg = { x: tg.x + (you.x - tg.x) * hs, y: tg.y + (you.y - tg.y) * hs }; }
    T.push(tg);
  }
  /* help the helper: the next man over sinks toward the man the helper left */
  if (helper >= 0) {
    var hm = (helper === 0 && on !== 0) ? on : helper, left = st.off[hm], kk = -1, kd = 1e9;
    for (var q = 0; q < 5; q++) { if (q === on || q === helper) continue; var qd = dist(st.def[q], left); if (qd < kd) { kd = qd; kk = q; } }
    if (kk >= 0) { var gs = guardSpot(left, 4); T[kk] = { x: T[kk].x + (gs.x - T[kk].x) * 0.4, y: T[kk].y + (gs.y - T[kk].y) * 0.4 }; }
  }
  return T;
}

function moveToward(m, tg, vmax, acc){
  var dx = tg.x - m.x, dy = tg.y - m.y, d = Math.hypot(dx, dy);
  var want = d < 0.2 ? { x: 0, y: 0 } : { x: dx / d * Math.min(vmax, d * 6), y: dy / d * Math.min(vmax, d * 6) };
  var ax = clamp(want.x - m.vx, -acc * DT, acc * DT), ay = clamp(want.y - m.vy, -acc * DT, acc * DT);
  m.vx += ax; m.vy += ay; m.x += m.vx * DT; m.y += m.vy * DT;
}
/* Nobody walks through anybody. */
function separate(a, b, r){
  var dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy);
  if (d > 0 && d < r) { var p = (r - d) / 2; a.x += dx / d * p; a.y += dy / d * p; b.x -= dx / d * p; b.y -= dy / d * p; }
}

/* How open a man is at this instant, -1 (smothered) to 1 (nobody near). A
   defender between him and the rim counts full; one trailing counts less. */
function openOf(st, m){
  var best = 1e9;
  for (var i = 0; i < 5; i++) {
    var d = st.def[i], dd = dist(d, m);
    var front = (dist(d, RIM) < dist(m, RIM)) ? 1 : 1.6;
    if (st.def[i].bite > 0) dd += 3;
    /* a man in the air off a fake cannot contest anything */
    if (st.def[i].air > 0) dd += 6;
    best = Math.min(best, dd * front);
  }
  return clamp((best - 3) / 4, 0, 1) * 2 - 1;
}

function finish(st, end){ st.end = end; st.events.push({ t: st.t, kind: 'end', end: end }); }

/* ONE TICK. input: { stick: [x, y] (-1..1, y up the floor is toward the rim),
   pass: mate index 1..4, how: 'chest' (as it is), 'lob' or 'bounce', shoot: { rel, green } on the release (the court's
   hold meter judges the release, as it always has), move: a move's id,
   dir: the side it goes, 1 your right as you face the rim (else the stick says),
   sprint: true while Sprint is held, hold: true while Shoot is held, aim: the
   stick while it is (at the rim: through him, or around him), call: bring the
   screen now, on the side of dir, back: ask for the ball you gave up }. */
var BUFFER = 0.28;
function step(st, input){
  if (st.side === 'def') return stepDef(st, input);
  if (st.end) return st;
  input = input || {};
  var you = st.off[0], r = st.rng;
  st.t += DT; st.tick++; st.clock -= DT;
  for (var ck in st.cool) st.cool[ck] = Math.max(0, st.cool[ck] - DT);
  st.burst = Math.max(0, st.burst - DT); st.hurry = Math.max(0, st.hurry - DT * 0.55);
  for (var b = 0; b < 5; b++) { st.def[b].bite = Math.max(0, st.def[b].bite - DT); st.def[b].air = Math.max(0, st.def[b].air - DT); st.def[b].down = Math.max(0, (st.def[b].down || 0) - DT); }

  /* the ball in the air */
  if (st.ball.fly) {
    var f = st.ball.fly;
    f.t += DT;
    if (f.pick != null && f.t >= f.pickT) { finish(st, { kind: 'turnover', how: 'picked', by: f.pick, after: 'pass', pass: f.how }); return st; }
    if (f.t >= f.dur) { st.ball = { at: f.to, fly: null }; st.catchAt = st.t; st.passHow = f.how; st.wild = f.wild || 0; st.catchOpen = openOf(st, st.off[f.to]) - 0.6 * st.wild; st.events.push({ t: st.t, kind: 'catch', who: f.to }); }
  }

  /* you */
  var stick = input.stick || [0, 0], sx = clamp(+stick[0] || 0, -1, 1), sy = clamp(+stick[1] || 0, -1, 1);
  var mag = Math.min(1, Math.hypot(sx, sy));
  /* THE SCREEN is called: now, and on the side you ask for */
  if (input.call && st.screen && st.screen.phase === 'come' && !st.screen.called && st.ball.at === 0) {
    st.screen.called = true; st.screen.wait = 0; if (input.dir) st.screen.side = input.dir > 0 ? 1 : -1; else if (Math.abs(sx) > 0.3) st.screen.side = sx > 0 ? 1 : -1;
    st.events.push({ t: st.t, kind: 'call', side: st.screen.side });
  }
  /* A PRESS IS NEVER LOST: a move asked for during another one, or a beat before
     it is back, waits its turn */
  var mv = input.move && can(st, input.move) ? input.move : null, dir = input.dir ? (input.dir > 0 ? 1 : -1) : 0, msx = sx, msy = sy, mmag = mag;
  if (mv && mv !== 'burst' && (st.move || st.cool[mv] > 0) && (st.move || st.cool[mv] <= BUFFER)) { st.buf = { id: mv, dir: dir, sx: sx, sy: sy, mag: mag, t: BUFFER + (st.move ? st.move.dur - st.move.t : 0) }; mv = null; }
  else if (!mv && st.buf) {
    st.buf.t -= DT;
    if (st.buf.t <= 0) st.buf = null;
    else if (!st.move && st.cool[st.buf.id] === 0) { mv = st.buf.id; dir = st.buf.dir; msx = st.buf.sx; msy = st.buf.sy; mmag = st.buf.mag; st.buf = null; }
  }
  if (st.move) mv = null;
  if (mv === 'burst' && st.cool.burst === 0) { st.burst = 0.7; st.cool.burst = 2; st.events.push({ t: st.t, kind: 'burst' }); }
  if (mv && mv !== 'burst' && st.ball.at === 0 && !st.gather && st.cool[mv] === 0) {
    if (mv === 'cross' || mv === 'hesi' || mv === 'spin' ? crossOf(st, mv, msx, msy, mmag, dir) : moveOf(st, mv, msx, dir)) return st;
  }
  /* SPRINT is held, and the legs run out: about two and a half seconds flat
     out, then a breather before they come back */
  var spr = !!input.sprint && !st.tired && st.stamina > 0 && mag > 0.3 && !st.move;
  if (spr) { st.stamina = Math.max(0, st.stamina - DT / 2.6); if (!st.sprinting) st.events.push({ t: st.t, kind: 'burst', held: true }); if (st.stamina === 0) st.tired = true; }
  else { st.stamina = Math.min(1, st.stamina + DT / 5); if (st.tired && st.stamina > 0.35) st.tired = false; }
  st.sprinting = spr;
  var vmax = st.vmax * (st.burst > 0 || spr ? 1.35 : st.tired ? 0.92 : 1) * (st.ball.at === 0 ? 1 : 1.08);
  var d0 = st.def[st.on];
  /* BACKING DOWN: a big with the ball, driving into the man in front of him
     on the block, moves him. Slowly, and as fast as his strength says. */
  var toRim = (sy > 0.3) && st.ball.at === 0 && st.role === 'big';
  st.backing = toRim && !st.move && dist(d0, you) < 3.4 && dist(d0, RIM) < dist(you, RIM) && dist(you, RIM) < 18 && d0.bite === 0 && d0.air === 0;
  if (st.backing && !st.wasBacking) st.events.push({ t: st.t, kind: 'backdown' });
  st.wasBacking = st.backing;
  readMan(st, d0);
  /* THE GATHER: Shoot held on the way to the rim is a finish, not a pull up.
     You pick the ball up and keep going at the rim while the meter fills. */
  var hold = !!input.hold && st.ball.at === 0 && !st.ball.fly;
  /* how he went up: his feet and his legs, the moment the ball came off the dribble */
  if (hold && !st.load) st.load = { sp: Math.hypot(you.vx, you.vy), legs: st.stamina, tired: st.tired, far: dist(you, RIM) > 13 };
  if (!hold && !input.shoot) st.load = null;
  if (hold && !st.gather && !st.move && !st.backing) {
    var gR = dist(you, RIM), gv = (you.vx * (RIM.x - you.x) + you.vy * (RIM.y - you.y)) / (gR || 1);
    /* (stopped by the big in the lane he still goes up: the finish is through him or around him.
       And on a break a shot started outside with the stick let go is a pull up, however fast he was coming) */
    if (!(st.set.run && st.load.far && !(input.aim && +input.aim[1] > 0.3)) && gR < 13 && gR > 3 && (gv > 5 || st.set.run && dist(st.def[0], you) < 3.2)) { st.gather = { t: 0, v: Math.max(9, gv), side: 0, st: 0 }; st.events.push({ t: st.t, kind: 'gather' }); }
  }
  if (st.gather && !hold && !input.shoot) st.gather = null;
  if (st.move) {
    /* a move carries you along its own path; the stick waits */
    var M = st.move;
    you.vx = M.vx; you.vy = M.vy; you.x += M.vx * DT; you.y += M.vy * DT;
    M.t += DT;
    /* and he comes out of it the way the stick is pushed, with a step on a man who bought it */
    if (M.t >= M.dur) { st.lastMove = { id: M.id, as: M.as, at: st.t, bit: M.bit }; st.move = null; you.vx *= 0.4; you.vy *= 0.4; if (M.bit && mag > 0.3) { st.burst = Math.max(st.burst, 0.35); you.vx += sx * 6; you.vy -= sy * 6; } }
  } else if (st.gather) {
    var G = st.gather, gd = dist(you, RIM);
    G.t += DT;
    /* AROUND HIM: the stick pushed to a side on the way up is a long step that way */
    var ax0 = input.aim ? +input.aim[0] || 0 : 0;
    /* (on a break it waits for the big: a side asked for early is taken when he is there) */
    if (!G.side && Math.abs(ax0) > 0.5 && gd > 3.4 && !(st.set.run && dist(st.def[0], you) > 5.2 && dist(st.def[0], RIM) < gd)) { G.side = ax0 > 0 ? 1 : -1; G.st = 0.2; euroOf(st, G.side); }
    /* THROUGH HIM is decided where the bodies meet, not where the ball leaves: held to
       the green you are at the rim by then, and he is behind you */
    if (!G.hit && !G.side && input.aim && +input.aim[1] > 0.4) {
      var hm = nearestFront(st);
      if (hm && hm.bite === 0 && hm.air === 0 && dist(hm, you) < 3.4 && dist(hm, RIM) < gd - 0.4) {
        G.hit = true;
        /* a man already planted there takes it on the chest */
        if (hm === st.def[st.on] && Math.hypot(hm.vx, hm.vy) < 2.5 && r() < (st.set.run ? 0.1 : 0.07) * (1 - powerOf(st) * 0.6)) { st.gather = null; finish(st, { kind: 'turnover', how: 'charge', by: hm.k, after: 'dribble' }); return st; }
        st.events.push({ t: st.t, kind: 'bump', by: hm.k });
      }
    }
    if (G.st > 0) { G.st -= DT; var fg = frameOf(you); you.vx = fg.rx * G.side * 13 + fg.ux * 7; you.vy = fg.ry * G.side * 13 + fg.uy * 7; you.x += you.vx * DT; you.y += you.vy * DT; }
    else if (gd > 2.6) moveToward(you, { x: RIM.x + (you.x - RIM.x) / gd * 2.6, y: RIM.y + (you.y - RIM.y) / gd * 2.6 }, G.v, 40);
    else { you.vx *= 0.6; you.vy *= 0.6; }
  } else if (st.backing) {
    var push = clamp(0.35 + (st.strength - 60) * 0.012 - st.dq * 0.25, 0.1, 0.75);
    var bv = 3 + 6 * push;
    moveToward(you, { x: you.x + (RIM.x - you.x), y: you.y + (RIM.y - you.y) }, bv, 30);
  } else {
    /* y on the stick is toward the rim, which is down the floor */
    drift(you, sx * vmax, -sy * vmax, mag, vmax, spr);
    if (mag < 0.05 && !st.set.run) { you.vx *= 0.8; you.vy *= 0.8; }
  }
  st.hist.push({ x: you.x, y: you.y });
  if (st.hist.length > 120) st.hist.shift();

  /* the defense */
  var T = defTargets(st), scr = st.screen;
  for (var i = 0; i < 5; i++) {
    var d = st.def[i];
    /* a man who was beaten has to gather himself before he can come back */
    if (d.bite > 0) d.late = 0.5; else if (d.late > 0) d.late -= DT;
    if (d.bite > 0 || d.air > 0) { d.vx *= 0.7; d.vy *= 0.7; d.x += d.vx * DT; d.y += d.vy * DT; continue; }
    /* backed down, he gives ground at your pace: he stays on your chest */
    if (i === 0 && st.backing) { var g0 = guardSpot(you, 2.3), f0 = frameOf(you); g0.x += f0.rx * d.lean * 1.1; g0.y += f0.ry * d.lean * 1.1; d.vx = (g0.x - d.x) / DT * 0.5; d.vy = (g0.y - d.y) / DT * 0.5; d.x += (g0.x - d.x) * 0.5; d.y += (g0.y - d.y) * 0.5; continue; }
    /* a big switched onto you is a step slow; a man running into a screen is hung up on it */
    var spd = 13 * (1 + st.dq * 0.1) * (i === st.on ? (st.on !== 0 ? 0.92 : 1.02) * (d.reach > 0 ? 0.6 : 1) * (d.late > 0 ? 0.6 : 1) : 0.95);
    var hung = scr && scr.phase === 'set' && i === st.on && i !== scr.k && scr.hang < hangOf(st) && dist(d, st.off[scr.k]) < 3.4;
    if (hung) { scr.hang += DT; spd *= 0.35; }
    if (st.set.run) spd = i ? Math.min(spd, PLANT.back) : st.ball.at === 0 ? Math.min(spd, PLANT.slide) : spd;
    /* off the ball he follows a beat late and never quite stands still */
    var tgI = T[i];
    /* (a man chasing a cutter or a roller has no time for that: he runs with him) */
    var hk = (st.on !== 0 && i === 0) ? st.on : i, hisMan = st.off[hk], going = (scr && hk === scr.k) || hk === st.cutter || Math.hypot(hisMan.vx, hisMan.vy) > 8;
    if (i !== st.on && st.ball.at === 0 && !st.set.run && !going) {
      var pv = st.dtg[i] || tgI, jj = st.dj[i];
      pv = st.dtg[i] = { x: pv.x + (tgI.x - pv.x) * 0.14, y: pv.y + (tgI.y - pv.y) * 0.14 };
      if (st.t >= jj.next) { jj.next = st.t + 0.5 + st.rm() * 0.8; jj.x = (st.rm() * 2 - 1) * 0.7; jj.y = (st.rm() * 2 - 1) * 0.7; }
      tgI = { x: pv.x + jj.x, y: pv.y + jj.y };
    } else st.dtg[i] = null;
    moveToward(d, tgI, spd, 38);
  }
  /* nobody runs through a set screen: the man on you goes around it */
  if (scr && scr.phase === 'set' && st.on !== scr.k && scr.hang < hangOf(st)) {
    var sm = st.off[scr.k], dm = st.def[st.on], sdx = dm.x - sm.x, sdy = dm.y - sm.y, sdd = Math.hypot(sdx, sdy);
    if (sdd > 0 && sdd < 2.6) { dm.x = sm.x + sdx / sdd * 2.6; dm.y = sm.y + sdy / sdd * 2.6; }
  }
  matesMove(st);
  /* (a planted man does not give: you come off him, he does not come off you) */
  if (st.set.run) { var bg = st.def[0], bx = you.x - bg.x, by = you.y - bg.y, bd = Math.hypot(bx, by) || 0.01; if (bd < PLANT.body && !bg.bite && !(st.gather && (st.gather.hit || st.gather.side))) { you.x = bg.x + bx / bd * PLANT.body; you.y = bg.y + by / bd * PLANT.body; var bi = (you.vx * bx + you.vy * by) / bd; if (bi < 0) { you.vx -= bx / bd * bi; you.vy -= by / bd * bi; } } }
  for (var a = 0; a < 5; a++) for (var c = 0; c < 5; c++) separate(st.off[a], st.def[c], 2.2);

  /* out of bounds is a turnover, when he was sent there. Carried to the line with
     nobody pushing him over it, he keeps a foot in */
  if (Math.abs(you.x) > W && sx * you.x < 0.35 * W) { you.x = clamp(you.x, -W, W); you.vx = 0; }
  if ((you.y < 0 && sy < 0.35) || (you.y > H && sy > -0.35)) { you.y = clamp(you.y, 0, H); you.vy = 0; }
  if (Math.abs(you.x) > W || you.y < 0 || you.y > H) { if (st.ball.at === 0) { finish(st, { kind: 'turnover', how: 'out', after: 'dribble' }); return st; } you.x = clamp(you.x, -W, W); you.y = clamp(you.y, 0, H); }

  /* THE REACH: the man on you shows his hand, and a third of a second later he
     goes for the ball. Off it, he is out of the play for a beat. */
  var on = st.def[st.on];
  if (on.reach > 0) {
    var was = on.reach; on.reach = Math.max(0, on.reach - DT);
    if (was > 0.1 && on.reach <= 0.1) {
      if (st.ball.at === 0 && !st.move && dist(on, you) < 3.6 && dist(on, RIM) < dist(you, RIM) + 0.5) {
        var gone = (you.vx * (you.x - on.x) + you.vy * (you.y - on.y)) > 6;
        if (r() < clamp(0.05 * (1 + st.dq) * (1 - (st.handle - 50) / 100) * (gone ? 0.45 : 1) * (st.backing ? 0.4 : st.role === 'big' ? 0.6 : 1) * (st.sprinting ? 1.3 : 1) * (st.tired ? 1.4 : 1), 0.01, 0.4)) { finish(st, { kind: 'turnover', how: 'stripped', by: on.k, after: 'dribble' }); return st; }
      }
      on.bite = Math.max(on.bite, 0.22);
    }
  } else if (st.t >= st.reachAt && !st.set.run && st.ball.at === 0 && !st.ball.fly && !st.move && !st.gather && !hold && on.bite === 0 && on.air === 0) {
    if (dist(on, you) < 4.3 && dist(on, RIM) < dist(you, RIM)) { on.reach = 0.42; st.reachAt = st.t + 1.3 + st.rm() * 1.5; st.events.push({ t: st.t, kind: 'reach' }); }
    else st.reachAt = st.t + 0.15;
  }
  /* and anybody else you dribble into can have it */
  if (st.ball.at === 0 && !st.ball.fly) {
    var d1 = null, dd = 99;
    for (var k = 0; k < 5; k++) if ((k !== st.on || st.set.run) && dist(st.def[k], you) < dd) { d1 = st.def[k]; dd = dist(d1, you); }
    /* only a man in front of you, between you and the rim, can reach it */
    if (dd < 2.4 && d1.bite === 0 && dist(d1, RIM) < dist(you, RIM)) {
      var away = (you.vx * (you.x - d1.x) + you.vy * (you.y - d1.y)) > 0;
      var rate = 0.07 * (1 + st.dq) * (1 - (st.handle - 50) / 100) * (away ? 0.5 : 1) * (st.role === 'big' && dist(you, RIM) < 16 ? 0.5 : 1) * (st.sprinting ? 1.3 : 1);
      if (r() < rate * DT) { finish(st, { kind: 'turnover', how: 'stripped', by: d1.k, after: 'dribble' }); return st; }
    }
  }

  /* a pass */
  if (input.pass && st.ball.at === 0 && !st.ball.fly && st.off[input.pass]) {
    var how = PASSES[input.how] ? input.how : 'chest', to = st.off[input.pass], lead = leadOf(st, input.pass, how), dur = lead.dur;
    /* thrown back over his shoulder on the run, it is as wild as a hurried one */
    var sp = Math.hypot(you.vx, you.vy), blind = (st.set.run || st.sprinting) && sp > 9 && (you.vx * (to.x - you.x) + you.vy * (to.y - you.y)) / sp / (dist(you, to) || 1) < -0.2, wild = clamp(st.hurry + (blind ? 0.7 : 0), 0, 1);
    var pick = null, pickT = 0, L = lanes(st, input.pass, how);
    for (var q = 0; q < L.length; q++) if (r() < L[q].p * (1 + wild)) { pick = L[q].k; pickT = dur * L[q].u; break; }
    /* and a wild one is anybody's: his man runs it down */
    if (pick == null && wild > 0.4 && dist(st.def[input.pass], to) < 7 && r() < 0.4 * wild) { pick = input.pass; pickT = dur * 0.92; }
    st.passOpen = openOf(st, to);
    st.ball = { at: null, fly: { from: 0, to: input.pass, t: 0, dur: dur, pick: pick, pickT: pickT, how: how, wild: wild, at: { x: lead.x, y: lead.y } } };
    st.passer = 0; st.gather = null; st.load = null;
    st.events.push({ t: st.t, kind: 'pass', to: input.pass, how: how });
    return st;
  }

  /* your shot: the release is the court's hold meter */
  if (input.shoot && st.ball.at === 0 && !st.ball.fly) {
    var rel = clamp(+input.shoot.rel || 0, -1, 1), z = zoneOf(you), op = openOf(st, you);
    /* let go inside nine feet on a gather, the last steps carry you to the rim */
    if ((st.gather || st.set.run) && dist(you, RIM) < 9.5) z = 'rim';
    var sh = { kind: 'shot', who: 0, zone: z, open: op, rel: rel, green: !!input.shoot.green, at: { x: you.x, y: you.y }, front: frontOf(st, you) };
    /* a big's shot from the post is a hook: it goes up over the man, not through him */
    /* a shot on the way to the rim is a finish: a layup, a dunk when nobody is
       in front and the legs are there, a floater when it goes up early */
    var toRimV = (you.vx * (RIM.x - you.x) + you.vy * (RIM.y - you.y)) / (dist(you, RIM) || 1);
    if (st.gather || (z === 'rim' && toRimV > 4)) { sh.drive = true; sh.fin = z !== 'rim' ? 'floater' : (st.finish >= 72 && !sh.front) ? 'dunk' : 'layup'; }
    /* THROUGH HIM: at the man in front, on the way up, with the stick at the rim */
    if (st.gather && st.gather.side) { sh.euro = true; if (sh.fin !== 'floater') sh.around = !!st.gather.past; }
    else if (st.gather && st.gather.hit && sh.fin !== 'floater') { sh.contact = true; sh.power = powerOf(st); }
    /* and the strong ones throw it down on him */
    if (sh.contact && sh.power > 0.55 && st.finish >= 78) sh.fin = 'dunk';
    sh.legs = st.load ? st.load.legs : st.stamina;
    st.gather = null;
    if (!sh.fin && st.role === 'big' && dist(you, RIM) < 14 && z !== 'rim') sh.hook = true;
    /* the shot off a move: a step back, a drop step, a fake (or in the middle of one) */
    var lm = st.move ? { id: st.move.id, as: st.move.as, bit: st.move.bit } : (st.lastMove && st.t - st.lastMove.at < 0.9 ? st.lastMove : null);
    if (lm) { sh.off = lm.as === 'spin' || lm.as === 'hesi' ? lm.as : lm.id; sh.bit = !!lm.bit; }
    finish(st, sh);
    return st;
  }

  /* asked for while it is still on its way counts when he has it */
  if (input.back && st.ball.at !== 0) st.asked = true; else if (st.ball.at === 0) st.asked = false;
  /* a teammate with the ball shoots: on the catch if he is open, at the rim if not */
  if (st.ball.at > 0 && st.catchAt != null) {
    var mt = st.off[st.ball.at], wait = st.t - st.catchAt, now = openOf(st, mt);
    /* open on the catch, he lets it go in a quarter second, and the closeout
       only half counts; covered, he puts it on the floor and goes at the rim */
    /* HE GIVES IT BACK: called for (Pass again), or by himself when he is covered
       and there is time to run something else. Once. */
    if (st.back < 1 && !st.set.run && wait > 0.12 && dist(mt, RIM) > 8 && !st.def.some(function(d){ return dist(d, you) < 2; }) && (st.asked || (st.catchOpen < 0 && now < 0 && wait > 0.55 && st.clock > 2))) {
      st.back++; st.ball = { at: null, fly: { from: st.ball.at, to: 0, t: 0, dur: dist(mt, you) / 40 + 0.12, pick: null, pickT: 0, how: 'chest', wild: 0 } };
      st.events.push({ t: st.t, kind: 'back', from: mt.k });
      return st;
    }
    var opn = st.catchOpen >= 0 ? 0.6 * st.catchOpen + 0.4 * now : now;
    opn = Math.max(-1, opn - 0.9 * (st.wild || 0));
    /* a cutter or a roller hit in stride at the rim: the pass that found him open still counts */
    if (dist(mt, RIM) < 6 && st.passOpen != null) opn = Math.max(opn, 0.5 * st.passOpen + 0.5 * now);
    /* a lob caught at the rim never comes down; a bounce to a man outside is picked up off his shoes */
    var oop = st.passHow === 'lob' && dist(mt, RIM) < 7.5;
    if (oop) opn = Math.min(1, Math.max(opn, 0.6 * st.passOpen + 0.4 * now) + 0.2);
    if ((wait > (st.passHow === 'bounce' && dist(mt, RIM) > 14 ? 0.4 : 0.25) && st.catchOpen >= 0) || wait > 1.6 || dist(mt, RIM) < 5 || oop) {
      var ms = { kind: 'shot', who: st.ball.at, zone: oop ? 'rim' : zoneOf(mt), open: opn, rel: 0, green: false, at: { x: mt.x, y: mt.y }, passOpen: st.passOpen, pass: st.passHow };
      if (oop) ms.oop = true;
      finish(st, ms);
      return st;
    }
  }

  if (st.clock <= 0) finish(st, { kind: 'clock', after: st.ball.at === 0 ? 'dribble' : 'pass' });
  return st;
}
/* YOUR FEET. He gets going at once and he cannot stop on a dime: turning back
   on yourself at a run costs a step, and a sprint turns wide. */
function drift(m, wx, wy, mag, vmax, spr){
  var v = Math.hypot(m.vx, m.vy), w = Math.hypot(wx, wy), dot = v > 1 && w > 1 ? (m.vx * wx + m.vy * wy) / v / w : 1;
  var acc = mag < 0.05 ? 60 : 78 * (1 - 0.35 * clamp(v / vmax, 0, 1)) * (dot < 0.2 ? 0.78 : 1) * (spr && dot < 0.8 ? 0.7 : 1);
  var dx = wx - m.vx, dy = wy - m.vy, d = Math.hypot(dx, dy), k = d > acc * DT ? acc * DT / d : 1;
  m.vx += dx * k; m.vy += dy * k; m.x += m.vx * DT; m.y += m.vy * DT;
}
/* THE MAN ON YOU, WORKED OUT EVERY TICK: his weight goes with you when you go
   across, back when you come at him; on the block he picks a shoulder. */
function readMan(st, d){
  var you = st.off[0], fr = frameOf(you), gap = dist(d, you), mine = st.ball.at === 0 && !st.ball.fly, near = gap < 7.5 && dist(d, RIM) < dist(you, RIM) + 1;
  var across = you.vx * fr.rx + you.vy * fr.ry, at = you.vx * fr.ux + you.vy * fr.uy, want = 0, heel = 0;
  if (mine && near && d.bite === 0 && !st.move && !st.set.run) {
    if (st.role === 'big') {
      if (st.t >= st.shadeAt) { st.shadeAt = st.t + 0.75 + st.rm() * 0.6; var q = st.rm(); st.shade = q < 0.38 ? -1 : q < 0.76 ? 1 : 0; }
      if (gap < 4.5) want = st.shade * 0.85;
    } else {
      want = Math.abs(across) > 6 ? clamp(across / 11, -1, 1) : 0;
      heel = Math.abs(across) < 7 ? clamp((at - 5) / 6, 0, 1) : 0;
      /* a man told to chase you over the top cheats to the screen before you use it */
      if (st.cover === 'chase' && st.screen && st.screen.phase === 'set' && !st.screen.used && !want) want = st.screen.side * 0.7;
    }
  }
  /* THE BIG IN THE LANE has to guess a side too. He cheats to one as you come, and to
     the way you are going when you go across: the other one is open */
  if (st.set.run && d === st.def[0] && mine && d.bite === 0 && !st.move && !st.gather && gap < PLANT.read && dist(d, RIM) < dist(you, RIM)) {
    if (!st.shade) st.shade = st.rm() < 0.5 ? -1 : 1;
    want = Math.abs(across) > 6 ? clamp(across / 9, -0.8, 0.8) : st.shade * 0.72;
  } else if (st.set.run && st.gather) want = d.lean;
  if (st.move) { d.lean *= 0.97; return; }
  d.lean += (want - d.lean) * Math.min(1, DT * (Math.abs(want) > Math.abs(d.lean) ? 6.5 : 4.5));
  d.heels += (heel - d.heels) * Math.min(1, DT * (heel > d.heels ? 5.5 : 4));
  st.pushT = st.backing && Math.abs(d.lean) < 0.5 ? st.pushT + DT : 0;
}
/* how long a screen holds the man on you: it depends on what they do with it */
function hangOf(st){ return st.cover === 'chase' ? 0.25 : st.cover === 'under' ? 0.12 : 0.6; }

/* THE DRIBBLE. A crossover is a hard step to a side; a hesitation moves nothing
   but him; a spin goes round the man on your chest. Cross with no side asked for
   reads the stick, as it always has: sideways is the crossover, into a man is the
   spin, at rest is the hesitation. Whether he buys it is what he was doing
   (readOf) and then the handle. Returns true when it ended the possession. */
function crossOf(st, id, sx, sy, mag, dir){
  var you = st.off[0], r = st.rng, f0 = nearestFront(st), dd = f0 ? dist(f0, you) : 99, near = dd < 5.5, fr = frameOf(you);
  var infront = f0 && dist(f0, RIM) < dist(you, RIM), S = stanceOf(st);
  var as = id !== 'cross' ? id : dir ? 'cross' : mag < 0.25 ? 'hesi' : (sy > 0.55 && Math.abs(sx) < 0.6 && infront && dd < 3.8) ? 'spin' : 'cross';
  var side = dir || (Math.abs(sx) > 0.2 ? (sx > 0 ? 1 : -1) : S.id === 'lean' ? -S.dir : -st.hand);
  if (f0 !== st.def[st.on]) S = { id: near ? 'set' : 'off', dir: 0, q: 0.5 };
  var read = S.id === 'beat' || S.id === 'off' ? 'even' : readOf(as, side, S), bit = !!(near && f0.bite === 0 && r() < biteP(st, read, st.handle)), ev = { t: st.t, kind: 'cross', as: as, bit: bit, read: near ? read : 'none', on: S.id };
  st.cool.cross = 0.85; st.cool[as] = 0.85;
  spend(st, read);
  if (near && breaks(st, f0, S, read, bit, st.handle)) ev.broke = true;
  st.events.push(ev);
  if (as === 'spin') {
    var dur = 0.3, sq = read === 'wrong' ? 0.35 : 1, bx = f0 && near ? f0 : { x: you.x + fr.ux * 2.4, y: you.y + fr.uy * 2.4 };
    var tx = bx.x + fr.rx * side * 2.8 + fr.ux * 1.2, ty = bx.y + fr.ry * side * 2.8 + fr.uy * 1.2;
    if (bit) f0.bite = Math.max(f0.bite, 0.6);
    st.move = { id: 'cross', as: as, t: 0, dur: dur, vx: (tx - you.x) / dur * sq, vy: (ty - you.y) / dur * sq, bit: bit, side: side };
  } else if (as === 'hesi') {
    if (bit) { f0.bite = Math.max(f0.bite, 0.55); f0.vx *= 0.2; f0.vy *= 0.2; }
    else if (near && read === 'wrong') f0.lean *= 0.3;
    st.move = { id: 'cross', as: as, t: 0, dur: 0.18, vx: you.vx * 0.25, vy: you.vy * 0.25, bit: bit, side: 0 };
  } else {
    /* he leans the way you were going, and you are gone the other way */
    if (bit) { f0.bite = Math.max(f0.bite, st.set.run ? 1 : 0.6); f0.x -= fr.rx * side * 1.2; f0.y -= fr.ry * side * 1.2; }
    st.move = { id: 'cross', as: as, t: 0, dur: 0.16, vx: fr.rx * side * 15 + fr.ux * 2, vy: fr.ry * side * 15 + fr.uy * 2, bit: bit, side: side };
    st.hand = side;
  }
  /* the ball in front of a man whose hand is already out */
  if (!bit && dd < 3.4 && r() < (read === 'wrong' && S.id === 'reach' ? 0.24 : as === 'spin' ? 0.07 : dd < 2.6 ? 0.05 : 0) * clamp(1.4 - (st.handle - 40) / 70, 0.5, 1.4)) { finish(st, { kind: 'turnover', how: 'stripped', by: f0.k, after: 'dribble' }); return true; }
  return false;
}
/* how much of a hit he can take and still finish, 0 to 1 */
function powerOf(st){ return clamp(((st.finish + st.strength) / 2 - 55) / 40, 0, 1); }
/* AROUND THE MAN AT THE RIM: one long step to a side, on the way up */
function euroOf(st, side){
  var f = nearestFront(st), you = st.off[0], infront = f && dist(f, you) < 6 && dist(f, RIM) < dist(you, RIM), lean = f && f === st.def[st.on] ? f.lean : 0;
  var past = !!(infront && st.rng() < clamp(0.42 + (st.finish - 60) * 0.0065 - side * lean * 0.5 - st.dq * 0.15 - (st.set.run ? 0.4 : 0), 0.08, 0.92));
  /* (there is nobody behind the big on a break: past him is past him) */
  if (past) f.bite = Math.max(f.bite, st.set.run ? 1 : 0.5);
  st.gather.past = past;
  st.events.push({ t: st.t, kind: 'euro', side: side, bit: past, on: infront ? 'him' : 'nobody' });
}
/* WHERE A PASS IS GOING: to where he will be when it gets there */
function leadOf(st, k, how){
  var y = st.off[0], o = st.off[k], T = PASSES[how] || PASSES.chest, x = o.x, z = o.y, dur = 0;
  for (var i = 0; i < 2; i++) { dur = Math.hypot(x - y.x, z - y.y) / T.v + T.add; x = clamp(o.x + (o.vx || 0) * dur * 0.85, -24, 24); z = clamp(o.y + (o.vy || 0) * dur * 0.85, 1.5, 46); }
  return { x: x, y: z, dur: dur };
}

/* THE OTHER FOUR. Nobody stands and watches. st.home is where each teammate
   wants to be, and it moves with the play:
     the screen: the screener comes to the man on you, sets it, and rolls
     the drive: the strong side wing drifts to the corner, the weak side fills behind
     the post: a man cuts through the lane when a big holds it on the block
     the window: a man whose passing lane is covered slides along the arc into one that is not
   A man who has the ball and is covered still goes at the rim. */
function slotFree(st, j, slot){
  for (var k = 1; k < 5; k++) if (k !== j && dist(st.home[k - 1], slot) < 8) return false;
  return true;
}
function matesMove(st){
  var you = st.off[0], mine = st.ball.at === 0 && !st.ball.fly, sc = st.screen, S = st.set, dR = dist(you, RIM), j, o, h;
  if (!S.run && mine) {
    if (sc) {
      var s = st.off[sc.k], dOn = st.def[st.on];
      sc.t += DT;
      if (sc.phase === 'come' && sc.wait > 0) { sc.wait -= DT; sc.t = 0; if (dR < 15) sc.phase = 'roll'; }
      else if (sc.phase === 'come') {
        /* beside the man on you, square to your path to the rim, on his side */
        var ux = RIM.x - you.x, uy = RIM.y - you.y, un = Math.hypot(ux, uy) || 1, px = -uy / un, py = ux / un;
        if (px * sc.side < 0) { px = -px; py = -py; }
        st.home[sc.k - 1] = { x: dOn.x + px * 2.7, y: dOn.y + py * 2.7 };
        if (dist(s, st.home[sc.k - 1]) < 1.3) { sc.phase = 'set'; sc.at = st.t; sc.pos = { x: s.x, y: s.y }; st.home[sc.k - 1] = sc.pos; st.events.push({ t: st.t, kind: 'screen', side: sc.side }); }
        else if (dR < 15 || sc.t > 4) sc.phase = 'roll';
      } else if (sc.phase === 'set') {
        if (dist(you, s) < 5 && !sc.used) { sc.used = true; st.events.push({ t: st.t, kind: 'cover', as: st.cover }); }
        if (sc.used && st.cover === 'switch' && st.on === 0) { st.on = sc.k; st.events.push({ t: st.t, kind: 'switch' }); }
        if ((sc.used && (dist(you, s) > 5 || st.t - sc.at > 1.2)) || st.t - sc.at > 2.4) sc.phase = 'roll';
      }
      if (sc.phase === 'roll' && !sc.rolled) { sc.rolled = true; st.home[sc.k - 1] = { x: (you.x >= 0 ? -1 : 1) * 3.5, y: 7.5 }; st.events.push({ t: st.t, kind: 'roll' }); }
    }
    /* DENIED, HE GOES BEHIND HIM. His man jumps into the lane to the ball; a beat
       later he plants and cuts to the rim, and a lob or a bounce finds him. */
    var dn = st.deny;
    if (dn && !dn.done) {
      if (!dn.k && st.t >= dn.at) {
        for (j = 1; j < 5; j++) if (!(sc && j === sc.k) && j !== st.cutter && dist(st.home[j - 1], RIM) > 17 && dist(st.home[j - 1], you) > 14 && (!dn.k || Math.abs(st.home[j - 1].x) > Math.abs(st.home[dn.k - 1].x))) dn.k = j;
        if (dn.k) { dn.from = st.home[dn.k - 1]; st.events.push({ t: st.t, kind: 'deny', who: dn.k }); } else dn.done = true;
      } else if (dn.k) {
        dn.t += DT;
        if (dn.t >= 0.65 && !dn.cut) { dn.cut = true; st.cutter = dn.k; st.home[dn.k - 1] = { x: (dn.from.x >= 0 ? 1 : -1) * 3.5, y: 7 }; st.events.push({ t: st.t, kind: 'cut', who: dn.k, back: true }); }
        /* nobody found him: he clears out to the corner */
        else if (dn.cut && dn.t > 2.5) { var cs = dn.from.x >= 0 ? 1 : -1, c1 = { x: cs * 22, y: 5 }; dn.done = true; st.cutter = 0; st.swapped = true; st.home[dn.k - 1] = slotFree(st, dn.k, c1) ? c1 : dn.from; }
      }
    }
    if (!st.drove && st.t > 0.4 && dR < 16 && st.role !== 'big') {
      st.drove = true;
      var side = you.x >= 0 ? 1 : -1;
      for (j = 1; j < 5; j++) {
        h = st.home[j - 1];
        if ((sc && j === sc.k) || j === st.cutter || dist(h, RIM) < 14 || h.y < 12) continue;
        var slot = h.x * side > 4 ? { x: side * 22, y: 5 } : h.x * side < -4 ? { x: -side * 5, y: 27 } : null;
        if (slot && slotFree(st, j, slot)) st.home[j - 1] = slot;
      }
      st.events.push({ t: st.t, kind: 'space' });
    }
    if (st.role === 'big' && !st.cutter && st.t > 1.2 && dR < 16) {
      var top = 1, ty = -1;
      for (j = 1; j < 5; j++) if (st.home[j - 1].y > ty) { ty = st.home[j - 1].y; top = j; }
      st.cutter = top;
      st.home[top - 1] = { x: (you.x >= 0 ? -1 : 1) * 4.5, y: 7.5 };
      /* and the wing on your side lifts to the top behind him */
      for (j = 1; j < 5; j++) { h = st.home[j - 1]; if (j !== top && h.y > 16 && h.x * you.x > 0) { st.home[j - 1] = { x: you.x >= 0 ? 6 : -6, y: 27 }; break; } }
      st.events.push({ t: st.t, kind: 'cut', who: top });
    }
    if (st.tick % 8 === 0 && st.t > 0.6) for (j = 1; j < 5; j++) {
      h = st.home[j - 1]; o = st.off[j];
      if ((sc && j === sc.k) || j === st.cutter || st.slid[j - 1] >= 2 || dist(h, RIM) < 16 || dist(o, h) > 6) continue;
      var s0 = laneSafe(st, j);
      if (s0 > 0.8) continue;
      var ox = o.x, oy = o.y, bestH = null, bs = s0 + 0.12;
      for (var sg = -1; sg <= 1; sg += 2) {
        var ang = 0.24 * sg, cx = RIM.x + (h.x - RIM.x) * Math.cos(ang) - (h.y - RIM.y) * Math.sin(ang), cy = RIM.y + (h.x - RIM.x) * Math.sin(ang) + (h.y - RIM.y) * Math.cos(ang);
        cx = clamp(cx, -23, 23); cy = clamp(cy, 3, 44);
        o.x = cx; o.y = cy;
        var v = laneSafe(st, j);
        if (v > bs && slotFree(st, j, { x: cx, y: cy })) { bs = v; bestH = { x: cx, y: cy }; }
      }
      o.x = ox; o.y = oy;
      if (bestH) { st.home[j - 1] = bestH; st.slid[j - 1]++; }
    }
  }
  /* the weak side trades places: the wing sinks to the corner and the corner lifts */
  if (!S.run && mine && !st.swapped && st.t > st.swapAt) {
    /* (the far side first; the near side if you are not over there) */
    var ws = you.x >= 0 ? -1 : 1, wing = 0, corner = 0;
    for (var tryS = 0; tryS < 2 && !(wing && corner); tryS++) {
      if (tryS) { ws = -ws; if (you.x * ws > 6) break; }
      wing = 0; corner = 0;
      for (j = 1; j < 5; j++) {
        h = st.home[j - 1];
        if ((sc && j === sc.k) || j === st.cutter) continue;
        if (h.x * ws <= 8) continue;
        if (!wing) wing = j; else corner = j;
      }
      /* the higher man is the wing, and they have to be two different spots */
      if (wing && corner) {
        if (st.home[corner - 1].y > st.home[wing - 1].y) { var sw2 = wing; wing = corner; corner = sw2; }
        if (st.home[wing - 1].y - st.home[corner - 1].y < 5) { wing = 0; corner = 0; }
      }
    }
    if (wing && corner) { var hw = st.home[wing - 1]; st.home[wing - 1] = st.home[corner - 1]; st.home[corner - 1] = hw; st.swapped = true; st.events.push({ t: st.t, kind: 'exchange' }); }
  }
  for (j = 1; j < 5; j++) {
    o = st.off[j]; h = st.home[j - 1];
    if (sc && j === sc.k && sc.phase === 'set' && mine) { o.vx = 0; o.vy = 0; continue; }
    var tgt = { x: h.x, y: S.run ? Math.max(14, h.y - st.t * 8) : h.y }, jog = false;
    /* the two wings run with you, and all the way: hold the big and one of them is behind him */
    if (S.run && j < 3) { tgt.y = Math.max(RIM.y + 2, h.y - st.t * 14); tgt.x = (h.x < 0 ? -1 : 1) * (6 + 8 * clamp((o.y - 10) / 14, 0, 1)); }
    if (!S.run && !(sc && j === sc.k && sc.phase === 'come')) {
      /* working to get open: a step in and a pop back out, a shuffle along the arc */
      var mo = st.mo[j - 1], out = dist(h, RIM) > 14;
      if (st.t >= mo.next && !(st.ball.fly && st.ball.fly.to === j)) {
        mo.ph = 1 - mo.ph; mo.next = st.t + 0.6 + st.rm() * 0.9;
        var hx = RIM.x - h.x, hy = RIM.y - h.y, hn = Math.hypot(hx, hy) || 1, ain = out ? (mo.ph ? 2.5 + st.rm() * 1.5 : -0.5) : 0, bs2 = (st.rm() * 2 - 1) * (out ? 2 : 1.6);
        hx /= hn; hy /= hn;
        mo.ox = hx * ain - hy * bs2; mo.oy = hy * ain + hx * bs2;
      }
      jog = dist(o, h) < 5;
      tgt.x += mo.ox; tgt.y += mo.oy;
      /* and room for you when you dribble at him */
      var dy2 = dist(you, tgt);
      if (mine && dy2 < 12 && dy2 > 0.1 && j !== st.cutter && !(sc && j === sc.k)) { tgt.x += (tgt.x - you.x) / dy2 * (12 - dy2) * 0.7; tgt.y += (tgt.y - you.y) / dy2 * (12 - dy2) * 0.7; }
      tgt.x = clamp(tgt.x, -23.5, 23.5); tgt.y = clamp(tgt.y, 2, 45);
    }
    /* a pass in the air is led to a spot, and he goes and gets it */
    if (st.ball.fly && st.ball.fly.to === j && st.ball.fly.at) { moveToward(o, st.ball.fly.at, 16, 60); continue; }
    if (st.ball.at === j && st.catchAt != null && st.t - st.catchAt > 0.45 && openOf(st, o) < 0) { tgt = { x: o.x * 0.7, y: Math.max(6, o.y - 8) }; jog = false; }
    moveToward(o, tgt, st.deny && j === st.deny.k && st.deny.cut && !st.deny.done ? 16 : (sc && j === sc.k) || j === st.cutter || S.run && j < 3 ? 14 : jog ? 7 : 12, 35);
  }
}

/* A MOVE: a step back, a drop step or a fake. Each one is a short committed
   path and a read by the man on you: he bites or he does not, as what he was
   doing (readOf) and the ratings say. Returns true when the move ended it. */
function moveOf(st, id, sx, dir){
  var you = st.off[0], r = st.rng, d0 = nearestFront(st), near = d0 && dist(d0, you) < 5, fr = frameOf(you), S = stanceOf(st);
  if (d0 !== st.def[st.on]) S = { id: near ? 'set' : 'off', dir: 0, q: 0.5 };
  var read = S.id === 'beat' || S.id === 'off' ? 'even' : 'x', ev = { t: st.t, kind: id, bit: false, on: S.id };
  if (id === 'stepback') {
    if (read === 'x') read = readOf(id, 0, S);
    /* back away from him: off his chest and away from the rim */
    var from = d0 && dist(d0, you) < 7 ? d0 : RIM, ax = you.x - from.x, ay = you.y - from.y, n = Math.hypot(ax, ay) || 1;
    ev.bit = !!(near && d0.bite === 0 && r() < biteP(st, read, st.handle + 6));
    if (ev.bit) { d0.bite = Math.max(d0.bite, read === 'right' ? 0.65 : 0.4); if (breaks(st, d0, S, read, true, st.handle)) ev.broke = true; }
    /* he was coming at the ball: he comes with you */
    else if (near && read === 'wrong') { d0.vx += ax / n * 12; d0.vy += ay / n * 12; }
    st.move = { id: id, t: 0, dur: 0.3, vx: ax / n * 14, vy: ay / n * 14, bit: ev.bit };
    st.cool.stepback = 1.2;
  } else if (id === 'drop') {
    /* around him to a side, sealing him on your back: the one you ask for, then the
       stick's, then the shoulder he is not on, then the baseline */
    var side = dir || (Math.abs(sx) > 0.2 ? (sx > 0 ? 1 : -1) : S.id === 'lean' ? -S.dir : you.x >= 0 ? 1 : -1), tx, ty;
    if (read === 'x') read = readOf(id, side, S);
    if (d0 && near) { tx = d0.x + fr.rx * side * 2.7 + fr.ux * 1.8; ty = d0.y + fr.ry * side * 2.7 + fr.uy * 1.8; }
    else { tx = you.x + (RIM.x - you.x) * 0.3 + fr.rx * side * 1.5; ty = you.y + (RIM.y - you.y) * 0.3 + fr.ry * side * 1.5; }
    var dx = tx - you.x, dy = ty - you.y, dur = 0.36;
    ev.bit = !!(near && d0.bite === 0 && r() < biteP(st, read, st.finish));
    if (ev.bit) { d0.bite = Math.max(d0.bite, 0.6); if (breaks(st, d0, S, read, true, st.finish)) ev.broke = true; }
    /* into the shoulder he is sitting on is into his chest */
    else if (near && r() < (read === 'wrong' ? 0.26 : 0.08)) { ev.read = read; st.events.push(ev); finish(st, { kind: 'turnover', how: 'charge', by: d0.k, after: 'dribble' }); return true; }
    st.move = { id: id, t: 0, dur: dur, vx: dx / dur, vy: dy / dur, bit: ev.bit, side: side };
    st.cool.drop = 1.2;
  } else if (id === 'fake') {
    if (read === 'x') read = readOf(id, 0, S);
    /* the ball goes up and comes down: anyone close who leaves his feet is out of
       it. A man who has bought one thinks twice about the next. */
    for (var i = 0; i < 5; i++) { var d = st.def[i]; if (dist(d, you) < 5 && d.air === 0 && r() < biteP(st, d === d0 ? read : 'even', st.iq) * (d === d0 ? 1 : 0.7) * (d.wise ? 0.45 : 1)) { d.air = 0.75; ev.bit = true; } if (dist(d, you) < 5) d.wise = 1; }
    st.move = { id: id, t: 0, dur: 0.32, vx: 0, vy: 0, bit: ev.bit };
    st.cool.fake = 0.9;
  }
  ev.read = near ? read : 'none';
  spend(st, read);
  st.events.push(ev);
  return false;
}
/* HOW OPEN HE WILL BE when it gets there. A man standing free now is not free
   by the time a long pass lands: his man sees it go up. This is the one a pass
   is worth reading (the court's green marks and the bots both do). */
function passLook(st, k, how){
  var L = leadOf(st, k, how), T = Math.max(0, L.dur + 0.1), best = 1e9, rim = Math.hypot(L.x - RIM.x, L.y - RIM.y);
  for (var i = 0; i < 5; i++) {
    var d = st.def[i], gone = Math.max(d.bite, d.air), dd = Math.hypot(d.x - L.x, d.y - L.y), near = Math.max(Math.min(dd, 3), dd - 11 * Math.max(0, T - gone));
    best = Math.min(best, near * (dist(d, RIM) < rim ? 1 : 1.6) + (how === 'lob' && rim < 8 ? 1 : 0));
  }
  return clamp((best - 3) / 4, 0, 1) * 2 - 1;
}
/* THE SHOT METER, right now: how much wider or tighter than his rating the green
   is. court.js turns `rate` into a window and judges where the fill stopped;
   `k` is what this shot does to it. Each part is on the screen: how open he is
   (it closes as a man gets out to him), his legs, his feet, how deep. A page
   with its own play (a driver) gets the plain window. */
function meterOf(st){
  var you = st.off[0], rt = st.spec.you.rt || {}, z = !st.driver && st.set.run && dist(you, RIM) < 9.5 ? 'rim' : zoneOf(you);
  var rate = z === 'rim' ? ((rt.fin || 60) + (rt.ath || 60)) / 2 : z === 'mid' ? ((rt.sho || 60) + (rt.iq || 60)) / 2 : (rt.sho || 60);
  if (st.driver || st.side === 'def') return { rate: rate, k: 1, zone: z, open: 1, legs: 1, feet: 1, deep: 1, hurry: 1 };
  var op = openOf(st, you), L = st.load || { sp: Math.hypot(you.vx, you.vy), legs: st.stamina, tired: st.tired }, lm = st.lastMove, d = dist(you, RIM), rim = !!st.gather || z === 'rim';
  var m = { rate: rate, zone: z,
    open: 0.86 + 0.3 * (op + 1),
    legs: L.tired ? 0.6 : 0.68 + 0.32 * clamp(L.legs / 0.55, 0, 1),
    /* a jumper wants his feet under him: a step back that worked has them, a pull up at a run has not */
    feet: rim ? 1.12 : lm && lm.bit && lm.id === 'stepback' && st.t - lm.at < 0.9 ? 1 : 1 - 0.22 * clamp((L.sp - 6) / 9, 0, 1),
    hurry: 1 - 0.3 * st.hurry,
    deep: z === 'three' ? clamp(1.04 - (d - 23.75) * 0.045, 0.6, 1.04) : 1 };
  if (st.backing || st.role === 'big' && d < 14) m.feet = 1.08;
  m.k = m.open * m.legs * m.feet * m.deep * m.hurry;
  return m;
}
/* The man in front of you: the nearest defender between you and the rim (or the nearest at all). */
function nearestFront(st){
  var you = st.off[0], best = null, bd = 1e9, any = null, ad = 1e9;
  for (var i = 0; i < 5; i++) {
    var d = st.def[i], dd = dist(d, you);
    if (dd < ad) { ad = dd; any = d; }
    if (dd < bd && dist(d, RIM) < dist(you, RIM)) { bd = dd; best = d; }
  }
  return best || any;
}
/* WHO A PASS GOES TO: the teammate the stick points at; with the stick at
   rest, the most open man with a safe lane. The court and the bots share it. */
function passTarget(st, stick){
  var you = st.off[0], sx = stick ? +stick[0] || 0 : 0, sy = stick ? +stick[1] || 0 : 0, best = 1, bv = -1e9;
  var aim = Math.hypot(sx, sy) > 0.3;
  for (var j = 1; j < 5; j++) {
    var o = st.off[j], v;
    if (aim) { var dx = o.x - you.x, dy = you.y - o.y, n = Math.hypot(dx, dy) || 1; v = (dx * sx + dy * sy) / n / Math.hypot(sx, sy); }
    else v = st.driver ? openOf(st, o) * laneSafe(st, j) : (passLook(st, j) + 1.05) * laneSafe(st, j);
    if (v > bv) { bv = v; best = j; }
  }
  return best;
}

/* THE PASSING LANE to a teammate: every defender who could jump it, with the
   chance he does. A defender sitting in the lane can; one a step off it
   cannot; the receiver's own man, playing behind him, rarely gets there. The
   court can draw this (a lane that is not safe), and the bots read it. */
function lanes(st, toK, how){
  var T = PASSES[how] || PASSES.chest, from = st.off[0], tm = st.off[toK], to = st.driver ? tm : leadOf(st, toK, how), len = Math.hypot(from.x - to.x, from.y - to.y), out = [], lob = how === 'lob';
  for (var q = 0; q < 5; q++) {
    var dq = st.def[q], u = clamp(((dq.x - from.x) * (to.x - from.x) + (dq.y - from.y) * (to.y - from.y)) / (len * len || 1), 0, 1);
    if (dq.bite > 0 || dq.air > 0) continue;
    var px = from.x + (to.x - from.x) * u, py = from.y + (to.y - from.y) * u, off = Math.hypot(dq.x - px, dq.y - py);
    /* over the top only the men under the end of it matter, and his own man only
       if he is between him and the rim */
    if (lob ? off < T.rad && u > 0.72 : off < T.rad && u > 0.15 && u < 0.92) out.push({ k: q, u: Math.min(u, 0.94), p: T.p * (1 - off / T.rad) * (1 + st.dq) * (q === toK && !lob && !st.set.run ? 0.4 : lob && dist(dq, RIM) > dist(tm, RIM) + 0.5 ? 0.3 : 1) });
  }
  return out;
}
/* How safe a pass is, 0 (it will be picked) to 1 (nobody can get to it). */
function laneSafe(st, toK, how){ var p = 1; lanes(st, toK, how).forEach(function(l){ p *= 1 - l.p; }); return p; }
/* Is a defender in front of him at the rim (for the poster: going at the big)? */
function frontOf(st, m){
  for (var i = 0; i < 5; i++) { var d = st.def[i]; if (!d.air && !(d.bite > 0 && (st.set.run || st.gather && st.gather.past)) && dist(d, m) < 4.5 && dist(d, RIM) < dist(m, RIM)) return true; }
  return false;
}

/* WHAT HAPPENED, AS THE CARD'S ANSWER. Returns { i, extra } for C.choose.
   Your shot's touch is the release and how open you were; a teammate's is
   how open the man you found was. A ball that never got to a shot is lost.
   A shot also says what it was worth (extra.pts, off PTS), so the card's
   words say the number the court played: a pull-up three is never "two". A
   lost ball says how it was lost (extra.how), for the same reason. */
var PTS = { three: 3, mid: 2, rim: 2 };
function answerOf(card, st){
  if (st.side === 'def') return answerDef(card, st);
  var e = st.end, kind = st.kind;
  if (!e) return null;
  /* How much the man on you counts. Going at the big on a poster IS the play,
     and the post is a shot through contact, so those lean on the release. */
  var wOpen = kind === 'poster' && e.front ? 0 : kind === 'post' ? 0.25 : 0.4;
  /* a hook goes up over the man: a contest counts half */
  var op = e.hook && e.open < 0 ? e.open * 0.5 : e.open;
  /* going at the rim with a head of steam, the men chasing count for less;
     a floater goes up over the man in front, and is the harder shot for it */
  if (e.who === 0 && (e.fin === 'layup' || e.fin === 'dunk')) op = Math.min(1, op + 0.15);
  /* through him: a strong man takes the contest off the shot, a slight one bounces
     off it. Around him, if he bought it, there is nobody left to contest. */
  if (e.contact) op = op + (0.45 - op) * 0.8 * e.power - 0.15 * (1 - e.power);
  if (e.around) op = Math.max(op, 0.35);
  if (e.fin === 'floater' && op < 0) op *= 0.7;
  var shotT = function(){ return clamp((1 - wOpen) * e.rel + wOpen * op, -1, 1); };
  var mateT = function(){ return clamp(0.9 * e.open, -1, 1); };
  var green = e.kind === 'shot' && e.who === 0 && e.green && e.rel >= 1 && op > -0.3;
  var lost = e.kind === 'turnover' || e.kind === 'clock';
  var passed = (e.kind === 'shot' && e.who > 0) || (lost && e.after === 'pass');
  var i;
  if (kind === 'clutch') i = passed ? 3 : e.kind === 'shot' ? { three: 0, rim: 1, mid: 2 }[e.zone] : 0;
  else if (kind === 'poster') i = (!passed && e.kind === 'shot' && e.zone === 'rim' && e.front) ? 0 : (!passed && lost ? 0 : 1);
  else i = passed ? 1 : 0;
  var touch = lost ? -1 : e.who > 0 ? mateT() : shotT();
  /* a runout is for the rim: pulling up from out there is a bad shot whatever the release */
  if (kind === 'poster' && e.kind === 'shot' && e.zone !== 'rim') touch = clamp(touch - (e.zone === 'three' ? 1.2 : 0.8), -1, 1);
  /* the planted big still in front of you has the shot in his hands: strength takes it
     back, and a long step to the side he was on gives him all of it */
  if (kind === 'poster' && e.who === 0 && e.front && e.zone === 'rim') touch = clamp(touch - (e.contact ? 0.4 - 0.5 * e.power : e.euro ? 0.55 : 0.4), -1, 1);
  /* a step back buys space and costs balance: the jumper off it is a harder one */
  if (e.kind === 'shot' && e.who === 0 && e.off === 'stepback') touch = clamp(touch - (e.bit ? 0.05 : 0.15), -1, 1);
  if (e.kind === 'shot' && e.who === 0 && e.fin === 'floater') touch = clamp(touch - 0.1, -1, 1);
  var extra = { touch: green ? 1 : touch };
  if (green) extra.green = true;
  if (lost) { extra.lost = true; extra.how = e.kind === 'clock' ? 'clock' : e.how; }
  if (e.kind === 'shot' && PTS[e.zone]) extra.pts = PTS[e.zone];
  return { i: i, extra: extra, end: e };
}


/* ── DEFENSE (Phase 3, the owner's word 2026-12-21: "build Phase 3 defense
   now") ───────────────────────────────────────────────────────────────────
   The same floor with you on the other side of the ball. You are st.def[0];
   their five are st.off and the sim plays them. Three moments:

     stop   Up one, last possession, their best scorer isolated on you. Stay
            in front of him with the stick, get a hand up as he lets it go
            (Contest: a jump, and when you leave your feet is the timing),
            poke at the ball (Steal: a gamble), or call the Double.
     steal  Their swing pass, the one from the film. Your man is on the wing.
            The ballhandler may fake it first. Jump the real one (Steal) and
            how fast you read it and how near the lane you were is the touch.
            Jump a fake and he goes backdoor. Never jump and you stay in
            your stance and guard the catch.
     block  A runout, and you are four steps behind. Sprint, take the angle,
            and leave your feet as he goes up (Contest).

   HE READS YOU TOO (the owner's call, 2026-12-24). Your weight is st.lean, the
   same as his is on offense: chase his first step at a run and he crosses you
   back the other way, and your feet are stuck for a beat (`shook`). He shows a
   move before he makes it (ai.tell), so there is something to sit on.
   A STEAL IS A BET. The ball is there to be had while it changes hands
   (ai.exposed), and hardly otherwise. Miss, and he is past you.
   A STOP ENDS WITH THE BALL. His jumper goes up, and for half a second
   (st.board) the same button is Box out: find a body, and the miss is yours.

   ROUND TWO (2026-12-26), a read on every card:
   THE SCREEN ON YOU (st.pick, about half the stops). Their big comes up and
   sets it beside you. What the man with the ball wants (st.pick.wants) is in how he
   carries it (possession-ui.js, carryOf), never in words before you go, and
   where your feet go is the answer: in front of the screen is over it, behind
   it is under it, and standing on it is a switch, so the big who set it is
   yours now. Each has a right night and a price (pickPlay).
   THE PASSER'S FEET (st.swing). A fake is all arms. A real one starts with a
   step (st.swing.step), so there is something to go on. He may throw it over
   you when you crowd the lane, and that one is caught late, as it comes down.
   Lean too far into the lane and he sees you, and says so before it costs you.
   WHAT THE RUNNER DOES WITH YOU BEHIND HIM (st.ai.fin). He looks back, and
   then he goes to the side you are not on, or stops short and shows you the
   ball. Both show before he does them.

   IT DECIDES NOTHING THE ENGINE DECIDES, the same as on offense. The sim
   ends at the decisive instant (his release, your jump at the pass) and says
   how well you did it as a touch. The engine rolls whether the shot missed,
   the pass was picked, the layup was pinned. Only two things are certain: a
   foul and a bite on a fake are lost. answerOf() maps what you did to the
   card's own two answers (guard him or send the double, jump it or stay in
   your stance, chase him or let it go). */
var DKINDS = { stop: { clock: 8 }, steal: { clock: 6 }, block: { clock: 5 } };
var DMOVES = {
  stop: [{ id: 'double', label: 'Double' }, { id: 'burst', label: 'Sprint' }],
  steal: [{ id: 'burst', label: 'Sprint' }],
  block: [{ id: 'burst', label: 'Sprint' }],
};
function startDef(spec){
  var K = DKINDS[spec.kind], rt = spec.you.rt, r = rngOf(spec.seed), side = r() < 0.5 ? -1 : 1, i;
  var st = {
    spec: spec, kind: spec.kind, side: 'def', role: roleOf(spec), set: { run: spec.kind === 'block' }, rng: r, rm: rngOf(spec.seed + ':motion'),
    t: 0, clock: K.clock, tick: 0, off: [], def: [], ball: { at: 0, fly: null }, end: null, events: [], hist: [],
    cool: { burst: 0, steal: 0, contest: 0, double: 0 }, burst: 0, stamina: 1, tired: false, sprinting: false,
    /* how you move on defense: the slide is your legs and your defense */
    vmax: 12.4 + ((rt.ath || 60) - 60) * 0.11 + ((rt.def || 60) - 60) * 0.04, dR: ((rt.def || 60) + (rt.ath || 60)) / 2, iq: rt.iq || 60,
    dq: clamp((spec.opp - 75) / 20, -0.5, 0.5),
    /* in the air (jump, jumpAt), lunging (froze), what you did (jumped, doubled, pokes) */
    jump: 0, jumpAt: null, froze: 0, lean: 0, board: null, boxed: 0, shook: 0, jumped: false, doubled: false, pokes: 0,
    /* who guards whom (defender index to man index), the man with the ball's plan, his shot in progress */
    gd: [0, 1, 2, 3, 4], ai: null, shot: null, sideX: side,
    home: [], dtg: [null, null, null, null, null], mo: [0, 1, 2, 3, 4].map(function(k){ return { next: 0.2 + k * 0.21, x: 0, y: 0 }; }),
  };
  var spots;
  if (spec.kind === 'stop') spots = [[side * 13, 27], [-side * 6, 31], [-side * 19, 21], [-side * 22, 5], [-side * 7, 9]];
  else if (spec.kind === 'steal') { spots = [[-side * 3, 31], [side * 18, 22], [-side * 19, 20], [-side * 22, 5], [side * 6, 9]]; st.gd = [1, 0, 2, 3, 4]; }
  else { var x0 = (r() - 0.5) * 10; spots = [[x0, 42.5], [x0 - 12, 46], [x0 + 13, 46.5], [-18, 46.5], [18, 46.8]]; }
  for (i = 0; i < 5; i++) { st.off.push(man(spots[i][0], spots[i][1], 'off', i)); st.home.push({ x: spots[i][0], y: spots[i][1] }); }
  for (i = 0; i < 5; i++) {
    var o = st.off[st.gd[i]], g;
    if (spec.kind === 'block') g = i === 0 ? { x: o.x + side * 6.5, y: Math.min(H - 0.3, o.y + 4) } : { x: st.off[i].x * 0.85, y: H - 0.5 };
    else g = guardSpot(o, i === 0 ? (spec.kind === 'steal' ? 5 : 3.5) : 5);
    st.def.push(man(g.x, g.y, 'def', i));
  }
  /* (each card's own new business is drawn from its own stream, so a stop with no
     screen in it is the stop it always was) */
  var rq = st.rq = rngOf(spec.seed + ':read');
  if (spec.kind === 'stop' && (spec.pick == null ? rq() < PICK_ODDS : spec.pick)) st.pick = { k: 4, side: rq() < 0.75 ? (side > 0 ? 1 : -1) : (side > 0 ? -1 : 1), phase: 'wait', at: 0.2 + rq() * 0.35, wants: rq() < 0.5 ? 'shot' : 'rim', way: null };
  if (spec.kind === 'stop') st.ai = { who: 0, mode: 'size', until: 0.5 + r() * 0.7, dir: r() < 0.5 ? -1 : 1, moves: 0, fakes: r() < 0.3 ? 1 : 0, slow: 0, forced: 0, burst: 0, exposed: 0 };
  if (spec.kind === 'steal') { var fk = r() < 0.55 ? 0.7 + r() * 0.6 : null; st.swing = { fakeAt: fk, passAt: fk != null ? fk + 0.7 + r() * 0.7 : 0.9 + r() * 1.1, faked: false, thrown: false, cheat: 0, how: 'chest', step: false, seen: false }; }
  if (spec.kind === 'block') { st.off[0].vy = -14; st.def[0].vy = -11; st.ai = { who: 0, mode: 'run', veer: (r() - 0.5) * 5, fin: null, look: 0, side: 0 }; }
  return st;
}

/* ── A SCREEN SET ON YOU ──────────────────────────────────────────────────── */
var PICK_ODDS = 0.5;
/* who has the man with the ball: you, until you switched (st.gd) */
function onBall(st){ var w = st.ai ? st.ai.who : 0, i = st.gd.indexOf(w); return i < 0 ? 0 : i; }
/* where you are against the screen: a is along the way he is coming off it (past
   the big's far shoulder is over 1), u is toward the rim (in front of the screen
   is less than nothing, behind it is more) */
function pickSpot(st, m){ var p = st.pick; if (!p || !p.pos) return null; var dx = m.x - p.pos.x, dy = m.y - p.pos.y; return { a: dx * p.ax + dy * p.ay, u: dx * p.ux + dy * p.uy }; }
/* the two ways round it, as spots on the floor: the court draws them and the bots run them */
function pickPath(st, way){
  var p = st.pick, w = way === 'under' ? 1 : -1, at = function(a, u){ return { x: p.pos.x + p.ax * a + p.ux * u, y: p.pos.y + p.ay * a + p.uy * u }; };
  return [at(-0.5, w * 2.8), at(1.9, w * 2.7), at(3.6, w * 1.2)];
}
function pickOff(st){ var p = st.pick; if (p.phase === 'off') return; p.phase = 'off'; st.home[p.k] = { x: p.home.x, y: p.home.y }; }
/* ONE TICK OF IT. True while it is the man with the ball's business, so scorer()
   leaves him alone. What each way costs:
     over    you are on his hip and there is no jumper. He turns the corner.
     under   you are waiting for him at the rim side of it. He has the jumper.
     switch  your big has him and you have theirs, who is on his way to the rim.
   The one that is right is the one that takes away what he wants (p.wants). */
function pickPlay(st){
  var p = st.pick, a = st.ai, s = st.off[0], b = st.off[p.k], you = st.def[0], f = frameOf(s), gone = st.t - (p.goT || st.t);
  if (p.phase === 'off' || p.phase === 'done') return false;
  if (!p.home) p.home = { x: st.home[p.k].x, y: st.home[p.k].y };
  if (st.doubled || st.shot || st.board || a.mode === 'recover' || (a.mode === 'drive' && p.phase !== 'go')) { pickOff(st); return false; }
  if (p.phase === 'wait') { if (st.t >= p.at) { p.phase = 'come'; p.comeT = st.t; st.events.push({ t: st.t, kind: 'pick', side: p.side, wants: p.wants, who: p.k }); } a.until = Math.max(a.until, st.t + 0.3); return false; }
  if (p.phase === 'come') {
    /* beside the man on the ball's man, square to the way he is going */
    var sp = { x: s.x + f.ux * 3 + f.rx * p.side * 2.9, y: s.y + f.uy * 3 + f.ry * p.side * 2.9 };
    st.home[p.k] = sp; a.until = Math.max(a.until, st.t + 0.3);
    if (dist(b, sp) < 1.2) { p.phase = 'set'; p.setT = st.t; p.pos = { x: b.x, y: b.y }; p.ax = f.rx * p.side; p.ay = f.ry * p.side; p.ux = f.ux; p.uy = f.uy; st.events.push({ t: st.t, kind: 'pset', side: p.side, wants: p.wants }); }
    else if (st.t - p.comeT > 2.8 || st.clock < 2.6) pickOff(st);
    return false;
  }
  var q = pickSpot(st, you);
  /* which way you have been pushing since he came off it: at the rim is under, at the ball is over */
  if (p.phase === 'go') p.push = (p.push || 0) + ((st.stick0[0] * p.ux - st.stick0[1] * p.uy)) * DT;
  if (p.phase === 'set') {
    a.until = Math.max(a.until, st.t + 0.3);
    if (st.t - p.setT < 0.42) return false;
    /* you jumped round it before he used it: he goes the other way, away from both of you */
    if (q.a > 0.2) { st.events.push({ t: st.t, kind: 'reject' }); p.way = 'early'; p.phase = 'done'; rollOff(st); a.mode = 'drive'; a.dir = p.side > 0 ? -1 : 1; a.burst = 0.45; a.goT = st.t; return false; }
    p.phase = 'go'; p.goT = st.t; p.push = 0; a.goT = st.t; st.events.push({ t: st.t, kind: 'use' });
  }
  if (p.phase !== 'go') return false;
  /* off the big's outside shoulder, close enough that there is no room between them */
  moveToward(s, { x: p.pos.x + p.ax * 4.6 - p.ux * 1.3, y: p.pos.y + p.ay * 4.6 - p.uy * 1.3 }, 12.5, 48);
  if (q.a > 0.9) p.way = q.u < 0 ? 'over' : 'under';
  /* on your way round it counts: only standing on it, or going nowhere, is a switch */
  /* and so does having gone for it: a thumb a beat late is still going that way, and
     he pays for the beat by being behind. Only a man who stood there switches */
  else if (gone > 0.62) p.way = Math.abs(q.u) > 1.5 && Math.abs(p.push) > 0.1 ? (q.u < 0 ? 'over' : 'under') : Math.abs(p.push) > 0.2 ? (p.push < 0 ? 'over' : 'under') : 'switch';
  if (!p.way || gone < 0.34) return true;
  p.phase = 'done'; p.wayT = st.t;
  p.right = p.way === 'switch' ? null : p.way === (p.wants === 'shot' ? 'over' : 'under');
  rollOff(st); a.goT = st.t; a.slow = 0;
  if (p.way === 'over') { a.mode = 'drive'; a.dir = p.side; a.burst = p.right ? 0 : 0.4; a.forced = p.right ? a.forced + 1 : -1; p.hedge = st.t + (p.right ? 0.75 : 0.35); }
  else if (p.way === 'under') { a.mode = 'pull'; a.dir = p.side; a.until = st.t + (p.right ? 0.55 : 0.02); if (!p.right) a.forced = -1; a.quick = !p.right; }
  else { st.gd[0] = p.k; st.gd[p.k] = 0; a.mode = 'size'; a.until = st.t + 0.55; a.dir = p.side; p.feedT = st.t + 0.45; a.moves = 2; a.fakes = 0; }
  st.events.push({ t: st.t, kind: 'way', as: p.way, right: p.right, wants: p.wants });
  return true;
}
/* he has done his job: he rolls to the rim, and the ball may find him */
function rollOff(st){ var p = st.pick; p.roll = true; st.home[p.k] = { x: (st.off[0].x >= 0 ? -1 : 1) * 2.6, y: 7.6 }; st.events.push({ t: st.t, kind: 'roll', who: p.k }); }
/* after a switch: the big is loose on his way to the rim unless you are on him, and
   he throws it to him the moment he sees it */
function pickFeed(st){
  var p = st.pick, b = st.off[p.k], you = st.def[0], s = st.off[0], db = dist(b, RIM);
  if (st.gd[0] !== p.k || p.fed || st.shot || st.t < p.feedT || st.clock < 0.9) return false;
  var loose = dist(you, b) > 4.2 || dist(you, RIM) > db + 0.6;
  p.loose = loose ? (p.loose || 0) + DT : 0;
  if (!(p.loose > 0.12 && db < 15)) return false;
  p.fed = true; st.ball = { at: null, fly: { from: 0, to: p.k, t: 0, dur: dist(s, b) / 34 + 0.16, how: 'bounce' } };
  st.events.push({ t: st.t, kind: 'pass', to: p.k, how: 'bounce' });
  return true;
}
/* how well you got to his shot, 0 (nowhere near) to 1 (a hand in his face at the top of your jump) */
function contestOf(st, s, reach){
  var you = st.def[0], d = dist(you, s), front = dist(you, RIM) < dist(s, RIM) + 0.5;
  var close = clamp(((reach || 6.5) - d) / ((reach || 6.5) - 2), 0, 1) * (front || reach ? 1 : 0.45);
  var q = st.jumpAt != null && st.t - st.jumpAt < 0.75 ? clamp(1 - Math.abs(st.t - (st.jumpAt + 0.22)) / 0.3, 0, 1) : -1;
  return { c: close * (q < 0 ? 0.38 : 0.4 + 0.6 * q), q: Math.max(0, q), close: close, d: d, front: front, up: q >= 0 };
}
/* THE BOARD: half a second to find the man crashing it and put a body on him */
var BOARD = 0.5;
/* who is coming for it: the man of theirs nearest you who did not shoot, or the
   shooter himself, following his own */
function crasher(st, who){ var you = st.def[0], b = who, bd = dist(st.off[who], you) + 3; for (var i = 0; i < 5; i++) { if (i === who) continue; var d = dist(st.off[i], you); if (d < bd) { bd = d; b = i; } } return b; }
function beginShot(st, k, zone, fake){
  var layup = zone === 'rim';
  st.shot = { who: k, t: 0, dur: layup ? (st.side === 'def' && st.kind !== 'block' ? 0.4 : 0.32) : 0.5, fake: !!fake, zone: zone };
  if (st.ai && st.ai.quick && k === st.ai.who && !layup) { st.shot.dur = 0.34; st.shot.fake = false; st.ai.quick = false; }
  st.events.push({ t: st.t, kind: 'windup', who: k, zone: zone });
}
/* THE MAN WITH THE BALL. He sizes you up, goes where you are not, counters
   when you cut him off, and takes what the clock leaves him. */
function scorer(st){
  var a = st.ai, s = st.off[a.who], mineI = onBall(st), you = st.def[mineI], r = st.rng, dR = dist(s, RIM), sv = 13.6 + st.dq * 2, pk = st.pick;
  a.exposed = Math.max(0, a.exposed - DT); a.burst = Math.max(0, a.burst - DT);
  if (st.shot) {
    var sh = st.shot;
    sh.t += DT; s.vx *= 0.8; s.vy *= 0.8; s.x += s.vx * DT; s.y += s.vy * DT;
    if (sh.fake && sh.t >= 0.26) {
      /* a pump fake: if you left your feet he is by you, and on your way down you foul him */
      st.shot = null; a.fakes = 0; st.events.push({ t: st.t, kind: 'fake', bit: st.jump > 0 });
      if (st.jump > 0 && mineI === 0 && dist(you, s) < 3.2 && r() < 0.55) { finish(st, { kind: 'foul', how: 'bit' }); return; }
      a.mode = 'drive'; a.until = st.t + 9; a.forced++;
      return;
    }
    if (sh.t >= sh.dur) {
      var c = contestOf(st, s), mc = mineI === 0 ? 0 : clamp((6.2 - dist(you, s)) / 4.2, 0, 1) * 0.56, late = st.jumpAt != null && st.t - st.jumpAt < 0.75 ? st.t - (st.jumpAt + 0.22) : null;
      var shotEnd = { when: late == null ? 'none' : late > 0.12 ? 'early' : late < -0.12 ? 'late' : 'on', kind: 'dshot', who: a.who, zone: sh.zone, contest: Math.max(c.c, mc), byBig: mc > c.c, pick: pk ? pk.way : null, right: pk ? pk.right : null, q: c.q, close: c.close, up: c.up, front: c.front, forced: a.forced, at: { x: s.x, y: s.y } };
      /* a jumper is up: now somebody has to get the ball. A layup is over at the rim. */
      if (st.kind === 'stop' && sh.zone !== 'rim') { st.board = { t: 0, dur: BOARD, end: shotEnd, k: crasher(st, a.who) }; st.shot = null; st.ball = { at: a.who, fly: null }; st.events.push({ t: st.t, kind: 'board', who: st.board.k }); return; }
      finish(st, shotEnd);
    }
    return;
  }
  if (pk && pickPlay(st)) return;
  /* the clock decides it for him */
  if (st.clock < 1.25) { beginShot(st, a.who, zoneOf(s), false); return; }
  /* where you are to him: between him and the rim, and how far off his line */
  var ux = (RIM.x - s.x) / (dR || 1), uy = (RIM.y - s.y) / (dR || 1), rx = you.x - s.x, ry = you.y - s.y;
  var ahead = rx * ux + ry * uy, offL = rx * -uy + ry * ux, inWay = ahead > 0 && ahead < 5.5 && Math.abs(offL) < 2.6;
  /* a move he shows you first: a quarter second to sit on it or bite on it */
  if (a.tell) {
    var tl = a.tell; tl.t += DT;
    moveToward(s, { x: s.x - uy * tl.dir * 3, y: s.y + ux * tl.dir * 3 }, 7, 50);
    if (tl.t >= 0.24) {
      a.tell = null; a.dir = -tl.dir; a.burst = 0.35; a.exposed = 0.36; a.mode = tl.then; a.goT = st.t; if (tl.then === 'pull') a.until = st.t + 0.55;
      /* gone the way he showed you, your feet are crossed */
      var fell = mineI === 0 && st.lean * tl.dir > 0.45 && dist(you, s) < 7;
      if (fell) { st.shook++; st.froze = Math.max(st.froze, 0.42); st.lean = 0; }
      st.events.push({ t: st.t, kind: 'cross', who: a.who, bit: fell });
    }
    return;
  }
  if (a.mode === 'recover') { s.vx *= 0.7; s.vy *= 0.7; if (st.t >= a.until) { a.mode = 'size'; a.until = st.t + 0.3; } s.x += s.vx * DT; s.y += s.vy * DT; return; }
  if (a.mode === 'size') {
    /* a slow rock side to side, reading your feet */
    moveToward(s, { x: s.x + Math.sin(st.t * 3.2) * 2 * a.dir, y: s.y }, 3.5, 30);
    if (st.t >= a.until) {
      var pick = r();
      if (!inWay) a.mode = 'drive';
      else if (pick < 0.42 || dR < 16) a.mode = 'drive';
      else if (pick < 0.72) { a.mode = 'pull'; a.until = st.t + 0.55 + r() * 0.5; }
      else { a.mode = 'step'; a.until = st.t + 0.3; st.events.push({ t: st.t, kind: 'stepback', who: a.who }); a.forced++; }
      a.dir = Math.abs(offL) > 0.4 ? (offL > 0 ? -1 : 1) : a.dir;
      if (a.mode !== 'step') a.goT = st.t;
      /* two times in five he shows you one side first */
      if (inWay && a.mode !== 'step' && st.clock > 2 && r() < 0.4) { a.tell = { t: 0, dir: -a.dir, then: a.mode }; a.mode = 'size'; st.events.push({ t: st.t, kind: 'tell', dir: a.tell.dir }); }
    }
    return;
  }
  if (a.mode === 'step') {
    var n = dist(s, you) || 1;
    s.vx = (s.x - you.x) / n * 13; s.vy = (s.y - you.y) / n * 13; s.x += s.vx * DT; s.y += s.vy * DT;
    if (st.t >= a.until) beginShot(st, a.who, zoneOf(s), a.fakes > 0);
    return;
  }
  /* driving: at the rim, around you on the side he picked */
  if (dR < 6.2 || (dR < 8 && s.y < RIM.y + 0.6)) { beginShot(st, a.who, 'rim', false); return; }
  if (a.mode === 'pull' && st.t >= a.until) { beginShot(st, a.who, zoneOf(s), a.fakes > 0); return; }
  var tx = RIM.x, ty = RIM.y;
  if (inWay) { tx = you.x + -uy * a.dir * 4.2 + ux * 2; ty = Math.max(RIM.y - 0.5, you.y + ux * a.dir * 4.2 + uy * 2); }
  var before = dR;
  /* your big steps out into his way for a beat as he turns the corner */
  var hedged = pk && pk.hedge > st.t && dist(st.def[pk.k], s) < 6 && dist(st.def[pk.k], RIM) < dR;
  moveToward(s, { x: tx, y: ty }, sv * (a.burst > 0 ? 1.25 : 1) * (hedged ? 0.72 : 1), 55);
  /* cut off: he is getting nowhere. A change of direction, then a shot over you. */
  a.slow = (before - dist(s, RIM)) < 4 * DT && inWay ? a.slow + DT : Math.max(0, a.slow - DT * 2);
  if (a.slow > 0.28) {
    a.slow = 0; a.forced++;
    if (a.moves < 2 && st.clock > 2) { a.moves++; a.dir = -a.dir; a.burst = 0.4; a.exposed = 0.32; st.events.push({ t: st.t, kind: 'cross', who: a.who }); }
    else beginShot(st, a.who, zoneOf(s), a.fakes > 0);
  }
}
/* everyone the stick does not move */
function othersDef(st){
  var ballK = st.ball.at == null ? (st.ball.fly ? st.ball.fly.to : 0) : st.ball.at, j, o, d;
  for (j = 0; j < 5; j++) {
    o = st.off[j];
    if ((st.ai && j === st.ai.who) || (st.board && j === st.board.k) || (st.cut && j === st.cut.who)) continue;
    var mo = st.mo[j], h = st.home[j];
    if (st.kind === 'block') { moveToward(o, { x: h.x, y: Math.max(26, h.y - st.t * 9) }, 11, 30); continue; }
    if (st.t >= mo.next) { mo.next = st.t + 0.7 + st.rm() * 1.1; mo.x = (st.rm() * 2 - 1) * 2; mo.y = (st.rm() * 2 - 1) * 2; }
    /* the big who sets the screen on you stands there, and then he rolls */
    var pj = st.pick && j === st.pick.k ? st.pick : null;
    if (pj && (pj.phase === 'set' || pj.phase === 'go')) { o.vx = 0; o.vy = 0; continue; }
    if (pj && pj.phase === 'come') { moveToward(o, h, 15.5, 60); continue; }
    if (pj && pj.roll) { moveToward(o, st.ball.fly && st.ball.fly.to === j ? { x: o.x + (RIM.x - o.x) * 0.2, y: o.y + (RIM.y - o.y) * 0.2 } : h, 12.5, 40); continue; }
    moveToward(o, { x: h.x + mo.x, y: h.y + mo.y }, 7, 30);
  }
  for (j = 1; j < 5; j++) {
    d = st.def[j]; o = st.off[st.gd[j]];
    if (st.kind === 'block') { moveToward(d, { x: st.off[j].x * 0.9, y: Math.max(24, d.y - 1) }, 11.5, 30); continue; }
    var tg;
    if (st.doubled && j === 1 && st.ball.at === 0) tg = guardSpot(st.off[0], 2.2);
    else if (st.doubled && j === 2 && st.gd[1] === ballK && st.ball.at !== 0) tg = guardSpot(st.off[ballK], 2.5);
    /* his man is setting it: he comes up with him, and steps out when you go over */
    else if (st.pick && j === st.pick.k && st.pick.hedge > st.t && st.gd[j] !== 0) tg = guardSpot(st.off[0], 3.4);
    else {
      tg = guardSpot(o, st.gd[j] === ballK ? 3 : 5.5);
      var bm = st.off[ballK], db = dist(o, bm);
      if (st.gd[j] !== ballK) tg = { x: tg.x + (bm.x - tg.x) * clamp(db / 60, 0, 0.35), y: tg.y + (bm.y - tg.y) * clamp(db / 60, 0, 0.35) };
      var pv = st.dtg[j] || tg; pv = st.dtg[j] = { x: pv.x + (tg.x - pv.x) * 0.16, y: pv.y + (tg.y - pv.y) * 0.16 }; tg = pv;
    }
    moveToward(d, tg, 12.6, 38);
  }
}
/* OVER THE TOP OF YOU. Go early and it is over your hand; it is yours as it comes
   down, over the last half of the way */
var LOB = { from: 0.42, best: 0.68 };
function lungeLob(st){
  var f = st.ball.fly, you = st.def[0], A = st.off[f.from], B2 = st.off[f.to], u0 = clamp(f.t / f.dur, 0, 1), u = Math.max(0.78, u0);
  var cx = A.x + (B2.x - A.x) * u, cy = A.y + (B2.y - A.y) * u, d = Math.hypot(you.x - cx, you.y - cy), reach = 7 + (st.dR - 60) * 0.05;
  var time = u0 < LOB.from ? 0 : clamp(1 - Math.abs(u0 - LOB.best) / 0.34, 0, 1), near = clamp((reach - d) / reach * 1.5, 0, 1);
  st.jumped = true; st.events.push({ t: st.t, kind: 'lunge', early: false });
  finish(st, { kind: 'jump', early: false, q: time > 0 && near > 0 ? clamp(0.1 + time * 0.36 + near * 0.28, 0, 1) : 0, at: { x: cx, y: cy }, reach: reach, off: d, react: 1 - u0, how2: 'lob', when: u0 < LOB.from ? 'early' : u0 > 0.9 ? 'late' : 'on' });
  return st;
}
/* HOW YOU SIT IN THE LANE, before he throws it: how far off the ball's path you are,
   how near he is to seeing you (0 to 1), and whether you could get a hand on a
   straight one from here. The court draws the lane in it. */
var CHEAT = { far: 9.5, t: 0.6 };
function laneOf(st){
  var A = st.off[0], M = st.off[1], you = st.def[0], lx = M.x - A.x, ly = M.y - A.y, ll = lx * lx + ly * ly || 1, u = clamp(((you.x - A.x) * lx + (you.y - A.y) * ly) / ll, 0, 1);
  var off = Math.hypot(you.x - A.x - lx * u, you.y - A.y - ly * u), far = dist(you, M);
  return { off: off, far: far, seen: clamp(st.swing.cheat / CHEAT.t, 0, 1), good: off < 4.2 && u > 0.4 && far < CHEAT.far, crowd: off < 2.6 && far > 4.4 };
}
/* ONE TICK ON DEFENSE. input: { stick, sprint, contest: true on the press,
   steal: true on the press, move: 'double' | 'burst' }. */
function stepDef(st, input){
  if (st.end) return st;
  input = input || {};
  var you = st.def[0], r = st.rng, k;
  st.t += DT; st.tick++; st.clock -= DT;
  for (k in st.cool) st.cool[k] = Math.max(0, st.cool[k] - DT);
  st.burst = Math.max(0, st.burst - DT); st.jump = Math.max(0, st.jump - DT); st.froze = Math.max(0, st.froze - DT);
  var stick = input.stick || [0, 0], sx = clamp(+stick[0] || 0, -1, 1), sy = clamp(+stick[1] || 0, -1, 1), mag = Math.min(1, Math.hypot(sx, sy));
  st.stick0 = [sx, sy];
  if (input.move === 'burst' && st.cool.burst === 0) { st.burst = 0.7; st.cool.burst = 2; st.events.push({ t: st.t, kind: 'burst' }); }
  var spr = !!input.sprint && !st.tired && st.stamina > 0 && mag > 0.3 && st.jump === 0;
  if (spr) { st.stamina = Math.max(0, st.stamina - DT / 2.6); if (!st.sprinting) st.events.push({ t: st.t, kind: 'burst', held: true }); if (st.stamina === 0) st.tired = true; }
  else { st.stamina = Math.min(1, st.stamina + DT / 5); if (st.tired && st.stamina > 0.35) st.tired = false; }
  st.sprinting = spr;
  /* the double: one press, and a teammate comes */
  if (input.move === 'double' && st.kind === 'stop' && !st.doubled && st.ball.at === 0 && !st.shot) { st.doubled = true; st.events.push({ t: st.t, kind: 'double' }); }
  /* your feet: in the air you go where you were going, lunging you are stuck */
  if (st.jump > 0) { you.vx *= 0.97; you.vy *= 0.97; you.x += you.vx * DT * 0.6; you.y += you.vy * DT * 0.6; }
  else {
    /* level with the man you are chasing you shorten your stride, or quick legs only
       carry you past him */
    var past = st.kind === 'block' && st.ai.fin && dist(you, RIM) < dist(st.off[0], RIM) - 0.4;
    var vm = st.vmax * (st.burst > 0 || spr ? 1.35 : 1) * (st.froze > 0 ? 0.25 : 1) * (past ? 0.6 : 1);
    moveToward(you, { x: you.x + sx * vm, y: you.y - sy * vm }, vm * Math.max(mag, 0.0001) || 0.0001, 62);
    if (mag < 0.05 && st.kind !== 'block') { you.vx *= 0.7; you.vy *= 0.7; }
  }
  you.x = clamp(you.x, -W, W); you.y = clamp(you.y, 0.5, H);
  /* your weight, as he sees it: across his line to the rim */
  if (st.ball.at != null) { var fb = frameOf(st.off[st.ball.at]), ac = you.vx * fb.rx + you.vy * fb.ry, wl = Math.abs(ac) > 5 ? clamp(ac / 11, -1, 1) : 0; st.lean += (wl - st.lean) * Math.min(1, DT * 6); }
  /* the board: the same button is a box out now */
  if (st.board && input.contest && !st.boxed) { st.boxed = 1; st.board.at = st.board.t; st.events.push({ t: st.t, kind: 'box', who: st.board.k }); }
  /* CONTEST: you leave your feet. When is the timing. */
  else if (!st.board && input.contest && st.jump === 0 && st.cool.contest === 0 && st.froze === 0) { st.jump = 0.55; st.jumpAt = st.t; st.cool.contest = 0.95; if (st.kind === 'block') st.jumped = true; st.events.push({ t: st.t, kind: 'jump' }); }

  var bh = st.ball.at != null ? st.off[st.ball.at] : null;
  /* STEAL (and one pressed on his step goes the moment the ball does) */
  if ((input.steal || st.swing && st.swing.go && !st.jumped) && st.cool.steal === 0 && st.jump === 0 && !st.board) {
    st.cool.steal = 1.2;
    /* gone on the step, before it leaves his hand: the best read there is (the
       ball comes, and you are already moving) */
    if (st.kind === 'steal' && st.ball.at === 0 && st.swing.step && !st.swing.sat) { st.swing.sat = true; st.events.push({ t: st.t, kind: 'sit' }); return st; }
    if (st.kind === 'steal' && st.ball.at === 0 && !st.swing.sat) {
      /* a jump at a pass that was never thrown: he saw you go, and your man is gone backdoor */
      st.jumped = true; st.events.push({ t: st.t, kind: 'lunge', early: true });
      finish(st, { kind: 'jump', early: true, how: st.swing.faked && st.t - st.swing.fakeAt < 0.6 ? 'fake' : 'guess' }); return st;
    }
    if (st.kind === 'steal' && st.ball.fly) {
      if (st.ball.fly.how === 'lob') return lungeLob(st);
      var f = st.ball.fly, A = st.off[f.from], B2 = st.off[f.to], u0 = clamp(f.t / f.dur, 0, 1);
      var bx = A.x + (B2.x - A.x) * u0, by = A.y + (B2.y - A.y) * u0, lx = B2.x - bx, ly = B2.y - by, ll = lx * lx + ly * ly || 1;
      var u = clamp(((you.x - bx) * lx + (you.y - by) * ly) / ll, 0, 1), cx = bx + lx * u, cy = by + ly * u, dL = Math.hypot(you.x - cx, you.y - cy);
      var tl = (f.dur - f.t) * Math.max(u, 0.15), reach = Math.min(5.5 + (st.dR - 60) * 0.05, 22 * tl + 1.5), react = 1 - u0;
      var Q = dL <= reach ? clamp((reach - dL) / reach * 0.6 + react * 0.6 - 0.1, 0, 1) : 0.1 * react;
      st.jumped = true; st.events.push({ t: st.t, kind: 'lunge', early: false });
      finish(st, { kind: 'jump', early: false, q: Q, at: { x: cx, y: cy }, reach: reach, off: dL, react: react, how2: f.how || 'chest', sat: !!st.swing.sat, when: react > 0.72 ? 'on' : 'late' }); return st;
    }
    /* a poke at the dribble: sometimes it knocks it loose, sometimes it is a foul, and a miss leaves you reaching */
    if (bh) {
      var dd = dist(you, bh), front = dist(you, RIM) < dist(bh, RIM) + 0.5;
      st.events.push({ t: st.t, kind: 'reach' });
      if (st.shot && dd < 3.2) { finish(st, { kind: 'foul', how: 'reach' }); return st; }
      if (dd < 2.9 && front && r() < clamp(0.15 + (st.dR - 60) * 0.006 - st.dq * 0.1, 0.05, 0.4) * (st.ai && st.ai.exposed > 0 ? 3 : 0.75)) {
        st.pokes++; st.events.push({ t: st.t, kind: 'poke' });
        if (st.ai) { st.ai.mode = 'recover'; st.ai.until = st.t + 0.7; st.ai.forced++; }
      } else {
        /* a hand across him is a whistle: often from behind, now and then from in front */
        if (dd < 2.9 && r() < (front ? 0.1 : 0.35)) { finish(st, { kind: 'foul', how: 'reach' }); return st; }
        st.froze = dd < 2.9 ? 0.5 : 0.35;
        /* you reached and got air: he goes, now, past the hand you are leaning on */
        if (dd < 4.5 && st.ai && !st.shot && st.kind === 'stop') { st.ai.tell = null; st.ai.mode = 'drive'; st.ai.burst = 0.45; st.ai.goT = st.t; st.events.push({ t: st.t, kind: 'gone', who: st.ai.who }); }
      }
    }
  }

  /* THE BALL IS IN THE AIR: the body on him, or not, and it is over */
  if (st.board) {
    var bd = st.board, cr = st.off[bd.k]; bd.t += DT;
    /* he goes at the glass; on him, you go where he goes, half a step in front */
    var gl = guardSpot(cr, 1.6); moveToward(cr, { x: RIM.x + (cr.x - RIM.x) * 0.3, y: RIM.y + 3 }, st.boxed ? 5 : 13, 45);
    if (st.boxed) { st.jump = 0; moveToward(you, gl, 17, 90); }
    if (bd.t >= bd.dur) { var be = bd.end; be.box = st.boxed ? clamp(1.15 - bd.at / bd.dur * 0.6, 0.5, 1) : 0; st.ball = { at: be.who, fly: null }; finish(st, be); }
  }
  /* their side */
  else if (st.kind === 'steal' && !st.ai) {
    var sw = st.swing, hd = st.off[0], mine = st.off[1];
    if (sw.fakeAt != null && !sw.faked && st.t >= sw.fakeAt) { sw.faked = true; st.events.push({ t: st.t, kind: 'pfake' }); }
    /* you did not go for it: he brings it back down */
    if (sw.faked && !sw.held && !sw.thrown && st.t >= sw.fakeAt + 0.42) { sw.held = true; st.events.push({ t: st.t, kind: 'stayed' }); }
    /* THE REAL ONE STARTS WITH A STEP. Crowd the lane and it goes over you. */
    if (!sw.step && !sw.thrown && st.t >= sw.passAt - 0.24) {
      sw.step = true; var ln = laneOf(st), hq = st.rq();
      sw.how = (st.spec.force || {}).pass || (hq < (ln.crowd ? 0.26 : 0.06) ? 'lob' : hq > 0.85 ? 'bounce' : 'chest');
      st.events.push({ t: st.t, kind: 'pstep', how: sw.how });
    }
    /* cheat too far into the lane before it is thrown and he reads it */
    if (!sw.thrown) {
      sw.cheat = dist(you, mine) > CHEAT.far ? sw.cheat + DT : 0;
      if (sw.cheat > 0 && !sw.seen) { sw.seen = true; st.events.push({ t: st.t, kind: 'seen' }); }
      if (sw.cheat === 0) sw.seen = false;
      if (sw.cheat > CHEAT.t) { st.jumped = true; finish(st, { kind: 'jump', early: true, how: 'cheat' }); return st; }
      moveToward(hd, { x: st.home[0].x + Math.sin(st.t * 2.4) * 1.6, y: st.home[0].y }, 4, 30);
    }
    if (!sw.thrown && st.t >= sw.passAt) {
      sw.thrown = true;
      st.ball = { at: null, fly: { from: 0, to: 1, t: 0, dur: sw.how === 'lob' ? dist(hd, mine) / 40 + 0.42 : dist(hd, mine) / (sw.how === 'bounce' ? 33 : 36) + (sw.how === 'bounce' ? 0.12 : 0.1), how: sw.how } };
      st.events.push({ t: st.t, kind: 'pass', to: 1, how: sw.how });
      /* already going when it left: you are there */
      if (sw.sat) { st.cool.steal = 0; sw.go = true; }
    }
    if (st.ball.fly) {
      var fl = st.ball.fly; fl.t += DT;
      if (fl.t >= fl.dur) {
        /* you stayed in your stance: he has it, and now it is you and him */
        st.ball = { at: 1, fly: null }; st.events.push({ t: st.t, kind: 'catch', who: 1 });
        st.clock = Math.max(st.clock, 3.6);
        st.ai = { who: 1, mode: 'size', until: st.t + 0.25 + r() * 0.4, dir: r() < 0.5 ? -1 : 1, moves: 1, fakes: r() < 0.25 ? 1 : 0, slow: 0, forced: 0, burst: 0, exposed: 0 };
      }
    }
  } else if (st.kind === 'block') {
    var s = st.off[0];
    if (st.shot) {
      st.shot.t += DT; var slowK = st.shot.fake ? 0.8 : 0.9; s.vx *= slowK; s.vy *= slowK; s.x += s.vx * DT; s.y += s.vy * DT;
      /* he stopped and showed it to you. In the air, you go by him, and there is
         nobody left. On the floor, you have him. */
      if (st.shot.fake && st.shot.t >= 0.34) {
        var flew = st.jump > 0; st.events.push({ t: st.t, kind: 'fake', bit: flew }); st.ai.pumped = true; st.ai.flew = flew; st.ai.again = st.t + (flew ? 0.1 : 0.26); st.shot = null; if (flew) { you.vx *= 1.1; you.vy *= 1.1; }
      } else if (st.shot.t >= st.shot.dur) {
        var c = contestOf(st, s, 4.6), bw = !st.jumped || st.jumpAt == null ? 'none' : st.t - st.jumpAt >= 0.75 ? 'early' : st.t - (st.jumpAt + 0.22) > 0.12 ? 'early' : st.t - (st.jumpAt + 0.22) < -0.12 ? 'late' : 'on';
        if (!st.jumped) finish(st, { kind: 'dshot', who: 0, zone: 'rim', jumped: false, contest: 0, at: { x: s.x, y: s.y } });
        else if (c.d < 1.5 && c.q < 0.45) finish(st, { kind: 'foul', how: 'and1' });
        else finish(st, { kind: 'dshot', who: 0, zone: 'rim', jumped: true, contest: c.c, q: c.q, close: c.close, up: c.up, when: bw, d: c.d, fin: st.ai.fin, flew: !!st.ai.flew, at: { x: s.x, y: s.y } });
        return st;
      }
    } else {
      var dr = dist(s, RIM), ai = st.ai;
      /* HE LOOKS BACK, a third of the way from home, and does something about you:
         round to the side you are not on, or he stops and shows it to you */
      if (!ai.fin && dr < 17.5) {
        var fk0 = frameOf(s), ys = (you.x - s.x) * fk0.rx + (you.y - s.y) * fk0.ry, bh2 = dist(you, s), h2 = st.rq(), want = (st.spec.force || {}).fin;
        ai.fin = want || (bh2 > 6 ? 'lay' : h2 < 0.24 ? 'stop' : h2 < 0.62 ? 'side' : 'lay');
        ai.side = ai.fin === 'side' ? (Math.abs(ys) > 0.4 ? (ys > 0 ? -1 : 1) : st.rq() < 0.5 ? -1 : 1) : 0; ai.look = st.t;
        st.events.push({ t: st.t, kind: 'look', as: ai.fin, side: ai.side });
      }
      if (ai.pumped) { s.vx *= 0.86; s.vy *= 0.86; s.x += s.vx * DT; s.y += s.vy * DT; if (st.t >= ai.again) { beginShot(st, 0, 'rim', false); st.shot.dur = 0.36; } }
      else if (ai.fin === 'stop' && dr < 8.8) { beginShot(st, 0, 'rim', true); st.shot.dur = 0.5; }
      else if (dr < 6.5) beginShot(st, 0, 'rim', false);
      else { var fk = frameOf(s), wide = ai.fin === 'side' ? ai.side * 3.6 * clamp((dr - 4) / 7, 0, 1) : 0; moveToward(s, { x: RIM.x + st.ai.veer * clamp((dr - 8) / 20, 0, 1) + fk.rx * wide, y: RIM.y + fk.ry * wide }, (15.2 + st.dq * 1.5) * (ai.fin && st.t - ai.look < 0.3 ? 0.88 : 1), ai.fin === 'side' ? 60 : 40); }
    }
  } else if (st.ai) {
    /* the double has come: he gives it up to the man it left */
    if (st.doubled && st.ball.at === 0 && !st.shot && !st.kick && dist(st.def[1], st.off[0]) < 5.5) {
      var hs = st.off[0], trap = clamp((5.2 - dist(you, hs)) / 3, 0, 1);
      st.kick = { trap: trap };
      st.ball = { at: null, fly: { from: 0, to: 1, t: 0, dur: dist(hs, st.off[1]) / 38 + 0.12 } };
      st.events.push({ t: st.t, kind: 'pass', to: 1 });
    }
    if (st.ball.fly) {
      var f2 = st.ball.fly; f2.t += DT;
      if (f2.t >= f2.dur) { st.ball = { at: f2.to, fly: null }; st.catchAt = st.t; st.events.push({ t: st.t, kind: 'catch', who: f2.to }); beginShot(st, f2.to, zoneOf(st.off[f2.to]), false); st.shot.dur = st.kick ? 0.42 : 0.46; }
    } else if (st.kick && st.shot) {
      st.shot.t += DT;
      if (st.shot.t >= st.shot.dur) {
        /* the open man's shot: the rotation gets there or it does not, and so do you */
        var sm = st.off[st.shot.who], cy2 = contestOf(st, sm), best = cy2.c;
        for (k = 1; k < 5; k++) best = Math.max(best, clamp((6.5 - dist(st.def[k], sm)) / 4.5, 0, 1) * 0.6);
        finish(st, { kind: 'dshot', who: st.shot.who, zone: st.shot.zone, contest: best, trap: st.kick.trap, doubled: true, at: { x: sm.x, y: sm.y } });
        return st;
      }
    } else if (st.pick && st.pick.fed && st.shot) {
      /* the big has it at the rim, and he was yours */
      var fb2 = st.off[st.shot.who]; st.shot.t += DT; fb2.vx *= 0.86; fb2.vy *= 0.86;
      if (st.shot.t >= st.shot.dur) {
        var cf = contestOf(st, fb2), lf = st.jumpAt != null && st.t - st.jumpAt < 0.75 ? st.t - (st.jumpAt + 0.22) : null, mf = 0;
        for (k = 1; k < 5; k++) mf = Math.max(mf, clamp((5 - dist(st.def[k], fb2)) / 4, 0, 1) * 0.35);
        finish(st, { kind: 'dshot', who: st.shot.who, zone: st.shot.zone, contest: Math.max(cf.c, mf), byBig: mf > cf.c, q: cf.q, close: cf.close, up: cf.up, front: cf.front, forced: 0, fed: true, pick: 'switch', right: null, when: lf == null ? 'none' : lf > 0.12 ? 'early' : lf < -0.12 ? 'late' : 'on', at: { x: fb2.x, y: fb2.y } });
        return st;
      }
    } else if (st.pick && !st.ball.fly && pickFeed(st)) { /* it is in the air */ }
    else scorer(st);
    if (st.end) return st;
  }
  othersDef(st);
  /* nobody runs through a set screen, and one you ran into takes a beat off you */
  var ps = st.pick && (st.pick.phase === 'set' || st.pick.phase === 'go') ? st.off[st.pick.k] : null;
  if (ps) {
    var pdx = you.x - ps.x, pdy = you.y - ps.y, pd = Math.hypot(pdx, pdy) || 0.01, hit = pd < 2.5;
    if (hit) { you.x = ps.x + pdx / pd * 2.5; you.y = ps.y + pdy / pd * 2.5; /* you come off his shoulder, not to a stop: what was going into him is gone and the rest carries you round */ var into = you.vx * pdx / pd + you.vy * pdy / pd; if (into < 0) { you.vx -= pdx / pd * into; you.vy -= pdy / pd * into; } you.vx *= 0.96; you.vy *= 0.96; if (!st.pick.hit && Math.hypot(sx, sy) > 0.3) { st.pick.hit = true; st.events.push({ t: st.t, kind: 'bodied' }); } }
  }
  for (var a2 = 0; a2 < 5; a2++) for (var c2 = 0; c2 < 5; c2++) if (!(ps && st.off[a2] === ps)) separate(st.off[a2], st.def[c2], 2.2);
  st.hist.push({ x: you.x, y: you.y }); if (st.hist.length > 120) st.hist.shift();
  if (!st.end && st.clock <= -1.5) finish(st, { kind: 'dshot', who: 0, zone: 'mid', contest: 0.5, at: { x: st.off[0].x, y: st.off[0].y } });
  return st;
}
/* WHAT THE COURT SAW YOU DO, in one word (extra.saw), on a play nobody lost. The
   court has just told him he read it, or went under, or was on time, so the line
   after it has to start from the same place (SAW_SAY, career/season.js). Read
   off the same end the court's own words are (laneWord and chaseWord). It moves
   nothing: null is the card's plain line. */
function sawOf(st){
  var e = st.end;
  if (st.kind === 'steal' && e.kind === 'jump') {
    if (e.when === 'early') return 'soon';
    if (e.when === 'late' && !e.sat) return 'late';
    return e.off > e.reach ? 'short' : 'past';
  }
  if (e.kind !== 'dshot' || e.doubled) return null;
  if (st.kind === 'block') {
    if (!e.jumped) return null;
    if (e.flew) return 'flew';
    if (e.d > 4.4) return e.fin === 'side' ? 'wrong' : 'far';
    return e.when === 'early' ? 'early' : e.when === 'on' ? 'on' : null;
  }
  if (st.kind === 'stop') {
    if (e.fed) return 'fed';
    if (e.byBig) return 'big';
    if (e.pick === 'early') return 'early';
    if (e.pick === 'over' && e.zone === 'rim') return e.right ? 'tookshot' : 'corner';
    if (e.pick === 'under' && e.zone !== 'rim') return e.right ? 'tookrim' : 'pullup';
  }
  /* the court's own line for a clean look */
  return e.contest <= 0.3 ? 'open' : null;
}
/* WHAT YOU DID ON DEFENSE, AS THE CARD'S ANSWER. */
function answerDef(card, st){
  var e = st.end, kind = st.kind, i = 0, touch = 0, lost = false;
  if (!e) return null;
  if (kind === 'stop') i = st.doubled ? 1 : 0;
  else if (kind === 'steal') i = st.jumped ? 0 : 1;
  else i = st.jumped ? 0 : 1;
  if (e.kind === 'foul') lost = true;
  else if (e.kind === 'jump') { if (e.early) lost = true; else touch = -0.7 + 1.7 * e.q; }
  else if (kind === 'block') touch = e.jumped ? -0.9 + 1.6 * e.contest : 0;
  else if (e.doubled) touch = -0.65 + 0.7 * (e.trap || 0) + 0.7 * e.contest;
  /* a hand up on a jumper, a body in front of a layup, a shot he had to work for, a ball you got a piece of */
  else touch = (e.zone === 'rim' ? -0.9 + 1.6 * e.contest : -0.75 + 1.5 * e.contest) + 0.1 * Math.min(2, e.forced || 0) + 0.12 * Math.min(2, st.pokes) + (e.box != null ? (e.box ? 0.16 * e.box : -0.06) : 0);
  var extra = {};
  if (kind === 'block' && i === 1) return { i: 1, extra: extra, end: e };
  extra.touch = lost ? -1 : clamp(touch, -1, 1);
  if (lost) { extra.lost = true; extra.how = e.how; }
  /* the double was sent and he shot before it got there */
  else if (st.doubled && !e.doubled) extra.how = 'solo';
  var saw = lost ? null : sawOf(st);
  if (saw) extra.saw = saw;
  return { i: i, extra: extra, end: e };
}
/* bots for the checks: a defender who does it right, and ones who do not */
/* where a man goes to get round the screen the way he means to, or null when there
   is nothing to get round. On a switch he waits, and then it is the big he guards. */
function pickRun(st, way){
  var p = st.pick, you = st.def[0]; if (!p || p.phase !== 'go' && !(p.phase === 'set' && st.t - p.setT > 0.28)) return null;
  if (way === 'switch') return { x: you.x, y: you.y };
  if (p.phase === 'set') return { x: p.pos.x - p.ax * 1.9 + p.ux * (way === 'under' ? 1.9 : -1.6), y: p.pos.y - p.ay * 1.9 + p.uy * (way === 'under' ? 1.9 : -1.6) };
  var path = pickPath(st, way), q = pickSpot(st, you); return q.a < -1 ? path[0] : q.a < 1.3 ? path[1] : path[2];
}
var dbots = {
  /* way: 'over', 'under', 'switch' or 'read' (the one that takes away what he
     wants). Left out he picks one, the same one for the same card */
  decent: function(react, way){ return function(st){
    var you = st.def[0], inp = {}, pw = !st.pick ? null : way === 'read' ? (st.pick.wants === 'shot' ? 'over' : 'under') : way || ['over', 'under', 'switch'][hash(st.spec.seed + ':way') % 3], m = st.kind === 'steal' && !st.ai ? st.off[1] : st.off[st.pick && st.gd[0] === st.pick.k ? st.pick.k : st.ai ? st.ai.who : 0], go = function(tx, ty){ var dx = tx - you.x, dy = you.y - ty, n = Math.hypot(dx, dy); inp.stick = n > 0.4 ? [dx / n, dy / n] : [0, 0]; };
    if (st.kind === 'block') { var s = st.off[0]; go(s.x + (RIM.x - s.x) * 0.12, s.y + (RIM.y - s.y) * 0.12 - 1); inp.sprint = true; if (st.shot && !st.shot.fake && st.shot.t >= (react == null ? 0.17 : react)) inp.contest = true; return inp; }
    if (st.kind === 'steal' && !st.ai) {
      var h = st.off[0], px = m.x + (h.x - m.x) * 0.2, py = m.y + (h.y - m.y) * 0.2, g = guardSpot({ x: px, y: py }, 2);
      go(g.x, g.y);
      /* one over the top he waits on: it is his when it comes down */
      if (st.ball.fly && st.ball.fly.t >= (react == null ? 0.24 : react) && !(st.ball.fly.how === 'lob' && st.ball.fly.t < st.ball.fly.dur * 0.58 + (react == null ? 0.24 : react) * 0.25)) inp.steal = true;
      return inp;
    }
    var pr = pw ? pickRun(st, pw) : null;
    if (pr) { go(pr.x, pr.y); return inp; }
    var gs = guardSpot(m, 2.7); go(gs.x, gs.y);
    if (st.board) return st.board.t > (react == null ? 0.3 : react) * 0.8 ? { contest: true } : {};
    if (dist(you, gs) > 4) inp.sprint = true;
    if (st.shot && st.off[st.shot.who] === m && st.shot.t >= (react == null ? 0.3 : react) && dist(you, m) < 7) inp.contest = true;
    return inp;
  }; },
  /* reads him: sits down when he shows a move, and goes for the ball only while it changes hands */
  sharp: function(react){ var d = dbots.decent(react == null ? 0.24 : react, 'read'), poked = false; return function(st){
    var b = d(st), a = st.ai, you = st.def[0];
    if (st.kind === 'stop' && a && a.tell && b.stick) b.stick = [b.stick[0] * 0.25, b.stick[1] * 0.25];
    if (st.kind === 'stop' && a && !st.shot && !poked && a.exposed > 0 && a.exposed < 0.22 && dist(you, st.off[a.who]) < 2.8 && st.dR > 75) { poked = true; b.steal = true; }
    return b;
  }; },
  /* stands and watches */
  statue: function(){ return function(){ return {}; }; },
  /* leaves his feet at the first twitch, and reaches at everything */
  jumpy: function(){ return function(st){ var b = dbots.decent(0)(st); if (st.kind === 'steal' && !st.ai && st.t > 0.5) b.steal = true; if (st.kind === 'stop' && st.tick % 50 === 25) b.steal = true; return b; }; },
  /* calls the double at once and stays on him */
  doubler: function(){ return function(st){ var b = dbots.decent(0.3)(st); if (st.t > 0.4 && !st.doubled) b.move = 'double'; return b; }; },
  /* never jumps the pass: stays in his stance and guards the catch */
  stance: function(){ return function(st){ var b = dbots.decent(0.3)(st); delete b.steal; return b; }; },
};

/* ── bots, for the checks ─────────────────────────────────────────────── */
/* A bot reads the state and returns an input. `rel` is how good its release
   is when it shoots (the hold meter is the court's, so a bot names its own). */
var bots = {
  /* drives at the rim, kicks to the open man when help comes, shoots when open */
  decent: function(rel){ return function(st){
    var you = st.off[0], op = openOf(st, you), dRim = dist(you, RIM);
    if (st.ball.at !== 0) return {};
    var helped = false;
    for (var i = 1; i < 5; i++) if (i !== st.on && dist(st.def[i], you) < 5) helped = true;
    if (st.kind !== 'poster' && (helped || (st.spec.look === 'double' && st.t > 0.8))) { var best = 0, bo = -2; for (var j = 1; j < 5; j++) { var o = passLook(st, j) * laneSafe(st, j); if (o > bo) { bo = o; best = j; } } if (bo > 0.1) return { pass: best }; }
    if (op > 0.2 && (dRim < 22 || st.clock < 2) && st.kind !== 'poster') return { shoot: { rel: rel, green: rel >= 1 } };
    if (st.gather) return st.gather.t > 0.3 || dRim < 4 ? { shoot: { rel: rel, green: rel >= 1 } } : { hold: true };
    if (dRim < 5 || st.clock < 0.8) return { shoot: { rel: rel, green: rel >= 1 } };
    /* the moves of his position, once each: a guard steps back off a man on his chest,
       a big drops off the man he is backing down, and fakes when it did not work */
    var f0 = nearestFront(st), close = f0 && dist(f0, you) < 3.6 && dist(f0, RIM) < dRim;
    if (st.move) return {};
    if (st.lastMove && st.lastMove.id === 'stepback' && st.lastMove.bit && st.t - st.lastMove.at < 0.5) return { shoot: { rel: rel, green: rel >= 1 } };
    if (st.role !== 'big' && st.kind !== 'poster' && close && dRim > 19 && dRim < 27 && !(st.lastMove && st.lastMove.id === 'stepback') && st.cool.stepback === 0) return { move: 'stepback' };
    if (st.role === 'big' && close && dRim < 11 && !st.lastMove) return { move: 'drop' };
    if (st.role === 'big' && close && dRim < 9 && st.lastMove && st.lastMove.id === 'drop' && !st.lastMove.bit && st.cool.fake === 0) return { move: 'fake' };
    if (st.role === 'big' && st.lastMove && st.lastMove.id === 'fake' && st.lastMove.bit) return { shoot: { rel: rel, green: rel >= 1 } };
    /* go at the rim, but around the man in front, not through him */
    var tg = { x: RIM.x, y: RIM.y }, d0 = st.def[0];
    /* on the block and on a runout you go through him: that is the play */
    if (st.kind !== 'post' && st.kind !== 'poster' && st.role !== 'big' && dist(d0, you) < 5 && dist(d0, RIM) < dRim) tg = { x: clamp(d0.x + (you.x >= d0.x ? 4 : -4), -20, 20), y: Math.max(5, d0.y) };
    var dx = tg.x - you.x, dy = you.y - tg.y, n = Math.hypot(dx, dy) || 1;
    /* in the lane with nobody square in front, he picks it up and finishes on the move */
    var gath = st.role !== 'big' && st.kind !== 'post' && dRim < 10 && !close;
    return { stick: [dx / n, dy / n], hold: gath, move: st.t > 0.5 && st.t < 0.6 && st.role !== 'big' ? 'cross' : null };
  }; },
  /* reads the man on him before every move (stanceOf), calls the screen, finds the
     cutter over the top and takes the contact when he is strong enough for it */
  sharp: function(rel){ var plain = bots.decent(rel), next = 0; return function(st){
    var you = st.off[0], s = stanceOf(st), d = dist(you, RIM);
    if (st.ball.at !== 0 || st.move) return {};
    if (st.screen && !st.screen.called && st.t < 0.2) return { call: true };
    if (st.gather) { var f = nearestFront(st), sd = s.dir ? -s.dir : 1, inp = plain(st); inp.aim = f && dist(f, you) < 5 ? (st.finish + st.strength > 150 ? [0, 1] : [sd, 0]) : [0, 0]; return inp; }
    if (st.deny && st.deny.cut && !st.deny.done && passLook(st, st.deny.k, 'lob') > 0.2 && laneSafe(st, st.deny.k, 'lob') > 0.7) return { pass: st.deny.k, how: 'lob' };
    if (st.t > next && dist(st.def[st.on], you) < 4.8 && st.kind !== 'poster') {
      var ids = st.role === 'big' ? ['drop', 'spin', 'fake'] : ['cross', 'spin', 'stepback', 'hesi'];
      for (var i = 0; i < ids.length; i++) if (st.cool[ids[i]] === 0 && readOf(ids[i], -s.dir, s) === 'right' && (s.id !== 'set' || st.t > next + 0.6)) { next = st.t + 0.9; return { move: ids[i], dir: s.dir ? -s.dir : 0, stick: [0, 0] }; }
    }
    return plain(st);
  }; },
  /* shoots at once wherever it is */
  careless: function(rel){ return function(st){ return st.ball.at === 0 ? { shoot: { rel: rel, green: false } } : {}; }; },
  /* never shoots: waits out the clock */
  stall: function(){ return function(){ return {}; }; },
  /* passes at once to a fixed man */
  passer: function(to){ return function(st){ return st.ball.at === 0 ? { pass: to || 1 } : {}; }; },
  /* runs straight off the floor */
  wander: function(){ return function(){ return { stick: [1, 0] }; }; },
};
/* Play a whole possession with a bot. */
function play(spec, bot, cap){
  var st = start(spec), n = 0;
  while (!st.end && n++ < (cap || 3000)) step(st, bot(st));
  return st;
}

var api = { pickSpot: pickSpot, pickPath: pickPath, laneOf: laneOf, onBall: onBall, LOB: LOB, DKINDS: DKINDS, DMOVES: DMOVES, dbots: dbots, contestOf: contestOf, defTargets: defTargets, stanceOf: stanceOf, readOf: readOf, meterOf: meterOf, leadOf: leadOf, passLook: passLook, hangOf: hangOf, padOf: padOf, PAD: PAD, MOVE_NAME: MOVE_NAME, BEATS: BEATS, PASSES: PASSES, COVERS: COVERS, nearestFront: nearestFront, lanes: lanes, laneSafe: laneSafe, passTarget: passTarget, ROLES: ROLES, MOVES: MOVES, roleOf: roleOf, movesOf: movesOf, KINDS: KINDS, kindOf: kindOf, specOf: specOf, start: start, step: step, answerOf: answerOf, PTS: PTS, bots: bots, play: play, zoneOf: zoneOf, openOf: openOf, RIM: RIM, DT: DT };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (root) root.RTF_POSSESSION = api;
})(typeof window !== 'undefined' ? window : null);
