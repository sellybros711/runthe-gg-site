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
 * window.RTF_POSSESSION (and module.exports): KINDS, kindOf(card), specOf(C,
 * L, card), start(spec), step(st, input), answerOf(card, st), bots, zoneOf,
 * openOf, RIM.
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
    set: { you: [0, 30], mates: [[-17, 24], [17, 24], [-22, 4], [9, 7]] } },
  /* Down one on the left block, back to the rim. 0 is your shot, 1 the kick out. */
  post: { clock: 8, set: { you: [-8, 8], mates: [[0, 28], [-18, 22], [17, 22], [22, 3]] } },
  /* A runout with one man back. 0 is going at him (a shot at the rim with him in
     front), 1 is the layup or the pass. */
  poster: { clock: 6, set: { you: [0, 38], mates: [[-14, 42], [14, 44], [-20, 46], [20, 46]], run: true } },
  /* Game 7 or a tournament tie: four plays (the three, the drive, the fadeaway,
     the open man), read off what you did. */
  clutch: { clock: 9, set: { you: [0, 30], mates: [[-17, 24], [17, 24], [-22, 4], [9, 7]] } },
};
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

function man(x, y, side, k){ return { x: x, y: y, vx: 0, vy: 0, side: side, k: k, bite: 0 }; }
/* Where a defender stands on his man: between him and the rim, `gap` feet off. */
function guardSpot(m, gap){
  var dx = RIM.x - m.x, dy = RIM.y - m.y, d = Math.hypot(dx, dy) || 1;
  return { x: m.x + dx / d * Math.min(gap, d * 0.6), y: m.y + dy / d * Math.min(gap, d * 0.6) };
}

function start(spec){
  var K = KINDS[spec.kind], rt = spec.you.rt;
  var st = {
    spec: spec, kind: spec.kind, rng: rngOf(spec.seed), t: 0, clock: K.clock, tick: 0,
    off: [], def: [], ball: { at: 0, fly: null }, end: null, events: [], hist: [],
    cool: { cross: 0, burst: 0 }, burst: 0, shooting: null, catchAt: null, passer: null,
    /* how you move: speed and handle off your ratings */
    vmax: 13 + (rt.ath - 60) * 0.12, handle: ((rt.pla || 60) + (rt.ath || 60)) / 2,
    dq: clamp((spec.opp - 75) / 20, -0.5, 0.5),
  };
  st.off.push(man(K.set.you[0], K.set.you[1], 'off', 0));
  K.set.mates.forEach(function(p, i){ st.off.push(man(p[0], p[1], 'off', i + 1)); });
  /* a defender on every man; on a runout only one is back, the rest trail */
  for (var i = 0; i < 5; i++) {
    var o = st.off[i], g;
    if (K.set.run) g = i === 0 ? { x: 0, y: 10 } : { x: o.x * 0.8, y: Math.min(H, o.y + 4) };
    else g = guardSpot(o, i === 0 ? 3 : 5);
    st.def.push(man(g.x, g.y, 'def', i));
  }
  if (K.set.run) st.off[0].vy = -12;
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
  var K = KINDS[st.kind], look = st.spec.look, T = [];
  var beaten = st.ball.at === 0 && dist(you, RIM) < 15 && dist(st.def[0], RIM) > dist(you, RIM) + 1;
  /* the nearest other defender helps when you have beaten your man */
  var helper = -1;
  if (beaten) { var best = 1e9; for (var i = 1; i < 5; i++) { var d = dist(st.def[i], you); if (d < best) { best = d; helper = i; } } }
  for (var j = 0; j < 5; j++) {
    var o = st.off[j], gap = j === (st.ball.at == null ? -1 : st.ball.at) ? (look === 'chase' ? 2 : 3) : (look === 'switch' ? 4 : 6);
    var tg = guardSpot(j === 0 ? lagged(st) : o, gap);
    if (j !== 0 && st.ball.at === 0) {
      /* off the ball, sag toward the ball: the farther from it, the more */
      var dBall = dist(o, ballMan);
      tg = { x: tg.x + (ballMan.x - tg.x) * clamp(dBall / 60, 0, 0.35), y: tg.y + (ballMan.y - tg.y) * clamp(dBall / 60, 0, 0.35) };
    }
    if (K.set.run && j !== 0 && st.t < 2.5) tg = { x: o.x * 0.8, y: Math.min(H, o.y + 3) };
    if (j === helper) tg = { x: you.x + (RIM.x - you.x) * 0.25, y: you.y + (RIM.y - you.y) * 0.25 };
    if (look === 'double' && j === 1 && st.ball.at === 0 && you.y < 32) tg = { x: you.x + 2.5, y: you.y - 1.5 };
    if (look === 'drop' && j === 4) tg = { x: 0, y: 9 };
    T.push(tg);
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
    best = Math.min(best, dd * front);
  }
  return clamp((best - 3) / 4, 0, 1) * 2 - 1;
}

