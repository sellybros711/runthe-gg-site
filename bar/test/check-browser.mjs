#!/usr/bin/env node
/* Run The Bar in a real browser: a whole night, on a phone and a desktop.
 *
 *   node bar/test/check-browser.mjs
 *
 * Chromium, 390x844 and 1440x900, against test/serve.mjs. It holds what only
 * a browser can:
 *
 *   it boots straight into night 1 with no console error and no guide or card open
 *   the goal line sends a new player to the ice; a tap on a tile walks there
 *   a tap on the floor walks there
 *   the pour: holding the button fills the glass, letting go puts a drink in hand
 *   a whole night played by the goal line bot ends on the night's card;
 *   lock up, buy from a pad after hours, open tomorrow, and it is night 2
 *   a refresh keeps the bar (on the device)
 *   under 150 draw calls; every tile, bubble and button a thumb uses is 44 by 44
 *   what it takes to start playing is under 1.5 MB
 *
 * The frame rate on a real phone is not something a software renderer can
 * say. The page shows its own with ?debug, for a person to read. */
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';
const require = createRequire(import.meta.url);
let chromium = null;
try { ({ chromium } = require('playwright')); }
catch (_) { for (const p of ['/opt/node22/lib/node_modules/playwright', '/root/node-tools/node_modules/playwright']) { try { ({ chromium } = require(p)); break; } catch (e) {} } }
if (!chromium) { console.error('playwright is not installed'); process.exit(2); }

const problems = [], notes = [];
const ok = (cond, what) => { if (!cond) problems.push(what); return cond; };
const s = await serve(0);
const base = 'http://localhost:' + s.port + '/bar/';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

