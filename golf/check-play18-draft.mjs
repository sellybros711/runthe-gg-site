/* PLAY 18: THE DRAFT AND YOUR CREATION (the owner's pick, "the card", 2026-12-23).
 *
 *   (nohup python3 -m http.server 8099 &)
 *   node golf/check-play18-draft.mjs
 *   BASE=http://localhost:8098 node golf/check-play18-draft.mjs     and Career, box for box, against another build
 *
 * Holds:
 *   ONE SCREEN   first spin, mid draft and Your Creation fit the window with nothing to scroll, the action on
 *                screen and no two pieces on top of each other, from 360x640 to 2000x1600, and with a sticky ad up.
 *   THE DRAFT    Spin claims the attempt, eight taps draft eight skills, a re-spin counts down and runs out, the
 *                number shown is the number drafted, and it ends on Your Creation. Tee off starts the round.
 *   THE STARS    are today's course's own three (dCourseSkillTop), on every piece that wears one.
 *   NO GUIDE     nothing opens by itself, for a first timer either. The ? opens the odds from PULL_RATES.
 *   CAREER       the Career draft and build are the old screens: their own pieces, none of these. With BASE set,
 *                every element is in the same box as on that build.
 */
import { chromium } from 'playwright';

const HOST = process.env.HOST || 'http://localhost:8099', BASE = process.env.BASE || '';
let bad = 0;
const ok = (n, p, x) => { if (!p) bad++;
  console.log((p ? '  ok   ' : ' FAIL  ') + n + (x !== undefined && !p ? '   ' + JSON.stringify(x).slice(0, 600) : '')); };
const head = (t) => console.log('\n' + t + '\n' + '-'.repeat(t.length));
const PICKS = [['dist', 'Neal Shipley', 87], ['sht', 'Sergio Garcia', 90], ['put', 'Gary Woodland', 87], ['clu', 'Ian Poulter', 92],
  ['bnk', 'José María Olazábal', 88], ['app', "Mark O'Meara", 88], ['scr', 'C.T. Pan', 79], ['acc', 'Christiaan Bezuidenhout', 88]];

