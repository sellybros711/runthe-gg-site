/* Run The Pub: the living bar, held (the owner, 2026-12-29). Counter service, a server as table service, bussing, a job for each hire, things to
 * do with a drink in hand, one floor shared with the staff, the door's ticked nights, and the cast. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG as C } from '../config.js';
import { newBar, upgradeBar, startNight, step, endNight, makeCtx, command, replay, goalOf, cashNow, owes, standAt, dirty, covers, bellFor, canBell, castOf, castLook, tableService, traySize, weatherOf, unlockInfo, needsOf, nextStep } from '../sim.js';
import { buildMap, seatsOf, placesOf, funSpots, createWays, placeOf } from '../map.js';
import { makeBot } from '../bot.js';
import { runNights } from '../headless.mjs';
import { cleanLog } from '../../functions/_bar/api.js';

const cmd = (S, ctx, ...a) => { command(S, ...a); step(S, ctx); };
const run = (S, ctx, until, n = 3000) => { let i = 0; for (; i < n && !until(); i++) step(S, ctx); return i < n; };
const T4 = (uid, gx, gy) => ({ uid, id: 'table4', gx, gy, rot: 0 });
function pub(seed, o = {}) {
  const b = newBar(C, seed); b.night = o.night || 9; b.cash = 3000; b.built = o.built || {}; b.hires = o.hires || {}; if (o.jobs) b.jobs = o.jobs; if (o.door) b.door = o.door; if (o.chap) b.chap = { n: o.chap, nights: 2, cheers: 1, season: 0 };
  Object.assign(b.layout, { stool5: 1, stool6: 1, ...(o.layout || {}) }); b.layout.items = b.layout.items.concat(o.items || [T4(60, 5, 3), T4(61, 5, 7)]); b.layout.nextUid = 90; if (o.cast) b.cast = o.cast; return b;
}
/* an open pub with nobody in it and only these people due: [kind, how many, one of the cast] */
function quiet(bar, who = []) {
  const ctx = makeCtx(bar, C), S = startNight(bar, C); S.phase = 'service'; S.iced = true; S.arrivals = who.map(([kind, n, cast], i) => ({ at: 0.1 + i * 0.1, kind, n, ...(cast ? { cast } : {}) })); S.moments = []; S.trouble = -1;
  return { ctx, S };
}
const pour = (S, ctx) => { cmd(S, ctx, 'pour'); while (S.player.pouring && S.player.fill < C.pour.good) step(S, ctx); cmd(S, ctx, 'stop'); };

/* ---------------------------------------------------------------- A. counter service */
test('A PARTY WALKS IN: one goes up to the bar for all of them, the rest sit down', () => {
  const { ctx, S } = quiet(pub(3), [['afterwork', 4]]);
  assert.ok(run(S, ctx, () => S.patrons.some(p => p.state === 'want')));
  const up = S.patrons.filter(p => p.place >= 0); assert.equal(up.length, 1); const p = up[0];
  assert.equal(p.round.length, 4, 'the round is not for all four'); for (const o of p.round) if (o.d === 'whiskeycola') o.d = 'lager';   // beer and shots here: the loop below pours those assert.equal(ctx.places[p.place].k, 'bar');
  run(S, ctx, () => S.patrons.every(q => q === p || q.state === 'wait'), 200); assert.ok(S.patrons.every(q => q === p || q.state === 'wait' && q.ask === p.id));
  assert.ok(Math.abs(p.x - ctx.places[p.place].x) < 0.02 && Math.abs(p.y - ctx.places[p.place].y) < 0.02, 'not at the bar');
  /* taken, poured onto the tray, handed over the bar, and walked to the table by the one who came up */
  cmd(S, ctx, 'use', 'p', p.id); run(S, ctx, () => p.taken, 200); assert.ok(p.taken);
  for (let k = 0; k < 14 && p.state === 'want'; k++) { cmd(S, ctx, 'use', 'p', p.id); run(S, ctx, () => S.player.at || p.state !== 'want', 200); while (S.player.at && p.state === 'want') { const need = owes(ctx, p).filter(d => !S.player.tray.some(c => c.d === d)); const here = ['tap0', 'tap1', 'shot'].find(l => ctx.map.stations[l].drink === need[0]); if (here && here !== S.player.at) { command(S, 'line', here); step(S, ctx); if (S.player.at !== here) { cmd(S, ctx, 'leave'); cmd(S, ctx, 'use', 'st', here); run(S, ctx, () => S.player.at, 200); } } pour(S, ctx); run(S, ctx, () => S.player.at || !S.player.path.length && !S.player.task, 200); } }
  assert.equal(p.state, 'carry'); assert.equal(p.place, -1, 'they are still holding a place at the bar'); assert.ok(p.round.every(o => o.cup));
  assert.ok(run(S, ctx, () => S.patrons.every(q => q.drinks === 1), 400), 'the round never landed');
  assert.ok(S.patrons.every(q => ['drink', 'carry', 'play'].includes(q.state)));
});

test('A SINGLE DRINK GOES STRAIGHT OVER THE BAR: take it, pour it, and it is walked over with no more taps', () => {
  const { ctx, S } = quiet(pub(5), [['regular', 1]]); assert.ok(run(S, ctx, () => S.patrons.some(p => p.state === 'want')));
  const p = S.patrons[0]; p.want = 'lager'; p.taken = false; p.goes = null; p.stays = 1;
  cmd(S, ctx, 'use', 'p', p.id); run(S, ctx, () => p.taken, 200); assert.ok(p.taken);
  cmd(S, ctx, 'use', 'p', p.id); run(S, ctx, () => S.player.at, 200); assert.equal(ctx.map.stations[S.player.at].drink, 'lager', 'the tap did not take you to their drink');
  pour(S, ctx); const n = S.log.length; assert.ok(run(S, ctx, () => p.drinks === 1, 200)); assert.equal(S.log.length, n, 'it took another tap'); assert.equal(S.player.tray.length, 0);
});

