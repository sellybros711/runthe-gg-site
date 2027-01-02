/* The town's side of the story (story.js): a headline every day, and a scene only on a milestone. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../config.js';
import { MAP } from '../map.js';
import { newCourse, startShift, step, endShift, makeCtx, castOf, nextSpend, daysTo, purseDay, usualNext, duesOf, sigCost, migrateCourse, TELLS } from '../sim.js';
import { makeBot } from '../bot.js';
import { paperOf, beatsOf, saveSay } from '../story.js';

/* the two dashes the site never shows, built from their code points */
const DASH = [String.fromCharCode(8211), String.fromCharCode(8212)];

function day(c) {
  const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP), bot = makeBot();
  while (!S.done) { bot(S, ctx); step(S, ctx); }
  return endShift(S, ctx, c);
}

test('every day has a headline, and a scene comes only on a milestone', () => {
  let c = newCourse(CONFIG, MAP, 5), scenes = 0;
  for (let d = 1; d <= 30; d++) {
    const end = day(c), p = paperOf(c, end.course, end.result, CONFIG, castOf), b = beatsOf(c, end.course, end.result, CONFIG);
    assert.ok(p.head && p.sub.includes(end.result.rounds + ' round'), 'day ' + d);
    for (const t of [p.head, p.sub].concat(...b.map(x => x.lines))) assert.ok(!DASH.some(ch => t.includes(ch)) && !/undefined|NaN/.test(t), t);
    if (d === 1) assert.ok(b.some(x => x.who === 'Walt'), 'Walt hands you the keys on day 1');
    if (d === 10) assert.ok(b.some(x => x.lines[0].startsWith('10 days')));
    assert.ok(b.length <= 3, b.length + ' scenes on day ' + d);
    scenes += b.length;
    c = end.course;
  }
  /* the first month is the busiest for milestones: about two days in three have one. Seeds 1, 2, 5 and 6 count 21 or 22, each a building, a hole, a star or a tier */
  assert.ok(scenes >= 3 && scenes <= 24, scenes + ' scenes in 30 days');
});

test('a scene is said once a course, ever: over sixty days no first line comes round again', () => {
  for (const seed of [1, 5, 541, 1623]) {
    let c = newCourse(CONFIG, MAP, seed); const said = new Map();
    for (let d = 1; d <= 60; d++) {
      const end = day(c);
      for (const b of beatsOf(c, end.course, end.result, CONFIG)) { assert.ok(!said.has(b.lines[0]), 'seed ' + seed + ' day ' + d + ', and on day ' + said.get(b.lines[0]) + ': ' + b.lines[0]); said.set(b.lines[0], d); }
      c = end.course;
    }
    assert.ok([...said.keys()].some(l => l.startsWith('4 stars')), 'seed ' + seed + ' heard about four stars');
  }
});

test('a scene that has been said stays said: the stars, the rival, the shop, the members, a trainee, and on a save from before it was written down', () => {
  const clone = v => JSON.parse(JSON.stringify(v)), base = newCourse(CONFIG, MAP, 5); base.shiftsFiled = 30; base.records.stars = 4.1; base.records.rounds = 200;
  const r = { no: 31, rounds: 9, stars0: 3.9, stars: 4.05, rival: 4, goalMet: true, opened: [], regs: [] }, first = (b, a, x) => beatsOf(b, a, Object.assign({}, r, x), CONFIG).map(q => q.lines[0]);
  const old = clone(base); delete old.records.told; const brought = migrateCourse(clone(old), CONFIG, MAP); assert.ok(brought && brought.records.told === undefined);
  for (const b of [old, brought]) { assert.deepEqual(first(b, b, {}), [], 'an older save past its marks hears nothing twice'); assert.deepEqual(first(b, b, { stars0: 4.05, stars: 3.9 }), []); }
  assert.ok(first(old, old, { stars: 4.5, rival: 0 })[0].startsWith('4.5 stars'), 'a mark not yet passed is still to come');
  const fresh = clone(base); fresh.records.told = 0; fresh.records.stars = 3.9; assert.equal(first(fresh, fresh, {}).length, 2, 'the rival passed and four stars');
  /* let go and hired again; every member gone and new ones come */
  const shop = clone(base); shop.records.told = 0; const with1 = clone(shop); with1.staff.seller = 1; assert.ok(first(shop, with1, { rival: 0, stars: 3.9 })[0].startsWith('You hired a ' + CONFIG.economy.staff.seller.name));
  shop.records.told = TELLS.shop; assert.deepEqual(first(shop, with1, { rival: 0, stars: 3.9 }), []);
  const mem = clone(base); mem.records.told = 0; const with2 = clone(mem); with2.members = 10; assert.ok(first(mem, with2, { rival: 0, stars: 3.9 })[0].startsWith('10 members')); mem.records.told = TELLS.members; assert.deepEqual(first(mem, with2, { rival: 0, stars: 3.9 }), []);
  /* two holes opened on one night say two different things */
  const two = clone(base); for (const h of two.holes) h.open = h.ord <= 9; const lines = first(base, two, { rival: 0, stars: 3.9, opened: [8, 9] }); assert.equal(new Set(lines).size, 2);
});

