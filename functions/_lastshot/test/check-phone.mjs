#!/usr/bin/env node
/* Last Shot on a short phone, on its side, and under the phone's Back button
 * (the night QA round, 2026-12-10). In Chromium at 360x640 and 390x844:
 *
 *   loading      home's buttons are off and Play says Loading till the modules ran
 *   the court    at least 250 px tall at 360x640 in every mode (free play, the
 *                Daily, a level with and without a scout, a playbook play, a
 *                challenge), every control 44 px, the hint off the court
 *   the options  the line fits its button on both phones, and still opens the list
 *   the hint     Run It off says why ("Pick a shooter.")
 *   a run        the cutaway banner has no clock on it, the clock is not left
 *                red on the clipboard, a heave's readout is the number rolled
 *   the cards    an overtime win is not a circled tie, the star is "a good
 *                look", a good look in a loss gets no cross, the last level
 *                says You cleared the Ladder, the filed Daily card's buttons
 *                are in reach, a Beat my play line reads Won or Lost
 *   storage      blocked, the Ladder says so and keeps the stars for the visit
 *   sheets       a tap beside one closes it
 *   Back         one step back from every screen, out only from home
 *   on its side  a phone in landscape gets Turn your phone upright
 *
 *   node functions/_lastshot/test/check-phone.mjs   (SHOTS=dir for screenshots) */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import './setup-playbook.mjs';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); }
catch (_) { for (const p of ['/opt/node22/lib/node_modules/playwright', '/root/node-tools/node_modules/playwright']) { try { ({ chromium } = require(p)); break; } catch (e) {} } }
if (!chromium) { console.error('playwright is not installed'); process.exit(2); }
const EXE = process.env.CHROMIUM || ['/opt/pw-browsers/chromium'].find(f => fs.existsSync(f)) || undefined;
import { startDev } from '../build/dev-server.mjs';
import { SCENARIO as SC } from '../scenario.js';
import { LEVELS, levelScenario, LOOK } from '../levels.js';
import { encode } from '../challenge.js';
import { starterPlay, STARTERS } from '../starters.js';
import { optionsOf } from '../reads.js';
import { CANT_SAVE } from '../ladder-ui.js';

/* each phone gets a fresh server (its own Daily: the first phone files today's shot) */
let PORT = 8799, BASE = 'http://localhost:' + PORT;
const OUT = process.env.SHOTS || null;
const servers = [(await startDev(PORT)).server];
async function freshServer() { PORT++; BASE = 'http://localhost:' + PORT; servers.push((await startDev(PORT)).server); }
const browser = await chromium.launch(EXE ? { executablePath: EXE } : {});
let fails = 0;
const ok = (c, m) => { console.log((c ? ' ok   ' : ' FAIL ') + m); if (!c) fails++; };
const P = (x, y) => ({ x, y });
const MIN_COURT = 250;

/* a level's own play, as test/levels.test.mjs draws them: a screen for O2 to a spot, the pass, the shot.
   2-1 is down 2: its spot is a two, so a make ties it and some runs go to overtime */
function refPlay(id, screener, [tx, ty], g) {
  const sc = levelScenario(LEVELS.find(l => l.id === id)), a = sc.spots.O2;
  const scr = P((a.x + tx) / 2 + 0.5, (a.y + ty) / 2);
  return { spots: sc.spots, goAt: g, steps: [{ kind: 'screen', who: screener, pts: [scr] }, { kind: 'move', who: 'O2', pts: [P(scr.x - 1, scr.y - 1), P(tx, ty)] },
    { kind: 'pass', from: 'O1', to: 'O2' }, { kind: 'shoot', who: 'O2' }] };
}
const REF = { '1-1': refPlay('1-1', 'O4', [35, 27], 5.4), '2-1': refPlay('2-1', 'O4', [32, 19], 5.4), '4-5': { spots: levelScenario(LEVELS.find(l => l.id === '4-5')).spots, goAt: 5.4, steps: [{ kind: 'move', who: 'O2', pts: [P(7, 23)] }, { kind: 'pass', from: 'O1', to: 'O2' }, { kind: 'shoot', who: 'O2' }] },
  '4-6': refPlay('4-6', 'O4', [35, 27], 5.4) };
