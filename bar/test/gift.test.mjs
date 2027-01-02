/* Run The Pub: the daily gift. The rules (bar/CLAUDE.md, "A gift a day"):
 *   - one a day, by the server's date; a second the same day changes nothing
 *   - a missed day costs nothing
 *   - the last day of the round brings a happy hour on the house and a piece to wear
 *   - what is in it follows the chapter of the pub the SERVER has
 *   - a forged gift is taken out of a night and the rest of the night counts
 *   - a night filed after a gift is the same bar on the page and on the server
 *   - a database without 202 changes nothing */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../config.js';
import { newBar, startNight, step, endNight, makeCtx, command, upgradeBar, cashNow, priceOf, happyNow, giftOf, giftPiece, ownsWear, replay, resume } from '../sim.js';
import { makeBot } from '../bot.js';
import { createStore } from '../store.js';
import { handle, honest } from '../../functions/_bar/api.js';
import { memoryDb, supabaseDb } from '../../functions/_bar/db-supabase.js';

const U = 'user-g', G = CONFIG.gift, W = CONFIG.wardrobe;
const call = (db, method, sub, body, query = {}, uid = U) => handle({ method, sub, body, query, uid }, db);
const plain = (b) => JSON.parse(JSON.stringify(b));
const open = (db, seed, slot) => call(db, 'POST', 'gift', { seed, ...(slot ? { slot } : {}) });
const missing = async () => { throw Object.assign(new Error('db 404'), { status: 404 }); };
function memStorage() { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; }
const net = (db, down) => async (url, o = {}) => {
  if (down && down()) throw new Error('offline');
  const u = new URL(url, 'http://x'), r = await handle({ method: o.method || 'GET', sub: u.pathname.replace('/api/bar/', ''), query: Object.fromEntries(u.searchParams), body: o.body ? JSON.parse(o.body) : null, uid: U }, db);
  return { status: r.status, json: async () => plain(r.json) };
};
const storeFor = (db, o = {}) => createStore({ cfg: CONFIG, storage: o.ls || memStorage(), fetchFn: net(db, o.down), auth: () => ({ token: 't', userId: U }), randomSeed: () => o.seed || 700, slot: o.slot || 1 });
/* what main.js does with what the pub is owed */
const bank = (st, S, ctx) => { const owed = st.owed(S.gift.n, S.layout.owned); for (const c of owed) command(S, ...c); if (owed.length) step(S, ctx); return owed; };
const send = (S, ctx, ...c) => { command(S, ...c); step(S, ctx); };
function begin(bar) { return { ctx: makeCtx(bar, CONFIG), S: startNight(bar, CONFIG) }; }
/* the night to its card, then after hours, and out */
function playOn(S, ctx, bar, { mid, after } = {}) {
  const bot = makeBot();
  while (S.phase !== 'closed' && S.tick < 40000) { if (mid && S.phase === 'service' && S.t > 20) { mid(); mid = null; } bot(S, ctx); step(S, ctx); }
  send(S, ctx, 'lockup'); if (after) after(S, ctx);
  if (S.card && S.picked === null) send(S, ctx, 'pick', 0);
  send(S, ctx, 'end'); assert.ok(S.done, 'the night did not end');
  return endNight(S, ctx, bar);
}
const file = (db, no, end, log) => call(db, 'POST', 'night', { no, v: CONFIG.version, checksum: end.result.checksum, log });

