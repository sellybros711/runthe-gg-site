/* RUN THE RAFTERS, the prototype's rules. No page in here: it runs in node too (tools/bot.js).
   Everything random comes from the seed and a tag, so the same seed and the same taps are the same season. */
(function (root) {
/* THE LEAGUE, any year of it. RAW holds every real season from 1974 to 2025, named by the year it starts in. DATA is the one being played:
   its men, its clubs, and the rookies of the summer after it. After 2025 the league goes on by itself, from the run's own seed: the men
   still in it grow old, and each summer's class is invented (made up names, and the ratings and careers of some real class, shuffled a little). */
const RAW = root.RAW, A62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', POS = ['PG', 'SG', 'SF', 'PF', 'C'], LAST = 2025, FIRST = 1974, DATA = root.DATA = { men: [], clubs: {}, rookies: [], year: 0 };
const shirtNo = n => { let h = 7; for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 54 + 1; };
const REAL = RAW.men.map(([n, dr, col, q], k) => { const r = {}; let first = 9999; for (let i = 0; i < q.length; i += 17) { const v = a => +q.slice(i + a, i + a + 2), y = FIRST + A62.indexOf(q[i]); first = Math.min(first, y); r[y] = { t: RAW.T[A62.indexOf(q[i + 1])][0], p: POS[q[i + 2]], o: v(3), D: v(5), P: v(7), S: v(9), I: v(11), pts: +q.slice(13 + i, 16 + i) / 10, a: q[i + 16] === 'm' ? 'mvp star' : q[i + 16] === 's' ? 'star' : '' }; } return { i: 'r' + k, n, dr, col: RAW.col[col], no: shirtNo(n), first, r }; });
const CITY = Object.fromEntries(RAW.T.map(([c, city, name]) => [c, { city, name }]));
const FN = 'Abel Ansel Arlo Augie Barrett Beau Boone Bram Calvin Cassius Clem Colby Corbin Cyrus Dashiell Dell Desmond Dov Easton Eben Emmett Enzo Ezra Felix Fenn Gideon Grady Hollis Ike Ivo Jabari Jasper Joss Kellen Kip Lamar Leif Linus Lonzell Lucius Mace Malachi Merritt Milo Moses Nico Odell Orrin Osric Percy Quill Rafe Remy Roscoe Rufus Sable Silas Sterling Tavish Teo Thaddeus Tobin Ulric Virgil Wendell Wiley Xavi Yusuf Zeke Zion'.split(' '), LN = 'Abernott Ashgrove Banbury Beckworth Birdsong Blackmoor Bramwell Bristow Calloway Carrick Castellan Coldwater Copperfield Cresswell Dunmore Eastlake Fairweather Farrow Featherstone Finch Fontaine Garrow Goodfellow Greenlaw Halloran Harkaway Hartwell Hathaway Hightower Hollowell Holloway Ironside Kettering Kingsley Lachance Larkspur Lattimore Locksley Longacre Loveday Lyle Mayweather Merriweather Middlebrook Moonan Nightingale Northcote Oakes Okonjo Oldfield Pemberton Penhallow Pettibone Quickley Radcliffe Rainwater Redfern Ridgeway Rookwood Sandoval Silverton Somerset Stillwater Stonebridge Strickland Summerfield Swift Tallman Thackeray Thornbury Tremaine Underhill Vandermeer Wainwright Weatherby Westbrooke Whitlock Winterbourne Wolfe Yarborough'.split(' '), COLL = ['Lakeside State', 'Fort Dunn', 'Easton Tech', 'Marlow', 'Pine Harbor', 'Granite State', 'Old Mill', 'Bayview', 'North Prairie', 'St. Alban'];
/* the years to come, for one seed. Made once and added to as they are needed */
const worlds = {}; function world(seed) {
  if (worlds[seed]) return worlds[seed]; const W = { men: REAL, extra: [], made: LAST }, taken = new Set(REAL.map(m => m.n)), over = {};
  for (const m of REAL) { const b = m.r[LAST]; if (!b) continue; const r = rng(seed + ':age' + m.i), rows = {}; let p = b; for (let y = LAST + 1; ; y++) { const e = y - Math.min(m.first, m.dr || 9999), d = (e < 4 ? 1.7 : e < 7 ? .5 : e < 10 ? -.6 : e < 13 ? -2 : -3.6) + r.n() * 2.2, o = Math.round(Math.min(97, p.o + d)), k = o - p.o; if (o < 62 && e > 3 || e > 20 || e > 14 && r() < .3) break; p = { t: b.t, p: b.p, o, a: '', pts: Math.max(2, p.pts + k * .6) }; for (const q of 'DPSI') p[q] = clamp((rows[y - 1] || b)[q] + k, 40, 99); rows[y] = p; } over[m.i] = rows; }
  W.row = (m, y) => m.r[y] || (y > LAST && over[m.i] ? over[m.i][y] : undefined);
  /* the class that first plays in year y */
  W.grow = y => { while (W.made < y) { const Y = ++W.made, r = rng(seed + ':class' + Y), from = 1976 + Math.floor(r() * 36), donors = REAL.filter(m => m.first === from), q = {}; for (const m of W.all(Y - 1)) (q[m.r.t] = q[m.r.t] || []).push(m.r); const order = Object.keys(q).sort((a, b) => quality(q[a]) - quality(q[b]));
    donors.sort((a, b) => b.r[from].o - a.r[from].o).forEach((d, k) => { let n; do n = r.pick(FN) + ' ' + r.pick(LN); while (taken.has(n)); taken.add(n); const j = Math.round(r.n() * 1.6), rows = {}; for (const y0 in d.r) { const b = d.r[y0], o = clamp(b.o + j, 56, 97); rows[+y0 - from + Y] = { ...b, a: '', o, D: clamp(b.D + j, 40, 99), P: clamp(b.P + j, 40, 99), S: clamp(b.S + j, 40, 99), I: clamp(b.I + j, 40, 99), t: order[k % order.length] }; } W.extra.push({ i: 'n' + Y + '_' + k, n, dr: Y, col: r.pick(COLL), no: shirtNo(n), first: Y, r: rows, made: 1 }); }); } };
  W.all = y => [...REAL, ...W.extra].map(m => ({ m, r: W.row(m, y) })).filter(x => x.r); W.get = i => i[0] === 'r' ? REAL[+i.slice(1)] : W.extra.find(m => m.i === i); return worlds[seed] = W;
}
const flat = (W, m, y, r) => ({ i: m.i, n: m.n, no: m.no, col: m.col, ...r, c: Array.from({ length: 16 }, (_, k) => (W.row(m, y + k) || { o: 0 }).o), old: !m.dr && m.first === FIRST ? 1 : 0, y: Math.max(1, y - Math.min(m.dr || 9999, m.first) + 1) + (!m.dr && m.first === FIRST ? 6 : 0) });   // old: the file does not say when he came in, only that it was before it begins
const ENOUGH = 9;
/* set DATA to this run's year. A man a rival drafted ahead of you stays where he was drafted */
function load(S) {
  const W = world(S.seed), y = S.year, near = W.grow(y + 1), L = W.all(y), codes = [...new Set(L.map(x => x.r.t))]; DATA.year = y; DATA.clubs = Object.fromEntries(codes.map(t => [t, CITY[t]]));
  DATA.men = L.map(({ m, r }) => { const f = flat(W, m, y, r), t = S.at && S.at[m.i]; if (t && DATA.clubs[t]) { f.rt = f.t; f.t = t; } return f; }).sort((a, b) => b.o - a.o);
  /* a club the drafts have drained gets men back: first the ones who really played there, then the last man off the deepest bench */
  { const by = t => DATA.men.filter(m => m.t === t && !(S.gone || {})[m.i]); for (const t of codes) for (let n = by(t).length; n < ENOUGH; n++) { const m = DATA.men.filter(m => m.rt === t && m.t !== t && !(S.gone || {})[m.i] && by(m.t).length > ENOUGH).pop() || by(codes.slice().sort((a, b) => by(b).length - by(a).length)[0]).pop(); if (S.at) delete S.at[m.i]; m.t = t; if (m.rt !== t && S.at) S.at[m.i] = t; } }
  /* the class of the summer after: the best of it first, by what he became as much as what he was. (1984 is in its real order) */
  const cls = [...REAL, ...W.extra].filter(m => m.first === y + 1 && (m.dr === y + 1 || m.made)), pk = y === 1983 ? RAW.pick : null, r = rng('board' + y); DATA.rookies = cls.map(m => { const b = W.row(m, y + 1), f = flat(W, m, y, b); f.y = 0; f.c[0] = 0; f.pick = pk && pk[m.n]; f.w = -(f.pick ? 900 - f.pick : Math.max(...f.c) * .62 + b.o * .38 + r.n() * 3.5); return f; }).sort((a, b) => a.w - b.w).slice(0, 24); DATA.rookies.forEach((m, k) => m.rank = m.pick || k + 1);
}
/* for the era cards: who is a rookie or in his first years then, and who waits in the first draft */
function era(y) { const top = (l, n) => l.sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]), peak = m => Math.max(...Object.values(m.r).map(r => r.o)) + Object.values(m.r).filter(r => r.o >= 90).length; return { clubs: new Set(REAL.filter(m => m.r[y]).map(m => m.r[y].t)).size, young: top(REAL.filter(m => m.r[y] && (m.dr || m.first > FIRST) && y - Math.min(m.dr || m.first, m.first) < 3).map(m => [m, peak(m)]), 3), rookies: top(REAL.filter(m => m.r[y] && m.first === y && (m.dr || (y > FIRST ? y : 0)) >= y - 1).map(m => [m, peak(m)]), 2), draft: top(REAL.filter(m => m.first === y + 1 && m.dr === y + 1).map(m => [m, peak(m)]), 2) }; }
const ERAS = [['1970s', 1976], ['1980s', 1983], ['1990s', 1995], ['2000s', 2002], ['2010s', 2010], ['2020s', 2022]];
const FOCUS = [['D', 'Defense'], ['P', 'Pace'], ['S', 'Shooting'], ['I', 'Inside']];
const STYLE = [['G', 'Grind'], ['R', 'Run and Gun'], ['M', 'Motion'], ['O', 'Iso']];
const METERS = [['O', 'Offense'], ['D', 'Defense'], ['C', 'Chemistry'], ['F', 'Flair']];
const SPOTS = ['PG', 'SG', 'SF', 'PF', 'C'];
const GRADE = ['D', 'C', 'B', 'A'], MULT = [.82, 1, 1.13, 1.28], STALE = .88, MIN = 8, YOUNG = 3, GROW = 3;   // MIN: the fewest men on a roster. YOUNG: a kid, for a promise. GROW: seasons before somebody on the staff gets better
const GAMES = [20, 21, 21, 20];
const WHEN = ['October and November', 'December and January', 'January and February', 'March and April'];
/* where a focus and a style send the points: O, D, C, F */
const FW = { D: [.8, 3, 1, .5], P: [1.7, .7, 1, 1.9], S: [2.6, .6, 1, 1], I: [1.9, 1.6, 1, .5] };
const SW = { G: [.8, 1.5, 1.1, .5], R: [1.3, .7, .9, 1.5], M: [1.1, .9, 1.7, .9], O: [1.4, .9, .5, 1.6] };
/* how well they go together before the coach's own quirks */
const FIT = { DG: 3, DR: 0, DM: 2, DO: 1, PG: 0, PR: 3, PM: 2, PO: 1, SG: 1, SR: 2, SM: 3, SO: 1, IG: 2, IR: 0, IM: 1, IO: 3 };
const CLUBS = [
  { city: 'Port Calder', name: 'Herons', c: '#0f7f86', d: '#0a5a60', t: '#ffd35a', mark: 'heron' },
  { city: 'Copper Falls', name: 'Foxes', c: '#b8441f', d: '#8a2f12', t: '#ffe2a8', mark: 'fox' },
  { city: 'Northgate', name: 'Owls', c: '#5b3f92', d: '#412a6d', t: '#ffc21a', mark: 'owl' }
];
const GYM = [1, 1.09, 1.18], GYM$ = [400, 900], SEATS = [9000, 12000, 15000], SEAT$ = [420, 1100], UPKEEP = { arena: [0, 45, 110], gym: [0, 25, 60] }, FLOOR$ = 70, YEARS = 10, NEED_UP = .045, BACK = .45, DEEP = 3, PROVE = 74.6, SAVE = 4;
const GATE = 4.8, GATE_UP = .45;   // tickets get dearer slower than players do, so a full house is not enough for ever
 const TIX = [{ n: 'Cheap', g: .74, f: 420 }, { n: 'Fair', g: 1, f: 0 }, { n: 'Steep', g: 1.28, f: -460 }];

