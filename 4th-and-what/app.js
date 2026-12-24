/* 4th and What: the shell every view shares.
 *
 *   FAW_APP.show(view)          one of home, play, studio, learn, books, test, print (also the url hash)
 *   FAW_APP.on(view, fn)        run fn each time that view is shown
 *   FAW_APP.SC                  the situation: down, distance, ballOn (yards to the goal), ballX, roster
 *   FAW_APP.draft               the play in the Studio: { play, name, nameEdited, tag, fav, notes,
 *                               situations, ref: { book, id } | null }, kept in this browser
 *   FAW_APP.store               playbooks on the account (book.js)
 *   FAW_APP.choices()           every play a view can pick: the Studio's, the concepts, the books'
 *   FAW_APP.saveDialog(play, o) save a play into a playbook (signed in) or ask to sign in
 *
 * The page opens on Home (the owner, 2026-10-31: a homepage that points
 * you to your options, to play or to build). The owner's template has five
 * places along the top: Play,
 * Learn, Playbooks, Test vs Defense and Print, plus the Studio where a play
 * is made. Every view reads and writes the same draft, so a play drawn in the
 * Studio is the one Play runs, Test tests and Save saves.
 *
 * Playbooks need a Run The Games account (the owner's call, 2026-10-30). The
 * game, the Studio and the concepts do not.
 *
 * Plain script: window.FAW_APP.
 */
