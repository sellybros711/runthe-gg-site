/* RING CHASERS: THE FOCUS PLAYER, the rules. Its pages are focus-page.js. It runs without a page too (tools/bot.js, tools/focus.mjs).
   One man at a time whom the GM puts work into. It raises what he COULD reach (m.pt in sim.js), and nothing else: he still has to grow into it, by the one model (careers.js).
     THE WORK   Game film, a standing amount a stretch (AMOUNTS) that goes by itself when the stretch closes. A starter's film counts in full, a bench man's for PLAY.sub. A man who does not play takes none.
                Every level of an assistant coach adds PUSH, as if it were film, as long as there is film in it
     A POINT    costs price(): film by the rating it reaches, twice as much every TWICE points, more by his age (AGES), and after EASY points STEEP times the one before (the owner: "it should be really hard to get +8"). So a starter of 20 who could reach 72 has it after about seven seasons at the top amount, and not with less The price is set when the bar starts and does not move while it fills. What is over goes into the next one
     THE STOPS  MOST points for one man, ever, whoever worked with him. Never past TOP. Nobody from season PRIME on, when he is what he is
     WHAT IT MAY TELL   the true ceiling is hidden until you know a man. So his price comes from the middle of the range on his page and the stop at TOP from the top of it (the truth is never above that), and neither says more than the page does
   THE OTHER CLUBS do it too, each with one man: its best under YOUNG with room, by the same prices and stops. SEASON is the work of a season. It is kept low enough that the league has no more good men than it should (tools/world.mjs).
   In the save: S.foc = { i: who, n: film a stretch, at: work in the bar, need: what the bar takes, got: { id: points ever }, yr: [year, { id: points }], last: what went in when the last stretch closed, up: a raise nobody has seen yet, cl: { club: [id, work] } }. A save without it has nobody in focus */
