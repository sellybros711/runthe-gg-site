/* THE GUESTS USE WHAT THE PLAYER BUILT (guests.js), held without a browser: whole days, early and late, on both properties, at normal speed and at the
   close's twelve times. Where each golfer is drawn is set against what the sim has just done, so an empty place, or somebody drawn where they cannot be, fails. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../config.js';
import { MAP } from '../map.js';
import * as sim from '../sim.js';
import { makeBot } from '../bot.js';
import { built, late, play } from './stage.mjs';

const PADS = CONFIG.economy.pads, UPS = CONFIG.economy.upgrades, PRACTICE = ['range', 'green', 'short'];
function course(o) {
  const c = o.land ? late(o.land, 2) : sim.newCourse(CONFIG, MAP, o.seed || 83); c.shiftsFiled = o.day; c.tier = o.tier; c.stars = o.stars; c.members = o.members | 0; c.pg = o.pg || 80;
  for (const h of c.holes) if (h.ord <= o.n) { h.open = true; h.green = 80; c.unlocks['hole_' + h.ord] = 'done'; }
  for (const b of o.built) c.unlocks[b] = 'done'; for (const id in UPS) if (!/^hole/.test(id) && !UPS[id].tier && (!UPS[id].needs || c.unlocks[UPS[id].needs])) c.levels[id] = Math.min(o.lv, UPS[id].max || 10); for (const r of o.staff || []) c.staff[r] = o.step || 1; for (const r of o.gone || []) { delete c.staff[r]; delete c.crew[r]; }
  c.sits = { seen: [['poach', o.day]] }; return c;
}
const HIRES = Object.keys(CONFIG.economy.staff), ALL = Object.keys(PADS).filter(k => PADS[k].kind !== 'hole');
const DAYS = {
  early: { day: 12, n: 6, tier: 'muni', stars: 3, built: ['cart_barn', 'putting_green'], lv: 3, staff: ['clerk', 'seller'], bot: true, uses: { shop: 8, green: 100 } },
  range: { day: 20, n: 6, tier: 'muni', stars: 3.2, built: ['cart_barn', 'putting_green', 'snack_shack', 'driving_range'], lv: 3, staff: ['clerk', 'starter', 'attendant', 'seller', 'cook', 'range_hand'], bot: true, uses: { shop: 8, green: 100, range: 80, shack: 40 } },
  public: { day: 61, n: 9, tier: 'public', stars: 4.2, built: ['cart_barn', 'putting_green', 'snack_shack', 'driving_range', 'bar', 'short_game', 'bev_cart'], lv: 5, staff: HIRES, bot: true, uses: { shop: 15, green: 60, range: 250, short: 60, bar: 300, putts: 40, swings: 40 } },
  tour: { day: 300, n: 18, tier: 'tour', stars: 4.7, built: ALL, lv: 10, staff: HIRES, step: 3, members: 180, uses: { shop: 40, green: 150, range: 400, short: 80, bar: 400, gardens: 10, putts: 40, swings: 40 } },
  links: { land: 'links', day: 300, n: 18, tier: 'tour', stars: 4.7, built: ALL, lv: 6, staff: HIRES, step: 2, uses: { shop: 25, green: 60, range: 100, short: 40, bar: 300 } }
};
/* a day, and everything about it that is held */
function watch(o, rate) {
  const R = { use: {}, wrong: '', inside: '', wet: '', far: 0, dark: '', alone: '', slow: 0, swings: 0, falls: 0, both: false, sales: [0, 0], mats: new Set(), class: { putter: new Set(), pro: new Set() }, buyers: new Set(), handed: new Set(), wrongBuy: '', sold: null, pose: {} }, due = new Map(), held = {}; let prev = new Map(), baskets = -1, fell = -99;
  const S = play(course(o), rate, (S, ctx, st, crew) => {
    const G = crew.guests.state(), book = sim.shopNow(S), lists = sim.lessonsNow(S, CONFIG), m = ctx.map, B = built(m), po = m.pond === undefined ? { x: 22.5, y: 49.5, r: 5.5 } : m.pond, now = new Map(), t = S.tick / 10; R.sold = G.sold; R.slots = G.slots;
    if (S.baskets < baskets) { fell = t; R.falls++; } baskets = S.baskets;
    for (const q of G.on) { const k = q.g + ':' + q.m, g = S.groups[q.g - 1], playing = g.st === 'play' || g.hi > 0 && g.st !== 'leave' && g.st !== 'off' && g.st !== 'gone', p = prev.get(k); now.set(k, q);
      if (q.at) R.use[q.at] = (R.use[q.at] || 0) + (rate > 1 ? rate / 30 : 0.1);
      if (q.at === 'shop' || q.buys || q.carry === 'bag') { R.buyers.add(k); if (q.got) R.handed.add(k); if (!book.to.some(b => b.g === q.g)) R.wrongBuy = R.wrongBuy || k; }
      const role = { putts: 'putter', swings: 'pro' }[q.at]; if (role) { R.class[role].add(k); if (playing || !lists.some(l => l.role === role && l.pupils.some(p => p.g === q.g && p.i === q.m))) R.wrong = R.wrong || k + ' is at a lesson they were not given, or with the group at ' + g.st; }
      if (PRACTICE.includes(q.at)) { if (playing) R.wrong = R.wrong || k + ' at ' + q.at + ' with the group at ' + g.st; if (S.phase !== 'open' && prev.phase !== 'open') R.dark = R.dark || k + ' at ' + q.at + ' with the gates closed'; }
      if (q.at === 'range') { R.mats.add(q.g); if (q.pose === 'swing') { R.swings++; if (t - fell < 1.5) R.both = true; } } if (q.at) (R.pose[q.at] = R.pose[q.at] || new Set()).add(q.pose || q.arm);
      if (q.m === 0 && g.st !== 'sched' && g.st !== 'gone' && q.at && q.at !== 'shop') R.alone = R.alone || k + ' left the group for ' + q.at;
      if (g.st === 'play') { held[k] = (held[k] || 0) + (rate > 1 ? rate / 30 : 0.1); R.slow = Math.max(R.slow, held[k]); }
      if (p) R.far = Math.max(R.far, Math.hypot(p.x - q.x, p.y - q.y));
      if (!q.with) { if (B.some(b => q.x > b[0] && q.x < b[1] && q.y > b[2] && q.y < b[3])) R.inside = R.inside || k + ' to ' + (q.to || 'the group') + ' at ' + q.x.toFixed(1) + ',' + q.y.toFixed(1); }   // (with the group they walk where the sim walks it)
      if (po && Math.hypot(q.x - po.x, q.y - po.y) < po.r) R.wet = R.wet || k; for (const h of S.holes) for (const z of h.hazards || []) if (z.type === 'water' && Math.hypot(q.x - z.x, q.y - z.y) < z.r && !q.with) R.wet = R.wet || k; }
    /* a sale in the shop: somebody of that group is drawn there within a moment of it */
    for (const g of S.groups) if (g.gear > 0 && !due.has(g.id)) { due.set(g.id, t); R.sales[1]++; }
    for (const [id, at] of due) if (at >= 0) { if (G.on.some(q => q.g === id && q.at === 'shop')) { due.set(id, -1); R.sales[0]++; } else if (t - at > 4) due.set(id, -1); }
    now.phase = S.phase; prev = now;
  }, o.bot ? makeBot() : null);
  assert.equal(S.phase, 'after'); R.pupils = Object.fromEntries(sim.lessonsNow(S, CONFIG).map(l => [l.role, l.pupils.length])); R.gear = S.tally.gear; return R;
}
for (const id in DAYS) for (const rate of [1, 12]) test('the guests use the place: ' + id + ', ' + rate + ' times the speed', () => {
  const o = DAYS[id], R = watch(o, rate), say = JSON.stringify(R.use);
  for (const k of ['wrong', 'wrongBuy', 'inside', 'wet', 'dark', 'alone']) assert.equal(R[k], '', k + ': ' + R[k]);
  for (const k in o.uses) assert.ok((R.use[k] || 0) >= o.uses[k], 'hardly anybody was at the ' + k + ' (golfers times seconds): ' + say);
  assert.ok(R.sales[1] > 4 && R.sales[0] / R.sales[1] >= 0.95, 'the shop sold to a group and nobody was drawn there: ' + R.sales.join(' of '));
  assert.ok(R.far <= (rate > 1 ? 4.2 : 1.1), 'somebody jumped ' + R.far.toFixed(2) + ' in a frame'); assert.ok(R.slow <= 1.3, 'somebody was still on their way to the tee ' + R.slow.toFixed(1) + ' seconds into the hole');
  assert.ok(R.handed.size / R.buyers.size >= 0.75, 'the Shop Attendant handed over too little of what was bought: ' + R.handed.size + ' of ' + R.buyers.size);
  for (const r in R.pupils) assert.ok(R.pupils[r] > 2 && R.class[r].size >= R.pupils[r] * 0.6, 'lessons were sold and never seen: ' + r + ' ' + R.class[r].size + ' of ' + R.pupils[r]);
  if (!o.uses.range) return;
  /* balls: who hits them is who the sim sold them to */
  const L = Object.values(R.sold), hit = L.filter(q => q.hit), owed = hit.filter(q => !q.n), used = L.filter(q => q.n && q.hit).length / L.filter(q => q.n).length;
  assert.ok(R.swings > 20 && R.falls > 3 && (R.both || !o.staff.includes('range_hand')), 'nobody was swinging on a mat as the baskets went down: ' + [R.swings, R.falls]); assert.ok(owed.length <= (rate > 1 ? hit.length * 0.2 : 0), 'a group hit balls the sim never sold it: ' + owed.length + ' of ' + hit.length); assert.ok(used >= 0.5, 'baskets were sold and never hit: ' + used.toFixed(2));
});