/* THE WAGE LINE. Every man has a deal: what he is paid a year, and for how many years. Together they have to fit under one line. Over it you may still
   trade and keep your own, but nobody new will sign, and every dollar over costs TAX dollars more out of the bank. A new club is held under a lower line at first.
   The league gets dearer: 4.5% a year, on the line and on every new deal. A deal already signed stays what it was, which is what makes a long one worth having. */
const LINE = 2150, HOLD = [.6, .8, .92], TAX = 2, r5 = v => Math.max(40, Math.round(v / 5) * 5), dear = S => 1 + .045 * (S.n - 1), market = o => 100 * Math.exp((o - 70) / 11);
const lineOf = S => Math.round(LINE * dear(S) * (HOLD[S.n - 1] || 1) / 10) * 10, payroll = S => S.roster.reduce((a, m) => a + (m.out ? 0 : m.pay || 0), 0), room = S => lineOf(S) - payroll(S), tax = S => Math.round(Math.max(0, -room(S)) * TAX);
/* the people who are not players. Paid by level, from the bank, and never under the line */
const STAFF$ = [0, 90, 190, 320], staffPay = S => ['head', 'trainer', 'teacher', 'scouts'].reduce((a, k) => a + ((S.staff[k] || {}).pay || 0), 0);
const upkeep = S => Math.round((UPKEEP.arena[S.arena] + UPKEEP.gym[S.gym]) * dear(S)), wages = S => Math.round((payroll(S) + tax(S) + staffPay(S)) / 4) + upkeep(S);
/* what a man asks for. He knows a little of what is coming, so a long deal for a riser costs more now, and less than waiting */
const comes = m => { const l = m.c.slice(1, 4).filter(Boolean); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : m.o - 6; };
const ask = (S, m, yrs, k) => r5(market(yrs > 1 ? Math.max(m.o, m.o + .6 * (comes(m) - m.o)) : m.o) * dear(S) * (yrs > 1 ? .95 : 1.08) * (m.y > 11 ? .88 : 1) * (k || 1));
/* the three drills. Each moves the points toward two of the four meters; a scrimmage feeds them all */
const DRILLS = { L: { n: 'Shooting line', w: [2.1, .4, .4, 1.8], m: [0, 3] }, G: { n: 'Scrimmage', w: [1, 1, 1, 1], m: [0, 1, 2, 3] }, S: { n: 'Slides', w: [.4, 2.1, 1.8, .4], m: [1, 2] } };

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

/* a club's quality: its five, the best of them counting most, and a third of the next three. The same sum for you and for them */
const WT = [1.4, 1.15, 1, .8, .65], BW = .35, weigh = (f, b) => { f.sort((a, c) => c - a); b.sort((a, c) => c - a); let t = 0, w = 0; for (let k = 0; k < 5; k++) { t += WT[k] * (f[k] == null ? 60 : f[k]); w += WT[k]; } for (let k = 0; k < 3; k++) { t += BW * (b[k] == null ? 60 : b[k]); w += BW; } return t / w; };
function quality(men) { const l = men.map(m => m.o).sort((a, b) => b - a); return weigh(l.slice(0, 5), l.slice(5, 8)); }
const spotOff = (m, k) => Math.max(0, Math.abs(SPOTS.indexOf(m.p) - k) - 1);          // one spot over is fine

/* no two men in one shirt number (the numbers are ours, not the real ones) */
const shirt = (S, m) => { while (S.roster.some(q => q.no === m.no)) m.no = m.no % 54 + 1; return m; };

/* THE EXPANSION DRAFT. Every club of the season locks in its 8 best by rating. Everyone else is left open, and a new club fills its
   roster from them, one spot at a time, from three names. A name you pass on goes back in, and may be read out again. */
