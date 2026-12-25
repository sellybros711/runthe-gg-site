/* The golf home, on the tee (the owner's pick of 2026-12-23): the logo, the two ways in, the golfer, and where everything else lives.
 *
 *   (nohup python3 -m http.server 8099 &)
 *   node golf/check-home.mjs
 *
 *   DOORS    PRO TOUR opens the Pro Tour hub and PUTT PUTT the Putt Putt hub, by a click, a tap and the keyboard, on a phone,
 *            a phone held sideways and a desktop, whatever the player has going on (the owner, 2026-12-25). Each is one target,
 *            and nothing on the home's face starts a round. The small line only says where he is: today's course, the
 *            career's year, the draft or the hole he is on. Putt Putt names the hole left half played, on whichever tour,
 *            before the next hole, and its lives are in its button. The hub it opens names the same hole on its Play button.
 *   TODAY    the today button counts the pins ("0/4") and opens the Today sheet: the bag tag, every pin, the pass card with
 *            what it holds, its price and the days left. The pass is also sold on the home itself: the ticket on a desktop, the
 *            tab bar's Pass button on a phone, each with the tier and the price.
 *   SHEET    opens only from its button: a popover under it on a desktop, the bottom sheet on a phone. Escape, a click
 *            outside and the close button shut it, and the focus goes back. Nothing opens by itself.
 *   FIT      the logo, then the two buttons, then the golfer, in that order, and nothing touches anything: every phone size,
 *            sideways with and without a notch, and every desktop up to an ultrawide, with the gift, the pass, the countdown,
 *            the welcome back card, a guest, and the bottom ad banner landing AFTER the home is drawn, then closing.
 *            The far clubhouse is never under a control.
 *   VIEW     the picture follows the season, its Christmas dress and the player's Putt Putt world, a world with no picture
 *            shows the Clubhouse, and only the player's own season and world are fetched, under 350 KB on a phone.
 *   ME       the Me page's eight tiles each show the item worn, drawn, within a few seconds, whether the 3D pictures' worker
 *            is still starting or already up (a tile that dropped its data-g3d ticket stayed blank for good).
 *   KEPT     the event pennant, the login gift that waits to be claimed, the big screen's scale, the dock's doors.
 */
import { chromium } from 'playwright';
import { existsSync, statSync } from 'node:fs';

const HOST = process.env.HOST || 'http://localhost:8099';
let bad = 0;
// ONLY="phone held" runs the parts whose title matches; LOUD=1 prints every reading
const ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null, part = (t) => (!ONLY || ONLY.test(t)) && (head(t), true);
const ok = (n, p, x) => { if (!p) bad++;
  console.log((p ? '  ok   ' : ' FAIL  ') + n + (x !== undefined && (!p || process.env.LOUD) ? '   ' + JSON.stringify(x).slice(0, 700) : '')); };
const head = (t) => console.log('\n' + t + '\n' + '-'.repeat(t.length));

