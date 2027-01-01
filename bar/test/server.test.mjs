/* Run The Pub: server saves. The route's logic (functions/_bar/api.js) against the in-memory database, and
 * the page's store talking to it through a stand-in fetch. The rules:
 *   - every command the page or the bot can send is one the server's replay accepts (another game lost a
 *     day to a command its replay list did not know, 2026-12-01)
 *   - a filed night gives the server the same bar the page has
 *   - a played night is never dropped: refused, it stays on the device and is sent again
 *   - a night left open after hours for a long time still files
 *   - an older page's night still files, under today's rules */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../config.js';
import { newBar, startNight, step, endNight, makeCtx, command, upgradeBar, resume, midSum } from '../sim.js';
import { makeBot } from '../bot.js';
import { createStore, KEY, OLD_KEY, BACKUP_KEY } from '../store.js';
import { handle, cleanLog, verifyAccount } from '../../functions/_bar/api.js';
import { memoryDb } from '../../functions/_bar/db-supabase.js';

const U = 'user-a';
/* play one night with the bot on the device, with whatever extra commands `after` sends after hours */
function playNight(bar, after) {
  const ctx = makeCtx(bar, CONFIG), S = startNight(bar, CONFIG), bot = makeBot();
  while (S.phase !== 'closed' && S.tick < 40000) { bot(S, ctx); step(S, ctx); }
  command(S, 'lockup'); step(S, ctx);
  if (after) after(S, ctx);
  if (S.card && S.picked === null) { command(S, 'pick', 0); step(S, ctx); }
  command(S, 'end'); step(S, ctx);
  assert.ok(S.done, 'the night did not end');
  const end = endNight(S, ctx, bar);
  return { S, end, log: S.log.slice() };
}
const call = (db, method, sub, body, query = {}, uid = U) => handle({ method, sub, body, query, uid }, db);
const strip = (b) => JSON.parse(JSON.stringify(b));

