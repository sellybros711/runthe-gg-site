/* RING CHASERS: COULD THIS DECADE HAVE HAPPENED? One rule for the page and for the server (functions/_ringchasers/api.js), so they never disagree.
   The page sends ten seasons, never a score. Every season has to add up by the rules of the season score in sim.js (seasonScore), and the score is worked out here from those ten.
     DECADE.rows(S)     the ten seasons of a run, as they are sent: [year, wins, losses, season score, place, series won]
     DECADE.check(rows) { from, score, titles, wins } or { no: why }
   tools/decades.mjs holds every number in here beside sim.js, and plays whole runs through it.
   What it catches: a made up score, a season that does not add up, more wins or titles than there are games and rounds, years nobody can start in.
   What it cannot catch: ten seasons made up by somebody who read this file. The game is played on the phone, so nobody saw it */
(function (root) {
/* GAMES: a season. TITLE: what a title adds. WIN, ROUND: what a win and a playoff round are worth. VOTES: the least and the most the writers give. FANS: the most the fans give. FANS1: what they can give after one season, and STEP for each one more.
   BIG: the first season with sixteen clubs in the playoffs. FIRST, LAST: the years a club can start in */
const R = { YEARS: 10, GAMES: 82, TITLE: 500, WIN: 10, ROUND: 60, VOTES: [20, 200], FANS: 400, FANS1: 240, STEP: 180, BIG: 1976, FIRST: 1974, LAST: 2025, CLUBS: 32 };
const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi, rounds = y => y >= R.BIG ? 4 : 3, most = i => Math.min(R.FANS, R.FANS1 + R.STEP * i);
function rows(S) { return (S.years || []).slice(0, R.YEARS).map(y => [y.y, y.W, y.L, y.all, y.rank, y.won]); }
function check(l) {
  if (!Array.isArray(l) || l.length !== R.YEARS || !l.every(r => Array.isArray(r) && r.length === 6)) return { no: 'ten seasons' };
  const from = l[0][0]; let score = 0, titles = 0, wins = 0; if (!whole(from, R.FIRST, R.LAST)) return { no: 'the first year' };
  for (let i = 0; i < R.YEARS; i++) {
    const [y, W, L, all, rank, won] = l[i], n = rounds(y), made = rank <= n * 8 - 16; if (y !== from + i) return { no: 'the years' }; if (!whole(W, 0, R.GAMES) || L !== R.GAMES - W) return { no: 'the games' }; if (!whole(rank, 1, R.CLUBS) || !whole(won, 0, made ? n : 0)) return { no: 'the playoffs' };
    /* what is left of the season score without the wins and the playoffs is the writers and the fans */
    const title = won === n, po = made ? (won + (title ? 0 : 1) + won) * R.ROUND : 0, left = all - W * R.WIN - po; if (!Number.isInteger(all) || left < R.VOTES[0] || left > R.VOTES[1] + most(i)) return { no: 'the season score' };
    score += all; wins += W; if (title) titles++;
  }
  return { from, score: score + titles * R.TITLE, titles, wins };
}
const DECADE = root.DECADE = { R, rows, check, rounds };
if (typeof module !== 'undefined') module.exports = DECADE;
})(typeof window !== 'undefined' ? window : globalThis);
