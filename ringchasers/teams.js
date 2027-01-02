/* RING CHASERS: ANY CLUB, MAN BY MAN. Tap a club's OVR before a game, or its line in the standings: who plays there, how good he is, and what he does a game.
   This season's numbers once the club has played. Before its first game, last season's, and the page says so. Yours come from the games you played (records.js), the league's from the real season (SIM.statsOf) */
(function (root) {
'use strict';
const X = root.SIM, U = root.UI, R = root.RECORDS, { ovr, open, city, RIVAL } = U, K = root.PARTS, one = v => v == null ? '-' : v.toFixed(1), E = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/* what everybody did a game last season: the real one in a run's first year, and after that what was kept when the season closed: [points, rebounds, assists], in tenths */
const box = (S, i) => { const b = R.season(S).box[i]; return b && b[0] ? [b[1] / b[0], b[2] / b[0], (b[4] || 0) / b[0]] : null; };
const now = (S, m, mine) => mine ? box(S, m.i) : [m.pts, ...X.statsOf(S, m).slice(0, 2)];
const before = (S, m) => { if (S.n > 1) { const l = S.lastS && S.lastS[m.i]; return l ? l.map(v => v / 10) : null; } const w = X.world(S.seed).get(m.i), r = w && w.r[S.year - 1]; return r ? [r.pts, r.l[0], r.l[1]] : null; };
const close = X.closeSeason; X.closeSeason = S => { const o = {}, put = (m, l) => { if (l) o[m.i] = l.map(v => Math.round(v * 10)); }; for (const t in X.DATA.clubs) for (const m of X.clubMen(S, t)) put(m, now(S, m)); for (const m of S.roster) put(m, now(S, m, 1)); S.lastS = o; return close(S); };
/* everybody on it, best first */
function men(S, t) {
  const mine = t === 'me', rec = mine ? S : S.table[t], played = rec.W + rec.L > 0, l = (mine ? S.roster : X.clubMen(S, t)).slice().sort(X.byO); return { played, rec: `${rec.W}-${rec.L}`, l: l.map(m => ({ m, v: (played ? now(S, m, mine) : before(S, m)) || [null, null, null] })) };
}
const table = (S, t) => { const Q = men(S, t); return `<div class="tmr avs"><div class="h"><span>${Q.played ? 'This season' : 'Last season'}</span><i>PTS</i><i>REB</i><i>AST</i></div>${Q.l.map(({ m, v }) => `<div>${ovr(m.o, t === 'me' ? 0 : RIVAL[t], 27, 0)}<span>${U.name(m)}<small>${m.p}</small></span>${v.map(n => `<i>${one(n)}</i>`).join('')}</div>`).join('')}</div>`; };
function sheet(t) {
  const S = U.S, mine = t === 'me', W = X.who(S, t), O = X.overall(S, t), M = X.overall(S, 'me'), me = X.who(S, 'me'), has = !mine && W.ans.find(a => a.m === me.m), bad = !mine && me.ans && me.ans.find(a => a.m === W.m), name = mine ? S.club.city : city(t);
  open(`<div class="scroll"><div class="opp">${ovr(O.o, mine ? 0 : RIVAL[t], 44)}<div><h2>${E(name)} <strong>${men(S, t).rec}</strong></h2>${K.idp(W, 0, 26)}</div></div>${has ? '<p><b class="up">Your identity takes away some of theirs.</b></p>' : ''}${bad ? '<p><b class="dn">Their identity takes away some of yours.</b></p>' : ''}${table(S, t)}${mine ? '<button class="k quiet wide" data-idn>Team identity</button>' : K.duel(X.shape(S, 'me'), X.shape(S, t), `Us, OVR ${M.o}`, `${E(name)}, OVR ${O.o}`)}${!mine && X.tradeOpen(S) && S.phase !== 'over' ? `<button class="k wide" data-tr>Trade with ${E(name)}</button>` : ''}</div>`, q => { if (!mine) U.on('[data-tr]', () => root.TRADES.build({ t }), q); if (mine) U.on('[data-idn]', () => U.teamSheet(), q); });
}
root.TEAMS = { men, sheet };
U.scout = sheet; document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-tm]'); if (b) sheet(b.dataset.tm); });
})(window);
