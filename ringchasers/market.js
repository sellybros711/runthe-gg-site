/* RING CHASERS: FREE AGENCY, all of its rules. No page in here: it runs in node too. sim.js and clubs.js call it.
   THE RULE: a free agent is a man who is on no club in this world (S.at '-'). A man under contract with a club is never offered to anybody. tools/market.mjs fails if one ever is.
   IN THE SEASON the list is the men nobody has a place for, and none of them is over LOW. A better man without a club is signed by a club that needs him before the season starts (clubs.js).
   IN THE SUMMER there are also men whose deals really ended and whose clubs did not keep them. Every one of them has a club that wants him (hold). It runs DAYS days. Each of them chooses on a day of his own, the best ones early (d), and next(S) is the end of a day: whoever chooses that
   day says yes or no to you, or signs with the club that wanted him. What is left gets cheaper (FALL). You may have TALKS offers a summer, and until he has answered you can take one back. Money and places you have offered are kept for him (reserve).
   WHAT HE LOOKS AT (odds): money, winning, his place in the five and the crowd, one of them more than the rest (lean). How good he is counts against you: more clubs want him. The chance is that sum and nothing else, WORDS is what a page may call it, and the page and
   the answer ask the same function. The draw is his own and is kept by the seed (luck), so a better offer never hurts and asking again after a reload is the same answer.
   In the save: S.fd (the day it is, only while the market is open), S.fa (id: { t: the club that wants him, u: the season that deal ends in, W, s: what it won, up: he would start there, pay: what it pays him, d: the day he chooses, o: your offer }), S.talks (offers he has answered),
   S.fn (what the last day brought: mine, gone), S.fs (clubs that lost a man to you), S.let (men you released this season). On a man you signed: m.sworn, you said he starts. keptWord() looks at it when the season is closed. */
