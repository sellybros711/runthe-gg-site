/*
 * check-home.mjs - how far a player scrolls before the front page is over.
 *
 *   node hoops/check-home.mjs
 *
 * ── WHY THIS IS ITS OWN FILE ───────────────────────────────────────────────
 *
 * The front page carried two open cards of prose at the bottom of it, "How a
 * run goes" and "Why six stars lose", and between them they were 1,682px of a
 * 3,082px page at 390 and 1,846 of 3,236 at 360. MORE THAN HALF THE HOME
 * SCREEN WAS AN ESSAY, on every visit, for as long as somebody kept playing.
 * Reported by a player as too much to scroll.
 *
 * Nothing could report it and nothing did. The cards rendered, the words were
 * right, and length is not a thing any other checker here asks about: verify
 * asks whether the game is correct, check-draft asks whether one screen is
 * the shape it claims, and neither of them has an opinion about how long a
 * page is. So this one measures the page in SCREENS of the viewport, because
 * 1.7 screens is the complaint answered and 1,450px is a number.
 *
 * ── WHAT IT HOLDS ──────────────────────────────────────────────────────────
 *
 * THE CARD IS SHUT ON ARRIVAL. That is the whole of the fix: the prose is one
 * folded card now, and the only way the page goes back to four screens is for
 * somebody to open it by default or take the fold out.
 *
 * FOLDED IS NOT HIDDEN. The comment that used to sit over the second card
 * argued that a game page whose every word arrives after a click reads as
 * empty to a crawler and to a reviewer, and that argument survives a details
 * element and would not survive the obvious alternative, which is to move the
 * text to the rules page and link it. So the words are COUNTED in the DOM
 * while the card is shut, which is the property that alternative breaks.
 *
 * THE CEILING IS A BAND, NOT A PIXEL. Two screens at a phone width is what
 * this page should cost: the doors, the league, and the fold. It is measured
 * at the two narrow widths that actually bind and at a desktop, because the
 * defect was worst at 360 and this page is read on a phone.
 *
 * NOTHING HERE REACHES A NETWORK. Every request off local.test is refused.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const CHROME = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const pw = createRequire('/opt/node22/lib/node_modules/')('playwright');

const failures = [];
let passed = 0;
function ok(cond, what) { if (cond) passed++; else failures.push(what); }
function section(t) { console.log(`\n${t}\n${'-'.repeat(t.length)}`); }

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
async function serve(route) {
  const u = new URL(route.request().url());
  if (u.hostname !== 'local.test') return route.abort();
  let rel = decodeURIComponent(u.pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const f = path.join(ROOT, rel);
  if (!fs.existsSync(f)) return route.abort();
  await route.fulfill({ status: 200,
    contentType: TYPES[path.extname(f)] || 'application/octet-stream',
    body: fs.readFileSync(f) });
}

async function homePage(browser, width, height) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const boom = [];
  page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
  await page.route('**/*', serve);
  await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#b-start:not([disabled])', { state: 'attached', timeout: 30000 });
  await page.waitForSelector('#mc-cq', { state: 'attached', timeout: 30000 });
  /* The first-time guide is a scrim over the whole page and it is correct: it
     is not what this file is about, and it is dismissed the same way a reader
     dismisses it. */
  await page.evaluate(() => { const b = document.querySelector('#frg-x'); if (b) b.click(); });
  await page.waitForTimeout(300);
  return { page, ctx, boom };
}

// ── 0. the share preview is the front page's own words ────────────────────
/* A LINK TO THE GAME UNFURLS INTO THESE TAGS AND og.png, and the front page leads
   with Career (2026-12-21). The card and the tags used to sell the five spin draft
   ("NBA History Games", a $120M cap) while the page opened on Career, so every
   Career share arrived looking like the other game. These claims hold the tags and
   the card's source to the hero's own headline and line. Read statically: the tags
   are what a chat app reads, and it runs no script. */
section('0. the share preview leads with Career, in the hero\'s own words');
{
  const html = fs.readFileSync(path.join(HERE, 'index.html'), 'utf8');
  const src = fs.readFileSync(path.join(HERE, 'og-source.html'), 'utf8');
  const meta = (re) => { const m = re.exec(html); return m ? m[1] : null; };
  const norm = (t) => String(t || '').toLowerCase().replace(/<br\s*\/?>/g, ' ').replace(/&middot;/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const hero = meta(/<h2 id="ch-title">([^<]+)<\/h2>/), say = meta(/<p class="ch-say" id="ch-say">([^<]+)<\/p>/);
  const feats = [...(/<ul class="ch-feats"[\s\S]*?<\/ul>/.exec(html) || [''])[0].matchAll(/<li><b>([^<]+)<\/b><span>([^<]+)<\/span><\/li>/g)].map((m) => [m[1], m[2]]);
  ok(!!hero && !!say && feats.length === 3, `the hero's headline, line and three tiles are read (${hero}; ${feats.length} tiles)`);
  const tags = {
    title: meta(/<title>([^<]+)<\/title>/), 'og:title': meta(/<meta property="og:title" content="([^"]*)">/), 'twitter:title': meta(/<meta name="twitter:title" content="([^"]*)">/),
    description: meta(/<meta name="description" content="([^"]*)">/), 'og:description': meta(/<meta property="og:description" content="([^"]*)">/), 'twitter:description': meta(/<meta name="twitter:description" content="([^"]*)">/),
  };
  const missing = Object.keys(tags).filter((k) => !tags[k]);
  ok(missing.length === 0, `every title and description tag is there (${missing.join(', ') || 'all'})`);
  /* the headline's two sentences, each as words, in every title */
  const parts = norm(hero).split(/\s(?=live)/);
  const badT = ['title', 'og:title', 'twitter:title'].filter((k) => !parts.every((p) => norm(tags[k]).includes(p)));
  ok(badT.length === 0, `every title carries the hero's headline, "${hero}" (${badT.map((k) => k + ': ' + tags[k]).join('; ') || 'all three'})`);
  const badD = ['description', 'og:description', 'twitter:description'].filter((k) => !/high school to the hall of fame/.test(norm(tags[k])) || /120m|history games/.test(norm(tags[k])));
  ok(badD.length === 0, `every description leads with the career, high school to the Hall of Fame, not the draft's cap (${badD.join(', ') || 'all three'})`);
  ok(tags['og:description'] === tags.description && tags['twitter:description'] === tags.description, 'the three descriptions are one sentence set, so no app shows a different pitch');
  /* the picture: there, 1200x630 as the tags say, and a large card */
  const img = meta(/<meta property="og:image" content="([^"]*)">/), tw = meta(/<meta name="twitter:image" content="([^"]*)">/);
  const w = meta(/<meta property="og:image:width" content="(\d+)">/), h = meta(/<meta property="og:image:height" content="(\d+)">/);
  const png = fs.readFileSync(path.join(HERE, 'og.png'));
  const pw2 = png.readUInt32BE(16), ph2 = png.readUInt32BE(20);
  ok(!!img && /^https:\/\/runthe\.gg\/hoops\/og\.png\?v=\d+$/.test(img) && tw === img, `og:image and twitter:image are the same versioned og.png (${img})`);
  ok(png.slice(1, 4).toString() === 'PNG' && pw2 === 1200 && ph2 === 630 && w === '1200' && h === '630', `og.png is 1200x630 and the tags say so (${pw2}x${ph2}, tags ${w}x${h})`);
  ok(meta(/<meta name="twitter:card" content="([^"]*)">/) === 'summary_large_image', 'it unfurls as a large card');
  const alt = meta(/<meta property="og:image:alt" content="([^"]*)">/);
  ok(!!alt && /career/i.test(alt) && !/\$120M/.test(alt), `the picture's alt text describes the career card (${alt})`);
  /* the card's source says what the hero says, word for word */
  const body = norm(src.replace(/<style[\s\S]*?<\/style>/g, ''));
  const off = [norm(hero), norm(say.split('. ').slice(0, 2).join('. '))].concat(feats.flat().map(norm)).filter((t) => !body.includes(t));
  ok(off.length === 0, `og-source.html carries the hero's headline, line and tiles word for word (${off.join('; ') || 'all'})`);
  ok(/id="stage"/.test(src) && !/fonts\.googleapis/.test(src), 'the card draws the hero\'s own stage and the game\'s own fonts');
  /* and still not for search */
  ok(/<meta name="robots" content="noindex, nofollow">/.test(html), 'the page is still noindexed');
}

const browser = await pw.chromium.launch({ executablePath: CHROME });

// ── 1. the front page fits ──────────────────────────────────────────────────
section('1. the front page is under two screens, on the widths that bind');
{
  /* 360 is narrower AND shorter, so it is the worst case and not 320: what
     costs screens here is prose reflowing into more lines against a viewport
     with fewer pixels to spend on them. Measured before this pass: 3.65
     screens at 390 and 4.37 at 360. */
  for (const [w, h] of [[390, 844], [360, 740], [1512, 950]]) {
    const { page, ctx, boom } = await homePage(browser, w, h);
    const g = await page.evaluate(() => ({
      page: document.documentElement.scrollHeight,
      over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }));
    const screens = g.page / h;
    /* 2.3 SINCE THE MODES WENT UNDER ONE DOOR. The budget went 1.8 to 2.7
       when Classic's court came back onto the front page, and back down when
       the variants, Conquest and the two puzzles moved into More ways to play:
       measured 1.85 at 390x844, 2.14 at 360x740 and 1.51 at 1512x950, against
       2.23, 2.56 and 1.91 before. 2.5 SINCE THE PUZZLES WENT ON TOP, which
       the owner asked for: the strip is a heading and two cards, about 190px
       on a phone, and it put 360x740 at 2.37. A card of prose left open is
       about 800px and still fails it at every width. 2.9 SINCE CAREER WENT
       ON TOP, which the owner asked for as the main game: the hero is about
       300px on a phone and it put the three widths at 2.40, 2.79 and 1.95.
       An open card of prose still fails it at the tight width. */
    ok(screens < 2.9, `${w}x${h}: ${screens.toFixed(2)} screens (${g.page}px)`);
    ok(g.over === 0, `${w}x${h}: nothing hangs off the side`);
    /* DESKTOP SPACING (2026-12-23): the career card's words sat 32px off the frame and 10 off the court, a door's
       icon sat on its frame, and the draft card wore the Locker's sticky heading box (one class name, two owners). */
    if (w >= 920) {
      const sp = await page.evaluate(() => {
        const q = (e) => e.getBoundingClientRect(), body = q(document.querySelector('.ch-body')), b = q(document.querySelector('#b-career')), hd = getComputedStyle(document.querySelector('#classic .cl-head'));
        const doors = [...document.querySelectorAll('#s-home .hdoor')].map((e) => Math.round(q(e.querySelector('.hu-i')).left - q(e).left)), row = q(document.querySelector('#s-home .hrow')), how = q(document.querySelector('#home-howto'));
        return { l: Math.round(b.left - body.left), r: Math.round(body.right - b.right), doors, gap: Math.round(how.top - row.bottom), bg: hd.backgroundColor, pos: hd.position, shadow: hd.boxShadow };
      });
      ok(sp.l === sp.r && sp.l >= 16, `${w}x${h}: the career card's button has the same air on both sides (${sp.l} and ${sp.r}px)`);
      ok(sp.doors.length === 3 && sp.doors.every((x) => x >= 10) && sp.gap >= 14, `${w}x${h}: a door's icon keeps off its frame, and the row off the card under it (${sp.doors.join(', ')}; ${sp.gap}px)`);
      ok(sp.bg === 'rgba(0, 0, 0, 0)' && sp.pos === 'static' && sp.shadow === 'none', `${w}x${h}: the draft card's words sit on the card, in nobody else's box (${sp.bg}, ${sp.pos})`);
    }
    ok(boom.length === 0, `${w}x${h}: no page errors (${boom.join(' | ') || 'none'})`);
    await ctx.close();
  }
}

