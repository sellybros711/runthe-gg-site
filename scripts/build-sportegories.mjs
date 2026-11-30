/* GENERATOR for arcade/sportegories-data.js  (window.RTG_SPORTEGORIES_DATA)
 *
 * Sportegories is a daily sports Scattergories: a letter is rolled, eight
 * constrained categories appear, and every answer must be a real player's FULL
 * NAME whose first or last name starts with that letter.
 *
 * This script builds the single data file the game needs:
 *   1. A merged player index  - the game corpus (entities.js) unioned with the
 *      recognizable former-players set (former.js), hydrated with awards
 *      (awards.js) and career stats (hlstats/rosterstats/stats.js).
 *   2. A declarative category library - categories are DATA, not code, so they
 *      serialize into this file and are evaluated in the browser by
 *      arcade/sportegories.js. Axes (position x franchise x award x stat
 *      threshold x college x era) combine into hundreds of categories.
 *   3. Per-letter viability - for every category, how many RECOGNIZABLE answers
 *      exist for each letter. The daily generator reads this so a puzzle can
 *      never ask something unanswerable.
 *
 * Fame gate: a category counts as viable for a letter only if enough answers
 * are recognizable (f >= FAME_MIN). Obscure players still SCORE if a player
 * names them - they're just not what we promise solvability on.
 *
 * HOW TO RUN:  node scripts/build-sportegories.mjs
 * Reads only files already in the repo, so it runs offline.
 */
import { readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { candidates, groups, classify, pairKey } from './sportegories-people.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const R = (p) => readFileSync(path.join(ROOT, p), 'utf8');

// ---------------------------------------------------------------- load
const G = {};
new Function('window', 'self', 'module', R('arcade/match/entities.js'))(G, G, {});
/* supplement.js was missing from this list, and it is the one file in the set
   that exists purely to add recognizable players an automated source ranks too
   low to promote. Every game that loads data.js has had it for months; this
   generator did not, so 69 of its 74 hand-curated names were absent from
   Sportegories alone. Nate Robinson, Earl Boykins, Kris Humphries, Sebastian
   Telfair: exactly the "oh yeah, that guy" answers this game is for. */
for (const f of ['arcade/former.js', 'arcade/rosters.js', 'arcade/supplement.js', 'arcade/awards.js', 'arcade/hlstats.js', 'arcade/rosterstats.js', 'arcade/stats.js', 'arcade/jerseys.js']) {
  try { new Function('window', 'self', R(f))(G, G); } catch (e) { console.warn('skip ' + f + ': ' + e.message); }
}
const CORPUS = G.GRID_ENTITIES || [];
const FORMER = (G.RTG_FORMER && G.RTG_FORMER.players) || [];
const AWARDS = (G.RTG_AWARDS && G.RTG_AWARDS.players) || {};
const ROSTERS = (G.RTG_ROSTERS && G.RTG_ROSTERS.players) || [];
const SUPPLEMENT = (G.RTG_SUPPLEMENT && G.RTG_SUPPLEMENT.players) || [];

/* Every active pro belongs in here.
 *
 * The corpus and the former-players set are both curated for RECOGNITION:
 * they answer "who would a fan name?" That is the right question for building
 * a solvable puzzle and the wrong one for judging an answer. Sportegories is a
 * deep-cuts game: a player who dredges up the Bengals' third-year back should
 * be rewarded, not told he made the name up. Chase Brown was sitting in
 * rosters.js the whole time; this file just never opened it.
 *
 * These records come in with fame 0, which is exactly right on both counts:
 * they never enter the solvability promise (that gate is f >= FAME_MIN), and
 * they score at the top rarity tier when someone does name them. */
const THIS_YEAR = new Date().getUTCFullYear();
function fromRoster(p) {
  // ESPN gives seasons of experience, not a debut year, so the span is
  // approximate, good enough for "played in the 2020s", not for anything
  // that turns on an exact year.
  const exp = Math.max(0, Math.min(30, +p.exp || 0));
  const decade = [];
  for (let y = Math.floor((THIS_YEAR - exp) / 10) * 10; y <= THIS_YEAR; y += 10) decade.push(y);
  return {
    name: p.n, sport: p.s, pos: p.p || null, t: p.t ? [p.t] : [], col: p.col || null,
    aw: [], decade, act: 1, f: 0,
    // A roster is a snapshot of TODAY. It says nothing about the four other
    // uniforms a ten-year veteran wore, so a one-team record here is not
    // evidence of a one-team career. See tpart below.
    tpart: exp > 2 ? 1 : 0
  };
}

// ------------------------------------------------------------ normalize
// Token-wise so "A.J." -> "aj" and "Abdul-Jabbar" -> "abduljabbar".
const SUFFIX = { jr: 1, sr: 1, ii: 1, iii: 1, iv: 1, v: 1 };
export function normTok(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
}
function tokens(name) {
  return String(name || '').trim().split(/\s+/).map(normTok).filter(Boolean);
}
/* first + last with suffixes and middle names dropped - the identity we match on */
function nameKey(name) {
  let t = tokens(name);
  while (t.length > 2 && SUFFIX[t[t.length - 1]]) t = t.slice(0, -1);
  if (!t.length) return null;
  if (t.length === 1) return { first: t[0], last: t[0] };
  return { first: t[0], last: t[t.length - 1] };
}
const nkFull = (s) => tokens(s).join('');

// ------------------------------------------------------------ merge pool
/* Two men, one record.
 *
 * The merge key is sport plus name, so any two players who share both become a
 * single spliced career. "Marcus Allen" came out of here as a running back who
 * is also a cornerback, with the Chiefs and the Vikings and none of his eleven
 * Raiders years: the Hall of Famer from former.js welded to an active
 * 22-year-old Vikings corner from rosters.js.
 *
 * They are no longer merged on the name alone. A name is a BUCKET of people:
 * an incoming record joins the first person in that bucket it does not
 * contradict, and if it contradicts all of them it becomes a new person under
 * the same name. Both Josh Allens get to exist, which is the only correct
 * answer, because the Bills quarterback and the Jaguars linebacker are not one
 * man and neither is the offensive lineman already in the file. */
/* Position FAMILY, not side of the ball. There are three NFL players called
   Josh Allen: an offensive lineman, the Bills quarterback and the Jaguars
   linebacker. Grouping by offence/defence merged the first two into a lineman
   who is also a quarterback, with the Buccaneers, the 49ers, the Cardinals and
   the Bills. Nobody plays two of these families. */
const POS_FAMILY = {
  Quarterback: 'QB',
  'Running Back': 'RB', Fullback: 'RB',
  'Wide Receiver': 'WR', 'Tight End': 'TE',
  'Offensive Lineman': 'OL', 'Offensive Tackle': 'OL', Guard: 'OL', Center: 'OL',
  'Defensive Lineman': 'DL', 'Defensive End': 'DL', 'Defensive Tackle': 'DL',
  Linebacker: 'LB', Cornerback: 'DB', Safety: 'DB',
  Kicker: 'K', 'Place Kicker': 'K', Punter: 'PUNT', 'Long Snapper': 'LS',
  /* Baseball and basketball, deliberately coarse. Infielders move to the
     outfield and small forwards guard centres, so those are left unmapped and
     never conflict. A pitcher is not a second baseman, though, which is how
     two Luis Castillos became one man who both hit and pitched. */
  Pitcher: 'PIT', 'Starting Pitcher': 'PIT', 'Relief Pitcher': 'PIT',
  Catcher: 'BAT', 'First Baseman': 'BAT', 'Second Baseman': 'BAT', 'Third Baseman': 'BAT',
  Shortstop: 'BAT', Outfielder: 'BAT', 'Left Fielder': 'BAT', 'Center Fielder': 'BAT',
  'Right Fielder': 'BAT', 'Designated Hitter': 'BAT',
  'Point Guard': 'GRD', 'Shooting Guard': 'GRD'
};

/* A GENERIC POSITION IS NOT A CONTRADICTION OF A SPECIFIC ONE.
 *
 * Half the NBA corpus is recorded as plain "Forward" or "Guard" (542 of 1076),
 * because that is what the source says. Matching pos by string equality meant
 * "NBA Power Forward" accepted only the 85 records that happened to carry the
 * long label, and told everyone who answered Thaddeus Young, a power forward
 * by any reading, that he does not fit the category. The same shape rejects
 * outfielders for "Left Fielder" and defensive linemen for "Defensive End".
 *
 * The relation runs one way HERE and both ways when judging, and the split is
 * the whole point:
 *
 *   building a category, we count only what we can prove. A record that says
 *   "Power Forward" belongs in "NBA Forward". A record that says "Forward"
 *   does NOT get counted toward "NBA Power Forward", or the counts stop
 *   meaning anything: run it both ways here and "MLB Starting Pitcher" and
 *   "MLB Relief Pitcher" both resolve to the same 636 generic pitchers, so
 *   the post-game answer list offers Nolan Ryan as a reliever.
 *
 *   judging an answer, we refuse to deny what we cannot disprove. See evalTri
 *   in arcade/sportegories.js: a generic record is a hole in our file, not
 *   evidence against the player, so it goes to the live check or scores.
 *
 * Sport is part of nearly every one of these predicates, so the NFL's Guard
 * and the NBA's never meet. */
const POS_PARENT = {
  'Power Forward': 'Forward', 'Small Forward': 'Forward',
  'Point Guard': 'Guard', 'Shooting Guard': 'Guard',
  'Left Fielder': 'Outfielder', 'Center Fielder': 'Outfielder', 'Right Fielder': 'Outfielder',
  'Starting Pitcher': 'Pitcher', 'Relief Pitcher': 'Pitcher',
  'Defensive End': 'Defensive Lineman', 'Defensive Tackle': 'Defensive Lineman',
  'Offensive Tackle': 'Offensive Lineman',
  'Place Kicker': 'Kicker'
};
// provable: the record's position is the asked-for one, or sits under it
function posOne(have, want) {
  if (!have) return false;
  return have === want || POS_PARENT[have] === want;
}
// A player can hold two true labels: the career one and the one his club lists
// him at this season. Either proves the category.
function posMatch(have, want, alt) {
  return posOne(have, want) || posOne(alt, want);
}

/* Colleges disagree constantly without meaning anything: Ole Miss against
   Mississippi, LSU against Louisiana State, App State against Appalachian
   State, "Miami; Washington State; Incarnate Word" against "Miami". Treating
   those as different men would shred real careers, so normalise hard and only
   call it a conflict when nothing lines up. What survives is the real signal:
   Louisiana-Monroe against Wyoming really is two different Josh Allens. */
const COLLEGE_ALIAS = { 'ole miss': 'mississippi', 'pitt': 'pittsburgh', 'cal': 'california' };
function schools(col) {
  return String(col || '').split(';').map((s) => s
    .toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/,.*$/, '')                        // "Albany State, Ga." -> "Albany State"
    .replace(/\b(university|univ|college|of|the|at)\b/g, ' ')
    .replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean).map((s) => COLLEGE_ALIAS[s] || s);
}
const initials = (s) => s.split(' ').map((w) => w[0]).join('');
function sameSchool(a, b) {
  if (a === b) return true;
  if (a.startsWith(b) || b.startsWith(a)) return true;          // App State / Appalachian State
  const ia = initials(a), ib = initials(b);
  if (ia === b || ib === a) return true;                        // NC State style
  if ('u' + ia === b || 'u' + ib === a) return true;            // USC / Southern California
  if (ia + 'u' === b || ib + 'u' === a) return true;            // LSU / Louisiana State
  return false;
}
function collegeConflict(a, b) {
  const A = schools(a), B = schools(b);
  if (!A.length || !B.length) return false;
  for (const x of A) for (const y of B) if (sameSchool(x, y)) return false;
  return true;
}

