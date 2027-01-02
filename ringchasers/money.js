/* RING CHASERS: CASH AND THE CAP ON A PAGE. The rules are in books.js and sim.js, this only shows them.
   They must never be mistaken for each other. CASH is the coin and gold: what is in the bank. The CAP is its own picture and green: a limit on what players are paid. The same picture, color and words everywhere, and a number of one never stands where the other is expected.
   For every page that shows either:
     MONEY.cap(S, o)     the payroll filling a bar towards the cap line, the room left, and where a choice would move it. o:
                           add    what a man you look at would be paid a year        after   the club after it (SIM.trial), in place of add
                           next   true: next season                                 q       [before, after] from SIM.lineIf, when you have them already
                           mini   true: the bar and the cap space, nothing else
     MONEY.cash(S, o)    cash before and after. o.cost what it takes now, o.after the club after it (for what the bills do then), o.next true: in the summer, when the bills are next season's
     MONEY.both(S, o)    the two of them together, for a sheet that asks. o as above
     MONEY.warn(S)       a key that says when the cash runs out, or nothing. It opens the page
     MONEY.page(how)     the money page */
(function () {
const U = UI, K = PARTS, { X, usd, name, show, on, open, back, bar, foot, onward, nextUp, deep } = U, B = BOOKS, cap1 = s => s[0].toUpperCase() + s.slice(1);
const COIN = z => K.ic('coin', z || 1.1), CAP = z => K.fic('cap', Math.round(18 * (z || 1.1)));
const ENDS = ['November', 'January', 'February', 'April'], pc = v => Math.max(0, Math.min(100, v)).toFixed(1) + '%';
/* a forecast is a guess, so it reads like one: two figures that count */
const about = v => { const a = Math.abs(v), s = Math.pow(10, Math.max(0, Math.floor(Math.log10(a || 1)) - 1)); return usd(Math.round(a / s) * s); };

/* ---------- THE CAP, AS A PICTURE ---------- */
/* the bar is a quarter longer than the cap, so there is a line in it to come up to and to go over */
const LONG = 1.25;
function cap(S, o = {}) {
  const a = o.q ? o.q[0] : X.lineIf(S, 0, o.next), b = o.q ? o.q[1] : o.after ? X.lineIf(o.after, 0, o.next) : X.lineIf(S, o.add || 0, o.next), top = Math.max(b.line * LONG, a.pay, b.pay), w = v => pc(v / top * 100), lo = Math.min(a.pay, b.pay), d = b.pay - a.pay, room = b.over ? `<b class="ov">${usd(b.over)}</b> over the cap` : `<b>${usd(b.room)}</b> cap space`;
  const pic = `<i class="cb" aria-hidden="true"><u style="width:${w(lo)}"></u>${d ? `<s class="${d > 0 ? 'more' : 'less'}" style="width:${w(Math.abs(d))}"></s>` : ''}<em style="left:${w(b.line)}"></em></i>`, cls = `capb${b.over ? ' over' : ''}`;
  if (o.mini) return `<span class="${cls} mini">${CAP(.9)}${pic}<span>${room}</span></span>`;
  return `<span class="${cls}">${CAP(1.2)}<span class="tx"><span>${o.next ? 'Next payroll' : 'Payroll'} <b>${usd(b.pay)}</b></span><span>Cap <b>${usd(b.line)}</b></span><span class="q">${b.over ? 'Over by' : 'Cap space'} <b>${usd(b.over || b.room)}</b></span></span>${pic}</span>`;
}
/* ---------- CASH, BEFORE AND AFTER ---------- */
function cash(S, o = {}) {
  const c = o.cost || 0, to = S.cash - c, most = Math.max(S.cash, to, 1), more = o.after && !o.next && S.phase !== 'over' ? Object.values(X.bills(o.after)).reduce((a, b) => a + b, 0) - X.wages(S) : 0;
  return `<span class="cshb${to < 0 ? ' over' : ''}">${COIN(1.2)}<span class="tx"><span>Cash <b>${c ? `${usd(S.cash)} to ${usd(to)}` : usd(S.cash)}</b></span><span class="q">${c > 0 ? `<b>${usd(c)}</b> now` : 'Nothing now'}</span></span><i class="cb" aria-hidden="true"><u style="width:${pc(Math.min(S.cash, to) / most * 100)}"></u>${c ? `<s class="less" style="width:${pc(Math.min(c, S.cash) / most * 100)}"></s>` : ''}</i>${more ? `<small>Bills ${more > 0 ? 'up' : 'down'} ${usd(Math.abs(more))} a stretch</small>` : ''}</span>`;
}

/* the two of them in a decision, always both, always in this order. A sheet that asks (DECIDE.open, UI.sure) shows this and no other sum of its own */
function both(S, o = {}) { const b = o.q ? o.q[1] : X.lineIf(o.after || S, o.add || 0, o.next); return `<section class="d-cap">${cap(S, o)}${b.over ? `<p class="dn">Costs ${usd(b.tax)} cash extra a year.</p>` : ''}${cash(S, o)}</section>`; }

/* ---------- WHERE IT GOES ---------- */
const pic_ = (n, z) => ART_MAP.icons.at[n] ? K.ic(n, z) : K.fic(n, Math.round(18 * z)), NAME = { gate: 'Tickets', food: 'Food', league: 'League payment', season: 'Season tickets', loan: 'League loan', prize: 'Promise kept', playoffs: 'Playoffs', title: 'Title', other: 'Other', pay: 'Players', tax: 'Cap tax', staff: 'Staff', rub: 'Trainer', run: 'Upkeep', build: 'Building', fee: 'Hiring', release: 'Released players', back: 'Loan paid back', held: 'Promise broken', doors: 'Cheaper tickets', bills: 'Bills' };
const PIC = { gate: 'fan', food: 'a_food', season: 'fan', league: 'league', loan: 'league', back: 'league', prize: 'talk', playoffs: 'star', title: 'star', held: 'talk', pay: 'roster', tax: 'lock', staff: 'talk', rub: 'talk', run: 'club', build: 'club', fee: 'plus', release: 'x', doors: 'fan', bills: 'office', other: 'coin' };
const said = q => q.k === 'stretch' ? `Stretch ${q.n}` : q.k === 'build' ? q.who === 'gym' ? 'The gym' : (ARENA.P[q.who] || { n: 'The arena' }).n : q.k === 'fee' ? `Hired ${q.who}` : q.k === 'release' ? `Released ${q.who}` : NAME[q.k];
/* when the cash runs out, or how much is left, in one line */
const word = (S, F) => S.phase === 'over' ? 'The season is over.' : F.broke != null ? `You run out in ${ENDS[F.broke]}.` : `About ${about(F.end)} left by April.`;
const warn = S => { if (S.phase === 'over' || S.phase === 'expand') return ''; const F = B.ahead(S); return F.broke == null ? '' : `<button class="k monk" data-money>${COIN(1.4)}<span>Cash runs out in ${ENDS[F.broke]}<small>See what would help</small></span></button>`; };
/* the bank at the end of every stretch: played ones full, the ones to come striped, and red where there is nothing */
function chart(S, F) {
  const L = B.of(S), was = [['Start', L.at0], ...(L.c || []).map((v, k) => [ENDS[k].slice(0, 3), v])].map((q, k, a) => k === a.length - 1 ? ['Now', S.cash] : q), l = [...was.map(q => [...q, '']), ...F.l.map(q => [ENDS[q.k].slice(0, 3), q.cash, q.cash < X.floorOf(S) ? 'no' : 'yet'])], top = Math.max(1, ...l.map(q => q[1]));
  return `<div class="mch" role="img" aria-label="Cash by stretch">${l.map(([m, v, c]) => `<div class="${c}"><b>${v < 0 ? '-' : ''}${c ? about(v) : usd(v)}</b><i style="height:${Math.max(3, Math.round(Math.max(0, v) / top * 58))}px"></i><small>${m}</small></div>`).join('')}</div>`;
}
const side = (t, l, sum, most, c) => l.length ? `<section class="mside ${c}"><h3>${t}<b>${usd(sum)}</b></h3>${l.map(([k, v]) => `<div>${pic_(PIC[k], 1.1)}<span>${NAME[k]}</span><i class="cb"><u style="width:${pc(v / most * 100)}"></u></i><b>${usd(v)}</b></div>`).join('')}</section>` : '';
function page(how) {
  deep(); const S = U.S, N = nextUp(), F = B.ahead(S), Q = B.season(S), most = Math.max(1, ...Q.in.map(q => q[1]), ...Q.out.map(q => q[1])), log = B.since(S), fix = F.broke != null ? B.fixes(S) : [];
  const keys = { tix: f => ['data-fx="tix"', 'Raise ticket prices', `Up to ${about(f.v)} more by April. Fewer fans.`, 'fan'], staff: f => [`data-fx="staff"`, `Fire your ${X.JOBS[f.j].toLowerCase()}`, `Saves about ${about(f.v)} by April.`, 'talk'], trade: f => [`data-fx="trade" data-m="${f.m}"`, `Trade ${name(X.man(S, f.m))}`, `Saves up to ${about(f.v)} by April.`, 'swap'] };
  const p = show('mny', `${bar('Money')}<div class="scroll"><section class="mat mhd${F.broke != null ? ' bad' : ''}"><div class="big">${COIN(2)}<b>${usd(S.cash)}</b><span>${word(S, F)}</span></div>${chart(S, F)}</section>${fix.length ? `<div class="lab">What would help</div><div class="mfx">${fix.map(f => { const [a, t, s, i] = keys[f.k](f); return `<button class="k" ${a}>${K.ic(i, 1.4)}<span>${t}<small>${s}</small></span></button>`; }).join('')}</div>` : ''}${log.length ? `<div class="lab">Since last time</div><section class="mat mlog">${log.map(q => `<div><span>${said(q)}</span><b class="${q.v < 0 ? 'dn' : 'up'}">${q.v < 0 ? '-' : '+'}${usd(Math.abs(q.v))}</b></div>`).join('')}</section>` : ''}<div class="lab">This season</div><div class="mat mbk">${side('Came in', Q.in, Q.ins, most, 'in')}${side('Went out', Q.out, Q.outs, most, 'out')}${Q.in.length || Q.out.length ? '' : '<p class="mut">Nothing yet.</p>'}</div><div class="lab">Payroll is something else</div><button class="k quiet wide mcap" data-cap>${cap(S)}</button><p class="mut">Cash pays the bills. The cap only limits what players are paid.</p></div>${foot(N)}`, how || 'push');
  onward(p, N); back(); on('[data-cap]', () => U.wageSheet()); on('[data-fx]', d => d.fx === 'tix' ? U.arena() : d.fx === 'staff' ? U.staffPage() : U.block(X.man(S, d.m)));
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-money]'); if (b && !b.disabled) { FXS.fx('tap'); U.shut(); page(); } });
window.MONEY = { cap, cash, both, warn, page, about, COIN, CAP };
})();
