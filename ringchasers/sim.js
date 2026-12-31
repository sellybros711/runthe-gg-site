/* RUN THE RAFTERS, the prototype's rules. No page in here: it runs in node too (tools/bot.js).
   Everything random comes from the seed and a tag, so the same seed and the same taps are the same season. */
(function (root) {
/* THE LEAGUE, any year of it. RAW holds every real season from 1974 to 2025, named by the year it starts in. DATA is the one being played:
   its men, its clubs, and the rookies of the summer after it.
   THE REAL FILE IS THE OPENING DAY AND NOTHING MORE. After it the league runs by itself, from the run's own seed: everybody grows and grows old by the one model (careers.js), clubs keep, sign and trade (clubs.js), and real men still arrive in
   the year they really did, as long as there are any. After 2025 each summer's class is invented (made up names, and the first ratings and peaks of some real class, shuffled a little). It never ends. */
if (!root.ROLES && typeof require === 'function') { require('./roles.js'); require('./film.js'); } if (!root.DRAFT && typeof require === 'function') { require('./draft-data.js'); require('./lottery.js'); require('./draft.js'); require('./scout.js'); } if (!root.CAREER && typeof require === 'function') { require('./careers.js'); require('./clubs.js'); } if (!root.ARENA && typeof require === 'function') require('./arena.js'); if (!root.ROTA && typeof require === 'function') require('./rotation.js'); if (!root.MARKET && typeof require === 'function') require('./market.js'); if (!root.PAY && typeof require === 'function') require('./pay.js'); if (!root.BOOKS && typeof require === 'function') require('./books.js'); const TE = root.ROTA, CR = root.CAREER, WO = root.WORLD, MK = root.MARKET, DF = root.DRAFT, RO = root.ROLES, FILM = root.FILM, AR = root.ARENA, BKS = root.BOOKS, PY = root.PAY;   // the tools that run without a page load only this one
const RAW = root.RAW, A62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', POS = ['PG', 'SG', 'SF', 'PF', 'C'], LAST = 2025, FIRST = 1974, DATA = root.DATA = { men: [], clubs: {}, rookies: [], year: 0 };
const shirtNo = n => { let h = 7; for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 54 + 1; };
const REAL = RAW.men.map(([n, dr, col, q, l], id) => { const r = {}; let first = 9999; for (let i = 0; i < q.length; i += 17) { const v = a => +q.slice(i + a, i + a + 2), y = FIRST + A62.indexOf(q[i]); first = Math.min(first, y); const at = A62.indexOf(q[i + 2]), k = at % 5, b = at / 5 | 0; r[y] = { t: RAW.T[A62.indexOf(q[i + 1])][0], p: POS[k], also: [b & 1 && POS[k - 1], b & 2 && POS[k + 1]].filter(Boolean), o: v(3), D: v(5), P: v(7), S: v(9), I: v(11), pts: +q.slice(13 + i, 16 + i) / 10, a: q[i + 16] === 'm' ? 'mvp star' : q[i + 16] === 's' ? 'star' : '' }; { const j = i / 17 * 6, d = k => A62.indexOf(l[j + k]); r[y].l = [d(0) * 62 + d(1), d(2) * 62 + d(3), d(4), d(5)].map(v => v / 10); } } return { i: 'r' + id, n, dr, col: RAW.col[col], no: shirtNo(n), first, r }; });
/* ONE MAIN POSITION FOR A WHOLE CAREER. The file says where he stood that season, and some seasons are odd (James a guard as a rookie). So every season gets his places from DRAFT.places, main one first, and nothing in the game ever sees the odd one */
for (const m of REAL) { const at = root.DRAFT.places({ i: m.i, ...m.r[m.first] }); for (const y in m.r) { m.r[y].p = at[0]; m.r[y].also = at.slice(1); } }
const CITY = Object.fromEntries(RAW.T.map(([c, city, name]) => [c, { city, name }]));
const FN = 'Abel Ansel Arlo Augie Barrett Beau Boone Bram Calvin Cassius Clem Colby Corbin Cyrus Dashiell Dell Desmond Dov Easton Eben Emmett Enzo Ezra Felix Fenn Gideon Grady Hollis Ike Ivo Jabari Jasper Joss Kellen Kip Lamar Leif Linus Lonzell Lucius Mace Malachi Merritt Milo Moses Nico Odell Orrin Osric Percy Quill Rafe Remy Roscoe Rufus Sable Silas Sterling Tavish Teo Thaddeus Tobin Ulric Virgil Wendell Wiley Xavi Yusuf Zeke Zion'.split(' '), LN = 'Abernott Ashgrove Banbury Beckworth Birdsong Blackmoor Bramwell Bristow Calloway Carrick Castellan Coldwater Copperfield Cresswell Dunmore Eastlake Fairweather Farrow Featherstone Finch Fontaine Garrow Goodfellow Greenlaw Halloran Harkaway Hartwell Hathaway Hightower Hollowell Holloway Ironside Kettering Kingsley Lachance Larkspur Lattimore Locksley Longacre Loveday Lyle Mayweather Merriweather Middlebrook Moonan Nightingale Northcote Oakes Okonjo Oldfield Pemberton Penhallow Pettibone Quickley Radcliffe Rainwater Redfern Ridgeway Rookwood Sandoval Silverton Somerset Stillwater Stonebridge Strickland Summerfield Swift Tallman Thackeray Thornbury Tremaine Underhill Vandermeer Wainwright Weatherby Westbrooke Whitlock Winterbourne Wolfe Yarborough'.split(' '), COLL = ['Lakeside State', 'Fort Dunn', 'Easton Tech', 'Marlow', 'Pine Harbor', 'Granite State', 'Old Mill', 'Bayview', 'North Prairie', 'St. Alban'];
const madeName = r => r.pick(FN) + ' ' + r.pick(LN), madeCol = r => r.pick(COLL);
/* the years to come, for one seed. Made once and added to as they are needed */
const worlds = {}; function world(seed) {
  if (worlds[seed]) return worlds[seed]; const W = { men: REAL, extra: [], by: new Map(), made: LAST }, taken = new Set(REAL.map(m => m.n)); W.row = (m, y) => m.r[y];
  /* the class that first plays in year y */
  W.grow = y => { while (W.made < y) { const l = [], Y = ++W.made, r = rng(seed + ':class' + Y), from = 1976 + Math.floor(r() * 36), donors = REAL.filter(m => m.first === from), order = r.shuf([...new Set(REAL.filter(m => m.r[LAST]).map(m => m.r[LAST].t))]);
    donors.sort((a, b) => b.r[from].o - a.r[from].o).forEach((d, k) => { let n; do n = r.pick(FN) + ' ' + r.pick(LN); while (taken.has(n)); taken.add(n); const j = Math.round(r.n() * 1.6), rows = {}; for (const y0 in d.r) { const b = d.r[y0], o = clamp(b.o + j, 56, 97); rows[+y0 - from + Y] = { ...b, a: '', o, D: clamp(b.D + j, 40, 99), P: clamp(b.P + j, 40, 99), S: clamp(b.S + j, 40, 99), I: clamp(b.I + j, 40, 99), t: order[k % order.length] }; } const was = CR.age(d, from), m = { i: 'n' + Y + '_' + k, n, dr: Y, col: r.pick(COLL), no: shirtNo(n), first: Y, r: rows, made: 1, was }; if (was > 25 || d.dr && d.dr < from - 1) m.hid = 1; l.push(m); }); CR.invent(seed, Y, l, taken, FN); for (const m of l) { W.extra.push(m); W.by.set(m.i, m); } for (const m of W.extra) if (m.first === Y - 45) taken.delete(m.n); } };   // hid: a grown man of another league is no rookie
  W.get = i => i[0] === 'r' ? REAL[+i.slice(1)] : i.startsWith('nf') ? fillIn(seed, i) : W.by.get(i) || (i.startsWith('nu') ? (W.by.set(i, MK.extra(seed, i)), W.by.get(i)) : undefined); return worlds[seed] = W;
}
/* A MAN TO FILL A GAP (fillers, under THE OFFICE). Made up, and never in the league's own list: his id says the year, the stretch, the spot, which one he is and how much worse than FILL, and everything else comes from that.
   He is under END and has nothing left to grow, so he is gone after his one year. FILL: how good they are. */
const FILL = [59, 57], FILL_Y = 6; function fillIn(seed, i) { const [y, k, p, n, less = 0] = i.slice(2).split('_').map(Number), r = rng(seed + ':' + i), big = p > 2, o = FILL[n % FILL.length] - less, v = a => clamp(Math.round(o + a + r.n() * 3), 40, 68); return { i, n: r.pick(FN) + ' ' + r.pick(LN), dr: y - FILL_Y + 1, col: r.pick(COLL), no: 1 + Math.floor(r() * 54), first: y - FILL_Y + 1, made: 1, k, r: { [y]: { t: '', p: POS[p], also: [], o, D: v(2), P: v(big ? -9 : 3), S: v(big ? -8 : 3), I: v(big ? 5 : -7), pts: Math.round((2 + r() * 3) * 10) / 10, a: '' } } }; }
/* HOW A PLAYER GROWS. The one model, for your men and everybody else's, is in careers.js. Here is what goes into it.
   Everybody has a POTENTIAL, the rating he could reach. It is set once per run, from the best season he really had plus a seeded swing: wide for a rookie, nothing for a veteran, who is what he is.
   Each summer: a share of the gap to his potential, by his age, times his minutes, times your teacher, less for time he was hurt; minus what age takes, less with a trainer; plus a little luck.
   THE GYM IS PART OF THIS, AND THERE IS NO OTHER WAY TO TRAIN: every drill a man is in gives him skill and a little rating (work(), under PRACTICE).
   A kid keeps what he learned in the gym, as far as his potential goes. A veteran's gains wear off over the summer. Men on other clubs grow the same way with the middle inputs (EVEN), more on the floor and less at the end of a bench (FLOOR).
   He leaves when he has had enough (CAREER.quits), when he falls under END, or when no club has a place for him (clubs.js). A star says a year ahead that he will (S.last). */
const LUCK = CR.LUCK, SHARE = CR.SHARE, MINUTES = [.5, .85, 1.15, 1.5, 1.7], TEACH = .25, LEGS = .2, MISSED = .15, PROUD = .8, END = 60, FLOOR = [1.15, .85, .6];
const SWING = [4.5, 4.5, 4, 3.5, 3, 2.5, 2, 1, .5], BUST = .08, BOOM = .04, THIN_AIR = 86, PRIME = 9, at_ = (l, e) => l[Math.min(l.length - 1, Math.max(0, e))];
const grow = CR.grow, EVEN = { k: .95, d: 1 };
/* what to expect of him, by what everybody can see: his age, his place and his rating. Never his own turn */
const outlook = (m, pot, n) => { const l = []; let q = { o: m.o, y: Math.max(1, m.y), age: m.age, p: m.p }; const old = q.y >= PRIME; if (old) q.top = m.o + CR.fall((m.age || 21 + q.y) - CR.TURN[m.p], 1); else q.top = Math.max(pot, m.o); for (let i = 0; i < (n || 3); i++) { q = { ...q, o: grow(q, q.top, EVEN).o, y: q.y + 1, age: (q.age || 21 + q.y) + 1 }; l.push(q.o); } return l; };
/* what a man was seen doing the year he came into this run, and what he could become */
const seasonOf = (m, y) => Math.max(1, y - Math.min(m.dr || 9999, m.first) + 1) + (!m.dr && m.first === FIRST ? 6 : 0), lastOf = m => Math.max(...Object.keys(m.r).map(Number)), shown = (m, y) => { if (m.r[y]) return m.r[y]; const l = Object.keys(m.r).map(Number), b = l.filter(q => q < y); return m.r[b.length ? Math.max(...b) : Math.min(...l)]; }, realPeak = (m, y) => Math.max(...Object.keys(m.r).filter(q => +q >= y).map(q => m.r[q].o), 0);
/* his best season in the file was a good year for him too. This is what comes off it: more for an ordinary man, whose one big year stands further above the rest of them */
const trim = pk => clamp(2.5 + (88 - pk) * .18, 2.5, 5);
/* a lucky swing counts for less up where only a few have ever been (THIN_AIR) */
const ceiling = (pk, up) => up <= 0 ? pk + up : pk + Math.min(up, Math.max(0, THIN_AIR - pk)) + Math.max(0, up - Math.max(0, THIN_AIR - pk)) * .4;
/* a kid still climbing in the last real season: his best is not in the file yet */
const unseen = m => !m.made && lastOf(m) === LAST ? Math.max(0, 26 - CR.age(m, LAST)) * 1.2 * clamp((97 - realPeak(m, 0)) / 12, .2, 1) : 0;
function arrive(S, m, y) { const b_ = shown(m, y), less = DF.short(m, y), q = v => Math.max(40, v - less), b = less ? { ...b_, o: Math.max(56, b_.o - less), D: q(b_.D), P: q(b_.P), S: q(b_.S), I: q(b_.I) } : b_, e = seasonOf(m, y), r = rng(S.seed + ':pot' + m.i), swing = r.n() * at_(SWING, e), x = r(), z = r(), odd = e > 3 ? 0 : x < BUST ? -6 - 8 * z : x > 1 - BOOM ? 4 + 6 * z : 0; const g = [b.o, e >= PRIME ? b.o : clamp(Math.round(ceiling(realPeak(m, y) - trim(realPeak(m, y)) + unseen(m), swing + odd)), b.o, 97), b.D, b.P, b.S, b.I, b.pts]; if (e >= PRIME) { const q = CR.shape(S.seed, m), t = b.o + CR.fall(CR.age(m, y) - q.tn, q.tk); g.push(Math.round(t + Math.max(0, realPeak(m, y) - trim(realPeak(m, y)) - t) * .5)); } return g; }
/* WHAT YOU CAN SEE OF IT. The true number is never shown until you know him. The range is wide for a rookie and nothing for a veteran, tighter with a scout, tighter for your own, and tighter every season he is with you. The truth is always inside it */
const WIDE = [11, 11, 10, 8.5, 7, 5.5, 4, 3, 2], EYE = [1, .6, .35], OWN = .7, YEARLY = .55, STUDY = .5;   // STUDY: what is left of the range each time you pay to find out (film.js)
function pot(S, m) { const e = m.y, w = e >= PRIME ? 0 : at_(WIDE, e), h = w * EYE[Math.min(2, S.scout + perk(S, 'scout'))] * (m.mine ? OWN * Math.pow(YEARLY, Math.max(0, (m.with || 1) - 1)) : 1) * Math.pow(STUDY, m.sc || 0), c = m.pt + m.eye * .8 * h, lo = Math.max(m.o, Math.round(h < 1 ? m.pt : c - h)), hi = Math.max(lo, Math.min(97, Math.round(h < 1 ? m.pt : c + h))); return { lo, hi, mid: (lo + hi) / 2, known: lo === hi }; }
/* the middle of what everybody can see, which is what he is paid on. A club sees its own men clearly */
const pub = (m, e) => Math.max(m.o, Math.round(m.pt + m.eye * .8 * (e >= PRIME ? 0 : at_(WIDE, e)))), eyes = m => m.mine ? m.pp : m.pt;
/* WHEN HE GOES. best: the best he had in him, as far as anybody could know it. A star is only ever gone after a season he said would be his last (S.last, farewell) */
const best = (S, m, top) => Math.min(97, top, m.made || seasonOf(m, S.y0) < PRIME ? 97 : realPeak(m, 0) + 5), told = (S, i, y) => (S.last || {})[i] === y;
function leaves(S, m, o, top, y, o0) { if (m.i.startsWith('nf')) return true; const b = best(S, m, top), a = CR.age(m, y); if (told(S, m.i, y - 1)) return true; if (CR.star(Math.max(o, o0 || 0), b)) return false; return o < END && seasonOf(m, y) > 5 || rng(S.seed + ':quit' + m.i + y)() < CR.quits(a, o, b, CR.shape(S.seed, m).end); }
/* who will stop after this season, said before it starts. Seeded, and kept, so it is known all year */
function farewell(S) { const W = world(S.seed), y = S.year; S.last = S.last || {}; for (const i in S.last) if (S.last[i] < y) delete S.last[i]; for (const i in S.lg) { const g = S.lg[i]; if (!g) continue; const m = W.get(i), a = CR.age(m, y); if (a < 31) continue; const q = S.gone[i] && man(S, i), o = q ? q.o : g[0], b = best(S, m, (q ? q.top || q.pt : g[7] || g[1]) || o), h = CR.shape(S.seed, m); if (CR.star(o, b) && rng(S.seed + ':bye' + i + y)() < CR.quits(a + 1, o - CR.fall(a + 1 - h.tn, h.tk) + CR.fall(a - h.tn, h.tk), b, h.end)) S.last[i] = y; } }
function endOdds(S, m) { const w = world(S.seed).get(m.i), a = CR.age(w, S.year), b = best(S, w, m.top || Math.max(m.o, m.pt)); if (told(S, m.i, S.year)) return 1; if (CR.star(m.o, b)) return 0; const o = m.o - CR.fall(a + 1 - CR.TURN[m.p], 1) + CR.fall(a - CR.TURN[m.p], 1); return Math.max(m.y > 4 && o < END + 1 ? .6 : 0, CR.quits(a + 1, o, b, 0)); }
const nearEnd = (S, m) => m.y >= PRIME && endOdds(S, m) >= .5;
/* WHAT HE DOES A GAME besides score, for a man of the league: [rebounds, assists, steals, blocks]. The real ones of the season being played, or of the real season nearest to it. A made up man gets them from his place and his ratings */
const statsOf = (S, m, y = S.year) => { const w = world(S.seed).get(m.i), l = w && Object.keys(w.r).filter(k => w.r[k].l).sort((a, b) => Math.abs(a - y) - Math.abs(b - y) || a - b)[0]; if (l) { const k = m.pts && (m.i[0] === 'n' || y <= LAST && w.r[y] ? 1 : clamp(Math.pow(m.pts / Math.max(2, w.r[l].pts), .7), .6, 2.4)) || 1; return k === 1 ? w.r[l].l : w.r[l].l.map((v, j) => Math.round(Math.min([16, 12, 3, 4.2][j], v * k) * 10) / 10); } const k = POS.indexOf(m.p), u = (v, a) => Math.max(.1, Math.round((v - 50) / 45 * a * 10) / 10); return [u(m.I, 6 + k), u(m.P, 9 - k * 1.6), u(m.D, 1.8 - k * .15), u(m.D, .4 + k * .45)]; };
/* which way the room is wrong about him, -1 to 1. About an invented kid nobody has seen before it is wrong by more: that is where a bust and a steal come from */
const eyeOf = (S, m) => { const v = rng(S.seed + ':eye' + m.i)() * 2 - 1; return m.made && m.first > (S.wv || 0) + 1 ? Math.sign(v) * Math.pow(Math.abs(v), .3) : v; };
/* one man of this season, from the run's own record of him: S.lg[id] = [rating, potential, four skills, points] */
/* where he can play, main position first, the same every season. An invented man has the places of the real one he was made from */
const spotsOf = m => { if (!m.at_) { const q = m.r[m.first] || Object.values(m.r)[0]; m.at_ = [q.p, ...q.also]; } return m.at_; };
const flat = (S, m, y, g) => { const b = shown(m, y), at = spotsOf(m), e = seasonOf(m, y), f = { i: m.i, n: m.n, no: m.no, col: m.col, t: b.t, p: at[0], also: at.slice(1), o: g[0], pt: g[1], D: g[2], P: g[3], S: g[4], I: g[5], pts: g[6], a: '', old: !m.dr && m.first === FIRST ? 1 : 0, y: e, age: CR.age(m, y), top: g[7], eye: eyeOf(S, m) }; f.pp = pub(f, e); return f; };   // old: the file does not say when he came in, only that it was before it begins
const noted = m => [m.o, m.pt, m.D, m.P, m.S, m.I, Math.round(m.pts * 10) / 10, Math.round((m.top || 0) * 10) / 10], moved = (g, o) => { const k = o - g[0], q = v => clamp(v + k, 40, 99); return [o, g[1], q(g[2]), q(g[3]), q(g[4]), q(g[5]), Math.max(2, Math.round((g[6] + k * .6) * 10) / 10), ...g.slice(7)]; };
/* what he takes into the grown years: the best he had in him stays (top), and what people think he could reach is what he is */
const ripe = (g, e, o, f0) => { if (e + 1 >= PRIME) { g[7] = g[7] || Math.round((e >= PRIME ? g[0] + f0 : g[1]) * 10) / 10; g[1] = o; } return g; };
/* a summer for everybody who is not yours. 0 in the record: he has stopped */
function summerFor(S, mine) {
  const W = world(S.seed), y = S.year, rank = {}, n = {}; for (const m of DATA.men) if (!(S.gone || {})[m.i]) { n[m.t] = (n[m.t] || 0) + 1; rank[m.i] = n[m.t]; }
  for (const i in S.lg) { let g = S.lg[i]; const g0 = g && g[0]; if (!g || mine.has(i)) continue; const m = W.get(i), e = seasonOf(m, y), a = CR.age(m, y), h = CR.shape(S.seed, m), k = rank[i] || 12, inj = CR.injury(S, i, y, a), hit = inj ? inj.knock : 0, f0 = CR.fall(a - h.tn, h.tk), q = { o: g[0], y: e, age: a, p: shown(m, y).p, tn: h.tn, tk: h.tk, tl: h.tl, top: g[7] || (e < PRIME ? g[1] : 0) };
    const o = Math.round(grow(q, g[1], { k: EVEN.k * FLOOR[k <= 5 ? 0 : k <= 8 ? 1 : 2] * (1 - MISSED * CR.missed(S, i, y, a)), d: 1 }, rng(S.tag + ':grow' + i).n() * CR.luck(g[0])).o - hit * .5); if (hit) { g = g.slice(); if (g[7]) g[7] = Math.round((g[7] - hit) * 10) / 10; g[1] = Math.max(o, Math.round(g[1] - hit)); }
    g = ripe(moved(g, clamp(o, 50, 97)), e, o, f0); if (leaves(S, m, o, g[7] || g[1], y + 1, g0)) { if (o >= WO.NEWS || CR.star(o, best(S, m, g[7] || g[1]))) WO.tell(S, ['r', y + 1, 0, (S.at || {})[i] || '', '', [i], o]); S.lg[i] = 0; } else S.lg[i] = g; }
}
const ENOUGH = 9;
/* the clubs of a season */
const codesOf = y => codes_[y] || (codes_[y] = [...new Set(REAL.filter(m => m.r[Math.min(y, LAST)]).map(m => m.r[Math.min(y, LAST)].t))]), codes_ = {};
/* WHO COMES IN. The first season: everybody who really played it. After that a man comes in the year he really did (or came back), once, and never again when he is gone. S.y0: the season the run began in, S.yl: the last one whose men are in */
const comes_ = (S, m) => { if (m.made) return m.first; if (m.r[S.y0]) return S.y0; let b = 9999; for (const y in m.r) if (+y > S.y0 && +y < b) b = +y; return b; };
function enter(S, all) { const y = S.year; S.lg = S.lg || {}; S.at = S.at || {}; if (S.y0 == null) { S.y0 = y - S.n + 1; S.yl = Object.keys(S.lg).length ? y : S.y0 - 1; } for (const m of all) { if (m.i in S.lg || m.hid) continue; const c = comes_(S, m); if (c > S.yl && c <= y || S.at[m.i] && c > y && DF.early(m, y)) S.lg[m.i] = arrive(S, m, y); } S.yl = Math.max(S.yl, y); }
const homeOf = (S, m, codes) => { const t = WO.heir(shown(m, S.year).t, S.year); return codes.includes(t) ? t : codes[Math.floor(rng(S.seed + ':home' + m.i)() * codes.length)]; };
/* A SAVE FROM BEFORE CLUBS LIVED (no S.wv). Everybody stays who he is and where he is. A man whose real file had a gap this season is without a club until the summer */
function settleIn(S) { const W = world(S.seed), y = S.year, codes = codesOf(y); if (S.wv) return; S.wv = y; if (S.n === 1 && !Object.keys(S.at).length) return; for (const i in S.lg) { if (!S.lg[i] || (S.gone || {})[i]) continue; const m = W.get(i); if (!(m.r[y] || y > lastOf(m) || DF.early(m, y))) S.at[i] = '-'; else if (!codes.includes(S.at[i])) S.at[i] = codes.includes(shown(m, y).t) ? shown(m, y).t : homeOf(S, m, codes); } sweep(S); }
/* a man who is gone needs no line in the save once the year he really came is behind us */
const sweep = S => { const W = world(S.seed); for (const i in S.lg) if (!S.lg[i]) { const m = W.get(i); if (!m || comes_(S, m) <= S.yl) { delete S.lg[i]; delete S.at[i]; } } };
/* set DATA to this run's year. A man a rival drafted ahead of you stays where he was drafted */
/* a save from before real dollars, once (PAY.was): every amount in it, and nothing else. No deal gets longer or shorter, and nobody who was under the cap ends up over it. Words that had an old amount in them are made again */
function dollars(S) {
  S.usd = 1; S.v = SAVE; const { pay, cash } = PY.was(S.year, S.n), c = v => r5((+v || 0) * cash), p = v => { const s = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, v * pay))) - 2); return Math.max(1, Math.floor(v * pay / s) * s); }, all = o => { for (const k in o || {}) if (typeof o[k] === 'number') o[k] = c(o[k]); };
  for (const m of [...S.roster || [], S.rookie]) if (m && m.pay) m.pay = p(m.pay); for (const m of S.offers || []) if (m.ask) m.ask = m.ask.map(p); for (const k in S.staff) if (S.staff[k]) S.staff[k].pay = c(S.staff[k].pay);
  for (const k of ['cash', 'debt', 'tickets', 'paidBack']) if (S[k]) S[k] = c(S[k]); for (const h of S.hist || []) for (const k of ['gate', 'food', 'tv', 'wages', 'topup']) if (h[k]) h[k] = c(h[k]); const L = S.led, g = v => Math.round((+v || 0) * cash); if (L && L.y === S.year && L.sum) { for (const k in L.sum) L.sum[k] = g(L.sum[k]); L.t = (L.t || []).map(g); L.c = (L.c || []).map(g); for (const q of L.log || []) q.v = g(q.v); L.at0 = S.cash - Object.values(L.sum).reduce((a, b) => a + b, 0); } else delete S.led; if (S.perk && S.perk.build) S.perk.build = c(S.perk.build); if (PR()) PR().dollars(S, c, p);
  for (const h of S.hist || []) for (const k in h.bill || {}) h.bill[k] = g(h.bill[k]); for (const i in S.fa || {}) { const f = S.fa[i]; f.pay = p(f.pay); if (f.o) f.o.pay = p(f.o.pay); } for (const q of S.fn && S.fn.mine || []) q.pay = p(q.pay); for (const m of S.day && S.day.P && S.day.P.men || []) if (m && m.pay) m.pay = p(m.pay);
  /* what somebody already said keeps his words, in dollars of the season he said it in. What the cap is in goes the way of the cap */
  const V = S.vox || {}, words = (e, s) => { const n = e.n || S.n, w = PY.was(S.year - S.n + n, n), f = /^o\.(over|near|room|sign)$/.test(e.id) ? w.pay : w.cash; return s.replace(/\$([\d.]+)([KMB])/g, (_, v, u) => PY.usd(PY.neat(v * { K: 1, M: 1e3, B: 1e6 }[u] * f))); }, said = (e, d) => { for (const k in d || {}) if (typeof d[k] === 'string') d[k] = words(e, d[k]); else if (k === 'pay' && typeof d[k] === 'number') d[k] = g(d[k]); };
  for (const e of new Set([...V.log || [], V.now && V.now.e])) if (e) { if (e.text) e.text = words(e, e.text); said(e, e.d); } for (const q of V.due || []) said(q, q.d);
}
function load(S) {
  if (!S.usd) dollars(S);
  FILM.start(S); AR.start(S); RO.chairs(S); for (const m of S.roster || []) RO.settle(m, S.year);   // a run saved before there were roles or film starts with both
  const W = world(S.seed), y = S.year; W.grow(y + 1); const everyone = [...REAL, ...W.extra], codes = codesOf(y); DATA.year = y; DATA.clubs = Object.fromEntries(codes.map(t => [t, CITY[t]])); enter(S, everyone); settleIn(S); MK.check(S);
  for (const m of S.roster || []) { const w = W.get(m.i), at = spotsOf(w); m.age = CR.age(w, y); m.p = at[0]; m.also = at.slice(1); } tidy(S);
  DATA.men = Object.keys(S.lg).filter(i => S.lg[i] && (S.at[i] !== '-' || (S.gone || {})[i])).map(i => { const m = W.get(i), f = flat(S, m, y, S.lg[i]), t = S.at[i]; f.t = t && DATA.clubs[t] ? t : homeOf(S, m, codes); if (!(S.gone || {})[i]) S.at[i] = f.t; return f; }).sort(byO);
  /* honours: the real ones in the first season. After that, whoever is best here */
  if (S.n === 1 && y <= LAST) for (const f of DATA.men) f.a = (W.get(f.i).r[y] || {}).a || ''; else DATA.men.filter(m => m.o > 0).slice(0, 24).forEach((f, k) => f.a = k ? 'star' : 'mvp star');
  /* a club the drafts have drained gets the last man off the deepest bench */
  { const by = t => DATA.men.filter(m => m.t === t && !(S.gone || {})[m.i]), N = Object.fromEntries(codes.map(t => [t, 0])); for (const m of DATA.men) if (!(S.gone || {})[m.i]) N[m.t]++; for (const i in S.fa || {}) if (!(S.gone || {})[i]) N[S.fa[i].t]++; for (const t of codes) while (N[t] < ENOUGH) { const u = codes.slice().sort((a, b) => N[b] - N[a])[0]; if (N[u] <= N[t] + 1) break; const m = by(u).pop(); m.t = t; S.at[m.i] = t; N[u]--; N[t]++; } }
  /* about an invented class nobody has real draft picks to go by, so the talk before the draft is wrong about as often as it really is (tools/world.mjs counts it). The class of the summer after: everybody who was really drafted then, in the order he is expected to go (draft.js) */
  DATA.rookies = DF.mock(S, y + 1, everyone.filter(m => !m.hid && !m.walk && !S.lg[m.i] && DF.out(m, y + 1)).map(m => { const f = flat(S, m, y + 1, arrive(S, m, y + 1)); f.y = 0; if (m.made && m.first > (S.wv || 0) + 1) f.pp = clamp(Math.round(f.pp + rng(S.seed + ':talk' + m.i).n() * 6), f.o, 97); return f; })); WO.fit(S);
}
/* for the era cards: who is a rookie or in his first years then, and who waits in the first draft */
function era(y) { const top = (l, n) => l.sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]), peak = m => Math.max(...Object.values(m.r).map(r => r.o)) + Object.values(m.r).filter(r => r.o >= 90).length; return { clubs: new Set(REAL.filter(m => m.r[y]).map(m => m.r[y].t)).size, young: top(REAL.filter(m => m.r[y] && (m.dr || m.first > FIRST) && y - Math.min(m.dr || m.first, m.first) < 3).map(m => [m, peak(m)]), 3), rookies: top(REAL.filter(m => m.r[y] && m.first === y && (m.dr || (y > FIRST ? y : 0)) >= y - 1).map(m => [m, peak(m)]), 2), draft: top(REAL.filter(m => DF.out(m, y + 1)).map(m => [m, peak(m)]), 2) }; }
const ERAS = [['1970s', 1976], ['1980s', 1983], ['1990s', 1995], ['2000s', 2002], ['2010s', 2010], ['2020s', 2022]];

