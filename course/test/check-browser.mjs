#!/usr/bin/env node
/* Run The Course in a real browser: a whole shift, on a phone and a desktop.
 *
 *   node course/test/check-browser.mjs
 *
 * Chromium, 390x844 and 1440x900, against test/serve.mjs (the real save
 * route over an in-memory database). It holds what only a browser can:
 *
 *   it boots straight into day 1 with no console error and no guide open
 *   one thumb plays it: a drag walks, a tap travels, WASD on a desktop,
 *   walking into the cart rides it and Leave gets out
 *   a place's pad opens its card
 *   a whole day, played by the goal line bot (serve, then spend after hours, then end the day), ends on the day's card
 *   under 150 draw calls and 100,000 triangles with the real models in, every control 44 by 44
 *   what it takes to start playing is under 2 MB and under 3 s on a 4G link;
 *   the model packs load behind that and are counted apart
 *   a guest's course is on the device; a refresh mid-shift picks the day up where it was
 *   a guest's shift sends nothing; a signed in shift is filed once, and a
 *   second device gets the course
 *
 * The frame rate on a real phone is not something a headless software
 * renderer can say. The page reports its own (?debug), for a person to read. */
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';
import { checkInstalled } from './check-installed.mjs';
import { unstaffed } from './crews.mjs';   // a course that fills the jobs a section needs itself. A new one starts with three people in training, and the sections about them use sim.newCourse
const require = createRequire(import.meta.url);
let chromium = null;
try { ({ chromium } = require('playwright')); }
catch (_) { for (const p of ['/opt/node22/lib/node_modules/playwright', '/root/node-tools/node_modules/playwright']) { try { ({ chromium } = require(p)); break; } catch (e) {} } }
if (!chromium) { console.error('playwright is not installed'); process.exit(2); }

const problems = [], notes = [];
const ok = (cond, what) => { if (!cond) problems.push(what); return cond; };
const s = await serve(0);
const base = 'http://localhost:' + s.port + '/course/';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function open(ctxOpts, { signedAs = null, throttle = false, url = base, device = null, homeFirst = false, slow = 1 } = {}) {
  const context = await browser.newContext({ serviceWorkers: 'block', ...ctxOpts });   // a phone that will not have a worker plays all the same. check-installed.mjs has the worker
  const page = await context.newPage();
  const errors = [], sizes = { bytes: 0, art: 0, paint: 0, files: [], pending: [] };
  page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e.message)));
  /* the model packs load behind the game: they are counted apart from what it takes to start playing */
  /* so are the painted pictures of the world and its people (course/art/world, course/art/people). The game plays without
     them, on the shapes made in code, and asks for them only once its first tick has lifted the loading screen: the home
     screen starts them (render.js preload) so they are up by the time Play is pressed. They have a budget of their own. */
  /* Reading a response's body is itself a round trip to the browser, so a size lands a moment after
     the page already has the file. Every read is kept in `pending`, and settle() waits for them
     before a size is trusted. Without that the packs were once counted as 0 bytes on a busy runner. */
  page.on('response', r => { sizes.pending.push((async () => { try { const b = await r.body(), u = r.url().replace(/^https?:\/\/[^/]+/, ''); if (/\/course\/models\//.test(u)) sizes.art += b.length; else if (/\/course\/art\/(world|people)\//.test(u)) sizes.paint += b.length; else { sizes.bytes += b.length; sizes.files.push([u, b.length]); } } catch (e) {} })()); });
  sizes.settle = async () => { let n = -1; while (n !== sizes.pending.length) { n = sizes.pending.length; await Promise.all(sizes.pending); } };
  /* the sign in scripts and the CDN are not this game's to test; a stand-in says who is signed in */
  await page.route(/cdn\.jsdelivr\.net|supabase\.co|\/arcade\/auth(-ui)?\.js/, r => r.abort());
  await page.addInitScript(id => {
    const st = { ready: true, resolved: true, signedIn: !!id, userId: id, name: id ? 'Tester' : null };
    window.RTG_AUTH = { state: () => st, token: () => (id ? 'token-' + id : null), onChange(f) { f(st); }, boot() {} };
  }, signedAs);
  /* a course already on this device (written once, before the page's own scripts) */
  if (device) await page.addInitScript(v => { if (!localStorage.getItem('rtc_course_v1')) localStorage.setItem('rtc_course_v1', v); }, JSON.stringify(device));
  if (throttle) {
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 9e6 / 8, uploadThroughput: 1.5e6 / 8 });
  }
  if (slow > 1) await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: slow });
  /* the account's answer lands just after the home screen is up, so its question opens over it */
  if (homeFirst) await page.route(/\/api\/course\/state/, async r => { await page.waitForFunction(() => !document.getElementById('home').hidden, null, { timeout: 20000 }).catch(() => {}); await r.continue().catch(() => {}); });
  const t0 = Date.now();
  await page.goto(url, { waitUntil: 'commit' });
  /* playing, or asking which course to keep (that question pauses the game until it is answered) */
  await page.waitForFunction(() => window.__course && window.__course.state() && (window.__course.state().tick > 0 || document.getElementById('which').classList.contains('on')), null, { timeout: 30000 });
  const bootMs = Date.now() - t0, asks = () => page.waitForFunction(() => document.getElementById('which').classList.contains('on'), null, { timeout: 30000 });
  if (homeFirst) await asks();
  /* a fresh launch opens on the home screen: Play goes into the day */
  /* (a question about which course to keep sits over it, and is answered first) */
  const home = await page.evaluate(() => { const h = document.getElementById('home'); return !!h && !h.hidden && !document.getElementById('which').classList.contains('on'); });
  /* (the question can also land while Play is being pressed: then it is the caller's to answer, and the answer goes into the day) */
  if (home && await Promise.race([page.click('#homePlay').then(() => true)].concat(signedAs ? asks().then(() => false) : []).map(p => { p.catch(() => {}); return p; }))) await page.waitForFunction(() => document.getElementById('home').hidden, null, { timeout: 5000 });
  return { context, page, errors, sizes, bootMs, home };
}
/* the result is left by a press made once it can be read, as a player does: `fresh` is the page's own word that it cannot be yet. (A press before that does nothing, and
   the click used to wait only because the buttons were switched off by a style) */
const leaveResult = async (page, sel) => { await page.waitForFunction(() => !document.getElementById('results').classList.contains('fresh'), null, { timeout: 15000 }); await page.click(sel); };
const sum = page => page.evaluate(() => window.__course.summary());
/* the one button opens Your course, a page with the tab bar under it: a tab (build, staff, records, you) or the Map is one tap from there */
/* nothing is still on its way in, out or back: the page's own animations say so. A slow machine starts a move late, so a place read a fixed time
   after it is read halfway (CI, 2026-12-24: the card's place was taken on the bounce of its way in, 4 px high). What comes to rest wrong still fails */
const atRest = page => page.waitForFunction(() => !document.querySelector('.veil.out') && !document.getAnimations().some(a => a.playState === 'running' && a.effect.target && a.effect.target.matches('.card,#tabs')), null, { timeout: 8000 }).catch(() => {});
const tabAt = t => '#tabs [data-tab="' + t + '"]';
const viaMenu = async (page, to) => { await page.click('#menuBtn'); await page.waitForSelector('#manage.on', { timeout: 5000 }); await page.waitForTimeout(420); await page.click(to === 'mapBtn' ? '#mapBtn' : tabAt(to)); };
/* the one line: what it reads, once it reads something like this */
const lineSays = (page, re, ms) => page.waitForFunction(q => { const t = document.getElementById('goalText').textContent; return new RegExp(q).test(t) ? t : false; }, re.source, { timeout: ms || 8000 }).then(h => h.jsonValue()).catch(() => '');
/* THE DAY'S RESULT (2026-12-24): the whole screen, everything it has always said, one orange button, and a choice is the only way out */
const resultSays = page => page.evaluate(() => {
  const $ = id => document.getElementById(id), C = window.__course, S = C.state(), W = innerWidth, H = innerHeight, v = $('results').getBoundingClientRect(), whole = $('wholeDay'), has = id => whole.contains($(id)), seen = e => !!e && !e.hidden && e.getClientRects().length > 0;
  const foot = $('afterBtn').parentElement.getBoundingClientRect(), card = document.querySelector('#results .card'), cut = [];
  /* what is on the front is all on the screen, none of it under the buttons, and no words run out of their box */
  for (const id of ['resTitle', 'resStars', 'resTake', 'resCash', 'resGoal', 'resNextGoal', 'resCause', 'resLesson', 'resBad', 'wholeBtn', 'afterBtn', 'nextDay']) { const e = $(id); if (!seen(e)) continue; const q = e.getBoundingClientRect(), by = /afterBtn|nextDay/.test(id) ? H : foot.top + 1; if (q.top < 0 || q.left < 0 || q.right > W || q.bottom > by || e.scrollWidth > e.clientWidth + 1 && e.clientWidth) cut.push(id + ' ' + [q.top, q.bottom, by].map(Math.round)); }
  return { full: v.width === W && v.height === H, cut, wide: card.scrollWidth > card.clientWidth + 1,
    front: { title: $('resTitle').textContent, stars: $('resStars').children.length, cash: $('resCash').textContent, goal: $('resGoal').textContent, next: seen($('resNextGoal')) && $('resNextGoal').textContent, cause: seen($('resCause')) && $('resCause').textContent, lesson: seen($('resLesson')) && $('resLesson').textContent, whole: $('wholeBtn').textContent },
    is: { no: S.no, goal: S.goal, cash: S.tally.fees - S.tally.refunds + S.tally.tips + S.tally.extras, lesson: C.lesson() && C.lesson().text },
    orange: [...document.querySelectorAll('#results button')].filter(b => b.offsetParent && getComputedStyle(b).backgroundColor === 'rgb(200, 72, 0)').map(b => b.id), thumb: ['afterBtn', 'nextDay'].every(id => $(id).getBoundingClientRect().top > H / 2 && $(id).offsetHeight >= 44),
    folded: whole.hidden, inside: ['resWhy', 'paperHead', 'paperSub', 'resScene', 'resBoard', 'resRec', 'resClub', 'resRows', 'resCarts', 'resGreens', 'resSaid', 'resReg', 'resFee', 'resNext', 'resSave', 'shareBtn'].filter(id => !has(id)),
    paper: !!$('paperHead').textContent, tiles: $('resRows').children.length, fee: !!$('resFee').querySelector('input'), x: document.querySelectorAll('#results .x').length };
});
const resultOk = (q, at) => { const won = q.is.cash >= q.is.goal, usd = n => '$' + n.toLocaleString('en-US');
  ok(q.full && !q.cut.length && !q.wide && q.thumb, at + ': the result should have the whole screen, with nothing cut off and both buttons by the thumb: ' + JSON.stringify(q));
  ok(q.front.title === 'Day ' + q.is.no + (won ? ' won' : ' lost') && q.front.stars === 5 && q.front.cash === usd(q.is.cash) && q.front.goal.startsWith('Goal ' + usd(q.is.goal)) && (q.front.lesson || null) === (q.is.lesson || null) && (won || q.front.cause || q.front.lesson) && /^The whole day/.test(q.front.whole), at + ': the front of the result should say the day, its cash, its goal and the lesson, in the day\'s own numbers: ' + JSON.stringify([q.front, q.is]));
  ok(q.orange.length === 1 && /^(afterBtn|nextDay)$/.test(q.orange[0]) && !q.x, at + ': one orange button on the result, and no cross: ' + JSON.stringify([q.orange, q.x]));
  ok(q.folded && !q.inside.length && q.paper && q.tiles >= 9 && q.fee, at + ': The whole day should be folded and hold everything it did: ' + JSON.stringify([q.folded, q.inside, q.paper, q.tiles, q.fee])); };
/* WHAT THE EVENING'S PRICES STAND ON: the gold of each against the picture round it, and the words on it against the gold. The lowest of each, WCAG's way */
const priceContrast = async page => {
  const at = await page.evaluate(() => { const l = [...document.querySelectorAll('.price.on')].map(e => { const b = e.querySelector('b'), q = b.getBoundingClientRect(), k = getComputedStyle(b), s = getComputedStyle(e.querySelector('span')); return { q: [q.left, q.top, q.right, q.bottom], face: k.backgroundColor, ink: k.color, tag: s.backgroundColor, name: s.color }; }); const x = document.createElement('style'); x.id = 'bare'; x.textContent = '.price,#top,#foot,#arrow{opacity:0!important}'; document.head.append(x); return l; });
  await page.waitForTimeout(150); const png = (await page.screenshot({ scale: 'css' })).toString('base64');
  return page.evaluate(async ([at, png]) => { document.getElementById('bare').remove(); const im = new Image(); im.src = 'data:image/png;base64,' + png; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, L = (r, g, b) => 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b), of = s => L(...s.match(/\d+/g).map(Number)), k = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const out = at.map(t => { const [l, u, r, d] = t.q.map(Math.round), m = 10, w = r - l + 2 * m, h = d - u + 2 * m, px = x.getImageData(l - m, u - m, w, h).data; let s = 0, n = 0; for (let i = 0; i < w * h; i++) { const X = i % w, Y = i / w | 0; if (X >= m && X < w - m && Y >= m && Y < h - m) continue; s += L(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]); n++; } return { world: k(of(t.face), s / n), ink: k(of(t.face), of(t.ink)), name: k(of(t.tag), of(t.name)) }; });
    return { n: out.length, world: Math.min(...out.map(o => o.world)), words: Math.min(...out.map(o => Math.min(o.ink, o.name))) }; }, [at, png]);
};
const dusk = (page, v) => page.waitForFunction(v => window.__course.info().dusk === v, v, { timeout: 60000 }).then(() => true, () => false);
async function playShift(page) {
  await page.evaluate(() => { window.__course.auto(true); window.__course.scale(16); });
  /* the bot serves the day, spends after hours and ends it; the day's card is up from the close */
  await page.waitForFunction(() => window.__course.summary().ended && document.getElementById('results').classList.contains('on'), null, { timeout: 180000 });
  await page.waitForFunction(() => !/^(Saving\.?|)$/.test(document.getElementById('resSave').textContent.trim()), null, { timeout: 15000 });
  /* the card's big numbers count up from nothing: read them once they have arrived at the day's own figures, not on the way */
  const tiles = () => page.evaluate(() => { const v = k => { const t = [...document.querySelectorAll('#resRows .tile')].find(q => q.querySelector('.k').textContent === k); return t ? +t.querySelector('.v').textContent.replace(/[^0-9.-]/g, '') : null; }, t = window.__course.state().tally;
    return { cash: v('Cash earned'), rounds: v('Rounds played'), is: { cash: t.fees - t.refunds + t.tips + t.extras, rounds: t.rounds } }; });
  let seen = await tiles(); for (let i = 0; i < 60 && (seen.cash !== seen.is.cash || seen.rounds !== seen.is.rounds); i++) { await page.waitForTimeout(150); seen = await tiles(); }
  ok(seen.cash === seen.is.cash && seen.rounds === seen.is.rounds, 'the results card did not settle on the day\'s own numbers: ' + JSON.stringify(seen));
}

for (const [name, vp] of [['phone 390x844', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['desktop 1440x900', { viewport: { width: 1440, height: 900 } }]]) {
  const phone = !!vp.isMobile;
  const { context, page, errors, sizes, bootMs } = await open(vp, { throttle: phone });
  await sizes.settle();
  if (phone) {
    notes.push('to start playing: ' + (sizes.bytes / 1024).toFixed(0) + ' KB in ' + sizes.files.length + ' files, playable in ' + bootMs + ' ms on a 9 Mbps link with 150 ms latency');
    ok(sizes.bytes < 2e6, name + ': what it takes to start playing is ' + sizes.bytes + ' bytes, over 2 MB');
    /* 3 s is the target. A CI runner draws with a software renderer on two shared cores, so its
       start says little about a phone: there the limit is 6 s, and the 3 s is held on a dev machine. */
    const limit = process.env.CI ? 6000 : 3000;
    ok(bootMs < limit, name + ': playable in ' + bootMs + ' ms, over ' + limit / 1000 + ' s on 4G');
    const cdp = await context.newCDPSession(page); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  }
  /* the art lands behind the game and must not break it; from here on the check plays with the real models */
  const art = await page.evaluate(() => window.__course.art);
  await sizes.settle();
  ok(art === true, name + ': the model packs did not load');
  if (phone) { notes.push('the painted pictures: ' + (sizes.paint / 1024).toFixed(0) + ' KB, asked for after the game is playable'); ok(sizes.paint < 3e6, name + ': the painted pictures are ' + sizes.paint + ' bytes, over 3 MB'); }
  if (phone) { notes.push('the model packs: ' + (sizes.art / 1024).toFixed(0) + ' KB, loaded after the game is playable'); ok(sizes.art > 0 && sizes.art < 2.2e6, name + ': the model packs are ' + sizes.art + ' bytes'); }
  /* straight into day 1: no guide, no card, the goal line says what to do */
  const first = await page.evaluate(() => ({ menu: !!document.querySelector('.veil.on') || getComputedStyle(document.getElementById('tabs')).visibility !== 'hidden', how: document.getElementById('how').hidden,
    results: document.getElementById('results').classList.contains('on'), goal: document.getElementById('goalText').textContent, day: document.getElementById('dayLabel').textContent,
    robots: document.querySelector('meta[name=robots]').content, title: document.title }));
  ok(!first.menu && first.how && !first.results, name + ': something opened by itself on the first screen');
  /* day one opens on golfers and a staff that runs, not on a chore (the owner, 2026-12-03 and 2026-12-24): the line says who is there, then offers the first
     place to help, with the ring and the dots, and nobody has to go. It is the one line: no guide says it */
  const crew1 = await page.evaluate(() => { const S = window.__course.state(); return { staff: Object.keys(S.staff).sort().join(), raw: Object.values(S.crew).every(c => c.raw), first: S.crew.clerk.name.split(' ')[0] }; });
  ok(crew1.staff === 'clerk,greenskeeper,starter' && crew1.raw && !/mower/i.test(first.goal) && first.goal.includes(crew1.first), name + ': day one should open with three people in training, and the line should name the one at the desk: ' + JSON.stringify([crew1, first.goal]));
  /* the stick is shown where a thumb goes, takes no taps, and has no words or box of its own: it is not a guide */
  const hint = () => page.evaluate(() => { const h = document.getElementById('stickHint'), c = getComputedStyle(h); return { on: c.display !== 'none', taps: c.pointerEvents, text: h.textContent }; });
  /* a finger's stick, and only a finger's: a mouse has its own pointer to look at, so on a desktop neither the hint nor the stick is drawn */
  const finger = !!vp.hasTouch;
  await page.waitForFunction(() => getComputedStyle(document.getElementById('stickHint')).display !== 'none', null, { timeout: 5000 }).catch(() => {});
  { const q = await hint(); ok(q.on === finger && q.taps === 'none' && q.text === '', name + ': day one should show the stick before the first drag to a finger, never to a mouse, and take no taps: ' + JSON.stringify(q)); }
  ok(first.day === 'Day 1', name + ': not day 1');
  ok(/noindex/.test(first.robots), name + ': the page is not noindexed');
  const offer = await lineSays(page, / is slow\. Stand at Check in to help\.$/, 20000), sentTo = await page.evaluate(() => { const g = window.__course.goal(), at = window.__course.ctx().map.counter; return g.x === at.x && g.y === at.y; });
  ok(offer && sentTo, name + ': with the first golfers at the desk the line should offer it to the player: "' + offer + '"');
  /* standing there takes it over, at your own speed */
  const took = await page.evaluate(async () => { const S = window.__course.state(), at = window.__course.ctx().map.counter, was = [S.player.x, S.player.y], cash = S.tally.fees, t = S.tick; S.player.x = at.x; S.player.y = at.y; let said = ''; for (let i = 0; i < 400 && S.tally.fees === cash; i++) { await new Promise(r => setTimeout(r, 30)); if (/^You have it\./.test(document.getElementById('goalText').textContent)) said = document.getElementById('goalText').textContent; } const secs = (S.tick - t) / 10; S.player.x = was[0]; S.player.y = was[1]; return { secs, said, paid: S.tally.fees - cash }; });
  ok(took.paid > 0 && took.secs < 4 && took.said.includes(crew1.first), name + ': standing at the desk should take the job over and check them in at your speed: ' + JSON.stringify(took));

  /* one thumb: a drag walks, a tap travels */
  const before = await page.evaluate(() => ({ x: window.__course.state().player.x, y: window.__course.state().player.y }));
  const cx = vp.viewport.width / 2, cy = vp.viewport.height / 2;
  /* the view is turned 45 degrees (render.js YAW), so left on the SCREEN is south west on the ground: x and y fall together.
     Nothing to walk into that way, however slow the machine (the cart is parked to the east) */
  const touch = finger ? await page.context().newCDPSession(page) : null, send = (type, x) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: cy }] });
  if (finger) { await send('touchStart', cx); for (const d of [15, 30, 45, 60]) await send('touchMove', cx - d); } else { await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx - 60, cy, { steps: 4 }); }
  ok(await page.evaluate(() => getComputedStyle(document.getElementById('stick')).display) === (finger ? 'block' : 'none'), name + (finger ? ': no joystick under the thumb' : ': a joystick was drawn for a mouse'));
  ok(!(await hint()).on, name + ': the stick hint did not go at the first drag');
  await page.waitForTimeout(700); if (finger) await send('touchEnd'); else await page.mouse.up(); await page.waitForTimeout(250);
  ok(!(await hint()).on, name + ': the stick hint came back after the first drag');
  const after = await page.evaluate(() => ({ x: window.__course.state().player.x, y: window.__course.state().player.y, dir: window.__course.state().player.dir }));
  ok((before.x - after.x + before.y - after.y) * Math.SQRT1_2 > 1.5 && Math.abs((after.x - before.x) - (after.y - before.y)) * Math.SQRT1_2 < 0.6, name + ': a drag to the left did not walk left on the screen (' + JSON.stringify([before, after]) + ')');
  ok(after.dir === -1, name + ': letting go did not stop');
  /* tap to the left of where the player IS on screen: after a quick walk the camera is still catching up, so the
     middle of the screen is not the player (on a slow machine a tap 80 px left of centre landed east of them) */
  const me = await page.evaluate(() => { const S = window.__course.state(), o = { x: 0, y: 0 }; window.__course.project(S.player.x, S.player.y, o); return o; });
  await page.mouse.click(Math.max(40, me.x - 90), me.y);
  await page.waitForFunction(x => window.__course.state().player.x < x - 1, after.x, { timeout: 5000 }).catch(() => {});
  const tapped = await page.evaluate(() => ({ x: window.__course.state().player.x, y: window.__course.state().player.y }));
  ok(tapped.x < after.x - 1, name + ': a tap did not travel there (' + JSON.stringify([after, tapped, await page.evaluate(() => ({ go: window.__course.state().player.go, gx: window.__course.state().player.gx, mode: window.__course.state().player.mode, place: document.getElementById('place').classList.contains('on') }))]) + ')');
  if (!phone) {
    await page.keyboard.down('KeyW'); await page.waitForFunction(y => window.__course.state().player.y > y + 1, tapped.y, { timeout: 5000 }).catch(() => {}); await page.keyboard.up('KeyW');
    const w = await page.evaluate(() => window.__course.state().player.y);
    ok(w > tapped.y + 1, name + ': W did not walk up the screen');
  }
  /* the cart: walk in, ride, Leave */
  await page.evaluate(() => { const c = window.__course, S = c.state(); S.player.x = S.cart.x - 2.1; S.player.y = S.cart.y - 2.1; });   // stand beside the cart, down the screen's left (the check's shortcut, not a command): D walks right on the screen, into it
  await page.keyboard.down('KeyD'); await page.waitForFunction(() => window.__course.state().player.mode === 'cart', null, { timeout: 5000 }).catch(() => {}); await page.keyboard.up('KeyD');
  ok((await sum(page)).mode === 'cart', name + ': walking into the cart did not ride it');
  ok(await page.evaluate(() => getComputedStyle(document.getElementById('leave')).display) === 'block', name + ': no Leave button in the cart');
  await page.click('#leave'); await page.waitForTimeout(300);
  ok((await sum(page)).mode === 'walk', name + ': Leave did not get out of the cart');

  /* a place's pad opens its card: stand on the clubhouse's and it comes up, with nothing bought by standing */
  await page.evaluate(() => { const c = window.__course, S = c.state(), at = c.ctx().map.places.clubhouse; S.player.x = at.x; S.player.y = at.y; S.player.go = false; S.player.dir = -1; });   // the check's shortcut to the pad
  await page.waitForFunction(() => document.getElementById('place').classList.contains('on'), null, { timeout: 5000 }).catch(() => {});
  const card = await page.evaluate(() => { const at = document.querySelector('#place .card').getBoundingClientRect(), tall = at.height / innerHeight; document.getElementById('placeMore').click();
    return { on: document.getElementById('place').classList.contains('on'), title: document.getElementById('placeTitle').textContent, level: document.getElementById('placeLv').textContent, buy: [document.getElementById('placeBuy').textContent, document.getElementById('placeBuy').disabled], gains: document.querySelectorAll('#placeGains .gain').length, tall,
      rows: [...document.querySelectorAll('#placeList h3')].map(x => x.textContent), buttons: [...document.querySelectorAll('#placeList button')].map(b => [b.textContent, b.disabled, Math.round(b.getBoundingClientRect().height)]), orange: [...document.querySelectorAll('#place button')].filter(b => getComputedStyle(b).backgroundColor === 'rgb(200, 72, 0)').length, spent: window.__course.state().tally.spent }; });
  ok(card.on && card.title === 'Clubhouse', name + ': standing on the clubhouse pad did not open its card: ' + JSON.stringify(card));
  /* it leads with its own level, what that changes, and what it still needs. Under More here: Getting around, the next chapter (locked on day 1), a tournament (not until its day) and decor (after hours only), nothing affordable, every button a thumb's size */
  ok(/^Level 1/.test(card.level) && card.buy[1] && /^\$\d+ more to level up$/.test(card.buy[0]) && card.gains > 0 && card.rows.length === 4 && /^Getting around · /.test(card.rows[0]) && card.rows[1] === 'Go Public' && /^Locked/.test(card.buttons[1][0]) && /^Host the /.test(card.rows[2]) && /^Soon/.test(card.buttons[2][0]) && card.rows[3] === 'Decorate the course' && card.buttons.every(b => b[1] && b[2] >= 44) && card.orange <= 1,
    name + ': the clubhouse card should lead with its level and hold Getting around, a locked Go Public and a tournament not yet open, none affordable on day 1: ' + JSON.stringify(card));
  if (phone) ok(card.tall <= 0.5, name + ': the clubhouse card is ' + Math.round(card.tall * 100) + '% of the screen before More here');
  ok(card.spent === 0, name + ': standing on a pad spent money');
  await page.click('#closePlace');
  ok(await page.evaluate(() => !document.getElementById('place').classList.contains('on')), name + ': the card did not close');

  /* every control is at least 44 by 44 */
  await page.click('#menuBtn'); await page.waitForTimeout(420);
  /* the one button's page: the clock and the tee times, the Map, the way back to the day, and the five tabs */
  const mine = await page.evaluate(() => { const q = document.getElementById('manage'), see = e => e && e.offsetParent !== null; return { on: q.classList.contains('on'), gone: ['mapBtn', 'clock', 'dayLabel', 'manBack', 'closeManage'].filter(id => !see(document.getElementById(id)) || !q.contains(document.getElementById(id))), tabs: [...document.querySelectorAll('#tabs button')].map(b => b.textContent).join(), clock: document.getElementById('clock').textContent, rows: document.getElementById('manRows').textContent }; });
  ok(mine.on && !mine.gone.length && mine.tabs === 'Course,Build,Staff,Records,You' && /^\d+:\d\d$/.test(mine.clock) && /Next golfers/.test(mine.rows), name + ': the one button should open a page with the Map, the clock, the tee times, a way back and the tabs: ' + JSON.stringify(mine));
  const under44 = () => page.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.offsetParent !== null && !b.closest('#debug')).map(b => { const r = b.getBoundingClientRect(); return [b.id || b.textContent, Math.round(r.width), Math.round(r.height)]; }).filter(v => v[1] < 44 || v[2] < 44));
  { const few = await under44(); ok(few.length === 0, name + ': controls under 44 px on Your course: ' + JSON.stringify(few)); }
  await page.click(tabAt('you')); await page.waitForTimeout(100);
  const small = await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.offsetParent !== null && !b.closest('#debug,.veil.out')).map(b => { const r = b.getBoundingClientRect(); return [b.id || b.textContent, Math.round(r.width), Math.round(r.height)]; }).filter(v => v[1] < 44 || v[2] < 44));
  ok(small.length === 0, name + ': controls under 44 px: ' + JSON.stringify(small));
  ok(await page.evaluate(() => document.getElementById('how').hidden), name + ': the guide is open without its button');
  /* a shared picture never shows a blocked course name on the gate sign; the player's own sign comes back after */
  if (phone) {
    const sg = await page.evaluate(async () => { const S = window.__course.state(), was = S.brand.name; S.brand.name = 'Sh1t Creek'; const r = await window.__course.capture(); S.brand.name = was; return r; });
    ok(sg && !/sh1t|shit/i.test(sg.captured) && sg.gate === 'Sh1t Creek', name + ': the share capture put a blocked name on the gate sign, or did not put the sign back: ' + JSON.stringify(sg));
  }
  /* You fits a phone screen without scrolling */
  if (phone) { const fit = await page.evaluate(() => { const c = document.querySelector('#youPage .card'); return [c.scrollHeight, c.clientHeight]; }); ok(fit[0] <= fit[1] + 1, name + ': You scrolls on a phone (' + fit + ')'); }
  await page.click('#howBtn'); ok(await page.evaluate(() => !document.getElementById('how').hidden), name + ': How to play did not open');
  /* Records shows every trophy the game has. The wall once stopped at the first Championship trophy: its line of
     text was missing, the painter threw, and the rest never drew. */
  await page.click(tabAt('records'));
  const wall = await page.evaluate(() => [document.querySelectorAll('#recs .trophy').length, window.__course.ctx().cfg.trophies.length, [...document.querySelectorAll('#recs .trophy small')].filter(e => !e.textContent).length]);
  ok(wall[0] === wall[1] && wall[0] > 0 && wall[2] === 0, name + ': the Records wall shows ' + wall[0] + ' of ' + wall[1] + ' trophies, ' + wall[2] + ' with no text');
  await page.click('#closeRecords'); await page.waitForTimeout(300);
  /* a sheet swipes away on a phone (the owner, 2026-12-06): a short drag springs back, a long one closes it, and a
     drag on a list that is scrolled down scrolls the list */
  if (phone) {
    const cdp = await page.context().newCDPSession(page);
    const swipe = async (x, y0, y1) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] });
      for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 + (y1 - y0) * i / 8 }] }); await page.waitForTimeout(40); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(450); await atRest(page);
    };
    const isOn = () => page.evaluate(() => document.getElementById('place').classList.contains('on'));
    await page.evaluate(() => { window.__course.openPlace('clubhouse'); if (document.getElementById('placeList').hidden) document.getElementById('placeMore').click(); }); await page.waitForTimeout(450); await atRest(page);
    const top = await page.evaluate(() => document.querySelector('#place .card').getBoundingClientRect().top);
    await swipe(195, top + 20, top + 80);
    ok(await isOn(), name + ': a short drag closed the card');
    ok(Math.abs(await page.evaluate(() => document.querySelector('#place .card').getBoundingClientRect().top) - top) < 2, name + ': the card did not spring back after a short drag');
    await page.evaluate(() => { document.querySelector('#place .card').scrollTop = 200; });
    if (await page.evaluate(() => document.querySelector('#place .card').scrollTop > 0)) { await swipe(195, top + 200, top + 600); ok(await isOn(), name + ': a drag on a scrolled list closed the card'); await page.evaluate(() => { document.querySelector('#place .card').scrollTop = 0; }); }
    await swipe(195, top + 20, top + 520);
    ok(!(await isOn()), name + ': a swipe down did not close the card');
  }

  /* a refresh mid-shift picks the same day up where it was (the owner, 2026-12-01: auto saving; until then it restarted) */
  /* (what the line said is written down in the page from its start: the line is up for 3 s, and on a busy machine the check could look after it had gone) */
  await page.addInitScript(() => { window.__said = []; addEventListener('DOMContentLoaded', () => { const el = document.getElementById('goalText'); new MutationObserver(() => window.__said.push(el.textContent)).observe(el, { childList: true }); }); });
  const pre = await sum(page);
  await page.reload(); await page.waitForFunction(() => window.__course && window.__course.state() && window.__course.state().tick > 0);
  const re = await sum(page), said = await page.waitForFunction(() => window.__said.find(t => /Picked up where you left off/.test(t)), null, { timeout: 8000 }).then(h => h.jsonValue(), () => '');
  ok(!(await hint()).on, name + ': the stick hint came back after a refresh');
  ok(re.no === pre.no && re.tick >= pre.tick && /Picked up where you left off/.test(said), name + ': a refresh did not pick day ' + pre.no + ' up at tick ' + pre.tick + ' (' + JSON.stringify(re) + ', "' + said + '")');

  /* a whole shift on the goal line alone */
  await playShift(page);
  const res = await page.evaluate(() => ({ title: document.getElementById('resTitle').textContent, rows: [...document.querySelectorAll('#resRows span')].map(x => x.textContent),
    save: document.getElementById('resSave').textContent, goal: document.getElementById('resGoal').getAttribute('aria-label'), folded: document.getElementById('wholeDay').hidden && document.getElementById('wholeDay').contains(document.getElementById('resRows')), front: document.getElementById('resCash').textContent, info: window.__course.info(), tally: window.__course.state().tally,
    stored: JSON.parse(localStorage.getItem('rtc_course_v1')) }));
  ok(/^Day 1 (won|lost)$/.test(res.title), name + ': the results card says "' + res.title + '"');
  for (const label of ['Rounds played', 'Average round', 'Cash earned', 'Tips', 'Star rating', 'Lowest round']) ok(res.rows.includes(label), name + ': the results card has no ' + label);
  ok(/^Goal \$\d+, met$/.test(res.goal) && res.front === '$' + (res.tally.fees - res.tally.refunds + res.tally.tips + res.tally.extras), name + ': the bot missed the day 1 goal, or the card does not say what was earned: ' + res.goal + ' ' + res.front);
  ok(res.folded, name + ': the whole day should be there and folded until it is asked for');
  ok(res.tally.stuck === 0 && res.tally.cutOff === 0, name + ': a group was stuck or cut off');
  ok(res.tally.rounds >= 2, name + ': fewer than two rounds were played');
  ok(res.info.calls < 150 && res.info.triangles < 100000, name + ': over the draw budget: ' + JSON.stringify(res.info));
  ok(/on this device/.test(res.save), name + ': a guest\'s save line says "' + res.save + '"');
  ok(res.stored && res.stored.course.shiftsFiled === 1 && res.stored.queue.length === 1, name + ': the course is not on the device after the shift');
  notes.push(name + ': day 1 ' + res.rows.join(' ').replace(/\s+/g, ' ') + ' · ' + res.info.calls + ' draw calls, ' + res.info.triangles + ' triangles');
  await leaveResult(page, '#nextDay');
  await page.waitForFunction(() => window.__course.state().no === 2 && window.__course.state().tick > 0);
  ok((await sum(page)).no === 2, name + ': Next day did not start day 2');
  ok(errors.length === 0, name + ': console errors: ' + errors.slice(0, 4).join(' | '));
  ok(!s.log.some(l => /shift|state/.test(l)), name + ': a guest sent a save: ' + s.log.join(', '));
  /* Next day is one tap for a person (the owner, 2026-12-06: it took two, and the first looked like nothing happened).
     The bot plays day 2 up to the close and lets go, so the card comes up as it does for a player: paused, not ended. */
  if (phone) {
    await page.evaluate(() => { window.__course.auto(true); window.__course.scale(16); });
    await page.waitForFunction(() => { const C = window.__course, p = C.state().phase, on = p === 'closing' || p === 'after'; if (on) { C.auto(false); C.scale(1); } return on; }, null, { timeout: 180000 });   // the bot lets go in the frame the gates close: a round trip later it could have spent the evening and ended the day
   
    await page.waitForFunction(() => document.getElementById('results').classList.contains('on'), null, { timeout: 120000 });
    ok(!(await sum(page)).ended, name + ': the day had ended before Next day was pressed');
    await page.waitForTimeout(500); await leaveResult(page, '#nextDay');
    const moved = await page.waitForFunction(() => window.__course.state().no === 3 && !document.getElementById('results').classList.contains('on'), null, { timeout: 8000 }).then(() => true, () => false);
    ok(moved, name + ': one press of Next day did not start day 3');
  }
  await context.close();
}

