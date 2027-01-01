/* RING CHASERS: HOW MANY YOU HAVE AT EACH POSITION. One part for every page that asks "what do I need": the draft, the deals that end, the free agents, the market.
   THE RULE   A man counts once, at his main position (m.p), and two is enough. Where there are fewer than two, a man who also plays there (m.also) fills in, but only while his own position keeps two without him.
              Who is out for the season, or was sent away, does not count. Between seasons everybody is back, and who has no deal for next season does not count.
   DEPTH.count(S, men)         [{ p, n, of, men, from }] for PG to C. men: who plays there, the best first. from: those of them who fill in from another position
   DEPTH.strip(S, men, opts)   five chips in one key, as html. Green at two or more, yellow at one, red at none. A tap on it opens the sheet with the same men, nothing to wire. Draw it again after each choice
   DEPTH.sheet(S, men, opts)   your roster, by position. opts: back (what the key at the foot does, none: no key), say (what that key says)
   DEPTH.need(S, men)          { thin, one }: the position that is furthest under the league's usual two, and one with fewer than two men. Either can be null
   DEPTH.stand(S)              the roster as it stands after the choices made so far, and what men is when it is left out
   men is a plain list, for example DEPTH.stand(S).concat(aManYouMaySign). Nothing in here saves or changes anything */
