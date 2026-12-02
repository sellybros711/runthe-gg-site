/* The Pro Tour hub: one gold button, Career as the flagship, the rest a list (the owner's pick C, 2026-12-02).
 *
 *   (nohup python3 -m http.server 8099 &)
 *   node golf/check-protour-hub.mjs
 *
 *   GOLD     one gold button on the page, and it says what the home's Pro Tour button plays (ftProPlay): Play 18 for a
 *            guest and a new player, Continue with the career's year or the draft for a player who left one.
 *   CAREER   Career is never a row. It is the big card: the golfer, the OVR, the year and its depth for a career, the
 *            mode's own line and a Start a career button for nobody's career. When the gold button continues the
 *            career, the button is on that card. The card is the largest thing on the hub after none.
 *   ROWS     Play 18 (when it is not the gold button), Head to Head and the Spotlight are rows. Head to Head opens its
 *            screen, 1v1 and Foursomes are one tap down. The dailies stay on screen. The tools are a grid of four.
 *   FIT      at 390x844, 1440x900 and 2000x1100 nothing runs off the screen, and a desktop never scrolls.
 *   QUIET    nothing opens by itself; the winter look is under the hub from Dec 4 and not on Oct 10.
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
  const never = function () { return { then: function () { return this; }, catch: function () { return this; } }; };
  sb = { from: function () { return { select: function () { return { eq: function () { return { limit: never, maybeSingle: never, single: never, order: function () { return { limit: never }; } }; }, order: function () { return { limit: never }; }, limit: never }; } }; }, rpc: never, functions: { invoke: never } };
  try { cloudPush = function () {}; } catch (e) {}
  const art = localStorage.getItem('bag_dart_v1');
  localStorage.clear(); localStorage.setItem('bag_tour_done', 'true'); if (art) localStorage.setItem('bag_dart_v1', art);
  for (let i = 1; i < 6; i++) localStorage.setItem(i === 1 ? 'bag_s1_launch_seen' : 'bag_s' + i + '_launch_seen', '1');
  if (o.uid) _walletCache = { paid: 0, lifePurchased: 0, lifeGranted: 0, tokens: 0, passActive: false, passPeriod: '' };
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
  await page.addInitScript(() => { try { localStorage.setItem('bag_tour_done', 'true'); localStorage.setItem('bag_spooky_2026_seen', 'true'); } catch (e) {} });
  await page.clock.setSystemTime(new Date(iso));
  await page.goto(HOST + '/golf/index.html');
  await page.waitForFunction(() => typeof scrProTour === 'function' && typeof ptCareerCard === 'function' && !!document.querySelector('.ft-home'));
  await page.waitForTimeout(400);
  return page;
};
const stage = async (page, o) => { await page.evaluate(([f, o]) => eval('(' + f + ')')(o), [STAGE.toString(), o]); await page.waitForTimeout(300); return page.evaluate(READ); };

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

  head('page errors');
  ok('none', errs.length === 0, errs.slice(0, 3));
} finally { await b.close(); }
console.log(bad ? `\n${bad} FAILED` : '\nall passed');
process.exit(bad ? 1 : 0);
