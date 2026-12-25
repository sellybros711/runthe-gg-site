/* The Pro Tour hub: one gold button, Career as the flagship, the rest a list (the owner's pick C, 2026-12-02).
 *
 *   (nohup python3 -m http.server 8099 &)
 *   node golf/check-protour-hub.mjs
 *
 *   GOLD     one gold button on the page, and it plays what ftProPlay says, which the home's button names: Play 18 for a
 *            guest and a new player, Continue with the career's year or the draft for a player who left one.
 *   CAREER   Career is never a row. It is the big card: the golfer, the OVR, the year and its depth for a career, the
 *            mode's own line and a Start a career button for nobody's career. When the gold button continues the
 *            career, the button is on that card. The card is the largest thing on the hub after none.
 *   ROWS     Play 18 (when it is not the gold button), Head to Head and the Spotlight are rows. Head to Head opens its
 *            screen, 1v1 and Foursomes are one tap down. The dailies stay on screen. The tools are a grid of four.
 *   FIT      at 390x844, 1440x900 and 2000x1100 nothing runs off the screen, and a desktop never scrolls.
 *   QUIET    nothing opens by itself; the winter look is under the hub from Dec 4 and not on Oct 10.
 *   PASS     the Tour Pass buy banner (the owner, 2026-12-04): shown to a guest and to a player without this season's
 *            pass, never to an owner. It names the season and the price from the page's own constants. One tap is the
 *            pass's checkout (a guest gets the sign in sheet); the checkout call is stubbed, nothing goes out. Its X
 *            hides it until the next Eastern day. At 390x844 the Career card and the gold button stay on screen.
 *            In a winter season it is dressed for Christmas (the owner, 2026-12-04), never gold.
 *   LAYOUT   on a desktop the season's gold button is never behind the tab bar; the captain's pairings show every name whole
 *            on a phone; Coin History's total never touches its Close button; the top bar's avatar is drawn, not blank.
 */
import { chromium } from 'playwright';

const HOST = process.env.HOST || 'http://localhost:8099';
let bad = 0;
const ok = (n, p, x) => { if (!p) bad++;
  console.log((p ? '  ok   ' : ' FAIL  ') + n + (x !== undefined ? '   ' + JSON.stringify(x).slice(0, 260) : '')); };
const head = (t) => console.log('\n' + t + '\n' + '-'.repeat(t.length));

