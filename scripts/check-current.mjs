/* Do the run games deal players a younger fan knows?
 *
 * The owner played four games in a row and wrote in about each one. Alma
 * Mater's second card was Chet Walker. Career Path opened on a 1960s Yankee
 * outfielder. Guess the Player gave eight tries to find one man in the whole
 * history of baseball. Nothing was broken: every one of those is a correct
 * deal under the old rules, which is why only a person could report it.
 *
 * Two flags (arcade/flags.js), both on from 2026-10-06 so the board in play
 * the day they shipped did not move under anybody:
 *
 *   eras     Career Path. The first eight cards are careers that reached the
 *            1990s, the next eight the 1970s, anyone after (fame.js).
 *   current  Guess the Player, Alma Mater, Number Game. Today's players only,
 *            read off rosters.js, which is the authority on who is on a club.
 *
 * Each game is driven in a real browser with the flag previewed on, and
 * again with it off, and the deal is read through the page's own read-only
 * hook. With a flag off the deal has to be what it was: check-content holds
 * that against a recording.
 *
 *   node scripts/check-current.mjs
 */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require_ = createRequire(import.meta.url);
let chromium = null;
try { ({ chromium } = require_('playwright')); }
catch (_) { try { ({ chromium } = require_('/opt/node22/lib/node_modules/playwright')); } catch (e) { chromium = null; } }
if (!chromium) { console.error('playwright is not installed'); process.exit(2); }
const EXE = ['/opt/pw-browsers/chromium_headless_shell-1194/chrome-linux/headless_shell',
             '/opt/pw-browsers/chromium-1194/chrome-linux/chrome'].find((f) => existsSync(f));

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const PORT = 8898;
let bad = 0;
const fail = (m) => { console.error('  FAIL ' + m); bad++; };
const ok = (m) => console.log('  ok   ' + m);

/* ---- 0. the flags switch on the day after, not the day they shipped ------ */
console.log('0. the switch date');
{
  const box = { localStorage: null };
  new Function('self', 'module', readFileSync(path.join(ROOT, 'arcade/flags.js'), 'utf8'))(box, {});
  const F = box.RTGFlags;
  for (const n of ['eras', 'current']) {
    if (!F.FLAGS[n]) { fail('flag ' + n + ' is gone'); continue; }
    if (F.on(n, '2026-10-05')) fail(n + ' is on for 2026-10-05, the board that was in play when it shipped');
    else if (!F.on(n, '2026-10-06')) fail(n + ' is not on for 2026-10-06');
    else ok(n + ' is off for an archived day before the switch and on from 2026-10-06');
  }
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css',
                '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = await new Promise((res) => {
  const s = createServer((req, rep) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(ROOT, p.replace(/^\/+/, ''));
    if (!file.startsWith(ROOT) || !existsSync(file) || statSync(file).isDirectory()) { rep.writeHead(404).end(); return; }
    rep.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(readFileSync(file));
  });
  s.listen(PORT, () => res(s));
});
const browser = await chromium.launch(EXE ? { executablePath: EXE } : {});

