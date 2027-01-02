/* RING CHASERS: THE PACE OF WHAT POPS UP. A moment lands before it can be left: the owner's call, he wants them savored.
   PACE.hold(page or sheet, kind): the keys that leave it are not there until it has landed (KINDS, in ms). Then they come up, and for a BEAT they do not react, so a tap that was already on its way does nothing.
   The first time a save sees a kind of moment it lands in full, after that quicker (QUICK), and never under LEAST. What was seen is in S.mom, and it is saved at once.
   Only the keys wait. Every word and number of the page is up from the start, or lands while you look at it. Practice is not in here: it is watched or skipped */
(function () {
/* 1: every moment lands in full, every time. Nothing else has to change */
const ALWAYS_FULL = 0;
const LEAST = 1000, BEAT = 450, QUICK = .6, KINDS = {
  report: [2600, 1200], role: [2200, 1100], hurt: [1800, 1000], horn: [1600, 1000], missed: [1300, 1000], round: [2200, 1200], title: [2600, 1600], seven: [1600, 1000], worth: [1800, 1200], decade: [3000, 2000], trade: [1600, 1000], staff: [3900, 2200],
  /* what comes out one at a time. The first number is not used while it runs: the first time there is no Skip at all */ games: [1300, 1000], papers: [1300, 1000], 'break': [1300, 1000], summer: [1300, 1000], glance: [1300, 1000], lottery: [1300, 1000], number: [1600, 1000],
  show: [4300, 1000], draft: [5000, 1000], pick: [3600, 2000], drafted: [1600, 1000], arena: [2300, 1700], answer: [1000, 1000], voice: [4600, 1100]
};
const U = UI, mom = () => U.S && U.S.mom || {}, full = k => !!ALWAYS_FULL || !mom()[k];
/* WHEN A KIND COUNTS AS SEEN: when it has landed and he leaves it, and at no other time. Never when it comes up, and never by itself while he looks at it: a phone that dies in the middle of his first one shows him his first one again, in full */
const saw = k => { const S = U.S; if (!S || mom()[k]) return; (S.mom = S.mom || {})[k] = 1; /* with the save of the step he takes, which is done by then */ setTimeout(() => { if (U.S === S) U.keep(); }, 0); };
let up = []; const leave = q => { if (!up.includes(q)) return; up = up.filter(x => x !== q); if (U.S === q.S) saw(q.kind); };
/* a page goes (everything on it with it), or a sheet: ui.js says so */
const gone = e => { for (const q of up) if (!e || e.contains(q.e)) leave(q); };
/* how long it lands, in ms on this screen. top: for a moment whose length is its own (how long somebody talks). With less motion there is less to wait for */
const ms = (k, top) => { const [a, b] = KINDS[k], n = full(k) ? Math.min(a, top || a) : Math.min(b, top || b); return Math.max(LEAST, MOTION.calm ? Math.min(n, full(k) ? 1300 : LEAST) : n) / U.base; };
/* one key: not there, then there, then it works. on: who has it now, so a wait that was replaced does nothing */
const shut = (b, run) => { b._pace = {}; b.disabled = true; b.dataset.pace = 0; delete b.dataset.run; if (run) b.dataset.run = 1; return b._pace; };
const show = (b, id) => { if (b._pace !== id || !b.isConnected) return; b.dataset.pace = 1; setTimeout(() => { if (b._pace !== id) return; b._pace = null; b.disabled = false; delete b.dataset.pace; delete b.dataset.run; }, BEAT / U.base); };
/* o.key: which keys wait (all of the foot, if it does not say). o.top: see ms. data-run on a key: something is still coming out, and this is not the key at the end of it */
function hold(e, kind, o = {}) {
  const l = [...e.querySelectorAll(o.key || '.foot .k')].filter(b => !b.disabled || b._pace).map(b => [b, shut(b, o.run)]); if (!l.length) return; const t = ms(kind, o.top), S = U.S;
  /* something lies over it (who we are, when it changes): it starts when that has gone */
  const go = () => { if (!l[0][0].isConnected) return; if (e.querySelector('.idx')) return setTimeout(go, 60); setTimeout(() => { const on = l.filter(([b, id]) => b.isConnected && b._pace === id); if (!on.length) return; const q = { e, kind, S }; /* a sheet that was shut, or a run that is not this one any more, has nothing to be left */ if (U.S === S && (e.id !== 'sheet' || e.classList.contains('on'))) up.push(q); for (const [b, id] of on) { show(b, id); b.addEventListener('click', () => leave(q), { capture: true, once: true }); } }, t); }; go();
}
/* a key that took the place of another under the same thumb: a beat, and it works */
const beat = b => { const id = shut(b); show(b, id); };
/* THE KEY THAT CUTS A REVEAL SHORT. The first time there is none. After that it comes when a second has gone by, and what is left still lands (hold, when it is over) */
function skip(b, kind) { const id = shut(b, 1); if (!full(kind)) setTimeout(() => show(b, id), LEAST / U.base); }
/* a sheet that has not landed is not closed by a tap outside, a pull or Escape (ui.js, dismiss) */
const busy = e => !!e.querySelector('[data-pace]');
window.PACE = { always: !!ALWAYS_FULL, KINDS, LEAST, BEAT, full, saw, ms, hold, beat, skip, busy, gone, shut, show, rate: k => full(k) ? 1 : QUICK };
})();
