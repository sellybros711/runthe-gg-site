/* RING CHASERS: GAME FILM, the second thing a club can spend. Film your team studies. No page in here: it runs in node too.
   IT IS EARNED, NEVER BOUGHT AND NEVER SOLD. EARN is the one table of reasons, and FILM.earn is the only way in. Any part of the game may call it.
   IT IS SPENT ON MEN ONLY: his role, one of his skills, a second role, how sure you are of what he could be, to keep an older man from slipping in practice (what() below), or to win over a free agent (market.js).
   HALF OF WHAT IS LEFT GOES OLD EVERY SUMMER, so sitting on it does not pay.
   A skill session is part of the one growth model in sim.js: it moves him toward the potential he has and never past it. A man with no way to go gets nothing, and the button says so before you pay. */
(function (root) {
const X = () => root.SIM, RO = () => root.ROLES, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/* key: [film, what it is called on a page] */
const EARN = {
  staff: [0, 'Your staff and gym'], night: [4, 'Won a big night'], better: [3, 'Beat a better team'], decider: [4, 'Won a deciding game'], series: [4, 'Won a playoff series'], combo: [2, 'Found a combo'], fire: [1, 'A man caught fire in practice'], third: [2, 'Ran a combo a third time'], step: [5, 'Your identity grew'], word: [6, 'Kept a promise'],
  /* for the parts of the game that come after this one */
  promise: [6, 'Kept a yearly promise'], award: [4, 'Won an award'], record: [3, 'Set a record'], title: [10, 'Won the title']
};
const FIRST = 14, YEARLY = 3, FULL = 30, KEPT = .5, SESSION = 13;
/* what the club brings in by itself, a stretch: a little for being a club, and one each for a level of gym, an assistant and a scout. It tops out, so late money cannot buy more */
const steady = S => 2 + S.gym + (S.staff.teacher ? 1 : 0) + (S.staff.scouts ? 1 : 0);
const F = root.FILM = { EARN, KEPT, SESSION, steady, on: null };
F.start = S => { if (S.film == null) { S.film = Math.min(FULL, FIRST + YEARLY * ((S.n || 1) - 1)); S.filmIn = []; } return S.film; };
/* key: a reason in EARN. n: how much, or nothing for what the table says. Hands back what was added */
F.earn = (S, key, n) => { F.start(S); const e = EARN[key]; if (!e) throw new Error('no such reason for film: ' + key); const v = Math.max(0, Math.round(n == null ? e[0] : n)); if (!v) return 0; S.film += v; S.filmGot = (S.filmGot || 0) + v; (S.filmIn = S.filmIn || []).push({ k: key, v, n: S.n, st: S.stretch }); if (S.filmIn.length > 12) S.filmIn.shift(); if (F.on) F.on(S, key, v); return v; };
const pay = (S, n) => { if (!(n > 0) || S.film < n) return false; S.film -= n; S.filmOut = (S.filmOut || 0) + n; if (F.on) F.on(S, null, -n); return true; };
F.spend = pay;   // for a man you want: an evening with him and your film (market.js)
F.summer = S => { F.start(S); const was = S.film; S.film = Math.floor(S.film * KEPT); S.filmOld = was - S.film; };

/* ---------- WHAT IT BUYS ---------- */
const AGAIN = .5, SECOND = 4, PUSH = [.05, .042, .5];   // PUSH: how much of a point of OVR a session is worth, more the further he has to go
const times = (S, m) => m.fy === S.n ? m.fn || 0 : 0, used = (S, m) => { m.fn = times(S, m) + 1; m.fy = S.n; }, dear = (S, m) => 1 + AGAIN * times(S, m), old = m => Math.max(0, (m.y || 0) - 4) * .4;
F.times = times;
/* what each one costs for this man today */
F.cost = (S, m, what, x) => { const R = RO(); return Math.round((what === 'role' ? 5 + 2 * R.level(m, x || m.ro) + (R.R[x || m.ro].from ? 3 : 0) + old(m) * .5 : what === 'skill' ? 6 + Math.max(0, m.o - 64) * .3 + old(m) : what === 'second' ? 16 + old(m) : what === 'sharp' ? 7 + old(m) : 6) * dear(S, m)); };
/* A SKILL. gap: how far he still has to go. z: how the session went, 0 to 1. The range on the button runs from the worst session of the least he could be to the best session of the most he could be, so the truth is inside it */
const gain = (m, k, gap, z) => gap < 1 ? 0 : Math.min(99 - m[k], Math.floor(clamp(.7 + gap * .2, 0, 3.2) * (.55 + .9 * z) * clamp((100 - m[k]) / 24, .3, 1) + .35)), rate = (m, gap, z) => gap < 1 ? 0 : Math.min(gap, Math.floor((m.xp || 0) + clamp(PUSH[0] + gap * PUSH[1], 0, PUSH[2]) * (.7 + .6 * z)));
F.range = (S, m, k) => { const p = X().pot(S, m), a = p.lo - m.o, b = p.hi - m.o; return { lo: gain(m, k, a, 0), hi: gain(m, k, b, 1), olo: rate(m, a, 0), ohi: rate(m, b, 1), little: b < 1 || gain(m, k, b, 1) < 2 }; };
/* his whole list, for the sheet: { what, x, cost, ok, no } */
F.what = (S, m) => { const R = RO(); R.settle(m, S.year); const can = (what, x, no) => { const cost = F.cost(S, m, what, x); return { what, x, cost, no: no || (S.film < cost ? 'short' : ''), ok: !no && S.film >= cost }; }, p = X().pot(S, m);
  return { role: can('role', m.ro, R.has(m, m.ro) ? 'done' : ''), r2: m.r2 ? can('role', m.r2, R.has(m, m.r2) ? 'done' : '') : null, skill: ['S', 'I', 'P', 'D'].map(k => { const r = F.range(S, m, k); return { ...can('skill', k, r.hi < 1 ? 'best' : ''), r }; }), second: m.r2 ? null : can('second', null, R.level(m) < 2 ? 'early' : ''), /* only a man who slips has this. It holds in every practice till the season is over */ sharp: m.sharp === S.n ? can('sharp', null, 'held') : X().ebb(S, m) > 0 ? can('sharp', null) : null, study: can('study', null, p.known || p.hi <= m.o ? 'known' : '') }; };
/* pay for one and do it. Hands back what happened (z: how the session went, 0 to 1), or null when it cannot be done */
F.work = (S, m, what, x) => {
  const R = RO(), W = F.what(S, m), q = what === 'role' ? x && x === m.r2 ? W.r2 : W.role : what === 'skill' ? W.skill.find(s => s.x === x) : what === 'second' ? W.second : what === 'study' ? W.study : what === 'sharp' ? W.sharp : null; if (!q || !q.ok) return null; if (what === 'second' && (x === m.ro || !R.mayHold(m).includes(x))) return null;
  const r = X().rng(`${S.tag}:film${S.stretch}${m.i}${times(S, m)}${what}`), z = r(), out = { what, x, cost: q.cost, ev: [], z }; if (!pay(S, q.cost)) return null; used(S, m);
  if (what === 'role') { const k = x || m.ro, a = R.pts(m, k); out.ev = R.add(S, m, k, SESSION * R.speed(S, m, k)); out.r = k; out.up = R.pts(m, k) - a; out.ev.push(...R.open(S, m)); }
  else if (what === 'skill') { const gap = m.pt - m.o, n = gain(m, x, gap, z), up = rate(m, gap, z); if (gap >= 1) m.xp = clamp((X().settleXp(S, m).xp) + clamp(PUSH[0] + gap * PUSH[1], 0, PUSH[2]) * (.7 + .6 * z) - up, 0, .99); m[x] += n; m.o = Math.min(m.pt, m.o + up); if (n) { m.sg = m.sg || {}; m.sg[x] = (m.sg[x] || 0) + n; m.pop += n; } out.n = n; out.up = up; out.range = q.r; }
  else if (what === 'second') { m.r2 = x; if (m.rp[x] == null) m.rp[x] = 0; out.ev = R.add(S, m, x, SECOND); out.r = x; }
  else if (what === 'sharp') m.sharp = S.n;
  else { out.was = X().pot(S, m); m.sc = (m.sc || 0) + 1; out.now = X().pot(S, m); }
  return out; };
})(typeof window !== 'undefined' ? window : globalThis);
