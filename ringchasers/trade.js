/* RING CHASERS: TRADES, all of their rules. No page in here: it runs in node too. sim.js and clubs.js call it.
   ONE VALUE for everything a club can own (value for a man, pickValue for a pick), and every trade there is goes through see(S, D): one of yours, one they call about, one you put together, and one between two other clubs.
     A MAN      what he will be worth over five seasons, this one first: his rating now and where the career model takes him (SIM.outlook), towards the best his own club sees in him. Good is worth far more than decent (T), and at LOW he is worth nothing, because
                anybody can sign one of those. While his deal runs his club has him for sure. After that it may lose him (HOLD). A deal under what he is worth is worth something, and one over it takes away: a bad deal is worth less than nothing
     A PICK     the men who go there, by the same sum. Where it falls: how good its club is, through the odds of the lottery. Next summer's class is one people have seen. Later ones are an average class, and a pick a year away is worth a little less (WAIT)
   WHAT A CLUB THINKS OF IT is its plan (WHEN): a club that wins counts this season, a club that rebuilds counts the ones to come. Its GM leans a little, and every GM is a little wrong about every man (EYE).
   WHAT IT ASKS is more than what it is worth: a little for any man (EDGE), a lot for a star (STAR), and for the men a club is built on far more than anybody pays on a normal day (DEAR). Some are not for sale at all (never): just drafted high, or just come in.
   A GIFT (gift): the star prices are there so that nobody buys a star with less than a star. They never stand in the way of a better man. Man for man at least as good and clearly more on the table, and every club says yes, whatever it is after.
   WHAT IT TAKES: a pile is not a star. The best thing on the table counts in full, the next one less, and so on (PILE).
   THE RULES of a trade (rules): the money fits (BAND), both have a legal roster, nobody is without a first round pick two summers in a row, picks go AHEAD years ahead, and nothing after the deadline.
   All money in here is a share of the cap, never an amount.
   HIS ANSWER (offer): you put an offer to their GM, and he says yes, comes back with a changed one he would take as it stands (counter), or says no and why. A rule in the way is never a lack of interest: when he likes it he puts the rule right himself.
   HIS PATIENCE (PATIENCE, by his style): a poor offer costs some, an insult more, a near one next to nothing and a broken rule nothing at all. He says so before the last one. Then he is gone until the next stretch.
   A trade is D = { t: the club, give: [your men], picks: [your picks], get: [their men], back: [their picks] }. A pick is { y: the summer, t: whose it was }.
   In the save: S.picks (every pick that moved, and all of yours: { y, t, h: who has it }), S.came (men who came to their club this season), S.dealt (your trades: { y, t, got, gave }), S.sore (clubs you got the better of: { club: [the season, how much more they ask] }),
   S.talk (this stretch: { at, c: { club: patience used }, w: [clubs that warned you], g: [GMs who left] }) */
