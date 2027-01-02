/* Run The Pub: the twelve pieces the owner asked for on 2026-12-22 ("I want all 12"), the corner and the back wall they stand
 * in, their finishes ("Free to swap once you own"), the small things they do, and the dog. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../config.js';
import { cfgFor, newBar, startNight, step, endNight, makeCtx, command, upgradeBar, replay, cashNow, liveMap, itemUnlocked, finishOf, isAway, cardFor, choiceOf } from '../sim.js';
import { buildMap, canPlace, canHang, canSpot, covers, seatsOf, placeOf } from '../map.js';
import { makeBot } from '../bot.js';
import { runNights } from '../headless.mjs';

const TWELVE = ['fireplace', 'piano', 'sofa', 'books', 'barrel', 'shuffle', 'pinball', 'coats', 'dog', 'parasol', 'cues', 'stained'], BACK = ['fireplace', 'piano', 'sofa', 'books'];
const cmd = (S, ctx, ...c) => { command(S, ...c); step(S, ctx); };
/* a pub in chapter 3 with money, locked up for the night. `size` is how many walls are out */
function after(size = 0, more = {}) {
  const bar = newBar(CONFIG, 31); bar.night = 12; bar.cash = 60000; bar.chap = { n: 3, nights: 1, cheers: 1, season: 0 }; bar.flags = { dog: 1 };
  bar.layout = { ...bar.layout, ...(size ? { wide: 1, patio: 1 } : {}), ...(size > 1 ? { wide2: 1 } : {}) }; Object.assign(bar, more);
  const ctx = makeCtx(bar, CONFIG), S = startNight(bar, CONFIG), bot = makeBot();
  while (S.phase !== 'closed' && S.tick < 40000) { bot(S, ctx); step(S, ctx); }
  cmd(S, ctx, 'lockup'); assert.equal(S.phase, 'after');
  return { bar, ctx, S };
}
const finish = (S, ctx, bar) => { if (S.card && S.picked === null) cmd(S, ctx, 'pick', 0); cmd(S, ctx, 'end'); assert.ok(S.done); return endNight(S, ctx, bar).bar; };
const of = (S, id) => S.layout.items.find(o => o.id === id);
const same = (bar, S) => { const r = replay(bar, S.log, CONFIG); assert.ok(r, 'the replay fell over'); assert.deepEqual(r.S.layout, S.layout, 'the replay built another room'); assert.equal(r.result.checksum, S.result.checksum); };

test('all twelve are on sale at the prices the owner saw, each with its finishes', () => {
  for (const id of TWELVE) { const d = CONFIG.items[id]; assert.ok(d, id); assert.ok(Object.keys(d.styles).length >= 4, id + ' has too few finishes'); assert.equal(finishOf(d, {}), Object.keys(d.styles)[0]); assert.equal(finishOf(d, { fin: 'zz' }), Object.keys(d.styles)[0]); }
  assert.equal(TWELVE.reduce((n, id) => n + CONFIG.items[id].cost, 0), 6720);
  assert.equal(TWELVE.reduce((n, id) => n + Object.keys(CONFIG.items[id].styles).length, 0), 52);
});

test('the spots grow with the walls: the corner, then one more, then four in all, and none is on top of another', () => {
  for (const [L, n, w] of [[{}, 1, 8], [{ wide: 1 }, 2, 12], [{ wide: 1, wide2: 1 }, 4, 16]]) {
    const map = buildMap(L), back = map.spots.filter(s => s.id !== 'door'); assert.equal(back.length, n); assert.equal(map.spots.length, n + 1);
    const box = back.map(s => [s.x - 1, s.x + 1]).sort((a, b) => a[0] - b[0]);
    box.forEach((b, i) => { assert.ok(b[1] <= w && (!i || b[0] >= box[i - 1][1]), 'spots overlap'); });
    assert.equal(map.spots[0].x, w - 1, 'the corner is not in the corner');
    if (n > 1) assert.ok(box[0][0] > map.pads.jukebox.x + 0.7, 'a spot is behind the jukebox');
  }
  /* the smallest pub: the jukebox moves along only when the corner is taken */
  assert.equal(buildMap({}).pads.jukebox.x, 7); assert.equal(buildMap({ items: [{ id: 'piano', spot: 'corner' }] }).pads.jukebox.x, 5);
  assert.equal(buildMap({ wide: 1, items: [{ id: 'piano', spot: 'corner' }] }).pads.jukebox.x, 7);
});

