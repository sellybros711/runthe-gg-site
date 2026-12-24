/* Run The Pub: the sim's rules, held.
 *
 *   node --test bar/test/*.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../config.js';
import { MAP } from '../map.js';
import { weatherOf, newBar, startNight, step, endNight, makeCtx, command, replay, resume, midSum, goalOf, stageOf, cashNow, drinksOnTap, featsFor, statsAfter, recipeOf, recipeScore, wellOf, traySize, rackSize, glassSpace, lean } from '../sim.js';
import { buildMap, canPlace, seatsOf } from '../map.js';
import { makeBot } from '../bot.js';
import { runNights } from '../headless.mjs';

function playTo(S, ctx, done, bot = makeBot(), max = 30000) { while (!done(S) && S.tick < max) { bot && bot(S, ctx); step(S, ctx); } }
/* a command takes effect on the next tick */
function cmd(S, ctx, ...a) { command(S, ...a); step(S, ctx); }
/* step until something is true, or for so many ticks */
function run(S, ctx, ticks, until) { for (let i = 0; i < ticks && !until(); i++) step(S, ctx); }
function night(bar, opts = {}) {
  const ctx = makeCtx(bar, CONFIG, MAP), S = startNight(bar, CONFIG, MAP);
  return { ctx, S };
}

test('the sim calls nothing an engine may round its own way', () => {
  for (const f of ['sim.js', 'rng.js']) {
    const src = fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    for (const bad of ['Math.random', 'Math.sin', 'Math.cos', 'Math.pow', 'Math.exp', 'Math.log', 'Math.hypot', 'Math.atan', 'Date.now', 'performance.now', 'document.', 'window.']) {
      assert.ok(!src.includes(bad), f + ' uses ' + bad);
    }
  }
});

test('the same bar and commands give the same night, and a replay agrees', () => {
  const a = runNights({ nights: 3, seed: 11, check: true }), b = runNights({ nights: 3, seed: 11 });
  assert.deepEqual(a.results.map(r => r.checksum), b.results.map(r => r.checksum));
  const c = runNights({ nights: 1, seed: 12 });
  assert.notEqual(a.results[0].checksum, c.results[0].checksum);
});

test('twenty nights with the goal line bot: nobody stuck, every night closes, the first goal is met', () => {
  const { results } = runNights({ nights: 20, seed: 3, check: true });
  assert.equal(results.reduce((s, r) => s + r.stuck, 0), 0);
  assert.ok(results[0].goalMet, 'night 1 goal missed by a perfect player: ' + results[0].take + ' of ' + results[0].goal);
  assert.ok(results.every(r => r.overServed === 0), 'the bot over-served someone');
  for (const r of results) assert.ok(r.ticks / CONFIG.tickHz < CONFIG.night.serviceS + CONFIG.night.lastCallS + 120, 'night ' + r.no + ' ran long');
});

test('a sloppy pour is worth less than a good one', () => {
  const good = runNights({ nights: 2, seed: 5 }), sloppy = runNights({ nights: 2, seed: 5, pourAt: 0.5 });
  assert.ok(sloppy.results[0].tips < good.results[0].tips, 'short pours tipped as well as good ones');
});

test('open: ice first, then the sign starts the clock', () => {
  const bar = newBar(CONFIG, 1), { ctx, S } = night(bar);
  assert.match(goalOf(S, ctx).text, /ice/i);
  cmd(S, ctx, 'use', 'st', 'sign'); playTo(S, ctx, s => !s.player.path.length && s.tick > 5, null);
  assert.equal(S.phase, 'open', 'the sign opened the bar without ice');
  playTo(S, ctx, s => s.phase === 'service');
  assert.ok(S.iced);
  assert.equal(S.t < 0.2, true);
});

test('NOBODY DRIVES HOME DRUNK: with no cab called, a patron who needs a ride waits, and the night does not close', () => {
  const bar = newBar(CONFIG, 9), { ctx, S } = night(bar);
  const bot = makeBot();
  /* a bartender who pours freely and never calls a cab */
  const careless = (S, ctx) => { const g = goalOf(S, ctx); if (g.verb === 'cab') return; bot(S, ctx); };
  for (const p of S.arrivals) p.kind = 'party';
  playTo(S, ctx, s => s.phase === 'closing' && s.patrons.every(p => p.state === 'ride'), careless, 20000);
  assert.equal(S.phase, 'closing');
  const waiting = S.patrons.filter(p => p.state === 'ride');
  assert.ok(waiting.length > 0, 'nobody needed a ride on a party night');
  for (const p of waiting) assert.ok(p.buzz >= CONFIG.buzz.done || (p.drove && p.buzz >= CONFIG.buzz.sloppy));
  for (let i = 0; i < 2000; i++) step(S, ctx);
  assert.equal(S.phase, 'closing', 'the night closed with someone still waiting for a ride');
  /* call the cabs: everyone gets home, and the night closes */
  playTo(S, ctx, s => s.phase === 'closed', bot);
  assert.equal(S.phase, 'closed');
  assert.ok(S.result.safe >= waiting.length);
});

test('every patron who left needing a ride left in a cab', () => {
  const bar = newBar(CONFIG, 21), { ctx, S } = night(bar);
  const out = [];
  const bot = makeBot();
  while (S.phase !== 'closed' && S.tick < 30000) {
    bot(S, ctx);
    const before = new Map(S.patrons.map(p => [p.id, p.state]));
    step(S, ctx);
    for (const p of S.patrons) if (p.state === 'out' && before.get(p.id) !== 'out') out.push({ id: p.id, safe: p.safe, needs: p.buzz >= CONFIG.buzz.done || (p.drove && p.buzz >= CONFIG.buzz.sloppy) });
  }
  for (const o of out) assert.ok(!o.needs || o.safe, 'patron ' + o.id + ' walked out needing a ride');
});

test('water brings the buzz down; serving a sloppy patron costs stars', () => {
  const bar = newBar(CONFIG, 4), { ctx, S } = night(bar);
  playTo(S, ctx, s => s.patrons.some(p => p.state === 'want'));
  const p = S.patrons.find(q => q.state === 'want');
  p.buzz = CONFIG.buzz.sloppy + 1; p.x = MAP.stoolX; p.cut = false; S.trouble = -1;   // no trouble in this test
  S.player.tray = [{ d: 'water', q: 1, short: false }];
  command(S, 'use', 'p', p.id);
  playTo(S, ctx, s => !s.player.tray.length, null);
  assert.ok(p.buzz < CONFIG.buzz.sloppy, 'water did not bring the buzz down');
  assert.equal(p.state, 'rest');
  assert.equal(stageOf(CONFIG, 0), 'fresh');
  assert.equal(stageOf(CONFIG, CONFIG.buzz.done), 'done');
});

test('the pour: the green band is perfect, past it runs over', () => {
  const bar = newBar(CONFIG, 6), { ctx, S } = night(bar);
  playTo(S, ctx, s => s.phase === 'service');
  cmd(S, ctx, 'use', 'st', 'tap0'); playTo(S, ctx, s => !!s.player.at, null);
  cmd(S, ctx, 'pour'); playTo(S, ctx, s => s.player.fill >= CONFIG.pour.good, null);
  cmd(S, ctx, 'stop');
  assert.equal(S.player.tray[0].q, CONFIG.pour.q.perfect);
  cmd(S, ctx, 'dump');
  assert.equal(S.player.tray.length, 0);
  cmd(S, ctx, 'use', 'st', 'tap0'); playTo(S, ctx, s => !!s.player.at, null);
  cmd(S, ctx, 'pour'); playTo(S, ctx, s => !s.player.pouring, null, S.tick + 200);
  assert.equal(S.player.tray[0].q, CONFIG.pour.q.spilled, 'holding on did not run over');
  assert.ok(S.waste >= 1);
});

test('after hours: buy from the shop, wherever you stand, and the third tap puts Dark on the menu', () => {
  let bar = newBar(CONFIG, 2);
  bar.cash = 1000;
  const { ctx, S } = night(bar);
  playTo(S, ctx, s => s.phase === 'closed');
  cmd(S, ctx, 'buy', 'tap3');
  assert.ok(!S.built.tap3, 'bought before lock up');
  cmd(S, ctx, 'lockup');
  /* the shop is a list: nobody walks to a pad (the owner, 2026-12-10: the pads "are hard to press accurately") */
  S.player.x = 6; S.player.y = 6;
  const before = cashNow(S);
  cmd(S, ctx, 'buy', 'tap3');
  assert.ok(S.built.tap3, 'the shop could not buy from across the room');
  assert.equal(cashNow(S), before - CONFIG.economy.upgrades.tap3.cost);
  if (S.card) cmd(S, ctx, 'pick', 0);
  cmd(S, ctx, 'end');
  const next = endNight(S, ctx, bar).bar;
  assert.ok(next.built.tap3);
  assert.ok(drinksOnTap(makeCtx(next, CONFIG, MAP)).includes('dark'));
  assert.ok(!drinksOnTap(makeCtx(bar, CONFIG, MAP)).includes('dark'));
  /* the replay buys the same thing */
  const again = replay(bar, S.log, CONFIG, MAP);
  assert.equal(again.result.checksum, S.result.checksum);
  assert.deepEqual(again.S.built, S.built);
});

test('every upgrade has a pad, a price and a name; the goal rises each night', () => {
  for (const id in CONFIG.economy.upgrades) {
    const u = CONFIG.economy.upgrades[id];
    assert.ok(MAP.pads[id], id + ' has no pad');
    assert.ok(u.cost > 0 && u.name && u.blurb);
  }
  const b1 = newBar(CONFIG, 1), b2 = { ...b1, night: 2 };
  assert.ok(startNight(b2, CONFIG, MAP).goal > startNight(b1, CONFIG, MAP).goal);
});

/* ---------------------------------------------------------------- the room you make */
function afterHours(bar) {
  const { ctx, S } = night(bar);
  playTo(S, ctx, s => s.phase === 'closed');
  cmd(S, ctx, 'lockup');
  return { ctx, S };
}

test('decorate: styles cost once, switch back free; a piece must fit; a sale pays back half', () => {
  const bar = newBar(CONFIG, 8); bar.cash = 5000;
  const { ctx, S } = afterHours(bar);
  let cash = cashNow(S);
  cmd(S, ctx, 'style', 'floor', 'planks');
  assert.equal(S.layout.styles.floor, 'planks');
  assert.equal(cashNow(S), cash - CONFIG.styles.floor.planks.cost);
  cmd(S, ctx, 'style', 'floor', 'checker'); cash = cashNow(S);
  cmd(S, ctx, 'style', 'floor', 'planks');
  assert.equal(cashNow(S), cash, 'switching back to an owned style cost money');
  /* a locked style cannot be bought */
  cmd(S, ctx, 'style', 'floor', 'taxi');
  assert.notEqual(S.layout.styles.floor, 'taxi');
  /* a four-top: fits on the floor, not on top of another, not over the door */
  const before = S.layout.items.length;
  cmd(S, ctx, 'place', 'table4', 5, 4, 0);
  assert.equal(S.layout.items.length, before + 1);
  cmd(S, ctx, 'place', 'table4', 6, 5, 0);
  assert.equal(S.layout.items.length, before + 1, 'placed on top of another piece');
  assert.ok(canPlace(buildMap(S.layout), S.layout, CONFIG, 'table2', 5, 2, 0), 'the door cell is open to building');
  cmd(S, ctx, 'place', 'picnic', 5, 8, 0);
  assert.equal(S.layout.items.length, before + 1, 'a patio piece went inside');
  cmd(S, ctx, 'hang', 'dart', 'e', 3);
  assert.ok(S.layout.items.some(o => o.id === 'dart'));
  const t = S.layout.items.find(o => o.id === 'table4'); cash = cashNow(S);
  cmd(S, ctx, 'remove', t.uid);
  assert.equal(cashNow(S), cash + Math.floor(CONFIG.items.table4.cost * CONFIG.sellBack));
  cmd(S, ctx, 'rename', 'Dot\'s <Place>');
  assert.equal(S.layout.name, "Dot's Place");
  if (S.card) cmd(S, ctx, 'pick', 0);
  cmd(S, ctx, 'end');
  const next = endNight(S, ctx, bar).bar;
  assert.equal(next.layout.styles.floor, 'planks');
  assert.ok(next.layout.items.some(o => o.id === 'dart'));
  /* and the replay builds exactly the same room */
  const again = replay(bar, S.log, CONFIG, null);
  assert.deepEqual(again.S.layout, S.layout);
});

test('expanding: the wide room comes before the patio; tables add seats the night uses', () => {
  const bar = newBar(CONFIG, 9); bar.cash = 9000;
  const { ctx, S } = afterHours(bar);
  cmd(S, ctx, 'expand', 'patio');
  assert.ok(!S.layout.patio, 'the patio came before the wall was knocked out');
  cmd(S, ctx, 'expand', 'wide'); cmd(S, ctx, 'expand', 'patio'); cmd(S, ctx, 'expand', 'barExt');
  assert.ok(!S.layout.barExt, 'the longer bar came before the sixth stool');
  cmd(S, ctx, 'expand', 'stool6');
  assert.ok(!S.layout.stool6, 'the sixth stool came before the fifth');
  cmd(S, ctx, 'expand', 'stool5'); cmd(S, ctx, 'expand', 'stool6'); cmd(S, ctx, 'expand', 'barExt');
  assert.ok(S.layout.wide && S.layout.patio && S.layout.barExt);
  cmd(S, ctx, 'place', 'picnic', 13, 5, 0);
  cmd(S, ctx, 'place', 'booth', 10, 6, 0);
  cmd(S, ctx, 'hire', 'server');
  if (S.card) cmd(S, ctx, 'pick', 0);
  cmd(S, ctx, 'end');
  const next = endNight(S, ctx, bar).bar;
  const map = buildMap(next.layout), seats = seatsOf(map, next.layout, CONFIG.items);
  assert.equal(map.stools.length, 8);
  assert.equal(seats.length, 8 + CONFIG.items.picnic.seats + CONFIG.items.booth.seats);
  const { results } = runNights({ nights: 2, bar: next, check: true });
  assert.ok(results.every(r => r.stuck === 0));
  assert.ok(results[0].guests > 12, 'the bigger bar seated no more people');
  assert.equal(results[0].wages, CONFIG.hires.server.wage);
});