// ── 2. the fold, and the words behind it ────────────────────────────────────
section('2. one shut card, with the prose in the DOM while it is shut');
{
  const { page, ctx } = await homePage(browser, 390, 844);
  const g = await page.evaluate(() => {
    const folds = [...document.querySelectorAll('#s-home details')];
    const ht = document.querySelector('#home-howto');
    /* Read WHILE SHUT. A details keeps its contents in the tree either way,
       which is the entire reason this is a fold rather than a link to the
       rules page, so the count is taken before anything is opened. */
    const words = ht ? (ht.textContent || '').trim().split(/\s+/).length : 0;
    /* Any card on this screen still carrying a wall of prose in the open. */
    const openProse = [...document.querySelectorAll('#s-home > .card')]
      .filter(c => c.tagName !== 'DETAILS'
        && (c.textContent || '').trim().split(/\s+/).length > 90)
      .map(c => (c.querySelector('h2') || c).textContent.trim().slice(0, 30));
    const sum = ht && ht.querySelector('summary');
    const r = sum ? sum.getBoundingClientRect() : { height: 0 };
    return { n: folds.length, open: ht ? ht.open : null, words, openProse,
      head: sum ? (sum.querySelector('h2') || {}).textContent : null,
      tap: Math.round(r.height) };
  });

  ok(g.n === 1, `one folded card on the home screen (${g.n})`);
  ok(g.open === false, 'and it is shut when the page arrives');
  ok(/how to play/i.test(g.head || ''), `headed How to play ("${(g.head || '').trim()}")`);
  /* The two cards it replaced ran to about 460 words between them. */
  ok(g.words > 350, `the prose is in the DOM while it is shut (${g.words} words)`);
  ok(g.openProse.length === 0,
    `nothing else on the screen is a wall of text (${g.openProse.join(', ') || 'none'})`);
  ok(g.tap >= 44, `the summary is a real tap target (${g.tap}px)`);

  /* IT OPENS, which is not as obvious as it reads: the summary carries an h2,
     and a heading is a block that will happily sit across the marker and eat
     the press if it is not told to share the row. */
  await page.evaluate(() => document.querySelector('#home-howto summary').click());
  await page.waitForTimeout(250);
  const after = await page.evaluate(() => {
    const ht = document.querySelector('#home-howto');
    return { open: ht.open, h: Math.round(ht.getBoundingClientRect().height),
      over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      /* Both halves are in there, the second one under its own turn. */
      turn: !!ht.querySelector('.ht-turn'),
      rules: !!ht.querySelector('a[href*="how-to-play"]') };
  });
  ok(after.open === true, 'pressing the heading opens it');
  ok(after.h > 800, `and there is a card's worth behind it (${after.h}px)`);
  ok(after.turn, 'with the second half under its own heading');
  ok(after.rules, 'and the full rules still linked from the end of it');
  ok(after.over === 0, 'open, nothing hangs off the side');
  await ctx.close();
}