async function open(game, flags, at) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  // A card holder, signed in, past the first-visit cards: the shape
  // scripts/lib/arcade-harness.mjs gives its 'card' tier. Roll Call is a card
  // game, and a guest meets the sign-in sheet over the start button.
  await ctx.addInitScript((g) => { try {
    localStorage.setItem('runthegrid_pro', '1');
    localStorage.setItem('sb-jcrrxqfpdelrmvjuihnm-auth-token', JSON.stringify({ access_token: 'harness', user: { id: '00000000-0000-4000-8000-000000000001' } }));
    localStorage.setItem('rtg:howto:' + g, '1'); localStorage.setItem('rtg:howto2:' + g, '1');
  } catch (e) {} }, game);
  const page = await ctx.newPage();
  // A fixed day, when the claim is about one board. Timers still run.
  if (at) await page.clock.setFixedTime(new Date(at + 'T12:00:00'));
  /* BY HOSTNAME, NOT A GLOB. These were '**cdn.jsdelivr.net**' and the like. Under the
     Playwright CI pins (1.49.1) that glob matches nothing, so supabase-js loaded from jsDelivr,
     threw out the fake session below and signed the page out, and Roll Call met the Arcade Card
     sheet instead of its board. A newer Playwright matches it, and a proxy that refuses every
     outside host hides it too, so it only ever failed in CI. */
  const BLOCK = ['cdn.jsdelivr.net', 'supabase.co', 'googlesyndication.com', 'googletagmanager.com',
                 'google-analytics.com', 'doubleclick.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];
  await page.route((u) => BLOCK.some((h) => u.hostname === h || u.hostname.endsWith('.' + h)), (r) => r.abort());
  await page.goto('http://localhost:' + PORT + '/arcade/' + game + '/?flags=' + flags, { waitUntil: 'domcontentloaded', timeout: 20000 });
  await page.waitForTimeout(1500);
  return { page, close: () => ctx.close() };
}
// who is on a club today, by name, the same way every page reads it
const onRoster = () => {
  const on = {};
  ((window.RTG_ROSTERS && window.RTG_ROSTERS.players) || []).forEach((p) => { if (p && p.n) on[p.s + '|' + p.n] = 1; });
  return on;
};
const last = (d) => (d && d.length ? Math.max(...d) : 0);

/* ---- 1. Career Path: old careers come late ------------------------------ */
console.log('\n1. Career Path, flag eras');
{
  for (const sp of ['all']) {
    // `current` is on for everybody from 2026-10-06 and would deal the
    // modern pool on both sides, so the eras gate is asked with it off
    /* ON A DAY THE GATE HAS WORK. The gate only reorders a deal that needs it: some days the
       ungated opening already reaches the 1990s, and then the two deals match and "the gate does
       nothing" fails with nothing wrong. This was pinned to 2026-10-15, which dealt Babe Ruth,
       Warren Spahn and Ralph Terry early with the flag off, until the roster bot's former-player
       refresh of 2026-12-02 changed that day's pool and its ungated deal came out in order. So
       the day is found, not pinned: the first from 2026-10-15 whose ungated deal puts a career
       too early for its era step. On that day the gate must hold the order and change the deal.
       If no day in the scan needs the gate, that is reported, never passed. */
    const DAY0 = Date.UTC(2026, 9, 15), SCAN = 40;
    let ERAS_DAY = null, offDeal = null;
    for (let i = 0; i < SCAN && !ERAS_DAY; i++) {
      const day = new Date(DAY0 + i * 864e5).toISOString().slice(0, 10);
      const o = await open('career', '-eras,-current', day);
      const r = await o.page.evaluate(() => {
        const steps = window.RTGFame.ERA_STEPS;
        const d = window.__rtgDeal(30).map((x) => ({ n: x.target.name, d: x.target.decade || [] }));
        const early = d.filter((x, k) => {
          const floor = (steps.find((st) => k < st[0]) || [0, 0])[1];
          const l = x.d.length ? Math.max(...x.d) : 0;
          return floor && l && l < floor;
        });
        return { names: d.map((x) => x.n), early: early.map((x) => x.n) };
      });
      await o.close();
      if (r.early.length) { ERAS_DAY = day; offDeal = r.names; console.log('       (' + day + ': with the flag off ' + r.early.slice(0, 3).join(', ') + ' come too early)'); }
    }
    if (!ERAS_DAY) { fail('no day of ' + SCAN + ' from 2026-10-15 deals an old career early with the flag off, so nothing shows the gate working'); continue; }
    const { page, close } = await open('career', 'eras,-current', ERAS_DAY);
    const deal = await page.evaluate(() => window.__rtgDeal(30).map((r) => ({ n: r.target.name, d: r.target.decade || [] })));
    const steps = await page.evaluate(() => window.RTGFame.ERA_STEPS);
    const early = deal.filter((r, k) => {
      const floor = (steps.find((s) => k < s[0]) || [0, 0])[1];
      return floor && last(r.d) && last(r.d) < floor;
    });
    if (deal.length < 20) fail('only ' + deal.length + ' cards dealt');
    else if (early.length) fail('too early for their era: ' + early.map((r) => r.n + ' (' + last(r.d) + 's)').join(', '));
    else ok('the first ' + steps[0][0] + ' cards reached the ' + steps[0][1] + 's, the next to ' + steps[1][0] + ' the ' + steps[1][1] + 's: ' + deal.slice(0, 4).map((r) => r.n).join(', ') + ' ...');
    await close();
    // and the gate is what did it: with the flag off the opening is not held
    if (JSON.stringify(offDeal) === JSON.stringify(deal.map((r) => r.n))) fail('the deal is the same with the flag off: the gate does nothing');
    else ok('with the flag off the day deals as it did');
  }
}