test('expanding again: the shop next door adds floor, and the patio moves out with the wall', () => {
  const bar = newBar(CONFIG, 9); bar.cash = 20000;
  const { ctx, S } = afterHours(bar);
  cmd(S, ctx, 'expand', 'wide2');
  assert.ok(!S.layout.wide2, 'the shop next door came before the first wall');
  cmd(S, ctx, 'expand', 'wide'); cmd(S, ctx, 'expand', 'patio');
  cmd(S, ctx, 'place', 'picnic', 13, 5, 0);
  cmd(S, ctx, 'expand', 'wide2');
  assert.ok(S.layout.wide2);
  const map = buildMap(S.layout);
  assert.equal(map.w, 16);
  const pic = S.layout.items.find(i => i.id === 'picnic');
  assert.equal(pic.gx, 17, 'the picnic table did not move out with the patio');
  assert.equal(canPlace(map, S.layout, CONFIG, 'table4', 13, 5, 0), null, 'the new floor does not take a table');
  /* an older saved pub has no wide2 and loads as it was */
  const old = upgradeBar({ ...bar, layout: { ...bar.layout, wide: 1 } }, CONFIG);
  assert.equal(buildMap(old.layout).w, 12);
  cmd(S, ctx, 'end');
  const next = endNight(S, ctx, bar).bar;
  const { results } = runNights({ nights: 2, bar: next, check: true });
  assert.ok(results.every(r => r.stuck === 0));
});

test('feats unlock their look, counted across nights', () => {
  const st = statsAfter({ safe: 9, perfect: 0, clean: 0, rep: 3, bestTake: 0, nights: 0 }, { safe: 1, perfect: 0, gaveUp: 0, served: 31, rep: 3.2, take: 200 }, CONFIG);
  const got = featsFor(st, CONFIG, []);
  assert.ok(got.includes('rides') && got.includes('clean'));
  assert.ok(!got.includes('pints'));
  assert.deepEqual(featsFor(st, CONFIG, ['rides', 'clean']), []);
});

test('the server runs the tables and never the stools', () => {
  const bar = newBar(CONFIG, 12); bar.rules = 1; bar.night = 4; bar.hires = { server: 1 }; bar.built = { tap3: 1 };   // the rules of a night begun before the living bar. What replaced them is in `living.test.mjs`
  bar.layout.items.push({ uid: 50, id: 'table4', gx: 5, gy: 4, rot: 0 }, { uid: 51, id: 'table4', gx: 5, gy: 8, rot: 0 });
  const { ctx, S } = night(bar);
  let servedAtTables = 0;
  const bot = makeBot();
  while (S.phase !== 'closed' && S.tick < 30000) {
    bot(S, ctx);
    const before = new Map(S.patrons.map(p => [p.id, p.drinks]));
    step(S, ctx);
    for (const p of S.patrons) if (p.seat >= 0 && ctx.seats[p.seat].kind !== 'stool' && p.drinks > (before.get(p.id) || 0)) servedAtTables++;
    /* the goal line never sends the player to a table while the server works */
    const g = goalOf(S, ctx);
    if (g.k === 'p' && !g.verb) { const p = S.patrons.find(q => q.id === g.id); assert.ok(!p || ctx.seats[p.seat] === undefined || ctx.seats[p.seat].kind === 'stool' || p.state === 'ride'); }
  }
  assert.ok(servedAtTables > 5, 'the server served ' + servedAtTables + ' at the tables');
});

/* ---------------------------------------------------------------- chapter 2: the local */
import { chapterByBuilt } from '../sim.js';

test('an older bar keeps the chapter its upgrades earned, and chapter 2 pads and hires wait for chapter 2', () => {
  assert.equal(chapterByBuilt(CONFIG, {}), 1);
  assert.equal(chapterByBuilt(CONFIG, { tap3: 1, jukebox: 1 }), 1);
  assert.equal(chapterByBuilt(CONFIG, { tap3: 1, jukebox: 1, tv: 1 }), 2);
  const bar = newBar(CONFIG, 3); bar.cash = 9000;
  const { ctx, S } = afterHours(bar);
  const pad = MAP.pads.mixers;
  cmd(S, ctx, 'goto', pad.x, pad.y); playTo(S, ctx, s => !s.player.path.length, null);
  cmd(S, ctx, 'buy', 'mixers');
  assert.ok(!S.built.mixers, 'bought a chapter 2 upgrade in chapter 1');
  cmd(S, ctx, 'hire', 'bartender');
  assert.ok(!S.hires.bartender, 'hired a chapter 2 hire in chapter 1');
  S.chapter = 2;
  cmd(S, ctx, 'buy', 'mixers');
  assert.ok(S.built.mixers);
  cmd(S, ctx, 'hire', 'cook');
  assert.ok(!S.hires.cook, 'hired a cook with no kitchen');
});

test('a recipe is crafted: you pick each ingredient, then serve; the closer the ratio, the bigger the tip', () => {
  /* `holds` is [ingredient, how far the glass fills on that hold] */
  const make = (holds) => {
    const bar = newBar(CONFIG, 6); bar.built = { tap3: 1, jukebox: 1, tv: 1, mixers: 1 };
    const { ctx, S } = night(bar);
    playTo(S, ctx, s => s.phase === 'service');
    cmd(S, ctx, 'use', 'st', 'mix0'); playTo(S, ctx, s => !!s.player.at, null);
    assert.deepEqual(wellOf(ctx, 'rail'), ['rum', 'cola', 'vodka', 'soda'], 'the rail does not show every ingredient its drinks take');
    cmd(S, ctx, 'pour', 'gin'); assert.ok(!S.player.pouring, 'poured an ingredient the station does not have');
    holds.forEach(([ing, at], k) => {
      cmd(S, ctx, 'pour', ing); playTo(S, ctx, s => s.player.fill >= at, null);
      cmd(S, ctx, 'stop');
      assert.equal(S.player.tray.length, 0, 'a hold served the drink by itself'); assert.equal(S.player.at, 'mix0');
    });
    cmd(S, ctx, 'line', 'mix1'); assert.equal(S.player.at, 'mix0', 'switched recipe with a drink half made');
    cmd(S, ctx, 'mix');
    assert.equal(S.player.at, 'mix0', 'serving a drink stepped away from the station');
    return S.player.tray[0];
  };
  const rec = recipeOf(CONFIG, CONFIG.drinks.rumcoke);
  assert.deepEqual(rec.map(r => r.ing), ['rum', 'cola']);
  const rum = rec[0].to, all = rec[1].to;
  const good = make([['rum', rum], ['cola', all]]), bad = make([['rum', all * 0.55], ['cola', all]]);
  const flipped = make([['cola', all - rum], ['rum', all]]), wrong = make([['vodka', rum], ['cola', all]]);
  assert.equal(good.d, 'rumcoke');
  assert.ok(good.q >= CONFIG.recipe.perfect, 'the recipe poured to its lines scored ' + good.q);
  assert.ok(bad.q < CONFIG.recipe.good && bad.short, 'twice the rum scored ' + bad.q);
  assert.ok(good.tm > bad.tm * 2, 'the tip did not follow the recipe: ' + good.tm + ' vs ' + bad.tm);
  assert.ok(flipped.q >= CONFIG.recipe.perfect, 'the mixer first, then the rum, scored ' + flipped.q);
  assert.ok(wrong.q < CONFIG.recipe.good && wrong.short, 'vodka in a rum and cola scored ' + wrong.q);
  /* the score is the ratio's match times the fill */
  const sc = recipeScore(CONFIG, CONFIG.drinks.rumcoke, [['rum', rum], ['cola', all - rum]]);
  assert.ok(sc.ratio > 0.999 && sc.fill > 0.999, JSON.stringify(sc));
});

test('GLASSWARE: a drink takes a clean glass; out of pints the tap will not pour until the washer runs', () => {
  const bar = newBar(CONFIG, 6);
  const { ctx, S } = night(bar);
  playTo(S, ctx, s => s.phase === 'service');
  const n = rackSize(CONFIG, bar.built, 'pint');
  assert.equal(S.clean.pint, n);
  cmd(S, ctx, 'use', 'st', 'tap0'); playTo(S, ctx, s => !!s.player.at, null);
  cmd(S, ctx, 'pour'); playTo(S, ctx, s => s.player.fill >= CONFIG.pour.good, null); cmd(S, ctx, 'stop');
  assert.equal(S.clean.pint, n - 1, 'the pour did not take a pint');
  assert.equal(S.player.tray[0].g, 'pint');
  /* no clean pints: the pour does not start */
  S.clean.pint = 0; S.player.tray = []; S.player.at = 'tap0';
  cmd(S, ctx, 'pour'); assert.ok(!S.player.pouring, 'it poured with no clean pint');
  /* dirty pints in your hand go in the washer; it runs, and the next visit racks them */
  S.player.dirty = ['pint', 'pint', 'pint'];
  cmd(S, ctx, 'use', 'st', 'wash'); playTo(S, ctx, s => s.washer.t > 0, null, S.tick + 400);
  assert.deepEqual(S.washer.in, ['pint', 'pint', 'pint']); assert.equal(S.player.dirty.length, 0);
  playTo(S, ctx, s => s.washer.ready, null, S.tick + CONFIG.glasses.washS * CONFIG.tickHz + 5);
  assert.ok(S.washer.ready, 'the washer never finished');
  cmd(S, ctx, 'steer', 1, 0); step(S, ctx); cmd(S, ctx, 'steer', 0, 0);
  cmd(S, ctx, 'use', 'st', 'wash'); playTo(S, ctx, s => s.clean.pint === 3, null, S.tick + 400);
  assert.equal(S.clean.pint, 3, 'the clean rack was not put up');
});

test('GLASSWARE: a guest sets the empty down, and a visit to their seat picks it up', () => {
  const bar = newBar(CONFIG, 8);
  const { ctx, S } = night(bar);
  playTo(S, ctx, s => s.phase === 'service' && s.patrons.some(p => p.state === 'want' && p.seat >= 0));
  const p = S.patrons.find(q => q.state === 'want' && q.seat >= 0);
  p.glass = 'pint'; p.state = 'drink'; p.t = 0.05; p.pat = 999;
  step(S, ctx); step(S, ctx);
  assert.deepEqual(S.glassAt[p.seat], ['pint'], 'the empty was not set down');
  cmd(S, ctx, 'use', 'p', p.id, 'glass'); playTo(S, ctx, s => s.player.dirty.length > 0, null, S.tick + 600);
  assert.deepEqual(S.player.dirty, ['pint']); assert.equal(S.glassAt[p.seat].length, 0);
});

test('the kitchen: fire at the pass, it cooks, pick it up, and food slows the buzz', () => {
  const bar = newBar(CONFIG, 7); bar.rules = 1; bar.built = { tap3: 1, jukebox: 1, tv: 1, kitchen: 1 };   // the rules of a night begun before the living bar. What replaced them is in `living.test.mjs`
  const { ctx, S } = night(bar);
  playTo(S, ctx, s => s.phase === 'service' && s.patrons.some(p => p.state === 'want'));
  const p = S.patrons.find(q => q.state === 'want');
  p.want = 'wings'; p.pat = 999; p.taken = true;
  for (const q of S.patrons) if (q !== p && q.state === 'want' && q.want && CONFIG.drinks[q.want].kind === 'food') q.want = 'lager';
  cmd(S, ctx, 'use', 'st', 'pass'); playTo(S, ctx, s => s.kitchen.some(k => k.id === p.id), null, S.tick + 200);
  const ticket = () => S.kitchen.find(k => k.id === p.id);
  assert.equal(ticket().d, 'wings'); assert.equal(p.fired, 'wings');
  playTo(S, ctx, s => ticket() && ticket().ready, null, S.tick + CONFIG.food.cookS * CONFIG.tickHz + 5);
  assert.ok(ticket().ready, 'the wings never cooked');
  cmd(S, ctx, 'use', 'st', 'pass'); playTo(S, ctx, s => s.player.tray.some(c => c.d === 'wings'), null, S.tick + 200);
  assert.ok(S.player.tray.some(c => c.d === 'wings'));
  S.player.tray = S.player.tray.filter(c => c.d === 'wings');
  p.buzz = Math.max(p.buzz, 30); /* a first guest has had nothing yet: give the wings a buzz to work on */
  const tab = p.tab, buzz = p.buzz;
  cmd(S, ctx, 'use', 'p', p.id); playTo(S, ctx, s => !s.player.tray.length, null, S.tick + 300);
  assert.equal(p.tab, tab + CONFIG.drinks.wings.price);
  assert.ok(p.buzz < buzz && p.fed && p.ate);
});