test('the numbers: cash rises with the chapter, one amount a chapter, and every piece is real, a gift and in the list once', () => {
  assert.equal(G.cash.length, CONFIG.chapters.length); assert.equal(G.cash[0], 20); assert.equal(G.cash[4], 100); assert.equal(G.days, 7);
  for (let i = 1; i < G.cash.length; i++) assert.ok(G.cash[i] > G.cash[i - 1]);
  assert.ok(Math.max(...G.cash) * G.fullMul <= G.most);
  assert.equal(new Set(G.pieces).size, G.pieces.length); assert.ok(G.pieces.length >= 26);
  for (const p of G.pieces) { assert.ok(giftPiece(CONFIG, p), p + ' is not a gift piece'); assert.ok(p.length <= 40); }
  const marked = W.order.flatMap(part => Object.keys(W[part]).filter(id => W[part][id].gift).map(id => part + ':' + id));
  assert.deepEqual(marked.sort(), G.pieces.slice().sort(), 'a piece marked as a gift is not in the list, so nobody can ever get it');
  assert.equal(giftPiece(CONFIG, 'shirt:flannel'), null); assert.equal(giftPiece(CONFIG, 'names:shirt'), null); assert.equal(giftPiece(CONFIG, 'shirt:nope'), null);
  const sql = fs.readFileSync(new URL('../../supabase/202_bar_gift.sql', import.meta.url), 'utf8');
  assert.ok(sql.includes("'" + G.zone + "'") && !/time zone 'UTC'/.test(sql), 'the day turns somewhere else in the database');
  assert.ok(sql.includes('cash between 0 and ' + G.most), 'the database holds another limit');
});

test('what is in one: the chapter sets the cash, the last day adds a happy hour and the first piece you do not have, and past the list it is more cash', () => {
  assert.deepEqual(giftOf(CONFIG, 1, 1, []), { n: 1, day: 1, cash: 20, happy: 0, item: null });
  assert.equal(giftOf(CONFIG, 3, 2, []).cash, G.cash[2]); assert.equal(giftOf(CONFIG, 99, 2, []).cash, G.cash[4]);
  assert.deepEqual(giftOf(CONFIG, 2, 7, []), { n: 7, day: 7, cash: 40, happy: 1, item: G.pieces[0] });
  assert.equal(giftOf(CONFIG, 2, 14, [G.pieces[0]]).item, G.pieces[1]); assert.equal(giftOf(CONFIG, 2, 8, []).day, 1);
  const end = giftOf(CONFIG, 5, 7 * (G.pieces.length + 1), G.pieces);
  assert.deepEqual([end.item, end.cash, end.happy], [null, G.cash[4] * G.fullMul, 1]);
});

test('one a day by the server\'s date: a second changes nothing, a missed day costs nothing, and every seventh is the big one', async () => {
  const db = memoryDb(); await call(db, 'GET', 'state', null, { seed: '700' });
  const s0 = (await call(db, 'GET', 'state', null)).json.gift;
  assert.deepEqual([s0.n, s0.ready, s0.pays.length], [0, true, 0]);
  const a = await open(db, 700); assert.equal(a.json.claimed, true); assert.deepEqual(a.json.gift.pays, [{ n: 1, cash: 20, happy: 0, item: null }]); assert.equal(a.json.gift.ready, false);
  const w = db.writes, b = await open(db, 700);
  assert.equal(b.status, 200); assert.equal(b.json.claimed, false); assert.equal(b.json.gift.n, 1); assert.equal(db.writes, w, 'a second one the same day wrote something');
  db.day += 30;
  assert.equal((await open(db, 700)).json.gift.n, 2, 'a month away did not leave the count where it was');
  for (let i = 3; i <= 14; i++) { db.day++; await open(db, 700); }
  const pays = (await call(db, 'GET', 'state', null)).json.gift.pays;
  assert.deepEqual(pays.filter(p => p.happy).map(p => [p.n, p.item]), [[7, G.pieces[0]], [14, G.pieces[1]]]);
  /* two at once are one */
  db.day++; const two = await Promise.all([open(db, 700), open(db, 700)]);
  assert.equal(two.filter(r => r.json.claimed).length, 1);
  /* no date, no number and no amount in the request is ever read */
  db.day++; const c = await call(db, 'POST', 'gift', { seed: 700, n: 99, cash: 900, day: 5, item: G.pieces[9] });
  assert.deepEqual(c.json.gift.pays.at(-1), { n: 16, cash: 20, happy: 0, item: null });
  assert.equal((await call(db, 'POST', 'gift', { seed: 700 }, {}, null)).status, 401);
  assert.equal((await open(db, 701)).status, 409, 'a gift went to a pub that is not this one');
});

