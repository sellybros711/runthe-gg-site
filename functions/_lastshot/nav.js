/* THE PHONE'S BACK BUTTON (2026-12-10). The page is one document with no
 * addresses of its own, so Back used to leave the game from any screen. This
 * gives the browser one history entry per step into the game: the clipboard,
 * a run and its card, the Ladder, a level, the Daily, a sheet. Back then does
 * what the page's own way back does, one step, and only leaves from home.
 *
 * It knows nothing about the game. It reads how deep the page is from the DOM
 * (which screen is up, where the top bar's arrow goes, a run or a card on the
 * stage, a sheet on top) and keeps the browser's history that deep:
 *
 *   deeper than history    push the difference
 *   shallower (the player  go back the difference, quietly
 *     used the page's own
 *     buttons)
 *   the player pressed     call back() once (client.js: close the sheet, or
 *     Back                   leave the run for the clipboard, or the top
 *                            bar's arrow), then settle as above
 *
 * An entry is stamped { ls: depth }. A stamp can be lost (the page clears a
 * #beat= or #daily hash with replaceState), so it is written again on every
 * settle, and a Back that lands on an entry with no stamp counts as one step.
 * Forward is not a thing the page can do: it settles straight back.
 *
 * THE HASH. A link in (#beat=, #daily) is on the entry the page loaded on,
 * and the page clears it from whichever entry is current when the player
 * leaves that screen. So a quiet walk back can land on an entry that still
 * carries it: the hashchange that follows is swallowed (the page would open
 * the link again), and the address is put back to what the page had.
 *
 * Also here, because it is the same idea: a tap beside a sheet (Plays, Test
 * it, How it works) closes it, by the Escape the page already listens for. */
const $ = id => document.getElementById(id);
const LINK = /^#(beat=|daily$)/;
const WATCH = ['vHome', 'vGame', 'vBooks', 'vLadder', 'vBeat', 'sheet', 'playsSheet', 'testSheet', 'howSheet', 'back'];

/* 0 at home. One for any other screen, two when the arrow leads somewhere
   that is not home (a level under the Ladder, a play under its playbook, a
   challenge's clipboard). One more for a run or a card, one more for a sheet. */
export function depthOf(doc = document) {
  const q = s => doc.querySelector(s), on = (s, c) => { const e = q(s); return !!e && e.classList.contains(c); };
  const home = q('#vHome');
  let d = 0;
  if (home && home.hidden) {
    const to = (q('#back') && q('#back').dataset.to) || 'home';
    d = to === 'ladder' || to === 'book' || to === 'beat' ? 2 : 1;
    const game = q('#vGame');
    if (game && !game.hidden && (on('.app', 'running') || on('#sheet', 'on'))) d++;
  }
  if (q('.fsheet.on')) d++;
  return d;
}

export function initNav(back) {
  let H;
  try { H = window.history; if (!H || !H.pushState) return null; } catch (e) { return null; }
  const stampOf = s => (s && Number.isInteger(s.ls) && s.ls >= 0 ? s.ls : null);
  const urlNow = () => location.pathname + location.search + location.hash;
  /* cur: how deep the browser's history is. pending: a quiet go() is in the
     air (nothing is pushed till it lands), and want is the address the page
     had when it left. landed: the address the last walk through history
     arrived on, so the hashchange that walk caused can be told from a link. */
  let seen = urlNow();
  let cur = stampOf(H.state) || 0, pending = false, queued = false, want = null, landed = null, timer = null;
  function settle() {
    queued = false;
    if (pending) return;
    const d = depthOf();
    try {
      if (stampOf(H.state) !== cur) H.replaceState({ ls: cur }, '');
      if (d > cur) { while (cur < d) H.pushState({ ls: ++cur }, ''); }
      else if (d < cur) {
        pending = true; want = urlNow();
        const n = d - cur; cur = d; H.go(n);
        /* a go() that never lands (nothing there) must not hold the pushes for good */
        clearTimeout(timer); timer = setTimeout(() => { if (pending) { pending = false; want = null; later(); } }, 5000);
      }
    } catch (e) { pending = false; }
    if (!pending) seen = urlNow();
  }
  const later = () => { if (!queued) { queued = true; Promise.resolve().then(settle); } };
  /* registered before the page's own hashchange listener (client.js calls
     initNav first), so this can keep a walk through history from it */
  window.addEventListener('hashchange', e => { if (landed && e.newURL === landed.url && Date.now() < landed.till) e.stopImmediatePropagation(); });
  window.addEventListener('popstate', e => {
    const to = stampOf(e.state);
    /* A NEW LINK, not a step through history: a #beat= or #daily typed or
       tapped while the page is open is a new entry with no stamp, on an
       address this page was not just on. It is one step deeper; the page's
       own hashchange listener opens it, so its hashchange is not swallowed. */
    if (to == null && !pending && LINK.test(location.hash) && urlNow() !== seen) {
      cur++; seen = urlNow();
      try { H.replaceState({ ls: cur }, ''); } catch (err) {}
      later(); return;
    }
    landed = { url: location.href, till: Date.now() + 1000 };
    /* where this already is: the quiet walk landing (however late), or nothing to do */
    if (to === cur || (pending && to == null)) {
      if (pending) {
        pending = false; clearTimeout(timer);
        try { if (want != null && urlNow() !== want) H.replaceState({ ls: cur }, '', want); } catch (err) {}
        want = null;
      }
      later(); return;
    }
    const target = to == null ? Math.max(0, cur - 1) : to;
    if (target < cur) { cur = target; try { back(); } catch (err) {} }
    else cur = target;   // Forward: nothing to open, settle walks it back
    later();
  });
  try {
    const mo = new MutationObserver(later);
    for (const id of WATCH) { const el = $(id); if (el) mo.observe(el, { attributes: true, attributeFilter: ['hidden', 'class', 'data-to'] }); }
    const app = document.querySelector('.app');
    if (app) mo.observe(app, { attributes: true, attributeFilter: ['class'] });
  } catch (e) {}
  /* a tap beside a sheet closes it */
  document.addEventListener('click', e => {
    const t = e.target;
    if (t && t.classList && t.classList.contains('fsheet') && t.classList.contains('on')) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  });
  later();
  return { get depth() { return cur; }, settle };
}