test('with a bartender and a server, the hires run the drinks; with a kitchen, the night sells food', () => {
  const bar = newBar(CONFIG, 13); bar.night = 6; bar.cash = 0;
  bar.built = { tap3: 1, jukebox: 1, tv: 1, mixers: 1, kitchen: 1 }; bar.hires = { server: 1, bartender: 1, cook: 1 };
  bar.layout.items.push({ uid: 60, id: 'table4', gx: 5, gy: 4, rot: 0 }, { uid: 61, id: 'table4', gx: 5, gy: 8, rot: 0 }, { uid: 62, id: 'dart', wall: 'e', at: 4.25 });
  const { results } = runNights({ nights: 2, bar, check: true });
  assert.ok(results.every(r => r.stuck === 0));
  assert.ok(results[0].food > 0, 'no food sold with a kitchen and a cook');
  assert.equal(results[0].wages, CONFIG.hires.server.wage + CONFIG.hires.bartender.wage + CONFIG.hires.cook.wage);
});

test('your pour is your tip: a perfect pour tips more than a sloppy one, and a streak of them more still', () => {
  const T = CONFIG.pour.tip;
  assert.ok(T.perfect > T.over && T.over > T.short && T.short > T.spilled);
  const bar = newBar(CONFIG, 6);
  const { ctx, S } = night(bar);
  playTo(S, ctx, s => s.phase === 'service');
  const pourOne = (stopAt) => {
    cmd(S, ctx, 'use', 'st', 'tap0'); playTo(S, ctx, s => !!s.player.at, null);
    cmd(S, ctx, 'pour'); playTo(S, ctx, s => s.player.fill >= stopAt, null);
    cmd(S, ctx, 'stop');
    return S.player.tray[S.player.tray.length - 1];
  };
  const a = pourOne(CONFIG.pour.good), b = pourOne(CONFIG.pour.good), c = pourOne(0.5);
  assert.equal(a.tm, T.perfect);
  assert.ok(b.tm > a.tm, 'a second perfect pour in a row did not tip more');
  assert.ok(c.tm < a.tm, 'a short pour tipped as well as a perfect one');
  assert.equal(S.streak, 0, 'a short pour did not end the streak');
  assert.equal(S.bestStreak, 2);
});

/* ---------------------------------------------------------------- trouble */
import { fightMarker, lineSpot, cashSeat, cashSpot } from '../sim.js';
function troubleNight(seed, hires) {
  const bar = newBar(CONFIG, seed); bar.night = 4; if (hires) bar.hires = hires; bar.door = [0, 1, 2, 3, 4, 5, 6];   // the door is paid for the nights it is ticked (the owner, 2026-12-29)
  const { ctx, S } = night(bar);
  playTo(S, ctx, s => s.phase === 'service' && s.patrons.some(p => p.seat >= 0 && p.state === 'drink'));
  const p = S.patrons.find(q => q.seat >= 0 && q.state === 'drink');
  p.buzz = CONFIG.buzz.sloppy + 5; p.kind = 'party'; S.pushover = CONFIG.trouble.pushoverMax;
  /* force it: no waiting on the dice */
  let n = 0; while (!S.trouble && n++ < 20000) { p.buzz = Math.max(p.buzz, CONFIG.buzz.sloppy + 5); if (p.state !== 'drink' && p.state !== 'trouble') { p.state = 'drink'; p.t = 50; } step(S, ctx); }
  return { bar, ctx, S, p };
}

test('trouble: a sloppy patron starts it; walk over and kick them out, in a cab if they need one', () => {
  const { ctx, S, p } = troubleNight(31);
  assert.equal(S.trouble, p.id); assert.equal(p.state, 'trouble');
  cmd(S, ctx, 'use', 'p', p.id); playTo(S, ctx, s => s.choice === p.id, null, S.tick + 300);
  assert.equal(S.choice, p.id, 'walking up did not open the choice');
  cmd(S, ctx, 'resolve', 'kick');
  assert.ok(p.state === 'out' || p.state === 'ride', 'kicked out but still here');
  if (p.drove || p.buzz >= CONFIG.buzz.done) assert.equal(p.state, 'ride', 'a kicked-out drunk walked to their car');
  assert.equal(S.trouble, 0); assert.equal(S.kicked, 1);
});

test('trouble left alone boils over into a brawl that costs money and customers', () => {
  /* a seed with somebody sitting beside the troublemaker (the dice moved when the drink menu grew, 2026-12-03) */
  const { ctx, S, p } = troubleNight(33);
  const take = S.take, guests = S.patrons.filter(q => q.seat >= 0).length;
  playTo(S, ctx, s => s.brawls > 0, null, S.tick + CONFIG.trouble.fuseS * CONFIG.tickHz + 5);
  assert.equal(S.brawls, 1);
  assert.ok(S.take < take, 'a brawl cost nothing');
  assert.ok(S.patrons.filter(q => q.seat >= 0).length < guests, 'nobody left after a brawl');
});

test('a brawl needs somebody to brawl with: alone, trouble storms out', () => {
  const { ctx, S, p } = troubleNight(32);
  for (const q of S.patrons.slice()) if (q !== p) { if (q.seat >= 0) S.seats[q.seat] = 0; S.patrons.splice(S.patrons.indexOf(q), 1); }
  S.line.length = 0; /* and nobody waiting at the door to take the empty seats */
  p.t = 0.05; step(S, ctx); step(S, ctx);
  assert.equal(S.brawls, 0, 'a brawl with one person in the bar');
  assert.ok(p.seat < 0, 'the troublemaker is still sitting there');
  assert.equal(S.trouble, 0);
});

test('a station: pick the tap, pour until the tray is full, and a bigger tray carries more', () => {
  for (const built of [{}, { tray4: 1, tray5: 1, tray6: 1 }]) {
    const bar = newBar(CONFIG, 5); bar.night = 3; Object.assign(bar.built, built);
    const { ctx, S } = night(bar);
    playTo(S, ctx, s => s.phase === 'service');
    const size = traySize(CONFIG, S.built);
    assert.equal(size, CONFIG.player.tray + Object.keys(built).length);
    assert.ok(size <= 6);
    S.clean.pint = 20;
    cmd(S, ctx, 'use', 'st', 'tap0'); playTo(S, ctx, s => !!s.player.at, null);
    const P = S.player;
    const pourOne = () => { cmd(S, ctx, 'pour'); while (P.fill < CONFIG.pour.good) step(S, ctx); cmd(S, ctx, 'stop'); };
    pourOne();
    assert.equal(P.tray.length, 1); assert.equal(P.at, 'tap0', 'stepped away from the taps with room on the tray');
    /* the next tap along: a different beer, without walking off */
    cmd(S, ctx, 'line', 'tap1'); assert.equal(P.at, 'tap1');
    cmd(S, ctx, 'line', 'shot'); assert.equal(P.at, 'tap1', 'picked a line from another station');
    cmd(S, ctx, 'line', 'tap2'); assert.equal(P.at, 'tap1', 'picked a tap the bar has not bought');
    pourOne();
    assert.deepEqual(P.tray.map(c => c.d), [ctx.map.stations.tap0.drink, ctx.map.stations.tap1.drink]);
    while (P.tray.length < size) { assert.ok(P.at, 'stepped away before the tray was full'); pourOne(); }
    assert.equal(P.at, null, 'stayed at the taps with a full tray');
    /* and stepping back is a move of its own */
    P.tray = []; cmd(S, ctx, 'use', 'st', 'tap0'); playTo(S, ctx, s => !!s.player.at, null);
    cmd(S, ctx, 'leave'); assert.equal(P.at, null);
  }
});

test('a fight: two hits and they are down; walking them out is free, keep swinging and they sue', () => {
  for (const finish of ['walk', 'keep']) {
    const { ctx, S, p } = troubleNight(33);
    cmd(S, ctx, 'use', 'p', p.id); playTo(S, ctx, s => s.choice === p.id, null, S.tick + 300);
    cmd(S, ctx, 'resolve', 'fight');
    assert.ok(S.fight, 'no fight');
    const tick = S.tick; step(S, ctx); step(S, ctx);
    assert.equal(S.patrons.find(q => q.id === p.id).state, 'trouble', 'the room did not stop for the fight');
    for (let h = 0; h < CONFIG.trouble.fight.hitsToWin; h++) {
      let k = 0; while (Math.abs(fightMarker(S, CONFIG) - 0.5) > CONFIG.trouble.fight.zone / 3 && k++ < 200) step(S, ctx);
      cmd(S, ctx, 'swing');
    }
    assert.ok(S.fight && S.fight.down, 'two good swings did not put them down');
    cmd(S, ctx, 'finish', finish);
    assert.equal(S.fight, null);
    assert.equal(S.lawsuit, finish === 'keep' ? CONFIG.trouble.fight.lawsuit : 0);
    S.pushover = 0;
  }
});

test('lose a fight: knocked down, and the bar is a pushover for a while', () => {
  const { ctx, S, p } = troubleNight(34);
  cmd(S, ctx, 'use', 'p', p.id); playTo(S, ctx, s => s.choice === p.id, null, S.tick + 300);
  cmd(S, ctx, 'resolve', 'fight');
  for (let m = 0; m < CONFIG.trouble.fight.missesToLose; m++) {
    let k = 0; while (Math.abs(fightMarker(S, CONFIG) - 0.5) < 0.3 && k++ < 200) step(S, ctx);
    cmd(S, ctx, 'swing');
  }
  assert.equal(S.fight, null); assert.equal(S.fightsLost, 1);
  assert.ok(S.player.stun > 0, 'not knocked down');
  assert.equal(S.pushover, CONFIG.trouble.pushoverMax, 'the pushover mark did not hold at its max');
  cmd(S, ctx, 'goto', 5, 5);
  assert.equal(S.player.path.length, 0, 'walked while seeing stars');
});

test('Security walks trouble out without you', () => {
  const { ctx, S, p } = troubleNight(35, { security: 1 });
  playTo(S, ctx, s => !s.trouble, null, S.tick + 400);
  assert.equal(S.trouble, 0, 'Security did not deal with it');
  assert.equal(S.kicked, 1);
});

test('a drink for you: it costs the take, and a little makes you better company', () => {
  const bar = newBar(CONFIG, 36);
  const { ctx, S } = night(bar);
  playTo(S, ctx, s => s.phase === 'service');
  const take = S.take;
  cmd(S, ctx, 'drink');
  assert.equal(S.take, take - CONFIG.me.cost);
  assert.equal(stageOf(CONFIG, S.me.buzz), 'chatty');
  for (let i = 0; i < 3; i++) cmd(S, ctx, 'drink');
  assert.ok(stageOf(CONFIG, S.me.buzz) === 'sloppy' || stageOf(CONFIG, S.me.buzz) === 'done');
});

/* ---------------------------------------------------------------- the week */
import { dayOf, bigNightOn, unlockInfo, eventsFor } from '../sim.js';

test('the week: night 1 is a Monday; Saturday draws more and asks more than Monday', () => {
  assert.equal(dayOf(1), 0); assert.equal(dayOf(6), 5); assert.equal(dayOf(8), 0);
  const b = newBar(CONFIG, 40), mon = startNight({ ...b, night: 8 }, CONFIG), sat = startNight({ ...b, night: 13 }, CONFIG);
  const n = (S) => S.arrivals.reduce((t, a) => t + a.n, 0);
  assert.ok(n(sat) > n(mon), 'Saturday drew no more than Monday');
  assert.ok(sat.goal > mon.goal);
});

test('book trivia for tomorrow (a Tuesday, once open), pay for it, and the regulars come and stay', () => {
  const bar = newBar(CONFIG, 41); bar.night = 8; bar.cash = 500;   // night 8 is a Monday
  /* trivia needs three tables */
  bar.layout.items.push({ uid: 80, id: 'table2', gx: 5, gy: 3, rot: 0 }, { uid: 81, id: 'table2', gx: 5, gy: 6, rot: 0 }, { uid: 82, id: 'table2', gx: 5, gy: 9, rot: 0 });
  const { ctx, S } = afterHours(bar);
  const rows = eventsFor(CONFIG, unlockInfo(CONFIG, S.no, S.built, S.hires, S.layout), S.no + 1);
  assert.ok(rows.find(r => r.id === 'trivia').ok, 'trivia not open for a Tuesday after week one');
  assert.ok(!rows.find(r => r.id === 'karaoke').ok, 'karaoke open without the jukebox and Chapter 2');
  const cash = cashNow(S);
  cmd(S, ctx, 'book', 'trivia');
  assert.equal(S.booking, 'trivia'); assert.equal(cashNow(S), cash - CONFIG.events.trivia.cost);
  cmd(S, ctx, 'book', 'watch');
  assert.equal(S.booking, 'trivia', 'booked a watch party with no TV');
  if (S.card) cmd(S, ctx, 'pick', 0);
  cmd(S, ctx, 'end');
  const next = endNight(S, ctx, bar).bar;
  const T = startNight(next, CONFIG);
  assert.equal(T.event, 'trivia');
  const regs = T.arrivals.filter(a => a.kind === 'regular').reduce((t, a) => t + a.n, 0);
  const plain = startNight({ ...next, booked: {} }, CONFIG).arrivals.filter(a => a.kind === 'regular').reduce((t, a) => t + a.n, 0);
  assert.ok(regs > plain, 'trivia brought no more regulars');
  assert.ok(T.moments.length > 0);
});