test('the amount follows the chapter of the pub the server has; one count for the account, whichever pub is open', async () => {
  const db = memoryDb(); await call(db, 'GET', 'state', null, { seed: '700' }); await call(db, 'GET', 'state', null, { seed: '800', slot: '2' });
  db.bars.get(U).bar.chap.n = 4;
  assert.equal((await open(db, 700)).json.gift.pays[0].cash, G.cash[3]);
  assert.equal((await open(db, 800, 2)).json.claimed, false, 'a second pub got a second gift the same day');
  db.day++; const r = await open(db, 800, 2);
  assert.deepEqual(r.json.gift.pays.map(p => [p.n, p.cash]), [[2, G.cash[0]]]);
  assert.deepEqual((await call(db, 'GET', 'state', null)).json.gift.pays.map(p => p.n), [1], 'the other pub\'s gift is owed here too');
});

test('a night filed after a gift is the same bar on both sides, opened before the sign or in the thick of it, and the gift is paid once', async () => {
  const db = memoryDb(), st = storeFor(db); await st.sync();
  for (let i = 0; i < 6; i++) { await open(db, 700); db.day++; }
  await st.sync(); assert.equal(st.gift().ready, true);
  let bar = st.bar(), { S, ctx } = begin(bar);
  assert.equal(bank(st, S, ctx).length, 6); assert.equal(cashNow(S), 120);
  assert.deepEqual(bank(st, S, ctx), [], 'a gift was put in twice');
  const p = st.openGift(), p2 = st.openGift(); assert.equal(await p, 'opened'); assert.equal(await p2, 'opened');
  assert.equal(await st.openGift(), 'already');
  let end = playOn(S, ctx, bar, { mid: () => { bank(st, S, ctx); assert.equal(S.layout.me.shirt, 'argyle', 'the piece is not on you at once'); },
    after: () => { send(S, ctx, 'promo', 'treat', 1); send(S, ctx, 'wear', 'shirt', 'black'); send(S, ctx, 'wear', 'shirt', 'argyle'); } });
  assert.equal(S.layout.me.shirt, 'argyle'); assert.equal(end.bar.gift.n, 7); assert.equal(end.bar.gift.happy, 0); assert.equal(end.bar.promo.treat, 1);
  assert.equal(await st.finish(end.bar, end.result, S.log.slice()), 'saved');
  assert.deepEqual(plain(db.bars.get(U).bar), plain(end.bar), 'the server has another bar');
  assert.equal(db.nights.at(-1).match, true);
  await st.sync(); bar = st.bar(); ({ S, ctx } = begin(bar));
  assert.deepEqual(bank(st, S, ctx), [], 'a banked gift was paid again');
  /* the night with the happy hour on the house files the same too, and uses it up */
  end = playOn(S, ctx, bar); assert.equal(end.bar.promo.treat, 0);
  await st.finish(end.bar, end.result, S.log.slice());
  assert.deepEqual(plain(db.bars.get(U).bar), plain(end.bar));
});

test('a gift that never reached a filed night is owed again: a refresh with no signal, a night started over, another phone', async () => {
  const db = memoryDb(), ls = memStorage(); let down = false;
  const st = storeFor(db, { ls, down: () => down }); await st.sync(); assert.equal(await st.openGift(), 'opened');
  down = true;
  const again = storeFor(db, { ls, down: () => down }); assert.equal(await again.sync(), 'offline');
  assert.equal(again.gift(), null, 'a gift is offered with no word from the server');
  const { S, ctx } = begin(again.bar()); bank(again, S, ctx); assert.equal(cashNow(S), 20);
  /* kept part way: it is in the log, and is not put in a second time */
  const r = resume(again.bar(), S.log, S.tick, CONFIG); assert.equal(cashNow(r.S), 20); assert.deepEqual(again.owed(r.S.gift.n, r.S.layout.owned), []);
  down = false;
  const phone = storeFor(db, { seed: 5 }); await phone.sync(); assert.equal(phone.bar().seed, 700);
  const n2 = begin(phone.bar()); bank(phone, n2.S, n2.ctx); assert.equal(cashNow(n2.S), 20);
  /* the answer was lost on the way: asking again says it is opened, and what it brought is there */
  db.day++; const lossy = storeFor(db, { ls: memStorage(), seed: 5 }); await lossy.sync(); await open(db, 700);
  assert.equal(await lossy.openGift(), 'already'); assert.equal(lossy.owed(0, []).length, 2);
});

