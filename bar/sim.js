/* Run The Bar: the simulation.
 *
 * One state object on a fixed tick (CONFIG.tickHz), a command queue, and
 * nothing else. It reads no clock, no DOM and no Math.random, and decides
 * with + - * / and sqrt only (rng.js says why). The same bar, config and
 * command log give the same night everywhere: replay() proves it, and a later
 * phase lets the server trust a filed night that way.
 *
 * A NIGHT: open (fill the ice, flip the sign), service (6 PM to 1:30 AM),
 * last call (to 2 AM), closing (the lights come up and everyone heads out),
 * closed (the night's card), after hours (walk the empty bar and spend), done.
 *
 * Every input is a command: goto, use, pour, stop, buy, lockup, end.
 * The page turns taps into commands; the bot turns the goal line into them. */
import { rngNext, rngRange, rngInt, mixSeed, dist, clamp, checksum } from './rng.js?v=1';

const PHASES = ['open', 'service', 'last', 'closing', 'closed', 'after', 'done'];

/* WHAT PATRONS SAY. Picked by id and stage, never by the generator, so a line
   can change without moving a single draw. */
export const LINES = Object.freeze({
  chatty: ['Love this place.', 'Great pour.', 'Long day. This helps.', 'You remember my order!'],
  loud: ['THIS SONG!', 'Next round is on me!', 'Who wants to arm wrestle?', 'I LOVE this bar!'],
  sloppy: ["You're my best friend.", "I'll have the blue one.", "I'm totally fine.", 'Is it hot in here?'],
  done: ['Is the floor moving?', 'I should go home.', 'Zzz.', 'Where are my shoes?'],
  water: ['Yeah, yeah. Okay, mom.', 'Hydrate. Got it.', 'Ice water. Classy.'],
  cab: ["You're the best.", 'Same time tomorrow?', 'Home sweet home.'],
  gaveUp: ['Forget it.', 'Too slow, pal.'],
  wrong: ["That's not mine."],
  cutoff: ['Fair enough.', 'Aw, come on.', 'Yeah. Good call.'],
  rude: ["I've had one!"],
  spill: ['Whoops.', 'My bad!'],
});
const pickLine = (k, n) => LINES[k][((n % LINES[k].length) + LINES[k].length) % LINES[k].length];

const REGULARS = ['Dot', 'Big Al', 'Sully', 'Marisol', 'Hank', 'June'];
const NAMES = ['Mike', 'Jess', 'Tony', 'Kayla', 'Dev', 'Rosa', 'Chris', 'Tash', 'Ben', 'Nina', 'Luis', 'Kim', 'Ray', 'Ann', 'Theo', 'Gabby',
  'Pete', 'Lena', 'Omar', 'Sam', 'Vic', 'Bree', 'Cole', 'Ivy', 'Marco', 'Dana', 'Eli', 'Tara', 'Gus', 'Mel'];

/* ---------------------------------------------------------------- the bar */
export function newBar(cfg, seed = 1) {
  return { v: cfg.version, seed: seed | 0, night: 1, cash: cfg.economy.startCash, rep: cfg.stars.repStart, built: {}, best: 0, nights: [] };
}
export function makeCtx(bar, cfg, map) {
  return { cfg, map, dt: 1 / cfg.tickHz, built: { ...bar.built } };
}
export function upgradeList(cfg) {
  return Object.keys(cfg.economy.upgrades).sort((a, b) => cfg.economy.upgrades[a].order - cfg.economy.upgrades[b].order);
}
export function stationOpen(ctx, id) { const s = ctx.map.stations[id]; return !!s && (!s.needs || !!ctx.built[s.needs]); }
export function drinksOnTap(ctx) {
  return ['tap0', 'tap1', 'tap2'].filter(id => stationOpen(ctx, id)).map(id => ctx.map.stations[id].drink);
}
export function goalOfNight(cfg, night) { const g = cfg.economy.goal; return Math.min(g.max, g.base + g.perNight * (night - 1)); }