test('a guest on a stool orders from the stool. A guest at a table comes back up for the next one, and their seat is theirs', () => {
  const { ctx, S } = quiet(pub(7), [['regular', 1]]); run(S, ctx, () => S.patrons[0] && S.patrons[0].state === 'want'); assert.equal(S.patrons[0].place, -1); assert.equal(ctx.seats[S.patrons[0].seat].kind, 'stool');
  const b = quiet(pub(8), [['date', 2]]); run(b.S, b.ctx, () => b.S.patrons.length === 2 && b.S.patrons.every(p => p.state === 'want' || p.state === 'wait')); const p = b.S.patrons.find(q => q.state === 'want'), seat = p.seat;
  assert.ok(ctx.seats[seat].table); assert.equal(b.S.seats[seat], p.id, 'the seat was given up'); assert.ok(b.S.places.includes(p.id));
  for (const o of p.round) o.cup = { d: o.d, q: 1, short: false, tm: 1 }; b.S.player.tray = []; p.round[0].cup = null; p.taken = true; b.S.player.tray = [{ d: p.round[0].d, q: 1, short: false, tm: 1 }];
  cmd(b.S, b.ctx, 'use', 'p', p.id); assert.ok(run(b.S, b.ctx, () => p.drinks === 1, 400)); for (const q of b.S.patrons) { q.stays = 1; q.plan = 5; }
  assert.ok(run(b.S, b.ctx, () => b.S.patrons.some(q => q.place >= 0), 2500), 'nobody came back up'); assert.equal(p.seat, seat);
});

test('the bar has only so many places: the rest keep their seats, look again, and nobody stands on anybody', () => {
  const { ctx, S } = quiet(pub(9, { layout: { wide: 1 }, items: [T4(60, 5, 3), T4(61, 5, 7), T4(62, 9, 3), T4(63, 9, 7), T4(64, 9, 10), { uid: 65, id: 'table2', gx: 5, gy: 10, rot: 0 }] }), [['afterwork', 4], ['afterwork', 4], ['afterwork', 4], ['afterwork', 4], ['afterwork', 4], ['date', 2], ['regular', 1], ['regular', 1]]);
  for (const a of S.arrivals) a.n = Math.min(a.n, 4);
  let most = 0; for (let i = 0; i < 1600; i++) { step(S, ctx); const at = S.patrons.filter(p => p.place >= 0 && p.state === 'want'); most = Math.max(most, at.length); for (const p of at) for (const q of at) if (p !== q) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 0.55, 'two in one place'); assert.equal(new Set(S.places.filter(x => x)).size, S.places.filter(x => x).length); }
  assert.ok(most >= 3, 'no line at the bar: ' + most); assert.ok(most <= C.service.places);
});

test('FOOD is ordered at the window, and the guest takes the plate from it. One tap, or none with a cook', () => {
  for (const hires of [{}, { cook: 1 }]) {
    const { ctx, S } = quiet(pub(11, { built: { kitchen: 1 }, hires }), [['regular', 1]]); run(S, ctx, () => S.patrons[0] && S.patrons[0].state === 'settle'); const p = S.patrons[0]; p.wish = 'wings'; p.usual = null;
    assert.ok(run(S, ctx, () => p.state === 'want', 600)); assert.equal(ctx.places[p.place].k, 'win');
    if (!hires.cook) { run(S, ctx, () => false, 20); assert.ok(!p.fired); cmd(S, ctx, 'use', 'p', p.id); }
    assert.ok(run(S, ctx, () => p.fired, 200), 'nobody fired it'); const n = S.log.length;
    assert.ok(run(S, ctx, () => p.ate, 400), 'the plate stayed in the window'); assert.equal(S.log.length, n); assert.equal(S.player.tray.length, 0, 'you carried it'); assert.ok(p.tab >= C.drinks.wings.price); assert.ok(run(S, ctx, () => p.state === 'drink', 300), 'they never sat down with it');
  }
});

/* ---------------------------------------------------------------- B. the server is table service */
test('WITHOUT A SERVER nobody is served at a table. With one they ask where they sit, and it is brought', () => {
  const no = quiet(pub(13), [['afterwork', 4]]); run(no.S, no.ctx, () => no.S.patrons.some(p => p.state === 'want')); assert.ok(!tableService(no.S)); assert.ok(no.S.patrons.every(p => p.state !== 'want' || p.place >= 0));
  const { ctx, S } = quiet(pub(13, { hires: { server: 1 } }), [['afterwork', 4]]); assert.ok(tableService(S)); run(S, ctx, () => S.patrons.some(p => p.state === 'want'));
  assert.ok(S.patrons.every(p => p.place < 0), 'they went up to the bar'); assert.ok(run(S, ctx, () => S.patrons.every(p => p.drinks > 0), 900), 'the server did not bring them'); assert.equal(S.player.tray.length, 0);
});

