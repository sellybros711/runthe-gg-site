/* PLAY 18, the redesign (the owner, 2026-12-21: "people see how to play without scrolling", "more action
 * than words").
 *
 *   (nohup python3 -m http.server 8099 &)
 *   node golf/check-play18.mjs
 *
 * Holds:
 *   ONE SCREEN   Tee off sits inside the first screen at 390x844, 375x667, 1440x900 and 1280x720, signed
 *                in (with the streak week) and as a guest, and the words on it stay under 80.
 *   NO GUIDE     tapping Play 18 lands on the course, never a how-to screen, whatever was saved before.
 *                The ? opens How Play 18 works only when tapped, and closing it takes it off the page.
 *   THE PLAN     Safe, Balanced and Attack set S.dailyPlan; the Quick round switch sets bag_daily_mode.
 *   THE STREAK   signed in only: days played ticked, today lit, day 7 named from STREAK_WEEK_TRACK.
 *   TEE OFF      goes to the draft. With no plays left it says so and offers no Tee off.
 *   THE COURSE   the course name opens its story, what wins here and the signature holes.
 */
import { chromium } from 'playwright';

const HOST = process.env.HOST || 'http://localhost:8099';
let bad = 0;
const ok = (n, p, x) => { if (!p) bad++;
  console.log((p ? '  ok   ' : ' FAIL  ') + n + (x !== undefined ? '   ' + JSON.stringify(x).slice(0, 240) : '')); };
const head = (t) => console.log('\n' + t + '\n' + '-'.repeat(t.length));

const STAGE = (o) => {
  localStorage.clear(); localStorage.setItem('bag_tour_done', 'true');
  for (let i = 1; i < 6; i++) localStorage.setItem(i === 1 ? 'bag_s1_launch_seen' : 'bag_s' + i + '_launch_seen', '1');
  const never = function () { return { then: function () { return this; }, catch: function () { return this; } }; };
  sb = { from: function () { return { select: function () { return { eq: function () { return { limit: never, maybeSingle: never, single: never, order: function () { return { limit: never }; } }; }, order: function () { return { limit: never }; }, limit: never }; } }; }, rpc: never, functions: { invoke: never } };
  try { _sbAuthKnown = true; cloudPush = function () {}; } catch (e) {}
  sbUser = o.signed ? { id: 'p18-rig', email: 'x@example.com' } : null;
  if (o.signed) {
    LS.set(acctKey('bag_streakweek'), { week: sundayWeekKey(), days: 3, lastDay: yesterdayKey(), done: [1, 2, 3] });
    LS.set(acctKey('bag_streak'), { current: 3, longest: 5, last: yesterdayKey(), freezes: 0, miles: {}, days: {} });
  }
  if (o.intro) LS.set('bag_daily_howto_seen', false);
  S.overlay = null; S.p18Sheet = null; S.screen = 'title'; render();
  startDailyChallenge();
  if (o.out) { const dd = { date: todayKey(), attempts: dailyMaxAttempts() }; LS.set(acctKey('bag_daily'), dd); render(); }
  return S.screen;
};
const READ = () => {
  const r = (q) => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom) }; };
  const t = (q) => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; };
  const p = document.querySelector('.p18');
  return { screen: S.screen, vh: innerHeight, go: r('.p18go'), out: t('.p18out'), stk: t('.p18stk'), name: t('.p18name'),
    words: p ? p.innerText.split(/\s+/).filter(Boolean).length : 0, sheet: !!document.querySelector('.p18sheet'),
    plan: [].map.call(document.querySelectorAll('.p18seg button'), (b) => b.innerText.trim() + (b.classList.contains('on') ? '*' : '')).join(','),
    quick: (document.querySelector('.p18tog') || { getAttribute: () => null }).getAttribute('aria-checked'),
    nDone: document.querySelectorAll('.p18n.d').length, nNow: document.querySelectorAll('.p18n.c').length,
    want7: STREAK_WEEK_TRACK[7] };
};

