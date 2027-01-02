/* The simulation: determinism, routing, the watchdog, the economy step, config as data. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../config.js';
import { MAP } from '../map.js';
import { usualNext, tourneyPay, tourneyCost, tomorrowOf, lossOf, opensAt, the, bareName, payOf, stakesOf, crewed, handsFree, sigOf, sigCost, sigName, leftOf, opensOn, rateGreens, shyOf, toSteps, toPlaces, bringForward, prestigeOf, quietAt, lookNow, duesOf, seatsOf, eachSpends, stepsUp, trapsOf, holeStep, jobOpen, buildOf, topOf, greensAt, greensNow, wearOf, nextSpend, asksOf, owedOf, sheetPlan, fleetAt, cartPace, cartsFor, cartsAt, wantedOf, lookOf, staffRoster, groundsLeft, gateOf, FILED, moodOf, priceOf, priceList, recordsOf, trophiesOf, brandOf, decoCheck, rivalStars, rivalPull, pathNet, designCheck, designDecode, designEncode, designBudget, holesOf, newCourse, startShift, step, coast, endShift, makeCtx, replay, command, roundPlan, buildRoute, goalOf, starsOf, goalFor, stations, migrateCourse, levelOf, upgradeCost, feeOf, shopList, looksOf, placeCard, placeAt, shown, obShown, tierRank, ring2, milestoneOf, milestonesOf, membersOf, rivalStars as rivalAt, trainCost, resume, wardrobeOf, hasItem, itemOf, candidates, crewFx, crewOf, skillOf, lessonWorth, lessonDeal, hcpText, champCost, perksOf, teamOf, landMap, staffingOf, gmShare, gmCost, clubsOf, hereAfter } from '../sim.js';
import { makeBot } from '../bot.js';
import { unstaffed } from './crews.mjs';
import { playRounds } from '../shot.js';
import { runShifts } from '../headless.mjs';

const clone = o => JSON.parse(JSON.stringify(o));
function play(course, cfg = CONFIG, each) {
  const ctx = makeCtx(course, cfg, MAP), S = startShift(course, cfg, MAP), bot = makeBot();
  while (!S.done) { if (each) each(S, ctx); else bot(S, ctx); step(S, ctx); }
  return { S, ctx, end: endShift(S, ctx, course) };
}

test('the sim uses no clock, no DOM, no Math.random and no engine-dependent maths', () => {
  for (const f of ['sim.js', 'shot.js', 'rng.js', 'bot.js']) {
    const src = fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const bad = src.match(/Math\.(random|sin|cos|tan|atan2?|asin|acos|pow|exp|log\w*|hypot|cbrt|sinh|cosh|tanh)\b|\*\*|\bDate\b|\bperformance\b|(?<![.\w])document\b|(?<![.\w])window\b|setTimeout|localStorage/);
    assert.equal(bad, null, f + ' uses ' + (bad && bad[0]));
  }
});

test('the same seed and the same commands give the same shift', () => {
  const a = play(newCourse(CONFIG, MAP, 42)), b = play(newCourse(CONFIG, MAP, 42)), c = play(newCourse(CONFIG, MAP, 43));
  assert.deepEqual(a.end, b.end);
  assert.notEqual(a.end.result.checksum, c.end.result.checksum);
});

test('a shift replays from its command log to the same result', () => {
  const course = newCourse(CONFIG, MAP, 7), a = play(course);
  const again = replay(course, clone(a.S.log), CONFIG, MAP);
  assert.deepEqual(again, a.end);
  assert.ok(JSON.stringify(a.S.log).length < 12000, 'the log stays small: ' + JSON.stringify(a.S.log).length + ' bytes');
});

test('a replay refuses a debug command, a bad log and an endless one', () => {
  const course = newCourse(CONFIG, MAP, 7);
  assert.equal(replay(course, [[5, 'cash', 5000]], CONFIG, MAP), null);
  assert.equal(replay(course, [[5, 'spawn']], CONFIG, MAP), null);
  assert.equal(replay(course, [[9, 'dir', 1], [3, 'dir', 2]], CONFIG, MAP), null);
  assert.equal(replay(course, 'nope', CONFIG, MAP), null);
  assert.equal(replay(course, [[1.5, 'dir', 1]], CONFIG, MAP), null);
  assert.equal(replay(course, new Array(7000).fill([1, 'dir', 1]), CONFIG, MAP), null);
  assert.ok(replay(course, [], CONFIG, MAP), 'an empty log is a shift nobody played');
});

test('twenty shifts in a row: no stuck group, none cut off, every replay matches', () => {
  for (const seed of [1, 2, 3]) {
    const { results } = runShifts({ shifts: 20, seed, check: true });
    assert.equal(results.reduce((a, r) => a + r.stuck + r.cutOff, 0), 0, 'seed ' + seed);
  }
});

test('nobody at the controls and nobody on the staff: every group walks off, nothing sticks, the shift still ends', () => {
  const { results } = runShifts({ shifts: 5, seed: 4, idle: true, course: unstaffed(CONFIG, MAP, 4) });
  for (const r of results) { assert.equal(r.stuck + r.cutOff, 0); assert.equal(r.rounds, 0); assert.ok(r.walkOffs >= 2); assert.equal(r.cash, 0); }
});

test('the goal line alone gets a new player through the first shift, goal met', () => {
  for (let i = 1; i <= 120; i++) {
    const seed = i * 7919, { end } = play(newCourse(CONFIG, MAP, seed));
    assert.ok(end.result.goalMet, 'seed ' + seed + ' earned $' + end.result.cash + ' against $' + end.result.goal);
    assert.ok(end.result.rounds >= 2);
  }
});

test('the goal line always says something, with a place to go', () => {
  const course = newCourse(CONFIG, MAP, 3);
  play(course, CONFIG, (S, ctx) => {
    const g = goalOf(S, ctx);
    assert.ok(g && g.text.length > 3 && g.text.length <= 60 && Number.isFinite(g.x) && Number.isFinite(g.y), JSON.stringify(g));
  });
});

test('a round follows what is open', () => {
  /* every open hole once: nobody plays a hole twice (the owner, 2026-11-30) */
  for (const open of [[1, 2, 3], [1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6, 7, 8]]) assert.deepEqual(roundPlan(open), open);
  const nine = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  assert.deepEqual(roundPlan(nine), nine);
  assert.equal(roundPlan(nine, true).length, 18);
  const all = Array.from({ length: 18 }, (_, i) => i + 1);
  assert.deepEqual(roundPlan(all, true), all);
});

test('the route graph is made from the hole list, for all 18 holes of land', () => {
  const r3 = buildRoute(MAP, [1, 2, 3]), r6 = buildRoute(MAP, [1, 2, 3, 4, 5, 6]);
  assert.equal(r3.plan.length, 3);
  assert.deepEqual(r6.plan, [1, 2, 3, 4, 5, 6]);
  for (const h of MAP.holes) { assert.ok(r3.holes[h.ord].len > 10); assert.ok(r3.holes[h.ord].wait); }
  assert.equal(MAP.holes.length, 18, 'all 18 holes are on the map (the owner, 2026-11-30)');
  assert.deepEqual(MAP.holes.map(h => h.ord), Array.from({ length: 18 }, (_, i) => i + 1));
  assert.deepEqual(MAP.openAtStart, [1, 2, 3, 4, 5, 6], 'six open, the rest locked (the owner, 2026-11-30)');
  for (const h of MAP.holes) for (const p of h.line) assert.ok(p.x > MAP.bounds.x0 && p.x < MAP.bounds.x1 && p.y > MAP.road.y + 6 && p.y < MAP.bounds.y1, 'hole ' + h.ord + ' is on the property, clear of the road');
  /* the back nine starts and finishes near the clubhouse, as a real course does */
  const near = (p, r) => Math.hypot(p.x - MAP.clubhouse.x, p.y - MAP.clubhouse.y) < r;
  assert.ok(near(MAP.holes[9].line[0], 50) && near(MAP.holes[17].line[MAP.holes[17].line.length - 1], 50));
  /* each hole's tee is a short walk from the green before it, except where the course comes home to the clubhouse:
     after 3 (4 is the second starting tee) and after 9 (the turn) */
  for (let i = 1; i < 18; i++) { const g = MAP.holes[i - 1].line[MAP.holes[i - 1].line.length - 1], t = MAP.holes[i].line[0]; if (i !== 3 && i !== 9) assert.ok(Math.hypot(t.x - g.x, t.y - g.y) < 16, 'green ' + i + ' to tee ' + (i + 1)); }
});

test('a course saved when the map had nine holes gets the other nine, closed', () => {
  const c = newCourse(CONFIG, MAP, 5); c.holes = c.holes.slice(0, 9); c.holes[0].green = 77;
  const m = migrateCourse(clone(c), CONFIG, MAP);
  assert.equal(m.holes.length, 18); assert.equal(m.holes[0].green, 77);
  for (const h of m.holes.slice(9)) { assert.equal(h.open, false); assert.equal(h.green, CONFIG.stars.greenStart); assert.equal(h.par, MAP.holes[h.ord - 1].par); }
  const { end } = play(m);
  assert.equal(end.course.holes.length, 18);
});

test('opening hole 4 needs no engine change: golfers play it', () => {
  const course = newCourse(CONFIG, MAP, 11);
  course.holes[3].open = true;
  const { end, S } = play(course);
  assert.equal(end.result.stuck + end.result.cutOff, 0);
  assert.ok(S.groups.some(g => g.scores.length === 6 && g.tot), 'a group finished a six hole round over four holes');
});

test('one group to a hole, and a gap between groups sent off tee 1', () => {
  let lastTee = -1e9;
  const seen = new Set();
  play(newCourse(CONFIG, MAP, 5), CONFIG, (S, ctx) => {
    makeBotOnce(S, ctx);
    const on = {};
    for (const g of S.groups) if (g.st === 'play') { assert.ok(!on[g.ord], 'two groups on hole ' + g.ord); on[g.ord] = 1;
      if (g.hi === 0 && !seen.has(g.id)) { seen.add(g.id); assert.ok(g.t0 - lastTee >= CONFIG.shift.teeGapS * CONFIG.shift.tick, 'tee 1 gap'); lastTee = g.t0; } }
  });
});
const bots = new WeakMap();
function makeBotOnce(S, ctx) { if (!bots.has(S)) bots.set(S, makeBot()); bots.get(S)(S, ctx); }

test('the watchdog moves a group that stops advancing, and counts it', () => {
  const course = newCourse(CONFIG, MAP, 6), ctx = makeCtx(course, CONFIG, MAP), S = startShift(course, CONFIG, MAP), bot = makeBot();
  let broke = null;
  while (!S.done) {
    bot(S, ctx); step(S, ctx);
    if (!broke) { broke = S.groups.find(g => g.st === 'play'); if (broke) { broke.t1 = 1e9; S.busy[broke.ord] = broke.id; } }
  }
  const r = endShift(S, ctx, course).result;
  assert.equal(r.stuck, 1, 'the frozen group was counted');
  assert.equal(r.cutOff, 0);
  assert.ok(r.ticks < (CONFIG.shift.dawnS + CONFIG.shift.openS + CONFIG.shift.closeMaxS) * CONFIG.shift.tick, 'and the course carried on');
});

test('the economy: fees at check in, a full refund and a one star review on a walk off, tips at the end', () => {
  const course = unstaffed(CONFIG, MAP, 8), { S, end } = play(course);
  const r = end.result;
  assert.equal(r.fees, S.tally.fees - S.tally.refunds);
  assert.equal(r.cash, r.fees + r.tips);
  assert.ok(r.tips <= Math.round(S.tally.fees * CONFIG.economy.tipMax) && r.tips > 0);
  assert.equal(r.cashAfter, course.cash + r.cash + r.bonus - r.spent);
  assert.equal(end.course.cash, r.cashAfter);
  assert.equal(end.course.shiftsFiled, 1);
  /* nobody there: every group walks off, each a refund (nothing was paid) and a one star review */
  const idle = play(unstaffed(CONFIG, MAP, 8), CONFIG, () => {});
  assert.equal(idle.end.result.cash, 0);
  assert.equal(idle.end.course.reviews.filter(v => v === CONFIG.stars.walkOffReview).length, idle.end.result.walkOffs);
  assert.ok(idle.end.course.stars < CONFIG.stars.start);
});

test('a walk off after paying refunds the whole fee', () => {
  const course = unstaffed(CONFIG, MAP, 9), ctx = makeCtx(course, CONFIG, MAP), S = startShift(course, CONFIG, MAP), bot = makeBot();
  let paid = false;
  while (!S.done) { if (!paid) bot(S, ctx); step(S, ctx); if (S.tally.fees > 0) paid = true; }   // check one group in, then stand still
  assert.ok(S.tally.fees > 0 && S.tally.refunds > 0, 'a paid group walked off the tee');
  assert.equal(S.cash, S.cash0 + S.tally.fees - S.tally.refunds + S.tally.tips);
});

test('stars: a new course starts at the start value, and the window is the last forty reviews', () => {
  assert.equal(starsOf([], CONFIG), CONFIG.stars.start);
  assert.equal(starsOf(new Array(40).fill(5), CONFIG), 5);
  assert.equal(starsOf(new Array(80).fill(1).concat(new Array(40).fill(4)), CONFIG), 4);
  assert.ok(starsOf([5], CONFIG) > CONFIG.stars.start);
});

test('a place: its pad opens a card, and buying from the card builds it', () => {
  const course = unstaffed(CONFIG, MAP, 1); course.cash = CONFIG.economy.pads.cart_barn.cost;
  course.levels = Object.assign({}, course.levels, { shop: 3 });   // two levels bought: the cart barn's pad shows (the reveal has a test of its own)
  const ctx = makeCtx(course, CONFIG, MAP), S = startShift(course, CONFIG, MAP), pad = MAP.places.cart_barn;
  /* from anywhere else, a buy does nothing: the card belongs to the pad */
  command(S, 'buy', 'build', 'cart_barn'); step(S, ctx);
  assert.equal(S.pads.cart_barn.st, 'open'); assert.equal(S.cash, course.cash);
  S.player.x = pad.x; S.player.y = pad.y;
  assert.equal(placeAt(S, ctx), 'cart_barn');
  const card = placeCard(S, ctx, 'cart_barn');
  assert.deepEqual(card.items.map(i => i.kind), ['build']); assert.equal(card.items[0].can, true);
  command(S, 'buy', 'build', 'cart_barn'); step(S, ctx);
  assert.equal(S.pads.cart_barn.st, 'building'); assert.equal(S.cash, 0); assert.equal(S.tally.spent, CONFIG.economy.pads.cart_barn.cost);
  command(S, 'buy', 'build', 'cart_barn'); step(S, ctx);
  assert.equal(S.tally.spent, CONFIG.economy.pads.cart_barn.cost, 'it cannot be bought twice');
  for (let i = 0; i < CONFIG.economy.pads.cart_barn.buildS * CONFIG.shift.tick + 5; i++) step(S, ctx);
  assert.equal(S.pads.cart_barn.st, 'done'); assert.equal(S.carts, true);
  assert.deepEqual([...new Set(placeCard(S, ctx, 'cart_barn').items.map(i => i.kind))], ['up', 'hire', 'train', 'move', 'fire', 'post'], 'built, its card offers a level, the person who came with it, and two ways to advertise for a better one');
  assert.ok(S.staff.attendant === 1 && S.crew.attendant.raw);
  /* no cash, nothing on the card can be bought */
  const poor = unstaffed(CONFIG, MAP, 1); poor.levels = course.levels; const P = startShift(poor, CONFIG, MAP);
  assert.equal(placeCard(P, ctx, 'cart_barn').items[0].can, false);
  assert.equal(stations(P, ctx, []).find(x => x.place === 'cart_barn').can, false);
  /* one pad a place, each on the map */
  const pads = stations(P, ctx, [], true).filter(x => x.pad);
  const showing = Object.keys(CONFIG.economy.places).filter(id => shown(P, CONFIG, id)).length;
  assert.equal(pads.length, showing + MAP.obstacles.filter(o => obShown(P, CONFIG, o)).length, 'a pad a place that shows, and one on every obstacle that shows');
  for (const id in CONFIG.economy.places) assert.ok(MAP.places[id], id + ' has a pad');
});

test('holes 1 to 6 open on day one; 4 to 6 on Classic, rebuilt to another layout only after hours', () => {
  const course = newCourse(CONFIG, MAP, 1); course.cash = 9000;
  assert.deepEqual(course.holes.filter(h => h.open).map(h => h.ord), [1, 2, 3, 4, 5, 6]);
  for (const o of [4, 5, 6]) { assert.equal(course.layouts[o], 'classic'); assert.equal(course.unlocks['hole_' + o], 'done'); }
  const ctx = makeCtx(course, CONFIG, MAP), S = startShift(course, CONFIG, MAP), at = MAP.places.hole_4;
  assert.deepEqual(ctx.route.plan, [1, 2, 3, 4, 5, 6]);
  S.player.x = at.x; S.player.y = at.y;
  /* during the day: the other two layouts are on the card, locked */
  let card = placeCard(S, ctx, 'hole_4'), lay = card.items.filter(i => i.kind === 'layout');
  assert.deepEqual(lay.map(i => i.layout).sort(), ['short', 'signature']);
  assert.ok(lay.every(i => i.locked && !i.can));
  for (const it of lay) assert.equal(it.cost, Math.round(CONFIG.economy.pads.hole_4.cost * CONFIG.economy.layouts[it.layout].cost / 5) * 5);
  command(S, 'buy', 'layout', 'hole_4:signature'); step(S, ctx);
  assert.equal(S.layouts[4], 'classic', 'not while golfers are out');
  assert.ok(!shopList(S, ctx).some(i => i.kind === 'layout'), 'a rebuild is never the goal line\'s next step');
  /* after hours: rebuild hole 4 as Signature; its design is cleared */
  while (S.phase !== 'after') step(S, ctx);
  S.designs[4] = 'b:-25.5:21.6'; S.player.x = at.x; S.player.y = at.y;
  card = placeCard(S, ctx, 'hole_4'); const sig = card.items.find(i => i.kind === 'layout' && i.layout === 'signature');
  assert.ok(sig.can);
  const cash = S.cash; command(S, 'buy', 'layout', 'hole_4:signature'); step(S, ctx);
  assert.equal(S.layouts[4], 'signature'); assert.equal(S.cash, cash - sig.cost); assert.equal(S.designs[4], undefined);
  assert.equal(S.holes[3].par, MAP.layouts[4].signature.par);
  command(S, 'end'); while (!S.done) step(S, ctx);
  const c = endShift(S, ctx, course).course;
  assert.equal(c.layouts[4], 'signature'); assert.equal(c.holes[3].par, MAP.layouts[4].signature.par);
  const next = makeCtx(c, CONFIG, MAP);
  assert.equal(next.geoms[4].hazards.filter(z => z.type === 'water').length, 1, 'its water is in the shot model, in yards');
  assert.equal(next.geoms[4].hazards[0].x, MAP.layouts[4].signature.hazards[0].x * CONFIG.shot.yardsPerUnit);
});

test('hole 7 is bought next, mown clear, and opens the next morning; 8 waits for it', () => {
  const course = newCourse(CONFIG, MAP, 1); course.cash = 9000;
  course.cleared = MAP.obstacles.filter(o => o.blocks).map(o => o.id);   // its plot is clear (the obstacles have a test of their own)
  course.shiftsFiled = CONFIG.economy.places.hole_7.reveal.day;          // and its pad shows
  const ctx = makeCtx(course, CONFIG, MAP), S = startShift(course, CONFIG, MAP), at = MAP.places.hole_7;
  S.player.x = at.x; S.player.y = at.y;
  const card = placeCard(S, ctx, 'hole_7');
  assert.equal(card.st, 'open'); assert.deepEqual(card.items.map(i => [i.kind, i.id, i.cost]), [['build', 'hole_7', CONFIG.economy.pads.hole_7.cost]]);
  assert.equal(placeCard(S, ctx, 'hole_8').st, 'locked');
  command(S, 'buy', 'build', 'hole_7'); step(S, ctx);
  assert.equal(S.pads.hole_7.st, 'clearing'); assert.equal(S.layouts[7], undefined);
  let c = endShift(S, ctx, course).course, r = null;
  for (let i = 0; i < 3 && !c.holes[6].open; i++) { const p = play(c); r = p.end.result; c = p.end.course; }
  assert.equal(c.holes[6].open, true); assert.equal(c.unlocks.hole_7, 'done'); assert.deepEqual(r.opened, [7]);
  assert.equal(c.holes[6].par, MAP.holes[6].par);
  const next = makeCtx(c, CONFIG, MAP), T = startShift(c, CONFIG, MAP);
  assert.deepEqual(next.route.plan, [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(placeCard(T, next, 'hole_8').st, 'open');
  assert.deepEqual(placeCard(T, next, 'hole_7').items.map(i => i.kind), ['up']);
  assert.ok(T.greens[7] >= 0 && T.greens[7] <= 100, 'a new hole has a real green');
});

test('a course from when one opened with three holes gets 4 to 6, and its money back for one it was building', () => {
  const c = newCourse(CONFIG, MAP, 4);
  for (const o of [4, 5, 6]) { c.holes[o - 1].open = false; delete c.unlocks['hole_' + o]; }
  c.unlocks.hole_4 = 'building'; delete c.layouts; c.cash = 10;
  const m = migrateCourse(c, CONFIG, MAP);
  assert.deepEqual(m.holes.filter(h => h.open).map(h => h.ord), [1, 2, 3, 4, 5, 6]);
  assert.equal(m.cash, 10 + Math.round(CONFIG.economy.pads.hole_4.cost * CONFIG.economy.layouts.classic.cost / 5) * 5, 'bought before there was a choice: refunded at Classic');
  assert.equal(m.layouts[4], 'classic');
  const { end } = play(m);
  assert.deepEqual(holesOf(MAP, end.course.layouts)[3].line, MAP.layouts[4].classic.line);
  assert.deepEqual(MAP.layouts[4].classic.line, MAP.holes[3].line, 'classic is the map\'s own line');
  for (const o of [4, 5, 6]) assert.equal(MAP.layouts[o].classic.par, MAP.holes[o - 1].par);
  assert.equal(migrateCourse(m, CONFIG, MAP).cash, m.cash, 'only once');
});

test('the layouts trade: short plays fast and earns least, signature earns most', () => {
  const geo = key => { const c = newCourse(CONFIG, MAP, 1); c.layouts = { 4: key, 5: key, 6: key }; return holesOf(MAP, c.layouts).slice(3, 6); };
  const par = key => geo(key).reduce((a, h) => a + h.par, 0);
  assert.ok(par('short') < par('classic') && par('classic') < par('signature'), 'pars ' + par('short') + ' ' + par('classic') + ' ' + par('signature'));
  const L = CONFIG.economy.layouts;
  assert.ok(L.short.fee < L.classic.fee && L.classic.fee < L.signature.fee);
  assert.ok(L.short.design < L.classic.design && L.classic.design < L.signature.design);
  assert.ok(geo('signature').every(h => h.hazards.length >= 1) && geo('signature').some(h => h.hazards.some(z => z.type === 'water')));
  /* every layout's tee is its hole's tee, and every hazard sits within reach of its line */
  for (const o of [4, 5, 6]) for (const key in MAP.layouts[o]) {
    const l = MAP.layouts[o][key];
    assert.deepEqual(l.line[0], MAP.holes[o - 1].line[0]);
    for (const z of l.hazards) { let best = 1e9; for (let i = 1; i < l.line.length; i++) { const a = l.line[i - 1], b = l.line[i], vx = b.x - a.x, vy = b.y - a.y, t = Math.max(0, Math.min(1, ((z.x - a.x) * vx + (z.y - a.y) * vy) / (vx * vx + vy * vy))); best = Math.min(best, Math.hypot(z.x - a.x - vx * t, z.y - a.y - vy * t)); } assert.ok(best < 6, o + ' ' + key + ' hazard ' + best); }
  }
});

test('going Public: it waits for nine holes and the stars, then pays more from the next morning', () => {
  const c = unstaffed(CONFIG, MAP, 6), T = CONFIG.economy.tiers.public;
  assert.equal(T.holes, 9);
  for (const o of [7, 8, 9]) { c.unlocks['hole_' + o] = 'done'; c.holes[o - 1].open = true; }
  c.shiftsFiled = 20; c.cash = T.cost + 500;
  const ctx = makeCtx(c, CONFIG, MAP), at = MAP.places.clubhouse;
  /* too few stars: the step is on the card, locked */
  c.stars = T.stars - 0.5; let S = startShift(c, CONFIG, MAP); S.player.x = at.x; S.player.y = at.y;
  let it = placeCard(S, ctx, 'clubhouse').items.find(i => i.kind === 'tier');
  assert.ok(it && it.locked && !it.can);
  command(S, 'buy', 'tier', 'public'); step(S, ctx); assert.equal(S.tier, 'muni');
  /* too few holes */
  const few = clone(c); few.stars = 4; few.holes[8].open = false; few.unlocks.hole_9 = 'clearing';
  S = startShift(few, CONFIG, MAP); assert.ok(placeCard(S, makeCtx(few, CONFIG, MAP), 'clubhouse').items.find(i => i.kind === 'tier').locked);
  /* ready */
  c.stars = T.stars + 0.5; S = startShift(c, CONFIG, MAP); S.player.x = at.x; S.player.y = at.y;
  it = placeCard(S, ctx, 'clubhouse').items.find(i => i.kind === 'tier');
  assert.ok(it.can && !it.locked);
  const fee0 = feeOf(S, ctx);
  command(S, 'buy', 'tier', 'public'); step(S, ctx);
  assert.equal(S.tier, 'public'); assert.equal(S.cash, c.cash - T.cost);
  assert.equal(feeOf(S, ctx), fee0, 'the day already booked plays at the old prices');
  while (!S.done) { step(S, ctx); if (S.phase === 'after') command(S, 'end'); }
  const next = endShift(S, ctx, c).course;
  assert.equal(next.tier, 'public');
  const P = startShift(next, CONFIG, MAP), M = startShift(Object.assign(clone(next), { tier: 'muni' }), CONFIG, MAP);
  assert.equal(Math.round(feeOf(P, ctx) * 1000), Math.round(feeOf(M, ctx) * T.fee * 1000));
  assert.ok(P.groups.length > M.groups.length, 'more groups book a public course');
  assert.ok(P.goal > M.goal);
  /* league players only at a public course */
  const kinds = new Set();
  for (let seed = 1; seed < 60; seed++) { const k = clone(next); k.seed = seed; for (const g of startShift(k, CONFIG, MAP).groups) kinds.add(g.type); }
  assert.ok(kinds.has('league'));
  for (let seed = 1; seed < 60; seed++) { const k = clone(next); k.seed = seed; k.tier = 'muni'; for (const g of startShift(k, CONFIG, MAP).groups) assert.notEqual(g.type, 'league'); }
});

test('mowing restores a green, and a day wears it down', () => {
  const course = unstaffed(CONFIG, MAP, 2); course.shiftsFiled = 1;   // day two: mowing at dawn starts here (day one opens at once)
  const { S, end } = play(course);
  for (const ord of S.open) assert.ok(Math.abs(S.greens[ord] - (100 - S.wore[ord])) < 1e-9, 'green ' + ord + ' was mown to 100, and golfers did the rest');
  for (const h of end.course.holes) if (h.open) assert.ok(Math.abs(h.green - (S.greens[h.ord] - CONFIG.stars.greenDecay)) < 0.06);
});

test('the cart: walking into it rides it, about three times faster, and Leave gets out', () => {
  const course = newCourse(CONFIG, MAP, 2), ctx = makeCtx(course, CONFIG, MAP), S = startShift(course, CONFIG, MAP);
  command(S, 'goto', MAP.cartPark.x, MAP.cartPark.y);
  for (let i = 0; i < 60; i++) step(S, ctx);
  assert.equal(S.player.mode, 'cart');
  const x0 = S.player.x; command(S, 'dir', 0);
  for (let i = 0; i < 30; i++) step(S, ctx);
  const v = Math.hypot(S.player.vx, S.player.vy);
  assert.ok(Math.abs(v - CONFIG.shift.cart) < 0.2 && S.player.x - x0 > 25, 'cart speed ' + v);
  assert.ok(CONFIG.shift.cart / CONFIG.shift.walk > 2.5);
  command(S, 'dir', -1); step(S, ctx);
  assert.ok(Math.hypot(S.player.vx, S.player.vy) > 1, 'it drifts on');
  command(S, 'exit'); step(S, ctx);
  assert.equal(S.player.mode, 'walk');
  for (let i = 0; i < 5; i++) step(S, ctx);
  assert.equal(S.player.mode, 'walk', 'and does not climb straight back in');
});

test('the player cannot walk through the clubhouse or off the property', () => {
  const course = newCourse(CONFIG, MAP, 2), ctx = makeCtx(course, CONFIG, MAP), S = startShift(course, CONFIG, MAP);
  command(S, 'dir', 4);
  for (let i = 0; i < 100; i++) { step(S, ctx); const p = S.player, b = MAP.clubhouse; assert.ok(!(Math.abs(p.x - b.x) < b.w / 2 && Math.abs(p.y - b.y) < b.d / 2)); }
  command(S, 'dir', 12);
  for (let i = 0; i < 400; i++) step(S, ctx);
  assert.ok(S.player.y >= MAP.bounds.y0);
});

test('changing a config value changes the game, with no code edit', () => {
  const base = play(newCourse(CONFIG, MAP, 12)).end.result;
  const fee = clone(CONFIG); fee.economy.feePerHole = 2;
  assert.ok(play(newCourse(fee, MAP, 12), fee).end.result.fees > base.fees * 1.6, 'double the fee, about double the fees');
  /* pace is two values: the time on a hole, and roundS, the most a round's holes take together */
  const slow = clone(CONFIG); slow.golfers.holeS = { 3: 18, 4: 26, 5: 34 }; slow.golfers.roundS = 400;
  assert.ok(play(newCourse(slow, MAP, 12), slow).end.result.avgRoundS > base.avgRoundS);
  const capped = clone(CONFIG); capped.golfers.roundS = CONFIG.golfers.roundS / 2;
  assert.ok(play(newCourse(capped, MAP, 12), capped).end.result.avgRoundS < base.avgRoundS, 'a lower roundS, a quicker round');
  const busy = clone(CONFIG); busy.golfers.groupsDay1 = 8;
  assert.equal(startShift(newCourse(busy, MAP, 12), busy, MAP).groups.length, 8);
  const pad = clone(CONFIG); pad.economy.pads.cart_barn.cost = 5;
  const course = newCourse(pad, MAP, 12), ctx = makeCtx(course, pad, MAP), S = startShift(course, pad, MAP);
  assert.equal(placeCard(S, ctx, 'cart_barn').items[0].cost, 5);
});

test('save and load: a course survives JSON, and an unknown schema is refused', () => {
  const a = play(newCourse(CONFIG, MAP, 21)).end.course;
  const b = migrateCourse(JSON.parse(JSON.stringify(a)), CONFIG);
  assert.deepEqual(b, a);
  assert.deepEqual(play(b).end, play(a).end, 'the next shift is the same from either copy');
  assert.equal(migrateCourse({ schema: 99 }, CONFIG), null);
  assert.equal(migrateCourse(null, CONFIG), null);
});

test('upgrades: every level costs more, raises what it says, and stops at the top', () => {
  const U = CONFIG.economy.upgrades, max = CONFIG.economy.upgradeMax;
  for (const id in U) {
    assert.ok(Object.values(CONFIG.economy.places).some(p => p.ups.includes(id)), id + ' is on a place\'s card');
    for (let l = 1; l < (U[id].max || max) - 1; l++) assert.ok(upgradeCost(CONFIG, id, l + 1) > upgradeCost(CONFIG, id, l), id + ' level ' + l);
    assert.equal(upgradeCost(CONFIG, id, 1), U[id].costs ? Math.round(U[id].costs[0] * (U[id].band || 1) / 5) * 5 : U[id].cost);
  }
  const course = unstaffed(CONFIG, MAP, 3); course.unlocks.cart_barn = 'done'; course.staff.seller = 1;   // somebody has to run the shop for a level of it to sell
  const ctx = makeCtx(course, CONFIG, MAP), base = startShift(course, CONFIG, MAP);
  const top = JSON.parse(JSON.stringify(course)); for (const id in U) top.levels[id] = max;
  const S = startShift(top, CONFIG, MAP);
  assert.ok(feeOf(S, ctx) > feeOf(base, ctx) * 1.5, 'a maxed course earns more a golfer: ' + feeOf(base, ctx) + ' to ' + feeOf(S, ctx));
  assert.ok(S.fx.walk > base.fx.walk && S.fx.cart > base.fx.cart && S.fx.mower > base.fx.mower && S.fx.mow < base.fx.mow);
  assert.ok(S.fx.checkin < base.fx.checkin && S.fx.checkin > 0 && S.fx.shop > base.fx.shop);
  assert.ok(S.fx.tipMax > base.fx.tipMax && S.fx.pace < base.fx.pace && prestigeOf(S, CONFIG) > prestigeOf(base, CONFIG) + 0.3);
  assert.ok(S.groups.length > base.groups.length, 'a bigger parking lot books more groups');
  assert.ok(shopList(S, ctx).filter(i => i.kind === 'up').every(i => i.done && !i.can), 'nothing levels past the top');
  const list = shopList(base, ctx);
  assert.ok(list.length >= 12 && list[0].cost <= list[1].cost, 'the list is cheapest first');
  assert.equal(levelOf(base, CONFIG, 'go'), 1);
  const fresh = startShift(unstaffed(CONFIG, MAP, 3), CONFIG, MAP);
  assert.equal(levelOf(fresh, CONFIG, 'cart_barn'), 0, 'the cart barn has no level until it is built');
  assert.ok(!placeCard(fresh, ctx, 'cart_barn').items.some(i => i.kind === 'up'));
});

test('upgrades: a level is bought from the place\'s card, and it carries to the next day', () => {
  const course = newCourse(CONFIG, MAP, 4); course.cash = upgradeCost(CONFIG, 'go', 1);
  const ctx = makeCtx(course, CONFIG, MAP), S = startShift(course, CONFIG, MAP), pad = MAP.places.clubhouse, walk0 = S.fx.walk;
  S.player.x = pad.x; S.player.y = pad.y;
  for (let i = 0; i < 30; i++) step(S, ctx);
  assert.equal(S.levels.go, undefined, 'standing on a pad buys nothing by itself');
  command(S, 'buy', 'up', 'go'); step(S, ctx);
  assert.equal(S.levels.go, 2); assert.equal(S.cash, 0); assert.ok(S.fx.walk > walk0); assert.equal(S.tally.upgrades, 1);
  command(S, 'buy', 'up', 'go'); step(S, ctx);
  assert.equal(S.levels.go, 2, 'no cash, no second level');
  command(S, 'buy', 'up', 'shop'); step(S, ctx);
  assert.equal(S.levels.shop, undefined, 'the pro shop is not on the clubhouse\'s card');
  while (S.phase !== 'after') step(S, ctx);
  command(S, 'end'); step(S, ctx);
  assert.equal(S.done, true);
  const end = endShift(S, ctx, course);
  assert.equal(end.course.levels.go, 2);
  assert.equal(startShift(end.course, CONFIG, MAP).fx.walk, walk0 * (1 + CONFIG.economy.upgrades.go.speed));
});

test('upgrades: cash never goes below zero, even when a paid group walks off after a spend', () => {
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    let c = newCourse(CONFIG, MAP, seed);
    for (let d = 0; d < 12; d++) {
      const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP), bot = makeBot();
      while (!S.done) { bot(S, ctx); step(S, ctx); assert.ok(S.cash >= 0, 'seed ' + seed + ' day ' + (d + 1) + ' cash ' + S.cash); }
      c = endShift(S, ctx, c).course;
    }
    assert.ok(Object.keys(c.levels).length >= 3, 'twelve days buy a few upgrades');
  }
});