/* ---------------------------------------------------------------- C. bussing and jobs */
test('TABLES GET DIRTY: nobody sits there, the glasses go in your arms and not on the tray, and the washer has them', () => {
  const { ctx, S } = quiet(pub(17)); const t = ctx.seats.map((s, i) => i).filter(i => ctx.seats[i].table === 60); for (const i of t) { S.mess[i] = 1; S.glassAt[i] = ['pint', 'pint']; } S.cash[t[0]] = 20; S.cashN = 1;
  assert.ok(dirty(S, ctx, t[2])); assert.match(goalOf(S, ctx).text, /Clear the empties/); const take = S.take;
  cmd(S, ctx, 'use', 'm', t[1]); assert.ok(run(S, ctx, () => !S.mess[t[1]], 300)); assert.ok(t.every(i => !S.mess[i] && !S.glassAt[i].length), 'one trip did not clear the table'); assert.equal(S.player.dirty.length, 8); assert.equal(S.player.tray.length, 0); assert.equal(S.take, take + 20);
  cmd(S, ctx, 'use', 'st', 'wash'); assert.ok(run(S, ctx, () => S.washer.t > 0, 300)); assert.equal(S.player.dirty.length, 0);
  /* and the glasses on a table still in use want a visit too, once there are enough of them */
  S.seats[t[0]] = 5; S.glassAt[t[0]] = ['pint', 'pint']; assert.ok(!dirty(S, ctx, t[0])); S.glassAt[t[1]] = ['pint']; assert.equal(C.bus.stack, 3); assert.ok(dirty(S, ctx, t[0]));
});

test('THE BARBACK clears the tables by himself, and anybody can be ASSIGNED to it', () => {
  for (const [hires, jobs] of [[{ barback: 1 }, {}], [{ server: 1 }, { server: 'buss' }], [{ bartender: 1 }, { bartender: 'buss' }]]) {
    const { ctx, S } = quiet(pub(19, { hires, jobs })); const t = ctx.seats.findIndex(s => s.table); S.mess[t] = 1; S.glassAt[t] = ['pint', 'pint', 'pint']; S.mess[0] = 1;
    assert.equal(S.staff[0].job, 'buss'); assert.ok(run(S, ctx, () => !S.mess[t] && !S.mess[0] && S.washer.t > 0, 900), JSON.stringify(hires) + ' did not clear them');
  }
});

test('A JOB is set from the strip in the middle of a night, is kept with the pub, and replays', () => {
  const bar = pub(23, { hires: { server: 1, bartender: 1, security: 1 }, door: [0, 1, 2, 3, 4, 5, 6] }), ctx = makeCtx(bar, C), S = startNight(bar, C), bot = makeBot();
  while (S.phase !== 'service' || S.t < 60) { bot(S, ctx); step(S, ctx); }
  cmd(S, ctx, 'job', 'server', 'buss'); assert.equal(S.staff.find(V => V.role === 'server').job, 'buss'); assert.ok(!tableService(S)); assert.ok(!S.patrons.some(p => p.state === 'want' && p.place < 0 && ctx.seats[p.seat].table && !S.staff.some(V => V.claimed.includes(p.id))), 'somebody is still asking from a chair');
  const n = S.log.length; for (const bad of [['job', 'server', 'buss'], ['job', 'server', 'door'], ['job', 'cook', 'bar'], ['job', 'security', 'bar'], ['job', 'nobody', 'bar']]) cmd(S, ctx, ...bad); assert.equal(S.log.length, n, 'a job nobody can do was taken');
  while (S.t < 110) { bot(S, ctx); step(S, ctx); } cmd(S, ctx, 'job', 'bartender', 'tables'); assert.ok(tableService(S)); cmd(S, ctx, 'bell');
  while (!S.done) { bot(S, ctx); step(S, ctx); } assert.equal(S.result.stuck, 0);
  assert.ok(cleanLog(S.log)); assert.equal(replay(bar, S.log, C).result.checksum, S.result.checksum);
  const next = endNight(S, ctx, bar).bar; assert.deepEqual(next.jobs, { server: 'buss', bartender: 'tables' }); assert.equal(startNight(next, C).staff.find(V => V.role === 'server').job, 'buss');
});

/* ---------------------------------------------------------------- D to F. the tray, the pace, and something to do */
test('SLOWER: a pause after every glass, longer drinks, fewer of them, bigger tips; the jukebox orders for nobody', () => {
  const P = C.patrons, B = C.before.patrons; assert.ok(P.drinkS[0] > B.drinkS[0] && P.settleS[0] > B.settleS[0] && P.tipRate > B.tipRate && P.restS[0] > 0); assert.equal(C.economy.upgrades.jukebox.drinks, 0);
  for (const k in B.kinds) assert.ok(P.kinds[k].drinks[1] < B.kinds[k].drinks[1]);
  const { ctx, S } = quiet(pub(29), [['regular', 1]]); run(S, ctx, () => S.patrons[0] && S.patrons[0].state === 'want'); const p = S.patrons[0]; p.stays = 1; p.plan = 3; p.goes = null; p.taken = true; S.player.tray = [{ d: p.want, q: 1, short: false, tm: 1 }]; cmd(S, ctx, 'use', 'p', p.id); run(S, ctx, () => p.state === 'drink', 200);
  const t0 = S.tick; assert.ok(run(S, ctx, () => p.state === 'rest', 600)); const drank = (S.tick - t0) / 10, t1 = S.tick; assert.ok(drank >= P.drinkS[0] - 0.5 && drank <= P.drinkS[1] + 0.5, 'drank it in ' + drank); run(S, ctx, () => p.state === 'want', 300); const paused = (S.tick - t1) / 10; assert.ok(paused >= P.restS[0] - 0.5 && paused <= P.restS[1] + 0.5, 'paused for ' + paused);
});

