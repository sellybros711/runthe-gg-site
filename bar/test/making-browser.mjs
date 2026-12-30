#!/usr/bin/env node
/* THE MAKING OF A DRINK, watched, in a real browser at three sizes and on made-up numbers: node bar/test/making-browser.mjs [size]
 *
 *   the late pub with everything it owns, open and busy: nothing of a drink in the works is on the screen
 *   the session, at every crew size: each face whole on the screen, no face behind another, no line and no point on any face, no glass that ever reads less, and each glass ends at what the rules said
 *   the question waits, and is asked on a skip too. A tap speeds it up. Skip ends it. It hands on once, and the bar is as it was
 *   a held breath before a burst is the same picture as one before nothing
 *   the cards and Awards Night, won and lost, on the rules' own shape: each plays to its end by itself or is skipped, hands on once
 *   under 130 draw calls all the way, no page error, and no shader made at a moment that would be felt */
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
const NIGHT = (won) => ({ id: 'h1', nm: 'Smoky Sunday', c: won ? 33 : 26, rivals: [['The Nervous Flamingo', 29], ['Sorry About Dave', 23], ['A Bar Nobody Knows', 19], ['Mostly Olives', 12]].map(([name, c]) => ({ name, c })), won: won ? 1 : 0, pay: won ? 420 : 0, ...(won ? {} : { beat: 29 }) });
/* a session as the rules leave it (`S.lw`). `held`: [[which beat, 'run' or 'hush']] */
const WHO = ['you', 'server', 'bartender', 'barback', 'cook', 'security', 'server2'], ST = ['taste', 'looks', 'kick', 'twist'], pts = (a) => Object.fromEntries(ST.map((k, i) => [k, a[i]]));
const lwOf = ({ crew, id = 'h1', n = 2, held = [[2, 'run'], [5, 'hush']], pours = 0, ask = 0, last = 0 }) => {
  const from = [14, 18, 12, 15], beats = Array.from({ length: 9 }, (_, i) => { const h = held.find(q => q[0] === i); return { who: WHO[(i * 5 + 1) % crew], stat: ST[(i * 3 + n) % 4], v: h && h[1] === 'run' ? 13 : 1 + i % 4, ...(h ? (h[1] === 'run' ? { run: 4 } : { hush: 1 }) : i > 6 ? { sip: 1 } : {}) }; });
  const sum = (L) => { const a = from.slice(); a[0] += pours; for (const b of L) a[ST.indexOf(b.stat)] += b.v; return pts(a); }, base = { id, n, of: 3, last, aim: 'taste', pours, from: pts(from) };
  return { whole: { ...base, beats, to: sum(beats) }, half: ask ? { ...base, beats: beats.slice(0, 5), ask, to: sum(beats.slice(0, 5)) } : null };
};

