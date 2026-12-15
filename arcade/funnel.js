/* Run The Arcade - next-game funnel for end modals (shared).
 *
 * Every game's end modal ships a generic "More games" link back to the hub.
 * This module upgrades it into a specific pull: "Next: Common Ground →" pointing
 * at the first game you haven't played today, plus a small "N of 9 played"
 * progress line. Finishing one puzzle should hand you the next one - that
 * hand-off is the whole session-extending trick of a games suite.
 *
 * Integration: just include the script. It finds the modal's `a[href="/arcade/"]`
 * on DOM ready and re-renders every time the end modal (#scrim) opens, so the
 * count is live even after replays. No per-game markup needed. If anything it
 * expects is missing it silently leaves the generic link alone.
 */
(function () {
  'use strict';
  var GAMES = [
    ['table', 'Number Game'],
    ['match', 'Common Ground'],
    ['career', 'Career Path'],
    ['oddone', 'Odd One Out'],
    ['rankit', 'Rank It'],
    ['almamater', 'Alma Mater'],
    ['guess', 'Guess the Player'],
    ['crossword', 'Daily Crossword'],
    ['sportegories', 'Sportegories'],
    ['rollcall', 'Roll Call'],
    ['chain', 'Chain'],
    ['highlow', 'High Low']
  ];

  function currentGame() {
    var m = location.pathname.match(/\/arcade\/([a-z]+)\//);
    return m ? m[1] : null;
  }
  function playedToday(key) {
    try { return !!(window.RTGTokens && RTGTokens.playsOf && RTGTokens.playsOf(key) > 0); }
    catch (e) { return false; }
  }

  var styled = false;
  function injectCSS() {
    if (styled) return; styled = true;
    var s = document.createElement('style');
    s.textContent = '.funprog{display:flex;align-items:center;justify-content:center;gap:8px;font-size:10.5px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:var(--mut,#8aa0b8);margin:10px 0 -4px;}' +
      '.funprog .funring{display:inline-flex;}' +
      /* The link is an <a> wearing each game's button class, and two games
         style .btn as inline, which split the two-line NEXT label into a
         broken box. Flex column, whatever the game says. */
      '[data-fun-link]{display:flex;flex-direction:column;align-items:center;justify-content:center;text-decoration:none;box-sizing:border-box;line-height:1.1;}' +
      '[data-fun-link] small{display:block;font-size:9.5px;font-weight:900;letter-spacing:.12em;text-transform:uppercase;opacity:.75;line-height:1;margin-bottom:3px;}' +
      '.funrow{display:flex;gap:18px;justify-content:center;align-items:center;flex-wrap:wrap;margin:10px 0 0;}' +
      '.funhome,.funlb{display:inline-block;margin:0;background:none;border:0;font:800 12px var(--f,system-ui);color:var(--mut,#8aa0b8);cursor:pointer;text-decoration:underline;text-underline-offset:3px;}' +
      /* Rank, not restyle. Each game keeps its own button skin; these only say
         which one is the answer. The doubled class beats the games' own
         `.abtn.gold` / `.btn.primary` without reaching for !important. */
      '.abtn.funsecond,.btn.funsecond{font-weight:800;}' +
      /* the members-only archive link stops competing with the primary. Beats
         archivecta's own rule whichever stylesheet lands last. */
      '.sheet .rtgArchCta.funquiet,.modal .rtgArchCta.funquiet{background:none;border:0;' +
      'padding:6px 8px;margin:0;font-weight:800;font-size:12px;text-decoration:underline;text-underline-offset:3px;}' +
      '.funhome:hover,.funlb:hover{color:var(--ink,#F4F7FB);}' +
      // Guest notice: says what actually happened to the score, and offers the
      // one action that changes it. Quiet, not a second paywall.
      '.funguest{display:flex;align-items:center;justify-content:center;gap:9px;flex-wrap:wrap;' +
      'margin:12px 0 0;padding:10px 12px;border:1px solid var(--line2,rgba(255,255,255,.15));' +
      'border-radius:11px;background:var(--card2,rgba(255,255,255,.04));}' +
      '.funguest span{font-size:11.5px;font-weight:700;color:var(--mut,#8aa0b8);line-height:1.35;}' +
      '.funguest button{background:none;border:0;padding:0;cursor:pointer;' +
      'font:900 11.5px var(--f,system-ui);color:var(--brandT,var(--coralT,#FF8A3D));' +
      'text-decoration:underline;text-underline-offset:3px;white-space:nowrap;}' +
      '.funguest button[hidden]{display:none;}';
    (document.head || document.documentElement).appendChild(s);
  }

  function apply() {
    // First apply() rewrites the link's href to the next game, so later
    // applies can't find it by href again (and must never grab our own
    // home link, which also points at /arcade/). Mark it once, find it by
    // the marker forever after.
    var link = document.querySelector('[data-fun-link]') ||
               document.querySelector('.sheet a[href="/arcade/"]:not(.funhome), .modal a[href="/arcade/"]:not(.funhome), a.abtn[href="/arcade/"]:not(.funhome)');
    if (!link) return;
    link.setAttribute('data-fun-link', '1');
    var cur = currentGame();
    /* WHAT IS NEXT, AND HOW FAR ALONG THE DAY IS, come from day.js: the same
       answer the hub's ring shows, so the number a player watches here is
       the number they see when they get back. This module used to work it
       out itself from the token rules and a per-game save check, which was
       the third copy of that logic on the site and the one most likely to
       drift. The game you are IN counts as played: its save may land a beat
       after the modal opens. */
    var pool, played = 0, total = 0, next = null, allDone = false;
    try {
      var ds = RTGDay.state();
      pool = ds.avail.map(function (k) { return [k, RTGDay.nameOf(k)]; });
      var doneMap = {}; ds.games.forEach(function (x) { doneMap[x.key] = x.done; });
      if (cur && ds.avail.indexOf(cur) >= 0 && !doneMap[cur]) { doneMap[cur] = true; }
      pool.forEach(function (g) { if (doneMap[g[0]]) played++; });
      total = pool.length;
      var nk = RTGDay.next(cur);
      if (nk && doneMap[nk]) nk = null;
      next = nk ? [nk, RTGDay.nameOf(nk)] : null;
      allDone = total > 0 && played >= total;
    } catch (e) {
      pool = GAMES.filter(function (g) {
        try { return !(window.RTGTokens && RTGTokens.cardOnly && RTGTokens.cardOnly(g[0])); }
        catch (x) { return true; }
      });
      if (!pool.length) pool = GAMES;
      pool.forEach(function (g) {
        var done = g[0] === cur || playedToday(g[0]);
        if (done) played++; else if (!next) next = g;
      });
      total = pool.length; allDone = played >= total;
    }
    injectCSS();
    /* Where to hang our own elements. Most games wrap the modal buttons in a
       row div, so we sit outside that wrapper. Sportegories puts its buttons
       straight on the sheet, and inserting "outside the wrapper" there means
       outside the modal entirely: the row rendered off-screen. Anchor on the
       wrapper only when there is one. */
    var sheetEl = link.closest ? link.closest('.sheet, .modal') : null;
    var anchor = (link.parentNode && link.parentNode !== sheetEl) ? link.parentNode : link;
    var prog = document.getElementById('funProg');
    if (!prog) {
      prog = document.createElement('div');
      prog.className = 'funprog'; prog.id = 'funProg';
      if (anchor.parentNode) anchor.parentNode.insertBefore(prog, anchor);
    }
    // The specific next-game link replaced the generic hub link, so restore a
    // way home: a quiet text link under the button row (skipped on a clean
    // sweep, where the main link already points at the hub).
    // A "Back to the arcade" + "Leaderboard" row sits under the button row.
    // Leaderboard closes the result modal and scrolls to today's board (which
    // is revealed once the game is finished).
    var rowEl = document.getElementById('funRow');
    if (!rowEl) {
      rowEl = document.createElement('div'); rowEl.className = 'funrow'; rowEl.id = 'funRow';
      if (anchor.parentNode) anchor.parentNode.insertBefore(rowEl, anchor.nextSibling);
      var h = document.createElement('a');
      h.className = 'funhome'; h.id = 'funHome'; h.setAttribute('href', '/arcade/'); h.textContent = 'Back to the arcade';
      var lb = document.createElement('button');
      lb.type = 'button'; lb.className = 'funlb'; lb.id = 'funLb'; lb.textContent = 'Leaderboard';
      lb.addEventListener('click', showBoard);
      rowEl.appendChild(h); rowEl.appendChild(lb);
    }
    guestNotice(rowEl);
    var home = document.getElementById('funHome');
    /* The ring, small, with the count beside it. The same ring the hub draws,
       so finishing a game shows the day filling right here rather than
       telling you a fraction and leaving you to picture it. */
    prog.innerHTML = '<span class="funring"></span><span class="funprogT"></span>';
    try { RTGDay.ring(prog.querySelector('.funring'), { n: played, total: total, size: 22, stroke: 3, label: '' }); } catch (e) {}
    var pt = prog.querySelector('.funprogT');
    if (next) {
      if (pt) pt.textContent = played + ' of ' + total + ' today';
      link.setAttribute('href', '/arcade/' + next[0] + '/');
      link.innerHTML = '<small>Next</small><span>' + next[1] + ' <span aria-hidden="true">→</span></span>';
      if (home) home.style.display = '';
      if (resultOpen()) warmNext(next[0]);
    } else {
      if (pt) pt.textContent = allDone ? ('All ' + total + ' played') : (played + ' of ' + total + ' today');
      /* The last game's button opens the Day Card rather than the hub: the
         hash lands the page on it. */
      link.setAttribute('href', '/arcade/#day');
      link.innerHTML = '<span>See your day <span aria-hidden="true">→</span></span>';
      if (home) home.style.display = 'none';   // the main button is the way home
    }
    rank(sheetEl || link.closest('.sheet, .modal'), link, !!next || allDone);
    /* Score, then the ring, then NEXT: the strip reads as one sentence when
       the ring sits directly above the button it is arguing for. rank() has
       just decided which row leads, so this goes in front of that row. */
    try {
      var lead = rowOf(link, sheetEl || link.closest('.sheet, .modal'));
      if (lead && lead.parentNode && prog.parentNode && prog !== lead) lead.parentNode.insertBefore(prog, lead);
    } catch (e) {}
  }

  /* ---- one hierarchy, instead of four modules each appending a button ------
   * Four things injected into this modal independently: the game's own Play
   * again and Share, our progress line and next-game link, archivecta's gold
   * "Play a past day", challenge.js's milestone. Nobody ranked them, so the
   * end of a game offered seven equal destinations and no answer to "what now".
   *
   * The answer depends on the game. A daily puzzle is finished - today's board
   * is done and the next game is the only forward move. A streak game is never
   * finished; going again IS the loop, and sending someone away from a run they
   * are enjoying is the wrong call. So the primary button is the next game on a
   * daily and Play again on a streak, and the other one drops to secondary. */
  /* Play again stays primary on High Low only. It is endless and going again
     IS the loop. Career Path, Alma Mater, Number Game and Odd One Out used to
     sit in this list as "streak games", and for a free player Play again on
     them is the card offer, so the primary button after a good run was a
     paywall. On a daily the only forward move is the next game. */
  var STREAK = { highlow: 1 };
  function rank(sheet, link, haveNext) {
    if (!sheet) return;
    var again = sheet.querySelector('#mAgain, #resAgain');
    var share = sheet.querySelector('#mShare, #resShare');

    // resultart.js hides the loose Share once its card has drawn (the card
    // carries one, and the two are the same action). It cannot be done here:
    // this runs the moment the modal opens, before the canvas exists.
    var primary = (STREAK[currentGame()] || !haveNext) ? again : link;
    var second  = primary === again ? link : again;
    [[primary, 'funprimary'], [second, 'funsecond']].forEach(function (pair) {
      if (!pair[0]) return;
      pair[0].classList.remove('funprimary', 'funsecond');
      pair[0].classList.add(pair[1]);
    });
    /* Move the game's OWN loud-button class onto whichever button is primary,
       rather than inventing a colour here. Each game already says which of its
       buttons shouts - `gold`, `primary`, `go` - and each has its own accent
       behind it. Transplanting the modifier keeps every game's skin and still
       lets the ranking decide who wears it. Recorded on the sheet the first
       time, so running this again cannot lose track of the original owner. */
    if (again && !sheet.getAttribute('data-fun-mod')) {
      sheet.setAttribute('data-fun-mod',
        ['gold', 'primary', 'go'].filter(function (m) { return again.classList.contains(m); }).join(' '));
    }
    (sheet.getAttribute('data-fun-mod') || '').split(' ').filter(Boolean).forEach(function (m) {
      if (primary) primary.classList.add(m);
      if (second) second.classList.remove(m);
    });
    // Put the primary's row first. Rows, not buttons: every game wraps its
    // buttons, and moving a button out of its wrapper breaks that game's grid.
    var pr = rowOf(primary, sheet), sr = rowOf(second, sheet);
    if (pr && sr && pr !== sr && pr.parentNode === sr.parentNode &&
        Array.prototype.indexOf.call(pr.parentNode.children, pr) >
        Array.prototype.indexOf.call(sr.parentNode.children, sr)) {
      sr.parentNode.insertBefore(pr, sr);
    }
    // The archive CTA is a members-only nicety, not a headline. It reads as one
    // while it is a full-width gold button directly under the primary.
    // archivecta.js injects on the same modal-open event, so which of us runs
    // first is not ours to decide. Catch it on the way past, or a beat later.
    var arch = sheet.querySelector('.rtgArchCta');
    if (arch) arch.classList.add('funquiet');
    else setTimeout(function () {
      var a = sheet.querySelector('.rtgArchCta');
      if (a) a.classList.add('funquiet');
    }, 400);
  }
  function rowOf(el, sheet) {
    if (!el) return null;
    var r = el.parentNode;
    return (r && r !== sheet) ? r : el;
  }
  /* A guest and a cardholder used to get byte-identical result screens: same
     streak, same "best ever", same Leaderboard button. But board.js submits
     nothing without a session (grid_submit_run refuses anonymous callers), so
     a guest was being shown a board they are not on and a streak that lives
     only in this browser, with nothing saying so.
     One line, stating both facts, plus the action that fixes them. Signed-in
     players never see it, their score really is posted. */
  function isGuest() {
    try { return !!(window.RTGTokens && RTGTokens.signedIn) && !RTGTokens.signedIn(); }
    catch (e) { return false; }
  }
  /* Listened for from load, because the post can land before the note exists. */
  var guestPostedOnce = false;
  try { document.addEventListener('rtg:guestposted', function () { guestPostedOnce = true; }); } catch (e) {}
  function guestNotice(rowEl) {
    var have = document.getElementById('funGuest');
    if (!isGuest()) { if (have) have.remove(); return; }
    if (have || !rowEl || !rowEl.parentNode) return;
    var box = document.createElement('div');
    box.className = 'funguest'; box.id = 'funGuest';
    /* SAVING THE STREAK is the reason to make an account, so that is what this
       says, with the streak's own number where the game has one. With the
       guest board on (flags.js guestboard) the score IS on today's board, under
       a generated name, and the line says so once board.js has posted it. */
    /* The board line waits for the post. With the flag on but the post
       refused (anonymous sign-ins off in Supabase, or 132 not run), the run
       stays on the device, and the note must not say it is on the board. */
    var msg = document.createElement('span');
    function say() {
      var n = 0;
      try { n = +((window.RTGResultSpec && RTGResultSpec.streak) || 0); } catch (e) {}
      var head = n >= 2 ? ('Your ' + n + '-day streak is on this device only.') : 'Your streak is on this device only.';
      var posted = guestPostedOnce;
      var B = window.RTG_BOARD, on = !!(B && B.guestBoard && B.guestBoard()), nm = posted && B && B.boardName ? B.boardName() : null;
      var board = posted ? (nm ? ' You\u2019re on today\u2019s board as ' + nm + '.' : ' Your score is on today\u2019s board.')
                : on ? '' : ' This score is not on the leaderboard.';
      msg.textContent = head + board + ' Make a free account to keep it.';
    }
    say();
    document.addEventListener('rtg:guestposted', function () { if (box.isConnected) say(); });
    var btn = document.createElement('button');
    btn.type = 'button'; btn.textContent = 'Save my streak';
    btn.addEventListener('click', function () {
      try { if (window.gtag) gtag('event', 'arcade_save_streak_tap', { arcade_game: (window.RTGResultSpec && RTGResultSpec.key) || '' }); } catch (e) {}
      try { if (window.RTGAuthUI && RTGAuthUI.open) { RTGAuthUI.open('signup', { src:'result_save_streak' }); return; } } catch (e) {}
      location.href = '/arcade/';
    });
    box.appendChild(msg); box.appendChild(btn);
    rowEl.parentNode.insertBefore(box, rowEl.nextSibling);
    /* Once today's free play is spent, card.js relabels the game's own Play
       again button to this same sentence, so the screen offered one action
       twice, a few lines apart. The note keeps its explanation and drops its
       button when that happens. Watched rather than checked once, because
       the relabel waits on the wallet and can land seconds after this note. */
    var sheet = box.closest('#scrim, #resultModal, .sheet, .modal') || document.body;
    function dedupe() {
      if (!box.isConnected) { if (mo) mo.disconnect(); return; }
      var bs = sheet.querySelectorAll('button');
      for (var i = 0; i < bs.length; i++) {
        if (bs[i] !== btn && !box.contains(bs[i]) && bs[i].offsetParent !== null &&
            /^(Create a free account|Save my streak)$/.test((bs[i].textContent || '').trim())) { btn.hidden = true; return; }
      }
      btn.hidden = false;
    }
    var mo = window.MutationObserver ? new MutationObserver(dedupe) : null;
    if (mo) mo.observe(sheet, { subtree: true, childList: true, characterData: true });
    setTimeout(dedupe, 60);
  }

  /* ---- warm the next game while the result screen is being read -----------
   *
   * The NEXT button is the primary action on this screen, and the page behind
   * it is the heaviest thing the arcade serves: about 24 KB of HTML naming
   * thirty-odd scripts, the largest of which is 130 KB of player corpus. On a
   * phone that is a second or two of blank page after a tap that felt like it
   * should be instant, at the exact moment a player has decided to keep going.
   *
   * So it is fetched now, while they are looking at their score. By the time
   * they tap, the page and its data are in the browser cache and the tap
   * renders.
   *
   * NOTHING IS LISTED. Which files the next game needs is a question only the
   * next game's HTML can answer, and a hardcoded map here would be a fifth
   * copy of the arcade's dependency graph and the one nobody would remember to
   * update. The HTML is fetched, its script and stylesheet URLs are read out
   * of it, and the ones this page has not already loaded are warmed. Versioned
   * URLs mean a warmed file is the same file the next page will ask for.
   *
   * WHEN IT DOES NOT RUN, because a prefetch nobody uses is somebody's data:
   *   - Save Data on, or a 2g connection: never.
   *   - No next game: there is nothing to warm.
   *   - Already warmed this game: once per result screen, not once per repaint.
   * It also waits for the browser to be idle, so it can never compete with the
   * result screen it is sitting behind, and every request is rel=prefetch,
   * which browsers schedule at the lowest priority and are free to drop.
   */
  /* Only while a result is on screen. apply() also runs once as the page loads, to fill the hidden
     result screen, and warming then made every game page download the next game while it was
     still loading itself (on Sportegories it held its own data back by about 4 s on a slow phone). */
  function resultOpen() {
    var sc = document.getElementById('scrim'), rm = document.getElementById('resultModal');
    return !!((sc && !sc.classList.contains('hidden') && !sc.hasAttribute('hidden')) || (rm && !rm.hasAttribute('hidden')));
  }
  var warmed = {};
  function warmNext(key) {
    if (!key || warmed[key]) return;
    warmed[key] = 1;
    try {
      var c = navigator.connection;
      if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) return;
    } catch (e) {}
    var idle = window.requestIdleCallback || function (fn) { return setTimeout(fn, 1200); };
    idle(function () {
      var page = '/arcade/' + key + '/';
      hint(page);
      try {
        fetch(page, { credentials: 'same-origin' }).then(function (r) {
          return r.ok ? r.text() : null;
        }).then(function (html) {
          if (!html) return;
          /* Everything this page already has is in the browser's cache under
             the same versioned URL, so warming it again would be a wasted
             request rather than a wrong one. Skipped anyway: on a game page
             most of the thirty are shared, and the handful that differ are
             the ones worth the bandwidth. */
          var have = {};
          var own = document.querySelectorAll('script[src], link[rel="stylesheet"][href]');
          for (var i = 0; i < own.length; i++) {
            have[abs(own[i].getAttribute('src') || own[i].getAttribute('href'))] = 1;
          }
          /* A tag marked type="text/rtg-pool" is one the next page loads only when it has to (the
             Crossword's player pool, skipped on a day with a prebuilt puzzle, arcade/daily/), so
             it is not warmed: that was about 270 KB a phone never used. */
          var re = /<(?:script|link)\b[^>]*?(?:src|href)="(\/[^"]+\.(?:js|css)\?v=[^"]+)"[^>]*>/g, m;
          while ((m = re.exec(html))) {
            if (/text\/rtg-pool/.test(m[0])) continue;
            var u = abs(m[1]);
            if (!have[u]) { have[u] = 1; hint(u); }
          }
        }).catch(function () {});
      } catch (e) {}
    });
  }
  function abs(u) { try { return new URL(u, location.href).href; } catch (e) { return u; } }
  function hint(url) {
    try {
      var l = document.createElement('link');
      l.rel = 'prefetch';
      l.href = url;
      document.head.appendChild(l);
    } catch (e) {}
  }

  // close the result overlay and reveal today's leaderboard rail
  function showBoard() {
    try {
      // An inline result card (Sportegories) is not an overlay: leave it where it is.
      var s = document.getElementById('scrim'); if (s && !s.classList.contains('inline')) s.classList.add('hidden');
      var r = document.getElementById('resultModal'); if (r) r.setAttribute('hidden', '');
      document.body.style.overflow = '';
      var lb = document.querySelector('.lb, .mlb');
      if (lb) lb.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (e) {}
  }

  function watch() {
    apply();
    var scrim = document.getElementById('scrim');
    if (scrim && window.MutationObserver) {
      new MutationObserver(function () {
        if (!scrim.classList.contains('hidden')) apply();
      }).observe(scrim, { attributes: true, attributeFilter: ['class'] });
    }
    // Common Ground's result is #resultModal, opened by removing hidden
    var rm = document.getElementById('resultModal');
    if (rm && window.MutationObserver) {
      new MutationObserver(function () {
        if (!rm.hasAttribute('hidden')) apply();
      }).observe(rm, { attributes: true, attributeFilter: ['hidden'] });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
  else watch();
})();