test('a course saved before upgrades existed still loads, at level 1', () => {
  const old = newCourse(CONFIG, MAP, 5); delete old.levels;
  const c = migrateCourse(JSON.parse(JSON.stringify(old)), CONFIG);
  assert.deepEqual(c.levels, {});
  assert.equal(levelOf(startShift(c, CONFIG, MAP), CONFIG, 'shop'), 1);
});

test('new buildings: built, each has a look and a number of its own', () => {
  const plain = newCourse(CONFIG, MAP, 6); plain.unlocks.cart_barn = 'done';
  const built = JSON.parse(JSON.stringify(plain)); for (const id of ['putting_green', 'snack_shack', 'driving_range']) built.unlocks[id] = 'done';
  const A = startShift(plain, CONFIG, MAP), B = startShift(built, CONFIG, MAP);
  assert.equal(A.fx.snack, 0); assert.equal(A.fx.range, 0); assert.equal(A.fx.practice, 0);
  assert.ok(B.fx.snack > 0 && B.fx.range > 0 && B.fx.practice > 0 && B.fx.fed > A.fx.fed && B.fx.swift < A.fx.swift && B.fx.teeGap < A.fx.teeGap);
  const looks = looksOf(B, CONFIG, {});
  assert.equal(looks['snack_shack:st'], 'done'); assert.ok(looks.snack_shack >= 0 && looks['putting_green:lv'] > looks['snack_shack:lv'], 'a place looks more built up the more of it stands');
  assert.equal(looksOf(A, CONFIG, {}).snack_shack, -1, 'not built, no look');
});

test('gardens raise the design part of a review, the clubhouse the tip, the parking lot the bookings', () => {
  const a = newCourse(CONFIG, MAP, 7), b = JSON.parse(JSON.stringify(a)); b.levels.gardens = 10; b.levels.clubhouse = 10; b.levels.parking = 10;
  const A = startShift(a, CONFIG, MAP), B = startShift(b, CONFIG, MAP);
  assert.ok(B.fx.design > A.fx.design && B.fx.design <= 1); assert.ok(B.fx.tipMax > A.fx.tipMax); assert.ok(B.groups.length > A.groups.length);
  assert.equal(looksOf(B, CONFIG, {}).gardens, 3); assert.equal(looksOf(A, CONFIG, {}).gardens, 0);
});

test('a filed shift replays well inside the server\'s 10 ms of CPU, late in the game too', () => {
  let c = newCourse(CONFIG, MAP, 3), worst = 0;
  for (let d = 0; d < 40; d++) {
    const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP), bot = makeBot();
    while (!S.done) { bot(S, ctx); step(S, ctx); }
    /* The cost is the fastest of many replays: a shared CI runner pauses a process at random, and a pause is
       not the sim's cost. Eight samples, and 24 more for a day that reads over the limit, before it counts.
       The limit itself does not move. A real regression is over on every sample. */
    if (d >= 30) {
      let best = 1e9;
      const time = () => { const t = process.hrtime.bigint(); replay(c, S.log, CONFIG, MAP); best = Math.min(best, Number(process.hrtime.bigint() - t) / 1e6); };
      for (let k = 0; k < 8; k++) time();
      for (let k = 0; k < 24 && best >= 6; k++) time();
      worst = Math.max(worst, best);
      /* and one full day with the engine warm, held tighter, so a day that grows is seen long before it is late: it took 3.4 ms before
         the replay learned to coast (2026-12-22), and about 2 since */
      if (d === 35) { for (let k = 0; k < 24 && best >= 4; k++) time(); assert.ok(best < 4, 'day 36 took ' + best.toFixed(2) + ' ms'); }
    }
    c = endShift(S, ctx, c).course;
  }
  assert.ok(worst < 6, 'the slowest replay took ' + worst.toFixed(2) + ' ms');
});

test('a replay takes shortcuts and changes nothing: tick by tick it is the same day as the one that was played', () => {
  let c = runShifts({ shifts: 60, seed: 9 }).course;
  for (let d = 0; d < 6; d++) {
    const { S, end } = play(c), ctx = makeCtx(c, CONFIG, MAP), L = startShift(c, CONFIG, MAP, true), W = startShift(c, CONFIG, MAP), wtx = makeCtx(c, CONFIG, MAP);
    for (const k of S.log) { L.pending.push(k); W.pending.push(k); }
    while (!W.done) {
      step(W, wtx); step(L, ctx);
      if (W.tick % 7 === 0 || L.done) assert.deepEqual([L.tick, L.phase, L.rng, L.cash, L.stars, L.cartsOut, L.baskets, L.auto, L.greens, L.tally, L.player.x, L.player.y, L.groups.map(g => [g.st, g.hi, g.wo, g.wt, g.paid])],
        [W.tick, W.phase, W.rng, W.cash, W.stars, W.cartsOut, W.baskets, W.auto, W.greens, W.tally, W.player.x, W.player.y, W.groups.map(g => [g.st, g.hi, g.wo, g.wt, g.paid])]);
    }
    assert.equal(endShift(L, ctx, c).result.checksum, end.result.checksum);
    c = end.course;
  }
});

/* A PLAYER WHO CHANGES EVERYTHING ALL DAY LONG: walks the property at random, buys what is there, runs the staff from anywhere, answers the
   day's situation, sets tomorrow's fee. For the shortcuts of a replay: each one rests on something that a command can change. */
function meddler(seed) {
  let a = seed | 0, until = 0; const R = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, one = l => l[Math.floor(R() * l.length)];
  return (S, ctx) => {
    if (S.phase === 'after' && R() < 0.004) command(S, 'end');
    else if (S.player.mode !== 'walk' && R() < 0.03) command(S, 'exit');
    else if (R() < 0.003) command(S, 'choose', Math.floor(R() * 3));
    else if (R() < 0.003) command(S, 'price', Math.floor(R() * 6) - 2);
    else if (R() < 0.03) { const can = staffRoster(S, ctx).flatMap(r => r.items).filter(i => i.can && i.kind !== 'pass' && (i.kind !== 'fire' || R() < 0.2) && (i.kind !== 'move' || R() < 0.3)); if (can.length) { const it = one(can); command(S, 'buy', it.kind, it.id); } }
    else {
      const at = S.tick % 5 === 0 ? placeAt(S, ctx) : null, can = at ? placeCard(S, ctx, at).items.filter(i => i.can && !['fire', 'pass', 'move'].includes(i.kind)) : [];
      if (can.length && R() < 0.6) { const it = one(can); command(S, 'buy', it.kind, it.id); }
      else if (S.tick >= until) { const to = R() < 0.1 ? S.mower : R() < 0.1 ? S.cart : one(Object.values(ctx.map.places)); command(S, 'goto', Math.round(to.x * 10) / 10, Math.round(to.y * 10) / 10); until = S.tick + 40 + Math.floor(R() * 160); }
    }
  };
}
/* a course somewhere along the way: a chapter, a club, some holes, some levels, some of the buildings, a crew or none */
function partWay(seed, tier, land, holes, level) {
  const E = CONFIG.economy, c = unstaffed(CONFIG, landMap(MAP, { land }), seed);
  Object.assign(c, { land, tier, cash: 3000000, stars: 4.3, shiftsFiled: 25 + seed, members: 12, reviews: new Array(CONFIG.stars.window).fill(4.3) }); c.records.tour = 1;
  for (const id in E.pads) if (E.pads[id].kind === 'unlock' && seed % 3) c.unlocks[id] = 'done';
  for (const h of c.holes) if (h.ord <= holes) { h.open = true; c.unlocks['hole_' + h.ord] = 'done'; }
  for (const id in E.upgrades) c.levels[id] = Math.min(level, E.upgrades[id].max || E.upgradeMax);
  if (seed % 2) for (const r in E.staff) c.staff[r] = 1 + seed % 3;
  return migrateCourse(c, CONFIG, MAP);
}
test('every shortcut a replay takes, off and on, is the same day: buying, hiring, training and building at any hour, in every chapter, at both clubs', () => {
  const open = {}; let seed = 0;
  for (const land of ['home', 'links']) for (const tier in CONFIG.economy.tiers) for (const [holes, level] of [[6, 1], [9, 2], [18, 5]]) {
    let c = partWay(++seed, tier, land, holes, level);
    for (let d = 0; d < 3; d++) {
      const { S, end } = play(c, CONFIG, meddler(seed * 100 + d)), closeAt = (S.dawnS + CONFIG.shift.openS) * CONFIG.shift.tick;
      for (const k of S.log) if (k[1] === 'buy' && k[0] > S.dawnS * CONFIG.shift.tick && k[0] < closeAt) open[k[2]] = (open[k[2]] || 0) + 1;
      const quick = replay(c, S.log, CONFIG, MAP), slow = replay(c, S.log, CONFIG, MAP, 0, true), what = [land, tier, holes, 'day', S.no].join(' ');
      assert.equal(JSON.stringify(quick), JSON.stringify(end), 'the quick replay, ' + what); assert.equal(JSON.stringify(slow), JSON.stringify(end), 'the slow replay, ' + what);
      c = end.course;
    }
  }
  for (const k of ['up', 'train', 'cand', 'post', 'move', 'fire', 'build', 'clear']) assert.ok(open[k] > 2, k + ' happened with the gates open: ' + (open[k] | 0));
});
test('a replay that coasts lands on the very state of the day, and every cache says what a fresh look says', () => {
  let coasted = 0, ticks = 0;
  for (const [seed, tier, land, holes, level] of [[2, 'public', 'home', 9, 1], [5, 'tour', 'home', 18, 3], [7, 'semi', 'links', 18, 2], [3, 'muni', 'links', 6, 1]]) {
    let c = partWay(seed, tier, land, holes, level);
    for (let d = 0; d < 3; d++) {
      const { S, end } = play(c, CONFIG, d === 1 ? undefined : meddler(seed * 7 + d)), qc = makeCtx(c, CONFIG, MAP), pc = makeCtx(c, CONFIG, MAP, true), Q = startShift(c, CONFIG, MAP, true), P = startShift(c, CONFIG, MAP, false, true);
      for (const k of S.log) { Q.pending.push(k); P.pending.push(k); }
      while (!Q.done) {
        const n = coast(Q, qc); if (n) coasted += n; else step(Q, qc);
        while (P.tick < Q.tick) { step(P, pc); ticks++; }
        const see = T => [T.tick, T.phase, T.done, T.rng, T.cash, T.stars, T.cartsOut, T.cadOut, T.baskets, T.auto, T.work, T.gk, T.gkAt, T.gkN, T.greens, T.pg, T.trod, T.queue, T.teeQ, T.busy, T.lastTee, T.tally, T.staff, T.crew, T.levels, T.pads, T.fx, T.player.x, T.player.y, T.player.vx, T.player.mode,
          T.groups.map(g => [g.st, g.ord, g.hi, g.wc, g.wt, g.wo, g.wk, g.ws, g.bev, g.sent, g.paid, g.cart, g.cad, g.t0, g.t1])];
        assert.equal(JSON.stringify(see(Q)), JSON.stringify(see(P)), 'seed ' + seed + ' tick ' + Q.tick);
        for (const o of Q.open) assert.equal(Q.steps[o], holeStep(Q, CONFIG, o));
        assert.equal(feeOf(Q, qc), feeOf(P, pc));
        for (const [k, id] of [['snackUp', 'snack_shack'], ['rangeUp', 'driving_range'], ['bevUp', 'bev_cart']]) assert.equal(Q[k], Q.pads[id].st === 'done', id);
      }
      assert.equal(JSON.stringify(endShift(Q, qc, c)), JSON.stringify(end)); assert.equal(P.done, true);
      c = end.course;
    }
  }
  assert.ok(coasted > ticks * 0.2, 'it really coasts: ' + coasted + ' of ' + ticks + ' ticks');
});

test('a ring that opens under a player standing still is worked, in a replay too', () => {
  const c = partWay(3, 'muni', 'home', 6, 1), at = MAP.rangeRing; c.unlocks.driving_range = 'building'; c.baskets = 0;
  const run = plain => {
    const ctx = makeCtx(c, CONFIG, MAP, plain), S = startShift(c, CONFIG, MAP, !plain, plain); S.pads.driving_range.t = 80; S.pending.push([0, 'goto', at.x, at.y]);
    let built = 0; while (S.tick < 1200) { if (plain || !coast(S, ctx)) step(S, ctx); if (!built && S.pads.driving_range.st === 'done') { built = S.tick; assert.equal(S.baskets, 0); assert.ok(plain || S.player.still, 'there already, and still'); } if (S.baskets) break; }
    assert.ok(built > 0 && S.baskets > 0, 'the baskets were filled'); return S.tick;
  };
  assert.equal(run(false), run(true));
});

test('after hours: the day ends on the player\'s word, not on the last group', () => {
  const course = newCourse(CONFIG, MAP, 2), ctx = makeCtx(course, CONFIG, MAP), S = startShift(course, CONFIG, MAP), bot = makeBot();
  while (S.phase !== 'after') { bot(S, ctx); step(S, ctx); }
  assert.equal(S.done, false, 'the last group is in and the day is still going');
  assert.ok(S.groups.every(g => g.st === 'gone'));
  const cash = S.cash, earned = S.tally.fees - S.tally.refunds + S.tally.tips + S.tally.extras;
  for (let i = 0; i < 200; i++) step(S, ctx);
  assert.equal(S.done, false, 'after hours has no clock the player can see');
  assert.equal(S.cash, cash); assert.equal(S.tally.fees - S.tally.refunds + S.tally.tips + S.tally.extras, earned, 'nothing is earned after hours');
  command(S, 'end'); step(S, ctx);
  assert.equal(S.done, true);
  /* an 'end' before closing does nothing */
  const T = startShift(course, CONFIG, MAP); command(T, 'end'); step(T, ctx); assert.equal(T.done, false);
  /* nobody at the controls: after hours still ends, at its longest */
  const I = startShift(course, CONFIG, MAP); let n = 0; while (!I.done && n++ < 20000) step(I, ctx);
  assert.equal(I.done, true);
});

test('a hire runs a station for you, slower than you would', () => {
  const U = 'u', course = unstaffed(CONFIG, MAP, 3), hired = JSON.parse(JSON.stringify(course)); hired.staff.clerk = 1; hired.staff.starter = 1; hired.staff.greenskeeper = 1;
  const ctx = makeCtx(hired, CONFIG, MAP), S = startShift(hired, CONFIG, MAP);
  while (!S.done) { step(S, ctx); if (S.phase === 'after') command(S, 'end'); }      // nobody at the controls at all
  const r = endShift(S, ctx, hired).result;
  assert.ok(r.rounds >= 3, 'the clerk and the starter got groups round: ' + r.rounds);
  assert.ok(r.cash > 0);
  assert.equal(S.rough.length, 0, 'the greenskeeper cut every green at dawn');
  for (const ord of S.open) assert.ok(S.greens[ord] < 100, 'but not as well as you would');
  assert.ok(CONFIG.economy.staffSpeed < 1 && CONFIG.economy.staffDelayS > 0);
  /* hiring is recruiting now (its own test below): a job is posted from the place's card */
  const rich = JSON.parse(JSON.stringify(course)); rich.cash = 1000;
  const H = startShift(rich, CONFIG, MAP); H.player.x = MAP.places.shop.x; H.player.y = MAP.places.shop.y;
  command(H, 'buy', 'post', 'clerk:sign'); step(H, ctx);
  assert.equal(H.posts.clerk, 'sign'); assert.equal(H.cash, 1000 - CONFIG.recruit.methods[0].cost); assert.ok(!H.staff.clerk, 'nobody is hired by an ad alone');
});

test('recruiting: an ad brings candidates the next morning; one is hired for a fee, trained to their potential, moved, replaced, let go (the owner, 2026-12-03)', () => {
  const R = CONFIG.recruit, ST = CONFIG.economy.staff;
  const night = (S, ctx, c) => { command(S, 'end'); while (!S.done) { if (S.phase !== 'after') S.phase = 'after'; step(S, ctx); } return endShift(S, ctx, c).course; };
  const at = (S, pid) => { S.player.x = MAP.places[pid].x; S.player.y = MAP.places[pid].y; };
  /* better ads bring better people, and each list is the same on the page and the server */
  const mean = id => { let t = 0, n = 0; for (let d = 1; d <= 40; d++) for (const c of candidates(CONFIG, 77, d, 'clerk', id)) { t += c.hus + c.foc + c.cha + c.gro + c.pot - c.hcp / 6; n++; } return t / n; };
  assert.ok(mean('sign') < mean('paper') && mean('paper') < mean('fair') && mean('fair') < mean('hunter'), 'quality rises with the ad');
  assert.deepEqual(candidates(CONFIG, 77, 3, 'clerk', 'paper'), candidates(CONFIG, 77, 3, 'clerk', 'paper'));
  for (const m of R.methods) { const L = candidates(CONFIG, 5, 9, 'cook', m.id); assert.equal(L.length, m.n); assert.equal(new Set(L.map(c => c.name)).size, m.n, 'no two share a name');
    for (const c of L) assert.ok(['hus', 'foc', 'cha', 'gro'].every(k => c[k] >= 1 && c[k] <= 5) && c.hcp >= 0 && c.hcp <= R.golf.worst && c.pot >= CONFIG.economy.training.raw.pot && c.pot <= 10 && c.fee > 0 && (!c.up || R.strengths[c.up]) && (!c.down || R.flaws[c.down])); }
  /* day one: only the two Muni methods are offered; post the paper ad; nothing arrives until morning */
  let c = unstaffed(CONFIG, MAP, 21); c.cash = 50000; c.shiftsFiled = 4;
  let S = startShift(c, CONFIG, MAP), ctx = makeCtx(c, CONFIG, MAP); at(S, 'shop');
  assert.deepEqual(placeCard(S, ctx, 'shop').items.filter(i => i.kind === 'post').map(i => i.id), ['clerk:sign', 'clerk:paper', 'seller:sign', 'seller:paper']);
  command(S, 'buy', 'post', 'clerk:paper'); step(S, ctx);
  assert.equal(S.cash, c.cash - R.methods[1].cost); assert.equal(placeCard(S, ctx, 'shop').items.find(i => i.kind === 'post').waiting, true);
  c = night(S, ctx, c);
  assert.equal(c.pools.clerk.c.length, R.methods[1].n); assert.deepEqual(c.posts, {});
  /* the morning: the list is on the card; hire one for their fee */
  S = startShift(c, CONFIG, MAP); ctx = makeCtx(c, CONFIG, MAP); at(S, 'shop');
  const cands = placeCard(S, ctx, 'shop').items.filter(i => i.kind === 'cand'), pick = cands.reduce((a, b) => (b.who.pot > a.who.pot ? b : a));
  assert.equal(cands.length, R.methods[1].n);
  command(S, 'buy', 'cand', pick.id); step(S, ctx);
  assert.equal(S.staff.clerk, 1); assert.deepEqual(S.crew.clerk, pick.who); assert.equal(S.cash, c.cash - pick.cost); assert.equal(S.pools.clerk, undefined);
  /* training stops at the step their potential allows */
  const top = topOf(pick.who, CONFIG);
  for (let l = 1; l < 5; l++) { command(S, 'buy', 'train', 'clerk'); step(S, ctx); }
  assert.equal(S.staff.clerk, top); assert.equal(placeCard(S, ctx, 'shop').items.find(i => i.kind === 'train').done, true);
  /* stats and traits change how they work */
  const base = crewFx({ staff: { clerk: 1 }, crew: {} }, CONFIG, 'clerk');
  const fast = crewFx({ staff: { clerk: 1 }, crew: { clerk: { hus: 5, foc: 1, cha: 5, gro: 1, hcp: 20, pot: 9, up: 'early', down: 'fades' } } }, CONFIG, 'clerk');
  /* a job leans on its own two skills: the same person is a poor greenskeeper */
  { const who = { hus: 3, foc: 3, cha: 3, gro: 5, hcp: 20, pot: 9, up: '', down: '' }; assert.ok(crewFx({ staff: { greenskeeper: 1 }, crew: { greenskeeper: who } }, CONFIG, 'greenskeeper').pace > crewFx({ staff: { clerk: 1 }, crew: { clerk: who } }, CONFIG, 'clerk').pace, 'groundskeeping is the greenskeeper pace'); }
  assert.ok(fast.pace > base.pace && fast.delay < base.delay && fast.am > fast.pace && fast.pm < fast.pace);
  /* move them to the starter's job (empty): they keep their training, and somebody in training takes the desk they left */
  command(S, 'buy', 'move', 'clerk:starter'); step(S, ctx);
  /* and every step of training took strokes off their handicap */
  const trained = Object.assign({}, pick.who, { hcp: Math.max(0, pick.who.hcp - (top - 1) * CONFIG.pro.trainHcp) });
  assert.equal(S.staff.starter, top); assert.deepEqual(S.crew.starter, trained); assert.ok(S.staff.clerk === 1 && S.crew.clerk.raw && S.crew.clerk.name !== trained.name);
  /* let them go: the tee is never left either */
  at(S, 'starter'); command(S, 'buy', 'fire', 'starter'); step(S, ctx);
  assert.ok(S.staff.starter === 1 && S.crew.starter.raw && S.crew.starter.name !== trained.name);
  /* a swap: two hires trade jobs */
  S.staff.clerk = 2; S.crew.clerk = Object.assign({}, pick.who, { name: 'Al B.' }); S.staff.starter = 3; S.crew.starter = Object.assign({}, pick.who, { name: 'Bev C.' });
  at(S, 'shop'); command(S, 'buy', 'move', 'clerk:starter'); step(S, ctx);
  assert.equal(S.crew.starter.name, 'Al B.'); assert.equal(S.staff.starter, 2); assert.equal(S.crew.clerk.name, 'Bev C.'); assert.equal(S.staff.clerk, 3);
  /* saved, replayed, and a replacement resets training */
  c = night(S, ctx, c); assert.equal(c.crew.clerk.name, 'Bev C.');
  const d = clone(c); d.pools = { clerk: { c: candidates(CONFIG, d.seed, 3, 'clerk', 'sign') } };
  S = startShift(d, CONFIG, MAP); ctx = makeCtx(d, CONFIG, MAP);
  command(S, 'goto', MAP.places.shop.x, MAP.places.shop.y); for (let i = 0; i < 900 && placeAt(S, ctx) !== 'shop'; i++) step(S, ctx);   // walked there: a replay walks too
  assert.equal(placeAt(S, ctx), 'shop');
  command(S, 'buy', 'cand', 'clerk:0'); step(S, ctx);
  assert.equal(S.staff.clerk, 1, 'the new hire starts at level 1'); assert.equal(S.crew.clerk.name, d.pools.clerk.c[0].name);
  command(S, 'buy', 'post', 'clerk:sign'); step(S, ctx); command(S, 'buy', 'move', 'clerk:starter'); step(S, ctx);
  while (S.phase !== 'after') step(S, ctx); command(S, 'end'); while (!S.done) step(S, ctx);
  assert.equal(replay(d, clone(S.log), CONFIG, MAP).result.checksum, endShift(S, ctx, d).result.checksum);
});

test('skills and lessons: five skills, a handicap, and who teaches decides how the lessons go (the owner, 2026-12-04 and 2026-12-24)', () => {
  const P = CONFIG.pro, R = CONFIG.recruit, ST = CONFIG.economy.staff;
  /* a handicap reads as a golfer writes it (the owner, 2026-12-04): strokes given, scratch, strokes given back */
  assert.deepEqual([12, 0, -2].map(hcpText), ['-12', '0', '+2']);
  assert.ok(CONFIG.recruit.golf.best < 0, 'a plus handicap can be reached');
  /* lessons pay more in a bigger chapter */
  for (const t in CONFIG.economy.tiers) assert.ok(CONFIG.pro.day[t] > 0, 'lesson pay for ' + t);
  /* every job leans on two skills it knows; golf is read off the handicap */
  for (const role in ST) assert.ok(ST[role].skills.length === 2 && ST[role].skills.every(k => R.skills[k] || k === 'golf'), role + ' has two skills');
  assert.equal(skillOf({ hcp: 0 }, CONFIG, 'golf'), 5); assert.equal(skillOf({ hcp: R.golf.worst }, CONFIG, 'golf'), 1);
  /* a hire saved before skills keeps their speed and attention as hustle and focus, and gets the rest from who they are */
  const old = crewOf({ clerk: { name: 'Al B.', look: 5, spd: 3, att: 4, pot: 6, fee: 10 } }, CONFIG).clerk;
  assert.equal(old.hus, 3); assert.equal(old.foc, 4); assert.ok(old.cha >= 1 && old.cha <= 5 && old.gro >= 1 && old.gro <= 5 && old.hcp >= R.golf.fresh[0] && old.hcp <= R.golf.fresh[1]);
  assert.deepEqual(crewOf({ clerk: old }, CONFIG).clerk, old, 'and it is the same every time');
  /* a course with both practice places built, a clerk who can play and a starter who cannot: either can be put to teach, and the numbers say how it will go */
  const c = unstaffed(CONFIG, MAP, 33); c.cash = 5000; c.shiftsFiled = 6;
  for (const u of ['cart_barn', 'putting_green', 'snack_shack', 'driving_range']) c.unlocks[u] = 'done';
  const ace = { name: 'Ace D.', look: 7, hus: 3, foc: 3, cha: 5, gro: 2, hcp: P.maxHcp, pot: 8, fee: 0, up: '', down: '' }, hack = Object.assign({}, ace, { name: 'Hack E.', cha: 2, hcp: P.lostHcp });
  c.staff = { clerk: 2, starter: 1 }; c.crew = { clerk: ace, starter: hack };
  let S = startShift(c, CONFIG, MAP), ctx = makeCtx(c, CONFIG, MAP);
  const said = role => [lessonDeal(S, CONFIG, role, ace, 2), lessonDeal(S, CONFIG, role, hack, 1)];
  for (const role of ['putter', 'pro']) { const [a, h] = said(role); assert.ok(a.pupils === h.pupils && a.pay > h.pay * 5 && a.lost < h.lost, role + ' ' + JSON.stringify([a, h])); }
  assert.ok(placeCard(S, ctx, 'shop').items.some(i => i.kind === 'move' && i.to === 'pro') && placeCard(S, ctx, 'starter').items.some(i => i.kind === 'move' && i.to === 'pro'), 'anybody can be put to it');
  assert.ok(placeCard(S, ctx, 'practice').items.some(i => i.kind === 'post' && i.role === 'pro'), 'and an ad can find somebody');
  /* move them from anywhere; the job they leave is taken by somebody in training, and the day replays */
  command(S, 'buy', 'move', 'clerk:pro'); step(S, ctx);
  assert.equal(S.staff.pro, 2); assert.equal(S.crew.pro.name, 'Ace D.'); assert.ok(S.staff.clerk === 1 && S.crew.clerk.raw && S.crew.clerk.name !== 'Ace D.');
  while (S.phase !== 'after') step(S, ctx); command(S, 'end'); while (!S.done) step(S, ctx);
  const end = endShift(S, ctx, c);
  assert.deepEqual(replay(c, clone(S.log), CONFIG, MAP), end);
  assert.ok(end.result.pupils > 0 && end.result.pupils <= P.most && end.result.lessons > 0);
  /* a lesson is worth more for charm, for training, for every stroke under the bar, and with the putting green */
  const w = (o, st) => lessonWorth(S, CONFIG, 'pro', Object.assign({}, ace, { cha: 3 }, o), st || 1).pay, one = w({});
  assert.ok(w({ cha: 5 }) > one && w({}, 2) > one * 1.5 && w({}, 3) > w({}, 2) * 1.3 && w({ hcp: R.golf.best }) > one && w({ hcp: 20 }) < one * 0.6);
  S.pads.putting_green.st = 'open'; assert.ok(w({}) < one);
});

test('hands on: cart keys, the snack shack and the range each need a hand, or a hire', () => {
  const base = newCourse(CONFIG, MAP, 6); for (const id of ['cart_barn', 'snack_shack', 'driving_range']) base.unlocks[id] = 'done';
  const run = (course, hands) => { const ctx = makeCtx(course, CONFIG, MAP), S = startShift(course, CONFIG, MAP), bot = makeBot(); while (!S.done) { if (hands) bot(S, ctx); else if (S.phase === 'after') command(S, 'end'); step(S, ctx); } return S; };
  /* a clerk and a starter get groups round, but nobody is at the barn, the shack or the range */
  const alone = JSON.parse(JSON.stringify(base)); alone.staff.clerk = 1; alone.staff.starter = 1; alone.baskets = 0;
  const A = run(alone, false);
  assert.ok(A.tally.rounds >= 3);
  assert.equal(A.tally.extras, 0, 'no keys handed, nothing served, no balls: nothing extra earned');
  assert.ok(A.groups.every(g => !g.cart), 'nobody got a cart');
  assert.equal(A.tally.stuck + A.tally.cutOff, 0, 'and nobody was left standing at the barn or the shack');
  /* hire the three and it all runs */
  const staffed = JSON.parse(JSON.stringify(alone)); staffed.staff.attendant = 1; staffed.staff.cook = 1; staffed.staff.range_hand = 1;
  const B = run(staffed, false);
  assert.ok(B.tally.extras > 0); assert.ok(B.tally.rode > 0, 'groups rode'); assert.equal(B.cartsOut, 0, 'and every cart came back'); assert.equal(B.baskets <= CONFIG.economy.rangeBaskets, true);
  /* or do it by hand: the goal line sends the player to each */
  const C = run(base, true);
  assert.ok(C.tally.extras > 0, 'by hand, the extras come in');
  assert.equal(C.tally.stuck + C.tally.cutOff, 0);
});

test('the putting green charges only while it is kept', () => {
  const c = newCourse(CONFIG, MAP, 7); c.unlocks.putting_green = 'done'; c.pg = 100;
  const ctx = makeCtx(c, CONFIG, MAP), good = startShift(c, CONFIG, MAP);
  const bad = startShift(Object.assign(JSON.parse(JSON.stringify(c)), { pg: CONFIG.economy.practiceMinCondition - 1 }), CONFIG, MAP);
  assert.ok(feeOf(good, ctx) > feeOf(bad, ctx));
  assert.equal(startShift(newCourse(CONFIG, MAP, 7), CONFIG, MAP).pg, -1, 'not built, no green');
});

/* ---- step 2: kinds of group, the day's event, reviews you can read, a day won or lost ---- */
const later = (seed, no) => { const c = unstaffed(CONFIG, MAP, seed); c.shiftsFiled = no - 1; return c; };
function withEvent(name) {
  for (let seed = 1; seed < 400; seed++) { const c = later(seed, 5), S = startShift(c, CONFIG, MAP); if (S.event === name) return c; }
  throw new Error('no seed gives ' + name);
}