const collisions = [];
/* The strongest signal of all, and it needs no guessing: two rows from the SAME
   source with the same name and sport are two people, because that source
   already told them apart. former.js carries two Alex Gonzalezes, both
   shortstops, both 1990s to 2000s: no position, era or college test can
   separate them, and the file itself already had. rosters.js has nine more,
   including two active Christian Joneses who are both offensive tackles.
   A well-formed source lists a person once, so a second row is a second man. */
function differentPerson(cur, e, isRosterRow, src) {
  if (src && cur.src && cur.src[src]) return 'same source, two rows';
  const a = POS_FAMILY[cur.pos], b = POS_FAMILY[e.pos];
  if (a && b && a !== b) return 'position';
  // Careers thirty years apart are not one man having a long career.
  const ca = cur.decade || [], cb = e.decade || [];
  if (ca.length && cb.length) {
    const aMax = Math.max(...ca), aMin = Math.min(...ca);
    const bMax = Math.max(...cb), bMin = Math.min(...cb);
    if (aMax + 30 <= bMin || bMax + 30 <= aMin) return 'era';
  }
  /* A roster row is somebody playing THIS season, and the decade array of an
     active player always reaches the current decade, so nobody whose record
     stops at 2000 or earlier is on it. Jon Runyan senior and junior share a
     name, a position and a sport, and only this tells them apart. */
  if (isRosterRow && ca.length && Math.max(...ca) <= 2000) return 'era';
  if (cur.col && e.col && collegeConflict(cur.col, e.col)) return 'college';
  return null;
}

/* One name can be several people, so a bucket is a LIST. An incoming record
   joins the first person in the bucket it does not contradict, and otherwise
   becomes a new person under the same name. sportegories.js already indexes
   name -> [players] and accepts any of them that satisfies a category, so both
   Josh Allens simply work once they both exist. */
const pool = new Map();                       // sport|normfull -> [record]

/* "Unknown" and "Not Available" are the source saying it has no position, and
   they came through as if they were positions. That built a category labelled
   "MLB Unknown", which rolled into a real daily puzzle asking players to name
   someone whose position is the word Unknown. A placeholder is an empty field:
   normalise it away here, at the one door every source comes through, so both
   the category library and the answer check see a record with no position. */
const NO_POS = { unknown: 1, 'not available': 1, 'n/a': 1, na: 1, none: 1, '-': 1, '--': 1 };
function cleanPos(v) {
  const s = String(v == null ? '' : v).trim();
  return (!s || NO_POS[s.toLowerCase()]) ? null : s;
}

function put(e, fromCorpus, isRoster, src) {
  e.pos = cleanPos(e.pos);
  const k = e.sport + '|' + nkFull(e.name);
  const bucket = pool.get(k);
  let cur = null;
  const forceNew = !!(src && DUP[src] && DUP[src].has(k));
  if (bucket && !forceNew) {
    for (const rec of bucket) { if (!differentPerson(rec, e, isRoster, src)) { cur = rec; break; } }
    if (!cur) {
      collisions.push({ name: e.name, sport: e.sport, why: differentPerson(bucket[0], e, isRoster, src),
        kept: bucket[0].pos, added: e.pos, team: (e.t || [])[0], roster: !!isRoster });
    }
  }
  if (!cur) {
    cur = {
      name: e.name, sport: e.sport, pos: e.pos || null, t: (e.t || []).slice(),
      col: e.col || null, aw: (e.aw || []).slice(), decade: (e.decade || []).slice(),
      act: e.act === 1 ? 1 : 0, hof: e.hof ? 1 : 0, dp: typeof e.dp === 'number' ? e.dp : null,
      rpos: null,
      f: e.f || 0, ids: e.id ? [e.id] : [], corpus: fromCorpus ? 1 : 0,
      tpart: e.tpart ? 1 : 0, src: {}
    };
    if (src) cur.src[src] = 1;
    if (bucket) bucket.push(cur); else pool.set(k, [cur]);
    return;
  }
  // A curated record carries a real career, so it clears the roster snapshot's
  // "we only know today's team" caveat.
  if (!e.tpart) cur.tpart = 0;
  // keep the richer record
  if (!cur.pos && e.pos) cur.pos = e.pos;
  /* THE ROSTER'S POSITION IS TODAY'S, and it is kept beside the curated one
     rather than instead of it. They disagree honestly: a corpus record is a
     career summary ("Small Forward") and a roster row is what the club lists
     him at this season ("Guard"). Jalen Williams is both, and a player who
     typed him into "Active NBA Guard" was told he does not fit, because the
     older label won an argument it should never have been in. Keeping the
     coarse roster label alone would cost the other direction: Curry's roster
     row says Guard, and overwriting "Point Guard" with it would empty every
     Active Point Guard category. So: both, and either one proves it. */
  if (isRoster && e.pos && e.pos !== cur.pos) cur.rpos = e.pos;
  if (!cur.col && e.col) cur.col = e.col;
  /* Union the team lists, do not keep whichever source happened to be longest.
     Three sources name the same franchise differently, so "longest wins" threw
     away real clubs: Steven Jackson came out of here holding the Rams tag from
     one source and losing the other source's, which is half of why the Rams
     category refused him. A club named by any source is a club he played for. */
  for (const t of (e.t || [])) if (t && !cur.t.includes(t)) cur.t.push(t);
  if ((e.decade || []).length > cur.decade.length) cur.decade = (e.decade || []).slice();
  if (e.act === 1) cur.act = 1;
  if (e.hof) cur.hof = 1;
  if (cur.dp == null && typeof e.dp === 'number') cur.dp = e.dp;
  if ((e.f || 0) > cur.f) cur.f = e.f || 0;
  if (e.id && !cur.ids.includes(e.id)) cur.ids.push(e.id);
  if (fromCorpus) cur.corpus = 1;
  if (e.aw) for (const a of e.aw) if (!cur.aw.includes(a)) cur.aw.push(a);
  if (src) { cur.src = cur.src || {}; cur.src[src] = 1; }
}
/* When one source lists a name twice it is telling us there are two people, but
   it is NOT telling us which of them is the career already in the pool. Merging
   the first row and splitting the second gets it exactly half wrong: the older
   Max Muncy absorbed the young Athletics infielder, and the new record that
   split off carried the wrong club. So for any name a source duplicates, every
   row from that source becomes its own person and none of them touch the
   established record. The curated career stays clean and each new man is
   whole. */
function dupKeys(rows, name, sport) {
  const seen = new Set(), dup = new Set();
  for (const r of rows) {
    const k = sport(r) + '|' + nkFull(name(r));
    if (seen.has(k)) dup.add(k); else seen.add(k);
  }
  return dup;
}
const DUP = {
  corpus: dupKeys(CORPUS, (e) => e.name, (e) => e.sport),
  former: dupKeys(FORMER, (e) => e.name, (e) => e.sport),
  supp:   dupKeys(SUPPLEMENT, (e) => e.name, (e) => e.sport),
  roster: dupKeys(ROSTERS, (p) => p.n, (p) => p.s)
};

CORPUS.forEach((e) => put(e, true, false, 'corpus'));
FORMER.forEach((e) => put(e, false, false, 'former'));
// Hand-curated, so it counts as corpus: these names were chosen BY a person for
// being recognizable, which is the whole question the fame gate is asking.
SUPPLEMENT.forEach((e) => put(e, true, false, 'supp'));
ROSTERS.forEach((p) => put(fromRoster(p), false, true, 'roster'));