/* ---------------------------------------------------------------- a night */
export function startNight(bar, cfg, map) {
  const ctx = makeCtx(bar, cfg, map);
  const S = {
    v: cfg.version, no: bar.night, seed: mixSeed(bar.seed, bar.night), rng: 0, tick: 0, phase: 'open', t: 0, iced: false,
    built: { ...bar.built }, bank: bar.cash, rep: bar.rep, goal: goalOfNight(cfg, bar.night), spent: 0, bought: [],
    player: { x: 1.4, y: 8.4, face: 1, path: [], task: null, at: null, carry: null, fill: 0, pouring: false, walking: false },
    patrons: [], nextId: 1, stools: map.stools.map(() => 0), arrivals: [], rides: map.rideSpot.map(() => 0),
    take: 0, sales: 0, tips: 0, served: 0, safe: 0, gaveUp: 0, overServed: 0, turned: 0, waste: 0, stuck: 0, waters: 0, guests: 0, perfect: 0,
    scores: [], fx: [], fxN: 0, queue: [], log: [], done: false, result: null,
  };
  S.rng = S.seed;
  /* THE ARRIVALS. Drawn once, up front, so the door list never moves with what the player does. */
  const a = cfg.arrive, mul = (a.repMul[0] + a.repMul[1] * bar.rep) * upgradeMul(ctx, 'arrive');
  const span = cfg.night.lastCallMin - cfg.night.openMin;
  for (const kind of ['regular', 'afterwork', 'party']) {
    const k = a[kind];
    let n = Math.round((k.n + k.nPerNight * (bar.night - 1)) * mul);
    while (n > 0) {
      const g = k.group ? Math.min(n, rngInt(S, k.group[0], k.group[1])) : 1;
      const at = rngRange(S, k.from, k.to) / span * cfg.night.serviceS;
      S.arrivals.push({ at: Math.round(at * cfg.tickHz) / cfg.tickHz, kind, n: g });
      n -= g;
    }
  }
  S.arrivals.sort((p, q) => p.at - q.at || (p.kind < q.kind ? -1 : 1));
  S.regularNo = 0;
  return S;
}
function upgradeMul(ctx, key) {
  let m = 1;
  for (const id in ctx.built) { const u = ctx.cfg.economy.upgrades[id]; if (u && u[key]) m *= u[key]; }
  return m;
}

function upgradeAdd(ctx, key) {
  let n = 0;
  for (const id in ctx.built) { const u = ctx.cfg.economy.upgrades[id]; if (u && u[key]) n += u[key]; }
  return n;
}

export function command(S, name, ...args) { S.queue.push([name, ...args]); }

/* ---------------------------------------------------------------- moving */
function zoneOf(map, x, y) {
  const L = map.lane;
  if (x <= L.x1 + 0.05 && y >= map.counter.y0) return 0;   // the lane
  if (x < map.counter.x1 + 0.1 && y < map.counter.y0) return 1; // the strip south of the bar
  return 2;                                                   // the floor
}
function route(map, fx, fy, tx, ty) {
  const a = zoneOf(map, fx, fy), b = zoneOf(map, tx, ty), out = [];
  if (a !== b) {
    if (a < b) { for (let z = a; z < b; z++) out.push(map.flap[z]); }
    else { for (let z = a - 1; z >= b; z--) out.push(map.flap[z]); }
  }
  out.push([tx, ty]);
  return out.map(p => [p[0], p[1]]);
}
function clampRoom(map, x, y) {
  const r = map.room; x = clamp(x, r.x0, r.x1); y = clamp(y, r.y0, r.y1);
  const c = map.counter;
  if (x > c.x0 - 0.15 && x < c.x1 + 0.15 && y > c.y0 - 0.15 && y < c.y1 + 0.15) {
    /* a tap on the counter means the nearer side of it */
    if (x < (c.x0 + c.x1) / 2) x = c.x0 - 0.15; else x = c.x1 + 0.15;
  }
  return [x, y];
}
function walk(o, speed, dt) {
  if (!o.path.length) return false;
  let left = speed * dt;
  while (left > 0 && o.path.length) {
    const [tx, ty] = o.path[0], d = dist(o.x, o.y, tx, ty);
    if (d > 0.001) o.face = tx > o.x + 0.01 ? 1 : tx < o.x - 0.01 ? -1 : o.face;
    if (d <= left) { o.x = tx; o.y = ty; left -= d; o.path.shift(); }
    else { o.x += (tx - o.x) / d * left; o.y += (ty - o.y) / d * left; left = 0; }
  }
  return !o.path.length;
}

