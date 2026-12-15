/*
 * test_bracket_challenge.mjs : the CFP Bracket Challenge page, its data file and its door.
 *
 *   node cfb/build/test/test_bracket_challenge.mjs           the file checks, then the browser
 *   node cfb/build/test/test_bracket_challenge.mjs --quick   the file checks only (no browser)
 *   SHOTS=<dir> node cfb/build/test/test_bracket_challenge.mjs   and a screenshot of each state
 *
 * The rules are the server's (`supabase/197_cfb_bracket.sql`, tested by
 * `supabase/test/cfb_bracket_test.sql`). What is held here:
 *   - the data file the page draws is the bracket the SQL seeded: the same slots, the same games
 *     in the same rounds, the same lock and title game, and the seeds the Playoff board holds;
 *   - open: a guest can fill a bracket, a changed pick clears what rode on it, the picks wait in
 *     this browser, and entering needs an account;
 *   - a member enters all eleven picks and the guess, once, and can change them;
 *   - locked: nothing can be tapped, each pick is graded right, busted or pending, the standings
 *     list everybody, and a row shows that bracket;
 *   - the college front page draws the door, and drops it after the title game.
 *
 * WHAT IS REAL. The pages and cfb/auth.js as shipped. Only the Supabase library is replaced, by
 * a stub that signs in a made-up account and answers the bracket RPCs. Every other request is
 * aborted, so nothing reaches the live project.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const CHROME = process.env.PS_CHROME || '/opt/pw-browsers/chromium';
const PW = process.env.PS_PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright/index.js';
const SHOTS = process.env.SHOTS || '';
const QUICK = process.argv.includes('--quick');
const SUPA_CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json',
  '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
  '.webp': 'image/webp', '.ico': 'image/x-icon' };
const HOUR = 3600000, DAY = 24 * HOUR;

let fails = 0, passes = 0;
const ok = (label, cond, extra) => {
  if (cond) passes++; else fails++;
  console.log('  ' + (cond ? 'ok  ' : 'FAIL') + '  ' + label + (extra ? '   ' + extra : ''));
};
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

/* ---------------- the data file against the SQL ---------------- */
console.log('\nTHE DATA FILE IS THE BRACKET THE SERVER GRADES');
const cur = JSON.parse(read('cfb/data/bracket/current.json'));
const B = JSON.parse(read(`cfb/data/bracket/bracket_${cur.season}.json`));
const sql = read('supabase/197_cfb_bracket.sql');
const seed = sql.slice(sql.indexOf('insert into public.cfb_bracket_seasons'));
const m = seed.match(/values \((\d+), '([^']+)',\s*'(\[[\s\S]*?\])'::jsonb,\s*'(\{[\s\S]*?\})'::jsonb,\s*'(\d+)'\)/);
ok('the SQL seeds a season row', !!m);
if (m) {
  const [, season, locks, slotsJ, gamesJ, title] = m;
  const slots = JSON.parse(slotsJ), games = JSON.parse(gamesJ);
  ok('the same season', +season === B.season && cur.season === B.season);
  ok('the same lock', Date.parse(locks) === Date.parse(B.locks_at), `${locks} / ${B.locks_at}`);
  ok('the same title game', title === B.title_game);
  const same = slots.length === B.slots.length && slots.every((s, i) => {
    const d = B.slots[i];
    return d && d.slot === s.slot && d.round === s.round && d.a === s.a && d.b === s.b;
  });
  ok('the same eleven slots, in the same order, fed the same way', same);
  ok('every Playoff game in the same round',
    Object.keys(games).length === Object.keys(B.games).length
    && Object.entries(games).every(([id, r]) => B.games[id] && B.games[id].round === r));
  ok('a slot\'s game is a game of its round',
    B.slots.every((s) => !s.game || (B.games[s.game] && B.games[s.game].round === s.round)));
}
ok('points double each round', JSON.stringify(B.points) === '[1,2,4,8]');
const pool = JSON.parse(read(`cfb/data/fantasy/pool_${B.season}_w100.json`));
const seeds = {};
for (const g of pool.games) for (const t of [g.home, g.away]) if (t && t.abbr && t.rank) seeds[t.abbr] = t.rank;
ok('twelve teams, each seeded as the Playoff board ranks it',
  Object.keys(B.teams).length === 12 && Object.entries(B.teams).every(([a, t]) => seeds[a] === t.seed));