test('the biggest pub stands all four big pieces and the other eight, and the replay builds the same room', () => {
  const { bar, ctx, S } = after(2), cash = cashNow(S);
  BACK.forEach((id, i) => cmd(S, ctx, 'stand', id, ['corner', 'back1', 'back2', 'back3'][i]));
  cmd(S, ctx, 'stand', 'coats', 'door', 'white');
  cmd(S, ctx, 'place', 'barrel', 12, 6, 0, 'green'); cmd(S, ctx, 'place', 'shuffle', 10, 2, 0, 'sea'); cmd(S, ctx, 'place', 'pinball', 15, 4, 0, 'moth'); cmd(S, ctx, 'place', 'dog', 9, 11, 0, 'lab');
  cmd(S, ctx, 'place', 'parasol', 17, 9, 0, 'navy');
  const slot = (id) => liveMap(S).wallSlots.find(w => w.wall === 'b' && !canHang(liveMap(S), S.layout, CONFIG, id, 'b', w.at));
  for (const [id, f] of [['cues', 'black'], ['stained', 'fox']]) { const w = slot(id); assert.ok(w, 'no wall left for ' + id); cmd(S, ctx, 'hang', id, 'b', w.at, f); }
  for (const id of TWELVE) assert.ok(of(S, id), id + ' did not go in');
  assert.equal(cash - cashNow(S), 6720);
  assert.equal(of(S, 'stained').fin, 'fox'); assert.equal(of(S, 'dog').fin, 'lab'); assert.equal(of(S, 'shuffle').fin, 'sea');
  const next = finish(S, ctx, bar); same(bar, S);
  /* and it plays the next night, and loads as it was saved */
  assert.deepEqual(upgradeBar(JSON.parse(JSON.stringify(next)), CONFIG).layout, next.layout);
  const { results } = runNights({ nights: 2, bar: next, check: true }); assert.equal(results.reduce((n, r) => n + r.stuck, 0), 0);
});

test('a finish is free, as often as you like, and only one there is', () => {
  const { bar, ctx, S } = after(0); cmd(S, ctx, 'stand', 'piano', 'corner'); const cash = cashNow(S), uid = of(S, 'piano').uid;
  for (const f of ['ebony', 'teal', 'walnut', 'cream']) { cmd(S, ctx, 'restyle', uid, f); assert.equal(of(S, 'piano').fin, f); }
  cmd(S, ctx, 'restyle', uid, 'zz'); cmd(S, ctx, 'restyle', uid, 'constructor'); cmd(S, ctx, 'restyle', 999, 'ebony'); assert.equal(of(S, 'piano').fin, 'cream');
  assert.equal(cashNow(S), cash);
  const n = S.layout.items.length; cmd(S, ctx, 'place', 'barrel', 5, 8, 0, 'zz'); assert.equal(S.layout.items.length, n, 'a finish there is not went in');
  finish(S, ctx, bar); same(bar, S);
});

