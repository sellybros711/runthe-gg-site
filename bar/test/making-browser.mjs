#!/usr/bin/env node
/* THE MAKING OF A DRINK, watched, in a real browser at three sizes and on made-up numbers: node bar/test/making-browser.mjs [size]
 *
 *   the late pub with everything it owns, open and busy: somebody at each of the five ways of making, the meter up, points in the air, Inspired. Under 130 draw calls, nothing over a plaque, a chalkboard or a button, and every tap goes through
 *   the meter ends at what it was told, and folds away with nothing in the works
 *   the tasting, the cards and Awards Night, won and lost: each plays to its end by itself or is skipped, hands on once, and leaves the room as it was
 *   no page error, and no shader made at the big moment: each scene has all of its own by its first second */
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONFIG } from '../config.js';
import { buildMap, canPlace, canHang, canSpot } from '../map.js';
import { serve } from './serve.mjs';

const SIZES = [['phone 390x844', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['phone 844x390', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }], ['desktop 1440x900', { viewport: { width: 1440, height: 900 } }]];
const late = () => {
  const L = { nextUid: 100, items: [], wide: 1, wide2: 1, patio: 1, barExt: 1, stool5: 1, stool6: 1, lv: Object.fromEntries(Object.keys(CONFIG.upgrade.pieces).map(k => [k, 10])) }, map = buildMap(L), free = map.spots.slice();
  for (const id in CONFIG.items) { const d = CONFIG.items[id], uid = L.items.length + 1; if (d.spot) { const i = free.findIndex(q => !canSpot(map, CONFIG, id, q.id)); if (i >= 0) L.items.push({ uid, id, spot: free.splice(i, 1)[0].id }); } else if (d.cat === 'wall') { const at = map.wallSlots.find(w => !canHang(map, L, CONFIG, id, w.wall, w.at)); if (at) L.items.push({ uid, id, wall: at.wall, at: at.at }); } else place: for (const g of map.grid) for (let y = g.gy1 - 1; y >= g.gy0; y--) for (let x = g.gx1 - 1; x >= g.gx0; x--) if (!canPlace(map, L, CONFIG, id, x, y, 0)) { L.items.push({ uid, id, gx: x, gy: y, rot: 0 }); break place; } }
  return { v: 3, seed: 5, night: 23, cash: 300, rep: 4.9, built: Object.fromEntries(Object.keys(CONFIG.economy.upgrades).map(k => [k, 1])), hires: { server: 1, bartender: 1, barback: 1, security: 1, cook: 1 }, glassBuy: { pint: 2, shot: 1, tall: 1 }, feats: [], promo: {}, chap: { n: 5, nights: 1, cheers: 2, season: 0 }, layout: L };
};
const NIGHT = (won) => ({ title: 'Awards Night', of: 40, pay: 420, won: 2, entries: [['The Damp Otter', 'Pond Life', 19], ['Sorry About Dave', 'The Apology', 23], ['Mostly Olives', 'Brine and Dandy', 12], ['The Nervous Flamingo', 'One Leg Up', 29]].map(([name, drink, score], i) => ({ name, drink, score, ink: [0x6fae5a, 0xd8455a, 0xb9c25a, 0xff7aa8][i], glass: ['tall', 'coupe', 'coupe', 'tall'][i] })).concat({ name: 'The Corner Tap', drink: 'Smoky Sunday', score: won ? 33 : 26, ink: 0xd8862e, glass: 'rocks', mine: 1 }) });