test('the evening always has something to save for, and about how many usual days away it is', () => {
  const evening = c => { const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP), bot = makeBot(); while (S.phase !== 'after') { bot(S, ctx); step(S, ctx); } return { S, ctx }; };
  let c = newCourse(CONFIG, MAP, 5); for (let d = 1; d <= 12; d++) c = day(c).course;
  for (const h of c.holes) { h.open = true; c.unlocks['hole_' + h.ord] = 'done'; c.levels['hole_' + h.ord] = 4; } for (const id in CONFIG.economy.pads) c.unlocks[id] = 'done';
  c.cleared = MAP.obstacles.map(o => o.id); c.tier = 'club'; c.members = 50; for (const role in CONFIG.economy.staff) { c.staff[role] = 3; if (c.crew[role]) delete c.crew[role].raw; }
  const T = CONFIG.economy.tiers.tour;
  { const { S, ctx } = evening(c); S.cash = 100000; S.stars = T.stars; const lit = nextSpend(S, ctx).big; assert.ok(lit.it.kind === 'tier' && !lit.it.locked, JSON.stringify(lit));
    /* a rating a hair under the bar does not turn the save off, nor let a dear level spend it */
    S.stars = T.stars - 0.05; const n = nextSpend(S, ctx); assert.ok(n.big.it.kind === 'tier' && n.big.it.locked && n.big.cost === T.cost); assert.ok(!n.buy || n.buy.cost <= T.cost * CONFIG.economy.saveShare);
    const short = T.cost - S.cash, days = daysTo(S, CONFIG, short); assert.equal(purseDay(S, CONFIG), usualNext(S, CONFIG) + 50 * duesOf(S, CONFIG)); assert.equal(days, Math.ceil(short / purseDay(S, CONFIG))); assert.equal(T.cost, 200000, 'the owner, 2026-12-26'); assert.equal(short, 100000); assert.ok(sigCost(CONFIG, 0) === 100000 && sigCost(CONFIG, 1) === 110000, 'and 1.10 a signature hole');
    assert.equal(saveSay(n.big.it, short, days), '$' + short.toLocaleString('en-US') + ' more and ' + T.stars + ' stars to go ' + T.name + '. About ' + days + ' days.'); assert.equal(saveSay(n.big.it, 0, 0), 'Get to ' + T.stars + ' stars to go ' + T.name + '.');
    assert.equal(saveSay({ kind: 'build', name: 'Cart Barn' }, 1200, 1), '$1,200 more for the Cart Barn. About 1 day.'); }
  /* the last chapter, every step taken: a level still out of reach is named, and then the next signature hole while the crew is on one */
  c.tier = 'tour';
  { const { S, ctx } = evening(c); S.cash = 10; const n = nextSpend(S, ctx); assert.ok(n.big && n.big.cost > S.cash && ['up', 'train', 'sig'].includes(n.big.it.kind)); }
  for (const id in CONFIG.economy.upgrades) c.levels[id] = CONFIG.economy.upgrades[id].max || CONFIG.economy.upgradeMax; c.sig = { own: [1], ord: 2, left: 2 };
  { const { S, ctx } = evening(c); S.cash = 10; const n = nextSpend(S, ctx); assert.ok(n.big && n.big.it.kind === 'sig' && n.big.cost === sigCost(CONFIG, 2), JSON.stringify(n.big)); }
});

test('going Public and a new hole are the paper\'s lead, with the mayor on hand', () => {
  const before = newCourse(CONFIG, MAP, 5), after = JSON.parse(JSON.stringify(before));
  after.tier = 'public';
  const r = { no: 40, rounds: 9, stars0: 3.2, stars: 3.3, low: 20, cash: 900, goal: 800, goalMet: true, walkOffs: 0, opened: [], regs: [] };
  assert.equal(paperOf(before, after, r, CONFIG, castOf).head, 'Local course goes ' + CONFIG.economy.tiers.public.name);
  assert.ok(beatsOf(before, after, r, CONFIG).some(b => b.who === 'Mayor Dee'));
  const h = Object.assign({}, r, { opened: [7] });
  assert.equal(paperOf(before, before, h, CONFIG, castOf).head, 'Hole 7 opens tomorrow');
});

test('a shared card prints a course name only if it is clean, by the site\'s own list', async () => {
  const { nameOk } = await import('../share.js');
  assert.equal(nameOk('Maple Hills'), true);
  assert.equal(nameOk('Sh1t Creek'), false, 'leetspeak folds');
  assert.equal(nameOk('f u c k links'), false, 'spacing folds');
});

test('the gate sign in a shared picture never shows a blocked name: capture gets the clean words, or none', async () => {
  const { signFor } = await import('../share.js');
  assert.equal(signFor('Maple Hills'), 'Maple Hills');
  assert.equal(signFor('Sh1t Creek'), '', 'a blocked name: the sign shows the chapter instead');
  assert.equal(signFor(''), '');
  const main = fs.readFileSync(new URL('../main.js', import.meta.url), 'utf8');
  assert.match(main, /R\.capture\(S, ctx, m\.signFor\(S\.brand\.name\)\)/, 'the share card captures with signFor');
});