/* signed in: the shift is filed once, by the server's own replay, and a second device gets it */
{
  s.log.length = 0;
  const a = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, { signedAs: 'u1' });
  await a.page.waitForFunction(() => window.__course.store.pending() === 0);
  await playShift(a.page);
  const save = await a.page.evaluate(() => document.getElementById('resSave').textContent);
  ok(/Saved to your account/.test(save), 'signed in: the save line says "' + save + '"');
  ok(s.db.shifts.length === 1 && s.db.shifts[0].verified === 'replay', 'signed in: the server did not file exactly one replayed shift');
  ok(s.log.filter(l => l === 'POST shift').length === 1, 'signed in: the shift was sent ' + s.log.filter(l => l === 'POST shift').length + ' times');
  const mine = await a.page.evaluate(() => window.__course.store.course());
  ok(mine.cash === s.db.courses.get('u1').cash && mine.shiftsFiled === 1, 'signed in: the page\'s course is not the server\'s');
  ok(a.errors.length === 0, 'signed in: console errors: ' + a.errors.slice(0, 4).join(' | '));
  const b = await open({ viewport: { width: 1440, height: 900 } }, { signedAs: 'u1' });
  await b.page.waitForFunction(() => window.__course.state().no === 2, null, { timeout: 10000 }).catch(() => {});
  const there = await b.page.evaluate(() => ({ no: window.__course.state().no, cash: window.__course.state().cash0 }));
  ok(there.no === 2 && there.cash === mine.cash, 'a second device did not get the course: ' + JSON.stringify(there));
  notes.push('signed in: one POST shift, filed by replay, and a second device opened on day 2 with $' + there.cash);
  await a.context.close(); await b.context.close();
}