test('a forged gift is taken out, and the rest of the night still counts', async () => {
  const forged = [['gift', 1, 1000, 1, null], ['gift', 1, 21, 0, null], ['gift', 2, 20, 0, null], ['gift', 5, 100, 1, G.pieces[3]], ['gift', 0, 0, 0, G.pieces[2]]];
  for (const f of forged) {
    const db = memoryDb(); await call(db, 'GET', 'state', null, { seed: '700' }); await open(db, 700);
    const bar = newBar(CONFIG, 700), a = begin(bar), b = begin(bar);
    send(a.S, a.ctx, ...f); step(b.S, b.ctx);
    assert.ok(a.S.log.some(c => c[1] === 'gift'), 'the page itself takes it: the server is the guard');
    const cheat = playOn(a.S, a.ctx, bar), fair = playOn(b.S, b.ctx, bar);
    const r = await file(db, 1, cheat, a.S.log);
    assert.equal(r.status, 200, 'a played night was refused for a forged gift'); assert.equal(r.json.match, true);
    assert.equal(r.json.bar.cash, fair.bar.cash); assert.deepEqual(r.json.bar.gift, { n: 0, happy: 0 }); assert.ok(!r.json.bar.layout.owned.includes('me:' + f[4]));
    assert.deepEqual(r.json.bar.layout.me, bar.layout.me);
  }
  /* the sim's own limits */
  const { S, ctx } = begin(newBar(CONFIG, 1));
  for (const c of [['gift', 1, 5000, 0, null], ['gift', -1, 5, 0, null], ['gift', 1.5, 5, 0, null], ['gift', 1, 5, 2, null], ['gift', 1, 5, 0, 'shirt:flannel'], ['gift', 0, 50, 0, null], ['gift', 0, 0, 1, G.pieces[0]], ['gift', 1, '5', 0, null], ['gift']]) send(S, ctx, ...c);
  assert.deepEqual(S.log, [[0, 'rules', CONFIG.rules]]); assert.equal(cashNow(S), 0);
  assert.deepEqual(honest([[1, 'use', 'st', 'ice'], [2, 'gift', 1, 20, 0, null]], null), [[1, 'use', 'st', 'ice']]);
});

test('when the record cannot be read a night with a gift waits on the device; it is not refused and not stripped', async () => {
  const db = memoryDb(), st = storeFor(db); await st.sync(); await st.openGift();
  const { S, ctx } = begin(st.bar()); bank(st, S, ctx); const end = playOn(S, ctx, st.bar()), real = db.gift;
  db.gift = async () => { throw Object.assign(new Error('db 500'), { status: 500 }); };
  assert.equal(await st.finish(end.bar, end.result, S.log.slice()), 'offline'); assert.equal(st.pending(), 1);
  db.gift = real; await st.sync(); assert.equal(st.pending(), 0);
  assert.deepEqual(plain(db.bars.get(U).bar), plain(end.bar));
});