// ── 3. the guide says what the game actually asks of you ────────────────────
section('3. the first run guide names the games you get to call');
/*
 * The guide is the one screen a stranger cannot skip, and its three steps
 * said "then the season plays itself" and stopped. The most distinctive thing
 * this game does is hand you every Game 7 to play yourself, and a
 * first-timer was told the opposite in as many words.
 *
 * A WORD LIST IS THE ONLY CLAIM THAT FITS. No measurement of the glass can
 * say whether a guide is telling the truth about the mode, which is the same
 * shape as the coach-note guard in the baseball game. What is also asserted
 * is the ROOM: the panel is content sized under a max-height and 360x640 is
 * the tight one, so a fourth step added later has to fail here rather than
 * ship as a guide whose own explanation is below its own fold.
 */
{
  for (const [w, h] of [[390, 844], [360, 640]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const boom = [];
    page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
    await page.route('**/*', serve);
    await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#b-start:not([disabled])', { state: 'attached', timeout: 30000 });
    await page.waitForTimeout(1200);
    /* NO AUTO TUTORIAL (owner's call): a first visit is not interrupted, and
       "Show me around" in How to play is the way in. */
    const auto = await page.evaluate(() => !document.querySelector('#frg').hidden);
    ok(!auto, `${w}x${h}: the guide does not open by itself on a first visit`);
    await page.evaluate(() => document.querySelector('#b-home-tour').click());
    await page.waitForTimeout(400);

    /* THE ARROW POINTS AT THE CAREER BUTTON, which is the button the dock
       carries since the owner made Career the main game. It pointed at
       Classic's Start before that, and at #b-today (the next daily) for the
       pass before that. */
    const g = await page.evaluate(() => {
      const pan = document.querySelector('#frg-panel');
      const start = document.querySelector('#dock #b-career');
      const r = start.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return {
        up: !document.querySelector('#frg').hidden,
        steps: [...document.querySelectorAll('#frg-steps li')].map((li) => li.textContent),
        scrolls: pan.scrollHeight > pan.clientHeight + 1,
        need: pan.scrollHeight, have: pan.clientHeight,
        startLive: hit === start || start.contains(hit),
      };
    });

    ok(g.up, `${w}x${h}: Show me around opens the guide`);
    const all = g.steps.join(' ');
    /* GAME 7 AND NOTHING WIDER. The door used to open on any game that could
       end a series plus every Finals game, which met a first round exit with
       five stops. It opens on a Game 7 alone now (poNext's `big`), so a guide
       still promising the wider rule is a guide that lies. */
    ok(/game 7/i.test(all), `${w}x${h}: it says every Game 7 is yours to play`);
    /* FOUR MODES, AND A GUIDE THAT NAMES THREE HIDES ONE. A first-timer told
       only how to draft never finds the other three, which is the reason the
       guide was rewritten. */
    for (const m of ['Career', 'Classic', 'Conquest', 'Fix History', 'Six Passes']) {
      ok(all.indexOf(m) >= 0, `${w}x${h}: the guide names ${m}`);
    }
    ok(!/end a series|every game of the finals/i.test(all),
      `${w}x${h}: and no longer promises the wider rule it replaced`);
    /* THE OLD SENTENCE ON ITS OWN IS THE DEFECT. "The season plays itself" is
       still true of the 82 and stays; what may not come back is that clause
       standing alone as the whole of what happens after the draft. */
    ok(!/plays itself[^.]*\.\s*\d+ games[^.]*\.\s*$/i.test(g.steps[1] || ''),
      `${w}x${h}: the season step does not end at "the playoffs if you get there"`);
    ok(!g.scrolls, `${w}x${h}: and the panel does not scroll inside itself `
      + `(${g.need} of ${g.have})`);
    /* The way out of the guide is the button it points at, which is the
       whole of its design and the thing an extra line could cover. */
    ok(/Career/.test(g.steps[0] || ''), `${w}x${h}: Career is the first step, the mode the front page leads with`);
    ok(/Classic/.test(g.steps[1] || ''), `${w}x${h}: and Classic is the second`);
    ok(g.startLive, `${w}x${h}: the career button is still the element at its own centre`);
    ok(boom.length === 0, `${w}x${h}: no page errors (${boom.join(' | ') || 'none'})`);
    await ctx.close();
  }
}

// ── 4. The puzzles, then Classic, then the Daily Draft, then More ways to play
section('4. The daily puzzles on top, Classic, the Daily Draft, then More ways to play');
/*
 * Asked for by the owner in two steps. First, with Run The Diamond as the
 * model: Classic is the hero, the daily challenge gets a spot of its own, and
 * every other mode is under More ways to play. Then: Fix History and Six
 * Passes go at the TOP of the page, as the daily puzzles. Every way this rots
 * renders perfectly, so the claims are ORDER, VISIBILITY and WHERE a thing
 * lives, never pixels.
 *
 * THE PUZZLES ARE A STRIP, NOT A HERO. Classic still has to be the first big
 * thing on the screen, so the strip is asserted to be ABOVE Classic and
 * Classic's court is still asserted on the first screen.
 *
 * ONE GRID, TWO HOMES. The tiles are moved into the sheet when it opens and
 * back when it shuts, so the phone walk presses a tile FROM the sheet and then
 * asks where the grid went: a sheet that stole the grid and kept it would leave
 * a desktop reader with an empty bento after one resize. The puzzles are never
 * in the grid, so they are never in the sheet either.
 */
{
  const TILES = ['b-franchise-go', 'b-decade-go', 'mc-cq'];
  const PUZZLES = ['mc-fix', 'mc-ps'];
  for (const [w, h] of [[390, 844], [320, 568], [1440, 900]]) {
    const wide = w >= 920;
    const { page, ctx, boom } = await homePage(browser, w, h);
    const g = await page.evaluate(([TILES, PUZZLES]) => {
      const vis = (el) => !!el && !!el.offsetParent && el.getBoundingClientRect().height > 0;
      const box = (sel) => { const el = document.querySelector(sel); if (!el) return null;
        const r = el.getBoundingClientRect(); return { top: Math.round(r.top + scrollY), left: Math.round(r.left), h: Math.round(r.height), w: Math.round(r.width) }; };
      const start = document.querySelector('#b-start');
      return {
        career: box('#career'), careerBtn: (() => { const b = document.querySelector('#b-career');
          return b ? (b.closest('#dock') ? 'dock' : b.closest('#career') ? 'career' : 'elsewhere') : 'none'; })(),
        classic: box('#classic'), daily: box('#b-daily-go'), door: box('#b-modes'), quiet: box('#home-quiet'),
        strip: box('#hp-puzzles'), puzzles: PUZZLES.map((id) => box('#' + id)),
        puzVis: PUZZLES.map((id) => vis(document.getElementById(id))),
        puzInGrid: PUZZLES.filter((id) => document.querySelector('#mw-grid #' + id)).length,
        puzText: PUZZLES.map((id) => (document.getElementById(id) || {}).textContent || ''),
        left: (document.querySelector('#pz-left') || {}).textContent || '',
        grid: box('#mw-grid'), tiles: TILES.map((id) => vis(document.getElementById(id))),
        tileTops: TILES.map((id) => { const b = document.getElementById(id); return b ? Math.round(b.getBoundingClientRect().top) : null; }),
        doorVis: vis(document.querySelector('#b-modes')),
        gridHome: document.querySelector('#mw-grid').parentNode.id,
        dailyInClassic: !!document.querySelector('#classic #b-daily-go'),
        variantsInClassic: document.querySelectorAll('#classic .mtile, #classic .modedoor, #classic .cl-ways, #classic .pz').length,
        dailyText: (document.querySelector('#b-daily-go') || {}).textContent || '',
        eye: (document.querySelector('#classic .cl-eye') || {}).textContent || '',
        plans: [...document.querySelectorAll('#cl-plans .clp b')].map((b) => b.textContent),
        startIn: start ? (start.closest('#dock') ? 'dock' : start.closest('#classic') ? 'classic' : 'elsewhere') : 'none',
        startVis: vis(start),
        doors: ['b-home-howto', 'b-home-boards', 'b-home-career'].filter((id) => vis(document.getElementById(id))),
        quick: /quick draft/i.test(document.querySelector('#s-home').innerText),
        facts: !!document.querySelector('#home-howto #ls-players'),
        heroTop: box('#h-court').top,
        hmSub: (document.querySelector('#hm-sub') || {}).textContent || '',
        over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    }, [TILES, PUZZLES]);

    /* CAREER LEADS, then the puzzle strip, then Classic. The owner made
       Career the main game; the strip and Classic keep their order under it. */
    ok(g.career && g.career.top < g.strip.top, `${w}: Career is above the daily puzzles (${g.career && g.career.top} against ${g.strip.top})`);
    ok(g.career.top < h * 0.45, `${w}: and on the first screen (${g.career.top})`);
    ok(g.strip && g.puzVis.every(Boolean) && g.strip.top < g.classic.top,
      `${w}: the daily puzzles are on the page above Classic (${g.strip && g.strip.top} against ${g.classic.top})`);
    ok(g.puzInGrid === 0, `${w}: neither puzzle is a More ways to play tile (${g.puzInGrid})`);
    ok(Math.abs(g.puzzles[0].top - g.puzzles[1].top) < 3 && g.puzzles[1].left > g.puzzles[0].left,
      `${w}: Fix History and Six Passes sit side by side (${JSON.stringify(g.puzzles)})`);
    ok(/Fix History/.test(g.puzText[0]) && /Day \d+/.test(g.puzText[0]), `${w}: Fix History says today's day (${g.puzText[0].trim().slice(0, 50)})`);
    ok(/Six Passes/.test(g.puzText[1]) && /Par \d/.test(g.puzText[1]), `${w}: Six Passes says today's par (${g.puzText[1].trim().slice(0, 50)})`);
    ok(/open today|left today/i.test(g.left), `${w}: the heading says what is waiting ("${g.left}")`);
    ok(g.over <= 0, `${w}: nothing hangs off the side (${g.over})`);

    ok(/classic/i.test(g.eye) && /unlimited/i.test(g.eye), `${w}: the Classic card says Classic and Unlimited ("${g.eye.trim()}")`);
    ok(g.plans.join() === 'Run the floor,Balanced,Half court', `${w}: the three game plans are on the card (${g.plans.join()})`);
    ok(g.variantsInClassic === 0, `${w}: no other mode hangs off the Classic card (${g.variantsInClassic})`);
    ok(!g.dailyInClassic && g.daily && g.daily.top > g.classic.top + g.classic.h - 2,
      `${w}: the Daily Draft is its own card, under Classic (${g.daily && g.daily.top})`);
    ok(/Daily Draft/.test(g.dailyText) && /Day \d+/.test(g.dailyText), `${w}: and it says it is today's (${g.dailyText.trim().slice(0, 50)})`);
    ok(g.doors.length === 3 && g.quiet.top > g.daily.top, `${w}: three doors (rules, boards, career) under it (${g.doors.join()})`);
    ok(!g.quick, `${w}: the old name is gone`);
    ok(g.facts, `${w}: the league's numbers are still in How to play`);

    if (wide) {
      /* The bento: the daily card beside the tiles, two across, the door not
         drawn, Start in the card rather than in a bar floating over the tiles. */
      ok(!g.doorVis, `${w}: a desktop draws no More ways to play door`);
      ok(g.gridHome === 'hp-tiles' && g.tiles.every(Boolean), `${w}: the mode tiles are on the page (${g.tiles})`);
      ok(Math.abs(g.grid.top - g.daily.top) < 4, `${w}: beside the daily card (${g.grid.top} against ${g.daily.top})`);
      ok(g.tileTops[0] === g.tileTops[1] && g.tileTops[2] > g.tileTops[0], `${w}: two across (${g.tileTops})`);
      ok(g.startIn === 'classic' && g.startVis, `${w}: Start is in the Classic card, not docked (${g.startIn})`);
      ok(g.careerBtn === 'career', `${w}: and the career button is in the Career card (${g.careerBtn})`);
      await page.evaluate(() => document.querySelector('#b-start').click());
    } else {
      ok(g.doorVis && g.door.top > g.daily.top, `${w}: a phone reaches the modes through one door under the daily card`);
      ok(g.tiles.every((v) => !v), `${w}: and the tiles are not on the page itself (${g.tiles})`);
      ok(/Conquest/.test(g.hmSub), `${w}: the door names what is behind it ("${g.hmSub}")`);
      ok(g.careerBtn === 'dock', `${w}: the dock carries the career button (${g.careerBtn})`);
      ok(g.startIn === 'classic', `${w}: and Classic's Start is in its own card (${g.startIn})`);
      await page.click('#b-modes');
      await page.waitForSelector('#modesheet.open');
      const inSheet = await page.evaluate((TILES) => ({
        home: document.querySelector('#mw-grid').parentNode.id,
        vis: TILES.map((id) => { const el = document.getElementById(id); return !!el && el.getBoundingClientRect().height > 0; }),
        pro: !!document.querySelector('#modesheet #mw-pro'),
        puz: !!document.querySelector('#modesheet .pz'),
        over: document.querySelector('#modesheet .panel').scrollWidth - document.querySelector('#modesheet .panel').clientWidth,
      }), TILES);
      ok(inSheet.home === 'mw-slot' && inSheet.vis.every(Boolean) && inSheet.pro, `${w}: the door opens the sheet with the tiles and Endless in it (${inSheet.vis})`);
      ok(!inSheet.puz, `${w}: and no puzzle is in the sheet`);
      ok(inSheet.over <= 0, `${w}: nothing in the sheet hangs off the side (${inSheet.over})`);
      await page.click('#mc-cq');
      await page.waitForTimeout(300);
      const after = await page.evaluate(() => ({
        open: document.querySelector('#modesheet').classList.contains('open'),
        home: document.querySelector('#mw-grid').parentNode.id,
        screen: document.querySelector('.screen.active').id,
      }));
      ok(!after.open && after.home === 'hp-tiles', `${w}: a tile leaves the sheet and the grid goes home (${JSON.stringify(after)})`);
      ok(after.screen === 's-cq', `${w}: and the tile opened its mode (${after.screen})`);
      /* The puzzle cards are one press each, straight off the front page. */
      for (const [id, scr] of [['mc-fix', 's-fix'], ['mc-ps', 's-pass']]) {
        await page.evaluate(() => window.RTF_PAGE.goHome());
        await page.waitForTimeout(200);
        /* A card that is not there is reported by name rather than as a
           thirty second click timeout. */
        const there = await page.evaluate((q) => { const el = document.getElementById(q);
          return !!el && el.getBoundingClientRect().height > 0; }, id);
        if (!there) { ok(false, `${w}: the ${id} card is there to press`); continue; }
        await page.click('#' + id);
        await page.waitForTimeout(250);
        const on = await page.evaluate(() => document.querySelector('.screen.active').id);
        ok(on === scr, `${w}: the ${id} card opens its puzzle (${on})`);
      }
      await page.evaluate(() => window.RTF_PAGE.goHome());
      await page.waitForTimeout(200);
      /* The dock's button opens the career, and Classic's own Start the draft. */
      await page.evaluate(() => document.querySelector('#dock #b-career').click());
      await page.waitForSelector('#s-car.active', { timeout: 10000 });
      ok(true, `${w}: the docked button opens Career`);
      await page.evaluate(() => window.RTF_PAGE.goHome());
      await page.waitForTimeout(200);
      await page.evaluate(() => document.querySelector('#b-start').click());
    }
    await page.waitForSelector('#s-draft.active', { timeout: 10000 });
    ok(true, `${w}: Start opens the draft`);
    ok(boom.length === 0, `${w}: no page errors (${boom.join(' | ') || 'none'})`);
    await ctx.close();
  }
}

// ── 7. the front page keeps Career's 10px floor ────────────────────────────
/* NO TEXT ON THE FRONT PAGE UNDER 10px (the art audit, 2026-12-21), the floor
   Career has held since batch 4: the hero's "Career mode" was 8px, the puzzle
   days 9.5px, Unlimited 9px, the desktop mode tags 9.5px and the wordmark 8px
   on a small phone. The wordmark still fits its bar, uncut. And on a desktop
   the Daily Draft tile, as tall as the two rows of tiles beside it, has no
   empty block in it: its five slots fill the card down to Play today. */
section('7. the front page keeps the 10px floor, and the desktop Daily Draft tile is filled');
/* and every screen the page and the modes draw, by their own rules: the draft,
   the season, the result, Six Passes' shot clock, Conquest, Fix History. No
   font-size under 10px is written in the page or in modes-ui.js. */
{
  const low = (file) => { const t = fs.readFileSync(path.join(HERE, file), 'utf8'); return [...t.matchAll(/font-size:\s*([0-9](?:\.[0-9]+)?)px/g)].map((m) => m[1] + 'px'); };
  const a = low('index.html'), m = low('modes-ui.js');
  ok(a.length === 0 && m.length === 0, `no rule in the page or in modes-ui.js sets type under 10px (page ${a.length}, modes ${m.length})`);
}
for (const [w, h] of [[390, 844], [360, 640], [1440, 900]]) {
  const { page, ctx, boom } = await homePage(browser, w, h);
  await page.waitForTimeout(600);
  const t = await page.evaluate(() => { const out = []; for (const sc of ['#s-home', '.appbar']) { const root = document.querySelector(sc); if (!root) continue; const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
    while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const p = n.parentElement, r = p.getBoundingClientRect(), cs = getComputedStyle(p); if (!r.width || !r.height || cs.visibility === 'hidden' || p.closest('[hidden]')) continue;
      const f = parseFloat(cs.fontSize); if (f < 9.95 && out.length < 5) out.push(String(p.className || p.tagName).split(' ').pop() + ' ' + f + 'px "' + n.textContent.trim().slice(0, 14) + '"'); } }
    const wm = document.querySelector('.appbar .wm'); return { small: out, wmCut: !!wm && wm.scrollWidth > wm.clientWidth + 1 }; });
  ok(t.small.length === 0, `${w}: no text on the front page or its bar is under 10px (${t.small.join('; ') || 'none'})`);
  ok(!t.wmCut, `${w}: the wordmark fits its bar, uncut`);
  if (w >= 1000) {
    const d = await page.evaluate(() => { const g = document.querySelector('#dl-go').getBoundingClientRect(), sl = document.querySelector('#dl-slots').getBoundingClientRect(), c = document.querySelector('#b-daily-go').getBoundingClientRect(), m = document.querySelector('#mw-grid').getBoundingClientRect();
      return { gap: Math.round(g.top - sl.bottom), slot: Math.round(sl.height), over: Math.round(c.bottom - m.bottom) }; });
    const q = await page.evaluate(() => { const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
      const row = document.querySelector('#home-quiet').getBoundingClientRect(), above = Math.max(document.querySelector('#b-daily-go').getBoundingClientRect().bottom, document.querySelector('#mw-grid').getBoundingClientRect().bottom);
      const named = [...document.querySelectorAll('#s-home button, #s-home summary h2')].filter(vis).filter((e) => /^how to play/i.test(e.textContent.trim())).length;
      return { clear: Math.round(row.top - above), named }; });
    ok(q.clear >= 12, `${w}: the row of doors stands clear of the tiles above it (${q.clear}px)`);
    ok(q.named === 1, `${w}: How to play is named once on the page, not twice (${q.named})`);
    ok(d.gap <= 30 && d.slot >= 60 && d.over <= 2, `${w}: the Daily Draft tile's five slots fill it down to Play today, and it is no taller than the tiles beside it (${d.gap}px gap, slots ${d.slot}px, ${d.over}px past the row)`);
  }
  ok(boom.length === 0, `${w}: no page errors (${boom.join(' | ') || 'none'})`);
  await ctx.close();
}

// ── 4b. the tiles that sell a career leave once you have one ──────────────────
/* "Build him / Live it / Call it" is the pitch to somebody with no career.
   career-ui.js hides it (#ch-path) with the line above it once a career is in
   progress, and shows the career's own card in the same place. The rule that
   made `hidden` stick named a class nothing wears (.ch-path), so .ch-feats's
   own display:grid won and the pitch stayed under a man already 23 years old.
   Read as a box on the page, never as the attribute, which was right all
   along. On a phone under 700 tall the tiles are never drawn. */
section('4b. the tiles that sell a career show without one and leave with one');
{
  const saves = JSON.parse(fs.readFileSync(path.join(HERE, 'build/fixtures/career-v1-saves.json'), 'utf8')).saves;
  for (const [w, h] of [[390, 844], [1440, 900]]) for (const k of [null, 'hs_sophomore', 'nba_mid']) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const boom = [];
    page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
    await page.addInitScript((c) => { try { localStorage.setItem('rtf.guide.v1', '1'); if (c) localStorage.setItem('rtf.life.v1', JSON.stringify({ cur: c, hof: [] })); } catch (e) {} }, k ? saves[k] : null);
    await page.route('**/*', serve);
    await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 });
    const g = await page.evaluate(() => {
      const px = (s) => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().height) : -1; };
      return { tiles: px('#ch-path'), n: document.querySelectorAll('#ch-path li').length, cur: px('#ch-cur'), say: px('#ch-say'), go: document.querySelector('#b-career').textContent.trim() };
    });
    if (k) ok(g.tiles === 0 && g.cur > 30 && g.say === 0 && /^Continue/.test(g.go), `${w}, a career in progress (${k}): his own card, and no tiles (tiles ${g.tiles}px, his card ${g.cur}px, "${g.go}")`);
    else ok(g.n === 3 && g.tiles > 30 && g.cur === 0 && g.say > 0 && /^Start/.test(g.go), `${w}, no career: the three tiles are there (${g.tiles}px, "${g.go}")`);
    ok(boom.length === 0, `${w}, ${k || 'no career'}: no page errors (${boom.join(' | ') || 'none'})`);
    await ctx.close();
  }
}