// awards are keyed "SPORT|normalized name"
for (const [key, val] of Object.entries(AWARDS)) {
  const i = key.indexOf('|'); if (i < 0) continue;
  /* An award belongs to a name, and a name can be several people. Without a
     way to tell which one earned it, give it to every same-named player: the
     alternative is silently handing one man's Pro Bowl to his namesake. */
  const recs = pool.get(key.slice(0, i) + '|' + nkFull(key.slice(i + 1)));
  if (!recs) continue;
  for (const rec of recs) for (const a of val.aw || []) if (!rec.aw.includes(a)) rec.aw.push(a);
}
/* NBA winners Wikipedia's categories do not give us: Rookie of the Year,
   Defensive Player of the Year and Sixth Man (scripts/fetch-nba-awards.mjs).
   Matched on name within the NBA only, like the awards above. */
try {
  const NBAW = JSON.parse(R('scripts/nba-awards.json')).winners || {};
  for (const [name, tags] of Object.entries(NBAW)) {
    const recs = pool.get('NBA|' + nkFull(name));
    if (!recs) continue;
    for (const rec of recs) for (const a of tags) if (!rec.aw.includes(a)) rec.aw.push(a);
  }
} catch (e) { console.warn('skip scripts/nba-awards.json: ' + e.message); }
/* ONE MAN, TWO NAMES.
 *
 * The pool is keyed on the name, so a player the sources spell two ways is two
 * records, and each holds half of him. Penny Hardaway came in from the corpus
 * with four All-Star selections and no college. Anfernee Hardaway came in from
 * former.js with Memphis and no awards. A player who typed the name on his
 * birth certificate into "NBA All-Star who played for the Orlando Magic" was
 * told we could not verify the franchise's best player of the 1990s. The
 * other spelling failed "played college ball at Memphis" the same way.
 *
 * Nothing threw. Each record is a valid record. The only symptom is a right
 * answer refused, and only for whichever name the player happened to use.
 *
 * It was an explicit list of nine pairs, and the reports kept coming, one
 * player at a time, because the list was never the cause. A sweep of the whole
 * file found about 160 men held as two or three records, nearly all of them
 * from three mechanical causes: the rosters write "Deebo Samuel Sr." where
 * every other source writes the bare name, the corpus lists forty stars twice,
 * and an edge rusher is a Linebacker in one source and a Defensive Lineman in
 * another. So a RULE now finds them (scripts/sportegories-people.mjs) and the
 * json beside it holds only the calls a rule cannot make: a nickname, a new
 * surname, and the look-alikes who really are two men. check-sportegories.mjs
 * runs the same rule and fails on a related pair nobody has decided, which
 * stops the nightly rebuild and leaves yesterday's file on the site.
 *
 * THE RECORDS ARE PAIRED HERE AND JOINED IN THE GAME, NOT MERGED HERE. Merging
 * them in this file moved the category picker: one fewer record shifts the
 * per-letter counts, and 25 boards already played came out with different
 * categories, which is somebody's archived day rewritten under them. So both
 * records ship exactly as before and `same` names the pairs. sportegories.js
 * gives each half the union of both when it loads, which changes what an
 * answer proves and never which board a day gets. */
/* The list and the rule live in scripts/sportegories-people.{json,mjs}, and
   the pairing runs after FRANCHISE below, so a club two sources name
   differently (Tris Speaker's Indians and Guardians) still counts as shared. */
const PEOPLE = JSON.parse(R('scripts/sportegories-people.json'));
/* THE HALL OF FAME IS ONE FACT IN TWO PLACES, and the category reads only one.
   "Hall of Famer" tests the award list, but the curated corpus records an
   induction as the hof flag, so Ben Wallace, Wayne Gretzky, Sue Bird and every
   boxer, driver and wrestler in it were refused for a category they are the
   whole point of. Both directions now, so either source proves it.
   NOT_HOF corrects flags that cannot be true: Albert Pujols retired after
   2022 and is not eligible for Cooperstown until 2028. */
const NOT_HOF = new Set(['MLB|' + nkFull('Albert Pujols')]);
for (const rec of [...pool.values()].flat()) {
  if (NOT_HOF.has(rec.sport + '|' + nkFull(rec.name))) { rec.hof = 0; rec.aw = rec.aw.filter((a) => a !== 'Hall of Fame'); continue; }
  if (rec.aw.includes('Hall of Fame')) rec.hof = 1;
  else if (rec.hof) rec.aw.push('Hall of Fame');
}

// career stats are keyed by CORPUS id only
const STATVALS = {};
for (const src of [G.RTG_HLSTATS, G.RTG_ROSTERSTATS, G.RTG_STATS]) {
  const s = (src && src.stats) || src || {};
  for (const k of Object.keys(s)) { STATVALS[k] = STATVALS[k] || {}; Object.assign(STATVALS[k], s[k].vals || {}); }
}
for (const rec of [...pool.values()].flat()) {
  const st = {};
  for (const k of Object.keys(STATVALS)) {
    for (const id of rec.ids) { const v = STATVALS[k][id]; if (v != null) { st[k] = v; break; } }
  }
  if (Object.keys(st).length) rec.st = st;
}

/* NBA CAREER TOTALS FOR EVERYBODY, NOT ONLY THE LEADERBOARD.
 *
 * "10,000+ NBA points" refused Dikembe Mutombo, who scored 11,729, with "we
 * couldn't verify this category". Every NBA counting stat here came from
 * stats.js, a hand list of 77 career leaders, because the Basketball-Reference
 * fetch that should fill rosterstats.js has returned no NBA rows from CI. So
 * the 10,000 point category knew the 20,000 point club and nobody else.
 *
 * The hoops game ships every NBA season since 1973-74 from Basketball-
 * Reference (hoops/data/players.json): per-game numbers and games played, one
 * row a club a season. Summed, they land within a rounding of the real
 * totals: Mutombo 11,706, Karl Malone 36,936, Dirk Nowitzki 31,561.
 *
 * They only ever UNDER-count. Seasons under 20 games or 12 minutes a night are
 * not in that file (Jordan's 18-game 1986 and his 17-game return in 1995), and
 * nothing before 1973-74 is. So a total at or over a line PROVES the category,
 * and a total under it can only deny when the career started after the data
 * does and sits well short of the line. That rule is in sportegories.js.
 *
 * Shipped as `dst`, beside the records and not inside them, for the reason
 * `same` is: the per-letter counts that pick each day's board are built from
 * the records, and a new stat on 1,000 players would move boards already
 * played. The game reads `dst` when it judges an answer. */
let NBA_LAST = 0;                  // the last season in the file, by the year it ends
const NBA_TOT = (() => {
  let rows;
  try { rows = Object.values(JSON.parse(R('hoops/data/players.json'))); } catch (e) { console.warn('skip hoops/data/players.json: ' + e.message); return new Map(); }
  const byId = new Map();
  for (const r of rows) {
    if (!r || !r.i || !r.n) continue;
    const g = +r.g || 0;
    const t = byId.get(r.i) || { id: r.i, name: r.n, first: 9999, last: 0, pts: 0, reb: 0, ast: 0, blk: 0, stl: 0, seasons: new Set(), dr: null, top: 0 };
    t.first = Math.min(t.first, r.s); t.last = Math.max(t.last, r.s);
    t.seasons.add(r.s); if (r.dr) t.dr = r.dr; t.top = Math.max(t.top, +r.pts || 0);
    if (r.s > (t.lastS || 0)) { t.lastS = r.s; t.lastPpg = +r.pts || 0; } else if (r.s === t.lastS) t.lastPpg = Math.max(t.lastPpg, +r.pts || 0);
    for (const k of ['pts', 'reb', 'ast', 'blk', 'stl']) t[k] += (+r[k] || 0) * g;
    byId.set(r.i, t);
  }
  const DATA_FIRST = Math.min(...rows.map((r) => r.s || 9999));
  NBA_LAST = Math.max(...rows.map((r) => r.s || 0));
  const byName = new Map();
  for (const t of byId.values()) {
    t.full = t.first > DATA_FIRST ? 1 : 0;          // the whole career is in the file
    /* How far short the sum can be. A season under 20 games or 12 minutes is
       not in the file, and it shows as a hole: a year missing between his
       first and last, or a first season later than the year after his draft.
       With no hole, what can still be missing is one short spell at a second
       club in a trade year, a few hundred points at most. */
    let holes = 0;
    for (let y = t.first + 1; y < t.last; y++) if (!t.seasons.has(y)) holes++;
    if (t.dr && t.dr >= DATA_FIRST && t.first > t.dr + 1) holes++;
    t.margin = holes ? Math.max(1000, Math.round(holes * 20 * t.top)) : 400;
    for (const k of new Set([nkFull(t.name), nkFull(t.name.replace(/\s+(jr|sr|ii|iii|iv|v)\.?$/i, ''))])) {
      (byName.get(k) || byName.set(k, []).get(k)).push(t);
    }
  }
  return byName;
})();
const NBA_STAT = { pts: 'nba_points', reb: 'nba_rebounds', ast: 'nba_assists', blk: 'nba_blocks', stl: 'nba_steals' };
/* Names Basketball-Reference writes differently from our sources. Two ids
   means we cannot tell which of two namesakes he is, so the larger total is
   used, which can still deny a line both of them fall well short of. */