/* A LOST ANSWER (2026-12-24): the server files day 1 and the phone never hears, then day 2 is finished with no signal. Back online both days are
   on the account once, nothing is asked, and You says it is saved. */
{
  const shifts = () => s.db.shifts.filter(x => x.uid === 'u-lost').map(x => x.no), w = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, { signedAs: 'u-lost' });
  const asked = () => w.page.evaluate(() => document.getElementById('which').classList.contains('on')), line = () => w.page.evaluate(() => document.getElementById('resSave').textContent);
  await w.page.waitForFunction(() => window.__course.store.where() === 'account', null, { timeout: 10000 });
  await w.page.route(/\/api\/course\/shift/, async r => { await r.fetch(); await r.abort(); });   // it gets there, and the answer does not come back
  await playShift(w.page);
  const one = { line: await line(), filed: shifts(), pending: await w.page.evaluate(() => window.__course.store.pending()) };
  ok(/It will send when you are back online/.test(one.line) && one.filed.join() === '1' && one.pending === 1, 'a lost answer: day 1 should be on the server and still waiting on the phone: ' + JSON.stringify(one));
  await w.page.unroute(/\/api\/course\/shift/); await w.page.route(/\/api\/course\//, r => r.abort());
  await w.page.evaluate(() => { window.__course.auto(false); window.__course.scale(1); }); await leaveResult(w.page, '#nextDay'); await w.page.waitForFunction(() => window.__course.state().no === 2 && !window.__course.summary().ended, null, { timeout: 15000 });
  await playShift(w.page);
  const two = { line: await line(), filed: shifts(), pending: await w.page.evaluate(() => window.__course.store.pending()), asked: await asked() };
  ok(/It will send when you are back online/.test(two.line) && two.filed.join() === '1' && two.pending === 2 && !two.asked, 'a lost answer: day 2 should wait on the phone behind day 1: ' + JSON.stringify(two));
  const mine = await w.page.evaluate(() => window.__course.store.course());
  await w.page.unroute(/\/api\/course\//); await w.page.reload({ waitUntil: 'commit' });
  await w.page.waitForFunction(() => window.__course && (/saved to your account/.test(document.getElementById('acct').textContent) || document.getElementById('which').classList.contains('on')), null, { timeout: 30000 }).catch(() => {});
  const back = { asked: await asked(), filed: shifts(), ...await w.page.evaluate(() => ({ acct: document.getElementById('acct').textContent, where: window.__course.store.where(), pending: window.__course.store.pending(), cash: window.__course.store.course().cash, day: window.__course.store.course().shiftsFiled, old: window.__course.store.backups().length })) };
  ok(!back.asked && back.filed.join() === '1,2' && /Your course is saved to your account/.test(back.acct) && back.where === 'account' && back.pending === 0 && back.day === 2 && back.cash === mine.cash && back.cash === s.db.courses.get('u-lost').cash && back.old === 0, 'a lost answer, then an offline day: both should be on the account once, said as saved, with nothing asked: ' + JSON.stringify(back));
  ok(w.errors.length === 0, 'a lost answer: console errors: ' + w.errors.slice(0, 4).join(' | '));
  notes.push('a lost answer: day 1 filed and unheard, day 2 played with no signal, both on the account once and nothing asked');
  await w.context.close();
}

/* MORE PROGRESS IS NEVER OVERWRITTEN BY LESS WITHOUT ASKING (2026-12-02): a device on day 4 signs in to an account on day 1.
   The question comes up and nothing is replaced; choosing the account backs the device's course up first. */
{
  const { CONFIG } = await import('../config.js'), { MAP } = await import('../map.js'), { newCourse } = await import('../sim.js');
  const c = newCourse(CONFIG, MAP, 31337); c.shiftsFiled = 3; c.cash = 777;
  const w = await open({ viewport: { width: 390, height: 844 } }, { signedAs: 'u5', device: { course: c, queue: [], uid: null, lost: false } });
  await w.page.waitForFunction(() => document.getElementById('which').classList.contains('on'), null, { timeout: 10000 }).catch(() => {});
  const asked = await w.page.evaluate(() => ({ on: document.getElementById('which').classList.contains('on'), text: document.getElementById('whichText').textContent, day: window.__course.store.course().shiftsFiled }));
  ok(asked.on && asked.day === 3 && /day 4/.test(asked.text), 'a device ahead of its account was not asked first, or was replaced: ' + JSON.stringify(asked));
  await w.page.evaluate(() => document.getElementById('whichAccount').click());   // the sheet slides in: click its button directly
  ok(await lineSays(w.page, /Your account's course is loaded/), 'choosing the account did not say that its course is loaded');
  await w.page.waitForFunction(() => window.__course.store.course().shiftsFiled === 0, null, { timeout: 5000 }).catch(() => {});
  const after = await w.page.evaluate(() => ({ day: window.__course.store.course().shiftsFiled, backup: window.__course.store.backups().map(b => b.course.shiftsFiled + ':' + b.course.cash) }));
  ok(after.day === 0 && after.backup.includes('3:777'), 'choosing the account did not load it, or did not back the device course up: ' + JSON.stringify(after));
  ok(w.errors.length === 0, 'which course: console errors: ' + w.errors.slice(0, 4).join(' | '));
  notes.push('which course: asked before a day 4 device met a day 1 account; the device course was backed up when the account was chosen');
  await w.context.close();
}

/* AN UNPLAYED ACCOUNT TAKES THE DEVICE'S COURSE (2026-12-22): a guest's two days, signed in to an account opened once and
   never played. A server that cannot do it yet changes nothing and is not called a save; the next open sends it. */
{
  const { CONFIG } = await import('../config.js'), { MAP } = await import('../map.js'), sim = await import('../sim.js'), { makeBot } = await import('../bot.js');
  let c = sim.newCourse(CONFIG, MAP, 4242); const queue = [];
  for (let i = 0; i < 2; i++) {
    const ctx = sim.makeCtx(c, CONFIG, MAP), S = sim.startShift(c, CONFIG, MAP), bot = makeBot();
    while (!S.done) { if (i && S.phase === 'after') { if (!S.posts.seller && S.cash >= CONFIG.recruit.methods[0].cost) sim.command(S, 'buy', 'post', 'seller:sign'); else sim.command(S, 'end'); } else bot(S, ctx); sim.step(S, ctx); }   // the second evening an ad goes out, so the next morning has a hiring agent
    const end = sim.endShift(S, ctx, c); queue.push({ no: end.result.no, v: end.result.v, checksum: end.result.checksum, log: S.log }); c = end.course;
  }
  await s.db.open('u6', 5, unstaffed(CONFIG, MAP, 5).holes.map(h => ({ ord: h.ord, par: h.par, template: 'x', open: h.open, condition: { green: h.green, fairway: h.fairway } })));
  const real = s.db.adopt, shifts = s.db.shifts.length; s.db.adopt = async () => { throw new Error('db 404'); };   // as before supabase/203 is run
  const k = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, { signedAs: 'u6', device: { course: c, queue, uid: null, lost: false } });
  const acct = () => k.page.evaluate(() => ({ where: window.__course.store.where(), acct: document.getElementById('acct').textContent, said: document.getElementById('goalText').textContent, day: window.__course.store.course().shiftsFiled, seed: window.__course.store.course().seed, pending: window.__course.store.pending() }));
  await k.page.waitForFunction(() => document.getElementById('which').classList.contains('on'), null, { timeout: 10000 }).catch(() => {});
  const note = await k.page.evaluate(() => document.getElementById('whichNote').textContent);
  ok(/it is saved to your account/.test(note) && !/stays here only/.test(note), 'adopt: the question does not say the course is saved to the account: "' + note + '"');
  await k.page.evaluate(() => document.getElementById('whichDevice').click());
  const told = await lineSays(k.page, /Not saved to your account yet/);
  const no = await acct();
  ok(/Not saved to your account yet/.test(told) && /2 days are on this device and not in your account yet/.test(no.acct) && no.day === 2 && no.seed === 4242 && no.pending === 2 && s.db.courses.get('u6').seed === 5, 'adopt: a server that could not do it was not told as it is, or cost the device something: ' + JSON.stringify(no));
  s.db.adopt = real; s.log.length = 0;
  await k.page.reload({ waitUntil: 'commit' });
  await k.page.waitForFunction(() => window.__course && window.__course.store.where() === 'account' && /saved to your account/.test(document.getElementById('acct').textContent), null, { timeout: 30000 }).catch(() => {});
  const yes = await acct(), row = s.db.courses.get('u6');
  ok(yes.where === 'account' && /Your course is saved to your account/.test(yes.acct) && yes.day === 2 && yes.pending === 0, 'adopt: the next open did not save the course to the account: ' + JSON.stringify(yes));
  ok(row.seed === 4242 && row.shifts_filed === 2 && row.cash === c.cash && s.db.shifts.length === shifts + 2 && s.db.shifts.slice(-2).every(x => x.verified === 'replay'), 'adopt: the account does not hold the two replayed days');
  ok(s.log.filter(l => l === 'POST adopt').length === 1 && s.log.filter(l => l === 'POST shift').length === 2, 'adopt: it was not one adopt and two days: ' + s.log.join(', '));
  ok(k.errors.length === 0, 'adopt: console errors: ' + k.errors.slice(0, 4).join(' | '));
  /* A SLOW ANSWER IS TOLD TOO, good or bad. This morning a hiring agent walks in within two seconds, and the list once opened over the
     line: whatever the server said after that was behind it. The agent waits until the answer has been read, then comes. */
  for (const [id, works, says] of [['u7', false, /Not saved to your account yet/], ['u8', true, /^Saved to your account/]]) {
    await s.db.open(id, 5, unstaffed(CONFIG, MAP, 5).holes.map(h => ({ ord: h.ord, par: h.par, template: 'x', open: h.open, condition: { green: h.green, fairway: h.fairway } })));
    s.db.adopt = async (...a) => { await new Promise(r => setTimeout(r, 3000)); if (!works) throw new Error('db 404'); return real.apply(s.db, a); };
    const g = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, { signedAs: id, device: { course: c, queue, uid: null, lost: false } });
    await g.page.waitForFunction(() => document.getElementById('which').classList.contains('on'), null, { timeout: 10000 }).catch(() => {});
    await g.page.evaluate(() => { const C = window.__course; window.__agent = false; setInterval(() => { if (C.agent()) window.__agent = true; }, 50); document.getElementById('whichDevice').click(); });
    const heard = await lineSays(g.page, says), at = await g.page.evaluate(() => ({ agent: window.__agent, over: [...document.querySelectorAll('.veil.on')].map(e => e.id), seen: getComputedStyle(document.getElementById('foot')).visibility, line: document.getElementById('goalText').textContent }));
    const came = await g.page.waitForFunction(() => document.getElementById('crew').classList.contains('on'), null, { timeout: 12000 }).then(() => true, () => false);
    ok(heard && at.agent && !at.over.length && at.seen === 'visible' && came, 'adopt: a slow ' + (works ? 'save' : 'refusal') + ' was not said in sight of the player before the hiring agent\'s list, or the list never came: ' + JSON.stringify({ heard, at, came }));
    ok(g.errors.length === 0, 'adopt, slow: console errors: ' + g.errors.slice(0, 4).join(' | '));
    await g.context.close();
  }
  /* THE QUESTION OVER THE HOME SCREEN (2026-12-23): on a slow machine the account's answer lands after the home screen is up. The line is
     covered by it, and the player's answer was never heard: every answer goes into the day, and is said there. */
  for (const [id, btn, works, says] of [['h1', 'whichAccount', true, /Your account's course is loaded/], ['h2', 'whichDevice', true, /^Saved to your account/], ['h3', 'whichDevice', false, /Not saved to your account yet/]]) {
    await s.db.open(id, 5, unstaffed(CONFIG, MAP, 5).holes.map(h => ({ ord: h.ord, par: h.par, template: 'x', open: h.open, condition: { green: h.green, fairway: h.fairway } })));
    s.db.adopt = works ? real : async () => { throw new Error('db 404'); };
    const g = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, { signedAs: id, device: { course: c, queue, uid: null, lost: false }, homeFirst: true, slow: 3 });
    const over = await g.page.evaluate(() => !document.getElementById('home').hidden);
    await g.page.evaluate(b => document.getElementById(b).click(), btn);
    const heard = await lineSays(g.page, says), at = await g.page.evaluate(() => ({ home: !document.getElementById('home').hidden, over: [...document.querySelectorAll('.veil.on')].map(e => e.id), ...window.__course.line() }));
    ok(over && heard && !at.home && !at.over.length, 'which course, over the home screen: the answer to ' + btn + ' was not said in sight of the player: ' + JSON.stringify({ over, heard, at }));
    ok(g.errors.length === 0, 'which course, over the home screen: console errors: ' + g.errors.slice(0, 4).join(' | '));
    await g.context.close();
  }
  s.db.adopt = real;
  notes.push('adopt: an unplayed account took the device\'s course and its two days, after a first try the server could not do');
  await k.context.close();
}

/* ---- TWO CLUBS (the owner, 2026-12-07): the page draws the club you are at, Your clubs shows both, and saying you
   are travelling starts the next morning on the other property ---- */
{
  const { CONFIG } = await import('../config.js'), { MAP } = await import('../map.js'), sim = await import('../sim.js');
  const home = unstaffed(CONFIG, MAP, 77);
  home.tier = 'tour'; home.cash = CONFIG.clubs.landCost + 400000; home.stars = 4.6; home.shiftsFiled = 300; home.days = 300; home.take = 12000; home.records = sim.recordsOf({ tour: CONFIG.clubs.needTour });
  for (const h of home.holes) { h.open = true; home.unlocks['hole_' + h.ord] = 'done'; }
  for (const role in CONFIG.economy.staff) home.staff[role] = 1;   // every desk filled: the manager has a club to run
  /* the night the land is bought: a manager hired, and the move said */
  const at = MAP.places.clubhouse, S0 = sim.startShift(home, CONFIG, MAP), c0 = sim.makeCtx(home, CONFIG, MAP);
  S0.player.x = at.x; S0.player.y = at.y; sim.command(S0, 'buy', 'land', 'links'); sim.command(S0, 'buy', 'gm', 'gm'); sim.command(S0, 'travel', 1); sim.command(S0, 'end');
  while (!S0.done) { if (S0.phase !== 'after') S0.phase = 'after'; sim.step(S0, c0); }
  const links = sim.endShift(S0, c0, home).course;
  ok(links.land === 'links' && links.away && links.away.gm === 1, 'two clubs: the fixture did not move to the Links');
  const t = await open({ viewport: { width: 390, height: 844 } }, { device: { course: links, queue: [], uid: null, lost: false } });
  const there = await t.page.evaluate(() => ({ land: window.__course.state().land, map: window.__course.ctx().map.land, sea: !!window.__course.ctx().map.coast, url: location.search }));
  ok(there.land === 'links' && there.map === 'links' && there.sea, 'two clubs: a course at the Links did not load on the Links: ' + JSON.stringify(there));
  await t.page.evaluate(() => { document.getElementById('menuBtn').click(); document.querySelector('#tabs [data-tab="you"]').click(); });
  const tile = await t.page.evaluate(() => { const b = document.getElementById('clubsBtn'); if (b.hidden) return null; b.click(); return { clubs: document.querySelectorAll('#clubs .club').length, text: document.getElementById('clubs').innerText }; });
  ok(tile && tile.clubs === 2 && /You are here/.test(tile.text) && /General Manager level 1/.test(tile.text) && /Legacy stars: 1/.test(tile.text), 'two clubs: Your clubs did not show both clubs: ' + JSON.stringify(tile));
  await t.page.evaluate(() => document.querySelector('#clubs .btn').click());
  const said = await t.page.evaluate(() => ({ travel: window.__course.state().travel, text: document.querySelector('#clubs .btn').textContent, filed: window.__course.state().log.some(e => e[1] === 'travel') }));
  ok(said.travel === true && /Stay here/.test(said.text) && said.filed, 'two clubs: the travel button did not say it to the sim: ' + JSON.stringify(said));
  await t.page.evaluate(() => document.getElementById('closeDeep').click());
  await playShift(t.page);
  const card = await t.page.evaluate(() => document.getElementById('resClub').innerText);
  ok(/your manager sends \$[1-9][\d,]*\. It arrives in the morning\./.test(card), 'two clubs: the day card did not say what the other club sends, and when: ' + JSON.stringify(card));
  /* Next day: the page comes back on the home land, and the address is clean again */
  await Promise.all([t.page.waitForNavigation({ timeout: 30000 }).catch(() => {}), t.page.evaluate(() => document.getElementById('nextDay').click())]);
  await t.page.waitForFunction(() => window.__course && window.__course.state() && window.__course.state().tick > 0 && window.__course.state().land === 'home', null, { timeout: 40000 }).catch(() => {});
  const back = await t.page.evaluate(() => ({ land: window.__course.state().land, map: window.__course.ctx().map.land, away: (window.__course.store.course().away || {}).land, url: location.search, day: window.__course.state().no }));
  ok(back.land === 'home' && back.map === 'home' && back.away === 'links' && !/land=/.test(back.url) && back.day === links.shiftsFiled + 2, 'two clubs: travelling did not start the next day at the other club: ' + JSON.stringify(back));
  ok(t.errors.length === 0, 'two clubs: console errors: ' + t.errors.slice(0, 4).join(' | '));
  notes.push('two clubs: loaded on the Links, both clubs listed, travel said, the manager sent ' + (card.match(/\$[\d,]+/) || ['?'])[0] + ', next day began at home');
  await t.context.close();
  /* THE SEA IS ONE SEA (2026-12-24, "two blues: north dark, east light"). Patches of open water north and east of the land, and along the two
     lines where the floor's pieces meet, are the same blue to a few steps of 255, with no dark or green line in them: at dawn and after hours
     from close by and from far, and on the Map, in a window tall enough (910) that half the sea once went dark. A glint is paler, so it does not count:
     nor is the low sun's warm one (look.js, water), which is far redder than any sea, where the dark and green lines this is for are not. */
  {
    const w = await open({ viewport: { width: 1440, height: 910 } }, { device: { course: links, queue: [], uid: null, lost: false } });
    await w.page.evaluate(() => window.__course.art); await w.page.waitForFunction(() => window.__course.info().parts.turf > 0, null, { timeout: 30000 }).catch(() => {});
    await w.page.evaluate(() => window.__course.scale(0));
    const water = async (at, name) => {
      await w.page.waitForFunction(() => { const o = {}; window.__course.project(230, 90, o); const k = Math.round(o.x) + ',' + Math.round(o.y), same = window.__sea === k; window.__sea = k; return same && !document.querySelector('.veil.on'); }, null, { timeout: 15000, polling: 500 }).catch(() => {});
      const spots = await w.page.evaluate(at => at.map(([x, y]) => { const o = {}; window.__course.project(x, y, o); return [o.x, o.y]; }), at);
      await w.page.evaluate(() => { const x = document.createElement('style'); x.id = 'bare'; x.textContent = 'body *:not(:has(canvas)):not(canvas){opacity:0!important}'; document.head.append(x); }); await w.page.waitForTimeout(300);
      const png = (await w.page.screenshot({ scale: 'css' })).toString('base64');
      const got = await w.page.evaluate(async ([spots, png]) => { document.getElementById('bare').remove(); const im = new Image(); im.src = 'data:image/png;base64,' + png; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
        return spots.map(([X, Y]) => { const r = 16, px = g.getImageData(Math.round(X) - r, Math.round(Y) - r, 2 * r, 2 * r).data, n = new Map(); let bad = 0; if (X < r || Y < r || X > c.width - r || Y > c.height - r) return null;
          for (let i = 0; i < px.length; i += 4) { const k = px[i] + ',' + px[i + 1] + ',' + px[i + 2]; n.set(k, (n.get(k) || 0) + 1); } const blue = [...n].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number);
          for (let i = 0; i < px.length; i += 4) if (px[i] <= blue[0] + 60 && (px[i + 2] < blue[2] - 14 || px[i + 1] > px[i + 2])) bad++; return { blue, bad: bad / (px.length / 4) }; }); }, [spots, png]);
      const on = got.filter(Boolean), off = Math.max(...[0, 1, 2].map(c => Math.max(...on.map(q => q.blue[c])) - Math.min(...on.map(q => q.blue[c]))));
      ok(on.length === at.length && off <= 6 && on.every(q => q.bad < 0.015 && q.blue[2] > q.blue[0] + 25), 'the sea, ' + name + ': two blues, or a line in it: ' + JSON.stringify(got));
      return on[0] && on[0].blue.join();
    };
    /* north, the line the two floors share, the land's painted edge on the east, and the east */
    const FAR = [[190, 150], [240, 130], [225, 90], [240, 86], [260, 90], [225, 60], [215, 30]], NEAR = [[206, 104], [214, 92], [212, 90], [212, 86], [216, 78]], blues = [];
    for (const light of ['dawn', 'after hours']) {
      if (light !== 'dawn') { await w.page.evaluate(() => { window.__course.state().phase = 'after'; }); await dusk(w.page, 1); }
      for (const [spots, x, y, zoom, how] of [[FAR, 215, 85, 62, 'far'], [NEAR, 210, 90, 14, 'close']]) { await w.page.evaluate(q => window.__course.look(...q), [x, y, zoom]); blues.push(await water(spots, light + ', ' + how)); }
    }
    await w.page.evaluate(() => { window.__course.look(); window.__course.state().phase = 'open'; }); await viaMenu(w.page, 'mapBtn');
    blues.push(await water([[60, 160], [120, 150], [150, 125], [225, 90], [212, 60], [212, 20], [205, -20]], 'the Map'));
    ok(w.errors.length === 0, 'the sea: console errors: ' + w.errors.slice(0, 4).join(' | '));
    notes.push('the sea: one blue across the old seam at dawn, after hours and on the Map (' + blues.join(' / ') + ')');
    await w.context.close();
  }
  /* ---- THE GREEN FEE AND THE MOOD BUBBLES (the owner, 2026-12-09): the slider at the Pro Shop says it to the sim, in
     dollars the sim worked out; a group kept waiting gets a face over it ---- */
  const f = await open({ viewport: { width: 390, height: 844 } }, { device: { course: home, queue: [], uid: null, lost: false } });
  await f.page.evaluate(() => { const C = window.__course, S = C.state(), at = C.ctx().map.places.shop; S.player.x = at.x; S.player.y = at.y; });
  await f.page.waitForSelector('#place.on #placeMore', { timeout: 15000 }).catch(() => {}); await f.page.evaluate(() => document.getElementById('placeMore').click());
  await f.page.waitForSelector('#place.on #placeList .fee input', { timeout: 15000 }).catch(() => {});
  const fee = await f.page.evaluate(() => {
    const sl = document.querySelector('#placeList .fee input'); if (!sl) return null;
    const before = document.querySelector('#placeList .fee .v').textContent;
    sl.value = sl.max; sl.dispatchEvent(new Event('input', { bubbles: true })); sl.dispatchEvent(new Event('change', { bubbles: true }));
    const S = window.__course.state(), box = document.querySelector('#placeList .fee');
    return { before, after: box.querySelector('.v').textContent, text: box.innerText, next: S.priceNext, today: S.price, max: +sl.max, filed: S.log.some(e => e[1] === 'price'), h: box.querySelector('input').getBoundingClientRect().height };
  });
  ok(fee && /^\$\d/.test(fee.before) && fee.after !== fee.before && fee.next === fee.max && fee.today === 0 && fee.filed && /fewer groups/.test(fee.text) && fee.h >= 30,
    'the green fee: the slider at the Pro Shop did not set tomorrow\'s fee: ' + JSON.stringify(fee));
  await f.page.evaluate(() => document.getElementById('closePlace').click());
  /* one bubble, and only for a group about to leave (the owner, 2026-12-22): none at half their patience, one at 80%, with how much is gone */
  const mood = await f.page.evaluate(async () => {
    const C = window.__course, S = C.state(), g = S.groups[0], at = C.ctx().map.counter, up = () => [...document.querySelectorAll('.mood')].filter(e => getComputedStyle(e).display === 'flex');
    S.staff.clerk = 0; S.player.x = at.x + 6; S.player.y = at.y + 8; C.look(at.x, at.y, 14);
    const hold = async (share, ms, want) => { for (let i = 0; i < ms / 50; i++) { g.st = 'queue'; g.x = at.x; g.y = at.y + 3; g.wc = S.fx.patCounter * g.pm * share; await new Promise(r => setTimeout(r, 50)); if (want && up().length) break; } return up().length; };
    const calm = await hold(0.5, 1500), on = await hold(0.8, 5000, true), e = up()[0];
    return { pool: document.querySelectorAll('.mood').length, calm, on, gone: e ? parseInt(e.style.getPropertyValue('--p')) : 0, says: e ? e.textContent : '' };
  });
  ok(mood.pool === 1 && mood.calm === 0 && mood.on === 1 && mood.gone >= 70 && mood.says === '!', 'mood bubbles: only a group about to leave the counter should get one, with how much of its patience is gone: ' + JSON.stringify(mood));
  ok(f.errors.length === 0, 'the green fee: console errors: ' + f.errors.slice(0, 4).join(' | '));
  notes.push('the green fee: ' + (fee ? fee.before + ' to ' + fee.after : '?') + ' at the Pro Shop; a waiting group got a mood bubble');
  await f.context.close();
  /* ---- UPGRADES YOU CAN WATCH (the owner, 2026-12-09): a buy is still one tap; then the price counts down at the
     spot, the piece is built, and the card comes back ---- */
  const rich = unstaffed(CONFIG, MAP, 78); rich.cash = 5000;
  const u = await open({ viewport: { width: 390, height: 844 } }, { device: { course: rich, queue: [], uid: null, lost: false } });
  await u.page.evaluate(() => { const C = window.__course, S = C.state(), at = C.ctx().map.places.shop; S.player.x = at.x; S.player.y = at.y; S.player.go = false; S.player.dir = -1; });
  await u.page.waitForSelector('#place.on #placeBuy:not([disabled])', { timeout: 15000 }).catch(() => {});
  const bought = await u.page.evaluate(() => { const S = window.__course.state(), b = document.getElementById('placeBuy'), cash = S.cash; if (!b || b.disabled) return null; const items = [b.textContent].concat([...document.querySelectorAll('#placeList button.go')].map(x => x.textContent)); b.click(); return { spent: cash - S.cash, items, log: S.log.filter(e => e[1] === 'buy').length, peek: document.getElementById('place').classList.contains('peek') }; });
  const tag = await u.page.waitForFunction(() => { const t = document.getElementById('payTag'); return t.classList.contains('on') && /^\$\d/.test(t.textContent) ? t.textContent : false; }, null, { timeout: 3000 }).then(h => h.jsonValue()).catch(() => null);
  const backAgain = await u.page.waitForFunction(() => !document.getElementById('place').classList.contains('peek') && !document.getElementById('payTag').classList.contains('on'), null, { timeout: 8000 }).then(() => true).catch(() => false);
  const tagN = tag ? +tag.replace(/[^0-9]/g, '') : -1;
  ok(bought && bought.spent > 0 && bought.peek && tag && tagN <= bought.spent && backAgain, 'upgrades you can watch: a buy did not show its price counting down and come back: ' + JSON.stringify({ bought, tag, backAgain, items: bought && bought.items }));
  ok(u.errors.length === 0, 'upgrades you can watch: console errors: ' + u.errors.slice(0, 4).join(' | '));
  notes.push('upgrades you can watch: one tap spent $' + (bought ? bought.spent : '?') + ', the tag counted down from ' + tag + ', the card came back');
  await u.context.close();
  /* ---- THE FEEL (2026-12-22): a check in is answered with money that reaches the purse and says how much under it, and with nothing
     written over anybody; the purse never reads more than the day has taken; a purchase is watched landing, and its card comes back at the new level; and a player who asked for less motion
     gets the words and numbers with nothing flying ---- */
  for (const calm of [false, true]) {
    const who = calm ? 'the feel, less motion' : 'the feel', v = await open({ viewport: { width: 390, height: 844 }, reducedMotion: calm ? 'reduce' : 'no-preference' }, { device: { course: rich, queue: [], uid: null, lost: false } });
    await v.page.waitForFunction(() => window.__course.info().pixel === false || window.__course.state().tick > 12, null, { timeout: 30000 }).catch(() => {});
    const w = await v.page.evaluate(async () => {
      const C = window.__course, S = C.state(), at = C.ctx().map.counter, purse = document.getElementById('cash'), wait = ms => new Promise(r => setTimeout(r, ms));
      let most = 0, said = '', float = 0, over = 0, bits = 0; const read = () => { if (/^of /.test(document.getElementById('cashOf').textContent)) most = Math.max(most, +purse.textContent.replace(/[^0-9]/g, ''));   /* (before the first sale it is what you saved) */ { const e = document.getElementById('plus'), at = e.getBoundingClientRect(), pill = document.getElementById('cashPill').getBoundingClientRect(); if (e.classList.contains('on')) { said = said || e.textContent; if (at.top >= pill.bottom && at.top < pill.bottom + 40) float++; } } over = Math.max(over, document.querySelectorAll('.float,.say,#banner').length); bits = Math.max(bits, C.info().bits); };
      for (let i = 0; i < 300 && S.groups[0].st !== 'queue'; i++) { read(); await wait(50); }
      const before = S.cash; S.player.go = false; S.player.dir = -1; S.player.x = at.x; S.player.y = at.y;
      for (let i = 0; i < 300 && S.cash === before; i++) { read(); await wait(50); }
      for (let i = 0; i < 40; i++) { read(); await wait(50); }
      const t = S.tally, took = t.fees - t.refunds + t.tips + t.extras; return { paid: S.cash - before, cash: S.cash, took, of: document.getElementById('cashOf').textContent === 'of $' + S.goal.toLocaleString('en-US'), reads: +purse.textContent.replace(/[^0-9]/g, ''), most, said, float, over, bits };
    });
    ok(w.paid > 0 && w.reads === w.took && w.of && w.most <= w.took && w.took <= w.cash && w.said === '+$' + w.paid && w.float > 0 && w.over === 0, who + ': a check in was not answered, or the purse read wrong: ' + JSON.stringify(w));
    ok(calm ? w.bits <= 40 : w.bits > 0, who + ': the small moving things are ' + (calm ? 'still going' : 'missing') + ': ' + JSON.stringify(w));
    if (!calm) {
      await v.page.evaluate(() => { const C = window.__course, S = C.state(), at = C.ctx().map.places.shed; S.player.x = at.x; S.player.y = at.y; S.player.go = false; S.player.dir = -1; });
      await v.page.waitForSelector('#place.on #placeBuy:not([disabled])', { timeout: 15000 }).catch(() => {});
      const up = await v.page.evaluate(async () => {
        const C = window.__course, S = C.state(), was = S.levels.shed || 1, card = document.getElementById('place'), lv = () => document.getElementById('placeLv').textContent; const before = lv(); document.getElementById('placeBuy').click();
        let rose = 0, back = '', early = false, over = 0;
        for (let i = 0; i < 200 && !back; i++) { await new Promise(r => setTimeout(r, 50)); const n = C.info().building; rose = Math.max(rose, n); const away = card.classList.contains('peek'); if (n && !away) early = true; if (getComputedStyle(document.getElementById('foot')).visibility !== 'hidden') over++; if (rose && !away) back = lv(); }
        return { from: was, to: S.levels.shed, before, back, early, rose, over };
      });
      ok(up.to === up.from + 1 && !up.early && up.rose > 0 && up.before === 'Level ' + up.from && up.back === 'Level ' + up.to && up.over === 0, who + ': an upgrade was not built in front of you, with nothing over it, and its card back at the new level after: ' + JSON.stringify(up));
    }
    ok(v.errors.length === 0, who + ': console errors: ' + v.errors.slice(0, 4).join(' | '));
    notes.push(who + ': $' + w.paid + ' in, "' + w.said + '", ' + w.bits + ' small things moving at most');
    await v.context.close();
  }
  /* ---- BUILD, ORGANIZED (the owner, 2026-12-10: "organized and easy to understand very quickly", "easy to
     find and locate"): the one to buy first, three tabs, one line for a thing at several places, a price shows the
     way and buys nothing, and a picture floats over each place ---- */
  const org = unstaffed(CONFIG, MAP, 79); org.cash = 5000; org.tier = 'public'; org.shiftsFiled = 60;   // a Public course: the rough has several stumps and boulders to clear, the repeat the one line is for
  const b = await open({ viewport: { width: 390, height: 844 } }, { device: { course: org, queue: [], uid: null, lost: false } });
  /* the pictures are the Map's (the owner, 2026-12-11): none up close, some on the Map, none again once it closes */
  const shownSpots = () => b.page.evaluate(() => [...document.querySelectorAll('.spot')].filter(e => e.style.display === 'flex').length);
  await b.page.waitForFunction(() => window.__course && window.__course.state(), null, { timeout: 8000 }).catch(() => {});
  await b.page.waitForTimeout(800);
  const close = await shownSpots();
  await viaMenu(b.page, 'mapBtn');
  await b.page.waitForFunction(() => [...document.querySelectorAll('.spot')].some(e => e.style.display === 'flex'), null, { timeout: 8000 }).catch(() => {}); await b.page.waitForTimeout(700);   // (where they come to rest: the camera is still drawing back in the first frames)
  const badges = await shownSpots();
  /* a tap on a picture names it, at the foot of the Map, and stays there. No two stand closer than a finger. A tap on the ground closes the Map */
  const named = await b.page.evaluate(() => { const on = [...document.querySelectorAll('.spot')].filter(e => e.style.display === 'flex'), at = on.map(e => { const q = e.getBoundingClientRect(); return [q.x, q.y]; }); let near = 999; at.forEach((p, i) => at.slice(i + 1).forEach(q => { near = Math.min(near, Math.hypot(p[0] - q[0], p[1] - q[1])); })); on[0].click(); return { name: on[0].getAttribute('aria-label'), says: document.getElementById('mapHint').textContent, map: document.body.classList.contains('map'), near }; });
  ok(named.name && named.says === named.name && named.map && named.near >= 40, 'organized: a tap on a picture on the Map should name the place, and the pictures should stand apart: ' + JSON.stringify(named));
  await b.page.mouse.click(195, 700); await b.page.waitForTimeout(900);
  ok(close === 0 && (await shownSpots()) === 0, 'organized: a picture floats over a place away from the Map: ' + close);
  ok(badges > 0, 'organized: no picture floats over any place on the Map');
  await viaMenu(b.page, 'build'); await b.page.waitForTimeout(400);
  const book = await b.page.evaluate(() => {
    const tabs = [...document.querySelectorAll('#bookTabs .tab')], many = document.querySelector('#bookList .many');
    const out = { tabs: tabs.map(t => t.textContent), on: tabs.filter(t => t.classList.contains('on')).length, first: document.querySelector('#bookList .item .go').className, cash: window.__course.state().cash, orange: [] };
    for (const t of tabs) { t.click(); const now = [...document.querySelectorAll('#bookTabs .tab')].find(x => x.dataset.tab === t.dataset.tab); out[t.dataset.tab] = { on: now.classList.contains('on'), rows: document.querySelectorAll('#bookList > .item').length, many: document.querySelectorAll('#bookList .many').length };
      const card = document.querySelector('#book .card'); out.wide = out.wide || card.scrollWidth > card.clientWidth + 1; out.orange.push(...[...card.querySelectorAll('button')].filter(e => e.offsetParent && getComputedStyle(e).backgroundColor === 'rgb(200, 72, 0)').map(e => e.textContent)); out.tall = Math.max(out.tall || 0, ...[...document.querySelectorAll('#bookList .item')].map(e => e.offsetHeight)); }
    return out;
  });
  ok(book.tabs.length === 3 && book.on === 1, 'organized: Build should have three tabs with one open (the staff has its own section): ' + JSON.stringify(book));
  const slot = await b.page.evaluate(() => { const e = document.getElementById('bookBest'); return { text: e ? e.textContent : '', best: window.__course.best() }; });
  if (slot.best.staff) ok(slot.text === 'Best for you now' + slot.best.text + ' Open Staff.' && !book.orange.length && !book.wide, 'organized: with somebody to hire or train first, Build should say so at the top and make no price orange: ' + JSON.stringify([slot, book]));
  else ok(/now/.test(book.first) && book.orange.length === 1 && +book.orange[0].replace(/[^0-9]/g, '') <= book.cash && !book.wide, 'organized: with $5,000 the one to buy should be the first row, one you can pay for and the only orange price in Build, and nothing wider than the phone: ' + JSON.stringify(book));
  ok(book.tall <= 92, 'organized: a row of Build should be short, a name and a line: ' + JSON.stringify(book));
  ok(['course', 'build', 'you'].every(t => book[t] && book[t].on), 'organized: a tab did not open: ' + JSON.stringify(book));
  const manyTab = ['course', 'build', 'you'].find(t => book[t] && book[t].many > 0);
  ok(!!manyTab, 'organized: nothing offered at several places was put on one line: ' + JSON.stringify(book));
  let found = null;
  if (manyTab) {
    await b.page.click('#bookTabs [data-tab="' + manyTab + '"]');
    found = await b.page.evaluate(() => {
      const S = window.__course.state(), line = document.querySelector('#bookList .many'), sub = line.nextElementSibling, hid = sub.hidden;
      line.querySelector('.go').click();
      const finds = [...sub.querySelectorAll('.go')], cash = S.cash, buys = S.log.filter(e => e[1] === 'buy').length;
      const shown = !sub.hidden; finds[finds.length - 1].click();
      const pin = window.__course.pin();
      return { hid, shown, n: finds.length, closed: !document.getElementById('book').classList.contains('on'), pin: !!pin && Number.isFinite(pin.x), spent: cash - S.cash, bought: S.log.filter(e => e[1] === 'buy').length - buys };
    });
    ok(found.hid && found.shown && found.n > 1, 'organized: the one line did not open to its places: ' + JSON.stringify(found));
    ok(found.closed && found.pin && found.spent === 0 && found.bought === 0, 'organized: a price should close Build, pin the pad and buy nothing: ' + JSON.stringify(found));
  }
  ok(b.errors.length === 0, 'organized: console errors: ' + b.errors.slice(0, 4).join(' | '));
  notes.push('organized: ' + badges + ' pictures over places on the Map and none up close; three tabs; ' + 'the one to buy first, at ' + (book.orange[0] || slot.best.text) + '; one line opened to ' + (found ? found.n : '?') + ' places and a price there bought nothing');
  await b.context.close();
  /* ---- THE TOURNAMENT GROUNDS (the owner, 2026-12-10: "Before hosting pro tournaments you should have to build
     grandstands and seating around the course and other stuff required to host an event"): a Tour Stop is offered
     the first of the four stages, the Championship is locked and names them, and a Championship day with them built draws ---- */
  {
    const mk = (built, champ) => { const c = unstaffed(CONFIG, MAP, 81); c.tier = 'tour'; c.shiftsFiled = 200; c.cash = 400000; c.stars = 4.7;
      for (const hh of c.holes) { hh.open = true; c.unlocks['hole_' + hh.ord] = 'done'; }
      for (const id in CONFIG.economy.pads) if (CONFIG.economy.pads[id].kind === 'unlock' && (built || !CONFIG.championship.needs.includes(id))) c.unlocks[id] = 'done';
      if (champ) c.tourney = { next: 201, n: 3, last: 190, big: 201, bn: 0, bl: 0 };
      return c; };
    const names = CONFIG.championship.needs.map(id => CONFIG.economy.pads[id].name);
    const g = await open({ viewport: { width: 390, height: 844 } }, { device: { course: mk(false, false), queue: [], uid: null, lost: false } });
    await g.page.waitForFunction(() => window.__course && window.__course.state(), null, { timeout: 8000 }).catch(() => {});
    await viaMenu(g.page, 'build');
    const seen = await g.page.evaluate(async () => {
      const out = {};
      for (const t of ['you', 'build']) { const b = document.querySelector('#bookTabs .tab[data-tab="' + t + '"]'); if (b) b.click(); await new Promise(r => setTimeout(r, 120));
        out[t] = [...document.querySelectorAll('#bookList .item')].map(e => ({ text: e.textContent, off: !!e.querySelector('button:disabled') })); }
      document.getElementById('closeBook').click(); window.__course.openPlace('clubhouse'); out.pad = [...document.querySelectorAll('#placeList .item')].map(e => e.textContent).find(t => /Host The Championship/.test(t)) || '';
      return out;
    });
    const full = await g.page.evaluate(async () => { const m = await import('/course/sim.js'), S = window.__course.state(), cfg = window.__course.ctx().cfg; return m.tourneyPay(S, cfg, true, m.usualNext(S, cfg), { grounds: true }).gate; });   // the sim's own, as the day will pay it
    const host = (seen.you || []).find(i => /Host The Championship/.test(i.text));
    ok(host && [host.text, seen.pad].every(t => /Build first: /.test(t) && names.every(n => t.includes(n))) && seen.pad.includes('$' + full.toLocaleString('en-US') + ' at the gates'), 'grounds: the Championship should be locked and name the four builds, in Build and on its card, and the card say what the day pays: ' + JSON.stringify([host, seen.pad]));
    const first = CONFIG.economy.pads[CONFIG.economy.places.grounds.steps[0]].name;   // one place, built in four stages: the Build tab offers the first, once, and none of the others yet
    ok((seen.build || []).filter(i => names.some(n => i.text.startsWith(n))).length === 1 && (seen.build || []).some(i => i.text.startsWith(first)), 'grounds: the Build tab should offer the grounds\' first stage and only that: ' + JSON.stringify((seen.build || []).map(i => i.text.slice(0, 40))));
    ok(g.errors.length === 0, 'grounds: console errors: ' + g.errors.slice(0, 4).join(' | '));
    await g.context.close();
    const d = await open({ viewport: { width: 390, height: 844 } }, { device: { course: mk(true, true), queue: [], uid: null, lost: false } });
    await d.page.waitForFunction(() => window.__course && window.__course.state() && window.__course.info(), null, { timeout: 8000 }).catch(() => {});
    await d.page.waitForTimeout(1500);
    const day = await d.page.evaluate(async () => { const S = window.__course.state(); return { champ: S.champ, gate: S.tally.gate, owed: await import('/course/sim.js').then(m => m.tourneyPay(S, window.__course.ctx().cfg, true, S.usual).gate), built: ['grandstands', 'tv_tower', 'ropes', 'hospitality'].every(id => S.pads[id].st === 'done') }; });
    ok(day.champ && day.built && day.gate > 0 && day.gate === day.owed, 'grounds: a Championship day with the grounds built should pay ' + day.owed + ' at the gates: ' + JSON.stringify(day));
    ok(d.errors.length === 0, 'grounds: console errors on the day: ' + d.errors.slice(0, 4).join(' | '));
    notes.push('grounds: the Championship locked and named ' + names.length + ' builds; built, the day paid ' + day.gate + ' at the gates');
    await d.context.close();
  }
  /* ---- THE HIRING AGENT (the owner, 2026-12-10): the morning after an ad a visitor walks in, the list opens by
     itself, the day waits, and it closes only by hiring or by sending them home ---- */
  const ad = unstaffed(CONFIG, MAP, 80); ad.cash = 5000; ad.shiftsFiled = 4;
  ad.pools = { clerk: { c: sim.candidates(CONFIG, ad.seed, 4, 'clerk', 'paper') }, starter: { c: sim.candidates(CONFIG, ad.seed, 4, 'starter', 'sign') } };
  const h = await open({ viewport: { width: 390, height: 844 } }, { device: { course: ad, queue: [], uid: null, lost: false } });
  const walked = await h.page.waitForFunction(() => !!window.__course.agent(), null, { timeout: 8000 }).then(() => true).catch(() => false);
  const listed = await h.page.waitForFunction(() => document.getElementById('crew').classList.contains('on'), null, { timeout: 12000 }).then(() => true).catch(() => false);
  ok(walked && listed, 'the hiring agent: candidates were waiting, but no agent walked in and opened the list: ' + JSON.stringify({ walked, listed }));
  if (listed) {
    const held = await h.page.evaluate(async () => {
      const S = window.__course.state(), t0 = S.tick, back = document.getElementById('closeCrew');
      back.click(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      await new Promise(r => setTimeout(r, 900));
      return { open: document.getElementById('crew').classList.contains('on'), ticks: S.tick - t0, back: getComputedStyle(back).display, head: document.getElementById('crewHead').textContent, n: Object.keys(S.pools).reduce((n, k) => n + S.pools[k].c.length, 0) };
    });
    ok(held.open && held.ticks === 0 && held.back === 'none', 'the hiring agent: the list should hold the day and have no way out but a choice: ' + JSON.stringify(held));
    ok(held.head === '1 of ' + held.n, 'the hiring agent: the list should page through everyone the ads brought: ' + JSON.stringify(held));
    const hire = await h.page.evaluate(() => {
      const S = window.__course.state(), cash = S.cash, roles = Object.keys(S.pools).length;
      document.querySelector('#crewActs .btn:not(.plain)').click();
      return { spent: cash - S.cash, left: Object.keys(S.pools).length, roles, hired: Object.keys(S.staff).filter(k => S.staff[k]).length, open: document.getElementById('crew').classList.contains('on'), done: document.querySelector('#crewActs .btn.plain').textContent };
    });
    ok(hire.spent > 0 && hire.left === hire.roles - 1 && hire.open && /^Done/.test(hire.done), 'the hiring agent: a hire should cost its fee, send that job\'s list home and keep the other list open: ' + JSON.stringify(hire));
    const sent = await h.page.evaluate(async () => {
      const S = window.__course.state(), cash = S.cash, t0 = S.tick;
      document.querySelector('#crewActs .btn.plain').click();
      await new Promise(r => setTimeout(r, 1500));
      return { left: Object.keys(S.pools).length, spent: cash - S.cash, open: document.getElementById('crew').classList.contains('on'), ran: S.tick > t0 };
    });
    ok(sent.left === 0 && sent.spent === 0 && !sent.open && sent.ran, 'the hiring agent: sending the rest home should cost nothing, close the list and let the day run: ' + JSON.stringify(sent));
    notes.push('the hiring agent: walked in, the list held the day, one hire for $' + hire.spent + ', the rest sent home');
  }
  ok(h.errors.length === 0, 'the hiring agent: console errors: ' + h.errors.slice(0, 4).join(' | '));
  await h.context.close();
  /* ---- GUESTS RIDE (the owner, 2026-12-14): with a cart barn built and keys handed out, a group is drawn in carts, two
     riders to a cart and two carts at most, and a cart path runs beside the holes ---- */
  {
    const cc = unstaffed(CONFIG, MAP, 82); cc.cash = 500; cc.shiftsFiled = 12; cc.unlocks.cart_barn = 'done'; for (const r of ['attendant', 'clerk', 'starter']) cc.staff[r] = 1;
    const k = await open({ viewport: { width: 390, height: 844 } }, { device: { course: cc, queue: [], uid: null, lost: false } });
    await k.page.waitForFunction(() => window.__course && window.__course.state(), null, { timeout: 8000 }).catch(() => {});
    await k.page.evaluate(() => { window.__course.auto(true); window.__course.scale(30); });
    const rode = await k.page.waitForFunction(() => window.__course.info().gcarts > 0, null, { timeout: 60000 }).then(() => true).catch(() => false);
    const seen = await k.page.evaluate(() => { const S = window.__course.state(), I = window.__course.info(), g = S.groups.filter(x => x.cart && x.st !== 'gone'); return { carts: I.gcarts, groups: g.length, most: g.reduce((n, x) => n + (x.size > 2 ? 2 : 1), 0), built: !!S.carts, calls: I.calls }; });
    ok(rode && seen.built && seen.carts > 0 && seen.carts <= seen.most && seen.calls < 150, 'carts: with a cart barn and keys, no group was drawn riding, or more carts than two a group: ' + JSON.stringify(seen));
    ok(k.errors.length === 0, 'carts: console errors: ' + k.errors.slice(0, 4).join(' | '));
    notes.push('carts: ' + seen.carts + ' guest carts on the course for ' + seen.groups + ' groups with keys, ' + seen.calls + ' draw calls');
    await k.context.close();
  }
  /* ---- THE PLAY FLOW (a release tester, 2026-12-22): typing, the goal line, the keyboard, the menu, an ad you can follow through on ---- */
  {
    const q = unstaffed(CONFIG, MAP, 81); q.cash = 60; q.shiftsFiled = 3;
    const k = await open({ viewport: { width: 1440, height: 900 } }, { device: { course: q, queue: [], uid: null, lost: false } }), page = k.page;
    const on = id => page.evaluate(i => document.getElementById(i).classList.contains('on'), id), inside = id => page.evaluate(i => document.getElementById(i).contains(document.activeElement), id);
    /* a course can be named on a keyboard: W, A, S, D, E and Space are letters in a text box */
    await page.focus('#menuBtn'); await page.keyboard.press('Space');
    ok(await on('manage') && await inside('manage'), 'keyboard: Space did not press the one button, or its page did not take the focus');
    const now = () => page.evaluate(() => [...document.querySelectorAll('#tabs [aria-current="page"]')].map(b => b.textContent).join());
    await page.focus(tabAt('you')); await page.keyboard.press('Space');
    ok(await on('youPage') && await inside('youPage') && !(await on('manage')) && await now() === 'You', 'keyboard: Space did not open You from Your course, or it did not take the focus, or its tab is not marked');
    await page.click('#brandBtn'); await page.click('#bName'); await page.keyboard.type('Wade Sands');
    ok(await page.inputValue('#bName') === 'Wade Sands', 'typing: the course name reads "' + await page.inputValue('#bName') + '"');
    /* one thing at a time: a page opened from You shows its own part and no other, Escape goes back a page and then to the day, and nothing is left open for next time */
    const secs = () => page.evaluate(() => [...document.querySelectorAll('.veil.on .card > div[id]')].filter(d => !d.hidden && d.offsetParent).map(d => d.id).join());
    ok(await on('deep') && await secs() === 'brand', 'pages: only the name and colors should be on the page, these are: ' + await secs());
    await page.keyboard.press('Escape'); ok(await on('youPage') && !(await on('deep')), 'keyboard: Escape did not go back to You'); await page.keyboard.press('Escape'); ok(!(await on('youPage')), 'keyboard: Escape did not go back to the day from You');
    await viaMenu(page, 'you'); ok(await on('youPage') && !(await on('deep')), 'pages: something was still open when You was opened again'); await page.keyboard.press('Escape');
    await viaMenu(page, 'records'); await page.click('#milesBtn'); ok(await secs() === 'miles', 'pages: Records should show one part at a time: ' + await secs()); await page.keyboard.press('Escape');
    await viaMenu(page, 'build'); ok(await on('book'), 'Build did not open'); await page.keyboard.press('Escape'); ok(!(await on('book')), 'keyboard: Escape did not close Build');
    await viaMenu(page, 'you'); await page.click('#homeBtn'); await page.waitForTimeout(200);
    const behind = () => page.evaluate(() => ['top', 'foot'].filter(i => document.getElementById(i).inert).length);
    ok(await behind() === 2 && await inside('home'), 'keyboard: the game behind the home screen can still be reached');
    await page.focus('#homePlay'); await page.keyboard.press('Space'); await page.waitForFunction(() => document.getElementById('home').hidden, null, { timeout: 5000 }).catch(() => {});
    ok(await behind() === 0, 'keyboard: Space did not press Play, or the game stayed out of reach after it');
    /* a tap on the goal line goes to what it names, and a tap on the top bar goes nowhere */
    const sent = () => page.evaluate(() => window.__course.state().log.length), n0 = await sent();
    await page.click('#cashPill'); ok(await sent() === n0, 'a tap on the cash went through to the ground');
    await page.evaluate(() => { window.__course.state().sit = null; });   // (a decision would have the line to itself)
    await page.waitForFunction(() => { const l = window.__course.line(), g = window.__course.goal(); return !l.now && !l.waiting.length && l.text === g.text && !g.act; }, null, { timeout: 15000 }).catch(() => {});   // once the morning's news has been read
    await page.click('#goalText');
    const went = await page.evaluate(() => { const g = window.__course.goal(), S = window.__course.state(), c = S.log[S.log.length - 1]; return { text: g.text, goal: [g.x, g.y], cmd: c }; });
    ok(went.cmd && went.cmd[1] === 'goto' && Math.hypot(went.cmd[2] - went.goal[0], went.cmd[3] - went.goal[1]) < 1.5, 'the goal line: a tap did not walk to it: ' + JSON.stringify(went));
    /* a tap inside a building goes to the nearest ground outside it */
    const wall = await page.evaluate(async () => { const S = window.__course.state(), b = window.__course.ctx().map.clubhouse, o = window.__course.project(b.x + 1, b.y, { x: 0, y: 0 }), v = document.getElementById('view');
      for (const t of ['pointerdown', 'pointerup']) v.dispatchEvent(new PointerEvent(t, { pointerId: 7, clientX: o.x, clientY: o.y, bubbles: true }));
      const c = S.log[S.log.length - 1]; return { c, out: Math.abs(c[2] - b.x) > b.w / 2 + 0.75 || Math.abs(c[3] - b.y) > b.d / 2 + 0.75 }; });
    ok(wall.c[1] === 'goto' && wall.out, 'a tap on the clubhouse sends the golfer inside its walls: ' + JSON.stringify(wall));
    /* an ad says what the hire will cost, and one you could not follow through on is not lit up */
    await viaMenu(page, 'staff');
    const ads = await page.evaluate(() => [...document.querySelectorAll('#staffList .acts button')].filter(b => /candidates/.test(b.textContent)).map(b => [b.className, b.textContent]));
    ok(ads.length && ads.every(a => { const f = a[1].match(/Then \$(\d+)(?:-\$(\d+))? to hire/); return f && f[1] !== f[2]; }) && ads.some(a => !/\bcan\b/.test(a[0])) && await page.evaluate(() => !!document.querySelector('#staffList .warn')), 'staff: with $60 an ad should say what a hire costs and that the cash does not cover both: ' + JSON.stringify(ads));
    /* and money kept for one hire is named when it is why another cannot be afforded (a tester, 2026-12-24) */
    { const held = await page.evaluate(async () => { const m = await import('/course/sim.js'), C = window.__course, S = C.state(), was = S.cash; S.posts.seller = 'sign'; S.cash = 130; const owe = m.owedOf(S, C.ctx()), job = m.asksOf(S, C.ctx(), 'starter', 'sign'), ad = C.ctx().cfg.recruit.methods[0].cost; document.querySelector('#tabs [data-tab="build"]').click(); await new Promise(q => setTimeout(q, 450)); document.querySelector('#tabs [data-tab="staff"]').click(); await new Promise(q => setTimeout(q, 450)); const e = [...document.querySelectorAll('#staffList .job')].find(q => /^Starter/.test(q.querySelector('h4').textContent)), w = e.querySelector('.warn'); const out = { says: w && w.textContent, owe, sum: ad + job, short: owe + ad + job - 130 }; delete S.posts.seller; S.cash = was; return out; });
      ok(held.says === 'You have $130, and $' + held.owe + ' of it is kept for the Shop Attendant on the way. This ad and a hire come to $' + held.sum + '. $' + held.short + ' more would do it.', 'staff: what is held and for whom should be said when it is why a hire is out of reach: ' + JSON.stringify(held)); }
    await page.keyboard.press('Escape'); ok(!(await on('staff')), 'keyboard: Escape did not close Staff');
    /* white on a main button reads: 4.5 to 1 or better */
    const ratio = await page.evaluate(() => { const l = c => { const v = c.match(/\d+/g).slice(0, 3).map(x => x / 255).map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
      return Math.min(...['afterBtn', 'nextDay', 'sitBtn', 'homePlay'].map(id => { const s = getComputedStyle(document.getElementById(id)), a = l(s.color), b = l(s.backgroundColor); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); })); });   // the orange ones and the plain one
    ok(ratio >= 4.5, 'contrast: a main button is ' + ratio.toFixed(2) + ' to 1');
    ok(k.errors.length === 0, 'the play flow: console errors: ' + k.errors.slice(0, 4).join(' | '));
    notes.push('the play flow: a name typed on a keyboard, one page at a time, Escape goes back, the goal line walks you to "' + went.text + '", buttons at ' + ratio.toFixed(2) + ' to 1');
    await k.context.close();
    /* candidates nobody can pay for yet: it says how short you are, and they can wait */
    const w = unstaffed(CONFIG, MAP, 80); w.cash = 5; w.shiftsFiled = 1; w.pools = { clerk: { c: sim.candidates(CONFIG, w.seed, 1, 'clerk', 'sign') } };
    const l = await open({ viewport: { width: 390, height: 844 } }, { device: { course: w, queue: [], uid: null, lost: false } });
    await l.page.waitForFunction(() => document.getElementById('crew').classList.contains('on'), null, { timeout: 20000 }).catch(() => {});
    const later = await l.page.evaluate(async () => { const S = window.__course.state(), b = [...document.querySelectorAll('#crewActs .btn')], n = S.pools.clerk.c.length, said = b.map(x => x.textContent); const off = b[0].disabled; b[b.length - 1].click(); await new Promise(r => setTimeout(r, 400)); return { said, off, kept: S.pools.clerk && S.pools.clerk.c.length === n, open: document.getElementById('crew').classList.contains('on') }; });
    ok(later.off && /^Not yet\. \$\d+ short/.test(later.said[0]) && /^Decide later/.test(later.said[later.said.length - 1]) && later.kept && !later.open, 'the hiring agent: a hire you cannot pay should say how short you are, and Decide later should keep the list: ' + JSON.stringify(later));
    await l.context.close();
  }
  /* ---- THE SIMPLER SCREEN (the owner, 2026-12-22: "Yes to the simpler screen, build it"). One message at a time, in the order main.js
     says; no price on the ground by day and three at most after hours; one lesson, and only one you can act on; no card over half a phone. ---- */
  {
    const one = unstaffed(CONFIG, MAP, 84); one.cash = 163; one.shiftsFiled = 5;
    const k = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, { device: { course: one, queue: [], uid: null, lost: false } }), page = k.page;
    /* the order: bad news before good, a queue that never grows, and a job costing money before all of it */
    const voice = await page.evaluate(async () => {
      const C = window.__course, S = C.state(), wait = ms => new Promise(r => setTimeout(r, ms)), read = () => C.line();
      const until = async (f, ms) => { for (let i = 0; i < ms / 40; i++) { if (f(read())) return true; await wait(40); } return false; };
      S.staff = {}; S.sit = null; await until(l => !l.now && !l.waiting.length, 12000);
      const out = {}, order = []; for (let i = 0; i < 6; i++) C.tell('Good ' + i, 1400, 'good'); out.most = read().waiting.length;
      C.tell('Bad news', 1400, 'bad'); out.after = read().waiting.length;
      for (let i = 0; i < 160; i++) { const l = read(); if (l.now && order[order.length - 1] !== l.now) order.push(l.now); if (!l.now && !l.waiting.length) break; await wait(40); }
      out.order = order; out.back = await until(l => l.text === C.goal().text, 3000);
      const g = S.groups[0], at = C.ctx().map.counter; S.player.x = at.x + 9; S.player.y = at.y + 12; S.player.go = false; S.player.dir = -1;
      C.tell('Something nice', 3000, 'good'); await until(l => l.now === 'Something nice', 2000);
      const hold = () => { g.st = 'queue'; if (!S.queue.includes(g.id)) S.queue.unshift(g.id); g.x = at.x; g.y = at.y + 3; g.wc = S.fx.patCounter * g.pm * 0.85; };
      for (let i = 0; i < 30; i++) { hold(); await wait(40); } hold(); const l = read(); out.job = C.goal().key; out.cut = !l.now; out.says = l.text; out.goal = C.goal().text;
      for (let i = 0; i < 30; i++) { hold(); C.tell('More news', 3000, 'bad'); await wait(40); } out.quiet = !read().now;
      return out;
    });
    ok(voice.most <= 3 && voice.after <= 3 && voice.order[0] === 'Bad news' && voice.order.length === 3 && voice.back, 'one voice: the queue should hold three, say the bad news first and then give the line back to the job: ' + JSON.stringify(voice));
    ok(voice.job === 'checkin' && voice.cut && voice.says === voice.goal && voice.quiet, 'one voice: a group about to leave should cut the news short, and no news should start over it: ' + JSON.stringify(voice));
    /* a whole day, looked at many times a second: one message, never in two places, and nothing for sale on the ground until the evening */
    await page.evaluate(() => { const C = window.__course; window.__seen = { two: 0, day: 0, night: 0, most: 0, looks: 0 }; window.__eye = setInterval(() => { const S = C.state(), q = window.__seen, vis = e => { const c = getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden' && +c.opacity > 0.05; };
      const says = [...document.querySelectorAll('#goalText,[role=alert],.toast,#banner,.say,.float')].filter(e => vis(e) && e.textContent.trim()).length, n = [...document.querySelectorAll('.price')].filter(vis).length; q.looks++;
      if (says > 1 || (C.line().now && C.line().text !== C.line().now)) q.two++; if (S.phase === 'after') { q.night = Math.max(q.night, C.night().length); q.most = Math.max(q.most, n); } else if (n || C.night().length) q.day++; }, 60);
      C.auto(true); C.scale(14); });
    const light = await page.evaluate(() => window.__course.info().dusk);
    await page.waitForFunction(() => { const C = window.__course, p = C.state().phase, on = p === 'closing' || p === 'after'; if (on) { C.auto(false); C.scale(1); } return on; }, null, { timeout: 180000 });   // the bot lets go in the frame the gates close: a round trip later it could have spent the evening and ended the day
   
    await page.waitForFunction(() => document.getElementById('results').classList.contains('on'), null, { timeout: 120000 }); await page.waitForTimeout(500);
    await page.waitForTimeout(1200); resultOk(await resultSays(page), 'a day at 390x844');
    const front = await page.evaluate(() => { const C = window.__course, S = C.state(), l = C.lesson(), el = document.getElementById('resLesson'); return { lesson: l && l.text, next: !!l && l.key === 'next', best: C.best().text, shown: !el.hidden && el.textContent, why: l && S.notes.filter(n => n.why === l.why).length, n: l && l.n, full: S.full, orange: [...document.querySelectorAll('#results button')].filter(b => b.offsetParent && getComputedStyle(b).backgroundColor === 'rgb(200, 72, 0)').map(b => b.id), spend: document.getElementById('afterBtn').textContent, cash: S.cash }; });
    ok((front.lesson || false) === front.shown && (!front.lesson || front.next || front.n === (front.why || front.full)) && (!front.best || (front.lesson || '').toLowerCase().includes(front.best.toLowerCase())) && front.orange.length === 1, 'the day card: one orange button, and a lesson only if there is one, counted from the day\'s own reviews: ' + JSON.stringify(front));
    await leaveResult(page, '#afterBtn'); await page.waitForTimeout(1200);
    /* THE EVENING LIGHT (2026-12-24): none by day, all of it after hours, and the prices stand out from the ground */
    const low = await dusk(page, 1), stand = await priceContrast(page); ok(light === 0 && low, 'the evening light: it should be off by day and at its full value after hours: ' + JSON.stringify([light, await page.evaluate(() => window.__course.info().dusk)]));
    ok(stand.n > 0 && stand.world >= 3 && stand.words >= 4.5, 'after hours: a price should stand 3 to 1 off the ground round it, and its words 4.5 to 1 off the price: ' + JSON.stringify(stand));
    const eve = await page.evaluate(() => { const C = window.__course, S = C.state(), n = C.night(); return { n, afford: n.every(p => p.cost <= S.cash && C.mainOf(p.pid).cost === p.cost), dock: ['nightBuild', 'nightStaff', 'endDay'].every(i => document.getElementById(i).offsetParent !== null), up: [...document.querySelectorAll('.price')].filter(e => getComputedStyle(e).display !== 'none').map(e => e.textContent), seen: window.__seen }; });
    ok(eve.n.length > 0 && eve.n.length <= 3 && new Set(eve.n.map(p => p.pid)).size === eve.n.length && eve.afford && eve.dock && eve.up.length <= 3, 'after hours: up to three prices, each one you can pay and the one its card leads with, with Build, Staff and End day out: ' + JSON.stringify(eve));
    ok(eve.seen.looks > 40 && eve.seen.two === 0 && eve.seen.day === 0 && eve.seen.most <= 3, 'the simpler screen: two messages at once, or a price shown by day: ' + JSON.stringify(eve.seen));
    /* on the mower no card opens, so the line says to get off it, and Leave is the orange one */
    const riding = await page.evaluate(async () => { const S = window.__course.state(), was = [S.player.x, S.player.y], say = async () => { await new Promise(r => setTimeout(r, 1300)); return document.getElementById('goalText').textContent; }; S.player.mode = 'mower'; const on = await say(), now = document.getElementById('leave').classList.contains('now'); document.getElementById('leave').click(); const off = await say(); S.player.x = was[0]; S.player.y = was[1]; return { on, now, off, mode: S.player.mode }; });
    ok(/Leave/.test(riding.on) && riding.now && riding.mode === 'walk' && !/Leave/.test(riding.off), 'after hours: on the mower the line should say how to get off it: ' + JSON.stringify(riding));
    /* the dots go round the clubhouse, even from right up against its back wall (they once ran through it, and a drag went to and fro) */
    const round = await page.evaluate(() => { const C = window.__course, S = C.state(), b = C.ctx().map.clubhouse, was = [S.player.x, S.player.y]; S.player.x = b.x + 0.5; S.player.y = b.y + b.d / 2 + 0.6; const w = C.way(C.ctx().map.counter); S.player.x = was[0]; S.player.y = was[1]; return w; });
    ok(round.length >= 3, 'the dots: the way from behind the clubhouse to the counter should turn at its corners: ' + JSON.stringify(round));
    /* nothing left to buy: End day is the orange one */
    const broke = await page.evaluate(async () => { const S = window.__course.state(), b = document.getElementById('endDay'), was = b.classList.contains('now'); S.cash = 0; await new Promise(r => setTimeout(r, 1800)); return { was, now: b.classList.contains('now'), line: document.getElementById('goalText').textContent, price: [...document.querySelectorAll('.price')].filter(e => getComputedStyle(e).display !== 'none').length }; });
    ok(!broke.was && broke.now && broke.price === 0, 'after hours: with nothing affordable End day should turn orange and the prices go: ' + JSON.stringify(broke));
    /* and the morning brings the light back */
    const no = (await sum(page)).no; await page.click('#endDay'); await page.waitForFunction(n => window.__course.state().no === n + 1, no, { timeout: 20000 }); ok(await dusk(page, 0), 'the evening light: it should be gone at dawn: ' + await page.evaluate(() => window.__course.info().dusk));
    notes.push('the evening: a price stands ' + stand.world.toFixed(1) + ' to 1 off the ground, its words ' + stand.words.toFixed(1) + ' to 1');
    ok(k.errors.length === 0, 'the simpler screen: console errors: ' + k.errors.slice(0, 4).join(' | '));
    notes.push('the simpler screen: ' + eve.seen.looks + ' looks at a day, never two messages or a price; the lesson was "' + (front.lesson || 'none') + '"; the evening offered ' + eve.n.map(p => p.pid + ' $' + p.cost + ' (' + p.sort + ')').join(', '));
    await k.context.close();
    /* every place's card, on a new course and a grown one: half a phone at most, one orange button at most, and nothing buried without a way to it */
    const big = unstaffed(CONFIG, MAP, 85); big.cash = 900000; big.tier = 'tour'; big.stars = 4.6; big.shiftsFiled = 200; for (const h of big.holes) if (h.ord < 18) { h.open = true; big.unlocks['hole_' + h.ord] = 'done'; } for (const id in CONFIG.economy.pads) if (CONFIG.economy.pads[id].kind !== 'hole' && id !== 'grandstands') big.unlocks[id] = 'done'; for (const id in CONFIG.economy.upgrades) big.levels[id] = 2;
    const mid = unstaffed(CONFIG, MAP, 86); mid.cash = 700; mid.shiftsFiled = 30; mid.levels.shop = 3; mid.levels.shed = 2;
    let tallest = 0, cards = 0;
    for (const c of [mid, big]) {
      const g = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, { device: { course: c, queue: [], uid: null, lost: false } });
      const all = await g.page.evaluate(async () => { const C = window.__course, S = C.state(), out = []; for (const pid in C.ctx().cfg.economy.places) { let ok = true; try { C.openPlace(pid); } catch (e) { out.push([pid, String(e)]); continue; } await new Promise(r => setTimeout(r, 30)); const card = document.querySelector('#place .card'), orange = [...card.querySelectorAll('button')].filter(b => b.offsetParent && getComputedStyle(b).backgroundColor === 'rgb(200, 72, 0)').length; out.push([pid, card.offsetHeight / innerHeight, orange, card.scrollWidth > card.clientWidth + 1, document.getElementById('placeTitle').textContent]); document.getElementById('closePlace').click(); } return out; });
      const bad = all.filter(v => !(v[1] <= 0.5) || v[2] > 1 || v[3] || !v[4]); ok(all.length > 20 && !bad.length, 'the cards: over half the screen, two orange buttons, or too wide: ' + JSON.stringify(bad)); cards += all.length; tallest = Math.max(tallest, ...all.map(v => +v[1] || 0));
      ok(g.errors.length === 0, 'the cards: console errors: ' + g.errors.slice(0, 4).join(' | ')); await g.context.close();
    }
    notes.push('the cards: ' + cards + ' opened, the tallest ' + Math.round(tallest * 100) + '% of a 390x844 phone');
  }
  /* ---- THE DRAW BUDGET ON A GROWN COURSE (2026-12-22). A new course was always under it. One with every place built, every
     level bought and all eighteen holes open was at 177,000 triangles, and the Map at 205,000, and nothing here looked. ---- */
  {
    const gc = unstaffed(CONFIG, MAP, 83); gc.cash = 100000; gc.shiftsFiled = 300; gc.tier = 'tour'; gc.stars = 4.7;
    for (const h of gc.holes) { h.open = true; gc.unlocks['hole_' + h.ord] = 'done'; }
    for (const id in CONFIG.economy.pads) if (CONFIG.economy.pads[id].kind !== 'hole') gc.unlocks[id] = 'done';
    for (const id in CONFIG.economy.upgrades) gc.levels[id] = CONFIG.economy.upgrades[id].max || CONFIG.economy.upgradeMax;
    for (const r in CONFIG.economy.staff) gc.staff[r] = 1;
    const g = await open({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }, { device: { course: gc, queue: [], uid: null, lost: false } });
    /* THE LOOK PASS: a player gets the six the owner picked (look.js SHIPPED; a device that draws in software, as this one may, gets none: look.test.mjs holds both), every switch is there, and with all of them off nothing changes: one frame, drawn twice with nothing on, and again after every switch has been on and off. What was on is put back */
    const fx = await g.page.evaluate(async () => { const F = window.__course.fx; if (!F) return null; const sum = () => { F.redraw({ snap: true, focus: { x: 20, y: 49, zoom: 13 } }); const c = document.getElementById('view'), gl = c.getContext('webgl2'), p = new Uint8Array(c.width * c.height * 4); gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, p); let h = 0; for (let i = 0; i < p.length; i++) h = (h * 31 + p[i]) | 0; return h; };
      const first = F.names.filter(n => F.on[n]); F.all(false); let a = 0, again = sum(); for (let i = 0; i < 40 && a !== again; i++) { a = again; again = sum(); }   // (whoever is turning round has turned)
      F.all(true); const lit = sum(); F.all(false); const b = sum(); for (const n of first) F.set(n, true); return { names: F.names.length, first, soft: F.soft, a, again, lit, b }; });
    ok(fx && fx.names === 11 && fx.first.join() === (fx.soft ? '' : 'ground,contact,shadows,water,backlight,grade') && fx.a === fx.again && fx.lit !== fx.a && fx.b === fx.a, 'the look pass: every switch should be there, the six that ship should be on, and all off should change nothing: ' + JSON.stringify(fx));
    /* THE STAFF ARE SEEN AT WORK (the owner, 2026-12-23): where each one is drawn, every frame from here to the end of this page. crew.test.mjs holds the whole day without a browser */
    await g.page.evaluate(() => { const C = window.__course, W = window.__staff = { at: {}, cut: [0, 0], faced: [0, 0], card: [0, 0], wave: [0, 0], bad: '' }; let gk = 0, last = null; const sent = {}; let due = 0;
      /* which frame of a person's sheet was really drawn: 26 and 27 are an arm out, 37 to 39 the wave (tools/bake-people.mjs). -1 is nobody drawn */

      (function look() { requestAnimationFrame(look); const S = C.state(), I = C.info(); if (!S || !I || !I.crew) return; const m = C.ctx().map, B = m.walls.concat([{ x: m.snackShack.x, y: m.snackShack.y, w: 5, d: 4 }, { x: m.pads.cart_barn.x + 1, y: m.pads.cart_barn.y + 5.5, w: 7, d: 5 }, { x: m.late.fleet.x, y: m.late.fleet.y, w: 7, d: 5 }, { x: m.late.bar.x, y: m.late.bar.y, w: 6, d: 4 }]);
        for (const r in I.crew) { const a = I.crew[r]; if (r === 'caddies' || !a.on) continue; (W.at[r] = W.at[r] || {})[Math.round(a.x) + ',' + Math.round(a.y)] = 1; if (B.some(b => Math.abs(a.x - b.x) < b.w / 2 && Math.abs(a.y - b.y) < b.d / 2) || Math.hypot(a.x - 22.5, a.y - 49.5) < 5.5) W.bad = W.bad || r + ' at ' + a.x.toFixed(1) + ',' + a.y.toFixed(1); }
        if (gk && gk !== S.gkAt && last) { const q = C.ctx().route.holes[gk].green; W.cut[1]++; if (Math.hypot(last.x - q.x, last.y - q.y) < m.draw.greenR + 2) W.cut[0]++; } gk = S.gkAt; last = I.crew.greenskeeper;
        const c = I.crew.clerk, h = S.queue.length ? S.groups[S.queue[0] - 1] : null; if (c && c.work && h && !c.moving && (c.k < 0.33 || c.k >= 0.76)) { W.faced[1]++; if (Math.cos(Math.atan2(h.x - c.x, -(h.y - c.y)) - c.yaw) > 0.8) W.faced[0]++; }
        if (c && c.work && h && !c.moving && c.k >= 0.8 && c.col >= 0) { W.card[1]++; if (c.col === 26 || c.col === 27) W.card[0]++; }
        const st = I.crew.starter; if (due && !--due && st.col >= 0) { W.wave[1]++; if (st.col >= 37 && st.col <= 39) W.wave[0]++; }
        for (const q of S.groups) { if (sent[q.id] === false && q.sent && st && !st.moving && Math.hypot(st.x - q.x, st.y - q.y) < 9) due = 2; sent[q.id] = !!q.sent; } })(); });
    /* AND THE GUESTS USE THE PLACE (the owner, 2026-12-24; guests.js), every frame: a golfer on a mat in a frame of the swing while the baskets go down, somebody of each
       group the shop sold to seen at it, nobody at practice while their group is out on the course, and nobody inside a building or on the water. guests.test.mjs holds whole days of it */
    await g.page.evaluate(() => { const C = window.__course, W = window.__guests = { swing: 0, falls: 0, sale: [0, 0], due: {}, wrong: '', bad: '', at: {} }; let balls = -1;
      (function look() { requestAnimationFrame(look); const S = C.state(), I = C.info(); if (!S || !I || !I.guests) return; const m = C.ctx().map, B = m.walls.concat([{ x: m.snackShack.x, y: m.snackShack.y, w: 5, d: 4 }, { x: m.pads.cart_barn.x + 1, y: m.pads.cart_barn.y + 5.5, w: 7, d: 5 }, { x: m.late.fleet.x, y: m.late.fleet.y, w: 7, d: 5 }, { x: m.late.bar.x, y: m.late.bar.y, w: 6, d: 4 }]), t = S.tick / 10, on = I.guests.on;
        if (balls > S.baskets) W.falls++; balls = S.baskets;
        for (const q of on) { const g = S.groups[q.g - 1], out = g.st === 'play' || g.hi > 0 && !['leave', 'off', 'gone'].includes(g.st); if (q.at) W.at[q.at] = (W.at[q.at] || 0) + 1;
          if (q.at === 'range' && q.pose === 'swing' && q.col >= 9 && q.col <= 12) W.swing++;   // columns 9 to 12 are the swing (render.js pplPut)
          if (out && ['range', 'green', 'short'].includes(q.at)) W.wrong = W.wrong || q.g + ':' + q.m + ' at ' + q.at + ', group ' + g.st;
          if (!q.with && B.some(b => Math.abs(q.x - b.x) < b.w / 2 && Math.abs(q.y - b.y) < b.d / 2) || Math.hypot(q.x - 22.5, q.y - 49.5) < 5.5) W.bad = W.bad || q.g + ':' + q.m + ' at ' + q.x.toFixed(1) + ',' + q.y.toFixed(1); }
        if (S.fx.shop > 0) for (const g of S.groups) if (g.check && W.due[g.id] === undefined) { W.due[g.id] = t; W.sale[1]++; }
        for (const id in W.due) if (W.due[id] >= 0) { if (on.some(q => q.g === +id && q.at === 'shop')) { W.due[id] = -1; W.sale[0]++; } else if (t - W.due[id] > 6) W.due[id] = -1; } })(); });
    await g.page.evaluate(async () => { await window.__course.art; window.__course.auto(true); window.__course.scale(20); });
    await g.page.waitForFunction(() => window.__course.state().phase === 'open' && window.__course.state().groups.filter(q => q.st === 'play').length > 1, null, { timeout: 60000 }).catch(() => {});
    /* the counter is the clerk's for a moment: the bot's hands off, and you across the plaza */
    await g.page.evaluate(() => { const C = window.__course, p = C.state().player; C.auto(false); p.x = -6; p.y = -14; p.go = false; p.dir = -1; p.vx = p.vy = 0; C.scale(1); C.look(3, -8, 9.5); }); await g.page.waitForFunction(() => window.__staff.faced[1] >= 6 && window.__staff.card[1] >= 4, null, { timeout: 20000 }).catch(() => {}); await g.page.evaluate(() => window.__course.auto(true));
    await g.page.evaluate(() => window.__course.scale(1)); await g.page.waitForTimeout(3000);
    await g.page.evaluate(() => window.__course.look(-30, -21, 9.5)); await g.page.waitForFunction(() => window.__guests.swing > 2 && window.__guests.falls > 0, null, { timeout: 15000 }).catch(() => {});
    const spots = [['the clubhouse', 2, -2, 9.5], ['the barn', 20, -8, 9.5], ['the first tee', 8, 16, 9.5], ['the 18th green', 28, -34, 9.5], ['the range', -28, -28, 9.5], ['the pump house', 40, 28, 9.5], ['driving past the clubhouse', 2, -2, 13], ['driving by the pump house', 40, 28, 13]], top = { calls: 0, triangles: 0 };
    for (const [name, x, y, zoom] of spots) {
      await g.page.evaluate(([x, y, zoom]) => window.__course.look(x, y, zoom), [x, y, zoom]); await g.page.waitForTimeout(900);
      const i = await g.page.evaluate(() => window.__course.info());
      ok(i.calls < 150 && i.triangles < 100000, 'a grown course at ' + name + ' is over the draw budget: ' + i.calls + ' calls, ' + i.triangles + ' triangles');
      top.calls = Math.max(top.calls, i.calls); top.triangles = Math.max(top.triangles, i.triangles);
    }
    await g.page.evaluate(() => { window.__course.look(); window.__course.scale(4); }); await g.page.waitForFunction(() => window.__staff.cut[1] >= 14, null, { timeout: 15000 }).catch(() => {}); await g.page.evaluate(() => window.__course.scale(1));
    /* a group sent off, with the first tee in view; and each beverage cart, looked at where it is */
    await g.page.evaluate(() => { const C = window.__course, h = C.ctx().route.holes[C.ctx().route.plan[0]]; C.scale(2); C.look(h.tee.x, h.tee.y, 9.5); }); await g.page.waitForFunction(() => window.__staff.wave[1] >= 1, null, { timeout: 25000 }).catch(() => {}); await g.page.evaluate(() => window.__course.scale(1));
    const bev = await g.page.evaluate(async () => { const C = window.__course, seen = []; for (let i = 0; i < 2; i++) { let ok = false; for (let n = 0; n < 40 && !ok; n++) { const b = C.info().crew.bevs[i]; if (!b) break; C.look(b.x, b.y, 9.5); await new Promise(r => requestAnimationFrame(r)); ok = C.info().crew.bevs[i].shown; } seen.push(ok); } const S = C.state(), I = C.info(); C.look(); return { seen, n: I.crew.bevs.length, hired: S.staff.driver, staff: Object.keys(S.staff).length, listed: Object.keys(I.crew).filter(r => !['gm', 'caddies', 'bevs'].includes(r)).every(r => r in S.staff) }; });
    ok(bev.n === 2 && bev.seen.every(Boolean) && bev.hired === 1 && bev.staff === Object.keys(CONFIG.economy.staff).length && bev.listed, 'the staff: eighteen holes should show two beverage carts and count one driver: ' + JSON.stringify(bev));
    const crew = await g.page.evaluate(() => { const W = window.__staff; return { places: Object.fromEntries(Object.keys(W.at).map(r => [r, Object.keys(W.at[r]).length])), cut: W.cut, faced: W.faced, card: W.card, wave: W.wave, bad: W.bad, want: Object.keys(window.__course.state().staff) }; });
    ok(crew.want.length > 6 && crew.want.every(r => crew.places[r] >= 5), 'the staff: somebody hired hardly moved: ' + JSON.stringify(crew.places));
    ok(crew.cut[1] >= 5 && crew.cut[0] / crew.cut[1] >= 0.75, 'the staff: the greenskeeper was not drawn on the green being cut: ' + crew.cut.join(' of '));
    ok(crew.faced[1] > 0 && crew.faced[0] / crew.faced[1] >= 0.8, 'the staff: the clerk did not face the golfer being checked in: ' + crew.faced.join(' of ')); ok(!crew.bad, 'the staff: drawn inside a building or on the water: ' + crew.bad);
    ok(crew.card[1] > 0 && crew.card[0] / crew.card[1] >= 0.9, 'the staff: the clerk was not drawn handing the card over: ' + crew.card.join(' of ')); ok(crew.wave[1] > 0 && crew.wave[0] === crew.wave[1], 'the staff: the starter was not drawn waving a group off: ' + crew.wave.join(' of '));
    const guests = await g.page.evaluate(() => { const W = window.__guests; return { swing: W.swing, falls: W.falls, sale: W.sale, wrong: W.wrong, bad: W.bad, at: Object.keys(W.at) }; });
    ok(guests.swing > 2 && guests.falls > 0, 'the guests: with a range built nobody was drawn swinging on a mat as the baskets went down: ' + JSON.stringify(guests)); ok(guests.sale[1] > 4 && guests.sale[0] / guests.sale[1] >= 0.8, 'the guests: the shop sold to a group and nobody of it was drawn there: ' + guests.sale.join(' of '));
    ok(!guests.wrong, 'the guests: drawn at a practice place with their group on the course: ' + guests.wrong); ok(!guests.bad, 'the guests: drawn inside a building or on the water: ' + guests.bad);
    notes.push('the guests: a shop sale was seen at the shop for ' + guests.sale.join(' of ') + ' groups, ' + guests.swing + ' looks at a swing on the range, places used: ' + guests.at.join(', '));
    notes.push('the staff: the card was handed over in ' + crew.card.join(' of ') + ' looks, waved off ' + crew.wave.join(' of ') + ', two beverage carts and one driver');
    notes.push('the staff: on ' + crew.cut.join(' of ') + ' greens as they were cut, the clerk faced ' + crew.faced.join(' of ') + ', places stood: ' + Object.entries(crew.places).map(q => q.join(' ')).join(', '));
    await g.page.evaluate(() => { window.__course.look(); for (const v of document.querySelectorAll('.veil.on')) v.classList.remove('on'); document.getElementById('mapBtn').click(); }); await g.page.waitForTimeout(2500);
    const m = await g.page.evaluate(() => ({ on: document.body.classList.contains('map'), i: window.__course.info() }));
    ok(m.on && m.i.calls < 150 && m.i.triangles < 100000, 'the Map of a grown course is over the draw budget: ' + JSON.stringify([m.on, m.i.calls, m.i.triangles]));
    ok(g.errors.length === 0, 'a grown course: console errors: ' + g.errors.slice(0, 4).join(' | '));
    notes.push('a grown course: at most ' + top.calls + ' draw calls and ' + top.triangles + ' triangles close up, ' + m.i.calls + ' and ' + m.i.triangles + ' on the Map');
    await g.context.close();
  }
  /* ---- THE STAFF SECTION (the owner, 2026-12-11): one screen for every job. Post an ad, train and assign from
     wherever you stand. No place card sells a staff choice. ---- */
  {
    const st = sim.newCourse(CONFIG, MAP, 81); st.cash = 5000; st.shiftsFiled = 4;
    for (const id of ['cart_barn', 'putting_green', 'driving_range']) st.unlocks[id] = 'done';
    const f = await open({ viewport: { width: 390, height: 844 } }, { device: { course: st, queue: [], uid: null, lost: false } });
    await f.page.waitForTimeout(600); await viaMenu(f.page, 'staff'); await f.page.waitForTimeout(400);
    const seen = await f.page.evaluate(() => {
      const S = window.__course.state(), el = document.getElementById('staff');
      return { on: el.classList.contains('on'), heads: [...el.querySelectorAll('h3')].map(h => h.textContent), jobs: el.querySelectorAll('.job').length, wide: el.scrollWidth > innerWidth,
        team: el.querySelectorAll('.job .pic img').length, ads: [...el.querySelectorAll('.job .acts button')].filter(b => /candidates/.test(b.textContent)).length, cash: S.cash, level: Object.values(S.staff).reduce((a, b) => a + b, 0) };
    });
    ok(seen.on && seen.heads.includes('Your team') && seen.heads.includes('Open jobs') && seen.team === 3 && seen.ads >= 2 && !seen.wide, 'staff: the Staff button should open one screen with your team and the open jobs with their ads: ' + JSON.stringify(seen));
    const did = await f.page.evaluate(async () => {
      const S = window.__course.state(), el = document.getElementById('staff'), c0 = S.cash, l0 = Object.values(S.staff).reduce((a, b) => a + b, 0);
      [...el.querySelectorAll('.job .acts button')].find(b => /^Train/.test(b.textContent)).click(); await new Promise(r => setTimeout(r, 500));   /* (another choice, not the same tap landing twice: main.js staffBuy) */
      const c1 = S.cash, l1 = Object.values(S.staff).reduce((a, b) => a + b, 0);
      [...el.querySelectorAll('.job .acts button')].find(b => /candidates/.test(b.textContent) && !b.disabled).click(); await new Promise(r => setTimeout(r, 200));
      return { trained: !S.crew.clerk.raw, train: c0 - c1, up: l1 - l0, ad: c1 - S.cash, posts: Object.keys(S.posts || {}).length, out: [...el.querySelectorAll('.job h4')].some(h => /The ad is out/.test(h.textContent)), on: el.classList.contains('on') };
    });
    ok(did.train === CONFIG.economy.training.raw.cost.clerk && did.up === 0 && did.trained && did.ad > 0 && did.posts === 1 && did.out && did.on, 'staff: training and posting an ad should both work from the Staff screen, wherever you stand: ' + JSON.stringify(did));
    /* WHO TEACHES IS ONE TAP, and what it would bring is said before it, in the sim's numbers. The job they leave is taken by somebody in training */
    const teach = await f.page.evaluate(async () => { const m = await import('/course/sim.js'), C = window.__course, S = C.state(), job = () => [...document.querySelectorAll('#staffList .job')].find(q => /^Putting Coach/.test(q.querySelector('h4').textContent)), b = [...job().querySelectorAll('button.wide')], first = b[0], said = first.textContent, name = first.firstChild.textContent.replace('Use ', '');
      const role = Object.keys(S.crew).find(r => S.crew[r].name.startsWith(name)), who = S.crew[role], d = m.lessonDeal(S, C.ctx().cfg, 'putter', who, S.staff[role]); await new Promise(q => setTimeout(q, 500)); first.click(); await new Promise(q => setTimeout(q, 300));
      return { n: b.length, said, d, is: S.crew.putter && S.crew.putter.name === who.name, next: S.crew[role] && S.crew[role].raw === 1 && S.crew[role].name !== who.name, card: job().textContent }; });
    ok(teach.n >= 2 && teach.said.includes('About ' + teach.d.pupils + ' pupil') && teach.said.includes('$' + teach.d.pay + ' a day') && (!teach.d.lost || teach.said.includes(teach.d.lost + ' say')) && teach.is && teach.next, 'lessons: putting somebody to teach should be one tap that says first what it brings: ' + JSON.stringify(teach));
    /* and a move says what each of them would do */
    const mv = await f.page.evaluate(async () => { [...document.querySelectorAll('#staffList .job')].find(q => /^Starter/.test(q.querySelector('h4').textContent)).querySelector('.acts button:last-child').click(); await new Promise(q => setTimeout(q, 500)); return [...document.querySelectorAll('#crewMore button')].filter(b => /^Move to/.test(b.textContent)).map(b => b.textContent); });
    ok(mv.length > 1 && mv.every(x => /\d/.test(x) || /greens\./.test(x)) && !mv.some(x => /trade jobs/.test(x)), 'staff: a move should say its result in numbers: ' + JSON.stringify(mv));
    ok(f.errors.length === 0, 'staff: console errors: ' + f.errors.slice(0, 4).join(' | '));
    notes.push('staff: ' + seen.jobs + ' jobs on one screen; trained for $' + did.train + ' and posted an ad for $' + did.ad + ' without walking anywhere');
    await f.context.close();
  }
}

