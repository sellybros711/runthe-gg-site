#!/usr/bin/env node
/* GENERATOR for arcade/sportegories-deep.js  (window.RTG_SPORTEGORIES_DEEP)
 *
 * Sportegories' deeper answer pool (the owner, 2026-11-30: "open up the roster list"; approved
 * 2026-12-05). The main file (arcade/sportegories-data.js) judges answers against the players the
 * corpus knows. A retired player it never carried, DeMarco Murray, was refused. The season games
 * know far more men: the NFL game from 1999, the NBA game from 1974 and the MLB game from 1901.
 *
 * This file holds them for JUDGING ONLY. It never deals a board, never enters viability, hints or
 * suggestions, and nothing but the Sportegories page loads it (scripts/check-sportegories-deep.mjs
 * holds all of that). arcade/sportegories.js asks it in SP.deep(), between check() and the live
 * check, and only to ACCEPT: a deep record that fits the category scores (Rare, f 0); one that
 * doesn't, or can't say, sends the answer on to the live check exactly as before.
 *
 * Records are packed like the main file's, with this file's own dictionaries, and every value is
 * written in the main file's vocabulary (its team names, positions, colleges, awards and dec0), so
 * the main file's predicates read them unchanged. act is always 0 (a deep record never answers an
 * "active" category) and tpart always 1 (a season list is partial, so it never proves how many
 * teams a man played for).
 *
 * HOW TO RUN:  node scripts/build-sportegories-deep.mjs   (offline: reads only files in the repo)
 */
import { readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const R = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const J = (p) => JSON.parse(R(p));
export const DEEP_V = 1;

const G = {};
new Function('window', R('arcade/sportegories-data.js'))(G);
const D = G.RTG_SPORTEGORIES_DATA;

// The main builder's one-franchise-one-name table, read from its source so there is one copy.
const src = R('scripts/build-sportegories.mjs');
const FRANCHISE = new Function('return ' + src.slice(src.indexOf('const FRANCHISE = {') + 'const FRANCHISE = '.length, src.indexOf('};', src.indexOf('const FRANCHISE = {')) + 1))();
const tidy = (t) => String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
/* The season games name a few relocated clubs in ways the main table doesn't list. Each goes to the
   main file's franchise name, so "Played for the Nets" finds a New York Nets man. */
const TEAM_FIX = {
  'New Orleans/Oklahoma City Hornets': 'NO/Oklahoma City Hornets', 'New York Nets': 'Nets', 'Capital Bullets': 'Washington Wizards',
  'Kansas City-Omaha Kings': 'Sacramento Kings', 'Buffalo Braves': 'Clippers',
};
const franchise = (t) => { const s = tidy(t); return TEAM_FIX[s] || FRANCHISE[s] || s; };
/* Colleges in the main file's spelling: the conference categories read D.conf, which lists the
   main file's names and their aliases, so a third spelling of a Power 4 school would fail every
   conference category silently (check-sportegories-deep fails on one). Lahman writes some long. */
const COL_FIX = {
  'Texas at Austin': 'Texas', 'Illinois at Urbana-Champaign': 'Illinois', 'Missouri Columbia': 'Missouri', 'Nebraska at Lincoln': 'Nebraska',
  'Indiana University-Bloomington': 'Indiana', 'Rutgers - the State University of New Jersey': 'Rutgers', 'Rutgers University': 'Rutgers',
  'Wisconsin at Madison': 'Wisconsin', 'Pennsylvania State': 'Penn State', 'Miami University of Ohio': 'Miami (OH)',
};
// a man with two schools ("Utah; Snow") is held at the first, his main one
const college = (c) => { if (!c) return null; const first = tidy(c).split(';')[0].trim(); return COL_FIX[first] || first || null; };

// baseball's code to name table, from the game's page
const bpage = R('baseball/index.html');
const MLB_NAMES = new Function('return ' + bpage.slice(bpage.indexOf('const TEAM_NAMES={') + 'const TEAM_NAMES='.length, bpage.indexOf('};', bpage.indexOf('const TEAM_NAMES={')) + 1))();

const POS = {
  NFL: { QB: 'Quarterback', RB: 'Running Back', WR: 'Wide Receiver', TE: 'Tight End', DE: 'Defensive End', DT: 'Defensive Tackle', NT: 'Defensive Tackle',
    DL: 'Defensive Lineman', LB: 'Linebacker', OLB: 'Linebacker', ILB: 'Linebacker', MLB: 'Linebacker', CB: 'Cornerback', S: 'Safety', FS: 'Safety', SAF: 'Safety', DB: 'Defensive Back' },
  NBA: { PG: 'Point Guard', SG: 'Shooting Guard', SF: 'Small Forward', PF: 'Power Forward', C: 'Center', F: 'Forward' },
  MLB: { SP: 'Starting Pitcher', RP: 'Relief Pitcher', OF: 'Outfielder', C: 'Catcher', '1B': 'First Baseman', '2B': 'Second Baseman', '3B': 'Third Baseman',
    SS: 'Shortstop', CF: 'Center Fielder', LF: 'Left Fielder', RF: 'Right Fielder', DH: 'Designated Hitter' },
};
const NBA_AWARDS = { star: 'NBA All-Star', mvp: 'NBA MVP', fmvp: 'Finals MVP', dpoy: 'Defensive Player of the Year', roy: 'Rookie of the Year', smoy: 'Sixth Man of the Year' };

// one man per source id, his seasons gathered
const men = new Map();
function add(sport, id, name, season, team, pos, col, aw) {
  if (!name) return;
  const k = sport + '|' + id;
  const m = men.get(k) || men.set(k, { sport, name, seasons: new Set(), teams: new Set(), pos: {}, col: null, aw: new Set() }).get(k);
  if (season) m.seasons.add(+season);
  if (team) m.teams.add(franchise(team));
  if (pos) m.pos[pos] = (m.pos[pos] || 0) + 1;
  if (col && !m.col) m.col = college(col);
  for (const a of aw || []) m.aw.add(a);
}

// NFL: the football game's offensive and defensive pools, 1999 on. A season's team name is the
// franchise's name that year ("2010 St. Louis Rams"), then the main file's franchise rule.
const nflName = {};
for (const t of J('football/data/team_seasons.json')) nflName[t.franchise + '|' + t.season] = String(t.display).replace(/^\d{4} /, '');
for (const r of [...J('football/data/player_seasons.json'), ...J('football/data/defender_seasons.json')]) {
  const pos = POS.NFL[r.real_position || r.position];
  add('NFL', r.player_id, r.name, r.season, nflName[r.franchise + '|' + r.season], pos, r.college || null, []);
}
// NBA: the hoops game's seasons, 1974 on
const NBA_TEAMS = J('hoops/data/teams.json').teams;
for (const r of J('hoops/data/players.json')) {
  add('NBA', r.i, r.n, r.s, NBA_TEAMS[r.t] ? NBA_TEAMS[r.t].full : null, POS.NBA[r.pp], r.col || null, (r.aw || []).map((a) => NBA_AWARDS[a]).filter(Boolean));
}
// MLB: the baseball game's seasons, 1901 on; colleges from Lahman (through 2014), the first school
const MLB_COL = J('baseball/data/colleges.json');
for (const r of J('baseball/data/players.json')) {
  const sc = MLB_COL.p[r.i];
  const school = sc ? MLB_COL.schools[Array.isArray(sc) ? sc[0] : sc] : null;
  add('MLB', r.i, r.n, r.s, MLB_NAMES[r.t] || null, POS.MLB[r.pp], school || null, []);
}

// pack, with this file's own dictionaries
const dict = () => { const list = [], at = new Map(); return { list, idx: (v) => (at.has(v) ? at.get(v) : (at.set(v, list.length), list.push(v), list.length - 1)) }; };
const sports = dict(), pos = dict(), teams = dict(), cols = dict(), awards = dict();
const players = [];
for (const m of [...men.values()].sort((a, b) => a.name.localeCompare(b.name) || a.sport.localeCompare(b.sport) || Math.min(...a.seasons) - Math.min(...b.seasons))) {
  if (!m.seasons.size) continue;
  let bits = 0;
  for (const y of m.seasons) bits |= 1 << Math.round((Math.floor(y / 10) * 10 - D.dec0) / 10);
  const p = Object.entries(m.pos).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  players.push([
    m.name, sports.idx(m.sport), p ? pos.idx(p[0]) : -1, [...m.teams].sort().map(teams.idx),
    m.col ? cols.idx(m.col) : -1, [...m.aw].sort().map(awards.idx), bits, 4 /* tpart; act 0 */, 0,
  ]);
}
const out = { v: DEEP_V, dec0: D.dec0, sports: sports.list, pos: pos.list, teams: teams.list, cols: cols.list, awards: awards.list, players };
writeFileSync(path.join(ROOT, 'arcade/sportegories-deep.js'),
  '/* GENERATED by scripts/build-sportegories-deep.mjs. Do not edit. Sportegories judges answers against it, never deals from it. */\n' +
  'window.RTG_SPORTEGORIES_DEEP = ' + JSON.stringify(out) + ';\n');
const by = {};
for (const r of players) by[sports.list[r[1]]] = (by[sports.list[r[1]]] || 0) + 1;
console.log(`arcade/sportegories-deep.js v${DEEP_V}: ${players.length} men`, JSON.stringify(by));