test('swapping what stands in a spot costs nothing the second time: put away is still yours', () => {
  const { bar, ctx, S } = after(1); let cash = cashNow(S);
  cmd(S, ctx, 'stand', 'piano', 'corner', 'teal'); cash -= CONFIG.items.piano.cost; assert.equal(cashNow(S), cash);
  cmd(S, ctx, 'stand', 'piano', 'back1'); assert.equal(S.layout.items.filter(o => o.id === 'piano').length, 1, 'two pianos'); assert.equal(cashNow(S), cash);
  cmd(S, ctx, 'stand', 'sofa', 'corner'); cash -= CONFIG.items.sofa.cost;
  assert.ok(!of(S, 'piano') && isAway(S.layout, 'piano'), 'the piano was not put away'); assert.equal(cashNow(S), cash);
  cmd(S, ctx, 'stand', 'piano', 'back1'); assert.equal(cashNow(S), cash, 'bringing it back cost money'); assert.equal(of(S, 'piano').fin, 'teal', 'it came back in another finish'); assert.ok(!isAway(S.layout, 'piano'));
  /* a move to a taken spot swaps the two */
  cmd(S, ctx, 'move', of(S, 'piano').uid, 'corner'); assert.equal(of(S, 'piano').spot, 'corner'); assert.equal(of(S, 'sofa').spot, 'back1');
  /* not in a spot of the wrong kind, nor one this pub does not have, nor on the floor */
  cmd(S, ctx, 'move', of(S, 'piano').uid, 'door'); cmd(S, ctx, 'move', of(S, 'piano').uid, 'back3'); assert.equal(of(S, 'piano').spot, 'corner');
  assert.ok(canSpot(liveMap(S), CONFIG, 'coats', 'corner')); assert.ok(canSpot(liveMap(S), CONFIG, 'table4', 'corner')); assert.ok(canPlace(liveMap(S), S.layout, CONFIG, 'piano', 5, 8, 0));
  cmd(S, ctx, 'stow', of(S, 'sofa').uid); assert.ok(isAway(S.layout, 'sofa'));
  const t = S.layout.items.find(o => o.id === 'plant'); cmd(S, ctx, 'stow', t.uid); assert.ok(of(S, 'plant'), 'a palm was put away');
  cmd(S, ctx, 'remove', of(S, 'piano').uid); assert.equal(cashNow(S), cash + Math.floor(CONFIG.items.piano.cost * CONFIG.sellBack));
  finish(S, ctx, bar); same(bar, S);
});

test('a tall piece closes the wall behind it, and what hung there moves along', () => {
  const { bar, ctx, S } = after(0); const n = S.layout.items.length, was = of(S, 'uncle').at; assert.equal(was, 7.5);
  cmd(S, ctx, 'stand', 'fireplace', 'corner');
  const map = liveMap(S), u = of(S, 'uncle'); assert.equal(S.layout.items.length, n + 1, 'the photo went missing');
  assert.ok(map.wallSlots.some(w => w.wall === u.wall && w.at === u.at)); assert.ok(!(u.wall === 'b' && covers(map, CONFIG.items.fireplace, 'corner', u.at)), 'the photo is behind the chimney');
  for (const at of [6.5, 7.5]) assert.ok(canHang(map, S.layout, CONFIG, 'clock', 'b', at));
  cmd(S, ctx, 'stand', 'piano', 'corner'); assert.equal(canHang(liveMap(S), S.layout, CONFIG, 'clock', 'b', 6.5), null, 'a piano closed the wall');
  finish(S, ctx, bar); same(bar, S);
  /* with every wall full there is nowhere to move it: the piece is not sold */
  const f = after(0); for (const w of liveMap(f.S).wallSlots) cmd(f.S, f.ctx, 'hang', 'poster', w.wall, w.at);
  const cash = cashNow(f.S); cmd(f.S, f.ctx, 'stand', 'fireplace', 'corner'); assert.ok(!of(f.S, 'fireplace')); assert.equal(cashNow(f.S), cash);
});

test('the walls going out: the corner moves with its piece, and nothing else moves', () => {
  const { bar, ctx, S } = after(0); cmd(S, ctx, 'stand', 'books', 'corner', 'sage');
  const at = () => placeOf(liveMap(S), CONFIG.items.books, of(S, 'books')).cx; assert.equal(at(), 7); cmd(S, ctx, 'expand', 'wide'); assert.equal(at(), 11); cmd(S, ctx, 'stand', 'sofa', 'back1');
  cmd(S, ctx, 'expand', 'wide2'); assert.equal(at(), 15); assert.equal(placeOf(liveMap(S), CONFIG.items.sofa, of(S, 'sofa')).cx, buildMap({ wide: 1 }).spots.find(s => s.id === 'back1').x);
  finish(S, ctx, bar); same(bar, S);
});

