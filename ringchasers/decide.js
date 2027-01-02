/* RING CHASERS: ONE LAYOUT FOR EVERY BIG DECISION (sign, trade, release, keep). The question, the man, what changes, what you choose, the cap space, one key.
   It stands on UI.sure, so it is asked once: Go back, a tap outside and a double tap are safe, and the key does it. Nothing else asks again.
   Every number comes from SIM.trial: the thing is done to a copy of the club by the real rules, and the page says what changed. So what it says is what will be played.

   DECIDE.open(o)        the sheet. o:
     at      [n, ...]    which row of each list is chosen when it opens
     view    at => v     what the page says for these choices. Called again on every tap. v:
       ask     the question          who     { m, kit, c, line } the man it is about
       picks   [{ label, rows: [{ t, s, r, art, off }] }]   what you choose, a list or two. t: big, s: small under it, r: on the right, off: why he cannot. One row is not a choice, it is only shown
       after   the club after it (SIM.trial)      inn, out  the man who comes, the men who go
       them    [city, OVR now, OVR after]         say       [[words, 'up' | 'dn' | '']] more to know
       odds    { q, w, k, say } a chance, in a word the engine stands behind: the question, the word, up or dn, and why [[words, 'up' | 'dn' | '']]
       cash    what it takes out of the bank now      next  1: the bar is next season's payroll
       fin     the last line         yes, bad, off          the key, red for a loss, or why it cannot be pressed
       rows    [{ l, v } or { l, t, k }]  short rows under what changes: a label with a value, or with a few words (t), green or red (k)
       html    () => the whole page, for a decision with a picture of its own (trade-page.js). Then only yes, bad and off are read
       cmp     () => page            what is behind the Compare key       more  a key at the very end
     fn      at => do it             wire    (sheet, at) => your own keys
   DECIDE.body(v, at)  the same as a string, for a page of its own (keep) or a wide screen. Its parts are .d-ask .d-man .d-chg .d-pick .d-cap .d-fin, so two columns are css and nothing else
   DECIDE.bars(a, b, k)       two men, skill by skill. DECIDE.gapKey(S) the key that says a position is empty */
