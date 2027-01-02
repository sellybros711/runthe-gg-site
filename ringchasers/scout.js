/* RING CHASERS: WHAT YOUR SCOUTS KNOW about a man before you draft him. No page in here.
   facts(S, m)          free for everybody: age, height, weight, positions, school or club, his last college season. Real ones for a real man, or nothing. Never made up. An invented man gets ones that fit who he is.
   scout(S, m, looks)   what the staff can tell: his rating and what he could reach as ranges, his strengths, a weakness, and how sure they are. The level of the scout on your staff (0 to 2, 3 with help from the town) and looks at him make it closer.
   board(S, by, men)    the class by 'mock', 'overall' or 'potential'. It sorts by the middle of what the scouts say, so the order never knows more than the page.
   look(S, id)          spend one of the season's looks on him (looksLeft). What was known the day you picked him stays on him as m.seen (memo), to look back at.
   All of it is seeded: the same question has the same answer all run long. A range is never exact. With a scout of level 2, or after a few looks, the truth is always inside it. With less they are plain wrong about some men. */
(function (root) {
const A62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', clamp = (v, a, b) => Math.max(a, Math.min(b, v)), X = () => root.SIM, POS = ['PG', 'SG', 'SF', 'PF', 'C'];
const RATE = [8, 5.5, 4, 3], CAN = [13, 9, 6.5, 5], OFF = [1.3, 1.2, .85, .8], CLOSER = .72, STEADY = .15, LEAST = [1.5, 2.5], FUZZ = [14, 9, 5, 3];   // half a range by level: his rating now, what he could reach. OFF: over 1, and the truth can be outside. CLOSER: what a look leaves of a range. STEADY: what it takes off OFF. FUZZ: how wrong they are about a skill
const TRIPS = [2, 3, 5, 6], MOST = 3;   // looks a season by level, and the most at one man
const GRADE = [['A+', 92], ['A', 89], ['A-', 86], ['B+', 83], ['B', 80], ['B-', 77], ['C+', 74], ['C', 71], ['C-', 68], ['D+', 65], ['D', 62], ['D-', 59], ['F', 0]], gradeAt = v => GRADE.findIndex(g => v >= g[1]);
const SURE = ['A guess', 'Some idea', 'Fairly sure', 'Very sure'];
const level = S => clamp((S.scout || 0) + X().perk(S, 'scout'), 0, 3), by = (l, lv) => root.STAFF.between(l, lv), tripsOf = S => TRIPS[Math.floor(level(S))], trips = S => S.trips && S.trips.y === S.year ? S.trips : { y: S.year, m: {} }, looksOf = (S, id) => trips(S).m[id] || 0, spent = S => Object.values(trips(S).m).reduce((a, b) => a + b, 0), looksLeft = S => Math.max(0, tripsOf(S) - spent(S));
function look(S, id) { if (!looksLeft(S) || looksOf(S, id) >= MOST) return false; const t = trips(S); t.m[id] = (t.m[id] || 0) + 1; S.trips = t; return true; }
/* the four skills in the file and the boards, against what is usual where he plays */
const USUAL = { PG: [72, 58, 76, 70, 48], SG: [76, 62, 68, 69, 52], SF: [74, 68, 64, 69, 62], PF: [68, 76, 58, 70, 74], C: [62, 80, 54, 74, 82] }, CAT = ['shoot', 'inside', 'plays', 'def', 'glass'], skills = (S, m) => { const reb = X().statsOf(S, m, S.year + 1)[0], u = USUAL[m.p]; return [m.S, m.I, m.P, m.D, clamp(42 + reb * 4.5, 40, 99)].map((v, i) => v - u[i]); };
function scout(S, m, looks) {
  const lv = level(S), n = clamp(looks == null ? looksOf(S, m.i) : looks, 0, MOST), r = X().rng(S.seed + ':report' + m.i), e = [r() * 2 - 1, r() * 2 - 1], f = CAT.map(() => r.n()), near = Math.pow(CLOSER, n), off = Math.max(.6, by(OFF, lv) - STEADY * n), range = (v, h, e_, a, b) => { const c = v + e_ * off * h, lo = clamp(Math.floor(c - h), a, b - 3), hi = clamp(Math.ceil(c + h), lo + 3, b); return [lo, hi]; };
  const hr = Math.max(LEAST[0], by(RATE, lv) * near), hp = Math.max(LEAST[1], by(CAN, lv) * near), now = range(m.o, hr, e[0], 36, 97), can = range(m.pt, hp, e[1], 36, 97); can[1] = Math.max(can[1], now[0] + 3); can[0] = clamp(can[0], now[0], can[1] - 3);
  let lo = gradeAt(can[0]), hi = gradeAt(can[1]); if (lo === hi) e[1] > 0 && lo < GRADE.length - 1 || !hi ? lo++ : hi--;
  const sk = skills(S, m).map((v, i) => [CAT[i], v + f[i] * by(FUZZ, lv) * near]).sort((a, b) => b[1] - a[1]), sure = hp > 9.5 ? 0 : hp > 6 ? 1 : hp > 3.8 ? 2 : 3;
  return { level: lv, looks: n, rating: now, potential: [GRADE[lo][0], GRADE[hi][0]], marks: [lo, hi], strengths: sk.slice(0, lv + n > 0 ? 2 : 1).map(s => s[0]), weakness: sk[4][0], sure, say: SURE[sure], mid: [(now[0] + now[1]) / 2, (can[0] + can[1]) / 2] };
}
function board(S, by, men) { const l = (men || X().DATA.rookies).slice(), k = by === 'overall' ? 0 : by === 'potential' ? 1 : -1; if (k < 0) return l.sort((a, b) => a.rank - b.rank); const v = new Map(l.map(m => [m.i, scout(S, m).mid])); return l.sort((a, b) => v.get(b.i)[k] - v.get(a.i)[k] || v.get(b.i)[1 - k] - v.get(a.i)[1 - k] || a.rank - b.rank); }
/* the day you took him: [your pick, his place in the mock, the rating range, the grades, the looks] */
const memo = (S, m, k) => { const q = scout(S, m); return { y: S.year + 1, k, rank: m.rank, rating: q.rating, potential: q.potential, looks: q.looks, sure: q.sure }; };

/* ---------- THE FACTS ---------- prospects.js is only asked for when somebody opens a draft: load() once, and facts() has the rest from then on */
let P = null, coming = null; const here = typeof document !== 'undefined' && document.currentScript ? document.currentScript.src : '';
const n2 = (s, k) => s[k] === '-' ? null : A62.indexOf(s[k]) * 62 + A62.indexOf(s[k + 1]);
function open() { if (P) return P; const R = root.PROSPECTS; if (!R) return null; P = new Map(); let at = -1; for (const s of R.men.split('|')) { let k = 0; while (s[k] === '.') { at += 61; k++; } at += A62.indexOf(s[k]); P.set(at, s.slice(k + 1)); } return P; }
const load = () => coming || (coming = open() ? Promise.resolve(true) : typeof document === 'undefined' ? Promise.resolve(false) : new Promise(done => { const e = document.createElement('script'); e.src = here ? here.replace('scout.js', 'prospects.js') : 'prospects.js'; e.onload = () => done(!!open()); e.onerror = () => { coming = null; e.remove(); done(false); }; document.head.append(e); }));
const JUNE = y => Date.UTC(y, 5, 25), age_ = (day, y) => Math.floor(((JUNE(y) - Date.UTC(1930, 0, 1)) / 864e5 - day) / 365.25 * 10) / 10, one = v => Math.round(v * 10) / 10;
/* { made, ready, age, h (inches), w (pounds), pos, from, line: { end: the spring it ended in, g, pts, reb, ast, fg, tp, ft (0 to 1, null: not known) } or null }. ready: 0 while prospects.js is not here yet. Anything not known is null */
function facts(S, m, y) {
  const at = y || S.year + 1, pos = root.DRAFT.places(m); if (m.i[0] !== 'r') return made(S, m, at, pos); const k = +m.i.slice(1), l = typeof root.look === 'function' ? root.look(m.i) : {}, T = open(), s = T && T.get(k), day = s && s[0] !== '-' ? (A62.indexOf(s[0]) * 62 + A62.indexOf(s[1])) * 62 + A62.indexOf(s[2]) : null, sc = s ? n2(s, 3) : 0, L = s && s.length > 5 ? s.slice(5) : null, v = (j, q) => { const x = n2(L, j); return x == null ? null : x / q; };
  return { made: 0, ready: T ? 1 : 0, age: day == null ? null : age_(day, at), h: l.h || null, w: l.w || null, pos, from: m.col || (sc ? root.PROSPECTS.from[sc - 1] : null), line: L ? { end: at - A62.indexOf(L[0]), pts: v(1, 10), reb: v(3, 10), ast: v(5, 10), fg: v(7, 1000), tp: v(9, 1000), ft: v(11, 1000), g: L[13] === '-' || L[13] == null ? null : A62.indexOf(L[13]) } : null };
}
/* an invented man. A kid with a long way to go is 19, one who is ready is 21 or 22. His line comes from what he is now, never from what he could be */
const IN = { PG: 75, SG: 77, SF: 79, PF: 81, C: 83 };
function made(S, m, y, pos) {
  const r = X().rng(S.seed + ':line' + m.i), h = (root.GAME ? root.GAME.inches(m, y) : IN[m.p]) || IN[m.p], k = POS.indexOf(m.p), w = Math.round((178 + (h - 75) * 8.2 + r.n() * 8) / 5) * 5, ready = clamp((m.o - 60) / 22, 0, 1), age = one(clamp(19 + ready * 1.6 + r() * 2.2, 18.7, 23.4)), st = X().statsOf(S, m, y), big = k / 4;
  const pts = one(clamp(9.5 + (m.o - 62) * .42 + (m.S + m.I - 135) * .06 + r.n() * 1.6, 5, 29)), tp = m.S >= 60 || k < 3 ? clamp(.3 + (m.S - 68) * .004 + r.n() * .02, .2, .47) : clamp(.24 + r.n() * .05, 0, .36);
  return { made: 1, ready: 1, age, h, w, pos, from: m.col, line: { end: y, g: 28 + Math.floor(r() * 9), pts, reb: one(clamp(st[0] * 1.15 + r.n() * .6, 1, 14)), ast: one(clamp(st[1] * .75 + r.n() * .4, .3, 9)), fg: Math.round(clamp(.43 + big * .11 + (m.I - 65) * .0018 + r.n() * .015, .36, .68) * 1000) / 1000, tp: Math.round(tp * 1000) / 1000, ft: Math.round(clamp(.72 - big * .06 + (m.S - 68) * .005 + r.n() * .03, .48, .92) * 1000) / 1000 } };
}
root.SCOUT = { scout, board, facts, load, look, looksOf, looksLeft, tripsOf, level, memo, GRADE, SURE, TRIPS, MOST, OFF, CAN };
})(typeof window !== 'undefined' ? window : globalThis);
