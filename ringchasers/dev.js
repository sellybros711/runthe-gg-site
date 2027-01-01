/* RING CHASERS: THE DEVELOPMENT TEAM, the rules. Its page is dev-page.js. It runs without a page too (tools/bot.js, tools/dev.mjs).
   A young man can be sent down for a whole season. It is a trade, not a gift:
     he gives up   every game and every practice with you. He cannot be traded or released while he is down
     you get       his place among the fifteen, and half his pay. He grows like a starter in the summer (PLAYS: a stretch down counts as that many started), without what the gym gives a man who is here. The range on what he could reach narrows with every stretch (NARROW)
   WHO      in his first YEARS seasons, healthy, here on a deal of his own. MOST of them at once. TEN fit men and somebody for every position have to stay
   WHEN     from the summer until the first practice. One chance to call him back: before stretch BACK + 1, the halfway point. In the summer he is back by himself
   A man who is down stays in S.roster with m.out = 1, which is what keeps him out of practice, games, trades and the lineup everywhere. What is his own is m.dev = { y the season, k stretches done, l his line in each, r his range the day he went, back: 1 when you called him back },
   and m.dk, how many stretches he was ever down: the range only ever gets smaller with it. S.down: rookies you chose to send on draft night, before there is a place to send them from. They go when the year turns (summer, below) */
(function (root) {
/* THE NAME, the owner's. NAME on a key, a chip or a tight line, LONG where it is explained or there is room. One edit changes it everywhere. Both read after "the" */
const NAME = 'Dev Squad', LONG = 'Development squad';
const MOST = 2, YEARS = 3, PAID = .5, NARROW = .7, PLAYS = 1, BACK = 2;
const X = () => root.SIM, man = (S, i) => S.roster.find(m => m.i === i), down = m => !!(m.out && m.dev), men = S => S.roster.filter(down), chosen = S => (S.down || []).filter(i => man(S, i)), left = S => MOST - men(S).length;
/* what he is paid, of the deal he has. Full pay again the day he is back */
const share = m => Math.round(m.pay * PAID / 5) * 5, pay = m => m.out ? down(m) ? share(m) : 0 : m.pay || 0;
/* stretches of this season he played down there */
const played = (S, m) => m.dev && m.dev.y === S.year ? m.dev.k : 0, minutes = (S, m) => (m.st || 0) + PLAYS * played(S, m), narrow = m => Math.pow(NARROW, m.dk || 0);
const early = S => S.phase === 'plan' && !S.stretch && !S.hist.length, half = S => S.phase === 'plan' && S.stretch === BACK && S.hist.length === BACK;
/* why he cannot go, as a word for the page. '' when he can. Who is too old for it is not asked about anywhere */
const young = m => m.y > 0 && m.y <= YEARS && !m.for && !m.fill;
function no(S, m) {
  if (!m || m.out || !young(m)) return 'old'; if (!early(S)) return 'late'; if (m.hurt) return 'hurt'; if (left(S) < 1) return 'full'; if (S.promise && S.promise.d && S.promise.d.m === m.i) return 'word'; if (Object.values(S.fa || {}).some(f => f.o && f.o.out === m.i)) return 'offer';
  const C = { ...S, roster: S.roster.filter(q => q !== m) }, fit = C.roster.filter(X().fit).length; if (fit < X().START) return 'few'; const was = X().gaps(S); return X().gaps(C).some(g => !was.some(q => q.k === g.k)) ? 'gap' : '';
}
/* in a trial (S.dry) the man himself is left alone */
const own = (S, m) => { if (!S.dry) return m; const c = { ...m, dev: m.dev && { ...m.dev } }; S.roster[S.roster.indexOf(m)] = c; return c; };
const go = (S, m) => { const p = X().pot(S, m); m.out = 1; m.dev = { y: S.year, k: 0, l: [], r: [p.lo, p.hi] }; delete m.mn; };
function send(S, id) { const m = man(S, id); if (no(S, m)) return false; go(S, own(S, m)); X().mend(S); return true; }
/* back in the middle of the season, for good. He needs one of the fifteen places */
const noBack = (S, m) => !m || !down(m) ? 'here' : !half(S) ? 'late' : X().places(S) >= X().MOST ? 'place' : '';
function recall(S, id) { let m = man(S, id); if (noBack(S, m)) return false; m = own(S, m); m.out = 0; m.en = 100; m.dev.back = 1; X().slotIn(S, m); return true; }

/* ONE STRETCH DOWN THERE (closeStretch in sim.js). His line is made up by the game out of his own ratings, for a league a step below: a good scorer scores more there than he would here. Nobody really played these games, and the page says so */
const POS = ['PG', 'SG', 'SF', 'PF', 'C'];
function stretch(S, m) {
  if (!down(m)) return; const r = X().rng(S.tag + ':down' + S.stretch + m.i), k = POS.indexOf(m.p), u = (v, lo, hi) => Math.max(0, lo + (hi - lo) * Math.max(0, v - 40) / 50 + r.n() * (hi - lo) * .07), one = v => Math.round(v * 10) / 10;
  m.dev.l.push([X().GAMES[S.stretch], one(u(m.S * .6 + m.I * .4, 5, 27)), one(u(m.I, 2 + k * .5, 6 + k * 2)), one(u(m.P, 1, 10 - k * 1.5))]); m.dev.k++; m.dk = (m.dk || 0) + 1; m.en = 100;
}
/* the season so far: [games, points, rebounds, assists] a game. null before the first one */
const line = m => { const l = m.dev ? m.dev.l : [], g = l.reduce((a, q) => a + q[0], 0); return g ? [g, ...[1, 2, 3].map(j => Math.round(l.reduce((a, q) => a + q[0] * q[j], 0) / g * 10) / 10)] : null; };

/* DRAFT NIGHT. He is not yours to send before the year turns, so the choice waits in S.down */
const may = (S, i) => S.phase === 'over' && (S.rookies || []).includes(i) && !chosen(S).includes(i) && chosen(S).length < MOST;
const choose = (S, i) => may(S, i) && !!(S.down = [...chosen(S), i]), unchoose = (S, i) => { S.down = chosen(S).filter(q => q !== i); };
/* the year has turned and everybody is back (turn in sim.js). The chosen go now, before anybody is let go for want of a place. spare: who may be let go for that. Not a man who has just spent a season down */
function summer(S) { for (const i of chosen(S)) { const m = man(S, i); if (young(m) && !m.hurt && left(S) > 0) go(S, m); } delete S.down; }
const spare = (S, m) => !m.out && !(m.dev && m.dev.y === S.year - 1);

/* THE OTHER CLUBS do the same with the same rule: the MOST youngest men past the eighth, in their first YEARS seasons, grow like a starter of theirs. rank: who is which on his club. season: which one it is for him */
function theirs(men, rank, season) { const by = {}, on = new Set(); for (const m of men) { const e = season(m); if (X().DATA.clubs[m.t] && rank[m.i] > 8 && e > 0 && e <= YEARS) (by[m.t] = by[m.t] || []).push([e, -m.o, m.i]); } for (const t in by) for (const q of by[t].sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, MOST)) on.add(q[2]); return on; }
root.DEV = { NAME, LONG, MOST, YEARS, PAID, NARROW, PLAYS, BACK, down, men, left, share, pay, played, minutes, narrow, early, half, young, no, send, noBack, recall, stretch, line, may, choose, unchoose, chosen, summer, spare, theirs };
})(typeof window !== 'undefined' ? window : globalThis);