function finish(st, end){ st.end = end; st.events.push({ t: st.t, kind: 'end', end: end }); }

/* ONE TICK. input: { stick: [x, y] (-1..1, y up the floor is toward the rim),
   pass: mate index 1..4, shoot: { rel, green } on the release (the court's
   hold meter judges the release, as it always has), move: 'cross' | 'burst' }. */
function step(st, input){
  if (st.end) return st;
  input = input || {};
  var you = st.off[0], r = st.rng;
  st.t += DT; st.tick++; st.clock -= DT;
  st.cool.cross = Math.max(0, st.cool.cross - DT); st.cool.burst = Math.max(0, st.cool.burst - DT); st.burst = Math.max(0, st.burst - DT);
  for (var b = 0; b < 5; b++) st.def[b].bite = Math.max(0, st.def[b].bite - DT);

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
  if (input.move === 'burst' && st.cool.burst === 0) { st.burst = 0.7; st.cool.burst = 2; st.events.push({ t: st.t, kind: 'burst' }); }
  if (input.move === 'cross' && st.cool.cross === 0 && st.ball.at === 0) {
    st.cool.cross = 1.2;
    var d0 = st.def[0], near = dist(d0, you) < 5;
    var p = clamp(0.35 + (st.handle - 60) * 0.012 - st.dq * 0.2, 0.1, 0.8);
    var bit = near && r() < p;
    if (bit) { d0.bite = 0.5; d0.x += (d0.x > you.x ? 1 : -1) * 2.5; }
    st.events.push({ t: st.t, kind: 'cross', bit: bit });
    if (dist(d0, you) < 2.5 && !bit && r() < 0.08) { finish(st, { kind: 'turnover', how: 'stripped', by: 0, after: 'dribble' }); return st; }
  }
  var vmax = st.vmax * (st.burst > 0 ? 1.35 : 1) * (st.ball.at === 0 ? 1 : 1.08);
  /* y on the stick is toward the rim, which is down the floor */
  moveToward(you, { x: you.x + sx * vmax, y: you.y - sy * vmax }, vmax * Math.max(mag, 0.0001) || 0.0001, 45);
  if (mag < 0.05 && !KINDS[st.kind].set.run) { you.vx *= 0.8; you.vy *= 0.8; }
  st.hist.push({ x: you.x, y: you.y });
  if (st.hist.length > 120) st.hist.shift();

  /* the defense */
  var T = defTargets(st);
  for (var i = 0; i < 5; i++) {
    var d = st.def[i];
    if (d.bite > 0) { d.vx *= 0.7; d.vy *= 0.7; d.x += d.vx * DT; d.y += d.vy * DT; continue; }
    moveToward(d, T[i], 13 * (1 + st.dq * 0.1) * (i === 0 ? 1.02 : 0.95), 38);
  }
  /* teammates hold their spots, and a man with the ball goes to the rim if he is covered */
  for (var j = 1; j < 5; j++) {
    var o = st.off[j], spot = KINDS[st.kind].set.mates[j - 1];
    var tgt = { x: spot[0], y: KINDS[st.kind].set.run ? Math.max(14, spot[1] - st.t * 8) : spot[1] };
    if (st.ball.at === j && st.catchAt != null && st.t - st.catchAt > 0.45 && openOf(st, o) < 0) tgt = { x: o.x * 0.7, y: Math.max(6, o.y - 8) };
    moveToward(o, tgt, 12, 35);
  }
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
      var rate = 0.07 * (1 + st.dq) * (1 - (st.handle - 50) / 100) * (away ? 0.5 : 1);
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
    finish(st, { kind: 'shot', who: 0, zone: z, open: op, rel: rel, green: !!input.shoot.green, at: { x: you.x, y: you.y }, front: frontOf(st, you) });
    return st;
  }

  /* a teammate with the ball shoots: on the catch if he is open, at the rim if not */
  if (st.ball.at > 0 && st.catchAt != null) {
    var mt = st.off[st.ball.at], wait = st.t - st.catchAt, now = openOf(st, mt);
    /* open on the catch, he lets it go in a quarter second, and the closeout
       only half counts; covered, he puts it on the floor and goes at the rim */
    var opn = st.catchOpen >= 0 ? 0.6 * st.catchOpen + 0.4 * now : now;
    if ((wait > 0.25 && st.catchOpen >= 0) || wait > 1.6 || dist(mt, RIM) < 5) {
      finish(st, { kind: 'shot', who: st.ball.at, zone: zoneOf(mt), open: opn, rel: 0, green: false, at: { x: mt.x, y: mt.y }, passOpen: st.passOpen });
      return st;
    }
  }

  if (st.clock <= 0) finish(st, { kind: 'clock', after: st.ball.at === 0 ? 'dribble' : 'pass' });
  return st;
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
  for (var i = 0; i < 5; i++) { var d = st.def[i]; if (dist(d, m) < 4.5 && dist(d, RIM) < dist(m, RIM)) return true; }
  return false;
}

