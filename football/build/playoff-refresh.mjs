/*
 * playoff-refresh.mjs : the whole playoffs board's kickoffs, never its prices.
 *
 *   node football/build/playoff-refresh.mjs                 the live season, as a report
 *   node football/build/playoff-refresh.mjs --write         and rewrite weekly_<season>_w100.json
 *
 * The board is priced once, before the Wild Card. A top seed's first game is the Divisional,
 * which nflverse lists only once the Wild Card is played, so his men go up with no kickoff and
 * no opponent. This fills both in, off each team's earliest playoff game, every time it runs.
 * A swap reads `kick` (publish-out.mjs sends it), and it fails closed on a null one, so a top
 * seed's man cannot be swapped until his game is known, which is right.
 *
 * ONLY `kick`, `opp` AND `home` EVER CHANGE. A price may never move once anybody has drafted.
 */

import fs from 'fs';
import path from 'path';
import { DATA_DIR, cachedCSV, parseCSVObjects, GAMES_URL } from './lib.mjs';
import { easternInstant } from './weekly-pool.mjs';
import { BRACKET_WEEK, firstPlayoffGame } from './playoffs.mjs';

export function refreshBracket(pool, games) {
  let moved = 0;
  const firstOf = new Map();
  for (const m of pool.pool) {
    if (!firstOf.has(m.team)) firstOf.set(m.team, firstPlayoffGame(games, pool.season, m.team));
    const g = firstOf.get(m.team);
    if (!g) continue;
    const home = g.home_team === m.team;
    const kick = easternInstant(g.gameday, g.gametime);
    const opp = home ? g.away_team : g.home_team;
    if (m.kick !== kick || m.opp !== opp || m.home !== home) {
      m.kick = kick; m.opp = opp; m.home = home; moved++;
    }
  }
  /* The Super Bowl's kickoff, once it is listed: the page's "after the Super Bowl" reads it. */
  const sb = games.find((g) => Number(g.season) === Number(pool.season) && g.game_type === 'SB');
  if (sb) pool.ends_at = easternInstant(sb.gameday, sb.gametime);
  return moved;
}

const arg = (flag, fallback) => {
  const i = process.argv.indexOf(flag);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};

if (process.argv[1] && process.argv[1].endsWith('playoff-refresh.mjs')) {
  const nowFile = path.join(DATA_DIR, 'fantasy_now.json');
  const now = fs.existsSync(nowFile) ? JSON.parse(fs.readFileSync(nowFile, 'utf8')) : {};
  const season = Number(arg('--season', now.season));
  const f = path.join(DATA_DIR, `weekly_${season}_w${BRACKET_WEEK}.json`);
  if (!fs.existsSync(f)) {
    console.log(`no whole playoffs board for ${season}. Nothing to do.`);
    process.exit(0);
  }
  const pool = JSON.parse(fs.readFileSync(f, 'utf8'));
  const games = parseCSVObjects(await cachedCSV(GAMES_URL, 'games.csv', { maxAgeMs: 0 }));
  const moved = refreshBracket(pool, games);
  const known = pool.pool.filter((m) => m.kick).length;
  console.log(`${season} whole playoffs: ${known} of ${pool.pool.length} men have a kickoff, `
    + `${moved} changed${pool.ends_at ? `, the Super Bowl kicks ${pool.ends_at}` : ''}`);
  if (process.argv.includes('--write') && (moved || pool.ends_at)) {
    fs.writeFileSync(f, JSON.stringify(pool, null, 1));
    console.log(`  wrote weekly_${season}_w${BRACKET_WEEK}.json`);
  }
}