// a player, staged in the page: signed in or not, and what they have going on
const STAGE = (o) => {
  sbUser = o.uid ? { id: o.uid, email: 'x@example.com' } : null;
  const never = function () { return { then: function () { return this; }, catch: function () { return this; } }; };
  sb = { from: function () { return { select: function () { return { eq: function () { return { limit: never, maybeSingle: never, single: never, order: function () { return { limit: never }; } }; }, order: function () { return { limit: never }; }, limit: never }; } }; }, rpc: never, functions: { invoke: never }, auth: { getSession: never } };
  try { cloudPush = function () {}; } catch (e) {}
  localStorage.clear(); localStorage.setItem('bag_tour_done', 'true');
  for (let i = 1; i < 6; i++) localStorage.setItem(i === 1 ? 'bag_s1_launch_seen' : 'bag_s' + i + '_launch_seen', '1');
  if (o.uid) _walletCache = { paid: 0, lifePurchased: 0, lifeGranted: 0, tokens: 0, passActive: !!o.pro, passPeriod: '' };
  if (o.pro) walletStale = () => false;
  _passHist = o.back ? ['S' + (passSeason().n - 1)] : []; _passHistUid = o.uid || null;
  if (o.name) S.name = o.name;
  if (o.pro) { const ps = passState(); ps.xp = passXpForTier(20); LS.set(acctKey('bag_tourpass'), ps); }
  if (o.career) { LS.set('bag_lastmode', 'career'); LS.set(acctKey('bag_careersave'), { year: o.career, career: { year: o.career }, slots: {}, name: S.name, look: S.look, ovr: 78, savedAt: Date.now() }); }
  if (o.draft) { LS.set('bag_lastmode', 'career'); const sl = {}; for (let i = 0; i < o.draft; i++) sl['s' + i] = { id: i }; LS.set(acctKey('bag_resume'), { slots: sl, name: S.name, look: S.look }); }
  const st = { v: 2, tours: {} };
  if (o.lv) { const best = {}; for (let i = 1; i < o.lv; i++) best[i] = o.stars || 2; st.tours.main = { best, lv: o.lv }; }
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
// what the home says, read off the page
const READ = () => {
  const t = (q) => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, aria = (q) => { const e = document.querySelector(q); return e ? e.getAttribute('aria-label') : null; };
  return { pro: aria('.ft-door.pro .ft-play'), putt: aria('.ft-door.putt .ft-play'), proLine: t('.ft-door.pro small'), puttLine: t('.ft-door.putt small'), lives: t('.ft-door.putt .ft-play .ft-lives'),
    names: [].map.call(document.querySelectorAll('.ft-door .ft-dt'), (e) => { const r = e.getBoundingClientRect(); return [e.textContent, Math.round(r.top), Math.round(r.height)]; }),
    pins: t('.ft-tdpins .fth-n'), pinsAria: aria('.ft-tdpins'), nPins: ftPins().length, ticket: t('.fth-pass'), ticketAria: aria('.fth-pass'), fab: t('#rttnav [data-nav="pass"] .nf-lab'), fabTier: t('#rttnav [data-nav="pass"] .nf-tier'), fabAria: aria('#rttnav [data-nav="pass"]'),
    price: '$' + TOURPASS.usd.toFixed(2), pennant: t('.ft-pennant'), gift: aria('.ft-giftnote'), giftUp: !!document.querySelector('.ft-giftnote.claim .fth-dot'), cd: document.querySelectorAll('.fth-notes > .ft-cd').length, cdAny: document.querySelectorAll('.ft-cd').length,
    course: DAILY_COURSES[dailyCourseKey(todayKey())].v, sw: document.documentElement.scrollWidth, vw: innerWidth, open: !!S.ftSheetOpen }; };
// the pass card, inside the Today sheet
const PASS = () => { S.overlay = null; S.ftSheetOpen = true; render(); const t = (q) => { const e = document.querySelector('.fth-sheet .ft-tdpass ' + q); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, p = document.querySelector('.fth-sheet .ft-tdpass');
  const ex = passLootSummary('prem').cos.length, r = { k: t('.ft-tdk'), n: t('.ft-tdn'), s: t('.ft-tds'), v: t('.ft-tdv'), go: t('.ft-tdgo'), bar: !!(p && p.querySelector('.ft-tdbar')), full: !!p && Math.abs(p.getBoundingClientRect().width - document.querySelector('.fth-sheet .ft-sheet').clientWidth) < 2, tag: !!document.querySelector('.fth-sheet .ft-tag .ft-nm'),
    ex, wantV: `Start at tier ${passBoostTiers()} · ${ex} winter exclusives · ${coinFmt(TOURPASS.coins)} coins · ${TOURPASS.packs} packs`, wantGo: '$' + TOURPASS.usd.toFixed(2) + ' ›' };
  if (p) p.click(); r.opens = S.overlay; r.shut = !S.ftSheetOpen; S.overlay = null; S.ftSheetOpen = false; render(); return r; };
/* The layout, measured. Everything a player presses or reads, in pairs: nothing on anything, nothing off the screen, under a notch,
   the tab bar or its raised Pass button. The golfer is his body, not the shadow he stands on. */
const FIT = ([il, ir]) => {
  const home = document.querySelector('.ft-home'), R = (e) => { const r = e.getBoundingClientRect(); return { t: r.top, b: r.bottom, l: r.left, r: r.right, w: r.width, h: r.height }; };
  const seen = (q) => [].filter.call(home.querySelectorAll(q), (e) => { const r = e.getBoundingClientRect(); return r.width && r.height && getComputedStyle(e).visibility !== 'hidden'; });
  const bx = []; const put = (n, q) => seen(q).forEach((e, i) => bx.push([n + (i ? i : ''), R(e), e]));
  put('logo', '.fth-logo'); put('pro', '.ft-door.pro'); put('putt', '.ft-door.putt'); put('top', '.fth-tb > *:not(.ft-sp)'); put('dock', '.fth-dock'); put('note', '.fth-notes > *'); put('bag', '.fth-bag');
  const img = seen('.ft-fig .pxfigsm')[0], f = img && R(home.querySelector('.ft-fig')); if (f) { const c = f.h / (img.naturalHeight || 171); bx.push(['golfer', { ...f, b: f.b - 12 * c, l: f.l + f.w * .16, r: f.r - f.w * .16 }]); }
  const hit = (a, c) => a.l < c.r - .5 && a.r > c.l + .5 && a.t < c.b - .5 && a.b > c.t + .5, over = [], off = [], small = [], cut = [];
  const bar = document.querySelector('#rttnav'), barOn = bar && getComputedStyle(bar).display !== 'none', nav = barOn ? R(bar) : null, disc = barOn && bar.querySelector('.nf-disc') ? R(bar.querySelector('.nf-disc')) : null;
  const ad = document.querySelector('[data-ad-zone="sticky"]'), foot = nav ? nav.t : ad && ad.offsetHeight ? R(ad).t : innerHeight;
  bx.forEach(([n, a], i) => { bx.slice(i + 1).forEach(([m, c]) => { if (hit(a, c)) over.push(n + ' on ' + m); });
    if (a.t < -.5 || a.b > foot + .5 || a.l < il - .5 || a.r > innerWidth - ir + .5 || (disc && hit(a, disc))) off.push(n); });
  seen('.fth-tb > button,.ft-door .ft-play,.fth-dock button,.ft-cbbuy,.ft-cbtop,.ft-cbx,.ft-cd').forEach((e) => { const r = R(e); const h = r.h, w = r.w; if (h < 43.5 || w < 43.5) small.push((e.className || e.textContent) + ' ' + Math.round(w) + 'x' + Math.round(h)); });
  seen('.ft-door small,.ft-door .ft-pl,.ft-door .fth-cut,.ft-door .ft-dt,.ft-pennant,.ft-cd,.ft-cb,.ft-cbtop,.ft-cbbuy,.fth-chip,.fth-coins,.fth-pass').forEach((e) => { if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') cut.push(e.className || e.textContent); });
  seen('.ft-door').forEach((d) => { const b = R(d.querySelector('.ft-play')), h = d.querySelector('.ft-chev'), rt = h ? R(h).l : b.r; d.querySelectorAll('.ft-dt,small,.ft-lives').forEach((e) => { const r = document.createRange(); r.selectNodeContents(e); const x = r.getBoundingClientRect(), y = e.getBoundingClientRect(); if (x.right > rt + .5 || y.bottom > b.b || y.top < b.t || x.left < b.l) cut.push('words out of ' + d.dataset.side); }); });
  // the order down the screen: the top row, the logo, the buttons, the golfer. Sideways he stands beside them
  const g = (n) => (bx.find((x) => x[0] === n) || [])[1], L = g('logo'), P = g('pro'), Q = g('putt'), G = g('golfer'), top = R(home.querySelector('.fth-tb')), land = home.classList.contains('fth-l');
  const order = !!((L || (land && ad && ad.offsetHeight)) && P && G) && (!L || L.b <= P.t) && Math.abs(P.t - (Q || P).t) < 1 && Math.abs(P.w - (Q || P).w) < 1 && (land ? (L || P).t >= top.b - 1 && G.l > (Q || P).r : G.t >= P.b && (home.classList.contains('fth-d') || L.t >= top.b));
  // the far clubhouse: on the screen, under no control, and not hidden behind him
  const m = /translate\(([-\d.]+)px, ?([-\d.]+)px\) scale\(([\d.]+)\)/.exec(home.querySelector('.fth-cam').style.transform), C = FTH_AT[land || home.classList.contains('fth-d') ? 'd' : 'p'].club, club = { l: +m[1] + C[0] * m[3], t: +m[2] + C[1] * m[3], r: +m[1] + C[2] * m[3], b: +m[2] + C[3] * m[3] };
  const clubBy = bx.filter(([n, a]) => !/golfer|bag/.test(n) && !(land && /^top/.test(n)) && hit(a, club)).map((x) => x[0]), hid = G ? Math.max(0, Math.min(club.r, G.r) - Math.max(club.l, G.l)) / (club.r - club.l) : 0;
  const se = document.scrollingElement;
  return { over, off, small, cut, order, golfer: G ? Math.round(G.h) : 0, clubBy, clubOn: land || (club.r <= innerWidth + 6 && club.t >= 0), hid: +hid.toFixed(2), scroll: se.scrollWidth > innerWidth || (se.scrollTop > 0), has: ['.ft-giftnote.claim', '.ft-cb', '.ft-cd', '.ft-pennant'].filter((q) => seen(q).length).join(' '),
    ad: ad ? ad.offsetHeight : 0, cls: home.className.replace(/ ?fth-n\d/g, ''), view: home.dataset.view, world: (home.querySelector('.fth-cam') || { dataset: {} }).dataset.world }; };
const fine = (r) => !r.over.length && !r.off.length && !r.small.length && !r.cut.length && r.order && !r.clubBy.length && r.clubOn && r.hid <= .35 && !r.scroll;
const AD = () => { golfAds(); const i = document.querySelector('[data-ad-zone="sticky"] ins'); if (!i) return false; i.setAttribute('data-ad-status', 'filled'); return true; };   // the network is blocked here: the real strip, at its real size, marked filled by hand
const hit = (a, c) => !!(a && c && a.l < c.r && a.r > c.l && a.t < c.b && a.b > c.t);

// unhinted type, so words are the same width on every machine (a runner's hinting rounds each letter to a whole pixel,
// and the name tag then does not scale by exactly --ftk)
const b = await chromium.launch({ args: ['--font-render-hinting=none'] });
const errs = [];
const open = async (iso, w, h, insets, phone = w < 600) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: phone, hasTouch: phone });
  const page = await ctx.newPage();
  if (insets) await (await ctx.newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets });
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.route(/supabase|googlesyndication|google-analytics|googletagmanager|jsdelivr|doubleclick|adservice/, (r) => r.abort());
  await page.addInitScript(() => { try { localStorage.setItem('bag_tour_done', 'true'); localStorage.setItem('bag_spooky_2026_seen', 'true'); } catch (e) {} });
  await page.clock.setSystemTime(new Date(iso));
  await page.goto(HOST + '/golf/index.html');
  await page.waitForFunction(() => typeof scrTitle === 'function' && typeof fthPlace === 'function' && !!document.querySelector('.ft-home'));
  await page.waitForTimeout(500);
  return page;
};
const stage = async (page, o) => { await page.evaluate(([f, o]) => eval('(' + f + ')')(o), [STAGE.toString(), o]); await page.waitForTimeout(250);
  await page.evaluate(() => { S.overlay = null; render(); }); await page.waitForTimeout(350); return page.evaluate(READ); };


