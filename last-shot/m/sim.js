/* THE POSSESSION. A pure fixed-step sim: the scenario, the play and a seed
 * in, the whole possession out (outcome, reason, captions, and a frame list
 * the court plays back). No DOM, no Math.random, no clock but its own, so the
 * same three inputs give the same result anywhere.
 *
 * The rng is drawn in one order: the screen scheme first, then each risky
 * pass, then the shot, then their answer.
 *
 * THE READ (2026-11-26) draws nothing. At the decision moment (the throw of
 * the last pass, or the drawn shooter's own release when there is no pass)
 * the man with the ball weighs every option the drawing makes (reads.js)
 * against the defense as it stands and goes to the best one. So which passes
 * are thrown can change with the defense, and a pass thrown somewhere else
 * draws its risk roll (if it has any) in the same place the drawn pass would
 * have: the order stays scheme, risky passes, shot, answer. */
import { mulberry32 } from './rng.js?b=3ed8603e6d';
import { SCHEMES, ZONES, DEFENSES, SCHEME_NAMES, isZone } from './scenario.js?b=3ed8603e6d';
import { COURT, dist, toRim, zoneOf } from './court-geo.js?b=3ed8603e6d';
import { advanceRunner, advanceDefender, speedOf, separate, pinBehind, turnFace } from './motion.js?b=3ed8603e6d';
import { targetFor, screens, defenderOf, useScreen, settle } from './defense.js?b=3ed8603e6d';
import { shotQuality, openWord } from './shot.js?b=3ed8603e6d';
import { IDS, problems, planOf } from './playbook.js?b=3ed8603e6d';
import { optionsOf, hasReadOrder, deciderOf, laneRisk, choose, readCaption, readReason } from './reads.js?b=3ed8603e6d';

export const DT = 1 / 60;
const FRAME_EVERY = 2;

/* opt (both optional, both leave every other run exactly as it was):
 *   scheme   force the screen scheme ('switch', 'over', 'under'). It is still
 *            rolled first and then replaced, so every draw after it falls the
 *            same way (Test it, against one scheme).
 *   preview  run the play only as far as its steps go, with no shot, no
 *            bail-out and no result: the storyboard's Play frame. The play
 *            passed in is the steps up to the end of that frame. */
export function simulate(sc, play, seed, opt = {}) {
  const bad = problems(sc, play, { preview: !!opt.preview });
  if (bad.length) throw new Error('play cannot run: ' + bad.join(' '));
  const T = sc.tuning, rng = mulberry32(seed >>> 0);
  const rolled = rollDefense(rng(), T.zoneShare || 0);
  /* GO AT (the owner, 2026-11-13). The coach picks when the play starts; until
     then the handler holds the ball up top and everybody waits. The hold has
     nothing to decide, so the sim starts at goAt and the page plays the hold
     back fast. A play with no goAt goes at once, as every play did before. */
  const goAt = goAtOf(sc, play);
  const st = {
    clock: goAt, scheme: DEFENSES.includes(opt.scheme) ? opt.scheme : rolled, screened: {}, lastScreen: null,
    O: {}, X: [], ball: { holder: sc.handler, pos: null, flight: null }, k: -1, pass: null, shot: null,
    events: [], frames: [], end: null, bailPending: false, passes: [],
    /* the read: the options the drawing makes, and who decides (never in a preview) */
    options: opt.preview ? null : optionsOf(sc, play), decider: opt.preview ? null : deciderOf(sc, play), read: null, lock: null,
    /* the coach's own read order (play.reads): the options are numbered in it */
    ordered: !opt.preview && hasReadOrder(sc, play)
  };
  for (const id of IDS) st.O[id] = { id, arch: sc.roster[id].arch, pos: { ...play.spots[id] }, path: [], vel: { x: 0, y: 0 }, segEnds: 0, screen: null, pending: null };
  for (const [xid, man] of Object.entries(sc.matchups)) st.X.push({ id: xid, man, pos: null, aim: null, vel: { x: 0, y: 0 }, holdT: 0, underT: 0 });
  /* Placed once all five exist: a zone picks who takes the ball from the
     whole shape, so placing them one by one left the ball unguarded at the
     start (fixed 2026-11-13). Man to man reads only its own man. */
  for (const x of st.X) { x.pos = targetFor(x, st, T); x.aim = { ...x.pos }; }
  /* BUNCHED AT THE TIP (2026-12-10, from QA). With the five stacked close the
     defenders' spots overlap, and the first tick threw them apart (X5 jumped
     1.7 ft in one frame). They are set apart here, before the first frame, so
     everybody starts where he will stand. A floor with room moves nobody
     (and where two zone spots did overlap, only the first frame moved: every
     starter's outcome on every seed is what it was). */
  settle(IDS.map(id => st.O[id]), st.X, T);
  /* VARIETY (2026-11-17). The same play on the same defense ran the same
     animation every time: 7 runs to see them all. Each player now gets small
     quirks for the run, from a stream of their own off the seed (so the
     defense roll, the passes, the shot and the answer draw exactly as before,
     and a seed is still the same run): a cutter a few percent quicker or
     slower (never the man dribbling: a drawn clock burn takes the time the
     coach drew), a defender a touch slower or quicker to react and move. A
     storyboard preview has none, so the clipboard never wobbles. */
  {
    const J = T.jitter || {}, vr = mulberry32((seed ^ 0x9e3779b9) >>> 0), q = a => opt.preview ? 1 : 1 + (vr() * 2 - 1) * (a || 0);
    for (const id of IDS) st.O[id].vs = q(J.run);
    for (const x of st.X) { x.vs = q(J.def); x.vl = q(J.lag); }
  }
  const cap = (text, extra) => st.events.push({ t: round1(st.clock), kind: 'caption', text, ...extra });
  if (isZone(st.scheme)) cap('They are in a ' + SCHEME_NAMES[st.scheme], { slow: true });

  let tick = 0;
  frame(st);
  nextStep(sc, play, st, T, rng, cap);
  st.ctx = { sc, play, opt };
  while (!st.end) {
    tick++;
    if (advance(sc, play, st, T, rng, cap, opt)) break;
    if (tick % FRAME_EVERY === 0 || st.end) frame(st);
  }
  frame(st);
  if (opt.preview) return { seed: seed >>> 0, preview: true, scheme: st.scheme, schemeName: SCHEME_NAMES[st.scheme], endClock: round1(st.clock), events: st.events, frames: st.frames };
  const res = result(sc, play, st, seed);
  res.startClock = sc.clock; res.goAt = goAt;
  return res;
}