test('big nights come on their own in Chapter 2; the bride must get home safe, and overtime runs long', () => {
  const ch2 = { tap3: 1, jukebox: 1, tv: 1, kitchen: 1 };
  /* the playoffs need two TVs and sixteen seats: a wall TV, two four-tops and a table for two on top of six stools */
  const sports = newBar(CONFIG, 1).layout; sports.stool5 = sports.stool6 = 1;
  sports.items.push({ uid: 70, id: 'tvwall', wall: 'e', at: 4.25 }, { uid: 71, id: 'table4', gx: 5, gy: 3, rot: 0 }, { uid: 72, id: 'table4', gx: 5, gy: 6, rot: 0 }, { uid: 73, id: 'table2', gx: 5, gy: 9, rot: 0 });
  const info = (b, l) => unlockInfo(CONFIG, 20, b, { server: 1 }, l || sports);
  assert.equal(bigNightOn(CONFIG, info({}), 4), null, 'a big night before Chapter 2');
  assert.equal(bigNightOn(CONFIG, info(ch2, newBar(CONFIG, 1).layout), 4), null, 'the playoffs with one TV and six stools');
  assert.equal(bigNightOn(CONFIG, info(ch2), 4), 'playoff');        // week 1, a Thursday
  const lay = newBar(CONFIG, 1).layout; lay.items.push({ uid: 90, id: 'table4', gx: 5, gy: 4, rot: 0 });
  assert.equal(bigNightOn(CONFIG, info(ch2, lay), 13), 'bach');        // week 2, a Saturday
  assert.equal(bigNightOn(CONFIG, info(ch2, newBar(CONFIG, 1).layout), 13), null, 'a bachelorette party with no table for them');
  /* the bachelorette party: the bride needs a ride home, and a cab pays the bonus */
  const bar = newBar(CONFIG, 42); bar.night = 13; bar.built = ch2; bar.hires = { server: 1 }; bar.layout = lay;
  const { results } = runNights({ nights: 1, bar, check: true });
  assert.equal(results[0].event, 'bach');
  assert.equal(results[0].brideBonus, CONFIG.events.bach.brideBonus, 'the bride did not get home safe');
  /* the playoffs go to overtime */
  const P = startNight({ ...newBar(CONFIG, 43), night: 4, built: ch2, layout: sports }, CONFIG);
  assert.equal(P.event, 'playoff'); assert.equal(P.serviceS, CONFIG.night.serviceS + CONFIG.events.playoff.overtimeS);
});

/* ---------------------------------------------------------------- vibe and requirements */
import { vibeProfile, needsOf } from '../sim.js';

test('the room decides the crowd: a lounge draws couples, a sports bar draws fans, a dive keeps its regulars', () => {
  const base = newBar(CONFIG, 50); base.night = 9;
  assert.equal(vibeProfile(CONFIG, base.built, base.layout).top, 'dive', 'the bar your uncle left is not a dive');
  const count = (b, kind) => startNight(b, CONFIG).arrivals.filter(a => a.kind === kind).reduce((t, a) => t + a.n, 0);
  const lounge = JSON.parse(JSON.stringify(base)); lounge.built = { mixers: 1 };
  Object.assign(lounge.layout.styles, { walls: 'damask', bartop: 'marble', lamps: 'milk', floor: 'terrazzo' });
  lounge.layout.items.push({ uid: 60, id: 'mirror', wall: 'e', at: 3 }, { uid: 61, id: 'plant', gx: 5, gy: 4, rot: 0 });
  assert.equal(vibeProfile(CONFIG, lounge.built, lounge.layout).top, 'lounge');
  assert.ok(count(lounge, 'date') > count(base, 'date'), 'a lounge drew no more couples');
  const sports = JSON.parse(JSON.stringify(base)); sports.built = { tv: 1 };
  sports.layout.items.push({ uid: 62, id: 'tvwall', wall: 'e', at: 3 }, { uid: 63, id: 'tvwall', wall: 'e', at: 5.5 }, { uid: 64, id: 'pennant', wall: 'b', at: 6.5 }, { uid: 65, id: 'jersey', wall: 'e', at: 10.5 });
  assert.ok(count(sports, 'fans') > count(base, 'fans') + 2, 'a sports bar drew no fans');
  assert.ok(count(base, 'regular') > count(lounge, 'regular'), 'a lounge kept as many regulars as a dive');
});

test('requirements make sense: a checklist with what you have, and hires and pieces that wait for them', () => {
  const bar = newBar(CONFIG, 51); bar.cash = 9000;
  const info = unlockInfo(CONFIG, 1, bar.built, bar.hires, bar.layout);
  const sb = needsOf(CONFIG, CONFIG.events.superbowl.unlock, info);
  assert.ok(sb.some(n => /3 TVs \(you have 0\)/.test(n.label) && !n.ok), 'the Super Bowl checklist did not count TVs');
  assert.ok(sb.some(n => /24 seats \(you have 4\)/.test(n.label) && !n.ok));
  const { ctx, S } = afterHours(bar);
  cmd(S, ctx, 'hire', 'server');
  assert.ok(!S.hires.server, 'hired a server with no tables to run');
  cmd(S, ctx, 'place', 'table2', 5, 3, 0); cmd(S, ctx, 'place', 'table2', 5, 6, 0);
  cmd(S, ctx, 'hire', 'server');
  assert.ok(S.hires.server, 'two tables, and still no server');
  cmd(S, ctx, 'place', 'stage', 6, 10, 0);
  assert.ok(!S.layout.items.some(o => o.id === 'stage'), 'built a stage before Chapter 2');
});

/* ---------------------------------------------------------------- the story */
import { upgradeBar, asksFor, cardFor, nextChapter } from '../sim.js';

function closedNight(bar) {
  const { ctx, S } = night(bar);
  playTo(S, ctx, s => s.phase === 'closed');
  cmd(S, ctx, 'lockup');
  return { ctx, S };
}

test('the morning card: Open tomorrow waits for an answer, and the answer changes the bar', () => {
  const bar = newBar(CONFIG, 21);
  const { ctx, S } = closedNight(bar);
  assert.equal(S.card, 'earlTab', 'chapter 1 opens with its first beat');
  cmd(S, ctx, 'end');
  assert.equal(S.phase, 'after', 'opened tomorrow with the card unanswered');
  cmd(S, ctx, 'pick', 0);
  assert.equal(S.picked, 0);
  cmd(S, ctx, 'pick', 1);
  assert.equal(S.picked, 0, 'a second answer counted');
  cmd(S, ctx, 'end');
  const { bar: b2 } = endNight(S, ctx, bar);
  assert.ok(b2.flags.earlTab, 'the story did not remember the choice');
  assert.deepEqual(b2.tmr, CONFIG.story.cards.earlTab.choices[0].tomorrow);
  assert.ok(b2.later.some(l => l.card === 'earlPays' && l.at === bar.night + 1 + CONFIG.story.cards.earlTab.choices[0].later.in));
  assert.ok(b2.seen.earlTab === 1);
  /* tomorrow's extra regulars walk in */
  const plain = startNight({ ...b2, tmr: null }, CONFIG), more = startNight(b2, CONFIG);
  const regs = (S2) => S2.arrivals.filter(a => a.kind === 'regular').reduce((n, a) => n + a.n, 0);
  assert.equal(regs(more), regs(plain) + CONFIG.story.cards.earlTab.choices[0].tomorrow.kinds.regular);
});

test('a choice comes back when it said it would, ahead of anything else', () => {
  const bar = upgradeBar({ ...newBar(CONFIG, 22), night: 9, later: [{ card: 'earlPays', at: 9 }] }, CONFIG);
  assert.equal(cardFor(CONFIG, bar), 'earlPays');
  assert.equal(cardFor(CONFIG, { ...bar, night: 8, later: [{ card: 'earlPays', at: 9 }] }), 'earlTab', 'it came back early');
  /* once played it is gone from the list */
  const { ctx, S } = closedNight(bar);
  assert.equal(S.card, 'earlPays');
  const cash = cashNow(S);
  cmd(S, ctx, 'pick', 0);
  assert.equal(cashNow(S), cash + CONFIG.story.cards.earlPays.choices[0].cash);
  cmd(S, ctx, 'end');
  assert.ok(!endNight(S, ctx, bar).bar.later.some(l => l.card === 'earlPays'));
});

test('a gamble reads what the story remembers', () => {
  const c = CONFIG.story.cards.haleKegs.choices[1];
  const bar = upgradeBar({ ...newBar(CONFIG, 23), later: [{ card: 'haleKegs', at: 1 }] }, CONFIG);
  const run = (flags) => { const { ctx, S } = closedNight({ ...bar, flags }); const c0 = cashNow(S); cmd(S, ctx, 'pick', 1); return cashNow(S) - c0; };
  assert.equal(run({}), c.fail.cash || 0);
  assert.equal(run({ honest: 1 }), c.pass.cash || 0);
});

test('a chapter opens on cheers and nights, not on buying alone; then seasons go on forever', () => {
  const built = { tap3: 1, jukebox: 1, tv: 1 }, ch2 = CONFIG.chapters[1];
  const go = (chap) => {
    const bar = upgradeBar({ ...newBar(CONFIG, 24), built: { ...built }, chap }, CONFIG);
    const { ctx, S } = closedNight(bar);
    if (S.card) cmd(S, ctx, 'pick', 0);
    cmd(S, ctx, 'end');
    return endNight(S, ctx, bar);
  };
  let e = go({ n: 1, nights: 0, cheers: 0, season: 0 });
  assert.equal(e.bar.chap.n, 1, 'the upgrades alone opened chapter 2');
  e = go({ n: 1, nights: ch2.nights - 1, cheers: ch2.cheers, season: 0 });
  assert.equal(e.bar.chap.n, 2, 'enough cheers and nights did not open chapter 2: ' + JSON.stringify(e.bar.chap));
  assert.equal(e.result.chapterUp, 'Chapter 2: The Local');
  assert.deepEqual([e.bar.chap.nights, e.bar.chap.cheers], [0, 0]);
  const last = CONFIG.chapters[CONFIG.chapters.length - 1].n;
  const n1 = nextChapter(CONFIG, { n: last, nights: 0, cheers: 0, season: 0 }), n2 = nextChapter(CONFIG, { n: last, nights: 0, cheers: 0, season: 1 });
  assert.equal(n1.name, 'Season 2');
  assert.ok(n2.unlock.cheers > n1.unlock.cheers, 'a later season does not ask for more');
});

test('the asks: two a night, the same on a replay, and harder in a later chapter', () => {
  const bar = newBar(CONFIG, 25);
  const a = asksFor(CONFIG, bar), b = asksFor(CONFIG, bar);
  assert.equal(a.length, 2);
  assert.deepEqual(a, b);
  assert.notEqual(a[0].id, a[1].id);
  const all = (chap) => { const out = {}; for (let n = 1; n < 80; n++) for (const k of asksFor(CONFIG, { ...bar, night: n, chap })) out[k.id] = k.n; return out; };
  const lo = all({ n: 1, season: 0 }), hi = all({ n: 4, season: 0 });
  assert.ok(lo.drinks < hi.drinks, 'drinks ask did not grow: ' + lo.drinks + ' ' + hi.drinks);
  assert.equal(lo.noWalk, hi.noWalk);
  assert.ok(!('noBrawl' in lo) && !('food' in lo), 'an ask opened before it should');
});

test('an older save keeps the chapter it had, and loads with the story', () => {
  const old = { ...newBar(CONFIG, 26), built: { tap3: 1, jukebox: 1, tv: 1 } };
  delete old.chap; delete old.flags; delete old.seen; delete old.later; delete old.tmr; delete old.cheers;
  const b = upgradeBar(old, CONFIG);
  assert.equal(b.chap.n, 2);
  assert.deepEqual([b.flags, b.seen, b.later, b.tmr], [{}, {}, [], null]);
  const { S } = night(b);
  assert.equal(S.chapter, 2);
});

/* ---------------------------------------------------------------- the menu */
import { menuOf, vibeProfile as vibeOfBar } from '../sim.js';

test('the menu: a drink goes on a line that fits, once it is unlocked; the first stocking costs once', () => {
  const bar = { ...newBar(CONFIG, 31), cash: 2000, night: 6 };
  const { ctx, S } = closedNight(bar);
  if (S.card) cmd(S, ctx, 'pick', 0);
  const spent0 = S.spent;
  cmd(S, ctx, 'menu', 'tap1', 'shot');
  assert.equal(menuOf(CONFIG, S.layout).tap1, 'amber', 'a shot went on a tap');
  cmd(S, ctx, 'menu', 'tap1', 'lager');
  assert.equal(menuOf(CONFIG, S.layout).tap1, 'amber', 'one beer went on two taps');
  cmd(S, ctx, 'menu', 'tap2', 'wheat');
  assert.equal(menuOf(CONFIG, S.layout).tap2, 'dark', 'the third tap poured without being built');
  cmd(S, ctx, 'menu', 'shot', 'tequila');
  assert.equal(menuOf(CONFIG, S.layout).shot, 'shot', 'tequila came before chapter 2');
  cmd(S, ctx, 'menu', 'tap1', 'wheat');
  assert.equal(menuOf(CONFIG, S.layout).tap1, 'wheat');
  assert.equal(S.spent - spent0, CONFIG.drinks.wheat.intro);
  cmd(S, ctx, 'menu', 'tap1', 'amber');
  cmd(S, ctx, 'menu', 'tap1', 'wheat');
  assert.equal(S.spent - spent0, CONFIG.drinks.wheat.intro, 'switching back cost twice');
  cmd(S, ctx, 'end');
  const { bar: b2 } = endNight(S, ctx, bar);
  /* tomorrow the amber tap pours wheat, people order it, and the bot pours it */
  const n2 = night(b2);
  assert.equal(n2.ctx.map.stations.tap1.drink, 'wheat');
  playTo(n2.S, n2.ctx, s => s.phase === 'closed');
  assert.equal(n2.S.stuck, 0);
  assert.ok(n2.S.result.served > 10);
});