/* ---------------------------------------------------------------- buzz */
export function stageOf(cfg, buzz) {
  const b = cfg.buzz;
  return buzz >= b.done ? 'done' : buzz >= b.sloppy ? 'sloppy' : buzz >= b.loud ? 'loud' : buzz >= b.chatty ? 'chatty' : 'fresh';
}
const STAGE_N = { fresh: 0, chatty: 1, loud: 2, sloppy: 3, done: 4 };
function addBuzz(S, ctx, p, d) {
  const before = stageOf(ctx.cfg, p.buzz);
  p.buzz = clamp(p.buzz + d, 0, 100);
  const now = stageOf(ctx.cfg, p.buzz);
  if (now !== before && STAGE_N[now] > STAGE_N[before]) say(S, p, pickLine(now, p.id + S.no));
}
function fx(S, k, x, y, text, extra) {
  S.fxN++;
  S.fx.push({ n: S.fxN, tick: S.tick, k, x, y, text, ...(extra || {}) });
  if (S.fx.length > 40) S.fx.shift();
}
const say = (S, p, text) => fx(S, 'say', p.x, p.y, text, { id: p.id });

/* ---------------------------------------------------------------- patrons */
function seatFree(S) { for (let i = 0; i < S.stools.length; i++) if (!S.stools[i]) return i; return -1; }
function spawn(S, ctx, kind) {
  const cfg = ctx.cfg, map = ctx.map, K = cfg.patrons.kinds[kind];
  const stool = seatFree(S);
  if (stool < 0) { S.turned++; fx(S, 'turned', map.door[0], map.door[1], 'Full. They left.'); return; }
  const id = S.nextId++;
  const name = kind === 'regular' ? REGULARS[(S.regularNo++ + S.no) % REGULARS.length] : NAMES[rngInt(S, 0, NAMES.length - 1)];
  const p = {
    id, kind, name, look: rngInt(S, 0, 1 << 20), x: map.door[0], y: map.door[1], face: -1, path: [[map.stoolX, map.stools[stool]]],
    state: 'in', stool, t: 0, since: S.tick, want: null, pat: 0, patMax: cfg.patrons.patienceS * K.patience * upgradeMul(ctx, 'patience'),
    drinks: 0, plan: rngInt(S, K.drinks[0], K.drinks[1]) + upgradeAdd(ctx, 'drinks'), buzz: rngRange(S, 0, 8), drove: rngNext(S) < K.drove,
    tab: 0, tip: 0, qSum: 0, qN: 0, shortN: 0, gaveUp: false, over: 0, waters: 0, cut: false, rude: false, ride: -1, safe: false, lastCall: false,
  };
  S.stools[stool] = id;
  S.patrons.push(p);
  S.guests++;
}
function setState(S, p, st, t) { p.state = st; p.t = t || 0; p.since = S.tick; }
function chooseWant(S, ctx, p) {
  const K = ctx.cfg.patrons.kinds[p.kind], taps = drinksOnTap(ctx);
  if (K.shots > 0 && rngNext(S) < K.shots) return 'shot';
  if (p.kind === 'regular' && rngNext(S) < 0.6) return taps[0];
  return taps[rngInt(S, 0, taps.length - 1)];
}
function orderNext(S, ctx, p) {
  p.want = chooseWant(S, ctx, p);
  p.pat = p.patMax;
  setState(S, p, 'want');
}
function wantsMore(S, ctx, p) {
  if (p.cut || p.gaveUp) return false;
  if (S.phase === 'closing') return false;
  if (stageOf(ctx.cfg, p.buzz) === 'done') return false;
  return p.drinks < p.plan;
}
function askTab(S, ctx, p) {
  p.want = null;
  p.pat = ctx.cfg.patrons.tabPatienceS * (p.kind === 'regular' ? 1.3 : 1);
  setState(S, p, 'tab');
}
function needsRide(cfg, p) { return p.buzz >= cfg.buzz.done || (p.drove && p.buzz >= cfg.buzz.sloppy); }
function leave(S, ctx, p) {
  const map = ctx.map;
  S.stools[p.stool] = 0; p.stool = -1; p.want = null;
  if (needsRide(ctx.cfg, p)) {
    let slot = S.rides.indexOf(0); if (slot < 0) slot = 0;
    S.rides[slot] = p.id; p.ride = slot;
    p.path = [[map.rideSpot[slot][0], map.rideSpot[slot][1]]];
    setState(S, p, 'ride');
    fx(S, 'ride', p.x, p.y, p.drove ? 'Drove here. Needs a ride.' : 'Needs a ride.', { id: p.id });
  } else {
    p.path = [[map.door[0], map.door[1]]];
    setState(S, p, 'out');
  }
}
function finish(S, ctx, p) {
  const st = ctx.cfg.stars;
  let s = st.start;
  if (p.gaveUp) s += st.gaveUp;
  s += st.overServed * p.over;
  if (p.safe) s += st.safeHome;
  if (p.qN && p.qSum / p.qN >= st.perfectAvg) s += st.perfectBonus;
  if (p.shortN) s += st.shortPours;
  s += st.water * p.waters;
  if (p.rude) s -= 1;
  S.scores.push(clamp(s, st.min, st.max));
  if (p.ride >= 0 && S.rides[p.ride] === p.id) S.rides[p.ride] = 0;
  S.patrons.splice(S.patrons.indexOf(p), 1);
}
function payTab(S, ctx, p, withTip) {
  const tip = withTip ? Math.round(p.tip) : 0;
  S.take += p.tab + tip; S.sales += p.tab; S.tips += tip;
  fx(S, 'cash', p.x, p.y, '+$' + (p.tab + tip), { id: p.id, tip });
  p.tab = 0; p.tip = 0;
}

