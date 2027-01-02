/* RING CHASERS: TEMPERAMENTS AND MOODS, all of their rules. No page in here: it runs in node too. The pages are mood-page.js.
   A TEMPERAMENT is made up by the game. It comes from the man's id and nothing else (type), so he has the same one in every run and every save, and nobody is given one by hand. It never says anything about a real man, and the page says so.
   A MOOD is Unhappy, Restless, Content or Happy (-2 to 1). It moves only when a stretch ends (stretch), when a season ends (season), when he signs a new deal (signed), and in the summer when what it was about is over (tidy). Every one but Content has a reason (why), and the reason is a fact the engine holds.
   WHAT A MOOD DOES. Nothing on the court and nothing to how he grows. It moves what he asks for when his deal ends (PAYS), and a man who is Unhappy about what YOU did to him, the bench or a broken word, may not sign again (refuses, MINE). What he wants most is what he looks for as a free agent (lean, for market.js).
     Other clubs' men have moods by the same wants, worked out from their club's record and never saved (theirs). clubs.js asks for them when a star's deal ends. Nothing in here lowers the price of anybody.
   HE ASKS OUT (S.mood.ask): one of your best TOP men who just became Unhappy, once a season at most. You trade him, give him your word, or tell him to wait. No answer is the same as wait. Your word is watched here (promised).
   In the save. On a man: m.md (his mood), m.mw (why: [what, a number or a name]), m.sat (stretches in a row he did not start and should have), m.mt (who he teaches), m.mb (who teaches him), m.nv (you broke your word when he asked out, so he leaves when his deal ends). On the run: S.mood = { news: who changed when the last stretch or season ended, ask: see open_, no: who would not sign again }. A man or a run without them is Content */
