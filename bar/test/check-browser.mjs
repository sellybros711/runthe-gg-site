#!/usr/bin/env node
/* Run The Pub in a real browser: a whole night, on a phone and a desktop.
 *
 *   node bar/test/check-browser.mjs                  all of it
 *   node bar/test/check-browser.mjs phone early      only these parts. CI runs each part on its own machine, side by side (.github/workflows/bar-browser.yml)
 *
 * Chromium, 390x844 and 1440x900, against test/serve.mjs. It holds what only
 * a browser can:
 *
 *   it boots straight into night 1 with no console error and no guide or card open
 *   the ice is lit and named for a new player; a tap on it, in the room, walks there. There is no bar of buttons
 *   a clean rack, a dirty table and its cash are lit, counted and a thumb wide; the arrow at the edge; the keys on the signs; the words are
 *   quiet from night 5; the menu's Station buttons switch brings the old bar back
 *   a tap on the floor walks there
 *   the pour: the camera drops to the glass; holding the button fills it, letting go puts it on the tray
 *   a whole night played by the goal line bot ends on the night's card;
 *   lock up, buy from the shop after hours (an upgrade, a level), furnish (a floor, a four-top), open tomorrow, and it is night 2
 *   the menu is a chalkboard in a dive and a card in a wine bar: a price nudged, a special, a house drink named, a beer swapped, all on the menu
 *   a refresh keeps the bar (on the device); a party in line at the door shows on the chalk chip;
 *   cash left at a seat shows as its sum on the Clear chip
 *   after close the five tabs stand at the bottom (a column on a sideways phone), a thumb wide and clear of the safe area at three sizes, and are not there
 *   in a night, and they are there again before the next one opens (early-browser.mjs has the rest of that); a tab swaps the sheet and never closes it, the open tab, Done and a pull down do; the goal line opens the tab it names
 *   every row of every page of the shop has a picture, and none is blank, one colour or cut off
 *   trouble: a Trouble bubble, the choice card, a fight won with the SWING timing, your own drinks blur the room
 *   chapter 2: happy hour shows, the kitchen window can be tapped, a rum and cola is two holds, sound switches
 *   the regulars: tomorrow on the night card, the book and the coasters, the usual in one tap, a new heart shown
 *   a pub with a drink of its own waits for that drink's rules behind the loading screen, pours it, and leaves nothing of it to the next pub
 *   a drink of your own is made, named, poured and judged at three sizes (originals.mjs)
 *   a guest leaves it to you, and the crew move up: at three sizes (choice-browser.mjs)
 *   everybody who works here, a page each, a new job and training: at three sizes (crew-browser.mjs)
 *   leaving the page stops the night: a short look away goes straight on, a longer one (or Continue on the home) gets
 *   the welcome back card with the night's own numbers, then 3, 2, 1, and only then does the clock run
 *   the room's buttons are there until the pour is drawn, and no shader is made while the view changes (view-switch.mjs)
 *   under 150 draw calls, and the biggest pub there is, furnished and staffed, under 130; every sign, bubble and button a thumb uses is 44 by 44
 *   on a desktop no words are under 15 px on the home, in a night, at the taps, on the night card or in the shop
 *   what it takes to start playing, as it is sent (gzip), is under 496 KB (531 for a pub that owns the late pieces)
 *
 * The frame rate on a real phone is not something a software renderer can
 * say. The page shows its own with ?debug, for a person to read. */
import { createRequire } from 'node:module';
import { gzipSync } from 'node:zlib';
import { serve } from './serve.mjs';
import { viewSwitch } from './view-switch.mjs';
import { originals, maker } from './originals.mjs';
import { early } from './early-browser.mjs';
import { choice } from './choice-browser.mjs';
import { crew } from './crew-browser.mjs';
import { CONFIG } from '../config.js';
import { buildMap, canPlace, canHang, canSpot } from '../map.js';
import { coastersFor } from '../sim.js';
import { GRIPES } from '../book.js';
const require = createRequire(import.meta.url);
let chromium = null;
try { ({ chromium } = require('playwright')); }
catch (_) { for (const p of ['/opt/node22/lib/node_modules/playwright', '/root/node-tools/node_modules/playwright']) { try { ({ chromium } = require(p)); break; } catch (e) {} } }
if (!chromium) { console.error('playwright is not installed'); process.exit(2); }

/* THE PARTS. None needs another. A name that is not here is an error, and parts.test.mjs holds the workflow to this list, so none can be left out without a test failing */
const PARTS = ['phone', 'desktop', 'switch', 'originals', 'early', 'choice', 'crew'], asked = process.argv.slice(2), odd = asked.filter(a => !PARTS.includes(a));
if (odd.length) { console.error('no such part: ' + odd.join(', ') + '. The parts: ' + PARTS.join(', ')); process.exit(2); }
const parts = asked.length ? PARTS.filter(p => asked.includes(p)) : PARTS, does = (p) => parts.includes(p);
const problems = [], notes = [];
/* the words of every line about a steep price, without what goes in its gaps */
const GRIPE_BITS = [...GRIPES.any, ...GRIPES.drink, ...Object.values(GRIPES.who).flat()].map(l => l.split(/\{\w\}/).sort((a, b) => b.length - a.length)[0]);
/* A LATE PUB, the most there is to draw: every wall knocked out, every upgrade bought, every piece at level 10, one of
   each thing to furnish with, a full crew, every regular's keepsake and every coaster on the wall */
const LATE_MAX = 130;
/* HOW LONG THE LATE PUB'S LOADING SCREEN MAY TAKE HERE. Nearly all of it is one task of 15 s and more: the software renderer making the first room's shaders, which no
   phone does this way. Measured 2026-12-25 with every late file failing twice: 24 s on four cores, 36 to 50 on two with the page held back four times, 55 to 65 on one
   core, and 140 to 193 on one core held back four or six times. The retries are a few seconds of it. 90 s was less than a runner short of cores can need: this is half
   as much again as the slowest seen */
const LATE_UP = 300000;
const START_KB = 496;   // a new pub. 640 until 2026-12-24, when the start was cut from 603 to 480
const FULL_KB = 531;    // a pub that owns any of the twelve pieces has them behind the loading screen too, so nothing turns up late: 516 now
const latePub = () => {
  const lv = Object.fromEntries(Object.keys(CONFIG.upgrade.pieces).map(k => [k, 10])), built = Object.fromEntries(Object.keys(CONFIG.economy.upgrades).map(k => [k, 1]));
  const L = { nextUid: 100, items: [], wide: 1, wide2: 1, patio: 1, barExt: 1, stool5: 1, stool6: 1, lv }, map = buildMap(L);
  /* the corner, the back wall and by the door first: a tall piece closes the wall behind it */
  const free = map.spots.slice(); for (const id in CONFIG.items) if (CONFIG.items[id].spot) { const i = free.findIndex(q => !canSpot(map, CONFIG, id, q.id)); if (i >= 0) L.items.push({ uid: L.items.length + 1, id, spot: free.splice(i, 1)[0].id }); }
  /* there are more things to hang than places left on the wall: the ones with finishes go up first, then the rest until it is full */
  for (const id of Object.keys(CONFIG.items).sort((a, b) => !!CONFIG.items[b].styles - !!CONFIG.items[a].styles)) {
    if (CONFIG.items[id].spot) continue;
    if (CONFIG.items[id].cat === 'wall') { const at = map.wallSlots.find(w => !canHang(map, L, CONFIG, id, w.wall, w.at)); if (at) L.items.push({ uid: L.items.length + 1, id, wall: at.wall, at: at.at }); continue; }
    place: for (const g of map.grid) for (let y = g.gy1 - 1; y >= g.gy0; y--) for (let x = g.gx1 - 1; x >= g.gx0; x--) if (!canPlace(map, L, CONFIG, id, x, y, 0)) { L.items.push({ uid: L.items.length + 1, id, gx: x, gy: y, rot: 0 }); break place; }
  }
  return { v: 3, seed: 5, night: 23, cash: 300, rep: 4.9, built, hires: { server: 1, bartender: 1, barback: 1, security: 1, cook: 1 }, glassBuy: { pint: 2, shot: 1, tall: 1 }, act: { id: 'wetcoats', st: { talent: 8, charm: 8 }, wage: 115, days: [0, 1, 2, 3, 4, 5, 6], n: 10, photo: 1 }, feats: [], promo: {}, chap: { n: 5, nights: 1, cheers: 2, season: 0 }, layout: L,
    regs: Object.fromEntries(Object.keys(CONFIG.regulars.list).map(id => [id, CONFIG.regulars.hearts[CONFIG.regulars.keepAt - 1]])), coasters: coastersFor(CONFIG, [], {}).map(c => c.id) };
};
const ok = (cond, what) => { if (!cond) problems.push(what); return cond; };
const s = await serve(0);
const base = 'http://localhost:' + s.port + '/bar/';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

/* CAN THIS BROWSER PRETEND TO HAVE A PHONE'S EDGES? Asked on a page of its own. A second DevTools session must not come and go on a page whose signs are read
   later: touch emulation switched off by a session leaves a page saying it has no mouse, and then the signs over the room lose their keys. That is the likeliest
   reason a CI run on Chromium 131 lost them (2026-12-25), and it was never seen happening. So where
   the answer is no, none is opened, and where it is yes it stays open */
const canInset = await (async () => { const c = await browser.newContext(), p = await c.newPage(), d = await c.newCDPSession(p), can = await d.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, left: 0, right: 0, bottom: 0 } }).then(() => true, () => false); await c.close(); return can; })();

/* THE START WEIGHT IS READ OFF THE PAGE'S OWN CLOCK. Everything of ours that the page asked for until its loading screen was gone counts: that is
   what stands between a player and the pub. The page itself notes the moment, as the screen is taken out, and each file's own start time is
   held against it. It used to be whatever had come in by the time this script looked. On a busy runner that was seconds later, and the
   pour (`pov.js`, asked for 1.2 s after the pub is up) was on the scales one run and not the next. What was on its way by then is waited for. */
async function scales(page) {
  await page.addInitScript(() => {
    performance.setResourceTimingBufferSize(2000);
    let was = false; const look = () => { const on = !!document.getElementById('loading'); if (was && !on && document.body.classList.contains('ready')) { window.__upAt = performance.now(); eye.disconnect(); } was = was || on; };
    const eye = new MutationObserver(look); eye.observe(document, { childList: true, subtree: true });
  });
  const got = new Map(), out = new Set(), mine = (r) => r.url().startsWith('http://localhost:' + s.port + '/'), done = (r) => out.delete(r);
  const asked = (r) => { if (mine(r)) out.add(r); }, came = (r) => { if (mine(r) && !got.has(r.url())) got.set(r.url(), r.body().catch(() => null)); };
  page.on('request', asked); page.on('requestfinished', done); page.on('requestfailed', done); page.on('response', came);
  return async () => {
    await page.waitForFunction(() => window.__upAt > 0, null, { timeout: 90000 }).catch(() => { throw new Error('the loading screen never lifted'); });
    for (let i = 0; out.size && i < 600; i++) await page.waitForTimeout(50);
    const stuck = out.size;   // read here: a file asked for after this is a late one, and not lost
    const names = await page.evaluate(() => [location.href, ...performance.getEntriesByType('resource').filter(e => e.startTime <= window.__upAt && e.name.startsWith(location.origin + '/')).map(e => e.name)]);
    page.off('request', asked); page.off('requestfinished', done); page.off('requestfailed', done); page.off('response', came);
    const all = await Promise.all([...new Set(names)].map(async (u) => [u, await (got.get(u) || null)]));
    return { all, lost: all.filter(([, b]) => !b).map(([u]) => u).concat(stuck ? ['still loading: ' + stuck] : []), raw: all.reduce((n, [, b]) => n + (b ? b.length : 0), 0),
      sent: all.reduce((n, [u, b]) => n + (!b ? 0 : /\.(png|jpg|mp4|woff2)\b/.test(u) ? b.length : gzipSync(b).length), 0) };
  };
}

/* WHAT A GUEST SAYS, measured: where a line, its tail's tip and the face it is for are on the screen (`__line`), said by whom you like (`__say`), who can be stood anywhere (`__stand`) */
const lineTools = (page) => page.evaluate(() => { window.__line = (e, q) => {
  const B = window.__bar, r = e.getBoundingClientRect(), c = getComputedStyle(e), i = e.querySelector('i'), t = getComputedStyle(i), M = new DOMMatrix(t.transform), x0 = r.left + 10 + M.e, y0 = r.top + M.f, len = Math.hypot(M.c, M.d) * 100, tip = [x0 + M.c * 100, y0 + M.d * 100], P = B.where('p' + q.id, q.x, q.y), f = B.project(P.x, P.y, 1.55), off = (b, x, y) => Math.hypot(Math.max(b.left - x, 0, x - b.right), Math.max(b.top - y, 0, y - b.bottom));
  const over = B.project(P.x, P.y, 2.15), chip = [...document.querySelectorAll('.pat .bub,.pat .tag')].filter(e => getComputedStyle(e).visibility !== 'hidden').map(e => e.getBoundingClientRect()).filter(b => b.width && off(b, over.x, over.y) < 24), turn = Math.abs(Math.atan2((f.x - x0) * M.d - (f.y - y0) * M.c, (f.x - x0) * M.c + (f.y - y0) * M.d));
  return { box: [r.left, r.top, r.right, r.bottom], tip, face: [f.x, f.y], len, turn: +turn.toFixed(2), near: Math.min(...[Math.hypot(tip[0] - f.x, tip[1] - f.y) - 6, ...chip.map(b => off(b, ...tip))]), away: off(r, f.x, f.y), from: x0 > r.left && x0 < r.right && y0 > r.top && y0 < r.bottom, seen: off(r, ...tip), on: tip.every((n, k) => n >= 0 && n <= (k ? innerHeight : innerWidth)) && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, one: t.backgroundColor === c.backgroundColor && t.pointerEvents === 'none' && c.pointerEvents === 'none' && t.position === 'absolute' }; };
  window.__say = async (T, two) => { const S = window.__bar.state(), wait = (ms) => new Promise(r => setTimeout(r, ms)); T.forEach((text, i) => { const q = two[i % two.length]; S.fx.push({ n: ++S.fxN, tick: S.tick, k: 'say', x: q.x, y: q.y, text, id: q.id }); }); const all = () => T.map(t => [...document.querySelectorAll('.float.say')].find(e => e.textContent === t)); for (let i = 0; i < 80 && !all().every(Boolean); i++) await wait(25); return all(); };
  window.__two = () => { const P = window.__bar.state().patrons; return window.__talk ? window.__talk.map(t => P.find(p => p.id === t[0])).filter(Boolean) : P.filter(p => p.seat >= 0 && p.state !== 'in' && p.state !== 'out'); };
  /* a finger on the room, moved a little each frame. Sent from inside the page: from out here each move waits for a frame, and on a slow machine the line is down before the drag is over */
  window.__drag = async (way) => { const v = document.getElementById('view'), x = innerWidth * 0.6, y = innerHeight * 0.6, send = (t, k) => v.dispatchEvent(new PointerEvent('pointer' + t, { bubbles: true, pointerId: 1, isPrimary: true, clientX: x + way * k * 72, clientY: y + way * k * 96 }));
    const t0 = performance.now(); send('down', 0); for (let k = 0; k < 1;) { await new Promise(r => requestAnimationFrame(r)); k = Math.min(1, (performance.now() - t0) / 500); send('move', k); } send('up', 1); };
  /* somebody's face at this place on the screen. The view is all but flat: three points of the floor near them say where to go, and a few goes at it get there */
  window.__stand = (q, sx, sy) => { const at = (x, y) => window.__bar.project(x, y, 1.55); for (let i = 0; i < 6; i++) { const o = at(q.x, q.y), e = at(q.x + 1, q.y), n = at(q.x, q.y + 1), a = e.x - o.x, b = n.x - o.x, c = e.y - o.y, d = n.y - o.y, u = sx - o.x, v = sy - o.y, k = a * d - b * c; q.x += (u * d - b * v) / k; q.y += (a * v - u * c) / k; } };
});
/* every frame that a line is up, while the view is dragged or its guest walks */
async function lineStays(page, here, size, how) {
  const drag = how === 'the view is dragged';
  if (drag) { await page.evaluate(() => window.__drag(-1)); await page.evaluate(async () => { const at = () => window.__bar.project(3, 8, 0), t = performance.now(); let a = at(), b; for (let same = 0; same < 3 && performance.now() - t < 15000;) { await new Promise(r => requestAnimationFrame(r)); b = at(); same = Math.hypot(b.x - a.x, b.y - a.y) < 1 ? same + 1 : 0; a = b; } }); }   // one way first and let it come to rest, so there is room to drag it back, wherever the view was
  await page.evaluate(async (how) => { const B = window.__bar, wait = (ms) => new Promise(r => setTimeout(r, ms)), q = window.__two()[0]; document.querySelectorAll('.float').forEach(e => e.remove()); window.__stand(q, innerWidth * 0.6, innerHeight * 0.6); await wait(500);
    const [e] = await window.__say(['My wallet felt that one.'], [q]); window.__seen = []; window.__done = !e; if (!e) return; /* on a slow machine a line's life is three frames: it is kept up till ten have been looked at */ const t0 = performance.now(); e.remove = () => {}; e.style.animationPlayState = 'paused';
    let n = t0; const look = () => { if (getComputedStyle(e).animationName !== 'said' || performance.now() - t0 > 1500 && window.__seen.length >= 10) { e.parentNode.removeChild(e); window.__done = true; return; } const l = window.__line(e, q); window.__seen.push(l); const t = performance.now(), d = Math.min(0.1, (t - n) / 1000); n = t; if (how === 'a guest walks') { q.x += 1.1 * d; q.y -= 0.4 * d; } requestAnimationFrame(look); }; look(); if (how === 'the view is dragged') window.__drag(1); }, how);
  await page.waitForFunction(() => window.__done, null, { timeout: 60000 }); const r = await page.evaluate(() => { const L = window.__seen, a = L[0], z = L.at(-1); if (!a) return { n: 0 }; const by = (k) => Math.round(Math.hypot(z[k][0] - a[k][0], z[k][1] - a[k][1])); /* every frame: the tip on them, and the line by them */ const bad = L.filter(l => !(l.near <= 12 && l.turn < 0.2 && l.from && l.on && l.away < 110)); return { n: L.length, face: by('face'), box: by('box'), tip: by('tip'), bad: bad.length, worst: bad[0] }; });
  ok(r.n > 5 && r.face > 8 && r.box > 4 && !r.bad, here + ', ' + how + ': the line did not stay over who said it (' + JSON.stringify(r) + ')'); notes.push(here + ', ' + how + ': over ' + r.n + ' frames the guest moved ' + r.face + ', the line ' + r.box + ', its tip ' + r.tip);
}

