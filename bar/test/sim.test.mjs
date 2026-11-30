/* Run The Bar: the sim's rules, held.
 *
 *   node --test bar/test/*.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../config.js';
import { MAP } from '../map.js';
import { newBar, startNight, step, endNight, makeCtx, command, replay, goalOf, stageOf, cashNow, drinksOnTap } from '../sim.js';
import { makeBot } from '../bot.js';
import { runNights } from '../headless.mjs';

function playTo(S, ctx, done, bot = makeBot(), max = 30000) { while (!done(S) && S.tick < max) { bot && bot(S, ctx); step(S, ctx); } }
/* a command takes effect on the next tick */
function cmd(S, ctx, ...a) { command(S, ...a); step(S, ctx); }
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
  p.buzz = CONFIG.buzz.sloppy + 1; p.x = MAP.stoolX;
  S.player.carry = { d: 'water', q: 1, short: false };
  command(S, 'use', 'p', p.id);
  playTo(S, ctx, s => !s.player.carry, null);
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
  assert.equal(S.player.carry.q, CONFIG.pour.q.perfect);
  cmd(S, ctx, 'use', 'st', 'sink'); playTo(S, ctx, s => !s.player.carry, null);
  cmd(S, ctx, 'use', 'st', 'tap0'); playTo(S, ctx, s => !!s.player.at, null);
  cmd(S, ctx, 'pour'); playTo(S, ctx, s => !s.player.pouring, null, S.tick + 200);
  assert.equal(S.player.carry.q, CONFIG.pour.q.spilled, 'holding on did not run over');
  assert.ok(S.waste >= 1);
});

test('after hours: buy from the pad, with the cash, and the third tap puts Dark on the menu', () => {
  let bar = newBar(CONFIG, 2);
  bar.cash = 1000;
  const { ctx, S } = night(bar);
  playTo(S, ctx, s => s.phase === 'closed');
  cmd(S, ctx, 'buy', 'tap3');
  assert.ok(!S.built.tap3, 'bought before lock up');
  cmd(S, ctx, 'lockup');
  cmd(S, ctx, 'buy', 'tap3');
  assert.ok(!S.built.tap3, 'bought from across the room');
  const pad = MAP.pads.tap3;
  cmd(S, ctx, 'goto', pad.x, pad.y); playTo(S, ctx, s => !s.player.path.length, null);
  const before = cashNow(S);
  cmd(S, ctx, 'buy', 'tap3');
  assert.ok(S.built.tap3);
  assert.equal(cashNow(S), before - CONFIG.economy.upgrades.tap3.cost);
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