(function (root) {
const X = () => root.SIM, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const AMOUNTS = [3, 6, 9, 12], PLAY = { five: 1, sub: .5, out: 0 }, PUSH = .5, MOST = 8, TOP = 90, BASE = 15, FROM = 74, TWICE = 4, EASY = 3, STEEP = 1.15, AGES = [[22, 1], [23, 1.1], [24, 1.2], [25, 1.4], [26, 1.7], [27, 2.2], [28, 3], [99, 4]], YOUNG = 25, SEASON = 18;
const F = root.FOCUS = { AMOUNTS, PLAY, PUSH, MOST, TOP, YOUNG, SEASON, off: 0, clubsOff: 0 };
const price = F.price = (to, age, gained) => Math.round(BASE * Math.pow(2, Math.max(0, to - FROM) / TWICE) * Math.pow(STEEP, Math.max(0, gained + 1 - EASY)) * AGES.find(q => age <= q[0])[1]);
const has = S => S.foc || (S.foc = { got: {} }), got = F.got = (S, i) => ((S.foc || {}).got || {})[i] || 0;
/* who it is, or null. He may have left since, or grown old */
const man = F.man = S => { const f = S.foc, m = f && f.i && S.roster.find(q => q.i === f.i); return m && m.y < X().PRIME ? m : null; };
/* why what he could reach can not be raised by one more, as a word for the page. '' when it can */
const no = F.no = (S, m, more = 0) => { const p = X().pot(S, more ? { ...m, pt: m.pt + more } : m); return m.y >= X().PRIME ? 'old' : m.for || m.fill ? 'guest' : got(S, m.i) + more >= MOST ? 'most' : p.hi >= TOP ? 'top' : ''; };
/* the next point: what the page says he could reach now and after it, and what it takes */
const next = F.next = (S, m, more = 0) => { const a = X().pot(S, { ...m, pt: m.pt + more }), b = X().pot(S, { ...m, pt: m.pt + more + 1 }); return { a, b, need: price(Math.round(a.mid) + 1, m.age || 21 + m.y, got(S, m.i) + more) }; };
/* the bar as it is for him: his own when he is the one, a new one when he is not */
F.bar = (S, m) => { const f = S.foc, me = man(S) === m, q = next(S, m); return { me, at: me ? f.at : 0, need: me ? f.need : q.need, a: q.a, b: q.b, n: me ? f.n : 0, no: me ? '' : no(S, m) }; };
/* the work one stretch is worth with n film, in the place he has now */
const placeOf = (S, m) => m.out || m.hurt ? 'out' : S.five.includes(m.i) ? 'five' : X().subs(S).some(q => q && q.i === m.i) ? 'sub' : 'out', push = S => PUSH * X().lvl(S, 'teacher'), work = F.work = (S, n, place) => n > 0 ? (n + push(S)) * PLAY[place] : 0;
F.place = placeOf; F.stretches = (S, m, n) => { const q = F.bar(S, m), w = work(S, n, placeOf(S, m)); return w ? Math.max(1, Math.ceil((q.need - q.at) / w - 1e-9)) : 0; };
/* make him the one, or set another amount. An unfinished bar of another man is gone */
F.may = S => !S.day && (S.phase === 'plan' || S.phase === 'over'); F.set = (S, id, n) => { const m = S.roster.find(q => q.i === id); if (!m || !F.may(S) || !AMOUNTS.includes(n)) return false; if (man(S) === m) { S.foc.n = n; return true; } if (no(S, m)) return false; const f = has(S); f.i = id; f.n = n; f.at = 0; f.need = next(S, m).need; return true; };
const stop = F.stop = S => { const f = S.foc; if (f) { delete f.i; delete f.n; delete f.at; delete f.need; } };
/* A STRETCH IS OVER (closeStretch in sim.js, once what it earned is in). place: where he was when the games were played. Hands back what happened, for the page: { i, film, to: [range before, range after, points], end } */
F.stretch = (S, place) => {
  const f = S.foc; if (!f) return null; delete f.up; delete f.last; if (!f.i) return null; const m = man(S); if (!m) { stop(S); return null; } const p = m.out ? 'out' : place(m), k = PLAY[p] || 0; if (!k) return null;
  /* the last point he can get takes what it still needs, and no film for nothing */
  const last = no(S, m, 1), n = Math.min(f.n, S.film, last ? Math.max(1, Math.ceil((f.need - f.at) / k - push(S))) : 99); if (!(n > 0) || !root.FILM.spend(S, n)) return null;
  const was = X().pot(S, m), bar = [f.at / f.need, 1], who = m.i; let up = 0, end = ''; f.at += work(S, n, p);
  while (f.at >= f.need - 1e-9) { f.at = Math.max(0, f.at - f.need); m.pp = Math.max(m.o, (m.pp == null ? m.pt : m.pp) + 1); m.pt++; up++; f.got[m.i] = got(S, m.i) + 1; if (!f.yr || f.yr[0] !== S.year) f.yr = [S.year, {}]; f.yr[1][m.i] = (f.yr[1][m.i] || 0) + 1; end = no(S, m); if (end) break; f.need = next(S, m).need; }
  if (!up) bar[1] = f.at / f.need; f.last = { i: who, film: n, bar }; if (up) { const now = X().pot(S, m); f.up = { i: who, n: up, a: [was.lo, was.hi], b: [now.lo, now.hi], bar: bar[0], end }; } if (end) stop(S); return f.last;
};
/* THE SEASON IN ONE LINE, for the summer: [[id, points]] */
F.year = (S, y) => S.foc && S.foc.yr && S.foc.yr[0] === y ? Object.entries(S.foc.yr[1]) : [];

/* THE OTHER CLUBS (summerFor in sim.js, before anybody grows). L: every man not yours as { i, t, g (his line in S.lg), y, age, missed }. A club stays with its man until he is too old, gone, or has no room left. They know their own men, so their price comes from the true number */
F.clubs = (S, L) => {
  if (F.clubsOff) return; const by = {}, f = has(S), C = f.cl = f.cl || {}, room = q => q.age < YOUNG && q.y > 0 && q.y < X().PRIME && q.g[1] < TOP && got(S, q.i) < MOST; for (const q of L) if (q.t) (by[q.t] = by[q.t] || []).push(q);
  for (const t of Object.keys(C)) if (!by[t]) delete C[t];
  for (const t in by) { let c = C[t], q = c && by[t].find(z => z.i === c[0]); if (!q || !room(q)) { q = by[t].filter(room).sort((a, b) => b.g[0] - a.g[0] || b.g[1] - a.g[1] || (a.i < b.i ? -1 : 1))[0]; if (!q) { delete C[t]; continue; } c = [q.i, 0]; }
    c[1] += SEASON * (1 - q.missed / 4); let g = q.g; while (room({ ...q, g }) && c[1] >= price(g[1] + 1, q.age, got(S, q.i))) { c[1] -= price(g[1] + 1, q.age, got(S, q.i)); g = g.slice(); g[1]++; f.got[q.i] = got(S, q.i) + 1; } c[1] = Math.round(c[1] * 4) / 4; if (g !== q.g) S.lg[q.i] = g; C[t] = c; }
  for (const i in f.got) if (!S.lg[i] && !(S.gone || {})[i]) delete f.got[i];
};
})(typeof window !== 'undefined' ? window : globalThis);
