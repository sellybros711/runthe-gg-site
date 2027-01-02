/* THE HALFWAY HOUSE IS A STOP (the owner, 2026-12-24): a group walks or drives to it between two back nine holes, waits to be served, pays and goes on.
   Nobody in time and the sale is lost. Held on both properties. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../config.js';
import { MAP } from '../map.js';
import { newCourse, startShift, makeCtx, step, endShift, replay, command, goalOf, handsFree, crewed, isRaw, crewFx, eachSpends, halfwayLost, lossOf, bringForward, migrateCourse, staffRoster, trainCost, moodOf } from '../sim.js';
import { toCourse } from '../../functions/_course/api.js';
import { late, built } from './stage.mjs';

const E = CONFIG.economy, T = CONFIG.golfers.types, TICK = CONFIG.shift.tick, clone = o => JSON.parse(JSON.stringify(o));
const who = o => Object.assign({ name: 'Al B.', look: 1, hus: 3, foc: 3, cha: 3, gro: 3, hcp: 15, pot: 8, fee: 0, up: '', down: '' }, o);
/* a grown course with the window run by nobody ('none'), somebody in training ('raw') or a hire; everybody else is there */
const grown = (land, how, step = 1) => { const c = late(land, step); if (how === 'none') delete c.staff.grill; if (how === 'raw') { c.staff.grill = 1; c.crew.grill = who({ raw: 1 }); } return c; };
/* the day, told of every stop: { g, at: the hole just played, next, wait, served, took: what it paid, way } */
function day(c, each) {
  const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP), stops = [], on = {};
  while (S.phase !== 'after') {
    const was = S.groups.map(g => [g.st, g.ord]), x0 = S.tally.extras; if (each) each(S, ctx); step(S, ctx);
    S.groups.forEach((g, i) => { const [st, ord] = was[i] || ['', 0];
      if (g.st === 'toHalfway' && st !== 'toHalfway') { on[g.id] = { g, at: ord, next: g.ord, wait: 0, path: g.path, t: S.tick, open: S.phase === 'open' }; stops.push(on[g.id]); }
      if (g.st === 'halfway' && st !== 'halfway') { on[g.id].walk = (S.tick - on[g.id].t) / TICK; on[g.id].x = g.x; on[g.id].y = g.y; on[g.id].t = S.tick; }
      if (st === 'halfway' && g.st !== 'halfway') { const o = on[g.id]; o.wait = (S.tick - o.t) / TICK; o.served = !g.mh; o.took = S.tally.extras - x0; o.to = g.st; } });
  }
  command(S, 'end'); while (!S.done) step(S, ctx); return { S, ctx, stops, end: endShift(S, ctx, c) };
}

for (const land of ['', 'links']) test('a hire at the window: every group that comes by stops once, is served in seconds, pays and plays on: ' + (land || 'home'), () => {
  const d = day(grown(land, 'hire')), { S, ctx, stops } = d, spot = ctx.map.halfway.spot, x = S.cx.grill, normal = x.delay + CONFIG.shift.rings.halfway / x.pace;
  assert.ok(normal >= 5 && normal <= 8, 'served in 5 to 8 seconds, not ' + normal); assert.ok(stops.length >= 8, stops.length + ' stops');
  assert.equal(new Set(stops.map(o => o.g.id)).size, stops.length, 'nobody stops twice');
  for (const o of stops) { assert.ok(o.at >= 10 && o.next >= 10, 'between two back nine holes'); assert.equal(o.x, spot.x); assert.equal(o.y, spot.y); assert.ok(o.walk < 6, 'a short way: ' + o.walk); assert.equal(o.to, 'toNext'); if (o.served) { assert.ok(o.took >= Math.round(o.g.size * S.fx.halfway * T[o.g.type].spend) && o.took > 0, 'it paid'); assert.equal(o.g.mh, 0); } }
  assert.ok(stops.filter(o => o.served).length >= stops.length * 0.85, 'a hire keeps up'); assert.ok(stops.some(o => Math.abs(o.wait - normal) < 0.31), 'and a group that finds nobody ahead of it waits just that');
  assert.equal(S.tally.stuck + S.tally.cutOff, 0); for (const g of S.groups) if (g.tot && g.scores.length === 18) assert.ok(stops.some(o => o.g === g), 'a full round always passes it');
  for (const plain of [false, true]) assert.equal(replay(grown(land, 'hire'), clone(S.log), CONFIG, MAP, 0, plain).result.checksum, d.end.result.checksum);
});