(function () {
  'use strict';
  var C = window.FAW_CONFIG, E = window.FAW_ENGINE, B = window.FAW_BOOK, N = window.FAW_NAMES, R = window.FAW_ROUTES, F = window.FAW_FORMATIONS;
  var $ = function (id) { return document.getElementById(id); };
  var COACH = ['studio', 'learn', 'books', 'test', 'print'];
  var VIEWS = ['home', 'daily', 'trivia', 'play', 'call', 'coach', 'studio', 'replay', 'learn', 'books', 'test', 'print', 'h2h'];
  /* the Studio has two modes: 'game' (Play's draw step: the field, the tools, Snap it) and 'build' */
  var mode = 'build';
  var hooks = {}, current = null;

  /* ---------- little helpers ---------- */
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) {
      if (attrs[k] == null) continue;
      if (k === 'text') e.textContent = attrs[k];
      else if (k === 'on') for (var ev in attrs.on) e.addEventListener(ev, attrs.on[ev]);
      else if (k === 'class') e.className = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function fill(sel, opts, value) {
    sel.innerHTML = '';
    opts.forEach(function (o) {
      if (o.group) { var g = el('optgroup', { label: o.group }); o.items.forEach(function (x) { g.appendChild(el('option', { value: x[0], text: x[1] })); }); sel.appendChild(g); return; }
      sel.appendChild(el('option', { value: o[0], text: o[1] }));
    });
    if (value != null) sel.value = String(value);
    return sel;
  }
  function select(opts, value, on) { var s = el('select', { on: { change: function () { on(s.value); } } }); return fill(s, opts, value); }
  function toast(id, t) { var b = $(id); if (!b) return; b.textContent = t; b.hidden = !t; clearTimeout(b._t); if (t) b._t = setTimeout(function () { b.hidden = true; }, 3600); }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  var CALL_LABEL = { cover0: 'Cover 0 blitz', cover1: 'Cover 1 man', cover1b: 'Cover 1 blitz', cover2: 'Cover 2 zone', cover2b: 'Cover 2 blitz', cover3: 'Cover 3 zone', cover3b: 'Cover 3 blitz' };
  function pct(w, n) { return n ? Math.round(w * 100 / n) + '%' : '-'; }

  /* ---------- the situation ---------- */
  var SC = copy(C.SCENARIO); SC.down = 4;
  /* THE LEVEL AND THE HASH (the owner, 2026-11-01): High School, College or
     the NFL, kept on this device; the ball on the left hash, the right hash
     or in the middle, at the level's own hash marks. */
  var LEVEL_KEY = 'faw_level', SHORT = { hs: 'HS', college: 'College', nfl: 'NFL' };
  try { SC.level = C.LEVELS[localStorage.getItem(LEVEL_KEY)] ? localStorage.getItem(LEVEL_KEY) : 'nfl'; } catch (e) { SC.level = 'nfl'; }
  SC.hash = 'mid'; SC.ballX = C.ballXFor(SC.level, SC.hash);
  function setLevel(l) { SC.level = C.LEVELS[l] ? l : 'nfl'; SC.ballX = C.ballXFor(SC.level, SC.hash); try { localStorage.setItem(LEVEL_KEY, SC.level); } catch (e) {} }
  function setHash(h) { SC.hash = h === 'left' || h === 'right' ? h : 'mid'; SC.ballX = C.ballXFor(SC.level, SC.hash); }
  function levelShort(l) { return SHORT[l] || 'NFL'; }
  function ordinal(n) { return n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : '4th'; }
  function spotText(ballOn) { return ballOn === 50 ? 'Midfield' : ballOn < 50 ? 'Opp ' + ballOn : 'Own ' + (100 - ballOn); }
  function sitText(sc) {
    sc = sc || SC;
    var goal = sc.distance >= sc.ballOn;
    return { down: ordinal(sc.down) + ' & ' + (goal ? 'Goal' : sc.distance), spot: spotText(sc.ballOn) };
  }

  /* ---------- the draft: the play in the Studio ---------- */
  var DRAFT_KEY = 'faw_draft_v2';
  function emptyPlay(f) { return { formation: f || 'gun3x1', moved: {}, routes: [], blocks: [], handoff: null, targets: [] }; }
  var draft = null;
  try { draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); } catch (e) { draft = null; }
  if (!draft || !draft.play) {
    draft = { play: R.apply(emptyPlay('gun3x1'), 'Snag'), name: '', nameEdited: false, tag: 'pass', fav: false, notes: '', situations: [], ref: null };
  }
  function saveDraft() { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch (e) {} }

  /* ---------- playbooks ---------- */
  var store = B.createStore(function () { fire('remote'); });
  function signedIn() { return !!store.who(); }
  function openStore() { return store.open(); }
  function terms() { return N.clean(store.terms() || N.defaults()); }
  function customOf(book, id) { var f = null; (book && book.formations || []).forEach(function (x) { if (x.id === id) f = x; }); return f; }
  function nameFor(play, book) { var f = customOf(book, play.customFormation); return N.suggest(play, terms(), { formationName: f ? f.name : null }).name; }
  function tagOf(play) { return play.handoff && play.handoff.to ? 'run' : 'pass'; }
  if (window.RTG_AUTH && window.RTG_AUTH.onChange) window.RTG_AUTH.onChange(function (s) { if (s && s.resolved) openStore().then(function () { fire('remote'); }); });

  /* Every play a view can pick, as { key, label, group, play, distance, entry, book }. */
  function choices() {
    var out = [{ key: 'draft', label: (draft.name || nameFor(draft.play)) + ' (Studio)', group: 'Your play', play: draft.play }];
    R.CONCEPTS.forEach(function (c) {
      out.push({ key: 'c:' + c.name, label: c.name, group: c.kind === 'run' ? 'Run concepts' : 'Pass concepts', play: R.apply(emptyPlay(c.kind === 'run' ? 'iform' : 'gun3x1'), c.name) });
    });
    if (signedIn() && store.ready()) store.books().forEach(function (b) {
      b.plays.forEach(function (p) { out.push({ key: 'b:' + b.id + ':' + p.id, label: p.name, group: b.name, play: p.play, distance: p.distance, entry: p, book: b }); });
    });
    return out;
  }
  function choiceOptions(list) {
    var groups = [], by = {};
    list.forEach(function (c) { if (!by[c.group]) { by[c.group] = { group: c.group, items: [] }; groups.push(by[c.group]); } by[c.group].items.push([c.key, c.label]); });
    return groups;
  }
  function choice(key) { var l = choices(); for (var i = 0; i < l.length; i++) if (l[i].key === key) return l[i]; return l[0]; }

  /* ---------- the views ---------- */
  function show(v, o) {
    if (VIEWS.indexOf(v) < 0) v = 'home';
    var was = current, wasHash = location.hash;
    if (v === 'studio') mode = o && o.mode === 'game' ? 'game' : 'build';
    document.body.classList.toggle('gamemode', v === 'studio' && mode === 'game');
    current = v;
    VIEWS.forEach(function (x) { var s = $('v' + x.charAt(0).toUpperCase() + x.slice(1)); if (s) s.hidden = x !== v; });
    /* Play's draw step and the breakdown belong to the Play tab */
    var tabOf = (v === 'studio' && mode === 'game') || v === 'replay' || v === 'call' ? 'play' : v;
    /* the coach's tools live behind Coach (the launch plan, Phase 3): the top tab is Coach, the row under it names the tool */
    var coach = COACH.indexOf(tabOf) >= 0 || tabOf === 'coach';
    document.body.classList.toggle('coachmode', coach);
    Array.prototype.forEach.call(document.querySelectorAll('.tabs .tab'), function (t) { if (t.dataset.view === (coach ? 'coach' : tabOf)) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); });
    Array.prototype.forEach.call(document.querySelectorAll('.subtabs .tab'), function (t) { if (t.dataset.view === tabOf) { t.setAttribute('aria-current', 'page'); if (t.scrollIntoView && t.offsetParent) try { t.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {} } else t.removeAttribute('aria-current'); });
    var hash = v === 'studio' && mode === 'game' ? 'draw' : v;
    /* THE BACK BUTTON (QA, 2026-12-10): a new view is a new history entry, so a phone's back goes
       to the screen before it, not off the site. The first view of a visit replaces */
    if (wasHash !== '#' + hash) { if (was) history.pushState(null, '', '#' + hash); else history.replaceState(null, '', '#' + hash); }
    (hooks[v] || []).forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
    if (!(v === 'studio' && mode === 'game')) seen(v);
    window.scrollTo(0, 0);
  }
  /* the launch events (events.js): opening the daily and the coach's tools */
  function seen(v) {
    var E = window.FAW_EVENTS; if (!E) return;
    if (v === 'daily') E.track('daily_open', {});
    else if (v === 'coach' || COACH.indexOf(v) >= 0) E.track('coach_open', { tool: v === 'coach' ? 'hub' : v });
  }
  function on(v, fn) { (hooks[v] = hooks[v] || []).push(fn); }
  function fire(k) { (hooks[k] || []).forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } }); if (k === 'remote' && current) (hooks[current] || []).forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } }); }
  Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (t) { t.addEventListener('click', function () { show(t.dataset.view); }); });
  document.querySelector('.logo').addEventListener('click', function (ev) { ev.preventDefault(); show('home'); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-go]'), function (b) { b.addEventListener('click', function () { show(b.dataset.go); }); });
  function fromHash(h) { return h === 'draw' ? show('studio', { mode: 'game' }) : show(h); }
  window.addEventListener('hashchange', function () { var v = location.hash.slice(1); if (v !== current && !(v === 'draw' && current === 'studio')) { closeOver(); fromHash(v); } });
  /* back (or a typed #view) with the stadium or Stop the Push up: close it first, the way its own
     close button does, so the screen it goes to is not left under it */
  function closeOver() {
    if (!$('watch').hidden) { if (live) live.stop(); live = null; $('watch').hidden = true; $('filmBar').hidden = true; $('rCard').hidden = true; }
    var P = window.FAW_PUSHV, pe = $('push'); if (P && pe && !pe.hidden) P.close();
  }
  /* Escape closes the stadium like its close button, unless a dialog is up (it closes that) */
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape' || $('watch').hidden || document.querySelector('dialog[open]')) return;
    $('bClose3d').click();
  });

  /* ---------- save a play into a playbook ---------- */
  function saveDialog(play, o) {
    o = o || {};
    var dlg = $('saveDlg'), out = $('saveOut'); out.innerHTML = '';
    var sug = nameFor(play), card = el('figure', { class: 'savecard' }), cap = el('figcaption', { text: o.name || sug });
    card.appendChild(window.FAW_TURF.thumb(play, 420, 260, { distance: o.distance || SC.distance })); card.appendChild(cap); out.appendChild(card);
    if (!signedIn()) {
      out.appendChild(el('p', { class: 'help', text: 'Playbooks live on your Run The Games account. Sign in, then save it.' }));
      out.appendChild(el('button', { type: 'button', class: 'btn gold', text: 'Sign in', on: { click: function () { dlg.close(); if (window.RTGAuthUI) window.RTGAuthUI.open(); } } }));
      $('bSaveOk').hidden = true; dlg.showModal(); return;
    }
    $('bSaveOk').hidden = false;
    openStore().then(function () {
      var books = store.books(), bookSel, secSel, nameIn;
      function secs() {
        var b = store.book(bookSel.value);
        fill(secSel, (b ? b.sections : [{ id: '', name: 'Plays' }]).map(function (s) { return [s.id, s.name]; }));
      }
      bookSel = select(books.map(function (b) { return [b.id, b.name]; }).concat([['__new', 'A new playbook']]), books[0] ? books[0].id : '__new', secs);
      secSel = el('select');
      nameIn = el('input', { maxlength: '80', value: o.name || sug });
      nameIn.addEventListener('input', function () { cap.textContent = nameIn.value.trim() || sug; });
      out.appendChild(el('label', { class: 'field' }, [el('span', { text: 'Playbook' }), bookSel]));
      out.appendChild(el('label', { class: 'field' }, [el('span', { text: 'Section' }), secSel]));
      out.appendChild(el('label', { class: 'field' }, [el('span', { text: 'Name (from your terminology)' }), nameIn]));
      secs();
      $('bSaveOk').onclick = function () {
        var b = bookSel.value === '__new' ? store.put(B.newBook('My playbook')) : store.book(bookSel.value);
        var nm = nameIn.value.trim() || sug;
        var e = B.newPlay(b, play, { section: secSel.value || b.sections[0].id, distance: o.distance || SC.distance, name: nm, nameEdited: nm !== sug });
        if (o.tag) e.tag = o.tag; if (o.fav) e.fav = true; if (o.notes) e.notes = o.notes; if (o.situations) e.situations = o.situations.slice();
        b.plays.push(e); store.put(b); dlg.close();
        if (o.done) o.done(b, e);
      };
      dlg.showModal();
    });
  }
  $('bSaveCancel').addEventListener('click', function () { $('saveDlg').close(); });

  /* ---------- the shell ---------- */
  $('bGuide').addEventListener('click', function () { var g = $('guide'); if (g.showModal) g.showModal(); else g.setAttribute('open', ''); });
  window.addEventListener('faw-pxhd', function () { if (window.FAW_RIG) window.FAW_RIG.init(window.FAW_PXHD); });
  if (window.FAW_PXHD && window.FAW_RIG) window.FAW_RIG.init(window.FAW_PXHD);

  /* ---------- watch it in 3D ---------- */
  var live = null;
  /* how close it was, from the engine's spot and the line to gain */
  function marginText(r) {
    if (r.outcome === 'touchdown') return 'Six.';
    if (r.spotY == null || r.marker >= 100 || (r.outcome !== 'down' && r.outcome !== 'oob')) return r.win ? '' : (r.outcome === 'sack' ? 'Sacked.' : r.outcome === 'incomplete' ? 'Incomplete.' : r.outcome === 'interception' ? 'Turnover.' : '');
    var d = r.spotY - r.marker, a = Math.abs(d);
    /* short of the sticks, inches means what the engine's reason means (under 0.6), so the
       card never says "Inches short" over "Tackled 1 yard short" */
    if (r.win ? a < 1 : a < 0.6) return r.win ? 'By inches.' : 'Inches short.';
    if (!r.win && a < 1) return '1 yard short.';
    var y = Math.round(a);
    return r.win ? y + (y === 1 ? ' yard' : ' yards') + ' to spare.' : y + (y === 1 ? ' yard' : ' yards') + ' short.';
  }
  /* the Coach view's choice, kept on the device for each kind of snap: on for a
     drawn play, off for a card, until the player says otherwise */
  function coachPref(kind) { try { var o = JSON.parse(localStorage.getItem('faw_coach') || '{}'); if (o[kind] != null) return !!o[kind]; } catch (e) {} return kind !== 'cards'; }
  function coachKeep(kind, on) { try { var o = JSON.parse(localStorage.getItem('faw_coach') || '{}'); o[kind] = !!on; localStorage.setItem('faw_coach', JSON.stringify(o)); } catch (e) {} }
  /* watch3d(res, done, o): o.play is what was snapped (its reads), o.kind 'drawn' or 'cards';
     o.tick(k, res) hears the play's progress and o.stamp words the stamp (the drill's clock) */
  function watch3d(res, done, o) {
    o = o || {};
    /* the stadium loads after Home (boot3d.js): a snap that beats it waits for it */
    var B3 = window.FAW_3D;
    /* closed or left while it waited (the stadium's X, Escape, back): it does not pop up later */
    if (B3 && B3.pending()) {
      if (live) { live.stop(); live = null; }
      waitSkip = false; $('watch').hidden = false; $('cap').textContent = 'Lining up.'; $('bSkip').hidden = false;
      B3.ready(function () { if (!$('watch').hidden) { var sk = waitSkip; watch3d(res, done, o); if (sk && live && live.skip) live.skip(); } });
      return;
    }
    var w = $('watch'); w.hidden = false; $('cap').textContent = ''; $('bSkip').hidden = false; $('rCard').hidden = true; $('filmBar').hidden = true;
    if (live) live.stop();
    window.FAW_LIVE.prepare(res.BX, res.Y0, res.level);
    var FE = window.FAW_FEEL, stamp = $('stamp'), meas = $('measure');
    stamp.hidden = true; meas.hidden = true; $('cLive').style.transform = '';
    if (FE) FE.play('crowd');
    /* the 3D stadium (live3d.js) where the browser can draw it, else the pixel one */
    var D3 = window.FAW_LIVE3D, use3 = !!(D3 && D3.ok());
    $('cLive').hidden = use3; $('cLive3d').hidden = !use3;
    $('bug').hidden = !use3; $('bugDown').textContent = res.situation || ''; $('bugCall').textContent = levelShort(res.level);
    var kind = o.kind || 'drawn', cb = $('bCoach'), chip = $('coachRead');
    cb.hidden = !use3; chip.hidden = !use3; chip.textContent = '';
    cb.setAttribute('aria-pressed', String(coachPref(kind)));
    cb.onclick = function () { var on = cb.getAttribute('aria-pressed') !== 'true'; cb.setAttribute('aria-pressed', String(on)); coachKeep(kind, on); if (live && live.coach) live.coach(on); };
    var ui = {
      coach: use3 ? { on: coachPref(kind), play: o.play || null, say: function (t) { chip.textContent = t; } } : null,
      zoom: !use3,
      caption: function (t) { $('cap').textContent = t; },
      pressure: function (p) { $('pressFill').style.width = Math.round(p * 100) + '%'; $('press').style.opacity = res.isRun ? '0' : '1'; },
      snap: function () { if (FE) FE.play('snap'); },
      progress: function (k) { if (FE) FE.crowdLevel(k); if (o.tick) o.tick(k, res); },
      event: function (e) { if (FE) FE.event(e); },
      measure: function () { meas.hidden = false; $('cap').textContent = 'Bring out the chains.'; if (FE) { FE.play('whistle'); setTimeout(function () { FE.play('chains'); }, 450); } },
      final: function (r) {
        meas.hidden = true;
        var td = r.outcome === 'touchdown';
        if (r.events.length) $('cap').textContent = r.events[r.events.length - 1].text;
        /* before 4th down a miss is not a stop (QA, 2026-12-21: a 3rd down incompletion said Stopped) */
        var early = r.downNum && r.downNum < 4;
        $('stampBig').textContent = td ? 'Touchdown' : r.win ? 'First down' : r.outcome === 'interception' ? 'Picked' : early ? (r.outcome === 'incomplete' || r.outcome === 'throwaway' ? 'Incomplete' : 'Short') : 'Stopped';
        $('stampSub').textContent = marginText(r);
        stamp.className = 'stamp ' + (td ? 'td' : r.win ? 'win' : 'lose');
        /* the Two-Minute Drill says it in its own words (drive.js) */
        if (o.stamp) o.stamp(r, $('stampBig'), $('stampSub'), stamp);
        stamp.hidden = false;
        if (FE) FE.result(r);
      },
      done: function (r) { $('bSkip').hidden = true; stamp.hidden = true; if (done) done(r || res); }
    };
    if (use3) { try { live = D3.show($('cLive3d'), res, ui); return; } catch (e) { $('cLive').hidden = false; $('cLive3d').hidden = true; $('bug').hidden = true; cb.hidden = true; chip.hidden = true; ui.zoom = true; ui.coach = null; } }
    live = window.FAW_LIVE.show($('cLive'), res, ui);
  }
  /* THE FILM (stage 4, the owner's "Build it"): the snap again in the 3D stadium,
     the coaches' tape. A higher All-22 camera, every man's path drawn behind him,
     the ball's arc, and the Coach view; play, pause, scrub and speed. o.play is
     what was snapped, o.breakdown opens the 2D breakdown. Without WebGL it is
     the breakdown. */
  function film(res, o) {
    o = o || {};
    var B3 = window.FAW_3D;
    /* film() opens the breakdown itself when it cannot draw; only if the screen that asked is still up */
    if (B3 && B3.pending()) { var at = current; B3.ready(function () { if (current === at) film(res, o); }); return true; }
    var D3 = window.FAW_LIVE3D;
    if (!D3 || !D3.ok()) { if (o.breakdown) o.breakdown(); return false; }
    var w = $('watch'); w.hidden = false; $('rCard').hidden = true; $('bSkip').hidden = true; $('stamp').hidden = true; $('measure').hidden = true;
    $('press').style.opacity = '0'; $('cap').textContent = '';
    if (live) live.stop();
    $('cLive').hidden = true; $('cLive3d').hidden = false;
    $('bug').hidden = true;
    var cb = $('bCoach'), chip = $('coachRead'), bar = $('filmBar'), fp = $('fPlay'), ft = $('fTime');
    cb.hidden = false; chip.hidden = false; chip.textContent = ''; cb.setAttribute('aria-pressed', 'true');
    cb.onclick = function () { var on = cb.getAttribute('aria-pressed') !== 'true'; cb.setAttribute('aria-pressed', String(on)); if (live && live.coach) live.coach(on); };
    bar.hidden = false;
    var dragging = false;
    live = D3.show($('cLive3d'), res, {
      film: true,
      coach: { on: true, play: o.play || null, say: function (t) { chip.textContent = t; } },
      caption: function (t) { $('cap').textContent = t; },
      time: function (t, end) { if (!dragging) ft.value = String(Math.round(t / end * 1000)); },
      state: function (on) { fp.classList.toggle('paused', !on); fp.setAttribute('aria-label', on ? 'Pause' : 'Play'); }
    });
    var ctl = live;
    fp.onclick = function () { if (ctl.playing) ctl.pause(); else ctl.play(); };
    ft.oninput = function () { dragging = true; ctl.pause(); ctl.seek(+ft.value / 1000 * ctl.duration); };
    ft.onchange = function () { dragging = false; };
    /* a film is for study: it opens at half speed */
    $('fSpeed').onchange = function () { ctl.speed(+$('fSpeed').value); };
    $('fSpeed').value = '0.5'; ctl.speed(0.5);
    $('fBreak').onclick = function () { closeFilm(); if (o.breakdown) o.breakdown(); };
    return true;
  }
  function closeFilm() { if (live) live.stop(); live = null; $('filmBar').hidden = true; $('watch').hidden = true; }
  /* Skip tapped while the stadium was still on its way is kept for when it plays (QA, 2026-12-22) */
  var waitSkip = false;
  $('bSkip').addEventListener('click', function () { if (live) live.skip(); else waitSkip = true; });
  $('bClose3d').addEventListener('click', function () { if (live) live.stop(); $('watch').hidden = true; $('filmBar').hidden = true; });

  window.FAW_APP = {
    el: el, fill: fill, select: select, toast: toast, copy: copy, pct: pct, CALL_LABEL: CALL_LABEL,
    SC: SC, setLevel: setLevel, setHash: setHash, levelShort: levelShort, sitText: sitText, spotText: spotText, ordinal: ordinal,
    get draft() { return draft; }, setDraft: function (d) { draft = d; saveDraft(); }, saveDraft: saveDraft, emptyPlay: emptyPlay,
    store: store, signedIn: signedIn, openStore: openStore, terms: terms, nameFor: nameFor, tagOf: tagOf, customOf: customOf,
    choices: choices, choiceOptions: choiceOptions, choice: choice,
    show: show, on: on, fire: fire, current: function () { return current; }, mode: function () { return mode; },
    saveDialog: saveDialog, watch3d: watch3d, film: film, marginText: marginText
  };
  /* the views register themselves after this file; the first view is shown once they have */
  /* a Head to Head link (?h2h=) opens the shootout it carries (h2hview.js) */
  window.addEventListener('DOMContentLoaded', function () { fromHash(/[?&]h2h=/.test(location.search) ? 'h2h' : location.hash.slice(1) || 'home'); });
})();