test('day 1 is plain: no event, every group a regular', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const S = startShift(newCourse(CONFIG, MAP, seed), CONFIG, MAP);
    assert.equal(S.event, '');
    assert.ok(S.groups.every(g => g.type === 'regular' && g.pm === 1 && !g.critic));
  }
});

test('later days draw every kind of group and every event, and the tee sheet is the same sheet', () => {
  const kinds = new Set(), events = new Set();
  for (let seed = 1; seed <= 200; seed++) { const S = startShift(later(seed, 6), CONFIG, MAP); events.add(S.event); for (const g of S.groups) kinds.add(g.type); }
  assert.deepEqual([...kinds].sort(), Object.keys(CONFIG.golfers.typeOdds).sort());
  assert.deepEqual([...events].sort(), ['', ...Object.keys(6 >= CONFIG.rival.fromDay ? CONFIG.events.oddsRival : CONFIG.events.odds)].sort());
  /* kinds and events come from their own stream: with events off, the arrivals and sizes do not move */
  const off = clone(CONFIG); off.events.chance = 0;
  const c = withEvent('heat'), a = startShift(c, CONFIG, MAP), b = startShift(c, off, MAP);
  assert.deepEqual(a.groups.map(g => [g.arrive, g.size, g.pace]), b.groups.map(g => [g.arrive, g.size, g.pace]));
});

test('each event does what it says', () => {
  const off = clone(CONFIG); off.events.chance = 0;
  let c = withEvent('outing');
  assert.ok(startShift(c, CONFIG, MAP).groups.length > startShift(c, off, MAP).groups.length, 'an outing books more groups');
  c = withEvent('rain');
  const wet = startShift(c, CONFIG, MAP), dry = startShift(c, off, MAP);
  for (const ord of wet.open) assert.equal(wet.greens[ord], Math.max(0, dry.greens[ord] - CONFIG.events.rain.greens));
  c = withEvent('heat');
  assert.equal(startShift(c, CONFIG, MAP).fx.patTee, startShift(c, off, MAP).fx.patTee * CONFIG.events.heat.wait);
  assert.equal(startShift(c, CONFIG, MAP).fx.patCourse, startShift(c, off, MAP).fx.patCourse);
  c = withEvent('critic');
  const S = startShift(c, CONFIG, MAP);
  assert.equal(S.groups.filter(g => g.critic).length, 1);
  /* nobody at the counter: the critic walks off too, and that review counts `weight` times */
  const idle = play(c, CONFIG, () => {});
  assert.equal(idle.S.reviews.length - c.reviews.length, idle.end.result.walkOffs + CONFIG.events.critic.weight - 1);
});

test('a group in a rush gives up sooner than a tourist', () => {
  const c = later(3, 6), ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP);
  S.groups.forEach((g, i) => { g.type = i % 2 ? 'rush' : 'tourist'; g.pm = CONFIG.golfers.types[g.type].patience; });
  while (!S.done) step(S, ctx);
  const waited = t => { const v = S.groups.filter(g => g.type === t).map(g => g.wc); return v.reduce((a, b) => a + b, 0) / v.length; };
  assert.ok(waited('rush') < waited('tourist'), waited('rush') + ' against ' + waited('tourist'));
});

test('every group leaves a review you can read', () => {
  const { S, end } = play(later(11, 6));
  assert.equal(S.notes.length, end.result.rounds + end.result.walkOffs);
  const WHY = ['great', 'greens', 'pace', 'wait', 'keys', 'snack', 'plain', 'counter', 'tee', 'course'];
  for (const n of S.notes) { assert.ok(WHY.includes(n.why), n.why); assert.ok(n.stars >= 1 && n.stars <= 5); assert.ok(CONFIG.golfers.types[n.type]); }
  const idle = play(later(11, 6), CONFIG, () => {});
  assert.ok(idle.S.notes.length > 0 && idle.S.notes.every(n => n.why === 'counter' && n.stars === CONFIG.stars.walkOffReview));
});

test('the goal follows what the course earns: a share of its usual day, a little more for each win in a row, and a loss starts that over (the owner, 2026-12-23)', () => {
  const G = CONFIG.economy.goal, at = (take, streak, event) => goalFor(CONFIG, take, streak, 0, event), near = (v, w) => assert.ok(v <= w && v > w - G.step - 1e-9, v + ' for ' + w);
  near(at(10000, 0), 10000 * G.share); near(at(10000, 3), 10000 * (G.share + 3 * G.streak)); assert.equal(at(10000, G.most), at(10000, 500), 'and it stops rising');
  assert.ok(G.share < 1 && G.share + G.most * G.streak > 1, 'under a usual day at first, over one on a long run'); near(at(10000, 0, 'sale'), 10000 * G.share * G.on.sale);
  assert.equal(goalFor(CONFIG, 0, 0, 100, ''), Math.floor(100 * G.first / G.step) * G.step, 'day one asks for a share of the fees it has booked');
  /* known at dawn, and nothing bought tonight moves it: spending is never punished by tomorrow's goal */
  const c = newCourse(CONFIG, MAP, 5); c.shiftsFiled = 20; c.days = 20; c.take = 700; c.records = recordsOf({ wins: 9, streak: 4 }); const big = clone(c); for (const id of ['clubhouse', 'shop', 'hole_1', 'hole_2', 'hole_3']) big.levels[id] = 4;
  const S = startShift(c, CONFIG, MAP), B = startShift(big, CONFIG, MAP); assert.equal(S.goal, B.goal); assert.equal(S.goal, goalFor(CONFIG, 700, 4, 0, S.event)); assert.ok(feeOf(B, makeCtx(big, CONFIG, MAP)) > feeOf(S, makeCtx(c, CONFIG, MAP)) * 1.2);
  /* a lost day: the run is over, the usual day comes down, and tomorrow asks for less */
  const lost = play(c, CONFIG, () => {}).end; assert.ok(!lost.result.goalMet); assert.equal(lost.course.records.streak, 0); assert.ok(lost.course.take < c.take && at(lost.course.take, 0) < S.goal);
});
test('a competent player wins most days at every stage and never all of them, and no losing run goes on (the owner, 2026-12-23)', () => {
  const T = [[2, 15], [16, 60], [61, 100]].map(d => ({ d, n: 0, w: 0 })); let worst = 0;
  for (const seed of [541, 1082, 1623, 2164]) { let c = newCourse(CONFIG, MAP, seed), run = 0; for (const r of runShifts({ shifts: 100, seed, course: c }).results) { const t = T.find(v => r.no >= v.d[0] && r.no <= v.d[1]); if (t) { t.n++; if (r.goalMet) t.w++; } run = r.goalMet ? 0 : run + 1; if (run > worst) worst = run; } }
  for (const t of T) assert.ok(t.w / t.n >= 0.7 && t.w < t.n, 'days ' + t.d.join(' to ') + ': won ' + t.w + ' of ' + t.n); assert.ok(worst <= 4, 'the longest losing run was ' + worst);
});
test('shaggy greens cost reviews, groups and prestige, and good ones cost nothing (the owner, 2026-12-23)', () => {
  const Tf = CONFIG.economy.turf; assert.equal(shyOf(CONFIG, Tf.fine), 0); assert.equal(shyOf(CONFIG, 100), 0); assert.ok(Math.abs(shyOf(CONFIG, Tf.fine - 10) - 10 * Tf.shy) < 1e-9); assert.equal(shyOf(CONFIG, 0), Tf.shyMax); assert.equal(rateGreens(CONFIG, Tf.bare), 0); assert.equal(rateGreens(CONFIG, Tf.fine), 1);
  const at = green => { const c = turfCourse(9, { parking: 10, cart_barn: 10 }); c.days = 59; for (const h of c.holes) h.green = green; const p = play(c, CONFIG, () => {}); return Object.assign(p, { c }); }, good = at(95), poor = at(40);
  assert.equal(good.end.result.greens.shy, 0); const booked = poor.S.groups.filter(g => g.slot >= 0).length + poor.S.shy; assert.equal(poor.S.shy, Math.round(booked * shyOf(CONFIG, poor.S.word))); assert.equal(poor.end.result.greens.shy, poor.S.shy); assert.ok(poor.S.shy > 0);
  assert.ok(good.S.groups.filter(g => g.reg || g.critic).every(g => g.st !== 'gone' || g.slot >= 0)); assert.ok(prestigeOf(poor.S, CONFIG) < prestigeOf(good.S, CONFIG));
  assert.equal(replay(poor.c, clone(poor.S.log), CONFIG, MAP).result.checksum, poor.end.result.checksum, 'the server loses the same groups');
  /* a club's first day has no last night, and a tournament's field has paid its entry */
  const first = clone(poor.c); first.days = 0; assert.equal(startShift(first, CONFIG, MAP).shy, 0); const t = clone(poor.c); t.tourney = { next: t.shiftsFiled + 1, n: 0, last: 0 }; assert.equal(startShift(t, CONFIG, MAP).shy, 0);
});
test('a day that meets its goal is won and pays the bonus; a lost day pays none', () => {
  const won = play(unstaffed(CONFIG, MAP, 5)).end.result;
  assert.ok(won.goalMet);
  assert.equal(won.bonus, Math.round(won.goal * CONFIG.economy.goalBonus));
  const lost = play(unstaffed(CONFIG, MAP, 5), CONFIG, () => {}).end.result;
  assert.ok(!lost.goalMet);
  assert.equal(lost.bonus, 0);
});

/* ---- the Public chapter's staff: a second starting tee, the beverage cart ---- */
function publicCourse(seed) {
  const c = unstaffed(CONFIG, MAP, seed);
  for (const o of [4, 5, 6]) { c.unlocks['hole_' + o] = 'done'; c.layouts[o] = 'classic'; c.holes[o - 1].open = true; c.holes[o - 1].par = MAP.layouts[o].classic.par; }
  c.tier = 'public'; c.stars = 3.4; c.shiftsFiled = 40;
  return c;
}

test('a public course starts groups on two tees, and each plays the whole round once', () => {
  const muni = Object.assign(publicCourse(2), { tier: 'muni' });
  assert.deepEqual(makeCtx(muni, CONFIG, MAP).route.starts, [0], 'a muni course has one starting tee');
  const c = publicCourse(2), ctx = makeCtx(c, CONFIG, MAP);
  assert.deepEqual(ctx.route.starts, [0, 3]);
  const S = startShift(c, CONFIG, MAP), bot = makeBot(), played = {};
  while (!S.done) {
    bot(S, ctx); step(S, ctx);
    for (const g of S.groups) if (g.st === 'play') { (played[g.id] = played[g.id] || []); if (played[g.id][played[g.id].length - 1] !== g.ord) played[g.id].push(g.ord); }
  }
  const starts = new Set(S.groups.filter(g => played[g.id]).map(g => played[g.id][0]));
  assert.deepEqual([...starts].sort(), [1, 4], 'groups went off both tees');
  for (const g of S.groups) if (g.tot) {
    const p = played[g.id], k = p[0] === 1 ? 0 : 3;
    assert.deepEqual(p, [0, 1, 2, 3, 4, 5].map(i => ctx.route.plan[(k + i) % 6]), 'group ' + g.id + ' played ' + p);
  }
  assert.equal(S.tally.stuck, 0);
  /* and it replays to the same day */
  assert.deepEqual(replay(c, clone(S.log), CONFIG, MAP), endShift(S, ctx, c));
});

test('the beverage cart waits for Public, then serves the course by hand or by a hire', () => {
  const muni = Object.assign(publicCourse(5), { tier: 'muni' }), mctx = makeCtx(muni, CONFIG, MAP), M = startShift(muni, CONFIG, MAP);
  assert.equal(placeCard(M, mctx, 'bev_cart').st, 'locked');
  const c = publicCourse(5); c.cash = 5000;
  const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP);
  assert.deepEqual(placeCard(S, ctx, 'bev_cart').items.map(i => i.kind), ['build']);
  /* a group waiting out on the course: drinks take the edge off and earn, once a hole */
  c.unlocks.bev_cart = 'done';
  const T = startShift(c, CONFIG, MAP), tc = makeCtx(c, CONFIG, MAP), bot = makeBot();
  let served = null;
  while (!T.done && !served) {
    bot(T, tc); step(T, tc);
    const st = stations(T, tc, []).find(x => x.id === 'bev' && x.can);
    if (st) {
      const g = T.groups.find(o => o.st === 'teeWait' && o.hi > 0 && Math.hypot(o.x - st.x, o.y - st.y) < 0.01);
      const wo = g.wo, cash = T.cash;
      T.player.x = st.x; T.player.y = st.y; T.player.mode = 'walk'; T.player.go = false; T.player.dir = -1;
      for (let i = 0; i < CONFIG.shift.rings.bev * CONFIG.shift.tick + 2 && g.bev !== g.hi; i++) { step(T, tc); T.player.x = g.x; T.player.y = g.y; }
      if (g.bev === g.hi) served = { g, wo, cash };
    }
  }
  assert.ok(served, 'a waiting group was served drinks');
  assert.ok(served.g.wo < served.wo, 'its wait dropped');
  assert.ok(T.tally.extras > 0 && T.cash > served.cash);
});

test('the hires run the new stations: the starter both tees, the driver the drinks', () => {
  const c = publicCourse(9); c.unlocks.bev_cart = 'done'; c.staff = { starter: 1, driver: 1, clerk: 1 };
  const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP);
  while (!S.done) { step(S, ctx); if (S.phase === 'after') command(S, 'end'); }
  const from = new Set(S.groups.filter(g => g.tot).map(g => ctx.route.plan[g.s]));
  assert.deepEqual([...from].sort(), [1, 4], 'the starter sent groups off both tees with nobody at the controls');
  assert.ok(S.groups.some(g => g.bev > 0), 'the driver served drinks');
});

/* ---- design mode ---- */
function toAfter(c) {
  const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP), bot = makeBot();
  while (S.phase !== 'after') { bot(S, ctx); step(S, ctx); }
  return { S, ctx };
}
/* spots along hole 2's line, clear of its tee and green */
const along = (ord, f, side) => { const l = MAP.holes[ord - 1].line, a = l[0], b = l[l.length - 1], vx = b.x - a.x, vy = b.y - a.y, n = Math.hypot(vx, vy); return { x: a.x + vx * f - vy / n * side, y: a.y + vy * f + vx / n * side }; };

test('design: a hole gets points, and the rules say where things may go', () => {
  const c = newCourse(CONFIG, MAP, 3), { S, ctx } = toAfter(c), d = CONFIG.design;
  assert.equal(designBudget(S, CONFIG, 2), d.points);
  S.levels.hole_2 = 3; assert.equal(designBudget(S, CONFIG, 2), d.points + 2 * d.perLevel);
  S.levels.hole_2 = 1;
  const p = along(2, 0.5, 3), q = along(2, 0.75, -3);
  const ok = [{ type: 'bunker', ...p, r: d.kinds.bunker.r }, { type: 'trees', ...q, r: d.kinds.trees.r }];
  assert.equal(designCheck(S, ctx, 2, ok), '');
  const tee = MAP.holes[1].line[0], green = MAP.holes[1].line[2];
  assert.equal(designCheck(S, ctx, 2, [{ type: 'bunker', x: tee.x + 1, y: tee.y, r: 1.4 }]), 'tee');
  assert.equal(designCheck(S, ctx, 2, [{ type: 'bunker', x: green.x + 1, y: green.y, r: 1.4 }]), 'green');
  assert.equal(designCheck(S, ctx, 2, [{ type: 'bunker', ...along(2, 0.5, 20), r: 1.4 }]), 'far');
  assert.equal(designCheck(S, ctx, 2, [{ type: 'bunker', ...p, r: 1.4 }, { type: 'trees', x: p.x + 1, y: p.y, r: 1.8 }]), 'overlap');
  const w = r => ({ type: 'water', ...along(2, r, 0), r: d.kinds.water.r });
  assert.equal(designCheck(S, ctx, 2, [w(0.35), w(0.6)]), 'points', 'two water is four points, the hole has three');
  /* the string round trip */
  assert.deepEqual(designDecode(designEncode(ok), CONFIG).map(z => [z.type, z.x, z.y]), ok.map(z => [z.type, Math.round(z.x * 10) / 10, Math.round(z.y * 10) / 10]));
  assert.equal(designDecode('x:1:2', CONFIG), null); assert.equal(designDecode('b:1', CONFIG), null); assert.equal(designDecode('b:NaN:2', CONFIG), null);
});

test('design: built after hours by command, played from the next morning, and filed by the server\'s replay', () => {
  const c = newCourse(CONFIG, MAP, 3), { S, ctx } = toAfter(c), d = CONFIG.design;
  const str = designEncode([{ type: 'water', ...along(2, 0.45, 0) }, { type: 'bunker', ...along(2, 0.75, 3.2) }]);
  /* not before after hours: a command in the day does nothing */
  const day = startShift(c, CONFIG, MAP); command(day, 'design', 2, str); step(day, makeCtx(c, CONFIG, MAP));
  assert.equal(day.designs[2], undefined);
  /* nor on a hole that is not open, nor a bad one */
  command(S, 'design', 5, str); command(S, 'design', 2, 'w:0:0'); step(S, ctx);
  assert.deepEqual(S.designs, {});
  command(S, 'design', 2, str); step(S, ctx);
  assert.equal(S.designs[2], str);
  assert.equal(S.holes[1].hazards.filter(z => z.own).length, 2);
  command(S, 'end'); step(S, ctx);
  const end = endShift(S, ctx, c), next = end.course;
  assert.equal(next.designs[2], str);
  assert.deepEqual(replay(c, clone(S.log), CONFIG, MAP), end, 'the server builds the same design');
  /* next morning: the shot model has the water, the hole plays slower, and reviews like the look */
  const nctx = makeCtx(next, CONFIG, MAP), T = startShift(next, CONFIG, MAP), plain = startShift(Object.assign(clone(next), { designs: {} }), CONFIG, MAP);
  assert.ok(nctx.geoms[2].hazards.some(z => z.type === 'water' && Math.abs(z.x - along(2, 0.45, 0).x * CONFIG.shot.yardsPerUnit) < 1));
  assert.equal(T.slow[2], d.kinds.water.slow + d.kinds.bunker.slow);
  assert.ok(T.fx.design > plain.fx.design);
  /* clearing it is a design too */
  const { S: U, ctx: uc } = toAfter(next); command(U, 'design', 2, ''); step(U, uc); assert.equal(U.designs[2], undefined);
});

test('design: placing all three kinds on one hole looks best, and water costs the most time', () => {
  const c = newCourse(CONFIG, MAP, 4), d = CONFIG.design;
  c.levels.hole_2 = 4;
  const set = list => { const k = clone(c); k.designs = { 2: designEncode(list) }; return startShift(k, CONFIG, MAP); };
  const b = { type: 'bunker', ...along(2, 0.4, 3.5) }, t = { type: 'trees', ...along(2, 0.6, -4) }, w = { type: 'water', ...along(2, 0.8, 0) };
  const three = set([b, t, w]), base = startShift(c, CONFIG, MAP);
  assert.ok(Math.abs(three.fx.design - base.fx.design - (d.kinds.bunker.design + d.kinds.trees.design + d.kinds.water.design + d.variety)) < 1e-9);
  assert.ok(set([w]).slow[2] > set([b]).slow[2]);
});

test('obstacles: one on a plot blocks the build until it is cleared; one in the rough lifts reviews; each costs more than the last', () => {
  const course = newCourse(CONFIG, MAP, 1); course.cash = 9000; course.shiftsFiled = CONFIG.economy.places.hole_7.reveal.day;
  const ctx = makeCtx(course, CONFIG, MAP), S = startShift(course, CONFIG, MAP), K = CONFIG.economy.obstacles;
  const on7 = MAP.obstacles.filter(o => o.blocks === 'hole_7'), rough = MAP.obstacles.find(o => !o.blocks);
  assert.ok(on7.length >= 1 && rough);
  /* hole 7 is locked while anything stands on its plot */
  let card = placeCard(S, ctx, 'hole_7');
  assert.equal(card.st, 'locked'); assert.match(card.need, /^Clear the /);
  /* stand on an obstacle: its card, its price */
  const o = on7[0]; S.player.x = o.x; S.player.y = o.y - 2.8;
  assert.equal(placeAt(S, ctx), 'ob:' + o.id);
  const it = placeCard(S, ctx, 'ob:' + o.id).items[0];
  assert.equal(it.kind, 'clear'); assert.equal(it.cost, Math.round(K.kinds[o.kind].cost / 5) * 5);
  command(S, 'buy', 'clear', o.id); step(S, ctx);
  assert.deepEqual(S.cleared, [o.id]); assert.equal(S.cash, course.cash - it.cost);
  assert.equal(placeAt(S, ctx), null, 'gone: no card there now');
  /* the next costs that share more */
  const o2 = on7[1] || rough; S.player.x = o2.x; S.player.y = o2.y - 2.8;
  assert.equal(placeCard(S, ctx, 'ob:' + o2.id).items[0].cost, Math.round(K.kinds[o2.kind].cost * (1 + K.growth) / 5) * 5);
  for (const b of on7.slice(1)) { S.player.x = b.x; S.player.y = b.y - 2.8; command(S, 'buy', 'clear', b.id); step(S, ctx); }
  assert.equal(placeCard(S, ctx, 'hole_7').st, 'open', 'the plot is clear: hole 7 can be bought');
  /* one in the rough lifts the design part of every review */
  const d0 = S.fx.design; S.player.x = rough.x; S.player.y = rough.y - 2.8; command(S, 'buy', 'clear', rough.id); step(S, ctx);
  assert.ok(Math.abs(S.fx.design - d0 - K.design) < 1e-9);
  /* kept overnight, and part of the checksum the server checks */
  while (S.phase !== 'after') step(S, ctx);
  command(S, 'end'); while (!S.done) step(S, ctx);
  const next = endShift(S, ctx, course).course;
  assert.deepEqual(next.cleared.slice().sort(), on7.map(v => v.id).concat(rough.id).sort());
  assert.equal(startShift(next, CONFIG, MAP).fx.design, S.fx.design);
  /* tidying the rough is never the goal line's next step */
  assert.ok(!goalOf(startShift(Object.assign(JSON.parse(JSON.stringify(next)), { cash: 0 }), CONFIG, MAP), makeCtx(next, CONFIG, MAP)).text.includes('Thick brush'));
});

/* held on every property: the Home Club and the Links (2026-12-07) */
function walks(MAP) {
  const segD = (p, a, b) => { const vx = b.x - a.x, vy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / (vx * vx + vy * vy || 1))); return Math.hypot(p.x - a.x - vx * t, p.y - a.y - vy * t); };
  for (const key of ['classic', 'short', 'signature']) {
    const layouts = { 4: key, 5: key, 6: key }, built = holesOf(MAP, layouts), route = buildRoute(MAP, built.map(h => h.ord), built), net = pathNet(MAP, route);
    for (const [a, b] of net.edges) {
      /* the holes an edge belongs to: the ones whose green or tee it starts or ends at */
      const own = built.filter(h => [h.line[0], h.line[h.line.length - 1], route.holes[h.ord].wait].some(q => [a, b].some(p => Math.hypot(p.x - q.x, p.y - q.y) < 3))).map(h => h.ord);
      for (let k = 1; k < 40; k++) {
        const p = { x: a.x + (b.x - a.x) * k / 40, y: a.y + (b.y - a.y) * k / 40 };
        for (const h of built) {
          if (own.includes(h.ord)) continue;
          for (let i = 1; i < h.line.length; i++) assert.ok(segD(p, h.line[i - 1], h.line[i]) > MAP.draw.fairwayHalf + 1.2, key + ': the path ' + JSON.stringify([a, b]) + ' crosses hole ' + h.ord);
          const g = h.line[h.line.length - 1]; assert.ok(Math.hypot(p.x - g.x, p.y - g.y) > MAP.draw.greenR + 1, key + ': the path ' + JSON.stringify([a, b]) + ' crosses green ' + h.ord);
        }
      }
    }
  }
  /* no path of the network passes through a building (the owner, 2026-12-06: "a group just walked through the clubhouse walls") */
  { const built = holesOf(MAP, {}), route = buildRoute(MAP, built.map(h => h.ord), built), net = pathNet(MAP, route);
    for (const [a, b] of net.edges) for (let k = 0; k <= 60; k++) { const px = a.x + (b.x - a.x) * k / 60, py = a.y + (b.y - a.y) * k / 60;
      for (const w of MAP.walls) assert.ok(!(Math.abs(px - w.x) < w.w / 2 + 1 && Math.abs(py - w.y) < w.d / 2 + 1), 'the path ' + JSON.stringify([a, b]) + ' passes through a building'); } }
  /* every point of the network, the back nine's too, can reach the gate: no dead ends, so no walk falls back to a straight line */
  { const built = holesOf(MAP, {}), route = buildRoute(MAP, built.map(h => h.ord), built), net = pathNet(MAP, route), gate = net.ids.indexOf('gate');
    for (let i = 0; i < net.n; i++) { const id = net.ids[i], ord = +id.slice(1); assert.ok(net.hop(i, gate) >= 0, id + ' cannot reach the gate'); } }
  /* and over whole days, nobody walking between holes, to the shop or off the course steps onto a hole (a fairway or a
     green other than the ones at either end of their walk) */
  for (const seed of [3, 8, 62, 90]) {
    const course = unstaffed(CONFIG, MAP, seed); course.unlocks.snack_shack = 'done';
    if (seed === 90) {   // eighteen holes, Semi-Private: starts on the 1st and the 10th, groups of 18 and of nine (2026-12-01)
      for (const h of course.holes) { h.open = true; course.unlocks['hole_' + h.ord] = 'done'; }
      course.tier = 'semi'; course.stars = 4.2; course.members = 30; course.cleared = MAP.obstacles.map(o => o.id);
    }
    if (seed === 62) {   // a nine hole public course: two starting tees, the turn, a different layout
      for (const o of [7, 8, 9]) { course.holes[o - 1].open = true; course.unlocks['hole_' + o] = 'done'; }
      course.tier = 'public'; course.stars = 3.6; course.cleared = MAP.obstacles.filter(o => o.blocks).map(o => o.id); course.layouts = { 4: 'signature', 5: 'short', 6: 'signature' };
    }
    const ctx = makeCtx(course, CONFIG, MAP), S = startShift(course, CONFIG, MAP), bot = makeBot(), holes = Object.values(ctx.route.holes);
    while (!S.done) {
      bot(S, ctx); step(S, ctx);
      for (const g of S.groups) {
        if (g.st !== 'sched' && g.st !== 'gone') for (const w of MAP.walls) assert.ok(!(Math.abs(g.x - w.x) < w.w / 2 && Math.abs(g.y - w.y) < w.d / 2), 'seed ' + seed + ': group ' + g.id + ' (' + g.st + ') walked through a building at ' + g.x.toFixed(1) + ',' + g.y.toFixed(1));
        if (!['toNext', 'toSnack', 'leave', 'off', 'toTee'].includes(g.st)) continue;
        for (const h of holes) {
          if (!S.open.includes(h.ord)) continue;
          const near = Math.min(Math.hypot(g.x - h.green.x, g.y - h.green.y), Math.hypot(g.x - h.tee.x, g.y - h.tee.y), Math.hypot(g.x - h.wait.x, g.y - h.wait.y));
          if (near < 6) continue;   // at its own end of the walk
          for (let i = 1; i < h.line.length; i++) assert.ok(segD(g, h.line[i - 1], h.line[i]) > MAP.draw.fairwayHalf, 'seed ' + seed + ': group ' + g.id + ' (' + g.st + ', on hole ' + g.ord + ') walked across hole ' + h.ord + ' at ' + g.x.toFixed(1) + ',' + g.y.toFixed(1));
        }
      }
    }
  }
}
test('the walks: no path crosses another hole, and every walk a group takes keeps to them (the owner, 2026-11-30)', () => walks(MAP));
test('the walks at the Links: the same rules on the second property (the owner, 2026-12-07)', () => {
  const L = MAP.lands.links;
  assert.equal(L.holes.length, 18); assert.deepEqual(L.holes.map(h => h.par), MAP.holes.map(h => h.par), 'the same pars by number: the row keeps one set');
  assert.deepEqual(L.openAtStart, MAP.openAtStart);
  for (const h of L.holes) for (const p of h.line) assert.ok(p.x > L.bounds.x0 && p.x < L.bounds.x1 && p.y > L.road.y + 6 && p.y < L.bounds.y1, 'hole ' + h.ord + ' is on the property');
  /* tees 1, 4 and 10 start groups, so each is beside the clubhouse */
  for (const o of [1, 4, 10]) assert.ok(Math.hypot(L.holes[o - 1].line[0].x - L.clubhouse.x, L.holes[o - 1].line[0].y - L.clubhouse.y) < 50, 'tee ' + o);
  walks(L);
});

test('your regulars: a stranger first, a name after the round, a regular only after a few visits (the owner, 2026-12-01)', () => {
  const RG = CONFIG.regulars;
  let c = newCourse(CONFIG, MAP, 5);
  const hi = [], joined = [];
  for (let d = 1; d <= RG.fromDay + RG.meetEvery * 5; d++) {
    const before = JSON.parse(JSON.stringify(c.regs || {}));
    const { S, end } = play(c);
    for (const q of S.groups) if (q.reg) { const k = RG.cast.find(x => x.id === q.reg); assert.equal(q.look, k.look); assert.equal(q.type, k.type); }
    if (d < RG.fromDay) assert.equal(S.groups.filter(q => q.reg).length, 0, 'nobody before day ' + RG.fromDay);
    for (const e of end.result.regs) {
      const was = before[e.id] ? before[e.id].n : 0;
      /* nobody is named before their first round: the hello comes after it, once */
      if (e.ev === 'hi') { assert.equal(was, 0, e.id + ' says hello on the first round only'); assert.ok(!hi.some(v => v[1] === e.id)); hi.push([d, e.id]); }
      if (e.ev === 'joined') { assert.equal(end.course.regs[e.id].n >= RG.becomeAt && was < RG.becomeAt, true, e.id + ' joins on visit ' + RG.becomeAt); joined.push([d, e.id]); }
      if (e.ev === 'arc') assert.ok(end.course.regs[e.id].n >= RG.becomeAt, 'only a regular has a story');
    }
    c = JSON.parse(JSON.stringify(end.course));
  }
  assert.ok(hi.length >= 3, 'met a few: ' + JSON.stringify(hi));
  assert.deepEqual(hi.map(v => v[1]), RG.cast.slice(0, hi.length).map(x => x.id), 'met in cast order');
  assert.ok(joined.length >= 1, 'someone became a regular: ' + JSON.stringify(joined));
  for (const [d, id] of joined) assert.ok(d > hi.find(v => v[1] === id)[0], id + ' was met before they joined');
  for (const id in c.regs) assert.ok(c.regs[id].love >= 0 && c.regs[id].love <= 100);
});

test('only a regular tips more, brings a friend or turns up in a situation; a familiar face does not', () => {
  const RG = CONFIG.regulars, c = newCourse(CONFIG, MAP, 8);
  c.shiftsFiled = 6;
  const as = n => { const x = clone(c); x.regs = { dale: { n, love: 100, off: 0 } }; return startShift(x, CONFIG, MAP); };
  const fam = as(RG.becomeAt - 1).groups.find(q => q.reg === 'dale'), reg = as(RG.becomeAt).groups.find(q => q.reg === 'dale');
  assert.equal(reg.size, Math.min(4, fam.size + (fam.size < 4 ? 1 : 0)), 'a regular brings a friend; a familiar face comes as booked');
  /* a stranger's walk off: no hello, still a stranger */
  const x = clone(c); x.regs = {}; x.shiftsFiled = RG.fromDay - 1;
  const S = startShift(x, CONFIG, MAP), ctx = makeCtx(x, CONFIG, MAP), g = S.groups.find(q => q.reg);
  assert.ok(g && S.regs[g.reg].n === 0);
  assert.ok(!S.regDay.some(e => e.ev === 'hi'), 'no name at dawn');
});

test('your regulars ride their own seed stream: the tee sheet is the same with or without them', () => {
  const c = newCourse(CONFIG, MAP, 8); c.shiftsFiled = CONFIG.regulars.fromDay - 1;
  const off = clone(CONFIG); off.regulars.fromDay = 999;
  const A = startShift(c, CONFIG, MAP), B = startShift(c, off, MAP);
  assert.ok(A.groups.some(q => q.reg));
  assert.deepEqual(A.groups.map(q => [q.arrive, q.size, q.pace, q.critic]), B.groups.map(q => [q.arrive, q.size, q.pace, q.critic]));
});

test('a regular sitting out misses the days, and comes back ready to give you another shot', () => {
  const RG = CONFIG.regulars, c = newCourse(CONFIG, MAP, 8);
  c.regs = { dale: { n: 4, love: 5, off: 6 } }; c.shiftsFiled = 4;
  const S = startShift(c, CONFIG, MAP);
  assert.ok(!S.groups.some(q => q.reg === 'dale'), 'away on day 5');
  c.shiftsFiled = 5;
  const T = startShift(c, CONFIG, MAP);
  assert.equal(T.regs.dale.love, RG.love.back);
  assert.ok(T.regDay.some(e => e.id === 'dale' && e.ev === 'back'));
});