test('each place has its own thing to do', () => { const R = watch(DAYS.public, 1), has = (k, v) => assert.ok([...R.pose[k]].some(q => v.includes(q)), k + ': ' + [...R.pose[k]]); has('range', ['swing']); has('green', ['putt']); has('short', ['swing']); });
test('a better shop sells to more of a group, and more is built is more in use', () => {
  const buys = lv => Object.values(watch(Object.assign({}, DAYS.tour, { lv }), 12).sold).reduce((n, q) => n + q.buy, 0), few = buys(2), many = buys(10); assert.ok(many > few * 2, few + ' buyers at level 2 and ' + many + ' at level 10'); assert.ok(buys(1) > 0, 'the plainest shop sells something too, with a Shop Attendant in it');
  const a = watch(DAYS.early, 12).slots, b = watch(DAYS.public, 12).slots; assert.ok(b.green > a.green, 'the putting green should have more cups as Practice is built up: ' + [a.green, b.green]);
});
test('with no Shop Attendant nobody is at the racks and nobody leaves with a bag', () => { for (const id of ['early', 'tour']) { const o = DAYS[id], R = watch(Object.assign({}, o, { staff: o.staff.filter(r => r !== 'seller') }), 12); assert.ok(R.gear === 0 && !R.use.shop && !R.buyers.size && !R.slots.shop && !Object.values(R.sold).some(q => q.buy), id + ': ' + [...R.buyers]); } });
test('a range whose hand has gone runs out of balls, and nobody hits any the sim never sold', () => { const R = watch(Object.assign({}, DAYS.range, { gone: ['range_hand'] }), 1), L = Object.values(R.sold); assert.ok(R.falls > 1 && R.swings > 20 && !L.some(q => q.hit && !q.n) && L.some(q => !q.n), JSON.stringify([R.falls, R.swings, L])); });
test('with no teacher there are no lessons, and golfers practise all the same', () => { const o = DAYS.public, R = watch(Object.assign({}, o, { staff: o.staff.filter(r => r !== 'pro' && r !== 'putter') }), 12); assert.ok(!R.use.putts && !R.use.swings && R.use.range > 250 && R.use.green > 60, JSON.stringify(R.use)); });
/* (the greenskeeper every course starts with would have it cut before the gates open) */
test('nobody pays for a shaggy putting green, so nobody putts on it', () => { const o = Object.assign({}, DAYS.range, { gone: ['greenskeeper'], pg: CONFIG.economy.practiceMinCondition - 5, bot: false }), R = watch(o, 12); assert.ok(!R.use.green, 'golfers were putting on it: ' + JSON.stringify(R.use)); });
test('a day picked up half way through has the cars of everyone on the course in the lot, and goes on', () => {
  let first = null, cars = 0, used = 0; play(course(DAYS.public), 1, (S, ctx, st, crew) => { const G = crew.guests.state(); if (!first) { first = S.groups.filter(g => g.st !== 'sched' && g.st !== 'gone').length; cars = G.cars.length; } used += G.on.filter(q => q.at).length; }, makeBot(), 1300);
  assert.ok(first > 1 && cars >= first && used > 1000, [first, cars, used].join());
});
test('the picture never moves the day: the same day with the guests drawn and without', () => {
  const skip = (k, v) => (k === 'tgt' ? undefined : v), one = seen => { const o = DAYS.public; return JSON.stringify(play(course(o), 1, seen, makeBot()), skip); }; assert.equal(one(() => {}), one(null));
});
