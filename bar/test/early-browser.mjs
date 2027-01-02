#!/usr/bin/env node
/* THE SHOP BEFORE YOU OPEN, in a real browser at three sizes. Run by check-browser.mjs, or alone: node bar/test/early-browser.mjs
 *
 *   a new pub's first screen has the five tabs, the ice and the words for it, a thumb wide each and none over another, a phone's edges and the station buttons included. Nothing opens by itself
 *   a tab whose page is still on its way waits for it, and the sheet comes up with something on it
 *   a level, a table and a wall bought before opening are in the room, in the seats and in the cash, and still there after a refresh
 *   walking to the sign and then opening the shop does not open the pub
 *   the ice and the sign work as they did, with the shop open for business until the sign goes round. Then every bit of it is gone, and the night plays on what was bought */
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONFIG } from '../config.js';

const SIZES = [['phone 390x844', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['phone 844x390', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }], ['desktop 1440x900', { viewport: { width: 1440, height: 900 } }]];
const PUB = { v: 3, seed: 15, night: 9, cash: 2600, rep: 4.4, built: { tap3: 1, jukebox: 1, tv: 1, mixers: 1 }, hires: { server: 1 }, feats: [], promo: {}, chap: { n: 2, nights: 2, cheers: 3, season: 0 }, layout: { stool5: 1, stool6: 1, nextUid: 20, items: [{ uid: 1, id: 'plant', gx: 7, gy: 11, rot: 0 }, { uid: 2, id: 'uncle', wall: 'b', at: 7.5 }, { uid: 10, id: 'table4', gx: 5, gy: 7, rot: 0 }] } };

