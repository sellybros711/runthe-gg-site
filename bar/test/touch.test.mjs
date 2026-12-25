/* Run The Pub: the room is what you tap (touch.js). What needs you glows, it is the thing the goal line means, and nothing glows when nothing is
 * needed. The shapes and the light are drawing, and the browser check looks at those. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../config.js';
import { newBar, startNight, step, makeCtx, upgradeBar, goalOf, dirty, groupLines } from '../sim.js';
import { makeBot } from '../bot.js';
import { needs, thingsOf, seatThing, BELL_Y } from '../touch.js';

const src = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const LATE = { v: 3, seed: 5, night: 9, cash: 900, rep: 4.2, built: Object.fromEntries(Object.keys(CONFIG.economy.upgrades).map(k => [k, 1])), hires: {}, feats: [], promo: {}, chap: { n: 3, nights: 1, cheers: 2, season: 0 },
  layout: { nextUid: 20, stool5: 1, stool6: 1, items: [{ uid: 11, id: 'table4', gx: 5, gy: 3, rot: 0 }, { uid: 12, id: 'table4', gx: 5, gy: 6, rot: 0 }, { uid: 13, id: 'table2', gx: 5, gy: 9, rot: 0 }] } };
const night = (b) => { const bar = b ? upgradeBar(b, CONFIG) : newBar(CONFIG, 7), ctx = makeCtx(bar, CONFIG); return { bar, ctx, S: startNight(bar, CONFIG) }; };
const boxOf = (things, id) => things.find(t => t.id === id);

test('every station a pub has open is a thing in the room, and every table and stool is one', () => {
  for (const b of [null, LATE]) {
    const { ctx, S } = night(b), T = thingsOf(ctx, S.built, CONFIG, S.layout), ids = T.map(t => t.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const id in CONFIG.menu.groups) assert.equal(ids.includes(id), groupLines(ctx, id).length > 0, id);
    for (const id of ['ice', 'wash', 'sink', 'phone', 'sign', 'till', 'bell']) assert.ok(ids.includes(id), id);
    assert.equal(ids.includes('pass'), !!S.built.kitchen);
    ctx.seats.forEach((s, i) => assert.ok(ids.includes(seatThing(ctx, i)), 'seat ' + i));
    /* a key names one thing */
    const keys = T.map(t => t.key).filter(k => k != null); assert.equal(new Set(keys).size, keys.length);
    /* a station stands within reach of where the sim walks you for it, along the bar */
    for (const [id, line] of [['shots', 'shot'], ['sink', 'sink'], ['phone', 'phone'], ['wash', 'wash']]) { const q = boxOf(T, id).boxes[0], y = ctx.map.stations[line].y; assert.ok(q[2] <= y && q[3] >= y, id); }
  }
});

test('before you open, the ice glows, and then the sign', () => {
  const { ctx, S } = night(null); assert.deepEqual(needs(S, ctx, goalOf(S, ctx)), { ice: { k: 2, n: '' } });
  S.iced = true; assert.deepEqual(Object.keys(needs(S, ctx, goalOf(S, ctx))), ['sign']);
});

test('through whole nights: the next step always has its light, one at a time, and a quiet pub has none', () => {
  for (const b of [null, LATE, { ...LATE, hires: { server: 1, bartender: 1, barback: 1, cook: 1 } }]) {
    let { ctx, S } = night(b); const bot = makeBot(), T = new Set(thingsOf(ctx, S.built, CONFIG, S.layout).map(t => t.id)); let lit = 0, dark = 0, calm = 0;
    while (S.phase !== 'closed' && S.tick < 40000) {
      bot(S, ctx); step(S, ctx); if (S.phase === 'closed') break;
      const g = goalOf(S, ctx), N = needs(S, ctx, g), two = Object.keys(N).filter(k => N[k].k === 2);
      for (const k in N) assert.ok(T.has(k), k + ' glows and is not in the room');
      if (S.player.at || S.fight || S.choice) { assert.deepEqual(N, {}); continue; }
      assert.ok(two.length <= 1, 'two next steps: ' + two);
      if (g.act === 'use' && (g.k === 'st' || g.k === 'm' || g.verb === 'cab' || g.verb === 'glass' || /:pour$|:fire$/.test(g.key))) { assert.equal(two.length, 1, 'no light for: ' + g.text); lit++; }
      if (g.act === 'wait') { assert.equal(two.length, 0, two + ' while: ' + g.text); calm++; if (!Object.values(N).some(w => w.k)) dark++; }
      if (g.act === 'use' && g.k === 'st') assert.equal(two[0], Object.keys(CONFIG.menu.groups).find(k => CONFIG.menu.groups[k].lines.includes(g.id)) || g.id);
      if (g.act === 'use' && g.k === 'm') assert.equal(two[0], seatThing(ctx, g.id));
    }
    assert.ok(lit > 20 && calm > 20 && dark > 0, JSON.stringify({ lit, calm, dark }));
  }
});

test('what a button used to count is on the thing: a wash, a plate, a dirty table with its cash', () => {
  const { ctx, S } = night(LATE); S.phase = 'service'; const N = () => needs(S, ctx, { act: 'wait' });
  assert.deepEqual(N(), {});
  S.washer = { t: 7.2, ready: false, in: ['pint'] }; assert.deepEqual([N().wash.k, N().wash.n], [0, '8s']);
  S.washer = { t: 0, ready: true, in: ['pint'] }; assert.deepEqual([N().wash.k, N().wash.n, N().wash.up], [1, 'Clean', 1]);
  S.washer = { t: 0, ready: false, in: [] }; S.player.dirty = ['pint', 'shot']; assert.deepEqual([N().wash.k, N().wash.n], [1, '2']); S.player.dirty = [];
  S.kitchen = [{ d: 'fries', t: 3, ready: false, id: 1 }]; assert.deepEqual([N().pass.k, N().pass.n], [0, '1 on']); S.kitchen = [];
  const i = ctx.seats.findIndex(s => s.table === 12); S.mess[i] = 1; S.cash[i] = 14; assert.ok(dirty(S, ctx, i)); const w = N().t12; assert.deepEqual([w.k, w.cash], [1, 14]);
  /* somebody who clears up has it: it does not ask for you */
  S.staff = [{ role: 'barback', job: 'buss', claimed: [], x: 1, y: 1 }]; assert.equal(N().t12.k, 0);
});

test('a night is the same whether anybody looks at it this way or not', () => {
  const run = (look) => { const { ctx, S } = night(LATE), bot = makeBot(); while (S.phase !== 'closed' && S.tick < 40000) { bot(S, ctx); step(S, ctx); if (look) { needs(S, ctx, goalOf(S, ctx)); thingsOf(ctx, S.built, CONFIG, S.layout); } } return [S.tick, S.take, S.served, S.log.length].join(); };
  assert.equal(run(true), run(false));
});

test('the bell stands where the room puts it, and touch.js sends no command of its own', () => {
  assert.equal(+src('room.js').match(/THE BELL on the end[\s\S]*?stand\(cn\.x0 \+ 0\.28, ([\d.]+)/)[1], BELL_Y);
  assert.ok(!/\bcommand\(/.test(src('touch.js')));
});

test('the station buttons are asked for only by their switch', () => {
  const p = src('play.js'); assert.match(p, /RAIL0 = wantsRail\(\) \? await loadRail\(\) : null/); assert.equal((p.match(/rail\.js/g) || []).length, 1);
  assert.ok(!/rail\.js/.test(src('main.js')) && !/\.tile\b/.test(src('playstyle.js')));
});