/* ---- 1b. Career Path: careers that reached the 2020s --------------------- */
console.log('\n1b. Career Path, flag current');
{
  /* The eras gate let the 1970s in by the seventeenth card, and the owner's
     answer was that nobody wants those at all. Every answer has to have
     played into the 2020s, and every wrong name beside it into the 2010s. */
  const { page, close } = await open('career', 'current,eras');
  const deal = await page.evaluate(() => window.__rtgDeal(60).map((r) => ({
    n: r.target.name, act: !!r.target.act, d: r.target.decade || [],
    o: r.opts.filter((o) => o.id !== r.target.id).map((o) => ({ n: o.name, act: !!o.act, d: o.decade || [] })) })));
  const old = deal.filter((r) => !r.act && last(r.d) < 2020);
  const oldOpt = deal.flatMap((r) => r.o).filter((o) => !o.act && last(o.d) < 2010);
  if (deal.length < 40) fail('only ' + deal.length + ' cards dealt');
  else if (old.length) fail(old.length + ' answers did not play into the 2020s: ' + old.slice(0, 6).map((r) => r.n + ' (' + last(r.d) + 's)').join(', '));
  else ok(deal.length + ' cards, every answer played into the 2020s: ' + deal.slice(0, 4).map((r) => r.n).join(', ') + ' ...');
  if (oldOpt.length) fail(oldOpt.length + ' wrong names are older than the 2010s: ' + oldOpt.slice(0, 6).map((o) => o.n).join(', '));
  else ok('and so did every wrong name beside them');
  await close();
  // the gate is what did it: with the flag off the older careers are dealt
  const off = await open('career', '-current,-eras');
  const offOld = await off.page.evaluate(() => window.__rtgDeal(60).filter((r) => !r.target.act && window.RTGFame.lastDecade(r.target) < 2020).length);
  if (!offOld) fail('with the flag off no older career is dealt either, so this proves nothing');
  else ok('with the flag off ' + offOld + ' of 60 answers are older careers');
  await off.close();
}

/* Retired corpus careers that share a name and sport with a different man
   on today's roster feed (found 2026-11-05). Both games once took the
   roster row as proof the retired man still plays. */
const RETIRED_NAMESAKES = [['Chris Johnson', 'NFL'], ['Kyle Williams', 'NFL'], ['Jon Runyan', 'NFL'], ['Charles Grant', 'NFL']];

