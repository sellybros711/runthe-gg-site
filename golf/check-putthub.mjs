/* THE PUTT PUTT HUB, the app's home (the owner, 2026-12-21: "more action than words", "immersed in the world no
 * matter what device you're on").
 *
 *   (nohup python3 -m http.server 8099 &)
 *   node golf/check-putthub.mjs
 *
 * Holds: the world's own picture fills the screen (the plate from the top), its name and stars, the heart chip,
 * the Daily Hole and Members tiles and one Play button, all on the first screen at 390x844, 375x667, 1440x900 and
 * 1280x720, under 45 words. Play opens the main tour, the Daily tile the Daily Hole, Members the Tour Pass for a
 * player without it, All worlds the map. Out of lives, the Play button says so and opens the Daily Hole.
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
  window.__calls = [];
  openPutt = function (x) { window.__calls.push('putt' + (x ? JSON.stringify(x) : '')); };
  openPuttDaily = function () { window.__calls.push('daily'); };
  if (o.out) { const at = Date.now() + 3600e3, st = { v: 2, tours: {}, lives: 0, l9: 1, back: Array(9).fill(at), refillAt: at }; localStorage.setItem(acctKey('bag_ppt_v1'), JSON.stringify(st)); }
  S.overlay = null; S.screen = 'putthub'; render(); return true;
};
const READ = () => {
  const r = (q) => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom) }; };
  const t = (q) => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; };
  const pl = document.querySelector('.ft-putthub .ft-plate'), pb = pl && pl.getBoundingClientRect();
  return { vh: innerHeight, go: r('.pph-go'), goT: t('.pph-go'), nm: t('.pph-nm'), lives: t('.pph-chip.lives'), tiles: document.querySelectorAll('.pph-tile').length,
    plateTop: pb ? Math.round(pb.top) : null, plateImg: pl ? getComputedStyle(pl).backgroundImage : '',
    words: (document.querySelector('.pph') || document.body).innerText.split(/\s+/).filter(Boolean).length };
};

const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
await page.goto(HOST + '/golf/', { waitUntil: 'load' }); await page.waitForTimeout(2500);
const E = (fn, ...a) => page.evaluate(fn, ...a);
try {
  head('one screen, the world behind it');
  for (const [w, h] of [[390, 844], [375, 667], [1440, 900], [1280, 720]]) {
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(150);
    await E(STAGE, {}); await page.waitForTimeout(250);
    const R = await E(READ);
    ok(`${w}x${h}: the world's name, the heart chip, two tiles and Play on the first screen, ${R.words} words`, R.nm && R.lives && R.tiles === 2 && R.go && R.go.b <= R.vh && R.words < 45, R);
    ok(`${w}x${h}: the world's picture starts at the top of the screen`, R.plateTop <= 0 && /putt-[a-z]+-[dp]\.jpg/.test(R.plateImg), { top: R.plateTop, img: R.plateImg.slice(-40) });
  }
  await page.setViewportSize({ width: 390, height: 844 });

  head('every button goes where it says');
  await E(STAGE, {});
  await page.click('.pph-go'); await page.click('[data-k="daily"]'); await page.click('[data-k="map"]');
  const calls = await E(() => window.__calls);
  ok('Play opens the main tour, Daily the Daily Hole, All worlds the map', calls[0] === 'putt{"tour":"main"}' && calls[1] === 'daily' && calls[2] === 'putt', calls);
  await page.click('[data-k="members"]');
  ok('Members without a Tour Pass opens the Tour Pass', (await E(() => S.overlay)) === 'tourpass');

  head('out of lives');
  await E(STAGE, {}); await page.waitForTimeout(900);   // the Tour Pass sheet steps history back a moment after it closes
  await E(STAGE, { out: true }); await page.waitForTimeout(200); let R = await E(READ);
  ok('Play says so and the heart chip counts down', /Out of lives/i.test(R.goT || '') && /Next life in/.test(R.lives || ''), R);
  await page.click('.pph-go');
  ok('...and Play opens the free Daily Hole', (await E(() => window.__calls)).includes('daily'));

  head('page errors');
  ok('none', errs.length === 0, errs.slice(0, 3));
} finally { await b.close(); }
console.log(bad ? `\n${bad} FAILED` : '\nall passed');
process.exit(bad ? 1 : 0);
