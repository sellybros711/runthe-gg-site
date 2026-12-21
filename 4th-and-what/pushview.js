/* 4th and What: Stop the Push, the screen (the owner, 2026-12-05: "build it as shown").
 *
 * The mockup's four screens, in order:
 *   1. Set your front: they line up the push. Pick Shoot the A-gaps, Get low or Over the top.
 *   2. Time the snap: the cadence plays. Go on the snap, not the voice. Early is offside.
 *   3. Hold the line: tap Drive! as fast as you can. Every tap pushes back. Theirs is the surge.
 *   4. The result: stuffed, or they got it. Stops in a row, your best, your get off, and why.
 * A stop lines them up again; a conversion ends the streak. The rules and every number are
 * push.js's; this file feeds it time and taps and draws what it says. The 3D view is
 * live3d.js's push(); without WebGL a flat top-down picture stands in.
 *
 * Today's push (v2, 2026-12-10): the day's first streak plays push.js dailySeed(day, k)
 * for push k, the same for everybody; the first one that ends is today's, and every
 * streak after it is practice with fresh seeds. The card says which. Leaving a push of
 * today's after Line up counts as them getting it, so a bad pile cannot be walked away from.
 *
 * Kept on the device (faw_push): the best streak, the front, today's streak (done) and
 * today's streak in progress (live). No server, no account.
 *
 * Plain script: window.FAW_PUSHV.
 */