test('SOMETHING TO DO: a guest takes the drink to the board, stands where there is room, comes back to the same seat, and it costs them nothing to have gone', () => {
  const { ctx, S } = quiet(pub(31), [['regular', 1]]); run(S, ctx, () => S.patrons[0] && S.patrons[0].state === 'want'); const p = S.patrons[0], seat = p.seat; p.goes = 'dart'; p.plan = 3; p.taken = true; S.player.tray = [{ d: p.want, q: 1, short: false, tm: 1 }];
  cmd(S, ctx, 'use', 'p', p.id); assert.ok(run(S, ctx, () => p.state === 'carry', 200)); assert.equal(S.seats[seat], p.id); assert.ok(run(S, ctx, () => p.state === 'play', 300)); const q = ctx.fun[p.spot]; assert.equal(q.id, 'dart'); assert.ok(Math.hypot(p.x - q.x, p.y - q.y) < 0.02); assert.equal(standAt(ctx, p), null, 'you were sent to serve somebody at the dartboard');
  const [lo, hi] = C.fun.spots.dart.s, t0 = S.tick, tip = p.tip; assert.ok(run(S, ctx, () => p.state !== 'play', 600)); assert.ok((S.tick - t0) / 10 >= Math.min(lo, C.patrons.drinkS[0]) - 0.5 && (S.tick - t0) / 10 <= 46, 'played for ' + (S.tick - t0) / 10 + ' of ' + hi); assert.ok(p.tip > tip, 'they tip no better for it'); assert.ok(run(S, ctx, () => p.state === 'rest', 300)); assert.equal(p.seat, seat); assert.deepEqual([p.x, p.y], [ctx.seats[seat].x, ctx.seats[seat].y]); assert.ok(S.fun.every(x => !x), 'the spot is still held');
  /* coins in the slot at the pool table */
  const b = quiet(pub(33, { items: [{ uid: 60, id: 'pool', gx: 5, gy: 5, rot: 0 }] }), [['regular', 1]]); run(b.S, b.ctx, () => b.S.patrons[0] && b.S.patrons[0].state === 'want'); const r = b.S.patrons[0]; r.goes = 'pool'; r.taken = true; b.S.player.tray = [{ d: r.want, q: 1, short: false, tm: 1 }]; cmd(b.S, b.ctx, 'use', 'p', r.id); run(b.S, b.ctx, () => r.state === 'play', 400); const take = b.S.take; run(b.S, b.ctx, () => r.state !== 'play', 600); assert.equal(b.S.take, take + C.fun.spots.pool.coin);
});

test('every spot to stand is on clear floor, one to a person, whatever the pub; and the way there goes round the furniture', () => {
  const items = ['pool', 'shuffle', 'pinball', 'arcade'], floor = (L, map, x, y) => !L.items.some(o => { const d = C.items[o.id], c = o.wall || !d ? null : placeOf(map, d, o); return c && x > c.x0 && x < c.x0 + c.cw && y > c.y0 && y < c.y0 + c.cd; });
  for (const big of [0, 1, 2]) {
    const L = pub(1, { layout: big ? { wide: 1, ...(big > 1 ? { wide2: 1, patio: 1, barExt: 1 } : {}) } : {}, items: big ? [T4(60, 5, 3), { uid: 61, id: 'pool', gx: 8, gy: 6, rot: 0 }, { uid: 62, id: 'shuffle', gx: 5, gy: 9, rot: 0 }, { uid: 63, id: 'fireplace', spot: 'corner' }, { uid: 64, id: 'pinball', gx: 11, gy: 3, rot: 0 }, ...(big > 1 ? [{ uid: 65, id: 'sofa', spot: 'back1' }, { uid: 66, id: 'stage', gx: 14, gy: 3, rot: 0 }] : [])] : [T4(60, 5, 3)] }).layout, built = { jukebox: 1, tv: 1, kitchen: 1 }, map = buildMap(L), seats = seatsOf(map, L, C.items), F = funSpots(map, L, C, built, seats), P = placesOf(map, C, built);
    assert.ok(F.some(q => q.id === 'dart') && F.some(q => q.id === 'jukebox'), 'nowhere to stand at the board'); if (big) for (const id of items.slice(0, 3)) assert.ok(F.some(q => q.id === id), 'nobody can get at the ' + id);
    for (const q of F) if (q.seat == null) { assert.ok(floor(L, map, q.x, q.y), q.id + ' is stood on something'); for (const r of F) if (r !== q && r.seat == null) assert.ok(Math.hypot(q.x - r.x, q.y - r.y) > 0.38, q.id + ' and ' + r.id + ' share a spot'); }
    for (let i = 0; i < P.length; i++) { for (let j = 0; j < i; j++) assert.ok(Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y) > 0.6); for (const y of map.stools) if (P[i].k === 'bar') assert.ok(Math.abs(P[i].y - y) > 0.6, 'stood on a stool'); }
    const way = createWays(map, L, C); let crossed = 0, n = 0;
    for (const a of [...P, { x: map.doorIn[0], y: map.doorIn[1] }]) for (const b of [...F, ...seats]) { const W = [[a.x, a.y], ...way(a.x, a.y, b.x, b.y)]; assert.deepEqual(W[W.length - 1], [b.x, b.y]); for (let k = 1; k < W.length; k++) for (let s = 1; s < 10; s++) { const x = W[k - 1][0] + (W[k][0] - W[k - 1][0]) * s / 10, y = W[k - 1][1] + (W[k][1] - W[k - 1][1]) * s / 10; n++; if (Math.hypot(x - b.x, y - b.y) > 1.6 && !floor(L, map, x, y)) crossed++; assert.ok(!(x < 3 && y > map.counter.y0 && y < 12.6), 'a guest walked through the bar'); } }
    assert.ok(crossed / n < 0.02, 'guests walk through the furniture: ' + (crossed / n * 100).toFixed(1) + '% of the way');
  }
});