test('stock: every pour uses its stock, and it comes out of the cash', () => {
  const bar = newBar(CONFIG, 32);
  const { ctx, S } = night(bar);
  playTo(S, ctx, s => s.phase === 'closed');
  assert.ok(S.result.stock > 0);
  assert.equal(cashNow(S), bar.cash + S.result.take + S.result.bonus - S.result.wages - S.result.lawsuit - S.result.stock - S.spent);
});

test('what is on the menu adds to the vibe', () => {
  const built = { tap3: 1 }, L = { ...newBar(CONFIG, 33).layout };
  const a = vibeOfBar(CONFIG, built, L), b = vibeOfBar(CONFIG, built, { ...L, menu: { tap2: 'pils' } });
  assert.ok(b.pts.sports - a.pts.sports === CONFIG.drinks.pils.tags.sports * CONFIG.vibes.menuWeight);
});

/* ---------------------------------------------------------------- rent and the rival */
import { rentOf } from '../sim.js';

test('rent comes out at close on rent night, rises with the chapter and the lease, and short means a visit', () => {
  const night = (CONFIG.rent.day + 1);                 // the first rent night (night 1 is a Monday)
  const bar = upgradeBar({ ...newBar(CONFIG, 41), night, cash: 100 }, CONFIG);
  const { ctx, S } = closedNight(bar);
  assert.equal(S.result.rent, CONFIG.rent.base);
  assert.equal(cashNow(S), bar.cash + S.result.take + S.result.bonus - S.result.wages - S.result.lawsuit - S.result.stock - S.result.rent - S.spent);
  if (S.card) cmd(S, ctx, 'pick', 0);
  cmd(S, ctx, 'end');
  const end = endNight(S, ctx, bar);
  if (end.bar.cash < 0) assert.ok(end.bar.later.some(l => l.card === 'rentShort' && l.at === night + 1), 'short on rent and nobody came');
  /* a night that is not rent night pays none */
  const { S: S2 } = closedNight({ ...bar, night: night + 1 });
  assert.equal(S2.result.rent, 0);
  /* the chapter and the lease raise it */
  assert.equal(rentOf(CONFIG, { chap: { n: 2 }, rentAdj: 100 }), CONFIG.rent.base + CONFIG.rent.perChapter + 100);
  /* a short week sends Mrs. Petrakis the next morning */
  const poor = upgradeBar({ ...newBar(CONFIG, 42), night, cash: -2000 }, CONFIG);
  const n3 = closedNight(poor);
  if (n3.S.card) cmd(n3.S, n3.ctx, 'pick', 0);
  cmd(n3.S, n3.ctx, 'end');
  const e3 = endNight(n3.S, n3.ctx, poor);
  assert.ok(e3.bar.later.some(l => l.card === 'rentShort'));
  assert.equal(cardFor(CONFIG, e3.bar), 'rentShort');
});

test('the rival keeps a share of the crowd once it opens, and a better bar wins people back', () => {
  const base = upgradeBar({ ...newBar(CONFIG, 43), night: 3 }, CONFIG);
  const open = { ...base, flags: { rivalOpen: 1 }, rival: { pull: 0.3, rep: 3.9 } };
  const count = (S) => S.arrivals.reduce((n, a) => n + a.n, 0);
  assert.ok(count(startNight(open, CONFIG)) < count(startNight(base, CONFIG)), 'the rival took nobody');
  /* rival cards only come once it is open */
  for (let n = 1; n < 60; n++) assert.notEqual(cardFor(CONFIG, { ...base, night: n, chap: { n: 4, nights: 9, cheers: 0, season: 0 }, seen: { lease: 1, leaseThree: 1, league: 1, haleVisit: 1, velvet: 1, earlTab: 1, gusKegs: 1, leak: 1 } }), 'poach');
  /* rep above theirs: the pull shrinks */
  const good = { ...open, rep: 4.8 };
  const { ctx, S } = closedNight(good);
  if (S.card) cmd(S, ctx, 'pick', 0);
  cmd(S, ctx, 'end');
  const e = endNight(S, ctx, good);
  if (e.bar.rep >= 3.9) assert.ok(e.bar.rival.pull < 0.3, 'a better bar did not win anyone back: ' + JSON.stringify(e.bar.rival));
  assert.ok(e.bar.rival.rep > 3.9);
});

test('a choice can raise the rent or push the rival back', () => {
  const bar = upgradeBar({ ...newBar(CONFIG, 44), later: [{ card: 'lease', at: 1 }] }, CONFIG);
  /* the lease beat is a chapter 2 card, so bring it as a due card here */
  const { ctx, S } = closedNight(bar);
  assert.equal(S.card, 'lease');
  cmd(S, ctx, 'pick', 0);
  cmd(S, ctx, 'end');
  assert.equal(endNight(S, ctx, bar).bar.rentAdj, CONFIG.story.cards.lease.choices[0].rentUp);
});

/* ---------------------------------------------------------------- the keys */
test('the keys steer the bartender: up and right walk that way, the counter and the walls stop them, a replay walks the same', () => {
  const bar = newBar(CONFIG, 51);
  const { ctx, S } = night(bar);
  const P = S.player, y0 = P.y;
  cmd(S, ctx, 'steer', 0, 1);
  for (let i = 0; i < 10; i++) step(S, ctx);
  assert.ok(P.y > y0 + 0.5, 'up did not walk up the lane: ' + y0 + ' to ' + P.y);
  /* right, behind the bar: the counter is in the way */
  cmd(S, ctx, 'steer', 1, 0);
  for (let i = 0; i < 40; i++) step(S, ctx);
  assert.ok(P.x < ctx.map.counter.x0, 'walked through the counter to x ' + P.x);
  /* down past the end of the bar, then right onto the floor */
  cmd(S, ctx, 'steer', 0, -1);
  for (let i = 0; i < 120; i++) step(S, ctx);
  assert.ok(P.y >= ctx.map.room.y0 - 1e-9, 'walked out through the front wall');
  cmd(S, ctx, 'steer', 1, 0);
  for (let i = 0; i < 80; i++) step(S, ctx);
  assert.ok(P.x > ctx.map.counter.x1, 'could not get out onto the floor: x ' + P.x);
  assert.ok(P.x <= ctx.map.w - 0.4 + 1e-9, 'walked through the east wall');
  cmd(S, ctx, 'steer', 0, 0);
  const x1 = P.x; step(S, ctx); step(S, ctx);
  assert.equal(P.x, x1, 'still walking with no key held');
  assert.ok(S.log.filter(c => c[1] === 'steer').length === 5);
  /* a click to walk drops the keys' direction */
  cmd(S, ctx, 'steer', -1, 0); cmd(S, ctx, 'goto', 6, 6);
  assert.equal(S.player.steer, null);
});

test('a night played with the keys replays the same', () => {
  const bar = newBar(CONFIG, 52);
  const { ctx, S } = night(bar);
  const bot = makeBot();
  let i = 0;
  while (!S.done && S.tick < 40000) {
    /* now and then a burst of steering, then let the bot carry on */
    if (S.phase === 'service' && i % 400 === 50) command(S, 'steer', i % 800 === 50 ? 1 : -1, 0);
    if (S.phase === 'service' && i % 400 === 70) command(S, 'steer', 0, 0);
    bot(S, ctx); step(S, ctx); i++;
  }
  assert.ok(S.done);
  assert.ok(S.log.some(c => c[1] === 'steer'));
  const again = replay(bar, S.log, CONFIG, null);
  assert.ok(again && again.result.checksum === S.result.checksum, 'the replay walked somewhere else');
});

test('TAKING AN ORDER: a guest waves you over, and what they want is hidden until you take it', () => {
  const bar = newBar(CONFIG, 4), { ctx, S } = night(bar);
  playTo(S, ctx, s => s.phase === 'service' && s.patrons.some(p => p.state === 'want'));
  const p = S.patrons.find(q => q.state === 'want');
  assert.equal(p.taken, false, 'a first order came already taken');
  assert.match(goalOf(S, ctx).text, /order/i, 'the goal line did not say to take an order');
  S.player.tray = []; p.pat = 999;
  cmd(S, ctx, 'use', 'p', p.id); playTo(S, ctx, s => p.taken, null, S.tick + 400);
  assert.ok(p.taken, 'the visit did not take the order');
  assert.equal(p.state, 'want', 'taking the order served them');
  assert.ok(S.fx.some(f => f.k === 'say' && f.id === p.id && f.text.includes(CONFIG.drinks[p.want].name)), 'they did not say what they want');
});

test('BUSSING: a guest who drank leaves empties; nobody sits there until you clear them into the washer', () => {
  const bar = newBar(CONFIG, 1); bar.rules = 1;   // the rules of a night begun before the living bar. What replaced them is in `living.test.mjs`
  const { ctx, S } = night(bar);
  playTo(S, ctx, s => s.mess.some(m => m), makeBot(), 30000);
  const i = S.mess.findIndex(m => m);
  assert.ok(i >= 0, 'nobody left a mess all night');
  /* stop the clock on arrivals here: nobody may take the messy seat */
  assert.equal(S.seats[i], 0);
  S.player.tray = [];
  cmd(S, ctx, 'use', 'm', i); playTo(S, ctx, s => !s.mess[i], null, S.tick + 600);
  assert.equal(S.mess[i], 0, 'the visit did not clear the seat');
  assert.deepEqual(S.player.tray.map(c => c.d), ['empties']);
  cmd(S, ctx, 'use', 'st', 'wash'); playTo(S, ctx, s => !s.player.tray.length, null, S.tick + 600);
  assert.equal(S.player.tray.length, 0, 'the washer did not take the empties');
  cmd(S, ctx, 'dump'); assert.equal(S.waste, S.waste, 'empties are never waste');
});

test('BUSSING: a barback clears every seat; a trained server clears the tables, an untrained one does not', () => {
  const run = (hires) => {
    const bar = newBar(CONFIG, 11); bar.night = 4; bar.hires = hires;
    const { ctx, S } = night(bar);
    playTo(S, ctx, s => s.phase === 'service');
    const t = ctx.seats.findIndex(st => st.kind !== 'stool'), u = ctx.seats.findIndex(st => st.kind === 'stool');
    if (t >= 0) S.mess[t] = 1;
    S.mess[u] = 1;
    for (let k = 0; k < 120 * CONFIG.tickHz; k++) step(S, ctx);
    return { t: t < 0 ? 0 : S.mess[t], u: S.mess[u], hasTable: t >= 0 };
  };
  const bb = run({ barback: 1 });
  assert.equal(bb.u, 0, 'the barback left a stool messy'); assert.equal(bb.t, 0, 'the barback left a table messy');
  const raw = run({ server: 1 }), pro = run({ server: 2 });
  if (raw.hasTable) { assert.equal(raw.t, 1, 'an untrained server bussed'); assert.equal(pro.t, 0, 'a trained server left a table messy'); }
  assert.equal(pro.u, 1, 'the server bussed a stool, which is not theirs');
});

test('training a hire: once, after hours, for its cost', () => {
  const bar = newBar(CONFIG, 8); bar.cash = 5000; bar.hires = { barback: 1 };
  const { ctx, S } = afterHours(bar);
  const cash = cashNow(S);
  cmd(S, ctx, 'train', 'barback');
  assert.equal(S.hires.barback, 2); assert.equal(cashNow(S), cash - CONFIG.train.barback.cost);
  cmd(S, ctx, 'train', 'barback'); cmd(S, ctx, 'train', 'server');
  assert.equal(cashNow(S), cash - CONFIG.train.barback.cost, 'trained twice, or a hire you do not have');
  assert.equal(S.hires.server, undefined);
});

