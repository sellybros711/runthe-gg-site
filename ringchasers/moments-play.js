/* RING CHASERS: WHO ACTS IN A MOMENT, AND WHAT IS SAID. moments.js plays it, this hands it the real men, clubs and numbers. Every one of them is called after the thing was done and saved.
     MOMENTS.deal(D, was, done)     a trade that was made. D: the offer (trade-page.js). was: from MOMENTS.before(D), asked before it was made
     MOMENTS.answer(D, A)           what the other GM says to your offer: yes, no, a counter, or he leaves (TRADES.result)
     MOMENTS.sign(o) / refuse(o)    a man on no club: yes, and no
     MOMENTS.stay(l)                your own men who signed again, the best one first
     MOMENTS.gone(m, kit, cost)     a man you let go
     MOMENTS.hurt(m, over)          who, how many games, and the month he is back
     MOMENTS.level(m, r, lv, from)  a role one level up
     MOMENTS.unlock(e, key)         a new archetype. e: what ROLES.open gave
     MOMENTS.purse(k, v, seen, key) prize money that is in your cash already. seen: the thing in the save that remembers it was shown
     MOMENTS.cash(made, a)          coins from a up to the count on top, when something was made */
(function () {
const U = UI, X = SIM, K = PARTS, { usd, city, name, kit, away, bust } = U, and = l => DECIDE.and(l), sum = s => [...String(s)].reduce((a, c) => a * 7 + c.charCodeAt(0), 0);
const you = () => PPL.suited(U.youLook(), '#2f3b52', U.S.club.t), home = () => KITS.of(U.S.club, U.S.year).home, best = l => l.slice().sort((a, b) => b.o - a.o)[0], mark = () => K.crest(U.S.club, 64), YR = U.YR, go = (id, t, quiet) => ({ id, t, quiet });
/* the other GM has one face for as long as he has the job (trade-page.js) */ const gm = t => TRADES.gmKit(t);
const gray = m => U.wear(m, { c: '#6a6b78', t: '#e9e4da', n: '#fff6e2' }), house = t => KITS.house(t, city(t), U.S.year), room = () => X.lineIf(U.S, 0).room, play = (k, d) => MOMENT.play(k, d), roster = () => { if (U.S.off || U.S.phase === 'over') return; U.goTab('roster', 'none'); };

const before = D => ({ o: X.overall(U.S, 'me').o, give: D.give.length ? kit(best(D.give)) : null, get: D.get.length ? away(best(D.get), D.t) : null });
function deal(D, was) {
  const S = U.S, g = D.give.length && best(D.give), b = D.get.length && best(D.get), now = b && X.man(S, b.i) || b, to = X.overall(S, 'me').o, sent = [...D.give.map(name), ...D.picks.map(p => `your ${p.y} pick`)], got = [...D.get.map(name), ...D.back.map(p => `a ${p.y} pick`)], one = D.get.length === 1 && !D.back.length, more = X.tradeOpen(S);
  return play('deal', { k: 'yes', made: agreed === sides(D), you: you(), gm: gm(D.t), cl: house(D.t), us: S.club, give: [was.give, g && away(g, D.t)], get: [was.get, now && kit(now)], title: got.length ? `${one ? D.get[0].n : U.cap1(and(got))} ${got.length > 1 ? 'are' : 'is'} yours` : `${U.cap1(and(sent))} ${sent.length > 1 ? 'go' : 'goes'} to ${city(D.t)}`, line: got.length && sent.length ? `${U.cap1(and(sent))} ${sent.length > 1 ? 'go' : 'goes'} to ${city(D.t)}.` : '', num: was.o !== to ? { l: 'Team OVR', from: was.o, to, good: to > was.o } : null, keys: [...(more ? [go('more', 'More trades', 1)] : []), go('roster', 'See your roster')] }).then(k => { if (k === 'roster') roster(); });
}
/* WHAT HE SAYS TO AN OFFER (TRADES.result). It is saved by then. In full once for every club in a stretch: ten offers in a row are not ten scenes. agreed: the offer he just said yes to */
const heard = new Set(); let agreed = ''; const plain = t => { const e = document.createElement('i'); e.innerHTML = t; return e.textContent; }, press = q => { const e = document.querySelector('.page:last-child ' + q); if (e) e.click(); }, sides = D => [D.t, ...[...D.give, ...D.picks, ...D.get, ...D.back].map(z => z.i || z.y + z.t).sort()].join();
function answer(D, A) {
  const S = U.S, h = [S.tag, S.stretch, D.t].join(), brief = heard.has(h) && A.k !== 'walk', g = D.give.length && best(D.give), b = D.get.length && best(D.get), c = city(D.t), add = A.k === 'counter' && !(A.off || []).length && A.add.every(z => A.D.give.includes(z) || A.D.picks.includes(z)) ? A.add.map(z => z.i ? name(z) : `your ${z.y} pick`) : []; heard.add(h); agreed = A.k === 'yes' ? sides(D) : '';
  const say = { yes: [`${c} says yes`, 'Nothing is done until you make the trade.', [go('back', 'Not yet', 1), go('look', 'Look at the trade')]], counter: [add.length ? `${c} wants more` : `${c} wants something else`, add.length ? `He also wants ${and(add)}.` : 'He changed the offer.', [go('back', 'See what he wants')]], no: [`${c} says no`, 'Change it and ask again.', [go('back', 'Back to your offer')]], walk: [`${TRADES.gmName(D.t)} left`, `No more talks with ${c} ${TRADES.until()}.`, [go('back', 'Back', 1), go('club', 'Talk to another club')]] }[A.k];
  return play('deal', { k: A.k, word: 1, brief, you: you(), gm: gm(D.t), cl: house(D.t), us: S.club, give: [g && kit(g)], get: [b && away(b, D.t)], quote: { t: plain(A.say) }, title: say[0], line: say[1], keys: say[2] }).then(k => { if (k === 'look') press('[data-look]'); if (k === 'club') TRADES.clubs(); });
}
const shirt = m => { const k = kit(m); return { shirt: home(), no: PPL.wears(k.no, k.look), club: U.S.club, mark: mark(), you: you() }; };
/* o: { m: who he was, yrs, pay, was: the cap space before, line, keys } */
const sign = o => { const m = X.man(U.S, o.m.i) || o.m, to = room(); return play('sign', { man: [gray(o.m), kit(m)], ...shirt(m), title: o.title || `${m.n} signs`, line: o.line || `${U.cap1(YR(o.yrs))}, ${usd(o.pay)} a year.`, num: o.was != null && o.was !== to ? { l: 'Cap space', from: o.was, to, say: usd } : null, keys: o.keys }); };
const refuse = o => play('sign', { yes: 0, man: [gray(o.m)], ...shirt(o.m), title: `${o.m.n} says no`, line: o.line, quote: { t: o.why }, keys: o.keys });
async function stay(l) { l = l.slice().sort((a, b) => b.m.o - a.m.o); for (let i = 0; i < l.length; i++) { const { m, yrs, pay } = l[i], left = l.length - i - 1, k = await play('sign', { man: [kit(m), kit(m)], ...shirt(m), title: `${m.n} stays`, line: `${U.cap1(YR(yrs))}, ${usd(pay)} a year.`, keys: [...(left > 1 ? [go('end', 'Skip the others', 1)] : []), go('on', left ? `${name(l[i + 1].m)} is next` : 'Back to the summer')] }); if (k === 'end') return; } }
const gone = (m, was, cost) => play('leave', { man: was, you: you(), club: U.S.club, title: `${name(m)} is released`, line: cost ? `You paid ${usd(cost)} to let him go.` : 'It cost you nothing.', keys: [go('on', U.S.off || U.S.phase === 'over' ? 'Back' : 'See your roster')] }).then(roster);
/* the months he misses, and the one he is back in, as the engine says it (SIM.backSay) */
const MON = ['NOV', 'DEC', 'JAN', 'MAR'], HURT = (m, over) => { const S = U.S, n = over ? 0 : X.outFor(S, m), say = X.backSay(S, m), q = (say.match(/in ([A-Z][a-z]{2})/) || [])[1], last = q ? q.toUpperCase() : /playoffs/.test(say) ? 'APR' : '', M = over ? ['APR'] : MON.slice(S.stretch, Math.min(MON.length, S.stretch + m.hurt)); if (last && M[M.length - 1] !== last) M.push(last); else if (!last) M.push(MON[0]);   /* not this season: the next one starts here */ return { n, say, M: M.length ? M : ['APR'] }; };
const hurt = (m, over) => { const S = U.S, { n, say, M } = HURT(m, over), doc = S.staff && S.staff.trainer; return play('hurt', { man: kit(m), doc: PPL.suited(PPL.someone(600 + sum(doc ? doc.n : 'Trainer') % 900, { shorts: false }), '#dfe6ea', '#c4203a'), club: S.club, months: M, count: n ? { to: n, pre: 'About', l: n === 1 ? 'game' : 'games' } : null, title: `${name(m)} is hurt`, line: n ? `${say}.` : `His season is over. ${say}.`, keys: over ? [go('home', 'Back to the club')] : [go('home', 'Back to the club', 1), go('replace', 'Find a replacement')] }); };
const level = (m, r, lv, from) => { const R = ROLES.R[r], c = R.cat, LV = ROLES.LV; return play('level', { man: kit(m), act: ['inside', 'glass', 'legs'].includes(c) ? 'inside' : 'shoot', at: U.S, bar: { n: R.n, icon: K.chip(c, 44), c: K.COL[c], from, was: LV[lv - 1], now: LV[lv] }, title: `${X.surname(m, U.S.roster)} levels up`, line: R.do, keys: [go('on', 'Back to his training')] }); };
/* A NEW ARCHETYPE: he does it, the badge, and what it is for your team (you in roles.js). took: he is one from today, and can stay what he was */
const unlock = (e, key) => { const S = U.S, m = X.man(S, e.i), r = ROLES.R[e.r], was = e.took && m.ro === e.r && ROLES.R[e.was]; return play('unlock', { man: kit(m), act: ['inside', 'glass', 'legs'].includes(r.cat) ? 'inside' : 'shoot', at: S, badge: r.cat, c: K.COL[r.cat], over: `You unlocked ${r.rare ? `a rare ${ROLES.WORD.one}` : ROLES.WORD.a}`, title: r.n, line: `${name(m)} ${m.ro === e.r ? 'is one' : 'can be one'} now. ${r.you}`, keys: [...(was ? [go('was', `Keep him ${was.a}`, 1)] : []), go('on', key)] }).then(k => { if (k === 'was' && ROLES.change(S, m, e.was)) { FXS.fx('stamp'); U.save(); } return k; }); };
/* how far into its level a role is, 0 to 1 (ROLES.AT) */
const into = (m, r) => { const A = ROLES.AT, l = ROLES.level(m, r), p = ROLES.pts(m, r); return l > 2 ? 1 : Math.max(0, Math.min(.94, (p - A[l]) / (A[l + 1] - A[l]))); };
const SAYP = { playoffs: ['for making the playoffs'], round: ['for the round'], title: ['for the title'] };
async function purse(k, v, seen, key) { const S = U.S; if (!v || seen && seen.told) return; const o = VOICES.owner(S), men = X.five(S).filter(Boolean).map(kit); await play('purse', { boss: VOICES.person({ who: 'owner', by: o.n }).kit, men, at: S, cash: { from: S.cash - v, to: S.cash, say: usd }, quote: { t: VOICES.purseSay(S, k, v) }, title: `${usd(v)} ${SAYP[k]}`, line: 'It\'s in your cash.', keys: [go('on', key)] }); if (seen) { seen.told = 1; U.save(); } }
/* on a page that is a scene already: the coins go up, and the count on top rolls by itself (top, in ui.js) */
const cash = (made, a) => { const b = document.getElementById('bank'); return made > 0 && a && b ? MOMENT.fly(K.ic('coin', 1.5), a, b, Math.max(3, Math.min(10, Math.round(made / Math.max(1, U.S.cash) * 24)))) : Promise.resolve(); };
addEventListener('load', () => setTimeout(() => ART.load('things'), 2500));
TRADES.result = (D, A) => void answer(D, A);
window.MOMENTS = { before, deal, answer, sign, refuse, stay, gone, hurt, level, unlock, into, purse, cash, room, gm };
})();
