/* RING CHASERS: THE OFFICE and every door in it: trade calls and a trade, the free agents, your staff, your own desk and the promise to the town */
(function () {
const U = UI, K = PARTS, { X, $, $$, show, on, open, shut, sure, face, bar, back, head, top, foot, onward, nextUp, deep, pic, bust, kit, away, usd, num, sg, name, city, RIVAL, posOf, YR, two, season, goTab, toast } = U;
const cat = m => K.chip(X.bestCat(m), 22), year_ = m => U.cap1(U.yearOf(m)), could = m => U.canBe(m, 1), small = () => innerHeight < 740;
const and = l => DECIDE.and(l), you = () => PPL.suited(U.youLook(), '#2f3b52', U.S.club.t), deskArt = () => pic(PLACES.desk(200, 96, U.S.club, you(), U.you), 400);
/* a door: a big picture, what is behind it, one line */
const door = (attr, art, t, sub, off, badge) => `<button class="k quiet dor" ${attr} ${off ? 'disabled' : ''}><span class="pw">${art}</span><b>${t}</b><small>${sub}</small>${badge ? `<b class="badge">${badge}</b>` : ''}</button>`;

/* ---------- the office: your desk, and a door for everything you can do from it ---------- */
function office(how) {
  const S = U.S, N = nextUp(), over = S.phase === 'over', left = X.TRADES - (S.moves || 0), jobs = Object.keys(X.JOBS), staff = jobs.filter(j => S.staff[j]).length, big = S.offers.filter(m => !S.roster.some(q => q.i === m.i)).sort(X.byO)[0], call = X.callsIn(S).map(c => X.theirs(S, c.m)).filter(Boolean).sort(X.byO)[0], shut_ = over || !X.tradeOpen(S), calls = X.calls(S), gap = over ? null : X.gaps(S)[0];
  const p = show('w ofc', `${head('The office', shut_ ? '' : `${left} ${left === 1 ? 'trade' : 'trades'} left`)}<div class="scroll"><button class="dsk" data-of="gm">${deskArt()}<span class="k quiet">Your desk<small>Score and settings</small></span></button>${PROMISES.strip(S)}${CLASS.door()}<div class="dors">
    ${door('data-of="phone"', call && !shut_ ? bust(away(call, call.t), 'hips', 4, 210) : K.ic('office', 3.4), 'Trade calls', over ? 'Closed until next season' : left < 1 ? `You made all ${X.TRADES} trades` : shut_ ? 'Closed until next season' : `${calls} ${calls === 1 ? 'call' : 'calls'}`, shut_, U.calls())}
    ${door('data-of="agents"', big && !over ? bust(U.wear(big, { c: '#6a6b78', t: '#e9e4da', n: '#fff6e2' }), 'idle', 3, 210) : K.ic('roster', 3.4), faName(S), over ? 'A new list next season' : gap ? DECIDE.gapSay(gap) : big ? `${name(big)}, OVR ${big.o}` : 'Nobody left', over)}
    ${door('data-of="staff"', bust(U.bossKit(S.staff.head.n), 'idle', 4, 210), 'Your staff', S.hired ? `${staff} of ${jobs.length} jobs filled` : 'You can hire one person')}
    ${door('data-of="arena"', pic(HOME.thumb(S.club, { arena: S.arena, house: S.house, gym: S.gym, scout: S.scout }, 'arena'), 330), 'The arena', `${num(X.seats(S))} seats`)}</div>${RECORDS.door()}</div>${foot(N)}`, how); onward(p, N); PROMISES.wire(); on('[data-scout]', () => CLASS.page('push'));
  on('[data-of]', d => { if (d.of === 'phone') U.rung(); ({ phone, agents, staff: U.staffPage, arena: U.arena, gm })[d.of]('push'); });
}
const toOffice = how => U.summer && U.summer() ? FLOW.off(how) : office(how);

/* ---------- TRADE CALLS: the men other clubs would give you, and the clubs that ask about yours. Who calls is SIM.callsIn and SIM.asks ---------- */
const WANTS = w => X.WANT[w] || { PG: 'a point guard', SG: 'a shooting guard', SF: 'a small forward', PF: 'a power forward', C: 'a center' }[w];
/* a man in a list: who he is, what he could be, and one line under it */
const row = (attr, m, k, c, l2, l3, line, off) => `<button class="k manr" ${attr} ${off ? 'disabled' : ''}><span class="pw" style="background:${c}">${bust(k, 'hips', 4, 128)}</span><span class="tx"><b>${m.n}${cat(m)}</b><small>${l2}</small>${l3 ? `<small>${l3}</small>` : ''}<small class="ln2">${line}</small></span>${U.ovr(m.o, c, 27)}</button>`;
const free = m => U.wear(m, { c: '#6a6b78', t: '#e9e4da', n: '#fff6e2' }), FREE = '#4d4f5a', /* draft picks, by whose they are. near: the club the page is about, so it does not have to be said again */
  pickN = (l, near) => [...new Set(l.map(p => p.t))].map(t => { const q = l.filter(p => p.t === t).map(p => p.y); return `${t === 'me' ? 'your ' : t === near ? '' : `${city(t)}'s `}${and(q)} draft ${q.length > 1 ? 'picks' : 'pick'}`; }), gives = o => and([...o.men.map(name), ...pickN(o.picks)]), gets = (o, near) => and([...(o.him ? [name(o.him)] : []), ...pickN(o.picks || [], near)]);
/* a deal, done to a copy of the club. o: { t, men, picks, him, got } */
const swapped = o => X.trial(U.S, c => X.swap(c, o.t, o.men, o.picks, o.him, o.got)), both = C => { const S = U.S, a = X.overall(S, 'me').o, b = X.overall(C, 'me').o, d = X.payroll(C) - X.payroll(S); return `Team OVR ${a === b ? `stays ${a}` : `${a} to <b class="${b > a ? 'up' : 'dn'}">${b}</b>`}.<br>Payroll ${d ? `${d > 0 ? 'up' : 'down'} ${usd(Math.abs(d))} a year` : 'stays the same'}.`; };
let side = 'in';
function phone(how) {
  const S = U.S, N = nextUp(), I = X.callsIn(S), Y = X.asks(S), left = X.TRADES - (S.moves || 0), none = (t, p) => `<div class="none1"><h2>${t}</h2><p>${p}</p></div>`;
  const inn = () => `<p class="ld">Players other clubs would give you.</p>${I.map((c, i) => { const m = X.theirs(S, c.m), p = X.prices(S, c)[0]; return row(`data-c="${i}"`, m, away(m, c.t), RIVAL[c.t], `${posOf(m)} · ${city(c.t)}`, '', p ? `${city(c.t)} wants <b>${gives(p)}</b>.<br>${both(swapped({ ...p, him: m, t: c.t }))}` : `${city(c.t)} wants ${WANTS(c.want)}. You have none.`); }).join('') || none('Nobody is calling', 'Clubs call again next stretch.')}`;
  const mine = () => `<p class="ld">Clubs that want one of your players.</p>${Y.map((a, i) => { const m = X.man(S, a.m), o = a.offers[0]; return row(`data-a="${i}"`, m, kit(m), S.club.c, `${posOf(m)} · ${a.offers.length} ${a.offers.length > 1 ? 'offers' : 'offer'} for him`, '', `${city(o.t)} gives <b>${gets(o, o.t)}</b>.<br>${both(swapped({ men: [m], picks: [], him: o.him, got: o.picks, t: o.t }))}`); }).join('') || none('Nobody is asking', 'Want to trade a player? Tap him on the roster.')}`;
  show('w tcl', `${bar('Trade calls', `${left} ${left === 1 ? 'trade' : 'trades'} left`)}<div class="sg">${K.seg([['in', `Players to get <b class="tcn">${I.length + MOODS.out(S).length}</b>`], ['mine', `Your players <b class="tcn">${Y.length}</b>`]], side, 'data-side')}</div><div class="scroll"><button class="k wide tmake" data-make>${K.ic('swap', 1.4)}<span>Make an offer<small>Any club, any player</small></span></button>${side === 'in' ? inn() + MOODS.calls(row) : mine()}<p class="mut">Trades close after stretch ${X.DEADLINE} of ${X.GAMES.length}.</p></div>${foot(N)}`, how || 'push'); onward(U.page, N); back(toOffice); on('[data-make]', () => TRADES.build()); MOODS.onCalls();
  on('[data-side]', d => { if (side !== d.side) { side = d.side; phone('none'); } }); on('[data-c]', d => { const c = I[+d.c]; talk(c, X.theirs(S, c.m)); }); on('[data-a]', d => block(X.man(S, Y[+d.a].m), () => phone('none')));
}

/* ---------- A TRADE is one picture, whoever began it: trade-page.js ---------- */
/* him, beside the man who has his place now */
const against = (m, C) => { const S = U.S, k = C.five.indexOf(m.i), o = X.man(S, S.five[k < 0 ? X.SPOTS.indexOf(m.p) : k]); return DECIDE.bars(o, m); };
const dealOf = m => `${usd(m.pay)} a year, ${YR(m.yrs)} left`, whoIs = (m, t) => ({ m, kit: t ? away(m, t) : kit(m), c: t ? RIVAL[t] : U.S.club.c, t: t ? city(t) : '', line: dealOf(m) });
function talk(c, m) {
  const S = U.S, L = X.prices(S, c); if (!L.length) return void open(`<div class="scroll"><h2>No trade for him</h2><p>${city(c.t)} wants <b>${WANTS(c.want)}</b>. You have nobody they want.</p></div>`);
  TRADES.ask({ list: L.map(p => ({ t: c.t, give: p.men, picks: p.picks, get: [p.him] })), want: c.want, done: () => phone('none') });
}
/* one of yours, and who would take him. Or let him go, for good */
function block(m, done) {
  const S = U.S, L = X.shop(S, m.i), try_ = X.tradeOpen(S) && TRADE.mine(S).includes(m), end = say => { FXS.fx('stamp'); shut(); top(); done(); toast(say); }, rel = (w, q) => `<button class="k ${q || 'bad '}wide" data-cut>${w}</button>`, wire = s => { on('[data-cut]', () => cut(m, end), s); on('[data-own]', () => { shut(); TRADES.clubs([m]); }, s); };
  const why = m.fill || m.for ? ['No trades for him', `${name(m)} is here for this season only.`] : m.fresh === S.year ? ['He just got here', 'You signed him this season. No trade until next season.'] : X.tradeOpen(S) ? ['No offers', `Nobody wants ${name(m)} on that deal.`] : ['No trades now', S.off ? 'Trades open when the season starts.' : (S.moves || 0) >= X.TRADES ? `You made all ${X.TRADES} trades this season.` : 'Trades are closed until next season.'];
  if (!L.length) return void open(`<div class="scroll"><h2>${why[0]}</h2><p>${why[1]}</p>${try_ ? '<button class="k wide" data-own>Make an offer yourself</button>' : ''}</div><div class="foot">${rel(`Release ${name(m)}`)}</div>`, wire);
  TRADES.ask({ list: L.map(o => ({ t: o.t, give: [m], get: o.him ? [o.him] : [], back: o.picks })), brief: 'get', more: rel('Release him instead', ' '), wire, done });
}
/* somebody plays for a man who is out hurt. m: him, or his id. The roster, his card and the night it happens open it. false when nobody can: he is not hurt, or somebody plays for him already */
FLOW.replace = m => { const h = X.outs(U.S).find(q => q.i === (m && m.i || m)); if (!h) return false; agents('push', h.i); return true; };
/* he is back, and there is one man too many: who goes. The one who came for him is first, and costs nothing */
function whoGoes() {
  const S = U.S, L = (X.tooMany(S) || []).slice(0, 4); if (!L.length) return; const r = L.find(q => q.for), b = r && X.man(S, r.for) || L[0], C = k => X.trial(S, c => X.waive(c, L[k].i));
  DECIDE.open({ at: [0], view: ([k]) => { const m = L[k], cost = X.waive$(m); return { ask: `${name(b)} is back. Who goes?`, who: whoIs(b), after: C(k), out: [m], cash: cost, picks: [{ label: 'Release one', rows: L.map(q => ({ t: q.n, s: `${posOf(q)}, OVR ${q.o}${q.for ? '. Played for a hurt man' : ''}`, r: X.waive$(q) ? `${usd(X.waive$(q))}<small>to pay</small>` : 'Free' })) }], fin: 'You can\'t undo this.', yes: `Release ${name(m)}`, bad: 1 }; }, fn: ([k]) => { if (!X.waive(S, L[k].i)) return; FXS.fx('stamp'); shut(); top(); goTab('roster', 'none'); toast(`${name(L[k])} is released.`); } });
}
/* let him go now */
function cut(m, end) {
  const S = U.S, cost = X.waive$(m), few = S.roster.filter(q => !DEV.down(q)).length <= X.MIN, C = X.trial(S, c => { c.cash = 1e9; X.waive(c, m.i); });
  DECIDE.open({ view: () => ({ ask: `Release ${m.n}?`, who: { ...whoIs(m), pose: 'sad' }, after: few ? null : C, cap: few ? [X.lineIf(S, 0), X.lineIf(S, 0)] : null, out: [m], cash: cost, say: [[cost ? `You pay ${usd(cost)} now and get nobody for him.` : 'It costs you nothing. You get nobody for him.', '']], fin: 'You can\'t undo this.', yes: `Release ${name(m)}`, bad: 1, off: few ? `You need ${X.MIN} men` : S.cash < cost ? `${usd(cost - S.cash)} short` : '' }), fn: () => { if (X.waive(S, m.i)) end(`${name(m)} is released.`); } });
}

/* ---------- FREE AGENTS: the men on no club, and what one would be here (market.js). A man for a position you have nobody at comes first. The summer has a page of its own (offseason.js) ---------- */
const faName = () => 'Free agents';
/* rep: the man who is out hurt (his id). Then who could play for him comes first (SIM.standIns) */
function agents(how, rep) {
  const S = U.S, N = nextUp(), room = X.room(S), h = rep && X.outs(S).find(m => m.i === rep), R = h && X.standIns(S, h), F = h ? R.fill : X.fillers(S), G = X.gaps(S);
  show('w', `${bar(h ? 'Replacement' : faName(S), h ? X.outFor(S, h) ? `Out ${X.outFor(S, h)} games` : 'Out this season' : 'On no club')}<div class="scroll">${U.depth()}${h ? `<h3 class="lab">To play for ${name(h)}</h3>${R.real.map(m => row(`data-rp="${S.offers.indexOf(m)}"`, m, free(m), FREE, `${posOf(m)} · ${year_(m)}`, '', `<b>${usd(m.ask[0])}</b> a year. This season only.`)).join('')}` : ''}${F.length ? `${h ? '' : `<h3 class="lab two">${G.length ? and(G.map(g => DECIDE.gapSay(g))) : `Need ${X.START} men`}. They can fill in</h3>`}${F.map((m, i) => row(`data-fl="${i}"`, m, free(m), FREE, `${posOf(m)} · One year only`, '', `<b>${usd(m.ask[0])}</b> a year. Fits any payroll.`)).join('')}<h3 class="lab">Everybody else</h3>` : ''}${S.offers.map((m, i) => { if (h && R.real.includes(m)) return ''; const got = S.roster.some(q => q.i === m.i), k = X.SPOTS.indexOf(m.p), o = X.man(S, S.five[k]), df = m.o - DECIDE.plays(o, k), low = Math.min(...m.ask); return row(`data-o="${i}"`, m, got ? kit(m) : free(m), got ? S.club.c : FREE, `${posOf(m)} · ${year_(m)}`, could(m), got ? '<b>Yours now</b>' : `From <b>${usd(low)}</b> a year. ${low > room ? `<i class="dn">${usd(low - Math.max(0, room))} more than your cap space</i>` : df > 0 ? `<i class="up">${df} OVR better than ${name(o)}</i>` : 'For your bench'}`, got); }).join('') || '<div class="none1"><h2>Nobody is left</h2><p>Look again next stretch.</p></div>'}</div>${foot(N)}`, how || 'push'); onward(U.page, N); back(h ? () => goTab('roster') : toOffice); on('[data-o]', d => signing(S.offers[+d.o])); on('[data-fl]', d => signing(F[+d.fl], h)); on('[data-rp]', d => signing(S.offers[+d.rp], h));
}
/* with a full roster somebody is released for him, and that is part of the same question */
/* h: the hurt man he plays for. Then there is one deal, to the end of the season, and nobody has to go */
function signing(m, h) {
  const S = U.S, rep = h && h.i, Y = m.fill || h ? [1] : [1, 3], full = !h && X.full(S), gapsBy = w => X.gaps(X.trial(S, c => { c.cash = 1e9; X.waive(c, w.i); })).length, W = full ? S.roster.filter(w => !DEV.down(w)).map(w => ({ w, c: X.waive$(w), g: gapsBy(w) })).sort((a, b) => (a.c > S.cash) - (b.c > S.cash) || a.g - b.g || a.w.o - b.w.o).slice(0, 3) : [], cutOf = at => full ? W[at[1]].w.i : null, can = (y, at) => X.canSign(S, m, y, cutOf(at), rep), y0 = Y.length > 1 && can(3, [0, 0]) ? 1 : 0;
  DECIDE.open({ at: [y0, 0], view: at => { const n = Y[at[0]], i = n > 1 ? 1 : 0, w = full && W[at[1]], space = X.room(S) + (w && !w.w.out ? w.w.pay : 0), short = q => m.ask[q > 1 ? 1 : 0] - Math.max(0, space), ok = can(n, at), broke = w && w.c > S.cash, C = X.trial(S, ok ? c => X.sign(c, m, n, cutOf(at), rep) : c => { c.cash = 1e9; X.sign(c, { ...m, fill: m.fill || m.p, ask: [m.ask[i], m.ask[i]] }, 1, cutOf(at)); });
    return { ask: `Sign ${m.n}?`, who: { m, kit: free(m), c: FREE, line: h ? `Plays for ${name(h)}, who is hurt` : MARKET.madeUp(m) ? 'A made up player' : 'On no club' }, after: C, inn: C.roster.find(q => q.i === m.i), out: w ? [w.w] : [], cash: w ? w.c : 0, cmp: () => against(m, C), yes: `Sign ${name(m)}`, off: ok ? '' : broke ? `${usd(w.c - S.cash)} short to release ${name(w.w)}` : 'Not enough cap space', say: h ? [[`${name(m)} stays until the season ends.`, ''], ...(X.full(S) ? [[`${name(h)} takes no roster place while he\'s out.`, '']] : [])] : m.fill ? [[`${name(m)} leaves after this season.`, '']] : [], fin: 'You can\'t undo this or trade him this season.',
      picks: [{ label: 'His deal', attr: q => `data-y="${Y[q]}"`, rows: Y.map(q => { const a = m.ask[q > 1 ? 1 : 0]; return { t: h ? 'This season' : YR(q), s: `${usd(a)} a year`, r: `${usd(a * q)}<small>in total</small>`, off: broke || can(q, at) ? '' : `${usd(a)} a year. ${usd(short(q))} too much` }; }) }, ...(full ? [{ label: `Your roster is full. Release one`, rows: W.map(q => ({ t: q.w.n, s: `${posOf(q.w)}, OVR ${q.w.o}. Costs ${usd(q.c)} now`, off: q.c > S.cash ? `Costs ${usd(q.c)}. You have ${usd(S.cash)}` : '' })) }] : [])] }; },
    fn: at => { if (!X.sign(S, m, Y[at[0]], cutOf(at), rep)) return; FXS.fx('stamp'); shut(); top(); if (h) goTab('roster', 'none'); else if (S.off) FLOW.market('none'); else agents('none'); toast(h ? `${name(m)} plays for ${name(h)}.` : `${name(m)} signs for ${Y[at[0]] > 1 ? 'three years' : 'one year'}.`); } });
}

/* ---------- SOMETHING TO BUILD: how it is, how it would be, and how close you are ---------- */
function upCard(k, title, text, cost) { const S = U.S, up = { arena: S.arena, house: S.house, gym: S.gym, scout: S.scout }, full = cost == null, w = 280, half = (u, t) => `<div class="pw">${pic(HOME.thumb(S.club, u, k), w)}<span class="pl none">${t}</span></div>`; return `<section class="mat bld"><div class="hv">${half(up, 'Now')}${full ? '' : half({ ...up, [k]: S[k] + 1 }, 'Next')}</div><h2>${title}</h2>${text ? `<p>${text}</p>` : ''}${full ? '' : `<i class="tr big"><i style="width:${Math.min(100, S.cash / cost * 100)}%"></i></i><button class="k wide" data-up="${k}" ${S.cash < cost ? 'disabled' : ''}><span>${S.cash < cost ? `Costs ${usd(cost)}` : `Build it for ${usd(cost)}`}<small>${S.cash < cost ? `${usd(cost - S.cash)} short` : `Leaves you ${usd(S.cash - cost)}`}</small></span></button>`}</section>`; }
function buy() { on('[data-up]', () => { const S = U.S, n = S.gym + 1, cost = X.GYM$[n - 1] - ((S.perk || {}).build || 0), run = k => usd(X.UPKEEP.gym[k] * X.dear(S)); sure({ ask: `Build the level ${n + 1} gym?`, rows: [['You get', 'One more drill a practice', `${X.slotsOf(S) + 1}, up from ${X.slotsOf(S)}.`], ['You pay', `${usd(cost)} now`, ''], ['To run it', `${run(n)} a stretch`, `Up from ${X.UPKEEP.gym[n - 1] ? run(n - 1) : 'nothing'}.`]], money: { cost, after: { ...S, gym: n } }, yes: 'Build it', fn: () => { if (!X.upgrade(S, 'gym')) return; shut(); FXS.fx('slam'); U.built = 'gym'; goTab('club', 'pop'); toast('One more drill a practice.'); } }); }); }
/* the arena has a page of its own: arena-page.js */

/* ---------- YOUR DESK: how the ten years are going. Behind the crest, and a door in the office ---------- */
/* ten bars, one a season. Gold is a title. What has not happened yet is an empty place */
const decadeBars = (Y, from) => { const hi = Math.max(1000, ...Y.map(y => y.all)); return `<div class="bars">${Array.from({ length: X.YEARS }, (_, i) => { const y = Y[i]; return `<div class="${y ? y.title ? 't' : '' : 'no'}"><i style="height:${y ? Math.max(7, y.all / hi * 100) : 7}%"></i>${two(from + i)}</div>`; }).join('')}</div>`; };
function gm(how) {
  deep(); const S = U.S, N = nextUp(), Y = S.years.slice(0, X.YEARS), sum = Y.reduce((a, y) => a + y.all, 0) + Y.filter(y => y.title).length * X.TITLE, from = Y.length ? Y[0].y : S.year, D = S.decade;
  const p = show('', `${bar('Your desk', `Season ${S.n}${S.n > X.YEARS ? '' : ' of ' + X.YEARS}`)}<div class="scroll"><div class="dsk flat">${deskArt()}</div>${PROMISES.strip(S)}
    <section class="mat dcd"><small>${D ? `Final Decade Score, ${D.from} to ${D.to + 1}` : 'Decade Score so far'}</small><b>${num(D ? D.score : sum)}</b>${decadeBars(Y, from)}${D ? '<button class="k quiet wide" data-dec>See it again</button>' : ''}</section>
    <div class="tot"><div>Big nights won<b>${S.hist.filter(h => h.won).length} of ${S.hist.length}</b></div><div>Fans<b>${num(S.fans)}</b></div></div>
    ${MAKER.door()}
    <div class="keys"><button class="k quiet" data-guide>How the game works</button><button class="k quiet" data-set>Settings</button></div>${GUIDE.door()}</div>${foot(N)}`, how); back(); onward(p, N); GUIDE.wire(settings);
  PROMISES.wire(); MAKER.doors(); on('[data-guide]', guide); on('[data-dec]', () => FLOW.decade(true)); on('[data-set]', settings);
}
/* a club that is about to be deleted: what goes with it, and what stays on this phone */
const goneR = S => [['You lose', `${S.club.city} ${S.club.name}`, `Season ${S.n}, ${U.rec(S).W}-${U.rec(S).L}${S.titles ? `, ${S.titles} ${S.titles === 1 ? 'title' : 'titles'}` : ''}. All deleted.`, MAKER.badge(S.club, 52)], ['You keep', 'The combos you found', 'You learn the drills again.']];
function settings() {
  const S = U.S; open(`<div class="scroll"><h2>Settings</h2><div class="me2"><span class="pw">${bust(you(), 'hips', 4, 250)}</span><div><b>${S.club.city} ${S.club.name}</b><small>${season(S.year)}</small><button class="k" data-look>Change your face</button></div></div><button class="k quiet place" data-snd role="switch" aria-checked="${FXS.on}"><span>Sound</span><span class="sw ${FXS.on ? 'on' : ''}"></span></button>${GUIDE.knob()}<button class="k bad wide" data-new><span>Start over<small>Deletes this club. We ask first</small></span></button></div>`, s => {
    GUIDE.wire(settings, s); on('[data-look]', () => { U.you++; gm('none'); settings(); }, s); on('[data-snd]', () => { FXS.set(!FXS.on); settings(); }, s);
    on('[data-new]', () => sure({ ask: `Delete the ${S.club.name}?`, rows: goneR(S), yes: 'Delete and start over', bad: 1, fn: () => { shut(); U.KEEP.set('rtr_run', null, 1); U.title(); } }), s); });
}
/* the guide. Behind a button, like all of them */
function guide() { const L = [['Salary cap', `The most your payroll should be. Over it you can only fill empty positions. Every $1 over costs $${X.TAX} a year.`], ['Deals', 'One year costs more a year. Three years costs less, but you are stuck with it.'], ['Getting better', `Young men grow each summer, faster if they start. Most are at their best around ${Math.ceil(Object.values(CAREER.TURN).reduce((a, b) => a + b) / 5)}.`], ['Kids', `In his first ${X.KID} seasons a man keeps what he learns in drills. If you drafted him, he asks for less.`], ['Trades', `${X.TRADES} a season, until stretch ${X.DEADLINE} of ${X.GAMES.length} ends. Losing clubs pay most for kids and draft picks.`], ['A season', `${X.GAMES.length} stretches. Each is a practice, about ${X.GAMES[0]} games and a big night.`], ['Practice', 'Run one kind of drill a lot and it becomes your identity.'], ['Energy', 'Starters lose it, the bench gets it back. Tired men play worse and get hurt.'], ['Playoffs', 'Every two games you choose who plays more, and your game plan.']]; open(`<div class="scroll"><h2>How the game works</h2><div class="card">${L.map(r => `<div class="yr"><b>${r[0]}</b><span>${r[1]}</span></div>`).join('')}</div></div>`); }

Object.assign(U, { against, prize: PROMISES.prize, office, door, phone, agents, signing, whoGoes, toOffice, gm, promise: PROMISES.page, talk, block, upCard, buy, goneR, decadeBars, guide });
})();