const HOOPS_ALIAS = {
  'Nate Archibald': ['architi01'], 'Tyrone Bogues': ['boguemu01'], 'John Hotrod Williams': ['williho01'],
  'Eddie A. Johnson': ['johnsed03'], 'Charles J Jones': ['jonesch01', 'jonesch02']
};
/* Careers the season file cannot hold, because all or part of them came
   before 1973-74: Basketball-Reference's NBA-only career points (no ABA, no
   NBL), entered by hand, so they are exact and judged like a curated stat.
   George Mikan is his BAA and NBA total, Dolph Schayes his NBA total; both
   sit on the same side of every line either way. */
const NBA_HISTORIC_POINTS = {
  'Bob Cousy': 16960, 'George Mikan': 10156, 'Bob Pettit': 20880, 'Dolph Schayes': 18438,
  'Hal Greer': 21586, 'Sam Jones': 15411, 'Tom Heinsohn': 12194, 'Bill Sharman': 12665,
  'Walt Frazier': 15581, 'Wes Unseld': 10624, 'Rick Barry': 18395, 'Dave Bing': 18327,
  'Spencer Haywood': 14592, 'Nate Thurmond': 14437, 'Jerry Lucas': 14053, 'Chet Walker': 18831,
  'Nate Archibald': 16481
};
const HOOPS_BY_ID = (() => {
  const m = new Map();
  for (const list of NBA_TOT.values()) for (const t of list) m.set(t.id, t);
  return m;
})();
const NBA_STAT_KEYS = Object.values(NBA_STAT);
function nbaTotals(rec) {
  const hist = NBA_HISTORIC_POINTS[rec.name];
  if (hist != null) return { nba_points: hist, _x: 1 };
  const alias = HOOPS_ALIAS[rec.name];
  if (alias) {
    const ts = alias.map((id) => HOOPS_BY_ID.get(id)).filter(Boolean);
    if (!ts.length) return null;
    const o = {};
    for (const [k, stat] of Object.entries(NBA_STAT)) o[stat] = Math.round(Math.max(...ts.map((t) => t[k])));
    o._f = ts.every((t) => t.full) ? 1 : 0;
    return o;
  }
  const keys = new Set([nkFull(rec.name), nkFull(rec.name.replace(/\s+(jr|sr|ii|iii|iv|v)\.?$/i, ''))]);
  let cands = [];
  for (const k of keys) for (const t of (NBA_TOT.get(k) || [])) if (!cands.includes(t)) cands.push(t);
  /* A rookie: on a roster this season, a career only in the 2020s, and in no
     season of the file under any name (no decade at all is a draft pick
     with no season yet: Darryn Peterson). The file runs through the season just
     played, so he has not played a full NBA season, and every line here is
     in the thousands. */
  if (!cands.length && rec.act && rec.decade.every((d) => d >= 2020)) {
    const o = { _f: 1, _r: 1 };
    for (const stat of NBA_STAT_KEYS) o[stat] = 0;
    return o;
  }
  // two men, one name: keep the one whose seasons fall in this record's decades
  if (cands.length > 1 && rec.decade.length) {
    cands = cands.filter((t) => rec.decade.some((d) => d <= t.last && d + 9 >= t.first - 1));
  }
  if (cands.length !== 1) return null;
  const t = cands[0], o = {};
  for (const [k, stat] of Object.entries(NBA_STAT)) o[stat] = Math.round(t[k]);
  o._f = t.full;
  /* the points he can be short by: the file's holes. A man still playing
     also adds to it all season, which the game works out on the day (_p is
     his scoring rate last season, see NBA_SEASON below). */
  o._m = t.margin;
  if (rec.act && t.last === NBA_LAST) o._p = Math.round(t.lastPpg * 10) / 10;
  /* The hand list is wrong in places the season file is not: Luol Deng at
     15,208 points (13,394), Chris Webber at 9,123 rebounds (8,124), Marcus
     Camby at 2,564 blocks (2,331). Every disagreement checked went the
     season file's way, so where a whole career is in the file and a curated
     number is more than 3% off it, the game judges by the file. */
  if (t.full && rec.st) {
    const off = NBA_STAT_KEYS.filter((k) => rec.st[k] != null && Math.abs(rec.st[k] - o[k]) > 0.03 * rec.st[k]);
    if (off.length) o._o = off;
  }
  return o;
}

if (collisions.length) {
  console.log('shared names split into separate people: ' + collisions.length);
  for (const c of collisions.slice(0, 8)) {
    console.log('  ' + c.sport + ' ' + c.name + '  ' + (c.kept || '?') + ' + ' + (c.added || '?') +
                (c.team ? ' (' + c.team + ')' : '') + '  [' + c.why + ']');
  }
  if (collisions.length > 8) console.log('  ... and ' + (collisions.length - 8) + ' more');
}

const PLAYERS = [...pool.values()].flat().filter((p) => nameKey(p.name));

/* ------------------------------------------------------- who is ACTIVE
 *
 * A player emailed in: category "Active NBA Guard", and all three of the
 * examples it offered were retired. Russell Westbrook, Kemba Walker and Lou
 * Williams, offered to somebody as players they could have named TODAY.
 *
 * The flag came from entities.js, where `act` was written by hand and was true
 * when it was written. Nothing ages worse than that, and the merge made it
 * permanent: `act` was a one-way union, so a stale yes could never be
 * corrected by a fresher no. 151 players were carrying one.
 *
 * WHAT IS NOT THE FIX: letting rosters.js decide alone. It is a snapshot of
 * who is signed today and it is missing people who plainly are: Aaron Judge,
 * Tyreek Hill, Clayton Kershaw and Jimmy Butler are all absent, because an
 * injured or unsettled player drops out of a roster feed. MLB carries 782 rows
 * for thirty clubs, which is not a league. Trusting it in both directions
 * would have retired four stars to fix three, and being refused for a right
 * answer is the complaint that actually makes people leave.
 *
 * SO: three sources, in order of how much they know.
 *   1. A hand list of retirements always wins. It is the only thing that can
 *      know a man has stopped playing before any feed says so, and it is the
 *      lever to pull the next time somebody writes in.
 *   2. On a current roster is active. Definitive when it fires.
 *   3. Otherwise, active if they appeared in THIS season or LAST one. Last
 *      one matters: this runs in September, when the NFL season is days old
 *      and jerseys.js has barely any 2026 stints, so a current-year-only test
 *      retired Tyreek Hill. A year of grace is the difference between a rule
 *      that is wrong for a fortnight every autumn and one that is not. It
 *      still retires the stale names: Kemba Walker last played in 2023.
 * A sport with no roster and no season coverage keeps what its sources said,
 * rather than having every golfer silently retired by files that never mention
 * one. */
const RETIRED = new Set([
  // Reported by a player, 2 September 2026: all three were being offered as
  // answers to "Active NBA Guard". Add a name here the day somebody writes in;
  // it needs no rebuild of anything else.
  'Russell Westbrook', 'Kemba Walker', 'Lou Williams'
].map((n) => nkFull(n)));

const ROSTERED = new Map();          // sport -> Set of merged name keys
for (const r of ROSTERS) {
  if (!r || !r.n || !r.s) continue;
  const k = nkFull(r.n);
  if (!k) continue;
  if (!ROSTERED.has(r.s)) ROSTERED.set(r.s, new Set());
  ROSTERED.get(r.s).add(k);
}

/* Last season anyone appeared in, from the jersey stints, which are built from
   season data rather than from who is signed this morning. */
const LAST_SEASON = new Map();       // sport|key -> year
try {
  const JS = (G.RTG_JERSEYS && G.RTG_JERSEYS.stints) || [];
  for (const st of JS) {
    if (!st || !st.name || !st.sport) continue;
    const k = st.sport + '|' + nkFull(st.name);
    const y = +st.y1 || 0;
    if (y > (LAST_SEASON.get(k) || 0)) LAST_SEASON.set(k, y);
  }
} catch (e) {}

let actOn = 0, actOff = 0, keptBySeason = 0;
for (const p of PLAYERS) {
  const set = ROSTERED.get(p.sport);
  const key = nkFull(p.name);
  if (RETIRED.has(key)) { if (p.act) actOff++; p.act = 0; continue; }
  const seen = LAST_SEASON.get(p.sport + '|' + key) || 0;
  if (!set && !seen) continue;                 // no coverage for this sport: leave it alone
  const onRoster = !!(set && set.has(key));
  const playedThisYear = seen >= THIS_YEAR - 1;
  const on = (onRoster || playedThisYear) ? 1 : 0;
  if (on && !p.act) actOn++;
  if (!on && p.act) actOff++;
  if (on && !onRoster) keptBySeason++;
  p.act = on;
}
console.log('active: rosters + last season decide. ' + actOn + ' marked active, ' +
            actOff + ' retired that a source still called active, ' +
            keptBySeason + ' kept by their last season that no roster lists.');

/* ------------------------------------------------------- one franchise, one name
 *
 * A player emailed in: letter J, category "Played for the St. Louis Rams",
 * answer "Steven Jackson", told it did not fit. He rushed for 10,135 yards
 * there.
 *
 * The corpus carried the Rams as TWO teams. 197 players were filed under "Los
 * Angeles Rams" and 201 under "St. Louis Rams", and the split was not by era:
 * Kurt Warner, Marshall Faulk, Isaac Bruce, Torry Holt and Jackson, the entire
 * Greatest Show on Turf and none of whom ever played a down for the Rams in
 * Los Angeles, were all filed under Los Angeles. The two labels were never two
 * eras, they were two upstream sources disagreeing, so every category built on
 * either one rejected roughly half of the franchise's actual players. The same
 * hole sat under the Raiders, Chargers, Athletics, Angels, Braves, Dodgers,
 * Nets, Grizzlies, Sonics and a dozen more.
 *
 * Since the data cannot tell the eras apart, the categories must stop claiming
 * to. Relocations collapse to the bare nickname, which is true of every player
 * in the merged set: "Played for the Rams" is right for Eric Dickerson and for
 * Cooper Kupp. Where the nickname changed too, the current full name is the
 * canonical one, because a franchise that renamed is still the same franchise.
 *
 * Deliberately an explicit list and not a heuristic. Same-nickname pairs that
 * are NOT one franchise sit right next to these in the data and must never be
 * merged: the NFL Arizona Cardinals and the MLB St. Louis Cardinals, the NFL
 * Cleveland Browns and the MLB St. Louis Browns, the MLB Colorado Rockies and
 * the NHL club of the same name, and a long row of Negro League Giants, Stars
 * and Sox. */