(function (root) {
const X = () => root.SIM, byO = (a, b) => b.o - a.o || (a.i < b.i ? -1 : 1), last = n => n.replace(/^\S+ /, '');
/* how many in a hundred are each. lean: what he looks for first as a free agent (market.js). None: he weighs everything the same */
const TYPES = {
  comp: { n: 'Competitor', w: 18, lean: 'win', want: 'To win' }, pro: { n: 'Professional', w: 18, lean: 'money', want: 'Fair pay' }, show: { n: 'Showman', w: 14, lean: 'town', want: 'The playoffs and big crowds' },
  work: { n: 'Workhorse', w: 12, lean: 'role', want: 'To start' }, quiet: { n: 'Quiet worker', w: 12, lean: 'role', want: `${root.ROLES.WORD.A} that fits him` }, mate: { n: 'Team man', w: 13, want: 'Good company' }, home: { n: 'Homebody', w: 13, want: 'To stay with one club' } };
const MOODS = { '-2': 'Unhappy', '-1': 'Restless', 0: 'Content', 1: 'Happy' }, off = () => !!root.MOOD.off;
const types = {}; function type(i) { if (types[i]) return types[i]; let v = X().rng('temper:' + i)() * 100; for (const k in TYPES) { v -= TYPES[k].w; if (v < 0) return types[i] = k; } return types[i] = 'home'; }
const lean = i => TYPES[type(i)].lean || null, guest = m => !!(m.fill || m.for), v_ = m => m.md || 0;
/* OLDER: a Team man teaches from this season of his career on. TOP: whose asking out is heard. STAR: who minds losing as much as a Competitor does */
const OLDER = 8, TOP = 3, STAR = 82, PUPIL = 4;
/* after how many stretches on the bench he is Restless, and MORE of them makes him Unhappy */
const SIT = { work: 2, comp: 3, show: 3, pro: 3, quiet: 4, mate: 4, home: 4 }, MORE = 2;
/* losing seasons in a row, and seasons without the playoffs: [Restless, Unhappy]. Only the ones he was here for count */
const LOSE = { most: [3, 5], first: [2, 3] }, DRY = [2, 4], WINS = .6, HOME = 4, UNDER = [.6, .4], REG = 74;
/* what his mood does to what he asks for, and how likely a man who is Unhappy about one of MINE does not sign again. Losing is not one of them: a new club loses for years, and when its best men left for it, it went on losing (3.6 wins a season and a third of the titles by tools/bot.js, 60 runs) */
const PAYS = { '-2': 1.06, '-1': 1.03, 0: 1, 1: .98 }, NO = .5, NO_HOME = .25, MINE = ['bench', 'lied'];

/* ---------- WHY ---------- */
/* in a few words. Every one of them is held beside the run by tools/mood.mjs */
const num = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] || String(n);
const SAY = {
  bench: w => `No start in ${num(w[1])} stretches.`, lied: () => 'You broke your word to him.', friend: w => `Wanted ${w[1]} to stay.`, lose: w => `${num(w[1])[0].toUpperCase() + num(w[1]).slice(1)} losing seasons in a row.`, dry: w => `No playoffs in ${num(w[1])} seasons.`, pay: () => 'Paid far less than others this good.', role: () => `His ${root.ROLES.WORD.one} doesn\'t fit him.`,
  title: w => `Won the title here in ${w[1]}.`, kept: () => 'You kept your word to him.', win: w => `The club won ${w[2]} games in ${w[1]}.`, big: w => `Made the playoffs in ${w[1]}.`, teach: w => `Teaches ${w[1]}.`, home: (w, m) => `${num(m.with || 1)[0].toUpperCase() + String(num(m.with || 1)).slice(1)} seasons with this club.`, starts: w => `Started ${w[2]} of 4 stretches in ${w[1]}.`, fits: () => `Good at his ${root.ROLES.WORD.one}.`, deal: () => 'Signed a new deal here.' };
const why = m => m.mw && v_(m) && SAY[m.mw[0]] ? SAY[m.mw[0]](m.mw, m) : '';
const want = m => type(m.i) === 'mate' && m.y >= OLDER ? 'A young man to teach' : TYPES[type(m.i)].want;
const M_ = S => S.mood = S.mood || { news: [] };
/* the only place a mood changes */
function put(S, m, v, w) { const was = v_(m); if (v) { m.md = v; m.mw = w; } else { delete m.md; delete m.mw; } if (was !== v && S) M_(S).news.push({ i: m.i, v, was, k: w ? w[0] : '' }); }

/* ---------- WHAT THE ENGINE KNOWS ---------- */
const mine = S => S.roster.filter(m => !m.out && !guest(m)), best = (S, n) => mine(S).sort(byO).slice(0, n);
/* he should start: among your five best, and better than somebody who does */
const should = (S, m) => best(S, 5).includes(m) && S.five.some(i => { const q = X().man(S, i); return q && q.o < m.o; });
/* how long it has gone on, this season included: only seasons he was here for */
const run = (S, m, now, f) => { let n = now ? 1 : 0; if (n) for (let k = S.years.length - 1; k >= 0 && f(S.years[k]); k--) n++; return Math.min(n, Math.max(1, m.with || 1), now ? 99 : 0); };
/* paid against what a man this good and this long in the league may be paid (pay.js), so nobody is upset at the league's own limit */
const poor = (S, m) => m.yrs > 1 && m.y > 4 && m.o >= REG ? m.pay / root.PAY.pay(S.year, m.o, m.y) : 1;
const fits = (S, m) => !m.ro || !root.ROLES || root.ROLES.fit(m, m.ro, S.year) > 0, good = m => !!m.ro && !!root.ROLES && root.ROLES.level(m) >= 2;
/* WHO TEACHES WHOM: a Team man late in his career and the most promising kid nobody else has. It is a word on a page and no more: nobody grows by it */
function pairs(S) { const l = S.roster.filter(m => !guest(m)), by = i => l.find(q => q.i === i); for (const m of l) { if (m.mt && !(by(m.mt) && by(m.mt).y <= PUPIL)) delete m.mt; if (m.mb && !(m.y <= PUPIL && by(m.mb) && by(m.mb).mt === m.i)) delete m.mb; } for (const m of l.filter(m => type(m.i) === 'mate' && m.y >= OLDER && !m.mt && !m.out).sort(byO)) { const k = l.filter(q => q.y <= PUPIL && !q.mb && !q.out).sort((a, b) => (b.pp || b.o) - (a.pp || a.o) || byO(a, b))[0]; if (k) { m.mt = k.i; k.mb = m.i; } } }
/* is what it was about still so? */
const still = (S, m) => { const k = (m.mw || [])[0]; return k === 'pay' ? poor(S, m) < UNDER[0] : k === 'role' ? !fits(S, m) : k === 'fits' ? good(m) : k === 'teach' ? !!m.mt && last((X().man(S, m.mt) || { n: '' }).n) === m.mw[1] : true; };

/* THE PLAYOFFS BEGIN (openPost): the season that was just played can be the end of it. Nobody's page says "No playoffs in two seasons" while the club is in them, or counts losing seasons after a good one. made: is the club in */
function spring(S, made) { if (off() || S.dry) return; for (const m of S.roster) { const k = (m.mw || [])[0]; if (k === 'lose' && S.W >= S.L || k === 'dry' && made) put(S, m, 0); } }
/* A MAN WHO IS DOWN with the development team gets no new mood, but what is over is over for him too: nobody down there is benched */
const away = (S, m) => { m.sat = 0; if ((m.mw || [])[0] === 'bench') put(S, m, 0); };

/* ---------- WHEN IT MOVES ---------- */
/* THE END OF A STRETCH, before anybody new is hurt (closeStretch in sim.js) */
function stretch(S) {
  if (off() || S.dry) return; M_(S).news = []; const gone = i => i && !X().man(S, i) && S.lg[i] ? last((X().world(S.seed).get(i) || { n: '' }).n) : '';
  for (const m of S.roster) { if (m.out) away(S, m); if (guest(m) || m.out) continue; const t = SIT[type(m.i)], on = S.five.includes(m.i); if (on) m.sat = 0; else if (!m.hurt) m.sat = should(S, m) ? (m.sat || 0) + 1 : 0; const pal = gone(m.mt) || gone(m.mb), k = (m.mw || [])[0];
    if (m.sat >= t + MORE) put(S, m, -2, ['bench', m.sat]); else if (m.sat >= t && v_(m) > -2) put(S, m, -1, ['bench', m.sat]); else if (k === 'bench' && m.sat < t) put(S, m, 0); else if (pal && v_(m) > -1) put(S, m, -1, ['friend', pal]); else if (!still(S, m)) put(S, m, 0); }
  pairs(S); promised(S); open_(S);
}
/* THE END OF A SEASON, when it is known who won it and how your word was kept (closeSeason) */
function season(S) {
  if (off() || S.dry) return; M_(S).news = []; const po = S.po, n = S.W + S.L, title = !!po.champ.me, made = !!po.made, lost = S.W < S.L; for (const m of S.roster) { if (m.out && !guest(m) && /^(lose|dry)$/.test((m.mw || [])[0])) /* he is down: one more of the same (spring took it away if it was not) */ m.mw = [m.mw[0], m.mw[1] + 1]; if (guest(m) || m.out) continue; const t = type(m.i), st = m.st || 0, was = v_(m), k = (m.mw || [])[0];
    const lose = run(S, m, lost, y => y.W < y.L), dry = run(S, m, !made, y => !y.made), L = t === 'comp' || m.o >= STAR && t !== 'home' ? LOSE.first : LOSE.most, under = t === 'pro' ? poor(S, m) : 1, p = SIT[t];
    const bad = [m.lied === S.year && [-2, ['lied']], m.sat >= p && [m.sat >= p + MORE ? -2 : -1, ['bench', m.sat]], t !== 'home' && lose >= L[0] && [lose >= L[1] ? -2 : -1, ['lose', lose]], t === 'show' && dry >= DRY[0] && [dry >= DRY[1] ? -2 : -1, ['dry', dry]], under < UNDER[0] && [under < UNDER[1] ? -2 : -1, ['pay']], t === 'quiet' && !fits(S, m) && [-1, ['role']]].filter(Boolean).sort((a, b) => a[0] - b[0])[0];
    const up = title ? ['title', S.year] : m.held === S.year ? ['kept'] : t === 'comp' && S.W / n >= WINS ? ['win', S.year, S.W] : t === 'show' && made ? ['big', S.year] : t === 'work' && st >= 3 && st + (m.miss || 0) >= 4 ? ['starts', S.year, st] : t === 'quiet' && good(m) && fits(S, m) ? ['fits'] : t === 'mate' && m.mt ? ['teach', last(X().man(S, m.mt).n)] : t === 'home' && (m.with || 1) >= HOME ? ['home'] : t === 'pro' && k === 'deal' && m.yrs > 1 ? ['deal'] : null;
    if (bad && bad[1][0] === 'lied') put(S, m, ...bad); else if (title) put(S, m, 1, up); else if (bad) put(S, m, ...bad); else if (up) put(S, m, 1, up); else /* nothing new: a broken word takes another year to forget, anything else is over */ if (was === -2 && k === 'lied') put(S, m, -1, m.mw); else put(S, m, 0); }
  open_(S);
}
/* HE SIGNED A NEW DEAL with you (turn in sim.js): what was wrong is settled, and a Professional likes a long one */
function signed(m, yrs) { if (off() || guest(m)) return; m.sat = 0; if (type(m.i) === 'pro' && yrs > 1) put(null, m, 1, ['deal']); else if (v_(m) < 0 && m.mw[0] !== 'lied') put(null, m, 0); }
/* the men who said no to you (S.mood.no) are not to be had again: market.js asks */
const never = (S, i) => !off() && ((S.mood || {}).no || []).includes(i), nope = (S, l) => { if (l.length && !S.dry) { const M = M_(S); M.no = [...(M.no || []), ...l]; } };
/* THE SUMMER IS OVER (bloom): what is not so any more is no reason, and who teaches whom is looked at again. Nobody misses a man whose deal ended or who stopped */
function tidy(S) { if (off() || S.dry) return; for (const m of S.roster) if (m.mw && !still(S, m)) put(S, m, 0); pairs(S); for (const m of S.roster) if (m.mw && !still(S, m)) put(S, m, 0); const a = (S.mood || {}).ask; if (a && (!X().man(S, a.i) || a.st === 'ask' && v_(X().man(S, a.i)) !== -2)) delete S.mood.ask; }

/* ---------- HIS DEAL ENDS ---------- */
const pays = m => off() ? 1 : PAYS[v_(m)];
/* why he says no */
const noWhy = m => m.nv ? SAY.lied() : why(m);
/* could he say no at all? */
const may = m => !!m.nv || v_(m) === -2 && MINE.includes((m.mw || [])[0]);
/* he will not sign again. Seeded, so asking twice is the same answer. A word broken after he asked out (m.nv) makes it sure, however he feels by then */
const refuses = (S, m) => { if (off() || guest(m)) return 0; if (m.nv) return 1; return may(m) && X().rng(S.tag + ':nomore' + m.i)() < (type(m.i) === 'home' ? NO_HOME : NO) ? 1 : 0; };

/* ---------- HE ASKS OUT ----------
   S.mood.ask = { i, n: his name, y: the season he asked, at: when (count), st: ask | shop | wait | start | help | kept | broken, k: why. For a promise: to: the stretch it is over by, c: starts so far, had: who was here, o: how good the new man has to be } */
const WORD = 2, count = S => (S.n - 1) * X().GAMES.length + S.hist.length;
function open_(S) { const M = M_(S); if (M.ask && M.ask.y === S.year || M.ask && /^(start|help)$/.test(M.ask.st)) return; const m = best(S, TOP).find(m => v_(m) === -2 && M.news.some(e => e.i === m.i && e.v === -2)); if (m) M.ask = { i: m.i, n: m.n, y: S.year, at: count(S), st: 'ask', k: m.mw[0] }; }
/* what you may say: trade (only while trades are open), one promise that fits why he is unhappy, wait */
function answers(S) { const a = (S.mood || {}).ask, m = a && a.st === 'ask' && X().man(S, a.i); if (!m || v_(m) !== -2 || S.off || S.phase === 'over') return null; return { a, m, trade: X().tradeOpen(S) && root.TRADE.mine(S).includes(m), word: m.mw && m.mw[0] === 'bench' ? X().fit(m) ? 'start' : '' : m.mw && /^(lose|dry)$/.test(m.mw[0]) ? 'help' : '', o: fifth(S), n: WORD }; }
/* as good as a starter: the last of your five best */
const fifth = S => { const l = best(S, 5); return l[l.length - 1].o; };
function answer(S, what) { const q = answers(S); if (!q) return false; const a = q.a; if (what === 'trade') a.st = 'shop'; else if (what === 'wait') a.st = 'wait'; else if (what === q.word && what) Object.assign(a, { st: what, to: count(S) + WORD, ...(what === 'start' ? { c: 0 } : { had: S.roster.map(m => m.i), o: q.o }) }); else return false; return true; }
/* is your word kept? Looked at when a stretch ends. start: he starts every stretch he is fit for, WORD of them. help: a new man that good is here before WORD stretches are over */
function promised(S) { const a = M_(S).ask; if (!a) return; const m = X().man(S, a.i); if (!m) { delete S.mood.ask; return; } if (a.st === 'ask' && count(S) > a.at) a.st = 'wait'; const end = ok => { a.st = ok ? 'kept' : 'broken'; if (!ok) m.nv = 1; put(S, m, ok ? 1 : -2, [ok ? 'kept' : 'lied']); };
  if (a.st === 'start') { if (S.five.includes(m.i)) { if (++a.c >= WORD) end(1); } else if (m.hurt || m.out && !root.DEV.down(m)) a.to++; else end(0); }
  else if (a.st === 'help') { if (S.roster.some(q => !a.had.includes(q.i) && !q.out && !guest(q) && q.o >= a.o)) end(1); else if (count(S) >= a.to) end(0); } }

/* ---------- OTHER CLUBS' MEN ----------
   The same wants, from what is known about a club: its last losing seasons (S.cl, clubs.js) and who won it all. New at his club this season: Content. m: { i, o } and t, his club. Hands back { v, k } */
function theirs(S, m, t) { const no = { v: 0, k: '' }; if (off() || (S.came || []).includes(m.i)) return no; const c = (S.cl || {})[t], bad = c ? c[4] || 0 : 0, k = type(m.i), w = (S.wh || [])[(S.wh || []).length - 1]; if (w && w[1] === t) return { v: 1, k: 'title' }; if (k === 'home' || !bad) return no; const L = k === 'comp' || k === 'show' || m.o >= STAR ? 1 : 2; return bad > L ? { v: -2, k: 'lose' } : bad >= L ? { v: -1, k: 'lose' } : no; }
/* what it does to the chance that a star signs again with his club (clubs.js). The ones who are fine stay a little more often, so about as many change clubs as before */
const STAYS = { '-2': -.14, '-1': -.05, 0: .01, 1: .02 }, stays = (S, m, t) => off() ? 0 : STAYS[theirs(S, m, t).v];
/* the good men other clubs have who want out, the best first. What their club asks for them is what it always asks (trade.js) */
const outs = S => off() || !X().tradeOpen(S) ? [] : X().DATA.men.filter(m => !S.gone[m.i] && m.o >= 78 && !m.hurt && theirs(S, m, m.t).v === -2 && root.TRADE.status(S, m.t, m) !== 'never').sort(byO).slice(0, 2);

root.MOOD = { TYPES, MOODS, SAY, PAYS, WORD, OLDER, SIT, MORE, LOSE, DRY, UNDER, HOME, WINS, off: 0, type, lean, want, why, v: v_, word: m => MOODS[v_(m)], num, stretch, spring, season, signed, never, nope, tidy, pays, may, refuses, noWhy, answers, answer, theirs, stays, outs, should, still, poor, fits, good, guest };
})(typeof window !== 'undefined' ? window : globalThis);
