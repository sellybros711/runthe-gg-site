/* A BASIC STAFF FROM DAY ONE (the owner, 2026-12-24): who is there, what stepping in does, what comes with a building, what an ad is for, the shop,
   the lessons, and what became of a course from before. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../config.js';
import { MAP } from '../map.js';
import { newCourse, startShift, makeCtx, step, endShift, replay, command, goalOf, handsFree, crewed, isRaw, runs, wordOf, stayAway, nextBest, worthOf, shopList, crewFx, topOf, trainCost, candidates, skillOf, skillsOf, staffRoster, placeCard, lessonsNow, lessonDeal, shopNow, shopDeal, shopBy, bringForward, migrateCourse, nextSpend, dawnLeft, trainedOf, asksOf, owedOf, milestoneOf, lossOf, TEACH } from '../sim.js';
import { makeBot } from '../bot.js';
import { goalSay, saveSay } from '../story.js';
import { unstaffed } from './crews.mjs';

const RAW = CONFIG.economy.training.raw, clone = o => JSON.parse(JSON.stringify(o)), C = MAP.counter, who = o => Object.assign({ name: 'Al B.', look: 1, hus: 3, foc: 3, cha: 3, gro: 3, hcp: 15, pot: 8, fee: 0, up: '', down: '' }, o);
const start = c => ({ c, ctx: makeCtx(c, CONFIG, MAP), S: startShift(c, CONFIG, MAP) }), go = (e, f, max = 9000) => { let n = 0; while (!f(e.S) && n++ < max) step(e.S, e.ctx); assert.ok(f(e.S), 'it got there'); return e; };
/* a day: `hand` steps in when the line asks, `buys` spends as it says in the evening */
function day(c, hand, buys) {
  const e = start(c), bot = makeBot(), HELP = /^(checkin|sendoff|sendoff2|keys|snack|bev)$/;
  while (!e.S.done) { if (e.S.phase === 'after') { if (buys) bot(e.S, e.ctx); else command(e.S, 'end'); } else if (hand && HELP.test(goalOf(e.S, e.ctx).key)) bot(e.S, e.ctx); step(e.S, e.ctx); }
  return Object.assign(e, { end: endShift(e.S, e.ctx, c) });
}
const evening = c => { const e = go(start(c), S => S.phase === 'after'); return e; }, late = (over, d = 12) => { const c = newCourse(CONFIG, MAP, 9); Object.assign(c, { shiftsFiled: d, days: d, cash: 5000, take: 300, stars: 3.5, reviews: new Array(40).fill(3.5) }); for (const id of ['cart_barn', 'putting_green', 'snack_shack', 'driving_range']) c.unlocks[id] = 'done'; c.levels.shed = 3; for (const r of ['clerk', 'starter', 'greenskeeper', 'attendant', 'cook', 'range_hand']) { c.staff[r] = 1; c.crew[r] = who({ name: r.slice(0, 6) + ' B.' }); } return Object.assign(c, over); };

test('day one: three people in training have the desk, the tee and the greens, and the day runs with nobody at the controls', () => {
  const c = newCourse(CONFIG, MAP, 5); assert.deepEqual(Object.keys(c.staff).sort(), ['clerk', 'greenskeeper', 'starter']);
  for (const r in c.staff) assert.ok(c.crew[r].raw === 1 && c.crew[r].name === RAW.crew[r].name && c.staff[r] === 1);
  for (const seed of [541, 1082, 1623, 2164]) { const r = day(newCourse(CONFIG, MAP, seed)).end.result; assert.ok(r.goalMet && r.walkOffs === 0 && r.rounds >= 4, 'a player who only watches wins day one: ' + JSON.stringify([r.cash, r.goal, r.walkOffs])); }
  assert.ok(Math.hypot(MAP.start.x - C.x, MAP.start.y - C.y) > CONFIG.shift.ringR, 'you start beside the desk, not at it');
  assert.equal(milestoneOf(CONFIG.milestones.list.find(m => m.id === 'staff'), c, CONFIG).v, 0, 'somebody in training is not staff yet');
});