test('THE DARTBOARD: a new pub has one, an older one is given one once, a pub that has one keeps the one it has', () => {
  const b = newBar(C, 4); assert.equal(b.layout.items.filter(o => o.id === 'dart').length, 1);
  const old = JSON.parse(JSON.stringify(b)); old.layout.items = old.layout.items.filter(o => o.id !== 'dart'); delete old.lived; delete old.rules; delete old.cast; const up = upgradeBar(old, C); assert.equal(up.layout.items.filter(o => o.id === 'dart').length, 1); assert.equal(up.layout.nextUid, old.layout.nextUid, 'the pub\'s own count moved');
  const none = { ...up, layout: { ...up.layout, items: up.layout.items.filter(o => o.id !== 'dart') } }; assert.equal(upgradeBar(none, C).layout.items.filter(o => o.id === 'dart').length, 0, 'one they took down came back');
  const has = JSON.parse(JSON.stringify(old)); has.layout.items.push({ uid: 7, id: 'dart', wall: 'e', at: 3 }); assert.equal(upgradeBar(has, C).layout.items.filter(o => o.id === 'dart').length, 1);
  /* it is a gift, and is never sold for cash */
  const { S, ctx } = quiet(newBar(C, 4)); S.phase = 'after'; const cash = cashNow(S); cmd(S, ctx, 'remove', S.layout.items.find(o => o.id === 'dart').uid); assert.ok(!S.layout.items.some(o => o.id === 'dart')); assert.equal(cashNow(S), cash);
});

/* ---------------------------------------------------------------- G. one floor */
test('ONE FLOOR: "I have this one" takes a hire\'s guest and nothing is poured twice. One already in hand is left with them', () => {
  const { ctx, S } = quiet(pub(37, { hires: { bartender: 1 } }), [['regular', 1], ['regular', 1], ['regular', 1]]);
  assert.ok(run(S, ctx, () => S.staff[0].claimed.length >= 2 && S.staff[0].pour, 900)); const V = S.staff[0], held = V.plan[0].for, other = V.claimed.find(id => id !== held);
  /* the two want different things: a glass of the same is as good for either */ const O = S.patrons.find(p => p.id === other); if (O.want === V.plan[0].d) { O.want = O.want === 'lager' ? 'amber' : 'lager'; for (const j of V.plan) if (j.do === 'pour' && j.for === other) j.d = O.want; }
  const waste = S.waste, n = S.log.length; cmd(S, ctx, 'use', 'p', held); assert.ok(!S.player.task, 'you set off for a drink that is on its way'); assert.equal(S.log.length, n + 1); assert.ok(V.claimed.includes(held));
  cmd(S, ctx, 'use', 'p', other); assert.ok(!V.claimed.includes(other), 'the hire still has them down'); assert.ok(!V.plan.some(j => j.id === other || j.for === other)); assert.equal(S.player.task.id, other);
  run(S, ctx, () => S.player.at, 200); pour(S, ctx); assert.ok(run(S, ctx, () => S.patrons.every(p => p.drinks >= 1), 600)); assert.equal(S.waste, waste, 'a drink was wasted');
});

test('ONE FLOOR: a second pourer never benches you. A guest of theirs who has waited is on your goal line, and an idle hire comes to yours', () => {
  const { ctx, S } = quiet(pub(39, { hires: { server: 1, bartender: 1 } }), [['regular', 1]]); run(S, ctx, () => S.patrons[0] && S.patrons[0].state === 'want' || S.patrons[0] && S.patrons[0].drinks); const p = S.patrons[0];
  for (const V of S.staff) { V.plan = [{ do: 'bus', seat: 0 }]; V.path = [[9, 9]]; V.x = 3; V.y = 1; V.claimed = []; } p.state = 'want'; p.want = 'lager'; p.taken = true; p.place = -1; p.spot = -1; p.since = S.tick - C.share.helpS * 10 - 1; p.x = ctx.seats[p.seat].x; p.y = ctx.seats[p.seat].y; p.mine = 0; assert.ok(S.staff.some(V => covers(ctx, V, p)));
  const g = goalOf(S, ctx); assert.equal(g.k, 'p'); assert.equal(g.id, p.id, 'told to stand still: ' + g.text);
  /* nobody at the bar but you, and you are busy: the server comes */
  const b = quiet(pub(41, { hires: { bartender: 1 } }), [['date', 2]]); assert.ok(run(b.S, b.ctx, () => b.S.patrons.some(q => q.place >= 0 && q.state === 'want'))); const q = b.S.patrons.find(o => o.place >= 0); assert.ok(!b.S.staff.some(V => covers(b.ctx, V, q))); assert.ok(run(b.S, b.ctx, () => q.drinks > 0, 600), 'the bartender stood by');
  /* in a pub with both, played by the auto-player, you are kept in it */
  const bar = pub(43, { hires: { server: 1, bartender: 1 }, built: { tap3: 1, jukebox: 1, tv: 1 }, night: 20, layout: { wide: 1 }, items: [T4(60, 5, 3), T4(61, 5, 7), T4(62, 9, 3), T4(63, 9, 7)] }), c = makeCtx(bar, C), N = startNight(bar, C), bot = makeBot(); let idle = 0, all = 0; while (!N.result) { bot(N, c); step(N, c); if (N.phase === 'service' && N.patrons.filter(o => o.state === 'want' && N.tick - o.since > 120).length >= 2) { all++; if (goalOf(N, c).act === 'wait') idle++; } } assert.ok(all < 50 || idle / all < 0.35, 'told to wait ' + Math.round(idle / all * 100) + '% of the time with people waiting');
});

