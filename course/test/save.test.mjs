/* Save and load: the server route, the page's store, and the two together. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { unstaffed } from './crews.mjs';
import fs from 'node:fs';
import { CONFIG } from '../config.js';
import { MAP } from '../map.js';
import { newCourse, startShift, step, endShift, makeCtx, command, migrateCourse, sigName } from '../sim.js';
import { makeBot } from '../bot.js';
import { createStore, KEY, QUEUE_MAX } from '../store.js';
import { handle, toCourse } from '../../functions/_course/api.js';
import { memoryDb, supabaseDb } from '../../functions/_course/db-supabase.js';
import { cleanBatch, allowed, NO_EVENTS, EVENTS } from '../../functions/_course/events.js';

function play(course, debug) {
  const ctx = makeCtx(course, CONFIG, MAP), S = startShift(course, CONFIG, MAP), bot = makeBot();
  if (debug) command(S, 'cash', 500);
  while (!S.done) { bot(S, ctx); step(S, ctx); }
  return { end: endShift(S, ctx, course), log: S.log, debug: S.debug };
}
const mem = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k), m }; };
/* A page's fetch, wired straight to the route's handler: no network. */
function wire(db, who, net = { up: true, calls: [] }) {
  return {
    net,
    fetchFn: async (url, o) => {
      if (!net.up) throw new Error('offline');
      const u = new URL(url, 'https://runthe.gg'), sub = u.pathname.replace('/api/course/', '');
      net.calls.push(o.method + ' ' + sub);
      const uid = (o.headers.Authorization || '').replace('Bearer token-', '') || null;
      const out = await handle({ method: o.method, sub, uid, query: Object.fromEntries(u.searchParams), body: o.body ? JSON.parse(o.body) : null }, db);
      if (net.lose && sub === 'shift') { net.lose--; throw new Error('the answer was lost'); }   // the server did it, and the page never hears
      return { status: out.status, json: async () => out.json };
    },
    auth: () => (who.id ? { token: 'token-' + who.id, userId: who.id } : null)
  };
}
function page(db, who, storage = mem(), seed = 5) {
  const w = wire(db, who);
  return { store: createStore({ cfg: CONFIG, map: MAP, storage, fetchFn: w.fetchFn, auth: w.auth, randomSeed: () => seed }), net: w.net, storage };
}

test('the route: a guest has no course on the server', async () => {
  const db = memoryDb();
  assert.equal((await handle({ method: 'GET', sub: 'state', uid: null, query: {} }, db)).status, 401);
  assert.equal((await handle({ method: 'POST', sub: 'shift', uid: null, body: {} }, db)).status, 401);
  assert.equal((await handle({ method: 'GET', sub: 'nope', uid: 'u1' }, db)).status, 404);
  assert.equal(db.writes, 0);
});

test('the route: the first visit makes the course, and it is the game\'s own new course', async () => {
  const db = memoryDb();
  const r = await handle({ method: 'GET', sub: 'state', uid: 'u1', query: { seed: '77' } }, db);
  assert.equal(r.status, 200);
  assert.deepEqual(r.json.course, newCourse(CONFIG, MAP, 77));
  const again = await handle({ method: 'GET', sub: 'state', uid: 'u1', query: { seed: '99' } }, db);
  assert.equal(again.json.course.seed, 77, 'a second visit keeps the first seed');
  assert.equal(db.writes, 1, 'opening the game again writes nothing');
});

test('the route: a shift is re-run on the server and its own numbers are filed', async () => {
  const db = memoryDb();
  const course = (await handle({ method: 'GET', sub: 'state', uid: 'u1', query: { seed: '7' } }, db)).json.course;
  const { end, log } = play(course);
  /* the page lies about everything but the log: the server does not care */
  const r = await handle({ method: 'POST', sub: 'shift', uid: 'u1', body: { no: 1, v: CONFIG.version, checksum: 'deadbeef', log, cash: 999999 } }, db);
  assert.equal(r.status, 200);
  assert.equal(r.json.match, false);
  assert.deepEqual(r.json.course, end.course);
  assert.equal(db.courses.get('u1').cash, end.course.cash);
  assert.equal(db.shifts[0].verified, 'replay');
  const honest = await handle({ method: 'GET', sub: 'state', uid: 'u1', query: {} }, db);
  assert.deepEqual(honest.json.course, end.course, 'what comes back from the database is the same course');
});

test('the route: a resend, a skipped number, a debug log and garbage are all refused', async () => {
  const db = memoryDb();
  const course = (await handle({ method: 'GET', sub: 'state', uid: 'u1', query: { seed: '7' } }, db)).json.course;
  const { end, log } = play(course);
  const send = body => handle({ method: 'POST', sub: 'shift', uid: 'u1', body }, db);
  assert.equal((await send({ no: 2, v: CONFIG.version, log })).status, 409);
  assert.equal((await send({ no: 1, v: CONFIG.version, log: [[3, 'cash', 5000]] })).status, 400);
  assert.equal((await send({ no: 1, v: CONFIG.version, log: 'x' })).status, 400);
  assert.equal((await send(null)).status, 400);
  assert.equal(db.shifts.length, 0);
  assert.equal((await send({ no: 1, v: CONFIG.version, checksum: end.result.checksum, log })).json.match, true);
  const twice = await send({ no: 1, v: CONFIG.version, checksum: end.result.checksum, log });
  assert.equal(twice.status, 409);
  assert.deepEqual(twice.json.course, end.course, 'a resend answers with what is stored');
  assert.equal(db.shifts.length, 1, 'and files nothing');
});

test('the store: a guest plays on the device, and nothing is sent', async () => {
  const db = memoryDb(), who = { id: null }, p = page(db, who);
  assert.equal(await p.store.sync(), 'guest');
  const c0 = p.store.course(), a = play(c0);
  assert.equal(await p.store.finish(a.end, a.log, false), 'device');
  assert.deepEqual(p.store.course(), a.end.course);
  assert.equal(p.net.calls.length, 0);
  /* a refresh: the same course, from the device */
  const p2 = page(db, who, p.storage);
  assert.deepEqual(p2.store.course(), a.end.course);
});

test('the store: a guest who signs in keeps the course, filed shift by shift', async () => {
  const db = memoryDb(), who = { id: null }, p = page(db, who);
  let c = p.store.course();
  for (let i = 0; i < 3; i++) { const a = play(c); await p.store.finish(a.end, a.log, false); c = a.end.course; }
  who.id = 'u1';
  assert.equal(await p.store.sync(), 'saved');
  assert.equal(db.shifts.length, 3);
  assert.deepEqual(p.store.course(), c);
  assert.equal(p.store.pending(), 0);
  /* and a second device gets it */
  const other = page(db, who, mem(), 1234);
  assert.equal(await other.store.sync(), 'saved');
  assert.deepEqual(other.store.course(), c);
});

test('the store: an account that already has a course keeps it', async () => {
  const db = memoryDb(), who = { id: 'u1' }, first = page(db, who);
  await first.store.sync();
  const a = play(first.store.course());
  assert.equal(await first.store.finish(a.end, a.log, false), 'saved');
  const guest = { id: null }, p = page(db, guest, mem(), 999), g = play(p.store.course());
  await p.store.finish(g.end, g.log, false);
  guest.id = 'u1';
  /* the device holds another course with a day on it: nothing is replaced until the player chooses (2026-12-02) */
  assert.equal(await p.store.sync(), 'ask');
  assert.deepEqual(p.store.course(), g.end.course, 'not replaced without asking');
  assert.deepEqual(p.store.asked(), { device: 1, account: 1, same: false });
  assert.equal(p.store.choose(true), 'saved');
  assert.deepEqual(p.store.course(), a.end.course, 'the account copy, when chosen');
  assert.deepEqual(p.store.backups()[0].course, g.end.course, 'and the device copy it replaced is backed up');
  assert.equal(db.shifts.length, 1);
});