/* ---- 2. Alma Mater: current players only -------------------------------- */
console.log('\n2. Alma Mater, flag current');
{
  const { page, close } = await open('almamater', 'current');
  const r = await page.evaluate((onR) => {
    const on = (new Function('return (' + onR + ')'))()();
    const deal = window.__rtgDeal(40);
    return { n: deal.length, gone: deal.filter((x) => !on[x.target.sport + '|' + x.target.name]).map((x) => x.target.name), first: deal.slice(0, 4).map((x) => x.target.name) };
  }, onRoster.toString());
  if (r.n < 30) fail('only ' + r.n + ' cards dealt');
  else if (r.gone.length) fail(r.gone.length + ' not on a roster today: ' + r.gone.slice(0, 6).join(', '));
  else ok(r.n + ' cards, every one on a roster today: ' + r.first.join(', ') + ' ...');
  /* A namesake on the roster feed is not the famous man (a player's report,
     2026-10-15): the Browns' rookie linebacker Justin Jefferson (Alabama) took
     the Vikings receiver's card, fame and "Offensive Player of the Year". The
     famous one is dealt with his own club and school; the rookie is not dealt. */
  const NAMESAKES = [
    ['Justin Jefferson', 'NFL', 'Minnesota Vikings', 'LSU'],
    ['James Harden', 'NBA', null, 'Arizona State'],   // changed clubs: still the same man, still dealt
  ];
  for (const [name, sport, team, col] of NAMESAKES) {
    const rows = await page.evaluate(([n, s]) => window.__rtgPoolRows(n, s), [name, sport]);
    if (rows.length !== 1) fail(name + ': ' + rows.length + ' rows in the pool, want 1: ' + JSON.stringify(rows));
    else if ((team && rows[0].team !== team) || rows[0].col !== col) fail(name + ' is dealt as ' + rows[0].team + ', ' + rows[0].col + '; want ' + (team || 'any club') + ', ' + col);
    else ok(name + ' is dealt once, as the ' + rows[0].team + ' man, ' + col);
  }
  /* The other direction: a retired man is not "current" because somebody on
     a roster today shares his name. A Dolphins cornerback named Chris
     Johnson made the Titans running back current while the check was keyed
     on the name. Each of these is a corpus career that ended years ago
     beside a different man of the same name on today's feed. */
  for (const [name, sport] of RETIRED_NAMESAKES) {
    const rows = await page.evaluate(([n, s]) => window.__rtgPoolRows(n, s), [name, sport]);
    const cur = rows.filter((x) => x.current);
    if (cur.length) fail(name + ' (' + sport + ') is current through a namesake: ' + JSON.stringify(cur));
    else ok(name + ' (' + sport + '): the retired man is not current because a namesake is');
  }
  await close();
}

/* ---- 3. Guess the Player: the answer and the guesses are today's -------- */
console.log('\n3. Guess the Player, flag current');
{
  const on = await open('guess', 'current'), off = await open('guess', '-current');
  const a = await on.page.evaluate((onR) => {
    const R = (new Function('return (' + onR + ')'))()();
    const g = window.__rtgGuess();
    const lead = (document.querySelector('.lead .v') || {}).textContent || '';
    return { g: { current: g.current, target: g.target, pool: g.pool, sport: g.sport, guessable: g.guessable }, gone: g.targets.filter((k) => !R[k]).length, total: g.targets.length, lead };
  }, onRoster.toString());
  const b = await off.page.evaluate(() => window.__rtgGuess());
  if (!a.g.current) fail('the flag did not reach the page');
  else if (a.gone) fail(a.gone + ' of ' + a.total + ' possible answers are not on a roster today');
  else {
    /* A count is the wrong claim: the current list adds every rostered
       player the corpus never had, so for the NBA it can land on the same
       size as the all-time one by coincidence (581 and 581). What the flag
       promises is that a retired name is not offered as a guess. */
    /* With the sport: Michael Jordan the Ravens guard is on a roster today
       and is rightly guessable. The retired one is the NBA's. */
    const RETIRED = ['Michael Jordan|NBA', 'Larry Bird|NBA', 'Tom Brady|NFL', 'Peyton Manning|NFL', 'Derek Jeter|MLB', 'Babe Ruth|MLB'];
    const hasOn = await on.page.evaluate((n) => window.__rtgGuessHas(n), RETIRED);
    const hasOff = await off.page.evaluate((n) => window.__rtgGuessHas(n), RETIRED);
    // and the all-time list really does offer them, or this proves nothing
    if (hasOff.length < 4) fail('the all-time guess list offers only ' + hasOff.length + ' of the retired names this asks about');
    else if (hasOn.length) fail('the current guess list still offers retired players: ' + hasOn.join(', '));
    else ok('answer ' + a.g.target + '; ' + a.total + ' possible answers, all on a roster; guessable ' + JSON.stringify(a.g.guessable) + ' against ' + JSON.stringify(b.guessable) + ' any era');
  }
  /* No retired man is a possible answer, or a guess, through a namesake. */
  const nsBad = await on.page.evaluate((list) => {
    const g = window.__rtgGuess();
    return list.filter(([n, s]) => g.targets.indexOf(s + '|' + n) !== -1 || window.__rtgGuessCareer(n, s));
  }, RETIRED_NAMESAKES);
  if (nsBad.length) fail('retired men are current through a namesake: ' + nsBad.map((x) => x.join(' ')).join(', '));
  else ok('no retired man is current through a namesake (' + RETIRED_NAMESAKES.map((x) => x[0]).join(', ') + ')');
  if (!/^A current /.test(a.lead.trim())) fail('the lead still reads ' + JSON.stringify(a.lead.trim().slice(0, 60)));
  else ok('and it says so: ' + JSON.stringify(a.lead.trim().slice(0, 40)));
  if (b.current) fail('the flag is on with it turned off');
  /* A rostered player the corpus holds no career for can be guessed, and
     his row draws: the columns read a career, and his is built from the
     roster row. Submitted through the real input. */
  const errs = [];
  on.page.on('pageerror', (e) => errs.push(String(e)));
  const name = await on.page.evaluate(() => window.__rtgGuess().rosterOnly);
  if (!name) fail('no roster-only player in the guess pool');
  else {
    await on.page.fill('#q', name);
    await on.page.waitForTimeout(300);
    await on.page.press('#q', 'Enter');
    await on.page.waitForTimeout(500);
    const row = await on.page.evaluate((n) => [...document.querySelectorAll('.nm')].some((x) => x.textContent.trim() === n), name);
    if (!row) fail(name + ' was typed and no row was drawn for him');
    else if (errs.length) fail('guessing ' + name + ' threw: ' + errs[0]);
    else ok(name + ', on a roster and not in the corpus, is guessed and his row draws');
  }
  await on.close(); await off.close();
}