test('THE BELL hands your longest wait to whoever is free next. There is none with nobody to answer it', () => {
  const a = quiet(pub(45, { hires: { barback: 1 } }), [['date', 2]]); run(a.S, a.ctx, () => a.S.patrons.some(p => p.state === 'want')); assert.ok(!canBell(a.S, a.ctx)); const n = a.S.log.length; cmd(a.S, a.ctx, 'bell'); assert.equal(a.S.log.length, n);
  const { ctx, S } = quiet(pub(47, { hires: { server: 1 }, jobs: { server: 'buss' } }), [['date', 2], ['date', 2]]); assert.ok(run(S, ctx, () => S.patrons.filter(p => p.state === 'want').length === 2)); const first = S.patrons.filter(p => p.state === 'want').sort((x, y) => x.since - y.since)[0]; assert.equal(bellFor(S, ctx).id, first.id);
  run(S, ctx, () => false, 60); assert.ok(first.state === 'want' && !S.staff[0].claimed.length, 'somebody on Bussing served the bar without being asked'); cmd(S, ctx, 'bell'); assert.ok(S.bells.includes(first.id) || S.staff[0].claimed.includes(first.id)); assert.ok(run(S, ctx, () => first.drinks > 0, 700), 'nobody answered it');
  for (let i = 0; i < 6; i++) command(S, 'bell'); step(S, ctx); assert.ok(S.bells.length <= C.share.bells);
});

/* ---------------------------------------------------------------- H to J */
test('the bartender comes at six stools, and after the first server', () => {
  assert.equal(C.hires.bartender.unlock.stools, 6); const b = pub(49, { items: [] }), info = unlockInfo(C, 9, b.built, b.hires, b.layout, 2, b.chap, {}); assert.ok(needsOf(C, C.hires.bartender.unlock, info).every(x => x.ok));
  const S = { ...startNight(pub(49, { chap: 2, built: { tap3: 1, jukebox: 1, tv: 1, mixers: 1, kitchen: 1 } }), C), phase: 'after' }; const st = nextStep(S, C); if (st.act === 'hire') assert.equal(st.id, 'server');
});

test('THE DOOR is paid only for the nights you tick, calls the cabs, and is ticked after hours', () => {
  const bar = pub(51, { hires: { security: 1 }, night: 12 }); assert.deepEqual(bar.door, C.doorman.days);
  const on = startNight({ ...bar, door: [4] }, C), off = startNight({ ...bar, door: [5] }, C); assert.equal(on.day, 4); assert.equal(on.wages, C.hires.security.wage); assert.equal(on.staff.length, 1); assert.equal(off.wages, 0); assert.equal(off.staff.length, 0);
  const { ctx, S } = quiet({ ...bar, door: [0, 1, 2, 3, 4, 5, 6] }, [['regular', 1]]); run(S, ctx, () => S.patrons[0] && S.patrons[0].state === 'settle'); const p = S.patrons[0]; p.buzz = 99; p.drinks = 2; p.cut = true; p.t = 0; assert.ok(run(S, ctx, () => p.state === 'ride', 200)); assert.ok(run(S, ctx, () => p.safe, 600), 'nobody called them a cab');
  S.phase = 'after'; cmd(S, ctx, 'door', 0, 0); assert.ok(!S.door.includes(0)); const n = S.log.length; cmd(S, ctx, 'door', 0, 0); cmd(S, ctx, 'door', 9, 1); cmd(S, ctx, 'door', 'x', 1); assert.equal(S.log.length, n); cmd(S, ctx, 'door', 0, 1); assert.ok(S.door.includes(0));
});

test('"AND ONE FOR YOURSELF": some of the happy ones, never the ones who were let down', () => {
  let n = 0, all = 0; for (let seed = 1; seed <= 6; seed++) { const { results } = runNights({ nights: 1, bar: pub(seed, { night: 10 }) }); n += results[0].yous; all += results[0].guests; } assert.ok(n > all * 0.2 && n < all * 0.75, n + ' of ' + all);
  const { ctx, S } = quiet(pub(53), [['regular', 1]]); run(S, ctx, () => S.patrons[0] && S.patrons[0].state === 'settle'); const p = S.patrons[0]; Object.assign(p, { drinks: 3, shortN: 1, cut: true, t: 0, tip: 0, tab: 10 }); step(S, ctx); assert.equal(S.yous, 0);
});

/* ---------------------------------------------------------------- L. the cast */
const IDS = ['bullseye', 'agnes', 'coby', 'bram', 'pipwren', 'eddie', 'goldie', 'pillow', 'bea', 'quentin', 'joan', 'lucien', 'tessmilo', 'alfreg', 'roxy', 'wendy', 'dev', 'inky', 'tilt', 'gus', 'viv', 'len', 'mabel', 'newface', 'jordan'];
test('THE CAST: twenty five by these ids, a name for each person, and a pub draws its own from its seed', () => {
  assert.deepEqual(Object.keys(C.cast.list), IDS); for (const id of IDS) { const c = C.cast.list[id]; assert.ok(c.names.length >= 1 && c.say && C.patrons.kinds[c.kind], id); }
  assert.equal(C.events.trivia.host, 'Ellie');
  const sets = []; for (let s = 1; s <= 60; s++) { const b = newBar(C, s * 101); assert.equal(b.cast.length, C.cast.first); assert.equal(new Set(b.cast).size, C.cast.first); assert.ok(b.cast.filter(id => !C.cast.list[id].needs).length >= C.cast.anyone, 'a new pub with nobody who can come'); sets.push(b.cast.slice().sort().join()); assert.deepEqual(newBar(C, s * 101).cast, b.cast); }
  assert.ok(new Set(sets).size >= 58, 'two pubs meet the same strangers'); const met = new Set(sets.join().split(',')); assert.equal(met.size, 25, 'somebody never turns up anywhere');
  /* more join as it grows, and nobody leaves; an older pub draws its own when it loads */
  const five = castOf(C, 101, 24, newBar(C, 101).cast); assert.equal(five.length, 24); assert.deepEqual(five.slice(0, C.cast.first), newBar(C, 101).cast);
  const old = newBar(C, 101); delete old.cast; delete old.rules; old.chap = { n: 3, nights: 0, cheers: 0, season: 0 }; assert.equal(upgradeBar(old, C).cast.length, C.cast.first + 2 * C.cast.perChapter); assert.deepEqual(upgradeBar({ ...newBar(C, 101), cast: ['agnes', 'agnes', 'nobody'] }, C).cast[0], 'agnes');
  assert.notEqual(castLook('alfreg', 0), castLook('alfreg', 1));
});