test('the store: more progress is never overwritten by less without asking, and a replaced course is backed up (2026-12-02)', async () => {
  const db = memoryDb(), who = { id: 'u1' }, acct = page(db, who);
  await acct.store.sync(); const one = play(acct.store.course()); await acct.store.finish(one.end, one.log, false);   // the account has a course with one day filed
  /* a guest plays three days on this device, then signs in to that account */
  const guest = { id: null }, p = page(db, guest, mem(), 4242);
  let c = p.store.course();
  for (let i = 0; i < 3; i++) { const g = play(c); await p.store.finish(g.end, g.log, false); c = g.end.course; }
  guest.id = 'u1';
  assert.equal(await p.store.sync(), 'ask', 'three days here, one there: ask');
  assert.equal(p.store.course().shiftsFiled, 3);
  /* keep this device's: never replaced on later loads, and its days stay here */
  assert.equal(p.store.choose(false), 'kept');
  assert.equal(await p.store.sync(), 'kept'); assert.equal(p.store.course().shiftsFiled, 3); assert.equal(p.store.keptHere(), true);
  const g = play(p.store.course()); assert.equal(await p.store.finish(g.end, g.log, false), 'kept'); assert.equal(p.store.course().shiftsFiled, 4);
  /* another account signs in on this device: the first account's course is backed up before it is set aside */
  const p3 = page(db, { id: 'u9' }, p.storage); await p3.store.sync();
  assert.ok(p3.store.backups().some(b => b.course.seed === 4242 && b.course.shiftsFiled === 4), 'backed up before another account takes the device');
  /* and a restore puts it back, backing up the one it replaces */
  const back = p3.store.restore(p3.store.backups().findIndex(b => b.course.seed === 4242));
  assert.equal(back.shiftsFiled, 4); assert.equal(p3.store.course().shiftsFiled, 4); assert.equal(p3.store.keptHere(), true);
});

test('the store: a shift ended offline is kept and sent on the next load, once', async () => {
  const db = memoryDb(), who = { id: 'u1' }, p = page(db, who);
  await p.store.sync();
  const a = play(p.store.course());
  p.net.up = false;
  assert.equal(await p.store.finish(a.end, a.log, false), 'offline');
  assert.equal(p.store.pending(), 1);
  const p2 = page(db, who, p.storage);
  assert.equal(await p2.store.sync(), 'saved');
  assert.equal(db.shifts.length, 1);
  const before = p2.net.calls.length;
  assert.equal(await p2.store.sync(), 'saved');
  assert.deepEqual(p2.net.calls.slice(before), ['GET state'], 'a filed shift is never sent again');
});

test('the store: a second tab that filed the same day first is not a second day', async () => {
  const db = memoryDb(), who = { id: 'u1' }, storage = mem(), a = page(db, who, storage), b = page(db, who, mem());
  await a.store.sync(); await b.store.sync();
  const one = play(a.store.course()), two = play(b.store.course());
  await a.store.finish(one.end, one.log, false);
  assert.equal(await b.store.finish(two.end, two.log, false), 'server');
  assert.equal(db.shifts.length, 1);
  assert.deepEqual(b.store.course(), one.end.course);
});

test('the store: a debug day is never saved, and another account\'s copy is never used', async () => {
  const db = memoryDb(), who = { id: 'u1' }, p = page(db, who);
  await p.store.sync();
  const c0 = p.store.course(), d = play(c0, true);
  assert.equal(d.debug, true);
  assert.equal(await p.store.finish(d.end, d.log, true), 'debug');
  assert.deepEqual(p.store.course(), c0);
  assert.equal(db.shifts.length, 0);
  const a = play(c0); await p.store.finish(a.end, a.log, false);
  who.id = 'u2';
  await p.store.sync();
  assert.equal(p.store.course().shiftsFiled, 0, 'u2 starts a course of their own');
  assert.equal(db.courses.get('u2').shifts_filed, 0);
});

test('the store: garbage on the device is a new course, and a full queue stops being claimable', async () => {
  const storage = mem(); storage.setItem(KEY, '{not json');
  const p = page(memoryDb(), { id: null }, storage);
  assert.equal(p.store.course().shiftsFiled, 0);
  storage.setItem(KEY, JSON.stringify({ course: { schema: 99 }, queue: [] }));
  assert.equal(page(memoryDb(), { id: null }, storage).store.course().schema, CONFIG.schema);
  assert.ok(QUEUE_MAX >= 10);
});