// a player, staged in the page, then the hub drawn
const STAGE = (o) => {
  sbUser = o.uid ? { id: o.uid, email: 'x@example.com' } : null;
  try { _sbAuthKnown = true; } catch (e) {}
  const never = function () { return { then: function () { return this; }, catch: function () { return this; } }; };
  sb = { from: function () { return { select: function () { return { eq: function () { return { limit: never, maybeSingle: never, single: never, order: function () { return { limit: never }; } }; }, order: function () { return { limit: never }; }, limit: never }; } }; }, rpc: never, functions: { invoke: function (name, a) { window.__calls.push('checkout:' + name + ':' + ((a && a.body && a.body.package_id) || '')); return never(); } } };
  try { cloudPush = function () {}; } catch (e) {}
  const art = localStorage.getItem('bag_dart_v1'), px = o.keepX ? localStorage.getItem('bag_ptpass_x') : null;
  localStorage.clear(); if (px) localStorage.setItem('bag_ptpass_x', px); localStorage.setItem('bag_tour_done', 'true'); if (art) localStorage.setItem('bag_dart_v1', art);
  for (let i = 1; i < 6; i++) localStorage.setItem(i === 1 ? 'bag_s1_launch_seen' : 'bag_s' + i + '_launch_seen', '1');
  _walletCache = o.uid ? { paid: 0, lifePurchased: 0, lifeGranted: 0, tokens: 0, passActive: !!o.own, passPeriod: o.own ? 'S' + passSeason().n : '' } : null;
  if (o.x) LS.set('bag_ptpass_x', o.x === 'yesterday' ? todayKey() - 1 : todayKey());
  if (o.last) LS.set('bag_lastmode', o.last);
  if (o.career) LS.set(acctKey('bag_careersave'), { year: o.career, career: { year: o.career, wins: 6, majors: 1, net: 18400000, lastWorldRank: 14, seasons: [{ year: o.career - 1, rank: 9, wins: 2 }] }, slots: {}, name: 'JJ', look: S.look, ovr: 92, savedAt: Date.now() });
  if (o.draft) { const sl = {}; for (let i = 0; i < o.draft; i++) sl['s' + i] = { id: i }; LS.set(acctKey('bag_resume'), { slots: sl, name: S.name, look: S.look }); }
  if (o.tokens) LS.set(acctKey('bag_legend_tokens'), Array.from({ length: o.tokens }, (_, i) => ({ id: 't' + i, used: false, minted: Date.now() })));
  window.__calls = [];
  startDailyChallenge = function () { window.__calls.push('play18'); };
  resumeCareer = function () { window.__calls.push('career'); };
  restoreResume = function () { window.__calls.push('draft'); };
  openH2H = function (m) { window.__calls.push('h2h' + (m ? ':' + m : '')); };
  startSpotlight = function () { window.__calls.push('spot'); };
  openRules = function () { window.__calls.push('rules'); };
  viewEndedCareer = function () { window.__calls.push('ceremony'); };
  S.overlay = null; S.screen = 'protour'; render();
  return true;
};
const READ = () => {
  const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
  const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { t: Math.round(r.top), b: Math.round(r.bottom), l: Math.round(r.left), r: Math.round(r.right), a: Math.round(r.width * r.height) }; };
  const vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden'; };
  const body = document.querySelector('.ft-protour .ft-body');
  const golds = [].filter.call(document.querySelectorAll('.ft-protour .pt-gold, .ft-protour .gc-go, .ft-protour .rc-go'), vis);
  const card = document.querySelector('.ft-protour .pt-career');
  const rows = [].map.call(document.querySelectorAll('.ft-protour .pt-row'), (e) => ({ t: t(e.querySelector('.gc-title')), btn: e.tagName === 'BUTTON', a: box(e).a }));
  const pass = document.querySelector('.ft-protour .pt-pass'), gEl = document.querySelector('.ft-protour .pt-gold');
  const off = [];
  body.querySelectorAll('*').forEach((e) => { if (!vis(e)) return; const r = e.getBoundingClientRect();
    if (r.left < -0.5 || r.right > innerWidth + 0.5) off.push((e.className || e.tagName).toString().slice(0, 40));
    if (e.children.length === 0 && e.scrollWidth > e.clientWidth + 1 && /hidden|clip/.test(getComputedStyle(e).overflowX) && t(e)) off.push('cut:' + t(e).slice(0, 30)); });
  return {
    gold: golds.length, goldText: t(document.querySelector('.ft-protour .pt-gold')), goldOnCard: !!(card && card.querySelector('.pt-gold')),
    card: !!card, cardBox: box(card), cardName: t(card && card.querySelector('.pt-cname')), cardFig: !!(card && card.querySelector('.pt-cfig img')),
    cardOvr: t(card && card.querySelector('.pt-ovr')), cardYear: t(card && card.querySelector('.pt-cyr')), cardStats: t(card && card.querySelector('.pt-cstats')),
    cardDesc: t(card && card.querySelector('.pt-cdesc')), cardBtn: t(card && card.querySelector('.pt-cbtn')),
    lead: t(document.querySelector('.ft-protour .pt-lead .gc-title')), rows, careerRow: rows.some((r) => /career|golfer/i.test(r.t || '')),
    tools: [].map.call(document.querySelectorAll('.ft-protour .pt-tools .ft-chipbtn'), t), ad: !!document.querySelector('.ft-protour .ft-ad'),
    gone: document.querySelectorAll('.ft-protour .ft-plaque, .ft-protour .ft-note, .ft-protour .ft-hhead .ft-k').length,
    off, sw: document.documentElement.scrollWidth, vw: innerWidth, scroll: [body.scrollHeight, body.clientHeight],
    xmas: !!(pass && pass.classList.contains('xmasbuy')), passInk: pass ? getComputedStyle(pass.querySelector('.pt-passt')).color : null,
    pass: !!pass, passText: t(pass), passBox: box(pass), passAcc: pass ? getComputedStyle(pass).borderTopColor : null,
    want: { name: passSeasonDef(passSeason().n).name, n: passSeason().n, usd: '$' + TOURPASS.usd.toFixed(2) },
    goldBox: box(gEl), bodyBot: Math.round(body.getBoundingClientRect().bottom), vh: innerHeight,
    winter: !!document.querySelector('.ft-protour .ft-scene.winter'), overlay: S.overlay, tour: !!document.getElementById('tourdim'),
  };
};