/* One tick of the possession. True when the loop should stop at once (the
   shot landed, or the ball was lost), with no frame for this tick. */
function advance(sc, play, st, T, rng, cap, opt) {
  // the ball
  if (st.shot) {
    st.shot.t += DT;
    if (st.shot.t >= st.shot.dur) { finish(sc, st, T, rng, cap); return true; }
  } else if (st.ball.flight) {
    const f = st.ball.flight; f.t += DT;
    const k = Math.min(1, f.t / f.dur);
    st.ball.pos = { x: f.a.x + (f.b.x - f.a.x) * k, y: f.a.y + (f.b.y - f.a.y) * k };
    if (k >= 1) catchBall(sc, play, st, T, rng, cap);
  } else if (st.pass && st.pass.releaseAt != null && st.clock <= st.pass.releaseAt + 1e-9) throwBall(st, T, rng, cap);
  if (st.end) return true;

  // the offense
  for (const id of IDS) {
    const p = st.O[id];
    if (st.lock === id) p.path = [];
    if (!p.path.length) { p.spd = 0; continue; }
    // the man with the ball keeps the pace the coach drew (a clock burn takes the time it took); cutters vary
    advanceRunner(p, DT, st.ball.holder === id ? T.dribbleSpeed : T.runSpeed * (p.vs || 1), T);
    if (!p.path.length && p.pending) { p.screen = p.pending; p.pending = null; }
  }
  for (const id of IDS) if (!st.O[id].path.length) st.O[id].vel = { x: 0, y: 0 };

  // the defense
  const ev = screens(st, T);
  if (ev) cap(ev.scheme === 'switch' ? 'Switch on the screen' : ev.scheme === 'over' ? 'Fought over the top' : 'Went under the screen', { slow: true });
  for (const x of st.X) {
    x.holdT = Math.max(0, x.holdT - DT); x.underT = Math.max(0, x.underT - DT);
    let aim = targetFor(x, st, T), hold = 0;
    // Fighting over the top: stuck on the screener's body until the hold runs out.
    const ls = st.lastScreen, scr = x.holdT > 0 && ls ? st.O[ls.screener] : null;
    if (scr) { const pin = pinBehind(x, scr.pos, T); aim = { x: aim.x * 0.3 + pin.x * 0.7, y: aim.y * 0.3 + pin.y * 0.7 }; hold = 0.5; }
    advanceDefender(x, aim, DT, T.defSpeed * (x.vs || 1), T.defLag * (x.vl || 1), hold, T);
  }
  separate(IDS.map(id => st.O[id]), st.X, T);
  if (!st.peek) animate(st, DT);

  st.clock = Math.max(0, st.clock - DT);
  if (!st.shot) stepCheck(sc, play, st, T, rng, cap);
  if (opt.preview) {
    // A frame is over once every step in it is done and the ball has landed.
    const done = st.run && st.run.every(r => r.state === 'done') && !st.ball.flight && !st.pass;
    if (done || st.clock <= 0) st.end = { outcome: 'preview', how: 'preview' };
    return false;
  }
  bailCheck(sc, st, T, rng, cap);
  return false;
}

function bailCheck(sc, st, T, rng, cap) {
  if (!st.shot && !st.end && st.clock <= sc.bailoutAt + 1e-9) {
    /* A shooter already in his gather lets it go at his release, not now:
       firing at the mark skipped the closeout and made a catch timed to
       3.0 the best look on the floor (fixed 2026-11-13). */
    if (st.ball.holder && !(st.release && st.release.who === st.ball.holder)) shoot(sc, st, T, rng, cap, st.ball.holder, true);
    else if (!st.ball.holder) st.bailPending = true;
  }
  if (!st.shot && !st.end && st.clock <= 0) end(st, 'lose', 'clock', cap, 'Time');
}

/* ---------- steps ----------
   The order rule is written out at the top of playbook.js. planOf() turns the
   drawing into start rules and route parts once; schedule() runs them every
   tick: it moves running steps along, then starts any step whose rule is met.
   st.run[i] is { state: 'wait' | 'run' | 'done', part, met, used }. */
function nextStep(sc, play, st, T, rng, cap) {
  if (!st.plan) {
    st.plan = planOf(sc, play);
    st.run = play.steps.map(() => ({ state: 'wait', part: -1, met: {}, thrown: false }));
    st.used = {};
    st.catchAt = {};
    st.uses = st.uses || [];
    st.release = null;
  }
  schedule(sc, play, st, T, rng, cap);
}

function stepCheck(sc, play, st, T, rng, cap) {
  if (!st.plan) return nextStep(sc, play, st, T, rng, cap);
  schedule(sc, play, st, T, rng, cap);
}

function schedule(sc, play, st, T, rng, cap) {
  for (let guard = 0; guard < 20 && !st.shot && !st.end; guard++) {
    let changed = false;
    st.plan.forEach((P, i) => {
      if (st.shot || st.end) return;
      const r = st.run[i];
      if (r.state === 'run') { if (advanceStep(sc, play, st, T, rng, cap, i)) changed = true; }
      else if (r.state === 'wait' && canStart(st, i)) { startStep(st, T, i); changed = true; }
    });
    if (st.release && !st.shot && st.clock <= st.release.at + 1e-9) { shoot(sc, st, T, rng, cap, st.release.who, false); return; }
    if (!changed) return;
  }
}

const isRoute = s => s.kind === 'move' || s.kind === 'screen';

function canStart(st, i) {
  const P = st.plan[i], rule = P.start, run = st.run;
  let ok;
  if (rule.mode === 'first') ok = true;
  else if (rule.mode === 'with' || rule.mode === 'started') ok = run[rule.of].state !== 'wait';
  else if (rule.mode === 'used') ok = !!st.used[rule.screen + '>' + rule.by] || run[rule.by].state === 'done';
  else ok = (rule.group || [rule.of]).every(k => run[k].state === 'done');
  if (!ok) return false;
  // a player does one thing at a time
  if (isRoute(P.s)) return !st.plan.some((Q, k) => k !== i && isRoute(Q.s) && Q.s.who === P.s.who && run[k].state === 'run' && !(Q.s.kind === 'screen' && screenSet(st, k)));
  return true;
}

