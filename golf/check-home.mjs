/* The First Tee home: its two doors, the Today bar and the pin sheet (the owner's picks of 2026-12-01).
 *
 *   (nohup python3 -m http.server 8099 &)
 *   node golf/check-home.mjs
 *
 *   DOORS    each door has a gold button that says what it plays (Play 18 for a new player or a guest, Continue with the
 *            career's year, the draft or the hole it resumes) and a glass button that opens the tour's hub. The play
 *            button for Putt Putt names the hole left half played, on whichever tour, before the next hole.
 *   TODAY    one bar holds the pins ("Today 0/4"), the Tour Pass (the theme's word and the days left) and, in a season's
 *            last 14 days, the countdown. The pin rail and the big Tour Pass card are gone. It sits under the tag on a
 *            phone and top right on a desktop, over no door, and the page never scrolls sideways.
 *   SHEET    the pin sheet opens only from the bar: a popover under it on a desktop, the bottom sheet on a phone. Escape,
 *            a click outside and the close button shut it, and the focus goes back to the bar. Nothing opens by itself.
 *   HUBS     the door's glass button style stays on the doors: the hubs (also class ft-hub) wrap and keep their case.
 *   KEPT     the event pennant and the login gift note are still on the home.
 */
import { chromium } from 'playwright';

const HOST = process.env.HOST || 'http://localhost:8099';
let bad = 0;
const ok = (n, p, x) => { if (!p) bad++;
  console.log((p ? '  ok   ' : ' FAIL  ') + n + (x !== undefined ? '   ' + JSON.stringify(x).slice(0, 240) : '')); };
const head = (t) => console.log('\n' + t + '\n' + '-'.repeat(t.length));