const b = await chromium.launch();
const errs = [];
const open = async (iso, w, h) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 600, hasTouch: w < 600, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.route(/supabase|googlesyndication|google-analytics|googletagmanager|jsdelivr|doubleclick|adservice/, (r) => r.abort());
  await page.addInitScript(() => { try { localStorage.setItem('bag_tour_done', 'true'); localStorage.setItem('bag_spooky_2026_seen', 'true');
    for (let i = 1; i < 6; i++) localStorage.setItem('bag_s' + i + '_launch_seen', '1'); } catch (e) {} });
  await page.clock.setSystemTime(new Date(iso));
  await page.goto(HOST + '/golf/index.html');
  await page.waitForFunction(() => typeof scrProTour === 'function' && typeof ptCareerCard === 'function' && !!document.querySelector('.ft-home'));
  await page.waitForTimeout(400);
  return page;
};
// a sheet left open by the step before is closed first: closing one steps history back a moment later, and that
// back would otherwise land on the freshly staged hub and take it home
const stage = async (page, o) => { if (await page.evaluate(() => { if (!S.overlay) return false; S.overlay = null; render(); return true; })) await page.waitForTimeout(400);
  await page.evaluate(([f, o]) => eval('(' + f + ')')(o), [STAGE.toString(), o]); await page.waitForTimeout(300); return page.evaluate(READ); };

