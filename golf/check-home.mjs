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
 *   FIT      on a phone nothing above the doors touches them or each other: every phone size, with the gift note, five pins,
 *            the pass, the countdown, the welcome back card, a guest, and the bottom ad banner landing AFTER the home is
 *            drawn (it moves the doors and resizes nothing). The two titles share a line, and Putt Putt's lives are inside
 *            its gold button (the owner, 2026-12-22).
 *   ME       the Me page's eight tiles each show the item worn, drawn, within a few seconds, whether the 3D pictures' worker
 *            is still starting or already up (a tile that dropped its data-g3d ticket stayed blank for good).
 *   SIDEWAYS a phone held sideways has its own layout (.ft-land): a strip with the gift note and the Today bar, the two
 *            doors at the sides and the golfer between them. Every state and five sizes, with and without a notch and the ad:
 *            nothing overlaps, is cut or sits under the notch, and the play buttons are on the first screen. Turning the
 *            phone swaps the layout, and portrait and desktop never carry any of it (the owner, 2026-12-22).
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
  if (o.uid) _walletCache = { paid: 0, lifePurchased: 0, lifeGranted: 0, tokens: 0, passActive: !!o.pro, passPeriod: '' };
  if (o.pro) walletStale = () => false;
  _passHist = o.back ? ['S' + (passSeason().n - 1)] : []; _passHistUid = o.uid || null;
  if (o.name) S.name = o.name;
  if (o.pro) { const ps = passState(); ps.xp = passXpForTier(20); LS.set(acctKey('bag_tourpass'), ps); }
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
  return { pro: t('.ft-door.pro .ft-play'), putt: t('.ft-door.putt .ft-play .ft-pl'), lives: t('.ft-door.putt .ft-play .ft-lives'), puttAria: (document.querySelector('.ft-door.putt .ft-play') || document.body).getAttribute('aria-label'), proHub: t('.ft-door.pro .ft-hub'), puttHub: t('.ft-door.putt .ft-hub'),
    kicker: document.querySelectorAll('.ft-dk,.ft-go').length, chips: document.querySelectorAll('.ft-door .ft-chip,.ft-door .ft-row').length, titles: [].map.call(document.querySelectorAll('.ft-door .ft-dt'), box),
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
const open = async (iso, w, h, insets, phone = w < 600) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: phone, hasTouch: phone });
  const page = await ctx.newPage();
  if (insets) await (await ctx.newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets });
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
    ok(`${w}x${h}: no door kicker, link or chip; Putt Putt's lives are in its gold button, on screen and read out`, r.kicker === 0 && r.chips === 0 && /9\/9$/.test(r.lives || '') && r.puttAria === 'Continue: Hole 23. 9 of 9 lives', r);
    ok(`${w}x${h}: the two door titles share a line and a size`, r.titles.length === 2 && Math.abs(r.titles[0].t - r.titles[1].t) <= 2 && Math.abs(r.titles[0].b - r.titles[1].b) <= 2, r.titles);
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

  head('the Me page: every worn item has its picture');
  for (const [w, h] of [[390, 844], [1440, 900]]) for (const warm of [false, true]) {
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

  head('the phone home fits: nothing above the doors touches them or each other (the owner, 2026-12-22)');
  {
    // the ad network is blocked here, so its slot is marked filled by hand: the real strip, at its real size
    const AD = () => { golfAds(); const i = document.querySelector('[data-ad-zone="sticky"] ins'); if (!i) return false; i.setAttribute('data-ad-status', 'filled'); return true; };
    const FIT = () => {
      const R = (e) => { const r = e.getBoundingClientRect(); return { t: r.top, b: r.bottom, l: r.left, r: r.right, h: r.height }; };
      const seen = (q) => { const e = document.querySelector('.ft-home ' + q); return e && e.getBoundingClientRect().height ? e : null; };
      const names = ['.ft-tag', '.ft-giftnote', '.ft-cb', '.ft-today', '.ft-door.pro .ft-dt', '.ft-door.putt .ft-dt', '.ft-door.pro .ft-play', '.ft-door.putt .ft-play', '.ft-door.pro .ft-hub', '.ft-door.putt .ft-hub'];
      const bx = names.map((n) => [n, seen(n)]).filter((x) => x[1]).map(([n, e]) => [n, R(e)]), over = [], off = [], small = [], cut = [];
      const top = document.querySelector('.ft-tb').getBoundingClientRect().bottom, nav = document.querySelector('.botnav').getBoundingClientRect(), pass = document.querySelector('.botnav .nf-disc');
      const foot = Math.min(nav.top, pass ? pass.getBoundingClientRect().top : 1e9);
      for (let i = 0; i < bx.length; i++) { const a = bx[i][1];
        for (let j = i + 1; j < bx.length; j++) { const c = bx[j][1]; if (a.l < c.r - .5 && a.r > c.l + .5 && a.t < c.b - .5 && a.b > c.t + .5) over.push(bx[i][0] + ' on ' + bx[j][0]); }
        if (a.t < top - .5 || a.b > foot + .5 || a.l < 0 || a.r > innerWidth) off.push(bx[i][0]); }
      for (const q of ['.ft-giftnote', '.ft-tdpins', '.ft-tdpass', '.ft-cbbuy', '.ft-door.pro .ft-play', '.ft-door.putt .ft-play', '.ft-door.pro .ft-hub', '.ft-door.putt .ft-hub']) { const e = seen(q); if (e && R(e).h < 43.5) small.push(q); }
      // nothing cut: every line is as wide as its words, and every row holds its own lines
      document.querySelectorAll('.ft-home .ft-nm,.ft-home .ft-tds,.ft-home .ft-tdk,.ft-home .ft-pl small,.ft-home .ft-pl').forEach((e) => { if (e.scrollWidth > e.clientWidth + 1) cut.push(e.className || e.textContent); });
      [['.ft-tdpass', '.ft-tdb'], ['.ft-tdpass', '.ft-tdring'], ['.ft-tag', '.ft-tagt'], ['.ft-giftnote', 'b'], ['.ft-cb', '.ft-cbbuy'], ['.ft-door.putt .ft-play', '.ft-lives'], ['.ft-door.putt .ft-play', '.ft-pl'], ['.ft-door.pro .ft-play', '.ft-pl']].forEach(([o, i]) => { const a = seen(o), c = a && a.querySelector(i); if (!c) return; const x = R(a), y = R(c);
        if (y.h && (y.t < x.t - .5 || y.b > x.b + .5 || y.l < x.l - .5 || y.r > x.r + .5)) cut.push(i + ' out of ' + o); });
      const pl = seen('.ft-door.putt .ft-pl'), lv = seen('.ft-door.putt .ft-play .ft-lives'), ti = ['pro', 'putt'].map((d) => R(seen('.ft-door.' + d + ' .ft-dt')));
      const f = seen('.ft-fig'), se = document.scrollingElement;
      return { over, off, small, cut, line: Math.abs(ti[0].t - ti[1].t) <= 2 && Math.abs(ti[0].h - ti[1].h) <= 1, lives: !!(lv && pl && R(pl).r <= R(lv).l), golfer: f ? Math.round(R(f).h) : 0,
        scroll: se.scrollHeight > innerHeight + 1 && getComputedStyle(document.body).overflowY !== 'hidden' && se.scrollTop > 0 || se.scrollWidth > innerWidth, cls: document.querySelector('.ft-home').className,
        has: ['.ft-giftnote', '.ft-cb', '.ft-tdpass', '.ft-cd'].filter(seen).join(' '), ad: document.querySelector('[data-ad-zone="sticky"]') ? document.querySelector('[data-ad-zone="sticky"]').offsetHeight : 0 }; };
    const own = { uid: 'h-own', pro: true, gift: true, lv: 88, name: 'Lonnie Hawkins' };
    const DEC = '2026-12-22T16:00:00Z', LAST = '2026-12-01T16:00:00Z';
    const WHO = [['the owner\'s home (gift, 5 pins, the pass)', DEC, own, '.ft-giftnote .ft-tdpass'], ['no gift', DEC, { ...own, gift: false }, '.ft-tdpass'], ['a guest', DEC, {}, '.ft-tdpass'],
      ['the longest hole name (Members, hole 18)', DEC, { ...own, cur: { tid: 'members', n: 18, s: 1, b: [1, 2], t: 1 } }, '.ft-giftnote .ft-tdpass'],
      ['no pass, a gift', DEC, { ...own, pro: false }, '.ft-giftnote .ft-tdpass'], ['welcome back and a gift', DEC, { ...own, pro: false, back: true }, '.ft-giftnote .ft-cb'],
      ['the countdown, a gift', LAST, own, '.ft-giftnote .ft-tdpass .ft-cd'], ['welcome back, a gift and the countdown', LAST, { ...own, pro: false, back: true }, '.ft-giftnote .ft-cb .ft-cd']];
    // the last is the owner's own phone, notch and home indicator in (the banner carries the bottom inset, once)
    for (const [w, h, insets] of [[390, 844], [375, 667], [360, 740], [393, 852], [430, 932], [390, 664], [440, 956, { top: 62, bottom: 34 }]]) {
      for (const iso of [DEC, LAST]) {
        const page = await open(iso, w, h, insets);
        for (const [who, when, o, has] of WHO) { if (when !== iso) continue;
          await page.evaluate(() => { RTG_ADS.dropSticky(); });
          await stage(page, o);
          const a = await page.evaluate(FIT), up = await page.evaluate(AD); await page.waitForTimeout(250);
          const c = await page.evaluate(FIT);
          await page.evaluate(() => { document.querySelector('.rtg-sticky-x').click(); }); await page.waitForTimeout(200);
          const z = await page.evaluate(FIT);
          await page.evaluate(() => { render(); }); await page.waitForTimeout(200); const n = await page.evaluate(FIT); await page.evaluate(() => sessionStorage.clear());
          for (const [k, r] of [['no ad', a], ['the ad lands', c], ['the ad is closed', z]])
            ok(`${w}x${h}, ${who}, ${k}: nothing overlaps, is cut or is off the screen, taps are 44px, the titles line up, the lives are in the button`,
              up && r.has === has && (k === 'the ad lands' ? r.ad >= 70 : r.ad === 0) && !r.over.length && !r.off.length && !r.small.length && !r.cut.length && r.line && r.lives && !r.scroll, r);
          ok(`${w}x${h}, ${who}: closing the ad hands its room back, the same home as one drawn without it`, z.golfer === n.golfer && z.cls === n.cls, [a.golfer, c.golfer, z.golfer, n.golfer]);
          if (o === own && iso === DEC) ok(`${w}x${h}, ${who}: the golfer is still on the tee with the ad up`, c.golfer >= 56, c.golfer);
        }
        await page.context().close();
      }
    }
  }

  head('a phone held sideways: a strip on top, the doors at the sides (the owner, 2026-12-22: "fix sideways phone layout")');
  {
    const AD = () => { golfAds(); const i = document.querySelector('[data-ad-zone="sticky"] ins'); if (!i) return false; i.setAttribute('data-ad-status', 'filled'); return true; };
    const LAND = ([il, ir]) => {
      const R = (e) => { const r = e.getBoundingClientRect(); return { t: r.top, b: r.bottom, l: r.left, r: r.right, w: r.width, h: r.height }; };
      const seen = (q) => { const e = document.querySelector('.ft-home ' + q); return e && e.getBoundingClientRect().height ? e : null; };
      const home = document.querySelector('.ft-home'), body = document.querySelector('.ft-lbody'); if (!body) return { cls: home.className };
      const names = ['.ft-fig', '.ft-tag', '.ft-giftnote', '.ft-cb', '.ft-today', '.ft-door.pro .ft-dt', '.ft-door.putt .ft-dt', '.ft-door.pro .ft-play', '.ft-door.putt .ft-play', '.ft-door.pro .ft-hub', '.ft-door.putt .ft-hub'];
      const over = [], off = [], small = [], cut = [], first = [], scrolls = home.classList.contains('ft-lscroll');
      const nav = R(document.querySelector('.botnav')), disc = R(document.querySelector('.botnav .nf-disc')), top = R(document.querySelector('.ft-tb')).b;
      const hit = (a, c) => a.l < c.r - .5 && a.r > c.l + .5 && a.t < c.b - .5 && a.b > c.t + .5;
      const read = () => names.map((n) => [n, seen(n)]).filter((x) => x[1]).map(([n, e]) => [n, R(e)]);
      let bx = read();
      for (let i = 0; i < bx.length; i++) { const a = bx[i][1];
        // the golfer stands on his tag, which is drawn a few px up over his shoes
        for (let j = i + 1; j < bx.length; j++) if (!(bx[i][0] === '.ft-fig' && bx[j][0] === '.ft-tag') && hit(a, bx[j][1])) over.push(bx[i][0] + ' on ' + bx[j][0]);
        if (a.l < il - .5 || a.r > innerWidth - ir + .5) off.push(bx[i][0] + ' under a side inset'); }
      const inside = (list, say) => list.forEach(([n, a]) => { if (a.t < top - .5 || a.b > nav.t + .5 || hit(a, disc)) say.push(n); });
      inside(bx.filter(([n]) => /ft-door/.test(n) || !scrolls), first);   // what must be on the first screen
      if (scrolls) { body.scrollTop = 1e6; inside(read().filter(([n]) => !/ft-door|ft-tag/.test(n)), off); body.scrollTop = 0; }
      for (const q of ['.ft-giftnote', '.ft-tdpins', '.ft-tdpass', '.ft-cd', '.ft-cbbuy', '.ft-cbtop', '.ft-cbx', '.ft-door.pro .ft-play', '.ft-door.putt .ft-play', '.ft-door.pro .ft-hub', '.ft-door.putt .ft-hub']) { const e = seen(q); if (e && (R(e).h < 43.5 || R(e).w < 43.5)) small.push(q); }
      document.querySelectorAll('.ft-lstrip,.ft-lstrip *,.ft-door .ft-play,.ft-door .ft-hub,.ft-door .ft-pl,.ft-door small,.ft-nm').forEach((e) => { if (!e.closest('svg,.ft-tdt') && !/ft-tdpass|ft-tdring|ft-today|ft-lstrip|xmas/.test(e.className) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') cut.push(e.className || e.tagName); });
      [['.ft-tdpass', '.ft-tdb'], ['.ft-tdpass', '.ft-tdn'], ['.ft-tdpass', '.ft-tdgo'], ['.ft-today', '.ft-tdpins'], ['.ft-today', '.ft-cd'], ['.ft-cb', '.ft-cbbuy'], ['.ft-cb', '.ft-cbtop'], ['.ft-cb', '.ft-cbx'], ['.ft-tag', '.ft-nm'], ['.ft-tag', '.ft-stk'], ['.ft-giftnote', 'b'], ['.ft-door.putt .ft-play', '.ft-lives'], ['.ft-door.putt .ft-play', '.ft-pl'], ['.ft-door.pro .ft-play', '.ft-pl']].forEach(([o, i]) => { const a = seen(o), c = a && a.querySelector(i); if (!c) return; const x = R(a), y = R(c);
        if (y.h && (y.t < x.t - .5 || y.b > x.b + .5 || y.l < x.l - .5 || y.r > x.r + .5)) cut.push(i + ' out of ' + o); });
      for (const [a, c] of [['.ft-tdb', '.ft-tdgo'], ['.ft-tdn', '.ft-tdgo'], ['.ft-cbtop', '.ft-cbbuy'], ['.ft-cbbuy', '.ft-cbx'], ['.ft-door.putt .ft-pl', '.ft-lives']]) { const x = seen(a), y = seen(c); if (x && y && hit(R(x), R(y))) over.push(a + ' on ' + c); }
      const ti = ['pro', 'putt'].map((d) => R(seen('.ft-door.' + d + ' .ft-dt'))), f = seen('.ft-fig'), se = document.scrollingElement;
      return { over, off, small, cut, first, line: Math.abs(ti[0].t - ti[1].t) <= 2, scrolls, golfer: f ? Math.round(R(f).h) : 0, side: se.scrollWidth > innerWidth || body.scrollWidth > body.clientWidth + 1,
        has: ['.ft-giftnote', '.ft-cb', '.ft-tdpass', '.ft-cd'].filter(seen).join(' '), ad: (document.querySelector('[data-ad-zone="sticky"]') || {}).offsetHeight || 0, cls: home.className }; };
    const own = { uid: 'h-own', pro: true, gift: true, lv: 88, name: 'Lonnie Hawkins' }, DEC = '2026-12-22T16:00:00Z', LAST = '2026-12-01T16:00:00Z';
    const WHO = [['the owner\'s home (gift, 5 pins, the pass)', DEC, own, '.ft-giftnote .ft-tdpass'], ['a guest', DEC, {}, '.ft-tdpass'],
      ['the longest hole name (Members, hole 18)', DEC, { ...own, cur: { tid: 'members', n: 18, s: 1, b: [1, 2], t: 1 } }, '.ft-giftnote .ft-tdpass'],
      ['no pass, a gift', DEC, { ...own, pro: false }, '.ft-giftnote .ft-tdpass'], ['welcome back', DEC, { ...own, pro: false, back: true, gift: false }, '.ft-cb'], ['welcome back and a gift', DEC, { ...own, pro: false, back: true }, '.ft-giftnote .ft-cb'],
      ['the countdown, a gift', LAST, own, '.ft-giftnote .ft-tdpass .ft-cd'], ['the countdown, a gift, no pass', LAST, { ...own, pro: false }, '.ft-giftnote .ft-tdpass .ft-cd'], ['welcome back, a gift and the countdown', LAST, { ...own, pro: false, back: true }, '.ft-giftnote .ft-cb .ft-cd']];
    for (const [w, h] of [[844, 390], [667, 375], [852, 393], [932, 430], [740, 360]]) for (const insets of [null, { left: 47, right: 47, bottom: 21 }]) for (const iso of [DEC, LAST]) {
      const page = await open(iso, w, h, insets, true), at = `${w}x${h}${insets ? ' with a notch' : ''}`, side = insets ? [47, 47] : [0, 0];
      for (const [who, when, o, has] of WHO) { if (when !== iso) continue;
        await page.evaluate(() => { RTG_ADS.dropSticky(); });
        await stage(page, o);
        const a = await page.evaluate(LAND, side), up = await page.evaluate(AD); await page.waitForTimeout(250);
        const c = await page.evaluate(LAND, side);
        await page.evaluate(() => { document.querySelector('.rtg-sticky-x').click(); }); await page.waitForTimeout(200);
        const z = await page.evaluate(LAND, side);
        await page.evaluate(() => { render(); }); await page.waitForTimeout(200); const n = await page.evaluate(LAND, side); await page.evaluate(() => sessionStorage.clear());
        for (const [k, r] of [['no ad', a], ['the ad lands', c]])
          ok(`${at}, ${who}, ${k}: nothing overlaps, is cut or is under the notch, the doors are on the first screen, taps are 44px, the titles line up`,
            /ft-land/.test(r.cls) && up && r.has === has && (k === 'no ad' ? r.ad === 0 && !r.scrolls : r.ad >= 70) && !r.over.length && !r.off.length && !r.first.length && !r.small.length && !r.cut.length && r.line && !r.side, r);
        ok(`${at}, ${who}: closing the ad hands its room back`, z.cls === n.cls && z.golfer === n.golfer, [a.golfer, c.golfer, z.golfer, n.golfer]);
        if (o === own && iso === DEC) { ok(`${at}, ${who}: the golfer is on the tee, and the ad needs no scrolling`, a.golfer >= 64 && !c.scrolls, [a.golfer, c.golfer, c.cls]); }
      }
      if (iso === DEC) { await stage(page, own); await page.click('.ft-today .ft-tdpins'); await page.waitForTimeout(450);
        const s = await page.evaluate(() => { const e = document.querySelector('.ft-sheetbox'), r = e.getBoundingClientRect(); return { t: r.top, b: r.bottom, nav: document.querySelector('.botnav').getBoundingClientRect().top }; });
        ok(`${at}: the pin sheet fits the short screen`, s.t >= 0 && s.b <= s.nav + 6, s); }
      await page.context().close();
    }
    const page = await open(DEC, 390, 844), shape = () => page.evaluate(() => ({ land: document.querySelectorAll('.ft-land,.ft-lbody').length, bar: !!document.querySelector('.ft-tee > .ft-today') }));
    await stage(page, own); const p = await shape();
    await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(400); const l = await shape(), fit = await page.evaluate(LAND, [0, 0]);
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(400); const q = await shape();
    ok('turning the phone swaps the layout, and turning it back brings the column back', p.land === 0 && p.bar && l.land === 2 && !fit.over.length && !fit.first.length && q.land === 0 && q.bar, [p, l, q]);
    await page.context().close();
    for (const [w, h] of [[1440, 900], [1280, 720], [768, 1024]]) { const d = await open(DEC, w, h); await stage(d, own);
      ok(`${w}x${h}: none of the sideways layout is on the page`, (await d.evaluate(() => document.querySelectorAll('.ft-land,.ft-lbody,.ft-lstrip').length)) === 0); await d.context().close(); }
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