const STAGE = ({ state, picks, first }) => {
  localStorage.clear(); if (!first) { localStorage.setItem('bag_tour_done', 'true'); }
  for (let i = 1; i < 8; i++) localStorage.setItem('bag_s' + i + '_launch_seen', '1');
  sb = null; sbUser = null; S.overlay = null; S.p18dSheet = null;
  if (/^career/.test(state)) { reset(); S.daily = false; S.name = 'Your Golfer'; } else { startDailyChallenge(); }
  const put = (a) => a.forEach(([k, n, v]) => { S.slots[k] = { golfer: n, value: v }; });
  // the longest name in the pool, so the worst case is the one measured
  const g = GOLFERS.slice().sort((a, b) => b.name.length - a.name.length)[0];
  if (/mid$/.test(state)) { put(picks.slice(0, 3)); S.reSpins = 1; S.current = g; }
  if (/build$/.test(state)) put(picks);
  S.screen = /build$/.test(state) ? 'build' : 'draft'; render(); scrollTo(0, 0);
};
const READ = () => {
  const q = (s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length);
  const box = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; };
  const P = {}; ['.head', '.p18drate', '.p18dcard', '.p18dcourse', '.p18dstrip', '.p18dttl', '.p18dsw', '.p18dwinbox', '.p18drad', '.p18dgo', '.p18dsk', '.p18dre', '.p18dhero>.p18dweb', '.p18dfig img']
    .forEach((s) => { const e = q(s); if (e.length) P[s] = e.map(box); });
  // pieces that must never touch (the golfer may stand near his rating, his picture has clear edges)
  const zones = ['.head', '.p18dcard', '.p18dcourse', '.p18dstrip', '.p18dttl', '.p18dsw', '.p18dwinbox', '.p18drad', '.p18dgo'].filter((s) => P[s] && !(s === '.p18dgo' && P['.p18dcard']));
  const hits = []; zones.forEach((a, i) => zones.slice(i + 1).forEach((b) => { const x = P[a][0], y = P[b][0];
    if (Math.min(x.r, y.r) - Math.max(x.l, y.l) > 1 && Math.min(x.b, y.b) - Math.max(x.t, y.t) > 1) hits.push(a + ' over ' + b); }));
  if (P['.p18drate'] && P['.p18dhero>.p18dweb'] && P['.p18drate'][0].r > P['.p18dhero>.p18dweb'][0].l) hits.push('rating over web');
  // words cut off inside their own box
  const cut = q('.p18dttl .t,.p18dpn,.p18dsk .l,.p18dsl .a,.p18dsl .n,.p18dgo b,.p18dre,.p18dsw>div,.p18dcn,.p18dcm').filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.className + ':' + e.textContent.trim().slice(0, 30));
  const vh = innerHeight - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sticky-ad-h')) || 0);
  const all = Object.values(P).flat(), out = all.filter((b) => b.b > vh + 1 || b.r > innerWidth + 1 || b.l < -1).length;
  return { screen: S.screen, vh, scroll: document.documentElement.scrollHeight - innerHeight, wide: document.documentElement.scrollWidth - innerWidth, hits, cut, out,
    go: q('.p18dgo').length, goH: q('.p18dgo').map((e) => Math.round(box(e).b - box(e).t))[0], open: q('button.p18dsk').length, minTap: Math.min(...q('button.p18dsk,button.p18dre,.p18dhelp').map((e) => Math.round(box(e).b - box(e).t))),
    foot: q('.foot,.rtt-about').length, sheet: q('.p18sheet').length, small: q('.p18d *').filter((e) => e.childElementCount === 0 && e.textContent.trim() && !e.closest('svg') && parseFloat(getComputedStyle(e).fontSize) < 10.5).length,
    slots: q('.p18dsl').length, want: dCourseSkillTop(DAILY_COURSES[S.dailyCourse] || Object.values(DAILY_COURSES)[0], 3).map((x) => x.k).sort().join(),
    stars: q('.p18dsl').filter((e) => e.querySelector('.p18dst')).map((e) => e.dataset.s).sort().join(), rowStars: q('button.p18dsk').filter((e) => e.querySelector('.p18dst')).map((e) => e.dataset.k).sort().join() };
};