function stepPatron(S, ctx, p) {
  const cfg = ctx.cfg, dt = ctx.dt, map = ctx.map;
  /* sober up a little, all night */
  if (p.buzz > 0 && p.stool >= 0) p.buzz = Math.max(0, p.buzz - cfg.buzz.decayPerS * dt);
  switch (p.state) {
    case 'in':
      if (walk(p, 2.1, dt)) { p.face = -1; setState(S, p, 'settle', rngRange(S, cfg.patrons.settleS[0], cfg.patrons.settleS[1])); }
      break;
    case 'settle': case 'drink': case 'rest':
      p.t -= dt;
      if (p.t <= 0) {
        if (S.phase === 'closing') askTab(S, ctx, p);
        else if (wantsMore(S, ctx, p)) orderNext(S, ctx, p);
        else askTab(S, ctx, p);
      }
      break;
    case 'want': {
      let drain = dt;
      for (const n of [p.stool - 1, p.stool + 1]) {
        const q = n >= 0 && n < S.stools.length && S.stools[n] ? S.patrons.find(o => o.id === S.stools[n]) : null;
        if (q && stageOf(cfg, q.buzz) === 'loud') { drain *= cfg.buzz.loudAnnoys; break; }
      }
      p.pat -= drain;
      if (p.pat <= 0) {
        p.gaveUp = true; S.gaveUp++; say(S, p, pickLine('gaveUp', p.id));
        payTab(S, ctx, p, false); leave(S, ctx, p);
      }
      break;
    }
    case 'tab':
      p.pat -= dt;
      if (p.pat <= 0) { fx(S, 'note', p.x, p.y, 'Left cash on the bar.', { id: p.id }); payTab(S, ctx, p, false); leave(S, ctx, p); }
      break;
    case 'ride':
      walk(p, 1.6, dt);
      break;
    case 'cab':
      p.t -= dt;
      if (p.t <= 0) {
        p.safe = true; S.safe++;
        if (p.ride >= 0 && S.rides[p.ride] === p.id) S.rides[p.ride] = 0;
        p.ride = -1;
        p.path = [[map.door[0], map.door[1]]];
        fx(S, 'safe', p.x, p.y, 'Safe home', { id: p.id });
        setState(S, p, 'out');
      }
      break;
    case 'out':
      if (walk(p, 2.1, dt)) finish(S, ctx, p);
      break;
  }
}