const SPOTS = ['PG', 'SG', 'SF', 'PF', 'C'];
const BK = root.BOOK, { SYS, CATS, STEPS, HONORS, D: DR, HEADS } = BK, SY = BK.SK, CK = Object.keys(CATS), MIN = 8, YOUNG = 4, GROW = 3;   // MIN: the fewest men on a roster. YOUNG: a kid, his first four seasons. GROW: seasons before somebody on the staff gets better
const GAMES = [20, 21, 21, 20];
const WHEN = ['October and November', 'December and January', 'January and February', 'March and April'];

const CLUBS = [
  { city: 'Port Calder', name: 'Herons', c: '#0f7f86', d: '#0a5a60', t: '#ffd35a', mark: 'heron' },
  { city: 'Copper Falls', name: 'Foxes', c: '#b8441f', d: '#8a2f12', t: '#ffe2a8', mark: 'fox' },
  { city: 'Northgate', name: 'Owls', c: '#5b3f92', d: '#412a6d', t: '#ffc21a', mark: 'owl' }
];
const GYM = [1, 1.1, 1.2], GYM$ = [400, 900], UPKEEP = { gym: [0, 45, 110] }, FLOOR$ = 70, YEARS = 10, BACK = .45, DEEP = 3, PROVE = 74.6, SAVE = 8;
/* WHAT COMES IN. A ticket gets dearer as fast as a player does (dear), or a club that only stands still goes broke. LEAGUE$: what the league pays every club for a season on television, a quarter of it a stretch, whoever is watching.
   A loan is paid back out of season tickets, and never takes more than BACK$ of them, so one bad season does not make the next one */
const GATE = 4.8, LEAGUE$ = 350, BACK$ = .5;
 const TIX = [{ n: 'Cheap', g: .74, f: 420 }, { n: 'Fair', g: 1, f: 0 }, { n: 'Steep', g: 1.28, f: -460 }];

/* THE PAYROLL AND THE CAP. Every man has a deal: what he is paid a year, and for how many years. Together that is the payroll, and it has to fit under the cap (the line, in here). Over it you may still
   trade and keep your own, and fill a position nobody can play (fillers), but nobody else will sign, and every dollar over costs TAX dollars more out of the bank. A new club is held under a lower line at first.
   The league gets dearer: 4.5% a year, on the line and on every new deal. A deal already signed stays what it was, which is what makes a long one worth having. */
/* THE CAP AND PAY are in pay.js: the real cap of the season, and every man's pay a share of it. Everything else in here that is money is written in units of a cap of LINE, and dear(S) turns it into dollars of the season. market is in those units too */
const LINE = PY.BASE, TAX = 2, r5 = PY.neat, dear = S => PY.scale(S.year), market = o => LINE * PY.worth(o);
const lineOf = S => PY.capOf(S.year), payroll = S => S.roster.reduce((a, m) => a + (m.out ? 0 : m.pay || 0), 0), room = S => lineOf(S) - payroll(S), tax = S => Math.round(Math.max(0, -room(S)) * TAX);
/* the line if you add this much a year: now, or for next season. tax is what the extra costs you a year, on top of the wages */
const lineIf = (S, add, next) => { const pay = (next ? nextPay(S) : payroll(S)) + (add || 0), line = next ? nextLine(S) : lineOf(S), left = line - pay; return { pay, line, room: left, over: Math.max(0, -left), tax: Math.round(Math.max(0, -left) * TAX), near: left >= 0 && left < line * NEAR }; }, NEAR = .08;
/* every deal you hold, dearest first: this season, and next. A man whose deal runs out counts for nothing next season until you keep him */
function wageRows(S) { const over = S.phase === 'over', up = over ? dealsUp(S) : [], rk = S.rookies || []; return S.roster.map(m => { const kid = rk.includes(m.i), u = up.find(q => q.m === m), k = (S.keep || {})[m.i], now = kid || m.out ? 0 : m.pay, next = u ? k ? u.ask[k > 1 ? 1 : 0] : 0 : kid || m.yrs > 1 ? nextOf(S, m) : 0; return { m, kid, now, next, left: m.yrs - (kid ? 0 : 1), kept: u ? k || 0 : 0 }; }).sort((a, b) => Math.max(b.now, b.next) - Math.max(a.now, a.next) || byO(a.m, b.m)); }
/* the people who are not players. Paid by level, from the bank, and never under the line */
const STAFF$ = [0, 100, 215, 360], staffPay = S => ['head', 'trainer', 'teacher', 'scouts'].reduce((a, k) => a + ((S.staff[k] || {}).pay || 0), 0);
/* what the league pays a stretch, and what a stretch left you with. A stretch from an older save had no such payment */
const leaguePay = S => Math.round(LEAGUE$ * dear(S) / 4), netOf = h => h.gate + (h.tv || 0) - h.wages;
const upkeep = S => Math.round((AR.run(S) + UPKEEP.gym[S.gym]) * dear(S)), /* a stretch's bills, each on its own, and all of them */
  bills = S => ({ pay: Math.round(payroll(S) / 4), tax: Math.round(tax(S) / 4), staff: Math.round(staffPay(S) / 4), run: upkeep(S) }), wages = S => Object.values(bills(S)).reduce((a, b) => a + b, 0), floorOf = S => r5(FLOOR$ * dear(S)), costOf = (S, what, k) => { const c = GYM$[k == null ? S.gym : k]; return c == null ? null : r5(c * dear(S)); };
/* what a man asks for. He knows a little of what is coming, so a long deal for a riser costs more now, and less than waiting */
const comes = (m, p) => { const l = outlook(m, p == null ? eyes(m) : p); return l.reduce((a, b) => a + b, 0) / l.length; };
const ask = (S, m, yrs, k) => PY.pay(S.year, yrs > 1 ? Math.max(m.o, m.o + .6 * (comes(m, m.pp) - m.o)) : m.o, m.y, (yrs > 1 ? .95 : 1.08) * (m.y > 11 ? .88 : 1) * (k || 1));

function rng(tag) {
  let h = 1779033703; for (const c of String(tag)) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = h << 13 | h >>> 19; }
  let a = h >>> 0;
  const r = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  r.pick = l => l[Math.floor(r() * l.length)];
  r.n = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.28318 * r());
  r.shuf = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  r.w = w => { let x = r() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) if ((x -= w[i]) < 0) return i; return w.length - 1; };
  return r;
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const flair = m => clamp(48 + m.pts * 1.5 + (/star/.test(m.a || '') ? 8 : 0), 45, 97);
const byO = (a, b) => b.o - a.o || (a.i < b.i ? -1 : 1);

/* a club's quality: its five, the best of them counting most, and the five behind them (blend in rotation.js). The same sum for you and for them */
const weigh = (f, b) => TE.blend(f.map(o => [o, 0]), b.map(o => [o, 0]));
function quality(men) { const l = men.map(m => m.o).sort((a, b) => b - a); return weigh(l.slice(0, 5), l.slice(5, TE.TEN)); }
/* WHERE A MAN CAN PLAY is in rotation.js. steps: how far a spot is from the nearest one he is listed at, 0 is listed. offPts: what it costs him there. The page shows the same number */
const away = (p, k) => Math.abs(SPOTS.indexOf(p) - k), steps = TE.far, offPts = TE.off, plays = TE.legal;
const spotOff = (m, k) => Math.max(0, steps(m, k) - 1);          // in practice one spot over is fine
/* anywhere he is not listed is a strain, an emergency. Nobody picks more of it than the roster forces, whatever the ratings say. The nearest man goes first */
const strain = (m, k) => plays(m, k) ? 0 : 100 + 10 * steps(m, k) + away(m.p, k), strainOf = (S, ids) => ids.reduce((a, i, k) => a + strain(man(S, i), k), 0);

/* no two men in one shirt number (the numbers are ours, not the real ones) */
const shirt = (S, m) => { m.hurt = 0; while (S.roster.some(q => q.no === m.no)) m.no = m.no % 54 + 1; m.mine = 1; return RO.settle(m, S.year); };

/* THE EXPANSION DRAFT. Every club of the season locks in its 8 best by rating. Everyone else is left open, and a new club fills its
   roster from them, one spot at a time, from three names. A name you pass on goes back in, and may be read out again. */
const KEEP = 8, START = TE.TEN, XSPOT = [...SPOTS, ...TE.BENCH.map(g => TE.GROUPS[g].n)], KIND = { vet: 'Good now', kid: 'Could improve', one: 'One big skill' };
const SK = ['D', 'P', 'S', 'I'], topSkill = m => SK.slice().sort((a, b) => m[b] - m[a])[0], CLIMB = 6, rises = m => m.y <= KID && m.pp >= m.o + CLIMB;   // what the room can see: a kid with a long way to go
function openExpansion(S) {
  const by = {}; for (const m of DATA.men) (by[m.t] = by[m.t] || []).push(m); const pool = []; for (const t in by) pool.push(...by[t].sort(byO).slice(KEEP).map(m => m.i));   // a club of 8 or fewer opens nobody
  const top = pool.map(i => DATA.men.find(m => m.i === i)).sort(byO).slice(0, 16), depth = top.reduce((a, m) => a + m.o, 0) / Math.max(1, top.length);
  /* A POINT TO PROVE. In a season when the clubs leave little open, the men they left play above their rating in year one, so a new club stands the same chance in 1974 as in 2019 */
  S.prove = clamp(Math.round(PROVE - depth), 0, 7); S.xp = { k: 0, clubs: Object.keys(by).length, open: pool.length, pool, passed: {}, kind: {} }; return S.xp;
}
/* three names for the spot being filled: a steady hand, a kid on the way up, and a man with one big skill */
function three(S) {
  const x = S.xp, r = rng(S.tag + ':xp' + x.k), at = x.k < 5 ? [x.k] : TE.GROUPS[TE.BENCH[x.k - 5]].at, near = m => Math.min(...at.map(k => steps(m, k))), D = new Map(DATA.men.map(m => [m.i, m])), all = x.pool.filter(i => !S.gone[i]).map(i => D.get(i)), left = all.sort((a, b) => near(a) - near(b)), out = [];   // the nearest to the spot first
  const own = left.filter(m => !near(m)), base = own.length >= 3 ? own : left.slice(0, 3);
  /* now and then a name you passed on comes up again */
  const seen = base.filter(m => x.passed[m.i]), back = seen.length && r() < BACK ? r.pick(seen) : null, fresh = base.filter(m => !x.passed[m.i] || m === back), src = fresh.length >= 3 ? fresh : base;
  const slot = { vet: [l => l.filter(m => m.y >= 6), m => m.o - (nearEnd(S, m) ? 2 : 0)], kid: [l => l.filter(rises), m => m.y <= KID ? m.pp * .6 + m.o * .4 : 0], one: [l => l.filter(m => !rises(m)), m => m[topSkill(m)] - m.o * .4 - (nearEnd(S, m) ? 4 : 0)] };
  const take = (kind, m) => { if (m && !out.some(q => q.m === m)) out.push({ kind, m, back: !!x.passed[m.i] }); };
  if (back) take(rises(back) ? 'kid' : back.y >= 6 && back.o >= 66 ? 'vet' : 'one', back);
  for (const kind of ['vet', 'kid', 'one']) { if (out.some(q => q.kind === kind)) continue; const [f, v] = slot[kind], free = src.filter(m => !out.some(q => q.m === m)); let l = f(free); const vet = out.find(q => q.kind === 'vet'); if (kind === 'kid' && vet) { const low = l.filter(m => m.o <= vet.m.o - 2); if (low.length) l = low; } if (!l.length) l = free.length ? free : left.filter(m => !out.some(q => q.m === m)); l.sort((a, b) => v(b) - v(a)); take(kind, r.pick(l.slice(0, kind === 'kid' ? 2 : Math.max(DEEP, Math.ceil(l.length * .22))))); }
  for (const q of out) if (q.kind === 'kid' && !rises(q.m)) q.kind = q.m.y >= 6 ? 'vet' : 'one'; return out.sort((a, b) => 'vko'.indexOf(a.kind[0]) - 'vko'.indexOf(b.kind[0]));
}
/* the deal he brings with him from his old club */
const xdeal = (S, m) => { const r = rng(S.tag + ':xd' + m.i); return { pay: PY.pay(S.year, m.o, m.y, .8 + r() * .35), yrs: m.y <= 4 ? 2 + Math.floor(r() * 2) : 1 + Math.floor(r() * 2) }; };
function takeOne(S, m, seen) { const x = S.xp; for (const q of seen) if (q.m !== m) x.passed[q.m.i] = 1; S.gone[m.i] = 1; S.roster.push(shirt(S, { ...m, ...xdeal(S, m), from: m.t, f: flair(m), en: 100, pop: 0, with: 1 })); x.k++; if (x.k >= START) { schedule(S); S.five = bestFive(S); S.offers = offers(S); openPhone(S); } }
/* the office's own picks. auto: the best now, with an eye on next year. now: the best rated. kid: the fewest years in the league */
const LEAN = { auto: m => m.o * .94 + m.pp * .06, now: m => m.o, kid: m => -m.y * 100 + m.pp };
const autoOf = l => l.map((q, i) => i).sort((a, b) => LEAN.auto(l[b].m) - LEAN.auto(l[a].m))[0];
function autoDraft(S, how) { if (!S.xp) openExpansion(S); const v = LEAN[how || 'auto']; while (S.xp.k < START) { const l = three(S); takeOne(S, l.slice().sort((a, b) => v(b.m) - v(a.m))[0].m, l); } return S; }
/* club: which of the three, or one you made (club-maker.js) */
function newRun(seed, club, year, carry) {
  const tag = seed + ':' + (year || 1983); const r = rng(tag + ':club'), used = {}, S = { v: SAVE, id: noName(), idn: [], seed, tag, year: year || 1983, n: 1, at: {}, years: [], titles: 0, banners: 0, club: CLUBS[club] || club, usd: 1, cash: r5(500 * PY.scale(year || 1983)), rival: {}, streak: 0, fans: 5200, W: 0, L: 0, stretch: 0, roster: [], five: [], lib: {}, fresh: {}, got: [], worn: {}, reps: {}, found: {}, clash: {}, know: {}, mile: {}, prog: [], carry: {}, sys: {}, lastP: [], fnd: 0, gym: 0, arena: 0, scout: 0, tix: 1, table: {}, big: [], hist: [], gone: used, news: [], cool: {}, foe: null, promise: null, phone: [], debt: 0 };
  load(S); farewell(S);
  for (const t in DATA.clubs) S.table[t] = { W: 0, L: 0 };
  /* what you found in other runs comes along: the combos and which drills fight. The drills themselves have to be learned again */
  for (const k of (carry && carry.found) || []) if (BK.combos[k]) S.carry[k] = 1; for (const k of (carry && carry.clash) || []) S.clash[k] = 1;
  S.coach = r.pick(Object.keys(HEADS)); S.staff = { head: { n: S.coach, lv: 1, pay: r5(STAFF$[1] * dear(S)), with: 0 }, trainer: null, teacher: null, scouts: null }; for (const s of SY) S.sys[s] = (s === 'half' || s === 'man' ? 1.5 : 1) + (HEADS[S.coach].includes(s) ? 1.2 : 0); const w_ = carry && SYS[carry.walls] ? carry.walls : null; if (w_) { S.walls = w_; for (const s of SYS[w_].from || [w_]) { S.sys[s] += WALLS; S.know[s] = 2; } if (SYS[w_].rare) S.open = { [w_]: 1 }; } learn(S, 'start'); S.fresh = {}; S.got = [];
  S.picks = [1, 2].map(k => ({ y: S.year + k, t: 'me', h: 'me' }));
  openStretch(S); return S;
}
/* STAFF. Four jobs, one clear thing each. Three years with you and a man goes up a level, and his pay does not */
const JOBS = { head: 'Head coach', teacher: 'Assistant coach', trainer: 'Trainer', scouts: 'Scout' }, HELP = 'Ada Finch,Moe Castell,Ines Roy,Gil Marsh,Dee Ocampo,Sam Yarrow,Ola Brandt,Rex Tilley,Fay Moreno,Hugh Lowry,Tess Albright,Ike Dunbar'.split(',');
const TOLL = 9, CHANGE = .12, CARE = 4, SAFE = .25, BROKEN = .07;   // a trainer's level is worth this much energy a stretch, and this much less risk.
const lvl = (S, k) => (S.staff[k] || {}).lv || 0;
/* who is out there this year for one job: somebody you can afford, and somebody good. Now and then one of them is from your own club (ROLES.staff) */
const hirable = (S, job) => RO.staff(S, job, hirable_(S, job)); function hirable_(S, job) { const r = rng(S.tag + ':hire' + job), now = S.staff[job], mk = (n, lv, x) => ({ n, lv, pay: r5(STAFF$[lv] * dear(S)), fee: r5(STAFF$[lv] * .5 * dear(S) * (1 - perk(S, 'hire'))), with: 0, ...x }); if (job === 'head') return r.shuf(Object.keys(HEADS).filter(n => n !== now.n)).slice(0, 2).map((n, k) => mk(n, k ? 2 + (r() < .25 ? 1 : 0) : 1)); return r.shuf(HELP.filter(n => !Object.values(S.staff).some(w => w && w.n === n))).slice(0, 2).map((n, k) => mk(n, k ? job === 'scouts' ? 2 : r() < .25 ? 3 : 2 : 1)); }
function hire(S, job, c) { if (S.cash < c.fee || S.hired) return false; S.hired = 1; BKS.put(S, 'fee', -c.fee, c.n); const { fee, ...who } = c; S.staff[job] = who; RO.hired(S, job, c); if (job === 'head') { S.coach = who.n; for (const s of SY) if (!likes(S, s)) S.sys[s] *= 1 - CHANGE; look(S); } if (job === 'scouts') S.scout = Math.min(2, who.lv); learn(S); return true; }   // a new head coach: everybody forgets a little of what the old one taught
function fire(S, job) { if (job === 'head') return; S.staff[job] = null; if (job === 'scouts') S.scout = 0; }
const man = (S, id) => S.roster.find(m => m.i === id);
const five = S => S.five.map(id => man(S, id));
/* no club is ever picked clean: at THIN men it stops letting anybody go */
const THIN = 7, spare = (S, t) => clubMen(S, t).length > THIN;
const clubMen = (S, t) => DATA.men.filter(m => m.t === t && !S.gone[m.i]);
const clubQ = (S, t) => quality(clubMen(S, t).filter(m => !m.hurt));   // a man who is hurt helps nobody
const lift = (S, m) => S.n === 1 && m.from ? S.prove || 0 : 0;
/* tired legs cost little until a man is worn out (under 50), then a lot: a star at 70 still starts */
const tired = m => m.en >= 50 ? (100 - m.en) / 25 : 2 + (50 - m.en) / 8, fit = m => !m.out && !m.hurt, bench = S => S.roster.filter(m => !S.five.includes(m.i) && fit(m)).sort(byO);
/* THE FIVE AS A FIVE. Five needs want five different men (WANTS in roles.js: a man's role says which he covers), two men who know each other are worth something, and there is only one ball */
/* MISS: what a job nobody does costs the five, in the team's number. The owner (2026-12-31) was told again and again to start a 77 for an 80: a man three better is the better starter, so a job is worth less than that (.5 here is about 2.5 OVR of one starter) */
const MISS = .5, FITS = -.15, LINK = .3, LINKS = 5, HOG = 19;
const covered = men => RO.jobs(men);
/* what two men did together before this world began is real. After that only what they did here counts (with) */
const mates = {}, FAM = {}; for (const [n, l] of RAW.fam || []) for (const a of l) for (const b of l) if (a !== b) FAM['r' + a + 'r' + b] = n;
function link(S, a, b) { const f = FAM[a.i + b.i]; if (f) return f; if ((a.with || 0) > 1 && (b.with || 0) > 1) return Math.min(a.with, b.with) + ' seasons together here'; const k = a.i + b.i + Math.min(S.year, S.y0 + 1); if (!(k in mates)) { const A = world(S.seed).get(a.i), B = world(S.seed).get(b.i); let n = 0, t = ''; if (A && B) if (!A.made && !B.made) for (const y in A.r) if (+y < S.year && +y <= S.y0 && B.r[y] && B.r[y].t === A.r[y].t) { n++; t = A.r[y].t; } mates[k] = n > 1 ? `${n} seasons together in ${CITY[t].city}` : ''; } return mates[k]; }
const hogs = men => Math.max(0, men.filter(m => m.pts >= HOG).length - 3), fitPts = (jobs, links, hog) => (RO.WANTS.length - jobs.filter(x => x != null).length) * -MISS + Math.min(LINKS, links) * LINK - hog * .8 + FITS;
function chem(S, men) { men = men || five(S); const jobs = covered(men), links = []; for (let i = 0; i < men.length; i++) for (let j = i + 1; j < men.length; j++) { const why = link(S, men[i], men[j]); if (why) links.push({ a: men[i], b: men[j], why }); } const hog = hogs(men); return { jobs, links, hog, v: fitPts(jobs, links.length, hog) }; }
const lvOf = TE.level, effO = (S, m, k) => m.o + lift(S, m) - (k == null ? 0 : offPts(m, k)) - tired(m) * (lvOf(m) < 0 ? TE.EASE : 1), effB = (S, m, g) => m.o + lift(S, m) - TE.offIn(m, g) - tired(m) * (lvOf(m) < 0 ? TE.EASE : 1);
/* THE FIVE BEHIND THE FIVE, in their places: guard, guard, forward, forward, big. null where the roster has nobody. S.sub is what you chose. Whoever of them starts, is hurt or is gone leaves his place to the best man left */
function subs(S) { const P = bench(S), at = [null, null, null, null, null], room = TE.ROOM.slice(); (S.sub || []).forEach((id, j) => { const m = id && P.find(q => q.i === id); if (m && !at.includes(m) && TE.fits(m, TE.BENCH[j])) { at[j] = m; room[TE.BENCH[j]]--; } }); const l = TE.share(P.filter(m => !at.includes(m)), (m, g) => m.o - TE.offIn(m, g), room); TE.BENCH.forEach((g, j) => { if (!at[j]) at[j] = l[g].shift() || null; }); return at; }
/* the ten who play, and what a man is in it: 'five', 'sub' or 'out' */
const ten = S => [...five(S), ...subs(S).filter(Boolean)], placeOf = (S, m) => S.five.includes(m.i) ? 'five' : subs(S).includes(m) ? 'sub' : 'out';
const benchQ = S => { const b = subs(S).map((m, j) => m ? effB(S, m, TE.BENCH[j]) : 60); return b.reduce((a, c) => a + c, 0) / b.length; };
const backs = (S, l) => l.map((m, j) => m ? [effB(S, m, TE.BENCH[j]), lvOf(m)] : [60, 0]), myQ = S => { const f = five(S); return TE.blend(f.map((m, k) => [effO(S, m, k), lvOf(m)]), backs(S, subs(S))) + chem(S, f).v; };
/* THE BEST FIVE. Every five the roster can make, in every order, and nobody where he is not listed unless
   the roster forces it. The highest rated men start (the owner's call): the sum of what each man is rated at his spot (rated). The likeliest fives are tried first, and it stops when no five left could beat the best one, so nothing is guessed.
   TIRED LEGS AND HOW FIVE MEN FIT NEVER KEEP A BETTER MAN OUT. They only choose between two fives as good as each other. A tired man starts, on light minutes when he is on auto. So a man on the bench with a higher number has a reason the page can say (whySits): he is hurt, better men play where he can, or he would be lower at the spot.
   o.must: men who stay in. o.lock: men who stay where they stand. o.from: choose from these men only */