ok('the lock is 7pm ET, an hour before the first kickoff (the owner, 2026-12-09)',
  Date.parse(pool.locks_at) - Date.parse(B.locks_at) === 3600000, `${B.locks_at} / ${pool.locks_at}`);
const leaves = B.slots.flatMap((s) => [s.a, s.b]).filter((x) => !B.slots.some((s) => s.slot === x));
ok('every team enters the bracket exactly once', leaves.length === 12 && new Set(leaves).size === 12
  && leaves.every((a) => B.teams[a]));

const page = read('cfb/bracket/index.html');
ok('the page loads auth.js at the version that has rpc', /\/cfb\/auth\.js\?v=11/.test(page)
  && /API_VERSION: 4/.test(read('cfb/auth.js')));
ok('the page is in the sitemap', read('sitemap.xml').includes('https://runthe.gg/cfb/bracket/'));

if (QUICK) {
  console.log(fails ? `\n${fails} FAILED, ${passes} ok` : `\nall ${passes} ok`);
  process.exit(fails ? 1 : 0);
}

/* ---------------- the browser ---------------- */
let pw;
try { pw = (await import(PW)).default; } catch (e) {
  console.log('\nPlaywright is not available here, so the browser checks cannot run.');
  console.log(fails ? `\n${fails} FAILED, ${passes} ok` : `\nall ${passes} ok`);
  process.exit(fails ? 1 : 0);
}

const STUB = `(function () {
  var cfg = window.__RTG_STUB || {};
  var session = cfg.member ? { user: { id: 'test-account', is_anonymous: !!cfg.guest }, access_token: 'test' } : null;
  function builder() {
    var b = {
      select: function () { return b; }, eq: function () { return b; }, order: function () { return b; },
      limit: function () { return b; }, in: function () { return b; }, gt: function () { return b; },
      is: function () { return b; }, or: function () { return b; },
      maybeSingle: function () { return Promise.resolve({ data: cfg.member ? { username: 'tester' } : null, error: null }); },
      then: function (res, rej) { return Promise.resolve({ data: [], error: null }).then(res, rej); },
    };
    return b;
  }
  window.supabase = { createClient: function () { return {
    auth: {
      onAuthStateChange: function (cb) { setTimeout(function () { cb('INITIAL_SESSION', session); }, 0);
        return { data: { subscription: { unsubscribe: function () {} } } }; },
      getSession: function () { return Promise.resolve({ data: { session: session }, error: null }); },
    },
    from: function () { return builder(); },
    rpc: function (name, args) {
      (window.__rpcs = window.__rpcs || []).push({ name: name, args: args });
      var a = (cfg.rpc || {})[name];
      if (a === undefined) return Promise.resolve({ data: null, error: null });
      if (a && a.error) return Promise.resolve({ data: null, error: { message: a.error } });
      return Promise.resolve({ data: a, error: null });
    },
  }; } };
})();`;

const browser = await pw.chromium.launch({ executablePath: CHROME });

