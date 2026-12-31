/* RING CHASERS: THE DECADE SCORES. The board of everybody's finished decades, and your best one. A page behind the League room and the Decade Score.
   A decade is written down on this phone the moment it is struck (rtr_decades), signed in or not, so your best stays when you start over. Signed in, it goes to the site's server, which checks the ten seasons and works out the score itself
   (functions/_ringchasers, by decade-rule.js). A guest's goes up when he signs in. Nothing is asked for before this page is opened */
(function () {
const U = UI, K = PARTS, { X, on, num, deep } = U, KEY = 'rtr_decades', MOST = 30, SHOWN = 50, AC = ACCOUNT;
const list = () => { const l = KEEP.get(KEY); return Array.isArray(l) ? l : []; }, put = l => KEEP.set(KEY, l), mine = () => list().filter(d => !d.who || d.who === AC.uid()), best = () => mine().sort((a, b) => b.score - a.score)[0];
/* at: in (the board has it), no (it was refused) */
const mark = (seed, o) => put(list().map(d => d.seed === seed ? { ...d, ...o } : d));
function heard(S) { const D = S.decade; if (!D || list().some(d => d.seed === S.seed)) return; const rows = DECADE.rows(S); put([...list(), { seed: S.seed, who: AC.uid(), club: MAKER.then(S, D.to), from: D.from, score: D.score, titles: D.titles, wins: D.W, rows }].sort((a, b) => b.score - a.score).filter((d, i) => i < MOST || !d.at)); send(); }
let busy = null; const send = () => busy || (busy = go().catch(() => {}).then(() => { busy = null; }));
async function go() {
  for (const d of mine()) { const t = AC.token(); if (d.at || !t) continue; const c = d.club || {}, r = await fetch('/api/ringchasers/decade', { method: 'POST', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify({ seed: d.seed, seasons: d.rows, club: c.own ? { own: 1, city: c.city, name: c.name, abbr: c.abbr, m: c.m, s: c.s, em: c.em, ex: c.ex, tx: c.tx } : { mark: c.mark } }) });
    if (r.ok) { const j = await r.json().catch(() => null); if (j && j.score != null) { mark(d.seed, { at: 'in', who: AC.uid() }); got = null; } else return; } else if (r.status === 400) mark(d.seed, { at: 'no' }); else return; } }
/* the board: { rows } or { no: 'soon' | 'off' }. It is kept for a minute */
let got = null, when = 0, gone = false; async function read() { if (got && Date.now() - when < 60000) return got; if (!await AC.load()) return { no: 'off' }; const c = AC.client(); if (!c) return { no: 'off' }; const r = await Promise.race([c.rpc('ringchasers_board', { p_limit: SHOWN }), new Promise(q => setTimeout(q, 12000, null))]).catch(() => null); if (!r) return { no: 'off' }; if (r.error) return { no: r.status === 404 ? 'soon' : 'off' }; if (!Array.isArray(r.data)) return { no: 'off' }; when = Date.now(); return got = { rows: r.data }; }
const LOOK = ['abbr', 'm', 's', 'em', 'ex', 'tx'], clubOf = r => X.CLUBS.find(c => c.mark === r.stock) || MAKER.make({ city: r.city, name: r.name, ...Object.fromEntries(LOOK.map((k, i) => [k, (r.look || [])[i]])) }), safe = t => String(t == null ? '' : t).replace(/[^\w-]/g, '').slice(0, 24);
const span = y => `${y} to ${y + X.YEARS}`, ttl = n => `${n} ${n === 1 ? 'title' : 'titles'}`;
async function page(from) {
  const look = from === 'dec', B = best(), N = !look && U.S && U.nextUp(); if (U.S && !look) deep(); const p = U.show('dcs', `${U.bar('Decade Scores')}<div class="scroll">${B ? `<section class="mat dcd"><small>Your best</small><b>${num(B.score)}</b><small>${MAKER.mend(B.club).name}, ${span(B.from)}</small></section>` : ''}<div id="dcl"><p class="ld">Loading.</p></div></div>${N ? U.foot(N) : `<div class="foot">${K.go('Back')}</div>`}`, 'push');
  const back = () => look ? FLOW.decade(gone) : U.S ? U.goTab('league', 'pop') : U.title('pop'); on('[data-back]', back); if (N) U.onward(p, N); else on('[data-go]', back); await send(); const r = await read(); if (U.page !== p) return; const box = p.querySelector('#dcl'), q = best(), wait = q && !q.at;
  const out = q && !AC.uid() ? '<button class="k quiet wide" data-in>Sign in to put yours on the board</button>' : q && q.at === 'no' ? '<p class="mut">Your best was not accepted.</p>' : wait && !r.no ? '<p class="mut">Yours goes up later.</p>' : '';
  if (r.no) box.innerHTML = `<p class="ld">${r.no === 'soon' ? 'The leaderboard is not open yet.' : 'No connection. Try again later.'}</p>${r.no === 'soon' ? '' : out}`;
  else { const L = r.rows.map(d => ({ ...d, cl: clubOf(d) })); await Promise.race([LOGO.need(L.map(d => d.cl)), new Promise(z => setTimeout(z, 3000))]); if (U.page !== p) return; box.innerHTML = `${out}${L.length ? L.map(d => `<div class="r${d.mine ? ' me' : ''}"><em>${+d.rank}</em>${MAKER.badge(d.cl, 34)}<span>${d.cl.name}<small>${safe(d.username)} · ${+d.from_year}-${String((+d.from_year + X.YEARS) % 100).padStart(2, '0')}</small><small>${ttl(+d.titles)} · ${num(+d.wins)} wins</small></span><b>${num(+d.score)}</b></div>`).join('') : '<p class="ld">Nobody has finished a decade yet.</p>'}`; U.fill(); }
  on('[data-in]', () => AC.open(), box); }
/* the two ways in: under the tables of the League room, and on the front page of your own decade */
function screen(p) {
  if (p.classList.contains('lge') && !p.querySelector('.sg [data-l2=sched][aria-pressed=true]')) { const d = document.createElement('div'); d.innerHTML = U.place('data-dcs', `<span class="tro">${K.ic('league', 1.7)}</span>`, 'Decade Scores', 'The leaderboard, and your best'); d.firstChild.onclick = () => { FXS.fx('tap'); page(); }; p.querySelector('.scroll').append(d.firstChild); }
  const m = p.classList.contains('dec') && p.querySelector('.mast'); if (m) { const b = document.createElement('button'); b.className = 'k dcb'; b.innerHTML = `${K.ic('league', 1.2)}Leaderboard`; b.onclick = () => { FXS.fx('tap'); gone = (U.S.here || {}).k !== 'decade'; page('dec'); }; m.append(b); } }
window.DECADES = { heard, who: () => { got = null; if (AC.uid()) send(); }, page, screen, best, list };
})();