(function () {
const U = UI, K = PARTS, { X, usd, name, YR, posOf, ovr, bust, kit } = U, P3 = ['point guard', 'shooting guard', 'small forward', 'power forward', 'center'], cap1 = s => s[0].toUpperCase() + s.slice(1), and = l => l.join(', ').replace(/, ([^,]*)$/, ' and $1');
const ARR = '<svg viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true"><path d="M4 0h1v1h1v1h1v1h1v1h1v1h-3v4h-3v-4h-3v-1h1v-1h1v-1h1v-1h1z"/></svg>', arrow = d => d ? `<i class="arr ${d > 0 ? 'up' : 'dn'}">${ARR}</i>` : '';
/* one line of what changes. good: is more better */
const line = (l, a, b, say, good) => { const d = (b - a) * (good === false ? -1 : 1), f = say || (v => v); return `<div class="d-row"><span>${l}</span><b class="${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${a === b ? `stays ${f(b)}` : `${a == null ? 'nobody' : f(a)} to ${f(b)}`}${a === b || good === 0 ? '' : arrow(d)}</b></div>`; };
/* what a man plays at in that place, the number the games use */
const plays = (m, k) => m.o - X.offPts(m, k), inSpot = (S, k) => plays(X.man(S, S.five[k]), k);
/* WHAT CHANGES between two clubs, now and after: the places, the team, and who goes where */
function changes(v) {
  const S = U.S, C = v.after, T = [], L = [], inn = v.inn, out = v.out || [], k1 = inn ? C.five.indexOf(inn.i) : -1, own = inn && X.SPOTS.indexOf(inn.p), all = [0, 1, 2, 3, 4], moved = all.filter(k => S.five[k] !== C.five[k]);
  /* the place it is about: where he will play, or where he would. Then every other place that gets another number */
  const main = inn ? k1 >= 0 ? k1 : own : out.length ? S.five.indexOf(out[0].i) : -1, ks = [...(main >= 0 ? [main] : []), ...moved.filter(k => k !== main && inSpot(S, k) !== inSpot(C, k))].slice(0, 3);
  for (const k of ks) T.push(line(cap1(P3[k]), inSpot(S, k), inSpot(C, k))); T.push(line('Team OVR', X.overall(S, 'me').o, X.overall(C, 'me').o)); if (v.them) T.push(line(`${v.them[0]} OVR`, v.them[1], v.them[2], 0, 0));
  if (inn && k1 < 0) { const b = X.man(C, C.five[own]), at = plays(b, own), y = b.y < inn.y - 2 && X.pot(S, b).hi > b.o + 2; L.push([at >= inn.o ? `He sits behind ${name(b)}, OVR ${at}${at < b.o ? ` at ${P3[own]}` : ''}${y ? ' and younger' : ''}.` : X.subs(C).some(q => q && q.i === inn.i) ? 'He starts on the bench.' : 'He\'s not one of the ten who play.', '']); }
  for (const [k, i] of S.five.entries()) if (X.man(C, i) && X.fit(X.man(C, i)) && !C.five.includes(i)) L.push([`${name(X.man(C, i))} ${X.steps(X.man(S, i), k) ? 'was out of position and ' : ''}goes to the bench.`, '']);
  for (const k of moved) { const m = X.man(C, C.five[k]), was = S.five.indexOf(m.i); if (inn && m.i === inn.i) { if (X.steps(m, k)) L.push([`He plays ${P3[k]}.`, '']); continue; } L.push([was < 0 ? `${name(m)} starts at ${P3[k]}.` : `${name(m)} moves to ${P3[k]}.`, '']); }
  { const f = FOCUS.man(S); if (f && !X.man(C, f.i)) L.push(['Your focus player goes. His unfinished bar is lost.', 'dn']); }
  /* the OVR counts the best ten. How the starters fit is in the games too, and it can go the other way */
  { const f = q => X.chem(q, X.five(q)).v, d = f(C) - f(S); if (Math.abs(d) >= 1) L.push([`Your starters fit ${d > 0 ? 'better' : 'worse'} together.`, d > 0 ? 'up' : 'dn']); }
  const g0 = X.gaps(S), g1 = X.gaps(C), nw = g1.filter(g => !g0.some(q => q.k === g.k)), shut = g0.filter(g => !g1.some(q => q.k === g.k)); if (nw.length) L.unshift([`This leaves you with no ${and(nw.map(g => P3[g.k])).replace(' and ', ' and no ')}.`, 'dn']); if (shut.length) L.unshift([`Now you have a ${and(shut.map(g => P3[g.k])).replace(' and ', ' and a ')}.`, 'up']);
  return { rows: T, says: L };
}
const list = (p, j, at) => { const one = p.rows.length < 2, tag = one ? 'div' : 'button'; return `<section class="d-pick"><h3>${p.label}</h3>${p.rows.map((r, i) => `<${tag} class="${one ? '' : 'k '}opt" ${one ? '' : `${p.attr ? p.attr(i) : `data-k="${i}"`} data-j="${j}" aria-pressed="${i === at}" ${r.off ? 'disabled' : ''}`}>${one ? '' : `<i class="tick">${i === at ? K.ic('check', .9) : ''}</i>`}${r.art || ''}<span><b>${r.t}</b><small>${r.off || r.s}</small></span>${r.r && !r.off ? `<em>${r.r}</em>` : ''}</${tag}>`).join('')}</section>`; };
const body = (v, at) => { const c = v.after ? changes(v) : { rows: [], says: [] }, says = [...c.says, ...(v.say || [])], { m } = v.who; return `<h2 class="d-ask">${v.ask}</h2>
  <div class="d-man"><span class="pw" style="background:${v.who.c}">${bust(v.who.kit, v.who.pose || 'hold', 4, 150)}</span><span class="tx"><b>${posOf(m)} · ${v.who.t || cap1(U.yearOf(m))}</b><small>${v.who.t ? `${cap1(U.yearOf(m))}. ` : ''}${U.canBe(m, 1)}</small>${v.who.line ? `<small>${v.who.line}</small>` : ''}</span>${ovr(m.o, v.who.c, 36)}</div>${v.odds ? `<section class="d-chg d-odds">${`<div class="d-row"><span>${v.odds.q}</span><b class="${v.odds.k}">${v.odds.w}</b></div>`}<p>${v.odds.say.map(([t, k]) => `<span class="${k}">${t}</span>`).join(' ')}</p></section>` : ''}
  <section class="d-chg">${c.rows.join('')}${(v.rows || []).map(r => `<div class="d-row${r.t ? ' tx2' : ''}"><span>${r.l}</span><b class="${r.k || ''}">${r.t || r.v}</b></div>`).join('')}${says.length || v.cmp ? `<div class="d-say"><p>${says.map(([t, k]) => `<span class="${k}">${t}</span>`).join(' ')}</p>${v.cmp ? '<button class="k cmpk" data-cmp aria-expanded="false">Compare</button>' : ''}</div><div class="d-cmp" hidden></div>` : ''}</section>${v.after && (v.inn || v.out && v.out.length) ? U.depth(v.after.roster, v.back && { back: v.back, say: 'Back to the question' }) : ''}${(v.picks || []).map((p, j) => list(p, j, at[j])).join('')}${MONEY.both(U.S, { after: v.after, q: v.cap, cost: v.cash, next: v.next })}${v.fin ? `<p class="d-fin">${v.fin}</p>` : ''}${v.more || ''}`; };
function open(o) {
  /* a look at the roster from the question, and back to it with the same choices */
  const at = (o.at || []).slice(), see = () => ({ ...o.view(at), back: () => open({ ...o, at }) }); let v = see(), sh = null, cmp = false;
  /* an answer takes one tap. The guard, the way back and the saving are all in UI.sure */
  U.sure({ ask: v.ask, yes: v.yes, bad: v.bad, fn: () => o.fn(at) }); sh = document.getElementById('sheet'); sh.classList.add('dec'); const key = sh.querySelector('[data-sure]'), sc = sh.querySelector('.scroll');
  const draw = first => { if (!first) v = see(); const y = sc.scrollTop; sc.innerHTML = v.html ? v.html() : body(v, at); key.disabled = !!v.off; K.regoing(key, v.yes, v.off || ''); const box = sc.querySelector('.d-cmp'), show = () => { if (!v.cmp) return; box.hidden = !cmp; box.innerHTML = cmp ? v.cmp() : ''; sc.querySelector('[data-cmp]').setAttribute('aria-expanded', cmp); U.fill(); }; show(); U.fill(); sc.scrollTop = y;
    U.on('[data-cmp]', () => { cmp = !cmp; show(); }, sc); U.on('.opt[data-j]', (d, b) => { const j = +d.j, i = [...b.parentNode.querySelectorAll('.opt')].indexOf(b); if (at[j] !== i) { at[j] = i; draw(); } }, sc); if (o.wire) o.wire(sc, at); }; draw(1);
}
/* two men, skill by skill: the one you have and the one you get */
const bars = (a, b, c) => `<div class="duel two2"><div class="hd"><b>${name(a)}</b><b>${name(b)}</b></div>${U.SK4.map(([q, n]) => `<div style="--c:${U.SC[q]}" class="${a[q] === b[q] ? 'eq' : a[q] > b[q] ? 'dus' : 'dth'}"><b>${a[q]}</b><i class="tr"><i style="width:${a[q]}%"></i></i><span>${K.chip(U.SKC[q], 18)}${n}</span><i class="tr"><i style="width:${b[q]}%"></i></i><b>${b[q]}</b></div>`).join('')}</div>`;

/* A POSITION NOBODY CAN PLAY, in a few words, and the key that goes where one can be found. The roster shows it. Free agents always has somebody for it (SIM.fillers) */
const outSay = (S, m) => { const n = X.outFor(S, m); return n ? `${name(m)} is out ${n} games` : `${name(m)} is out this season`; };
const gapSay = g => g.why === 'hurt' ? `Your ${P3[g.k]} is hurt` : `No ${P3[g.k]}`, /* the men who are out come first: somebody can play for them (SIM.outs) */
  gapKey = S => { const g = S.phase === 'over' ? [] : X.gaps(S), h = X.outs(S)[0], many = X.tooMany(S); if (many) return `<button class="k gapk" data-many><span>One man too many<small>Choose who goes</small></span></button>`; if (h && !g.some(q => q.why === 'none')) return `<button class="k gapk" data-rep="${h.i}"><span>${outSay(S, h)}<small>Replace him?</small></span></button>`; return g.length ? `<button class="k gapk" data-gap><span>${g.length > 1 ? `${g.length} positions are empty` : gapSay(g[0])}<small>Find ${g.length > 1 ? 'men to fill in' : 'one'}</small></span></button>` : ''; };
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-gap],[data-rep],[data-many]'); if (b && !b.disabled) { FXS.fx('tap'); if (b.dataset.many != null) return U.whoGoes(); U.shut(); if (b.dataset.rep) FLOW.replace(b.dataset.rep); else U.agents('push'); } });

/* WHOSE DEAL IS UP, in the same layout (yearend.js calls it on its page, with its own keys). kept: what you picked for him, or nothing */
function keep(page, a, kept) {
  const S = U.S, { m, ask } = a, now = kept ? ask[kept > 1 ? 1 : 0] : 0, C = X.trial(S, c => { c.roster.splice(c.roster.indexOf(m), 1); X.mend(c); }), z = i => X.lineIf(S, ask[i] - now, true), off = X.lineIf(S, -now, true), opt = (y, i) => { const q = z(i); return `<button class="k opt" data-k="${m.i}" data-y="${y}" aria-pressed="${kept === y}"><i class="tick">${kept === y ? K.ic('check', .9) : ''}</i><span><b>${YR(y)}, ${usd(ask[i])}${y > 1 ? '' : ' a year'}</b><small>${y > 1 ? `Then ${U.MORE} a year. ` : ''}${q.over ? `${usd(q.over)} over the cap, ${usd(q.tax)} extra a year` : `${usd(q.room)} cap space after`}</small></span><em>${usd(PAY.total(ask[i], y))}<small>in total</small></em></button>`; };
  const { rows, says } = changes({ after: C, out: [m] }), box = page.querySelector('.mid'); box.className = 'mid scroll dec'; box.innerHTML = `<h2 class="d-ask">Keep ${m.n}?</h2><div class="d-man"><span class="pw" style="background:${S.club.c}">${bust(kit(m), kept ? 'pump' : 'hips', 4, 150)}</span><span class="tx"><b>${posOf(m)} · ${cap1(U.yearOf(m))}</b><small>${U.canBe(m, 1)}</small><small>Made ${usd(m.pay)} this season</small>${m.lied === S.year && !a.no ? '<small class="dn">You broke your word. He asks for more.</small>' : MOODS.deal(a) ? `<small class="${MOOD.v(m) > 0 ? 'up' : 'dn'}">${MOODS.deal(a)}</small>` : ''}</span>${ovr(m.o, 0, 34)}</div>
  <section class="d-pick ask3"><h3>${a.no ? 'He says no' : 'New deal'}${!a.no && X.loyal(m) === X.HOMER ? '<small>You drafted him. He asks for less.</small>' : ''}</h3>${a.no ? `<p>${MOOD.noWhy(m)}</p>` : opt(1, 0) + opt(3, 1)}<button class="k opt walk" data-k="${m.i}" data-y="0" aria-pressed="${kept === 0}"><i class="tick">${kept === 0 ? K.ic('check', .9) : ''}</i><span><b>Let him leave</b><small>You get nothing. ${off.over ? `${usd(off.over)} over the cap` : `${usd(off.room)} cap space`}</small></span></button></section><section class="d-chg"><h3>Without him</h3>${rows.join('')}${says.length ? `<p>${says.map(([t, k]) => `<span class="${k}">${t.replace('This leaves you with', 'You would have')}</span>`).join(' ')}</p>` : ''}</section>`; U.fill();
}
window.DECIDE = { open, body, changes, bars, gapKey, gapSay, outSay, keep, P3, and, plays };
})();