test('a happy regular brings a friend, and every cast member has all their lines', () => {
  const RG = CONFIG.regulars, c = newCourse(CONFIG, MAP, 8);
  c.regs = { dale: { n: 9, love: 100, off: 0 } }; c.shiftsFiled = 6;
  for (const f of ['good', 'bad']) assert.ok(RG.meet[f]); assert.ok(RG.joined);
  const base = startShift(Object.assign(clone(c), { regs: { dale: { n: 9, love: 50, off: 0 } } }), CONFIG, MAP), S = startShift(c, CONFIG, MAP);
  const g = S.groups.find(q => q.reg === 'dale'), g0 = base.groups.find(q => q.reg === 'dale');
  assert.equal(g.size, Math.min(4, g0.size + (g0.size < 4 ? 1 : 0)));
  for (const k of RG.cast) { for (const f of ['name', 'hi', 'happy', 'sad']) assert.ok(k[f], k.id + ' ' + f); for (const a of RG.arcs) assert.ok(k.arc[a], k.id + ' arc ' + a); assert.ok(RG.likes[k.likes] && CONFIG.golfers.types[k.type]); }
});

test('the rival: across the road from its day, climbing to its cap, and it moves your bookings both ways', () => {
  const R = CONFIG.rival;
  assert.equal(rivalStars(CONFIG, R.fromDay - 1, 'muni'), 0);
  assert.equal(rivalStars(CONFIG, R.fromDay, 'muni'), R.start);
  assert.equal(rivalStars(CONFIG, 9999, 'muni'), R.cap.muni);
  assert.equal(rivalStars(CONFIG, 9999, 'public'), R.cap.public);
  assert.equal(rivalPull(CONFIG, 3, 0), 1, 'no rival, no pull');
  assert.equal(rivalPull(CONFIG, 5, 2), 1 + R.gain);
  assert.equal(rivalPull(CONFIG, 2, 5), 1 - R.loss);
  const ahead = later(4, 20), behind = later(4, 20);
  ahead.stars = 4.5; behind.stars = 2.5;
  const off = clone(CONFIG); off.events.chance = 0;
  assert.ok(startShift(ahead, off, MAP).groups.length > startShift(behind, off, MAP).groups.length);
  for (let seed = 1; seed < 400; seed++) {
    const c = later(seed, R.fromDay + 1), S = startShift(c, CONFIG, MAP);
    if (S.event !== 'sale') continue;
    assert.ok(S.groups.length < startShift(c, off, MAP).groups.length, 'a sale across the road books fewer groups');
    return;
  }
  assert.fail('no seed gives a sale');
});

test('a tournament: booked from the clubhouse pad for tomorrow, then a full field, a leaderboard and a wait for the next', () => {
  const T = CONFIG.tourney, at = MAP.places.clubhouse;
  let c = later(5, T.fromDay - 1); c.cash = 5000;
  let ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP);
  S.player.x = at.x; S.player.y = at.y;
  const item = () => placeCard(S, ctx, 'clubhouse').items.find(i => i.kind === 'tourney');
  assert.equal(item().name, 'Host the ' + T.names[0]);
  assert.ok(item().can, 'bookable the day before fromDay');
  const asks = item().cost; assert.equal(asks, tourneyCost(CONFIG, usualNext(S, CONFIG))); assert.ok(asks > 0);
  command(S, 'buy', 'tourney', 'host'); step(S, ctx);
  assert.equal(S.cash, 5000 - asks);
  assert.ok(item().done);
  const day1 = endShift(S, ctx, c);
  assert.equal(day1.course.tourney.next, T.fromDay);
  c = JSON.parse(JSON.stringify(day1.course));
  const off = clone(c); off.tourney = { next: 0, n: 0, last: 0 };
  const { S: D, end } = play(c);
  assert.equal(D.event, 'tourney');
  assert.ok(D.groups.every(g => g.size === 4), 'every group a foursome');
  const calm = clone(CONFIG); calm.events.chance = 0;
  assert.ok(D.groups.length > startShift(off, calm, MAP).groups.length, 'a bigger field than a day with no event');
  assert.equal(end.result.tourney.name, T.names[0]);
  const b = end.result.tourney.board;
  assert.ok(b.length === T.board && b.every((x, i) => !i || x.score >= b[i - 1].score), 'the top five, low to high');
  assert.equal(new Set(b.map(x => x.name)).size, b.length, 'no two names alike');
  assert.deepEqual(end.course.tourney, { next: 0, n: 1, last: T.fromDay, big: 0, bn: 0, bl: 0 });
  /* the next one waits `every` days, and the evening of this one knows it too: a second was once booked before the night had written the first down */
  { const c3 = clone(c), x3 = makeCtx(c3, CONFIG, MAP), S3 = startShift(c3, CONFIG, MAP); S3.cash = 1e6; const it3 = placeCard(S3, x3, 'clubhouse').items.find(i => i.kind === 'tourney'); assert.equal(S3.event, 'tourney'); assert.ok(it3.locked && it3.wait === T.every - 1 && it3.name === 'Host ' + the(T.names[1]), JSON.stringify(it3)); }
  const S2 = startShift(end.course, CONFIG, MAP); S2.player.x = at.x; S2.player.y = at.y;
  const it2 = placeCard(S2, makeCtx(end.course, CONFIG, MAP), 'clubhouse').items.find(i => i.kind === 'tourney');
  assert.equal(it2.name, 'Host the ' + T.names[1]);
  assert.ok(it2.locked && it2.wait === T.every - 2, 'bookable again on the day before the next one may run');
});

test('decor: placed after hours where nothing else is, paid for, a better look, half back when taken away, and saved', () => {
  const D = CONFIG.decor;
  let c = later(3, 4); c.cash = 2000;
  const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP);
  const spot = { x: 8, y: -24 };   // open grass south of the shop
  assert.equal(decoCheck(S, ctx, 'fountain', spot.x, spot.y), '', 'open grass takes a fountain');
  command(S, 'deco', 'fountain', spot.x + ':' + spot.y); step(S, ctx);
  assert.equal(S.deco.length, 0, 'not during the day');
  while (S.phase !== 'after') step(S, ctx);
  const cash = S.cash, look = S.fx.design;
  command(S, 'deco', 'fountain', spot.x + ':' + spot.y); step(S, ctx);
  assert.deepEqual(S.deco, [['fountain', spot.x, spot.y]]);
  assert.equal(S.cash, cash - D.kinds.fountain.cost);
  assert.ok(S.fx.design > look, 'reviews like it');
  assert.equal(decoCheck(S, ctx, 'bench', spot.x + 0.5, spot.y), 'overlap');
  const h = S.holes[0], mid = h.line[1];
  assert.equal(decoCheck(S, ctx, 'bench', mid.x, mid.y), 'hole');
  assert.equal(decoCheck(S, ctx, 'bench', MAP.clubhouse.x, MAP.clubhouse.y), 'building');
  const end = endShift(S, ctx, c);
  assert.deepEqual(end.course.deco, [['fountain', spot.x, spot.y]]);
  command(S, 'undeco', 0); step(S, ctx);
  assert.equal(S.deco.length, 0);
  assert.equal(S.cash, cash - D.kinds.fountain.cost + Math.round(D.kinds.fountain.cost * D.refund));
});

test('your course: a name and colours, any time, cleaned, saved, and read back by the server', () => {
  const c = later(3, 4), ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP);
  command(S, 'brand', 'name', '  Maple <b>Hills</b> & Co.!!  '); command(S, 'brand', 'club', 'navy'); command(S, 'brand', 'roof', 'red');
  command(S, 'brand', 'wall', 'not-a-colour'); step(S, ctx);
  assert.deepEqual(S.brand, { name: 'Maple bHillsb & Co.', club: 'navy', roof: 'red', wall: 'cream' });
  command(S, 'brand', 'name', 'x'.repeat(60)); step(S, ctx);
  assert.equal(S.brand.name.length, CONFIG.brand.nameMax);
  const end = endShift(S, ctx, c);
  assert.equal(end.course.brand.club, 'navy');
  assert.deepEqual(brandOf({ name: 'Ok', club: 'nope', roof: 'blue' }, CONFIG), { name: 'Ok', club: 'orange', roof: 'blue', wall: 'cream' });
});

test('records: kept with the course day by day, and trophies earned from them', () => {
  let c = newCourse(CONFIG, MAP, 5), wins = 0, rounds = 0, best = 0, run = 0, cash = 0;
  for (let d = 1; d <= 12; d++) {
    const { end } = play(c), r = end.result;
    rounds += r.rounds; if (r.goalMet) { wins++; run++; } else run = 0; if (run > best) best = run; if (r.cash > cash) cash = r.cash;
    c = JSON.parse(JSON.stringify(end.course));
  }
  const R = c.records;
  assert.equal(R.rounds, rounds); assert.equal(R.wins, wins); assert.equal(R.best, best); assert.equal(R.cash, cash);
  assert.ok(R.low['6'] > 0, 'a course record on six holes');
  const got = trophiesOf(R, 12, CONFIG);
  assert.ok(got.includes('days10') && !got.includes('days50'));
  assert.equal(got.includes('first_win'), wins > 0);
  assert.deepEqual(recordsOf({ cash: -5, rounds: '12', low: { 6: 20, 99: 3, x: 4 }, stars: 9 }), { low: { 6: 20 }, cash: 0, rounds: 12, golfers: 0, aces: 0, wins: 0, streak: 0, best: 0, tourneys: 0, champs: 0, seasons: 0, coty: 0, tour: 0, stars: 0 });
});

test('every player command is filed: a day with decor, a name and colors replays, and a retired one is refused by nobody to the same result', () => {
  /* the guard: each command the sim takes, but the debug tools, is one a filed shift may hold */
  const src = fs.readFileSync(new URL('../sim.js', import.meta.url), 'utf8'), body = src.slice(src.indexOf('function applyCommand'), src.indexOf('export function step'));
  const taken = [...body.matchAll(/t === '([a-z]+)'/g)].map(m => m[1]).filter(t => t !== 'cash' && t !== 'spawn');
  for (const t of taken) assert.ok(FILED.includes(t), "'" + t + "' is a player command the server's replay would refuse");
  /* and a real day with them, played and replayed */
  const c = later(3, 4); c.cash = 3000;
  const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP), bot = makeBot();
  command(S, 'brand', 'name', 'Maple Hills'); command(S, 'brand', 'club', 'navy');
  command(S, 'wear', 'skin', 'skin2'); command(S, 'wear', 'hat', 'nohat');
  while (S.phase !== 'after') { bot(S, ctx); step(S, ctx); }
  command(S, 'deco', 'fountain', '8:-24'); command(S, 'deco', 'bench', '12:-26'); step(S, ctx);
  command(S, 'undeco', 1); command(S, 'shape', 1, '1:0'); step(S, ctx);
  command(S, 'end'); while (!S.done) step(S, ctx);
  const live = endShift(S, ctx, c), again = replay(c, S.log, CONFIG, MAP);
  assert.ok(again, 'the server ran it');
  assert.equal(again.result.checksum, live.result.checksum);
  assert.equal(again.course.brand.name, 'Maple Hills'); assert.equal(again.course.deco.length, 1); assert.equal(again.course.shapes, undefined, 'bending a hole does nothing now, and the day still files');
  assert.equal(again.course.wardrobe.wear.skin, 'skin2'); assert.equal(again.course.wardrobe.wear.hat, 'nohat');
});

test('a manager situation: one comes up, never twice in a row, the choice does what it says, and the first is taken at close', () => {
  const C = CONFIG.situations;
  let c = newCourse(CONFIG, MAP, 5), seen = [];
  for (let d = 1; d <= 20; d++) {
    const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP), bot = makeBot();
    if (d < C.fromDay) assert.equal(S.sit, null);
    if (S.sit) seen.push([d, S.sit.id]);
    while (!S.done) { bot(S, ctx); step(S, ctx); }
    if (S.sit) assert.equal(S.sit.pick, 0, 'left alone, it took the first choice');
    c = endShift(S, ctx, c).course;
  }
  assert.ok(seen.length >= 8, seen.length + ' situations in 20 days');
  for (let i = 0; i < seen.length; i++) for (let j = 0; j < i; j++) if (seen[i][1] === seen[j][1]) assert.ok(seen[i][0] - seen[j][0] >= C.rest, seen[i][1] + ' came back too soon');
  /* a chosen situation does what it says, once */
  const x = later(5, 10); x.cash = 1000;
  for (let seed = 1; seed < 300; seed++) {
    const y = later(seed, 10); y.cash = 1000;
    const ctx = makeCtx(y, CONFIG, MAP), S = startShift(y, CONFIG, MAP);
    if (!S.sit || S.sit.id !== 'bus') continue;
    const n = S.groups.length;
    command(S, 'choose', 1); step(S, ctx);
    assert.equal(S.groups.length, n + 2, 'two more groups');
    command(S, 'choose', 0); step(S, ctx);
    assert.equal(S.groups.length, n + 2, 'a choice is made once');
    return;
  }
  assert.fail('no seed gives the bus');
});

/* A DECISION NEVER WINS THE DAY BY ITSELF (the owner, 2026-12-23): what it pays and costs is a share of the usual day the goal is made from */
test('a decision is worth the same share of the day at every stage, never more than about a quarter of the goal, and its card says what it does', () => {
  const C = CONFIG.situations, G = CONFIG.economy.goal; let paid = 0, cost = 0;
  for (const take of [90, 130, 800, 20000]) for (const x of C.list) x.choices.forEach((ch, i) => {
    const c = later(5, 10); c.take = take; c.cash = take; const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP); S.sit = { id: x.id, pick: -1, reg: x.need && x.need.reg ? 'dale' : null };
    assert.equal(S.usual, take);
    const k = stakesOf(S, CONFIG, i), was = { cash: S.cash, extras: S.tally.extras, spent: S.tally.spent }, plain = take * G.share, room = C.step / 2;
    for (const v of [k.cash, k.cost]) { assert.ok(v <= plain * 0.25 + room, x.id + ' at ' + take + ': $' + v + ' of a goal of ' + plain); assert.equal(v % C.step, 0); }
    if (ch.fx.cash) { paid++; assert.ok(k.cash >= C.step && k.cash >= take * 0.05 - room, x.id + ' is trivial at ' + take); }
    if (ch.cost) { cost++; assert.ok(k.cost >= C.step && k.cost >= take * 0.02 - room, x.id + ' costs next to nothing at ' + take); }
    assert.ok(!(ch.fx.cash < 0), 'a cost is `cost`, never cash below zero');
    command(S, 'choose', i); const at = S.tick; step(S, ctx); assert.equal(S.tick, at + 1);
    assert.equal(S.sit.pick, i); assert.equal(S.cash, was.cash + k.cash - k.cost, x.id); assert.equal(S.tally.extras, was.extras + k.cash); assert.equal(S.tally.spent, was.spent + k.cost);
  });
  assert.ok(paid >= 12 && cost >= 30);
  /* not enough cash: the choice is not made */
  const c = later(5, 10); c.take = 1000; c.cash = 0; const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP); S.sit = { id: 'sprinkler', pick: -1, reg: null }; const at = S.cash; if (at < stakesOf(S, CONFIG, 1).cost) { command(S, 'choose', 1); step(S, ctx); assert.equal(S.sit.pick, -1); assert.equal(S.cash, at); }
  /* a day with a hole closed is a smaller day, as its goal is; a club with no usual day yet goes by what it has booked */
  const shut = famous(5, { sig: { own: [], ord: 4, left: 1 } }), a = startShift(shut, CONFIG, MAP); assert.equal(a.usual, Math.round(shut.take * (1 - SIG.off)));
  const bare = later(5, 10); bare.take = 0; const b = startShift(bare, CONFIG, MAP); assert.ok(b.usual > 0 && payOf(b, CONFIG, 0.18) < b.goal); assert.equal(payOf(b, CONFIG, 0), 0);
});

/* YOUR CREW RUNS THE DAY (the owner, 2026-12-23): when the page may run it fast (main.js calm). The clock here is the page's own: 60 frames a second */
test('a staffed day runs itself: fast from the gates with a crew at every station, the same day at any speed, and nobody lost to it', () => {
  const sh = CONFIG.shift, dt = 1 / 60, tick = 1 / sh.tick, built = ['cart_barn', 'snack_shack', 'driving_range', 'bev_cart'], roles = ['clerk', 'starter', 'greenskeeper', 'attendant', 'cook', 'range_hand', 'driver'];
  const mk = (seed, gone) => { const c = later(seed, 30); c.tier = 'public'; c.take = 1200; c.cash = 0; c.sits = { seen: CONFIG.situations.list.map(x => [x.id, 29]) }; for (const id of built) c.unlocks[id] = 'done'; for (const r of roles) if (r !== gone) c.staff[r] = 1; return c; };
  const run = (c, fast) => {
    const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP); let pace = 1, acc = 0, real = 0, quick = 0, soon = 0;
    while (S.phase !== 'after') {
      const on = fast && handsFree(S, ctx, sh.aheadS); pace = on ? Math.min(sh.fastSpeed, pace + sh.fastSpeed * dt) : 1; if (S.phase === 'open') { real += dt; if (on) quick += dt; } acc += dt * pace;
      while (acc >= tick && S.phase !== 'after') { if (pace > 1 && !crewed(S) && S.groups.some(g => g.hi === 0 && g.st !== 'play' && g.st !== 'gone' && g.st !== 'off')) soon++; step(S, ctx); acc -= tick; if (pace > 1 && !handsFree(S, ctx, sh.aheadS)) { pace = 1; acc = 0; } }
    }
    const notes = JSON.stringify(S.notes); command(S, 'end'); while (!S.done) step(S, ctx); return { S, real, quick, soon, notes, sum: endShift(S, ctx, c).result.checksum };
  };
  for (const seed of [3, 8]) {
    const a = run(mk(seed), true), b = run(mk(seed), false); assert.ok(crewed(a.S)); assert.equal(a.sum, b.sum); assert.equal(a.notes, b.notes);
    assert.ok(b.real > sh.openS - 1 && a.real < sh.openS / sh.fastSpeed + 3 && a.quick > a.real - 1, 'the gates were open ' + a.real.toFixed(1) + ' s, of ' + b.real.toFixed(1));
  }
  /* one station empty: fast only while nothing of yours is close, so there is less of it than with a full crew, and the day is the same day */
  for (const gone of roles) { const a = run(mk(3, gone), true), b = run(mk(3, gone), false); assert.equal(crewed(a.S), false, gone); assert.equal(a.sum, b.sum, gone); assert.ok(a.quick > 0 && a.real < b.real, gone); }
  /* a station that is not built needs nobody */
  { const c = mk(3, 'driver'); delete c.unlocks.bev_cart; assert.ok(crewed(startShift(c, CONFIG, MAP))); }
  /* with nobody hired, golfers still arriving are never hurried */
  for (let d = 0; d < 3; d++) { const c = later(3, d + 1); c.staff = {}; assert.equal(run(c, true).soon, 0); }
});

/* PART OF A CREW (the owner, 2026-12-24: one more building must not make the whole day slow). The page's own loop, 60 frames a second, with a player who
   does what the line says one real second after it says it, and never while the day runs fast. At 8 times the speed that second could cost a group. */
test('with part of a crew the day runs fast between your jobs, and over 100 days a player a second late loses nobody to it', () => {
  const sh = CONFIG.shift, dt = 1 / 60, tick = 1 / sh.tick, roles = ['clerk', 'starter', 'greenskeeper', 'attendant', 'cook', 'range_hand', 'driver'], job = { checkin: 'clerk', sendoff: 'starter', sendoff2: 'starter', keys: 'attendant', snack: 'cook', range: 'range_hand', bev: 'driver' };
  const play = (c, fast) => {
    const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP), p = S.player, seen = []; let pace = 1, acc = 0, hand = 0, real = 0, dawn = 0, key = '', late = 0;
    const afoot = () => p.go || p.dir >= 0 || p.vx !== 0 || p.vy !== 0, calm = () => fast && !(hand > 0) && !afoot() && (S.phase === 'dawn' ? !!S.staff.greenskeeper : S.phase === 'open' && !(S.work.id && !S.staff[job[S.work.id]]) && handsFree(S, ctx, sh.aheadS));
    while (S.phase !== 'after') {
      const g = goalOf(S, ctx); seen.push({ key: g.key, x: g.x, y: g.y, act: g.act, pace });
      if (seen.length > 60) { const o = seen.shift();
        if (o.pace === 1 && S.phase !== 'closing') {
          if (o.act === 'exit') { if (p.mode !== 'walk' && !S.pending.length) { command(S, 'exit'); hand = sh.handsS; } }
          else if (!o.act && o.key !== 'next' && !o.key.startsWith('closing') && Math.hypot(p.x - o.x, p.y - o.y) > 1.2 && !S.pending.length && (o.key !== key || !p.go)) { key = o.key; command(S, 'goto', Math.round(o.x * 10) / 10, Math.round(o.y * 10) / 10); hand = sh.handsS; pace = 1; }
        } }
      if (afoot()) hand = sh.handsS; else hand -= dt;
      pace = calm() ? Math.min(sh.fastSpeed, pace + sh.fastSpeed * dt) : 1;
      if (S.phase === 'dawn') dawn += dt; else if (S.phase === 'open') real += dt;
      const part = S.phase, rate = part === 'closing' ? sh.closeSpeed : pace; acc += dt * rate;
      while (acc >= tick) { step(S, ctx); acc -= tick; if (pace > 1 && S.groups.some(v => (v.st === 'queue' && !S.staff.clerk) || (v.st === 'teeWait' && v.hi === 0 && !v.sent && !S.staff.starter) || (v.st === 'keys' && !S.staff.attendant) || (v.st === 'snack' && !S.staff.cook)) && S.phase === 'open') late++; if (S.phase !== part || (pace > 1 && !calm())) { pace = 1; acc %= tick; break; } }
    }
    const off = S.notes.filter(n => ['counter', 'tee', 'course'].includes(n.why)).length, missed = S.groups.reduce((a, v) => a + v.mk + v.ms, 0);
    command(S, 'end'); while (!S.done) step(S, ctx); const end = endShift(S, ctx, c); assert.equal(replay(c, S.log, CONFIG, MAP).result.checksum, end.result.checksum);
    return { off, missed, real, dawn, late, gk: !!S.staff.greenskeeper };
  };
  let r = 1, was = 0, now = 0, lost = 0, lost1 = 0; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 100; i++) {
    const c = later(1 + i % 10, [4, 6, 8, 10, 20][i % 5]); c.sits = { seen: CONFIG.situations.list.map(x => [x.id, c.shiftsFiled]) };
    if (rnd() < 0.7) c.unlocks.cart_barn = 'done'; if (rnd() < 0.6) c.unlocks.snack_shack = 'done'; if (rnd() < 0.35) c.unlocks.driving_range = 'done'; if (i % 5 === 4) { c.tier = 'public'; if (rnd() < 0.5) c.unlocks.bev_cart = 'done'; }
    c.staff = {}; for (const k of roles) if (i % 2 || rnd() < 0.6) c.staff[k] = 1; if (i % 2) delete c.staff[roles[(i >> 1) % 7]];
    const a = play(c, true), b = play(c, false), at = 'day ' + i + ', ' + Object.keys(c.staff);
    assert.ok(a.off <= b.off && a.missed <= b.missed, at + ': lost ' + a.off + ' and ' + a.missed + ', at normal speed ' + b.off + ' and ' + b.missed); assert.equal(a.late, 0, at + ': it ran fast with somebody waiting for you');
    if (a.gk) assert.ok(a.dawn < sh.dawnS / 5, at + ': dawn took ' + a.dawn);
    now += a.real; was += b.real; lost += a.off; lost1 += b.off;
  }
  assert.ok(now < was * 0.6, 'the gates were open ' + (now / 100).toFixed(0) + ' s a day, of ' + (was / 100).toFixed(0)); assert.ok(lost <= lost1);
});

/* THE GROUPS A DECISION ADDS (a tester, 2026-12-24: half price for a charity at dawn, and one of its groups had given up before the gates opened) */
test('groups a decision adds come from the gates opening when it is made at dawn, from the tap by day, and nobody waits on a closed gate', () => {
  const sh = CONFIG.shift, r = sh.tick, adds = CONFIG.situations.list.flatMap(x => x.choices.map((ch, i) => [x.id, i, ch.fx.groups | 0])).filter(v => v[2]);
  assert.deepEqual(adds.map(v => v[0]).sort(), ['bus', 'charity', 'league']);
  for (const x of CONFIG.situations.list) for (const ch of x.choices) for (const k in ch.fx) assert.ok(['greens', 'cash', 'pat', 'groups', 'fee', 'reviews', 'tip', 'love', 'carts', 'baskets'].includes(k), k + ': does this one move a group?');
  for (const [id, i, n] of adds) for (const at of [30, 400, sh.dawnS * r - 1, sh.dawnS * r + 5, sh.dawnS * r + 900]) {
    const c = later(5, 12); if (id === 'league') c.tier = 'public'; c.staff = { clerk: 1, starter: 1 };
    /* a day whose own draw is this decision, so the filed log replays it too */
    let S = null, ctx = null; for (let seed = 1; seed < 4000; seed++) { c.seed = seed; c.sits = { seen: CONFIG.situations.list.filter(x => x.id !== id).map(x => [x.id, 12]) }; S = startShift(c, CONFIG, MAP); if (S.sit && S.sit.id === id) break; }
    assert.equal(S.sit && S.sit.id, id); ctx = makeCtx(c, CONFIG, MAP); const booked = S.groups.length, open = sh.dawnS * r;
    while (S.tick < at) step(S, ctx); command(S, 'choose', i); step(S, ctx); const more = S.groups.slice(booked); assert.equal(more.length, n);
    more.forEach((g, k) => assert.equal(g.arrive, Math.max(at, open) + (k + 1) * 20 * r, id + ' at ' + at));
    while (S.tick < open + 1) { step(S, ctx); for (const g of S.groups) assert.equal(g.wc, 0, id + ' at ' + at + ': somebody is waiting on a closed gate'); }
    while (S.phase !== 'after') step(S, ctx); assert.ok(!S.notes.some(v => v.why === 'counter' && v.id > booked), id + ' at ' + at + ': an extra group was never checked in'); command(S, 'end'); while (!S.done) step(S, ctx);
    const sum = endShift(S, ctx, c).result.checksum; for (const plain of [false, true]) assert.equal(replay(c, S.log, CONFIG, MAP, 0, plain).result.checksum, sum);
  }
});

test('the reveal: day one shows the basics, and each place shows when it is earned (the owner, 2026-12-01)', () => {
  const P = CONFIG.economy.places, at = (c) => startShift(c, CONFIG, MAP);
  const hidden = Object.keys(P).filter(id => P[id].reveal);
  assert.ok(hidden.length >= 8, 'most of the build is held back');
  const c = newCourse(CONFIG, MAP, 1), S = at(c), ctx = makeCtx(c, CONFIG, MAP);
  for (const id of hidden) assert.equal(shown(S, CONFIG, id), false, id + ' is hidden on day one');
  for (const id of hidden) assert.ok(!S.padList.some(p => p.id === id), id + ' has no pad on day one');
  assert.ok(!shopList(S, ctx).some(i => hidden.includes(i.pid)), 'nothing hidden is the goal line\'s next step');
  for (const o of MAP.obstacles) assert.equal(obShown(S, CONFIG, o), false, o.id + ' is hidden on day one');
  /* by day */
  for (const id of hidden.filter(id => P[id].reveal.day)) {
    const d = Object.assign({}, c, { shiftsFiled: P[id].reveal.day - 1 });
    assert.equal(shown(at(d), CONFIG, id), true, id + ' shows on day ' + P[id].reveal.day);
    assert.equal(shown(at(Object.assign({}, c, { shiftsFiled: P[id].reveal.day - 2 })), CONFIG, id), false);
  }
  assert.equal(obShown(at(Object.assign({}, c, { shiftsFiled: CONFIG.economy.obstacles.revealDay - 1 })), CONFIG, MAP.obstacles.find(o => !o.blocks)), true);
  /* by what is built: each shows once the one before it is done */
  for (const id of hidden.filter(id => P[id].reveal.built)) {
    const T = at(c), b = P[id].reveal.built;
    if (T.pads[b]) T.pads[b].st = 'done';
    assert.equal(shown(T, CONFIG, id), true, id + ' shows once ' + b + ' is built');
  }
  /* by levels bought, and by tier */
  const T = at(c); T.levels.shop = 1 + P.cart_barn.reveal.ups; assert.equal(shown(T, CONFIG, 'cart_barn'), true);
  for (const id of hidden.filter(id => P[id].reveal.tier)) { const U = at(c); U.tier = P[id].reveal.tier; assert.equal(shown(U, CONFIG, id), true, id + ' shows at ' + U.tier); }
  /* an old course never loses a place it already bought into */
  const old = Object.assign({}, c, { unlocks: Object.assign({}, c.unlocks, { snack_shack: 'done' }) });
  assert.equal(shown(at(old), CONFIG, 'snack_shack'), true);
});

test('the back nine and Semi-Private: Public, nine holes and the stars; members pay dues; eighteen in by close (the owner, 2026-12-01)', () => {
  const T = CONFIG.economy.tiers, M = CONFIG.members;
  assert.deepEqual(['muni', 'public', 'semi'].map(id => tierRank(CONFIG, id)), [0, 1, 2]);
  /* a Public course with nine holes */
  const pub = newCourse(CONFIG, MAP, 3);
  pub.tier = 'public'; pub.shiftsFiled = 70; pub.cash = 99999; pub.stars = T.semi.stars - 0.2;
  for (const h of pub.holes) if (h.ord <= 9) { h.open = true; pub.unlocks['hole_' + h.ord] = 'done'; }
  pub.cleared = MAP.obstacles.map(o => o.id);
  let S = startShift(pub, CONFIG, MAP), ctx = makeCtx(pub, CONFIG, MAP);
  assert.equal(shown(S, CONFIG, 'hole_10'), false, 'the back nine is hidden before Semi-Private');
  assert.equal(placeCard(S, ctx, 'hole_10').st, 'locked');
  assert.ok(placeCard(S, ctx, 'bev_cart').st !== 'locked', 'the beverage cart is open at Public');
  let it = placeCard(S, ctx, 'clubhouse').items.find(i => i.kind === 'tier');
  assert.equal(it.id, 'semi'); assert.equal(it.locked, true, 'short of the stars');
  pub.stars = T.semi.stars; S = startShift(pub, CONFIG, MAP);
  it = placeCard(S, ctx, 'clubhouse').items.find(i => i.kind === 'tier');
  assert.equal(it.can, true); assert.equal(it.cost, T.semi.cost);
  /* step up: Semi-Private from tomorrow, and the first members */
  const at = MAP.places.clubhouse; S.player.x = at.x; S.player.y = at.y;
  command(S, 'buy', 'tier', 'semi'); step(S, ctx);
  assert.equal(S.tier, 'semi');
  while (!S.done) { if (S.phase === 'after') command(S, 'end'); step(S, ctx); }
  let c = endShift(S, ctx, pub).course;
  assert.equal(c.tier, 'semi'); assert.equal(c.members, M.start);
  /* the next morning: dues paid, the back nine shows, the beverage cart is still open */
  S = startShift(c, CONFIG, MAP); ctx = makeCtx(c, CONFIG, MAP);
  assert.equal(S.tally.dues, M.start * M.dues); assert.equal(S.cash, c.cash + M.start * M.dues);
  assert.equal(shown(S, CONFIG, 'hole_10'), true); assert.equal(shown(S, CONFIG, 'hole_11'), false);
  assert.equal(placeCard(S, ctx, 'hole_10').st, 'open');
  assert.ok(placeCard(S, ctx, 'bev_cart').st !== 'locked', 'a Public place stays open at Semi-Private');
  /* all eighteen open: groups play 18 or one nine, from the 1st tee or the 10th, and pay for what they play */
  const full = JSON.parse(JSON.stringify(c));
  for (const h of full.holes) { h.open = true; full.unlocks['hole_' + h.ord] = 'done'; }
  full.stars = 4.2; full.members = 40;
  const p = play(full);
  assert.deepEqual(p.ctx.route.starts, [0, p.ctx.route.plan.indexOf(10)]);
  assert.equal(p.S.tee2, 10); assert.equal(ring2(p.S, MAP), MAP.teeRing10, 'its ring is beside tee 10');
  const ns = p.S.groups.map(g => g.n);
  assert.ok(ns.includes(18) && ns.includes(9), 'some play 18, some a nine');
  for (const g of p.S.groups) if (g.tot) assert.equal(g.scores.length, g.n, 'a group plays the holes it booked');
  { let low = 0; for (const g of p.S.groups) if (g.tot && g.n === 18) for (const t of g.tot) if (!low || t < low) low = t;
    assert.equal(p.end.result.low, low, 'the lowest round is a full round: a nine is no course record'); }
  { const T = JSON.parse(JSON.stringify(full)); T.tourney = { next: T.shiftsFiled + 1, n: 0, last: 0 };
    const S2 = startShift(T, CONFIG, MAP); assert.equal(S2.event, 'tourney'); assert.ok(S2.groups.every(g => !g.n), 'a tournament plays the whole course'); }
  for (const g of p.S.groups.filter(g => g.n === 9 && g.tot)) assert.ok(g.s === 0 ? g.scores.length === 9 : p.ctx.route.plan[g.s] === 10);
  assert.equal(p.end.result.cutOff, 0, 'eighteen holes are in by close'); assert.equal(p.end.result.stuck, 0);
  assert.equal(p.end.result.dues, 40 * M.dues);
  /* members: a good day wins them, a bad one loses them, never past the cap */
  const today = (S0, v) => { for (let i = 0; i < 6; i++) S0.reviews.push(v); };
  const run = (course, v) => { const c2 = JSON.parse(JSON.stringify(course)), S2 = startShift(c2, CONFIG, MAP), x = makeCtx(c2, CONFIG, MAP); command(S2, 'end'); S2.phase = 'after'; today(S2, v); S2.stars = 4.5; return endShift(S2, x, c2).course.members; };
  assert.equal(run(full, 5), 40 + Math.round(M.join * 1.5));
  assert.equal(run(full, 1), 40 - M.leave);
  assert.equal(run(Object.assign(JSON.parse(JSON.stringify(full)), { members: M.perHole * 18 }), 5), M.perHole * 18);
  /* replayed on the server, the same */
  const again = replay(full, JSON.parse(JSON.stringify(p.S.log)), CONFIG, MAP);
  assert.ok(again); assert.equal(again.result.checksum, p.end.result.checksum);
});