/* ---- WHAT A TESTER FOUND (2026-12-22): a lost day says why, the goal is on the purse all day, a tap on the line never stops the day,
   times carry, no card shows a change that is not one, a decision put off comes back in time, and the evening offers the big goals ---- */
{
  const sim = await import('../sim.js'), { CONFIG } = await import('../config.js'), { MAP } = await import('../map.js');
  const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, play = async (course, opts = phone) => (await open(opts, { device: { course, queue: [], uid: null, lost: false } }));
  const purse = page => page.evaluate(() => { const S = window.__course.state(), t = S.tally, pill = document.getElementById('cashPill'), num = id => +document.getElementById(id).textContent.replace(/[^0-9]/g, ''), of = document.getElementById('cashOf').textContent, bar = document.getElementById('bar'), top = document.getElementById('menuBtn').getBoundingClientRect(), stars = document.getElementById('starsPill').getBoundingClientRect(), q = pill.getBoundingClientRect();
    return { reads: num('cash'), of, goal: S.goal, cash: S.cash, took: t.fees - t.refunds + t.tips + t.extras, bar: bar.offsetParent ? parseFloat(document.getElementById('barFill').style.width) : -1, fits: pill.scrollWidth <= pill.clientWidth + 1 && q.height < 64 && q.right <= stars.left && stars.right <= top.left && top.right <= innerWidth, ...(() => { const b = document.getElementById('bank'), n = document.getElementById('bankN'), k = b.getBoundingClientRect(); return { bank: b.offsetParent ? num('bankN') : -1, clear: !b.offsetParent || (k.top >= q.bottom && k.right <= innerWidth && n.getBoundingClientRect().right <= k.right) }; })() }; });
  const dayPurse = q => q.bank === q.cash && q.clear && q.reads === q.took && q.of === 'of $' + q.goal.toLocaleString('en-US') && Math.abs(q.bar - Math.min(100, q.took / q.goal * 100)) < 0.01;
  /* 1 and 2: a day spent on the mower with nothing to spend. The goal is on the purse whatever the cash is, and the card gives the reason */
  const poor = unstaffed(CONFIG, MAP, 2); poor.cash = 13; poor.shiftsFiled = 1;
  const a = await play(poor), pa = a.page;
  await pa.evaluate(() => { window.__course.state().player.mode = 'mower'; }); await pa.waitForTimeout(600);
  const morning = await purse(pa); await pa.evaluate(() => { const S = window.__course.state(); S.tally.fees += 7; S.cash += 7; }); await pa.waitForTimeout(1500); const sold = await purse(pa); ok(morning.reads === 0 && morning.cash === 13 && dayPurse(morning) && morning.fits && dayPurse(sold) && sold.took > 0, 'the purse: one wording all day, today against the goal, before the first sale and after it (a tester, 2026-12-24): ' + JSON.stringify([morning, sold]));
  await pa.evaluate(() => window.__course.scale(14)); await pa.waitForFunction(() => document.getElementById('results').classList.contains('on'), null, { timeout: 180000 });
  const lost = await pa.evaluate(() => { const S = window.__course.state(), see = id => { const e = document.getElementById(id); return e.offsetParent ? e.textContent : ''; }, n = {}; for (const v of S.notes) if (/^(counter|tee|course)$/.test(v.why)) n[v.why] = (n[v.why] || 0) + v.size; const top = Object.keys(n).sort((x, y) => n[y] - n[x])[0]; return { title: see('resTitle'), why: see('resCause'), lesson: see('resLesson'), top, n: n[top] }; });
  ok(/lost/.test(lost.title) && lost.top === 'counter' && /^\d+ groups? left before check in\. Be at the counter, or save up for a Front Desk Clerk\.$/.test(lost.lesson), 'a lost day: with nobody at the counter and nothing affordable the lesson should be to be there, not to buy something: ' + JSON.stringify(lost));
  await leaveResult(pa, '#afterBtn'); await pa.waitForTimeout(900);
  const evening = await purse(pa); ok(evening.reads === evening.cash && evening.of === 'to spend' && evening.bar === -1 && evening.bank === -1, 'the purse: after hours it should read the cash you have to spend, with no bar: ' + JSON.stringify(evening));
  /* and with somebody in training at the desk the lesson is about them, by name, with the price of it */
  { let n = 0; const slow = i => { const c = sim.newCourse(CONFIG, MAP, i); c.shiftsFiled = c.days = 3; c.take = 90; c.cash = 120; c.sits = { seen: CONFIG.situations.list.map(x => [x.id, 3]) }; return c; };
    for (let i = 1; i < 60 && !n; i++) { const c = slow(i), x = sim.makeCtx(c, CONFIG, MAP), S = sim.startShift(c, CONFIG, MAP); while (S.phase !== 'after') sim.step(S, x); if (S.notes.filter(v => v.why === 'counter').length > 1 && S.tally.fees + S.tally.tips + S.tally.extras < S.goal) n = i; }
    const e = await play(slow(n)), q = e.page; await q.evaluate(() => window.__course.scale(14)); await q.waitForFunction(() => document.getElementById('results').classList.contains('on'), null, { timeout: 180000 });
    const said = await q.evaluate(() => { const S = window.__course.state(); return { title: document.getElementById('resTitle').textContent, lesson: document.getElementById('resLesson').textContent, who: S.crew.clerk.name.split(' ')[0], cost: window.__course.ctx().cfg.economy.training.raw.cost.clerk }; });
    ok(n && /lost/.test(said.title) && said.lesson.endsWith('Train ' + said.who + ' for $' + said.cost + '.') && /left before check in/.test(said.lesson), 'a lost day: with somebody in training at the desk the lesson should be to train them: ' + JSON.stringify(said));
    await leaveResult(q, '#afterBtn'); await q.waitForTimeout(700); const line = await lineSays(q, /^Train .* Open Staff\.$/, 6000); ok(line === 'Train ' + said.who + ' for $' + said.cost + '. Open Staff.', 'the evening: training them should come before a price on the ground: "' + line + '"'); await e.context.close(); }
  /* 4: times carry */
  const times = await pa.evaluate(() => [59.4, 59.6, 119.7, 120, 65, 0].map(window.__course.minSec)); ok(times.join() === '0:59,1:00,2:00,2:00,1:05,0:00', 'times: seconds should carry into the minutes: ' + times.join());
  ok(a.errors.length === 0, 'a lost day: console errors: ' + a.errors.slice(0, 4).join(' | ')); await a.context.close();

  /* 3: every group is off. A tap on the line leaves the day running and the course in view, and the Map says it is paused */
  const c = await play(poor), pc = c.page;
  await pc.evaluate(() => { window.__course.auto(true); window.__course.scale(10); });
  await pc.waitForFunction(() => /^closing/.test(window.__course.goal().key) && window.__course.state().phase === 'open', null, { timeout: 180000, polling: 20 }); await pc.evaluate(() => { window.__course.auto(false); window.__course.scale(1); window.__course.ctx().cfg.shift.openS += 300; });   // (the gates stay open longer here: this stretch runs fast, and everything below is looked at inside it)
  await pc.waitForFunction(() => /sent off|still out|walking in/.test(document.getElementById('goalText').textContent), null, { timeout: 12000 }).catch(() => {});
  const t0 = (await sum(pc)).tick, saidOff = await pc.evaluate(() => document.getElementById('goalText').textContent); await pc.click('#goalText'); await pc.waitForTimeout(1200);
  const tap = await pc.evaluate(() => ({ tick: window.__course.state().tick, map: document.body.classList.contains('map'), sheet: !!document.querySelector('.veil.on'), line: document.getElementById('goalText').textContent }));
  ok(/sent off|still out|walking in/.test(saidOff) && tap.tick > t0 + 3 && !tap.map && !tap.sheet && /^Nothing to do/.test(tap.line), 'every group off: a tap on the line stopped the day or opened something: ' + JSON.stringify([saidOff, t0, tap]));
  if (await pc.evaluate(() => window.__course.state().phase === 'open')) { await viaMenu(pc, 'mapBtn'); await pc.waitForTimeout(300); ok(await pc.evaluate(() => { const h = document.getElementById('mapHint'); return getComputedStyle(h).display !== 'none' && h.textContent === 'Paused. Tap to go back.'; }), 'the Map: it stops the day and does not say so'); }
  /* THE QUIET STRETCH RUNS ON (main.js calm): fast with nothing to do, normal speed under a hand and before a job of yours can start, and
     speed never costs a golfer. Speed is read against the page's own clock (a frame counts for 0.1 s at most), so a slow machine reads the same */
  await pc.evaluate(() => { if (document.body.classList.contains('map')) document.getElementById('view').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    const C = window.__course, W = window.__watch = { off: 0, was: C.state().tally.walkOffs, fast: 0, early: 0, sent: false }; let p = C.pace();
    const f = () => { const S = C.state(), n = S.tally.walkOffs, q = C.pace(); if (n > W.was && S.phase === 'open' && (p > 1 || q > 1)) W.off += n - W.was; W.was = n; p = q; if (q > 1) W.fast++; if (W.sent && q > 1 && S.groups.some(g => g.st === 'toSnack' || g.st === 'snack')) W.early++; requestAnimationFrame(f); }; f(); });
  const speed = ms => pc.evaluate(ms => new Promise(res => { const C = window.__course, k = C.state().tick; let last = performance.now(), t = 0; const from = last;
    const f = now => { t += Math.min(0.1, Math.max(0, now - last) / 1000); last = now; if (now - from < ms) requestAnimationFrame(f); else res((C.state().tick - k) / 10 / t); }; requestAnimationFrame(f); }), ms);
  const upToSpeed = () => pc.waitForFunction(() => window.__course.pace() === window.__course.ctx().cfg.shift.fastSpeed, null, { timeout: 15000, polling: 20 }).then(() => true, () => false);
  const quick = CONFIG.shift.fastSpeed, came = await upToSpeed(), ran = await speed(700), fastLine = await lineSays(pc, /Fast forward to closing/, 3000);
  ok(came && ran > quick * 0.6 && fastLine, 'the quiet stretch: with every group off and nothing to do the day should run ' + quick + ' times as fast and say so: ' + JSON.stringify([came, ran, fastLine]));
  await pc.mouse.move(195, 420); await pc.mouse.down(); await pc.mouse.move(150, 420, { steps: 3 }); const dragged = await speed(500); await pc.mouse.up(); const let0 = await speed(500), again8 = await upToSpeed();
  ok(dragged < 1.6 && let0 < 1.6 && again8, 'the quiet stretch: a drag should bring normal speed back, hold it for a moment after, and then let the day run on: ' + JSON.stringify([dragged, let0, again8]));
  /* a group heads for a Snack Shack with nobody hired in it: normal speed from its first step there, not once it is waiting */
  await pc.evaluate(() => { const C = window.__course, S = C.state(), at = C.ctx().map.snack.spot, g = S.groups.find(v => v.st === 'play') || S.groups[S.groups.length - 1]; window.__watch.sent = true;
    S.pads.snack_shack = Object.assign({}, S.pads.snack_shack, { st: 'done' }); S.snackUp = true; S.fx.snack = 2; if (S.busy[g.ord] === g.id) S.busy[g.ord] = 0; g.hi = 1; g.st = 'toSnack'; g.ws = 0; g.adv = S.tick; g.x = at.x - 6; g.y = at.y; g.path = [{ x: at.x, y: at.y }]; g.pi = 0; });
  const walkIn = await speed(400); await pc.waitForFunction(() => window.__course.goal().key === 'snack', null, { timeout: 8000, polling: 20 }).catch(() => {});
  const job = await pc.evaluate(() => ({ key: window.__course.goal().key, early: window.__watch.early, pace: window.__course.pace() }));
  ok(walkIn < 1.6 && job.key === 'snack' && job.early <= 1 && job.pace === 1, 'the quiet stretch: a group on its way to a stand you run should bring normal speed back before it gets there: ' + JSON.stringify([walkIn, job]));
  await pc.evaluate(() => { window.__course.state().fx.snack = 0; window.__course.auto(true); }); await pc.waitForFunction(() => window.__course.state().groups.every(g => g.st === 'gone'), null, { timeout: 120000 });
  const calmDay = await pc.evaluate(() => window.__watch); ok(calmDay.off === 0 && calmDay.fast > 10, 'the quiet stretch: a group walked off while the day ran fast: ' + JSON.stringify(calmDay));
  notes.push('the quiet stretch: ran ' + ran.toFixed(1) + ' times as fast, ' + dragged.toFixed(1) + ' under a thumb, ' + walkIn.toFixed(1) + ' with a job on its way');
  ok(c.errors.length === 0, 'every group off: console errors: ' + c.errors.slice(0, 4).join(' | ')); await c.context.close();

  /* 6: a decision comes up in the first seconds, as a button beside the line, and the job is still in the line (2026-12-26: it hid the mowing). Put off, the button stays, and is there as the gates open with golfers still to come. Every line in between is watched (a hot day is only asked about once there is a Snack Shack) */
  let seed = 0; const fourth = i => { const q = unstaffed(CONFIG, MAP, i); q.shiftsFiled = 3; q.cash = 48; q.unlocks.snack_shack = 'done'; return q; };
  for (let i = 1; i < 400 && !seed; i++) { const x = sim.startShift(fourth(i), CONFIG, MAP); if (x.sit && x.sit.id === 'water') seed = i; }
  const d = await play(fourth(seed)), pd = d.page;
  await pd.waitForFunction(() => !document.getElementById('sitBtn').hidden, null, { timeout: 20000 }).catch(() => {});
  const up = await pd.evaluate(() => ({ shown: !document.getElementById('sitBtn').hidden, job: window.__course.goal().key, s: window.__course.state().tick / window.__course.ctx().cfg.shift.tick }));
  await pd.evaluate(() => document.getElementById('sitBtn').click()); await pd.waitForTimeout(450); const note = await pd.evaluate(() => document.getElementById('sitNote').textContent);
  await pd.evaluate(() => document.getElementById('closeSit').click()); await pd.waitForTimeout(600); const stays = await pd.evaluate(() => !document.getElementById('sitBtn').hidden && !document.querySelector('.veil.on'));
  /* a hand that stands where the line sends it (the page's bot never meets a decision) */
  const again = await pd.evaluate(() => new Promise(res => { const C = window.__course; C.scale(5); const o = setInterval(() => { const S = C.state(); let g = C.goal(); if (g && g.job) g = g.job;
    if (document.getElementById('sitBtn').hidden && S.phase !== 'after') { clearInterval(o); C.scale(1); res({ phase: 'the button went', late: 0, left: 0, all: 1 }); return; } if (S.phase !== 'dawn') { clearInterval(o); C.scale(1); res({ phase: S.phase, late: S.tick / 10 - S.dawnS, left: S.groups.filter(v => v.st === 'sched').length, all: S.groups.length }); return; }
    S.player.mode = 'walk'; if (/^(mow|home|park)/.test(g.key)) for (const n of S.open) S.greens[n] = 100; else if (!g.act) { S.player.x = g.x; S.player.y = g.y; S.player.go = false; } }, 40); }));
  ok(seed && up.shown && up.job === 'mower' && stays && up.s < 12 && /You have \$48/.test(note) && again.phase === 'open' && again.late < 15 && again.left > again.all / 2, 'something came up: it should be raised in the first seconds beside the mowing, and put off it should stay by the line as the gates open: ' + JSON.stringify({ seed, up, note, again }));
  ok(d.errors.length === 0, 'something came up: console errors: ' + d.errors.slice(0, 4).join(' | ')); await d.context.close();

  /* 5: no card, Build row or Staff line says a thing goes from a number to the same number. 7: the evening's three prices hold the big goal you
     can pay for, its card leads with it, and no card reads "All built" over something for sale. 2 again: the purse with long numbers in it */
  const rich = unstaffed(CONFIG, MAP, 85); rich.cash = 806000; rich.tier = 'tour'; rich.stars = 4.8; rich.shiftsFiled = 201; rich.records = Object.assign({}, rich.records, { tour: 1 });
  for (const h of rich.holes) { h.open = true; rich.unlocks['hole_' + h.ord] = 'done'; } for (const id in CONFIG.economy.pads) rich.unlocks[id] = 'done';
  const full = JSON.parse(JSON.stringify(rich)); for (const id in CONFIG.economy.upgrades) { rich.levels[id] = 2; full.levels[id] = CONFIG.economy.upgrades[id].max || CONFIG.economy.upgradeMax; }
  for (const role in CONFIG.economy.staff) if (role !== 'pro') { rich.staff[role] = 1; full.staff[role] = 2; }
  const small = unstaffed(CONFIG, MAP, 86); small.cash = 700; small.shiftsFiled = 30; small.levels.shop = 3; small.levels.shed = 2;
  let read = 0, eve = null;
  for (const [name, course] of [['a small course', small], ['a grown one', rich], ['one with every level built', full]]) {
    const e = await play(course), pe = e.page; await pe.waitForTimeout(500);
    const texts = await pe.evaluate(async () => { const C = window.__course, S = C.state(), wait = ms => new Promise(q => setTimeout(q, ms)), out = [], built = [], same = []; const $ = id => document.getElementById(id);
      for (const pid in C.ctx().cfg.economy.places) { C.openPlace(pid); await wait(20); out.push([pid, $('place').textContent]);
        for (const g of document.querySelectorAll('#placeGains .gain')) { const b = g.querySelector('b'), v = b ? b.textContent.split(' \u2192 ') : []; if (v.length > 1 && v[0] === v[1]) same.push(pid + ': ' + g.textContent); }
        if (/All built/.test($('placeNote').textContent) && [...document.querySelectorAll('#placeList button.go')].some(b => /\$[1-9]/.test(b.textContent) && !/Max|Yours/.test(b.textContent))) built.push(pid); $('closePlace').click(); }
      document.querySelector('#tabs [data-tab="build"]').click(); for (const t of [0, 1, 2]) { document.querySelectorAll('#bookTabs button')[t].click(); for (const r of $('bookList').children) out.push(['Build', r.textContent]); } $('closeBook').click();
      document.querySelector('#tabs [data-tab="staff"]').click(); await wait(50); for (const r of $('staffList').querySelectorAll('p,button')) out.push(['Staff', r.textContent]); $('closeStaff').click(); return { out, built, same }; });
    const bad = texts.same.slice(), trim = v => v.replace(/[.,]+$/, '');
    for (const [where, t] of texts.out) { read++; for (const m of t.matchAll(/from (\S+) to (\S+)/gi)) if (trim(m[1]) === trim(m[2])) bad.push(where + ': ' + m[0]);
      for (const m of t.matchAll(/([$\d][\d.,]*%?)[^.,]*, (?:up from|not) ([$\d][\d.,]*%?)/g)) if (trim(m[1]) === trim(m[2])) bad.push(where + ': ' + m[0]); }
    ok(bad.length === 0, name + ': a card shows a change from a number to the same number: ' + bad.slice(0, 5).join(' | '));
    for (const [where, t] of texts.out) for (const m of t.matchAll(/goes (\d+) to (\d+)|in: (\S+), not (\S+)|Golfers pay \$(0\.00) more/g)) if (m[5] || (m[1] && m[1] === m[2]) || (m[3] && m[3] === m[4])) bad.push(where + ': ' + m[0]);
    ok(bad.length === 0, name + ': a row of Build shows a change that is not one: ' + bad.slice(0, 5).join(' | '));
    ok(name !== 'a small course' || texts.out.some(v => v[0] === 'Build' && /Golfers pay \$\d+\.\d\d more/.test(v[1])), name + ': no hole says what its next step does to the price of a round');
    ok(texts.built.length === 0, name + ': a card reads "All built" with something still for sale: ' + texts.built.join());
    if (name !== 'a small course') {
      /* the widest numbers a purse holds, on this phone and a narrow one */
      for (const w of [390, 360]) { await pe.setViewportSize({ width: w, height: 844 }); const wide = await pe.evaluate(async () => { const S = window.__course.state(), was = [S.goal, S.tally.fees]; S.goal = 112000; S.tally.fees += 148000; await new Promise(q => setTimeout(q, 900)); return was; }); const q = await purse(pe); ok(dayPurse(q) && q.fits, 'the purse: $148,000 of $112,000 does not fit at ' + w + ' wide: ' + JSON.stringify(q)); await pe.evaluate(v => { const S = window.__course.state(); S.goal = v[0]; S.tally.fees = v[1]; }, wide); }
      await pe.setViewportSize({ width: 390, height: 844 });
      /* the evening: straight to it (nobody is coming today) */
      await pe.evaluate(() => { const C = window.__course, S = C.state(); S.sit = null; for (const g of S.groups) g.st = 'gone'; S.queue.length = 0; C.scale(20); });
      await pe.waitForFunction(() => document.getElementById('results').classList.contains('on'), null, { timeout: 120000 }); await pe.evaluate(() => window.__course.scale(1)); await leaveResult(pe, '#afterBtn'); await pe.waitForTimeout(1500);
      eve = await pe.evaluate(() => { const C = window.__course, m = C.mainOf('clubhouse'); C.openPlace('clubhouse'); return { night: C.night(), leads: m && m.kind, label: [...document.querySelectorAll('.price')].map(x => x.textContent), lv: document.getElementById('placeLv').textContent, note: document.getElementById('placeNote').textContent, buy: document.getElementById('placeBuy').textContent, half: document.querySelector('#place .card').offsetHeight / innerHeight }; });
      ok(eve.night.some(p => p.pid === 'clubhouse' && p.cost === CONFIG.clubs.landCost) && eve.leads === 'land' && eve.label.some(t => /^A second club/.test(t)) && /land/.test(eve.lv) && /Buy/.test(eve.buy) && !/All built/.test(eve.note) && eve.half <= 0.5, name + ', after hours: a second club you can pay for should be one of the three prices and lead the Clubhouse card: ' + JSON.stringify(eve));
      const q = await purse(pe); ok(q.reads === q.cash && q.of === 'to spend' && q.bank === -1 && q.fits, 'the purse: $' + q.cash + ' to spend does not fit: ' + JSON.stringify(q));
    }
    ok(e.errors.length === 0, name + ': console errors: ' + e.errors.slice(0, 4).join(' | ')); await e.context.close();
  }
  notes.push('a tester\'s finds: "' + lost.why + '"; a decision put off was back ' + again.late.toFixed(0) + ' s after the gates opened; ' + read + ' cards and rows read for a change that is not one; the evening offered ' + (eve ? eve.night.map(p => p.pid + ' $' + p.cost).join(', ') : '?'));
}