test('a piece is yours in every pub, is never sold, and a new pub is not paid the old one\'s cash again', async () => {
  const db = memoryDb(), st = storeFor(db); await st.sync();
  for (let i = 0; i < 7; i++) { await open(db, 700); db.day++; }
  const two = storeFor(db, { slot: 2, seed: 810 }); await two.sync();
  const n = begin(two.bar()); assert.deepEqual(bank(two, n.S, n.ctx), [['gift', 0, 0, 0, G.pieces[0]]]);
  assert.ok(ownsWear(n.S, CONFIG, 'shirt', 'argyle')); assert.equal(n.S.layout.me.shirt, 'white', 'an older piece put itself on'); assert.equal(cashNow(n.S), 0);
  const end = playOn(n.S, n.ctx, two.bar()); await two.finish(end.bar, end.result, n.S.log.slice());
  assert.deepEqual(plain(db.bars.get(U + '#2').bar), plain(end.bar));
  /* start over, from the very same seed */
  const z = await call(db, 'POST', 'reset', { seed: 700 }); assert.equal(z.json.bar.cash, 0);
  assert.deepEqual((await call(db, 'GET', 'state', null)).json.gift.pays, []);
  await call(db, 'POST', 'drop', {}); assert.deepEqual((await call(db, 'GET', 'state', null, { seed: '700' })).json.gift.pays, []);
  /* rich, and still not for sale */
  const rich = newBar(CONFIG, 3); rich.cash = 90000; const r = begin(rich);
  for (const p of G.pieces) { send(r.S, r.ctx, 'wear', ...p.split(':')); assert.notEqual(r.S.layout.me[p.split(':')[0]], p.split(':')[1], p + ' was worn without being given'); }
  assert.equal(cashNow(r.S), 90000);
});

test('a device\'s bar moved into an account keeps only the gifts the account was given', async () => {
  const made = () => { const b = newBar(CONFIG, 44); b.night = 5; b.cash = 100; b.gift = { n: 700, happy: 50 }; b.promo.treat = 1; b.layout.owned = ['me:shirt:argyle', 'me:shoes:cherry', 'me:shirt:flannel']; b.layout.me = { ...b.layout.me, shirt: 'argyle', shoes: 'cherry' }; return b; };
  let db = memoryDb(); await call(db, 'GET', 'state', null, { seed: '9' });
  let b = (await call(db, 'POST', 'claim', { bar: made() })).json.bar;
  assert.deepEqual([b.gift, b.promo.treat, b.layout.owned, b.layout.me.shirt, b.layout.me.shoes], [{ n: 0, happy: 0 }, 0, ['me:shirt:flannel'], 'white', 'trainers']);
  db = memoryDb(); await call(db, 'GET', 'state', null, { seed: '9' }); for (let i = 0; i < 7; i++) { await open(db, 9); db.day++; }
  b = (await call(db, 'POST', 'replace', { bar: made() })).json.bar;
  assert.deepEqual([b.gift, b.layout.owned, b.layout.me.shirt, b.layout.me.shoes], [{ n: 7, happy: 1 }, ['me:shirt:argyle', 'me:shirt:flannel'], 'argyle', 'trainers']);
});

test('the happy hour on the house: one night, the crowd comes, full price, handed back if you change your mind', () => {
  const bar = newBar(CONFIG, 60); bar.night = 8; bar.gift = { n: 7, happy: 1 }; bar.chap.n = 2;
  const a = begin(bar); const end = playOn(a.S, a.ctx, bar, { after: (S, ctx) => {
    send(S, ctx, 'promo', 'treat', 1); assert.deepEqual([S.gift.happy, S.promo.treat], [0, 1]);
    send(S, ctx, 'promo', 'treat', 1); assert.equal(S.gift.happy, 0, 'two were spent, or one was made');
    send(S, ctx, 'promo', 'treat', 0); assert.deepEqual([S.gift.happy, S.promo.treat], [1, 0]);
    send(S, ctx, 'promo', 'treat', 1); } });
  let off = { ...end.bar, promo: { happy: 0 } }; const heads = (b) => startNight(b, CONFIG).arrivals.reduce((n, x) => n + x.n, 0), own = { ...end.bar, promo: { happy: 1 } };
  assert.equal(heads(end.bar), heads(own)); assert.ok(heads(end.bar) > heads(off), 'nobody came for it');
  const at = (b) => { const S = startNight(b, CONFIG); S.phase = 'service'; S.t = 1; assert.equal(happyNow(S, CONFIG), !!(b.promo.happy || b.promo.treat)); return priceOf(S, CONFIG, 'lager'); };
  assert.equal(at(end.bar), at(off), 'the drinks were cheaper on the house'); assert.ok(at(own) < at(off));
  const b2 = begin(end.bar), e2 = playOn(b2.S, b2.ctx, end.bar); assert.equal(e2.bar.promo.treat, 0, 'it ran a second night');
  assert.equal(replay(end.bar, b2.S.log, CONFIG).result.checksum, e2.result.checksum);
  /* none held, none used */
  const c = begin(off = { ...off, gift: { n: 0, happy: 0 } }); playOn(c.S, c.ctx, off, { after: (S, ctx) => { send(S, ctx, 'promo', 'treat', 1); assert.ok(!S.promo.treat); } });
});