test('Food and Practice: one place each, built a step at a time, and every step does its job (the owner, 2026-12-22)', () => {
  const E = CONFIG.economy, food = E.places.food.steps, prac = E.places.practice.steps;
  for (const map of [MAP, MAP.lands.links]) { for (const id of food.concat(prac, E.places.grounds.steps)) assert.ok(E.pads[id] && map.pads[id], id + ' has somewhere to stand'); for (const pid of ['food', 'practice', 'grounds']) assert.ok(map.places[pid]);
    for (const id of ['snack_shack', 'bar', 'halfway', 'putting_green', 'driving_range', 'short_game', 'ropes', 'tv_tower', 'hospitality', 'grandstands']) assert.ok(!map.places[id] && !E.places[id] && !E.upgrades[id], id + ' has no pad and no ladder of its own'); }
  /* the card offers one building at a time, in order, and says what a later one waits for */
  const c = newCourse(CONFIG, MAP, 4); c.cash = 99999; c.shiftsFiled = 30; c.stars = 3.8; c.unlocks.cart_barn = 'done'; c.unlocks.putting_green = 'done';
  let S = startShift(c, CONFIG, MAP), ctx = makeCtx(c, CONFIG, MAP); const card = pid => placeCard(S, ctx, pid).items.filter(i => i.kind === 'build');
  assert.deepEqual(card('food').map(i => [i.id, i.step, i.of, i.can]), [['snack_shack', 1, 3, true]]); assert.deepEqual(card('practice').map(i => i.id), ['driving_range']);
  /* bought on the pad, up before the day is out, and what grew where it stands is cleared by building it */
  const go = (pid, id) => { S.player.x = MAP.places[pid].x; S.player.y = MAP.places[pid].y; const cash = S.cash; command(S, 'buy', 'build', id); step(S, ctx); assert.equal(S.cash, cash - E.pads[id].cost); assert.equal(placeCard(S, ctx, pid).rising, id); assert.equal(card(pid).length, 0, 'one at a time'); for (let i = 0; i < 600 && S.pads[id].st !== 'done'; i++) step(S, ctx); assert.equal(S.pads[id].st, 'done'); };
  assert.ok(!jobOpen(S, CONFIG, 'cook') && !jobOpen(S, CONFIG, 'range_hand'), 'no kitchen, no cook'); assert.ok(!obShown(S, CONFIG, MAP.obstacles.find(o => o.blocks === 'driving_range')));
  go('food', 'snack_shack'); go('practice', 'driving_range'); assert.ok(jobOpen(S, CONFIG, 'cook') && jobOpen(S, CONFIG, 'range_hand') && jobOpen(S, CONFIG, 'pro')); assert.ok(S.cleared.includes('or1'));
  assert.deepEqual(card('food').map(i => [i.id, i.can, i.locked, i.need]), [['bar', false, true, 'Go Public first']]);
  { const cash = S.cash; command(S, 'buy', 'build', 'bar'); step(S, ctx); assert.equal(S.cash, cash, 'and cannot be bought before its chapter'); }
  const semi = clone(c); semi.tier = 'semi'; for (const h of semi.holes) if (h.ord <= 9) { h.open = true; semi.unlocks['hole_' + h.ord] = 'done'; } for (const id of ['snack_shack', 'bar', 'driving_range']) semi.unlocks[id] = 'done';
  S = startShift(semi, CONFIG, MAP); ctx = makeCtx(semi, CONFIG, MAP); assert.equal(card('food')[0].need, 'Open all 18 holes first', 'the Halfway House feeds the back nine, so it waits for it');
  /* what each brings: dollars by the chapter and the hire, a better day for the fed, quicker holes for the warm */
  const all = clone(semi); for (const h of all.holes) { h.open = true; all.unlocks['hole_' + h.ord] = 'done'; } for (const id of food.concat(prac)) all.unlocks[id] = 'done';
  const at = (k, e) => { const q = clone(k); if (e) e(q); return startShift(q, CONFIG, MAP); }, F = at(all), fee = E.tiers.semi.fee;
  assert.ok(Math.abs(F.fx.bar - E.food.bar * fee) < 1e-9 && Math.abs(F.fx.halfway - E.food.halfway * fee) < 1e-9); assert.equal(F.fx.bar, eachSpends(F, CONFIG, 'bar')); assert.ok(Math.abs(F.fx.fed - 3 * E.food.fed) < 1e-9);
  assert.ok(Math.abs(at(all, q => { q.staff.cook = 3; }).fx.bar - F.fx.bar * E.training.sells[2]) < 1e-9, 'a better cook sells more everywhere');
  assert.ok(Math.abs(F.fx.teeGap - CONFIG.shift.teeGapS * (1 - 3 * E.practice.quick)) < 1e-9); assert.ok(F.sheet.cap > at(all, q => { for (const id of prac) delete q.unlocks[id]; }).sheet.cap, 'and that opens tee times');
  /* a day: the bar takes from every finished group, the Halfway House from each one served at its window (halfway.test.mjs); it replays */
  all.shiftsFiled = 90; const p = play(all), T = CONFIG.golfers.types;
  const ex = p.S.groups.filter(g => g.tot).reduce((n, g) => n + Math.round(g.size * p.S.fx.bar * T[g.type].spend) + (g.wh > 0 && !g.mh ? Math.round(g.size * p.S.fx.halfway * T[g.type].spend) : 0), 0);
  assert.ok(ex > 0 && p.end.result.extras >= ex, p.end.result.extras + ' of at least ' + ex); assert.equal(replay(all, clone(p.S.log), CONFIG, MAP).result.checksum, p.end.result.checksum);
});
test('more to build: Irrigation, the Maintenance Barn and the Events Pavilion, each shown in its time, and each one does its job (the owner, 2026-12-01)', () => {
  const E = CONFIG.economy, Lt = E.late, U = E.upgrades, ids = ['irrigation', 'fleet', 'pavilion'];
  for (const id of ids) { assert.ok(E.pads[id] && E.places[id] && U[id] && MAP.places[id] && MAP.pads[id] && MAP.late[id], id + ' is complete'); }
  const c = unstaffed(CONFIG, MAP, 4); c.tier = 'public'; c.shiftsFiled = 70; c.cash = 99999; c.stars = 3.8;
  for (const h of c.holes) if (h.ord <= 9) { h.open = true; c.unlocks['hole_' + h.ord] = 'done'; }
  for (const id of ['cart_barn', 'bev_cart']) c.unlocks[id] = 'done';
  assert.deepEqual(ids.map(id => shown(startShift(c, CONFIG, MAP), CONFIG, id)), [true, false, false]);
  const all = clone(c); for (const id of ids) all.unlocks[id] = 'done'; all.tier = 'semi'; all.members = 20;
  for (const h of all.holes) { h.open = true; all.unlocks['hole_' + h.ord] = 'done'; }
  all.shiftsFiled = Lt.every - 1;            // tomorrow is an event day
  const S = startShift(all, CONFIG, MAP);
  assert.ok(Math.abs(S.fx.soft - (1 - Lt.soft)) < 1e-9); assert.equal(S.fx.gkGreens, E.training.greens[0] + Lt.greens); assert.equal(S.fx.mend, E.turf.mend + Lt.mend);
  assert.equal(S.tally.events, Lt.pay, 'the pavilion pays on its day'); assert.equal(S.cash, all.cash + 20 * CONFIG.members.dues + Lt.pay);
  all.shiftsFiled = Lt.every; assert.equal(startShift(all, CONFIG, MAP).tally.events, 0, 'and not the day after');
  const up = clone(all); up.levels = { irrigation: 2 }; assert.ok(Math.abs(startShift(up, CONFIG, MAP).fx.soft - (1 - Lt.soft - U.irrigation.soft)) < 1e-9);
  /* irrigation: greens wear less overnight */
  const dry = clone(all); delete dry.unlocks.irrigation;
  const night = k => { const N = startShift(k, CONFIG, MAP); N.greens[1] = 80; return 80 - endShift(N, makeCtx(k, CONFIG, MAP), k).course.holes[0].green; };
  assert.ok(night(all) < night(dry) && night(dry) === CONFIG.stars.greenDecay, 'irrigated greens keep more overnight');
});

test('a hole has three big steps: longer, harder, and a green that never goes bad (the owner, 2026-12-22)', () => {
  const E = CONFIG.economy, H = E.holeSteps, c = newCourse(CONFIG, MAP, 21); c.shiftsFiled = 40; c.staff = { clerk: 2, starter: 2 };
  const at = l => { const k = clone(c); if (l > 1) for (let i = 1; i <= 6; i++) k.levels['hole_' + i] = l; return k; }, S = [1, 2, 3, 4].map(l => startShift(at(l), CONFIG, MAP)), X = [1, 2, 3, 4].map(l => makeCtx(at(l), CONFIG, MAP));
  const warm = q => (q.pg >= E.practiceMinCondition ? q.fx.practice : 0), fee = S.map((q, i) => feeOf(q, X[i]) - warm(q));
  for (let i = 1; i < 4; i++) assert.ok(Math.abs(fee[i] / fee[0] - (1 + i * E.upgrades.hole_1.fee)) < 1e-9, 'each step earns the hole that much more');
  assert.equal(S[0].slow[1] | 0, 0); assert.equal(S[1].slow[1], H.slow, 'new tees: it plays longer');
  /* the sand is in play from the second step, exactly where the renderer draws it, and it costs strokes */
  assert.equal(X[1].geoms[2].hazards.length, X[0].geoms[2].hazards.length); assert.equal(X[2].geoms[2].hazards.length, X[0].geoms[2].hazards.length + trapsOf(MAP.holes[1].line, MAP).length);
  const strokes = l => playRounds(7, [1, 2, 3, 4, 5, 6].map(o => X[l - 1].geoms[o]), 'average', CONFIG, 3000).average;
  assert.ok(strokes(3) > strokes(1) + 0.1, 'a harder course: ' + strokes(3) + ' a round against ' + strokes(1)); assert.equal(S[2].fx.sand, 1); assert.equal(S[1].fx.sand, 0);
  /* a tour green has a floor: a crowd, a burst sprinkler and a night cannot take it under */
  const p = play(at(4), CONFIG, () => {}); for (const o of p.S.open) assert.ok(p.S.greens[o] >= H.floor); for (const h of p.end.course.holes) if (h.open) assert.ok(h.green >= H.floor, 'green ' + h.ord + ' at ' + h.green);
  const w = play(at(3), CONFIG, () => {}); assert.ok(w.end.course.holes[0].green < H.floor);
  /* design points: a hole built up in full has as many as ten levels used to give */
  assert.equal(designBudget(S[3], CONFIG, 1), CONFIG.design.points + 9);
});

test('milestones: each pays once, the night it is reached; a course from before them is paid nothing for what it had (the owner, 2026-12-01)', () => {
  const M = CONFIG.milestones;
  assert.equal(new Set(M.list.map(m => m.id)).size, M.list.length);
  for (const m of M.list) assert.ok(m.reward > 0 && m.name && ['holes', 'tier', 'stars', 'members', 'regulars', 'staff', 'built', 'level'].includes(m.kind), m.id);
  const c = newCourse(CONFIG, MAP, 6);
  assert.deepEqual(c.miles, []); assert.deepEqual(milestonesOf(c, CONFIG), [], 'a new course has reached none');
  /* a course that opens hole 9 tonight: All nine holes pays, once */
  for (const h of c.holes) if (h.ord <= 8) { h.open = true; c.unlocks['hole_' + h.ord] = 'done'; }
  c.unlocks.hole_9 = 'clearing'; c.cleared = MAP.obstacles.map(o => o.id); c.shiftsFiled = 30;
  const S = startShift(c, CONFIG, MAP), ctx = makeCtx(c, CONFIG, MAP);
  S.pads.hole_9.st = 'done'; command(S, 'end'); S.phase = 'after';
  const e = endShift(S, ctx, c), nine = M.list.find(m => m.id === 'holes9');
  assert.deepEqual(e.result.miles, ['holes9']); assert.equal(e.result.milesPay, nine.reward);
  assert.equal(e.course.cash, S.cash + nine.reward); assert.ok(e.course.miles.includes('holes9'));
  const S2 = startShift(e.course, CONFIG, MAP); command(S2, 'end'); S2.phase = 'after';
  const e2 = endShift(S2, makeCtx(e.course, CONFIG, MAP), e.course);
  assert.deepEqual(e2.result.miles, [], 'it pays once'); assert.equal(e2.course.cash, S2.cash);
  /* a course saved before milestones: what it had pays nothing, on the page (migrateCourse) and in the sim */
  const old = clone(e.course); delete old.miles;
  const S3 = startShift(old, CONFIG, MAP); command(S3, 'end'); S3.phase = 'after';
  assert.deepEqual(endShift(S3, makeCtx(old, CONFIG, MAP), old).result.miles, []);
  const mig = clone(old); migrateCourse(mig, CONFIG, MAP); assert.ok(mig.miles.includes('holes9'));
  /* progress reads: stars to the hundredth, a chapter as reached or not */
  assert.deepEqual(milestoneOf(M.list.find(m => m.id === 'stars4'), { stars: 3.876 }, CONFIG), { v: 3.87, goal: 4, done: false });
  assert.equal(milestoneOf(M.list.find(m => m.id === 'public'), { tier: 'semi' }, CONFIG).done, true, 'Semi-Private is past Public');
  /* a real day, replayed on the server, the same */
  const p = play(e.course);
  assert.equal(replay(e.course, clone(p.S.log), CONFIG, MAP).result.checksum, p.end.result.checksum);
});

test('the last chapters: Country Club needs all eighteen, Tour Stop its stars; members pay more; a Tour Stop tournament brings a crowd', () => {
  const T = CONFIG.economy.tiers, M = CONFIG.members;
  assert.deepEqual(['semi', 'club', 'tour'].map(id => tierRank(CONFIG, id)), [2, 3, 4]);
  assert.ok(rivalAt(CONFIG, 400, 'semi') > CONFIG.rival.cap.muni, 'the rival has a cap of its own at Semi-Private, not the Muni one');
  const c = newCourse(CONFIG, MAP, 12);
  c.tier = 'semi'; c.shiftsFiled = 150; c.cash = 999999; c.members = 60; c.stars = T.club.stars;
  for (const h of c.holes) if (h.ord <= 17) { h.open = true; c.unlocks['hole_' + h.ord] = 'done'; }
  for (const id of ['cart_barn', 'putting_green', 'snack_shack', 'driving_range', 'bev_cart']) c.unlocks[id] = 'done';
  let S = startShift(c, CONFIG, MAP), ctx = makeCtx(c, CONFIG, MAP);
  let it = placeCard(S, ctx, 'clubhouse').items.find(i => i.kind === 'tier');
  assert.equal(it.id, 'club'); assert.equal(it.locked, true, 'seventeen holes are not enough');
  c.holes[17].open = true; c.unlocks.hole_18 = 'done';
  S = startShift(c, CONFIG, MAP); ctx = makeCtx(c, CONFIG, MAP);
  it = placeCard(S, ctx, 'clubhouse').items.find(i => i.kind === 'tier'); assert.equal(it.can, true);
  const at = MAP.places.clubhouse; S.player.x = at.x; S.player.y = at.y;
  command(S, 'buy', 'tier', 'club'); step(S, ctx); assert.equal(S.tier, 'club');
  command(S, 'end'); while (!S.done) { if (S.phase !== 'after') S.phase = 'after'; step(S, ctx); }
  const club = endShift(S, ctx, c).course;
  assert.equal(club.tier, 'club'); assert.ok(club.miles.includes('club'));
  /* the morning after: club dues; Public and Semi-Private places stay open */
  S = startShift(club, CONFIG, MAP); ctx = makeCtx(club, CONFIG, MAP);
  assert.equal(S.tally.dues, club.members * M.byTier.club.dues);
  assert.ok(placeCard(S, ctx, 'bev_cart').st !== 'locked' && placeCard(S, ctx, 'hole_10').st !== 'locked');
  assert.equal(membersOf(CONFIG, 'club').perHole * 18 > M.perHole * 18, true, 'more members fit');
  /* a Tour Stop's tournament day: the crowd pays at the gates; any other day, nothing */
  const tour = clone(club); tour.tier = 'tour'; tour.tourney = { next: tour.shiftsFiled + 1, n: 1, last: tour.shiftsFiled - 6 };
  const D = startShift(tour, CONFIG, MAP); assert.equal(D.event, 'tourney'); assert.equal(D.tally.gate, Math.round(D.usual * T.tour.gate)); assert.ok(D.tally.gate > 0);
  assert.equal(D.tally.dues, tour.members * M.byTier.tour.dues);
  const plain = clone(tour); plain.tourney = { next: 0, n: 1, last: 0 }; assert.equal(startShift(plain, CONFIG, MAP).tally.gate, 0);
  const p = play(tour); assert.equal(replay(tour, clone(p.S.log), CONFIG, MAP).result.checksum, p.end.result.checksum);
});

test('skills with depth: every job turns its holder\'s skills into something the course feels (the owner, 2026-12-05)', () => {
  const R = CONFIG.recruit, who = v => Object.assign({ name: 'Al B.', look: 3, hus: 3, foc: 3, cha: 3, gro: 3, hcp: 12, pot: 8, fee: 0, up: '', down: '' }, v);
  /* every job has rows, each names a real skill, and a plain 3 brings nothing */
  for (const role in CONFIG.economy.staff) { assert.ok(Array.isArray(R.perks[role]), role);
    for (const [k, stat, per] of R.perks[role]) assert.ok((k === 'golf' || R.skills[k]) && typeof stat === 'string' && per > 0, role + ' ' + stat);
    assert.deepEqual(perksOf(who({}), CONFIG, role), []); }
  /* a point above 3 pays in full; a point below costs `under` of it */
  const up = perksOf(who({ cha: 5 }), CONFIG, 'clerk'), down = perksOf(who({ cha: 1 }), CONFIG, 'clerk');
  const tip = l => l.find(x => x.stat === 'tip').v, row = R.perks.clerk.find(x => x[1] === 'tip')[2];
  assert.ok(Math.abs(tip(up) - 2 * row) < 1e-9); assert.ok(Math.abs(tip(down) + 2 * row * R.under) < 1e-9);
  /* the course feels it: a charming clerk, a keen greenskeeper, a scratch starter */
  const base = newCourse(CONFIG, MAP, 4); base.staff = { clerk: 1, greenskeeper: 1, starter: 1 };
  const plain = clone(base); plain.crew = { clerk: who({}), greenskeeper: who({}), starter: who({}) };
  const good = clone(base); good.crew = { clerk: who({ cha: 5, hcp: 2 }), greenskeeper: who({ gro: 5, foc: 5 }), starter: who({ cha: 5, hcp: 0 }) };
  const A = startShift(plain, CONFIG, MAP).fx, B = startShift(good, CONFIG, MAP).fx;
  for (const k of ['tipMax', 'patCounter', 'patTee', 'feeAll', 'gkCut', 'gkGreens', 'love']) assert.ok(B[k] > A[k], k + ' rises');
  for (const k of ['soft', 'swift']) assert.ok(B[k] < A[k], k + ' falls');
  assert.ok(teamOf(startShift(good, CONFIG, MAP), CONFIG).some(t => t.stat === 'love' && t.v > 0), 'a charming crew warms the regulars');
  /* hiring changes it at once, and the server replays the same day */
  const c = newCourse(CONFIG, MAP, 4); c.cash = 5000; c.pools = { clerk: { m: 'paper', c: [who({ name: 'Bev C.', cha: 5, fee: 10 })] } };
  const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP), at = MAP.places.shop; S.player.x = at.x; S.player.y = at.y;
  const before = S.fx.tipMax; command(S, 'buy', 'cand', 'clerk:0'); step(S, ctx);
  assert.ok(S.crew.clerk && S.fx.tipMax > before, 'tips rise the moment she is hired');
  /* a pad never reads $0 because somebody works there: moving them or letting them go is not a price */
  { const st = startShift(plain, CONFIG, MAP); for (const pid of ['shop', 'starter', 'shed']) { const pad = st.padList.find(x => x.place === pid); assert.ok(pad && pad.cost > 0, pid + ' pad shows a real price, not ' + pad.cost); } }
});

test('the big stage: Tour grade upgrades from Country Club, and a Championship that costs more each time (the owner, 2026-12-04)', () => {
  const U = CONFIG.economy.upgrades, C = CONFIG.championship, at = MAP.places.clubhouse, grade = ['lounge', 'caddies', 'first_tee'];
  const c = newCourse(CONFIG, MAP, 12);
  c.tier = 'semi'; c.shiftsFiled = 200; c.cash = 9999999; c.stars = 4.7;
  for (const h of c.holes) { h.open = true; c.unlocks['hole_' + h.ord] = 'done'; }
  const cards = (S, ctx) => ['clubhouse', 'shop', 'starter'].flatMap(pid => placeCard(S, ctx, pid).items);
  /* Tour grade: hidden before its chapter, then dear, capped at its own top, and it does its job */
  let S = startShift(c, CONFIG, MAP), ctx = makeCtx(c, CONFIG, MAP);
  assert.ok(!cards(S, ctx).some(i => grade.includes(i.id)), 'not at Semi-Private');
  assert.ok(!cards(S, ctx).some(i => i.kind === 'champ'), 'no Championship before the Tour Stop');
  const club = clone(c); club.tier = 'club';
  S = startShift(club, CONFIG, MAP); ctx = makeCtx(club, CONFIG, MAP);
  for (const id of grade) { const it = cards(S, ctx).find(i => i.id === id); assert.ok(it && it.kind === 'up' && it.max === U[id].max && it.cost === U[id].cost, id); }
  const top = clone(club); for (const id of grade) top.levels[id] = 99;
  const Z = startShift(top, CONFIG, MAP), zc = makeCtx(top, CONFIG, MAP);
  assert.equal(seatsOf(Z, CONFIG), seatsOf(S, CONFIG) + 5 * U.lounge.seats); assert.equal(duesOf(Z, CONFIG), duesOf(S, CONFIG) + 5 * U.lounge.dues);
  assert.equal(S.fx.caddies, 0); assert.equal(Z.fx.caddies, 5 * U.caddies.each); assert.ok(Math.abs(Z.fx.field - (1 + 5 * U.first_tee.field)) < 1e-9);
  /* the Lounge wins members the moment it is bought; they pay from tomorrow */
  { const k = clone(club); k.members = 40; const L = startShift(k, CONFIG, MAP), lx = makeCtx(k, CONFIG, MAP); L.player.x = at.x; L.player.y = at.y; command(L, 'buy', 'up', 'lounge'); step(L, lx); assert.equal(L.members, 40 + U.lounge.seats); assert.equal(L.tally.dues, 40 * CONFIG.members.byTier.club.dues); }
  /* a caddie carries for a group: no cart, as quick as one, and the tip is doubled */
  { const k = clone(club); k.levels.caddies = 6; k.staff = { clerk: 2, starter: 2 }; const p = play(k, CONFIG, () => {}); assert.ok(p.end.result.led > 0 && p.end.result.led <= p.end.result.rounds); assert.equal(p.S.cadOut, 0, 'every caddie came back');
    const one = play(k, CONFIG, q => { assert.ok(q.cadOut <= q.fx.caddies); for (const g of q.groups) assert.ok(!(g.cad && g.cart)); }); assert.equal(one.end.result.checksum, p.end.result.checksum); }
  assert.ok(cards(Z, zc).filter(i => grade.includes(i.id)).every(i => i.done), 'each stops at its own top');
  /* the Championship: booked at the Clubhouse for tomorrow, a bigger day than a tournament, dearer the next time */
  const bare = clone(top); bare.tier = 'tour';
  const item = () => placeCard(S, ctx, 'clubhouse').items.find(i => i.kind === 'champ');
  /* the tour wants the grounds first (the owner, 2026-12-10): locked, it names what is missing, and the money stays */
  S = startShift(bare, CONFIG, MAP); ctx = makeCtx(bare, CONFIG, MAP); S.player.x = at.x; S.player.y = at.y;
  assert.ok(item().locked && !item().can); assert.deepEqual(item().needs, C.needs);
  { const cash0 = S.cash; command(S, 'buy', 'champ', 'host'); step(S, ctx); assert.equal(S.cash, cash0); assert.ok(!item().done, 'not booked without the grounds'); }
  const three = clone(bare); for (const id of C.needs.slice(1)) three.unlocks[id] = 'done';
  S = startShift(three, CONFIG, MAP); ctx = makeCtx(three, CONFIG, MAP); S.player.x = at.x; S.player.y = at.y;
  assert.ok(item().locked); assert.deepEqual(item().needs, [C.needs[0]]);
  const tour = clone(bare); for (const id of C.needs) tour.unlocks[id] = 'done';
  S = startShift(tour, CONFIG, MAP); ctx = makeCtx(tour, CONFIG, MAP); S.player.x = at.x; S.player.y = at.y;
  assert.ok(item().can && item().cost === champCost(CONFIG, 0, usualNext(S, CONFIG)) && item().choice); assert.equal(item().needs.length, 0);
  assert.ok(item().pays.gate >= Math.round(usualNext(S, CONFIG) * C.gate * (1 + C.crowd * C.needs.length)));
  const cash = S.cash, price = item().cost; command(S, 'buy', 'champ', 'host'); step(S, ctx);
  assert.equal(S.cash, cash - price); assert.ok(item().done);
  assert.ok(!placeCard(S, ctx, 'clubhouse').items.some(i => i.kind === 'tourney'), 'only the one that is booked is on the card');
  command(S, 'end'); while (!S.done) { if (S.phase !== 'after') S.phase = 'after'; step(S, ctx); }
  const eve = endShift(S, ctx, tour).course;
  assert.equal(eve.tourney.big, eve.shiftsFiled + 1);
  const p = play(clone(eve)), r = p.end.result;
  assert.ok(p.S.champ && p.S.event === 'tourney'); assert.equal(p.S.tally.gate, tourneyPay(p.S, CONFIG, true, p.S.usual).gate); assert.ok(p.S.tally.gate > p.S.usual * C.gate, 'a full house pays more than the bare gate');
  assert.equal(r.tourney.name, C.name); assert.equal(r.tourney.champ.n, 1);
  assert.equal(r.tourney.champ.great, r.tourney.champ.avg >= C.great);
  assert.equal(p.end.course.records.champs, r.tourney.champ.great ? 1 : 0);
  assert.equal(replay(clone(eve), clone(p.S.log), CONFIG, MAP).result.checksum, r.checksum, 'the server agrees');
  const after = p.end.course; assert.equal(after.tourney.bn, 1); assert.equal(after.tourney.bl, after.shiftsFiled);
  S = startShift(after, CONFIG, MAP); ctx = makeCtx(after, CONFIG, MAP);
  const again = item(); assert.ok(again.locked && again.wait === C.every - 2 && again.cost === champCost(CONFIG, 1, usualNext(S, CONFIG)) && champCost(CONFIG, 1, 1e5) > champCost(CONFIG, 0, 1e5)); assert.equal(champCost(CONFIG, C.most + 5, 1e5), champCost(CONFIG, C.most, 1e5), 'the purse stops growing');
  /* a save from before the Championship still loads */
  const old = clone(tour); old.tourney = { next: 0, n: 2, last: 0 }; assert.equal(startShift(old, CONFIG, MAP).champ, false);
});

test('the tee sheet is tee times: no two closer than the tee can send them, a full sheet turns bookings away, and a kept-up tee never backs up (the owner, 2026-12-11)', () => {
  const sh = CONFIG.shift, P = CONFIG.price;
  /* a young course: every booking fits, each in a slot of its own */
  const young = unstaffed(CONFIG, MAP, 21); young.shiftsFiled = 2;
  let S = startShift(young, CONFIG, MAP);
  const gapT = S.fx.teeGap * sh.tick, times = q => q.groups.filter(g => g.st === 'sched').map(g => g.arrive).sort((a, b) => a - b);
  assert.ok(S.sheet.slot >= gapT * sh.sheetSlack - 1 && S.sheet.cap > S.groups.length); assert.equal(S.full, 0);
  assert.equal(new Set(S.groups.map(g => g.slot)).size, S.groups.length, 'a slot each');
  for (let t = times(S), i = 1; i < t.length; i++) assert.ok(t[i] - t[i - 1] >= gapT, 'tee times are at least the tee gap apart');
  /* a cheap fee fills free slots, and the usual bookings keep their times */
  const cheap = clone(young); cheap.price = -P.std;
  const C = startShift(cheap, CONFIG, MAP);
  assert.ok(C.groups.length > S.groups.length && C.groups.length <= C.sheet.cap);
  for (let i = 0; i < S.groups.length; i++) assert.equal(C.groups[i].arrive, S.groups[i].arrive);
  for (let t = times(C), i = 1; i < t.length; i++) assert.ok(t[i] - t[i - 1] >= gapT * 0.9);
  /* a busy course: more want a time than there are slots. The sheet is full and the rest never come. */
  const busy = clone(young); busy.stars = 5; busy.shiftsFiled = 40; busy.levels.parking = 10;
  const B = startShift(busy, CONFIG, MAP);
  assert.equal(B.groups.length, B.sheet.cap); assert.ok(B.full > 0, 'some were turned away');
  for (let t = times(B), i = 1; i < t.length; i++) assert.ok(t[i] - t[i - 1] >= gapT);
  /* a dear fee thins the turned away before anyone with a time */
  const dear = clone(busy); dear.price = 1;
  const D = startShift(dear, CONFIG, MAP), cut = Math.round((B.groups.length + B.full) * (1 - P.steps[P.std + 1].book));
  assert.equal(D.full, Math.max(0, B.full - cut)); assert.equal(D.groups.filter(g => g.st === 'gone').length, Math.max(0, cut - B.full));
  /* a second starting tee doubles the slots */
  const pub = clone(busy); pub.tier = 'public'; for (const h of pub.holes) if (h.ord <= 9) { h.open = true; pub.unlocks['hole_' + h.ord] = 'done'; }
  const U = startShift(pub, CONFIG, MAP);
  assert.equal(U.starts, 2); assert.ok(U.sheet.cap >= B.sheet.cap * 2 - 1);
  /* run by the bot with a starter, a full sheet never queues on tee 1 and nobody walks off it */
  const run = clone(busy); run.staff.starter = 1; run.staff.clerk = 1; run.staff.attendant = 1; run.cash = 0;
  let maxQ = 0;
  const p = play(run, CONFIG, (S2, ctx) => { makeBotOnce(S2, ctx); let q = 0; for (const g of S2.groups) if (g.st === 'teeWait' && g.hi === 0) q++; if (q > maxQ) maxQ = q; });
  assert.ok(maxQ <= 2, 'the most groups waiting on tee 1 at once: ' + maxQ);
  assert.ok(p.S.tally.walkOffs <= 1, 'walk offs on a full day: ' + p.S.tally.walkOffs);
});