test('stepping in takes the job over at your own speed, and leaving gives it back', () => {
  const run = (at, n) => { const e = start(newCourse(CONFIG, MAP, 5)); go(e, S => S.queue.length && S.groups[S.queue[0] - 1].st === 'queue'); if (at) { e.S.player.x = C.x; e.S.player.y = C.y; } const t = e.S.tick; go(e, S => S.tally.fees > 0); return (e.S.tick - t) / CONFIG.shift.tick; };
  const them = run(false), you = run(true); assert.ok(Math.abs(you - CONFIG.shift.rings.checkin) < 0.4 && them > you * 5, 'you ' + you + ', them ' + them);
  assert.ok(Math.abs(them - RAW.takes.clerk) < 1.5, 'and they take what the config says');
});

test('the line asks for help when groups pile up or somebody is losing patience, and not before', () => {
  for (const [key, role] of [['checkin', 'clerk'], ['keys', 'attendant'], ['snack', 'cook']]) {
    const c = newCourse(CONFIG, MAP, 5); c.unlocks.cart_barn = c.unlocks.snack_shack = 'done'; for (const r of ['attendant', 'cook']) { c.staff[r] = 1; c.crew[r] = who({ raw: 1 }); } const e = start(c), S = e.S; go(e, S => S.phase === 'open');
    const [a, b] = S.groups; for (const g of S.groups) g.st = 'sched'; S.queue = []; const put = (g, w) => { g.st = key === 'checkin' ? 'queue' : key; if (key === 'checkin') { S.queue.push(g.id); g.wc = w; } else if (key === 'keys') g.wk = w; else g.ws = w; S.tgt.tick = -1; };
    put(a, 0.5); assert.notEqual(goalOf(S, e.ctx).key, key, key + ': one group that has just come is theirs'); put(b, 0.2); assert.equal(goalOf(S, e.ctx).key, key, key + ': two is a line');
    delete S.crew[role].raw; S.tgt.tick = -1; assert.notEqual(goalOf(S, e.ctx).key, key, key + ': once trained they never ask');
  }
});

test('the day runs fast only once whoever serves golfers is trained', () => {
  const c = newCourse(CONFIG, MAP, 7), e = go(start(c), S => S.phase === 'open'); assert.ok(!crewed(e.S) && !handsFree(e.S, e.ctx, CONFIG.shift.aheadS));
  const d = clone(c); delete d.crew.clerk.raw; delete d.crew.starter.raw; d.shiftsFiled = 1; const f = go(start(d), S => S.phase === 'open'); assert.ok(crewed(f.S) && handsFree(f.S, f.ctx, CONFIG.shift.aheadS));
});

test('four steps: In training, Trained, Skilled, Expert; the first is cheap, and some people can go no further', () => {
  const c = newCourse(CONFIG, MAP, 5); c.cash = 9000; const e = start(c), item = r => placeCard(e.S, e.ctx, { clerk: 'shop', starter: 'starter' }[r]).items.find(i => i.kind === 'train' && i.id === r);
  assert.deepEqual([RAW.name].concat(CONFIG.economy.training.steps), ['In training', 'Trained', 'Skilled', 'Expert']);
  const was = crewFx(e.S, CONFIG, 'clerk'); assert.ok(isRaw(e.S, 'clerk') && item('clerk').next === 'Trained' && item('clerk').cost === RAW.cost.clerk);
  command(e.S, 'buy', 'train', 'clerk'); step(e.S, e.ctx); assert.ok(runs(e.S, 'clerk') && e.S.staff.clerk === 1); const now = crewFx(e.S, CONFIG, 'clerk'); assert.ok(now.pace > was.pace * 3 && now.delay < was.delay); assert.equal(e.S.cash, 9000 - RAW.cost.clerk);
  assert.equal(item('clerk').next, 'Skilled'); assert.equal(item('clerk').cost, trainCost(CONFIG, 'clerk', 1));
  assert.equal(topOf(e.S.crew.starter, CONFIG), 1); command(e.S, 'buy', 'train', 'starter'); step(e.S, e.ctx); assert.ok(item('starter').done, 'the starter stops at Trained: an ad is how the tee gets better');
  for (const m of CONFIG.recruit.methods) for (const p of candidates(CONFIG, 5, 3, 'starter', m.id)) assert.ok(!p.raw && topOf(p, CONFIG) > 1, 'nobody from an ad is in training, and everybody can go further');
});