const FRANCHISE = {
  // NFL: moved, kept the nickname
  'St. Louis Rams': 'Rams', 'Los Angeles Rams': 'Rams',
  'San Diego Chargers': 'Chargers', 'Los Angeles Chargers': 'Chargers',
  'Oakland Raiders': 'Raiders', 'Las Vegas Raiders': 'Raiders', 'Los Angeles Raiders': 'Raiders',
  // NFL: moved and renamed
  'Houston Oilers': 'Tennessee Titans', 'Tennessee Oilers': 'Tennessee Titans',
  'Baltimore Colts': 'Indianapolis Colts',
  // NBA: moved, kept the nickname
  'New Jersey Nets': 'Nets', 'Brooklyn Nets': 'Nets',
  'Vancouver Grizzlies': 'Grizzlies', 'Memphis Grizzlies': 'Grizzlies',
  'San Diego Clippers': 'Clippers', 'Los Angeles Clippers': 'Clippers', 'LA Clippers': 'Clippers',
  // NBA: moved and/or renamed
  'Seattle SuperSonics': 'Oklahoma City Thunder',
  'Washington Bullets': 'Washington Wizards',
  'Charlotte Bobcats': 'Charlotte Hornets',
  'New Orleans Hornets': 'New Orleans Pelicans',
  'Kansas City Kings': 'Sacramento Kings',
  'New Orleans Jazz': 'Utah Jazz',
  // MLB: moved, kept the nickname
  'Boston Braves': 'Braves', 'Milwaukee Braves': 'Braves', 'Atlanta Braves': 'Braves',
  'Brooklyn Dodgers': 'Dodgers', 'Los Angeles Dodgers': 'Dodgers',
  'Philadelphia Athletics': 'Athletics', 'Kansas City Athletics': 'Athletics', 'Oakland Athletics': 'Athletics',
  'California Angels': 'Angels', 'Anaheim Angels': 'Angels', 'Los Angeles Angels': 'Angels',
  'Florida Marlins': 'Marlins', 'Miami Marlins': 'Marlins',
  // MLB: renamed in place
  'Tampa Bay Devil Rays': 'Tampa Bay Rays',
  'Cleveland Indians': 'Cleveland Guardians',
  // MLB: moved and renamed
  'Montreal Expos': 'Washington Nationals',
  'Seattle Pilots': 'Milwaukee Brewers',
  'St. Louis Browns': 'Baltimore Orioles'
};
// One upstream row arrived as "NO/Oklahoma City\r\n Hornets". Collapse the
// whitespace before anything keys off the string.
const tidy = (t) => String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
const franchise = (t) => { const s = tidy(t); return FRANCHISE[s] || s; };
for (const p of PLAYERS) {
  const seen = new Set();
  p.t = p.t.map(franchise).filter((t) => t && !seen.has(t) && seen.add(t));
}

/* ------------------------------------------- one man, every record joined
 *
 * Every pair the rule calls 'auto' (the same written name, a suffix or a
 * middle name aside, sharing a club in a shared decade, nothing contradicting)
 * plus every pair the json lists as `same`, gathered into groups: a man can be
 * three records. Nothing is merged, for the reason ONE MAN, TWO NAMES gives above;
 * the game joins each group when it loads. */
const shape = (p) => ({ name: p.name, sport: p.sport, pos: p.pos, t: p.t, col: p.col, dec: p.decade });
const SHAPES = PLAYERS.map(shape);
const APART = new Set(PEOPLE.apart.map(([sp, a, b]) => pairKey(sp, a, b)));
const joins = [];
let autoN = 0;
for (const [i, j, v] of candidates(SHAPES)) {
  if (v !== 'auto') continue;
  if (APART.has(pairKey(PLAYERS[i].sport, PLAYERS[i].name, PLAYERS[j].name))) continue;
  joins.push([i, j]); autoN++;
}
const byName = new Map();
PLAYERS.forEach((p, i) => { const k = p.sport + '|' + nkFull(p.name); (byName.get(k) || byName.set(k, []).get(k)).push(i); });
for (const [sport, name, other] of PEOPLE.same) {
  const A = byName.get(sport + '|' + nkFull(name)) || [], B = byName.get(sport + '|' + nkFull(other)) || [];
  // The same man shares a club with himself. Pick the pair that does, so a
  // namesake in either bucket is never the one joined; when each name is one
  // record and their decades overlap, that is enough for a listed pair.
  let hit = null;
  for (const i of A) for (const j of B) if (!hit && SHAPES[i].t.some((t) => SHAPES[j].t.includes(t))) hit = [i, j];
  if (!hit && A.length === 1 && B.length === 1 && SHAPES[A[0]].dec.some((d) => SHAPES[B[0]].dec.includes(d))) hit = [A[0], B[0]];
  if (!hit) { if (A.length && B.length) console.warn('one person: ' + name + ' and ' + other + ' share no club, left apart'); continue; }
  joins.push(hit);
}
const PERSONS = groups(PLAYERS.length, joins);
console.log('one man, several records: ' + PERSONS.length + ' joined (' + autoN + ' by the rule, ' + (joins.length - autoN) + ' from the list)');

// --------------------------------------------------------- lookup tables
const uniq = (arr) => [...new Set(arr.filter(Boolean))].sort();
const TEAMS = uniq(PLAYERS.flatMap((p) => p.t));
const COLS = uniq(PLAYERS.map((p) => p.col));
const POSN = uniq(PLAYERS.map((p) => p.pos));
const AWDS = uniq(PLAYERS.flatMap((p) => p.aw));
const SPORTS = uniq(PLAYERS.map((p) => p.sport));
const iT = new Map(TEAMS.map((v, i) => [v, i]));
const iC = new Map(COLS.map((v, i) => [v, i]));
const iP = new Map(POSN.map((v, i) => [v, i]));
const iA = new Map(AWDS.map((v, i) => [v, i]));
const iS = new Map(SPORTS.map((v, i) => [v, i]));
const DEC0 = 1900;
const decBits = (ds) => ds.reduce((m, d) => m | (1 << Math.max(0, Math.round((d - DEC0) / 10))), 0);

// conference groupings (college axis)
/* "Played at a Big 12 school" means the conference the school was in when the
   player was there. We do not have college years, so a school counts for every
   one of these four it has been in since 1996 (the Big 12's first season).
   Oklahoma and Texas count as Big 12 and SEC; Nebraska as Big 12 and Big Ten;
   Maryland as ACC and Big Ten. Before this the lists were 2024 membership, and
   a player who named DeMarco Murray (Oklahoma, 2006-10) for the Big 12 was
   told he was wrong (player report, 2026-11-30).
   A school also counts under every spelling the data files use (LSU, Ole Miss,
   TCU, USC, Miami, a "School A; School B" transfer): before this, Shaquille
   O'Neal and Justin Jefferson ("LSU") were not SEC players here.

   TWO MAPS, ON PURPOSE. CONF (below) ships as D.conf and is what JUDGES an
   answer. CONF_DEAL is the old map, and it alone decides which categories a
   letter can serve (n, viab, byLetter), so no day's board changes, past or
   future: a widened conference proves more answers and never moves a board
   somebody already played. The same rule as `same` in sportegories-people. */
