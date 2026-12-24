/* Run The Pub: a pub from a newer page. A page left open from before a deploy (or one a phone kept) can load a pub that has a
 * piece it has never heard of, because the account bought it on another phone. The rule: it is skipped, never a crash, and it
 * is never dropped from the save. The same goes for a finish, and for a command in a kept night. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../config.js';
import { newBar, startNight, step, endNight, makeCtx, command, upgradeBar, replay, resume, cashNow, liveMap, unlockInfo, nextStep, vibeProfile } from '../sim.js';
import { canPlace, canHang, seatsOf, vibeOf } from '../map.js';
import { makeBot } from '../bot.js';

/* a thing on the floor, one on the wall, one on a kind of spot that does not exist yet, and a finish on a piece that does */
const LATER = [
  { uid: 90, id: 'zz-floor', gx: 5, gy: 5, rot: 1, fin: 'zz' },
  { uid: 91, id: 'zz-wall', wall: 'b', at: 6.5 },
  { uid: 92, id: 'zz-spot', spot: 'zz' },
  { uid: 93, id: 'arcade', gx: 7, gy: 8, rot: 0, fin: 'zz' },
];
const pub = () => { const b = newBar(CONFIG, 77); b.night = 6; b.cash = 4000; b.layout.items = b.layout.items.concat(LATER.map(o => ({ ...o }))); b.layout.nextUid = 100; return b; };
const cmd = (S, ctx, ...c) => { command(S, ...c); step(S, ctx); };
const theirs = (L) => L.items.filter(o => o.uid >= 90 && o.uid < 94);

test('a pub with pieces from a newer page plays, is furnished and is saved, and keeps every one of them', () => {
  const bar = pub(), up = upgradeBar(bar, CONFIG);
  assert.deepEqual(theirs(up.layout), LATER, 'loading the pub changed a piece it does not know');
  const ctx = makeCtx(bar, CONFIG), S = startNight(bar, CONFIG), bot = makeBot();
  while (S.phase !== 'closed' && S.tick < 40000) { bot(S, ctx); step(S, ctx); }
  cmd(S, ctx, 'lockup');
  /* the questions the shop and the goal line ask */
  const map = liveMap(S);
  assert.ok(seatsOf(map, S.layout, CONFIG.items).length >= 4); assert.ok(Number.isFinite(vibeOf(S.layout, CONFIG))); assert.ok(vibeProfile(CONFIG, S.built, S.layout).total > 0);
  assert.ok(unlockInfo(CONFIG, S.no, S.built, S.hires, S.layout, S.chapter, S.chap, S.flags)); assert.ok(nextStep(S, CONFIG));
  for (const g of map.grid) for (let x = g.gx0; x < g.gx1; x++) for (let y = g.gy0; y < g.gy1; y++) canPlace(map, S.layout, CONFIG, 'plant', x, y, 0);
  assert.ok(canPlace(map, S.layout, CONFIG, 'plant', 5, 5, 0), 'a palm went on top of a piece this page does not know');
  assert.ok(canHang(map, S.layout, CONFIG, 'clock', 'b', 6.5), 'a clock went over a piece this page does not know');
  /* commands on them do nothing: not sold, not moved, no money made */
  const cash = cashNow(S);
  for (const u of [90, 91, 92]) { cmd(S, ctx, 'remove', u); cmd(S, ctx, 'move', u, 4, 9, 0); }
  cmd(S, ctx, 'place', 'zz-floor', 6, 9, 0); cmd(S, ctx, 'hang', 'zz-wall', 'b', 7.5);
  assert.equal(cashNow(S), cash); assert.deepEqual(theirs(S.layout), LATER);
  /* and a piece it does know can still be placed and moved, finish and all */
  cmd(S, ctx, 'move', 93, 6, 11, 0); assert.deepEqual(S.layout.items.find(o => o.uid === 93), { uid: 93, id: 'arcade', gx: 6, gy: 11, rot: 0, fin: 'zz' });
  cmd(S, ctx, 'expand', 'wide');
  if (S.card) cmd(S, ctx, 'pick', 0);
  cmd(S, ctx, 'end'); assert.ok(S.done);
  const end = endNight(S, ctx, bar).bar;
  assert.deepEqual(end.layout.items.filter(o => o.uid >= 90 && o.uid < 93), LATER.slice(0, 3), 'the save lost a piece');
  assert.equal(replay(bar, S.log, CONFIG).result.checksum, S.result.checksum);
});

test('a kept night with a command from a newer page plays on without it', () => {
  const bar = pub(), log = [[0, 'zzcommand', 93, 'zz'], [0, 'place', 'zz-floor', 5, 8, 0]], r = resume(bar, log, 40, CONFIG);
  assert.ok(r && r.S.tick >= 40, 'the night was thrown away'); assert.deepEqual(theirs(r.S.layout), LATER);
});