// ── 4c. New career and Delete career, from the front page ─────────────────────
/* The owner (2026-12-23): "there should be a way on the home page to start a new
   career or delete the one that pops up". Both are there with a career and not
   without one, both ask first and name who goes, keeping him changes no byte of
   any key, and a yes takes the career in progress and nothing else: every other
   key a player has is read before and after. */
section('4c. New career and Delete career ask first, and take only the career in progress');
{
  const saves = JSON.parse(fs.readFileSync(path.join(HERE, 'build/fixtures/career-v1-saves.json'), 'utf8')).saves;
  const C = createRequire(import.meta.url)('./career.js');
  const E = createRequire(import.meta.url)('./economy.js');
  /* a finished career beside him, with the shelves that are built from it */
  const past = { id: 'past-1', name: 'Old Timer', num: 9, pos: 'C', from: 2001, to: 2015, age: 36, verdict: 'A real career', score: 41, totals: { pts: 9000, seasons: 14, rings: 1 }, teams: ['BOS'], at: 5 };
  const wallet = E.fresh();
  E.award(wallet, 'badge:probe', 500, 'badge');
  ok(E.balance(wallet) > 0, 'the seeded wallet holds coins, or the claim about it proves nothing');
  const other = {
    'rtf.wallet.v1': JSON.stringify(wallet), 'rtf.ward.v1': JSON.stringify({ v: 1, own: { probe: 1 } }),
    'rtf.daily.v1': JSON.stringify({ v: 1, day: 3, streak: 4, bestStreak: 6, played: 9 }),
    'runthefloor_career_v1': JSON.stringify({ version: 1, runs: 3, rings: 1, bestWins: 60, bestLabel: '60-22', rows: [], feats: { probe: 2 } }),
    'rtf.fix.v1': JSON.stringify({ days: { 500: { odds: 0.4 } } }), 'rtf.passes.v1': JSON.stringify({ days: {} }),
    'rtf.conquest.best.v1': JSON.stringify({ best: 7, runs: 2, cleared: 0 }),
  };
  const dump = (page) => page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
  const seen = (page, id) => page.evaluate((id) => { const e = document.getElementById(id); return !!(e && e.getClientRects().length); }, id);
  for (const [w, h] of [[390, 844], [1440, 900], [360, 640]]) for (const k of [null, 'hs_sophomore', 'nba_mid']) {
    const who = `${w}, ${k || 'no career'}`;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const boom = [];
    page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
    await page.addInitScript(([c, past, other]) => {
      try {
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('rtf.guide.v1', '1');
        for (const k in other) localStorage.setItem(k, other[k]);
        localStorage.setItem('rtf.life.v1', JSON.stringify({ cur: c, hof: [past] }));
      } catch (e) {}
    }, [k ? saves[k] : null, past, other]);
    await page.route('**/*', serve);
    const land = async () => {
      await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 });
      await page.waitForSelector('#ch-cast .ch-p.c .rtf-baller', { state: 'attached', timeout: 30000 });
    };
    await land();
    const both = [await seen(page, 'b-newcareer'), await seen(page, 'b-delcareer')];
    if (!k) {
      ok(await page.$('#ch-acts') && !both[0] && !both[1], `${who}: neither New career nor Delete career is drawn`);
      await ctx.close();
      continue;
    }
    ok(both[0] && both[1], `${who}: New career and Delete career are both on the card`);
    if (!both[0] || !both[1]) { await ctx.close(); continue; }
    const box = await page.evaluate(() => {
      const r = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top + scrollY, r: b.right, b: b.bottom + scrollY, h: b.height }; };
      const hit = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
      const btn = ['b-newcareer', 'b-delcareer'].map((i) => document.getElementById(i)), men = [...document.querySelectorAll('#ch-cast .rtf-baller')].map(r);
      const rest = ['#ch-cur', '#b-pcard', '#ch-best', '#b-career'].map((q) => document.querySelector(q)).filter((e) => e && e.getClientRects().length && !e.closest('#dock')).map(r); /* the dock is pinned over the page and the page scrolls clear of it */
      const bs = btn.map(r);
      return { h: Math.min(...bs.map((b) => b.h)), bottom: Math.max(...bs.map((b) => b.b)), px: Math.min(...btn.map((e) => parseFloat(getComputedStyle(e).fontSize))),
        men: bs.some((b) => men.some((m) => hit(b, m))), rest: bs.some((b) => rest.some((m) => hit(b, m))) || hit(bs[0], bs[1]),
        cut: btn.some((e) => e.scrollWidth > e.clientWidth), dock: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dock')) || 0, go: document.querySelector('#b-career').textContent.trim() };
    });
    ok(box.h >= 44 && box.px >= 10 && !box.cut, `${who}: both are 44px to the thumb and 10px to the eye (${box.h}px, ${box.px}px)`);
    ok(!box.men && !box.rest, `${who}: neither overlaps a figure on the stage or anything else on the card`);
    if (h > 700) ok(box.bottom <= h - box.dock, `${who}: both are on the first screen, clear of the dock (${Math.round(box.bottom)} of ${h - box.dock})`);
    ok(/^Continue/.test(box.go), `${who}: Continue is still the main button ("${box.go}")`);

    const L = C.migrate(JSON.parse(JSON.stringify(saves[k]))), ovr = String(C.show(C.view(L).ovr));
    const before = await dump(page);
    for (const [id, how] of [['b-delcareer', 'Escape'], ['b-newcareer', 'Escape'], ['b-delcareer', 'button'], ['b-newcareer', 'button'], ['b-delcareer', 'outside'], ['b-newcareer', 'outside'], ['b-delcareer', 'Enter']]) {
      await page.focus('#' + id);
      await page.keyboard.press('Enter');
      await page.waitForSelector('#rtf-front:not([hidden]) #fr-yes', { timeout: 5000 });
      const q = await page.evaluate(() => {
        const s = document.querySelector('#rtf-front .k-sheet'), y = document.querySelector('#fr-yes'), n = document.querySelector('#fr-no');
        return { text: s.innerText, role: s.getAttribute('role'), modal: s.getAttribute('aria-modal'), label: s.getAttribute('aria-label'), focus: document.activeElement.id, bg: getComputedStyle(y).backgroundColor, bgNo: getComputedStyle(n).backgroundColor,
          h: Math.min(y.getBoundingClientRect().height, n.getBoundingClientRect().height), fit: s.scrollHeight <= s.clientHeight + 1 };
      });
      if (how === 'Escape') {
        ok(q.text.includes(L.name) && q.text.includes(ovr + ' OVR') && q.text.includes('Age ' + L.age) && /\d{4}-\d\d/.test(q.text), `${who}, ${id}: the question names him, his year and his overall`);
        ok(/cannot be undone/i.test(q.text) && /coins/i.test(q.text) && /finished careers stay/i.test(q.text), `${who}, ${id}: it says it cannot be undone and what stays`);
        if (id === 'b-newcareer') ok(/one career at a time/i.test(q.text) && /replaces/i.test(q.text), `${who}: New career says it replaces him`);
        ok(q.role === 'dialog' && q.modal === 'true' && !!q.label, `${who}, ${id}: a reader hears a dialog (${q.label})`);
        ok(q.focus === 'fr-no', `${who}, ${id}: focus starts on the way out, not on the wipe (${q.focus})`);
        const [r, g, b] = q.bg.match(/\d+/g).map(Number);
        ok(r > 140 && g < 70 && b < 70 && q.bg !== q.bgNo, `${who}, ${id}: the wipe is the red one (${q.bg})`);
        ok(q.h >= 44 && q.fit, `${who}, ${id}: both answers are 44px and the sheet needs no scroll (${q.h}px)`);
      }
      if (how === 'button') await page.click('#fr-no');
      else if (how === 'outside') await page.mouse.click(4, 4);
      else await page.keyboard.press(how);
      await page.waitForFunction(() => document.querySelector('#rtf-front').hidden, null, { timeout: 5000 });
      const back = await page.evaluate(() => document.activeElement.id);
      ok(JSON.stringify(await dump(page)) === JSON.stringify(before), `${who}, ${id} then ${how}: not a byte of any save moved`);
      ok(back === id, `${who}, ${id} then ${how}: focus goes back to the button (${back})`);
    }

    /* and yes: the career goes, and nothing else does */
    const fresh = k === 'hs_sophomore';
    await page.click(fresh ? '#b-newcareer' : '#b-delcareer');
    await page.click('#fr-yes');
    await page.waitForFunction(() => { const v = JSON.parse(localStorage.getItem('rtf.life.v1') || 'null'); return v && v.cur === null; }, null, { timeout: 5000 }).catch(() => {});
    const after = await dump(page), life = JSON.parse(after['rtf.life.v1']);
    ok(life.cur === null, `${who}: a yes takes the career in progress`);
    ok(life.hof.length === 1 && life.hof[0].id === 'past-1' && (life.arc || []).length === 1, `${who}: the finished career is still in the Hall and the Vault`);
    const moved = Object.keys(before).filter((x) => x !== 'rtf.life.v1' && x !== 'rtf.rev.v1' && after[x] !== before[x]);
    ok(moved.length === 0 && Object.keys(other).every((x) => after[x]), `${who}: coins, closet, daily, streak, badges and the modes are untouched (${moved.join(', ') || 'none moved'})`);
    if (fresh) {
      ok(await page.waitForSelector('#s-car.active #cr-go', { timeout: 10000 }).then(() => true, () => false), `${who}: New career opens the builder`);
      await land();
    }
    const front = await page.evaluate(() => ({ acts: document.querySelector('#ch-acts').hidden, cur: document.querySelector('#ch-cur').hidden, go: document.querySelector('#b-career').textContent.trim(), say: document.querySelector('#ch-say').getClientRects().length, focus: document.activeElement.id }));
    ok(front.acts && front.cur && front.say && /^Start/.test(front.go), `${who}: the front page is the one with no career ("${front.go}")`);
    if (!fresh) {
      ok(front.focus === 'b-career', `${who}: focus lands on Start (${front.focus})`);
      await land();
      ok(await page.evaluate(() => document.querySelector('#ch-cur').hidden), `${who}: and he is still gone after a reload`);
    }
    ok(boom.length === 0, `${who}: no page errors (${boom.join(' | ') || 'none'})`);
    await ctx.close();
  }
}