const PERM = (() => { const l = [], go = (a, r) => r.length ? r.forEach((x, i) => go([...a, x], r.filter((_, j) => j !== i))) : l.push(a); go([], [0, 1, 2, 3, 4]); return l; })();
/* what a man is worth at a spot by his number alone: his OVR, less what the spot costs him. Tired legs do not count, and nor does how the five fit: only two fives as good as each other are told apart by that */
const rated = (m, k) => m.o - offPts(m, k), rate = (S, ids) => ids.reduce((a, id, k) => a + rated(man(S, id), k), 0), rateB = (S, l) => l.reduce((a, m, j) => a + (m ? m.o - TE.offIn(m, TE.BENCH[j]) : 0), 0);
function pickFive(S, o) {
  o = o || {}; let P = o.from || S.roster.filter(fit); if (P.length < 5) P = [...P, ...S.roster.filter(m => !m.out && !P.includes(m)).sort(byO)].slice(0, Math.max(5, P.length)); if (P.length < 5) P = [...P, ...S.roster.filter(m => !P.includes(m))].slice(0, 5);
  if (P.length > 9 && !o.from) { /* a man with five better men at every spot of his can never start */ const keep = P.filter(m => (o.must || []).includes(m.i) || SPOTS.some((_, k) => plays(m, k) && P.filter(q => plays(q, k) && rated(q, k) > rated(m, k)).length < 5)); if (keep.length > 4 && TE.seats(keep, () => 0).every((m, k) => plays(m, k))) P = keep; }
  const n = P.length, E = P.map(m => SPOTS.map((_, k) => rated(m, k))), F = P.map(m => SPOTS.map((_, k) => effO(S, m, k))), T = P.map(m => Math.max(...SPOTS.map((_, k) => rated(m, k)))), R = P.map(m => SPOTS.map((_, k) => strain(m, k))), L = P.map((a, i) => P.map((b, j) => i < j && link(S, a, b) ? 1 : 0)), must = (o.must || []).map(i => P.findIndex(m => m.i === i)), sets = [];
  /* nobody has to stay, and nobody has to stand where he is not listed: the highest sum there is comes from TE.seats, and only the fives that reach it are looked at */
  const ways = (s, best) => { let c = null; for (const q of PERM) best = one(s, q, best, () => { if (c == null) { let links = 0; for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) links += L[Math.min(s[a], s[b])][Math.max(s[a], s[b])]; const men = s.map(x => P[x]); c = fitPts(covered(men), links, hogs(men)); } return c; }); return best; };
  /* one five in one order. As good as the best so far: how they fit, who is fresh, and then who stands where he stood */
  const one = (s, q, best, fitOf) => { if (o.lock && o.lock.some((id, k) => id && P[s[q[k]]].i !== id)) return best; let bad = 0, v = 0; for (let k = 0; k < 5; k++) { bad += R[s[q[k]]][k]; v += E[s[q[k]]][k]; } if (best && (bad > best.bad || bad === best.bad && v < best.v - 1e-9)) return best; let w = fitOf(); for (let k = 0; k < 5; k++) { const x = s[q[k]]; w += F[x][k] * .2 - (away(P[x].p, k) + (S.five[k] === P[x].i ? 0 : .1)) * 1e-4; } return !best || bad < best.bad || v > best.v + 1e-9 || w > best.w ? { bad, v, w, ids: q.map(x => P[s[x]].i) } : best; };
  if (!must.length && !o.lock) { const top = TE.seats(P, rated); if (top.every((m, k) => m && plays(m, k))) { const V = top.reduce((a, m, k) => a + rated(m, k), 0), J = SPOTS.map((_, k) => P.map((m, x) => x).filter(x => plays(P[x], k)).sort((a, b) => E[b][k] - E[a][k])), up = [0, 0, 0, 0, 0, 0]; for (let k = 4; k >= 0; k--) up[k] = up[k + 1] + E[J[k][0]][k]; let best = null; const seen = new Set(), go = (k, s, v) => { if (k === 5) { const id = s.slice().sort((a, b) => a - b); if (seen.has(id.join())) return; seen.add(id.join()); best = ways(id, best); return; } for (const x of J[k]) { if (v + E[x][k] + up[k + 1] < V - 1e-9) break; if (!s.includes(x)) go(k + 1, [...s, x], v + E[x][k]); } }; go(0, [], 0); return best.ids; } }
  const go = (i, s) => { if (s.length === 5) { if (!must.some(x => !s.includes(x))) sets.push({ s, top: s.reduce((a, x) => a + T[x], 0) }); return; } if (n - i < 5 - s.length) return; go(i + 1, [...s, i]); go(i + 1, s); };
  go(0, []); sets.sort((a, b) => b.top - a.top); let best = null; for (const { s, top } of sets) { if (best && !best.bad && top < best.v - 1e-9) break; best = ways(s, best); } return best.ids;
}
const bestFive = S => pickFive(S);
/* how far the ten who play are from the best ten, in the team's own number, and who would start or sit. from and to are places in the five, or -1 for the bench. sub: only the bench would change */
function lineup(S) { const best = bestFive(S), B = { ...S, five: best, sub: null }, all = [...new Set([...S.five, ...best])], a = subs(S), b = subs(B), gap = strainOf(S, S.five) > strainOf(S, best) ? Math.max(.1, rate(S, best) - rate(S, S.five)) : Math.max(0, rate(S, best) - rate(S, S.five), rate(S, best) + rateB(S, b) - rate(S, S.five) - rateB(S, a)), moves = all.map(i => ({ m: man(S, i), from: S.five.indexOf(i), to: best.indexOf(i) })).filter(x => x.from !== x.to); return { best, now: myQ(S), top: myQ(B), gap, moves, sub: b.filter(m => m && !a.includes(m) && !S.five.includes(m.i)) }; }
const setBest = S => { const l = lineup(S); S.five = l.best; S.sub = null; S.mine = 0; return l; };
/* why a man stands where he is not listed: none (nobody on the roster plays there), hurt (whoever does is hurt), or busy (whoever does is needed somewhere else) */
function whyOff(S, k) { const own = S.roster.filter(m => plays(m, k) && !m.out); return !own.length ? 'none' : !own.some(fit) ? 'hurt' : 'busy'; }
/* A BETTER NUMBER THAN A STARTER'S, AND HE SITS. Why, for the page. hurt. you: your choice, Best lineup would start him. spot: m is the worst of the better men at the spots he plays. drop: he would be OVR o at SPOTS[at], and that is less than who starts there. null: no starter has a lower number */
function whySits(S, m, L) { const f = five(S); if (S.five.includes(m.i) || m.o <= Math.min(...f.map(q => q.o))) return null; if (!fit(m)) return { k: 'hurt' }; if ((L || lineup(S)).best.includes(m.i)) return { k: 'you' }; const at = SPOTS.map((_, k) => k).filter(k => plays(m, k)).sort((a, b) => offPts(m, a) - offPts(m, b)), k = at.find(k => m.o > f[k].o); return k == null ? { k: 'spot', at: at[0], m: f[at.slice().sort((a, b) => f[a].o - f[b].o)[0]] } : { k: 'drop', at: k, o: rated(m, k), m: f[k] }; }
/* MOVING A MAN. Whoever goes up has to be listed for the place. A starter who sits takes the bench place he is listed for: when it is not the one left open, the bench is made again. to: a place in the ten, 0 to 4 the five and 5 to 9 the bench. Whoever stands there takes his place, if he had one. Hands back null when it can be done, or why not: { m: who, k: where he is not listed } or { hurt } . An emergency is allowed only when it is one: no lineup of these men has less of it */
function mayMove(S, id, to) {
  const m = man(S, id); if (!fit(m)) return { m, hurt: 1 }; const f = S.five.slice(), s = subs(S), from = f.includes(id) ? f.indexOf(id) : s.indexOf(m) < 0 ? -1 : 5 + s.indexOf(m), o = to < 5 ? man(S, f[to]) : s[to - 5]; if (o === m) return { m, same: 1 };
  if (to >= 5 && from >= 0 && from < 5 && !o) return { m, k: to }; const bad = (q, at) => at < 5 ? !plays(q, at) : !TE.fits(q, TE.BENCH[at - 5]); if (to < 5) f[to] = id; if (from >= 0 && from < 5 && o) f[from] = o.i;
  const no = bad(m, to) ? { m, k: to } : o && from >= 0 && (from < 5 || to >= 5) && bad(o, from) ? { m: o, k: from } : null; if (!no) return null; const st = strainOf(S, f); return no.k < 5 && st && st <= strainOf(S, bestFive(S)) ? null : no.k >= 5 && !bench(S).concat(five(S)).some(q => q !== m && TE.fits(q, TE.BENCH[no.k - 5])) ? null : no;
}
function move(S, id, to) { const no = mayMove(S, id, to); if (no) return no; const s = subs(S).map(m => m && m.i), from = S.five.includes(id) ? S.five.indexOf(id) : s.indexOf(id) < 0 ? -1 : 5 + s.indexOf(id), o = to < 5 ? S.five[to] : s[to - 5], put = (i, at) => { if (at < 5) S.five[at] = i; else s[at - 5] = i; }; put(id, to); if (from >= 0) { if (from >= 5 && o && !TE.fits(man(S, o), TE.BENCH[from - 5])) s.fill(null); else put(o || null, from); } S.sub = s; S.mine = 1; return null; }
/* MINUTES, AND THE CHEAP WAYS BACK (rotation.js). setMin: v is -1, 0, 1 or null for auto. drainOf: what a stretch of that does to his energy, before the drills */
const setMin = (S, m, v) => { if (v == null) delete m.mn; else m.mn = v; }, tollOf = (S, wind) => Math.max(4, TOLL - (wind || 0) - (myPack(S).deep2 ? SAT : 0) - perk(S, 'legs') - AR.fx(S, 'floor')), drainOf = (S, m, v, place, wind) => clamp(m.en + TE.drain(m.en, place || placeOf(S, m), v == null ? lvOf(m) : v, tollOf(S, wind), lvl(S, 'trainer') * CARE), 10, 100) - m.en;
/* what can be done for him before the drills: { night, light, rub }, each { on: done already, v: energy he gets, no: why not, cost } */
const rubLeft = S => lvl(S, 'trainer') - (S.rub || 0);
function eases(S, m) { const E = TE.EASY, early = S.phase === 'plan' || !S.phase, ok = early && fit(m) && placeOf(S, m) !== 'out', gain = v => Math.round(Math.min(v, 100 - m.en)), base = !early ? 'late' : !fit(m) ? 'hurt' : !ok ? 'out' : m.en >= 99.5 ? 'full' : null, cost = r5(E.cost * dear(S)); return { night: { on: !!m.nite, v: m.nite || gain(E.night), no: m.nite ? early ? null : 'late' : base }, light: { on: !!m.skip, v: m.skip || gain(E.light), no: m.skip ? early ? null : 'late' : !early || !fit(m) || m.en >= 99.5 ? base || 'late' : null }, rub: { on: !!m.rub, v: gain(E.rub), cost, no: m.rub ? 'done' : base === 'out' ? null : base ? base : !S.staff.trainer ? 'none' : rubLeft(S) < 1 ? 'busy' : S.cash < cost ? 'cash' : null } }; }
/* one of them, on or off again. The trainer cannot be taken back: he has done it */
function ease(S, m, what) { const e = eases(S, m)[what]; if (e.no) return false; const key = { night: 'nite', light: 'skip', rub: 'rub' }[what]; if (e.on) { m.en = Math.max(10, m.en - m[key]); delete m[key]; return true; } m.en = Math.min(100, m.en + e.v); m[key] = e.v || 1; if (what === 'rub') { S.rub = (S.rub || 0) + 1; BKS.put(S, 'rub', -e.cost, m.n); } return true; }
/* WHY THE BEST LINEUP WANTS ONE MAN FOR ANOTHER, in a few plain words, for the key that offers it (the owner: "explain why someone should start over someone else. It's not very clear"). The first that is true: he is hurt, he is not listed there, or the other has the better number at a spot he plays */
function whySwap(S, inn, out) { const k = S.five.indexOf(out.i), a = nm(inn), b = nm(out), up = inn.o - out.o; return !fit(out) ? `${b} is hurt` : k >= 0 && steps(out, k) ? `${b} is not a ${SPOTS[k]}` : up > 0 ? `${a} is ${up} OVR better than ${b}` : `${a} fits the spots better`; }
/* WHO A STRETCH IS AGAINST: its big night and its other games, in order, from the dice of that stretch. The road leans toward clubs that play one way.
   met: the big nights before it. The first one of a year is the club that put you out in the spring, and the last is somebody you met: a club that beat you first, one you have not played yet next, one you beat last, and of those the latest */
function drawStretch(S, k, met) {
  const r = rng(S.tag + ':stretch' + k), codes = Object.keys(DATA.clubs), strong = codes.filter(t => !met.includes(t) && clubMen(S, t).length).sort((a, b) => clubMen(S, b)[0].o - clubMen(S, a)[0].o).slice(0, 9);
  const how = t => { const h = S.hist.find(h => h.big0 === t); return h ? h.won ? 1 : 0 : .5; }, back = k === 3 ? met.slice().sort((a, b) => how(a) - how(b) || met.indexOf(b) - met.indexOf(a))[0] : k === 0 && S.foe && DATA.clubs[S.foe] ? S.foe : null, big = back || r.pick(strong);
  const oth = codes.filter(t => t !== big), id = Object.fromEntries(codes.map(t => [t, knownFor(S, t)])), theme = r.pick([...new Set(Object.values(id))]), pool = [...r.shuf(oth), ...r.shuf(oth)].map((t, i) => [t, (id[t] === theme ? 0 : .55) + r() + (i >= oth.length ? .35 : 0)]).sort((a, b) => a[1] - b[1]).map(x => x[0]); return { big, opp: r.shuf(pool.slice(0, GAMES[k] - 1)) };
}
/* THE SCHEDULE OF THE SEASON (S.cal): who every game is against, drawn once on the first day, and it never moves. l: one row a stretch, { big, opp }. A run saved before there was one gets it here: the open stretch stays
   as it is, the ones not open yet are drawn now, and of the ones already played only the big night is known (opp: null) */
function schedule(S) {
  if (S.cal && S.cal.y === S.year) return S.cal; const l = []; for (let k = 0; k < GAMES.length; k++) l.push(k < S.stretch ? { big: S.big[k] || (S.hist[k] || {}).big0, opp: null } : k === S.stretch ? { big: S.now.big, opp: S.now.opp.slice() } : drawStretch(S, k, l.map(q => q.big))); return S.cal = { y: S.year, l };
}
function openStretch(S) {
  WO.fit(S); const k = S.stretch, { big, opp } = S.cal && S.cal.y === S.year ? S.cal.l[k] : drawStretch(S, k, S.big), back = k === 3 || k === 0 && big === S.foe, mix = {}; if (!S.big.includes(big)) S.big.push(big); for (const t of opp) { const i = knownFor(S, t); mix[i] = (mix[i] || 0) + 1; }
  S.now = { big, id: knownFor(S, big), mix, opp: opp.slice(), old: back && S.rival[big] ? S.rival[big] : null, foe: k === 0 && back ? 1 : 0 }; S.eye = 0;
  if (S.n > 1 || S.stretch) openPhone(S);
}
/* the last time you met the club of the next big night, when it was a big night of this season and nothing came after it. So a page may say "last time", and who did it */
const lastMet = S => { const o = S.now.old, i = S.hist.findIndex(h => h.big0 === S.now.big), C = S.cal; return !o || S.now.foe || i < 0 || C && C.l.slice(i + 1, S.stretch).some(q => !q.opp || q.opp.includes(S.now.big)) ? null : o; };

/* PRACTICE, AND WHAT IT BUILDS.
   You fill a few slots with drills. Each drill works at one or two WAYS TO PLAY (S.sys, 0 to 10 each, and never on a page), works some of the men, and costs legs. Certain drills on one day click into a COMBO.
   A way to play goes up with work and slips when nobody works on it. How well it can be run is held down by the five who have to run it (caps). What the player sees of all this is the
   TEAM SHAPE (shape), eight categories in a few steps, and his team's NAME (who). */
const RATE = .53, TOP = 11, OVERCAP = .22, WEAR = [1, .85, .7, .58, .5], LIKES = 1.25, LEG = 2.4, HEAVY = 1.7, HEAVY_K = .82, FIGHT = .5, HOT = .24, HOT_MAN = 2.5, HOT_SYS = 1.2, FIRST_TIME = 2, IDLE = 4, SLIP = [.08, .035], NEWMEN = .22, SUMMER = .05, KNOW = .5, CAPS = { brk: [67, 2.15], half: [68, 2.05], pnr: [72, 2.15], post: [70, 2.2], three: [72, 1.95], man: [71, 2.05], zone: [69, 2], press: [68, 2], reb: [70, 2.2], clu: [70, 2.3], deep: [66, 2.1] };
const MOST_SLOTS = 6, slotsOf = S => Math.min(MOST_SLOTS, 3 + S.gym + (lvl(S, 'teacher') ? 1 : 0) + (S.stretch ? 0 : perk(S, 'slot'))), inGroup = (S, m, who) => { if (m.skip) return false; const p = [m.p, ...(m.also || [])], any = l => p.some(q => l.includes(q)); return who === 'all' || (who === 'five' ? S.five.includes(m.i) : who === 'bench' ? !S.five.includes(m.i) : who === 'kids' ? isKid(m) : who === 'guards' ? any(['PG', 'SG']) : who === 'wings' ? any(['SG', 'SF']) : any(['PF', 'C'])); };
/* what the men on the floor have for each way to play, in their own ratings. sub: the bench behind them */
function suitedTo(men, sub) { const off = sub && sub.length ? sub.slice(0, 3).map(m => m.o) : [60]; while (off.length < 3) off.push(60); const a = k => men.reduce((x, m) => x + m[k], 0) / men.length, best = (k, n, l) => { const q = (l && l.length ? l : men).map(m => m[k]).sort((x, y) => y - x).slice(0, n); return q.reduce((x, y) => x + y, 0) / q.length; }, big = men.filter(m => /PF|C/.test(m.p)), gd = men.filter(m => /PG|SG/.test(m.p)); return { brk: a('P'), half: (a('P') + a('S')) / 2, pnr: best('P', 1, gd) * .55 + best('I', 1, big) * .45, post: best('I', 1, big) * .6 + a('I') * .4, three: best('S', 3), man: a('D'), zone: best('D', 1, big) * .4 + a('D') * .35 + a('I') * .25, press: a('P') * .5 + a('D') * .5, reb: best('I', 2) * .6 + a('I') * .4, clu: best('o', 1) * .6 + (58 + 2.6 * Math.min(12, men.reduce((x, m) => x + m.y, 0) / men.length)) * .4, deep: off.reduce((x, y) => x + y, 0) / 3 * .75 + a('P') * .25 }; }
const likes = (S, s) => (HEADS[S.coach] || []).includes(s);
/* how high these men can run it, whatever they have been taught */
const caps = (S, men) => { const v = suitedTo(men || five(S), subs(S).filter(Boolean).sort(byO)), o = {}; for (const s of SY) o[s] = Math.round(clamp(5 + (v[s] - CAPS[s][0]) / CAPS[s][1] * .5 + (likes(S, s) ? .5 + .25 * S.staff.head.lv : 0) + KNOW * ((S.know || {})[s] || 0) + RO.lift(men || five(S), s, S.year), 3, 10) * 10) / 10; return o; };
const levels = S => { const c = caps(S), o = {}; for (const s of SY) o[s] = S.nosys ? 0 : Math.min(S.sys[s], c[s]); return o; };
/* a club you play has its ways too: what its real men are best at beside the rest of the league that year, and what that era played */
let csc = {}; function clubSys(S, t) { const l = clubMen(S, t).sort(byO).slice(0, 7), key = S.seed + S.year + t + l.map(m => m.i + m.o).join(); if (csc[key]) return csc[key]; const base = csc['b' + S.seed + S.year] || (() => { if (Object.keys(csc).length > 4000) csc = {}; const all = Object.keys(DATA.clubs).map(c => { const q = DATA.men.filter(m => m.t === c); return suitedTo(q.slice(0, 7), q.slice(5, 8)); }), o = {}; for (const s of SY) { const m = all.reduce((a, q) => a + q[s], 0) / all.length; o[s] = [m, Math.sqrt(all.reduce((a, q) => a + (q[s] - m) ** 2, 0) / all.length) || 1]; } return csc['b' + S.seed + S.year] = o; })();
  if (!l.length) return Object.fromEntries(SY.map(s => [s, 3])); const v = suitedTo(l, clubMen(S, t).sort(byO).slice(5, 8)), z = {}, r = rng(S.seed + ':sys' + t + Math.floor(S.year / 4)); for (const s of SY) z[s] = (v[s] - base[s][0]) / base[s][1] + r.n() * .45; const mean = SY.reduce((a, s) => a + z[s], 0) / SY.length, o = {}; for (const s of SY) o[s] = clamp(4.2 + (z[s] - mean) * 1.9 + mean * .5 + (BK.era(s, S.year) - 1) * 4, .5, 9.5); for (const side of ['O', 'D']) { const top = SY.filter(s => SYS[s].side === side).sort((a, b) => o[b] - o[a])[0]; o[top] = Math.min(9.5, o[top] + 1.2); } return csc[key] = o; }