const screenSet = (st, k) => { const o = st.O[st.plan[k].s.who]; return !!(o.screen && o.screen.n === k); };

function startStep(st, T, i) {
  const P = st.plan[i], r = st.run[i];
  r.state = 'run'; r.t0 = st.clock;
  if (isRoute(P.s)) {
    const p = st.O[P.s.who];
    p.screen = null; p.pending = null; p.path = [];
    r.part = -1;
    feedPart(st, i);
  }
}

/* Give the runner his next part if every screen it waits on is set. */
function feedPart(st, i) {
  const P = st.plan[i], r = st.run[i], next = P.parts[r.part + 1];
  if (!next) return false;
  if (!next.waitFor.every(k => screenSet(st, k))) return false;
  if (st.lock === P.s.who) return false;   // the read's shooter has the ball: he shoots
  const p = st.O[P.s.who];
  r.part++;
  p.path = next.pts.map(q => ({ x: q.x, y: q.y }));
  if (P.s.kind === 'screen' && r.part === P.parts.length - 1) p.pending = { at: { ...P.route[P.route.length - 1] }, from: { ...P.from }, n: i };
  return true;
}

const restOf = p => { if (!p.path.length) return 0; let d = dist(p.pos, p.path[0]); for (let k = 1; k < p.path.length; k++) d += dist(p.path[k - 1], p.path[k]); return d; };

/* How far along his drawn route the runner of step i is, in feet. */
function along(st, i) {
  const P = st.plan[i], r = st.run[i], p = st.O[P.s.who];
  if (r.part < 0) return 0;
  const part = P.parts[r.part];
  return Math.max(part.a0, part.a1 - restOf(p));
}

function advanceStep(sc, play, st, T, rng, cap, i) {
  const P = st.plan[i], r = st.run[i], s = P.s;
  if (isRoute(s)) {
    const p = st.O[s.who];
    let changed = false;
    // the screens on his way: the defense meets them as he gets there
    const a = along(st, i);
    for (const u of P.uses) {
      const key = u.screen + '>' + i;
      if (!r.met[key] && a >= u.along - 0.6 && r.part >= 0 && P.parts[r.part].a1 > u.along - 0.6) {
        r.met[key] = true;
        const use = useScreen(st, T, st.plan[u.screen].s.who, s.who, P.uses.length > 1 ? P.name : u.name);
        if (use && !r.capped) cap(schemeCaption(use), { slow: true });
        r.capped = true;
      }
      if (!st.used[key] && (a >= u.along + 2.5 || (!p.path.length && r.part === P.parts.length - 1))) { st.used[key] = true; changed = true; }
    }
    if (p.path.length) return changed;
    if (r.part < P.parts.length - 1) return feedPart(st, i) || changed;
    if (s.kind === 'screen' && !screenSet(st, i)) return changed;
    r.state = 'done'; p.routeEndAt = st.clock;
    return true;
  }
  if (s.kind === 'pass') return r.thrown ? false : tryThrow(sc, play, st, T, rng, cap, i);
  if (s.kind === 'shoot') return tryShoot(sc, play, st, T, rng, cap, i);
  return false;
}

/* The running route step of a player, if any. */
function runningRoute(st, who) {
  for (let k = st.plan.length - 1; k >= 0; k--) {
    const Q = st.plan[k];
    if (isRoute(Q.s) && Q.s.who === who && st.run[k].state === 'run' && !(Q.s.kind === 'screen' && screenSet(st, k))) return k;
  }
  return -1;
}

/* ---------- the pass ----------
   Leaves when the passer is free, timed to land where the receiver's route
   ends as he gets there; at once if he is standing. */
function tryThrow(sc, play, st, T, rng, cap, i) {
  const s = st.plan[i].s, passer = st.O[s.from], rec = st.O[s.to];
  if (st.ball.holder !== s.from || passer.path.length || runningRoute(st, s.from) >= 0) return false;
  const k = runningRoute(st, s.to);
  let target = rec.pos, eta = 0;
  if (st.plan[i].name === 'handoff' && k >= 0) {
    // hand to hand as he runs by
    if (dist(rec.pos, passer.pos) > 3 && rec.path.length) return false;
  } else if (k >= 0) {
    const Q = st.plan[k], r = st.run[k];
    if (!rec.path.length) return false;                       // waiting on a screen
    if (Q.parts.slice(r.part + 1).some(pt => !pt.waitFor.every(w => screenSet(st, w)))) return false;
    target = Q.route[Q.route.length - 1];
    eta = (Q.len - along(st, k)) / (T.runSpeed * (rec.vs || 1));
  }
  const flight = dist(passer.pos, target) / T.passSpeed;
  if (eta > flight + 1e-9) return false;
  // a short pass to a man running right by the passer is a handoff: the
  // passer is the screen
  const handoff = st.plan[i].name === 'handoff' || (k >= 0 && dist(passer.pos, rec.pos) < 6);
  const call = { who: s.to, at: { ...target }, eta, handoff, step: i };
  let pick = call;
  /* THE READ: this is the last pass, so the passer looks first */
  if (st.decider && !st.read && i === st.decider.pass) { const r = readNow(sc, play, st, T, cap, s.from, call); if (r) pick = r.pick; }
  return readGo(sc, st, T, rng, cap, s.from, pick, i, call);
}

function startPass(st, s, T) {
  // Kept for older callers: a pass now starts through the plan (tryThrow).
  return null;
}

