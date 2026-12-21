/* gameover.js: the end of a game reads like the end of an arcade game. (window.RTGGameOver)
 *
 * The owner's call (2026-12-10), after the arcade floor: the result screens become a GAME OVER
 * card with your score. Each of the twelve games keeps its own result sheet, its own numbers and
 * its own buttons. This only dresses the sheet when it opens:
 *
 *   - a banner on top: GAME OVER, or STAGE CLEAR when the game was won (a solved grid, a
 *     cleared board, a closed chain), and NEW HI-SCORE under it when the game says this run is a
 *     personal best (RTGResultSpec.isBest, the same flag result.js reads);
 *   - the sheet as a cabinet screen: dark, scanlines, a border and glow in the game's neon colour
 *     (the same colours as its cabinet on the floor);
 *   - the headline number in the pixel font, lit yellow;
 *   - Play again as the floor's yellow start button, the rest outlined in the game's colour;
 *   - with sound on, the falling GAME OVER run or the STAGE CLEAR fanfare (sfx.js).
 *
 * Nothing about what is shown, counted or saved changes, and no text is rewritten. The banner is
 * the only new text. A sheet the games use for something else (the Crossword's out-of-plays
 * notice) is left alone. Self-mounting, like resultart.js and funnel.js, with the same resolver.
 */