test('a basic building brings its own person, whoever leaves a basic job is followed, and a skilled one waits for a hire', () => {
  for (const [pad, role, pid] of [['cart_barn', 'attendant', 'cart_barn'], ['snack_shack', 'cook', 'food'], ['driving_range', 'range_hand', 'practice'], ['bev_cart', 'driver', 'bev_cart']]) {
    const c = late(); c.tier = 'public'; for (const r of ['attendant', 'cook', 'range_hand', 'driver']) { delete c.staff[r]; delete c.crew[r]; } delete c.unlocks[pad]; if (pid === 'practice' || pid === 'food') delete c.unlocks[pad];
    const e = evening(c), at = MAP.places[pid]; Object.assign(e.S.player, { x: at.x, y: at.y }); command(e.S, 'buy', 'build', pad); step(e.S, e.ctx); assert.equal(e.S.pads[pad].st, 'building', pad); assert.ok(!e.S.staff[role]);
    const night = clone(endShift(Object.assign({}, e.S), e.ctx, c).course); assert.ok(night.staff[role] === 1 && night.crew[role].raw, pad + ': there by morning');
    go(e, S => S.pads[pad].st === 'done'); assert.ok(isRaw(e.S, role) && e.S.tally.came === 1, pad + ' brings its ' + role); assert.ok(!e.S.staff.seller && !e.S.staff.putter && !e.S.staff.pro, 'and nobody for the skilled jobs'); assert.deepEqual(night.crew[role], e.S.crew[role], 'the same person either way');
  }
  const e = start(late()); command(e.S, 'buy', 'move', 'cook:putter'); step(e.S, e.ctx); assert.ok(e.S.crew.putter.name === 'cook B.' && isRaw(e.S, 'cook')); command(e.S, 'buy', 'fire', 'putter'); step(e.S, e.ctx); assert.ok(!e.S.staff.putter);
  assert.equal(new Set(Object.values(e.S.crew).map(p => p.name)).size, Object.keys(e.S.crew).length, 'no two share a name');
});

test('the first week asks for a share of the tee sheet, a little more each day, then for a usual day', () => {
  const W = CONFIG.economy.goal.week; for (let i = 1; i < W.length; i++) assert.ok(W[i] >= W[i - 1]);
  const goal = (no, take) => { const c = newCourse(CONFIG, MAP, 5); c.shiftsFiled = no - 1; c.days = no - 1; c.take = take; return startShift(c, CONFIG, MAP).goal; };
  for (let n = 2; n <= W.length; n++) assert.equal(goal(n, 50), goal(n, 5000), 'day ' + n + ': a poor usual day makes it no easier'); assert.ok(goal(W.length + 1, 5000) > goal(W.length + 1, 50) * 10);
  /* and the spread it is for: watching loses it, lending a hand or managing wins it, both do best */
  const won = (hand, buys) => { let w = 0, cash = 0; for (const seed of [541, 1082, 1623, 2164]) { let c = newCourse(CONFIG, MAP, seed); for (let d = 1; d <= 7; d++) { const x = day(c, hand, buys).end; c = x.course; if (d > 2) { w += x.result.goalMet ? 1 : 0; cash += x.result.cash; } } } return [w / 20, cash]; };
  const watch = won(false, false), hand = won(true, false), manage = won(false, true), both = won(true, true), all = JSON.stringify([watch, hand, manage, both]);
  assert.ok(watch[0] <= 0.4 && hand[0] >= 0.65 && manage[0] >= 0.65 && both[0] >= 0.9, all); assert.ok(hand[1] > watch[1] * 1.25 && manage[1] > watch[1] * 1.4 && both[1] > manage[1], all);
});

test('the shop sells nothing until somebody runs it, and a better one sells more', () => {
  const none = day(late()).end.result, fill = o => { const c = late(); c.staff.seller = o.step || 1; c.crew.seller = who(o); return day(c); };
  assert.equal(none.gear, 0); assert.ok(none.rounds > 4, 'golfers are checked in all the same');
  const poor = fill({ cha: 1 }), good = fill({ cha: 5 }), best = fill({ cha: 5, step: 3 }), raw = fill({ raw: 1 }); assert.ok(raw.end.result.gear > 0 && raw.end.result.gear < poor.end.result.gear && poor.end.result.gear < good.end.result.gear && good.end.result.gear < best.end.result.gear);
  const s = shopNow(good.S); assert.ok(s.open && s.role === 'seller' && s.sold === good.end.result.gear && s.to.reduce((n, g) => n + g.spent, 0) === s.sold && s.to.every(g => good.S.groups[g.g - 1].paid > 0 || good.S.groups[g.g - 1].st === 'gone'));
  const e = start(late()); assert.ok(!shopNow(e.S).open && e.S.fx.shop === 0); const said = shopDeal(e.S, CONFIG, who({ cha: 5 }), 1); assert.ok(Math.abs(said - start(good.c).S.fx.shop) < 1e-9, 'what the card says is what golfers spend');
  assert.equal(replay(good.c, clone(good.S.log), CONFIG, MAP).result.checksum, good.end.result.checksum);
});

