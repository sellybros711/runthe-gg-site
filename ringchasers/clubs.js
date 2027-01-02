/* RING CHASERS: THE OTHER CLUBS LIVE. No page in here: it runs in node too. sim.js calls it (nextSeason, openStretch, nextStretch, closeSeason).
   Every club has a GENERAL MANAGER, made up, with a style of his own, and a PLAN that follows from what the club is: its record, how old its best men are, who is coming, and what it pays.
     rebuild   sells men who win now, for kids and picks            rise      young and getting better: keeps its kids, adds a man or two
     contend   among the best: keeps its men, buys help             allin     the best men are old: pays in kids and picks to win while it can
     stuck     neither good nor young: it shuffles, and in the end it tears it down
   A SUMMER (summer): deals run out, clubs keep who they want and can keep. A star hardly ever gets to the market: he stays, or he is traded while his club can still get something for him. Then clubs trade by their plans, then the rest sign where
   they are needed, then every club cuts down to size, and a man nobody has a place for is out of the league. At the DEADLINE a few more trades, contenders buying from clubs that are out of it.
   Nobody gives a club anything: a trade has to be worth about the same to the one who sells and the one who buys (FAIR).
   WHAT A PAGE CAN ASK (WORLD): clubs(S), club(S, t), moves(S, { y, kind, big }), free(S), hurt(S), farewells(S), champs(S), deal(S, id). Data only, never words for a page.
   In the save: S.at (where everybody is, '-' is nowhere), S.lg[id][8] (the season his deal ends in), S.cl (club: [which GM it is, since, plan, since, bad years in a row]), S.mv (what happened), S.wh (champions). */