for (const [name, vp] of [['phone 390x844', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['desktop 1440x900', { viewport: { width: 1440, height: 900 } }]]) {
  const context = await browser.newContext(vp);
  const page = await context.newPage();
  const errors = [];
  let bytes = 0;
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e.message)));
  page.on('response', async r => { try { bytes += (await r.body()).length; } catch (e) {} });
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__bar && window.__bar.state().tick > 3, null, { timeout: 30000 });
  await page.waitForTimeout(300);
  notes.push(name + ': ' + (bytes / 1024).toFixed(0) + ' KB to start playing');
  ok(bytes < 1.5e6, name + ': ' + bytes + ' bytes to start playing, over 1.5 MB');

  /* night 1, nothing open by itself */
  const first = await page.evaluate(() => ({
    cards: [...document.querySelectorAll('.card')].filter(c => c.classList.contains('on')).map(c => c.id), how: document.getElementById('how').hidden,
    goal: document.getElementById('goalText').textContent, night: document.getElementById('nightLabel').textContent,
    robots: document.querySelector('meta[name=robots]').content, title: document.title }));
  ok(!first.cards.length && first.how, name + ': something opened by itself: ' + first.cards.join(','));
  ok(/ice/i.test(first.goal), name + ': the first goal line should send the player to the ice, it says "' + first.goal + '"');
  ok(first.night === 'Night 1', name + ': not night 1');
  ok(/noindex/.test(first.robots), name + ': the page is not noindexed');
  ok(first.title === 'Run The Bar', name + ': the title is "' + first.title + '"');

  /* a tap on the ice tile walks there and fills it; then the sign */
  const tap = async (sel) => { const b = await page.waitForSelector(sel, { state: 'visible', timeout: 8000 }); const r = await b.boundingBox(); if (vp.hasTouch) await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); else await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2); };
  await tap('.tile[aria-label="Ice"]');
  await page.waitForFunction(() => window.__bar.state().iced, null, { timeout: 8000 }).catch(() => {});
  ok(await page.evaluate(() => window.__bar.state().iced), name + ': a tap on the ice tile did not fill the ice');
  await tap('.tile[aria-label="Sign"]');
  await page.waitForFunction(() => window.__bar.state().phase === 'service', null, { timeout: 10000 }).catch(() => {});
  ok(await page.evaluate(() => window.__bar.state().phase) === 'service', name + ': the sign did not open the bar');

  /* a tap on the floor walks there */
  const from = await page.evaluate(() => ({ x: window.__bar.state().player.x, y: window.__bar.state().player.y }));
  const spot = await page.evaluate(() => window.__bar.project(5.5, 6.5, 0));
  if (vp.hasTouch) await page.touchscreen.tap(spot.x, spot.y); else await page.mouse.click(spot.x, spot.y);
  await page.waitForTimeout(150);
  const goal = await page.evaluate(() => { const p = window.__bar.state().player.path; return p.length ? p[p.length - 1] : null; });
  ok(goal && Math.abs(goal[0] - 5.5) < 0.4 && Math.abs(goal[1] - 6.5) < 0.4, name + ': a floor tap did not walk there (' + JSON.stringify([from, goal]) + ')');

  /* the pour, with the real button */
  await tap('.tile[aria-label="Lager tap"]');
  await page.waitForFunction(() => window.__bar.state().player.at === 'tap0', null, { timeout: 10000 }).catch(() => {});
  ok(await page.evaluate(() => document.getElementById('pour').classList.contains('on')), name + ': the pour sheet did not open at the tap');
  const hb = await (await page.$('#hold')).boundingBox();
  await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await page.mouse.down();
  await page.waitForFunction(g => window.__bar.state().player.fill >= g, await page.evaluate(() => window.__bar.ctx().cfg.pour.good), { timeout: 5000 }).catch(() => {});
  await page.mouse.up();
  await page.waitForTimeout(200);
  const carry = await page.evaluate(() => window.__bar.state().player.carry);
  ok(carry && carry.d === 'lager', name + ': holding and letting go did not pour a Lager (' + JSON.stringify(carry) + ')');

  /* the sizes of what a thumb taps, and the draw budget, mid service */
  await page.evaluate(() => { window.__bar.auto(true); window.__bar.scale(12); });
  await page.waitForFunction(() => window.__bar.state().patrons.some(p => p.state === 'want'), null, { timeout: 60000 });
  await page.evaluate(() => window.__bar.scale(1));
  await page.waitForTimeout(400);
  const small = await page.evaluate(() => [...document.querySelectorAll('.tile, .bub, #hold, #menuBtn')].filter(e => e.offsetParent && getComputedStyle(e).display !== 'none')
    .map(e => { const r = e.getBoundingClientRect(); return [e.className || e.id, Math.round(r.width), Math.round(r.height)]; }).filter(([, w, h]) => w < 44 || h < 44));
  ok(!small.length, name + ': controls under 44 px: ' + JSON.stringify(small));
  const info = await page.evaluate(() => window.__bar.info());
  notes.push(name + ': ' + info.calls + ' draw calls, ' + info.tris + ' triangles');
  ok(info.calls < 150, name + ': ' + info.calls + ' draw calls');

  /* the rest of the night: it ends on the night's card */
  await page.evaluate(() => window.__bar.scale(24));
  await page.waitForFunction(() => window.__bar.state().phase === 'closed', null, { timeout: 240000 });
  await page.evaluate(() => { window.__bar.auto(false); window.__bar.scale(1); });
  await page.waitForTimeout(500);
  const res = await page.evaluate(() => ({ on: document.getElementById('results').classList.contains('on'), rows: document.getElementById('resRows').textContent, r: window.__bar.state().result }));
  ok(res.on, name + ': the night ended without its card');
  ok(res.r && res.r.stuck === 0, name + ': a patron was stuck');
  ok(res.rows.includes('$' + res.r.take), name + ': the card does not show the take the night played');
  notes.push(name + ': night 1 took $' + res.r.take + ' of a $' + res.r.goal + ' goal, ' + res.r.served + ' drinks, ' + res.r.safe + ' safe rides home');

  /* lock up, walk to the cheapest pad, buy it, open tomorrow */
  await tap('#lockBtn');
  await page.waitForFunction(() => window.__bar.state().phase === 'after', null, { timeout: 5000 });
  const cheap = await page.evaluate(() => { const c = window.__bar.ctx().cfg.economy.upgrades; return Object.keys(c).sort((a, b) => c[a].cost - c[b].cost)[0]; });
  const canBuy = await page.evaluate(id => window.__bar.summary().cash >= window.__bar.ctx().cfg.economy.upgrades[id].cost, cheap);
  const pad = await page.evaluate(id => { const p = window.__bar.ctx().map.pads[id]; return window.__bar.project(p.x, p.y, 0); }, cheap);
  if (vp.hasTouch) await page.touchscreen.tap(pad.x, pad.y); else await page.mouse.click(pad.x, pad.y);
  await page.waitForFunction(() => document.getElementById('padCard').classList.contains('on'), null, { timeout: 8000 }).catch(() => {});
  ok(await page.evaluate(() => document.getElementById('padCard').classList.contains('on')), name + ': standing on a pad did not open its card');
  if (canBuy) {
    await tap('#buyBtn');
    await page.waitForFunction(id => !!window.__bar.state().built[id], cheap, { timeout: 5000 }).catch(() => {});
    ok(await page.evaluate(id => !!window.__bar.state().built[id], cheap), name + ': buying ' + cheap + ' did not build it');
  } else notes.push(name + ': not enough cash after night 1 to buy ' + cheap);
  await tap('#endNight');
  await page.waitForFunction(() => window.__bar.state().no === 2, null, { timeout: 8000 }).catch(() => {});
  ok(await page.evaluate(() => document.getElementById('nightLabel').textContent) === 'Night 2', name + ': opening tomorrow did not start night 2');

  /* a refresh keeps the bar */
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.__bar && window.__bar.state().tick > 3, null, { timeout: 30000 });
  const after = await page.evaluate(id => ({ night: window.__bar.state().no, built: !!window.__bar.state().built[id] }), cheap);
  ok(after.night === 2, name + ': a refresh lost the bar (night ' + after.night + ')');
  if (canBuy) ok(after.built, name + ': a refresh lost the upgrade');

  ok(!errors.length, name + ': console errors: ' + errors.slice(0, 5).join(' | '));
  await context.close();
}
await browser.close(); await s.close();
for (const n of notes) console.log('  ' + n);
if (problems.length) { console.error('\nRun The Bar browser check: ' + problems.length + ' problem(s)'); for (const p of problems) console.error('  ' + p); process.exit(1); }
console.log('Run The Bar browser check: a whole night on a phone and a desktop, ok.');