test('lessons: only with a teacher, to golfers on the sheet, and a poor golfer earns little and costs stars', () => {
  const none = day(late()); assert.equal(none.end.result.pupils, 0); assert.deepEqual(lessonsNow(none.S, CONFIG), []);
  const put = (role, o) => { const c = late(); c.staff[role] = 1; c.crew[role] = who(o); return day(c); }, P = CONFIG.pro;
  for (const role of TEACH) { const good = put(role, { hcp: P.maxHcp, cha: 4 }), bad = put(role, { hcp: P.lostHcp, cha: 2 }), g = good.end.result, b = bad.end.result;
    assert.ok(g.pupils > 2 && g.pupils === b.pupils && g.pupils <= P.most, role); assert.ok(g.lessons > b.lessons * 3 && g.duds <= 1 && b.duds >= b.pupils - 1, role + ' ' + JSON.stringify([g.lessons, b.lessons, g.duds, b.duds]));
    assert.ok(b.stars < none.end.result.stars && g.stars >= none.end.result.stars, 'the stars say so'); assert.ok(bad.S.notes.some(n => n.why === 'lesson') && lossOf(bad.S, bad.ctx).some(l => l.why === 'lesson') && !good.S.notes.some(n => n.why === 'lesson' && n.stars < 2));
    const l = lessonsNow(bad.S, CONFIG)[0]; assert.ok(l.role === role && l.at === CONFIG.economy.staff[role].teaches && l.pupils.length === b.pupils && l.pupils.filter(p => !p.helped).length === b.duds); for (const p of l.pupils) assert.ok(CONFIG.pro.want[bad.S.groups[p.g - 1].golfers[p.i]] > 0, 'a real golfer of a real group');
    assert.equal(replay(bad.c, clone(bad.S.log), CONFIG, MAP).result.checksum, b.checksum); }
  const t = late(); t.staff.pro = 1; t.crew.pro = who({}); t.tourney = { next: t.shiftsFiled + 1, n: 0, last: 0, big: 0, bn: 0, bl: 0 }; assert.equal(day(t).end.result.pupils, 0, 'a tournament field is here to play');
  /* over a fortnight: what the card said, near enough, and which teacher is worth it */
  const run = o => { let cash = 0, pay = 0, said = 0, stars = 0; for (const seed of [3, 11, 29, 57]) { let c = late({ seed }, 13); if (o) { c.staff.pro = 1; c.crew.pro = who(o); } for (let d = 0; d < 14; d++) { if (o) said += lessonDeal(startShift(c, CONFIG, MAP), CONFIG, 'pro', c.crew.pro, 1).pay; const r = day(c).end; cash += r.result.cash; pay += r.result.lessons; c = r.course; } stars += c.stars / 4; } return { cash, pay, said, stars }; };
  const no = run(null), pro = run({ hcp: 8, cha: 4 }), hack = run({ hcp: 26, cha: 2 }), all = JSON.stringify([no, pro, hack]);
  assert.ok(pro.cash > no.cash * 1.1 && hack.cash < no.cash * 1.02 && hack.stars < no.stars - 0.2 && pro.stars > no.stars - 0.03, all); assert.ok(Math.abs(pro.pay / pro.said - 1) < 0.3, 'the card told the truth: ' + all);
});