function throwBall(st, T, rng, cap) {
  const ps = st.pass, a = { ...st.O[ps.from].pos }, b = { ...ps.target };
  /* the risk off the length and the closest defender to its lane, not the
     passer's own man or anybody on the passer, nor the receiver's man closing
     out on the catch (that is a contest); a handoff has no lane (reads.js) */
  const { risk, long, laneK } = laneRisk(T, st.X, a, b, { skip: defenderOf(st, ps.from), to: ps.to, handoff: ps.handoff });
  const len = dist(a, b);
  const lost = risk > 0 && rng() < risk;
  st.ball = { holder: null, pos: a, flight: { a, b, t: 0, dur: Math.max(0.12, len / T.passSpeed), to: ps.to, lost, step: ps.step, chase: 0 } };
  st.passes.push({ from: ps.from, to: ps.to, at: round1(st.clock), long, lane: laneK > 0, risk: Math.round(risk * 1000) / 1000, lost, handoff: !!ps.handoff });
  if (lost) cap(long ? 'Long pass. Picked off' : 'Jumped the lane', { slow: true });
  else if (long || laneK > 0.5) cap('Risky pass', { slow: true });
  else cap(ps.handoff ? 'Handoff to ' + ps.to : 'Pass to ' + ps.to, { slow: true, quiet: true });
  st.pass = null;
}

function catchBall(sc, play, st, T, rng, cap) {
  const f = st.ball.flight;
  if (f.lost) { st.ball = { holder: null, pos: f.b, flight: null }; end(st, 'lose', 'turnover', cap, 'Turnover'); return; }
  // not there yet: the ball keeps going to his hands
  const rec = st.O[f.to], gap = dist(rec.pos, f.b);
  if (gap > 1.2 && f.chase < 40) {
    f.chase++; f.a = { ...st.ball.pos }; f.b = { ...rec.pos }; f.t = 0; f.dur = Math.max(DT, gap / T.passSpeed);
    return;
  }
  st.ball = { holder: f.to, pos: null, flight: null };
  st.pass = null;
  st.catchAt[f.to] = st.clock;
  if (f.step != null && st.run) st.run[f.step].state = 'done';
  if (st.bailPending) { shoot(sc, st, T, rng, cap, f.to, true); return; }
  if (st.read && st.read.pick === f.to && f.to !== st.read.call && !st.release) readCatch(st, T, f.to);
  stepCheck(sc, play, st, T, rng, cap);
}

/* ---------- the shot ----------
   On the catch, or when his own route ends: a gather (catch and shoot, pull
   up, or a finish at the rim), and the defense closes out meanwhile. */
function tryShoot(sc, play, st, T, rng, cap, i) {
  const who = st.plan[i].s.who, p = st.O[who];
  if (st.release || st.ball.holder !== who || p.path.length || runningRoute(st, who) >= 0) return false;
  /* THE READ, with no pass drawn: the shooter is the man with the ball, and
     he looks before he goes up */
  if (st.decider && !st.read && st.decider.pass < 0 && who === st.decider.who) {
    const r = readNow(sc, play, st, T, cap, who, null);
    if (r && r.pick.who !== who) return readGo(sc, st, T, rng, cap, who, r.pick, null, null);
  }
  const caught = st.catchAt[who] != null;
  const g = zoneOf(p.pos) === 'rim' ? T.gatherRim : caught && st.catchAt[who] > st.clock - 0.05 ? T.gatherCatch : T.gatherDribble;
  st.release = { who, at: st.clock - (g ?? 0.4) };
  return true;
}

function shoot(sc, st, T, rng, cap, who, bailout) {
  if (st.shot) return;
  // already in his shot when the bail-out mark came: that is the play, not a heave
  if (bailout && st.release && st.release.who === who) bailout = false;
  const p = st.O[who];
  const { running, pullup } = shotKind(st, who, bailout);
  const defenders = st.X.map(x => ({ id: x.id, pos: x.pos, arch: x.arch || st.O[sc.matchups[x.id]].arch }));
  const q = shotQuality(sc, { pos: p.pos, arch: p.arch, pullup, running }, defenders, bailout);
  // a peek ahead (the read) stops at the release: it never rolls anything
  if (st.peek) { st.peek.q = q; st.peek.who = who; st.peek.at = round1(st.clock); st.end = { outcome: 'peek', how: 'peek' }; return; }
  const made = rng() < q.p;
  const dur = q.zone === 'rim' ? T.shotFlight * 0.6 : T.shotFlight;
  st.shot = { who, at: round1(st.clock), from: { ...p.pos }, q, made, t: 0, dur };
  st.ball = { holder: null, pos: { ...p.pos }, flight: null };
  st.release = null;
  st.shotHelp = st.help ? st.help.x : null;
  p.path = []; p.pending = null;
  cap(bailout ? 'Bail out' : q.open >= 6 ? 'Wide open' : q.open >= 4 ? 'Open look' : q.open >= 2 ? 'Hand in the face' : 'Contested',
    { slow: true, shot: true, p: Math.round(q.p * 100) / 100, open: Math.round(q.open * 10) / 10, zone: q.zone });
}

/* How he shoots: catch and shoot, on the run, or a pull up. */
function shotKind(st, who, bailout) {
  const p = st.O[who];
  // the read's shooter caught it and went straight up, on the move or set
  if (st.readShot && st.readShot.who === who && !bailout) return { cs: true, running: st.readShot.running, pullup: false };
  const caughtAt = st.catchAt ? st.catchAt[who] : null, endAt = p.routeEndAt;
  // catch and shoot: he caught it and did not dribble anywhere after
  // (a catch in the last step or two of his route counts: he caught it on the run)
  const cs = caughtAt != null && (endAt == null || endAt >= caughtAt - 0.35) && !p.path.length;
  const running = cs && endAt != null && endAt - caughtAt < 0.25 || (bailout && p.path.length > 0 && st.ball.holder !== who);
  const pullup = !cs && (st.ball.holder === who) && (endAt != null || p.path.length > 0);
  return { cs, running, pullup };
}

/* ---------- the read ----------
   The man with the ball (by) weighs every option the drawing makes against
   the defense as it stands this tick. For each one he looks ahead: the sim
   itself runs on, in a copy, with the ball going there (the drawn receiver
   where the throw was timed for, a cutter at his route's end, anybody else
   where he stands, or he keeps it), until the shot goes up, and reads that
   shot's quality. So how open each man is comes from the real closeouts:
   each defender's own speed, lag and spot, a screen or switch still holding
   him, the help. A look ahead draws nothing (its stand in rng is never
   rolled: it stops at the release) and leaves the real run untouched.
   Then the lane's risk and what the make is worth (reads.js). He keeps the
   call while it is at least tuning.readStay of the best look, else he goes
   to the best. call: the drawn pass and the throw it was timed for, or null
   when the drawn shooter is the man with the ball. */
