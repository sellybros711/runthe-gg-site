/* PLAY 18, the redesign (the owner, 2026-12-21: "people see how to play without scrolling", "more action
 * than words").
 *
 *   (nohup python3 -m http.server 8099 &)
 *   node golf/check-play18.mjs
 *
 * Holds:
 *   NO DEAD SPACE (the owner, 2026-12-23, on a desktop: "too much dead space on desktop"). At seven desktop sizes,
 *                his own window among them (1310x1100): the golfer stands at least 35% of the window tall, the card
 *                misses him, neither covers the flag or the course name, the course name, golfer, card and flag
 *                fill at least 42% of the window, and no empty rectangle is over 22% of it.
 *   ON ANY DAY   that is held for EVERY course in the game and for a spread of real days, never for today's course
 *                alone. The course name is the biggest piece on the screen and it changes daily: this check passed on
 *                Lakeside Athletic Club (2026-12-24) and failed the next morning on Gale Harbor, with no code change.
 *                The browser's clock is pinned (CLOCK), so a run says the same thing on every date.
 *   REACHABLE    on a desktop nothing clear lies over a button (the card's column once covered the ?).
 *   ONE SCREEN   Tee off sits inside the first screen at 390x844, 375x667 and every desktop size, signed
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

/* The dead space on a desktop. The pieces are the boxes of the course name block, the golfer, the card and the flag.
   `fill` is the share of the window they cover, `gap` the largest rectangle that touches none of them, also as a
   share, both on a 60 x 60 grid of the window under the top bar. */