// ── 5. a load that fails says so, and Retry brings it back ─────────────────
section('5. a failed load: a sentence a player reads, and a Retry that works');
{
  /* EACH REQUEST IS REFUSED THE WAY A DEAD CONNECTION REFUSES IT (an abort,
     which the page reads as "Failed to fetch"), then let through, then Retry
     is pressed. A message with no working Retry fails here, and so does the
     browser's own error text reaching the screen. `blocked` is read on every
     request, so letting it through is one assignment. */
  const RAW = /failed to fetch|networkerror|load failed|top:|list:|total:/i;
  async function failingPage(isBlocked) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const boom = [];
    const gate = { blocked: true, hits: 0 };
    page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
    await page.addInitScript(() => { window.RTF_BOARD_URL = 'http://board.test'; });
    await page.route('**/*', (route) => {
      const u = new URL(route.request().url());
      if (isBlocked(u)) {
        gate.hits++;
        if (gate.blocked) return route.abort('internetdisconnected');
        if (u.hostname === 'board.test') {
          const count = (route.request().headers()['prefer'] || '').includes('count=exact');
          return route.fulfill({ status: 200, contentType: 'application/json', body: '[]',
            headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range',
              ...(count ? { 'content-range': '*/0' } : {}) } });
        }
      }
      return serve(route);
    });
    return { page, ctx, boom, gate };
  }
  /* A RETRY IS MEASURED ONCE IT HAS ARRIVED. The failure can land inside the
     screen's own entrance (screenin, .28s of translateY), and a box read
     through a fractional translate comes back 43.99998px for a 44px button.
     A player presses what has stopped moving, so this waits for every finite
     animation on the button or a parent of it to end. The infinite ones
     elsewhere on the page (the shine, the bob) are not the button's. */
  const settle = (page, sel) => page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    return Promise.allSettled(document.getAnimations().filter((a) => {
      const t = a.effect && a.effect.target;
      return t && t.contains(el) && a.effect.getComputedTiming().endTime !== Infinity;
    }).map((a) => a.finished));
  }, sel);

  /* 5a. THE LEAGUE: data/players.json. */
  {
    const { page, ctx, boom, gate } = await failingPage((u) => u.hostname === 'local.test' && /\/data\/players\.json$/.test(u.pathname));
    await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#boot.failed', { timeout: 30000 }).catch(() => {});
    await settle(page, '#b-boot-retry');
    const down = await page.evaluate(() => {
      const r = document.querySelector('#b-boot-retry');
      return { failed: document.querySelector('#boot').classList.contains('failed'),
        msg: document.querySelector('#loadmsg').textContent.trim(),
        retry: !!r && !r.hidden && r.getBoundingClientRect().height >= 44,
        start: document.querySelector('#b-start').disabled };
    });
    ok(gate.hits > 0, `the league file was asked for and refused (${gate.hits})`);
    ok(down.failed, 'a league that did not load marks the bar failed');
    ok(/did not load/i.test(down.msg) && down.msg.length < 90, `and says so in a short sentence ("${down.msg}")`);
    ok(!RAW.test(down.msg), 'not in the browser\'s own words');
    ok(down.retry, 'with a Retry big enough to press');
    ok(down.start, 'and Start stays shut while there is no league');
    gate.blocked = false;
    /* A missing Retry is a failure reported above, not a thirty second hang. */
    if (down.retry) await page.click('#b-boot-retry');
    await page.waitForSelector('#b-start:not([disabled])', { state: 'attached', timeout: 30000 }).catch(() => {});
    const up = await page.evaluate(() => ({
      start: !document.querySelector('#b-start').disabled,
      failed: document.querySelector('#boot').classList.contains('failed'),
      retry: !!document.querySelector('#b-boot-retry') && !document.querySelector('#b-boot-retry').hidden }));
    ok(up.start, 'Retry loads the league and Start opens');
    ok(!up.failed && !up.retry, 'and the failure and its Retry are gone');
    ok(boom.length === 0, `no page errors (${boom.join(' | ') || 'none'})`);
    await ctx.close();
  }

  /* 5b. CAREER: career.js. */
  {
    const { page, ctx, boom, gate } = await failingPage((u) => u.hostname === 'local.test' && /\/career\.js$/.test(u.pathname));
    await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#b-start:not([disabled])', { state: 'attached', timeout: 30000 });
    /* career.js is asked for once Start is ready (check-home 7), so this waits
       on the Career card settling rather than a fixed 300ms */
    await page.waitForFunction(() => { const b = document.querySelector('#b-career'); return b && !b.disabled; }, null, { timeout: 15000 }).catch(() => {});
    const down = await page.evaluate(() => {
      const b = document.querySelector('#b-career'), say = document.querySelector('#ch-say');
      return { label: b.textContent.trim(), disabled: b.disabled, say: say ? say.textContent.trim() : '',
        shown: !!say && !say.hidden && say.getBoundingClientRect().height > 0 };
    });
    ok(gate.hits > 0, `career.js was asked for and refused (${gate.hits})`);
    ok(down.shown && /career did not load/i.test(down.say) && down.say.length < 90,
      `the Career card says it did not load ("${down.say}")`);
    ok(down.label === 'Retry' && !down.disabled, `and its button is a Retry you can press ("${down.label}")`);
    gate.blocked = false;
    await page.evaluate(() => document.querySelector('#b-career').click());
    await page.waitForFunction(() => { const b = document.querySelector('#b-career');
      return b && !b.disabled && /career/i.test(b.textContent); }, null, { timeout: 30000 }).catch(() => {});
    const up = await page.evaluate(() => ({ label: document.querySelector('#b-career').textContent.trim(),
      disabled: document.querySelector('#b-career').disabled, ui: !!window.RTF_CAREER_UI }));
    ok(up.ui && !up.disabled && /start your career/i.test(up.label), `Retry brings Career back ("${up.label}")`);
    await page.evaluate(() => document.querySelector('#b-career').click());
    await page.waitForSelector('#s-car.active', { timeout: 10000 }).then(() => true, () => false)
      .then((on) => ok(on, 'and the button opens Career'));
    ok(boom.length === 0, `no page errors (${boom.join(' | ') || 'none'})`);
    await ctx.close();
  }

  /* 5c. THE BOARD: every request to the leaderboard. */
  {
    const { page, ctx, boom, gate } = await failingPage((u) => u.hostname === 'board.test');
    await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#b-start:not([disabled])', { state: 'attached', timeout: 30000 });
    await page.evaluate(() => document.querySelector('#b-home-board').click());
    await page.waitForSelector('#bd-list .bd-empty.bad', { timeout: 15000 }).catch(() => {});
    await settle(page, '#bd-retry');
    const down = await page.evaluate(() => {
      const r = document.querySelector('#bd-retry');
      return { note: (document.querySelector('#bd-list .bd-empty') || { textContent: '' }).textContent.trim(),
        sheet: document.querySelector('#s-board').innerText,
        retry: !!r && r.getBoundingClientRect().height >= 44 };
    });
    ok(gate.hits > 0, `the board was asked and refused (${gate.hits})`);
    ok(/not reachable/i.test(down.note), `the board says it is not reachable ("${down.note}")`);
    ok(!RAW.test(down.sheet), 'and no raw error is printed anywhere on the board');
    ok(down.retry, 'with a Retry big enough to press');
    gate.blocked = false;
    if (down.retry) await page.click('#bd-retry');
    await page.waitForSelector('#bd-list .bd-empty.first', { timeout: 15000 }).catch(() => {});
    const up = await page.evaluate(() => ({ first: !!document.querySelector('#bd-list .bd-empty.first'),
      bad: !!document.querySelector('#bd-list .bd-empty.bad'), retry: !!document.querySelector('#bd-retry') }));
    ok(up.first && !up.bad && !up.retry, 'Retry asks again and paints the board that answered');
    ok(boom.length === 0, `no page errors (${boom.join(' | ') || 'none'})`);
    await ctx.close();
  }
}