/* ---- YOUR CREW RUNS THE DAY (the owner, 2026-12-23): with somebody at every station it runs fast from the gates opening, waits for a decision, slows
   under a hand, stops for a sheet, and the day filed is the one its own commands give at any speed ---- */
{
  const sim = await import('../sim.js'), { CONFIG } = await import('../config.js'), { MAP } = await import('../map.js'), quick = CONFIG.shift.fastSpeed;
  const mk = i => { const c = unstaffed(CONFIG, MAP, i); c.shiftsFiled = c.days = 19; c.take = 700; c.cash = 900; c.stars = 3.6; c.reviews = Array.from({ length: CONFIG.stars.window }, () => 3.6); for (const id of ['cart_barn', 'snack_shack']) c.unlocks[id] = 'done'; for (const r of ['clerk', 'starter', 'greenskeeper', 'attendant', 'cook']) c.staff[r] = 2; c.miles = CONFIG.milestones.list.map(m => m.id); return c; };
  let seed = 0; for (let i = 1; i < 900 && !seed; i++) { const x = sim.startShift(mk(i), CONFIG, MAP); if (x.sit && x.sit.id === 'wedding' && !x.event) seed = i; }
  const t = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, { device: { course: mk(seed), queue: [], uid: null, lost: false } }), p = t.page;
  const speed = ms => p.evaluate(ms => new Promise(res => { const C = window.__course, k = C.state().tick; let last = performance.now(), t = 0; const from = last;
    const f = now => { t += Math.min(0.1, Math.max(0, now - last) / 1000); last = now; if (now - from < ms) requestAnimationFrame(f); else res((C.state().tick - k) / 10 / t); }; requestAnimationFrame(f); }), ms);
  const fast = () => p.waitForFunction(q => window.__course.pace() === q, quick, { timeout: 15000, polling: 20 }).then(() => true, () => false);
  /* dawn with a crew and no question (the owner, 2026-12-24): the wait for the gates runs fast too, and a thumb gives normal speed back */
  { let calmSeed = 0; for (let i = 1; i < 900 && !calmSeed; i++) { const x = sim.startShift(mk(i), CONFIG, MAP); if (!x.sit && !x.event) calmSeed = i; }
    const d = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, { device: { course: mk(calmSeed), queue: [], uid: null, lost: false } });
    const atDawn = await d.page.waitForFunction(q => window.__course.pace() === q && window.__course.state().phase === 'dawn', quick, { timeout: 15000, polling: 20 }).then(() => true, () => false);
    await d.page.touchscreen.tap(195, 420); await d.page.waitForTimeout(120); const held = await d.page.evaluate(() => window.__course.pace());
    ok(calmSeed && atDawn && held === 1, 'your crew runs the day: with a full crew and no question, dawn should run fast and slow under a thumb: ' + JSON.stringify([calmSeed, atDawn, held]));
    await d.context.close(); }
  /* the gates open over a question nobody has answered: normal speed, and the line says what it waits for */
  await p.evaluate(() => { const C = window.__course; C.scale(20); return new Promise(q => { const o = () => { if (C.state().phase !== 'dawn') { C.scale(1); q(); } else requestAnimationFrame(o); }; o(); }); });
  const waits = await speed(700), asks = await lineSays(p, /Something came up/, 6000);
  ok(seed && waits < 1.6 && asks, 'your crew runs the day: an open decision should hold normal speed and be on the line: ' + JSON.stringify([seed, waits, asks]));
  await p.click('#sitBtn'); await p.waitForTimeout(450); const offer = await p.evaluate(() => [...document.querySelectorAll('#sitChoices .btn')].map(b => b.textContent)), pays = sim.stakesOf(sim.startShift(mk(seed), CONFIG, MAP), CONFIG, 1).cash;
  ok(pays > 0 && offer[1].includes('You get $' + pays + '.'), 'a decision: what it pays should be its share of the usual day: ' + JSON.stringify([pays, offer]));
  await p.evaluate(() => document.querySelectorAll('#sitChoices .btn')[1].click());
  /* decided: fast, with golfers still to come, and the line says who has it, how fast, and how to slow it */
  const came = await fast(), ran = await speed(600), line = await lineSays(p, /^Your crew has it\. Fast forward\. Touch the course to slow down\.$/, 9000), left = await p.evaluate(() => ({ n: window.__course.state().groups.filter(g => g.st === 'sched').length, phase: window.__course.state().phase, fits: (e => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().right <= innerWidth)(document.getElementById('goal')) }));
  ok(came && ran > quick * 0.6 && line && left.n > 0 && left.phase === 'open' && left.fits, 'your crew runs the day: it should run ' + quick + ' times as fast from the gates, golfers still to come, and say so: ' + JSON.stringify([came, ran, line, left]));
  const at = await p.evaluate(() => { const v = document.getElementById('view').getBoundingClientRect(); return [v.width / 2, v.height / 2]; });
  await p.mouse.move(at[0], at[1]); await p.mouse.down(); await p.mouse.move(at[0] - 45, at[1], { steps: 3 }); const held = await speed(400); await p.mouse.up(); const after = await speed(400), again = await fast();
  ok(held < 1.6 && after < 1.6 && again, 'your crew runs the day: a touch should slow it, and hands off should let it run on: ' + JSON.stringify([held, after, again]));
  await p.click('#menuBtn'); await p.waitForTimeout(200); const t0 = (await sum(p)).tick; await p.waitForTimeout(400); const still = (await sum(p)).tick === t0; await p.evaluate(() => document.getElementById('closeManage').click()); const back = await fast();
  ok(still && back, 'your crew runs the day: Your course should stop the day, and closing it should let it run on: ' + JSON.stringify([still, back]));
  await p.evaluate(() => window.__course.scale(4));   // the rest of the day, for the check's own time
  await p.waitForFunction(() => document.getElementById('results').classList.contains('on'), null, { timeout: 90000 }); await leaveResult(p, '#nextDay');
  const filed = await p.waitForFunction(() => { const d = JSON.parse(localStorage.getItem('rtc_course_v1')); return d.queue && d.queue.length ? d.queue[0] : null; }, null, { timeout: 15000 }).then(h => h.jsonValue()).catch(() => null);
  const same = filed && sim.replay(mk(seed), filed.log, CONFIG, MAP, 0, true);
  ok(same && same.result.checksum === filed.checksum && filed.log.some(c => c[1] === 'choose') && same.result.walkOffs === 0, 'your crew runs the day: the day played fast should be the one its commands give tick by tick, with nobody lost: ' + JSON.stringify(filed && [filed.checksum, same && same.result.checksum, same && same.result.walkOffs]));
  notes.push('your crew runs the day: ' + ran.toFixed(1) + ' times as fast from the gates, ' + waits.toFixed(1) + ' over a decision, ' + held.toFixed(1) + ' under a thumb; the wedding paid $' + pays + '; checksum unchanged');
  ok(t.errors.length === 0, 'your crew runs the day: console errors: ' + t.errors.slice(0, 4).join(' | ')); await t.context.close();
}

