/* RING CHASERS: THINGS THAT COME OUT ONE AT A TIME. One pace for all of them, and the reveals that are pages of their own: the summer man by man. The order of the draft is in draft-night.js.
   PACE is seconds: turn, a card going over, beat, what is read before the next one, hold, the breath before the last one. The verdict (flow.js), the show (awards.js) and these pages all use it.
   Every one of them can be tapped along, or skipped with the key at the bottom. The numbers are out of the engine before the first of them is shown: nothing is decided by watching */
(function () {
const U = UI, K = PARTS, FL = window.FLOW, X = SIM, { $, show, on, bust, kit, fill, flow, name } = U, PACE = { turn: 330, beat: 1100, hold: 950 };
/* a name is words, never a piece of page. MAKER.read lets nothing else through, and this holds it here too */
const E = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/* wait, or go on at a tap. next() ends the wait that is on */
function pacer(p) { let go = null; const o = { fast: false, hops: 0, live: () => U.page === p, next: () => { o.hops++; if (go) go(); }, wait: ms => o.fast ? null : new Promise(r => { const t = setTimeout(done, ms / (U.sp * U.base)); function done() { clearTimeout(t); go = null; r(); } go = done; }) }; p.addEventListener('click', e => { if (!e.target.closest('button')) o.next(); }); return o; }
const at = v => Math.max(0, Math.min(100, (v - 45) / 55 * 100)).toFixed(1), say = q => q.lo === q.hi ? q.lo : `${q.lo} to ${q.hi}`;
/* what he could be, closing in from what you saw before (a) to what you see now (b). o: his rating now */
const range = (a, b, o) => `<div class="rng" style="--a:${at(a.lo)}%;--b:${100 - at(a.hi)}%;--c:${at(b.lo)}%;--d:${100 - at(b.hi)}%"><small>${b.lo === b.hi && b.hi <= o ? 'At his best' : `Could reach <b>${say(b)}</b>${a.lo === b.lo && a.hi === b.hi ? '' : `, was ${say(a)}`}`}</small><i class="tr"><i class="can"></i><i class="now" style="width:${at(o)}%"></i></i></div>`;

/* ---------- THE SUMMER, MAN BY MAN. The small changes first and the biggest last, then who is leaving. After it the whole summer is one page (yearend.js) ---------- */
const glance = FL.summer; FL.summer = async () => {
  const S = U.S, H = RECORDS.hall(S); if (H.sum === S.n) return glance(); U.spot({ k: 'summer' }); const rk = S.rookies || [], up = X.dealsUp(S), walks = a => !!a.m.for || up.some(q => q.m === a.m) && !(S.keep || {})[a.m.i], A = X.ahead(S).filter(r => !rk.includes(r.m.i)), stay = A.filter(a => a.row && !walks(a)).sort((a, b) => Math.abs(a.d) - Math.abs(b.d) || a.d - b.d), bye = [...A.filter(a => !a.row).map(a => [a.m, a.later ? 'Misses the season' : a.m.fill ? 'Leaves' : a.m.y < 6 ? 'Out of the league' : 'Retires']), ...A.filter(a => a.row && walks(a)).map(a => [a.m, 'Leaves'])]; if (!stay.length) { H.sum = S.n; return glance(); }
  U.at('club'); flow('lock'); U.sp = 1; const sm = innerHeight < 740, p = show('gro', `<div class="bar root"><h1>Summer of ${S.year + 1}</h1></div><div class="mid"><section class="mat gman" id="gm"></section><div class="lab" id="gl">Who got better, and who did not</div><div class="grw" id="gd"></div></div><div class="foot">${K.go('Skip', 'Tap to go faster')}</div>`, 'push'), P = pacer(p); on('[data-go]', () => { P.fast = true; P.next(); H.sum = S.n; glance(); });
  const card = (m, r, pose, big, line) => { $('#gm').className = `mat gman${big ? ' big' : ''}`; $('#gm').innerHTML = `<span class="fig">${bust(kit(m), pose, 3, sm ? 200 : 290)}</span><div><h2>${E(m.n)}</h2>${line}</div>`; fill(); };
  for (const [i, r] of stay.entries()) { if (!P.live()) return; const m = r.m, last = i === stay.length - 1, next = { ...m, o: r.o, y: m.y + 1, with: (m.with || 0) + 1, pt: m.y + 1 >= X.PRIME ? r.o : m.pt }; if (last && stay.length > 1) { card(m, r, 'hips', true, `<p>The biggest change of the summer.</p><div class="jump">${U.ovr(m.o, '#5b5e69', 27, 0)}</div>`); await P.wait(PACE.hold); if (!P.live()) return; }
    card(m, r, r.d > 0 ? 'flex' : r.d < 0 ? 'sad' : 'hips', last, `<div class="jump">${U.ovr(m.o, '#5b5e69', 27, 0)}${K.ic('next', 1)}<span class="land">${U.ovr(r.o, 0, 36, 0)}</span></div><p>${r.why}.</p>${range(X.pot(S, m), X.pot(S, next), r.o)}`); FXS.fx(r.d > 0 ? 'coin' : r.d < 0 ? 'bad' : 'flip', i); $('#gd').insertAdjacentHTML('afterbegin', `<div class="land">${U.grown(m, m.o, r.o)}</div>`); await P.wait(last ? PACE.beat * 1.7 : PACE.beat); }
  if (bye.length) { if (!P.live()) return; $('#gl').textContent = 'Not here next season'; $('#gd').innerHTML = ''; $('#gd').classList.add('one'); for (const [m, w] of bye) { if (!P.live()) return; const h = H.men[m.i], n = h ? h.s : m.with || 1; card(m, null, 'sad', false, `<p><b>${w}</b></p><p>${n > 1 ? `${n} seasons` : 'One season'} with the club.${h && h.t ? ` ${RECORDS.plural(h.t, 'title')}.` : ''}</p>`); FXS.fx('groan'); $('#gd').insertAdjacentHTML('afterbegin', `<div class="land"><b>${name(m)}</b><i class="mut">${w}</i></div>`); await P.wait(PACE.beat); } }
  /* the promise that waited for the summer: is he still here */
  if (P.live() && !P.fast && PROMISES.summerRow(S)) { $('#gm').remove(); $('#gl').textContent = 'Your promise to the town'; $('#gd').outerHTML = PROMISES.summerRow(S).replace('class="', 'class="land '); fill(); FXS.fx(PROMISES.stays(S, S.promise) ? 'win' : 'groan'); await P.wait(PACE.beat); }
  if (P.live() && !P.fast) K.regoing($('[data-go]'), 'The whole summer', 'On one page');
};

window.REVEALS = { E, PACE, pacer, range };
})();