// ── 6. sign in that never loads ends as signed out ──────────────────────────
section('6. sign in that never loads: signed out, in one short line');
{
  /* THREE WAYS supabase-js fails to arrive, and each must end on the signed
     out state with a short line instead of "Checking for your account" for
     good: refused (the tag's error), hanging (the deadline in auth.js), and
     hanging with the league also refused (boot() never calls A.boot(), which
     is where the deadline used to start). A fourth arrives late, after the
     deadline, and must still start: a short deadline can cost a slow phone
     a few seconds as a guest, never the account. Every wait is a bound, not
     a sleep, so a failure reads as a claim and not a timeout. */
  const FAKE_SB = `window.supabase = { createClient: function(){ return { auth: {
    onAuthStateChange: function(){ return { data: { subscription: { unsubscribe: function(){} } } }; },
    getSession: function(){ return Promise.resolve({ data: { session: null } }); } } }; } };`;
  async function authPage({ cdn, league = true, lateMs = 0 }) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const boom = [];
    page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
    await page.route('**/*', async (route) => {
      const u = new URL(route.request().url());
      if (u.hostname === 'cdn.jsdelivr.net') {
        if (cdn === 'refuse') return route.abort('internetdisconnected');
        if (cdn === 'hang') return;   // never answered
        await new Promise((r) => setTimeout(r, lateMs));
        return route.fulfill({ status: 200, contentType: 'text/javascript', body: FAKE_SB });
      }
      if (!league && /\/data\/players\.json$/.test(u.pathname)) return route.abort('internetdisconnected');
      return serve(route);
    });
    page.goto('http://local.test/hoops/', { waitUntil: 'commit' }).catch(() => {});
    await page.waitForSelector('#ab-action', { state: 'attached', timeout: 30000 });
    await page.waitForTimeout(400);
    /* The sheet is opened BEFORE the answer, so it must repaint by itself. */
    await page.evaluate(() => document.querySelector('#ab-action').click());
    return { page, ctx, boom };
  }
  const acct = (page) => page.evaluate(() => (document.querySelector('#pf-acct') || { textContent: '' }).textContent.trim());
  const settled = (page, ms) => page.waitForFunction(() => {
    const t = (document.querySelector('#pf-acct') || { textContent: '' }).textContent;
    return t && !/checking/i.test(t);
  }, null, { timeout: ms }).then(() => true, () => false);
  const T_REFUSED = 4000, T_HUNG = 12000;

  for (const [name, opt, within] of [
    ['refused', { cdn: 'refuse' }, T_REFUSED],
    ['hanging', { cdn: 'hang' }, T_HUNG],
    ['hanging, with no league', { cdn: 'hang', league: false }, T_HUNG],
  ]) {
    const { page, ctx, boom } = await authPage(opt);
    const t0 = Date.now();
    const done = await settled(page, within);
    const said = await acct(page);
    ok(done, `${name}: the account sheet stops checking within ${within / 1000}s (${((Date.now() - t0) / 1000).toFixed(1)}s, "${said}")`);
    ok(/signed out/i.test(said) && said.length < 90, `${name}: and says you are playing signed out, in one short line`);
    await page.evaluate(() => { const b = document.querySelector('#pt-badges'); if (b) b.click(); });
    await page.waitForTimeout(200);
    const cab = await page.evaluate(() => (document.querySelector('#pf-badges') || { textContent: '' }).textContent);
    ok(!/checking/i.test(cab), `${name}: the badge cabinet is not checking either`);
    ok(boom.length === 0, `${name}: no page errors (${boom.join(' | ') || 'none'})`);
    await ctx.close();
  }

  /* Late: the library lands two seconds after the deadline. */
  {
    const { page, ctx, boom } = await authPage({ cdn: 'late', lateMs: 10000 });
    const gaveUp = await settled(page, T_HUNG);
    const up = await page.waitForFunction(() => window.RTF_AUTH && window.RTF_AUTH.state().ready, null, { timeout: 8000 })
      .then(() => true, () => false);
    await page.waitForTimeout(300);
    const said = await acct(page);
    ok(gaveUp, 'late: the sheet first settles on signed out');
    ok(up, 'late: a library that lands after the deadline still starts');
    ok(/sign in/i.test(said) && !/did not load/i.test(said), `late: and the sheet offers sign in again ("${said.slice(0, 60)}")`);
    ok(boom.length === 0, `late: no page errors (${boom.join(' | ') || 'none'})`);
    await ctx.close();
  }
}

