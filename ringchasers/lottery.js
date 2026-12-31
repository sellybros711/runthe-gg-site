/* RING CHASERS: THE DRAFT LOTTERY. The real rules, by the year of the draft, for as many clubs as this league has. No page in here: it runs in node too.
   A club is { t: its code ('me' for yours), W: its wins, in: 1 if it made the playoffs }. A list of clubs always comes worst record first.
   to 1984     the worst club of each conference toss a coin for the first pick, and the other one picks second. Then the worst record first.
               Only clubs that missed the playoffs toss. If one conference has none, it is the two worst of the other.
   1985-86     every club that missed the playoffs has the same chance, and all of those picks are drawn.
   1987-89     the same chance, but only the first three are drawn. Then the worst record first.
   1990-93     the best of them has one chance, the next two, and so on (11 of 66 for the worst of 11 clubs). Three drawn.
   1994-2018   1,000 combinations: the worst has 250 of them, the best 5. Three drawn.
   2019-2026   1,000 combinations: the worst three have 140 each. Four drawn.
   from 2027   the 3-2-1 lottery. Sixteen clubs in a league of thirty, and every pick is drawn. Three balls for a club that misses the playoffs, two for the three worst, two for
               the next best four, one for the two at the top. Nobody picks first two years running, or in the top five three years running. The three worst fall no further than 12.
   Checked against the encyclopedia's page on the lottery: the 1993 and 1994 tables, the full table of 2019, and the winner's chances of fourteen drafts, and its page on the 2010 draft (tools/draft.mjs holds the numbers).
   WHAT IS OURS, because this league has one club more than the real one, no conferences and no play-in:
   - One more club in the 1,000: it goes in near the end of the table, and every club from the second down gives it one. That is what the league did itself when 13 clubs became 14.
   - From 2027 the four with two balls and the two with one are, by the table, the last places of the lottery: the best four that missed the playoffs, and the two lowest that made them.
   - Your club stands in the smaller conference for the coin. */