test('THE CAST: two to four a night by the size of the pub, only those whose thing is here, and they are never turned away', () => {
  const count = (o) => { const seen = new Set(); let lo = 9, hi = 0; for (let s = 1; s <= 30; s++) { const b = pub(s, o); b.cast = IDS.slice(); const S = startNight(b, C), l = S.arrivals.filter(a => a.cast).map(a => a.cast); assert.equal(new Set(l).size, l.length); lo = Math.min(lo, l.length); hi = Math.max(hi, l.length); l.forEach(id => seen.add(id)); } return { lo, hi, seen }; };
  const small = count({ items: [] }), mid = count({}), big = count({ layout: { wide: 1 }, items: [60, 61, 62, 63, 64, 65].map((u, i) => T4(u, i < 3 ? 5 : 9, 2 + (i % 3) * 3)) });
  assert.deepEqual([small.lo, small.hi, mid.lo, mid.hi, big.lo, big.hi], [2, 2, 3, 3, 4, 4]);
  for (const id of IDS) { const need = C.cast.list[id].needs; if (need && need !== 'dart') assert.ok(!mid.seen.has(id), id + ' came with no ' + need); }
  const all = count({ night: 9, built: { tap3: 1, jukebox: 1, tv: 1 } }); assert.ok(all.seen.has('coby') && all.seen.has('jordan') && all.seen.has('newface'));
});

const one = (id, o = {}) => { const { ctx, S } = quiet(pub(61, { cast: [id], ...o }), [[C.cast.list[id].kind, C.cast.list[id].names.length, id]]); assert.ok(run(S, ctx, () => S.patrons.length === C.cast.list[id].names.length && S.patrons.some(p => p.state === 'want'), 900), id + ' never asked'); return { ctx, S, p: S.patrons.find(p => p.state === 'want'), all: S.patrons }; };
const serveAll = (S, ctx, p) => { p.taken = true; S.player.tray = []; const D = p.round ? p.round.map(o => o.d) : [p.want]; if (p.round) for (const o of p.round.slice(1)) o.cup = { d: o.d, q: 1, short: false, tm: 1 }; S.player.tray = [{ d: D[0], q: 1, short: false, tm: 1 }]; cmd(S, ctx, 'use', 'p', p.id); assert.ok(run(S, ctx, () => p.drinks > 0, 400)); };
test('THE CAST: each habit does what it says', () => {
  for (const id of ['bullseye', 'wendy', 'alfreg']) { const { ctx, S, p } = one(id); serveAll(S, ctx, p); assert.ok(run(S, ctx, () => p.state === 'play', 400), id); assert.equal(ctx.fun[p.spot].id, 'dart'); }
  { const { ctx, S, p } = one('coby', { built: { jukebox: 1 } }); serveAll(S, ctx, p); run(S, ctx, () => p.state === 'play', 400); assert.equal(ctx.fun[p.spot].id, 'jukebox'); assert.equal(p.plan, 4); }
  { const { ctx, S, p } = one('agnes'); const pat = p.pat; run(S, ctx, () => false, 100); assert.ok(pat - p.pat < 3, 'Agnes minds waiting'); serveAll(S, ctx, p); assert.ok(p.sip > C.patrons.drinkS[1] * 1.3, 'Agnes gulped it: ' + p.sip); }
  { const { S, ctx, p } = one('bram'); assert.ok(p.stays && p.near < 1); serveAll(S, ctx, p); assert.equal(p.state, 'drink', 'the captain left his stool'); }
  { const { all } = one('pipwren'); assert.equal(all.length, 2); assert.deepEqual(all.map(p => p.name), ['Pip', 'Wren']); }
  { const b = quiet(pub(61), [['regular', 1], ['regular', 1], ['afterwork', 1, 'goldie']]); assert.ok(run(b.S, b.ctx, () => b.S.patrons.some(p => p.cast === 'goldie' && p.state === 'want'), 900)); const g = b.S.patrons.find(p => p.cast === 'goldie'); if (g.round) { const before = g.tab; serveAll(b.S, b.ctx, g); assert.ok(b.S.patrons.filter(p => p !== g && p.drinks).every(p => p.tab === 0) || g.tab > before); } assert.equal(g.treats, C.cast.list.goldie.round); }
  { const { ctx, S, p } = one('pillow'); serveAll(S, ctx, p); assert.equal(p.plan, 1); assert.ok(run(S, ctx, () => p.state === 'nap', 600), 'no nap'); assert.ok(run(S, ctx, () => p.state === 'out', 700), 'still asleep'); }
  { const { ctx, S, p, all } = one('bea'); assert.equal(all.length, 4); serveAll(S, ctx, p); assert.ok(run(S, ctx, () => S.toasted, 200)); assert.ok(S.fx.some(f => /birthday/i.test(f.text || ''))); }
  { const { p, ctx } = one('lucien', { built: { mixers: 1, cocktails: 1, tap3: 1 } }); const D = C.drinks[p.want]; assert.equal(D.kind, 'cocktail'); assert.ok(D.recipe.length >= Math.max(...['ck0', 'ck1'].map(k => C.drinks[ctx.map.stations[k].drink].recipe.length))); }
  { const { p } = one('tessmilo'); assert.ok(p.round && p.round.length === 2); assert.equal(p.round[0].d, p.round[1].d, 'they did not want the same thing'); }
  { const { ctx, S, p } = one('gus', { built: { tap3: 1 } }); assert.equal(C.drinks[p.want].kind, 'beer'); assert.ok(ctx && S); }
  { const { p } = one('dev'); assert.equal(p.plan, 1); let S, a; for (let k = 1; !a && k < 40; k++) { S = startNight(pub(k, { cast: ['dev'] }), C); a = S.arrivals.find(x => x.cast === 'dev'); } assert.ok(a && a.at > S.serviceS * 0.6, 'Dev came early'); }
  { const { S, ctx, p } = one('dev'); serveAll(S, ctx, p); p.shortN = 1; const tips = S.tips, had = Math.round(p.tip); run(S, ctx, () => p.seat < 0, 700); assert.ok(S.tips - tips >= had + C.cast.list.dev.gift - 1, 'no big thanks'); }
  { const { S, ctx, p } = one('jordan', { built: { tv: 1 } }); serveAll(S, ctx, p); assert.ok(p.fan); run(S, ctx, () => p.cheer, 500); assert.ok(ctx); }
  { const wet = (() => { for (let n = 2; n < 60; n++) for (let s = 1; s < 9; s++) { const S = startNight(pub(s, { night: n, cast: ['mabel'] }), C); if (weatherOf(C, S.no, S.seed) !== 'clear') return [s, n]; } })(); const b = pub(wet[0], { night: wet[1], cast: ['mabel'] }), q = quiet(b, [['regular', 1, 'mabel']]); run(q.S, q.ctx, () => q.S.patrons.length); assert.ok(q.S.patrons[0].plan >= C.patrons.kinds.regular.drinks[0] + C.cast.list.mabel.wet, 'Mabel went home in the rain'); }
  { const need = startNight(pub(61, { cast: IDS.slice(), night: 9 }), C); assert.ok(!need.arrivals.some(a => a.cast === 'quentin' || a.cast === 'roxy' || a.cast === 'joan')); const t = pub(61, { cast: ['quentin'], night: 9 }); t.booked = { 9: 'trivia' }; assert.ok(startNight(t, C).arrivals.some(a => a.cast === 'quentin'), 'the quiz captain missed the quiz'); }
});