test('the tournament grounds: four builds for a Tour Stop, each bought on its pad, built in the day, and each adds to a tournament day\'s gate (the owner, 2026-12-10)', () => {
  const E = CONFIG.economy, C = CONFIG.championship;
  assert.equal(C.needs.length, 4);
  assert.deepEqual(E.places.grounds.steps.slice().sort(), C.needs.slice().sort(), 'one place builds all four');
  for (const map of [MAP, MAP.lands.links]) for (const id of C.needs) assert.ok(E.pads[id] && E.pads[id].kind === 'unlock' && map.places.grounds && map.pads[id] && map.late[id], id + ' is complete');
  const c = newCourse(CONFIG, MAP, 12);
  c.tier = 'club'; c.shiftsFiled = 200; c.cash = 9999999; c.stars = 4.7;
  for (const h of c.holes) { h.open = true; c.unlocks['hole_' + h.ord] = 'done'; }
  let S = startShift(c, CONFIG, MAP), ctx = makeCtx(c, CONFIG, MAP);
  assert.ok(!shown(S, CONFIG, 'grounds'), 'not on the map before the Tour Stop');
  const tour = clone(c); tour.tier = 'tour';
  S = startShift(tour, CONFIG, MAP); ctx = makeCtx(tour, CONFIG, MAP);
  assert.ok(shown(S, CONFIG, 'grounds'));
  /* bought standing on the pad, paid for, and up before the day is out */
  for (const id of E.places.grounds.steps) {
    const at = MAP.places.grounds, cash = S.cash; S.player.x = at.x; S.player.y = at.y;
    command(S, 'buy', 'build', id); step(S, ctx);
    assert.equal(S.cash, cash - E.pads[id].cost, id + ' is paid for'); assert.equal(S.pads[id].st, 'building');
    for (let i = 0; i < 600 && S.pads[id].st !== 'done'; i++) step(S, ctx);
  }
  for (let i = 0; i < 60 * 60 && C.needs.some(id => S.pads[id].st !== 'done'); i++) step(S, ctx);
  assert.ok(C.needs.every(id => S.pads[id].st === 'done'), 'all four are built');
  assert.equal(groundsLeft(S, CONFIG).length, 0); assert.equal(looksOf(S, CONFIG, {})['grandstands:st'], 'done');
  /* the gate: the bare one with nothing built, and `crowd` more for each piece */
  assert.equal(gateOf(startShift(tour, CONFIG, MAP), CONFIG, 1000), 1000);
  const two = clone(tour); two.unlocks.grandstands = 'done'; two.unlocks.ropes = 'done';
  assert.equal(gateOf(startShift(two, CONFIG, MAP), CONFIG, 1000), Math.round(1000 * (1 + 2 * C.crowd)));
  /* a Tour Stop's own tournament day pays the bigger gate too */
  two.tourney = { next: two.shiftsFiled + 1, n: 1, last: 0 };
  const T = startShift(two, CONFIG, MAP);
  assert.equal(T.event, 'tourney'); assert.equal(T.champ, false); assert.equal(T.tally.gate, Math.round(Math.round(T.usual * E.tiers.tour.gate * (1 + 2 * C.crowd)) * T.fx.field));
});

test('staff: cheap to hire, trained with cash a step at a time; seasons: Course of the Year pays its chapter\'s prize (the owner, 2026-12-03)', () => {
  const G = CONFIG.economy.training, Z = CONFIG.seasons, ST = CONFIG.economy.staff;
  const night = c => { const S = startShift(c, CONFIG, MAP), ctx = makeCtx(c, CONFIG, MAP); command(S, 'end'); S.phase = 'after'; return { S, e: endShift(S, ctx, c) }; };
  /* time on the job never levels anyone: a level is bought */
  let c = unstaffed(CONFIG, MAP, 3); c.staff = { clerk: 1 }; c.shiftsFiled = 3; c.work = { clerk: 40 };
  let r = night(c); assert.equal(r.e.course.staff.clerk, 1); assert.deepEqual(r.e.result.promoted, []); assert.equal(r.e.course.work.clerk, 41);
  /* training: open from level 1, each level dearer than the last, up to max; the whole climb costs many times the hire */
  const t = clone(c); t.cash = 999999; const S = startShift(t, CONFIG, MAP), ctx = makeCtx(t, CONFIG, MAP), at = MAP.places.shop; S.player.x = at.x; S.player.y = at.y;
  let it = placeCard(S, ctx, 'shop').items.find(i => i.kind === 'train');
  assert.equal(it.can, true); assert.equal(it.locked, false); assert.equal(it.cost, trainCost(CONFIG, 'clerk', 1));
  let spent = 0, last = 0;
  for (let l = 1; l < G.steps.length; l++) { it = placeCard(S, ctx, 'shop').items.find(i => i.kind === 'train'); assert.ok(it.cost > last, 'step ' + (l + 1) + ' costs more'); assert.equal(it.next, G.steps[l]); last = it.cost; spent += it.cost; command(S, 'buy', 'train', 'clerk'); step(S, ctx); assert.equal(S.staff.clerk, l + 1); }
  assert.equal(placeCard(S, ctx, 'shop').items.find(i => i.kind === 'train').done, true);
  assert.equal(S.cash, t.cash - spent); assert.ok(spent > 50 * ST.clerk.cost, 'the climb is long: ' + spent + ' against a hire of ' + ST.clerk.cost);
  for (const role in ST) assert.ok(ST[role].cost <= 350, role + ' is cheap to hire');
  /* the close: every station serves the last groups by itself, hired or not (hands off from the moment the gates shut) */
  { const k = unstaffed(CONFIG, MAP, 9); k.unlocks.cart_barn = 'done'; k.unlocks.snack_shack = 'done'; k.shiftsFiled = 5; k.stars = 3.5;
    const K = startShift(k, CONFIG, MAP), kx = makeCtx(k, CONFIG, MAP), bot = makeBot();
    while (K.phase !== 'closing' && !K.done) { bot(K, kx); step(K, kx); }
    const out = K.groups.filter(g => g.st !== 'gone').length, off = K.tally.walkOffs;
    while (K.phase === 'closing') step(K, kx);                              // nobody touches anything
    assert.ok(out > 0, 'groups were still out at the close');
    assert.equal(K.tally.cutOff, 0, 'the last groups came in'); assert.equal(K.tally.stuck, 0); assert.equal(K.tally.walkOffs, off, 'nobody walked off waiting on a station at the close'); }
  /* a grown hire checks in sooner than a new one */
  const fast = n => { const k = clone(c); k.staff = { clerk: n }; k.shiftsFiled = 0; const P = play(k, CONFIG, () => {}); return P.S.groups.filter(g => g.check).reduce((s, g) => s + g.check - g.arrive, 0) / Math.max(1, P.S.groups.filter(g => g.check).length); };
  assert.ok(fast(2) < fast(1) - 15 && fast(3) <= fast(2), 'a Skilled clerk is a second and a half quicker than a Trainee');
  /* seasons: the last day awards the season; Course of the Year when the average beats the rival */
  const s = unstaffed(CONFIG, MAP, 3); s.tier = 'public'; s.shiftsFiled = Z.length - 1; s.stars = 4.9; s.season = { sum: 4.9 * (Z.length - 1), days: Z.length - 1 };
  s.miles = milestonesOf(s, CONFIG);   // what it has already reached pays nothing tonight
  r = night(s); assert.equal(r.e.result.season.won, true); assert.equal(r.e.result.season.prize, Z.prize.public);
  assert.equal(r.e.course.cash, r.S.cash + Z.prize.public); assert.deepEqual(r.e.course.season, { sum: 0, days: 0 }); assert.equal(r.e.course.records.coty, 1);
  const lose = clone(s); lose.stars = 2.1; lose.season = { sum: 2.1 * (Z.length - 1), days: Z.length - 1 };
  r = night(lose); assert.equal(r.e.result.season.won, false); assert.equal(r.e.result.season.prize, Math.round(Z.prize.public * Z.runnerUp / 5) * 5);
  const mid = clone(s); mid.shiftsFiled = 3; r = night(mid); assert.equal(r.e.result.season, undefined); assert.equal(r.e.course.season.days, Z.length);
  const p = play(s); assert.equal(replay(s, clone(p.S.log), CONFIG, MAP).result.checksum, p.end.result.checksum);
});

test('auto save: a day stopped part way resumes at the same tick and ends exactly as if it had never stopped (the owner, 2026-12-01)', () => {
  for (const [seed, frac] of [[5, 0.3], [9, 0.7]]) {
    const c = newCourse(CONFIG, MAP, seed); c.shiftsFiled = 12; c.cash = 900;
    const whole = play(c);
    const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP), bot = makeBot(), stop = Math.floor(whole.S.tick * frac);
    while (S.tick < stop) { bot(S, ctx); step(S, ctx); }
    const back = resume(c, clone(S.log), S.tick, CONFIG, MAP);
    assert.ok(back, 'it resumes'); assert.equal(back.S.tick, S.tick); assert.equal(back.S.cash, S.cash); assert.deepEqual(back.S.player, S.player);
    const bot2 = makeBot(); while (!back.S.done) { bot2(back.S, back.ctx); step(back.S, back.ctx); }
    assert.equal(endShift(back.S, back.ctx, c).result.checksum, whole.end.result.checksum, 'seed ' + seed + ': the same day');
  }
  /* a log that does not fit is refused, and the page starts the day fresh */
  const c = newCourse(CONFIG, MAP, 2);
  assert.equal(resume(c, [[5, 'cash', 5000]], 10, CONFIG, MAP), null);
  assert.equal(resume(c, [[50, 'end']], 10, CONFIG, MAP), null, 'a command after the kept tick');
});

test('your golfer\'s clothes: the starting outfit, earned pieces, pieces bought at the Pro Shop, all saved and replayed (the owner, 2026-12-01)', () => {
  const W = CONFIG.wardrobe;
  for (const it of W.items) assert.ok(W.slots[it.slot] && it.name, it.id);
  for (const it of W.items.filter(i => i.mile)) assert.ok(CONFIG.milestones.list.some(m => m.id === it.mile), it.id + ' names a milestone');
  for (const it of W.items.filter(i => i.trophy)) assert.ok(CONFIG.trophies.some(t => t.id === it.trophy), it.id + ' names a trophy');
  const c = newCourse(CONFIG, MAP, 4); c.shiftsFiled = 20; c.cash = 5000;
  assert.deepEqual(c.wardrobe, { wear: W.start, owned: [] });
  assert.deepEqual(wardrobeOf({ wear: { shirt: 'nope', hat: 'visor' }, owned: ['shirt:sky', 'shirt:orange', 'x'] }, CONFIG), { wear: Object.assign({}, W.start, { hat: 'visor' }), owned: ['shirt:sky'] }, 'cleaned: known items, bought ones only');
  /* earned: a milestone's piece is theirs once the milestone is */
  const visor = itemOf(CONFIG, 'hat', 'visor');
  assert.equal(hasItem(c, CONFIG, visor), false); assert.equal(hasItem(Object.assign({}, c, { miles: ['regs3'] }), CONFIG, visor), true);
  assert.equal(hasItem(Object.assign({}, c, { tier: 'tour' }), CONFIG, itemOf(CONFIG, 'shirt', 'maroon')), true, 'a later chapter has the earlier one\'s piece');
  /* wearing what is not theirs does nothing; a piece for sale is bought only standing at the Pro Shop */
  const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP), sky = itemOf(CONFIG, 'shirt', 'sky');
  command(S, 'wear', 'hat', 'visor'); step(S, ctx); assert.equal(S.wardrobe.wear.hat, 'cap', 'not earned yet');
  command(S, 'wear', 'shirt', 'sky'); step(S, ctx); assert.equal(S.wardrobe.wear.shirt, 'orange', 'away from the shop');
  const at = MAP.places.shop; S.player.x = at.x; S.player.y = at.y;
  command(S, 'wear', 'shirt', 'sky'); step(S, ctx);
  assert.equal(S.wardrobe.wear.shirt, 'sky'); assert.equal(S.cash, c.cash - sky.cost); assert.deepEqual(S.wardrobe.owned, ['shirt:sky']);
  S.player.x = 0; S.player.y = -40; command(S, 'wear', 'shirt', 'white'); step(S, ctx); command(S, 'wear', 'shirt', 'sky'); step(S, ctx);
  assert.equal(S.wardrobe.wear.shirt, 'sky'); assert.equal(S.cash, c.cash - sky.cost, 'bought once, worn anywhere after');
  command(S, 'wear', 'skin', 'skin3'); step(S, ctx); assert.equal(S.wardrobe.wear.skin, 'skin3');
  /* saved with the course, and the server's replay agrees */
  command(S, 'end'); while (!S.done) { if (S.phase !== 'after') S.phase = 'after'; step(S, ctx); }
  const e = endShift(S, ctx, c); assert.equal(e.course.wardrobe.wear.shirt, 'sky'); assert.deepEqual(e.course.wardrobe.owned, ['shirt:sky']);
  const p = play(e.course, CONFIG, (T, k) => { if (T.tick === 30) { command(T, 'wear', 'hat', 'nohat'); } }); assert.equal(p.S.wardrobe.wear.hat, 'nohat');
  assert.equal(replay(e.course, clone(p.S.log), CONFIG, MAP).result.checksum, p.end.result.checksum);
});

test('the first day hooks: the gates open at once, the greens are cut, and the first group is walking in (the owner, 2026-12-03)', () => {
  const D = CONFIG.shift.day1, c = newCourse(CONFIG, MAP, 6), S = startShift(c, CONFIG, MAP), ctx = makeCtx(c, CONFIG, MAP);
  assert.equal(S.dawnS, D.dawnS); assert.ok(D.dawnS <= 5, 'no long wait before the first golfer');
  for (const ord of S.open) assert.ok(S.greens[ord] >= D.green, 'green ' + ord + ' starts cut');
  assert.equal(S.groups[0].arrive, 1, 'the first group arrives as you do');
  assert.ok(!/mower/i.test(goalOf(S, ctx).text), 'no mowing chore on day one');
  /* played by the bot: the first money is taken well inside the first half minute, and the day is still won */
  const bot = makeBot(); let paidAt = 0;
  while (!S.done) { bot(S, ctx); step(S, ctx); if (!paidAt && S.tally.fees > 0) paidAt = S.tick; }
  assert.ok(paidAt > 0 && paidAt < 25 * CONFIG.shift.tick, 'first fee at ' + (paidAt / CONFIG.shift.tick).toFixed(1) + ' s');
  const e = endShift(S, ctx, c); assert.equal(e.result.goalMet, true);
  /* day two has its dawn, and mowing */
  const T = startShift(e.course, CONFIG, MAP); assert.equal(T.dawnS, CONFIG.shift.dawnS);
  assert.equal(replay(c, clone(S.log), CONFIG, MAP).result.checksum, e.result.checksum);
});

test('the goal line at the end of the day says who is still out and how far they have to go (the owner, 2026-12-06)', () => {
  const course = newCourse(CONFIG, MAP, 4), ctx = makeCtx(course, CONFIG, MAP), S = startShift(course, CONFIG, MAP), bot = makeBot();
  let seen = 0;
  while (!S.done && S.phase !== 'after') {
    bot(S, ctx); step(S, ctx);
    const g = goalOf(S, ctx);
    if (!g.key.startsWith('closing')) continue;
    seen++;
    const out = S.groups.filter(v => !['sched', 'gone', 'off', 'leave'].includes(v.st)), most = Math.max(0, ...out.map(v => (v.n || ctx.route.plan.length) - v.hi));
    assert.equal(g.key, 'closing:' + out.length + ':' + most);
    if (!out.length) assert.equal(g.text, 'The last group is walking in.');
    else { assert.ok(g.text.includes(most + (most === 1 ? ' hole ' : ' holes ') + 'to play'), g.text); assert.ok(g.text.startsWith(out.length === 1 ? 'One group is' : out.length + ' groups are'), g.text); }
    assert.ok(!/finishing/.test(g.text));
  }
  assert.ok(seen > 0, 'the day never reached its last groups');
});

test('two clubs: land after a won Tour season, a General Manager, travel, and what the other club does each day (the owner, 2026-12-07)', () => {
  const C = CONFIG.clubs, at = MAP.places.clubhouse, LINKS = MAP.lands.links;
  const night = (c, each) => { const S = startShift(c, CONFIG, MAP), ctx = makeCtx(c, CONFIG, MAP); S.player.x = at.x; S.player.y = at.y; if (each) each(S, ctx);
    command(S, 'end'); while (!S.done) { if (S.phase !== 'after') S.phase = 'after'; step(S, ctx); } return { S, ctx, end: endShift(S, ctx, c) }; };
  const c = newCourse(CONFIG, MAP, 21);
  c.tier = 'tour'; c.shiftsFiled = 300; c.days = 300; c.cash = 5000000; c.stars = 4.8; c.take = 20000;
  for (const h of c.holes) { h.open = true; c.unlocks['hole_' + h.ord] = 'done'; }
  assert.equal(c.land, 'home'); assert.equal(landMap(MAP, c), MAP); assert.equal(landMap(MAP, { land: 'links' }), LINKS);
  /* the land is not for sale before a Tour season is won, and travel does nothing with one club */
  let S = startShift(c, CONFIG, MAP), ctx = makeCtx(c, CONFIG, MAP);
  const row = (S, ctx, kind) => placeCard(S, ctx, 'clubhouse').items.find(i => i.kind === kind);
  assert.ok(!row(S, ctx, 'land') && !row(S, ctx, 'gm'));
  command(S, 'travel', 1); step(S, ctx); assert.equal(S.travel, false);
  /* won: buy the land, hire a manager, a level at a time and dearer each time */
  c.records = recordsOf({ ...c.records, tour: C.needTour });
  let log;
  const bought = night(c, (S, ctx) => {
    const land = row(S, ctx, 'land');
    assert.ok(land.can && land.cost === C.landCost); assert.ok(!row(S, ctx, 'gm'), 'no manager to hire with one club');
    const cash = S.cash; command(S, 'buy', 'land', 'links'); step(S, ctx);
    assert.equal(S.cash, cash - C.landCost); assert.ok(row(S, ctx, 'land').done);
    const gm = row(S, ctx, 'gm'); assert.ok(gm.can && gm.cost === C.gm.cost && gm.level === 0);
    command(S, 'buy', 'gm', 'gm'); step(S, ctx); command(S, 'buy', 'gm', 'gm'); step(S, ctx);
    assert.equal(S.gm, 2); assert.equal(S.cash, cash - C.landCost - gmCost(CONFIG, 0) - gmCost(CONFIG, 1)); assert.ok(gmCost(CONFIG, 1) > gmCost(CONFIG, 0));
    command(S, 'travel', 1); step(S, ctx); assert.equal(S.travel, true); log = S.log;
  });
  const r = bought.end.result, links = bought.end.course;
  assert.equal(r.opened2, 'links'); assert.equal(r.travel, 'links');
  { const h = hereAfter(bought.end); assert.equal(h.land, 'home'); assert.equal(h.cash, bought.end.course.away.cash); assert.equal(h.shiftsFiled, c.shiftsFiled + 1); assert.ok(!h.away); assert.equal(hereAfter({ result: {}, course: c }), c); }
  assert.equal(links.land, 'links'); assert.equal(links.away.land, 'home'); assert.equal(links.legacy, 1);
  assert.equal(links.away.gm, 2); assert.equal(links.gm, 0); assert.equal(links.days, 0);
  assert.equal(links.shiftsFiled, c.shiftsFiled + 1); assert.equal(links.seed, c.seed); assert.equal(links.records.tour, C.needTour);
  assert.ok(links.cash < 100000 && links.away.cash > 1000000, 'each club has its own cash');
  assert.equal(links.holes.filter(h => h.open).length, newCourse(CONFIG, LINKS, 21).holes.filter(h => h.open).length);
  for (const k of ['away', 'legacy', 'records', 'shiftsFiled', 'seed']) assert.ok(!(k in links.away), k + ' is not kept twice');
  assert.ok(FILED.includes('travel') && log.some(e => e[1] === 'travel'));
  assert.deepEqual(clubsOf(links, CONFIG).map(x => [x.land, x.here]), [['links', true], ['home', false]]);
  /* a day at the Links, played on its own map: the managed Home Club sends its share */
  const fill = staffingOf(links.away, CONFIG), T = links.away.take;
  assert.equal(T, Math.round(20000 * (1 - C.takeBlend) + r.cash * C.takeBlend), 'the usual day is a running average');
  const day = play(clone(links)), d = day.end.result;
  assert.equal(day.ctx.map, LINKS); assert.equal(d.stuck + d.cutOff, 0);
  assert.equal(d.away.land, 'home'); assert.ok(d.away.managed);
  assert.equal(d.away.income, Math.round(T * gmShare(CONFIG, 2) * fill));
  assert.equal(day.end.course.away.take, links.away.take, 'a managed club keeps its usual day');
  assert.equal(day.end.course.away.stars, links.away.stars);
  assert.equal(day.end.course.days, 1); assert.equal(day.end.course.take, d.cash);
  assert.equal(replay(clone(links), clone(day.S.log), CONFIG, MAP).result.checksum, d.checksum, 'and at the Links');
  /* the Legacy star lifts green fees at every club */
  { const one = startShift(links, CONFIG, MAP), cx = makeCtx(links, CONFIG, MAP), none = clone(links); none.legacy = 0;
    const zero = startShift(none, CONFIG, MAP), cz = makeCtx(none, CONFIG, MAP);
    assert.ok(Math.abs(feeOf(one, cx) / feeOf(zero, cz) - (1 + C.legacyFee)) < 0.02); }
  /* staffing: a manager with nobody at the desks brings in nothing */
  const full = clone(links); full.away.staff = {}; for (const role in CONFIG.economy.staff) full.away.staff[role] = 1;
  assert.equal(staffingOf(full.away, CONFIG), 1); assert.equal(staffingOf({ ...full.away, staff: {} }, CONFIG), 0);
  assert.equal(night(clone(full)).end.result.away.income, Math.round(T * gmShare(CONFIG, 2)));
  /* no manager: it opens anyway, earns a small part, and slips */
  const lone = clone(full); lone.away.gm = 0; lone.away.reviews = [5, 5, 4.5, 5];
  const bad = night(lone).end, b = bad.result.away;
  assert.ok(!b.managed); assert.equal(b.income, Math.round(T * C.unmanaged.share));
  assert.equal(bad.course.away.take, Math.round(T * (1 - C.unmanaged.fade)));
  assert.deepEqual(bad.course.away.reviews, lone.away.reviews.map(v => Math.round((v - C.unmanaged.slip) * 100) / 100));
  /* it slips to a floor and its usual day fades to a least: a club left for a season can still be won back */
  { let x = clone(lone); x.away.reviews = [C.unmanaged.floor + 0.01, 2, 5]; x.away.take = C.unmanaged.least + 1;
    for (let i = 0; i < 3; i++) x = night(x).end.course;
    assert.deepEqual(x.away.reviews.slice(0, 2), [C.unmanaged.floor, 2]); assert.equal(x.away.take, C.unmanaged.least); }
  assert.equal(bad.course.away.stars, starsOf(bad.course.away.reviews, CONFIG)); assert.ok(b.income < night(clone(full)).end.result.away.income);
  assert.equal(bad.course.cash, lone.cash + bad.result.cash + b.income);
  /* and back again: the same two clubs, the other way round */
  const back = night(clone(day.end.course), (S, ctx) => { command(S, 'travel', 1); step(S, ctx); command(S, 'travel', 0); step(S, ctx); assert.equal(S.travel, false); command(S, 'travel', 1); step(S, ctx); }).end.course;
  assert.equal(back.land, 'home'); assert.equal(back.away.land, 'links'); assert.equal(back.gm, 2); assert.equal(back.away.days, 2); assert.equal(back.legacy, 1);
  assert.equal(gmShare(CONFIG, 0), 0); assert.equal(gmShare(CONFIG, 1), C.gm.share[0]); assert.equal(gmShare(CONFIG, C.gm.max), C.gm.share[1]);
  /* a save from before two clubs still loads */
  const old = clone(c); for (const k of ['land', 'gm', 'take', 'days', 'legacy']) delete old[k];
  const m = migrateCourse(old, CONFIG, MAP); assert.equal(m.land, 'home'); assert.equal(m.gm, 0); assert.equal(m.days, m.shiftsFiled); assert.ok(!m.away);
  const junk = clone(links); junk.away = { land: 'links' }; assert.ok(!migrateCourse(junk, CONFIG, MAP).away);
});

test('the green fee: set for tomorrow, it prices the round and books the tee sheet; the usual fee changes nothing (the owner, 2026-12-09)', () => {
  const P = CONFIG.price, top = P.steps.length - 1 - P.std, low = -P.std;
  assert.equal(P.steps[P.std].fee, 1); assert.equal(P.steps[P.std].book, 1); assert.equal(P.steps[P.std].score, 0); assert.equal(P.steps[P.std].tip, 1); assert.equal(P.steps[P.std].pat, 1);
  for (let i = 1; i < P.steps.length; i++) { assert.ok(P.steps[i].fee > P.steps[i - 1].fee, 'each step is dearer'); assert.ok(P.steps[i].book < P.steps[i - 1].book, 'and brings fewer groups'); assert.ok(P.steps[i].score <= P.steps[i - 1].score); }
  assert.ok(FILED.includes('price'), 'the command is filed, so the server replays it');
  /* too early: the first days are the usual fee whatever is asked */
  let c = unstaffed(CONFIG, MAP, 11);
  { const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP); command(S, 'price', top); step(S, ctx); assert.equal(S.priceNext, 0, 'not before day ' + P.fromDay); }
  while (c.shiftsFiled < P.fromDay) c = play(c).end.course;
  assert.equal(c.price, 0);
  const old = clone(c); delete old.price;
  assert.deepEqual(play(migrateCourse(old, CONFIG, MAP)).end, play(c).end, 'a course from before the fee plays the same day');
  /* asked today, in force tomorrow: today is untouched */
  const usual = play(c), asked = play(c, CONFIG, (S, ctx) => { if (S.tick === 0) command(S, 'price', top); makeBotOnce(S, ctx); });
  assert.equal(asked.S.price, 0); assert.equal(asked.end.course.price, top);
  assert.equal(asked.end.result.cash, usual.end.result.cash, 'the day it is set is the same day'); usual.end.course.shiftsFiled = asked.end.course.shiftsFiled = CONFIG.economy.goal.week.length;   // past the first week, whose goal follows the tee sheet (its own test: staff.test.mjs)
  /* the three sheets for the same morning, after a night when nobody had a word to say about the greens */
  const at = step0 => { const k = clone(usual.end.course); k.price = step0; for (const h of k.holes) h.green = 100; const S = startShift(k, CONFIG, MAP); return { S, ctx: makeCtx(k, CONFIG, MAP), live: S.groups.filter(g => g.st === 'sched') }; };
  const a = at(0), d = at(top), b = at(low), n = a.S.groups.length;
  assert.equal(a.live.length, n);
  assert.ok(d.live.length < n && d.live.length >= 2, 'a dear day has fewer groups');
  assert.ok(Math.abs(d.live.length - n * P.steps[P.std + top].book) <= 2, 'about the share the config says');
  for (const g of d.live) { const u = a.S.groups[g.id - 1]; assert.equal(g.arrive, u.arrive); assert.equal(g.size, u.size); assert.equal(g.reg, u.reg); }
  for (const g of d.S.groups) if (g.reg || g.critic) assert.equal(g.st, 'sched', 'a regular and the critic still come');
  /* a cheap day has more, as far as the tee sheet has slots (the owner, 2026-12-11); the rest are turned away */
  { const more = Math.round((n + a.S.full) * (P.steps[0].book - 1)), room = a.S.sheet.cap - n, fit = more < room ? more : room;
    assert.ok(more > 0); assert.equal(b.live.length, n + fit, 'a cheap day has more, up to a full sheet'); assert.equal(b.S.full, a.S.full + more - fit); }
  for (let i = 0; i < n; i++) { assert.equal(b.S.groups[i].arrive, a.S.groups[i].arrive); assert.equal(b.S.groups[i].size, a.S.groups[i].size); assert.equal(b.S.groups[i].type, a.S.groups[i].type); }
  assert.equal(b.S.rng, a.S.rng, 'the extra groups come from their own stream');
  const fa = feeOf(a.S, a.ctx), fd = feeOf(d.S, d.ctx), fb = feeOf(b.S, b.ctx), warm = q => (q.pg >= CONFIG.economy.practiceMinCondition ? q.fx.practice : 0);   // the practice green's few dollars are not the green fee
  assert.ok(Math.abs((fd - warm(d.S)) / (fa - warm(a.S)) - (P.steps[P.std + top].fee + P.steps[P.std + top].grand * prestigeOf(d.S, CONFIG) * d.S.quiet)) < 1e-9); assert.ok(Math.abs((fb - warm(b.S)) / (fa - warm(a.S)) - P.steps[0].fee) < 1e-9);
  assert.ok(d.S.fx.patCounter < a.S.fx.patCounter && b.S.fx.patCounter > a.S.fx.patCounter, 'a dear round waits less');
  assert.ok(d.S.goal === a.S.goal && d.S.goal === b.S.goal && d.S.goal > 0, 'the goal is the usual day\'s, whatever fee you picked: a wrong one makes it harder');
  /* what the page shows is what the sim charges */
  const list = priceList(d.S, d.ctx);
  assert.equal(list.length, P.steps.length); assert.equal(list.find(x => x.on).step, top);
  assert.ok(Math.abs(list.find(x => x.step === top).fee - fd) <= Math.max(1, fd * 0.12), 'about what it charged'); assert.equal(list.find(x => x.step === 0).fee, Math.round(fa));
  /* a dear round is judged harder: a played day at the top fee has reviews that say so, and the same seed replays */
  const k = clone(usual.end.course); k.price = top;
  const dear = play(k), again = play(k);
  assert.deepEqual(dear.end, again.end);
  assert.ok(dear.S.notes.some(x => x.why === 'price'), 'somebody said it was too dear');
  assert.equal(usual.S.notes.some(x => x.why === 'price'), false);
  assert.equal(dear.end.course.price, top, 'the fee stays until it is changed');
  /* a tournament's field has paid its entry: the step waits a day */
  const t = clone(usual.end.course); t.price = top; t.tourney = Object.assign({}, t.tourney, { next: t.shiftsFiled + 1 });
  const T = startShift(t, CONFIG, MAP);
  assert.equal(T.event, 'tourney'); assert.equal(T.price, 0); assert.equal(T.priceNext, top);
});

test('mood bubbles: a group feels what the sim says it is waiting on, and no rule reads it (the owner, 2026-12-09)', () => {
  const M = CONFIG.mood, c = newCourse(CONFIG, MAP, 3), S = startShift(c, CONFIG, MAP), out = { why: '', lvl: 0 }, g = S.groups[0];
  const feel = () => { const m = moodOf(S, g, CONFIG, out); return m ? m.why + m.lvl : ''; };
  g.st = 'sched'; assert.equal(feel(), '');
  g.st = 'queue'; g.wc = 0; assert.equal(feel(), '');
  g.wc = S.fx.patCounter * g.pm * (M.show + 0.01); assert.equal(feel(), 'counter1');
  g.wc = S.fx.patCounter * g.pm * (M.cross + 0.01); assert.equal(feel(), 'counter2');
  g.st = 'keys'; g.wk = CONFIG.economy.keysWaitS; assert.equal(feel(), 'keys2');
  g.st = 'snack'; g.ws = CONFIG.economy.snackWaitS * (M.show + 0.01); assert.equal(feel(), 'snack1');
  g.st = 'teeWait'; g.hi = 0; g.wt = S.fx.patTee * g.pm; assert.equal(feel(), 'tee2');
  g.hi = 2; g.wo = S.fx.patCourse * (M.show + 0.01); assert.equal(feel(), 'pace1');
  g.st = 'toQueue'; assert.equal(feel(), '');
  S.price = 1; assert.equal(feel(), 'price1'); S.price = -1; assert.equal(feel(), 'price0'); S.price = 0;
  g.st = 'play'; g.ord = S.open[0]; g.wo = 0; g.hi = 0; g.id = M.happyEvery; g.t0 = S.tick; g.t1 = S.tick + 100;
  S.greens[g.ord] = 100; assert.equal(feel(), 'great0');
  S.greens[g.ord] = M.shaggy - 1; assert.equal(feel(), 'greens1');
  S.greens[g.ord] = M.rough - 1; assert.equal(feel(), 'greens2');
  S.greens[g.ord] = 100; g.ms = 1; assert.equal(feel(), 'snack1'); g.ms = 0;
  g.t0 = S.tick - 99; assert.equal(feel(), '', 'a thought on the tee, not a sign they carry');
  const src = fs.readFileSync(new URL('../sim.js', import.meta.url), 'utf8');
  assert.equal(src.split('moodOf(').length, 2, 'the sim defines it and never calls it');
});

