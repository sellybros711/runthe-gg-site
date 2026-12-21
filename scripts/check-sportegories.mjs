/* Does Sportegories tell the truth about who is playing right now?
 *
 * A player emailed in: the category was "Active NBA Guard" and all three of
 * the names it offered as answers he could have given were retired. Russell
 * Westbrook, Kemba Walker, Lou Williams. The `act` flag came from a curated
 * file where it had been written by hand and was true at the time, and the
 * merge treated it as a one-way union, so a stale yes could never be corrected
 * by a fresher no. 151 players were being called active who are not.
 *
 * That flag is now derived: a current roster spot, or a season in the last two
 * years, and never anyone on a hand-written retired list. The roster alone is
 * not enough, because a roster feed drops the injured (Aaron Judge, Tyreek
 * Hill and Jimmy Butler are all missing from ours), and retiring four stars to
 * fix three would be the worse trade.
 *
 * This holds it there. The failure is invisible in the game: a retired name in
 * an "Active" category renders, scores and reads perfectly plausibly, and the
 * only thing that catches it is somebody who knows the sport.
 *
 * It also checks the other thing that made the same screen wrong: a suggestion
 * list that offered the same player twice, which happened because a player can
 * be held under two position records and the list was built from records
 * rather than from names.
 *
 * Run: node scripts/check-sportegories.mjs      (no network, no browser)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { candidates, groups, pairKey, norm as pkNorm } from './sportegories-people.mjs';

let bad = 0;
const fail = (m) => { console.error('  FAIL ' + m); bad++; };
const ok = (m) => console.log('  ok   ' + m);

const raw = readFileSync('arcade/sportegories-data.js', 'utf8');
const D = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf(';')));

const box = { console, Math, String, Object, Array, JSON, Date, RegExp };
box.self = box; box.window = box; box.globalThis = box;
createContext(box);
runInContext(readFileSync('arcade/sportegories.js', 'utf8'), box);
const S = box.RTG_SPORTEGORIES;
S.setData(D);

// the roster snapshot, which is the authority on "active"
const G = {};
new Function('window', 'self', readFileSync('arcade/rosters.js', 'utf8'))(G, G);
const ROSTERS = (G.RTG_ROSTERS && G.RTG_ROSTERS.players) || [];
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]/g, '');
const ON = new Map();
for (const r of ROSTERS) {
  if (!r || !r.n || !r.s) continue;
  if (!ON.has(r.s)) ON.set(r.s, new Set());
  ON.get(r.s).add(norm(r.n));
}

/* ---- 1. nobody is active who has not been seen in a season ------------- */
/* The rule is: on a current roster, OR a season in the last two years, and
   never anyone on the hand-written retired list. A roster feed alone is not
   enough (it drops the injured: Aaron Judge, Tyreek Hill and Jimmy Butler are
   all absent from it), so this asserts the union, which is what the game
   actually claims when it says "Active". */
console.log('\n1) every player flagged active is on a roster or played recently');
{
  const jg = {};
  new Function('window', 'self', readFileSync('arcade/jerseys.js', 'utf8'))(jg, jg);
  const LAST = new Map();
  for (const st of ((jg.RTG_JERSEYS && jg.RTG_JERSEYS.stints) || [])) {
    if (!st || !st.name || !st.sport) continue;
    const k = st.sport + '|' + norm(st.name);
    const y = +st.y1 || 0;
    if (y > (LAST.get(k) || 0)) LAST.set(k, y);
  }
  const YEAR = new Date().getUTCFullYear();
  let checked = 0;
  const wrong = [];
  for (const rec of D.players) {
    const sport = D.sports[rec[1]];
    if (!ON.has(sport)) continue;
    if (!(rec[7] & 1)) continue;
    checked++;
    const k = norm(rec[0]);
    const onRoster = ON.get(sport).has(k);
    const seen = LAST.get(sport + '|' + k) || 0;
    if (!onRoster && seen < YEAR - 1) wrong.push(sport + ' ' + rec[0] + ' (last ' + (seen || 'never') + ')');
  }
  if (wrong.length) fail(wrong.length + ' active with no roster spot and no recent season: ' +
                         wrong.slice(0, 8).join(', '));
  else ok(checked + ' active players, every one rostered or seen in the last two seasons');
}