(function () {
const U = UI, K = PARTS, { X, name, YR } = U, OF = 2, PLACE = { PG: 'point guard', SG: 'shooting guard', SF: 'small forward', PF: 'power forward', C: 'center' };
const isNew = (S, m) => (S.rookies || []).includes(m.i), summer = S => S.phase === 'over', guest = m => !!(m.for || m.fill), signed = (S, m) => (S.keep || {})[m.i] || 0;
const stand = S => summer(S) ? S.roster.filter(m => !guest(m) && (isNew(S, m) || m.yrs > 1 || signed(S, m))) : S.roster.slice();
const away = (S, m) => !summer(S) && !!(m.out || m.hurt > 0 && !X.outFor(S, m));

function count(S, men) {
  const all = (men || stand(S)).filter(m => !away(S, m)).sort(X.byO), at = Object.fromEntries(X.SPOTS.map(p => [p, all.filter(m => m.p === p)])), n = Object.fromEntries(X.SPOTS.map(p => [p, at[p].length]));
  /* who fills in: every way is tried, and the one that leaves the fewest holes wins. An empty position goes before one with a man, and the lesser man is the one who moves */
  const can = all.filter(m => n[m.p] > OF && (m.also || []).some(p => p !== m.p && n[p] < OF)).slice(-9), worth = k => k > 1 ? 5 : k * 3; let best = null, top = -1;
  (function go(i, moved) { if (i === can.length) { const v = X.SPOTS.reduce((a, p) => a + worth(n[p]), 0) - moved.reduce((a, [m]) => a + m.o / 1e4 + .01, 0); if (v > top) { top = v; best = moved.slice(); } return; } const m = can[i]; go(i + 1, moved); if (n[m.p] > OF) for (const p of m.also) if (p !== m.p && n[p] < OF) { n[m.p]--; n[p]++; moved.push([m, p]); go(i + 1, moved); moved.pop(); n[m.p]++; n[p]--; } })(0, []);
  return X.SPOTS.map(p => { const from = best.filter(q => q[1] === p).map(q => q[0]), l = at[p].filter(m => !best.some(q => q[0] === m)).concat(from).sort(X.byO); return { p, n: l.length, of: OF, men: l, from }; });
}

/* a tap on a strip knows its men: only the last few strips drawn are kept */
const drawn = new Map(); let last = 0;
function strip(S, men, opts) {
  drawn.set(++last, [S, men, opts]); if (drawn.size > 12) drawn.delete(drawn.keys().next().value); const l = count(S, men);
  return `<button class="dps" data-dep="${last}" aria-label="Your roster. ${l.map(q => `${PLACE[q.p]}: ${q.n} of ${q.of}`).join(', ')}">${l.map(q => `<i class="dp${Math.min(q.n, OF)}">${q.p} <b>${q.n}/${q.of}</b></i>`).join('')}</button>`;
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-dep]'), q = b && drawn.get(+b.dataset.dep); if (q) sheet(...q); });

/* WHERE YOU ARE THIN: the best two there, weighed the way a club weighs its own (club, in draft.js), against the usual two in the league. thin is the furthest under, when that is SHORT or more */
const SHORT = 2.5, NOBODY = 58, both = (a, b) => a * .7 + b * .3, mid = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : NOBODY;
function need(S, men) {
  const clubs = Object.keys(X.DATA.clubs).map(t => X.clubMen(S, t)).filter(l => l.length), at = count(S, men).map(q => { const all = clubs.map(l => l.filter(m => m.p === q.p).sort(X.byO).slice(0, 2).map(m => m.o)), usual = [0, 1].map(k => mid(all.filter(l => l.length > k).map(l => l[k]))), me = q.men.slice(0, 2).map(m => m.o); return { ...q, me, usual: usual.map(Math.round), short: both(...usual) - both(me[0] || NOBODY, me[1] || NOBODY) }; }).sort((a, b) => b.short - a.short);
  return { thin: at[0].short >= SHORT ? at[0] : null, one: at.find(q => q.n < OF) || null };
}

function sheet(S, men, opts) {
  const o = opts || {}, l = men || stand(S), C = count(S, l), { thin, one } = need(S, l), is = new Set(l.map(m => m.i)), gone = S.roster.filter(m => !is.has(m.i)), w = q => PLACE[q.p];
  const said = thin ? [thin.n < OF ? `You need a ${w(thin)}` : `Weak at ${w(thin)}`, `${thin.me.length ? `Your best ${thin.me.length > 1 ? 'two are' : 'is'} OVR ${thin.me.join(' and ')}` : 'Nobody is free to play there'}. The league's usual two are ${thin.usual.join(' and ')}.`] : [one ? `Only one ${w(one)}` : 'Two deep everywhere', 'No position is far below the league.'];
  const deal = m => { const more = m.yrs - 1, k = signed(S, m); return isNew(S, m) || !S.roster.includes(m) ? `<b>New</b>${m.yrs ? YR(m.yrs) : ''}` : guest(m) ? 'This season only' : !summer(S) ? m.out && m.dev ? `On the ${DEV.NAME}` : m.out || away(S, m) ? 'Out this season' : `${YR(m.yrs)} left` : more > 0 ? `${more} more ${more === 1 ? 'year' : 'years'}` : k && is.has(m.i) ? `<b>New deal</b>${YR(k > 1 ? 3 : 1)}` : '<b>Deal ends</b>'; };
  const man = m => { const to = C.find(q => q.from.includes(m)), off = !is.has(m.i) || away(S, m); return `<div class="${isNew(S, m) ? 'ours' : off ? 'dpo' : ''}">${U.ovr(m.o, 0, 34)}<span><b>${m.n}</b><small>${[m.age ? `Age ${m.age}` : '', to ? `counts at ${to.p}` : (m.also || []).length ? `also ${m.also.join('/')}` : ''].filter(Boolean).join(' · ')}</small></span><small class="r">${deal(m)}</small></div>`; };
  const group = q => { const here = l.concat(gone).filter(m => m.p === q.p).sort((a, b) => is.has(b.i) - is.has(a.i) || X.byO(a, b)), alt = l.filter(m => (m.also || []).includes(q.p)).sort(X.byO)[0]; return `<section class="tmt"><h3 aria-label="${w(q)}">${q.p}<i class="dp${Math.min(q.n, OF)}">${q.n}/${q.of}</i></h3><div class="rows">${here.map(man).join('')}${q.from.length ? `<div class="dpf"><small>${q.from.map(name).join(' and ')} can play here too.</small></div>` : here.length ? '' : `<div><span>Nobody${alt ? `<small>${name(alt)} also plays here.</small>` : ''}</span></div>`}</div></section>`; };
  U.open(`<h2 class="bdh">Your roster</h2><div class="scroll"><div class="tmd"><b>${said[0]}</b><p>${said[1]}</p><p>${summer(S) ? `${X.places(S)} of ${X.MOST} men now. ${l.length} ${l.length === 1 ? 'counts' : 'count'} for next season.` : `${X.places(S, l)} of ${X.MOST} men.`}</p></div>${C.map(group).join('')}</div>${o.back ? `<div class="foot">${K.go(o.say || 'Back', '', '', 'data-dpb')}</div>` : ''}`, s => { if (o.back) U.on('[data-dpb]', () => o.back(), s); }, null, 'dark tall brd');
}
window.DEPTH = { count, strip, sheet, need, stand, OF };
})();