(function (root) {
const X = () => root.SIM, W = () => root.WORLD, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sum = l => l.reduce((a, b) => a + b, 0), byO = (a, b) => b.o - a.o || (a.i < b.i ? -1 : 1);

/* ---------- WHAT IT IS WORTH ---------- */
const LOW = 67, UP = 9, worth = o => 100 * Math.exp((o - 70) / UP), T = o => Math.max(0, worth(o) - worth(LOW));
/* how much each of the five seasons counts, by plan. even: nobody's plan, what the league would say */
const WHEN = { allin: [.6, .2, .1, .06, .04], contend: [.48, .22, .13, .1, .07], stuck: [.32, .25, .19, .14, .1], rise: [.24, .24, .21, .17, .14], rebuild: [.1, .18, .23, .25, .24], even: [.3, .24, .19, .15, .12] };
const HOLD = .6, OLD = 35, LAST = .55, HURT = .5;       // after his deal, and every season past OLD. HURT: what is left of this season
const MONEY = [1500, 800], KID = 4;                      // what the whole cap is worth, in the same points: on a bad deal, and on a good one
const EYE = .05, LEAN = .06, NEED = .08, RELIEF = 300, SPARE = .025;   // RELIEF: what a smaller payroll is worth to a club that wants one, for the whole cap. SPARE: the share of the cap it counts at most, or NEED of what he asks for if that is more, like any other want. It counted a tenth of the cap, and that alone bought good men for nothing
const LEANS = { builder: m => m.y <= KID ? 1 : -1, bold: m => m.o >= 78 ? 1 : 0, dealer: () => .5, saver: (m, s) => s > .1 ? -1 : 0, loyal: () => 0, patient: m => m.age <= 25 ? 1 : 0 };
/* pay as a share of the cap, and what a man this good is paid for the same */
const unit = S => X().LINE * X().dear(S), shareOf = (S, m) => (m.pay || 0) / unit(S), fair = o => Math.min(.35, X().market(o) / X().LINE);
/* how good his club thinks he can get. They know their own. Yours they judge by what everybody can see */
const eyes = m => m.mine ? Math.max(m.o, m.pp || m.o) : Math.max(m.o, m.pt || m.o);
/* m needs a deal on him (SIM.deal gives their men one). how: { w: a row of WHEN, pot: another best than his club sees } */
function value(S, m, how = {}) {
  const w = how.w || WHEN.even, pot = how.pot || eyes(m), q = { ...m, y: Math.max(1, m.y) }, l = [m.o, ...X().outlook(q, pot, 4)], pay = shareOf(S, m), last = (S.last || {})[m.i] === S.year ? 1 : 5; let v = 0;
  for (let k = 0; k < last; k++) { const old = Math.max(0, (m.age || 25) + k - OLD), on = k < (m.yrs || 1), g = T(l[k]) * (on ? 1 : HOLD) * Math.pow(LAST, k ? old : 0) * (!k && m.hurt ? HURT : 1), d = on ? fair(l[k]) - pay : 0; v += w[k] * (g + d * MONEY[d < 0 ? 0 : 1]); } return v;
}
/* A PICK. CURVE: what an average class is worth at each place, by the sum above (tools/trade.mjs makes it again and holds it) */
const AHEAD = 4, CURVE = [[180, 3.5], [165, 25]], WAIT = .9, slotValue = k => sum(CURVE.map(([a, b]) => a * Math.exp(-(k - 1) / b))), PLAN = { allin: .6, contend: .75, stuck: 1, rise: 1, rebuild: 1.2, even: 1 };
/* where every club's own next pick falls: [[the chance of each place], ...] by club, from how good the clubs are now and the real lottery. Kept until something changes */
let odds_ = {}; function odds(S) {
  const x = X(), key = [S.seed, S.tag, S.stretch, S.moves, S.roster.length, x.payroll(S), S.phase].join(); if (odds_.key === key) return odds_.v; const codes = Object.keys(x.DATA.clubs), cut = x.cut(), l = [...codes.map(t => ({ t, q: x.clubQ(S, t) })), { t: 'me', q: x.quality(S.roster.filter(m => !m.out)) }].sort((a, b) => a.q - b.q), n = l.length;
  const clubs = l.map((c, k) => ({ t: c.t, W: 20 + k * 2, in: k >= n - cut ? 1 : 0 })), was = ((S.lotto || {}).was || []).filter(w => w[0] <= S.year), v = Object.fromEntries(l.map((c, k) => [c.t, Array.from({ length: n }, (_, i) => i === k ? 1 : 0)])); for (const r of root.LOTTERY.odds(root.LOTTERY.setup(S.year + 1, clubs, was))) v[r.t] = r.p; odds_ = { key, v }; return v;
}
/* the class people have seen: the average one, deeper or thinner by how good its first DEEP men look, and a sure thing at the top is worth what he is */
const DEEP = 12; let class_ = {}; function classOf(S) { const x = X(), l = x.DATA.rookies, key = S.seed + S.year + l.length; if (class_.key === key) return class_.v; const look = (m, k) => Math.max(8, value(S, { ...m, y: 1, pay: x.rookiePay(S, k + 1), yrs: 4 }, { pot: m.pp })), n = Math.min(DEEP, l.length), f = n ? clamp(sum(l.slice(0, n).map(look)) / sum(Array.from({ length: n }, (_, k) => slotValue(k + 1))), .75, 1.35) : 1, v = l.map((_, k) => slotValue(k + 1) * f); if (l[0] && l[0].sure) v[0] = Math.max(v[0], look(l[0], 0)); class_ = { key, v }; return v; }
/* where it should fall, 1 is the first. For a page */
const placeOf = (S, p) => { const n = Object.keys(X().DATA.clubs).length + 1, o = (odds(S)[p.t] || []).reduce((a, q, k) => a + q * (k + 1), 0) || n / 2, far = clamp((p.y - S.year - 1) * .3, 0, .9); return clamp(Math.round(o * (1 - far) + (n + 1) / 2 * far), 1, n); };
function pickValue(S, p, plan) {
  const d = p.y - S.year - 1, o = odds(S)[p.t] || [], n = o.length || 24, C = d ? null : classOf(S), at = k => C ? C[k] || 8 : slotValue(k + 1), far = clamp(d * .3, 0, .9), any = sum(Array.from({ length: n }, (_, k) => at(k))) / n; return (sum(o.map((q, k) => q * at(k))) * (1 - far) + any * far) * Math.pow(WAIT, d) * (PLAN[plan] || 1);
}

/* a search asks the same thing a thousand times: what a club is and thinks is kept until something moves */
let memo_ = {}; const memo = (k, f) => (S, t, m) => { const key = S.seed + S.tag + S.stretch + S.phase + '.' + (S.moves || 0) + '.' + (S.came || []).length; if (memo_.key !== key) memo_ = { key, v: {} }; const i = m ? [k, t, m.i, m.o, m.pt, m.pp, m.pay, m.yrs, m.hurt || 0].join() : k + t; return i in memo_.v ? memo_.v[i] : memo_.v[i] = f(S, t, m); };

/* ---------- WHO HAS WHAT ---------- */
const plan = memo('plan', (S, t) => W().plan(S, t)), style = memo('style', (S, t) => W().style(S, t)), men = (S, t) => X().clubMen(S, t).sort(byO), deal = (S, m) => X().deal(S, m);
/* the picks a club has, soonest first. Only yours are all in S.picks: another club's own pick is there once it has moved */
function picksOf(S, t) { const l = []; for (let k = 1; k <= AHEAD; k++) { const y = S.year + k; if (!S.picks.some(p => p.y === y && p.t === t)) l.push({ y, t }); for (const p of S.picks) if (p.y === y && p.h === t) l.push({ y, t: p.t }); } return l; }
const hand = (S, p, to) => { const q = S.picks.find(q => q.y === p.y && q.t === p.t); if (q) q.h = to; else S.picks.push({ y: p.y, t: p.t, h: to }); }, fill = S => { for (let k = 1; k <= AHEAD; k++) if (!S.picks.some(p => p.t === 'me' && p.y === S.year + k)) S.picks.push({ y: S.year + k, t: 'me', h: 'me' }); };
const came = (S, i) => { S.came = S.came || []; if (!S.came.includes(i)) S.came.push(i); };

/* ---------- WHO IS FOR SALE ---------- */
/* never: not for anything. dear: the men a club is built on, only for far more than they are worth. Else nothing.
   A club that is tearing it down does sell its old star */
const FRANCHISE = 86, FACE = 89, PRIZE = 14, SURE = 5, status = memo('status', (S, t, m) => {
  const pick = m.i[0] === 'r' && root.DRAFT.realPick(m.i) || 0, high = pick > 0 && pick <= PRIZE || !pick && eyes(m) >= 82;
  if ((S.came || []).includes(m.i) || m.y <= 2 && high) return 'never'; if (plan(S, t) === 'rebuild' && m.age >= 30) return ''; const best = men(S, t)[0]; return m.o >= FRANCHISE || best && best.i === m.i && m.o >= 78 || m.y <= KID && (eyes(m) >= 84 || pick > 0 && pick <= SURE) ? 'dear' : '';
});

/* ---------- WHAT ONE CLUB THINKS ---------- */
/* what a club is after right now, the same all stretch: now, kids, wages, or a position. Its plan says most of it */
const wantOf = memo('want', (S, t) => { const r = X().rng(S.tag + ':wants' + S.stretch + t), p = plan(S, t), l = men(S, t).slice(0, 8), P = X().SPOTS, best = k => (l.find(m => m.p === k) || { o: 50 }).o, thin = P.slice().sort((a, b) => best(a) - best(b))[0], x = r(); return p === 'allin' ? x < .75 ? 'now' : thin : p === 'contend' ? x < .55 ? 'now' : thin : p === 'rebuild' ? x < .8 ? 'kids' : 'wages' : p === 'rise' ? x < .4 ? 'kids' : thin : x < .5 ? thin : x < .8 ? 'wages' : 'now'; });
const lean = (S, t, m) => { const f = LEANS[style(S, t)]; return 1 + (f ? LEAN * f(m, shareOf(S, m)) : 0) + EYE * (X().rng(S.seed + ':gmeye' + t + m.i)() * 2 - 1); };
const both = (S, t, m) => value(S, m, { w: WHEN[plan(S, t)] }) * .5 + value(S, m) * .5;
/* a man of somebody else, to this club. A club that is tearing it down takes no old man on a big deal */
const refuses = (S, t, m) => plan(S, t) === 'rebuild' && m.age >= 30 && m.yrs > 1 && shareOf(S, m) > .06;
function toThem_(S, t, m) { const l = men(S, t), at = l.find(q => q.p === m.p), v = both(S, t, m) * lean(S, t, m), want = wantOf(S, t); return v <= 0 ? v : v * (at && at.o > m.o + 1 ? 1 - NEED * .5 : !at || at.o < m.o - 2 ? 1 + NEED * .5 : 1) * (want === m.p ? 1 + NEED : 1); }
const toThem = memo('to', toThem_);
const pickTo = (S, q, plan) => pickValue(S, q, plan) * .5 + pickValue(S, q) * .5;
/* what it asks for one of its own */
const EDGE = 1.12, STAR = 74, STEEP = .1, DEAR = 2.2, THROW = 6;
const starTax = m => 1 + STEEP * Math.max(0, m.o - STAR), asks_ = memo('ask', (S, t, m) => { const v = both(S, t, m) * lean(S, t, m); return v <= 0 ? v : Math.max(THROW, v * starTax(m) * (status(S, t, m) === 'dear' ? DEAR : 1)); });
/* a man counts less the more there are of them. What is worth less than nothing counts in full */
const PILE = [1, .8, .6, .45, .3, .2], pile = l => { const up = l.filter(v => v > 0).sort((a, b) => b - a); return sum(up.map((v, k) => v * (PILE[k] || .1))) + sum(l.filter(v => v <= 0)); };
/* A GIFT. GIFT: how much more there has to be on the table, by what the league and this club's own plan say, half and half, with no price on top. BULK: the same when he gives up more men than he gets, and the best of them all comes to him */
const GIFT = 1.08, BULK = 1.7;
function gift(S, D) {
  const { t } = D, g = (D.give || []).slice().sort(byO), h = (D.get || []).slice().sort(byO); if (!h.length || !g.length || g[0].o < h[0].o) return false; const v = m => both(S, t, m), a = sum(g.map(v)) + sum((D.picks || []).map(p => pickTo(S, p, plan(S, t)))), b = sum(h.map(v)) + sum((D.back || []).map(p => pickTo(S, p, plan(S, t)))); if (a >= b && h.every((m, k) => g[k] && g[k].o > m.o && g[k].age <= m.age && v(g[k]) >= v(m))) return true; /* better and no older, man for man: nothing to think about */ if (a < Math.max(b * GIFT, b + 1)) return false;
  return h.every((m, k) => g[k] && g[k].o >= m.o && v(g[k]) >= v(m)) || a >= b * BULK && v(g[0]) >= v(h[0]);
}
/* what makes a club ask more of you: it lost a trade to you, you put it out last year or it is chasing the same thing, it has just traded with you */
const FOE = .12, AGAIN = .08, SORE = [.25, .4], SORE_Y = 2;
const more = (S, t) => { const s = (S.sore || {})[t]; return 1 + (s && S.year - s[0] < SORE_Y ? s[1] : 0) + (rival(S, t) ? FOE : 0) + ((S.cool || {})[t] === S.year ? AGAIN : 0); }, rival = memo('rival', (S, t) => { if (S.foe === t) return true; const R = X().clubRank(S), k = R.indexOf(t), me = R.filter(c => X().clubQ(S, c) > X().myQ(S)).length; return k < 4 && me < 4; });

/* ---------- THE RULES ---------- */
/* BAND: over the cap after the trade, a club takes back at most this much of the pay it sends, and SLACK of a cap on top. LEAST, theirs: the fewest men they may be left with */
const BAND = 1.25, SLACK = .02, LEAST = 9, billOf = memo('bill', (S, t) => sum(men(S, t).map(m => deal(S, m).pay))), pays = l => sum(l.map(m => m.pay || 0));
const most = (S, out) => Math.round(pays(out) * BAND + SLACK * unit(S));
/* the most pay you may take back for these men: what fits under the cap, or the band */
const mayTake = (S, out) => Math.max(most(S, out), X().room(S) + pays(out));
const count = memo('count', (S, t) => men(S, t).length), same = (p, q) => p.y === q.y && p.t === q.t, inRow = (S, t, lose, win) => { const l = picksOf(S, t).filter(p => !lose.some(q => same(p, q))).concat(win); if (!lose.length) return 0; for (let k = 1; k < AHEAD; k++) if (!l.some(p => p.y === S.year + k) && !l.some(p => p.y === S.year + k + 1)) return S.year + k; return 0; };
/* the least more pay a side has to send, so that what it takes (inn for out) fits: under the cap, or inside the band. Rounded up the way a page shows it */
const sendMore = (S, inn, out, free) => { const v = Math.max(1, Math.min((inn - out * BAND - SLACK * unit(S)) / BAND, inn - out - free)), u = Math.pow(10, Math.max(0, String(Math.ceil(v)).length - 3)) * (v > 1000 ? 5 : 1); return Math.ceil(v / u) * u; };
/* everything that stands in the way, the first one first: [{ k: closed, moves, fresh, guest, never, big, pay, few, many, row, empty, who: me or the club, m, n, fix: how much more pay has to come from the side that sends too little }] */
function rules(S, D) {
  const x = X(), L = [], { t } = D, give = D.give || [], get = D.get || [], pk = D.picks || [], bk = D.back || []; if (S.off || S.phase === 'over' || S.stretch >= x.DEADLINE) L.push({ k: 'closed' }); else if ((S.moves || 0) >= x.TRADES) L.push({ k: 'moves' });
  for (const m of give) { if (m.fresh === S.year) L.push({ k: 'fresh', m }); if (m.fill || m.for || m.out) L.push({ k: 'guest', m }); if (refuses(S, t, m) && !gift(S, D)) L.push({ k: 'big', m, who: t }); } for (const m of get) { if (status(S, t, m) === 'never') L.push({ k: 'never', m, who: t }); if (m.hurt) L.push({ k: 'hurt', m, who: t }); }
  const a = pays(give), b = pays(get); if (x.payroll(S) - a + b > x.lineOf(S) && b > most(S, give)) L.push({ k: 'pay', who: 'me', n: b - Math.max(most(S, give), x.room(S) + a), fix: sendMore(S, b, a, x.room(S)) }); const line = unit(S); if (billOf(S, t) - b + a > line && a > most(S, get)) L.push({ k: 'pay', who: t, n: a - Math.max(most(S, get), line - billOf(S, t) + b), fix: sendMore(S, a, b, line - billOf(S, t)) });
  const l = S.roster.filter(m => !give.includes(m)), n = x.places(S, l) + get.length, now = x.places(S), h = count(S, t), h1 = h - get.length + give.length; if (n > x.MOST) L.push({ k: 'many', who: 'me', n: n - x.MOST }); if (n < x.START && n < now) L.push({ k: 'few', who: 'me', n: x.START - n }); if (h1 > x.MOST) L.push({ k: 'many', who: t, n: h1 - x.MOST }); if (h1 < LEAST && h1 < h) L.push({ k: 'few', who: t, n: LEAST - h1 });
  const y1 = inRow(S, 'me', pk, bk), y2 = inRow(S, t, bk, pk); if (y1) L.push({ k: 'row', who: 'me', n: y1 }); if (y2) L.push({ k: 'row', who: t, n: y2 }); if (![give, get, pk, bk].some(q => q.length)) L.push({ k: 'empty' }); return L;
}

/* ---------- HOW THEIR GM SEES IT ---------- */
/* { got, need, r (got for need), mood: cold | warm | close | yes, no: the rules that stop it, why: one reason in a word, ok: it can be done }. ok needs both: nothing against the rules, and at least what he asks for */
const GIVEN = 1.3, MOOD = [[1, 'yes'], [.82, 'close'], [.5, 'warm'], [-1e9, 'cold']];
function see(S, D, no) {
  const { t } = D, give = D.give || [], get = D.get || [], pk = D.picks || [], bk = D.back || [], p = plan(S, t), want = wantOf(S, t); no = no || rules(S, D);
  const gm = give.map(m => toThem(S, t, m)), gp = pk.map(q => pickTo(S, q, p) * (want === 'kids' ? 1.05 : 1)), am = get.map(m => asks_(S, t, m)), ap = bk.map(q => Math.max(pickTo(S, q, p), pickValue(S, q)) * EDGE), wish = Math.max(0, sum(am) + sum(ap)), save = want === 'wages' ? Math.min(clamp((pays(get) - pays(give)) / unit(S), 0, .1) * RELIEF, Math.max(SPARE * RELIEF, NEED * wish)) : 0;
  const got = pile([...gm, ...gp]) + save, ask = sum(am) + sum(ap), need = ask > 0 ? ask * EDGE * more(S, t) : ask, r0 = need > 1 ? got / need : got >= need && give.length + pk.length + get.length + bk.length ? 2 : 0, r = r0 < GIVEN && gift(S, D) ? GIVEN : r0, mood = MOOD.find(q => r >= q[0])[1], ok = !no.length && r >= 1;
  return { got, need, r, mood, no, ok, plan: p, want, why: why(S, D, { mood, gm, gp, am, r, p, want, got, need }) };
}
/* the one thing that would help the most, or what he likes about it. A page has the words */
function why(S, D, q) {
  const give = D.give || [], get = D.get || [], n = give.length + (D.picks || []).length, star = get.slice().sort(byO)[0], bad = give.find((m, k) => q.gm[k] < -4); if (q.mood === 'yes') return { k: bad ? 'even so' : 'likes' }; if (!n) return { k: 'nothing' }; if (star && status(S, D.t, star) === 'dear' && q.r < .82) return { k: 'dear', m: star }; if (bad) return { k: 'deal', m: bad };
  const top = Math.max(0, ...q.gm, ...q.gp); if (n > 2 && top < q.need * .45) return { k: 'pile' }; if (star && star.o >= 82 && q.r < .82) return { k: 'star', m: star }; const old = give.filter(m => m.y > KID), kid = give.filter(m => m.y <= KID); if (q.p === 'rebuild' && old.length && !kid.length && !(D.picks || []).length) return { k: 'later' }; if ((q.p === 'contend' || q.p === 'allin') && !old.length) return { k: 'now' };
  if (q.r < .95 && more(S, D.t) > 1 + FOE) return { k: (S.sore || {})[D.t] ? 'sore' : 'rival' }; return { k: q.mood === 'close' ? 'little' : 'more' };
}

/* TWO OTHER CLUBS: t gives m to b, for men and picks of b. How much both gain, or null when one of them would not do it or a rule is in the way. The seller lets him go because it is out of it, so it asks what he is worth to it, star tax and all, and no edge */
function between(S, t, b, m, back, picks) {
  if (!back.length && !picks.length) return null; const ask = asks_(S, t, m), got = pile([...back.map(z => toThem(S, t, z)), ...picks.map(p => pickTo(S, p, plan(S, t)))]); if (ask <= 0 || got < ask || got > ask * 1.35) return null; const win = toThem(S, b, m), lose = sum(back.map(z => Math.max(THROW, both(S, b, z)))) + sum(picks.map(p => pickTo(S, p, plan(S, b)))); if (win * starTax(m) < lose * 1.02) return null;
  const cap = unit(S), a = m.pay || 0, c = pays(back), n = count(S, b) + 1 - back.length, h = count(S, t) - 1 + back.length, over = (club, out, inn) => billOf(S, club) - out + inn > cap && inn > out * BAND + SLACK * cap; if (over(b, c, a) || over(t, a, c) || n < LEAST || n > X().MOST || h < LEAST || h > X().MOST || inRow(S, b, picks, [])) return null; return got / ask + win * starTax(m) / Math.max(1, lose);
}

/* ---------- LOOKING FOR A TRADE ---------- */
/* yours that may go, and their men you may ask about (with a deal on them) */
const mine = S => S.roster.filter(m => !m.out && !m.fill && !m.for && m.fresh !== S.year), theirs = memo('theirs', (S, t) => men(S, t).map(m => deal(S, m)).filter(m => !m.hurt && status(S, t, m) !== 'never'));
/* what it costs you, as the league sees it: what a search tries to keep small */
const costs = (S, D) => sum((D.give || []).map(m => Math.max(4, value(S, m)))) + sum((D.picks || []).map(p => pickValue(S, p)));
/* the least of yours that makes him say yes. most: how many things. more: a test of your own. Hands back { give, picks } or null */
function least(S, D, n, test) {
  const have = [...mine(S).filter(m => !(D.give || []).includes(m)).map(m => ({ m, v: toThem(S, D.t, m), c: Math.max(4, value(S, m)) })), ...picksOf(S, 'me').filter(p => !(D.picks || []).some(q => same(p, q))).map(p => ({ p, v: pickTo(S, p, plan(S, D.t)), c: pickValue(S, p) }))].filter(b => b.v > 3 || b.m && b.m.pay).sort((a, b) => b.v - a.v).slice(0, 20); let best = null;
  const need = see(S, D, []), gap = need.need - need.got; const go = (from, l) => { if (l.length) { const c = sum(l.map(b => b.c)); if ((!best || c < best.c) && sum(l.map(b => Math.max(0, b.v))) >= gap * .8) { const give = [...(D.give || []), ...l.filter(b => b.m).map(b => b.m)], picks = [...(D.picks || []), ...l.filter(b => b.p).map(b => b.p)]; if ((!test || test(give, picks)) && see(S, { ...D, give, picks }, []).r >= 1 && !rules(S, { ...D, give, picks }).length) best = { c, give, picks, add: l.map(b => b.m || b.p) }; } } if (l.length < n) for (let k = from; k < have.length; k++) go(k + 1, [...l, have[k]]); }; go(0, []); return best;
}
/* WHAT HE COMES BACK WITH: a whole trade he would make as it stands, and the rules allow. { D, add: [what was not there], off: [what is gone], kind: money | men | row | add | other | less }, or null
   He likes it but a rule is in the way: the smallest change that puts it right, and out of his own pocket before yours. He asks for nothing more.
   It is near: the least more of yours. Then another man of his for what you put up. Then the same without one of his things. Too far off (NEAR), and he has nothing to say */
const NEAR = .5, SOFT = ['pay', 'few', 'many', 'row'], OTHER = 8, ids = l => new Set(l.map(z => z.i || z.y + z.t)), all4 = D => [...D.give, ...D.picks, ...D.get, ...D.back], clean = D => ({ t: D.t, give: D.give || [], picks: D.picks || [], get: D.get || [], back: D.back || [] });
function counter(S, D, q) {
  D = clean(D); q = q || see(S, D); const { t } = D, p = plan(S, t); if (q.ok || q.r < NEAR || !D.get.length && !D.back.length || q.no.some(z => !SOFT.includes(z.k))) return null;
  const back_ = (E, kind) => { if (!E) return null; const a = ids(all4(D)), b = ids(all4(E)); return { D: E, kind, add: all4(E).filter(z => !a.has(z.i || z.y + z.t)), off: all4(D).filter(z => !b.has(z.i || z.y + z.t)) }; }, ok = E => E.give.length + E.picks.length && E.get.length + E.back.length && see(S, E).ok, free = theirs(S, t).filter(m => !D.get.some(h => h.i === m.i) && !status(S, t, m)), my = mine(S).filter(m => !D.give.includes(m)), ask = m => asks_(S, t, m);
  /* one change: [what it costs him, is it more of yours, the trade after it] */
  const less = (l, k) => l.filter((_, i) => i !== k), M = [...free.map(m => [Math.max(0, ask(m)), 0, E => ({ ...E, get: [...E.get, m] })]), ...my.map(m => [Math.max(0, -toThem(S, t, m)), 1, E => ({ ...E, give: [...E.give, m] })]), ...(D.give.length + D.picks.length > 1 ? [...D.give.map(m => [Math.max(0, toThem(S, t, m)), 0, E => ({ ...E, give: E.give.filter(z => z !== m) })]), ...D.picks.map(k => [pickTo(S, k, p), 0, E => ({ ...E, picks: E.picks.filter(z => z !== k) })])] : []),
    ...D.picks.flatMap(k => picksOf(S, 'me').filter(z => !D.picks.some(c => same(c, z))).map(z => [Math.max(0, pickTo(S, k, p) - pickTo(S, z, p)), 0, E => ({ ...E, picks: [...E.picks.filter(c => c !== k), z] })])), ...(D.back.length && D.get.length + D.back.length > 1 ? D.back.map(k => [0, 1, E => ({ ...E, back: E.back.filter(z => z !== k) })]) : [])].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const fix = () => { const one = M.find(m => ok(m[2](D))); if (one && !one[1]) return one[2](D); let best = one ? { s: 1e5 + one[0], E: one[2](D) } : null; const L = [...M.filter(m => !m[1]).slice(0, 26), ...M.filter(m => m[1]).slice(0, 16)]; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const s = (L[i][1] + L[j][1]) * 1e5 + L[i][0] + L[j][0] + 20; if (best && s >= best.s) continue; const E = L[j][2](L[i][2](D)); if (ids(all4(E)).size === all4(E).length && ok(E)) best = { s, E }; } return best && best.E; };
  const rule = q.no[0] && q.no[0].k, kind = { pay: 'money', few: 'men', many: 'men', row: 'row' }[rule]; if (q.r >= 1) return back_(fix(), kind);
  const c = least(S, D, 2); if (c) return back_({ ...D, give: c.give, picks: c.picks }, 'add'); if (rule) { const E = fix(); if (E) return back_(E, kind); }
  const top = D.get.slice().sort(byO)[0], rest = D.get.filter(m => m !== top); if (top) { const l = free.filter(m => m.o >= top.o - OTHER && m.o < top.o + 1).map(m => ({ m, s: value(S, m) * (m.p === top.p ? 1.3 : 1) })).sort((a, b) => b.s - a.s); for (const { m } of l) { const E = { ...D, get: [m, ...rest] }; if (ok(E)) return back_(E, 'other'); } }
  if (D.get.length + D.back.length > 1) for (const E of [...D.back.map((_, i) => ({ ...D, back: less(D.back, i) })), ...D.get.map((m, i) => [m.o, i]).sort((a, b) => a[0] - b[0]).map(([, i]) => ({ ...D, get: less(D.get, i) }))]) if (ok(E)) return back_(E, 'less'); return null;
}
/* HIS PATIENCE. COST: what an offer takes of it, by how near it was (r). LAST: what is left when he says that the next poor one is the last */
const PATIENCE = { builder: 4, bold: 4, dealer: 6, saver: 5, loyal: 4, patient: 6 }, COST = [[.82, 0], [.5, .5], [.25, 1], [-1e9, 2]], LAST_ = 1;
const talks = S => { const at = S.n + '.' + S.stretch; return S.talk && S.talk.at === at ? S.talk : { at, c: {}, w: [], g: [] }; }, patience = (S, t) => { const q = talks(S), of = PATIENCE[style(S, t)] || 4, gone = q.g.includes(t); return { of, left: gone ? 0 : of - (q.c[t] || 0), gone, warned: q.w.includes(t) }; };
/* what he would say, and nothing changes. k: yes | counter | no. why: { k, m }, the one true reason. hard: a rule that stops you before he is asked */
function answer(S, D) {
  D = clean(D); const q = see(S, D), hard = q.no.find(z => z.k !== 'big' && !SOFT.includes(z.k)); if (hard) return { k: 'no', hard, q, cost: 0, why: { k: 'hard' } }; if (q.ok) return { k: 'yes', q, cost: 0, D, why: q.why }; const big = q.no.find(z => z.k === 'big'), cost = COST.find(c => q.r >= c[0])[1]; if (big) return { k: 'no', q, cost: 0, why: { k: 'old', m: big.m } };
  const c = counter(S, D, q), soft = q.no[0], kind = soft && { pay: 'money', few: 'men', many: 'men', row: 'row' }[soft.k]; if (c) return { k: 'counter', q, cost, ...c, why: { k: 'c ' + c.kind, m: c.kind === 'other' ? c.add[0] : c.kind === 'less' ? c.off[0] : null } }; return { k: 'no', q, cost, why: q.r >= 1 ? { k: 'no ' + kind } : q.why };
}
/* THE OFFER IS MADE. The same, and it costs what it costs: this is in the save. k may be walk: he had enough, and he had said so. warn: he says so now */
function offer(S, D) {
  const P = patience(S, D.t); if (P.gone) return { k: 'walk', why: { k: 'walk' }, left: 0, of: P.of }; const A = answer(S, D); if (A.hard) return A; const T_ = S.talk = talks(S), t = D.t; let used = (T_.c[t] || 0) + A.cost;
  if (A.cost && used >= P.of) { if (P.warned && A.k === 'no') { T_.c[t] = P.of; T_.g.push(t); return { ...A, k: 'walk', why: { k: 'walk' }, left: 0, of: P.of }; } used = P.of - .5; } T_.c[t] = used; const left = P.of - used, warn = A.cost > 0 && left <= LAST_ && !P.warned; if (warn) T_.w.push(t); return { ...A, left, of: P.of, warn };
}

/* ---------- IT IS DONE ---------- */
/* what a trade leaves behind, called by SIM.swap */
function done(S, D) { const g = m => m.i; S.dealt = (S.dealt || []).filter(d => d.y > S.year - 2); S.dealt.push({ y: S.year, t: D.t, got: [...D.get.map(g), ...D.back.map(p => p.y + p.t)], gave: [...D.give.map(g), ...D.picks.map(p => p.y + p.t)] }); for (const m of D.give) came(S, m.i); }
/* A YEAR LATER everybody can see who won it. A club you got the better of asks more of you for SORE_Y seasons */
function summer(S) {
  S.came = []; S.sore = S.sore || {}; for (const t in S.sore) if (S.year - S.sore[t][0] >= SORE_Y) delete S.sore[t];
  const now = i => { const m = S.roster.find(q => q.i === i), g = S.lg[i]; return m ? T(m.o) : g ? T(g[0]) : /^\d{4}/.test(i) ? slotValue(12) : 0; }; for (const d of S.dealt || []) if (d.y === S.year - 1 && !d.t.startsWith('?')) { const a = sum(d.got.map(now)), b = sum(d.gave.map(now)); if (a > b * 1.4 + 60) S.sore[W().heir(d.t, S.year)] = [S.year, clamp((a - b) / Math.max(120, a) * .6, .1, SORE[1])]; } fill(S);
}
root.TRADE = { value, pickValue, pickTo, slotValue, placeOf, classOf, odds, plan, style, picksOf, hand, fill, came, status, wantOf, toThem, asks: asks_, starTax, pile, more, rival, rules, see, mine, theirs, costs, least, counter, answer, offer, patience, gift, PATIENCE, SOFT, between, done, summer, mayTake, unit, shareOf, fair, eyes, T, WHEN, AHEAD, BAND, SLACK, LEAST, CURVE, FRANCHISE, FACE, KID, SORE_Y, EDGE };
})(typeof window !== 'undefined' ? window : globalThis);