test('an ad: the people on a list differ, and hardly ever is one of them simply the best', () => {
  let lists = 0, plain = 0; for (const role of ['clerk', 'starter', 'cook', 'seller', 'pro']) for (let d = 1; d <= 60; d++) { const l = candidates(CONFIG, 77, d, role, 'sign'), sk = skillsOf(CONFIG, role); lists++;
    if (l.some(a => l.every(b => a === b || (a.fee <= b.fee && sk.every(k => skillOf(a, CONFIG, k) >= skillOf(b, CONFIG, k)) && topOf(a, CONFIG) >= topOf(b, CONFIG))))) plain++; }
  assert.ok(plain / lists < 0.2, plain + ' of ' + lists);
  const c = newCourse(CONFIG, MAP, 5); c.cash = 400; for (const r in c.crew) delete c.crew[r].raw; c.shiftsFiled = 1; const e = evening(c), n = nextSpend(e.S, e.ctx); assert.ok(n.buy.kind === 'post' && n.buy.role === 'seller', 'the first ad the line asks for is for the shop');
  command(e.S, 'buy', 'post', n.buy.id); step(e.S, e.ctx); assert.equal(owedOf(e.S, e.ctx), asksOf(e.S, e.ctx, 'seller', 'sign'));
});

test('a course from before: the one clerk goes on doing both jobs, nobody is given or taken, and it happens once', () => {
  const old = () => { const c = late(); c.rules = CONFIG.economy.merged.rules; c.crew.clerk = who({ name: 'Bev C.', cha: 2 }); delete c.staff.cook; delete c.crew.cook; c.levels.shop = 4; return c; };
  const c = bringForward(old(), CONFIG), S = startShift(c, CONFIG, MAP); assert.ok(c.crew.clerk.both && shopBy(S).role === 'clerk' && !c.staff.seller && !c.staff.cook);
  assert.ok(S.fx.shop >= CONFIG.economy.upgrades.shop.sells * 3 * CONFIG.economy.tiers.muni.fee, 'the shop sells no less than it did'); assert.deepEqual(bringForward(clone(c), CONFIG), c);
  const bare = old(); delete bare.crew.clerk; assert.equal(bringForward(bare, CONFIG).crew.clerk.name, CONFIG.economy.shop.was.name, 'a clerk from before people had names gets one');
  const none = unstaffed(CONFIG, MAP, 4); none.shiftsFiled = 3; none.rules = CONFIG.economy.merged.rules; assert.deepEqual(migrateCourse(none, CONFIG, MAP).staff, {}); const fresh = unstaffed(CONFIG, MAP, 4); assert.equal(Object.keys(migrateCourse(fresh, CONFIG, MAP).staff).length, 3, 'an unplayed one gets the three');
  /* somebody new in either job ends it */
  const e = start(clone(c)); command(e.S, 'buy', 'move', 'clerk:starter'); step(e.S, e.ctx); assert.ok(!shopBy(e.S) && !e.S.crew.starter.both);
  const h = clone(c); h.pools = { seller: { c: [who({ name: 'Cy D.', fee: 10 })] } }; const f = start(h); command(f.S, 'buy', 'cand', 'seller:0'); step(f.S, f.ctx); assert.ok(shopBy(f.S).role === 'seller' && !f.S.crew.clerk.both && f.S.staff.clerk);
});

test('the skilled jobs are on the Staff list, open, and nobody has them until they are hired', () => { const c = late(), l = staffRoster(startShift(c, CONFIG, MAP), makeCtx(c, CONFIG, MAP)); assert.equal(CONFIG.economy.staff.seller.name, 'Shop Attendant'); assert.ok(l.some(j => j.role === 'seller' && j.open && !j.level)); });

/* ---- what a tester found on 2026-12-25 ---- */
const grown = (seed, days) => { let c = newCourse(CONFIG, MAP, seed); for (let d = 0; d < days; d++) c = day(c, true, true).end.course; return c; };
const watched = (seed, days) => { let c = newCourse(CONFIG, MAP, seed); for (let d = 0; d < days; d++) c = day(c).end.course; return c; };

