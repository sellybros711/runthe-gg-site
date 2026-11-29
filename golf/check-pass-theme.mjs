/* The Tour Pass's seasonal dress: Halloween from Oct 4 to Oct 31, then the harvest to the end of Season 2; the
 * holidays from Dec 4 to Dec 31, then frost to the end of Season 3 (Feb 1 2027).
 *
 *   (nohup python3 -m http.server 8099 &)
 *   node golf/check-pass-theme.mjs
 *
 *   WINDOW   the theme turns on and off on the right Eastern days, and Season 4 wears none. A theme rides its
 *            season, so Oct 4 (Season 1's last day) wears none and Halloween starts with the season on Oct 5.
 *   EVERYWHERE  the hub, the tier-up, the claim summary, the purchase screen, the store card and the home
 *            card all carry the theme's class and its drawn pieces
 *   NOTHING ELSE  the theme is colour and drawings: no tier, price or reward moves
 *   COLOURS  the First Tee's Tour Pass card names the theme's word (Hallows, Harvest, Holiday, Frost), never the
 *            season's name, in its colours. The Tour Pass page's ribbon, hero frame and kicker take the live accent
 *            from Season 3; Season 2's stay the purple they shipped with.
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const HOST = process.env.HOST || 'http://localhost:8099';

let bad = 0;
const ok = (n, p, x) => { if (!p) bad++;
  console.log((p ? '  ok   ' : ' FAIL  ') + n + (x !== undefined ? '   ' + JSON.stringify(x).slice(0, 240) : '')); };
const head = (t) => console.log('\n' + t + '\n' + '-'.repeat(t.length));

const b = await chromium.launch();
const errs = [];
try {
  // Noon UTC is 8am Eastern, so each instant below is well inside the Eastern day it names.
  const days = [
    ['2026-10-03T16:00:00Z', null, 1], ['2026-10-04T16:00:00Z', null, 1], ['2026-10-05T16:00:00Z', 'halloween', 2],
    ['2026-10-31T16:00:00Z', 'halloween', 2], ['2026-11-01T16:00:00Z', 'harvest', 2], ['2026-11-26T16:00:00Z', 'harvest', 2],
    ['2026-12-03T16:00:00Z', 'harvest', 2], ['2026-12-04T16:00:00Z', 'holiday', 3], ['2026-12-25T16:00:00Z', 'holiday', 3],
    ['2026-12-31T16:00:00Z', 'holiday', 3], ['2027-01-01T16:00:00Z', 'frost', 3], ['2027-02-01T16:00:00Z', 'frost', 3],
    ['2027-02-02T16:00:00Z', null, 4],
  ];
  head('the window');
  let seen = null; const seen3 = {};
  for (const [at, want, ssn] of days) {
    const page = await b.newPage({ viewport: { width: 430, height: 900 } });
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.clock.setSystemTime(new Date(at));
    await page.goto(HOST + '/golf/index.html');
    await page.waitForFunction(() => typeof passThemeNow === 'function' && typeof passSeason === 'function');
    const r = await page.evaluate(() => ({ th: passThemeNow(), n: passSeason().n, acc: passAcc(), acc2: passAcc2(), cls: passThemeCls(),
      tiers: PASS_TIERS, price: TOURPASS.usd, t5: JSON.stringify(passTierReward(5, 'prem')) }));
    ok(`${at.slice(0, 10)}: ${want || 'no theme'} (Season ${ssn})`, r.th === want && r.n === ssn && (want ? r.cls === ' tpth-' + want : r.cls === ''), r);
    if (r.n === 2) { if (seen) ok(`${at.slice(0, 10)}: the theme moves no number`, r.tiers === seen.tiers && r.price === seen.price && r.t5 === seen.t5); else seen = r; }
    if (r.n === 3) { if (seen3.r) ok(`${at.slice(0, 10)}: the theme moves no number`, r.tiers === seen3.r.tiers && r.price === seen3.r.price && r.t5 === seen3.r.t5); else seen3.r = r; }
    if (want === 'harvest') ok('the harvest wears its own accent', r.acc === '#cf5a26' && r.acc2 === '#f4b84e', r);
    if (want === 'holiday') ok('the holidays wear their own accent', r.acc === '#d8343a' && r.acc2 === '#ffd27a', r);
    if (want === 'frost') ok('frost wears its own accent', r.acc === '#5fb0f0' && r.acc2 === '#cfeeff', r);
    await page.close();
  }

  head('every pass surface wears it');
  const AT = { halloween: '2026-10-12', harvest: '2026-11-12', holiday: '2026-12-12', frost: '2027-01-12' };
  for (const th of Object.keys(AT)) {
    const page = await b.newPage({ viewport: { width: 430, height: 900 } });
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.clock.setSystemTime(new Date(AT[th] + 'T16:00:00Z'));
    await page.goto(HOST + '/golf/index.html');
    await page.waitForFunction(() => typeof overlayPassLevel === 'function');
    const R = await page.evaluate((th) => {
      sbUser = { id: 'x', email: 'x@example.com' };
      const never = function () { return { then: function () { return this; }, catch: function () { return this; } }; };
      sb = { from: function () { return { select: function () { return { eq: function () { return { limit: never, order: function () { return { limit: never }; } }; }, order: function () { return { limit: never }; }, limit: never }; } }; }, rpc: never, functions: { invoke: never } };
      _walletCache = { paid: 0, lifePurchased: 0, lifeGranted: 0, tokens: 0, passActive: false, passPeriod: 'S' + passSeason().n };
      const cls = 'tpth-' + th, out = {};
      const probe = (name, fn) => { const d = document.createElement('div'); document.body.appendChild(d);
        try { fn(d); const root = d.firstElementChild; out[name] = { cls: !!(root && root.classList.contains(cls)) || !!d.querySelector('.' + cls), deco: !!d.querySelector('.tpdeco,.tpdc') }; }
        catch (e) { out[name] = { err: String(e) }; } d.remove(); };
      probe('hub', (d) => { S.overlay = 'tourpass'; overlayTourPass(d); });
      probe('levelup', (d) => { S.passLevel = { xp0: 0, tier0: 0, xp1: passXpForTierX(2), tier1: 2 }; overlayPassLevel(d); S.passLevel = null; });
      probe('claim', (d) => { S.passClaimSummary = { n: 1, coins: 100, packs: {}, shards: {}, cos: [] }; overlayPassClaim(d); });
      probe('purchased', (d) => { S.purchased = { kind: 'pass' }; overlayPurchased(d); });
      probe('launch', (d) => { overlaySeasonLaunch(d); });
      probe('store', (d) => { d.appendChild(bucketShopNode('pass')); });
      probe('home', (d) => { d.appendChild(tourPassCard()); });
      S.overlay = null; return out;
    }, th);
    for (const k of Object.keys(R)) ok(`${th}: the ${k} wears the theme and its pieces`, R[k].cls && R[k].deco, R[k]);
    await page.close();
  }
  head('the home card and the Tour Pass page wear the colours');
  // Season 2 shipped a purple ribbon and hero frame; those stay. From Season 3 they take the live accent.
  const PURPLE = { rib: 'linear-gradient(rgb(192, 107, 255), rgb(122, 47, 208))', bd: 'rgba(167, 139, 250, 0.5)', kick: 'rgb(201, 170, 255)' };
  const CARD = { '2026-10-10': ['halloween', 'Season 2 · Hallows'], '2026-11-12': ['harvest', 'Season 2 · Harvest'], '2026-12-05': ['holiday', 'Season 3 · Holiday'],
    '2026-12-26': ['holiday', 'Season 3 · Holiday'], '2027-01-10': ['frost', 'Season 3 · Frost'], '2027-02-01': ['frost', 'Season 3 · Frost'] };
  for (const day of Object.keys(CARD)) {
    const [th, kick] = CARD[day];
    const page = await b.newPage({ viewport: { width: 430, height: 900 } });
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.clock.setSystemTime(new Date(day + 'T16:00:00Z'));
    await page.goto(HOST + '/golf/index.html');
    await page.waitForFunction(() => typeof ftPassTrack === 'function' && typeof overlayTourPass === 'function');
    const R = await page.evaluate(() => {
      const never = function () { return { then: function () { return this; }, catch: function () { return this; } }; };
      sb = { from: function () { return { select: function () { return { eq: function () { return { limit: never, order: function () { return { limit: never }; } }; }, order: function () { return { limit: never }; }, limit: never }; } }; }, rpc: never, functions: { invoke: never } };
      const n = passSeason().n, col = PASS_THEME_COL[passThemeNow()] || [], out = { n, name: passSeasonDef().name, col };
      const card = ftPassTrack(false); document.body.appendChild(card);
      out.kick = card.querySelector('.ptk-k').textContent; out.ac1 = card.style.getPropertyValue('--ac1'); out.ac2 = card.style.getPropertyValue('--ac2');
      out.cardTxt = card.textContent.replace(/\s+/g, ' '); out.aria = card.getAttribute('aria-label'); card.remove();
      // what a gradient and a colour built from the live accent compute to, for comparing against the page
      const want = document.createElement('div'); document.body.appendChild(want);
      want.style.background = `linear-gradient(180deg,${_logoShade(passAcc(), .12)},${_logoShade(passAcc(), -.38)})`; want.style.borderColor = hexRgba(passAcc2(), .6); want.style.color = passAcc2();
      const ws = getComputedStyle(want); out.want = { rib: ws.backgroundImage, bd: ws.borderTopColor, kick: ws.color }; want.remove();
      const look = (d) => { const r = d.querySelector('.tps-ribbon'), h = d.querySelector('.tps-hero'), k = d.querySelector('.tps-hero .tps-kick');
        return { rib: r ? getComputedStyle(r).backgroundImage : null, bd: h ? getComputedStyle(h).borderTopColor : null, kick: k ? getComputedStyle(k).color : null }; };
      // signed out: the sales page, with the ribbon and the hero
      sbUser = null; let d = document.createElement('div'); document.body.appendChild(d); S.overlay = 'tourpass'; overlayTourPass(d); out.out = look(d); d.remove();
      // signed in without the pass: the track page's Go Pro hero
      sbUser = { id: 'x', email: 'x@example.com' };
      _walletCache = { paid: 0, lifePurchased: 0, lifeGranted: 0, tokens: 0, passActive: false, passPeriod: '' };
      d = document.createElement('div'); document.body.appendChild(d); overlayTourPass(d); out.gopro = look(d); d.remove();
      S.overlay = null; sbUser = null; return out; });
    // Season 2's card shipped with its own hand-picked pair; Season 3's comes from PASS_THEME_COL (light, strong)
    const S2CARD = { halloween: ['#ffb860', '#ff7a1f'], harvest: ['#ffc27a', '#e0782a'] }, pair = S2CARD[th] || [R.col[1], R.col[0]];
    ok(`${day}: the home card says "${kick}" in the ${th} colours`, R.kick === kick && R.ac1 === pair[0] && R.ac2 === pair[1], R);
    ok(`${day}: the home card never names the season`, !(R.cardTxt + ' ' + R.aria).includes(R.name), R.name);
    if (R.n === 2) {
      ok(`${day}: Season 2's ribbon, hero frame and kicker stay purple`, R.out.rib === PURPLE.rib && R.out.bd === PURPLE.bd && R.out.kick === PURPLE.kick, R.out);
      ok(`${day}: Season 2's Go Pro frame stays purple`, R.gopro.bd === PURPLE.bd && R.gopro.kick === PURPLE.kick, R.gopro);
    } else {
      ok(`${day}: the ribbon, hero frame and kicker take the ${th} accent`, R.out.rib === R.want.rib && R.out.bd === R.want.bd && R.out.kick === R.want.kick && R.out.rib !== PURPLE.rib, { got: R.out, want: R.want });
      ok(`${day}: so does the Go Pro frame`, R.gopro.bd === R.want.bd && R.gopro.kick === R.want.kick, R.gopro);
    }
    await page.close();
  }

  head('page errors');
  ok('none', errs.length === 0, errs.slice(0, 3));
} finally { await b.close(); }
console.log(bad ? `\n${bad} FAILED` : '\nall passed');
process.exit(bad ? 1 : 0);
