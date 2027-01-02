#!/usr/bin/env node
/* Run The Pub: saves in a real browser, signed in (the owner, 2026-12-02: "When I refresh my screen, the
 * game started over").
 *
 * The page runs as it ships. The site's account script is stood in for by a signed in RTG_AUTH, and every
 * /api/bar/ call is answered by the real route logic (functions/_bar/api.js) over the in-memory database, so
 * this is the whole save path short of Supabase itself.
 *
 *   1. A phone with a bar at night 9 (an older save) signs in to an account whose bar is younger. It is asked,
 *      not swapped; a refresh asks again and the bar is still night 9; keeping it moves it into the account.
 *   2. The reverse: an account further on than a new phone loads on that phone with no question.
 *
 *   3. The daily gift: the button lights up, opening it puts the cash in the pub, a refresh keeps it, the seventh day's
 *      piece is on you at once, and the night it was opened in files to the same bar on the server.
 *   4. A database without the gifts, and a guest: no button for the first, a sign in for the second.
 *   6. THE LOOK PANEL ON THE HOME, by real taps on a phone, upright and sideways (the owner, 2026-12-25: "It won't let me click on any of the
 *      customizations for my character"). A pub before its night, and one left after close: hair, a beard and a top go on at the tap, and are still
 *      on after a refresh. In the middle of a night nothing can be changed, and a tap says so.
 *
 *   7. What is bought before opening follows the account to another phone, that night is filed with it, and the answer never shuts a shop that is open.
 *   5. A pub with a drink of its own waits for that drink's rules at sign in, on another slot, when an older pub is brought back, and on a kept night.
 *
 *   node bar/test/check-saves-browser.mjs */
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';
import { CONFIG } from '../config.js';
import { newBar, makeCtx, startNight, step, command, midSum } from '../sim.js';
import { makeBot } from '../bot.js';
import { handle } from '../../functions/_bar/api.js';
import { memoryDb } from '../../functions/_bar/db-supabase.js';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); }
catch (_) { for (const p of ['/opt/node22/lib/node_modules/playwright', '/root/node-tools/node_modules/playwright']) { try { ({ chromium } = require(p)); break; } catch (e) {} } }
if (!chromium) { console.error('playwright is not installed'); process.exit(2); }

const problems = [];
const ok = (cond, what) => { if (!cond) problems.push(what); return cond; };
const s = await serve(0);
const base = 'http://localhost:' + s.port + '/bar/?play';   /* past the home: this check is about which pub loads */
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const UID = 'owner-1';

/* a signed in account, standing in for /arcade/auth.js */
const AUTH = `window.RTG_AUTH = { state: () => ({ signedIn: true, resolved: true, userId: '${UID}', name: 'Owner' }), token: () => 'test-token', onChange: (f) => { setTimeout(() => f({ signedIn: true, resolved: true, userId: '${UID}' }), 0); return () => {}; } };`;
async function open(db, storage, how = {}) {
  const context = await browser.newContext({ viewport: how.size || { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  if (storage) await context.addInitScript((kv) => { if (!sessionStorage.getItem('seeded')) { for (const k in kv) localStorage.setItem(k, kv[k]); sessionStorage.setItem('seeded', '1'); } }, storage);
  await context.route(/cdn\.jsdelivr\.net|supabase\.co/, r => r.abort());
  await context.route(/\/arcade\/auth-ui\.js/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await context.route(/\/arcade\/auth\.js/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: how.guest ? AUTH.replaceAll('signedIn: true', 'signedIn: false') : AUTH }));
  /* the save route: the real logic over the in-memory database */
  await context.route(/\/api\/bar\//, async (route) => {
    const req = route.request(), u = new URL(req.url()), sub = u.pathname.replace(/^\/api\/bar\//, '');
    const auth = req.headers()['authorization'] || '';
    const r = await handle({ method: req.method(), sub, query: Object.fromEntries(u.searchParams), body: req.postData() ? JSON.parse(req.postData()) : null, uid: auth === 'Bearer test-token' ? UID : null }, db);
    await route.fulfill({ status: r.status, contentType: 'application/json', body: r.json === null ? '' : JSON.stringify(r.json) });
  });
  if (how.route) await how.route(context);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message)));
  await page.goto(how.home ? base.replace('?play', '') : base, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__bar && window.__bar.state(), null, { timeout: 90000 }); await page.waitForTimeout(800);
  return { context, page, errors };
}
const night = (page) => page.evaluate(() => window.__bar.state().no);
const asked = (page) => page.waitForFunction(() => document.getElementById('choose').classList.contains('on'), null, { timeout: 15000 }).then(() => true, () => false);

