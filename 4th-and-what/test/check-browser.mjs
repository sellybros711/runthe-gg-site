#!/usr/bin/env node
/* 4th and What in Chromium, end to end, the way a thumb plays it.
 *
 *   node 4th-and-what/test/check-browser.mjs [outdir]
 *
 * On a phone (390x844 at 3x) and a desktop (1440x900), every view of the
 * 2026-10-31 redesign: Play (any down and spot, the result, the timeline,
 * the breakdown, 3D), the Studio (concepts, the route list and depth, Move
 * and only Move moves a player, Read sets the 1st, 2nd and 3rd read, motion,
 * play action, flip, the defense view), Test vs Defense, then signed in:
 * Save Play, the library, a copy flipped, the card back, situations, Learn's
 * quiz, every Print preset, and the playbook file out and back in. Fails on
 * any console error or uncaught exception. The site is served from the repo;
 * the CDN and fonts are blocked, which the page must survive. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { cleanBatch } from '../../functions/_faw/events.js';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); }
catch (_) { for (const p of ['/opt/node22/lib/node_modules/playwright', '/root/node-tools/node_modules/playwright']) { try { ({ chromium } = require(p)); break; } catch (e) {} } }
if (!chromium) { console.error('playwright is not installed'); process.exit(2); }
const EXE = process.env.CHROMIUM || ['/opt/pw-browsers/chromium'].find(f => fs.existsSync(f)) || undefined;

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..', '..');
const OUT = process.argv[2] || process.env.SHOTS || null;
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (u.endsWith('/')) u += 'index.html';
  const f = path.join(ROOT, u);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, r));
const BASE = 'http://localhost:' + server.address().port;

let fails = 0;
const ok = (c, m) => { console.log((c ? ' ok   ' : ' FAIL ') + m); if (!c) fails++; };
const browser = await chromium.launch(EXE ? { executablePath: EXE } : {});

async function run(name, viewport, scale) {
  console.log('\n' + name);
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: scale, acceptDownloads: true });
  /* THE CLOUD, IN MEMORY. assets/cloudsave.js steps aside when RTG_SAVE is
     already there, so no check ever writes a row on a real account. */
  await ctx.addInitScript(() => {
    const mem = {}; window.__mem = mem;
    window.RTG_SAVE = { API_VERSION: 1, idle: () => true, signedIn: () => true,
      all: g => Promise.resolve(Object.keys(mem).filter(k => k.startsWith(g + '/')).map(k => ({ slot: k.split('/')[1], progress: mem[k].progress, payload: JSON.parse(JSON.stringify(mem[k].payload)) }))),
      queue: (g, sl, fn) => { (window.__q = window.__q || []).push(sl); const m = fn(); const k = g + '/' + sl; if (!m) return Promise.resolve(null); if (m.drop) { delete mem[k]; return Promise.resolve(null); }
        if (mem[k] && mem[k].progress > m.progress) return Promise.resolve({ ok: false, payload: mem[k].payload, progress: mem[k].progress });
        mem[k] = { progress: m.progress, payload: JSON.parse(JSON.stringify(m.payload)) }; return Promise.resolve({ ok: true }); },
      drop: (g, sl) => { delete mem[g + '/' + sl]; return Promise.resolve(null); } };
    /* the daily's server, in memory too: it never posts to the real board */
    window.__posts = [];
    window.FAW_DAILY_API = { signedIn: () => true,
      submit: r => { window.__posts.push(r); return Promise.resolve({ taken: true, streak: 3, best: 5, players: 10, convertedAll: 4 }); },
      day: () => Promise.resolve({ players: 9, converted: 4 }), mine: () => Promise.resolve(null) };
    window.__fawEvents = true;
    window.__goPosts = [];
    window.FAW_GO_API = { signedIn: () => true,
      submit: (d, p) => { window.__goPosts.push({ d, p }); return Promise.resolve({ taken: true, rank: 2, players: 7, converted: p.converted, yards: p.yards, tds: p.tds }); },
      board: () => Promise.resolve([{ rank: 1, username: 'reid', converted: 9, yards: 140, tds: 1, mine: false, players: 7 }, { rank: 2, username: 'you', converted: 1, yards: 5, tds: 0, mine: true, players: 7 }]) };
  });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('dialog', d => d.accept());
  page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_BLOCKED|net::/.test(m.text())) errs.push(m.text()); });
  await page.route(/cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com/, r => r.abort());
  const shot = async (f) => { if (OUT) await page.screenshot({ path: path.join(OUT, name + '-' + f + '.png') }); };
  const yd = (p) => page.evaluate(q => { const c = document.getElementById('sField'), r = c.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) c.scrollIntoView({ block: 'center' }); return window.FAW_STUDIO.toScreen(q); }, p);
  const play = () => page.evaluate(() => window.FAW_STUDIO.play());
  async function dragYd(from, ...to) {
    const a = await yd(from), bs = []; for (const q of to) bs.push(await yd(q));
    await page.mouse.move(a[0], a[1]); await page.mouse.down();
    for (const b of bs) await page.mouse.move(b[0], b[1], { steps: 8 });
    await page.mouse.up();
  }
  async function tapYd(p) { const a = await yd(p); await page.mouse.click(a[0], a[1]); }
  /* the coach's tools are behind Coach (Phase 3): open it first when the row is not showing */
  const tab = async (v) => {
    if (['studio', 'learn', 'books', 'test', 'print'].includes(v) && !(await page.isVisible('.subtabs .tab[data-view="' + v + '"]'))) await page.click('.tabs .tab[data-view="coach"]');
    await page.click('.tab[data-view="' + v + '"]'); await page.waitForTimeout(150);
  };
  const books = () => page.evaluate(() => window.FAW_APP.store.books());

  /* ---------- Play ---------- */
  await page.goto(BASE + '/4th-and-what/?seed=11');
  await page.waitForFunction(() => !!window.FAW_APP && !!window.FAW_GAME && !!window.FAW_STUDIO);
  ok(await page.isVisible('#vHome') && await page.isVisible('.bannerlogo') && await page.isVisible('.mode.play') && await page.isVisible('.mode.book') && await page.isVisible('#vHome .legal'), 'opens on Home: the banner, Draw a play, Playbook Builder and the footer');
  await page.waitForFunction(() => document.getElementById('hName').textContent.length > 0, null, { timeout: 8000 });
  ok(await page.evaluate(() => window.FAW_HOME.size()) >= 200, 'the front screen rotates a package of ' + await page.evaluate(() => window.FAW_HOME.size()) + ' plays');
  ok(/ vs /.test(await page.textContent('#hName')), 'the home field runs a named play: ' + await page.textContent('#hName'));
  await shot('00-home');
  /* QA, 2026-12-10: the footer's links ran off a 360 wide phone ("More games" broke in two) */
  if (viewport.width < 800) {
    await page.setViewportSize({ width: 360, height: 640 }); await page.waitForTimeout(200);
    const nar = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, links: [...document.querySelectorAll('.legal a')].every(a => a.getBoundingClientRect().right <= innerWidth && a.getClientRects().length === 1) }));
    ok(nar.sw <= 360 && nar.links, 'Home fits a 360 wide phone: the footer links wrap as whole words');
    await page.setViewportSize(viewport); await page.waitForTimeout(200);
  }
  await page.click('.mode.book');
  ok(await page.isVisible('#vBooks'), 'Playbook Builder opens the playbooks');
  await page.click('.logo');
  ok(await page.isVisible('#vHome'), 'the logo goes home');
  /* ---------- the daily 4th down: one real NFL 4th down a day ---------- */
  await page.waitForSelector('#hdBox:not([hidden])', { timeout: 10000 });
  const hd = await page.evaluate(() => { const t = window.FAW_DAILY.today(), b = document.getElementById('hDaily').textContent;
    return { num: document.getElementById('hdNum').textContent, go: document.getElementById('hdGo').textContent, down: window.FAW_DAILY.core.downText(t),
      sit: document.getElementById('hdSit').textContent, meta: document.getElementById('hdMeta').textContent,
      want: window.FAW_DAILY.core.downText(t) + ' at ' + window.FAW_DAILY.core.spotText(t), teams: window.FAW_DAILY.core.teamsText(t),
      spoils: b.indexOf(window.FAW_DAILY.core.realText(t)) >= 0 || b.indexOf(window.FAW_DAILY.core.verdictText(t)) >= 0,
      corner: (() => { const r = document.getElementById('hdBox').getBoundingClientRect(), o = document.getElementById('hDaily').getBoundingClientRect(); return r.right > o.right - 30 && r.bottom > o.bottom - 30 && r.left > o.left + o.width / 4; })() }; });
  ok(/Daily #\d+/.test(hd.num) && hd.go === 'Play today' && hd.sit === hd.want && hd.meta.indexOf(hd.teams) === 0 && !hd.spoils && hd.corner,
    'the banner\'s corner card says the situation, not what happened: ' + hd.num + ' · ' + hd.sit + ' · ' + hd.meta);
  await shot('d-home');
  await page.click('#hDaily');
  ok(await page.isVisible('#vDaily') && /^Daily #\d+/.test(await page.textContent('#dNum')) && (await page.textContent('#dDown')) === hd.down, 'a click on the banner opens the situation: ' + await page.textContent('#dNum'));
  await shot('d-intro');
  await page.click('#dGo');
  /* the day's call (Phase 2): Call it with the day's look and the same hand for everybody */
  const dcall = await page.evaluate(() => { const D = window.FAW_DAILY, K = window.FAW_CALLS, want = D.core.seedFor(D.day());
    return { seed: K.seed(), want, hand: K.hand().map(h => h.concept + h.set + h.side).join(','), again: K.deal(window.FAW_APP.SC, want).map(h => h.concept + h.set + h.side).join(',') }; });
  ok(await page.isVisible('#vCall') && dcall.seed === dcall.want && dcall.hand === dcall.again, 'Make the call: the day\'s look and the day\'s hand, the same for everybody');
  await page.click('#cCards .ccard.own');
  const dsc = await page.evaluate(() => { const t = window.FAW_DAILY.today(), S = window.FAW_APP.SC; return { ok: S.down === 4 && S.ballOn === t.ballOn && S.distance === Math.min(t.togo, t.ballOn), empty: !window.FAW_STUDIO.play().routes.length }; });
  ok(await page.isVisible('#sSnap') && dsc.ok && dsc.empty, 'Draw your own: the real down, distance and spot, on a clean board');
  await page.click('.tool[data-tool="handoff"]');
  const drb = await page.evaluate(() => { const p = window.FAW_STUDIO.play(); return window.FAW_FORMATIONS.place(p.formation, p.moved).RB; });
  await dragYd(drb, [drb[0] + 1.5, drb[1] + 2.5], [drb[0] + 2.5, 0.5], [drb[0] + 2.5, 7]);
  await page.click('#sSnap');
  await page.waitForTimeout(400); await page.click('#bSkip');
  await page.waitForSelector('#rCard:not([hidden])', { timeout: 20000 });
  const dc = await page.evaluate(() => ({ head: document.getElementById('rDailyHead').textContent, real: document.getElementById('rReal').textContent, stats: document.getElementById('rDayStats').textContent,
    posts: window.__posts.length, seed: window.FAW_FLOW.last().seed, want: window.FAW_DAILY.core.seedFor(window.FAW_DAILY.day()) }));
  ok(/is in\./.test(dc.head) && dc.real.length > 10 && dc.posts === 1 && dc.seed === dc.want, 'the first snap is the day\'s, against the day\'s defense, posted once, with what really happened: ' + JSON.stringify(dc));
  ok(/converted today/.test(dc.stats) && /Streak 3/.test(dc.stats), 'and the day so far comes back: ' + dc.stats);
  ok(await page.isVisible('#rDailyVs') && /^(You beat the real call\.|Same as the real thing\.|They made it\. You didn't\.|Nobody made it\.)$/.test(await page.textContent('#rDailyVs')), "the day's snap against the real call: " + await page.textContent('#rDailyVs'));
  ok(await page.isVisible('#rDailyGo') && /^(Go For It|Resume run)$/.test(await page.textContent('#rDailyGo span')) && await page.isVisible('#rDailyDef'), "and the day's card points on: Go For It and Daily Defense");
  await shot('d-card');
  await page.click('#rAgain');
  await page.waitForTimeout(400); await page.click('#bSkip');
  await page.waitForSelector('#rCard:not([hidden])', { timeout: 20000 });
  ok(/^Practice/.test(await page.textContent('#rDailyHead')) && await page.evaluate(() => window.__posts.length) === 1, 'Run it back is practice: nothing posted');
  ok(!(await page.isHidden('#rSave')), 'Save play is there for the daily too');
  const chips = await page.$$eval('#rSnaps .snapchip', b => b.map(x => x.textContent));
  ok(chips.length === 2 && /^Daily · /.test(chips[0]) && /^Practice 1 · /.test(chips[1]), 'both snaps are on the card: ' + chips.join(' | '));
  await page.click('#rSnaps .snapchip:first-of-type');
  const opened = await page.evaluate(() => { const k = window.FAW_DAILY.kept(), g = window.FAW_GAME.last(); return { ok: g.seed === k.seed && g.win === k.win && g.yards === k.yards, n: document.querySelectorAll('#gSnaps .snapchip').length }; });
  ok(await page.isVisible('#vReplay') && opened.ok && opened.n === 2, 'the Daily chip opens the day\'s own snap in the breakdown, with both listed there');
  await page.click('#gSnaps .snapchip:nth-of-type(2)');
  ok(await page.evaluate(() => window.FAW_GAME.last().seed !== window.FAW_DAILY.kept().seed), 'and the practice chip opens the practice snap');
  await page.evaluate(() => { document.getElementById('watch').hidden = true; document.getElementById('rCard').hidden = true; });
  await page.click('.logo');
  const back = await page.evaluate(() => ({ go: document.getElementById('hdGo').textContent, daily: window.FAW_DAILY.active(), d: window.FAW_APP.SC.distance, b: window.FAW_APP.SC.ballOn }));
  ok(/^You (converted|were stopped)\. See it$/.test(back.go) && !back.daily && back.d === 5 && back.b === 40, 'home again: the day is played, and Draw a play is back to 4th and 5 on the 40');
  /* ---------- Daily Defense: one play, pick the call that stops it ---------- */
  await page.click('.mode.trivia');
  await page.waitForFunction(() => window.FAW_TRIVIA && window.FAW_TRIVIA.item() && document.querySelectorAll('#tCalls .tcall').length === 7, null, { timeout: 10000 });
  ok(await page.isVisible('#vTrivia') && /^Daily Defense #\d+/.test(await page.textContent('#tNum')) && (await page.$$eval('#tCalls .tcall', b => b.every(x => !x.disabled))) && await page.isHidden('#tRes'),
    'Daily Defense shows the play and seven calls, no answer yet: ' + await page.textContent('#tName'));
  await shot('t-ask');
  await page.click('#tCalls .tcall[data-call="cover2"]');
  await page.waitForSelector('#tRes:not([hidden])', { timeout: 30000 });
  const tv = await page.evaluate(() => { const k = window.FAW_TRIVIA.kept(), T = window.FAW_TRIVIA, it = T.item(), sc = T.scenario();
    const again = T.core.solve(sc, it.play, window.FAW_DAILY.day());
    return { pick: k.pick, same: JSON.stringify(again) === JSON.stringify(k.rates), bars: document.querySelectorAll('#tBars .tbar').length, mine: document.querySelectorAll('#tBars .tbar.mine').length,
      best: document.querySelectorAll('#tBars .tbar.best').length, locked: [...document.querySelectorAll('#tCalls .tcall')].every(x => x.disabled), verdict: document.getElementById('tVerdict').textContent }; });
  ok(tv.pick === 'cover2' && tv.same && tv.bars === 7 && tv.mine === 1 && tv.best >= 1 && tv.locked, 'the pick locks, and the answer is the engine run against every call: ' + tv.verdict);
  /* QA, 2026-12-10: on a phone the answer came in under the seven calls, out of sight */
  await page.waitForTimeout(900);
  ok(await page.evaluate(() => { const r = document.getElementById('tVerdict').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), 'the answer comes into view after the pick');
  await shot('t-answer');
  await page.reload();
  await page.evaluate(() => window.FAW_APP.show('trivia'));
  await page.waitForSelector('#tRes:not([hidden])', { timeout: 10000 });
  ok(await page.evaluate(() => [...document.querySelectorAll('#tCalls .tcall')].every(x => x.disabled)), 'one pick a day: it is still locked after a reload');
  await page.click('.logo');
  /* ---------- Play, the video game: 4th and what, draw it, snap it, the card ---------- */
  await page.click('.mode.play');
  ok(await page.isVisible('#vPlay') && (await page.getAttribute('.tabs .tab[data-view="play"]', 'aria-current')) === 'page', 'Play from Home: 4th and what?');
  /* the top bar (Phase 3): Play, Daily and Coach; the tools are behind Coach */
  ok(await page.$$eval('.tabs .tab', t => t.map(x => x.dataset.view).join(',')) === 'play,daily,coach' && !(await page.isVisible('.subtabs')), 'the top bar is Play, Daily and Coach');
  await page.click('.tabs .tab[data-view="coach"]');
  ok(await page.isVisible('#vCoach') && await page.isVisible('.subtabs') && (await page.$$eval('#vCoach .ctile', t => t.length)) === 5, 'Coach: the five tools as tiles, and the row to them');
  await page.click('#vCoach .ctile[data-go="books"]');
  ok(await page.isVisible('#vBooks') && (await page.getAttribute('.tabs .tab[data-view="coach"]', 'aria-current')) === 'page' && (await page.getAttribute('.subtabs .tab[data-view="books"]', 'aria-current')) === 'page', 'a tool lights Coach and its own name in the row');
  await page.click('.tabs .tab[data-view="play"]');
  ok(await page.$$eval('#pDists .dist', d => d.length) === 6 && /opponent's 40/.test(await page.textContent('#pSpot')), 'six distances, ball on the opponent 40');
  /* the level and the hash (the owner, 2026-11-01): High School on the left hash */
  await page.click('#pLevel button[data-level="hs"]'); await page.click('#pHash button[data-hash="left"]');
  const lv = await page.evaluate(() => { const A = window.FAW_APP, r = window.FAW_ENGINE.run(A.SC, A.draft.play, 1);
    return { level: r.level, off: 80 / 3 - r.BX, sit: document.getElementById('sSit').textContent, kept: localStorage.getItem('faw_level'),
      pressed: [...document.querySelectorAll('#pLevel [aria-pressed="true"], #pHash [aria-pressed="true"]')].map(b => b.textContent).join('+') }; });
  ok(lv.level === 'hs' && Math.abs(lv.off - 8.89) < 0.01 && /HS$/.test(lv.sit) && lv.kept === 'hs' && lv.pressed === 'High School+Left hash',
    'High School on the left hash: the snap plays at that level from the high school hash: ' + lv.sit);
  await shot('0-level');
  await page.click('#pLevel button[data-level="nfl"]'); await page.click('#pHash button[data-hash="mid"]');
  ok(await page.evaluate(() => window.FAW_APP.SC.level === 'nfl' && window.FAW_APP.SC.ballX === 80 / 3), 'and back to the NFL in the middle');
  await shot('0-pick');
  /* the strip (the owner's mockup, 2026-11-06): a tap spots the ball; the tags and the yards to go follow */
  const turf = await (await page.$('#pTurf')).boundingBox();
  await page.mouse.click(turf.x + turf.width * 0.25, turf.y + turf.height / 2);
  const st = await page.evaluate(() => ({ on: window.FAW_APP.SC.ballOn, ball: document.getElementById('pBallTxt').textContent, gain: document.getElementById('pGainTxt').textContent, togo: document.getElementById('pToGo').textContent }));
  ok(st.on === 75 && st.ball === '(Own 25)' && /yds$/.test(st.togo), 'a tap on the field strip spots the ball: ' + st.ball + ' ' + st.gain + ' ' + st.togo);
  await page.evaluate(() => { window.FAW_APP.SC.ballOn = 40; window.FAW_FLOW.refresh(); });
  await page.click('#pDists .dist[data-d="5"]');
  ok(await page.isVisible('#vPlay') && (await page.getAttribute('#pDists .dist[data-d="5"]', 'aria-pressed')) === 'true' && (await page.textContent('#pToGo')) === '5 yds', 'a tile picks the distance and stays on the screen');
  await page.click('#pGo');
  /* Call it (the owner, 2026-11-13): the defense's look, three cards and your own */
  const call = await page.evaluate(() => ({ n: document.querySelectorAll('#cCards .ccard').length, read: document.getElementById('cRead').textContent, sit: document.getElementById('cSit').textContent,
    kinds: window.FAW_CALLS.hand().map(h => h.type).join(','), off: document.getElementById('cSnap').disabled }));
  ok(await page.isVisible('#vCall') && call.n === 4 && call.kinds === 'run,quick,shot' && /^(Two|One|Nobody) deep · \d+ in the box$/.test(call.read) && call.sit === '4th & 5 · Opp 40' && call.off &&
    (await page.getAttribute('.tabs .tab[data-view="play"]', 'aria-current')) === 'page', 'Call it: the look (' + call.read + '), a run, a quick pass, a shot and your own; Snap it waits for a pick');
  await shot('0-call');
  await page.click('#cCards .ccard:nth-child(2)');
  const look = await page.evaluate(() => { const K = window.FAW_CALLS; return { seed: K.seed(), shell: window.FAW_ENGINE.look(window.FAW_APP.SC, K.hand()[1].play, K.seed()).shell }; });
  ok(!(await page.isDisabled('#cSnap')) && (await page.getAttribute('#cCards .ccard:nth-child(2)', 'aria-pressed')) === 'true', 'a card picks the play');
  await shot('0-picked');
  await page.click('#cSnap');
  ok(await page.isVisible('#watch'), 'Snap it plays it in the stadium');
  const played1 = await page.evaluate(() => { const r = window.FAW_FLOW.last(); return { seed: r.seed, shell: r.shell }; });
  ok(played1.seed === look.seed && played1.shell === look.shell, 'the snap is the look the player read: ' + played1.shell);
  await page.waitForTimeout(500); await page.click('#bSkip');
  await page.waitForSelector('#rCard:not([hidden])', { timeout: 20000 });
  const card = await page.evaluate(() => ({ t: document.getElementById('rTitle').textContent, why: document.getElementById('rWhy').textContent }));
  ok(card.t.length > 3 && card.why.length > 10, 'the result card: ' + card.t);
  await shot('0-card');
  const [cardDl] = await Promise.all([page.waitForEvent('download'), page.click('#rCardBtn')]);
  ok(/-card\.png$/.test(cardDl.suggestedFilename()), 'Save card downloads the card: ' + cardDl.suggestedFilename());
  /* the clip (the owner, 2026-11-06): a video of the snap, recorded behind the card, is what Share sends */
  const clip = await page.evaluate(async () => { const c = await window.FAW_CLIP.whenReady(); return c ? { size: c.blob.size, type: c.type } : null; });
  ok(clip && clip.size > 20000 && /^video\//.test(clip.type), 'the snap is recorded as a video: ' + (clip ? clip.type + ', ' + Math.round(clip.size / 1024) + ' KB' : 'none'));
  const [clipDl] = await Promise.all([page.waitForEvent('download'), page.click('#rShare')]);
  ok(/\.(webm|mp4)$/.test(clipDl.suggestedFilename()), 'Share sends the video (saved where the browser cannot share a file): ' + clipDl.suggestedFilename());
  await page.click('#rAgain');
  await page.waitForTimeout(400); await page.click('#bSkip');
  await page.waitForSelector('#rCard:not([hidden])', { timeout: 20000 });
  ok(true, 'Run it back snaps it again');
  /* New play: a new look; Draw your own is the draw screen, against that look */
  await page.click('#rNew');
  const seed2 = await page.evaluate(() => window.FAW_CALLS.seed());
  ok(await page.isVisible('#vCall') && seed2 !== look.seed, 'New play: a new look and a new hand');
  await page.click('#cCards .ccard.own');
  ok(await page.isVisible('#vStudio') && await page.isVisible('#sSnap') && !(await page.isVisible('.studiobar')) && (await page.getAttribute('.tabs .tab[data-view="play"]', 'aria-current')) === 'page', 'draw it: the field, the tools and Snap it');
  ok((await page.textContent('#sSit')) === '4th & 5 · Opp 40' && /deep · \d+ in the box$/.test(await page.textContent('.gamebar .hint')), 'the situation and the look are on the draw screen');
  await shot('0-draw');
  await page.click('#sSnap');
  await page.waitForTimeout(400); await page.click('#bSkip');
  await page.waitForSelector('#rCard:not([hidden])', { timeout: 20000 });
  ok(await page.evaluate(() => window.FAW_FLOW.last().seed) === seed2, 'the drawn play snaps against the look it was drawn against');
  await page.click('#rBreak');
  /* Watch the film (stage 4): the snap again in the 3D stadium, where the browser
     draws WebGL; its Breakdown link opens the snap on turf (without WebGL, the
     card's link goes there itself) */
  if (await page.isVisible('#filmBar')) {
    await page.waitForTimeout(300);
    ok(await page.isVisible('#cLive3d') && !(await page.isVisible('#rCard')), 'Watch the film plays the snap again in the stadium');
    await page.click('#fPlay');
    ok(await page.evaluate(() => document.getElementById('fPlay').classList.contains('paused')), 'the film pauses');
    await page.evaluate(() => { const r = document.getElementById('fTime'); r.value = '600'; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); });
    await page.click('#fBreak');
  }
  ok(await page.isVisible('#vReplay') && !(await page.isVisible('#watch')), 'the film\'s Breakdown opens the snap on turf');
  await page.waitForFunction(() => document.getElementById('gTime').value === '1000', null, { timeout: 30000 });
  ok((await page.textContent('#gResBig')) !== 'Run a play', 'the breakdown shows the result');

  /* ---------- the breakdown, run from its own controls ---------- */
  await page.click('#gRun');
  await page.waitForFunction(() => { const r = window.FAW_GAME.last(); return r && document.getElementById('gTime').value === '1000'; }, null, { timeout: 30000 });
  const r1 = await page.evaluate(() => ({ big: document.getElementById('gResBig').textContent, why: document.getElementById('gWhy').textContent, rows: document.getElementById('gStats').children.length, off: +document.getElementById('gOff').textContent, def: +document.getElementById('gDefScore').textContent }));
  ok(r1.big !== 'Run a play' && r1.why.length > 10 && r1.rows === 12, 'Run Play plays it to a result: ' + r1.big);
  ok(r1.off + r1.def >= 1, 'the scoreboard counts it');
  await page.click('#gBreakBtn');
  ok(await page.isVisible('#gBreak'), 'the defensive breakdown opens');
  await page.fill('#gTime', '300'); await page.dispatchEvent('#gTime', 'input');
  ok(/^0:0\d \/ 0:0\d$/.test(await page.textContent('#gClock')), 'the timeline scrubs');
  await shot('1-result');
  await page.click('#g3d');
  ok(await page.isVisible('#watch'), 'Watch in 3D opens the stadium');
  await page.waitForTimeout(400); await page.click('#bSkip'); await page.click('#bClose3d');
  ok(!(await page.isVisible('#watch')), 'and closes');
  await page.click('#g3d'); await page.waitForTimeout(300); await page.keyboard.press('Escape');
  ok(!(await page.isVisible('#watch')), 'and Escape closes it too');
  /* any down and spot */
  await page.selectOption('#gDown', '3'); await page.selectOption('#gDist', '7'); await page.selectOption('#gSide', 'own'); await page.selectOption('#gYard', '28');
  ok((await page.textContent('#gSit')) === '3rd & 7' && (await page.textContent('#gSpot')) === 'Own 28', 'set to 3rd and 7 on the own 28');
  await page.selectOption('#gDef', 'cover2');
  await page.click('#gRun');
  await page.waitForFunction(() => document.getElementById('gTime').value === '1000', null, { timeout: 30000 });
  const r2 = await page.evaluate(() => { const r = window.FAW_GAME.last(); return { call: r.callKey, Y0: r.Y0, res: document.getElementById('gStats').textContent }; });
  ok(r2.call === 'cover2' && r2.Y0 === 28 && !/Turnover on downs/.test(r2.res), 'a 3rd down snap from the own 28 against Cover 2 (' + r2.res.slice(6, 40) + ')');

  /* ---------- Go For It (the owner, 2026-11-13): a run of 4th downs, three stops and done ---------- */
  await page.click('.tabs .tab[data-view="play"]');
  ok(/Go for it/i.test(await page.textContent('#goStart')), 'Play leads with Go For It');
  const scBefore = await page.evaluate(() => JSON.stringify(window.FAW_APP.SC));
  await page.click('#goStart');
  const g0 = await page.evaluate(() => ({ sit: document.getElementById('cSit').textContent, chip: document.getElementById('cRun').getAttribute('aria-label'), seed: window.FAW_CALLS.seed(), runSeed: window.FAW_GO.run().seed }));
  ok(await page.isVisible('#vCall') && g0.sit === '4th & 1 · Own 35' && /^0 converted · 0 yds · \u25CF{3}$/.test(g0.chip) && g0.seed === g0.runSeed, 'a run starts at 4th and 1 on your own 35, three stops to spare: ' + g0.chip);
  await page.evaluate(() => { const CL = window.FAW_CLIP, o = CL.start; window.__clipSits = []; CL.start = function (r, opt) { window.__clipSits.push(opt && opt.situation); return o.apply(this, arguments); }; });
  for (let i = 0; i < 40; i++) {
    await page.click('#cCards .ccard:nth-child(1)'); await page.click('#cSnap');
    await page.waitForTimeout(300); if (await page.isVisible('#bSkip')) await page.click('#bSkip');
    await page.waitForSelector('#rCard:not([hidden])', { timeout: 20000 });
    const gc = await page.evaluate(() => ({ go: !document.getElementById('rGo').hidden, playRow: getComputedStyle(document.querySelector('.rplay')).display, over: !document.getElementById('rGoAgain').hidden, run: window.FAW_GO.run(), best: localStorage.getItem('faw_go_best') }));
    if (i === 0) ok(gc.go && gc.playRow === 'none', 'the card shows the run and hides Run it back and New play');
    /* QA, 2026-12-10: the run moves A.SC on to the next down as the result comes in, and Save card and
       the share video said that next down. Moved somewhere else on purpose here, they still say the snap's */
    if (i === 0) {
      const sc = await page.evaluate(() => {
        const A = window.FAW_APP, keep = JSON.stringify(A.SC), said = [], P = CanvasRenderingContext2D.prototype, f = P.fillText;
        A.SC.ballOn = 12; A.SC.distance = 9;
        P.fillText = function (t) { said.push(String(t)); return f.apply(this, arguments); };
        try { window.FAW_FLOW.card(); } finally { P.fillText = f; Object.assign(A.SC, JSON.parse(keep)); }
        const down = document.getElementById('rDown').textContent, clips = window.__clipSits;
        return { down, header: said.includes(down), clip: !clips.length || clips[clips.length - 1] === down };
      });
      ok(sc.header && sc.clip, 'Save card and the share video say the down that was snapped: ' + sc.down);
    }
    /* QA, 2026-12-10: on a 360x640 phone the card ran off the top of the stage, over the close button */
    if (i === 0 && viewport.width < 800) {
      await page.setViewportSize({ width: 360, height: 640 }); await page.waitForTimeout(300);
      const fit = await page.evaluate(() => { const c = document.getElementById('rCard').getBoundingClientRect(), t = document.getElementById('rTitle').getBoundingClientRect(), x = document.getElementById('bClose3d'), xr = x.getBoundingClientRect();
        return t.top >= c.top && c.top >= 0 && c.bottom <= innerHeight && document.elementFromPoint(xr.left + xr.width / 2, xr.top + xr.height / 2) === x; });
      ok(fit, 'on a 360x640 phone the card fits under the close button, its title showing');
      await page.setViewportSize(viewport); await page.waitForTimeout(200);
    }
    if (i === 0) { const pp = await page.evaluate(() => ({ n: document.querySelectorAll('#rGoPips i').length, on: document.querySelectorAll('#rGoPips i.on').length, left: 3 - (window.FAW_GO.run().stops || 0) })); ok(pp.n === 3 && pp.on === Math.max(0, pp.left), 'the card shows the three stops as pips, the ones left lit: ' + JSON.stringify(pp)); }
    if (!gc.over && gc.run.stops === 2) ok(await page.evaluate(() => { window.FAW_GO.enter(); const c = document.getElementById('cRun'); const r = c.classList.contains('last') && /Last stop$/.test(c.getAttribute('aria-label')); window.FAW_APP.show('replay'); return r; }), 'one stop left: Call it says Last stop, in red');
    if (gc.over) { ok(gc.run.stops === 3 && (gc.run.n === 0 || JSON.parse(gc.best).n === gc.run.n), 'three stops end the run, and the best is kept: ' + gc.run.n + ' converted'); break; }
    await page.click('#rGoOn');
    ok(i > 0 || (await page.evaluate(() => window.FAW_CALLS.seed() === window.FAW_GO.run().seed)), 'Next down: the run\'s next seed is the look on the field');
  }
  await page.click('#rGoAgain');
  ok(await page.evaluate(() => window.FAW_GO.run().n === 0 && window.FAW_GO.run().stops === 0), 'Go again starts a fresh run');
  await page.click('#cBack');
  ok(await page.evaluate((b) => !window.FAW_GO.active() && JSON.stringify(window.FAW_APP.SC) === b, scBefore), 'leaving the run puts practice back where it was');
  /* QA, 2026-12-10: Coach and the Studio left the run on, so the Studio showed the run's down and its
     Run play spent the run's next snap. The same for the daily's one scored snap */
  await page.click('#goStart');
  const onRun = await page.evaluate(() => window.FAW_GO.active());
  await page.click('.tabs .tab[data-view="coach"]');
  const offCoach = await page.evaluate(() => !window.FAW_GO.active() && !document.body.classList.contains('gofor'));
  await page.click('.subtabs .tab[data-view="studio"]');
  ok(onRun && offCoach && await page.evaluate((b) => !window.FAW_GO.active() && JSON.stringify(window.FAW_APP.SC) === b, scBefore), 'Coach and the Studio leave the run, and the Studio has practice back');
  await page.evaluate(() => window.FAW_APP.show('daily')); await page.click('#dGo');
  const onDaily = await page.evaluate(() => window.FAW_DAILY.active());
  await page.click('.tabs .tab[data-view="coach"]'); await page.click('.subtabs .tab[data-view="studio"]');
  ok(onDaily && await page.evaluate((b) => !window.FAW_DAILY.active() && JSON.stringify(window.FAW_APP.SC) === b, scBefore), 'and they leave the daily the same way');
  /* QA, 2026-12-10: every view replaced the history entry, so a phone's back left the site. Now back
     walks the views, and closes the stadium on the way */
  await page.goBack(); await page.waitForTimeout(200);
  const b1 = await page.evaluate(() => [window.FAW_APP.current(), location.hash]);
  await page.goBack(); await page.waitForTimeout(200);
  const b2 = await page.evaluate(() => [window.FAW_APP.current(), location.hash]);
  ok(b1[0] === 'coach' && b1[1] === '#coach' && b2[0] === 'call' && b2[1] === '#call', 'the back button walks back through the views: ' + b1[0] + ', ' + b2[0]);
  await page.click('#cCards .ccard:nth-child(1)'); await page.click('#cSnap'); await page.waitForTimeout(300);
  const up = await page.isVisible('#watch');
  await page.goBack(); await page.waitForTimeout(300);
  ok(up && !(await page.isVisible('#watch')) && await page.evaluate(() => window.FAW_APP.current() === 'daily' && location.hash === '#daily'), 'back with the stadium up closes it and goes back a view');
  /* Stop the Push (the owner, 2026-12-05): set the front, jump on the snap, tap the pile, the card */
  await page.click('.logo');
  await page.click('#hPush');
  ok(await page.isVisible('#push') && await page.isVisible('#pB1') && /^4th & 1 · Your 35$/.test(await page.textContent('#pSit')), 'Stop the Push opens on its first beat: ' + await page.textContent('#pSit'));
  const pd = await page.evaluate(() => { const v = window.FAW_PUSHV.state(); return { daily: v.daily, day: v.day === window.FAW_DAILY.core.dayOf(), seed: v.s.seed === window.FAW_PUSH.dailySeed(v.day, 0) }; });
  ok(pd.daily && pd.day && pd.seed, "the day's first streak is today's push: push 0 is the day's seed: " + JSON.stringify(pd));
  await page.click('#pChips [data-front="top"]');
  await page.click('#pLine');
  await page.waitForFunction(() => !document.getElementById('pZone').hidden, null, { timeout: 15000 });
  await page.evaluate(() => document.getElementById('pGoBtn').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  const pj = await page.evaluate(() => window.FAW_PUSHV.state().off.grade);
  ok(pj !== 'offside', 'a jump after the snap is never offside: ' + pj);
  for (let i = 0; i < 40 && await page.isVisible('#pB3'); i++) { await page.evaluate(() => document.getElementById('pDrive').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await page.waitForTimeout(80); }
  await page.waitForSelector('#pB4:not([hidden])', { timeout: 8000 });
  const pr = await page.evaluate(() => ({ s: window.FAW_PUSHV.state(), t: document.getElementById('pStampT').textContent, why: document.getElementById('pWhy').textContent }));
  ok((pr.s.st.over === 'stuffed') === (pr.t === 'Stuffed!') && pr.why.length > 20 && pr.s.front === 'top', 'the push ends on its card: ' + pr.t + ' ' + pr.why);
  ok(await page.textContent('#pStep4') === 'Stop the Push · Today', "today's push says so on the card: " + await page.textContent('#pStep4'));
  /* Share: without navigator.share the line is copied, and the toast says so */
  await page.evaluate(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); });
  await page.click('#pShare');
  await page.waitForSelector('#pToast:not([hidden])', { timeout: 5000 });
  const ps = await page.evaluate(async () => ({ clip: await navigator.clipboard.readText(), toast: document.getElementById('pToast').textContent, row: window.FAW_PUSHV.state().row, stop: !document.getElementById('push').classList.contains('lost') }));
  ok(/^Stop the Push · [A-Z][a-z]{2} \d{1,2} · (No stops|1 stop|\d+ stops in a row)\nhttps:\/\/runthe\.gg\/4th-and-what$/.test(ps.clip) && /^Copied/.test(ps.toast), 'Share copies a spoiler free line and says so: ' + JSON.stringify(ps.clip) + ' ' + ps.toast);
  await page.click('#pNext');
  ok(await page.isVisible('#pB1'), 'Next push lines them up again');
  /* jumping at once is offside: their first down ends today's streak, and the next is practice */
  const offside = async () => {
    await page.click('#pLine');
    await page.evaluate(() => document.getElementById('pGoBtn').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
    await page.waitForSelector('#pB4:not([hidden])', { timeout: 8000 });
    return page.evaluate(() => ({ label: document.getElementById('pStep4').textContent, v: window.FAW_PUSHV.state() }));
  };
  /* a stop carries today's streak on; the first push that goes to them ends it */
  const lastToday = ps.stop ? await offside() : { label: 'Stop the Push · Today', v: await page.evaluate(() => window.FAW_PUSHV.state()) };
  ok(lastToday.label === 'Stop the Push · Today' && lastToday.v.done && lastToday.v.done.row === (ps.stop ? 1 : 0) && !lastToday.v.daily && !lastToday.v.live, "the streak that ends first is today's, kept on the device: " + JSON.stringify(lastToday.v.done));
  if (ps.stop) await page.click('#pNext');
  const pseed = await page.evaluate(() => { const v = window.FAW_PUSHV.state(); return v.s.seed !== window.FAW_PUSH.dailySeed(v.day, 0) && !v.daily; });
  const prac = await offside();
  ok(pseed && prac.label === 'Stop the Push · Practice', 'every streak after it is practice, with fresh seeds: ' + prac.label);
  await page.click('#pNext');
  await page.click('#pX');
  ok(!(await page.isVisible('#push')) && await page.isVisible('#vHome'), 'closing Stop the Push goes back to Home');
  const hsub = await page.textContent('#hPushSub');
  ok(/^Today: (1 stop|\d+ stops)\.( Best: \d+\.)?$/.test(hsub), "Home's card shows today's streak and the best: " + hsub);
  await page.click('#hPush');
  ok(await page.evaluate(() => !window.FAW_PUSHV.state().daily), 'reopened the same day, it is practice');
  await page.click('#pX');
  /* ---------- the Two-Minute Drill (the owner, 2026-12-10: "Yes 2 minute drill") ---------- */
  await page.click('.logo');
  await page.click('#hDrive');
  const dv0 = await page.evaluate(() => ({ d: window.FAW_DRIVE.drive(), head: document.getElementById('drvHead').textContent, hash: location.hash }));
  ok(await page.isVisible('#drvIntro') && !(await page.isVisible('#cSnap')) && dv0.head === 'Down 4. 1:47 left.' && !dv0.d.started && dv0.hash === '#drive', 'the drill opens on its intro: ' + dv0.head);
  await page.click('#drvStart');
  const dv1 = await page.evaluate(() => ({ seed: window.FAW_CALLS.seed(), d: window.FAW_DRIVE.drive(), sit: window.FAW_APP.SC.down + ' ' + window.FAW_APP.SC.distance + ' ' + window.FAW_APP.SC.ballOn }));
  ok(await page.isVisible('#cCards') && await page.isVisible('#drvClock') && dv1.seed === dv1.d.seed && dv1.sit === '1 10 75', 'Start the drive: Call it at 1st and 10 on your own 25, the drive\'s seed on the field');
  await shot('dr-call');
  /* the drill's Call it draws the look in 3D (the owner, 2026-12-10), at a fixed size; the flat field without WebGL */
  const dvl = await page.evaluate(() => { const c3 = document.getElementById('cField3d'), c = document.getElementById('cField'); return { gl: !!(window.FAW_LIVE3D && window.FAW_LIVE3D.ok()), c3: !c3.hidden, c: !c.hidden, h: c3.clientHeight }; });
  ok(dvl.gl ? dvl.c3 && !dvl.c && dvl.h > 150 : !dvl.c3 && dvl.c, "the drill's Call it: " + (dvl.gl ? 'the look in 3D, ' + dvl.h + 'px tall' : 'the flat field (no WebGL)'));
  const driveSnap = async () => {
    const k = await page.evaluate(() => { const h = window.FAW_CALLS.hand(), d = window.FAW_DRIVE.drive(); return Math.min(d.distance, d.ballOn) <= 2 ? 1 : 2; });
    await page.click('#cCards .ccard:nth-child(' + k + ')'); await page.click('#cSnap');
    await page.waitForTimeout(300); if (await page.isVisible('#bSkip')) await page.click('#bSkip').catch(() => {});
    await page.waitForFunction(() => document.getElementById('watch').hidden || !document.getElementById('drvCard').hidden, null, { timeout: 30000 });
  };
  await driveSnap();
  const dv2 = await page.evaluate(() => window.FAW_DRIVE.drive());
  ok(dv2.log.length === 1 && dv2.clock < 1070 && dv2.clock === 1070 - dv2.log[0].t && dv2.log[0].play && dv2.log[0].seed === dv1.seed, 'a snap burns its own play time off the clock: ' + (dv2.clock / 10) + ' s left');
  if (!dv2.over) {
    ok(await page.isVisible('#drvLast') && (await page.textContent('#drvLastTag')).length > 2 && await page.evaluate(() => window.FAW_CALLS.seed() === window.FAW_DRIVE.drive().seed), 'back on Call it: the last snap\'s line, the next snap\'s look');
    /* a reload resumes the same down against the same look */
    const p2 = await ctx.newPage();
    await p2.route(/cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com/, r => r.abort());
    await p2.goto(BASE + '/4th-and-what/#drive');
    await p2.waitForFunction(() => !!window.FAW_DRIVE && window.FAW_DRIVE.active(), null, { timeout: 10000 });
    const rs = await p2.evaluate(() => ({ seed: window.FAW_CALLS.seed(), n: window.FAW_DRIVE.drive().log.length, call: !document.getElementById('vCall').hidden }));
    ok(rs.call && rs.seed === dv2.seed && rs.n === 1, 'a reload resumes the drive on the same look');
    await p2.close();
  }
  let spiked = false;
  for (let i = 0; i < 40 && !(await page.isVisible('#drvCard')); i++) {
    const d = await page.evaluate(() => { const d = window.FAW_DRIVE.drive(); return { run: d.running, down: d.down, clock: d.clock, spike: !document.getElementById('drvSpike').disabled }; });
    if (!spiked && d.run && d.spike) {
      await page.click('#drvSpike');
      const a = await page.evaluate(() => { const d = window.FAW_DRIVE.drive(); return { down: d.down, clock: d.clock, run: d.running, seed: window.FAW_CALLS.seed() === d.seed, line: document.getElementById('drvLastTxt').textContent }; });
      ok(a.down === d.down + 1 && a.clock === d.clock - 30 && !a.run && a.seed && /Spiked/.test(a.line), 'Spike it: a down, 3 seconds, the clock stops, a new look');
      spiked = true; continue;
    }
    await driveSnap();
  }
  const dv3 = await page.evaluate(() => ({ d: window.FAW_DRIVE.drive(), rows: document.querySelectorAll('#drvRows .drvrow').length, films: document.querySelectorAll('#drvRows button.drvb:not(.sv)').length,
    step: document.getElementById('drvStep').textContent, next: document.querySelector('#drvNext span').textContent, best: localStorage.getItem('faw_drive_best') }));
  ok(await page.isVisible('#drvCard') && dv3.d.over && dv3.rows === dv3.d.log.length && dv3.films === dv3.d.log.filter(e => e.kind === 'play').length && /^The drive · Them \d+ · You \d+$/.test(dv3.step),
    'the drive ends on its card, every snap a row: ' + dv3.d.over + ', ' + dv3.rows + ' snaps, ' + dv3.d.yards + ' yards');
  ok(dv3.d.over === 'td' ? /^Next drive: \d:\d\d, down \d$/.test(dv3.next) && JSON.parse(dv3.best).row >= 1 : dv3.next === 'New drive', 'the card\'s button: ' + dv3.next);
  await shot('dr-card');
  /* a row's film: the same snap from its kept seed, then back to the card */
  await page.click('#drvRows button.drvb:not(.sv)');
  if (await page.isVisible('#filmBar')) { await page.waitForTimeout(300); await page.click('#bClose3d'); }
  else { await page.waitForTimeout(300); if (await page.isVisible('#bSkip')) await page.click('#bSkip').catch(() => {}); }
  await page.waitForSelector('#drvCard:not([hidden])', { timeout: 20000 });
  ok(true, 'a row opens its film, and the card comes back');
  /* signed out: Save and Save all show the sign in wall */
  await page.click('#drvRows button.drvb.sv');
  ok(await page.isVisible('#saveDlg') && /Sign in/.test(await page.textContent('#saveOut')), 'signed out, a row\'s Save asks you to sign in');
  await page.click('#bSaveCancel');
  await page.click('#drvSaveAll');
  ok(await page.isVisible('#saveDlg') && /Sign in/.test(await page.textContent('#saveOut')), 'signed out, Save all asks you to sign in');
  await page.click('#bSaveCancel');
  /* signed in (another page, its own account and cloud): the card after a reload, a row saved, then all of them, each once */
  {
    const p2 = await ctx.newPage();
    await p2.route(/cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com/, r => r.abort());
    await p2.goto(BASE + '/4th-and-what/#drive');
    await p2.waitForSelector('#drvCard:not([hidden])', { timeout: 10000 });
    await p2.evaluate(() => { window.RTG_AUTH.state = () => ({ ready: true, resolved: true, signedIn: true, userId: 'drill-user', name: 'Coach' }); window.RTG_AUTH.token = () => 'check'; });
    await p2.click('#drvRows button.drvb.sv');
    await p2.waitForSelector('#bSaveOk:not([hidden])'); await p2.click('#bSaveOk');
    await p2.waitForTimeout(300);
    const one = await p2.evaluate(() => ({ t: document.getElementById('drvToast').textContent, n: window.FAW_APP.store.books()[0].plays.length }));
    ok(/^Saved to /.test(one.t) && one.n === 1, 'signed in, a row saves to a playbook after a reload: ' + one.t);
    await p2.click('#drvSaveAll'); await p2.waitForSelector('#drvAll:not([hidden])'); await p2.click('#drvAllGo');
    const all = await p2.evaluate(() => ({ t: document.getElementById('drvToast').textContent, n: window.FAW_APP.store.books()[0].plays.length, want: window.FAW_DRIVE.core.savable(window.FAW_DRIVE.drive()).length }));
    ok(all.n === all.want && (all.want === 1 ? /already/.test(all.t) : new RegExp('^Saved ' + (all.want - 1) + ' plays? to .* 1 already in it\\.$').test(all.t)), 'Save all saves the rest, each once: ' + all.t);
    await p2.close();
  }
  await page.click('#drvNext');
  ok(await page.isVisible('#drvIntro') && await page.evaluate(() => !window.FAW_DRIVE.drive().started && !window.FAW_DRIVE.drive().over), 'the card\'s button lines up the next drive');
  await page.click('.logo');
  ok(await page.evaluate(() => !window.FAW_DRIVE.active()) && !(await page.isVisible('#drvCard')), 'Home leaves the drill');
  /* Home leads with Go For It (the owner, 2026-11-16): its card starts or resumes a run */
  await page.click('.logo');
  const hg = await page.evaluate(() => ({ first: document.querySelector('#vHome .modes .mode').id, t: document.getElementById('hGoT').textContent }));
  await page.click('#hGo');
  ok(hg.first === 'hGo' && /^(Go For It|Resume run)$/.test(hg.t) && await page.isVisible('#vCall') && await page.evaluate(() => window.FAW_GO.active()), "Home's first card is Go For It, and it opens the run: " + hg.t);
  await page.click('#cBack');
  /* today's run (Phase 2): the day's seeds, posted once, the board on the card */
  await page.click('#goDaily');
  const td = await page.evaluate(() => { const G = window.FAW_GO, d = window.FAW_DAILY.day(); return { daily: G.run().daily === d, seed: window.FAW_CALLS.seed() === G.core.dailySeed(d, 0) }; });
  ok(td.daily && td.seed, "Today's run: the day's first seed is the look on the field");
  for (let i = 0; i < 60; i++) {
    await page.click('#cCards .ccard:nth-child(2)'); await page.click('#cSnap');
    await page.waitForTimeout(300); if (await page.isVisible('#bSkip')) await page.click('#bSkip');
    await page.waitForSelector('#rCard:not([hidden])', { timeout: 20000 });
    if (await page.isVisible('#rGoAgain')) break;
    const k = await page.evaluate(() => { const G = window.FAW_GO, r = G.run(); return r.seed === G.core.dailySeed(r.daily, r.log.length); });
    if (!k) { ok(false, "every snap of today's run is the day's seed for its number"); break; }
    if (i === 0) {
      /* QA, 2026-12-21: closing the card showed the last down and its look; a practice run wiped today's */
      await page.click('#bClose3d');
      const cx = await page.evaluate(() => { const r = window.FAW_GO.run(); return { seed: window.FAW_CALLS.seed() === r.seed, sit: document.getElementById('cSit').textContent, want: window.FAW_APP.sitText().down }; });
      ok(cx.seed && cx.sit.indexOf(cx.want) === 0, 'closing the card goes back to Call it on the next down and its look: ' + cx.sit);
      await page.click('.logo'); await page.click('#hGo'); await page.click('#cBack');
      await page.click('#goDaily');
      const rs = await page.evaluate(() => { const r = window.FAW_GO.run(); return { daily: !!r.daily, n: r.log.length }; });
      ok(rs.daily && rs.n === 1, "a practice run never wipes today's run: it resumes at its second snap");
      continue;
    }
    await page.click('#rGoOn');
  }
  await page.waitForFunction(() => window.FAW_GO.posted() && !window.FAW_GO.posted().pending, null, { timeout: 5000 });
  const tp = await page.evaluate(() => ({ posts: window.__goPosts, board: document.getElementById('rGoBoard').textContent, again: localStorage.getItem('faw_go_day_' + window.FAW_DAILY.day()) }));
  const p0 = tp.posts[0] && tp.posts[0].p;
  ok(tp.posts.length === 1 && p0.snaps === p0.log.length && p0.converted < p0.snaps && p0.tds <= p0.converted && /number 2 of 7/.test(tp.board) && /reid/.test(tp.board) && !!tp.again,
    "the day's run is posted once, as the server wants it, and the board is on the card: " + tp.board.slice(0, 60));
  await page.click('#bClose3d').catch(() => {}); await page.evaluate(() => { document.getElementById('watch').hidden = true; });
  await page.click('.tabs .tab[data-view="play"]');
  ok(/Today's run is in/.test(await page.textContent('#goDaily')) && /number 2 on the board/.test(await page.textContent('#goDailySub')), 'Play says today\'s run is in, with the rank');
  const rec = await page.evaluate(() => ({ shown: !document.getElementById('pRecord').hidden, line: document.getElementById('prLine').textContent, n: document.querySelectorAll('#prMoments .moment').length, p: window.FAW_PROFILE.get() }));
  ok(rec.shown && /^\d+ of \d+ converted \(\d+%\)/.test(rec.line) && rec.n === 8 && rec.p.snaps >= 3, 'your record is on Play after the snaps: ' + rec.line);

  /* ---------- the Studio ---------- */
  await tab('studio');
  ok(await page.isVisible('#vStudio'), 'the Studio');
  await page.click('[data-lib="concepts"]');
  await page.click('[data-concept="Mesh"]');
  let p = await play();
  ok(p.routes.length >= 4 && p.targets.length >= 2, 'a concept puts a whole play on the formation: ' + p.routes.length + ' routes, reads ' + p.targets.join(' '));
  ok(/Drag/.test(await page.inputValue('#sName')), 'and names it from the terminology: ' + await page.inputValue('#sName'));
  /* a space can be typed at the end of the name (the owner, 2026-11-01) */
  await page.fill('#sName', ''); await page.click('#sName'); await page.keyboard.type('Big Ben Right');
  ok((await page.inputValue('#sName')) === 'Big Ben Right' && await page.evaluate(() => window.FAW_APP.draft.name) === 'Big Ben Right', 'the play name takes spaces as it is typed');
  await page.keyboard.type(' '); ok((await page.inputValue('#sName')) === 'Big Ben Right ', 'a space at the end stays while typing');
  await page.click('.tool[data-tool="route"]'); ok((await page.inputValue('#sName')) === 'Big Ben Right', 'and is tidied when you leave the box');
  await page.selectOption('.prow[data-who="WR2"] select', 'post');
  p = await play();
  let z = p.routes.find(r => r.who === 'WR2');
  ok(z && z.type === 'post' && z.depth === 10, 'the route list gives the Z a post at 10');
  await page.click('.prow[data-who="WR2"] .depth button[aria-label="Deeper"]');
  z = (await play()).routes.find(r => r.who === 'WR2');
  ok(z.depth === 11, 'and the depth steps to 11');
  await shot('2-studio');
  /* Move, and only Move, moves a player */
  await page.click('[data-concept="Four Verts"]');
  await page.click('.tool[data-tool="route"]');
  const zs = await yd([13.5, -0.9]); let z2 = await yd([11, 6]);
  await page.mouse.move(zs[0], zs[1]); await page.mouse.down(); await page.waitForTimeout(420);
  await page.mouse.move(z2[0], z2[1], { steps: 6 }); await page.mouse.up();
  p = await play();
  ok(!p.moved.WR2, 'a slow drag with Route never moves the Z');
  await page.click('.tool[data-tool="move"]');
  await dragYd([13.5, -0.9], [11, -1.5]);
  p = await play();
  ok(p.moved.WR2 && Math.abs(p.moved.WR2[0] - 11) < 0.7, 'Move lines the Z up at ' + (p.moved.WR2 || []).map(v => v.toFixed(1)).join(','));
  await page.click('.tool[data-tool="block"]');
  const te = await yd([-6.2, -1.4]); z2 = await yd([-5, -2.4]);
  await page.mouse.move(te[0], te[1]); await page.mouse.down(); await page.waitForTimeout(420);
  await page.mouse.move(z2[0], z2[1], { steps: 6 }); await page.mouse.up();
  p = await play();
  ok(!p.moved.TE && p.blocks.some(b => b.who === 'TE'), 'a long press with Block draws the block and never moves the Y');
  /* Run: a drag from the back gives him the ball and the path, no QB tap first
     (the owner, 2026-11-01: "i ran a run play and the play didn't take place") */
  await page.click('[data-concept="Four Verts"]');
  await page.click('.tool[data-tool="handoff"]');
  const rbAt = (await play()).formation, rbO = await page.evaluate(() => { const p = window.FAW_STUDIO.play(); return window.FAW_FORMATIONS.place(p.formation, p.moved).RB; });
  await dragYd(rbO, [rbO[0] + 1.5, rbO[1] + 2.5], [rbO[0] + 2.5, 0.5], [rbO[0] + 2.5, 7]);
  p = await play();
  ok(p.handoff && p.handoff.to === 'RB' && p.handoff.path.length >= 2 && !p.targets.length && !p.routes.some(r => r.who === 'RB'),
    'a drag from the back with Run makes it a run on the path drawn (' + rbAt + ')');
  const ran = await page.evaluate(() => { const A = window.FAW_APP, E = window.FAW_ENGINE; const r = E.run(A.SC, A.draft.play, 11); return { run: r.isRun, ev: r.events.map(e => e.kind) }; });
  ok(ran.run && (ran.ev.includes('handoff') || ran.ev.includes('pitch')), 'and it snaps as a run: ' + ran.ev.join(' '));
  /* Read: the 1st, 2nd and 3rd read, in the order tapped */
  await page.click('[data-concept="Four Verts"]');
  await page.click('.tool[data-tool="read"]');
  await page.evaluate(() => { window.FAW_APP.draft.play.targets = []; });
  const spots = await page.evaluate(() => { const q = window.FAW_STUDIO.play(), O = window.FAW_FORMATIONS.place(q.formation, q.moved); return { X: O.WR1, Z: O.WR2, H: O.SLOT }; });
  await tapYd(spots.Z); await tapYd(spots.H); await tapYd(spots.X);
  p = await play();
  ok(p.targets.join(',') === 'WR2,SLOT,WR1', 'Read sets the 1st, 2nd and 3rd read in the order tapped: ' + p.targets.join(','));
  await tapYd(spots.H);
  p = await play();
  ok(p.targets.join(',') === 'WR2,WR1', 'tapping a read takes it away, and the rest move up');
  await page.click('.prow[data-who="SLOT"] .readc button:nth-child(1)');
  p = await play();
  ok(p.targets[0] === 'SLOT', 'the Players panel sets the H as the 1st read');
  /* motion, play action, the defense, flip */
  await page.click('label:has(#sMotion)');
  p = await play();
  ok(p.motion && p.motion.pts.length > 0, 'Motion puts a man in motion: the ' + (p.motion && p.motion.who));
  await page.click('label:has(#sPA)');
  ok((await play()).playAction === true, 'Play Action is on');
  await page.click('#sView button[data-v="both"]');
  ok(await page.isVisible('#sCall'), 'the defense view offers the call to draw');
  await shot('3-studio-defense');
  const before = await play(), nameBefore = await page.inputValue('#sName');
  await page.click('#sFlip');
  const after = await play(), nameAfter = await page.inputValue('#sName');
  ok(after.routes.length === before.routes.length && Math.sign(after.moved.WR1[0]) === -Math.sign(before.moved.WR1 ? before.moved.WR1[0] : -13.5), 'Flip mirrors the play');
  ok(/Left/.test(nameBefore) !== /Left/.test(nameAfter) || nameBefore === nameAfter, 'and the name follows the side: ' + nameAfter);
  await page.click('#sFlip');

  /* ---------- Test vs Defense ---------- */
  await page.click('#sTest');
  ok(await page.isVisible('#vTest'), 'Test vs Defense from the Studio');
  await page.selectOption('#tN', '40');
  await page.click('#tRun');
  await page.waitForSelector('.testt', { timeout: 60000 });
  ok(await page.$$eval('.testt tr', r => r.length) === 9, 'a row for each of the seven defenses, and every defense');
  await shot('4-test');

  /* ---------- signed out ---------- */
  await tab('books');
  ok(await page.isVisible('#bSignin') && !(await page.isVisible('#bMain')), 'signed out, Playbooks asks you to sign in');
  await tab('studio');
  await page.click('#sSave');
  ok(await page.isVisible('#saveDlg') && /Sign in/.test(await page.textContent('#saveOut')), 'signed out, Save Play asks you to sign in');
  await page.click('#bSaveCancel');

  /* ---------- signed in ---------- */
  await page.evaluate(() => { window.RTG_AUTH.state = () => ({ ready: true, resolved: true, signedIn: true, userId: 'check-user', name: 'Coach' }); window.RTG_AUTH.token = () => 'check'; });
  await page.click('#sSave');
  await page.waitForSelector('#bSaveOk:not([hidden])');
  ok(await page.$('#saveOut .savecard canvas') !== null, 'the save box shows the play');
  await page.click('#bSaveOk');
  await page.waitForTimeout(300);
  let bs = await books();
  ok(bs.length === 1 && bs[0].plays.length === 1 && bs[0].plays[0].num != null, 'saved to a new playbook, with its own play number');
  ok((await page.textContent('#sSave')) === 'Saved', 'the Studio now edits the playbook play');
  await page.click('[data-side="card"]');
  ok(await page.$$eval('#sCard .cardback li', l => l.length) >= 5, 'the card back has a line for each player');
  await page.click('#sCard .chips button:nth-child(5)');
  await page.waitForTimeout(900);
  bs = await books();
  ok((bs[0].plays[0].situations || []).indexOf('short') >= 0, 'a situation tag saves with the play');

  await tab('books');
  ok(await page.isVisible('#bMain') && await page.$$eval('#bCards .pcard', c => c.length) === 1, 'the library shows the play as a card');
  await page.click('#bCards .pcard .more');
  await page.click('#bCards .menu button:has-text("Copy, flipped")');
  bs = await books();
  ok(bs[0].plays.length === 2 && bs[0].plays[1].num !== bs[0].plays[0].num, 'a flipped copy, with a new number');
  await page.fill('#bSearch', 'zzz');
  ok(await page.$$eval('#bCards .pcard', c => c.length) === 0, 'search filters the cards');
  await page.fill('#bSearch', '');
  await shot('5-library');

  /* terminology renames plays never named by hand */
  await page.click('#bTabs button[data-bt="terms"]');
  ok(await page.isVisible('#bTerms .example'), 'the terminology tab');
  await page.evaluate(() => { const t = window.FAW_APP.terms(); t.formations.gun3x1 = 'Rex'; window.FAW_APP.store.setTerms(t); });
  ok(/^Rex/.test(await page.evaluate(() => window.FAW_APP.nameFor({ formation: 'gun3x1', moved: {}, routes: [], blocks: [], handoff: null, targets: [] }))), 'a formation word names the play');
  await page.evaluate(() => { const t = window.FAW_APP.terms(); delete t.formations.gun3x1; window.FAW_APP.store.setTerms(t); });

  /* ---------- Learn ---------- */
  await tab('learn');
  await page.selectOption('#lBook', 'concepts');
  /* QA, 2026-12-10: Learn read a route's first point, so the Y's seam in Four Verts was "a go route" that
     broke "at 4 yards". A route from the library is its own type, a vertical one said to its depth */
  await page.click('#lTree button[data-key="c:Four Verts"]');
  await page.selectOption('#lWho', 'TE');
  const lj = (await page.textContent('#lQuiz')).replace(/\s+/g, ' ');
  ok(/Run a seam route/.test(lj) && /Take it to 18 yards\./.test(lj) && !/Break at/.test(lj), 'Learn: the Y in Four Verts runs a seam, to 18 yards');
  await page.click('#lTree button[data-key="c:Snag"]');
  await page.selectOption('#lWho', 'TE');
  ok(/Snag/.test(await page.textContent('#lTitle')) && await page.isVisible('#lQuiz .q h4'), 'Learn: the play and your job');
  await page.click('#lQuiz .btn.gold');
  ok(/Question 1 of/.test(await page.textContent('#lQuiz')), 'Practice asks the questions');
  const ans = await page.evaluate(() => { const q = window.FAW_LEARN.questions(window.FAW_ROUTES.apply(window.FAW_APP.emptyPlay('gun3x1'), 'Snag'), 'TE', []); return q[0].answer; });
  await page.click('#lQuiz .opt:has-text("' + ans + '")');
  ok(/Correct/.test(await page.textContent('#lQuiz .fb')), 'the right answer is marked correct');
  await page.click('#lAnim');
  await page.waitForTimeout(300);
  await shot('6-learn');

  /* ---------- Print ---------- */
  await tab('print');
  await page.waitForSelector('#pPresets button');
  for (const name of await page.$$eval('#pPresets button', b => b.map(x => x.textContent))) {
    await page.click('#pPresets button:has-text("' + name + '")');
    await page.waitForFunction(() => document.querySelectorAll('#pPreview img').length > 0 || /could not/.test(document.getElementById('pPreview').textContent), null, { timeout: 8000 });
    const pv = await page.textContent('#pPreview');
    ok(!/could not/.test(pv) && await page.$$eval('#pPreview img', i => i.length) > 0, 'Print: ' + name + ' previews');
  }
  await shot('7-print');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#pFile')]);
  const txt = fs.readFileSync(await dl.path(), 'utf8');
  ok(/4th-and-what-playbook/.test(txt), 'the playbook downloads as a file');
  await tab('books');
  await page.setInputFiles('#importFile', { name: 'book.json', mimeType: 'application/json', buffer: Buffer.from(txt) });
  await page.waitForTimeout(400);
  bs = await books();
  ok(bs.length === 2, 'and imports back as a second copy');
  /* your playbook as cards (Phase 3): the Yours card opens your plays; a snap counts in its stats */
  await page.click('.tabs .tab[data-view="play"]'); await page.click('#pGo');
  ok(/Your playbook/.test(await page.textContent('#cCards .ccard.own')), 'signed in with plays, the Yours card is your playbook');
  await page.click('#cCards .ccard.own');
  const nMine = await page.$$eval('#cMineList .cmine', b => b.length);
  ok(await page.isVisible('#cMine') && nMine >= 2, 'it opens your plays: ' + nMine);
  const statsBefore = await page.evaluate(() => JSON.stringify(window.FAW_APP.choices().filter(c => c.entry)[0].entry.stats || {}));
  await page.click('#cMineList .cmine:first-child');
  ok(!(await page.isVisible('#cMine')) && (await page.getAttribute('#cCards .ccard.own', 'aria-pressed')) === 'true' && !(await page.isDisabled('#cSnap')), 'a play from it is the pick');
  const q0 = await page.evaluate(() => (window.__q || []).length);
  await page.click('#cSnap'); await page.waitForTimeout(300); if (await page.isVisible('#bSkip')) await page.click('#bSkip');
  await page.waitForSelector('#rCard:not([hidden])', { timeout: 20000 });
  const statsAfter = await page.evaluate(() => JSON.stringify(window.FAW_APP.choices().filter(c => c.entry)[0].entry.stats || {}));
  ok(statsAfter !== statsBefore, 'the snap counts in that play\'s stats');
  /* a snap's stats are not an edit (2026-11-16): nothing goes to the cloud on the snap,
     and a flush (a minute on, the page hidden, a run's end) sends the one book row, never the index */
  const qs = await page.evaluate((n) => { const at = window.__q.slice(n); window.FAW_APP.store.flush(); return { snap: at, flush: window.__q.slice(n + at.length) }; }, q0);
  const snapped = await page.evaluate(() => 'b-' + window.FAW_APP.choices().filter(c => c.entry)[0].book.id);
  ok(qs.snap.length === 0 && qs.flush.length >= 1 && qs.flush.every(sl => /^b-/.test(sl)) && new Set(qs.flush).size === qs.flush.length && qs.flush.includes(snapped),
    'a snap writes nothing at once; its flush is one row per book that changed, never the index: ' + JSON.stringify(qs));
  await page.evaluate(() => { document.getElementById('watch').hidden = true; document.getElementById('rCard').hidden = true; });

  /* the launch events (events.js, functions/_faw/events.js): what the page sends survives the collector untouched */
  const sent = await page.evaluate(() => { window.FAW_EVENTS.flush(); return window.__fawSent; });
  const evs = sent.flatMap(b => b.ev), names = new Set(evs.map(e => e.n));
  const kept = sent.map(b => cleanBatch(b));
  ok(sent.length > 0 && kept.every(k => k) && kept.reduce((a, k) => a + k.rows.length, 0) === evs.length && kept.every((k, i) => k.rows.every((r, j) => JSON.stringify(r.props) === JSON.stringify(sent[i].ev[j].p))),
    'every launch event the page sends is one the collector keeps, props and all: ' + [...names].join(', '));
  ok(['drive_start', 'drive_end'].every(n => names.has(n)) && evs.some(e => e.n === 'snap' && e.p.mode === 'drive'), 'the drill\'s drives and snaps are counted');
  ok(['open', 'snap', 'run_start', 'run_end', 'coach_open'].every(n => names.has(n)) && evs.some(e => e.n === 'snap' && ['run', 'quick', 'shot'].includes(e.p.card)), 'opens, snaps (with the card), runs and the coach are all counted');
  ok(errs.length === 0, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}

/* The real shared cloud saves (no stand-in): signed in through the arcade's
   RTG_AUTH, assets/cloudsave.js has the token, so a playbook can reach the account. */
{
  console.log('\ncloud saves');
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.route(/cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com/, r => r.abort());
  await page.goto(BASE + '/4th-and-what/');
  await page.waitForFunction(() => !!window.RTG_SAVE && !!window.RTG_AUTH);
  ok(await page.evaluate(() => window.RTG_SAVE.signedIn() === false), 'signed out, the cloud saves have no token');
  ok(await page.evaluate(() => { window.RTG_AUTH.token = () => 'arcade-token'; return window.RTG_SAVE.signedIn(); }), 'signed in through RTG_AUTH, the cloud saves have the token');
  await ctx.close();
}

/* HEAD TO HEAD (the owner, 2026-12-10: "build it as shown"): a shootout from the 10
   between two phones, by link. One context calls a defense and sends it; a second
   context (the friend's phone) opens it, never sees the call before the snap, tests
   it, picks a card and snaps; the reply comes back, roles flip, round by round to a
   winner. Both phones replay the same board from the links alone. */
{
  console.log('\nhead to head');
  const phone = async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await ctx.addInitScript(() => { window.__fawEvents = true; });
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', e => errs.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_BLOCKED|net::/.test(m.text())) errs.push(m.text()); });
    await page.route(/cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com/, r => r.abort());
    return { ctx, page, errs };
  };
  const A = await phone(), B = await phone(), sentH = [];
  /* the events a page queued, kept before it navigates away */
  const grab = async x => { sentH.push(...await x.page.evaluate(() => { if (!window.FAW_EVENTS) return []; window.FAW_EVENTS.flush(); const s = window.__fawSent || []; window.__fawSent = []; return s; })); };
  const go = async (x, url) => { if (x.page.url().startsWith('http')) await grab(x); await x.page.goto(url); };
  const st = p => p.evaluate(() => { const c = document.getElementById('h2Card'); return { stage: window.FAW_H2HV.stage(), drawing: window.FAW_H2HV.drawing(), card: !!c && !c.hidden, watch: !document.getElementById('watch').hidden, over: !!(window.FAW_H2HV.state() || {}).over }; });
  const untilCard = async p => { for (let i = 0; i < 300; i++) { if ((await st(p)).card) return true; if (await p.isVisible('#bSkip')) await p.click('#bSkip').catch(() => {}); await p.waitForTimeout(100); } return false; };
  await go(A, BASE + '/4th-and-what/');
  await A.page.waitForFunction(() => !!window.FAW_H2HV && !!window.FAW_STUDIO);
  ok(await A.page.isVisible('#hH2h'), 'Home has the Head to Head card');
  await A.page.click('#hH2h');
  await A.page.click('#h2Start');
  ok(await A.page.isVisible('#h2Name'), 'a name is asked once, before the first shootout');
  await A.page.fill('#h2Name', 'Sam'); await A.page.click('#h2NameGo');
  ok(await A.page.isVisible('#h2Send') && (await A.page.$$('.h2call')).length === 8 && await A.page.isDisabled('#h2Send'), 'the call: seven calls and Surprise me, Send waits for a pick');
  await A.page.click('.h2call[data-call="cover1"]'); await A.page.click('.h2look[data-shell="disguise"]');
  await A.page.click('#h2Send');
  const first = await A.page.evaluate(() => window.FAW_H2HV.link());
  ok(/\?h2h=[A-Za-z0-9_-]+$/.test(first) && first.length < 120 && !/cover/i.test(first), 'Send makes a short link with the call masked: ' + first.split('?')[1]);
  ok(await A.page.evaluate(async (l) => (await navigator.clipboard.readText()).indexOf(l) >= 0, first), 'without a share sheet the link is copied');
  /* the friend's phone */
  await go(B, first);
  await B.page.waitForSelector('#h2Name');
  await B.page.fill('#h2Name', 'Kai'); await B.page.click('#h2NameGo');
  await B.page.waitForFunction(() => window.FAW_H2HV.drawing());
  const leak = await B.page.evaluate(() => {
    const c = window.FAW_H2HV.state().next.against, t = window.FAW_H2H.callText(c.call);
    const mine = ['vH2h', 'h2Draw', 'h2DrawBug', 'watch'].map(id => document.getElementById(id)).map(e => e ? e.innerHTML : '').join(' ');
    return { call: c.call, text: document.body.innerText.indexOf(t) >= 0, dom: mine.indexOf(c.call) >= 0 || mine.indexOf(t) >= 0, url: location.search, read: document.getElementById('h2dRead').textContent, sc: window.FAW_APP.SC.ballOn + '/' + window.FAW_APP.SC.distance };
  });
  ok(leak.call === 'cover1' && !leak.text && !leak.dom && leak.url === '' && /deep · \d+ in the box/i.test(leak.read) && leak.sc === '10/10',
    'the friend draws from the 10 against the look, never the call (not in the text, not in the DOM, not in the url): ' + leak.read);
  if (await B.page.isHidden('#h2Hand')) await B.page.click('#h2Cards');
  await B.page.click('#h2Hand .h2deal >> nth=2');
  await B.page.click('#h2Test');
  await B.page.waitForSelector('#h2TestOut .h2bar');
  ok((await B.page.$$('#h2TestOut .h2bar')).length === 7, 'Test it first tests every call, never the hidden one alone');
  await B.page.click('#h2Snap');
  ok(await untilCard(B.page), 'the snap plays, then the card');
  const bc = await B.page.evaluate(() => ({ reveal: document.querySelector('#h2Card .h2reveal').textContent, rows: document.querySelectorAll('#h2Card .h2board .c').length }));
  ok(/Sam's call/.test(bc.reveal) && /Cover 1 · man, 4 rush · disguised/i.test(bc.reveal) && bc.rows === 2, 'after the snap the call is shown: ' + bc.reveal);
  /* then the rest of the shootout, turn by turn, until someone wins */
  const calls = ['cover2b', 'cover0', 'cover3', 'cover1b', 'cover2', 'cover3b', 'cover1'];
  let ci = 0, di = 0;
  async function turn(p) {
    for (let step = 0; step < 14; step++) {
      await p.waitForTimeout(150);
      let x = await st(p);
      if (x.watch && !x.card) { await untilCard(p); x = await st(p); }
      if (x.card) {
        if (x.over) return null;
        await p.click('#h2Card #h2Next'); await p.waitForTimeout(150);
        if ((await st(p)).stage === 'wait') return p.evaluate(() => window.FAW_H2HV.link());
        continue;
      }
      if (x.drawing) { if (await p.isHidden('#h2Hand')) await p.click('#h2Cards'); await p.click('#h2Hand .h2deal >> nth=' + (di++ % 3)); await p.click('#h2Snap'); continue; }
      if (x.stage === 'pick') { await p.click('.h2call[data-call="' + calls[ci++ % 7] + '"]'); await p.click('#h2Send'); return p.evaluate(() => window.FAW_H2HV.link()); }
      if (x.stage === 'wait') return p.evaluate(() => window.FAW_H2HV.link());
      if (x.stage === 'card' && x.over) return null;
    }
    return 'stuck';
  }
  let link = await turn(B.page), who = A, turns = 0;
  const sizes = [];
  while (link && link !== 'stuck' && turns < 40) { sizes.push(link.length); await go(who, link); await who.page.waitForTimeout(200); link = await turn(who.page); who = who === A ? B : A; turns++; }
  ok(link === null, 'the shootout runs to a winner over ' + turns + ' more links (' + sizes.join(', ') + ' chars)');
  /* the last mover sends the final; the other phone opens it and lands on the winner card */
  const last = who === A ? B : A;
  const fin = await last.page.evaluate(() => window.FAW_H2HV.link());
  await go(who, fin); await untilCard(who.page);
  const ends = await Promise.all([A, B].map(x => x.page.evaluate(() => { const s = window.FAW_H2HV.state(), m = window.FAW_H2HV.current();
    return { me: m.me, winner: s.winner, out: JSON.stringify(s.rounds.map(r => r.out)), rematch: !!document.querySelector('#h2Card #h2Rematch'), films: !!document.querySelector('#h2Card #h2Watch'), share: !!document.querySelector('#h2Card #h2ShareCard') }; })));
  ok(ends[0].winner && ends[0].winner === ends[1].winner && ends[0].out === ends[1].out && ends[0].me === 'A' && ends[1].me === 'B',
    'both phones replay the same board and the same winner: ' + ends[0].winner + ' ' + ends[0].out);
  ok(ends.every(e => e.rematch && e.films && e.share), 'the winner card: Rematch, Watch both films, Share the card');
  /* a link edited to claim the other result changes nothing: the board is the engine's */
  const lied = await who.page.evaluate(() => { const H = window.FAW_H2H, m = H.decode(window.FAW_H2HV.link()); m.claims = m.claims.map(c => !c); return JSON.stringify(H.replay(H.decode(H.encode(m))).rounds.map(r => r.out)); });
  ok(lied === ends[0].out, 'a link that lies about a result is replayed to the truth');
  /* a reload resumes: the shootout is kept on the device */
  await go(who, BASE + '/4th-and-what/#h2h'); await who.page.waitForTimeout(300);
  ok(await who.page.evaluate(() => !!window.FAW_H2HV.current() && window.FAW_H2HV.state().over), 'a reload keeps the shootout on the device');
  await grab(A); await grab(B);
  const evH = sentH.flatMap(b => b.ev), keptH = sentH.map(b => cleanBatch(b));
  ok(evH.some(e => e.n === 'hth_send') && evH.some(e => e.n === 'hth_open') && keptH.every((k, i) => k && k.rows.length === sentH[i].ev.length && k.rows.every((r, j) => JSON.stringify(r.props) === JSON.stringify(sentH[i].ev[j].p))),
    'the sends and the opens are counted, and the collector keeps them whole');
  ok(A.errs.length === 0 && B.errs.length === 0, 'no console errors on either phone' + (A.errs.concat(B.errs).length ? ': ' + A.errs.concat(B.errs).join(' | ') : ''));
  await A.ctx.close(); await B.ctx.close();
}

await run('phone', { width: 390, height: 844 }, 3);
await run('desktop', { width: 1440, height: 900 }, 1);
await browser.close();
server.close();
console.log(fails ? '\n' + fails + ' failed' : '\nall good');
process.exit(fails ? 1 : 0);