function readNow(sc, play, st, T, cap, by, call) {
  const opts = st.options || [];
  if (!opts.length) return null;
  const me = st.O[by], mine = defenderOf(st, by), cands = [];
  const callWho = call ? call.who : st.decider.call;
  for (const o of opts) {
    const p = st.O[o.who];
    let pick;
    if (o.who === by) pick = { who: by, at: { ...me.pos } };
    else if (call && call.who === o.who) pick = call;
    else {
      let at = p.pos;
      const k = runningRoute(st, o.who);
      if (k >= 0 && p.path.length) { const Q = st.plan[k]; at = Q.route[Q.route.length - 1]; }
      pick = { who: o.who, at: { ...at } };
    }
    const risk = o.who === by ? 0 : laneRisk(T, st.X, me.pos, pick.at, { skip: mine, to: o.who, handoff: !!pick.handoff }).risk;
    const q = peek(sc, play, st, T, by, pick, call);
    const value = q ? q.p * winOf(sc, q.points, q.at) * (1 - risk) : 0;
    /* late: the look ahead never got him a shot of his own, only the heave at the bail-out mark (or nothing) */
    cands.push({ n: o.n, who: o.who, label: o.label, call: o.who === callWho, pick, open: q ? q.open : 0, p: q ? q.p : 0, points: q ? q.points : 0, risk, value, late: !q || !!q.bailout });
  }
  /* the coach's read order, when the play carries one: a progression down
     the options as he numbered them (reads.js choose) */
  const ch = choose(cands, T.readStay ?? 0.8, st.ordered ? cands.map(c => c.n).sort((a, b) => a - b) : null, T.readOrderStay ?? 0.75);
  if (!ch) return null;
  const r1 = n => Math.round(n * 10) / 10, r3 = n => Math.round(n * 1000) / 1000;
  st.read = {
    at: r1(st.clock), by, call: callWho, pick: ch.pick.who, why: ch.why,
    ...(st.ordered ? { order: true, rank: ch.rank || 1 } : {}),
    options: cands.map(c => ({ n: c.n, who: c.who, label: c.label, call: c.call, open: r1(c.open), p: r3(c.p), points: c.points, risk: r3(c.risk), value: r3(c.value), at: { x: r1(c.pick.at.x), y: r1(c.pick.at.y) }, ...(c.late ? { late: true } : {}) }))
  };
  const text = readCaption(st.read, readLead(st, ch.pick.who));
  st.read.text = text;
  if (text) cap(text, { slow: true, read: true });
  return { pick: ch.pick.pick, why: ch.why };
}

/* The look ahead: a copy of the possession with the ball going to pick,
   run on to the release. Returns that shot's quality, or null. */
function peek(sc, play, st, T, by, pick, call) {
  const { frames, events, vis, ctx, ...rest } = st;
  const P = structuredClone(rest);
  P.frames = []; P.events = []; P.peek = { q: null, who: null };
  P.read = { pick: pick.who, call: call ? call.who : by, peek: true };
  const rng0 = () => 0.5, cap0 = () => {};
  readGo(sc, P, T, rng0, cap0, by, pick, call ? call.step : null, call);
  if (P.release && !P.shot && P.clock <= P.release.at + 1e-9) shoot(sc, P, T, rng0, cap0, P.release.who, false);
  for (let n = 0; n < 600 && !P.end; n++) advance(sc, play, P, T, rng0, cap0, {});
  return P.peek.q ? { ...P.peek.q, at: P.peek.at } : null;
}

/* What a make of `points` going up at `at` is worth: the share of the time it
   wins, once their answer (when it leaves them time) and overtime are in.
   The same odds finish() rolls. */
export function winOf(sc, points, at) {
  const T = sc.tuning, lead = sc.us + points - sc.them, ot = T.overtimeWin ?? 0.5;
  if (lead < 0) return 0;
  const full = answerOdds(sc, at, points, true), pa = answerOdds(sc, at, points);
  if (lead === 0) return (1 - pa) * ot;
  return (1 - full) + (full - pa) * ot;
}

/* What the defense did that the read answers, in two or three words. */
function readLead(st, pick) {
  const call = st.read.call, uses = st.uses || [];
  if (st.help && st.X.some(x => x.id === st.help.x && x.man === pick)) return 'Help came.';
  /* a screen scheme is only what they did if a screen was used (from QA,
     2026-12-10: "They fought over." on a play with no screen). No screen:
     a zone still gets its line, man to man gets none. */
  const u = [...uses].reverse().find(q => q.cutter === call || q.screener === call) || uses[uses.length - 1];
  if (!u) return isZone(st.scheme) && st.scheme !== 'matchup' ? 'The zone shifted.' : null;
  const s = u.scheme;
  if (s === 'switch' || s === 'matchup') return 'They switched.';
  if (s === 'over') return 'They fought over.';
  if (s === 'under') return 'They went under.';
  if (isZone(s)) return 'The zone shifted.';
  return null;
}

/* Go where the read said: keep it and go up, or throw it. step: the drawn
   pass this is (it counts as thrown), or null. call: the drawn pass's own
   throw, so the drawn receiver gets exactly the pass the coach drew (a
   handoff stays a handoff). Every pass in the sim leaves through here. */
function readGo(sc, st, T, rng, cap, by, pick, step, call) {
  if (step != null) st.run[step].thrown = true;
  if (pick.who === by) {
    if (step != null) st.run[step].state = 'done';
    const p = st.O[by], caught = st.catchAt[by] != null && st.catchAt[by] > st.clock - 0.05;
    const g = zoneOf(p.pos) === 'rim' ? T.gatherRim : caught ? T.gatherCatch : T.gatherDribble;
    st.release = { who: by, at: st.clock - (g ?? 0.4) };
    return true;
  }
  const handoff = !!(call && pick.who === call.who && call.handoff);
  st.pass = { from: by, to: pick.who, target: { ...pick.at }, step, releaseAt: st.clock, handoff };
  throwBall(st, T, rng, cap);
  if (handoff && !st.end) { const use = useScreen(st, T, by, pick.who, 'handoff'); if (use) cap(schemeCaption(use), { slow: true }); }
  return true;
}