(function (root) {
const T14 = [250, 199, 156, 119, 88, 63, 43, 28, 17, 11, 8, 7, 6, 5], T13 = [250, 200, 157, 120, 89, 64, 44, 29, 18, 11, 7, 6, 5], T11 = [250, 203, 164, 124, 94, 66, 44, 27, 15, 8, 5], F14 = [140, 140, 140, 125, 105, 90, 75, 60, 45, 30, 20, 15, 10, 5];   // T11: the second to fourth share 491 in the real table of 1994, where three clubs were level. How they split is ours
/* who was in the west, by the year the season starts. Only needed while there was a coin */
const WEST = y => (y < 1976 ? 'CHI DET KCO KCK MIL GSW LAL PHO POR SEA' : y < 1978 ? 'CHI DEN DET IND KCK MIL GSW LAL PHO POR SEA' : y < 1979 ? 'CHI DEN IND KCK MIL GSW LAL PHO POR SDC SEA' : y < 1980 ? 'CHI DEN KCK MIL UTA GSW LAL PHO POR SDC SEA' : 'DAL DEN HOU KCK SAS UTA GSW LAL PHO POR SDC SEA').split(' ');
const NEW = { 1996: ['TOR', 'VAN'], 1997: ['TOR', 'VAN'], 1998: ['TOR', 'VAN'] };   // two new clubs had signed that they would not pick first
const RULES = [[1984, 'coin', 1], [1986, 'even', 99], [1989, 'even', 3], [1993, 'steps', 3], [2018, 'table', 3], [2026, 'flat', 4], [9999, 'balls', 99]], rule = y => { const r = RULES.find(r => y <= r[0]); return { kind: r[1], drawn: r[2] }; }, FLOOR = 12;
/* the chances of n clubs, worst first */
function chances(kind, n) {
  if (kind === 'even') return Array(n).fill(1); if (kind === 'steps') return Array.from({ length: n }, (_, i) => n - i);
  if (kind === 'balls') return Array.from({ length: n }, (_, i) => i < 3 ? 2 : i >= n - 2 ? 1 : i >= n - 6 ? 2 : 3);
  if (kind === 'flat') { const l = F14.slice(0, n); for (let k = 14; k < n; k++) { l.push(5); for (let i = 3; i < 8; i++) l[i]--; } return l; }
  let l = (n <= 11 ? T11 : n < 14 ? T13 : T14).slice(0, n); if (n === 12) { l = T13.slice(); l.splice(10, 1); for (let i = 1; i < 8; i++) l[i]++; } for (let k = 14; k < n; k++) { const v = k - 5; l.splice(10, 0, v); for (let i = 1; i <= v; i++) l[i]--; if (l[9] >= l[8]) l.sort((a, b) => b - a); } return l;
}
/* everything there is to know before the first ball. clubs: the whole league, worst first. was: [[year, [the first five, by club]]], the drafts before this one */
function setup(y, clubs, was) {
  const R = rule(y), out = clubs.filter(c => !c.in), n = R.kind === 'balls' ? Math.min(clubs.length, out.length + 2) : out.length, L = clubs.filter(c => !c.in).concat(R.kind === 'balls' ? clubs.filter(c => c.in).slice(0, 2) : []).slice(0, n);
  if (R.kind === 'coin') { const w = WEST(y - 1), east = clubs.filter(c => c.t !== 'me' && !w.includes(c.t)).length, west = clubs.filter(c => c.t !== 'me' && w.includes(c.t)).length, side = c => c.t === 'me' ? west < east ? 1 : 0 : w.includes(c.t) ? 1 : 0, a = L[0], b = a && (L.find(c => side(c) !== side(a)) || L[1]), rows = L.map((c, i) => ({ t: c.t, c, place: i + 1, n: c === a || c === b ? 1 : 0, of: 2 })); return { y, ...R, clubs, L, rows, coin: b ? [a.t, b.t] : null }; }
  const w = chances(R.kind, n); /* level clubs share what their places have between them. An odd one goes to the higher place */
  if (R.kind === 'table' || R.kind === 'flat') for (let i = 0; i < n;) { let j = i; while (j < n && L[j].W === L[i].W) j++; const s = w.slice(i, j).reduce((a, b) => a + b, 0), k = j - i, q = Math.floor(s / k); for (let z = i; z < j; z++) w[z] = q + (z - i < s - q * k ? 1 : 0); i = j; }
  const of = w.reduce((a, b) => a + b, 0), old = R.kind === 'balls' ? (was || []).filter(q => q[0] >= 2027) : [], a = old.find(q => q[0] === y - 1), b = old.find(q => q[0] === y - 2);
  return { y, ...R, drawn: Math.min(R.drawn, n), clubs, L, rows: L.map((c, i) => ({ t: c.t, c, place: i + 1, n: w[i], of, low: R.kind === 'balls' && i < 3 ? 1 : 0, no1: (NEW[y] || []).includes(c.t) || a && a[1][0] === c.t ? 1 : 0, no5: a && b && a[1].includes(c.t) && b[1].includes(c.t) ? 1 : 0 })) };
}
/* who may come out of the machine at pick k (from 0), of the ones still in it */
function may(q, left, k) { const low = left.filter(r => r.low); if (low.length && low.length >= FLOOR - k) return low; const l = left.filter(r => !(k < 1 && r.no1) && !(k < 5 && r.no5)); return l.length ? l : left; }
/* THE ODDS, worked out and not sampled. p[k]: the chance of pick k + 1 */
function odds(q) {
  const N = q.clubs.length, P = q.rows.map(() => Array(N).fill(0)), done = () => q.rows.map((r, i) => ({ t: r.t, me: r.t === 'me' ? 1 : 0, place: r.place, W: r.c.W, L: r.c.L, n: r.n, of: r.of, low: r.low || 0, no1: r.no1 || 0, no5: r.no5 || 0, p: P[i], first: P[i][0], top4: P[i].slice(0, 4).reduce((a, b) => a + b, 0) }));
  if (q.kind === 'coin') { const c = q.coin; if (!c) q.rows.forEach((r, i) => P[i][i] = 1); else { let k = 2; q.rows.forEach((r, i) => { if (c.includes(r.t)) P[i][0] = P[i][1] = .5; else P[i][k++] = 1; }); } return done(); }
  if (q.drawn < q.rows.length) {   // a few drawn, the rest by record: go through every way it can come out
    const go = (left, k, p, got) => { if (k === q.drawn) { left.forEach((r, i) => P[r.place - 1][k + i] += p); return; } const l = may(q, left, k), s = l.reduce((a, r) => a + r.n, 0); for (const r of l) { const x = p * r.n / s; P[r.place - 1][k] += x; go(left.filter(z => z !== r), k + 1, x); } }; go(q.rows, 0, 1); return done();
  }
  /* all of them drawn: clubs with the same balls and the same rules are one kind, and only how many of each are left matters */
  const G = {}; for (const r of q.rows) { const k = [r.n, r.low, r.no1, r.no5].join(); (G[k] = G[k] || { r, l: [] }).l.push(r); } const K = Object.values(G); let S = new Map([[K.map(g => g.l.length).join(), 1]]);
  for (let k = 0; k < q.rows.length; k++) { const next = new Map(); for (const [s, p] of S) { const c = s.split(',').map(Number), left = K.flatMap((g, i) => Array(c[i]).fill(g.r)), l = may(q, left, k), w = K.map(g => l.filter(r => r === g.r).length * g.r.n), t = w.reduce((a, b) => a + b, 0); w.forEach((v, i) => { if (!v) return; const x = p * v / t, d = c.slice(); d[i]--; const key = d.join(); next.set(key, (next.get(key) || 0) + x); for (const r of K[i].l) P[r.place - 1][k] += x / K[i].l.length; }); } S = next; } return done();
}
/* THE DRAW. r: a seeded roll. The clubs in the order they pick, the whole league */
function draw(q, r) {
  const rest = q.clubs.filter(c => !q.rows.some(x => x.t === c.t)).map(c => c.t); if (q.kind === 'coin') { const c = q.coin ? r() < .5 ? q.coin : q.coin.slice().reverse() : []; return [...c, ...q.rows.map(x => x.t).filter(t => !c.includes(t)), ...rest]; }
  let left = q.rows.slice(); const out = []; for (let k = 0; k < q.drawn && left.length; k++) { const l = may(q, left, k); let x = r() * l.reduce((a, z) => a + z.n, 0), w = l[l.length - 1]; for (const z of l) if ((x -= z.n) < 0) { w = z; break; } out.push(w.t); left = left.filter(z => z !== w); } return [...out, ...left.map(z => z.t), ...rest];
}
/* THE SHOW: the lottery's picks from the last to the first. up: places won, and minus is places lost. drawn: a ball decided it, not the table */
const reveal = (q, order) => q.rows.map((_, i) => { const t = order[i], r = q.rows.find(x => x.t === t); return { k: i + 1, t, place: r.place, up: r.place - i - 1, drawn: q.kind === 'coin' ? i < 2 && q.coin ? 1 : 0 : i < q.drawn ? 1 : 0 }; }).reverse();
root.LOTTERY = { rule, chances, setup, odds, draw, reveal, FLOOR, WEST };
})(typeof window !== 'undefined' ? window : globalThis);
