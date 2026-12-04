/* todaycard.js: the Today's puzzle card, for another game's result screen.
 *
 * The owner's call (2026-12-03, from the arcade player-drop read): the draft games send the
 * arcade almost nobody, so each ends its result screen with one small card that opens one of the
 * arcade's free games. Spec: vault games/arcade/features/2026-11-19-arcade-todays-puzzle-card.md.
 *
 * A host page places a slot where the card belongs and loads this file:
 *
 *   <div data-arcade-today data-game="career" data-from="football-result"></div>
 *   <script src="/arcade/todaycard.js?v=1" defer></script>
 *
 * data-game:  career | almamater (a free game, so a guest can play it).
 * data-from:  <game>-<surface>, lowercase letters, digits and hyphens, at most 40. The arcade reads
 *             it on arrival (tokens.js) and sets arcade_from on every GA event of the visit.
 *
 * The card is part of the screen: no modal, no timer, nothing opens by itself. It is one plain
 * link in the same tab, 44px or more to tap, drawn from the host's own colour tokens (--ink,
 * --dim, --line-2, --fd) so it looks like the game it sits in. No number in its copy, so nothing
 * in it can go stale. A slot with an unknown game or a bad from stays empty.
 */
(function () {
  'use strict';
  var GAMES = {
    career:    { path: 'career',    name: 'Career Path', line: 'Name the player from his teams. Free, no account.' },
    almamater: { path: 'almamater', name: 'Alma Mater',  line: 'Where did they go to college? Free, no account.' }
  };
  var FROM = /^[a-z0-9-]{1,40}$/;

  function css() {
    if (document.getElementById('rtg-today-css')) return;
    var s = document.createElement('style');
    s.id = 'rtg-today-css';
    s.textContent = [
      '.rtg-today{display:block;margin:18px 0 4px;padding:14px 15px 14px;border-radius:14px;text-decoration:none;',
      '  border:1px solid var(--line-2,rgba(255,255,255,.18));background:rgba(255,255,255,.03);color:var(--ink,#eef2f9)}',
      '.rtg-today:hover{border-color:rgba(255,255,255,.28);background:rgba(255,255,255,.05)}',
      '.rtg-today:focus-visible{outline:2px solid var(--ink,#eef2f9);outline-offset:2px}',
      '.rtg-today-eb{display:block;font-size:11.5px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--dim,#94a3b8)}',
      '.rtg-today-name{display:block;margin-top:5px;font-family:var(--fd,inherit);font-size:21px;line-height:1.1;letter-spacing:.01em}',
      '.rtg-today-line{display:block;margin-top:5px;font-size:14px;line-height:1.4;color:var(--dim,#94a3b8)}',
      '.rtg-today-go{display:block;margin-top:12px;min-height:44px;line-height:44px;text-align:center;border-radius:11px;',
      '  border:1.5px solid var(--line-2,rgba(255,255,255,.18));font-weight:800;font-size:15px;color:var(--ink,#eef2f9)}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(s);
  }

  function paint(slot) {
    if (slot.getAttribute('data-painted')) return;
    var g = GAMES[slot.getAttribute('data-game')], from = slot.getAttribute('data-from') || '';
    if (!g || !FROM.test(from)) return;
    css();
    var a = document.createElement('a');
    a.className = 'rtg-today';
    a.href = '/arcade/' + g.path + '/?from=' + from;
    a.innerHTML = '<span class="rtg-today-eb">Today’s puzzle</span>' +
      '<span class="rtg-today-name"></span><span class="rtg-today-line"></span>' +
      '<span class="rtg-today-go" aria-hidden="true">Play</span>';
    a.querySelector('.rtg-today-name').textContent = g.name;
    a.querySelector('.rtg-today-line').textContent = g.line;
    a.setAttribute('aria-label', 'Today’s puzzle: ' + g.name + '. ' + g.line + ' Play');
    slot.appendChild(a);
    slot.setAttribute('data-painted', '1');
  }

  function all() {
    var n = document.querySelectorAll('[data-arcade-today]');
    for (var i = 0; i < n.length; i++) paint(n[i]);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', all);
  else all();
  window.RTGTodayCard = { paint: all, games: GAMES };
})();