const WHO = [
  ['a guest', {}, /^PLAY 18 Today's course$/i, 'new'],
  ['a new player', { uid: 'ph-new' }, /^PLAY 18 Today's course$/i, 'new'],
  ['a career in Year 4, last in the career', { uid: 'ph-mid', career: 4, tokens: 2, last: 'career' }, /^CONTINUE Career · Year 4$/i, 'lead'],
  ['a career in Year 4, last in Play 18', { uid: 'ph-mid', career: 4, tokens: 2, last: 'daily' }, /^PLAY 18 Today's course$/i, 'run'],
  ['a draft five golfers in', { uid: 'ph-draft', draft: 5, last: 'career' }, /^CONTINUE Your draft · 5 of 8$/i, 'draft'],
];

try {
  head('nothing opens by itself');
  {
    const page = await open('2026-12-05T16:00:00Z', 1440, 900);
    const r = await stage(page, {}); await page.waitForTimeout(1200);
    const r2 = await page.evaluate(() => ({ overlay: S.overlay, screen: S.screen, tour: !!document.getElementById('tourdim') }));
    ok('a fresh hub opens no guide, tour or sheet', !r2.overlay && r2.screen === 'protour' && !r2.tour, r2);
    await page.context().close();
  }

  for (const [day, iso, winter] of [['Dec 5', '2026-12-05T16:00:00Z', true], ['Oct 10', '2026-10-10T16:00:00Z', false]]) {
    for (const [w, h] of [[390, 844], [1440, 900], [2000, 1100]]) {
      head(`${day}, ${w}x${h}`);
      const page = await open(iso, w, h);
      const desk = w > 900;
      for (const [who, o, gold, kind] of WHO) {
        const r = await stage(page, o);
        ok(`${who}: one gold button, and it says "${gold.source.replace(/\^|\$|\\/g, '')}"`, r.gold === 1 && gold.test(r.goldText || ''), { gold: r.gold, text: r.goldText });
        ok(`${who}: Career is its own card with the golfer, never a row`, r.card && r.cardFig && !r.careerRow, { card: r.card, fig: r.cardFig, rows: r.rows.map((x) => x.t) });
        const rowMax = Math.max(0, ...r.rows.map((x) => x.a));
        ok(`${who}: the Career card is large (at least ${desk ? 3 : 2} rows' worth)`, r.cardBox && r.cardBox.a >= (desk ? 3 : 2) * rowMax, { card: r.cardBox && r.cardBox.a, row: rowMax });
        if (kind === 'new') ok(`${who}: the card says what the mode is and has a Start a career button`,
          /seasons on tour, then up to \d+ on the Legend Circuit/.test(r.cardDesc || '') && /^START A CAREER/i.test(r.cardBtn || ''), { d: r.cardDesc, b: r.cardBtn });
        if (kind === 'lead') ok(`${who}: the gold button is on the Career card, with the OVR, the year, the record and last season`,
          r.goldOnCard && /92/.test(r.cardOvr || '') && /Yr 4 of/.test(r.cardYear || '') && /6 wins/.test(r.cardStats || '') && /No\. 14 world rank/.test(r.cardStats || ''), { ovr: r.cardOvr, yr: r.cardYear, st: r.cardStats });
        if (kind === 'run') ok(`${who}: the Career card still shows the OVR and the year, with a Resume career button`,
          !r.goldOnCard && /92/.test(r.cardOvr || '') && /Yr 4 of/.test(r.cardYear || '') && /^RESUME CAREER/i.test(r.cardBtn || ''), { ovr: r.cardOvr, b: r.cardBtn });
        if (kind === 'draft') ok(`${who}: the card shows the draft and carries the gold button`, r.goldOnCard && /5 of 8 skills drafted/.test(r.cardYear || ''), r.cardYear);
        const daily = r.lead === 'PLAY 18' || r.rows.some((x) => x.t === 'PLAY 18');
        ok(`${who}: Play 18, Head to Head and the Spotlight are on the hub`, daily && r.rows.some((x) => x.t === 'HEAD TO HEAD') && r.rows.some((x) => /SPOTLIGHT/.test(x.t || '')), { lead: r.lead, rows: r.rows.map((x) => x.t) });
        ok(`${who}: the four tools and the ad; the course box, the loose note and the kicker are gone`, r.tools.join('|') === 'Leaderboards|Course Records|Course Passport|How to play' && r.ad && r.gone === 0, { tools: r.tools, gone: r.gone });
        ok(`${who}: nothing runs off the screen${desk ? ', and the hub does not scroll' : ''}`, r.off.length === 0 && r.sw === r.vw && (!desk || r.scroll[0] <= r.scroll[1] + 1), { off: r.off.slice(0, 4), sw: r.sw, scroll: r.scroll });
        ok(`${who}: ${winter ? 'the winter look is under the hub' : 'no winter look yet'}`, r.winter === winter, r.winter);
      }
      // every row, tool and button opens its screen
      let r = await stage(page, { uid: 'ph-mid', career: 4, tokens: 2, last: 'daily' });
      const go = await page.evaluate(() => { const out = {}, back = () => { S.overlay = null; S.screen = 'protour'; render(); };
        const row = (re) => [].find.call(document.querySelectorAll('.ft-protour .pt-row'), (e) => re.test(e.innerText));
        document.querySelector('.ft-protour .pt-gold').click(); out.gold = window.__calls.pop(); back();
        document.querySelector('.ft-protour .pt-lead .gcard').click(); out.leadCard = window.__calls.pop(); back();
        document.querySelector('.ft-protour .pt-cbtn').click(); out.resume = window.__calls.pop(); back();
        row(/HEAD TO HEAD/i).click(); out.h2h = window.__calls.pop(); back();
        const sp = row(/SPOTLIGHT/i); out.spotSoon = sp.tagName !== 'BUTTON' || null;
        const tl = document.querySelectorAll('.ft-protour .pt-tools .ft-chipbtn'); out.tools = [];
        for (let i = 0; i < tl.length; i++) { document.querySelectorAll('.ft-protour .pt-tools .ft-chipbtn')[i].click(); out.tools.push(S.overlay || window.__calls.pop()); back(); }
        return out; });
      ok(`${w}x${h}: gold plays Play 18, Resume career resumes, Head to Head opens its screen`, go.gold === 'play18' && go.leadCard === 'play18' && go.resume === 'career' && go.h2h === 'h2h', go);
      ok(`${w}x${h}: the tools open Leaderboards, Course Records, Course Passport and How to play`, go.tools.join(',') === 'leaderboard,courserecords,passport,rules', go.tools);
      r = await stage(page, { uid: 'ph-mid', career: 4, last: 'career' });
      const go2 = await page.evaluate(() => { const out = {}, back = () => { S.overlay = null; S.screen = 'protour'; render(); };
        document.querySelector('.ft-protour .pt-gold').click(); out.gold = window.__calls.pop(); back();
        [].find.call(document.querySelectorAll('.ft-protour .pt-row'), (e) => /PLAY 18/i.test(e.innerText)).click(); out.play18 = window.__calls.pop(); back();
        return out; });
      ok(`${w}x${h}: a career's gold button continues it, and the Play 18 row plays today's round`, go2.gold === 'career' && go2.play18 === 'play18', go2);
      r = await stage(page, {});
      const go3 = await page.evaluate(() => { document.querySelector('.ft-protour .pt-cbtn').click(); return S.screen; });
      ok(`${w}x${h}: a guest's Start a career opens the golfer setup`, go3 === 'setup', go3);
      await page.context().close();
    }
  }

  head('a live Spotlight week (Dec 11)');
  {
    const page = await open('2026-12-11T16:00:00Z', 1440, 900);
    const live = await page.evaluate(() => spotlightLiveToday());
    const r = await stage(page, { uid: 'ph-mid', career: 4, last: 'career' });
    const sp = await page.evaluate(() => { const e = [].find.call(document.querySelectorAll('.ft-protour .pt-row'), (x) => /SPOTLIGHT/i.test(x.innerText)); if (!e) return null; e.click(); return { btn: e.tagName === 'BUTTON', call: window.__calls.pop() }; });
    ok('the Spotlight row is a button that starts the Spotlight', live && sp && sp.btn && sp.call === 'spot', { live, sp });
    ok('...and the hub still fits', r.off.length === 0 && r.scroll[0] <= r.scroll[1] + 1, { off: r.off, scroll: r.scroll });
    await page.context().close();
  }

  head('the Tour Pass buy banner (Dec 5, Season 3)');
  for (const [w, h] of [[390, 844], [1440, 900], [2000, 1100]]) {
    const page = await open('2026-12-05T16:00:00Z', w, h), desk = w > 900, sz = `${w}x${h}`;
    for (const [who, o, show] of [['a player without the pass', { uid: 'pb-free' }, true], ['a guest', {}, true], ['a pass owner', { uid: 'pb-own', own: true }, false],
      ['a career player without the pass', { uid: 'pb-car', career: 4, last: 'career' }, true]]) {
      const r = await stage(page, o);
      ok(`${sz} ${who}: ${show ? 'the banner shows' : 'no banner'}`, r.pass === show, { pass: r.pass, text: r.passText });
      if (!show) continue;
      const kick = `Season ${r.want.n} · ${r.want.name}`.toUpperCase();
      ok(`${sz} ${who}: it names "${kick}" and the pass's price ${r.want.usd}, read from the page`, r.passText.toUpperCase().includes(kick) && r.passText.includes(r.want.usd), r.passText);
      ok(`${sz} ${who}: it wears the Christmas dress (the owner: "make it look Christmasy"): red, a deep green edge, white type`, r.xmas && r.passAcc === 'rgb(27, 106, 58)' && r.passInk === 'rgb(255, 255, 255)', { xmas: r.xmas, edge: r.passAcc, ink: r.passInk });
      ok(`${sz} ${who}: ${desk ? 'beside the heading, under the top bar' : 'above the heading, under the top bar'}`, r.passBox.t >= 56 && (desk ? r.passBox.b <= r.cardBox.t : r.passBox.b <= r.cardBox.t && r.passBox.b <= (r.goldBox ? r.goldBox.t : 1e9)), { pass: r.passBox, card: r.cardBox });
      ok(`${sz} ${who}: the Career card and the gold button are on screen${desk ? ', and the hub does not scroll' : ''}`,
        r.cardBox.b <= r.bodyBot && r.goldBox.b <= r.bodyBot && r.off.length === 0 && r.sw === r.vw && (!desk || r.scroll[0] <= r.scroll[1] + 1), { card: r.cardBox, gold: r.goldBox, bodyBot: r.bodyBot, off: r.off.slice(0, 3), scroll: r.scroll });
      await page.waitForTimeout(900);
      ok(`${sz} ${who}: it opens nothing by itself`, (await page.evaluate(() => S.overlay === null && S.screen === 'protour' && !document.getElementById('tourdim') && window.__calls.length === 0)));
    }
    let r = await stage(page, { uid: 'pb-free' });
    let tap = await page.evaluate(() => { document.querySelector('.ft-protour .pt-passgo').click(); return { calls: window.__calls.slice(), ov: S.overlay }; });
    ok(`${sz} a tap starts the pass's own checkout (stubbed)`, tap.calls.join() === 'checkout:create-checkout:tourpass', tap);
    r = await stage(page, {});
    tap = await page.evaluate(() => { document.querySelector('.ft-protour .pt-passgo').click(); return { calls: window.__calls.slice(), ov: S.overlay, mode: S.acctMode }; });
    ok(`${sz} a guest's tap opens the sign in sheet, and no checkout`, tap.ov === 'account' && tap.mode === 'signup' && tap.calls.length === 0, tap);
    r = await stage(page, { uid: 'pb-free' });
    const gone = await page.evaluate(() => { document.querySelector('.ft-protour .pt-passx').click(); return { now: !!document.querySelector('.ft-protour .pt-pass'), ov: S.overlay, calls: window.__calls.length }; });
    ok(`${sz} its X hides it, and opens nothing`, !gone.now && gone.ov === null && gone.calls === 0, gone);
    const again = await page.evaluate(() => { S.screen = 'title'; render(); S.screen = 'protour'; render(); return !!document.querySelector('.ft-protour .pt-pass'); });
    ok(`${sz} ...and it stays hidden for the rest of the day`, !again);
    r = await stage(page, { uid: 'pb-free', x: true });
    ok(`${sz} ...a dismissal from today still holds on a new visit`, !r.pass);
    r = await stage(page, { uid: 'pb-free', x: 'yesterday' });
    ok(`${sz} ...and yesterday's dismissal is over: it is back the next Eastern day`, r.pass);
    await page.context().close();
  }
  {
    // the dismissal keys on the Eastern day: 11:30pm ET is still the same day, 12:30am ET is the next
    const page = await open('2026-12-06T04:30:00Z', 390, 844);
    await stage(page, { uid: 'pb-free' });
    await page.evaluate(() => document.querySelector('.ft-protour .pt-passx').click());
    await page.clock.setSystemTime(new Date('2026-12-06T04:50:00Z'));
    let r = await stage(page, { uid: 'pb-free', keepX: true });
    await page.clock.setSystemTime(new Date('2026-12-06T05:30:00Z'));
    const r2 = await page.evaluate(() => { S.screen = 'title'; render(); S.screen = 'protour'; render(); return !!document.querySelector('.ft-protour .pt-pass'); });
    ok('dismissed at 11:30pm ET: hidden at 11:50pm, back at 12:30am ET', !r.pass && r2, { at1150: r.pass, at0030: r2 });
    await page.context().close();
  }

  // FOUR FIXES (the owner, 2026-12-23). The season's gold button sat behind the floating tab bar on a 1440x900
  // desktop, the captain's pairings pushed the second column of names off a phone, Coin History's total ran under
  // its Close button, and the top bar's avatar was an empty circle on a phone. Each is measured in the page, over states that were broken.
  // the boot splash covers the page for a moment after a load, so it is waited out before anything is hit tested
  const career = async (page) => { await page.waitForFunction(() => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return e && !e.closest('#rtt-boot'); }, null, { timeout: 30000 }); await page.evaluate(() => { reset(); S.mode = 'easy'; S.name = 'Lonnie Hawkins'; S.careerSeed = 20261222;
    CATS.forEach((c, i) => S.slots[c.k] = { golfer: GOLFERS[i * 7].name, value: 84 + (i * 5) % 13 }); S.autoSim = false; S.year = 1; startSeason(false);
    S.pendingTourNews = S.pendingTourVote = S.pendingBracketNews = S.pendingLeagueNews = S.pendingLeagueOffer = null; clearTimeout(seasonTimer); }); };
  head('Career on a desktop: the season\'s gold button is clear of the tab bar');
  for (const [w, h] of [[1000, 700], [1280, 720], [1440, 900], [1920, 1080]]) {
    const page = await open('2026-12-05T16:00:00Z', w, h);
    await stage(page, { uid: 'sn' }); await career(page);
    for (const wk of [0, 6, 7]) for (const meters of [false, true]) {
      const r = await page.evaluate(([wk, meters]) => { S._metersOpen = meters;
        for (let i = 0; i <= wk; i++) { S.evtIndex = i; S.curEvt = null; beginEvent(); while (!S.curEvt.done) simNextRound(); S.curEvt._celebrated = S.curEvt._playoffShown = true; }
        S.season._annAck = { [wk]: true }; S.overlay = null; S.screen = 'season'; render(); clearTimeout(seasonTimer); window.scrollTo(0, 0);
        const bs = [...document.querySelectorAll('.seasonctrl button')], g = bs[0], nav = document.getElementById('rttnav').getBoundingClientRect();
        const free = (e) => { const q = e.getBoundingClientRect(); return [0.05, 0.5, 0.95].every((x) => [0.1, 0.9].every((y) => e.contains(document.elementFromPoint(q.left + q.width * x, q.top + q.height * y)))); };
        return { gold: g.classList.contains('goldfill') && g.innerText.split('\n')[0], b: Math.round(g.getBoundingClientRect().bottom), nav: Math.round(nav.top), n: bs.length, covered: bs.filter((e) => !free(e)).map((e) => e.innerText.slice(0, 20)),
          cut: bs.filter((e) => e.scrollWidth > e.clientWidth + 1).length, sw: document.documentElement.scrollWidth, vw: innerWidth }; }, [wk, meters]);
      ok(`${w}x${h}, event ${wk + 1}${meters ? ', the meters open' : ''}: the gold button and the row under it are on screen, above the bar and take a click`,
        !!r.gold && r.n >= 4 && r.b < r.nav && !r.covered.length && !r.cut && r.sw === r.vw, r);
    }
    await page.context().close();
  }

  head('the captain\'s pairings: every name whole and on the screen');
  for (const [w, h] of [[360, 640], [375, 667], [390, 844], [1440, 900]]) {
    const page = await open('2026-12-05T16:00:00Z', w, h);
    await stage(page, { uid: 'cp' }); await career(page);
    const PAIRS = () => { const out = [], ls = [...document.querySelectorAll('.cappairs .btn')];
      ls.forEach((b) => { const n = b.querySelector('.cp-nm'), r = document.createRange(); r.selectNodeContents(n); const q = [...r.getClientRects()], m = b.querySelector('.cp-meta').getBoundingClientRect(), bx = b.getBoundingClientRect();
        const words = n.textContent.split(/\s+/).length;
        if (bx.right > innerWidth || bx.left < 0 || q.some((x) => x.right > m.left + 0.5 || x.right > innerWidth) || m.right > bx.right || n.scrollWidth > n.clientWidth + 1 || new Set(q.map((x) => Math.round(x.top))).size > words) out.push(n.textContent);
        if (!/^\d+$/.test(b.querySelector('.cp-meta > .small.muted:last-child').firstChild.textContent)) out.push('rating ' + b.innerText.replace(/\s+/g, ' ')); });
      return { n: ls.length, h2: document.querySelector('.screen h2').innerText, bad: out, sw: document.documentElement.scrollWidth, vw: innerWidth }; };
    const good = (r, d) => r.n === 12 && new RegExp('DAY ' + d, 'i').test(r.h2) && !r.bad.length && r.sw <= w;
    let r = await page.evaluate(() => { captainEligible = () => true; S.schedule.push({ teamcup: true, name: 'Cup' }); S.evtIndex = S.schedule.length - 1; S.screen = 'season'; S.overlay = null; render();
      S.cupChoice = 'captain'; S.cupPickTeam = captainPool().slice(0, 12).map((p) => Object.assign({}, p));
      ['Jacob Thorbjornsen', 'Bryson DeChambeau', 'Christiaan Bezuidenhout'].forEach((n, i) => { S.cupPickTeam[i].name = n; }); S.cupDayPairs = S.cupPairBuild = null; render(); }).then(() => page.evaluate(PAIRS));
    ok(`${w}x${h}: Day 1, nobody paired`, good(r, 1), r);
    const tap = (re) => page.evaluate((re) => { [...document.querySelectorAll('.screen button')].find((e) => new RegExp(re, 'i').test(e.innerText)).click(); }, re);
    await tap('auto-pair'); r = await page.evaluate(PAIRS); ok(`${w}x${h}: Day 1, four pairs`, good(r, 1), r);
    await tap('start the cup'); await page.evaluate(() => { clearTimeout(seasonTimer); S.cupPairPrompt = 2; render(); }); await tap('suggest');
    r = await page.evaluate(PAIRS); ok(`${w}x${h}: Day 2, paired, with each record and a whole number for a rating`, good(r, 2), r);
    await page.context().close();
  }

  head('Coin History: the total and the Close button never meet');
  for (const [w, h] of [[360, 640], [375, 667], [390, 844], [1440, 900]]) {
    const page = await open('2026-12-05T16:00:00Z', w, h);
    await stage(page, { uid: 'ch' });
    for (const coins of [0, 48699, 12345678]) {
      const r = await page.evaluate((coins) => { coinBalance = () => coins; S.overlay = null; openCoinLog();
        const bx = (e) => { const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map(Math.round); };
        const ov = document.querySelector('.ov'), x = ov.querySelector('.x').getBoundingClientRect(); return { x: [x.left, x.top, x.right, x.bottom].map(Math.round), total: bx(ov.querySelector('.cl-total')), tag: bx(ov.querySelector('.tag')) }; }, coins);
      const meet = (a, c) => a[0] < c[2] && a[2] > c[0] && a[1] < c[3] && a[3] > c[1];
      ok(`${w}x${h}, ${coins} coins: the total sits under the title, clear of Close`, !meet(r.x, r.total) && !meet(r.x, r.tag) && r.total[1] >= r.tag[3] && r.total[0] >= 0 && r.total[2] <= w, r);
    }
    await page.context().close();
  }

  // opened on the First Tee and left alone past the drawing worker's start, as a player does, with no scroll in between
  head('the top bar\'s avatar is a picture, not an empty circle');
  for (const [w, h] of [[390, 844], [375, 667], [1440, 900]]) for (const [who, o] of [['signed out', {}], ['signed in', { uid: 'av-1' }]]) {
    const page = await open('2026-12-05T16:00:00Z', w, h);
    await stage(page, o); await page.evaluate(() => { S.screen = 'title'; render(); });
    const SCREENS = [['the draft', () => { reset(); S.mode = 'easy'; S.screen = 'draft'; render(); }],
      ['Your Creation', () => { CATS.forEach((c, i) => S.slots[c.k] = { golfer: GOLFERS[i * 7].name, value: 84 }); S.current = null; S.screen = 'build'; render(); }],
      ['a Career season', null]];
    // the home has no avatar in its top row since 2026-12-23: the golfer himself is the picture
    if (w > 900) for (const s of ['title', 'protour']) SCREENS.unshift([s === 'title' ? 'the home' : 'the Pro Tour hub', s]);
    for (const [name, go] of SCREENS) {
      if (name === 'a Career season') await career(page); else if (typeof go === 'string') await page.evaluate((s) => { S.overlay = null; S.screen = s; render(); }, go); else await page.evaluate(go);
      const INK = () => { const im = document.querySelector('.bnprofile img, .ft-me img, .fth .ft-fig .pxfigsm'); if (!im || !im.complete || im.naturalWidth < 8 || im.getBoundingClientRect().width < 16) return 0;
        const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
        const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) n++; return n / (c.width * c.height); };
      await page.waitForFunction((f) => eval('(' + f + ')')() > 0.2, INK.toString(), { timeout: 8000 }).catch(() => {});
      const ink = await page.evaluate(INK), scr = await page.evaluate(() => S.screen);
      ok(`${w}x${h}, ${who}, ${name}: the avatar is drawn`, ink > 0.2, { scr, ink: +ink.toFixed(2) });
    }
    await page.context().close();
  }

  head('page errors');
  ok('none', errs.length === 0, errs.slice(0, 3));
} finally { await b.close(); }
console.log(bad ? `\n${bad} FAILED` : '\nall passed');
process.exit(bad ? 1 : 0);