const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
await page.goto(HOST + '/golf/', { waitUntil: 'load' }); await page.waitForTimeout(2500);
const E = (fn, ...a) => page.evaluate(fn, ...a);
try {
  head('one screen: Tee off inside the first screen, under 80 words');
  for (const [w, h] of [[390, 844], [375, 667], [1440, 900], [1280, 720]]) {
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(150);
    for (const signed of [true, false]) {
      await E(STAGE, { signed }); await page.waitForTimeout(250);
      const R = await E(READ);
      ok(`${w}x${h} ${signed ? 'signed in' : 'guest'}: Tee off on the first screen, ${R.words} words`, R.screen === 'dailyprev' && R.go && R.go.b <= R.vh && R.words < 80, R);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });

  head('no guide opens by itself');
  let s = await E(STAGE, { signed: false, intro: true });
  let R = await E(READ);
  ok('a player who never ticked the old how-to lands on the course, not the how-to', s === 'dailyprev' && !R.sheet, { s, sheet: R.sheet });
  s = await E(() => { S.screen = 'dailyintro'; render(); return S.screen; });
  ok('a saved dailyintro screen lands on Play 18', s === 'dailyprev', s);
  await page.click('.p18help'); await page.waitForTimeout(150);
  let H = await E(() => { const x = document.querySelector('.p18sheet'); return x ? x.innerText.replace(/\s+/g, ' ') : null; });
  ok('the ? opens How Play 18 works', /How Play 18 works/i.test(H || '') && /Got it/i.test(H || ''), (H || '').slice(0, 120));
  await page.click('.p18ok'); await page.waitForTimeout(150);
  ok('Got it closes it and it is gone from the page', !(await E(READ)).sheet);
  await page.click('.p18help'); await page.waitForTimeout(150); await E(() => { S.screen = 'title'; render(); });
  ok('leaving the screen with the sheet up takes the sheet off too', !(await E(() => !!document.querySelector('.p18sheet'))));

  head('the plan and the watch switch');
  await E(STAGE, { signed: false });
  await page.click('.p18seg button:nth-child(3)'); R = await E(READ);
  ok('Attack sets the aggressive plan', R.plan.toLowerCase() === 'safe,balanced,attack*' && (await E(() => S.dailyPlan)) === 'aggressive', R.plan);
  await page.click('.p18seg button:nth-child(1)');
  ok('Safe sets the conservative plan', (await E(() => S.dailyPlan)) === 'conservative');
  const q0 = (await E(READ)).quick; await page.click('.p18tog'); const q1 = (await E(READ)).quick;
  ok('the Quick round switch flips bag_daily_mode', q0 === 'true' && q1 === 'false' && (await E(() => LS.get('bag_daily_mode', 'quick'))) === 'full', { q0, q1 });
  await page.click('.p18tog');

  head('the streak week');
  await E(STAGE, { signed: true }); R = await E(READ);
  ok('signed in: three days ticked, today (day 4) lit, day 7 named', R.nDone === 3 && R.nNow === 1 && /3-day streak/i.test(R.stk || '') && /Day 7 · Tour pack/i.test(R.stk || '') && R.want7 === 'tourpack', R);
  await E(STAGE, { signed: false }); R = await E(READ);
  ok('a guest has no streak row', R.stk === null, R.stk);

  head('Tee off, the course and no plays left');
  await E(STAGE, { signed: false }); await page.click('.p18go');
  ok('Tee off goes to the draft', (await E(() => S.screen)) === 'draft');
  await E(STAGE, { signed: false }); await page.click('.p18name'); await page.waitForTimeout(150);
  H = await E(() => { const x = document.querySelector('.p18sheet'); return x ? x.innerText.replace(/\s+/g, ' ') : ''; });
  ok('the course name opens its story, what wins here and the signature holes', /What wins here/i.test(H) && /Signature holes/i.test(H), H.slice(0, 140));
  await page.click('.p18x');
  await E(STAGE, { signed: false, out: true }); R = await E(READ);
  ok('no plays left: it says so, with no Tee off', R.go === null && /Out of plays today/.test(R.out || ''), R);

  head('page errors');
  ok('none', errs.length === 0, errs.slice(0, 3));
} finally { await b.close(); }
console.log(bad ? `\n${bad} FAILED` : '\nall passed');
process.exit(bad ? 1 : 0);