/* 1. the owner's case */
{
  const db = memoryDb();
  /* the account already has a young bar: night 2 */
  await handle({ method: 'GET', sub: 'state', query: { seed: '900' }, uid: UID }, db);
  db.bars.get(UID).bar = { ...newBar(CONFIG, 900), night: 2, cash: 150 }; db.bars.get(UID).filed = 1;
  /* and the phone has an older save at night 9 */
  const old = { ...newBar(CONFIG, 901), night: 9, cash: 1800 };
  const { context, page, errors } = await open(db, { 'rtbar.v1': JSON.stringify(old) });
  ok(await asked(page), 'signing in with a younger account bar did not ask which bar to keep');
  ok(await night(page) === 9, 'the phone\'s night 9 bar was swapped before anyone was asked (night ' + await night(page) + ')');
  ok(await page.evaluate(() => /Night 9/.test(document.getElementById('chooseBtns').textContent) && /Night 2/.test(document.getElementById('chooseBtns').textContent)), 'the card does not show both bars');
  /* a refresh: still night 9, still asked */
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.__bar && window.__bar.state(), null, { timeout: 30000 }); await page.waitForTimeout(800);
  ok(await asked(page), 'after a refresh the question was not asked again');
  ok(await night(page) === 9, 'after a refresh the bar started over (night ' + await night(page) + ')');
  /* keep it: the account takes it */
  await page.click('#chooseBtns [data-keep="mine"]');
  await page.waitForFunction(() => !document.getElementById('choose').classList.contains('on'), null, { timeout: 15000 }).catch(() => {});
  ok(db.bars.get(UID).bar.night === 9, 'keeping the phone\'s bar did not move it into the account (account night ' + db.bars.get(UID).bar.night + ')');
  ok(await night(page) === 9, 'after keeping it the bar is not night 9');
  /* and a refresh now is quiet: the account and the phone agree */
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.__bar && window.__bar.state(), null, { timeout: 30000 }); await page.waitForTimeout(800);
  await page.waitForTimeout(1500);
  ok(!(await page.evaluate(() => document.getElementById('choose').classList.contains('on'))), 'asked again after the choice was made');
  ok(await night(page) === 9, 'after the choice a refresh did not keep night 9');
  ok(await page.evaluate(() => window.__bar.movieShown()) === 0, 'the opening played over a night 9 bar');
  ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '));
  await context.close();
}

/* 2. the reverse: the account is further on than a new phone */
{
  const db = memoryDb();
  await handle({ method: 'GET', sub: 'state', query: { seed: '910' }, uid: UID }, db);
  db.bars.get(UID).bar = { ...newBar(CONFIG, 910), night: 6, cash: 1200 }; db.bars.get(UID).filed = 5;
  const { context, page, errors } = await open(db, null);
  await page.waitForFunction(() => window.__bar.state().no === 6, null, { timeout: 15000 }).catch(() => {});
  ok(await night(page) === 6, 'a new phone did not load the account\'s night 6 bar (night ' + await night(page) + ')');
  ok(!(await page.evaluate(() => document.getElementById('choose').classList.contains('on'))), 'a new phone was asked a question it did not need');
  /* the opening is for a brand new bar: a new phone signing in to a bar further on never plays it, even for a moment */
  await page.waitForTimeout(4500);
  ok(await page.evaluate(() => window.__bar.movieShown()) === 0, 'the opening played on a new phone whose account bar is on night 6');
  ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '));
  await context.close();
}

