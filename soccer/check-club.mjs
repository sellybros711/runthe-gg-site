#!/usr/bin/env node
/* Run The Pitch: the club side (Club Draft, the Club Season and The Club Cup).
 *
 *   node soccer/check-club.mjs            the data rules, then a whole club run in Chromium
 *   node soccer/check-club.mjs --quick    the data rules only, no browser
 *   node soccer/check-club.mjs --names    print every club the side shows, and what it was called
 *
 * The data rules (soccer/club.js over data/players_all.json):
 *   - no shown club name carries a company's brand (the owner's ruling), and nobody is a "Free agent" club
 *   - every spun club and decade holds at least MIN_SPIN different men, each man once
 *   - the cup's sides sit on the World Cup pool's rating scale, with enough in every round's band
 *   - the season: ten clubs, every pair meets once, the table adds up, the title odds by rating
 *   - the club pool (data/club_players.json): its squads replace the World Cup ones, hold men who
 *     never went to a World Cup under the file's ceiling, leave loans out, and do not take the wheel
 * The browser run (outside hosts answered locally, Supabase counted):
 *   - both sides are on the front screen, each with its own Play, and the World Cup side still plays
 *   - a whole club draft, Easy and Full Team: the wheel lands on a club and a decade, no man is
 *     drafted twice, the reveal, then a whole season: three blocks, a signing, a kept XI, the cup
 *   - no screen of a club run says "World Cup" except a player's own World Cups line
 *   - the season board (supabase/191): one post per season (a guest through the real Function, an
 *     account as itself), the rank, and a board that loads only when opened
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { onRequestPost as pitchGuest } from '../functions/api/pitch-guest.js';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const C = require('./club.js');
let clubMedian = null;   // the greedy club draft's median, for the season's title check
const args = process.argv.slice(2);

let fails = 0;
const ok = (cond, msg) => { console.log((cond ? 'ok   ' : 'FAIL ') + msg); if (!cond) fails++; };

// ---------- the data rules ----------
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/players_all.json'), 'utf8'));
const players = raw.map(p => ({ ...p, overall: p.wc_overall ?? p.skill_rating }));
// The club side's squads: the World Cup ones, with the club pool's laid over them (as the page does).
// The pool is one file, or an index with one file per league (C.poolLeagues): read it as the page does.
const poolIndex = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/club_players.json'), 'utf8'));
const poolFile = C.poolFromParts(poolIndex, C.poolLeagues(poolIndex).map(l => JSON.parse(fs.readFileSync(path.join(ROOT, l.file), 'utf8'))));
// The same pool cut into an index and two league files, with every third man in both files and
// his spells shared out between them: what the Rosters Agent's split looks like to the reader.
const splitPool = (() => {
  const ids = Object.keys(poolFile.clubs).sort(), half = new Set(ids.slice(0, Math.ceil(ids.length / 2)));
  const a = [], b = [];
  poolFile.players.forEach((m, i) => {
    const inA = m.spells.some(sp => half.has(sp.club_id)), inB = m.spells.some(sp => !half.has(sp.club_id));
    if (i % 3 === 0 || (inA && inB)) { a.push(m); b.push({ ...m, spells: m.spells.slice().reverse() }); }
    else (inA ? a : b).push(m);
  });
  const index = { ...poolFile, leagues: { 'league-a': { name: 'League A', file: 'data/club_players/league-a.json' }, 'league-b': { name: 'League B', file: 'data/club_players/league-b.json' } } };
  delete index.players;
  return { index, files: { '/data/club_players.json': JSON.stringify(index), '/data/club_players/league-a.json': JSON.stringify({ league: 'league-a', players: a }), '/data/club_players/league-b.json': JSON.stringify({ league: 'league-b', players: b }) }, a, b };
})();
const wcById = {}; players.forEach(p => { wcById[p.player_id] = p; });
const wcUnits = C.build(players);
const poolUnits = C.buildPool(poolFile, wcById, 2026);
const units = C.clubUnits(wcUnits, poolUnits);   // full squads only, once the pool is in (as the page does)
const clubs = [...new Set(units.map(u => u.club))].sort();

if (args.includes('--names')) {
  const from = {};
  raw.forEach(p => { const n = C.clubName(p.club_at_tournament); if (n && n !== p.club_at_tournament) (from[n] = from[n] || new Set()).add(p.club_at_tournament); });
  clubs.forEach(c => console.log(c + (from[c] ? '   (the data: ' + [...from[c]].join(', ') + ')' : '')));
  process.exit(0);
}

ok(units.length >= 400 && clubs.length >= 200, `${units.length} club and decade squads to spin, ${clubs.length} club names`);
{
  // a rights request: one line in HIDE takes a club off the wheel and out of the cup, by id or by shown name
  const byId = units[0], byName = units.find(u => u.id !== byId.id);
  C.HIDE[byId.id] = 1; C.HIDE[byName.club] = 1;
  const after = C.clubUnits(C.build(players), C.buildPool(poolFile, wcById, 2026));
  delete C.HIDE[byId.id]; delete C.HIDE[byName.club];
  ok(after.length > 0 && !after.some(u => u.id === byId.id || u.club === byName.club) && C.opponents(after, []).every(o => o.u ? o.u.id !== byId.id : true), 'a club in HIDE is left off the club side, by id or by name');
}
const branded = clubs.filter(c => C.BRAND_WORDS.test(c));
ok(branded.length === 0, `no shown club name carries a brand${branded.length ? ': ' + branded.join(', ') : ''}`);
ok(!clubs.some(c => C.SKIP[c]), 'no "Free agent" or federation shown as a club');
ok(units.every(u => u.squad.length >= C.MIN_SPIN), `every spun squad holds at least ${C.MIN_SPIN} men`);
ok(units.every(u => new Set(u.squad.map(C.personKey)).size === u.squad.length), 'a man appears once in a squad');
ok(units.every(u => u.squad.every(p => p.club_side && p.overall >= 1 && p.overall <= 99 && (p.club_side.rated === 'rule' ? p.club_side.wcs.length === 0 : p.club_side.wcs.length > 0))), 'every man has a rating, and his World Cups if he went to any');
// The club pool (the Rosters Agent's file): a club is more than its World Cup players.
{
  const listed = Object.entries(poolFile.clubs).reduce((n, [, c]) => n + Object.keys(c.names).length, 0);
  ok(poolUnits.length === listed && poolUnits.length >= 40, `the pool gives a squad for every club and decade it lists (${poolUnits.length})`);
  ok(poolUnits.every(u => units.includes(u)) && units.length === new Set(units.map(u => u.key)).size, 'a pool squad replaces the World Cup squad for the same club and decade');
  const rule = poolUnits.flatMap(u => u.squad.filter(p => p.club_side.rated === 'rule'));
  // a club legend with no World Cup is rated by hand (the pool's rated: 'legend'), held under legend_ceiling
  const legend = new Set(poolFile.players.filter(m => m.rated === 'legend').map(m => m.id));
  ok(rule.length > 100 && rule.every(p => p.overall <= (legend.has(p.player_id) ? poolFile.legend_ceiling : poolFile.rule_ceiling) && p.person && !wcById[p.player_id]), `${rule.length} squad places go to men who never went to a World Cup, none rated above the file's ceiling of ${poolFile.rule_ceiling} (${legend.size} legends rated by hand, none above ${poolFile.legend_ceiling})`);
  const linked = poolUnits.flatMap(u => u.squad.filter(p => p.club_side.rated === 'wc'));
  ok(linked.every(p => wcById[p.player_id] && p.overall === p.wc_overall && p.overall <= Math.max(C.clubRating(wcById[p.player_id], 0), 55)), 'a World Cup man in the pool is his own World Cup row, rated for the club side from it');
  // the owner's yes (2026-12-23): rated from the World Cup nearest the spell, with his career rating, and
  // a World Cup man Wikidata has no spell for is still at the club he went to that World Cup from
  const at = (id, era, name) => { const u = poolUnits.find(x => x.id === id && x.era === era); const p = u && u.squad.find(q => q.name === name); return p ? p.overall : null; };
  ok(at('barcelona', '2010s', 'Lionel Messi') >= 95 && at('real-madrid', '2010s', 'Sergio Ramos') >= 88 && at('manchester-city', '2010s', 'Sergio Agüero') >= 85 && at('bayern-munich', '2010s', 'Manuel Neuer') >= 90,
    'the stars Wikidata misses are at their clubs: Messi, Ramos, Agüero, Neuer');
  const deb = at('rennes', '2010s', 'Ousmane Dembélé'), kane = at('tottenham-hotspur', '2000s', 'Harry Kane');
  ok(deb != null && deb <= 88 && kane != null && kane <= 86, `a teenager is not rated on a World Cup years later (Dembélé at Rennes ${deb}, Kane at Tottenham in the 2000s ${kane})`);
  const wcSide = players.filter(p => p.year === 2026 && p.wc_overall === 99).length;
  ok(wcSide >= 5, `the World Cup side keeps its own ratings (${wcSide} men at 99 in 2026)`);
  ok(poolUnits.every(u => u.squad.length <= C.POOL_SQUAD + 12 && ['GK', 'DEF', 'MID', 'FWD'].every(pos => u.squad.some(p => p.position === pos))), `a pool squad is a club's best ${C.POOL_SQUAD} or so, with every line in it`);
  const loaned = new Set(); poolFile.players.forEach(m => m.spells.forEach(sp => { if (sp.loan) loaned.add(m.id + '|' + sp.club_id); }));
  const onlyLoan = (m, id) => loaned.has(m + '|' + id) && !poolFile.players.find(x => x.id === m).spells.some(sp => sp.club_id === id && !sp.loan);
  ok(!poolUnits.some(u => u.squad.some(p => p.person && onlyLoan(p.player_id, u.id))), 'a man only ever on loan at a club is not in its squad');
  // The wheel belongs to no one league. With one league in the pool it took a quarter of the
  // spins; with five it is most of the wheel, shared between them.
  const wheel = units.reduce((a, u) => a + C.spinWeight(u), 0), byLeague = {};
  poolUnits.forEach(u => { const l = (poolFile.clubs[u.id] || {}).league || '?'; byLeague[l] = (byLeague[l] || 0) + C.spinWeight(u) / wheel; });
  const top = Object.entries(byLeague).sort((x, y) => y[1] - x[1])[0];
  ok(top[1] < 0.4 && !byLeague['?'], `no league takes the wheel: ${Object.entries(byLeague).sort((x, y) => y[1] - x[1]).map(([l, v]) => l + ' ' + Math.round(v * 100) + '%').join(', ')}`);
  ok(C.mergeUnits(wcUnits, []).length === wcUnits.length && C.buildPool(null, wcById).length === 0, 'with no pool file the club side is the World Cup squads alone');
  // full squads only (the owner, 2026-12-09)
  const sizes = units.map(u => u.squad.length).sort((x, y) => x - y);
  ok(poolUnits.length >= C.FULL_MIN && units.length === poolUnits.length && units.every(u => u.pool), `the wheel, the league and the cup are full squads only: ${units.length} pool squads, no club known only from a World Cup`);
  ok(sizes[0] >= 16 && sizes[Math.floor(sizes.length / 2)] >= 30, `every club on the wheel has a squad to pick from (smallest ${sizes[0]}, typical ${sizes[Math.floor(sizes.length / 2)]})`);
  const few = poolUnits.slice(0, C.FULL_MIN - 1);
  ok(C.clubUnits(wcUnits, few).length > few.length && C.clubUnits(wcUnits, []).length === wcUnits.length, 'a thin or missing pool keeps the World Cup squads in, so there is always a wheel');
  // the two shapes of the file
  const sig = us => us.map(u => u.key + ':' + u.squad.map(p => p.player_id).join(',')).join('|');
  const ls = C.poolLeagues(splitPool.index), whole = C.poolFromParts(splitPool.index, [{ players: splitPool.a }, { players: splitPool.b }]);
  ok(C.poolLeagues(poolFile).length === 0 && C.poolFromParts(poolFile, []) === poolFile, 'a one-file pool is read as it is, and asks for no league file');
  ok(ls.length === 2 && ls.every(l => /^data\/club_players\/[a-z0-9-]+\.json$/.test(l.file)) && whole.players.length === poolFile.players.length && !('leagues' in whole)
     && sig(C.buildPool(whole, wcById, 2026)) === sig(poolUnits), `an index with a file per league builds the same ${poolUnits.length} squads, a man in two files kept once`);
  const onlyA = C.buildPool(C.poolFromParts(splitPool.index, [{ players: splitPool.a }, null]), wcById, 2026);
  const menIn = us => us.reduce((n, u) => n + u.squad.length, 0);
  ok(onlyA.length > 0 && menIn(onlyA) < menIn(poolUnits), `a league file that did not load leaves its men out and the rest in (${menIn(onlyA)} of ${menIn(poolUnits)} squad places)`);
  ok(C.poolLeagues({ clubs: {}, leagues: { x: { file: 'https://evil.test/x.json' }, y: { file: '../secrets.json' }, z: { file: 'data/club_players/ok-1.json' } } }).map(l => l.id).join() === 'z', 'a league file is only ever a path under data/club_players/');
}
ok(Object.keys(C.NAMES).every(k => !C.SKIP[k]), 'the name list and the skip list do not overlap');
// Plain common names (the owner's ruling): no pool club shows under its registered form.
{
  const FORMAL = /^(\d\. |[A-Z]\.[A-Z]\. |(FC|CF|AC|AS|SC|SD|UD|US|SSC|VfL|TSG|SpVgg|MSV|RC|CS|SG|CD) )| (CF|UD|FC|Calcio|Club de Fútbol)$| Calcio | \d{4}$|^Calcio /;
  const shown = [...new Set(Object.values(poolFile.clubs).flatMap(c => Object.values(c.names)).map(C.clubName))];
  const formal = shown.filter(n => FORMAL.test(n));
  ok(formal.length === 0, `every pool club shows under a plain name (${shown.length} names)${formal.length ? ': ' + formal.slice(0, 8).join(', ') : ''}`);
  const seen = {}, clash = [];
  Object.entries(poolFile.clubs).forEach(([id, c]) => Object.entries(c.names).forEach(([era, n]) => { const k = C.clubName(n) + '|' + era; if (seen[k] && seen[k] !== id) clash.push(k); seen[k] = id; }));
  ok(clash.length === 0, `no two pool clubs share a shown name in one decade${clash.length ? ': ' + clash.slice(0, 5).join(', ') : ''}`);
}
const wc = {}; raw.forEach(p => { if (p.team_overall != null && p.year !== 2026) wc[p.country + '|' + p.year] = p.team_overall; });
const opp = C.opponents(units, Object.values(wc));
// one squad a club in a league (the owner, 2026-12-09)
{
  const oppPool = opp;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let twice = 0, short = 0;
  for (let k = 0; k < 2000; k++) {
    const lg = C.seasonOpponents(oppPool, rnd), ids = lg.map(o => o.clubId || o.country);
    if (new Set(ids).size !== ids.length) twice++;
    if (lg.length !== C.SEASON.clubs - 1) short++;
  }
  ok(twice === 0 && short === 0, `a league never holds two decades of one club, and is always full (2000 leagues, ${twice} with a club twice)`);
}
ok(opp.every(o => o.squad.length >= C.MIN_OPP), `every cup side holds at least ${C.MIN_OPP} men`);
// ROUND_OPPONENTS in the page: each round draws from a rating band. Each needs a real choice.
const bands = { 'group (easy)': [50, 65, 3], 'Round of 32': [58, 72, 10], 'Round of 16': [65, 78, 10], 'Quarter-final': [75, 84, 10], 'Semi-final': [83, 91, 10], 'Final': [90, 99, 10] };
for (const [name, [lo, hi, need]] of Object.entries(bands)) {
  const n = opp.filter(o => o.teamOverall >= lo && o.teamOverall <= hi).length;
  ok(n >= need, `${name}: ${n} cup sides rated ${lo} to ${hi}`);
}
ok(Math.min(...opp.map(o => o.teamOverall)) === Math.min(...Object.values(wc)) && Math.max(...opp.map(o => o.teamOverall)) === Math.max(...Object.values(wc)), 'the cup sides span the World Cup pool\'s rating scale');
ok(C.cupWords('World Cup winners. History made.') === 'Club Cup winners. History made.' && C.cupWords('FIFA WORLD CUP') === 'THE CLUB CUP', 'the cup\'s words replace the World Cup\'s');
ok(clubs.every(c => /^[A-ZÀ-Ý0-9?]{1,3}$/.test(C.chip(c))), 'every club has a chip of one to three plain letters');
ok(new Set(units.map(u => u.club + '|' + u.era)).size === units.length, 'a shown name and decade is one squad');
// One club across its eras, under the name of its time (the owner's ruling). The data's club_id
// is the club. Made-up rows, so this holds before and after the data carries club_id.
{
  const mk = (i, year, name) => ({ player_id: `T_${year}_${i}`, name: 'Man ' + i + ' ' + year, country: 'Testland', year, position: ['GK', 'DEF', 'MID', 'FWD'][i % 4], wc_overall: 70 + i, overall: 70 + i, club_at_tournament: name, club_id: 'zenit' });
  const rows = [];
  for (let i = 0; i < 7; i++) rows.push(mk(i, 1986, 'Zenit Leningrad'));
  for (let i = 0; i < 7; i++) rows.push(mk(i, 2014, 'Zenit Saint Petersburg'));
  for (let i = 0; i < 4; i++) rows.push(mk(i + 10, 2018, 'Zenit Saint Petersburg'));
  rows.push(mk(20, 2010, 'Zenit St Petersburg'));   // one man under a third spelling that decade
  const z = C.build(rows);
  ok(z.length === 2 && z.every(u => u.id === 'zenit'), 'a renamed club is one club across its decades');
  ok(z.find(u => u.era === '1980s').club === 'Zenit Leningrad' && z.find(u => u.era === '2010s').club === 'Zenit Saint Petersburg', 'and each decade shows the name of its time');
}

// The two sides draft to the same strength. A greedy drafter (best man on offer, a re-spin when
// nothing rated 84 or more shows) plays both, on a fixed seed. If the club side drifts weaker the
// cup is unwinnable under the odds How to play publishes; stronger, and it is a gift.
{
  let seed = 20261126;
  const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const SLOTS = ['GK', 'DEF', 'DEF', 'DEF', 'MID', 'MID', 'FWD', 'FWD', 'FLEX', 'FLEX', 'FLEX'];
  const elig = (p, open, picks) => {
    const out = []; if (open.includes(p.position)) out.push(p.position);
    if (open.includes('FLEX') && p.position !== 'GK' && picks.filter(x => x.position === p.position).length < (p.position === 'FWD' ? 4 : 5)) out.push('FLEX');
    return out;
  };
  const draft = (spinFn) => {
    const open = [...SLOTS], picks = [], people = new Set(); let respins = 2;
    while (open.length) {
      let best = null;
      for (;;) {
        const squad = spinFn(open, picks, people);
        best = squad.filter(p => !people.has(C.personKey(p)) && elig(p, open, picks).length).sort((a, b) => b.overall - a.overall)[0] || null;
        if (best && (best.overall >= 84 || respins <= 0)) break;
        if (respins > 0) respins--;
      }
      open.splice(open.indexOf(elig(best, open, picks)[0]), 1); picks.push(best); people.add(C.personKey(best));
    }
    const ovs = picks.map(p => p.overall);
    let mult = 1;
    picks.forEach(p => { if (p.is_captain) mult *= 1.005; if (p.award) (Array.isArray(p.award) ? p.award : String(p.award).split('|')).filter(Boolean).forEach(() => { mult *= 1.02; }); });
    return (ovs.reduce((a, b) => a + b, 0) / 11 + ovs.filter(o => o >= 99).length * 0.15) * mult;
  };
  const byCY = {}; players.forEach(p => { ((byCY[p.year] = byCY[p.year] || {})[p.country] = byCY[p.year][p.country] || []).push(p); });
  const years = Object.keys(byCY);
  const wcSpin = () => { const y = years[Math.floor(rnd() * years.length)]; const cs = Object.keys(byCY[y]); return byCY[y][cs[Math.floor(rnd() * cs.length)]]; };
  const clubSpin = (open, picks, people) => C.spin(units, u => u.squad.some(p => !people.has(C.personKey(p)) && elig(p, open, picks).length), rnd).squad;
  const run = (fn) => { const a = Array.from({ length: 1500 }, () => draft(fn)).sort((x, y) => x - y); return { p50: a[Math.floor(a.length / 2)], over86: a.filter(x => x >= 86).length / a.length }; };
  const w = run(wcSpin), c = run(clubSpin);
  clubMedian = c.p50;
  // Club ratings come from the World Cup nearest a man's spell (the owner's yes, 2026-12-23), so a club
  // draft comes in below a World Cup one, and the league's bands were lowered to match ("go with lowering
  // the league bands", 2026-12-23). The title check below holds what a typical club draft wins.
  ok(c.p50 >= 78 && c.p50 <= 88, `a greedy club draft lands where the league is tuned: median ${c.p50.toFixed(1)} (a World Cup one ${w.p50.toFixed(1)})`);
  // A club draft may come in stronger (the owner, 2026-12-09: "it's okay that it comes in stronger as it's
  // all relative"). It may not come in weaker, and an 86 side may not become the norm: the published
  // title odds are by squad rating, so they hold either way. With Barcelona, Juventus, Roma and Lazio
  // back in the pool (2026-12-10) the club side reaches 86 in about 70% of greedy drafts.
  ok(c.over86 >= 0.05 && c.over86 <= 0.6, `and 86 OVR is a good club draft, not the norm: ${Math.round(c.over86 * 100)}% reach it`);
}

// The Club Season: the league's rules, and how often each rating wins it. A change to the match
// model, the bands or the pool moves these, and any copy that quotes a chance must move with them.
{
  let seed = 4242;
  const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const one = C.seasonStart(opp, rnd);
  const met = new Set(); let fair = one.rounds.length === 9;
  one.rounds.forEach(r => { const seen = new Set(); r.forEach(([a, b]) => { seen.add(a); seen.add(b); met.add(Math.min(a, b) + '-' + Math.max(a, b)); }); if (seen.size !== 10 || r.length !== 5) fair = false; });
  ok(one.teams.length === 10 && fair && met.size === 45, 'a season is ten clubs and nine rounds, every side plays once a round and meets every other once');
  ok(new Set(one.teams.slice(1).map(t => t.name + t.era)).size === 9 && one.teams.slice(1).some(t => t.ovr >= 87) && one.teams.slice(1).some(t => t.ovr <= 68), 'nine different opponents, a favourite and a struggler among them');
  C.seasonPlay(one, 88, 3, rnd); C.seasonPlay(one, 89.5, 6, rnd);
  const tb = C.seasonTable(one);
  ok(one.md === 9 && one.mine.length === 9 && tb.every(r => r.p === 9 && r.pts === r.w * 3 + r.d) && tb.reduce((a, r) => a + r.gd, 0) === 0 && tb.reduce((a, r) => a + r.w - r.l, 0) === 0, 'the table adds up: nine played each, points from results, goals for equal goals against');
  ok(tb.every((r, k) => k === 0 || tb[k - 1].pts > r.pts || (tb[k - 1].pts === r.pts && tb[k - 1].gd >= r.gd)), 'the table is ordered by points, then goal difference');
  const cup = C.seasonCup(one, 89.5, rnd), mePos = tb.find(r => r.you).pos;
  ok(cup.qualified === (mePos <= 4) && (!cup.qualified || (['winner', 'finalist', 'semi'].includes(cup.result) && (cup.result === 'semi') === !cup.final)), 'the cup takes the top four: a semi-final, and a final for the winner');
  const picks = [['GK', 80], ['DEF', 84], ['DEF', 79], ['MID', 88], ['FWD', 90], ['FWD', 77]].map(([position, overall], i) => ({ slot: position, player: { player_id: 'x' + i, position, overall } }));
  ok(C.swapTarget(picks, { position: 'FWD', overall: 95 }) === 5 && C.swapTarget(picks, { position: 'DEF', overall: 70 }) === 2 && C.swapTarget(picks, { position: 'GK', overall: 99 }) === 0, 'a signing replaces the weakest man in his own position');
  const run = (ov) => { let title = 0, top4 = 0, cupW = 0; const N = 1500; for (let i = 0; i < N; i++) { const s2 = C.seasonStart(opp, rnd); C.seasonPlay(s2, ov, 9, rnd); const c2 = C.seasonCup(s2, ov, rnd); if (c2.table.find(r => r.you).pos === 1) title++; if (c2.qualified) top4++; if (c2.result === 'winner') cupW++; } return { title: title / N, top4: top4 / N, cup: cupW / N }; };
  const o80 = run(80), o86 = run(86), o90 = run(90), o95 = run(95), o99 = run(99);
  const pct = (x) => Math.round(x * 100) + '%';
  console.log(`     title odds by squad rating: 80 ${pct(o80.title)}, 86 ${pct(o86.title)}, 90 ${pct(o90.title)}, 95 ${pct(o95.title)}, 99 ${pct(o99.title)}; top four: ${pct(o80.top4)}, ${pct(o86.top4)}, ${pct(o90.top4)}, ${pct(o95.top4)}, ${pct(o99.top4)}`);
  ok(o80.title < o86.title && o86.title < o90.title && o90.title < o95.title && o95.title < o99.title, 'a better squad wins the league more often, at every step');
  ok(o80.title <= 0.09 && o86.title >= 0.13 && o86.title <= 0.26 && o90.title >= 0.30 && o90.title <= 0.46 && o95.title >= 0.50 && o95.title <= 0.70 && o99.title >= 0.64 && o99.title <= 0.84, 'the title is hard but winnable: about 19% at 86, 38% at 90, 60% at 95, 74% at 99');
  ok(o80.top4 >= 0.4 && o80.top4 <= 0.62 && o99.top4 >= 0.95, 'an 80 squad reaches the cup about half the time, a 99 nearly always');
  // what a typical club draft wins: about 11%, as before the ratings were corrected (the point of the retune)
  if (clubMedian != null) { const typ = run(Math.round(clubMedian)); ok(typ.title >= 0.07 && typ.title <= 0.16, `a typical club draft (${clubMedian.toFixed(1)}) wins the league ${pct(typ.title)} of the time, about what it did before`); }
}

if (args.includes('--quick')) { console.log(fails ? `\n${fails} failed` : '\nall passed (data rules only)'); process.exit(fails ? 1 : 0); }

// ---------- a whole club run in a browser ----------
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css', '.woff2': 'font/woff2' };
let servePool = true;   // false: the pool file is missing (the club side must still play)
let served = null;      // { path: body | null }: answers in place of the files on disk (null is a 404)
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  if (served && p in served) { if (served[p] == null) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': 'application/json' }); return res.end(served[p]); }
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory() || (!servePool && p === '/data/club_players.json')) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const shots = (args.find(a => a.startsWith('--shots=')) || '').slice(8);

// The page's world: outside hosts answered locally. Supabase is counted and faked (the season's
// rank and board answer; everything else is empty). /api/pitch-guest is the REAL Function, with the
// database behind it faked, so a guest's season goes through the code that will run in production.
const fnEnv = { SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE: 'service-secret', SUPABASE_ANON: 'anon' };
const realFetch = globalThis.fetch;
async function open(url, viewport, seed) {
  const ctx = await browser.newContext({ viewport });
  if (seed) await ctx.addInitScript(([k, v]) => { try { if (!sessionStorage.getItem('seeded')) { localStorage.setItem(k, v); sessionStorage.setItem('seeded', '1'); } } catch (e) {} }, seed);   // a visit that starts with something saved
  const page = await ctx.newPage();
  const supa = [], errors = [], guestPosts = [], rpcBodies = {};
  page.on('pageerror', e => errors.push(e.message));
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': 'content-range' };
  await page.route('**/*', async (route) => {
    const rq = route.request(), u = new URL(rq.url());
    if (u.hostname === '127.0.0.1' && u.pathname === '/api/pitch-guest') {
      const body = rq.postData() || '';
      guestPosts.push(JSON.parse(body));
      globalThis.fetch = async (fu, init) => {
        if (/rpc\/soccer_season_guest_submit$/.test(fu)) { rpcBodies.guestSeason = JSON.parse(init.body); return new Response(JSON.stringify({ id: 77, name: 'SillyStriker46' }), { status: 200 }); }
        return new Response('{}', { status: 404 });
      };
      const r = await pitchGuest({ request: new Request('https://runthe.gg/api/pitch-guest', { method: 'POST', headers: { Origin: 'https://runthe.gg', 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.9' }, body }), env: fnEnv });
      globalThis.fetch = realFetch;
      return route.fulfill({ status: r.status, contentType: 'application/json', body: await r.text() });
    }
    if (u.hostname === '127.0.0.1') return route.continue();
    if (shots && /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return route.continue();   // screenshots carry the real faces
    if (!u.hostname.endsWith('supabase.co')) return route.fulfill({ status: 204, body: '' });
    if (rq.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors, body: '' });
    supa.push(rq.method() + ' ' + u.pathname);
    const json = (o) => route.fulfill({ status: 200, contentType: 'application/json', headers: Object.assign({ 'content-range': '0-0/0' }, cors), body: JSON.stringify(o) });
    if (u.pathname.endsWith('/rpc/club_season_rank')) { rpcBodies.rank = JSON.parse(rq.postData() || '{}'); return json({ rank: 12, total: 345 }); }
    if (u.pathname.endsWith('/rpc/submit_club_season')) { rpcBodies.season = JSON.parse(rq.postData() || '{}'); rpcBodies.seasonAuth = rq.headers().authorization; return json(55); }
    if (u.pathname.endsWith('/rest/v1/club_season_board')) return json([
      { id: 1, name: 'TopOne', flag: '', guest: false, points: 25, won: 8, drawn: 1, lost: 0, gd: 19, cup: 'winner', overall: 96.1 },
      { id: 77, name: 'SillyStriker46', flag: '', guest: true, points: 20, won: 6, drawn: 2, lost: 1, gd: 9, cup: 'semi', overall: 88 },
      { id: 55, name: 'Real', flag: '', guest: false, points: 14, won: 4, drawn: 2, lost: 3, gd: 1, cup: 'none', overall: 84 }]);
    return json([]);
  });
  await page.goto(base + url, { waitUntil: 'load' });
  await page.waitForFunction(() => Array.isArray(window.PLAYERS) && window.PLAYERS.length > 0 && !document.getElementById('btn-start').disabled, null, { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);   // the front screen's faces are served from /soccer/fonts/
  return { ctx, page, supa, errors, guestPosts, rpcBodies };
}
const visibleText = (page) => page.evaluate(() => {
  const sc = document.querySelector('.screen.active'); if (!sc) return '';
  // what a player can see: innerText skips hidden nodes. A man's own World Cups line is the one true use.
  const wcs = [...sc.querySelectorAll('.club-wcs')]; wcs.forEach(n => { n.dataset.was = n.style.display; n.style.display = 'none'; });
  const t = { innerText: sc.innerText };
  wcs.forEach(n => { n.style.display = n.dataset.was; });
  const ov = [...document.querySelectorAll('.match-popup-overlay,#spin-overlay,#reveal-overlay,#sheet-bg')].filter(n => getComputedStyle(n).display !== 'none' && getComputedStyle(n).visibility !== 'hidden' && +getComputedStyle(n).opacity > 0).map(n => n.innerText).join('\n');
  const mast = document.querySelector('.masthead'); const mt = mast && getComputedStyle(mast).display !== 'none' ? mast.innerText : '';
  return mt + '\n' + t.innerText + '\n' + ov;
});

// no page in soccer/ ships a merge's leftovers (one did, for ten minutes on a branch, 2026-12-10)
{
  const left = fs.readdirSync(path.join(ROOT, 'soccer')).filter(f => /\.(html|js|mjs|json|md|webmanifest)$/.test(f))
    .filter(f => /^(<{7} |>{7} |={7}$)/m.test(fs.readFileSync(path.join(ROOT, 'soccer', f), 'utf8')));
  ok(left.length === 0, 'no file in soccer/ holds merge conflict markers' + (left.length ? ': ' + left.join(', ') : ''));
}

// how-to-play.html is a static page: the season's numbers it quotes are the engine's
{
  const how = fs.readFileSync(path.join(ROOT, 'soccer/how-to-play.html'), 'utf8');
  const WORD = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  const S = C.SEASON, sec = (how.match(/<h2 id="club-season">[\s\S]*?<\/ul>/) || [''])[0];
  ok(sec.includes(`${WORD[S.clubs]} club league`) && sec.includes(`${WORD[S.matches]} matches`) && sec.includes(`${WORD[S.blocks[0]]} at a time`)
     && sec.includes(`top ${WORD[S.cupSpots]}`) && S.blocks.length - 1 === 2 && /first and second block/.test(sec) && sec.includes(C.CUP),
    `how-to-play quotes the season the engine plays (${S.clubs} clubs, ${S.matches} matches, top ${S.cupSpots}, ${S.blocks.length - 1} windows)`);
}

// the front screen (Pick your half, the owner's pick 2026-12-10): both halves, for everyone
// (the preview switch is gone)
{
  const { ctx, page } = await open('/soccer/', { width: 390, height: 844 });
  {
    const front = await page.evaluate(() => {
      const r = id => document.getElementById(id).getBoundingClientRect(), c = r('btn-club'), w = r('btn-start'), box = r('home-sides'), m = document.querySelector('.ko-mark').getBoundingClientRect();
      const half = s => document.querySelector(s).getBoundingClientRect();
      return { both: c.width > 60 && w.width > 60 && !document.getElementById('btn-club').disabled && !document.getElementById('btn-start').disabled,
        stacked: c.bottom < m.top + 4 && w.top > m.bottom - 4 && half('.side-club').bottom <= half('.side-wc').top + 1, even: Math.abs(half('.side-club').height - half('.side-wc').height) < 2,
        onLine: Math.abs((m.top + m.bottom) / 2 - half('.side-club').bottom) < 3,
        fits: box.left >= 0 && box.right <= innerWidth, clipped: [...document.querySelectorAll('#home-sides *')].filter(n => n.clientWidth > 0 && n.scrollWidth > n.clientWidth + 1).length,
        labels: [...document.querySelectorAll('#home-sides .btn-label')].map(n => n.textContent).join(), names: [...document.querySelectorAll('#home-sides .side-name')].map(n => n.textContent.replace(/\s+/g, ' ')).join(),
        mark: document.querySelector('.ko-mark').innerText.replace(/\s+/g, ' ').trim(), h1: document.querySelectorAll('#screen-start h1').length, mastShown: getComputedStyle(document.querySelector('.masthead')).display !== 'none',
        daily: r('btn-daily').width > 300, tiles: [...document.querySelectorAll('.ko-tile .btn-label')].map(n => n.textContent).join(), wide: document.documentElement.scrollWidth <= innerWidth,
        mast: document.querySelector('.masthead .edition').textContent, sub: document.getElementById('ko-mark-sub').textContent, title: document.title, preview: localStorage.getItem('rtp_club_preview') };
    });
    ok(front.both && front.stacked && front.even && front.onLine && front.fits && front.clipped === 0 && front.labels === 'Play Club Season,Play World Cup' && front.names === 'Club Season,World Cup',
      `a phone shows both halves, club on top, the wordmark on the halfway line, each with its own Play (${front.names})`);
    ok(/^RUN THE PITCH/i.test(front.mark) && front.h1 === 1 && !front.mastShown, `the wordmark sits in the centre circle, and the masthead steps aside (${front.mark})`);
    ok(front.daily && front.tiles === 'Online Friendly,World Cup Pool,Leaderboard,How to Play' && front.wide, `the scoreboard carries the Daily and the four doors (${front.tiles})`);
    ok(front.mast === 'Club & Country' && front.sub === 'Club · Country' && /Soccer Draft Game/.test(front.title) && !/World Cup Game/.test(front.title) && front.preview === null,
      `the game is named as a soccer game with two sides, with no preview switch (${front.mast} · ${front.title})`);
    {
      const desk = await open('/soccer/', { width: 1440, height: 900 });
      const d = await desk.page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), c = r('.side-club'), w = r('.side-wc'), m = r('.ko-mark'), bc = r('#btn-club'), bw = r('#btn-start');
        return { row: Math.abs(c.top - w.top) < 2 && c.right <= w.left + 1, mid: Math.abs((m.left + m.right) / 2 - innerWidth / 2) < 3, clear: bc.right < m.left && bw.left > m.right && r('.side-club .side-name').right < m.left + 8 && r('.side-wc .side-name').left > m.right - 8,
          fold: bc.bottom <= innerHeight && bw.bottom <= innerHeight, wide: document.documentElement.scrollWidth <= innerWidth }; });
      ok(d.row && d.mid && d.clear && d.fold && d.wide, 'on a desktop the two halves sit left and right of the centre circle, both Plays on the first view');
      ok(desk.errors.length === 0, 'desktop front screen: no page errors' + (desk.errors.length ? ': ' + desk.errors[0] : ''));
      await desk.ctx.close();
    }
    {   // the Season board and the Club Season's rules are one tap from the front screen
      const f = await open('/soccer/', { width: 390, height: 844 });
      await f.page.click('#btn-season-board');
      const board = await f.page.evaluate(() => document.getElementById('season-bg').classList.contains('show'));
      await f.page.evaluate(() => document.getElementById('season-bg').classList.remove('show'));
      await f.page.click('#home-howto');
      const how = await f.page.evaluate(() => ({ on: document.getElementById('screen-howto').classList.contains('active'), club: !document.getElementById('htp-club').hidden, text: document.getElementById('htp-club-body').innerText }));
      ok(board, 'the front screen opens the Club Season board');
      ok(how.on && how.club && how.text.includes(`${C.SEASON.clubs} club league`) && how.text.includes(`${C.SEASON.matches} matches`) && how.text.includes(`top ${C.SEASON.cupSpots}`) && how.text.includes(C.CUP),
        `How to Play explains the Club Season with the engine's numbers (${C.SEASON.clubs} clubs, ${C.SEASON.matches} matches)`);
      ok(f.errors.length === 0, 'front screen doors: no page errors' + (f.errors.length ? ': ' + f.errors[0] : ''));
      await f.ctx.close();
    }
    const two = await open('/soccer/', { width: 390, height: 844 });
    await two.page.click('#btn-start');
    ok(await two.page.evaluate(() => !sideClub && !document.getElementById('screen-start').classList.contains('active')), 'the World Cup side\'s Play starts a World Cup draft');
    await two.ctx.close();
  }
  // a World Cup draft still spins a nation and a year
  const wcSpin = await page.evaluate(async () => {
    sideClub = false; draftType = 'quick'; gameMode = 'easy'; gs = G.createGameState(); goToHome(); startSpin();
    for (let i = 0; i < 100 && !(gs.currentSpin); i++) await new Promise(r => setTimeout(r, 100));
    return { club: isClub(), year: gs.currentSpin && gs.currentSpin.year, n: gs.currentSpin && gs.currentSpin.squad.length };
  });
  ok(!wcSpin.club && typeof wcSpin.year === 'number' && wcSpin.n >= 11, `a World Cup draft still spins a nation and a year (${wcSpin.year}, ${wcSpin.n} men)`);
  await ctx.close();
}