test('a database without 202 changes nothing: the pub loads, no gift is offered, nights file, start over works', async () => {
  for (const kind of ['none', '404', '500']) {
    const db = memoryDb();
    if (kind === 'none') { delete db.gift; delete db.giftClaim; } else if (kind === '404') db.gift = db.giftClaim = missing; else db.gift = async () => { throw new Error('db 500'); };
    const s = await call(db, 'GET', 'state', null, { seed: '700' }); assert.equal(s.status, 200, kind); assert.ok(!('gift' in s.json));
    assert.deepEqual((await call(db, 'GET', 'gift', null, {}, null)).json, { on: false });
    const st = storeFor(db); await st.sync(); assert.equal(st.gift(), null); assert.deepEqual(st.owed(0, []), []); assert.equal(await st.openGift(), kind === '500' ? 'offline' : 'moved');
    const { S, ctx } = begin(st.bar()), end = playOn(S, ctx, st.bar()); assert.equal(await st.finish(end.bar, end.result, S.log.slice()), 'saved'); assert.deepEqual(plain(db.bars.get(U).bar), plain(end.bar));
    if (kind !== '500') { assert.equal((await call(db, 'POST', 'reset', { seed: 3 })).status, 200); const dev = newBar(CONFIG, 4); dev.night = 3; assert.equal((await call(db, 'POST', 'claim', { bar: dev })).status, 200); }
  }
  const on = await call(memoryDb(), 'GET', 'gift', null, {}, null); assert.deepEqual([on.json, on.cache], [{ on: true }, 3600]);
  /* the real client says 404 apart from any other failure */
  const real = supabaseDb({ SUPABASE_URL: 'http://db', SUPABASE_SERVICE_ROLE: 'k' }, async () => ({ ok: false, status: 404 }));
  await assert.rejects(real.gift(U, 1), e => e.status === 404);
});

test('an older bar has no gifts and still loads; a broken field is mended; a guest is owed nothing', () => {
  const old = newBar(CONFIG, 2); delete old.gift; assert.deepEqual(upgradeBar(old, CONFIG).gift, { n: 0, happy: 0 });
  assert.deepEqual(upgradeBar({ ...old, gift: { n: 'x', happy: -4 } }, CONFIG).gift, { n: 0, happy: 0 });
  const st = createStore({ cfg: CONFIG, storage: memStorage(), auth: () => null, randomSeed: () => 1 }); assert.equal(st.gift(), null); assert.deepEqual(st.owed(0, []), []);
});

test('the sim knows no date, and the page never opens the gifts or claims one by itself', () => {
  const src = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  assert.ok(!/Date\b|new Date|performance\./.test(src('sim.js').replace(/\/\*[\s\S]*?\*\//g, '')));
  const main = src('main.js');
  assert.equal([...main.matchAll(/\bopenGift\(\)/g)].length, 3, 'openGift is called from somewhere new');   // its own name, the store's, and the button
  assert.ok(/dataset\.gift === 'open'\) openGift\(\)/.test(main)); assert.ok(!/homeTab = 'gift'/.test(main));
});
