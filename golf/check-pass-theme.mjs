/* The Tour Pass's seasonal dress: Halloween from Oct 4 to Oct 31, then the harvest to the end of Season 2; then one
 * winter look (frost) for all of Season 3, Dec 4 to Feb 1 2027, with two short dresses on top of it: Christmas from
 * Dec 20 to Dec 27 and New Year from Dec 31 to Jan 3 (the owner, 2026-11-29).
 *
 *   (nohup python3 -m http.server 8099 &)
 *   node golf/check-pass-theme.mjs
 *
 *   WINDOW   the theme turns on and off on the right Eastern days, and Season 4 wears none. A theme rides its
 *            season, so Oct 4 (Season 1's last day) wears none and Halloween starts with the season on Oct 5.
 *   EVERYWHERE  the hub, the tier-up, the claim summary, the purchase screen, the store card and the home
 *            card all carry the theme's class and its drawn pieces
 *   NOTHING ELSE  the theme is colour and drawings: no tier, price or reward moves
 *   COLOURS  the First Tee's Tour Pass (in the Today bar) names the theme's word (Hallows, Harvest, Winter) or the short dress's
 *            (Christmas, New Year), never the season's name, in the theme's colours. The Tour Pass page's offer panel (its strip, frame and kicker) takes the live accent
 *            from Season 3; Season 2's stay the purple they shipped with.
 *   WINTER   the First Tee's winter look (night sky, snow, lights) shows only from Dec 4 to Feb 1, the Christmas tree
 *            and presents only from Dec 20 to Dec 27, the fireworks only from Dec 31 to Jan 3, and Season 2's dates
 *            and scenes are as they shipped. The snow and the lights hold still for reduced motion.
 *   COVER    at 390 x 844 and 1440 x 900, no winter piece is on top of a button, the pin sheet, the Today bar,
 *            a door, a board row or a price: on the home, the Pro Tour hub, the Shop, Leaders and the Tour Pass.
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
    ['2026-12-03T16:00:00Z', 'harvest', 2], ['2026-12-04T16:00:00Z', 'frost', 3], ['2026-12-25T16:00:00Z', 'frost', 3],
    ['2026-12-31T16:00:00Z', 'frost', 3], ['2027-01-01T16:00:00Z', 'frost', 3], ['2027-02-01T16:00:00Z', 'frost', 3],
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
    if (want === 'frost') ok(`${at.slice(0, 10)}: the winter look wears the frost accent`, r.acc === '#5fb0f0' && r.acc2 === '#cfeeff', r);
    await page.close();
  }

  head('every pass surface wears it');
  // holiday is no longer on the calendar (the season is one winter look), but its dress stays in the game for
  // ?ptheme=holiday, so it is still held here through that switch
  const AT = { halloween: '2026-10-12', harvest: '2026-11-12', holiday: '2026-12-12', frost: '2027-01-12' }, VIA = { holiday: '?ptheme=holiday' };
  for (const th of Object.keys(AT)) {
    const page = await b.newPage({ viewport: { width: 430, height: 900 } });
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.clock.setSystemTime(new Date(AT[th] + 'T16:00:00Z'));
    await page.goto(HOST + '/golf/index.html' + (VIA[th] || ''));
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
  // Season 2 shipped a purple ribbon and hero frame; those stay (now the offer panel's strip and frame). From Season 3 they take the live accent.
  const PURPLE = { rib: 'linear-gradient(rgb(192, 107, 255), rgb(122, 47, 208))', bd: 'rgba(167, 139, 250, 0.5)', kick: 'rgb(201, 170, 255)' };
  const CARD = { '2026-10-10': ['halloween', 'Season 2 · Hallows'], '2026-11-12': ['harvest', 'Season 2 · Harvest'], '2026-12-05': ['frost', 'Season 3 · Winter'],
    '2026-12-19': ['frost', 'Season 3 · Winter'], '2026-12-20': ['frost', 'Season 3 · Christmas'], '2026-12-27': ['frost', 'Season 3 · Christmas'],
    '2026-12-28': ['frost', 'Season 3 · Winter'], '2026-12-31': ['frost', 'Season 3 · New Year'], '2027-01-03': ['frost', 'Season 3 · New Year'],
    '2027-01-10': ['frost', 'Season 3 · Winter'], '2027-02-01': ['frost', 'Season 3 · Winter'] };
  for (const day of Object.keys(CARD)) {
    const [th, kick] = CARD[day];
    const page = await b.newPage({ viewport: { width: 430, height: 900 } });
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.clock.setSystemTime(new Date(day + 'T16:00:00Z'));
    await page.goto(HOST + '/golf/index.html');
    await page.waitForFunction(() => typeof ftPassMini === 'function' && typeof overlayTourPass === 'function');
    const R = await page.evaluate(() => {
      const never = function () { return { then: function () { return this; }, catch: function () { return this; } }; };
      sb = { from: function () { return { select: function () { return { eq: function () { return { limit: never, order: function () { return { limit: never }; } }; }, order: function () { return { limit: never }; }, limit: never }; } }; }, rpc: never, functions: { invoke: never } };
      const n = passSeason().n, col = PASS_THEME_COL[passThemeNow()] || [], out = { n, name: passSeasonDef().name, col };
      const card = ftPassMini(); document.body.appendChild(card);
      out.kick = card.querySelector('.ft-tdk').textContent; out.ac1 = card.style.getPropertyValue('--ac1'); out.ac2 = card.style.getPropertyValue('--ac2');
      out.cardTxt = card.textContent.replace(/\s+/g, ' '); out.aria = card.getAttribute('aria-label'); card.remove();
      // what a gradient and a colour built from the live accent compute to, for comparing against the page
      const want = document.createElement('div'); document.body.appendChild(want);
      want.style.background = `linear-gradient(180deg,${_logoShade(passAcc(), .12)},${_logoShade(passAcc(), -.38)})`; want.style.borderColor = hexRgba(passAcc2(), .6); want.style.color = passAcc2();
      const ws = getComputedStyle(want); out.want = { rib: ws.backgroundImage, bd: ws.borderTopColor, kick: ws.color }; want.remove();
      const look = (d) => { const h = d.querySelector('.tpm-panel.offer'), k = h && h.querySelector('.tpm-offk');   // the offer panel: its strip, its frame and its kicker
        return { rib: h ? getComputedStyle(h, '::before').backgroundImage : null, bd: h ? getComputedStyle(h).borderTopColor : null, kick: k ? getComputedStyle(k).color : null }; };
      // signed out: the offer panel
      sbUser = null; let d = document.createElement('div'); document.body.appendChild(d); S.overlay = 'tourpass'; overlayTourPass(d); out.out = look(d); d.remove();
      // signed in without the pass: the same panel
      sbUser = { id: 'x', email: 'x@example.com' };
      _walletCache = { paid: 0, lifePurchased: 0, lifeGranted: 0, tokens: 0, passActive: false, passPeriod: '' };
      d = document.createElement('div'); document.body.appendChild(d); overlayTourPass(d); out.gopro = look(d); d.remove();
      S.overlay = null; sbUser = null; return out; });
    // Season 2's card shipped with its own hand-picked pair; Season 3's comes from PASS_THEME_COL (light, strong)
    const S2CARD = { halloween: ['#ffb860', '#ff7a1f'], harvest: ['#ffc27a', '#e0782a'] }, pair = S2CARD[th] || [R.col[1], R.col[0]];
    ok(`${day}: the home card says "${kick}" in the ${th} colours`, R.kick === kick && R.ac1 === pair[0] && R.ac2 === pair[1], R);
    ok(`${day}: the home card never names the season`, !(R.cardTxt + ' ' + R.aria).includes(R.name) && !/wonderlinks/i.test(R.cardTxt + ' ' + R.aria), R.name);
    if (R.n === 2) {
      ok(`${day}: Season 2's strip, offer frame and kicker stay purple`, R.out.rib === PURPLE.rib && R.out.bd === PURPLE.bd && R.out.kick === PURPLE.kick, R.out);
      ok(`${day}: Season 2's signed in offer stays purple`, R.gopro.rib === PURPLE.rib && R.gopro.bd === PURPLE.bd && R.gopro.kick === PURPLE.kick, R.gopro);
    } else {
      ok(`${day}: the strip, offer frame and kicker take the ${th} accent`, R.out.rib === R.want.rib && R.out.bd === R.want.bd && R.out.kick === R.want.kick && R.out.rib !== PURPLE.rib, { got: R.out, want: R.want });
      ok(`${day}: so does the signed in offer`, R.gopro.rib === R.want.rib && R.gopro.bd === R.want.bd && R.gopro.kick === R.want.kick, R.gopro);
    }
    await page.close();
  }

  // ---- WINTER: the First Tee's winter look, its two short dresses, and what they may never sit on ----
  const wOpen = async (iso, w, h, reduced) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.route(/supabase|googlesyndication|google-analytics|googletagmanager|jsdelivr/, (r) => r.abort());
    await page.addInitScript(() => { try { localStorage.setItem('bag_tour_done', 'true'); localStorage.setItem('bag_spooky_2026_seen', 'true');
      for (let i = 1; i < 6; i++) localStorage.setItem(i === 1 ? 'bag_s1_launch_seen' : 'bag_s' + i + '_launch_seen', '1'); } catch (e) {} });
    await page.clock.setSystemTime(new Date(iso));
    await page.goto(HOST + '/golf/index.html');
    await page.waitForFunction(() => typeof scrTitle === 'function' && typeof wlScene === 'function' && typeof S === 'object' && !!document.querySelector('.ft-home'));
    await page.evaluate(() => {
      sbUser = { id: 'wl-rig', email: 'x@example.com' };
      const never = function () { return { then: function () { return this; }, catch: function () { return this; } }; };
      sb = { from: function () { return { select: function () { return { eq: function () { return { limit: never, order: function () { return { limit: never }; } }; }, order: function () { return { limit: never }; }, limit: never }; } }; }, rpc: never, functions: { invoke: never } };
      _walletCache = { paid: 0, lifePurchased: 0, lifeGranted: 0, tokens: 0, passActive: true, passPeriod: 'S' + passSeason().n };
      try { cloudPush = function () {}; } catch (e) {} });
    return page;
  };
  // a closing sheet pops a history entry a beat later, so close first, let it land, then open the screen asked for
  const wShow = async (page, scr) => {
    await page.evaluate(() => { S.overlay = null; S.ftSheetOpen = false; S.screen = 'title'; render(); });
    await page.waitForTimeout(350);
    await page.evaluate((scr) => {
      if (scr === 'pass') S.overlay = 'tourpass'; else if (scr === 'protour') S.screen = 'protour';
      else if (scr === 'shop') { S.overlay = 'shop'; S.shopSec = 'packs'; } else if (scr === 'leaders') S.overlay = 'leaderboard';
      render(); }, scr);
    await page.waitForTimeout(350);
  };
  const wLook = (page) => page.evaluate(() => { const q = (s) => document.querySelectorAll(s).length, sc = document.querySelector('.ft-home .ft-scene'), k = (/^Tour Pass\. ([^.]+)\./.exec((document.querySelector('.fth-pass') || document.querySelector('#rttnav [data-nav="pass"]')).getAttribute('aria-label')) || [])[1], view = (document.querySelector('.fth-cam') || { dataset: {} }).dataset.base;
    const an = (s) => { const e = document.querySelector(s); return e ? getComputedStyle(e).animationName : null; };
    return { season: passSeason().n, theme: passThemeNow(), dress: passDressNow(), winter: !!(sc && sc.classList.contains('winter')), spooky: !!(sc && sc.classList.contains('spooky')), harvest: !!(sc && sc.classList.contains('harvest')),
      pieces: q('.wl-x'), flakes: q('.wl-snow i'), lights: q('.wl-lights .wl-g i'), view, bursts: q('.wl-fw i'),
      cap: q('.ft-play > .fth-cap'), kick: k, snowAnim: an('.wl-snow i'), lightAnim: an('.wl-lights .wl-g'), burstAnim: an('.wl-fw i'),
      burstOp: (() => { const e = document.querySelector('.wl-fw i'); return e ? +getComputedStyle(e).opacity : null; })(),
      tops: new Set([].map.call(document.querySelectorAll('.wl-snow i'), (e) => e.style.top)).size }; });

  head('the winter look shows only in Season 3, and each short dress only in its window');
  {
    const page = await wOpen('2026-12-05T16:00:00Z', 1440, 900);
    const T = await page.evaluate(() => ({ s2: JSON.stringify(PASS_SEASONS[2].themes), s2dress: PASS_SEASONS[2].dress || null, s2ev: PASS_SEASONS[2].events.map((e) => [e.id, e.from, e.to, e.mult].join(':')).join(' '),
      s3: JSON.stringify(PASS_SEASONS[3].themes), s3dress: JSON.stringify(PASS_SEASONS[3].dress), s3ev: PASS_SEASONS[3].events.map((e) => [e.id, e.from, e.to, e.mult].join(':')).join(' '),
      s3weeks: PASS_SEASONS[3].chalWeeks.map((c) => c.day + ':' + c.list.length).join(' '), name: PASS_SEASONS[3].name }));
    ok('Season 2\'s dates are untouched: Halloween Oct 4 to 31, the harvest Nov 1 to Dec 3, and no short dress',
      T.s2 === '[{"id":"halloween","from":20261004,"to":20261031},{"id":"harvest","from":20261101,"to":20261203}]' && T.s2dress === null && T.s2ev === 'halloween:20261030:20261101:2 thanksgiving:20261126:20261129:2', T);
    ok('Season 3 is one winter look for all 60 days: frost from Dec 4 to Feb 1', T.s3 === '[{"id":"frost","from":20261204,"to":20270201}]' && T.name === 'Winter Wonderlinks', T);
    ok('...with Christmas from Dec 20 to 27 and New Year from Dec 31 to Jan 3 on top', T.s3dress === '[{"id":"christmas","from":20261220,"to":20261227},{"id":"newyear","from":20261231,"to":20270103}]', T.s3dress);
    ok('the Double XP weekends and the challenge weeks are exactly as they were', T.s3ev === 'christmas:20261224:20261227:2 newyear:20261231:20270103:2' && T.s3weeks === '20261224:3 20261231:3', T);
    await page.context().close();
  }
  // Eastern is UTC-4 in October and UTC-5 from November: 04:30Z is 11:30pm the day before, 05:30Z is half past midnight.
  const WIN = [
    ['2026-10-10T16:00:00Z', 'Oct 10', 2, 'spooky', null], ['2026-11-12T16:00:00Z', 'Nov 12', 2, 'harvest', null],
    ['2026-12-04T04:30:00Z', 'Dec 3, 11:30pm', 2, 'harvest', null], ['2026-12-04T05:30:00Z', 'Dec 4, 12:30am', 3, 'winter', null],
    ['2026-12-19T16:00:00Z', 'Dec 19', 3, 'winter', null], ['2026-12-20T05:30:00Z', 'Dec 20, 12:30am', 3, 'winter', 'christmas'],
    ['2026-12-27T16:00:00Z', 'Dec 27', 3, 'winter', 'christmas'], ['2026-12-28T05:30:00Z', 'Dec 28, 12:30am', 3, 'winter', null],
    ['2026-12-30T16:00:00Z', 'Dec 30', 3, 'winter', null], ['2026-12-31T05:30:00Z', 'Dec 31, 12:30am', 3, 'winter', 'newyear'],
    ['2027-01-01T01:30:00Z', 'Dec 31, 8:30pm', 3, 'winter', 'newyear'], ['2027-01-03T16:00:00Z', 'Jan 3', 3, 'winter', 'newyear'],
    ['2027-01-04T05:30:00Z', 'Jan 4, 12:30am', 3, 'winter', null], ['2027-01-10T16:00:00Z', 'Jan 10', 3, 'winter', null],
    ['2027-02-01T16:00:00Z', 'Feb 1', 3, 'winter', null], ['2027-02-02T05:30:00Z', 'Feb 2, 12:30am', 4, null, null],
  ];
  for (const [iso, label, ssn, scene, dress] of WIN) {
    const page = await wOpen(iso, 1440, 900);
    await wShow(page, 'home');
    const L = await wLook(page);
    const isW = scene === 'winter';
    ok(`${label}: Season ${ssn}, ${scene || 'the plain'} home${dress ? ', dressed for ' + dress : ''}`,
      L.season === ssn && L.winter === isW && L.spooky === (scene === 'spooky') && L.harvest === (scene === 'harvest') && L.dress === dress, L);
    if (isW) ok(`${label}: the winter view, the lights, the snow and the snow on both big buttons are up`, /^(winter|xmas)$/.test(L.view) && L.lights >= 16 && L.flakes >= 40 && L.cap === 2 && L.snowAnim === 'wlFall' && L.lightAnim === 'wlTwinkle', L);
    else ok(`${label}: no winter piece anywhere on the home`, L.pieces === 0 && L.flakes === 0 && L.cap === 0 && !/^(winter|xmas)$/.test(L.view), L);
    // the tree, the presents and the lit clubhouse are drawn into the Christmas view (golf/build-home-tee.mjs base xmas)
    ok(`${label}: the tree and presents ${dress === 'christmas' ? 'are by the golfer' : 'are not out'}`, (L.view === 'xmas') === (dress === 'christmas'), L);
    if (scene) ok(`${label}: the pass wears the season's word`, L.kick === 'Season ' + ssn + ' · ' + (dress === 'christmas' ? 'Christmas' : dress === 'newyear' ? 'New Year' : { winter: 'Winter', spooky: 'Hallows', harvest: 'Harvest' }[scene]), L.kick);
    ok(`${label}: the fireworks ${dress === 'newyear' ? 'are in the sky' : 'are not up'}`, dress === 'newyear' ? (L.bursts >= 3 && L.burstAnim === 'wlBurst') : L.bursts === 0, L);
    if (!isW) { for (const scr of ['protour', 'shop', 'leaders']) { await wShow(page, scr);
      ok(`${label}: no snow cap or lights on ${scr}`, (await page.evaluate(() => document.querySelectorAll('.wl-x').length)) === 0); } }
    await page.context().close();
  }

  head('reduced motion: the snow and the lights hold still, the fireworks stand in bloom');
  {
    const page = await wOpen('2027-01-01T01:30:00Z', 1440, 900, true);
    await wShow(page, 'home');
    const L = await wLook(page);
    ok('the snow is up and still, hanging through the air', L.flakes >= 40 && L.snowAnim === 'none' && L.tops > 20, L);
    ok('the lights do not twinkle', L.lightAnim === 'none', L);
    ok('the fireworks are up, still and in bloom', L.bursts >= 3 && L.burstAnim === 'none' && L.burstOp > 0.8, L);
    await page.context().close();
  }

  head('nothing covers a button, the Today bar, the pin sheet, a door, a board row or a price');
  // Each control is probed on a grid. First as the page is, to keep only the points where the control itself is on
  // top (a tile scrolled out of its row is not). Then with every winter piece made hit-testable: the element on top
  // at a kept point must still not be a winter piece (one inside the control itself, like the tree in the golfer's
  // button, is the control's own).
  const cover = (page) => page.evaluate(() => {
    const ov = document.querySelector('#app > .ov'), roots = ov ? [ov] : [].slice.call(document.querySelectorAll('#app .ft, #rttnav')), bad = [], pts = []; let n = 0;
    const sel = 'button,a[href],[role=button],input,select,.ft-sheet,.ft-today,.ft-tdpass,.ft-tdpins,.ft-cd,.ft-door,.fth-logo,.fth-notes,.fth-dock,.ft-tag,.ft-giftnote,.lb,.lbpod,.gcard,[class*="price"]';
    roots.forEach((root) => root.querySelectorAll(sel).forEach((el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth || cs.visibility === 'hidden') return; let mine = 0;
      for (const fx of [0.04, 0.27, 0.5, 0.73, 0.96]) for (const fy of [0.06, 0.5, 0.94]) { const x = r.left + r.width * fx, y = r.top + r.height * fy;
        if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
        const hit = document.elementFromPoint(x, y); if (hit && (hit === el || el.contains(hit))) { pts.push([el, x, y]); mine++; } }
      if (mine) n++; }));
    const st = document.createElement('style'); st.textContent = '.wl-x,.wl-x *,.tpdeco,.tpdeco *{pointer-events:auto!important}'; document.head.appendChild(st);
    pts.forEach(([el, x, y]) => { const hit = document.elementFromPoint(x, y), d = hit && hit.closest('.wl-x,.tpdeco');
      if (d && !el.contains(d)) bad.push((el.className || el.tagName).toString().slice(0, 30) + ' under ' + d.className + ' at ' + Math.round(x) + ',' + Math.round(y)); });
    st.remove();
    const q = (s) => roots.reduce((a, root) => a + root.querySelectorAll(s).length, 0);
    return { n, bad: bad.slice(0, 4), flakes: q('.wl-snow i'), cap: q('.wl-cap'), string: q('.wl-string'), passLights: q('.tpdeco .tpd-lights') };
  });
  for (const [w, h] of [[390, 844], [1440, 900]]) for (const [iso, label] of [['2026-12-05T16:00:00Z', 'Dec 5'], ['2026-12-22T16:00:00Z', 'Christmas'], ['2027-01-01T01:30:00Z', 'New Year']]) {
    const page = await wOpen(iso, w, h);
    for (const scr of ['home', 'protour', 'shop', 'leaders', 'pass']) {
      await wShow(page, scr);
      let C = await cover(page);
      for (let i = 0; i < 4 && C.n < 4; i++) { await page.waitForTimeout(400); C = await cover(page); }   // a redraw in flight has no controls yet
      ok(`${w}x${h} ${label}, ${scr}: nothing is covered (${C.n} controls probed)`, C.n >= 4 && C.bad.length === 0, C);
      if (label === 'Dec 5') {
        if (scr === 'home') ok(`${w}x${h}: the home wears the whole look`, C.flakes >= 40 && (await page.evaluate(() => document.querySelectorAll('.ft-play > .fth-cap').length)) === 2, C);
        if (scr === 'protour' || scr === 'shop' || scr === 'leaders') ok(`${w}x${h}: ${scr} has the snow cap and the small string of lights`, C.cap === 1 && C.string === 1, C);
        if (scr === 'pass') ok(`${w}x${h}: the Tour Pass page has its string of lights`, C.passLights === 1, C);
      }
    }
    // the Christmas tree and presents are in the picture: clear of the golfer, on the screen and under no control
    if (label === 'Christmas') { await wShow(page, 'home');
      const X = await page.evaluate(() => { const c = document.querySelector('.fth-cam'), m = /translate\(([-\d.]+)px, ?([-\d.]+)px\) scale\(([\d.]+)\)/.exec(c.style.transform), T = innerWidth < 900 ? [604, 1040, 774, 1280] : [820, 520, 1070, 900];
        const tree = { l: +m[1] + T[0] * m[3], t: +m[2] + T[1] * m[3], r: +m[1] + T[2] * m[3], b: +m[2] + T[3] * m[3] }, hit = (r) => tree.l < r.right && tree.r > r.left && tree.t < r.bottom && tree.b > r.top;
        return { base: c.dataset.base, tree, vw: innerWidth, vh: innerHeight, over: [].filter.call(document.querySelectorAll('.fth-logo,.ft-door,.fth-tb > button,.fth-notes > *,.fth-dock'), (e) => hit(e.getBoundingClientRect())).map((e) => e.className) }; });
      ok(`${w}x${h} Christmas: the tree and presents are on screen and over no other control`, X.base === 'xmas' && !X.over.length && X.tree.r <= X.vw + 1 && X.tree.l >= 0 && X.tree.b <= X.vh, X); }
    await page.context().close();
  }

  head('page errors');
  ok('none', errs.length === 0, errs.slice(0, 3));
} finally { await b.close(); }
console.log(bad ? `\n${bad} FAILED` : '\nall passed');
process.exit(bad ? 1 : 0);
