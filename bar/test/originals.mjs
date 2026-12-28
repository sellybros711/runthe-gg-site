#!/usr/bin/env node
/* A DRINK OF YOUR OWN, made and poured in a real browser at three sizes. Run by check-browser.mjs, or alone: node bar/test/originals.mjs
 *
 *   the way in is the menu's last line, or the test corner. Nothing about it opens by itself
 *   five steps in the pour's own close look: the glass fills as you pick, every pick is a thumb wide and on the screen, no shader is made on the way in, none as you pick
 *   it is worked on for a night, and the crew's question waits with a dot on the Menu tab
 *   a name the filter refuses says so and is not sent. A good one goes on the menu, on one line, and the menu never offers to rename it
 *   what was designed is what is poured, garnish and all, and no shader is made on the way into that either
 *   launch night: four cards that turn one at a time, readable all along, and the draw calls stay under the late pub's */
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONFIG } from '../config.js';

const SIZES = [['phone 390x844', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['phone 844x390', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }], ['desktop 1440x900', { viewport: { width: 1440, height: 900 } }]];
const PUB = { v: 3, seed: 15, night: 13, cash: 2600, rep: 4.4, built: { tap3: 1, mixers: 1, kitchen: 1, cocktails: 1 }, hires: { server: 1, bartender: 1 }, feats: [], promo: {}, chap: { n: 3, nights: 2, cheers: 3, season: 0 }, layout: { nextUid: 20, items: [] } };
const WORK = { id: 'h1', k: 'c', b: 'whiskey', t: 'bright', i: ['lemon', 'soda'], g: 'tall', r: 'lemon', a: 'taste', d: ['push', null], paid: 200 };