/* ---------------------------------------------------------------- the player */
function patronById(S, id) { for (const p of S.patrons) if (p.id === id) return p; return null; }
function targetOf(S, ctx, task) {
  const map = ctx.map;
  if (task.k === 'st') { const s = map.stations[task.id]; return s ? [s.x, s.y] : null; }
  if (task.k === 'pad') { const s = map.pads[task.id]; return s ? [s.x, s.y] : null; }
  const p = patronById(S, task.id); if (!p) return null;
  if (task.verb === 'cab') return [map.stations.phone.x, map.stations.phone.y];
  if (p.stool >= 0) return [map.serveX, map.stools[p.stool]];
  return null;
}
function stopPour(S, ctx) {
  const P = S.player, cfg = ctx.cfg, po = cfg.pour, st = ctx.map.stations[P.at];
  P.pouring = false;
  const f = P.fill, d = st.drink;
  let q, label;
  if (f < 0.15) { P.fill = 0; return; }
  if (f >= po.over) { q = po.q.spilled; label = 'Ran over'; S.waste += 1; S.take -= po.wasteCost; }
  else if (f > po.full) { q = po.q.over; label = 'Too much head'; }
  else if (f >= po.good) { q = po.q.perfect; label = 'Perfect'; S.perfect++; }
  else if (f >= po.short) { q = po.q.short; label = 'A bit short'; }
  else { q = po.q.short * 0.6; label = 'Short pour'; }
  P.carry = { d, q, short: f < po.good };
  P.at = null; P.fill = 0;
  fx(S, 'pour', P.x, P.y, label, { q });
}
function arrive(S, ctx, task) {
  const P = S.player, cfg = ctx.cfg, map = ctx.map;
  if (task.k === 'st') {
    const id = task.id;
    if (!stationOpen(ctx, id)) return;
    if (id === 'ice') { if (S.phase === 'open' && !S.iced) { S.iced = true; fx(S, 'note', P.x, P.y, 'Ice is in.'); } return; }
    if (id === 'sign') {
      if (S.phase !== 'open') return;
      if (!S.iced) { fx(S, 'note', P.x, P.y, 'Fill the ice first.'); return; }
      S.phase = 'service'; S.t = 0; fx(S, 'open', P.x, P.y, "We're open."); return;
    }
    if (id === 'phone') return;
    if (S.phase === 'open' || S.phase === 'closed' || S.phase === 'after') return;
    if (id === 'sink' && P.carry) {
      if (P.carry.d !== 'water') { S.waste++; S.take -= cfg.pour.wasteCost; }
      P.carry = null; fx(S, 'note', P.x, P.y, 'Poured out.'); return;
    }
    if (id === 'sink') { P.carry = { d: 'water', q: 1, short: false }; return; }
    if (P.carry) { fx(S, 'note', P.x, P.y, 'Hands full.'); return; }
    P.at = id; P.fill = 0; P.pouring = false; P.face = -1;
    return;
  }
  if (task.k === 'pad') return;
  const p = patronById(S, task.id); if (!p) return;
  if (task.verb === 'cab') {
    if (p.state === 'ride') {
      setState(S, p, 'cab', cfg.ride.cabS);
      fx(S, 'note', P.x, P.y, 'Cab is on the way.');
    }
    return;
  }
  if (p.stool < 0) return;
  P.face = 1;
  const seated = p.state === 'want' || p.state === 'drink' || p.state === 'settle' || p.state === 'rest';
  if (task.verb === 'cutoff') {
    if (!seated || p.cut) return;
    p.cut = true;
    const stage = stageOf(cfg, p.buzz);
    if (STAGE_N[stage] < STAGE_N.loud) { p.rude = true; say(S, p, pickLine('rude', p.id)); }
    else say(S, p, pickLine('cutoff', p.id));
    if (p.state === 'want') askTab(S, ctx, p);
    return;
  }
  if (P.carry) {
    const c = P.carry;
    if (c.d === 'water') {
      if (!seated) return;
      P.carry = null; S.waters++; p.waters++;
      addBuzz(S, ctx, p, cfg.drinks.water.buzz);
      say(S, p, pickLine('water', p.id + p.waters));
      if (p.state === 'want') { p.want = null; setState(S, p, 'rest', cfg.buzz.waterRestS); }
      return;
    }
    if (p.state !== 'want') return;
    if (c.d !== p.want) { say(S, p, pickLine('wrong', 0)); return; }
    P.carry = null;
    const stage = stageOf(cfg, p.buzz), D = cfg.drinks[c.d], K = cfg.patrons.kinds[p.kind];
    if (stage === 'sloppy' && rngNext(S) < cfg.buzz.sloppySpill) {
      S.waste++; S.take -= cfg.pour.wasteCost; say(S, p, pickLine('spill', p.id + S.tick));
      fx(S, 'spill', p.x, p.y, 'Spilled', { id: p.id });
      p.pat = Math.max(p.pat, p.patMax * 0.5);
      return;
    }
    if (STAGE_N[stage] >= STAGE_N.sloppy) { p.over++; S.overServed++; fx(S, 'over', p.x, p.y, 'Over-served', { id: p.id }); }
    p.tab += D.price;
    p.tip += D.price * cfg.patrons.tipRate * c.q * cfg.buzz.tip[stage] * K.tip * upgradeMul(ctx, 'tip');
    p.qSum += c.q; p.qN++; if (c.short) p.shortN++;
    p.drinks++; S.served++; p.lastDrink = c.d;
    addBuzz(S, ctx, p, D.buzz * K.buzz);
    p.want = null;
    setState(S, p, 'drink', rngRange(S, cfg.patrons.drinkS[0], cfg.patrons.drinkS[1]) * (D.kind === 'shot' ? 0.45 : 1));
    fx(S, 'serve', p.x, p.y, D.name, { id: p.id, q: c.q });
    return;
  }
  if (p.state === 'tab') { payTab(S, ctx, p, true); leave(S, ctx, p); }
}

