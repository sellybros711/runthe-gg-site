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
 *
 *   node bar/test/check-saves-browser.mjs */
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';
import { CONFIG } from '../config.js';
import { newBar } from '../sim.js';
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
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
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
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message)));
  await page.goto(how.home ? base.replace('?play', '') : base, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__bar && window.__bar.state(), null, { timeout: 30000 }); await page.waitForTimeout(800);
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

await browser.close(); s.close && s.close();
if (problems.length) { console.error('Run The Pub saves in the browser: ' + problems.length + ' problem(s)'); for (const p of problems) console.error('  ' + p); process.exit(1); }
console.log('Run The Pub saves in the browser: signed in, a phone further on is never swapped (refresh included), the choice moves it into the account, and an account further on loads on a new phone. The daily gift opens once, survives a refresh, and is offered only where there are gifts.');
process.exit(0);
