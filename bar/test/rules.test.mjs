/* Run The Pub: two sets of rules, held. A night begun on the old rules finishes on them, whatever the page and the server have become since.
 * `old-nights.json` was played by the game as it was before the living bar (config 45), by that game's own auto-player. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../config.js';
import { newBar, upgradeBar, startNight, step, endNight, makeCtx, replay, resume, midSum, rulesIn, cfgFor, command } from '../sim.js';
import { makeBot } from '../bot.js';
import { runNights } from '../headless.mjs';
import { cleanLog, handle } from '../../functions/_bar/api.js';

const OLD = JSON.parse(fs.readFileSync(new URL('./old-nights.json', import.meta.url), 'utf8'));
const copy = (x) => JSON.parse(JSON.stringify(x));

test('a night played on the old rules replays to the same checksum, take and cash', () => {
  for (const o of OLD) {
    const r = replay(copy(o.bar), copy(o.log), CONFIG);
    assert.ok(r, 'night ' + o.bar.night + ' would be refused');
    assert.equal(r.result.checksum, o.checksum, 'night ' + o.bar.night + ' came out different');
    assert.equal(r.result.take, o.take);
    const { bar } = endNight(r.S, r.ctx, upgradeBar(copy(o.bar), CONFIG));
    assert.equal(bar.cash, o.cash);
    assert.equal(bar.rules, CONFIG.rules, 'the next night is not on the new rules');
  }
});

test('a night saved part way through on the old rules comes back the same, and is finished on them', () => {
  for (const o of OLD) {
    /* what a page reads from the device: the pub brought up to date, then the night played again to where it was left */
    const bar = upgradeBar(copy(o.bar), CONFIG), r = resume(bar, copy(o.log.slice(0, o.mid.n)), o.mid.tick, CONFIG);
    assert.ok(r, 'the night was thrown away');
    assert.equal(midSum(r.S), o.mid.sum, 'the night came back different');
    assert.ok(!r.S.rules, 'it came back on the new rules');
    /* the rest of it, command by command, as the player would have gone on */
    let i = o.mid.n; while (!r.S.done && r.S.tick < 60000) { while (i < o.log.length && o.log[i][0] === r.S.tick) command(r.S, ...o.log[i++].slice(1)); step(r.S, r.ctx); }
    assert.equal(r.S.result.checksum, o.checksum, 'finishing it gave another night');
    /* and what the page files is what the server plays */
    assert.equal(replay(bar, r.S.log, CONFIG).result.checksum, o.checksum);
  }
});

test('an old night can be finished by the auto-player on this page, and the server agrees', () => {
  const o = OLD[2], bar = upgradeBar(copy(o.bar), CONFIG), r = resume(bar, copy(o.log.slice(0, o.mid.n)), o.mid.tick, CONFIG), bot = makeBot();
  while (!r.S.done && r.S.tick < 60000) { bot(r.S, r.ctx); step(r.S, r.ctx); }
  assert.equal(replay(bar, r.S.log, CONFIG).result.checksum, r.S.result.checksum);
});

test('a night begun now is on the new rules, says so in the first line of its log, and replays', () => {
  assert.equal(CONFIG.rules, 9);
  const bar = newBar(CONFIG, 5); assert.equal(bar.rules, 9);
  const S = startNight(bar, CONFIG);
  assert.equal(S.rules, 9); assert.deepEqual(S.log, [[0, 'rules', 9]]);
  assert.ok(cleanLog(S.log), 'the server would refuse the line');
  assert.equal(rulesIn(S.log, CONFIG), 9); assert.equal(rulesIn([[3, 'goto', 1, 1]], CONFIG), 1); assert.equal(rulesIn([[0, 'rules', 99]], CONFIG), 9, 'a number from the future is not today\'s');
  /* a pub saved before there was a number starts its next night on the new ones */
  const old = copy(OLD[1].bar); assert.equal(old.rules, undefined);
  assert.equal(startNight(old, CONFIG).rules, 9);
  runNights({ nights: 6, seed: 9, check: true });
});

test('a new night left part way through comes back the same', () => {
  const bar = upgradeBar(copy(OLD[2].bar), CONFIG), ctx = makeCtx(bar, CONFIG), S = startNight(bar, CONFIG), bot = makeBot();
  for (const stop of [400, 900, 1500, 2100]) {
    while (S.tick < stop) { bot(S, ctx); step(S, ctx); }
    const r = resume(bar, copy(S.log), S.tick, CONFIG);
    assert.equal(midSum(r.S), midSum(S)); assert.equal(JSON.stringify({ ...r.S, queue: [] }), JSON.stringify({ ...S, queue: [] }));
  }
});

test('the numbers of the old rules are the ones the old game had', () => {
  const c = cfgFor(CONFIG, 1);
  assert.deepEqual([c.patrons.drinkS, c.patrons.settleS, c.patrons.tipRate, c.buzz.sloppy, c.games.pool, c.arrive.gapS, c.hires.server.wage, c.economy.goal.max, c.economy.upgrades.jukebox.drinks], [[13, 19], [2, 4], 0.2, 70, 0.3, 7, 50, 380, 1]);
  assert.equal(c.patrons.kinds.party.food, CONFIG.patrons.kinds.party.food); assert.equal(cfgFor(CONFIG, 9), CONFIG);
  const e = cfgFor(CONFIG, 8); assert.equal(cfgFor(CONFIG, 2), e); assert.ok(!e.drinks.whiskeycola && e.menu.start.mix0 === 'rumcoke' && e.menu.needs.mix0 === 'mixers' && e.economy.upgrades.mixers.cost === 500 && !e.originals.unlock && !e.calm && !e.drinks.rumcoke.unlock); assert.equal(e.rules, 9);
});

/* the server, with the same database double the server tests use: one row an account */
function db(bar) {
  const row = { bar: copy(bar), nights_filed: bar.night - 1, claimed: false };
  return { row, open: async () => copy(row), file: async (uid, n) => { if (n.no !== row.bar.night) return { filed: false }; row.bar = copy(n.bar); row.nights_filed++; return { filed: true }; } };
}
test('THE SERVER: a night from the old game is filed, then the next one on the new rules, from the pub it stored', async () => {
  const o = OLD[2], d = db(o.bar);
  const a = await handle({ method: 'POST', sub: 'night', query: {}, body: { no: o.bar.night, v: 45, checksum: o.checksum, log: o.log }, uid: 'u' }, d, CONFIG);
  assert.equal(a.status, 200, JSON.stringify(a.json).slice(0, 200)); assert.ok(a.json.match, 'the server and the old page disagreed');
  /* what comes back is played here, on the new rules */
  const bar = upgradeBar(a.json.bar, CONFIG), { results } = runNights({ nights: 1, bar });
  const ctx = makeCtx(bar, CONFIG), S = startNight(bar, CONFIG), bot = makeBot(); while (!S.done) { bot(S, ctx); step(S, ctx); }
  const b = await handle({ method: 'POST', sub: 'night', query: {}, body: { no: bar.night, v: CONFIG.version, checksum: S.result.checksum, log: S.log }, uid: 'u' }, d, CONFIG);
  assert.equal(b.status, 200); assert.ok(b.json.match, 'the server and the new page disagreed'); assert.equal(results[0].checksum, S.result.checksum);
  /* and an old page still open plays its next night the old way: no line, and it is still taken */
  assert.equal(rulesIn(o.log, CONFIG), 1);
});