/* 3. the daily gift, days 6 and 7 */
{
  const db = memoryDb(), G = CONFIG.gift, until = (page, f, a) => page.waitForFunction(f, a, { timeout: 30000 }).then(() => true, () => false);
  await handle({ method: 'GET', sub: 'state', query: { seed: '920' }, uid: UID }, db);
  const row = db.bars.get(UID); row.bar = { ...newBar(CONFIG, 920), night: 6, cash: 500 }; row.filed = 5;
  for (let i = 0; i < G.days - 2; i++) { await handle({ method: 'POST', sub: 'gift', query: {}, body: { seed: 920 }, uid: UID }, db); db.day++; }
  const start = 500 + (G.days - 2) * G.cash[0], piece = G.pieces[0].split(':');
  const { context, page, errors } = await open(db, null, { home: true });
  ok(await until(page, () => document.getElementById('hGiftBtn').classList.contains('ready')), 'a gift was ready and the button did not say so');
  ok(await until(page, (n) => window.__bar.summary().cash === n, start), 'the gifts this pub was owed were not in it: ' + await page.evaluate(() => window.__bar.summary().cash) + ', not ' + start);
  ok(await page.evaluate(() => document.getElementById('hSheet').hidden), 'the gift panel opened by itself');
  ok(await page.evaluate(() => { const r = document.getElementById('hGiftBtn').getBoundingClientRect(); return r.width >= 44 && r.height >= 44; }), 'the gift button is under 44 px');
  await page.click('#hGiftBtn'); await page.click('[data-gift="open"]');
  ok(await until(page, (n) => window.__bar.summary().cash === n, start + G.cash[0]), 'opening a gift did not put its cash in the pub');
  ok(await until(page, () => !!document.querySelector('.gSaid') && !document.querySelector('[data-gift="open"]')), 'an opened gift can be opened again');
  await page.reload({ waitUntil: 'load' });
  ok(await until(page, (n) => window.__bar && window.__bar.state() && window.__bar.summary().cash === n, start + G.cash[0]), 'after a refresh the gift was gone, or there twice');
  ok(await until(page, () => { const b = document.getElementById('hGiftBtn'); return !b.hidden && !b.classList.contains('ready'); }), 'the button still says a gift is ready after it was opened');
  /* the next day: the last of the round */
  db.day++; await page.reload({ waitUntil: 'load' });
  ok(await until(page, () => window.__bar && window.__bar.state() && document.getElementById('hGiftBtn').classList.contains('ready')), 'the next day no gift was ready');
  await page.click('#hGiftBtn'); await page.click('[data-gift="open"]');
  ok(await until(page, ([p, id]) => window.__bar.state().layout.me[p] === id, piece), 'the piece of the week is not on you');
  ok(await until(page, () => !!document.querySelector('.gWon .pic img.on')), 'the piece of the week was not shown');
  ok(await page.evaluate(() => window.__bar.state().gift.happy) === 1, 'the last day brought no happy hour');
  /* the night so far, as the server would play it */
  const r = await page.evaluate(() => ({ log: window.__bar.state().log, gift: window.__bar.state().gift }));
  ok(r.log.filter(c => c[1] === 'gift').length === G.days && r.gift.n === G.days, 'the night does not hold each gift once: ' + JSON.stringify(r));
  ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '));
  await context.close();
}

/* 4. no gifts in the database, and a guest */
{
  const old = memoryDb(); old.gift = old.giftClaim = async () => { throw Object.assign(new Error('db 404'), { status: 404 }); };
  for (const how of [{ home: true }, { home: true, guest: true }]) {
    const { context, page, errors } = await open(old, null, how);
    await page.waitForLoadState('networkidle');
    ok(await page.evaluate(() => document.getElementById('hGiftBtn').hidden), 'a gift was offered with no gifts in the database' + (how.guest ? ', to a guest' : ''));
    ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | ')); await context.close();
  }
  const { context, page, errors } = await open(memoryDb(), null, { home: true, guest: true });
  ok(await page.waitForFunction(() => !document.getElementById('hGiftBtn').hidden, null, { timeout: 30000 }).then(() => true, () => false), 'a guest is not told that gifts come with an account');
  ok(await page.evaluate(() => !document.getElementById('hGiftBtn').classList.contains('ready')), 'the dot is lit for a guest, who has nothing to open');
  await page.click('#hGiftBtn');
  await page.waitForSelector('#hGift [data-signin], #hGift [data-gift]', { timeout: 15000 }).catch(() => {});   // what the panel shows is its own file
  ok(await page.evaluate(() => !document.querySelector('[data-gift="open"]') && !!document.querySelector('#hGift [data-signin]')), 'a guest is offered a gift to open');
  ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | ')); await context.close();
}