/* WHO A TEAM IS. A NAME, a STEP and what each step puts on the floor. The words are in drills.js (SYS), what a step does to a trip is PERK in game.js.
   YOURS IS EARNED. How well you play each way is levels(): the work, held down by the men. The best of them gives you your name when it gets past AT[1], and it goes up a step past AT[2] and AT[3],
   one at most a practice. Leave it alone, or trade away the men who ran it, and it slips a step, but only after a stretch of warning. Another way takes your name over when it is LEAD better.
   Beside it you have a SIDE: the best other way from another category. It shows its first step only, until the club has earned more (HONORS).
   S.id: { m, s, w } your name, its step and whether it is slipping, { d, ds, dw } the same for your side, best: { way: the furthest it ever got }, yrs: what each season ended as */
const AT = [0, 3.3, 5.6, 7.9], SLACK = .35, LEAD = .5, WALLS = 1.6, QUICK = 1.35, RARE_AT = 4.6, RARE_UP = .9, noName = () => ({ m: null, s: 0, w: 0, d: null, ds: 0, dw: 0, best: {}, yrs: [] });
const opened = S => BK.RARE.filter(k => (S.open || {})[k]), ways = S => [...SY, ...opened(S)];
/* how well you play it, a rare one too: that is the two it grew out of, once both are there */
const skill = (S, L, k) => { const f = SYS[k].from; if (!f) return L[k] || 0; const [a, b] = f.map(q => L[q]); return Math.min(a, b) < RARE_AT ? 0 : Math.min(10, (a + b) / 2 + RARE_UP); };
const roof = (S, k) => { const C = caps(S), f = SYS[k].from; return f ? (C[f[0]] + C[f[1]]) / 2 + RARE_UP : C[k]; }, stepAt = v => v >= AT[3] ? 3 : v >= AT[2] ? 2 : v >= AT[1] ? 1 : 0;
/* THE HONORS. What the club has been, counted once a season when it is over */
const countOf = { fear: S => S.id.yrs.filter(y => y.s === 3).length, row: S => { let n = 0; const Y = S.id.yrs, l = Y[Y.length - 1]; for (let i = Y.length - 1; i >= 0 && l && Y[i].m === l.m && Y[i].s >= 2; i--) n++; return n; }, kinds: S => Object.values(S.id.best).filter(v => v >= 2).length, fears: S => Object.values(S.id.best).filter(v => v >= 3).length };
const fearIn = (S, m) => S.id.yrs.filter(y => y.m === m && y.s === 3).length;
const honors = S => Object.keys(HONORS).map(k => { const h = HONORS[k], [c, n] = h.need, at = Math.min(n, countOf[c](S)), got = !!(S.hon || {})[k]; return { k, n: h.n, say: h.say, how: h.how.replace('{n}', n), at, need: n, got }; }), hon = (S, k) => !!(S.hon || {})[k];
function strike(S) { S.id.yrs.push({ y: S.year, m: S.id.m, s: S.id.s }); S.hon = S.hon || {}; const out = honors(S).filter(h => !h.got && h.at >= h.need); for (const h of out) S.hon[h.k] = S.n; return out.map(h => h.k); }
const sideMost = S => hon(S, 'all') ? 3 : hon(S, 'two') ? 2 : 1;
/* look at it again. practice: after a practice, when a step can be won. close: at the end of a stretch, when one can be lost. Anything else only says what is slipping. Hands back what happened, for the people who talk about it */
function look(S, when) {
  const I = S.id, L = levels(S), out = [], tell = (k, m, s, x) => { const e = { k, m, s, n: S.n, st: S.stretch, ...x }; out.push(e); }, v = k => skill(S, L, k), all = ways(S);
  if (when === 'practice') {
    const top = all.slice().sort((a, b) => v(b) - v(a))[0];
    if (!I.m) { if (v(top) >= AT[1]) { I.m = top; I.s = 1; I.w = 0; tell('up', top, 1, { first: 1 }); } }
    else if (top !== I.m && v(top) >= AT[1] && v(top) > v(I.m) + (hon(S, 'many') ? 0 : LEAD)) { const was = I.m, s0 = I.s; I.m = top; I.s = Math.max(1, Math.min(s0, stepAt(v(top)))); I.w = 0; tell('new', top, I.s, { was, s0 }); }
    else if (I.s < 3 && v(I.m) >= AT[I.s + 1]) { I.s++; I.w = 0; tell('up', I.m, I.s); }
    if (I.m) I.best[I.m] = Math.max(I.best[I.m] || 0, I.s);
  }
  if (I.m) { const low = v(I.m) < AT[I.s] - SLACK; if (!low) I.w = 0; else if (when === 'close' && I.w) { const m = I.m; I.s--; I.w = 0; if (!I.s) I.m = null; tell('down', m, I.s); } else if (!I.w) { I.w = when === 'close' ? 1 : 0; if (I.w) tell('warn', I.m, I.s); } }
  /* the side */
  const c = I.m && SYS[I.m].cat, l = I.m ? all.filter(k => k !== I.m && SYS[k].cat !== c && !(SYS[I.m].from || []).includes(k) && v(k) >= AT[1]).sort((a, b) => v(b) - v(a)) : [], keep = I.d && I.d !== I.m && SYS[I.d].cat !== c && v(I.d) >= AT[1] - SLACK * 2;
  if (!keep || when === 'practice' && l[0] && l[0] !== I.d && v(l[0]) > v(I.d) + LEAD) { const n = l[0] || null; if (n !== I.d && (when || I.d)) { I.d = n; I.ds = 0; if (n) tell('side', n, 1); } }
  I.ds = I.d ? Math.max(1, Math.min(sideMost(S), stepAt(v(I.d)))) : 0;
  if (when) for (const e of out) { if (e.k === 'up' || e.k === 'new') { for (let s = 1; s <= e.s; s++) for (const k of SYS[e.m].from || [e.m]) Object.keys(DR).filter(i => DR[i].src === `step:${k}:${s}`).forEach(i => unlock(S, i, 'Your identity')); } }
  if (out.length) S.idn = [...(S.idn || []), ...out].slice(-6); return out;
}
/* A CLUB YOU PLAY HAS A NAME TOO, every season, from its real men and what that year played */
const CLUB_AT = [6.8, 8.4]; function clubName(S, t) { const v = clubSys(S, t), w = k => v[k] * (k === 'clu' || k === 'deep' ? .9 : 1), q = SY.slice().sort((a, b) => w(b) - w(a)); let m = q[0]; for (const k of BK.RARE) { const f = SYS[k].from; if (f.every(x => q.indexOf(x) < 3) && (k !== 'gun' || S.year >= BK.LINE_YEAR)) m = k; } const z = SYS[m].from ? (v[SYS[m].from[0]] + v[SYS[m].from[1]]) / 2 + .6 : v[m]; return { m, s: z >= CLUB_AT[1] ? 3 : z >= CLUB_AT[0] ? 2 : 1, d: q.find(k => SYS[k].cat !== SYS[m].cat && !(SYS[m].from || []).includes(k)), ds: 0 }; }
const knownFor = (S, t) => clubName(S, t).m;
/* everything a page needs to say who a team is. team: 'me' or a club */
const lineOfPerk = (S, m, s) => { const l = SYS[m].perks[s - 1][0]; return Array.isArray(l) ? l[S.year >= BK.LINE_YEAR ? 1 : 0] : l; };
const perksOf = (S, m, s, most) => [1, 2, 3].slice(0, most || 3).map(k => ({ k: m + k, step: k, say: lineOfPerk(S, m, k), on: k <= s, one: SYS[m].perks[k - 1][1], many: SYS[m].perks[k - 1][2] }));
function who(S, team) {
  const me = team === 'me', I = me ? S.id : clubName(S, team), m = I.m, Q = SYS[m]; if (!m) return { m: null, n: 'No identity yet', is: 'nobody in particular', cat: null, step: 0, stepName: STEPS[0], perks: [], side: null, ans: [], slip: 0 };
  return { m, n: Q.n, a: Q.a, is: Q.is, work: Q.work, cat: Q.cat, step: I.s, stepName: STEPS[I.s], perks: perksOf(S, m, I.s), now: lineOfPerk(S, m, Math.max(1, I.s)), rare: !!Q.rare, slip: me && (I.w || skill(S, levels(S), m) < AT[I.s] - SLACK) ? 1 : 0, ans: Q.ans.map(k => ({ m: k, n: SYS[k].n, cat: SYS[k].cat })), side: I.d ? { m: I.d, n: SYS[I.d].n, a: SYS[I.d].a, cat: SYS[I.d].cat, step: I.ds, perks: perksOf(S, I.d, I.ds) } : null };
}
/* THE TEAM SHAPE: how good a team is in each category. step 0 to 4, and a word: Weak, OK or Strong. Stamina is how deep they are and what the best ten have left */
const SHAPE = [2, 3.6, 5.2, 7], WORDS = ['Weak', 'Weak', 'OK', 'OK', 'Strong'];
function shapeRaw(S, team) { const me = team === 'me', L = me ? levels(S) : clubSys(S, team), o = {}; for (const c of CK) { const l = SY.filter(k => SYS[k].cat === c).map(k => L[k]).sort((a, b) => b - a); o[c] = Math.min(10, l[0] + (l[1] || 0) * .1 + (l[2] || 0) * .05); } if (me) { const l = S.roster.filter(m => !m.out).sort(byO).slice(0, TE.TEN), e = l.reduce((a, m) => a + m.en, 0) / l.length; o.legs = o.legs * .5 + e / 20; } else o.legs = o.legs * .5 + 3.6; return o; }
const shape = (S, team) => { const o = shapeRaw(S, team || 'me'); return CK.map(c => { const s = SHAPE.filter(x => o[c] >= x).length; return { c, n: CATS[c].n, step: s, of: SHAPE.length, word: WORDS[s] }; }); };
/* what a man is best at, and the one he helps most: the category of his top skill */
const bestCat = m => CK.find(c => CATS[c].sk === topSkill(m));
/* HOW GOOD A TEAM IS, IN ONE NUMBER: its best ten, the five counting most (blend in rotation.js). like: what it plays like on the legs it has tonight */
function overall(S, team) { if (team !== 'me') { const o = Math.round(clubQ(S, team)); return { o, like: o }; } const l = S.roster.filter(m => !m.out && !m.hurt), o = Math.round(quality(l)), w = l.slice().sort(byO).slice(0, TE.TEN).map(m => m.o - Math.max(0, tired(m) - 1.5)); return { o, like: Math.min(o, Math.round(weigh(w.slice(0, 5), w.slice(5)))) }; }
/* WHAT COMES NEXT, in words. It looks ahead with the last practice you ran for it (or a fair one) and says how many more like it would do. It never promises a number of anything else */
const FAIR = 1.7, FAR = 9;
function progress(S, plan) {
  const I = S.id, L = levels(S), m = I.m || ways(S).slice().sort((a, b) => skill(S, L, b) - skill(S, L, a))[0], Q = SYS[m], f = Q.from || [m], next = I.m ? I.s + 1 : 1; if (next > 3) return { m, next: 0, kind: I.w ? 'slip' : 'top', say: I.w ? `Go back to ${Q.work}, or you lose a step.` : `As strong as it gets. Keep practicing ${Q.work}.` };
  const T = { ...S, sys: { ...S.sys } }, C = caps(S), base = S.lastP && S.lastP.length ? S.lastP : null, one = f.reduce((a, k) => a + (plan || base || []).reduce((x, d) => x + (DR[d].sys[k] || 0) * .85, 0), 0), idle = one < .3, u = (idle ? FAIR : Math.max(.5, one)) / f.length; let n = 0;
  if (I.w && idle) return { m, next, kind: 'slip', say: `Nobody is working on ${Q.work}. One more stretch and you lose a step.` };
  if (roof(S, m) < AT[next] - .05) return { m, next, kind: 'men', say: I.m ? `The next step of ${Q.n} needs ${Q.men}.` : `${Q.n} needs ${Q.men}.` };
  while (n < FAR && skill(T, Object.fromEntries(SY.map(k => [k, Math.min(T.sys[k], C[k])])), m) < AT[next]) { for (const k of f) push(T, C, k, u); n++; } n = Math.max(1, n);
  const W = ['', 'One', 'Two', 'Three', 'Four'][n], need = W ? `About ${W.toLowerCase()} more good ${n === 1 ? 'practice' : 'practices'} of ${Q.work}` : ''; return { m, next, kind: idle ? 'idle' : 'on', n, need: need && need + '.', say: need ? `${need} to ${next === 1 ? `become ${Q.n}` : `reach ${STEPS[next]}`}.` : I.m ? `The next step is far off. Keep practicing ${Q.work}.` : `An identity is far off. Keep practicing ${Q.work}.` };
}
/* could these men be that? 2: made for it, 1: could work, 0: the wrong men */
const suits = (S, k) => { const r = roof(S, k); return r >= AT[3] - .4 ? 2 : r >= AT[2] ? 1 : 0; };

/* TAKING IT AWAY. Before a big night, and every two games of a series, there is one thing you can change: play your own game, or take away the thing they are known for. It costs you something (SYS.away, COST in game.js),
   it works better if you have done your homework (a scout, a day spent on the opponent), and it works less every time they have just seen it */
const TAKE = .5, READ = .07, SEEN = .22, takes = (S, n) => clamp(TAKE - READ * (S.scout + (S.eye ? 1 : 0)) + SEEN * (n || 0), .2, 1);
function choice(S, t, used) { const W = who(S, t), Q = SYS[W.m].away, k = takes(S, used); return { them: W, own: { k: 'own', n: 'Play our game', say: S.id.m ? `Do what we do best: ${SYS[S.id.m].a}.` : 'Run what we practiced.', cost: 'Nothing changes for them' }, take: { k: 'take', n: Q[0], say: `Takes away ${k < .4 ? 'most of' : k < .7 ? 'some of' : 'a little of'} ${SYS[W.m].a}.`, cost: `The cost: ${Q[1][0].toLowerCase() + Q[1].slice(1)}.` }, homework: S.scout + (S.eye ? 1 : 0), seen: used || 0 }; }
/* about what the steps come to, points a night, so a hand that is not yours can choose. tools/perks.js measures it */
const WORTH = [0, .9, 1.9, 3.1], TOLL_ = { orb: .8, rim: .7, out: .7, run: .8, myrim: .8, legs: .8 }, HITS = { orb: ['reb'], run: ['brk', 'gun', 'press'], myrim: ['post', 'pnr'], rim: ['zone', 'tower'], out: ['man'], legs: [] };
const autoPlan = (S, t, used) => { const W = clubName(S, t), c = SYS[W.m].away[2]; return WORTH[W.s] * (1 - takes(S, used)) > TOLL_[c] + (HITS[c].includes(S.id.m) ? .4 * WORTH[S.id.s] : 0) + .2 ? 'take' : 'own'; };
/* THEY DO IT TOO. In a series the other bench looks at who you are and takes it away when that pays, by the same sum: used is how often they have, and it wears off the same way. left: what is left of your steps */
function foePlan(S, n) { const I = S.id, u = n.foe || 0; if (!I.m || S.noid) return { take: false }; const left = clamp(TAKE - READ + SEEN * u, .2, 1), c = SYS[I.m].away[2]; return WORTH[I.s] * (1 - left) > TOLL_[c] + .1 ? { take: true, left, say: SYS[I.m].away[0] } : { take: false }; }
/* the steps two clubs bring to a game. A team with an answer to the other one's name takes some of it (ANSWER, by its own step) */
const ANSWER = [0, .14, .24, .34], packOf = (I, foe) => { const o = {}, cut = m => foe && foe.m && SYS[m].ans.includes(foe.m) ? 1 - ANSWER[foe.s] : 1; if (I.m) for (let s = 1; s <= I.s; s++) o[I.m + s] = cut(I.m); if (I.d) for (let s = 1; s <= I.ds; s++) o[I.d + s] = cut(I.d); return o; };
const myPack = (S, t) => S.noid ? {} : packOf(S.id, t && clubName(S, t)), sigOf = S => { if (S.noid || !hon(S, 'set') || !S.id.m) return null; const [set, sys] = { brk: ['give', 'half'], half: ['flex', 'half'], pnr: ['pnr', 'pnr'], post: ['post', 'post'], three: ['pindown', 'three'], clu: ['iso', 'half'], gun: ['kick', 'three'], tower: ['post', 'post'] }[S.id.m] || ['horns', 'half']; return { n: `the ${S.club.sig || S.club.mark[0].toUpperCase() + S.club.mark.slice(1)}`, set, sys }; };
/* HOW DRILLED A CLUB IS, whatever its name. The best few things it does, and what it cannot do at all. Points a night against a real club, which has done all of this for years */
const DRILLED = 5.2, LEAGUE = .63, SPREAD = [.34, .2, .14, .1, .08, .06, .04, .04]; const drilled = S => { const L = levels(S), l = CK.map(c => Math.max(...SY.filter(k => SYS[k].cat === c).map(k => L[k] * BK.era(k, S.year)))).sort((a, b) => b - a); return DRILLED * (l.reduce((a, v, i) => a + v / 10 * SPREAD[i], 0) - LEAGUE); };
/* the same in words, for a page */
const drilledSay = v => v > .6 ? 'Better than most' : v > -.6 ? 'About average' : v > -1.6 ? 'A step behind' : 'Far behind';

/* THE LIBRARY. What you know, and how the rest comes to you */
const has = (S, id) => !!S.lib[id], count = S => Object.keys(S.lib).length;
function unlock(S, id, why) { if (has(S, id)) return false; S.lib[id] = S.n * 10 + S.stretch; S.fresh[id] = 1; S.got.push({ id, why }); return true; }
function learn(S, when) { const src = q => Object.keys(DR).filter(i => DR[i].src === q); if (when === 'start') { BK.START.forEach(i => unlock(S, i, '')); if (S.year >= BK.LINE_YEAR) unlock(S, 'walkb', ''); }
  const h = S.staff.head; src(`head:${h.n}:0`).forEach(i => unlock(S, i, h.n)); if (h.with >= 1) src(`head:${h.n}:1`).forEach(i => unlock(S, i, h.n)); if (S.staff.teacher && BK.ASST[S.staff.teacher.n]) unlock(S, BK.ASST[S.staff.teacher.n], S.staff.teacher.n); for (const j of ['trainer', 'scouts']) for (let k = 1; k <= lvl(S, j); k++) src(j + ':' + k).forEach(i => unlock(S, i, S.staff[j].n)); for (let k = 1; k <= S.gym; k++) src('gym:' + k).forEach(i => unlock(S, i, 'The new gym'));
  for (const k in S.mile) if (S.mile[k]) src('mile:' + k).forEach(i => unlock(S, i, BK.MILE[k])); for (const k in S.id.best) for (let s = 1; s <= S.id.best[k]; s++) src(`step:${k}:${s}`).forEach(i => unlock(S, i, 'Your identity')); if (S.fans >= BK.MILE_FANS) { S.mile.fans = 1; src('mile:fans').forEach(i => unlock(S, i, BK.MILE.fans)); }
  if (when === 'stretch' && S.taught !== S.n) { const v = teachers(S)[0]; if (v) { S.taught = S.n; unlock(S, v.id, v.m.n); } } if (when === 'summer') { const e = src0('era').filter(i => +DR[i].src.slice(4) <= S.year && !has(S, i))[0]; if (e) unlock(S, e, 'The league'); } }
const src0 = k => Object.keys(DR).filter(i => DR[i].src.startsWith(k + ':'));
/* the old hands of your roster who know a drill you do not. One of them speaks up a season, once he has been around a while */
const teaches = m => m.y < BK.VET_Y ? [] : Object.keys(BK.VET).filter(id => { const v = BK.VET[id], p = [m.p, ...(m.also || [])]; return (!v.sk || m[v.sk] >= v.at) && (!v.y || m.y >= v.y) && (!v.who || p.some(q => (v.who === 'guards' ? ['PG', 'SG'] : ['PF', 'C']).includes(q))); });
const teachers = S => S.roster.filter(m => !m.out && (m.st || 0) + (m.with || 0) > 2).flatMap(m => teaches(m).filter(id => !has(S, id)).map(id => ({ id, m })));
/* the combos that are true in this run. The first list always, and some of the second */
const liveC = {}; const live = S => liveC[S.seed] || (liveC[S.seed] = [...Object.values(BK.combos).filter(c => !c.wild), ...rng(S.seed + ':wild').shuf(Object.values(BK.combos).filter(c => c.wild)).slice(0, BK.WILD)]), knownC = (S, c) => !!(S.found[c.id] || S.carry[c.id]);
const metNeed = (S, c) => { const f = five(S); return !c.need ? true : c.need === 'towers' ? S.roster.filter(m => fit(m) && [m.p, ...(m.also || [])].some(p => /PF|C/.test(p)) && m.I >= 78).length > 1 : c.need === 'old' ? f.filter(m => m.y >= 8).length > 2 : c.need === 'kids' ? S.roster.filter(isKid).length > 3 : likes(S, c.need.slice(6)); };
const inOrd = (c, ids) => { const at = c.of.map(d => ids.indexOf(d)); return at.every((x, k) => x >= 0 && (!k || x > at[k - 1])); }, holds = (c, ids) => c.of.every(d => ids.includes(d));
const clicks = (S, ids) => live(S).filter(c => holds(c, ids) && (!c.ord || inOrd(c, ids)) && metNeed(S, c)), fights = ids => BK.CLASH.filter(q => ids.includes(q[0]) && ids.includes(q[1]));
const clashKey = q => q[0] + '.' + q[1], wearOf = (S, id) => WEAR[Math.min(WEAR.length - 1, S.worn[id] || 0)], legsOf = ids => ids.reduce((a, d) => a + DR[d].legs, 0), heavy = ids => ids.length > 1 && legsOf(ids) > HEAVY * ids.length;
/* one push on one way to play. Slower the higher it is, much slower past what these men can run, faster under a coach who loves it */
const push = (S, C, s, u) => { const L = S.sys[s], d = u * RATE * (1 - L / TOP) * (L >= C[s] ? OVERCAP : 1) * (likes(S, s) ? LIKES : 1) * (hon(S, 'many') && S.id.m !== s ? QUICK : 1); S.sys[s] = clamp(L + d, 0, 10); return S.sys[s] - L; };
/* what each drill on the list would count for, before luck: its wear, a fight, a heavy day, the talk before it, the gym */
const weights = (S, ids) => { const cl = fights(ids), hv = heavy(ids) ? HEAVY_K : 1; let lift = 1; return ids.map(id => { const k = wearOf(S, id) * (cl.some(q => q.includes(id)) ? FIGHT : 1) * hv * GYM[S.gym] * lift; lift += DR[id].x.lift || 0; return k; }); };
/* what this list would build, as far as you know. Nothing here tells you about a combo you have not found. ways: by way to play (for a hand that is not on a page). cats: by category, in arrows, 1 to 3.
   name: what it does for who you are: up (a step is there to be won), on (it feeds your name), off (it does nothing for it) */