/* The read's man has it: he stops where he is and goes straight up. */
function readCatch(st, T, who) {
  const p = st.O[who], moving = p.path.length > 0 && (p.spd || 0) > 0.4;
  p.path = []; p.pending = null; st.lock = who;
  p.routeEndAt = st.clock;
  st.readShot = { who, running: moving };
  st.release = { who, at: st.clock - (zoneOf(p.pos) === 'rim' ? T.gatherRim : T.gatherCatch) };
}

/* Their possession, if the make left them time. */
/* When the play starts: the play's goAt, inside 1.0 and the clock. */
export function goAtOf(sc, play) {
  const g = Number(play && play.goAt);
  return Number.isFinite(g) ? Math.round(Math.max(1, Math.min(sc.clock, g)) * 10) / 10 : sc.clock;
}

export function answerOdds(sc, at, points, anyScore) {
  const T = sc.tuning;
  if (at < sc.winWindow) return 0;
  let p = Math.min(T.answerMax, T.answerBase + T.answerPerSec * (at - sc.winWindow));
  if (!anyScore && sc.us + points - sc.them >= 2) p *= T.answerNeedThree;
  return p;
}

function finish(sc, st, T, rng, cap) {
  const s = st.shot;
  if (!s.made) { end(st, 'lose', 'miss', cap, 'No good'); return; }
  st.us = sc.us + s.q.points;
  cap(s.q.points === 3 ? 'Three. Good' : 'Good', { slow: true });
  const lead = st.us - sc.them;
  /* DOWN 2 AND DOWN 3 (2026-11-13). Still behind after the make: you lose,
     whatever the clock (they foul and ice it). A tie at the horn goes to
     overtime. Down 1 never lands here, so its draws are what they were. */
  if (lead < 0) { end(st, 'lose', 'short', cap, 'Not enough'); return; }
  if (s.at < sc.winWindow) {
    if (lead > 0) end(st, 'win', 'make', cap);
    else overtime(sc, st, T, rng, cap, 'end');
    return;
  }
  // Their ball. The more time left, the better their look.
  const p = answerOdds(sc, s.at, s.q.points);
  /* One draw decides their trip. Below p they beat you. Up 2, their two only
     ties: the share of scores that are twos (between p and the full odds)
     goes to overtime. Above that they missed. */
  const full = answerOdds(sc, s.at, s.q.points, true);
  const u = rng();
  const scored = u < p, tied = !scored && u < full;
  /* when their shot goes up, for the page's cutaway (a draw after every other,
     so it moves nothing before it) */
  const left = Math.max(0, s.at - (s.q.zone === 'rim' ? 0.6 : 1.0));
  const theirAt = round1(Math.max(0.3, Math.min(left - 1.5, 1.2 + rng() * Math.min(4, Math.max(0, left - 2.7)))));
  const kind = scored ? (lead >= 2 ? 'three' : 'two') : tied ? 'two' : (lead >= 2 ? 'three' : 'two');
  st.answer = { p, scored, tied, points: lead + 1, at: theirAt, startAt: round1(left), kind };
  if (scored) { st.them = sc.them + (lead >= 2 ? 3 : 2); end(st, 'lose', 'answer', cap, 'They answered'); }
  else if (tied) { st.them = sc.them + 2; cap('They tied it', { slow: true }); overtime(sc, st, T, rng, cap, 'answer'); }
  else if (lead === 0) { cap('They missed', { slow: true }); overtime(sc, st, T, rng, cap, 'stop'); }
  else end(st, 'win', 'stop', cap, 'They missed');
}

/* Overtime is a coin you flip, a draw after every other one (tuning.overtimeWin). */
function overtime(sc, st, T, rng, cap, after) {
  const won = rng() < (T.overtimeWin ?? 0.5);
  st.ot = { after, won };
  end(st, won ? 'win' : 'lose', 'ot', cap, won ? 'Overtime. You win it' : 'Overtime. They win it');
}

/* One draw picks the defense: below zoneShare a zone, above it a man scheme.
   With zoneShare 0 this is the old roll exactly. */
export function rollDefense(r, zoneShare) {
  if (r < zoneShare) return ZONES[Math.min(ZONES.length - 1, Math.floor(r / zoneShare * ZONES.length))];
  const u = zoneShare ? (r - zoneShare) / (1 - zoneShare) : r;
  return SCHEMES[Math.min(SCHEMES.length - 1, Math.floor(u * SCHEMES.length))];
}

function schemeCaption(use) {
  const n = use.name;
  if (use.scheme === 'matchup') return 'They switch the ' + n;
  if (isZone(use.scheme)) return 'The zone sits on the ' + n;
  if (use.scheme === 'switch') return 'They switch the ' + n;
  if (use.scheme === 'over') return 'Over the top of the ' + n;
  return 'Under the ' + n;
}

function end(st, outcome, how, cap, text) {
  st.end = { outcome, how };
  if (text) cap(text, { slow: true, final: true });
}

/* ---------- the record ---------- */
const r2 = n => Math.round(n * 100) / 100;
const round1 = n => Math.round(n * 10) / 10;

/* THE LOOK OF IT, tick by tick: which way each body faces, where each one is
   in his stride, and the dribble. None of it feeds back into the play (no
   outcome reads these), but it is integrated here, in the sim's own fixed
   step, so a replay looks exactly the same as the first run. */
const GATE_RUN = 7.2, GATE_SLIDE = 4.4;   // feet per full stride cycle
function animate(st, dt) {
  const bp = st.ball.holder ? st.O[st.ball.holder].pos : st.ball.pos || COURT.RIM;
  const ang = (from, to) => Math.atan2(to.y - from.y, to.x - from.x);
  for (const id of IDS) {
    const p = st.O[id], spd = p.spd || 0, moving = p.path.length > 0 && spd > 0.4;
    let want;
    if (moving && p.head) want = Math.atan2(p.head.y, p.head.x);
    else if (st.ball.holder === id || (st.shot && st.shot.who === id)) want = ang(p.pos, COURT.RIM);
    else want = ang(p.pos, bp);
    p.face = turnFace(p.face, want, moving ? 16 : 7, dt);
    p.gait = ((p.gait || 0) + spd * dt / GATE_RUN) % 1;
    if (st.ball.holder === id) p.drib = ((p.drib || 0) + dt * (1.8 + spd * 0.07)) % 1;
  }
  for (const x of st.X) {
    const spd = x.spd || 0, man = st.O[x.man].pos;
    const want = x.run && spd > 1 ? Math.atan2(x.vel.y, x.vel.x) : ang(x.pos, st.shot ? st.O[st.shot.who].pos : man);
    x.face = turnFace(x.face, want, x.run ? 14 : 9, dt);
    x.gait = ((x.gait || 0) + spd * dt / (x.run ? GATE_RUN : GATE_SLIDE)) % 1;
  }
}