/* the starter with the most scoring options, for the options line */
const MOST = STARTERS.map(s => ({ id: s.id, n: optionsOf(SC, s.play).length })).sort((a, b) => b.n - a.n)[0];
const BEAT = encode({ clock: 20, down: 2, set: 'box', scheme: 'over', seed: 77, play: starterPlay('pin-down') });

const AUTH = 'window.RTG_AUTH={API_VERSION:1,boot:function(){return true},state:function(){return{ready:true,resolved:true,signedIn:true,userId:"check-user"}},onChange:function(f){f(this.state());return function(){}},token:function(){return "tok-dev"}};';
async function open(viewport, { blockStorage = false, slow = 0 } = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  /* the cloud in memory (assets/cloudsave.js steps aside when RTG_SAVE is already there) */
  await ctx.addInitScript(() => {
    const mem = {};
    window.RTG_SAVE = { API_VERSION: 1, idle: () => true, signedIn: () => true,
      all: g => Promise.resolve(Object.keys(mem).filter(k => k.startsWith(g + '/')).map(k => ({ slot: k.split('/')[1], progress: mem[k].progress, payload: JSON.parse(JSON.stringify(mem[k].payload)) }))),
      queue: (g, sl, fn) => { const m = fn(); const k = g + '/' + sl; if (!m) return Promise.resolve(null); mem[k] = { progress: m.progress, payload: JSON.parse(JSON.stringify(m.payload)) }; return Promise.resolve({ ok: true }); },
      drop: (g, sl) => { delete mem[g + '/' + sl]; return Promise.resolve(null); } };
  });
  /* a browser that refuses storage: reading window.localStorage throws, as Chrome does with site data blocked */
  if (blockStorage) await ctx.addInitScript(() => { Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('denied', 'SecurityError'); } }); });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_BLOCKED|net::|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await page.route(/cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com/, r => r.abort());
  await page.route('**/arcade/auth.js*', r => r.fulfill({ contentType: 'text/javascript', body: AUTH }));
  if (slow) await page.route('**/last-shot/m/client.js*', async r => { await new Promise(res => setTimeout(res, slow)); r.continue(); });
  return { ctx, page, errs };
}
const ready = page => page.waitForFunction(() => window.__lastShot && window.__lastShot.view && !document.querySelector('.app').classList.contains('loading'));
const L = (page, fn, arg) => page.evaluate(fn, arg);
const box = async (page, sel) => page.locator(sel).boundingBox();
const settle = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
/* the first seed (from 1) whose run on the clipboard's play ends the way pick wants */
const seedFor = (page, src) => page.evaluate(src => { const pick = new Function('r', 'return ' + src); for (let s = 1; s < 3000; s++) { if (pick(window.__lastShot.simulate(s))) return s; } return null; }, src);
async function runTo(page, seed) {
  await L(page, s => { window.__lastShot.run(s); }, seed);
  await page.waitForSelector('#sheet.on', { timeout: 60000 });
}
async function cardWhole(page) { if (await page.isVisible('#bMore') && (await page.getAttribute('#bMore', 'aria-expanded')) !== 'true') await page.click('#bMore'); }
const small = page => page.evaluate(() => [...document.querySelectorAll('#vGame button, #vGame summary, #vGame input, #vGame select, .top a')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (!e.checkVisibility || e.checkVisibility({ checkVisibilityCSS: true, contentVisibilityAuto: true })); })
  .map(e => { const r = e.getBoundingClientRect(); return { id: e.id || e.className || e.tagName, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 }; }).filter(x => x.w < 43.9 || x.h < 43.9));