const CONF_DEAL = {
  SEC: ['Alabama', 'Georgia', 'Florida', 'Louisiana State', 'Auburn', 'Tennessee', 'Kentucky', 'Texas A&M', 'Mississippi', 'Missouri', 'Arkansas', 'South Carolina', 'Vanderbilt', 'Mississippi State', 'Oklahoma', 'Texas'],
  'Big Ten': ['Ohio State', 'Michigan', 'Penn State', 'Wisconsin', 'Iowa', 'Nebraska', 'Michigan State', 'Minnesota', 'Illinois', 'Indiana', 'Purdue', 'Northwestern', 'Maryland', 'Rutgers', 'Southern California', 'UCLA', 'Oregon', 'Washington'],
  ACC: ['Clemson', 'Florida State', 'Miami (FL)', 'North Carolina', 'Duke', 'Virginia', 'Virginia Tech', 'Georgia Tech', 'Pittsburgh', 'Syracuse', 'Louisville', 'Boston College', 'Wake Forest', 'North Carolina State'],
  'Big 12': ['Baylor', 'Texas Christian', 'Oklahoma State', 'Kansas', 'Kansas State', 'Iowa State', 'West Virginia', 'Texas Tech', 'Cincinnati', 'Houston']
};
const CONF_SINCE_1996 = {
  SEC: ['Alabama', 'Georgia', 'Florida', 'Louisiana State', 'Auburn', 'Tennessee', 'Kentucky', 'Texas A&M', 'Mississippi', 'Missouri', 'Arkansas', 'South Carolina', 'Vanderbilt', 'Mississippi State', 'Oklahoma', 'Texas'],
  'Big Ten': ['Ohio State', 'Michigan', 'Penn State', 'Wisconsin', 'Iowa', 'Nebraska', 'Michigan State', 'Minnesota', 'Illinois', 'Indiana', 'Purdue', 'Northwestern', 'Maryland', 'Rutgers', 'Southern California', 'UCLA', 'Oregon', 'Washington'],
  ACC: ['Clemson', 'Florida State', 'Miami (FL)', 'North Carolina', 'Duke', 'Virginia', 'Virginia Tech', 'Georgia Tech', 'Pittsburgh', 'Syracuse', 'Louisville', 'Boston College', 'Wake Forest', 'North Carolina State', 'Maryland', 'California', 'Stanford', 'Southern Methodist'],
  'Big 12': ['Baylor', 'Colorado', 'Iowa State', 'Kansas', 'Kansas State', 'Missouri', 'Nebraska', 'Oklahoma', 'Oklahoma State', 'Texas', 'Texas A&M', 'Texas Tech', 'Texas Christian', 'West Virginia', 'Brigham Young', 'Cincinnati', 'Houston', 'Central Florida', 'Arizona', 'Arizona State', 'Utah']
};
// Other spellings in the data, to the name above. A bare "Miami" in these
// files is the Hurricanes (Frank Gore, Greg Olsen); Miami of Ohio is always
// written "Miami (OH)" or "Miami, O.".
const CONF_ALIAS = {
  'LSU': 'Louisiana State', 'Ole Miss': 'Mississippi', 'NC State': 'North Carolina State',
  'Miami': 'Miami (FL)', 'Miami (Fla.)': 'Miami (FL)', 'TCU': 'Texas Christian', 'USC': 'Southern California',
  'BYU': 'Brigham Young', 'UCF': 'Central Florida', 'SMU': 'Southern Methodist', 'Pitt': 'Pittsburgh', 'Cal': 'California'
};
const confSchool = (part) => { const t = tidy(part); return CONF_ALIAS[t] || t; };
const CONF = {};
for (const [c, members] of Object.entries(CONF_SINCE_1996)) {
  const set = new Set(members);
  const spellings = Object.keys(CONF_ALIAS).filter((a) => set.has(CONF_ALIAS[a]));
  const inData = COLS.filter((col) => col.split(';').some((part) => set.has(confSchool(part))));
  CONF[c] = uniq([...members, ...spellings, ...inData]);
}

// ------------------------------------------------------- category library
/* A category is DATA. Predicate kinds:
 *   sport, pos, team, award, col, conf, stat(min), decade, act, draft1, teams(min)
 * `all:[...]` intersects them. The runtime evaluates the same shapes. */
const CATS = [];
let cid = 0;
const add = (label, pred, tag) => CATS.push({ i: cid++, l: label, p: pred, g: tag });

// -- position (per sport)
const POS_BY_SPORT = {};
PLAYERS.forEach((p) => { if (p.pos && p.sport) (POS_BY_SPORT[p.sport] = POS_BY_SPORT[p.sport] || new Set()).add(p.pos); });
for (const sp of ['NBA', 'NFL', 'MLB']) {
  for (const ps of [...(POS_BY_SPORT[sp] || [])].sort()) {
    const base = { all: [{ k: 'sport', v: sp }, { k: 'pos', v: ps }] };
    const n = PLAYERS.filter((p) => test(p, base)).length;
    // A bare position is a filter, not a puzzle - "NBA Center" asks nothing.
    // Keep it only as a wide anchor, and hang the interesting variants off it.
    if (n >= 25) add(`${sp} ${ps}`, base, 'pos');
    const hooks = [
      [`Hall of Fame ${ps}`, { all: [...base.all, { k: 'award', v: 'Hall of Fame' }] }],
      [`Active ${sp} ${ps}`, { all: [...base.all, { k: 'act' }] }],
      [`${ps} who played for 3+ teams`, { all: [...base.all, { k: 'teams', min: 3 }] }],
      [`${ps} who never left one franchise`, { all: [...base.all, { k: 'teamsMax', max: 1 }] }],
      [`${ps} whose career spanned 3 decades`, { all: [...base.all, { k: 'decades', min: 3 }] }]
    ];
    hooks.forEach(([l, pr]) => { if (PLAYERS.filter((p) => test(p, pr)).length >= 14) add(l, pr, 'pos'); });
  }
}
// -- franchise (any team with a real body of players)
const teamCount = {};
PLAYERS.forEach((p) => p.t.forEach((t) => { teamCount[t] = (teamCount[t] || 0) + 1; }));
/* Roster sizes differ wildly by sport - an NFL franchise churns through far
 * more players than an NBA one - so a single cutoff silently made this a
 * football-and-baseball game. Gate per sport instead. */
const teamSport = {};
PLAYERS.forEach((p) => p.t.forEach((t) => {
  (teamSport[t] = teamSport[t] || {})[p.sport] = (teamSport[t][p.sport] || 0) + 1;
}));
const sportOfTeam = (t) => Object.entries(teamSport[t] || {}).sort((a, b) => b[1] - a[1])[0]?.[0];
const TEAM_MIN = { NBA: 38, NFL: 75, MLB: 75 };
const BIG_TEAMS = Object.entries(teamCount)
  .filter(([t, n]) => n >= (TEAM_MIN[sportOfTeam(t)] || 999)).map(([t]) => t);
/* Nicknames are ambiguous once you shorten them ("Red Sox"/"White Sox" both end
 * in "Sox", both New York clubs, both LA clubs), so label with the full name. */
BIG_TEAMS.forEach((t) => add(`Played for the ${t}`, { k: 'team', v: t }, 'team'));
/* Franchise x accolade. This is where the pool gets its depth AND its
 * character: "Hall of Famer who played for the Steelers" is a real question a
 * fan enjoys, and it multiplies one flat axis (86 franchises) into hundreds of
 * specific categories. Without these the library leaned on a handful of very
 * broad categories, and the same few showed up every fourth day. */
const TEAM_HOOKS = [
  ['Hall of Fame', (t) => `Hall of Famer who played for the ${t}`],
  ['NBA All-Star', (t) => `NBA All-Star who played for the ${t}`],
  ['MLB All-Star', (t) => `MLB All-Star who played for the ${t}`],
  ['Pro Bowl', (t) => `Pro Bowler who played for the ${t}`]
];
BIG_TEAMS.forEach((t) => {
  TEAM_HOOKS.forEach(([aw, mk]) => {
    const pr = { all: [{ k: 'team', v: t }, { k: 'award', v: aw }] };
    if (PLAYERS.filter((p) => test(p, pr)).length >= 12) add(mk(t), pr, 'team');
  });
  // the journeyman cut: passed through here, and through plenty of others
  const jr = { all: [{ k: 'team', v: t }, { k: 'teams', min: 4 }] };
  if (PLAYERS.filter((p) => test(p, jr)).length >= 14)
    add(`Played for the ${t} and 3 other franchises`, jr, 'team');
  // the loyalist cut: this club and nobody else
  const lo = { all: [{ k: 'team', v: t }, { k: 'teamsMax', max: 1 }] };
  if (PLAYERS.filter((p) => test(p, lo)).length >= 12)
    add(`Spent an entire career with the ${t}`, lo, 'team');
});

// -- two-franchise (only pairs with a real intersection)
const RIVALS = [
  ['New York Yankees', 'Boston Red Sox'], ['Dallas Cowboys', 'San Francisco 49ers'],
  ['New England Patriots', 'Denver Broncos'], ['Los Angeles Dodgers', 'San Francisco Giants'],
  ['Chicago Cubs', 'St. Louis Cardinals'], ['Green Bay Packers', 'Chicago Bears'],
  ['New York Mets', 'Atlanta Braves'], ['Pittsburgh Steelers', 'Philadelphia Eagles'],
  ['Los Angeles Lakers', 'Boston Celtics'], ['Chicago Bulls', 'New York Knicks']
];
RIVALS.forEach(([a, b]) => {
  if (!iT.has(a) || !iT.has(b)) return;
  const n = PLAYERS.filter((p) => p.t.includes(a) && p.t.includes(b)).length;
  if (n >= 12) add(`Played for both the ${a} and the ${b}`,
    { all: [{ k: 'team', v: a }, { k: 'team', v: b }] }, 'two');
});
// -- awards ("Pro Bowl winner" reads wrong; selections aren't won)
const AW_LABEL = {
  'Hall of Fame': 'Hall of Famer', 'Pro Bowl': 'Pro Bowler',
  'NBA All-Star': 'NBA All-Star', 'MLB All-Star': 'MLB All-Star'
};
/* An award name two leagues share ("Defensive Player of the Year", "Rookie of
   the Year") says which leagues it checks, and a generic name only one league
   holds carries that league. "Defensive Player of the Year winner" used to
   check the NFL alone and refused Ben Wallace. */
const NAMES_LEAGUE = /NBA|NFL|MLB|Super Bowl|World Series|Cy Young|Gold Glove|Silver Slugger|Pro Bowl|All-Star|Hall of Fame/;
const orList = (l) => l.length > 1 ? l.slice(0, -1).join(', ') + ' or ' + l[l.length - 1] : l.join('');
AWDS.forEach((a) => {
  const holders = PLAYERS.filter((p) => p.aw.includes(a));
  if (holders.length < 30) return;
  const leagues = ['NBA', 'NFL', 'MLB', 'NHL', 'WNBA'].filter((x) => holders.some((p) => p.sport === x));
  let label = AW_LABEL[a] || `${a} winner`;
  if (!NAMES_LEAGUE.test(a)) label = leagues.length === 1 ? `${leagues[0]} ${a}` : `${a} (${orList(leagues)})`;
  else if (a === 'Finals MVP') label = 'NBA Finals MVP';
  add(label, { k: 'award', v: a }, 'award');
});
/* A label that says "any sport" promises every league in the game, and the
   award data only covers some of them: there is no Hart Trophy or WNBA MVP on
   file, so Connor McDavid and A'ja Wilson were refused for "MVP winner (any
   sport)". The label now names the leagues the data can actually check. */