/* Pose codes, read by court2d.js.
   Offense: 0 stand, 1 run, 2 dribble on the move, 3 dribble standing,
            4 shooting, 5 screen set, 6 hands up for the pass, 7 the pass
            just thrown, 8 holding the ball (the catch).
   Defense: 0 stance, 1 slide, 2 run, 3 stuck on a screen, 4 contest. */
export const POSE = Object.freeze({ STAND: 0, RUN: 1, DRIB: 2, DRIB_STAND: 3, SHOOT: 4, SET: 5, READY: 6, PASS: 7, HOLD: 8,
  STANCE: 0, SLIDE: 1, CHASE: 2, STUCK: 3, CONTEST: 4 });
const CATCH_HOLD = 0.3, CATCH_BLEND = 0.15, PASS_POSE = 0.25;
const deg = a => Math.round(((a || 0) * 180 / Math.PI + 360) % 360);

function frame(st) {
  if (!st.vis) animate(st, 0);
  const V = st.vis || (st.vis = { h: st.ball.holder, catchAt: null, from: null, kind: null, lastB: null });
  const fl = st.ball.flight, lastPass = st.passes[st.passes.length - 1];
  // a new pass: how it is thrown is read off the sim's own record of it
  if (fl && V.flight !== fl) { V.flight = fl; V.kind = lastPass && lastPass.lane ? 'bounce' : lastPass && lastPass.long ? 'lob' : 'chest'; V.len = dist(fl.a, fl.b); }
  if (st.ball.holder && !V.h && V.lastB) { V.catchAt = st.clock; V.from = V.lastB; }
  V.h = st.ball.holder;
  const since = V.catchAt == null ? 9 : V.catchAt - st.clock;

  let b;
  if (st.shot) {
    // The arc above the straight line from the release to the rim: high at
    // the hands, a peak that grows with the distance, nothing left at the rim.
    const k = Math.min(1, st.shot.t / st.shot.dur), a = st.shot.from, rim = COURT.RIM, far = toRim(a);
    const rel = st.shot.q.zone === 'rim' ? 6.5 : 7.5, peak = st.shot.q.zone === 'rim' ? 1.6 : 2.4 + far * 0.2;
    b = [r2(a.x + (rim.x - a.x) * k), r2(a.y + (rim.y - a.y) * k), r2(rel * (1 - k) * (1 - k * 0.4) + 4 * peak * k * (1 - k))];
  } else if (st.ball.holder) {
    const p = st.O[st.ball.holder], f = p.face || 0;
    const fx = Math.cos(f), fy = Math.sin(f), rx = -fy, ry = fx;
    const hold = since < CATCH_HOLD || (st.pass && st.pass.from === st.ball.holder && st.pass.releaseAt != null && st.clock - st.pass.releaseAt < 0.2);
    let x, y, z;
    if (hold) { x = p.pos.x + fx * 0.7; y = p.pos.y + fy * 0.7; z = 4; }
    else {
      const ph = p.drib || 0, u = Math.abs(2 * ph - 1);
      x = p.pos.x + rx * 0.95 + fx * 0.55; y = p.pos.y + ry * 0.95 + fy * 0.55; z = 3.1 * (1 - (1 - u) * (1 - u));
    }
    if (since < CATCH_BLEND && V.from) { const w = since / CATCH_BLEND; x = V.from[0] + (x - V.from[0]) * w; y = V.from[1] + (y - V.from[1]) * w; z = V.from[2] + (z - V.from[2]) * w; }
    b = [r2(x), r2(y), r2(z)];
  } else if (fl) {
    const k = Math.min(1, fl.t / fl.dur);
    let z;
    if (V.kind === 'bounce') z = k < 0.6 ? 4 * (1 - k / 0.6) * (1 - 0.3 * k) : 3.6 * ((k - 0.6) / 0.4) * (1.3 - 0.3 * (k - 0.6) / 0.4);
    else if (V.kind === 'lob') z = 4.5 + 4 * k * (1 - k) * Math.min(9, V.len * 0.22);
    else z = 4.2 + 4 * k * (1 - k) * Math.min(2.2, V.len * 0.06);
    b = [r2(st.ball.pos.x), r2(st.ball.pos.y), r2(z)];
  } else b = [r2(st.ball.pos.x), r2(st.ball.pos.y), 0];
  V.lastB = b;

  const near = x => st.shot && Math.hypot(x.pos.x - st.O[st.shot.who].pos.x, x.pos.y - st.O[st.shot.who].pos.y) < 5.5;
  const k = [
    ...IDS.map(id => {
      const p = st.O[id], moving = p.path.length > 0 && (p.spd || 0) > 0.4;
      if (st.shot && st.shot.who === id) return POSE.SHOOT;
      if (st.ball.holder === id) return since < CATCH_HOLD ? POSE.HOLD : moving ? POSE.DRIB : POSE.DRIB_STAND;
      if (fl && lastPass && lastPass.from === id && fl.t < PASS_POSE) return POSE.PASS;
      if (fl && fl.to === id) return POSE.READY;
      if (moving) return POSE.RUN;
      return p.screen ? POSE.SET : POSE.STAND;
    }),
    ...st.X.map(x => near(x) ? POSE.CONTEST : x.holdT > 0 ? POSE.STUCK : x.run && (x.spd || 0) > 2 ? POSE.CHASE : (x.spd || 0) > 1.2 ? POSE.SLIDE : POSE.STANCE)
  ];
  st.frames.push({
    t: r2(st.clock),
    o: IDS.flatMap(id => [r2(st.O[id].pos.x), r2(st.O[id].pos.y)]),
    x: st.X.flatMap(x => [r2(x.pos.x), r2(x.pos.y)]),
    m: st.X.map(x => x.man),
    b, h: st.ball.holder || null,
    s: IDS.filter(id => st.O[id].screen).map(id => [id, r2(st.O[id].screen.at.x), r2(st.O[id].screen.at.y)]),
    f: [...IDS.map(id => deg(st.O[id].face)), ...st.X.map(x => deg(x.face))],
    g: [...IDS.map(id => Math.round((st.O[id].gait || 0) * 100)), ...st.X.map(x => Math.round((x.gait || 0) * 100))],
    k,
    sk: st.shot ? r2(Math.min(1, st.shot.t / st.shot.dur)) : null,
    sw: st.shot ? st.shot.who : null
  });
}