(function (root) {
const X = () => root.SIM, C = root.CAREER, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), POS = ['PG', 'SG', 'SF', 'PF', 'C'], sum = l => l.reduce((a, b) => a + b, 0);
/* a club that moved or changed its name: the season, the old letters, the new ones */
const HEIR = [[1975, 'KCO', 'KCK'], [1977, 'NYN', 'NJN'], [1978, 'BUF', 'SDC'], [1979, 'NOJ', 'UTA'], [1984, 'SDC', 'LAC'], [1985, 'KCK', 'SAC'], [1997, 'WSB', 'WAS'], [2001, 'VAN', 'MEM'], [2002, 'CHH', 'NOH'], [2005, 'NOH', 'NOK'], [2007, 'NOK', 'NOH'], [2008, 'SEA', 'OKC'], [2012, 'NJN', 'BRK'], [2013, 'NOH', 'NOP'], [2014, 'CHA', 'CHO']];
const heir = (t, y) => { for (const [a, o, n] of HEIR) if (a <= y && t === o) t = n; return t; };
/* how many men a club carries. The real file says 10 in the seventies, 12 or 13 today */
const size = y => y < 2003 ? 10 : y < 2015 ? 11 : 12;

/* THE MEN WHO RUN THEM */
const STYLES = { builder: 'Builds with kids', bold: 'Goes for it', dealer: 'Always trading', saver: 'Watches the money', loyal: 'Sticks with his men', patient: 'Takes his time' }, SK = Object.keys(STYLES);
const GN = 'Arthur Clive Dorothy Edgar Frances Gene Hattie Irwin Jerome Lena Marvin Nadine Otis Pearl Ralph Ruben Saul Selma Ted Vivian Walt Winnie'.split(' '), GL = 'Aldous Bellweather Crandall Dockery Ellsworth Fennimore Grantham Hargrove Kimbrough Lockridge Marbury Nettles Ormond Prewitt Quarles Rademacher Stockwell Tolliver Upchurch Vance Whitcomb Yardley'.split(' ');
const gmOf = (S, t, n) => { const r = X().rng(S.seed + ':gm' + t + n); return { n: r.pick(GN) + ' ' + r.pick(GL), style: SK[Math.floor(r() * SK.length)] }; };
const PLANS = ['rebuild', 'rise', 'contend', 'allin', 'stuck'], NOW = { rebuild: .15, rise: .5, contend: .78, allin: .92, stuck: .6 };   // NOW: how much this season counts against the ones after it

const worth = o => 100 * Math.exp((o - 70) / 9), FAIR = [.9, 1.3], STARS = 85, FACE = 89;   // FACE: the man the club is known for, and it does nearly anything to keep him

/* everybody who is not yours, as the clubs see them: what he is, and what he should be over the three seasons after this */
function people(S) {
  const W = X().world(S.seed), y = S.year, l = []; for (const i in S.lg) { const g = S.lg[i]; if (!g || S.gone[i]) continue; const m = W.get(i), a = C.age(m, y), e = X().seasonOf(m, y), b = X().shown(m, y), q = { o: g[0], y: Math.max(1, e), age: a, p: b.p }, out = X().outlook(q, g[1], 3); l.push({ i, m, g, t: S.at[i] || '', o: g[0], pt: g[1], top: g[7] || g[1], p: b.p, age: a, y: e, late: sum(out) / 3, u: g[8] || 0 }); } return l;
}
/* what a man is worth to a club with this plan. A good one who will be gone soon is worth little to a club that is years away */
const price = (q, plan) => { const w = NOW[plan] == null ? .6 : NOW[plan], old = q.age > 32 ? Math.max(.35, 1 - (q.age - 32) * .1) : 1; return w * worth(q.o) + (1 - w) * worth(q.late) * old + (q.y <= 4 ? (1 - w) * worth(q.pt) * .3 : 0); };
/* payOf: what a man costs ANOTHER club when it builds its roster, in units of LINE. It is not what he is paid (pay.js), and no page shows it. A star costs less here than his real pay, so a good club can keep two of them: on the real curve the best clubs were weaker, and titles came easier to you */
const byO = (a, b) => b.o - a.o || (a.i < b.i ? -1 : 1), strong = l => X().quality(l), payOf = q => X().LINE * Math.exp((q.o - 70) / 11) / 26 * (q.y <= 4 ? .65 : 1);
/* a pick in the first round, by how good the club it comes from should be. far: a year later */
const pickWorth = (rank, n, far) => (60 + 330 * Math.exp(-(n - 1 - rank) / 6)) * (far ? .85 : 1);

/* WHAT A CLUB IS UP TO, from what it is. rank: 0 is the strongest. W: the share of games it won last season */
function planOf(S, t, l, rank, n, W, was, gm, r) {
  const top = l.slice(0, 4), age = sum(top.map(q => q.age * worth(q.o))) / Math.max(1, sum(top.map(q => worth(q.o)))), kids = l.filter(q => q.age <= 24), hope = kids.length ? sum(kids.map(q => worth(q.pt)).sort((a, b) => b - a).slice(0, 3)) : 0, k = rank / n, held = S.year - (was ? was[3] : S.year);
  const good = k < .27 || W > .62 && k < .45; if (good) return age >= 30.3 || gm.style === 'bold' && age > 28.4 ? 'allin' : 'contend'; if (was && was[2] === 'rebuild' && held < 2 && k > .4) return 'rebuild';
  if (hope > 1150 && age < 27.8 || hope > 1500) return k > .8 && age > 25 ? 'rebuild' : 'rise'; if (k > .7 || k > .55 && (age > 30 || gm.style === 'builder')) return 'rebuild'; if (was && was[2] === 'stuck' && held >= 3 && r() < .5) return 'rebuild'; return 'stuck';
}

/* A MOVE, for the papers. kind: trade | sign | retire | out. Trades are kept whole, the rest only for men somebody has heard of (NEWS). Old seasons keep the big ones */
const NEWS = 76, BIG = 87, tell = (S, e) => { (S.mv = S.mv || []).push(e); };
/* [kind, year, when (0: summer, 1: deadline, 2: in the season before it), from, to, ids that go, ids that come back, picks that go back as [year, club], the best rating in it] */
const trade = (S, w, a, b, out, back, picks) => tell(S, ['t', S.year, w, a, b, out.map(q => q.i), back.map(q => q.i), picks.map(p => [p.y, p.t]), Math.max(0, ...out.concat(back).map(q => q.o))]);

/* the summer after season S.year - 1. T: last season's table. Everybody who is not on a club has S.at '-' */
function summer(S, T) {
  const x = X(), y = S.year, r = x.rng(S.tag + ':clubs'), codes = x.codesOf(y), L = people(S), R = {}, pool = [], room = {}; S.cl = S.cl || {}; S.mv = (S.mv || []).filter(e => e[1] >= y - 1 || e[0] === 't' && e[8] >= BIG && e[1] > y - 12);
  for (const k of ['cl', 'cool', 'rival']) for (const t in S[k] || {}) { const h = heir(t, y); if (h !== t) { S[k][h] = S[k][t]; delete S[k][t]; } } for (const p of S.picks) { p.t = heir(p.t, y); p.h = heir(p.h, y); } if (S.foe) S.foe = heir(S.foe, y); if (S.lotto) for (const w of S.lotto.was || []) w[1] = w[1].map(t => heir(t, y));
  const fresh = codes.filter(t => !Object.keys(T).some(o => heir(o, y) === t)), rec = {}, was_ = {}; for (const o in T) { const q = T[o]; rec[heir(o, y)] = q.W + q.L ? q.W / (q.W + q.L) : .5; was_[heir(o, y)] = q; } for (const t of codes) R[t] = [];
  for (const q of L) { q.t = heir(q.t, y); if (!q.t && fresh.includes(x.shown(q.m, y).t) && q.m.first === y) q.t = x.shown(q.m, y).t; if (R[q.t]) R[q.t].push(q); else pool.push(q); if (!q.u) q.u = q.y <= 1 ? y + 3 : firstDeal(S, q.m); }
  const go = (q, t) => { const l = R[q.t]; if (l) l.splice(l.indexOf(q), 1); else pool.splice(pool.indexOf(q), 1); q.t = t; (R[t] || pool).push(q); };
  /* a new club: one man from everybody, past their best eight, until it has a team. Then it is built like the rest */
  for (const t of fresh) { const from = r.shuf(codes.filter(c => !fresh.includes(c))); for (let k = 0; R[t].length < size(y) - 1 && k < from.length * 2; k++) { const q = R[from[k % from.length]].sort(byO).slice(7).filter(q => !C.star(q.o, q.top)).sort((a, b) => price(b, 'rise') - price(a, 'rise'))[0]; if (q) go(q, t); } }
  /* plans, and now and then a new man in the chair */
  const order = codes.slice().sort((a, b) => strong(R[b]) - strong(R[a])), rank = {}, G = {}; order.forEach((t, k) => { rank[t] = k; });
  for (const t of codes) { const l = R[t].sort(byO), was = S.cl[t], c = was ? was.slice() : [0, y, '', y, 0]; c[4] = was ? (rec[t] < .37 ? c[4] + 1 : rec[t] > .5 ? 0 : c[4]) : 0; if (c[4] >= 4 || was && c[1] < y - 3 && r() < (rec[t] < .45 ? .14 : .03)) { c[0]++; c[1] = y; c[4] = 0; tell(S, ['g', y, 0, t, c[0]]); } G[t] = gmOf(S, t, c[0]); const p = planOf(S, t, l, rank[t], codes.length, rec[t] == null ? .3 : rec[t], was, G[t], r); if (p !== c[2]) { c[2] = p; c[3] = y; } S.cl[t] = c; }
  const plan = t => S.cl[t][2], line = x.LINE * 1.08, bill = t => sum(R[t].map(payOf)); for (const t of codes) room[t] = line * (G[t].style === 'saver' ? .92 : plan(t) === 'allin' ? 1.4 : plan(t) === 'contend' ? 1.28 : 1);

  /* DEALS THAT RAN OUT. A star stays, or he is moved before he can go for nothing */
  const restless = [], len = q => q.age > 34 ? 1 : q.age > 31 || q.o < 72 ? 1 + Math.floor(r() * 2) : 2 + Math.floor(r() * 2.6);
  for (const t of codes) for (const q of R[t].slice()) {
    if (q.u >= y) continue; const p = plan(t), wants = price(q, p), rk = R[t].filter(z => z.o > q.o).length, big = q.o >= STARS; if (big) { const stay = { contend: .96, allin: .96, rise: .94, stuck: .88, rebuild: q.age <= 27 ? .93 : .7 }[p] + root.MOOD.stays(S, q, t); if (r() < stay + (q.o >= FACE ? (1 - stay) * .6 : 0)) { q.u = y - 1 + len(q); continue; } if (r() < .86) { q.u = y; restless.push(q); continue; } go(q, ''); q.left = t; continue; }
    const over = Math.max(0, bill(t) / room[t] - 1), fit = rk < 5 ? .7 : rk < 8 ? .46 : .28, w = fit + (G[t].style === 'loyal' ? .12 : 0) + (q.y <= 4 && q.pt > q.o + 3 ? .2 : 0) - over * .9 - (p === 'rebuild' && q.age > 28 ? .3 : 0) - (p !== 'rebuild' && q.o < 66 && q.age > 28 ? .2 : 0); if (r() < w) q.u = y - 1 + len(q); else { go(q, ''); q.left = t; }
  }

  /* TRADES */
  const picksOf = t => [1, 2].map(k => ({ y: y + k, t })).filter(p => !S.picks.some(q => q.y === p.y && q.t === p.t)), pv = p => pickWorth(rank[p.t], codes.length, p.y > y + 1);
  /* nobody is left without a first round pick two summers in a row, the same rule as in trade.js */
  const bare = (b, l) => l.length > 0 && [1, 2].every(k => l.some(p => p.y === y + k && p.t === b) || S.picks.some(p => p.y === y + k && p.t === b && p.h !== b)) && !S.picks.some(p => p.h === b && (p.y === y + 1 || p.y === y + 2) && !l.some(q => q.y === p.y && q.t === p.t));
  /* t gives up q. Who gives the most for him, in men and picks the seller likes, without paying more than he is worth to them */
  const sell = (t, q, w, only) => {
    let best = null; const ask = price(q, plan(t) === 'contend' ? 'stuck' : plan(t)) * .5 + price(q, 'stuck') * .5; for (const b of codes) { if (b === t || only && !only(b)) continue; const p = plan(b), gives = price(q, p), l = R[b].slice().sort(byO), need = l.filter(z => z.p === q.p).slice(0, 1).some(z => z.o >= q.o) ? .85 : 1.08;
      const bits = [...l.filter(z => z.o < q.o - 1 && !(C.star(z.o, z.pt) && z.o >= STARS) && z !== l[0]).map(z => ({ z, v: price(z, plan(t)), c: price(z, p) })), ...picksOf(b).map(k => ({ k, v: pv(k) * (plan(t) === 'rebuild' ? 1.3 : 1), c: pv(k) * (p === 'allin' ? .6 : p === 'contend' ? .75 : 1.1) }))].filter(e => e.v > 25).sort((a, b) => b.v / b.c - a.v / a.c).slice(0, 9);
      for (let m = 1; m < 1 << bits.length; m++) { let v = 0, c = 0, n = 0; for (let k = 0; k < bits.length; k++) if (m >> k & 1) { v += bits[k].v; c += bits[k].c; n++; } if (n > 4 || v < ask * FAIR[0] || v > ask * FAIR[1] || c > gives * need || bare(b, bits.filter((e, k) => m >> k & 1 && e.k).map(e => e.k))) continue; const s = gives * need - c + r() * ask * .25; if (!best || s > best.s) best = { s, b, l: bits.filter((_, k) => m >> k & 1) }; } }
    if (!best) return null; const back = best.l.filter(e => e.z).map(e => e.z), pk = best.l.filter(e => e.k).map(e => e.k); go(q, best.b); for (const z of back) go(z, t); for (const k of pk) S.picks.push({ y: k.y, t: k.t, h: t }); if (q.u <= y) q.u = y - 1 + len(q); trade(S, w, t, best.b, [q], back, pk); return best;
  };
  for (const q of restless.sort(byO)) if (!sell(q.t, q, 0, b => plan(b) !== 'rebuild')) q.u = y - 1 + len(q);   // nobody could pay for him: he stays after all
  for (const t of r.shuf(codes)) { const p = plan(t), d = G[t].style === 'dealer' ? 1.5 : G[t].style === 'patient' || G[t].style === 'loyal' ? .7 : 1; if (p === 'rebuild') { let n = 0; for (const q of R[t].slice().sort(byO).filter(q => q.age >= 27 && q.o >= 74 && (q.o < FACE || q.age >= 31))) if (n < 2 && r() < .42 * d && sell(t, q, 0, b => plan(b) !== 'rebuild')) n++; } else for (let k = 0; k < 2; k++) if (r() < .45 * d) { const l = R[t].slice().sort(byO), q = r.pick(l.slice(p === 'stuck' ? 1 : 3, 9)); if (q && q.o < STARS) sell(t, q, 0); } }

  /* THE MARKET. The best first. He goes where he is needed and can be paid, and a man who can still win something looks at who is winning */
  pool.sort((a, b) => Math.max(b.o, b.late) - Math.max(a.o, a.late) || (a.i < b.i ? -1 : 1)); const n = size(y), left = [], went = [];
  for (const q of pool.slice()) { let best = null; const face = C.star(q.o, q.top) && q.o >= 66; for (const t of codes) { const l = R[t], cut = l.length >= n + 2 && !face; if (cut) continue; const at = l.filter(z => z.p === q.p), better = l.filter(z => z.o > q.o).length, bills = bill(t) + payOf(q), p = plan(t); if (bills > room[t] * 1.03 && q.o > 66 && !face) continue; const s = (l.length < n ? 1.2 : 0) + (at.length < 2 ? .8 : 0) + (at.some(z => z.o > q.o + 2) ? 0 : .7) - better * .06 + (p === 'rebuild' ? (q.age < 26 ? .7 : -.8) : p === 'allin' || p === 'contend' ? (q.age > 27 ? .9 : .3) : .2) + (1 - bills / room[t]) * 1.6 - (q.left === t ? .4 : 0) + r() * .9; if (!best || s > best.s) best = { s, t }; }
    if (!best || best.s < .2 && !face) { left.push(q); continue; } go(q, best.t); q.u = y - 1 + (q.y < 2 && q.age < 25 ? 2 : len(q)); went.push(q); }

  /* DOWN TO SIZE: the least useful go. A club that is short takes who is left */
  for (const t of codes) { const use = q => price(q, plan(t)) * (q.y <= 1 ? 1.4 : 1) + (C.star(q.o, q.top) ? 1e4 : 0) + (R[t].filter(z => z.p === q.p).length < 2 ? 25 : 0); while (R[t].length > n) { const q = R[t].slice().sort((a, b) => use(a) - use(b))[0]; go(q, ''); } }
  pool.sort((a, b) => (b.o + (b.age < 25 ? (b.pt - b.o) * .4 : 0)) - (a.o + (a.age < 25 ? (a.pt - a.o) * .4 : 0))); for (const t of codes.slice().sort((a, b) => R[a].length - R[b].length)) while (R[t].length < n && pool.length) { const has = p => R[t].filter(z => z.p === p).length, thin = POS.slice().sort((a, b) => has(a) - has(b))[0], q = pool.slice(0, 12).find(q => q.p === thin && !has(thin)) || pool[0]; go(q, t); q.u = y; }
  /* nobody over MARKET.LOW is out of work when the season starts: a club puts him in the place of a lesser man */
  const LOW = root.MARKET.LOW; for (const q of pool.filter(q => q.o > LOW && q.age < 36).sort(byO)) { let best = null; for (const t of codes) for (const z of R[t]) if (z.o < q.o && z.o <= LOW && z.y > 1 && (!best || z.o + (z.p === q.p ? 0 : 2) < best.v)) best = { t, z, v: z.o + (z.p === q.p ? 0 : 2) }; if (!best) break; go(best.z, ''); go(q, best.t); q.u = y; }
  /* who changes clubs with his deal over: some of them hear you out first, and are on no club until then (market.js) */
  const held = new Set(root.MARKET.hold(S, went.filter(q => R[q.t]), R, was_)); for (const q of went) if (R[q.t] && !held.has(q) && q.o >= NEWS) tell(S, ['s', y, 0, q.left || '', q.t, [q.i], q.o]);
  /* and who is left waits for a call (free), for a season. After that he is out of the league */
  const wait = pool.filter(q => q.o >= 60 && q.o <= LOW && q.age < 36 && q.wait !== 1 && S.at[q.i] !== '-').slice(0, 14), stay = new Set(wait); for (const q of L) { if (R[q.t]) { if (q.o >= 70 && !held.has(q) && heir(S.at[q.i] || '', y) !== q.t) root.TRADE.came(S, q.i); S.at[q.i] = held.has(q) ? '-' : q.t; q.g[8] = q.u; if (q.g[7] === undefined) q.g[7] = 0; } else if (stay.has(q)) { S.at[q.i] = '-'; q.g[8] = 0; if (q.g[7] === undefined) q.g[7] = 0; } else { S.lg[q.i] = 0; delete S.at[q.i]; if (q.o >= NEWS) tell(S, ['o', y, 0, q.left || '', '', [q.i], q.o]); } } root.MARKET.stock(S);
}
/* the last season of the deal a man had when this world took over (S.wv): a kid is on his first one, and the rest are somewhere in theirs. Seeded, so it need not be kept */
const firstDeal = (S, m) => { const y = S.wv || S.year, e = X().seasonOf(m, y); return e > 0 && e <= 4 ? y + 4 - e : y + Math.floor(X().rng(S.seed + ':ends' + m.i)() * 4); };

/* CLUBS TRADE WITH EACH OTHER in the season too: once in a while (when 0), and most of all at the deadline (when 1). Clubs that are out of it sell to clubs that are in it, and both have to like it by the same numbers you get (TRADE.between). A star never moves this way, not even an old one off a club that tears it down: that one waits for you to call.
   A man you own or a hurt man is never in it, and nobody goes twice in a season */
const SELLS = [[.12, 1], [.8, 4]];   // the chance a club looks for a trade, and the most there are
function deadline(S, when = 1) {
  const x = X(), D = x.DATA, r = x.rng(S.tag + ':deadline' + (when ? '' : S.stretch)), A = root.TRADE, T = Object.keys(D.clubs).map(t => ({ t, w: S.table[t].W / Math.max(1, S.table[t].W + S.table[t].L) })).sort((a, b) => b.w - a.w), n = T.length, [odds, most] = SELLS[when]; let done = 0;
  for (const { t } of r.shuf(T.slice(Math.floor(n * .55)))) { const p = A.plan(S, t); if (done >= most || r() > odds * (p === 'rebuild' ? 1 : .5)) continue; const q = r.shuf(A.theirs(S, t).filter(q => q.age >= 26 && q.o >= 72 && q.o < A.FRANCHISE && !A.status(S, t, q)).slice(0, 6)); let best = null;
    for (const m of q.slice(0, 3)) for (const b of T.slice(0, Math.ceil(n * .45))) { const l = A.theirs(S, b.t).filter(z => !A.status(S, b.t, z) && z.o < m.o), pk = A.picksOf(S, b.t).slice(0, 2); for (const a of [null, ...l]) for (const c of a ? [null, ...l.filter(z => z.i > a.i)] : [null]) for (const k of [null, ...pk]) { const back = [a, c].filter(Boolean), picks = k ? [k] : [], v = A.between(S, t, b.t, m, back, picks); if (v != null && (!best || v > best.v)) best = { v, m, b: b.t, back, picks }; } }
    if (!best) continue; const put = (z, to) => { S.at[z.i] = to; root.TRADE.came(S, z.i); D.men.find(m => m.i === z.i).t = to; }; put(best.m, best.b); for (const z of best.back) put(z, t); for (const k of best.picks) A.hand(S, k, t); trade(S, when ? 1 : 2, t, best.b, [best.m], best.back, best.picks); done++; }
}
/* you released a man somebody can use: the club where he would help most takes him, a small one before a full one */
function claim(S, m) { let best = null; for (const t of Object.keys(X().DATA.clubs)) { const l = X().clubMen(S, t), v = m.o - Math.max(0, ...l.filter(q => q.p === m.p).map(q => q.o)) - Math.max(0, l.length - size(S.year)) * 8; if (!best || v > best.v) best = { t, v }; } S.lg[m.i][8] = S.year; root.TRADE.came(S, m.i); return best.t; }
/* who is hurt right now goes on the men of the season (m.hurt: stretches left, counting this one). Yours are looked after by sim.js */
function fit(S) { const W = X().world(S.seed); for (const m of X().DATA.men) if (!S.gone[m.i]) m.hurt = C.hurt(S, m.i, S.year, S.stretch || 0, m.age || C.age(W.get(m.i), S.year)); }
const crown = S => { const c = S.po && S.po.champ; if (c) (S.wh = S.wh || []).push([S.year, c.me ? 'me' : c.t]); };

/* ---------- WHAT A PAGE CAN ASK ---------- */
const man = (S, i) => { const m = X().world(S.seed).get(i), g = S.lg[i], d = X().DATA.men.find(q => q.i === i); return { i, n: m ? m.n : '', o: d ? d.o : g ? g[0] : 0, p: d ? d.p : m ? X().shown(m, S.year).p : '', age: m ? C.age(m, S.year) : 0, known: m ? C.known(m) : false, t: S.gone[i] ? 'me' : S.at[i] && S.at[i] !== '-' ? S.at[i] : null }; };
/* a club: { t, plan (PLANS), since, gm: { n, style, since }, W, L, age (of its best five), o (OVR), star: a man, hurt: men, picks: { in, out } } */
function club(S, t) { const l = X().clubMen(S, t).sort(byO), c = (S.cl || {})[t] || first(S, t), g = gmOf(S, t, c[0]), f = l.slice(0, 5), T = S.table[t] || { W: 0, L: 0 }; return { t, plan: c[2], since: c[3], gm: { n: g.n, style: g.style, since: c[1] }, W: T.W, L: T.L, age: Math.round(sum(f.map(m => m.age)) / Math.max(1, f.length) * 10) / 10, o: X().overall(S, t).o, star: l[0] ? man(S, l[0].i) : null, hurt: l.filter(m => m.hurt).map(m => m.i), picks: { in: S.picks.filter(p => p.h === t && p.t !== t && p.y > S.year), out: S.picks.filter(p => p.t === t && p.h !== t && p.y > S.year) } }; }
/* before the first summer nobody has written a plan down yet: it is read off the club as it stands */
const first0 = {}; function first(S, t) { const k = S.seed + S.year, codes = Object.keys(X().DATA.clubs); if (first0.k !== k) { const P = people(S), R = {}; for (const c of codes) R[c] = P.filter(q => q.t === c).sort(byO); const o = codes.slice().sort((a, b) => strong(R[b]) - strong(R[a])); first0.k = k; first0.v = Object.fromEntries(codes.map(c => [c, [0, S.year, planOf(S, c, R[c], o.indexOf(c), codes.length, .5, null, gmOf(S, c, 0), () => 1), S.year, 0]])); } return first0.v[t] || [0, S.year, 'stuck', S.year, 0]; }
const clubs = S => Object.keys(X().DATA.clubs).map(t => club(S, t));
/* what happened, newest first: { kind: trade | sign | out | gm | retire, y, when: summer | season | deadline, from, to, men, back, picks: [{ y, t }], o: the best rating in it, big } */
const KIND = { t: 'trade', s: 'sign', o: 'out', g: 'gm', r: 'retire' };
const moves = (S, o = {}) => (S.mv || []).map(e => ({ kind: KIND[e[0]], y: e[1], when: ['summer', 'deadline', 'season'][e[2]], from: e[3], ...(e[0] === 'g' ? { gm: gmOf(S, e[3], e[4]) } : { to: e[4], men: e[5].map(i => man(S, i)), back: e[0] === 't' ? e[6].map(i => man(S, i)) : [], picks: e[0] === 't' ? e[7].map(([y, t]) => ({ y, t })) : [], o: e[0] === 't' ? e[8] : e[6] }) })).map(e => ({ ...e, big: (e.o || 0) >= BIG })).filter(e => (!o.y || e.y === o.y) && (!o.kind || e.kind === o.kind) && (!o.big || e.big)).reverse();
const free = S => Object.keys(S.at).filter(i => S.at[i] === '-' && S.lg[i]).map(i => man(S, i)).sort(byO), out = S => X().DATA.men.filter(m => m.hurt && !S.gone[m.i]).map(m => ({ ...man(S, m.i), hurt: m.hurt })).sort(byO);
/* the stars who said this is their last season */
const farewells = S => Object.keys(S.last || {}).filter(i => S.last[i] === S.year && S.lg[i]).map(i => man(S, i)).sort(byO), champs = S => (S.wh || []).map(([y, t]) => ({ y, t }));
/* seasons left on his deal, this one included */
const left = (S, i) => { const g = S.lg[i], m = X().world(S.seed).get(i); return !g || !m ? 0 : Math.max(1, (g[8] || (X().seasonOf(m, S.year) <= 1 ? S.year + 3 : firstDeal(S, m))) - S.year + 1); };
const planNow = (S, t) => ((S.cl || {})[t] || first(S, t))[2], styleOf = (S, t) => gmOf(S, t, ((S.cl || {})[t] || [0])[0]).style;
root.WORLD = { plan: planNow, style: styleOf, heir, size, summer, deadline, claim, fit, crown, tell, clubs, club, moves, free, hurt: out, farewells, champs, deal: left, man, STYLES, PLANS, BIG, NEWS };
})(typeof window !== 'undefined' ? window : globalThis);