/* ---- 4. Number Game: the number they wear now ---------------------------- */
console.log('\n4. Number Game, flag current');
{
  const { page, close } = await open('table', 'current');
  const r = await page.evaluate((onR) => {
    const on = (new Function('return (' + onR + ')'))()();
    const deal = window.__rtgDeal(40);
    const years = deal.map((x) => +((x.extra.match(/(\d{4})-(\d{4})/) || [])[2] || 0));
    return { n: deal.length, gone: deal.filter((x) => !on[x.target.sport + '|' + x.target.name]).map((x) => x.target.name),
             oldest: Math.min(...years), newest: Math.max(...years), first: deal.slice(0, 3).map((x) => x.target.name + ' ' + x.extra) };
  }, onRoster.toString());
  if (r.n < 30) fail('only ' + r.n + ' cards dealt');
  else if (r.gone.length) fail(r.gone.length + ' not on a roster today: ' + r.gone.slice(0, 6).join(', '));
  else if (r.newest - r.oldest > 1) fail('a stint that ended in ' + r.oldest + ' is asked beside one that runs to ' + r.newest);
  else ok(r.n + ' cards, every one a current player on a current number: ' + r.first.join(' | '));
  await close();
}

/* ---- 5. Roll Call: the whole NBA roster is the board --------------------- */
/* The report: the 2009-10 Mavericks board printed eight famous names, and
   DeShawn Stevenson, who started for that team, could only be a deep cut.
   The day that board is dealt is looked up in the deck, so this does not
   depend on today's date, and the clock is fixed to it. */