test('it has a place on both properties: off every hole, clear of its own walls, and the way there and on crosses neither a hole nor a building', () => {
  for (const land of ['', 'links']) { const d = day(grown(land, 'hire')), m = d.ctx.map, H = m.halfway, at = m.late.halfway, B = built(m), half = 1;
    assert.ok(Math.hypot(H.ring.x - at.x, H.ring.y - at.y) < 5 && Math.hypot(H.ring.x - H.spot.x, H.ring.y - H.spot.y) < 5);
    for (const h of m.holes) for (let i = 1; i < h.line.length; i++) for (let k = 0; k <= 20; k++) { const a = h.line[i - 1], b = h.line[i], x = a.x + (b.x - a.x) * k / 20, y = a.y + (b.y - a.y) * k / 20; assert.ok(Math.hypot(at.x - x, at.y - y) > m.draw.fairwayHalf + 2.5, land + ' hole ' + h.ord + ' runs through it'); }
    for (const o of d.stops) for (const [from, way] of [[d.ctx.route.holes[o.at].green, [H.spot]], [H.spot, [d.ctx.route.holes[o.next].wait]]]) { assert.equal(o.path.length, 1, 'straight there'); const to = way[0]; for (let k = 0; k <= 40; k++) { const x = from.x + (to.x - from.x) * k / 40, y = from.y + (to.y - from.y) * k / 40; assert.ok(!B.some(b => x > b[0] - half && x < b[1] + half && y > b[2] - half && y < b[3] + half), (land || 'home') + ': through a building'); } } }
});

test('nobody at the window: they wait as long as they said, give up, the sale is lost, and the day says so', () => {
  const c = grown('', 'none'), d = day(c), S = d.S, gone = d.stops.filter(o => !o.served), L = halfwayLost(S, CONFIG); assert.ok(gone.length > 3);
  for (const o of gone) { assert.ok(Math.abs(o.wait - E.halfwayWaitS) < 0.21, 'they give it ' + E.halfwayWaitS + ' seconds'); assert.equal(o.g.mh, 1); assert.equal(o.to, 'toNext', 'and play on'); assert.ok(o.g.tot); }
  assert.equal(L.n, gone.length); assert.equal(L.cash, gone.reduce((n, o) => n + Math.round(o.g.size * S.fx.halfway * T[o.g.type].spend), 0));
  const why = lossOf(S, d.ctx).find(l => l.why === 'halfway'); assert.ok(why && why.n === L.n && why.cost >= L.cash);
  const with1 = day(grown('', 'hire')); assert.ok(with1.end.result.extras > d.end.result.extras + L.cash * 0.6, 'somebody there is worth it'); assert.equal(halfwayLost(day(grown('', 'hire', 3)).S, CONFIG).n <= 1, true);
  assert.equal(replay(c, clone(S.log), CONFIG, MAP).result.checksum, d.end.result.checksum); assert.equal(replay(c, clone(S.log), CONFIG, MAP, 0, true).result.checksum, d.end.result.checksum);
  { const g = S.groups.find(v => v.mh); assert.ok(moodOf(S, Object.assign({}, g, { st: 'halfway', wh: E.halfwayWaitS * 0.9 }), CONFIG, {}).lvl === 2, 'and they show it'); }
});

test('it comes with somebody in training, who is slower; you can take the window yourself; the line asks when it is getting away from them', () => {
  const c = late('', 1); delete c.unlocks.halfway; delete c.staff.grill; c.cash = 1e6; const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP); while (S.phase !== 'after') step(S, ctx);
  assert.equal(S.groups.filter(g => g.wh > 0).length, 0, 'no building, no stop'); const at = ctx.map.places.food; Object.assign(S.player, { x: at.x, y: at.y }); command(S, 'buy', 'build', 'halfway'); step(S, ctx);
  while (S.pads.halfway.st !== 'done') step(S, ctx); assert.ok(isRaw(S, 'grill')); assert.equal(staffRoster(S, ctx).find(r => r.role === 'grill').place, 'Food'); assert.equal(trainCost(CONFIG, 'grill', 1, S.crew.grill), E.training.raw.cost.grill);
  const raw = day(grown('', 'raw')), hire = day(grown('', 'hire')), least = d => Math.min(...d.stops.filter(o => o.served && o.open).map(o => o.wait)), x = raw.S.cx.grill;
  assert.ok(Math.abs(x.delay + CONFIG.shift.rings.halfway / x.pace - E.training.raw.takes.grill) < 1e-9 && E.training.raw.takes.grill < E.halfwayWaitS); assert.ok(raw.stops.some(o => o.served) && halfwayLost(raw.S, CONFIG).n >= halfwayLost(hire.S, CONFIG).n); assert.ok(least(hire) < E.training.raw.takes.grill);
  /* stood in the ring all day, at your own speed */
  const you = day(grown('', 'none'), (S, ctx) => { Object.assign(S.player, ctx.map.halfway.ring); }); assert.equal(halfwayLost(you.S, CONFIG).n, 0); assert.ok(you.stops.every(o => o.served) && you.stops.some(o => Math.abs(o.wait - CONFIG.shift.rings.halfway) < 0.21));
  /* and the line: yours when nobody has it, theirs until it is late */
  let asked = 0, early = 0; day(grown('', 'raw'), (S, ctx) => { if (S.phase !== 'open') return; const g = goalOf(S, ctx); if (g.key !== 'halfway') return; asked++; const w = S.groups.filter(v => v.st === 'halfway'); if (w.length < E.training.raw.help.line && !(w[0].wh >= E.training.raw.help.wait * E.halfwayWaitS)) early++; }); assert.equal(early, 0); assert.ok(asked > 0);
  let mine = 0; day(grown('', 'none'), (S, ctx) => { if (goalOf(S, ctx).key === 'halfway') mine++; }); assert.ok(mine > 0);
});