test('dawn: the greens a trainee will not get to are the player\'s, and the line sends them to the mower; with none left it does not', () => {
  const c = watched(541, 4), e = start(c), S = e.S, uncut = () => S.play.filter(o => S.greens[o] < S.fx.gkCut).length; go(e, S => S.tick > 5);
  assert.ok(isRaw(S, 'greenskeeper') && uncut() > RAW.greens, 'more to cut than they can: ' + uncut());
  const left = dawnLeft(S, CONFIG, true); assert.equal(left.length, uncut() - S.fx.gkGreens); const g = goalOf(S, e.ctx); assert.ok(g.key === 'mower' && g.x === S.mower.x && g.y === S.mower.y);
  /* what it says is what is left once they are done */
  const say = left.slice().sort(); go(e, s => s.gkN >= s.fx.gkGreens); assert.deepEqual(dawnLeft(S, CONFIG, true).sort(), say); assert.equal(goalOf(S, e.ctx).key, 'mower');
  S.player.mode = 'mower'; assert.ok(say.includes(+goalOf(S, e.ctx).key.split(':')[1]), 'on the mower it is one of those, and never one of theirs');
  for (const o of say) S.greens[o] = 100; assert.equal(dawnLeft(S, CONFIG, true).length, 0); assert.equal(goalOf(S, e.ctx).key, 'home'); S.player.mode = 'walk'; assert.equal(goalOf(S, e.ctx).key, 'next', 'nothing left: the day may run on');
  /* somebody trained is only helped with a shaggy one, or when the ones left would cost a group tomorrow */
  const d = clone(c); delete d.crew.greenskeeper.raw; for (const h of d.holes) h.green = CONFIG.mood.shaggy + 5; const f = go(start(d), S => S.tick > 5); assert.equal(goalOf(f.S, f.ctx).key, 'next');
  const G = f.S, set = v => { for (const o of G.play) G.greens[o] = v; }, saves = () => stayAway(G, CONFIG, wordOf(G, CONFIG)) - stayAway(G, CONFIG, wordOf(G, CONFIG, true));
  G.fx.gkGreens = G.play.length - 1; G.gkN = 0; set(88); G.fx.gkCut = 90; assert.equal(dawnLeft(G, CONFIG).length, 1); assert.equal(saves(), 0); assert.equal(goalOf(G, f.ctx).key, 'next', 'one green left that costs nobody: the dawn runs on');
  G.fx.gkGreens = 1; set(CONFIG.mood.shaggy + 5); assert.ok(saves() > 0); assert.deepEqual(dawnLeft(G, CONFIG, true), dawnLeft(G, CONFIG)); assert.equal(goalOf(G, f.ctx).key, 'mower', 'they are not shaggy, but they will cost a group');
  G.fx.gkGreens = G.play.length - 1; set(CONFIG.mood.shaggy - 5); assert.equal(goalOf(G, f.ctx).key, 'mower');
});

test('what dawn says of tonight\'s greens is about where they close, and most dawns with a trained greenskeeper still run on', () => {
  let c = grown(541, 70), off = 0, asked = 0, n = 0; for (let d = 0; d < 20; d++) { const e = start(c), S = e.S, bot = makeBot(); let at = 0, ask = false; while (!S.done) { if (S.phase === 'dawn' && S.tick === 5) { at = wordOf(S, CONFIG); ask = dawnLeft(S, CONFIG, true).length > 0; } bot(S, e.ctx); step(S, e.ctx); }
    const end = endShift(S, e.ctx, c); c = end.course; if (!isRaw(S, 'greenskeeper')) { n++; if (ask) asked++; else off += end.result.greens.close - at; } }
  assert.ok(n > 15 && asked < n / 2, asked + ' of ' + n); assert.ok(Math.abs(off / (n - asked)) < 3, 'off by ' + off / (n - asked));
});

test('the preview of a training is what the training does: the handicap comes down in both, and nobody without a record breaks a number', () => {
  const c = late(); c.staff.putter = 1; c.crew.putter = who({ name: 'Poor P.', hcp: 25, cha: 2, raw: 1, pot: 5 }); const e = start(c), S = e.S, was = lessonDeal(S, CONFIG, 'putter', S.crew.putter, 1), said = lessonDeal(S, CONFIG, 'putter', trainedOf(CONFIG, S.crew.putter), 1);
  command(S, 'buy', 'train', 'putter'); step(S, e.ctx); assert.ok(!S.crew.putter.raw && S.crew.putter.hcp === 25 - CONFIG.pro.trainHcp); assert.deepEqual(lessonDeal(S, CONFIG, 'putter', S.crew.putter, S.staff.putter), said); assert.ok(said.pay > was.pay && said.lost < was.lost, JSON.stringify([was, said]));
  assert.equal(trainedOf(CONFIG, who({ hcp: CONFIG.recruit.golf.best })).hcp, CONFIG.recruit.golf.best);
  /* a hire from before people had names, moved to a coach's job: a course can hold one */
  const o = late(); delete o.crew.cook; const f = start(o); command(f.S, 'buy', 'move', 'cook:pro'); step(f.S, f.ctx); assert.ok(f.S.staff.pro === 1 && !f.S.crew.pro); assert.equal(trainedOf(CONFIG, f.S.crew.pro), null);
  for (const l of [1, 2, 3]) { const d = lessonDeal(f.S, CONFIG, 'pro', trainedOf(CONFIG, f.S.crew.pro), l); assert.ok(d.pay > 0 && d.lost >= 0); }
  command(f.S, 'buy', 'train', 'pro'); step(f.S, f.ctx); assert.ok(f.S.staff.pro === 2 && !f.S.crew.pro);
});

