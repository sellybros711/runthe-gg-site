/* RING CHASERS: THE DRAFT. Who comes out, in what order he is expected to go, and how a club picks. No page in here: it runs in node too. sim.js calls it (load, draft).
   THE MOCK is what everybody reads before the draft. A real class starts from the order it really went in, and the men around one place trade places a little from run to run. An invented class starts from how good he looks:
   what he is and what he could be, through the scouts' noise. It never asks for a true potential, so nothing on a page can give a man away: a great one who really went 41st is down at the bottom of it.
   HOW A CLUB PICKS. A sure thing (data: draft-data.js) goes first, always, whoever picks. Everybody else stands in a tier, a few men the league sees as about as good. A club takes a man from the best tier with somebody in it: the mock
   counts, and so do its thinnest places, whether it is winning (help now) or losing (who he could be), and its own scouts, who see something true and get some of it wrong. Now and then a club reaches, and only for the top of the next tier.
   So nobody slides past the end of his tier, and nobody the league calls a star is there at 8. */
(function (root) {
const LOT = root.LOTTERY, DD = root.DRAFTED, A62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', POS = ['PG', 'SG', 'SF', 'PF', 'C'], num = i => i[0] === 'r' ? +i.slice(1) : -1, at = (s, k) => A62.indexOf(s[k * 2]) * 62 + A62.indexOf(s[k * 2 + 1]), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* where he really went. 0: nobody drafted him. null: not known, or not a real man */
const realPick = i => { const k = num(i); return k < 0 || k >= DD.n || DD.pick[k * 2] === '-' ? null : at(DD.pick, k); }, sureReal = new Set(DD.sure), isSure = i => sureReal.has(num(i));
/* every position he can play: the main one first, then a second, sometimes a third. DATA ONLY: the lineup rules do not ask for it yet. An invented man has what his ratings row says */
const places = m => { const k = num(m.i); if (k < 0 || k >= DD.n) return [m.p, ...(m.also || [])]; const v = at(DD.pos, k), l = [v % 6, (v / 6 | 0) % 6, v / 36 | 0]; return l.filter(Boolean).map(x => POS[x - 1]); };
/* HE CAME OVER LATER. A man drafted in 1987 who first played here in 1989, or a kid who stayed abroad: whoever drafts him in this world gets him at once, a little younger and a little less good (WAIT a year) */
const WAIT = 2, early = (m, y) => !m.made && !!m.dr && m.dr <= y && y < m.first, short = (m, y) => m.first > y && !m.made ? Math.min(8, (m.first - y) * WAIT) : 0;
/* who can be picked in the summer before season y */
const out = (m, y) => m.made ? m.first === y : m.dr === y && m.first >= y && realPick(m.i) > 0;
const TIERS = [3, 4, 6, 8, 10, 12], STAR = 91, GAP = 4.5;   // how many men the league sees as about as good, from the top. STAR, GAP: what makes an invented man a sure thing: how good he looks, and how far ahead of the next one
/* the class in the order it is expected to go. l: the men, as sim.js reads them (flat). It sets rank (his place in the mock), pick (the real one), sure and tier */
function mock(S, y, l) {
  const r = root.SIM.rng(S.seed + ':mock' + y), seen = m => m.pp * .62 + m.o * .38;
  for (const m of l) { const p = realPick(m.i); m.pick = p || undefined; m.sure = isSure(m.i) ? 1 : 0; m.w = p ? p + r.n() * Math.min(3.5, .25 + p * .1) : -seen(m) * 1.0 + r.n() * 1.5; }
  l.sort((a, b) => b.sure - a.sure || a.w - b.w || (a.i < b.i ? -1 : 1)); if (l[1] && !l[0].pick && l[0].pp >= STAR && l[1].w - l[0].w >= GAP) l[0].sure = 1;
  let k = l[0] && l[0].sure ? 1 : 0, t = 1; l.forEach((m, i) => { m.rank = i + 1; delete m.w; m.tier = m.sure ? 0 : 1; }); while (k < l.length) { const n = TIERS[t - 1] || 14; for (let j = 0; j < n && k < l.length; j++) l[k++].tier = t; t++; } return l;
}
/* the clubs of a season that is over, worst record first, as the lottery wants them. T is the final table (S.po.T) */
const PLACE = T => { const cut = root.SIM.cut(); return T.slice().map((x, k) => ({ t: x.me ? 'me' : x.t, W: x.W, L: x.L, in: k < cut ? 1 : 0 })).reverse(); };
/* THE LOTTERY OF THIS SUMMER. It is drawn once and kept in the save (S.lotto = { y, o: the order, was: [[year, the first five], ...] }), and it is seeded, so a reload cannot draw again.
   Hands back { y, kind, drawn, odds: [{ t, h: who holds the pick, place, W, L, n of `of` chances, p: [chance of each pick], first, top4, no1, no5, low }], order: [club...], show: [last pick first: { k, t, h, place, up, drawn }] } */
function lottery(S, T, lite) {
  const y = S.year + 1, clubs = PLACE(T || S.po.T), L = S.lotto || {}, was = (L.was || []).filter(w => w[0] < y), q = LOT.setup(y, clubs, was), same = L.y === y && L.o && L.o.length === clubs.length && clubs.every(c => L.o.includes(c.t)), order = same ? L.o : LOT.draw(q, root.SIM.rng(S.tag + ':lottery')); if (!same) S.lotto = { y, o: order, was: [...was.filter(w => w[0] >= y - 2), [y, order.slice(0, 5)]] };
  if (lite) return { y, order }; const h = t => holder(S, y, t); return { y, kind: q.kind, drawn: q.drawn, odds: LOT.odds(q).map(r => ({ ...r, h: h(r.t) })), order, show: LOT.reveal(q, order).map(r => ({ ...r, h: h(r.t) })) };
}
const holder = (S, y, t) => { const p = S.picks.find(q => q.y === y && q.t === t); return p ? p.h : t; };
/* WHAT A CLUB WANTS. thin: 0 to 1 for each position, the thinnest is 1. win: 1 for the best record, 0 for the worst. eye: how wrong its scouts are, for as long as the club is in the league */
function club(S, t, T) { const X = root.SIM, l = X.clubMen(S, t).sort(X.byO), best = POS.map(p => { const q = l.filter(m => m.p === p); return (q[0] ? q[0].o : 58) * .7 + (q[1] ? q[1].o : 58) * .3; }), o = best.slice().sort((a, b) => a - b), k = T.findIndex(x => x.t === t); return { thin: Object.fromEntries(POS.map((p, i) => [p, 1 - o.indexOf(best[i]) / 4])), win: 1 - k / Math.max(1, T.length - 1), eye: 2.5 + X.rng(S.seed + ':scouts' + t)() * 4 }; }
const ORDER = .55, NEED = 1.1, SEES = .2, REACH = .07;   // a place in the mock, the thinnest position, a point of what its scouts see, and how often a club looks into the next tier
function choose(S, C, left, k, tag) {
  if (left[0].sure || left.length === 1) return left[0]; const r = root.SIM.rng(tag), t = left[0].tier, same = left.filter(m => m.tier === t), l = r() < REACH ? [...same, ...left.filter(m => m.tier === t + 1).slice(0, 2)] : same;
  const now = .2 + C.win * .5, see = m => { const e = root.SIM.rng(S.seed + ':sees' + C.t + m.i).n() * C.eye; return m.o * now + m.pt * (1 - now) + e; }, v = l.map(see), mid = v.reduce((a, b) => a + b, 0) / v.length; let best = null, top = -1e9; l.forEach((m, i) => { const s = -ORDER * i + NEED * C.thin[m.p] + SEES * (v[i] - mid); if (s > top) { top = s; best = m; } }); return best;
}
/* DRAFT NIGHT. Call next() to let the others pick until it is you (at: your pick, 0 when it is over), board() for the best six still there by the mock, take(m) for yours. The same as before there was a lottery */
function draft(S, T) {
  const X = root.SIM, D_ = X.DATA, y = S.year + 1, tag = S.tag + ':draft', slots = lottery(S, T, 1).order.map(t => ({ t, h: holder(S, y, t) })), C = {}; if (S.extra) slots.splice(Math.min((S.extra > 1 ? X.LATE : X.GIFT) - 1, slots.length), 0, { t: 'me', h: 'me', gift: S.extra });
  const D = { y, slots: slots.slice(0, D_.rookies.length), left: D_.rookies.slice(), picks: [], k: 0, mine: 0, at: 0 }; D.mine = D.slots.filter(s => s.h === 'me').length;
  const of = t => C[t] || (C[t] = { t, ...club(S, t, T) });
  D.next = () => { const l = []; while (D.k < D.slots.length && D.slots[D.k].h !== 'me') { const s = D.slots[D.k++], c = of(s.h), m = choose(S, c, D.left, D.k, tag + D.k); c.thin[m.p] = Math.max(0, c.thin[m.p] - .5); D.left.splice(D.left.indexOf(m), 1); S.at[m.i] = s.h; const q = { t: s.h, m, k: D.k, from: s.t }; l.push(q); D.picks.push(q); } D.at = D.k < D.slots.length ? D.k + 1 : 0; return l; };
  const deal = m => X.offer(S, m, D.at); D.board = () => D.left.slice(0, 6).map(deal); D.all = by => (by && root.SCOUT ? root.SCOUT.board(S, by, D.left) : D.left).map(deal);
  D.take = m => { const s = D.slots[D.k++]; const n = X.pick(S, m); if (root.SCOUT) n.seen = root.SCOUT.memo(S, m, D.k); D.left.splice(D.left.findIndex(q => q.i === m.i), 1); D.picks.push({ t: 'me', m: n, k: D.k, from: s.t }); return n; }; return D;
}
root.DRAFT = { realPick, isSure, places, early, short, out, mock, lottery, draft, holder, TIERS, WAIT };
})(typeof window !== 'undefined' ? window : globalThis);