test('every command the page or the bot sends is one the sim, and so the server, knows', () => {
  const src = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  const sim = src('sim.js'), cases = new Set([...sim.matchAll(/case '([a-z]+)'/g)].map(m => m[1]));
  const sent = new Set();
  for (const f of ['main.js', 'play.js', 'bot.js', 'staff.js', 'menu.js', 'labpage.js', 'recipes.js', 'maker.js', 'choice.js', 'crewpage.js', 'careers.js']) { let n = 0; for (const m of src(f).matchAll(/(?:command\((?:lent\.|hub\.)?S(?:\(\))?,|\bsend\()\s*'([a-z]+)'/g)) { sent.add(m[1]); n++; } assert.ok(n > 0, f + ' sends nothing: does this still read how it sends?'); }
  assert.ok(sent.size > 35, 'found too few commands: ' + [...sent].join(','));
  const missing = [...sent].filter(c => !cases.has(c));
  assert.deepEqual(missing, [], 'commands the page sends that the replay would refuse: ' + missing.join(', '));
});

test('a filed night gives the server the bar the page has', async () => {
  const db = memoryDb(), seed = 501;
  const r0 = await call(db, 'GET', 'state', null, { seed: String(seed) });
  assert.equal(r0.status, 200);
  assert.equal(r0.json.bar.seed, seed);
  const bar = newBar(CONFIG, seed), n = playNight(bar);
  const r = await call(db, 'POST', 'night', { no: 1, v: CONFIG.version, checksum: n.end.result.checksum, log: n.log });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(r.json.match, true);
  assert.deepEqual(strip(r.json.bar), strip(n.end.bar));
  assert.equal(db.bars.get(U).filed, 1);
});

test('a night with everything after hours (the card, a floor, a hire, the menu, happy hour) files the same', async () => {
  const db = memoryDb(), seed = 502;
  await call(db, 'GET', 'state', null, { seed: String(seed) });
  let bar = newBar(CONFIG, seed);
  /* night one as usual, then give the bar money the server also has: play a second night with commands */
  const one = playNight(bar);
  await call(db, 'POST', 'night', { no: 1, v: CONFIG.version, checksum: one.end.result.checksum, log: one.log });
  bar = one.end.bar;
  const two = playNight(bar, (S, ctx) => {
    for (const c of [['pick', 0], ['style', 'floor', 'tile'], ['promo', 'happy', 1], ['price', 'beer', 'dear'], ['mark', 'lager', -1], ['marks', 'shot', 'cheap'], ['star', 'lager'], ['dub', 'amber', 'Corner Gold'], ['expand', 'barExt'], ['menu', 'tap1', 'lager'], ['hire', 'server'], ['advertise', 'barback', 'paper'], ['glasses', 'pint'], ['wear', 'shirt', 'denim'], ['rename', 'The Hideout'], ['level', 'stools']]) { command(S, ...c); step(S, ctx); }
  });
  assert.ok(two.log.some(c => c[1] === 'style') && two.log.some(c => c[1] === 'pick'), 'the after hours commands did not land: ' + JSON.stringify(two.log.slice(-8)));
  const r = await call(db, 'POST', 'night', { no: 2, v: CONFIG.version, checksum: two.end.result.checksum, log: two.log });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.deepEqual(strip(r.json.bar), strip(two.end.bar));
});

test('a night left open after hours for a long time still files, quickly and the same', async () => {
  const db = memoryDb(), seed = 503;
  await call(db, 'GET', 'state', null, { seed: String(seed) });
  const bar = newBar(CONFIG, seed);
  const n = playNight(bar, (S, ctx) => { for (let i = 0; i < 60000; i++) step(S, ctx); });   // over an hour and a half, standing still
  const t0 = Date.now();
  const r = await call(db, 'POST', 'night', { no: 1, v: CONFIG.version, checksum: n.end.result.checksum, log: n.log });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.deepEqual(strip(r.json.bar), strip(n.end.bar));
  assert.ok(Date.now() - t0 < 3000, 'the replay took ' + (Date.now() - t0) + ' ms');
});

test('a night from an older page still files, under today\'s rules', async () => {
  const db = memoryDb(), seed = 504;
  await call(db, 'GET', 'state', null, { seed: String(seed) });
  const n = playNight(newBar(CONFIG, seed));
  const r = await call(db, 'POST', 'night', { no: 1, v: 1, checksum: 'from-an-old-page', log: n.log });
  assert.equal(r.status, 200);
  assert.equal(r.json.match, false);
  assert.equal(r.json.bar.night, 2);
});

test('a night files once and in order; a bad log is refused and changes nothing', async () => {
  const db = memoryDb(), seed = 505;
  await call(db, 'GET', 'state', null, { seed: String(seed) });
  const n = playNight(newBar(CONFIG, seed));
  const body = { no: 1, v: CONFIG.version, checksum: n.end.result.checksum, log: n.log };
  assert.equal((await call(db, 'POST', 'night', body)).status, 200);
  const again = await call(db, 'POST', 'night', body);
  assert.equal(again.status, 409);
  assert.equal(again.json.bar.night, 2);
  assert.equal((await call(db, 'POST', 'night', { ...body, no: 5 })).status, 409);
  const bad = await call(db, 'POST', 'night', { no: 2, v: CONFIG.version, checksum: 'x', log: [[5, 'end'], [3, 'lockup']] });
  assert.equal(bad.status, 400);
  assert.equal(db.bars.get(U).bar.night, 2);
  assert.equal(cleanLog([[0, 'goto', 1.5, 2.25], [4, 'use', 'st', 'ice', null]]).length, 2);
  assert.equal(cleanLog([[0, 'goto', { x: 1 }]]), null);
  assert.equal((await call(db, 'POST', 'night', body, {}, null)).status, 401);
});

test('a claim lands once, only in an account that never played, and only inside the game\'s limits', async () => {
  const db = memoryDb();
  await call(db, 'GET', 'state', null, { seed: '9' });
  const dev = { ...newBar(CONFIG, 77), night: 12, cash: 2400 };
  assert.equal((await call(db, 'POST', 'claim', { bar: { ...dev, cash: 1e9 } })).status, 400);
  const r = await call(db, 'POST', 'claim', { bar: dev });
  assert.equal(r.status, 200);
  assert.equal(db.bars.get(U).bar.night, 12);
  assert.equal((await call(db, 'POST', 'claim', { bar: { ...dev, night: 40 } })).status, 409);
  /* and start over makes a new bar at night one */
  const z = await call(db, 'POST', 'reset', { seed: 31 });
  assert.equal(z.status, 200);
  assert.equal(db.bars.get(U).bar.night, 1);
  assert.equal(db.bars.get(U).bar.seed, 31);
});

/* ---------------------------------------------------------------- the page's store */
function memStorage() { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m }; }
/* a fetch that answers from the route's logic; `fail` can make it refuse or drop */
function fakeFetch(db, who, fail) {
  return async (url, o) => {
    if (fail && fail.offline) throw new Error('offline');
    const u = new URL(url, 'https://x.test'), sub = u.pathname.replace(/^\/api\/bar\//, '');
    if (fail && fail.refuse && sub === 'night') return { status: 400, json: async () => ({ error: 'log' }) };
    const r = await handle({ method: o.method, sub, query: Object.fromEntries(u.searchParams), body: o.body ? JSON.parse(o.body) : null, uid: who() }, db);
    return { status: r.status, json: async () => r.json };
  };
}

test('a guest\'s nights go with them on sign in: every night replayed, the bars the same', async () => {
  const db = memoryDb(), ls = memStorage(), fail = {};
  let signed = null;
  const st = createStore({ cfg: CONFIG, storage: ls, fetchFn: fakeFetch(db, () => signed, fail), auth: () => (signed ? { token: 't', userId: signed } : null), randomSeed: () => 611 });
  let bar = st.bar();
  for (let i = 0; i < 3; i++) { const n = playNight(bar); assert.equal(await st.finish(n.end.bar, n.end.result, n.log), 'device'); bar = n.end.bar; }
  assert.equal(st.pending(), 3);
  signed = U;
  assert.equal(await st.sync(), 'saved');
  assert.equal(st.pending(), 0);
  assert.equal(db.bars.get(U).filed, 3);
  assert.deepEqual(strip(st.bar()), strip(bar));
  assert.deepEqual(strip(db.bars.get(U).bar), strip(bar));
});

test('a refused night is never dropped: it stays on the device, the bar plays on, and it is sent again', async () => {
  const db = memoryDb(), ls = memStorage(), fail = { refuse: true };
  const st = createStore({ cfg: CONFIG, storage: ls, fetchFn: fakeFetch(db, () => U, fail), auth: () => ({ token: 't', userId: U }), randomSeed: () => 612 });
  assert.equal(await st.sync(), 'saved');
  let bar = st.bar();
  const n1 = playNight(bar);
  assert.equal(await st.finish(n1.end.bar, n1.end.result, n1.log), 'held');
  assert.equal(st.pending(), 1); assert.equal(st.held(), 1);
  bar = n1.end.bar;
  const n2 = playNight(bar);
  assert.equal(await st.finish(n2.end.bar, n2.end.result, n2.log), 'held');
  assert.equal(st.pending(), 2, 'the second night was not kept behind the first');
  assert.equal(st.bar().night, 3, 'the bar did not play on');
  /* a reload keeps them */
  const st2 = createStore({ cfg: CONFIG, storage: ls, fetchFn: fakeFetch(db, () => U, fail), auth: () => ({ token: 't', userId: U }) });
  assert.equal(st2.pending(), 2);
  /* the server takes them now */
  fail.refuse = false;
  assert.equal(await st2.sync(), 'saved');
  assert.equal(st2.pending(), 0);
  assert.equal(db.bars.get(U).bar.night, 3);
  assert.deepEqual(strip(st2.bar()), strip(n2.end.bar));
});

test('offline, a night waits on the device and goes when the connection is back', async () => {
  const db = memoryDb(), ls = memStorage(), fail = {};
  const st = createStore({ cfg: CONFIG, storage: ls, fetchFn: fakeFetch(db, () => U, fail), auth: () => ({ token: 't', userId: U }), randomSeed: () => 613 });
  await st.sync();
  fail.offline = true;
  const n = playNight(st.bar());
  assert.equal(await st.finish(n.end.bar, n.end.result, n.log), 'offline');
  assert.equal(st.pending(), 1);
  fail.offline = false;
  assert.equal(await st.sync(), 'saved');
  assert.equal(db.bars.get(U).filed, 1);
});

test('an older save (the bar only, no nights kept) moves into a new account as a claim', async () => {
  const db = memoryDb(), ls = memStorage();
  const old = { ...newBar(CONFIG, 614), night: 9, cash: 1800 };
  ls.setItem(OLD_KEY, JSON.stringify(old));
  const st = createStore({ cfg: CONFIG, storage: ls, fetchFn: fakeFetch(db, () => U), auth: () => ({ token: 't', userId: U }) });
  assert.equal(st.bar().night, 9, 'the old save did not load');
  assert.equal(await st.sync(), 'claimed');
  assert.equal(db.bars.get(U).bar.night, 9);
  assert.equal(db.bars.get(U).claimed, true);
  assert.ok(ls.getItem(KEY));
});

test('an account that already has a bar keeps it; a guest\'s different bar does not replace it', async () => {
  const db = memoryDb(), ls = memStorage();
  await call(db, 'GET', 'state', null, { seed: '700' });
  const n = playNight(newBar(CONFIG, 700));
  await call(db, 'POST', 'night', { no: 1, v: CONFIG.version, checksum: 'c', log: n.log });
  const st = createStore({ cfg: CONFIG, storage: ls, fetchFn: fakeFetch(db, () => U), auth: () => ({ token: 't', userId: U }), randomSeed: () => 701 });
  const g = playNight(st.bar());
  await st.finish(g.end.bar, g.end.result, g.log);
  assert.equal(await st.sync(), 'server');
  assert.equal(st.bar().seed, 700);
  assert.equal(st.pending(), 0);
});

test('a save needs a real account: no token, a project key or an anonymous sign-in is a guest', async () => {
  const env = { SUPABASE_URL: 'https://x.test', SUPABASE_SERVICE_ROLE: 'svc', SUPABASE_ANON: 'anon' };
  const req = (h) => ({ headers: { get: (k) => (k === 'Authorization' ? h : null) } });
  const users = { real: { id: 'u-1' }, anon: { id: 'u-2', is_anonymous: true } };
  const f = async (url, o) => { const t = o.headers.Authorization.slice(7); return users[t] ? { ok: true, json: async () => users[t] } : { ok: false }; };
  assert.equal(await verifyAccount(env, req('Bearer real'), f), 'u-1');
  assert.equal(await verifyAccount(env, req('Bearer anon'), f), null);
  assert.equal(await verifyAccount(env, req('Bearer svc'), f), null);
  assert.equal(await verifyAccount(env, req(null), f), null);
  assert.equal(await verifyAccount(env, req('Bearer nobody'), f), null);
});

/* ---------------------------------------------------------------- never swap a bar without asking (the owner, 2026-12-02) */
test('signed in, an account bar that is behind this phone never replaces it: the player is asked, and can keep the phone\'s', async () => {
  /* the owner's case: an old save on the phone (night 9), and an account that already has a short bar (night 2) */
  const db = memoryDb(), ls = memStorage();
  await call(db, 'GET', 'state', null, { seed: '800' });
  const n = playNight(newBar(CONFIG, 800));
  await call(db, 'POST', 'night', { no: 1, v: CONFIG.version, checksum: 'c', log: n.log });
  const old = { ...newBar(CONFIG, 801), night: 9, cash: 1800 };
  ls.setItem(OLD_KEY, JSON.stringify(old));
  const st = createStore({ cfg: CONFIG, storage: ls, fetchFn: fakeFetch(db, () => U), auth: () => ({ token: 't', userId: U }) });
  assert.equal(await st.sync(), 'choose');
  assert.equal(st.bar().night, 9, 'the phone\'s bar was swapped before anyone was asked');
  const c = st.conflict();
  assert.deepEqual([c.mine.night, c.server.night], [9, 2]);
  /* a refresh asks again rather than starting over */
  const again = createStore({ cfg: CONFIG, storage: ls, fetchFn: fakeFetch(db, () => U), auth: () => ({ token: 't', userId: U }) });
  assert.equal(await again.sync(), 'choose');
  assert.equal(again.bar().night, 9);
  const b = await again.choose('mine');
  assert.equal(b.night, 9);
  assert.equal(db.bars.get(U).bar.night, 9, 'the account did not take the phone\'s bar');
  assert.equal(again.conflict(), null);
  /* and the next night files on top of it */
  const n9 = playNight(again.bar());
  assert.equal(await again.finish(n9.end.bar, n9.end.result, n9.log), 'saved');
  assert.equal(db.bars.get(U).bar.night, 10);
});

test('choosing the account\'s bar keeps a copy of the phone\'s, and an account that is further on just loads', async () => {
  const db = memoryDb(), ls = memStorage();
  await call(db, 'GET', 'state', null, { seed: '810' });
  const n = playNight(newBar(CONFIG, 810));
  await call(db, 'POST', 'night', { no: 1, v: CONFIG.version, checksum: 'c', log: n.log });
  ls.setItem(OLD_KEY, JSON.stringify({ ...newBar(CONFIG, 811), night: 6, cash: 900 }));
  const st = createStore({ cfg: CONFIG, storage: ls, fetchFn: fakeFetch(db, () => U), auth: () => ({ token: 't', userId: U }) });
  assert.equal(await st.sync(), 'choose');
  const b = await st.choose('server');
  assert.equal(b.night, 2);
  assert.equal(JSON.parse(ls.getItem(BACKUP_KEY)).night, 6, 'the phone\'s bar was not kept');
  /* a phone behind the account takes the account's, with no question */
  const db2 = memoryDb(), ls2 = memStorage();
  let bar = newBar(CONFIG, 820);
  await call(db2, 'GET', 'state', null, { seed: '820' });
  for (let i = 0; i < 3; i++) { const x = playNight(bar); await call(db2, 'POST', 'night', { no: bar.night, v: CONFIG.version, checksum: 'c', log: x.log }); bar = x.end.bar; }
  const st2 = createStore({ cfg: CONFIG, storage: ls2, fetchFn: fakeFetch(db2, () => U), auth: () => ({ token: 't', userId: U }), randomSeed: () => 821 });
  assert.equal(await st2.sync(), 'server');
  assert.equal(st2.bar().night, 4);
});

test('THREE PUBS: each slot is its own pub, the home cards read without making one, and a pub can be deleted', async () => {
  const db = memoryDb();
  /* nothing yet: no cards, and listing makes nothing */
  let r = await call(db, 'GET', 'slots');
  assert.equal(r.status, 200); assert.deepEqual(r.json.slots, []); assert.equal(r.json.max, CONFIG.saves.slots); assert.equal(db.bars.size, 0);
  /* slot 1 and slot 2 open as two pubs */
  const a = await call(db, 'GET', 'state', null, { seed: 11 });
  const b = await call(db, 'GET', 'state', null, { seed: 22, slot: 2 });
  assert.equal(a.json.bar.seed, 11); assert.equal(b.json.bar.seed, 22); assert.equal(db.bars.size, 2);
  /* slot 4 does not exist */
  assert.equal((await call(db, 'GET', 'state', null, { seed: 44, slot: 4 })).status, 400);
  assert.equal((await call(db, 'POST', 'drop', { slot: 0 })).status, 400);
  /* a night files in slot 2 only */
  const n = playNight(b.json.bar);
  r = await call(db, 'POST', 'night', { slot: 2, no: 1, v: CONFIG.version, checksum: n.end.result.checksum, log: n.log });
  assert.equal(r.status, 200);
  assert.equal(db.bars.get(U + '#2').bar.night, 2); assert.equal(db.bars.get(U).bar.night, 1);
  r = await call(db, 'GET', 'slots');
  assert.deepEqual(r.json.slots.map(s => [s.slot, s.night]), [[1, 1], [2, 2]]);
  /* starting slot 2 over leaves slot 1 alone */
  r = await call(db, 'POST', 'reset', { slot: 2, seed: 23 });
  assert.equal(r.status, 200); assert.equal(db.bars.get(U + '#2').bar.night, 1); assert.equal(db.bars.get(U).bar.seed, 11);
  /* deleting slot 1 frees it; the next open makes a new pub there */
  r = await call(db, 'POST', 'drop', { slot: 1 });
  assert.equal(r.status, 200); assert.equal(r.json.dropped, true); assert.equal(db.bars.has(U), false);
  assert.deepEqual((await call(db, 'GET', 'slots')).json.slots.map(s => s.slot), [2]);
  /* signed out, there are no cards */
  assert.equal((await call(db, 'GET', 'slots', null, {}, null)).status, 401);
});

test('THREE PUBS: a store for slot 2 keeps its own pub on the device and files to slot 2', async () => {
  const db = memoryDb(), mem = new Map();
  const storage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
  const fetchFn = async (url, o) => {
    const u = new URL(url, 'http://x'); const sub = u.pathname.replace('/api/bar/', '');
    const r = await handle({ method: o.method, sub, query: Object.fromEntries(u.searchParams), body: o.body ? JSON.parse(o.body) : null, uid: U }, db);
    return { status: r.status, json: async () => r.json };
  };
  const auth = () => ({ token: 't', userId: U });
  let seedN = 500;
  const one = createStore({ cfg: CONFIG, storage, fetchFn, auth, randomSeed: () => ++seedN });
  const two = createStore({ cfg: CONFIG, storage, fetchFn, auth, randomSeed: () => ++seedN, slot: 2 });
  assert.equal(await one.sync(), 'saved'); assert.equal(await two.sync(), 'saved');
  assert.notEqual(one.bar().seed, two.bar().seed);
  assert.ok(mem.has(KEY) && mem.has(KEY + '.s2'), 'slot 2 is not kept under its own key');
  const n = playNight(two.bar());
  assert.equal(await two.finish(n.end.bar, n.end.result, n.log), 'saved');
  assert.equal(db.bars.get(U + '#2').bar.night, 2); assert.equal(db.bars.get(U).bar.night, 1);
  assert.equal(one.bar().night, 1);
  /* deleting it clears the device copy too */
  assert.equal(await two.drop(), true);
  assert.equal(mem.has(KEY + '.s2'), false); assert.equal(db.bars.has(U + '#2'), false);
});

test('the night in progress is kept on the device, for the night the pub is on and no other', () => {
  const ls = memStorage();
  const st = createStore({ cfg: CONFIG, storage: ls, fetchFn: async () => ({ status: 500, json: async () => ({}) }), auth: () => null, randomSeed: () => 77 });
  const b = st.bar();
  assert.equal(st.mid(), null, 'a new pub came with a saved night');
  st.keepMid(420, [[3, 'goto', 1, 2]], 'x');
  const m = createStore({ cfg: CONFIG, storage: ls, fetchFn: async () => ({ status: 500, json: async () => ({}) }), auth: () => null }).mid();
  assert.deepEqual([m.tick, m.log, m.sum], [420, [[3, 'goto', 1, 2]], 'x'], 'the saved night did not survive a reload');
  /* the pub moved on a night: the old night is not offered */
  st.keep({ ...b, night: b.night + 1 });
  assert.equal(st.mid(), null, 'a finished night was offered again');
  st.keep(b);
  assert.ok(st.mid());
  /* the game's numbers changed: the night is still there, and the page plays its commands again under the new ones */
  const st2 = createStore({ cfg: { ...CONFIG, version: CONFIG.version + 1 }, storage: ls, fetchFn: async () => ({ status: 500, json: async () => ({}) }), auth: () => null });
  assert.ok(st2.mid(), 'a change to the numbers threw away a night in progress');
  st.dropMid();
  assert.equal(st.mid(), null);
});

test('an account whose pub was never played starts from this phone\'s first night, in progress or just played', async () => {
  /* a signed-in visit somewhere made the account's pub, from another seed; nobody played it */
  for (const played of [false, true]) {
    const db = memoryDb(), ls = memStorage();
    await call(db, 'GET', 'state', null, { seed: '900' });
    let signed = null;
    const mk = () => createStore({ cfg: CONFIG, storage: ls, fetchFn: fakeFetch(db, () => signed), auth: () => (signed ? { token: 't', userId: signed } : null), randomSeed: () => 901 });
    const st = mk(), bar = st.bar();
    assert.equal(bar.seed, 901);
    let next = bar;
    if (played) { const n = playNight(bar); assert.equal(await st.finish(n.end.bar, n.end.result, n.log), 'device'); next = n.end.bar; }
    else st.keepMid(300, [[3, 'goto', 1, 2]], 'x');
    signed = U;
    assert.equal(await st.sync(), 'saved');
    assert.equal(st.bar().seed, 901, 'the phone\'s pub was swapped for the unplayed one');
    assert.equal(db.bars.get(U).bar.seed, 901, 'the account did not take the phone\'s pub');
    assert.equal(st.pending(), 0);
    assert.deepEqual(strip(db.bars.get(U).bar), strip(next));
    if (!played) assert.ok(mk().mid(), 'the night in progress was lost on sign in');
  }
  /* a phone with nothing of its own just takes the account's pub */
  const db = memoryDb(), ls = memStorage();
  await call(db, 'GET', 'state', null, { seed: '900' });
  const st = createStore({ cfg: CONFIG, storage: ls, fetchFn: fakeFetch(db, () => U), auth: () => ({ token: 't', userId: U }), randomSeed: () => 901 });
  st.bar();
  assert.equal(await st.sync(), 'server');
  assert.equal(st.bar().seed, 900);
});

test('a night finished on one phone is there on another before it is opened tomorrow', async () => {
  const db = memoryDb(), A = memStorage(), B = memStorage();
  const mk = (ls, seed) => createStore({ cfg: CONFIG, storage: ls, fetchFn: fakeFetch(db, () => U), auth: () => ({ token: 't', userId: U }), randomSeed: () => seed });
  /* phone A: signed in, plays night 1 to the night card and leaves it there */
  const a = mk(A, 950);
  await a.sync();
  const bar = a.bar(), ctx = makeCtx(bar, CONFIG), S = startNight(bar, CONFIG), bot = makeBot();
  while (S.phase !== 'closed' && S.tick < 40000) { bot(S, ctx); step(S, ctx); }
  assert.equal(await a.sendMid(), 'skip', 'sent with nothing kept');
  a.keepMid(S.tick, S.log, midSum(S));
  const writes = db.writes;
  assert.equal(await a.sendMid(), 'sent');
  assert.equal(db.writes, writes + 1);
  /* the same night again is not sent, and the server would not write it if it were */
  assert.equal(await a.sendMid(), 'same');
  assert.equal(db.writes, writes + 1, 'the same night was written twice');
  const again = await call(db, 'POST', 'mid', { no: 1, seed: bar.seed, tick: S.tick, sum: midSum(S), v: CONFIG.version, log: S.log });
  assert.equal(again.status, 200); assert.equal(again.json.kept, false);
  assert.equal(db.writes, writes + 1);

  /* phone B: a different device, signs in to the same account */
  const b = mk(B, 951);
  assert.equal(await b.sync(), 'server');
  assert.equal(b.bar().seed, bar.seed);
  assert.ok(b.midArrived(), 'the account did not hand over the night in progress');
  assert.ok(!b.midArrived(), 'it is asked once');
  const m = b.mid();
  assert.ok(m && m.tick === S.tick, 'phone B does not hold the night');
  const r = resume(b.bar(), m.log, m.tick, CONFIG);
  assert.ok(r && r.S.phase === 'closed', 'the night did not come back at its card');
  assert.equal(midSum(r.S), midSum(S), 'it came back a different night');
  assert.equal(r.S.result.take, S.result.take);
  /* B buys after hours and opens tomorrow: the night files from B, and the account moves on */
  command(r.S, 'lockup'); step(r.S, r.ctx);
  if (r.S.card && r.S.picked === null) { command(r.S, 'pick', 0); step(r.S, r.ctx); }
  command(r.S, 'end'); step(r.S, r.ctx);
  const end = endNight(r.S, r.ctx, b.bar());
  assert.equal(await b.finish(end.bar, end.result, r.S.log.slice()), 'saved');
  assert.equal(db.bars.get(U).bar.night, 2);
  /* the kept night is for night 1: the server no longer hands it out, and phone A just takes the account's pub */
  const st = await call(db, 'GET', 'state', null, {});
  assert.ok(!st.json.mid, 'a filed night is still handed out as in progress');
  assert.equal(await a.sync(), 'saved');
  assert.equal(a.bar().night, 2);
  assert.equal(a.mid(), null);
});

test('the night in progress: the furthest one wins, a stale or broken one is refused, and a database without 201 changes nothing', async () => {
  const db = memoryDb();
  await call(db, 'GET', 'state', null, { seed: '960' });
  const put = (over) => call(db, 'POST', 'mid', { no: 1, seed: 960, tick: 400, sum: 's', v: CONFIG.version, log: [[3, 'goto', 1, 2]], ...over });
  assert.equal((await put({})).json.kept, true);
  assert.equal((await put({ tick: 200 })).json.kept, false, 'a night further back replaced one further on');
  assert.equal((await put({ tick: 900 })).json.kept, true);
  assert.equal((await call(db, 'GET', 'state', null, {})).json.mid.tick, 900);
  assert.equal((await put({ no: 2 })).status, 409, 'a night the pub is not on was taken');
  assert.equal((await put({ seed: 1 })).status, 409, 'another pub\'s night was taken');
  assert.equal((await put({ tick: 0 })).status, 400);
  assert.equal((await put({ tick: 1.5 })).status, 400);
  assert.equal((await put({ log: [[5, 'a'], [2, 'b']] })).status, 400, 'a log that goes backwards was taken');
  assert.equal((await put({ log: 'x' })).status, 400);
  assert.equal((await call(db, 'POST', 'mid', { no: 1, seed: 960, tick: 5, log: [] }, {}, null)).status, 401);
  /* a pub that starts over no longer hands the old night out */
  await call(db, 'POST', 'reset', { seed: 961 });
  assert.ok(!(await call(db, 'GET', 'state', null, {})).json.mid);
  /* slot 2 has its own */
  await call(db, 'GET', 'state', null, { seed: '962', slot: '2' });
  assert.equal((await call(db, 'POST', 'mid', { no: 1, seed: 962, tick: 10, log: [], slot: 2 })).json.kept, true);
  assert.ok(!(await call(db, 'GET', 'state', null, {})).json.mid, 'slot 2\'s night showed up in slot 1');
  /* before 201 is run the database has neither function: a load still works, and a send is held, not lost */
  const old = memoryDb(); delete old.mid; delete old.midPut;
  const s0 = await call(old, 'GET', 'state', null, { seed: '970' });
  assert.equal(s0.status, 200); assert.ok(!s0.json.mid);
  assert.equal((await call(old, 'POST', 'mid', { no: 1, seed: 970, tick: 10, log: [] })).status, 503);
  const broke = memoryDb(); broke.mid = async () => { throw new Error('db 404'); };
  assert.equal((await call(broke, 'GET', 'state', null, { seed: '971' })).status, 200, 'a missing function broke the load');
  const ls = memStorage(), st = createStore({ cfg: CONFIG, storage: ls, fetchFn: fakeFetch(old, () => U), auth: () => ({ token: 't', userId: U }), randomSeed: () => 970 });
  await st.sync(); st.keepMid(300, [[3, 'goto', 1, 2]], 'x');
  assert.equal(await st.sendMid(), 'held');
  assert.ok(st.mid(), 'the night in progress was dropped when the send failed');
  assert.equal(await st.sendMid(), 'held', 'a held night is tried again, not marked sent');
});

test('the page sends the night in progress only at rest, never on a timer', () => {
  const src = fs.readFileSync(new URL('../main.js', import.meta.url), 'utf8');
  const lines = src.split('\n').filter(l => l.includes('store.sendMid('));
  assert.equal(lines.length, 3, 'store.sendMid is called from ' + lines.length + ' places');
  assert.ok(lines.some(l => l.includes("'pagehide'")) && lines.some(l => l.includes('document.hidden')) && lines.some(l => l.includes("S.phase === 'closed'")), 'sendMid is called somewhere other than a hidden page or the night card');
  assert.ok(!/setInterval\([^)]*sendMid|setTimeout\([^)]*sendMid/.test(src));
});