console.log('\n5. Roll Call, flag fullroster');
{
  const T = {}; new Function('window', readFileSync(path.join(ROOT, 'arcade/teammates.js'), 'utf8'))(T);
  const D = T.RTG_TEAMMATES, ti = D.teams.indexOf('Dallas Mavericks');
  const at = D.roll.findIndex((r) => r[0] === ti && r[1] === 2010);
  if (at < 0) fail('the 2009-10 Mavericks are no longer in the Roll Call deck; pick another NBA board for this check');
  else {
    const day = new Date(Date.parse('2026-07-22T00:00:00Z') + at * 864e5).toISOString().slice(0, 10);
    const R = {}; new Function('window', readFileSync(path.join(ROOT, 'arcade/rosters/nba-2010.js'), 'utf8'))(R);
    const P = R.RTG_ROSTERS_NBA_2010, roster = P.r[P.teams.indexOf('Dallas Mavericks')][2010].map((x) => P.names[x[0]]);
    for (const [flags, full] of [['fullroster', true], ['-fullroster', false]]) {
      const { page, close } = await open('rollcall', flags, day);
      const rcErrs = []; page.on('pageerror', (e) => rcErrs.push(String(e)));
      page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text())) rcErrs.push(m.text().slice(0, 160)); });
      await page.waitForFunction(() => /\d+ names to find/.test((document.getElementById('setupBlurb') || {}).textContent || ''));
      await page.waitForTimeout(600);
      // the first-visit rules card sits over the page until it is dismissed
      if (await page.$('#rtgpgGo')) { await page.click('#rtgpgGo'); await page.waitForTimeout(500); }
      if (await page.$eval('#panelPlay', (el) => !el.classList.contains('on')).catch(() => true)) await page.click('#startBtn');
      /* A timeout here says what was on screen. That is how the blocking above was found:
         CI printed the Arcade Card sheet and a "Sign in" header. */
      await page.waitForSelector('#slots .slot').catch(async (e) => {
        const seen = await page.evaluate(() => {
          const vis = (el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
            return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0; };
          const panels = [...document.querySelectorAll('[id^="panel"]')].map((el) => el.id + (el.classList.contains('on') ? ' on' : ''));
          const start = document.getElementById('startBtn');
          const over = [...document.querySelectorAll('body *')].filter((el) => { const cs = getComputedStyle(el);
            return (cs.position === 'fixed' || cs.position === 'absolute') && +cs.zIndex > 10 && vis(el); })
            .map((el) => (el.id ? '#' + el.id : el.tagName.toLowerCase()) + ' "' + (el.innerText || '').replace(/\s+/g, ' ').slice(0, 80) + '"').slice(0, 6);
          return { panels, start: start ? { visible: vis(start), disabled: start.disabled, text: start.innerText.trim() } : null,
            slots: document.querySelectorAll('#slots .slot').length, overlays: over,
            text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 300) };
        }).catch((x) => ({ evaluate: String(x) }));
        console.error('  roll call never drew its board. On screen: ' + JSON.stringify(seen) + '\n  page errors: ' + JSON.stringify(rcErrs));
        throw e;
      });
      const slots = await page.$$eval('#slots .slot', (els) => els.length);
      await page.fill('#ask', 'DeShawn Stevenson');
      await page.press('#ask', 'Enter');
      await page.waitForTimeout(300);
      const got = await page.$$eval('#slots .slot.got', (els) => els.map((e) => ({ n: e.querySelector('.nm').textContent, deep: e.classList.contains('deep'), no: e.querySelector('.no').textContent })));
      const st = got.find((g) => g.n === 'DeShawn Stevenson');
      if (full) {
        if (slots !== roster.length) fail('the board has ' + slots + ' blanks and the roster ' + roster.length + ' names');
        else if (!st || st.deep) fail('DeShawn Stevenson is ' + (st ? 'a deep cut' : 'refused') + ' on a full-roster board');
        else ok(day + ' Mavericks 2009-10: all ' + slots + ' men on the roster are blanks, and Stevenson fills his (' + st.no + ')');
        // and the end of the board names every man missed, roster rows too
        const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
        await page.click('#doneBtn');
        await page.waitForTimeout(400);
        const end = await page.evaluate(() => ({ of: document.getElementById('mOf').textContent,
          blank: [...document.querySelectorAll('#slots .slot.missed .nm')].filter((n) => !n.textContent.trim() || /·/.test(n.textContent)).length,
          missed: document.querySelectorAll('#slots .slot.missed').length }));
        if (+end.of !== roster.length) fail('the result says ' + end.of + ' on the board, not ' + roster.length);
        else if (end.blank || end.missed !== roster.length - 1) fail('the reveal left ' + end.blank + ' blanks unnamed (' + end.missed + ' missed)');
        else if (errs.length) fail('the end of the board threw: ' + errs[0]);
        else ok('the end of the board names all ' + end.missed + ' men missed, and the result is out of ' + end.of);
      } else {
        if (slots >= roster.length) fail('with the flag off the board is still the whole roster');
        else if (!st || !st.deep) fail('with the flag off Stevenson is no longer the deep cut he was');
        else ok('with the flag off the board is the ' + slots + ' it was and Stevenson is a deep cut');
      }
      await close();
    }
  }
}