// ── 7. the front page loads light, and career comes after Start ──────────────
section('7. what blocks the front page: counted, weighed, and career after Start');
{
  /* START WAS 12.4 s AWAY ON A 1.6 Mbps PHONE (6.3 s at 9 Mbps), behind 38
     blocking scripts, 2.1 MB on the wire, career.js alone 323 KB of it. The
     career scripts now load after Start is ready (the data-later tags,
     loadCareerScripts in page/shell.js) and the league is preloaded with the
     page. These hold it there: a script added back as blocking, or grown, is
     red here, not a slower phone nobody reports. The caps sit just over what
     the page blocks on today (28 scripts, 558 KB gzipped); raising one is
     the owner's call, like any band. */
  const MAX_BLOCKING = 28, MAX_BLOCKING_KB = 600;
  const zlib = await import('node:zlib');
  const html = fs.readFileSync(path.join(HERE, 'index.html'), 'utf8');
  const tags = [...html.matchAll(/<script\b([^>]*)>/g)].map((m) => m[1]).filter((a) => /\ssrc=/.test(a));
  const later = tags.filter((a) => /\bdata-later\b/.test(a) && /type="text\/plain"/.test(a)).map((a) => a.match(/src="([^"?]+)/)[1]);
  const blocking = tags.filter((a) => !/\b(defer|async)\b/.test(a) && !/type="text\/plain"/.test(a));
  let kb = 0;
  for (const a of blocking) {
    const src = a.match(/src="([^"?]+)/)[1];
    if (/^https?:/.test(src)) continue;
    kb += zlib.gzipSync(fs.readFileSync(src.startsWith('/') ? path.join(ROOT, src) : path.join(HERE, src)), { level: 6 }).length / 1024;
  }
  ok(tags.length > 30 && blocking.length > 10, `the page's scripts were read (${tags.length}, ${blocking.length} blocking)`);
  ok(blocking.length <= MAX_BLOCKING, `the front page blocks on at most ${MAX_BLOCKING} scripts (${blocking.length})`);
  ok(kb <= MAX_BLOCKING_KB, `and at most ${MAX_BLOCKING_KB} KB of them, gzipped (${Math.round(kb)} KB)`);
  const need = ['career.js', 'possession.js', 'courtman.js', 'court3p.js', 'court.js', 'possession-ui.js', 'scenes.js', 'stage3d.js', 'career-ui.js'];
  ok(need.every((n) => later.includes(n)), `career's scripts load after Start, not before it (${need.filter((n) => !later.includes(n)).join(', ') || 'all later'})`);
  ok(later.indexOf('career.js') < later.indexOf('career-ui.js') && later.indexOf('scenes.js') < later.indexOf('career-ui.js'), 'and in the order they read each other');
  /* the preload is the very request shell.js makes, or the league downloads twice */
  const pre = (html.match(/<link rel="preload" href="(data\/players\.json\?v=[^"]+)" as="fetch" crossorigin="anonymous">/) || [])[1];
  const asks = (fs.readFileSync(path.join(HERE, 'page', 'shell.js'), 'utf8').match(/fetchJson\('(data\/players\.json\?v=[^']+)'\)/) || [])[1];
  ok(pre && asks && pre === asks, `the league is preloaded with the page, at the URL shell.js fetches (${pre} against ${asks})`);

  /* and on the page: Start first, career after, the league once */
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const boom = [], order = [];
  page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
  await page.route('**/*', (route) => { const u = new URL(route.request().url()); if (u.hostname === 'local.test') order.push(u.pathname); return serve(route); });
  /* watched from the document's first node: a watcher set up at
     DOMContentLoaded missed a Start that was ready before it, and read null */
  await page.addInitScript(() => { window.__startAt = null;
    new MutationObserver(() => { const b = document.querySelector('#b-start'); if (b && !b.disabled && window.__startAt == null) window.__startAt = { career: !!window.RTF_CAREER, ui: !!window.RTF_CAREER_UI }; })
      .observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled'] });
  });
  await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#b-start:not([disabled])', { state: 'attached', timeout: 30000 });
  await page.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 }).catch(() => {});
  const got = await page.evaluate(() => ({ at: window.__startAt, ui: !!window.RTF_CAREER_UI, hero: document.querySelector('#b-career').textContent.trim(),
    league: performance.getEntriesByType('resource').filter((e) => /\/data\/players\.json/.test(e.name)).length }));
  ok(got.at && !got.at.career && !got.at.ui, `Start is ready before career.js has run (${JSON.stringify(got.at)})`);
  ok(got.ui && /career/i.test(got.hero), `and Career arrives after it, ready to press ("${got.hero}")`);
  ok(got.league === 1 && order.filter((p) => /\/data\/players\.json$/.test(p)).length === 1, `the league is downloaded once, preload and fetch together (${got.league})`);
  await page.evaluate(() => document.querySelector('#b-career').click());
  await page.waitForSelector('#s-car.active', { timeout: 10000 }).then(() => true, () => false).then((on) => ok(on, 'and the Career button opens Career'));
  ok(boom.length === 0, `no page errors (${boom.join(' | ') || 'none'})`);
}
{
  /* THE LEAGUE CAN LAND BEFORE THE PAGE HAS FINISHED PARSING. On a return
     visit players.json comes out of cache in milliseconds, and on a slow phone
     the parser is still working down the script tags at the foot of
     index.html. loadCareerScripts used to collect the data-later tags the
     moment the league was in, so it brought in the ones parsed so far and
     missed card-ui.js and career-ui.js below them. The Career card then said
     "Career did not load", and its Retry was a reload into the same race
     (check-home 5b under CPU throttling, 2 runs in 10). Here pass-ui.js, the
     last tag the parser blocks on, is held back three seconds, which is that
     slow phone made certain: every later tag must still run. */
  const HOLD_MS = 3000;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const boom = [];
  let held = 0;
  page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
  await page.route('**/*', async (route) => {
    const u = new URL(route.request().url());
    if (u.hostname === 'local.test' && /\/pass-ui\.js$/.test(u.pathname)) { held++; await new Promise((r) => setTimeout(r, HOLD_MS)); }
    return serve(route);
  });
  await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 }).catch(() => {});
  const got = await page.evaluate(() => {
    const later = [].slice.call(document.querySelectorAll('script[data-later]')).map((t) => t.getAttribute('src'));
    const ran = [].slice.call(document.scripts).filter((s) => !s.type && !s.hasAttribute('data-later')).map((s) => s.getAttribute('src'));
    return { later: later.length, missed: later.filter((s) => ran.indexOf(s) < 0),
      ui: !!window.RTF_CAREER_UI, hero: document.querySelector('#b-career').textContent.trim() };
  });
  ok(held > 0 && got.later >= 10, `the last blocking script was held back (${held}) with the career tags in the page (${got.later})`);
  ok(got.missed.length === 0, `every career script runs when the league lands mid-parse (missed: ${got.missed.join(', ') || 'none'})`);
  ok(got.ui && /start your career/i.test(got.hero), `and the Career card is ready, not a Retry ("${got.hero}")`);
  ok(boom.length === 0, `no page errors (${boom.join(' | ') || 'none'})`);
  await ctx.close();
}

// ── 8. the page does not jump as it becomes ready ──────────────────────────
/* NOTHING SLIDES WHEN THE LEAGUE COMES IN (the art audit, 2026-12-21). The
   loading bar took 35px above the Career card and gave it back when the league
   was in, and the puzzle strip, the streak strip and the Floor Pass banner were
   inserted a beat later, so the card and everything under it jumped as the page
   became ready. The scripts that draw the late parts are held back here on
   purpose (modes-ui, daily-ui, pass-ui and the league's players), the way a slow
   phone gets them, and the page's own layout shift is read, with where the
   card is laid out (offsetTop, so its own entrance rise is not a move). */
section('8. the front page does not jump as it becomes ready');
for (const [w, h] of [[390, 844], [360, 640], [1440, 900]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const boom = [];
  page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
  await page.addInitScript(() => { window.__ls = []; window.__top = [];
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__ls.push({ v: e.value, src: (e.sources || []).map((x) => x.node ? (x.node.id || String(x.node.className).split(' ')[0] || x.node.nodeName) : '?').slice(0, 3).join(',') }); }).observe({ type: 'layout-shift', buffered: true });
    const tick = () => { const c = document.querySelector('#career'); if (c) { let y = 0; for (let e = c; e; e = e.offsetParent) y += e.offsetTop; window.__top.push(y); } if (window.__top.length < 400) requestAnimationFrame(tick); };
    requestAnimationFrame(tick); });
  await page.route('**/*', async (route) => { if (/(modes-ui|daily-ui|pass-ui)\.js|players\.json/.test(route.request().url())) await new Promise((d) => setTimeout(d, 900)); return serve(route); });
  await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 });
  await page.waitForSelector('#hp-puzzles:not([hidden])', { state: 'attached', timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(1200);
  const r = await page.evaluate(() => ({ cls: window.__ls.reduce((a, e) => a + e.v, 0), big: window.__ls.filter((e) => e.v > 0.002).map((e) => e.v.toFixed(3) + ' ' + e.src), tops: [...new Set(window.__top)] }));
  ok(r.cls < 0.02, `${w}: the page's layout shift while it loads is under 0.02 (${r.cls.toFixed(3)}${r.big.length ? ': ' + r.big.slice(0, 3).join('; ') : ''})`);
  ok(r.tops.length === 1, `${w}: the Career card is laid out where it first drew, and stays there (its entrance rise aside) (${r.tops.join(' to ')})`);
  ok(boom.length === 0, `${w}: no page errors (${boom.join(' | ') || 'none'})`);
  await ctx.close();
}

// ── 9. the hero stands in the arena, and Start does not wait for it ───────────
/* THE FRONT PAGE STANDS IN THE ARENA (2026-12-22). The Career card's stage was
   a flat kit room at a third of its light, and until the career scripts
   arrived (after Start, section 7) it was an empty dark gradient: on a slow
   phone, seconds of a black box at the top of the page. Now the stylesheet
   paints an arena from the first paint, and career-ui.js (heroSet) lays the
   traced 3D arena the cutscenes use over it once the page is idle.

   A place has edges: rows of people, a ribbon board, a floor line. A flat
   fill or a gradient has none. So the stage's own pixels are read, and the
   share of neighbouring pixels that step by more than a little is counted
   (EDGES), in the upper half of the stage, where the stands are. Main's
   dark gradient scores about nothing there. The traced arena is held on the
   character's grid (whole device pixels a fine pixel) with the middle man's
   feet on the room's own spot, as check-career holds a cutscene room, and it
   is held to start only after Start is ready. */
section('9. the hero stands in a lit arena, and Start does not wait for it');
{
  const EDGES = 0.01;
  /* the stage's pixels: how many neighbours step by more than 10 of 255 in
     light, in its upper half, and how many distinct colours it has there */
  const readStage = async (page) => {
    const el = await page.$('#ch-stage');
    const png = (await el.screenshot()).toString('base64');
    return page.evaluate(async (b64) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
      const cv = document.createElement('canvas'); cv.width = img.width; cv.height = Math.floor(img.height / 2);
      const c = cv.getContext('2d'); c.drawImage(img, 0, 0);
      const d = c.getImageData(0, 0, cv.width, cv.height).data, W = cv.width, H = cv.height;
      const L = (i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      let steps = 0, pairs = 0, sum = 0; const cols = new Set();
      for (let y = 0; y < H; y++) for (let x = 0; x < W - 1; x++) {
        const i = (y * W + x) * 4; pairs++; sum += L(i);
        if (Math.abs(L(i) - L(i + 4)) > 10) steps++;
        if (cols.size < 400) cols.add((d[i] >> 3) + ',' + (d[i + 1] >> 3) + ',' + (d[i + 2] >> 3));
      }
      return { edges: steps / pairs, mean: sum / pairs, cols: cols.size };
    }, png);
  };
  for (const [w, h, dpr] of [[390, 844, 2], [360, 640, 2], [1440, 900, 1]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    const page = await ctx.newPage();
    const boom = [];
    page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
    /* career-ui.js is held at the door until the first paint is read, the way a
       slow phone has it for seconds after Start */
    let release; const held = new Promise((d) => { release = d; });
    await page.route('**/*', async (route) => { if (/\/career-ui\.js/.test(route.request().url())) await held; return serve(route); });
    /* watched from the document's first node, not from DOMContentLoaded: on a
       quick load Start can be ready before that event, and a watcher set up
       then never sees it change */
    await page.addInitScript(() => { window.__startT = null;
      new MutationObserver(() => { const b = document.querySelector('#b-start'); if (b && !b.disabled && window.__startT == null) window.__startT = performance.now(); })
        .observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled'] });
    });
    await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#b-start:not([disabled])', { state: 'attached', timeout: 30000 });
    await page.evaluate(() => { const b = document.querySelector('#frg-x'); if (b) b.click(); });
    await page.waitForTimeout(200);
    const first = await readStage(page);
    ok(first.edges > EDGES && first.mean > 8, `${w}: at Start, before Career is in, the stage is an arena and not a flat fill (edges ${first.edges.toFixed(3)}, light ${first.mean.toFixed(0)}, ${first.cols} colours)`);
    release();
    await page.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 });
    const fine = await page.waitForSelector('#ch-stage[data-fine] .ch-set.a3 canvas.st-back', { state: 'attached', timeout: 20000 }).then(() => true, () => false);
    ok(fine, `${w}: once the page is idle the stage is the traced 3D arena (.ch-set.a3, its fine trace in)`);
    if (!fine) { await ctx.close(); continue; }
    await page.waitForTimeout(700);
    const lit = await readStage(page);
    ok(lit.edges > EDGES && lit.cols > 60, `${w}: and it reads as a place, stands and floor (edges ${lit.edges.toFixed(3)}, ${lit.cols} colours)`);
    const g = await page.evaluate(() => {
      const st = document.querySelector('#ch-stage'), S = window.RTF_STAGE, hh = st._hero;
      const back = st.querySelector('canvas.st-back'), box = st.querySelector('.ch-3d');
      const fig = st.querySelector('.ch-p.c .rtf-baller'), fr = fig.getBoundingClientRect(), sr = st.getBoundingClientRect();
      const p = S.project({ ox: hh.cam.ox, oy: hh.cam.oy }, hh.spec.spots.main);
      const foot = [(fr.left - sr.left) / hh.k + S.FOOT_X, (fr.top - sr.top) / hh.k + S.FOOT_Y];
      const dpr = window.devicePixelRatio || 1, res = back.width / hh.cw;
      return { dx: p[0] - foot[0], dy: p[1] - foot[1], res, devPer: hh.k * dpr / res, boxW: box.getBoundingClientRect().width, cw: hh.cw, k: hh.k,
        covers: box.getBoundingClientRect().width >= sr.width - 0.5 && box.getBoundingClientRect().height >= sr.height - 0.5,
        traceAt: +st.getAttribute('data-trace-at'), startAt: window.__startT, room: hh.spec.key.split('|')[0] };
    });
    ok(Math.abs(g.dx) < 0.5 && Math.abs(g.dy) < 0.5, `${w}: the middle man's feet are on the room's own spot (${g.dx.toFixed(2)}, ${g.dy.toFixed(2)} cells off)`);
    ok(Number.isInteger(g.res) && Math.abs(g.devPer - Math.round(g.devPer)) < 0.02, `${w}: the room is on the character's grid: ${g.res} fine pixels a cell, ${g.devPer.toFixed(2)} device pixels each`);
    ok(g.covers, `${w}: the room covers the whole stage`);
    ok(g.room === 'arena', `${w}: with no career, the league's arena (${g.room})`);
    ok(g.startAt != null && g.traceAt > g.startAt, `${w}: the trace starts after Start is ready (${Math.round(g.traceAt)} ms against ${Math.round(g.startAt)} ms)`);
    ok(boom.length === 0, `${w}: no page errors (${boom.join(' | ') || 'none'})`);
    await ctx.close();
  }
  /* reduced motion gets the still: no fade, no breathing light */
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.route('**/*', serve);
  await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
  const there = await page.waitForSelector('#ch-stage[data-fine] .ch-set.a3', { state: 'attached', timeout: 30000 }).then(() => true, () => false);
  const still = there && await page.evaluate(() => {
    const set = document.querySelector('#ch-stage .ch-set.a3'), st = document.querySelector('#ch-stage');
    return getComputedStyle(set).animationName === 'none' && getComputedStyle(st, '::before').animationName === 'none';
  });
  ok(there && still, 'reduced motion: the arena is a still (no fade, no breathing light)');
  await ctx.close();
}

