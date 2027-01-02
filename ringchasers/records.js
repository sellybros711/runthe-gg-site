/* RING CHASERS: WHAT THE CLUB HAS DONE. The record book, the trophy room, the numbers that hang in the arena, the break in the middle of the season, and the one line at home that says what is in reach.
   The first half is rules and runs in node too. The second half is pages. What is kept is S.hall, so it is saved with the run. A run from before this starts one with what it can still count (its seasons).
   HOW IT HOOKS IN. Nothing in sim.js calls this file. It stands in front of seven of its doors (verdict, closeStretch, openPost, courtDone, nextStretch, closeSeason, nextSeason), lets them do their work, and writes down what happened.
   A RECORD is a row in REC and nothing else: its name, how to say it, and whether low is good (all: over all the years, so a man who passes himself is no news. lg: the whole league. quiet: never news). It falls when a mark from an EARLIER season is passed, once a season, and the paper says so.
   Every number here was counted from games that were played. Nothing is made up, and what cannot be counted is not in the book */
(function (root) {
const X = root.SIM, rng = X.rng, GP = X.GAMES.reduce((a, b) => a + b, 0), last = n => n.replace(/^\S+ (?=\S)/, ''), plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, num = n => Math.round(n).toLocaleString('en-US'), ord = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const REC = {
  wins: { n: 'Most wins in a season', say: v => plural(v, 'win') }, start: { n: 'Best start', say: v => `${plural(v, 'win')} in the first ${X.GAMES[0]} games` }, run: { n: 'Longest winning streak', say: v => `${v} in a row` },
  home: { n: 'Most wins at home', say: v => plural(v, 'win') }, road: { n: 'Most wins on the road', say: v => plural(v, 'win') }, off: { n: 'Most points scored', say: v => `${v} a game` }, def: { n: 'Best defense', low: 1, say: v => `${v} given up a game` },
  rout: { n: 'Biggest win', say: v => `By ${v} points` }, back: { n: 'Biggest comeback you watched', say: v => `${plural(v, 'point')} behind, and won` }, wpts: { n: 'Most points on a night you watched', man: 1, say: v => `${v} points` }, night: { n: 'Most points in any game', man: 1, say: v => `${v} points` },
  pts: { n: 'Most points in a season', man: 1, say: v => `${num(v)} points` }, reb: { n: 'Most rebounds in a season', man: 1, say: v => `${num(v)} rebounds` }, fans: { n: 'Most fans', quiet: 1, say: v => `${num(v)} fans` },
  cpts: { n: 'Most points for the club', all: 1, man: 1, say: v => `${num(v)} points` }, cyrs: { n: 'Most seasons with the club', all: 1, man: 1, say: v => plural(v, 'season') }, caw: { n: 'Most awards with the club', all: 1, man: 1, say: v => plural(v, 'award') }, quick: { n: 'Youngest award winner', all: 1, low: 1, man: 1, say: v => `In his ${ord(v)} season` },
  lwins: { n: 'Most wins by any club', lg: 1, say: v => plural(v, 'win') }, ltit: { n: 'Most titles', lg: 1, all: 1, say: v => plural(v, 'title') }, lmvp: { n: 'Most Valuable Player, most often', lg: 1, all: 1, man: 1, say: v => plural(v, 'time') }, lvote: { n: 'Biggest vote for an award', lg: 1, man: 1, say: v => `${v} votes` }, lpts: { n: 'Best scorer', lg: 1, man: 1, say: v => `${v} points a game` }, lovr: { n: 'Highest rated man', lg: 1, all: 1, man: 1, say: v => `OVR ${v}` }
};
/* THE BAR for a number in the rafters, out of what he did HERE and nothing else: BAR points. Most Valuable Player is WALL.mvp, the Finals MVP WALL.fmvp, a title WALL.t (the first MANY of them: nobody is up there for whom he sat beside),
   a star game WALL.pk, any other award WALL.aw, every FOUR seasons 1, and the club's all-time points list WALL.top for the first and 1 for the next two. A title, an MVP and a Finals MVP are 10 by themselves (the owner's words).
   He also played HERE seasons or more for us (the owner: "he should have played like 6+ seasons on your team"), and he has stopped, wherever he was by then. tally says what each thing brought, and worthOf is its sum */
const BAR = 10, HERE = 6, MANY = 3, FOUR = 4, WALL = { mvp: 6, fmvp: 3, t: 1, pk: 1, aw: 1, top: 3 }, count = (h, k) => h.aw.filter(q => q[1] === k).length;
const placeOf = (H, h) => 1 + Object.values(H.men).filter(q => q !== h && q.pts > h.pts).length;
const tally = (H, h) => { const mvp = count(h, 'mvp'), fmvp = count(h, 'fmvp'), p = h.pts > 0 ? placeOf(H, h) : 99; return { mvp: mvp * WALL.mvp, fmvp: fmvp * WALL.fmvp, t: Math.min(MANY, h.t) * WALL.t, pk: h.pk * WALL.pk, aw: (h.aw.length - mvp - fmvp) * WALL.aw, s: Math.floor(h.s / FOUR), top: p === 1 ? WALL.top : p < 4 ? 1 : 0 }; };
const worthOf = (H, h) => Object.values(tally(H, h)).reduce((a, b) => a + b, 0), clears = (H, h) => h.s >= HERE && worthOf(H, h) >= BAR;
/* THE BREAK: what a rest is worth in energy, what the star game costs a man who plays it, and what the town makes of it */
const REST = 4, TOLL = 6, PICKS = 24, STARFANS = 120;

/* the book of a run, and a run from before there was one */
function hall(S) {
  if (S.hall) return S.hall; const H = S.hall = { men: {}, rec: {}, ret: [], ask: [], aw: [], trophies: [], run: 0, fell: [], said: {}, was: {}, last: null, champs: {}, brk: null, now: null };
  for (const m of S.roster) if ((m.with || 0) > 1) man(H, m).s = Math.max(0, m.with - 1); S.years.forEach((y, k) => { const a = H.rec.wins; if (!a || y.W > a.v) H.rec.wins = { v: y.W, who: '', y: y.y, n: k + 1 }; if (y.title) H.champs.me = (H.champs.me || 0) + 1; }); return H;
}
const man = (H, m) => H.men[m.i] || (H.men[m.i] = { n: m.n, p: m.p, no: m.no, s: 0, g: 0, pts: 0, reb: 0, aw: [], t: 0, pk: 0, o: m.o, y0: 0, y1: 0, left: 0 });
/* A NUMBER FOR EVERY MAN OF A CLUB, and never two with one (the owner's rule). He asks for his real one (real), or the game's own when nobody knows it. Of two who come in with the same one, the better man has it, then the one who was
   there longer, then the older. The other counts up from it to the first that is free, after 99 from 0. A number that hangs in the building is not free, but who wears it on the night it goes up keeps it while he is here.
   It is settled when he joins, yours and every other club, and it is his for as long as he is there, also when the man who had it goes. At his next club it starts again from his real one. S.nums: { club: { man: number } }, 00 is '00' */
const real = (m, y) => { const l = typeof root.look === 'function' && String(m.i)[0] === 'r' ? root.look(m.i, y) : null; return l && l.num != null ? l.num00 ? '00' : String(l.num) : String(m.no); };
let flat = { of: null, v: null };
/* the numbers nobody new may have: what hangs */
const up_ = S => { const o = {}, H = S.hall; if (H) for (const q of H.ret) (o[q.no] = o[q.no] || []).push(q.i); return o; };
/* why he wears another number than his own: it hangs here. '' when that is not why */
const hangs = (S, m) => { const no = real(m, S.year), q = S.hall && S.roster.includes(m) && S.hall.ret.find(q => String(q.no) === no && q.i !== m.i); return q && numOf(S, m.i) !== no ? no : ''; };
function settle(S) {
  const old = S.nums || {}, out = {}, club = {}; for (const m of X.DATA.men) if (m.t && !S.gone[m.i]) (club[m.t] = club[m.t] || []).push(m); club.me = S.roster;
  for (const t in club) { const was = old[t] || {}, now = out[t] = {}, hung = t === 'me' ? up_(S) : {}, used = new Map(), free = (no, i) => !used.has(no) && (!hung[no] || hung[no].includes(i)), give = (m, no) => { used.set(no, m.i); now[m.i] = no === '00' ? no : +no; }, come = [];
    for (const m of club[t]) if (was[m.i] != null) give(m, String(was[m.i])); else come.push(m); come.sort((a, b) => b.o - a.o || (b.with || 0) - (a.with || 0) || (b.age || 0) - (a.age || 0) || (a.i < b.i ? -1 : 1));
    for (const m of come.filter(m => { const no = real(m, S.year); return free(no, m.i) ? (give(m, no), false) : true; })) { let v = +real(m, S.year); do v = (v + 1) % 100; while (!free(String(v), m.i)); give(m, String(v)); } }
  S.nums = out; return out;
}
/* what he wears now, or null for a man on no club. Somebody nobody has looked at yet makes the clubs settle first */
function numOf(S, i) { if (!S || !S.gone || !S.roster) return null; const look = () => { if (flat.of !== S.nums) flat = { of: S.nums, v: Object.assign({}, ...Object.values(S.nums || {})), no: new Set() }; return flat.v[i]; }; let v = look(); /* no: on no club when he was looked at. One of ours is asked every time, since he may have been picked a moment ago */ if (v == null && (S.roster.some(m => m.i === i) || !flat.no.has(i))) { if (S.roster.some(m => m.i === i) || X.DATA.men.some(m => m.i === i && m.t && !S.gone[i])) { settle(S); v = look(); } else flat.no.add(i); } return v == null ? null : String(v); }
const wore = (S, m) => numOf(S, m.i) || real(m, S.year);
/* a mark. The first one ever is only written down. One that passes a mark from an earlier season is news, once a season */
function mark(S, k, v, who, i) {
  const H = hall(S), R = H.rec[k], low = REC[k].low; if (v == null || !(v > 0) || R && (low ? v >= R.v : v <= R.v)) return; const same = R && REC[k].all && R.i && R.i === i, old = R && R.n < S.n && !same ? { v: R.v, who: R.who, y: R.y } : R && R.was || null; H.rec[k] = { v, who: who || '', i: i || '', y: S.year, n: S.n, was: old };
  if (old && !same && !REC[k].quiet && H.said[k] !== S.n) { H.said[k] = S.n; H.fell.push(k); if (!REC[k].lg && root.FILM) root.FILM.earn(S, 'record'); }
}
/* the season so far, out of the stretches in the book */
function season(S) { const o = { box: {}, g: 0, pf: 0, pa: 0, hw: 0, rw: 0 }; for (const h of S.hist) { if (h.ev) { o.g += h.ev.g; for (const k of ['pf', 'pa', 'hw', 'rw']) o[k] += h.ev[k]; } const b = h.at && h.at.box || {}; for (const i in b) { const a = o.box[i] || (o.box[i] = [0, 0, 0, 0, 0, 0, 0]); for (const k of [0, 1, 2, 4, 5, 6]) a[k] += b[i][k] || 0; a[3] = Math.max(a[3], b[i][3]); } } return o; }
/* one night you watched, in the book: the most by one man, and how far back you came. d: the furthest behind you were, from where you sat down */
const behind = B => Math.max(0, B.start[1] - B.start[0], ...B.beats.map(b => b.s ? b.s[1] - b.s[0] : 0));
function sat(S, B) { const t = B.G.T[0].P.slice().sort((a, b) => b.pts - a.pts)[0]; mark(S, 'wpts', t.pts, t.m.n, t.m.i); mark(S, 'night', t.pts, t.m.n, t.m.i); if (B.s[0] > B.s[1]) mark(S, 'back', behind(B)); }

/* ---------- THE DOORS ---------- */
const door = (k, f) => { const real = X[k]; X[k] = (...a) => f(real, ...a); };
/* a verdict carries the facts of its stretch, and they go in the book when the stretch is closed */
door('verdict', (real, S, P, N, B) => {
  const V = real(S, P, N, B), all = [...N.list.map(g => ({ w: g.w, home: g.home, s: g.s })), { w: B.s[0] > B.s[1], home: true, s: B.s }], ev = V.ev = { g: all.length, pf: 0, pa: 0, hw: 0, rw: 0, top: 0, seq: all.map(g => g.w ? 'W' : 'L').join('') }, box = V.at.box = Object.fromEntries(Object.entries(N.at.box || {}).map(([i, b]) => [i, b.slice()]));
  for (const g of all) { ev.pf += g.s[0]; ev.pa += g.s[1]; if (g.w) { ev[g.home ? 'hw' : 'rw']++; ev.top = Math.max(ev.top, g.s[0] - g.s[1]); } } for (const p of B.G.T[0].P) { const b = box[p.m.i] || (box[p.m.i] = [0, 0, 0, 0, 0, 0, 0]); X.tally(b, p); } V.sat = B; return V;
});
door('closeStretch', (real, S, P, V) => {
  const B = V.sat; delete V.sat; hall(S).fell = []; real(S, P, V); const H = hall(S), ev = V.ev; if (!ev) return; if (S.hist.length === 1) { H.run = 0; mark(S, 'start', S.W); }
  for (const c of ev.seq) { H.run = c === 'W' ? H.run + 1 : 0; mark(S, 'run', H.run); } const T = season(S); mark(S, 'wins', S.W); mark(S, 'home', T.hw); mark(S, 'road', T.rw); mark(S, 'rout', ev.top); mark(S, 'fans', S.fans); if (B) sat(S, B);
  for (const i in T.box) { const m = X.man(S, i), b = T.box[i]; if (!m) continue; const h = man(H, m); mark(S, 'pts', b[1], m.n, i); mark(S, 'reb', b[2], m.n, i); mark(S, 'night', b[3], m.n, i); mark(S, 'cpts', h.pts + b[1], m.n, i); }
});
door('courtDone', (real, S, B) => { const g = real(S, B); sat(S, B); return g; });
door('openPost', (real, S) => { hall(S).fell = []; return real(S); });
/* THE BREAK, after the second stretch. The stars are the best PICKS men in the league, and the ones who are yours lose legs over it. Everybody else rests */
const race = m => m.o + .12 * m.pts;
function stars(S) { const mine = S.roster.filter(m => !m.out && !m.hurt && (m.st || 0) > 0), them = X.DATA.men.filter(m => !S.gone[m.i] && !m.hurt); return [...mine, ...them].sort((a, b) => race(b) - race(a) || (a.i < b.i ? -1 : 1)).slice(0, PICKS); }
/* how many times a man has been an All-Star, this season's pick with it. A season played in this world counts as it went here. Every other one is his real
   record: the seasons the file has (a: 'star'), and the ones it lacks (RAW.as: before 1974, and years he was picked and could not play). 1998 had no game */
function starsOf(S, i) { const w = X.world(S.seed).get(i), H = hall(S), G = H.asg || {}, ys = new Set(); if (w) for (const y in w.r) if (/star/.test(w.r[y].a || '')) ys.add(+y); if (/^r\d+$/.test(i)) for (const y of root.RAW.as[i.slice(1)] || []) ys.add(y); ys.delete(1998); let n = 0; for (const y of ys) if (y <= S.year && !G[y]) n++; for (const y in G) if (G[y].includes(i)) n++; return n; }
door('nextStretch', (real, S) => { real(S); if (S.stretch !== 2) return; const H = hall(S), A = stars(S), L = A.filter(m => S.roster.includes(m)); (H.asg = H.asg || {})[S.year] = A.map(m => m.i); H.brk = { n: S.n, men: L.map(m => m.i), fans: L.length * STARFANS, rest: REST, toll: TOLL, seen: 0 }; for (const m of S.roster) if (!m.out) m.en = X.clamp(m.en + (L.includes(m) ? -TOLL : REST), 10, 100); for (const m of L) man(H, m).pk++; S.fans += H.brk.fans; });
/* a rookie has his number with the pick. Draft night keeps its save before it */
door('pick', (real, S, ...a) => { const n = real(S, ...a); settle(S); return n; });
/* the season is over: what each man did goes with him for good */
door('closeSeason', (real, S) => {
  const had = !!S.decade, sc = real(S), H = hall(S), T = season(S), champ = S.po.champ; if (S.phase !== 'over' && !S.hist.length) return sc;
  if (T.g) { mark(S, 'off', Math.round(T.pf / T.g)); mark(S, 'def', Math.round(T.pa / T.g)); }
  for (const m of S.roster) { const b = T.box[m.i], h = man(H, m); h.o = Math.max(h.o, m.o); h.no = wore(S, m); if (champ.me) h.t++; /* whoever has a ring coming, also if he sat the year out */ if (!b) continue; if (!h.y0) h.y0 = S.year; h.y1 = S.year; h.s++; h.g += b[0]; h.pts += b[1]; h.reb += b[2]; mark(S, 'cpts', h.pts, m.n, m.i); mark(S, 'cyrs', h.s, m.n, m.i); }
  const k = champ.me ? 'me' : champ.t; H.champs[k] = (H.champs[k] || 0) + 1; mark(S, 'ltit', H.champs[k], champ.city, k); const w = [{ W: S.W, c: S.club.city }, ...Object.keys(S.table).map(t => ({ W: S.table[t].W, c: X.DATA.clubs[t].city }))].sort((a, b) => b.W - a.W)[0]; mark(S, 'lwins', w.W, w.c);
  const all = [...S.roster.filter(m => T.box[m.i] && T.box[m.i][0] >= GP * .6).map(m => ({ n: m.n, i: m.i, o: m.o, v: Math.round(T.box[m.i][1] / T.box[m.i][0]) })), ...X.DATA.men.filter(m => !S.gone[m.i] && !CAREER.sat(S, m)).map(m => ({ n: m.n, i: m.i, o: m.o, v: Math.round(m.pts) }))], best = f => all.reduce((a, b) => f(b) > f(a) ? b : a); { const a = best(q => q.v), b = best(q => q.o); mark(S, 'lpts', a.v, a.n, a.i); mark(S, 'lovr', b.o, b.n, b.i); }
  if (champ.me) (H.won_ = H.won_ || []).push({ y: S.year, men: S.roster.map(m => ({ i: m.i, n: m.n, no: String(wore(S, m)), p: m.p })), got: [] }); /* who was on it: they all have a ring coming (scenes.js) */ if (root.AWARDS) { root.AWARDS.finalsMvp(S); root.AWARDS.give(S); } if (!had && S.decade) S.decade.hall = { aw: H.trophies.length, ret: H.ret.length, men: H.trophies.filter(q => q.i).length, top: H.rec.wins && H.rec.wins.v }; return sc;
});
/* a year goes by. What everybody was rated is kept for one season, so next spring knows who got better */
door('turn', (real, S) => {
  const H = hall(S), was = {}, keep = S.keep || {}, up = X.dealsUp(S).filter(u => keep[u.m.i]).map(u => u.m.i); for (const m of X.DATA.men) if (!S.gone[m.i]) was[m.i] = m.o; for (const m of S.roster) was[m.i] = m.o; H.last = { me: S.W }; for (const t in S.table) H.last[t] = S.table[t].W; const out = real(S), here = new Set(S.roster.map(m => m.i));
  H.was = {}; for (const m of X.DATA.men) if (was[m.i] != null && (here.has(m.i) || m.o - was[m.i] > 2)) H.was[m.i] = was[m.i]; for (const m of S.roster) if (up.includes(m.i)) m.prize = 0; H.brk = null; H.now = null; H.show = null; H.fell = []; H.said = {}; H.run = 0;
  for (const i in H.men) { const h = H.men[i]; if (here.has(i)) { h.left = 0; continue; } if (h.left) continue; h.left = S.year; if (h.s < 2 && !h.aw.length) delete H.men[i]; } return out;
});
/* WHO IS NEXT: everybody who has stopped and clears the bar, the best first, asked of the book each time, so a run from before this finds its men too. There is no limit to how many go up, but never two on one night: the next one waits for the next big night at home.
   S.hall.up is the night you said yes to: { i, n: the season, st: the stretch, done }. Until it is done he is the one, so a phone that dies in the middle of it begins the same night again */
const gone_ = (S, i) => !(S.lg || {})[i] && !S.roster.some(m => m.i === i) && !X.DATA.men.some(m => m.i === i);
const ready = S => { const H = hall(S); return Object.keys(H.men).filter(i => clears(H, H.men[i]) && gone_(S, i) && !H.ret.some(q => q.i === i) && !(H.no || []).includes(i)).sort((a, b) => worthOf(H, H.men[b]) - worthOf(H, H.men[a]) || (a < b ? -1 : 1)); };
function due(S) { const H = hall(S), U = H.up; if (U && !U.done && H.men[U.i]) return U.i; return U && U.done && U.n === S.n && U.st === S.stretch ? null : ready(S)[0] || null; }
/* where a man stands, yours or one who left and still plays: nothing while he is far from it (NEAR points, and something won or the years of an old man). road: everybody on his way, for the trophy room */
const NEAR = 4, OLD = 33, stand = (S, m) => { const H = S.hall, h = H && H.men[m.i]; if (!h || gone_(S, m.i)) return null; const v = worthOf(H, h); return v >= NEAR && (h.aw.length || h.pk || m.age >= OLD || (S.last || {})[m.i] === S.year) ? { v, of: BAR, s: h.s, need: HERE, t: tally(H, h), left: !S.roster.some(q => q.i === m.i) } : null; };
const road = S => Object.keys(hall(S).men).map(i => ({ m: S.roster.find(m => m.i === i) || X.DATA.men.find(m => m.i === i) || { i, n: S.hall.men[i].n, p: S.hall.men[i].p }, h: S.hall.men[i] })).map(q => ({ ...q, q: stand(S, q.m) })).filter(q => q.q).sort((a, b) => b.q.v - a.q.v || b.q.s - a.q.s || (a.m.i < b.m.i ? -1 : 1));
/* one of yours who has passed the bar and has not been told. S.hall.seen: who has */
const fresh = S => { const H = hall(S), l = S.roster.filter(m => !m.out && H.men[m.i] && clears(H, H.men[m.i]) && !(H.seen || []).includes(m.i)); return l.length ? l.sort((a, b) => worthOf(H, H.men[b.i]) - worthOf(H, H.men[a.i]) || (a.i < b.i ? -1 : 1))[0].i : null; };
const agree = (S, i) => { hall(S).up = { i, n: S.n, st: S.stretch }; };
/* a number goes up, and nobody wears it again */
function retire(S, i) { const H = hall(S), h = H.men[i]; H.up = { i, n: S.n, st: S.stretch, done: 1 }; if (H.ret.some(q => q.i === i)) return null; const q = { i, n: h.n, no: String(h.no), y: S.year, y0: h.y0, y1: h.y1, s: h.s, t: h.t, aw: h.aw.length, pts: h.pts }; H.ret.push(q); settle(S); return q; }
const refuse = (S, i) => { const H = hall(S); H.no = [...(H.no || []), i]; };

/* WHAT IS IN REACH, one line, the nearest of them. Said from the book and the season as it stands */
function near(S0) {
  /* before a big night the last games are shown but not in the book yet: count them (UI.now), and leave out what only the book can tell */
  const S = root.UI && UI.now ? UI.now(S0) : S0, live = S !== S0, seq = live ? S.day.N.list.slice(0, S.day.seen).map(g => g.w ? 1 : 0) : [], H = S.hall && { ...S.hall, run: seq.reduce((a, w) => w ? a + 1 : 0, S.hall.run) }; if (!H || !(S.phase === 'plan' || S.phase === 'big')) return ''; const R = H.rec, old = k => R[k] && R[k].n < S.n ? R[k] : null, L = [], left = GP - S.W - S.L, add = (d, t) => L.push([d, t]);
  { const r = old('wins'), d = r && r.v + 1 - S.W; if (r && S.stretch > 1 && d > 0 && d <= left * .7) add(d / left, `${plural(d, 'more win')} for the best season this club has had.`); } { const r = old('start'); if (r && !S.stretch && S.promise && S.W <= r.v && S.W + X.GAMES[0] - (live ? seq.length : 0) > r.v) add(.75, `Best start so far: ${r.v} wins in the first ${X.GAMES[0]}.`); }
  { const r = old('run'), d = r && r.v + 1 - H.run; if (r && H.run > 3 && d > 0 && d < 5) add(d / 9, `${H.run} wins in a row. ${d} more is a club record.`); } if (S.stretch > 1 && !live) { const T = season(S), r = old('pts'), n = GP - T.g; for (const i in T.box) { const m = X.man(S, i), b = T.box[i], d = r && r.v + 1 - b[1]; if (m && r && d > 0 && b[0] && d < b[1] / b[0] * n) add(.3 + .5 * d / (b[1] / b[0] * n), `${last(m.n)} needs ${num(d)} more points for the club record.`); }
    if (root.AWARDS) { const q = root.AWARDS.chase(S); if (q) add(.45, q); } }
  if (!L.length) return ''; return L.sort((a, b) => a[0] - b[0])[0][1];
}
root.RECORDS = { REC, GP, BAR, HERE, WALL, REST, TOLL, PICKS, hall, man, mark, season, stars, starsOf, race, worthOf, clears, tally, count, MANY, FOUR, stand, road, ready, fresh, due, agree, retire, refuse, settle, numOf, hangs, near, wore, behind, ord, plural, last, num };
})(typeof window !== 'undefined' ? window : globalThis);

