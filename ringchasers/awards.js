/* RING CHASERS: AWARDS NIGHT. Who wins the seven, by how many votes and why, and the show it is told in.
   The first half is the vote. It runs in node too. The second half is the page: the hall is drawn by hall.js, and what is said is in LINES.
   ALL SEVEN ARE GIVEN EVERY YEAR, in 1974 as in 2025. That is a choice: in real life some of them came later.
   THE VOTE. Each award scores everybody who can win it, out of the season that was played: ratings, points, wins, defense, how much better he got, what he did off the bench (SCORE). The best three are the finalists.
   Then VOTERS voters have one vote each. Every one of them sees the three scores with his own eye (EYE, how far apart they judge), and picks his man. So the best man usually wins, a close one can go either way, and the count means something.
   Nobody wins who did not play: MOST_OF of the season for your men, a place in the first eight of his club for anybody else.
   What is won is worth something and not much: FANS for the club, a dearer next deal for the man (SIM.PRIZE), a more patient owner (voices.js), and a line in the paper.
   What is kept: S.hall.now, this season's seven with their finalists, S.hall.aw, who won in every season, and S.hall.trophies, what came to you */
(function (root) {
const X = root.SIM, R = root.RECORDS, { rng, clamp } = X, hall = R.hall, GP = R.GP, last = R.last;
const AW = [['mvp', 'Most Valuable Player'], ['dpoy', 'Defensive Player of the Year'], ['six', 'Sixth Man of the Year'], ['mip', 'Most Improved Player'], ['roy', 'Rookie of the Year'], ['coy', 'Coach of the Year'], ['eoy', 'Executive of the Year']], NAME = Object.fromEntries(AW);
const VOTERS = 60, EYE = { mvp: 2.2, dpoy: 2.4, six: 2.2, mip: 2.6, roy: 2.4, coy: 3.2, eoy: 3 }, MOST_OF = .6, DEEP = 8, FANS = { mvp: 500, dpoy: 200, six: 150, mip: 150, roy: 200, coy: 200, eoy: 300 }, LEADER = 'Orville Pym';
/* what a club with these men ought to win: the sum sim.js uses for a club you do not run (closeStretch), without its luck */
const ought = (q, mean) => GP * clamp(.51 + (q - mean) * .045, .05, .95);
/* THE OTHER CLUBS' COACHES AND FRONT OFFICES are nobody real: a made up name for the club and the years. The coach is the man you see on their sideline (the same three years) */
const FN = 'Terry Robin Casey Jody Kim Lee Pat Sandy Dana Leslie Jackie Marion Rene Shelby Tracy Val Blair Corey Devon Frankie Jamie Kerry Morgan Drew'.split(' '), LN = 'Ardmore Bellwether Cobham Drury Eastham Fennimore Gantry Halliwell Ingram Jessup Kimball Larkin Mossman Northrop Ormsby Pickett Quarles Rusk Stroud Tuttle Ullman Varney Whitlow Yost'.split(' ');
const person = (S, t, job) => { const r = rng([S.seed, t, job, Math.floor(S.year / 3)].join(':')); return r.pick(FN) + ' ' + r.pick(LN); };

/* THE SEASON, AS THE VOTERS SAW IT */
function field(S) {
  const H = hall(S), T = R.season(S), D = X.DATA, codes = Object.keys(D.clubs), q = Object.fromEntries(codes.map(t => [t, X.clubQ(S, t)])), mean = codes.reduce((a, t) => a + q[t], 0) / codes.length, k = GP / Math.max(1, S.W + S.L), men = [], W = { me: S.W * k }, was = {}, before = H.last || {}; for (const t of codes) { W[t] = S.table[t].W * GP / Math.max(1, S.table[t].W + S.table[t].L); }
  const mine = S.roster.filter(m => !m.out), first = S.n === 1, w0 = X.world(S.seed), old = m => { if (H.was[m.i] != null) return H.was[m.i]; if (!first) return null; const r = (w0.get(m.i) || { r: {} }).r[S.year - 1]; return r ? r.o : null; };
  for (const t of codes) X.clubMen(S, t).slice().sort(X.byO).forEach((m, i) => { if (i < DEEP) men.push({ m, t, at: i, o: m.o, D: m.D, pts: m.pts, l: X.statsOf(S, m), W: W[t], up: old(m) == null ? 0 : m.o - old(m), from: old(m), sub: i > 4 }); });
  const top = mine.slice().sort(X.byO); for (const m of mine) { const b = T.box[m.i]; if (!b || b[0] < T.g * MOST_OF) continue; men.push({ m, mine: 1, at: top.indexOf(m), o: m.o, D: m.D, pts: b[1] / b[0], l: [2, 4, 5, 6].map(k => b[k] / b[0]), W: W.me, up: old(m) == null ? 0 : m.o - old(m), from: old(m), sub: (m.st || 0) < 2 && S.hist.length > 1 }); }
  const mq = X.quality(mine.slice().sort(X.byO)); q.me = mq; for (const t of [...codes, 'me']) was[t] = before[t] != null ? before[t] : t === 'me' ? NEW : ought(q[t], mean); return { S, H, men, W, q, mean, was, codes, exp: t => ought(q[t], mean) };
}
const NEW = 22;   // what anybody expects of a club in its first year
const tall = m => m.p === 'C' ? 2.6 : m.p === 'PF' ? 1.4 : 0;
/* WHAT EACH AWARD IS FOR. Higher is better, and a point is about a point of rating */
const HOGS = 32;   // past this many a game nobody is impressed any more
const SCORE = {
  mvp: a => a.at < 5 && a.W >= GP * .4 && a.o + .13 * (a.W - GP / 2) + .28 * (Math.min(HOGS, a.pts) - 20), dpoy: a => a.at < 6 && a.o >= 68 && a.D + .06 * (a.o - 80) + .09 * (a.W - GP / 2) + tall(a.m), six: a => a.sub && a.at > 3 && a.o * .8 + .36 * Math.min(HOGS, a.pts) + .05 * (a.W - GP / 2),
  mip: a => a.m.y > 1 && a.up >= 2 && a.o >= 70 && a.at < 7 && a.up * 1.35 + .62 * (a.o - 70) + .12 * Math.min(HOGS, a.pts) + .09 * (a.W - GP / 2) - (a.mine ? 2 : 0), roy: a => a.m.y === 1 && !a.m.old && a.o + .2 * a.pts + .03 * (a.W - GP / 2)
};
const surplus = (S, m) => X.market(m.o) * X.dear(S) - m.pay;
/* YOUR OWN MOVES THAT WORKED: men you traded for, signed or drafted in the last three years, who played and are worth more than you pay them. In wins, near enough */
const mark_ = m => m.home ? 'draft' : m.by === 'trade' ? 'trade' : m.by === 'sign' ? 'sign' : null, LINE_WIN = 260, MOVES_CAP = 7;
const moves = S => { const T = R.season(S); return S.roster.filter(m => !m.out && mark_(m) && (m.with || 0) < 4 && T.box[m.i] && T.box[m.i][0] >= T.g * MOST_OF && m.o >= 72).map(m => ({ m, k: mark_(m), v: surplus(S, m) / X.dear(S) })).filter(q => q.v > 40).sort((a, b) => b.v - a.v); };
/* A FRONT OFFICE is judged on three things: more wins than last year, more wins than its men should have had, and (yours, where the voters can see the books) moves that worked and a promise kept. A title does not come into it: they vote before the spring.
   crowd: in a league of thirty somebody else always has a big year, so your season counts for a bit more for every club past few */
const OFFICE = { base: .3, up: .42, over: .55, promise: 1.5, broke: 3, mine: -4.1, crowd: .22, few: 22 };
function office(F, t) { const { S, W } = F, up = clamp(W[t] - F.was[t], -12, 16), over = clamp(W[t] - F.exp(t), -14, 14), base = W[t] - GP / 2; if (base < 0) return null; let v = base * OFFICE.base + up * OFFICE.up + over * OFFICE.over, why = null;
  if (t === 'me') { const l = moves(S), mv = Math.min(MOVES_CAP, l.reduce((a, q) => a + q.v, 0) / LINE_WIN), pr = S.promise && S.promise.done ? S.promise.kept ? 1 : -1 : 0; v += mv + (pr > 0 ? OFFICE.promise : pr < 0 ? -OFFICE.broke : 0) + OFFICE.mine + Math.max(0, F.codes.length - OFFICE.few) * OFFICE.crowd; why = { up, over, mv, best: l[0] || null, pr }; } return { v, up, over, why }; }
const bench = (F, t) => { const { W } = F, over = W[t] - F.exp(t), up = clamp(W[t] - F.was[t], -14, 14); return W[t] < GP * .47 ? null : over * .8 + up * .22 + (W[t] - GP / 2) * .16 - (t === 'me' ? 2.5 : 0); };
const club = (S, t) => t === 'me' ? S.club.city : X.DATA.clubs[t].city, rec = (S, t) => t === 'me' ? `${S.W}-${S.L}` : `${S.table[t].W}-${S.table[t].L}`;
/* ON A CARD: what he does a game, and what his club won and lost. Numbers with their short names, and never a sentence (the owner's call) */
const LINE = { PTS: a => a.pts, REB: a => a.l[0], AST: a => a.l[1], STL: a => a.l[2], BLK: a => a.l[3] }, line = (k, a) => (k === 'dpoy' ? ['REB', 'STL', 'BLK'] : ['PTS', 'REB', 'AST']).map(n => [LINE[n](a).toFixed(1), n]);
/* the three best of each, with the numbers that say why he is there */
function finalists(F, k) {
  const { S } = F; if (SCORE[k]) { let l = F.men.map(a => ({ a, v: SCORE[k](a) })).filter(q => q.v !== false); /* a year with no first year men in it at all: the second year men */ if (k === 'roy' && !l.length) l = F.men.filter(a => a.m.y < 3).map(a => ({ a, v: a.o + .2 * a.pts })); if (k === 'mip' && l.length < 2) l = F.men.filter(a => a.m.y > 1 && a.m.y < 5 && a.at < 5).map(a => ({ a, v: a.up * 1.5 + a.o * .45 + .1 * a.pts }));
    return l.sort((a, b) => b.v - a.v || (a.a.m.i < b.a.m.i ? -1 : 1)).slice(0, 3).map(({ a, v }) => ({ n: a.m.n, i: a.m.i, t: a.mine ? 'me' : a.t, p: a.m.p, no: a.m.no, y: a.m.y, v, line: line(k, a), rec: rec(S, a.mine ? 'me' : a.t) })); }
  const l = [...F.codes, 'me'].map(t => { const o = k === 'coy' ? bench(F, t) : office(F, t); return o == null ? null : { t, v: k === 'coy' ? o : o.v, o }; }).filter(Boolean).sort((a, b) => b.v - a.v || (a.t < b.t ? -1 : 1)).slice(0, 3);
  return l.map(({ t, v }) => ({ n: t === 'me' ? k === 'coy' ? S.coach : 'You' : person(S, t, k), i: '', t, v, at: club(S, t), rec: rec(S, t) }));
}
/* the count. The order the votes are read in keeps it close as long as the votes themselves do */
function count(S, k, L) { const r = rng(S.tag + ':vote' + k), n = L.map(() => 0); for (let i = 0; i < VOTERS; i++) { let b = 0, bv = -1e9; L.forEach((q, j) => { const v = q.v + r.n() * EYE[k]; if (v > bv) { bv = v; b = j; } }); n[b]++; } const top = Math.max(...n); if (n.filter(v => v === top).length > 1) { const i = n.indexOf(top), j = n.lastIndexOf(top); n[i]++; n[j]--; } L.forEach((q, j) => { q.votes = n[j]; delete q.v; }); return L.sort((a, b) => b.votes - a.votes); }
/* why you won it, or who did and what the voters wanted from you. Plain words, and every number is the season's own */
function because(S, F, L) {
  const o = office(F, 'me'), me = L.find(q => q.t === 'me'), top = L[0], $ = v => v >= 1000 ? `$${(v / 1000).toFixed(2)}M` : `$${Math.round(v)}K`, W = S.W, up = S.W - F.was.me, H = hall(S), q = o && o.why, how = { trade: 'You traded for him', sign: 'You signed him', draft: 'You drafted him' };
  if (top.t === 'me') { const l = [[q.up * OFFICE.up, H.last ? `You won ${W}. ${up} more than last season.` : `You won ${W} in your first season.`], [q.over * OFFICE.over, `You won ${W}. Teams this good win about ${Math.round(F.exp('me'))}.`], [q.mv, q.best ? `${how[q.best.k]}, and ${last(q.best.m.n)} was worth ${$(X.market(q.best.m.o) * X.dear(S))} on a ${$(q.best.m.pay)} deal.` : ''], [q.pr > 0 ? OFFICE.promise : 0, 'You kept your promise to the town.']].filter(a => a[0] > 0 && a[1]).sort((a, b) => b[0] - a[0]); return l.slice(0, 2).map((a, i) => i && l[0][1].startsWith(`You won ${W}`) ? a[1].replace(`You won ${W}. `, '') : a[1]); }
  const he = `${top.n}, ${club(S, top.t)}: ${top.votes} of ${VOTERS} votes.`; if (me && me.votes > VOTERS / 4) return [he, `You had ${me.votes}. ${q.pr < 0 ? 'The broken promise cost you.' : 'The vote was close.'}`]; if (S.W < GP / 2) return [he, `Voters want a winning season. You won ${W}.`]; if (q && q.pr < 0) return [he, 'Voters remember a broken promise.'];
  if (q && !q.best) return [he, 'None of your moves paid off enough.']; return [he, H.last && up < 6 ? `Voters want a big step up. You went ${H.last.me} wins to ${W}.` : `Voters wanted more wins than your ${W}.`];
}
/* THE NIGHT, decided. Once a season, when it is closed */
function give(S) {
  const H = hall(S); if (H.now && H.now.n === S.n) return H.now; const F = field(S), out = []; for (const [k] of AW) { const L = count(S, k, finalists(F, k)); if (L.length) out.push({ k, L }); } const N = H.now = { n: S.n, y: S.year, at: 0, L: out, why: [], fans: 0 }; N.why = because(S, F, out.find(a => a.k === 'eoy').L);
  for (const { k, L } of out) { const w = L[0]; if (w.i) { const c = H.cnt = H.cnt || {}; if (k === 'mvp') { c[w.i] = (c[w.i] || 0) + 1; R.mark(S, 'lmvp', c[w.i], w.n, w.i); } R.mark(S, 'lvote', w.votes, w.n, w.i); } if (w.t !== 'me') continue; H.trophies.push({ k, y: S.year, n: w.n, i: w.i, v: w.votes }); N.fans += FANS[k]; if (root.FILM) root.FILM.earn(S, 'award'); if (!w.i) continue; const m = X.man(S, w.i), h = R.man(H, m); h.aw.push([S.year, k]); m.prize = Math.min(3, (m.prize || 0) + (k === 'mvp' ? 2 : 1)); R.mark(S, 'caw', h.aw.length, m.n, m.i); if (!m.old) R.mark(S, 'quick', m.y, m.n, m.i); }
  S.fans += N.fans; H.won = H.trophies.filter(q => q.y === S.year).length; H.aw.push({ y: S.year, w: Object.fromEntries(out.map(({ k, L }) => [k, [L[0].n, L[0].t]])) }); return N;
}
/* one of yours in the race, as it stands today */
function chase(S) { if (S.hist.length < 2) return ''; const F = field(S); let b = null; for (const k of ['mvp', 'dpoy', 'roy', 'six', 'mip']) { const L = finalists(F, k), i = L.findIndex(q => q.t === 'me'); if (i >= 0 && (!b || i < b.i)) b = { k, i, n: L[i].n }; } return b ? `${last(b.n)} is in the race for ${NAME[b.k]}.` : ''; }
/* what a trade or a signing brought, so the voters can tell */
{ const swap = X.swap, sign = X.sign; X.swap = (S, ...a) => { const n = swap(S, ...a); if (n) n.by = 'trade'; return n; }; X.sign = (S, m, y) => { const n = S.roster.length, r = sign(S, m, y); if (S.roster.length > n) S.roster[n].by = 'sign'; return r; }; }
root.AWARDS = { AW, NAME, VOTERS, LEADER, FANS, OFFICE, give, field, finalists, chase, office, moves, person };
})(typeof window !== 'undefined' ? window : globalThis);