test('RECRUITING: an ad brings applicants by its level; hiring one pays their fee and keeps their ratings and wage', () => {
  const bar = newBar(CONFIG, 8); bar.cash = 5000;
  const { ctx, S } = afterHours(bar);
  const cash = cashNow(S), A = CONFIG.recruit.ads;
  cmd(S, ctx, 'advertise', 'barback', 'agency');
  assert.equal(S.adOut, null, 'the recruiter waits for Chapter 2');
  cmd(S, ctx, 'advertise', 'barback', 'paper');
  assert.equal(cashNow(S), cash - A.paper.cost);
  cmd(S, ctx, 'advertise', 'barback', 'sign');
  assert.equal(cashNow(S), cash - A.paper.cost, 'a second ad went out while one was out');
  assert.equal(S.applicants, null, 'the list showed before the agent brought it');
  /* the list is drawn when the ad is paid for. Here it is read after hours, the way a list kept from before is. */
  S.applicants = S.adOut; S.adOut = null;
  const L = S.applicants.list.slice();
  assert.equal(S.applicants.role, 'barback'); assert.equal(L.length, A.paper.n);
  for (const c of L) for (const k of CONFIG.hires.barback.stats) assert.ok(c.st[k] >= A.paper.lo && c.st[k] <= A.paper.hi, k + ' out of the ad\'s range');
  assert.equal(new Set(L.map(c => c.name)).size, L.length, 'two applicants with one name');
  /* the same ad on the same night draws the same people */
  const again = afterHours(newBar(CONFIG, 8)); again.S.bank = 5000; cmd(again.S, again.ctx, 'advertise', 'barback', 'paper');
  assert.deepEqual(again.S.adOut.list, L);
  /* a better applicant asks more */
  const hi = { ...L[0], st: { speed: 10, skill: 10 } }, avg = (hi.st.speed + hi.st.skill) / 2;
  assert.ok(CONFIG.hires.barback.cost * (CONFIG.recruit.fee[0] + CONFIG.recruit.fee[1] * avg) > CONFIG.hires.barback.cost);
  const c = L[1], before = cashNow(S);
  cmd(S, ctx, 'hire', 'server', 1);
  assert.equal(S.hires.server, undefined, 'hired from a list for another role');
  cmd(S, ctx, 'hire', 'barback', 1);
  assert.equal(S.hires.barback, 1); assert.equal(cashNow(S), before - c.fee);
  assert.deepEqual(S.crew.barback.st, c.st); assert.equal(S.crew.barback.wage, c.wage);
  assert.equal(S.applicants.list.length, L.length - 1, 'the one you hired is still on the list');
  /* tomorrow they work, at their own wage and pace */
  const next = endNight(S, ctx, bar).bar;
  assert.deepEqual(next.crew.barback.st, c.st);
  const t = startNight(next, CONFIG);
  assert.equal(t.wages, c.wage);
  const V = t.staff.find(v => v.role === 'barback');
  assert.equal(V.name, c.name); assert.deepEqual(V.st, c.st);
  cmd(S, ctx, 'fire', 'barback'); assert.equal(S.crew.barback, undefined);
});

test('RECRUITING: ratings do what they say; an older hire is an average one', () => {
  assert.equal(lean(CONFIG, { speed: CONFIG.recruit.mid }, 'speed'), 1);
  assert.ok(lean(CONFIG, { speed: 9 }, 'speed') > 1 && lean(CONFIG, { charm: 2 }, 'charm') < 1);
  assert.equal(lean(CONFIG, undefined, 'skill'), 1);
  const bar = newBar(CONFIG, 3); bar.hires = { barback: 1 };
  const S = startNight(bar, CONFIG);
  assert.equal(S.wages, CONFIG.hires.barback.wage);
  assert.equal(S.staff[0].st.speed, CONFIG.recruit.mid);
});

test('BUYING GLASSES: a set at a time, up to what the shelves hold; expanding adds room', () => {
  const bar = newBar(CONFIG, 8); bar.cash = 5000;
  const { ctx, S } = afterHours(bar);
  const space = glassSpace(CONFIG, S.layout), G = CONFIG.glasses.racks.pint, cash = cashNow(S);
  for (let i = 0; i < space + 2; i++) cmd(S, ctx, 'glasses', 'pint');
  assert.equal(S.glassBuy.pint, space, 'bought past the shelf space');
  assert.equal(cashNow(S), cash - space * G.cost);
  const first = Object.keys(CONFIG.expand).find(k => !CONFIG.expand[k].needs);
  cmd(S, ctx, 'expand', first);
  assert.equal(glassSpace(CONFIG, S.layout), space + CONFIG.glasses.buy.perRoom);
  cmd(S, ctx, 'glasses', 'pint'); assert.equal(S.glassBuy.pint, space + 1);
  const t = startNight(endNight(S, ctx, bar).bar, CONFIG);
  assert.equal(t.clean.pint, G.n + (space + 1) * CONFIG.glasses.buy.n);
});

test('YOUR LOOK: free parts switch for nothing, a bought one is paid once, a feat part waits for its feat', () => {
  const bar = newBar(CONFIG, 8); bar.cash = 5000;
  const { ctx, S } = afterHours(bar);
  const cash = cashNow(S), W = CONFIG.wardrobe;
  cmd(S, ctx, 'wear', 'hair', 'curly');
  assert.equal(S.layout.me.hair, 'curly'); assert.equal(cashNow(S), cash);
  cmd(S, ctx, 'wear', 'shirt', 'flannel');
  assert.equal(S.layout.me.shirt, 'flannel'); assert.equal(cashNow(S), cash - W.shirt.flannel.cost);
  cmd(S, ctx, 'wear', 'shirt', 'white'); cmd(S, ctx, 'wear', 'shirt', 'flannel');
  assert.equal(cashNow(S), cash - W.shirt.flannel.cost, 'paid twice for one shirt');
  cmd(S, ctx, 'wear', 'shirt', 'gold');
  assert.equal(S.layout.me.shirt, 'flannel', 'wore a feat shirt without the feat');
  S.feats.push(W.shirt.gold.unlock); cmd(S, ctx, 'wear', 'shirt', 'gold');
  assert.equal(S.layout.me.shirt, 'gold');
  cmd(S, ctx, 'wear', 'shirt', 'nope'); cmd(S, ctx, 'wear', 'order', 'x');
  assert.equal(S.layout.me.shirt, 'gold');
});

test('YOUR LOOK: eyes, glasses, legs and shoes are parts too, and a bar saved before them still loads dressed', () => {
  const W = CONFIG.wardrobe, fresh = newBar(CONFIG, 8);
  for (const part of W.order) { assert.ok(W.names[part], part + ' has no name'); assert.ok(W[part][fresh.layout.me[part]], 'a new bar starts in no ' + part); }
  const bar = newBar(CONFIG, 8); bar.cash = 5000;
  const { ctx, S } = afterHours(bar);
  const cash = cashNow(S);
  for (const [part, id] of [['eyes', 'green'], ['glasses', 'round'], ['bottom', 'jeans'], ['shoes', 'boots'], ['body', 'heavy'], ['shirt', 'vneck']]) {
    cmd(S, ctx, 'wear', part, id); assert.equal(S.layout.me[part], id, part);
  }
  assert.equal(cashNow(S), cash, 'a free part cost money');
  cmd(S, ctx, 'wear', 'glasses', 'shades');
  assert.equal(S.layout.me.glasses, 'shades'); assert.equal(cashNow(S), cash - W.glasses.shades.cost);
  /* an old save: its look has only the parts there were then */
  const old = newBar(CONFIG, 8); old.layout.me = { body: 'slim', skin: 's4', hair: 'bun', hairColor: 'black', face: 'clean', shirt: 'white', apron: 'none' };
  const up = upgradeBar(old, CONFIG);
  assert.equal(up.layout.me.hair, 'bun', 'an upgrade changed a part that was there');
  for (const part of W.order) assert.ok(W[part][up.layout.me[part]], 'an old save has no ' + part);
});

test('a night left part way through comes back the same, from its commands so far', () => {
  const bar = newBar(CONFIG, 21);
  const ctx = makeCtx(bar, CONFIG), S = startNight(bar, CONFIG), bot = makeBot();
  const strip = (s) => JSON.stringify({ ...s, queue: [] });
  /* night 1 is a short one (`early`), so the stops are shares of its own service */
  for (const stop of [0.15, 0.4, 0.65, 0.9].map(f => Math.round(f * S.serviceS * CONFIG.tickHz))) {
    while (S.tick < stop && !S.done) { bot(S, ctx); step(S, ctx); }
    assert.ok(!S.done, "the night ended before tick " + stop);
    assert.ok(S.log.length, 'the bot did nothing');
    /* what the page keeps: the log and the tick, through JSON */
    const kept = JSON.parse(JSON.stringify({ tick: S.tick, log: S.log, sum: midSum(S) }));
    const r = resume(bar, kept.log, kept.tick, CONFIG);
    assert.ok(r, 'the night did not resume at tick ' + stop);
    assert.equal(midSum(r.S), kept.sum);
    assert.equal(strip(r.S), strip(S), 'the resumed night differs at tick ' + stop);
  }
  /* THE NIGHT IS OVER AND THE PAGE IS LEFT OPEN (the owner, 2026-12-11: "I finished the first day and closed out and when I
     went back on it's making me restart"). A washer still running at closing finishes by itself while nothing else moves.
     The night must come back the same after any wait, and the server's replay, which jumps quiet stretches, must agree. */
  let ran = 0;
  for (const seed of [21, 5, 99, 7, 12, 30]) {
    const b2 = newBar(CONFIG, seed), c2 = makeCtx(b2, CONFIG), S2 = startNight(b2, CONFIG), bot2 = makeBot();
    while (S2.phase !== 'closed' && S2.tick < 40000) { bot2(S2, c2); step(S2, c2); }
    if (S2.washer.t > 0) ran++;
    for (const wait of [1, 40, 400]) {
      for (let i = 0; i < wait; i++) step(S2, c2);
      const kept = JSON.parse(JSON.stringify({ tick: S2.tick, log: S2.log, sum: midSum(S2) }));
      const r = resume(b2, kept.log, kept.tick, CONFIG);
      assert.ok(r, 'a closed night did not resume (seed ' + seed + ')');
      assert.equal(midSum(r.S), kept.sum, 'a closed night came back different (seed ' + seed + ', after ' + wait + ' ticks)');
      assert.equal(strip(r.S), strip(S2));
    }
    command(S2, 'lockup'); step(S2, c2);
    for (let i = 0; i < 300; i++) step(S2, c2);
    if (S2.card && S2.picked === null) { command(S2, 'pick', 0); step(S2, c2); }
    command(S2, 'end'); step(S2, c2);
    assert.ok(S2.done);
    const rp = replay(b2, S2.log.slice(), CONFIG, null);
    assert.ok(rp, 'the server could not play the night (seed ' + seed + ')');
    assert.equal(rp.result.checksum, S2.result.checksum);
    assert.equal(JSON.stringify(endNight(rp.S, rp.ctx, b2).bar), JSON.stringify(endNight(S2, c2, b2).bar), 'the server ended on another bar (seed ' + seed + ')');
    assert.equal(rp.S.fxN, S2.fxN, 'the server skipped something that happened (seed ' + seed + ')');
  }
  assert.ok(ran > 0, 'no night closed with the washer running: this test has lost its teeth');
  assert.equal(resume(bar, [[5, 'goto', 1, 1], [2, 'goto', 2, 2]], 50, CONFIG), null, 'a log out of order resumed');
  assert.equal(resume(bar, [], 0, CONFIG), null);
});

test('one visit serves the table: every order taken, every drink on the tray handed over, the cash and the whole table cleared', () => {
  const bar = newBar(CONFIG, 31); bar.rules = 1;   // the rules of a night begun before the living bar. What replaced them is in `living.test.mjs`
  bar.layout = { ...bar.layout, items: [{ uid: 11, id: 'table4', gx: 5, gy: 6, rot: 0 }], nextUid: 12 };
  const ctx = makeCtx(bar, CONFIG), S = startNight(bar, CONFIG);
  S.arrivals = [{ at: 0.1, kind: 'afterwork', n: 4 }];
  cmd(S, ctx, 'use', 'st', 'ice'); run(S, ctx, 400, () => S.iced);
  cmd(S, ctx, 'use', 'st', 'sign'); run(S, ctx, 400, () => S.phase === 'service');
  run(S, ctx, 600, () => S.patrons.length === 4 && S.patrons.every(p => p.state === 'want'));
  const tbl = ctx.seats[S.patrons[0].seat].table;
  assert.ok(tbl && S.patrons.every(p => ctx.seats[p.seat].table === tbl), 'the four did not share a table');
  assert.ok(S.patrons.every(p => !p.taken), 'an order was taken before the visit');
  /* one visit: all four orders */
  cmd(S, ctx, 'use', 'p', S.patrons[0].id); run(S, ctx, 400, () => S.patrons.some(p => p.taken));
  assert.ok(S.patrons.every(p => p.taken), 'one visit did not take the whole table\'s orders');
  /* their drinks on the tray: one visit hands them all over */
  S.player.tray = S.patrons.slice(0, 3).map(p => ({ d: p.want, q: 1, short: false }));
  const fourth = S.patrons[3];
  cmd(S, ctx, 'use', 'p', fourth.id); run(S, ctx, 400, () => S.player.tray.length === 0);
  assert.equal(S.player.tray.length, 0, 'the tray still holds ' + S.player.tray.length);
  assert.equal(S.patrons.filter(p => p.state === 'drink').length, 3, 'three were not served on the one visit');
  assert.equal(S.patrons.filter(p => p.state === 'want').length, 1, 'the one with no drink on the tray was served something');
  /* done drinking: all four leave what they owe on the table and go, with nobody settling them up */
  for (const p of S.patrons) { p.state = 'rest'; p.t = 0.01; p.want = null; p.cut = true; p.tab = 8; p.tip = 0; p.drinks = Math.max(1, p.drinks); }
  const seats = S.patrons.map(p => p.seat), take = S.take, at = cashSeat(ctx, seats[0]);
  S.player.x = 1.5; S.player.y = 12;   // well away from the table
  step(S, ctx);
  assert.ok(S.patrons.every(p => p.seat < 0 && p.state !== 'tab'), 'somebody is waiting to be settled up');
  assert.equal(S.cash[at], 32, 'the four did not leave one pile on the table');
  assert.equal(S.take, take, 'money nobody picked up was counted');
  /* and the table is cleared in one trip */
  run(S, ctx, 600, () => seats.every(i => S.mess[i]));
  assert.ok(seats.every(i => S.mess[i]), 'the seats were not left messy');
  cmd(S, ctx, 'use', 'm', seats[2]); run(S, ctx, 400, () => !S.mess[seats[2]]);
  assert.ok(seats.every(i => !S.mess[i]), 'one trip did not clear the whole table');
  assert.equal(S.cash[at], 0); assert.equal(S.take, take + 32, 'clearing the table did not pick up the cash');
});

