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
async function open(db, storage) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  if (storage) await context.addInitScript((kv) => { if (!sessionStorage.getItem('seeded')) { for (const k in kv) localStorage.setItem(k, kv[k]); sessionStorage.setItem('seeded', '1'); } }, storage);
  await context.route(/cdn\.jsdelivr\.net|supabase\.co/, r => r.abort());
  await context.route(/\/arcade\/auth-ui\.js/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await context.route(/\/arcade\/auth\.js/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: AUTH }));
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
  await page.goto(base, { waitUntil: 'load' });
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

await browser.close(); s.close && s.close();
if (problems.length) { console.error('Run The Pub saves in the browser: ' + problems.length + ' problem(s)'); for (const p of problems) console.error('  ' + p); process.exit(1); }
console.log('Run The Pub saves in the browser: signed in, a phone further on is never swapped (refresh included), the choice moves it into the account, and an account further on loads on a new phone.');
process.exit(0);
