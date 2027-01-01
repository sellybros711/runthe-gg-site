/* RING CHASERS: EVERY SCREEN. The layouts are in wide.css. Here is what css cannot do: the way back out of a page, by the phone's own Back.
   Nothing here knows what a page is about. It closes, it goes back, and it never decides anything for the player */
(() => {
const U = UI, app = document.getElementById('app'), $ = s => document.querySelector(s);

/* ---------- BACK. A phone's Back key and its swipe do what the arrow on the page does: the sheet closes, the page goes back, the room goes home.
   Where there is nowhere to go back to it says so, and only a second Back leaves. What was played is saved as it happens (keep.js), so leaving loses nothing.
   One entry of ours lies on top of the browser's pile. Back takes it off, and the next tap lays it there again ---------- */
const lay = () => { if (!history.state || history.state.rc !== 1) try { history.pushState({ rc: 1 }, ''); } catch (e) { /* a page inside a page that may not: Back stays the browser's */ } };
/* what Back does now. false: nowhere to go */
function back() {
  const vx = $('.vx:not(.vx-off)'), page = U.page, on = app.dataset.nav === 'on', key = page && page.querySelector('[data-back]');
  if ($('#sheet.on')) U.dismiss(); else if (vx) { if (!vx.matches('.vx-asks')) vx.click(); }
  else if (key && !key.disabled) key.click();
  else if (on && !$('#tabs [data-tab=club][aria-current]')) U.goTab('club'); else return false;
  return true;
}
let out = 0;
addEventListener('popstate', () => { if (history.state && history.state.rc === 1) return; if (back()) { out = 0; return lay(); } if (!out) U.toast('Go back once more to leave.'); out = 1; });
addEventListener('pointerdown', () => { out = 0; lay(); }, true); lay();

window.WIDE = { back };
})();