// a player, staged in the page: signed in or not, and what they have going on
const STAGE = (o) => {
  sbUser = o.uid ? { id: o.uid, email: 'x@example.com' } : null;
  const never = function () { return { then: function () { return this; }, catch: function () { return this; } }; };
  sb = { from: function () { return { select: function () { return { eq: function () { return { limit: never, maybeSingle: never, single: never, order: function () { return { limit: never }; } }; }, order: function () { return { limit: never }; }, limit: never }; } }; }, rpc: never, functions: { invoke: never } };
  try { cloudPush = function () {}; } catch (e) {}
  localStorage.clear(); localStorage.setItem('bag_tour_done', 'true');
  for (let i = 1; i < 6; i++) localStorage.setItem(i === 1 ? 'bag_s1_launch_seen' : 'bag_s' + i + '_launch_seen', '1');
  if (o.uid) _walletCache = { paid: 0, lifePurchased: 0, lifeGranted: 0, tokens: 0, passActive: false, passPeriod: '' };
  if (o.career) { LS.set('bag_lastmode', 'career'); LS.set(acctKey('bag_careersave'), { year: o.career, career: { year: o.career }, slots: {}, name: S.name, look: S.look, ovr: 78, savedAt: Date.now() }); }
  if (o.draft) { LS.set('bag_lastmode', 'career'); const sl = {}; for (let i = 0; i < o.draft; i++) sl['s' + i] = { id: i }; LS.set(acctKey('bag_resume'), { slots: sl, name: S.name, look: S.look }); }
  const st = { v: 2, tours: {} };
  if (o.lv) { const best = {}; for (let i = 1; i < o.lv; i++) best[i] = 2; st.tours.main = { best, lv: o.lv }; }
  if (o.cur) st.cur = o.cur;
  if (o.lv || o.cur) localStorage.setItem(acctKey('bag_ppt_v1'), JSON.stringify(st));
  if (o.gift) LS.set(acctKey('bag_login_pend'), { day: todayKey(), n: 3, rew: loginReward(3) });
  window.__calls = [];
  startDailyChallenge = function () { window.__calls.push('play18'); };
  resumeCareer = function () { window.__calls.push('career'); };
  restoreResume = function () { window.__calls.push('draft'); };
  openPutt = function (x) { window.__calls.push('putt' + (x ? JSON.stringify(x) : '')); };
  S.overlay = null; S.ftSheetOpen = false; S.screen = 'title'; render();
  return true;
};
const READ = () => {
  const t = (q) => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; };
  const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { t: r.top, b: r.bottom, l: r.left, r: r.right }; };
  return { pro: t('.ft-door.pro .ft-play'), putt: t('.ft-door.putt .ft-play'), proHub: t('.ft-door.pro .ft-hub'), puttHub: t('.ft-door.putt .ft-hub'),
    kicker: document.querySelectorAll('.ft-dk,.ft-go').length, proChips: document.querySelectorAll('.ft-door.pro .ft-chip').length,
    puttChips: [].map.call(document.querySelectorAll('.ft-door.putt .ft-chip'), (e) => e.innerText.replace(/\s+/g, ' ').trim()),
    pins: t('.ft-today .ft-tdpins .ft-tdl'), tiles: document.querySelectorAll('.ft-today .ft-tdpins .ft-pf').length, nPins: ftPins().length,
    passK: t('.ft-today .ft-tdpass .ft-tdk'), passN: t('.ft-today .ft-tdpass .ft-tdn'), passS: t('.ft-today .ft-tdpass .ft-tds'),
    passV: t('.ft-today .ft-tdpass .ft-tdv'), passGo: t('.ft-today .ft-tdpass .ft-tdgo'), passBar: !!document.querySelector('.ft-today .ft-tdpass .ft-tdbar'),
    passFull: (() => { const p = document.querySelector('.ft-today .ft-tdpass'), t = document.querySelector('.ft-today'); return !!(p && t) && Math.abs(p.getBoundingClientRect().width - t.clientWidth) < 2; })(),
    passWant: (() => { const ex = passLootSummary('prem').cos.length; return { v: `Start at tier ${passBoostTiers()} · ${ex} winter exclusives · ${coinFmt(TOURPASS.coins)} coins · ${TOURPASS.packs} packs`, go: '$' + TOURPASS.usd.toFixed(2) + ' ›', ex }; })(),
    cdIn: !!document.querySelector('.ft-today > .ft-cd'), cdAny: document.querySelectorAll('.ft-cd').length,
    cdAfterPass: (() => { const c = document.querySelector('.ft-today > .ft-cd'); return !!(c && c.previousElementSibling && c.previousElementSibling.classList.contains('ft-tdpass')); })(),
    old: document.querySelectorAll('.ft-prail,.ft-ptrack,.ft-home > .ft-sheet,.ft-rcol > .ft-sheet').length,
    inTee: !!document.querySelector('.ft-tee > .ft-today'), inRcol: !!document.querySelector('.ft-rcol > .ft-today'),
    bar: box(document.querySelector('.ft-today')), fig: box(document.querySelector('.ft-fig')), doors: [].map.call(document.querySelectorAll('.ft-door'), box),
    pennant: t('.ft-tb .ft-pennant'), gift: t('.ft-giftnote'), sw: document.documentElement.scrollWidth, vw: innerWidth, vh: innerHeight,
    pop: document.querySelectorAll('.ft-pop').length, sheetbox: document.querySelectorAll('.ft-sheetbox').length, open: !!S.ftSheetOpen };
};
const hit = (a, c) => !!(a && c && a.l < c.r && a.r > c.l && a.t < c.b && a.b > c.t);

const b = await chromium.launch();
const errs = [];
const open = async (iso, w, h) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 600, hasTouch: w < 600 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.route(/supabase|googlesyndication|google-analytics|googletagmanager|jsdelivr|doubleclick|adservice/, (r) => r.abort());
  await page.addInitScript(() => { try { localStorage.setItem('bag_tour_done', 'true'); localStorage.setItem('bag_spooky_2026_seen', 'true'); } catch (e) {} });
  await page.clock.setSystemTime(new Date(iso));
  await page.goto(HOST + '/golf/index.html');
  await page.waitForFunction(() => typeof scrTitle === 'function' && typeof ftTodayBar === 'function' && !!document.querySelector('.ft-home'));
  await page.waitForTimeout(500);
  return page;
};
const stage = async (page, o) => { await page.evaluate(([f, o]) => eval('(' + f + ')')(o), [STAGE.toString(), o]); await page.waitForTimeout(250);
  await page.evaluate(() => { S.overlay = null; render(); }); await page.waitForTimeout(350); return page.evaluate(READ); };

