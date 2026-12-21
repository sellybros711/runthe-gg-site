/*
 * rtg-promo.js : the CFP Bracket Challenge pop-up, once per IP address across every game.
 *
 * The owner's call (2026-12-09): a pop-up on College Football, Perfect Season, Run The Pitch,
 * the Arcade and Shut The Door that sends people to /cfb/bracket/, shown "only 1 time per IP
 * address across all platforms".
 *
 * HOW "ONCE" IS KEPT. The server decides (`supabase/198_promo_once.sql`, promo_claim): it
 * answers true the first time an IP asks about this promo and false after, and false once the
 * brackets lock. This browser also remembers it asked, so a second page load never even asks.
 * Anything that goes wrong (no network, storage blocked, a refusal) shows nothing: the safe
 * failure for a pop-up is no pop-up.
 *
 * NEVER IN PLAY. It waits for the page to load, then a beat more, and only draws if nobody has
 * tapped, clicked or pressed a key yet. Somebody already playing is never interrupted.
 *
 * Loaded with `defer` and `data-game="<game>"`, after rtg-privacy.js, on each game's home page.
 * When the promo is over the script does nothing at all; take the tags out at leisure.
 */
(function () {
  'use strict';
  var KEY = 'cfb-bracket-2026';
  var LOCK = Date.parse('2026-12-19T00:00:00Z');        // the server holds the same time (198)
  var HREF = '/cfb/bracket/';
  var SB = 'https://jcrrxqfpdelrmvjuihnm.supabase.co';
  /* Public by design, the same anon key every game page already carries. */
  var ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpjcnJ4cWZwZGVscm12anVpaG5tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA3OTY5NjIsImV4cCI6MjA5NjM3Mjk2Mn0.wyjoZpa2yRW-l38-KMGqBvEgTlW9v1KheNye7csWAlM';
  var ASKED = 'rtg_promo_' + KEY;

  var me = document.currentScript;
  var GAME = ((me && me.getAttribute('data-game')) || '').replace(/[^a-z_]/g, '').slice(0, 16) || 'site';
  /* NOT IN AN AUTOMATED BROWSER. Every game's own tests run in one with the network shut, and a
     refused request there is a console error that fails them; a test run should never spend a
     real IP's one showing either. test_bracket_promo.mjs turns it on with __RTG_PROMO_TEST. */
  if (navigator.webdriver && !window.__RTG_PROMO_TEST) return;
  var now = (window.__RTG_PROMO_NOW || Date.now)();
  if (!(now < LOCK)) return;
  if (location.pathname.indexOf(HREF) === 0) return;
  try {
    if (localStorage.getItem(ASKED)) return;
    if (localStorage.getItem('cfb_bracket_2026')) return;   // already entered, in this browser
  } catch (e) { /* storage blocked: the server still keeps it to once */ }

  var touched = false;
  var mark = function () { touched = true; };
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (t) {
    window.addEventListener(t, mark, { capture: true, passive: true });
  });
  var stop = function () {
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (t) {
      window.removeEventListener(t, mark, { capture: true });
    });
  };

  function ga(ev) {
    try { if (typeof gtag === 'function') gtag('event', ev, { promo: 'cfb_bracket', from: GAME }); } catch (e) {}
  }

  function lockWhen() {
    try {
      var d = new Date(LOCK), tz = 'America/New_York';
      var day = d.toLocaleDateString('en-US', { weekday: 'short', timeZone: tz });
      var t = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: tz })
        .replace(':00', '').replace(' ', '').toLowerCase();
      return day + ' ' + t + ' ET';
    } catch (e) { return 'kickoff'; }
  }

  function draw() {
    var css = ''
      /* A reset first: these go on five different games, and a host page's own rules (a flex
         on every div, a global button style) must not reach in. */
      + '#rtg-promo,#rtg-promo *{box-sizing:border-box;float:none;text-shadow:none;letter-spacing:normal;'
      + 'text-transform:none;min-width:0;max-height:none;writing-mode:horizontal-tb}'
      + '#rtg-promo div,#rtg-promo h2,#rtg-promo p,#rtg-promo a{display:block;flex:none;width:auto;height:auto;margin:0}'
      + '#rtg-promo{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;'
      + 'padding:16px;background:rgba(3,6,14,.72);font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}'
      + '#rtg-promo .rtgp-c{position:relative;width:100%;flex:0 1 380px;max-width:380px;border-radius:18px;padding:22px 20px 16px;color:#eef2f9;'
      + 'text-align:center;border:1.5px solid rgba(240,201,107,.8);box-shadow:0 0 30px -8px rgba(240,201,107,.55),0 24px 60px -20px #000;'
      + 'background:radial-gradient(260px 120px at 50% 0%,rgba(240,201,107,.2),transparent 75%),linear-gradient(180deg,#182134,#0d1322)}'
      + '#rtg-promo .rtgp-x{position:absolute;top:8px;right:8px;width:36px;height:36px;border:0;background:none;color:#94a3b8;'
      + 'font-size:22px;line-height:1;cursor:pointer;border-radius:8px}'
      + '#rtg-promo .rtgp-e{font-size:11px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:#f0c96b;margin:4px 0 6px}'
      + '#rtg-promo h2{margin:0 0 10px;font-family:Anton,Impact,"Arial Narrow",sans-serif;font-weight:400;font-size:32px;'
      + 'line-height:1.02;text-transform:uppercase;letter-spacing:.01em;color:#fff}'
      + '#rtg-promo p{margin:0 0 8px;font-size:15px;line-height:1.45}'
      + '#rtg-promo div.rtgp-p{display:flex;align-items:center;justify-content:center;gap:8px;margin:12px 0 14px;padding:9px 10px;'
      + 'border-radius:10px;background:rgba(240,201,107,.1);border:1px solid rgba(240,201,107,.35);color:#f0c96b;font-weight:700;font-size:14px}'
      + '#rtg-promo .rtgp-p b{display:inline-block;flex:none;font-size:10.5px;font-weight:900;letter-spacing:.08em;padding:3px 7px;border-radius:6px;color:#2a1c00;'
      + 'background:linear-gradient(180deg,#ffe08a,#e0a423)}'
      + '#rtg-promo .rtgp-g{display:block;padding:14px 16px;border-radius:12px;text-decoration:none;color:#fff;font-weight:800;'
      + 'font-size:16px;letter-spacing:.04em;text-transform:uppercase;background:linear-gradient(135deg,#f05252,#b91c1c);'
      + 'box-shadow:inset 0 1px 0 rgba(255,255,255,.25)}'
      + '#rtg-promo .rtgp-l{display:block;width:100%;margin-top:8px;padding:10px;border:0;background:none;color:#94a3b8;'
      + 'font:inherit;font-size:14px;cursor:pointer}';
    var st = document.createElement('style');
    st.textContent = css;
    var box = document.createElement('div');
    box.id = 'rtg-promo';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'rtg-promo-h');
    box.innerHTML = '<div class="rtgp-c">'
      + '<button class="rtgp-x" type="button" aria-label="Close">&times;</button>'
      + '<div class="rtgp-e">College Football Playoff</div>'
      + '<h2 id="rtg-promo-h">Bracket Challenge</h2>'
      + '<p>Pick every Playoff game. Points double each round.</p>'
      + '<div class="rtgp-p"><b>PRO</b>The best bracket wins a year of College Pro.</div>'
      + '<p style="color:#94a3b8;font-size:13.5px">It\'s free. Brackets lock ' + lockWhen() + '.</p>'
      + '<a class="rtgp-g" href="' + HREF + '?from=' + encodeURIComponent(GAME) + '">Fill out my bracket</a>'
      + '<button class="rtgp-l" type="button">Not now</button>'
      + '</div>';
    var close = function () {
      if (box.parentNode) box.parentNode.removeChild(box);
      if (st.parentNode) st.parentNode.removeChild(st);
      document.removeEventListener('keydown', esc, true);
    };
    var esc = function (e) { if (e.key === 'Escape') close(); };
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    box.querySelector('.rtgp-x').addEventListener('click', close);
    box.querySelector('.rtgp-l').addEventListener('click', close);
    box.querySelector('.rtgp-g').addEventListener('click', function () { ga('bracket_promo_clicked'); });
    document.addEventListener('keydown', esc, true);
    document.head.appendChild(st);
    document.body.appendChild(box);
    try { box.querySelector('.rtgp-g').focus({ preventScroll: true }); } catch (e) {}
    ga('bracket_promo_shown');
  }

  function ask() {
    if (touched || document.visibilityState === 'hidden') { stop(); return; }   // ask again on a later visit
    try { localStorage.setItem(ASKED, String(Date.now())); } catch (e) {}
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 5000);
    fetch(SB + '/rest/v1/rpc/promo_claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: ANON, Authorization: 'Bearer ' + ANON },
      body: JSON.stringify({ p_key: KEY }),
      signal: ctl ? ctl.signal : undefined,
    })
      .then(function (r) { return r.ok ? r.json() : false; })
      .then(function (yes) { clearTimeout(timer); stop(); if (yes === true && !touched) draw(); })
      .catch(function () { clearTimeout(timer); stop(); });
  }

  var go = function () { setTimeout(ask, 1200); };
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
})();