// ── 10. the front page's men are solid with motion reduced ────────────────────
/* THE MIDDLE MAN WAS SEE-THROUGH (2026-12-22). With motion reduced the front
   page cast is three stills, and the middle one was painted at a scale of 5
   over a trace of 3 or 4 fine pixels a cell: every fine pixel's edge landed
   part way across a real one and came out half clear, so the stands showed
   through him. His CSS opacity was 1 the whole time, so this reads the
   picture's own alpha. The only part clear thing a figure has is the shadow
   under his feet (62 cells down and below); above it a pixel is there or not. */
section('10. with motion reduced, each front page figure is solid');
{
  const save = JSON.parse(fs.readFileSync(path.join(HERE, 'build/fixtures/career-v1-saves.json'), 'utf8')).saves.nba_mid;
  for (const [w, h, dpr] of [[390, 844, 2], [390, 844, 3], [1440, 900, 1]]) for (const cur of [null, save]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const boom = [];
    page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
    await page.addInitScript((c) => { try { localStorage.setItem('rtf.guide.v1', '1'); if (c) localStorage.setItem('rtf.life.v1', JSON.stringify({ cur: c, hof: [] })); } catch (e) {} }, cur);
    await page.route('**/*', serve);
    await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
    /* the fine figures are in: a side figure is 88 wide in the first, coarse
       paint, and the three are painted together */
    const fine = await page.waitForFunction(() => { const s = document.querySelector('#ch-cast .ch-p.s img'); return s && s.naturalWidth > 88; }, null, { timeout: 30000 }).then(() => true, () => false);
    const men = await page.evaluate(async () => {
      const out = [];
      for (const f of document.querySelectorAll('#ch-cast .rtf-baller')) {
        if (f.decode) await f.decode();
        const c = document.createElement('canvas'); c.width = f.naturalWidth || f.width; c.height = f.naturalHeight || f.height;
        const g = c.getContext('2d'); g.drawImage(f, 0, 0);
        const d = g.getImageData(0, 0, c.width, Math.floor(c.height * 61 / 64)).data;
        let solid = 0, part = 0, op = 1;
        for (let i = 3; i < d.length; i += 4) { if (d[i] === 255) solid++; else if (d[i]) part++; }
        for (let e = f; e && e.id !== 'career'; e = e.parentElement) op *= +getComputedStyle(e).opacity;
        out.push({ who: f.parentElement.className, solid, part, op, w: c.width });
      }
      return out;
    });
    const what = `${w} at ${dpr}x, ${cur ? 'a career' : 'no career'}`;
    ok(fine && men.length === 3, `${what}: the three men are on the stage, traced fine (${men.length})`);
    for (const m of men) ok(m.op === 1 && m.solid > 500 && m.part === 0, `${what}: "${m.who}" is solid (${m.part} part clear pixels beside ${m.solid} solid, opacity ${m.op})`);
    ok(boom.length === 0, `${what}: no page errors (${boom.join(' | ') || 'none'})`);
    await ctx.close();
  }
}

// ── 11. the front page's men are painted by the workers ──────────────────────
/* START UP, AND THEN A SECOND AND A HALF OF NOTHING (2026-12-23). The three men
   were traced on the main thread as soon as Start was ready, and one more each
   time a side man changed, so a slow phone's page froze, and froze again. A
   side man is drawn a pixel at a time into a canvas as wide as his trace, so
   those fills are counted, on a whole visit and through two changes of man:
   there are none, and baller.js traced nobody on this thread either. The men
   still come, all three together, they still change, and one painted by the
   workers is the one that was painted here, pixel for pixel. */
section('11. the front page\'s men never hold up the page');
for (const [w, h, dpr] of [[390, 844, 3], [1440, 900, 1]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  const page = await ctx.newPage();
  const boom = [];
  page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
  await page.addInitScript(() => {
    try { localStorage.setItem('rtf.guide.v1', '1'); } catch (e) {}
    window.__fills = 0; window.__few = 0;
    const fr = CanvasRenderingContext2D.prototype.fillRect;
    CanvasRenderingContext2D.prototype.fillRect = function(x, y, a, b){ const c = this.canvas; if (c && c.height * 44 === c.width * 64 && c.width >= 88) window.__fills++; return fr.call(this, x, y, a, b); };
    const look = () => { const n = document.querySelectorAll('#ch-cast .rtf-baller').length; if (n && n !== 3) window.__few++; requestAnimationFrame(look); }; requestAnimationFrame(look);
  });
  await page.route('**/*', serve);
  await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
  const fine = await page.waitForFunction(() => { const s = document.querySelector('#ch-cast .ch-p.s img'); return s && s.naturalWidth > 88; }, null, { timeout: 40000 }).then(() => true, () => false);
  const srcs = () => page.evaluate(() => [...document.querySelectorAll('#ch-cast .ch-p.s img')].map((i) => i.getAttribute('data-b0')).join('|'));
  const a = await srcs();
  const swap = await page.waitForFunction((a) => [...document.querySelectorAll('#ch-cast .ch-p.s img')].map((i) => i.getAttribute('data-b0')).every((s) => !a.includes(s)), a, { timeout: 40000 }).then(() => true, () => false);
  ok(fine && swap, `${w}: the men are on the stage, traced fine, and both side men change (${fine}, ${swap})`);
  const r = await page.evaluate(() => ({ fills: window.__fills, few: window.__few, traced: window.RTF_BALLER._painted ? window.RTF_BALLER._painted() : -1 }));
  ok(r.fills === 0 && r.traced === 0, `${w}: not one of them is painted on the main thread (${r.fills} pixels filled, ${r.traced} figures traced)`);
  ok(r.few === 0, `${w}: the three of them arrive together (${r.few} frames with fewer)`);
  if (w === 390) {
    const same = await page.evaluate(async () => {
      const BL = window.RTF_BALLER; if (!BL.ahead) return { n: 0, off: -1 };
      const read = async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
      let n = 0, off = 0;
      for (const [k, s] of [['a', 2], ['b', 3], ['c', 4], ['d', 4]]) for (const frame of [0, 1]) {
        const look = BL.lookFor('ahead:' + k), o = { c1: '#0b2240', c2: '#ffc72c', num: 7, pose: 'stand', scale: s, res: s, frame };
        const here = await read(BL.canvas(look, o).toDataURL('image/png'));
        await new Promise((d) => BL.ahead(look, Object.assign({}, o, { frame: 0 }), d, true));
        const t0 = BL._painted(), there = await read(BL.url(look, o));
        n++; if (BL._painted() !== t0 || here.length !== there.length) off++; else for (let i = 0; i < here.length; i++) if (here[i] !== there[i]) { off++; break; }
      }
      return { n, off };
    });
    ok(same.n === 8 && same.off === 0, `a man painted by the workers is the man painted here, pixel for pixel (${same.off} of ${same.n} off)`);
  }
  ok(boom.length === 0, `${w}: no page errors (${boom.join(' | ') || 'none'})`);
  await ctx.close();
}

await browser.close();

console.log('');
if (failures.length) {
  console.error(`${passed} passed, ${failures.length} FAILED\n`);
  for (const f of failures) console.error('  FAIL: ' + f);
  process.exit(1);
}
console.log(`${passed} assertions passed.`);