function result(sc, play, st, seed) {
  const s = st.shot;
  return {
    seed: seed >>> 0, scenario: sc.id,
    outcome: st.end.outcome, how: st.end.how,
    us: st.us || sc.us, them: st.them || sc.them,
    shotAt: s ? s.at : null,
    shooter: s ? s.who : null,
    shot: s ? { zone: s.q.zone, points: s.q.points, open: r2(s.q.open), by: s.q.by, byArch: s.q.byArch, moving: s.q.moving, pullup: s.q.pullup, bailout: s.q.bailout, p: r2(s.q.p), made: s.made } : null,
    answer: st.answer ? { p: r2(st.answer.p), scored: st.answer.scored, tied: !!st.answer.tied, points: st.answer.points, at: st.answer.at, startAt: st.answer.startAt, kind: st.answer.kind } : null,
    ot: st.ot ? { after: st.ot.after, won: st.ot.won } : null,
    down: sc.them - sc.us,
    scheme: st.scheme, schemeName: SCHEME_NAMES[st.scheme],
    screen: st.lastScreen, screens: (st.uses || []).map(u => ({ screener: u.screener, cutter: u.cutter, name: u.name, t: u.t })),
    passes: st.passes,
    read: st.read,
    reason: reasonOf(sc, st),
    events: st.events, frames: st.frames
  };
}

/* THE ONE LINE. Short sentences, no dashes (the site's copy rules). What a
   coach would say walking back to the bench: who got the look, off what,
   what their defense did about it, and how it ended. */
export function reasonOf(sc, st) {
  const s = st.shot, how = st.end.how;
  const name = id => id + ' (' + sc.roster[id].arch + ')';
  const zoneWord = z => z === 'three' ? 'three' : z === 'rim' ? 'layup' : 'jumper';
  if (how === 'turnover') {
    const p = st.passes[st.passes.length - 1];
    return 'The pass to ' + p.to + ' got picked off.' + (p.long ? ' Too far.' : ' Somebody sat in the lane.');
  }
  if (how === 'clock') return 'The clock ran out before the shot went up.';
  if (s.q.bailout) {
    const tail = s.made ? ' It went in with ' + s.at.toFixed(1) + ' left.' : ' It missed.';
    return 'Nobody got there in time. ' + name(s.who) + ' threw it up at ' + s.at.toFixed(1) + '.' + tail;
  }
  const uses = st.uses || [];
  let use = null, role = null;
  for (let k = uses.length - 1; k >= 0 && !use; k--) {
    if (uses[k].cutter === s.who) { use = uses[k]; role = 'cut'; }
    else if (uses[k].screener === s.who) { use = uses[k]; role = 'screen'; }
  }
  let off = '';
  if (use && role === 'cut') off = ' off the ' + use.name;
  else if (use && role === 'screen') off = s.q.zone === 'rim' ? ' on the roll' : ' on the pop';
  else if (s.q.pullup) off = ' off the dribble';
  const look = openWord(s.q.open);
  /* the read went off the call: say so first, short */
  /* the read went off the call (or down the coach's order): say so first, short */
  const R = st.read, read = R && !R.peek && R.pick === s.who ? readReason(R) : '';
  const lead = read + name(s.who) + ' was ' + look + off + '.';

  // what the defense did, in one short sentence
  let d = '';
  const byArch = s.q.byArch, myArch = sc.roster[s.who].arch, T = sc.tuning;
  const edge = ((T.size && T.size[byArch]) || 3) - ((T.size && T.size[myArch]) || 3);
  if (st.shotHelp && s.q.by === st.shotHelp) d = ' The help came from ' + s.q.by + '.';
  else if (use && use.scheme === 'switch' && Math.abs(edge) >= 2) d = ' The switch left a ' + byArch + ' on him.';
  else if (use && role === 'screen' && use.scheme === 'over') d = s.q.open >= 4 ? ' His man showed on the ball and never got back.' : ' His man showed on the ball and got back.';
  else if (use && role === 'screen' && use.scheme === 'under') d = ' His man stayed home.';
  else if (use && use.scheme === 'switch') d = ' They switched it.';
  else if (use && use.scheme === 'under') d = s.q.zone === 'rim' ? ' They went under and sat in the lane.' : s.q.open >= 4 ? ' They went under and gave him room.' : ' They went under and still got there.';
  else if (use && use.scheme === 'over') d = s.q.open >= 4 ? ' His man got caught on the screen.' : ' They fought over and got a hand up.';
  const zn = SCHEME_NAMES[st.scheme].replace(/^Match/, 'match');   // mid sentence: "the match-up zone"
  if (!d && isZone(st.scheme)) d = s.q.open >= 4 ? ' He found the gap in the ' + zn + '.' : ' The ' + zn + ' closed out.';

  const when = s.at.toFixed(1);
  if (how === 'miss') return lead + d + ' The ' + zoneWord(s.q.zone) + ' rimmed out.';
  if (how === 'make') return lead + d + ' The ' + zoneWord(s.q.zone) + ' went in with ' + when + ' left.';
  if (how === 'answer') return lead + d + ' It went in with ' + when + ' left. Too early. They scored at the other end.';
  if (how === 'short') return lead + d + ' It went in, but a two was not enough. You needed a three.';
  if (how === 'ot') {
    const o = st.ot, tail = o.won ? ' You won it in overtime.' : ' They won it in overtime.';
    if (o.after === 'end') return lead + d + ' It tied it with ' + when + ' left.' + tail;
    if (o.after === 'answer') return lead + d + ' It went in with ' + when + ' left. They tied it at the other end.' + tail;
    return lead + d + ' It tied it with ' + when + ' left. They missed at the other end.' + tail;
  }
  return lead + d + ' It went in with ' + when + ' left. They missed at the other end.';
}