const KEEP = 8, START = 8, XSPOT = [...SPOTS, 'Bench', 'Bench', 'Bench'], KIND = { vet: 'Ready now', kid: 'Could grow', one: 'One big skill' };
const SK = ['D', 'P', 'S', 'I'], topSkill = m => SK.slice().sort((a, b) => m[b] - m[a])[0], soon = m => Math.max(...m.c.slice(1, 6)), rises = m => m.c[1] >= m.o && soon(m) >= m.o + 5;
function openExpansion(S) {
  const by = {}; for (const m of DATA.men) (by[m.t] = by[m.t] || []).push(m); const pool = []; for (const t in by) pool.push(...by[t].sort(byO).slice(KEEP).map(m => m.i));   // a club of 8 or fewer opens nobody
  const top = pool.map(i => DATA.men.find(m => m.i === i)).sort(byO).slice(0, 16), depth = top.reduce((a, m) => a + m.o, 0) / Math.max(1, top.length);
  /* A POINT TO PROVE. In a season when the clubs leave little open, the men they left play above their rating in year one, so a new club stands the same chance in 1974 as in 2019 */
  S.prove = clamp(Math.round(PROVE - depth), 0, 7); S.xp = { k: 0, clubs: Object.keys(by).length, open: pool.length, pool, passed: {}, kind: {} }; return S.xp;
}
/* three names for the spot being filled: a steady hand, a kid on the way up, and a man with one big skill */
function three(S) {
  const x = S.xp, r = rng(S.tag + ':xp' + x.k), at = SPOTS.indexOf(XSPOT[x.k]), D = new Map(DATA.men.map(m => [m.i, m])), left = x.pool.filter(i => !S.gone[i]).map(i => D.get(i)), out = [];
  const fits = left.filter(m => at < 0 || spotOff(m, at) === 0), own = fits.filter(m => at < 0 || m.p === XSPOT[x.k]), base = own.length >= 6 ? own : fits.length >= 3 ? fits : left;
  /* now and then a name you passed on comes up again */
  const seen = base.filter(m => x.passed[m.i]), back = seen.length && r() < BACK ? r.pick(seen) : null, fresh = base.filter(m => !x.passed[m.i] || m === back), src = fresh.length >= 3 ? fresh : base;
  const slot = { vet: [l => l.filter(m => m.y >= 6 && soon(m) <= m.o + 2), m => m.o + (m.c[1] ? 2 : 0)], kid: [l => l.filter(m => m.y <= 4 && rises(m)), m => m.y <= 4 ? soon(m) * .6 + m.c[1] * .4 : 0], one: [l => l.filter(m => !rises(m)), m => m[topSkill(m)] - m.o * .4 + (m.c[1] ? 4 : 0)] };
  const take = (kind, m) => { if (m && !out.some(q => q.m === m)) out.push({ kind, m, back: !!x.passed[m.i] }); };
  if (back) take(rises(back) && back.y <= 4 ? 'kid' : back.y >= 6 && back.o >= 66 ? 'vet' : 'one', back);
  for (const kind of ['vet', 'kid', 'one']) { if (out.some(q => q.kind === kind)) continue; const [f, v] = slot[kind], free = src.filter(m => !out.some(q => q.m === m)); let l = f(free); const vet = out.find(q => q.kind === 'vet'); if (kind === 'kid' && vet) { const low = l.filter(m => m.o <= vet.m.o - 2); if (low.length) l = low; } if (!l.length) l = free.length ? free : left.filter(m => !out.some(q => q.m === m)); l.sort((a, b) => v(b) - v(a)); take(kind, r.pick(l.slice(0, kind === 'kid' ? 2 : Math.max(DEEP, Math.ceil(l.length * .22))))); }
  for (const q of out) if (q.kind === 'kid' && !(q.m.y <= 4 && rises(q.m))) q.kind = q.m.y >= 6 ? 'vet' : 'one'; return out.sort((a, b) => 'vko'.indexOf(a.kind[0]) - 'vko'.indexOf(b.kind[0]));
}
/* the deal he brings with him from his old club */
const xdeal = (S, m) => { const r = rng(S.tag + ':xd' + m.i); return { pay: r5(market(m.o) * (.8 + r() * .35)), yrs: m.y <= 4 ? 2 + Math.floor(r() * 2) : 1 + Math.floor(r() * 2) }; };
function takeOne(S, m, seen) { const x = S.xp; for (const q of seen) if (q.m !== m) x.passed[q.m.i] = 1; S.gone[m.i] = 1; S.roster.push(shirt(S, { ...m, ...xdeal(S, m), from: m.t, f: flair(m), en: 100, pop: 0, with: 1 })); x.k++; if (x.k >= START) { S.five = S.roster.slice(0, 5).map(m => m.i); S.offers = offers(S); openPhone(S); } }
/* the office's own picks. auto: the best now, with an eye on next year. now: the best rated. kid: the fewest years in the league */
const LEAN = { auto: m => m.o * .94 + soon(m) * .06, now: m => m.o, kid: m => -m.y * 100 + soon(m) };
const autoOf = l => l.map((q, i) => i).sort((a, b) => LEAN.auto(l[b].m) - LEAN.auto(l[a].m))[0];
function autoDraft(S, how) { if (!S.xp) openExpansion(S); const v = LEAN[how || 'auto']; while (S.xp.k < START) { const l = three(S); takeOne(S, l.slice().sort((a, b) => v(b.m) - v(a.m))[0].m, l); } return S; }
function newRun(seed, club, year, known) {
  const tag = seed + ':' + (year || 1983); const r = rng(tag + ':club'), used = {}, S = { v: SAVE, seed, tag, year: year || 1983, n: 1, at: {}, years: [], titles: 0, banners: 0, club: CLUBS[club], cash: 500, rival: {}, streak: 0, fans: 5200, W: 0, L: 0, stretch: 0, roster: [], five: [], book: {}, gym: 0, arena: 0, scout: 0, tix: 1, table: {}, big: [], hist: [], last: null, gone: used, tip: null, news: [], cool: {}, foe: null, promise: null, phone: [], debt: 0 };
  load(S);
  for (const t in DATA.clubs) S.table[t] = { W: 0, L: 0 };
  /* five pairings are a grade off what you would guess. They are the same five in every run, so what you learn is yours to keep */
  { const q = rng('the book'); S.fit = { ...FIT }; for (const k of q.shuf(Object.keys(FIT)).slice(0, 5)) S.fit[k] = clamp(S.fit[k] + (S.fit[k] === 3 ? -1 : S.fit[k] === 0 ? 1 : q() < .5 ? 1 : -1), 0, 3); for (const k of known || []) if (k in S.fit) S.book[k] = { n: 1, old: 1 }; }
  S.coach = r.pick(Object.keys(HEADS)); S.staff = { head: { n: S.coach, st: HEADS[S.coach], lv: 1, pay: STAFF$[1], with: 0 }, trainer: null, teacher: null, scouts: null }; learnStyle(S);
  S.picks = [1, 2].map(k => ({ y: S.year + k, t: 'me', h: 'me' }));
  openStretch(S); return S;
}
/* STAFF. Four jobs, one clear thing each. Three years with you and a man goes up a level, and his pay does not */
const HEADS = { 'Lou Prentiss': 'G', 'Bea Tully': 'M', 'Walt Okoro': 'O', 'Nell Vance': 'R' }, JOBS = { head: 'Head coach', trainer: 'Trainer', teacher: 'Teacher', scouts: 'Scout' }, HELP = 'Ada Finch,Moe Castell,Ines Roy,Gil Marsh,Dee Ocampo,Sam Yarrow,Ola Brandt,Rex Tilley,Fay Moreno,Hugh Lowry,Tess Albright,Ike Dunbar'.split(',');
const TOLL = 20, CARE = 4, SAFE = .25, SEES = [0, 1, 3], BROKEN = .07;   // a trainer's level is worth this much energy a stretch, and this much less risk. SEES: seasons ahead, by scout
const lvl = (S, k) => (S.staff[k] || {}).lv || 0;
function learnStyle(S) { for (const f of FOCUS) { const k = f[0] + S.staff.head.st; S.book[k] = { ...(S.book[k] || {}), n: (S.book[k] || {}).n || 0, told: 1 }; } }
/* who is out there this year for one job: somebody you can afford, and somebody good */
function hirable(S, job) { const r = rng(S.tag + ':hire' + job), now = S.staff[job], mk = (n, lv, x) => ({ n, lv, pay: r5(STAFF$[lv] * dear(S)), fee: r5(STAFF$[lv] * .5 * dear(S)), with: 0, ...x }); if (job === 'head') return r.shuf(Object.keys(HEADS).filter(n => n !== now.n)).slice(0, 2).map((n, k) => mk(n, k ? 2 + (r() < .25 ? 1 : 0) : 1, { st: HEADS[n] })); return r.shuf(HELP.filter(n => !now || n !== now.n)).slice(0, 2).map((n, k) => mk(n, k ? job === 'scouts' ? 2 : r() < .25 ? 3 : 2 : 1)); }
function hire(S, job, c) { if (S.cash < c.fee || S.hired) return false; S.hired = 1; S.cash -= c.fee; const { fee, ...who } = c; S.staff[job] = who; if (job === 'head') { S.coach = who.n; learnStyle(S); } if (job === 'scouts') S.scout = Math.min(2, who.lv); return true; }
function fire(S, job) { if (job === 'head') return; S.staff[job] = null; if (job === 'scouts') S.scout = 0; }
const man = (S, id) => S.roster.find(m => m.i === id);
const five = S => S.five.map(id => man(S, id));
/* no club is ever picked clean: at THIN men it stops letting anybody go */
const THIN = 7, spare = (S, t) => clubMen(S, t).length > THIN;
const clubMen = (S, t) => DATA.men.filter(m => m.t === t && !S.gone[m.i]);
const clubQ = (S, t) => quality(clubMen(S, t));
const lift = (S, m) => S.n === 1 && m.from ? S.prove || 0 : 0;
const tired = m => (100 - m.en) / 10, fit = m => !m.out && !m.hurt, bench = S => S.roster.filter(m => !S.five.includes(m.i) && fit(m)).sort(byO);
/* THE FIVE AS A FIVE. Four jobs want four different men, two men who know each other are worth something, and there is only one ball */
const ROLE = [['D', 'Stopper'], ['P', 'Leader'], ['S', 'Shooter'], ['I', 'Big man']], ROLE_AT = 79, MISS = .75, LINK = .3, LINKS = 5, HOG = 19;
function covered(men) { const c = ROLE.map(([k]) => men.map((m, i) => i).filter(i => men[i][k] >= ROLE_AT).sort((a, b) => men[b][k] - men[a][k])); let best = null, bn = -1; const go = (r, used, got) => { if (r === 4) { const n = got.filter(x => x != null).length; if (n > bn) { bn = n; best = got.slice(); } return; } if (bn === 4) return; for (const i of c[r]) if (!used.includes(i)) go(r + 1, [...used, i], [...got, i]); go(r + 1, used, [...got, null]); }; go(0, [], []); return best; }
const mates = {}, FAM = {}; for (const [n, l] of RAW.fam || []) for (const a of l) for (const b of l) if (a !== b) FAM['r' + a + 'r' + b] = n;
function link(S, a, b) { const f = FAM[a.i + b.i]; if (f) return f; if ((a.with || 0) > 1 && (b.with || 0) > 1) return 'with you ' + Math.min(a.with, b.with) + ' seasons'; const k = a.i + b.i + S.year; if (!(k in mates)) { const A = world(S.seed).get(a.i), B = world(S.seed).get(b.i); let n = 0, t = ''; if (A && B) for (const y in A.r) if (+y < S.year && B.r[y] && B.r[y].t === A.r[y].t) { n++; t = A.r[y].t; } mates[k] = n > 1 ? `${n} years in ${CITY[t].city}` : ''; } return mates[k]; }
function chem(S, men) { men = men || five(S); const jobs = covered(men), links = []; for (let i = 0; i < men.length; i++) for (let j = i + 1; j < men.length; j++) { const why = link(S, men[i], men[j]); if (why) links.push({ a: men[i], b: men[j], why }); } const hog = Math.max(0, men.filter(m => m.pts >= HOG).length - 3), v = (4 - jobs.filter(x => x != null).length) * -MISS + Math.min(LINKS, links.length) * LINK - hog * .8 + 1; return { jobs, links, hog, v }; }
const effO = (S, m, k) => m.o + lift(S, m) - (k == null ? 0 : spotOff(m, k) * 4) - tired(m);
const benchQ = S => { const b = bench(S).slice(0, 3).map(m => effO(S, m)); while (b.length < 3) b.push(60); return b.reduce((a, c) => a + c, 0) / 3; };
const myQ = S => { const f = five(S); return weigh(f.map((m, k) => effO(S, m, k)), bench(S).slice(0, 3).map(m => effO(S, m))) + chem(S, f).v; };
/* what a five does well, against the skills of the men around it: its shape, not its level */
const shape = men => { const v = {}; for (const k of SK) v[k] = men.reduce((a, m) => a + m[k], 0) / men.length; const mean = SK.reduce((a, k) => a + v[k], 0) / 4; for (const k of SK) v[k] = v[k] - mean; return v; };
/* what a club does best, off its real five. And what beats it: guard the shooters, shoot over the stoppers, run on the big men, pound the runners */
const BEATS = { S: 'D', D: 'S', I: 'P', P: 'I' }, UPSIDE = 2.6, DOWNSIDE = 1.5; let idc = {};
function knownFor(S, t) { const l = clubMen(S, t).sort(byO).slice(0, 5), key = S.year + t + l.map(m => m.i).join(); if (!idc[key]) { const v = shape(l), b = idc['b' + S.seed + S.year] || (idc['b' + S.seed + S.year] = (() => { const all = Object.keys(DATA.clubs).map(c => shape(DATA.men.filter(m => m.t === c).slice(0, 5))), o = {}; for (const k of SK) o[k] = all.reduce((a, q) => a + q[k], 0) / all.length; return o; })()); idc[key] = SK.slice().sort((a, c) => v[c] - b[c] - v[a] + b[a])[0]; } return idc[key]; }
const versus = (fo, t) => fo === BEATS[t] ? UPSIDE : fo === t ? -DOWNSIDE : 0;
/* HOW A PLAN GRADES. Part is the pairing itself, which you find by trying it. Part is your five, which you can see. Part is your head coach, who has a style.
   So a new five or a new coach writes a new book */
const SUIT = { G: v => (v.D + v.I) / 2, R: v => v.P, M: v => (v.P + v.S) / 2, O: () => 0 };
function suits(S, fo, st, men) { men = men || five(S); const v = shape(men), o = men.map(m => m.o).sort((a, b) => b - a), gap = o[0] - o.slice(1).reduce((a, b) => a + b, 0) / 4, one = q => clamp(q / 4.5, -1, 1); return { f: one(v[fo]), s: st === 'O' ? clamp(gap / 7 - 1, -1, 1) : one(SUIT[st](v)) }; }
const homeStyle = (S, st) => S.staff.head.st === st ? .3 + .25 * S.staff.head.lv : 0;
function gradeOf(S, key) { const q = suits(S, key[0], key[1]); return clamp(Math.round(.35 + S.fit[key] * .6 + q.f * .55 + q.s * .5 + homeStyle(S, key[1])), 0, 3); }
/* you know a grade once the pairing has been tried, by anyone you ever ran, or when a coach or a scout tells you */
const knows = (S, key) => !!S.book[key];
/* what this stretch asks, and who is in it. The road leans toward one kind of club, and a scout can tell you which */
function openStretch(S) {
  const r = rng(S.tag + ':stretch' + S.stretch), codes = Object.keys(DATA.clubs);
  const strong = codes.filter(t => !S.big.includes(t) && clubMen(S, t).length).sort((a, b) => clubMen(S, b)[0].o - clubMen(S, a)[0].o).slice(0, 9);
  /* the first big night of a year is the club that put you out in the spring. The last is always somebody you met: the club that beat you, or the one that owes you */
  const met = S.big.slice().sort((a, b) => (S.rival[a].won - S.rival[b].won) || S.big.indexOf(b) - S.big.indexOf(a)), back = S.stretch === 3 ? met[0] : S.stretch === 0 && S.foe && DATA.clubs[S.foe] ? S.foe : null, big = back || r.pick(strong); if (!S.big.includes(big)) S.big.push(big);
  const oth = codes.filter(t => t !== big), id = Object.fromEntries(codes.map(t => [t, knownFor(S, t)])), theme = r.pick(SK), pool = [...r.shuf(oth), ...r.shuf(oth)].map((t, i) => [t, (id[t] === theme ? 0 : .55) + r() + (i >= oth.length ? .35 : 0)]).sort((a, b) => a[1] - b[1]).map(x => x[0]), opp = r.shuf(pool.slice(0, GAMES[S.stretch] - 1)), mix = {}; for (const k of SK) mix[k] = opp.filter(t => id[t] === k).length;
  const lean = r.shuf([1.3, 1.08, .92, .75]);
  const base = [59, 67, 76, 82][S.stretch] * (1 + NEED_UP * Math.min(9, S.n - 1));
  const old = back && S.rival[back] ? S.rival[back] : null; S.now = { big, id: id[big], mix, opp, old, foe: S.stretch === 0 && back ? 1 : 0, need: lean.map((x, k) => Math.round(base * x * [1.12, 1.1, .85, .8][k] * (old && !old.won && k === 2 ? .8 : 1))) }; S.roster.forEach(m => m.tr1 = 0); S.slots = slotsOf(S);
  if (S.scout) { const un = Object.keys(S.fit).filter(k => !(k in S.book)); const best = un.sort((a, b) => gradeOf(S, b) - gradeOf(S, a)); if (best.length) { S.book[best[0]] = { tip: 1, n: 0 }; S.tip = best[0]; } }
  if (S.n > 1 || S.stretch) openPhone(S);
}