/* ---------- one phone ---------- */
async function phone(name, viewport) {
  console.log('\n' + name + ' (' + viewport.width + 'x' + viewport.height + ')');
  const short = viewport.height <= 700;
  const shot = async (page, f) => { if (OUT) await page.screenshot({ path: path.join(OUT, name + '-' + f + '.png') }); };

  /* LOADING: client.js held back, so the page is up before its modules are */
  {
    const { ctx, page, errs } = await open(viewport, { slow: 1500 });
    await page.goto(BASE + '/last-shot', { waitUntil: 'commit' });
    await page.waitForSelector('#hPlay');
    const early = await L(page, () => ({ off: [...document.querySelectorAll('#vHome button')].every(b => b.disabled), n: document.querySelectorAll('#vHome button').length,
      label: document.getElementById('hLoading').textContent, shown: getComputedStyle(document.getElementById('hLoading')).display !== 'none', game: !!window.__lastShot }));
    ok(!early.game && early.off && early.n === 5 && early.shown && early.label === 'Loading', 'before the modules run, home\'s five buttons are off and Play says Loading: ' + JSON.stringify(early));
    await shot(page, '13-home-loading');
    await ready(page);
    const late = await L(page, () => ({ on: [...document.querySelectorAll('#vHome button')].every(b => !b.disabled), shown: getComputedStyle(document.getElementById('hLoading')).display !== 'none' }));
    ok(late.on && !late.shown, 'once they have, every button is on and Loading is gone');
    await page.click('#hPlay');
    ok(await page.isVisible('#board'), 'and Play opens the clipboard');
    ok(!errs.length, 'no console errors while loading' + (errs.length ? ': ' + errs.join(' | ') : ''));
    await ctx.close();
  }

  const { ctx, page, errs } = await open(viewport);
  await page.goto('about:blank');
  await page.goto(BASE + '/last-shot');
  await L(page, () => { try { localStorage.clear(); } catch (e) {} });
  await page.reload();
  await ready(page);
  await L(page, () => window.__lastShot.loadToday());

  /* THE COURT, MODE BY MODE */
  const heights = {};
  async function court(mode, file) {
    await settle(page);
    const b = await box(page, '#board'), st = await box(page, '#stage'), h = await box(page, '#hint'), run = await box(page, '#bRun');
    heights[mode] = Math.round(b.height);
    ok(b.height >= MIN_COURT, mode + ': the court is ' + Math.round(b.height) + ' px tall (at least ' + MIN_COURT + ')');
    ok(run && run.y + run.height <= viewport.height + 0.5, mode + ': Run It is on the screen');
    if (h) ok(h.y >= st.y + st.height - 0.5, mode + ': the hint is under the court, not on it ("' + (await page.textContent('#hint')) + '")');
    const sm = await small(page);
    ok(!sm.length, mode + ': every control is 44 px or more' + (sm.length ? ': ' + JSON.stringify(sm) : ''));
    /* every spot is drawn inside the sheet */
    const inside = await L(page, () => { const V = window.__lastShot.view(), c = document.getElementById('board').getBoundingClientRect(); return Object.values(window.__lastShot.play.spots).every(p => { const q = V.px(p); return q.x >= 10 && q.x <= c.width - 10 && q.y >= 10 && q.y <= c.height - 10; }); });
    ok(inside, mode + ': all five players are on the sheet');
    if (file) await shot(page, file);
  }
  await page.click('#hPlay');
  await page.waitForSelector('#board', { state: 'visible' });
  await court('free play', '3-free-play');

  /* THE OPTIONS LINE fits, and opens the list */
  await L(page, id => window.__lastShot.loadStarter(id), MOST.id);
  await settle(page);
  /* the text's own width, from an unclipped copy (the span is fit to its text, or cut with an
     ellipsis, so its own widths say nothing), against the room inside the button */
  const line = await L(page, () => { const e = document.getElementById('optLine'), b = e.parentNode, c = e.cloneNode(true); c.removeAttribute('id');
    c.style.cssText = 'position:absolute;visibility:hidden;display:inline-block;width:auto;max-width:none;overflow:visible'; b.appendChild(c);
    const need = c.getBoundingClientRect().width; c.remove(); const cs = getComputedStyle(b);
    return { text: e.textContent, need: Math.round(need * 10) / 10, room: Math.round((b.getBoundingClientRect().width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth)) * 10) / 10, n: window.__lastShot.options().length }; });
  ok(line.n === MOST.n && line.n >= 5 && line.need <= line.room, 'the options line fits (' + line.n + ' options, ' + line.need + ' px of text in ' + line.room + '): ' + line.text);
  await shot(page, '10-options-line');
  await page.click('#bOpts');
  ok(await page.isVisible('#optList') && (await page.locator('#optList li').count()) === line.n, 'and a tap still opens the full list');
  await shot(page, '10-options-open');
  await page.click('#bOpts');

  /* RUN IT OFF SAYS WHY */
  await L(page, () => { const p = window.__lastShot.starter(); p.steps = p.steps.filter(s => s.kind !== 'shoot'); window.__lastShot.setPlay(p); });
  await page.waitForFunction(() => document.getElementById('hint').textContent === 'Pick a shooter.', null, { timeout: 6000 }).catch(() => {});
  ok(await page.isDisabled('#bRun') && (await page.textContent('#hint')) === 'Pick a shooter.', 'a play with no shot: Run It is off and the hint says "' + (await page.textContent('#hint')) + '"');
  await shot(page, '5-no-shooter');

  /* A RUN: the banner, the clock after it */
  await L(page, () => { const p = window.__lastShot.starter(); p.goAt = 22; window.__lastShot.setPlay(p); });   // at once: a make leaves them time
  const ans = await seedFor(page, '!!r.answer');
  await L(page, s => { window.__lastShot.run(s); }, ans);
  await page.waitForSelector('#cut:not([hidden])', { timeout: 60000 });
  const head = await page.textContent('#cutHead');
  ok(head === 'Their ball.' && !/\d/.test(head), 'the cutaway banner has no clock on it: "' + head + '"');
  await page.waitForSelector('#sheet.on', { timeout: 60000 });
  ok(await L(page, () => document.getElementById('clock').classList.contains('zero')), 'the clock is red at the horn');
  await cardWhole(page);
  await page.click('#bBack');
  const clk = await L(page, () => ({ zero: document.getElementById('clock').classList.contains('zero'), them: document.getElementById('clock').classList.contains('them'), t: document.getElementById('clock').textContent }));
  ok(!clk.zero && !clk.them && clk.t === '22.0', 'back on the clipboard the clock is not left red: ' + JSON.stringify(clk));

  /* A HEAVE: the readout is the number that was rolled, and it is small */
  await L(page, () => { const p = window.__lastShot.starter(); p.spots.O1 = { x: 25, y: 46.5 }; p.steps = [{ kind: 'shoot', who: 'O1' }]; p.goAt = 4; window.__lastShot.setPlay(p); });
  await L(page, () => { window.__lastShot.run(5); });
  await page.waitForFunction(() => document.getElementById('pop').classList.contains('shot'), null, { timeout: 60000 });
  const read = await page.textContent('#pop'), rolled = await L(page, () => window.__lastShot.result.shot.p);
  const m = / · (\d+)%$/.exec(read);
  ok(m && Number(m[1]) === Math.round(rolled * 100) && rolled <= 0.05, 'a shot from half court reads its own number: "' + read + '" for ' + rolled);
  await page.waitForSelector('#sheet.on', { timeout: 60000 });
  await L(page, () => window.__lastShot.home());

  /* A PLAYBOOK PLAY (Save this play, then open it) */
  await page.click('#hPlay');
  await L(page, () => window.__lastShot.setPlay(window.__lastShot.starter()));
  await runTo(page, 3);
  await cardWhole(page);
  await page.click('#bSavePlay');
  await page.waitForFunction(() => document.getElementById('bSavePlay').textContent === 'Saved · Open', null, { timeout: 8000 });
  await page.click('#bSavePlay');
  await page.waitForFunction(() => window.__lastShot.mode === 'edit');
  await page.fill('#pbPlayName', 'The Elevator Doors Double Stagger Special');
  await court('a playbook play', '3-playbook-play');
  if (short) {
    await page.click('#pbMore summary');
    ok(await page.isVisible('#pbClock') && await page.isVisible('#pbSit'), 'More still opens the play\'s panel, with its situation');
    await page.click('#pbMore summary');
  }
  await L(page, () => window.__lastShot.home());

  /* THE LADDER: no warning here, a level with a scout and one without */
  await page.click('#hLadder');
  ok((await page.locator('#ladWarn').count()) === 0, 'a browser that can save shows no warning on the Ladder');
  await L(page, () => window.__lastShot.openLevel('3-1'));
  await court('a level with a scout', '3-level-scout');
  await L(page, () => window.__lastShot.openLevel('1-1'));
  await court('a level', null);

  /* THE STAR IS A GOOD LOOK, and a good look in a loss gets no cross */
  await L(page, p => window.__lastShot.setPlay(p), REF['1-1']);
  const lostGood = await seedFor(page, 'r.outcome !== "win" && r.shot && r.shot.p >= ' + LOOK + ' && !r.shot.bailout');
  await runTo(page, lostGood);
  await cardWhole(page);
  const rows = await L(page, () => [...document.querySelectorAll('#card .checks li')].map(li => ({ cls: li.className, mark: li.querySelector('.mark').textContent, rule: li.querySelector('b').textContent, note: li.querySelector('small') ? li.querySelector('small').textContent : '' })));
  ok(rows.length === 3 && rows[1].rule === 'Win with a good look' && !/open look/i.test(JSON.stringify(rows)), 'the second star is "' + (rows[1] && rows[1].rule) + '"');
  ok(rows[0].cls === 'not' && rows[1].cls === 'held' && rows[1].mark === '-' && /^Your look: \d+%\. No star without the win\.$/.test(rows[1].note), 'a loss with a good look: the cross is on the win, the look says "' + rows[1].note + '"');
  await shot(page, '9-loss-good-look');
  ok((await page.locator('#lvlCleared').count()) === 0, 'no finish line on a level that is not the last');

  /* OVERTIME: not a circled tie */
  await L(page, () => window.__lastShot.openLevel('2-1'));
  await L(page, p => window.__lastShot.setPlay(p), REF['2-1']);
  for (const [won, word] of [[true, 'Won in OT'], [false, 'Lost in OT']]) {
    const s = await seedFor(page, 'r.how === "ot" && (r.outcome === "win") === ' + won);
    await runTo(page, s);
    const o = await L(page, () => { const c = document.getElementById('card'), us = c.querySelector('.sbook b.us'); return { line: c.querySelector('.finalscore').textContent, under: c.querySelector('.sot') ? c.querySelector('.sot').textContent : '', tied: c.querySelector('.sbook').classList.contains('tied'),
      ring: getComputedStyle(us, '::after').display, verdict: c.querySelector('.verdict').textContent, us: document.getElementById('sUs').textContent, them: document.getElementById('sThem').textContent, bus: us.textContent, bthem: c.querySelectorAll('.sbook b')[1].textContent }; });
    ok(o.us === o.them && o.bus === o.us && o.bthem === o.them && o.line === o.us + '-' + o.them + ' · ' + word && o.under === word && o.tied && o.ring === 'none' && o.verdict === (won ? 'WINNER' : 'LOSE'),
      'overtime ' + (won ? 'won' : 'lost') + ': the box is the tie it went to overtime on, nobody circled, and it says ' + word + ': ' + JSON.stringify(o));
    await shot(page, '7-overtime-' + (won ? 'won' : 'lost'));
    if (won) { await cardWhole(page); await shot(page, '7-overtime-won-whole'); }
  }

  /* THE LAST LEVEL, WON */
  await L(page, () => window.__lastShot.openLevel('4-5'));
  await L(page, p => window.__lastShot.setPlay(p), REF['4-5']);
  await runTo(page, await seedFor(page, 'r.outcome === "win"'));
  ok((await page.locator('#lvlCleared').count()) === 0, '4-5 won: an ordinary card');
  await L(page, () => window.__lastShot.openLevel('4-6'));
  await L(page, p => window.__lastShot.setPlay(p), REF['4-6']);
  await runTo(page, await seedFor(page, 'r.outcome !== "win"'));
  ok((await page.locator('#lvlCleared').count()) === 0, '4-6 lost: no finish line');
  await runTo(page, await seedFor(page, 'r.outcome === "win"'));
  ok(await page.isVisible('#lvlCleared') && (await page.textContent('#lvlCleared')) === 'You cleared the Ladder.' && (await page.locator('#bNextLvl').count()) === 0, '4-6 won: "' + (await page.textContent('#lvlCleared').catch(() => '')) + '", and no Next level');
  await shot(page, '16-last-level');
  await L(page, () => window.__lastShot.home());

  /* BEAT MY PLAY: the words match the Daily's, and the court on their spot */
  await page.goto(BASE + '/last-shot#beat=' + BEAT);
  await ready(page);
  await page.waitForSelector('#beatHead');
  ok(/^Their play: (Won · \d stars?|Lost) · (\d+% look|no shot)$/.test(await page.textContent('#beatHead')), 'a challenge reads like the Daily: ' + await page.textContent('#beatHead'));
  await page.click('#bDraw');
  await L(page, () => window.__lastShot.setPlay(window.__lastShot.starter()));
  await court('a challenge', '3-challenge');
  await runTo(page, 1);
  await cardWhole(page);
  const vs = [await page.textContent('#beatMine'), await page.textContent('#beatThem')];
  ok(/^You: (Won|Lost) · /.test(vs[0]) && /^Them: (Won|Lost) · /.test(vs[1]) && !/WON|LOST/.test(vs.join(' ')), 'and so does its card: ' + vs.join(' / '));
  await L(page, () => window.__lastShot.home());

  /* THE DAILY: the court, the confirm in the same bar, then the filed card on a later visit */
  await page.click('#hDaily');
  await page.waitForFunction(() => window.__lastShot.mode === 'daily');
  await L(page, () => window.__lastShot.loadStarter('pin-down'));
  await court('the Daily', '3-daily');
  const bar0 = await box(page, '#dayBar'), c0 = await box(page, '#board');
  await page.click('#bShot');
  const bar1 = await box(page, '#dayBar'), c1 = await box(page, '#board');
  ok(await page.isVisible('#bShotYes') && await page.isVisible('#bShotNo') && Math.abs(bar1.height - bar0.height) < 1 && Math.abs(c1.height - c0.height) < 1, 'One shot. Ready? takes the bar\'s place: the court does not move (' + Math.round(c0.height) + ' then ' + Math.round(c1.height) + ')');
  await shot(page, '3-daily-confirm');
  await page.click('#bShotYes');
  await page.waitForSelector('#sheet.on', { timeout: 90000 });
  await shot(page, '14-daily-filed-docked');
  await page.reload();
  await ready(page);
  await L(page, () => window.__lastShot.loadToday());
  await page.click('#hDaily');
  await page.waitForSelector('#sheet.on #bDayShare', { timeout: 20000 });
  await page.waitForFunction(() => !/Loading/.test(document.getElementById('dBoard').textContent), null, { timeout: 8000 }).catch(() => {});
  await settle(page);
  const filed = await L(page, () => { const r = id => { const e = document.getElementById(id); if (!e) return null; const b = e.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom) }; };
    const stars = document.querySelector('#card .stars').getBoundingClientRect(), bk = document.querySelector('#card .sbook').getBoundingClientRect(), vd = document.querySelector('#card .verdict').getBoundingClientRect();
    return { whole: !document.getElementById('card').classList.contains('peek'), share: r('bDayShare'), practice: r('bDayPractice'), home: r('bDayHome'), bar: getComputedStyle(document.getElementById('dayBar')).display,
      starsTop: Math.round(stars.top), bookBottom: Math.round(bk.bottom), verdictBottom: Math.round(vd.bottom), scroll: document.getElementById('card').scrollTop, vh: innerHeight }; });
  ok(filed.whole && filed.scroll === 0 && filed.share.bottom <= filed.vh && filed.practice.bottom <= filed.vh && filed.home.bottom <= filed.vh, 'the filed card on a later visit: Share, Practice and Home are on the screen with no scroll: ' + JSON.stringify(filed));
  ok(filed.bar === 'none', 'the day bar steps aside for it');
  ok(filed.starsTop < Math.max(filed.bookBottom, filed.verdictBottom), 'the stars sit beside the verdict and the score, not under them');
  await shot(page, '14-daily-filed-reopen');
  /* Back from the filed card goes where its Home button goes */
  await page.waitForTimeout(350); await L(page, () => history.back()); await page.waitForTimeout(350);
  ok(await page.isVisible('#vHome'), 'Back from the filed Daily card goes home');
  await page.click('#hDaily');
  await page.waitForSelector('#sheet.on #bDayShare', { timeout: 20000 });
  await page.click('#bDayPractice');
  ok(await page.isVisible('#dayBar') && await page.isVisible('#bDayResult'), 'Practice brings the clipboard and the day bar back');
  await court('the Daily, filed', '3-daily-filed-bar');
  await L(page, () => window.__lastShot.home());

  /* A TAP BESIDE A SHEET closes it */
  await page.click('#hPlay');
  await page.click('#bPlays');
  ok(await L(page, () => document.getElementById('playsSheet').classList.contains('on')), 'Plays opens');
  await page.mouse.click(viewport.width / 2, 6);
  ok(await L(page, () => !document.getElementById('playsSheet').classList.contains('on')), 'a tap beside the Plays sheet closes it');
  await page.click('#bPlays');
  await page.click('#playsCard h2');
  ok(await L(page, () => document.getElementById('playsSheet').classList.contains('on')), 'a tap on the sheet itself does not');
  await page.click('#playsClose');
  await L(page, () => window.__lastShot.home());
  await page.click('#hHow');
  await page.mouse.click(viewport.width / 2, 6);
  ok(await L(page, () => !document.getElementById('howSheet').classList.contains('on')), 'and the same for How it works');

  ok(!errs.length, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
  return heights;
}