test('seats: two on the sofa and two standing at the barrel, and they count toward a chapter', () => {
  const { bar, ctx, S } = after(1, { hires: { server: 1, server2: 1, barback: 1 } }), n = seatsOf(liveMap(S), S.layout, CONFIG.items).length;
  cmd(S, ctx, 'stand', 'sofa', 'corner'); cmd(S, ctx, 'place', 'barrel', 6, 8, 0);
  const seats = seatsOf(liveMap(S), S.layout, CONFIG.items); assert.equal(seats.length, n + 4);
  const sofa = seats.filter(s => s.kind === 'sofa'), barrel = seats.filter(s => s.kind === 'barrel'); assert.equal(sofa.length, CONFIG.items.sofa.seats); assert.equal(barrel.length, CONFIG.items.barrel.seats);
  assert.ok(barrel.every(s => s.stand) && sofa.every(s => !s.stand)); assert.ok(sofa.every(s => s.serve[1] < 12), 'the sofa is served from behind');
  const next = finish(S, ctx, bar); same(bar, S);
  /* a night in it: people sit there, are served, and whoever has the sofa waits longer by its number and nothing else */
  const c2 = makeCtx(next, CONFIG), T = startNight(next, CONFIG), bot = makeBot(), sat = { sofa: 0, barrel: 0, table: 0 }, pat = {}; let served = 0;
  while (!T.done && T.tick < 40000 && T.phase !== 'after') { bot(T, c2); step(T, c2); for (const p of T.patrons) if (p.seat >= 0) { const k = c2.seats[p.seat].kind; if (sat[k] != null && p.state !== 'in') sat[k]++; pat[p.kind + (k === 'sofa' ? ':sofa' : k === 'stool' ? ':stool' : ':table')] = p.patMax; if (k === 'sofa' && p.drinks) served++; } }
  assert.ok(sat.sofa && sat.barrel && served, 'nobody used them: ' + JSON.stringify(sat));
  const kinds = Object.keys(CONFIG.patrons.kinds).filter(k => pat[k + ':sofa'] && pat[k + ':table']); assert.ok(kinds.length); for (const k of kinds) assert.ok(Math.abs(pat[k + ':sofa'] / pat[k + ':table'] - CONFIG.items.sofa.soft) < 1e-9);
});

test('the piano: everyone waits longer by its number, once', () => {
  const first = (items) => { const bar = newBar(CONFIG, 8); bar.night = 9; bar.layout = { ...bar.layout, items }; const ctx = { ...makeCtx(bar, CONFIG), vibe: 0 }, S = startNight(bar, CONFIG), bot = makeBot(); while (!S.patrons.length) { bot(S, ctx); step(S, ctx); } return S.patrons[0].patMax; };
  const P = { id: 'piano', spot: 'corner' }, none = first([]);
  assert.ok(Math.abs(first([{ uid: 1, ...P }]) / none - CONFIG.items.piano.patience) < 1e-9); assert.ok(Math.abs(first([{ uid: 1, ...P }, { uid: 2, ...P }]) / none - CONFIG.items.piano.patience) < 1e-9, 'two pianos counted twice');
});

test('games: each adds what the config says, and all of them together stop at the cap', () => {
  /* the share of guests who plan one more, over many nights, is what the chance is */
  /* the rule of a night begun before the living bar: since then a game is played and gives no chance of one more (`living.test.mjs`) */
  const G = cfgFor(CONFIG, 1).games; assert.deepEqual([G.shuffle, G.pinball, G.arcade, G.books, G.max], [0.2, 0.1, 0.1, 0.05, 0.5]);
  const all = Object.keys(G).filter(k => k !== 'max'); assert.ok(all.every(id => CONFIG.items[id]), 'a game that is not on sale'); assert.ok(all.reduce((n, k) => n + G[k], 0) > G.max, 'the cap is never reached, so this test holds nothing');
  const items = Object.fromEntries(Object.entries(CONFIG.items).map(([k, d]) => [k, { ...d, vibe: 0, tags: {}, seats: 0 }])), cfg = { ...CONFIG, items };   // the games alone: no vibe, no other crowd
  const plan = (ids) => { let more = 0, n = 0; for (let seed = 1; seed <= 24; seed++) { const bar = newBar(CONFIG, seed); bar.rules = 1; bar.night = 7; bar.layout = { ...bar.layout, items: ids.map((id, i) => ({ uid: i + 1, id, gx: 4, gy: 3 })) }; const ctx = makeCtx(bar, cfg), S = startNight(bar, cfg), bot = makeBot(), met = new Set(); while (!S.done && S.phase !== 'after' && S.tick < 40000) { bot(S, ctx); step(S, ctx); for (const p of S.patrons) if (!met.has(p.id)) { met.add(p.id); n++; more += p.plan; } } } return more / n; };
  const none = plan([]), some = plan(['shuffle']), lots = plan(all), twice = plan(all.concat(all)); assert.ok(some > none + 0.08 && some < none + 0.35, 'shuffleboard: ' + (some - none)); assert.ok(lots > some, 'every game is no better than one'); assert.equal(twice, lots, 'the cap does not hold');
});