const ARROW = [.05, .45, 1.1], arrows = v => ARROW.filter(x => v >= x).length, toCats = ways => { const o = BK.byCat(ways), r = {}; for (const c of CK) if (arrows(o[c] || 0)) r[c] = arrows(o[c]); return r; };
function preview(S, ids) {
  const T = { ...S, sys: { ...S.sys } }, C = caps(S), w = weights(S, ids), sys = {}, legs = five(S).reduce((a, m) => a + ids.reduce((b, id) => b + (inGroup(S, m, DR[id].who) ? DR[id].legs * LEG : 0) - (DR[id].x.rest || 0), 0), 0) / 5 - Math.max(0, slotsOf(S) - ids.length) * IDLE, add = (s, v) => sys[s] = (sys[s] || 0) + v; ids.forEach((id, k) => { for (const s in DR[id].sys) add(s, push(T, C, s, DR[id].sys[s] * w[k])); }); const cs = clicks(S, ids).filter(c => knownC(S, c)); for (const c of cs) for (const s in c.sys) add(s, push(T, C, s, c.sys[s] * (S.found[c.id] ? 1 : FIRST_TIME)));
  const I = S.id, now = Object.fromEntries(SY.map(k => [k, Math.min(T.sys[k], C[k])])), best = ways(S).slice().sort((a, b) => skill(S, now, b) - skill(S, now, a))[0], m = I.m || best, feeds = (SYS[m].from || [m]).some(k => (sys[k] || 0) > .12), up = I.m ? I.s < 3 && skill(S, now, m) >= AT[I.s + 1] : skill(S, now, m) >= AT[1];
  return { sys, ways: sys, cats: toCats(sys), name: { m, kind: up ? 'up' : feeds ? 'on' : 'off', step: I.m ? I.s : 0, over: I.m && best !== m && skill(S, now, best) > skill(S, now, m) + LEAD ? best : null }, w, legs, combos: cs, clash: fights(ids).filter(q => S.clash[clashKey(q)]), heavy: heavy(ids), wind: ids.reduce((a, d) => a + (DR[d].x.wind || 0), 0) };
}
/* what one drill would do by itself today, by category, in arrows */
const drillCats = (S, id) => { const T = { ...S, sys: { ...S.sys } }, C = caps(S), k = wearOf(S, id), o = {}; for (const s in DR[id].sys) o[s] = push(T, C, s, DR[id].sys[s] * k); const r = toCats(o); if (!Object.keys(r).length) for (const c in DR[id].builds) r[c] = 0; return r; };
/* what one drill does for one man: skill, and a little rating. A kid keeps it, up to his potential. A veteran has it for the season */
const SKILL = [.95, .42], XP = [.135, .075], GOT = [3, 2], KID = 4, isKid = m => m.y <= KID;
/* XP is what the page calls the work on a skill: POINT of it is one point of that skill. It is counted in whole ones, so what a drill shows is what it gave. z: how well his shots went (form, below). It moves the skill only */
const POINT = 100;
function work(S, m, sk, k, kids, z) { const kid = isKid(m), a = kid ? 0 : 1; m.sg = m.sg || {}; m.sx = m.sx || {}; let up = 0, n = 0, xp = 0; if (sk) { const had = Math.round((m.sx[sk] || 0) * POINT); xp = m[sk] >= 99 ? 0 : Math.max(1, Math.round(POINT * k * (z || 1) * SKILL[a] * clamp((100 - m[sk]) / 26, .1, 1))); n = Math.floor((had + xp) / POINT); m.sx[sk] = (had + xp - n * POINT) / POINT; if (n) { n = Math.min(n, 99 - m[sk]); m[sk] += n; m.sg[sk] = (m.sg[sk] || 0) + n; m.pop += n; } } m.xp = (m.xp || 0) + k * XP[a] * (kid ? 1 + .12 * lvl(S, 'teacher') + (kids || 0) * .5 : 1); while (m.xp >= 1) { m.xp--; if ((m.got || 0) < GOT[a] && m.o < 97 && (!kid || m.o < m.pt)) { m.o++; m.got = (m.got || 0) + 1; up++; } } return { n, up, xp }; }
/* WHO TAKES PART: the men the drill is for, the ten who play first, then the rest by OVR, as many as there is room for on the floor (CREW, and WIDE_CREW where they stand in rows). The page shows every one of them, and nobody else learns anything */
const CREW = 10, WIDE_CREW = 15, ROWS = { slide: 1, run: 1, talk: 1 }, crew = (S, men, id, sat) => { const d = DR[id], t = subs(S), on = m => { const k = S.five.indexOf(m.i); return k >= 0 ? k : t.includes(m) ? 5 + t.indexOf(m) : 20; }; return men.filter(m => m !== sat && m.i !== sat && inGroup(S, m, d.who)).sort((a, b) => on(a) - on(b) || byO(a, b)).slice(0, ROWS[d.mode] ? WIDE_CREW : CREW); };
/* HOW A MAN'S SHOTS FALL TODAY, settled before the first of them, and then played (plays.js). SHOOTS: the drills with a shot in them, and how easy it is there. A man on fire makes them all, a cold one misses.
   form.r: his shots, one after another, 1 or 0. form.z: what the first of them do to his XP. Over a season it comes to nothing: a good day pays for a bad one */
const EASIER = [['line', 0], ['free', .16], ['layup', .24], ['post', .1], ['scrim', .06]], SHOOTS = Object.fromEntries(EASIER), SHOTS = 8, COUNTED = 4, SWAY = .5, COLD = .14, COLD_K = .45, shotOdds = (m, sk, mode) => clamp(.38 + (m[sk] - 50) / 110 + SHOOTS[mode], .35, .88);
function form(r, m, d, how) { const w = SHOOTS[d.mode]; if (w == null || !d.sk) return { r: '', z: 1 }; const p = shotOdds(m, d.sk, d.mode), l = Array.from({ length: SHOTS }, () => r() < p ? 1 : 0); if (how === 'hot') return { r: '1'.repeat(SHOTS), z: 1 }; if (how === 'cold') return { r: '0001' + '0'.repeat(SHOTS - 4), z: COLD_K }; return { r: l.join(''), z: 1 + SWAY * (l.slice(0, COUNTED).reduce((a, b) => a + b, 0) / COUNTED - p) }; }
/* A CALL THAT WORKED. You named the man and the play, and it went in: he learns from it, in the skill that shot leans on (GAME.SHOT). You told them how to guard and nobody scored: the man who made the stop learns Defense.
   It goes through work() like any drill, and a drill is k = 1. n is the XP a page shows: 100 is one full point of the skill, so it is worth less to a man who is good at it already. A basket that wins the night pays him again at the horn (win). A call that fails costs nothing.
   Only a call you made yourself pays, so a night that is skipped earns nothing. It is written down in B.xps during the night and given to him once, when the night is closed (earned) */
const CALLED = { made: .5, stop: .4, win: 1 }, XP100 = 100, learnt = (m, sk) => SKILL[isKid(m) ? 0 : 1] * clamp((100 - m[sk]) / 26, .1, 1);
function called(B, b, o, d0) {
  let m = null, sk = 'D', what = 'stop'; if (b.side === 0) { if (!b.made || !o.m || b.sh.m !== o.m) return null; m = o.m; sk = GM.SHOT[b.shot][1]; what = 'made'; }
  else { if (!o.d || B.s[1] - B.s[0] !== -d0 || B.G.orb) return null; const q = b.how === 'steal' || b.how === 'blocked' ? b.by : b.dm || b.reb; if (!q) return null; m = q.m; }
  if (m[sk] >= 99) return null; const x = { i: m.i, sk, what, n: Math.max(1, Math.round(CALLED[what] * learnt(m, sk) * XP100)) }; if (o.id === 'kid') x.kid = 1; return x;
}
function earned(S, l) { const by = {}; for (const x of l || []) { const m = S.roster.find(q => q.i === x.i); if (!m) continue; if (x.kid) m.proud = (m.proud || 0) + 1; const k = x.i + x.sk; (by[k] = by[k] || { m, sk: x.sk, n: 0 }).n += x.n; } for (const k in by) { const { m, sk, n } = by[k]; work(S, m, sk, n / XP100 / learnt(m, sk)); } }
/* A NEW COMBO SETS A MAN ON FIRE in the next drill that trains a skill (q.lit), one for every drill that finished one. If there is no such drill left, he is on fire in the first one of the day instead, and nothing says why.
   It has dice of its own, so the rest of the day falls as it always did. A starter who is on the floor goes first, and never the man who is on fire already */
const litDay = (S, ids, cs, men) => { const o = {}, can = k => k < ids.length && !!DR[ids[k]].sk && men.some(m => inGroup(S, m, DR[ids[k]].who)), next = k => { while (k < ids.length && !can(k)) k++; return k; }, done = new Set(cs.filter(c => !S.found[c.id]).map(c => Math.max(...c.of.map(d => ids.indexOf(d))))); for (const at of done) { const k = next(at + 1), j = k < ids.length ? k : next(0); if (j < ids.length) o[j] = 1; } return o; };
function practice(S, list) {
  MK.close(S);   // the games are next: whoever has not signed with you signs somewhere else
  const ids = [...new Set(list)].filter(id => has(S, id)).slice(0, slotsOf(S)), r = rng(S.tag + ':prac' + S.stretch + ids.join()), w = weights(S, ids), hv = heavy(ids), cl = fights(ids), before = { ...S.sys }, C = caps(S), men = S.roster.filter(fit), cs = clicks(S, ids), P = { ids, steps: [], sys: {}, combos: [], found: [], got: [], clash: cl, was: { m: S.id.m, s: S.id.s }, newClash: cl.filter(q => !S.clash[clashKey(q)]), heavy: hv, hots: 0, wind: 0, safe: 0, fans: 0, before, know: [] };
  const extras = x => { if (x.rest) men.forEach(m => m.en = Math.min(100, m.en + x.rest)); P.wind += x.wind || 0; P.safe = Math.max(P.safe, x.safe || 0); P.fans += x.fans || 0; if (x.eye) S.eye = 1; }, g0 = S.got.length; S.eye = 0; let sat = null; const lit = litDay(S, ids, cs, men), rl = rng(S.tag + ':lit' + S.stretch + ids.join()), rf = rng(S.tag + ':form' + S.stretch + ids.join());
  ids.forEach((id, k) => {
    const d = DR[id], q = { id, k: w[k], sys: {}, men: [], hot: null, lit: null, cold: null, snag: null, combos: [], on: [], xp: [] }, grp = crew(S, men, id, sat); sat = null; q.on = grp.map(m => m.i); let up = 1;
    if (d.sk && grp.length && r() < HOT) { q.hot = grp[r.w(grp.map(m => (m.f - 35) * (S.five.includes(m.i) ? 2 : 1)))].i; up = HOT_SYS; P.hots++; }
    if (lit[k]) { const free = grp.filter(m => m.i !== q.hot), on = free.filter(m => S.five.includes(m.i)), l = on.length ? on : free.sort(byO).slice(0, 2); if (l.length) { q.lit = l[rl.w(l.map(m => m.f - 35))].i; q.hot = q.hot || q.lit; up = HOT_SYS; P.hots++; } }
    for (const s in d.sys) q.sys[s] = push(S, C, s, d.sys[s] * w[k] * up); extras(d.x);
    if (SHOOTS[d.mode] != null && d.sk && grp.length > 2 && rf() < COLD) { const l = grp.filter(m => m.i !== q.hot && m.i !== q.lit); q.cold = l[Math.floor(rf() * l.length)].i; }
    for (const m of grp) { const hot = m.i === q.hot || m.i === q.lit, f = form(rf, m, d, hot ? 'hot' : m.i === q.cold ? 'cold' : ''), was = d.sk && [m[d.sk], Math.round(((m.sx || {})[d.sk] || 0) * POINT)], z = work(S, m, d.sk, w[k] * (hot ? HOT_MAN : 1), d.x.kids, f.z); if (d.sk) q.xp.push({ i: m.i, xp: z.xp, sk: d.sk, at: was[0], bar: was[1], r: f.r }); if (z.n || z.up) q.men.push({ i: m.i, sk: d.sk, n: z.n, up: z.up }); m.en = clamp(m.en - d.legs * LEG, 10, 100); }
    const worn = d.legs > 0 && grp.filter(m => m.en < 60); if (worn && worn.length && r() < .1 * d.legs) { const m = r.pick(worn); m.en = Math.max(10, m.en - 8); q.snag = m.i; sat = m; }
    S.reps[id] = (S.reps[id] || 0) + 1; P.steps.push(q);
  });
  /* a combo lands with the last of its drills */
  for (const c of cs) { const at = Math.max(...c.of.map(d => ids.indexOf(d))), q = P.steps[at], first = !S.found[c.id], sys = {}; for (const s in c.sys) sys[s] = push(S, C, s, c.sys[s] * (first ? FIRST_TIME : 1) * Math.min(...c.of.map(d => wearOf(S, d)))); extras(c.x); if (c.x.kids) men.filter(isKid).forEach(m => work(S, m, null, 1, c.x.kids)); q.combos.push({ id: c.id, sys, first }); P.combos.push(c.id); S.found[c.id] = (S.found[c.id] || 0) + 1; if (first) { P.found.push(c.id); S.fnd = (S.fnd || 0) + 1; if (c.gives) unlock(S, c.gives, c.n); if (c.know) { S.know[c.know] = (S.know[c.know] || 0) + 1; P.know.push(c.know); } if (c.opens) { S.open = { ...S.open, [c.opens]: 1 }; P.opens = c.opens; } } }
  for (const q of cl) S.clash[clashKey(q)] = 1; for (const id in DR) S.worn[id] = clamp((S.worn[id] || 0) + (ids.includes(id) ? 1 : -1), 0, WEAR.length - 1); const empty = Math.max(0, slotsOf(S) - ids.length); if (empty) men.forEach(m => m.en = Math.min(100, m.en + empty * IDLE));
  for (const s of SY) P.sys[s] = S.sys[s] - before[s]; P.cats = toCats(P.sys); S.lastP = ids; P.names = look(S, 'practice'); P.got = S.got.slice(g0); S.lastP = ids; P.men = five(S); P.roles = RO.train(S, P); P.film = P.found.reduce(a => a + FILM.earn(S, 'combo'), 0) + P.names.filter(e => e.k === 'up').reduce(a => a + FILM.earn(S, 'step'), 0); return P;
}

/* THE NIGHTS. Every point of a margin has a name: the men, how drilled they are, the building, and the bounce of the ball. That is edge. What a team is known for is not in it: that is played, trip by trip, and counted (game.js, PERK) */
const net = (S, t) => (myQ(S) - clubQ(S, t)) * .9, STYLE = { brk: 1, three: .8, press: .6, gun: 1.2, clu: .4 }, showOf = S => clamp((S.id.m ? (STYLE[S.id.m] || 0) * S.id.s : 0) + (S.id.d ? (STYLE[S.id.d] || 0) * .6 : 0) + levels(S).brk * .12 + levels(S).three * .12 - 1.2, -3, 3.5);
/* HOW WELL DOES THIS TEAM RUN THAT TONIGHT, 0 to 1. The one place it is asked: the game (game.js), how sharp a set looks (night.js) and what the booth says (booth.js) all come here.
   team: 'me' or a club. key: a way to play, a set, or a defense. Change what it is made of and all of them follow */
const RUNS_ON = { break: 'brk', pnr: 'pnr', horns: 'half', flex: 'half', give: 'half', back: 'half', iso: 'half', inb: 'half', kick: 'three', pindown: 'three' };
function runsAll(S, team) { const v = team === 'me' ? levels(S) : clubSys(S, team), o = {}; for (const k of SY) o[k] = clamp((v[k] || 0) / 10, 0, 1); return o; }   // every way at once, for a game about to start
const runs = (S, team, key) => runsAll(S, team)[RUNS_ON[key] || key] || 0;
/* the clubs as they come to a game. game.js plays it, and the sum above is all it is told about how good they are. The defense is the one they are known for, or the one they do best. Nobody played a zone before the rules let him: the wall is man to man that packs the paint */
const GM = root.GAME, topSide = (S, v, d) => SY.filter(s => SYS[s].side === d).sort((a, b) => v[b] * BK.era(b, S.year) - v[a] * BK.era(a, S.year))[0], bestD = (S, v, I) => { const k = [I.m, I.d].flatMap(m => m ? SYS[m].from || [m] : []).find(m => SYS[m].side === 'D') || topSide(S, v, 'D'); return k === 'zone' && S.year < BK.ZONE_YEAR ? 'man' : k; };
const leansOn = (S, team) => { const I = team === 'me' ? S.id : clubName(S, team), v = team === 'me' ? levels(S) : clubSys(S, team), o = [I.m, I.d].flatMap(m => m ? SYS[m].from || [m] : []).find(m => SYS[m].side === 'O') || topSide(S, v, 'O'); return [o, bestD(S, v, I)]; };
/* take: what is taken away tonight, and how much of it is left (SEEN). Their steps shrink by it, and it costs the club that does it */
const usFor = (S, t, plan, foe) => { const can = runsAll(S, 'me'), pk = myPack(S, t); if (foe && foe.take) for (const k in pk) pk[k] *= foe.left; const b = subs(S), l = [...five(S), ...b.filter(Boolean)]; return { men: l, sl: [0, 1, 2, 3, 4, ...TE.BENCH.filter((g, j) => b[j]).map(g => 5 + g)], lv: l.map(lvOf), can, def: leansOn(S, 'me')[1], pk, sig: sigOf(S), cost: plan === 'take' ? SYS[clubName(S, t).m].away[2] : null }; };
function themFor(S, t, plan, used, foe) { const l = clubMen(S, t).filter(m => !m.hurt).sort(byO).slice(0, TE.TEN + 2); if (l.length < 5) l.push(...DATA.men.filter(m => !S.gone[m.i] && m.t !== t && m.o < 68).slice(0, 5 - l.length)); /* short of men: they borrow */ const { five: seat, sub } = TE.ten(l), can = runsAll(S, t), I = clubName(S, t), pk = packOf(I, S.noid ? null : S.id), z = plan === 'take' ? takes(S, used) : 1; for (const k in pk) pk[k] *= z; return { men: [...seat, ...sub], sl: [0, 1, 2, 3, 4, ...TE.BENCH.map(g => 5 + g).slice(0, sub.length)], can, def: leansOn(S, t)[1], pk, cost: foe && foe.take ? SYS[S.id.m].away[2] : null }; }
const playOne = (S, tag, us, th, edge) => { const G = GM.play(GM.open(rng(tag), S.year, BK.era, us, th, edge, 0)); return { G, s: [G.T[0].pts, G.T[1].pts], m: G.T[0].pts - G.T[1].pts }; };
/* WHAT YOUR NAME DID, counted. log: { step: [how many, points on them, what they were worth against the same trips without] }, for a night or a whole stretch */
const addLog = (to, log) => { for (const k in log) { const a = to[k] || (to[k] = [0, 0, 0]); log[k].forEach((v, i) => a[i] += v); } return to; }, gainOf = log => Object.values(log || {}).reduce((a, l) => a + l[2], 0);
const stepOf = k => [k.slice(0, -1), +k.slice(-1)];
/* the steps that showed, the one that did the most first: { k, m, step, n (how many), a (a night, a whole number), what } */
const did = (log, n) => Object.keys(log || {}).filter(k => k !== 'sig' && log[k][0] >= .5).map(k => { const [m, s] = stepOf(k), c = Math.round(log[k][0]), a = Math.round(log[k][0] / (n || 1)); return { k, m, step: s, n: c, a, gain: log[k][2], what: SYS[m].perks[s - 1][(n > 1 ? a : c) === 1 ? 1 : 2], one: SYS[m].perks[s - 1][1], many: SYS[m].perks[s - 1][2] }; }).sort((a, b) => b.gain - a.gain);
/* did it swing the game? Won by no more than what the name was worth: without it this one is lost */
const HELD = .55, swung = (m, log) => m > 0 && gainOf(log) * HELD >= m;   // a lead leans back on itself (EASE in game.js), so a little over half of what a name makes is still there at the horn
/* a man's night, added to his box: games, points, rebounds, his best night, assists, steals, blocks. A save from before the last three were kept has only four of them */
const tally = (b, p) => { b[0]++; b[1] += p.pts; b[2] += p.reb; b[3] = Math.max(b[3], p.pts); [p.ast, p.stl, p.blk].forEach((v, i) => { b[4 + i] = (b[4 + i] || 0) + v; }); };
const without = (S, m) => { const Z = { ...S, roster: S.roster.filter(q => q !== m) }; if (S.five.includes(m.i)) Z.five = pickFive(Z, { must: S.five.filter(i => i !== m.i) }); return Z; };
function nights(S, P) {
  const tag = S.tag + ':games' + S.stretch + P.ids.join(), r = rng(tag), out = [], work_ = drilled(S), loud = AR.fx(S, 'section'), at = { men: 0, work: work_, luck: 0, n: S.now.opp.length, log: {}, box: {}, won: 0, id: { m: S.id.m, s: S.id.s, d: S.id.d } }, show = showOf(S);
  /* a night off: each man who has one sits out one game, the easiest there is. The men behind him play it */
  const easy = S.now.opp.map((t, k) => [k, clubQ(S, t) + (k % 2 ? 6 : 0)]).sort((a, b) => a[1] - b[1]).map(x => x[0]), sit = {}; S.roster.filter(m => m.nite && fit(m)).forEach((m, j) => { sit[easy[j % easy.length]] = m; }); at.mins = {}; for (const m of S.roster) if (fit(m)) at.mins[m.i] = [placeOf(S, m), lvOf(m)];
  S.now.opp.forEach((t, k) => {
    const Z = sit[k] ? without(S, sit[k]) : S, home = k % 2 === 0, men = net(Z, t), floor = home ? 3 + loud + show * .3 : -3, g_ = playOne(S, tag + k, usFor(Z, t), themFor(S, t), men + work_ + floor), m = g_.m, log = g_.G.T[0].log;
    for (const p of g_.G.T[0].P) { const b = at.box[p.m.i] || (at.box[p.m.i] = [0, 0, 0, 0, 0, 0, 0]); tally(b, p); }   // what each man did, for the book (records.js)
    at.men += men; at.luck += m - men - work_ - floor; addLog(at.log, log); const g = { t, home, s: g_.s, w: m > 0, rb: g_.G.T.map(q => q.st.reb), ot: g_.G.ot || 0, top: g_.G.T[0].P.slice().sort((a, b) => b.pts - a.pts)[0] }; if (swung(m, log)) { const d = did(log)[0]; at.won++; if (d) { g.sys = d.m; g.did = { n: d.n, what: d.what }; } } out.push(g);
  });
  for (const k of ['men', 'luck']) at[k] /= at.n;
  /* the few worth a word: an upset, a rout, a last second, a game your name won, a big night for one man, a run */
  let go = 0, best = -1, told = 0; const q0 = myQ(S); out.forEach((g, k) => {
    go = g.w ? go + 1 : 0; const d = Math.abs(g.s[0] - g.s[1]), c = DATA.clubs[g.t].city, dq = clubQ(S, g.t) - q0;
    if (g.w && dq > 5.5 && best < 0) { g.kind = 'upset'; g.say = `Upset! You beat ${c}.`; best = k; } else if (d >= 21) { g.kind = g.w ? 'rout' : 'bad'; g.say = g.w ? `You beat ${c} by ${d}.` : `${c} beats you by ${d}.`; } else if (g.sys && told < 3 && r() < .5) { told++; g.kind = 'sys'; g.say = `${g.did.n} ${g.did.what} made the difference.`; } else if (d === 1) { g.kind = g.w ? 'close' : 'bad'; g.say = g.w ? `You beat ${c} by one point!` : `One point short against ${c}.`; } else if (go === 5) { g.kind = 'run'; g.say = 'Five wins in a row.'; }
    else if (g.top.pts >= Math.max(27, g.top.m.pts * 1.45) && r() < .6) { g.kind = 'star'; g.who = g.top.m.i; g.say = `${nm(g.top.m)} scores ${g.top.pts} against ${c}.`; } }); for (const g of out) delete g.top;
  return { at, show, list: out };
}
/* THE BIG NIGHT: you watch the last WATCH seconds. All of it is played by game.js, from the tip. What is arranged is only which night you came on:
   of many nights these two clubs could have, one that is close with four minutes left (CLOSE_AT). A better club still comes in ahead more often, and what is between the two
   counts for more in the end than it does over a night (BIG_K). From there every trip is what it is */