/* ---------- THE SHOW, and the page after it ---------- */
(function () {
if (typeof document === 'undefined') return;
const X = SIM, U = UI, K = PARTS, A = AWARDS, LINES = window.AWARD_LINES, R = RECORDS, FL = window.FLOW, { $, $$, show, loop, on, pic, bust, kit, away, fill, flow, city, RIVAL } = U, { E, PACE, pacer } = REVEALS, last = R.last;
const pick = (S, k, x) => { const l = LINES[k], r = X.rng(S.seed + ':pym' + k), o = r.shuf(l.map((_, i) => i)); return l[o[(S.n * (x == null ? 1 : A.AW.length) + (x || 0)) % l.length]]; }, tell = (t, w, S) => t.replace(/\{(\w+)\}/g, (_, k) => ({ w: w && w.n, l: w && last(w.n), c: w && (w.t === 'me' ? S.club.city : city(w.t)), me: S.club.city })[k] || '');
/* who is on that chair: his face and his clothes for the hall, and the picture for his card */
const hash = (...a) => { let h = 3; for (const c of a.join('')) h = h * 31 + c.charCodeAt(0) >>> 0; return h; }, house = (t, y) => KITS.of(t === 'me' ? U.S.club : t, y).home, found = (S, i) => X.man(S, i) || X.DATA.men.find(m => m.i === i);
function cast(S, k, q) {
  const me = q.t === 'me', tie = me ? S.club.t : KITS.main(q.t, S.year); if (q.i) { const m = found(S, q.i) || q, u = me ? U.wear(m, house('me', S.year)) : away(m, q.t); return { suit: HALL.dressed(m, u.look, tie), card: u, name: q.n }; }
  if (k === 'coy') { const h = hash(q.t + Math.floor(S.year / 3) + S.seed), s = me ? PPL.bossOf(U.coach(), S.year, house('me', S.year), 0) : PPL.bossOf(PPL.someone(4000 + h % 900, { specs: h % 5 ? null : 'dark' }), S.year, house(q.t, S.year), 1 + q.t.charCodeAt(0) % 3); return { suit: s, card: s }; }
  const h = hash(q.t, Math.floor(S.year / 3), S.seed, 'office'), s = me ? PPL.suited(U.youLook(), '#2f3b52', S.club.t) : PPL.suited(PPL.someone(5200 + h % 900, { shorts: false }), ['#3a3f4f', '#4c3f3a', '#33464a', '#4a3a4c'][h % 4], tie); return { suit: s, card: s };
}
/* the commissioner, close up, with his mouth going. It is a picture of its own that is put on the page and never drawn from */
function closeUp(k, el, w) { const d = Math.min(3, window.devicePixelRatio || 1), z = Math.max(1, Math.min(4, Math.round(w * d / 24))), c = PPL.card(k, 'idle', 4, z), v = PPL.cv(24 * z, 25 * z), g = v.getContext('2d'), ox = -11 * z, oy = -24 * z; v.style.cssText = `width:${w}px;height:${Math.round(w * 25 / 24)}px;display:block`; el.replaceChildren(v); let was = -1; return m => { if (m === was) return; was = m; g.clearRect(0, 0, v.width, v.height); g.drawImage(c, ox, oy); PPL.talk(g, c, ox, oy, 1, m); }; }

async function stageShow(after) {
  const S = U.S, H = R.hall(S), N = A.give(S), p = (U.at('club'), flow(true), U.full(true), U.sp = 1, show('live shw', `<div class="st"></div><section class="mat pym"><div class="cm"><span id="cf"></span><p><small>Commissioner ${last(A.LEADER)}</small><span id="cs"></span></p></div><div class="aws" id="aw"></div></section><div class="foot"><button class="k" data-sp>Watch at 1x</button><button class="k" data-skip>Skip</button>${K.go('Go on', ' ', '', 'data-on')}</div>`, 'push'));
  const st = COURT.stage($('.st'), 1.5), boss = HALL.boss(S.n), five = X.five(S).filter(Boolean).slice(0, 5).map(m => HALL.dressed(m, PPL.lookOf(m, S.year), S.club.t)), O = HALL.hall(st, { boss, tie: S.club.t, club: S.club.c, bench: five }), P = pacer(p), mouth = closeUp(boss, $('#cf'), 58); let t = 0, said = 9, long = 0; PPL.warm([boss], ['walk0', 'walk2', 'walk4', 'walk6', 'idle', 'idleB'], [2, 4], PPL.fineOf(st.fine));
  loop(p, dt => { t += dt; said += dt; O.draw(dt); mouth(PPL.lips(said, long)); });
  const speak = s => { const e = $('#cs'); e.textContent = s; e.classList.remove('fresh1'); void e.offsetWidth; e.classList.add('fresh1'); said = 0; long = Math.min(3, .4 + s.length / 21); O.talk(long); }, over = () => { N.at = N.L.length; N.done = 1; U.save(); after(); };
  on('[data-sp]', (d, b) => { U.sp = U.sp % 3 + 1; b.textContent = `Watch at ${U.sp}x`; }); on('[data-skip]', () => { P.fast = true; P.next(); over(); }); on('[data-on]', () => P.next()); p.dataset.at = 'open';
  if (!N.at) { speak(pick(S, 'open')); $('#aw').innerHTML = `<h2>Awards night</h2><p class="mut">${S.year} to ${S.year + 1}. Seven awards, ${A.VOTERS} voters.</p><div class="lot">${A.AW.map(([a]) => pic(TROPHY.real(a, 50), 40)).join('')}</div>`; fill(); await P.wait(4300); } else { O.host.x = O.host.px = O.host.gx; }
  for (let i = N.at; i < N.L.length; i++) {
    if (!P.live() || N.done) return; const { k, L } = N.L[i], w = L[0], seats = L.map((_, j) => j).sort((a, b) => hash(S.tag, k, L[a].n) - hash(S.tag, k, L[b].n)), Q = seats.map(j => L[j]), C = Q.map(q => cast(S, k, q)), at = Q.indexOf(w), ours = w.t === 'me'; p.dataset.at = k; PPL.warm(C.map(c => c.suit), ['sit', 'sitB', 'idle', 'walk0', 'walk2', 'walk4', 'walk6', 'walk1', 'walk3', 'walk5', 'walk7', 'refGood'], [6, 4, 5], PPL.fineOf(st.fine)); O.drum = 0; O.seats(k, C.map(c => c.suit)); speak(tell(pick(S, k), null, S));
    $('#aw').className = 'aws'; $('#aw').innerHTML = `<small class="aw0">${A.NAME[k]}</small><h2 id="ah">Who is it?</h2><div class="fins n${Q.length}">${Q.map((q, j) => `<div class="fin${q.t === 'me' ? ' us' : ''}" style="--i:${j}"><span class="pw" style="background:${q.t === 'me' ? 'var(--club)' : RIVAL[q.t]}">${bust(C[j].card, 'idle', 4, innerHeight < 740 ? 128 : 168)}</span><b>${E(q.i ? last(q.n) : q.n)}</b>${q.line ? `<p class="sts">${q.line.map(([v, n]) => `<b>${v}</b><small>${n}</small>`).join('')}</p>` : `<small class="at">${E(q.at || '')}</small>`}<strong>${q.rec || ''}</strong><i class="tr big"><i style="width:0"></i></i><em>&nbsp;</em></div>`).join('')}</div>`; fill(); K.regoing($('[data-on]'), 'Go on', `${i + 1} of ${N.L.length}`); await P.wait(PACE.beat * 2.7); if (!P.live() || N.done) return;
    /* the count. Read in an order that keeps it close for as long as the votes do */
    O.drum = 1; speak(pick(S, 'count', i)); const F = $$('.fin'), left = Q.map(q => q.votes), got = Q.map(() => 0), put = () => F.forEach((e, j) => { e.querySelector('em').textContent = got[j]; e.querySelector('.tr i').style.width = got[j] / w.votes * 100 + '%'; }), one = () => { let b = -1; left.forEach((v, j) => { if (v && (b < 0 || got[j] < got[b] || got[j] === got[b] && left[j] < left[b])) b = j; }); if (b < 0) return false; left[b]--; got[b]++; return true; };
    let whole = 0; await P.wait(PACE.turn * 1.5); for (let n = 0; n < A.VOTERS && !whole; n += 2) { if (!P.live() || N.done) return; one(); one(); put(); FXS.fx('pop', n % 5); const h0 = P.hops; await P.wait(2400 / (A.VOTERS / 2)); if (P.hops !== h0) whole = 1; } while (one()); if (!P.live() || N.done) return; put(); await P.wait(PACE.hold * .75); if (!P.live() || N.done) return;
    O.drum = 0; O.win(at, ours); if (ours) $('.aw0').textContent = `${A.NAME[k]}. ${w.n === 'You' ? S.club.city : 'One of yours'}!`; speak(tell(pick(S, w.t === 'me' && k === 'eoy' ? 'you' : ours ? 'ours' : 'win', i), w, S)); $('#aw').classList.toggle('ours', ours); $('#aw').classList.add('out'); F[at].classList.add('won'); $('#ah').textContent = w.n === 'You' ? 'You won it!' : w.n; $('#ah').classList.add('pop'); FXS.fx(ours ? 'win' : 'stamp'); FXS.fx('cheer'); N.at = i + 1; U.save(); await P.wait(ours ? PACE.beat * 4.6 : PACE.beat * 3.1);
  }
  if (!P.live() || N.done) return; p.dataset.at = 'close'; speak(pick(S, 'close')); await P.wait(PACE.beat * 2.4); if (P.live() && !N.done) over();
}
/* THE SEVEN ON ONE PAGE, with why you did or did not win your own, and what the spring put in the record book. yearend.js calls it, and hands over what comes next */
A.page = next => {
  const S = U.S, H = R.hall(S), N = A.give(S), us = N.L.filter(a => a.L[0].t === 'me'), book = H.fell.slice(0, 1).map(k => R.news(S, k)).join(''); U.at('club'); flow('lock');
  const th = innerHeight < 740 ? 38 : 45; show('awl', `<div class="cur"></div><div class="scroll"><h1>Awards night</h1><div class="aw7">${N.L.map(({ k, L }) => { const w = L[0], me = w.t === 'me'; return `<div class="${me ? 'us' : ''}">${pic(TROPHY.real(k, th), th * .8)}<span><small>${A.NAME[k]}</small><b>${E(w.n)}</b></span><small class="r">${E(me ? S.club.city : city(w.t))}<br>${w.votes} of ${A.VOTERS}</small></div>`; }).join('')}</div><section class="mat whyx"><b>${N.L.some(a => a.k === 'eoy' && a.L[0].t === 'me') ? 'Why you won it' : 'Why not you?'}</b><p>${E(N.why.join(' '))}</p>${us.length ? `<p class="up">${us.length === 1 ? 'One award' : `${us.length} awards`} for ${E(S.club.city)}. ${U.num(N.fans)} new fans.</p>` : ''}</section>${book}</div><div class="foot">${K.go('Season score', `${S.W} wins, ${S.L} losses`, 'next')}</div>`, 'push'); const m = $('.cur'); U.put(m, PLACES.curtain(Math.ceil(m.clientWidth / 2), Math.ceil(m.clientHeight / 2), S.club), Math.ceil(m.clientWidth / 2) * 2); on('[data-go]', next);
};
/* the show first, once. The page after it is where your people talk to you (voices.js) */
const after = FL.awards; FL.awards = () => A.give(U.S).done ? after() : stageShow(after);
})();