/* PRACTICE, ten steps to the second, fifteen seconds of it. step() hands back what happened, tap() and choose() are the player's hands in it. */
const CHOICES = {
  film: { q: 'Extra film?', c: '-9 energy', g: 'Defense', m: 1 },
  laps: { q: 'One more run?', c: '-9 energy', g: 'Offense', m: 0 },
  dinner: { q: 'Team dinner?', c: '-$15K', g: 'Chemistry', m: 2 },
  trick: { q: 'Trick shots?', c: 'may tweak', g: 'Flair', m: 3 },
  rest: { q: 'Take five?', c: 'no pops', g: '+12 energy', m: -1 }
};
function practice(S, fo, st) {
  const key = fo + st, r = rng(S.tag + ':prac' + S.stretch + key + S.five.join()), g = gradeOf(S, key);
  const stale = S.last === key ? STALE : 1, mult = MULT[g] * GYM[S.gym] * stale, men = five(S);
  const w = METERS.map((_, k) => Math.pow(FW[fo][k] * SW[st][k], .62));   // softened, so one plan never leaves a meter empty
  const P = { t: 0, len: 150, drill: 'G', m: [0, 0, 0, 0], hot: null, choice: null, pops: 0, hots: 0, taps: 0, rest: 0, out: {}, done: false, key, g, stale };
  const cd = men.map(() => 3 + r() * 6), q = [];
  const hotAt = [24 + Math.floor(r() * 18), 82 + Math.floor(r() * 30)]; if (r() < .35) hotAt.splice(r() < .5 ? 0 : 1, 1);
  const tired = men.reduce((a, m) => a + (100 - m.en), 0) / 500, snagAt = r() < .45 + tired ? 56 + Math.floor(r() * 70) : -1;
  const list = r.shuf(Object.keys(CHOICES)), chAt = [44, 100];
  const val = (m, k, me) => { const sk = me === 0 ? (m.S + m.I) / 2 : me === 1 ? m.D : me === 2 ? m.P : m.f; return (1 + clamp((.55 * m[fo] + .45 * sk - 50) / 15, 0, 3.2)) * mult * (.75 + m.en / 400) * (1 - spotOff(m, k) * .15); };
  const pop = (k, ev, me) => { const m = men[k]; if (me == null) me = r.w(w.map((x, i) => x * DRILLS[P.drill].w[i])); const v = val(m, k, me), n = Math.max(1, Math.floor(v + r())); P.m[me] += n; P.pops += n; m.pop += n; ev.push({ e: 'pop', k, me, n }); };
  P.per = men.map((m, k) => METERS.reduce((a, _, me) => a + val(m, k, me) * w[me], 0) / w.reduce((a, b) => a + b, 0));
  P.step = () => {
    const ev = q.splice(0); if (P.done) return ev; const t = ++P.t;
    if (P.rest > 0) P.rest--;
    men.forEach((m, k) => {
      if (P.out[k] > 0) { if (!--P.out[k]) ev.push({ e: 'back', k }); return; }
      if (P.rest) return;
      if (P.hot && P.hot.k === k) { if (t % 3 === 0) pop(k, ev); return; }
      if (--cd[k] <= 0) { cd[k] = 6.4 + r() * 5.4; pop(k, ev); }
    });
    if (P.hot && --P.hot.left <= 0) { ev.push({ e: 'cool', k: P.hot.k }); P.hot = null; }
    if (hotAt.includes(t)) { const c = men.map((m, k) => P.out[k] > 0 ? 0 : (m.f - 40) * m.en); P.hot = { k: r.w(c), left: 34, taps: 8 }; P.hots++; ev.push({ e: 'hot', k: P.hot.k }); }
    if (t === snagAt) {
      const kind = r.w([1 + tired * 2, 1, 1]);
      if (kind === 0) { const l = men.map((m, k) => k).filter(k => !(P.hot && P.hot.k === k)); const k = r.pick(l); P.out[k] = 36; men[k].en = Math.max(20, men[k].en - 14); ev.push({ e: 'snag', kind: 'tweak', k, say: men[k].n + ' tweaks an ankle. He sits.' }); }
      else { const me = kind === 1 ? 0 : 2, n = Math.min(P.m[me], 7 + Math.floor(r() * 4)); P.m[me] -= n; const k = Math.floor(r() * 5); ev.push({ e: 'snag', kind: kind === 1 ? 'slump' : 'spat', k, me, n, say: kind === 1 ? 'Shots stop falling. Offense drops.' : 'Two men bark at each other. Chemistry drops.' }); }
    }
    if (chAt.includes(t)) { P.choice = { id: list[chAt.indexOf(t)], left: 42 }; ev.push({ e: 'choice', id: P.choice.id }); }
    if (P.choice && --P.choice.left <= 0) { ev.push({ e: 'gone', id: P.choice.id }); P.choice = null; }
    if (t >= P.len) { P.done = true; P.hot = P.choice = null; ev.push({ e: 'end' }); }
    return ev;
  };
  P.set = d => { if (DRILLS[d] && !P.done) P.drill = d; };
  P.tap = k => { if (!P.hot || P.hot.k !== k || P.hot.taps <= 0) return false; P.hot.taps--; P.taps++; pop(k, q); return true; };
  P.choose = () => {
    if (!P.choice) return null; const id = P.choice.id, c = CHOICES[id]; P.choice = null;
    if (id === 'film' || id === 'laps') men.forEach(m => m.en = Math.max(10, m.en - 9));
    if (id === 'dinner') S.cash = Math.max(0, S.cash - 15);
    if (id === 'rest') { men.forEach(m => m.en = Math.min(100, m.en + 12)); P.rest = 14; }
    else for (let k = 0; k < 5; k++) if (!(P.out[k] > 0)) pop(k, q, c.m);
    if (id === 'trick' && r() < .25) { const k = Math.floor(r() * 5); P.out[k] = 32; men[k].en = Math.max(20, men[k].en - 12); q.push({ e: 'snag', kind: 'tweak', k, say: men[k].n + ' lands badly. He sits.' }); }
    return id;
  };
  return P;
}

/* what the four meters are worth on a game night, in points */
const EDGE = 7.5; function edge(S, m) { const f = (k, up, dn) => clamp((m[k] - S.now.need[k]) / S.now.need[k] * EDGE, dn, up); return { O: f(0, 4.5, -3.5), D: f(1, 4.5, -3.5), C: f(2, 3.5, -3), F: f(3, 3.5, -3) }; }
const net = (S, t) => (myQ(S) - clubQ(S, t)) * .9;
const line = (r, m) => { const mid = 107 + r.n() * 7, lo = Math.round(mid - Math.abs(m) / 2), hi = lo + Math.abs(m); return m > 0 ? [hi, lo] : [lo, hi]; };

function nights(S, P) {
  const r = rng(S.tag + ':games' + S.stretch + P.key + P.pops), E = edge(S, P.m), out = [];
  S.now.opp.forEach((t, k) => {
    const home = k % 2 === 0; let m = net(S, t) + E.O + E.D + versus(P.key[0], knownFor(S, t)) + (home ? 3 + E.F * .3 : -3) + r.n() * 11;
    if (Math.abs(m) < 5) m += E.C * .8;                      // chemistry is what wins the close ones
    m = Math.round(m) || (r() * 9 + E.C > 4.5 ? 2 : -2); out.push({ t, home, s: line(r, m), w: m > 0 });
  });
  /* the few worth a word: an upset, a rout, a last second, a big night for one man, a run */
  let run = 0, best = -1; const q0 = myQ(S), men = five(S); out.forEach((g, k) => {
    run = g.w ? run + 1 : 0; const d = Math.abs(g.s[0] - g.s[1]), c = DATA.clubs[g.t].city, dq = clubQ(S, g.t) - q0;
    if (g.w && dq > 5.5 && best < 0) { g.kind = 'upset'; g.say = `Upset! You beat ${c}.`; best = k; } else if (d >= 21) { g.kind = g.w ? 'rout' : 'bad'; g.say = g.w ? `A rout. ${c} went home early.` : `${c} ran you off the floor.`; } else if (d === 1) { g.kind = g.w ? 'close' : 'bad'; g.say = g.w ? `By one point, against ${c}!` : `One point short against ${c}.`; } else if (run === 5) { g.kind = 'run'; g.say = 'Five in a row.'; }
    else if (r() < .16) { const m = r.pick(men), pts = Math.round(m.pts + 9 + r() * 12); if (pts >= Math.max(26, m.pts * 1.5)) { g.kind = 'star'; g.who = m.i; g.say = `${nm(m)} drops ${pts} on ${c}.`; } } });
  return { E, list: out };
}

/* THE BIG NIGHT: the last two minutes, ten possessions, theirs first and yours last. The score coming in is held within
   three, and a side that falls behind shoots better and one that leads shoots worse, so there is something to watch. Those are the two thumbs on the scale. */