try {
  if (part('nothing opens by itself')) for (const [w, h] of [[1440, 900], [390, 844]]) {
    const page = await open('2026-12-05T16:00:00Z', w, h);
    await page.waitForTimeout(1500);
    const r = await page.evaluate(() => ({ open: !!S.ftSheetOpen, pop: document.querySelectorAll('.ft-pop,.ft-sheetbox').length, tour: !!document.getElementById('tourdim'), ov: S.overlay }));
    ok(`${w}x${h}: a fresh home has no sheet, popover, overlay or guided tour open`, !r.open && r.pop === 0 && !r.tour && !r.ov, r);
    await page.context().close();
  }

  if (part('the two ways in say where he is, and open their hubs')) {
  const CRS = '@course';
  const CASES = [
    ['a guest', {}, 'Today: ' + CRS, 'The Clubhouse, Hole 1. 9 of 9 lives', ['Today: ' + CRS, 'The Clubhouse · Hole 1 9/9'], ['Today: ' + CRS, 'Hole 1 9/9']],
    ['a new player', { uid: 'h-new' }, 'Today: ' + CRS, 'The Clubhouse, Hole 1. 9 of 9 lives', ['Today: ' + CRS, 'The Clubhouse · Hole 1 9/9'], ['Today: ' + CRS, 'Hole 1 9/9']],
    ['a career in Year 3, Putt Putt on hole 23', { uid: 'h-mid', career: 3, lv: 23 }, 'Career · Year 3', 'Schoolyard, Hole 23. 9 of 9 lives', ['Career · Year 3', 'Schoolyard · Hole 23 9/9'], ['Career · Year 3', 'Hole 23 9/9']],
    ['a draft five golfers in', { uid: 'h-draft', draft: 5 }, 'Your draft · 5 of 8', 'The Clubhouse, Hole 1. 9 of 9 lives', ['Your draft · 5 of 8', 'The Clubhouse · Hole 1 9/9'], ['Your draft · 5 of 8', 'Hole 1 9/9']],
    ['a hole left half played on the main tour', { uid: 'h-cur', lv: 23, cur: { tid: 'main', n: 7, s: 2, b: [1, 2], t: 1 } }, 'Today: ' + CRS, 'The Clubhouse, Hole 7. 9 of 9 lives', ['Today: ' + CRS, 'The Clubhouse · Hole 7 9/9'], ['Today: ' + CRS, 'Hole 7 9/9']],
    ['a hole left half played on the Members Tour', { uid: 'h-mb', lv: 23, cur: { tid: 'members', n: 4, s: 1, b: [1, 2], t: 1 } }, 'Today: ' + CRS, 'Members · Hole 4. 9 of 9 lives', ['Today: ' + CRS, 'Members · Hole 4 9/9'], ['Today: ' + CRS, /^Members · (Hole )?4 9\/9$/]],
    ['a broken half played hole (no ball)', { uid: 'h-bad', lv: 23, cur: { tid: 'main', n: 7 } }, 'Today: ' + CRS, 'Schoolyard, Hole 23. 9 of 9 lives', ['Today: ' + CRS, 'Schoolyard · Hole 23 9/9'], ['Today: ' + CRS, 'Hole 23 9/9']],
  ];
  for (const [w, h] of [[390, 844], [844, 390], [1440, 900]]) {
    const page = await open('2026-12-05T16:00:00Z', w, h, null, w < 900), desk = w > 900;
    for (const [who, o, pro, putt, dl, pl] of CASES) {
      const r = await stage(page, o), line = desk ? dl : pl, same = (got, want) => want instanceof RegExp ? want.test(got) : got === want || (want.includes(CRS) && (got === 'Today\'s course' || (r.course.startsWith(got.replace(/^Today: /, '')) && got.replace(/^Today: /, '').length > 3)));
      ok(`${w}x${h}, ${who}: the buttons say "${pro.replace(CRS, r.course)}" and "${putt}", and show it`, r.pro === 'Pro Tour. ' + pro.replace(CRS, r.course) && r.putt === 'Putt Putt. ' + putt && same(r.proLine, line[0]) && same(r.puttLine, line[1]), r);
    }
    let r = await stage(page, { uid: 'h-mid', career: 3, lv: 23 });
    ok(`${w}x${h}: PRO TOUR and PUTT PUTT share a line and a size, with the lives in Putt Putt's button`, r.names.length === 2 && /^Pro Tour$/.test(r.names[0][0]) && /^Putt Putt/.test(r.names[1][0]) && r.names[0][1] === r.names[1][1] && r.names[0][2] === r.names[1][2] && r.lives === '9/9' && r.sw === r.vw, r);
    // every state, pressed for real: the hub, and no round
    const wrong = [], OUT = () => { const was = RTT_PUTT.summary; window.__was = was; RTT_PUTT.summary = (h) => Object.assign(was(h), { lives: 0, refillAt: Date.now() + 36e5 }); render(); };
    for (const [who, o] of [...CASES, ['out of lives', { uid: 'h-out', lv: 23, out: true }]]) for (const [side, scr] of [['pro', 'protour'], ['putt', 'putthub']]) for (const how of ['press', 'Enter', 'Space']) {
      await stage(page, o); if (o.out) await page.evaluate(OUT); const q = '.ft-door.' + side + ' .ft-play';
      const said = await page.evaluate(() => [typeof track === 'function' && (window.__ev = [], window.__tr = window.__tr || track, track = function (n) { window.__ev.push(n); }) && 1, document.querySelector('.ft-door.putt .ft-lives').innerText.trim()]);
      if (how === 'press') { const at = await page.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return [r.right - 14, r.top + r.height / 2]; }, q); desk ? await page.mouse.click(...at) : await page.touchscreen.tap(...at); } else { await page.focus(q); await page.keyboard.press(how); }
      await page.waitForTimeout(60);
      const r = await page.evaluate(() => { const o = { scr: S.screen, ov: S.overlay, calls: window.__calls.join(), hub: !!document.querySelector('.ft-' + S.screen), pt: !!document.querySelector('.pt-ov'), ev: window.__ev.filter((n) => /^(home|protour|putthub|putt)_/.test(n)).join() }; track = window.__tr; if (window.__was) { RTT_PUTT.summary = window.__was; window.__was = null; } return o; });
      if (r.scr !== scr || r.ov || r.calls || !r.hub || r.pt || r.ev !== 'home_open_' + scr || (o.out && !/^0\//.test(said[1]))) wrong.push([who, side, how, r, said]);
    }
    ok(`${w}x${h}: PRO TOUR opens the Pro Tour hub and PUTT PUTT the Putt Putt hub, by a ${desk ? 'click' : 'tap'} (at the button's end), Enter and Space, in all ${CASES.length + 1} states, and no round starts`, !wrong.length, wrong.slice(0, 3));
    const apart = [];
    for (const [who, o, , putt] of CASES) { await stage(page, o); await page.evaluate(() => document.querySelector('.ft-door.putt .ft-play').click()); await page.waitForTimeout(60);
      const n = /Hole (\d+)/.exec(putt)[1], half = !!(o.cur && o.cur.b), said = await page.evaluate(() => document.querySelector('.pph-go b').textContent); if (said !== (half ? 'Continue' : 'Play') + ' hole ' + n) apart.push([who, putt, said]); }
    ok(`${w}x${h}: the hub's Play button names the hole the home names, "Continue" when it was left half played`, !apart.length, apart);
    await stage(page, { uid: 'h-mid', career: 3, lv: 23 });
    const go = await page.evaluate((desk) => { const out = {}, home = () => { S.overlay = null; S.screen = 'title'; render(); };
      out.one = [].map.call(document.querySelectorAll('.ft-door'), (d) => d.querySelectorAll('button,a,[tabindex],[role="button"]').length + ' ' + d.querySelector('button').tabIndex + ' ' + d.querySelectorAll('.ft-chev').length).join();
      if (!desk) { const tab = (n) => document.querySelector('#rttnav [data-nav="' + n + '"]').click(); tab('protour'); out.tabs = S.screen; home(); tab('putthub'); out.tabs += ' ' + S.screen; home(); }
      // everything else on the home's face, pressed one by one: none of it starts a round either
      const n = document.querySelectorAll('.ft-home button').length; for (let i = 0; i < n; i++) { const e = document.querySelectorAll('.ft-home button')[i]; if (e && !e.matches('.ft-cbbuy')) e.click(); S.ftSheetOpen = false; S.setupEdit = false; home(); } out.n = n; out.calls = window.__calls.join();
      document.querySelector('.ft-fig').click(); out.fig = S.screen + ' ' + S.setupCat; home(); document.querySelector('.fth-bag').click(); out.bag = S.screen + ' ' + S.setupCat; home();
      document.querySelector('.fth-rb').click(); out.menu = S.overlay; home(); document.querySelector('.fth-coins').click(); out.coins = S.overlay + ' ' + S.shopSec; home(); return out; }, desk);
    ok(`${w}x${h}: each big button is one target${desk ? ', its arrow only a picture' : ', and the tab bar opens the same hubs'}`, go.one === (desk ? '1 0 1,1 0 1' : '1 0 0,1 0 0') && (desk || go.tabs === 'protour putthub'), go);
    ok(`${w}x${h}: nothing on the home's face starts a round`, go.n > 5 && go.calls === '', go);
    ok(`${w}x${h}: the golfer opens his closet, the bag his clubs, and the menu and the coins their pages`, go.fig === 'setup shirt' && go.bag === 'setup club' && go.menu === 'menu' && go.coins === 'shop packs', go);
    if (desk) {
      const d = await page.evaluate(() => { const out = {}; for (const [k, f] of [['closet', () => S.screen + (S.setupEdit ? ' ' + S.setupCat : '')], ['clubs', () => S.screen + ' ' + S.setupCat], ['shop', () => S.overlay], ['leaders', () => S.overlay], ['me', () => S.screen]]) { document.querySelector('.fth-dock .fth-' + k).click(); out[k] = f(); S.overlay = null; S.setupEdit = false; S.screen = 'title'; render(); }
        out.words = [].map.call(document.querySelectorAll('.fth-dock b'), (e) => e.textContent).join(); return out; });
      ok(`${w}x${h}: the dock's five say what they are and go there`, d.words === 'Closet,Clubs,Shop,Leaders,Me' && d.closet === 'setup shirt' && d.clubs === 'setup club' && d.shop === 'shop' && d.leaders === 'leaderboard' && d.me === 'me', d);
      // the arrow keys start on the Pro Tour button and can reach every control on the home, and Enter presses it
      const keys = await page.evaluate(() => { document.activeElement && document.activeElement.blur(); const all = [...document.querySelectorAll('.ft button')].filter((e) => e.getBoundingClientRect().width > 4), press = (k) => window.dispatchEvent(new KeyboardEvent('keydown', { key: k })), got = new Set(); press('ArrowDown'); const first = document.activeElement.className;
        const q = [document.activeElement]; got.add(q[0]); while (q.length) { const at = q.shift(); for (const k of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) { at.focus(); press(k); const n = document.activeElement; if (!got.has(n)) { got.add(n); q.push(n); } } }
        return { first, missed: all.filter((e) => !got.has(e)).map((e) => e.className) }; });
      ok(`${w}x${h}: the arrow keys start on Pro Tour and reach every control`, keys.first === 'ft-play' && !keys.missed.length, keys);
    }
    await page.context().close();
  }

  }

  if (part('the Me page: every worn item has its picture')) for (const [w, h] of [[390, 844], [1440, 900]]) for (const warm of [false, true]) {
    const page = await open('2026-12-05T16:00:00Z', w, h);
    if (warm) await page.waitForFunction(() => _g3wState === 2, null, { timeout: 30000 });
    await stage(page, { uid: 'h-me' });
    await page.evaluate(() => { S.look = Object.assign({}, DEFLOOK, { cap: true, hatStyle: 'santa', eyewear: 'goggles', top: 'santacoat', leg: 'santatrousers', club: 'candycane', ball: 'snowball', cleats: Object.keys(PXG_CLEATS)[0] });
      S.overlay = null; S.screen = 'me'; render(); });
    // a tile counts once its picture has loaded and paints a fair share of its own box, so a clear 1 by 1 blank never does
    const tiles = () => page.evaluate(() => [].map.call(document.querySelectorAll('.ft-mescr .ft-slot'), (e) => { const im = e.querySelector('img'), out = { slot: e.getAttribute('aria-label'), n: 0 };
      if (!im || !im.complete || im.naturalWidth < 8) return out;
      const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) out.n++; return out; }));
    let r = []; for (let t = 0; t < 40; t++) { r = await tiles(); if (r.length === 8 && r.every((x) => x.n > 60)) break; await page.waitForTimeout(200); }
    ok(`${w}x${h}, worker ${warm ? 'ready' : 'still starting'}: all eight tiles are drawn, with no scroll or tap`, r.length === 8 && r.every((x) => x.n > 60), r);
    await page.context().close();
  }

  if (part('every course fits the Pro Tour button')) for (const [w, h] of [[360, 640], [390, 844], [667, 375], [900, 600], [1440, 900]]) {
    const page = await open('2026-12-05T16:00:00Z', w, h, null, w < 900); await stage(page, {});
    const r = await page.evaluate(() => { const was = dailyCourseKey, cut = [], bare = [], keys = Object.keys(DAILY_COURSES); for (const k of keys) { dailyCourseKey = () => k; render(); const e = document.querySelector('.ft-door.pro small'), t = e.innerText.replace(/\s+/g, ' ').trim(), n = t.replace(/^Today: /, '');
      if (e.scrollWidth > e.clientWidth + 1 || [].some.call(e.querySelectorAll('.fth-cut'), (c) => c.scrollWidth > c.clientWidth + 1)) cut.push(t); if (!DAILY_COURSES[k].v.startsWith(n)) bare.push(t); } dailyCourseKey = was; return { n: keys.length, cut, bare }; });
    ok(`${w}x${h}: all ${r.n} courses, none cut, and nearly all by name`, r.n > 50 && !r.cut.length && r.bare.length <= 4 && r.bare.every((t) => t === "Today's course"), r);
    await page.context().close();
  }

  // what the big buttons used to start is one tap further in: the hub's gold button (openPutt and the rest are STAGE's)
  if (part('the round is on the hub')) for (const [w, h] of [[390, 844], [844, 390], [1440, 900]]) {
    const page = await open('2026-12-05T16:00:00Z', w, h, null, w < 900);
    for (const [who, o, want] of [['a guest', {}, 'play18'], ['a career', { uid: 'h-mid', career: 3, lv: 23 }, 'career'], ['a draft', { uid: 'h-draft', draft: 5 }, 'draft']]) {
      await stage(page, o); const got = await page.evaluate(() => { document.querySelector('.ft-door.pro .ft-play').click(); document.querySelector('.pt-gold').click(); S.overlay = null; S.screen = 'title'; render(); document.querySelector('.ft-door.putt .ft-play').click(); document.querySelector('.pph-go').click(); return window.__calls.join(' '); });
      ok(`${w}x${h}, ${who}: the big button, then the hub's gold button, plays`, got === want + ' putt{"tour":"main"}', got);
    }
    await page.context().close();
  }

  if (part('the hubs keep their own type')) for (const [w, h] of [[390, 844], [1440, 900]]) {
    const page = await open('2026-12-05T16:00:00Z', w, h);
    await stage(page, { uid: 'h-mid', career: 3, lv: 23 });
    for (const scr of ['protour', 'putthub']) {
      const r = await page.evaluate((scr) => { ftGo(scr); const el = document.querySelector('.ft.ft-hub'); const c = el && getComputedStyle(el);
        const o = el ? { ws: c.whiteSpace, tt: c.textTransform, bw: c.borderTopWidth, home: document.querySelectorAll('.fth').length } : null; S.screen = 'title'; render(); return o; }, scr);
      ok(`${w}x${h}: the ${scr} screen wraps its text and keeps its case, with nothing of the home on it`, r && r.ws !== 'nowrap' && r.tt === 'none' && r.bw === '0px' && r.home === 0, r);
    }
    await page.context().close();
  }

  if (part('today: the pins, the pass and the gift')) for (const [w, h] of [[390, 844], [375, 667], [1440, 900]]) {
    const page = await open('2026-12-05T16:00:00Z', w, h), desk = w > 900;
    let r = await stage(page, { uid: 'h-mid', career: 3, lv: 23 });
    ok(`${w}x${h}: the today button counts the pins, 0/${r.nPins}`, r.pins === '0/' + r.nPins && new RegExp(`^Today's pin sheet, 0 of ${r.nPins} done`).test(r.pinsAria || ''), r);
    ok(`${w}x${h}: the home sells the pass where you look for it, with the tier and the price`, desk ? r.ticket === `TOUR PASS 0 ${r.price}` && /Season 3 · Winter\. \d+ days left\./.test(r.ticketAria) : r.fab === r.price && r.fabTier === '0' && /Season 3 · Winter/.test(r.fabAria), r);
    const p = await page.evaluate(PASS);
    ok(`${w}x${h}: the sheet's pass card says Season 3 · Winter, the next tier and the days left, across its full width`, /^SEASON 3 · WINTER$/i.test(p.k || '') && /^TOUR PASS$/i.test(p.n || '') && /^[\d,]+ XP to tier \d+ · \d+ days left$/.test(p.s || '') && p.bar && p.full && p.tag, p);
    // the owner, 2026-12-08: what the pass holds, every number read from the page
    ok(`${w}x${h}: it says what the pass holds: "${p.wantV}", and its price, and opens the pass`, p.ex === 22 && p.v === p.wantV && p.go === p.wantGo && p.opens === 'tourpass' && p.shut, p);
    ok(`${w}x${h}: the event is on the home`, /Winter Classic/.test(r.pennant || ''), r.pennant);
    const pass = await page.evaluate((desk) => { (desk ? document.querySelector('.fth-pass') : document.querySelector('#rttnav [data-nav="pass"]')).click(); const o = S.overlay; S.overlay = null; render(); return o; }, desk);
    ok(`${w}x${h}: the pass button opens the pass`, pass === 'tourpass', pass);
    r = await stage(page, { uid: 'h-own', pro: true, lv: 23 });
    ok(`${w}x${h}: with the pass there is no price, only the pass`, desk ? /^TOUR PASS 20 PRO/i.test(r.ticket) && !/\$/.test(r.ticket) : /^pass$/i.test(r.fab), r);
    r = await stage(page, {}); const g = await page.evaluate(PASS);
    ok(`${w}x${h}: a guest's pass says sign in, the days left and what it holds`, /^Sign in to climb · \d+ days left$/.test(g.s || '') && !g.bar && /exclusives/.test(g.v || ''), g);
    r = await stage(page, { uid: 'h-gift', gift: true });
    ok(`${w}x${h}: the login gift is on the home, with its dot, and waits`, /^Your day 3 gift is here\..*Tap to open it$/.test(r.gift || '') && r.giftUp && (await page.evaluate(() => !!LS.get(acctKey('bag_login_pend'), null) && loginState().day !== todayKey())), r);
    const paid = await page.evaluate(() => { document.querySelector('.ft-giftnote').click(); const o = { ov: S.overlay, day: loginState().day === todayKey(), left: LS.get(acctKey('bag_login_pend'), null) }; S.overlay = null; render(); o.dot = !!document.querySelector('.ft-giftnote.claim'); return o; });
    ok(`${w}x${h}: a tap claims it, once, and the dot goes`, paid.ov === 'login' && paid.day && !paid.left && !paid.dot, paid);
    await page.context().close();
  }
  if (!ONLY) for (const [w, h] of [[390, 844], [1440, 900]]) {
    const page = await open('2026-12-01T16:00:00Z', w, h);
    const r = await stage(page, { uid: 'h-mid', career: 3, lv: 23 });
    ok(`${w}x${h}, Dec 1 (Season 2's last days): the countdown is on the home, once, and opens the pass`, r.cd === 1 && r.cdAny === 1 && (await page.evaluate(() => { document.querySelector('.ft-cd').click(); const x = S.overlay; S.overlay = null; render(); return x; })) === 'tourpass', r);
    await page.context().close();
  }

  const own = { uid: 'h-own', pro: true, gift: true, lv: 88, name: 'Lonnie Hawkins' }, DEC = '2026-12-22T16:00:00Z', LAST = '2026-12-01T16:00:00Z', FEB = '2027-02-10T16:00:00Z';
  const WHO = [['the owner\'s home (gift, 5 pins, the pass)', DEC, own, '.ft-giftnote.claim .ft-pennant'], ['a guest', DEC, {}, '.ft-pennant'], ['the longest hole name (Members, hole 18)', DEC, { ...own, cur: { tid: 'members', n: 18, s: 1, b: [1, 2], t: 1 } }, '.ft-giftnote.claim .ft-pennant'],
    ['the longest world name', FEB, { ...own, lv: 398 }, '.ft-giftnote.claim'], ['no pass, a gift', DEC, { ...own, pro: false }, '.ft-giftnote.claim .ft-pennant'], ['a career, no gift', DEC, { ...own, gift: false, career: 28 }, '.ft-pennant'], ['welcome back and a gift', DEC, { ...own, pro: false, back: true }, '.ft-giftnote.claim .ft-cb .ft-pennant'],
    ['the countdown, a gift', LAST, own, '.ft-giftnote.claim .ft-cd .ft-pennant'], ['welcome back, a gift and the countdown', LAST, { ...own, pro: false, back: true }, '.ft-giftnote.claim .ft-cb .ft-cd .ft-pennant']];
  const walk = async (sizes, title, min) => { if (!part(title)) return;
    for (const [w, h, insets, phone] of sizes) for (const iso of [DEC, LAST, FEB]) {
      const page = await open(iso, w, h, insets, phone), at = `${w}x${h}${insets ? ' with a notch' : ''}`, side = [insets && insets.left || 0, insets && insets.right || 0];
      for (const [who, when, o, has] of WHO) { if (when !== iso) continue;
        await page.evaluate(() => { RTG_ADS.dropSticky(); }); await stage(page, o);
        const a = await page.evaluate(FIT, side), up = await page.evaluate(AD); await page.waitForTimeout(250); const c = await page.evaluate(FIT, side);
        await page.evaluate(() => { document.querySelector('.rtg-sticky-x').click(); }); await page.waitForTimeout(200); const z = await page.evaluate(FIT, side);
        await page.evaluate(() => { render(); }); await page.waitForTimeout(200); const n = await page.evaluate(FIT, side); await page.evaluate(() => sessionStorage.clear());
        ok(`${at}, ${who}: logo, buttons, golfer, in order, and nothing on anything, cut or off the screen`, fine(a) && a.has === has && a.ad === 0 && a.golfer >= min[0], a);
        ok(`${at}, ${who}, the ad lands: the same`, up && c.ad >= 50 && fine(c) && c.has === has && c.golfer >= min[1], c);
        // he breathes: his box is up to 0.6% shorter from one moment to the next
        ok(`${at}, ${who}: closing the ad hands its room back`, z.cls === n.cls && Math.abs(z.golfer - n.golfer) <= 1 + n.golfer * .007 && fine(z), [[a.golfer, c.golfer, z.golfer, n.golfer], z]);
      }
      if (iso === DEC) { await stage(page, own); await page.click('.ft-tdpins'); await page.waitForTimeout(450);
        const s = await page.evaluate(() => { const e = document.querySelector('.ft-sheetbox,.ft-pop'), r = e.getBoundingClientRect(), n = document.querySelector('#rttnav'), on = n && getComputedStyle(n).display !== 'none'; return { t: r.top, b: r.bottom, foot: on ? n.getBoundingClientRect().top : innerHeight }; });
        ok(`${at}: the Today sheet fits the screen`, s.t >= 0 && s.b <= s.foot + 6, s); }
      await page.context().close();
    } };
  // the last is the owner's own phone, notch and home indicator in (the banner carries the bottom inset, once)
  await walk([[390, 844], [375, 667], [360, 640], [360, 740], [393, 852], [430, 932], [390, 664], [440, 956, { top: 62, bottom: 34 }]], 'every phone', [130, 56]);
  await walk([[844, 390], [667, 375], [852, 393], [932, 430], [740, 360]].flatMap(([w, h]) => [[w, h, null, true], [w, h, { left: 47, right: 47, bottom: 21 }, true]]), 'a phone held sideways', [150, 64]);
  await walk([[1440, 900], [1280, 720], [1920, 1080], [2560, 1080], [1024, 768], [900, 600]], 'every desktop, to an ultrawide', [230, 150]);

  if (part('turning the phone, and the big screen')) {
    const page = await open(DEC, 390, 844), shape = () => page.evaluate(() => (/fth-[pld]/.exec(document.querySelector('.ft-home').className) || [])[0]);
    await stage(page, own); const p = await shape();
    await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(500); const l = await shape(), fit = await page.evaluate(FIT, [0, 0]);
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(500); const q = await shape(), back = await page.evaluate(FIT, [0, 0]);
    ok('turning the phone swaps the layout, and turning it back brings the first one back', p === 'fth-p' && l === 'fth-l' && fine(fit) && q === 'fth-p' && fine(back), [p, l, q, fit, back]);
    await page.context().close();
    // the owner, 2026-12-10, on a 2000 px wide screen: the home grows past 1440 x 900
    const base = {};
    for (const [w, h, k] of [[1440, 900, 1], [1920, 1080, 1.2], [2000, 1226, 1226 / 900], [2560, 1440, 1.6], [3840, 2160, 1.75]]) {
      const pg = await open('2026-12-05T16:00:00Z', w, h); await stage(pg, { uid: 'h-mid', career: 3, lv: 23 });
      const m = await pg.evaluate(() => { const W = (q) => document.querySelector(q).getBoundingClientRect().width; return { door: W('.ft-door.pro'), dock: W('.fth-dock'), logo: W('.fth-logo'), fig: document.querySelector('.ft-fig').getBoundingClientRect().height, dpr: devicePixelRatio }; }), f = await pg.evaluate(FIT, [0, 0]);
      if (w === 1440) Object.assign(base, m);
      ok(`${w}x${h}: the buttons, the dock, the logo and the golfer are ${k.toFixed(2)} times their 1440 size, and nothing overlaps`, ['door', 'dock'].every((q) => Math.abs(m[q] / base[q] - k) < 0.02) && Math.abs(m.logo / base.logo - k) < 0.35 && m.fig / base.fig > k - 0.12 && fine(f), { m, base, f });
      await pg.context().close();
    }
    // a wider window shows more of the course, not a bigger one
    const seen = []; for (const w of [1440, 2560]) { const pg = await open(DEC, w, 1080); await stage(pg, own); seen.push(await pg.evaluate(() => { const s = +/scale\(([\d.]+)/.exec(document.querySelector('.fth-cam').style.transform)[1]; return [Math.round(innerWidth / s), s]; })); await pg.context().close(); }
    ok('an ultrawide sees more of the course at the sides', seen[1][0] > seen[0][0] * 1.6 && seen[1][1] < seen[0][1] * 1.05, seen);
  }

  if (part('the view follows the season, its dress and the player\'s world')) {
    const DIR = new URL('./home/tee/', import.meta.url), SEEN = (page) => { const got = []; page.on('request', (r) => { const m = /home\/tee\/([^?]+)/.exec(r.url()); if (m) got.push(m[1]); }); return got; };
    const VIEW = () => { const h = document.querySelector('.ft-home'), c = h.querySelector('.fth-cam'); return { view: h.dataset.view, base: c.dataset.base, world: c.dataset.world, theme: RTT_PUTT.summary(puttHost()).theme, w: h.style.getPropertyValue('--w').trim(), want: FTH_WORLD[c.dataset.world], icon: (h.querySelector('.ft-door.putt .fth-ic img') || { src: '' }).src.split('/').pop().split('?')[0], spin: (c.querySelector('.fth-spin') || { src: '' }).src.split('/').pop().split('?')[0], corner: (c.querySelector('.fth-corner') || { src: '' }).src.split('/').pop().split('?')[0], up: [].every.call(c.querySelectorAll('img'), (i) => i.naturalWidth > 1) }; };
    for (const [iso, label, base, view] of [['2026-12-05T16:00:00Z', 'Dec 5, winter', 'winter', 'winter'], ['2026-12-23T16:00:00Z', 'Dec 23, Christmas', 'xmas', 'winter'], ['2026-12-28T16:00:00Z', 'Dec 28, the dress is off', 'winter', 'winter'], ['2027-01-01T16:00:00Z', 'New Year', 'winter', 'winter'], ['2027-02-10T16:00:00Z', 'February, no theme yet', 'summer', 'summer'], ['2026-10-10T16:00:00Z', 'October', 'harvest', 'harvest'], ['2026-11-12T16:00:00Z', 'November', 'harvest', 'harvest']]) {
      const page = await open(iso, 1440, 900); await stage(page, { uid: 'h-v', lv: 74, stars: 3 }); await page.waitForTimeout(400); const r = await page.evaluate(VIEW);
      ok(`${label}: the ${base} view, with Pirate Cove's corner in it`, r.base === base && r.view === view && r.world === 'pirate' && r.corner === `corner-pirate-${view}-d.webp` && r.spin === `spin-pirate-${view}-d.png` && r.icon === r.spin && r.up, r);
      await page.context().close();
    }
    const page = await open(DEC, 390, 844), worlds = await page.evaluate(() => RTT_PUTT.WORLDS.map((w) => w.theme)), rows = await page.evaluate(() => Object.keys(FTH_WORLD));
    const wrong = []; for (let k = 0; k < worlds.length; k++) { await stage(page, { uid: 'h-w', lv: k * 18 + 2, stars: 3 }); const r = await page.evaluate(VIEW); if (r.theme !== worlds[k] || r.world !== (rows.includes(worlds[k]) ? worlds[k] : 'clubhouse') || r.w !== r.want || r.icon !== `spin-${r.world}-winter-p.png` || !r.up) wrong.push([worlds[k], r]); }
    ok(`all ${worlds.length} worlds: the corner, the turning piece, the button's colour and its icon are that world's`, !wrong.length, wrong.slice(0, 2));
    const none = worlds.filter((t) => !rows.includes(t)); if (none.length) console.log('         the Clubhouse stands in for: ' + none.join(', '));
    const lost = []; for (const t of rows) for (const s of ['winter', 'summer', 'harvest']) for (const z of ['d', 'p']) for (const f of [`corner-${t}-${s}-${z}.webp`, `spin-${t}-${s}-${z}.png`]) if (!existsSync(new URL(f, DIR)) || statSync(new URL(f, DIR)).size < 400) lost.push(f);
    ok(`${rows.length} worlds have a corner and a turning piece in every season at both sizes`, !lost.length, lost.slice(0, 6));
    const fb = await page.evaluate(() => { const was = RTT_PUTT.summary; RTT_PUTT.summary = (h) => Object.assign(was(h), { theme: 'a-world-with-no-picture' }); render(); const w = document.querySelector('.fth-cam').dataset.world; RTT_PUTT.summary = was; render(); return w; });
    ok('a world with no picture yet shows the Clubhouse', fb === 'clubhouse', fb);
    await page.context().close();
    // a first visit: only this season, this world and this size are asked for, and a phone's share is small
    for (const [w, h, z, cap] of [[390, 844, 'p', 350], [844, 390, 'd', 350], [1440, 900, 'd', 600]]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 900, hasTouch: w < 900 }), pg = await ctx.newPage(), got = SEEN(pg);
      await pg.route(/supabase|googlesyndication|google-analytics|googletagmanager|jsdelivr|doubleclick|adservice/, (r) => r.abort()); await pg.clock.setSystemTime(new Date(DEC));
      await pg.goto(HOST + '/golf/index.html'); await pg.waitForFunction(() => document.querySelector('.fth-spin')); await pg.waitForTimeout(800);
      const files = [...new Set(got)], want = [`bag.png`, `base-xmas-${w === 844 ? 'l' : z}.webp`, `corner-clubhouse-winter-${z}.webp`, 'logo-winter.png', `spin-clubhouse-winter-${z}.png`], kb = files.reduce((a, f) => a + statSync(new URL(f, DIR)).size, 0) / 1024;
      ok(`${w}x${h}: a first visit fetches five pictures, its own season and world, ${kb.toFixed(0)} KB (under ${cap})`, files.sort().join() === want.join() && kb < cap, { files, kb });
      await ctx.close();
    }
    // the home is up and usable before any picture has landed
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), pg = await ctx.newPage(); await pg.route(/home\/tee|supabase|googlesyndication|google-analytics|googletagmanager|jsdelivr/, (r) => r.abort()); await pg.clock.setSystemTime(new Date(DEC));
    await pg.goto(HOST + '/golf/index.html'); await pg.waitForFunction(() => document.querySelector('.ft-door.putt')); await pg.waitForTimeout(400); const bare = await pg.evaluate(FIT, [0, 0]);
    ok('with no picture at all, the sky wash, the buttons and the golfer are still up', fine(bare) && (await pg.evaluate(() => /gradient/.test(getComputedStyle(document.querySelector('.ft-home')).backgroundImage))), bare); await ctx.close();
  }

  if (part('the Today sheet: a popover on a desktop, the bottom sheet on a phone')) for (const [w, h] of [[1440, 900], [390, 844]]) {
    const page = await open('2026-12-05T16:00:00Z', w, h);
    const desk = w > 900;
    await stage(page, { uid: 'h-mid', career: 3, lv: 23 });
    await page.click('.ft-tdpins'); await page.waitForTimeout(450);
    let r = await page.evaluate(() => { const p = document.querySelector('.ft-pop, .ft-sheetbox'), rr = p && p.getBoundingClientRect(), last = [...document.querySelectorAll('.fth-sheet .ft-prow')].pop().getBoundingClientRect(), chip = document.querySelector('.ft-tdpins').getBoundingClientRect();
      return { pop: document.querySelectorAll('.ft-pop').length, box: document.querySelectorAll('.ft-sheetbox').length, rows: document.querySelectorAll('.fth-sheet .ft-prow').length, n: ftPins().length, under: rr.top >= chip.bottom && Math.abs(rr.left - chip.left) < 12,
        focus: document.activeElement && document.activeElement.className, exp: document.querySelector('.ft-tdpins').getAttribute('aria-expanded'), on: rr ? rr.top >= 0 && rr.bottom <= innerHeight && rr.left >= 0 && rr.right <= innerWidth && last.bottom <= rr.bottom : false }; });
    ok(`${w}x${h}: the today button opens ${desk ? 'a popover under itself' : 'the bottom sheet'}, every pin in it, on screen`, (desk ? r.pop === 1 && r.box === 0 && r.under : r.box === 1 && r.pop === 0) && r.rows === r.n && r.on && r.exp === 'true', r);
    ok(`${w}x${h}: the sheet takes the focus`, /ft-pop|ft-sheetbox/.test(r.focus || ''), r.focus);
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    r = await page.evaluate(() => ({ open: !!S.ftSheetOpen, n: document.querySelectorAll('.ft-pop,.ft-sheetbox').length, focus: document.activeElement && document.activeElement.className }));
    ok(`${w}x${h}: Escape closes it and hands the focus back to its button`, !r.open && r.n === 0 && /ft-tdpins/.test(r.focus || ''), r);
    await page.click('.ft-tdpins'); await page.waitForTimeout(250);
    if (desk) { await page.mouse.click(1000, 500); } else { await page.mouse.click(195, 90); }
    await page.waitForTimeout(200);
    ok(`${w}x${h}: a click outside closes it`, (await page.evaluate(() => !S.ftSheetOpen && !document.querySelector('.ft-pop,.ft-sheetbox'))));
    await page.click('.ft-tdpins'); await page.waitForTimeout(250); await page.click('.ft-popc'); await page.waitForTimeout(200);
    ok(`${w}x${h}: the close button closes it`, (await page.evaluate(() => !S.ftSheetOpen && !document.querySelector('.ft-pop,.ft-sheetbox'))));
    await page.click('.ft-tdpins'); await page.waitForTimeout(250);
    const go = await page.evaluate(() => { document.querySelector('.fth-sheet .ft-prow').click(); return { open: !!S.ftSheetOpen, calls: window.__calls.join(',') }; });
    ok(`${w}x${h}: a pin does its thing and the sheet closes`, !go.open && go.calls === 'play18', go);
    await page.context().close();
  }

  if (part('Oct 10 and a desktop: an ordinary season')) {
    const page = await open('2026-10-10T16:00:00Z', 1440, 900);
    await stage(page, { uid: 'h-mid', career: 3, lv: 23 });
    const p = await page.evaluate(PASS); ok('the Tour Pass says Season 2 · Hallows', /^SEASON 2 · HALLOWS$/i.test(p.k || ''), p.k);
    const f = await page.evaluate(FIT, [0, 0]); ok('the home fits', fine(f), f);
    await page.context().close();
  }

  head('page errors');
  ok('none', errs.length === 0, errs.slice(0, 3));
} finally { await b.close(); }
console.log(bad ? `\n${bad} FAILED` : '\nall passed');
process.exit(bad ? 1 : 0);