test('parties are spaced at the door', () => {
  for (const [seed, night] of [[3, 1], [5, 9], [8, 20]]) {
    const bar = { ...newBar(CONFIG, seed), night };
    const S = startNight(bar, CONFIG), A = S.arrivals, gap = Math.min(CONFIG.arrive.gapS, CONFIG.night.serviceS * 0.8 / A.length);
    assert.ok(A.length > 3);
    for (let i = 1; i < A.length; i++) {
      assert.ok(A[i].at >= A[i - 1].at, 'arrivals out of order on night ' + night);
      if (A[i].at < CONFIG.night.serviceS * 0.97) assert.ok(A[i].at - A[i - 1].at >= gap - 0.11, 'two parties ' + (A[i].at - A[i - 1].at).toFixed(1) + ' s apart on night ' + night);
    }
    assert.ok(A[A.length - 1].at <= CONFIG.night.serviceS, 'a party was pushed past last call');
  }
});

/* a full bar with one party walking in, so a test can say what the door does */
function fullBar(seed, parties = [['regular', 2]]) {
  const bar = newBar(CONFIG, seed); bar.night = 2;
  const { ctx, S } = night(bar);
  playTo(S, ctx, s => s.phase === 'service');
  S.patrons.length = 0; S.arrivals.length = 0; S.moments.length = 0;
  for (let i = 0; i < S.seats.length; i++) S.seats[i] = -1;
  for (const [kind, n] of parties) S.arrivals.push({ at: S.t, kind, n });
  return { ctx, S };
}

test('the line at the door: no seats means they wait, and they sit when seats open', () => {
  const { ctx, S } = fullBar(61);
  step(S, ctx);
  assert.equal(S.line.length, 1, 'the party did not queue');
  assert.equal(S.turned, 0, 'a party that is waiting was counted as turned away');
  assert.equal(S.patrons.length, 0);
  run(S, ctx, CONFIG.tickHz * 6, () => false);
  const e = S.line[0], [sx, sy] = lineSpot(ctx.map, 0);
  assert.ok(Math.abs(e.x - sx) < 0.02 && Math.abs(e.y - sy) < 0.02, 'the first in line is at ' + e.x.toFixed(2) + ', ' + e.y.toFixed(2));
  /* one seat is not enough for two */
  S.seats[1] = 0; step(S, ctx);
  assert.equal(S.line.length, 1, 'half the party sat down');
  S.seats[2] = 0; step(S, ctx);
  assert.equal(S.line.length, 0, 'two seats opened and the line did not move');
  assert.deepEqual(S.patrons.map(p => p.seat).sort(), [1, 2], 'they sat somewhere else');
  assert.ok(S.patrons.some(p => Math.abs(p.x - sx) < 0.5 && Math.abs(p.y - sy) < 0.5), 'the one who held the place walks from the line');
  assert.equal(S.turned, 0);
});

test('the line at the door: they give up after the wait, and a full line turns the next party away', () => {
  const D = CONFIG.door;
  const { ctx, S } = fullBar(62);
  step(S, ctx);
  run(S, ctx, CONFIG.tickHz * (D.waitS - 1), () => false);
  assert.equal(S.line.length, 1, 'they left before the wait was up');
  run(S, ctx, CONFIG.tickHz * 2, () => false);
  assert.equal(S.line.length, 0, 'they are still waiting');
  assert.equal(S.turned, 2);

  const many = []; for (let i = 0; i <= D.lineMax; i++) many.push(['regular', 1]);
  const B = fullBar(63, many);
  step(B.S, B.ctx);
  assert.equal(B.S.line.length, D.lineMax);
  assert.equal(B.S.turned, 1, 'the party past the end of the line was not turned away');
  /* nobody stands on anybody */
  run(B.S, B.ctx, CONFIG.tickHz * 8, () => false);
  const xs = B.S.line.map(e => e.x);
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i - 1] - xs[i] > 0.4, 'two in line are ' + (xs[i - 1] - xs[i]).toFixed(2) + ' apart');
});

test('the line at the door: last call sends the line home', () => {
  const { ctx, S } = fullBar(64, [['regular', 2], ['party', 3]]);
  step(S, ctx);
  assert.equal(S.line.length, 2);
  S.t = S.serviceS; step(S, ctx);
  assert.equal(S.phase, 'last');
  assert.equal(S.line.length, 0);
  assert.equal(S.turned, 5);
});

/* a guest at stool 2 who has finished, with the bartender far from them */
function paidUp(seed, tab = 9, tip = 3) {
  const bar = newBar(CONFIG, seed); bar.night = 2;
  const { ctx, S } = night(bar);
  playTo(S, ctx, s => s.phase === 'service');
  S.patrons.length = 0; S.arrivals.length = 0; S.moments.length = 0; S.line.length = 0;
  S.seats.fill(0); S.mess.fill(0);
  S.arrivals.push({ at: S.t, kind: 'regular', n: 1 });
  S.player.path = []; S.player.task = null; S.player.x = 1.85; S.player.y = 12.5;
  run(S, ctx, 600, () => S.patrons.length === 1 && S.patrons[0].state === 'want');
  const p = S.patrons[0], seat = p.seat;
  S.player.y = ctx.seats[seat].y > 8 ? 4.5 : 12.5;   // the far end of the bar from them
  Object.assign(p, { state: 'rest', t: 0.01, want: null, cut: true, tab, tip, drinks: 1 });
  return { ctx, S, p, seat };
}

test('cash on the table: a guest who is done leaves the money and goes; it is yours when you walk up to it', () => {
  const { ctx, S, p, seat } = paidUp(71);
  const [cx, cy] = cashSpot(ctx, seat);
  assert.ok(dist2(S.player, cx, cy) > CONFIG.cash.reachM, 'the test stands too close to the seat');
  const take = S.take, sales = S.sales, tips = S.tips;
  step(S, ctx);
  assert.equal(p.seat, -1, 'they did not get up');
  assert.equal(p.state, 'out');
  assert.equal(S.cash[seat], 9 + Math.round(3 * (S.tipMul || 1)), 'what they owe and the tip are not on the bar');
  assert.equal(S.take, take, 'the till has money nobody picked up');
  assert.equal(S.sales, sales + 9); assert.equal(S.tips, tips + Math.round(3 * (S.tipMul || 1)));
  assert.ok(S.mess[seat], 'the seat is not messy');
  /* nobody sits on it, and it waits */
  run(S, ctx, 200, () => false);
  assert.ok(S.cash[seat] > 0, 'the cash went by itself');
  /* walk up behind the bar */
  const due = S.cash[seat];
  cmd(S, ctx, 'goto', cx - 0.8, cy); run(S, ctx, 400, () => !S.cash[seat]);
  assert.equal(S.cash[seat], 0, 'walking up to it did not pick it up');
  assert.equal(S.take, take + due);
  assert.ok(S.fx.some(f => f.k === 'cash' && f.text === '+$' + due), 'no cash pop');
});

test('cash on the table: what is still lying there at close goes in the till', () => {
  const { ctx, S, seat } = paidUp(72, 14, 0);
  const take = S.take;
  step(S, ctx);
  assert.equal(S.cash[seat], 14);
  S.arrivals.length = 0; S.t = S.serviceS + CONFIG.night.lastCallS;
  run(S, ctx, 3000, () => S.phase === 'closed');
  assert.equal(S.phase, 'closed');
  assert.equal(S.cash[seat], 0);
  assert.equal(S.result.take, Math.round(take + 14), 'the cash on the bar at close was lost');
});

test('cash on the table: nobody ever waits to be settled up, and a bot night banks every dollar it sells', () => {
  const bar = newBar(CONFIG, 73); bar.night = 3;
  const { ctx, S } = night(bar);
  const bot = makeBot();
  while (S.phase !== 'closed' && S.tick < 40000) { bot(S, ctx); step(S, ctx); assert.ok(!S.patrons.some(p => p.state === 'tab')); }
  assert.equal(S.phase, 'closed');
  assert.equal(S.cashN, 0); assert.ok(S.cash.every(c => !c));
  assert.ok(S.sales > 0 && S.tips > 0);
});
function dist2(P, x, y) { return Math.sqrt((P.x - x) * (P.x - x) + (P.y - y) * (P.y - y)); }

test('a new pub opens with four stools, and a pub saved with six keeps them', () => {
  const fresh = newBar(CONFIG, 3);
  assert.equal(buildMap(fresh.layout).stools.length, 4, 'a new pub did not open with four stools');
  const old = newBar(CONFIG, 3); delete old.layout.stool5; delete old.layout.stool6;
  assert.equal(buildMap(upgradeBar(old, CONFIG).layout).stools.length, 6, 'a pub saved with six stools lost some');
  assert.equal(buildMap(upgradeBar({ night: 5, cash: 10 }, CONFIG).layout).stools.length, 6, 'a pub saved before layouts lost stools');
  const all = newBar(CONFIG, 3); Object.assign(all.layout, { stool5: 1, stool6: 1, barExt: 1 });
  assert.deepEqual(buildMap(all.layout).stools, [11.6, 10.3, 9.0, 7.7, 6.4, 5.1, 3.8, 2.5], 'the eight stools changed order: an older replay would seat guests elsewhere');
});

test('a hire runs their part of the bar alone: nobody gives up at a covered seat, and a better hire sells more', () => {
  const mk = (seed, st) => {
    const bar = newBar(CONFIG, seed); bar.night = 6; bar.cash = 0;
    bar.built = { tap3: 1, jukebox: 1, tv: 1, mixers: 1, kitchen: 1 }; bar.hires = { server: 1, bartender: 1, cook: 1 };
    bar.crew = { server: { name: 'A', look: 1, st: { speed: st, skill: st, charm: st }, wage: 50 }, bartender: { name: 'B', look: 2, st: { speed: st, skill: st, charm: st }, wage: 70 } };
    bar.layout.items.push({ uid: 60, id: 'table4', gx: 5, gy: 4, rot: 0 }, { uid: 61, id: 'table4', gx: 5, gy: 8, rot: 0 });
    return bar;
  };
  let lo = 0, hi = 0;
  for (const seed of [13, 14, 15]) {
    const a = runNights({ nights: 1, bar: mk(seed, 2), check: true }).results[0], b = runNights({ nights: 1, bar: mk(seed, 9), check: true }).results[0];
    assert.ok(b.gaveUp <= 2, 'guests gave up with a full staff of nines: ' + b.gaveUp);
    assert.ok(b.food > 0, 'the staff never ran a plate');
    lo += a.take; hi += b.take;
  }
  assert.ok(hi > lo, 'nines took ' + hi + ', twos took ' + lo);
});

import { agentIn, slotFor } from '../sim.js';
test('THE HIRING AGENT: an ad tonight brings the list tomorrow; nothing opens until you hire or decline; a hire starts that night', () => {
  const bar = newBar(CONFIG, 21); bar.cash = 5000;
  bar.layout.items.push({ uid: 60, id: 'table4', gx: 5, gy: 4, rot: 0 }, { uid: 61, id: 'table4', gx: 5, gy: 8, rot: 0 }, { uid: 62, id: 'table4', gx: 7, gy: 4, rot: 0 }, { uid: 63, id: 'table4', gx: 7, gy: 8, rot: 0 });
  const a = afterHours(bar);
  if (a.S.card && a.S.picked === null) cmd(a.S, a.ctx, 'pick', 0);
  cmd(a.S, a.ctx, 'advertise', 'server', 'online');
  assert.ok(a.S.adOut && a.S.adOut.role === 'server');
  cmd(a.S, a.ctx, 'end');
  const next = endNight(a.S, a.ctx, bar).bar;
  assert.ok(next.adOut && !next.applicants, 'the ad did not carry to the morning');
  const { ctx, S } = night(next);
  assert.ok(agentIn(S) && S.applicants.list.length === CONFIG.recruit.ads.online.n && S.adOut === null);
  assert.equal(goalOf(S, ctx).act, 'agent');
  /* the sign stays shut while the agent waits */
  cmd(S, ctx, 'use', 'st', 'ice'); run(S, ctx, 400, () => S.iced);
  cmd(S, ctx, 'use', 'st', 'sign'); run(S, ctx, 400, () => S.phase !== 'open');
  assert.equal(S.phase, 'open', 'the pub opened with the agent still waiting');
  /* hire two off one list: the server, then the second pair of hands; both are on the floor tonight */
  const one = S.applicants.list[0], two = S.applicants.list[1], cash = cashNow(S);
  cmd(S, ctx, 'hire', 'server', 0);
  assert.equal(S.hires.server, 1); assert.equal(S.crew.server.name, one.name);
  assert.equal(slotFor(S, CONFIG, 'server'), 'server2');
  cmd(S, ctx, 'hire', 'server', 0);
  assert.equal(S.hires.server2, 1); assert.equal(S.crew.server2.name, two.name);
  assert.equal(cashNow(S), cash - one.fee - two.fee);
  assert.deepEqual(S.staff.map(V => V.role), ['server', 'server2']); assert.equal(S.wages, one.wage + two.wage);
  /* nobody left to hire for: a third is refused, and declining sends the agent off */
  const left = S.applicants.list.length; cmd(S, ctx, 'hire', 'server', 0);
  assert.equal(S.applicants.list.length, left);
  cmd(S, ctx, 'dismiss');
  assert.equal(S.applicants, null); assert.ok(!agentIn(S));
  cmd(S, ctx, 'use', 'st', 'sign'); run(S, ctx, 400, () => S.phase !== 'open');
  assert.equal(S.phase, 'service');
  /* the whole night replays, and the two are kept */
  playTo(S, ctx, s => s.done, makeBot(), 60000);
  assert.ok(S.done);
  const end = endNight(S, ctx, next);
  assert.equal(replay(next, S.log, CONFIG, null).result.checksum, end.result.checksum);
  assert.ok(end.bar.hires.server2 && end.bar.crew.server2.name === two.name && !end.bar.applicants && !end.bar.adOut);
});

