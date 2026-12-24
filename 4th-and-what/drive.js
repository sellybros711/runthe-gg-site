/* 4th and What: the Two-Minute Drill.
 *
 * The owner, 2026-12-10: "Yes 2 minute drill", on the mockup (one drive
 * against the clock). Later the same day: "at the end of the drive, you
 * should be able to go back and review every play and save them in one swoop
 * or individually."
 *
 * THE RULES
 * - A drive starts at LEVELS[level]: the clock, the deficit, the spot and the
 *   timeouts. The first is down 4 with 1:47 left from your own 25, two
 *   timeouts. Only a touchdown wins it (the extra point is taken as good, so a
 *   touchdown is 7 and every deficit is 7 or less).
 * - Every down goes through Call it, at its real down and distance. The
 *   engine plays any down, and its defense calls by down and distance as it
 *   always does. First downs are at 10 yards (the engine's res.next).
 * - The game clock is kept in tenths of a second. A snap burns the engine's own
 *   play time (res.tEnd), whatever happens.
 * - Between snaps: a tackle in bounds (or a sack) keeps the clock running, so
 *   the time it takes to line up again comes off before the next snap. A card
 *   from the hand is the no huddle call sheet (CFG.HURRY seconds); your own
 *   play or your playbook means a huddle (CFG.HUDDLE). Out of bounds, an
 *   incompletion, a spike and a timeout stop it; the next snap starts it.
 * - Spike it (running clock, 1st to 3rd down): CFG.SPIKE seconds, a down, and
 *   the clock stops. Timeout (running clock, one left): stops it at no cost.
 * - The drive ends on a touchdown (won), or lost: a missed 4th down, an
 *   interception, a fumble, a safety, or the clock at 0:00 with no score. A
 *   snap that starts with time on the clock is played out (the untimed down
 *   is not: a snap needs time left after the runoff).
 * - Win and the next drive is the next LEVELS row: less time, a bigger
 *   deficit, a longer field, fewer timeouts. Lose and it starts over at the
 *   first. The best is the most drives won in a row (kept on the device).
 * - Snap k of a drive is seeded from the drive's seed and k (snapSeed), and
 *   the drive in progress is kept on the device with every snap's play and
 *   seed, so a reload resumes the same down against the same look, and the
 *   card can replay and save every snap after a reload.
 *
 * The numbers are CFG's. Measured on the real engine (test/drive.test.mjs has
 * the bot): see the comment on CFG.
 *
 * Pure: no clock, no DOM, no Math.random, like goforit.js. Plain script:
 * window.FAW_DRIVE in the page, module.exports in node.
 */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var RNG = isNode ? require('./rng.js') : root.FAW_RNG;

  /* Every number the drill plays by. The seconds are the NFL's, roughly: a no
     huddle offense snaps 12 to 15 seconds after a tackle in bounds, a huddle
     takes most of the 40 second play clock, and a spike is the ball snapped
     and thrown down about 3 seconds after the line gets set.
     LEVELS: one row a drive; past the last, the last holds. them is their
     score, the deficit sets yours. */
  var CFG = {
    HURRY: 13, HUDDLE: 30, SPIKE: 3, TD: 7, FIRST: 10,
    LEVELS: [
      { clock: 107, deficit: 4, ballOn: 75, to: 2, them: 20 },
      { clock: 92, deficit: 6, ballOn: 75, to: 2, them: 24 },
      { clock: 80, deficit: 4, ballOn: 75, to: 1, them: 27 },
      { clock: 72, deficit: 5, ballOn: 80, to: 1, them: 31 },
      { clock: 62, deficit: 6, ballOn: 80, to: 1, them: 34 },
      { clock: 52, deficit: 7, ballOn: 80, to: 0, them: 38 }
    ]
  };
  var NO_GAIN = { incomplete: 1, throwaway: 1, interception: 1 };

  function levelOf(n) { return CFG.LEVELS[Math.max(0, Math.min(n, CFG.LEVELS.length - 1))]; }
  function snapSeed(seed, k) { return RNG.hashStr('faw-drive-' + (seed >>> 0) + '-' + k) >>> 0; }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }

  function newDrive(seed, level) {
    level = Math.max(0, level | 0);
    var L = levelOf(level);
    return { v: 1, seed0: seed >>> 0, seed: snapSeed(seed, 0), level: level,
      clock: L.clock * 10, start: L.clock * 10, startOn: L.ballOn, down: 1, distance: Math.min(CFG.FIRST, L.ballOn), ballOn: L.ballOn,
      to: L.to, them: L.them, you: L.them - L.deficit, running: false, k: 0, yards: 0, snaps: 0, log: [], tos: [], over: null };
  }
  /* the seconds that come off before this snap: none on a stopped clock */
  function runoff(st, huddle) { return st.running ? (huddle ? CFG.HUDDLE : CFG.HURRY) * 10 : 0; }
  /* the clock when the ball is snapped; 0 means it runs out first */
  function atSnap(st, huddle) { return Math.max(0, st.clock - runoff(st, huddle)); }
  function canSpike(st) { return !st.over && st.running && st.down < 4 && st.clock > CFG.SPIKE * 10; }
  function canTimeout(st) { return !st.over && st.running && st.to > 0 && st.clock > 0; }
  function won(st) { return st.over === 'td'; }
  function outOf(res) { return (res.events || []).some(function (e) { return e.kind === 'oob'; }); }
  function gainOf(res) { return NO_GAIN[res.outcome] ? 0 : Math.round(res.yards || 0); }

  /* the drive after a snap. meta: { play, name, card, huddle } (the play and
     its name are kept so the card can replay and save it) */
  function snapped(st, res, meta) {
    var s = copy(st); meta = meta || {};
    var off = runoff(s, meta.huddle), c0 = s.clock - off;
    if (c0 <= 0) { s.clock = 0; s.over = 'time'; return s; }
    var t = Math.round((res.tEnd || 0) * 10), oob = outOf(res), td = res.outcome === 'touchdown';
    var e = { k: s.k, kind: 'play', down: s.down, distance: s.distance, ballOn: s.ballOn, clock: s.clock, runoff: off, t: t,
      seed: res.seed >>> 0, play: meta.play ? copy(meta.play) : null, name: meta.name || '', card: meta.card || 'own',
      outcome: res.outcome, callKey: res.callKey || null, oob: oob, win: !!res.win, yards: gainOf(res), td: td };
    s.clock = Math.max(0, c0 - t);
    e.after = s.clock;
    s.snaps++;
    s.running = (res.outcome === 'down' || res.outcome === 'sack') && !oob;
    if (td) { s.you += CFG.TD; s.over = 'td'; s.running = false; }
    else if (res.outcome === 'interception') s.over = 'pick';
    else if (res.outcome === 'fumble') s.over = 'fumble';
    else if (res.outcome === 'safety') s.over = 'safety';
    else if (!res.next) s.over = 'downs';
    else {
      s.down = res.next.down; s.distance = Math.min(res.next.distance, res.next.ballOn); s.ballOn = res.next.ballOn;
      if (s.clock <= 0) s.over = 'time';
    }
    e.first = !!res.win && !td;
    /* the drive's yards are the field it covered, from the spot (a touchdown is all of it) */
    s.yards = s.startOn - (td ? 0 : s.ballOn);
    s.log.push(e);
    s.k++; s.seed = snapSeed(s.seed0, s.k);
    if (s.over) s.running = false;
    return s;
  }
  function spike(st) {
    if (!canSpike(st)) return st;
    var s = copy(st), off = CFG.SPIKE * 10;
    s.log.push({ k: s.k, kind: 'spike', down: s.down, distance: s.distance, ballOn: s.ballOn, clock: s.clock, runoff: off, t: 0, yards: 0, after: s.clock - off });
    s.clock -= off; s.down++; s.running = false; s.snaps++;
    s.k++; s.seed = snapSeed(s.seed0, s.k);
    return s;
  }
  function timeout(st) {
    if (!canTimeout(st)) return st;
    var s = copy(st);
    s.to--; s.running = false; s.tos.push({ clock: s.clock, k: s.k });
    return s;
  }
  /* time ran out before the snap (the runoff took it all) */
  function expire(st) { var s = copy(st); s.clock = 0; s.running = false; s.over = 'time'; return s; }

  /* ---------- the words, every number from the state ---------- */
  function clockText(tenths) {
    var s = Math.max(0, Math.ceil(tenths / 10)), m = Math.floor(s / 60), r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }
  function ord(n) { return n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : '4th'; }
  function ddText(down, distance, ballOn) { return ord(down) + ' & ' + (distance >= ballOn ? 'Goal' : distance); }
  function spotText(b) { return b === 50 ? 'Midfield' : b < 50 ? 'Their ' + b : 'Own ' + (100 - b); }
  function gainText(n) { return n > 0 ? '+' + n : String(n); }
  var WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
  function word(n) { return WORDS[n] || String(n); }
  function plural(n, one, many) { return n === 1 ? one : many; }
  function short(name) { return String(name || '').split(' · ')[0] || 'Your play'; }
  /* a saved snap keeps the name its card had ("Smash"), not one built from its routes (QA,
     2026-12-21: "Ace Curl Corner Curl Corner"); a play from your playbook keeps its own name */
  function nameOf(e) { return e.card && e.card !== 'own' && e.name ? (e.card === 'mine' ? e.name : short(e.name)) : A.nameFor(e.play); }
  /* the last snap, above Call it: "+4 · 0:07" and what the clock did */
  function lastOf(st) { return st.log.length ? st.log[st.log.length - 1] : null; }
  /* the tag over Call it: what the snap gained and the clock it took ("No gain", not "0", QA 2026-12-21) */
  function lastTag(e) { return e.kind === 'spike' ? 'Spike · ' + clockText(e.runoff) : (e.yards ? gainText(e.yards) : 'No gain') + ' · ' + clockText(e.runoff + e.t); }
  /* a timeout called since the last snap */
  function timedOut(st) { var t = st.tos[st.tos.length - 1]; return !!t && t.k === st.k; }
  function lastLine(e, running) {
    if (e.kind === 'spike') return 'Spiked it. The clock is stopped.';
    var n = short(e.name) + '. ';
    if (e.outcome === 'incomplete' || e.outcome === 'throwaway') return n + 'Incomplete. The clock is stopped.';
    if (e.outcome === 'sack') return n + 'Sacked. The clock is moving.';
    if (e.oob) return n + (e.first ? 'First down, out of bounds.' : 'Out of bounds.') + ' The clock is stopped.';
    return n + (e.first ? 'First down. ' : '') + 'Tackled in bounds. ' + (running ? 'The clock is moving.' : 'The clock is stopped.');
  }
  /* a row of the drive card: down and distance, what happened, the gain, the clock after */
  function rowOf(e) {
    var what = e.kind === 'spike' ? 'Spike' : short(e.name) + (e.td ? '. Touchdown.' : e.outcome === 'interception' ? '. Picked off.' : e.outcome === 'incomplete' || e.outcome === 'throwaway' ? ', incomplete' : e.outcome === 'sack' ? ', sacked' : e.outcome === 'fumble' ? '. Fumbled.' : e.oob ? ', out of bounds' : e.first && e.down >= 3 ? '. Moved the chains.' : '');
    return { dd: ddText(e.down, e.distance, e.ballOn), what: what, gain: e.kind === 'spike' ? '0' : gainText(e.yards), clock: clockText(e.after), big: isBig(e), film: e.kind === 'play' && !!e.play };
  }
  /* a big snap: a touchdown, a 3rd or 4th down converted, or 15 yards or more */
  function isBig(e) { return e.kind === 'play' && (e.td || (e.first && e.down >= 3) || e.yards >= 15); }
  function fourths(st) { var n = 0, c = 0; st.log.forEach(function (e) { if (e.kind === 'play' && e.down === 4) { n++; if (e.win) c++; } }); return { n: n, c: c }; }
  /* the clock used, as the clock read it: 1:47 to 1:37 is 0:10, never 0:11 from the tenths (QA, 2026-12-22) */
  function used(st) { return (Math.ceil(st.start / 10) - Math.ceil(st.clock / 10)) * 10; }
  function headText(st) {
    if (won(st)) return 'Touchdown!';
    return st.over === 'time' ? 'Time' : st.over === 'pick' ? 'Picked off' : st.over === 'fumble' ? 'Fumbled' : st.over === 'safety' ? 'Safety' : 'Stopped';
  }
  function spotWords(b) { return b === 50 ? 'midfield' : b < 50 ? 'their ' + b : 'your ' + (100 - b); }
  function subText(st) {
    if (won(st)) return 'Wins it with ' + clockText(st.clock) + ' left';
    if (st.over === 'time') return 'The clock ran out';
    if (st.over === 'downs') return 'Turnover on downs';
    return 'Ball game';
  }
  function whyText(st) {
    var f = fourths(st), last = lastOf(st), out = [];
    if (f.n && won(st)) out.push(word(f.n) + ' 4th ' + plural(f.n, 'down', 'downs') + '. ' + (f.c === f.n ? (f.n === 1 ? 'Converted.' : word(f.c) + ' conversions.') : word(f.c) + ' converted.'));
    else if (f.c) out.push(word(f.c) + ' 4th ' + plural(f.c, 'down', 'downs') + ' converted.');
    if (won(st) && last && last.kind === 'play') out.push('The last snap took ' + clockText(last.t) + ' off the clock.');
    else if (st.over === 'time') out.push('Out of time at ' + spotWords(st.ballOn) + '. ' + st.ballOn + ' yards to go.');
    else if (!won(st) && last) out.push(({ pick: 'Picked off', fumble: 'Fumbled', safety: 'A safety' }[st.over] || 'Stopped') + ' on ' + ddText(last.down, last.distance, last.ballOn).replace('&', 'and') + ' at ' + spotWords(last.ballOn) + '.');
    if (!out.length) out.push(word(st.snaps) + ' ' + plural(st.snaps, 'snap', 'snaps') + '. ' + clockText(used(st)) + ' off the clock.');
    return out.join(' ');
  }
  function nextText(level) { var L = levelOf(level); return 'Next drive: ' + clockText(L.clock * 10) + ', down ' + L.deficit; }
  function introHead(st) { return 'Down ' + (st.them - st.you) + '. ' + clockText(st.clock) + ' left.'; }
  function introSub(st) {
    var to = st.to ? word(st.to) + ' ' + plural(st.to, 'timeout', 'timeouts') + '.' : 'No timeouts.';
    return st.ballOn + ' yards to the end zone. ' + to + ' Only a touchdown wins it.';
  }
  function scoreText(st) { return 'Them ' + st.them + ' · You ' + st.you; }
  /* is a better than b: more drives won in a row, then more time left on the last */
  function better(a, b) { return !b || a.row > b.row || (a.row === b.row && a.left > b.left); }
  function shareText(st, row) {
    return '4th and What · Two-Minute Drill\n' + (won(st) ? 'Touchdown. Won it with ' + clockText(st.clock) + ' left.' : headText(st) + '. ' + subText(st) + '.') +
      '\n' + st.yards + ' yards · ' + st.snaps + ' ' + plural(st.snaps, 'snap', 'snaps') + (row > 1 ? ' · ' + row + ' drives in a row' : '') + '\nhttps://runthe.gg/4th-and-what#play';
  }
  /* the plays a drive can save: each snapped play once, in order (a play
     snapped twice is one play) */
  function savable(st) {
    var seen = {}, out = [];
    st.log.forEach(function (e) { if (e.kind !== 'play' || !e.play) return; var j = JSON.stringify(e.play); if (seen[j]) return; seen[j] = 1; out.push(e); });
    return out;
  }

  var CORE = { CFG: CFG, levelOf: levelOf, snapSeed: snapSeed, newDrive: newDrive, runoff: runoff, atSnap: atSnap, canSpike: canSpike, canTimeout: canTimeout,
    snapped: snapped, spike: spike, timeout: timeout, expire: expire, won: won, outOf: outOf, clockText: clockText, ddText: ddText, spotText: spotText,
    lastOf: lastOf, timedOut: timedOut, lastTag: lastTag, lastLine: lastLine, rowOf: rowOf, isBig: isBig, fourths: fourths, used: used, headText: headText, subText: subText,
    whyText: whyText, nextText: nextText, introHead: introHead, introSub: introSub, scoreText: scoreText, better: better, shareText: shareText, savable: savable };
  if (isNode) { module.exports = CORE; return; }

  /* ================= the page =================
     Call it plays every down (calls.js, the normal hand); flow.js asks this
     file for the snap's seed (seed), whether the clock ran out before the
     snap (blocked), and hands it the result (snapped). The 3D stadium (or
     the pixel one) plays the snap with the game clock running (tick), and
     then it is back to Call it, or the drive card. */
  var A = root.FAW_APP, E = root.FAW_ENGINE, B = root.FAW_BOOK;
  var $ = function (id) { return document.getElementById(id); }, el = A.el;
  var KEY = 'faw_drive', LAST = 'faw_drive_last', BEST = 'faw_drive_best';
  /* a reload on the drill comes back as #drive (the app shows Home for a hash it does not know) */
  var bootHash = location.hash;
  var st = null, active = false, stash = null, filming = false, live0 = 0, liveRes = null, liveSnap = null, shown = null, wasBest = false;
  function load(k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function save(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  st = load(KEY); if (st && st.v !== 1) st = null;
  function track(n, p) { if (root.FAW_EVENTS) root.FAW_EVENTS.track(n, p); }
  function hash() { if (location.hash !== '#drive') history.replaceState(null, '', '#drive'); }
  /* back on Call it inside the drill is the same screen: no new history entry for each snap
     (QA, 2026-12-21: two snaps took three Backs to reach Home) */
  function toCall() { if (A.current() === 'call' && location.hash === '#drive') history.replaceState(null, '', '#call'); A.show('call'); hash(); }

  function fresh(level) { st = newDrive(root.FAW_RNG.freshSeed(), level); st.started = false; save(KEY, st); }
  function apply() {
    A.SC.down = st.down; A.SC.distance = st.distance; A.SC.ballOn = st.ballOn;
    A.SC.level = 'nfl'; A.SC.hash = 'mid'; A.SC.ballX = E.FIELD_W / 2;
  }
  function enter() {
    if (root.FAW_DAILY && root.FAW_DAILY.leave) root.FAW_DAILY.leave();
    if (root.FAW_GO && root.FAW_GO.active()) root.FAW_GO.leave();
    if (!st) fresh(0);
    if (!active) { stash = A.copy(A.SC); active = true; document.body.classList.add('drive'); }
    apply(); A.show('call'); hash();
  }
  /* Home's card: resume the drive, or line up the next one */
  function open() {
    if (st && st.over) { save(LAST, st); fresh(won(st) ? st.level + 1 : 0); }
    enter();
  }
  function leave() {
    if (!active) return;
    active = false; filming = false; liveRes = null;
    document.body.classList.remove('drive', 'drvintro', 'drvfilm');
    if (stash) { Object.keys(stash).forEach(function (k) { A.SC[k] = stash[k]; }); stash = null; }
    if (root.FAW_FLOW && root.FAW_FLOW.refresh) root.FAW_FLOW.refresh();
    $('drvCard').hidden = true;
    renderHome();
  }

  /* ---------- the score bug: them, you, the down, the clock, the timeouts ---------- */
  function bug(box, d, mode, clock) {
    box.textContent = '';
    var L = levelOf(d.level), over = mode === 'over';
    box.appendChild(el('div', { class: 'drvtm' }, [el('i', { class: 'them', text: 'Them' }), el('b', { text: String(d.them) }), el('i', { class: 'you', text: 'You' }), el('b', { text: String(d.you) })]));
    var sub = over ? 'Drive over' : !d.started ? 'Q4 · The last drive' : d.down === 4 ? 'This is the game' : 'Snap ' + (d.log.length + 1) + ' · ' + d.yards + ' yards';
    if (mode === 'snap' && liveSnap) sub = liveSnap.sub;
    var sit = over ? headText(d).replace(/!$/, '') : mode === 'snap' && liveSnap ? liveSnap.sit : ddText(d.down, d.distance, d.ballOn) + ' · ' + spotText(d.ballOn);
    box.appendChild(el('div', { class: 'drvsit' }, [el('b', { text: sit }), el('small', { text: sub })]));
    var run = mode === 'snap' || (mode === 'call' && d.running), pips = el('span', { class: 'drvpips' });
    for (var i = 0; i < L.to; i++) pips.appendChild(el('i', { class: i < d.to ? 'on' : 'off' }));
    var lbl = el('small', {}, run ? [el('span', { class: 'drvtick' }), mode === 'snap' ? 'Live ' : 'Running ', pips] : ['TO ', pips]);
    box.appendChild(el('div', { class: 'drvclk' + (run ? ' run' : '') }, [el('b', { class: 'drvclock', text: clockText(clock != null ? clock : d.clock) }), lbl]));
    box.setAttribute('aria-label', scoreText(d) + '. ' + sit + '. ' + clockText(clock != null ? clock : d.clock) + ' left. ' + d.to + ' ' + (d.to === 1 ? 'timeout' : 'timeouts') + '.');
  }

  /* ---------- Call it, in the drill ---------- */
  function ownPicked() { return !!document.querySelector('#cCards .ccard.own[aria-pressed="true"]'); }
  function render() {
    var on = active && !!st && !st.over;
    ['drvBug', 'drvClock'].forEach(function (id) { $(id).hidden = !on; });
    var intro = on && !st.started;
    document.body.classList.toggle('drvintro', intro);
    $('drvIntro').hidden = !intro;
    if (!on) { $('drvLast').hidden = true; return; }
    bug($('drvBug'), st, 'call');
    if (intro) {
      $('drvHead').textContent = introHead(st);
      $('drvSub').textContent = introSub(st);
      $('drvPrev').hidden = !load(LAST);
      return;
    }
    var e = lastOf(st), to = timedOut(st);
    $('drvLast').hidden = !e && !to;
    if (to) { $('drvLastTag').textContent = 'TO'; $('drvLastTxt').textContent = 'Timeout. The clock is stopped. ' + (st.to ? st.to + ' left.' : 'None left.'); }
    else if (e) { $('drvLastTag').textContent = lastTag(e); $('drvLastTxt').textContent = lastLine(e, st.running); }
    renderClock();
  }
  function renderClock() {
    if (!active || !st || st.over) return;
    var own = ownPicked(), off = runoff(st, own), out = atSnap(st, own) <= 0, h = $('drvHurry');
    h.querySelector('b').textContent = !st.running ? 'Clock stopped' : own ? 'Huddle' : 'Hurry up';
    h.querySelector('small').textContent = !st.running ? 'It starts on the snap.' : out ? clockText(off) + ' off. Not enough time.' : clockText(off) + ' off. ' + (own ? 'Your own call.' : 'No huddle.');
    h.classList.toggle('on', st.running && !own); h.classList.toggle('warn', out);
    var sp = $('drvSpike');
    sp.disabled = !canSpike(st);
    sp.querySelector('small').textContent = st.down === 4 ? 'Not on 4th down.' : !st.running ? 'The clock is stopped.' : clockText(CFG.SPIKE * 10) + ' off. Costs a down.';
    var t = $('drvTO');
    t.disabled = !canTimeout(st);
    t.querySelector('small').textContent = !st.to ? 'None left.' : !st.running ? st.to + ' left.' : 'Stops it. ' + st.to + ' left.';
    /* the runoff would take the last of the clock (QA, 2026-12-21): with a timeout or a spike left,
       Snap it waits for one, so a drive never ends at 0:00 with timeouts in the pocket */
    var save = out && (canTimeout(st) || canSpike(st));
    t.classList.toggle('warn', save && canTimeout(st)); sp.classList.toggle('warn', save && !canTimeout(st));
    if (save) { $('cSnap').disabled = true; $('cSnapTxt').textContent = canTimeout(st) ? 'Call timeout first' : 'Spike it first'; }
    else {
      /* nothing left to stop it: the tap ends the drive, and the button says so (QA, 2026-12-22) */
      var ready = !!document.querySelector('#cCards .ccard[aria-pressed="true"]');
      if (out && st.running) { $('cSnap').disabled = false; $('cSnapTxt').textContent = 'Out of time'; }
      else if (/first$|^Out of time$/.test($('cSnapTxt').textContent)) { $('cSnap').disabled = !ready; $('cSnapTxt').textContent = ready ? 'Snap it' : 'Pick a play'; }
    }
  }
  $('cCards').addEventListener('click', function () { if (active) renderClock(); });
  /* Out of time with no card picked: the tap still ends the drive (a picked card ends it in blocked()) */
  $('cSnap').addEventListener('click', function () {
    if (!active || !st || !st.started || st.over || canTimeout(st) || canSpike(st)) return;
    var own = ownPicked();
    if (st.running && atSnap(st, own) <= 0) blocked(own ? 'own' : 'card');
  });
  $('drvStart').addEventListener('click', function () {
    st.started = true; save(KEY, st); wasBest = false;
    track('drive_start', { level: st.level });
    render();
    /* the field was laid out under the intro: lay it out again now Snap it shows */
    if (root.FAW_CALLS && root.FAW_CALLS.redraw) root.FAW_CALLS.redraw();
  });
  $('drvSpike').addEventListener('click', function () {
    if (!canSpike(st)) return;
    st = spike(st); save(KEY, st);
    if (root.FAW_FEEL) root.FAW_FEEL.play('whistle');
    apply(); toCall();
  });
  $('drvTO').addEventListener('click', function () {
    if (!canTimeout(st)) return;
    st = timeout(st); save(KEY, st);
    if (root.FAW_FEEL) root.FAW_FEEL.play('whistle');
    render();
  });
  $('drvPrev').addEventListener('click', function () { var d = load(LAST); if (d) showCard(d); });

  /* ---------- the snap ---------- */
  /* the intro shows the first snap's look, so the seed is the drive's from the intro on */
  function seed() { return active && st && !st.over ? st.seed : null; }
  function huddleOf(card) { return !card || card === 'own' || card === 'mine'; }
  /* the runoff took the last of the clock before the snap: the drive is over, no snap */
  function blocked(card) {
    if (!active || !st || st.over) return false;
    if (!st.started) return true;
    if (atSnap(st, huddleOf(card)) > 0) return false;
    /* a timeout or a spike would save it: back to Call it, where Snap it says which (QA, 2026-12-21:
       Draw your own snapped from the Studio, past that wait, and the drive ran out with timeouts left) */
    if (canTimeout(st) || canSpike(st)) { A.show('call'); hash(); return true; }
    st = expire(st); finish(); showCard(st);
    return true;
  }
  function heard(res, play, name, card) {
    if (!active || !st || st.over || !st.started) return;
    var huddle = huddleOf(card);
    live0 = atSnap(st, huddle); liveRes = res;
    liveSnap = { n: st.log.length + 1, sub: st.down === 4 ? 'This is the game' : 'Snap ' + (st.log.length + 1) + ' · ' + st.yards + ' yards', dd: st.down === 4 ? '4th down' : ddText(st.down, st.distance, st.ballOn), sit: ddText(st.down, st.distance, st.ballOn) + ' · ' + spotText(st.ballOn), name: short(name) };
    var prev = st;
    st = snapped(st, res, { play: play, name: name, card: card || 'own', huddle: huddle });
    save(KEY, st);
    if (st.over) finish();
    var w = $('drvWBug'); bug(w, st, 'snap', live0);
    $('drvBigT').textContent = clockText(live0);
    $('drvNoteStep').textContent = 'Snap ' + liveSnap.n + ' · ' + liveSnap.dd;
    var off = runoff(prev, huddle);
    $('drvNoteTxt').textContent = liveSnap.name + '. ' + (off ? (huddle ? 'Huddled. ' : 'No huddle. ') + clockText(off) + ' came off before the snap.' : 'The clock started on the snap.');
  }
  /* the game clock while the ball is live: the engine's play time, as it plays */
  function tick(k, res) {
    if (!active || res !== liveRes) return;
    var f = res.frames, end = f.length ? f[f.length - 1].t : res.tEnd;
    var c = Math.max(0, live0 - Math.round(Math.min(res.tEnd, k * end) * 10)), t = clockText(c);
    $('drvBigT').textContent = t;
    var b = document.querySelector('#drvWBug .drvclock'); if (b) b.textContent = t;
  }
  /* the stamp, in the drill's words: the gain and what the clock is doing */
  function stamp(r, big, sub, box) {
    if (!active || r !== liveRes) return;
    var e = lastOf(st); if (!e || e.kind !== 'play') return;
    var td = e.td, cls = td || e.first ? 'win' : 'lose';
    big.textContent = td ? 'Touchdown!' : e.first ? 'First down' : e.outcome === 'interception' ? 'Picked' : e.outcome === 'sack' ? 'Sacked' : e.outcome === 'incomplete' || e.outcome === 'throwaway' ? 'Incomplete' : st.over === 'downs' ? 'Stopped' : gainText(e.yards);
    sub.textContent = td ? 'Wins it with ' + clockText(st.clock) + ' left' : st.over ? subText(st) : clockText(st.clock) + ' left · ' + (st.running ? 'Clock running' : 'Clock stopped');
    box.className = 'stamp ' + (td ? 'td' : cls);
  }
  function done() {
    liveRes = null;
    if (!active) return;
    if (st.over) { showCard(st); return; }
    $('watch').hidden = true; apply(); toCall();
  }
  /* the drive is over: the events, the best, and the drive kept for the card */
  function finish() {
    var b = load(BEST), mine = { row: won(st) ? st.level + 1 : 0, left: st.clock };
    wasBest = won(st) && better(mine, b);
    if (wasBest) save(BEST, { row: mine.row, left: mine.left, at: new Date().toISOString().slice(0, 10) });
    save(KEY, st);
    track('drive_end', { won: won(st), snaps: st.snaps, yards: Math.max(0, st.yards), level: st.level, how: st.over });
    if (A.store && A.store.flush) A.store.flush();
  }

  /* ---------- the drive card ---------- */
  function scOf(e) { var s = A.copy(A.SC); s.down = e.down; s.distance = e.distance; s.ballOn = e.ballOn; s.level = 'nfl'; s.hash = 'mid'; s.ballX = E.FIELD_W / 2; return s; }
  function resOf(e) { return E.run(scOf(e), e.play, e.seed); }
  function showCard(d) {
    shown = d; filming = false; document.body.classList.remove('drvfilm');
    var w = $('watch'); w.hidden = false;
    ['rCard', 'bSkip', 'filmBar', 'bCoach', 'coachRead', 'measure'].forEach(function (id) { $(id).hidden = true; });
    $('cap').textContent = '';
    bug($('drvWBug'), d, 'over');
    var s = $('stamp'); s.className = 'stamp ' + (won(d) ? 'td' : 'lose'); s.hidden = false;
    $('stampBig').textContent = headText(d); $('stampSub').textContent = subText(d);
    $('drvStep').textContent = 'The drive · ' + scoreText(d);
    $('drvYds').textContent = String(d.yards); $('drvSnaps').textContent = String(d.snaps); $('drvUsed').textContent = clockText(used(d));
    var box = $('drvRows'); box.textContent = '';
    d.log.forEach(function (e, i) {
      var r = rowOf(e);
      box.appendChild(el('div', { class: 'drvrow' + (r.big ? ' big' : '') }, [
        el('em', { text: r.dd }), el('span', { text: r.what }), el('i', { class: r.gain.charAt(0) === '+' ? 'g' : r.gain.charAt(0) === '-' ? 'l' : '', text: r.gain }), el('i', { text: r.clock }),
        r.film ? el('button', { type: 'button', class: 'drvb', 'data-i': String(i), 'aria-label': 'Watch the film of snap ' + (i + 1), text: 'Film', on: { click: function () { film(d, e); } } }) : el('b'),
        r.film ? el('button', { type: 'button', class: 'drvb sv', 'aria-label': 'Save snap ' + (i + 1) + ' to a playbook', text: 'Save', on: { click: function () { saveOne(e); } } }) : el('b')
      ]));
    });
    $('drvWhy').textContent = whyText(d);
    var cur = d === st;
    $('drvNext').querySelector('span').textContent = !cur ? 'Back' : won(d) ? nextText(d.level + 1) : 'New drive';
    $('drvBest').hidden = !(cur && wasBest && won(d));
    if (cur && wasBest && won(d)) $('drvBest').textContent = 'New best: ' + (d.level + 1) + (d.level ? ' drives in a row' : ' drive won');
    var any = savable(d).length;
    $('drvFilm').disabled = !any; $('drvSaveAll').disabled = !any; $('drvAll').hidden = true;
    $('drvSaveAll').textContent = any ? 'Save all ' + any + ' ' + (any === 1 ? 'play' : 'plays') : 'Save all';
    $('drvToast').hidden = true;
    $('drvCard').hidden = false;
  }
  function film(d, e) {
    if (root.FAW_3D && root.FAW_3D.pending()) { root.FAW_3D.ready(function () { if (active && !$('drvCard').hidden) film(d, e); }); return; }
    var r = resOf(e);
    filming = true; document.body.classList.add('drvfilm');
    $('drvCard').hidden = true; $('stamp').hidden = true;
    var brk = function () { filming = false; document.body.classList.remove('drvfilm'); $('watch').hidden = true; A.show('replay'); root.FAW_GAME.load(r, e.play); };
    /* without WebGL the film is the pixel stadium again, then back to the card */
    var D3 = root.FAW_LIVE3D;
    if (D3 && D3.ok()) A.film(r, { play: e.play, breakdown: brk });
    else A.watch3d(r, function () { showCard(d); }, { play: e.play, kind: 'cards' });
  }
  $('bClose3d').addEventListener('click', function () {
    if (!active) return;
    if (filming) { var d = shown; setTimeout(function () { showCard(d); }, 0); return; }
    /* closed mid snap: the drive goes on from where the engine says it ended */
    if (liveRes) setTimeout(done, 0);
    else if (!$('drvCard').hidden) { $('drvCard').hidden = true; if (shown === st && st.over) A.show('home'); }
  });
  function saveOne(e) {
    A.saveDialog(A.copy(e.play), { name: nameOf(e), distance: e.distance, tag: A.tagOf(e.play), done: function (bk, entry) {
      if (e.callKey) { B.countSnap(entry, Math.min(e.distance, e.ballOn), e.callKey, e.win, 'nfl'); A.store.putStats(bk); }
      A.toast('drvToast', 'Saved to ' + bk.name + '.');
      track('save', { kind: 'play' });
    } });
  }
  /* SAVE ALL (the owner, 2026-12-10): every play of the drive to one playbook,
     each once, none that is in it already */
  $('drvSaveAll').addEventListener('click', function () {
    var list = savable(shown || st); if (!list.length) return;
    if (!A.signedIn()) { A.saveDialog(A.copy(list[0].play), { name: nameOf(list[0]), distance: list[0].distance }); return; }
    A.openStore().then(function () {
      var books = A.store.books();
      A.fill($('drvAllBook'), books.map(function (b) { return [b.id, b.name]; }).concat([['__new', 'A new playbook']]), books[0] ? books[0].id : '__new');
      $('drvAll').hidden = false;
    });
  });
  $('drvAllGo').addEventListener('click', function () {
    var d = shown || st, list = savable(d), v = $('drvAllBook').value;
    var b = v === '__new' ? A.store.put(B.newBook('My playbook')) : A.store.book(v);
    if (!b) return;
    var have = {}, n = 0, skip = 0;
    b.plays.forEach(function (p) { have[JSON.stringify(p.play)] = 1; });
    list.forEach(function (e) {
      if (have[JSON.stringify(e.play)]) { skip++; return; }
      var entry = B.newPlay(b, e.play, { distance: e.distance, name: nameOf(e), tag: A.tagOf(e.play) });
      if (e.callKey) B.countSnap(entry, Math.min(e.distance, e.ballOn), e.callKey, e.win, 'nfl');
      b.plays.push(entry); n++;
    });
    if (n) A.store.put(b);
    $('drvAll').hidden = true;
    A.toast('drvToast', n ? 'Saved ' + n + ' ' + (n === 1 ? 'play' : 'plays') + ' to ' + b.name + '.' + (skip ? ' ' + skip + ' already in it.' : '') : 'They are all in ' + b.name + ' already.');
    if (n) track('save', { kind: 'drive' });
  });
  $('drvAllNo').addEventListener('click', function () { $('drvAll').hidden = true; });
  $('drvNext').addEventListener('click', function () {
    var d = shown;
    if (d !== st) { $('drvCard').hidden = true; $('watch').hidden = true; return; }
    save(LAST, st); fresh(won(d) ? d.level + 1 : 0);
    $('drvCard').hidden = true; $('watch').hidden = true;
    enter();
  });
  $('drvFilm').addEventListener('click', function () {
    var d = shown || st, l = d.log.filter(function (e) { return e.kind === 'play' && e.play; });
    if (l.length) film(d, l[l.length - 1]);
  });
  $('drvShare').addEventListener('click', function () {
    var d = shown || st, t = shareText(d, won(d) ? d.level + 1 : 0);
    track('share', { kind: 'drive' });
    if (navigator.share) navigator.share({ text: t }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { A.toast('drvToast', 'Copied. Paste it anywhere.'); });
  });

  /* ---------- Home ---------- */
  function renderHome() {
    var t = $('hDriveT'); if (!t) return;
    var live = st && st.started && !st.over, b = load(BEST), L = levelOf(0);
    t.textContent = live ? 'Resume drive' : 'Two-Minute Drill';
    /* the card's scoreboard shows the clock the drive really starts with (QA, 2026-12-21: it said 2:00) */
    if ($('hDriveClk')) $('hDriveClk').textContent = clockText((live ? st.clock : L.clock * 10));
    $('hDriveSub').textContent = live ? ddText(st.down, st.distance, st.ballOn) + ' · ' + spotText(st.ballOn) + ' · ' + clockText(st.clock) + ' left.'
      : b && b.row ? 'Best: ' + b.row + (b.row === 1 ? ' drive won.' : ' drives in a row.') : 'Down ' + L.deficit + '. ' + clockText(L.clock * 10) + ' left. Only a touchdown wins it.';
  }
  $('hDrive').addEventListener('click', open);
  A.on('home', renderHome);
  A.on('call', render);
  ['play', 'home', 'daily', 'trivia', 'books', 'learn', 'test', 'print', 'coach'].forEach(function (v) { A.on(v, leave); });
  renderHome();
  window.addEventListener('DOMContentLoaded', function () {
    if (bootHash !== '#drive' || !st) return;
    enter();
    if (st.over) showCard(st);
  });

  root.FAW_DRIVE = { active: function () { return active; }, drive: function () { return st; }, seed: seed, blocked: blocked, snapped: heard, tick: tick, stamp: stamp, done: done,
    open: open, enter: enter, leave: leave, card: function () { return shown; }, core: CORE };
})(typeof window !== 'undefined' ? window : this);