/* SIGNATURE HOLES (2026-12-23): bought from the hole's own pad after hours, with the card's numbers the sim's own; the hole is closed and the day's card
   says until when; it opens with its name; and a course with all eighteen is still inside the draw budget, on the Map too */
{
  const sim = await import('../sim.js'), { CONFIG } = await import('../config.js'), { MAP } = await import('../map.js');
  const tour = unstaffed(CONFIG, MAP, 87), G = CONFIG.economy.signature; tour.cash = 640000; tour.tier = 'tour'; tour.stars = 4.7; tour.shiftsFiled = 249; tour.days = 249; tour.take = 9000; tour.price = 2; tour.reviews = Array.from({ length: 40 }, () => 4.7); tour.miles = CONFIG.milestones.list.map(m => m.id);
  for (const h of tour.holes) { h.open = true; h.green = 88; tour.unlocks['hole_' + h.ord] = 'done'; tour.levels['hole_' + h.ord] = 4; } for (const id in CONFIG.economy.pads) tour.unlocks[id] = 'done'; for (const id of ['clubhouse', 'shop', 'cart_barn', 'gardens', 'shed', 'parking']) tour.levels[id] = 8;
  for (const role in CONFIG.economy.staff) if (role !== 'pro') tour.staff[role] = 3; tour.sits = { seen: CONFIG.situations.list.map(x => [x.id, 249]) };
  const evening = async p => { await p.evaluate(() => { const C = window.__course, S = C.state(); S.sit = null; for (const g of S.groups) g.st = 'gone'; S.queue.length = 0; C.scale(20); }); await p.waitForFunction(() => document.getElementById('results').classList.contains('on'), null, { timeout: 120000 }); await p.evaluate(() => window.__course.scale(1)); };
  const read = p => p.evaluate(async () => { const C = window.__course, S = C.state(), m = await import('/course/sim.js'), $ = id => document.getElementById(id), g = [...document.querySelectorAll('#placeGains .gain')].map(x => x.textContent), it = m.placeCard(S, C.ctx(), 'hole_2').items.find(i => i.kind === 'sig');
    const day = o => (S.phase === 'after' ? m.tomorrowOf(S, C.ctx(), C.store.course(), o).S : S), now = day(), won = day({ buy: { sig: 2 } });   // after hours a card reads tomorrow, the sim's own
    return { title: $('placeTitle').textContent, lv: $('placeLv').textContent, note: $('placeNote').textContent, buy: $('placeBuy').textContent, shown: !$('placeBuy').hidden && $('placeBuy').offsetHeight > 0, g, name: it.title, cost: it.cost, fee: ['$' + m.feeOf(now, C.ctx()).toFixed(2), '$' + m.feeOf(won, C.ctx()).toFixed(2)], pres: [now, won].map(v => String(Math.round(m.prestigeOf(v, C.ctx().cfg) * 100))), sig: JSON.parse(JSON.stringify(S.sig)), cash: S.cash, no: S.no, half: document.querySelector('#place .card').offsetHeight / innerHeight }; });
  const t = await open({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }, { device: { course: tour, queue: [] } }), p = t.page;
  await evening(p); await leaveResult(p, '#afterBtn'); await p.waitForTimeout(900);
  const night = await p.evaluate(() => window.__course.night());
  ok(night.length <= 3 && night.filter(q => /^hole_/.test(q.pid) && q.cost === 100000).length === 1 && night.some(q => q.pid === 'clubhouse'), 'signature holes: one of them should be among the evening\'s prices, beside the Championship: ' + JSON.stringify(night));
  await p.evaluate(() => { const C = window.__course, S = C.state(), a = C.ctx().map.places.hole_2; Object.assign(S.player, { x: a.x, y: a.y, vx: 0, vy: 0, go: false, mode: 'walk' }); });
  await p.waitForFunction(() => document.getElementById('place').classList.contains('on'), null, { timeout: 8000 }); await p.waitForTimeout(500);
  const a = await read(p);
  ok(a.cost === G.cost && a.shown && a.buy === 'Rebuild$' + G.cost.toLocaleString('en-US') && a.lv === 'Signature hole: ' + a.name && a.g.length === 3 && a.g[0].includes(a.fee[0] + ' \u2192 ' + a.fee[1]) && a.g[1].includes(a.pres[0] + ' \u2192 ' + a.pres[1]) && a.g[2] === 'Closed for ' + G.days + ' days. Rounds cost ' + Math.round(G.off * 100) + '% less until it opens.' && a.half <= 0.5, 'signature holes: the card should say what it costs, how long it closes and what it gives, in the sim\'s numbers: ' + JSON.stringify(a));
  /* a purchase this size asks once, on its own button. The small ones here have a word of their own, and say why they are shut */
  await p.click('#placeBuy'); await p.waitForTimeout(450); const asked = await p.evaluate(() => ({ cash: window.__course.state().cash, says: document.getElementById('placeBuy').textContent, small: null }));
  await p.evaluate(() => window.__course.openPlace('hole_4')); asked.small = await p.evaluate(() => [...document.querySelectorAll('#placeList button.go')].map(b => b.textContent)); await p.evaluate(() => window.__course.openPlace('hole_2'));
  /* one tap that landed twice, on a phone that hears the second half a second late: it is still not an answer (the finger's time counts, not the page's) */
  const twice = await p.evaluate(() => { const b = document.getElementById('placeBuy'), S = window.__course.state(), was = S.cash; b.click(); const again = new MouseEvent('click', { bubbles: true }), end = performance.now() + 500; while (performance.now() < end); b.dispatchEvent(again); const out = [S.cash === was, b.textContent]; window.__course.openPlace('hole_4'); window.__course.openPlace('hole_2'); return out; });
  ok(twice[0] && /^Sure\?/.test(twice[1]), 'signature holes: a tap that landed twice, heard late, answered the question: ' + JSON.stringify(twice)); await p.click('#placeBuy'); await p.waitForTimeout(450);
  ok(asked.cash === a.cash && asked.says === 'Sure? $' + G.cost.toLocaleString('en-US') && asked.small.some(x => /^Change/.test(x)) && !asked.small.some(x => /Rebuild/.test(x)), 'signature holes: the first tap should ask and spend nothing, and no small button may share its word: ' + JSON.stringify(asked));
  await p.click('#placeBuy'); await p.waitForFunction(() => !document.getElementById('place').classList.contains('peek') && document.getElementById('placeNote').textContent, null, { timeout: 15000 });
  { const off = await p.evaluate(() => [...document.querySelectorAll('#placeList .item')].filter(e => /^(Layout|Design)/.test(e.querySelector('h3').textContent)).map(e => [e.querySelector('button').disabled, e.querySelector('p').textContent]));
    ok(off.length && off.every(x => x[0] && x[1] === 'Closed until day ' + (a.no + G.days + 1) + '.'), 'signature holes: while the hole is closed, what else it offers should say until when: ' + JSON.stringify(off)); }
  const b = await read(p); ok(b.cash === a.cash - G.cost && b.sig.ord === 2 && b.sig.left === G.days && !b.shown && b.title === 'Hole 2 · ' + a.name && b.note === 'Closed for the rebuild. It opens on day ' + (a.no + G.days + 1) + '.', 'signature holes: bought from the pad, the card should say it is closed and until when: ' + JSON.stringify(b));
  await p.click('#closePlace'); await p.click('#endDay'); await p.waitForFunction(n => window.__course.state().no === n, a.no + 1, { timeout: 15000 });
  const line = await lineSays(p, /Hole 2 is closed/, 12000), shut = await p.evaluate(() => window.__course.state().shut);
  ok(shut === 2 && line === 'Hole 2 is closed. It opens on day ' + (a.no + G.days + 1) + '.', 'signature holes: the morning should say the hole is closed: ' + JSON.stringify({ shut, line }));
  ok(t.errors.length === 0, 'signature holes: console errors: ' + t.errors.slice(0, 4).join(' | ')); await t.context.close();
  /* the last closed day, and the morning it opens, on a course that has every other one */
  const last = JSON.parse(JSON.stringify(tour)); last.sig = { own: Array.from({ length: 18 }, (_, i) => i + 1).filter(n => n !== 2), ord: 2, left: 1 };
  const f = await open({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }, { device: { course: last, queue: [] } }), q = f.page;
  await evening(q); const says = await q.evaluate(() => { const e = document.getElementById('resCause'); return e.offsetHeight > 0 ? e.textContent : ''; });
  ok(/(Hole 2|It) opens tomorrow\.$/.test(says) && /ole 2/.test(says), 'signature holes: the day\'s card should say the hole opens tomorrow: ' + JSON.stringify(says));
  /* on a slow machine: three frames a second. The line once kept the sim's clock, which gives a frame 0.1 s at most, so the third
     message of a morning came after more than twelve seconds (CI, 2026-12-23). A CPU throttle alone does not slow a frame the GPU draws. */
  await q.evaluate(() => { window.__lag = 300; const f = () => { if (!window.__lag) return; requestAnimationFrame(f); const end = performance.now() + window.__lag; while (performance.now() < end); }; f(); });
  await leaveResult(q, '#nextDay'); await q.waitForFunction(() => window.__course.state().no === 251, null, { timeout: 15000 });
  const news = await lineSays(q, /is open\./, 12000), own = await q.evaluate(() => window.__course.state().sig.own.length); await q.evaluate(() => window.__course.openPlace('hole_2')); const c = await read(q); await q.click('#closePlace');
  ok(own === 18 && news === c.name + ' is open. Golfers pay ' + G.pays + ' times as much for hole 2.' && c.title === 'Hole 2 · ' + c.name && !c.shown, 'signature holes: it should open with its name, and nothing left to sell: ' + JSON.stringify({ own, news, c }));
  await q.evaluate(() => { window.__lag = 0; });
  await q.evaluate(() => window.__course.look(40, 45, 24)); await q.waitForTimeout(1500); const near = await q.evaluate(() => window.__course.info()); await viaMenu(q, 'mapBtn'); await q.waitForTimeout(1500); const far = await q.evaluate(() => window.__course.info());
  for (const [where, i] of [['the course', near], ['the Map', far]]) ok(i.calls < 150 && i.triangles < 100000, 'signature holes: all eighteen on ' + where + ' drew ' + i.calls + ' calls and ' + i.triangles + ' triangles');
  /* NO LASTING FACT IS LOST. Five messages in one frame on a page three times slower, with bad news cutting in on the first and a card
     opened over the next: every kept one is shown, for long enough to read, one at a time. */
  await q.keyboard.press('Escape'); const cdp = await f.context.newCDPSession(q); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 3 });
  const five = await q.evaluate(async () => {
    const C = window.__course, wait = ms => new Promise(r => setTimeout(r, ms)), seen = {}, el = document.getElementById('goalText'); let bad = false, card = false, two = 0;
    for (let i = 0; i < 200 && (C.line().now || C.line().waiting.length); i++) await wait(40);
    C.tell('Passing 1', 1400, 'day'); C.tell('Kept 1', 1400, 'good', 'today'); C.tell('Kept 2', 1400, 'day', 'today'); C.tell('Passing 2', 1400, 'good'); C.tell('Kept 3', 1400, 'good', 'always');
    let was = performance.now(); const t0 = was;
    while (performance.now() - t0 < 20000) {
      await wait(30); const now = performance.now(), l = C.line(); if (l.now) { seen[l.now] = (seen[l.now] || 0) + now - was; if (el.textContent !== l.now) two++; } was = now;
      if (!bad && l.now === 'Kept 1') { bad = true; C.tell('Bad news', 1400, 'bad'); }
      if (!card && l.now === 'Kept 2') { card = true; C.openPlace('hole_2'); await wait(600); document.getElementById('closePlace').click(); was = performance.now(); }
      if (!l.now && !l.waiting.length) break;
    }
    return { seen, bad, card, two };
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  ok(five.bad && five.card && !five.two && ['Kept 1', 'Kept 2', 'Kept 3', 'Bad news'].every(k => five.seen[k] >= 1000), 'one voice, three times slower: every kept message should be shown long enough to read, whatever cut in: ' + JSON.stringify(five));
  ok(f.errors.length === 0, 'signature holes: console errors: ' + f.errors.slice(0, 4).join(' | ')); await f.context.close();
  notes.push('signature holes: "' + a.name + '" for $' + a.cost.toLocaleString('en-US') + ', a round ' + a.fee.join(' to ') + ', prestige ' + a.pres.join(' to ') + '; closed and said so, opened by name; all eighteen drew ' + near.triangles + ' triangles close up and ' + far.triangles + ' on the Map');
}

/* ---- WHAT A THIRD TESTER FOUND (2026-12-23), by real touch: one tap is one thing, no card comes up over a job, the line says only what is
   true, a decision says what it costs and gives, and the fee promises no more golfers than there are tee times ---- */
{
  const sim = await import('../sim.js'), { CONFIG } = await import('../config.js'), { MAP } = await import('../map.js');
  let seed = 0; const mk = i => { const c = unstaffed(CONFIG, MAP, i); c.shiftsFiled = 4; c.cash = 400; c.reviews = Array.from({ length: CONFIG.stars.window }, () => 4); c.stars = sim.starsOf(c.reviews, CONFIG); c.unlocks.cart_barn = 'done'; c.price = -2; return c; };
  for (let i = 1; i < 600 && !seed; i++) { const x = sim.startShift(mk(i), CONFIG, MAP); if (x.sit && x.sit.id === 'celebrity' && !x.event) seed = i; }
  const t = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, { device: { course: mk(seed), queue: [], uid: null, lost: false } }), p = t.page;
  const tap = async sel => { const q = await p.evaluate(s => { const b = document.querySelector(s).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, sel); await p.touchscreen.tap(q[0], q[1]); }, up = () => p.evaluate(() => [...document.querySelectorAll('.veil.on')].map(e => e.id).join());
  /* the words of the line, not its button: the decision opens and stays, and each choice says what the sim would do */
  await p.waitForFunction(() => !document.getElementById('sitBtn').hidden, null, { timeout: 20000 }).catch(() => {});
  await p.evaluate(() => { const S = window.__course.state(); for (const o of S.play) S.greens[o] = 100; }); await lineSays(p, /Something came up/, 12000);   // nothing to mow, so the line is free to say it
  await tap('#goalText'); await p.waitForTimeout(600); const sit = await up();
  const stakes = await p.evaluate(async () => { const m = await import('/course/sim.js'), C = window.__course, S = C.state(), k = [0, 1].map(i => m.stakesOf(S, C.ctx().cfg, i)); return { k, says: [...document.querySelectorAll('#sitChoices .btn small')].map(e => e.textContent) }; });
  ok(sit === 'sit', 'one touch: a tap on "Something came up." should open it and leave it open, this is up: "' + sit + '"');
  ok(stakes.k[0].cash > 0 && stakes.says[0] === 'You get $' + stakes.k[0].cash + '.' && stakes.says[1].startsWith(stakes.k[1].reviews.length + ' reviews of 5 stars.') && stakes.says[1].includes(' to ' + stakes.k[1].stars[1].toFixed(1)), 'a decision: each choice should say what it gives, in the sim\'s numbers: ' + JSON.stringify(stakes));
  await p.evaluate(() => { document.getElementById('closeSit').click(); window.__course.state().sit = null; });
  /* the cart keys' ring lies over the edge of the Pro Shop's pad: no card there, and the card as ever in the middle of the pad */
  const work = await p.evaluate(async () => {
    const C = window.__course, S = C.state(), m = C.ctx().map, k = m.keys.ring, s = m.places.shop, d = Math.hypot(s.x - k.x, s.y - k.y), wait = ms => new Promise(q => setTimeout(q, ms)), out = {}, box = document.getElementById('place');
    S.staff.greenskeeper = 1; C.scale(10); while (S.phase === 'dawn') await wait(20); C.scale(1);
    const last = S.groups[0]; for (const g of S.groups) if (g !== last) g.st = 'gone'; S.queue.length = 0;
    const hold = async (st, far, ms) => { let seen = false; Object.assign(S.player, { x: k.x + (s.x - k.x) * far / d, y: k.y + (s.y - k.y) * far / d, vx: 0, vy: 0, go: false, dir: -1, mode: 'walk' });
      for (let i = 0; i < ms / 30; i++) { Object.assign(last, { st, s: 0, ord: C.ctx().route.plan[0], sent: true, hi: 0, wk: 0, wt: 0, pi: 0, x: k.x + 30, y: k.y, path: [{ x: k.x + 60, y: k.y }] }); if (st === 'sched') last.arrive = S.tick + 400; await wait(30); seen = seen || box.classList.contains('on'); } return seen; };
    out.between = await hold('sched', 1.9, 1300); out.job = await hold('toKeys', 2.9, 1500); out.line = [document.getElementById('goalText').textContent];
    S.staff.attendant = 1; S.staff.starter = 1; Object.assign(S.player, { x: m.counter.x, y: m.counter.y }); out.pace = 1;
    for (const st of ['toKeys', 'toTee', 'teeWait']) { S.player.x = m.counter.x; for (let i = 0; i < 25; i++) { Object.assign(last, { st, s: 0, ord: C.ctx().route.plan[0], sent: true, hi: 0, wk: 0, wt: 0, pi: 0, x: k.x + 30, y: k.y, path: [{ x: k.x + 60, y: k.y }] }); out.pace = Math.max(out.pace, C.pace()); await wait(30); } out.line.push(document.getElementById('goalText').textContent); }
    S.staff = {}; out.pad = await hold('sched', d, 1200); document.getElementById('closePlace').click(); return out; });
  ok(!work.between && !work.job && work.pad, 'at work: a card came up at the cart keys, or did not on the Pro Shop\'s own pad: ' + JSON.stringify(work));
  ok(work.line[0] === 'Cart keys next. Wait at the barn.' && work.line.slice(1).every(x => /^The last group is heading to the tee\.( Fast forward\.)?$/.test(x)), 'every group off: said with a group still to tee off: ' + JSON.stringify(work));
  /* the evening: the price over the pad you stand on brings its card back, by touch */
  await p.evaluate(() => { const C = window.__course, S = C.state(); for (const g of S.groups) g.st = 'gone'; S.queue.length = 0; C.scale(20); }); await p.waitForFunction(() => document.getElementById('results').classList.contains('on'), null, { timeout: 120000 }); await p.evaluate(() => window.__course.scale(1)); await p.waitForTimeout(500);
  /* a fee that brings more groups than there are tee times says so, and by how many */
  const fee = await p.evaluate(async () => { const m = await import('/course/sim.js'), C = window.__course, S = C.state(), l = m.priceList(S, C.ctx(), C.store.course()), on = l.find(x => x.on); return { cap: on.cap, full: S.full, on, gain: on.groups - l[C.ctx().cfg.price.std].groups, says: document.querySelector('#resFee .fee p').textContent, card: document.getElementById('resCarts').textContent }; });
  ok(fee.on.step === -2 && fee.on.want > fee.cap && fee.says.startsWith('About ' + fee.on.want + ' groups would want one of your ' + fee.cap + ' tee times. ' + (fee.gain > 0 ? 'So only ' + fee.gain + ' more can play.' : 'So no more can play.')) && fee.full > 0 && fee.card.includes(fee.full + (fee.full === 1 ? ' group' : ' groups') + ' found no tee time at the Bargain fee.'), 'the green fee: past the last tee time it should say how many can play, and the day\'s card should name the fee: ' + JSON.stringify(fee));
  await p.waitForFunction(() => !document.getElementById('results').classList.contains('fresh'), null, { timeout: 8000 }); await tap('#afterBtn'); await p.waitForTimeout(700);   // (a result is read before it is left)
  const pid = await p.evaluate(() => { const C = window.__course, S = C.state(), n = C.night()[0], a = n && C.ctx().map.places[n.pid]; if (a) Object.assign(S.player, { x: a.x, y: a.y, vx: 0, vy: 0, go: false, mode: 'walk' }); return n && n.pid; });
  await p.waitForFunction(() => document.getElementById('place').classList.contains('on'), null, { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(450); await tap('#closePlace'); await p.waitForTimeout(700);
  const mine = await p.evaluate(id => { const n = window.__course.night().findIndex(q => q.pid === id); return n >= 0 && document.getElementById('price' + n).classList.contains('on') ? '#price' + n : ''; }, pid);
  if (ok(mine, 'one touch: no price over the pad you stand on: ' + pid)) { await tap(mine); await p.waitForTimeout(1100); ok(await up() === 'place', 'one touch: the price over your own pad should bring its card back, this is up: "' + await up() + '"'); }
  await p.evaluate(() => document.getElementById('closePlace').click());
  /* cash kept for a hire is not "all spent", and an ad's range holds everybody it brings. Then the line opens Staff, and Staff stays */
  const kept = await p.evaluate(async () => { const m = await import('/course/sim.js'), C = window.__course, S = C.state(), wait = ms => new Promise(q => setTimeout(q, ms));
    document.getElementById('nightStaff').click(); await wait(100); const ad = [...document.querySelectorAll('#staffList .job')].find(e => /Clerk/.test(e.textContent)).querySelector('.acts button').textContent.match(/Then \$(\d+)(?:-\$(\d+))?/).slice(1).map((v, i, l) => +(v || l[0])), fees = m.candidates(C.ctx().cfg, S.seed, S.no, 'clerk', 'sign').map(c => c.fee); document.getElementById('closeStaff').click();
    S.posts.clerk = 'sign'; S.tally.spent = 40; const owe = m.owedOf(S, C.ctx()); S.cash = owe + 3; await wait(1300); const says = document.getElementById('goalText').textContent;
    delete S.posts.clerk; S.pools.clerk = { c: m.candidates(C.ctx().cfg, S.seed, S.no, 'clerk', 'sign') }; S.cash = owe + 4; await wait(1300); return { ad, fees: [Math.min(...fees), Math.max(...fees)], owe, says, next: C.goal().staff && document.getElementById('goalText').textContent }; });
  ok(kept.says === 'Keep $' + kept.owe + ' for your new hire. See you in the morning.' && kept.ad.join() === kept.fees.join(), 'the evening: cash kept for a hire should be said, by how much, and an ad\'s range should be what its candidates ask: ' + JSON.stringify(kept));
  if (ok(/Open Staff\.$/.test(kept.next || ''), 'one touch: the line did not send the player to Staff: ' + JSON.stringify(kept))) { await tap('#goalText'); await p.waitForTimeout(600); ok(await up() === 'staff', 'one touch: a tap on "Open Staff." should open it and leave it open, this is up: "' + await up() + '"'); }
  ok(t.errors.length === 0, 'a third tester: console errors: ' + t.errors.slice(0, 4).join(' | ')); await t.context.close();
  notes.push('a third tester\'s finds: a tap opens one thing and it stays; "' + stakes.says[1] + '"; "' + fee.says.slice(0, 80) + '"; "' + kept.says + '"');
}

/* ---- IT FEELS LIKE AN APP (2026-12-24), by real touch: what you tap answers as the finger lands, a sheet leaves the way it came, and on its way
   out it holds nothing up and takes no tap ---- */
{
  const sim = await import('../sim.js'), { CONFIG } = await import('../config.js'), { MAP } = await import('../map.js');
  const c = unstaffed(CONFIG, MAP, 84); c.cash = 700; c.shiftsFiled = 5;
  const t = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, { device: { course: c, queue: [], uid: null, lost: false } }), p = t.page, cdp = await t.context.newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const mid = sel => p.evaluate(s => { const b = document.querySelector(s).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, sel), up = () => p.evaluate(() => [...document.querySelectorAll('.veil.on')].map(e => e.id).join());
  const tap = async sel => { const q = await mid(sel); await touch('touchStart', q[0], q[1]); await touch('touchEnd'); };
  /* the press: on as the finger lands, off when it slides away, and nothing happens */
  await tap('#menuBtn'); await p.waitForFunction(() => document.getElementById('manage').classList.contains('on')); await p.waitForTimeout(600);
  const at = await mid('#mapBtn'); await touch('touchStart', at[0], at[1]);
  const sunk = await p.evaluate(() => { const b = document.getElementById('mapBtn'), k = getComputedStyle(b); return { dn: b.classList.contains('dn'), y: new DOMMatrixReadOnly(k.transform).m42, dark: k.filter }; });
  for (const x of [30, 60, 100]) await touch('touchMove', at[0] - x, at[1]);
  const off = await p.waitForFunction(() => !document.querySelector('.dn'), null, { timeout: 3000 }).then(() => true, () => false); await touch('touchEnd'); await p.waitForTimeout(1200);
  ok(sunk.dn && sunk.y > 0 && /brightness/.test(sunk.dark) && off && await up() === 'manage', 'the press: a button should sink and darken as the finger lands, and let go if it slides off, pressing nothing: ' + JSON.stringify({ sunk, off, up: await up() }));
  await p.evaluate(() => document.getElementById('closeManage').click()); await p.waitForTimeout(400);
  const ask = () => p.evaluate(() => { const C = window.__course; C.state().sit = { id: C.ctx().cfg.situations.list[0].id, pick: -1, reg: null }; document.getElementById('sitBtn').click(); }); await ask(); await p.waitForFunction(() => document.getElementById('sit').classList.contains('on')); await p.waitForTimeout(600);
  /* the way out: it is shut at once, it moves, its dim fades, and it is not in the way. (Its own clock is stopped here, to look at it half way) */
  const out = await p.evaluate(async () => {
    const C = window.__course, v = document.getElementById('sit'), card = v.querySelector('.card'), top = card.getBoundingClientRect().top; document.getElementById('closeSit').click(); clearTimeout(v.outT);
    const on = v.classList.contains('on'), a = card.getAnimations()[0], d = document.getAnimations().find(q => q.effect.pseudoElement === '::before' && q.effect.target === v), ms = a && a.effect.getComputedTiming().duration;
    for (const q of [a, d]) if (q) { q.pause(); q.currentTime = ms / 2; }
    const half = card.getBoundingClientRect().top - top, dim = +getComputedStyle(v, '::before').opacity, seen = getComputedStyle(v).display, tick = C.state().tick;
    const under = document.elementFromPoint(195, innerHeight - 60); for (let i = 0; i < 100 && C.state().tick < tick + 3; i++) await new Promise(r => setTimeout(r, 30));
    return { on, ms, half, dim, seen, hit: v.contains(under), ran: C.state().tick - tick, out: v.classList.contains('out') };
  });
  ok(!out.on && out.ms >= 150 && out.ms <= 320 && out.half > 20 && out.dim > 0.05 && out.dim < 0.95 && out.seen === 'flex' && !out.hit, 'a sheet should slide and fade away in under a third of a second, shut from the first moment and out of the way of a tap: ' + JSON.stringify(out));
  ok(out.out && out.ran >= 3, 'the day should run while a sheet is still on its way out: ' + JSON.stringify(out));
  /* the finger that comes down on it again (a double tap on the cross) opens and presses nothing in it, and it opens again from there */
  await tap('#sitChoices .btn'); await p.waitForTimeout(300); const none = await up() + (await p.evaluate(() => window.__course.state().sit.pick) < 0 ? '' : 'chosen');
  await ask(); await p.waitForFunction(() => document.getElementById('sit').classList.contains('on'), null, { timeout: 5000 }).catch(() => {}); const back = await p.evaluate(() => document.getElementById('sit').className);
  ok(none === '' && back === 'veil on', 'a sheet on its way out took a tap, or could not be opened again: ' + JSON.stringify([none, back]));
  /* nothing a browser does by itself: no zoom under two taps or two fingers, nothing to select, no picture to hold */
  const web = await p.evaluate(() => { const out = []; for (const e of document.querySelectorAll('body,#home,.veil,.card,#view')) { const k = getComputedStyle(e); if (!/^(none|pan-y)$/.test(k.touchAction) || k.userSelect !== 'none') out.push((e.id || e.className || e.tagName) + ': ' + k.touchAction + ', ' + k.userSelect); } return out; });
  ok(!web.length, 'the page can still be zoomed or selected: ' + web.join(' | '));
  ok(t.errors.length === 0, 'the feel of an app: console errors: ' + t.errors.slice(0, 4).join(' | ')); await t.context.close();
  notes.push('the feel of an app: a press sinks ' + sunk.y + ' px as the finger lands; a sheet leaves in ' + out.ms + ' ms, and the day ran ' + out.ran + ' ticks behind it');
}

/* ---- ONE SHEET (2026-12-24), by real touch, on the smallest phone: one head with one cross in one place, a main button that is all on the screen,
   a drag down that puts a sheet away and one inside that scrolls it, and two questions that close only by an answer ---- */
{
  const sim = await import('../sim.js'), { CONFIG } = await import('../config.js'), { MAP } = await import('../map.js'), small = { viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true };
  const ad = unstaffed(CONFIG, MAP, 80); ad.cash = 900; ad.shiftsFiled = 4; ad.pools = { clerk: { c: sim.candidates(CONFIG, ad.seed, 4, 'clerk', 'paper') } };
  const t = await open(small, { device: { course: ad, queue: [], uid: null, lost: false } }), p = t.page, cdp = await t.context.newCDPSession(p);
  const swipe = async (p, cdp, x, y0, y1, ms) => { const at = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await at('touchStart', y0); for (let i = 1; i <= 8; i++) { await at('touchMove', y0 + (y1 - y0) * i / 8); await p.waitForTimeout(ms || 40); } await at('touchEnd'); await p.waitForTimeout(700); await atRest(p); };
  const up = p => p.evaluate(() => [...document.querySelectorAll('.veil.on')].map(e => e.id).join()), top = (p, id) => p.evaluate(i => document.querySelector('#' + i + ' .card').getBoundingClientRect().top, id);
  /* the main button of what is in front: all of it on the screen, and nothing over it */
  const thumb = p => p.evaluate(() => { const v = [...document.querySelectorAll('.veil.on')].pop() || document.getElementById('home'), b = [...v.querySelectorAll('.btn')].filter(e => e.offsetParent && !e.classList.contains('small') && (!e.closest('.foot') || !e.classList.contains('plain')))[0], q = b.getBoundingClientRect(), hit = document.elementFromPoint(q.left + q.width / 2, q.bottom - 3);
    return { of: v.id, says: b.textContent, in: q.top >= 0 && q.bottom <= innerHeight && q.left >= 0 && q.right <= innerWidth, hit: b === hit || b.contains(hit) }; }), seen = [];
  /* the agent's list: no cross, no grab bar, and neither a drag, the dim nor Escape puts it away */
  await p.waitForFunction(() => document.getElementById('crew').classList.contains('on'), null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(700);
  seen.push(await thumb(p));
  const held = async (p, cdp, id) => { const y = await top(p, id), was = await up(p); await swipe(p, cdp, 187, y + 14, y + 500); await p.touchscreen.tap(187, Math.max(8, y / 2)); await p.waitForTimeout(400); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    return { was, up: await up(p), moved: Math.abs(await top(p, id) - y), bar: await p.evaluate(i => getComputedStyle(document.querySelector('#' + i + ' .head'), '::before').content, id), cross: await p.evaluate(i => [...document.querySelectorAll('#' + i + ' .x')].filter(e => e.offsetParent && /^(Close|Back)/.test(e.getAttribute('aria-label'))).length, id) }; };
  const list = await held(p, cdp, 'crew'); ok(list.was === 'crew' && list.up === 'crew' && list.moved < 2 && list.bar === 'none' && !list.cross, 'the hiring list should close by a choice only: ' + JSON.stringify(list));
  await p.evaluate(() => [...document.querySelectorAll('#crewActs .btn')].pop().click()); await p.waitForTimeout(500);
  /* a sheet by the finger: a short pull springs back, one inside scrolls it, one that reaches the top comes away with it, and a flick puts it away */
  const long = async () => { await p.evaluate(() => { window.__course.openPlace('clubhouse'); if (document.getElementById('placeList').hidden) document.getElementById('placeMore').click(); }); await p.waitForTimeout(700); await atRest(p); };   // (a place's card with all it has open: longer than this phone)
  await long(); const y = await top(p, 'place'), at = () => p.evaluate(() => document.querySelector('#place .card').scrollTop), drag = {};
  await swipe(p, cdp, 187, y + 14, y + 90, 60); drag.back = await up(p) === 'place' && Math.abs(await top(p, 'place') - y) < 2;
  await swipe(p, cdp, 187, 560, 360); drag.scrolled = await at(); drag.stays = await up(p) === 'place' && Math.abs(await top(p, 'place') - y) < 2;
  await swipe(p, cdp, 187, 330, 330 + 30); drag.less = await at(); await swipe(p, cdp, 187, 230, 660, 70); drag.over = await up(p);
  await long(); await p.evaluate(() => { document.querySelector('#place .card').scrollTop = 200; }); await swipe(p, cdp, 187, y + 14, y + 420); drag.head = await up(p);
  await long(); await p.touchscreen.tap(187, 20); await p.waitForTimeout(400); drag.dim = await up(p);
  ok(drag.back && drag.scrolled > 60 && drag.stays && drag.less < drag.scrolled && drag.over === '' && drag.head === '' && drag.dim === '', 'a sheet should follow the finger: spring back, scroll inside, come away at its top, and go by its head or a tap on the dim: ' + JSON.stringify(drag));
  /* one way out, the same everywhere */
  /* six sizes of text and no other: nothing a player reads is smaller than the smallest */
  const SCALE = [34, 28, 22, 17, 15, 13], words = page => page.evaluate(q => { const out = [], w = document.createTreeWalker(document.body, 4); for (let n; (n = w.nextNode());) { const e = n.parentElement; if (!n.data.trim() || e.closest('svg,script,style,#debug,#loader') || !e.getClientRects().length) continue; const k = getComputedStyle(e), f = parseFloat(k.fontSize); if (k.visibility !== 'hidden' && !q.includes(f)) out.push(f + ': ' + n.data.trim().slice(0, 24)); } return [...new Set(out)]; }, SCALE), odd = [], read = async page => odd.push(...await words(page));
  await read(p);
  const cross = await p.evaluate(async () => { const out = [], wait = ms => new Promise(r => setTimeout(r, ms)), C = window.__course, S = C.state(); S.sit = { id: C.ctx().cfg.situations.list[0].id, pick: -1, reg: null };
    const see = async (id, open) => { open(); await wait(500); const v = document.getElementById(id), c = v.querySelector('.card').getBoundingClientRect(), x = [...v.querySelectorAll('.x')].filter(e => e.offsetParent && /^(Close|Think|Back)/.test(e.getAttribute('aria-label'))), q = x[0].getBoundingClientRect(), h = v.querySelector('.head'), g = h ? getComputedStyle(h, '::before') : { content: 'none' }; out.push([id, x.length, Math.round(c.right - q.right), Math.round(q.top - c.top), q.width, g.content === 'none' ? 'no bar' : g.width, getComputedStyle(v.querySelector('.card')).borderTopLeftRadius]); x[0].click(); await wait(300); if (v.classList.contains('on')) out.push(id + ' stayed'); };
    const $ = id => document.getElementById(id); const tab = t => () => document.querySelector('#tabs [data-tab="' + t + '"]').click(); for (const [id, t] of [['manage', 'course'], ['book', 'build'], ['staff', 'staff'], ['records', 'records'], ['youPage', 'you']]) await see(id, tab(t)); await see('deep', () => { tab('you')(); $('howBtn').click(); }); await see('sit', () => $('sitBtn').click()); await see('place', () => C.openPlace('shop')); return out; });
  const alike = l => l.every(c => c[1] === 1 && c.slice(2).join() === l[0].slice(2).join()), pages = cross.slice(0, 6), sheets = cross.slice(6);
  ok(pages.length === 6 && sheets.length === 2 && alike(pages) && alike(sheets) && pages[0][5] === 'no bar' && sheets[0][5] !== 'no bar', 'every page should have one cross in one place, and every sheet one cross and one grab bar in one place: ' + JSON.stringify(cross));
  /* the Map has it too, where the menu button was, and the day runs again */
  await viaMenu(p, 'mapBtn'); await p.waitForTimeout(400); const map = await p.evaluate(() => { const q = document.getElementById('closeMap').getBoundingClientRect(), b = document.getElementById('menuBtn'); return { on: document.body.classList.contains('map'), w: q.width, x: innerWidth - q.right, menu: getComputedStyle(b).display }; });
  await p.click('#closeMap'); const shut = await p.evaluate(async () => { const S = window.__course.state(), t = S.tick; for (let i = 0; i < 100 && S.tick < t + 2; i++) await new Promise(r => setTimeout(r, 30)); return !document.body.classList.contains('map') && S.tick > t; });
  ok(map.on && map.w >= 44 && map.x > 0 && map.menu === 'none' && shut, 'the Map: it should have the same cross in place of the menu button, and it should close it: ' + JSON.stringify([map, shut]));
  /* the main button of every sheet that has one */
  for (const [id, go] of [['place', "window.__course.openPlace('clubhouse')"], ['place', "window.__course.openPlace('shed')"], ['sit', "window.__course.state().sit = { id: window.__course.ctx().cfg.situations.list[0].id, pick: -1, reg: null }; document.getElementById('sitBtn').click()"]]) { await p.evaluate(go); await p.waitForTimeout(500); if (await up(p) === id) seen.push(await thumb(p)); else seen.push({ of: id, in: false }); await read(p); await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
  await p.evaluate(() => { const C = window.__course, S = C.state(); S.sit = null; for (const g of S.groups) g.st = 'gone'; S.queue.length = 0; C.scale(20); }); await p.waitForFunction(() => document.getElementById('results').classList.contains('on'), null, { timeout: 120000 }); await p.evaluate(() => window.__course.scale(1)); await p.waitForTimeout(1800);
  resultOk(await resultSays(p), 'a lost day at 375x667');
  /* a drag down it, a tap on the course behind it and a tap on an empty place leave it where it is */
  const res0 = await top(p, 'results'); await swipe(p, cdp, 187, 40, 560); for (const q of [[187, 8], [6, 300], [187, 60]]) { await p.touchscreen.tap(...q); await p.waitForTimeout(150); }
  const stay = { up: await up(p), moved: Math.abs(await top(p, 'results') - res0), phase: await p.evaluate(() => window.__course.state().phase) }; ok(stay.up === 'results' && stay.moved < 2 && stay.phase === 'after', 'the result should close by a choice only: ' + JSON.stringify(stay));
  seen.push(await thumb(p)); await p.evaluate(() => document.getElementById('wholeBtn').click()); await p.waitForTimeout(600); await p.evaluate(() => { document.querySelector('#results .card').scrollTop = 0; }); await read(p);
  seen.push(await thumb(p));
  await leaveResult(p, '#afterBtn'); await p.waitForTimeout(500); await read(p); for (const b of ['nightBuild', 'nightStaff']) { await p.evaluate(b => document.getElementById(b).click(), b); await read(p); await p.keyboard.press('Escape'); await p.waitForTimeout(260); }
  await p.evaluate(() => document.getElementById('menuBtn').click()); await read(p); await p.evaluate(() => document.querySelector('#tabs [data-tab="records"]').click());
  for (const b of ['recBtn', 'milesBtn', 'regsBtn']) { await p.evaluate(b => document.getElementById(b).click(), b); await read(p); } await p.evaluate(() => document.querySelector('#tabs [data-tab="you"]').click()); await read(p);
  for (const b of ['gearBtn', 'brandBtn', 'howBtn']) { await p.evaluate(b => { document.getElementById(b).click(); for (const d of document.querySelectorAll('#how details')) d.open = true; }, b); await read(p); await p.evaluate(() => document.getElementById('deepBack').click()); } await p.waitForTimeout(400); await p.evaluate(() => document.getElementById('homeBtn').click()); await p.waitForTimeout(300); await read(p);
  ok(!odd.length, 'text off the scale of six sizes (' + SCALE.join(', ') + '): ' + [...new Set(odd)].slice(0, 12).join(' | '));
  ok(t.errors.length === 0, 'one sheet: console errors: ' + t.errors.slice(0, 4).join(' | ')); await t.context.close();
  /* which course: the same */
  const dev = unstaffed(CONFIG, MAP, 31338); dev.shiftsFiled = 3; dev.cash = 777;
  const w = await open(small, { signedAs: 'u-sheet', device: { course: dev, queue: [], uid: null, lost: false } }), wc = await w.context.newCDPSession(w.page); await w.page.waitForFunction(() => document.getElementById('which').classList.contains('on'), null, { timeout: 15000 }).catch(() => {}); await w.page.waitForTimeout(700);
  seen.push(await thumb(w.page)); const ask = await held(w.page, wc, 'which'); ok(ask.was === 'which' && ask.up === 'which' && ask.moved < 2 && ask.bar === 'none' && !ask.cross, 'Which course? should close by a choice only: ' + JSON.stringify(ask)); await w.context.close();
  ok(seen.length === 7 && seen.every(q => q.in && q.hit), 'a main button is not all on a 375x667 screen: ' + JSON.stringify(seen.filter(q => !q.in || !q.hit)));
  notes.push('one sheet: one cross in one place on ' + pages.length + ' pages, on ' + sheets.length + ' sheets and on the Map; ' + seen.length + ' main buttons all on a 375x667 screen; the list scrolled ' + drag.scrolled + ' px, then came away with the finger');
}

/* ---- THE SHELL (the owner, 2026-12-24: "B looks pretty nice"), by real touch on the smallest phone: a tab bar on the pages and the home screen and never over
   the day or a place's card; each tab opens its page; what opens from a page goes back to it and then to the day, by its chevron, the edge, Escape and the
   browser's own back; every place a player could reach is still there, in no more taps; and the day waits under all of it with nothing lost ---- */
{
  const sim = await import('../sim.js'), { CONFIG } = await import('../config.js'), { MAP } = await import('../map.js');
  /* a grown course with a second club, its people, records and regulars, so no page is looked at empty */
  const c = unstaffed(CONFIG, MAP, 88); c.cash = 40000; c.tier = 'tour'; c.stars = 4.6; c.shiftsFiled = c.days = 140; c.take = 9000; c.reviews = Array.from({ length: 40 }, () => 4.6); c.sits = { seen: CONFIG.situations.list.map(x => [x.id, 140]) };
  for (const h of c.holes) { h.open = true; c.unlocks['hole_' + h.ord] = 'done'; } for (const id of ['cart_barn', 'snack_shack', 'putting_green', 'driving_range']) c.unlocks[id] = 'done';
  for (const r of ['clerk', 'starter', 'greenskeeper', 'attendant']) { c.staff[r] = 1; c.crew[r] = sim.candidates(CONFIG, 88, 9, r, 'paper')[0]; }
  c.records = Object.assign({}, c.records, sim.recordsOf({ cash: 14000, best: 9, rounds: 2300, wins: 90, stars: 4.8, low: { 18: 57, 9: 26 } })); c.miles = CONFIG.milestones.list.slice(0, 4).map(m => m.id); c.regs = Object.fromEntries(CONFIG.regulars.cast.slice(0, 5).map((p, i) => [p.id, { n: 3 + i * 3, love: 80 - i * 15 }]));
  c.away = { land: 'links', cash: 900, stars: 3.8, gm: 1, days: 20, take: 600 }; c.away = Object.assign(unstaffed(CONFIG, MAP, 89), c.away);
  const t = await open({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true }, { device: { course: c, queue: [], uid: null, lost: false } }), p = t.page, cdp = await t.context.newCDPSession(p);
  await p.evaluate(old => { window.__course.state().sit = null; localStorage.setItem('rtc_course_backups_v1', JSON.stringify([{ course: old, why: 'replaced', at: Date.now() }])); }, unstaffed(CONFIG, MAP, 90));
  const at = async () => { await atRest(p); return p.evaluate(() => { const b = document.getElementById('tabs'), k = getComputedStyle(b), C = window.__course; return { pages: C.pages().join('>'), bar: k.visibility !== 'hidden' && b.getBoundingClientRect().top < innerHeight - 20, tab: [...b.querySelectorAll('[aria-current="page"]')].map(x => x.textContent).join(), tick: C.state().tick, step: (history.state && history.state.rtc) | 0, up: [...document.querySelectorAll('.veil.on')].map(e => e.id).join() }; }); };
  const rest = ms => p.waitForTimeout(ms || 380), wrong = [], say = (cond, what) => { if (!cond) wrong.push(what); };
  const runs = async () => { const k = (await at()).tick; return p.waitForFunction(k => window.__course.state().tick > k + 1, k, { timeout: 5000 }).then(() => true, () => false); };
  /* the day, and a place's card: no bar */
  const day = await at(); await p.evaluate(() => window.__course.openPlace('shop')); await rest(); const card = await at(); await p.tap('#closePlace'); await rest();
  ok(!day.bar && !day.up && !card.bar && card.up === 'place', 'the shell: the tab bar is over the day or over a place\'s card: ' + JSON.stringify([day, card]));
  /* every tab, and every page inside one: marked, whole, its end clear of the bar, and nothing wider than the phone */
  const before = await p.evaluate(() => { const S = window.__course.state(); return [S.cash, S.log.length, S.no]; });
  const whole = async what => { const q = await p.evaluate(() => { const v = [...document.querySelectorAll('.veil.on')].pop(), card = v.querySelector('.card'), bar = document.getElementById('tabs'), out = []; card.scrollTop = 1e6;
      const edge = getComputedStyle(bar).visibility === 'hidden' ? innerHeight : bar.getBoundingClientRect().top, last = [...card.children].filter(e => e.offsetParent && !e.classList.contains('nav')).pop().getBoundingClientRect();
      if (last.bottom > edge + 1) out.push('its end is under the bar: ' + Math.round(last.bottom) + ' of ' + Math.round(edge)); if (card.scrollWidth > card.clientWidth + 1) out.push('wider than the phone');
      for (const e of card.querySelectorAll('button,h2,h3,p,b,span,small')) { const r = e.getClientRects()[0]; if (r && (r.left < -1 || r.right > innerWidth + 1)) out.push('off the side: ' + e.textContent.slice(0, 20)); if (r && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow === 'ellipsis') out.push('cut short: ' + e.textContent.slice(0, 24)); }
      for (const b of document.querySelectorAll('button')) { const r = b.getBoundingClientRect(); if (b.offsetParent && !b.closest('[inert],#debug,#home') && (r.width < 44 || r.height < 43.5)) out.push('small: ' + (b.id || b.textContent)); }
      card.scrollTop = 0; return out; }); for (const x of q.slice(0, 3)) say(false, what + ', ' + x); };
  await p.tap('#menuBtn'); await rest(); let w = await at(); say(w.pages === 'manage' && w.bar && w.tab === 'Course' && w.step === 1, 'the button: ' + JSON.stringify(w)); await whole('Course'); const paused = w.tick;
  const pins = await p.evaluate(() => { const m = document.getElementById('manMap'), d = m.getContext('2d').getImageData(0, 0, m.width, m.height).data, seen = new Set(); for (let i = 0; i < d.length; i += 4 * 97) seen.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); return [document.querySelectorAll('#manPins .pin').length, seen.size]; }); say(pins[0] > 5 && pins[1] > 20, 'the picture of the land is blank: ' + pins);
  for (const [tab, name, id] of [['build', 'Build', 'book'], ['staff', 'Staff', 'staff'], ['records', 'Records', 'records'], ['you', 'You', 'youPage'], ['course', 'Course', 'manage']]) { await p.tap(tabAt(tab)); await rest(60); w = await at(); say(w.pages === id && w.up === id && w.tab === name && w.bar && w.step === 1, 'the ' + name + ' tab: ' + JSON.stringify(w)); await whole(name); }
  await p.tap(tabAt('records')); for (const b of ['milesBtn', 'regsBtn', 'recBtn']) { await p.tap('#' + b); await rest(300); await whole(b); }
  await p.tap(tabAt('you')); for (const b of ['gearBtn', 'brandBtn', 'clubsBtn', 'howBtn', 'backBtn']) { await p.tap('#' + b); await rest(); w = await at(); say(w.pages === 'youPage>deep' && w.up === 'deep' && w.tab === 'You' && w.step === 2, b + ': ' + JSON.stringify(w)); await whole(b); await p.tap('#deepBack'); await rest(); w = await at(); say(w.pages === 'youPage' && w.up === 'youPage' && w.step === 1, 'back from ' + b + ': ' + JSON.stringify(w)); }
  await p.tap('#gearBtn'); await rest(); const strip = await p.evaluate(async () => { document.querySelector('#deep .card').scrollTop = 500; await new Promise(r => setTimeout(r, 100)); const im = document.querySelector('#gear img').getBoundingClientRect(), hit = document.elementFromPoint(im.left + 20, im.top + 4); return [Math.round(im.top), !!hit && !!hit.closest('#gear')]; }); say(strip[1] && strip[0] < 200, 'you, over the clothes, should stay in sight: ' + strip); await p.tap('#deepBack'); await rest();
  await p.tap(tabAt('staff')); const person = "[...document.querySelectorAll('#staffList button')].find(b => /Move or let go/.test(b.textContent))"; const toPerson = async () => { await p.evaluate(q => { const b = eval(q); b.scrollIntoView({ block: 'center' }); b.id = 'zzPerson'; }, person); await p.tap('#zzPerson'); await rest(); };
  await toPerson(); w = await at(); say(w.pages === 'staff>crew' && w.up === 'crew' && w.step === 2, 'a person: ' + JSON.stringify(w)); await whole('a person'); await p.tap('#crewBack'); await rest(); say((await at()).pages === 'staff', 'back from a person');
  /* the edge: a short pull springs back, a long one goes back, with the page under it in sight */
  await toPerson(); const pull = async to => { const go = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: 420 }] }); await go('touchStart', 6); let seen = ''; for (let i = 1; i <= 6; i++) { await go('touchMove', 6 + (to - 6) * i / 6); await p.waitForTimeout(60); if (i === 5) seen = await p.evaluate(() => getComputedStyle(document.getElementById('staff')).display + ' ' + Math.round(document.querySelector('#crew .card').getBoundingClientRect().left)); } await go('touchEnd'); await rest(600); return seen; };
  const small = await pull(50), stay = (await at()).pages, far = await pull(300); w = await at(); say(stay === 'staff>crew' && /^flex/.test(far) && +far.split(' ')[1] > 150 && w.pages === 'staff' && w.up === 'staff', 'the edge swipe: ' + JSON.stringify([small, stay, far, w]));
  /* the day waited, with nothing lost, and goes on */
  say((await at()).tick === paused, 'the day ran under a page: ' + paused + ' to ' + (await at()).tick); await p.evaluate(() => window.__course.tell('Kept for you', 2000, 'good', 'always')); await p.tap('#closeStaff'); await rest(); w = await at(); const after = await p.evaluate(() => { const S = window.__course.state(); return [S.cash, S.log.length, S.no]; });
  say(!w.pages && !w.bar && !w.step && await runs() && await lineSays(p, /Kept for you/) && after.join() === before.join(), 'the cross, and the day after it: ' + JSON.stringify([w, before, after]));
  /* the browser's own back: a page at a time, then the day, and no step left behind. The Map is one too, and so is Escape */
  await p.tap('#menuBtn'); await rest(); await p.tap(tabAt('you')); await p.tap('#howBtn'); await rest(); await p.evaluate(() => history.back()); await rest(); const b1 = await at(); await p.evaluate(() => history.back()); await rest(); const b2 = await at();
  await p.tap('#menuBtn'); await rest(); await p.tap('#mapBtn'); await rest(); const m1 = await p.evaluate(() => [document.body.classList.contains('map'), history.state.rtc]); await p.evaluate(() => history.back()); await rest(); const m2 = await p.evaluate(() => [document.body.classList.contains('map'), (history.state && history.state.rtc) | 0]);
  say(b1.pages === 'youPage' && b1.step === 1 && !b2.pages && !b2.step && m1.join() === 'true,1' && m2.join() === 'false,0' && await runs(), 'the browser\'s back: ' + JSON.stringify([b1, b2, m1, m2]));
  await p.tap('#menuBtn'); await rest(); await p.tap(tabAt('staff')); await toPerson(); await p.keyboard.press('Escape'); await rest(); const e1 = await at(); await p.keyboard.press('Escape'); await rest(); const e2 = await at(); say(e1.pages === 'staff' && !e2.pages && !e2.step, 'Escape: ' + JSON.stringify([e1, e2]));
  /* the clothes at the Pro Shop open from its card, and go back to it */
  await p.evaluate(() => { const C = window.__course, S = C.state(), a = C.ctx().map.places.shop; Object.assign(S.player, { x: a.x, y: a.y, vx: 0, vy: 0, go: false, dir: -1, mode: 'walk' }); }); await p.waitForFunction(() => document.getElementById('place').classList.contains('on'), null, { timeout: 15000 }).catch(() => {}); await rest();
  await p.evaluate(() => { if (document.getElementById('placeList').hidden) document.getElementById('placeMore').click(); [...document.querySelectorAll('#placeList button')].find(b => b.textContent === 'Look').click(); }); await rest(); const look = await p.evaluate(() => [window.__course.pages().join(), document.getElementById('gear').hidden, document.getElementById('deepBack').textContent].join()); await p.tap('#deepBack'); await rest(); w = await at(); say(look === 'deep,false,Pro Shop' && w.up === 'place' && !w.bar, 'the clothes, from the Pro Shop: ' + JSON.stringify([look, w])); await p.tap('#closePlace'); await rest();
  /* ON A SLOW PHONE, where a frame comes late (the page is held up for half a second at the worst moment). Each of these went wrong on one:
     the bar was drawn over the card that had come up; a page was taken from under the one sliding over it; a tap made before a card came up shut it;
     and a pull that brought the list to its top and went on lost whatever came between two moves, so the sheet stayed */
  const late = await p.evaluate(async () => { const C = window.__course, $ = i => document.getElementById(i), hold = ms => { const end = performance.now() + ms; while (performance.now() < end); }, frame = () => new Promise(r => requestAnimationFrame(r)), wait = ms => new Promise(r => setTimeout(r, ms)), out = {};
    C.openPlace('shop'); if ($('placeList').hidden) $('placeMore').click(); [...document.querySelectorAll('#placeList button')].find(b => b.textContent === 'Look').click(); await wait(700);
    $('deepBack').click(); out.bar = $('place').classList.contains('on') ? getComputedStyle($('tabs')).visibility : 'no card'; await wait(400); $('closePlace').click(); await wait(400);
    $('menuBtn').click(); document.querySelector('#tabs [data-tab="you"]').click(); await wait(400);
    const deep = $('deep').querySelector('.card'); $('gearBtn').click(); getComputedStyle(deep).transform; hold(450); out.slid = out.bare = 0; for (let i = 0; i < 40; i++) { await wait(16); const x = deep.getBoundingClientRect().left; if (x > 12 && x < innerWidth) { out.slid++; if (getComputedStyle($('youPage')).display === 'none') out.bare++; } } $('closeDeep').click(); await wait(500); return out; });
  say(late.bar === 'hidden' && late.slid > 0 && !late.bare, 'a slow phone, the bar over a card or a page gone from under another: ' + JSON.stringify(late));
  const opened = p.evaluate(() => new Promise(r => setTimeout(() => { const end = performance.now() + 600; while (performance.now() < end); window.__course.openPlace('clubhouse'); r(); }, 100)));
  await rest(300); await Promise.all([p.touchscreen.tap(187, 40), opened]); await rest(); const kept = (await at()).up;
  await p.evaluate(() => { window.__course.openPlace('clubhouse'); if (document.getElementById('placeList').hidden) document.getElementById('placeMore').click(); }); await rest(); const card0 = () => p.evaluate(() => { const c = document.querySelector('#place .card'); return Math.round(c.getBoundingClientRect().top); });
  const over = async to => { await atRest(p); await p.evaluate(() => { document.querySelector('#place .card').scrollTop = 170; }); await rest(100); const go = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 187, y }] }); await go('touchStart', 230); for (const y of [260, 290, to]) { await go('touchMove', y); await rest(120); } await go('touchEnd'); await rest(); return (await at()).up; };
  await atRest(p); const y0 = await card0(), little = await over(425), back = Math.abs(await card0() - y0) < 2, lot = await over(655);
  say(kept === 'place' && little === 'place' && back && lot === '', 'a slow phone, a tap from before the card, or a pull heard in one move: ' + JSON.stringify([kept, little, back, lot])); if (lot) { await p.tap('#closePlace'); await rest(); }
  /* every destination, by taps that land, against how many it took when it was a menu */
  const T = t => tabAt(t), D = [['Build', 2, ['#menuBtn', T('build')], 'bookList'], ['Staff', 2, ['#menuBtn', T('staff')], 'staffList'], ['the Map', 2, ['#menuBtn', '#mapBtn'], 'closeMap'], ['the clock and tee times', 1, ['#menuBtn'], 'manRows'], ['Records', 3, ['#menuBtn', T('records')], 'recs'], ['Milestones', 3, ['#menuBtn', T('records'), '#milesBtn'], 'miles'], ['Regulars', 3, ['#menuBtn', T('records'), '#regsBtn'], 'regs'],
    ['Your golfer', 3, ['#menuBtn', T('you'), '#gearBtn'], 'gear'], ['Name and colors', 3, ['#menuBtn', T('you'), '#brandBtn'], 'brand'], ['Your clubs', 3, ['#menuBtn', T('you'), '#clubsBtn'], 'clubs'], ['How to play', 3, ['#menuBtn', T('you'), '#howBtn'], 'how'], ['Older courses', 3, ['#menuBtn', T('you'), '#backBtn'], 'backs'], ['Sound', 2, ['#menuBtn', T('you')], 'sndBtn'], ['Music', 2, ['#menuBtn', T('you')], 'musBtn'], ['the account', 2, ['#menuBtn', T('you')], 'signIn'], ['the Home screen', 3, ['#menuBtn', T('you'), '#homeBtn'], 'homePlay']];
  for (const [what, was, taps, id] of D) { let missed = ''; for (const q of taps) { await p.tap(q, { timeout: 4000 }).catch(() => { missed = q; }); await rest(260); } const see = await p.evaluate(i => { const e = document.getElementById(i), r = e.getBoundingClientRect(); return e.getClientRects().length > 0 && r.top < innerHeight && getComputedStyle(e).visibility !== 'hidden'; }, id); say(see && !missed && taps.length <= was, what + ' is not ' + was + ' taps away: ' + (missed || taps.length));
    if (id !== 'homePlay') { await p.evaluate(() => history.go(-((history.state && history.state.rtc) | 0))); await rest(300); } }
  /* the home screen: its Course is itself, the others open over it, and the cross and Course both come back to it */
  const dock = t => '#home [data-tab="' + t + '"]', h0 = await p.evaluate(() => document.querySelector('#home [aria-current="page"]').textContent); await p.tap(dock('records')); await rest(); const h1 = await at(); await p.tap(T('course')); await rest(); const h2 = await at(); await p.tap(dock('you')); await rest(200); await p.tap('#closeYou'); await rest(); const h3 = await at(), held = await p.evaluate(() => { const t = window.__course.state().tick; return new Promise(r => setTimeout(() => r(window.__course.state().tick === t && !document.getElementById('home').hidden), 400)); });
  say(h0 === 'Course' && h1.up === 'records' && h1.tab === 'Records' && !h2.pages && !h3.pages && !h3.step && held, 'the home screen\'s tabs: ' + JSON.stringify([h0, h1, h2, h3, held])); await p.tap('#homePlay'); await p.waitForFunction(() => document.getElementById('home').hidden, null, { timeout: 5000 }).catch(() => {}); say(await runs(), 'Play, after the tabs of the home screen');
  /* a reload with a page open comes back to the day in progress, with no step left to press through */
  await p.tap('#menuBtn'); await rest(); await p.tap(T('you')); await p.tap('#howBtn'); await rest(); const k0 = (await at()).tick; await p.reload(); await p.waitForFunction(k => window.__course && window.__course.state() && window.__course.state().tick > k, k0, { timeout: 30000 }).catch(() => {}); await rest(600); w = await at(); say(!w.pages && !w.up && !w.bar && !w.step && w.tick >= k0, 'a reload with a page open: ' + JSON.stringify([k0, w]));
  ok(!wrong.length, 'the shell: ' + wrong.join(' | ')); ok(t.errors.length === 0, 'the shell: console errors: ' + t.errors.slice(0, 4).join(' | ')); await t.context.close();
  notes.push('the shell: five tabs, ' + D.length + ' destinations in ' + D.map(d => d[2].length).join() + ' taps (they were ' + D.map(d => d[1]).join() + '); back by the chevron, the edge, Escape and the browser; ' + pins[0] + ' places on the picture of the land');
}