export async function making({ browser, base, ok, notes }, only) {
  for (const [size, vp] of SIZES) {
    if (only && !size.includes(only)) continue;
    const context = await browser.newContext(vp), page = await context.newPage(), errs = [], say = (t) => 'the making of it, ' + size + ': ' + t; page.on('pageerror', e => errs.push(e.message));
    await page.route(/cdn\.jsdelivr\.net|supabase\.co/, r => r.abort()); await page.clock.install();
    await page.addInitScript(b => { try { localStorage.setItem('rtbar.v2', JSON.stringify({ bar: b, queue: [], uid: null, start: { seed: b.seed, night: b.night }, kept: true })); } catch (e) {} }, late());
    await page.goto(base + '?play&noopening&making', { waitUntil: 'load', timeout: 120000 }); await page.waitForFunction(() => window.__bar && document.body.classList.contains('ready') && window.__making && __making.room, null, { timeout: 120000 });
    await page.evaluate(() => { __bar.auto(true); __bar.scale(12); }); await page.waitForFunction(() => __bar.state().phase === 'service' && __bar.state().tick > 700, null, { timeout: 240000 });
    await page.evaluate(() => { __bar.auto(false); __bar.scale(0); Object.assign(__bar.state().player, { x: 1.25, y: 7, path: [], tray: [], at: null, dirty: [], pouring: false }); window.__x = [22, 14, 9, 17]; });
    await page.clock.pauseAt(Date.now() + 5000); const step = async (ms, n = 1) => { for (let i = 0; i < n; i++) await page.clock.fastForward(ms); }, info = () => page.evaluate(() => __bar.info());
    /* the five ways, one after another, on a busy night */
    let most = 0; const bare = (await info()).calls;
    for (const way of ['build', 'shake', 'stir', 'muddle', 'flame']) { await page.evaluate((way) => __making.force([{ id: 'h1', x: window.__x, way }]), way); await step(150, 8); most = Math.max(most, (await info()).calls); }
    const quiet = () => page.evaluate(() => { const R = document.querySelector('.mwRack').getBoundingClientRect(), hit = []; for (const e of document.querySelectorAll('button,#chips>*,#hud>*,#hudL>*,.plaque,.stat')) { const b = e.getBoundingClientRect(), s = getComputedStyle(e); if (e.closest('#mw,#mwCard,#mwScene') || !b.width || b.width > innerWidth * 0.8 || s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0 || !e.offsetParent && s.position !== 'fixed') continue; if (b.right > R.left + 1 && b.left < R.right - 1 && b.bottom > R.top + 1 && b.top < R.bottom - 1) hit.push(e.id || e.className || e.tagName); } const on = document.elementFromPoint(R.left + R.width / 2, R.top + R.height / 2); return { R: [R.left, R.top, R.right, R.bottom], hit, thru: !on || !on.closest('#mw'), in: R.left >= 0 && R.top >= 0 && R.right <= innerWidth && R.bottom <= innerHeight }; });
    let q = await quiet(); ok(q.in && !q.hit.length, say('the meter is over ' + q.hit.join(', ') + ' at ' + q.R)); ok(q.thru, say('the meter takes a tap'));
    const nums = () => page.evaluate(() => [...document.querySelectorAll('.mwRack.top span')].map(e => +e.textContent.replace(/\D/g, '')));
    await page.evaluate(() => { __x[2] += 4; __x[0] += 13; __making.fx({ k: 'idea', text: 'kick', v: 4, who: 'you' }); __making.fx({ k: 'inspired', stat: 'taste', v: 13, run: 4, who: 'you' }); }); await step(60, 5); const mid = await nums(); ok(mid[0] === 22 && mid[2] === 9, say('points counted before they land: ' + mid));
    ok(await page.evaluate(() => __making.points()) >= 5, say('no points in the air')); for (let i = 0; i < 6; i++) { await step(100); most = Math.max(most, (await info()).calls); }
    ok(await page.evaluate(() => ![...document.querySelectorAll('#mw *')].some(e => getComputedStyle(e).pointerEvents !== 'none' && e.getBoundingClientRect().width)), say('something of it is in the way of a tap')); await step(100, 30);
    ok(JSON.stringify(await nums()) === '[35,14,13,17]', say('the meter ended at ' + await nums())); ok(await page.evaluate(() => __making.points()) === 0, say('points left in the air')); ok(most < 130, say(most + ' draw calls with somebody at work'));
    await page.evaluate(() => __making.force([])); await step(100, 10); ok(await page.evaluate(() => { const e = document.querySelector('.mwRack.top'), r = e.getBoundingClientRect(); return !r.width || r.bottom <= 2 || getComputedStyle(e).visibility === 'hidden'; }), say('the meter stays up with nothing in the works')); await page.evaluate(() => __making.force(undefined));
    /* a scene: to its end, and again with a tap */
    const small = () => page.evaluate(() => [...document.querySelectorAll('#mwCard button,#mwScene button')].map(b => b.getBoundingClientRect()).filter(b => b.width && (b.width < 44 || b.height < 44)).length), away = () => page.evaluate(() => !__making.scene && !__making.card() && !document.body.classList.contains('mwOn')), W = vp.viewport.width, H = vp.viewport.height;
    const over = {}; for (const how of ['end', 'tap']) {
      await page.evaluate(() => { window.__n = 0; __making.tasting({ id: 'h1', x: [48, 31, 22, 37] }, () => { window.__n++; }); }); await step(100, 14); const p0 = (await info()).programs; over.tasting = Math.max(over.tasting || 0, (await info()).calls); let s = 1.4;
      if (how === 'tap') { await page.mouse.click(W / 2, H / 3); await step(100, 9); } else for (; s < 9 && !(await page.evaluate(() => window.__n)); s += 0.1) await step(100);
      ok(await page.evaluate(() => window.__n) === 1, say('the tasting does not hand on by ' + how)); if (how === 'end') { ok(s >= 4 && s <= 7.2, say('the tasting took ' + s.toFixed(1) + ' s')); ok((await info()).programs <= p0 + 1, say('the tasting made shaders on the way')); } await step(100, 6); ok(await away(), say('the tasting is still up'));
    }
    await page.evaluate(() => { __bar.state().phase = 'setup'; __making.fx({ k: 'classic', id: 'negroni', line: 'Three parts, same size.' }); __making.fx({ k: 'unlock', kind: 'mixins', id: 'aperol' }); __making.fx({ k: 'unlock', kind: 'techniques', id: 'stir' }); __making.fx({ k: 'unlock', kind: 'flavors', id: 'smoky' }); }); await step(100, 12);
    ok(await page.evaluate(() => document.querySelectorAll('#mwCard .in').length === 1 && /You found the Negroni/.test(document.querySelector('#mwCard').textContent) && /New: orange aperitif, stirring and smoky flavor/.test(document.querySelector('#mwCard').textContent)), say('four things found are not one card: ' + await page.evaluate(() => document.querySelector('#mwCard').textContent)));
    ok(await page.evaluate(() => { const r = document.querySelector('#mwCard .in').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; }), say('the card is off the screen')); ok(!(await small()), say('a button under a thumb wide on the card')); await page.mouse.click(W / 2, 6); await step(100, 5); ok(await away(), say('one tap does not close the card'));
    for (const won of [1, 0]) {
      await page.evaluate((a) => { window.__n = 0; __making.awards(a, () => { window.__n++; }); }, NIGHT(won)); await page.waitForFunction(() => !!__making.scene || document.body.classList.contains('mwOn'), null, { timeout: 30000, polling: 50 }).catch(() => {}); await step(100, 14); const p0 = (await info()).programs; let s = 1.4, c = 0;
      if (won) for (; s < 14 && !(await page.evaluate(() => __making.card())); s += 0.2) { await step(200); c = Math.max(c, (await info()).calls); } else { await page.mouse.click(W / 2, H / 3); await step(100, 5); c = (await info()).calls; await step(100, 18); }
      over.awards = Math.max(over.awards || 0, c); const P = (await info()).programs; if (won) { ok(s > 7 && s < 12, say('Awards Night took ' + s.toFixed(1) + ' s')); ok(P <= p0, say((P - p0) + ' shaders made during Awards Night')); }
      const txt = await page.evaluate(() => (document.querySelector('#mwCard h2') || {}).textContent); ok(txt === (won ? 'You won!' : 'You came 2nd'), say('the card after Awards Night says ' + txt)); ok(!(await small()), say('a small button after Awards Night')); await page.evaluate(() => document.querySelector('#mwCard .ok').click()); for (let i = 0; i < 30 && !(await page.evaluate(() => window.__n)); i++) await step(100); await step(100, 6); ok(await page.evaluate(() => window.__n) === 1 && await away(), say('Awards Night does not hand on: ' + await page.evaluate(() => JSON.stringify([window.__n, __making.scene && [__making.scene.t, __making.scene.st, __making.scene.over], !!__making.card(), document.body.className]))));
    }
    await page.evaluate(() => { __making.read.won = () => 3; }); await step(100, 5); const end = await info(); ok(end.calls < 130, say(end.calls + ' draw calls with the trophy up')); for (const k in over) ok(over[k] < 130, say(over[k] + ' draw calls in the ' + k));
    ok(!errs.length, say('page errors: ' + errs.join(' | '))); (notes || []).push(size + ': draw calls ' + bare + ' before, ' + most + ' at work, ' + over.tasting + ' tasting, ' + over.awards + ' awards, ' + end.calls + ' with the trophy');
    await context.close();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const require = createRequire(import.meta.url); let chromium = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright', '/root/node-tools/node_modules/playwright']) { try { chromium = require(p).chromium; break; } catch (e) {} }
  const s = await serve(0), browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), bad = [], notes = [];
  try { await making({ browser, base: 'http://localhost:' + s.port + '/bar/', ok: (c, t) => { if (!c) { bad.push(t); console.log('NO  ' + t); } return c; }, notes }, process.argv[2]); } finally { await browser.close(); await s.close(); }
  for (const n of notes) console.log(n); console.log(bad.length ? bad.length + ' wrong' : 'all good'); process.exit(bad.length ? 1 : 0);
}