const WATCH = 240, CLOSE_AT = 5, BIG_K = 3.4, BIG_IN = .42, BIG_LUCK = 2.8, ASKS = 2, LAST_OT = 75;
function bigNight(S, P, before, plan) {
  const t = S.now.big, tag = S.tag + ':big' + S.stretch + P.ids.join(), how = plan || autoPlan(S, t), n = net(S, t), edge = clamp(n + drilled(S) + 3 + AR.fx(S, 'section') - (S.now.old && S.now.old.won ? 1.5 : 0), -14, 13);
  return onCourt(S, { t, tag, ids: P.ids, how, n, edge, boost: BIG_K, want: r => clamp(edge * BIG_IN + r.n() * BIG_LUCK, -CLOSE_AT, CLOSE_AT), home: true });
}
/* A NIGHT YOU SIT AND WATCH, a big one or a deciding one. o.edge: points a night, from the same sum as any other game */
function onCourt(S, o) {
  const { t, tag, how, n, edge } = o, r = rng(tag), line3 = S.year >= BK.LINE_YEAR, E = { C: clamp(levels(S).clu * .55 - 1.6 + (S.id.m === 'clu' ? S.id.s * .4 : 0), -3, 3.5) }, P = { ids: o.ids };
  const us = usFor(S, t, how, o.foe), th = themFor(S, t, how, o.used, o.foe), lean = leansOn(S, 'me'), leanT = leansOn(S, t), want = Math.round(o.want(r)); let G = null; for (let k = 0, off = 99; k < 36 && off > (k > 8 ? 1 : 0); k++) { const g = GM.play(GM.open(rng(tag + 'n' + k), S.year, BK.era, us, th, edge, 0), q => q.q > 3 && q.t <= WATCH), d = Math.abs(g.T[0].pts - g.T[1].pts - want); if (d < off && !g.over) { off = d; G = g; } }
  G.boost = o.boost; G.slack = G.T[0].pts - G.T[1].pts - G.edge * (2880 - G.t) / 2880; const mine = us.men.slice(0, 5), theirs = th.men.slice(0, 5), s0 = [G.T[0].pts, G.T[1].pts];
  const B = { t, s: s0, start: s0.slice(), t0: G.t, n: 0, theirs, mine, home: o.home, beats: [], xps: [], lean, leanT, how, id: who(S, 'me'), idT: who(S, t), sig: us.sig && us.sig.n, E, can: k => us.can[RUNS_ON[k] || k] || 0, canT: k => th.can[RUNS_ON[k] || k] || 0, def: us.def, defT: th.def, G, edge, over: false, year: S.year, asked: { timeout: 0, late: 0 } }, floor = () => G.T[0].on.map(p => p.m);
  /* the man with the most tonight, on either side */
  B.top = k => G.T[k].P.slice().sort((a, b) => b.pts - a.pts || (a.m.i < b.m.i ? -1 : 1))[0];
  B.odds = m => clamp(.47 + (n * .5 + drilled(S) + (S.id.s || 0) * .8 - clubName(S, t).s * .8) / 60 + (m.o - 76) / 90, .22, .8);
  /* what the last ball needs, or null when this is not it */
  B.need = () => { const d = G.T[1].pts - G.T[0].pts; return !G.over && G.s === 0 && G.q > 3 && G.t <= 26 && d >= 0 && d <= (line3 ? 3 : 2) ? d : null; };
  B.chance = (m, three, last) => clamp(B.odds(m) + (last ? E.C / 60 - .06 : 0) - (three ? .2 - (m.S - 60) / 300 : 0), .12, .85);
  /* WHO TAKES THE BALL, AND HOW. Your best man on his own is always one answer. The rest are plays: a set of your own if the club has one, what you can really run, best first, and any last shot drill you ran
     this stretch. A kid may not make it, and grows if he does. A two may only tie it, and extra time leans on how well you close */
  let xt = null; B.extra = () => { if (xt == null) { const C = GM.copy(G); C.q = G.q + 1; C.t = 300; C.over = 0; C.T[0].pts = C.T[1].pts; xt = GM.odds(C, null, 160, rng(tag + 'x' + B.n)); } return xt; }; B.close = E.C;
  B.options = last => {
    const need = last ? B.need() : 0, all3 = need === 3, men = floor(), o = [], add = (id, m, three, p, play, why, sys, set) => { if (m && !o.some(q => q.m === m && q.play === play)) o.push({ id, m, three: !!three && line3, p: clamp(p, .08, .88), play, why, sys, set }); }, by = k => men.slice().sort((a, b) => b[k] - a[k]), top = men.slice().sort((a, b) => b.o - a.o), can = us.can, ready = s => clamp((can[s] - .32) / 5.5, -.05, .11), knows = v => v >= .75 ? 'We know it by heart' : v >= .5 ? 'Well practiced' : v >= .3 ? 'We know this one' : v >= .15 ? 'Still learning it' : 'Barely practiced', ran = id => P.ids.includes(id), drilled = id => ran(id) ? .05 : has(S, id) ? .02 : 0;
    add('star', top[0], all3, B.chance(top[0], all3, last) + drilled('iso') + (last ? drilled('last') - .08 : 0), 'One on one', last ? ran('last') ? 'You practiced this shot' : 'The defense expects it' : 'Your best man, alone', 'half', 'iso');
    if (us.sig) { const k = { post: 'I', three: 'S', kick: 'S', pnr: 'I' }[us.sig.set] || 'S', w = !!all3 || us.sig.sys === 'three' && line3, m = by(k)[0]; if (GM.GETS[us.sig.set]) add('play', m, w, B.chance(m, w, last) + ready(us.sig.sys) + .06, us.sig.n.replace(/^t/, 'T'), 'The play named after us', us.sig.sys, all3 && !['kick', 'pindown'].includes(us.sig.set) ? 'kick' : us.sig.set); }
    const special = [ran('hammer') && ['three', 'Hammer cut', 'S', 'hammer', 'kick'], ran('lob') && ['pnr', 'Lob at the rim', 'I', 'lob', 'pnr']].filter(q => q && !(all3 && q[0] !== 'three')); for (const [s, play, k, d, set] of special) { const m = by(k)[0], w = s === 'three' && line3; add('play', m, w, B.chance(m, w, last) + ready(s) + drilled(d) + .02, play, 'Fresh from practice', s, set); }
    const NAME = { brk: 'Fast break', half: 'Pass around', pnr: 'Pick and roll', post: 'Inside shot', three: line3 ? 'Three off a screen' : 'Outside shot' }, SETS = { brk: 'break', half: 'horns', pnr: 'pnr', post: 'post', three: 'pindown' }, skillFor = { brk: 'P', half: 'S', pnr: 'I', post: 'I', three: 'S' }, l = GM.OFFS.filter(s => (!last || s !== 'brk') && (!all3 || s === 'three')).sort((a, b) => can[b] * BK.era(b, S.year) - can[a] * BK.era(a, S.year));
    const kid = last && men.filter(q => q.y <= 3).sort((a, b) => b.o - a.o)[0]; for (const s of l) { if (kid && o.length > 1 && !o.some(q => q.m === kid)) add('kid', kid, all3, B.chance(kid, all3, last), 'Trust the kid', 'He gets better if it goes in', 'half', 'iso'); if (o.length > 2) break; const k = skillFor[s], m = by(k).find(q => q !== top[0]) || top[0], w = s === 'three'; if (last && need !== 3 && w && !line3) continue; add('play', m, w, B.chance(m, w && line3, last) + ready(s) + (w && line3 && !all3 && !last ? .02 : 0) + clamp((m[k] - 78) / 220, -.05, .08), NAME[s], knows(can[s]), s, SETS[s]); }
    if (kid && o.length < 3 && !o.some(q => q.m === kid)) add('kid', kid, all3, B.chance(kid, all3, last), 'Trust the kid', 'He gets better if it goes in', 'half', 'iso'); if (all3 && o.length < 3) { const m = by('S').find(q => !o.some(z => z.m === q)); add('play', m, true, B.chance(m, true, last) + ready('three'), 'Drive and pass', knows(can.three), 'three', 'kick'); } return o;
  };
  /* THE BENCH IS ASKED, a timeout in the middle and at most ASKS times at the end: who takes it, or, when they have the ball, whether to foul. p is how often each ends in a win, played out from here */
  const guard = (k, l) => l.map(([d, play, why]) => ({ id: k, d, play, why, p: GM.odds(G, { d }, 160, rng(tag + d + B.n)) }));
  B.ask = () => {
    if (B.over || G.q < 4) return null; const d = G.T[0].pts - G.T[1].pts, a = B.asked; if (G.s === 0 && !G.orb) { if (B.need() != null && G.t > 1.5) return a.late < ASKS ? { kind: 'last', need: B.need(), opts: B.options(true) } : null; if (!a.timeout && G.t <= 170 && G.t > 45 && G.T[0].to > 0 && G.dead) return { kind: 'timeout', need: 0, opts: B.options(false) }; return null; }
    if (G.s !== 1 || G.orb || a.late >= ASKS) return null; const f = GM.bonus(G, G.T[0]) ? 'They shoot two' : 'No free throws yet';
    if (d === 3 && line3 && G.t <= 20 && G.t > 3) return { kind: 'up3', need: 3, opts: guard('up3', [['foul', 'Foul him', f], ['line', 'Guard the three', 'They can have a two'], ['play', 'Just defend', 'No foul, no gamble']]) };
    if (d < 0 && d >= -3 && G.t <= 34 && G.t > 20) return { kind: 'chase', need: -d, opts: guard('chase', [['foul', 'Foul now', f], ['trap', 'Trap the ball', 'Go for the steal'], ['play', 'Just defend', 'No foul, no gamble']]) }; return null;
  };
  /* one trip. Tied at the horn, they play on, and you are back in your seat for the last LAST_OT seconds of it */
  let lead_ = null; B.next = o => { const q0 = G.q, d0 = G.T[0].pts - G.T[1].pts, b = GM.trip(G, o ? o.d ? { d: o.d } : { ...o, timeout: B.asked.late ? 0 : 1 } : null); b.k = B.n++; b.m = b.sh && b.sh.m; b.play = o && o.play; B.beats.push(b); if (!G.over && G.q > q0) { b.more = 1; B.ot = (B.ot || 0) + 1; B.asked.late = 0; GM.play(G, g => g.t <= LAST_OT); G.slack = G.T[0].pts - G.T[1].pts - G.edge; } if (G.over) B.over = true; b.final = B.over; B.s[0] = G.T[0].pts; B.s[1] = G.T[1].pts; if (o) { const x = called(B, b, o, d0); if (x) { b.xp = x; B.xps.push(x); if (x.what === 'made' && d0 <= 0) lead_ = x; } } if (B.s[0] <= B.s[1]) lead_ = null;
    /* the basket you called put you ahead, nobody caught you, and it is over: a game winner, and he gets more for it */ if (B.over && lead_) { const m = S.roster.find(m => m.i === lead_.i); if (m) B.xps.push({ i: m.i, sk: lead_.sk, what: 'win', n: Math.max(1, Math.round(CALLED.win * learnt(m, lead_.sk) * XP100)) }); } return b; };
  B.answer = (ask, o) => { B.asked[ask.kind === 'timeout' ? 'timeout' : 'late']++; return B.next(o); };
  return B;
}
const nm = m => m.n.replace(/^\S+ /, '');

/* THE VERDICT: Dot reads results, Gus wants a show, Mina watches the group */
const WRITERS = [{ n: 'Dot Marlow', p: 'The Ledger', w: 'Wants wins' }, { n: 'Gus Pell', p: 'Radio 88', w: 'Wants a show' }, { n: 'Mina Hart', p: 'The Weekly', w: 'Wants a team' }];
/* how many come a night, and what they pay over a stretch's home games. streak: big nights won in a row. gateOf: what stretch k should bring, with today's fans, price and team */
const drawOf = (S, F) => Math.min(AR.seats(S), Math.round((S.fans * .9 + 2200 + F * 160 + AR.fx(S, 'sound')) * (S.tix === 2 ? .93 : S.tix === 0 ? 1.08 : 1))), ticketsOf = (S, draw, home, streak, more) => (draw * home * (1 + .05 * Math.min(4, streak)) + (more || 0)) * GATE / 1000 * TIX[S.tix].g * dear(S) * (1 + AR.fx(S, 'front')) + 20 * dear(S),
  gateOf = (S, k, streak) => { const d = drawOf(S, showOf(S)), h = Math.ceil(GAMES[k] / 2); return Math.round(ticketsOf(S, d, h, streak || 0)) + AR.food(S, d, h, dear(S)); };
function verdict(S, P, N, B) {
  const r = rng(S.tag + ':verdict' + S.stretch + P.ids.join()), w = N.list.filter(g => g.w).length, won = B.s[0] > B.s[1], W = w + (won ? 1 : 0), G = N.list.length + 1, pct = W / G, A = { ...N.at, big: B.G.T[0].log }, F = N.show, C = B.E.C, opp = DATA.clubs[B.t];
  const want = [.26, .32, .38, .42][S.stretch], prev = S.hist.length ? S.hist[S.hist.length - 1].pct : null, sc = x => Math.round(clamp(x, 1, 10));
  const top = P.men || five(S), hero = B.top(0).m;
  const dot = sc(5.4 + (pct - want) * 15 + (won ? .8 : -.4)), gus = sc(5.4 + F * .75 + P.hots * .3 + (won ? 1 : 0) + r.n() * .4), mina = sc(4.8 + chem(S, top).v * .45 + C * .35 + Math.min(3, P.combos.length) * .6 + (prev == null ? 0 : (pct - prev) * 5));
  const q = (s, hi, ok, lo) => r.pick(s >= 8 ? hi : s >= 5 ? ok : lo), sh = shapeRaw(S, 'me'), low = sh.def < Math.max(sh.shoot, sh.inside, sh.plays, sh.run) ? 'defense' : 'offense';
  const quotes = [
    q(dot, [W + ' wins. I checked it twice.', W + ' wins. I believe it now.'], [W + ' and ' + (G - W) + '. About what I expected.', 'Not good. Not bad.'], [W + ' wins in ' + G + ' games. The ' + low + ' went missing.', 'I have seen better ' + low + ' in the park.']),
    q(gus, [nm(hero) + ' had my booth shaking!', 'Folks, I spilled my coffee twice.'], ['I had fun in spots. Give me more.', nm(hero) + ' is worth the ticket. Just about.'], ['I read the ads to stay awake.', 'Flair? I saw better at the car wash.']),
    q(mina, ['They cover for each other now.', P.combos.length ? `You can see the ${BK.combos[P.combos[0]].n.toLowerCase()} work.` : 'Somebody has been practicing.'], ['They are still learning names.', 'I like the group. Give it time.'], ['Five men. Five different plays.', 'Nobody passes to anybody. Fix that.'])];
  const avg = (dot + gus + mina) / 3, home = Math.ceil(G / 2), T = TIX[S.tix], most = AR.seats(S), draw = drawOf(S, F), food = AR.food(S, draw, home, dear(S)), gate = food + Math.round(ticketsOf(S, draw, home, S.streak, perk(S, 'crowd') * (most - draw))), pay = wages(S);   // crowd: a kept promise fills the big night
  const f_ = Math.max(-S.fans * .2, ((avg - 4.6) * 330 + W * 45 + F * 60 + T.f) * clamp(1.25 - S.fans / 40000, .15, 1)), fans = Math.round((f_ < 0 ? f_ * (1 - AR.fx(S, 'out')) : f_) + AR.fx(S, 'board'));
  const lead = us => B.top(us ? 0 : 1).m.n;
  return { W, L: G - W, g: N.list.map(g => [...g.s, g.ot ? 1 : 0]), ot: B.ot || 0, at: A, hero: lead(won), big: B.s.slice(), pct, won, scores: [dot, gus, mina], quotes, avg, gate, food, tv: leaguePay(S), bill: bills(S), wages: pay, draw, home, sold: draw === most, fans, seats: most, xp: B.xps, tally: root.PROMISES && root.PROMISES.tally(S, N, B) };
}
/* the people a night of the next stretch should bring, and how many nights at home: for what a page says about the food */
const house = S => { const p = S.hist[S.hist.length - 1], g = GAMES[Math.min(S.stretch, GAMES.length - 1)]; return { draw: Math.min(AR.seats(S), p ? p.draw : Math.round((S.fans * .9 + 2200 + showOf(S) * 160 + AR.fx(S, 'sound')) * (S.tix === 2 ? .93 : S.tix === 0 ? 1.08 : 1))), home: Math.ceil(g / 2), dear: dear(S) }; };
/* what a ticket price does beside the fair one, in this building with these fans: ticket money in percent, and fans a stretch. The same sums as in verdict */
function tixDoes(S, i) { const all = S.fans * .9 + 2200 + showOf(S) * 160 + AR.fx(S, 'sound'), d = k => Math.min(AR.seats(S), Math.round(all * (k === 2 ? .93 : k === 0 ? 1.08 : 1))); return { gate: Math.round((d(i) * TIX[i].g / (d(1) * TIX[1].g) - 1) * 100), fans: Math.round(TIX[i].f * clamp(1.25 - S.fans / 40000, .15, 1) / 10) * 10 }; }
/* how many of their G games of this stretch every other club wins. It is known before the first of them is shown, so the league page can count along (S.day.tab) */
function tableAt(S, G) { const r = rng(S.tag + ':table' + S.stretch), codes = Object.keys(DATA.clubs), q = codes.map(t => clubQ(S, t)), mean = q.reduce((a, b) => a + b, 0) / q.length; return Object.fromEntries(codes.map((t, k) => [t, Math.round(clamp(G * (.51 + (q[k] - mean) * .045) + r.n() * 1.7, 1, G - 1))])); }
function tableOf(S, G, tab) { MK.close(S); const others = tab || tableAt(S, G); for (const t in others) if (S.table[t]) { S.table[t].W += others[t]; S.table[t].L += G - others[t]; } }
function closeStretch(S, P, V) {
  earned(S, V.xp);
  RO.minutes(S); V.film = FILM.earn(S, 'staff', FILM.steady(S)) + (V.won ? FILM.earn(S, 'night') + (overall(S, S.now.big).o > overall(S, 'me').o ? FILM.earn(S, 'better') : 0) : 0);
  S.W += V.W; S.L += V.L; BKS.stretch(S, V); V.topup = Math.max(0, floorOf(S) - S.cash); BKS.put(S, 'loan', V.topup); BKS.mark(S); S.debt += V.topup; S.streak = V.won ? S.streak + 1 : 0; S.rival[S.now.big] = { won: V.won, by: V.hero, s: V.big }; five(S).forEach(m => m.st = (m.st || 0) + 1); S.fans = Math.max(1500, S.fans + V.fans); S.hist.push({ ...V, xp: undefined, ids: P.ids, combos: P.combos, big0: S.now.big }); if (V.won && S.now.old && !S.now.old.won) S.mile.rival = 1; S.fans += P.fans;
  /* what nobody worked on slips a little, and a name nobody keeps up slips a step */
  for (const s of SY) if (!(P.sys[s] > .15)) S.sys[s] = Math.max(0, S.sys[s] - SLIP[0] - SLIP[1] * S.sys[s]); S.idn = []; S.hist[S.hist.length - 1].names = look(S, 'close');
  tableOf(S, V.W + V.L, S.day && S.day.tab);
  /* energy, by the minutes he played (at.mins, kept when the games were). A man on tired legs may get hurt */
  S.news = []; S.rub = 0; let down = null; const r = rng(S.tag + ':hurt' + S.stretch), ran = V.at && V.at.mins || {}; if (V.at) delete V.at.mins; const was = Object.fromEntries(S.roster.map(m => [m.i, ran[m.i] || [placeOf(S, m), lvOf(m)]])); S.roster.forEach(m => { delete m.nite; delete m.skip; delete m.rub; if (m.out) return; const [place, lv] = was[m.i], on = place !== 'out'; if (m.hurt) { m.miss = (m.miss || 0) + 1; m.hurt--; m.en = Math.min(100, m.en + 34); if (!m.hurt) delete m.why, S.news.push(`${m.n} is healthy again.`); return; } const risk = hurtRisk(S, m, place, lv); const why = whyHurt(m, lv); m.en += drainOf(S, m, lv, place, P.wind); const x = r() / Math.max(1e-6, risk * (1 - P.safe)); if (on && x < 1 && (!down || x < down.x)) down = { m, x, why }; });
  if (down) { const m = down.m, x = r(); let q = 0; for (const [p, n] of LONG) { q += p; if (x < q) { m.hurt = n; break; } } if (m.hurt >= WEAR_OFF) { const k = 1 + r() * 2; m.pt = Math.max(m.o, Math.round(m.pt - k)); if (m.top) m.top -= k; } S.struck = m.i; m.why = down.why; S.news.unshift(`${m.n} is hurt. ${hurtSay(S, m, 1)}`); }
  mend(S); S.offers = offers(S); learn(S, 'stretch');
}
/* how long he is out, in words: about how many games are in it. more: the stretch he was hurt in is just over */
const outFor = (S, m, more) => { const from = S.stretch + (more || 0); return S.phase === 'over' || from + m.hurt > GAMES.length ? 0 : GAMES.slice(from, from + m.hurt).reduce((a, b) => a + b, 0); };   // the games he misses. 0: all that are left
const hurtSay = (S, m, more) => { const g = outFor(S, m, more); return g ? `Out for about ${g} games.` : 'His season is over.'; };
/* and when he is back: the stretch he plays again in, by the engine's own count */
const PLAYS = ['November', 'December', 'January', 'March'], backSay = (S, m, more) => { const at = S.stretch + (more || 0) + m.hurt, next = at - GAMES.length - SUMMER_OFF; return S.phase !== 'over' && at < GAMES.length ? `Back in ${PLAYS[at]}` : S.phase !== 'over' && at === GAMES.length ? 'Back for the playoffs' : next > 0 ? `Back ${next < GAMES.length ? 'in ' + PLAYS[next] + ' next season' : 'in two years'}` : 'Back next season'; };
/* AN INJURY ALWAYS MATTERS (the owner's call): there are no small ones. The least is a whole stretch, about 20 games, long enough to need another man. At most one of yours gets hurt in a stretch, the one who ran the biggest risk. A tired man is not hurt: that is what minutes and rest are for.
   LONG: how often, and how many stretches. A long one runs into next season, and from WEAR_OFF stretches on he may never be quite as good. A summer heals as much as SUMMER_OFF stretches */
const LONG = [[.5, 1], [.3, 2], [.13, 3], [.07, 5]], WEAR_OFF = 5, SUMMER_OFF = 2;
const SAT = 6;   // a team ten deep: its starters spend this much less a stretch
/* the chance a man of the ten gets hurt over a stretch. It has a reason: he is worn out and plays anyway, he is old, or he plays full minutes. LUCKY: bad luck alone, which is rare. whyHurt: the reason there is */
const LUCKY = .01, OLD = .035, whyHurt = (m, lv) => m.en < TE.WORN ? 'worn' : lv > 0 ? 'full' : m.y > 10 ? 'old' : 'luck';
const hurtRisk = (S, m, place, lv) => (place === 'sub' ? TE.RISK_SUB : 1) * TE.RISK[lv == null ? lvOf(m) : lv] * clamp(LUCKY + Math.max(0, TE.WORN - m.en) / 200 + (m.y > 10 ? OLD : 0), 0, .3) * (1 - SAFE * lvl(S, 'trainer'));
/* nobody hurt, gone or away starts. The men still standing stay in the five, and in a five you set yourself they stay in their places. If that leaves a man far out of position, the office sets the best five */
/* a starter who was hurt starts again when he is back, if he is one of the best and you did not set the five by hand (S.held: who it was) */
function mend(S) { const gone = S.five.filter(i => { const m = man(S, i); return m && !m.out && m.hurt; }); if (gone.length) S.held = [...new Set([...(S.held || []), ...gone])]; const back = (S.held || []).filter(i => { const m = man(S, i); return m && fit(m); }); if (S.held) S.held = S.held.filter(i => man(S, i) && !back.includes(i)); if (back.length && !S.mine && S.roster.filter(fit).length > 4) S.five = bestFive(S); const lock = S.five.map(id => { const m = man(S, id); return m && fit(m) ? id : null; }), must = lock.filter(Boolean); if (S.five.length === 5 && must.length === 5 && (!strainOf(S, S.five) || strainOf(S, S.five) <= strainOf(S, bestFive(S)))) return; const all = S.roster.filter(fit).length < 5; let f = all ? bestFive(S) : pickFive(S, { must, lock: S.mine ? lock : null }); if (!all && strainOf(S, f) > strainOf(S, bestFive(S))) { f = bestFive(S); S.mine = 0; } S.five = f; }
/* a five from an old save, or from before somebody got healthy, with a man where he is not listed and does not have to be */
function tidy(S) { if (S.five && S.five.length === 5 && S.phase !== 'expand' && S.five.every(i => man(S, i)) && strainOf(S, S.five)) mend(S); }
const standings = S => [...Object.keys(S.table).map(t => ({ t, city: DATA.clubs[t].city, name: DATA.clubs[t].name, ...S.table[t], q: clubQ(S, t), o: overall(S, t).o, id: who(S, t) })), { me: 1, city: S.club.city, name: S.club.name, W: S.W, L: S.L, q: myQ(S), o: overall(S, 'me').o, id: who(S, 'me') }].sort((a, b) => b.W - a.W || b.q - a.q);

/* THE OFFICE. Free agents are men on no club, and everything about them is in market.js */
const offers = S => MK.list(S);
/* A MAN OUT HURT, AND THE MAN IN HIS PLACE (q.for: the id of the hurt one). A hurt man takes no place on the roster as long as somebody plays for him, so nobody has to go for that. One for each man out, and he is gone when the season is over.
   subOf: who plays for him. outs: the men out with nobody in their place, the best first. places: how many places are taken. tooMany: the men to choose from when the hurt one is back and there is one too many, the ones who came for somebody first */
