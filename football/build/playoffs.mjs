/*
 * playoffs.mjs : the NFL playoffs as Fantasy weeks (the owner's call, 2026-12-03).
 *
 * TWO CONTESTS, AND BOTH ARE ORDINARY WEEK ROWS, so submit, swap, standings, the board and
 * the prize need nothing new on the server (194 adds one guard, below).
 *
 *   A ROUND CONTEST each round, weeks 19 to 22: the league's own numbers in nflverse's
 *   games.csv (Wild Card 19, Divisional 20, Conference 21, Super Bowl 22). A new six every
 *   round, so a busted bracket still has a reason to play. Each round's board adds a CAPTAIN:
 *   every man again as `<id>@C`, position CPT, 1.5 times the price and 1.5 times the points.
 *   The Conference and Super Bowl boards are four teams and two, and without him most
 *   entrants would draft the same six. 194_fantasy_captain_once.sql refuses a lineup (or a
 *   swap) that names one man twice.
 *
 *   THE WHOLE PLAYOFFS, week 100 (the college Playoff's number, kept for the same reason): one
 *   six from the fourteen teams, scored in every game their team plays, locked at the first
 *   Wild Card kickoff. Priced per game times the games his team should play.
 *
 * THE WEEK NUMBER IS THE WHOLE SWITCH. Every builder asks this file which games and which
 * stat rows a week means, so a regular week reads exactly what it always read.
 */

export const ROUND_WEEKS = [19, 20, 21, 22];
export const BRACKET_WEEK = 100;
/* Six Wild Card games, four Divisional, two Conference, one Super Bowl. */
export const EXPECTED_GAMES = 13;
export const ROUND_NAMES = { 19: 'Wild Card', 20: 'Divisional', 21: 'Conference', 22: 'Super Bowl' };
export const ROUND_SHORT = { 19: 'WC', 20: 'DIV', 21: 'CONF', 22: 'SB' };
export const CAPTAIN_X = 1.5;
export const captainId = (id) => `${id}@C`;

export const isRound = (week) => ROUND_WEEKS.includes(Number(week));
export const isBracket = (week) => Number(week) === BRACKET_WEEK;
export const isPlayoff = (week) => isRound(week) || isBracket(week);

/** The schedule weeks a Fantasy week is scored over. */
export const weeksOf = (week) => (isBracket(week) ? ROUND_WEEKS.slice() : [Number(week)]);

/** Whether a games.csv row belongs to this Fantasy week's games. */
export function gameIn(g, season, week) {
  if (Number(g.season) !== Number(season)) return false;
  if (!weeksOf(week).includes(Number(g.week))) return false;
  const post = g.game_type && g.game_type !== 'REG';
  return isPlayoff(week) ? !!post : !post;
}

/** Whether a stats row belongs to this Fantasy week's scoring. */
export function statIn(r, week) {
  if (!weeksOf(week).includes(Number(r.week))) return false;
  return String(r.season_type) === (isPlayoff(week) ? 'POST' : 'REG');
}

/*
 * HOW MANY GAMES A TEAM SHOULD PLAY, for the whole playoffs price. Its first game's chance
 * off that game's line, then an even chance in every later round, through the Super Bowl.
 * A top seed's first game is the Divisional, at home against whoever comes through, so it is
 * priced a little better than even (BYE_P), and it plays one round fewer.
 */
export const SPREAD_SD = 13.5;
export const LATER_P = 0.5;
export const BYE_P = 0.6;

/* The standard normal CDF (Abramowitz and Stegun 7.1.26), good to 1e-7. */
export function phi(x) {
  const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t
    + 0.254829592) * t * Math.exp(-(x * x) / 2);
  return x >= 0 ? (1 + y) / 2 : (1 - y) / 2;
}

/** A Wild Card side's chance off nflverse's `spread_line` (home favoured by that many). */
export function winChance(spreadLine, home) {
  const s = Number(spreadLine);
  if (spreadLine === '' || spreadLine == null || !Number.isFinite(s)) return LATER_P;
  const pHome = phi(s / SPREAD_SD);
  return home ? pHome : 1 - pHome;
}

/** Expected games: the first is certain; each win plays one more, to the Super Bowl. */
export function expectedGames(roundsLeft, pFirst) {
  let total = 1, alive = 1;
  for (let r = 1; r < roundsLeft; r++) {
    alive *= r === 1 ? pFirst : LATER_P;
    total += alive;
  }
  return Math.round(total * 100) / 100;
}