// the club pool in the page: loaded only for the club side, with no version, and never needed
{
  const { ctx, page, errors } = await open('/soccer/', { width: 390, height: 844 });
  ok(await page.evaluate(() => CLUB_POOL === null && clubPoolAsk === null), 'a World Cup visit never fetches the club pool');
  await ctx.close();
  const c2 = await open('/soccer/', { width: 390, height: 844 });
  await c2.page.click('#btn-club'); await c2.page.click('#btn-setup-go');
  await c2.page.waitForFunction(() => isClub(), null, { timeout: 15000 });
  const pool = await c2.page.evaluate(() => {
    const d = clubData(), u = d.units.find(x => x.pool && x.squad.some(p => p.club_side.rated === 'rule' && p.country) && x.squad.some(p => p.club_side.rated === 'wc'));
    gs = clubConfirm(u.club, u.era); showScreen('select'); paintSquad();
    const grid = document.getElementById('player-grid'), rule = u.squad.find(p => p.club_side.rated === 'rule');
    openProfile(rule);
    // a full squad's list scrolls: no card may be cut off (auto rows once collapsed to the card's min-height)
    const big = d.units.filter(x => x.pool).sort((p, q) => q.squad.length - p.squad.length)[0];
    gs = clubConfirm(big.club, big.era); paintSquad();
    const cards = [...grid.querySelectorAll('.pcard')];
    const cut = cards.filter(c => c.scrollHeight > c.clientHeight + 1).length, scrolls = grid.scrollHeight > grid.clientHeight + 1;
    gs = clubConfirm(u.club, u.era); paintSquad();
    return { loaded: !!CLUB_POOL, pools: d.units.filter(x => x.pool).length, cards: grid.querySelectorAll('.pcard').length, n: u.squad.length, text: grid.innerText, header: document.getElementById('select-country').textContent, cut, scrolls, big: cards.length };
  });
  ok(pool.loaded && pool.pools >= 40, `the club side loads the pool: ${pool.pools} pool squads on the wheel`);
  ok(pool.cards === pool.n && /Born \d{4}/.test(pool.text) && !/undefined|null|NaN/.test(pool.text), `a pool squad draws every man, with a birth year for one who never went to a World Cup (${pool.header})`);
  ok(pool.scrolls && pool.big >= 40 && pool.cut === 0, `a full squad's list scrolls and no card is cut off (${pool.big} cards, ${pool.cut} cut)`);
  ok(c2.errors.length === 0, `a pool man's card and profile tap raise no error${c2.errors.length ? ': ' + c2.errors[0] : ''}`);
  await c2.ctx.close();
  // the file missing: the club side plays on the World Cup squads alone
  servePool = false;
  const c3 = await open('/soccer/', { width: 390, height: 844 });
  await c3.page.click('#btn-club'); await c3.page.click('#btn-setup-go');
  await c3.page.waitForFunction(() => isClub(), null, { timeout: 15000 });
  const bare = await c3.page.evaluate(() => { const d = clubData(); return { pools: d.units.filter(x => x.pool).length, n: d.units.length }; });
  ok(bare.pools === 0 && bare.n >= 400 && c3.errors.length === 0, `with the pool file missing the club side still plays (${bare.n} World Cup squads)`);
  await c3.ctx.close();
  servePool = true;
  // the pool as an index and a file per league: the same squads; and one league file missing
  let fullMen = 0;
  for (const [what, files, want] of [['split by league', splitPool.files, pool.pools], ['split, one league file missing', { ...splitPool.files, '/data/club_players/league-b.json': null }, -1]]) {
    served = files;
    const c4 = await open('/soccer/', { width: 390, height: 844 });
    const asked = []; c4.page.on('request', r => { if (/club_players/.test(r.url())) asked.push(new URL(r.url()).pathname + new URL(r.url()).search); });
    await c4.page.click('#btn-club'); await c4.page.click('#btn-setup-go');
    await c4.page.waitForFunction(() => isClub(), null, { timeout: 15000 });
    const got = await c4.page.evaluate(() => { const d = clubData(); return { loaded: !!CLUB_POOL, pools: d.units.filter(x => x.pool).length, n: d.units.length, men: d.units.filter(x => x.pool).reduce((a, u) => a + u.squad.length, 0) }; });
    if (want >= 0) { fullMen = got.men; ok(got.loaded && got.pools === want && c4.errors.length === 0, `the pool ${what}: the page builds the same ${want} pool squads`); }
    else ok(got.loaded && got.men > 0 && got.men < fullMen && got.n >= 400 && c4.errors.length === 0, `the pool ${what}: the club side plays on with ${got.men} of ${fullMen} pool squad places`);
    ok(asked.length === 3 && asked.every(u => !u.includes('?')), `the pool ${what}: the index and each league file are asked for once, with no version (${asked.length} requests)`);
    await c4.ctx.close();
    served = null;
  }
}