test('the page sends a save only when a shift ends: no timer, no poll', () => {
  for (const f of ['store.js', 'main.js', 'analytics.js']) {
    const src = fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.equal(/setInterval/.test(src), false, f + ' has a timer');
  }
  const main = fs.readFileSync(new URL('../main.js', import.meta.url), 'utf8');
  assert.equal((main.match(/store\.finish\(/g) || []).length, 1, 'one place files a shift');
  assert.equal((main.match(/store\.sync\(/g) || []).length, 1, 'one place reads the account');
});

test('events: only known names and props are kept, and the consent list is the site\'s', () => {
  const b = cleanBatch({ s: 'abcdefgh12', d: 'device-12345', ev: [{ n: 'shift_end', t: 10, p: { no: 1, rounds: 3, cash: 60, evil: 'x', goal_met: true } },
    { n: 'nope', t: 1, p: {} }, { n: 'open', t: -4, p: {} }, { n: 'pad_buy', t: 5, p: { id: 'DROP TABLE' } }] });
  assert.deepEqual(b.rows.map(r => r.name), ['shift_end', 'pad_buy']);
  assert.deepEqual(b.rows[0].props, { no: 1, rounds: 3, cash: 60, goal_met: true });
  assert.deepEqual(b.rows[1].props, {});
  assert.equal(cleanBatch({ s: 'short', ev: [] }), null);
  assert.equal(cleanBatch(null), null);
  for (const n of Object.keys(EVENTS)) assert.match(n, /^[a-z_]{2,20}$/, 'supabase/170 only takes such a name');
  /* the site's own GA4 consent default region list, on its 404 page and every page's tag */
  const region = fs.readFileSync(new URL('../../404.html', import.meta.url), 'utf8').match(/region:\s*\[([^\]]+)\]/);
  assert.ok(region, 'the site consent region list was not found in 404.html');
  assert.deepEqual([...NO_EVENTS].sort(), region[1].match(/[A-Z]{2}/g).sort());
  assert.equal(allowed('DE'), false); assert.equal(allowed('US'), true); assert.equal(allowed(undefined), true);
});

test('events: the route stores a guest by device, nothing from a blocked country, and always answers 204', async () => {
  const db = memoryDb(), body = { s: 'abcdefgh12', d: 'device-12345', ev: [{ n: 'open', t: 1, p: { first: true } }] };
  assert.equal((await handle({ method: 'POST', sub: 'e', uid: null, body }, db)).status, 204);
  assert.equal(db.eventRows.length, 1); assert.equal(db.eventRows[0].device_id, 'device-12345'); assert.equal(db.eventRows[0].user_id, null);
  assert.equal((await handle({ method: 'POST', sub: 'e', uid: 'u1', body, country: 'FR' }, db)).status, 204);
  assert.equal(db.eventRows.length, 1);
  assert.equal((await handle({ method: 'POST', sub: 'e', uid: null, body: { ...body, d: undefined } }, db)).status, 204);
  assert.equal(db.eventRows.length, 1, 'no account and no device stores nothing');
  assert.deepEqual((await handle({ method: 'GET', sub: 'e', country: 'CH' }, db)).json, { on: false });
  assert.deepEqual((await handle({ method: 'GET', sub: 'e', country: 'US' }, db)).json, { on: true });
});

test('a hole opened on the page is opened by the server\'s own replay', async () => {
  const db = memoryDb(), uid = 'u7';
  await handle({ method: 'GET', sub: 'state', uid, query: { seed: '31' } }, db);
  const row = db.courses.get(uid);
  row.state = { unlocks: { hole_7: 'clearing' }, layouts: { 4: 'short' }, reviews: [] }; row.cash = 40;
  const start = (await handle({ method: 'GET', sub: 'state', uid, query: {} }, db)).json.course;
  assert.equal(start.holes[6].open, false); assert.equal(start.holes[3].open, true); assert.equal(start.layouts[4], 'short');
  const a = play(start);
  assert.deepEqual(a.end.result.opened, [7], 'the bot mowed the plot clear');
  const res = await handle({ method: 'POST', sub: 'shift', uid, body: { no: 1, v: CONFIG.version, log: a.log } }, db);
  assert.equal(res.status, 200, JSON.stringify(res.json));
  const back = (await handle({ method: 'GET', sub: 'state', uid, query: {} }, db)).json.course;
  assert.equal(back.holes[6].open, true); assert.equal(back.holes[6].par, MAP.holes[6].par);
  assert.equal(back.holes[3].par, MAP.layouts[4].short.par);
  assert.deepEqual(back, a.end.course, 'the server\'s course is the page\'s');
});

test('a course from when one opened with three holes gets the starting six, and its money back for a hole not yet open', () => {
  const row = { course: { state: { unlocks: { hole_4: 'clearing' }, layouts: { 4: 'signature' }, reviews: [] }, stars: '2', cash: '40', shifts_filed: 3, seed: 5, schema_version: 1, name: 'X', tier: 'muni' },
    holes: MAP.holes.map(h => ({ ord: h.ord, par: h.par, open: h.ord <= 3, condition: { green: 60, fairway: 70 } })) };
  const c = toCourse(row), paid = Math.round(CONFIG.economy.pads.hole_4.cost * CONFIG.economy.layouts.signature.cost / 5) * 5;
  assert.deepEqual(c.holes.filter(h => h.open).map(h => h.ord), MAP.openAtStart);
  assert.equal(c.cash, 40 + paid);
  for (const o of [4, 5, 6]) { assert.equal(c.unlocks['hole_' + o], 'done'); assert.equal(c.layouts[o], 'classic'); }
  assert.deepEqual(toCourse(JSON.parse(JSON.stringify(row))), c, 'the same every time it is read');
});

test('a stored course with nine hole rows reads back with all eighteen', () => {
  const row = { course: { state: { reviews: [] }, stars: '2', cash: '0', shifts_filed: 0, seed: 5, schema_version: 1, name: 'X', tier: 'muni' },
    holes: MAP.holes.slice(0, 9).map(h => ({ ord: h.ord, par: h.par, open: h.ord <= 3, condition: { green: 60, fairway: 70 } })) };
  const c = toCourse(row);
  assert.equal(c.holes.length, 18);
  assert.deepEqual(c.holes.map(h => h.ord), Array.from({ length: 18 }, (_, i) => i + 1));
  assert.ok(c.holes.slice(6).every(h => !h.open));
  assert.deepEqual(c, Object.assign(newCourse(CONFIG, MAP, 5), { name: 'X' }), 'it is the game\'s own new course');
});

test('a database row reads back as the sim\'s course, whatever order its keys come in', () => {
  const row = { course: { state: { unlocks: { hole_7: 'clearing', cart_barn: 'done' }, reviews: [3.1] }, stars: '2.40', cash: '80', shifts_filed: 2, seed: 5, schema_version: 1, name: 'X', tier: 'muni' },
    holes: [{ ord: 1, par: 3, open: true, condition: { fairway: 60, green: 80 } }] };
  const c = toCourse(row);
  assert.equal(c.cash, 80); assert.equal(c.stars, 2.4); assert.deepEqual(c.holes[0], { ord: 1, par: 3, open: true, green: 80, fairway: 60 });
});

test('the server reads your regulars back as saved, and only the cast', () => {
  const row = { course: { state: { reviews: [], regs: { dale: { n: 3, love: 66, off: 0 }, nobody: { n: 9, love: 9 }, linda: { n: '2', love: 400, off: -3 } } }, stars: '2', cash: '0', shifts_filed: 4, seed: 5, schema_version: 1, name: 'X', tier: 'muni' },
    holes: MAP.holes.map(h => ({ ord: h.ord, par: h.par, open: h.ord <= 6, condition: { green: 60, fairway: 70 } })) };
  assert.deepEqual(toCourse(row).regs, { dale: { n: 3, love: 66, off: 0 }, linda: { n: 2, love: 100, off: 0 } });
});

test('the server reads the tournament booking back as whole numbers', () => {
  const row = { course: { state: { reviews: [], tourney: { next: '12', n: 2.7, last: -4 } }, stars: '2', cash: '0', shifts_filed: 4, seed: 5, schema_version: 1, name: 'X', tier: 'muni' },
    holes: MAP.holes.map(h => ({ ord: h.ord, par: h.par, open: h.ord <= 6, condition: { green: 60, fairway: 70 } })) };
  assert.deepEqual(toCourse(row).tourney, { next: 12, n: 2, last: 0, big: 0, bn: 0, bl: 0 });
});

test('a day from a page a version behind is kept: the server plays it again under today\'s rules and files it', async () => {
  const db = memoryDb();
  const course = (await handle({ method: 'GET', sub: 'state', uid: 'u1', query: { seed: '7' } }, db)).json.course;
  const { end, log } = play(course);
  const r = await handle({ method: 'POST', sub: 'shift', uid: 'u1', body: { no: 1, v: CONFIG.version - 1, checksum: end.result.checksum, log } }, db);
  assert.equal(r.status, 200);
  assert.equal(db.shifts.length, 1, 'filed, not refused');
  assert.equal(r.json.course.shiftsFiled, 1);
});

test('the store: a refused day is kept on the device and sent again on the next open; refused twice, it is dropped', async () => {
  const db = memoryDb(), who = { id: 'u1' }, storage = mem();
  let p = page(db, who, storage);
  await p.store.sync();
  const course = p.store.course(), { end } = play(course);
  assert.equal(await p.store.finish(end, [[3, 'cash', 5000]], false), 'held', 'refused once: held');
  assert.equal(p.store.pending(), 1, 'the day is still on the device');
  p = page(db, who, storage);                                   // the next time the page opens
  assert.equal(await p.store.sync(), 'refused', 'refused again: dropped');
  assert.equal(p.store.pending(), 0);
  assert.equal(db.shifts.length, 0);
});

test('the store: a server that is down keeps the day for later', async () => {
  const db = memoryDb(), who = { id: 'u1' }, storage = mem(), w = wire(db, who);
  const down = async (url, o) => (/shift/.test(url) ? { status: 503, json: async () => ({ error: 'database' }) } : w.fetchFn(url, o));
  const store = createStore({ cfg: CONFIG, map: MAP, storage, fetchFn: down, auth: w.auth, randomSeed: () => 5 });
  await store.sync();
  const { end, log } = play(store.course());
  assert.equal(await store.finish(end, log, false), 'offline');
  assert.equal(store.pending(), 1);
});

test('auto save: a new course is kept at once, and the day in progress lives on the device until it is filed', async () => {
  const { createStore, DAY_KEY, KEY } = await import('../store.js');
  const ls = mem(), st = createStore({ cfg: CONFIG, map: MAP, storage: ls, randomSeed: () => 77, fetchFn: () => { throw new Error('no network'); } });
  const c = st.course(); assert.equal(c.seed, 77);
  assert.ok(ls.getItem(KEY), 'a brand new course is written straight away, so a reload finds the same one');
  assert.equal(st.dayOf(), null);
  st.keepDay({ seed: 77, no: 1, tick: 300, log: [[10, 'dir', 3]] });
  assert.deepEqual(st.dayOf(), { seed: 77, no: 1, tick: 300, log: [[10, 'dir', 3]] });
  assert.ok(ls.getItem(DAY_KEY));
  st.dropDay(); assert.equal(st.dayOf(), null);
  st.keepDay({ seed: 77, no: 1, tick: 5, log: [] }); st.reset(); assert.equal(st.dayOf(), null, 'a reset forgets the day too');
});

test('two clubs: the land, the manager and the move are the server\'s own replay, and both clubs come back (the owner, 2026-12-07)', async () => {
  const db = memoryDb(), uid = 'u2c', C = CONFIG.clubs, at = MAP.places.clubhouse;
  await handle({ method: 'GET', sub: 'state', uid, query: { seed: '44' } }, db);
  const row = db.courses.get(uid);
  row.state = { tier: 'tour', records: { tour: C.needTour }, reviews: [] }; row.cash = C.landCost + 500000;
  const start = (await handle({ method: 'GET', sub: 'state', uid, query: {} }, db)).json.course;
  assert.equal(start.land, 'home'); assert.ok(!('away' in start));
  /* walk to the Clubhouse, buy the land, hire a manager, say you are moving, then play the day out */
  const ctx = makeCtx(start, CONFIG, MAP), S = startShift(start, CONFIG, MAP), bot = makeBot(); let did = 0;
  while (!S.done) {
    const near = (S.player.x - at.x) * (S.player.x - at.x) + (S.player.y - at.y) * (S.player.y - at.y) < 2.2;
    if (did === 0) { command(S, 'goto', at.x, at.y); did = 1; }
    else if (did === 1 && near) { command(S, 'buy', 'land', 'links'); command(S, 'buy', 'gm', 'gm'); command(S, 'travel', 1); did = 2; }
    else if (did === 2) bot(S, ctx);
    step(S, ctx);
  }
  const end = endShift(S, ctx, start);
  assert.equal(end.result.travel, 'links'); assert.equal(end.course.land, 'links'); assert.ok(end.course.away.gm >= 1);
  let res = await handle({ method: 'POST', sub: 'shift', uid, body: { no: 1, v: CONFIG.version, log: S.log } }, db);
  assert.equal(res.status, 200, JSON.stringify(res.json));
  assert.deepEqual(res.json.course, end.course);
  let back = (await handle({ method: 'GET', sub: 'state', uid, query: {} }, db)).json.course;
  assert.deepEqual(back, end.course, 'the Links, with the Home Club kept whole');
  assert.equal(db.courses.get(uid).cash, end.course.cash, 'the row is the club you are at');
  /* a page cannot make a second club, or a manager, by saying so: only a replayed purchase does */
  const cheat = memoryDb(); await handle({ method: 'GET', sub: 'state', uid, query: { seed: '44' } }, cheat);
  const plain = (await handle({ method: 'GET', sub: 'state', uid, query: {} }, cheat)).json.course, p0 = play(plain);
  res = await handle({ method: 'POST', sub: 'shift', uid, body: { no: 1, v: CONFIG.version, log: p0.log.concat([[1, 'travel', 1]]), land: 'links', gm: 9, away: end.course.away, legacy: 5 } }, cheat);
  assert.ok(res.status !== 200 || (res.json.course.land === 'home' && !res.json.course.away && res.json.course.gm === 0 && res.json.course.legacy === 0));
  /* a day at the Links, then home again */
  const d = play(back);
  assert.equal(d.end.result.away.land, 'home'); assert.ok(d.end.result.away.managed);
  res = await handle({ method: 'POST', sub: 'shift', uid, body: { no: 2, v: CONFIG.version, log: d.log } }, db);
  assert.equal(res.status, 200, JSON.stringify(res.json));
  back = (await handle({ method: 'GET', sub: 'state', uid, query: {} }, db)).json.course;
  assert.deepEqual(back, d.end.course);
  const c2 = makeCtx(back, CONFIG, MAP), S2 = startShift(back, CONFIG, MAP), b2 = makeBot(); command(S2, 'travel', 1);
  while (!S2.done) { b2(S2, c2); step(S2, c2); }
  const home = endShift(S2, c2, back);
  res = await handle({ method: 'POST', sub: 'shift', uid, body: { no: 3, v: CONFIG.version, log: S2.log } }, db);
  assert.equal(res.status, 200, JSON.stringify(res.json));
  back = (await handle({ method: 'GET', sub: 'state', uid, query: {} }, db)).json.course;
  assert.deepEqual(back, home.course); assert.equal(back.land, 'home'); assert.equal(back.away.land, 'links'); assert.equal(back.away.days, 2);
  assert.ok(JSON.stringify(db.courses.get(uid).state).length < 14000, 'two clubs fit the row');
});

test('the green fee: the server replays the price command and the club comes back at that fee (the owner, 2026-12-09)', async () => {
  const db = memoryDb(), uid = 'fee1', top = CONFIG.price.steps.length - 1 - CONFIG.price.std;
  let course = (await handle({ method: 'GET', sub: 'state', uid, query: { seed: '21' } }, db)).json.course;
  const day = async set => {
    const ctx = makeCtx(course, CONFIG, MAP), S = startShift(course, CONFIG, MAP), bot = makeBot();
    if (set !== undefined) command(S, 'price', set);
    while (!S.done) { bot(S, ctx); step(S, ctx); }
    const end = endShift(S, ctx, course);
    const r = await handle({ method: 'POST', sub: 'shift', uid, body: { no: end.result.no, v: CONFIG.version, checksum: end.result.checksum, log: S.log } }, db);
    assert.equal(r.status, 200); assert.equal(r.json.match, true, 'day ' + end.result.no + ' replays the same');
    assert.deepEqual(r.json.course, end.course);
    course = (await handle({ method: 'GET', sub: 'state', uid, query: {} }, db)).json.course;
    assert.deepEqual(course, end.course, 'and comes back from the database the same');
    return S;
  };
  while (course.shiftsFiled < CONFIG.price.fromDay - 1) await day();
  await day(top);
  assert.equal(course.price, top); assert.equal(db.courses.get(uid).state.price, top);
  const S = await day();
  assert.equal(S.price, top, 'the next day is played at it, on the page and on the server');
  await day(-CONFIG.price.std);
  assert.equal(course.price, -CONFIG.price.std, 'a cheap fee is a negative step, and it is kept');
});

/* WHOSE DAYS THESE ARE (2026-12-22). An account's course is made once, from one seed. A day filed onto a course of another
   seed is replayed as another day, so it must never be sent there. */
const days = async (p, n) => { let c = p.store.course(); for (let i = 0; i < n; i++) { const g = play(c); await p.store.finish(g.end, g.log, false); c = g.end.course; } return c; };

test('the store: a device\'s days are never filed onto an account\'s course of another seed, asked or not', async () => {
  const db = memoryDb(), acct = page(db, { id: 'u1' });
  await acct.store.sync();                                   // the account opened the game once: an empty course on seed 5
  const guest = { id: null }, storage = mem(), p = page(db, guest, storage, 4242), c = await days(p, 2);
  guest.id = 'u1';
  assert.equal(await p.store.sync(), 'ask');
  assert.equal(p.store.where(), 'ask');
  /* they close the page without choosing, and open it again: asked again, and nothing was sent */
  const again = page(db, guest, storage, 1);
  assert.equal(await again.store.sync(), 'ask', 'asked again, not filed');
  /* or they play on with the question open */
  const g = play(again.store.course());
  assert.equal(await again.store.finish(g.end, g.log, false), 'ask');
  assert.equal(db.shifts.length, 0, 'no day of seed 4242 was replayed on seed 5');
  assert.equal(again.store.course().seed, 4242); assert.equal(again.store.course().shiftsFiled, c.shiftsFiled + 1);
});

test('the store: keeping this device\'s course on a played account is said as it is, and filing starts only when the account\'s course is this one', async () => {
  const db = memoryDb(), first = page(db, { id: 'u1' }); await first.store.sync(); await days(first, 1);
  const guest = { id: null }, storage = mem(), p = page(db, guest, storage, 4242); await days(p, 2);
  assert.equal(p.store.where(), 'guest');
  guest.id = 'u1'; await p.store.sync(); assert.equal(p.store.canSave(), false); assert.equal(p.store.choose(false), 'kept');
  assert.equal(p.store.where(), 'kept'); assert.equal(db.courses.get('u1').shifts_filed, 1); assert.equal(db.courses.get('u1').seed, 5);
  /* another account that has never been opened takes the device's course, seed and all, day by day */
  const other = { id: null }, q = page(db, other, mem(), 777), c = await days(q, 2);
  other.id = 'u2';
  assert.equal(await q.store.sync(), 'saved'); assert.equal(q.store.where(), 'account');
  assert.equal(db.courses.get('u2').seed, 777); assert.deepEqual(q.store.course(), c);
});

test('the store: a brand new account whose first word from the page is a finished day still gets this course', async () => {
  const db = memoryDb(), who = { id: 'u1' }, storage = mem(), p = page(db, who, storage, 31337);
  p.net.up = false; assert.equal(await p.store.sync(), 'offline'); assert.equal(p.store.where(), 'device', 'not claimed as saved before the account has answered');
  const a = play(p.store.course()); p.net.up = true;
  assert.equal(await p.store.finish(a.end, a.log, false), 'saved');
  assert.equal(db.courses.get('u1').seed, 31337); assert.deepEqual(p.store.course(), a.end.course);
  assert.equal(p.store.where(), 'account');
});

test('the store: too many unfiled days to file is asked about, never answered with the account\'s older course', async () => {
  const db = memoryDb(), who = { id: 'u1' }, p = page(db, who); await p.store.sync();
  p.net.up = false; await days(p, QUEUE_MAX + 2); p.net.up = true;
  assert.equal(p.store.where(), 'pending');
  const g = play(p.store.course()), n = g.end.course.shiftsFiled;
  assert.equal(await p.store.finish(g.end, g.log, false), 'ask');
  assert.equal(p.store.course().shiftsFiled, n, 'still the device\'s'); assert.deepEqual(p.store.asked(), { device: n, account: 0, same: true });
});

/* AN UNPLAYED ACCOUNT TAKES THE DEVICE'S COURSE (2026-12-22, supabase/203): the seed is all that is sent, then the days are
   filed and replayed as any others. */
const adoptAs = (db, uid, body, method = 'POST', query = {}) => handle({ method, sub: 'adopt', uid, query, body }, db);
/* an account opened once and never played (seed 5), and a device that signs in to it with n days of seed 4242 */
async function unplayed(n, opts = {}) {
  const db = memoryDb(); await page(db, { id: 'u1' }).store.sync();
  const guest = { id: null }, storage = mem(), w = wire(db, guest), hit = { adopt: null };
  const fetchFn = async (url, o) => (hit.adopt && /adopt/.test(url) ? hit.adopt(url, o) : w.fetchFn(url, o));
  const make = () => createStore({ cfg: CONFIG, map: MAP, storage, fetchFn, auth: w.auth, randomSeed: () => 4242 });
  const store = make(), c = await days({ store }, n); guest.id = 'u1';
  if (!opts.quiet) { assert.equal(await store.sync(), 'ask'); }
  return { db, store, make, storage, net: w.net, hit, c, send: w.fetchFn };
}

test('the route: adopt gives an unplayed account the new course of that seed, exactly as a first visit makes it', async () => {
  const db = memoryDb(); await handle({ method: 'GET', sub: 'state', uid: 'u1', query: { seed: '5' } }, db);
  const r = await adoptAs(db, 'u1', { seed: 77, cash: 999999, stars: 5, course: { cash: 1 }, holes: [] });
  assert.equal(r.status, 200); assert.deepEqual(r.json.course, newCourse(CONFIG, MAP, 77), 'nothing but the seed is read');
  await handle({ method: 'GET', sub: 'state', uid: 'u2', query: { seed: '77' } }, db);
  assert.deepEqual({ ...db.courses.get('u1'), id: 0 }, { ...db.courses.get('u2'), id: 0 }, 'the same row a first visit makes');
  const writes = db.writes; assert.equal((await adoptAs(db, 'u1', { seed: 77 })).status, 200); assert.equal(db.writes, writes, 'the same seed again writes nothing');
});

test('the route: adopt never touches a course with a day filed, and refuses a guest, a bad seed and a GET', async () => {
  const db = memoryDb(), p = page(db, { id: 'u1' }); await p.store.sync(); await days(p, 1);
  const before = JSON.stringify(db.courses.get('u1')), writes = db.writes;
  for (const seed of [77, 5]) {
    const r = await adoptAs(db, 'u1', { seed });
    assert.equal(r.status, 409); assert.deepEqual(r.json.course, p.store.course(), 'and says what is stored');
  }
  assert.equal((await adoptAs(db, null, { seed: 77 })).status, 401);
  for (const b of [null, {}, { seed: null }, { seed: '77' }, { seed: 1.5 }, { seed: 4294967296 }, { seed: [] }]) assert.equal((await adoptAs(db, 'u1', b)).status, 400, JSON.stringify(b));
  assert.equal((await adoptAs(db, 'u1', null, 'GET')).status, 405);
  assert.equal(JSON.stringify(db.courses.get('u1')), before); assert.equal(db.writes, writes);
  /* 203 not run yet: the database has no such function */
  assert.equal((await adoptAs({ adopt: async () => { throw new Error('db 404'); } }, 'u1', { seed: 77 })).status, 503);
});

test('the route: a day that says it is of another seed is never filed', async () => {
  const db = memoryDb(), c = (await handle({ method: 'GET', sub: 'state', uid: 'u1', query: { seed: '7' } }, db)).json.course, a = play(c);
  const send = seed => handle({ method: 'POST', sub: 'shift', uid: 'u1', query: { seed }, body: { no: 1, v: CONFIG.version, log: a.log } }, db);
  const r = await send('8'); assert.equal(r.status, 409); assert.equal(r.json.course.seed, 7); assert.equal(db.shifts.length, 0);
  assert.equal((await send('7')).status, 200);
});

test('the store: keeping this device\'s course on an unplayed account makes it the account\'s, day by day', async () => {
  const { db, store, net, c } = await unplayed(2);
  assert.equal(store.canSave(), true);
  assert.equal(store.choose(false), 'sending'); assert.equal(store.where(), 'pending', 'not said to be saved before it is');
  const from = net.calls.length;
  assert.equal(await store.sync(), 'saved');
  assert.deepEqual(net.calls.slice(from), ['GET state', 'POST adopt', 'POST shift', 'POST shift']);
  assert.equal(store.where(), 'account'); assert.equal(store.pending(), 0); assert.equal(store.keptHere(), false); assert.deepEqual(store.course(), c);
  const row = db.courses.get('u1'); assert.equal(row.seed, 4242); assert.equal(row.shifts_filed, 2); assert.equal(row.cash, c.cash); assert.ok(db.shifts.every(x => x.verified === 'replay'));
  /* a second device gets it, and the next day is filed as usual */
  const other = page(db, { id: 'u1' }, mem(), 9); assert.equal(await other.store.sync(), 'saved'); assert.deepEqual(other.store.course(), c);
  const g = play(store.course()); assert.equal(await store.finish(g.end, g.log, false), 'saved'); assert.equal(db.shifts.length, 3);
});

test('the store: an adopt that does not go through changes nothing here, and is sent again', async () => {
  const { db, store, make, net, hit, c } = await unplayed(2);
  store.choose(false);
  const still = (s, n) => { assert.equal(s.course().seed, 4242); assert.equal(s.pending(), n); assert.equal(s.where(), 'pending'); assert.equal(s.asked(), null); assert.equal(db.shifts.length, 0); };
  net.up = false; assert.equal(await store.sync(), 'offline'); still(store, 2); net.up = true;
  hit.adopt = async () => { throw new Error('dropped'); }; assert.equal(await store.sync(), 'offline'); still(store, 2);
  for (const status of [503, 404, 500]) { hit.adopt = async () => ({ status, json: async () => ({ error: 'x' }) }); assert.equal(await store.sync(), 'later'); still(store, 2); }
  hit.adopt = async () => ({ status: 200, json: async () => { throw new Error('not json'); } }); assert.equal(await store.sync(), 'later'); still(store, 2);
  hit.adopt = async () => ({ status: 401, json: async () => ({}) }); assert.equal(await store.sync(), 'signedout'); still(store, 2);
  assert.deepEqual(store.course(), c);
  /* a day played meanwhile is kept with the rest */
  hit.adopt = async () => ({ status: 503, json: async () => ({}) });
  const g = play(store.course()); assert.equal(await store.finish(g.end, g.log, false), 'later'); still(store, 3);
  /* the page opens again with the server back: nothing is asked twice, and it goes */
  hit.adopt = null; const again = make();
  assert.equal(await again.sync(), 'saved'); assert.equal(again.where(), 'account'); assert.equal(db.shifts.length, 3); assert.deepEqual(again.course(), g.end.course);
});

test('the store: an adopt whose answer was lost is picked up from the account', async () => {
  const { db, store, hit, send, c } = await unplayed(1);
  store.choose(false);
  hit.adopt = async (u, o) => { await send(u, o); throw new Error('the answer was lost'); };
  assert.equal(await store.sync(), 'offline'); assert.equal(db.courses.get('u1').seed, 4242);
  assert.equal(await store.sync(), 'saved'); assert.equal(store.where(), 'account'); assert.equal(db.shifts.length, 1); assert.deepEqual(store.course(), c);
});

test('the store: an account played on before the adopt is never replaced: it is asked about again', async () => {
  for (const late of [false, true]) {
    const { db, store, hit, send, c } = await unplayed(2);
    store.choose(false);
    const phone = page(db, { id: 'u1' }); await phone.store.sync();
    /* the other device files its day before this one asks (late: between its question and its adopt) */
    if (late) hit.adopt = async (u, o) => { await days(phone, 1); return send(u, o); }; else await days(phone, 1);
    assert.equal(await store.sync(), 'ask');
    assert.equal(store.canSave(), false); assert.deepEqual(store.asked(), { device: 2, account: 1, same: false });
    assert.equal(db.courses.get('u1').seed, 5); assert.equal(db.shifts.length, 1); assert.deepEqual(store.course(), c);
    assert.equal(store.choose(false), 'kept'); assert.equal(store.where(), 'kept');
  }
});

test('the store: a course with more days than the queue holds, or one restored from a backup, is kept here and nothing is sent', async () => {
  const long = await unplayed(QUEUE_MAX + 2);
  assert.equal(long.store.canSave(), false); assert.equal(long.store.choose(false), 'kept'); assert.equal(long.store.where(), 'kept');
  /* start over on the account, then restore: its days are gone */
  const { db, store, net, c } = await unplayed(2);
  assert.equal(store.choose(true), 'saved'); assert.equal(store.course().seed, 5);
  store.restore(0); assert.deepEqual(store.course(), c); assert.equal(store.where(), 'kept');
  assert.equal(await store.sync(), 'kept'); assert.ok(!net.calls.includes('POST adopt')); assert.equal(db.courses.get('u1').seed, 5);
});
test('a stored course from before the three steps comes over on the server exactly as on the device, once (2026-12-22)', async () => {
  const db = memoryDb(), at = b => handle(Object.assign({ uid: 'old', query: { seed: '7' } }, b), db);
  await at({ method: 'GET', sub: 'state' });
  const row = await db.open('old', 7, []), st = { staff: { clerk: 7, starter: true, marshal: 4 }, crew: { marshal: { name: 'Mo K.', look: 3, hus: 3, foc: 3, cha: 3, gro: 3, hcp: 12, pot: 6, fee: 210, up: '', down: '' } }, pools: { marshal: { c: [1, 2, 3] } }, work: { marshal: 3 } };
  const stored = JSON.parse(JSON.stringify(row)); stored.course.state = st; stored.course.cash = 40;
  const c = toCourse(stored), again = toCourse(stored); assert.deepEqual(c, again); assert.deepEqual(stored.course.state, st, 'the row itself is not touched');
  assert.deepEqual(c.staff, { clerk: 3, starter: 1 }); assert.ok(c.cash > 40 && c.news && c.news.gone && c.news.steps); assert.ok(!c.crew.marshal && !c.pools.marshal && !c.work.marshal);
  /* the same save on a device, through the page's own reader */
  const dev = migrateCourse(Object.assign(unstaffed(CONFIG, MAP, 7), { rules: undefined, cash: 40 }, JSON.parse(JSON.stringify(st))), CONFIG, MAP); assert.equal(dev.cash, c.cash); assert.deepEqual(dev.staff, c.staff); assert.deepEqual(dev.news, c.news);
  /* filed once, it is kept with its mark, and the money does not come back twice */
  const p = play(c), kept = toCourse({ course: Object.assign({}, stored.course, { cash: p.end.course.cash, shifts_filed: 1, state: JSON.parse(JSON.stringify(p.end.course)) }), holes: stored.holes }); assert.equal(kept.cash, p.end.course.cash); assert.equal(kept.news, undefined); assert.deepEqual(kept.staff, p.end.course.staff);
});
test('a stored course from before places had steps comes over on the server exactly as on the device, once (2026-12-22)', async () => {
  const db = memoryDb(); await handle({ method: 'GET', sub: 'state', uid: 'old2', query: { seed: '7' } }, db);
  const row = await db.open('old2', 7, []);
  for (const rules of [undefined, 43]) {
    const st = { rules, staff: rules ? { clerk: 2 } : { clerk: 7, marshal: 4 }, levels: { boots: 4, my_cart: 2, starter: 5, shop: 6, clubhouse: 2, snack_shack: 7, putting_green: 3, driving_range: 4, hole_1: 10, hole_4: 5, hole_6: 2, shed: 3 }, shapes: { 2: '1:0' }, unlocks: { cart_barn: 'done', putting_green: 'done', snack_shack: 'done', driving_range: 'done' } };
    const stored = JSON.parse(JSON.stringify(row)); stored.course.state = JSON.parse(JSON.stringify(st)); stored.course.cash = 40;
    const c = toCourse(stored), again = toCourse(stored); assert.deepEqual(c, again); assert.deepEqual(stored.course.state, JSON.parse(JSON.stringify(st)), 'the row itself is not touched');
    const dev = migrateCourse(Object.assign(unstaffed(CONFIG, MAP, 7), { cash: 40 }, JSON.parse(JSON.stringify(Object.assign({}, st, { rules: rules || 0 })))), CONFIG, MAP);
    for (const k of ['cash', 'levels', 'staff', 'news', 'rules']) assert.deepEqual(c[k], dev[k], k); assert.equal(c.shapes, undefined); assert.equal(dev.shapes, undefined); assert.ok(c.news.merged && c.cash > 40);
    /* the same first day on both, and filed once it does not pay twice */
    const p = play(c), q = play(dev); assert.equal(p.end.result.checksum, q.end.result.checksum);
    const kept = toCourse({ course: Object.assign({}, stored.course, { cash: p.end.course.cash, shifts_filed: 1, state: JSON.parse(JSON.stringify(p.end.course)) }), holes: stored.holes }); assert.equal(kept.cash, p.end.course.cash); assert.equal(kept.news, undefined); assert.deepEqual(kept.levels, p.end.course.levels);
  }
});

test('signature holes: the server keeps what its own replay bought, and a course stored before them reads back with none', async () => {
  const db = memoryDb(), row = { course: { state: { rules: CONFIG.economy.merged.rules, reviews: [], sig: { own: [4, 4, 99], ord: 6, left: 2 } }, stars: '4', cash: '90', shifts_filed: 3, seed: 5, schema_version: 1, name: 'X', tier: 'muni' },
    holes: newCourse(CONFIG, MAP, 5).holes.map(h => ({ ord: h.ord, par: h.par, open: h.open, condition: { green: h.green, fairway: h.fairway } })) };
  const c = toCourse(row); assert.deepEqual(c.sig, { own: [4], ord: 6, left: 2 });
  delete row.course.state.sig; const old = toCourse(row); assert.deepEqual(old.sig, { own: [], ord: 0, left: 0 }); assert.deepEqual(migrateCourse(JSON.parse(JSON.stringify(old)), CONFIG, MAP).sig, old.sig, 'the page and the server agree');
  /* filed through the route, it comes back as the replay left it */
  const call = (method, sub, body) => handle({ method, sub, uid: 'sig', query: { seed: '7' }, body }, db);
  const first = (await call('GET', 'state')).json.course; let sent = null; const real = db.file; db.file = (uid, r) => { sent = r; return real.call(db, uid, r); };
  const { end, log } = play(first), out = await call('POST', 'shift', { no: 1, v: CONFIG.version, checksum: end.result.checksum, log });
  assert.equal(out.json.match, true); assert.deepEqual(sent.state.sig, end.course.sig);
});

test('a day played on version 46 still files: its decision and its signature hole are played again, and the hole keeps the name it was sold under', async () => {
  const c = newCourse(CONFIG, MAP, 5), G = CONFIG.economy.signature; Object.assign(c, { tier: 'tour', stars: 4.7, shiftsFiled: 200, days: 200, take: 20000, cash: 900000, miles: CONFIG.milestones.list.map(m => m.id) });
  for (const h of c.holes) { h.open = true; h.green = 88; c.unlocks['hole_' + h.ord] = 'done'; c.levels['hole_' + h.ord] = 4; } for (const r of ['clerk', 'starter', 'greenskeeper']) c.staff[r] = 3;
  c.sits = { seen: CONFIG.situations.list.filter(x => x.id !== 'wedding').map(x => [x.id, 200]) }; c.sig = { own: [3], ord: 0, left: 0 };
  const row = () => ({ course: { state: JSON.parse(JSON.stringify(c)), stars: '4.7', cash: '900000', shifts_filed: c.shiftsFiled, seed: c.seed, schema_version: 1, name: c.name, tier: 'tour' }, holes: c.holes.map(h => ({ ord: h.ord, par: h.par, open: h.open, condition: { green: h.green, fairway: h.fairway } })) });
  let start = toCourse(row()); for (let n = 200; n < 230 && (startShift(start, CONFIG, MAP).sit || {}).id !== 'wedding'; n++) { c.shiftsFiled = n; start = toCourse(row()); }
  const ctx = makeCtx(start, CONFIG, MAP), S = startShift(start, CONFIG, MAP), at = MAP.places.hole_7; assert.equal(S.sit.id, 'wedding'); command(S, 'choose', 1);
  while (S.phase !== 'after') step(S, ctx); assert.equal(S.sit.pick, 1); for (let i = 0; i < 1200 && Math.hypot(S.player.x - at.x, S.player.y - at.y) > 1; i++) { if (!S.player.go) command(S, 'goto', at.x, at.y); step(S, ctx); }
  command(S, 'buy', 'sig', 'hole_7'); step(S, ctx); assert.equal(S.sig.ord, 7); command(S, 'end'); while (!S.done) step(S, ctx);
  for (const v of [46, CONFIG.version]) {
    let sent = null; const db = { open: async () => row(), file: async (uid, r) => { sent = r; return { filed: true }; } };
    const out = await handle({ method: 'POST', sub: 'shift', uid: 'old', query: { seed: String(c.seed) }, body: { no: start.shiftsFiled + 1, v, log: S.log } }, db);
    assert.equal(out.status, 200, JSON.stringify(out.json)); const sig = sent.state.sig; assert.equal(sig.ord, 7);
    const old = sigName(CONFIG, c.seed, 'home', 7, { own: [7], ord: 0 }); assert.ok(G.was.includes(old)); assert.equal(sigName(CONFIG, c.seed, 'home', 7, sig) === old, v === 46); assert.ok(G.was.includes(sigName(CONFIG, c.seed, 'home', 3, sig)));
  }
});

test('a day played on version 47 still loads and files: a tournament booked at its old price is booked at today\'s, and the card and the server agree', async () => {
  const c = newCourse(CONFIG, MAP, 5); Object.assign(c, { tier: 'tour', stars: 4.7, shiftsFiled: 200, days: 200, take: 20000, cash: 900000, miles: CONFIG.milestones.list.map(m => m.id) });
  for (const h of c.holes) { h.open = true; h.green = 88; c.unlocks['hole_' + h.ord] = 'done'; } for (const r of ['clerk', 'starter', 'greenskeeper']) c.staff[r] = 3;
  const row = () => ({ course: { state: JSON.parse(JSON.stringify(c)), stars: '4.7', cash: '900000', shifts_filed: c.shiftsFiled, seed: c.seed, schema_version: 1, name: c.name, tier: 'tour' }, holes: c.holes.map(h => ({ ord: h.ord, par: h.par, open: h.open, condition: { green: h.green, fairway: h.fairway } })) });
  const start = toCourse(row()), ctx = makeCtx(start, CONFIG, MAP), S = startShift(start, CONFIG, MAP), at = MAP.places.clubhouse;
  while (S.phase !== 'after') step(S, ctx); for (let i = 0; i < 1200 && Math.hypot(S.player.x - at.x, S.player.y - at.y) > 1; i++) { if (!S.player.go) command(S, 'goto', at.x, at.y); step(S, ctx); }
  command(S, 'buy', 'tourney', 'host'); step(S, ctx); assert.equal(S.tourney.next, 202); command(S, 'end'); while (!S.done) step(S, ctx);
  let sent = null; const db = { open: async () => row(), file: async (uid, r) => { sent = r; return { filed: true }; } };
  const out = await handle({ method: 'POST', sub: 'shift', uid: 'old', query: { seed: String(c.seed) }, body: { no: 201, v: 47, log: S.log } }, db);
  assert.equal(out.status, 200, JSON.stringify(out.json)); assert.equal(sent.state.tourney.next, 202);
  const morning = startShift(toCourse(Object.assign(row(), { course: Object.assign(row().course, { state: sent.state, shifts_filed: 201 }) })), CONFIG, MAP); assert.equal(morning.event, 'tourney'); assert.ok(morning.entry > 0 && morning.tally.gate > 0);
});

/* A LOST ANSWER (2026-12-24). The server files a day, its answer never arrives, and the day stays in the device's queue. */
const lost = async (db, who, storage, seed) => {   // day 1 filed, its answer lost
  const p = page(db, who, storage, seed); await p.store.sync(); p.net.lose = 1;
  const g = play(p.store.course()); assert.equal(await p.store.finish(g.end, g.log, false), 'offline');
  assert.equal(db.courses.get(who.id).shifts_filed, 1, 'the server has it'); assert.equal(p.store.pending(), 1, 'and the device does not know');
  return Object.assign(p, { one: g });
};
/* another day of the same number: nobody at the counter till the gates close, so its log and its checksum are not the bot's */
const playOther = course => {
  const ctx = makeCtx(course, CONFIG, MAP), S = startShift(course, CONFIG, MAP), bot = makeBot();
  while (S.phase !== 'after') step(S, ctx);
  while (!S.done) { bot(S, ctx); step(S, ctx); }
  return { end: endShift(S, ctx, course), log: S.log };
};

test('a lost answer, then the next day offline: both days are on the account once, and nothing is asked', async () => {
  for (const how of ['reload', 'finish']) {
    const db = memoryDb(), who = { id: 'u1' }, storage = mem(), p = await lost(db, who, storage);
    p.net.up = false; const two = play(p.store.course()); assert.equal(await p.store.finish(two.end, two.log, false), 'offline');
    assert.equal(p.store.pending(), 2);
    let q = p, last = two;
    if (how === 'reload') { q = page(db, who, storage); assert.equal(await q.store.sync(), 'saved'); }
    else { p.net.up = true; last = play(p.store.course()); assert.equal(await p.store.finish(last.end, last.log, false), 'saved'); }
    assert.equal(q.store.asked(), null); assert.equal(q.store.pending(), 0); assert.equal(q.store.where(), 'account');
    assert.deepEqual(db.shifts.map(x => x.no), how === 'reload' ? [1, 2] : [1, 2, 3], 'each day once');
    assert.deepEqual(q.store.course(), last.end.course); assert.equal(q.store.backups().length, 0, 'nothing was replaced');
    const n = q.net.calls.length; assert.equal(await q.store.sync(), 'saved'); assert.deepEqual(q.net.calls.slice(n), ['GET state'], 'and nothing is sent again');
  }
});

test('a lost answer, then the same day sent again: it is known, not filed twice, and called saved', async () => {
  const db = memoryDb(), who = { id: 'u1' }, storage = mem(), p = await lost(db, who, storage);
  const again = await handle({ method: 'POST', sub: 'shift', uid: 'u1', query: { seed: '5' }, body: { no: 1, v: p.one.end.result.v, checksum: p.one.end.result.checksum, log: p.one.log } }, db);
  assert.equal(again.status, 409); assert.equal(again.json.filed, true);
  const q = page(db, who, storage); assert.equal(await q.store.sync(), 'saved');
  assert.equal(q.store.pending(), 0); assert.equal(db.shifts.length, 1); assert.deepEqual(q.store.course(), p.one.end.course); assert.equal(q.store.backups().length, 0);
  /* the answer to the second try can be lost as well */
  p.net.lose = 1; assert.equal(await p.store.sync(), 'offline'); assert.equal(p.store.pending(), 1); assert.equal(await p.store.sync(), 'saved'); assert.equal(db.shifts.length, 1);
});

test('the same day number with another log is asked about, and neither course is lost', async () => {
  for (const ahead of [0, 1]) {   // the account at the same day, or one further on
    const db = memoryDb(), who = { id: 'u1' }, storage = mem(), p = page(db, who, storage), other = page(db, who);
    await p.store.sync(); await other.store.sync(); p.net.up = false;
    const mine = playOther(p.store.course()); assert.equal(await p.store.finish(mine.end, mine.log, false), 'offline');
    const c = await days(other, 1 + ahead); assert.notEqual(db.shifts[0].checksum, mine.end.result.checksum);
    const q = page(db, who, storage); assert.equal(await q.store.sync(), 'ask');
    assert.deepEqual(q.store.asked(), { device: 1, account: 1 + ahead, same: false }); assert.deepEqual(q.store.course(), mine.end.course, 'not replaced without asking'); assert.equal(q.store.pending(), 1);
    const again = page(db, who, storage); assert.equal(await again.store.sync(), 'ask', 'asked again on the next load');
    assert.equal(again.store.choose(true), 'saved'); assert.deepEqual(again.store.course(), c); assert.deepEqual(again.store.backups()[0].course, mine.end.course, 'the day the account never took is in Older courses');
    assert.equal(q.store.choose(false), 'kept'); assert.deepEqual(q.store.course(), mine.end.course);
    assert.equal(db.shifts.length, 1 + ahead);
  }
});

test('a lost answer, then the next day played on a second device', async () => {
  /* the first device has only the day the account has: it takes the newer course, with no question */
  let db = memoryDb(); const who = { id: 'u1' }; let storage = mem(); await lost(db, who, storage);
  let two = page(db, who), c = null; await two.store.sync(); assert.equal(two.store.course().shiftsFiled, 1); c = await days(two, 1);
  let q = page(db, who, storage); assert.equal(await q.store.sync(), 'server'); assert.equal(q.store.asked(), null); assert.equal(q.store.pending(), 0); assert.equal(q.store.where(), 'account'); assert.deepEqual(q.store.course(), c); assert.equal(db.shifts.length, 2);
  /* it played its own day 2 as well: the first day is known, and the second is a real difference */
  db = memoryDb(); storage = mem(); const p = await lost(db, who, storage); p.net.up = false; const mine = playOther(p.store.course()); await p.store.finish(mine.end, mine.log, false);
  two = page(db, who); await two.store.sync(); c = await days(two, 1);
  q = page(db, who, storage); assert.equal(await q.store.sync(), 'ask'); assert.deepEqual(q.store.asked(), { device: 2, account: 2, same: false }); assert.equal(q.store.pending(), 1); assert.deepEqual(q.store.course(), mine.end.course);
  assert.equal(q.store.choose(true), 'saved'); assert.deepEqual(q.store.course(), c); assert.deepEqual(q.store.backups()[0].course, mine.end.course); assert.equal(db.shifts.length, 2);
});

test('a day that cannot be told apart is asked about as before: other rules, or a database that does not say', async () => {
  for (const break_ of [db => { db.filed = async () => { throw new Error('db 403'); }; }, db => { db.shifts[0].v--; }]) {
    const db = memoryDb(), who = { id: 'u1' }, storage = mem(), p = await lost(db, who, storage);
    p.net.up = false; const two = play(p.store.course()); await p.store.finish(two.end, two.log, false); break_(db);
    const q = page(db, who, storage); assert.equal(await q.store.sync(), 'ask'); assert.equal(q.store.pending(), 2); assert.deepEqual(q.store.course(), two.end.course); assert.equal(db.shifts.length, 1);
  }
});

test('the filed day is read by its key, with the service role, and nothing is written', async () => {
  const seen = [], db = supabaseDb({ SUPABASE_URL: 'https://x.test/', SUPABASE_SERVICE_ROLE: 'k' }, async (u, o) => { seen.push([o.method, u]); return { ok: true, json: async () => [{ checksum: 'abcd1234', config_version: 9 }] }; });
  assert.deepEqual(await db.filed('c-1', 4), { checksum: 'abcd1234', config_version: 9 });
  assert.deepEqual(seen, [['GET', 'https://x.test/rest/v1/course_shifts?select=checksum,config_version&course_id=eq.c-1&shift_no=eq.4']]);
  assert.match(fs.readFileSync(new URL('../../supabase/187_course.sql', import.meta.url), 'utf8'), /grant select, insert, update, delete on public\.course_courses, public\.course_holes, public\.course_shifts to service_role/, 'the server may read it');
});