/* ---- 6. Roll Call, football and baseball: the board stays, the file knows everyone */
/* The report: a player the owner knew off the top of his head was on the
   roster file and counted when submitted, but typing him suggested nothing,
   so the game looked like it had never heard of him. The printed board stays
   the 8 or 10 a fan would know; the typeahead and the answer key are the
   whole roster. Checked on the first football board in the deck and the
   first baseball one. */
console.log('\n6. Roll Call, football and baseball know the whole roster');
{
  const T = {}; new Function('window', readFileSync(path.join(ROOT, 'arcade/teammates.js'), 'utf8'))(T);
  const D = T.RTG_TEAMMATES;
  const nk = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const inFile = new Set(D.players.map((p) => nk(p[0])));
  for (const sport of ['NFL', 'MLB']) {
    const at = D.roll.findIndex((r) => D.sports[D.players[r[2][0]][1]] === sport);
    const [team, year, ids] = D.roll[at];
    const day = new Date(Date.parse('2026-07-22T00:00:00Z') + at * 864e5).toISOString().slice(0, 10);
    const key = sport + '_' + Math.floor(year / 10) * 10;
    const R = {}; new Function('window', readFileSync(path.join(ROOT, 'arcade/rosters/' + key.toLowerCase().replace('_', '-') + '.js'), 'utf8'))(R);
    const P = R['RTG_ROSTERS_' + key], roster = P.r[P.teams.indexOf(D.teams[team])][year].map((x) => P.names[x[0]]);
    // a man the curated file has never heard of, so only the roster can know him
    const who = roster.find((n) => !inFile.has(nk(n)) && n.split(' ').length === 2 && n.length >= 10);
    if (!who) { fail(sport + ': no roster-only player on the ' + year + ' ' + D.teams[team] + ' board to ask about'); continue; }
    const { page, close } = await open('rollcall', 'current', day);
    await page.waitForFunction(() => /\d+ names to find/.test((document.getElementById('setupBlurb') || {}).textContent || ''));
    await page.waitForTimeout(600);
    if (await page.$('#rtgpgGo')) { await page.click('#rtgpgGo'); await page.waitForTimeout(500); }
    if (await page.$eval('#panelPlay', (el) => !el.classList.contains('on')).catch(() => true)) await page.click('#startBtn');
    await page.waitForSelector('#slots .slot');
    const slots = await page.$$eval('#slots .slot', (els) => els.length);
    await page.waitForFunction((k) => !!window['RTG_ROSTERS_' + k], key, { timeout: 8000 }).catch(() => {});
    await page.click('#ask');
    await page.type('#ask', who.slice(0, 7), { delay: 30 });
    await page.waitForTimeout(300);
    const offered = await page.$$eval('.rtgtype-item', (els) => els.map((e) => e.textContent.trim()));
    await page.fill('#ask', who);
    await page.press('#ask', 'Enter');
    await page.waitForTimeout(400);
    const got = await page.$$eval('#slots .slot.got', (els) => els.map((e) => ({ n: e.querySelector('.nm').textContent, deep: e.classList.contains('deep') })));
    const label = day + ' ' + year + ' ' + D.teams[team];
    if (slots !== ids.length) fail(label + ': the board has ' + slots + ' blanks, not the ' + ids.length + ' it prints');
    else ok(label + ': the board is still the ' + slots + ' printed names, of ' + roster.length + ' on the roster');
    if (!offered.some((o) => o.indexOf(who) >= 0)) fail(label + ': typing "' + who.slice(0, 7) + '" does not suggest ' + who + ' (offered: ' + offered.join(', ') + ')');
    else ok('typing "' + who.slice(0, 7) + '" suggests ' + who + ', who is only on the roster file');
    if (!got.some((g) => g.n === who && g.deep)) fail(label + ': ' + who + ' does not count as a deep cut');
    else ok('and naming him counts, as a deep cut');
    await close();
  }
}

await browser.close();
server.close();
if (bad) { console.error('\n' + bad + ' problem' + (bad === 1 ? '' : 's')); process.exit(1); }
console.log('\ncurrent players ok');