test('tomorrow\'s goal: one shape every night, a number and one true reason, and about while tonight can still move it', () => {
  let moved = 0; const shape = /^Goal tomorrow: (about )?\$[\d,]+\. [A-Z][^.]*\.$/;
  for (const seed of [541, 1082, 1623]) { let c = newCourse(CONFIG, MAP, seed); for (let d = 1; d <= 16; d++) { const e = evening(c), was = c.records ? c.records.streak | 0 : 0, end = endShift(Object.assign({}, e.S), e.ctx, c), T = startShift(clone(end.course), CONFIG, MAP, true), say = goalSay(T, end.result, was, CONFIG);
    assert.match(say, shape); assert.ok(!/%/.test(say) && say.includes('$' + T.goal.toLocaleString('en-US') + '.'), say); assert.equal(/about/.test(say), T.no <= CONFIG.economy.goal.week.length, 'day ' + T.no + ': ' + say);
    if (T.event === 'sale' && T.goal !== end.result.goal) assert.ok(say.includes('sale'), say); if (/in a row|You won|growing|grows|More golfers/.test(say)) assert.ok(T.goal > end.result.goal, say); if (/smaller|loss|Fewer golfers/.test(say)) assert.ok(T.goal < end.result.goal, say);
    c = day(c).end.course; } }
  for (const [seed, days] of [[1082, 0], [1082, 1], [1623, 4], [2705, 4], [541, 3]]) { const c = watched(seed, days); c.cash = 400; const e = evening(c), T = () => startShift(clone(endShift(Object.assign({}, e.S), e.ctx, c).course), CONFIG, MAP, true).goal, t0 = T(); assert.equal(T(), t0); for (const id of ['clerk', 'starter', 'greenskeeper']) { command(e.S, 'buy', 'train', id); step(e.S, e.ctx); } if (T() !== t0) moved++; }
  assert.ok(moved >= 2, 'an evening of training does move it: ' + moved);
  /* later: training, a level and a fee leave it where it was promised */
  const c = late(); c.cash = 9000; const e = evening(c), n = () => endShift(Object.assign({}, e.S), e.ctx, c), a = n(), T0 = startShift(a.course, CONFIG, MAP, true), say = goalSay(T0, a.result, 0, CONFIG);
  for (const id of ['clerk', 'starter', 'greenskeeper']) { command(e.S, 'buy', 'train', id); step(e.S, e.ctx); } command(e.S, 'price', 1); step(e.S, e.ctx); assert.equal(startShift(n().course, CONFIG, MAP, true).goal, T0.goal); assert.ok(!/about/.test(say), say);
});

test('the evening\'s saving line: a person is trained, not bought', () => {
  assert.equal(saveSay({ kind: 'train', id: 'starter', name: 'Ned W.', raw: true }, 103), '$103 more to train Ned.'); assert.equal(saveSay({ kind: 'post', job: 'Cook', name: 'Sign' }, 5), '$5 more to hire a Cook.');
  assert.equal(saveSay({ kind: 'build', name: 'Cart Barn' }, 1200), '$1,200 more for the Cart Barn.'); assert.equal(saveSay({ kind: 'build', layout: 'classic', hole: 7, name: 'Hole 7' }, 9), '$9 more for Hole 7.');
  const c = watched(541, 1); c.cash = 0; const e = evening(c); e.S.cash = 3; const b = nextSpend(e.S, e.ctx).big; assert.ok(b.it.kind === 'train' && /^\$\d+ more to train [A-Z][a-z]+\.$/.test(saveSay(b.it, b.cost - e.S.cash)));
});

