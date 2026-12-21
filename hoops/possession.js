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
   one-press moments that are not here (free throws, the lob, the defensive
   moments) stay one press until their own phase. */
var KINDS = {
  /* Tied, the ball finds you up top. Option 0 is your shot, option 1 the kick. */
  buzzer: { clock: 8, title: 'Tied, eight seconds left. Who takes it?',
    set: { you: [0, 30], mates: [[-17, 24], [17, 24], [-22, 4], [7, 17]], screen: 4 } },
  /* Down one on the left block, back to the rim. 0 is your shot, 1 the kick out. */
  post: { clock: 8, set: { you: [-8, 8], mates: [[0, 28], [-18, 22], [17, 22], [22, 3]] } },
  /* A runout with one man back. 0 is going at him (a shot at the rim with him in
     front), 1 is the layup or the pass. */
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
function roleOf(spec){ return ROLES[spec && spec.you && spec.you.pos] || 'wing'; }
function movesOf(st){ return MOVES[st.role]; }
function can(st, id){ var m = MOVES[st.role]; for (var i = 0; i < m.length; i++) if (m[i].id === id) return true; return false; }
/* where you start: a big on a set play starts on the block */
function setOf(kind, role){
  var K = KINDS[kind];
  return (role === 'big' && (kind === 'buzzer' || kind === 'clutch')) ? BIG_SET : K.set;
}

/* Which possession a card is, or null when it stays one press. */
function kindOf(card){
  if (!card) return null;
  if (card.id === 'clutch' || card.id === 'amclutch') return 'clutch';
  if (card.id === 'moment' && card.ctx && KINDS[card.ctx.m]) return card.ctx.m;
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
    kind: kind, seed: String(card.key || card.id) + ':' + (L.seed || ''),
    you: { n: L.name, rt: Object.assign({}, L.rt), pos: L.pos },
    mates: mates, opp: opp, look: ctx.look || null, home: !!ctx.home,
  };
}

/* ── the possession ───────────────────────────────────────────────────── */

function man(x, y, side, k){ return { x: x, y: y, vx: 0, vy: 0, side: side, k: k, bite: 0, air: 0 }; }
/* Where a defender stands on his man: between him and the rim, `gap` feet off. */
function guardSpot(m, gap){
  var dx = RIM.x - m.x, dy = RIM.y - m.y, d = Math.hypot(dx, dy) || 1;
  return { x: m.x + dx / d * Math.min(gap, d * 0.6), y: m.y + dy / d * Math.min(gap, d * 0.6) };
}

function start(spec){
  var K = KINDS[spec.kind], rt = spec.you.rt, role = roleOf(spec), S = setOf(spec.kind, role);
  var st = {
    spec: spec, kind: spec.kind, role: role, set: S, rng: rngOf(spec.seed), t: 0, clock: K.clock, tick: 0,
    off: [], def: [], ball: { at: 0, fly: null }, end: null, events: [], hist: [],
    cool: { cross: 0, burst: 0, stepback: 0, drop: 0, fake: 0 }, burst: 0, shooting: null, catchAt: null, passer: null,
    /* a move in progress carries you along its own path: { id, t, dur, vx, vy } */
    move: null, lastMove: null, backing: false,
    /* the legs: sprinting spends them, anything else gives them back */
    stamina: 1, tired: false, sprinting: false,
    /* a shot held on the way to the rim: { t, v } while you gather */
    gather: null,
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
    if (S.run) g = i === 0 ? { x: 0, y: 10 } : { x: o.x * 0.8, y: Math.min(H, o.y + 4) };
    else g = guardSpot(o, i === 0 ? 3 : 5);
    st.def.push(man(g.x, g.y, 'def', i));
  }
  if (S.run) st.off[0].vy = -12;
  st.swapAt = 1.8 + st.rm() * 1.4;
  /* the ball screen: the screener, the side he sets it on, and where he is in it */
  if (S.screen && role !== 'big') st.screen = { k: S.screen, side: st.rng() < 0.5 ? -1 : 1, phase: 'come', t: 0, at: 0, used: false, pos: null, hang: 0 };
  return st;
}