(function (root) {
const X = () => root.SIM, WO = () => root.WORLD, C = root.CAREER, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), POS = ['PG', 'SG', 'SF', 'PF', 'C'], byO = (a, b) => b.o - a.o || (a.i < b.i ? -1 : 1);
/* LOW: the best a man can be who has no club once the season is on. In the real file a quarter of the league is at 68 or 69 and under, in every year from 1974 to 2025: the last three men on a bench. Whoever is out of work in January is no better than they are.
   POOL: how many of them there always are, and EACH how many of a position are shown */
const LOW = 68, POOL = 14, EACH = 2;
/* how many good men a page shows of those who really are on the market, by how good they are: [from, to, how many]. The rest sign somewhere before you hear of them */
const SHOW = [[82, 99, 2], [76, 81, 4], [69, 75, 5]], TALKS = 2, FILM$ = 6, DAYS = 4, FALL = [1, .95, .88, .8];
/* what you can offer: [years, times what he asks] */
const DEALS = [[1, 1], [3, 1], [1, 1.25], [3, 1.25]];

/* ---------- THE MEN WITHOUT A CLUB ---------- */
/* made up men who are looking for work, for the years the file has nobody. The id says which one he is and everything else comes from that. He is at the end of a bench at best */
const madeUp = m => /^n[uf]/.test(m.i || m);
function extra(seed, i) { const [y, k] = i.slice(2).split('_').map(Number), r = X().rng(seed + ':' + i), p = k % 5, big = p > 2, e = 3 + Math.floor(r() * 5), o = 59 + Math.floor(r() * 7), up = Math.floor(r() * 4), v = a => clamp(Math.round(o + a + r.n() * 4), 40, 72), q = { t: '', p: POS[p], also: [], o, D: v(2), P: v(big ? -9 : 3), S: v(big ? -8 : 3), I: v(big ? 5 : -7), pts: Math.round((2 + r() * 4) * 10) / 10, a: '' }; return { i, n: X().madeName(r), dr: y - e + 1, col: X().madeCol(r), no: 1 + Math.floor(r() * 54), first: y - e + 1, by: y - 21 - e, made: 1, r: { [y]: q, [y + 2]: { ...q, o: o + up } } }; }
const at = S => Object.keys(S.at).filter(i => S.at[i] === '-' && S.lg[i] && !(S.gone || {})[i] && !(S.fa || {})[i]);
/* a man of the league as a page shows him, with no club on him */
const card = (S, i) => { const m = X().world(S.seed).get(i), q = X().flat(S, m, S.year, S.lg[i]); q.t = ''; return q; };
const well = (S, m) => !C.hurt(S, m.i, S.year, S.stretch || 0, m.age);
/* everybody without a club who could play for you tonight, the best first */
/* nobody's free agent in his first four seasons, whatever happened: a lottery pick, and a man who could be a star */
const prize = m => { const p = m.i[0] === 'r' && root.DRAFT && root.DRAFT.realPick(m.i); return m.y <= 4 && (!!p && p <= 14 || m.pt >= 82); };
const unsigned = S => at(S).map(i => card(S, i)).filter(m => m.o <= LOW && !prize(m) && !root.MOOD.never(S, m.i) && !((S.let || {})[m.i] === S.year) && well(S, m)).sort(byO);
/* one more made up man at this position */
function more(S, p) { for (let k = POS.indexOf(p); ; k += 5) { const i = `nu${S.year}_${k}`; if (i in S.lg || (S.gone || {})[i]) continue; S.lg[i] = X().arrive(S, X().world(S.seed).get(i), S.year); S.at[i] = '-'; return card(S, i); } }
/* THE SEASON A RUN STARTS IN has had no summer, so nobody is out of work yet. These are: men who really were on no club that year and really played again later (nobody who had stopped, and nobody the file does not know about), as good as they were the last time. Low ones only */
function first(S) { for (const m of X().world(S.seed).men) { if (m.i in S.lg || m.r[S.year] || m.first > S.year) continue; if (!Object.keys(m.r).some(y => +y > S.year)) continue; const g = X().arrive(S, m, S.year); if (g[0] > LOW || g[1] > LOW + 6 || C.age(m, S.year) > 34) continue; S.lg[m.i] = g; S.at[m.i] = '-'; } }
/* there are always POOL of them, and EACH at every position */
function stock(S) { let l = at(S).map(i => card(S, i)).filter(m => m.o <= LOW); for (const p of POS) while (l.filter(m => m.p === p).length < EACH) l.push(more(S, p)); for (let k = 0; l.length < POOL; k++) l.push(more(S, POS[k % 5])); }

/* ---------- THE LIST ---------- */
/* what a man may be paid, the least and the most of it, is the league's rule and not his (pay.js) */
const PAY_ = () => root.PAY;
const open = S => !!S.fa, fall = S => FALL[clamp((S.fd || 1) - 1, 0, DAYS - 1)], wants = (S, i) => open(S) ? S.fa[i] : null;
const dressed = (S, m, k) => ({ ...m, f: X().flair(m), en: 100, pop: 0, ask: [1, 3].map(y => X().ask(S, m, y, k)) });
function list(S) { const n = {}, l = []; if (S.fa) for (const i in S.fa) if (!S.gone[i] && S.lg[i]) l.push({ ...dressed(S, card(S, i), fall(S)), fa: 1 }); l.sort(byO); return [...l, ...unsigned(S).filter(m => (n[m.p] = (n[m.p] || 0) + 1) <= EACH).map(m => dressed(S, m))]; }
/* a save from before this rule: whoever is on it and on a club goes, and it gets its men without one */
function check(S) { if (S.n === 1 && !S.wk) { S.wk = 1; first(S); } if (at(S).length < POS.length) stock(S); if (S.offers && S.offers.some(m => !S.gone[m.i] && !madeUp(m) && S.at[m.i] !== '-')) S.offers = list(S); }

/* ---------- THE SUMMER ---------- */
/* clubs.js calls it when every club has done its business. men: who changes clubs as a free agent. The ones you hear of wait for you (S.fa) and are on no club until they choose. Hands back the ones who wait */
function hold(S, men, R, T) {
  const x = X(), r = x.rng(S.tag + ':market'), held = []; S.fa = {}; S.fd = 1; S.talks = 0; S.let = {}; S.fn = null; S.fs = []; for (const [lo, hi, n] of SHOW) held.push(...r.shuf(men.filter(q => q.o >= lo && q.o <= hi && !C.hurt(S, q.i, S.year, 0, q.age) && !prize(card(S, q.i))).sort(byO)).slice(0, n));
  for (const q of held) { const b = x.rng(S.tag + ':bid' + q.i), l = R[q.t].slice().sort(byO), w = T[q.t]; S.fa[q.i] = { t: q.t, u: q.u, W: w ? w.W : null, s: w && w.W + w.L ? w.W / (w.W + w.L) : .3, up: l.indexOf(q) < 5 ? 1 : 0, pay: PAY_().pay(S.year, q.o, card(S, q.i).y, .96 + b() * .2), d: 1 + Math.floor(b() * 3) + (q.o >= 82 ? 0 : q.o >= 76 ? b() < .3 ? 1 : 0 : 1) }; if (q.o >= 82) S.fa[q.i].d = Math.min(2, S.fa[q.i].d); } return held;
}
/* he signs with the club that wanted him */
function gone(S, i) { const f = S.fa[i]; delete S.fa[i]; if (S.gone[i] || !S.lg[i]) return; S.at[i] = f.t; root.TRADE.came(S, i); S.lg[i] = S.lg[i].slice(); S.lg[i][8] = f.u; if (S.lg[i][0] >= WO().NEWS) WO().tell(S, ['s', S.year, 0, '', f.t, [i], S.lg[i][0]]); return f; }
/* the market is over: everybody who is left goes to the club that wanted him, and a club that lost a man to you takes somebody else. The last day closes it, and so does your first practice */
function close(S) { if (!S.fa || S.dry) return; const x = X(); for (const i of Object.keys(S.fa)) gone(S, i); delete S.fa; delete S.fd; for (const t of S.fs || []) { const m = unsigned(S)[0]; if (m) { S.at[m.i] = t; S.lg[m.i] = S.lg[m.i].slice(); S.lg[m.i][8] = S.year; } } delete S.fs; stock(S); x.load(S, 1); S.offers = list(S); }

/* ---------- WHAT HE THINKS OF YOU ---------- */
const LEANS = ['money', 'win', 'role', 'town'], WEIGHT = { money: 1, win: .8, role: .9, town: .5 }, LEANS_ON = 1.7;
const START = -1.4, STAR = [.22, .006], STEEP = 1.5, NEVER = .04, MOST = .95, TOLD = .35, SHOWN = .5, LONG = [.15, .5];   // STAR: every point over 70 costs this much, and from 80 up more and more. TOLD: your word that he starts, when he would anyway. SHOWN: an evening with film. LONG: what three years are worth, to a young man and to one past 30
const lean = (S, i) => root.MOOD.off ? LEANS[Math.floor(X().rng(S.seed + ':lean' + i)() * LEANS.length)] : root.MOOD.lean(i), EVEN = (LEANS_ON + LEANS.length - 1) / LEANS.length;   // his temperament says it (mood.js). One who leans nowhere weighs all of them a little more, so the sum is as large. Switched off, a tool gets the lean there was before moods
/* would he start for you? The rule that puts a new man in the five (SIM.sign does the same) */
let kept = {}; function starts(S, m) { const k = [S.tag, m.i, m.o, S.five, S.roster.map(q => [q.i, q.o, q.en, q.hurt, q.out])].join(); if (kept.k === k) return kept.v; let v = false; X().trial(S, c => { const n = X().join(c, m, 100, 1); v = X().slotIn(c, n).k >= 0; }); kept = { k, v }; return v; }
const lastW = S => { const y = S.years[S.years.length - 1]; return y ? { W: y.W, s: y.W / Math.max(1, y.W + y.L) } : { W: null, s: .2 }; };
/* o: { d: which of DEALS, start: you say he starts, film: you show him film, pay: what was offered on an earlier day }. Hands back { p, w (WORDS), say: the two or three things that count most, why: what counts against you most, pay, yrs, bid } */
function odds(S, m, o = {}) {
  const f = (S.fa || {})[m.i]; if (!f) return null; const [yrs, k] = DEALS[o.d || 0], bid = Math.max(PAY_().low(S.year, m.y), PAY_().neat(f.pay * fall(S))), ask = m.ask[yrs > 1 ? 1 : 0], pay = o.pay || Math.min(PAY_().top(S.year, m.y), PAY_().neat(ask * k)), me = lastW(S), L = lean(S, m.i), first5 = starts(S, m), old = m.age > 30;
  const raw = { money: clamp((pay / bid - 1) / .22, -1.4, 1.4), win: clamp((me.s - f.s) / .25, -1.6, 1.6), role: (first5 || o.start ? 1 : 0) - f.up, town: clamp((S.fans - 13000) / 9000, -1, 1) }, part = {}; for (const q of LEANS) part[q] = raw[q] * WEIGHT[q] * (!L ? EVEN : q === L ? LEANS_ON : 1);
  const star = -STAR[0] * Math.max(0, m.o - 70) - STAR[1] * Math.max(0, m.o - 80) ** 2, sum = START + star + LEANS.reduce((a, q) => a + part[q], 0) + (o.start && first5 ? TOLD : 0) + (o.film ? SHOWN : 0) + (yrs > 1 ? LONG[old ? 1 : 0] : 0), z = 1 / (1 + Math.exp(-STEEP * sum)), mad = root.MOOD.never(S, m.i), p = mad || z < NEVER ? 0 : Math.min(MOST, z);
  const L2 = [...LEANS.map(q => [q, part[q]]), ['star', star]].filter(q => Math.abs(q[1]) > .12).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])), against = L2.filter(q => q[1] < 0)[0];
  return { p, w: word(p), lean: L, say: L2.slice(0, 3).map(([q, v]) => ({ k: q, good: v > 0 })), why: mad ? 'mad' : against ? against[0] : 'close', pay, yrs, bid, more: Math.round((pay / ask - 1) * 100), t: f.t, d: f.d, W: f.W, mine: me.W, first: first5, there: !!f.up };
}
/* the words for a chance: [up to, the word]. They have no hole between them, and tools/market.mjs counts the answers under every one of them */
const WORDS = [[0, 'No chance'], [.25, 'Unlikely'], [.5, 'Maybe'], [.75, 'Good chance'], [1, 'Very likely']], word = p => WORDS.find(w => p <= w[0])[1];
const luck = (S, i) => X().rng(S.tag + ':says' + i)();
/* YOUR OFFERS THAT ARE OUT, and what they keep: money a year, places, film. but: leave this man out */
const outOf = (S, o) => o.out ? X().man(S, o.out) : null, mine = (S, but) => Object.keys(S.fa || {}).filter(i => i !== but && S.fa[i].o);
function reserve(S, but) { const r = { pay: 0, n: 0, film: 0 }; for (const i of mine(S, but)) { const o = S.fa[i].o, w = outOf(S, o); r.pay += o.pay - (w && !w.out ? w.pay : 0); r.n += w ? 0 : 1; r.film += o.film ? FILM$ : 0; } r.pay = Math.max(0, r.pay); return r; }
const left = S => TALKS - (S.talks || 0) - mine(S).length;
/* can he be asked? '' or why not: gone, talks, film, cash (to release a man), place, money. o: { d, start, film, out: a man of yours who goes for him, and only if he says yes } */
function bar(S, m, o) { const f = (S.fa || {})[m.i], x = X(); if (!f || S.gone[m.i]) return 'gone'; if (TALKS - (S.talks || 0) - mine(S, m.i).length < 1) return 'talks'; const R = reserve(S, m.i), q = odds(S, m, o), w = outOf(S, o); if (o.film && S.film - R.film < FILM$) return 'film'; if (o.out && !(w && S.cash >= x.waive$(w) && !mine(S, m.i).some(i => S.fa[i].o.out === o.out))) return 'cash'; if (x.places(S, w ? S.roster.filter(z => z !== w) : null) + R.n >= x.MOST) return 'place'; return q.pay > x.room(S) - R.pay + (w && !w.out ? w.pay : 0) ? 'money' : ''; }
/* MAKE AN OFFER. It lies there until the day he chooses. take: you want it back */
function offer(S, m, o) { if (bar(S, m, o)) return null; const q = odds(S, m, o); S.fa[m.i].o = { d: o.d || 0, pay: q.pay, ...(o.start ? { start: 1 } : {}), ...(o.film ? { film: 1 } : {}), ...(o.out ? { out: o.out } : {}) }; return q; }
const take = (S, i) => { if (S.fa && S.fa[i]) delete S.fa[i].o; };
/* offers that cannot be kept any more: you spent the money, the film or the place on something else. The day cannot end before that is settled */
const broken = S => mine(S).map(i => S.offers.find(m => m.i === i)).filter(m => m && bar(S, m, S.fa[m.i].o));
/* THE END OF A DAY */
function next(S) {
  if (!S.fa) return null; const x = X(), N = { day: S.fd, mine: [], gone: [] }; for (const m of broken(S)) take(S, m.i);
  for (const m of S.offers.filter(m => m.fa && S.fa[m.i] && S.fa[m.i].d <= S.fd)) { const f = S.fa[m.i], o = f.o, row = { i: m.i, n: m.n, p: m.p, also: m.also, o: m.o, y: m.y, age: m.age, t: f.t }; if (!o) { gone(S, m.i); N.gone.push(row); continue; }
    const q = odds(S, m, o), yes = luck(S, m.i) < q.p; S.talks = (S.talks || 0) + 1; if (o.film) root.FILM.spend(S, FILM$); if (!yes) { gone(S, m.i); N.mine.push({ ...row, why: q.why, pay: q.pay, yrs: q.yrs }); continue; }
    delete S.fa[m.i]; S.fs.push(f.t); if (o.out) x.waive(S, o.out); const n = x.join(S, m, q.pay, q.yrs); n.fresh = S.year; if (o.start) n.sworn = S.year; x.slotIn(S, n); N.mine.push({ ...row, yes: 1, pay: q.pay, yrs: q.yrs }); }
  S.fd++; if (S.fd > DAYS) close(S); else { x.load(S, 1); S.offers = list(S); } S.fn = N; return N;
}
/* YOU SAID HE STARTS. He had to be in the five in all but one of the stretches he was fit for. Kept: he trusts you more. Broken: he asks for more next time (SIM.GLAD a step) */
const BROKE = 3; function word_(S) { for (const m of S.roster) if (m.sworn === S.year) { const ok = (m.st || 0) + (m.miss || 0) >= X().GAMES.length - 1; m.glad = clamp((m.glad || 0) + (ok ? 1 : -BROKE), -3, 3); m.sworn = 0; m.lied = ok ? 0 : S.year; m.held = ok ? S.year : 0; } }
root.MARKET = { LOW, POOL, EACH, SHOW, TALKS, FILM$, DAYS, FALL, DEALS, WORDS, LEANS, BROKE, madeUp, extra, unsigned, more, stock, check, open, wants, list, hold, close, odds, starts, lean, reserve, left, bar, offer, take, broken, next, luck, keptWord: word_ };
})(typeof window !== 'undefined' ? window : globalThis);