/* WHAT HAPPENED, AS THE CARD'S ANSWER. Returns { i, extra } for C.choose.
   Your shot's touch is the release and how open you were; a teammate's is
   how open the man you found was. A ball that never got to a shot is lost. */
function answerOf(card, st){
  var e = st.end, kind = st.kind;
  if (!e) return null;
  /* How much the man on you counts. Going at the big on a poster IS the play,
     and the post is a shot through contact, so those lean on the release. */
  var wOpen = kind === 'poster' && e.front ? 0 : kind === 'post' ? 0.25 : 0.4;
  var shotT = function(){ return clamp((1 - wOpen) * e.rel + wOpen * e.open, -1, 1); };
  var mateT = function(){ return clamp(0.9 * e.open, -1, 1); };
  var green = e.kind === 'shot' && e.who === 0 && e.green && e.rel >= 1 && e.open > -0.3;
  var lost = e.kind === 'turnover' || e.kind === 'clock';
  var passed = (e.kind === 'shot' && e.who > 0) || (lost && e.after === 'pass');
  var i;
  if (kind === 'clutch') i = passed ? 3 : e.kind === 'shot' ? { three: 0, rim: 1, mid: 2 }[e.zone] : 0;
  else if (kind === 'poster') i = (!passed && e.kind === 'shot' && e.zone === 'rim' && e.front) ? 0 : (!passed && lost ? 0 : 1);
  else i = passed ? 1 : 0;
  var touch = lost ? -1 : e.who > 0 ? mateT() : shotT();
  /* a runout is for the rim: pulling up from out there is a bad shot whatever the release */
  if (kind === 'poster' && e.kind === 'shot' && e.who === 0 && e.zone !== 'rim') touch = clamp(touch - 0.8, -1, 1);
  var extra = { touch: green ? 1 : touch };
  if (green) extra.green = true;
  if (lost) extra.lost = true;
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
    if (dRim < 5 || st.clock < 0.8) return { shoot: { rel: rel, green: rel >= 1 } };
    /* go at the rim, but around the man in front, not through him */
    var tg = { x: RIM.x, y: RIM.y }, d0 = st.def[0];
    /* on the block and on a runout you go through him: that is the play */
    if (st.kind !== 'post' && st.kind !== 'poster' && dist(d0, you) < 5 && dist(d0, RIM) < dRim) tg = { x: clamp(d0.x + (you.x >= d0.x ? 4 : -4), -20, 20), y: Math.max(5, d0.y) };
    var dx = tg.x - you.x, dy = you.y - tg.y, n = Math.hypot(dx, dy) || 1;
    return { stick: [dx / n, dy / n], move: st.t > 0.5 && st.t < 0.6 ? 'cross' : null };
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

var api = { lanes: lanes, laneSafe: laneSafe, KINDS: KINDS, kindOf: kindOf, specOf: specOf, start: start, step: step, answerOf: answerOf, bots: bots, play: play, zoneOf: zoneOf, openOf: openOf, RIM: RIM, DT: DT };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (root) root.RTF_POSSESSION = api;
})(typeof window !== 'undefined' ? window : null);