test('every level of every upgrade adds something with a name, and the renderer draws it', () => {
  const E = CONFIG.economy, K = E.looks, src = ['render.js', 'grown.js'].map(f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')).join('\n');   // the ladders are drawn in grown.js
  for (const id in E.upgrades) {
    const u = E.upgrades[id], top = u.max || E.upgradeMax, list = K[id] || (u.hole ? K.hole : null);
    assert.equal(lookOf(CONFIG, id, 1), '', 'level 1 is the thing itself');
    assert.equal(lookOf(CONFIG, id, top + 1), '', 'nothing past the top');
    if (list) assert.equal(list.length, top - 1, id + ' names one thing for each level from 2 to ' + top);
    else assert.ok(K.each[id], id + ' says what one more level adds');
    for (let lv = 2; lv <= top; lv++) {
      assert.ok(lookOf(CONFIG, id, lv), id + ' level ' + lv + ' has a name');
      if (!list) continue;
      /* a listed level is drawn by its own step, or it is a level where the building changes its look */
      const tier = (lv - 1) % E.tierEvery === 0 ? (lv - 1) / E.tierEvery : 0;
      const own = u.hole ? new RegExp('hstep = .*: ' + (lv - 1) + '\\b').test(src) : id === 'go' ? src.includes("L['go:lv']") && /S\.levels\.go/.test(src) : src.includes("step('" + id + "', " + lv + ',');
      const look = tier && (src.includes("'" + id + ':T' + tier + "'"));
      assert.ok(own || look, id + ' level ' + lv + ' (' + list[lv - 2] + ') is not drawn');
    }
  }
  /* the planters, barrels and crates are the player's own decor now, never an upgrade */
  assert.ok(!/\bROWS\b|HOLE_PROPS/.test(src), 'no upgrade hands out a prop from a list');
});

test('the staff section: an ad, training and letting go are done from anywhere, and never sit on a pad', () => {
  let c = unstaffed(CONFIG, MAP, 22); c.cash = 50000; c.shiftsFiled = 4;
  const S = startShift(c, CONFIG, MAP), ctx = makeCtx(c, CONFIG, MAP);
  S.player.x = MAP.bounds.x0 + 10; S.player.y = MAP.bounds.y0 + 10;
  assert.equal(placeAt(S, ctx), null);
  const ros = staffRoster(S, ctx), job = ros.find(j => j.open && !j.hidden && j.items.some(i => i.kind === 'post'));
  assert.ok(job, 'a new course has an open job to advertise');
  const ad = job.items.find(i => i.kind === 'post'); let cash = S.cash;
  command(S, 'buy', 'post', ad.id); step(S, ctx);
  assert.equal(S.cash, cash - ad.cost); assert.ok(S.posts[job.role], 'the ad is out, bought from the far corner');
  /* a hire is trained and let go from anywhere too */
  S.staff[job.role] = 1; S.crew[job.role] = { name: 'Pat', look: 3, pot: 5, hcp: 20 }; cash = S.cash;
  const tr = staffRoster(S, ctx).find(j => j.role === job.role).items.find(i => i.kind === 'train');
  assert.ok(tr && tr.can, 'a hire below their potential can be trained');
  command(S, 'buy', 'train', job.role); step(S, ctx);
  assert.equal(S.staff[job.role], 2); assert.equal(S.cash, cash - tr.cost);
  command(S, 'buy', 'fire', job.role); step(S, ctx);
  assert.ok(S.staff[job.role] === 1 && S.crew[job.role].raw && S.crew[job.role].name !== 'Pat', 'let go from anywhere, and somebody in training steps in');
  { command(S, 'buy', 'post', 'seller:sign'); S.staff.seller = 1; S.crew.seller = { name: 'Pat', look: 3, pot: 5, hcp: 20, cha: 3, hus: 3, foc: 3, gro: 3 }; command(S, 'buy', 'fire', 'seller'); step(S, ctx); assert.ok(!S.staff.seller && !S.crew.seller, 'a skilled job stands empty'); }
  /* every job on the course is on the roster once, and a job whose place is not built is shut, not missing */
  const roles = staffRoster(S, ctx).map(j => j.role);
  assert.deepEqual(roles.slice().sort(), Object.keys(CONFIG.economy.staff).sort());
});

test('the hiring agent: a candidate is hired, and a list sent home, from anywhere on the course', () => {
  const night = (S, ctx, c) => { command(S, 'end'); while (!S.done) { if (S.phase !== 'after') S.phase = 'after'; step(S, ctx); } return endShift(S, ctx, c).course; };
  const at = (S, pid) => { S.player.x = MAP.places[pid].x; S.player.y = MAP.places[pid].y; };
  let c = newCourse(CONFIG, MAP, 21); c.cash = 50000; c.shiftsFiled = 4;
  let S = startShift(c, CONFIG, MAP), ctx = makeCtx(c, CONFIG, MAP);
  at(S, 'shop'); command(S, 'buy', 'post', 'clerk:paper'); step(S, ctx);
  at(S, 'starter'); command(S, 'buy', 'post', 'starter:sign'); step(S, ctx);
  c = night(S, ctx, c);
  S = startShift(c, CONFIG, MAP); ctx = makeCtx(c, CONFIG, MAP);
  /* far from every pad: the list is still in your hand */
  S.player.x = MAP.bounds.x0 + 10; S.player.y = MAP.bounds.y0 + 10;
  assert.equal(placeAt(S, ctx), null);
  const who = placeCard(S, ctx, 'shop').items.find(i => i.kind === 'cand'), cash = S.cash;
  command(S, 'buy', 'cand', who.id); step(S, ctx);
  assert.equal(S.staff.clerk, 1); assert.deepEqual(S.crew.clerk, who.who); assert.equal(S.cash, cash - who.cost); assert.equal(S.pools.clerk, undefined);
  command(S, 'buy', 'pass', 'starter'); step(S, ctx);
  assert.equal(S.pools.starter, undefined); assert.equal(S.cash, cash - who.cost);
  /* nothing else is bought from afar, and a job with no list hires no one */
  const lv = S.levels.shop; command(S, 'buy', 'up', 'shop'); command(S, 'buy', 'cand', 'starter:0'); step(S, ctx);
  assert.equal(S.levels.shop, lv); assert.equal(S.cash, cash - who.cost);
});

/* ---- carts are a real system, and an ad is half of a hire (the owner, 2026-12-22) ---- */
const cartCourse = (barn, over) => {
  const c = unstaffed(CONFIG, MAP, 77); c.shiftsFiled = 24; c.stars = 4.1; c.levels = { shop: 5, starter: 5, parking: 6, clubhouse: 4 }; c.reviews = Array.from({ length: 40 }, () => 4.1);
  for (const h of c.holes) h.green = 85;
  if (barn) { c.unlocks.cart_barn = 'done'; c.levels.cart_barn = barn; }
  c.staff = { clerk: 1, starter: 1, greenskeeper: 1 }; if (barn) c.staff.attendant = 1;
  return Object.assign(c, over || {});
};
test('carts: a finite fleet that goes out and comes back, and a group rides only if enough are in the barn', () => {
  const G = CONFIG.golfers, up = CONFIG.economy.upgrades.cart_barn;
  assert.equal(fleetAt(CONFIG, 0), 0); assert.equal(fleetAt(CONFIG, 1), G.fleet); assert.equal(fleetAt(CONFIG, 3), G.fleet + 2 * up.carts);
  assert.deepEqual([1, 2, 3, 4].map(n => cartsFor(CONFIG, n)), [1, 1, 2, 2], 'two to a cart, two carts a group at most');
  for (const barn of [1, 4]) {
    const c = cartCourse(barn), ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP), bot = makeBot(), rode = new Set(), walked = new Set(); let most = 0, back = false, was = 0;
    while (S.phase !== 'after') {
      bot(S, ctx); step(S, ctx);
      let held = 0; for (const g of S.groups) { held += g.nc; if (g.cart) { assert.equal(g.nc, cartsFor(CONFIG, g.size)); rode.add(g.id); } else if (g.st === 'play') { assert.equal(g.nc, 0); walked.add(g.id); } }
      assert.equal(S.cartsOut, held, 'every cart out is with a group'); assert.ok(held <= S.fx.fleet, 'never more out than you own');
      if (held < was) back = true; was = held; if (held > most) most = held;
    }
    assert.ok(back, 'carts come back'); assert.equal(S.cartsOut, 0, 'all of them, by the end');
    assert.ok(rode.size > 0); assert.equal(S.groups.reduce((n, g) => n + g.mk, 0), 0, 'with an attendant nobody is let down at the barn');
    if (barn === 1) { assert.ok(walked.size > 0, 'a small fleet cannot carry everyone'); assert.ok(most > G.fleet - 2, 'and it is all in use'); }
    const e = endShift(S, ctx, c).result; assert.equal(e.rode, S.tally.rode); assert.ok(e.rentals > 0);
    const again = replay(c, S.log.concat([[S.tick, 'end']]), CONFIG, MAP); assert.equal(again.result.rode, e.rode); assert.equal(again.result.cash, e.cash);
  }
});
test('carts: every level is a faster course and never fewer tee times, and the whole ladder is a longer sheet', () => {
  let last = null;
  for (const [tier, starts] of [['muni', 1], ['public', 2]]) for (let l = 0; l <= CONFIG.economy.upgradeMax; l++) {
    const P = sheetPlan(CONFIG, CONFIG.shift.teeGapS, starts, fleetAt(CONFIG, l), cartPace(CONFIG, l), false);
    assert.ok((P.cap - 1) * P.slot <= (CONFIG.shift.lastTeeS - CONFIG.shift.firstTeeS) * CONFIG.shift.tick, tier + ': the last time is before the last tee');
    if (l) assert.ok(P.cap >= last.cap && P.slot <= last.slot, tier + ' level ' + l);
    if (l === 1) assert.ok(P.cap > last.cap, 'the barn itself opens a tee time');
    if (l === CONFIG.economy.upgradeMax) assert.ok(P.cap >= 1.4 * sheetPlan(CONFIG, CONFIG.shift.teeGapS, starts, 0, 1, false).cap, 'all of it is a much longer sheet');
    last = P;
  }
});
test('carts: more of them means faster rounds, more rounds and more money, and tee 1 does not back up', () => {
  const run = barn => { const T = { r: 0, s: 0, cash: 0, q: 0, cap: 0, w: 0 }; for (let k = 1; k <= 8; k++) {
    const c = cartCourse(barn, { seed: k * 911 }), ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP), bot = makeBot(); let q = 0;
    while (S.phase !== 'after') { bot(S, ctx); step(S, ctx); let n = 0; for (const g of S.groups) if (g.st === 'teeWait' && g.hi === 0) n++; if (n > q) q = n; }
    const e = endShift(S, ctx, c).result; T.r += e.rounds; T.s += e.avgRoundS; T.cash += e.cash; T.w += e.walkOffs; T.cap = S.sheet.cap; if (q > T.q) T.q = q; } return T; };
  const none = run(0), one = run(1), mid = run(5), max = run(10);
  for (const [a, b, name] of [[none, one, 'the barn'], [one, mid, 'to level 5'], [mid, max, 'to the top']]) { assert.ok(b.s < a.s, name + ': rounds are faster'); assert.ok(b.r > a.r, name + ': more rounds'); assert.ok(b.cash > a.cash, name + ': more money'); assert.ok(b.cap > a.cap, name + ': more tee times'); }
  assert.ok(max.r >= none.r * 1.3, 'a third more rounds over the whole ladder'); assert.ok(max.s < none.s * 0.8, 'and a fifth off the round');
  for (const t of [none, one, mid, max]) assert.ok(t.q <= 2, 'the most groups waiting on tee 1 at once: ' + t.q);
});
test('carts: the barn card\'s numbers are the course\'s own', () => {
  const c = cartCourse(3), ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP), a = cartsAt(S, ctx, 3), b = cartsAt(S, ctx, 4);
  assert.equal(a.cap, S.sheet.cap, 'the tee times it says are today\'s sheet'); assert.equal(a.fleet, S.fx.fleet);
  const next = clone(c); next.levels.cart_barn = 4; assert.equal(startShift(next, CONFIG, MAP).sheet.cap, b.cap, 'and what it promises is tomorrow\'s');
  assert.ok(b.roundS < a.roundS); assert.equal(wantedOf(S), S.groups.length + S.full);
  /* the seconds it promises are close to what the days show (the average of many) */
  const avg = barn => { let t = 0; for (let k = 1; k <= 30; k++) { const q = cartCourse(barn, { seed: k * 313 }); t += play(q, CONFIG, makeBotOnce).end.result.avgRoundS; } return t / 30; };
  const c0 = cartCourse(0), c0x = makeCtx(c0, CONFIG, MAP), S0 = startShift(c0, CONFIG, MAP), said = cartsAt(S0, c0x, 0).roundS - cartsAt(S0, c0x, 5).roundS, was = avg(0) - avg(5);
  assert.ok(Math.abs(said - was) < was * 0.35, 'promised ' + said.toFixed(1) + ' s, got ' + was.toFixed(1) + ' s');
});
test('carts: a course saved before the fleet loads and plays, with the carts its barn level holds', () => {
  const old = cartCourse(6); old.shiftsFiled = 60;
  const c = migrateCourse(JSON.parse(JSON.stringify(old)), CONFIG, MAP); assert.ok(c);
  const { S, end } = play(c, CONFIG, makeBotOnce);
  assert.equal(S.fx.fleet, fleetAt(CONFIG, 6)); assert.ok(end.result.rode > 0); assert.equal(end.result.stuck + end.result.cutOff, 0);
});
test('an ad is suggested only when the cash covers it, the cheapest hire it can bring, and anyone already on the way (the owner, 2026-12-22)', () => {
  const c = unstaffed(CONFIG, MAP, 5); c.shiftsFiled = 3;
  const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP), ad = CONFIG.recruit.methods[0];
  S.groups = []; S.phase = 'after'; S.afterT = S.tick;
  const n0 = nextSpend(S, ctx), jobs = ['clerk', 'starter', 'greenskeeper'], cheapest = Math.min(...jobs.map(r => ad.cost + asksOf(S, ctx, r, ad.id)));
  assert.equal(n0.buy, null, 'broke: nothing to do but save');
  S.cash = ad.cost; const broke = goalOf(S, ctx);
  assert.notEqual(broke.kind, 'post', 'the ad alone is not enough'); S.cash = cheapest - 1; assert.notEqual(goalOf(S, ctx).kind, 'post');
  S.cash = cheapest; const g = goalOf(S, ctx); assert.equal(g.kind, 'post'); assert.ok(g.staff);
  const role = g.id.split(':')[0]; assert.equal(asksOf(S, ctx, role, ad.id), Math.min(...candidates(CONFIG, S.seed, S.no, role, ad.id).map(x => x.fee)));
  /* with that ad out, its hire is spoken for: the same cash posts nothing more, and buys nothing that would eat it */
  command(S, 'buy', 'post', g.id); step(S, ctx);
  assert.ok(S.posts[role]); assert.equal(owedOf(S, ctx), asksOf(S, ctx, role, ad.id)); assert.equal(S.cash, owedOf(S, ctx)); assert.equal(nextSpend(S, ctx).buy, null);
  /* and in the morning the candidates can be paid */
  S.phase = 'after'; const next = endShift(S, ctx, c).course;
  assert.ok(Math.min(...next.pools[role].c.map(x => x.fee)) <= next.cash);
  /* the page has no rule of its own */
  const page = fs.readFileSync(new URL('../main.js', import.meta.url), 'utf8'); assert.ok(!/function nextSpend|function spoken|function cheapestOf/.test(page) && /nextSpend\(S, ctx\)/.test(page));
});

/* ---- step one of the plan (the owner, 2026-12-22, "Yes to all three"): traffic wears the greens, training is three steps, no Marshal ---- */
/* a stage course with a crew, `n` holes and as many golfers as `over` asks for; nobody at the controls */
const turfCourse = (n, over, edit) => {
  const c = unstaffed(CONFIG, MAP, 541); c.shiftsFiled = 59; c.stars = 4.3; c.reviews = Array.from({ length: 40 }, () => 4.3); c.tier = n > 6 ? 'public' : 'muni';
  for (const h of c.holes) { if (h.ord <= n) { h.open = true; c.unlocks['hole_' + h.ord] = 'done'; } h.green = 70; }
  for (const id of ['cart_barn', 'putting_green']) c.unlocks[id] = 'done'; c.levels = Object.assign({ cart_barn: 4, parking: 4 }, over || {});
  c.staff = { clerk: 2, starter: 2, greenskeeper: 1, attendant: 1 }; if (edit) edit(c); return c;
};
/* four days in a row, the last two averaged (nobody is poached: that would sack the greenskeeper) */
const turfRun = c => { const T = { mean: 0, close: 0, wore: 0, mended: 0, golfers: 0, rough: 0, stars: 0, rounds: 0 }; let k = 0, said = 0;
  for (let seed = 1; seed <= 5; seed++) { let d = clone(c); d.seed = seed * 541; for (let i = 0; i < 4; i++) { d.sits = { seen: [['poach', d.shiftsFiled]] }; d.stars = c.stars; d.regs = {};
    const ctx = makeCtx(d, CONFIG, MAP), S = startShift(d, CONFIG, MAP); let t = 0, m = 0; if (i > 1) said += S.staff.greenskeeper ? greensAt(S, ctx).mean : 0;
    while (S.phase !== 'after') { step(S, ctx); if (S.phase === 'open') { t++; m += greensNow(S).mean; } }
    const e = endShift(S, ctx, d); if (i > 1) { k++; T.mean += m / t; for (const q of ['close', 'wore', 'mended', 'golfers', 'rough']) T[q] += e.result.greens[q]; T.rounds += e.result.rounds; T.stars += S.notes.reduce((a, b) => a + b.stars, 0) / S.notes.length; } d = e.course; } }
  for (const q in T) T[q] /= k; T.said = said / k; return T; };

test('traffic wears the greens: each golfer takes points off the green they hole out on, and a crowd takes more', () => {
  const Tf = CONFIG.economy.turf, c = turfCourse(6), ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP); let seen = 0;
  assert.equal(wearOf(CONFIG, 0), 0); assert.equal(wearOf(CONFIG, Tf.rest), Tf.rest * Tf.wear); assert.equal(wearOf(CONFIG, Tf.rest + 10), Tf.rest * Tf.wear + 10 * Tf.crowd); assert.ok(Tf.crowd > Tf.wear);
  while (S.phase !== 'after') { const was = Object.assign({}, S.greens), trod = Object.assign({}, S.trod), mended = Object.assign({}, S.mended); step(S, ctx);
    if (S.phase !== 'dawn') for (const o of S.open) if (S.trod[o] > trod[o]) { seen++; assert.ok(Math.abs(was[o] + (S.mended[o] - mended[o]) - S.greens[o] - (wearOf(CONFIG, S.trod[o]) - wearOf(CONFIG, trod[o]))) < 1e-9, 'green ' + o); } }
  assert.ok(seen > 20); const e = endShift(S, ctx, c); assert.ok(e.result.greens.golfers > 0 && e.result.greens.wore > 5);
  const again = replay(c, S.log.concat([[S.tick, 'end']]), CONFIG, MAP); assert.deepEqual(again.result.greens, e.result.greens);
  /* a new player's first days: few golfers, little wear, and the goal is met just the same */
  const first = runShifts({ shifts: 5, seed: 11 }).results; assert.ok(first.every(x => x.greens.wore < 11) && first[0].greens.wore <= Tf.rest * Tf.wear, 'the first days are gentle: ' + first.map(x => x.greens.wore)); assert.ok(first.every(x => x.goalMet));
});
test('a busy course pays in greens and stars unless it is kept up; a quiet one hardly wears', () => {
  const bare = { cart_barn: 1, parking: 1 }, full = { cart_barn: 10, parking: 10 };
  const quiet = turfRun(turfCourse(9, bare)), busy = turfRun(turfCourse(9, full));
  assert.ok(busy.golfers > quiet.golfers * 1.3 && busy.wore > quiet.wore * 1.5, 'more golfers, and wear grows faster than they do: ' + busy.wore + ' against ' + quiet.wore);
  assert.ok(busy.mean < quiet.mean - 8, 'the busy greens are worse: ' + busy.mean + ' against ' + quiet.mean);
  const kept = turfRun(turfCourse(9, Object.assign({ shed: 8, irrigation: 5, fleet: 5 }, full), c => { c.unlocks.irrigation = 'done'; c.unlocks.fleet = 'done'; c.staff.greenskeeper = 3; }));
  assert.ok(kept.golfers > quiet.golfers * 1.3); assert.ok(kept.mean > busy.mean + 20, 'good upkeep holds them: ' + kept.mean); assert.ok(kept.stars > busy.stars + 0.25, 'and saves the stars: ' + kept.stars + ' against ' + busy.stars);
});
test('each thing that keeps the greens does its own job, and every one of them shows on a busy course', () => {
  const E = CONFIG.economy, full = { cart_barn: 10, parking: 10 }, go = (lv, edit) => turfRun(turfCourse(9, Object.assign({}, full, lv), edit)), fx = (lv, edit) => startShift(turfCourse(9, Object.assign({}, full, lv), edit), CONFIG, MAP).fx;
  const base = go(), b = fx(), built = id => c => { c.unlocks[id] = 'done'; }, gk = n => c => { c.staff.greenskeeper = n; };
  assert.equal(b.gkGreens, E.training.greens[0]); assert.equal(base.rough, 9 - E.training.greens[0], 'a Trainee cannot get round nine greens');
  /* the greenskeeper: how many greens a dawn, and how often one is mended */
  assert.deepEqual([1, 2, 3].map(n => fx({}, gk(n)).gkGreens), E.training.greens); assert.deepEqual([1, 2, 3].map(n => fx({}, gk(n)).mendS), E.training.mendS);
  const two = go({}, gk(2)), three = go({}, gk(3)); assert.equal(two.rough, 0); assert.ok(two.mean > base.mean + 5 && three.mended > two.mended && three.mean > two.mean);
  /* the shed: a finer cut. irrigation: less wear, day and night. the barn: more greens a dawn, and more mended by day */
  assert.equal(fx({ shed: 6 }).gkCut, E.turf.cut + 5 * E.upgrades.shed.cut); assert.ok(go({ shed: 6 }).mean > base.mean + 2);
  const wet = go({ irrigation: 1 }, built('irrigation')), wetter = go({ irrigation: 8 }, built('irrigation')); assert.ok(wet.wore < base.wore * 0.75 && wetter.wore < wet.wore * 0.85 && wetter.mean > wet.mean + 2 && wet.mean > base.mean + 4);
  const barn = go({ fleet: 1 }, built('fleet')), big = go({ fleet: 8 }, built('fleet')); assert.equal(barn.rough, 0); assert.ok(barn.mended > base.mended * 1.5 && big.mended > barn.mended * 2 && big.mean > barn.mean + 4);
  /* and none of them is dead with a greenskeeper on the payroll, at the top of the training */
  const top = c => { c.staff.greenskeeper = 3; }; assert.ok(go({ shed: 8 }, top).mean > three.mean + 4); assert.ok(go({ irrigation: 4 }, c => { top(c); built('irrigation')(c); }).mean > three.mean + 4); assert.ok(go({ fleet: 8 }, c => { top(c); built('fleet')(c); }).mean > three.mean + 4);
});
test('the green cards tell the truth: where they say the greens will settle is where they settle', () => {
  for (const [n, lv, edit] of [[6, {}], [9, { cart_barn: 10, parking: 10 }], [9, { shed: 6, cart_barn: 10, parking: 10 }, c => { c.staff.greenskeeper = 2; c.unlocks.irrigation = 'done'; c.levels.irrigation = 3; }], [9, { fleet: 4 }, c => { c.unlocks.fleet = 'done'; }]]) {
    const r = turfRun(turfCourse(n, lv, edit)); assert.ok(Math.abs(r.said - r.mean) < 5, n + ' holes ' + JSON.stringify(lv) + ': said ' + r.said.toFixed(1) + ', was ' + r.mean.toFixed(1)); }
  /* "what if" is what the purchase brings */
  const c = turfCourse(9), S = startShift(c, CONFIG, MAP), ctx = makeCtx(c, CONFIG, MAP), d = clone(c); d.levels.shed = 2; assert.equal(greensAt(S, ctx, { shed: 2 }).mean, greensAt(startShift(d, CONFIG, MAP), makeCtx(d, CONFIG, MAP)).mean);
});
test('training: three steps, and each is a real difference to how that person does the job', () => {
  const T = CONFIG.economy.training, day = (role, st, over, edit) => { const t = { cash: 0, counter: 0, tee: 0, times: 0, want: 0, extras: 0, slow: 0, drinks: 0, range: 0 }; for (let k = 1; k <= 10; k++) {
    const c = turfCourse(9, over); c.seed = k * 733; for (const id of ['snack_shack', 'driving_range', 'bev_cart']) c.unlocks[id] = 'done'; for (const r of ['cook', 'range_hand', 'driver']) c.staff[r] = 1; c.staff.clerk = c.staff.starter = 1; c.staff[role] = st; c.sits = { seen: [['poach', c.shiftsFiled]] }; if (edit) edit(c);
    const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP); let n = 0; while (S.phase !== 'after') step(S, ctx); const e = endShift(S, ctx, c).result;
    for (const g of S.groups) if (g.tot) { n++; t.counter += g.wc; t.tee += g.wt; if (g.bev > 0) t.drinks++; } t.cash += e.cash + e.lessons; t.times += S.sheet.cap; t.want += wantedOf(S); t.extras += e.extras; t.slow += e.avgRoundS; } return t; };
  const steps = (role, over, edit) => [1, 2, 3].map(n => day(role, n, over, edit)), busy = { cart_barn: 10, parking: 10 };
  let d = steps('clerk'); assert.ok(d[1].counter < d[0].counter * 0.8, 'a Skilled clerk halves the line: ' + d.map(x => x.counter.toFixed(0))); assert.ok(d[2].want > d[1].want, 'an Expert clerk fills the phone book'); assert.ok(d[2].cash > d[1].cash);
  d = steps('starter', busy); assert.ok(d[1].tee < d[0].tee, 'a Skilled starter sends them off at once'); assert.ok(d[2].slow < d[1].slow && d[2].times > d[1].times, 'an Expert keeps them moving, and fits more times');
  d = steps('attendant'); assert.deepEqual([1, 2, 3].map(n => startShift(turfCourse(9, {}, c => { c.staff.attendant = n; }), CONFIG, MAP).fx.fleet), T.carts.map(k => fleetAt(CONFIG, 4) + k)); assert.ok(d[2].slow < d[0].slow);
  d = steps('cook'); assert.ok(d[1].extras > d[0].extras && d[2].extras > d[1].extras); d = steps('range_hand'); assert.ok(d[1].extras > d[0].extras && d[2].extras > d[1].extras);
  d = steps('driver', busy); assert.ok(d[1].extras >= d[0].extras && d[2].extras > d[1].extras, 'drinks: ' + d.map(x => x.extras));
  d = [1, 2, 3].map(n => lessonWorth(startShift(turfCourse(9, {}, c => { c.unlocks.driving_range = 'done'; }), CONFIG, MAP), CONFIG, 'pro', null, n).pay); assert.ok(d[1] > d[0] * 1.5 && d[2] > d[1] * 1.3);
  /* a Muni can buy the first step, and the second is a big decision */
  for (const r in CONFIG.economy.staff) { assert.ok(trainCost(CONFIG, r, 1) < trainCost(CONFIG, r, 2) / 10); assert.equal(trainCost(CONFIG, r, 3), 0); }
});
/* a course as version 42 saved it: ten levels, a Marshal, worn greens, a second club */
const oldSave = () => { const c = turfCourse(9); delete c.rules; c.cash = 1000; c.staff = { clerk: 10, starter: 4, greenskeeper: 3, cook: 2, attendant: 1, marshal: 5 };
  const who = (name, pot, fee) => ({ name, look: 3, hus: 3, foc: 3, cha: 3, gro: 3, hcp: 12, pot, fee, up: '', down: '' });
  c.crew = { clerk: who('Al B.', 10, 90), marshal: who('Mo K.', 6, 260) }; c.work = { clerk: 30, marshal: 9 }; c.posts = { marshal: 'paper' }; for (const h of c.holes) h.green = 12.5;
  c.away = clone(c); delete c.away.away; for (const k of ['schema', 'seed', 'name', 'shiftsFiled', 'records', 'wardrobe', 'miles', 'legacy']) delete c.away[k]; c.away.land = 'links'; c.away.cash = 50; c.away.posts = {}; c.away.staff = { marshal: 1, clerk: 1 }; c.away.crew = {}; return c; };