(function () {
  'use strict';

  function gameKey() { var m = (location.pathname || '').match(/\/arcade\/([a-z]+)\//); return m ? m[1] : null; }
  var GAME = gameKey();
  if (!GAME) return;

  /* The floor's neon, game by game (arcade/index.html, THE ARCADE FLOOR). */
  var NEON = {
    crossword: '#3DF5FF', sportegories: '#FF3CAC', almamater: '#7CFF6B', career: '#FF9A3D',
    match: '#4D9CFF', rollcall: '#2BFFD0', chain: '#D4FF3D', rankit: '#FF5FA8',
    guess: '#FF5A4D', table: '#FFD23D', oddone: '#B77BFF', highlow: '#FF7A3D'
  };
  if (!NEON[GAME]) return;

  function $(id) { return document.getElementById(id); }
  function txt(id) { var e = $(id); return e ? (e.textContent || '').trim() : ''; }

  /* What this sheet is showing: 'clear' (won), 'over' (the run or the clock ran out, or the
     puzzle was not solved), or null (not a result at all: leave it alone). */
  var OUTCOME = {
    crossword: function () { return /solved/i.test(txt('mTitle')) ? 'clear' : null; },
    match: function () { return /cleared/i.test(txt('resGrade')) ? 'clear' : 'over'; },
    guess: function () { var t = $('mTitle'); return t && t.classList.contains('win') ? 'clear' : 'over'; },
    rankit: function () { return /not solved/i.test(txt('mTitle')) ? 'over' : 'clear'; },
    chain: function () { return /no time/i.test(txt('mTitle')) ? 'over' : 'clear'; }
  };
  function outcome() { var f = OUTCOME[GAME]; return f ? f() : 'over'; }

  function host() { return $('scrim') || $('resultModal'); }
  function sheet() {
    return document.querySelector('#scrim .sheet') || document.querySelector('#scrim .modal') ||
           document.querySelector('#resultModal .sheet') || document.querySelector('#resultModal .modal');
  }
  function open(h) { return !!h && !h.hidden && !h.classList.contains('hidden'); }

  /* Nine games play their own win fanfare on a big result. Note when, so the banner's cue
     never plays on top of it. */
  var lastWin = 0;
  try {
    var SW = window.RTGSound;
    if (SW && SW.win && !SW.win._go) { var w0 = SW.win; SW.win = function () { lastWin = Date.now(); return w0.apply(this, arguments); }; SW.win._go = 1; }
  } catch (e) {}

  var styled = false;
  function css() {
    if (styled) return; styled = true;
    if (!document.querySelector('link[href*="Press+Start+2P"]')) {
      var l = document.createElement('link'); l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap';
      document.head.appendChild(l);
    }
    var P = 'html body .rtg-go';
    var s = document.createElement('style'); s.id = 'rtggo-style';
    s.textContent = [
      /* the sheet is a cabinet screen in both themes, so its own colours are set here */
      P + '{--ink:#FFFFFF;--mut:#B8A8E8;--dim:#9A8FC4;--card:#1A1033;--card2:#150C2B;--card3:#22163F;',
      '  --line:rgba(184,168,232,.14);--line2:rgba(184,168,232,.3);color:#fff;',
      '  background-color:#0D0720;background-image:repeating-linear-gradient(to bottom,rgba(255,255,255,.035) 0 1px,transparent 1px 3px);',
      '  border:2px solid var(--go);box-shadow:0 0 26px color-mix(in srgb,var(--go) 60%,transparent),inset 0 0 18px color-mix(in srgb,var(--go) 18%,transparent);}',
      P + ' .rtg-go-b{text-align:center;margin:2px 0 12px;font-family:"Press Start 2P",ui-monospace,monospace;text-transform:uppercase;}',
      P + ' .rtg-go-b b{display:block;font-weight:400;font-size:24px;line-height:1.25;letter-spacing:.02em;color:var(--go);',
      '  text-shadow:0 0 10px var(--go),0 0 26px color-mix(in srgb,var(--go) 70%,transparent);animation:rtgGoIn .5s steps(5) both;}',
      P + ' .rtg-go-b span{display:block;margin-top:10px;font-size:11px;line-height:1.5;color:#FFE14D;',
      '  text-shadow:0 0 8px rgba(255,225,77,.85);animation:rtgGoBlink 1s steps(1) infinite;}',
      P + ' .rtg-go-b span:empty{display:none;}',
      '@keyframes rtgGoIn{from{opacity:0;transform:scale(1.6);}to{opacity:1;transform:none;}}',
      '@keyframes rtgGoBlink{50%{opacity:0;}}',
      /* the headline number */
      P + ' .runbig,' + P + ' .bigscore,' + P + ' .a-rhero .v{font-family:"Press Start 2P",ui-monospace,monospace !important;',
      '  font-weight:400 !important;font-style:normal !important;letter-spacing:0 !important;color:#FFE14D !important;',
      '  -webkit-text-fill-color:#FFE14D;background:none !important;text-shadow:0 0 12px rgba(255,225,77,.75) !important;',
      '  font-size:clamp(34px,11vw,48px) !important;line-height:1.15 !important;}',
      P + ' h2,' + P + ' .a-rhero .k,' + P + ' .sub-h,' + P + ' .rgrade .g{font-family:"Press Start 2P",ui-monospace,monospace;',
      '  font-weight:400;font-style:normal;letter-spacing:0;font-size:11px;line-height:1.6;color:var(--go);}',
      P + ' .sub-h,' + P + ' .rgrade .g{color:#fff;}',
      P + ' .countdown{font-family:"Press Start 2P",ui-monospace,monospace;font-size:9px;line-height:1.8;color:#3DF5FF;letter-spacing:0;}',
      /* the buttons: Play again is the floor's start button */
      P + ' #mAgain{background:#FFE14D !important;color:#1A1033 !important;border:0 !important;border-radius:8px !important;',
      '  font-family:"Press Start 2P",ui-monospace,monospace;font-weight:400;font-size:11px;letter-spacing:0;text-transform:uppercase;',
      '  box-shadow:0 4px 0 #A88A00 !important;text-shadow:none !important;}',
      P + ' .abtn:not(#mAgain),' + P + ' .btn:not(#mAgain){background:transparent !important;color:#fff !important;',
      '  border:2px solid color-mix(in srgb,var(--go) 70%,transparent) !important;border-radius:8px !important;box-shadow:none !important;text-shadow:none !important;}',
      P + ' .x{color:#fff;}',
      P + ' .rtg-go-said{display:none !important;}',
      '@media (prefers-reduced-motion:reduce){' + P + ' .rtg-go-b b,' + P + ' .rtg-go-b span{animation:none;}}'
    ].join('\n');
    document.head.appendChild(s);
  }

  function isBest() {
    var sp = window.RTGResultSpec;
    return !!(sp && sp.isBest && (!sp.key || String(sp.key).indexOf(GAME) === 0));
  }

  function paint() {
    var sh = sheet(); if (!sh) return;
    var o = outcome();
    var b = sh.querySelector('.rtg-go-b');
    if (!o) { sh.classList.remove('rtg-go'); if (b) b.remove(); return; }
    css();
    sh.classList.add('rtg-go');
    sh.style.setProperty('--go', NEON[GAME]);
    if (!b) {
      b = document.createElement('div'); b.className = 'rtg-go-b';
      b.appendChild(document.createElement('b')); b.appendChild(document.createElement('span'));
      var x = sh.querySelector(':scope > .x');
      sh.insertBefore(b, x ? x.nextSibling : sh.firstChild);
    }
    b.firstChild.textContent = o === 'clear' ? 'Stage clear' : 'Game over';
    /* The game or result.js usually says it too ("New personal best"). The banner is the arcade's
       way of saying it, so the game's own line steps aside while the banner carries it. */
    var hi = isBest();
    b.lastChild.textContent = hi ? 'New hi-score!' : '';
    [].forEach.call(sh.querySelectorAll('.milestone, .sub-h'), function (m) {
      if (/personal best/i.test(m.textContent || '')) m.classList.toggle('rtg-go-said', hi);
    });
    /* the cabinet's sound for it (sfx.js: off unless the player turned sound on; a no-op until
       that version of sfx.js, with over and clear, is on the page) */
    try {
      var S = window.RTGSound;
      if (S && S.isOn && S.isOn() && Date.now() - lastWin > 2000) {   // the game's own fanfare already played
        if (o === 'clear' && S.clear) S.clear(); else if (o !== 'clear' && S.over) S.over();
      }
    } catch (e) {}
    /* replay the entrance each time the sheet opens */
    b.firstChild.style.animation = 'none'; void b.firstChild.offsetWidth; b.firstChild.style.animation = '';
  }

  var was = false;
  function check() {
    var h = host(), on = open(h);
    if (on && !was) setTimeout(paint, 0);   // after the game has written its numbers
    was = on;
  }
  function mount() {
    var h = host(); if (!h || !window.MutationObserver) return;
    new MutationObserver(check).observe(h, { attributes: true, attributeFilter: ['class', 'hidden'] });
    check();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();

  window.RTGGameOver = { paint: paint, outcome: outcome };
})();