const MOST = 15, subOf = (S, i) => S.roster.find(q => q.for === i), outs = S => S.phase === 'over' ? [] : S.roster.filter(m => m.hurt > 0 && !m.out && !subOf(S, m.i)).sort(byO);
const places = (S, l) => (l || S.roster).length - (l || S.roster).filter(m => m.hurt > 0 && (l || S.roster).some(q => q.for === m.i)).length, full = S => places(S) >= MOST;
const spareMan = (S, q) => !!q.for && !((man(S, q.for) || {}).hurt > 0), tooMany = S => S.phase === 'over' || places(S) <= MOST ? null : S.roster.filter(m => spareMan(S, m) || !m.hurt && S.cash >= waive$(m)).sort((a, b) => spareMan(S, b) - spareMan(S, a) || a.o - b.o);
/* who could play for him: the free agents of his position who fit under the cap, and two men who fill in */
const standIns = (S, m) => { const k = SPOTS.indexOf(m.p); return { real: S.offers.filter(o => !steps(o, k) && !S.roster.some(q => q.i === o.i) && canSign(S, o, 1, null, m.i)), fill: fillMen(S, k) }; };
const join = (S, m, pay, yrs) => { S.gone[m.i] = 1; delete S.at[m.i]; if (!S.dry && S.lg[m.i] && !DATA.men.some(q => q.i === m.i)) DATA.men.push(flat(S, world(S.seed).get(m.i), S.year, S.lg[m.i])); const { ask: _, t, fa: __, ...q } = m; const n = shirt(S, { ...q, pay, yrs, up: yrs > 1 ? PY.rise(pay) : 0, f: flair(m), en: m.en || 100, pop: 0, st: 0, with: 1 }); S.roster.push(n); return n; };
/* Can he sign? The money fits in the cap space and there is a place for him. out: a man of yours who is released for him, in the same breath. A man who fills a gap (m.fill) signs whatever the payroll is. A man other clubs want is asked first (MARKET.talk), and never signs here */
const canSign = (S, m, yrs, out, rep) => { if (MK.wants(S, m.i)) return false; if (rep) { const h = man(S, rep); return yrs < 2 && S.phase !== 'over' && !!h && h.hurt > 0 && !subOf(S, rep) && places(S) <= MOST && (!!m.fill || m.ask[0] <= room(S)); } const w = out && man(S, out); if (out && !(w && S.cash >= waive$(w))) return false; const R = MK.reserve(S); return places(S, w ? S.roster.filter(q => q !== w) : null) + R.n < MOST && (!!m.fill && yrs < 2 || m.ask[yrs > 1 ? 1 : 0] <= room(S) - R.pay + (w && !w.out ? w.pay : 0)); };
/* rep: the hurt man he plays for */
function sign(S, m, yrs, out, rep) {
  if (!canSign(S, m, yrs, out, rep)) return null; if (out) waive(S, out); const n = join(S, m, m.ask[yrs > 1 ? 1 : 0], yrs > 1 ? 3 : 1); n.fresh = S.year; if (rep) n.for = rep; return slotIn(S, n);
}
/* A GAP: a position nobody fit can play. [{ k, p, why }], why: none (nobody plays it) or hurt (whoever does is hurt or out) */
const gaps = S => SPOTS.map((p, k) => { const own = S.roster.filter(m => !steps(m, k)); return own.some(fit) ? null : { k, p, why: own.length ? 'hurt' : 'none' }; }).filter(Boolean);
/* ...and there is always somebody to fill it: two men for every gap, for one cheap year. They sign over the cap, and with a full roster when somebody is released for them.
   They are worth nothing to anybody else: under END, nothing to grow, not to be traded the year they sign, and out of the league after it (tools/gaps.js) */
const /* and with fewer than ten men somebody for each empty place on the bench (short): at the spot of that group with the fewest men */
  short = S => { const l = S.phase === 'over' || places(S) >= START || gaps(S).length ? [] : subs(S).flatMap((m, j) => m ? [] : [TE.BENCH[j]]).slice(0, START - places(S)); return [...new Set(l)].map(g => TE.GROUPS[g].at.slice().sort((a, b) => S.roster.filter(m => !steps(m, a)).length - S.roster.filter(m => !steps(m, b)).length)[0]); }, fillers = S => S.phase === 'over' ? [] : [...gaps(S).map(g => g.k), ...short(S)].flatMap(k => fillMen(S, k)); function fillMen(S, k_) { const W = world(S.seed), l = [], q = bench(S).slice(0, 3), less = q.length ? clamp(Math.ceil(FILL[0] + 6 - q.reduce((a, m) => a + m.o, 0) / q.length), 0, 14) : 0; /* a weak bench gets a weaker man: he is always well below it */ for (let n = 0; l.length < FILL.length; n++) { const id = ['nf' + S.year, S.stretch, k_, n, ''].join('_'), i = id + less; if (Object.keys(S.gone).some(k => k.startsWith(id))) continue; const m = flat(S, W.get(i), S.year, arrive(S, W.get(i), S.year)), pay = PY.low(S.year, 0); l.push({ ...m, pt: m.o, pp: m.o, sc: 5, f: flair(m), en: 100, pop: 0, fill: SPOTS[k_], ask: [pay, pay] }); } return l; }
/* WHAT IF. do_ is done to a copy of the club, by the very rules that would do it for real, and the copy comes back. So what a page says beforehand is what happens */
const trial = (S, do_) => { const C = { ...S, dry: 1, led: BKS.copy(S.led), roster: S.roster.slice(), five: S.five.slice(), gone: { ...S.gone }, lg: { ...S.lg }, at: { ...S.at }, cool: { ...S.cool }, picks: S.picks.map(p => ({ ...p })), phone: S.phone.slice() }; do_(C); return C; };
/* the summer's list or the season's */
const offseason = S => S.phase === 'over' || S.phase === 'plan' && !S.hist.length;
/* a new man starts if the team is better for it, and the five sorts itself around him */
function slotIn(S, n) { if (!fit(n) || S.five.includes(n.i)) return { k: -1 }; const f = pickFive(S, { from: [...five(S), n], must: [n.i] }), a = strainOf(S, f) - strainOf(S, S.five), old = five(S).find(m => !f.includes(m.i)); if (a > 0 || !a && myQ({ ...S, five: f }) <= myQ(S) + .01) return { k: -1 }; S.five = f; return { k: f.indexOf(n.i), old }; }
/* let a man go. You still owe him two fifths of the deal, out of the bank, and his pay comes off the line */
const waive$ = m => m.for ? 0 : r5(PY.total(m.pay, m.yrs, m.up || 0) * .4);   // who came for a hurt man costs nothing to let go
function waive(S, id) { const m = man(S, id); if (!m || S.roster.length <= MIN || S.cash < waive$(m)) return false; BKS.put(S, 'release', -waive$(m), m.n); drop(S, m); mend(S); return true; }
const drop = (S, m) => { S.roster.splice(S.roster.indexOf(m), 1); release(S, m); };
/* he is somebody else's now (t), as he is now, not as he came. You let him go: a club takes him the same day when he is over MARKET.LOW, and otherwise he is on no club. Either way he does not come back to you this season */
const release = (S, m, t) => { if (S.dry || m.fill) return; grew(S, m); delete S.gone[m.i]; S.lg[m.i] = noted(m); if (!t) { (S.let = S.let || {})[m.i] = S.year; if (m.o > MK.LOW) t = WO.claim(S, m); else { S.at[m.i] = '-'; DATA.men.splice(DATA.men.findIndex(q => q.i === m.i) >>> 0, 1); return; } } const d = DATA.men.find(q => q.i === m.i); if (t) S.at[m.i] = t; if (d) { for (const k of ['o', 'D', 'P', 'S', 'I', 'pts']) d[k] = m[k]; if (t) d.t = t; } };

function upgrade(S, what) { if (what !== 'gym') { const ok = AR.buy(S, what === 'arena' ? 'deck' : what); if (ok) learn(S); return ok; } const c = costOf(S, 'gym'); if (c == null || S.cash < c) return false; BKS.put(S, 'build', perk(S, 'build') - c, what); if (S.perk) S.perk.build = 0; S[what]++; learn(S); return true; }
function nextStretch(S) { S.stretch++; if (S.stretch === DEADLINE) WO.deadline(S); openStretch(S); }

/* TRADES. Every club on the phone wants something you can read, and it prices your men by that. A club that is winning pays for men who win now, a club that is
   losing pays for kids and picks, a club that pays too much wants the money off its books, and some just need a center. The same man is worth more in one city than the next.
   They know their own men, so a kid with a high ceiling costs more than he looks. Yours they judge by what everybody can see */