test('an old course comes over once: levels become steps with the change given back, the Marshal is paid back, and the first morning says so', () => {
  const T = CONFIG.economy.training, paid = (cost, l) => { let n = 0, k = cost; for (let i = 1; i < l; i++) { k *= T.was.train; n += Math.round(k / 5) * 5; } return n; }, ST = CONFIG.economy.staff;
  const c = migrateCourse(oldSave(), CONFIG, MAP); assert.ok(c);
  assert.deepEqual(c.staff, { clerk: 3, starter: 2, greenskeeper: 2, cook: 1, attendant: 1 }, 'what was paid buys the highest step it covers');
  const worth = (r, n) => { let t = 0; for (let i = 1; i < n; i++) t += trainCost(CONFIG, r, i); return t; };
  let back = 0; for (const [r, l] of [['clerk', 10], ['starter', 4], ['greenskeeper', 3], ['cook', 2]]) { const b = paid(ST[r].cost, l) - worth(r, c.staff[r]); assert.ok(b >= 0, r + ' loses nothing'); back += b; }
  back += 260 + T.was.ad + paid(T.was.marshal, 5) + CONFIG.recruit.methods.find(m => m.id === 'paper').cost;
  assert.equal(c.cash, 1000 + back); assert.equal(c.away.cash, 50 + T.was.marshal + T.was.ad); assert.deepEqual(c.away.staff, { clerk: 1 });
  assert.deepEqual(c.news, { back: back + T.was.marshal + T.was.ad, gone: true, steps: true });
  assert.ok(!JSON.stringify([c.staff, c.crew, c.posts, c.pools, c.work, c.away.staff]).includes('marshal')); assert.equal(c.crew.clerk.name, 'Al B.');
  /* only once, however often it is loaded */
  const cash = c.cash; migrateCourse(c, CONFIG, MAP); assert.equal(c.cash, cash); assert.equal(c.staff.clerk, 3);
  /* it plays, replays, and the line is told once */
  const p = play(c, CONFIG, makeBotOnce); assert.equal(p.end.result.stuck + p.end.result.cutOff, 0); assert.equal(p.end.course.news, undefined); assert.equal(p.end.course.rules, c.rules);
  assert.equal(replay(c, clone(p.S.log), CONFIG, MAP).result.checksum, p.end.result.checksum);
  /* every level a hire could have had is worth what was paid for it */
  for (const r in ST) for (let l = 1; l <= T.was.max; l++) { const q = toSteps({ staff: { [r]: l }, cash: 0 }, CONFIG); assert.equal(q.cash + worth(r, q.staff[r]), paid(ST[r].cost, l), r + ' level ' + l); assert.ok(q.staff[r] >= (l >= 7 ? 3 : l >= 3 ? 2 : 1)); }
  /* a course nobody trained on hears nothing */
  const calm = toSteps({ staff: { clerk: 1 }, cash: 5 }, CONFIG); assert.equal(calm.news, undefined); assert.equal(calm.cash, 5); assert.equal(newCourse(CONFIG, MAP, 1).news, undefined);
  /* yesterday's log with a Marshal in it still runs */
  const old = clone(c), log = [[5, 'buy', 'post', 'marshal:sign'], [6, 'buy', 'train', 'marshal'], [7, 'buy', 'train', 'starter'], [4000, 'end']]; const done = replay(old, log, CONFIG, MAP); assert.ok(done && !done.course.staff.marshal);
});
test('an old course\'s ladders come over once: holes keep the steps they paid for, buildings stand, and the change comes back in one line (the owner, 2026-12-22)', () => {
  const E = CONFIG.economy, W = E.merged, U = E.upgrades, paid = (cost, l) => { let n = 0, k = cost; for (let i = 1; i < l; i++) { n += Math.round(k / 5) * 5; k *= W.growth; } return n; }, worth = (id, l) => { let n = 0; for (let i = 1; i < l; i++) n += upgradeCost(CONFIG, id, i); return n; };
  const save = () => { const c = turfCourse(9); c.rules = 43; c.cash = 500; c.shapes = { 1: '1:0', 3: '-2:1', 9: 'x' }; for (const id of ['snack_shack', 'driving_range', 'bar', 'short_game']) c.unlocks[id] = 'done'; c.unlocks.grandstands = 'done';
    c.levels = { boots: 6, my_cart: 5, starter: 4, shop: 7, clubhouse: 3, shed: 4, cart_barn: 5, putting_green: 3, snack_shack: 8, driving_range: 2, bar: 5, short_game: 2, hole_1: 10, hole_2: 3, hole_4: 10, hole_5: 6, hole_9: 2 };
    c.away = clone(c); for (const k of ['schema', 'rules', 'seed', 'name', 'shiftsFiled', 'records', 'wardrobe', 'miles', 'legacy', 'away']) delete c.away[k]; c.away.land = 'links'; c.away.cash = 0; c.away.levels = { hole_12: 10 }; c.away.shapes = {}; return c; };
  const was = save(), c = migrateCourse(save(), CONFIG, MAP); let back = 2 * W.shape;
  for (const id in W.gone) back += paid(W.gone[id], was.levels[id] || 1);
  back += paid(W.go.boots, 6) + paid(W.go.my_cart, 5) - worth('go', c.levels.go);
  for (const n of [1, 2, 4, 5, 9]) { const id = 'hole_' + n, p = paid(W.hole[U[id].band], was.levels[id]), l = c.levels[id] || 1; assert.ok(p >= worth(id, l) && (l === 4 || p < worth(id, l + 1)), id + ' gets every step it paid for'); back += p - worth(id, l); }
  assert.equal(c.levels.hole_1, 4); assert.equal(c.levels.hole_4, 4, 'a hole at the top stays at the top'); assert.equal(c.away.levels.hole_12, 4);
  const far = paid(W.hole[1.5], 10) - worth('hole_12', 4); assert.equal(c.cash, 500 + back); assert.equal(c.away.cash, far); assert.deepEqual(c.news, { back: back + far, gone: false, steps: false, merged: true });
  for (const id of [...Object.keys(W.gone), ...Object.keys(W.go)]) assert.equal(c.levels[id], undefined, id); assert.equal(c.shapes, undefined); assert.equal(c.levels.shed, 4); assert.equal(c.levels.cart_barn, 5);
  assert.equal(c.levels.clubhouse, 7, 'the fee the shop used to raise is still raised');
  /* every building stands, as a step of its place, and the next one is on offer */
  const S = startShift(c, CONFIG, MAP), ctx = makeCtx(c, CONFIG, MAP); assert.equal(stepsUp(S, CONFIG, 'food'), 2); assert.equal(stepsUp(S, CONFIG, 'practice'), 3); assert.ok(shown(S, CONFIG, 'grounds')); assert.equal(placeCard(S, ctx, 'food').items.find(i => i.kind === 'build').id, 'halfway');
  assert.ok(S.fx.snack > 0 && S.fx.bar > 0 && S.fx.practice > 0);
  /* once */ const cash = c.cash; migrateCourse(c, CONFIG, MAP); assert.equal(c.cash, cash);
  const p = play(c, CONFIG, makeBotOnce); assert.equal(p.end.course.news, undefined); assert.equal(p.end.course.rules, E.halfway.rules); assert.equal(replay(c, clone(p.S.log), CONFIG, MAP).result.checksum, p.end.result.checksum);
  /* any level a hole could have had: worth what was paid, and garbage is worth nothing */
  for (const id of ['hole_1', 'hole_5', 'hole_18']) for (let l = 1; l <= 10; l++) { const q = toPlaces({ rules: 43, cash: 0, levels: { [id]: l } }, CONFIG); assert.equal(q.cash + worth(id, q.levels[id] || 1), paid(W.hole[U[id].band], l)); assert.equal(q.levels[id] || 1, l === 10 ? 4 : q.levels[id] || 1); }
  const bad = toPlaces({ rules: 43, cash: 5, levels: { boots: 'x', bar: -3, hole_4: 1e9 }, shapes: 'no' }, CONFIG); assert.equal(bad.levels.hole_4, 4); assert.equal(bad.levels.boots, undefined);
  const calm = toPlaces({ rules: 43, cash: 5, levels: { shed: 2 } }, CONFIG); assert.equal(calm.news, undefined); assert.equal(calm.cash, 5);
  /* a day filed under the old rules, with things in it nobody sells now, still replays */
  const done = replay(c, [[5, 'buy', 'up', 'boots'], [6, 'buy', 'up', 'snack_shack'], [7, 'shape', 1, '1:0'], [4000, 'end']], CONFIG, MAP); assert.ok(done && done.course.levels.boots === undefined);
});
test('a busy course and a grand one earn about the same by different means, and the middle earns less than either (the owner, 2026-12-22)', () => {
  const run = (n, tier, price, lv) => { let cash = 0, rounds = 0, rev = 0, k = 0; for (let seed = 1; seed <= 4; seed++) { let c = turfCourse(n, Object.assign({ shop: 5, shed: 5 }, lv)); c.seed = seed * 77; c.tier = tier; c.price = price; for (const id of ['snack_shack', 'driving_range'].concat(tier === 'muni' ? [] : ['bar'])) c.unlocks[id] = 'done'; for (const r in { clerk: 1, starter: 1, greenskeeper: 1, attendant: 1, cook: 1, range_hand: 1 }) c.staff[r] = 2;
      for (let d = 0; d < 6; d++) { c.regs = {}; c.sits = { seen: [] }; const p = play(c, CONFIG, () => {}); if (d > 2) { k++; cash += p.end.result.cash; rounds += p.end.result.rounds; rev += p.end.result.stars; } c = p.end.course; } } return { cash: cash / k, rounds: rounds / k, stars: rev / k }; };
  for (const [n, tier] of [[6, 'muni'], [9, 'public']]) { const busy = run(n, tier, -1, { cart_barn: 10, parking: 10, clubhouse: 5, gardens: 5 }), mid = run(n, tier, 0, { cart_barn: 5, parking: 5, clubhouse: 5, gardens: 5 }), grand = run(n, tier, 2, { cart_barn: 1, parking: 1, clubhouse: 10, gardens: 10 });
    assert.ok(grand.cash > busy.cash * 0.8 && grand.cash < busy.cash * 1.25, tier + ': grand ' + grand.cash + ', busy ' + busy.cash); assert.ok(mid.cash < Math.min(grand.cash, busy.cash), 'the middle: ' + mid.cash); assert.ok(grand.rounds < busy.rounds * 0.6 && grand.stars > busy.stars); }
  /* and the fee is a choice: each course does best at its own end, and the other end is clearly worse (the owner, 2026-12-23) */
  { const lv = { busy: { cart_barn: 10, parking: 10, clubhouse: 3, gardens: 3 }, grand: Object.assign({ cart_barn: 3, parking: 3, clubhouse: 10, gardens: 10, shed: 10 }, ...Array.from({ length: 9 }, (_, i) => ({ ['hole_' + (i + 1)]: 4 }))) };
    const b = [-2, 0, 2].map(p => run(9, 'public', p, lv.busy).cash), g = [-2, 0, 2].map(p => run(9, 'public', p, lv.grand).cash); assert.ok(b[0] > b[1] * 1.1 && b[0] > b[2] * 1.3, 'busy: ' + b); assert.ok(g[2] > g[1] * 1.1 && g[2] > g[0] * 1.1, 'grand: ' + g); }
  /* prestige is only worth money when it is quiet: the same name in a crowd adds nothing */
  const N = CONFIG.economy.prestige; assert.equal(quietAt(CONFIG, N.calm), 1); assert.equal(quietAt(CONFIG, N.crowd), 0);
  const c = turfCourse(9, { clubhouse: 10, gardens: 10 }), S = startShift(c, CONFIG, MAP); assert.equal(S.quiet, 1, 'the usual fee never asks'); const d = clone(c); d.price = 2; const D = startShift(d, CONFIG, MAP), st = priceOf(CONFIG, 2); assert.ok(Math.abs(D.fx.feeAll / S.fx.feeAll - (st.fee + st.grand * prestigeOf(D, CONFIG) * D.quiet)) < 1e-9);
});
test('nobody is a Marshal any more: no job, no place, no station, no words', () => {
  assert.ok(!CONFIG.economy.staff.marshal && !CONFIG.economy.places.marshal && !CONFIG.recruit.perks.marshal && !MAP.places.marshal && !CONFIG.shift.rings.hurry);
  for (const f of ['main.js', 'render.js', 'map.js', 'links.js', 'story.js', 'index.html', 'bot.js', 'input.js', 'land.js']) assert.ok(!/marshal/i.test(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')), f + ' still names a Marshal');
  assert.ok(Object.keys(CONFIG.economy.staff).length - 1 >= CONFIG.milestones.list.find(m => m.id === 'staff').at, 'a full staff can still be reached');
});
test('a Short hole is quicker, less waiting behind it, and no other hole pays for it', () => {
  const run = lay => { const T = { wait: 0, play: 0, n: 0 }; for (let k = 1; k <= 25; k++) { const c = turfCourse(6, { cart_barn: 8, parking: 8 }); c.seed = k * 77; if (lay) c.layouts = { 4: lay, 5: 'classic', 6: lay }; const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP); T.k = S.paceK;
    while (S.phase !== 'after') { step(S, ctx); for (const g of S.groups) if (g.st === 'teeWait' && g.hi > 0) T.wait++; else if (g.st === 'play' && (g.ord === 4 || g.ord === 6)) T.play++; } T.n += S.tally.rounds; } T.wait /= T.n; T.play /= T.n; return T; };
  const usual = run('classic'), short = run('short'); assert.equal(short.k, usual.k, 'the other holes play as they did'); assert.ok(short.play < usual.play * 0.92 && short.wait < usual.wait * 0.8, 'waits ' + short.wait + ' against ' + usual.wait);
  assert.ok(run('signature').k <= usual.k);
});

/* ---- signature holes (the owner, 2026-12-23) ---- */
const SIG = CONFIG.economy.signature;
/* a Tour Stop with all eighteen open and every hole's three steps built */
function famous(seed, over) {
  const c = unstaffed(CONFIG, MAP, seed); c.tier = 'tour'; c.stars = 4.7; c.shiftsFiled = 200; c.days = 200; c.take = 20000; c.cash = 5000000; c.miles = CONFIG.milestones.list.map(m => m.id);
  for (const h of c.holes) { h.open = true; h.green = 88; c.unlocks['hole_' + h.ord] = 'done'; c.levels['hole_' + h.ord] = 4; }
  for (const id in CONFIG.economy.pads) c.unlocks[id] = 'done'; c.levels.cart_barn = 9; c.levels.shed = 8; c.levels.clubhouse = 8;
  for (const r of ['clerk', 'starter', 'greenskeeper', 'attendant', 'cook', 'range_hand', 'driver']) c.staff[r] = 3;
  c.sits = { seen: CONFIG.situations.list.map(x => [x.id, 200]) }; return Object.assign(c, over);
}
/* the day with nobody at the controls, up to the evening */
function evening(c) { const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP); while (S.phase !== 'after') step(S, ctx); return { S, ctx }; }
const buySig = (S, ctx, ord) => { const at = MAP.places['hole_' + ord]; for (let i = 0; i < 900 && placeAt(S, ctx) !== 'hole_' + ord; i++) { if (!S.player.go) command(S, 'goto', at.x, at.y); step(S, ctx); } command(S, 'buy', 'sig', 'hole_' + ord); step(S, ctx); };
const finishDay = (S, ctx, c) => { command(S, 'end'); while (!S.done) step(S, ctx); return endShift(S, ctx, c); };
const sigItem = (S, ctx, ord) => placeCard(S, ctx, 'hole_' + ord).items.find(i => i.kind === 'sig');

test('a signature hole is offered only on a hole with its three steps, after hours, from its chapter, and one at a time', () => {
  const c = famous(3); c.levels.hole_5 = 3; const { S, ctx } = evening(c);
  assert.equal(sigItem(S, ctx, 5), undefined, 'two steps are not enough');
  assert.ok(sigItem(S, ctx, 7).can);
  { const cash = S.cash; command(S, 'buy', 'sig', 'hole_7'); step(S, ctx); assert.equal(S.cash, cash, 'only from its own pad'); assert.equal(S.sig.ord, 0); }
  const cash = S.cash, cost = sigItem(S, ctx, 7).cost, named = sigItem(S, ctx, 7).title; buySig(S, ctx, 7);
  assert.equal(cost, SIG.cost); assert.equal(S.cash, cash - cost); assert.deepEqual(S.sig, { own: [], ord: 7, left: SIG.days, names: { 7: named } });
  assert.equal(sigItem(S, ctx, 8).why, 'busy'); assert.ok(!sigItem(S, ctx, 8).can); const after = S.cash; buySig(S, ctx, 8); assert.equal(S.cash, after); assert.equal(S.sig.ord, 7);
  /* its card stops selling a layout or a design, and nobody books a tournament onto a course with a hole missing */
  for (const k of ['tourney', 'champ']) assert.equal(placeCard(S, ctx, 'clubhouse').items.find(i => i.kind === k).shut, 7);
  const early = evening(famous(3, { tier: 'club' })); assert.equal(sigItem(early.S, early.ctx, 7).why, 'tier'); assert.ok(!sigItem(early.S, early.ctx, 7).can);
  const booked = evening(famous(3, { tourney: { next: 202, n: 0, last: 0, big: 0, bn: 0, bl: 0 } })); assert.equal(sigItem(booked.S, booked.ctx, 7).why, 'tourney');
  const day = startShift(c, CONFIG, MAP); assert.equal(sigItem(day, makeCtx(c, CONFIG, MAP), 7).why, 'day');
});

test('a signature hole: the price rises, the days count down, it opens as it said, and it pays for good', () => {
  for (let n = 1; n < 18; n++) assert.ok(sigCost(CONFIG, n) > sigCost(CONFIG, n - 1));
  let c = famous(4); const first = evening(c); const named = sigItem(first.S, first.ctx, 12).title; buySig(first.S, first.ctx, 12); const day = opensOn(first.S); let end = finishDay(first.S, first.ctx, c); c = end.course;
  for (let d = SIG.days; d >= 1; d--) {
    assert.deepEqual(c.sig, { own: [], ord: 12, left: d, names: { 12: named } }); const x = evening(c);
    assert.equal(x.S.shut, 12); assert.equal(x.S.tally.stuck, 0); assert.equal(x.S.tally.cutOff, 0); assert.ok(x.S.tally.rounds > 5); assert.equal(x.S.trod[12], 0, 'nobody plays a closed hole'); assert.equal(x.S.tally.low, 0, 'and no course record on seventeen');
    assert.equal(opensOn(x.S), day); assert.ok(x.S.goal < 20000 * 1.25 * (1 - SIG.off));
    end = finishDay(x.S, x.ctx, c); assert.equal(end.result.shut, 12); c = end.course;
  }
  assert.equal(end.result.sig, 12); assert.deepEqual(c.sig, { own: [12], ord: 0, left: 0, names: { 12: named } }); assert.equal(c.shiftsFiled + 1, day); assert.ok(c.holes[11].green >= 90);
  /* the fee and the prestige it was sold on */
  const with1 = startShift(c, CONFIG, MAP), without = startShift(Object.assign(clone(c), { sig: undefined }), CONFIG, MAP), closed = startShift(Object.assign(clone(c), { sig: { own: [], ord: 12, left: 1 } }), CONFIG, MAP), ctx = makeCtx(c, CONFIG, MAP);
  const up = CONFIG.economy.upgrades.hole_12, part = CONFIG.economy.feePerHole * (1 + up.fee * 3) * CONFIG.economy.tiers.tour.fee * with1.fx.feeAll;
  assert.ok(Math.abs(feeOf(with1, ctx) - feeOf(without, ctx) - part * (SIG.pays - 1)) < 1e-9); assert.ok(Math.abs(prestigeOf(with1, CONFIG) - prestigeOf(without, CONFIG) - SIG.pres) < 1e-9);
  const pf = S => (S.pg >= CONFIG.economy.practiceMinCondition ? S.fx.practice : 0); assert.ok(Math.abs((feeOf(closed, ctx) - pf(closed)) / (feeOf(without, ctx) - pf(without)) - (1 - SIG.off)) < 1e-9);
  const e = evening(c); assert.equal(sigItem(e.S, e.ctx, 8).cost, sigCost(CONFIG, 1)); assert.ok(sigItem(e.S, e.ctx, 12).done);
});

test('any hole can be closed, the first tee and the tenth too: nobody is stuck, nobody plays it, and the replay agrees', () => {
  for (const ord of [1, 2, 9, 10, 17, 18]) for (const days of [1]) {
    const c = famous(30 + ord, { sig: { own: [3, 5], ord, left: days } }), { S, ctx, end } = play(c);
    assert.equal(end.result.stuck, 0, 'hole ' + ord); assert.equal(end.result.cutOff, 0); assert.ok(end.result.walkOffs <= 3, 'hole ' + ord + ' walk offs ' + end.result.walkOffs);
    for (const g of S.groups) if (g.tot) { const at = ctx.route.plan.indexOf(ord), all = g.n || 18, met = (at - g.s + 18) % 18 < all; assert.equal(g.scores.length, all - (met ? 1 : 0)); assert.equal(leftOf(S, Object.assign({}, g, { hi: 0 }), ctx), g.scores.length); }
    for (const plain of [false, true]) assert.equal(replay(c, S.log, CONFIG, MAP, 0, plain).result.checksum, end.result.checksum, 'hole ' + ord + (plain ? ' the slow way' : ''));
    assert.equal(end.result.sig, ord);
  }
});

test('the bot buys signature holes, and a day with the purchase in it replays', () => {
  let c = famous(9, { cash: 130000 }); for (const id in CONFIG.economy.upgrades) c.levels[id] = CONFIG.economy.upgrades[id].max || CONFIG.economy.upgradeMax; for (const r in c.staff) c.staff[r] = 3;
  const { S, end } = play(c); assert.ok(S.log.some(e => e[1] === 'buy' && e[2] === 'sig'), 'nothing else was for sale'); assert.ok(end.course.sig.ord > 0);
  const again = replay(c, S.log, CONFIG, MAP); assert.equal(again.result.checksum, end.result.checksum); assert.deepEqual(again.course.sig, end.course.sig);
  /* with a chapter still to buy, that is what is saved for */
  const poor = famous(9, { tier: 'club', cash: 130000 }), e = evening(poor), n = nextSpend(e.S, e.ctx); assert.ok(!n.big || n.big.it.kind !== 'sig');
});

test('a signature hole keeps the name it was bought with, and one from before names were kept is called what it always was', () => {
  const had = [[5, 'home', 1, 'Quiet Thunder'], [5, 'home', 12, 'Paper Boat'], [87, 'home', 2, 'The Long Goodnight'], [541, 'links', 9, 'Blackberry Jam']];
  assert.ok(SIG.names.length >= 60); assert.equal(SIG.was.length, 40);
  for (const n of SIG.names) { const w = n.split(' ').length; assert.ok(w >= 2 && w <= 4 && n.length <= 20, n); assert.ok(!SIG.was.includes(n), n + ' was on the old list, so two holes could share it'); }
  for (const [seed, land, ord, was] of had) assert.equal(sigName(CONFIG, seed, land, ord, { own: [ord], ord: 0, left: 0 }), was, 'the name version 46 gave it');
  /* a save from 46 with one hole made and one being made: both keep their names, and the next one bought is from the new list and stays */
  let c = migrateCourse(famous(5, { sig: { own: [1], ord: 12, left: 1 } }), CONFIG, MAP); const name = (v, o) => sigName(CONFIG, v.seed, v.land || 'home', o, v.sig);
  assert.equal(name(c, 1), 'Quiet Thunder'); assert.equal(name(c, 12), 'Paper Boat');
  { const x = evening(c); c = finishDay(x.S, x.ctx, c).course; } assert.equal(name(c, 12), 'Paper Boat'); assert.equal(c.sig.names, undefined);
  const e = evening(c), sold = sigItem(e.S, e.ctx, 7).title; assert.ok(SIG.names.includes(sold)); buySig(e.S, e.ctx, 7); assert.equal(sigItem(e.S, e.ctx, 7).title, sold); c = finishDay(e.S, e.ctx, c).course;
  const other = clone(CONFIG); other.economy.signature.names = other.economy.signature.names.slice().reverse();
  assert.equal(sigName(other, c.seed, 'home', 7, c.sig), sold, 'a new list renames nothing'); assert.equal(name(c, 1), 'Quiet Thunder'); assert.equal(name(migrateCourse(clone(c), CONFIG, MAP), 7), sold);
  /* only a hole it has, and only words */
  assert.deepEqual(sigOf({ own: [3], ord: 0, left: 0, names: { 3: 'Tell No One', 4: 'Bring a Boat', 9: 7 } }, CONFIG), { own: [3], ord: 0, left: 0, names: { 3: 'Tell No One' } }); assert.equal(sigOf({ own: [3], names: { 3: 'x'.repeat(41) } }, CONFIG).names, undefined);
});

test('a signature hole has a made up name of its own, and a save from before has none', () => {
  assert.equal(new Set(SIG.names).size, SIG.names.length);
  for (let seed = 1; seed < 200; seed += 7) { const all = new Set(); for (const land of ['home', 'links']) for (let o = 1; o <= 18; o++) all.add(sigName(CONFIG, seed, land, o)); assert.equal(all.size, 36, 'no two holes share a name'); }
  const old = famous(5); delete old.sig; const before = clone(old), c = migrateCourse(clone(old), CONFIG, MAP); assert.deepEqual(c.sig, { own: [], ord: 0, left: 0 });
  assert.equal(play(before).end.result.cash, play(c).end.result.cash);
  assert.deepEqual(sigOf({ own: [3, 3, 40, 'x', 9], ord: 9, left: 2 }, CONFIG), { own: [3, 9], ord: 0, left: 0 }); assert.deepEqual(sigOf({ own: [3], ord: 9, left: 99 }, CONFIG), { own: [3], ord: 9, left: SIG.days });
  /* the club you are not at: its crew carries on */
  const two = famous(6, { legacy: 1 }); const far = famous(6, { land: 'links', gm: 1, sig: { own: [], ord: 4, left: 2 } }); delete far.away; two.away = far;
  const one = play(two).end.course; assert.deepEqual(one.away.sig, { own: [], ord: 4, left: 1 }); assert.deepEqual(play(one).end.course.away.sig, { own: [4], ord: 0, left: 0 });
});

/* ---- A CARD SAYS WHAT THE DAY WILL DO (2026-12-24). A few grown courses, bot played, on their evenings: what a card reads for tomorrow against tomorrow ---- */
const evenings = (() => { let got = null; return () => { if (got) return got; got = [];
  for (const [seed, days] of [[541, [16, 45, 70, 110, 170, 215]], [1082, [30, 95, 190]]]) { let c = unstaffed(CONFIG, MAP, seed);
    for (let d = 1; d <= days[days.length - 1]; d++) { const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP), bot = makeBot(); while (S.phase !== 'after') { bot(S, ctx); step(S, ctx); }
      if (days.includes(d)) got.push({ c: clone(c), log: clone(S.log), tick: S.tick });
      while (!S.done) { bot(S, ctx); step(S, ctx); } c = endShift(S, ctx, c).course; } }
  return got; }; })();
const calmCfg = Object.assign({}, CONFIG, { events: Object.assign({}, CONFIG.events, { chance: 0 }), situations: Object.assign({}, CONFIG.situations, { chance: 0 }) });
const back = e => { const c = clone(e.c), r = resume(c, clone(e.log), e.tick, CONFIG, MAP); r.S.cash = 5e7; return { c, S: r.S, ctx: r.ctx }; };
const nextDay = (e, cfg = calmCfg) => { const c = endShift(e.S, e.ctx, e.c).course; return { c, S: startShift(c, cfg, MAP), ctx: makeCtx(c, cfg, MAP) }; };
const buyAt = (e, pid, kind, id) => { const at = MAP.places[pid]; Object.assign(e.S.player, { x: at.x, y: at.y, vx: 0, vy: 0, go: false, mode: 'walk' }); const cash = e.S.cash; command(e.S, 'buy', kind, id); step(e.S, e.ctx); return cash - e.S.cash; };
const c2 = v => Math.round(v * 100);

test('a card is true: the round, the dues, the prestige and what golfers spend after a purchase are what the next day charges', () => {
  let n = 0;
  for (const e0 of evenings()) for (const price of [0, 2]) {
    const probe = back(e0), up = [];
    for (const pid in CONFIG.economy.places) if (shown(probe.S, CONFIG, pid)) for (const it of placeCard(probe.S, probe.ctx, pid, true).items) if (it.kind === 'up' && it.can) up.push([pid, it.id, it.level + 1]);
    for (const [pid, id, l] of up.filter((_, i) => i % 3 === n % 3 || ['clubhouse', 'lounge', 'first_tee', 'shop'].includes(up[i][1]))) {
      const e = back(e0); command(e.S, 'price', price); step(e.S, e.ctx); const m = tomorrowOf(e.S, e.ctx, e.c), T = tomorrowOf(e.S, e.ctx, e.c, { buy: { levels: { [id]: l } } }).S;
      const said = { fee: c2(feeOf(T, m.ctx)), pres: Math.round(prestigeOf(T, CONFIG) * 100), dues: duesOf(m.S, CONFIG, id === 'lounge' ? l : 0), shop: c2(T.fx.shop), field: T.fx.field, checkin: T.fx.checkin.toFixed(2) };
      assert.ok(buyAt(e, pid, 'up', id) > 0, id + ' was bought'); const d = nextDay(e);
      const got = { fee: c2(feeOf(d.S, d.ctx)), pres: Math.round(prestigeOf(d.S, CONFIG) * 100), dues: duesOf(d.S, CONFIG), shop: c2(d.S.fx.shop), field: d.S.fx.field, checkin: d.S.fx.checkin.toFixed(2) };
      assert.deepEqual(got, said, 'day ' + d.S.no + ' ' + id + ' at fee ' + price); n++;
    }
  }
  assert.ok(n > 30, n + ' purchases');
});
test('a card is true: a tournament pays at the gates and to enter what its card said, costs what it asked, and so does the Championship', () => {
  let n = 0;
  for (const e0 of evenings()) for (const kind of ['tourney', 'champ']) {
    const e = back(e0); if (kind === 'champ' && tierRank(CONFIG, e.S.tierDay) < tierRank(CONFIG, CONFIG.championship.tier)) continue;
    if (kind === 'champ') for (const id of CONFIG.championship.needs) e.S.pads[id].st = 'done'; e.S.sig.ord = e.S.sig.left = 0;
    const it = placeCard(e.S, e.ctx, 'clubhouse').items.find(i => i.kind === kind); if (!it.can) continue;
    assert.equal(buyAt(e, 'clubhouse', kind, 'host'), it.cost); const { c } = nextDay(e), p = play(c, calmCfg), t = p.S.tally;
    assert.equal(p.S.usual, it.pays.usual, 'the usual day the card used is the one the morning uses'); assert.equal(t.gate, it.pays.gate);
    if (!p.end.result.walkOffs) assert.ok(Math.abs(t.fees - it.pays.entry) <= p.S.groups.length, kind + ' day ' + p.S.no + ': the field paid ' + t.fees + ', the card said ' + it.pays.entry);
    if (kind === 'champ') assert.equal(p.end.result.tourney.champ.bonus, p.end.result.tourney.champ.great ? it.pays.bonus : 0); n++;
  }
  assert.ok(n >= 6, n + ' tournaments');
});
test('a card is true: a step up says the round and the dues the first morning charges, and the fee picker the round and the crowd of every step', () => {
  let ups = 0;
  for (const e0 of evenings()) {
    { const e = back(e0), it = placeCard(e.S, e.ctx, 'clubhouse').items.find(i => i.kind === 'tier' && !i.done);
      if (it) { e.S.stars = Math.max(e.S.stars, it.stars); const go = placeCard(e.S, e.ctx, 'clubhouse').items.find(i => i.kind === 'tier' && !i.done);
        if (go.can) { const m = tomorrowOf(e.S, e.ctx, e.c), T = tomorrowOf(e.S, e.ctx, e.c, { buy: { tier: it.id } }).S, fee = c2(feeOf(T, m.ctx)), dues = duesOf(T, CONFIG); buyAt(e, 'clubhouse', 'tier', it.id); const d = nextDay(e); assert.equal(d.S.tierDay, it.id); assert.equal(c2(feeOf(d.S, d.ctx)), fee); assert.equal(duesOf(d.S, CONFIG), dues); if (d.S.members) assert.equal(d.S.tally.dues, d.S.members * dues); ups++; } } }
    const list = priceList(back(e0).S, back(e0).ctx, back(e0).c);
    for (const x of list) { const e = back(e0); command(e.S, 'price', x.step); step(e.S, e.ctx); e.S.tourney.next = 0; const d = nextDay(e); assert.equal(Math.round(feeOf(d.S, d.ctx)), x.fee, 'day ' + d.S.no + ' ' + x.name); assert.equal(d.S.groups.filter(g => g.st === 'sched').length, x.groups); assert.equal(d.S.sheet.cap, x.cap); }
  }
  assert.ok(ups >= 2, ups + ' steps up');
});
test('a card is true: what a golfer spends at each building is the day\'s own number, the charm of whoever runs it in it', () => {
  for (const e of evenings()) { const { S } = nextDay(back(e)), up = id => S.pads[id].st === 'done', F = S.fx, near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, m + ' ' + a + ' ' + b);
    if (up('snack_shack')) near(eachSpends(S, CONFIG, 'snack_shack'), F.snack, 'snack'); if (up('bar')) near(eachSpends(S, CONFIG, 'bar'), F.bar, 'bar'); if (up('driving_range')) near(eachSpends(S, CONFIG, 'driving_range'), F.range, 'range');
    if (up('putting_green')) near(eachSpends(S, CONFIG, 'putting_green') + (up('short_game') ? eachSpends(S, CONFIG, 'short_game') : 0), F.practice, 'practice'); }
});

test('a tournament scales with the course: a good day and never four, and the Championship is the best day a course can have', () => {
  const T = CONFIG.tourney, C = CONFIG.championship, S = startShift(newCourse(CONFIG, MAP, 5), CONFIG, MAP), a = tourneyPay(S, CONFIG, false, 1000), b = tourneyPay(S, CONFIG, false, 40000);
  assert.equal(b.entry, a.entry * 40); assert.equal(tourneyCost(CONFIG, 40000), tourneyCost(CONFIG, 1000) * 40);
  const net = [], big = [];
  for (const e0 of evenings()) { const base = back(e0); if (base.S.no < 60) continue; const usual = usualNext(base.S, CONFIG);
    for (const kind of ['tourney', 'champ']) { const e = back(e0); if (kind === 'champ') { if (e.S.tierDay !== C.tier) continue; for (const id of C.needs) e.S.pads[id].st = 'done'; } e.S.sig.ord = e.S.sig.left = 0; e.S.event = ''; e.S.tourney.last = e.S.tourney.bl = 0;
      const it = placeCard(e.S, e.ctx, 'clubhouse').items.find(i => i.kind === kind); buyAt(e, 'clubhouse', kind, 'host'); const { c } = nextDay(e), r = play(c, calmCfg).end.result;
      (kind === 'champ' ? big : net).push((r.cash + r.bonus + r.gate + (r.tourney.champ ? r.tourney.champ.bonus : 0) - it.cost) / usual); } }
  assert.ok(net.length >= 4 && net.every(v => v > 1 && v < 3), 'tournaments, in usual days after their price: ' + net.map(v => v.toFixed(2)));
  assert.ok(big.length >= 2 && big.every(v => v > Math.max(...net)), 'the Championship: ' + big.map(v => v.toFixed(2)));
});

test('a chapter says what it opens, read off the config: everything that waits for it, once, and nothing that does not', () => {
  const E = CONFIG.economy, all = {}; for (const t in E.tiers) all[t] = opensAt(CONFIG, t).map(v => v.name);
  for (const pid in E.places) { const pl = E.places[pid], t = pl.chapter || (pl.reveal && pl.reveal.tier); if (t && !/^hole_/.test(pid)) assert.ok(all[t].includes(pl.name), pl.name); }
  for (const id in E.upgrades) if (E.upgrades[id].tier) assert.ok(all[E.upgrades[id].tier].includes(E.upgrades[id].name), id);
  for (const id in E.pads) { const p = E.pads[id]; if (p.chapter && p.kind !== 'hole') assert.ok(all[p.chapter].includes(p.name), id); }
  assert.ok(all.semi.includes('Holes 10 to 18')); assert.ok(all.tour.includes(CONFIG.championship.name) && all.tour.includes('signature holes') && all.tour.some(v => /second club/.test(v)));
  assert.deepEqual(all.muni, []); for (const t in all) { assert.equal(new Set(all[t]).size, all[t].length); if (t !== 'muni') assert.ok(opensAt(CONFIG, t)[0].at in E.places, t + ' has a place to go and see'); }
});

test('a tournament\'s name takes one article, whatever it is called', () => {
  for (const n of CONFIG.tourney.names.concat(CONFIG.championship.name)) { assert.ok(!/the the/i.test('wins ' + the(n))); assert.ok(/\bthe /i.test(the(n))); assert.ok(!/^the /i.test(bareName(n))); }
  assert.equal(the('Spring Classic'), 'the Spring Classic'); assert.equal(the('The Championship'), 'The Championship');
});

test('a lost day is blamed on what cost it: the fee, a walk off, a sale, a closed hole, and too few golfers only when nothing else did', () => {
  const plain = () => { const c = newCourse(CONFIG, MAP, 3); Object.assign(c, { shiftsFiled: 61, days: 61, stars: 4, take: 5000, tier: 'public' }); for (const h of c.holes) if (h.ord < 10) { h.open = true; h.green = 92; c.unlocks['hole_' + h.ord] = 'done'; } for (const r of ['clerk', 'starter', 'greenskeeper']) c.staff[r] = 3; return c; };
  const top = CONFIG.price.steps.length - 1 - CONFIG.price.std, dear = plain(); dear.price = top;
  const d = play(dear, calmCfg, () => {}); assert.ok(d.S.away > 0); const l = lossOf(d.S, d.ctx); assert.equal(l[0].why, 'fee', JSON.stringify(l)); assert.equal(l[0].n, d.S.away);
  const u = play(plain(), calmCfg, () => {}), ul = lossOf(u.S, u.ctx); assert.ok(!ul.some(x => x.why === 'fee' || x.why === 'shut' || x.why === 'sale'), JSON.stringify(ul));
  /* a closed hole: the round and the goal are the same share lower, so it is named after anything that really cost money, and before "too few" */
  const shut = plain(); shut.sig = { own: [], ord: 3, left: 2 }; const h = play(shut, calmCfg, () => {}), hl = lossOf(h.S, h.ctx); assert.ok(hl.some(x => x.why === 'shut' && x.n === 3 && x.cost === 0)); const F = plain(), A = startShift(F, calmCfg, MAP), B = startShift(shut, calmCfg, MAP);
  assert.equal(B.goal, goalFor(CONFIG, 5000, 0, 0, '', CONFIG.economy.signature.off)); assert.ok(B.goal < A.goal);
  /* nobody at the counter: the walk offs come first, counted in golfers */
  const none = plain(); none.staff = {}; const w = play(none, calmCfg, () => {}), wl = lossOf(w.S, w.ctx); assert.equal(wl[0].why, 'counter'); assert.equal(wl[0].n, w.S.notes.filter(x => x.why === 'counter').reduce((a, x) => a + x.size, 0));
});