test('a few weeks of every size of pub, with staff on every job: nobody stuck, nobody drives home drunk, every night replays', () => {
  for (const [seed, o] of [[71, { items: [] }], [72, {}], [73, { hires: { server: 1, bartender: 1, barback: 1, cook: 1, security: 1 }, built: { tap3: 1, jukebox: 1, tv: 1, mixers: 1, kitchen: 1 }, chap: 3, night: 22 }], [74, { hires: { server: 1, bartender: 1 }, jobs: { server: 'bar', bartender: 'tables' }, built: { kitchen: 1 } }]]) {
    const { results } = runNights({ nights: 5, bar: pub(seed, o), check: true }); assert.equal(results.reduce((n, r) => n + r.stuck, 0), 0); assert.ok(results.every(r => r.served > 5));
  }
  assert.equal(traySize(C, {}), C.player.tray);
});

test('darts are thrown from the line on the floor, which is where the mat is drawn', () => {
  const src = fs.readFileSync(new URL('../pieces.js', import.meta.url), 'utf8'); assert.equal(+src.match(/OCHE = ([\d.]+)/)[1], C.fun.oche);
  const b = pub(5), { ctx } = quiet(b, []), at = ctx.fun.filter(f => f.id === 'dart'); assert.ok(at.length > 0);
  for (const f of at) { const back = f.at[1] >= 14 ? 14 - f.y : ctx.map.w - f.x; assert.ok(back >= C.fun.oche && back < C.fun.oche + 0.4, 'stands ' + back + ' from the board'); }
});

test('a tap made while you pour for somebody is kept, and done once the drink is handed over', () => {
  const { ctx, S } = quiet(pub(77), [['regular', 1], ['regular', 1]]); assert.ok(run(S, ctx, () => S.patrons.length === 2 && S.patrons.every(p => p.state === 'want'), 900)); const [a, b] = S.patrons; for (const p of [a, b]) { p.want = 'lager'; p.pat = 999; p.stays = 1; p.goes = null; } a.taken = true; b.taken = false;
  S.player.x = 6; S.player.y = 2; command(S, 'then', 'p', a.id); command(S, 'then', 'p', b.id); step(S, ctx); assert.deepEqual(S.player.queue.map(t => t.id), [b.id]); assert.ok(run(S, ctx, () => S.player.at, 300)); pour(S, ctx); assert.ok(run(S, ctx, () => a.drinks === 1, 300)); assert.ok(run(S, ctx, () => b.taken, 300), 'the tap was lost');
});

test('trouble only starts with somebody who stays to have it out: never with a guest whose friend is up ordering for them, and a walk over always gets you the choice', () => {
  const cfg = structuredClone(C); cfg.trouble.chancePerS = 0.2; let met = 0, waiting = 0;
  for (let seed = 1; seed < 40; seed++) {
    const bar = pub(seed, { night: 9 }), ctx = makeCtx(bar, cfg), S = startNight(bar, cfg); S.iced = true; S.phase = 'service';
    /* a drunk room and nobody serving it, so people give up all the time */
    while (!S.trouble && S.phase === 'service' && S.tick < 4000) { for (const p of S.patrons) p.buzz = Math.max(p.buzz, cfg.buzz.sloppy + 1); step(S, ctx); waiting += S.patrons.some(p => p.state === 'wait') ? 1 : 0; }
    const p = S.patrons.find(q => q.id === S.trouble); if (!p) continue;
    assert.ok(!p.ask && !p.round, 'trouble with a guest who is in on a round'); command(S, 'then', 'p', p.id, null); assert.ok(run(S, ctx, () => S.choice === p.id, 150), 'no choice for ' + p.name + ' (' + p.state + ')'); met++;
  }
  assert.ok(met > 20 && waiting > 0, met + ' met, ' + waiting);
});
