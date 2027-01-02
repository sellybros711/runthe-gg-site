/* RING CHASERS: THE BOOKS. Where the cash went, and where it is going. No page in here: it runs in node too.
   CASH is what the club has in the bank. The CAP is a limit on what players are paid. They are two things, and nothing in here ever adds one to the other.
   Whoever moves cash calls BOOKS.put(S, kind, how much, name). Cash that moved without it is found (rest) and shown as Other, so the page always adds up.
   In the save: S.led = { y the season, at0 cash on its first day, sum: { kind: total }, t: ticket money by stretch, c: cash at the end of each, log: what has happened since the last stretch ended }.
   The forecast plays the stretches that are left with the rules of the game itself: SIM.gateOf for tickets, SIM.bills for costs, today's players, staff, fans and price */
(function (root) {
const X = () => root.SIM, KEEP = 12;
/* every kind of money there is. In: what comes in. What it is called on a page is in money.js */
const IN = ['gate', 'food', 'league', 'season', 'playoffs', 'title', 'loan', 'prize'], OUT = ['pay', 'tax', 'staff', 'run', 'build', 'fee', 'rub', 'release', 'back', 'held', 'doors'];
const fresh = S => ({ y: S.year, at0: S.cash, sum: {}, t: [], c: [], log: [] });
/* a save from before there were books: what its stretches brought and cost is in its own record. The bills were one number then */
function old(S) { const L = fresh(S), h = S.hist || []; let net = 0; for (const q of h) { L.t.push(q.gate); for (const [k, v] of [['gate', q.gate - (q.food || 0)], ['food', q.food || 0], ['league', q.tv || 0], ['loan', q.topup || 0], ['bills', -q.wages]]) if (v) { L.sum[k] = (L.sum[k] || 0) + v; net += v; } } L.at0 = S.cash - net; return L; }
const of = S => !S.led || S.led.y !== S.year ? S.led = old(S) : S.led, copy = L => L && { ...L, sum: { ...L.sum }, t: L.t.slice(), c: (L.c || []).slice(), log: L.log.slice() };
/* cash moves. v: in is more than nothing, out is less */
function put(S, k, v, who) { v = Math.round(v); const L = of(S); S.cash += v; if (!v) return; L.sum[k] = (L.sum[k] || 0) + v; L.log.push({ k, v, ...(who ? { who } : {}) }); if (L.log.length > KEEP) L.log.shift(); }
/* a stretch is over: its lines become one, and it is the first thing that happened since last time */
function stretch(S, V) { const L = of(S), B = V.bill; L.log = []; put(S, 'gate', V.gate - (V.food || 0)); put(S, 'food', V.food || 0); put(S, 'league', V.tv); for (const k in B) put(S, k, -B[k]); L.t.push(V.gate); L.log = [{ k: 'stretch', v: V.gate + V.tv - V.wages, n: (S.stretch || 0) + 1 }]; }
/* ...and what is in the bank when everything is paid */
const mark = S => { of(S).c.push(S.cash); };
/* a new season: the books are opened again */
const open = S => { S.led = fresh(S); };
/* the season so far: { start, now, in: [[kind, v]], out: [[kind, v]], ins, outs }, each side the biggest first */
function season(S) {
  const L = of(S), a = Object.entries(L.sum), rest = S.cash - L.at0 - a.reduce((t, q) => t + q[1], 0); if (Math.abs(rest) >= 1) a.push(['other', rest]);
  const side = s => a.filter(q => q[1] * s > 0).map(([k, v]) => [k, Math.abs(v)]).sort((p, q) => q[1] - p[1]), i = side(1), o = side(-1), sum = l => l.reduce((t, q) => t + q[1], 0); return { start: L.at0, now: S.cash, in: i, out: o, ins: sum(i), outs: sum(o), t: L.t.slice() };
}
/* what changed it since the last stretch ended, the biggest first */
const since = (S, n) => of(S).log.slice().sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, n || 3);
/* THE FORECAST: every stretch still to play, [{ k, in, out, cash }], as if nobody does anything. The fans come and go as a team this good should have them (SIM.fansIn), and it wins as many big nights in a row as it should: those sell tickets. tools/money.mjs says whether it leans. broke: the first one that ends with nothing, end: what is left in April, low: the least there is on the way.
   A stretch that ends under the least a club may hold (FLOOR$) is one the league has to lend for, so that is what running out means */
function ahead(S) {
  const x = X(), l = [], done = (S.hist || []).length; let cash = S.cash, broke = null, fans = S.fans, run = S.streak || 0; if (S.phase === 'over') return { l, end: cash, low: cash, broke }; const out = x.bills(S), cost = Object.values(out).reduce((a, b) => a + b, 0);
  const lead = x.leadOf(S), win = x.winsAt(lead); for (let k = done; k < x.GAMES.length; k++) { const C = { ...S, fans }, inn = x.gateOf(C, k, run) + x.leaguePay(S); cash += inn - cost; if (cash < x.floorOf(S) && broke == null) broke = k; l.push({ k, in: inn, out: cost, cash }); fans = Math.max(1500, fans + x.fansIn(C, k, lead)); run = Math.min(4, win * (run + 1)); }
  return { l, end: cash, low: Math.min(S.cash, ...l.map(q => q.cash)), broke };
}
/* what would help, each one worked out by doing it to a copy: { k, v: what it is worth by April, m or j: who }. The most first */
function fixes(S) {
  const x = X(), F = ahead(S), L = [], left = F.l.length, was = F.end, put_ = (k, C, more) => { const v = ahead(C).end - was; if (v > 0) L.push({ k, v, ...more }); }; if (!left) return L;
  if (S.tix < 2) put_('tix', { ...S, tix: 2 });
  for (const j of ['trainer', 'teacher', 'scouts']) if (S.staff[j]) put_('staff', { ...S, staff: { ...S.staff, [j]: null } }, { j });
  const men = S.roster.filter(m => !m.out && !m.for && !S.five.includes(m.i)).sort((a, b) => b.pay - a.pay)[0]; if (men && x.tradeOpen(S)) put_('trade', { ...S, roster: S.roster.filter(m => m !== men) }, { m: men.i });
  const best = {}; for (const q of L.sort((a, b) => b.v - a.v)) if (!best[q.k]) best[q.k] = q; return Object.values(best).slice(0, 3);
}
root.BOOKS = { IN, OUT, of, copy, put, stretch, mark, open, season, since, ahead, fixes };
})(typeof window !== 'undefined' ? window : globalThis);
