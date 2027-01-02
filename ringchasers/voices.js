/* RUN THE RAFTERS: THE PEOPLE IN YOUR CLUB TALK TO YOU. You are the GM. Your head coach, the owner and your star say what just happened, in character,
   when it happens. A scout, a trainer and the three writers put in a word now and then.
   HOW IT WORKS. ui.js calls VOICES.screen(page) when a page is up and VOICES.event() when something is saved. This file then looks at the run (S), compares it with
   what it saw last time, and asks every trigger in the table below if it has something true to say. The most important one speaks. One small one runs along the top.
   The rest go in the log. Nothing here changes a rule of the game, but for what you answer the star (ASKS), and that is stated on the button.
   TWO WEIGHTS. 2: a message, with the person standing there. 1: a ticker, one line that needs no tap.
   THE BUDGET is BUDGET below. A message only ever comes up on a page that is home or awards night, where there is no choice on the table.
   What is said is in voices-lines.js. How it looks is in voices.css. What is kept is S.vox, so it is saved with the run. A run without one starts one. */
(function () {
const X = SIM, U = UI, D = X.DATA, B = BOOK, LINES = window.VOICE_LINES, app = document.getElementById('app'), GO = window.VOICES = {};
const BUDGET = { msg: 4, tick: 3, series: 2, spring: 8, quiet: 1, page: 4, floor: { P: 0, G: 46, B: 46, O: 0, A: 0 }, asks: 2 };          // messages and tickers a stretch, tickers a series and all spring, small news in the log a visit and all of it, how much a thing has to matter by where you are, questions a season
const EFFECT = { rest: 24, sleep: 8, sign: 6, restFans: .02, signFans: .015, cheap: .08, cheapFans: .02, kidBy: 2 };   // what an answer to the star does: energy, shares of your fans, a share of the last gate, stretches to keep your word on the kid
const OWNERS = [
  { n: 'Marian Holt', t: 'patient', role: 'Club owner', c: '#4a3f52', tie: '#d9b36a', look: { h: 69, w: 150, tone: 0, hair: 'bun', hairColor: 'grey', beard: 'none', gear: ['glasses'] } },
  { n: 'Vic Dragomir', t: 'hasty', role: 'Club owner', c: '#5b2a2a', tie: '#ffc24a', look: { h: 72, w: 215, tone: 1, hair: 'receding', hairColor: 'black', beard: 'mustache', gear: [] } },
  { n: 'Edna Purcell', t: 'tight', role: 'Club owner', c: '#3a4a44', tie: '#a7c4a0', look: { h: 67, w: 140, tone: 3, hair: 'curly', hairColor: 'grey', beard: 'none', gear: ['glasses'] } },
  { n: 'Sonny Delacroix', t: 'stars', role: 'Club owner', c: '#e9e2d0', tie: '#b22d7c', look: { h: 74, w: 190, tone: 2, hair: 'long', hairColor: 'black', beard: 'goatee', gear: [] } }];
/* a man in a slot is J. Tatum, and the slot knows who he is. People do not talk like that: a message and the log say his whole name, and the ticker, which has one line, says Tatum */
const MEN = {}, name = m => { const s = U.name(m); MEN[s] = m; return s; }, spoken = (S, v, tick) => { const m = typeof v === 'string' && MEN[v]; return m ? tick ? X.surname(m, S.roster) : m.n : v; };
const { usd, num, ord, city } = U, aW = s => B.SYS[s].work, wayN = s => B.SYS[s].n, mid = s => wayN(s).replace(/^The /, 'the '), last = n => { const s = X.initial({ n }); MEN[s] = MEN[s] || { n }; return s; }, and = l => l.join(', ').replace(/, ([^,]*)$/, ' and $1'), low = s => s[0].toLowerCase() + s.slice(1), cap = s => s[0].toUpperCase() + s.slice(1), clamp = X.clamp;
const SPOTW = ['point guard', 'shooting guard', 'small forward', 'power forward', 'center'], SKN = Object.fromEntries(U.SK4), WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six'], some = (n, w) => `${WORD[n] || n} ${w}${n === 1 ? '' : /ch$/.test(w) ? 'es' : 's'}`;

/* ---------- WHAT IS REMEMBERED ---------- */
const mem = S => S.vox || (S.vox = { seq: 0, seen: 0, n: S.n, log: [], last: {}, used: {}, now: null, snap: null, cnt: {}, beat: '', who: [], owe: null, due: [], asks: 0, askT: -9, star: null, peak: {}, hurtAt: {}, ser: '', met: 0 });
const owner = S => OWNERS[Math.floor(X.rng(S.seed + ':owner')() * OWNERS.length)], T_ = S => S.n * 5 + (S.phase === 'over' ? 4 : S.stretch), ref = m => ({ i: m.i, p: m.p, no: m.no, n: m.n });
const best = S => { const l = S.roster.filter(m => !m.out).sort(X.byO), old = l.find(m => m.i === mem(S).star); return old && old.o >= l[0].o ? old : l[0]; };
const snapOf = S => ({ n: S.n, h: S.hist.length, fans: S.fans, gym: S.gym, arena: S.arena, moves: S.moves || 0, slots: X.slotsOf(S), said: !!S.promise, lib: X.count(S), staff: Object.fromEntries(Object.entries(S.staff).map(([k, w]) => [k, w ? w.n : ''])), five: S.five.slice(), men: Object.fromEntries(S.roster.map(m => { const p = X.pot(S, m); return [m.i, [m.o, m.hurt || 0, p.lo, p.hi, m.with || 0, m.n]]; })) });
const gamesIn = (a, b) => X.GAMES.slice(a, b).reduce((x, y) => x + y, 0);

/* ---------- THE TRIGGER TABLE ----------
   on(id, who, weight, how much it matters, how long until it may be said again, where, how he moves, test)
   again: stretches, or 'y' once a season, or 'r' once a run. where: P before practice, G after it, B before the big night, O when the season is over, A awards night, S in a series.
   test(c) gives back the slots for the line, or nothing. In a slot list, _k is whom it is about (so the wait is his alone), _hot: you just did this, _must: it goes in the log whatever happens,
   _m: who of your men speaks, _ask: a question. c is what is true now: see look() */
const TABLE = GO.TABLE = {}, on = (id, who, w, pri, again, where, move, test) => { TABLE[id] = { id, who, w, pri, again, where, move, test }; };

/* the head coach */
on('c.hello', 'coach', 2, 95, 'r', 'PG', 'talk', c => c.S.n === 1 && c.V.met && { me: c.S.coach, a: aW(B.HEADS[c.S.coach][0]), b: aW(B.HEADS[c.S.coach][1]) });
on('c.open', 'coach', 2, 60, 'y', 'PG', 'shrug', c => c.fall && c.S.forgot > .05 && { pct: Math.round(c.S.forgot * 100) });
on('c.combo', 'coach', 2, 92, 0, 'G', 'fist', c => c.prac && c.P.found.length && { combo: B.combos[c.P.found[0]].n, of: and(B.combos[c.P.found[0]].of.map(d => B.D[d].n)), _k: c.P.found[0], _must: 1 });
on('c.role', 'coach', 2, 95, 0, 'G', 'fist', c => { const e = c.prac && (c.P.roles || []).find(e => e.k === 'open' && e.first), m = e && X.man(c.S, e.i); return m && { man: name(m), role: ROLES.R[e.r].a, does: ROLES.R[e.r].do, _k: e.r, _must: 1 }; });
on('c.master', 'coach', 2, 56, 1, 'G', 'nod', c => { const e = c.prac && (c.P.roles || []).find(e => e.k === 'master'), m = e && X.man(c.S, e.i); return m && { man: name(m), role: ROLES.R[e.r].a, does: ROLES.R[e.r].do, _k: m.i }; });
on('c.film', 'coach', 1, 62, 'r', 'PG', 'nod', c => c.S.filmGot > 0 && {});
on('c.again', 'coach', 1, 30, 2, 'G', 'nod', c => { const k = c.prac && c.P.combos.find(q => !c.P.found.includes(q)); return k && { combo: B.combos[k].n }; });
on('c.drill', 'coach', 1, 46, 1, 'PG', 'nod', c => c.got.length && c.got[c.got.length - 1].why && { drill: B.D[c.got[c.got.length - 1].id].n });
on('c.hot', 'coach', 1, 40, 2, 'G', 'nod', c => { const s = c.prac && c.P.steps.find(q => q.hot), m = s && X.man(c.S, s.hot); return m && { man: name(m) }; });
on('c.snag', 'coach', 1, 38, 2, 'G', 'down', c => { const s = c.prac && c.P.steps.find(q => q.snag), m = s && X.man(c.S, s.snag); return m && { man: name(m) }; });
on('c.skill', 'coach', 1, 34, 1, 'G', 'nod', c => { const g = c.prac && c.gains.filter(q => q.n > 1).sort((a, b) => b.n - a.n)[0]; return g && { man: name(g.m), skill: SKN[g.sk], n: g.n }; });
on('c.ovr', 'coach', 2, 57, 2, 'G', 'nod', c => { const m = c.prac && c.ups.sort(X.byO)[0]; return m && { man: name(m), o: m.o, _k: m.i }; });
on('c.rise', 'coach', 2, 66, 'y', 'GB', 'fist', c => { const m = c.S.roster.filter(m => X.isKid(m) && m.was && m.o - m.was >= 3 && (m.got || 0) > 1).sort((a, b) => b.o - b.was - a.o + a.was)[0]; return m && { man: name(m), o: m.o, was: m.was, _k: m.i }; });
const nameUp = (k, first) => c => { const e = c.prac && (c.P.names || []).find(e => e.k === k && !!e.first === first); return e && { team: wayN(e.m), work: aW(e.m), perk: X.who(c.S, 'me').now, step: B.STEPS[e.s], was: e.was && mid(e.was), _k: e.m + e.s, _must: 1 }; };
on('c.name', 'coach', 2, 93, 0, 'G', 'fist', nameUp('up', true)); on('c.step', 'coach', 2, 94, 0, 'G', 'fist', nameUp('up', false)); on('c.turn', 'coach', 2, 93, 0, 'G', 'talk', nameUp('new', false));
const slipped = k => c => { const e = c.h && (c.h.names || []).find(e => e.k === k); return e && { team: wayN(e.m), work: aW(e.m), _must: 1 }; };
on('c.fade', 'coach', 2, 96, 0, 'PO', 'down', slipped('warn')); on('c.slip', 'coach', 2, 97, 0, 'PO', 'down', slipped('down'));
on('c.cap', 'coach', 2, 48, 'y', 'G', 'shrug', c => { const G = c.S.id.m && X.progress(c.S), q = G && G.kind === 'men' && B.SYS[G.m]; return q && { team: q.n, work: q.work, men: q.men }; });
on('c.clash', 'coach', 2, 63, 1, 'G', 'down', c => { const q = c.prac && c.P.newClash[0]; return q && { d1: B.D[q[0]].n, d2: B.D[q[1]].n, _must: 1 }; });
on('c.heavy', 'coach', 1, 44, 2, 'G', 'down', c => c.prac && c.P.heavy && {});
on('c.legs2', 'coach', 2, 68, 2, 'PG', 'down', c => c.worn.length > 1 && { _who: c.worn.slice(0, 2), a: name(c.worn[0]), b: name(c.worn[1]), en: Math.round(c.worn[0].en) });
on('c.legs1', 'coach', 1, 50, 1, 'PG', 'down', c => c.worn.length && { _who: [c.worn[0]], man: name(c.worn[0]), en: Math.round(c.worn[0].en), _k: c.worn[0].i });
on('c.fresh', 'coach', 1, 22, 'y', 'PG', 'nod', c => { const f = c.five; return c.S.stretch > 1 && f.every(m => m.en >= 80) && { en: Math.round(f.reduce((a, m) => a + m.en, 0) / 5) }; });
on('c.next', 'coach', 2, 53, 1, 'P', 'talk', c => { const W = X.who(c.S, c.S.now.big); return !X.lastMet(c.S) && { city: city(c.S.now.big), team: W.n, perk: W.now, ans: W.ans[0].n, _k: c.S.n + '.' + c.S.stretch }; });
on('c.foe', 'coach', 2, 74, 'y', 'P', 'fist', c => c.S.stretch === 0 && c.S.now.foe && { city: city(c.S.now.big) });
on('c.old.lost', 'coach', 2, 70, 'y', 'PB', 'fist', c => { const o = X.lastMet(c.S); return o && !o.won && { city: city(c.S.now.big), by: last(o.by) }; });
on('c.old.won', 'coach', 2, 58, 'y', 'PB', 'talk', c => { const o = X.lastMet(c.S); return o && o.won && { city: city(c.S.now.big) }; });
on('c.deadline', 'coach', 2, 79, 'y', 'P', 'talk', c => c.S.stretch === X.DEADLINE - 1 && X.tradeOpen(c.S) && { left: some(X.TRADES - (c.S.moves || 0), 'trade') + ' left', _must: 1 });
on('c.new', 'coach', 2, 73, 0, 'P', 'nod', c => { const m = c.in.find(m => c.S.five.includes(m.i)); return m && { man: name(m), pos: SPOTW[c.S.five.indexOf(m.i)], o: m.o, _k: m.i, _hot: 1 }; });
on('c.depth', 'coach', 1, 42, 0, 'P', 'nod', c => { const m = c.in.find(m => !c.S.five.includes(m.i)); return m && { man: name(m), o: m.o, _k: m.i }; });
on('c.left', 'coach', 2, 76, 0, 'P', 'shrug', c => { const i = c.out.find(i => c.old.five.includes(i)); return i && { man: last(c.old.men[i][5]), _k: i, _hot: 1, _must: 1 }; });
on('c.earned', 'coach', 2, 62, 2, 'PG', 'talk', c => { const l = X.lineup(c.S), q = l.moves.filter(x => x.from < 0); return l.gap >= .3 && q.length === 1 && { man: name(q[0].m), _who: [q[0].m], _k: q[0].m.i }; });
on('c.offpos', 'coach', 1, 45, 2, 'PG', 'shrug', c => { const l = c.five.map((m, k) => ({ m, k, v: X.offPts(m, k) })).filter(x => x.v >= 6).sort((a, b) => b.v - a.v)[0]; return l && { man: name(l.m), pos: SPOTW[l.k], pts: l.v }; });
on('c.thin', 'coach', 2, 65, 3, 'PG', 'shrug', c => { const k = SPOTW.findIndex((_, k) => !c.S.roster.some(m => X.fit(m) && !X.steps(m, k))); return k >= 0 && { pos: SPOTW[k], _k: k }; });
on('c.road.up', 'coach', 2, 60, 1, 'B', 'fist', c => c.road && c.rw / c.rn >= .62 && { w: c.rw, l: c.rn - c.rw, city: city(c.S.now.big) });
on('c.road.down', 'coach', 2, 59, 1, 'B', 'down', c => c.road && c.rw / c.rn <= .34 && { w: c.rw, l: c.rn - c.rw, city: city(c.S.now.big) });
on('c.road.even', 'coach', 1, 43, 0, 'B', 'nod', c => c.road && c.rw / c.rn > .34 && c.rw / c.rn < .62 && { w: c.rw, l: c.rn - c.rw });
on('c.sysw', 'coach', 2, 61, 2, 'B', 'nod', c => { const d = c.road && c.N.at.won >= 3 && X.did(c.N.at.log, c.N.at.n)[0]; return d && { n: c.N.at.won, cnt: num(d.n), what: d.many }; });
on('c.eve', 'coach', 2, 54, 1, 'B', 'talk', c => { const m = X.clubMen(c.S, c.S.now.big).sort(X.byO)[0]; return m && { man: name(m), city: city(c.S.now.big), o: m.o, _k: c.S.n + '.' + c.S.stretch }; });
on('c.slots', 'coach', 2, 72, 0, 'P', 'fist', c => !c.opening && c.old && X.slotsOf(c.S) > c.old.slots && { n: X.slotsOf(c.S), _k: X.slotsOf(c.S), _hot: 1 });
on('c.camp', 'coach', 1, 36, 'y', 'P', 'nod', c => c.opening && c.S.camp && c.S.camp.length && { man: last(c.S.camp[0]) });
on('c.sum', 'coach', 1, 48, 0, 'PO', 'nod', c => c.h && { w: c.h.W, l: c.h.L, _must: 1 });
on('c.back', 'coach', 2, 67, 0, 'P', 'nod', c => !c.S.staff.trainer && c.healed && { ...c.healed, _must: 1 });
on('c.range', 'coach', 2, 71, 'y', 'P', 'talk', c => !c.S.staff.scouts && c.range && { ...c.range });
/* in a series: along the top of the series page. First how it stands, then, for a night that was worth a word, what kind of night it was. GO.event picks one of them, and says how often he may */
const ser = (f) => c => { const q = c.ser; return q && f(q) && { x: Math.max(q.x, q.y), y: Math.min(q.x, q.y), city: q.city, _must: 1 }; }, game = f => c => { const q = c.ser; return q && !q.done && q.a != null && f(q, q.a - q.b) && { a: q.a, b: q.b, by: Math.abs(q.a - q.b), city: q.city, _must: 1 }; }, FARB = 15, NEARB = 3;
on('c.up', 'coach', 1, 50, 0, 'S', 'nod', ser(q => !q.done && q.x > q.y && q.x < q.need - 1)); on('c.down', 'coach', 1, 50, 0, 'S', 'down', ser(q => !q.done && q.x < q.y && q.y < q.need - 1)); on('c.tied', 'coach', 1, 50, 0, 'S', 'talk', ser(q => !q.done && q.x === q.y));
on('c.brink', 'coach', 1, 60, 0, 'S', 'fist', ser(q => !q.done && q.x < q.y && q.y === q.need - 1)); on('c.point', 'coach', 1, 60, 0, 'S', 'fist', ser(q => !q.done && q.x > q.y && q.x === q.need - 1)); on('c.won', 'coach', 1, 70, 0, 'S', 'fist', ser(q => q.done && q.won && !q.champ)); on('c.lost', 'coach', 1, 70, 0, 'S', 'down', ser(q => q.done && !q.won));
on('c.s.otw', 'coach', 1, 80, 0, 'S', 'fist', game((q, d) => q.ot && d > 0)); on('c.s.otl', 'coach', 1, 80, 0, 'S', 'down', game((q, d) => q.ot && d < 0)); on('c.s.close', 'coach', 1, 74, 0, 'S', 'fist', game((q, d) => !q.ot && d > 0 && d <= NEARB)); on('c.s.heart', 'coach', 1, 74, 0, 'S', 'down', game((q, d) => !q.ot && d < 0 && -d <= NEARB));
on('c.s.big', 'coach', 1, 72, 0, 'S', 'nod', game((q, d) => d >= FARB)); on('c.s.rout', 'coach', 1, 72, 0, 'S', 'down', game((q, d) => -d >= FARB)); on('c.s.road', 'coach', 1, 58, 0, 'S', 'fist', game((q, d) => q.home === false && d > 0)); on('c.s.home', 'coach', 1, 52, 0, 'S', 'nod', game((q, d) => q.home === true && d > 0)); on('c.s.lhome', 'coach', 1, 58, 0, 'S', 'down', game((q, d) => q.home === true && d < 0)); on('c.s.lroad', 'coach', 1, 52, 0, 'S', 'down', game((q, d) => q.home === false && d < 0));

/* the club owner */
on('o.hello', 'owner', 2, 99, 'r', 'P', 'talk', c => c.S.n === 1 && !c.S.promise && { me: owner(c.S).n, club: c.S.club.name });
on('o.aim', 'owner', 2, 75, 'y', 'P', 'talk', c => c.opening && !c.S.promise && c.S.n < X.YEARS && { n: c.S.n, of: X.YEARS, tickets: usd(c.S.tickets) });
on('o.guide', 'owner', 2, 98, 'r', 'P', 'nod', c => c.S.n === 2 && !c.S.off && !!c.S.gd && !!c.S.gd.on && { club: c.S.club.name });
on('o.last', 'owner', 2, 96, 'y', 'P', 'talk', c => c.opening && !c.S.promise && c.S.n === X.YEARS && { n: c.S.n, of: X.YEARS });
on('o.after', 'owner', 2, 90, 'r', 'P', 'nod', c => c.opening && c.S.decade && { score: num(c.S.decade.score) });
on('o.said', 'owner', 2, 64, 'y', 'P', 'nod', c => c.said && { promise: c.S.promise.t, fans: num(c.S.fans), _hot: 1 });
on('o.track.up', 'owner', 2, 55, 'y', 'PGB', 'nod', c => c.track && c.track[0] >= 1 && c.track[0] < c.track[1] && c.track[0] / c.track[1] >= c.S.stretch / 4 && { at: c.track[0], need: c.track[1] });
on('o.track.down', 'owner', 2, 69, 'y', 'PGB', 'shrug', c => c.track && c.track[0] / c.track[1] < c.S.stretch / 4 - .1 && { at: c.track[0], need: c.track[1] });
on('o.reached', 'owner', 2, 86, 'y', 'P', 'fist', c => c.S.stretch && c.pat && !c.S.promise.done && X.promiseAt(c.S) && PROMISES.state(c.S).ok && c.pat[0] >= c.pat[1] && { promise: c.S.promise.t });
on('o.kept', 'owner', 2, 88, 'y', 'A', 'fist', c => c.S.promise && c.S.promise.kept && !c.S.promise.mid && { promise: c.S.promise.t, prize: low(U.prize(c.S.promise)), _must: 1 });
on('o.broke', 'owner', 2, 91, 'y', 'A', 'down', c => c.S.promise && c.S.promise.done && !c.S.promise.kept && { promise: c.S.promise.t, lost: num(c.S.promise.lost), _must: 1 });
on('o.dead', 'owner', 2, 70, 'y', 'P', 'down', c => c.S.stretch && c.S.promise && !c.S.promise.done && PROMISES.state(c.S).dead && { promise: c.S.promise.t });
on('o.vow.on', 'owner', 2, 87, 'y', 'A', 'nod', c => { const v = c.S.promise && c.S.promise.mid ? { t: c.S.promise.t, k: 1 } : c.vow && c.vow.mid ? c.vow : null; return v && { promise: v.t, k: WORD[v.k], left: some(3 - v.k, 'season'), _must: 1 }; });
on('o.vow.kept', 'owner', 2, 95, 'y', 'A', 'cheer', c => c.vow && !c.vow.mid && c.vow.kept && { promise: c.vow.t, prize: PROMISES.prize(c.vow), _must: 1 });
on('o.vow.broke', 'owner', 2, 92, 'y', 'A', 'down', c => c.vow && !c.vow.mid && !c.vow.kept && { promise: c.vow.t, lost: num(c.vow.lost), _must: 1 });
on('o.held', 'owner', 2, 76, 'y', 'P', 'shrug', c => c.fall && c.S.vow && c.S.vow.held > 0 && { held: usd(c.S.vow.held) });
on('c.vow', 'coach', 2, 63, 'y', 'P', 'nod', c => c.said && /play|build/.test(c.S.promise.kind) && !c.S.promise.years && { promise: c.S.promise.t, _hot: 1 });
const books = c => ({ in: usd(c.h.gate + (c.h.tv || 0)), gate: usd(c.h.gate), bills: usd(c.h.wages), net: usd(Math.abs(X.netOf(c.h))), _must: 1 });
on('o.up', 'owner', 2, 71, 0, 'PO', 'nod', c => c.h && !c.h.topup && X.netOf(c.h) >= 0 && books(c));
on('o.down', 'owner', 2, 77, 0, 'PO', 'down', c => c.h && !c.h.topup && X.netOf(c.h) < 0 && books(c));
on('o.topup', 'owner', 2, 89, 0, 'PO', 'down', c => c.h && c.h.topup && { loan: usd(c.h.topup), _must: 1 });
on('o.debt', 'owner', 2, 61, 'y', 'PG', 'down', c => c.fall && c.S.paidBack > 0 && { paid: usd(c.S.paidBack) });
const was = c => c.h && c.S.hist.length > 1 && c.S.hist[c.S.hist.length - 2].gate;
on('o.gate.up', 'owner', 1, 47, 1, 'PO', 'nod', c => was(c) && c.h.gate > was(c) * 1.1 && { gate: usd(c.h.gate), was: usd(was(c)) });
on('o.gate.down', 'owner', 1, 49, 1, 'PO', 'down', c => was(c) && c.h.gate < was(c) * .92 && { gate: usd(c.h.gate), was: usd(was(c)) });
on('o.sold', 'owner', 2, 63, 'y', 'PGB', 'fist', c => c.lh && c.lh.sold && c.lh.seats === X.seats(c.S) && c.S.arena < 2 && { seats: num(c.lh.seats) });
on('o.soldmax', 'owner', 1, 52, 'y', 'PGB', 'fist', c => c.lh && c.lh.sold && c.lh.seats === X.seats(c.S) && c.S.arena === 2 && { seats: num(c.lh.seats) });
on('o.empty', 'owner', 2, 73, 'y', 'PGB', 'down', c => c.lh && c.lh.seats === X.seats(c.S) && c.lh.draw < c.lh.seats * .72 && { draw: num(c.lh.draw), seats: num(c.lh.seats) });
on('o.fans.up', 'owner', 2, 65, 2, 'P', 'fist', c => c.h && Math.floor(c.S.fans / 5000) > Math.floor(c.old.fans / 5000) && { fans: num(c.S.fans), _k: Math.floor(c.S.fans / 5000) });
on('o.fans.down', 'owner', 2, 66, 2, 'P', 'down', c => c.h && c.old.fans - c.S.fans >= 150 && { lost: num(c.old.fans - c.S.fans), fans: num(c.S.fans) });
on('o.over', 'owner', 2, 74, 2, 'PGB', 'down', c => X.tax(c.S) > 0 && { over: usd(-X.room(c.S)), tax: usd(X.tax(c.S)) });
on('o.near', 'owner', 1, 41, 'y', 'PGB', 'talk', c => { const q = X.lineIf(c.S, 0); return q.near && q.room > 0 && { room: usd(q.room) }; });
on('o.room', 'owner', 2, 56, 'y', 'PGB', 'talk', c => X.room(c.S) > X.lineOf(c.S) * .16 && !X.full(c.S) && { room: usd(X.room(c.S)) });
on('o.rich', 'owner', 2, 57, 'y', 'PGB', 'shrug', c => c.S.cash >= 700 * X.dear(c.S) && (c.S.gym < 2 || c.S.arena < 2) && { cash: usd(c.S.cash) });
on('o.low', 'owner', 1, 51, 2, 'PG', 'down', c => c.S.cash < 160 * X.dear(c.S) && { cash: usd(c.S.cash) });
on('o.gym', 'owner', 2, 82, 0, 'P', 'nod', c => c.old && !c.opening && c.S.gym > c.old.gym && { cost: usd(X.costOf(c.S, 'gym', c.S.gym - 1)), _k: c.S.gym, _hot: 1 });
on('o.rebrand', 'owner', 2, 94, 'y', 'P', 'talk', c => c.S.rebrand && c.S.rebrand.n === c.S.n && { club: c.S.club.name, lost: num(c.S.rebrand.lost), _must: 1, _hot: 1 });
on('o.arena', 'owner', 2, 83, 0, 'P', 'fist', c => c.old && !c.opening && c.S.arena > c.old.arena && { cost: usd(ARENA.costAt(c.S, 'deck', ARENA.lv(c.S, 'deck') - 1)), seats: num(X.seats(c.S)), _k: c.S.arena, _hot: 1 });
on('o.hire', 'owner', 1, 52, 0, 'P', 'nod', c => c.hired && { man: c.hired.n, pay: usd(c.hired.pay), _k: c.hired.n });
on('o.sign', 'owner', 2, 70, 0, 'P', 'shrug', c => { const m = c.in.slice().sort((a, b) => b.pay - a.pay)[0]; return m && m.pay >= X.lineOf(c.S) * .13 && { man: name(m), pay: usd(m.pay), _k: m.i, _hot: 1 }; });
/* what came to the club on awards night (awards.js) */ const won7 = (c, k) => (c.S.hall ? c.S.hall.trophies : []).find(q => q.k === k && q.y === c.S.year);
const mood = k => c => { if (c.S.stretch < 2 || !c.S.hist.length) return; const N = UI.now(c.S), T = X.standings(N), r = T.findIndex(x => x.me) + 1, C = X.cut(c.S), give = { patient: 5, hasty: 1, tight: 3, stars: 3 }[c.boss.t] + (c.S.n === 1 ? 3 : 0) + Math.min(3, (c.S.hall && c.S.hall.won) || 0), m = r <= C * (c.S.n === 1 ? .9 : .6) ? 'up' : r > C + give ? 'down' : 'ok'; return m === k && { rank: ord(r), clubs: T.length, w: N.W, l: N.L }; };
on('o.mood.up', 'owner', 2, 67, 'y', 'PGB', 'fist', mood('up')); on('o.mood.ok', 'owner', 2, 52, 'y', 'PGB', 'shrug', mood('ok')); on('o.mood.down', 'owner', 2, 72, 'y', 'PGB', 'down', c => !X.perk(c.S, 'quiet') && mood('down')(c));
on('o.streak', 'owner', 2, 60, 2, 'PGB', 'fist', c => c.S.streak > 1 && { n: WORD[c.S.streak] || c.S.streak, pct: 5 * Math.min(4, c.S.streak) });
const line = k => c => { if (c.S.po || c.S.post) return; const N = UI.now(c.S), T = X.standings(N), C = X.cut(c.S), up = T.filter(x => !x.me && x.W > N.W).length, tie = T.filter(x => !x.me && x.W === N.W).length, m = up >= C ? 'out' : up + tie < C ? 'in' : 'edge'; return m === k && { w: N.W, l: N.L, cut: C, _must: 1 }; };
on('o.in', 'owner', 2, 93, 'y', 'O', 'fist', line('in')); on('o.out', 'owner', 2, 92, 'y', 'O', 'down', line('out')); on('o.edge', 'owner', 2, 94, 'y', 'O', 'shrug', line('edge'));
on('o.title', 'owner', 2, 100, 'y', 'A', 'cheer', c => c.S.po.champ.me && { w: c.S.W, _must: 1 });
on('o.fell', 'owner', 2, 80, 'y', 'A', 'shrug', c => c.fell && c.fell.k > 0 && { rounds: some(c.fell.k, 'round'), city: c.fell.city, _must: 1 });
on('o.early', 'owner', 2, 85, 'y', 'A', 'down', c => c.fell && !c.fell.k && { city: c.fell.city, _must: 1 });
on('o.best', 'owner', 2, 90, 'y', 'A', 'fist', c => c.S.years.length > 2 && c.S.years.slice(0, -1).every(y => y.W < c.S.W) && { w: c.S.W, _must: 1 });
on('o.exec', 'owner', 2, 95, 'y', 'A', 'fist', c => won7(c, 'eoy') && { club: c.S.club.name, _must: 1 });
on('o.prize', 'owner', 2, 83, 'y', 'A', 'nod', c => { const q = won7(c, 'mvp') || won7(c, 'dpoy') || won7(c, 'roy') || won7(c, 'mip') || won7(c, 'six'); return q && { man: q.n, _must: 1 }; });
on('c.prize', 'coach', 2, 84, 'y', 'A', 'nod', c => won7(c, 'coy') && { club: c.S.club.name, _must: 1 });
on('o.decade', 'owner', 2, 97, 'r', 'A', 'talk', c => c.S.n === X.YEARS && c.S.decade && { of: X.YEARS });

/* the star: your best man. What he asks is in ASKS */
on('s.first', 'star', 2, 71, 'r', 'GB', 'talk', c => c.S.n === 1 && { o: c.star.o });
on('s.new', 'star', 2, 78, 1, 'P', 'nod', c => c.newStar && { o: c.star.o, _k: c.star.i });
on('s.back', 'star', 2, 58, 'y', 'PGB', 'talk', c => c.fall && c.star.with > 1 && !c.newStar && { n: WORD[c.star.with] || c.star.with });
const big = c => ({ city: city(c.h.big0), a: Math.max(...c.h.big), b: Math.min(...c.h.big), gap: some(Math.abs(c.h.big[0] - c.h.big[1]), 'point') });
on('s.win', 'star', 2, 73, 0, 'PO', 'fist', c => c.h && c.h.won && c.h.hero !== c.star.n && { ...big(c), _must: 1 });
on('s.win.me', 'star', 2, 75, 0, 'PO', 'fist', c => c.h && c.h.won && c.h.hero === c.star.n && { ...big(c), _must: 1 });
on('s.loss', 'star', 2, 75, 0, 'PO', 'down', c => c.h && !c.h.won && c.h.big[1] - c.h.big[0] > 3 && { ...big(c), _must: 1 });
on('s.loss.close', 'star', 2, 74, 0, 'PO', 'down', c => c.h && !c.h.won && c.h.big[1] - c.h.big[0] <= 3 && { ...big(c), by: last(c.h.hero), _must: 1 });
on('s.streak', 'star', 2, 62, 3, 'PB', 'fist', c => c.S.streak > 2 && { n: WORD[c.S.streak] || c.S.streak });
on('s.high', 'star', 2, 77, 2, 'P', 'fist', c => c.h && c.h.pct >= .66 && { w: c.h.W, l: c.h.L });
on('s.low', 'star', 2, 78, 2, 'P', 'down', c => c.h && c.h.pct <= .3 && { w: c.h.W, l: c.h.L });
on('s.like', 'star', 2, 74, 0, 'P', 'nod', c => { const m = c.in.slice().sort(X.byO)[0], l = c.S.roster.filter(q => !c.in.includes(q)).sort(X.byO); return m && m !== c.star && l[2] && m.o >= l[2].o && { man: name(m), o: m.o, _k: m.i, _hot: 1 }; });
on('s.gone', 'star', 2, 81, 0, 'P', 'down', c => { const i = c.out.find(i => c.old.men[i][4] > 2); return i && { man: last(c.old.men[i][5]), n: cap(WORD[c.old.men[i][4]] || '' + c.old.men[i][4]), _k: i, _hot: 1 }; });
on('s.sys', 'star', 2, 55, 'y', 'GB', 'nod', c => c.S.id.s > 1 && { team: wayN(c.S.id.m) });
on('s.mark', 'star', 2, 66, 'y', 'PGB', 'fist', c => c.star.with > 1 && c.V.peak[c.star.i] && c.star.o > c.V.peak[c.star.i] && { o: c.star.o });
on('s.years', 'star', 2, 59, 'y', 'PGB', 'talk', c => c.fall && c.star.with >= 4 && { n: WORD[c.star.with] ? cap(WORD[c.star.with]) : c.star.with });
on('s.rook', 'star', 2, 65, 'y', 'PGB', 'nod', c => { const m = c.S.roster.filter(m => m.home && m.y === 1 && !m.out && m !== c.star).sort((a, b) => X.pot(c.S, b).mid - X.pot(c.S, a).mid)[0]; return m && { kid: name(m), pot: U.potT(m) }; });
on('s.sit', 'star', 2, 57, 'y', 'PGB', 'shrug', c => { const lo = Math.min(...c.five.map(m => m.o)), m = c.S.roster.filter(m => X.fit(m) && !c.S.five.includes(m.i) && !m.st && m.y > 3 && m.o >= lo && m !== c.star).sort(X.byO)[0]; return c.S.stretch > 1 && m && { man: name(m), o: m.o, _who: [m] }; });
on('s.kids', 'star', 2, 51, 'y', 'PGB', 'shrug', c => c.star.y > 5 && c.S.roster.filter(X.isKid).length > 5 && {});
on('s.hurt', 'star', 2, 87, 0, 'P', 'down', c => c.starHurt && { out: some(c.star.hurt, 'stretch'), _must: 1 });
on('s.healed', 'star', 2, 85, 0, 'P', 'fist', c => c.starBack && { games: c.starBack, _must: 1 });
on('s.bench', 'star', 2, 82, 1, 'PG', 'shrug', c => X.fit(c.star) && !c.S.five.includes(c.star.i) && { o: c.star.o });
on('s.old.foe', 'star', 2, 69, 'y', 'B', 'fist', c => c.S.stretch === 0 && c.S.now.foe && c.star.with > 1 && { city: city(c.S.now.big) });
on('s.title', 'star', 2, 99, 'y', 'A', 'cheer', c => c.S.po.champ.me && { club: c.S.club.name, _must: 1 });
on('s.out', 'star', 2, 82, 'y', 'A', 'down', c => c.fell && { city: c.fell.city, x: c.fell.x, y: c.fell.y, _must: 1 });
on('s.missed', 'star', 2, 81, 'y', 'A', 'down', c => !c.S.po.made && { w: c.S.W, _must: 1 });
on('s.end', 'star', 2, 72, 'y', 'PGB', 'shrug', c => c.fall && X.nearEnd(c.S, c.star) && {});

/* one of your best men, whose mood changed when the last stretch or season ended (mood.js). One of them at most, and what he says is the reason the engine holds */
const moody = c => { const l = c.S.roster.filter(m => !m.out).sort(X.byO).slice(0, 5); return ((c.S.mood || {}).news || []).map(e => ({ e, m: l.find(m => m.i === e.i) })).filter(q => q.m && (q.m.md || 0) === q.e.v && q.m.mw && q.m.mw[0] === q.e.k); }, asksOut = c => MOOD.answers(c.S);
for (const [k, move] of [['bench', 'shrug'], ['lose', 'down'], ['dry', 'down'], ['pay', 'shrug'], ['role', 'shrug'], ['friend', 'down'], ['lied', 'down'], ['kept', 'fist']]) on('m.' + k, 'star', 2, 80, 1, 'P', move, c => { const q = !asksOut(c) && moody(c).filter(q => q.e.k === k).sort((a, b) => X.byO(a.m, b.m))[0], a = q && q.m.mw[1]; return q && { ...(k === 'bench' ? { n: some(a, 'stretch') } : k === 'lose' || k === 'dry' ? { n: MOOD.num(a) } : k === 'friend' ? { man: a } : {}), _m: q.m, _k: q.m.i }; });
/* it is said out loud, once, before anything else there is to say that day. It is never only a line in the log: that counts as said, and then he would never say it */
on('m.ask', 'star', 2, 130, 0, 'P', 'down', c => { const q = asksOut(c); return q && { _m: q.m, _k: q.a.y + q.m.i, _hot: 1 }; });

/* the rest, now and then */
on('k.range', 'scout', 2, 64, 'y', 'P', 'talk', c => c.S.staff.scouts && c.range && { ...c.range });
on('k.known', 'scout', 2, 60, 'y', 'P', 'nod', c => c.S.staff.scouts && c.known && { man: name(c.known), hi: X.pot(c.S, c.known).hi });
const klass = c => D.rookies.map(m => ({ m, p: X.pot(c.S, m) }));
on('k.sleeper', 'scout', 2, 76, 'y', 'A', 'talk', c => { if (!c.S.staff.scouts) return; const l = klass(c), q = l.filter(x => x.m.rank > 5).sort((a, b) => b.p.mid - a.p.mid)[0]; return q && l.filter(x => x.p.mid > q.p.mid).length < 6 && { man: q.m.n, rank: ord(q.m.rank), hi: q.p.hi }; });
on('k.board', 'scout', 1, 40, 'y', 'A', 'talk', c => { const m = c.S.staff.scouts && D.rookies[0]; return m && { man: m.n, o: m.o }; });
on('k.read', 'scout', 2, 56, 2, 'B', 'talk', c => { if (!c.S.staff.scouts) return; const W = X.who(c.S, c.S.now.big); return { city: city(c.S.now.big), team: W.n, perk: W.now }; });
on('t.back', 'trainer', 2, 67, 0, 'P', 'nod', c => c.S.staff.trainer && c.healed && { ...c.healed, _must: 1 });
on('t.risk', 'trainer', 2, 66, 2, 'PG', 'shrug', c => { const m = c.S.staff.trainer && c.five.filter(X.fit).sort((a, b) => X.hurtRisk(c.S, b) - X.hurtRisk(c.S, a))[0], r = m && X.hurtRisk(c.S, m); return r >= .08 && { _who: [m], man: name(m), risk: Math.round(r * 100), _k: m.i }; });
on('t.fresh', 'trainer', 1, 45, 'y', 'PGB', 'nod', c => c.S.staff.trainer && c.S.stretch > 0 && c.five.every(m => X.fit(m) && m.en >= 70) && { en: Math.round(c.five.reduce((a, m) => a + m.en, 0) / 5) });
on('t.low', 'trainer', 1, 49, 1, 'GB', 'shrug', c => { const m = c.S.staff.trainer && c.five.filter(m => X.fit(m) && m.en < 62).sort((a, b) => a.en - b.en)[0]; return m && { _who: [m], man: name(m), en: Math.round(m.en), _k: m.i }; });
on('t.clean', 'trainer', 1, 44, 2, 'P', 'nod', c => c.S.staff.trainer && c.h && !c.S.roster.some(m => m.hurt) && {});
on('w.combo', 'mina', 1, 43, 'y', 'PB', 'nod', c => { const n = c.S.hist.filter(h => h.combos).reduce((a, h) => a + h.combos.filter(k => c.S.found[k] === 1).length, 0); return c.S.stretch > 1 && n > 1 && n <= 6 && { n: WORD[n], club: c.S.club.name }; });
on('w.core', 'mina', 1, 45, 'y', 'PB', 'nod', c => { const n = c.five.filter(m => m.with > 2).length; return n > 2 && { n: WORD[n], club: c.S.club.name }; });
on('w.kid', 'mina', 1, 42, 'y', 'PB', 'talk', c => { const m = c.five.filter(m => X.isKid(m) && m !== c.star).sort(X.byO)[0]; return c.S.stretch > 0 && m && { kid: name(m), _k: m.i }; });
on('w.good', 'gus', 1, 44, 2, 'PO', 'nod', c => c.h && c.h.avg >= 7.5 && { club: c.S.club.name, w: c.S.W, l: c.S.L });
on('w.bad', 'dot', 1, 44, 2, 'PO', 'down', c => c.h && c.h.avg <= 4 && { club: c.S.club.name, w: c.S.W, l: c.S.L });
on('w.upset', 'mina', 1, 53, 1, 'B', 'nod', c => { const g = c.road && c.N.list.findLast(g => g.kind === 'upset'); return g && { city: city(g.t), club: c.S.club.name, us: g.s[0], them: g.s[1] }; });   // the score goes with it: he may have met the same club on a big night, and the line has to be about this game
on('w.table', 'dot', 1, 37, 'y', 'P', 'talk', c => { if (c.S.stretch < 1) return; const T = X.standings(UI.now(c.S)), r = T.findIndex(x => x.me) + 1; return r <= X.cut(c.S) / 2 && { rank: ord(r), clubs: T.length, club: c.S.club.name }; });
on('w.star', 'gus', 1, 46, 1, 'B', 'fist', c => { const g = c.road && c.N.list.findLast(g => g.kind === 'star'), m = g && X.man(c.S, g.who), n = g && /(\d+)/.exec(g.say); return m && n && { man: name(m), pts: +n[1], city: city(g.t) }; });

/* ---------- WHAT THE STAR ASKS ----------
   Two buttons. What each one does is written on it, and it is done here and nowhere else. A promise goes in V.owe and keep() watches it: he brings it up again, kept or not.
   glad is how he feels about your word. It moves one thing: what he asks for when his deal is up (SIM.GLAD a step, in dealsUp). */
const glad = (m, d) => { if (m) m.glad = clamp((m.glad || 0) + d, -3, 3); }, legs = (m, d) => { m.en = clamp(m.en + d, 10, 100); }, tens = v => Math.max(10, Math.round(v / 10) * 10);
/* what your word is worth: one step of glad, either way */
const stake = () => `Kept: his next deal costs ${Math.round(X.GLAD * 100)}% less. Broken: ${Math.round(X.GLAD * 100)}% more`;
const ASKS = GO.ASKS = {
  mate: { a: ['I\'ll get you help', d => `Add a man OVR ${d.need} or better before trades close. ${stake()}`], b: ['This is our group', () => 'You promise nothing'], doA: (S, V, m, d) => owe(S, V, m, 'mate', d) },
  legs: { a: ['Take a few nights', d => `His energy +${d.rest}. Fans -${num(d.fans)}`], b: ['I need you now', d => `He stays at ${d.en} energy`], doA: (S, V, m, d) => { legs(m, d.rest); S.fans -= d.fans; V.wait = { k: 'legs.good', by: m.i, t: T_(S), en: d.en }; }, doB: (S, V, m, d) => { V.wait = { k: 'legs.bad', by: m.i, t: T_(S), en: d.en }; } },
  deal: { a: ['You\'re staying', d => `His next deal costs ${d.pct}% less. You must keep him this summer`], b: ['We\'ll see', () => 'You promise nothing'], doA: (S, V, m, d) => { glad(m, 1); owe(S, V, m, 'deal', d); } },
  kid: { a: ['He gets a start', d => `Start ${d.kid} within ${d.by}. ${stake()}`], b: ['Not yet', () => 'You promise nothing'], doA: (S, V, m, d) => owe(S, V, m, 'kid', d) },
  tix: { a: ['Open the doors', d => `Costs ${usd(d.pay)}. Fans +${num(d.fans)}. His next deal costs ${Math.round(X.GLAD * 100)}% less`], b: ['Not this year', () => 'Nothing changes'], doA: (S, V, m, d) => { BOOKS.put(S, 'doors', -d.pay); S.fans += d.fans; glad(m, 1); V.due.push({ k: 'tix.owner', d: { cost: usd(d.pay) } }); } },
  loss: { a: ['Go see the fans', d => `Fans +${num(d.fans)}. His energy -${d.sign}`], b: ['Get some sleep', d => `His energy +${d.sleep}`], doA: (S, V, m, d) => { S.fans += d.fans; legs(m, -d.sign); }, doB: (S, V, m, d) => legs(m, d.sleep) }
};
const owe = (S, V, m, k, d) => { V.owe = { k, by: m.i, man: name(m), n: S.n, st: S.stretch, need: d.need, kid: d.kid, kidn: d.kidn, st0: d.st0, had: k === 'mate' ? S.roster.map(q => q.i) : null }; };
const asks = (id, pri, where, move, test) => on(`s.${id}.ask`, 'star', 2, pri, 'y', where, move, c => { if (c.V.asks >= BUDGET.asks || c.t - c.V.askT < 1 || !X.fit(c.star)) return; const d = test(c); return d && { ...d, _ask: id }; });
asks('mate', 80, 'PG', 'talk', c => { const l = c.S.roster.filter(m => !m.out).sort(X.byO); return !c.V.owe && c.S.promise && c.S.stretch < X.DEADLINE - 1 && X.tradeOpen(c.S) && l[2] && c.star.o - l[1].o >= 2 && { need: l[2].o + 1 }; });
asks('legs', 83, 'P', 'down', c => c.S.stretch > 0 && c.S.five.includes(c.star.i) && c.star.en <= 50 && { en: Math.round(c.star.en), rest: EFFECT.rest, fans: tens(c.S.fans * EFFECT.restFans) });
asks('deal', 79, 'PG', 'talk', c => !c.V.owe && c.S.stretch > 0 && c.star.yrs === 1 && !X.nearEnd(c.S, c.star) && { pct: Math.round(X.GLAD * 100) });
asks('kid', 72, 'PG', 'nod', c => { if (c.V.owe || c.S.stretch > 2 - EFFECT.kidBy + 1 || !c.S.promise) return; const k = c.S.roster.filter(m => m.y > 0 && m.y <= X.YOUNG && X.fit(m) && !m.st && !c.S.five.includes(m.i) && m !== c.star).sort((a, b) => X.pot(c.S, b).mid - X.pot(c.S, a).mid)[0]; if (!k) return; /* he says himself that the other man is better, so it has to be so: the best lineup does not want the kid, and somebody at a place of his has the higher number */ const over = c.five.filter((m, j) => X.plays(k, j)).sort(X.byO).pop(); return over && over.o > k.o && !X.bestFive(c.S).includes(k.i) && { kid: name(k), man: name(over), by: some(EFFECT.kidBy, 'stretch'), kidn: k.i, st0: k.st || 0 }; });
asks('tix', 72, 'P', 'talk', c => { const h = c.S.hist[c.S.hist.length - 1]; if (c.S.tix !== 2 || !h) return; const pay = Math.round(h.gate * EFFECT.cheap); return c.S.cash > pay + 150 * X.dear(c.S) && { pay, fans: tens(c.S.fans * EFFECT.cheapFans) }; });
asks('loss', 76, 'P', 'down', c => c.h && !c.h.won && { city: city(c.h.big0), fans: tens(c.S.fans * EFFECT.signFans), sign: EFFECT.sign, sleep: EFFECT.sleep });
/* and what he says later, when it is settled */
const later = (id, w, pri, move, who) => on('s.' + id, who || 'star', w, pri, 0, 'PGBOA', move, c => { const q = c.V.due.find(q => q.k === id), m = q && q.by && X.man(c.S, q.by); return q && (!q.by || m) && { ...q.d, _m: m, _due: q, _must: 1, _hot: 1, _k: c.V.seq }; });
later('mate.kept', 2, 90, 'fist'); later('mate.broke', 2, 88, 'down'); later('kid.kept', 2, 86, 'fist'); later('kid.broke', 2, 84, 'down'); later('deal.kept', 2, 92, 'nod'); later('deal.broke', 2, 91, 'down'); later('left', 2, 85, 'down'); later('legs.good', 2, 77, 'fist'); later('legs.bad', 2, 79, 'down'); later('tix.owner', 1, 54, 'shrug', 'owner');

/* is your word kept yet, or broken */
function keep(S, V, star) {
  const put = (k, by, d) => V.due.push({ k, by, d }), o = V.owe; V.due = V.due.filter(q => !q.by || X.man(S, q.by));
  if (V.wait && T_(S) > V.wait.t) { const m = X.man(S, V.wait.by), k = V.wait.k; V.wait.t + 1 === T_(S) && m && S.phase !== 'over' && (k === 'legs.good' ? m.en > V.wait.en : m.en <= V.wait.en) && put(k, m.i, { en: Math.round(m.en) }); V.wait = null; }
  if (!o) return; const m = X.man(S, o.by), out = (k, d, g, who) => { V.owe = null; glad(who, g); put(k, who.i, d); }, late = S.n > o.n || S.phase === 'over';
  if (o.k === 'deal') { if (S.n > o.n) m && (!m.out || DEV.down(m)) ? out('deal.kept', {}, 0, m) : out('deal.broke', { man: o.man }, -1, star); else if (!m) out('left', { man: o.man }, -1, star); return; }
  if (!m) return S.n > o.n ? void (V.owe = null) : out('left', { man: o.man }, -1, star);
  if (o.k === 'mate') { const q = S.roster.filter(q => !o.had.includes(q.i) && q.o >= o.need && !q.out).sort(X.byO)[0]; if (q && S.n === o.n) return out('mate.kept', { man: name(q), o: q.o }, 1, m); if (late || S.stretch >= X.DEADLINE) out('mate.broke', {}, -1, m); }
  if (o.k === 'kid') { const k = X.man(S, o.kidn); if (!k) { V.owe = null; return; } if (S.n === o.n && (k.st || 0) > o.st0) return out('kid.kept', { kid: name(k) }, 1, m); if (late || S.stretch - o.st >= EFFECT.kidBy) out('kid.broke', { kid: name(k) }, -1, m); }
}

/* ---------- LOOKING: everything the triggers may ask, worked out once a visit ---------- */
function look(S, where) {
  const V = mem(S), t = T_(S), old = V.snap; if (V.n !== S.n) { V.n = S.n; V.prev = V.used; V.used = {}; V.asks = 0; V.hurtAt = {}; V.log = V.log.filter(e => e.n >= S.n - 1); for (const k in V.last) if (TABLE[k.split(':')[0]].again !== 'r' && V.last[k][0] < t - 10) delete V.last[k]; } const key = S.n + '.' + S.stretch + '.' + where, star = best(S), fresh = old && old.n !== S.n, c = { S, V, t, where, key, old, star, boss: owner(S), five: X.five(S), h: null, in: [], out: [], got: [], hurt: null, newHurt: [], range: null };
  c.first = V.beat !== key; c.opening = where === 'P' && S.stretch === 0 && S.n > 1; c.fall = S.stretch === 0 && S.n > 1; c.lh = S.hist[S.hist.length - 1]; c.newStar = V.star && V.star !== star.i && !(S.n === 1 && !S.promise); c.worn = c.five.filter(m => m.en < 50).sort((a, b) => a.en - b.en);
  if (old && !fresh && S.hist.length > old.h) c.h = S.hist[S.hist.length - 1];
  if (old && !fresh) { const now = new Set(S.roster.map(m => m.i)); c.in = S.roster.filter(m => !old.men[m.i] && !(S.rookies || []).includes(m.i)); c.out = Object.keys(old.men).filter(i => !now.has(i)); for (const k in S.staff) { const w = S.staff[k]; if (w && old.staff[k] !== w.n) c.hired = w; } }
  if (old && X.count(S) > old.lib) c.got = S.got.filter(q => S.lib[q.id] && S.fresh[q.id]);
  c.said = where === 'P' && S.stretch === 0 && S.promise && old && !fresh && !old.said; c.pat = S.promise && X.promiseAt(S); c.track = where !== 'O' && S.stretch > 1 && S.promise && S.promise.c ? c.pat : null; c.vow = S.vow && S.vow.said;   // promises.js says what counts up, and how a vow from another year stands
  if (where === 'G' && U.P) { c.P = U.P; c.prac = c.first; const g = {}; c.ups = []; for (const s of c.P.steps) for (const q of s.men) { const k = q.i + q.sk; if (q.n) (g[k] = g[k] || { m: X.man(S, q.i), sk: q.sk, n: 0 }).n += q.n; if (q.up) { const m = X.man(S, q.i); if (m && !c.ups.includes(m)) c.ups.push(m); } } c.gains = Object.values(g).filter(q => q.m); }
  if (where === 'B' && U.N) { c.N = U.N; c.road = c.first; c.rn = c.N.list.length; c.rw = c.N.list.filter(g => g.w).length; }
  /* hurt and healed, and how many games that is */
  if (old && !fresh) for (const m of S.roster) { const o = old.men[m.i]; if (!o) continue; if (m.hurt && !o[1]) { V.hurtAt[m.i] = S.stretch; c.newHurt.push(m); } if (!m.hurt && o[1]) { const games = gamesIn(V.hurtAt[m.i] == null ? S.stretch - 1 : V.hurtAt[m.i], S.stretch); if (m === star) c.starBack = games; else c.healed = { man: name(m), en: Math.round(m.en), _k: m.i }; } }
  if (S.phase !== 'over') { c.starHurt = c.newHurt.includes(star); }
  /* a range that closed in */
  if (old) { const l = S.roster.filter(m => old.men[m.i] && m.y < X.PRIME).map(m => ({ m, o: old.men[m.i], p: X.pot(S, m) })).filter(x => x.o[3] - x.o[2] - (x.p.hi - x.p.lo) >= 2).sort((a, b) => b.p.hi - a.p.hi), q = l.find(x => !x.p.known); if (q) c.range = { man: name(q.m), lo: q.p.lo, hi: q.p.hi, was: `${q.o[2]} to ${q.o[3]}`, _k: q.m.i }; c.known = (l.find(x => x.p.known) || {}).m; }
  if (where === 'A') { const r = S.po.rounds, z = r[r.length - 1]; c.fell = z && !z.won ? { k: r.length - 1, city: z.opp.city, x: z.y, y: z.x } : null; }
  keep(S, V, star); return c;
}

/* ---------- ADVICE, AND IS IT TRUE ----------
   A line that tells you to do something carries a tag ([start] and so on, voices-lines.js). It is only said when the engine says so too, right now. l: the men it is about.
   rest: he has too little left, and there is a way to ease him that is not taken. start: Best lineup starts him and the team does not. sign: somebody you can sign makes the team better, and the forecast still ends in the black. build, seats: the same for the cheapest thing there is to build, and for more rows. film: there is somebody to spend it on */
const solvent = C => BOOKS.ahead(C).broke == null, built = (S, k) => { const c = k === 'gym' ? X.costOf(S, 'gym') : ARENA.price(S, k); if (c == null || c > S.cash) return false; const C = { ...S, cash: S.cash - c, house: { ...S.house } }; if (k === 'gym') C.gym = S.gym + 1; else C.house[k]++; return solvent(C); };
const ADVICE = GO.ADVICE = {
  rest: (S, l) => l.every(m => { const q = X.eases(S, m).night; return X.fit(m) && m.en < 58 && X.placeOf(S, m) !== 'out' && (!q.on && !q.no || X.level(m) >= 0); }),
  start: (S, l) => l.every(m => X.fit(m) && m.en >= 50 && !S.five.includes(m.i) && X.bestFive(S).includes(m.i)),
  sign: S => { const o = X.overall(S, 'me').o; return S.phase !== 'over' && (S.offers || []).filter(m => X.canSign(S, m, 1) && !S.roster.some(q => q.i === m.i)).sort(X.byO).slice(0, 3).some(m => { const C = X.trial(S, c => X.sign(c, m, 1)); return X.overall(C, 'me').o > o && solvent(C); }); },
  build: S => ['gym', ...ARENA.left(S)].some(k => built(S, k)), seats: S => built(S, 'deck'),
  film: S => S.roster.some(m => X.fit(m) && FILM.what(S, m).skill.some(q => q.ok))
}, TAG = /^\[(\w+)\] /;

/* ---------- WHICH GAME A LINE IS ABOUT ----------
   A line about a game is only shown while that game is still the last of its kind: a line may wait (behind a message, for a page), and another game may be over by then. kind: big, the last big night. road, the games before this one. ser, the last games of a series. next, the big night to come */
const ABOUT = GO.ABOUT = { big: /^s\.(win|loss)(\.(me|close|ask))?$/, ser: /^c\.(up|down|tied|brink|point|won|lost|s\.\w+)$/, road: /^(w\.(upset|star)|c\.(road\.\w+|sysw))$/, next: /^(c\.(next|eve|foe|old\.\w+)|k\.read|s\.old\.foe)$/ };
/* the last games of a series there have been, out of the run itself: the next ones are over the moment he plays them, and that is before their page has anything to say */
const liveOf = S => S.post && S.post.now && S.post.now.g.length && !S.post.now.won && !S.post.now.done ? S.post.now : null, serKey = S => { const q = S.post || S.po, z = q && (liveOf(S) || q.rounds[q.rounds.length - 1]); return z ? [S.n, z.left, z.g.length].join('.') : ''; };
const stamp = (S, id) => { const k = Object.keys(ABOUT).find(k => ABOUT[k].test(id)); return k && [k, S.n, k === 'ser' ? serKey(S) : S.hist.length + (k === 'big' ? '' : '.' + (S.now ? S.now.big : ''))].join(); }, still = e => !e.ev || e.ev === stamp(U.S, e.id);

/* ---------- WHO SPEAKS ---------- */
const poolOf = (S, id) => { const L = LINES[id]; return Array.isArray(L) ? [L, 0] : [[...(L[owner(S).t] || []), ...(L.all || [])], (L[owner(S).t] || []).length]; };
/* {slot} to what it holds. One that starts a sentence gets a capital */
const fillIn = (t, d) => t.replace(/\{(\w+)\}/g, (_, k, at) => { if (d[k] == null) { console.error('voices: nothing for ' + k + ' in ' + t); return '?'; } const v = String(d[k]); return /(^|[.!?]["']?\s)["']?$/.test(t.slice(0, at)) ? cap(v) : v; }).replace(/\b(Jr|Sr)\.\.(?!\.)/g, '$1.');
const ruler = document.createElement('canvas').getContext('2d'), wide = s => { ruler.font = '700 14px Archivo, sans-serif'; return ruler.measureText(s).width; };
/* a line he has not used this season. An owner's own come first. tick: it has to fit on one line */
function words(c, id, d, tick, r, men) {
  const { S, V } = c, [L, own] = poolOf(S, id), used = V.used[id] || []; let l = L.map((t, i) => ({ i, t: (TAG.exec(t) || [])[1], s: fillIn(t.replace(TAG, ''), d) })).filter(x => !used.includes(x.i) && !(d.w === 1 && L[x.i].includes('{w} wins') || d.l === 1 && L[x.i].includes('{l} losses'))); const ok_ = {}; l = l.filter(x => !x.t || (x.t in ok_ ? ok_[x.t] : ok_[x.t] = ADVICE[x.t](S, men || []))); /* not what he said last season, while there is something else */ const was = (V.prev || {})[id], anew = was && l.filter(x => !was.includes(x.i)); if (anew && anew.length) l = anew; const mine = l.filter(x => x.i < own); if (mine.length && (l.length === mine.length || r() < .75)) l = mine; if (tick) { const room = Math.min(430, app.clientWidth) - 76, ok = l.filter(x => wide(x.s) <= room); l = ok.length ? ok : l.sort((a, b) => wide(a.s) - wide(b.s)).slice(0, 1); }
  if (!l.length) return null; const q = r.pick(l); V.used[id] = [...used, q.i]; return q;
}
const wait_ = (c, g, k) => { const v = c.V.last[g.id + (k == null ? '' : ':' + k)]; if (!v) return false; return g.again === 'r' ? true : g.again === 'y' ? v[1] === c.S.n : c.t - v[0] < g.again || k != null && c.t === v[0]; };
function say(c, g, d, w, r) {
  const { S, V } = c, slots = Object.fromEntries(Object.entries(d).filter(([k]) => k[0] !== '_')), got = words(c, g.id, Object.fromEntries(Object.entries(slots).map(([k, v]) => [k, spoken(S, v, w === 1)])), w === 1, r, d._who); if (!got) return null;
  const m = d._m || (g.who === 'star' ? c.star : null), e = { q: ++V.seq, id: g.id, who: g.who, n: S.n, st: S.phase === 'over' ? 4 : S.stretch, w, move: g.move, l: got.i, text: got.s }, ev = stamp(S, g.id); if (ev) e.ev = ev; if (got.t) e.tag = got.t; if (m) { e.m = ref(m); if (m.i !== c.star.i) e.other = 1; } else e.by = whoName(S, g.who); if (d._ask && w === 2) { e.ask = d._ask; e.d = slots; }
  const v = [c.t, S.n]; V.last[g.id] = v; if (d._k != null) V.last[g.id + ':' + d._k] = v; if (d._due) V.due = V.due.filter(q => q !== d._due); if (g.id === 'o.hello') V.met = 1; V.log.push(e); if (GO.heard) GO.heard(e, slots, c); return e;
}
/* said out loud or not at all: true all week, so there is another chance. A thing that is once a season waits the same way */
const NEWS = new Set(['m.ask', 'c.earned', 'c.next', 'c.eve', 'k.read', 'c.legs1', 'c.offpos', 'o.over']);
/* the whole of it: ask every trigger, let the biggest speak, run a small one along the top, and put the rest in the log */
function choose(S, where) {
  const c = look(S, where), { V, key } = c, r = X.rng(S.tag + ':voice' + key + V.seq), sk = S.n + '.' + S.stretch + (S.phase === 'over' ? 'o' : ''), cnt = V.cnt.k === sk ? V.cnt : V.cnt = { k: sk, m: 0, t: 0 }, L = [];
  for (const id in TABLE) { const g = TABLE[id]; if (!g.where.includes(where) || g.again !== 0 && !Number(g.again) && wait_(c, g)) continue; const d = g.test(c); if (!d || Number.isFinite(g.again) && wait_(c, g, d._k)) continue; /* big news waits for nobody. For the rest: somebody else's turn, and what has not been heard in a while */
    const l = V.last[g.id], same = g.pri >= 84 || d._hot ? 0 : (V.who[0] === g.who ? 13 : 0) + (V.who[1] === g.who ? 5 : 0), old = !l ? 13 : c.t - l[0] <= 5 ? -9 : c.t - l[0] <= 12 ? -2 : 8; L.push({ g, d, v: g.pri + r() * 9 - same + (g.pri >= 95 ? 0 : old) }); }
  L.sort((a, b) => b.v - a.v); const res = { msg: null, tick: null, kept: 0 }, took = new Set(), used = new Set(), can = cnt.m < BUDGET.msg;
  for (const x of can ? L : []) { if (x.g.w !== 2 || !(c.first || c.said || x.d._hot) || x.g.pri < BUDGET.floor[where]) continue; const e = say(c, x.g, x.d, 2, r); if (!e) continue; took.add(x); used.add(x.g.id); res.msg = e; cnt.m++; V.who = [x.g.who, V.who[0]]; if (e.ask) { V.asks++; V.askT = c.t; } break; }
  if (cnt.t < BUDGET.tick) for (const x of L) { if (x.g.w !== 1 || took.has(x) || res.msg && x.g.id === 'c.sum') continue; const e = say(c, x.g, x.d, 1, r); if (!e) continue; took.add(x); res.tick = e; cnt.t++; break; }
  let n = 0; for (const x of L) { if (res.kept >= BUDGET.page || took.has(x) || x.d._ask || !x.d._must && (n >= BUDGET.quiet || !Number.isFinite(x.g.again) || NEWS.has(x.g.id))) continue; const e = say(c, x.g, x.d, 0, r); if (!e) continue; res.kept++; if (!x.d._must) n++; }
  V.beat = key; V.star = c.star.i; for (const m of S.roster) V.peak[m.i] = Math.max(V.peak[m.i] || 0, m.o); for (const i in V.peak) if (!X.man(S, i)) delete V.peak[i]; V.snap = snapOf(S); V.now = res.msg ? { e: res.msg, key } : null; return res;
}

/* ---------- WHAT THEY LOOK LIKE: the game's own figure, in a suit or in your shirt, waist up and never still ---------- */
const { suited } = PPL, hatOf = A => { const h = A.sheet.split('_')[1]; return h && h !== 'none' ? A.hat : null; };
const helper = (n, seed) => PPL.someone(600 + [...n].reduce((a, c) => a * 7 + c.charCodeAt(0), 0) % 900, { shirt: seed, topC: U.S.club.c, shorts: false }), WR = { dot: 0, gus: 1, mina: 2 }, JOB = { scout: ['scouts', 'Scout', '#8a6a3c', '#fdf4d8'], trainer: ['trainer', 'Trainer', '#8fa3b8', '#fdfbf4'] };
function whoName(S, who) { return who === 'coach' ? S.coach : who === 'owner' ? owner(S).n : who in WR ? X.WRITERS[WR[who]].n : JOB[who] && S.staff[JOB[who][0]] ? S.staff[JOB[who][0]].n : ''; }
const kits = {}; function person(e) {
  const S = U.S; if (e.m) return { name: e.m.n, role: e.other ? 'On your team' : 'Your star', kit: U.kit(e.m), hat: null, side: 'l', c: S.club.c }; const n = e.by, k = [e.who, n, S.club.mark, S.year].join(); if (!kits[k]) { let q; if (e.who === 'owner') { const o = OWNERS.find(o => o.n === n) || owner(S); q = { kit: { p: 'SF', no: 0, c: o.c, t: o.tie, suit: 1, look: { num: null, ...o.look } }, hat: null, role: o.role, side: 'r', c: '#94660a' }; } else if (e.who in WR) q = { kit: suited(U.WR[WR[e.who]], ['#6d4aa0', '#c9682a', '#2f8a80'][WR[e.who]], '#fdf4d8'), hat: hatOf(U.WR[WR[e.who]]), role: X.WRITERS[WR[e.who]].p, side: 'r', c: '#5f5464' }; else if (JOB[e.who]) { const j = JOB[e.who]; const A = helper(n, { scout: '#8a6a3c', trainer: '#fdfbf4' }[e.who]); q = { kit: suited(A, j[2], j[3]), hat: hatOf(A), role: j[1], side: 'r', c: j[2] }; } else q = { kit: PPL.bossOf(headOf(n), S.year, KITS.of(S.club, S.year).home, 0), hat: null, role: 'Head coach', side: 'l', c: '#1f4f8a' }; kits[k] = { name: n, ...q }; } return kits[k];
}
/* the club owner for a scene: his name, his temper and the picture of him */
GO.ownerOf = S => { const o = owner(S); return { n: o.n, t: o.t, role: o.role, kit: { p: 'SF', no: 0, c: o.c, t: o.tie, suit: 1, look: { num: null, ...o.look } } }; };
const headOf = n => { const S = U.S, now = S.coach; S.coach = n; const a = U.coach(); S.coach = now; return a; };
/* the moves. Each is a few poses and how long he stays in them. In between he passes through the rig's own half way poses */
const PO = PPL.POSE, hands = (hl, hr, o) => ({ ...PO.idle, hl, hr, ...o }); Object.assign(PO, { vxNod: { ...PO.idle, nod: 2.6, lean: 1.2 }, vxA: hands([-10, 1.5, 21.5], [12, 9, 33], { tw: .1 }), vxB: hands([-12, 9, 34], [10, 1.5, 21.5], { tw: -.1 }), vxOpen: hands([-15, 7, 32], [15, 7, 32], { out: 2 }), vxWide: hands([-16.5, 7, 35], [16.5, 7, 35], { out: 2, nod: 1 }), vxFold: hands([4, 7.5, 32], [-4, 8.5, 34], { out: 6 }), vxFoldN: hands([4, 7.5, 32], [-4, 8.5, 34], { out: 6, nod: 2 }), vxFist: hands([-9, 5, 28], [8.5, 8, 45], { tw: .22 }), vxFistB: hands([-9, 5, 28], [9, 8, 38], { tw: .12 }), vxDown: { ...PO.idle, nod: 3.4, lean: 2.6, h: [0, -.4, 21.4] }, vxDownB: { ...PO.idle, nod: 2.6, lean: 2.2, h: [0, -.4, 21.4], hr: [6, 8, 40] } });
const MOVE = { talk: [['idle', .2], ['vxA', .5], ['vxNod', .16], ['vxB', .5], ['idle', .25], ['vxOpen', .45], ['idle', .3]], nod: [['idle', .2], ['vxNod', .14], ['idle', .14], ['vxNod', .14], ['idle', .4], ['vxA', .45], ['idle', .3]], shrug: [['idle', .2], ['vxOpen', .18], ['vxWide', .6], ['vxOpen', .12], ['idle', .5], ['vxB', .4], ['idle', .3]], fist: [['idle', .15], ['vxFistB', .1], ['vxFist', .22], ['vxFistB', .1], ['vxFist', .4], ['idle', .3], ['vxNod', .15], ['idle', .3]], down: [['vxDown', .9], ['vxDownB', .5], ['vxDown', .4], ['idle', .4], ['vxOpen', .4], ['idle', .3]], cheer: [['cheerA', .16], ['cheerB', .2], ['cheerA', .16], ['cheerB', .2], ['cheerA', .3], ['vxFist', .3], ['idle', .2]] }, REST = { coach: ['vxFold', 'vxFoldN'], owner: ['hips', 'vxNod'], star: ['idle', 'vxNod'] }, STEP = .045;
/* the pose at a time: the move twice through, then he stands and listens, with a nod now and then */
function poseAt(who, move, t) { const M = MOVE[move] || MOVE.talk, reps = move === 'down' || move === 'shrug' ? 1 : 2, seq = []; for (let i = 0; i < reps; i++) seq.push(...M); const R = REST[who] || REST.owner; let a = M[0][0]; for (const [p, d] of seq) { for (let k = 1; k < 4 && p !== a; k++) { if (t < STEP) return PPL.mid(a, p, k); t -= STEP; } a = p; if (t < d) return p; t -= d; } t %= 4.2; const go = (x, y, s) => { const k = Math.floor(s / STEP) + 1; return k > 3 ? y : PPL.mid(x, y, k); }; if (t < 3) return a === R[0] || t > .4 ? (Math.floor(t / 1.1) & 1 && R[0] === 'idle' ? 'idleB' : R[0]) : go(a, R[0], t); return t < 3.4 ? go(R[0], R[1], t - 3) : go(R[1], R[0], t - 3.4); }
/* how big he stands: WIDE screen pixels to one of the court's. He is drawn at that size, two of the phone's own pixels to one of his, as ui.js does for a card (real) */
const WIDE = innerHeight < 740 ? 4.6 : 5.9, fine = (w, courts) => { const q = w * (window.devicePixelRatio || 1) / courts; return Math.min(4.5, q >= 4 ? q / 2 : Math.max(1, q)); };
/* a cap: the top of his head in the hat's color, and a brim. It is painted on the canvas it is given */
function capped(c, col) { const g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data, W = c.width, k = PPL.ramp(PPL.rgb(col)); let y0 = 0; while (y0 < c.height && !Array.from({ length: 30 }, (_, x) => d[(y0 * W + W / 2 - 15 + x) * 4 + 3]).some(Boolean)) y0++; const z = c.width / 46, to = y0 + Math.round(6 * z); for (let y = y0; y < to; y++) for (let x = Math.round(W / 2 - 9 * z); x < W / 2 + 9 * z; x++) { const i = (y * W + x) * 4; if (!d[i + 3]) continue; const l = (d[i] + d[i + 1] + d[i + 2]) / 3; if (l < 34 && y < to - z) continue; const q = y >= to - Math.round(1.4 * z) ? k[0] : k[l > 170 ? 4 : l > 120 ? 3 : l > 70 ? 2 : 1]; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; } g.putImageData(im, 0, 0); return c; }
const picture = (P, z) => { const c = PPL.card(P.kit, 'idle', 4, z); if (!P.hat) return c; const o = PPL.cv(c.width, c.height); o.mouth = c.mouth; o.z = z; o.getContext('2d', { willReadFrequently: true }).drawImage(c, 0, 0); return capped(o, P.hat); };
/* just the head, for the log and the ticker */
const topOf = q => { const c = PPL.cv(q.width, q.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(q, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let y = 0; while (y < c.height * .6 && !Array.from({ length: c.width }, (_, x) => d[(y * c.width + x) * 4 + 3]).some(Boolean)) y++; return y; };
const heads = PPL.shelf(2e6); function head(e, w) { const P = person(e), z = fine(w, 24), id = [PPL.dress(P.kit).key, P.hat, z].join(); const had = heads.get(id); if (had) return had; const c = picture(P, z), n = Math.round(24 * z), o = PPL.cv(n, n), x0 = Math.round(11 * z), y0 = Math.max(0, topOf(c) - Math.round(1.5 * z)); PPL.blit(o.getContext('2d'), c, x0, y0, n, n, 0, 0); if (c.mouth) { o.mouth = [c.mouth[0] - x0, c.mouth[1] - y0]; o.z = z; } return heads.set(id, o); }
/* the same head on a canvas of its own, with a mouth that moves for as long as the line takes to say */
function talker(e, w) { const h = head(e, w), c = PPL.cv(h.width, h.height), g = c.getContext('2d'), t0 = performance.now(), secs = Math.min(3.4, .4 + e.text.length / 21); let was = -1; const f = () => { const m = PPL.lips((performance.now() - t0) / 1000 - .25, secs); if (m !== was) { was = m; g.clearRect(0, 0, c.width, c.height); g.drawImage(h, 0, 0); PPL.talk(g, h, 0, 0, 1, m); } if (c.isConnected || performance.now() - t0 < 100) requestAnimationFrame(f); }; f(); return c; }

/* ---------- THE MESSAGE ---------- */
let open = null; const el = (cls, html, tag) => { const d = document.createElement(tag || 'div'); d.className = cls; if (html) d.innerHTML = html; return d; }, busy = () => !!document.querySelector('#sheet.on');
/* the first thing he says is the big line, if it is short enough to be one */
const lead = (t, who) => { const m = t.match(/^(.{3,34}?[^\s.]{3}[.!?]) (?=[A-Z$])(.+)$/s); return m && m[1] !== who + '.' && !/\b(Jr|Sr|St|Mr)\.$/.test(m[1]) ? `<h2>${m[1]}</h2> <p>${m[2]}</p>` : `<p>${t}</p>`; };
function message(e, then) {
  shutNow(); const P = person(e), A = e.ask && !e.ans && ASKS[e.ask], b = el(`vx vx-${P.side}${A ? ' vx-asks' : ''}`, `<div class="vx-card"><span class="vx-who"><b>${P.name}</b> · ${P.role}</span><div class="vx-say">${lead(e.text, P.name)}</div></div><div class="vx-man"></div>${A ? `<div class="mat vx-ans">${PARTS.seg(['a', 'b'].map(k => [k, A[k][0]]), 'a', 'data-ax')}<p>${A.a[1](e.d)}</p></div>` : ''}<div class="foot">${PARTS.go(A ? 'Tell him' : 'Got it', '', '', `data-vx="${A ? 'a' : 'ok'}"`)}</div>`); b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', `${P.name}, ${P.role}`);
  const z = fine(46 * WIDE, 46), k = WIDE / z, cv = PPL.cv(Math.round(46 * z), Math.round(84 * z)), g = cv.getContext('2d', { willReadFrequently: !!P.hat }); cv.style.cssText = `width:${cv.width * k}px;height:${cv.height * k}px;margin-top:${Math.round(6 - topOf(picture(P, z)) * k)}px`; b.querySelector('.vx-man').append(cv); app.append(b); if (A) b.querySelectorAll('[data-ax]').forEach(q => q.addEventListener('click', () => { b.querySelectorAll('[data-ax]').forEach(z => z.setAttribute('aria-pressed', z === q)); b.querySelector('.vx-ans p').textContent = A[q.dataset.ax][1](e.d); b.querySelector('[data-vx]').dataset.vx = q.dataset.ax; })); FXS.fx('pop', { coach: 1, owner: 0, star: 3 }[e.who] || 2);
  const t0 = performance.now(), me = open = { b, e, then, t0 }; let was = null, shut_ = 0; const says = Math.min(4.6, .5 + e.text.length / 21), calm = window.MOTION && MOTION.calm, draw = now => { if (open !== me || !b.isConnected) return; const ps = calm ? 'idle' : poseAt(e.who, e.move, Math.max(0, now - t0) / 1000); /* made between frames, like a man on the court: until this pose is ready he holds the nearest one he has */ const c = PPL.sprite(P.kit, ps, 4, z); const mo = PPL.lips((now - t0) / 1000 - .2, says); if (c !== was || mo !== shut_) { was = c; shut_ = mo; g.clearRect(0, 0, cv.width, cv.height); const X = Math.round(23 * z - c.ox), Y = Math.round(78 * z - c.oy); g.drawImage(c, X, Y); if (P.hat) capped(cv, P.hat); PPL.talk(g, c, X, Y, 1, mo); } requestAnimationFrame(draw); }; draw(t0);
  /* a tap anywhere goes on, once he has said it: all of it the first time somebody talks to a club, a second of it after that (pace.js) */ PACE.hold(b, 'voice', { top: says * 1000 });
  b.onclick = ev => { ev.stopPropagation(); if (PACE.busy(b)) return; PACE.gone(b); const k = ev.target.closest('[data-vx]'); if (A && !k && ev.target.closest('.vx-ans,.vx-card')) return; FXS.fx('tap'); A && !k ? later_() : answer(A && k ? k.dataset.vx : null); };
}
function shutNow() { if (!open) return; open.b.remove(); PPL.wipe(open.b); open = null; }
/* you tapped past a question. He goes, and he waits: the log says so, and the key on the club page. Nobody asks twice in one stretch */
function later_() { const o = open, V = mem(U.S); if (!o) return; o.b.classList.add('vx-off'); o.b.onclick = ev => ev.stopPropagation(); open = null; setTimeout(() => { o.b.remove(); PPL.wipe(o.b); }, 320); if (V.now) V.now.wait = 1; U.save(); badge(); o.then(null); }
const waiting = V => V.now && V.now.wait && V.log.find(e => e.q === V.now.e.q && e.ask && !e.ans), lapse = V => { const e = waiting(V); if (e) e.ans = '-'; };
/* he fades at once, and what is left of him takes the second half of a double tap, which would have opened a tab */
function answer(k) {
  const o = open, S = U.S, e = o && o.e; if (!o) return; o.b.classList.add('vx-off'); o.b.onclick = ev => ev.stopPropagation(); open = null; setTimeout(() => { o.b.remove(); PPL.wipe(o.b); }, 320); const V = mem(S); V.now = null; let back = null;
  if (e.ask && !e.ans) { const live = V.log.find(q => q.q === e.q) || e, m = X.man(S, e.m.i); live.ans = k ? ASKS[e.ask][k][0] : '-'; if (k && m) { const f = ASKS[e.ask][k === 'a' ? 'doA' : 'doB']; if (f) f(S, V, m, e.d); if (GO.answered) GO.answered(live, k, m); V.snap = snapOf(S); const r = X.rng(S.tag + ':back' + e.q), got = words({ S, V }, `s.${e.ask}.${k}`, { ...e.d, fans: e.d.fans && num(e.d.fans) }, true, r); if (got) { back = { q: ++V.seq, id: `s.${e.ask}.${k}`, who: 'star', n: e.n, st: e.st, w: 1, move: 'nod', m: e.m, l: got.i, text: got.s }; V.log.push(back); if (GO.heard) GO.heard(back, e.d, { S, V, star: m }); } U.top(); } }
  U.save(); o.then(back);
}
/* ---------- THE TICKER: one line along the top of the page it was said on ---------- */
const queue = []; function ticker(p, l) { queue.length = 0; queue.push(...l.filter(Boolean)); const next = () => { const e = queue.shift(); if (!e || !p.isConnected || U.page !== p) return; if (!still(e)) return next(); p.querySelectorAll('.vx-tick').forEach(q => q.remove()); const P = person(e), b = el('vx-tick', `<span>${e.text}</span>`); b.setAttribute('role', 'status'); b.title = `${P.name}, ${P.role}`; U.put(b, talker(e, 34), 34); (p.querySelector('.low') || p).prepend(b); if (GO.ticked) GO.ticked(e, b); setTimeout(() => { b.classList.add('vx-off'); setTimeout(() => { b.remove(); next(); }, 260 / U.base); }, 4200 / U.base); }; next(); }

/* ---------- THE LOG ---------- */
const WHENS = e => e.st > 3 ? 'After the season' : X.WHEN[e.st], entry = (e, S, w) => { const P = person(e), A = w ? '<em>He wants an answer</em>' : e.ans && e.ans !== '-' ? `<em>You said: ${e.ans}.</em>` : e.ans ? '<em>You let it go.</em>' : '', t = w ? 'button' : 'div'; return `<${t} class="vx-row${w ? ' vx-wait' : ''}"${w ? ' data-ans' : ''}><span class="pp">${U.pic(head(e, 54), 54)}</span><span class="tx"><b>${P.name}</b><small>${P.role}</small><span>${e.text}</span>${A}</span></${t}>`; };
const OWED = { mate: o => `Add a man OVR ${o.need} or better before trades close.`, deal: () => 'Keep him this summer.', kid: (o, S) => { const k = X.man(S, o.kidn); return `Start ${k ? name(k) : 'the kid'} by the end of this ${S.stretch - o.st >= EFFECT.kidBy - 1 ? 'stretch' : 'stretch or the next'}.`; } };
function log() { const S = U.S, V = mem(S), L = V.log.slice().reverse(), W = waiting(V); V.seen = V.seq; let at = ''; const rows = L.filter(e => e !== W).map(e => { const k = e.n + '.' + e.st, h = k === at ? '' : `<div class="lab">${WHENS(e)}${e.n !== S.n ? ' <span>Last season</span>' : ''}</div>`; at = k; return h + entry(e, S); }).join(''); U.open(`<h2 class="vx-h">What they said</h2><div class="scroll vx-log">${W ? entry(W, S, 1) : ''}${V.owe ? `<div class="vx-owe"><small>You gave ${V.owe.man} your word</small><b>${OWED[V.owe.k](V.owe, S)}</b></div>` : ''}${rows || '<p class="mut">Nobody has said a word yet.</p>'}</div>`, s => U.on('[data-ans]', () => { U.shut(); V.now.wait = 0; message(W, back => { ticker(U.page, [back]); badge(); }); }, s), badge, 'dark tall'); badge(); }
/* the way to the log, beside the button on the club page. The count: what went by without anybody saying it to you */
let box = null; function badge() { if (!box || !U.S) return; const V = mem(U.S), n = V.log.filter(e => e.q > V.seen && !e.w).length, w = waiting(V); box.innerHTML = PARTS.ic('talk', 1.6) + (w || n ? `<b class="badge">${w ? '!' : n}</b>` : ''); box.setAttribute('aria-label', w ? 'Messages. Somebody wants an answer' : n ? `Messages, ${n} new` : 'Messages'); }
function button(p) { box = p.querySelector('.talk'); if (!box) return; box.hidden = false; box.onclick = () => { FXS.fx('tap'); log(); }; badge(); }

/* ---------- THE TWO CALLS FROM THE REST OF THE GAME ---------- */
let saving = false; const off = /[?&]voices=off/.test(location.search);   // off: for the tools that film the street
/* a page is up. Only home and awards night have room for somebody to talk */
GO.screen = (p, awards) => {
  if (off) return; if (!awards) shutNow(); const S = U.S; if (S && p.querySelector('.ply')) return U.save(); /* a series page: you may be just back from a night you watched, and that one is in the book (event) */ const home = p.classList.contains('home') && !p.classList.contains('first'); if (!S || !S.phase || S.phase === 'expand' || !(home || awards) || S.five.length < 5) return; const where = awards ? 'A' : { plan: 'P', games: 'G', big: 'B', over: 'O' }[S.phase], V = mem(S); if (!where || where === 'O' && S.po) return; if (home) button(p); if (busy()) return;
  /* he was still talking when you left: he says it again */
  const key = S.n + '.' + S.stretch + '.' + where; let q; if (V.now && V.now.key === key && !V.now.wait && still(V.now.e) && V.log.some(e => e.q === V.now.e.q)) q = { msg: V.now.e }; else { const held = V.now && V.now.key === key && waiting(V) ? V.now : null; if (!held) { lapse(V); V.now = null; } q = choose(S, where); if (held) { if (q.msg) held.e.ans = '-'; else V.now = held; } saving = true; U.save(); saving = false; }
  badge(); if (q.msg) message(q.msg, back => ticker(p, [back, q.tick])); else if (!(window.GUIDE && GUIDE.soon(S))) ticker(p, [q.tick]); /* somebody is about to show him something (guide.js). The line is in the log */
};
/* something was saved. In the spring that is a game or two played, or a series over: the coach has a line for it. Never while a game is on, the horn and the title with it: the night
   you watch is saved at the horn, and his line waits for the page of the series. A series that is won but not closed yet waits for the save that closes it */
const playing = p => !!p && p.classList.contains('live'), series = p => !!p && !!p.querySelector('.ply');
GO.event = () => {
  const S = U.S; if (off || saving || !S || S.phase !== 'over' || !(S.post || S.po) || playing(U.page)) return; if (S.post && S.post.now && S.post.now.done) return; const V = mem(S), q = S.post || S.po, live = liveOf(S), z = live || q.rounds[q.rounds.length - 1]; if (!z) return; const k = serKey(S); if (V.ser === k) return; V.ser = k;
  /* the last game of it, and where and how it went. A pair of games nobody watched is one piece of news, and only how the series stands is said of it */
  const g = z.g[z.g.length - 1], B = U.B, seen = !!(z.saw && B && B.over && g && B.s.join() === g.s.join()), me = (q.field || []).find(x => x.me), c = { S, V, t: T_(S), star: best(S), ser: { x: z.x, y: z.y, need: z.need, done: !live, won: z.won, champ: z.won && !!S.po, city: z.opp.city, ...seen ? { a: g.s[0], b: g.s[1], ot: !!B.ot, home: me ? X.hosts(me, z.opp, z.g.length - 1) : null } : {} } }, r = X.rng(S.tag + ':series' + k);
  /* HOW OFTEN. After a night you watched he always has a word. Two games you did not watch get one only if nothing was said in this round yet, and the end of a round only if there is room left. BUDGET.series a
     round and BUDGET.spring in all. What does not fit goes in the log */
  if (!V.spr || V.spr.n !== S.n) V.spr = { n: S.n, all: 0 }; const T = V.spr, here = T[z.left] || 0, loud = seen && live ? T.all < BUDGET.spring + 2 : T.all < BUDGET.spring && here < (live ? 1 : BUDGET.series);
  const l = []; for (const id in TABLE) { const g = TABLE[id]; if (g.where !== 'S') continue; const d = g.test(c); if (d) l.push({ g, d, v: g.pri + r() * 26 }); } l.sort((a, b) => b.v - a.v);
  for (const { g, d } of l) { const e = say(c, g, d, loud ? 1 : 0, r); if (!e) continue; if (loud) { T.all++; T[z.left] = here + 1; setTimeout(() => { if (series(U.page) && still(e)) ticker(U.page, [e]); else e.w = 0; }, 1300 / U.base); } badge(); return; }
};
/* awards night has a page of its own and no name for ui.js to know it by, so it is told here */
const awards = FLOW.awards; FLOW.awards = () => { awards(); GO.screen(U.page, true); };
/* the league has paid: the club owner says how much, on the page where it was won. The same line every time it is opened */
/* what the club owner says when prize money comes in. He says it in the moment of it (moments-play.js) */ const purseSay = (S, k, v) => { const l = LINES['o.purse.' + k][owner(S).t]; return fillIn(l[Math.floor(X.rng(S.tag + ':purse' + k + ((S.post || S.po).rounds || []).length)() * l.length)], { cash: usd(v) }); };
Object.assign(GO, { log, purseSay, owner, mem, message, get open() { return open; }, BUDGET, EFFECT, OWNERS, person, head, poolOf, fillIn });
})();