function bigNight(S, P, before) {
  const t = S.now.big, r = rng(S.tag + ':big' + S.stretch + P.key + P.pops), E = before.E, n = clamp(net(S, t) + versus(P.key[0], S.now.id), -7, 5);
  const d = Math.round(clamp((n + E.O + E.D + 3) * .5 + r.n() * 3, -3, 3)), s = line(r, d || 0), mine = five(S), theirs = clubMen(S, t).sort(byO).slice(0, 5); if (theirs.length < 5) theirs.push(...DATA.men.filter(m => !S.gone[m.i] && m.t !== t && m.o < 68).slice(0, 5 - theirs.length));   // short of men: they borrow
  if (!d) s[1] = s[0];
  lastSay = ''; const B = { t, s, start: s.slice(), n: 0, theirs, mine, beats: [] };
  const wMine = mine.map(m => Math.max(1, m.o - 60) * (.6 + m.f / 100)), wTh = theirs.map(m => Math.max(1, m.o - 55));
  B.odds = m => clamp(.5 + (n * .5 + Math.min(4, E.O)) / 45 + (m.o - 76) / 90, .22, .8);
  /* what the last ball needs, or null when the game is settled */
  B.need = () => { const d = B.s[1] - B.s[0]; return d >= 0 && d <= 3 ? d : null; };
  const pull = us => { const d = us ? B.s[1] - B.s[0] : B.s[0] - B.s[1], late = B.n > 5 ? 1.35 : 1; return (d >= 5 ? .36 : d >= 3 ? .2 : d >= 2 ? .06 : d <= -5 ? -.36 : d <= -3 ? -.24 : d <= -2 ? -.1 : 0) * late; }, mad = S.now.old && S.now.old.won ? .04 : 0;
  B.chance = (m, three, last) => clamp(B.odds(m) + (last ? E.C / 60 - .06 : pull(true)) - (three ? .2 - (m.S - 60) / 300 : 0), .12, .85);
  /* WHO TAKES THE LAST BALL. Your best man is always one answer. The second is the play you ran in practice, for the man it suits. The third is a kid,
     who may not make it, and who grows if he does. A two may only tie it, and extra time leans on chemistry */
  B.extra = () => .5 + E.C / 18;
  B.options = last => {
    const need = last ? B.need() : 0, all3 = need === 3, fo = P.key[0], st = P.key[1], o = [], add = (id, m, three, p, why) => { if (m && !o.some(q => q.m === m)) o.push({ id, m, three, p: clamp(p, .08, .88), why }); }, by = k => mine.slice().sort((a, b) => b[k] - a[k]), top = mine.slice().sort((a, b) => b.o - a.o), g = P.g - 1, ready = clamp((P.m[0] - S.now.need[0]) / S.now.need[0], -.3, .5) * .1 + g * .025;
    add('star', top[0], all3, B.chance(top[0], all3, last) + (st === 'O' ? .03 : last ? -.1 : 0), st === 'O' ? 'You ran Iso all month' : last ? 'They know it is coming' : 'Your best man');
    const play = { S: ['S', true, 'The shot you drilled'], I: ['I', false, 'Pound it, like in practice'], P: ['P', false, 'Push it before they set'], D: ['S', true, 'They will double your star'] }[fo], m = by(play[0]).find(q => q !== top[0]), w = all3 || play[1] && need !== 0 || play[1] && !last;
    add('play', m, w, B.chance(m, w, last) + ready + (st === 'M' ? .05 : 0) + (w && !all3 && !last ? .02 : 0) + clamp((m[play[0]] - 78) / 220, -.05, .08), play[2]);
    const kid = mine.filter(q => q.y <= 3).sort((a, b) => b.o - a.o)[0]; if (last && kid) add('kid', kid, all3, B.chance(kid, all3, last), 'He grows if he makes it'); return o;
  };
  B.next = (pick, wide, plan) => {
    const k = B.n++, us = k % 2 === 1, last = k === 9; let m, x;
    if (us) {
      m = pick || mine[r.w(wMine)]; const kind = r.w([2 + m.I / 40, 2 + m.S / 40, P.key[0] === 'P' ? 3 : 1]);
      const three = pick ? !!wide : last ? B.need() === 3 : r() < .07, made = r() < (plan ? plan.p : B.chance(m, three, last)), n = made ? three ? 3 : 2 : 0; B.s[0] += n; if (plan && plan.id === 'kid' && made) { m.tr = (m.tr || 0) + 1; m.proud = 1; }
      x = { us, m, made, n, kind: three ? 'three' : ['drive', 'jumper', 'break'][kind], how: made ? 'made' : r() < .3 ? 'stolen' : 'miss' };
    } else {
      m = theirs[r.w(wTh)]; const p = clamp(.5 - (n * .5 + Math.min(4, E.D)) / 45 + (m.o - 84) / 90 + pull(false) + mad, .12, .85), made = r() < p; B.s[1] += made ? 2 : 0;
      const kind = r.w([3, 3, 1]), dm = mine.slice().sort((a, b) => b.D - a.D)[r.w([5, 3, 2, 1, 1])];
      x = { us, m, made, n: made ? 2 : 0, kind: ['drive', 'jumper', 'break'][kind], how: made ? 'made' : ['stolen', 'blocked', 'miss'][r.w([1, 1.2, 1.3])], by: dm };
    }
    x.s = B.s.slice(); x.last = last; x.say = say(x, r); B.beats.push(x);
    if (last && B.s[0] === B.s[1]) { const up = r() < B.extra(); const a = 5 + Math.floor(r() * 5), b = a + 1 + Math.floor(r() * 5); B.s[0] += up ? b : a; B.s[1] += up ? a : b; B.ot = true; }
    return x;
  };
  return B;
}
const nm = m => m.n.replace(/^(\S+) (?=\S+ Jr\.?$)/, '').replace(/^\S+ /, '');
let lastSay = '';
function say(x, r) {
  const a = nm(x.m), b = x.by && nm(x.by), one = l => { const f = l.filter(q => q !== lastSay); lastSay = r.pick(f.length ? f : l); return lastSay.replace('A_', a).replace('B_', b); };
  if (x.how === 'made') return one(x.kind === 'three' ? ['A_ from way out. Good!'] : x.kind === 'drive' ? ['A_ gets to the rim. Two.', 'A_ finishes through traffic.', 'A_ muscles it in.', 'A_ dunks on the whole row.', 'A_ rolls it home.'] : x.kind === 'break' ? ['A_ runs out. Easy two.', 'A_ beats them down the floor.', 'A_ takes it coast to coast.'] : ['A_ from 15 feet. Good.', 'A_ pulls up. Money.', 'A_ off the glass.', 'A_ turns and hits it.']);
  if (x.how === 'blocked') return one(['B_ sends A_ back!', 'B_ blocks A_!']);
  if (x.how === 'stolen') return one(x.us ? ['A_ loses the ball.', 'A_ throws it away.', 'A_ gets stripped.'] : ['B_ picks A_ clean!', 'B_ jumps the pass!']);
  return one(['A_ misses. Short.', 'A_ rims it out.', 'A_ forces one. No good.', 'A_ hits the back iron.', 'A_ rushes it.']);
}

/* THE VERDICT: Dot reads results, Gus wants a show, Mina watches the group */
const WRITERS = [{ n: 'Dot Marlow', p: 'The Ledger', w: 'Wants wins' }, { n: 'Gus Pell', p: 'Radio 88', w: 'Wants a show' }, { n: 'Mina Hart', p: 'The Weekly', w: 'Wants a team' }];
function verdict(S, P, N, B) {
  const r = rng(S.tag + ':verdict' + S.stretch + P.pops), w = N.list.filter(g => g.w).length, won = B.s[0] > B.s[1], W = w + (won ? 1 : 0), G = N.list.length + 1, pct = W / G, E = N.E, opp = DATA.clubs[B.t];
  const want = [.26, .32, .38, .42][S.stretch], prev = S.hist.length ? S.hist[S.hist.length - 1].pct : null, sc = x => Math.round(clamp(x, 1, 10));
  const top = P.men || five(S), hero = B.beats.filter(x => x.us && x.made).map(x => x.m)[0] || top.slice().sort(byO)[0];
  const dot = sc(5.4 + (pct - want) * 15 + (won ? .8 : -.4)), gus = sc(5.2 + E.F * .75 + P.hots * .5 + (won ? 1 : 0) + r.n() * .4), mina = sc(5 + E.C * .75 + (P.g - 1.2) * .9 + (prev == null ? 0 : (pct - prev) * 5));
  const q = (s, hi, ok, lo) => r.pick(s >= 8 ? hi : s >= 5 ? ok : lo), low = E.D < E.O ? 'defense' : 'offense';
  const quotes = [
    q(dot, [W + ' wins. I checked it twice.', 'A new club has no right to win ' + W + '.'], [W + ' and ' + (G - W) + '. About what I expected.', 'Not good yet. Not bad for a new club.'], [W + ' wins in ' + G + ' games. The ' + low + ' went missing.', 'I have seen better ' + low + ' at the YMCA.']),
    q(gus, [nm(hero) + ' had my booth shaking!', 'Folks, I spilled my coffee twice.'], ['I had fun in spots. Give me more.', nm(hero) + ' is worth the ticket. Just about.'], ['I read the ads to stay awake.', 'Flair? I saw better at the car wash.']),
    q(mina, ['They cover for each other now.', 'The plan and the men fit. You can see it.'], ['They are still learning names.', 'I like the group. I doubt the plan.'], ['Five men. Five different plays.', 'Nobody passes to anybody. Fix that.'])];
  const avg = (dot + gus + mina) / 3, home = Math.ceil(G / 2), T = TIX[S.tix], draw = Math.min(SEATS[S.arena], Math.round((S.fans * .9 + 2200 + E.F * 160) * (S.tix === 2 ? .93 : S.tix === 0 ? 1.08 : 1))), gate = Math.round(draw * home * GATE / 1000 * T.g * Math.pow(dear(S), GATE_UP) * (1 + .05 * Math.min(4, S.streak)) + 20), pay = wages(S);
  const fans = Math.round(Math.max(-S.fans * .2, ((avg - 4.6) * 330 + W * 45 + E.F * 60 + T.f) * clamp(1.25 - S.fans / 40000, .15, 1)));
  const lead = (us) => { const pt = {}; B.beats.filter(x => x.us === us && x.made).forEach(x => pt[x.m.n] = (pt[x.m.n] || 0) + x.n); const k = Object.keys(pt).sort((a, b) => pt[b] - pt[a])[0]; return k || (us ? hero.n : B.theirs[0].n); };
  return { W, L: G - W, hero: lead(won), big: B.s.slice(), pct, won, scores: [dot, gus, mina], quotes, avg, gate, wages: pay, draw, home, sold: draw === SEATS[S.arena], fans, seats: SEATS[S.arena] };
}
function closeStretch(S, P, V) {
  S.W += V.W; S.L += V.L; S.cash += V.gate - V.wages; V.topup = Math.max(0, FLOOR$ - S.cash); S.cash += V.topup; S.debt += V.topup; S.streak = V.won ? S.streak + 1 : 0; S.rival[S.now.big] = { won: V.won, by: V.hero, s: V.big }; five(S).forEach(m => m.st = (m.st || 0) + 1); S.fans = Math.max(1500, S.fans + V.fans); S.hist.push({ ...V, key: P.key, big0: S.now.big, g: P.g }); S.last = P.key; S.book[P.key] = { ...(S.book[P.key] || {}), n: ((S.book[P.key] || {}).n || 0) + 1 }; S.tip = null;
  const r = rng(S.tag + ':table' + S.stretch), G = V.W + V.L, codes = Object.keys(DATA.clubs), q = codes.map(t => clubQ(S, t)), mean = q.reduce((a, b) => a + b, 0) / q.length;
  codes.forEach((t, k) => { const w = Math.round(clamp(G * (.51 + (q[k] - mean) * .045) + r.n() * 1.7, 1, G - 1)); S.table[t].W += w; S.table[t].L += G - w; });
  /* legs. Starters tire and the bench rests, and a man on tired legs may get hurt */
  S.news = []; const tr = lvl(S, 'trainer'); S.roster.forEach(m => { if (m.out) return; const on = S.five.includes(m.i); if (m.hurt) { m.hurt--; m.en = Math.min(100, m.en + 34); if (!m.hurt) S.news.push(`${m.n} is healthy again.`); return; } m.en = clamp(m.en + (on ? -TOLL + tr * CARE : 30 + tr * CARE), 10, 100); if (on && r() < hurtRisk(S, m)) { m.hurt = r() < .3 ? 2 : 1; S.news.unshift(`${m.n} is hurt. He is out ${m.hurt === 1 ? 'one stretch' : 'two stretches'}.`); } });
  mend(S); S.offers = offers(S);
}
/* the chance a starter gets hurt over a stretch */
const hurtRisk = (S, m) => clamp(.012 + Math.max(0, 60 - m.en) / 190 + (m.y > 11 ? .03 : 0), 0, .3) * (1 - SAFE * lvl(S, 'trainer'));
/* nobody hurt, gone or away starts */
function mend(S) { S.five = S.five.map((id, k) => { const m = man(S, id); return m && fit(m) ? id : null; }); S.five.forEach((id, k) => { if (id) return; const b = S.roster.filter(m => fit(m) && !S.five.includes(m.i)).sort((a, c) => c.o - tired(c) - spotOff(c, k) * 6 - (a.o - tired(a) - spotOff(a, k) * 6))[0] || S.roster.find(m => !m.out && !S.five.includes(m.i)); S.five[k] = b.i; }); }
const standings = S => [...Object.keys(S.table).map(t => ({ t, city: DATA.clubs[t].city, name: DATA.clubs[t].name, ...S.table[t], q: clubQ(S, t) })), { me: 1, city: S.club.city, name: S.club.name, W: S.W, L: S.L, q: myQ(S) }].sort((a, b) => b.W - a.W || b.q - a.q);