for (const [name, vp] of [['phone 390x844', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['desktop 1440x900', { viewport: { width: 1440, height: 900 } }]].filter(([name]) => does(name.split(' ')[0]))) {
  const context = await browser.newContext(vp);
  const page = await context.newPage();
  const errors = [];
  /* WHAT IT TAKES TO START PLAYING: every file of our own that was asked for until the home was ready (`scales`), and nothing
     asked for later (a panel's clips). Text is counted as it is sent, gzipped. */
  const files = new Map();
  /* the site's account needs Supabase, which a check has no way to reach: its library and server are
     blocked here (a load error for those is expected), and the shared sign-in scripts must fail soft */
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.route(/cdn\.jsdelivr\.net|supabase\.co/, r => r.abort());
  page.on('pageerror', e => errors.push(String(e.message)));
  const own = (r) => { if (r.url().startsWith('http://localhost:' + s.port + '/') && !files.has(r.url())) files.set(r.url(), r.body().catch(() => null)); };
  page.on('response', own);
  const weigh = await scales(page);
  /* the loading screen (the owner, 2026-12-10: a black page "looks broken") is in the page before any script runs, and it
     lifts once the room is drawn */
  await page.goto(base, { waitUntil: 'commit' });
  await page.waitForSelector('#loading svg', { state: 'attached', timeout: 30000 });
  await page.waitForLoadState('load');
  await page.waitForFunction(() => window.__bar && document.body.classList.contains('ready') && !document.getElementById('loading'), null, { timeout: 30000 })
    .catch(() => { throw new Error('the loading screen never lifted'); });
  page.off('response', own);
  {
    const { all: got, lost, raw, sent } = await weigh(), KB = (n) => Math.round(n / 1024);
    notes.push(name + ': ' + KB(sent) + ' KB to start playing, ' + KB(raw) + ' KB unpacked, ' + got.length + ' files');
    ok(!lost.length && got.length > 20, name + ': could not weigh the page: ' + got.length + ' files, lost ' + lost.join(' '));
    ok(sent < START_KB * 1024, name + ': ' + KB(sent) + ' KB to start playing, over ' + START_KB);
    /* a new pub has none of the pieces that come later, so it does not load them */
    ok(!got.some(([u]) => /pieces2|art2/.test(u)), name + ': a new pub loads the models of pieces it does not have');
  }
  /* A COMPUTER'S WORDS CAN BE READ (the owner, 2026-12-23: "on desktop the words shouldn't be tiny at the bottom"). On a wide
     screen nothing a player reads is under 15 px. `words` reads every text on the page as it stands, what a list has scrolled
     away too, and it is asked on the home, in a night, at the taps, on the night card and on every page of the shop. What sits
     still along the edges must be whole on the screen as well. Phones have their own sizes and are not asked. */
  const LEAST_PX = 15;
  const words = async (where) => {
    if (vp.hasTouch) return;
    const r = await page.evaluate((least) => {
      const seen = (e) => { if (getComputedStyle(e).visibility === 'hidden') return false; for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || +c.opacity === 0) return false; } return true; };
      const out = { n: 0, small: new Set(), off: new Set() }, tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let t; (t = tw.nextNode());) {
        const e = t.parentElement, says = t.data.trim(); if (!says || /^(SCRIPT|STYLE)$/.test(e.tagName) || !seen(e)) continue;
        const g = document.createRange(); g.selectNodeContents(t); const b = g.getBoundingClientRect(); if (!b.width || !b.height) continue;
        out.n++; const px = parseFloat(getComputedStyle(e).fontSize), at = '"' + says.slice(0, 24) + '" in ' + (e.id || e.className || e.tagName) + ' at ' + px;
        if (px < least) out.small.add(at);
        if (e.closest('#top, #chips, #goal, #tray, #meBtn, #decoTabs, #endNight, #decoTop, #decoVibe, .hLow, .hBtn') && (b.left < 0 || b.top < 0 || b.right > innerWidth || b.bottom > innerHeight)) out.off.add(at);
      }
      return { n: out.n, small: [...out.small], off: [...out.off] };
    }, LEAST_PX);
    ok(r.n > 8, name + ': no words to read ' + where + ' (' + r.n + ')');
    ok(!r.small.length, name + ': words under ' + LEAST_PX + ' px ' + where + ': ' + r.small.slice(0, 12).join(', ') + (r.small.length > 12 ? ' and ' + (r.small.length - 12) + ' more' : ''));
    ok(!r.off.length, name + ': words off the screen ' + where + ': ' + r.off.join(', '));
  };
  /* the home comes first (the owner, 2026-12-03): the pub, Play, the slots, the side buttons and their panels. The night and the
     opening both wait under it until Play. */
  await page.waitForFunction(() => window.__bar && window.__bar.home(), null, { timeout: 30000 }).catch(() => {});
  /* which clips were ever started, noted as it happens (see the clips below) */
  await page.evaluate(() => { window.__started = new Set(); document.addEventListener('play', e => window.__started.add(e.target), true); });
  await words('on the home');
  await page.evaluate(() => document.querySelector('#hTabs [data-ht="how"]').click());
  const home = await page.evaluate(() => ({
    on: window.__bar.home(), play: (document.getElementById('hPlay') || {}).textContent, movie: window.__bar.movie(), tick: window.__bar.state().tick,
    slots: document.querySelectorAll('#hSlots .pubslot').length, tabs: document.querySelectorAll('#hTabs [data-ht]').length, sheet: !document.getElementById('hSheet').hidden,
    clips: document.querySelectorAll('#hHow video').length, hud: getComputedStyle(document.getElementById('goalText')).visibility }));
  ok(home.on, name + ': the page did not open on the home');
  await words('in the Learn panel');
  ok(/^Play/.test(home.play || ''), name + ': a new pub\'s button says "' + home.play + '", not Play');
  ok(home.movie < 0 && home.tick === 0, name + ': the night or the opening ran under the home (' + JSON.stringify(home) + ')');
  ok(home.slots === 3, name + ': the home shows ' + home.slots + ' pub slots, not 3');
  ok(home.tabs === 4 && home.clips === 9 && home.sheet, name + ': the home buttons or how to play clips are missing (' + home.tabs + ' buttons, ' + home.clips + ' clips, panel ' + home.sheet + ')');
  /* the daily gift is offered only where the server says there are gifts: none here, so no button */
  ok(await page.evaluate(() => getComputedStyle(document.getElementById('hGiftBtn')).display === 'none'), name + ': the gift button shows with no gifts to open');
  ok(home.hud === 'hidden', name + ': the HUD shows over the home');
  /* a clip is asked for when it is on screen and not before, and plays only there. A Chromium built without H.264 starts a clip,
     fails to decode it and pauses it again a moment later, so looking for one that is playing was a race there. Where the
     clips can be decoded the first must be playing. Where they cannot it must have been started. */
  await page.waitForFunction(() => { const v = document.querySelectorAll('#hHow video')[0], can = v.canPlayType('video/mp4; codecs="avc1.64001e"') !== ''; return v.src && window.__started.has(v) && (!can || !v.paused); }, null, { timeout: 15000 }).catch(() => {});
  const clipPlay = await page.evaluate(() => [...document.querySelectorAll('#hHow video')].map(v => { const b = v.getBoundingClientRect(), s = document.getElementById('hSheet').getBoundingClientRect(), can = v.canPlayType('video/mp4; codecs="avc1.64001e"') !== ''; return [b.top < s.bottom && b.top < innerHeight, !!v.src, window.__started.has(v) && (!can || !v.paused), window.__started.has(v)]; }));
  ok(clipPlay[0][1] && clipPlay[0][2] && clipPlay.every(([seen, src, , began]) => seen || (!src && !began)), name + ': the clips do not load and play only on screen (' + JSON.stringify(clipPlay) + ')');
  ok([...files.keys()].every(u => !/howto/.test(u)), name + ': a clip was loaded before the Learn panel was opened');
  const clipFiles = await page.evaluate(async () => Promise.all([...document.querySelectorAll('#hHow video')].map(v => fetch(v.dataset.src || v.src).then(r => r.ok && /video/.test(r.headers.get('content-type') || 'video'), () => false))));
  ok(clipFiles.length === 9 && clipFiles.every(Boolean), name + ': a how to play clip did not load');
  /* THE HOME IS THE PUB FROM THE STREET at golden hour: the building's front is up, under the draw budget */
  await page.waitForTimeout(700);
  const ext = await page.evaluate(() => ({ ...window.__bar.front(), calls: window.__bar.info().calls }));
  ok(ext.on && ext.dusk > 0.9, name + ': the home does not show the pub from the street (' + JSON.stringify(ext) + ')');
  { const L = await page.evaluate(() => window.__bar.light()); ok(L.night === 1 && Math.abs(L.sun - 2.6) < 0.01 && L.windows === 1 && L.panes === 0, name + ': the light in play has reached the home street view (' + JSON.stringify(L) + ')'); }
  /* and a new pub is a dive from the street: nothing upgraded, chapter 1, the dive's own vibe */
  ok(ext.grade === 0 && ext.door === 1 && ext.lamps === 1 && ext.vibe === 'dive', name + ': a new pub\'s front is not the dive it starts as (' + JSON.stringify(ext) + ')');
  ok(ext.calls > 20 && ext.calls < 150, name + ': the street view takes ' + ext.calls + ' draw calls');
  /* OPEN hangs in the window to the right of the door: right of the door's middle, below the fascia, inside the pane */
  const osp = await page.evaluate(() => window.__bar.openAt());
  ok(osp && osp.x > osp.door + 0.9 && osp.h > 0.8 && osp.h < 2.3 && osp.scale > 0.2 && osp.scale <= 1, name + ': OPEN is not in the window to the right of the door (' + JSON.stringify(osp) + ')');
  /* the look panel opens, and its close button shuts it before Play. It goes inside: no front, no golden hour. */
  await page.evaluate(() => document.querySelector('#hTabs [data-ht="you"]').click());
  /* the clothes come up together, every picture made: a rack is never on the screen with a gap in it */
  const rackUp = (r) => page.waitForFunction((r) => { const b = document.querySelector('.wBox'), g = b && [...b.querySelectorAll('[data-wear]')]; if (!g || !g.length || (r && b.dataset.up !== r)) return false; window.__gap = window.__gap || g.some(t => { const i = t.querySelector('img'); return i && !(i.complete && i.naturalWidth); }); return !document.getElementById('hSheet').hidden || document.body.classList.contains('decorating'); }, r, { timeout: 120000, polling: 'raf' }).then(() => true, () => false);
  ok(await rackUp('tops'), name + ': the look panel has no tiles');
  await page.evaluate(() => document.querySelector('#hYou [data-rack="hats"]').click()); ok(await rackUp('hats'), name + ': the look panel has no hats'); ok(!await page.evaluate(() => window.__gap), name + ': a rack of clothes came up before its pictures');
  ok(await page.evaluate(() => { const c = window.__bar.ctx().cfg.wardrobe, t = document.querySelector('#hYou [data-wear="hair:flatcap"]'); return !!t && t.textContent.includes('Buy $' + c.hair.flatcap.cost) && [...document.querySelectorAll('#hYou button')].every(b => b.getBoundingClientRect().height >= 43.9) && document.documentElement.scrollWidth <= innerWidth; }), name + ': a hat does not say its price, or the look panel does not fit');
  await page.waitForTimeout(500);
  ok(await page.evaluate(() => { const f = window.__bar.front(); return !f.on && f.dusk < 0.1; }), name + ': the look panel still shows the building\'s front');
  await page.click('#hClose');
  await page.click('#hPlay');
  /* a brand new bar plays the opening first (the owner, 2026-12-03); Skip leaves it, and the night waits under it */
  await page.waitForFunction(() => window.__bar && window.__bar.movie() >= 0, null, { timeout: 30000 }).catch(() => {});
  const mv = await page.evaluate(() => ({ at: window.__bar.movie(), tick: window.__bar.state().tick, skip: !!document.querySelector('#movie.on #mvSkip') }));
  ok(mv.at === 0 && mv.skip, name + ': a first visit did not open on the opening (' + JSON.stringify(mv) + ')');
  ok(mv.tick === 0, name + ': the night ran under the opening');
  await page.click('#mvSkip');
  await page.waitForFunction(() => window.__bar && window.__bar.state().tick > 3, null, { timeout: 30000 });
  await page.waitForTimeout(300);

  /* night 1, nothing open by itself */
  const first = await page.evaluate(() => ({
    cards: [...document.querySelectorAll('.card')].filter(c => c.classList.contains('on')).map(c => c.id), how: document.getElementById('how').hidden,
    goal: document.getElementById('goalText').textContent, night: document.getElementById('nightLabel').textContent,
    robots: document.querySelector('meta[name=robots]').content, title: document.title }));
  ok(!first.cards.length && first.how, name + ': something opened by itself: ' + first.cards.join(','));
  ok(/ice/i.test(first.goal), name + ': the first goal line should send the player to the ice, it says "' + first.goal + '"');
  ok(/^Night 1 · Mon/.test(first.night), name + ': not night 1');
  ok(/noindex/.test(first.robots), name + ': the page is not noindexed');
  ok(first.title === 'Run The Pub', name + ': the title is "' + first.title + '"');

  /* a tap on the ice tile walks there and fills it; then the sign */
  /* what is wrong with the top bar, with this sum on it: a plaque over another or off the screen, a number out of its plaque or too small, a small line cut short */
  const topBar = (sum) => page.evaluate((v) => {
    const out = [], E = ['clockPlq', 'takePill', 'starPlq', 'menuBtn'].map(i => document.getElementById(i)), R = E.map(e => e.getBoundingClientRect());
    if (document.getElementById('take').textContent !== '$' + v) out.push('it says ' + document.getElementById('take').textContent);
    R.forEach((r, i) => { if (!r.width || r.left < 0 || r.right > innerWidth) out.push(E[i].id + ' is not whole'); if (i && r.left < R[i - 1].right - 0.1) out.push(E[i].id + ' is over ' + E[i - 1].id); });
    E.slice(0, 3).forEach((e, i) => { const b = e.querySelector('b'), q = document.createRange(); q.selectNodeContents(b); const w = q.getBoundingClientRect(); if (w.right > R[i].right - 4 || w.left < R[i].left + 4) out.push('the words of ' + e.id + ' run out of it'); if (parseFloat(getComputedStyle(b).fontSize) < 15) out.push(e.id + ' is too small to read'); });
    for (const e of E.slice(0, 3)) { const m = e.querySelector('small'), q = document.createRange(); q.selectNodeContents(m); if (q.getBoundingClientRect().width > m.getBoundingClientRect().width + 0.02) out.push('"' + m.textContent + '" is cut short'); }
    return out; }, sum);
  /* a tap that cannot land mid-animation: it waits for the element to stop moving and to be the thing
     under its own centre, then taps. With `done`, it checks the tap took and tries again (a slow runner
     can drop a tap while a sheet slides). Every tap here is one a player could repeat safely. */
  /* `moving` (a bubble over a patron) skips the wait for the element to stop moving. */
  const tap = async (sel, done, arg, moving) => {
    for (let tries = 0; ; tries++) {
      /* a slow runner can land the last tap late: if it took meanwhile, do not tap again */
      if (tries && done && await page.evaluate(done, arg)) return;
      /* a bubble can be off the edge of a phone: do what a player does, and tap the edge chip to look over there */
      if (/\.bub/.test(sel)) for (let k = 0; k < 3; k++) {
        if (await page.evaluate(q => [...document.querySelectorAll(q)].some(x => x.offsetParent && getComputedStyle(x).visibility !== 'hidden'), sel)) break;
        if (!await page.evaluate(() => { const e = [...document.querySelectorAll('.edgechip')].find(x => x.style.display !== 'none'); if (e) e.click(); return !!e; })) break;
        await page.waitForTimeout(700);
      }
      await page.waitForSelector(sel, { state: 'visible', timeout: 15000 }).catch(async (e) => {
        /* say what the page was doing, so a runner's log explains a button that never showed */
        const what = await page.evaluate(() => { const S = window.__bar.state(), P = S.player; return JSON.stringify({ body: document.body.className, phase: S.phase, pov: window.__bar.pov(), at: P.at, x: P.x, y: P.y, walking: P.walking, task: P.task, path: P.path.length, cards: [...document.querySelectorAll('.card.on, .on.sheet, #movie.on')].map(c => c.id) }); }).catch(() => '?');
        throw new Error(name + ': ' + sel + ' never showed. ' + what + ' ' + e.message.split('\n')[0]);
      });
      const b = await page.evaluateHandle(s => [...document.querySelectorAll(s)].find(x => x.offsetParent) || document.querySelector(s), sel).then(h => h.asElement());
      await b.scrollIntoViewIfNeeded().catch(() => {});
      /* on a long card it can be in view and still under the card's own button: scroll it clear, as a thumb would */
      await b.evaluate(e => { const c = e.closest('.card'), k = c && c.querySelector('.btns.stick'); if (!k || k.contains(e)) return; if (e.getBoundingClientRect().bottom > k.getBoundingClientRect().top) e.scrollIntoView({ block: 'center' }); }).catch(() => {});
      await page.waitForFunction(([s, moving]) => {
        const e = [...document.querySelectorAll(s)].find(x => x.offsetParent) || document.querySelector(s); if (!e) return false;
        const r = e.getBoundingClientRect(), k = [r.x, r.y, r.width, r.height].map(Math.round).join();
        const same = e.__lastBox === k; e.__lastBox = k;
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return (same || moving) && r.width > 0 && !!hit && (hit === e || e.contains(hit));
      }, [sel, !!moving], { timeout: 15000, polling: 100 }).catch(async (e) => {
        /* say what sits on top of the button, so a covered button names its cover */
        const over = await page.evaluate((s) => { const el = [...document.querySelectorAll(s)].find(x => x.offsetParent) || document.querySelector(s); if (!el) return 'gone'; const r = el.getBoundingClientRect(), h = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return h ? (h.id || h.className) + ' ' + (h.getAttribute('aria-label') || '') + ' in ' + ((h.closest('section,[id]') || {}).id || '') : 'nothing'; }, sel);
        throw new Error(name + ': ' + sel + ' is covered by: ' + over + '. ' + e.message.split('\n')[0]);
      });
      const r = await b.boundingBox();
      if (!r) { await page.waitForTimeout(200); continue; }   // the page drew it again between the wait and the tap: go round
      if (vp.hasTouch) await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); else await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
      if (!done) return;
      const took = await page.waitForFunction(done, arg, { timeout: 8000, polling: 50 }).then(() => true, () => false);
      if (took) return;
      if (tries >= 2) throw new Error(name + ': a tap on ' + sel + ' did not take after 3 tries');
    }
  };
  /* A STATION IS A THING IN THE ROOM (the owner, 2026-12-24: "You should be able to click on the different parts ... not just the buttons"). This taps
     the thing itself, in the middle of its shape, as a player does. Off the screen, the arrow at the edge is tapped if it points at it, else the room is
     looked along first. What a tap at that spot means is asked of the page before it lands, so a miss says what was in the way. */
  const tapThing = async (id, done, arg) => {
    for (let tries = 0; ; tries++) {
      if (tries && done && await page.evaluate(done, arg)) return;
      /* at a pour the room is out of sight: step back from it first, as a player would */
      if (await page.evaluate(() => !!window.__bar.state().player.at && window.__bar.pov() > 0)) await tap('#stepBack', () => !window.__bar.state().player.at);
      await page.waitForFunction(id => window.__bar.pov() === 0 && window.__bar.things().some(t => t.id === id), id, { timeout: 20000, polling: 100 }).catch(async () => { throw new Error(name + ': there is no ' + id + ' to tap in the room (' + await page.evaluate(() => { const S = window.__bar.state(), P = S.player; return JSON.stringify({ phase: S.phase, pov: window.__bar.pov(), at: P.at, fight: !!S.fight, choice: S.choice, body: document.body.className, things: window.__bar.things().map(t => t.id).join() }); }) + ')'); });
      const at = await page.evaluate(async (id) => {
        const see = () => window.__bar.things().find(t => t.id === id), aim = (t) => { if (!t) return null; const s = document.querySelector('.wl[data-id="' + id + '"]'); /* the middle of it, or as near the middle as a guest's bubble leaves clear: a bubble is never taken for the thing behind it */ for (let r = 0; r <= 36; r += 6) for (let k = 0; k < (r ? 12 : 1); k++) { const x = t.x + Math.cos(k * Math.PI / 6) * r, y = t.y + Math.sin(k * Math.PI / 6) * r, e = document.elementFromPoint(x, y); if (e && e.id === 'view' && window.__bar.tapAt(x, y) === id || e && s && s.contains(e)) return [x, y]; } if (s && s.offsetParent) { const r = s.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, h = document.elementFromPoint(x, y); if (h && s.contains(h)) return [x, y]; } return null; };
        /* at rest over whole drawn frames, with nobody walking: the camera follows you, and a slow machine draws a few frames a second */
        const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))), still = async () => { let a = see(), n = 0; for (let i = 0; i < 160; i++) { await frame(); const b = see(), P = window.__bar.state().player; if (!b) return null; n = a && Math.hypot(b.x - a.x, b.y - a.y) < 0.5 && !P.path.length && !P.task ? n + 1 : 0; if (n >= 2) return b; a = b; } return a; };
        const t = await still(), got = aim(t); if (got) return got;
        const w = document.querySelector('.wayto.on'); if (w && w.dataset.id === id) { const r = w.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }
        const st = window.__bar.ctx().map.stations, G = window.__bar.ctx().cfg.menu.groups[id], q = st[G ? G.lines[0] : id === 'till' ? 'phone' : id]; window.__bar.look(q.x + 0.8, q.y); await new Promise(r => setTimeout(r, 400)); return aim(await still()); }, id);
      if (!at) { if (tries < 3) { await page.waitForTimeout(500); continue; } throw new Error(name + ': a tap in the middle of ' + id + ' would not reach it (' + await page.evaluate(id => { const t = window.__bar.things().find(t => t.id === id), e = document.elementFromPoint(t.x, t.y); return JSON.stringify([t, e && (e.id || e.className), window.__bar.tapAt(t.x, t.y)]); }, id) + ')'); }
      if (vp.hasTouch) await page.touchscreen.tap(at[0], at[1]); else await page.mouse.click(at[0], at[1]);
      if (!done || await page.waitForFunction(done, arg, { timeout: 9000, polling: 50 }).then(() => true, () => false)) return;
      if (tries >= 3) throw new Error(name + ': a tap on ' + id + ' in the room did not take');
    }
  };
  const iced = () => window.__bar.state().iced, open = () => window.__bar.state().phase === 'service' || !!window.__bar.state().player.task || window.__bar.state().player.path.length > 0;
  /* THE BAR OF BUTTONS IS GONE: nothing of it is on the page, and its file was never asked for. What to do first is lit in the room and named over it */
  { const r = await page.evaluate(async () => { await new Promise(f => setTimeout(f, 700)); return { tiles: document.querySelectorAll('.tile').length, rail: document.getElementById('rail').getBoundingClientRect().height, bar: getComputedStyle(document.getElementById('rail')).display, asked: performance.getEntriesByType('resource').some(e => /\/rail\.js/.test(e.name)), rack: getComputedStyle(document.getElementById('rack')).display, me: getComputedStyle(document.getElementById('meBtn')).visibility, lit: window.__bar.things().filter(t => t.k).map(t => t.id + t.k).join(), sign: [...document.querySelectorAll('.wl')].filter(e => e.offsetParent).map(e => e.textContent).join() }; });
    ok(!r.tiles && !r.rail && r.bar === 'none' && !r.asked && r.rack === 'none', name + ': the bar of station buttons is still on the page (' + JSON.stringify(r) + ')');
    ok(r.lit === 'ice2' && /Ice/.test(r.sign), name + ': the ice is not lit and named for the first thing to do (' + JSON.stringify(r) + ')'); }
  if (!vp.hasTouch) {
    /* a desktop walks with the keys: up the lane to the ice bin, then E fills it */
    const y0 = await page.evaluate(() => window.__bar.state().player.y);
    /* the corner view looks north-west, so north up the lane is up and right together */
    /* both keys go down in one step: a slow runner would otherwise walk north-west on the first key alone, off the lane */
    const keys = (type) => page.evaluate((t) => { for (const code of ['ArrowUp', 'ArrowRight']) window.dispatchEvent(new KeyboardEvent(t, { code, key: code, bubbles: true })); }, type);
    await keys('keydown');
    await page.waitForFunction(() => window.__bar.state().player.y >= 11.6, null, { timeout: 20000, polling: 50 }).catch(() => {});
    await keys('keyup');
    ok(await page.evaluate(y0 => window.__bar.state().player.y > y0 + 2, y0), name + ': the arrow key did not walk the bartender up the lane');
    await page.waitForFunction(() => !window.__bar.state().player.steer, null, { timeout: 5000 }).catch(() => {});
    ok(await page.evaluate(() => !window.__bar.state().player.steer), name + ': letting go of the arrow did not stop the walk');
    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => window.__bar.state().iced, null, { timeout: 8000 }).catch(() => {});
    ok(await page.evaluate(() => window.__bar.state().iced), name + ': E next to the ice bin did not fill the ice');
  } else {
    await tapThing('ice', iced);
    ok(await page.evaluate(iced), name + ': a tap on the ice did not fill the bin');
  }
  /* THE HOUR: the night opens at golden hour, with the sun through the shopfront and the lamps low (`CONFIG.light`) */
  { const L = await page.evaluate(() => window.__bar.light()); ok(L.golden === 1 && L.night === 0 && L.sun > 5 && L.panes > 0 && L.lamps < 0.5, name + ': the night does not open at golden hour (' + JSON.stringify(L) + ')'); }
  await tapThing('sign', open);
  /* the walk to the door is counted in frames, and a slow runner draws few of them: give it time, and say where it got to */
  await page.waitForFunction(() => window.__bar.state().phase === 'service', null, { timeout: 40000 }).catch(() => {});
  /* the tabs are up before you open and after close: in a night there is nothing of them */
  const noTabs = async (when) => ok(await page.evaluate(() => { const n = document.getElementById('decoTabs'); return n.children.length === 5 && !n.getClientRects().length && getComputedStyle(document.getElementById('endNight')).display === 'none'; }), name + ': the after hours tabs show ' + when);
  await page.waitForFunction(() => !document.getElementById('decoTabs').classList.contains('off'), null, { timeout: 15000 }).catch(() => {});   // they slide off as the sign goes round
  await noTabs('during a night');
  /* while you play the building's front is down and the street is at night: the cutaway room is the game */
  ok(await page.evaluate(() => { const f = window.__bar.front(); return !f.on && f.dusk === 0; }), name + ': the street view\'s front or its golden hour is still up during play');
  ok(await page.evaluate(() => window.__bar.state().phase) === 'service', name + ': the sign did not open the bar (' + await page.evaluate(() => { const S = window.__bar.state(), P = S.player; return JSON.stringify({ phase: S.phase, x: P.x, y: P.y, walking: P.walking, task: P.task }); }) + ')');

  /* the tray is in view through service, with a spot for every drink it holds */
  await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.getElementById('tray').classList.contains('on') && document.querySelectorAll('#trayItems .tslot').length === window.__bar.ctx().cfg.player.tray), name + ': the tray and its spots are not shown during service');

  /* THE STREET OUTSIDE is built, dressed for the season of night 1, and a drag looks out at it without an error */
  ok(await page.evaluate(() => window.__bar.season()) === 'spring', name + ': the street outside is not dressed for spring on night 1 (' + await page.evaluate(() => window.__bar.season()) + ')');

  /* a tap on the floor walks there */
  const from = await page.evaluate(() => ({ x: window.__bar.state().player.x, y: window.__bar.state().player.y }));
  /* a phone shows part of the room and follows you: look at the spot first and let the camera settle, so the tap lands on
     the floor and not on the HUD */
  const spot = await page.evaluate(async () => {
    window.__bar.look(5.5, 6.5);
    let a = window.__bar.project(5.5, 6.5, 0);
    for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 100)); const b = window.__bar.project(5.5, 6.5, 0); if (Math.hypot(b.x - a.x, b.y - a.y) < 0.5) return b; a = b; }
    return a;
  });
  { const hit = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? e.id || e.className || e.tagName : null; }, [spot.x, spot.y]);
    ok(hit === 'view', name + ': the floor spot the check taps is under something (' + hit + ', ' + Math.round(spot.x) + ',' + Math.round(spot.y) + ')'); }
  if (vp.hasTouch) await page.touchscreen.tap(spot.x, spot.y); else await page.mouse.click(spot.x, spot.y);
  await page.waitForTimeout(150);
  const goal = await page.evaluate(() => { const p = window.__bar.state().player.path; return p.length ? p[p.length - 1] : null; });
  ok(goal && Math.abs(goal[0] - 5.5) < 0.4 && Math.abs(goal[1] - 6.5) < 0.4, name + ': a floor tap did not walk there (' + JSON.stringify([from, goal]) + ')');

  /* THE STATION: one button for the taps. The camera drops to the glass, every beer on tap is a pick, the real
     button pours the one picked, and you stay for the next until you step back. */
  await tapThing('taps', () => !!window.__bar.state().player.task || !!window.__bar.state().player.at);
  await page.waitForFunction(() => window.__bar.state().player.at === 'tap0' && window.__bar.pov() >= 1, null, { timeout: 15000, polling: 50 }).catch(() => {});
  ok(await page.evaluate(() => window.__bar.pov() >= 1), name + ': the camera did not drop into the pour at the taps');
  ok(await page.evaluate(() => document.getElementById('pour').classList.contains('on')), name + ': the HOLD button did not come up at the taps');
  ok(await page.evaluate(() => [...document.querySelectorAll('.wl, .wayto')].every(t => !t.offsetParent && getComputedStyle(t).display === 'none')), name + ': a sign over the room stayed up over the close-up');
  await page.waitForTimeout(500);
  const picks = await page.evaluate(() => [...document.querySelectorAll('#picks .pick')].map(b => b.getAttribute('aria-label') + (b.querySelector('svg') ? '' : ' (no picture)')));
  ok(picks.join() === 'Lager', name + ': the taps on the first night are not the one keg there is (' + picks.join() + ')');   // the second keg comes on night two (rules 9): both are picked further on
  /* the panel never covers the button or itself, and the picks are a thumb wide */
  const lay = await page.evaluate(() => { const r = (id) => document.getElementById(id).getBoundingClientRect(), h = r('hold'), p = r('picks'), d = r('stepBack');
    return { hold: h.bottom <= innerHeight && h.right <= innerWidth && h.top >= 0, picks: p.bottom <= h.top + 1 || p.right <= h.left || p.top >= h.bottom, done: d.right <= h.left + 1 || d.left >= h.right - 1 || d.bottom <= h.top || d.top >= h.bottom,
      small: [...document.querySelectorAll('#picks .pick')].filter(b => b.offsetWidth < 44 || b.offsetHeight < 40).length }; });
  ok(lay.hold && lay.picks && lay.done && !lay.small, name + ': the pour panel overlaps itself or runs off the screen (' + JSON.stringify(lay) + ')');
  await words('at the taps');
  const pourOne = async () => {
    const n = await page.evaluate(() => window.__bar.state().player.tray.length);
    const hb = await (await page.$('#hold')).boundingBox();
    await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await page.mouse.down();
    await page.waitForFunction(g => window.__bar.state().player.fill >= g, await page.evaluate(() => window.__bar.ctx().cfg.pour.good), { timeout: 40000, polling: 20 }).catch(() => {});
    await page.mouse.up();
    await page.waitForFunction(n => window.__bar.state().player.tray.length > n, n, { timeout: 5000, polling: 50 }).catch(() => {});
  };
  await pourOne();
  await pourOne();
  const carry = await page.evaluate(() => window.__bar.state().player.tray.map(c => c.d));
  ok(carry.join() === 'lager,lager', name + ': holding twice did not pour two Lagers (' + carry.join() + ')');
  ok(await page.evaluate(() => !!window.__bar.state().player.at && window.__bar.pov() >= 1), name + ': a pour stepped away from the taps with room on the tray');
  await tap('#stepBack');
  await page.waitForFunction(() => window.__bar.pov() === 0, null, { timeout: 8000, polling: 100 }).catch(() => {});
  ok(await page.evaluate(() => window.__bar.pov() === 0), name + ': Done did not step back out of the pour');
  ok(await page.evaluate(() => document.getElementById('tray').classList.contains('on')), name + ': the tray did not show what is in hand');
  await tap('#dumpBtn');
  await page.waitForFunction(() => window.__bar.state().player.tray.length === 0, null, { timeout: 5000 }).catch(() => {});

  /* the sizes of what a thumb taps, and the draw budget, mid service */
  await page.evaluate(() => { window.__bar.auto(true); window.__bar.scale(12); });
  await page.waitForFunction(() => { const P = window.__bar.state().patrons; return P.some(p => p.state === 'want') && P.filter(p => p.seat >= 0 && p.state !== 'in' && p.state !== 'out').length > 1; }, null, { timeout: 60000 });   // two of them: they talk at once, below
  await page.evaluate(() => window.__bar.scale(1));
  await page.waitForTimeout(400);
  /* A REFRESH MID NIGHT comes back to the same night at the same minute, behind the home's Continue */
  await page.evaluate(() => window.__bar.auto(false));
  await page.waitForTimeout(300);
  /* the clock is stopped first, so what is read here is what the page keeps as it goes */
  await page.evaluate(() => window.__bar.scale(0));
  await page.waitForTimeout(150);
  const was = await page.evaluate(() => { const S = window.__bar.state(); return { tick: S.tick, take: S.take, pats: S.patrons.length, no: S.no }; });
  /* the bot can stop with its nose in a pour, and the pour view hides every chip over the room (and, on an upright phone, the chalk chips). The clock is stopped, so
     the player is lifted out of the station for the length of this check and put back after it */
  await page.evaluate(() => { const P = window.__bar.state().player; window.__at = [P.at, P.pouring]; P.at = null; P.pouring = false; });
  await page.waitForFunction(() => window.__bar.pov() === 0, null, { timeout: 8000, polling: 50 }).catch(() => {});
  /* THE LINE AT THE DOOR: with the clock still stopped, a party waiting shows on the chalk chip and is drawn without an error */
  /* a real party can already be waiting there: the chip counts them too */
  const queued = await page.evaluate(() => window.__bar.state().line.reduce((n, g) => n + (g.n || 1), 0));
  await page.evaluate(() => { window.__bar.state().line.push({ id: 99999, kind: 'party', n: 3, t: 30, look: 7, x: 4.9, y: 0.6, face: -1, path: [] }); });
  await page.waitForTimeout(250);
  const door = await page.evaluate(() => { const c = document.getElementById('lineChip'), r = c.getBoundingClientRect(); const out = { text: c.textContent, shown: r.width > 0 && r.right <= innerWidth && r.left >= 0 }; window.__bar.state().line.pop(); return out; });
  ok(door.text === (queued + 3) + ' at the door' && door.shown, name + ': a party in line is not on the chalk chip (' + JSON.stringify(door) + ')');
  await page.waitForTimeout(250);
  ok(await page.evaluate(() => (getComputedStyle(document.getElementById('lineChip')).display === 'none') === !window.__bar.state().line.length), name + ': the door chip stayed up with nobody waiting');
  /* CASH ON THE TABLE: with the clock still stopped, money left at a messy seat shows as the sum on its Clear chip, in gold,
     and no guest ever shows a tab to close */
  /* MOOD FACES: a waiting guest's bubble (or their table's chip) carries a face, and a guest out of patience shows the fuming one.
     The player is out of the pour view here, so the bubbles are up */
  const moods = await page.evaluate(async () => {
    const S = window.__bar.state(); const q = S.patrons.find(p => p.state === 'want' && p.seat >= 0); const was = q && q.pat;
    if (q) q.pat = q.patMax * 0.05;
    await new Promise(r => setTimeout(r, 300));
    /* counted whether or not the bubble is on this screen: a guest past the edge of a phone still has their face */
    const out = { asked: !!q, up: document.querySelectorAll('.bub svg.mood').length, fuming: document.querySelectorAll('.bub svg.mood.m3').length };
    if (q) q.pat = was; return out;
  });
  ok(moods.asked ? moods.up >= 1 && moods.fuming >= 1 : true, name + ': a waiting guest has no mood face, or a guest out of patience is not fuming (' + JSON.stringify(moods) + ')');
  const seatNo = await page.evaluate(() => { const S = window.__bar.state(), seats = window.__bar.ctx().seats; let i = seats.findIndex((st, k) => st.kind === 'stool' && !S.seats[k] && !S.cash[k]); if (i < 0) return -1; window.__was = S.mess[i]; S.mess[i] = 1; S.cash[i] = 12; S.cashN++; return i; });
  if (seatNo >= 0) {
    await page.waitForFunction(() => [...document.querySelectorAll('.bub.mess.paid')].some(e => e.style.display !== 'none'), null, { timeout: 5000, polling: 50 }).catch(() => {});
    const chip = await page.evaluate(() => { const b = [...document.querySelectorAll('.bub.mess.paid')].find(e => e.style.display !== 'none'); const r = b && b.getBoundingClientRect(); return b ? { text: b.textContent, w: r.width, h: r.height } : null; });
    ok(chip && chip.text === '$12' && chip.w >= 44 && chip.h >= 44, name + ': cash left at a seat is not on its Clear chip (' + JSON.stringify(chip) + ', ' + await page.evaluate(() => window.__bar.state().phase + ' pov ' + window.__bar.pov()) + ')');
    await page.evaluate((i) => { const S = window.__bar.state(); S.cash[i] = 0; S.cashN--; S.mess[i] = window.__was; }, seatNo);
    await page.waitForTimeout(150);
  }
  /* NO TWO CHIPS OVERLAP (the owner, 2026-12-09: "the buttons to interact with each guest are overlapping. We need to solve this").
     With the clock stopped every seated guest is made to want something, half of them with the drink showing, and two seats are left
     messy. The drawn chips (5 px inside each 44 px tap) must not touch. */
  const crowd = await page.evaluate(async () => {
    const S = window.__bar.state(), was = S.patrons.map(q => [q.state, q.taken, q.want]), mess = S.mess.slice();
    const drink = (S.patrons.find(q => q.want) || {}).want;
    S.patrons.forEach((q, i) => { if (q.seat >= 0 && drink && (q.state === 'want' || q.state === 'drink')) { q.state = 'want'; q.want = q.want || drink; q.taken = i % 2 === 0; } });
    await new Promise(r => setTimeout(r, 500));
    const R = [...document.querySelectorAll('.bub')].filter(e => e.offsetParent && getComputedStyle(e).visibility !== 'hidden').map(e => { const r = e.getBoundingClientRect(); return [r.x + 5, r.y + 5, r.right - 5, r.bottom - 5]; });
    let n = 0; for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) if (R[i][0] < R[j][2] - 1 && R[j][0] < R[i][2] - 1 && R[i][1] < R[j][3] - 1 && R[j][1] < R[i][3] - 1) n++;
    S.patrons.forEach((q, i) => { [q.state, q.taken, q.want] = was[i]; }); S.mess = mess;
    return { chips: R.length, overlapping: n };
  });
  ok(crowd.overlapping === 0, name + ': chips over the room overlap (' + JSON.stringify(crowd) + ')');
  /* WHAT A GUEST SAYS CAN BE READ, and is never in the way (`speak` in play.js). Two at the bar talk at once, with a chip on each: no line lies on another,
     on its own chip or on what is fixed to the screen, and none moves while nobody does and the view is still. Then one is laid right over a chip: it is drawn on top, and a tap there is still the chip's */
  await lineTools(page);
  const talk = await page.evaluate(async () => {
    const B = window.__bar, S = B.state(), wait = (ms) => new Promise(r => setTimeout(r, ms)), box = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); };
    const hits = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3], seats = B.ctx().seats, at0 = (q) => q.seat >= 0 && !(q.place >= 0) && !(q.spot >= 0) && q.state !== 'in' && q.state !== 'out' && seats[q.seat].kind === 'stool';
    /* whoever is on a stool, and with fewer than two of them somebody else is put on a free one for as long as this takes: the clock is stopped */
    const two = S.patrons.slice().sort((a, b) => at0(b) - at0(a)).slice(0, 2); if (!two.length) return null; window.__talk = two.map(q => [q.id, { ...q }]); window.__q = S.queue.length;
    for (const q of two) if (!at0(q)) { const i = seats.findIndex((s, k) => s.kind === 'stool' && !S.patrons.some(o => o.seat === k)); if (i >= 0) Object.assign(q, { seat: i, place: -1, spot: -1, x: seats[i].x, y: seats[i].y }); }
    for (const q of two) { q.state = 'want'; q.want = q.want || 'lager'; q.taken = false; } B.look(two[0].x, two[0].y); await wait(900);
    /* a line is for somebody on the screen: the second one stands by the first if their stool is off it */
    window.__beside = () => { const [f, g] = two.map(q => B.project(q.x, q.y, 1.55)); if (g && (g.x < 40 || g.x > innerWidth - 40 || g.y < 120 || g.y > innerHeight - 40)) window.__stand(two[1], f.x - 60, f.y + 45); }; window.__beside(); await wait(300);
    const T = ["So that's where payday went.", 'Is that a price or a phone number?'], all = () => T.map(t => [...document.querySelectorAll('.float.say')].find(e => e.textContent === t));
    T.forEach((text, i) => { const q = two[i % two.length]; S.fx.push({ n: ++S.fxN, tick: S.tick, k: 'say', x: q.x, y: q.y, text, id: q.id }); });
    for (let i = 0; i < 40 && !all().every(Boolean); i++) await wait(25); if (!all().every(Boolean)) return { said: 0 };
    const L = all(), a = L[0], at = L.map(box), fixed = ['#top', '#chips', '#goalText', '#askQ', '#tray', '.edgechip.l', '.edgechip.r'].map(k => document.querySelector(k)).filter(e => e && e.offsetWidth && getComputedStyle(e).visibility !== 'hidden').map(box);
    const P = B.project(two[0].x, two[0].y, 2.15), chip = [...document.querySelectorAll('.pat .bub.wave')].filter(e => e.offsetWidth && getComputedStyle(e).visibility !== 'hidden').sort((x, y) => { const d = (e) => { const r = box(e); return Math.hypot((r[0] + r[2]) / 2 - P.x, r[3] - P.y); }; return d(x) - d(y); })[0];
    await wait(200); const out = { said: L.length, at, then: L.map(box), apart: !at.some((r, i) => at.some((o, j) => j > i && hits(r, o))), clear: !at.some(r => fixed.some(f => hits(r, f))), on: at.every(r => r[0] >= 0 && r[1] >= 0 && r[2] <= innerWidth && r[3] <= innerHeight), still: L.every((e, i) => !e.isConnected || box(e).every((v, k) => Math.abs(v - at[i][k]) <= 3)), chip: !!chip }; if (!chip) return out;
    const c = box(chip), x = (c[0] + c[2]) / 2, y = (c[1] + c[3]) / 2; out.own = !hits(at[0], c);
    /* held up for the tap: one of its own, so the clock that takes the real ones away has nothing to do with it */
    const e = a.cloneNode(true); e.id = 'heldSay'; e.style.animation = e.style.transform = 'none'; e.style.left = Math.round(x - (at[0][2] - at[0][0]) / 2) + 'px'; e.style.top = Math.round(y - 14) + 'px'; document.getElementById('over').prepend(e);
    e.style.pointerEvents = 'auto'; out.top = document.elementFromPoint(x, y) === e; e.style.pointerEvents = ''; out.under = chip.contains(document.elementFromPoint(x, y)); out.tap = [x, y]; out.size = [c[2] - c[0], c[3] - c[1]]; return out;
  });
  if (ok(talk, name + ': nobody at the bar to talk')) {
    ok(talk.said === 2 && talk.apart && talk.clear && talk.on && talk.still, name + ': two guests talking at once cannot both be read (' + JSON.stringify(talk) + ')');
    ok(talk.chip && talk.own && talk.top && talk.under && talk.size.every(n => n >= 44), name + ': a chip is over what its guest says, or cannot be tapped under it (' + JSON.stringify(talk) + ')');
    if (talk.tap) { await (vp.hasTouch ? page.touchscreen.tap(...talk.tap) : page.mouse.click(...talk.tap));
      ok(await page.waitForFunction(() => window.__bar.state().queue.slice(window.__q).some(c => c[0] === 'then' && c[1] === 'p'), null, { timeout: 5000, polling: 50 }).then(() => true, () => false), name + ': a tap on a chip under a speech bubble did nothing (' + JSON.stringify(await page.evaluate(() => window.__bar.state().queue)) + ')'); }
    /* A LINE STAYS OVER WHO SAID IT, AND ITS TAIL POINTS AT THEM. The tip is worked out from what the browser draws, and has to be on their face, or against the chip or name they wear over it.
       Two lines at once, then one guest stood against each side of the screen and up under the top bar, so the line is pushed off them. Then every frame of a drag of the view, and of a guest
       walking, with the line up. Last, a guest who goes off the screen takes the line along. All of it at every way up */
    for (const size of vp.hasTouch ? [vp.viewport, { width: 844, height: 390 }] : [vp.viewport]) {
      await page.setViewportSize(size); await page.waitForTimeout(700); const here = name + ', ' + size.width + 'x' + size.height;
      for (const where of ['two at once', 'the left edge', 'the right edge', 'the top']) {
        const r = await page.evaluate(async (where) => {
          const B = window.__bar, wait = (ms) => new Promise(r => setTimeout(r, ms)), two = window.__two(), T = where === 'two at once' ? ["So that's where payday went.", 'Is that a price or a phone number?'] : ['Is that a price or a phone number?'];
          document.querySelectorAll('.float').forEach(e => e.remove());
          if (T.length > 1) { B.look(two[0].x, two[0].y); await wait(900); window.__beside(); } else for (const ms of [600, 0]) { /* twice: the view may still be coming to rest from the last look */ window.__stand(two[0], where === 'the left edge' ? 26 : where === 'the right edge' ? innerWidth - 26 : innerWidth / 2, where === 'the top' ? document.getElementById('top').getBoundingClientRect().bottom + 14 : innerHeight * 0.7); await wait(ms); }
          await wait(900); const E = await window.__say(T, two); if (!E.every(Boolean)) return { said: 0 }; await wait(120); const L = E.map((e, i) => window.__line(e, two[i % two.length]));
          return { said: L.length, bad: L.filter(l => !(l.near <= 6 && l.len < 110 && l.turn < 0.12 && l.from && l.seen >= 5 && l.on && l.one)), cross: L.some((l, i) => L.some((o, j) => i !== j && l.tip[0] > o.box[0] && l.tip[0] < o.box[2] && l.tip[1] > o.box[1] && l.tip[1] < o.box[3])), at: L.map(l => l.box.map(Math.round)) };
        }, where);
        ok(r.said && !r.bad.length && !r.cross, here + ', ' + where + ': the tail of a line does not point at who said it (' + JSON.stringify(r) + ')');
      }
      for (const how of vp.hasTouch ? ['the view is dragged', 'a guest walks'] : ['a guest walks']) await lineStays(page, here, size, how);   // a small pub is all on a computer's screen, with nothing to drag: the late pub does that one, below
      /* TWO AT ONCE AND NO MORE. Four lines in one frame, from three guests: two show. The third waits for a place, then shows over its guest, and the fourth is never seen. One that has waited too long, or whose
         guest has gone off the screen by then, is dropped. The page's clock goes 16 ms a frame here as well, and the timer that takes a line away goes by it too, so a slow machine does not make a line old. While the third one waits it goes 100 a frame:
         the first two are gone after 2.5 s, and the third gives up after 3 */
      for (const how of ['fresh', 'stale', 'off']) {
        const r = await page.evaluate(async (how) => { const B = window.__bar, S = B.state(), raf = () => new Promise(r => requestAnimationFrame(r)), T = ["So that's where payday went.", 'Is that a price or a phone number?', 'My wallet felt that one.', 'I saw that.'], two = window.__two(), up = () => [...document.querySelectorAll('.float.say')], has = (i) => up().find(e => e.textContent === T[i]);
          document.querySelectorAll('.float').forEach(e => e.remove()); B.look(two[0].x, two[0].y); await new Promise(r => setTimeout(r, 900)); window.__beside();
          const third = { ...two[0], id: 987654 }; S.patrons.push(third); const f = B.project(two[0].x, two[0].y, 1.55), x = f.x > innerWidth / 2 ? f.x - 110 : f.x + 110; window.__stand(third, x, f.y); await new Promise(r => setTimeout(r, 400));
          let at = performance.now(), on = true, most = 0, pace = 16; const later = window.setTimeout, due = []; window.setTimeout = (f, ms, ...a) => (ms >= 2000 ? (due.push([at + ms, f]), 0) : later(f, ms, ...a)); const tick = () => { at += pace; for (const d of due.splice(0)) if (d[0] <= at) d[1](); else due.push(d); most = Math.max(most, up().length); if (on) requestAnimationFrame(tick); }; performance.now = () => at; tick();
          try {
            const Q = [two[0], two[1] || two[0], third, two[0]]; T.forEach((text, i) => S.fx.push({ n: ++S.fxN, tick: S.tick, k: 'say', x: Q[i].x, y: Q[i].y, text, id: Q[i].id }));
            for (let i = 0; i < 40 && up().length < 2; i++) await raf(); for (let i = 0; i < 4; i++) await raf(); const first = [0, 1, 2, 3].map(i => +!!has(i)).join('');
            if (how === 'stale') at += 3100; if (how === 'off') window.__stand(third, -70, f.y); if (how !== 'fresh') { await raf(); await raf(); up().forEach(e => e.remove()); }
            if (how === 'fresh') pace = 100; for (let i = 0; !has(2) && i < 60; i++) await raf(); pace = 16; const e = has(2); if (e) e.style.animationPlayState = 'paused';   /* drawn by the browser's own time, and looked at as it comes up */ if (e) for (let i = 0; i < 8; i++) await raf(); const l = e && e.isConnected && window.__line(e, third);
            return { first, most, came: !!e, others: up().length, fourth: !!has(3), l };
          } finally { on = false; window.setTimeout = later; delete performance.now; S.patrons.splice(S.patrons.indexOf(third), 1); document.querySelectorAll('.float').forEach(e => e.remove()); } }, how);
        ok(r.first === '1100' && r.most === 2 && !r.fourth && (how === 'fresh' ? r.came && r.l && r.l.near <= 6 && r.l.seen <= 45 && r.l.turn < 0.12 && r.l.on : !r.came), here + ', a third guest speaks (' + how + '): ' + JSON.stringify(r)); if (r.l) notes.push(here + ': the third line came after the two, its tail ' + Math.round(r.l.seen) + ' px');
      }
      /* the round menu button is a thumb wide at every way up, clear of the plaques, and no bigger than it was where it was big enough */
      { const m = await page.evaluate(() => { const b = document.getElementById('menuBtn').getBoundingClientRect(); return { w: b.width, h: b.height, on: b.right <= innerWidth && b.top >= 0, hits: [...document.querySelectorAll('#top .plq,#chips>*,#decoTabs')].filter(e => e.getClientRects().length).map(e => [e, e.getBoundingClientRect()]).filter(([, r]) => r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top).map(([e]) => e.id || e.className), plq: [...document.querySelectorAll('#top .plq')].map(e => Math.round(e.getBoundingClientRect().top)) }; }), want = size.width === 844 ? 44 : size.width === 390 ? 46 : 56;
        ok(m.w === want && m.h === want && m.on && !m.hits.length && new Set(m.plq).size === 1 && m.plq[0] === (size.width === 844 ? 12 : size.width === 390 ? 15 : 17), here + ': the menu button is not ' + want + ' px, or lies on something, or moved the plaques (' + JSON.stringify(m) + ')'); }
      /* A GUEST WHO GOES OFF THE SCREEN TAKES THE LINE ALONG. Counted in frames, not seconds: a line lives 2.4 s, and on a slow runner all of it can pass before the guest has been moved. So here the page's
         clock goes 16 ms a frame, and the line's own end is held back. Then the only thing that can take it away is the early fade, and one that is stuck with nobody under it stays stuck, and is caught */
      const gone = await page.evaluate(async () => { const frames = async (n, till) => { for (let i = 0; i < n; i++) { if (till && till()) return i; await new Promise(r => requestAnimationFrame(r)); } return till && !till() ? -1 : n; }, wait = (ms) => new Promise(r => setTimeout(r, ms)), q = window.__two()[0];
        document.querySelectorAll('.float').forEach(e => e.remove()); window.__stand(q, innerWidth * 0.5, innerHeight * 0.6); await wait(400);
        let at = performance.now(), on = true; const tick = () => { at += 16; if (on) requestAnimationFrame(tick); }; performance.now = () => at; tick();
        try {
          const [e] = await window.__say(['My wallet felt that one.'], [q]); if (!e) return { up: false }; const fades = () => getComputedStyle(e).animationName === 'hush', end = e.remove; e.remove = () => { if (fades()) end.call(e); };
          await frames(12); const up = e.isConnected && !fades(); window.__stand(q, -70, innerHeight * 0.6);
          const early = await frames(4, () => !e.isConnected || fades()), t = Date.now(); while (e.isConnected && Date.now() - t < 10000) await wait(20); const left = e.isConnected; if (left) end.call(e); return { up, early, gone: !left };
        } finally { on = false; delete performance.now; } });
      ok(gone.up && gone.early >= 0 && gone.gone, here + ': the line of a guest who went off the screen stayed up (' + JSON.stringify(gone) + ')');
    }
    await page.setViewportSize(vp.viewport); await page.waitForTimeout(700);
    await page.evaluate(() => { const S = window.__bar.state(); S.queue.length = window.__q; const h = document.getElementById('heldSay'); if (h) h.remove(); for (const [id, was] of window.__talk) { const q = S.patrons.find(p => p.id === id); if (q) { for (const k in q) if (!(k in was)) delete q[k]; Object.assign(q, was); } } });
  }
  await words('in a night');
  await page.waitForTimeout(200);
  await page.evaluate(() => { const P = window.__bar.state().player; P.at = window.__at[0]; P.pouring = window.__at[1]; });
  ok(await page.evaluate(() => !document.querySelector('.bub.tab') && !window.__bar.state().patrons.some(p => p.state === 'tab')), name + ': a guest is waiting to have a tab closed');
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.__bar && window.__bar.home() && window.__bar.state(), null, { timeout: 30000 }).catch(() => {});
  const back = await page.evaluate(() => { const S = window.__bar.state(), o = document.getElementById('hOver'); return { tick: S.tick, take: S.take, pats: S.patrons.length, no: S.no, phase: S.phase, play: document.getElementById('hPlayWord').textContent, over: !o.hidden && o.getBoundingClientRect().height >= 44 }; });
  ok(back.no === was.no && back.tick === was.tick && back.take === was.take && back.pats === was.pats, name + ': a refresh mid night did not come back to it (' + JSON.stringify(was) + ' then ' + JSON.stringify(back) + ')');
  ok(back.play === 'Continue' && back.over, name + ': a night in progress does not offer Continue and Start over on the home (' + JSON.stringify(back) + ')');
  await page.waitForTimeout(600);
  ok(await page.evaluate(t => window.__bar.state().tick === t, back.tick), name + ': the saved night ran on under the home');
  await words('on the home, with a night in progress');
  await page.click('#hPlay');
  ok(await page.evaluate(() => window.__bar.movie()) === -1, name + ': the opening played over a night in progress');
  /* SHORT SESSIONS (the owner's cozy plan, 2026-12-22): Continue on a night under way brings the welcome back card. Its
     numbers are the night's, the clock waits for its button, and then for 3, 2, 1. */
  const restIs = (k) => page.waitForFunction(k => { const r = window.__bar.rest(); return (r ? r.k : null) === k; }, k, { timeout: 20000, polling: 30 }).then(() => true, () => false);
  const cardOk = async (why) => {
    ok(await restIs('card'), name + ': no welcome back card ' + why);
    const c = await page.evaluate(() => { const S = window.__bar.state(), t = (id) => document.getElementById(id).textContent, tiles = [...document.querySelectorAll('#restTiles b')].map(b => b.textContent.trim());
      const waits = S.patrons.filter(p => p.state === 'want' || p.state === 'ride').length, r = document.getElementById('restCard').getBoundingClientRect(), g = document.getElementById('restGo').getBoundingClientRect();
      return { on: document.getElementById('restCard').classList.contains('on'), take: document.querySelector('#restHero .big b').textContent, want: '$' + Math.round(S.take), goal: document.querySelector('#restHero .big em').textContent === 'of $' + S.goal,
        waiting: tiles[1], waits: String(waits), face: !!document.querySelector('#restTiles .mood') === S.patrons.some(p => p.state === 'want'), tray: tiles[2], carried: String(S.player.tray.length),
        clock: tiles[0].replace(/\s/g, '') === document.getElementById('clock').textContent.replace(/\s/g, ''), eb: t('restEb').startsWith('Night ' + S.no + ' '), step: t('restStep').length > 3, tick: S.tick, tall: g.height >= 44, w: r.width }; });
    ok(c.on && c.take === c.want && c.goal && c.waiting === c.waits && c.face && c.tray === c.carried && c.clock && c.eb && c.step && c.tall, name + ': the welcome back card ' + why + ' does not match the night (' + JSON.stringify(c) + ')');
    await page.waitForTimeout(500);
    ok(await page.evaluate(() => window.__bar.state().tick) === c.tick, name + ': the night ran under the welcome back card ' + why);
    return c.tick;
  };
  /* every frame of the count is written down: the numbers it showed, and the tick under each */
  const countOk = async (tick, why) => {
    await page.evaluate(() => { window.__cn = []; const f = () => { const r = window.__bar.rest(); if (r && r.k === 'count') window.__cn.push([r.n, window.__bar.state().tick, +document.getElementById('countN').textContent]); if (r) requestAnimationFrame(f); }; f(); });
    await tap('#restGo', () => !document.getElementById('restCard').classList.contains('on'));
    ok(await restIs(null), name + ': the count never ended ' + why);
    const seen = await page.evaluate(() => window.__cn), ns = seen.map(x => x[0]).filter((x, i, a) => x !== a[i - 1]).join();
    ok(ns === Array.from({ length: CONFIG.rest.count }, (_, i) => CONFIG.rest.count - i).join() && seen.every(x => x[0] === x[2]), name + ': the count ' + why + ' showed ' + ns);
    ok(seen.every(x => x[1] === tick), name + ': the night ran during the count ' + why);
    ok(await page.waitForFunction(t => window.__bar.state().tick > t, tick, { timeout: 20000 }).then(() => true, () => false), name + ': the night did not run after the count ' + why);
  };
  await countOk(await cardOk('after Continue'), 'after Continue');
  const hide = (v) => page.evaluate(v => { if (v) { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); } else { delete document.hidden; delete document.visibilityState; }
    document.dispatchEvent(new Event('visibilitychange')); return window.__bar.state().tick; }, v);
  /* a short look away: the clock stops, and there is no card */
  const t1 = await hide(true);
  await page.waitForTimeout(1000);
  ok(await page.evaluate(() => window.__bar.state().tick) === t1, name + ': the night ran while the page was hidden');
  await hide(false);
  ok(await page.evaluate(() => window.__bar.rest() === null && !document.getElementById('restCard').classList.contains('on')), name + ': a short look away brought up the welcome back card');
  ok(await page.waitForFunction(t => window.__bar.state().tick > t, t1, { timeout: 20000 }).then(() => true, () => false), name + ': the night did not go on after a short look away');
  /* a longer one: the card, then the count */
  const t2 = await hide(true);
  await page.waitForTimeout(CONFIG.rest.awayS * 1000 + 500);
  ok(await page.evaluate(() => window.__bar.state().tick) === t2 && await restIs('away'), name + ': the night was not paused while the page was hidden');
  await hide(false);
  ok(await cardOk('after leaving') === t2, name + ': the night moved between leaving and the card');
  if (vp.hasTouch) {
    /* a sideways phone: the card is docked on the right, whole, and the room is seen beside it */
    await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(700);
    /* it slides over, and a slow runner is still drawing that after 0.7 s: measured once it has come to rest */
    await page.waitForFunction(() => { const c = document.getElementById('restCard'), x = c.getBoundingClientRect().left, was = c.__x; c.__x = x; return was === x && x >= 400; }, null, { timeout: 8000, polling: 200 }).catch(() => {});
    const d = await page.evaluate(() => { const c = document.getElementById('restCard'), r = c.getBoundingClientRect(), g = document.getElementById('restGo').getBoundingClientRect(); return { left: r.left, in: r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, whole: c.scrollHeight <= c.clientHeight + 1, go: g.height, seen: g.bottom <= innerHeight }; });
    ok(d.left >= 400 && d.in && d.whole && d.go >= 44 && d.seen, name + ': the welcome back card does not fit a sideways phone (' + JSON.stringify(d) + ')');
    await page.setViewportSize(vp.viewport); await page.waitForTimeout(700);
  }
  await countOk(t2, 'after leaving');
  /* leaving during the count puts the card back. The clock is held (scale 0), so the count cannot end between two steps of
     this check however slow the machine is. */
  const pauseAt = () => page.evaluate(() => { window.__bar.scale(0); document.getElementById('menuBtn').click(); document.getElementById('pauseBtn').click(); });
  await pauseAt();
  await page.evaluate(() => document.getElementById('restGo').click());
  ok(await page.evaluate(() => (window.__bar.rest() || {}).k) === 'count', name + ': the count did not start');
  await hide(true); await hide(false);
  ok(await restIs('card'), name + ': leaving during the count did not put the card back');
  await page.evaluate(() => { document.getElementById('restGo').click(); window.__bar.scale(1); });
  await restIs(null);
  /* A TAP SKIPS THE COUNT at any moment of it: a real tap on the room, on the first instant and on every number. Each
     number is held on screen (scale 0) while the tap is sent, so this waits on the count and never on time. */
  const spots = [[0.5, 0.5], [0.12, 0.3], [0.9, 0.12], [0.5, 0.95]];
  for (let i = 0; i <= CONFIG.rest.count; i++) {
    const n = i ? CONFIG.rest.count + 1 - i : CONFIG.rest.count, first = !i;
    await pauseAt();
    const held = await page.evaluate(([n, first]) => new Promise(done => {
      document.getElementById('restGo').click();
      const now = () => { const r = window.__bar.rest(); return { k: r && r.k, n: r && r.n, tick: window.__bar.state().tick }; };
      if (first) { done(now()); return; }
      /* let it run into this number by at least a frame, then hold it there */
      let on = 0; window.__bar.scale(1);
      const f = () => { const r = window.__bar.rest(); if (!r || (r.n === n && on++)) { window.__bar.scale(0); done(now()); } else requestAnimationFrame(f); }; requestAnimationFrame(f);
    }), [n, first]);
    ok(held.k === 'count' && held.n === n, name + ': the count did not hold on ' + n + ' (' + JSON.stringify(held) + ')');
    const x = vp.viewport.width * spots[i % spots.length][0], y = vp.viewport.height * spots[i % spots.length][1];
    if (vp.hasTouch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
    ok(await restIs(null), name + ': a tap did not skip the count on ' + n + (first ? ', at its first instant' : ''));
    ok(await page.evaluate(() => window.__bar.state().tick) === held.tick, name + ': the night ran before the count was skipped on ' + n);
    await page.evaluate(() => window.__bar.scale(1));
    ok(await page.waitForFunction(t => window.__bar.state().tick > t, held.tick, { timeout: 20000 }).then(() => true, () => false), name + ': the night did not run after a tap skipped the count on ' + n);
  }
  /* a menu left open is its own pause: no card over it. Its Pause row opens the same card, and reduced motion has no count */
  await tap('#menuBtn', () => document.getElementById('menu').classList.contains('on'));
  await hide(true); await page.waitForTimeout(CONFIG.rest.awayS * 1000 + 300); await hide(false);
  ok(await page.evaluate(() => window.__bar.rest() === null && document.getElementById('menu').classList.contains('on')), name + ': the welcome back card came up over the menu');
  await tap('#pauseBtn', () => document.getElementById('restCard').classList.contains('on'));
  ok(await page.evaluate(() => document.getElementById('restTitle').textContent === 'Paused' && !document.getElementById('menu').classList.contains('on')), name + ': Pause in the menu did not open the pause card');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => document.getElementById('restGo').click());
  ok(await page.evaluate(() => window.__bar.rest() === null && document.getElementById('countIn').hidden), name + ': reduced motion still got the count');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => window.__bar.auto(true));
  await page.waitForTimeout(400);
  /* a chip that is placed by its own transform must not pulse by its transform: the Clear chip flew to the corner and back */
  const drift = await page.evaluate(async () => {
    const e = document.createElement('button'); e.className = 'bub mess glass hot'; e.innerHTML = '<span>Clear</span>';
    e.style.transform = 'translate(200px,300px) translate(-50%,-100%)'; document.getElementById('over').appendChild(e);
    let lo = 1e9, hi = -1e9;
    for (let i = 0; i < 14; i++) { const r = e.getBoundingClientRect(), x = r.x + r.width / 2; lo = Math.min(lo, x); hi = Math.max(hi, x); await new Promise(f => setTimeout(f, 100)); }
    e.remove(); return hi - lo;
  });
  ok(drift < 2, name + ': the Clear chip moves ' + Math.round(drift) + ' px while it pulses');
  /* the page cannot be scrolled or zoomed away from the game */
  ok(await page.evaluate(() => { scrollTo(0, 400); document.body.scrollTop = 400; return new Promise(f => setTimeout(() => f(scrollY === 0 && document.body.scrollTop === 0 && getComputedStyle(document.body).position === 'fixed'), 150)); }), name + ': the page can scroll away from the game');
  const small = await page.evaluate(() => [...document.querySelectorAll('.wl:not(.k0), .wayto, .edgechip, #askQ, .bub, #hold, #menuBtn, #dumpBtn')].filter(e => e.getClientRects().length && getComputedStyle(e).display !== 'none')
    .map(e => { const r = e.getBoundingClientRect(); return [e.className || e.id, Math.round(r.width), Math.round(r.height)]; }).filter(([, w, h]) => w < 44 || h < 44));
  ok(!small.length, name + ': controls under 44 px: ' + JSON.stringify(small));
  /* the room, not the pour: the auto player may be at a tap, and the close-up is another scene with fewer calls */
  const info = await page.waitForFunction(() => window.__bar.pov() === 0 && window.__bar.info(), null, { timeout: 60000, polling: 'raf' }).then(h => h.jsonValue());
  notes.push(name + ': the room is ' + info.calls + ' draw calls, ' + info.tris + ' triangles');
  ok(info.calls < 150, name + ': ' + info.calls + ' draw calls');
  /* tonight's cheers: a chip with a pip for the goal and each ask; a tap opens the list */
  ok(await page.evaluate(() => document.querySelectorAll('#asks .pips i').length === 3), name + ': the cheers chip does not show three pips');
  await tap('#asks', () => !!document.querySelector('#asks .al'));
  ok(await page.evaluate(() => document.querySelectorAll('#asks .al em').length === 3 && /Hit \$/.test(document.getElementById('asks').textContent)), name + ': the cheers list does not show the goal and two asks');
  await tap('#asks', () => !document.querySelector('#asks .al'));

  /* the rest of the night: it ends on the night's card */
  await page.evaluate(() => window.__bar.scale(24));
  /* by late service it is full night: no sun, the lamps full on */
  ok(await page.waitForFunction(() => { const S = window.__bar.state(), L = window.__bar.light(); return (S.phase === 'service' || S.phase === 'last') && L.night === 1 && L.sun === 0 && L.sky === 0 && L.lamps === 1 && L.panes === 0; }, null, { timeout: 120000 }).then(() => true, () => false), name + ': it was never night while the pub was open (' + await page.evaluate(() => JSON.stringify(window.__bar.light())) + ')');
  await page.waitForFunction(() => window.__bar.state().phase === 'closed', null, { timeout: 240000 });
  await page.waitForTimeout(200);
  ok(await page.evaluate(() => { const L = window.__bar.light(); return L.night === 1 && L.sun === 0; }), name + ': the closed card is not at night');
  await page.evaluate(() => { window.__bar.auto(false); window.__bar.scale(1); });
  await page.waitForTimeout(500);
  const res = await page.evaluate(() => ({ on: document.getElementById('results').classList.contains('on'), rows: document.getElementById('resRows').textContent, r: window.__bar.state().result }));
  ok(res.on, name + ': the night ended without its card');
  ok(res.r && res.r.stuck === 0, name + ': a patron was stuck');
  ok(res.rows.includes('$' + res.r.take), name + ': the card does not show the take the night played');
  ok(await page.evaluate((need) => { const t = document.getElementById('resCheers').textContent, r = window.__bar.state().result; return new RegExp(r.cheers + ' cheers? tonight').test(t) && t.includes('of ' + need + ' cheers'); }, CONFIG.chapters[1].cheers), name + ': the night card does not show the cheers and the chapter tally');
  /* THE CARD COUNTS UP, and ends on the night's own numbers. A tap shows the rest at once. (A portrait still fades in when it has been drawn.) */
  await page.dispatchEvent('#resTitle', 'pointerdown');
  await page.waitForTimeout(120);   // the card itself may still be sliding in: only what is inside it must be at rest
  ok(await page.evaluate(() => { const r = window.__bar.state().result, b = document.querySelector('#resHero .big b'), bar = document.querySelector('#resHero .bar s'); return b.textContent === '$' + r.take && parseFloat(bar.style.width) > 0 && document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.id !== 'results' && !a.effect.target.closest('.cPic') && document.getElementById('results').contains(a.effect.target) && a.playState === 'running').length === 0; }), name + ': a tap on the night card did not show the whole card at once');
  notes.push(name + ': night 1 took $' + res.r.take + ' of a $' + res.r.goal + ' goal, ' + res.r.served + ' drinks, ' + res.r.safe + ' safe rides home');

  /* THE NIGHT IS OVER AND THE PAGE IS CLOSED (the owner, 2026-12-11: "I finished the first day and closed out and when I
     went back on it's making me restart"). Coming back lands on the same night card, with the same take. */
  await page.waitForTimeout(3500);
  const shut = await page.evaluate(() => { const S = window.__bar.state(); return { no: S.no, phase: S.phase, take: S.take, served: S.served }; });
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.__bar && window.__bar.home() && window.__bar.state(), null, { timeout: 30000 }).catch(() => {});
  const reopened = await page.evaluate(() => { const S = window.__bar.state(); return { no: S.no, phase: S.phase, take: S.take, served: S.served }; });
  ok(JSON.stringify(reopened) === JSON.stringify(shut), name + ': closing the page on the night card lost the night (' + JSON.stringify(shut) + ' then ' + JSON.stringify(reopened) + ')');
  await page.click('#hPlay');
  await page.waitForFunction(() => !window.__bar.home() && document.getElementById('results').classList.contains('on'), null, { timeout: 30000 }).catch(() => {});
  ok(await page.evaluate(() => document.getElementById('results').classList.contains('on')), name + ': the night card did not come back after the page was reopened');
  await page.waitForTimeout(600);

  await words('on the night card');
  /* the queue you lost is on the card with the number the night counted, and the chapter card opens from it: what the next
     chapter asks for, ticked off, and one thing to do next */
  ok(await page.evaluate(() => { const r = window.__bar.state().result, el = document.getElementById('resLost'); return r.turned ? !el.hidden && el.textContent.startsWith(r.turned + ' guest') : el.hidden; }), name + ': the night card does not show the guests who found no seat');
  await tap('#resChap', () => document.getElementById('chapCard').classList.contains('on'));
  ok(await page.evaluate(() => document.querySelectorAll('#chapList div').length >= 2 && /Chapter 2/.test(document.getElementById('chapTitle').textContent) && document.getElementById('chapStep').textContent.length > 8), name + ': the chapter card is missing its list or its next step');
  await tap('#chapClose', () => !document.getElementById('chapCard').classList.contains('on'));
  ok(await page.evaluate(() => document.getElementById('results').classList.contains('on')), name + ': closing the chapter card closed the night card too');
  /* TOMORROW is on the card: the day, everyone who is due with their face and hearts, and the way out says it too. The book
     of regulars opens from it by a button, and closes back onto the card. */
  const tom = await page.evaluate(() => ({ text: document.getElementById('resTom').textContent, due: [...document.querySelectorAll('#resTom .due b')].map(b => b.textContent), hearts: document.querySelectorAll('#resTom .due .hrt').length, out: document.getElementById('lockBtn').textContent, no: window.__bar.state().no, met: window.__bar.state().result.met.length, rows: document.querySelectorAll('#resMet .metRow').length, coasters: window.__bar.state().result.coasters.length, won: document.querySelectorAll('#resMet .wonRow span').length }));
  const dueT = Object.values(CONFIG.regulars.list).filter(r => r.days.includes(tom.no % 7)).map(r => r.name), dayT = CONFIG.week.days[tom.no % 7];
  ok(tom.text.includes('Tomorrow' + dayT) && tom.due.join() === dueT.join() && tom.hearts === dueT.length * CONFIG.regulars.hearts.length, name + ': the night card does not say who is due tomorrow (' + JSON.stringify(tom) + ')');
  ok(/^Lock up/.test(tom.out) && tom.out.includes(dayT), name + ': the way out does not say what tomorrow is (' + tom.out + ')');
  ok(tom.rows === tom.met && tom.won === tom.coasters && tom.coasters > 0, name + ': the night card does not show the regulars and coasters of the night (' + JSON.stringify(tom) + ')');
  await page.waitForFunction(() => { const im = [...document.querySelectorAll('#resTom .cPic img')]; return im.length && im.every(x => x.classList.contains('on')); }, null, { timeout: 30000 }).catch(() => {});
  ok(await page.evaluate(() => [...document.querySelectorAll('#resTom .cPic img')].every(x => x.classList.contains('on'))), name + ': a regular due tomorrow has no face on the card');
  await tap('#resBook', () => document.getElementById('book').classList.contains('on'));
  ok(await page.evaluate((n) => document.querySelectorAll('#bookList .reg').length === n && document.querySelectorAll('#bookList .kp').length === n, Object.keys(CONFIG.regulars.list).length), name + ': the book does not show every regular');
  await tap('#bookClose', () => !document.getElementById('book').classList.contains('on'));
  ok(await page.evaluate(() => document.getElementById('results').classList.contains('on')), name + ': closing the book closed the night card too');
  /* lock up, walk to the cheapest pad, buy it, open tomorrow */
  await tap('#lockBtn', () => window.__bar.state().phase === 'after');
  /* the morning: Earl walks in and up to the bar first; his card opens once he is there, and Open tomorrow waits for an answer */
  await page.waitForFunction(() => window.__bar.visit() === 'in', null, { timeout: 8000 }).catch(() => {});
  ok(await page.evaluate(() => window.__bar.visit() === 'in' && !document.getElementById('story').classList.contains('on')), name + ': nobody walked in, or the card opened before they reached the bar');
  await page.waitForFunction(() => document.getElementById('story').classList.contains('on'), null, { timeout: 40000 }).catch(() => {});
  ok(await page.evaluate(() => window.__bar.visit() === 'talk' && document.getElementById('story').classList.contains('on') && /Earl/.test(document.getElementById('storyWho').textContent) && getComputedStyle(document.getElementById('endNight')).display === 'none'), name + ': the morning card did not open with Earl at the bar, or Open tomorrow showed before it was answered');
  ok(await page.evaluate(() => /\$/.test(document.getElementById('storyBtns').textContent) || /tomorrow/.test(document.getElementById('storyBtns').textContent)), name + ': the choices do not say what they do');
  await tap('#storyBtns [data-pick="0"]', () => window.__bar.state().picked === 0);
  ok(await page.evaluate(() => !document.getElementById('story').classList.contains('on')), name + ': the morning card stayed up after a choice');
  /* he answers in a bubble you can read, then leaves */
  await page.waitForFunction(() => document.getElementById('sayBubble').classList.contains('on'), null, { timeout: 5000 }).catch(() => {});
  ok(await page.evaluate(() => { const b = document.getElementById('sayBubble'); return b.classList.contains('on') && b.textContent.includes(window.__bar.state().said) && parseFloat(getComputedStyle(b.querySelector('span')).fontSize) >= 16; }), name + ': the answer was not said back in a readable bubble');
  await page.waitForFunction(() => window.__bar.visit() === 'gone' || window.__bar.visit() === 'out', null, { timeout: 30000 }).catch(() => {});
  ok(await page.evaluate(() => window.__bar.visit() === 'gone' || window.__bar.visit() === 'out'), name + ': the visitor did not leave');
  await page.waitForFunction(() => window.__bar.state().phase === 'after', null, { timeout: 5000 });
  const cheap = await page.evaluate(() => { const c = window.__bar.ctx().cfg.economy.upgrades; return Object.keys(c).sort((a, b) => c[a].cost - c[b].cost)[0]; });
  /* BAR_POOR=1 plays the morning broke: a slow runner ends night 1 short of the cheapest pad, and then its card stays up
     under everything after. That path must pass too (CI, 2026-12-10: the card covered the upgrade, then Open tomorrow). */
  if (process.env.BAR_POOR) await page.evaluate(id => { const S = window.__bar.state(); S.bank -= Math.max(0, window.__bar.summary().cash - window.__bar.ctx().cfg.economy.upgrades[id].cost + 1); }, cheap);
  const canBuy = await page.evaluate(id => window.__bar.summary().cash >= window.__bar.ctx().cfg.economy.upgrades[id].cost, cheap);
  /* THE SHOP (the owner, 2026-12-10: "The pads on the floor are hard to press accurately and hard to read. We need a new
     way of doing this"). Nothing to buy lies on the floor and no star hangs over the room. The tabs at the bottom open a list:
     a row shows the thing's spot in the room, and the card there buys it. */
  ok(await page.evaluate(() => ![...document.querySelectorAll('.bub.lv, .spotTag')].some(e => e.style.display !== 'none')), name + ': a star or a spot is over the room before anything is picked');
  /* the five tabs, the way to tomorrow and the next step's line: each whole on the screen, a thumb wide, clear of each other and of the phone's own
     edges (the home indicator, the notch), at every size of screen */
  /* The sheet, once it has come to rest where it should be: up and on the screen, or away. A slow runner draws a frame or two a second, so the slide may not
     have begun half a second after a tap, and a finger sent to where the sheet was then lands off the screen. Never at rest is left for the check after it to say */
  const sheetStill = (up) => page.waitForFunction((up) => { const d = document.getElementById('deco'), r = d.getBoundingClientRect(), at = [r.left, r.top].join(), was = d.__at; d.__at = at; return at === was && !d.getAnimations().length && d.classList.contains('on') === up && (r.top < innerHeight && r.left < innerWidth) === up; }, up, { timeout: 30000, polling: 100 }).catch(() => {});
  { const cdp = canInset ? await context.newCDPSession(page) : null;
    for (const [size, inset] of [[{ width: 390, height: 844 }, {}], [{ width: 390, height: 844 }, { top: 47, bottom: 34 }], [{ width: 844, height: 390 }, {}], [{ width: 844, height: 390 }, { left: 47, right: 47, bottom: 21 }], [{ width: 1440, height: 900 }, {}]]) {
      const I = { top: 0, left: 0, right: 0, bottom: 0, ...inset };
      /* an older Chromium (CI's) cannot pretend to have a phone's edges: there the sizes are still checked, and the edges only where the browser can show them */
      if (cdp) await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: I });
      if (!cdp && Object.keys(inset).length) { console.log(name + ': this browser cannot emulate safe area insets, the ' + size.width + ' wide edge case was not run'); continue; }
      await page.setViewportSize(size); await page.waitForTimeout(500);
      const bad = await page.evaluate((I) => {
        const out = [], tabs = [...document.querySelectorAll('#decoTabs button')], R = [...tabs, document.getElementById('endNight'), document.getElementById('goalText')].map(e => [e.id || e.dataset.top, e.getBoundingClientRect()]);
        if (tabs.map(e => e.querySelector('span').textContent).join() !== 'Build,Levels,Furnish,Staff,Menu' || tabs.some(e => !e.querySelector('svg'))) out.push('the tabs are not all there');
        R.forEach(([i, a], k) => { if (a.width < 43.9 || a.height < 43.9) out.push(i + ' is ' + Math.round(a.width) + ' by ' + Math.round(a.height)); if (a.left < I.left || a.top < I.top || a.right > innerWidth - I.right + 0.1 || a.bottom > innerHeight - I.bottom + 0.1) out.push(i + ' is off the screen or under its edge'); for (const [j, b] of R.slice(k + 1)) if (a.left < b.right - 0.1 && b.left < a.right - 0.1 && a.top < b.bottom - 0.1 && b.top < a.bottom - 0.1) out.push(i + ' is over ' + j); });
        const at = (e) => { const r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return h && e.contains(h); }; if (!tabs.every(at)) out.push('something lies over a tab'); return out; }, I);
      ok(!bad.length, name + ': after hours at ' + size.width + ' wide' + (inset.bottom ? ' with the phone\'s edges' : '') + ': ' + bad.join(', '));
      /* a sheet up on a sideways phone leaves the clock, the cash and the stars in sight, and the plaques do not move for it */
      if (size.width === 844) {
        const plaques = () => page.evaluate(() => ['clockPlq', 'takePill', 'starPlq'].map(id => { const r = document.getElementById(id).getBoundingClientRect(); return [r.left, r.right, r.top, r.bottom].map(Math.round); })), was = await plaques();
        await page.evaluate(() => document.querySelector('#decoTabs button[data-top="build"]').click()); await sheetStill(true);
        const now = await plaques(), d = await page.evaluate(() => { const r = document.getElementById('deco').getBoundingClientRect(); return { left: r.left, right: r.right, on: document.getElementById('deco').classList.contains('on') }; });
        ok(d.on && d.right <= size.width && now.join() === was.join() && now.every(r => r[1] <= d.left && r[2] >= 0), name + ': the sheet on a sideways phone covers or moves the plaques (' + JSON.stringify({ was, now, d }) + ')');
        await page.evaluate(() => document.querySelector('#decoTabs button[data-top="build"]').click()); await sheetStill(false);
      }
    }
    if (cdp) await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, left: 0, right: 0, bottom: 0 } }); await page.setViewportSize(vp.viewport); await page.waitForTimeout(500);
  }
  /* A BIG SUM ON A SMALL PHONE: the night, the cash and the stars are whole and clear of each other, whatever the pub has made */
  if (vp.hasTouch) {
    for (const [width, height] of [[360, 640], [320, 568]]) {
      await page.setViewportSize({ width, height }); await page.waitForTimeout(300);
      for (const sum of [9, 13231, 1323100]) {
        const had = await page.evaluate((v) => { const S = window.__bar.state(), had = S.bank; S.bank += v - window.__bar.summary().cash; return had; }, sum);
        await page.waitForFunction(v => document.getElementById('take').textContent === '$' + v, sum, { timeout: 60000, polling: 100 }).catch(() => {});
        const bad = await topBar(sum);
        ok(!bad.length, name + ': the top bar at ' + width + ' wide with $' + sum + ': ' + bad.join(', '));
        await page.evaluate(b => { window.__bar.state().bank = b; }, had);
      }
    }
    await page.setViewportSize(vp.viewport); await page.waitForTimeout(500);
  }
  const openTab = (top) => page.evaluate(t => { const b = document.querySelector('#decoTabs button[data-top="' + t + '"]'); if (!b.classList.contains('on')) b.click(); }, top);   // the open tab closes the sheet, so it is only tapped when it is not
  await tap('#decoTabs button[data-top="build"]', () => document.body.classList.contains('decorating'));
  /* A TAB SWAPS WHAT IS IN THE SHEET: from the first to the last it never closes, moves or goes under the tabs. The open tab closes it */
  { await sheetStill(true);
    const sw = await page.evaluate(async () => { const d = document.getElementById('deco'), n = document.getElementById('decoTabs'), box = () => { const r = d.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round).join(); }, A = box(), out = { shut: 0, moved: 0, wrong: 0, n: 0, tabs: n.getBoundingClientRect().top, bar: 0 };
      const eye = new MutationObserver(() => { if (!d.classList.contains('on')) out.shut++; }); eye.observe(d, { attributes: true });
      for (const b of [...n.children].slice(1).concat(n.children[0])) { b.click(); if (!b.classList.contains('on') || b.getAttribute('aria-expanded') !== 'true' || n.querySelectorAll('.on').length !== 1) out.wrong++; for (let i = 0; i < 6; i++) { await new Promise(requestAnimationFrame); out.n++; if (box() !== A) out.moved++; if (n.getBoundingClientRect().top !== out.tabs) out.bar++; } }
      eye.disconnect(); const r = d.getBoundingClientRect(), t = n.getBoundingClientRect(); out.clear = r.bottom <= t.top + 1 || r.right <= t.left + 1; return out; });
    ok(sw.n === 30 && !sw.shut && !sw.moved && !sw.wrong && !sw.bar && sw.clear, name + ': going from tab to tab closed or moved the sheet (' + JSON.stringify(sw) + ')');
    await tap('#decoTabs button[data-top="build"]', () => !document.body.classList.contains('decorating')); ok(await page.evaluate(() => !document.querySelector('#decoTabs .on') && !document.getElementById('deco').classList.contains('on')), name + ': the open tab did not close the sheet');
    /* pulled down by its top, where it is a sheet, it closes; a small pull leaves it be */
    if (vp.hasTouch) { await openTab('build'); await sheetStill(true); const r = await page.evaluate(() => { const q = document.getElementById('deco').getBoundingClientRect(); return [q.left + 60, q.top + 12]; });
      const pull = async (by) => { await page.mouse.move(r[0], r[1]); await page.mouse.down(); await page.mouse.move(r[0], r[1] + by, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(500); return page.evaluate(() => document.body.classList.contains('decorating')); };
      const small = await pull(30); await sheetStill(true); const big = await pull(200); ok(small && !big, name + ': the sheet does not close when it is pulled down, or closes too easily (' + JSON.stringify({ from: r, small, big }) + ')'); await sheetStill(false); }
    /* a keyboard reaches them: Enter opens the tab it is on */
    else { await page.focus('#decoTabs button[data-top="staff"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(200); ok(await page.evaluate(() => document.body.classList.contains('decorating') && document.querySelector('#decoTabs .on').dataset.top === 'staff'), name + ': Enter on a tab did not open it'); }
    await openTab('build'); await page.waitForTimeout(400); }
  /* the numbers on them are what the cash in hand buys: upgrades on Build, levels on Levels, and none where the game does not count */
  { await page.waitForTimeout(1500); const n = await page.evaluate(() => ({ b: [...document.querySelectorAll('#decoTabs b')].map(e => e.textContent), can: document.querySelectorAll('#decoList .item.buy[data-up]').length })); ok(n.b[0] === (n.can ? String(n.can) : '') && !n.b[2] && !n.b[3] && !n.b[4], name + ': the number on Build is not what you can buy (' + JSON.stringify(n) + ')'); }
  await page.waitForFunction(id => !!document.querySelector('#decoList button.item[data-up="' + id + '"]'), cheap, { timeout: 5000 }).catch(() => {});
  const rows = await page.evaluate(id => { const r = [...document.querySelectorAll('#decoList button.item[data-up], #decoList button.item[data-expand]')]; const b = document.querySelector('#decoList button.item[data-up="' + id + '"]');
    return { n: r.length, h: Math.min(...r.map(e => e.getBoundingClientRect().height)), tabs: [...document.querySelectorAll('#decoTabs button')].map(e => e.querySelector('span').textContent), cls: b ? b.className : '', price: b ? b.querySelector('.price').textContent : '' }; }, cheap);
  ok(rows.n >= 8 && rows.h >= 44 && rows.tabs.join() === 'Build,Levels,Furnish,Staff,Menu', name + ': the shop does not open on its Build list with five tabs (' + JSON.stringify(rows) + ')');
  ok(rows.cls.includes(canBuy ? 'buy' : 'cant') && rows.price === '$' + await page.evaluate(id => window.__bar.ctx().cfg.economy.upgrades[id].cost, cheap), name + ': the cheapest upgrade is not listed with its price and whether you can pay (' + JSON.stringify(rows) + ')');
  await tap('#decoList button.item[data-up="' + cheap + '"]', () => document.getElementById('padCard').classList.contains('on'));
  const padUp = (id) => { const c = document.getElementById('padCard'); return c.classList.contains('on') && c.dataset.pad === id && !document.body.classList.contains('decorating'); };
  await page.waitForFunction(padUp, cheap, { timeout: 4000 }).catch(() => {});
  ok(await page.evaluate(padUp, cheap), name + ': picking an upgrade in the shop did not open its card over the room');
  await page.waitForTimeout(900);
  const spotAt = await page.evaluate(id => { const e = document.querySelector(".spotTag"), r = e.getBoundingClientRect(), c = document.getElementById('padCard').getBoundingClientRect(), u = window.__bar.ctx().cfg.economy.upgrades[id];
    return { shown: getComputedStyle(e).display !== 'none', says: e.textContent === u.name + ' goes here', clear: r.bottom <= c.top + 4 || r.right <= c.left + 4 || r.left >= c.right - 4, on: r.left >= 0 && r.right <= innerWidth && r.top >= 0, back: document.getElementById('padBack').getBoundingClientRect().height }; }, cheap);
  ok(spotAt.shown && spotAt.says && spotAt.clear && spotAt.on && spotAt.back >= 44, name + ": the room does not show where the upgrade goes, clear of its card (" + JSON.stringify(spotAt) + ')');
  if (canBuy) {
    await tap('#buyBtn', (id) => !!window.__bar.state().built[id], cheap);
    await page.waitForFunction(id => !!window.__bar.state().built[id], cheap, { timeout: 5000 }).catch(() => {});
    ok(await page.evaluate(id => !!window.__bar.state().built[id], cheap), name + ': buying ' + cheap + ' did not build it');
    await page.waitForFunction(() => !document.getElementById('padCard').classList.contains('on'), null, { timeout: 4000 }).catch(() => {});
    ok(await page.evaluate(() => !document.getElementById('padCard').classList.contains('on')), name + ': the card stayed up after the upgrade was built');
  } else {
    notes.push(name + ': not enough cash after night 1 to buy ' + cheap);
    ok(await page.evaluate(() => document.getElementById('buyBtn').disabled && /^Need \$/.test(document.getElementById('buyBtn').textContent)), name + ': a card you cannot pay for does not say what it needs');
    await tap('#padBack', () => document.body.classList.contains('decorating'));
    await tap('#decoClose', () => !document.body.classList.contains('decorating'));
  }
  /* a level: its row in the Levels tab opens its card and lights the piece, buying it levels the piece, the room plays
     the moment, and the card comes back for the next level */
  await page.evaluate(() => { window.__bar.state().bank += 1000; });
  await tap('#decoTabs button[data-top="build"]', () => document.body.classList.contains('decorating'));
  await tap('#decoTabs button[data-top="levels"]', () => !!document.querySelector('#decoList button.item[data-lv="stools"]'));
  ok(await page.evaluate(() => document.querySelectorAll('#decoList button.item[data-lv]').length >= 8 && /Stools · Level 1/.test(document.querySelector('#decoList button.item[data-lv="stools"]').textContent) && document.querySelectorAll('#decoList button.item[data-lv="stools"] .pips s').length === 10), name + ': the Levels tab does not list the pieces with their level');
  await tap('#decoList button.item[data-lv="stools"]', () => document.getElementById('padCard').dataset.pad === 'lv:stools');
  await page.waitForFunction(() => { const c = document.getElementById('padCard'); return c.classList.contains('on') && c.dataset.pad === 'lv:stools'; }, null, { timeout: 4000 }).catch(() => {});
  ok(await page.evaluate(() => document.getElementById('padCard').dataset.pad === 'lv:stools' && /Level 1/.test(document.getElementById('padMore').textContent) && /Level 2/.test(document.getElementById('padMore').textContent)), name + ': the level card does not show now and next');
  ok(await page.evaluate(() => { const e = document.querySelector('.bub.lv[aria-label^="Stools"]'); return !!e && e.style.display !== 'none' && [...document.querySelectorAll('.bub.lv')].filter(x => x.style.display !== 'none').length === 1; }), name + ': the picked piece does not wear its star, or others do');
  await page.evaluate(() => document.getElementById('buyBtn').click());
  await page.waitForFunction(() => (window.__bar.state().layout.lv || {}).stools === 2, null, { timeout: 5000 }).catch(() => {});
  ok(await page.evaluate(() => (window.__bar.state().layout.lv || {}).stools === 2), name + ': buying a level did not level the stools');
  ok(await page.evaluate(() => !document.getElementById('padCard').classList.contains('on')), name + ': the level card stayed in the way of the upgrade');
  /* the card comes back once the moment has been drawn: 40 frames and 1.8 seconds, whichever is later (`lvFrames` in main.js).
     So this counts frames as the page does, and not seconds: a slow runner draws two or three a second, and 40 of them did
     not fit in the 14 seconds this used to give it (CI, 2026-12-22, on main as well). 120 frames and 6 seconds is a card that is lost. */
  const cardBack = await page.evaluate(() => new Promise(done => { const t0 = performance.now(); let n = 0;
    const look = () => { const up = document.getElementById('padCard').classList.contains('on') && /Level 3/.test(document.getElementById('padMore').textContent); if (up || (++n >= 120 && performance.now() - t0 > 6000)) done({ up, frames: n, s: +((performance.now() - t0) / 1000).toFixed(1) }); else requestAnimationFrame(look); }; look(); }));
  ok(await page.evaluate(() => /level 2/.test(document.querySelector('.bub.lv[aria-label^="Stools"]').getAttribute('aria-label')) && window.__bar.info().calls > 20 && window.__bar.info().calls < 150), name + ': the room is not whole after the upgrade moment');
  ok(cardBack.up, name + ': the level card did not come back for the next level (' + cardBack.frames + ' frames, ' + cardBack.s + ' seconds)');
  /* Back to shop lands on the tab the pick came from */
  await tap('#padBack', () => document.body.classList.contains('decorating'));
  ok(await page.evaluate(() => document.querySelector('#decoTabs button.on').dataset.top === 'levels' && /Stools · Level 2/.test(document.getElementById('decoList').textContent)), name + ': Back to shop did not return to the Levels tab');
  await tap('#decoClose', () => !document.body.classList.contains('decorating'));
  /* the next step is a button after hours: it opens the shop where that step is bought */
  ok(await page.evaluate(() => { const g = document.getElementById('goalText'); return g.classList.contains('go') && g.getBoundingClientRect().height >= 44; }), name + ': the next step is not a button after hours');
  const says = await page.evaluate(() => document.getElementById('goalText').textContent), names = (/(?:It's in|They're in|Go to) (\w+)\.$/.exec(says) || [])[1]; ok(!/Upgrade your bar/i.test(says), name + ': the next step still names the old button (' + says + ')'); ok(!names || await page.evaluate(() => !!document.querySelector('#goalText small')), name + ': where the next step is bought is not on its own line (' + says + ')');
  await tap('#goalText', () => document.body.classList.contains('decorating'));
  ok(await page.evaluate((n) => { const b = document.querySelector('#decoTabs .on'), r = document.querySelector('#decoList .hit'), l = document.getElementById('decoList').getBoundingClientRect(), q = r && r.getBoundingClientRect(); return !!b && (!n || b.children[1].textContent === n && !!r && q.top >= l.top - 1 && q.bottom <= l.bottom + 1); }, names), name + ': the next step did not open the tab it names, at its row (' + says + ')');
  await tap('#decoClose', () => !document.body.classList.contains('decorating'));
  /* decorate: a new floor, and a four-top placed with the ghost */
  await page.evaluate(() => { const S = window.__bar.state(); S.bank += 2000; });
  await tap('#decoTabs button[data-top="build"]', () => document.body.classList.contains('decorating'));
  await page.waitForTimeout(450);
  /* the vibe meter sits under the shop's lists (not levels, staff or events) */
  ok(await page.evaluate(() => /feels like a dive/.test(document.getElementById('decoVibe').textContent)), name + ': the vibe meter does not say the bar feels like a dive');
  /* EVERY ROW HAS ITS PICTURE. Each page of each tab is opened and its pictures waited for. Then what is on them is read: a
     thing to buy, wear, hang or pour shows itself, whole, and never a blank, a black shape or a plain colour. */
  const shopPages = await page.evaluate(() => [...document.querySelectorAll('#decoTabs button')].map(b => b.dataset.top)), seenRows = {};
  for (const top of shopPages) {
    await openTab(top);
    const pages = await page.evaluate(() => { const l = [...document.querySelectorAll('#decoSub button')].map(b => b.dataset.tab); return l.length ? l : ['']; });
    for (const sub of pages) {
      if (sub) await page.evaluate(t => document.querySelector('#decoSub button[data-tab="' + t + '"]').click(), sub);
      /* the Look page has the wardrobe on it: every rack of it is walked */
      if (sub === 'look') await page.waitForFunction(() => document.querySelector('#decoList .wBox [data-wear]'), null, { timeout: 240000, polling: 100 }).catch(() => {});
      for (const rack of sub === 'look' ? await page.evaluate(() => [...document.querySelectorAll('#decoList [data-rack]')].map(b => b.dataset.rack)) : ['']) {
      if (rack) { await page.evaluate(r => document.querySelector('#decoList [data-rack="' + r + '"]').click(), rack); ok(await rackUp(rack), name + ': the wardrobe never put up its ' + rack); }
      await page.waitForFunction(() => [...document.querySelectorAll('#decoList img[data-snap]')].every(im => im.classList.contains('on') && im.complete && im.naturalWidth), null, { timeout: 240000, polling: 200 }).catch(() => {});
      await words('in the shop, ' + top + (sub ? ' ' + sub : ''));
      const rows = (await page.evaluate(async () => {
        const N = 48, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }), out = [];
        const drawn = async (el) => { if (el.tagName === 'IMG') return el; const im = new Image(), k = el.cloneNode(true); k.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); k.setAttribute('width', N); k.setAttribute('height', N); im.src = 'data:image/svg+xml,' + encodeURIComponent(k.outerHTML); await im.decode(); return im; };
        for (const el of document.querySelectorAll('#decoList .item, #decoList .staff.on, #decoList .youCard')) {
          const kind = ['up', 'lv', 'expand', 'item', 'style', 'wear', 'glass'].find(k => el.dataset[k] != null) || (el.dataset.none || el.tagName === 'BUTTON' ? '' : 'face');
          if (!kind) continue;
          const name = (el.querySelector('b') || el).textContent, key = el.dataset[kind] || '', chip = el.querySelector('.sw'), pic = el.querySelector('img[data-snap], .ic svg');
          /* a colour to wear is a chip of that colour, and nothing else is */
          if (chip) { out.push([kind, name, /^(skin|hairColor|eyes):/.test(key) && getComputedStyle(chip).backgroundColor !== 'rgba(0, 0, 0, 0)' ? '' : 'only a colour']); continue; }
          if (!pic || (pic.tagName === 'IMG' && !pic.naturalWidth)) { out.push([kind, name, 'no picture']); continue; }
          let bad = '';
          try {
            g.clearRect(0, 0, N, N); g.drawImage(await drawn(pic), 0, 0, N, N);
            const d = g.getImageData(0, 0, N, N).data, lo = [255, 255, 255], hi = [0, 0, 0]; let n = 0, edge = 0;
            for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 64) continue; n++; const x = i / 4 % N, y = Math.floor(i / 4 / N); if (!x || !y || x === N - 1 || y === N - 1) edge++; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], d[i + k]); hi[k] = Math.max(hi[k], d[i + k]); } }
            if (n < N * N * 0.015) bad = 'blank (' + n + ' pixels)';
            else if (Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) < 16) bad = 'all one colour';
            else if (/^([iulx]:|s:(bartop|stools|lamps))/.test(pic.dataset.snap || '') && (edge || getComputedStyle(pic).objectFit !== 'contain')) bad = 'cut off at the edge';
          } catch (e) { bad = 'unreadable'; }
          out.push([kind, name, bad]);
        }
        return out;
      })).filter(r => !rack || r[0] === 'wear' || rack === 'hair');
      for (const [kind] of rows) seenRows[kind] = (seenRows[kind] || 0) + 1;
      const bad = rows.filter(r => r[2]);
      ok(!bad.length, name + ': the shop, ' + top + (sub ? ' ' + sub : '') + ': ' + bad.map(r => r[1] + ' (' + r[2] + ')').join(', '));
      }
    }
  }
  ok(!await page.evaluate(() => window.__gap), name + ': a rack of clothes came up in the shop before its pictures');
  /* BOUGHT, WORN, AND FREE FROM THEN ON. The words change where they stand: the pictures stay the same ones */
  {
    await openTab('furnish'); await page.evaluate(() => document.querySelector('#decoSub button[data-tab="look"]').click()); await page.evaluate(() => document.querySelector('#decoList [data-rack="hair"]').click()); await rackUp('hair');
    const worn = (id) => page.waitForFunction((id) => { const b = document.querySelector('#decoList [data-wear="hair:' + id + '"]'); return window.__bar.state().layout.me.hair === id && !!b && /Wearing it/.test(b.textContent); }, id, { timeout: 20000 }).then(() => true, () => false), cash = () => page.evaluate(() => window.__bar.summary().cash);
    const tapIt = (id) => page.evaluate((id) => document.querySelector('#decoList [data-wear="hair:' + id + '"]').click(), id), was = await cash(); await page.evaluate(() => { window.__same = document.querySelector('#decoList [data-wear="hair:quiff"] img'); });
    await tapIt('quiff'); ok(await worn('quiff') && was - await cash() === CONFIG.wardrobe.hair.quiff.cost, name + ': a haircut was not bought and worn');
    await tapIt('short'); ok(await worn('short'), name + ': the old haircut did not go back on'); await tapIt('quiff'); ok(await worn('quiff') && was - await cash() === CONFIG.wardrobe.hair.quiff.cost, name + ': a haircut was paid for twice');
    ok(await page.evaluate(() => window.__same === document.querySelector('#decoList [data-wear="hair:quiff"] img') && window.__same.naturalWidth > 0), name + ': putting something on drew its picture again');
  }
  const wantRows = { item: Object.values(CONFIG.items).filter(d => !d.given).length, lv: 8, style: Object.values(CONFIG.styles).reduce((n, o) => n + Object.keys(o).length, 0), wear: CONFIG.wardrobe.order.reduce((n, k) => n + Object.values(CONFIG.wardrobe[k]).filter(w => !w.gift).length, 0), expand: Object.keys(CONFIG.expand).length, up: 5, glass: 2, face: 1 };
  ok(Object.keys(wantRows).every(k => (seenRows[k] || 0) >= wantRows[k]), name + ': the shop walk missed rows (' + JSON.stringify(seenRows) + ' of ' + JSON.stringify(wantRows) + ')');
  /* A PICTURE THAT IS STILL BEING MADE leaves its place as it will be, and comes up softly: never a box that grows or a thing that blinks on. Read on the
     Levels, Walls and Look pages with the pictures held back, and again with them in */
  for (const [top, sub] of [['levels', null], ['furnish', 'wall'], ['furnish', 'look']]) {
    await openTab(top); await page.evaluate(([, sub]) => { if (sub) document.querySelector('#decoSub button[data-tab="' + sub + '"]').click(); }, [top, sub]); await page.waitForTimeout(500);
    const r = await page.evaluate(() => { const L = [...document.querySelectorAll('#decoList img[data-snap]')], box = () => L.map(i => { const q = i.getBoundingClientRect(), p = i.parentElement.getBoundingClientRect(); return [q.width, q.height, p.width, p.height].map(Math.round).join(); }), bare = [];
      const had = L.map(i => [i.getAttribute('src'), i.classList.contains('on')]), A = box(); for (const i of L) { i.removeAttribute('src'); i.classList.remove('on'); i.style.transition = 'none'; } const B = box(); for (const i of L) if (+getComputedStyle(i).opacity !== 0) bare.push(i.dataset.snap); for (const i of L) i.style.transition = ''; const soft = L.every(i => parseFloat(getComputedStyle(i).transitionDuration) > 0);
      L.forEach((i, k) => { if (had[k][0]) i.src = had[k][0]; if (had[k][1]) i.classList.add('on'); }); return { n: L.length, moved: A.filter((x, k) => x !== B[k]).length, bare: bare.length, soft }; });
    ok(r.n > 0 && !r.moved && !r.bare && r.soft, name + ': pictures on ' + (sub || top) + ' jump or blink as they come (' + JSON.stringify(r) + ')');
  }
  /* A PIECE'S OWN PAGE: every finish is a picture of the piece in it, and no two are the same */
  {
    await page.evaluate(() => { const S = window.__bar.state(); S.bank += 9000; S.chapter = 5; S.flags.dog = 1; });
    let n = 0; const odd = [];
    for (const id in CONFIG.items) {
      const d = CONFIG.items[id]; if (!d.styles) continue; if (d.given) { ok(!await page.evaluate((id) => !!document.querySelector('#decoList [data-item="' + id + '"]'), id), name + ': ' + id + ' is given, and the shop sells it'); continue; }
      await openTab('furnish'); await page.evaluate(([t]) => document.querySelector('#decoSub button[data-tab="' + t + '"]').click(), [d.spot === 'back' ? 'back' : d.cat === 'seat' ? 'seats' : d.cat === 'wall' ? 'wall' : 'floor']);
      await page.evaluate((id) => document.querySelector('#decoList [data-item="' + id + '"]').click(), id);
      await page.waitForFunction((k) => { const l = [...document.querySelectorAll('#decoList .fins img')]; return l.length === k && l.every(im => im.classList.contains('on') && im.naturalWidth); }, Object.keys(d.styles).length, { timeout: 120000, polling: 100 }).catch(() => {});
      const src = await page.evaluate(() => [...document.querySelectorAll('#decoList .fins img')].map(im => im.src)); n += src.length;
      if (src.length !== Object.keys(d.styles).length || new Set(src).size !== src.length || src.some(u => u.length < 4000)) odd.push(id + ' ' + src.length + '/' + new Set(src).size);
      ok(await page.evaluate(() => [...document.querySelectorAll('#decoList .item')].every(b => { const q = b.getBoundingClientRect(); return !q.width || q.height >= 44; })), name + ': a button on the page of ' + id + ' is too small to tap');
    }
    ok(!odd.length, name + ': finishes with no picture of their own: ' + odd.join(', ')); notes.push(name + ': ' + n + ' finishes, each with its picture');
    /* bought, put in the corner, and changed for nothing */
    await page.evaluate(() => document.querySelector('#decoSub button[data-tab="back"]').click()); await page.evaluate(() => document.querySelector('#decoList [data-item="piano"]').click());
    await page.evaluate(() => document.querySelector('#decoList [data-fin="teal"]').click()); await page.waitForTimeout(200); await page.evaluate(() => document.querySelector('#decoList [data-act="place"]').click()); await page.waitForTimeout(900);
    const slot = await page.evaluate(() => { const b = document.querySelector('.slot[data-spot="corner"]'), q = b && b.getBoundingClientRect(); return q ? [q.width, q.height] : null; }); ok(slot && slot[0] >= 44 && slot[1] >= 44, name + ': no corner to tap for the piano (' + slot + ')');
    await page.evaluate(() => document.querySelector('.slot[data-spot="corner"]').click());
    const has = (f) => page.waitForFunction((f) => window.__bar.state().layout.items.some(o => o.id === 'piano' && o.spot === 'corner' && o.fin === f), f, { timeout: 8000 }).then(() => true, () => false);
    ok(await has('teal'), name + ': the piano did not go in the corner'); await page.waitForTimeout(500);
    const cash = await page.evaluate(() => window.__bar.summary().cash); await page.evaluate(() => document.querySelector('#decoList [data-item="piano"]').click()); await page.evaluate(() => document.querySelector('#decoList [data-fin="ebony"]').click());
    ok(await has('ebony') && await page.evaluate(() => window.__bar.summary().cash) === cash, name + ': changing the finish did not work, or cost money');
    await page.evaluate(() => { const S = window.__bar.state(); S.bank -= 9000; S.chapter = 1; });
  }
  notes.push(name + ': the shop, ' + Object.values(seenRows).reduce((a, b) => a + b, 0) + ' rows with a picture each');
  await openTab('build');
  /* the week: the Events tab books tomorrow (a Tuesday after night 1, trivia not open yet) */
  await tap('#decoTabs button[data-top="menu"]', () => !!document.querySelector('#decoSub button[data-tab="events"]'));
  await tap('#decoSub button[data-tab="events"]', () => !!document.querySelector('#decoList button.item[data-book]'));
  await page.waitForTimeout(250);
  ok(await page.evaluate(() => /Tomorrow is Tuesday/.test(document.getElementById('decoList').textContent) && !!document.querySelector('button.item[data-book="trivia"].locked')), name + ': the Events tab did not show tomorrow, or trivia opened too early');
  ok(await page.evaluate(() => { const c = window.__bar.ctx().cfg; return document.getElementById('decoList').textContent.includes('Rent is $' + c.rent.base + ', every ' + c.week.days[c.rent.day]); }), name + ': the Events tab does not say what the rent is and when');
  ok(await page.evaluate(() => /Big Game Sunday/.test(document.getElementById('decoList').textContent) && /3 TVs \(you have 0\)/.test(document.getElementById('decoList').textContent)), name + ': the big nights list does not show what the Big Game needs');
  /* the menu: every line, what each pours, and a drink that is not open yet says what it needs */
  /* staff (the owner, 2026-12-10: the hiring agent): an ad for a barback is paid for tonight, and nothing opens. The
     Staff tab says the ad is out and that the agent brings the list tomorrow. */
  await tap('#decoTabs button[data-top="staff"]', () => !!document.querySelector('#decoList button.item[data-find="barback"]'));
  await tap('button.item[data-find="barback"]', () => !!document.querySelector('button.item[data-ad="barback:paper"]'));
  await tap('button.item[data-ad="barback:paper"]', () => !!window.__bar.state().adOut);
  await page.waitForFunction(() => /Ad posted/.test(document.getElementById('decoList').textContent), null, { timeout: 5000 }).catch(() => {});
  const posted = await page.evaluate(() => ({ out: !!window.__bar.state().adOut, list: !!window.__bar.state().applicants, open: !!document.querySelector('#hire.on'), says: /Ad posted/.test(document.getElementById('decoList').textContent) && /agent brings the list tomorrow/.test(document.getElementById('decoList').textContent), again: !!document.querySelector('#decoList button.item[data-find="barback"]') }));
  ok(posted.out && !posted.list && !posted.open && posted.says && !posted.again, name + ': posting an ad did not wait for the agent (' + JSON.stringify(posted) + ')');
  ok(await page.evaluate(() => !!document.querySelector('#decoList button.item[data-glass="pint"]')), name + ': the Staff tab does not sell pints');
  await tap('#decoTabs button[data-top="menu"]', () => !!document.querySelector('#decoSub button[data-tab="menu"]'));
  /* THE MENU IS A THING FROM THE PUB (the owner, 2026-12-25: "a legit interactive stylized menu"): a dive's is a chalkboard. What each line pours is on it at the
     price the game will charge, what is still to come is faint, and one line opens on the board itself with a price to nudge, the star, a name and what else could go on */
  await tap('#decoSub button[data-tab="menu"]', () => !!document.querySelector('#decoList .mnu .mL'));
  const row = (d) => page.evaluate((d) => { const r = document.querySelector('.mIt[data-d="' + d + '"]'); return r ? { t: r.querySelector('.mL').textContent.replace(/\s+/g, ' '), cls: r.className, open: !!r.querySelector('.mD'), all: r.textContent } : null; }, d);
  const said = (d, re) => page.waitForFunction(([d, re]) => { const r = document.querySelector('.mIt[data-d="' + d + '"]'); return !!r && new RegExp(re).test(r.textContent); }, [d, re], { timeout: 8000 }).then(() => true, () => false);
  const board = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__bar.state().layout.board)));
  const thin = async (where) => { const l = await page.evaluate(() => [...document.querySelectorAll('.mnu button, .mnu input')].filter(b => b.offsetWidth && (b.offsetHeight < 44 || b.offsetWidth < 44)).map(b => (b.textContent || b.id).slice(0, 30) + ' ' + b.offsetWidth + 'x' + b.offsetHeight)); ok(!l.length, name + ': too small to tap on the menu ' + where + ': ' + l.join(', ')); };
  { const r = await page.evaluate(() => ({ chalk: document.querySelector('.mnu').classList.contains('mck'), head: document.querySelector('.mHead').textContent, foot: document.querySelector('.mFoot').textContent, wide: document.querySelector('.mnu').scrollWidth - document.querySelector('.mnu').clientWidth, soon: document.querySelectorAll('.mSec.soon').length })), lager = await row('lager'), pils = await row('pils');
    ok(r.chalk && r.head.includes(await page.evaluate(() => window.__bar.state().layout.name)) && /feels like a dive/.test(r.foot) && r.soon > 0, name + ': the menu of a dive is not its chalkboard (' + JSON.stringify(r) + ')'); ok(r.wide <= 1, name + ': the menu is wider than its sheet by ' + r.wide);
    ok(lager && /Lager/.test(lager.t) && lager.t.includes('$' + CONFIG.drinks.lager.price) && /Tap 1/.test(lager.t), name + ': the menu does not say what tap 1 pours, and for how much (' + JSON.stringify(lager) + ')');
    ok(pils && /mlk/.test(pils.cls) && /Needs the TV/.test(pils.t), name + ': a beer that is still to come does not say what it needs (' + JSON.stringify(pils) + ')'); }
  await thin('closed');
  await tap('.mL[data-open="lager"]', () => !!document.querySelector('.mIt[data-d="lager"] .mD')); await thin('with a drink open'); await words('on the menu, a drink open');
  ok(/about right/.test((await row('lager')).all), name + ': the guests have nothing to say about the listed price');
  await tap('.mnu [data-by="1"]', () => window.__bar.state().layout.board.marks.lager === 1);
  ok((await board()).marks.lager === 1 && await said('lager', '\\$' + (CONFIG.drinks.lager.price + 1) + '[\\s\\S]*Listed at \\$' + CONFIG.drinks.lager.price), name + ': a dollar more did not take, or the menu does not say it');
  await tap('.mnu [data-by="1"]', () => window.__bar.state().layout.board.marks.lager === 2); ok(await said('lager', 'steep'), name + ': nobody minds a dear lager');
  await tap('.mnu [data-star]', () => window.__bar.state().layout.board.star === 'lager'); await page.waitForFunction(() => /Lager/.test(document.querySelector('.mSpec').textContent), null, { timeout: 5000 }).catch(() => {});
  ok((await board()).star === 'lager' && await page.evaluate(() => /Lager \$7/.test(document.querySelector('.mSpec').textContent)), name + ': the special is not on the menu');
  /* the house drink: a name we will not put up is refused where it is typed, a good one is what the drink is called everywhere */
  await tap('.mnu [data-sub="name"]', () => !!document.getElementById('houseName')); await page.fill('#houseName', 'Sh1t Beer'); await tap('.mnu [data-name]', () => !document.querySelector('.mName .no').hidden); ok(!(await board()).own && await page.evaluate(() => !document.querySelector('.mName .no').hidden), name + ': a foul name went on the menu, or nobody said why not');
  await page.fill('#houseName', 'Corner Gold'); await tap('.mnu [data-name]', () => !!window.__bar.state().layout.board.own); ok(await said('lager', 'Corner Gold[\\s\\S]*our Lager') && await page.evaluate(() => window.__bar.ctx().cfg.drinks.lager.name === 'Corner Gold'), name + ': the house drink does not go by its name');
  /* off, and something else on in its place. The special goes with it */
  await tap('.mnu [data-sub="off"]', () => !!document.querySelector('.mPick [data-put="tap0:dark"]')); await tap('.mPick [data-put="tap0:dark"]', () => (window.__bar.state().layout.menu || {}).tap0 === 'dark'); ok(await said('dark', 'Tap 1') && (await board()).star === null, name + ': the dark beer did not go on tap 1');
  await page.waitForTimeout(500); await page.evaluate(() => { const b = document.querySelector('.mL[data-open="lager"]'); if (b) b.click(); }); await page.evaluate(() => { const b = document.querySelector('[data-put="tap0:lager"]'); if (b) b.click(); }); ok(await said('lager', 'Tap 1'), name + ': the lager did not go back on');
  /* the special and the happy hour keep clear of their own edges, side by side or stacked: a sideways phone at its narrowest, wider, and as it is */
  for (const size of vp.hasTouch ? [{ width: 667, height: 375 }, { width: 844, height: 390 }, { width: 360, height: 640 }, vp.viewport] : [vp.viewport]) {
    await page.setViewportSize(size); await page.waitForTimeout(500);
    const l = await page.evaluate(() => [...document.querySelectorAll('.mPins > button')].map(e => { const r = e.getBoundingClientRect(), I = [...e.querySelectorAll('.sm svg, .big svg')].map(q => q.getBoundingClientRect()); return [e.className, I.length, Math.round(Math.min(...I.map(i => Math.min(i.left - r.left, r.right - i.right)))), Math.round(Math.min(...I.map(i => Math.min(i.top - r.top, r.bottom - i.bottom))))]; }));
    ok(l.length >= 2 && l.every(q => q[1] && q[2] >= (/mHappy/.test(q[0]) ? 14 : 9) && q[3] >= 9), name + ': the words of a pin on the menu touch its edge at ' + size.width + ' wide (' + JSON.stringify(l) + ')');
  }
  await tap('.mnu .mHappy', () => window.__bar.state().promo.happy === 1); await page.waitForTimeout(250); ok(await page.evaluate(() => document.querySelector('.mHappy').getAttribute('aria-pressed') === 'true'), name + ': happy hour is not on'); await tap('.mnu .mHappy', () => !window.__bar.state().promo.happy);
  await page.waitForTimeout(250); await tap('.mnu [data-all="beer"]', () => !!document.querySelector('[data-level="beer:fair"]')); await thin('with all the prices of a section'); await tap('[data-level="beer:fair"]', () => !Object.keys(window.__bar.state().layout.board.marks).length); ok(!Object.keys((await board()).marks).length, name + ': all beers did not go back to the listed price');
  /* the pub reads as something else: a printed card in leather the next time it is opened, with one line to say why */
  await page.evaluate(() => { const S = window.__bar.state(); window.__was = S.built; S.built = { ...S.built, wine: 1, boards: 1 }; S.layout.menu = { ...(S.layout.menu || {}), wine0: 'cab', wine1: 'pinot' }; document.getElementById('decoClose').click(); }); await page.waitForTimeout(400);
  await openTab('menu'); await page.evaluate(() => document.querySelector('#decoSub button[data-tab="menu"]').click()); await page.waitForTimeout(700);
  { const r = await page.evaluate(() => ({ card: document.querySelector('.mnu').classList.contains('mcd'), why: (document.querySelector('.mWhy') || {}).textContent, wide: document.querySelector('.mnu').scrollWidth - document.querySelector('.mnu').clientWidth })); ok(r.card && /feels like a wine bar now/.test(r.why || '') && r.wide <= 1, name + ': a wine bar did not get its card (' + JSON.stringify(r) + ')'); }
  await tap('.mL[data-open="amber"]', () => !!document.querySelector('.mIt[data-d="amber"] .mD')); await thin('on the card'); await words('on the card, a drink open');
  await page.evaluate(() => { const S = window.__bar.state(); S.built = window.__was; delete S.layout.menu.wine0; delete S.layout.menu.wine1; window.__bar.state().layout.board.own = null; document.getElementById('decoClose').click(); }); await page.waitForTimeout(400); await openTab('menu');
  await tap('#decoTabs button[data-top="furnish"]', () => !!document.querySelector('#decoSub button[data-tab="look"]'));
  ok(await page.evaluate(() => [...document.querySelectorAll('#decoSub button')].every(b => b.getBoundingClientRect().height >= 44)), name + ': the pages under a tab are too small to tap');
  await tap('#decoSub button[data-tab="look"]', () => !!document.querySelector('button.item[data-style="floor:tile"]'));
  await tap('button.item[data-style="floor:tile"]', () => window.__bar.state().layout.styles.floor === 'tile');
  await page.waitForFunction(() => window.__bar.state().layout.styles.floor === 'tile', null, { timeout: 5000 }).catch(() => {});
  ok(await page.evaluate(() => window.__bar.state().layout.styles.floor === 'tile'), name + ': buying a floor did not change the floor');
  await tap('#decoSub button[data-tab="seats"]', () => !!document.querySelector('button.item[data-item="table4"]'));
  await tap('button.item[data-item="table4"]', () => { const m = window.__bar.deco().mode; return !!m && m.kind === 'place' && m.id === 'table4'; });
  ok(await page.evaluate(() => { const m = window.__bar.deco().mode; return !!m && m.kind === 'place'; }), name + ': picking a four-top did not start placing it');
  /* a free spot on the floor that is on screen and clear of the placing bar at the bottom */
  const spot2 = await page.evaluate(() => { const bar = document.getElementById('placeBar').getBoundingClientRect(); for (const y of [5.5, 7.5, 9.5, 4.5]) { const p = window.__bar.project(6.5, y, 0), h = document.elementFromPoint(p.x, p.y); if (p.y < bar.top - 30 && p.y > 90 && h && h.id === 'view') return p; } return window.__bar.project(6.5, 7.5, 0); });
  if (vp.hasTouch) await page.touchscreen.tap(spot2.x, spot2.y); else await page.mouse.click(spot2.x, spot2.y);
  await page.waitForTimeout(200);
  await page.waitForTimeout(300);
  await tap('#placeOk', () => window.__bar.state().layout.items.some(o => o.id === 'table4'));
  await page.waitForFunction(() => window.__bar.state().layout.items.some(o => o.id === 'table4'), null, { timeout: 5000 }).catch(() => {});
  ok(await page.evaluate(() => window.__bar.state().layout.items.some(o => o.id === 'table4')), name + ': placing the four-top did not put it in the bar');
  await page.waitForTimeout(500);
  await tap('#decoClose', () => !document.body.classList.contains('decorating'));
  await page.waitForFunction(() => !document.body.classList.contains('decorating'), null, { timeout: 5000 }).catch(() => {});
  await tap('#endNight', () => window.__bar.state().no === 2);
  await page.waitForFunction(() => window.__bar.state().no === 2, null, { timeout: 8000 }).catch(() => {});
  ok(await page.evaluate(() => document.getElementById('nightLabel').textContent).then(t => /^Night 2 · Tue/.test(t)), name + ': opening tomorrow did not start night 2');
  await noTabs('while the hiring agent is on her way in');
  ok(await page.evaluate(() => { const S = window.__bar.state(); return S.phase === 'open' && S.tick < 1200 && !S.served; }), name + ': night 2 did not start at the beginning: last night was played into it');

  /* a refresh keeps the bar */
  await page.reload({ waitUntil: 'load' });
  /* back on the home, and a pub with a night behind it says Continue */
  await page.waitForFunction(() => window.__bar && window.__bar.home(), null, { timeout: 30000 }).catch(() => {});
  ok(await page.evaluate(() => /^Continue/.test(document.getElementById('hPlay').textContent)), name + ': a pub on night 2 does not say Continue on the home');
  await page.click('#hPlay');
  await page.waitForFunction(() => window.__bar && window.__bar.state().tick > 3, null, { timeout: 30000 });
  ok(await page.evaluate(() => window.__bar.movie()) === -1, name + ': the opening played again after a refresh');
  /* THE HIRING AGENT (the owner, 2026-12-10): the ad from last night brings her in before you open. She walks to the
     bar and the list opens by itself: one card at a time, a dot for each applicant, their ratings as rows. The sign
     stays shut until the list is closed, by hiring or by declining. */
  await page.waitForFunction(() => document.querySelector('#hire.on') && document.querySelectorAll('#hireCard .apSt').length > 0, null, { timeout: 30000 }).catch(() => {});
  const cands = await page.evaluate(() => ({ n: window.__bar.ctx().cfg.recruit.ads.paper.n, open: !!document.querySelector('#hire.on.agent'), dots: document.querySelectorAll('#hireDots i').length, bars: document.querySelectorAll('#hireCard .apSt').length, fee: !!document.querySelector('#hireBtn'), back: document.getElementById('hireBack').textContent, phase: window.__bar.state().phase }));
  ok(cands.open && cands.dots === cands.n && cands.bars === 2 && cands.fee && cands.back === 'Decline' && cands.phase === 'open', name + ': the agent did not bring the list from the paper ad (' + JSON.stringify(cands) + ')');
  await tap('#hireNext', () => document.querySelector('#hireDots i.on') === document.querySelectorAll('#hireDots i')[1]);
  await tap('#hirePrev', () => document.querySelector('#hireDots i.on') === document.querySelectorAll('#hireDots i')[0]);
  const who = await page.evaluate(() => { const S = window.__bar.state(), c = S.applicants.list[0]; return { name: c.name, can: !document.getElementById('hireBtn').disabled }; });
  if (who.can) {
    await tap('#hireBtn', () => !!window.__bar.state().hires.barback);
    await page.waitForFunction(() => document.getElementById('hireBack').textContent === 'Done' || !document.querySelector('#hire.on'), null, { timeout: 5000 }).catch(() => {});
    const got = await page.evaluate(() => { const S = window.__bar.state(); return { name: S.crew.barback && S.crew.barback.name, floor: S.staff.some(V => V.role === 'barback'), wages: S.wages }; });
    ok(got.name === who.name && got.floor && got.wages > 0, name + ': hiring from the agent did not put them to work tonight (' + JSON.stringify(got) + ')');
  } else console.log('  ' + name + ': not enough cash on night 2 to hire from the agent');
  if (await page.evaluate(() => !!document.querySelector('#hire.on'))) await tap('#hireBack', () => !document.querySelector('#hire.on'));
  await page.waitForFunction(() => !document.querySelector('#hire.on') && !window.__bar.state().applicants, null, { timeout: 5000 }).catch(() => {});
  ok(await page.evaluate(() => !document.querySelector('#hire.on') && !window.__bar.state().applicants && window.__bar.state().phase === 'open'), name + ': closing the list did not send the agent off');
  /* and once she has gone, the shop is open before the pub is */
  ok(await page.waitForFunction(() => document.body.classList.contains('early') && document.querySelectorAll('#decoTabs button').length === 5 && document.getElementById('decoTabs').getClientRects().length && getComputedStyle(document.getElementById('endNight')).display === 'none', null, { timeout: 60000 }).then(() => true, () => false), name + ': the tabs are not there before you open, once the agent has gone');
  const after = await page.evaluate(id => ({ night: window.__bar.state().no, built: !!window.__bar.state().built[id], floor: window.__bar.state().layout.styles.floor, table: window.__bar.state().layout.items.some(o => o.id === 'table4') }), cheap);
  ok(after.floor === 'tile' && after.table, name + ': a refresh lost the decor (' + JSON.stringify(after) + ')');
  ok(after.night === 2, name + ': a refresh lost the bar (night ' + after.night + ')');
  if (canBuy) ok(after.built, name + ': a refresh lost the upgrade');

  /* A PUB FROM A NEWER PAGE: pieces this one has never heard of are skipped, not a crash, and stay in the pub */
  {
    const was = errors.length, odd = [{ uid: 10, id: 'zz-floor', gx: 5, gy: 5, rot: 0, fin: 'zz' }, { uid: 11, id: 'zz-wall', wall: 'b', at: 6.5 }, { uid: 12, id: 'zz-spot', spot: 'zz' }, { uid: 13, id: 'arcade', gx: 7, gy: 8, rot: 0, fin: 'zz' }];
    await page.evaluate((items) => window.__bar.load({ v: 3, seed: 5, night: 3, cash: 100, rep: 4, built: {}, hires: {}, feats: [], promo: {}, layout: { nextUid: 20, items } }), odd);
    await page.waitForTimeout(900);
    const kept = await page.evaluate(() => ({ ids: window.__bar.state().layout.items.map(o => o.id).join(), calls: window.__bar.info().calls }));
    /* and the dartboard every older pub is given (the owner, 2026-12-29) */
    ok(kept.ids === odd.map(o => o.id).join() + ',dart' && kept.calls > 10 && errors.length === was, name + ': a pub with pieces from a newer page did not load whole (' + JSON.stringify(kept) + ' ' + errors.slice(was).join(' ') + ')');
  }

  /* THE ROOM IS THE CONTROL SURFACE: with the clock stopped and everything that can want you wanting you, each thing is lit, named or counted, and a thumb wide. */
  const inTheRoom = async () => {
    await page.evaluate(() => { const S = window.__bar.state(), c = window.__bar.ctx(); window.__bar.scale(0); window.__kept = [S.washer, S.mess.slice(), S.cash.slice(), S.glassAt.map(l => l.slice()), S.arrivals, S.player.x, S.player.y];
      S.washer = { t: 0, ready: true, in: ['pint'] }; const t = c.seats.findIndex(q => q.table === 12); S.mess[t] = 1; S.cash[t] = 14; S.mess[3] = 1; });
    /* the size of what a tap lands on, read off the screen a few pixels at a time: what the room makes of a tap there, or the sign over the thing */
    const size = (id) => page.evaluate(async (id) => { const see = () => window.__bar.things().find(t => t.id === id); const c = window.__bar.ctx(), st = { wash: [1.2, 11.5], t12: [7, 8], s3: [3.4, 7.7] }[id]; window.__bar.look(st[0], st[1]); let a = see(); for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 120)); const b = see(); if (a && b && Math.hypot(b.x - a.x, b.y - a.y) < 0.5) break; a = b; }
      const t = see(), hit = (x, y) => { const e = document.elementFromPoint(x, y), b = e && e.closest('button'); return b ? b.dataset.id === id || b.classList.contains('mess') && Math.hypot(x - t.x, y - t.y) < 90 : !!e && e.id === 'view' && window.__bar.tapAt(x, y) === id; }, row = {}, col = {}; let n = 0;
      for (let y = t.y - 90; y < t.y + 90; y += 3) for (let x = t.x - 90; x < t.x + 90; x += 3) if (hit(x, y)) { row[y] = (row[y] || 0) + 3; col[x] = (col[x] || 0) + 3; n++; }
      const s = document.querySelector('.wl[data-id="' + id + '"]'); return { k: t.k, w: Math.max(0, ...Object.values(row)), h: Math.max(0, ...Object.values(col)), sign: s && s.offsetParent ? s.textContent : '', chip: [...document.querySelectorAll('.bub.mess')].filter(e => e.offsetParent).map(e => e.textContent).join() }; }, id);
    for (const id of ['wash', 't12', 's3']) { const z = await size(id); ok(z.k >= 1 && z.w >= 44 && z.h >= 44, name + ': ' + id + ' wants you and is not lit, or is under 44 px to tap (' + JSON.stringify(z) + ')'); if (id === 'wash') ok(/Clean/.test(z.sign), name + ': a clean rack does not say so over the washer (' + JSON.stringify(z) + ')'); if (id === 't12') ok(/\$14/.test(z.chip), name + ': the cash on a dirty table is not shown (' + JSON.stringify(z) + ')'); }
    /* one draw call for all the light there is */
    const lit = await page.evaluate(async () => { const f = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); await f(); return { calls: window.__bar.info().calls, n: window.__bar.things().filter(t => t.k).length }; });
    ok(lit.n >= 3 && lit.calls < LATE_MAX, name + ': ' + JSON.stringify(lit) + ' with the room lit');
    /* THE ARROW: the next step is off the screen, so a light at the edge points at it, and a tap on it goes there */
    if (vp.hasTouch) {
      await page.evaluate(() => { const S = window.__bar.state(); S.player.dirty = Array(8).fill('pint'); window.__bar.look(2, 3.2); });
      const up = await page.waitForFunction(() => { const w = document.querySelector('.wayto.on'), r = w && w.getBoundingClientRect(), k = r && Math.round(r.x) + ',' + Math.round(r.y), same = k && window.__way === k; window.__way = k; return same && w.dataset.id === 'wash' && [r.x, r.y, r.right, r.bottom, r.width]; }, null, { timeout: 15000, polling: 200 }).then(h => h.jsonValue(), () => null);
      ok(up && up[0] >= 0 && up[1] >= 44 && up[2] <= vp.viewport.width && up[3] <= vp.viewport.height && up[4] >= 44, name + ': no arrow at the edge to a washer off the screen (' + JSON.stringify(up) + ')');
      if (up) { await page.evaluate(() => window.__bar.scale(1)); await tap('.wayto', () => { const P = window.__bar.state().player; return P.task && P.task.k === 'st' && P.task.id === 'wash' || !P.dirty.length; }, undefined, true); }
    } else {
      /* THE KEYS: the washer's number is on its sign, and it walks you there */
      const key = () => (document.querySelector('.wl[data-id="wash"] kbd') || {}).textContent || ''; await page.waitForFunction(key, null, { timeout: 10000, polling: 100 }).catch(() => {});
      const n = await page.evaluate(key), why = n ? '' : await page.evaluate(() => { const S = window.__bar.state(), e = document.querySelector('.wl[data-id="wash"]'); return JSON.stringify({ hover: matchMedia('(hover: hover)').matches, w: innerWidth, sign: e && e.className + ' ' + e.textContent, ready: S.washer.ready, at: S.player.at, phase: S.phase }); });
      ok(/^\d$/.test(n), name + ': the sign over the washer does not show its key (' + n + why + ')'); await page.evaluate(() => window.__bar.scale(1));
      if (n) { await page.keyboard.press('Digit' + n); ok(await page.waitForFunction(() => { const P = window.__bar.state().player; return P.task && P.task.id === 'wash' || !window.__bar.state().washer.ready; }, null, { timeout: 8000, polling: 50 }).then(() => true, () => false), name + ': the key on the washer\'s sign did not walk to it'); }
    }
    /* THE WORDS: up while a pub is new, and only for the asking after that */
    await page.evaluate(() => { const S = window.__bar.state(), [w, m, c, g, a] = window.__kept; S.washer = w; S.mess = m; S.cash = c; S.glassAt = g; S.player.dirty = []; });
    /* asked until it is so, and read then: on a slow machine the next frame can be seconds away */
    const line = async (no) => {
      await page.evaluate((no) => { window.__noWas = window.__bar.state().no; window.__bar.state().no = no; window.__line = () => ({ out: getComputedStyle(document.getElementById('goalText')).visibility === 'visible', q: document.getElementById('askQ').getBoundingClientRect().width }); }, no);
      await page.waitForFunction((no) => { const l = window.__line(); return l.out === no < 5 && (l.q >= 44) === no >= 5; }, no, { timeout: 30000, polling: 100 }).catch(() => {});
      return page.evaluate(() => { const l = window.__line(); window.__bar.state().no = window.__noWas; return l; });
    };
    { const a = await line(4), b = await line(5); ok(a.out && !a.q && !b.out && b.q >= 44, name + ': the goal line is not up to night 4 and quiet from night 5 (' + JSON.stringify([a, b]) + ')'); }
    await page.evaluate(() => { const S = window.__bar.state(); window.__no = S.no; S.no = 9; }); await tap('#askQ', () => getComputedStyle(document.getElementById('goalText')).visibility === 'visible'); await page.evaluate(() => { window.__bar.state().no = window.__no; });
    /* A LONG NIGHT ON A SMALL PHONE: a three digit night and a five figure goal, with next to nothing taken and with a fortune */
    if (vp.hasTouch) {
      const had = await page.evaluate(() => { const S = window.__bar.state(); window.__bar.scale(0); return [S.no, S.goal, S.take]; }); let no = 128;
      for (const [width, height] of [[390, 844], [360, 640], [320, 568]]) for (const [goal, sum] of [[1480, 9], [12400, 9], [12400, 1323100]]) {
        await page.setViewportSize({ width, height });   // each on a night of its own, so the sum is there at once and the bar starts whole
        await page.evaluate(([no, goal, take]) => Object.assign(window.__bar.state(), { no, goal, take }), [++no, goal, sum]);
        await page.waitForFunction(([no, goal, sum]) => document.getElementById('take').textContent === '$' + sum && document.getElementById('goalOf').textContent === '$' + goal && document.getElementById('nightLabel').textContent.includes(no), [no, goal, sum], { timeout: 30000, polling: 100 }).catch(() => {});
        await page.setViewportSize({ width: width + 40, height }); await page.waitForTimeout(400); await page.setViewportSize({ width, height }); await page.waitForTimeout(400);
        const bad = await topBar(sum); ok(!bad.length, name + ': the top bar on night ' + no + ' at ' + width + ' wide, $' + sum + ' of $' + goal + ': ' + bad.join(', '));
      }
      await page.evaluate(([no, goal, take]) => { Object.assign(window.__bar.state(), { no, goal, take }); window.__bar.scale(1); }, had); await page.setViewportSize(vp.viewport); await page.waitForTimeout(500);
    }
    /* THE STATION BUTTONS, for whoever wants them: a switch in the menu, off, that brings the bar back and is remembered */
    await tap('#menuBtn', () => document.getElementById('menu').classList.contains('on')); ok(await page.evaluate(() => document.getElementById('railBtn').getAttribute('aria-pressed') === 'false' && /Station buttons/.test(document.getElementById('railBtn').textContent)), name + ': the menu has no Station buttons switch, or it starts on');
    await tap('#railBtn', () => document.getElementById('railBtn').getAttribute('aria-pressed') === 'true'); await tap('#closeMenu', () => !document.getElementById('menu').classList.contains('on'));
    await page.waitForFunction(() => window.__bar.pov() === 0, null, { timeout: 20000, polling: 100 }).catch(() => {});
    const back = await page.evaluate(async () => { await new Promise(r => setTimeout(r, 500)); const T = [...document.querySelectorAll('.tile')].filter(e => e.style.display !== 'none').map(e => { const r = e.getBoundingClientRect(); return [e.getAttribute('aria-label'), r.width, r.height]; }); return { n: T.length, small: T.filter(t => t[1] < 44 || t[2] < 40), kept: localStorage.getItem('rtb-stations'), me: getComputedStyle(document.getElementById('meBtn')).visibility, goal: getComputedStyle(document.getElementById('goalText')).visibility, rack: document.getElementById('rack').offsetHeight }; });
    ok(back.n >= 7 && !back.small.length && back.kept === '1' && back.me === 'visible' && back.goal === 'visible' && back.rack > 0, name + ': the Station buttons switch did not bring the old bar back (' + JSON.stringify(back) + ')');
    await tap('.tile[aria-label="Water"]', () => { const P = window.__bar.state().player; return P.task && P.task.id === 'sink' || P.tray.some(c => c.d === 'water'); });
    await page.waitForFunction(() => window.__bar.state().player.tray.some(c => c.d === 'water'), null, { timeout: 15000, polling: 100 }).catch(() => {}); await page.evaluate(() => { window.__bar.state().player.tray = []; });
    await tap('#menuBtn', () => document.getElementById('menu').classList.contains('on')); await tap('#railBtn', () => document.getElementById('railBtn').getAttribute('aria-pressed') === 'false'); await tap('#closeMenu', () => !document.getElementById('menu').classList.contains('on'));
    ok(await page.evaluate(() => document.getElementById('rail').getBoundingClientRect().height === 0 && localStorage.getItem('rtb-stations') === '0'), name + ': turning Station buttons off left the bar up');
  };

  /* CHAPTER 2: a bar with the mixers and the kitchen. A mixed drink is two holds of the real button. */
  await page.evaluate(() => window.__bar.load({ v: 3, seed: 5, night: 4, cash: 900, rep: 4.2, built: { tap3: 1, jukebox: 1, tv: 1, mixers: 1, kitchen: 1 }, hires: {}, feats: [], promo: { happy: 1 },
    /* the playoffs need two TVs and sixteen seats */
    layout: { nextUid: 20, items: [{ uid: 10, id: 'tvwall', wall: 'e', at: 4.25 }, { uid: 11, id: 'table4', gx: 5, gy: 3, rot: 0 }, { uid: 12, id: 'table4', gx: 5, gy: 6, rot: 0 }, { uid: 13, id: 'table2', gx: 5, gy: 9, rot: 0 }] } }));
  await page.waitForTimeout(400);
  await tapThing('ice', iced);
  await tapThing('sign', open);
  await page.waitForFunction(() => window.__bar.state().phase === 'service', null, { timeout: 10000 }).catch(() => {});
  ok(await page.evaluate(() => /Happy hour/.test(document.getElementById('nightLabel').textContent)), name + ': happy hour did not show once it was on');
  ok(await page.evaluate(() => document.getElementById('eventChip').textContent === 'Playoff night' && /Thu/.test(document.getElementById('nightLabel').textContent)), name + ': a Chapter 2 Thursday did not bring the playoff night');
  ok(await page.evaluate(() => window.__bar.things().some(t => t.id === 'pass')), name + ': the kitchen window is not a thing to tap with a kitchen');
  await inTheRoom();
  await tapThing('rail', () => !!window.__bar.state().player.task || !!window.__bar.state().player.at);
  await page.waitForFunction(() => window.__bar.state().player.at === 'mix0' && window.__bar.pov() >= 1, null, { timeout: 15000, polling: 50 }).catch(() => {});
  await page.waitForTimeout(500);
  /* (the cola stops a little short of its line: a slow runner lets go late, and running over ends the drink) */
  /* a recipe is crafted: every ingredient at the station is there to pick, the recipe says how much of each */
  const well = await page.evaluate(() => [...document.querySelectorAll('#well .ing')].map(b => b.dataset.ing + (b.querySelector('svg') ? '' : ' (no picture)')));
  ok(well.join() === 'rum,cola,vodka,soda', name + ': the rail does not show every ingredient on hand (' + well.join() + ')');
  ok(await page.evaluate(() => /Rum/.test(document.getElementById('recipeCard').textContent) && /Cola/.test(document.getElementById('recipeCard').textContent)), name + ': no recipe card at the rail');
  const lines = await page.evaluate(() => { const c = window.__bar.ctx().cfg, full = c.recipe.line * c.pour.full; return { rum: full / 4, cola: full }; });
  for (const ing of ['rum', 'cola']) {
    await tap('#well .ing[data-ing="' + ing + '"]', (i) => document.querySelector('#well .ing[data-ing="' + i + '"]').classList.contains('on'), ing);
    const hb2 = await (await page.$('#hold')).boundingBox();
    /* poured in slow motion: a runner that draws a few frames a second pours a gulp a frame, and the gulp would be the score */
    await page.evaluate(() => window.__bar.scale(0.2));
    await page.mouse.move(hb2.x + hb2.width / 2, hb2.y + hb2.height / 2); await page.mouse.down();
    await page.waitForFunction(g => window.__bar.state().player.fill >= g, lines[ing] - (ing === 'cola' ? 0.1 : 0.02), { timeout: 40000, polling: 20 }).catch(() => {});   // a slow runner plays slower than the clock: wait for the fill, not for a time
    await page.mouse.up();
    await page.waitForTimeout(200);
    await page.evaluate(() => window.__bar.scale(1));
    if (ing === 'rum') {
      await page.waitForFunction(() => window.__bar.state().player.stage === 1, null, { timeout: 5000, polling: 50 }).catch(() => {});
      ok(await page.evaluate(() => window.__bar.state().player.tray.length === 0), name + ': one ingredient served the drink by itself');
    }
  }
  await tap('#mixBtn', () => window.__bar.state().player.tray.some(c => c.d === 'rumcoke'));
  const made = await page.evaluate(() => window.__bar.state().player.tray.find(c => c.d === 'rumcoke'));
  ok(made && made.q > 0.7, name + ': rum, then cola, then Serve did not make a good rum and cola (' + JSON.stringify(made) + ')');
  await tap('#stepBack');
  /* the taps past the first night: each beer on tap is a pick, and picking one goes to it */
  await page.evaluate(() => { window.__bar.state().player.tray = []; }); await page.waitForFunction(() => window.__bar.pov() === 0, null, { timeout: 8000, polling: 50 }).catch(() => {});
  await tapThing('taps', () => !!window.__bar.state().player.task || !!window.__bar.state().player.at); await page.waitForFunction(() => window.__bar.state().player.at === 'tap0' && window.__bar.pov() >= 1, null, { timeout: 15000, polling: 50 }).catch(() => {}); await page.waitForTimeout(500);
  { const two = await page.evaluate(() => [...document.querySelectorAll('#picks .pick')].map(b => b.getAttribute('aria-label') + (b.querySelector('svg') ? '' : ' (no picture)')).join()); ok(/^Lager,Amber(,|$)/.test(two), name + ': the taps do not show each beer on tap as a pick (' + two + ')'); }
  await tap('#picks .pick[aria-label="Amber"]', () => window.__bar.state().player.at === 'tap1'); await pourOne(); { const got = await page.evaluate(() => window.__bar.state().player.tray.map(c => c.d).join()); ok(got === 'amber', name + ': picking a tap and holding did not pour an Amber (' + got + ')'); }
  await tap('#stepBack');
  /* TROUBLE: someone starts it; tap their bubble, choose Fight, two good swings, walk them out.
     It is started here by hand, so it is given to somebody the game would give it to (`stepGuest` in sim.js): at their seat, with a drink, resting or asking, and
     nobody's round. A guest whose friend is up ordering for them ('wait') never starts any. When it was given to one of those, and the friend gave up waiting,
     the two of them left before you got there and no choice came up (CI, 2026-12-25) */
  await page.evaluate(() => { window.__sour = () => window.__bar.state().patrons.find(q => q.seat >= 0 && q.place < 0 && q.spot < 0 && !q.ask && !q.round && !q.cut && ['want', 'drink', 'rest'].includes(q.state)); });
  await page.evaluate(() => { const S = window.__bar.state(); S.player.tray = []; });
  await page.waitForFunction(() => window.__bar.pov() === 0 && !!window.__sour(), null, { timeout: 60000, polling: 100 }).catch(() => {});
  const tid = await page.evaluate(() => { const S = window.__bar.state(), p = window.__sour(); p.state = 'trouble';   /* at their seat, where it always starts: a guest may be up at the bar or the darts now */ p.t = 600; p.want = null; S.trouble = p.id; return p.id; });
  /* a long fuse (600 s of game time), so a slow runner's walk cannot run out the clock into a brawl */
  await page.waitForFunction(() => [...document.querySelectorAll('.bub.trouble')].some(b => b.offsetParent), null, { timeout: 8000, polling: 100 }).catch(() => {});
  ok(await page.evaluate(() => [...document.querySelectorAll('.bub.trouble')].some(b => b.offsetParent)), name + ': no Trouble bubble on the troublemaker');
  await tap('.bub.trouble', id => window.__bar.state().choice === id || window.__bar.state().player.path.length > 0, tid, true);
  await page.waitForFunction(id => window.__bar.state().choice === id, tid, { timeout: 30000, polling: 100 }).catch(() => {});
  ok(await page.evaluate(() => document.getElementById('troubleCard').classList.contains('on')), name + ': walking up to trouble did not offer the choice');
  await tap('#fightBtn', () => !!window.__bar.state().fight);
  await page.waitForFunction(() => !!window.__bar.state().fight, null, { timeout: 5000 }).catch(() => {});
  for (let h = 0; h < 2; h++) {
    /* a software renderer runs a few frames a second, too slow to time a swing by eye: line the
       marker up in the middle for the next tick, then press the real SWING button (the timing
       itself is held by the unit tests) */
    await page.evaluate(() => { const S = window.__bar.state(), c = window.__bar.ctx().cfg; if (S.fight) S.fight.t0 = S.tick - c.trouble.fight.periodS * c.tickHz * 0.25; window.__bar.scale(0); });
    /* the panel slides in when the fight starts: the safe tap waits for it to settle, and the clock runs
       until the swing is counted (one swing per tap, so a slow runner cannot lose one) */
    await tap('#fightSwing');
    await page.evaluate(() => { window.__bar.scale(1); });
    await page.waitForFunction(n => window.__bar.state().fight && window.__bar.state().fight.hits + window.__bar.state().fight.misses > n, h, { timeout: 8000, polling: 30 }).catch(() => {});
  }
  await page.waitForFunction(() => window.__bar.state().fight && window.__bar.state().fight.down, null, { timeout: 5000 }).catch(() => {});
  ok(await page.evaluate(() => getComputedStyle(document.getElementById('fightEnd')).display !== 'none'), name + ': after two hits, no choice to walk them out');
  await tap('#walkBtn', () => !window.__bar.state().fight);
  await page.waitForFunction(() => !window.__bar.state().fight, null, { timeout: 5000 }).catch(() => {});
  ok(await page.evaluate(() => !window.__bar.state().fight && window.__bar.state().fightsWon === 1 && window.__bar.state().lawsuit === 0), name + ': walking them out did not end the fight cleanly');
  /* a drink for you, and a few more: the room blurs */
  /* each tap is waited on, and the blur is waited for: a slow runner draws it late */
  /* it is on the till: the first tap only asks, and costs nothing. (A slow machine can have played the night out by now: it is early again) */
  await page.evaluate(() => { const S = window.__bar.state(); S.t = Math.min(S.t, S.serviceS * 0.4); S.phase = 'service'; });
  await tapThing('till', () => document.getElementById('meBtn').classList.contains('ask'));
  ok(await page.evaluate(() => { const b = document.getElementById('meBtn'), r = b.getBoundingClientRect(); return window.__bar.state().myDrinks === 0 && /Have one/.test(b.textContent) && r.height >= 44 && r.left >= 0 && r.right <= innerWidth; }), name + ': the till does not ask before it pours you one');
  /* asked for again if it has gone by (it stands for a few seconds), and tapped where it is the moment it is there */
  for (let i = 0; i < 3; i++) for (let k = 0; k < 8 && !await page.evaluate(n => window.__bar.state().myDrinks > n, i); k++) {
    await tapThing('till', () => document.getElementById('meBtn').classList.contains('ask'));
    const r = await page.evaluate(() => { const b = document.getElementById('meBtn'), q = b.getBoundingClientRect(), x = q.x + q.width / 2, y = q.y + q.height / 2; return b.classList.contains('ask') && b.contains(document.elementFromPoint(x, y)) ? [x, y] : null; }); if (!r) continue;
    if (vp.hasTouch) await page.touchscreen.tap(r[0], r[1]); else await page.mouse.click(r[0], r[1]);
    await page.waitForFunction(n => window.__bar.state().myDrinks > n, i, { timeout: 4000, polling: 50 }).catch(() => {});
  }
  await page.waitForFunction(() => /blur/.test(document.getElementById('view').style.filter), null, { timeout: 10000, polling: 100 }).catch(() => {});
  ok(await page.evaluate(() => window.__bar.state().myDrinks === 3 && /blur/.test(document.getElementById('view').style.filter)), name + ': three drinks of your own did not blur the room');

  /* the menu's sound switch */
  await tap('#menuBtn');
  /* the menu says who is playing and where the bar is kept, with a way to sign in */
  ok(await page.evaluate(() => /playing as a guest/.test(document.getElementById('acct').textContent) && getComputedStyle(document.getElementById('signBtn')).display !== 'none'), name + ': the menu does not say the bar is on this device, or there is no Sign in');
  await page.waitForTimeout(400);
  const s0 = await page.evaluate(() => document.getElementById('soundBtn').textContent);
  await tap('#soundBtn');
  ok(await page.evaluate(s0 => document.getElementById('soundBtn').textContent !== s0, s0), name + ': the sound switch did nothing');
  await tap('#soundBtn');
  /* THE COASTERS, from the menu: a place for every one, thumb sized, and a tap says how it is won. No card runs off the side. */
  await tap('#coastBtn', () => document.getElementById('book').classList.contains('on'));
  const co = await page.evaluate(() => { const B = [...document.querySelectorAll('#bookList .co')], bk = document.getElementById('book'); return { n: B.length, small: B.filter(b => b.offsetWidth < 44 || b.offsetHeight < 44).length, on: B.filter(b => b.classList.contains('on')).length, have: window.__bar.state().coasters.length, wide: bk.scrollWidth > bk.clientWidth + 1, tabs: [...document.querySelectorAll('#bookTabs button')].every(b => b.offsetHeight >= 44) }; });
  ok(co.n === coastersFor(CONFIG, [], {}).length && !co.small && co.on === co.have && !co.wide && co.tabs, name + ': the coaster page is wrong (' + JSON.stringify(co) + ')');
  await tap('#bookList .co[data-co="d:housered"]', () => /House Red/.test(document.getElementById('coSay').textContent));
  ok(await page.evaluate(() => /perfect.*wine fridge/i.test(document.getElementById('coSay').textContent)), name + ': a coaster does not say how it is won');
  await tap('#bookTabs [data-bk="regs"]', () => document.querySelectorAll('#bookList .reg').length > 0);
  ok(await page.evaluate(() => { const bk = document.getElementById('book'); return bk.scrollWidth <= bk.clientWidth + 1; }), name + ': the regulars run off the side of the book');
  await tap('#bookClose', () => !document.getElementById('book').classList.contains('on'));

  /* THE USUAL: a regular with a heart sits on their own stool, the chip says so, and one tap walks you to the tap. You pour,
     and it is walked over. Their keepsake and the coaster board hang on the wall, inside the draw budget. */
  await page.evaluate((R) => window.__bar.load({ v: 3, seed: 9, night: 9, cash: 100, rep: 4, built: { tap3: 1 }, hires: {}, feats: [], promo: {}, chap: { n: 1, nights: 2, cheers: 2, season: 0 }, regs: Object.fromEntries(Object.keys(R.list).map(id => [id, R.hearts[R.keepAt - 1]])), coasters: ['d:lager', 'd:amber', 'r:earl'], layout: { nextUid: 20, items: [], stool5: 1, stool6: 1 } }), CONFIG.regulars);
  await page.evaluate(() => { window.__bar.auto(false); window.__bar.scale(1); });
  await tapThing('ice', iced); await tapThing('sign', open); await page.waitForFunction(() => window.__bar.state().phase === 'service', null, { timeout: 10000 }).catch(() => {});
  await page.evaluate(() => { const S = window.__bar.state(); S.arrivals = ['earl', 'dot', 'bigal', 'marisol'].map((who, i) => ({ at: S.t + i * 0.1, kind: 'regular', n: 1, who })); });
  await page.waitForFunction(() => { const L = window.__bar.state().patrons.filter(p => p.who); for (const p of L) p.pat = p.patMax = 999; return L.length === 4 && L.every(p => p.state === 'want'); }, null, { timeout: 40000, polling: 100 }).catch(() => {});
  await page.evaluate(() => window.__bar.look(3, 10));   // a phone sees part of the bar: look along it to the first stools
  await page.waitForFunction(() => { const k = [...document.querySelectorAll('.bub.usual')].filter(b => b.offsetParent && getComputedStyle(b).visibility !== 'hidden').map(b => { const r = b.getBoundingClientRect(); return Math.round(r.x) + ',' + Math.round(r.y); }).join(), same = k && k === window.__usAt; window.__usAt = k; return same; }, null, { timeout: 20000, polling: 300 }).catch(() => {});
  const us = await page.evaluate(() => { const S = window.__bar.state(), E = [...document.querySelectorAll('.bub.usual')].filter(b => b.offsetParent && getComputedStyle(b).visibility !== 'hidden'), R = E.map(e => { const r = e.getBoundingClientRect(); return [r.x + 5, r.y + 5, r.right - 5, r.bottom - 5]; });
    let hit = 0; for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) if (R[i][0] < R[j][2] - 1 && R[j][0] < R[i][2] - 1 && R[i][1] < R[j][3] - 1 && R[j][1] < R[i][3] - 1) hit++;
    return { seats: S.patrons.filter(p => p.who).map(p => p.seat), taken: S.patrons.filter(p => p.who).every(p => p.taken), chips: E.length, says: E.every(e => /Usual/.test(e.textContent) && /One tap/.test(e.getAttribute('aria-label'))), small: E.filter(e => e.offsetWidth < 44 || e.offsetHeight < 44).length, hit, calls: window.__bar.info().calls }; });
  ok(us.seats.join() === '0,1,2,3' && us.taken && us.chips >= 1 && us.says && !us.small && !us.hit, name + ': the regulars are not on their stools with the usual up (' + JSON.stringify(us) + ')');
  ok(us.calls < 150, name + ': ' + us.calls + ' draw calls with every keepsake and the board on the wall');
  await tap('.bub.usual[aria-label^="Earl"]', () => { const P = window.__bar.state().player; return (P.task && P.task.k === 'u') || !!P.at; }, undefined, true);
  await page.waitForFunction(() => window.__bar.state().player.at === 'tap0' && window.__bar.pov() >= 1, null, { timeout: 15000, polling: 50 }).catch(() => {});
  ok(await page.evaluate(() => window.__bar.state().player.at === 'tap0'), name + ': a tap on the usual did not walk to the lager');
  await page.waitForFunction(() => { const h = document.getElementById('hold'), r = h.getBoundingClientRect(), k = [r.x, r.y, r.width].map(Math.round).join(), same = document.getElementById('pour').classList.contains('on') && k === window.__hold; window.__hold = k; return same; }, null, { timeout: 10000, polling: 150 }).catch(() => {});
  await page.evaluate(() => window.__bar.scale(0.3));
  { const hb = await (await page.$('#hold')).boundingBox(); await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await page.mouse.down(); await page.waitForFunction(g => window.__bar.state().player.fill >= g, CONFIG.pour.good, { timeout: 40000, polling: 20 }).catch(() => {}); await page.mouse.up(); }
  await page.evaluate(() => window.__bar.scale(1));
  await page.waitForFunction(() => window.__bar.state().patrons.some(p => p.who === 'earl' && p.drinks === 1), null, { timeout: 15000, polling: 50 }).catch(() => {});
  ok(await page.evaluate(() => window.__bar.state().patrons.some(p => p.who === 'earl' && p.drinks === 1)), name + ': the usual was poured and not walked over');
  /* a new heart shows as they go: the card up top takes no tap. It is read in the frame it is seen in. */
  const wonIs = (cls) => page.waitForFunction((cls) => { const w = document.getElementById('won'), r = w.getBoundingClientRect(); return w.classList.contains('on') && w.classList.contains(cls) && { text: w.textContent, in: r.left >= 0 && r.right <= innerWidth, tap: getComputedStyle(w).pointerEvents }; }, cls, { timeout: 30000, polling: 'raf' }).then(h => h.jsonValue(), () => null);
  const frames = (n) => page.evaluate((n) => new Promise(done => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : done()); f(); }), n);
  await page.evaluate(() => { const S = window.__bar.state(), p = S.patrons.find(q => q.who === 'earl'); S.regs.earl = window.__bar.ctx().cfg.regulars.hearts[4] - 1; p.plan = 0; p.t = 0.1; });
  const up = await wonIs('he');
  ok(up && /Earl/.test(up.text) && /5 hearts/.test(up.text) && up.in && up.tap === 'none', name + ': a new heart was not shown (' + JSON.stringify(up) + ')');
  /* PAUSED IN THE MIDDLE OF IT, with a coaster won in the same breath: neither shows over the pause card or its count, the clock
     stays still, and both are shown once you are back. Everything here waits on frames and on the pause itself. */
  const wasUp = await page.evaluate(() => { const S = window.__bar.state(), on = document.getElementById('won').classList.contains('on'); window.__bar.scale(0); document.getElementById('menuBtn').click(); document.getElementById('pauseBtn').click(); S.fxN++; S.fx.push({ n: S.fxN, tick: S.tick, k: 'coaster', x: 1, y: 1, text: 'd:dark' }); return { on, tick: S.tick }; });
  const quiet = () => page.evaluate(() => ({ won: document.getElementById('won').classList.contains('on'), tick: window.__bar.state().tick, rest: (window.__bar.rest() || {}).k }));
  await frames(20);
  const q1 = await quiet(); ok(q1.rest === 'card' && !q1.won && q1.tick === wasUp.tick, name + ': something won showed over the pause card, or the clock ran (' + JSON.stringify([wasUp, q1]) + ')');
  await page.evaluate(() => document.getElementById('restGo').click()); await frames(20);
  const q2 = await quiet(); ok(q2.rest === 'count' && !q2.won && q2.tick === wasUp.tick, name + ': something won showed over the count, or the clock ran (' + JSON.stringify(q2) + ')');
  /* a tap on a usual during the count skips the count, and nothing else */
  const at = await page.evaluate(() => { const b = [...document.querySelectorAll('.bub.usual')].find(e => e.offsetParent && getComputedStyle(e).visibility !== 'hidden'), r = b && b.getBoundingClientRect(); return r ? [r.x + r.width / 2, r.y + r.height / 2] : null; });
  ok(!!at, name + ': no usual on screen to tap during the count');
  if (at) { if (vp.hasTouch) await page.touchscreen.tap(at[0], at[1]); else await page.mouse.click(at[0], at[1]); }
  ok(await restIs(null), name + ': a tap on a usual did not skip the count');
  ok(await page.evaluate((t) => { const S = window.__bar.state(), P = S.player; return S.tick === t && !(P.task && P.task.k === 'u') && !P.queue.length && !S.queue.length; }, wasUp.tick), name + ': a tap during the count reached a guest');
  await page.evaluate(() => window.__bar.scale(1));
  if (wasUp.on) ok(/Earl/.test(((await wonIs('he')) || {}).text || ''), name + ': the heart that was up when the night paused never came back');
  ok(/Dark/.test(((await wonIs('cst')) || {}).text || ''), name + ': a coaster won as the night paused was never shown');

  /* A PUB WITH A DRINK OF ITS OWN (`lab.js`) waits for its rules behind the loading screen, however many tries they take, and never starts a night without them. Then
     the drink is on its line, in its name and glass, a refresh comes back to the same night, and the next pub's table has nothing of it */
  {
    const c3 = await browser.newContext(vp), p3 = await c3.newPage(); await p3.route(/cdn\.jsdelivr\.net|supabase\.co/, r => r.abort()); p3.on('pageerror', e => errors.push('original: ' + e.message));
    const drink = (nm, i, g) => ({ id: 'h1', nm, k: 'c', b: i[0][0], t: 'bitter', i, g, r: 'orange', c: [7, 6, 7, 7] });
    const mine = { v: 3, seed: 5, night: 9, cash: 900, rep: 4.2, built: { tap3: 1, mixers: 1, cocktails: 1 }, hires: {}, feats: [], promo: {}, chap: { n: 2, nights: 1, cheers: 2, season: 0 }, lab: { n: 1, d: [drink('Low Embers', [['gin', 3], ['campari', 1], ['cranberry', 2]], 'coupe')] }, layout: { nextUid: 20, items: [], house: { ck1: 'h1' } } };
    await p3.addInitScript((bar) => { try { if (!localStorage.getItem('rtbar.v2')) localStorage.setItem('rtbar.v2', JSON.stringify({ bar, queue: [], uid: null, start: { seed: bar.seed, night: bar.night }, kept: true })); } catch (e) {} }, mine);
    let asked = 0, free = null; const held = new Promise(r => { free = r; }); await p3.route(/\/bar\/lab\.js\?/, async (r) => { if (++asked <= 2) return r.abort(); await held; return r.continue(); });
    const up = () => p3.waitForFunction(() => window.__bar && document.body.classList.contains('ready') && !document.getElementById('loading'), null, { timeout: LATE_UP }), pours = () => p3.evaluate(() => { const S = window.__bar.state(), c = window.__bar.ctx(); return [S.rules, c.map.stations.ck1.drink, (c.cfg.drinks.h1 || {}).name || null, S.tick]; });
    await p3.goto(base, { waitUntil: 'commit' }); for (let i = 0; asked < 3 && i < 600; i++) await p3.waitForTimeout(100); await p3.waitForTimeout(1500);
    ok(asked === 3 && await p3.evaluate(() => !window.__bar && !document.body.classList.contains('ready') && !!document.getElementById('loading')), name + ': a pub with a drink of its own did not wait for its rules (asked ' + asked + ' times)');
    free(); await up(); { const [rules, d, nm] = await pours(); ok(rules === CONFIG.rules && d === 'h1' && nm === 'Low Embers', name + ': its own drink is not on its line: ' + [rules, d, nm]); }
    await p3.evaluate(() => window.__bar.play()); await p3.waitForFunction(() => !window.__bar.home(), null, { timeout: LATE_UP });
    const doing = async (cmd, till) => { await p3.evaluate((c) => { window.__bar.state().queue.push(c); }, cmd); await p3.waitForFunction(till, null, { timeout: 90000 }); };
    await doing(['use', 'st', 'ice'], () => window.__bar.state().iced); await doing(['use', 'st', 'sign'], () => window.__bar.state().phase === 'service'); await doing(['use', 'st', 'ck1'], () => window.__bar.povShown());
    const said = await p3.evaluate(() => ({ picks: document.getElementById('picks').innerText, pour: document.getElementById('pour').innerText })); ok(/Low Embers/.test(said.picks) && /\$14/.test(said.pour) && /Cranberry/.test(said.pour), name + ': the pour does not show the drink: ' + JSON.stringify(said));
    await doing(['leave'], () => window.__bar.state().player.at === null);
    /* A STEEP PRICE IS SAID OUT LOUD (book.js): a guest handed a dear lager says so a sip later, all of it on the screen. Said to the page alone: the log has none of it, so the refresh below is the true night */
    await p3.waitForFunction(() => { const b = window.__bar, S = b.state(), q = S.patrons.find(p => p.seat >= 0 && !p.cast && p.state !== 'in'); if (!q || b.povShown()) return false; b.look(q.x, q.y); S.layout.board.marks.lager = 3; q.state = 'drink'; q.t = 60; q.since = S.tick; q.buzz = 5; q.drinks = (q.id * 7 + S.no * 5) % 2 ? 1 : 2; S.fx.push({ n: ++S.fxN, tick: S.tick, k: 'serve', x: q.x, y: q.y, text: b.ctx().cfg.drinks.lager.name, id: q.id }); window.__gripe = q.id; return true; }, null, { timeout: 90000, polling: 200 });
    { const g = await p3.waitForFunction((all) => { for (const e of document.querySelectorAll('.float.say')) if (all.some(l => e.textContent.includes(l))) { const r = e.getBoundingClientRect(); return { t: e.textContent, on: r.left >= 0 && r.right <= innerWidth && r.top >= 0 }; } return false; }, GRIPE_BITS, { timeout: 30000, polling: 50 }).then(h => h.jsonValue(), () => null); ok(g && g.on, name + ': nobody said a word about an $8 lager, or it ran off the screen: ' + JSON.stringify(g)); }
    await p3.waitForTimeout(3500); await p3.reload(); await up(); { const [, d, nm, tick] = await pours(); ok(d === 'h1' && nm === 'Low Embers' && tick > 0 && await p3.evaluate(() => window.__bar.state().phase === 'service'), name + ': a refresh did not come back to the night with the drink in it: ' + [d, nm, tick]); }
    const next = await p3.evaluate(async ([a, b]) => { const out = []; for (const x of [a, b]) { await window.__bar.load(x); const c = window.__bar.ctx(); out.push(c.map.stations.ck1.drink + ' ' + ((c.cfg.drinks.h1 || {}).name || '')); await new Promise(r => setTimeout(r, 400)); } return out; }, [{ ...mine, lab: { n: 1, d: [drink('Stool Two', [['rum', 3], ['lime', 1]], 'rocks')] } }, { ...mine, lab: undefined, layout: { nextUid: 20, items: [] } }]);
    ok(next.join() === 'h1 Stool Two,martini ', name + ': another pub was given this one\'s drink: ' + next); await c3.close();
  }

  /* NOTHING IS SEEN TO TURN UP (the owner, 2026-12-24: "Everything needs to load smoothly and not look like a glitch or buggy"). A pub that owns
     late pieces has them out before the loading screen lifts, and they never change while the street is on screen. A tap whose code is still on its way is
     answered at once, breathes, and goes straight into a finished room. */
  {
    const c2 = await browser.newContext(vp), p2 = await c2.newPage(); await p2.route(/cdn\.jsdelivr\.net|supabase\.co/, r => r.abort()); p2.on('pageerror', e => errors.push('owner: ' + e.message));
    await p2.addInitScript((bar) => { try { localStorage.setItem('rtbar.v2', JSON.stringify({ bar, queue: [], uid: null, start: { seed: bar.seed, night: bar.night }, kept: true })); } catch (e) {} }, latePub());
    /* what a player would have seen, frame by frame, on the page's own clock: the street or the room without this pub's pieces (`bare`), the night without its
       styles (`raw`), a pub gone into without the pour's close-up (`noPour`) */
    await p2.addInitScript(() => { window.__late = { street: 0, inside: 0, bare: 0, raw: 0, flips: 0 }; let was = null; const look = () => { const b = window.__bar; if (b && document.body.classList.contains('ready')) { const L = window.__late, on = b.late(); L[b.home() && b.front().on ? 'street' : 'inside']++; L.bare += !on; if (was !== null && was !== on) L.flips++; was = on; if (!b.home()) { const t = document.getElementById('goalText'); L.raw += !document.body.classList.contains('styled') || !t || getComputedStyle(t).borderRadius === '0px'; } } requestAnimationFrame(look); }; requestAnimationFrame(look); });
    const weigh2 = await scales(p2);
    await p2.goto(base, { waitUntil: 'commit' }); const { all, lost, sent } = await weigh2(), kb = Math.round(sent / 1024); ok(!lost.length && all.length > 20, name + ': could not weigh the late pub: ' + all.length + ' files, lost ' + lost.join(' '));
    ok(all.some(([u]) => /pieces2/.test(u)), name + ': the late pub was weighed without its own pieces'); ok(kb < FULL_KB, name + ': ' + kb + ' KB to start for a pub that owns everything, over ' + FULL_KB); notes.push(name + ': ' + kb + ' KB to start for a pub that owns everything');
    await p2.waitForTimeout(6000); { const L = await p2.evaluate(() => window.__late); ok(L.street > 3 && !L.bare && !L.flips, name + ': the street was shown without this pub\'s own pieces, or they turned up while it was on screen (' + JSON.stringify(L) + ')'); }
    /* EVERY LATE FILE FAILS TWICE, and an address that failed goes on failing: some browsers never ask the network again for a module that did not
       load, so a second go by the same address is no second go (late.js). Played out here, so it is the same in any browser. A tap on Play
       waits through it and goes ahead, and the rest gets here too.
       LATE is every file a start can need: `touch` because play.js will not run without it, `liquid` because the pour's close-up will not, and `menu` because a pub
       left after hours opens on the shop. Not `gift` or `rail`: a panel and a switch ask for those. */
    {
      const LATE = ['play', 'icons', 'playstyle', 'juice', 'bot', 'tomorrow', 'pieces2', 'art2', 'pov', 'ready', 'snap', 'staff', 'acts', 'book', 'piece', 'living', 'cast', 'guide', 'wardrobe', 'touch', 'liquid', 'menu', 'lab', 'labpage', 'lantern'], tries = new Map(LATE.map(f => [f, new Set()])), came = new Set(), re = /\/bar\/([a-z0-9]+)\.js\?/;
      const trip = (r) => { const u = r.request().url(), f = (re.exec(u) || [])[1], t = tries.get(f); if (!t) return r.continue(); if (!t.has(u) && t.size >= 2) { came.add(f); return r.continue(); } if (!came.has(f)) t.add(u); return t.has(u) ? r.abort() : r.continue(); };
      await p2.route(re, trip); await p2.goto(base, { waitUntil: 'commit' }); await p2.waitForFunction(() => window.__bar && document.body.classList.contains('ready') && !document.getElementById('loading'), null, { timeout: LATE_UP }); await p2.evaluate(() => document.getElementById('hPlay').click());
      const inside = await p2.waitForFunction(() => !window.__bar.home() && !!document.querySelector('#decoTabs svg'), null, { timeout: 120000 }).then(() => true, () => false), told = () => LATE.filter(f => !came.has(f)).map(f => f + ' (' + tries.get(f).size + ' addresses)').join(', ');
      ok(inside && came.has('play') && came.has('icons'), name + ': Play did not wait for a night that failed to load. Not here: ' + told());
      for (let i = 0; i < 1500 && came.size < LATE.length; i++) await p2.waitForTimeout(100);
      ok(came.size === LATE.length, name + ': a late file that failed twice never came: ' + told()); await p2.unroute(re, trip);
    }
    /* a tap the moment the home is up, with the network slow: down at once, a calm wait past a third of a second, and then a finished room */
    for (const how of ['you', 'play']) {
      const net = await c2.newCDPSession(p2); await net.send('Network.enable'); await net.send('Network.setCacheDisabled', { cacheDisabled: true }); await p2.goto(base, { waitUntil: 'commit' }); await p2.waitForFunction(() => window.__bar && document.body.classList.contains('ready') && !document.getElementById('loading'), null, { timeout: LATE_UP });
      await net.send('Network.emulateNetworkConditions', { offline: false, latency: 300, downloadThroughput: 60 * 1024, uploadThroughput: 1e5 });
      const at = await p2.evaluate((how) => { const b = document.querySelector(how === 'play' ? '#hPlay' : '#hTabs [data-ht="you"]'), r = b.getBoundingClientRect(); b.click(); return { press: b.classList.contains('press'), busy: b.getAttribute('aria-busy'), wide: r.width, h: r.height }; }, how);
      if (how === 'play') {
        ok(at.press && at.busy === 'true', name + ': a tap on Play while the night was on its way was not answered at once (' + JSON.stringify(at) + ')');
        const calm = await p2.waitForFunction(() => { const b = document.getElementById('hPlay'); return b.classList.contains('wait') && /moment/.test(document.getElementById('hPlaySub').textContent) && getComputedStyle(b.querySelector('.tri'), '::after').opacity > 0.9 && [b.offsetWidth, b.offsetHeight]; }, null, { timeout: 20000 }).then(h => h.jsonValue(), () => null);
        ok(calm && Math.abs(calm[1] - at.h) < 1.5 / 0.97 + 3, name + ': Play did not show a calm wait, or it changed size (' + calm + ' from ' + at.h + ')');
      }
      ok(await p2.waitForFunction(() => window.__late.inside > 5, null, { timeout: 60000 }).then(() => true, () => false), name + ': a tap on ' + how + ' before the rest was here went nowhere');
      const seen = await p2.evaluate(() => ({ ...window.__late, left: document.querySelectorAll('.press, .wait').length })); ok(!seen.bare && !seen.flips && !seen.raw && !seen.left, name + ': going in by ' + how + ' showed something unfinished (' + JSON.stringify(seen) + ')'); await net.detach();
    }
    await c2.close();
  }

  /* THE BUDGET, on the late pub: a busy night, then its home. The most calls seen over 40 frames of the room, while guests
     come and go, is what counts. The home is waited for until it stands at golden hour. */
  const settled = (f) => page.waitForFunction(f, null, { timeout: 120000, polling: 'raf' }).then(() => true, () => false);
  for (const view of ['play', 'home']) {
    await page.goto(base + (view === 'play' ? '?play&noopening' : '?noopening'), { waitUntil: 'load', timeout: 90000 });
    await page.waitForFunction(() => window.__bar && document.body.classList.contains('ready'), null, { timeout: 90000 });
    /* the models first: a pub handed to a page that has not got them would hold its pieces back until you go in */
    ok(await settled(() => window.__bar.lateHere()), name + ': the late pieces never came to a pub with none of them');
    await page.evaluate(b => window.__bar.load(b), latePub());
    if (view === 'play') {
      await page.evaluate(() => { window.__bar.auto(true); window.__bar.scale(8); });
      ok(await settled(() => window.__bar.state().phase === 'service' && window.__bar.state().patrons.length >= 15), name + ': the late pub never filled up');
      /* counted with the biggest act mid set: four players, their instruments, the drums and the light are on the card too */
      ok(await settled(() => { const g = window.__bar.gig(); return !!g && g.playing && g.who === 'wetcoats'; }), name + ': the house act never played the late pub');
      await page.evaluate(() => window.__bar.scale(1));
      if (!vp.hasTouch) { await page.waitForFunction(() => { if (window.__bar.povShown() || window.__bar.state().player.at) return false; window.__bar.scale(0); return true; }, null, { timeout: 120000, polling: 'raf' }); await page.evaluate(() => { window.__talk = null; window.__was = window.__bar.state().patrons.map(p => [p, p.x, p.y]); }); await lineTools(page); await lineStays(page, name + ', the late pub', vp.viewport, 'the view is dragged'); await page.evaluate(() => { for (const [p, x, y] of window.__was) { p.x = x; p.y = y; } window.__bar.scale(1); }); }
    } else ok(await settled(() => window.__bar.front().on && window.__bar.front().dusk > 0.99), name + ': the late pub\'s home never came up');
    const most = await page.evaluate(() => new Promise(done => { let top = 0, n = 0, all = 0; const look = () => { if (window.__bar.pov() < 0.5) { top = Math.max(top, window.__bar.info().calls); n++; } if (n < 40 && ++all < 400) requestAnimationFrame(look); else done(top); }; requestAnimationFrame(look); }));
    { const late = await page.evaluate(() => ({ on: window.__bar.late(), ids: window.__bar.state().layout.items.map(o => o.id) })), L = latePub().layout, map = buildMap(L), full = map.wallSlots.every(w => canHang(map, L, CONFIG, 'clock', w.wall, w.at)), miss = Object.keys(CONFIG.items).filter(id => !late.ids.includes(id) && !(full && CONFIG.items[id].cat === 'wall' && !CONFIG.items[id].styles)); ok(late.on && !miss.length, name + ': the late pub does not own everything there is room for (' + miss.join() + (late.on ? '' : ', and its late pieces are not out') + ' (' + view + ')' + ')'); }
    notes.push(name + ': the late pub, ' + (view === 'play' ? 'a busy night' : 'the home') + ', at most ' + most + ' draw calls');
    ok(most > 40 && most < LATE_MAX, name + ': the late pub takes ' + most + ' draw calls (' + view + ')');
  }

  /* THE ENTERTAINMENT (2026-12-23): a one-night booking, the house act from the ad to their nights, and what the dog is called */
  {
    const spec = { v: 3, seed: 5, night: 15, cash: 3000, rep: 4.3, built: { tap3: 1, jukebox: 1, tv: 1 }, hires: { server: 1 }, feats: [], promo: {}, flags: { dog: 1 }, chap: { n: 2, nights: 1, cheers: 0, season: 0 },
      layout: { wide: 1, stool5: 1, stool6: 1, nextUid: 20, items: [{ uid: 1, id: 'piano', spot: 'corner' }, { uid: 2, id: 'stage', gx: 9, gy: 2, rot: 0 }, { uid: 3, id: 'table4', gx: 5, gy: 8, rot: 0 }] } };
    const is = (f, a) => page.waitForFunction(f, a, { timeout: 120000, polling: 100 }).then(() => true, () => false), click = (q) => page.evaluate(q => { const e = document.querySelector(q); if (e) e.click(); return !!e; }, q);
    const toShop = async (tab) => {
      await page.evaluate(() => { window.__bar.auto(true); window.__bar.scale(40); }); ok(await is(() => window.__bar.state().phase === 'closed'), name + ': the entertainment night never closed'); await page.evaluate(() => { window.__bar.auto(false); window.__bar.scale(1); });
      await is(() => document.querySelector('#results.on')); };
    const lock = async () => { await click('#lockBtn'); for (let i = 0; i < 150; i++) { if (await page.evaluate(() => { const S = window.__bar.state(), b = document.querySelector('#story.on #storyBtns [data-pick="0"]'); if (b && S.picked === null) b.click(); return !document.querySelector('#story.on') && !document.body.classList.contains('morning') && S.phase === 'after' && getComputedStyle(document.getElementById('decoTabs')).display !== 'none'; })) break; await page.waitForTimeout(200); } await click('#decoTabs button[data-top="build"]'); await is(() => document.body.classList.contains('decorating')); };
    await page.goto(base + '?play&noopening', { waitUntil: 'load', timeout: 90000 }); await page.waitForFunction(() => window.__bar && document.body.classList.contains('ready'), null, { timeout: 90000 });
    await page.evaluate(b => window.__bar.load(b), spec); await toShop(); await lock();
    /* the week: Gloria is a row with her price, and a tap books her */
    await click('#decoTabs button[data-top="menu"]'); await click('#decoSub button[data-tab="events"]'); ok(await is(() => !!document.querySelector('button.item[data-book="gloria"]') && !!document.querySelector('button.item[data-book="teddy"]')), name + ': no row to book an act');
    ok(await page.evaluate(() => { const c = window.__bar.ctx().cfg, b = document.querySelector('button.item[data-book="gloria"]'); return b.textContent.includes('$' + c.events.gloria.cost) && b.getBoundingClientRect().height >= 44; }), name + ': the booking row does not say what Gloria costs');
    ok(await is(() => { const L = [...document.querySelectorAll('.gigPic img')]; return L.length === 5 && L.every(i => { const r = i.getBoundingClientRect(), b = i.closest('button').getBoundingClientRect(); return i.naturalWidth && r.width > 40 && r.width < 60 && r.top >= b.top && r.bottom <= b.bottom; }); }), name + ': an act\'s picture is missing or does not fit its row');
    /* an act this pub is not ready for is locked, and says what it is short of. A tap on it does nothing */
    ok(await page.evaluate(() => { const c = window.__bar.ctx().cfg, u = c.events.wetcoats.unlock, b = document.querySelector('button.item[data-book="wetcoats"]'), no = [...b.querySelectorAll('.needs i.no')].map(i => i.textContent).join(), yes = [...b.querySelectorAll('.needs i.ok')].map(i => i.textContent).join(); return b.getAttribute('aria-disabled') === 'true' && /Locked/.test(b.textContent) && no.includes('Chapter ' + u.chapter) && no.includes(u.seats + ' seats') && /stage/.test(yes); }), name + ': the band\'s row does not say what it needs');
    await click('button.item[data-book="wetcoats"]'); await page.waitForTimeout(200); ok(await page.evaluate(() => !window.__bar.state().booking), name + ': an act the pub is not ready for was booked');
    await click('button.item[data-book="gloria"]'); ok(await is(() => window.__bar.state().booking === 'gloria'), name + ': Gloria was not booked');
    /* the job: an ad tonight, a list tomorrow */
    await click('#decoTabs button[data-top="staff"]'); ok(await is(() => !!document.querySelector('button.item[data-find="act"]')), name + ': no entertainment job on the Staff page'); await click('button.item[data-find="act"]'); await is(() => !!document.querySelector('button.item[data-ad="act:paper"]')); await click('button.item[data-ad="act:paper"]'); ok(await is(() => !!window.__bar.state().actOut), name + ': the ad for an act was not posted');
    /* the dog moves in and is asked its name. Tags and marks are taken out, as they are from the pub's own */
    await click('#decoTabs button[data-top="furnish"]'); await click('#decoSub button[data-tab="floor"]'); await is(() => !!document.querySelector('#decoList [data-item="dog"]')); await click('#decoList [data-item="dog"]'); await is(() => !!document.querySelector('[data-act="place"]')); await click('[data-act="place"]'); await is(() => { const m = window.__bar.deco().mode; return !!m && m.id === 'dog'; }); await page.waitForTimeout(300); await click('#placeOk');
    ok(await is(() => !!document.getElementById('petName')), name + ': the dog moved in and nobody asked its name');
    const f = await page.evaluate(() => { const q = document.getElementById('petName').getBoundingClientRect(), b = document.getElementById('petBtn').getBoundingClientRect(); return [q.height, b.height, b.width, document.documentElement.scrollWidth - innerWidth]; }); ok(f[0] >= 44 && f[1] >= 44 && f[2] >= 44 && f[3] <= 0, name + ': the name field does not fit (' + f + ')');
    await page.evaluate(() => { document.getElementById('petName').value = '<b>WWWWWWWWWWWWWWWWWWWWWWWW'; }); await click('#petBtn'); ok(await is(() => (window.__bar.state().layout.items.find(o => o.id === 'dog') || {}).called === 'bWWWWWWWWWWWWWWWWW'), name + ': the dog\'s name was not cleaned and kept');
    ok(await is(() => /bWWWW/.test(document.querySelector('.pieceTop b').textContent)) && await page.evaluate(() => { const t = document.querySelector('.pieceTop b').getBoundingClientRect(), l = document.getElementById('decoList').getBoundingClientRect(); return document.documentElement.scrollWidth <= innerWidth && t.right <= l.right + 1; }), name + ': the longest name breaks the dog\'s page');
    await click('#decoList .backrow'); ok(await is(() => { const c = document.querySelector('#decoList [data-item="dog"]'), b = c && c.querySelector('b'); return !!b && /bWWWW/.test(b.textContent) && b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().right <= c.getBoundingClientRect().right; }), name + ': the longest name runs out of the dog\'s card in the list');
    /* A NAME WE WILL NOT PUT UP, on the dog and on the sign: one short line, the field still open with what was typed, and the old name kept */
    await click('#decoList [data-item="dog"]'); await is(() => !!document.getElementById('petName'));
    const refused = (id, btn) => page.evaluate(([id, btn]) => { const f = document.getElementById(id), n = f.closest('.rename').querySelector('.nope'), was = n.hidden; f.value = 'Sh1t show'; document.getElementById(btn).click(); const r = n.getBoundingClientRect(), L = document.getElementById('decoList').getBoundingClientRect(); return { was, up: !n.hidden && r.height > 0 && r.height < 30 && r.right <= L.right + 1, kept: f.isConnected && f.value === 'Sh1t show', says: n.textContent }; }, [id, btn]);
    { const r = await refused('petName', 'petBtn'); await page.waitForTimeout(500); ok(r.was && r.up && r.kept && /name/.test(r.says) && await page.evaluate(() => window.__bar.state().layout.items.find(o => o.id === 'dog').called === 'bWWWWWWWWWWWWWWWWW' && document.getElementById('petName').value === 'Sh1t show'), name + ': a dog\'s name we will not take was not turned down kindly (' + JSON.stringify(r) + ')'); }
    await click('#decoSub button[data-tab="look"]'); await is(() => !!document.getElementById('barName')); { const old = await page.evaluate(() => window.__bar.state().layout.name), r = await refused('barName', 'nameBtn'); await page.waitForTimeout(500); ok(r.was && r.up && r.kept && await page.evaluate((o) => window.__bar.state().layout.name === o && !!document.getElementById('barName'), old), name + ': a pub\'s name we will not take was not turned down kindly (' + JSON.stringify(r) + ')'); }
    await page.evaluate(() => { document.getElementById('barName').value = 'The Cock and Bull'; }); await click('#nameBtn'); ok(await is(() => window.__bar.state().layout.name === 'The Cock and Bull'), name + ': a pub sign\'s own words were turned down');
    /* the next night: June brings the list, and one of them is hired on the same screen as any hire */
    await click('#decoClose'); await page.waitForTimeout(300); await click('#endNight'); ok(await is(() => window.__bar.state().no === 16 && document.querySelector('#hire.on #hireBtn')), name + ': June did not bring the acts'); ok(await page.evaluate(() => window.__bar.state().event === 'gloria' && window.__bar.state().show.id === 'gloria'), name + ': Gloria is not on tonight');
    ok(await page.evaluate(() => /Talent/.test(document.getElementById('hireCard').textContent) && !document.getElementById('hireBtn').disabled), name + ': an act cannot be hired'); await click('#hireBtn'); ok(await is(() => !!window.__bar.state().act), name + ': the act was not hired');
    /* she comes in, plays, and the card says so */
    await page.evaluate(() => { window.__bar.auto(true); window.__bar.scale(6); }); ok(await is(() => { const g = window.__bar.gig(); return !!g && g.playing && g.who === 'gloria'; }), name + ': Gloria never sat down to play');
    await toShop(); ok(await page.evaluate(() => /Gloria Vance played/.test(document.getElementById('resFeats').textContent) && document.getElementById('resFeats').textContent.includes('$' + window.__bar.ctx().cfg.events.gloria.cost)), name + ': the night card does not say who played');
    await lock(); await click('#decoTabs button[data-top="staff"]'); await is(() => !!document.querySelector('[data-who="act"]')); await click('[data-who="act"]'); ok(await is(() => document.querySelectorAll('.gig').length === 7), name + ': no nights to tick'); const was = await page.evaluate(() => window.__bar.state().act.days.length), sm = await page.evaluate(() => [...document.querySelectorAll('.gig')].filter(b => { const q = b.getBoundingClientRect(); return q.width < 43.9 || q.height < 43.9; }).length); ok(!sm, name + ': a night is too small to tick');
    await click('.gig:not(.on)'); ok(await is((n) => window.__bar.state().act.days.length === n + 1, was), name + ': ticking a night did nothing');
    /* a house act's photo comes off the wall, waits under Put away, and goes up again for nothing */
    {
      await page.evaluate(b => window.__bar.load(b), { ...spec, act: null, layout: { ...spec.layout, items: [...spec.layout.items, { uid: 9, id: 'frame', wall: 'b', at: 6.5, fin: 'gloria' }] } }); await page.evaluate(() => { const S = window.__bar.state(), m = window.__bar.ctx().map, f = S.layout.items.find(o => o.id === 'frame'), w = m.wallSlots.find(w => !S.layout.items.some(o => o !== f && o.wall === w.wall && o.at === w.at)); f.wall = w.wall; f.at = w.at; });
      await toShop(); await lock(); const spent = await page.evaluate(() => window.__bar.state().spent); await click('#decoTabs button[data-top="furnish"]'); await click('#decoSub button[data-tab="wall"]'); ok(await is(() => !!document.querySelector('#decoList [data-own="9"]')), name + ': the photo on the wall is not on the Walls page'); await click('#decoList [data-own="9"]');
      ok(await is(() => !!document.querySelector('[data-act="stow"]') && !document.querySelector('[data-act="sell"],[data-act="another"]')), name + ': the photo\'s page has no way to put it away');
      await click('[data-act="stow"]'); ok(await is(() => { const L = window.__bar.state().layout; return !L.items.some(o => o.id === 'frame') && L.away.some(o => o.id === 'frame' && o.fin === 'gloria'); }), name + ': the photo was not put away');
      ok(await is(() => { const b = document.querySelector('#decoList [data-kept="frame:gloria"]'); return !!b && b.getBoundingClientRect().height >= 44; }), name + ': a photo put away is not on the Walls page'); await page.waitForTimeout(500); await click('[data-kept="frame:gloria"]'); await is(() => !!document.querySelector('[data-act="place"]')); await page.waitForTimeout(300); await click('[data-act="place"]'); ok(await is(() => { const s = document.querySelector('#slots .slot'); if (s) s.click(); return !!s; }), name + ': nowhere to hang the photo again');
      ok(await is((n) => { const S = window.__bar.state(); return S.spent === n && S.layout.items.some(o => o.id === 'frame' && o.fin === 'gloria') && !S.layout.away.length; }, spent), name + ': the photo did not go up again for nothing');
    }
    notes.push(name + ': an act booked, an act hired, seven nights to tick, and a dog with a name');
  }

  ok(!errors.length, name + ': console errors: ' + errors.slice(0, 5).join(' | '));
  await context.close();
}
/* the change from the room to the pour and back, on a slow phone (view-switch.mjs) */
if (does('switch')) await viewSwitch({ browser, base, ok, notes });
if (does('originals')) await originals({ browser, base, ok, notes }).then(() => maker({ browser, base, ok, notes }));
if (does('early')) await early({ browser, base, ok, notes });
if (does('choice')) await choice({ browser, base, ok, notes });
if (does('crew')) await crew({ browser, base, ok, notes });
await browser.close(); await s.close();
for (const n of notes) console.log('  ' + n);
if (problems.length) { console.error('\nRun The Pub browser check: ' + problems.length + ' problem(s)'); for (const p of problems) console.error('  ' + p); process.exit(1); }
console.log('Run The Pub browser check, ' + parts.join(', ') + ': ok.');