async function load(world, url = '/cfb/bracket/') {
  const pg = await browser.newPage({ viewport: world.viewport || { width: 390, height: 844 } });
  const boom = [];
  pg.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
  await pg.addInitScript((w) => {
    window.__RTG_STUB = w;
    if (w.draft) localStorage.setItem('cfb_bracket_draft_' + w.season, JSON.stringify(w.draft));
  }, world);
  const file = { ...B, locks_at: new Date(Date.now() + world.lockIn).toISOString() };
  if (world.titleIn != null) file.games = { ...B.games, [B.title_game]: { ...B.games[B.title_game],
    kick: new Date(Date.now() + world.titleIn).toISOString() } };
  await pg.route('**/*', async (r) => {
    const u0 = r.request().url();
    if (u0 === SUPA_CDN) return r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB });
    const u = new URL(u0);
    if (u.hostname !== 'local.test') return r.abort();
    let rel = decodeURIComponent(u.pathname);
    if (rel === `/cfb/data/bracket/bracket_${B.season}.json`)
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(file) });
    if (rel.endsWith('/')) rel += 'index.html';
    const f = path.join(ROOT, rel);
    if (!fs.existsSync(f)) return r.abort();
    await r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await pg.goto('http://local.test' + url, { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(world.wait || 1500);
  return { pg, boom };
}
const tap = (pg, slot, team) => pg.click(`button[data-slot="${slot}"][data-team="${team}"]`);
const txt = (pg, id) => pg.evaluate((i) => { const e = document.getElementById(i); return e && !e.hidden ? e.textContent : null; }, id);
const rpcs = (pg) => pg.evaluate(() => window.__rpcs || []);
const shot = async (pg, name) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, name), fullPage: true }); };

/* The favourites all the way: the higher seed wins every game. */
const CHALK = { 'R1-8v9': 'BYU', 'R1-7v10': 'MIA', 'R1-6v11': 'TENN', 'R1-5v12': 'TEX',
  'QF-1': 'UGA', 'QF-2': 'UTAH', 'QF-3': 'ND', 'QF-4': 'TEX', 'SF-1': 'UGA', 'SF-2': 'UTAH', F: 'UGA' };
async function fill(pg, p) { for (const s of B.slots) await tap(pg, s.slot, p[s.slot]); }

console.log('\nOPEN, A GUEST');
{
  const h = await load({ season: B.season, lockIn: 5 * DAY, rpc: { cfb_bracket_entry_count: 17 } });
  const pg = h.pg;
  ok('the eleven games are drawn, the first round tappable', await pg.locator('button[data-slot^="R1-"]').count() === 8);
  ok('a later round waits on its feeder', await pg.locator('button[data-slot="SF-1"]').count() === 0);
  ok('the count of brackets is shown', (await txt(pg, 'st-n')) === '17');
  ok('the lock counts down', /^\dd \d+h$/.test(await txt(pg, 'st-lock')), await txt(pg, 'st-lock'));
  await tap(pg, 'R1-8v9', 'IU'); await tap(pg, 'QF-1', 'IU'); await tap(pg, 'R1-5v12', 'TEX');
  await tap(pg, 'QF-4', 'TEX'); await tap(pg, 'SF-1', 'IU');
  ok('a pick carries into the next round', await pg.locator('button[data-slot="SF-1"][data-team="IU"]').count() === 1);
  await tap(pg, 'R1-8v9', 'BYU');
  const after = await pg.evaluate((s) => JSON.parse(localStorage.getItem('cfb_bracket_draft_' + s)).picks, B.season);
  ok('changing a first round pick clears what rode on the team you dropped',
    after['R1-8v9'] === 'BYU' && !after['QF-1'] && !after['SF-1'] && after['QF-4'] === 'TEX', JSON.stringify(after));
  ok('the picks wait in this browser', after['R1-5v12'] === 'TEX');
  ok('entering needs an account: the button is Sign in', (await txt(pg, 'signin')) === 'Sign in to enter'
    && (await txt(pg, 'go')) === null);
  ok('  and it goes to the college game\'s sign in', await pg.getAttribute('#signin', 'href') === '/cfb/#signin');
  ok('the guest is never asked for an entry', !(await rpcs(pg)).some((x) => x.name === 'cfb_bracket_my_entry'));
  await shot(pg, 'bracket-open-guest.png');
  ok('nothing threw', !h.boom.length, h.boom[0]);
  await pg.close();
}

