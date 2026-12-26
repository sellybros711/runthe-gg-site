/* THE PRO SHOP'S RACKS ARE SOLID (2026-12-25): you walk round them, never through, and are never held by them. Guests go by in front. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../config.js';
import { MAP, landOf } from '../map.js';
import { newCourse, startShift, makeCtx, step, endShift, replay, command, racksOut } from '../sim.js';
import { makeBot } from '../bot.js';

const LANDS = [['home', MAP], ['links', landOf('links')]], HEAD = 16;
const shop = (map, level) => { const c = newCourse(CONFIG, map, 9); c.unlocks.cart_barn = 'done'; c.levels.shop = level; if (level) c.staff.seller = 1; return c; };
const stand = (c, map) => { const S = startShift(c, CONFIG, map), ctx = makeCtx(c, CONFIG, map); S.cart.x = S.mower.x = 60; S.cart.y = S.mower.y = -45; return { S, ctx }; };
const inside = (p, b, m = 0) => Math.abs(p.x - b.x) < b.w / 2 + m && Math.abs(p.y - b.y) < b.d / 2 + m;
const put = (S, x, y) => Object.assign(S.player, { x, y, vx: 0, vy: 0, go: false, dir: -1, mode: 'walk', still: false });

for (const [land, map] of LANDS) test('the racks stand in your way, and only while somebody runs the shop: ' + land, () => {
  const none = stand(shop(map, 0), map).S; assert.equal(racksOut(none, map), null);
  const two = Object.assign({}, racksOut(stand(shop(map, 1), map).S, map)), three = Object.assign({}, racksOut(stand(shop(map, 5), map).S, map)); assert.ok(three.w > two.w && two.w > 3);
  for (const lv of [1, 5]) {
    const box = lv === 1 ? two : three;
    /* pushed at them with the stick from every side, for four seconds: never inside, and let go of at once by turning back */
    for (let h = 0; h < HEAD; h++) for (const f of [-0.45, 0, 0.45]) { const { S, ctx } = stand(shop(map, lv), map), a = h * Math.PI / 8; put(S, box.x + f * box.w - Math.cos(a) * 5, box.y - Math.sin(a) * 2); if (inside(S.player, box, 0.7) || inside(S.player, map.clubhouse, 0.7)) continue;
      const from = { x: S.player.x, y: S.player.y }; command(S, 'dir', h); for (let i = 0; i < 40; i++) { step(S, ctx); assert.ok(!inside(S.player, box, 0.3), 'walked into the racks at ' + [S.player.x, S.player.y]); }
      command(S, 'goto', from.x, from.y); let n = 0; while (Math.hypot(S.player.x - from.x, S.player.y - from.y) > 0.6 && n++ < 150) step(S, ctx); assert.ok(n < 150, 'could not get back to ' + [from.x, from.y] + ' from heading ' + h); }
    /* a tap anywhere round the shop gets there, behind them too. A tap on the racks goes to the near side of them */
    const P = []; for (let x = -9; x <= 6; x += 1.5) for (const y of [-12, -9, -7.6, -5.6]) if (!inside({ x, y }, map.clubhouse, 0.8)) P.push({ x, y });
    for (const a of P) if (!inside(a, box, 0.8)) { const { S, ctx } = stand(shop(map, lv), map); for (const b of P) { put(S, a.x, a.y); command(S, 'goto', b.x, b.y); let n = 0; do step(S, ctx); while (S.player.go && n++ < 200); const d = Math.hypot(S.player.x - b.x, S.player.y - b.y); assert.ok(n < 200 && d < (inside(b, box, 0.81) ? 2 : 0.6), JSON.stringify([a, b, S.player.x, S.player.y])); } }
  }
});
test('the racks stand clear of every job, every pad and every walk a guest takes, and the day replays', () => {
  for (const [, map] of LANDS) { const c = shop(map, 5), { S } = stand(c, map), box = Object.assign({}, racksOut(S, map));
    for (const p of [map.start, map.counter, map.shopExit, map.mowerHome, map.cartPark, ...Object.values(map.places)]) assert.ok(!inside(p, box, 0.77), JSON.stringify(p));
    assert.ok(map.counter.x - (box.x + box.w / 2) > 1.5, 'there is room to get behind the counter');
    const T = startShift(c, CONFIG, map), ctx = makeCtx(c, CONFIG, map), bot = makeBot(); let seen = 0;
    while (!T.done) { bot(T, ctx); step(T, ctx); assert.ok(!inside(T.player, box, 0.3)); for (const g of T.groups) if (g.st !== 'sched' && g.st !== 'gone') { seen++; assert.ok(!inside(g, box), 'group ' + g.id + ' (' + g.st + ') went through the racks'); } }
    const e = endShift(T, ctx, c); assert.ok(seen > 1000 && e.result.rounds > 3); assert.equal(replay(c, JSON.parse(JSON.stringify(T.log)), CONFIG, map).result.checksum, e.result.checksum);
  }
});