const worth = x => 100 * Math.exp((x - 70) / 9), guess = m => comes(m), WANT = { now: 'good players now', kids: 'kids and draft picks', wages: 'a smaller payroll' };
const bargain = m => clamp((market(m.o) - m.pay / PY.scale(DATA.year)) * .35 * Math.min(3, m.yrs), -160, 200), DEADLINE = 3, TRADES = 3, tradeOpen = S => S.stretch < DEADLINE && S.phase !== 'over' && !S.off && (S.moves || 0) < TRADES;
function value(m, want) { const n = worth(m.o), f = worth(guess(m)), k = want === 'kids' ? (m.y <= 4 ? .1 * n + 1.05 * f : .22 * n + .6 * f) : want === 'now' ? .95 * n + .1 * f : .62 * n + .38 * f; return Math.max(8, (m.p === want ? 1.35 : 1) * k + bargain(m)) * (m.hurt ? .7 : 1); }
/* a club's own man carries the deal his club gave him */
const deal = (S, m) => { if (m.pay) return m; const r = rng(S.seed + ':deal' + m.i + S.year), kid = m.y <= 4 && m.y > 0; return { ...m, f: flair(m), en: 100, pop: 0, pay: PY.pay(S.year, m.o, m.y, kid ? .65 : .85 + r() * .4), yrs: kid ? Math.max(1, 4 - m.y) : 1 + Math.floor(r() * 3) }; };
const clubRank = S => Object.keys(DATA.clubs).map(t => [t, clubQ(S, t)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
function slotGuess(S, p) { const R = clubRank(S), n = R.length, k = p.t === 'me' ? R.filter(t => clubQ(S, t) > myQ(S)).length : R.indexOf(p.t); return clamp(p.y > S.year + 1 ? Math.round((n - k + n / 2) / 2) : n - k + (p.t === 'me' ? 1 : 0), 1, 24); }
const pickWorth = (S, p, want) => (430 * Math.exp(-(slotGuess(S, p) - 1) / 7) + 60) * (p.y > S.year + 1 ? .85 : 1) * (want === 'kids' ? 1.3 : want === 'now' ? .75 : 1);
const myPicks = S => S.picks.filter(p => p.h === 'me' && p.y > S.year), picksOf = (S, t) => [1, 2].map(k => ({ y: S.year + k, t })).filter(p => !S.picks.some(q => q.y === p.y && q.t === t));
/* THE OWNER (2026-12-31): "It should be a lot harder to trade for players. Star players should be pretty much off limits and almost impossible to trade for. Unless you have enough assets."
   STAR: from this rating up a man costs more than his numbers say, and steeply. A club's best man and anybody a club would build around is not on the phone at all (franchise) */
const STAR = 80, PREMIUM = .16, FRANCHISE = 86, starTax = m => 1 + PREMIUM * Math.max(0, m.o - STAR) + (m.o >= FRANCHISE ? .5 : 0);
/* kept: nobody a club would ever let go. Its five best men, a high pick in his first four seasons, and a young man who could be a star */
const kept = (S, m) => { const top = clubMen(S, m.t).sort(byO).slice(0, 5); const p = DF.realPick(m.i); return top.some(q => q.i === m.i) || m.y <= 4 && (p > 0 && p <= 14 || m.pt >= 82); };
const franchise = (S, m) => { const l = clubMen(S, m.t).sort(byO); return m.o >= FRANCHISE || l[0] && l[0].i === m.i && m.o >= STAR - 2 || kept(S, m) && m.y <= 4 && (m.pt >= 84 || DF.realPick(m.i) > 0 && DF.realPick(m.i) <= 5); };
const cost = (S, t, m, want) => (value(m, want) * .5 + value(m) * .5) * 1.2 * starTax(m) * (S.cool[t] ? 1.25 : 1);
function wantOf(S, t, r, R) { const k = R.indexOf(t) / R.length, l = clubMen(S, t).sort(byO).slice(0, 7), thin = SPOTS.slice().sort((a, b) => (l.filter(m => m.p === a)[0] || { o: 50 }).o - (l.filter(m => m.p === b)[0] || { o: 50 }).o)[0], x = r(); return k < .34 ? x < .7 ? 'now' : thin : k > .62 ? x < .75 ? 'kids' : 'wages' : x < .45 ? thin : x < .75 ? 'wages' : x < .88 ? 'kids' : 'now'; }
/* four calls a stretch: who wants what, and the man they would talk about */
function openPhone(S) {
  const r = rng(S.tag + ':phone' + S.stretch), R = clubRank(S), out = []; if (S.stretch >= DEADLINE) { S.phone = []; return; }
  for (const t of r.shuf(R)) { if (out.length === 4) break; const want = wantOf(S, t, r, R), l0 = clubMen(S, t).filter(m => !m.hurt).sort(byO), l = l0.filter(m => !franchise(S, m)); if (l0.length <= THIN || l.length < 5 || out.filter(p => p.want === want).length > 1) continue; const m = want === 'now' ? l.slice(3).filter(m => m.y <= 4).sort((a, b) => guess(b) - guess(a))[0] || l[4] : want === 'kids' ? l.slice(0, 4).filter(m => m.y >= 6)[0] || l[1] : want === 'wages' ? l[r() < .5 ? 0 : 1] : l.slice(1, 6).filter(m => m.p !== want)[0]; if (m && !out.some(p => p.m === m.i)) out.push({ t, want, m: m.i }); }
  S.phone = out;
}
const theirs = (S, id) => { const m = DATA.men.find(q => q.i === id); return m && !m.hurt && !S.gone[id] && spare(S, m.t) && !franchise(S, m) ? deal(S, m) : null; };
/* over the line you may only take back about what you send */
const legal = (S, out, inn) => { const a = out.reduce((x, m) => x + m.pay, 0), b = inn.reduce((x, m) => x + m.pay, 0); return payroll(S) - a + b <= lineOf(S) || b <= a * 1.2 + 40 * dear(S); }, sized = (S, out, inn) => { const l = S.roster.filter(m => !out.includes(m)); return l.length + inn.length >= MIN && places(S, l) + inn.length <= MOST; };
/* what they would take for him. Two answers when there are two: one that hurts now, and one that hurts later */
function prices(S, call) {
  const him = theirs(S, call.m); if (!him) return []; const men = S.roster.filter(m => !m.out && m.fresh !== S.year), pk = myPicks(S), base = cost(S, call.t, him, call.want), found = {}, bits = [...men.map(m => ({ m, v: value(m, call.want), h: value(m) })), ...pk.map(p => ({ p, v: pickWorth(S, p, call.want), h: pickWorth(S, p) }))];
  const test = l => { const mm = l.filter(x => x.m).map(x => x.m); if (mm.length > 2 || !legal(S, mm, [him]) || !sized(S, mm, [him])) return; const need = base * (call.want === 'wages' && mm.reduce((a, m) => a + m.pay, 0) <= him.pay * .6 ? .76 : 1), v = l.reduce((a, x) => a + x.v, 0); if (v < need) return; const hurt = l.reduce((a, x) => a + x.h, 0), kind = mm.some(m => S.five.includes(m.i)) ? 'now' : 'later'; if (!found[kind] || hurt < found[kind].hurt) found[kind] = { kind, hurt, men: mm, picks: l.filter(x => x.p).map(x => x.p), him, t: call.t, want: call.want }; };
  for (let a = 0; a < bits.length; a++) { test([bits[a]]); for (let b = a + 1; b < bits.length; b++) { test([bits[a], bits[b]]); for (let c = b + 1; c < bits.length; c++) test([bits[a], bits[b], bits[c]]); } } return ['now', 'later'].map(k => found[k]).filter(Boolean);
}
/* put one of yours on the block. Up to three offers, each a different kind of answer: help now, a kid, or picks */
function shop(S, id) {
  const m = man(S, id), r = rng(S.tag + ':shop' + S.stretch + id), R = clubRank(S), best = {}; if (!m || !tradeOpen(S) || m.fresh === S.year) return [];   // a man signed this season stays for it
  for (const t of [...new Set([...S.phone.map(p => p.t), ...r.shuf(R)])].slice(0, 9)) { const call = S.phone.find(p => p.t === t), want = call ? call.want : wantOf(S, t, r, R), v = (value(m, want) * .5 + value(m) * .5) * .94 / (S.cool[t] ? 1.25 : 1), l = clubMen(S, t).filter(q => !q.hurt && !franchise(S, q)).map(q => deal(S, q)).filter(q => q.o >= 62 && legal(S, [m], [q])), can = l.filter(q => cost(S, t, q, want) / 1.08 <= v), put = (k, s, x) => { if (!best[k] || s > best[k].s) best[k] = { s, t, want, kind: k, him: null, picks: [], ...x }; };
    const a = can.filter(q => q.y > 4 && q.o > m.o - 6).sort((x, y) => y.o - x.o)[0]; if (a) put('help', a.o, { him: a }); const b = can.filter(q => q.y <= 4 && q.y > 0).sort((x, y) => guess(y) - guess(x))[0]; if (b) put('kid', guess(b), { him: b });
    const p = picksOf(S, t), q = p.map(x => [x, pickWorth(S, x, want)]).sort((x, y) => y[1] - x[1]); if (sized(S, [m], [])) { let s = 0, g = []; for (const [x, w] of q) if (s + w <= v * 1.05) { s += w; g.push(x); } if (g.length) put('pick', s, { picks: g }); } }
  return ['help', 'kid', 'pick'].map(k => best[k]).filter(Boolean);
}
/* WHO CALLS. Two kinds, and both are priced by the same two sums above.
   callsIn: clubs with a man for you. The four of the stretch, and one more when you have a gap: a club with a low man who can fill it.
   asks: clubs that ask about one of yours. Up to WHOSE of your men, the better ones more often, each with the offers shop() has for him. They are the same offers as when you look for a trade yourself, so nobody gets more by waiting for a call */
const WHOSE = 3; function callsIn(S) {
  if (!tradeOpen(S)) return []; const L = S.phone.filter(c => theirs(S, c.m)), R = clubRank(S);
  for (const g of gaps(S)) { const r = rng(S.tag + ':gap' + S.stretch + g.k), l = DATA.men.filter(m => !steps(m, g.k) && !m.hurt && !S.gone[m.i] && m.y > YOUNG && m.o < 68 && spare(S, m.t) && !S.cool[m.t] && !L.some(c => c.t === m.t)).sort((a, b) => a.o - b.o).slice(0, 5), m = l.length && r.pick(l); if (!m) continue; const c = { t: m.t, want: wantOf(S, m.t, r, R), m: m.i, fill: g.p }; if (prices(S, c).length) L.unshift(c); }
  return L;
}
let askd = {}; function asks(S) {
  if (!tradeOpen(S)) return []; const key = JSON.stringify([S.seed, S.tag, S.stretch, S.moves, S.cool, S.phone, S.roster.map(m => [m.i, m.o, m.pay, m.hurt, m.out])]); if (askd.key === key) return askd.l;
  const at = S.n + '.' + S.stretch, roll = m => value(m) * (.25 + rng(S.tag + ':ask' + S.stretch + m.i)()); if (!S.asks || S.asks.at !== at) { const l = []; for (const m of S.roster.filter(m => !m.out && m.fresh !== S.year).sort((a, b) => roll(b) - roll(a))) { if (l.length === WHOSE) break; if (shop(S, m.i).length) l.push(m.i); } S.asks = { at, l }; }
  askd = { key, l: S.asks.l.filter(i => man(S, i)).map(i => ({ m: i, offers: shop(S, i) })).filter(a => a.offers.length) }; return askd.l;
}
const calls = S => callsIn(S).length + asks(S).length;
/* shake on it. Your men go to that club and stay there. They are cool on you for a year */
function swap(S, t, out, picks, him, got) {
  if (!tradeOpen(S)) return null; for (const m of out) { S.roster.splice(S.roster.indexOf(m), 1); release(S, m, t); } for (const p of picks) S.picks.find(q => q.y === p.y && q.t === p.t && q.h === 'me').h = t; for (const p of got || []) S.picks.push({ ...p, h: 'me' });
  let n = null; if (him) { S.gone[him.i] = 1; n = shirt(S, { ...him, t: undefined, f: flair(him), en: him.en || 100, pop: 0, st: 0, with: 1 }); S.roster.push(n); } S.cool[t] = S.year; S.moves = (S.moves || 0) + 1; mend(S); if (n) slotIn(S, n); S.phone = S.phone.filter(p => p.t !== t); return n;
}

/* A PROMISE TO THE TOWN is all in promises.js. Here: what a kept one turned on for the season (S.perk), and the doors to it. Without that file nobody promises anything */
function perk(S, k) { return (S.perk || {})[k] || 0; }
const PR = () => root.PROMISES, promises = S => PR().offers(S), promiseAt = S => PR().at(S), keepPromise = S => PR() && PR().close(S);
const kidStarts = S => S.roster.filter(isKid).reduce((a, m) => a + (m.st || 0), 0);

/* THE END OF THE SEASON */
const cut = S => Object.keys(DATA.clubs).length >= 22 ? 16 : 8;
/* A series is played two games at a time, and you change something between them. S.post is all of it, so a series can be put down and picked up */
const START_REST = 22, ROUND_REST = 12, WINS = 4;   // every round is a best of 7, in every year (the owner's call)
const roundOf = (left, cut) => left === 2 ? 'The Finals' : left === 4 ? 'Semifinals' : left === 8 && cut === 16 ? 'Round two' : 'Round one';
function openPost(S) {
  const CUT = cut(S), T = standings(S), rank = T.findIndex(x => x.me) + 1; S.roster.forEach(m => { if (!m.out) { m.en = Math.min(100, m.en + START_REST); } }); mend(S);
  S.post = { cut: CUT, rank, made: rank <= CUT, T, field: T.slice(0, CUT).map((x, k) => ({ ...x, seed: k + 1 })), rounds: [], now: null, n: 0 }; ready(S); return S.post;
}
const hosts = (a, b, k) => (k % 2 === 0) === (a.seed < b.seed), gameMean = (a, b, k) => (a.q - b.q) * .9 + (hosts(a, b, k) ? 1.5 : -1.5), gameMargin = (a, b, k, r) => gameMean(a, b, k) + r.n() * 11;   // the better seed has the first game at home, then turn about. gameMargin: two other clubs, only who won
function ready(S) { const p = S.post; while (p.field.length > 1) { const L = p.field.length, need = WINS, i = p.field.findIndex(x => x.me); if (i >= 0) { const opp = p.field[L - 1 - i]; p.now = { left: L, need, opp, id: knownFor(S, opp.t), g: [], x: 0, y: 0, used: 0, plays: [], plan: 'own' }; return; } settle(S, null); } p.champ = p.field[0]; }
/* every other series of this round, and mine if it is over */
function settle(S, me) { const p = S.post, r = rng(S.tag + ':post' + p.field.length + S.W), nx = [], L = p.field.length, need = WINS; for (let k = 0; k < L / 2; k++) { const a = p.field[k], b = p.field[L - 1 - k]; if (me && (a.me || b.me)) { nx.push(me.won ? a.me ? a : b : a.me ? b : a); continue; } let x = 0, y = 0; while (x < need && y < need) gameMargin(a, b, x + y, r) > 0 ? x++ : y++; nx.push(x > y ? a : b); } p.field = nx.sort((a, b) => a.seed - b.seed); p.now = null; }
/* WHAT YOU CHANGE every two games: whether you play your own game or take away theirs, and how hard you ride the starters. What they have just seen works less (SEEN). Riding the starters costs legs you may want next round. Going deep is as good as your bench */
const POST_K = { '-1': .4, 0: 1, 1: 1.4 };   // a man's own minutes, in a series
/* what a playoff game takes out of a starter. Under zero: he gets some back */
const gameToll = (S, how, m) => (how === 'ride' ? RIDE_EN : how === 'deep' ? -DEEP_EN / 2 : REST_EN) * (how === 'deep' ? 1 : POST_K[lvOf(m)]) * (1 - .15 * lvl(S, 'trainer'));
const RIDE = 3.2, RIDE_EN = 13, DEEP_EN = 9, REST_EN = 4;
function tweaks(S) { const n = S.post.now, tb = clubMen(S, n.opp.t).sort(byO).slice(5, TE.TEN), t = tb.length ? tb.reduce((a, m) => a + m.o, 0) / tb.length : 60; return { ride: { v: RIDE }, even: { v: 0 }, deep: { v: Math.round(clamp((benchQ(S) - t) * .3, -2.5, 2.8) * 10) / 10 } }; }
/* what a game of this series comes to in points, with what you chose: the men, the building, how hard you ride them, and how drilled you are. What the two are known for is played, not added */
const serEdge = (S, n, how) => { const me = S.post.field.find(x => x.me); me.q = myQ(S); return gameMean(me, n.opp, n.g.length) + tweaks(S)[how].v + drilled(S) + (hosts(me, n.opp, n.g.length) ? AR.fx(S, 'section') : 0); };
/* A NIGHT THAT CAN END IT. You watch the first game either club can win the series in, and the last game there can be. No more than two a series */
const DECIDED = 7, canEnd = n => n.x === n.need - 1 || n.y === n.need - 1, watched = n => !n.done && canEnd(n) && (!n.saw || n.x === n.y);
/* one game in the book: the score, and what it took out of the five */
function chalk(S, n, how, plan, s, G) { const w = s[0] > s[1], log = G ? G.T[0].log : {}, d = did(log)[0], g = { s: s.slice(), w, how, plan, d: d ? { n: d.n, what: d.what, m: d.m, won: swung(s[0] - s[1], log) ? 1 : 0 } : null }; w ? n.x++ : n.y++; n.g.push(g); five(S).forEach(q => q.en = clamp(q.en - gameToll(S, how, q), 10, 100)); if (n.x === n.need || n.y === n.need) { n.won = n.x > n.y; n.done = 1; } return g; }
/* play two, or as many as are left. stop: put it down in front of a game somebody wants to watch (n.hold), and finish that one with courtNight and courtDone */
function playTwo(S, how, plan, stop) {
  const n = S.post.now, l = plan || n.plan, out = []; n.plan = l; n.plays.push(how); n.seen_ = n.used; n.fp = foePlan(S, n); n.foe = n.fp.take ? (n.foe || 0) + 1 : Math.max(0, (n.foe || 0) - .5); n.used = l === 'take' ? n.used + 1 : Math.max(0, n.used - .5);
  for (let k = 0; k < 2 && !n.done; k++) { if (stop && watched(n)) { n.hold = { how, l }; return out; } const g = playOne(S, S.tag + ':ser' + n.left + '.' + n.g.length + how, usFor(S, n.opp.t, l, n.fp), themFor(S, n.opp.t, l, n.seen_, n.fp), serEdge(S, n, how)); out.push(chalk(S, n, how, l, g.s, g.G)); } return out;
}
/* the deciding night itself. It comes in as close as DECIDED, and worth to each club just what the whole game would have been: the better one is ahead by that much more often */
function courtNight(S) { const n = S.post.now, { how, l } = n.hold, me = S.post.field.find(x => x.me), e = serEdge(S, n, how); return onCourt(S, { t: n.opp.t, tag: S.tag + ':ser' + n.left + '.' + n.g.length + how, ids: S.lastP || [], how: l, used: n.seen_, foe: n.fp, n: net(S, n.opp.t), edge: e, boost: 1, want: r => clamp(e * .45 + r.n() * 2.8, -DECIDED, DECIDED), home: hosts(me, n.opp, n.g.length) }); }
function courtDone(S, B) { const n = S.post.now, { how, l } = n.hold; n.hold = null; n.saw = 1; earned(S, B.xps); if (B.s[0] > B.s[1]) FILM.earn(S, 'decider'); return chalk(S, n, how, l, B.s, B.G); }
function endSeries(S) { const p = S.post, n = p.now; p.rounds.push(n); if (n.won) FILM.earn(S, 'series'); if (!n.won) S.foe = n.opp.t; else S.roster.forEach(m => m.en = Math.min(100, m.en + ROUND_REST + lvl(S, 'trainer') * 3)); settle(S, n); ready(S); return p.champ; }
function donePost(S) { const p = S.post, po = { rank: p.rank, made: p.made, cut: p.cut, gap: p.T[p.cut - 1].W - S.W, rounds: p.rounds, champ: p.champ, T: p.T }; if (!p.made || po.champ.me) S.foe = null; if (p.made) S.mile.made = 1; if (po.rounds.some(x => x.won)) S.mile.round = 1; if (po.champ.me) { S.mile.title = 1; FILM.earn(S, 'title'); } learn(S); S.po = po; delete S.post; return po; }
/* the bench coach plays it for you: ride when it is worth the legs, go deep when they are gone */
const autoTweak = S => { const t = tweaks(S), n = S.post.now, en = five(S).reduce((a, m) => a + m.en, 0) / 5, tax = (en < 45 ? 3 : 1.7), v = { ride: t.ride.v - (n.y > n.x && n.y >= n.need - 1 ? 0 : tax), even: .1, deep: t.deep.v + (en < 60 ? .9 : .2) }; return Object.keys(v).sort((a, b) => v[b] - v[a])[0]; };
function playoffs(S, how, plan) { openPost(S); while (!S.post.champ) { while (!S.post.now.done) playTwo(S, (how || autoTweak)(S), plan ? plan(S) : autoPlan(S, S.post.now.opp.t, S.post.now.used)); endSeries(S); } return donePost(S); }
/* THE DRAFT is all in draft.js: the lottery (lottery.js), the order men are expected to go in, and how a club picks. A pick you traded for is where that club ended up in it. */
const GIFT = 6, LATE = 18;   // where the town's extra picks come in the one round there is: the big one, and the late one
const rookiePay = (S, k) => PY.rookiePay(S.year + 1, k), ROOKIE_YRS = PY.ROOKIE_YRS;   // drafted in June, paid from the season after
/* a man of the class as he would sign: what the pick pays, and for how long */
const offer = (S, m, k) => ({ ...m, f: flair(m), en: 100, pop: 0, pay: rookiePay(S, k), yrs: ROOKIE_YRS }), draft = (S, T) => DF.draft(S, T), lottery = (S, T) => DF.lottery(S, T);
/* a summer for your own: minutes, the gym, the staff, time on the table, and a little luck. Seeded, so it can be looked at before the year turns. why: the biggest reason, in a few words */
function inputs(S, m) { const kid = isKid(m); return { k: at_(MINUTES, m.st || 0) * (1 + TEACH * lvl(S, 'teacher')) * Math.max(.4, 1 - MISSED * (m.miss || 0)), d: 1 - LEGS * lvl(S, 'trainer'), x: kid ? (m.proud || 0) * PROUD : 0, off: kid ? 0 : m.got || 0 }; }
function ahead(S) { const W = world(S.seed), y = S.year + 1; return S.roster.map(m => { const w = W.get(m.i); if ((S.rookies || []).includes(m.i)) return { m, row: 1, o: m.o, d: 0, why: 'Your rookie' }; const q = inputs(S, m), h = CR.shape(S.seed, w), g = grow({ o: m.o, y: m.y, p: m.p, age: CR.age(w, S.year), tn: h.tn, tk: h.tk, tl: h.tl, top: m.y >= PRIME ? m.top : 0 }, m.pt, q, m.out ? 0 : rng(S.tag + ':grow' + m.i).n() * CR.luck(m.o)), o = m.out ? m.o : Math.round(g.o); return { m, row: leaves(S, w, o, m.top || m.pt, y, m.o) ? 0 : 1, o, d: o - m.o, why: because(S, m, g, q, o - m.o), real: (w.r[y] || {}).o || 0 }; }); }
function because(S, m, g, q, d) { const st = m.st || 0, l = d > 0 ? [[g.luck, 'A good summer'], [g.up * (st > 2 ? .9 : .5), st ? `A starter in ${st} of ${GAMES.length} stretches` : 'Learned from the bench'], [lvl(S, 'teacher') && isKid(m) ? g.up * .25 * lvl(S, 'teacher') : 0, S.staff.teacher ? `${S.staff.teacher.n.split(' ')[0]} taught him well` : ''], [(m.proud || 0) * PROUD, 'Hit a big shot and got better']] : [[-g.luck, 'A bad summer'], [g.down, 'Lost a step'], [q.off, 'What the gym gave him wore off'], [g.up < 0 ? -g.up : 0, 'Came back to earth'], [m.y < PRIME && !st && m.pt - m.o > 3 ? 2.2 : 0, 'Sat too much'], [m.miss ? m.miss * 1.2 : 0, 'Hurt too long']]; if (!d) return m.y >= PRIME ? 'Held on' : m.pt - m.o < 2 ? 'This is what he is' : 'Stood still'; return l.sort((a, b) => b[0] - a[0])[0][1]; }
/* WHOSE DEAL IS UP. He asks by what he is and what people think he could be. A man who started for you takes a little less, and a man who grew up here takes a lot less. glad: how you kept your word to him (voices.js). prize: what he has won since his last deal (awards.js). Keep him, one year or three, or let him walk */
const HOMER = .72, GLAD = .04, PRIZE = .04, loyal = m => m.home ? HOMER : (m.st || 0) >= 3 ? .93 : 1;
function dealsUp(S) { const next = { ...S, year: S.year + 1, n: S.n + 1 }; return ahead(S).filter(a => a.m.yrs <= 1 && a.row && !a.m.for && !(S.rookies || []).includes(a.m.i)).map(a => { const q = a.m, k = loyal(a.m) * (1 - GLAD * (a.m.glad || 0)) * (1 + PRIZE * (a.m.prize || 0)); return { ...a, ask: [ask(next, q, 1, k), ask(next, q, 3, k)] }; }).sort((a, b) => b.m.o - a.m.o); }
const nextLine = S => PY.capOf(S.year + 1), nextPay = S => { const up = dealsUp(S); return S.roster.reduce((t, m) => { const u = up.find(q => q.m === m), k = (S.keep || {})[m.i]; return t + (u ? k ? u.ask[k > 1 ? 1 : 0] : 0 : m.yrs > 1 || (S.rookies || []).includes(m.i) ? nextOf(S, m) : 0); }, 0); }, /* what a signed man makes next season */ nextOf = (S, m) => (S.rookies || []).includes(m.i) ? m.pay : r5(m.pay + (m.up || 0));   // who retires is not known until the summer
/* he is yours: off everyone else's list, and in one of your shirts */
function pick(S, m) { S.gone[m.i] = 1; delete S.at[m.i]; const n = shirt(S, { ...m, with: 0, home: 1 }); S.roster.push(n); S.rookie = n; (S.rookies = S.rookies || []).push(n.i); return n; }
/* THE SUMMER: a year goes by, in two steps.
   turn    your deals are settled, so the men you did not keep walk, everybody else's summer happens, and the market opens (market.js). Your own men are still what they were: what the summer did to them waits in S.off.up, so nobody signs or lets go by a number he has not been shown
   bloom   the market is over. Now they are what they became
   S.off is there from turn until the season starts: { up: { id: what changes }, rows: [[id, was, is, why, real, what he could be before]], bye: [[a man, why he is gone, what he became, or 0]], word: the promise that waited for this summer, bloom: 1 when it is done }. No trades while it is there */
const nextSeason = S => { const X = root.SIM; X.turn(S); X.bloom(S); delete S.off; };
function bloom(S) { const o = S.off; if (!o || o.bloom) return; MK.close(S); for (const m of S.roster) grew(S, m); S.roster.sort(byO); o.bloom = 1; S.five = bestFive(S); S.mine = 0; S.offers = offers(S); S.idn = []; look(S); }
const grew = (S, m) => { const u = ((S.off || {}).up || {})[m.i]; if (!u) return; for (const k of ['o', 'D', 'P', 'S', 'I']) m[k] = clamp(m[k] + u[k], 40, 99); m.pts = u.pts; m.pt = Math.max(m.o, u.pt); m.pp = Math.max(m.o, u.pp); if (u.top) m.top = u.top; else delete m.top; m.f = flair(m); delete S.off.up[m.i]; };
function turn(S) {
  MK.close(S);  if (PR()) PR().summer(S);
  const A = ahead(S), up = dealsUp(S), keep = S.keep || {}, rk = S.rookies || []; W_ = world(S.seed); for (const { m, o, row } of A) { const w = W_.get(m.i), h = CR.shape(S.seed, w); S.lg[m.i] = row ? rk.includes(m.i) ? noted(m) : ripe(moved(noted(m), o), m.y, o, CR.fall(CR.age(w, S.year) - h.tn, h.tk)) : 0; if (!row && (m.o >= WO.NEWS || CR.star(m.o, best(S, w, m.top || m.pt)))) WO.tell(S, ['r', S.year + 1, 0, 'me', '', [m.i], m.o]); } summerFor(S, new Set(S.roster.map(m => m.i))); RO.retire(S, A.filter(a => !a.row).map(a => a.m)); FILM.summer(S); const T_ = S.table, off = { up: {}, rows: [], bye: [] }; { const p = S.promise, w_ = PR() && PR().waited(S); if (p && w_) off.word = w_; } for (const a of A) { const m = a.m, u = up.find(q => q.m === m), w = !a.row ? m.fill ? 'Leaves' : a.later ? 'Misses the season' : m.y < 6 ? 'Out of the league' : 'Retires' : m.for || u && !keep[m.i] ? 'Leaves' : ''; if (w) off.bye.push([{ i: m.i, n: m.n, p: m.p, no: m.no, o: m.o, with: m.with || 1 }, w, a.row && !m.fill && !m.for ? a.o : 0]); else if (!rk.includes(m.i)) off.rows.push([m.i, m.o, a.o, a.why, a.real, (q => [q.lo, q.hi])(pot(S, m))]); } S.off = off;
  /* who leaves you goes on the market with everybody else, and then the clubs have their summer */
  for (const { m, row } of A) { const u = up.find(q => q.m === m); if (!row || m.for || u && !keep[m.i]) { delete S.gone[m.i]; if (row) S.at[m.i] = ''; else delete S.at[m.i]; } }
  S.year++; S.n++; S.tag = S.seed + ':' + S.year; W_.grow(S.year + 1); enter(S, [...REAL, ...W_.extra]); settleIn(S); WO.summer(S, T_); sweep(S); load(S); const stay = [];
  for (const { m, row } of A) { const u = up.find(q => q.m === m), k = keep[m.i], yrs = rk.includes(m.i) ? m.yrs : m.yrs - 1; if (!row || m.for || u && !k) continue; const d = u ? { pay: u.ask[k > 1 ? 1 : 0], yrs: k > 1 ? 3 : 1, up: k > 1 ? PY.rise(u.ask[1]) : 0 } : { pay: rk.includes(m.i) ? m.pay : r5(m.pay + (m.up || 0)), yrs, up: m.up || 0 }, z = { en: 100, pop: 0, st: 0, got: 0, sg: {}, sx: {}, hurt: Math.max(0, (m.hurt || 0) - SUMMER_OFF), miss: 0, proud: 0, mn: undefined, nite: undefined, skip: undefined, rub: undefined, with: (m.with || 0) + 1, was: m.o, ...d }, f = DATA.men.find(q => q.i === m.i) || m, n = { ...m, ...f, t: undefined, no: m.no, out: 0, ...z }; if (!rk.includes(m.i)) { const u_ = { pts: n.pts, pt: n.pt, pp: n.pp, top: n.top }; for (const k of ['o', 'D', 'P', 'S', 'I']) { u_[k] = n[k] - m[k]; n[k] = m[k]; } for (const k of ['pts', 'pt', 'pp', 'top']) n[k] = m[k]; S.off.up[m.i] = u_; } n.f = flair(n); stay.push(n); }
  S.roster = stay; S.tickets = Math.round((60 + Math.min(20000, S.fans) * .012) * dear(S)); const owed = Math.min(S.debt, Math.round(S.tickets * BACK$)); S.debt -= owed; S.paidBack = owed; BKS.open(S); BKS.put(S, 'season', S.tickets); BKS.put(S, 'back', -owed); BKS.put(S, 'loan', Math.max(0, floorOf(S) - S.cash));
  S.roster.sort(byO); while (S.roster.length > MOST) { { const m = S.roster.pop(), u_ = S.off.up[m.i]; S.off.rows = S.off.rows.filter(q => q[0] !== m.i); S.off.bye.push([{ i: m.i, n: m.n, p: m.p, no: m.no, o: m.o, with: m.with || 1 }, 'No room', m.o + (u_ ? u_.o : 0)]); release(S, m); } }
  /* short of men who can play, some come to camp. With no place free, a man who is out for the year goes first: letting the new one go again would never end */
  S.camp = []; const r = rng(S.tag + ':camp'), ok = () => S.roster.filter(m => !m.out); for (const p of SPOTS) while (ok().filter(m => m.p === p).length < 1 || p === 'C' && ok().length < TE.TEN) { const gap = SPOTS.find((_, k) => ok().filter(m => plays(m, k)).length < 2), l = MK.unsigned(S).filter(m => ok().some(q => q.p === p) ? !gap || m.p === gap : m.p === p), m = l.length ? r.pick(l) : MK.more(S, ok().some(q => q.p === p) && gap || p); if (S.roster.length >= MOST) { const w = S.roster.slice().reverse().find(q => q.out) || S.roster.slice().reverse().find(q => ok().filter(z => z.p === q.p).length > 1); drop(S, w); } S.camp.push(m.n); join(S, m, PY.low(S.year, m.y), 1); }
  /* a new man has to learn it all. The more of them there are, the more the club forgets */
  { const old = new Set(A.map(a => a.m.i)), top = S.roster.filter(m => !m.out).sort(byO).slice(0, TE.TEN), fresh_ = top.filter(m => !old.has(m.i) || (m.with || 0) < 2).length / TE.TEN; S.forgot = SUMMER + NEWMEN * fresh_; const own = S.id.m ? SYS[S.id.m].from || [S.id.m] : []; for (const s of SY) S.sys[s] *= 1 - S.forgot * (own.includes(s) && hon(S, 'roots') ? .5 : 1); for (const id in S.worn) S.worn[id] = 0; }
  /* three years on the job and somebody on your staff gets better */
  S.grew = []; for (const k in S.staff) { const w = S.staff[k]; if (w && ++w.with % GROW === 0 && w.lv < (k === 'scouts' ? 2 : 3)) { w.lv++; S.grew.push(w.n); if (k === 'scouts') S.scout = w.lv; } }
  for (const t in S.cool) if (S.cool[t] < S.year - 1) delete S.cool[t]; S.picks = S.picks.filter(p => p.y > S.year); if (!S.picks.some(p => p.t === 'me' && p.y === S.year + 2)) S.picks.push({ y: S.year + 2, t: 'me', h: 'me' });
  S.sub = null; S.rub = 0; Object.assign(S, { five: bestFive(S), mine: 0, W: 0, L: 0, stretch: 0, hist: [], big: [], rookie: null, rookies: [], keep: {}, extra: 0, promise: null, news: [], moves: 0, hired: 0, po: null, table: {} }); learn(S, 'summer'); for (const t in DATA.clubs) S.table[t] = { W: 0, L: 0 }; for (const t in S.rival) if (!DATA.clubs[t]) delete S.rival[t]; S.phase = 'plan'; openStretch(S); schedule(S); S.offers = offers(S); S.idn = []; look(S); farewell(S); if (PR()) PR().fall(S);
}
/* the season goes in the record. After ten of them the Decade Score is struck, and nothing later can move it */
function closeSeason(S) { WO.crown(S); MK.keptWord(S); keepPromise(S); S.newHon = strike(S); const po = S.po, sc = seasonScore(S, po), title = !!po.champ.me; S.prog.push({ y: S.year, m: S.id.m, s: S.id.s, d: S.id.d, shape: shape(S, 'me').map(x => x.step), W: S.W, title }); if (title) S.titles++; if (po.made) S.banners++; S.years.push({ y: S.year, W: S.W, L: S.L, all: sc.all, rank: po.rank, made: po.made, title, won: po.rounds.filter(x => x.won).length }); if (S.years.length === YEARS) { const t = S.years.filter(y => y.title).length; S.decade = { score: S.years.reduce((a, y) => a + y.all, 0) + t * TITLE, titles: t, W: S.years.reduce((a, y) => a + y.W, 0), L: S.years.reduce((a, y) => a + y.L, 0), made: S.years.filter(y => y.made).length, from: S.years[0].y, to: S.year, fans: S.fans, best: S.years.slice().sort((a, b) => b.all - a.all)[0] }; } return sc; }
const TITLE = 500;
const seasonScore = (S, po) => { const w = S.W * 10, v = Math.round(S.hist.reduce((a, h) => a + h.avg, 0) / S.hist.length * 20), f = Math.round(Math.min(40000, S.fans) / 100), p = po.rounds.length * 60 + po.rounds.filter(x => x.won).length * 60; return { w, v, f, p, all: w + v + f + p }; };

/* A RUN FROM THE RULES BEFORE THIS. Save 7 is the same game in the old dollars. The number went up so that a page still open on the old game leaves the save alone (account.js) and does not play real dollars at old prices. Save 6 is carried over: the work it had put in stays, the name comes out of it, and anything that only the old pages read is dropped. Hands back null when it cannot be done */
function convert(o) {
  if (o && o.v === 7 && o.roster) { if (!o.usd) dollars(o); o.v = SAVE; return o; }
  if (!o || o.v !== 6 || !o.roster || !o.sys) return null; const S = o; S.v = SAVE; S.sys = Object.fromEntries(SY.map(k => [k, clamp(+S.sys[k] || 1, 0, 10)])); S.id = noName(); S.idn = []; delete S.hint; S.prog = []; load(S); if (S.five.length < 5) return null;
  for (let i = 0; i < 3; i++) look(S, 'practice'); S.idn = []; S.hist = (S.hist || []).map(h => ({ ...h, at: { men: 0, work: 0, luck: 0, n: h.W + h.L, log: {}, won: 0, id: { m: null, s: 0 } } })); if (S.now) { S.now.id = knownFor(S, S.now.big); S.now.mix = {}; } if (S.post) { const f = n => { if (!n) return; n.used = 0; n.plan = 'own'; n.id = knownFor(S, n.opp.t); delete n.lean; delete n.edge; if (n.hold) n.hold.l = 'own'; for (const g of n.g) { delete g.lean; g.d = null; } }; f(S.post.now); S.post.rounds.forEach(f); } if (S.vox) S.vox.snap = null; learn(S); S.got = []; S.fresh = {}; return S;
}

root.SIM = { madeName, madeCol, arrive, flair, join, slotIn, r5, costOf, nextOf, turn, bloom, offers, GAME: GM, CALLED, XP100, earned, bills, gateOf, floorOf, LINE, LEAGUE$, BACK$, leaguePay, netOf, tableAt, schedule, lastMet, hosts, gameMargin, summerFor, pot, pub, grow, outlook, nearEnd, leaves, endOdds, realPeak, inputs, EYE, WIDE, PRIME, SHARE, LUCK, END, gameToll, steps, offPts, plays, rank: TE.rank, spotsOf, subs, ten, placeOf, lvOf, level: lvOf, setMin, drainOf, eases, ease, rubLeft, move, mayMove, whySits, rated, rate, without, strain, strainOf, pickFive, lineup, setBest, whyOff, whySwap, lineIf, wageRows, effO, MIN, YOUNG, GROW, CARE, SAFE, BROKEN, MOST, SAVE, lift, KEEP, START, XSPOT, KIND, topSkill, openExpansion, three, takeOne, xdeal, autoOf, autoDraft, pick, wages, dear, load, era, ERAS, FIRST, LAST, cut, ahead, dealsUp, loyal, HOMER, GLAD, PRIZE, statsOf, tally, nextLine, nextPay, nextSeason, closeSeason, bestFive, TITLE, world, CITY, FLOOR$, YEARS, DATA, SPOTS, GAMES, WHEN, CLUBS, WRITERS, GYM, GYM$, seats: AR.seats, house, TIX, tixDoes, hurtSay, backSay, LONG, SUMMER_OFF, WORN: TE.WORN, TIRED: TE.TIRED, whyHurt, REST_EN, rng, clamp, spotOff, shirt, newRun, man, five, bench, benchQ, clubMen, clubQ, myQ, practice, crew, form, SHOOTS, POINT, nights, slotsOf, MOST_SLOTS, LEG, KNOW, inGroup, suitedTo, caps, levels, clubSys, who, shape, shapeRaw, progress, preview, drillCats, bestCat, overall, honors, suits, choice, takes, foePlan, autoPlan, did, swung, gainOf, addLog, look, skill, roof, ways, opened, clubName, drilled, drilledSay, leansOn, perksOf, stepAt, AT, WORTH, CK, CATS, SYS, STEPS, SAT, convert, fearIn, runs, runsAll, clicks, fights, clashKey, wearOf, WEAR, legsOf, heavy, HEAVY_K, FIGHT, IDLE, live, knownC, metNeed, unlock, learn, has, count, teaches, teachers, SY, SYS, likes, showOf, CHANGE, GOT, HOT_MAN, bigNight, WATCH, playOne, themFor, usFor, verdict, closeStretch, standings, sign, canSign, full, waive, waive$, isKid, KID, upgrade, nextStretch, openPost, roundOf, tweaks, playTwo, watched, canEnd, courtNight, courtDone, endSeries, donePost, autoTweak, playoffs, RIDE_EN, DEEP_EN, draft, lottery, offer, flat, codesOf, seasonOf, shown, tableOf, farewell, GIFT, LATE, perk, rookiePay, seasonScore, nm, byO,
  lineOf, payroll, room, tax, TAX, market, ask, HEADS, JOBS, STAFF$, staffPay, upkeep, UPKEEP, lvl, hirable, hire, fire, fit, hurtRisk, chem, LINKS, knownFor, WANT, tradeOpen, DEADLINE, TRADES, value, guess, comes, myPicks, pickWorth, slotGuess, theirs, prices, shop, swap, gaps, fillers, FILL, subOf, outs, places, tooMany, standIns, outFor, trial, offseason, callsIn, asks, calls, clubRank, promises, promiseAt, kidStarts, keepPromise, mend, quality };
})(typeof window !== 'undefined' ? window : globalThis);