/* 5. A PUB WITH A DRINK OF ITS OWN (`lab.js`) waits for that drink's rules wherever it comes in: the account's at sign in, another slot, an older pub brought back, the
   choice between two, and a kept night that started one. Until they are here the pub before it stays, and the new one never begins without its drink */
{
  const mine = (seed, night) => { const b = { ...newBar(CONFIG, seed), night, cash: 700, built: { tap3: 1, mixers: 1, cocktails: 1 }, lab: { n: 1, d: [{ id: 'h1', nm: 'Low Embers', k: 'c', b: 'gin', t: 'bitter', i: [['gin', 3], ['campari', 1], ['cranberry', 2]], g: 'coupe', r: 'orange', c: [7, 6, 7, 7], x: [60, 40, 40, 40], at: 3, sold: 4, pf: 1 }] } }; b.layout.house = { ck1: 'h1' }; return b; };
  const kept = (bar) => JSON.stringify({ bar, queue: [], uid: null, start: { seed: bar.seed, night: bar.night }, kept: true });
  /* `lab.js` fails twice and then is held until `free`. The page tells how it stands at each moment */
  const gate = async (how) => { let free, asked = 0; const held = new Promise(r => { free = r; }); how.route = async (context) => context.route(/\/bar\/lab\.js\?/, async (r) => { if (++asked <= 2) return r.abort(); await held; return r.continue(); }); return { free: () => free(), asked: () => asked }; };
  const now = (page) => page.evaluate(() => { const c = window.__bar.ctx(); return { no: window.__bar.state().no, d: c.map.stations.ck1.drink, slot: window.__bar.slot(), rules: window.__bar.state().rules }; });
  const pours = (page, no) => page.waitForFunction((no) => window.__bar && window.__bar.state().no === no && window.__bar.ctx().map.stations.ck1.drink === 'h1' && window.__bar.ctx().cfg.drinks.h1.name === 'Low Embers', no, { timeout: 60000 }).then(() => true, () => false);
  const waited = async (g, page) => { for (let i = 0; g.asked() < 3 && i < 300; i++) await page.waitForTimeout(100); await page.waitForTimeout(1200); return g.asked() === 3; };
  const db = memoryDb(), put = async (slot, bar) => { await handle({ method: 'GET', sub: 'state', query: { seed: String(bar.seed), slot: String(slot) }, uid: UID }, db); const r = db.bars.get(slot === 1 ? UID : UID + '#' + slot); r.bar = JSON.parse(JSON.stringify(bar)); r.filed = bar.night - 1; };
  await put(1, mine(930, 6));
  { const how = {}, g = await gate(how), { context, page, errors } = await open(db, null, how); ok(await waited(g, page), 'at sign in the rules of a drink were not asked for (' + g.asked() + ')'); const n = await now(page); ok(n.no === 1 && n.d === 'martini', 'at sign in the pub came in before its drink could: ' + JSON.stringify(n)); g.free(); ok(await pours(page, 6), 'at sign in the pub with a drink never came: ' + JSON.stringify(await now(page))); ok(!errors.length, 'sign in: ' + errors.join(' | ')); await context.close(); }
  await put(1, { ...newBar(CONFIG, 931), night: 4, cash: 300 }); await put(2, mine(932, 7));
  for (const here of [true, false]) { const how = { home: true }, g = await gate(how), { context, page, errors } = await open(db, here ? { 'rtbar.v2.s2': JSON.stringify({ bar: mine(932, 7), queue: [], uid: UID, start: { seed: 932, night: 7 }, kept: true }) } : null, how), what = here ? 'a slot this phone knows' : 'a slot this phone has not seen';
    await page.waitForFunction(() => window.__bar.state().no === 4 && document.body.classList.contains('ready') && !document.getElementById('loading'), null, { timeout: 60000 }).catch(() => {}); await page.click('[data-ht="pubs"]'); await page.waitForFunction(() => document.querySelector('#hSlots [data-slot="2"]') && !document.querySelector('#hSlots [data-slot="2"]').disabled, null, { timeout: 30000 }).catch(() => {}); await page.click('#hSlots [data-slot="2"]');
    ok(await waited(g, page), what + ': the rules were not asked for'); const n = await now(page); ok(n.d !== 'h1' && n.no !== 7, what + ': the pub came in before its drink could: ' + JSON.stringify(n)); g.free(); ok(await pours(page, 7), what + ': the pub never came: ' + JSON.stringify(await now(page))); ok((await now(page)).slot === 2, what + ': not on slot 2'); ok(!errors.length, what + ': ' + errors.join(' | ')); await context.close(); }
  /* an older pub, further on, that this phone still holds: brought back from the menu */
  { const how = { guest: true }, g = await gate(how), { context, page, errors } = await open(memoryDb(), { 'rtbar.v2': kept({ ...newBar(CONFIG, 940), night: 3 }), 'rtbar.v1': JSON.stringify(mine(941, 9)) }, how); await page.waitForFunction(() => document.body.classList.contains('ready') && !document.getElementById('loading') && document.getElementById('olderBtn'), null, { timeout: 60000 });
    await page.evaluate(() => { document.getElementById('menuBtn').click(); document.getElementById('olderBtn').click(); }); ok(await asked(page), 'an older pub was not offered back'); await page.click('#chooseBtns [data-keep="mine"]'); ok(await waited(g, page), 'bringing one back did not ask for the rules'); ok((await now(page)).no === 3, 'the older pub came in before its drink could'); g.free(); ok(await pours(page, 9), 'the older pub never came back: ' + JSON.stringify(await now(page))); ok(!errors.length, 'older: ' + errors.join(' | ')); await context.close(); }
  /* two pubs at sign in, and the one with the drink is kept */
  { const d2 = memoryDb(); await handle({ method: 'GET', sub: 'state', query: { seed: '950' }, uid: UID }, d2); d2.bars.get(UID).bar = { ...newBar(CONFIG, 950), night: 2 }; d2.bars.get(UID).filed = 1;
    const how = {}, { context, page, errors } = await open(d2, { 'rtbar.v1': JSON.stringify(mine(951, 9)) }, how); ok(await asked(page), 'two pubs, and no question'); await page.click('#chooseBtns [data-keep="mine"]'); ok(await pours(page, 9), 'the one kept lost its drink'); ok(d2.bars.get(UID).bar.lab.d[0].nm === 'Low Embers' && d2.bars.get(UID).bar.layout.house.ck1 === 'h1', 'the account took it without its drink'); ok(!errors.length, 'two pubs: ' + errors.join(' | ')); await context.close(); }
  /* a kept night, after hours, in which the first one was started: the pub it began from has no lab at all */
  { const bar = { ...newBar(CONFIG, 960), night: 8, cash: 2000, built: { tap3: 1, mixers: 1, cocktails: 1 }, chap: { n: 3, nights: 1, cheers: 1, season: 0 } }, ctx = makeCtx(bar, CONFIG), S = startNight(bar, CONFIG), bot = makeBot(); while (S.phase !== 'closed') { bot(S, ctx); step(S, ctx); } for (const c of [['lockup'], ['create', 'c', 'whiskey', 'bright', 'lemon+syrup', 'coupe:lemon:taste']]) { command(S, ...c); step(S, ctx); } if (!S.lab) ok(false, 'the check could not start one');
    const how = { guest: true }, { context, page, errors } = await open(memoryDb(), { 'rtbar.v2': kept(bar), 'rtbar.mid': JSON.stringify({ night: 8, seed: 960, v: CONFIG.version, tick: S.tick, log: S.log, sum: midSum(S) }) }, how); const p = await page.evaluate(() => (window.__bar.state().lab || {}).p || null); ok(p && p.b === 'whiskey' && await page.evaluate(() => window.__bar.state().phase) === 'after', 'a refresh lost the drink that was started tonight: ' + JSON.stringify(p)); ok(!errors.length, 'kept night: ' + errors.join(' | ')); await context.close(); }
}