const leaguesWith = (re) => {
  const order = ['NBA', 'NFL', 'MLB', 'NHL', 'WNBA'];
  const have = new Set(PLAYERS.filter((p) => p.aw.some((a) => a.includes(re))).map((p) => p.sport));
  const l = order.filter((x) => have.has(x));
  return l.length > 1 ? l.slice(0, -1).join(', ') + ' or ' + l[l.length - 1] : l.join('');
};
add(`MVP winner (${leaguesWith('MVP')})`, { k: 'awardRe', v: 'MVP' }, 'award');
add(`Rookie of the Year (${leaguesWith('Rookie of the Year')})`, { k: 'awardRe', v: 'Rookie of the Year' }, 'award');
// -- college
const AN = (s) => (/^(SEC|ACC|A|E|I|O|U)/.test(s) ? 'an' : 'a');
Object.keys(CONF).forEach((c) => add(`Played at ${AN(c)} ${c} school`, { k: 'conf', v: c }, 'col'));
const colCount = {};
PLAYERS.forEach((p) => { if (p.col) colCount[p.col] = (colCount[p.col] || 0) + 1; });
Object.entries(colCount).filter(([, n]) => n >= 18).forEach(([c]) => add(`Played college at ${c}`, { k: 'col', v: c }, 'col'));
// -- stat thresholds
const STAT_STEPS = [
  ['mlb_hr', 'career home runs', [200, 300, 400, 500]], ['mlb_hits', 'career hits', [1500, 2000, 2500, 3000]],
  ['mlb_rbi', 'career RBIs', [800, 1000, 1500]], ['mlb_sb', 'career stolen bases', [200, 300, 400]],
  ['mlb_strikeouts', 'pitcher strikeouts', [1500, 2000, 3000]], ['mlb_wins', 'pitcher wins', [100, 150, 200]],
  ['nfl_rushyds', 'rushing yards', [5000, 8000, 10000]], ['nfl_passyds', 'passing yards', [20000, 30000, 40000]],
  ['nfl_passtd', 'passing TDs', [150, 200, 300]], ['nfl_recyds', 'receiving yards', [6000, 8000, 10000]],
  ['nfl_receptions', 'career receptions', [400, 500, 700]], ['nfl_sacks', 'career sacks', [50, 75, 100]],
  ['nfl_tackles', 'career tackles', [500, 800]], ['nba_points', 'NBA points', [10000, 15000, 20000]]
];
STAT_STEPS.forEach(([key, label, steps]) => steps.forEach((min) => {
  const n = PLAYERS.filter((p) => p.st && p.st[key] >= min).length;
  if (n >= 12) add(`${min.toLocaleString()}+ ${label}`, { k: 'stat', v: key, min }, 'stat');
}));
// -- era & status
/* Bare decades are gone. "Played in the 2010s" matched thousands of players
 * and filled 10% of every card's slots with the least interesting question the
 * game can ask. What survives is the SHAPE of a career: spanning two named
 * decades, or lasting three, or never leaving one town. */
/* Adjacent pairs are a long career; the non-adjacent ones are a REALLY long
 * career, and a better question for it. */
[[1980, 1990], [1990, 2000], [2000, 2010], [2010, 2020],
 [1980, 2000], [1990, 2010], [2000, 2020]].forEach(([a, b]) =>
  add(`Played in both the ${a}s and the ${b}s`,
      { all: [{ k: 'decade', v: a }, { k: 'decade', v: b }] }, 'era'));
add('Career spanned 3 different decades', { k: 'decades', min: 3 }, 'era');
add('Career spanned 4 different decades', { k: 'decades', min: 4 }, 'era');
add('Never played for another franchise', { k: 'teamsMax', max: 1 }, 'journey');
add('Played for exactly two franchises', { k: 'teamsExact', n: 2 }, 'journey');
add('Played for 6+ franchises', { k: 'teams', min: 6 }, 'journey');
add('Active player today', { k: 'act' }, 'era');
add('#1 overall draft pick', { k: 'draft1' }, 'draft');
add('Played for 3+ franchises', { k: 'teams', min: 3 }, 'journey');
add('Played for 4+ franchises', { k: 'teams', min: 4 }, 'journey');
// -- stacked combos (the ones that make people think)
const COMBO = [
  ['Hall of Famer who played for the Yankees', { all: [{ k: 'award', v: 'Hall of Fame' }, { k: 'team', v: 'New York Yankees' }] }],
  ['MVP who played for the Lakers', { all: [{ k: 'awardRe', v: 'MVP' }, { k: 'team', v: 'Los Angeles Lakers' }] }],
  ['Active quarterback', { all: [{ k: 'pos', v: 'Quarterback' }, { k: 'act' }] }],
  ['Hall of Fame pitcher', { all: [{ k: 'pos', v: 'Pitcher' }, { k: 'award', v: 'Hall of Fame' }] }],
  ['Pro Bowler who played for the Cowboys', { all: [{ k: 'award', v: 'Pro Bowl' }, { k: 'team', v: 'Dallas Cowboys' }] }],
  ['NBA All-Star from an SEC school', { all: [{ k: 'award', v: 'NBA All-Star' }, { k: 'conf', v: 'SEC' }] }],
  ['Gold Glove winner who played in the 1990s', { all: [{ k: 'award', v: 'Gold Glove' }, { k: 'decade', v: 1990 }] }],
  ['Active player who has played for 3+ teams', { all: [{ k: 'act' }, { k: 'teams', min: 3 }] }],
  ['Quarterback who played for 3+ franchises', { all: [{ k: 'pos', v: 'Quarterback' }, { k: 'teams', min: 3 }] }],
  ['Hall of Famer from a Big Ten school', { all: [{ k: 'award', v: 'Hall of Fame' }, { k: 'conf', v: 'Big Ten' }] }]
];
COMBO.forEach(([l, p]) => add(l, p, 'combo'));

/* ---- basketball expansion ----
 * The generic axes under-serve the NBA: fewer franchises clear any roster
 * threshold, its counting stats are still thin (the CI job that fills them
 * keeps coming back empty), and college categories skew football because
 * football rosters are enormous. So build NBA-scoped categories explicitly. */
const NBA = { k: 'sport', v: 'NBA' };
const nbaAdd = (label, pred, tag) => {
  const n = PLAYERS.filter((p) => test(p, pred)).length;
  if (n >= 18) add(label, pred, tag);
};
[[1980, 1990], [1990, 2000], [2000, 2010], [2010, 2020],
 [1980, 2000], [1990, 2010], [2000, 2020]].forEach(([a, b]) =>
  nbaAdd(`NBA player who played in both the ${a}s and the ${b}s`,
         { all: [NBA, { k: 'decade', v: a }, { k: 'decade', v: b }] }, 'era'));
nbaAdd('NBA career spanning 3 decades', { all: [NBA, { k: 'decades', min: 3 }] }, 'era');
nbaAdd('NBA player who never left one franchise', { all: [NBA, { k: 'teamsMax', max: 1 }] }, 'journey');
// 'NBA All-Star' already exists as a plain award category; adding an
// NBA-scoped clone put two identical-reading labels in the same pool.
nbaAdd('NBA Hall of Famer', { all: [NBA, { k: 'award', v: 'Hall of Fame' }] }, 'award');
nbaAdd('NBA MVP or Finals MVP', { all: [NBA, { k: 'awardRe', v: 'MVP' }] }, 'award');
nbaAdd('NBA Rookie of the Year', { all: [NBA, { k: 'awardRe', v: 'Rookie of the Year' }] }, 'award');
['Duke', 'Kentucky', 'North Carolina', 'UCLA', 'Kansas', 'Michigan State', 'Arizona', 'Connecticut', 'Indiana', 'Louisville', 'Syracuse', 'Michigan']
  .forEach((c) => nbaAdd(`NBA player out of ${c}`, { all: [NBA, { k: 'col', v: c }] }, 'col'));
Object.keys(CONF).forEach((c) => nbaAdd(`NBA player from ${AN(c)} ${c} school`, { all: [NBA, { k: 'conf', v: c }] }, 'col'));
nbaAdd('Active NBA player', { all: [NBA, { k: 'act' }] }, 'era');
nbaAdd('NBA player who played for 3+ teams', { all: [NBA, { k: 'teams', min: 3 }] }, 'journey');
nbaAdd('NBA player who played for 4+ teams', { all: [NBA, { k: 'teams', min: 4 }] }, 'journey');
nbaAdd('NBA #1 overall draft pick', { all: [NBA, { k: 'draft1' }] }, 'draft');
[10000, 15000, 20000].forEach((min) =>
  nbaAdd(`${min.toLocaleString()}+ career NBA points`, { k: 'stat', v: 'nba_points', min }, 'stat'));
// marquee NBA franchise pairs
[['Los Angeles Lakers', 'Boston Celtics'], ['Chicago Bulls', 'New York Knicks'], ['Los Angeles Lakers', 'Miami Heat'],
 ['Golden State Warriors', 'Brooklyn Nets'], ['Boston Celtics', 'Philadelphia 76ers']]
  .forEach(([a, b]) => {
    if (!iT.has(a) || !iT.has(b)) return;
    nbaAdd(`Played for both the ${a} and the ${b}`, { all: [{ k: 'team', v: a }, { k: 'team', v: b }] }, 'two');
  });

