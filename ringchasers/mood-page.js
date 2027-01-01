/* RING CHASERS: WHAT YOU SEE OF TEMPERAMENTS AND MOODS. The rules are in mood.js, and every word about a reason comes from there (MOOD.why). The look is mood.css.
     MOODS.mark(m)     the small face on a name plate and on the bench. None for Content, so a face always means something
     MOODS.rows(m)     three short rows on his page: his temperament, what he wants, how he feels and why. Over his skills when something is up, under them when he is Content
     MOODS.strip(S)    the key on the club page when one of your best asks for a trade, and your word to him while it is open
     MOODS.calls(row)  men elsewhere who want out, for the trade calls
   Nothing opens by itself. The faces are drawn in code until there is art for them */
(function () {
const U = UI, K = PARTS, O = MOOD, { X, name, city, kit, on } = U, M = window.MOODS = {}, WHO = { '-2': 'un', '-1': 're', 0: 'co', 1: 'ha' };
/* eyes, and a mouth that differs without its color too: up, level, down, and down with a brow */
const LIP = { 1: 'M4 7h1v1h-1zM8 7h1v1h-1zM5 8h3v1h-3z', 0: 'M4 8h5v1h-5z', '-1': 'M4 9h2v-1h3v1h-2v1h-3z', '-2': 'M5 8h3v1h-3zM4 9h1v1h-1zM8 9h1v1h-1zM3 3h2v1h-2zM8 3h2v1h-2z' };
const face = (v, px) => `<svg viewBox="0 0 13 13" width="${px || 13}" height="${px || 13}" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M3 0h7v1h2v2h1v7h-1v2h-2v1h-7v-1h-2v-2h-1v-7h1v-2h2z"/><path fill="#1b1122" d="M4 4h1v2h-1zM8 4h1v2h-1z${LIP[v]}"/></svg>`;
M.mark = m => { const v = O.v(m); return v && !O.guest(m) ? `<span class="mdf md-${WHO[v]}" role="img" aria-label="${O.MOODS[v]}">${face(v)}</span>` : ''; };
const mentor = m => { const S = U.S, t = m.mb && X.man(S, m.mb), k = m.mt && X.man(S, m.mt); return t ? `Mentor: ${name(t)}` : k ? `Mentor to ${name(k)}` : ''; };
M.mentor = m => m.mb ? mentor(m) : '';
M.rows = m => { if (O.guest(m)) return ''; const v = O.v(m), t = mentor(m); return `<section class="mdc"><div><span>Temperament</span><b>${O.TYPES[O.type(m.i)].n}</b></div><div><span>Wants</span><b>${O.want(m)}</b></div><div><span>Mood</span><b class="md-${WHO[v]}">${face(v, 17)}${O.MOODS[v]}</b></div>${v ? `<p>${O.why(m)}</p>` : ''}<small>${t ? `${t}. ` : ''}Temperaments are made up by the game.</small></section>`; };

/* ---------- HE ASKS FOR A TRADE ---------- */
const word = a => a.st === 'start' ? 'You will start him' : 'You will bring help', left = (S, a) => a.to - ((S.n - 1) * X.GAMES.length + S.hist.length);
M.strip = S => { const q = O.answers(S), a = (S.mood || {}).ask; if (q) return `<button class="k mdk" data-mood><span class="md-un">${face(-2, 24)}</span><span><b>${name(q.m)} wants a trade</b><small>Your answer?</small></span></button>`; const m = a && /^(start|help)$/.test(a.st) && X.man(S, a.i); return m ? `<div class="mdw"><span><small>Your word to ${name(m)}</small><b>${word(a)}</b></span><small>${a.st === 'start' ? `${a.c} of ${O.WORD} stretches` : `${left(S, a)} ${left(S, a) === 1 ? 'stretch' : 'stretches'} left`}</small></div>` : ''; };
const ANS = { trade: 'Look for a trade', start: 'Promise he starts', help: 'Promise him help', wait: 'Tell him to wait' };
M.ask = () => { const S = U.S, q = O.answers(S); if (!q) return; const m = q.m, L = [q.trade && 'trade', q.word, 'wait'].filter(Boolean), sub = { trade: 'See what clubs offer. You choose.', start: `The next ${q.n} stretches he can play.`, help: `A new OVR ${q.o} man in ${q.n} stretches.`, wait: 'You promise nothing.' };
  DECIDE.open({ at: [0], view: ([k]) => { const w = L[k], p = w === q.word; return { ask: `${name(m)} wants a trade`, who: { m, kit: kit(m), c: S.club.c, pose: 'sad', line: O.why(m) }, picks: [{ label: 'Your answer', rows: L.map(a => ({ t: ANS[a], s: sub[a] })) }], rows: p ? [{ l: 'Keep it', t: 'He is Happy', k: 'up' }, { l: 'Break it', t: 'He leaves when his deal ends', k: 'dn' }] : [{ l: w === 'trade' ? 'Until then' : 'The risk', t: w === 'trade' ? 'He stays Unhappy' : O.may(m) ? 'He may not sign again' : 'He asks for more money', k: 'dn' }], fin: 'You cannot undo this.', yes: ANS[w] }; },
    fn: ([k]) => { const w = L[k]; if (!O.answer(S, w)) return; FXS.fx('stamp'); U.shut(); U.goTab('club', 'none'); if (w === 'trade') U.block(m, () => U.goTab('club', 'none')); else U.toast(w === 'wait' ? `${name(m)} waits.` : `You gave ${name(m)} your word.`); } }); };
M.wire = () => on('[data-mood]', M.ask);
/* ---------- MEN ELSEWHERE WHO WANT OUT: what their club asks is what it always asks ---------- */
M.out = S => O.outs(S).map(m => TRADE.theirs(S, m.t).find(q => q.i === m.i)).filter(Boolean);
M.calls = row => { const L = M.out(U.S); return L.length ? `<p class="ld">They want a new team. Their clubs still ask full price.</p>${L.map(m => row(`data-out="${m.i}"`, m, U.away(m, m.t), U.RIVAL[m.t], `${U.posOf(m)} · ${city(m.t)}`, '', `<span class="mdl md-un">${face(-2, 15)}Unhappy</span>`)).join('')}` : ''; };
M.onCalls = () => on('[data-out]', d => { const m = X.DATA.men.find(q => q.i === d.out); if (m) TRADES.build({ t: m.t, give: [], picks: [], get: [TRADE.theirs(U.S, m.t).find(q => q.i === m.i)], back: [] }); });
/* ---------- HIS DEAL ENDS: what his mood does to it ---------- */
/* calm: what he would ask with no mood at all. At the most or the least a man may be paid his mood moves nothing, and then it is not said */
M.deal = a => a.no ? 'He will not sign here again.' : a.ask.every((v, i) => v === a.calm[i]) ? '' : O.v(a.m) > 0 ? 'Happy here. He asks for less.' : O.v(a.m) < 0 ? `${O.word(a.m)}. He asks for more.` : '';
})();