/* ---- 2. the hand-written retirements are honoured ---------------------- */
/* The only lever that can retire somebody before a feed catches up, which
   makes it the one that gets used when a player writes in. If it silently
   stopped working, the same email would arrive again. */
console.log('\n2) nobody on the retired list is flagged active');
{
  const src = readFileSync('scripts/build-sportegories.mjs', 'utf8');
  const m = /const RETIRED = new Set\(\[([\s\S]*?)\]/.exec(src);
  const names = m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : [];
  if (!names.length) fail('could not read the retired list');
  else {
    const bad2 = [];
    for (const n of names) {
      for (const rec of D.players) {
        if (norm(rec[0]) === norm(n) && (rec[7] & 1)) bad2.push(rec[0]);
      }
    }
    if (bad2.length) fail('on the retired list but still active: ' + [...new Set(bad2)].join(', '));
    else ok('all ' + names.length + ' honoured: ' + names.join(', '));
  }
}

/* ---- 3. an Active category never offers a retired player ---------------- */
/* The end of the reported bug, asserted the way the player met it: through the
   suggestion list the game prints under a refused answer. */
console.log('\n3) no "Active" category suggests a player it does not call active');
{
  const actives = D.cats.filter((c) => /^Active\b/.test(c.l));
  const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const byName = new Map();
  for (const rec of D.players) {
    const k = D.sports[rec[1]] + '|' + norm(rec[0]);
    byName.set(k, (byName.get(k) || false) || !!(rec[7] & 1));
  }
  // One man held under two names is active under both (section 9): the game
  // joins the pair at load, so Ahmad Gardner is as active as Sauce Gardner.
  for (const [i, j] of D.same || []) {
    const a = D.players[i], b = D.players[j]; if (!a || !b) continue;
    const ka = D.sports[a[1]] + '|' + norm(a[0]), kb = D.sports[b[1]] + '|' + norm(b[0]);
    const on = byName.get(ka) || byName.get(kb);
    byName.set(ka, on); byName.set(kb, on);
  }
  let offers = 0;
  const wrong = [];
  for (const cat of actives) {
    for (const L of LETTERS) {
      for (const n of S.answersFor({ letter: L, cats: [cat] }, 0, 3)) {
        offers++;
        const k = (cat.s || '') + '|' + norm(n);
        if (cat.s && byName.has(k) && byName.get(k) === false) wrong.push(cat.l + ' / ' + L + ': ' + n);
      }
    }
  }
  if (wrong.length) fail(wrong.length + ' retired names offered: ' + wrong.slice(0, 6).join(' | '));
  else ok(offers + ' suggestions across ' + actives.length + ' Active categories, all current');
}

/* ---- 4. a suggestion list never repeats a name -------------------------- */
console.log('\n4) no suggestion list offers the same player twice');
{
  const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const dupes = [];
  for (const cat of D.cats) {
    for (const L of LETTERS) {
      const names = S.answersFor({ letter: L, cats: [cat] }, 0, 6);
      const seen = new Set();
      for (const n of names) {
        const k = n.toLowerCase();
        if (seen.has(k)) { dupes.push(cat.l + ' / ' + L + ': ' + n); break; }
        seen.add(k);
      }
    }
  }
  if (dupes.length) fail(dupes.length + ' lists repeat a name: ' + dupes.slice(0, 6).join(' | '));
  else ok('none, across every category and letter');
}

/* ---- 5. the reported answers, by name ----------------------------------- */
/* The specific case, pinned. These are cheap and they are the ones somebody
   actually hit, which makes them the ones worth naming in a test. */
console.log('\n5) the reported case');
{
  const cat = D.cats.find((c) => c.l === 'Active NBA Guard');
  if (!cat) { fail('the category "Active NBA Guard" no longer exists'); }
  else {
    const check = (letter, name) => S.check({ letter, cats: [cat] }, 0, name, []);
    const YES = [['J', 'Jalen Williams'], ['S', 'Stephen Curry'], ['A', 'Anthony Edwards']];
    const NO  = [['W', 'Russell Westbrook'], ['W', 'Kemba Walker'], ['W', 'Lou Williams'], ['J', 'Michael Jordan']];
    for (const [L, n] of YES) {
      const r = check(L, n);
      if (!r.ok) fail(n + ' should be an Active NBA Guard (got ' + r.reason + ')');
      else ok(n + ' fits');
    }
    for (const [L, n] of NO) {
      const r = check(L, n);
      if (r.ok) fail(n + ' has retired and must not fit "Active NBA Guard"');
      else ok(n + ' does not fit');
    }
  }
}

/* ---- 6b. the three a player wrote in about, 10 September --------------- */
/* One board, three refusals, three different causes. Pinned by name because
 * that is how they were found and how they would come back:
 *
 *   Bruce Matthews, "Offensive Lineman who never left one franchise". He spent
 *   nineteen years with one, and nflverse writes HOU for the Houston Oilers
 *   AND the Houston Texans, so the scrape gave him two franchises. The Texans
 *   were founded in 2002, a year after he retired.
 *
 *   Dee Brown, "NBA player from a Big Ten school". We held one Dee Brown, the
 *   Celtics dunk champion, who went to Jacksonville. The other was Big Ten
 *   Player of the Year at Illinois and was in no source at all.
 *
 *   Bobby Bonilla, "Outfielder who played for 3+ teams". Eight clubs, and more
 *   of his career in the outfield than anywhere else. We hold one position per
 *   player, and his says Third Baseman. A single label cannot deny a career,
 *   so a mismatch now goes to the live check instead of being called wrong.
 */
console.log('\n6b) the three refusals reported on 10 September');
{
  const CASES = [
    ['Offensive Lineman who never left one franchise', 'B', 'Bruce Matthews', 'fits'],
    ['NBA player from a Big Ten school', 'B', 'Dee Brown', 'fits'],
    ['Outfielder who played for 3+ teams', 'B', 'Bobby Bonilla', 'live']
  ];
  for (const [label, letter, name, want] of CASES) {
    const cat = D.cats.find((c) => c.l === label);
    if (!cat) { fail('the category "' + label + '" no longer exists'); continue; }
    const r = S.check({ letter, cats: [cat] }, 0, name, []);
    if (want === 'fits' && !r.ok) {
      fail(name + ' is refused by "' + label + '" again (' + r.reason + ')');
    } else if (want === 'live' && (r.ok || r.live)) {
      ok(name + ': ' + (r.ok ? 'fits' : 'goes to the live check rather than being called wrong'));
    } else if (want === 'live') {
      fail(name + ' is called wrong by "' + label + '" again (' + r.reason + '), when our one position label cannot know');
    } else ok(name + ' fits "' + label + '"');
  }
  /* And the cause of the first one, at the source, so a refreshed scrape that
     reintroduces it fails here rather than on a player's screen. */
  const bm = D.players.find((r) => r[0] === 'Bruce Matthews');
  const teams = bm ? bm[3].map((i) => D.teams[i]) : [];
  if (teams.indexOf('Houston Texans') >= 0) {
    fail('Bruce Matthews is filed under the Houston Texans, who were founded the year after he retired');
  } else ok('no Houston Texans on a career that ended in 2001: ' + teams.join(', '));
}

/* ---- 6. today's position counts, not just the career one ---------------- */
/* Jalen Williams is a Small Forward by career label and the Guard his club
   lists him at this season, and the older label was refusing him his own
   position. Both are true now and either proves a category. */
console.log('\n6) a roster position proves a category too');
{
  const withR = D.players.filter((r) => r[10] != null && r[10] >= 0);
  if (!withR.length) fail('no player carries a roster position: the second label is not being emitted');
  else {
    ok(withR.length + ' players carry both a career and a roster position');
    const jw = D.cats.find((c) => c.l === 'Active NBA Guard');
    const r = S.check({ letter: 'J', cats: [jw] }, 0, 'Jalen Williams', []);
    if (!r.ok) fail('Jalen Williams is still refused his own roster position');
    else ok('Jalen Williams fits on the roster label while his career label says Forward');
  }
}

/* ---- 7. either name takes the letter, and the game says so --------------- */
/* The rule players get wrong most often, and the one they have written in
 * about twice: the letter can be the FIRST name or the LAST. It was stated
 * correctly on the play screen, in the how-to and in the demo caption, and
 * then the refusal a player meets when they get it wrong said only "Needs to
 * start with B", which is the one moment they are actually reading it.
 *
 * So this checks both halves: that a last-name match really does clear the
 * letter gate, and that the message names both names when it does not. */
console.log('\n7) the letter may be the first name or the last');
{
  const cat = D.cats[0];
  const ask = (name) => S.check({ letter: 'B', cats: [cat] }, 0, name, []);
  const first = ask('Barry Bonds');      // B on the first name
  const last = ask('Chris Bosh');        // B on the last name
  const neither = ask('Michael Jordan');
  if (first.reason === 'letter') fail('Barry Bonds is refused on the letter B, matching on the first name');
  else ok('Barry Bonds clears the letter on his first name');
  if (last.reason === 'letter') fail('Chris Bosh is refused on the letter B, matching on the last name');
  else ok('Chris Bosh clears the letter on his last name');
  if (neither.reason !== 'letter') fail('Michael Jordan should be refused on the letter B');
  else if (!/first or last/i.test(neither.msg || '')) {
    fail('the refusal says ' + JSON.stringify(neither.msg) + ', which does not tell them either name will do');
  } else ok('and the refusal says it: ' + JSON.stringify(neither.msg));

  /* The instruction has to agree, and any example has to be a legal answer.
     It used to offer "Bosh", one line under a rule saying a bare "Chris" will
     not count. The numbered rules became one line in Phase 3 (<p class="rule">
     on the board), so that line is what is read. */
  const page = readFileSync('arcade/sportegories/index.html', 'utf8');
  const rule = /<p class="rule">([\s\S]{0,240}?)<\/p>/.exec(page);
  const txt = rule ? rule[1].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ') : '';
  if (!/first or last name|first name or the last/i.test(txt)) fail('the instruction no longer says the letter can be the first name or the last: ' + JSON.stringify(txt));
  else if (/[\u201c"]\s*Bosh\s*[\u201d"]/.test(txt)) fail('the instruction offers a bare surname as an answer, which the rules forbid');
  else ok('the instruction reads: ' + txt.trim());
}

/* ---- 8. the tips name things that are really on the screen -------------- */
/* A tip is the one kind of copy that goes stale without anything failing. It
 * is not a rule, so no code reads it, and the game goes on working perfectly
 * while the advice quietly stops being true.
 *
 * Two of the three tips here were written against what the game looked like
 * from the outside and were wrong. "Bank the easy categories" assumed a player
 * has to work out which ones those are: the page prints the tier on every row.
 * And a draft tip naming the hard rows by POSITION (TIER_PLAN puts them fifth
 * and eighth) would have been true and useless, because the label is right
 * there, and would have become false the day anyone retuned the plan.
 *
 * So the tip names the four labels, and this holds it to them. */
console.log('\n8) the tips describe the game as it is');
{
  const page = readFileSync('arcade/sportegories/index.html', 'utf8');
  const tn = /var TIER_NAME\s*=\s*\[([^\]]*)\]/.exec(page);
  const names = tn ? tn[1].split(',').map((s) => s.trim().replace(/^['"]|['"]$/g, '')) : [];
  if (names.length !== 4) fail('TIER_NAME is no longer four labels, so the tip that lists them cannot be checked');
  else {
    const body = /<h3>Beating the clock<\/h3>\s*<ul>([\s\S]*?)<\/ul>/.exec(page);
    const tips = body ? body[1].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ') : '';
    if (!tips) fail('the "Beating the clock" tips are gone');
    else {
      const missing = names.filter((n) => !new RegExp('\\b' + n + '\\b').test(tips));
      if (missing.length) fail('the tips list the row labels but not ' + missing.join(', ') + ': ' + JSON.stringify(tips.trim()));
      else ok('the tips name all four row labels: ' + names.join(', '));
      /* The same tip promises every row stays open for the full two minutes,
         which is advice to jump around the board. If a row ever locked on
         submit, that sentence would be telling people to lose points.
         Closing them at GRADING is the correct behaviour and not what this
         asks about, so it locates the one line that closes a row and checks
         it sits inside grade(). A blanket search for a disabled input fails on
         that line and on the spent-day play button, which is how the first
         version of this check reported a true tip as false. */
      const gAt = page.indexOf('function grade(){');
      const gEnd = page.indexOf('\n  function ', gAt + 10);
      const rowClose = page.split('\n').reduce((acc, line, n, all) => {
        if (/\.disabled\s*=\s*true/.test(line) && /inputs\[/.test(line)) {
          acc.push(all.slice(0, n).join('\n').length);
        }
        return acc;
      }, []);
      const early = rowClose.filter((at) => gAt < 0 || at < gAt || (gEnd >= 0 && at > gEnd));
      if (!/stay open/i.test(tips)) ok('no tip promises the rows stay open');
      else if (early.length) fail('a tip says all eight rows stay open, and a row is closed outside grade()');
      else ok('and the only thing that closes a row is grade(), at the end');
    }
  }
}

/* ---- 9. one man, two names, one record -------------------------------- */
/* A player typed "Anfernee Hardaway" into "NBA All-Star who played for the
   Orlando Magic" and was told we could not verify it. The data held him twice:
   "Penny Hardaway" with his All-Star years and no college, "Anfernee Hardaway"
   with Memphis and no awards. Each name failed a category the other passed.
   ONE_PERSON in the builder ships such pairs as `same`, and the game joins
   them at load. This asks the GAME, through check(), that both
   names land on one record carrying the facts each half used to hold. */
{
  console.log('\n9. one man, two names, one record');
  const atLetter = (name) => name.trim().split(/\s+/)[0][0];
  const ask = (label, name) => {
    const at = D.cats.findIndex((c) => c.l === label);
    if (at < 0) return null;
    return S.check({ letter: atLetter(name), cats: [{ i: D.cats[at].i }] }, 0, name, {});
  };
  // The report, by the name the player used, on the category it was filed on.
  for (const [label, name] of [
    ['NBA All-Star who played for the Orlando Magic', 'Anfernee Hardaway'],
    ['NBA All-Star who played for the Orlando Magic', 'Penny Hardaway'],
    ['Played college at Memphis', 'Penny Hardaway'],
    ['Played college at Memphis', 'Anfernee Hardaway']
  ]) {
    const r = ask(label, name);
    if (!r) fail('the category "' + label + '" no longer exists');
    else if (!r.ok) fail(name + ' is refused by "' + label + '" (' + r.reason + ')');
    else ok(name + ' fits "' + label + '"');
  }
  /* Every listed pair, through a category built from BOTH records' facts:
     every club, every award and the college. Both names have to pass it and
     land inside the pair, or the join is only half done. */
  const same = D.same || [];
  if (same.length < 100) fail('only ' + same.length + ' pairs shipped; the pairing is not running');
  const PG = groups(D.players.length, same);
  const groupOf = new Map();
  PG.forEach((g, n) => g.forEach((i) => groupOf.set(i, n)));
  let men = 0;
  for (const g of PG) {
    const recs = g.map((i) => D.players[i]);
    if (recs.some((r) => !r)) { fail('a pair points at a record that does not exist: ' + g.join(', ')); continue; }
    /* One college: a man who went to one school written two ways ("NC State",
       "North Carolina State") holds each spelling on its own record, and a
       real category names one of them. */
    const all = [];
    for (const p of recs) {
      for (const t of p[3]) all.push({ k: 'team', v: D.teams[t] });
      for (const a of p[5]) all.push({ k: 'award', v: D.awards[a] });
    }
    const withCol = recs.find((p) => p[4] >= 0);
    if (withCol) all.push({ k: 'col', v: D.cols[withCol[4]] });
    const at = D.cats.length;
    D.cats.push({ i: at, l: 'probe', p: { all } });
    const names = [...new Set(recs.map((r) => r[0]))];
    const res = names.map((n) => S.check({ letter: atLetter(n), cats: [{ i: at }] }, 0, n, {}));
    // and naming him twice is one answer, whichever name came first
    const first = res[0].ok ? { [res[0].player.idx]: 1 } : {};
    const again = S.check({ letter: atLetter(names[names.length - 1]), cats: [{ i: at }] }, 0, names[names.length - 1], first);
    D.cats.pop();
    const miss = res.map((r, k) => (!r.ok || !g.includes(r.player.idx)) ? names[k] + ' (' + (r.reason || 'other record') + ')' : null).filter(Boolean);
    if (miss.length) fail(names.join(' / ') + ': ' + miss.join(', '));
    else if (again.reason !== 'dup') fail(names.join(' then ') + ' scores twice (' + (again.reason || 'ok') + ')');
    else men++;
  }
  if (men) ok(men + ' men held as several records answer to every name with every club, award and college of one man, once');

  /* NOBODY IS LEFT AS TWO RECORDS. The same rule the builder pairs with
     (scripts/sportegories-people.mjs), run over the file that ships. A
     related pair has to be joined, or decided as two men in
     scripts/sportegories-people.json. This used to print a note and pass,
     and the reports kept arriving one player at a time; it fails now, which
     stops the nightly rebuild and keeps yesterday's file on the site until a
     person makes the call. */
  const decs = (bits) => { const o = []; for (let b = 0; b < 16; b++) if (bits & (1 << b)) o.push(D.dec0 + b * 10); return o; };
  const SH = D.players.map((p) => ({ name: p[0], sport: D.sports[p[1]], pos: p[2] >= 0 ? D.pos[p[2]] : null,
    t: p[3].map((t) => D.teams[t]), col: p[4] >= 0 ? D.cols[p[4]] : null, dec: decs(p[6]) }));
  const PEOPLE = JSON.parse(readFileSync('scripts/sportegories-people.json', 'utf8'));
  const SAME = new Set(PEOPLE.same.map(([sp, a, b]) => pairKey(sp, a, b)));
  const APART = new Set(PEOPLE.apart.map(([sp, a, b]) => pairKey(sp, a, b)));
  const joined = (i, j) => groupOf.has(i) && groupOf.get(i) === groupOf.get(j);
  const open = [], split = [], decide = [];
  let autoN = 0, askN = 0;
  for (const [i, j, v] of candidates(SH)) {
    const A = SH[i], B = SH[j], key = pairKey(A.sport, A.name, B.name), label = A.sport + ' ' + A.name + ' / ' + B.name;
    if (APART.has(key)) { if (joined(i, j)) fail(label + ' is listed as two men and joined'); continue; }
    if (v === 'auto') { autoN++; if (!joined(i, j)) split.push(label); }
    else if (v === 'ask') {
      askN++;
      if (!SAME.has(key)) {
        open.push(label);
        const say = (r) => r.name + ': ' + (r.pos || 'no position') + ', ' + (r.col || 'no college') + ', ' + (r.t.join(', ') || 'no clubs') + ', ' + (r.dec.join('s, ') || '?') + 's';
        decide.push({ sport: A.sport, a: A.name, b: B.name, line: '[' + JSON.stringify(A.sport) + ', ' + JSON.stringify(A.name) + ', ' + JSON.stringify(B.name) + ']', evidence: [say(A), say(B)] });
      } else if (!joined(i, j)) split.push(label + ' (listed)');
    }
  }
  if (split.length) fail(split.length + ' records of one man are not joined: ' + split.slice(0, 12).join(' | '));
  else ok(autoN + ' same-name pairs and ' + askN + ' listed pairs are all joined');
  /* AN UNDECIDED PAIR NO LONGER HOLDS THE REBUILD. This used to fail, which kept
     yesterday's corpus on the site until a person decided, and nobody was told:
     two such pairs held it red for two weeks each while stale actives piled up.
     Now the pair simply stays two records (what it was before anybody asked), the
     rest of the corpus ships, and the pair is listed with its evidence for a
     person to decide. DECISIONS_OUT names a file the daily workflow turns into an
     issue; the Rosters Agent asks the owner the exact question. */
  if (open.length) {
    console.log('  DECIDE ' + open.length + ' related names nobody has decided (left as two records until someone adds each to `same` or `apart` in scripts/sportegories-people.json): ' + open.slice(0, 12).join(' | '));
    for (const d of decide) console.log('         ' + d.sport + ' ' + d.a + ' / ' + d.b + ' :: ' + d.evidence.join(' :: '));
  } else ok('no related pair of names is left undecided');
  if (process.env.DECISIONS_OUT) writeFileSync(process.env.DECISIONS_OUT, JSON.stringify(decide, null, 1) + '\n');
  // and the list itself has not gone stale: every `same` pair is still joined
  const byNm = new Map();
  SH.forEach((r, i) => { const k = r.sport + '|' + pkNorm(r.name); (byNm.get(k) || byNm.set(k, []).get(k)).push(i); });
  for (const [sp, a, b] of PEOPLE.same) {
    const A = byNm.get(sp + '|' + pkNorm(a)) || [], B = byNm.get(sp + '|' + pkNorm(b)) || [];
    if (!A.length || !B.length) continue;      // one half has left the file; nothing to join
    if (!A.some((i) => B.some((j) => joined(i, j)))) fail(sp + ' ' + a + ' / ' + b + ' is listed as one man and not joined');
  }
}

/* ---- 10. a stat line is known for everybody, not only the leaders ------ */
console.log('\n10. NBA career totals');
{
  /* "10,000+ NBA points" told a player Dikembe Mutombo (11,729) could not be
     verified, because the only NBA stats were a hand list of 77 career
     leaders. The totals are summed from the hoops season file now. Real
     careers, both sides of each line, none of them on the leaders' list. */
  const cat = (l) => D.cats.find((c) => c.l === l);
  const judge = (l, name) => {
    const c = cat(l); if (!c) return 'no category';
    const r = S.check({ letter: name[0], cats: [{ i: c.i }] }, 0, name, {});
    return r.ok ? 'yes' : (r.reason === 'category' ? 'no' : 'unknown');
  };
  const CASES = [
    ['10,000+ NBA points', 'Dikembe Mutombo', 'yes'],      // 11,729
    ['10,000+ NBA points', 'Kyle Korver', 'yes'],           // 10,212
    ['10,000+ NBA points', 'Luol Deng', 'yes'],             // 13,394
    ['15,000+ NBA points', 'Richard Hamilton', 'yes'],      // 15,708
    ['10,000+ NBA points', 'Ben Wallace', 'no'],            // 6,254
    ['10,000+ NBA points', 'Shane Battier', 'no'],          // 8,408
    ['15,000+ NBA points', 'Walt Frazier', 'yes'],          // 15,581, five seasons before 1973-74
    ['10,000+ NBA points', 'Nate Archibald', 'yes'],        // 16,481, "Tiny" to Basketball-Reference
    ['20,000+ NBA points', 'Bob Pettit', 'yes'],            // 20,880, hand-entered
    ['15,000+ NBA points', 'Carlos Boozer', 'no'],          // the hand list had 12,842; it is 14,000
    ['10,000+ NBA points', 'Carlos Boozer', 'yes'],
    ['10,000+ NBA points', 'AJ Dybantsa', 'no']             // a rookie
  ];
  for (const [l, n, want] of CASES) {
    const got = judge(l, n);
    if (got !== want) fail(n + ' in "' + l + '": ' + got + ', should be ' + want);
  }
  const have = (D.dst || []).length, nba = D.players.filter((p) => D.sports[p[1]] === 'NBA').length;
  if (have < 0.75 * nba) fail('only ' + have + ' of ' + nba + ' NBA players have career totals');
  else ok(have + ' of ' + nba + ' NBA players have career totals, and ' + CASES.length + ' real careers land on the right side of the line');
}

/* ---- 11. a stat category on the board has the stat for everybody ------- */
console.log('\n11. stat categories on the board, flag fullstats');
{
  /* The owner's rule: a category we put up cannot be missing the answer.
     So a year of boards from the day the flag starts, and for every stat
     category on any of them, every recognizable player of that sport has to
     hold the number (curated, summed, or hand-entered). And the boards are
     still whole: taking categories away must not leave a day short. */
  const fb = { console, Math, String, Object, Array, JSON, Date, RegExp };
  fb.self = fb; fb.window = fb; fb.globalThis = fb;
  createContext(fb);
  runInContext(readFileSync('arcade/flags.js', 'utf8'), fb);
  runInContext(readFileSync('arcade/sportegories.js', 'utf8'), fb);
  const F = fb.RTG_SPORTEGORIES; F.setData(JSON.parse(JSON.stringify(D)));
  const PL = F.players();
  const known = (sport, k) => PL.filter((p) => p.sport === sport && (p.f || 0) >= D.fameMin && !(p.st && p.st[k] != null));
  const d0 = Date.UTC(2026, 9, 11);
  const seen = new Set(); let short = 0, days = 0;
  for (let i = 0; i < 365; i++) {
    const d = new Date(d0 + i * 864e5).toISOString().slice(0, 10);
    const b = F.daily(d); days++;
    if (!b || !b.cats || b.cats.length < F.CATS_PER) { short++; continue; }
    for (const c of b.cats) { const def = D.cats[c.i]; if (def && !F.sureCat(def)) seen.add('NOT SURE ' + def.l); else if (def && JSON.stringify(def.p).includes('"stat"')) seen.add(def.l); }
  }
  if (short) fail(short + ' of ' + days + ' boards came out short of ' + F.CATS_PER + ' categories');
  const notSure = [...seen].filter((x) => x.startsWith('NOT SURE'));
  if (notSure.length) fail('stat categories with partial data on the board: ' + notSure.join(', '));
  for (const k of Object.keys(F.STAT_SURE)) {
    const sport = k.startsWith('nba') ? 'NBA' : k.startsWith('mlb') ? 'MLB' : 'NFL';
    const miss = known(sport, k);
    if (miss.length) fail(miss.length + ' recognizable ' + sport + ' players have no ' + k + ': ' + miss.slice(0, 12).map((p) => p.name).join(', '));
    else ok('every recognizable ' + sport + ' player has ' + k);
  }
  if (!short && !notSure.length) ok(days + ' boards whole, and the only stat categories on them are complete: ' + [...seen].join(', '));
}

// Conferences judge by every one a school has played in since 1996, under every
// spelling the data uses (player report 2026-11-30: DeMarco Murray, Oklahoma,
// refused for the Big 12). Which boards a day gets is untouched: see CONF_DEAL.
{
  const inConf = (c, school) => (D.conf[c] || []).includes(school);
  const want = [['Big 12', 'Oklahoma'], ['Big 12', 'Texas'], ['Big 12', 'Nebraska'], ['Big 12', 'Colorado'], ['SEC', 'Oklahoma'],
    ['SEC', 'LSU'], ['SEC', 'Ole Miss'], ['ACC', 'Miami'], ['ACC', 'Maryland'], ['Big Ten', 'USC'], ['Big 12', 'TCU']];
  const miss = want.filter(([c, sc]) => D.cols.includes(sc) && !inConf(c, sc));
  if (miss.length) fail('conference lists miss: ' + miss.map(([c, sc]) => sc + ' in the ' + c).join(', '));
  else ok('a school counts for each conference it has played in since 1996, under every spelling (' + want.length + ' checked)');
  if (inConf('SEC', 'Miami (OH)') || inConf('ACC', 'Miami (OH)')) fail('Miami of Ohio counted as the Hurricanes');
}

if (bad) { console.error('\n' + bad + ' problem' + (bad === 1 ? '' : 's')); process.exit(1); }
console.log('\nsportegories ok');