/* THE OFFICE. Free agents are real men of this season. That their clubs let them go is made up. The good ones sign in the summer. In the season you get who is left */
function offers(S) {
  const r = rng(S.tag + ':fa' + S.stretch + (S.hist.length ? 'x' : '')), out = [], summer = !S.hist.length;
  for (const [lo, hi] of summer ? [[69, 73], [74, 78], [79, 83], [84, 88], ...(S.n > 1 ? [[89, 97]] : [])] : [[63, 67], [68, 72], [73, 77]]) { const left = {}, l = DATA.men.filter(m => !S.gone[m.i] && m.o >= lo && m.o <= hi && (m.t in left ? left[m.t] : left[m.t] = spare(S, m.t)) && !out.some(o => o.p === m.p)); if (!l.length) continue; const m = r.pick(l); out.push({ ...m, f: flair(m), en: 100, pop: 0, ask: [ask(S, m, 1), ask(S, m, 3)] }); }
  return out;
}
const MOST = 12, full = S => S.roster.length >= MOST;
const join = (S, m, pay, yrs) => { S.gone[m.i] = 1; delete S.at[m.i]; const { ask: _, t, ...q } = m; const n = shirt(S, { ...q, pay, yrs, f: flair(m), en: m.en || 100, pop: 0, st: 0, with: 1 }); S.roster.push(n); return n; };
const canSign = (S, m, yrs) => !full(S) && m.ask[yrs > 1 ? 1 : 0] <= room(S);
function sign(S, m, yrs) {
  if (!canSign(S, m, yrs)) return null; const n = join(S, m, m.ask[yrs > 1 ? 1 : 0], yrs > 1 ? 3 : 1); n.fresh = S.year; return slotIn(S, n);
}
function slotIn(S, n) { let k = SPOTS.indexOf(n.p), old = man(S, S.five[k]), j = S.five.indexOf(n.i); if (old && old.o < n.o && !n.hurt) { if (j >= 0) S.five[j] = old.i; S.five[k] = n.i; return { k, old }; } return { k: -1 }; }
/* let a man go. You still owe him two fifths of the deal, out of the bank, and his pay comes off the line */
const waive$ = m => r5(m.pay * m.yrs * .4);
function waive(S, id) { const m = man(S, id); if (!m || S.roster.length <= MIN || S.cash < waive$(m)) return false; S.cash -= waive$(m); drop(S, m); mend(S); return true; }
const drop = (S, m) => { S.roster.splice(S.roster.indexOf(m), 1); delete S.gone[m.i]; };

/* TRAINING. The gym has so many places a stretch, and that is what you run out of. A kid keeps it for good. A veteran gets a season out of it */
const slotsOf = S => 1 + S.gym + (lvl(S, 'teacher') > 1 ? 1 : 0), train$ = S => r5(40 * dear(S)), KID = 4, isKid = m => m.y <= KID, gain = m => isKid(m) ? { o: 2, s: 8 } : { o: 2, s: 6 }, TIRE = 10;
function train(S, id, sk) { const m = man(S, id), g = gain(m); if (S.cash < train$(S) || m.tr1 || S.slots < 1 || !fit(m)) return false; S.cash -= train$(S); S.slots--; m[sk] = Math.min(99, m[sk] + g.s); m.o = Math.min(97, m.o + g.o); m.en = Math.max(10, m.en - TIRE); m.tr = (m.tr || 0) + 1; m.tr1 = 1; return true; }
function upgrade(S, what) { const c = { gym: GYM$, arena: SEAT$ }[what][S[what]]; if (c == null || S.cash < c) return false; S.cash -= c; S[what]++; if (what === 'gym') S.slots++; return true; }
function nextStretch(S) { S.stretch++; openStretch(S); }

/* TRADES. Every club on the phone wants something you can read, and it prices your men by that. A club that is winning pays for men who win now, a club that is
   losing pays for kids and picks, a club that pays too much wants the money off its books, and some just need a center. The same man is worth more in one city than the next.
   They see what a man is and how long he has been in the league, and they guess at the rest. What really happens to him, you may know better */