function apply(S, ctx, c) {
  const P = S.player, map = ctx.map, cfg = ctx.cfg;
  const [name, a, b, v] = c;
  switch (name) {
    case 'goto': {
      if (S.phase === 'done') return false;
      if (typeof a !== 'number' || typeof b !== 'number') return false;
      if (P.pouring) stopPour(S, ctx);
      P.at = null; P.fill = 0; P.task = null;
      const [x, y] = clampRoom(map, a, b);
      P.path = route(map, P.x, P.y, x, y);
      return true;
    }
    case 'use': {
      if (S.phase === 'done') return false;
      const task = a === 'p' ? { k: 'p', id: b | 0, verb: v || null } : a === 'pad' ? { k: 'pad', id: String(b) } : { k: 'st', id: String(b) };
      const tg = targetOf(S, ctx, task); if (!tg) return false;
      if (P.pouring) stopPour(S, ctx);
      P.at = null; P.fill = 0;
      P.task = task;
      P.path = route(map, P.x, P.y, tg[0], tg[1]);
      return true;
    }
    case 'pour': {
      if (!P.at || P.pouring || P.carry) return false;
      const st = map.stations[P.at]; if (!st || !st.drink || st.drink === 'water') return false;
      P.pouring = true; P.fill = 0; return true;
    }
    case 'stop': { if (!P.pouring) return false; stopPour(S, ctx); return true; }
    case 'lockup': { if (S.phase !== 'closed') return false; S.phase = 'after'; return true; }
    case 'buy': {
      if (S.phase !== 'after') return false;
      const u = cfg.economy.upgrades[a], pad = map.pads[a];
      if (!u || !pad || S.built[a]) return false;
      if (dist(P.x, P.y, pad.x, pad.y) > 1.2) return false;
      if (cashNow(S) < u.cost) return false;
      S.built[a] = 1; S.spent += u.cost; S.bought.push(a);
      fx(S, 'built', pad.x, pad.y, u.name, { id: a });
      return true;
    }
    case 'end': { if (S.phase !== 'after') return false; S.phase = 'done'; S.done = true; return true; }
  }
  return false;
}
export function cashNow(S) { return S.bank + (S.result ? S.result.take + S.result.bonus : S.take) - S.spent; }

/* ---------------------------------------------------------------- the tick */
export function step(S, ctx) {
  if (S.done) return;
  const cfg = ctx.cfg, dt = ctx.dt, N = cfg.night, P = S.player;
  /* commands first, stamped with the tick they took effect on */
  while (S.queue.length) {
    const c = S.queue.shift();
    if (apply(S, ctx, c)) S.log.push([S.tick, ...c]);
  }
  /* the clock */
  if (S.phase === 'service' || S.phase === 'last') {
    S.t += dt;
    while (S.arrivals.length && S.phase === 'service' && S.arrivals[0].at <= S.t) {
      const a = S.arrivals.shift();
      for (let i = 0; i < a.n; i++) spawn(S, ctx, a.kind);
    }
    if (S.phase === 'service' && S.t >= N.serviceS) {
      S.phase = 'last'; S.arrivals.length = 0;
      fx(S, 'last', 4, 8, 'Last call!');
      for (const p of S.patrons) if (p.stool >= 0 && !p.cut && !p.lastCall && stageOf(cfg, p.buzz) !== 'done') {
        p.lastCall = true;
        if (p.drinks >= p.plan) p.plan = p.drinks + 1;
        if (p.state === 'tab') orderNext(S, ctx, p);
      }
    }
    if (S.phase === 'last' && S.t >= N.serviceS + N.lastCallS) {
      S.phase = 'closing';
      fx(S, 'lights', 4, 8, 'Lights up. Time to go home.');
      for (const p of S.patrons) if (p.state === 'want' || p.state === 'settle' || p.state === 'rest') askTab(S, ctx, p);
    }
  }
  /* the player */
  if (P.path.length) { P.walking = true; if (walk(P, cfg.player.speed, dt)) { P.walking = false; const t = P.task; P.task = null; if (t) arrive(S, ctx, t); } }
  else P.walking = false;
  if (P.pouring) {
    const d = cfg.drinks[ctx.map.stations[P.at].drink];
    P.fill += dt / d.fillS;
    if (P.fill >= cfg.pour.over) stopPour(S, ctx);
  }
  /* the patrons, oldest first; a list copy, because one can leave mid-loop */
  for (const p of S.patrons.slice()) {
    stepPatron(S, ctx, p);
    if (S.patrons.includes(p) && p.state !== 'ride' && S.tick - p.since > N.watchdogS * cfg.tickHz) {
      S.stuck++; if (p.stool >= 0) S.stools[p.stool] = 0;
      p.stool = -1; p.path = [[ctx.map.door[0], ctx.map.door[1]]]; setState(S, p, 'out');
    }
  }
  if (S.phase === 'closing' && !S.patrons.length) close(S, ctx);
  S.tick++;
}