/* The defense's read of you is a beat late: it reacts to where you were. */
var REACT = 0.18;
function lagged(st){
  var n = Math.round((spec_react(st)) / DT), h = st.hist;
  return h.length > n ? h[h.length - 1 - n] : (h[0] || st.off[0]);
}
function spec_react(st){ return st.spec.look === 'chase' ? 0.1 : REACT - st.dq * 0.08; }

/* Who is guarding whom this tick, and where each defender wants to be. */
function defTargets(st){
  var you = st.off[0], ballMan = st.off[st.ball.at == null ? 0 : st.ball.at] || you;
  var look = st.spec.look, T = [], on = st.on, sc = st.screen;
  var beaten = st.ball.at === 0 && dist(you, RIM) < 15 && dist(st.def[on], RIM) > dist(you, RIM) + 1;
  /* the nearest other defender helps when you have beaten your man */
  var helper = -1;
  if (beaten) { var best = 1e9; for (var i = 0; i < 5; i++) { if (i === on) continue; var d = dist(st.def[i], you); if (d < best) { best = d; helper = i; } } }
  for (var j = 0; j < 5; j++) {
    /* whose man he is: after a switch the screener's man has you, and yours has the screener */
    var mi = j === on ? 0 : (on !== 0 && j === 0) ? on : j;
    var o = st.off[mi], gap = mi === (st.ball.at == null ? -1 : st.ball.at) ? (look === 'chase' ? 2 : 3) : (look === 'switch' ? 4 : 6);
    var tg = guardSpot(mi === 0 ? lagged(st) : o, gap);
    if (mi !== 0 && st.ball.at === 0) {
      /* off the ball, sag toward the ball: the farther from it, the more */
      var dBall = dist(o, ballMan);
      tg = { x: tg.x + (ballMan.x - tg.x) * clamp(dBall / 60, 0, 0.35), y: tg.y + (ballMan.y - tg.y) * clamp(dBall / 60, 0, 0.35) };
    }
    if (st.set.run && j !== 0 && st.t < 2.5) tg = { x: o.x * 0.8, y: Math.min(H, o.y + 3) };
    if (j === helper) tg = { x: you.x + (RIM.x - you.x) * 0.25, y: you.y + (RIM.y - you.y) * 0.25 };
    if (look === 'double' && j === 1 && st.ball.at === 0 && you.y < 32) tg = { x: you.x + 2.5, y: you.y - 1.5 };
    if (look === 'drop' && j === 4 && j !== on) tg = { x: 0, y: 9 };
    /* the screener's man shows on a screen he is not dropping or switching: a step out at you, then back */
    if (sc && j === sc.k && j !== on && look !== 'drop' && sc.phase === 'set' && st.ball.at === 0 && j !== helper) tg = { x: tg.x + (you.x - tg.x) * 0.3, y: tg.y + (you.y - tg.y) * 0.3 };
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
   pass: mate index 1..4, shoot: { rel, green } on the release (the court's
   hold meter judges the release, as it always has), move: a move's id,
   sprint: true while Sprint is held, hold: true while Shoot is held }. */
function step(st, input){
  if (st.end) return st;
  input = input || {};
  var you = st.off[0], r = st.rng;
  st.t += DT; st.tick++; st.clock -= DT;
  for (var ck in st.cool) st.cool[ck] = Math.max(0, st.cool[ck] - DT);
  st.burst = Math.max(0, st.burst - DT);
  for (var b = 0; b < 5; b++) { st.def[b].bite = Math.max(0, st.def[b].bite - DT); st.def[b].air = Math.max(0, st.def[b].air - DT); }

  /* the ball in the air */
  if (st.ball.fly) {
    var f = st.ball.fly;
    f.t += DT;
    if (f.pick != null && f.t >= f.pickT) { finish(st, { kind: 'turnover', how: 'picked', by: f.pick, after: 'pass' }); return st; }
    if (f.t >= f.dur) { st.ball = { at: f.to, fly: null }; st.catchAt = st.t; st.catchOpen = openOf(st, st.off[f.to]); st.events.push({ t: st.t, kind: 'catch', who: f.to }); }
  }

  /* you */
  var stick = input.stick || [0, 0], sx = clamp(+stick[0] || 0, -1, 1), sy = clamp(+stick[1] || 0, -1, 1);
  var mag = Math.min(1, Math.hypot(sx, sy));
  var mv = input.move && can(st, input.move) && !st.move ? input.move : null;
  if (mv === 'burst' && st.cool.burst === 0) { st.burst = 0.7; st.cool.burst = 2; st.events.push({ t: st.t, kind: 'burst' }); }
  if (mv && mv !== 'burst' && mv !== 'cross' && st.ball.at === 0 && st.cool[mv] === 0) {
    if (moveOf(st, mv, sx)) return st;
  }
  if (mv === 'cross' && st.cool.cross === 0 && st.ball.at === 0) { if (crossOf(st, sx, sy, mag)) return st; }
  /* SPRINT is held, and the legs run out: about two and a half seconds flat
     out, then a breather before they come back */
  var spr = !!input.sprint && !st.tired && st.stamina > 0 && mag > 0.3 && !st.move;
  if (spr) { st.stamina = Math.max(0, st.stamina - DT / 2.6); if (!st.sprinting) st.events.push({ t: st.t, kind: 'burst', held: true }); if (st.stamina === 0) st.tired = true; }
  else { st.stamina = Math.min(1, st.stamina + DT / 5); if (st.tired && st.stamina > 0.35) st.tired = false; }
  st.sprinting = spr;
  var vmax = st.vmax * (st.burst > 0 || spr ? 1.35 : 1) * (st.ball.at === 0 ? 1 : 1.08);
  var d0 = st.def[st.on];
  /* BACKING DOWN: a big with the ball, driving into the man in front of him
     on the block, moves him. Slowly, and as fast as his strength says. */
  var toRim = (sy > 0.3) && st.ball.at === 0 && st.role === 'big';
  st.backing = toRim && !st.move && dist(d0, you) < 3.4 && dist(d0, RIM) < dist(you, RIM) && dist(you, RIM) < 18 && d0.bite === 0 && d0.air === 0;
  if (st.backing && !st.wasBacking) st.events.push({ t: st.t, kind: 'backdown' });
  st.wasBacking = st.backing;
  /* THE GATHER: Shoot held on the way to the rim is a finish, not a pull up.
     You pick the ball up and keep going at the rim while the meter fills. */
  var hold = !!input.hold && st.ball.at === 0 && !st.ball.fly;
  if (hold && !st.gather && !st.move && !st.backing) {
    var gR = dist(you, RIM), gv = (you.vx * (RIM.x - you.x) + you.vy * (RIM.y - you.y)) / (gR || 1);
    if (gR < 13 && gR > 3 && gv > 5) { st.gather = { t: 0, v: Math.max(9, gv) }; st.events.push({ t: st.t, kind: 'gather' }); }
  }
  if (st.gather && !hold && !input.shoot) st.gather = null;
  if (st.move) {
    /* a move carries you along its own path; the stick waits */
    var M = st.move;
    you.vx = M.vx; you.vy = M.vy; you.x += M.vx * DT; you.y += M.vy * DT;
    M.t += DT;
    if (M.t >= M.dur) { st.lastMove = { id: M.id, at: st.t, bit: M.bit }; st.move = null; you.vx *= 0.4; you.vy *= 0.4; }
  } else if (st.gather) {
    var G = st.gather, gd = dist(you, RIM);
    G.t += DT;
    if (gd > 2.6) moveToward(you, { x: RIM.x + (you.x - RIM.x) / gd * 2.6, y: RIM.y + (you.y - RIM.y) / gd * 2.6 }, G.v, 40);
    else { you.vx *= 0.6; you.vy *= 0.6; }
  } else if (st.backing) {
    var push = clamp(0.35 + (st.strength - 60) * 0.012 - st.dq * 0.25, 0.1, 0.75);
    var bv = 3 + 6 * push;
    moveToward(you, { x: you.x + (RIM.x - you.x), y: you.y + (RIM.y - you.y) }, bv, 30);
  } else {
    /* y on the stick is toward the rim, which is down the floor */
    moveToward(you, { x: you.x + sx * vmax, y: you.y - sy * vmax }, vmax * Math.max(mag, 0.0001) || 0.0001, 70);
    if (mag < 0.05 && !st.set.run) { you.vx *= 0.7; you.vy *= 0.7; }
  }
  st.hist.push({ x: you.x, y: you.y });
  if (st.hist.length > 120) st.hist.shift();

  /* the defense */
  var T = defTargets(st), scr = st.screen;
  for (var i = 0; i < 5; i++) {
    var d = st.def[i];
    if (d.bite > 0 || d.air > 0) { d.vx *= 0.7; d.vy *= 0.7; d.x += d.vx * DT; d.y += d.vy * DT; continue; }
    /* backed down, he gives ground at your pace: he stays on your chest */
    if (i === 0 && st.backing) { var g0 = guardSpot(you, 2.3); d.vx = (g0.x - d.x) / DT * 0.5; d.vy = (g0.y - d.y) / DT * 0.5; d.x += (g0.x - d.x) * 0.5; d.y += (g0.y - d.y) * 0.5; continue; }
    /* a big switched onto you is a step slow; a man running into a screen is hung up on it */
    var spd = 13 * (1 + st.dq * 0.1) * (i === st.on ? (st.on !== 0 ? 0.92 : 1.02) : 0.95);
    var hung = scr && scr.phase === 'set' && i === st.on && i !== scr.k && scr.hang < (st.spec.look === 'chase' ? 0.25 : 0.6) && dist(d, st.off[scr.k]) < 3.4;
    if (hung) { scr.hang += DT; spd *= 0.35; }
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
  if (scr && scr.phase === 'set' && st.on !== scr.k && scr.hang < (st.spec.look === 'chase' ? 0.25 : 0.6)) {
    var sm = st.off[scr.k], dm = st.def[st.on], sdx = dm.x - sm.x, sdy = dm.y - sm.y, sdd = Math.hypot(sdx, sdy);
    if (sdd > 0 && sdd < 2.6) { dm.x = sm.x + sdx / sdd * 2.6; dm.y = sm.y + sdy / sdd * 2.6; }
  }
  matesMove(st);
  for (var a = 0; a < 5; a++) for (var c = 0; c < 5; c++) separate(st.off[a], st.def[c], 2.2);

  /* out of bounds is a turnover */
  if (Math.abs(you.x) > W || you.y < 0 || you.y > H) { if (st.ball.at === 0) { finish(st, { kind: 'turnover', how: 'out', after: 'dribble' }); return st; } you.x = clamp(you.x, -W, W); you.y = clamp(you.y, 0, H); }

  /* a defender on the ball can pick a loose dribble */
  if (st.ball.at === 0 && !st.ball.fly) {
    var d1 = st.def[0], dd = dist(d1, you);
    for (var k = 0; k < 5; k++) if (dist(st.def[k], you) < dd) { d1 = st.def[k]; dd = dist(d1, you); }
    /* only a man in front of you, between you and the rim, can reach it */
    if (dd < 2.4 && d1.bite === 0 && dist(d1, RIM) < dist(you, RIM)) {
      var away = (you.vx * (you.x - d1.x) + you.vy * (you.y - d1.y)) > 0;
      /* about one steal in twelve drives into a set defense: real handlers lose it rarely */
      var rate = 0.07 * (1 + st.dq) * (1 - (st.handle - 50) / 100) * (away ? 0.5 : 1) * (st.backing ? 0.35 : st.role === 'big' && dist(you, RIM) < 16 ? 0.5 : 1) * (st.sprinting ? 1.3 : 1);
      /* a big on the block keeps the ball high and his body between; backing down, more so */
      if (r() < rate * DT) { finish(st, { kind: 'turnover', how: 'stripped', by: d1.k, after: 'dribble' }); return st; }
    }
  }

  /* a pass */
  if (input.pass && st.ball.at === 0 && !st.ball.fly && st.off[input.pass]) {
    var to = st.off[input.pass], from = { x: you.x, y: you.y }, len = dist(from, to), dur = len / 40 + 0.12;
    var pick = null, pickT = 0, L = lanes(st, input.pass);
    for (var q = 0; q < L.length; q++) if (r() < L[q].p) { pick = L[q].k; pickT = dur * L[q].u; break; }
    st.ball = { at: null, fly: { from: 0, to: input.pass, t: 0, dur: dur, pick: pick, pickT: pickT } };
    st.passer = 0; st.passOpen = openOf(st, to);
    st.events.push({ t: st.t, kind: 'pass', to: input.pass });
    return st;
  }

  /* your shot: the release is the court's hold meter */
  if (input.shoot && st.ball.at === 0 && !st.ball.fly) {
    var rel = clamp(+input.shoot.rel || 0, -1, 1), z = zoneOf(you), op = openOf(st, you);
    /* let go inside nine feet on a gather, the last steps carry you to the rim */
    if (st.gather && dist(you, RIM) < 9.5) z = 'rim';
    var sh = { kind: 'shot', who: 0, zone: z, open: op, rel: rel, green: !!input.shoot.green, at: { x: you.x, y: you.y }, front: frontOf(st, you) };
    /* a big's shot from the post is a hook: it goes up over the man, not through him */
    /* a shot on the way to the rim is a finish: a layup, a dunk when nobody is
       in front and the legs are there, a floater when it goes up early */
    var toRimV = (you.vx * (RIM.x - you.x) + you.vy * (RIM.y - you.y)) / (dist(you, RIM) || 1);
    if (st.gather || (z === 'rim' && toRimV > 4)) { sh.drive = true; sh.fin = z !== 'rim' ? 'floater' : (st.finish >= 72 && !sh.front) ? 'dunk' : 'layup'; }
    st.gather = null;
    if (!sh.fin && st.role === 'big' && dist(you, RIM) < 14 && z !== 'rim') sh.hook = true;
    /* the shot off a move: a step back, a drop step, a fake (or in the middle of one) */
    var lm = st.move ? { id: st.move.id, bit: st.move.bit } : (st.lastMove && st.t - st.lastMove.at < 0.9 ? st.lastMove : null);
    if (lm) { sh.off = lm.id; sh.bit = !!lm.bit; }
    finish(st, sh);
    return st;
  }

  /* a teammate with the ball shoots: on the catch if he is open, at the rim if not */
  if (st.ball.at > 0 && st.catchAt != null) {
    var mt = st.off[st.ball.at], wait = st.t - st.catchAt, now = openOf(st, mt);
    /* open on the catch, he lets it go in a quarter second, and the closeout
       only half counts; covered, he puts it on the floor and goes at the rim */
    var opn = st.catchOpen >= 0 ? 0.6 * st.catchOpen + 0.4 * now : now;
    /* a cutter or a roller hit in stride at the rim: the pass that found him open still counts */
    if (dist(mt, RIM) < 6 && st.passOpen != null) opn = Math.max(opn, 0.5 * st.passOpen + 0.5 * now);
    if ((wait > 0.25 && st.catchOpen >= 0) || wait > 1.6 || dist(mt, RIM) < 5) {
      finish(st, { kind: 'shot', who: st.ball.at, zone: zoneOf(mt), open: opn, rel: 0, green: false, at: { x: mt.x, y: mt.y }, passOpen: st.passOpen });
      return st;
    }
  }

  if (st.clock <= 0) finish(st, { kind: 'clock', after: st.ball.at === 0 ? 'dribble' : 'pass' });
  return st;
}
/* THE DRIBBLE MOVE reads the stick. Sideways is a crossover: a hard step that
   way. Into a man on your chest is a spin around him. At rest is a
   hesitation: nothing moves but him, if he buys it. The handle decides how
   often he does. Returns true when it ended the possession. */
function crossOf(st, sx, sy, mag){
  var you = st.off[0], r = st.rng, f0 = nearestFront(st), dd = f0 ? dist(f0, you) : 99, near = dd < 5;
  var infront = f0 && dist(f0, RIM) < dist(you, RIM);
  var p = clamp(0.35 + (st.handle - 60) * 0.012 - st.dq * 0.2, 0.1, 0.8);
  var as = mag < 0.25 ? 'hesi' : (sy > 0.55 && Math.abs(sx) < 0.6 && infront && dd < 3.8) ? 'spin' : 'cross';
  var side = Math.abs(sx) > 0.2 ? (sx > 0 ? 1 : -1) : (f0 && you.x < f0.x ? -1 : 1);
  var bit = !!(near && r() < p * (as === 'hesi' ? 0.85 : 1));
  st.cool.cross = 1.1;
  st.events.push({ t: st.t, kind: 'cross', as: as, bit: bit });
  if (as === 'spin') {
    var tx = f0.x + side * 2.7 + (RIM.x - f0.x) * 0.2, ty = f0.y + (RIM.y - f0.y) * 0.25, dur = 0.3;
    if (bit) f0.bite = 0.5;
    st.move = { id: 'cross', as: as, t: 0, dur: dur, vx: (tx - you.x) / dur, vy: (ty - you.y) / dur, bit: bit };
  } else if (as === 'hesi') {
    if (bit) f0.bite = 0.45;
    st.move = { id: 'cross', as: as, t: 0, dur: 0.16, vx: you.vx * 0.25, vy: you.vy * 0.25, bit: bit };
  } else {
    /* he leans the way you were going, and you are gone the other way */
    if (bit) { f0.bite = 0.5; f0.x -= side * 1.2; }
    st.move = { id: 'cross', as: as, t: 0, dur: 0.16, vx: side * 15, vy: you.vy * 0.6, bit: bit };
  }
  if (!bit && dd < 2.5 && r() < (as === 'spin' ? 0.1 : 0.08)) { finish(st, { kind: 'turnover', how: 'stripped', by: f0.k, after: 'dribble' }); return true; }
  return false;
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
      if (sc.phase === 'come') {
        /* beside the man on you, square to your path to the rim, on his side */
        var ux = RIM.x - you.x, uy = RIM.y - you.y, un = Math.hypot(ux, uy) || 1, px = -uy / un, py = ux / un;
        if (px * sc.side < 0) { px = -px; py = -py; }
        st.home[sc.k - 1] = { x: dOn.x + px * 2.7, y: dOn.y + py * 2.7 };
        if (dist(s, st.home[sc.k - 1]) < 1.3) { sc.phase = 'set'; sc.at = st.t; sc.pos = { x: s.x, y: s.y }; st.home[sc.k - 1] = sc.pos; st.events.push({ t: st.t, kind: 'screen', side: sc.side }); }
        else if (dR < 15 || sc.t > 4) sc.phase = 'roll';
      } else if (sc.phase === 'set') {
        if (dist(you, s) < 5) sc.used = true;
        if (sc.used && st.spec.look === 'switch' && st.on === 0) { st.on = sc.k; st.events.push({ t: st.t, kind: 'switch' }); }
        if ((sc.used && (dist(you, s) > 6 || st.t - sc.at > 1.4)) || st.t - sc.at > 2.4) sc.phase = 'roll';
      }
      if (sc.phase === 'roll' && !sc.rolled) { sc.rolled = true; st.home[sc.k - 1] = { x: (you.x >= 0 ? -1 : 1) * 3.5, y: 7.5 }; st.events.push({ t: st.t, kind: 'roll' }); }
    }
    if (!st.drove && st.t > 0.4 && dR < 16 && st.role !== 'big') {
      st.drove = true;
      var side = you.x >= 0 ? 1 : -1;
      for (j = 1; j < 5; j++) {
        h = st.home[j - 1];
        if ((sc && j === sc.k) || dist(h, RIM) < 14 || h.y < 12) continue;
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
    if (!S.run && !(sc && j === sc.k && sc.phase === 'come')) {
      /* working to get open: a step in and a pop back out, a shuffle along the arc */
      var mo = st.mo[j - 1], out = dist(h, RIM) > 14;
      if (st.t >= mo.next && !(st.ball.fly && st.ball.fly.to === j)) {
        mo.ph = 1 - mo.ph; mo.next = st.t + 0.7 + st.rm() * 1.1;
        var hx = RIM.x - h.x, hy = RIM.y - h.y, hn = Math.hypot(hx, hy) || 1, ain = out ? (mo.ph ? 2.5 + st.rm() * 1.5 : -0.5) : 0, bs2 = (st.rm() * 2 - 1) * (out ? 2 : 1.6);
        hx /= hn; hy /= hn;
        mo.ox = hx * ain - hy * bs2; mo.oy = hy * ain + hx * bs2;
      }
      jog = dist(o, h) < 5;
      tgt.x += mo.ox; tgt.y += mo.oy;
      /* and room for you when you dribble at him */
      var dy2 = dist(you, tgt);
      if (mine && dy2 < 11 && dy2 > 0.1 && j !== st.cutter && !(sc && j === sc.k)) { tgt.x += (tgt.x - you.x) / dy2 * (11 - dy2) * 0.7; tgt.y += (tgt.y - you.y) / dy2 * (11 - dy2) * 0.7; }
      tgt.x = clamp(tgt.x, -23.5, 23.5); tgt.y = clamp(tgt.y, 2, 45);
    }
    if (st.ball.at === j && st.catchAt != null && st.t - st.catchAt > 0.45 && openOf(st, o) < 0) { tgt = { x: o.x * 0.7, y: Math.max(6, o.y - 8) }; jog = false; }
    moveToward(o, tgt, (sc && j === sc.k) || j === st.cutter ? 14 : jog ? 7 : 12, 35);
  }
}

/* A MOVE: a step back, a drop step or a fake. Each one is a short committed
   path (the stick waits until it ends) and a read by the man on you: he bites
   or he does not, as the ratings say. Returns true when the move ended it. */
function moveOf(st, id, sx){
  var you = st.off[0], r = st.rng, d0 = nearestFront(st), near = d0 && dist(d0, you) < 5;
  var ev = { t: st.t, kind: id, bit: false };
  if (id === 'stepback') {
    /* back away from him: off his chest and away from the rim */
    var from = d0 && dist(d0, you) < 7 ? d0 : RIM, ax = you.x - from.x, ay = you.y - from.y, n = Math.hypot(ax, ay) || 1;
    var p = clamp(0.4 + (st.handle - 60) * 0.012 - st.dq * 0.2, 0.15, 0.85);
    ev.bit = !!(near && r() < p);
    if (ev.bit) d0.bite = 0.35;
    st.move = { id: id, t: 0, dur: 0.3, vx: ax / n * 14, vy: ay / n * 14, bit: ev.bit };
    st.cool.stepback = 1.4;
  } else if (id === 'drop') {
    /* around him to the side the stick points (baseline when it is at rest), sealing him on your back */
    var side = Math.abs(sx) > 0.2 ? (sx > 0 ? 1 : -1) : (you.x >= 0 ? 1 : -1);
    var tx, ty;
    if (d0 && near) { tx = d0.x + side * 2.6 + (RIM.x - d0.x) * 0.25; ty = d0.y + (RIM.y - d0.y) * 0.35; }
    else { tx = you.x + (RIM.x - you.x) * 0.3 + side * 1.5; ty = you.y + (RIM.y - you.y) * 0.3; }
    var dx = tx - you.x, dy = ty - you.y, dd = Math.hypot(dx, dy) || 1, dur = 0.36;
    var p2 = clamp(0.4 + (st.finish - 60) * 0.012 - st.dq * 0.2, 0.15, 0.85);
    ev.bit = !!(near && r() < p2);
    if (ev.bit) d0.bite = 0.55;
    else if (near && r() < 0.1) { st.events.push(ev); finish(st, { kind: 'turnover', how: 'charge', by: d0.k, after: 'dribble' }); return true; }
    st.move = { id: id, t: 0, dur: dur, vx: dx / dur, vy: dy / dur, bit: ev.bit };
    st.cool.drop = 1.5;
  } else if (id === 'fake') {
    /* the ball goes up and comes down: anyone close who leaves his feet is out of it */
    var p3 = clamp(0.35 + (st.iq - 60) * 0.012 - st.dq * 0.15, 0.1, 0.8);
    for (var i = 0; i < 5; i++) { var d = st.def[i]; if (dist(d, you) < 5 && r() < p3 * (d === d0 ? 1 : 0.6)) { d.air = 0.75; ev.bit = true; } }
    st.move = { id: id, t: 0, dur: 0.32, vx: 0, vy: 0, bit: ev.bit };
    st.cool.fake = 1.0;
  }
  st.events.push(ev);
  return false;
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
    else v = openOf(st, o) * laneSafe(st, j);
    if (v > bv) { bv = v; best = j; }
  }
  return best;
}

/* THE PASSING LANE to a teammate: every defender who could jump it, with the
   chance he does. A defender sitting in the lane can; one a step off it
   cannot; the receiver's own man, playing behind him, rarely gets there. The
   court can draw this (a lane that is not safe), and the bots read it. */
function lanes(st, toK){
  var from = st.off[0], to = st.off[toK], len = dist(from, to), out = [];
  for (var q = 0; q < 5; q++) {
    var dq = st.def[q], u = clamp(((dq.x - from.x) * (to.x - from.x) + (dq.y - from.y) * (to.y - from.y)) / (len * len || 1), 0, 1);
    var px = from.x + (to.x - from.x) * u, py = from.y + (to.y - from.y) * u, off = Math.hypot(dq.x - px, dq.y - py);
    if (off < 1.6 && u > 0.15 && u < 0.92) out.push({ k: q, u: u, p: 0.45 * (1 - off / 1.6) * (1 + st.dq) * (q === toK ? 0.4 : 1) });
  }
  return out;
}
/* How safe a pass is, 0 (it will be picked) to 1 (nobody can get to it). */
function laneSafe(st, toK){ var p = 1; lanes(st, toK).forEach(function(l){ p *= 1 - l.p; }); return p; }
/* Is a defender in front of him at the rim (for the poster: going at the big)? */
function frontOf(st, m){
  for (var i = 0; i < 5; i++) { var d = st.def[i]; if (!d.air && dist(d, m) < 4.5 && dist(d, RIM) < dist(m, RIM)) return true; }
  return false;
}

/* WHAT HAPPENED, AS THE CARD'S ANSWER. Returns { i, extra } for C.choose.
   Your shot's touch is the release and how open you were; a teammate's is
   how open the man you found was. A ball that never got to a shot is lost. */
/* WHAT A SHOT IS WORTH, by where it went up. The card's words say the
   number (C.choose reads extra.pts), so a pull-up three is never "two". */
var PTS = { three: 3, mid: 2, rim: 2 };
function answerOf(card, st){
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
  if (kind === 'poster' && e.kind === 'shot' && e.who === 0 && e.zone !== 'rim') touch = clamp(touch - 0.8, -1, 1);
  /* a step back buys space and costs balance: the jumper off it is a harder one */
  if (e.kind === 'shot' && e.who === 0 && e.off === 'stepback') touch = clamp(touch - 0.15, -1, 1);
  if (e.kind === 'shot' && e.who === 0 && e.fin === 'floater') touch = clamp(touch - 0.1, -1, 1);
  var extra = { touch: green ? 1 : touch };
  if (green) extra.green = true;
  if (lost) extra.lost = true;
  if (e.kind === 'shot' && PTS[e.zone]) extra.pts = PTS[e.zone];
  return { i: i, extra: extra, end: e };
}

/* ── bots, for the checks ─────────────────────────────────────────────── */
/* A bot reads the state and returns an input. `rel` is how good its release
   is when it shoots (the hold meter is the court's, so a bot names its own). */
var bots = {
  /* drives at the rim, kicks to the open man when help comes, shoots when open */
  decent: function(rel){ return function(st){
    var you = st.off[0], op = openOf(st, you), dRim = dist(you, RIM);
    if (st.ball.at !== 0) return {};
    var helped = false;
    for (var i = 1; i < 5; i++) if (dist(st.def[i], you) < 5) helped = true;
    if (helped || (st.spec.look === 'double' && st.t > 0.8)) { var best = 0, bo = -2; for (var j = 1; j < 5; j++) { var o = openOf(st, st.off[j]) * laneSafe(st, j); if (o > bo) { bo = o; best = j; } } if (bo > 0.1) return { pass: best }; }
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

var api = { defTargets: defTargets, nearestFront: nearestFront, lanes: lanes, laneSafe: laneSafe, passTarget: passTarget, ROLES: ROLES, MOVES: MOVES, roleOf: roleOf, movesOf: movesOf, KINDS: KINDS, kindOf: kindOf, specOf: specOf, start: start, step: step, answerOf: answerOf, PTS: PTS, bots: bots, play: play, zoneOf: zoneOf, openOf: openOf, RIM: RIM, DT: DT };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (root) root.RTF_POSSESSION = api;
})(typeof window !== 'undefined' ? window : null);