/* ---- the seventh tester (2026-12-26): one answer for the evening, and what it is worth ---- */
test('tonight\'s one answer: something you can pay for, the same every time it is asked, and never the shop while it sells nothing', () => {
  for (const seed of [541, 1082]) { let c = newCourse(CONFIG, MAP, seed), n = 0; for (let d = 1; d <= 24; d++) { const e = evening(c), S = e.S, b = nextBest(S, e.ctx), was = JSON.stringify([S.cash, S.levels, S.staff]);
    assert.deepEqual(nextBest(S, e.ctx), b); assert.equal(JSON.stringify([S.cash, S.levels, S.staff]), was, 'asking changes nothing');
    if (b.buy) { n++; assert.ok(b.buy.can && b.buy.cost + owedOf(S, e.ctx) <= S.cash, d + ' ' + b.buy.id); assert.ok(b.buy.id !== 'shop' || shopBy(S), 'day ' + d + ': the shop with nobody in it'); } else assert.ok(b.big && b.big.cost > S.cash || S.cash < 60, 'day ' + d + ': nothing to buy and nothing to save for');
    c = day(c).end.course; } assert.ok(n > 10, String(n)); }
});
test('what a lesson asks for is the answer only when it earns its keep: a shed for shaggy greens gives way to a kitchen, a trainee does not', () => {
  const c = watched(541, 8); for (const r in c.crew) delete c.crew[r].raw; Object.assign(c.unlocks, { cart_barn: 'done', putting_green: 'done' }); delete c.unlocks.snack_shack; c.cash = 0; c.pools = {}; c.posts = {}; c.staff.seller = c.staff.attendant = c.staff.putter = 1; c.levels.shed = 4; for (const h of c.holes) h.green = 80;
  const e = evening(c), S = e.S; S.cash = 300; const it = shopList(S, e.ctx).find(i => i.kind === 'up' && i.id === 'shed'), snack = shopList(S, e.ctx).find(i => i.kind === 'build' && i.id === 'snack_shack'), fix = { kind: 'up', id: 'shed', level: it.level }; assert.ok(it.level > 3);
  assert.ok(worthOf(S, e.ctx, snack) / snack.cost > worthOf(S, e.ctx, it) / it.cost, JSON.stringify([worthOf(S, e.ctx, snack), snack.cost, worthOf(S, e.ctx, it), it.cost]));
  const b = nextBest(S, e.ctx, fix); assert.ok(b.buy.id === 'snack_shack' && !b.tip, b.buy.id); S.cash = 200; const save = nextBest(S, e.ctx, fix); assert.ok(!save.tip && save.big.it.id === 'snack_shack', 'and it is saved for: ' + (save.buy && save.buy.id));
  const r = watched(541, 1), f = evening(r); f.S.cash = 133; const t = nextBest(f.S, f.ctx, { kind: 'train', id: 'clerk', raw: true, level: 0 }); assert.ok(t.tip && t.buy.kind === 'train' && t.buy.id === 'clerk');
});
test('an ad for an empty job is not still the answer once somebody is moved into it', () => {
  const c = late(); delete c.staff.putter; delete c.crew.putter; c.cash = 5000; const e = evening(c), S = e.S, ad = shopList(S, e.ctx).find(i => i.kind === 'post' && i.role === 'putter' && !i.replaces); assert.ok(ad); const fix = { kind: 'post', id: ad.id, level: 0, replaces: false };
  S.staff.putter = 1; S.crew.putter = who({ hcp: 9 }); const b = nextBest(S, e.ctx, fix); assert.ok(!b.tip && !(b.buy && b.buy.role === 'putter' && b.buy.kind === 'post'), JSON.stringify(b.buy && b.buy.id));
});
test('a level that takes too long to pay for itself is not advised while a chapter is being saved for', () => {
  const c = grown(541, 90), e = evening(c), S = e.S; S.cash = 90000; const b = nextBest(S, e.ctx), n = nextSpend(S, e.ctx); if (n.hold && b.buy) assert.ok(b.buy.cost <= worthOf(S, e.ctx, b.buy) * Math.max(CONFIG.economy.advice.back, daysTo(S, CONFIG, n.big.cost - S.cash)));
  assert.ok(n.hold, 'a save'); const slow = shopList(S, e.ctx).filter(i => i.kind === 'up' && i.can && !i.done && i.cost > worthOf(S, e.ctx, i) * 400); if (b.buy) assert.ok(!slow.some(i => i.id === b.buy.id));
});