// ------------------------------------------------------------- evaluate
function test(p, pr) {
  if (pr.all) return pr.all.every((x) => test(p, x));
  switch (pr.k) {
    case 'sport': return p.sport === pr.v;
    case 'pos': return posMatch(p.pos, pr.v, p.rpos);
    case 'team': return p.t.includes(pr.v);
    case 'award': return p.aw.includes(pr.v);
    case 'awardRe': return p.aw.some((a) => a.includes(pr.v));
    case 'col': return p.col === pr.v;
    case 'conf': return !!p.col && (CONF_DEAL[pr.v] || []).includes(p.col);   // the deal's map: see CONF_DEAL
    case 'stat': return !!p.st && p.st[pr.v] != null && p.st[pr.v] >= pr.min;
    case 'decade': return p.decade.includes(pr.v);
    case 'act': return p.act === 1;
    case 'draft1': return p.dp === 1;
    case 'teams': return p.t.length >= pr.min;
    // Never counts a roster snapshot: one team listed today is not a career
    // spent in one town.
    case 'teamsMax': return !p.tpart && p.t.length > 0 && p.t.length <= pr.max;
    // teamsMax is AT MOST n, which is right for the one-franchise categories
    // ("never left" is teamsMax 1) and wrong for any label that says a number
    // out loud. "Played for exactly two franchises" ran on teamsMax 2, so it
    // accepted every one-franchise player and listed Bill Russell and David
    // Robinson as answers you could have given.
    case 'teamsExact': return !p.tpart && p.t.length === pr.n;
    case 'decades': return new Set(p.decade).size >= pr.min;
    default: return false;
  }
}

// ------------------------------------------------- per-letter viability
const FAME_MIN = 3;          // "recognizable" floor for the solvability promise
const MIN_ANSWERS = 3;       // a category needs this many recognizable answers
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const initialsOf = (p) => { const k = nameKey(p.name); return k ? [...new Set([k.first[0], k.last[0]])] : []; };
PLAYERS.forEach((p) => { p._i = initialsOf(p); });

/* Which sport a category really belongs to. Most are implicit rather than
 * declared ("300+ home runs" is MLB; "Played at an SEC school" is nobody's),
 * so derive it from who actually answers: one sport owning 70%+ of the
 * recognizable answers makes it that sport's category, otherwise it's ANY.
 * The daily generator uses this to balance the sport mix. */
function sportOf(hits) {
  const known = hits.filter((p) => (p.f || 0) >= FAME_MIN);
  const base = known.length >= 8 ? known : hits;
  if (!base.length) return 'ANY';
  const n = {};
  base.forEach((p) => { n[p.sport] = (n[p.sport] || 0) + 1; });
  const [top, cnt] = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
  return cnt / base.length >= 0.7 ? top : 'ANY';
}

const viability = {};        // catIndex -> { letter: recognizableCount }
CATS.forEach((c) => {
  const hits = PLAYERS.filter((p) => test(p, c.p));
  c.s = sportOf(hits);
  /* Count TYPEABLE answers, not records. Now that one name can be several
     people, both Josh Allens satisfying a category is still one thing a player
     can write down, and counting it twice would inflate the solvability
     promise the daily generator relies on. Same-named hits collapse to one. */
  const seenKnown = new Set(), seenAll = new Set();
  const by = {};
  hits.forEach((p) => {
    if ((p.f || 0) < FAME_MIN) return;
    const k = p.sport + '|' + nkFull(p.name);
    if (seenKnown.has(k)) return; seenKnown.add(k);
    p._i.forEach((L) => { by[L] = (by[L] || 0) + 1; });
  });
  const all = {};
  hits.forEach((p) => {
    const k = p.sport + '|' + nkFull(p.name);
    if (seenAll.has(k)) return; seenAll.add(k);
    p._i.forEach((L) => { all[L] = (all[L] || 0) + 1; });
  });
  /* Tier is a promise about how hard a category FEELS, so it counts the
     answers a fan could actually produce, not every name in the file. Once the
     active rosters landed, raw counts stopped meaning anything: "NFL Safety"
     gained 200 special-teamers nobody can name and would have been relabelled
     an anchor. Recognizable answers only. */
  const known = hits.filter((p) => (p.f || 0) >= FAME_MIN);
  c.n = seenKnown.size;                        // distinct names, as above
  // Thresholds re-fit to recognizable counts so the anchor/mid/hard/spice mix
  // stays what it was before the rosters landed (~10/21/54/15).
  c.t = known.length >= 203 ? 0 : known.length >= 67 ? 1 : known.length >= 13 ? 2 : 3;  // tier
  viability[c.i] = by;
  c._all = all;
});

// a letter is playable if enough categories can serve it
const byLetter = {};
LETTERS.forEach((L) => {
  const ok = CATS.filter((c) => (viability[c.i][L.toLowerCase()] || 0) >= MIN_ANSWERS);
  byLetter[L] = ok.map((c) => c.i);
});
const PLAYABLE = LETTERS.filter((L) => byLetter[L].length >= 12);

// ------------------------------------------------------------- emit
const compact = PLAYERS.map((p) => {
  const rec = [
    p.name,
    iS.get(p.sport),
    p.pos ? iP.get(p.pos) : -1,
    p.t.map((t) => iT.get(t)),
    p.col ? iC.get(p.col) : -1,
    p.aw.map((a) => iA.get(a)),
    decBits(p.decade),
    (p.act ? 1 : 0) | (p.dp === 1 ? 2 : 0) | (p.tpart ? 4 : 0),
    p.f || 0
  ];
  /* The roster's own position, when it differs from the curated one. Appended
     rather than slotted in, so a record without one is byte-identical to what
     this file has always emitted and the stats object keeps its place. */
  if (p.st || p.rpos != null) rec.push(p.st || null);
  if (p.rpos != null) rec.push(iP.get(p.rpos));
  return rec;
});

const payload = {
  updated: new Date().toISOString().slice(0, 10),
  dec0: DEC0,
  fameMin: FAME_MIN, minAnswers: MIN_ANSWERS,
  sports: SPORTS, teams: TEAMS, cols: COLS, pos: POSN, posParent: POS_PARENT, awards: AWDS, conf: CONF,
  /* Ships so livecheck.js can resolve an OUTSIDE player's teams too. It builds
     its team lookup from `teams`, which no longer contains "St. Louis Rams", so
     without this a register player's Rams years would simply be dropped and the
     category would answer "cannot tell" instead of yes. One map, one file, no
     second copy to drift. */
  alias: FRANCHISE,
  players: compact,
  /* [first, other]: records that are one man (see ONE MAN, TWO NAMES). A group of
     three is two pairs sharing a first record. The game joins each group when
     it loads, so any name proves every fact of all of them. */
  same: PERSONS.flatMap((g) => g.slice(1).map((j) => [g[0], j])),
  /* [record, {stat: total, _f}]: NBA career totals summed from the hoops
     season file, for judging answers only (see NBA CAREER TOTALS above).
     _f is 1 when the whole career is in that file. */
  dst: PLAYERS.map((p, i) => (p.sport === 'NBA' ? [i, nbaTotals(p)] : null)).filter((x) => x && x[1]),
  // the season the NBA totals run through (2026 is 2025-26)
  nbaThrough: NBA_LAST,
  cats: CATS.map((c) => ({ i: c.i, l: c.l, p: c.p, g: c.g, n: c.n, t: c.t, s: c.s })),
  viab: viability,
  letters: PLAYABLE,
  byLetter
};

const banner = '/* GENERATED by scripts/build-sportegories.mjs. Do not edit by hand.\n' +
  ' * Sportegories: merged player index + declarative category library +\n' +
  ' * per-letter solvability. Consumed by arcade/sportegories.js. */\n';
writeFileSync(path.join(ROOT, 'arcade/sportegories-data.js'),
  banner + 'window.RTG_SPORTEGORIES_DATA = ' + JSON.stringify(payload) + ';\n');

// ------------------------------------------------------------- report
const size = Buffer.byteLength(JSON.stringify(payload));
console.log('players           ' + PLAYERS.length + '  (corpus ' + PLAYERS.filter(p => p.corpus).length + ', former ' + PLAYERS.filter(p => !p.corpus).length + ')');
console.log('teams/colleges    ' + TEAMS.length + ' / ' + COLS.length);
console.log('awards/positions  ' + AWDS.length + ' / ' + POSN.length);
console.log('categories        ' + CATS.length);
const tiers = [0, 0, 0, 0]; CATS.forEach((c) => tiers[c.t]++);
console.log('  by tier         anchor ' + tiers[0] + ', mid ' + tiers[1] + ', hard ' + tiers[2] + ', spice ' + tiers[3]);
const gTag = {}; CATS.forEach((c) => gTag[c.g] = (gTag[c.g] || 0) + 1);
console.log('  by axis         ' + Object.entries(gTag).map(([k, v]) => k + ':' + v).join(', '));
const gSp = {}; CATS.forEach((c) => gSp[c.s] = (gSp[c.s] || 0) + 1);
console.log('  by sport        ' + Object.entries(gSp).sort((a,b)=>b[1]-a[1]).map(([k, v]) => k + ':' + v).join(', '));
console.log('playable letters  ' + PLAYABLE.length + '  ' + PLAYABLE.join(''));
console.log('  per letter      ' + LETTERS.filter(L => byLetter[L].length).map((L) => L + ':' + byLetter[L].length).join(' '));
console.log('data file         ' + (size / 1024).toFixed(0) + ' KB  -> arcade/sportegories-data.js');
