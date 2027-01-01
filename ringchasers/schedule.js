/* RING CHASERS: THE SCHEDULE. Every game of your season in order: who, where, and how it went. The League tab shows it, the record in the top bar opens it, and "Play the games" plays the stretch out on it (FLOW.ticker).
   Who comes when is the engine's, drawn once on the first day (SIM.schedule). A result is only ever read from the book (S.hist) or from as many of the open stretch's games as you have seen (S.day.seen), so nothing is given away.
   Four pictures on the whole page, one for each big night. The rest is text, so 82 rows scroll like one */
(function () {
'use strict';
const { X, $, $$, show, loop, wait, on, pic, fill, goTab, flow, city, RIVAL, open, toast } = UI, U = UI, K = PARTS, FL = window.FLOW, wins = l => l.filter(g => g.w).length, WL = (w, l) => `${w} ${w === 1 ? 'win' : 'wins'}, ${l} ${l === 1 ? 'loss' : 'losses'}`;
/* the season as rows: [{ big, opp, w, l, list: [{ t, home, big, s, w, ot } ...] }]. No s: not played, or not seen yet. closed: the stretch is in the book */
function season(S) {
  return X.schedule(S).l.map((q, k) => {
    const h = S.hist[k], d = !h && k === S.stretch && S.day && S.day.N, seen = d ? d.list.slice(0, S.day.seen || 0) : [], at = i => h ? h.g && { s: h.g[i], ot: h.g[i][2] } : seen[i];
    const list = (q.opp || []).map((t, i) => { const g = at(i); return { t, home: i % 2 === 0, ...(g ? { s: g.s, w: g.s[0] > g.s[1], ot: g.ot } : {}) }; }); list.push({ t: q.big, home: true, big: k + 1, ...(h ? { s: h.big, w: h.won, ot: h.ot } : {}) });
    return { k, closed: !!h, lost: q.opp ? 0 : X.GAMES[k] - 1, w: h ? h.W : wins(seen), l: h ? h.L : seen.length - wins(seen), list };
  });
}
const score = g => `<i>${g.w ? 'W' : 'L'}</i><b>${g.ot ? '<small>OT</small>' : ''}${g.s[0]}-${g.s[1]}</b>`, said = g => g.s ? `${g.w ? 'Won' : 'Lost'} ${g.s[0]} to ${g.s[1]}${g.ot ? ' in overtime' : ''}` : 'Not played yet';
/* two clubs in one city are told apart by their letters */
const where = t => { const D = X.DATA.clubs; return city(t) + (Object.keys(D).some(q => q !== t && D[q].city === D[t].city) ? ` <s>${t}</s>` : ''); };
const row = (g, id) => `<button class="gm${g.big ? ' bg' : ''}${g.s ? ` on ${g.w ? 'w' : 'l'}` : ''}" id="g${id}" data-g="${id}" aria-label="${g.home ? 'At home against' : 'Away at'} ${city(g.t)}. ${said(g)}"><u style="--c:${RIVAL[g.t]};--t:${KITS.of(g.t, U.S.year).home.t}"></u><em>${g.home ? 'vs' : 'at'}</em><span>${where(g.t)}${g.big ? `<small>${K.ic('star', .9)}Big night ${g.big}</small>` : ''}</span><strong>${g.s ? score(g) : ''}</strong></button>`;
const mark = t => `<div class="gmk">${t}</div>`, AFTER = { 1: () => mark('All-Star Break'), 2: () => mark('Trades close'), 3: S => mark(`Season ends. Top ${X.cut(S)} make the playoffs.`) };
/* all of it. A game's name on the page is its stretch and its place in it: g2_7 */
const page = S => season(S).map(q => `<section class="gst"><h3 id="h${q.k}">${X.WHEN[q.k]}<b>${q.w + q.l ? `${q.w}-${q.l}` : ''}</b></h3>${q.lost ? `<p class="gno">${q.lost} games: ${WL(q.w - q.list[0].w, q.lost - q.w + (q.list[0].w ? 1 : 0))}.</p>` : ''}${q.list.map((g, i) => row(g, `${q.k}_${q.list.length === 1 ? X.GAMES[q.k] - 1 : i}`)).join('')}</section>${AFTER[q.k] ? AFTER[q.k](S) : ''}`).join('');
/* the next game, and the page opened there: a few that were played stay in sight above it */
const next = S => { for (const q of season(S)) { const i = q.list.findIndex(g => !g.s); if (i >= 0) return `${q.k}_${i}`; } return null; };
const topOf = (e, q, share) => { const a = e.getBoundingClientRect(), b = q.getBoundingClientRect(); return Math.max(0, Math.min(q.scrollHeight - q.clientHeight, q.scrollTop + a.top - b.top - (q.clientHeight - a.height) * share)); };
function there() { const q = $('.scroll'), id = next(U.S), e = id && $('#g' + id); if (e) { e.classList.add('nx'); $('strong', e).innerHTML = '<span class="tag">Next</span>'; q.scrollTop = topOf(e, q, .36); } else q.scrollTop = q.scrollHeight; }
/* a tap: the club that comes, or what is kept of a big night that was played */
const wire = () => on('[data-g]', d => { const [k, i] = d.g.split('_').map(Number), c = X.schedule(U.S).l[k], big = i === X.GAMES[k] - 1; big && U.S.hist[k] ? night(k) : U.scout(big ? c.big : c.opp[i]); });
function night(k) {
  const S = U.S, h = S.hist[k], t = h.big0, c = city(t); open(`<div class="scroll"><h2>${h.won ? `You beat ${c}` : `${c} beat you`} ${Math.max(...h.big)}-${Math.min(...h.big)}</h2><p>Big night ${k + 1}${h.ot ? ', in overtime' : ''}. Top scorer for ${h.won ? S.club.name : c}: ${h.hero}.</p><div class="card gqs">${X.WRITERS.map((w, i) => `<div class="yr"><b>${w.n}<small>${h.scores[i]} of 10</small></b><span>${h.quotes[i]}</span></div>`).join('')}</div><button class="k quiet wide" data-club>Scout ${c}</button></div>`, q => on('[data-club]', () => U.scout(t), q));
}
/* the record in the top bar, and the League tab */
window.SCHEDULE = { season, next, page, there, wire };

/* ---------- THE GAMES OF A STRETCH, played out on it. All of it is worked out before the first one is shown (S.day.N), and seen says how far you are ---------- */
FL.ticker = async () => {
  const pace = PACE.rate('games'), S = U.S, P = U.P, d = S.day && S.day.P === P ? S.day : (S.day = { P }); if (!d.N) { U.keep(); d.N = X.nights(S, P); d.tab = X.tableAt(S, d.N.list.length + 1); d.seen = 0; } const N = U.N = d.N, n = N.list.length, k = S.stretch, from = d.seen; U.spot({ k: 'road' }); U.at('club'); flow('lock'); U.sp = 1;
  const p = show('rd sked', `<div class="plate" id="pl"></div><div class="scroll">${page(S)}</div><div class="foot">${K.go('Skip ahead')}</div>`, 'push'), q = $('.scroll'), el = i => $(`#g${k}_${i}`); wire(); let fast = false, over = false, w = wins(N.list.slice(0, from)), l = from - w;
  /* the page goes along with the games. A thumb on it stops that for a moment */
  let y = 0, to = 0, held = 0; const look = i => { to = topOf(el(i), q, .55); if (MOTION.calm) { y = to; if (!held) q.scrollTop = y; } }; look(Math.max(0, from - 1)); q.scrollTop = y = to; for (const e of ['pointerdown', 'touchmove', 'wheel']) q.addEventListener(e, () => { held = 2.5; }, { passive: true });
  loop(p, dt => { if (held > 0) { held = Math.max(0, held - dt); y = q.scrollTop; return; } if (Math.abs(to - y) < .3) return; y += (to - y) * Math.min(1, dt * 7); q.scrollTop = y; }, true);
  const plate = (g, i) => { const m = g.kind === 'star' ? X.man(S, g.who) : g.say && g.kind !== 'bad' ? X.five(S)[i % 5] : null, sad = g.kind === 'bad'; $('#pl').innerHTML = `${g.kind === 'sys' ? K.way(g.sys, 48) : g.say ? pic(PPL.card(U.wear(m || X.five(S)[0], g.home ? U.tonight(g.t).home : U.tonight(g.t, 1).away), sad ? 'sad' : ['pump', 'cheerA', 'cheerB'][i % 3], 4, 1), 40) : ''}<span>${g.say || `${g.home ? 'At home against' : 'Away at'} ${city(g.t)}, OVR&nbsp;${X.overall(S, g.t).o}`}<small>${WL(w, l)}</small></span><span class="s">${g.s[0]}-${g.s[1]}</span>`; fill(); };
  const rec = () => { const e = document.getElementById('rec'), r = U.rec(S); if (e) { e.textContent = `${r.W}-${r.L}`; e.setAttribute('aria-label', `Won ${r.W}, lost ${r.L}. Schedule`); } };
  const put = (g, i) => { const e = el(i); g.w ? w++ : l++; e.classList.add('on', g.w ? 'w' : 'l'); if (!fast) e.classList.add('gnew'); $('strong', e).innerHTML = score(g); e.setAttribute('aria-label', `${g.home ? 'At home against' : 'Away at'} ${city(g.t)}. ${said(g)}`); $(`#h${k} b`).textContent = `${w}-${l}`; };
  const done = () => { if (U.page !== p) return; S.phase = 'big'; d.seen = n; rec(); U.keep(); const e = el(n), c = document.createElement('div'); c.className = 'wh'; c.innerHTML = BOARD.nameCard(N.at); e.before(c); e.classList.add('nx'); $('strong', e).innerHTML = '<span class="tag">Next</span>'; $('#pl').innerHTML = `${pic(PPL.portrait(U.coach(), w >= l ? 1 : 2), 52)}<span>${WL(w, l)}.<small>${N.at.won ? `Your identity made the difference in ${N.at.won} ${N.at.won === 1 ? 'win' : 'wins'}.` : w >= l ? 'We can play in this league.' : 'We can do better.'}</small></span>`; fill(); held = 0; to = topOf(e, q, .97); if (MOTION.calm) q.scrollTop = y = to; K.regoing($('[data-go]'), 'Back home', `The big night is next: ${city(S.now.big)}`); PACE.hold(p, 'games'); };
  PACE.skip($('[data-go]'), 'games'); on('[data-go]', () => { if (over) return goTab('club'); fast = true; U.sp = 1; }); if (from) plate(N.list[from - 1], from - 1); else $('#pl').innerHTML = `<span>${n} games<small>Then ${city(S.now.big)}</small></span>`; if (from < n) await wait(420 * pace);
  for (let i = from; i < n; i++) { if (U.page !== p) return; const g = N.list[i]; put(g, i); d.seen = i + 1; if (!fast) { rec(); U.keep(); plate(g, i); look(i); FXS.fx(g.say ? g.w ? 'cheer' : 'groan' : 'stamp'); await wait((g.say ? 1250 : 270) * pace); } }
  over = true; done();
};
})();