console.log('\nOPEN, A GUEST SESSION (anonymous)');
{
  const h = await load({ season: B.season, lockIn: 5 * DAY, member: true, guest: true });
  ok('a guest session is asked to make a free account', (await txt(h.pg, 'signin')) === 'Make a free account to enter');
  await h.pg.close();
}

console.log('\nOPEN, A MEMBER');
{
  const h = await load({ season: B.season, lockIn: 5 * DAY, member: true,
    rpc: { cfb_bracket_my_entry: [], cfb_bracket_entry_count: 3, cfb_bracket_submit: '2026-12-09T12:00:00Z',
      cfb_bracket_entrants: [{ entry_no: 1, display_name: 'Early Bird', is_me: false },
        { entry_no: 2, display_name: 'Second Up', is_me: false }, { entry_no: 3, display_name: 'tester', is_me: true }] } });
  const pg = h.pg;
  ok('nothing to enter until all eleven are picked', await pg.isDisabled('#go') && /Pick 11 more games/.test(await txt(pg, 'go')));
  await fill(pg, CHALK);
  ok('the champion is named', (await txt(pg, 'champ-who')) === B.teams.UGA.school);
  ok('then it asks for the title total', /Guess the title game total/.test(await txt(pg, 'go')) && await pg.isDisabled('#go'));
  await pg.fill('#tb', '51');
  ok('then it can be entered', !(await pg.isDisabled('#go')) && /Enter my bracket/.test(await txt(pg, 'go')));
  await pg.click('#go'); await pg.waitForTimeout(500);
  const sub = (await rpcs(pg)).filter((x) => x.name === 'cfb_bracket_submit');
  ok('one submit, with all eleven picks and the guess', sub.length === 1
    && Object.keys(sub[0].args.p_picks).length === 11 && sub[0].args.p_title_total === 51
    && sub[0].args.p_season === B.season, JSON.stringify(sub[0] && sub[0].args));
  ok('it says you\'re in', /You're in/.test(await txt(pg, 'msg-say')));
  ok('the door\'s record is written', await pg.evaluate((s) => !!JSON.parse(localStorage.getItem('cfb_bracket_' + s)).submitted, B.season));
  /* The owner (2026-12-10): Save looked like nothing happened. Entering turns the page into
     the You're in screen: the champion, a way back in, and who else is in, names only. */
  ok('entering turns the page into You\'re in', (await txt(pg, 'entered')) !== null
    && (await txt(pg, 'bk-scroll')) === null && (await txt(pg, 'act')) === null);
  ok('  it names your champion and your title game', (await txt(pg, 'in-champ')) === B.teams.UGA.school
    && (await txt(pg, 'in-final')) === `Title game: ${B.teams.UGA.school} over ${B.teams.UTAH.school}.`
    && (await txt(pg, 'in-total')) === 'Title game total: 51 points.', await txt(pg, 'in-final'));
  ok('  it lists everybody in, names only, yours marked',
    await pg.locator('#in-list .erow').count() === 3 && await pg.locator('#in-list .erow.me').count() === 1
    && /Who's in · 3 brackets/.test(await txt(pg, 'in-lab')), await txt(pg, 'in-lab'));
  ok('  and asks the server for names, never picks', (await rpcs(pg)).some((x) => x.name === 'cfb_bracket_entrants'));
  ok('  and says when the picks show', /Picks stay hidden until \w{3} \d{1,2}(:\d\d)?[ap]m ET\./.test(await txt(pg, 'in-say')), await txt(pg, 'in-say'));
  await shot(pg, 'bracket-open-entered.png');
  await pg.click('#in-edit'); await pg.waitForTimeout(200);
  ok('Change my bracket opens the bracket again', (await txt(pg, 'entered')) === null
    && (await txt(pg, 'bk-scroll')) !== null && await pg.locator('button.pick').count() === 11);
  ok('  and the button becomes Save my changes', /Save my changes/.test(await txt(pg, 'go')));
  await tap(pg, 'F', 'UTAH');
  await pg.click('#keep'); await pg.waitForTimeout(200);
  ok('Keep my saved bracket drops the change and goes back', (await txt(pg, 'entered')) !== null
    && (await txt(pg, 'in-champ')) === B.teams.UGA.school);
  await pg.click('#in-edit'); await tap(pg, 'F', 'UTAH'); await pg.click('#go'); await pg.waitForTimeout(500);
  ok('saving a change comes back to You\'re in with the new champion', (await txt(pg, 'entered')) !== null
    && (await txt(pg, 'in-champ')) === B.teams.UTAH.school && /Saved/.test(await txt(pg, 'msg-say')));
  ok('nothing threw', !h.boom.length, h.boom[0]);
  await pg.close();
}
{
  const h = await load({ season: B.season, lockIn: 5 * DAY, member: true,
    rpc: { cfb_bracket_my_entry: [{ picks: CHALK, title_total: 44, created_at: 'x', updated_at: '2026-12-09T10:00:00Z' }],
      cfb_bracket_submit: { error: 'brackets are locked' } } });
  const pg = h.pg;
  ok('a member who entered opens on You\'re in', (await txt(pg, 'entered')) !== null
    && (await txt(pg, 'in-champ')) === B.teams.UGA.school);
  ok('  a server with no names list still shows the count, never an empty field',
    await pg.locator('#in-list .erow').count() === 0 && /^Who's in/.test(await txt(pg, 'in-lab')));
  ok('  and is told it is in, and when it locks, in Eastern time',
    /Your bracket is in\. Change it as much as you like until \w{3} \d{1,2}(:\d\d)?[ap]m ET\./.test(await txt(pg, 'msg-say')), await txt(pg, 'msg-say'));
  ok('  the rules say the same time', /^\w{3} \d{1,2}(:\d\d)?[ap]m ET$/.test(await txt(pg, 'lock-when')), await txt(pg, 'lock-when'));
  await pg.click('#in-edit'); await pg.waitForTimeout(200);
  ok('  and sees their bracket from the server', await pg.locator('button.pick').count() === 11
    && await pg.inputValue('#tb') === '44');
  await tap(pg, 'F', 'UTAH'); await pg.click('#go'); await pg.waitForTimeout(400);
  ok('a refusal is shown in the server\'s words', (await txt(pg, 'err')) === 'Brackets are locked.');
  await pg.close();
}

console.log('\nLOCKED');
{
  /* BYU and TEX won the first round, IU and BOIS lost; UGA beat BYU in its quarterfinal. */
  const finals = [
    { game_id: '401874295', round: 1, winner: 'IU', loser: 'BYU', total: 50 },
    { game_id: '401874297', round: 1, winner: 'TEX', loser: 'BOIS', total: 40 },
    { game_id: '401874342', round: 2, winner: 'UGA', loser: 'IU', total: 45 },
  ];
  const other = { ...CHALK, 'R1-8v9': 'IU', 'QF-1': 'IU', 'SF-1': 'IU', F: 'IU' };
  const h = await load({ season: B.season, lockIn: -2 * DAY, member: true, rpc: {
    cfb_bracket_finals: finals,
    cfb_bracket_standings: [
      { place: 1, display_name: 'Ace', score: 4, max_possible: 27, correct: 3, champion: 'UGA', title_total: 44, picks: { ...CHALK, 'R1-8v9': 'IU' }, is_me: false },
      { place: 2, display_name: 'tester', score: 3, max_possible: 27, correct: 2, champion: 'UGA', title_total: 44, picks: CHALK, is_me: true },
      { place: 3, display_name: 'Bea', score: 1, max_possible: 5, correct: 1, champion: 'IU', title_total: 60, picks: other, is_me: false },
    ],
    cfb_bracket_my_place: [{ place: 2, entries: 3, score: 3, max_possible: 27, prize_state: null, pass_until: null, won: false }],
    cfb_bracket_winner: [],
  } });
  const pg = h.pg;
  ok('nothing can be tapped', await pg.locator('button[data-slot]').count() === 0);
  ok('the enter buttons are gone', (await txt(pg, 'go')) === null && (await txt(pg, 'signin')) === null);
  ok('a right pick is marked, with its points', await pg.locator('.team.right').count() === 2);
  ok('a busted pick is marked', await pg.locator('.team.dead').count() >= 1);
  ok('my place is shown', /2nd of 3\. 3 points, 27 still possible\./.test(await txt(pg, 'mine')), await txt(pg, 'mine'));
  ok('the standings list everybody', await pg.locator('#rows tr').count() === 3);
  ok('  with mine marked', await pg.locator('#rows tr.me').count() === 1);
  ok('the score tile reads points over max', (await txt(pg, 'st-max')) === '3/27', await txt(pg, 'st-max'));
  ok('the games tile counts the finals', (await txt(pg, 'st-lock')) === '3/11');
  await pg.click('#rows tr[data-i="2"]'); await pg.waitForTimeout(300);
  ok('a row shows that bracket', /Viewing Bea's bracket/.test(await txt(pg, 'viewing')) && (await txt(pg, 'champ-who')) === B.teams.IU.school);
  await shot(pg, 'bracket-locked.png');
  await pg.click('#viewing-off'); await pg.waitForTimeout(200);
  ok('  and back to mine', (await txt(pg, 'champ-who')) === B.teams.UGA.school);
  ok('nothing threw', !h.boom.length, h.boom[0]);
  ok('nobody\'s account id is sent', (await rpcs(pg)).every((x) => !JSON.stringify(x.args || {}).includes('test-account')));
  await pg.close();
}
{
  const h = await load({ season: B.season, lockIn: -40 * DAY, rpc: {
    cfb_bracket_finals: [{ game_id: B.title_game, round: 4, winner: 'UGA', loser: 'UTAH', total: 47 }],
    cfb_bracket_standings: [{ place: 1, display_name: 'Ace', score: 28, max_possible: 28, correct: 11, champion: 'UGA', title_total: 47, picks: CHALK, is_me: false }],
    cfb_bracket_winner: [{ display_name: 'Ace', score: 28, promo_state: 'granted' }],
  } });
  ok('the winner is named once it is paid', /Ace wins with 28 points/.test(await txt(h.pg, 'winner')));
  ok('a signed out reader is never asked for a place', !(await rpcs(h.pg)).some((x) => x.name === 'cfb_bracket_my_place'));
  await h.pg.close();
}

console.log('\nTHE DOOR ON THE COLLEGE FRONT PAGE');
{
  const h = await load({ season: B.season, lockIn: 3 * DAY, wait: 3500 }, '/cfb/');
  const d = await h.pg.evaluate(() => { const e = document.getElementById('b-hp-bracket');
    return e && { href: e.getAttribute('href'), text: e.textContent }; });
  ok('the door is drawn while entries are open', !!d && d.href === '/cfb/bracket/?from=home', JSON.stringify(d));
  ok('  and says when it locks and what it wins', !!d && /Locks in \dd \d+h\. Best bracket wins a year of Pro\./.test(d.text));
  if (SHOTS) await h.pg.screenshot({ path: path.join(SHOTS, 'door-390.png') });
  await h.pg.close();
}
{
  const h = await load({ season: B.season, lockIn: -40 * DAY, titleIn: -3 * DAY, wait: 3500 }, '/cfb/');
  ok('the door is gone two days after the title game', await h.pg.evaluate(() => !document.getElementById('b-hp-bracket')));
  await h.pg.close();
}

await browser.close();
console.log(fails ? `\n${fails} FAILED, ${passes} ok` : `\nall ${passes} ok`);
process.exit(fails ? 1 : 0);