const SPACE = () => {
  const box = (...qs) => { const r = qs.map((q) => document.querySelector(q)).filter(Boolean).map((e) => e.getBoundingClientRect()).filter((q) => q.width);
    return r.length ? { l: Math.min(...r.map((q) => q.left)), t: Math.min(...r.map((q) => q.top)), r: Math.max(...r.map((q) => q.right)), b: Math.max(...r.map((q) => q.bottom)) } : null; };
  const wide = (q) => { const e = document.querySelector(q); if (!e) return null; const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
  const P = { name: wide('.p18name'), meta: wide('.p18meta'), golfer: box('.p18fig img'), card: box('.p18goal', '.p18foot', '.p18card'), flag: box('.p18flag') };
  const hit = (a, c) => !!(a && c && a.l < c.r && c.l < a.r && a.t < c.b && c.t < a.b);
  const N = 60, top = 53, W = innerWidth, H = innerHeight - top, all = Object.values(P).filter(Boolean), g = [];
  let full = 0;
  for (let y = 0; y < N; y++) { g.push([]); for (let x = 0; x < N; x++) { const X = (x + .5) / N * W, Y = top + (y + .5) / N * H, on = all.some((p) => X > p.l && X < p.r && Y > p.t && Y < p.b); g[y].push(on ? 1 : 0); full += on ? 1 : 0; } }
  let gap = 0; const up = new Array(N).fill(0);
  for (let y = 0; y < N; y++) { for (let x = 0; x < N; x++) up[x] = g[y][x] ? 0 : up[x] + 1;
    for (let x = 0; x < N; x++) { let m = 1e9; for (let q = x; q < N; q++) { m = Math.min(m, up[q]); if (!m) break; gap = Math.max(gap, m * (q - x + 1)); } } }
  return { tall: P.golfer ? +((P.golfer.b - P.golfer.t) / innerHeight).toFixed(2) : 0, fill: +(full / N / N).toFixed(2), gap: +(gap / N / N).toFixed(2), flag: !!P.flag,
    flagIn: !!P.flag && P.flag.l > 0 && P.flag.r < W && P.flag.b < innerHeight,
    help: hit(P.card, box('.p18help')), over: [['card', 'golfer'], ['card', 'flag'], ['golfer', 'flag'], ['card', 'name'], ['golfer', 'name'], ['golfer', 'meta']].filter((q) => hit(P[q[0]], P[q[1]])).map((q) => q.join(' on ')), side: document.documentElement.scrollWidth > innerWidth };
};
const DESKS = [[1440, 900], [1280, 720], [1920, 1080], [1310, 1100], [2000, 1600], [2560, 1440], [1100, 1000]];

/* The day this check runs on, whatever the real date is: Gale Harbor, one of the shortest names, in the Christmas dress. */
const CLOCK = '2026-12-25';
/* Real days, each loaded fresh: before, inside and after the Christmas dress (Dec 20 to 27), the New Year dress, and
   the days of the shortest and the longest course names. `dress` is what passDressNow must answer. */
const DAYS = [['2026-12-19', null], ['2026-12-20', 'christmas'], ['2026-12-24', 'christmas'], ['2026-12-25', 'christmas'], ['2026-12-27', 'christmas'], ['2026-12-28', null], ['2026-12-31', 'newyear'],
  ['2027-01-02', 'newyear'], ['2027-01-06', null], ['2027-01-11', null], ['2027-01-13', null], ['2027-01-15', null], ['2027-01-18', null]];
const noon = (d) => new Date(d + 'T17:00:00Z');   // midday in New York, where the daily turns over

const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
await page.clock.setFixedTime(noon(CLOCK));   // Date only: timers still run
await page.goto(HOST + '/golf/', { waitUntil: 'load' }); await page.waitForTimeout(2500);
const E = (fn, ...a) => page.evaluate(fn, ...a);
try {
  head('one screen: Tee off inside the first screen, under 80 words');
  for (const [w, h] of [[390, 844], [375, 667], ...DESKS]) {
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(150);
    for (const signed of [true, false]) {
      await E(STAGE, { signed }); await page.waitForTimeout(250);
      const R = await E(READ);
      ok(`${w}x${h} ${signed ? 'signed in' : 'guest'}: Tee off on the first screen, ${R.words} words`, R.screen === 'dailyprev' && R.go && R.go.b <= R.vh && R.words < 80, R);
    }
  }

  // one screen measured: what is wrong with it, or nothing
  const faults = (D) => [D.tall < .35 && 'golfer ' + D.tall, (!D.flag || !D.flagIn) && 'flag off screen', D.over.length && D.over.join(', '), D.help && 'card on ?', D.side && 'scrolls sideways',
    !(D.fill >= .42) && 'filled ' + D.fill, !(D.gap <= .22) && 'gap ' + D.gap, D.go > D.vh && 'Tee off below the fold', D.words >= 80 && D.words + ' words'].filter(Boolean);
  const pct = (n) => Math.round(n * 100) + '%';
  const measure = async () => { const D = await E(SPACE), R = await E(READ); return { ...D, name: R.name, go: R.go ? R.go.b : 1e9, vh: R.vh, words: R.words }; };
  const report = (who, all) => { const low = all.reduce((a, c) => c.fill < a.fill ? c : a), gap = all.reduce((a, c) => c.gap > a.gap ? c : a), wrong = all.filter((D) => faults(D).length);
    ok(`${who}: at least ${pct(low.fill)} filled (${low.name}), the largest gap ${pct(gap.gap)} (${gap.name}), ${all.length} measured`, all.length > 0 && !wrong.length, wrong.length ? wrong.map((D) => (D.day ? D.day + ' ' : '') + D.name + ': ' + faults(D).join(', ')) : undefined); };

  head('no dead space on a desktop, on every course');
  const keys = await E(() => Object.keys(DAILY_COURSES));
  for (const [w, h] of DESKS) {
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(150);
    await E(STAGE, { signed: true }); await page.waitForTimeout(450);
    // signed in and guest back to back on each course: its picture is painted once for the pair
    const all = { 'signed in': [], guest: [] };
    for (const k of keys) for (const who of Object.keys(all)) {
      await E((o) => { sbUser = o.guest ? null : { id: 'p18-rig', email: 'x@example.com' }; S.dailyCourse = o.k; render(); }, { k, guest: who === 'guest' });
      all[who].push(await measure()); }
    for (const who of Object.keys(all)) report(`${w}x${h} ${who}`, all[who]);
  }

  head('no dead space on a desktop, on real days');
  const days = {};
  for (const [d, dress] of DAYS) {
    await page.clock.setFixedTime(noon(d)); await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500);
    const got = await E(() => ({ day: todayKey(), dress: passDressNow() }));
    ok(`${d}: the game is on that day, ${dress ? 'in the ' + dress + ' dress' : 'with no dress'}`, got.day === +d.replace(/-/g, '') && (got.dress || null) === dress, got);
    for (const [w, h] of DESKS) {
      await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(150);
      for (const signed of [true, false]) { await E(STAGE, { signed }); await page.waitForTimeout(150);
        const who = `${w}x${h} ${signed ? 'signed in' : 'guest'}`; (days[who] = days[who] || []).push({ ...(await measure()), day: d }); }
    }
  }
  for (const who of Object.keys(days)) report(who, days[who]);
  ok(`the ${DAYS.length} days are ${DAYS.length} different courses`, new Set(Object.values(days)[0].map((D) => D.name)).size === DAYS.length);
  await page.clock.setFixedTime(noon(CLOCK)); await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500);

  // every control can be reached: the point in its middle belongs to it, not to something clear laid over it
  for (const [w, h] of DESKS) {
    await page.setViewportSize({ width: w, height: h }); await E(STAGE, { signed: true }); await page.waitForTimeout(250);
    const shut = await E(() => { const out = []; const at = (e, x, y) => { const q = document.elementFromPoint(x, y); return !!q && (q === e || e.contains(q)); };
      document.querySelectorAll('.p18 button').forEach((e) => { const r = e.getBoundingClientRect(); if (!r.width) return;
        if (!at(e, r.left + r.width / 2, r.top + r.height / 2) || !at(e, r.right - Math.min(12, r.width / 4), r.top + r.height / 2)) out.push(e.className || e.innerText.trim()); }); return out; });
    ok(`${w}x${h}: every button takes a click, the ? and the whole course name included`, shut.length === 0, shut);
  }
  // the longest and the shortest course names, and a window resized from phone to desktop and back
  await page.setViewportSize({ width: 1440, height: 900 }); await E(STAGE, { signed: true });
  const names = await E(async () => { const out = []; for (const k of Object.keys(DAILY_COURSES)) { S.dailyCourse = k; render(); const r = document.createRange(); r.selectNodeContents(document.querySelector('.p18name')); const q = r.getBoundingClientRect(), c = document.querySelector('.p18card').getBoundingClientRect(), p = document.querySelector('.p18help').getBoundingClientRect();
    if (q.right > p.left || (q.bottom > c.top && q.right > c.left) || !document.querySelector('.p18artw')) out.push(document.querySelector('.p18name').textContent); } return out; });
  ok('every course is drawn, and its name clears the ? and the card', names.length === 0, names);
  await page.setViewportSize({ width: 390, height: 844 }); await E(STAGE, { signed: true });
  const phone = await E(() => ({ art: !!document.querySelector('.p18artw'), sigs: document.querySelectorAll('.p18sigs button').length }));
  ok('a phone draws none of the big scene', !phone.art && !phone.sigs, phone);
  await page.setViewportSize({ width: 1440, height: 900 }); await page.waitForTimeout(400);
  let grown = await E(SPACE); for (let i = 0; i < 20 && !grown.flag; i++) { await page.waitForTimeout(250); grown = await E(SPACE); }   // a slow runner takes its time over the new layout
  ok('growing the window to a desktop lays it out', grown.flag && grown.tall >= .35 && !grown.over.length, grown);
  await page.click('.p18sigs button'); await page.waitForTimeout(150);
  ok('a signature hole picture opens the course sheet', await E(() => /Signature holes/i.test((document.querySelector('.p18sheet') || {}).innerText || '')));
  await page.click('.p18x');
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