/*
 * THE CAPTAIN ROWS, appended to a round's priced board. The price and the projection are his
 * own times 1.5, rounded as the board rounds them. Everything else on the card is his own, so
 * the page draws the same man with a gold CPT chip.
 */
export function withCaptains(pool) {
  const out = pool.slice();
  for (const m of pool) {
    out.push({
      ...m,
      player_id: captainId(m.player_id),
      position: 'CPT',
      plays: m.position,
      price_musd: Math.round(m.price_musd * CAPTAIN_X * 10) / 10,
      proj: Math.round(m.proj * CAPTAIN_X * 10) / 10,
    });
  }
  return out;
}

/** A captain's score, off his own. */
export const captainScore = (half) => Math.round(half * CAPTAIN_X * 10) / 10;

/* ─── the whole playoffs board: who is in it, and how far each team should go ──────── */

/*
 * THE TWO TOP SEEDS, off the regular season alone. Every team's record is at most its
 * division winner's, and the top seed is the best division winner, so the top seed holds the
 * best record in its conference. The Wild Card games name the other six playoff teams in each
 * conference, so the top seed is the best record among the conference's teams NOT in a Wild
 * Card game. A tie there is not decided here (the league's tiebreakers are a book): it
 * throws, and the build takes `--byes AAA,BBB` instead. No ESPN, no seeds feed.
 */
export function topSeeds(games, season, confOf) {
  const rec = new Map();
  const add = (t, w) => {
    const r = rec.get(t) || { w: 0, g: 0 };
    r.w += w; r.g += 1; rec.set(t, r);
  };
  const wc = new Set();
  for (const g of games) {
    if (Number(g.season) !== Number(season)) continue;
    if (g.game_type === 'WC') { wc.add(g.home_team); wc.add(g.away_team); }
    if (g.game_type && g.game_type !== 'REG') continue;
    const hs = Number(g.home_score), as = Number(g.away_score);
    if (g.home_score === '' || g.away_score === '' || !Number.isFinite(hs) || !Number.isFinite(as)) continue;
    add(g.home_team, hs > as ? 1 : hs === as ? 0.5 : 0);
    add(g.away_team, as > hs ? 1 : hs === as ? 0.5 : 0);
  }
  if (wc.size !== 12) throw new Error(`the Wild Card round names ${wc.size} teams, not 12`);
  const out = [];
  for (const conf of ['AFC', 'NFC']) {
    const men = [...rec.entries()].filter(([t]) => confOf(t) === conf && !wc.has(t))
      .map(([t, r]) => ({ t, pct: r.w / r.g })).sort((a, b) => b.pct - a.pct);
    if (!men.length) throw new Error(`no ${conf} team outside the Wild Card round`);
    if (men[1] && Math.abs(men[0].pct - men[1].pct) < 1e-9) {
      throw new Error(`the ${conf} top seed is a tie (${men[0].t}, ${men[1].t}). Pass --byes.`);
    }
    out.push(men[0].t);
  }
  return out;
}

/*
 * The fourteen teams with each one's first game and expected games. A Wild Card team's first
 * game is on the schedule now, with its line; a top seed's is the Divisional, set once the
 * Wild Card is played, so its kickoff is null until `--refresh` writes it (a swap fails closed
 * on a null kickoff, which is right: nobody knows when he plays).
 */
export function bracketTeams(games, season, byes) {
  const teams = new Map();
  for (const g of games) {
    if (Number(g.season) !== Number(season) || g.game_type !== 'WC') continue;
    for (const home of [true, false]) {
      const t = home ? g.home_team : g.away_team;
      const p = winChance(g.spread_line, home);
      teams.set(t, { first: 19, opp: home ? g.away_team : g.home_team, home,
        game: g, p: Math.round(p * 1000) / 1000, expected: expectedGames(4, p) });
    }
  }
  for (const t of byes) {
    teams.set(t, { first: 20, opp: '', home: true, game: null, p: BYE_P,
      expected: expectedGames(3, BYE_P) });
  }
  return teams;
}

/** Every playoff game a team has on the schedule, earliest first: its kickoff for a swap. */
export function firstPlayoffGame(games, season, team) {
  return games.filter((g) => Number(g.season) === Number(season)
    && g.game_type && g.game_type !== 'REG'
    && (g.home_team === team || g.away_team === team))
    .sort((a, b) => Number(a.week) - Number(b.week))[0] || null;
}