export async function making({ browser, base, ok, notes }, only) {
  for (const [size, vp] of SIZES) {
    if (only && !size.includes(' ' + only)) continue;
    const context = await browser.newContext(vp), page = await context.newPage(), errs = [], say = (t) => 'the making of it, ' + size + ': ' + t; page.on('pageerror', e => errs.push(e.message));
    await page.route(/cdn\.jsdelivr\.net|supabase\.co/, r => r.abort()); await page.clock.install();
    await page.addInitScript(b => { try { localStorage.setItem('rtbar.v2', JSON.stringify({ bar: b, queue: [], uid: null, start: { seed: b.seed, night: b.night }, kept: true })); } catch (e) {} }, late());
    await page.goto(base + '?play&noopening&making', { waitUntil: 'load', timeout: 120000 }); await page.waitForFunction(() => window.__bar && document.body.classList.contains('ready') && window.__making && __making.room, null, { timeout: 120000 });
    await page.evaluate(() => { __bar.auto(true); __bar.scale(12); }); await page.waitForFunction(() => __bar.state().phase === 'service' && __bar.state().tick > 700, null, { timeout: 240000 });
    await page.evaluate(() => { __bar.auto(false); __bar.scale(0); });
    await page.clock.pauseAt(Date.now() + 5000); const step = async (ms, n = 1) => { for (let i = 0; i < n; i++) await page.clock.fastForward(ms); }, info = () => page.evaluate(() => __bar.info());
    /* serving: nothing of it, whatever the rules might send */
    await page.evaluate(() => { for (const k of ['idea', 'inspired', 'ppoint', 'worked']) __making.fx({ k, stat: 'taste', text: 'taste', v: 4, who: 'you' }); }); await step(100, 4); const bare = (await info()).calls;
    ok(await page.evaluate(() => !document.querySelector('.mwRack') && !__making.scene && !__making.points() && ![...document.querySelectorAll('#mw *')].some(e => e.getBoundingClientRect().width)), say('something of a drink in the works shows while the pub is serving'));
    const small = () => page.evaluate(() => [...document.querySelectorAll('#mwCard button,#mwScene button')].map(b => b.getBoundingClientRect()).filter(b => b.width && (b.width < 44 || b.height < 44)).length), away = () => page.evaluate(() => !__making.scene && !__making.card() && !document.body.classList.contains('mwOn')), W = vp.viewport.width, H = vp.viewport.height, over = {};
    await page.evaluate(() => { __bar.state().phase = 'after'; }); for (let p = -1, q = 0; p !== q;) { p = q; await step(100, 20); q = (await info()).programs; }   // the rest of the pub's own shaders, made at leisure, are not the session's
    const begin = (o) => page.evaluate(({ lw, o, WHO }) => { window.__n = 0; window.__asked = 0; const you = __making.crew()[0]; __making.session({ lw: lw.half || lw.whole, way: o.way, best: { taste: 26, looks: 24, kick: 40, twist: 17 }, crew: [you, ...[9026, 9142, 9117, 9196, 9055, 9312].map((look, i) => ({ look, who: WHO[i + 1], wear: { shirt: 0x24508f, pants: 0x1c1c1c, apron: true } }))].slice(0, o.crew), advise: (k, a) => { window.__asked = k + a; return lw.whole; } }, () => { window.__n++; }); }, { lw: lwOf(o), o, WHO }).then(() => page.waitForFunction(() => !!__making.scene, null, { polling: 50, timeout: 60000 }));
    /* what is on the screen this moment */
    const seen = () => page.evaluate(() => ({ n: window.__n, F: __making.faces(), T: __making.tags(), D: __making.dots(), num: [...document.querySelectorAll('.mwRack b')].map(b => +b.textContent), dark: +((document.querySelector('.mwHush') || { style: {} }).style.opacity || 0), ask: !!document.querySelector('.mwAsk'), calls: __bar.info().calls }));
    const watch = async (o, what, most = 400) => {
      let was = [0, 0, 0, 0], last = null, t = 0; const wrong = {}, no = (k, v) => { if (!(k in wrong)) wrong[k] = (t / 10).toFixed(1) + ' s: ' + v; };
      for (; t < most; t++) {   // what is written on the glass goes by where they were a frame ago, so what is looked at is always the second of two frames as far apart as they are on a phone
        await step(83); await step(17); const R = await seen(); if (R.n) break; if (R.ask && o.stop) break; over.session = Math.max(over.session || 0, R.calls); if (R.num.length) { last = R.num; R.num.forEach((v, i) => { if (v < was[i]) no('a glass reads less', was + ' then ' + R.num); }); was = R.num; }
        if (t < 1) continue; const F = R.F.filter(f => f[1]); if (F.length !== o.crew) no('somebody is missing', F.length);
        for (const [k, c] of F) { for (const b of R.T) { const x = Math.max(b[0], Math.min(c[0], b[2])), y = Math.max(b[1], Math.min(c[1], b[3])); if (Math.hypot(x - c[0], y - c[1]) < c[2] * 0.8) no('a line on a face', k); } for (const b of R.D) if (Math.hypot((b[0] + b[2]) / 2 - c[0], (b[1] + b[3]) / 2 - c[1]) < c[2] * 0.85) no('a point on a face', k);
          if (R.dark === 0 && (c[0] - c[2] * 0.8 < 0 || c[0] + c[2] * 0.8 > W || c[1] - c[2] * 0.9 < 0 || c[1] + c[2] * 0.9 > H)) no('a face off the screen', k + ' ' + c.map(Math.round)); for (const [j, d] of F) if (j < k && Math.hypot(d[0] - c[0], d[1] - c[1]) < d[2] * 0.95 + c[2] * 0.4) no('a face behind a head', k + ' ' + j); }
      }
      for (const k in wrong) ok(false, say(what + ', ' + k + ' at ' + wrong[k])); return { s: t / 10, last };
    };
    const big = W > 1000, way = ['build', 'shake', 'stir', 'muddle', 'flame'];
    for (const crew of big ? [1, 4, 7] : [1, 2, 3, 4, 5, 6, 7]) {
      const o = { crew, way: way[crew % 5], id: 'h' + crew, pours: crew % 2 ? 6 : 0, last: crew % 3 === 1 ? 1 : 0, n: crew % 3 === 1 ? 3 : 1 }, name = 'the session with ' + crew; await begin(o); await step(100, 13); if (crew !== 4) await page.mouse.click(W / 2, H * 0.4); const p0 = (await info()).programs, q = await watch(o, name), to = lwOf(o).whole.to;
      ok(JSON.stringify(q.last) === JSON.stringify(ST.map(k => to[k])), say(name + ' ended at ' + q.last + ', not ' + ST.map(k => to[k]))); ok(crew === 4 ? q.s >= 17 && q.s <= 30 : q.s > 5 && q.s < 16, say(name + ' took ' + q.s + ' s')); ok((await info()).programs <= p0 + 1, say(name + ' made ' + ((await info()).programs - p0) + ' shaders on the way')); await step(100, 6); ok(await page.evaluate(() => window.__n) === 1 && await away(), say(name + ' does not hand on once'));
    }
    /* the question, on a skip, and it waits */
    await begin({ crew: 3, way: 'stir', ask: 1 }); await step(100, 12); await page.evaluate(() => document.querySelector('.mwSkip').click()); await step(100, 8); let q = await seen(); ok(q.ask, say('a skip does not stop at the question')); ok(!(await small()), say('a small button on the question')); await step(100, 60); await page.mouse.click(W / 2, 8); await step(100, 3); ok((await seen()).ask, say('the question does not wait'));
    ok(await page.evaluate(() => { const r = document.querySelector('.mwAsk').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && __making.faces().every(([, f]) => f && f[1] + f[2] * 0.8 < r.top); }), say('the question is off the screen or over a face')); await page.evaluate(() => document.querySelectorAll('.mwAsk button')[1].click()); await step(100, 12); ok(await page.evaluate(() => window.__asked === '1smooth' && !document.querySelector('.mwAsk')), say('the answer is not sent')); await page.evaluate(() => document.querySelector('.mwSkip').click()); let ends = null; for (let i = 0; i < 40 && !(await page.evaluate(() => window.__n)); i++) { await step(100); const z = await seen(); if (z.num.length) ends = z.num; } const want = lwOf({ crew: 3 }).whole.to; ok(JSON.stringify(ends) === JSON.stringify(ST.map(k => want[k])), say('skipped, it ended at ' + ends)); await step(100, 6); ok(await away() && await page.evaluate(() => window.__n) === 1, say('a skip does not end it'));
    /* THE HUSH: the same picture whichever it is, to the last frame before */
    const breath = async (kind) => { await begin({ crew: 4, way: 'shake', held: [[1, kind]] }); const L = []; let in_ = 0; for (let i = 0; i < 90; i++) { await step(100); const s = await page.evaluate(() => { const d = document.querySelector('.mwHush'), c = __making.stage3.camera.position; if (!d) return '0'; return [+(d.style.opacity || 0), [...document.querySelectorAll('.mwTag')].map(e => e.textContent).join(), document.querySelector('.mwRack').textContent, [c.x, c.y, c.z].map(v => v.toFixed(4)).join(), __making.dots().length].join('|'); }), up = +s.split('|')[0]; if (in_ && up < in_) break; if (up) { in_ = up; L.push(s); } } await page.evaluate(() => { __making.scene.over = true; }); await step(100, 8); return L; };
    if (!big) { const a = await breath('run'), b = await breath('hush'); ok(a.length > 15 && JSON.stringify(a) === JSON.stringify(b), say('a held breath gives itself away after ' + a.findIndex((s, i) => s !== b[i]) + ' of ' + a.length + ' frames: ' + a.find((s, i) => s !== b[i]) + ' and ' + b.find((s, i) => s !== a[i]))); }
    ok(await page.evaluate(() => { let n = 0; __making.stage3.world.traverse(o => { if (o.userData.piece === 'lamps' && !o.visible) n++; }); return n; }) === 0, say('the lamps stay off after a session'));
    await page.evaluate(() => { __bar.state().phase = 'setup'; __making.fx({ k: 'classic', id: 'negroni', line: 'Three parts, same size.' }); __making.fx({ k: 'unlock', kind: 'mixins', id: 'aperol' }); __making.fx({ k: 'unlock', kind: 'techniques', id: 'stir' }); __making.fx({ k: 'unlock', kind: 'flavors', id: 'smoky' }); }); await step(100, 12);
    ok(await page.evaluate(() => document.querySelectorAll('#mwCard .in').length === 1 && /You found the Negroni/.test(document.querySelector('#mwCard').textContent) && /New: orange aperitif, stirring and smoky flavor/.test(document.querySelector('#mwCard').textContent)), say('four things found are not one card: ' + await page.evaluate(() => document.querySelector('#mwCard').textContent)));
    ok(await page.evaluate(() => { const r = document.querySelector('#mwCard .in').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; }), say('the card is off the screen')); ok(!(await small()), say('a button under a thumb wide on the card')); await page.mouse.click(W / 2, 6); await step(100, 5); ok(await away(), say('one tap does not close the card'));
    await page.evaluate(() => { __making.fx({ k: 'unlock', kind: 'mixins', id: 'aperol' }); }); await step(100, 6); ok(await away(), say('the same thing found is told twice'));
    const onStage = () => page.evaluate(() => { const F = __making.faces().filter(f => f[1]), T = __making.tags(); for (const [k, c] of F) { for (const b of T) { const x = Math.max(b[0], Math.min(c[0], b[2])), y = Math.max(b[1], Math.min(c[1], b[3])); if (Math.hypot(x - c[0], y - c[1]) < c[2] * 0.85) return 'a place is on the face of ' + k; } for (let i = 0; i < 9; i++) { const h = __making.faceOf('nf' + i); if (h && Math.hypot(h[0] - c[0], h[1] - c[1]) < h[2] + c[2]) return 'the crowd is over ' + k; } if (c[0] < c[2] * 0.7 || c[0] > innerWidth - c[2] * 0.7) return k + ' is off the screen'; } return ''; });
    await page.evaluate(() => { const S = __bar.state(); S.lab = S.lab || { n: 0, d: [] }; S.result = { awards: { none: 1 } }; S.no++; window.__q = __making.closing(() => {}); }); ok(!(await page.evaluate(() => window.__q)), say('a season with no drink plays a scene'));
    for (const won of [1, 0]) {
      await page.evaluate((a) => { window.__n = 0; const S = __bar.state(); S.no += 28; S.result = { ...(S.result || {}), awards: a }; S.lab.tr = a.won ? [28] : []; __making.closing(() => { window.__n++; }); }, NIGHT(won)); await page.waitForFunction(() => !!__making.scene || document.body.classList.contains('mwOn'), null, { timeout: 30000, polling: 50 }).catch(() => {}); await step(100, 14); const p0 = (await info()).programs; let s = 1.4, c = 0;
      if (won) for (; s < 14 && !(await page.evaluate(() => __making.card())); s += 0.2) { await step(200); c = Math.max(c, (await info()).calls); const bad = await onStage(); if (bad) { ok(false, say('Awards Night at ' + s.toFixed(1) + ' s: ' + bad)); } } else { await page.mouse.click(W / 2, H / 3); await step(100, 5); c = (await info()).calls; await step(100, 18); }
      over.awards = Math.max(over.awards || 0, c); const P = (await info()).programs; if (won) { ok(s > 7 && s < 12, say('Awards Night took ' + s.toFixed(1) + ' s')); ok(P <= p0, say((P - p0) + ' shaders made during Awards Night')); }
      const txt = await page.evaluate(() => (document.querySelector('#mwCard h2') || {}).textContent); ok(txt === (won ? 'You won!' : 'You came 2nd'), say('the card after Awards Night says ' + txt)); ok(!(await small()), say('a small button after Awards Night')); await page.evaluate(() => document.querySelector('#mwCard .ok').click()); for (let i = 0; i < 30 && !(await page.evaluate(() => window.__n)); i++) await step(100); await step(100, 6); ok(await page.evaluate(() => window.__n) === 1 && await away(), say('Awards Night does not hand on: ' + await page.evaluate(() => JSON.stringify([window.__n, __making.scene && [__making.scene.t, __making.scene.st, __making.scene.over], !!__making.card(), document.body.className]))));
    }
    await page.evaluate(() => { __making.read.won = () => 3; }); await step(100, 5); const end = await info(); ok(end.calls < 130, say(end.calls + ' draw calls with the trophy up')); for (const k in over) ok(over[k] < 130, say(over[k] + ' draw calls in the ' + k));
    ok(!errs.length, say('page errors: ' + errs.join(' | '))); (notes || []).push(size + ': draw calls ' + bare + ' serving, ' + over.session + ' in a session, ' + over.awards + ' awards, ' + end.calls + ' with the trophy');
    await context.close();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const require = createRequire(import.meta.url); let chromium = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright', '/root/node-tools/node_modules/playwright']) { try { chromium = require(p).chromium; break; } catch (e) {} }
  const s = await serve(0), browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), bad = [], notes = [];
  try { await making({ browser, base: 'http://localhost:' + s.port + '/bar/', ok: (c, t) => { if (!c) { bad.push(t); console.log('NO  ' + t); } return c; }, notes }, process.argv[2]); } finally { await browser.close(); await s.close(); }
  for (const n of notes) console.log(n); console.log(bad.length ? bad.length + ' wrong' : 'all good'); process.exit(bad.length ? 1 : 0);
}