function close(S, ctx) {
  const cfg = ctx.cfg;
  const stars = S.scores.length ? Math.round(S.scores.reduce((a, b) => a + b, 0) / S.scores.length * 10) / 10 : cfg.stars.repStart;
  const take = Math.round(S.take);
  const goalMet = take >= S.goal;
  const bonus = goalMet ? cfg.economy.goalBonus : 0;
  const rep = Math.round((S.rep * cfg.stars.repKeep + stars * (1 - cfg.stars.repKeep)) * 100) / 100;
  const r = { no: S.no, take, sales: S.sales, tips: S.tips, served: S.served, guests: S.guests, safe: S.safe, gaveUp: S.gaveUp,
    overServed: S.overServed, turned: S.turned, waste: S.waste, waters: S.waters, perfect: S.perfect, stars, goal: S.goal, goalMet, bonus, rep, stuck: S.stuck, ticks: S.tick };
  r.checksum = checksum(JSON.stringify(r));
  S.result = r;
  S.phase = 'closed';
  S.player.path = []; S.player.task = null; S.player.at = null; S.player.carry = null; S.player.pouring = false;
}

/* The night is over: the bar as it stands for tomorrow. */
export function endNight(S, ctx, bar) {
  const r = S.result;
  const next = {
    ...bar, night: bar.night + 1, cash: cashNow(S), rep: r.rep, built: { ...S.built }, best: Math.max(bar.best || 0, r.take),
    nights: [...(bar.nights || []).slice(-29), { no: r.no, take: r.take, stars: r.stars, safe: r.safe, goalMet: r.goalMet, bought: S.bought.slice() }],
  };
  return { bar: next, result: { ...r, spent: S.spent, bought: S.bought.slice(), cashAfter: next.cash } };
}

/* Re-run a night from its bar and command log. Same rules, same answer. */
export function replay(bar, log, cfg, map, maxTicks = 40000) {
  const ctx = makeCtx(bar, cfg, map), S = startNight(bar, cfg, map);
  let i = 0;
  while (!S.done && S.tick < maxTicks) {
    while (i < log.length && log[i][0] === S.tick) { S.queue.push(log[i].slice(1)); i++; }
    if (i < log.length && log[i][0] < S.tick) return null;
    step(S, ctx);
  }
  return S.done ? { S, result: S.result } : null;
}

/* ---------------------------------------------------------------- reading the night */
export function clockOf(S, cfg) {
  const N = cfg.night;
  let m;
  if (S.phase === 'open') m = N.openMin;
  else if (S.phase === 'service') m = N.openMin + (N.lastCallMin - N.openMin) * Math.min(1, S.t / N.serviceS);
  else if (S.phase === 'last') m = N.lastCallMin + (N.closeMin - N.lastCallMin) * Math.min(1, (S.t - N.serviceS) / N.lastCallS);
  else m = N.closeMin;
  m = Math.floor(m) % (24 * 60);
  const h = Math.floor(m / 60), mm = m % 60, h12 = ((h + 11) % 12) + 1;
  return h12 + ':' + (mm < 10 ? '0' : '') + mm + (h >= 12 ? ' PM' : ' AM');
}
export function padAt(S, ctx) {
  if (S.phase !== 'after') return null;
  for (const id in ctx.map.pads) { const p = ctx.map.pads[id]; if (dist(S.player.x, S.player.y, p.x, p.y) < 0.9) return id; }
  return null;
}

/* THE GOAL LINE: what to do next, in one short sentence, and where.
 * The page shows the text; the bot does the act. Nothing else guides a new player. */