const worth = x => 100 * Math.exp((x - 70) / 9), guess = m => m.o + (m.y < 3 ? 4 : m.y < 5 ? 2 : m.y < 9 ? 0 : m.y < 12 ? -2 : -4) + .35 * (comes(m) - m.o), WANT = { now: 'men who win now', kids: 'kids and picks', wages: 'wages off their books' };
const bargain = m => clamp((market(m.o) - m.pay) * .35 * Math.min(3, m.yrs), -160, 200), DEADLINE = 3, TRADES = 3, tradeOpen = S => S.stretch < DEADLINE && S.phase !== 'over' && (S.moves || 0) < TRADES;
function value(m, want) { const n = worth(m.o), f = worth(guess(m)), k = want === 'kids' ? (m.y <= 4 ? .1 * n + 1.05 * f : .22 * n + .6 * f) : want === 'now' ? .95 * n + .1 * f : .62 * n + .38 * f; return Math.max(8, (m.p === want ? 1.35 : 1) * k + bargain(m)) * (m.hurt ? .7 : 1); }
/* a club's own man carries the deal his club gave him */
const deal = (S, m) => { if (m.pay) return m; const r = rng(S.seed + ':deal' + m.i + S.year), kid = m.y <= 4 && m.y > 0; return { ...m, f: flair(m), en: 100, pop: 0, pay: r5(market(m.o) * dear(S) * (kid ? .65 : .85 + r() * .4)), yrs: kid ? Math.max(1, 4 - m.y) : 1 + Math.floor(r() * 3) }; };
const clubRank = S => Object.keys(DATA.clubs).map(t => [t, clubQ(S, t)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
function slotGuess(S, p) { const R = clubRank(S), n = R.length, k = p.t === 'me' ? R.filter(t => clubQ(S, t) > myQ(S)).length : R.indexOf(p.t); return clamp(p.y > S.year + 1 ? Math.round((n - k + n / 2) / 2) : n - k + (p.t === 'me' ? 1 : 0), 1, 24); }
const pickWorth = (S, p, want) => (430 * Math.exp(-(slotGuess(S, p) - 1) / 7) + 60) * (p.y > S.year + 1 ? .85 : 1) * (want === 'kids' ? 1.3 : want === 'now' ? .75 : 1);
const myPicks = S => S.picks.filter(p => p.h === 'me' && p.y > S.year), picksOf = (S, t) => [1, 2].map(k => ({ y: S.year + k, t })).filter(p => !S.picks.some(q => q.y === p.y && q.t === t));
const cost = (S, t, m, want) => (value(m, want) * .5 + value(m) * .5) * 1.08 * (S.cool[t] ? 1.25 : 1);
function wantOf(S, t, r, R) { const k = R.indexOf(t) / R.length, l = clubMen(S, t).sort(byO).slice(0, 7), thin = SPOTS.slice().sort((a, b) => (l.filter(m => m.p === a)[0] || { o: 50 }).o - (l.filter(m => m.p === b)[0] || { o: 50 }).o)[0], x = r(); return k < .34 ? x < .7 ? 'now' : thin : k > .62 ? x < .75 ? 'kids' : 'wages' : x < .45 ? thin : x < .75 ? 'wages' : x < .88 ? 'kids' : 'now'; }
/* four calls a stretch: who wants what, and the man they would talk about */
function openPhone(S) {
  const r = rng(S.tag + ':phone' + S.stretch), R = clubRank(S), out = []; if (S.stretch >= DEADLINE) { S.phone = []; return; }
  for (const t of r.shuf(R)) { if (out.length === 4) break; const want = wantOf(S, t, r, R), l = clubMen(S, t).sort(byO); if (l.length <= THIN || out.filter(p => p.want === want).length > 1) continue; const m = want === 'now' ? l.slice(3).filter(m => m.y <= 4).sort((a, b) => guess(b) - guess(a))[0] || l[4] : want === 'kids' ? l.slice(0, 4).filter(m => m.y >= 6)[0] || l[1] : want === 'wages' ? l[r() < .5 ? 0 : 1] : l.slice(1, 6).filter(m => m.p !== want)[0]; if (m && !out.some(p => p.m === m.i)) out.push({ t, want, m: m.i }); }
  S.phone = out;
}
const theirs = (S, id) => { const m = DATA.men.find(q => q.i === id); return m && !S.gone[id] && spare(S, m.t) ? deal(S, m) : null; };
/* over the line you may only take back about what you send */
const legal = (S, out, inn) => { const a = out.reduce((x, m) => x + m.pay, 0), b = inn.reduce((x, m) => x + m.pay, 0); return payroll(S) - a + b <= lineOf(S) || b <= a * 1.2 + 40; }, sized = (S, out, inn) => { const n = S.roster.length - out.length + inn.length; return n >= MIN && n <= MOST; };
/* what they would take for him. Two answers when there are two: one that hurts now, and one that hurts later */
function prices(S, call) {
  const him = theirs(S, call.m); if (!him) return []; const men = S.roster.filter(m => !m.out && m.fresh !== S.year), pk = myPicks(S), base = cost(S, call.t, him, call.want), found = {}, bits = [...men.map(m => ({ m, v: value(m, call.want), h: value(m) })), ...pk.map(p => ({ p, v: pickWorth(S, p, call.want), h: pickWorth(S, p) }))];
  const test = l => { const mm = l.filter(x => x.m).map(x => x.m); if (mm.length > 2 || !legal(S, mm, [him]) || !sized(S, mm, [him])) return; const need = base * (call.want === 'wages' && mm.reduce((a, m) => a + m.pay, 0) <= him.pay * .6 ? .76 : 1), v = l.reduce((a, x) => a + x.v, 0); if (v < need) return; const hurt = l.reduce((a, x) => a + x.h, 0), kind = mm.some(m => S.five.includes(m.i)) ? 'now' : 'later'; if (!found[kind] || hurt < found[kind].hurt) found[kind] = { kind, hurt, men: mm, picks: l.filter(x => x.p).map(x => x.p), him, t: call.t, want: call.want }; };
  for (let a = 0; a < bits.length; a++) { test([bits[a]]); for (let b = a + 1; b < bits.length; b++) { test([bits[a], bits[b]]); for (let c = b + 1; c < bits.length; c++) test([bits[a], bits[b], bits[c]]); } } return ['now', 'later'].map(k => found[k]).filter(Boolean);
}
/* put one of yours on the block. Up to three offers, each a different kind of answer: help now, a kid, or picks */
function shop(S, id) {
  const m = man(S, id), r = rng(S.tag + ':shop' + S.stretch + id), R = clubRank(S), best = {}; if (!m || !tradeOpen(S) || m.fresh === S.year) return [];   // a man signed this season stays for it
  for (const t of [...new Set([...S.phone.map(p => p.t), ...r.shuf(R)])].slice(0, 9)) { const call = S.phone.find(p => p.t === t), want = call ? call.want : wantOf(S, t, r, R), v = (value(m, want) * .5 + value(m) * .5) * .94 / (S.cool[t] ? 1.25 : 1), l = clubMen(S, t).map(q => deal(S, q)).filter(q => q.o >= 62 && legal(S, [m], [q])), can = l.filter(q => cost(S, t, q, want) / 1.08 <= v), put = (k, s, x) => { if (!best[k] || s > best[k].s) best[k] = { s, t, want, kind: k, him: null, picks: [], ...x }; };
    const a = can.filter(q => q.y > 4 && q.o > m.o - 6).sort((x, y) => y.o - x.o)[0]; if (a) put('help', a.o, { him: a }); const b = can.filter(q => q.y <= 4 && q.y > 0).sort((x, y) => guess(y) - guess(x))[0]; if (b) put('kid', guess(b), { him: b });
    const p = picksOf(S, t), q = p.map(x => [x, pickWorth(S, x, want)]).sort((x, y) => y[1] - x[1]); if (sized(S, [m], [])) { let s = 0, g = []; for (const [x, w] of q) if (s + w <= v * 1.05) { s += w; g.push(x); } if (g.length) put('pick', s, { picks: g }); } }
  return ['help', 'kid', 'pick'].map(k => best[k]).filter(Boolean);
}
/* shake on it. Your men go to that club and stay there. They are cool on you for a year */
function swap(S, t, out, picks, him, got) {
  if (!tradeOpen(S)) return null; for (const m of out) { S.roster.splice(S.roster.indexOf(m), 1); delete S.gone[m.i]; S.at[m.i] = t; const d = DATA.men.find(q => q.i === m.i); if (d) d.t = t; } for (const p of picks) S.picks.find(q => q.y === p.y && q.t === p.t && q.h === 'me').h = t; for (const p of got || []) S.picks.push({ ...p, h: 'me' });
  let n = null; if (him) { S.gone[him.i] = 1; n = shirt(S, { ...him, t: undefined, f: flair(him), en: him.en || 100, pop: 0, st: 0, with: 1 }); S.roster.push(n); } S.cool[t] = S.year; S.moves = (S.moves || 0) + 1; mend(S); if (n) slotIn(S, n); S.phone = S.phone.filter(p => p.t !== t); return n;
}

/* A PROMISE TO THE TOWN. One of three each year, and they pull different ways. Break it and some of the town stops coming */
function promises(S) { const y = S.years[S.years.length - 1], up = !y ? 24 : y.title ? 0 : clamp(Math.round((y.W * .55 + 41 * .45 + 5) / 2) * 2, 30, 56), won = !y ? 'win' : !y.made ? 'made' : y.title || y.won > 1 ? 'title' : 'round', d = dear(S); return [won === 'win' ? { k: 'win', n: up, t: `Win ${up} games`, $: 200 } : won === 'made' ? { k: 'made', t: 'Make the playoffs', $: r5(220 * d) } : won === 'round' ? { k: 'round', t: 'Win a playoff round', $: r5(300 * d) } : { k: 'title', t: 'Bring home a title', $: r5(650 * d) }, { k: 'kids', n: 6, t: 'Play the kids', pick: 1 }, { k: 'big', n: 3, t: 'Win three big nights', fans: 2200 }]; }
const kidStarts = S => S.roster.filter(m => m.y <= YOUNG).reduce((a, m) => a + (m.st || 0), 0);
function promiseAt(S) { const p = S.promise; if (!p) return null; const po = S.po, r = po ? po.rounds.filter(x => x.won).length : 0; return p.k === 'win' ? [S.W, p.n] : p.k === 'made' ? [po && po.made ? 1 : 0, 1] : p.k === 'round' ? [r, 1] : p.k === 'title' ? [po && po.champ.me ? 1 : 0, 1] : p.k === 'kids' ? [kidStarts(S), p.n] : [S.hist.filter(h => h.won).length, p.n]; }
function keepPromise(S) { const p = S.promise; if (!p || p.done) return; const [a, b] = promiseAt(S); p.done = 1; p.kept = a >= b; if (p.kept) { if (p.$) S.cash += p.$; if (p.fans) S.fans += p.fans; if (p.pick) S.extra = 1; } else { p.lost = Math.round(S.fans * BROKEN); S.fans -= p.lost; } }

/* THE END OF THE SEASON */
const cut = S => Object.keys(DATA.clubs).length >= 22 ? 16 : 8;
/* A series is played two games at a time, and you change something between them. S.post is all of it, so a series can be put down and picked up */
const START_REST = 22, ROUND_REST = 12;
function openPost(S) {
  const CUT = cut(S), T = standings(S), rank = T.findIndex(x => x.me) + 1; S.roster.forEach(m => { if (!m.out) { m.en = Math.min(100, m.en + START_REST); } }); mend(S);
  S.post = { cut: CUT, rank, made: rank <= CUT, T, field: T.slice(0, CUT).map((x, k) => ({ ...x, seed: k + 1 })), rounds: [], now: null, n: 0 }; ready(S); return S.post;
}
const gameMargin = (a, b, k, r) => (a.q - b.q) * .9 + (k % 2 ? -1.5 : 1.5) * (a.seed < b.seed ? 1 : -1) + r.n() * 11;
function ready(S) { const p = S.post; while (p.field.length > 1) { const L = p.field.length, need = L === p.cut && p.cut === 16 ? 3 : 4, i = p.field.findIndex(x => x.me); if (i >= 0) { const opp = p.field[L - 1 - i]; p.now = { left: L, need, opp, id: knownFor(S, opp.t), g: [], x: 0, y: 0, used: 0, plays: [] }; return; } settle(S, null); } p.champ = p.field[0]; }
/* every other series of this round, and mine if it is over */
function settle(S, me) { const p = S.post, r = rng(S.tag + ':post' + p.field.length + S.W), nx = [], L = p.field.length, need = L === p.cut && p.cut === 16 ? 3 : 4; for (let k = 0; k < L / 2; k++) { const a = p.field[k], b = p.field[L - 1 - k]; if (me && (a.me || b.me)) { nx.push(me.won ? a.me ? a : b : a.me ? b : a); continue; } let x = 0, y = 0; while (x < need && y < need) gameMargin(a, b, x + y, r) > 0 ? x++ : y++; nx.push(x > y ? a : b); } p.field = nx.sort((a, b) => a.seed - b.seed); p.now = null; }
/* the three things you can change. Going at them works best once: they adjust. Riding the starters costs legs you may want next round. Going deep is as good as your bench */
const RIDE = 3.4, RIDE_EN = 13, DEEP_EN = 9, GO = 2.8;
function tweaks(S) { const n = S.post.now, sh = shape(five(S)), k = BEATS[n.id], tb = clubMen(S, n.opp.t).sort(byO).slice(5, 8), t = tb.length ? tb.reduce((a, m) => a + m.o, 0) / tb.length : 60; return { go: { k, v: Math.round((GO + clamp(sh[k] / 3, -1.5, 1.5) + (S.scout > 1 ? .8 : 0)) * Math.pow(.45, n.used) * 10) / 10 }, ride: { v: RIDE }, deep: { v: Math.round(clamp((benchQ(S) - t) * .3, -2.5, 2.8) * 10) / 10 } }; }
/* play two, or as many as are left */
function playTwo(S, how) {
  const p = S.post, n = p.now, e = S.lastE || { O: 0, D: 0, C: 0 }, v = tweaks(S)[how].v, r = rng(S.tag + ':ser' + n.left + '.' + n.g.length + how), me = p.field.find(x => x.me), out = []; n.plays.push(how); n.used = how === 'go' ? n.used + 1 : Math.max(0, n.used - .5);
  for (let k = 0; k < 2 && n.x < n.need && n.y < n.need; k++) { me.q = myQ(S); const m = Math.round(gameMargin({ ...me }, n.opp, n.g.length, r) + v + (e.O + e.D) * .3 + (Math.abs(n.x - n.y) < 2 ? e.C * .3 : 0)) || (r() < .5 ? 1 : -1); m > 0 ? n.x++ : n.y++; const g = { s: line(r, m), w: m > 0, how }; n.g.push(g); out.push(g); const f = 1 - .15 * lvl(S, 'trainer'); five(S).forEach(q => q.en = clamp(q.en - (how === 'ride' ? RIDE_EN : how === 'deep' ? -DEEP_EN / 2 : 4) * f, 10, 100)); }
  if (n.x === n.need || n.y === n.need) { n.won = n.x > n.y; n.done = 1; } return out;
}
function endSeries(S) { const p = S.post, n = p.now; p.rounds.push(n); if (!n.won) S.foe = n.opp.t; else S.roster.forEach(m => m.en = Math.min(100, m.en + ROUND_REST + lvl(S, 'trainer') * 3)); settle(S, n); ready(S); return p.champ; }
function donePost(S) { const p = S.post, po = { rank: p.rank, made: p.made, cut: p.cut, gap: p.T[p.cut - 1].W - S.W, rounds: p.rounds, champ: p.champ, T: p.T }; if (!p.made || po.champ.me) S.foe = null; S.po = po; delete S.post; return po; }
/* the bench coach plays it for you: go at them first, ride when behind or late, go deep when it is worth it */
const autoTweak = S => { const t = tweaks(S), n = S.post.now, en = five(S).reduce((a, m) => a + m.en, 0) / 5, tax = (en < 45 ? 2.4 : 1.4), v = { go: t.go.v, ride: t.ride.v - (n.y > n.x && n.y >= n.need - 1 ? 0 : tax), deep: t.deep.v + (en < 60 ? .9 : .2) }; return Object.keys(v).sort((a, b) => v[b] - v[a])[0]; };
function playoffs(S, how) { openPost(S); while (!S.post.champ) { while (!S.post.now.done) playTwo(S, (how || autoTweak)(S)); endSeries(S); } return donePost(S); }
/* THE DRAFT. The worst record picks first, and a pick you traded for is where that club finished. Clubs mostly do what they really did, and now and then they do not. */
const GIFT = 6;   // where the extra pick for playing the kids comes
const rookiePay = (S, k) => r5((270 * Math.exp(-(k - 1) / 8) + 65) * dear(S)), ROOKIE_YRS = 4;
function draft(S, T) {
  const r = rng(S.tag + ':draft'), order = T.slice().reverse(), y = S.year + 1, own = t => { const p = S.picks.find(q => q.y === y && q.t === t); return p ? p.h : t; }, slots = order.map(x => ({ t: x.me ? 'me' : x.t, h: own(x.me ? 'me' : x.t) })); if (S.extra) slots.splice(Math.min(GIFT - 1, slots.length), 0, { t: 'me', h: 'me', gift: 1 });
  const D = { y, slots: slots.slice(0, DATA.rookies.length), left: DATA.rookies.slice(), picks: [], k: 0, mine: 0 }; D.mine = D.slots.filter(s => s.h === 'me').length;
  /* on to your next pick, or to the end. Hands back who went on the way */
  D.next = () => { const out = []; while (D.k < D.slots.length && D.slots[D.k].h !== 'me') { const s = D.slots[D.k++], j = r() < .72 ? 0 : r() < .7 ? 1 : 2, m = D.left.splice(Math.min(j, D.left.length - 1), 1)[0]; S.at[m.i] = s.h; const q = { t: s.h, m, k: D.k }; out.push(q); D.picks.push(q); } D.at = D.k < D.slots.length ? D.k + 1 : 0; return out; };
  D.board = () => D.left.slice(0, 6).map(m => ({ ...m, f: flair(m), en: 100, pop: 0, pay: rookiePay(S, D.at), yrs: ROOKIE_YRS }));
  D.take = m => { const slot = D.slots[D.k++], n = pick(S, m); D.left.splice(D.left.findIndex(q => q.i === m.i), 1); D.picks.push({ t: 'me', m: n, k: D.k, from: slot.t }); return n; }; return D;
}
/* how far you bend a real career this year: your training, the minutes you gave him, and a teacher if you have one. A kid keeps it. A veteran mostly does not */
const bend = (m, S) => isKid(m) ? (m.tr || 0) * .75 + ((m.st || 0) >= 3 ? 1.7 : m.st === 2 ? .7 : m.st ? 0 : -1) + (S ? lvl(S, 'teacher') * .8 : 0) : (m.tr || 0) * .35 + ((m.st || 0) >= 3 ? .4 : 0);
/* what next year holds for each of yours. Real life first, then the bend, and most of last year's bend stays with him */
function ahead(S) { const W = world(S.seed); W.grow(S.year + 2); return S.roster.map(m => { const base = W.get(m.i), y = S.year + 1, row = W.row(base, y), later = !row && Array.from({ length: 4 }, (_, k) => W.row(base, y + 1 + k)).some(Boolean), bd = (S.rookies || []).includes(m.i) ? 0 : clamp(Math.round((m.bd || 0) * .75 + bend(m, S)), -2, 7); return { m, row, later, bd, o: row ? clamp(row.o + bd, 56, 97) : 0 }; }); }
/* WHOSE DEAL IS UP. He asks by what he will be next year. A man who started for you takes a little less, and a man who grew up here takes a lot less. Keep him, one year or three, or let him walk */
const HOMER = .72, loyal = m => m.home ? HOMER : (m.st || 0) >= 3 ? .93 : 1;
function dealsUp(S) { const next = { ...S, n: S.n + 1 }; return ahead(S).filter(a => a.m.yrs <= 1 && a.row && !(S.rookies || []).includes(a.m.i)).map(a => { const q = { ...a.m, o: a.o, y: a.m.y + 1, c: a.m.c.slice(1) }, k = loyal(a.m); return { ...a, ask: [ask(next, q, 1, k), ask(next, q, 3, k)] }; }).sort((a, b) => b.o - a.o); }
const nextLine = S => lineOf({ ...S, n: S.n + 1 }), nextPay = S => { const up = dealsUp(S), A = ahead(S); return A.reduce((t, a) => { const u = up.find(q => q.m === a.m), k = (S.keep || {})[a.m.i]; return t + (u ? k ? u.ask[k > 1 ? 1 : 0] : 0 : a.row && (a.m.yrs > 1 || (S.rookies || []).includes(a.m.i)) ? a.m.pay : 0); }, 0); };
const bestFive = S => { const out = [], left = S.roster.filter(fit).map(m => m); while (left.length < 5) left.push(S.roster.find(m => !m.out && !left.includes(m))); for (const k of [4, 0, 2, 1, 3]) { const m = left.sort((a, b) => b.o - tired(b) - spotOff(b, k) * 9 - (a.o - tired(a) - spotOff(a, k) * 9))[0]; out[k] = m.i; left.splice(left.indexOf(m), 1); } return out; };
/* he is yours: off everyone else's list, and in one of your shirts */
function pick(S, m) { S.gone[m.i] = 1; delete S.at[m.i]; const n = shirt(S, { ...m, with: 0, home: 1 }); S.roster.push(n); S.rookie = n; (S.rookies = S.rookies || []).push(n.i); return n; }
/* THE SUMMER: a year goes by. Deals run down, the men you did not keep walk, and if you are short of men some come to camp */
function nextSeason(S) {
  const A = ahead(S), up = dealsUp(S), keep = S.keep || {}, rk = S.rookies || []; S.year++; S.n++; S.tag = S.seed + ':' + S.year; load(S); const stay = [];
  for (const { m, row, later, bd, o } of A) { const u = up.find(q => q.m === m), k = keep[m.i], yrs = rk.includes(m.i) ? m.yrs : m.yrs - 1; if (!row && !(later && yrs > 0) || u && !k) { if (row) delete S.gone[m.i]; delete S.at[m.i]; continue; } const d = u ? { pay: u.ask[k > 1 ? 1 : 0], yrs: k > 1 ? 3 : 1 } : { pay: m.pay, yrs }, z = { en: 100, pop: 0, st: 0, tr: 0, tr1: 0, hurt: 0, proud: 0, with: (m.with || 0) + 1, ...d }; if (!row) { stay.push({ ...m, ...z, out: 1, bd: 0 }); continue; } const f = DATA.men.find(q => q.i === m.i) || m, n = { ...m, ...row, t: undefined, o, c: f.c, y: f.y, bd, out: 0, ...z }; for (const s of SK) n[s] = clamp(row[s] + bd * 2, 40, 99); n.f = flair(n); stay.push(n); }
  S.roster = stay; S.tickets = Math.round((60 + Math.min(20000, S.fans) * .012) * dear(S)); const owed = Math.min(S.debt, S.tickets); S.debt -= owed; S.paidBack = owed; S.cash = Math.max(S.cash + S.tickets - owed, FLOOR$);
  S.roster.sort(byO); while (S.roster.length > MOST) { const m = S.roster.pop(); delete S.gone[m.i]; }
  S.camp = []; const r = rng(S.tag + ':camp'), ok = () => S.roster.filter(m => !m.out); for (const p of SPOTS) while (ok().filter(m => m.p === p).length < 1 || p === 'C' && ok().length < 8) { const l = DATA.men.filter(m => !S.gone[m.i] && m.o <= 70 && m.o >= 60 && (ok().some(q => q.p === p) || m.p === p)), m = r.pick(l.length ? l : DATA.men.filter(q => !S.gone[q.i] && q.o < 78)); if (S.roster.length >= MOST) { const w = S.roster.slice().reverse().find(q => ok().filter(z => z.p === q.p).length > 1); drop(S, w); } S.gone[m.i] = 1; S.camp.push(m.n); S.roster.push(shirt(S, { ...m, f: flair(m), en: 100, pop: 0, with: 1, pay: r5(50 * dear(S)), yrs: 1 })); }
  /* three years on the job and somebody on your staff gets better */
  S.grew = []; for (const k in S.staff) { const w = S.staff[k]; if (w && ++w.with % GROW === 0 && w.lv < (k === 'scouts' ? 2 : 3)) { w.lv++; S.grew.push(w.n); if (k === 'scouts') S.scout = w.lv; } }
  for (const t in S.cool) if (S.cool[t] < S.year - 1) delete S.cool[t]; S.picks = S.picks.filter(p => p.y > S.year); if (!S.picks.some(p => p.t === 'me' && p.y === S.year + 2)) S.picks.push({ y: S.year + 2, t: 'me', h: 'me' });
  Object.assign(S, { five: bestFive(S), W: 0, L: 0, stretch: 0, hist: [], big: [], last: null, rookie: null, rookies: [], keep: {}, extra: 0, promise: null, news: [], moves: 0, hired: 0, po: null, table: {}, tip: null, lastE: null }); for (const t in DATA.clubs) S.table[t] = { W: 0, L: 0 }; for (const t in S.rival) if (!DATA.clubs[t]) delete S.rival[t]; S.phase = 'plan'; openStretch(S); S.offers = offers(S);
}
/* the season goes in the record. After ten of them the Decade Score is struck, and nothing later can move it */
function closeSeason(S) { keepPromise(S); const po = S.po, sc = seasonScore(S, po), title = !!po.champ.me; if (title) S.titles++; if (po.made) S.banners++; S.years.push({ y: S.year, W: S.W, L: S.L, all: sc.all, rank: po.rank, made: po.made, title, won: po.rounds.filter(x => x.won).length }); if (S.years.length === YEARS) { const t = S.years.filter(y => y.title).length; S.decade = { score: S.years.reduce((a, y) => a + y.all, 0) + t * TITLE, titles: t, W: S.years.reduce((a, y) => a + y.W, 0), L: S.years.reduce((a, y) => a + y.L, 0), made: S.years.filter(y => y.made).length, from: S.years[0].y, to: S.year, fans: S.fans, best: S.years.slice().sort((a, b) => b.all - a.all)[0] }; } return sc; }
const TITLE = 500;
const seasonScore = (S, po) => { const w = S.W * 10, v = Math.round(S.hist.reduce((a, h) => a + h.avg, 0) / S.hist.length * 20), f = Math.round(Math.min(40000, S.fans) / 100), p = po.rounds.length * 60 + po.rounds.filter(x => x.won).length * 60; return { w, v, f, p, all: w + v + f + p }; };

root.SIM = { STALE, MIN, YOUNG, GROW, CARE, SAFE, SEES, BROKEN, MOST, SAVE, lift, KEEP, START, XSPOT, KIND, topSkill, openExpansion, three, takeOne, xdeal, autoOf, autoDraft, pick, wages, dear, load, era, ERAS, FIRST, LAST, cut, ahead, dealsUp, loyal, HOMER, nextLine, nextPay, nextSeason, closeSeason, bestFive, TITLE, world, CITY, DRILLS, FLOOR$, YEARS, bend, DATA, FOCUS, STYLE, METERS, SPOTS, GRADE, MULT, GAMES, WHEN, CLUBS, CHOICES, WRITERS, GYM, GYM$, SEATS, SEAT$, TIX, rng, clamp, spotOff, shirt, newRun, man, five, bench, benchQ, clubMen, clubQ, myQ, practice, edge, nights, bigNight, verdict, closeStretch, standings, sign, canSign, full, waive, waive$, train, train$, gain, isKid, KID, TIRE, upgrade, nextStretch, openPost, tweaks, playTwo, endSeries, donePost, autoTweak, playoffs, RIDE_EN, DEEP_EN, draft, GIFT, rookiePay, seasonScore, nm, byO,
  lineOf, payroll, room, tax, TAX, market, ask, HEADS, JOBS, STAFF$, staffPay, upkeep, UPKEEP, lvl, hirable, hire, fire, fit, hurtRisk, chem, ROLE, ROLE_AT, LINKS, knownFor, BEATS, versus, UPSIDE, DOWNSIDE, shape, suits, homeStyle, gradeOf, knows, WANT, tradeOpen, DEADLINE, TRADES, value, guess, comes, myPicks, pickWorth, slotGuess, theirs, prices, shop, swap, promises, promiseAt, kidStarts, keepPromise, mend, quality };
})(typeof window !== 'undefined' ? window : globalThis);