/* ---- WHAT A FOURTH TESTER FOUND (2026-12-24), by real touch on an iPhone 14: a decision at dawn brings its groups once the gates are open; a tapped price ends
   with its card open in the cart and on the mower; the day's result cannot be left by a tap that was already on its way; a double tap back is one tap;
   and with part of a crew the day runs fast until a job of yours is near ---- */
{
  const sim = await import('../sim.js'), { CONFIG } = await import('../config.js'), { MAP } = await import('../map.js'), phone = { viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }, crew = ['clerk', 'starter', 'greenskeeper', 'attendant'];
  const mk = (i, staff) => { const c = unstaffed(CONFIG, MAP, i); c.shiftsFiled = c.days = 8; c.take = 300; c.cash = 544; c.stars = 3.6; c.reviews = Array.from({ length: CONFIG.stars.window }, () => 3.6); c.unlocks.cart_barn = 'done'; for (const r of staff) c.staff[r] = 1; c.miles = CONFIG.milestones.list.map(m => m.id); return c; };
  const go = async course => { const t = await open(phone, { device: { course, queue: [], uid: null, lost: false } }), cdp = await t.context.newCDPSession(t.page); const send = (type, at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [{ x: at[0], y: at[1] }] : [] });
    return Object.assign(t, { send, tap: async (at, n = 1) => { const all = []; for (let i = 0; i < n; i++) all.push(send('touchStart', at), send('touchEnd')); await Promise.all(all); } }); };
  const mid = (p, q) => p.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, q), upNow = (p, id, ms = 15000) => p.waitForFunction(id => document.getElementById(id).classList.contains('on'), id, { timeout: ms, polling: 20 }).then(() => true, () => false);

  /* 1: half price for a charity, chosen at dawn */
  let seed = 0; for (let i = 1; i < 3000 && !seed; i++) { const x = sim.startShift(mk(i, crew), CONFIG, MAP); if (x.sit && x.sit.id === 'charity') seed = i; }
  { const t = await go(mk(seed, crew)), p = t.page; await p.waitForFunction(() => !document.getElementById('sitBtn').hidden, null, { timeout: 20000 }).catch(() => {}); await t.tap(await mid(p, '#sitBtn')); await upNow(p, 'sit'); await p.waitForTimeout(500);
    const note = await p.evaluate(() => document.getElementById('sitNote').textContent), n = await p.evaluate(() => window.__course.state().groups.length); await t.tap(await mid(p, '#sitChoices .btn:last-child')); await p.waitForTimeout(400);
    const got = await p.evaluate(n => { const S = window.__course.state(); return { phase: S.phase, open: S.dawnS * 10, more: S.groups.slice(n).map(g => g.arrive) }; }, n);
    ok(seed && got.phase === 'dawn' && got.more.length === 2 && got.more.every(v => v > got.open), 'a decision at dawn: the groups it adds should come once the gates are open: ' + JSON.stringify(got));
    ok(/^If you have not chosen when the gates close, it will be "Full price"\.$/.test(note), 'a decision: what happens if you do not choose should be plain: ' + note);
    /* the rest of that day, idle, and 3: hammered at both buttons' height as the result comes up */
    await p.evaluate(() => { const r = document.getElementById('results'), W = window.__late = { on: 0, hits: [], at: [] }; addEventListener('pointerdown', e => { if (W.on) W.at.push(Math.round(e.timeStamp - W.on)); }, true); new MutationObserver(() => { if (!W.on && r.classList.contains('on')) W.on = performance.now(); }).observe(r, { attributes: true }); r.addEventListener('click', e => W.hits.push([e.target.id, Math.round(e.timeStamp - W.on)])); window.__course.scale(20); });
    await p.waitForFunction(() => /closing|after/.test(window.__course.state().phase), null, { timeout: 120000, polling: 5 }); await p.evaluate(() => window.__course.scale(1));
    /* THE THUMB KEEPS ITS OWN TIME. It used to wait for the page between taps, so on a slow machine they came further apart than the page waits (752 ms, by the log),
       and a press after a rest that long is right to count. Now they are sent every 110 ms whatever the page is doing, and heard when it can */
    const beat = []; let more = true; p.waitForFunction(() => { const W = window.__late; return W.on && performance.now() - W.on > 1600 && W.at.filter(v => v > 0).length > 7; }, null, { timeout: 90000, polling: 30 }).catch(() => {}).then(() => { more = false; });
    for (let i = 0; more; i++) { beat.push(t.tap([195, i % 4 < 2 ? 545 : 615], 2)); await new Promise(q => setTimeout(q, 110)); } await Promise.all(beat);
    const held = await p.evaluate(() => { const at = window.__late.at; return { up: document.getElementById('results').classList.contains('on'), no: window.__course.state().no, hits: window.__late.hits.filter(h => /afterBtn|nextDay/.test(h[0])), taps: at.length, rest: Math.max(...at.map((v, i) => v - (i ? at[i - 1] : 0))) }; });   // rest: the longest the thumb was off the glass
    ok(held.taps > 7 && held.up && held.no === 9 && !held.hits.length, 'the day\'s result: taps already on their way as it came up should press nothing: ' + JSON.stringify(held));
    /* what follows is about the evening. If the result has been left already, that is the one thing wrong, and it is said above */
    if (held.up && held.no === 9) {
    await p.waitForFunction(() => !document.getElementById('results').classList.contains('fresh'), null, { timeout: 8000 }).catch(() => {}); const at = await mid(p, '#afterBtn'); await p.evaluate(() => { window.__course.state().player.go = false; }); await t.tap(at, 2); await p.waitForFunction(() => !document.getElementById('results').classList.contains('on'), null, { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(700); const eve = await p.evaluate(() => ({ up: !!document.querySelector('.veil.on'), no: window.__course.state().no, phase: window.__course.state().phase, go: window.__course.state().player.go }));
    ok(!eve.up && eve.no === 9 && eve.phase === 'after' && !eve.go, 'the day\'s result: Spend, tapped twice, should open the evening and nothing in it: ' + JSON.stringify(eve));
    /* 2: a price tapped in the cart, on the mower, and on foot past a parked cart. Each ends with that place's card */
    await p.waitForTimeout(3000); const trips = [];
    for (const how of ['cart', 'mower', 'path']) { const id = await p.evaluate(how => { const C = window.__course, S = C.state(), q = S.player, n = C.night()[0]; if (!n) return ''; const at = C.ctx().map.places[n.pid]; if (document.getElementById('place').classList.contains('on')) document.getElementById('closePlace').click();
        S.cart.x = S.cart.y = 60; S.mower.x = -40; S.mower.y = 60; Object.assign(q, { mode: 'walk', clear: true, dir: -1, go: false, vx: 0, vy: 0, x: at.x + 9, y: at.y - 9 }); if (how === 'path') { S.cart.x = at.x + 6; S.cart.y = at.y - 6; } else { q.mode = how; S[how].x = q.x; S[how].y = q.y; } return n.pid; }, how);
      await p.waitForFunction(() => document.getElementById('price0').classList.contains('on'), null, { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(900); await t.tap(await mid(p, '#price0')); const up = await upNow(p, 'place', 20000); trips.push([how, up, up && await p.evaluate(id => document.getElementById('placeTitle').textContent === window.__course.ctx().cfg.economy.places[id].name && window.__course.state().player.mode, id)]); }
    ok(trips.every(v => v[1] && v[2] === 'walk'), 'a tapped price should end with its card open, however you travel: ' + JSON.stringify(trips)); }
    ok(t.errors.length === 0, 'a fourth tester: console errors: ' + t.errors.slice(0, 4).join(' | ')); await t.context.close(); }

  /* 3 again, ON A PHONE THAT HEARS LATE: the page held still at the moments that matter, with a real touch landing meanwhile. A machine
     slower than this one can only make a case easier to pass, never fail it */
  { const t = await go(mk(2, crew)), p = t.page, sleep = ms => new Promise(q => setTimeout(q, ms)), READ = 700; await p.waitForFunction(() => window.__course.info(), null, { timeout: 15000 }).catch(() => {});
    /* the result's first drawing takes 1200 ms. A touch early in that is heard after it, and must not shorten the reading (counted from
       itself, it let the next press through early). readAt is the first moment a press on it counts */
    await p.evaluate(async () => { const m = await import('/course/sim.js'), { makeBot } = await import('/course/bot.js'), C = window.__course, S = C.state(), x = C.ctx(), b = makeBot(), L = window.__hears = { drawn: 0, off: 0, at: 0, heard: 0 }, box = document.getElementById('results');
      while (S.phase === 'dawn' || S.phase === 'open') { b(S, x); m.step(S, x); } addEventListener('pointerdown', e => { L.at = e.timeStamp; L.heard = performance.now(); }, true); new MutationObserver(() => { if (L.drawn && !L.off && !box.classList.contains('fresh')) L.off = performance.now(); }).observe(box, { attributes: true });
      requestAnimationFrame(() => requestAnimationFrame(() => { const end = performance.now() + 1200; while (performance.now() < end); L.drawn = performance.now(); })); while (S.phase !== 'after' && !S.done) { b(S, x); m.step(S, x); } });
    await sleep(250); await t.tap([195, 300]); await p.waitForFunction(() => window.__hears.off, null, { timeout: 8000, polling: 30 }).catch(() => {});
    const L = await p.evaluate(() => { const L = window.__hears, box = document.getElementById('results'), up = box.classList.contains('on'); document.getElementById('afterBtn').click(); return { up, before: L.drawn - L.at, heard: L.heard - L.drawn, read: window.__course.readAt() - L.drawn }; });
    ok(L.up && L.read >= READ, 'the day\'s result, touched before it was drawn and heard after: it could be left before it had been up for ' + READ + ' ms: ' + JSON.stringify(L)); notes.push('a phone that hears late: a touch from ' + Math.round(L.before) + ' ms before the result was drawn, heard ' + Math.round(L.heard) + ' ms after, left it ' + Math.round(L.read) + ' ms to be read');
    /* frames 300 ms apart: standing on a pad opens its card in the player's time, not in sim time (it took five of them). The page's loop
       is found by what it does, the callback that comes round most, and not by its name: the page is served minified, and a name does not
       survive that (asking for `frame` by name left this waiting for ever, and the whole check with it) */
    const frames = await p.evaluate(() => new Promise(res => { const C = window.__course, S = C.state(), a = C.ctx().map.places.clubhouse, raf = window.requestAnimationFrame, box = document.getElementById('place'), seen = new Map(); let n = 0, set = false, done = false;
      window.requestAnimationFrame = cb => setTimeout(() => raf(now => { cb(now); if (done) return; if (!set) { set = true; box.classList.remove('on'); Object.assign(S.player, { x: a.x, y: a.y, vx: 0, vy: 0, go: false, dir: -1, mode: 'walk' }); return; }
        const k = (seen.get(cb) || 0) + 1; seen.set(cb, k); n = Math.max(n, k); if (box.classList.contains('on') || n > 12) { done = true; window.requestAnimationFrame = raf; res(n); } }), 300); }));
    ok(frames <= 3, 'with frames 300 ms apart, a card took ' + frames + ' of them to open under someone standing on its pad');
    /* a question on a button, tapped once its time is up and before the page has put the button's own words back: they still come back */
    const q = await p.evaluate(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id); $('closePlace').click(); await wait(500); $('nightStaff').click(); await wait(500); [...document.querySelectorAll('#staffList button')].find(b => /Move or let go/.test(b.textContent)).click(); await wait(500);
      const b = [...document.querySelectorAll('#crewMore button')].find(e => /^Let .* go/.test(e.textContent)), was = b.textContent, t0 = performance.now(); b.click(); await wait(3900); while (performance.now() < t0 + 4060); b.click(); const ask = b.textContent; await wait(4300); return [was, ask, b.textContent]; });
    ok(/^Sure\? /.test(q[1]) && q[2] === q[0], 'a question asked again as its time ran out should still give the button its words back: ' + JSON.stringify(q));
    ok(t.errors.length === 0, 'a phone that hears late: console errors: ' + t.errors.slice(0, 4).join(' | ')); await t.context.close(); }

  /* 5: nobody at the barn. Dawn runs fast, the line gives no order that a hire has, and the day is fast between your jobs and never with a group of yours waiting */
  let plain = 0; for (let i = 1; i < 900 && !plain; i++) { const x = sim.startShift(mk(i, crew.slice(0, 3)), CONFIG, MAP); if (!x.sit && !x.event) plain = i; }
  { const t = await go(mk(plain, crew.slice(0, 3))), p = t.page, quick = CONFIG.shift.fastSpeed;
    const dawn = await p.waitForFunction(q => window.__course.pace() === q && window.__course.state().phase === 'dawn', quick, { timeout: 15000, polling: 20 }).then(() => true, () => false), says = await lineSays(p, /greens.*Fast forward\.$/, 6000);
    ok(dawn && says, 'part of a crew: with a greenskeeper hired dawn should run fast, and the line say who has the greens: ' + JSON.stringify([dawn, says]));
    const seen = await p.evaluate(() => new Promise(res => { const C = window.__course, S = C.state(), W = { quick: 0, slow: 0, bad: 0, orders: [], lost: 0 }; for (const o of S.open) S.greens[o] = 30;   // shaggy: the greenskeeper's to mend, not yours to be sent to
      const f = () => { if (S.phase === 'open') { if (C.pace() > 1) { W.quick++; if (S.groups.some(g => g.st === 'keys')) W.bad++; } else W.slow++; const L = C.goal() && C.goal().text; if (/mower|shaggy|Cut the|Drive to green/.test(L)) W.orders.push(L); const g = C.goal(); if (g && /keys/.test(g.key)) { S.player.mode = 'walk'; S.player.x = g.x; S.player.y = g.y; } } W.lost = S.tally.walkOffs; if (S.phase === 'open' || S.phase === 'dawn') requestAnimationFrame(f); else res(W); }; f(); }));
    ok(seen.quick > 20 && !seen.bad && !seen.orders.length, 'part of a crew: fast between your jobs, never with a group waiting on you, and no order to do a hire\'s job: ' + JSON.stringify(seen)); notes.push('part of a crew: ' + seen.quick + ' frames fast and ' + seen.slow + ' at normal speed with the barn yours to run');
    ok(t.errors.length === 0, 'part of a crew: console errors: ' + t.errors.slice(0, 4).join(' | ')); await t.context.close(); }

  /* 4: back from Clothes, tapped twice, leaves the Pro Shop's card up. And by day, a place found in Build and ridden to in the cart opens its card */
  { const t = await go(mk(plain, crew)), p = t.page; await p.evaluate(() => { const C = window.__course, S = C.state(), a = C.ctx().map.places.shop; Object.assign(S.player, { x: a.x, y: a.y, vx: 0, vy: 0, go: false, dir: -1, mode: 'walk' }); }); await upNow(p, 'place'); await p.waitForTimeout(500);
    await p.evaluate(() => { if (document.getElementById('placeList').hidden) document.getElementById('placeMore').click(); [...document.querySelectorAll('#placeList button')].find(b => b.textContent === 'Look').click(); }); await upNow(p, 'deep'); await p.waitForTimeout(600);
    await t.tap(await mid(p, '#deepBack'), 2); await p.waitForTimeout(700); const back = await p.evaluate(() => ({ card: document.getElementById('place').classList.contains('on'), title: document.getElementById('placeTitle').textContent, pages: window.__course.pages().length }));
    ok(back.card && !back.pages && back.title === 'Pro Shop', 'back from Clothes, tapped twice, should leave the Pro Shop\'s card up: ' + JSON.stringify(back));
    await p.evaluate(() => document.getElementById('closePlace').click()); await p.waitForTimeout(500);
    await p.evaluate(() => { const C = window.__course, S = C.state(), a = C.ctx().map.places.cart_barn; Object.assign(S.player, { x: a.x + 24, y: a.y - 16, mode: 'cart', go: false, dir: -1, vx: 0, vy: 0 }); S.cart.x = S.player.x; S.cart.y = S.player.y; document.querySelector('[data-tab="build"]').click(); }); await p.waitForTimeout(500);
    const found = await p.evaluate(() => { document.querySelector('#bookTabs [data-tab="build"]').click(); const row = [...document.querySelectorAll('#bookList .item')].find(e => /Cart Barn/.test(e.textContent)), b = row && row.querySelector('.go'); if (b) b.click(); return !!b; }); await p.waitForTimeout(700);
    await p.evaluate(() => { const g = document.getElementById('goalText'); g.dispatchEvent(new MouseEvent('click', { detail: 0, bubbles: true })); }); const rode = await upNow(p, 'place', 20000), end = await p.evaluate(() => [document.getElementById('placeTitle').textContent, window.__course.state().player.mode, window.__course.state().phase]);
    ok(found && rode && end[0] === 'Cart Barn' && end[1] === 'walk', 'a place found in Build and ridden to should open its card: ' + JSON.stringify([found, rode, end]));
    ok(t.errors.length === 0, 'back, twice: console errors: ' + t.errors.slice(0, 4).join(' | ')); await t.context.close(); }
}

/* ---- THE MIDDLE AND THE LATE GAME TELL THE TRUTH (a tester, 2026-12-24): nobody is let go by one tap, or two in a row; a chapter's card says what it opens and
   its first morning says so in the one line; after the Championship is booked only it is listed, and its card's figures are the day's; the front of its day card
   says who won, what it paid and what became of the bonus; and a day lost at a dear fee names the fee ---- */
{
  const sim = await import('../sim.js'), { CONFIG } = await import('../config.js'), { MAP } = await import('../map.js'), { makeBot } = await import('../bot.js');
  const wrong = [], say = (c, t) => { if (!c) wrong.push(t); }, phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, wait = (p, ms) => p.waitForTimeout(ms);
  const grown = o => { const c = unstaffed(CONFIG, MAP, 79); Object.assign(c, { cash: 900000, tier: 'club', stars: 4.7, shiftsFiled: 200, days: 200, take: 20000, members: 60, reviews: Array.from({ length: 40 }, () => 4.7), miles: CONFIG.milestones.list.map(m => m.id), sits: { seen: CONFIG.situations.list.map(x => [x.id, 200]) } }, o);
    for (const h of c.holes) { h.open = true; h.green = 88; c.unlocks['hole_' + h.ord] = 'done'; c.levels['hole_' + h.ord] = 3; } for (const id in CONFIG.economy.pads) if (CONFIG.economy.pads[id].kind === 'unlock') c.unlocks[id] = 'done'; for (const r in CONFIG.economy.staff) if (!CONFIG.economy.staff[r].assign) c.staff[r] = 2; return c; };
  const play = async c => { const t = await open(phone, { device: { course: c, queue: [], uid: null, lost: false } }); await t.page.waitForFunction(() => window.__course.info(), null, { timeout: 15000 }).catch(() => {}); return t; };
  /* the day played out in the sim, in one go: this looks at what is said about it, not at the day */
  const toClose = async p => { await p.evaluate(async () => { const m = await import('/course/sim.js?v=69'), { makeBot } = await import('/course/bot.js?v=64'), C = window.__course, S = C.state(), x = C.ctx(), b = makeBot(); while (S.phase !== 'after' && !S.done) { b(S, x); m.step(S, x); } }); await p.waitForFunction(() => { const c = document.getElementById('results').classList; return c.contains('on') && !c.contains('fresh'); }, null, { timeout: 20000 }); await wait(p, 900); };   // (up, and long enough to be left)
  const atClub = async p => { await p.evaluate(() => { const C = window.__course, S = C.state(), a = C.ctx().map.places.clubhouse; Object.assign(S.player, { x: a.x, y: a.y, vx: 0, vy: 0, go: false, dir: -1, mode: 'walk' }); C.openPlace('clubhouse'); }); await wait(p, 500); }, text = (p, id) => p.evaluate(i => { const e = document.getElementById(i); return e.offsetParent ? e.textContent : ''; }, id);
  /* 1. letting go asks, on its own button, and then is back at Staff. A move is one tap, and back at Staff too */
  const a = await play(grown()), p = a.page; await toClose(p); await p.tap('#afterBtn'); await wait(p, 600); await p.tap('#nightStaff'); await wait(p, 500);
  const crew = () => p.evaluate(() => [Object.keys(window.__course.state().staff).length, window.__course.pages().join()].join()), person = async () => { await p.evaluate(() => [...document.querySelectorAll('#staffList button')].find(b => /Move or let go/.test(b.textContent)).click()); await wait(p, 600); };
  const had = await crew(); await person(); const go = p.locator('#crewMore button', { hasText: /Let .* go/ }); await go.scrollIntoViewIfNeeded(); await go.dblclick({ delay: 5 }); const asked = [await crew(), await go.innerText()];
  say(asked[0] === had.split(',')[0] + ',staff,crew' && /^Sure\? Let .+ go/.test(asked[1]) && /training goes too/.test(asked[1]) && /Somebody in training takes over\./.test(asked[1]), 'letting go should ask once, say what is lost, and not take a double tap for the answer: ' + JSON.stringify([had, asked]));
  await wait(p, 450); { const b = await go.boundingBox(); await p.mouse.dblclick(b.x + b.width / 2, b.y + b.height / 2, { delay: 5 }); } await wait(p, 800); const gone = await p.evaluate(() => { const S = window.__course.state(); return [S.log.filter(c => c[2] === 'fire').length, Object.values(S.crew).filter(c => c.raw).length].join(); }); say(await crew() === had.split(',')[0] + ',staff' && gone === '1,1', 'one person let go, somebody in training in their place, and back at Staff: ' + await crew() + ' ' + gone);
  await person(); const names = () => p.evaluate(() => { const S = window.__course.state(); return Object.keys(S.staff).sort().map(r => r + S.staff[r]).join(); }), mv = p.locator('#crewMore button', { hasText: /^Move to/ }).first(), log0 = await p.evaluate(() => window.__course.state().log.filter(c => c[2] === 'move').length); { await mv.evaluate(e => e.scrollIntoView({ block: 'center' }));   /* clear of the buttons that stay at the foot of the page */ const b = await mv.boundingBox(); await p.mouse.dblclick(b.x + b.width / 2, b.y + b.height / 2, { delay: 5 }); } await wait(p, 800);
  say(await p.evaluate(() => window.__course.state().log.filter(c => c[2] === 'move').length) === log0 + 1 && (await crew()).endsWith(',staff'), 'a double tap on Move moved more than one, or stayed on a person: ' + await crew() + ' ' + await names());
  /* 3. the chapter's card, and its first morning */
  await p.tap('#closeStaff'); await wait(p, 500); await atClub(p); const opens = sim.opensAt(CONFIG, 'tour').map(v => v.name), card = [await text(p, 'placeLv'), await text(p, 'placeGains')];
  say(card[0] === 'Go Tour Stop' && opens.length > 3 && opens.every(n => card[1].includes(n)) && /Each member pays a day/.test(card[1]), 'the chapter card should list what it opens: ' + JSON.stringify([opens, card]));
  const dues = +card[1].match(/pays a day\$\d+ \u2192 \$(\d+)/)[1]; await p.tap('#placeBuy'); await wait(p, 600); await p.evaluate(() => document.getElementById('closePlace').click()); await wait(p, 400); await p.evaluate(() => document.getElementById('endDay').click());
  const line = await lineSays(p, /^Tour Stop from today/, 15000), paid = await p.evaluate(() => { const S = window.__course.state(); return [S.tierDay, S.tally.dues, S.members]; });
  say(line === 'Tour Stop from today. Go and see the Tournament Grounds.' && !await p.evaluate(() => !!document.querySelector('.veil.on')), 'the first morning of a chapter should be said in the line, with nothing opened: ' + JSON.stringify(line)); say(paid[0] === 'tour' && paid[1] === paid[2] * dues, 'members should pay what the card said: ' + JSON.stringify([dues, paid]));
  ok(a.errors.length === 0, 'the late game: console errors: ' + a.errors.slice(0, 3).join(' | ')); await a.context.close();
  /* 4. the Championship: booked, only it is listed; the day pays what the card said, and its front says how it went */
  const b = await play(grown({ tier: 'tour' })), q = b.page; await toClose(q); await q.tap('#afterBtn'); await wait(q, 500); await atClub(q);
  const champ = await q.evaluate(async () => { const m = await import('/course/sim.js?v=69'), C = window.__course, S = C.state(), it = m.placeCard(S, C.ctx(), 'clubhouse').items.find(i => i.kind === 'champ'); m.command(S, 'buy', 'champ', 'host'); m.step(S, C.ctx()); C.openPlace('clubhouse'); return { pays: it.pays, rows: [...document.querySelectorAll('#placeList h3')].map(e => e.textContent) }; });
  say(champ.rows.includes(CONFIG.championship.name + ' tomorrow') && !champ.rows.some(t => CONFIG.tourney.names.some(n => t.includes(n))), 'with the Championship booked no other tournament should be listed: ' + JSON.stringify(champ.rows));
  await q.evaluate(() => { document.getElementById('closePlace').click(); document.getElementById('endDay').click(); }); await q.waitForFunction(() => window.__course.state().champ, null, { timeout: 15000 }); await wait(q, 600); const gate = await q.evaluate(() => window.__course.state().tally.gate); say(gate === champ.pays.gate, 'the gates should pay what the card said: ' + JSON.stringify([gate, champ.pays]));
  await toClose(q); const front = await text(q, 'resCause'), took = await q.evaluate(() => { const S = window.__course.state(), t = S.tally; return { cash: t.fees - t.refunds + t.gate, avg: t.revSum / t.revN }; }), usd = n => '$' + n.toLocaleString('en-US'), won = Math.round(took.avg * 100) / 100 >= CONFIG.championship.great;
  say(/ won The Championship\. /.test(front) && !/the the/i.test(front) && front.includes(usd(took.cash)) && front.includes(usd(champ.pays.bonus) + ' bonus') && (won ? /is yours/ : /the tour wanted/).test(front), 'the front of the day card should say who won, what it paid and what became of the bonus: ' + JSON.stringify([front, took, champ.pays]));
  ok(b.errors.length === 0, 'the Championship: console errors: ' + b.errors.slice(0, 3).join(' | ')); await b.context.close();
  /* 5. a day lost at the dearest fee names it, on the front and in the facts */
  const d = await play(grown({ price: CONFIG.price.steps.length - 1 - CONFIG.price.std, take: 90000 })), z = d.page; await toClose(z); const top = CONFIG.price.steps[CONFIG.price.steps.length - 1].name, lost = [await text(z, 'resTitle'), await text(z, 'resCause'), await text(z, 'resLesson')], fact = await z.evaluate(() => [...document.querySelectorAll('#resRows .tile')].map(e => e.textContent).find(t => /fee$/.test(t)));
  const away = await z.evaluate(() => window.__course.state().away); say(/lost$/.test(lost[0]) && away > 0 && lost[1].startsWith('The ' + top + ' fee, $') && lost[1].includes('kept ' + away) && /^\$[\d,]+/.test(fact) && fact.endsWith(top + ' green fee'), 'a day lost at ' + top + ' should name the fee: ' + JSON.stringify([lost, away, fact]));
  ok(d.errors.length === 0, 'the dear day: console errors: ' + d.errors.slice(0, 3).join(' | ')); await d.context.close();
  ok(!wrong.length, 'the late game: ' + wrong.join(' | ')); notes.push('the late game: letting go asks and goes back to Staff; ' + JSON.stringify(line) + '; ' + JSON.stringify(front) + '; ' + JSON.stringify(lost[1]));
}

/* THE HALFWAY HOUSE, AND THE FIFTH TESTER'S LIST (2026-12-24): a group served at the window and one that gave up, the result that names the sale, and one tap doing what it says */
{
  const sim = await import('../sim.js'), { CONFIG } = await import('../config.js'), { MAP } = await import('../map.js'), { late } = await import('./stage.mjs'), wrong = [], say = (c, w) => { if (!c) wrong.push(w); return c; };
  const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, play = async (course, opts = phone) => (await open(opts, { device: { course, queue: [], uid: null, lost: false } })), pic = async (p, n) => { if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + n + '.png' }); };
  const quiet = c => { c.sits = { seen: CONFIG.situations.list.map(x => [x.id, c.shiftsFiled]) }; c.miles = CONFIG.milestones.list.map(m => m.id); return c; }, usd = n => '$' + n.toLocaleString('en-US');
  /* the sim's own steps, as many as it takes, with the page looking on */
  const run = (p, until, max = 9000) => p.evaluate(async ([f, max]) => { const m = await import('/course/sim.js?v=69'), C = window.__course, S = C.state(), x = C.ctx(), yes = new Function('S', 'x', 'return ' + f); let n = 0; while (!yes(S, x) && n++ < max && !S.done) m.step(S, x); return !!yes(S, x); }, [until, max]);
  const text = (p, id) => p.evaluate(i => { const e = document.getElementById(i); return e && e.offsetParent ? e.textContent : ''; }, id), look = async p => { await p.evaluate(() => { const C = window.__course, q = C.ctx().map.halfway.spot; C.look(q.x - 1, q.y + 1, 9); }); await p.waitForTimeout(2500); }, still = p => p.evaluate(() => { window.__course.scale(0); });
  /* 1. a hire hands it over: they are at the hatch, the group is at the window, and food is in the air or in a hand */
  { const c = quiet(late('', 1)), a = await play(c), p = a.page; await run(p, "S.phase === 'open'"); await p.evaluate(() => window.__course.scale(5));   // (at the page's own pace from here: a cook has to have walked out there)
    say(await p.waitForFunction(() => { const C = window.__course, g = C.info().crew.grill, h = C.ctx().map.late.halfway; return g && g.on && Math.hypot(g.x - h.x, g.y - h.y) < 6 && C.state().groups.some(v => v.st === 'toHalfway'); }, null, { timeout: 90000 }).then(() => true, () => false), 'no cook at the Halfway House with a group on its way'); await p.evaluate(() => window.__course.scale(1));
    await p.evaluate(() => { const C = window.__course, r = C.ctx().map.halfway.ring; Object.assign(C.state().player, { x: r.x - 3, y: r.y - 6, mode: 'walk', go: false, dir: -1, vx: 0, vy: 0 }); }); await p.waitForFunction(() => window.__course.state().groups.some(g => g.st === 'halfway'), null, { timeout: 30000 }); await p.waitForFunction(() => { const S = window.__course.state(); return S.auto.halfway > 3.6 || S.groups.some(g => g.wh > 4 && g.st === 'toNext'); }, null, { timeout: 30000 });
    const crew = await p.evaluate(() => { const s = (window.__course.info() || {}).crew; return s && s.grill; }); await still(p); await look(p); await pic(p, 'halfway-served'); notes.push('halfway: at the window ' + JSON.stringify(crew)); const tris = await p.evaluate(() => window.__course.info().triangles); say(tris > 0 && tris < 100000, 'triangles at the Halfway House: ' + tris); notes.push('halfway: ' + tris + ' triangles at the window, everything built');
    ok(a.errors.length === 0, 'the Halfway House: console errors: ' + a.errors.slice(0, 3).join(' | ')); await a.context.close(); }
  /* and on the other property, where the stop is in another place */
  { const a = await play(quiet(late('links', 1))), p = a.page; await run(p, "S.phase === 'open' && S.groups.some(g => g.st === 'halfway')"); await still(p); await look(p); const at = await p.evaluate(() => { const C = window.__course, g = C.state().groups.find(v => v.st === 'halfway'), q = C.ctx().map.halfway.spot; return [C.ctx().map.land || 'links', Math.hypot(g.x - q.x, g.y - q.y), C.info().triangles]; }); say(at[1] < 0.1 && at[2] < 100000, 'the Links: ' + JSON.stringify(at)); await pic(p, 'halfway-links'); ok(a.errors.length === 0, 'the Halfway House on the Links: console errors: ' + a.errors.slice(0, 3).join(' | ')); await a.context.close(); }
  /* 2. nobody there: the line asks for you, a group gives up and the line says so, and the day's result says what it cost */
  { const c = quiet(late('', 1)); delete c.staff.grill; c.take = 90000; const a = await play(c), p = a.page; await p.waitForTimeout(5000); await run(p, "S.phase === 'open' && S.groups.some(g => g.st === 'toHalfway')"); await p.evaluate(() => { const C = window.__course, r = C.ctx().map.halfway.ring; Object.assign(C.state().player, { x: r.x - 3, y: r.y - 7, mode: 'walk', go: false, dir: -1, vx: 0, vy: 0 }); });
    const asked = await lineSays(p, /Serve the Halfway House\./, 30000); say(asked, 'the line should ask for you at the Halfway House: ' + await text(p, 'goalText')); await run(p, 'S.groups.some(g => g.wh > ' + (CONFIG.economy.halfwayWaitS - 1.5) + ')'); await look(p); await pic(p, 'halfway-waiting');
    const news = await lineSays(p, /gave up at the Halfway House\. Nobody served them\./, 15000); say(news, 'a group giving up there should be said: ' + await text(p, 'goalText')); await pic(p, 'halfway-gave-up'); await run(p, "S.phase === 'closing'"); await p.waitForFunction(() => document.getElementById('results').classList.contains('on'), null, { timeout: 90000 }); await p.waitForTimeout(2500);
    const lost = await p.evaluate(async () => { const m = await import('/course/sim.js?v=69'), C = window.__course; return m.halfwayLost(C.state(), C.ctx().cfg); }), front = (await text(p, 'resCause')) + ' ' + (await text(p, 'resLesson')); say(lost.n > 0 && front.includes(lost.n + (lost.n === 1 ? ' group' : ' groups') + ' gave up at the Halfway House. You lost ' + usd(lost.cash) + ' in sales.'), 'the result should name the sales lost at the Halfway House: ' + JSON.stringify([lost, front])); await pic(p, 'halfway-result');
    say(await p.evaluate(() => getComputedStyle(document.getElementById('plus')).visibility === 'hidden'), 'the money chip sits over the result');
    ok(a.errors.length === 0, 'the Halfway House, nobody there: console errors: ' + a.errors.slice(0, 3).join(' | ')); await a.context.close(); }
  /* 3. one tap on the job, with the cart parked on the way: you end up at the shack, on your feet, serving */
  { const c = quiet(unstaffed(CONFIG, MAP, 6)); c.shiftsFiled = c.days = 12; c.unlocks.snack_shack = c.unlocks.putting_green = 'done'; for (const r of ['clerk', 'starter', 'greenskeeper']) c.staff[r] = 1; const a = await play(c), p = a.page;
    await run(p, "S.phase === 'open' && S.groups.some(g => g.st === 'toSnack')"); await p.evaluate(() => { const C = window.__course, S = C.state(); Object.assign(S.player, { x: 3, y: -8, mode: 'walk', clear: true, go: false, dir: -1, vx: 0, vy: 0 }); S.cart.x = 13; S.cart.y = -11.5; }); say(await lineSays(p, /^Serve the Snack Shack\./, 30000), 'no snack job: ' + await text(p, 'goalText')); await p.tap('#goalText');
    let rode = false; for (let i = 0; i < 60; i++) { const q = await p.evaluate(() => { const S = window.__course.state(), r = window.__course.ctx().map.snack.ring; return [S.player.mode, Math.hypot(S.player.x - r.x, S.player.y - r.y)]; }); rode = rode || q[0] === 'cart'; if (q[1] < 1.5 && q[0] === 'walk') break; await p.waitForTimeout(150); }
    const end = await p.evaluate(() => { const S = window.__course.state(), r = window.__course.ctx().map.snack.ring; return { mode: S.player.mode, off: Math.hypot(S.player.x - r.x, S.player.y - r.y) }; }); say(rode && end.mode === 'walk' && end.off < 1.5, 'one tap on Serve the Snack Shack should end at the shack on foot, by way of the cart: ' + JSON.stringify([rode, end])); ok(a.errors.length === 0, 'the errand: console errors: ' + a.errors.slice(0, 3).join(' | ')); await a.context.close(); }
  /* 4. Build: a price for the pad you stand on opens its card, and the card opens on what was tapped, a tournament on offer or not */
  { const c = quiet(late('', 1)); c.cash = 9e6; c.take = 9000; delete c.levels.go; const a = await play(c), p = a.page; await run(p, "S.phase === 'after'"); await p.waitForTimeout(800); await leaveResult(p, '#afterBtn'); await p.waitForTimeout(900);
    const at = await p.evaluate(() => { const C = window.__course, q = C.ctx().map.places.clubhouse; Object.assign(C.state().player, { x: q.x, y: q.y, mode: 'walk', go: false, dir: -1, vx: 0, vy: 0 }); return q; }); await p.waitForFunction(() => document.getElementById('place').classList.contains('on'), null, { timeout: 10000 }); const usual = await text(p, 'placeLv'); await p.tap('#closePlace'); await p.waitForTimeout(600); say(!await p.evaluate(() => document.getElementById('place').classList.contains('on')), 'the card did not shut');
    await viaMenu(p, 'build'); await p.waitForTimeout(600); const hit = await p.evaluate(() => { for (const t of document.querySelectorAll('#bookTabs button')) { t.click(); for (const r of document.querySelectorAll('#book .go.pay')) { const row = r.parentElement; if (/Getting around/.test(row.textContent)) { r.click(); return row.textContent; } } } return ''; }); say(hit, 'Getting around is not in Build');
    await p.waitForFunction(() => document.getElementById('place').classList.contains('on'), null, { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(500); const lead = await text(p, 'placeLv'), btn = await text(p, 'placeBuy'); say(!/^Getting around/.test(usual) && /^Getting around/.test(lead) && btn.includes(usd(CONFIG.economy.upgrades.go.costs[0])), 'a price tapped in Build should open its card on that very thing, stood on the pad already: ' + JSON.stringify([at, usual, hit, lead, btn])); notes.push('Build: the clubhouse leads with "' + usual + '", and from Build with "' + lead + '"'); await pic(p, 'build-opens-it');
    ok(a.errors.length === 0, 'Build: console errors: ' + a.errors.slice(0, 3).join(' | ')); await a.context.close(); }
  /* 5. the morning: one wording in the purse, the milestone's money said once, and a question that waits while golfers do */
  { const c = unstaffed(CONFIG, MAP, 6); quiet(c); Object.assign(c, { shiftsFiled: 4, days: 4, cash: 1340 }); c.sits = { seen: CONFIG.situations.list.map(x => [x.id, 4]) }; for (const id of ['putting_green', 'snack_shack', 'bar']) c.unlocks[id] = 'done'; c.miles = c.miles.filter(id => id !== 'bar'); const a = await play(c, Object.assign({}, phone, { viewport: { width: 375, height: 812 } })), p = a.page; await p.waitForTimeout(400);
    const purse = () => p.evaluate(() => { const e = document.getElementById('cashPill'), o = document.getElementById('cashOf'), q = o.getBoundingClientRect(), b = e.getBoundingClientRect(), S = window.__course.state(); return { of: o.textContent, want: 'of $' + S.goal.toLocaleString('en-US'), inside: q.right <= b.right && e.scrollWidth <= e.clientWidth + 1 }; }); const m = await purse(); await pic(p, 'purse-morning'); say(m.of === m.want && m.inside, 'the morning purse at 375 wide: ' + JSON.stringify(m));
    await p.evaluate(ids => { window.__course.state().sit = { id: ids, pick: -1, reg: null }; }, CONFIG.situations.list[0].id); await run(p, "S.phase === 'open' && S.queue.length && S.groups[S.queue[0] - 1].st === 'queue'"); const job = await lineSays(p, /^Check in the golfers\./, 9000), q = await p.evaluate(() => window.__course.goal().key); say(job && q === 'checkin' && await p.evaluate(() => !document.getElementById('sitBtn').hidden), 'golfers waiting should outrank an open question, with its button beside them: ' + JSON.stringify([job, q, await text(p, 'goalText')])); await pic(p, 'job-over-question');
    await p.evaluate(() => { const C = window.__course, S = C.state(); for (const g of S.groups) if (g.st === 'queue') g.st = 'gone'; S.queue.length = 0; }); say(await lineSays(p, /Something came up/, 12000), 'and the question should be there once nobody waits: ' + await text(p, 'goalText'));
    await run(p, "S.phase === 'after'"); await p.waitForTimeout(500); await leaveResult(p, '#nextDay'); const mile = await lineSays(p, /^Milestone: |milestones reached/, 20000); await pic(p, 'milestone-line'); const bank = await lineSays(p, /in the bank/, 9000), had = await p.evaluate(() => window.__course.state().cash0); say(bank.includes('Your ' + usd(had) + ' is in the bank.'), 'the morning should say what was saved: ' + JSON.stringify(bank)); say(/paid \$[\d,]+\./.test(mile), 'the milestone money should be said the morning it lands: ' + JSON.stringify([mile, await text(p, 'goalText')]));  notes.push('the morning: ' + JSON.stringify([bank, mile])); ok(a.errors.length === 0, 'the morning: console errors: ' + a.errors.slice(0, 3).join(' | ')); await a.context.close(); }
  /* 6. the greens: said the first day they would cost a group tomorrow, once */
  { const c = quiet(unstaffed(CONFIG, MAP, 6)); Object.assign(c, { shiftsFiled: 9, days: 9, cash: 100 }); for (const h of c.holes) h.green = 93; const a = await play(c), p = a.page; await run(p, "S.phase === 'open'"); await p.evaluate(() => { const S = window.__course.state(); for (const o of S.play) S.greens[o] = 71; }); const low = await lineSays(p, /^The greens are down to/, 15000); say(/^The greens are down to 71\. (A group|\d+ groups) may stay away tomorrow\. Cut them at dawn\.$/.test(low), 'the greens should be said when they begin to cost: ' + low); await pic(p, 'greens-line');
    const kept = await p.evaluate(() => JSON.parse(localStorage.getItem('rtc_greens_v1'))); say(kept.length === 1 && kept[0] === c.seed, 'and once a course: ' + JSON.stringify(kept)); ok(a.errors.length === 0, 'the greens: console errors: ' + a.errors.slice(0, 3).join(' | ')); await a.context.close(); }
  /* 7. a hole is called by its number */
  { const c = quiet(unstaffed(CONFIG, MAP, 6)); Object.assign(c, { shiftsFiled: 14, days: 14, cash: 900 }); const a = await play(c), p = a.page; await run(p, "S.phase === 'after'"); await p.waitForTimeout(700); await leaveResult(p, '#afterBtn'); await p.waitForTimeout(700); await p.evaluate(() => window.__course.openPlace('ob:o7a')); await p.waitForTimeout(500); const what = await p.evaluate(() => document.getElementById('place').textContent); say(/In the way of Hole 7/.test(what) && !/the Hole \d/.test(await p.evaluate(() => document.body.textContent.replace(/\s+/g, ' '))), 'a hole should be called by its number: ' + what.slice(0, 200)); await pic(p, 'in-the-way'); ok(a.errors.length === 0, 'the obstacle: console errors: ' + a.errors.slice(0, 3).join(' | ')); await a.context.close(); }
  ok(!wrong.length, 'the Halfway House and the fifth tester: ' + wrong.join(' | '));
}

/* the installed app: offline, a new version, the off switch */
await checkInstalled({ browser, ok, notes });

await browser.close(); await s.close();
for (const n of notes) console.log('  ' + n);
if (problems.length) { console.error('Run The Course browser check: ' + problems.length + ' problem(s)\n  ' + problems.join('\n  ')); process.exit(1); }
console.log('Run The Course browser check: a whole shift on a phone and a desktop, saved, no console errors.');