try {
  head('nothing opens by itself');
  {
    const page = await open('2026-12-05T16:00:00Z', 1440, 900);
    await page.waitForTimeout(1500);
    const r = await page.evaluate(() => ({ open: !!S.ftSheetOpen, pop: document.querySelectorAll('.ft-pop,.ft-sheetbox').length, tour: !!document.getElementById('tourdim') }));
    ok('a fresh home has no pin sheet, popover or guided tour open', !r.open && r.pop === 0 && !r.tour, r);
    await page.context().close();
  }

  head('the doors say what they do');
  const CASES = [
    ['a guest', {}, 'PLAY 18 Today\'s course', 'PLAY Hole 1'],
    ['a new player', { uid: 'h-new' }, 'PLAY 18 Today\'s course', 'PLAY Hole 1'],
    ['a career in Year 3, Putt Putt on hole 23', { uid: 'h-mid', career: 3, lv: 23 }, 'CONTINUE Career · Year 3', 'CONTINUE Hole 23'],
    ['a draft five golfers in', { uid: 'h-draft', draft: 5 }, 'CONTINUE Your draft · 5 of 8', 'PLAY Hole 1'],
    ['a hole left half played on the main tour', { uid: 'h-cur', lv: 23, cur: { tid: 'main', n: 7, s: 2, b: [1, 2], t: 1 } }, 'PLAY 18 Today\'s course', 'CONTINUE Hole 7'],
    ['a hole left half played on the Members Tour', { uid: 'h-mb', lv: 23, cur: { tid: 'members', n: 4, s: 1, b: [1, 2], t: 1 } }, 'PLAY 18 Today\'s course', 'CONTINUE Members · Hole 4'],
    ['a broken half played hole (no ball)', { uid: 'h-bad', lv: 23, cur: { tid: 'main', n: 7 } }, 'PLAY 18 Today\'s course', 'CONTINUE Hole 23'],
  ];
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    const page = await open('2026-12-05T16:00:00Z', w, h);
    for (const [who, o, pro, putt] of CASES) {
      const r = await stage(page, o);
      ok(`${w}x${h}, ${who}: Pro Tour's button says "${pro}", Putt Putt's "${putt}"`, r.pro === pro && r.putt === putt, { pro: r.pro, putt: r.putt });
    }
    let r = await stage(page, { uid: 'h-mid', career: 3, lv: 23 });
    ok(`${w}x${h}: the glass buttons say Open Pro Tour and Open Putt Putt`, /^OPEN PRO TOUR$/i.test(r.proHub || '') && /^OPEN PUTT PUTT$/i.test(r.puttHub || ''), r);
    ok(`${w}x${h}: no door kicker or link; Pro Tour has no chips, Putt Putt only its hearts`, r.kicker === 0 && r.proChips === 0 && r.puttChips.length === 1 && /9\/9/.test(r.puttChips[0]), r);
    ok(`${w}x${h}: the doors sit inside the screen and the page never scrolls sideways`, r.sw === r.vw && r.doors.every((d) => d.l >= 0 && d.r <= r.vw && d.b <= r.vh), r);
    const go = await page.evaluate(() => { const out = {};
      document.querySelector('.ft-door.pro .ft-hub').click(); out.proHub = S.screen; S.screen = 'title'; render();
      document.querySelector('.ft-door.putt .ft-hub').click(); out.puttHub = S.screen; S.screen = 'title'; render();
      document.querySelector('.ft-door.pro .ft-dt').click(); out.proTitle = S.screen; S.screen = 'title'; render();
      document.querySelector('.ft-door.pro .ft-play').click(); document.querySelector('.ft-door.putt .ft-play').click(); out.calls = window.__calls.join(',');
      out.tab = [].map.call(document.querySelectorAll('.ft-door .ft-dbtn'), (e) => e.tabIndex).join(','); return out; });
    ok(`${w}x${h}: the glass buttons and the title open the hubs`, go.proHub === 'protour' && go.puttHub === 'putthub' && go.proTitle === 'protour', go);
    ok(`${w}x${h}: the gold buttons resume the career and open Putt Putt`, go.calls === 'career,putt', go);
    ok(`${w}x${h}: the keyboard skips the titles (play, then hub)`, go.tab === '-1,-1', go);
    r = await stage(page, {});
    await page.evaluate(() => document.querySelector('.ft-door.pro .ft-play').click());
    ok(`${w}x${h}: a guest's Play 18 starts today's round`, (await page.evaluate(() => window.__calls.join(','))) === 'play18');
    await page.context().close();
  }

  head('the hubs keep their own type (the glass button\'s look stays on the doors)');
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    const page = await open('2026-12-05T16:00:00Z', w, h);
    await stage(page, { uid: 'h-mid', career: 3, lv: 23 });
    const door = await page.evaluate(() => { const c = getComputedStyle(document.querySelector('.ft-door.pro .ft-hub')); return { ws: c.whiteSpace, tt: c.textTransform }; });
    ok(`${w}x${h}: the door's Open button is still one uppercase line`, door.ws === 'nowrap' && door.tt === 'uppercase', door);
    for (const scr of ['protour', 'putthub']) {
      const r = await page.evaluate((scr) => { ftGo(scr); const el = document.querySelector('.ft.ft-hub'); const c = el && getComputedStyle(el);
        const o = el ? { ws: c.whiteSpace, tt: c.textTransform, bw: c.borderTopWidth, ls: c.letterSpacing } : null; S.screen = 'title'; render(); return o; }, scr);
      ok(`${w}x${h}: the ${scr} screen wraps its text and keeps its case, with no frame round it`, r && r.ws !== 'nowrap' && r.tt === 'none' && r.bw === '0px', r);
    }
    await page.context().close();
  }

  head('the big screen: the home grows past 1440 x 900, and nothing smaller changes (the owner, 2026-12-10)');
  {
    const base = {};
    for (const [w, h, k] of [[1440, 900, 1], [1280, 720, 1], [1920, 1080, 1.2], [2000, 1226, 2000 / 1440 < 1226 / 900 ? 2000 / 1440 : 1226 / 900], [2560, 1440, 1.6], [3840, 2160, 1.75]]) {
      const page = await open('2026-12-05T16:00:00Z', w, h);
      const r = await stage(page, { uid: 'h-mid', career: 3, lv: 23 });
      const m = await page.evaluate(() => { const bx = (q) => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
        return { k: +getComputedStyle(document.documentElement).getPropertyValue('--ftk'), rcol: bx('.ft-rcol'), tag: bx('.ft-tag'), fig: bx('.ft-fig'), pro: bx('.ft-door.pro'), putt: bx('.ft-door.putt'), proA: bx('.ft-door.pro .ft-dacts'), puttA: bx('.ft-door.putt .ft-dacts') }; });
      if (w === 1440) Object.assign(base, m);
      ok(`${w}x${h}: the scale is ${k.toFixed(2)}`, Math.abs(m.k - k) < 0.002, m.k);
      if (k > 1) ok(`${w}x${h}: the Today bar, the doors and the tag are ${k.toFixed(2)} times their 1440 size`,
        ['rcol', 'pro', 'tag'].every((q) => Math.abs(m[q].w / base[q].w - k) < 0.02), { rcol: m.rcol.w, pro: m.pro.w, tag: m.tag.w, base: [base.rcol.w, base.pro.w, base.tag.w] });
      ok(`${w}x${h}: nothing overlaps, and everything is on screen`, !hit(m.rcol, m.putt) && !hit(m.tag, m.proA) && !hit(m.tag, m.puttA) && !hit(m.fig, m.proA) && !hit(m.fig, m.puttA) && !hit(m.rcol, m.fig)
        && [m.rcol, m.pro, m.putt, m.tag].every((b) => b.l >= 0 && b.r <= w && b.b <= h) && r.sw === r.vw, m);
      await page.context().close();
    }
  }

  head('the Today bar');
  for (const [w, h] of [[390, 844], [375, 667], [1440, 900]]) {
    const page = await open('2026-12-05T16:00:00Z', w, h);
    let r = await stage(page, { uid: 'h-mid', career: 3, lv: 23 });
    const desk = w > 900;
    ok(`${w}x${h}: one bar with the pins, "Today ${r.nPins ? '0/' + r.nPins : ''}", a tile a pin`, /^TODAY 0\/\d$/i.test(r.pins || '') && r.pins.endsWith('/' + r.nPins) && r.tiles === r.nPins, r);
    ok(`${w}x${h}: the Tour Pass in it says Season 3 · Winter, the next tier and the days left`, /^SEASON 3 · WINTER$/i.test(r.passK || '') && /^TOUR PASS$/i.test(r.passN || '') && /^[\d,]+ XP to tier \d+ · \d+ days left$/.test(r.passS || '') && r.passBar, r);
    // the owner, 2026-12-08: the pass back in full view, with what it holds (every number read from the page)
    ok(`${w}x${h}: the Tour Pass is the bar's full width, under the pins`, r.passFull, r.passFull);
    ok(`${w}x${h}: it says what the pass holds: "${r.passWant.v}", and its price`, r.passWant.ex === 22 && r.passV === r.passWant.v && r.passGo === r.passWant.go, { v: r.passV, go: r.passGo, want: r.passWant });
    ok(`${w}x${h}: the pin rail, the big Tour Pass card and the standing pin sheet are gone`, r.old === 0, r);
    ok(`${w}x${h}: it sits ${desk ? 'top right' : 'under the tag'}`, desk ? r.inRcol : r.inTee, r);
    ok(`${w}x${h}: over no door and clear of the golfer, inside the screen`, r.bar && !r.doors.some((d) => hit(r.bar, d)) && !hit(r.bar, r.fig) && r.bar.l >= 0 && r.bar.r <= r.vw && r.bar.b <= r.vh && r.sw === r.vw, r);
    ok(`${w}x${h}: the event pennant is still on the top bar`, /Winter Classic/.test(r.pennant || ''), r.pennant);
    const pass = await page.evaluate(() => { document.querySelector('.ft-today .ft-tdpass').click(); const o = S.overlay; S.overlay = null; render(); return o; });
    ok(`${w}x${h}: the Tour Pass opens the pass`, pass === 'tourpass', pass);
    r = await stage(page, {});
    ok(`${w}x${h}: a guest's pass says sign in, the days left and what it holds`, /^Sign in to climb · \d+ days left$/.test(r.passS || '') && !r.passBar && /exclusives/.test(r.passV || ''), { s: r.passS, v: r.passV });
    r = await stage(page, { uid: 'h-gift', gift: true });
    ok(`${w}x${h}: the login gift note is still on the home`, /day 3 gift is here/i.test(r.gift || ''), r.gift);
    ok(`${w}x${h}: ...and over no door${desk ? '' : ' or the bar'}`, r.gift && await page.evaluate(([desk]) => { const g = document.querySelector('.ft-giftnote').getBoundingClientRect(), bx = document.querySelector('.ft-today').getBoundingClientRect();
      const hit = (a, c) => a.left < c.right && a.right > c.left && a.top < c.bottom && a.bottom > c.top;
      return ![].some.call(document.querySelectorAll('.ft-door'), (d) => hit(g, d.getBoundingClientRect())) && (desk || !hit(g, bx)); }, [desk]));
    await page.context().close();
  }
  {
    const page = await open('2026-12-01T16:00:00Z', 390, 844);
    let r = await stage(page, { uid: 'h-mid', career: 3, lv: 23 });
    ok('Dec 1 (Season 2\'s last days): the countdown is the bar\'s footer, under the Tour Pass, and only there', r.cdIn && r.cdAfterPass && r.cdAny === 1, r);
    ok('...and the bar still sits over no door', r.bar && !r.doors.some((d) => hit(r.bar, d)), r);
    const o = await page.evaluate(() => { document.querySelector('.ft-today .ft-cd').click(); const x = S.overlay; S.overlay = null; render(); return x; });
    ok('...and it opens the Tour Pass', o === 'tourpass', o);
    await page.context().close();
  }

  head('the pin sheet: a popover on a desktop, the bottom sheet on a phone');
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const page = await open('2026-12-05T16:00:00Z', w, h);
    const desk = w > 900;
    await stage(page, { uid: 'h-mid', career: 3, lv: 23 });
    await page.click('.ft-today .ft-tdpins'); await page.waitForTimeout(250);
    let r = await page.evaluate(() => { const p = document.querySelector('.ft-pop, .ft-sheetbox'), rr = p && p.getBoundingClientRect();
      return { pop: document.querySelectorAll('.ft-pop').length, box: document.querySelectorAll('.ft-sheetbox').length, rows: document.querySelectorAll('.ft-pop .ft-prow, .ft-sheetbox .ft-prow').length, n: ftPins().length,
        inCol: !!document.querySelector('.ft-rcol > .ft-pop'), focus: document.activeElement && document.activeElement.className, exp: document.querySelector('.ft-tdpins').getAttribute('aria-expanded'),
        on: rr ? rr.top >= 0 && rr.bottom <= innerHeight && rr.left >= 0 && rr.right <= innerWidth : false }; });
    ok(`${w}x${h}: the pins open ${desk ? 'a popover under the bar' : 'the bottom sheet'}, every pin in it, on screen`,
      (desk ? r.pop === 1 && r.box === 0 && r.inCol : r.box === 1 && r.pop === 0) && r.rows === r.n && r.on && r.exp === 'true', r);
    ok(`${w}x${h}: the sheet takes the focus`, /ft-pop|ft-sheetbox/.test(r.focus || ''), r.focus);
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    r = await page.evaluate(() => ({ open: !!S.ftSheetOpen, n: document.querySelectorAll('.ft-pop,.ft-sheetbox').length, focus: document.activeElement && document.activeElement.className }));
    ok(`${w}x${h}: Escape closes it and hands the focus back to the pins`, !r.open && r.n === 0 && /ft-tdpins/.test(r.focus || ''), r);
    await page.click('.ft-today .ft-tdpins'); await page.waitForTimeout(250);
    if (desk) { await page.mouse.click(300, 300); } else { await page.mouse.click(195, 60); }
    await page.waitForTimeout(200);
    ok(`${w}x${h}: a click outside closes it`, (await page.evaluate(() => !S.ftSheetOpen && !document.querySelector('.ft-pop,.ft-sheetbox'))));
    if (desk) { await page.click('.ft-today .ft-tdpins'); await page.waitForTimeout(250); await page.click('.ft-pop .ft-popc'); await page.waitForTimeout(200);
      ok(`${w}x${h}: the close button closes it`, (await page.evaluate(() => !S.ftSheetOpen && !document.querySelector('.ft-pop')))); }
    await page.click('.ft-today .ft-tdpins'); await page.waitForTimeout(250);
    const go = await page.evaluate(() => { const r0 = document.querySelector('.ft-pop .ft-prow, .ft-sheetbox .ft-prow'); r0.click(); return { open: !!S.ftSheetOpen, calls: window.__calls.join(',') }; });
    ok(`${w}x${h}: a pin does its thing and the sheet closes`, !go.open && go.calls === 'play18', go);
    await page.context().close();
  }

  head('Oct 10 and a desktop: the doors and the bar in an ordinary season');
  {
    const page = await open('2026-10-10T16:00:00Z', 1440, 900);
    const r = await stage(page, { uid: 'h-mid', career: 3, lv: 23 });
    ok('the Tour Pass says Season 2 · Hallows', /^SEASON 2 · HALLOWS$/i.test(r.passK || ''), r.passK);
    ok('the bar is top right, over no door', r.inRcol && !r.doors.some((d) => hit(r.bar, d)), r);
    await page.context().close();
  }

  head('page errors');
  ok('none', errs.length === 0, errs.slice(0, 3));
} finally { await b.close(); }
console.log(bad ? `\n${bad} FAILED` : '\nall passed');
process.exit(bad ? 1 : 0);