export function goalOf(S, ctx) {
  const cfg = ctx.cfg, P = S.player, map = ctx.map;
  const st = id => ({ act: 'use', k: 'st', id, key: 'st:' + id });
  if (S.phase === 'done') return { text: '', act: 'none', key: 'done' };
  if (S.phase === 'open') {
    if (!S.iced) return { text: 'Your uncle left you the bar. Fill the ice bin.', ...st('ice') };
    return { text: 'Flip the sign. Time to open.', ...st('sign') };
  }
  if (S.phase === 'closed') return { text: 'Lock up.', act: 'lockup', key: 'lockup' };
  if (S.phase === 'after') {
    const cash = cashNow(S);
    for (const id of upgradeList(cfg)) {
      const u = cfg.economy.upgrades[id];
      if (S.built[id] || cash < u.cost) continue;
      const pad = map.pads[id];
      const here = dist(P.x, P.y, pad.x, pad.y) < 0.9;
      return { text: here ? 'Buy the ' + u.name.toLowerCase() + ' for $' + u.cost + '.' : 'Walk to the ' + u.name.toLowerCase() + ' pad. You can afford it.', act: here ? 'buy' : 'use', k: 'pad', id, key: 'pad:' + id };
    }
    return { text: 'Open tomorrow when you are ready.', act: 'end', key: 'end' };
  }
  if (P.at) {
    const d = cfg.drinks[map.stations[P.at].drink];
    return { text: P.pouring ? 'Let go in the green.' : 'Hold to pour the ' + d.name + '.', act: 'pour', key: 'pour:' + P.at, target: (cfg.pour.good + cfg.pour.full) / 2 };
  }
  const seated = S.patrons.filter(p => p.stool >= 0);
  const byPat = (a, b) => a.pat - b.pat || a.id - b.id;
  const pat = (p, verb) => ({ act: 'use', k: 'p', id: p.id, verb: verb || null, key: 'p:' + p.id + ':' + (verb || '') });
  /* hands full: serve it */
  if (P.carry) {
    const c = P.carry;
    if (c.d === 'water') {
      const t = seated.filter(p => ['want', 'drink', 'settle', 'rest'].includes(p.state)).sort((a, b) => b.buzz - a.buzz || a.id - b.id)[0];
      if (t) return { text: 'Give ' + t.name + ' the water.', ...pat(t) };
    } else {
      const t = seated.filter(p => p.state === 'want' && p.want === c.d && STAGE_N[stageOf(cfg, p.buzz)] < STAGE_N.sloppy).sort(byPat)[0];
      if (t) return { text: 'Serve the ' + cfg.drinks[c.d].name + ' to ' + t.name + '.', ...pat(t) };
    }
    return { text: 'Nobody wants that. Pour it out at the sink.', ...st('sink') };
  }
  const ride = S.patrons.filter(p => p.state === 'ride').sort((a, b) => a.id - b.id)[0];
  if (ride) return { text: ride.name + ' needs a ride. Call a cab.', ...pat(ride, 'cab') };
  const tab = seated.filter(p => p.state === 'tab').sort(byPat)[0];
  const want = seated.filter(p => p.state === 'want').sort(byPat)[0];
  /* a tab about to walk is worth more than a fresh order */
  if (tab && (!want || tab.pat < want.pat + 4)) return { text: 'Close ' + tab.name + "'s tab.", ...pat(tab) };
  if (want) {
    if (STAGE_N[stageOf(cfg, want.buzz)] >= STAGE_N.sloppy) return { text: want.name + ' is sloppy. Pour a water instead.', ...st('sink') };
    const d = cfg.drinks[want.want], sid = d.kind === 'shot' ? 'shot' : 'tap' + d.tap;
    return { text: 'Pour a ' + d.name + ' for ' + want.name + '.', ...st(sid) };
  }
  if (tab) return { text: 'Close ' + tab.name + "'s tab.", ...pat(tab) };
  if (S.phase === 'closing') return { text: 'Lights are up. Get everyone home.', act: 'wait', key: 'wait', x: 1.4, y: 6 };
  if (S.phase === 'last') return { text: 'Last call. One more round.', act: 'wait', key: 'wait', x: 1.4, y: 8.4 };
  return { text: seated.length ? 'Keep an eye on your stools.' : 'Watch the door. Here they come.', act: 'wait', key: 'wait', x: 1.4, y: 8.4 };
}
export { PHASES };