/* ---------- storage blocked: the Ladder says so, and keeps the stars for the visit ---------- */
async function blocked() {
  console.log('\nstorage blocked');
  const { ctx, page, errs } = await open({ width: 390, height: 844 }, { blockStorage: true });
  await page.goto(BASE + '/last-shot');
  await ready(page);
  ok(await L(page, () => { try { window.localStorage.setItem('x', '1'); return false; } catch (e) { return true; } }), 'this browser refuses storage');
  await page.click('#hLadder');
  ok(await page.isVisible('#ladWarn') && (await page.textContent('#ladWarn')) === CANT_SAVE, 'the Ladder says: ' + await page.textContent('#ladWarn').catch(() => '(nothing)'));
  if (OUT) await page.screenshot({ path: path.join(OUT, 'blocked-12-ladder.png') });
  await page.click('.tile[data-level="1-1"]');
  await L(page, p => window.__lastShot.setPlay(p), REF['1-1']);
  await runTo(page, await seedFor(page, 'r.outcome === "win"'));
  const stars = await L(page, () => Number(document.getElementById('card').dataset.stars));
  await L(page, () => window.__lastShot.openLadder());
  const after = await L(page, () => ({ best: window.__lastShot.ladder.best['1-1'] || 0, open: !document.querySelector('.tile[data-level="1-2"]').disabled, warn: !!document.getElementById('ladWarn') }));
  ok(stars >= 1 && after.best === stars && after.open && after.warn, 'a win still counts for the visit: ' + stars + ' stars kept, 1-2 open, the line still there: ' + JSON.stringify(after));
  ok(!errs.length, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}

/* ---------- the phone's Back button ---------- */
async function back() {
  console.log('\nBack (390x844)');
  const { ctx, page, errs } = await open({ width: 390, height: 844 });
  await page.goto('about:blank');
  await page.goto(BASE + '/last-shot');
  await ready(page);
  await L(page, () => window.__lastShot.loadToday());
  const at = () => L(page, () => { const v = ['vHome', 'vGame', 'vBooks', 'vLadder', 'vBeat'].find(id => !document.getElementById(id).hidden); const S = window.__lastShot;
    return { v, mode: S.mode, level: S.level, phase: S.phase, card: document.getElementById('sheet').classList.contains('on'), sheet: (document.querySelector('.fsheet.on') || {}).id || null, here: location.pathname }; });
  const calm = () => page.waitForTimeout(350);
  const goBack = async () => { await calm(); await L(page, () => history.back()); await calm(); return at(); };
  let a;

  await page.click('#hPlay');
  a = await goBack();
  ok(a.v === 'vHome' && /^\/last-shot\/?$/.test(a.here), 'the clipboard: Back goes home: ' + JSON.stringify(a));

  await page.click('#hPlay');
  await L(page, () => { window.__lastShot.run(3); });
  await page.waitForFunction(() => window.__lastShot.phase === 'play');
  a = await goBack();
  ok(a.v === 'vGame' && a.phase == null && !a.card && await page.isVisible('#board'), 'a run in flight: Back goes to the clipboard: ' + JSON.stringify(a));
  await runTo(page, 3);
  a = await goBack();
  ok(a.v === 'vGame' && !a.card && await page.isVisible('#board'), 'a result card: Back goes to the clipboard');
  await page.click('#bPlays');
  a = await goBack();
  ok(a.v === 'vGame' && a.sheet == null && await page.isVisible('#board'), 'the Plays sheet: Back closes it, the clipboard stays');
  a = await goBack();
  ok(a.v === 'vHome', 'and Back again goes home');

  await page.click('#hHow');
  a = await goBack();
  ok(a.v === 'vHome' && a.sheet == null && /^\/last-shot\/?$/.test(a.here), 'How it works: Back closes it and stays on the page');

  await page.click('#hLadder');
  a = await goBack();
  ok(a.v === 'vHome', 'the Ladder: Back goes home');
  await page.click('#hLadder');
  await page.click('.tile[data-level="1-1"]');
  await L(page, p => window.__lastShot.setPlay(p), REF['1-1']);
  await runTo(page, 4);
  a = await goBack();
  ok(a.v === 'vGame' && a.mode === 'level' && a.level === '1-1' && !a.card, 'a level\'s card: Back goes to its clipboard');
  a = await goBack();
  ok(a.v === 'vLadder', 'a level: Back goes to the Ladder');
  a = await goBack();
  ok(a.v === 'vHome', 'and from the Ladder, home');

  await page.click('#hDaily');
  await page.waitForFunction(() => window.__lastShot.mode === 'daily');
  a = await goBack();
  ok(a.v === 'vHome' && a.mode === 'game', 'the Daily: Back goes home');

  await page.click('#hBooks');
  await page.waitForFunction(() => !document.getElementById('vBooks').hidden);
  a = await goBack();
  ok(a.v === 'vHome', 'My Playbooks: Back goes home');

  /* the page's own arrow leaves nothing behind: one Back from home is out */
  await page.click('#hLadder');
  await page.click('.tile[data-level="1-1"]');
  await page.click('#back');
  await page.click('#back');
  a = await at();
  ok(a.v === 'vHome', 'the page\'s arrow, twice, from a level: home');
  await calm();
  ok((await L(page, () => (history.state && history.state.ls) || 0)) === 0, 'and the browser is back on the entry it came in on');
  await L(page, () => { setTimeout(() => history.back(), 0); });   // after the evaluate returns: it leaves the page
  await page.waitForURL('about:blank', { timeout: 5000 }).catch(() => {});
  ok(page.url() === 'about:blank', 'Back from home leaves the game: ' + page.url());

  /* a link in: Back from the challenge's clipboard is its intro, then home, and home does not open it again */
  await page.goto(BASE + '/last-shot#beat=' + BEAT);
  await ready(page);
  await page.click('#bDraw');
  a = await goBack();
  ok(a.v === 'vBeat' && /#beat=/.test(await L(page, () => location.hash)), 'a challenge\'s clipboard: Back goes to its intro');
  await page.click('#bDraw');
  await page.click('#back');
  await page.click('#bBeatHome');
  await calm(); await calm();
  a = await at();
  ok(a.v === 'vHome' && (await L(page, () => location.hash)) === '', 'Home from a challenge stays home, the link gone from the address: ' + JSON.stringify(a) + ' ' + await L(page, () => location.href));
  ok(!errs.length, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}

/* ---------- a phone on its side ---------- */
async function sideways() {
  console.log('\na phone on its side');
  const cover = async (viewport, file) => {
    const { ctx, page } = await open(viewport);
    await page.goto(BASE + '/last-shot');
    await ready(page);
    const r = await L(page, () => { const e = document.getElementById('rotate'), b = e.getBoundingClientRect(); const top = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
      return { shown: getComputedStyle(e).display !== 'none', covers: b.width >= innerWidth && b.height >= innerHeight, onTop: !!top && e.contains(top), text: e.textContent.trim() }; });
    if (OUT && file) await page.screenshot({ path: path.join(OUT, file) });
    await ctx.close();
    return r;
  };
  const side = await cover({ width: 844, height: 390 }, 'side-4-844x390.png');
  ok(side.shown && side.covers && side.onTop && side.text === 'Turn your phone upright.', '844x390: the whole screen says "' + side.text + '": ' + JSON.stringify(side));
  const small = await cover({ width: 640, height: 360 }, 'side-4-640x360.png');
  ok(small.shown && small.covers && small.onTop, '640x360: the same');
  for (const vp of [{ width: 390, height: 844 }, { width: 360, height: 640 }, { width: 390, height: 340 }]) {
    const up = await cover(vp, null);
    ok(!up.shown, vp.width + 'x' + vp.height + ' (upright' + (vp.height < 400 ? ', the keyboard up' : '') + '): no cover');
  }
}

try {
  const h360 = await phone('p360', { width: 360, height: 640 });
  await freshServer();
  const h390 = await phone('p390', { width: 390, height: 844 });
  console.log('\ncourt heights at 360x640: ' + JSON.stringify(h360) + '\ncourt heights at 390x844: ' + JSON.stringify(h390));
  await blocked();
  await freshServer();   // a Daily not yet filed
  await back();
  await sideways();
} catch (e) { console.log(' FAIL the check threw: ' + (e && e.stack || e)); fails++; }
await browser.close();
for (const s of servers) { s.closeAllConnections && s.closeAllConnections(); s.close(); }
console.log(fails ? '\n' + fails + ' FAILED' : '\nall good');
process.exit(fails ? 1 : 0);