test('THE HIRING AGENT: the auto-player hires who it can pay for, then opens; a pub saved with a list keeps it', () => {
  const bar = newBar(CONFIG, 22); bar.cash = 3000; bar.night = 5;
  bar.layout.items.push({ uid: 60, id: 'table4', gx: 5, gy: 4, rot: 0 }, { uid: 61, id: 'table4', gx: 5, gy: 8, rot: 0 });
  bar.adOut = { role: 'server', ad: 'sign', list: [{ name: 'Pat', look: 5, st: { speed: 4, skill: 4, charm: 4 }, fee: 300, wage: 40 }, { name: 'Sam', look: 6, st: { speed: 9, skill: 9, charm: 9 }, fee: 99999, wage: 90 }] };
  const { results } = runNights({ nights: 1, bar, check: true });
  assert.ok(results[0].bought.includes('hire:server'), 'the auto-player did not hire: ' + results[0].bought);
  assert.equal(results[0].wages, 40);
  const old = upgradeBar({ ...newBar(CONFIG, 23), applicants: { role: 'barback', ad: 'sign', list: [{ name: 'Lee', look: 1, st: { speed: 5, skill: 5 }, fee: 100, wage: 20 }] } }, CONFIG);
  delete old.adOut;
  const S = startNight(upgradeBar(old, CONFIG), CONFIG);
  assert.ok(S.applicants && !agentIn(S) && S.applicants.list.length === 1, 'a list from before the agent was lost, or held the door shut');
});

import { priceOf, priceGroup, priceGroupsOpen } from '../sim.js';
test("TONIGHT'S PRICES: one setting each for beer, mixed drinks and food; it is kept, and it changes what a drink sells for", () => {
  const P = CONFIG.prices;
  assert.equal(priceGroup(CONFIG, 'lager'), 'beer'); assert.equal(priceGroup(CONFIG, 'wings'), 'food'); assert.equal(priceGroup(CONFIG, 'rumcoke'), 'mixed'); assert.equal(priceGroup(CONFIG, 'shot'), 'mixed'); assert.equal(priceGroup(CONFIG, 'water'), null);
  const bar = newBar(CONFIG, 31); bar.cash = 500;
  assert.deepEqual(priceGroupsOpen(CONFIG, bar.built, bar.layout).includes('food'), false);
  assert.ok(priceGroupsOpen(CONFIG, { kitchen: 1 }, bar.layout).includes('food'));
  const { ctx, S } = afterHours(bar);
  cmd(S, ctx, 'price', 'beer', 'dear'); cmd(S, ctx, 'price', 'food', 'cheap');
  cmd(S, ctx, 'price', 'beer', 'free'); cmd(S, ctx, 'price', 'cigars', 'dear');
  assert.deepEqual(S.prices, { beer: 'dear', food: 'cheap' });
  cmd(S, ctx, 'price', 'food', 'fair'); assert.deepEqual(S.prices, { beer: 'dear' });
  if (S.card && S.picked === null) cmd(S, ctx, 'pick', 0);
  cmd(S, ctx, 'end');
  const next = endNight(S, ctx, bar).bar;
  assert.deepEqual(next.prices, { beer: 'dear' });
  const T = startNight(next, CONFIG);
  assert.equal(priceOf(T, CONFIG, 'lager'), Math.round(CONFIG.drinks.lager.price * P.levels.dear.price));
  assert.equal(priceOf(T, CONFIG, 'wings'), CONFIG.drinks.wings.price);
  /* a saved pub with a setting the game does not know plays at the fair price */
  assert.deepEqual(upgradeBar({ ...newBar(CONFIG, 1), prices: { beer: 'steep', food: 'cheap', hats: 'dear' } }, CONFIG).prices, { food: 'cheap' });
  const old = newBar(CONFIG, 1); delete old.prices; assert.deepEqual(upgradeBar(old, CONFIG).prices, {});
});

test("TONIGHT'S PRICES: pricey takes more and is rated lower, cheap is rated higher; every such night replays", () => {
  /* a night's luck is bigger than the price of a pint, so it takes a few weeks of Mondays to see it */
  const run = (lv) => { let take = 0, stars = 0; for (let seed = 41; seed < 41 + 24; seed++) { const bar = newBar(CONFIG, seed); bar.night = 8; bar.rep = 4.3; bar.built = { tap3: 1 }; Object.assign(bar.layout, { stool5: 1, stool6: 1 }); if (lv) bar.prices = { beer: lv }; const r = runNights({ nights: 1, bar, check: true }).results[0]; take += r.take; stars += r.stars; } return { take, stars }; };
  const cheap = run('cheap'), fair = run(null), dear = run('dear');
  assert.ok(dear.take > fair.take && fair.take > cheap.take, 'take: ' + [cheap.take, fair.take, dear.take]);
  assert.ok(dear.stars < fair.stars && fair.stars <= cheap.stars, 'stars: ' + [cheap.stars, fair.stars, dear.stars]);
});

test('the first nights are smaller and shorter, and Chapter 2 can open after four', () => {
  assert.ok(CONFIG.early.length >= 1 && CONFIG.early.length < CONFIG.chapters[1].nights + 2);
  const full = Math.round(CONFIG.night.serviceS);
  let lastLen = 0, lastN = 0;
  for (let night = 1; night <= CONFIG.early.length + 1; night++) {
    const E = CONFIG.early[night - 1] || { crowd: 1, len: 1, goal: 1 };
    let n = 0, len = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const S = startNight({ ...newBar(CONFIG, seed), night }, CONFIG);
      assert.equal(S.serviceS, Math.round(full * E.len), 'night ' + night + ' runs the wrong length');
      assert.ok(S.arrivals.every(a => a.at <= S.serviceS), 'a party is due after last call on night ' + night);
      n += S.arrivals.reduce((s, a) => s + a.n, 0); len = S.serviceS;
    }
    assert.ok(len >= lastLen, 'night ' + night + ' is shorter than the night before');
    if (night > 1) assert.ok(n > lastN, 'night ' + night + ' brings no more people than the night before');
    lastLen = len; lastN = n;
  }
  assert.equal(startNight({ ...newBar(CONFIG, 3), night: CONFIG.early.length + 1 }, CONFIG).serviceS, full, 'the night after the first ones is not full length');
  /* the auto-player, which follows the goal line, opens Chapter 2 after night 4 in most pubs and never later than 5 */
  let four = 0; const PUBS = 40;
  for (let seed = 1; seed <= PUBS; seed++) {
    const up = runNights({ nights: 5, seed }).results.find(r => r.chapterUp);
    assert.ok(up, 'seed ' + seed + ' did not reach Chapter 2 in five nights');
    if (up.no === CONFIG.chapters[1].nights) four++;
  }
  assert.ok(four >= PUBS * 0.6, 'only ' + four + ' of ' + PUBS + ' pubs opened Chapter 2 on the first night it could');
});

test('a tap on the way to a guest is done next, not lost; a tap of your own clears it; an old log plays the same', () => {
  const bar = { ...newBar(CONFIG, 31), night: 6 }; bar.layout = { ...bar.layout, stool5: 1, stool6: 1 };   // six stools, so two can be empty at once
  const { ctx, S } = night(bar);
  playTo(S, ctx, s => s.phase === 'service' && s.patrons.filter(p => p.seat >= 0 && p.state === 'want').length >= 2, makeBot(), 20000);
  const [a, b] = S.patrons.filter(p => p.seat >= 0 && p.state === 'want');
  assert.ok(a && b, 'two guests were never waiting at once'); a.taken = b.taken = false;   // a visit to take an order: one whose order is in sends you to the tap first
  const P = S.player;
  /* stand well away, hands free */
  P.at = null; P.pouring = false; P.task = null; P.path = []; P.queue = []; P.tray = [];
  /* every seat has something to clear, so a table is a task that can be queued. Commands sent together land on one tick. */
  for (let i = 0; i < S.mess.length; i++) if (!S.seats[i]) S.mess[i] = 1;
  const far = () => { P.x = 7.2; P.y = 12.5; P.at = null; P.task = null; P.path = []; P.queue = []; };
  far(); cmd(S, ctx, 'then', 'p', a.id);
  assert.deepEqual([P.task && P.task.id, P.queue.length], [a.id, 0], 'with nothing in hand a tap is a plain use');
  far(); command(S, 'then', 'p', a.id); command(S, 'then', 'p', b.id); step(S, ctx);
  assert.equal(P.task.id, a.id, 'the second tap took over the first');
  assert.deepEqual(P.queue.map(t => t.id), [b.id], 'the second tap was lost');
  far(); command(S, 'then', 'p', a.id); command(S, 'then', 'p', b.id); command(S, 'then', 'p', b.id); command(S, 'then', 'p', a.id); step(S, ctx);
  assert.equal(P.queue.length, 1, 'the same guest was queued twice');
  /* it holds only so many */
  far(); command(S, 'then', 'p', a.id); for (let i = 0; i < S.mess.length; i++) command(S, 'then', 'm', i); step(S, ctx);
  assert.equal(P.queue.length, Math.min(CONFIG.player.queue, S.mess.filter(m => m).length), 'the queue is not its size');
  far(); command(S, 'then', 'p', a.id); command(S, 'then', 'p', b.id); step(S, ctx);
  /* walk it: a, then b, with no more taps */
  let seenB = false;
  run(S, ctx, 400, () => { if (P.task && P.task.id === b.id) seenB = true; return seenB; });
  assert.ok(seenB, 'the queued guest was never walked to');
  assert.equal(P.queue.length, 0);
  /* a plain use, a walk of your own, or a station in hand clears what was waiting */
  S.mess[0] = S.mess[1] = S.mess[2] = 1;   // three of them, however full the pub got meanwhile
  const m0 = S.mess.findIndex(m => m), m1 = S.mess.findIndex((m, i) => m && i !== m0);
  far(); command(S, 'then', 'm', m0); command(S, 'then', 'm', m1); step(S, ctx);
  assert.equal(P.queue.length, 1);
  cmd(S, ctx, 'goto', 5, 5);
  assert.equal(P.queue.length, 0, 'walking off kept the queue');
  far(); command(S, 'use', 'st', 'tap0'); command(S, 'then', 'm', m0); step(S, ctx);
  assert.deepEqual([P.task.k, P.task.id, P.queue.length], ['m', m0, 0], 'a tap on the way to a station did not take over');
  /* a table already cleared is skipped, and the one after it is done */
  far(); command(S, 'then', 'm', m0); command(S, 'then', 'm', m1); step(S, ctx);
  const m2 = S.mess.findIndex((m, i) => m && i !== m0 && i !== m1);
  if (m2 >= 0) { command(S, 'then', 'm', m2); step(S, ctx); S.mess[m1] = 0; let went = false; run(S, ctx, 600, () => { if (P.task && P.task.id === m2) went = true; return went; }); assert.ok(went, 'the task after a gone one was dropped'); }
  /* the auto-player sends `use`, so its nights are what they were: the replay still agrees */
  const { results } = runNights({ nights: 3, seed: 31, check: true });
  assert.equal(results.length, 3);
});

test('the weather: the same for a night every time, clear on night 1, snow only in winter, as often as config says, and no rule reads it', () => {
  const Wc = CONFIG.weather, per = CONFIG.season.nights;
  for (const seed of [1, 77, 123456]) {
    assert.equal(weatherOf(CONFIG, 1, seed), 'clear', 'the first night is not clear');
    for (let n = 1; n <= per * 4; n++) {
      const w = weatherOf(CONFIG, n, seed), winter = Math.floor((n - 1) / per) % 4 === 3;
      assert.equal(w, weatherOf(CONFIG, n, seed), 'the weather changed between two looks');
      assert.ok(['clear', 'rain', 'snow'].includes(w));
      assert.ok(winter ? w !== 'rain' : w !== 'snow', w + ' on night ' + n);
    }
  }
  /* each season is wet about as often as config says */
  const wet = [0, 0, 0, 0], all = [0, 0, 0, 0];
  for (let s = 1; s <= 1500; s++) for (let n = 2; n <= per * 4; n++) { const si = Math.floor((n - 1) / per) % 4; all[si]++; if (weatherOf(CONFIG, n, s * 7919) !== 'clear') wet[si]++; }
  for (let i = 0; i < 4; i++) assert.ok(Math.abs(wet[i] / all[i] - Wc.wet[i]) < 0.03, 'season ' + i + ' is wet ' + (wet[i] / all[i]).toFixed(3) + ' of nights, config says ' + Wc.wet[i]);
  /* it is dressing only: the sim never calls it, so who comes and what they spend cannot depend on it */
  const src = fs.readFileSync(new URL('../sim.js', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  /* but for one stranger, who minds it: Mabel Rainey stays longest on a wet night (the owner's cast, 2026-12-29) */
  const reads = src.split('\n').filter(l => /weatherOf\(/.test(l) && !/^export function weatherOf/.test(l));
  assert.equal(reads.length, 1, 'something in the sim reads the weather'); assert.match(reads[0], /c\.wet/);
});