test('it never stops a staffed day, and one you run yourself has the day at normal speed before a group is there', () => {
  const sh = CONFIG.shift; let fast = 0, seen = 0;
  const run = (how, hurt) => { let last = -1e9; day(grown('', how), (S, ctx) => { if (S.phase !== 'open') return; const free = handsFree(S, ctx, sh.aheadS); if (S.groups.some(g => g.st === 'halfway')) { seen++; if (free) { fast++; if (hurt) assert.fail('a group is at your window and the day ran fast'); } }
    if (hurt) for (const g of S.groups) if (g.st === 'toHalfway' && free) { let n = 0, x = g.x, y = g.y; for (const q of g.path.slice(g.pi)) { n += Math.hypot(q.x - x, q.y - y); x = q.x; y = q.y; } assert.ok(n / (g.cart ? sh.golferCart : sh.golferWalk) > sh.aheadS - 0.2, 'normal speed is back before they arrive'); } if (free) last = S.tick; }); return last; };
  const S = startShift(grown('', 'hire'), CONFIG, MAP); assert.ok(crewed(S)); assert.ok(!crewed(startShift(grown('', 'none'), CONFIG, MAP)) && !crewed(startShift(grown('', 'raw'), CONFIG, MAP)));
  run('hire', false); assert.ok(fast > seen * 0.9, 'with a hire there the day runs on: ' + fast + ' of ' + seen); assert.ok(run('none', true) > 0, 'and there is still some fast day between'); run('raw', true);
});

test('a course that had one before finds somebody at the window, as far along as its cook, on the page and on the server alike, once', () => {
  const old = f => { const c = late('', 2); c.rules = E.shop.rules; delete c.staff.grill; c.crew = { cook: who({ pot: 9 }) }; c.staff.cook = 3; c.cash = 777; if (f) f(c); return c; };
  const c = migrateCourse(old(), CONFIG, MAP); assert.equal(c.staff.grill, 3); assert.ok(!c.crew.grill.raw && c.crew.grill.pot >= 9 && c.crew.grill.name); assert.equal(c.cash, 777); assert.equal(c.rules, E.halfway.rules); assert.deepEqual(migrateCourse(clone(c), CONFIG, MAP), c, 'once');
  assert.ok(migrateCourse(old(q => { q.crew.cook.raw = 1; q.staff.cook = 1; }), CONFIG, MAP).crew.grill.raw, 'a cook in training, and so is this one'); assert.ok(migrateCourse(old(q => { delete q.staff.cook; delete q.crew.cook; }), CONFIG, MAP).crew.grill.raw);
  assert.equal(migrateCourse(old(q => { delete q.unlocks.halfway; }), CONFIG, MAP).staff.grill, undefined, 'none built, nobody comes');
  { const q = old(); q.away = { land: 'links', unlocks: { halfway: 'done' }, staff: { cook: 2 }, crew: {}, holes: [] }; bringForward(q, CONFIG); assert.equal(q.away.staff.grill, 2); }
  /* the day it was is still a day, filed and played again */
  const d = day(c); assert.ok(d.S.tally.extras > 0 && d.stops.length); assert.equal(replay(migrateCourse(old(), CONFIG, MAP), clone(d.S.log), CONFIG, MAP).result.checksum, d.end.result.checksum);
  /* and the server meets the same person */
  const o = old(), row = { course: { schema_version: 1, seed: o.seed, name: 'C', tier: o.tier, cash: o.cash, stars: o.stars, shifts_filed: o.shiftsFiled, state: { rules: o.rules, unlocks: o.unlocks, levels: o.levels, staff: o.staff, crew: o.crew, reviews: o.reviews } }, holes: o.holes.map(h => ({ ord: h.ord, par: h.par, open: h.open, condition: { green: h.green, fairway: h.fairway } })) };
  assert.deepEqual(toCourse(row).crew.grill, c.crew.grill); assert.equal(toCourse(row).staff.grill, 3);
});