/* ---------- THE PAGES ---------- */
(function () {
if (typeof document === 'undefined') return;
const X = SIM, U = UI, K = PARTS, R = RECORDS, FL = window.FLOW, { $, show, on, deep, pic, bust, kit, fill, flow, name, num } = U, { REC, hall, plural, last, ord } = R, { rgb, hex, mix } = PPL, two = y => `${y}-${String((y + 1) % 100).padStart(2, '0')}`, AN = k => AWARDS.NAME[k], E = REVEALS.E, /* who the club was that year (MAKER.then): an old shirt keeps its old colors */ shirtOf = (S, q) => KITS.of(MAKER.then(S, q.y1 || S.year), q.y1 || S.year).home;
/* HIS NUMBER IS THE CLUB'S TO GIVE (settle, above), on every page and on every floor. The one place a look is asked for is PPL.lookOf. A page about an old year shows what a man of another club wore then */
const look = PPL.lookOf, made = new Map(); PPL.lookOf = (m, y) => { const l = look(m, y), S = U.S, no = S && (y == null || y >= S.year || S.roster.some(q => q.i === m.i)) ? R.numOf(S, m.i) : null; if (no == null || no === PPL.wears(m.no, l)) return l; const id = [m.i, y, no].join(); if (made.has(id)) return made.get(id); if (made.size > 3000) made.clear(); const o = { ...(l || {}), num: +no, num00: no === '00' }; made.set(id, o); return o; };
/* what it takes, one line each, with what he has of it (t: tally). On his page it is behind a tap, and so it is in the trophy room */
const takes = t => `<div class="rows rnl">${[['mvp', 'MVP award', `${R.WALL.mvp} each`], ['fmvp', 'Finals MVP', `${R.WALL.fmvp} each`], ['t', 'Title', `${R.WALL.t} each, ${R.MANY} at most`], ['pk', 'All-Star season', `${R.WALL.pk} each`], ['aw', 'Any other award', `${R.WALL.aw} each`], ['s', 'Seasons', `1 for every ${R.FOUR}`], ['top', 'Club points list', `${R.WALL.top} for first, 1 for the next two`]].map(([k, n, w]) => `<div><span>${n}<small>${w}</small></span>${t ? `<b class="r">${t[k] || '-'}</b>` : ''}</div>`).join('')}</div>`;
const way = q => { const a = (v, of, w) => v < of ? `${v} of ${of} ${w}` : `${v} ${w}`; return `${a(q.v, q.of, 'points')} · ${a(q.s, q.need, 'seasons')}${q.v >= q.of && q.s >= q.need ? ' · Enough' : ''}`; };
R.standing = (S, m) => { const q = R.stand(S, m); return q ? `<details class="rn1"><summary><span>Number retired when he retires<small>${way(q)}</small></span></summary>${takes(q.t)}<p class="mut">He needs both. Only what he does for this club counts.</p></details>` : ''; };
/* a record that fell, as the paper has it */
R.news = (S, k) => { const q = hall(S).rec[k], r = REC[k], w = q.was; return `<div class="fell1">${K.ic('star', 1.4)}<p><b>${r.lg ? 'League record' : 'Club record'}. ${r.n}: ${low(r.say(q.v))}${q.who ? `, ${E(q.who)}` : ''}.</b>${w ? ` It was ${low(r.say(w.v))}${w.who && w.who !== q.who ? `, ${E(w.who)}` : ''}, in ${two(w.y)}.` : ''}</p></div>`; };
const low = s => /^(OVR)/.test(s) ? s : s[0].toLowerCase() + s.slice(1), ORDER = ['wins', 'run', 'start', 'wpts', 'pts', 'back', 'night', 'cpts', 'home', 'road', 'rout', 'reb', 'caw', 'lwins', 'ltit', 'lmvp'], byWeight = l => l.slice().sort((a, b) => (ORDER.indexOf(a) + 99) % 99 - (ORDER.indexOf(b) + 99) % 99);
/* in the papers after a stretch: the one that matters most, and how many more there were */
R.paper = () => { const S = U.S, l = byWeight(hall(S).fell), q = $('#quo'); if (!l.length || !q) return; q.insertAdjacentHTML('afterend', R.news(S, l[0]).replace('</p>', l.length > 1 ? ` ${plural(l.length - 1, 'more record')} fell too.</p>` : '</p>')); FXS.fx('hot'); };
/* at home, under the news */
R.line = S => { const t = R.near(S); return t ? `<p class="near1">${K.ic('star', 1)}<span>${t}</span></p>` : ''; };

/* ---------- THE TROPHY ROOM: a door in the office. What was won, what hangs, and the book ---------- */
/* the shelves, painted once for what stands on them */
const won = S => [...hall(S).trophies, ...S.years.filter(y => y.title).map(y => ({ k: 'title', y: y.y }))].sort((a, b) => a.y - b.y), rooms = {}; function shelves(S, w, h) { const H = hall(S), T = won(S).slice(-12), id = [S.club.mark, w, h, T.map(q => q.k + q.y), H.ret.map(q => q.no + MAKER.then(S, q.y1).mark)].join(); if (rooms[id]) return rooms[id]; const c = rooms[id] = PPL.cv(w * 2, h * 2), paint = () => { const g = c.getContext('2d'), F = (x, y, a, b, f) => { g.fillStyle = f; g.fillRect(Math.round(x), Math.round(y), a, b); }, d = rgb(S.club.d); g.imageSmoothingEnabled = false; g.setTransform(2, 0, 0, 2, 0, 0); /* two pixels to one, for the trophies */
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const l = Math.max(0, 1 - Math.hypot((x - w / 2) / (w * .55), (y - h * .4) / h)); F(x, y, 1, 1, hex(mix(mix(d, [16, 14, 26], x % 14 < 1 ? .62 : .46), [255, 226, 160], l * .2))); }
  const board = y => { F(8, y, w - 16, 3, '#c98a4c'); F(8, y, w - 16, 1, '#eab476'); F(8, y + 3, w - 16, 3, '#6d4028'); F(8, y + 6, w - 16, 2, 'rgba(10,8,20,.35)'); };
  /* one shelf for six, two for more. Shirts hang over them, and what stands there is as high as there is room for */
  const hung = H.ret.slice(-5), top = hung.length ? 35 : 7, y2 = h - 13, two_ = T.length > 6 && (y2 - top - 8) / 2 >= 20 || !T.length, y1 = Math.floor((y2 + top - 8) / 2), th = Math.floor(Math.min(35, two_ ? y1 - top : y2 - top)); if (two_) board(y1); board(y2); F(0, 0, w, 4, '#5b2814'); F(0, 3, w, 1, '#c5723f');
  hung.forEach((q, i) => g.drawImage(COURT.heldUp(shirtOf(S, q), q.no, 1), Math.round(w / 2 - hung.length * 17 + i * 34 + 4), 5)); const row = (l, y) => l.forEach((q, i) => { const p = TROPHY.trophy(q.k, th * 2); g.drawImage(p, Math.round((w / 2 + (i - (l.length - 1) / 2) * 28.5) * 2 - p.width / 2) / 2, y - th + 1, p.width / 2, th); }); if (two_) { row(T.slice(0, T.length >> 1), y1); row(T.slice(T.length >> 1), y2); } else row(T.slice(-6), y2); };
  /* the wall at once, and what stands on it when the trophies' sheet is in */ if (!ART.ready('cups')) paint(); return ART.later('cups', c, paint); }
R.door = () => { const S = U.S, H = hall(S), n = H.trophies.length; return `<button class="k quiet place" data-troph><span class="pf">${pic(TROPHY.real(n ? H.trophies[n - 1].k : 'mvp', 42), 34)}</span><span>Trophy room<small>${n ? plural(n, 'award') : 'No awards yet'}${H.ret.length ? `, ${plural(H.ret.length, 'number')} retired` : ''}</small></span></button>`; };
document.addEventListener('click', e => { if (e.target.closest('[data-troph]')) { FXS.fx('tap'); R.room('push'); } });
let tab = 'won'; R.room = how => {
  deep(); const S = U.S, H = hall(S), N = U.nextUp(), T = H.trophies.slice().reverse(), Y = S.years.filter(y => y.title), sm = innerHeight < 740, W = Math.min(200, Math.floor((Math.min(430, innerWidth) - 24) / 2)), HH = sm ? 74 : 96, rec = lg => Object.keys(REC).filter(k => !!REC[k].lg === lg).map(k => { const r = REC[k], q = H.rec[k]; return `<div><span>${r.n}${q ? `<small>${[E(q.who), two(q.y)].filter(Boolean).join(', ')}${q.was ? `. Before: ${num(q.was.v)}${q.was.who && q.was.who !== q.who ? `, ${E(q.was.who)}` : ''}` : ''}</small>` : '<small>Not set yet</small>'}</span><b class="r">${q ? r.say(q.v) : '-'}</b></div>`; }).join('');
  const page = { won: () => `<div class="shlf">${pic(shelves(S, W, HH), W * 2)}</div>${T.length ? `<div class="rows trs">${T.map(q => `<div>${pic(TROPHY.real(q.k, 42), 34)}<span>${AN(q.k)}<small>${E(q.n)}</small></span><b class="r">${two(q.y)}</b></div>`).join('')}</div>` : `<p class="mut">${Y.length ? 'No awards yet' : 'Nothing on the shelf yet'}. ${AWARDS.AW.length} are given every spring.</p>`}${Y.length ? `<div class="lab">Titles <span>The banners hang at home</span></div><div class="cups">${TROPHY.rings(S).map(q => `<span>${pic(TROPHY.ring(q.d, 58, q.cl), 58)}${q.y + 1}</span>`).join('')}</div>` : ''}<div class="lab">Retired numbers</div>${H.ret.length ? `<div class="rows">${H.ret.map(q => `<div>${pic(LOGO.shirt(MAKER.then(S, q.y1 || S.year), shirtOf(S, q), q.no, Math.round(44 * ART.dpr())), 44)}<span>${E(q.n)}<small>${q.y0} to ${q.y1 + 1}. ${num(q.pts)} points${q.t ? `, ${plural(q.t, 'title')}` : ''}${q.aw ? `, ${plural(q.aw, 'award')}` : ''}</small></span><b class="r">#${q.no}</b></div>`).join('')}</div>` : `<p class="mut">None yet. It takes ${R.HERE} seasons here and ${R.BAR} points.</p>`}${R.road(S).length ? `<div class="lab">On the way <span>Once a man retires</span></div><div class="rows">${R.road(S).slice(0, 6).map(({ m, h, q }) => `<div><span>${E(h.n)}<small>${way(q)}${q.left ? ' · Plays elsewhere' : ''}</small></span><b class="r">#${q.left ? h.no : R.wore(S, m)}</b></div>`).join('')}</div>` : ''}<details class="rn1"><summary><span>What it takes<small>${R.BAR} points and ${R.HERE} seasons here</small></span></summary>${takes()}<p class="mut">Only what a man does for this club counts.</p></details>`,
    book: () => `<div class="rows bk2">${rec(false)}</div>`, league: () => `<p class="ld">Since you came in.</p><div class="rows bk2">${rec(true)}</div>${H.aw.length ? `<div class="lab">Most Valuable Player</div><div class="rows">${H.aw.slice(-12).reverse().filter(a => a.w.mvp).map(a => `<div><span>${E(a.w.mvp[0])}<small>${a.w.mvp[1] === 'me' ? E(MAKER.then(S, a.y).city) : X.CITY[a.w.mvp[1]].city}</small></span><b class="r">${two(a.y)}</b></div>`).join('')}</div>` : ''}` }[tab]();
  const p = show('trm', `${U.bar('Trophy room')}<div class="sg">${K.seg([['won', 'Trophies'], ['book', 'Club records'], ['league', 'League']], tab, 'data-tr')}</div><div class="scroll">${page}</div>${U.foot(N)}`, how); U.onward(p, N); U.back(h => U.office(h)); on('[data-tr]', d => { tab = d.tr; R.room('none'); });
};
/* on the front page of the Decade Score: what the shelf said that day. It does not move after */
R.decade = D => D.hall ? `<p class="dh1">${[D.hall.aw ? plural(D.hall.aw, 'award') : 'No awards', D.hall.ret ? `${plural(D.hall.ret, 'number')} retired` : '', D.hall.top ? `Best season ${plural(D.hall.top, 'win')}` : ''].filter(Boolean).join(' · ')}</p>` : '';

/* ---------- WHAT HANGS IN THE ARENA: the shirts, on a wire under the roof. Only at home. One picture, painted once ---------- */
const wires = {}; R.hang = S => { const H = U.S && U.S.hall, L = H ? H.ret.slice(-6) : []; if (!L.length || S.club !== U.S.club) return null; const id = S.club.mark + L.map(q => q.no + q.i + MAKER.then(U.S, q.y1).mark).join(); if (wires[id]) return wires[id]; const w = L.length * 34 + 10, c = wires[id] = PPL.cv(w * 2, 76), g = c.getContext('2d'), F = (x, y, a, b, f) => { g.fillStyle = f; g.fillRect(x, y, a, b); }; F(0, 10, w * 2, 2, '#c9b98a'); L.forEach((q, i) => { const x = (i * 34 + 9) * 2; F(x + 14, 10, 2, 8, '#c9b98a'); F(x + 38, 10, 2, 8, '#c9b98a'); g.drawImage(COURT.heldUp(shirtOf(U.S, q), q.no, 2), x, 16); }); return c; };

/* ---------- THE BREAK, after the second stretch: who was picked, one at a time, and what it does to their legs. One calm page ---------- */
const PYM = ['The coaches want nobody hurt. I want my dinner.', 'Please do not dive for anything.', 'The best players in the league, and nobody plays defense.', 'A few days off. Call your mothers.', 'Fireworks indoors. I have asked a few questions.', 'Take a breath. The hard half is next.'];
/* back: you left in the middle of it */
R.pause = back => {
  const S = U.S, H = hall(S), B = H.brk; if (back && B) B.seen = 0; if (!B || B.seen || B.n !== S.n || S.stretch !== 2 || S.phase !== 'plan') return false; B.seen = 1; U.spot({ k: 'break' }); U.save(); const L = B.men.map(i => X.man(S, i)).filter(Boolean), sm = innerHeight < 740, quote = PYM[(S.n + X.rng(S.seed + ':brk')() * PYM.length | 0) % PYM.length]; U.at('club'); flow('lock'); U.sp = 1;
  const p = show('brk1', `<div class="scroll"><h1>All-Star Break</h1><p class="ld" id="ay">${L.length ? 'The All-Stars are in.' : 'None of your players made it.'}</p><div class="stars s${Math.max(1, L.length)}">${L.length ? L.map((m, i) => `<div class="mat q" id="b${i}"><span class="fig"></span><b>?</b></div>`).join('') : ''}</div><section class="mat pay1" id="py" hidden></section><div class="say">${bust(HALL.boss(S.n), 'idle', 4, 110)}<span><b>Commissioner ${last(AWARDS.LEADER)}</b><br>${quote}</span></div></div><div class="foot">${K.go('Skip')}</div>`, 'push'), P = REVEALS.pacer(p, 'break'); let done = false; PACE.skip($('[data-go]'), 'break'); on('[data-go]', () => { if (done) return FLOW.struck() || U.goTab('club'); P.fast = true; P.next(); });
  (async () => { await P.wait(700); for (const [i, m] of L.entries()) { if (!P.live()) return; if (i === L.length - 1 && i) await P.wait(REVEALS.STEP.hold); if (!P.live()) return; const e = $('#b' + i), c = Math.max(1, R.starsOf(S, m.i)); e.className = 'mat land'; e.innerHTML = `<span class="fig">${bust(kit(m), 'pump', 4, sm ? 150 : 220)}</span>${U.ovr(m.o, 0, 27)}<b>${m.n}</b><small>${c > 1 ? `${c}x All-Star` : 'First time All-Star'}</small>`; fill(); FXS.fx('win'); await P.wait(REVEALS.STEP.beat); } if (!P.live()) return; done = true; const e = $('#py'); e.hidden = false; if (L.length) $('#ay').textContent = L.length === 1 ? `${name(L[0])} was named an All-Star!` : `You have ${L.length} All-Stars!`; const left = X.GAMES.slice(S.stretch).reduce((a, b) => a + b, 0), line = (a, b) => `<p><span>${a}</span><b>${b}</b></p>`; e.innerHTML = L.length ? line(`${L.length === 1 ? name(L[0]) : "Your All-Stars"} played`, `-${B.toll} energy`) + line('Everyone else rested', `+${B.rest} energy`) + line('New fans', `+${num(B.fans)}`) : line('Everyone rested', `+${B.rest} energy`); K.regoing($('[data-go]'), 'Back to the season', `${left} games to go`); PACE.hold(p, 'break'); })(); return true;
};
})();
