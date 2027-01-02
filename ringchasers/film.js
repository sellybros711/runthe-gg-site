/* RING CHASERS: GAME FILM, the second thing a club can spend. Film your team studies. No page in here: it runs in node too.
   IT IS EARNED, NEVER BOUGHT AND NEVER SOLD. EARN is the one table of reasons, and FILM.earn is the only way in. Any part of the game may call it.
   IT IS SPENT ON PEOPLE ONLY: a man's role, one of his skills, a second role, how sure you are of what he could be (what() below), to win over a free agent (market.js), or a level for somebody on your staff (staff.js).
   HALF OF WHAT IS LEFT GOES OLD EVERY SUMMER, so sitting on it does not pay.
   A skill session is part of the one growth model in sim.js: it moves him toward the potential he has and never past it. A man with no way to go gets nothing, and the button says so before you pay. */
(function (root) {
const X = () => root.SIM, RO = () => root.ROLES, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/* key: [film, what it is called on a page] */
const EARN = {
  staff: [0, 'Your staff and gym'], night: [4, 'Won a big night'], better: [3, 'Beat a better team'], decider: [4, 'Won a deciding game'], series: [4, 'Won a playoff series'], combo: [2, 'Unlocked a combo'], step: [5, 'Your identity grew'], word: [6, 'Kept a promise'],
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
F.cost = (S, m, what, x) => { const R = RO(); return Math.round((what === 'role' ? 5 + 2 * R.level(m, x || m.ro) + (R.R[x || m.ro].from ? 3 : 0) + old(m) * .5 : what === 'skill' ? 6 + Math.max(0, m.o - 64) * .3 + old(m) : what === 'second' ? 16 + old(m) : 6) * dear(S, m)); };
/* A SESSION IS REPS REPS, and how many he makes is how it went. MARK: what he has to make for each result, the least first, and GOAL is the one the page asks for. PUT: how much film you put in. x: the price, times today's. p: the chance
   that he makes MARK[1], MARK[2] and MARK[3]. More film is a better chance at a worse rate, and never a sure thing. The first is the price there always was, and on average it gives what a session always gave.
   ROLE_: what a result is worth of SESSION, for a role. SKILL_: the same for a skill, as the z of gain and rate */
const REPS = 10, MARK = [0, 5, 7, 9], GOAL = 2, PUT = [{ x: 1, p: [.8, .45, .15] }, { x: 1.3, p: [.87, .58, .24] }, { x: 1.6, p: [.92, .7, .34] }, { x: 2, p: [.95, .8, .45] }], ROLE_ = [.3, .85, 1.25, 1.78], SKILL_ = [.1, .325, .625, 1.2];
/* the chance of each result by itself, for what was put in */
F.odds = put => { const p = [1, ...PUT[put].p, 0]; return MARK.map((_, i) => p[i] - p[i + 1]); };
F.REPS = REPS; F.MARK = MARK; F.GOAL = GOAL; F.PUT = PUT; F.price = (cost, put) => Math.round(cost * PUT[put].x);
/* u: one throw of the dice, 0 to 1. Which result that is, for what was put in: the same throw is never worse for more film */
const tierOf = (u, put) => PUT[put].p.filter(p => u >= 1 - p).length;
/* A SKILL. gap: how far he still has to go. z: how the session went, 0 to 1. The range on the button runs from the worst session of the least he could be to the best session of the most he could be, so the truth is inside it */
const gain = (m, k, gap, z) => gap < 1 ? 0 : Math.min(99 - m[k], Math.floor(clamp(.7 + gap * .2, 0, 3.2) * (.55 + .9 * z) * clamp((100 - m[k]) / 24, .3, 1) + .35)), rate = (m, gap, z) => gap < 1 ? 0 : Math.min(gap, Math.floor((m.xp || 0) + clamp(PUSH[0] + gap * PUSH[1], 0, PUSH[2]) * (.7 + .6 * z)));
F.range = (S, m, k) => { const p = X().pot(S, m), a = p.lo - m.o, b = p.hi - m.o; const z = SKILL_[3]; return { lo: gain(m, k, a, SKILL_[0]), hi: gain(m, k, b, z), olo: rate(m, a, SKILL_[0]), ohi: rate(m, b, z), little: b < 1 || gain(m, k, b, z) < 2 }; };
/* what each result would give him, before it is paid for. A skill: from and to, as well as you know him. A role: the level he would be at, and how far along to the next */
F.gets = (S, m, what, x) => { const R = RO(), p = X().pot(S, m); return MARK.map((_, t) => { if (what === 'skill') return { lo: gain(m, x, p.lo - m.o, SKILL_[t]), hi: gain(m, x, p.hi - m.o, SKILL_[t]) }; const k = x || m.ro, a = R.pts(m, k), b = Math.round((a + SESSION * R.speed(S, m, k) * ROLE_[t]) * 10) / 10, lv = R.levelAt(b), lo = R.AT[lv], hi = R.AT[lv + 1]; return { lv, up: lv > R.level(m, k), at: lv > 2 ? 1 : (b - lo) / (hi - lo) }; }); };
/* THE DRILL AS HE IS TOLD IT: a row for each result that is different from the one before it. from: what he has to make. t: which results are in it. goal: the one he is asked for. p: the chance of each, for every PUT */
F.drill = (S, m, what, x) => { const l = F.gets(S, m, what, x), key = q => what === 'skill' ? q.lo + '.' + q.hi : q.lv + '.' + q.at, rows = []; l.forEach((q, t) => { const a = rows[rows.length - 1]; if (a && key(a) === key(q)) a.t.push(t); else rows.push({ ...q, from: MARK[t], t: [t] }); });
  rows.forEach((q, i) => { q.to = (rows[i + 1] ? rows[i + 1].from : REPS + 1) - 1; q.p = PUT.map((_, k) => q.t.reduce((a, t) => a + F.odds(k)[t], 0)); }); let goal = rows.findIndex(q => q.t.includes(GOAL)); if (!goal && rows.length > 1) goal = 1; return { rows, goal, need: rows[goal].from, p: PUT.map((_, k) => rows.slice(goal).reduce((a, q) => a + q.p[k], 0)) }; };
/* his whole list, for the sheet: { what, x, cost, ok, no } */
F.what = (S, m) => { const R = RO(); R.settle(m, S.year); const can = (what, x, no) => { const cost = F.cost(S, m, what, x); return { what, x, cost, no: no || (S.film < cost ? 'short' : ''), ok: !no && S.film >= cost }; }, p = X().pot(S, m);
  return { role: can('role', m.ro, R.has(m, m.ro) ? 'done' : ''), r2: m.r2 ? can('role', m.r2, R.has(m, m.r2) ? 'done' : '') : null, skill: ['S', 'I', 'P', 'D'].map(k => { const r = F.range(S, m, k); return { ...can('skill', k, r.hi < 1 ? 'best' : ''), r }; }), second: m.r2 ? null : can('second', null, R.level(m) < 2 ? 'early' : ''), study: can('study', null, p.known || p.hi <= m.o ? 'known' : '') }; };
/* pay for one and do it. put: how much film, out of PUT. Hands back what happened, or null when it cannot be done. Settled here and now: what is watched after is out.seq */
F.work = (S, m, what, x, put = 0) => {
  const R = RO(), W = F.what(S, m), q = what === 'role' ? x && x === m.r2 ? W.r2 : W.role : what === 'skill' ? W.skill.find(s => s.x === x) : what === 'second' ? W.second : what === 'study' ? W.study : null; if (!q || !q.ok) return null; const drill = what === 'role' || what === 'skill', cost = drill ? F.price(q.cost, put) : q.cost; if (S.film < cost) return null; if (what === 'second' && (x === m.ro || !R.mayHold(m).includes(x))) return null;
  const r = X().rng(`${S.tag}:film${S.stretch}${m.i}${times(S, m)}${what}`), u = r(), t = drill ? tierOf(u, put) : 0, out = { what, x, cost, ev: [] }; if (!pay(S, cost)) return null; used(S, m);
  /* the reps that go with the result: how many, and which. What is watched is this list and nothing else */ if (drill) { const a = t ? MARK[t] : 2, b = (MARK[t + 1] || REPS + 1) - 1, made = a + Math.floor(r() * (b - a + 1)); out.put = put; out.t = t; out.made = made; out.seq = r.shuf(Array.from({ length: REPS }, (_, i) => i < made ? 1 : 0)); }
  if (what === 'role') { const k = x || m.ro, a = R.pts(m, k); out.ev = R.add(S, m, k, SESSION * R.speed(S, m, k) * ROLE_[t]); out.r = k; out.up = R.pts(m, k) - a; out.ev.push(...R.open(S, m)); }
  else if (what === 'skill') { const gap = m.pt - m.o, z = SKILL_[t], n = gain(m, x, gap, z), up = rate(m, gap, z); if (gap >= 1) m.xp = clamp((X().settleXp(S, m).xp) + clamp(PUSH[0] + gap * PUSH[1], 0, PUSH[2]) * (.7 + .6 * z) - up, 0, .99); m[x] += n; m.o = Math.min(m.pt, m.o + up); if (n) { m.sg = m.sg || {}; m.sg[x] = (m.sg[x] || 0) + n; m.pop += n; } out.n = n; out.up = up; out.range = q.r; }
  else if (what === 'second') { m.r2 = x; if (m.rp[x] == null) m.rp[x] = 0; out.ev = R.add(S, m, x, SECOND); out.r = x; }
  else { out.was = X().pot(S, m); m.sc = (m.sc || 0) + 1; out.now = X().pot(S, m); }
  return out; };
})(typeof window !== 'undefined' ? window : globalThis);