/* 6. dressing on the home, by touch */
{
  /* a pub as a phone keeps it: the bar, and the night so far up to `phase` */
  const seeded = (phase) => {
    const bar = newBar(CONFIG, 940), out = { 'rtbar.v1': JSON.stringify(bar) }; if (!phase) return out;
    const ctx = makeCtx(bar, CONFIG), S = startNight(bar, CONFIG), bot = makeBot(); while (S.phase !== phase && S.tick < 30000) { bot(S, ctx); step(S, ctx); }
    if (phase === 'service') for (let i = 0; i < 300; i++) { bot(S, ctx); step(S, ctx); }
    ok(S.phase === phase, 'the bot never got the night to ' + phase); out['rtbar.mid'] = JSON.stringify({ night: bar.night, seed: bar.seed, v: CONFIG.version, tick: S.tick, log: S.log, sum: '' }); return out;
  };
  const upright = { width: 390, height: 844 }, sideways = { width: 844, height: 390 };
  for (const [what, phase, size] of [['before the night', null, upright], ['after close', 'after', upright], ['after close, sideways', 'after', sideways], ['in the middle of a night', 'service', upright]]) {
    const { context, page, errors } = await open(memoryDb(), seeded(phase), { home: true, guest: true, size }), say = 'the Look panel ' + what + ': ';
    const until = (f, a, ms = 60000) => page.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
    /* a finger on the middle of it, wherever that lands: a layer over it takes the tap, as it would on a phone */
    const tap = async (sel) => { const l = page.locator(sel); await l.scrollIntoViewIfNeeded(); await page.waitForTimeout(300); const b = await l.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
    const me = (part) => page.evaluate((p) => window.__bar.state().layout.me[p], part);
    ok(await until(() => document.body.classList.contains('ready') && !document.getElementById('loading'), null, 120000), say + 'the home never came up');
    ok(await page.evaluate((p) => window.__bar.state().phase === (p || 'open'), phase), say + 'the pub is not at that hour');
    await tap('#hTabs [data-ht="you"]'); ok(await until(() => !!document.querySelector('#hYou [data-wear]'), null, 120000), say + 'it has nothing in it');
    const before = await page.evaluate(() => { const S = window.__bar.state(); return { spent: S.spent, tick: S.tick }; });
    const picks = [['hair', 'hair', 'long'], ['face', 'face', 'beard'], ['tops', 'shirt', 'black']];
    for (const [rack, part, id] of picks) {
      await tap('#hYou [data-rack="' + rack + '"]'); ok(await until((r) => document.querySelector('#hYou .wBox').dataset.up === r, rack, 120000), say + 'a tap on ' + rack + ' did not open it');
      const was = await me(part), tile = '#hYou [data-wear="' + part + ':' + id + '"]'; ok(was !== id && CONFIG.wardrobe[part][id].cost === 0, say + part + ' ' + id + ' is not something to change into');
      await tap(tile);
      ok(await until(([p, id, tile]) => window.__bar.state().layout.me[p] === id && /Wearing it/.test(document.querySelector(tile).textContent), [part, id, tile], 5000), say + 'a tap on ' + part + ' ' + id + ' did not put it on (' + await me(part) + ')');
    }
    if (phase === 'service') {
      /* in the middle of a night: what is yours is free, a tap costs the night a moment and no more, and what is not yours is not sold. It says why */
      const cost = CONFIG.wardrobe.face.goatee.cost, now = () => page.evaluate(() => { const S = window.__bar.state(); return { cash: window.__bar.summary().cash, spent: S.spent, tick: S.tick, wore: S.log.filter(c => c[1] === 'wear').length, owned: S.layout.owned.join() }; });
      await page.evaluate((c) => { window.__bar.state().bank += c * 2; }, cost); const a = await now();
      await tap('#hYou [data-rack="face"]'); await until(() => document.querySelector('#hYou .wBox').dataset.up === 'face', null, 120000); await tap('#hYou [data-wear="face:goatee"]');
      ok(await until(() => /before you open, or after close/.test((document.querySelector('#hYou .wWhy.on') || {}).textContent || ''), null, 2000), say + 'a goatee that is not yours did not say why it is not to be had');
      const b = await now(); ok(await me('face') === 'beard' && JSON.stringify(a) === JSON.stringify(b), say + 'a tap on a goatee that is not yours changed something (' + JSON.stringify([a, b]) + ')');
      ok(a.wore === picks.length && a.spent === before.spent && a.tick - before.tick === picks.length, say + 'three taps on what is yours are not three changes for nothing (' + JSON.stringify([before, a]) + ')');
      await page.evaluate((c) => { window.__bar.state().bank -= c * 2; }, cost);
    }
    if (phase === 'after') {
      /* one that costs: paid for once, however often it is tapped */
      const cost = CONFIG.wardrobe.face.goatee.cost, had = await page.evaluate(() => window.__bar.summary().cash);
      if (ok(cost > 0 && had >= cost, say + 'there is no money for a goatee (' + had + ' of ' + cost + ')')) {
        await tap('#hYou [data-rack="face"]'); await until(() => document.querySelector('#hYou .wBox').dataset.up === 'face', null, 120000); await tap('#hYou [data-wear="face:goatee"]'); await tap('#hYou [data-wear="face:goatee"]');
        ok(await me('face') === 'goatee' && had - await page.evaluate(() => window.__bar.summary().cash) === cost, say + 'a goatee was not bought once and put on'); await tap('#hYou [data-wear="face:beard"]');
      }
    }
    { await page.reload({ waitUntil: 'load' }); ok(await until((L) => window.__bar && window.__bar.state() && L.every(([, p, id]) => window.__bar.state().layout.me[p] === id), picks, 120000), say + 'a refresh lost what was put on'); ok(await page.evaluate((p) => window.__bar.state().phase === (p || 'open'), phase), say + 'a refresh lost the night'); }
    ok(!errors.length, say + 'page errors: ' + errors.slice(0, 3).join(' | ')); await context.close();
  }
}

/* 6. a pub left with a glass under the tap: the home and its Look panel are the street and you, never the tap. Come back to by a refresh, and left by the menu */
{
  const bar = newBar(CONFIG, 940), ctx = makeCtx(bar, CONFIG), S = startNight(bar, CONFIG), bot = makeBot(); while (!(S.phase === 'service' && S.player.pouring && /^tap/.test(S.player.at || '') && S.player.fill > 0.2) && S.tick < 30000) { bot(S, ctx); step(S, ctx); }
  ok(S.player.pouring && S.player.fill > 0.2, 'the bot never got to a pour');
  const { context, page, errors } = await open(memoryDb(), { 'rtbar.v1': JSON.stringify(bar), 'rtbar.mid': JSON.stringify({ night: bar.night, seed: bar.seed, v: CONFIG.version, tick: S.tick, log: S.log, sum: '' }) }, { home: true, guest: true, size: { width: 390, height: 844 } });
  const until = (f, a, ms = 60000) => page.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false), at = S.player.at;
  ok(await until(() => document.body.classList.contains('ready') && !document.getElementById('loading'), null, 120000), 'left mid-pour: the home never came up');
  /* the close-up's own file is here and has had time to be shown: from then on, frame by frame, it never is, and you are on the screen over the panel */
  const you = async (how) => {
    ok(await until((at) => window.__bar.state().player.at === at, at), how + ': the pub is not at the tap'); ok(await until(() => { const p = window.__bar.prep(); return !!p && p.ready; }, null, 180000), how + ': the close-up was never made ready');
    const seen = () => page.evaluate(() => new Promise(done => { let n = 0, tap = 0; const look = () => { if (window.__bar.povShown() || window.__bar.pov() > 0) tap++; if (++n < 12) requestAnimationFrame(look); else done(tap); }; requestAnimationFrame(look); }));
    ok(await seen() === 0, how + ': the home shows the tap'); await page.evaluate(() => document.querySelector('#hTabs [data-ht="you"]').click());
    ok(await until(() => !!document.querySelector('#hYou [data-wear]') && !window.__bar.front().on, null, 120000), how + ': the Look panel never came up inside'); ok(await seen() === 0, how + ': the Look panel shows the tap and not you');
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/' + how.replace(/\W+/g, '-') + '.png' });
    await page.evaluate(() => document.getElementById('hClose').click());
  };
  await you('left mid-pour and refreshed');
  /* in you go: at the tap still, and the pour is there */
  await page.evaluate(() => document.getElementById('hPlay').click()); ok(await until(() => !window.__bar.home() && window.__bar.pov() >= 1, null, 120000), 'back in, the pour did not come up'); ok(await page.evaluate(() => window.__bar.state().player.at) === at, 'back in, you are not at the tap');
  await page.evaluate(() => { if (window.__bar.rest()) document.getElementById('restGo').click(); }); ok(await until(() => !window.__bar.rest()), 'back in, the welcome back card did not go'); await page.evaluate(() => { window.__bar.scale(0); });
  await page.evaluate(() => document.getElementById('homeBtn').click()); await you('left mid-pour by the menu');
  ok(!errors.length, 'left mid-pour: page errors: ' + errors.slice(0, 3).join(' | ')); await context.close();
}