export async function originals({ browser, base, ok, notes }, only) {
  for (const [size, vp] of SIZES) {
    if (only && !size.includes(only)) continue;
    const name = 'a drink of your own, ' + size, context = await browser.newContext(vp), page = await context.newPage(), wide = !vp.hasTouch;
    page.on('pageerror', e => ok(false, name + ': ' + e.message)); await page.route(/cdn\.jsdelivr\.net|supabase\.co/, r => r.abort());
    await page.addInitScript((bar) => { try { if (!localStorage.getItem('rtbar.v2')) localStorage.setItem('rtbar.v2', JSON.stringify({ bar, queue: [], uid: null, start: { seed: bar.seed, night: bar.night }, kept: true })); } catch (e) {} }, PUB);
    const until = (f, a, ms = 120000) => page.waitForFunction(f, a, { timeout: ms, polling: 100 }).then(() => true, () => false), rest = () => until(() => { const p = window.__bar.prep(); return !!p && p.ready && !p.left.length; }), made = () => page.evaluate(() => window.__bar.prep().made);
    const tap = async (sel) => { const e = page.locator(sel).first(); await e.scrollIntoViewIfNeeded({ timeout: 20000 }).catch(() => {}); const did = await e.click({ timeout: 20000 }).then(() => true, () => false); return ok(did, name + ': could not tap ' + sel); };
    await page.goto(base + '?noopening', { waitUntil: 'load' }); await until(() => window.__bar && document.body.classList.contains('ready') && !document.getElementById('loading'), null, 300000); await page.evaluate(() => window.__bar.play()); await until(() => !window.__bar.home());
    const close = async () => { await page.evaluate(() => { window.__bar.auto(true); window.__bar.scale(20); }); await until(() => window.__bar.state().phase === 'closed', null, 400000); await page.evaluate(() => { window.__bar.auto(false); window.__bar.scale(1); }); };
    const lock = async () => { await page.evaluate(() => { document.getElementById('results').classList.remove('on'); window.__bar.state().queue.push(['lockup']); }); await until(() => window.__bar.state().phase === 'after'); await page.evaluate(() => { const S = window.__bar.state(); if (S.card) S.queue.push(['pick', 0]); }); await until(() => !window.__bar.state().card || window.__bar.state().picked !== null); };
    const page_ = async () => { if (!await page.evaluate(() => window.__bar.deco().open)) await tap('#decoTabs [data-top="menu"]'); await until(() => !!document.querySelector('#decoSub [data-tab="originals"]')); await tap('#decoSub [data-tab="originals"]'); await until(() => !!document.querySelector('.og')); };
    /* every button is a thumb's size, and the words on a computer can be read */
    const fair = async (box, what) => { const r = await page.evaluate(([box, wide]) => { const out = []; for (const b of document.querySelectorAll(box + ' button, ' + box + ' input')) { const r = b.getBoundingClientRect(); if (r.width && (r.width < 43.5 || r.height < 43.5)) out.push('small: ' + b.textContent.slice(0, 20) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); if (r.width && (r.left < -1 || r.right > innerWidth + 1)) out.push('off the side: ' + b.textContent.slice(0, 20)); } if (wide) for (const e of document.querySelectorAll(box + ' *')) if (!e.closest('svg') && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && e.getClientRects().length && parseFloat(getComputedStyle(e).fontSize) < 15) out.push('words of ' + getComputedStyle(e).fontSize + ': ' + e.textContent.slice(0, 20)); return out; }, [box, wide]); ok(!r.length, name + ': ' + what + ': ' + r.slice(0, 4).join(', ')); };

    /* ---- making one */
    await close(); await lock(); ok(await until(() => !document.querySelector('#mk.on') && !document.querySelector('.og')), name + ': it opened by itself');
    await tap('#decoTabs [data-top="menu"]'); ok(await until(() => !!document.querySelector('[data-ours]')), name + ': the menu has no line to start one'); await tap('[data-ours]'); ok(await until(() => !!document.querySelector('[data-make]')), name + ': the menu\'s line did not go to the page'); await fair('.og', 'the page');
    await rest(); const n0 = await made(); await tap('[data-make]'); ok(await until(() => document.getElementById('mk').classList.contains('on') && window.__bar.povShown()), name + ': the glass never came up'); ok(await made() === n0, name + ': ' + (await made() - n0) + ' shaders were made on the way to it');
    const step = async (k, sels) => { await tap('#mkS [data-step="' + k + '"]'); await fair('#mk', 'step ' + (k + 1)); for (const s of sels) await tap('#mkB ' + s); };
    await step(0, ['[data-b="whiskey"]']); await step(1, ['[data-i="lemon"]', '[data-i="soda"]']); await step(2, ['[data-t="bright"]']); await step(3, ['[data-g="coupe"]', '[data-r="salt"]', '[data-g="tall"]', '[data-r="lemon"]']); ok(/Shares|glasses/.test(await page.evaluate(() => { document.querySelector('#mkB [data-g="rocks"]').click(); const t = document.getElementById('mkB').textContent; document.querySelector('#mkB [data-g="tall"]').click(); return t; })), name + ': the rack it shares is not said'); await step(4, ['[data-a="taste"]']);
    ok(await made() === n0, name + ': ' + (await made() - n0) + ' shaders were made while it was being picked');
    { const q = await page.evaluate(() => { const r = document.getElementById('mkP').getBoundingClientRect(), g = document.querySelector('#mkF .go').getBoundingClientRect(); return { say: document.getElementById('mkT').textContent, go: document.querySelector('#mkF .go').textContent, in: g.bottom <= innerHeight + 1 && g.right <= innerWidth + 1, room: innerWidth > innerHeight ? r.left / innerWidth : r.top / innerHeight, over: ['top', 'decoTabs', 'endNight', 'goal'].filter(i => { const e = document.getElementById(i); return e && getComputedStyle(e).visibility !== 'hidden' && e.getClientRects().length; }) }; });
      ok(/Whiskey 3, Lemon 1, Soda 3/.test(q.say) && q.go.includes('$' + CONFIG.originals.cost[2]) && q.in && q.room > 0.35 && !q.over.length, name + ': the last step is not right: ' + JSON.stringify(q)); }
    const cash = await page.evaluate(() => window.__bar.summary().cash); await tap('#mkF .go'); ok(await until(() => !!(window.__bar.state().lab || {}).p), name + ': work never started'); ok(await until(() => !document.querySelector('#mk.on') && !window.__bar.povShown() && !!document.querySelector('.og .stats')), name + ': it did not come back to the page'); ok(await page.evaluate(() => window.__bar.summary().cash) === cash - CONFIG.originals.cost[2], name + ': it cost something else');

    /* ---- a night of work, seen in the room: the jar, a token, and the crew's question after */
    await page.evaluate(() => window.__bar.state().queue.push(['end'])); await until(() => window.__bar.state().phase === 'open'); await close(); ok(await page.evaluate(() => window.__bar.state().result.lab.work.n) === 1, name + ': the night was not worked'); await lock();
    ok(await until(() => document.querySelector('#decoTabs [data-top="menu"]').classList.contains('due')), name + ': nothing says that a question waits'); ok(await page.evaluate(() => window.__bar.things().some(t => t.id === 'corner' && t.k === 1)), name + ': the test corner does not say so either');
    await page_(); await fair('.og', 'the question'); await tap('[data-advise="1:push"]'); ok(await until(() => window.__bar.state().lab.p.d[0] === 'push'), name + ': the answer was not taken');

    /* ---- the name */
    await page.evaluate((b) => window.__bar.load(b), { ...PUB, lab: { n: 0, d: [], p: { ...WORK, n: 2, x: [70, 30, 60, 30] } } }); await until(() => window.__bar.state().phase === 'open'); await close(); await lock(); await page_(); ok(await until(() => !!document.getElementById('ogName')), name + ': a drink that is done has no place for a name'); await fair('.og', 'the name');
    await page.fill('#ogName', 'shit'); await tap('[data-launch]'); ok(await page.evaluate(() => !document.querySelector('.og .no').hidden && window.__bar.state().lab.d.length === 0 && !window.__bar.state().queue.length), name + ': a name we will not put up was not refused');
    await page.fill('#ogName', 'Low Embers'); await tap('[data-launch]'); ok(await until(() => (window.__bar.state().lab.d[0] || {}).nm === 'Low Embers' && Object.keys(window.__bar.state().layout.house || {}).length === 1), name + ': it did not go on the menu');
    await tap('#decoSub [data-tab="menu"]'); ok(await until(() => !!document.querySelector('[data-sec="ours"] [data-d="h1"]')), name + ': the menu does not list it under Ours'); ok(await page.evaluate(() => document.querySelectorAll('[data-d="h1"]').length) === 1, name + ': the menu lists it twice'); await tap('[data-sec="ours"] [data-d="h1"] .mL'); ok(await until(() => !!document.querySelector('[data-d="h1"] [data-star]')), name + ': it does not open'); ok(await page.evaluate(() => !document.querySelector('[data-d="h1"] [data-sub="name"]')), name + ': the menu offers to rename it, and the rules refuse'); await fair('[data-sec="ours"]', 'its line');

    /* ---- poured as it was designed */
    const line = await page.evaluate(() => Object.keys(window.__bar.state().layout.house)[0]); await page.evaluate(() => window.__bar.state().queue.push(['end'])); await until(() => window.__bar.state().phase === 'open'); for (const [c, f] of [[['use', 'st', 'ice'], () => window.__bar.state().iced], [['use', 'st', 'sign'], () => window.__bar.state().phase === 'service']]) { await page.evaluate((c) => window.__bar.state().queue.push(c), c); await until(f); }
    await rest(); const n1 = await made(); await page.evaluate((l) => window.__bar.state().queue.push(['use', 'st', l]), line); ok(await until(() => window.__bar.povShown()), name + ': the pour never came'); await page.waitForTimeout(600); ok(await made() === n1, name + ': ' + (await made() - n1) + ' shaders were made on the way to its pour');
    ok(await page.evaluate(() => /Low Embers/.test(document.getElementById('pourName').textContent) && /Whiskey 4/.test(document.getElementById('recipeCard').textContent.replace(/\s+/g, ' ')) && /Lemon 1/.test(document.getElementById('recipeCard').textContent)), name + ': the recipe is not the one that was made');
    await page.evaluate(() => { const P = window.__bar.state().player, r = window.__bar.ctx().cfg.drinks.h1.recipe, n = r.reduce((a, q) => a + q[1], 0); P.parts = r.map(([i, k]) => [i, k / n * 0.92]); P.stage = r.length; P.fill = 0.92; }); await page.waitForTimeout(700); ok(await made() === n1, name + ': its garnish made a shader'); await page.evaluate(() => window.__bar.state().queue.push(['mix'])); ok(await until(() => window.__bar.state().player.tray.some(c => c.d === 'h1' && c.pf) || window.__bar.state().served > 0), name + ': it was not poured'); await page.evaluate(() => window.__bar.state().queue.push(['leave']));

    /* ---- launch night */
    await close(); ok(await until(() => document.querySelectorAll('#resCards .four button').length === 4), name + ': the critics sent no cards'); const early = await page.evaluate(() => [...document.querySelectorAll('#resCards .four button')].map(b => b.getAttribute('aria-label'))); ok(early.length === 4 && early.every(t => /of 10\. \S/.test(t)), name + ': a card cannot be read before it turns');
    ok(await until(() => document.querySelectorAll('#resCards .up').length === 4, null, 40000), name + ': the cards never turned'); await page.evaluate(() => document.getElementById('resCards').scrollIntoView()); await fair('#resCards', 'the cards'); await tap('#resCards .four button'); ok(await page.evaluate(() => !document.querySelector('#resCards .y').hidden), name + ': a card does not say why');
    const T = await page.evaluate(() => ({ c: window.__bar.state().result.lab.cards.c, sum: document.querySelector('#resCards .sum').textContent, calls: window.__bar.info().calls })), total = T.c.reduce((a, b) => a + b); ok(T.sum.startsWith(total + ' of 40.'), name + ': the sum on the card is not the sum of the cards'); ok(T.calls < 130, name + ': ' + T.calls + ' draw calls');
    notes.push(name + ': ' + total + ' of 40, ' + T.calls + ' draw calls'); await context.close();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const require = createRequire(import.meta.url); let chromium = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright', '/root/node-tools/node_modules/playwright']) { try { ({ chromium } = require(p)); break; } catch (e) {} }
  const { serve } = await import('./serve.mjs'), s = await serve(0), browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), bad = [], notes = [];
  await originals({ browser, base: 'http://localhost:' + s.port + '/bar/', ok: (c, w) => { if (!c) { bad.push(w); console.log('  ' + w); } return c; }, notes }, process.argv[2]).catch(e => bad.push(String(e.stack || e)));
  await browser.close(); await s.close(); for (const n of notes) console.log('  ' + n); if (bad.length) { console.error('Run The Pub originals: ' + bad.length + ' problem(s)'); for (const b of bad) console.error('  ' + b); process.exit(1); } console.log('Run The Pub originals: ok');
}