const savedSeason = {};   // each run's season as it was saved after its first block
for (const [label, viewport] of [['phone', { width: 390, height: 844 }], ['desktop', { width: 1440, height: 900 }]]) {
  const { ctx, page, supa, errors, guestPosts, rpcBodies } = await open('/soccer/', viewport);
  const signedIn = label === 'desktop';   // the phone plays as a guest, the desktop as an account
  ok(await page.evaluate(() => getComputedStyle(document.getElementById('btn-club')).display !== 'none'), `${label}: the club door is on the front screen`);
  const shot = async (name) => { if (shots) await page.screenshot({ path: `${shots}/club-${label}-${name}.png` }); };
  await shot('start');
  await page.click('#btn-club');
  const setupSaid = await visibleText(page);
  await page.evaluate(() => { document.querySelector('#seg-draft [data-draft="full"]')?.click(); document.querySelector('#seg-mode [data-mode="easy"]')?.click(); });
  await page.evaluate(() => { draftType = 'full'; gameMode = 'easy'; });
  await page.click('#btn-setup-go');
  ok(await page.evaluate(() => isClub() && gs.openSlots.length === 11), `${label}: a club draft starts, Full Team`);
  supa.length = 0;
  const said = [setupSaid];   // every screen's words, to look for "World Cup"
  const seen = [];
  for (let round = 0; round < 11; round++) {
    await page.click('#btn-go-spin');
    await page.waitForFunction(() => gs.currentSpin && document.getElementById('screen-select').classList.contains('active'), null, { timeout: 15000 });
    await page.waitForTimeout(150);
    if (round === 0) { await shot('squad'); ok(await page.evaluate(() => document.getElementById('reel-cap-year').textContent === 'Decade' && document.getElementById('reel-cap-country').textContent === 'Club'), `${label}: the wheel's reels are captioned Decade and Club, not Year and Nation`); }
    if (round === 1) {   // a re-spin lands on another club and decade and costs one
      const before = await page.evaluate(() => ({ k: gs.currentSpin.country + gs.currentSpin.year, left: gs.respins.full }));
      await page.click('#btn-respin-full');
      await page.waitForFunction((k) => gs.currentSpin && (gs.currentSpin.country + gs.currentSpin.year) !== k && document.getElementById('screen-select').classList.contains('active') && !document.getElementById('spin-overlay').classList.contains('show'), before.k, { timeout: 15000 });
      const after = await page.evaluate(() => gs.respins.full);
      ok(after === before.left - 1, `${label}: a re-spin lands on another club and decade and costs one`);
    }
    said.push(await visibleText(page));
    const info = await page.evaluate(() => {
      const sp = gs.currentSpin;
      const cards = [...document.querySelectorAll('#player-grid .pcard:not([disabled])')];
      return { club: sp.country, era: sp.year, isClubSpin: !!sp.club, n: sp.squad.length, open: cards.length, header: document.getElementById('select-country').textContent };
    });
    seen.push(info);
    // draft through the page's own buttons: a card, then the first slot offered
    await page.click('#player-grid .pcard:not([disabled])');
    await page.waitForTimeout(120);
    await page.click('#slot-opts .slot-opt');
    await page.waitForFunction((n) => gs.picks.length === n, round + 1, { timeout: 8000 });
    await page.waitForTimeout(100);
  }
  ok(seen.every(x => x.isClubSpin && /^\d{4}s$/.test(x.era) && x.n >= 6 && x.open >= 1), `${label}: eleven spins, each a club and a decade with a man to draft`);
  ok(seen.every(x => x.header === `${x.club.toUpperCase()} ${x.era}`), `${label}: the squad header names the club and decade (${seen[0].header})`);
  const picks = await page.evaluate(() => gs.picks.map(pk => ({ k: RTPClub.personKey(pk.player), id: pk.player.player_id, real: !!playerById(pk.player.player_id) || (/^Q\d+$/.test(pk.player.player_id) && pk.player.club_side.rated === 'rule') })));
  ok(new Set(picks.map(p => p.k)).size === 11, `${label}: eleven different men drafted`);
  ok(picks.every(p => p.real), `${label}: every pick is a World Cup player's id or a club pool man's (the two kinds the season board accepts)`);
  // the reveal, then the season
  await page.waitForFunction(() => { const b = document.getElementById('btn-reveal-go'); return b && b.classList.contains('show'); }, null, { timeout: 60000 });
  said.push(await visibleText(page));
  ok(await page.evaluate(() => document.getElementById('btn-reveal-go').textContent === 'START THE SEASON'), `${label}: the reveal's button starts the season`);
  {
    const tags = await page.evaluate(() => ({ rows: [...document.querySelectorAll('#reveal-stack .rv-year')].map(n => n.textContent), want: gs.result.scoredPicks.map(pk => pk.player.club_side.club + " '" + pk.player.club_side.era.slice(2)),
      pitch: [...document.querySelectorAll('.psl-badge-year')].map(n => n.textContent).filter(Boolean) }));
    ok(tags.rows.length === 11 && tags.rows.every(t => tags.want.includes(t)) && !tags.rows.some(t => /^(19|20)\d\d$/.test(t)) && !tags.pitch.some(t => /^(19|20)\d\d$/.test(t)),
      `${label}: the starting XI names the club and decade each man was drafted from, not a World Cup year (${tags.rows.slice(0, 3).join(', ')})`);
  }
  await shot('reveal');
  await page.click('#btn-reveal-go');
  await page.waitForFunction(() => document.getElementById('screen-season').classList.contains('active') && SEASONRUN, null, { timeout: 20000 });
  said.push(await visibleText(page));
  await shot('season-start');
  const league = await page.evaluate(() => ({ teams: SEASONRUN.season.teams.length, clubs: SEASONRUN.season.teams.slice(1).every(t => CLUB.names.has(t.name)), rows: document.querySelectorAll('.cs-table tr:not(.hd)').length, heads: [...document.querySelectorAll('.cs-table tr.hd th')].map(n => n.textContent).join(' ').trim(), mast: document.querySelector('.masthead .edition').textContent }));
  ok(league.teams === 10 && league.clubs && league.rows === 10 && league.heads === 'OVR GD PTS' && league.mast === 'Club Side', `${label}: a ten club league, every opponent a club side, the table drawn`);
  // three blocks, a transfer window after the first two
  const ratings = [await page.evaluate(() => seasonOvr())];
  for (let block = 0; block < 3; block++) {
    await page.click('#cs-play');
    await page.waitForTimeout(150);
    said.push(await visibleText(page));
    const st = await page.evaluate(() => ({ md: SEASONRUN.season.md, stage: SEASONRUN.stage, mine: SEASONRUN.season.mine.length, pts: SEASONRUN.season.rows.reduce((a, r) => a + r.p, 0) }));
    ok(st.md === (block + 1) * 3 && st.mine === (block + 1) * 3 && st.pts === (block + 1) * 30 && st.stage === (block < 2 ? 'results' : 'final'), `${label}: block ${block + 1} plays three matchdays for all ten sides`);
    if (block === 0) { await shot('season-results'); savedSeason[label] = await page.evaluate(() => localStorage.getItem('rtp_season')); }
    if (block < 2) {
      await page.click('#cs-window');
      await page.waitForFunction(() => SEASONRUN.stage === 'window' && !document.getElementById('spin-overlay').classList.contains('show'), null, { timeout: 20000 });
      await page.waitForTimeout(150);
      said.push(await visibleText(page));
      if (block === 0) {   // sign the best man on offer
        await page.waitForTimeout(250); await shot('season-window');
        const before = await page.evaluate(() => ({ n: document.querySelectorAll('.cs-pl').length, people: gs.picks.map(pk => RTPClub.personKey(pk.player)) }));
        { const w = await page.evaluate(() => { const o = seasonWindowOptions(), ups = o.filter(x => x.to > x.from).length, shown = document.querySelectorAll('.cs-pl').length, bar = document.querySelector('.cs-bar');
            return { ok: shown === (ups || o.length) && (ups === 0 || ups === o.length || !!document.getElementById('cs-more')), bar: !!bar && getComputedStyle(bar).position === 'sticky' && bar.contains(document.getElementById('cs-sign')) && bar.contains(document.getElementById('cs-keep')), ups, n: o.length }; });
          ok(w.ok && w.bar, `${label}: the transfer window lists the men who lift the squad first (${w.ups} of ${w.n}), with Sign and Keep always in reach`); }
        await page.click('.cs-pl');
        const sel = await page.evaluate(() => ({ man: RTPClub.personKey(SEASONRUN.pick.man), out: RTPClub.personKey(SEASONRUN.pick.out), pos: SEASONRUN.pick.man.position, outPos: SEASONRUN.pick.out.position, to: SEASONRUN.pick.to, swap: document.querySelector('.cs-swap').innerText }));
        said.push(await visibleText(page));
        await page.click('#cs-sign');
        const after = await page.evaluate(() => ({ people: gs.picks.map(pk => RTPClub.personKey(pk.player)), ovr: seasonOvr(), stage: SEASONRUN.stage, n: gs.picks.length }));
        ok(before.n >= 1 && sel.pos === sel.outPos && after.people.includes(sel.man) && !after.people.includes(sel.out) && after.n === 11 && new Set(after.people).size === 11, `${label}: a signing replaces a man in his own position, eleven different men still`);
        ok(Math.abs(after.ovr - sel.to) < 0.05 && after.stage === 'block', `${label}: the squad rating becomes the one the window showed (${sel.to})`);
      } else {             // keep the XI
        const before = await page.evaluate(() => gs.picks.map(pk => pk.player.player_id).join());
        await page.click('#cs-keep');
        ok(await page.evaluate((b) => gs.picks.map(pk => pk.player.player_id).join() === b && SEASONRUN.stage === 'block', before), `${label}: Keep my XI changes nothing`);
      }
      ratings.push(await page.evaluate(() => seasonOvr()));
    }
  }
  await shot('season-final');
  if (signedIn) await page.evaluate(() => { authUser = { id: 'u-test' }; sbAccessToken = 'tok'; authProfile = { username: 'Real', current_streak: 0 }; });
  // The phone run always reaches the cup (its table is set to nine wins), so the live cup is
  // always walked. The desktop run takes what its season gave it.
  if (!signedIn || process.env.CLUB_FORCE_CUP) await page.evaluate(() => { SEASONRUN.season.rows[0] = { p: 9, w: 9, d: 0, l: 0, gf: 20, ga: 2, pts: 27 }; renderSeason(); });
  const inCup = await page.evaluate(() => RTPClub.seasonTable(SEASONRUN.season).find(r => r.you).pos <= RTPClub.SEASON.cupSpots);
  await page.click('#cs-cup');
  if (inCup) {
    // The Club Cup is played on the live match screen: a semi-final, and the final if it is won.
    await page.waitForFunction(() => document.getElementById('screen-sim').classList.contains('active') && !!document.querySelector('#sim-content .sb-wrap'), null, { timeout: 5000 });
    const live = await page.evaluate(() => ({ stage: SEASONRUN.stage, board: !!SEASONRUN.board, head: document.querySelector('#sim-content .sb-tournament').textContent,
      round: document.querySelector('#sim-content .sim-round-header').textContent, vs: document.querySelector('#sim-content .sim-vs').textContent,
      opp: SEASONRUN.cup.semi.opp.name, chip: !!document.querySelector('#sim-content .sim-vs .club-ico') }));
    ok(live.stage === 'cup' && !live.board && /THE CLUB CUP/.test(live.head) && /SEMI-FINAL/i.test(live.round) && live.vs.includes(live.opp) && live.chip,
      `${label}: the cup's semi-final opens on the live match screen, against a club, and nothing is posted yet (${live.head} · ${live.round} · ${live.vs.trim()})`);
    if (shots) { await page.waitForTimeout(1500); await shot('cup-live'); }
    const seen = [];
    if (signedIn) {
      // The desktop run, when it reaches the cup, skips it: Skip to result ends every tie with no tap.
      await page.click('#sim-skip-btn');
      await page.waitForFunction(() => SEASONRUN.stage === 'done', null, { timeout: 8000 });
      ok(await page.evaluate(() => document.querySelectorAll('#sim-content .sb-wrap').length === (SEASONRUN.cup.final ? 2 : 1)), `${label}: Skip to result runs the cup through to the season's result with no tap`);
    }
    for (let k = 0; !signedIn && k < 400; k++) {
      const st = await page.evaluate(() => {
        const b = document.querySelector('#sim-content .cs-cup-next:not([data-seen])');
        if (!b) return { stage: SEASONRUN.stage };
        b.setAttribute('data-seen', '1');
        const card = b.closest('.sim-card');
        return { stage: SEASONRUN.stage, btn: b.textContent, stamp: card.querySelector('.mp-inline-stamp').textContent,
          score: card.querySelector('.sb-score-user').textContent + '-' + card.querySelector('.sb-score-opp').textContent, text: card.innerText };
      });
      if (st.btn) { await shot('cup-tie-' + (seen.length + 1)); seen.push(st); said.push(st.text); await page.click('#sim-content .cs-cup-next[data-seen]:not([disabled])'); await page.evaluate(() => document.querySelectorAll('#sim-content .cs-cup-next[data-seen]').forEach(b => { b.disabled = true; })); }
      if (st.stage === 'done') break;
      if (k === 2) await page.evaluate(() => { const b = document.getElementById('sim-skip-btn'); if (b && SEASONRUN.stage === 'cup' && !document.querySelector('#sim-content .cs-cup-next')) simSetRate(2); });
      await page.waitForTimeout(150);
    }
    const cupNow = await page.evaluate(() => { const c = SEASONRUN.cup; return { semi: c.semi.gf + '-' + c.semi.ga, semiWon: c.semi.won, final: c.final ? c.final.gf + '-' + c.final.ga : null, finalWon: c.final ? c.final.won : null, result: c.result, scorers: c.semi.scorers }; });
    if (!signedIn) ok(seen.length === (cupNow.final ? 2 : 1) && seen[0].score === cupNow.semi && (!cupNow.final || seen[1].score === cupNow.final),
      `${label}: the live screen plays the ties the season decided, score for score (${seen.map(x => x.score).join(', ')})`);
    if (!signedIn) ok(seen[0].btn === (cupNow.final ? 'Play the final' : 'See your season') && (cupNow.semiWon ? /final/i.test(seen[0].stamp) : /semi/i.test(seen[0].stamp))
      && (!cupNow.final || (seen[1].btn === 'See your season' && (cupNow.finalWon ? /winners/i.test(seen[1].stamp) : /beaten/i.test(seen[1].stamp)))),
      `${label}: each tie ends with its result and one button on (${seen.map(x => x.stamp + ' / ' + x.btn).join(' ; ')})`);
  }
  await page.waitForFunction(() => SEASONRUN.board && SEASONRUN.board.state !== 'posting', null, { timeout: 60000 });
  ok(await page.evaluate(() => document.getElementById('screen-season').classList.contains('active') && document.getElementById('sim-controls').classList.contains('hidden')), `${label}: the season's result screen is back up after the cup`);
  await page.waitForTimeout(200);
  said.push(await visibleText(page));
  await shot('season-done');
  {   // a finished season can be shared as a picture: the card draws, and its words are the season's
    const card = await page.evaluate(async () => {
      const c = await buildSeasonShareCanvas(), t = RTPClub.seasonTable(SEASONRUN.season).find(r => r.you);
      const px = c.getContext('2d').getImageData(540, 700, 1, 1).data;
      return { w: c.width, h: c.height, drawn: px[3] === 255, url: c.toDataURL('image/png'), text: seasonShareText(), pts: t.pts, btn: !!document.getElementById('cs-share'),
        ovr: seasonOvr().toFixed(1) };
    });
    ok(card.w === 1080 && card.h === 1350 && card.drawn && card.btn, `${label}: a finished season has a Share button and draws a 1080 by 1350 picture`);
    ok(card.text.includes(`${card.pts} points`) && card.text.includes(`squad rating ${card.ovr}`) && !/World Cup/.test(card.text), `${label}: the share caption quotes the season's own numbers (${card.text.slice(0, 60)}...)`);
    if (shots) fs.writeFileSync(`${shots}/club-${label}-share.png`, Buffer.from(card.url.split(',')[1], 'base64'));
  }
  const res = await page.evaluate(() => {
    const t = RTPClub.seasonTable(SEASONRUN.season), me = t.find(r => r.you), c = SEASONRUN.cup;
    return { stage: SEASONRUN.stage, pos: me.pos, pts: me.pts, sum: t.reduce((a, r) => a + r.p, 0), qualified: c.qualified, result: c.result || null,
      text: document.getElementById('season-content').innerText, modal: document.getElementById('entry-bg').classList.contains('show') };
  });
  ok(res.stage === 'done' && res.sum === 90 && res.qualified === (res.pos <= 4), `${label}: the season ends after nine matchdays; the top four, and only they, play the cup (finished ${res.pos}, ${res.pts} pts)`);
  // the season board: one post, then the rank
  ok(/Season rank\s*#12\s*of 345/i.test(res.text.replace(/\n/g, ' ')) && !res.modal, `${label}: the result shows the season's rank, and no modal opens`);
  const sent = signedIn ? Object.fromEntries(Object.entries(rpcBodies.season || {}).map(([k, v]) => [k.replace(/^p_/, ''), v])) : guestPosts.find(b => b.action === 'season');
  ok(!!sent && sent.won + sent.drawn + sent.lost === 9 && sent.won * 3 + sent.drawn === res.pts && sent.position === res.pos && sent.cup === (res.result || 'none')
     && sent.player_ids.length === 11 && sent.draft_type === 'full' && !('points' in sent) && !('name' in sent), `${label}: one season is posted, the one that was played, with no points or name of the page's own`);
  ok(rpcBodies.rank && rpcBodies.rank.p_points === res.pts && rpcBodies.rank.p_draft_type === 'full', `${label}: the rank is asked for the season's own points`);
  if (signedIn) {
    ok(/^Bearer tok$/.test(rpcBodies.seasonAuth || '') && guestPosts.length === 0 && !/free account|Sign in/i.test(res.text), `${label}: an account posts as itself and is not asked to sign in`);
  } else {
    ok(rpcBodies.guestSeason && /^[0-9a-f-]{36}$/.test(rpcBodies.guestSeason.p_guest) && rpcBodies.guestSeason.p_guest !== sent.device && !supa.some(r => /submit_club_season/.test(r)), `${label}: a guest posts through the Function, under a derived id`);
    ok(/on the board as SillyStriker46/i.test(res.text.replace(/\n/g, ' ')) && /free account/i.test(res.text) && await page.evaluate(() => localStorage.getItem('rtp_guest_season') === '1'), `${label}: a guest sees the generated name and the ask for an account, and the device remembers to claim`);
  }
  const writes = supa.filter(r => /^POST/.test(r) && !/rpc\/(club_season_rank|submit_club_season)$/.test(r));
  ok(writes.length === 0 && supa.filter(r => /submit_club_season/.test(r)).length + guestPosts.filter(b => b.action === 'season').length === 1, `${label}: a club run makes one write, its season (${writes.length} others${writes.length ? ': ' + writes.join(', ') : ''})`);
  // the board opens on a tap, and marks the guest and the player's own row
  ok(!supa.some(r => /club_season_board/.test(r)), `${label}: the board's rows are not read until the player opens it`);
  await page.click('#cs-board');
  await page.waitForFunction(() => document.querySelectorAll('#season-list .lb-row').length === 3, null, { timeout: 10000 });
  const bd = await page.evaluate(() => ({ html: document.getElementById('season-list').innerHTML, you: (document.querySelector('#season-list .lb-row.you .lb-nm') || {}).textContent || '' }));
  ok((bd.html.match(/lb-guest/g) || []).length === 1 && (signedIn ? /Real/.test(bd.you) : /SillyStriker46/.test(bd.you)), `${label}: the board lists the seasons, tags the guest, and marks the player's own row`);
  said.push(await page.evaluate(() => document.getElementById('season-bg').innerText));
  await page.evaluate(() => document.getElementById('season-close').click());
  const wcSaid = said.join('\n').split('\n').filter(l => /world cup/i.test(l));
  ok(wcSaid.length === 0, `${label}: no screen of a club run says "World Cup"${wcSaid.length ? ': ' + wcSaid.slice(0, 4).join(' | ') : ''}`);
  // another season stays on the club side
  ok(await page.evaluate(() => localStorage.getItem('rtp_season') === null), `${label}: a finished season is no longer saved`);
  await page.click('#cs-again');
  await page.click('#btn-setup-go');
  ok(await page.evaluate(() => isClub()), `${label}: Play another season starts another club draft`);
  ok(errors.length === 0, `${label}: no page errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  await ctx.close();
}

// The January transfer window (the owner's pick, 2026-12-23): two spins a window, still one signing
{
  const saved = JSON.parse(savedSeason.phone); saved.R.jan = true; saved.R.signed = 0;
  const { ctx, page, errors } = await open('/soccer/', { width: 390, height: 844 }, ['rtp_season', JSON.stringify(saved)]);
  const dates = await page.evaluate(() => [new Date(2027, 0, 1), new Date(2027, 1, 2, 23), new Date(2027, 1, 3), new Date(2026, 11, 31, 23), new Date(2027, 5, 1)].map(d => janWindowOn(d)));
  ok(dates.join() === 'true,true,false,false,false', 'the January window runs from 1 January to 2 February, on the player\'s own date');
  await page.click('#ko-resume-go');
  await page.waitForFunction(() => document.getElementById('screen-season').classList.contains('active') && !!SEASONRUN, null, { timeout: 30000 });
  const btn = await page.evaluate(() => document.getElementById('cs-window').innerText);
  ok(/January window/i.test(btn) && /Two spins/i.test(btn), `a January season's window says it has two spins (${btn.replace(/\s+/g, ' ')})`);
  await page.click('#cs-window');
  await page.waitForFunction(() => SEASONRUN.stage === 'window' && !document.getElementById('spin-overlay').classList.contains('show'), null, { timeout: 30000 });
  const first = await page.evaluate(() => ({ tag: document.querySelector('.cs-tag').textContent, again: !!document.getElementById('cs-spin2'), spins: SEASONRUN.wspins }));
  ok(/January window/.test(first.tag) && /Spin 1 of 2/.test(first.tag) && first.again && first.spins === 1, `the first spin offers a second (${first.tag})`);
  if (shots) await page.screenshot({ path: `${shots}/club-january-window.png` });
  await page.click('#cs-spin2');
  await page.waitForFunction(() => SEASONRUN.stage === 'window' && SEASONRUN.wspins === 2 && !document.getElementById('spin-overlay').classList.contains('show'), null, { timeout: 30000 });
  const second = await page.evaluate(() => ({ tag: document.querySelector('.cs-tag').textContent, again: !!document.getElementById('cs-spin2'), saved: JSON.parse(localStorage.getItem('rtp_season')).R.wspins }));
  ok(/Spin 2 of 2/.test(second.tag) && !second.again && second.saved === 2, 'the second spin is the last, and a reload cannot give a third');
  await page.click('.cs-pl'); await page.click('#cs-sign');
  const after = await page.evaluate(() => ({ stage: SEASONRUN.stage, signed: SEASONRUN.signed, spins: SEASONRUN.wspins }));
  ok(after.stage === 'block' && after.signed === 1 && after.spins === 0, 'one signing closes the window');
  await page.click('#cs-play');
  await page.waitForTimeout(150);
  const dd = await page.evaluate(() => document.getElementById('cs-window').innerText);
  ok(/Deadline Day/i.test(dd), 'the second window is Deadline Day');
  const plain = await page.evaluate(() => { SEASONRUN.jan = false; renderSeason(); return document.getElementById('cs-window').innerText; });
  ok(/One spin/i.test(plain) && !/Deadline/i.test(plain), 'a season started outside January keeps one spin a window');
  ok(errors.length === 0, `no page errors${errors.length ? ': ' + errors.slice(0, 2).join(' | ') : ''}`);
  await ctx.close();
}

// a season survives a reload: a visit that starts with a saved season is offered it, and carries on
{
  const saved = savedSeason.phone;
  ok(!!saved && JSON.parse(saved).R.season.md === 3 && JSON.parse(saved).R.stage === 'results', 'a season is saved on the device after every screen (here, after the first three matches)');
  const fresh = await open('/soccer/', { width: 390, height: 844 });
  ok(await fresh.page.evaluate(() => document.getElementById('ko-resume').hidden), 'with nothing saved the front screen shows no carry on bar');
  await fresh.ctx.close();
  const { ctx, page, errors } = await open('/soccer/', { width: 390, height: 844 }, ['rtp_season', saved]);
  const bar = await page.evaluate(() => ({ shown: !document.getElementById('ko-resume').hidden, sub: document.getElementById('ko-resume-sub').textContent, w: document.getElementById('ko-resume-go').getBoundingClientRect().width }));
  ok(bar.shown && bar.sub === 'Matchday 4 of 9' && bar.w > 200, `a saved season is offered on the front screen (${bar.sub})`);
  const want = JSON.parse(saved);
  await page.click('#ko-resume-go');
  await page.waitForFunction(() => document.getElementById('screen-season').classList.contains('active') && !!SEASONRUN, null, { timeout: 30000 });
  const got = await page.evaluate(() => { const me = RTPClub.seasonTable(SEASONRUN.season).find(r => r.you);
    return { md: SEASONRUN.season.md, stage: SEASONRUN.stage, pts: me.pts, picks: gs.picks.map(pk => pk.player.player_id).join(), club: isClub(), ovr: seasonOvr(), rows: document.querySelectorAll('.cs-table tr:not(.hd)').length, btn: !!document.getElementById('cs-window') }; });
  const wantPts = want.R.season.rows[0].pts;
  ok(got.md === 3 && got.stage === 'results' && got.pts === wantPts && got.picks === want.gs.picks.map(pk => pk.player.player_id).join() && got.club && got.rows === 10 && got.btn,
    `carrying on restores the season where it stopped: matchday ${got.md}, ${got.pts} points, the same eleven`);
  await page.click('#cs-window');
  await page.waitForFunction(() => SEASONRUN.stage === 'window', null, { timeout: 30000 });
  const win = await page.evaluate(() => ({ unit: SEASONRUN.unit.club + ' ' + SEASONRUN.unit.era, n: document.querySelectorAll('.cs-pl').length, saved: JSON.parse(localStorage.getItem('rtp_season')).R.unit.club + ' ' + JSON.parse(localStorage.getItem('rtp_season')).R.unit.era }));
  ok(win.n >= 1 && win.saved === win.unit, `the carried on season plays on, and an open transfer window is saved with its club and decade (${win.unit})`);
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => Array.isArray(window.PLAYERS) && window.PLAYERS.length > 0 && !document.getElementById('btn-start').disabled, null, { timeout: 30000 });
  await page.click('#ko-resume-go');
  await page.waitForFunction(() => !!SEASONRUN && SEASONRUN.stage === 'window', null, { timeout: 30000 });
  ok(await page.evaluate((u) => SEASONRUN.unit.club + ' ' + SEASONRUN.unit.era === u, win.unit), 'a reload in a transfer window comes back to the same wheel, not a new spin');
  await page.evaluate(() => showScreen('start'));
  await page.click('#ko-resume-x');
  ok(await page.evaluate(() => document.getElementById('ko-resume').hidden && localStorage.getItem('rtp_season') === null), 'the saved season can be dropped from the front screen');
  {   // a save with the right outer shape but no season inside is not offered; a second tab gives way
    const bad = await page.evaluate(() => { localStorage.setItem('rtp_season', JSON.stringify({ v: 1, ts: Date.now(), R: { season: {}, stage: 'block' }, gs: { club: true, result: {}, picks: [1] } })); seasonResumeOffer(); return document.getElementById('ko-resume').hidden; });
    ok(bad, 'a broken save is not offered (no "Matchday NaN")');
    await page.evaluate((v) => { localStorage.setItem('rtp_season', v); seasonResumeOffer(); }, saved);
    await page.click('#ko-resume-go');
    await page.waitForFunction(() => !!SEASONRUN && document.getElementById('screen-season').classList.contains('active'), null, { timeout: 30000 });
    const tab = await page.evaluate(() => { const k = JSON.parse(localStorage.getItem('rtp_season')); k.R.owner = 'another-tab'; localStorage.setItem('rtp_season', JSON.stringify(k));
      const before = SEASONRUN.season.md; SEASONRUN.stage === 'block' ? seasonPlayBlock() : seasonOpenWindow(); return { stopped: SEASONRUN === null, start: document.getElementById('screen-start').classList.contains('active'), md: JSON.parse(localStorage.getItem('rtp_season')).R.season.md, before }; });
    ok(tab.stopped && tab.start && tab.md === tab.before, 'a season carried on in another tab stops here, and plays on no further');
    await page.evaluate(() => localStorage.removeItem('rtp_season'));
  }
  ok(errors.length === 0, 'carry on: no page errors' + (errors.length ? ': ' + errors.slice(0, 2).join(' | ') : ''));
  await ctx.close();
}

await browser.close();
server.close();
console.log(fails ? `\n${fails} failed` : '\nall passed');
process.exit(fails ? 1 : 0);