/* 7. the shop before you open, signed in: bought on one phone, put away, and there on another before that one opens. That night is filed and the server has all of it. The answer
      comes while the next night's shop is already open, and the shop stays open. */
{
  const db = memoryDb(); await handle({ method: 'GET', sub: 'state', query: { seed: '970' }, uid: UID }, db);
  db.bars.get(UID).bar = { ...newBar(CONFIG, 970), night: 6, cash: 9000, chap: { n: 2, nights: 1, cheers: 1, season: 0 } }; db.bars.get(UID).filed = 5;
  const A = await open(db, null, { size: { width: 390, height: 844 } }), until = (P, f, a, ms = 120000) => P.page.waitForFunction(f, a, { timeout: ms, polling: 50 }).then(() => true, () => false), tap = async (P, sel) => ok(await P.page.locator(sel).first().click({ timeout: 60000 }).then(() => true, () => false), 'before opening: could not tap ' + sel);
  const inShop = async (P) => { ok(await until(P, () => window.__bar && document.body.classList.contains('ready') && !document.getElementById('loading') && !window.__bar.home() && document.body.classList.contains('early')), 'before opening: the tabs never came up'); };
  await inShop(A); ok(await night(A.page) === 6, 'before opening: not the account\'s pub'); await tap(A, '#decoTabs [data-top="furnish"]'); await tap(A, '#decoList [data-item="table4"]'); await until(A, () => window.__bar.deco().mode); await A.page.waitForTimeout(400); await tap(A, '#placeOk'); await until(A, () => window.__bar.state().layout.items.some(o => o.id === 'table4'));
  await A.page.waitForTimeout(500); await tap(A, '#decoTabs [data-top="build"]'); await tap(A, '#decoList [data-expand="wide"]'); await until(A, () => window.__bar.state().layout.wide === 1); const had = await A.page.evaluate(() => ({ cash: window.__bar.summary().cash, seats: window.__bar.ctx().seats.length, wide: window.__bar.state().layout.wide, owned: window.__bar.state().spent }));
  ok(had.owned > 0 && had.wide === 1 && had.cash === 9000 - had.owned, 'before opening: nothing was paid for'); await A.page.evaluate(() => dispatchEvent(new Event('pagehide'))); for (let i = 0; i < 100 && !(db.mids && db.mids.size); i++) await A.page.waitForTimeout(100);
  await A.page.reload({ waitUntil: 'load' }); ok(await until(A, (h) => window.__bar && window.__bar.state() && window.__bar.summary().cash === h.cash && window.__bar.ctx().seats.length === h.seats, had), 'before opening: a refresh lost what was bought'); ok(!A.errors.length, 'before opening: page errors: ' + A.errors.slice(0, 3).join(' | ')); await A.context.close();
  /* the other phone. Nobody serves: it is a bad night, and it is filed */
  let hold = null; const B = await open(db, null, { route: (c) => c.route(/\/api\/bar\/night/, async (r) => { await new Promise(d => { hold = d; }); await r.fallback(); }) });
  ok(await until(B, (h) => window.__bar.state().no === 6 && window.__bar.state().phase === 'open' && window.__bar.summary().cash === h.cash && window.__bar.ctx().seats.length === h.seats, had), 'before opening: another phone does not have what was bought'); await inShop(B);
  await B.page.evaluate(() => window.__bar.state().queue.push(['use', 'st', 'ice'])); await until(B, () => window.__bar.state().iced); await B.page.evaluate(() => window.__bar.state().queue.push(['use', 'st', 'sign'])); ok(await until(B, () => window.__bar.state().phase === 'service'), 'before opening: the other phone could not open');
  await B.page.evaluate(() => { window.__bar.scale(40); const go = () => { const S = window.__bar.state(); if (S.no !== 6) { window.__bar.scale(1); return; } if (S.choice) S.queue.push(['resolve', 'kick']); for (const p of S.patrons) if (p.state === 'ride' && !S.player.path.length) S.queue.push(['use', 'p', p.id, 'cab']); if (S.phase === 'closed') { document.getElementById('results').classList.remove('on'); S.queue.push(['lockup']); } if (S.phase === 'after') { if (S.card && S.picked === null) S.queue.push(['pick', 0]); S.queue.push(['end']); } setTimeout(go, 100); }; go(); });
  ok(await until(B, () => window.__bar.state().no === 7, null, 400000), 'before opening: the night never ended'); for (let i = 0; i < 200 && !hold; i++) await B.page.waitForTimeout(100); await inShop(B); await tap(B, '#decoTabs [data-top="levels"]'); ok(await until(B, () => window.__bar.deco().open), 'before opening: the next night\'s shop did not open');
  const cash = await B.page.evaluate(() => window.__bar.summary().cash); if (hold) hold(); for (let i = 0; i < 200 && db.bars.get(UID).bar.night !== 7; i++) await B.page.waitForTimeout(100); await B.page.waitForTimeout(1500);
  const sb = db.bars.get(UID).bar; ok(sb.night === 7 && sb.layout.items.some(o => o.id === 'table4') && sb.cash === cash && sb.layout.wide === had.wide, 'before opening: the server has another pub: ' + JSON.stringify([sb.night, sb.cash, cash])); ok(await B.page.evaluate(() => window.__bar.deco().open && window.__bar.state().no === 7), 'before opening: the server\'s answer shut the shop in your face'); ok(!B.errors.length, 'before opening: page errors: ' + B.errors.slice(0, 3).join(' | ')); await B.context.close();
}

await browser.close(); s.close && s.close();
if (problems.length) { console.error('Run The Pub saves in the browser: ' + problems.length + ' problem(s)'); for (const p of problems) console.error('  ' + p); process.exit(1); }
console.log('Run The Pub saves in the browser: signed in, a phone further on is never swapped (refresh included), the choice moves it into the account, and an account further on loads on a new phone. The daily gift opens once, survives a refresh, and is offered only where there are gifts. A pub with a drink of its own waits for its rules wherever it comes in. What is bought before opening is on every phone and in the filed night.');
process.exit(0);