const b = await chromium.launch();
const errs = [];
const open = async (host) => { const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(host + '/golf/', { waitUntil: 'load' }); await p.waitForTimeout(2500); return p; };
const page = await open(HOST);
const E = (fn, a) => page.evaluate(fn, a);
const stage = async (state, o = {}) => { await E(STAGE, { state, picks: PICKS, ...o }); await page.waitForTimeout(350); };
const SIZES = [[390, 844], [375, 667], [360, 640], [820, 1180], [1024, 1366], [1280, 720], [1440, 900], [1920, 1080], [2000, 1600]];
try {
  head('one screen, nothing to scroll, nothing on top of anything');
  for (const [w, h] of SIZES) {
    await page.setViewportSize({ width: w, height: h });
    for (const state of ['start', 'mid', 'build']) {
      await stage(state); const R = await E(READ);
      const act = state === 'mid' ? R.open === 5 && R.minTap >= (w < 900 ? 44 : 32) : R.go === 1 && R.goH >= 50;
      ok(`${w}x${h} ${state}`, R.scroll <= 0 && R.wide <= 0 && !R.out && !R.hits.length && !R.cut.length && act && R.slots === 8 && !R.foot && !R.sheet && !R.small && R.stars === R.want, R);
    }
  }
  await E(() => { document.documentElement.style.setProperty('--sticky-ad-h', '60px'); document.body.classList.add('rtg-sticky-on'); });
  for (const [w, h] of [[390, 844], [1440, 900]]) { await page.setViewportSize({ width: w, height: h });
    for (const state of ['start', 'mid', 'build']) { await stage(state); const R = await E(READ);
      ok(`${w}x${h} ${state} with a sticky ad up`, !R.out && !R.hits.length && !R.cut.length && R.scroll <= 60, R); } }
  await E(() => { document.documentElement.style.removeProperty('--sticky-ad-h'); document.body.classList.remove('rtg-sticky-on'); });

  head('every archetype and every golfer fits its line');
  for (const [w, h] of [[360, 640], [1280, 720]]) { await page.setViewportSize({ width: w, height: h }); await stage('build');
    const long = await E(() => { const t = document.querySelector('.p18dttl .t'), all = [...Object.values(ARCH), ...Object.values(ARCH_PAIR)].map((x) => x[0]).concat('The Complete Player');
      return all.filter((n) => { t.textContent = n; p18dFit(); return t.scrollWidth > t.clientWidth + 1; }); });
    ok(`${w}x${h}: every archetype on one line`, !long.length, long);
    await stage('mid'); const names = await E(() => { const t = document.querySelector('.p18dpn'); return GOLFERS.map((g) => cardDispName(g.name)).filter((n) => { t.textContent = n; p18dFit(); return t.scrollWidth > t.clientWidth + 1; }); });
    ok(`${w}x${h}: every golfer's name on one line`, !names.length, names); }

  head('the draft, by tapping');
  for (const [w, h, rm] of [[390, 844, false], [1440, 900, false], [390, 844, true]]) {
    await page.setViewportSize({ width: w, height: h }); await page.emulateMedia({ reducedMotion: rm ? 'reduce' : 'no-preference' });
    const tag = `${w}x${h}${rm ? ' reduced motion' : ''}: `; await stage('start');
    const a0 = await E(() => [dailyAttempts(), !!S.dailyClaimed]);
    await page.click('.p18dgo'); const a1 = await E(() => [dailyAttempts(), !!S.dailyClaimed]);
    ok(tag + 'the first Spin is what uses the play', !a0[1] && a1[1] && a1[0] === a0[0] + 1, { a0, a1 });
    const landed = () => page.waitForSelector('.p18dcard.landed button.p18dsk', { timeout: 5000 });
    await landed(); const re = [];
    for (let i = 0; i < 2; i++) { const who = await E(() => S.current.name); await page.click('button.p18dre'); await landed();
      re.push(await E((w0) => [S.reSpins, S.current.name !== w0, (document.querySelector('.p18dre b') || {}).textContent || 'none'], who)); }
    ok(tag + 'a re-spin brings a new golfer and counts down to none', JSON.stringify(re) === '[[1,true,"1"],[0,true,"none"]]' && !(await page.$('button.p18dre')), re);
    let good = true, fly = 0; const keys = await E(() => CATS.map((c) => c.k));
    for (const k of keys) { await landed(); const want = await E((k0) => [S.current.name, S.current[k0], document.querySelector(`button[data-k="${k0}"] .v`).textContent], k);
      await page.click(`button[data-k="${k}"]`); if (await page.$('.p18dfly')) fly++;
      const got = await E((k0) => [S.slots[k0].golfer, S.slots[k0].value, document.querySelector(`[data-s="${k0}"] .n`).textContent.trim()], k);
      if (want[0] !== got[0] || want[1] !== got[1] || want[2] !== String(want[1]) || got[2] !== String(want[1])) { good = false; console.log('      ', k, want, got); } }
    ok(tag + 'eight taps draft eight skills, each the number on the card', good);
    ok(tag + (rm ? 'no flying number' : 'the number flies to its slot'), rm ? fly === 0 : fly === 8, fly);
    await page.waitForTimeout(700); const R = await E(READ);
    ok(tag + 'the eighth pick lands on Your Creation, with nothing left flying', R.screen === 'build' && R.go === 1 && !(await page.$('.p18dfly')), R);
    const N = await E(() => { const p = buildPlayer(), t = (s) => document.querySelector(s).textContent.trim(), v = CATS.map((c) => p[c.k]); const c = [...document.querySelectorAll('.p18dsw b')].map((e) => +e.textContent);
      return { ovr: +t('.p18dov') === Math.round(p.skill), tier: t('.p18dti') === ovrTier(Math.round(p.skill)).lab, arch: t('.p18dttl .t') === archetype(p).name, hi: c[0] === Math.max(...v), lo: c[1] === Math.min(...v) }; });
    ok(tag + 'rating, tier, archetype, strength and weakness are the engine\'s', Object.values(N).every(Boolean), N);
    await page.click('.p18dgo'); await page.waitForTimeout(200);
    ok(tag + 'Tee off starts the round', await E(() => S.screen === 'dailyround' && !!S.dailySkills));
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  head('the stars are the course\'s own three, on every course');
  await stage('mid'); const wrong = await E(() => Object.keys(DAILY_COURSES).filter((k) => { S.dailyCourse = k; S.slots = {}; render();
    const want = dCourseSkillTop(DAILY_COURSES[k], 3).map((x) => x.k).sort().join(), f = (s, d) => [...document.querySelectorAll(s)].filter((e) => e.querySelector('.p18dst')).map((e) => e.dataset[d]).sort().join();
    return f('.p18dsl', 's') !== want || f('button.p18dsk', 'k') !== want; }));
  ok('slots and skill rows star dCourseSkillTop and nothing else', !wrong.length, wrong);

  head('nothing opens by itself');
  await stage('start', { first: true }); await page.waitForTimeout(1200);
  let R = await E(READ); ok('a first timer sees the draft: no tip, no sheet, no overlay', R.screen === 'draft' && !R.sheet && !(await page.$('.scout,.ov')) && !(await E(() => S.overlay)), R);
  await page.click('.p18dhelp'); await page.waitForTimeout(150);
  const H = await E(() => ({ t: document.querySelector('.p18sheet').innerText.replace(/\s+/g, ' '), odds: PULL_RATES.map(([n, r]) => Math.round(r * 100) + '% ' + n) }));
  ok('the ? opens how it works and the real pull odds', /How the draft works/i.test(H.t) && H.odds.every((o) => H.t.includes(o)), H);
  await page.keyboard.press('Escape'); ok('Escape closes it', !(await page.$('.p18sheet')));
  await page.click('.p18dhelp'); await E(() => { startDailyChallenge(); S.screen = 'draft'; render(); });
  ok('a new draft never opens with the sheet up', !(await page.$('.p18sheet')));

  head('Career is untouched');
  const BOXES = () => { document.head.insertAdjacentHTML('beforeend', '<style>*{animation:none!important}</style>');   // the web's sheen never stops turning
    return [...document.querySelectorAll('#app *')].filter((e) => !e.closest('.previewstrip,.head')).map((e) => { const r = e.getBoundingClientRect(); return [e.tagName, e.getAttribute('class') || '', r.left, r.top + scrollY, r.width, r.height].map((v) => typeof v === 'number' ? Math.round(v * 10) / 10 : v).join(' '); }); };
  const other = BASE ? await open(BASE) : null;
  for (const [w, h] of [[390, 844], [1440, 900]]) for (const state of ['career-start', 'career-mid', 'career-build']) {
    await page.setViewportSize({ width: w, height: h }); await stage(state); await page.waitForTimeout(900);
    const o = await E(() => ({ own: !!document.querySelector(S.screen === 'draft' ? '.oshero + .dynradar + .osreel' : '.buildhero .dynradar') && !!document.querySelector(S.screen === 'draft' ? '.osgrid .dtile' : '.card-grid .slot'), mine: !!document.querySelector('.p18d'), foot: !!document.querySelector('.foot') }));
    ok(`${w}x${h} ${state}: its own screen, none of Play 18's`, o.own && !o.mine && o.foot, o);
    if (other) { await other.setViewportSize({ width: w, height: h }); await other.evaluate(STAGE, { state, picks: PICKS }); await other.waitForTimeout(1250);
      const x = await E(BOXES), y = await other.evaluate(BOXES), d = x.map((v, i) => v === y[i] ? null : [v, y[i]]).filter(Boolean);
      ok(`${w}x${h} ${state}: all ${x.length} elements in the same box as ${BASE}`, x.length === y.length && !d.length, { n: [x.length, y.length], d: d.slice(0, 4) }); }
  }

  head('page errors');
  ok('none', errs.length === 0, errs.slice(0, 3));
} finally { await b.close(); }
console.log(bad ? `\n${bad} FAILED` : '\nall passed');
process.exit(bad ? 1 : 0);