(function () {
  'use strict';
  var P = window.FAW_PUSH, RNG = window.FAW_RNG, FE = window.FAW_FEEL;
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'faw_push', Y0 = 65;
  var view = null, s = null, front = 'low', off = null, st = null, row = 0, best = 0, raf = 0, t0 = 0, taps = [], jumpAt = null, said = 0;
  /* today's push: daily is on while the day's first streak plays; done is that streak once it
     ended ({ day, row }); live is it in progress ({ day, row, snapped }); shown is the card's streak */
  var daily = false, day = '', done = null, live = null, shown = 0, cardDaily = false;

  function dayNow() { var D = window.FAW_DAILY; return D && D.core && D.core.dayOf ? D.core.dayOf() : new Date().toISOString().slice(0, 10); }
  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY) || '{}'); best = +o.best || 0; if (o.front && P.CFG.front[o.front]) front = o.front;
      done = o.done && o.done.day ? o.done : null; live = o.live && o.live.day ? o.live : null;
    } catch (e) {}
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ best: best, front: front, done: done, live: live })); } catch (e) {} }
  function sfx(k, a) { if (FE) FE.play(k, a); }
  function buzz(p) { if (FE) FE.buzz(p); }

  /* the Home card's sub line: today's streak and the best, once there is one */
  var SUB0 = '';
  function homeSub() {
    var el = $('hPushSub'); if (!el) return;
    if (!SUB0) SUB0 = el.textContent;
    load();
    var d = dayNow(), t = done && done.day === d ? done : null;
    var n = function (k) { return k === 1 ? '1 stop' : k + ' stops'; };
    el.textContent = t ? 'Today: ' + n(t.row) + '.' + (best ? ' Best: ' + best + '.' : '') : best ? 'Best: ' + n(best) + ". Today's push is up." : SUB0;
    el.classList.toggle('scored', !!(t || best));
  }

  /* ---------- the picture: 3D, or the flat fallback ---------- */
  function flat() {
    var c = $('p2'), x = c.getContext('2d'), w = c.clientWidth || 390, h = c.clientHeight || 700, dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = w * dpr; c.height = h * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
    var S = { phase: 'set', p: 0, jumped: false, look: 'push', over: null };
    function draw() {
      var yd = Math.min(w / 15, h / 22), cx = w / 2, cy = h * 0.3;
      /* seen as the 3D camera sees it: from behind your defense, so your men are nearest */
      var X = function (a) { return cx - a * yd; }, Y = function (b) { return cy + b * yd; };
      x.fillStyle = '#1d6b34'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#3d9bff'; x.fillRect(0, Y(0) - 1.5, w, 3);
      x.fillStyle = S.over === 'stuffed' ? '#ff4a3d' : S.over ? '#36d399' : '#ffd628'; x.fillRect(0, Y(P.CFG.need) - 1.5, w, 3);
      var on = S.phase !== 'set', k = on ? 1 : 0;
      [['O', P.LINEUP.O, '#b3122e', '#fff'], ['D', P.LINEUP.D, '#f4f6fa', '#0b2a55']].forEach(function (g) {
        g[1].forEach(function (m, j) {
          var y = m[1];
          if (g[0] === 'O') y += k * ((j === 7 ? 2.0 : j < 7 ? 1.0 : 1.4) + S.p);
          else if (S.jumped || S.phase === 'drive' || S.phase === 'end') y += -(j < 8 ? 0.95 : j < 10 ? 1.6 : 2.5) + S.p;
          x.beginPath(); x.arc(X(m[0]), Y(y), yd * 0.42, 0, 7); x.fillStyle = g[2]; x.fill();
          x.fillStyle = g[3]; x.font = '900 ' + Math.round(yd * 0.42) + 'px Inter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(m[2]), X(m[0]), Y(y) + 1);
        });
      });
    }
    draw();
    return { set: function (o) { for (var k in o) S[k] = o[k]; if (o.phase === 'set') { S.p = 0; S.jumped = false; S.over = null; } draw(); }, stop: function () {} };
  }
  function picture() {
    var D3 = window.FAW_LIVE3D, use3 = !!(D3 && D3.push && D3.ok());
    $('pC').hidden = !use3; $('p2').hidden = use3;
    if (use3) { try { return D3.push($('pC'), { Y0: Y0, need: P.CFG.need }); } catch (e) { $('pC').hidden = true; $('p2').hidden = false; } }
    return flat();
  }

  /* ---------- the beats ---------- */
  function beat(n) { [1, 2, 3, 4].forEach(function (k) { $('pB' + k).hidden = k !== n; }); $('pStamp').hidden = n !== 4; $('push').dataset.beat = n; }
  function chips() { Array.prototype.forEach.call(document.querySelectorAll('#pChips .pfront'), function (b) { var on = b.dataset.front === front; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); }
  function bug() { $('pSit').textContent = '4th & ' + P.CFG.need + ' · Your ' + (100 - Y0); $('pRow').textContent = row; }

  /* 1: they line up. The QB's tell is the look: up on his toes means he's going over. */
  function lineUp() {
    cancelAnimationFrame(raf); raf = 0;
    s = P.snap(daily ? P.dailySeed(day, row) : RNG.freshSeed()); off = null; st = null; jumpAt = null; taps = [];
    $('pTell').textContent = s.look === 'leap' ? 'QB under center. He\'s up on his toes. Pick where your weight goes.' : 'QB under center. Three backs behind him. Pick where your weight goes.';
    if (view) view.set({ phase: 'set', look: s.look });
    bug(); chips(); beat(1);
  }

  /* 2: the cadence. The needle runs over the whole count; the get off zone lights at the snap. */
  function cadence() {
    if (FE) FE.unlock();
    if (daily) { live = { day: day, row: row, snapped: true }; save(); }
    beat(2); said = 0;
    var span = s.snapAt + P.CFG.late;
    var cad = $('pCad'); cad.innerHTML = '';
    s.calls.forEach(function (c) { var e = document.createElement('span'); e.textContent = c.w; if (c.w === 'HUT!') e.className = 'loud'; cad.appendChild(e); });
    var zone = $('pZone'), early = $('pEarly'), needle = $('pNeedle');
    zone.style.left = (100 * s.snapAt / span) + '%'; zone.style.width = (100 * P.CFG.great / span) + '%';
    zone.hidden = true; early.style.width = (100 * s.snapAt / span) + '%'; early.hidden = true; needle.style.left = '0%';
    $('pGoBtn').disabled = false;
    t0 = performance.now();
    function step(now) {
      raf = 0;
      var t = (now - t0) / 1000;
      while (said < s.calls.length && s.calls[said].t <= t) {
        var c = s.calls[said]; cad.children[said].classList.add('on');
        if (c.snap) { zone.hidden = false; early.hidden = false; sfx('snap'); if (view) view.set({ phase: 'snap' }); }
        else if (c.fake) { sfx('pip'); buzz(15); shake(); }
        said++;
      }
      needle.style.left = Math.min(100, 100 * t / span) + '%';
      if (t >= span) { jump(null); return; }
      raf = requestAnimationFrame(step);
    }
    raf = requestAnimationFrame(step);
  }
  /* the hard count rattles the meter */
  function shake() { var m = document.querySelector('#push .pmeter'); if (!m) return; m.classList.remove('shake'); void m.offsetWidth; m.classList.add('shake'); }
  function jump(at) {
    if (!s || off) return;
    cancelAnimationFrame(raf); raf = 0;
    var t = at == null ? null : (at - t0) / 1000;
    off = P.getOff(s, t); jumpAt = at == null ? performance.now() : at;
    $('pGoBtn').disabled = true;
    if (off.grade === 'offside') { sfx('whistle'); buzz([40, 30, 40]); if (view) view.set({ phase: 'end', jumped: true, over: 'converted' }); finish({ over: 'converted', p: 0, offside: true }); return; }
    sfx('hit'); buzz(30);
    if (view) view.set({ phase: 'drive', jumped: true });
    drive();
  }

  /* 3: the pile. Taps of the last half second are your push. */
  function drive() {
    beat(3); taps = [];
    st = P.pile(s, front, off.grade);
    var last = performance.now(), tug = $('pTugBall');
    $('pMark').style.left = pct(P.CFG.need) + '%';
    function step(now) {
      raf = 0;
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      var cut = now - P.CFG.window * 1000; while (taps.length && taps[0] < cut) taps.shift();
      P.drive(st, dt, taps.length / P.CFG.window);
      tug.style.left = pct(st.p) + '%';
      $('pHave').textContent = 'They need ' + P.CFG.need + '. They have ' + Math.max(0, st.p).toFixed(1) + '.';
      $('pLeft').textContent = Math.max(0, P.CFG.drive - st.t).toFixed(1) + ' s left';
      if (view) view.set({ p: st.p });
      if (st.over) { finish(st); return; }
      raf = requestAnimationFrame(step);
    }
    raf = requestAnimationFrame(step);
  }
  function pct(p) { return Math.max(3, Math.min(97, 52 + 10 * p)); }

  /* 4: the result */
  function finish(r) {
    var stop = r.over === 'stuffed';
    if (view) view.set({ phase: 'end', over: r.over, p: r.p });
    if (stop) { row++; if (row > best) best = row; sfx('roar', row > 2); buzz([30, 40, 90]); }
    else { sfx('groan'); }
    /* today's: a stop carries the streak to push k + 1; the first that ends is the day's */
    cardDaily = daily; shown = row;
    if (daily) { if (stop) live = { day: day, row: row, snapped: false }; else { done = { day: day, row: row }; live = null; daily = false; } }
    save(); bug();
    var ev = window.FAW_EVENTS; if (ev) ev.track('push_end', { stopped: stop, row: row, front: front, grade: off.grade, look: s.look, daily: cardDaily });
    $('pStep4').textContent = 'Stop the Push · ' + (cardDaily ? 'Today' : 'Practice');
    $('pStampT').textContent = stop ? 'Stuffed!' : r.offside ? 'Offside!' : 'They got it.';
    $('pStampS').textContent = stop ? P.shortText(r.p) : r.offside ? 'Free first down' : 'First down';
    $('push').classList.toggle('lost', !stop);
    $('pR1').textContent = row; $('pR2').textContent = best;
    var g = $('pR3');
    if (off.grade === 'offside') { g.textContent = 'Early'; g.className = 'bad'; }
    else { g.textContent = off.d >= P.CFG.late ? 'Late' : off.d.toFixed(2) + ' s'; g.className = off.grade === 'great' ? 'good' : off.grade === 'late' ? 'bad' : ''; }
    $('pWhy').textContent = P.why(s, front, off, r);
    $('pNext').textContent = stop ? 'Next push' : 'Go again';
    beat(4);
    if (!stop) row = 0;
  }

  /* ---------- open and close ---------- */
  function open() {
    load(); row = 0; day = dayNow(); daily = false;
    if (live && live.day !== day) live = null;
    if (!(done && done.day === day)) {
      /* walked away after Line up: that push went to them, and today's streak ends there */
      if (live && live.snapped) { done = { day: day, row: live.row }; if (live.row > best) best = live.row; live = null; }
      else { daily = true; row = live ? live.row : 0; }
    }
    save();
    var el = $('push'); el.hidden = false; document.body.classList.add('pushing');
    /* the stadium loads after Home (boot3d.js): the push waits for it, so it is drawn in 3D */
    var B3 = window.FAW_3D;
    if (!view && B3 && B3.pending()) { el.classList.add('pwait'); B3.ready(function () { el.classList.remove('pwait'); if (!view && !el.hidden) { view = picture(); lineUp(); } }); }
    else { if (!view) view = picture(); lineUp(); }
    var ev = window.FAW_EVENTS; if (ev) ev.track('push_open', {});
  }
  function close() {
    cancelAnimationFrame(raf); raf = 0;
    if (view) { view.stop(); view = null; }
    $('push').hidden = true; document.body.classList.remove('pushing');
    homeSub();
  }
  /* the share line: the day and the streak on the card, never the looks */
  function share() {
    var t = P.shareText({ daily: cardDaily, day: day, row: shown, url: window.FAW_SHARE ? window.FAW_SHARE.URL : null });
    var ev = window.FAW_EVENTS; if (ev) ev.track('share', { kind: 'push' });
    var A = window.FAW_APP, SH = window.FAW_SHARE;
    if (!SH) return;
    SH.send(t).then(function (how) { if (A) A.toast('pToast', how === 'copied' ? 'Copied. Paste it anywhere.' : how === 'shared' ? 'Shared.' : how === 'cancelled' ? '' : 'Could not share from here.'); });
  }

  Array.prototype.forEach.call(document.querySelectorAll('#pChips .pfront'), function (b) { b.addEventListener('click', function () { front = b.dataset.front; chips(); save(); }); });
  $('pLine').addEventListener('click', cadence);
  /* the jump and the taps go on pointerdown, so a fast thumb is never a click late */
  $('pGoBtn').addEventListener('pointerdown', function (e) { e.preventDefault(); jump(performance.now()); });
  $('pDrive').addEventListener('pointerdown', function (e) { e.preventDefault(); taps.push(performance.now()); buzz(8); this.classList.remove('hit'); void this.offsetWidth; this.classList.add('hit'); });
  $('pShare').addEventListener('click', share);
  $('pNext').addEventListener('click', function () { $('pToast').hidden = true; if ($('push').classList.contains('lost')) { row = 0; } $('push').classList.remove('lost'); lineUp(); });
  $('pX').addEventListener('click', close);
  $('hPush').addEventListener('click', open);
  /* a keyboard: space is the jump and the tap */
  document.addEventListener('keydown', function (e) {
    if ($('push').hidden) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key !== ' ' && e.key !== 'Enter') return;
    var b = $('push').dataset.beat;
    if (b === '2') { e.preventDefault(); jump(performance.now()); }
    else if (b === '3' && e.key === ' ') { e.preventDefault(); taps.push(performance.now()); }
  });

  if (window.FAW_APP && window.FAW_APP.on) window.FAW_APP.on('home', homeSub);
  homeSub();

  window.FAW_PUSHV = { open: open, close: close, share: function () { return P.shareText({ daily: cardDaily, day: day, row: shown }); },
    state: function () { return { s: s, off: off, st: st, row: row, best: best, front: front, daily: daily, day: day, done: done, live: live, card: cardDaily }; } };
})();