test('the dog: a card once from Chapter 2, it comes back if you say not yet, and it is never sold', () => {
  const bar = newBar(CONFIG, 3); for (const chap of [1, 2, 3, 5]) { const b = { ...bar, night: 20, chap: { n: chap, nights: 1, cheers: 0, season: 0 }, seen: Object.fromEntries(Object.keys(CONFIG.story.cards).filter(k => CONFIG.story.cards[k].beat).map(k => [k, 1])), later: [], flags: {} }; assert.equal(cardFor(CONFIG, b) === 'dog', chap >= 2, 'chapter ' + chap); assert.notEqual(cardFor(CONFIG, { ...b, seen: { ...b.seen, dog: 19 } }), 'dog'); assert.notEqual(cardFor(CONFIG, { ...b, flags: { dog: 1 } }), 'dog'); assert.equal(cardFor(CONFIG, { ...b, seen: { ...b.seen, dog: 17 }, later: [{ card: 'dog', at: 20 }] }), 'dog'); }
  assert.ok(choiceOf(CONFIG, 'dog', 0, {}).flag === 'dog'); for (const c of CONFIG.story.cards.dog.choices) assert.ok(!c.cash && !c.rep && !c.tomorrow, 'the dog changes a number');
  const { bar: b2, ctx, S } = after(0); S.flags.dog = 0; assert.ok(!itemUnlocked(S, CONFIG, 'dog')); S.flags.dog = 1; assert.ok(itemUnlocked(S, CONFIG, 'dog'));
  cmd(S, ctx, 'place', 'dog', 6, 4, 0, 'beagle'); const cash = cashNow(S), d = of(S, 'dog'); assert.equal(d.fin, 'beagle');
  cmd(S, ctx, 'place', 'dog', 6, 8, 0, 'lab'); assert.equal(S.layout.items.filter(o => o.id === 'dog').length, 1, 'two dogs');
  cmd(S, ctx, 'remove', d.uid); assert.ok(of(S, 'dog'), 'the dog was sold'); cmd(S, ctx, 'restyle', d.uid, 'lab'); assert.equal(of(S, 'dog').fin, 'beagle');
  cmd(S, ctx, 'move', d.uid, 6, 9, 0); assert.equal(of(S, 'dog').gy, 9);
  cmd(S, ctx, 'stow', d.uid); assert.ok(!of(S, 'dog')); cmd(S, ctx, 'place', 'dog', 5, 8, 0, 'collie'); assert.equal(of(S, 'dog').fin, 'beagle', 'it came back another dog'); assert.equal(cashNow(S), cash);
  finish(S, ctx, b2); same(b2, S);
});

test('a pub saved before the twelve loads the same, and the auto-player leaves the spots alone', () => {
  const old = JSON.parse(JSON.stringify(newBar(CONFIG, 4))); delete old.layout.away; old.layout.items.push({ uid: 9, id: 'arcade', gx: 7, gy: 8, rot: 0 }); old.layout.nextUid = 10;
  const up = upgradeBar(old, CONFIG); assert.deepEqual(up.layout.items, old.layout.items); assert.deepEqual(up.layout.away, []);
  const map = buildMap(up.layout); assert.equal(map.pads.jukebox.x, 7);
  const { bar } = runNights({ nights: 12, seed: 6 }); assert.ok(bar.layout.items.every(o => !o.spot));
});

test('patio only, and against a wall, still hold for the new ones', () => {
  const { S } = after(1), map = liveMap(S); assert.ok(canPlace(map, S.layout, CONFIG, 'parasol', 6, 8, 0)); assert.equal(canPlace(map, S.layout, CONFIG, 'parasol', 13, 9, 0), null); assert.ok(canPlace(map, S.layout, CONFIG, 'pinball', 6, 8, 0)); assert.equal(canPlace(map, S.layout, CONFIG, 'pinball', 11, 8, 0), null);
});
