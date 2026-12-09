/* LEVELS: every piece climbs a long ladder, and a level is a sim command a replay knows. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../config.js';
import { newBar, upgradeBar, makeCtx, startNight, command, step, pieceLevel, levelCost, levelBlock, levelMul, levelTier } from '../sim.js';

const U = CONFIG.upgrade;
/* a command takes effect on the next tick: true when the piece went up a level */
const buy = (S, ctx, id) => { const was = pieceLevel(S.layout, id); command(S, 'level', id); step(S, ctx); return pieceLevel(S.layout, id) === was + 1; };
const after = (over) => { const bar = { ...newBar(CONFIG), cash: 100000, ...over }; const ctx = makeCtx(bar, CONFIG), S = startNight(bar, CONFIG); S.phase = 'after'; return { bar, ctx, S }; };

test('upgrades are a long game: many levels, and the whole ladder costs far more than an early night takes', () => {
  assert.ok(U.max > 3, 'more than three levels a piece');
  for (const id in U.pieces) {
    let sum = 0, last = 0;
    for (let lv = 1; lv < U.max; lv++) { const c = levelCost(CONFIG, id, lv); assert.ok(c > last, id + ' level ' + (lv + 1) + ' costs more than the one before'); assert.equal(c % U.round, 0); last = c; sum += c; }
    assert.ok(sum > 10000, id + ': the full ladder is ' + sum);
  }
});

test('a level is bought after hours, paid for, and seen', () => {
  const { S, ctx } = after();
  const cost = levelCost(CONFIG, 'stools', 1), spent = S.spent;
  assert.equal(pieceLevel(S.layout, 'stools'), 1);
  assert.equal(buy(S, ctx, 'stools'), true);
  assert.equal(pieceLevel(S.layout, 'stools'), 2);
  assert.equal(S.spent - spent, cost);
  assert.ok(S.fx.some(f => f.k === 'leveled' && f.id === 'stools' && f.lv === 2));
});

test('a level is refused during service, without the cash, past the top, and for a piece you do not have', () => {
  const a = after(); a.S.phase = 'service';
  assert.equal(buy(a.S, a.ctx, 'stools'), false);
  const b = after({ cash: 0 });
  assert.equal(buy(b.S, b.ctx, 'stools'), false);
  const c = after(); c.S.layout.lv = { stools: U.max };
  assert.equal(buy(c.S, c.ctx, 'stools'), false);
  const d = after();
  assert.equal(levelBlock(CONFIG, d.S.layout, d.S.built, d.S.chapter, 'jukebox'), 'needs');
  assert.equal(buy(d.S, d.ctx, 'jukebox'), false);
  assert.equal(buy(d.S, d.ctx, 'nothing'), false);
});

test('cash alone does not buy the top: a tier waits for its chapter', () => {
  const { S, ctx } = after();
  let n = 0; while (buy(S, ctx, 'stools')) n++;
  const lv = pieceLevel(S.layout, 'stools');
  assert.ok(lv < U.max, 'a new pub with all the cash in the world stops at level ' + lv);
  assert.equal(levelBlock(CONFIG, S.layout, S.built, S.chapter, 'stools'), 'chapter');
  assert.ok(U.tiers[levelTier(CONFIG, lv + 1)].chapter > S.chapter);
});

test('each level is worth a step of its effect, and nothing at level 1', () => {
  const { ctx } = after();
  for (const k of ['arrive', 'patience', 'patStool', 'patTable', 'tip', 'tipStool', 'tipTable', 'wash', 'cook']) assert.equal(levelMul(ctx, k), 1);
  ctx.layout.lv = { stools: 4 };
  assert.ok(Math.abs(levelMul(ctx, 'patStool') - (1 + 3 * U.step)) < 1e-9);
  assert.equal(levelMul(ctx, 'tip'), 1);
  for (const id in U.pieces) assert.ok(['arrive', 'patience', 'patStool', 'patTable', 'tip', 'tipStool', 'tipTable', 'wash', 'cook'].includes(U.pieces[id].fx), id + ' has an effect the sim knows');
});

test('a bar saved before levels loads at level 1, and a level is kept by a save', () => {
  const old = newBar(CONFIG); delete old.layout.lv;
  const up = upgradeBar(old, CONFIG);
  assert.deepEqual(up.layout.lv, {});
  assert.equal(pieceLevel(up.layout, 'taps'), 1);
  const { S, ctx, bar } = after();
  buy(S, ctx, 'taps');
  /* the level lives in the layout, which is what a night hands on and what a save keeps */
  const kept = upgradeBar({ ...bar, layout: JSON.parse(JSON.stringify(S.layout)) }, CONFIG);
  assert.equal(pieceLevel(kept.layout, 'taps'), 2);
});