export async function early({ browser, base, ok, notes }, only) {
  for (const [size, vp] of SIZES) {
    if (only && !size.includes(only)) continue;
    const name = 'before you open, ' + size, context = await browser.newContext(vp), page = await context.newPage(), wide = !vp.hasTouch;
    page.on('pageerror', e => ok(false, name + ': ' + e.message)); await page.route(/cdn\.jsdelivr\.net|supabase\.co/, r => r.abort());
    const until = (f, a, ms = 120000) => page.waitForFunction(f, a, { timeout: ms, polling: 50 }).then(() => true, () => false);
    const up = async () => { await page.goto(base + '?noopening', { waitUntil: 'load' }); ok(await until(() => window.__bar && document.body.classList.contains('ready') && !document.getElementById('loading'), null, 300000), name + ': the home never came up'); };
    const tap = async (sel) => ok(await page.locator(sel).first().click({ timeout: 30000 }).then(() => true, () => false), name + ': could not tap ' + sel);
    const S = (f, a) => page.evaluate(f, a), sheet = (on) => until((on) => { const d = document.getElementById('deco'); return d.classList.contains('on') === on && !d.getAnimations().length; }, on);
    /* (the plaques, the cheers and the menu button are the night's own and checked with it.) Everything there is to tap or read on the first screen: a thumb wide, on the screen, inside a phone's edges, none over another and nothing over any */
    const fair = async (when, I = { top: 0, left: 0, right: 0, bottom: 0 }) => { await page.waitForTimeout(600); const bad = await S((I) => {
      const out = [], see = (e) => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return r.width > 0 && c.visibility !== 'hidden' && c.display !== 'none' && +c.opacity > 0.05; }, tabs = [...document.querySelectorAll('#decoTabs button')];
      if (tabs.length !== 5 || !tabs.every(see)) out.push('the five tabs are not there');
      const R = [...tabs, ...document.querySelectorAll('.wl,.wayto,#askQ,#asks,#menuBtn,#goalText,#rail .tile')].filter(see).map(e => [e.id || e.dataset.top || e.dataset.id || e.className, e.getBoundingClientRect(), e]);
      R.forEach(([i, a, e], k) => {
        if (!/^(goalText|menuBtn)$/.test(i) && (a.width < 43.5 || a.height < 41.5 || !e.closest('#rail') && a.height < 43.5)) out.push(i + ' is ' + Math.round(a.width) + ' by ' + Math.round(a.height)); if (!/^(asks|menuBtn)$/.test(i) && (a.left < I.left - 1 || a.right > innerWidth - I.right + 1 || a.bottom > innerHeight - I.bottom + 1)) out.push(i + ' is off the screen or under its edge');
        for (const [j, b] of R.slice(k + 1)) if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push(i + ' is over ' + j);
        const h = document.elementFromPoint((a.left + a.right) / 2, (a.top + a.bottom) / 2); if (i !== 'goalText' && !(h && e.contains(h))) out.push('something lies over ' + i); });
      if (getComputedStyle(document.getElementById('endNight')).display !== 'none') out.push('Open tomorrow is up'); if (document.querySelector('#how.on,#deco.on,#padCard.on,#chapCard.on,.card.on')) out.push('something opened by itself'); return out; }, I); return ok(!bad.length, name + ', ' + when + ': ' + bad.join(', ')); };

    /* ---- the very first night */
    await page.route(/\/bar\/staff\.js/, async r => { await new Promise(d => setTimeout(d, 5000)); await r.continue().catch(() => {}); });
    await up(); await S(() => window.__bar.play()); ok(await until(() => !window.__bar.home()), name + ': Play never went in'); await fair('night 1'); ok(await S(() => /Fill the ice/.test(document.getElementById('goalText').textContent) && !!document.querySelector('.wl[data-id="ice"]')), name + ': the ice is not named on night 1');
    /* its page is five seconds away: the tab says it was tapped, and nothing comes up empty */
    if (await S(() => !performance.getEntriesByType('resource').some(e => /\/staff\.js/.test(e.name) && e.responseEnd > 0))) { await tap('#decoTabs [data-top="staff"]'); ok(await S(() => document.body.classList.contains('decorating') || document.querySelector('#decoTabs [data-top="staff"]').classList.contains('press')), name + ': a tap on a tab that is not ready did nothing'); } else await tap('#decoTabs [data-top="staff"]');
    ok(await until(() => window.__bar.deco().open), name + ': the Staff tab never opened'); ok(await S(() => !/One moment/.test(document.getElementById('decoList').textContent)), name + ': the sheet came up with nothing on it'); ok(await S(() => document.querySelector('#decoTop small').textContent) === 'Before you open', name + ': the sheet says it is after hours'); await sheet(true);
    ok(await S(() => ![...document.querySelectorAll('.wl')].some(e => e.style.display !== 'none')), name + ': the ice is lit through the sheet'); await tap('#decoClose'); await sheet(false);
    if (vp.hasTouch) { const cdp = await context.newCDPSession(page), I = vp.viewport.width < 500 ? { top: 47, left: 0, right: 0, bottom: 34 } : { top: 0, left: 47, right: 47, bottom: 21 }; if (await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: I }).then(() => true, () => false)) { await fair('with a phone\'s edges', I); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, left: 0, right: 0, bottom: 0 } }); } }
    await S(() => localStorage.setItem('rtb-stations', '1')); await page.unroute(/\/bar\/staff\.js/); await up(); await S(() => window.__bar.play()); await until(() => !window.__bar.home() && document.body.classList.contains('stations')); await fair('with the station buttons'); await S(() => localStorage.removeItem('rtb-stations'));

    /* ---- a later night, with cash in hand */
    await S((b) => { dispatchEvent(new Event('pagehide')); localStorage.removeItem('rtbar.mid'); localStorage.setItem('rtbar.v2', JSON.stringify({ bar: b, queue: [], uid: null, start: { seed: b.seed, night: b.night }, kept: true })); }, PUB); await up(); await S(() => window.__bar.play()); await until(() => !window.__bar.home()); await fair('night 9');
    ok(await until(() => +document.querySelector('#decoTabs [data-top="build"] b').textContent > 0), name + ': Build does not say what the cash buys'); const was = await S(() => ({ cash: window.__bar.summary().cash, seats: window.__bar.ctx().seats.length, w: window.__bar.ctx().map.w, goal: window.__bar.state().goal, event: window.__bar.state().event }));
    /* on the way to the sign, and then the shop: the pub stays shut */
    await S(() => { const q = window.__bar.state().queue; q.push(['use', 'st', 'ice']); }); ok(await until(() => window.__bar.state().iced), name + ': the ice never went in'); await fair('with the ice in');
    await S(() => window.__bar.state().queue.push(['use', 'st', 'sign'])); await until(() => (window.__bar.state().player.task || {}).id === 'sign' && (window.__bar.scale(0), true)); await tap('#decoTabs [data-top="levels"]'); await S(() => window.__bar.scale(1)); await sheet(true); await page.waitForTimeout(2500); ok(await S(() => window.__bar.state().phase === 'open' && !window.__bar.state().player.path.length), name + ': the pub opened while you were in the shop');
    ok(await S((c) => document.getElementById('goalLabel').textContent === 'Cash' && document.getElementById('take').textContent === '$' + c, was.cash), name + ': the plaque is not your cash while you shop');
    /* a level, a wall and a table, by hand */
    await tap('#decoList [data-lv="stools"]'); ok(await until(() => document.getElementById('padCard').classList.contains('on')), name + ': no card for a level'); await page.waitForTimeout(500);
    ok(await S(() => { const a = document.querySelector('.bub.lv').getBoundingClientRect(), q = window.__bar.project(3.45, 7.7, 1.3); return Math.abs(a.left + a.width / 2 - q.x) < 40; }), name + ': the star is not on the stools'); await tap('#buyBtn'); ok(await until(() => (window.__bar.state().layout.lv || {}).stools === 2), name + ': the level was not bought');
    await tap('#decoTabs [data-top="build"]'); await sheet(true); await tap('#decoList [data-expand="wide"]'); ok(await until(() => window.__bar.state().layout.wide === 1 && window.__bar.ctx().map.w === 12), name + ': the wall did not come down in tonight\'s room');
    await tap('#decoTabs [data-top="furnish"]'); await tap('#decoList [data-item="table4"]'); ok(await until(() => window.__bar.deco().mode), name + ': nothing to place'); await page.waitForTimeout(400); await tap('#placeOk'); ok(await until((n) => window.__bar.ctx().seats.length === n + 4 && window.__bar.state().seats.length === n + 4, was.seats), name + ': the table has no seats tonight');
    const spent = CONFIG.upgrade.pieces.stools.base + CONFIG.expand.wide.cost + CONFIG.items.table4.cost, now = () => S(() => ({ cash: window.__bar.summary().cash, seats: window.__bar.ctx().seats.length, w: window.__bar.ctx().map.w, goal: window.__bar.state().goal, event: window.__bar.state().event }));
    { const n = await now(); ok(n.cash === was.cash - spent && n.goal === was.goal && n.event === was.event, name + ': the cash or the night is not right after shopping: ' + JSON.stringify([was, spent, n])); }
    await until(() => !document.querySelector('#placeBar.on')); await page.waitForTimeout(400); await tap('#decoClose'); await sheet(false); await fair('after shopping'); { const c = await S(() => window.__bar.info().calls); ok(c < 130, name + ': ' + c + ' draw calls'); notes.push(name + ': ' + c + ' draw calls'); }
    /* a refresh has all of it */
    await up(); { const n = await now(); ok(n.cash === was.cash - spent && n.seats === was.seats + 4 && n.w === 12 && await S(() => window.__bar.state().phase === 'open' && window.__bar.state().iced && window.__bar.state().layout.lv.stools === 2), name + ': a refresh lost what was bought: ' + JSON.stringify(n)); }
    await S(() => window.__bar.play()); await until(() => !window.__bar.home()); await fair('back from a refresh');
    /* the sign, and it is a night like any other */
    await S(() => { window.__gone = []; const look = () => { const r = document.getElementById('decoTabs').getClientRects().length, p = window.__bar.state().phase; window.__gone.push([p, r]); if (window.__gone.length < 4000) requestAnimationFrame(look); }; look(); });
    if (await S(() => { const w = document.querySelector('.wl[data-id="sign"]'); return !!w && w.style.display !== 'none'; })) await tap('.wl[data-id="sign"]'); else await tap('.wayto.on');
    ok(await until(() => window.__bar.state().phase === 'service'), name + ': the sign did not open the pub'); ok(await until(() => !document.getElementById('decoTabs').getClientRects().length, null, 15000), name + ': the tabs are still there in a night'); ok(await S(() => !window.__bar.deco().open && !document.body.classList.contains('shop') && !window.__gone.some(([p, r]) => p === 'open' && !r)), name + ': the shop is not away, or went before the sign was round');
    await S(() => { window.__bar.auto(true); window.__bar.scale(20); }); ok(await until(() => window.__bar.state().guests > 3, null, 200000), name + ': nobody came'); ok(await S(() => window.__bar.state().stuck === 0), name + ': somebody is stuck'); if (wide) ok(await until(() => window.__bar.state().phase === 'closed', null, 400000), name + ': the night never closed');
    await context.close();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const require = createRequire(import.meta.url); let chromium = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright', '/root/node-tools/node_modules/playwright']) { try { ({ chromium } = require(p)); break; } catch (e) {} }
  const { serve } = await import('./serve.mjs'), s = await serve(0), browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), bad = [], notes = [];
  await early({ browser, base: 'http://localhost:' + s.port + '/bar/', ok: (c, w) => { if (!c) { bad.push(w); console.log('  ' + w); } return c; }, notes }, process.argv[2]).catch(e => bad.push(String(e.stack || e)));
  console.log(notes.join('\n')); await browser.close(); console.log(bad.length ? bad.length + ' problem(s)' : 'the shop before you open is right'); process.exit(bad.length ? 1 : 0);
}
