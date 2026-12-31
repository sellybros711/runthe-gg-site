/* Floor General: the screens. Five plays a day, graded on the read.
 *
 * window.FG_UI: open(), card(day row, day) and _state() for the check. The
 * rules, the deal and the score are engine.js, the plays plays.js, the court
 * court.js, the account and the board's server account.js.
 *
 * THE FLOW: the door (the day, five empty marks, Start), then five times over a
 * short brief, the play, and the breakdown, then the result. Nothing here opens
 * by itself, and "How it's graded" is a button.
 *
 * THE FILM ROOM (shelf, film, reveal) is the real games of real.js, behind its own
 * button on the door and the result. One is a brief, the play and the breakdown like
 * any other, then what really happened. S.film is the one that is open. The first
 * answer to each sets its grade and its points, and it never touches the day, the
 * streak or the board. A replay can pick up a mark he is missing and never a point:
 * a filled mark is from the first answer, an outlined one is from a replay.
 *
 * NO TIME BACK. What a read has used of its clock is kept as it runs (keep), so a
 * reload or the X comes back to the same clock and never a fresh one.
 *
 * ONE RUN A DAY. An answer is saved the moment it is given, before you see how
 * it went, so a reload never buys a second look. A finished day opens on its
 * result, and running it back is practice: it files nothing.
 */
(function(){
'use strict';
var FG = window.FG, COURT = window.FG_COURT, ov = document.getElementById('app');
if (!FG || !ov || !window.FG_ACCOUNT) return;
var API_VERSION = 1, URL_HERE = 'https://runthe.gg/floor-general/';
var esc = window.RTF_UTIL ? window.RTF_UTIL.esc : function(s){ return String(s == null ? '' : s); };
var REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches);
var SND = function(){ return window.RTF_SOUND || { cue: function(){}, on: function(){ return false; }, setOn: function(){} }; };

/* ─── the record: this player's own, on this device and his account (account.js) ─── */
var ACCT = window.FG_ACCOUNT;
function load(){ return ACCT.load(); }
function save(st){ ACCT.save(st); }

/* ─── the shell ────────────────────────────────────────────────────────── */
var S = null, live = null, raf = 0;
/* S: { day, practice, i, picks, screen, sc, last } */
function open(){
  drop();
  cssOnce();
  S = { day: FG.dayOf(), practice: false, i: 0, picks: [] };
  var d = FG.today(load(), S.day);
  S.seen = seen();
  if (d.done) result(d); else door(d);
}
/* The account answers after the page is up, a second device's day comes in, or
   midnight goes by with the page open. The day is drawn again only when what it
   says has changed, and never while a play or a breakdown is on. */
function seen(){ return [FG.dayOf(), ACCT.signedIn(), ACCT.name(), FG.stable(load())].join('|'); }
function again(){
  if (!S || S.practice || ['door', 'result', 'board', 'shelf'].indexOf(S.screen) < 0) return;
  if (S.seen === seen()) return;
  if (S.screen === 'board') { S.seen = seen(); return board(S.tab); }
  if (S.screen === 'shelf') return shelf();
  open();
}
ACCT.on(again);
document.addEventListener('visibilitychange', function(){ if (document.hidden) keep(); else again(); });
window.addEventListener('pagehide', function(){ keep(); });
/* the clock this read has used, on the page hiding, the page going, the X, and
   every quarter second in between for a phone that kills the page with no word */
function keep(){
  if (!live || !S || !S.sc || S.practice || live.st.phase !== 'read') return;
  if (S.film) ACCT.holdFilm(S.sc.id, live.st.readT * 1000); else ACCT.hold(S.day, S.sc.id, live.st.readT * 1000);
}
/* a man's own number is his pass on a keyboard, the same on every play */
window.addEventListener('keydown', function(e){
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !live || live.st.phase !== 'read' || !/^[1-4]$/.test(e.key)) return;
  S.sc.o.forEach(function(o, i){ if (o.k === 'pass' && o.to === +e.key) { e.preventDefault(); live.st.spec.pick = i; } });
});
/* the way out of anything, back to the day, or to the shelf from a real game */
function close(){ if (S && S.film) shelf(); else open(); }
document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && S && S.screen !== 'play' && S.screen !== 'door') close(); });
function drop(){ keep(); cancelAnimationFrame(raf); raf = 0; if (live) { var l = live; live = null; l.stop(); } }
var X = function(){ return '<button type="button" class="fg-x" aria-label="Close"><svg viewBox="0 0 9 9" aria-hidden="true"><path d="M1 1h2v1h1v1h1V2h1V1h2v2H7v1H6v1h1v1h1v2H6V7H5V6H4v1H3v1H1V6h1V5h1V4H2V3H1z"/></svg></button>'; };
function page(screen, html, still){
  S.screen = screen;
  ov.setAttribute('data-screen', screen);
  ov.innerHTML = '';
  document.documentElement.scrollTop = 0;
  if (still) { still.setAttribute('aria-hidden', 'true'); ov.appendChild(still); }
  var b = document.createElement('div'); b.className = 'fg-pg fg-' + screen; b.innerHTML = html;
  ov.appendChild(b);
  var x = ov.querySelector('.fg-x'); if (x) x.onclick = close;
  var go = ov.querySelector('[data-first]'); if (go) try { go.focus({ preventScroll: true }); } catch (e) {}
  return b;
}
function marks(picks, n, now){
  var h = '';
  for (var i = 0; i < n; i++) { var g = picks[i] ? FG.gradeOf(picks[i]) : ''; h += '<i class="fg-m ' + (g ? 'g-' + g : i === now ? 'now' : '') + '"' + (g ? ' role="img" aria-label="' + FG.GRADE_WORD[g] + '"' : '') + '>' + (g ? GLYPH[g] : i + 1) + '</i>'; }
  return '<div class="fg-marks">' + h + '</div>';
}
/* a shape as well as a colour, so the row reads without either */
var GLYPH = { best: '<svg viewBox="0 0 9 9"><path d="M1 4h2v2h1V5h1V4h1V3h1V2h1v2H7v1H6v1H5v1H4v1H3V7H2V6H1z"/></svg>', fine: '<svg viewBox="0 0 9 9"><path d="M1 4h7v2H1z"/></svg>', poor: '<svg viewBox="0 0 9 9"><path d="M4 1h2v5H4zM4 7h2v1H4z"/></svg>', bad: '<svg viewBox="0 0 9 9"><path d="M1 1h2v1h1v1h1V2h1V1h2v2H7v1H6v1h1v1h1v2H6V7H5V6H4v1H3v1H1V6h1V5h1V4H2V3H1z"/></svg>', late: '<svg viewBox="0 0 9 9"><path d="M2 1h5v2H6v1H5v1h1v1h1v2H2V6h1V5h1V4H3V3H2z"/></svg>' };
/* history: a star, for making the call the real man made */
var STAR = '<svg viewBox="0 0 9 9"><path d="M4 0h1v3h4v1H8v1H7v1h1v3H7V8H6V7H3v1H2v1H1V6h1V5H1V4H0V3h4z"/></svg>';
function left(ms){ var m = Math.max(1, Math.ceil(ms / 60000)), h = Math.floor(m / 60); return h ? h + 'h ' + (m % 60) + 'm' : m + 'm'; }
function plural(n, w){ return n + ' ' + w + (n === 1 ? '' : 's'); }
/* how it's graded, every number off the engine */
function rules(){
  return '<details class="fg-how"><summary>How it\'s graded</summary><div>'
    + '<p>You get graded on the read, not the shot. A great pass that rims out is still a great pass.</p>'
    + '<ul>' + FG.GRADES.map(function(g){ return '<li><i class="fg-m g-' + g + '">' + GLYPH[g] + '</i><b>' + FG.GRADE_WORD[g] + '</b><span>' + FG.READ[g] + ' points</span></li>'; }).join('') + '</ul>'
    + '<p>Good reads made fast are worth up to ' + FG.SPEED + ' more. Make no call and you get ' + FG.READ.late + '. Holding the ball is a call too, so press it.</p>'
    + '<p>Point the stick at a man and press Pass. Drive, Shoot and the rest are on the buttons. Or just tap the man.</p></div></details>';
}

/* off until it is switched on, and remembered (hoops/sound.js) */
function sound(){ return '<button type="button" class="fg-snd" data-snd aria-pressed="' + SND().on() + '">Sound ' + (SND().on() ? 'on' : 'off') + '</button>'; }
function wireSound(){ var b = ov.querySelector('[data-snd]'); if (b) b.onclick = function(){ SND().setOn(!SND().on()); b.textContent = 'Sound ' + (SND().on() ? 'on' : 'off'); b.setAttribute('aria-pressed', String(SND().on())); }; }
function legal(){ return '<p class="fg-legal"><button type="button" data-acct>' + (ACCT.signedIn() ? esc(ACCT.name() || 'Your account') : 'Sign in') + '</button><a href="/">More games</a><a href="/privacy.html">Privacy</a><a href="/terms.html">Terms</a></p>'; }
function wireFoot(){
  each('[data-acct]', signIn); each('[data-board]', function(){ board('today'); }); each('[data-film]', shelf);
}
function more(){ return '<div class="fg-two"><button type="button" class="fg-b sec" data-board>Leaderboard</button>' + (FG.REAL.length ? '<button type="button" class="fg-b sec" data-film>Film Room</button>' : '') + '</div>'; }
function each(q, f){ [].forEach.call(ov.querySelectorAll(q), function(b){ b.onclick = f; }); }
/* the site's own sheet, on a press and only then */
function signIn(e){ if (!ACCT.signIn()) { var b = e && e.currentTarget, t = b && b.textContent; if (b) { b.textContent = 'Accounts are offline'; setTimeout(function(){ b.textContent = t; }, 1800); } } }

/* ─── the door ─────────────────────────────────────────────────────────── */
function door(d){
  var run = FG.streak(load(), S.day), n = d.p.length;
  S.picks = d.p.slice(); S.i = n;
  page('door', '<div class="fg-top"><span class="fg-no">#' + FG.numberOf(S.day) + ' · Every day</span>' + sound() + '</div>'
    + '<div class="fg-mid"><h1 class="fg-h">Floor General</h1><p class="fg-lead">You\'ve got the ball. Read the floor. Make the right play.</p>'
    + marks(d.p, d.set.length, n)
    + '<p class="fg-sub">' + plural(d.set.length, 'play') + '. One shot a day. Same ones for everybody.</p>'
    + (run.cur ? '<p class="fg-run">' + plural(run.cur, 'day') + ' straight</p>' : '')
    + '</div><div class="fg-foot"><button type="button" class="fg-b" data-first data-go>' + (n ? 'Keep going' : 'Start') + '</button>' + more() + rules() + legal() + '</div>');
  /* a door left open past midnight opens on the new day */
  ov.querySelector('[data-go]').onclick = function(){ if (!n && FG.dayOf() !== S.day) return open(); brief(); };
  wireSound(); wireFoot();
}

/* ─── a play: the brief, the court, the breakdown ──────────────────────── */
function setNow(){ return S.film ? [S.film] : S.practice ? S.set : FG.today(load(), S.day).set; }
function brief(){
  var set = setNow(), sc = S.sc = FG.byId(set[S.i]);
  if (!sc) { S.i++; return S.i < set.length ? brief() : close(); }
  var used = S.practice ? 0 : S.film ? ACCT.heldFilm(sc.id) : ACCT.held(S.day, sc.id);
  var o = { used: used, think: FG.thinkOf(sc, REDUCED), onPick: picked };
  /* a real one is never mirrored: some of where they stood is on record */
  if (S.film) o.flip = 1;
  S.spec = FG.specFor(sc, S.day, o);
  if (COURT) COURT.warm(S.spec, kitsNow());
  if (S.still) S.still.style.transform = '';
  if (S.film) return filmBrief(sc, used);
  page('brief', '<div class="fg-top"><span class="fg-no">' + (S.practice ? 'Practice' : 'Play ' + (S.i + 1) + ' of ' + set.length) + '</span>' + X() + '</div>'
    + '<div class="fg-mid">' + marks(S.picks, set.length, S.i)
    + '<div class="fg-sit"><span>' + esc(FG.bugWord(sc)) + '</span><b>' + clockOf(sc) + '</b></div>'
    + '<p class="fg-lead">' + esc(FG.say(sc, sc.b)) + '</p>' + (used ? '<p class="fg-sub">You already started this one. Your clock picks up where it was.</p>' : '') + '</div>'
    + '<div class="fg-foot"><button type="button" class="fg-b" data-first data-go>Play it</button></div>', S.still);
  ov.querySelector('[data-go]').onclick = run;
}
/* the clock as a scoreboard has it, tenths and all when the record has them */
function clockOf(sc){ return ':' + (sc.clock < 10 ? '0' : '') + sc.clock; }
function kitsNow(){ return S.film ? COURT.realKits(S.sc) : COURT.kits(S.day); }

/* ─── the Film Room ────────────────────────────────────────────────────── */
var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function dateOf(sc){ var p = sc.d8.split('-'); return MONTHS[+p[1] - 1] + ' ' + +p[2] + ', ' + p[0]; }
function scoreLine(sc, s){ return sc.mine.city + ' ' + s[0] + ', ' + sc.them.city + ' ' + s[1]; }
/* the last name, for the row beside yours */
function lastOf(sc){ return sc.who.split(' ').pop(); }
function shelf(){
  drop();
  S = { day: FG.dayOf(), practice: false, film: null, i: 0, picks: [], seen: seen() };
  var st = load(), n = FG.filmOf(st);
  page('shelf', '<div class="fg-top"><h2 class="fg-h sm">Film Room</h2>' + X() + '</div>'
    + '<p class="fg-lead">Real games. Real spots. You\'ve got the ball.</p>'
    + '<p class="fg-sub">' + (n.seen ? n.seen + ' of ' + n.of + ' played. ' + plural(n.pts, 'point') + '.' : plural(n.of, 'possession') + '. Play any of them, any time.') + '</p>'
    + '<ul class="fg-key"><li>' + bestMark('first') + '<span><b>Best read</b> ' + n.best + ' of ' + n.of + '</span></li><li>' + histMark('first') + '<span><b>Made history</b> ' + n.history + ' of ' + n.of + '</span></li></ul>'
    + '<p class="fg-sub">Make the same call the real man made and that\'s history. It\'s worth ' + FG.HISTORY + ' points, even when it wasn\'t the best read. Your first answer sets your points. A replay can still pick up a mark.</p>'
    + '<ul class="fg-reel">' + FG.REAL.map(function(sc){
      var m = FG.marksOf(st, sc.id), g = m.first == null || m.best ? '' : FG.gradeOf([sc.id, m.first]);
      return '<li><button type="button" data-scene="' + sc.id + '">' + (g ? '<i class="fg-m g-' + g + '" role="img" aria-label="' + FG.GRADE_WORD[g] + '">' + GLYPH[g] + '</i>' : bestMark(m.best)) + histMark(m.history) + '<span><b>' + esc(sc.who) + '</b><u>' + esc(sc.gm) + '</u></span><em style="background:' + sc.mine.c1 + ';box-shadow:inset 0 -3px 0 0 ' + sc.mine.c2 + '">' + sc.mine.k + '</em></button></li>';
    }).join('') + '</ul>'
    + '<div class="fg-foot"><p class="fg-sub">The games, scores and big plays are real. Nobody wrote down where all ten men stood, so we filled that in. None of this counts for the day or the leaderboard.</p>'
    + '<button type="button" class="fg-b" data-first data-back>Back to today</button></div>');
  each('[data-scene]', function(e){ film(e.currentTarget.getAttribute('data-scene')); });
  each('[data-back]', open);
  /* back where he was on the list */
  var at = ov.querySelector('[data-scene="' + shelfAt + '"]'); if (at) { at.scrollIntoView({ block: 'center' }); at.focus({ preventScroll: true }); }
}
var shelfAt = null;
/* the two marks: filled on the first answer, outlined on a replay, faint until he has it */
function markOf(kind, how, svg, word){ return '<i class="fg-m fg-got-' + (how || 'no') + ' g-' + kind + '" role="img" aria-label="' + word + (how === 'replay' ? ', on a replay' : how ? '' : ', not yet') + '">' + svg + '</i>'; }
function bestMark(how){ return markOf('best', how, GLYPH.best, 'Best read'); }
function histMark(how){ return markOf('hist', how, STAR, 'Made history'); }
/* what a replay is still good for */
function missing(m){ var w = [m.best ? '' : 'best read', m.history ? '' : 'history'].filter(Boolean); return w.length ? 'You can still pick up the ' + w.join(' and ') + ' mark' + (w.length > 1 ? 's' : '') + '.' : ''; }
function film(id){
  var had = load().film[id];
  shelfAt = id;
  S = { day: FG.dayOf(), film: id, practice: !!had, i: 0, picks: [], sc: null };
  brief();
}
function filmBrief(sc, used){
  var had = load().film[sc.id];
  page('brief', '<div class="fg-top"><span class="fg-no">Film Room</span>' + X() + '</div>'
    + '<div class="fg-mid"><h2 class="fg-h sm">' + esc(sc.gm) + '</h2><p class="fg-sub">' + esc(sc.at[0]) + '<br>' + dateOf(sc) + '</p>'
    + '<p class="fg-lead">You\'re ' + esc(sc.who) + '.</p>'
    + '<div class="fg-sit"><span>' + esc(FG.bugWord(sc)) + '</span><b>' + clockOf(sc) + '</b></div>'
    + '<p class="fg-sub">' + esc(sc.q) + (sc.ck === 'near' ? ', about ' : ', ') + sc.clock + ' seconds left<br>' + esc(scoreLine(sc, sc.s)) + '</p>'
    + '<p class="fg-lead">' + esc(FG.say(sc, sc.b)) + '</p>'
    + (had ? '<p class="fg-sub">You\'ve seen how this one ends. Your first answer stands. ' + missing(FG.marksOf(load(), sc.id)) + '</p>' : used ? '<p class="fg-sub">You already started this one. Your clock picks up where it was.</p>' : '') + '</div>'
    + '<div class="fg-foot"><button type="button" class="fg-b" data-first data-go>' + (had ? 'Run it back' : 'Play it') + '</button>' + (had ? '<button type="button" class="fg-b sec" data-tell>What happened</button>' : '') + '</div>', S.still);
  ov.querySelector('[data-go]').onclick = run;
  each('[data-tell]', function(){ S.last = [sc.id, had[0], had[1], had[2]]; S.told = true; reveal(); });
}
/* WHAT REALLY HAPPENED, after the grade and never before it: your call beside his,
   then the record. */
function reveal(){
  var sc = S.sc, pick = S.last, g = FG.gradeOf(pick), his = sc.o[sc.did];
  var row = function(who, g2, t, you){ return '<li class="' + (you ? 'you' : '') + '"><i class="fg-m g-' + g2 + '">' + GLYPH[g2] + '</i><span>' + esc(t) + '</span><em>' + esc(who) + '</em></li>'; };
  var mine = FG.marksOf(load(), sc.id), hist = FG.madeHistory(sc, pick[1]), first = !S.practice || S.told;
  var next = FG.REAL.filter(function(r){ return !load().film[r.id]; })[0];
  page('break', '<div class="fg-sheet fg-tell"><p class="fg-no">What happened</p><h3>' + esc(sc.gm) + '</h3><p class="fg-sub">' + dateOf(sc) + ', ' + esc(sc.at[0]) + '<br>Final: ' + esc(scoreLine(sc, sc.fin)) + (sc.ot ? ' (overtime)' : '') + '</p>'
    + '<p class="fg-why">' + esc(FG.say(sc, sc.real)) + '</p>'
    + '<ul class="fg-opts">' + row('You', g, pick[1] < 0 ? 'No call' : sc.o[pick[1]].t, true) + row(lastOf(sc), his.g, his.t) + '</ul>'
    /* only when your call is his */
    + (hist ? '<div class="fg-hist">' + histMark(first ? 'first' : mine.history) + '<span><b>Made history</b>Same call ' + esc(lastOf(sc)) + ' made.' + (g === 'best' ? ' Best read too.' : ' The read is still ' + FG.GRADE_WORD[g] + '.') + (first ? '' : ' No points on a replay.') + '</span>' + (first ? '<em>+' + FG.HISTORY + '</em>' : '') + '</div>' : '')
    + (missing(mine) ? '<p class="fg-sub fg-miss">' + missing(mine) + '</p>' : '')
    + '<button type="button" class="fg-b" data-first data-go>' + (next ? 'Next one' : 'Back to the Film Room') + '</button>' + (next ? '<button type="button" class="fg-b sec" data-shelf>Film Room</button>' : '') + '</div>', S.still);
  lift();
  S.screen = 'reveal';
  ov.querySelector('[data-go]').onclick = function(){ if (next) film(next.id); else shelf(); };
  each('[data-shelf]', shelf);
}

var ending = false, keptAt = 0;
function run(){
  drop();
  ending = false; S.last = null; S.screen = 'play';
  ov.setAttribute('data-screen', 'play');
  ov.innerHTML = '<div class="fg-court"></div><div class="fg-read" hidden><b>Make the call</b><span><i></i></span></div><div class="fg-tags"></div><div class="fg-call" aria-live="polite"></div>' + X();
  ov.querySelector('.fg-x').onclick = close;
  if (!COURT || !COURT.ok()) return page('door', '<div class="fg-mid"><p class="fg-lead">The court didn\'t load. Check your connection and try again.</p></div><div class="fg-foot"><button type="button" class="fg-b" data-first onclick="location.reload()">Try again</button></div>');
  var sc = S.sc;
  live = COURT.play(ov.querySelector('.fg-court'), S.spec, kitsNow(), S.film ? 'Film Room · ' + sc.d8.slice(0, 4) : (S.practice ? 'Practice' : (S.i + 1) + ' of ' + setNow().length) + ' · ' + FG.CATS[sc.c], function(){ live = null; breakdown(); });
  live.root.classList.add('fg-wait');
  tags(sc);
  raf = requestAnimationFrame(watch);
}
/* the men you can throw it to wear their names, and a tap on one is the pass */
function tags(sc){
  var box = ov.querySelector('.fg-tags');
  sc.o.forEach(function(o, i){
    if (o.k !== 'pass') return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'fg-tag'; b.hidden = true; b.setAttribute('data-to', o.to); b.setAttribute('aria-label', 'Pass: ' + o.tag); b.innerHTML = '<span data-key="' + o.to + '">' + esc(o.tag) + '</span>';
    b.addEventListener('pointerdown', function(e){ e.preventDefault(); e.stopPropagation(); if (live && live.st.phase === 'read') live.st.spec.pick = i; });
    b.addEventListener('click', function(e){ e.stopPropagation(); if (live && live.st.phase === 'read') live.st.spec.pick = i; });
    box.appendChild(b);
  });
}
var placedAt = 0, TAGH = 38;
function place(st){
  var els = [].slice.call(ov.querySelectorAll('.fg-tag')), h = COURT.heads(live, els.map(function(e){ return +e.getAttribute('data-to'); })), W = ov.clientWidth, top = 104, done = [];
  els.forEach(function(e){
    var i = +e.getAttribute('data-to'), p = h[i];
    e.hidden = false; e.classList.toggle('on', st.aim === i);
    if (!p) { e.style.left = W / 2 + 'px'; e.style.top = top + 'px'; return; }
    var w = e.offsetWidth / 2 + 6, x = Math.max(w, Math.min(W - w, p.x)), y = Math.max(top, p.y - 6);
    /* a man off the picture is named at the edge he is past */
    if (p.off) x = p.off < 0 ? w : W - w;
    /* two names never sit on each other */
    done.forEach(function(q){ if (Math.abs(q.x - x) < q.w + w && Math.abs(q.y - y) < TAGH) y = q.y + (y >= q.y ? TAGH : -TAGH) < top ? q.y + TAGH : q.y + (y >= q.y ? TAGH : -TAGH); });
    done.push({ x: x, y: y, w: w });
    e.style.left = Math.round(x) + 'px'; e.style.top = Math.round(y) + 'px'; e.setAttribute('data-off', p.off);
  });
}
var OVER = { 'new': ['Pulled it out', 'New set'], foul: ['Foul. Two shots.'], foul0: ['They foul. Start over.'] };
function watch(now){
  if (!live) return;
  raf = requestAnimationFrame(watch);
  var st = live.st, R = ov.querySelector('.fg-read'), reading = st.phase === 'read';
  live.root.classList.toggle('fg-wait', st.phase === 'lead');
  live.root.classList.toggle('fg-over', !!st.over);
  ov.classList.toggle('fg-reading', reading);
  ov.classList.toggle('fg-desk', live.root.classList.contains('desk'));
  /* once you have called it, only the button you called with stays lit */
  if (st.act && !live.root.classList.contains('fg-went')) { var mine = live.root.querySelector({ pass: '.ps-pass', shoot: '.ps-shoot', drive: '[data-mv="burst"]', hold: '[data-mv="hold"]' }[st.act.k] || '.none'); if (mine) mine.classList.add('fg-mine'); live.root.classList.add('fg-went'); }
  if (reading) {
    if (R.hidden) { R.hidden = false; SND().cue('squeak'); }
    var u = Math.max(0, 1 - st.readT / st.think);
    R.querySelector('i').style.transform = 'scaleX(' + u.toFixed(3) + ')'; R.classList.toggle('hot', u < 0.34);
    if (now - keptAt > 250) { keptAt = now; keep(); }
    if (now - placedAt > 60) { placedAt = now; place(st); }
  } else if (!R.hidden) { R.hidden = true; ov.querySelector('.fg-tags').innerHTML = ''; if (st.choice != null && st.choice < 0) call('Too slow', true); }
  if (st.over && !st.over.said) { st.over.said = 1; call(st.over.how === 'foul0' ? OVER.foul0[0] : (OVER[st.over.how] || OVER['new'])[st.act.k === 'hold' && st.act.e === 'new' ? 0 : (OVER[st.over.how] || []).length - 1], false); if (st.over.how !== 'new') SND().cue('whistle'); }
  /* the painter has shown its shot and its replay, or there was no shot to show */
  if (!ending && (live.phase() === 'end' || (st.over && st.over.t > 1.1))) { ending = true; breakdown(); }
}
function call(t, bad){ var c = ov.querySelector('.fg-call'); if (!c) return; c.className = 'fg-call' + (bad ? ' b' : ''); c.textContent = t; if (bad) setTimeout(function(){ if (c.textContent === t) c.textContent = ''; }, 900); }

/* the answer, the instant it is given */
function picked(i, ms){
  /* the picture under the breakdown is the floor he was reading, not where the ball ended up */
  S.still = COURT.still(live); S.band = COURT.band(live);
  var id = S.sc.id, think = S.spec.think, r;
  if (S.practice) { var g = i < 0 ? 'late' : S.sc.o[i].g; S.last = [id, i, ms, S.film ? FG.realPoints(S.sc, i, ms, think) : FG.points(g, ms, think)]; S.picks.push(S.last); if (S.film) { r = FG.replayReal(load(), id, i); if (r.got) save(r.st); } return; }
  if (S.film) { r = FG.fileReal(load(), id, i, ms, think); if (!r.err) save(r.st); var f = r.st.film[id] || [i, ms, 0]; S.last = [id, i, ms, r.err ? 0 : f[2]]; return; }
  r = FG.file(load(), S.day, id, i, ms, think);
  /* another device finished this day while this one was playing: its answers stand */
  if (r.err) { S.last = [id, i, ms, 0]; S.stale = true; return; }
  save(r.st);
  if (r.day.done) ACCT.post(S.day);
  S.picks = r.day.p.slice(); S.last = S.picks[S.picks.length - 1];
}
function breakdown(){
  if (!S || !S.last) return;
  var st = live ? live.st : null, e = st && st.end, res = live && live.result ? live.result() : null, shot = e && e.kind === 'shot';
  drop();
  var sc = S.sc, pick = S.last, g = FG.gradeOf(pick), set = setNow(), last = S.i >= set.length - 1, bi = FG.bestOf(sc);
  var fell = shot && res ? (res.made ? (g === 'best' ? 'And it dropped.' : 'It dropped anyway.') : g === 'best' ? 'It didn\'t fall. Still the right read.' : g === 'fine' ? 'It didn\'t fall.' : '') : '';
  var said = pick[1] < 0 ? FG.lateLine(sc) : FG.say(sc, sc.o[pick[1]].w);
  page('break', '<p class="fg-when">' + (pick[1] < 0 ? 'When time ran out' : 'When you made the call') + '</p><div class="fg-sheet"><div class="fg-grade g-' + g + '"><i class="fg-m g-' + g + '">' + GLYPH[g] + '</i><b>' + FG.GRADE_WORD[g] + '</b><span>+' + pick[3] + '</span></div>'
    + '<h3>' + esc(sc.n) + '</h3><p class="fg-said">' + esc(said) + (fell ? ' <em>' + fell + '</em>' : '') + '</p>'
    + '<p class="fg-why"><b>The read</b>' + esc(FG.say(sc, sc.why)) + '</p>'
    + '<ul class="fg-opts">' + sc.o.map(function(o, i){ return '<li class="' + (i === pick[1] ? 'you' : '') + (i === bi ? ' top' : '') + '"><i class="fg-m g-' + o.g + '">' + GLYPH[o.g] + '</i><span>' + esc(o.t) + '</span>' + (i === pick[1] ? '<em>You</em>' : '') + '</li>'; }).join('') + '</ul>'
    + '<button type="button" class="fg-b" data-first data-go>' + (S.film ? 'What happened' : last || S.stale ? 'See your IQ' : 'Next play') + '</button></div>', S.still);
  lift();
  ov.querySelector('[data-go]').onclick = function(){
    if (S.film) return reveal();
    if (S.stale) return open();
    S.i++;
    if (S.i < set.length) return brief();
    S.still = null;
    if (S.practice) return result({ p: S.picks, s: FG.scoreOf(S.picks), set: set, done: 1 });
    result(FG.today(load(), S.day));
  };
}

/* THE SHEET NEVER COVERS THE FLOOR IT IS ABOUT. On a phone the picture slides up,
   and shrinks if it has to, until every man and the rim are above the sheet. */
function lift(){
  var c = S.still, b = S.band, sh = ov.querySelector('.fg-sheet'); if (!c || !sh) return;
  c.style.transform = ''; if (!b || ov.clientWidth >= 760) return;
  var top = 40, room = sh.offsetTop - 14 - top, z = Math.max(0.55, Math.min(1, room / (b[1] - b[0]))), H = ov.clientHeight;
  var y = Math.min(0, Math.max(sh.offsetTop - H * z, top + room / 2 - (b[0] + b[1]) / 2 * z));
  c.style.transformOrigin = '50% 0'; c.style.transform = 'translateY(' + Math.round(y) + 'px) scale(' + z.toFixed(3) + ')';
}
window.addEventListener('resize', function(){ if (S && (S.screen === 'break' || S.screen === 'reveal')) lift(); });

/* ─── the result ───────────────────────────────────────────────────────── */
var SAY = { 'A+': 'You run this place.', A: 'That\'s a floor general.', B: 'Coach trusts you.', C: 'You see some of it. Not all of it.', D: 'Watch some film.', F: 'Rough night. The film session is mandatory.' };
function result(d){
  var run = FG.streak(load(), S.day), L = FG.letter(d.s), prac = S.practice;
  page('result', '<div class="fg-top"><span class="fg-no">' + (prac ? 'Practice' : '#' + FG.numberOf(S.day)) + '</span>' + (prac ? X() : sound()) + '</div>'
    + '<div class="fg-mid"><h2 class="fg-h sm">Basketball IQ</h2><div class="fg-score"><b data-score>' + d.s + '</b><span class="fg-let">' + L + '</span></div><p class="fg-lead">' + SAY[L] + '</p>'
    + marks(d.p, d.p.length, -1)
    + (prac ? '' : '<div class="fg-place" data-place></div>')
    + '<ul class="fg-list">' + d.p.map(function(p){ var sc = FG.byId(p[0]), g = FG.gradeOf(p); return sc ? '<li><i class="fg-dot g-' + g + '"></i><span>' + esc(sc.n) + '</span><b>' + p[3] + '</b></li>' : ''; }).join('') + '</ul>'
    + (prac ? '<p class="fg-sub">Practice doesn\'t count. Your score for today is safe.</p>'
      : '<div class="fg-tiles"><span><b>' + run.cur + '</b>' + (run.cur === 1 ? 'day' : 'days') + ' straight</span><span><b>' + run.best + '</b>best IQ</span>' + '<span><b>' + left(FG.nextAt(S.day) - Date.now()) + '</b>to the next five</span></div>')
    + '</div><div class="fg-foot">' + (prac ? '<button type="button" class="fg-b" data-first data-done>Done</button>' : '<button type="button" class="fg-b" data-first data-share>Share</button>')
    + '<button type="button" class="fg-b sec" data-prac>Run it back for practice</button>' + (prac || !FG.REAL.length ? '' : '<button type="button" class="fg-b sec" data-film>Film Room</button>') + rules() + (prac ? '' : legal()) + '</div>');
  wireSound(); wireFoot(); if (!prac) standing(d);
  var sh = ov.querySelector('[data-share]'); if (sh) sh.onclick = function(){ share(d); };
  var dn = ov.querySelector('[data-done]'); if (dn) dn.onclick = close;
  ov.querySelector('[data-prac]').onclick = function(){ S.practice = true; S.set = d.set.slice(); S.i = 0; S.picks = []; S.still = null; brief(); };
}

/* where the day sits on the board, or what to do about it */
function ord(n){ var t = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (t[(v - 20) % 10] || t[v] || t[0]); }
function standing(d){
  var el = ov.querySelector('[data-place]'), day = S.day; if (!el) return;
  var put = function(line, btn, go){ if (!el.isConnected) return; el.innerHTML = '<span>' + line + '</span><button type="button">' + btn + '</button>'; el.querySelector('button').onclick = go; };
  var see = function(){ board('today'); };
  if (!ACCT.signedIn()) return ACCT.ready() || !window.RTG_AUTH ? put('Sign in to put it on the board.', 'Sign in', signIn) : put('Today\'s leaderboard', 'See it', see);
  put('Putting it on the board.', 'See it', see);
  ACCT.post(day).then(function(x){
    if (x.state === 'in' && x.rank) put('<b>' + ord(x.rank) + '</b> of ' + x.players + ' today', 'Leaderboard', see);
    else if (x.state === 'in') put('Your day is on the board.', 'Leaderboard', see);
    else if (x.state === 'soon') put('The leaderboard isn\'t open yet.', 'See it', see);
    else if (x.state === 'shut') put('Too late for the board. Your streak counts.', 'Leaderboard', see);
    else put('Couldn\'t reach the board.', 'Try again', function(){ standing(d); });
  });
}

/* ─── the board ────────────────────────────────────────────────────────── */
var TABS = { today: 'Today', streaks: 'Streaks' };
function board(tab){
  S.tab = tab = TABS[tab] ? tab : 'today'; S.seen = seen();
  var day = FG.dayOf(), d = FG.today(load(), day), turn = S.turn = {};
  page('board', '<div class="fg-top"><h2 class="fg-h sm">Leaderboard</h2>' + X() + '</div>'
    + '<div class="fg-tabs" role="tablist">' + Object.keys(TABS).map(function(k){ return '<button type="button" role="tab" aria-selected="' + (k === tab) + '" data-tab="' + k + '">' + TABS[k] + '</button>'; }).join('') + '</div>'
    + '<div class="fg-rows" data-rows aria-live="polite"><p class="fg-none">Loading</p></div>'
    + '<div class="fg-foot"><p class="fg-sub">' + (tab === 'today' ? 'The board counts your reads, not your speed. Five best reads is ' + FG.BOARD_MAX + '.' : 'Play every day. Miss one and it starts over.') + '</p>'
    + (ACCT.signedIn() ? '' : '<div class="fg-place"><span>' + (d.done ? 'Sign in to put today on the board.' : 'Sign in and your day goes on the board.') + '</span><button type="button" data-acct>Sign in</button></div>')
    + '<button type="button" class="fg-b" data-first data-back>' + (d.done ? 'Back' : d.p.length ? 'Keep going' : 'Play today') + '</button></div>');
  each('[data-tab]', function(e){ board(e.currentTarget.getAttribute('data-tab')); });
  each('[data-back]', open); wireFoot();
  var box = ov.querySelector('[data-rows]');
  (tab === 'today' ? ACCT.board(day) : ACCT.streaks()).then(function(x){
    if (S.turn !== turn || !box.isConnected) return;
    if (x.state !== 'open') {
      box.innerHTML = '<p class="fg-none">' + (x.state === 'soon' ? 'The leaderboard isn\'t open yet. The game is. Go play.' : 'Couldn\'t reach the leaderboard.') + '</p>' + (x.state === 'soon' ? '' : '<button type="button" class="fg-b sec" data-again>Try again</button>');
      return each('[data-again]', function(){ board(tab); });
    }
    if (!x.rows.length) { box.innerHTML = '<p class="fg-none">' + (tab === 'today' ? 'Nobody\'s on it yet. Be first.' : 'No streaks going. Start one.') + '</p>'; return; }
    box.innerHTML = '<div class="fg-rh"><span>' + x.rows[0].players + (tab === 'today' ? ' played' : ' going') + '</span><span>' + (tab === 'today' ? 'Best reads' : 'Longest') + '</span><span>' + (tab === 'today' ? 'Reads' : 'Days') + '</span></div><ol>'
      + x.rows.map(function(w, i){
        var gap = i && w.mine && x.rows[i - 1].rank < w.rank - 1 && i === x.rows.length - 1;
        return (gap ? '<li class="gap" aria-hidden="true"></li>' : '') + '<li class="' + (w.mine ? 'you' : '') + '"><i>' + w.rank + '</i><span>' + esc(w.username) + (w.mine ? ' <em>You</em>' : '') + '</span><u>' + (tab === 'today' ? w.best_reads + ' of ' + FG.N : w.best) + '</u><b>' + (tab === 'today' ? w.score : w.streak) + '</b></li>';
      }).join('') + '</ol>';
  });
}

/* ─── sharing: the marks and the score, never a play or an answer ───────── */
var MARK_COL = { best: '#3ecf8e', fine: '#ffd166', poor: '#ff9f43', bad: '#ff5d5d', late: '#5b6480' };
function card(d, day){
  var c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1080, g = c.getContext('2d'), run = FG.streak(load(), day), k = COURT.kits(day);
  var px = '"Press Start 2P",Anton,sans-serif', cut = function(t, y, f, col){ g.font = f; g.fillStyle = col; g.fillText(t, W / 2, y); };
  g.fillStyle = '#0b0e1a'; g.fillRect(0, 0, W, H);
  /* the top of the key, in cells, under everything */
  g.fillStyle = '#141a2c';
  for (var a = 0; a < 360; a += 1) { var r = 470, x = W / 2 + Math.cos(a * Math.PI / 180) * r, y = 1130 + Math.sin(a * Math.PI / 180) * r; g.fillRect(Math.round(x / 12) * 12, Math.round(y / 12) * 12, 12, 12); }
  g.fillRect(W / 2 - 216, 840, 12, 240); g.fillRect(W / 2 + 204, 840, 12, 240); g.fillRect(W / 2 - 216, 840, 432, 12);
  g.fillStyle = k.c1; g.fillRect(0, 0, W, 18); g.fillStyle = k.c2; g.fillRect(0, 18, W, 6);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  cut('FLOOR GENERAL', 176, '62px ' + px, '#ffffff');
  cut('#' + FG.numberOf(day), 244, '26px ' + px, '#ffd166');
  cut(String(d.s), 520, '210px ' + px, '#ffffff');
  cut('BASKETBALL IQ  ' + FG.letter(d.s), 596, '34px ' + px, '#ffd166');
  var n = d.p.length, sz = 128, gap = 28, x0 = (W - n * sz - (n - 1) * gap) / 2;
  d.p.forEach(function(p, i){
    var gr = FG.gradeOf(p), bx = x0 + i * (sz + gap), by = 672, m = /d="([^"]+)"/.exec(GLYPH[gr])[1];
    g.fillStyle = '#05070d'; g.fillRect(bx - 6, by - 6, sz + 12, sz + 12); g.fillStyle = MARK_COL[gr]; g.fillRect(bx, by, sz, sz);
    g.save(); g.translate(bx + 23, by + 23); g.scale(9, 9); g.fillStyle = gr === 'late' ? '#ffffff' : '#05070d'; try { g.fill(new Path2D(m)); } catch (e) {} g.restore();
  });
  if (run.cur > 1) cut(run.cur + ' DAYS STRAIGHT', 880, '26px ' + px, '#8ff0c2');
  cut('Same five plays. What\'s your IQ?', 956, '700 40px Archivo,system-ui,sans-serif', '#cdd6f4');
  cut('runthe.gg/floor-general', 1016, '700 34px Archivo,system-ui,sans-serif', '#8f9bc4');
  return c;
}
/* the share sheet with the picture, the sheet with the words, or a copy */
function share(d){
  var text = FG.shareText(d, S.day, FG.streak(load(), S.day).cur, URL_HERE), c = null, btn = ov.querySelector('[data-share]');
  var said = function(t){ if (!btn) return; btn.textContent = t; setTimeout(function(){ btn.textContent = 'Share'; }, 1800); };
  var copy = function(){ (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function(){ said('Copied'); }, function(){ said('Could not copy'); }); };
  var send = function(blob){
    var f = null; try { if (blob) f = new File([blob], 'floor-general.png', { type: 'image/png' }); } catch (e) {}
    if (!navigator.share) return copy();
    var o = f && navigator.canShare && navigator.canShare({ files: [f] }) ? { text: text, files: [f] } : { text: text };
    navigator.share(o).catch(function(e){ if (!e || e.name !== 'AbortError') copy(); });
  };
  try { c = card(d, S.day); c.toBlob(send, 'image/png'); } catch (e) { send(null); }
}

/* ─── the look ─────────────────────────────────────────────────────────── */
var CSS = [
'.fg-snd{border:0;background:#141a2c;box-shadow:inset 0 0 0 2px #2c3560;color:#cdd6f4;min-height:44px;padding:0 14px;font-weight:700;font-size:13px;cursor:pointer;}',
'.fg-place{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;box-sizing:border-box;padding:8px 8px 8px 14px;background:#111629;box-shadow:inset 0 0 0 2px #2c3560;text-align:left;font-size:14px;}.fg-place b{color:#ffd166;}.fg-place button{flex:none;min-height:44px;border:0;padding:0 14px;background:#1d2440;color:#fff;font:700 14px/1 var(--body);cursor:pointer;box-shadow:inset 0 -3px 0 0 #121833;}',
'.fg-board{align-items:center;}.fg-board>*{width:100%;max-width:460px;}.fg-board .fg-foot{padding-top:12px;text-align:center;}',
'.fg-tabs{flex:none;display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0;}.fg-tabs button{min-height:44px;border:0;background:#141a2c;color:#aeb8dc;font:700 15px/1 var(--body);cursor:pointer;box-shadow:inset 0 0 0 2px #2c3560;}.fg-tabs [aria-selected=true]{background:#ffd166;color:#05070d;box-shadow:none;}',
'.fg-rows{flex:1 1 0;min-height:180px;overflow-y:auto;}.fg-rows ol{list-style:none;margin:0;padding:0;display:grid;gap:3px;}.fg-none{margin:0;padding:48px 16px;text-align:center;font-weight:700;color:#cdd6f4;}',
'.fg-rh,.fg-rows li{display:grid;grid-template-columns:minmax(0,1fr) 78px 52px;align-items:center;gap:8px;padding:9px 10px;}.fg-rows li{grid-template-columns:44px minmax(0,1fr) 78px 52px;background:rgba(17,22,41,.85);font-size:15px;}.fg-rh{font-size:12px;color:#8f9bc4;}.fg-rh span+span,.fg-rows u,.fg-rows li b{text-align:right;}',
'.fg-rows i{font:400 11px/1.3 var(--pixel,system-ui);color:#9aa6cf;}.fg-rows li span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700;}.fg-rows u{text-decoration:none;font-size:13px;color:#aeb8dc;}.fg-rows li b{font:400 13px/1.3 var(--pixel,system-ui);color:#ffd166;}',
'.fg-rows .you{background:#1d2440;box-shadow:inset 3px 0 0 0 #ffd166;}.fg-rows em{font:400 10px/1 var(--pixel,system-ui);color:#ffd166;}.fg-rows .gap{height:4px;padding:0;background:none;}',
'.fg-two{display:flex;gap:10px;}.fg-two .fg-b{flex:1;}',
'.fg-shelf{align-items:center;}#app .fg-shelf>*{width:100%;max-width:560px;box-sizing:border-box;flex:none;}.fg-shelf .fg-foot .fg-sub{max-width:none;}.fg-shelf .fg-foot{padding-top:16px;}',
'.fg-reel{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:5px;}.fg-reel button{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;border:0;padding:8px 10px;background:#111629;color:#fff;font:inherit;text-align:left;cursor:pointer;box-shadow:inset 0 0 0 2px #232b4c;}.fg-reel .fg-m{width:28px;height:28px;flex:none;}.fg-reel span{flex:1;min-width:0;}.fg-reel b{display:block;font-size:16px;font-weight:800;}.fg-reel u{display:block;text-decoration:none;font-size:13px;color:#aeb8dc;}.fg-reel em{flex:none;min-width:44px;box-sizing:border-box;padding:8px 6px 10px;font:400 10px/1 var(--pixel,system-ui);text-align:center;color:#fff;}',
'.g-hist{--g:#ffd166;}i.fg-m.fg-got-no{background:#141a2c;box-shadow:inset 0 0 0 2px #2c3560;}i.fg-m.fg-got-no svg{fill:#39446f;}i.fg-m.fg-got-replay{background:#141a2c;box-shadow:inset 0 0 0 2px var(--g);}i.fg-m.fg-got-replay svg{fill:var(--g);}.fg-reel .fg-m+.fg-m{margin-left:-6px;}',
'.fg-key{list-style:none;margin:12px 0;padding:0;display:flex;flex-wrap:wrap;gap:8px 20px;font-size:14px;color:#cdd6f4;}.fg-key li{display:flex;align-items:center;gap:8px;}.fg-key .fg-m{width:24px;height:24px;}.fg-key b{color:#fff;}',
'.fg-hist{display:flex;align-items:center;gap:12px;margin:0 0 12px;padding:9px 10px;background:#2a2412;box-shadow:inset 0 0 0 2px #ffd166;font-size:14px;}.fg-hist .fg-m{width:30px;height:30px;flex:none;}.fg-hist span{flex:1;}.fg-hist b{display:block;color:#ffd166;font-size:15px;}.fg-hist em{font:400 15px/1 var(--pixel,system-ui);color:#ffd166;}.fg-sheet .fg-miss{margin:0 0 12px;}',
'.fg-tell .fg-b+.fg-b{margin-top:10px;}.fg-tell .fg-why{color:#fff;}',
'.fg-legal{margin:0;display:flex;justify-content:center;gap:18px;font-size:13px;}.fg-legal a,.fg-legal button{color:#8f9bc4;padding:10px 0;}.fg-legal button{border:0;background:none;font:inherit;text-decoration:underline;cursor:pointer;max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
'#app{position:fixed;inset:0;overflow:hidden;background:radial-gradient(circle at 50% 24%,#1b2142,#05070d 72%);color:#fff;font:600 15px/1.45 var(--body,Archivo,system-ui);}',
'.fg-b,.fg-snd,.fg-tag{font-family:inherit;}#app :focus-visible{outline:2px solid #ffd166;outline-offset:3px;}',
'.fg-still{position:absolute;left:0;top:0;image-rendering:pixelated;}',
'.fg-pg{position:absolute;inset:0;overflow-y:auto;display:flex;flex-direction:column;box-sizing:border-box;padding:calc(12px + env(safe-area-inset-top,0px)) 16px calc(16px + env(safe-area-inset-bottom,0px));}',
'.fg-door,.fg-brief,.fg-result{align-items:center;}.fg-door>*,.fg-brief>*,.fg-result>*{width:100%;max-width:460px;}',
'.fg-brief{background:rgba(5,7,13,.78);}',
'.fg-top{display:flex;align-items:center;justify-content:space-between;min-height:44px;flex:none;}',
'.fg-no{font:400 10px/1.4 var(--pixel,system-ui);text-transform:uppercase;color:#9aa6cf;}',
'.fg-x{border:0;background:#1d2440;width:44px;height:44px;padding:0;cursor:pointer;box-shadow:inset 0 0 0 2px #2c3560;}.fg-x svg{width:18px;height:18px;fill:#fff;display:block;margin:auto;shape-rendering:crispEdges;}',
'#app>.fg-x{position:absolute;right:8px;top:calc(58px + env(safe-area-inset-top,0px));z-index:9;}',
'.fg-mid{flex:1 0 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:16px 0;}',
'.fg-h{margin:0;font:400 27px/1.35 var(--pixel,Impact);text-transform:uppercase;color:#fff;text-shadow:3px 3px 0 #05070d;}.fg-h.sm{font-size:14px;color:#ffd166;}',
'.fg-lead{margin:0;font-size:18px;line-height:1.4;font-weight:700;max-width:22em;text-wrap:balance;}',
'.fg-sub{margin:0;font-size:14px;color:#aeb8dc;}.fg-run{margin:0;font:400 11px/1.4 var(--pixel,system-ui);color:#8ff0c2;text-transform:uppercase;}',
'.fg-foot{flex:none;display:flex;flex-direction:column;gap:10px;}',
'.fg-b{display:block;width:100%;min-height:52px;border:0;border-radius:0;cursor:pointer;font-weight:800;font-size:16px;color:#05070d;background:#ffd166;box-shadow:inset 0 -4px 0 0 #c99a2e,0 0 0 2px #05070d;}',
'.fg-b:active{transform:translateY(2px);box-shadow:inset 0 -2px 0 0 #c99a2e,0 0 0 2px #05070d;}',
'.fg-b.sec{background:#1d2440;color:#fff;box-shadow:inset 0 -4px 0 0 #121833,0 0 0 2px #05070d;min-height:46px;font-size:15px;}',
'.fg-marks{display:flex;justify-content:center;gap:9px;}',
'.fg-m{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;box-sizing:border-box;font:400 12px/1 var(--pixel,system-ui);color:#7f8bb3;background:#141a2c;box-shadow:inset 0 0 0 2px #2c3560;}',
'.fg-m svg{width:66%;height:66%;fill:#05070d;shape-rendering:crispEdges;}.fg-m.now{color:#05070d;background:#fff;box-shadow:none;}',
'.g-best{--g:#3ecf8e;}.g-fine{--g:#ffd166;}.g-poor{--g:#ff9f43;}.g-bad{--g:#ff5d5d;}.g-late{--g:#8b95b8;}',
'.fg-m[class*=" g-"]{background:var(--g);box-shadow:inset 0 -4px 0 0 rgba(0,0,0,.22);}',
'.fg-sit{display:inline-flex;align-items:stretch;font-family:var(--pixel,system-ui);box-shadow:0 0 0 2px #05070d,0 0 0 4px rgba(205,214,244,.35);}',
'.fg-sit span{display:flex;align-items:center;padding:0 14px;background:#0b0e1a;color:#fff;font-size:13px;}.fg-sit b{padding:12px 14px;background:#ffd166;color:#05070d;font-weight:400;font-size:17px;}',
'.fg-how{color:#cdd6f4;font-size:14px;}.fg-how summary{list-style:none;cursor:pointer;text-align:center;padding:12px;font-weight:700;color:#aeb8dc;text-decoration:underline;text-underline-offset:3px;}.fg-how summary::-webkit-details-marker{display:none;}',
'.fg-how>div{padding:12px 14px;background:#111629;}.fg-how p{margin:0 0 10px;}.fg-how p:last-child{margin:0;}.fg-how ul{list-style:none;margin:0 0 10px;padding:0;display:grid;gap:6px;}.fg-how li{display:flex;align-items:center;gap:10px;}.fg-how li span{margin-left:auto;}.fg-how .fg-m{width:24px;height:24px;}',
/* the court */
'.fg-court{position:absolute;inset:0;z-index:0;}.fg-stage .ps-end{display:none!important;}',
'.fg-noshoot .ps-shoot,.fg-nopass .ps-pass{display:none;}.fg-wait .ps-b{opacity:.4;}.fg-over .ps-pad{visibility:hidden;}.fg-went .ps-b:not(.fg-mine){opacity:.4;}',
/* holding it is a call like any other, so it is a button of its own colour */
'.fg-stage .ps-mv[data-mv="hold"]{background:#c9b6ff;}.fg-stage .ps-k{font-size:9px;opacity:.85;}.fg-stage .ps-keys{display:none;}',
'.fg-keys{display:none;position:absolute;left:50%;bottom:10px;transform:translateX(-50%);z-index:6;padding:6px 10px;background:rgba(5,7,13,.78);font:400 10px/1.5 var(--pixel,system-ui);color:#cdd6f4;white-space:nowrap;pointer-events:none;}.ps.desk .fg-keys{display:block;}',
'.fg-read{position:absolute;left:50%;top:calc(58px + env(safe-area-inset-top,0px));z-index:8;transform:translateX(-50%);width:min(230px,58vw);padding:8px 10px 9px;background:#05070d;box-shadow:0 0 0 2px #ffd166;text-align:center;pointer-events:none;}',
'.fg-read[hidden]{display:none;}.fg-read b{display:block;font:400 12px/1 var(--pixel,system-ui);text-transform:uppercase;color:#ffd166;}',
'.fg-read span{display:block;height:7px;margin-top:8px;background:#2a3150;}.fg-read i{display:block;height:100%;background:#ffd166;transform-origin:0 50%;}.fg-read.hot{box-shadow:0 0 0 2px #ff5d5d;}.fg-read.hot b{color:#ff8a7a;}.fg-read.hot i{background:#ff5d5d;}',
'.fg-reading .ps-tag,.fg-reading .ps-fbk{visibility:hidden;}',
'.fg-tags{position:absolute;inset:0;z-index:7;pointer-events:none;}',
/* a thumb gets 44px, the plate is a slim one at the foot of it (TAGH is how far apart two sit) */
'.fg-tag{position:absolute;transform:translate(-50%,-100%);border:0;background:none;padding:21px 4px 5px;margin:0;cursor:pointer;pointer-events:auto;touch-action:manipulation;-webkit-tap-highlight-color:transparent;}',
'.fg-tag[hidden]{display:none;}.fg-tag span{display:block;padding:4px 6px;font:400 10px/1 var(--pixel,system-ui);white-space:nowrap;color:#fff;background:#0b0e1a;box-shadow:0 0 0 2px #05070d,0 0 0 3px rgba(205,214,244,.6);}.fg-desk .fg-tag span:before{content:attr(data-key);display:inline-block;margin:-4px 6px -4px -6px;padding:4px 5px;background:#cdd6f4;color:#05070d;}',
'.fg-tag.on{z-index:2;}.fg-tag.on span{color:#05070d;background:#ffd166;box-shadow:0 0 0 2px #05070d,0 0 0 4px #ffd166;}',
'.fg-call{position:absolute;left:0;right:0;top:34%;z-index:8;padding:10px;text-align:center;font:400 clamp(26px,8vw,46px)/1.1 var(--display,Impact);letter-spacing:.03em;text-transform:uppercase;text-shadow:2px 2px 0 #05070d;background:linear-gradient(90deg,rgba(5,7,13,0),rgba(5,7,13,.8) 20%,rgba(5,7,13,.8) 80%,rgba(5,7,13,0));pointer-events:none;color:#ffd166;}.fg-call:empty{display:none;}.fg-call.b{color:#ff8a7a;}',
/* the breakdown, a sheet over the still of the play */
'.fg-break{justify-content:flex-end;padding:0;background:linear-gradient(180deg,rgba(5,7,13,.1),rgba(5,7,13,.3) 45%);}.fg-when{position:absolute;left:12px;top:calc(12px + env(safe-area-inset-top,0px));margin:0;padding:6px 8px;background:rgba(5,7,13,.8);font:400 10px/1.2 var(--pixel,system-ui);color:#cdd6f4;}',
'.fg-sheet{width:100%;max-width:560px;margin:auto auto 0;box-sizing:border-box;padding:16px 16px calc(16px + env(safe-area-inset-bottom,0px));background:#111629;box-shadow:0 -3px 0 0 #2c3560,0 -6px 0 0 #05070d;}',
'.fg-grade{display:flex;align-items:center;gap:10px;color:var(--g);}.fg-grade b{font:400 15px/1.2 var(--pixel,system-ui);text-transform:uppercase;}.fg-grade span{margin-left:auto;font:400 15px/1 var(--pixel,system-ui);}.fg-grade .fg-m{width:34px;height:34px;}',
'.fg-sheet h3{margin:12px 0 4px;font-size:19px;line-height:1.25;font-weight:800;}.fg-sheet p{margin:0;}',
'.fg-said{color:#cdd6f4;}.fg-said em{font-style:normal;color:#fff;font-weight:800;}',
'.fg-why{margin:12px 0!important;padding:10px 12px;background:#0b0e1a;box-shadow:inset 3px 0 0 0 #3ecf8e;}.fg-why b{display:block;font:400 10px/1.6 var(--pixel,system-ui);text-transform:uppercase;color:#8ff0c2;}',
'.fg-opts{list-style:none;margin:0 0 14px;padding:0;display:grid;gap:4px;}.fg-opts li{display:flex;align-items:center;gap:10px;padding:5px 8px;font-size:14px;color:#aeb8dc;}.fg-opts .fg-m{width:22px;height:22px;flex:none;}.fg-opts .you{background:#1d2440;color:#fff;}.fg-opts .top span{color:#fff;font-weight:800;}.fg-opts em{margin-left:auto;font:400 10px/1 var(--pixel,system-ui);color:#ffd166;}',
/* the result */
'.fg-score{display:flex;align-items:center;gap:18px;}.fg-score b{font:400 74px/1 var(--pixel,Impact);text-shadow:4px 4px 0 #05070d;}.fg-let{display:flex;align-items:center;justify-content:center;min-width:62px;height:62px;padding:0 6px;font:400 28px/1 var(--pixel,Impact);color:#05070d;background:#ffd166;box-shadow:inset 0 -5px 0 0 #c99a2e,0 0 0 3px #05070d;}',
'.fg-list{list-style:none;margin:0;padding:0;width:100%;display:grid;gap:3px;text-align:left;font-size:14px;}.fg-list li{display:flex;align-items:center;gap:10px;padding:6px 10px;background:rgba(17,22,41,.8);}.fg-list b{margin-left:auto;font:400 11px/1 var(--pixel,system-ui);color:#ffd166;}.fg-dot{width:10px;height:10px;background:var(--g);flex:none;}',
'.fg-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;width:100%;}.fg-tiles span{padding:10px 4px;background:#111629;font-size:12px;color:#aeb8dc;box-shadow:inset 0 0 0 2px #232b4c;}.fg-tiles b{display:block;margin-bottom:5px;font:400 14px/1.2 var(--pixel,system-ui);color:#fff;}',
'@media (min-width:760px){.fg-h{font-size:36px;}.fg-lead{font-size:20px;}.fg-break .fg-sheet{margin-bottom:28px;}.fg-door,.fg-brief,.fg-result{justify-content:center;}.fg-door .fg-mid,.fg-brief .fg-mid,.fg-result .fg-mid{flex:0 0 auto;}}',
'@media (max-height:640px){.fg-mid{gap:10px;padding:6px 0;}.fg-score b{font-size:54px;}}',
'@media (prefers-reduced-motion:no-preference){.fg-sheet{animation:fgUp .24s ease-out both;}.fg-tag.on span{animation:fgOn .5s steps(2) infinite;}.fg-read{animation:fgIn .16s ease-out both;}}',
'@keyframes fgUp{0%{transform:translateY(30px);opacity:0}100%{transform:none;opacity:1}}@keyframes fgOn{50%{background:#fff}}@keyframes fgIn{0%{opacity:0}100%{opacity:1}}',
].join('');
function cssOnce(){ if (document.getElementById('fg-css')) return; var s = document.createElement('style'); s.id = 'fg-css'; s.textContent = CSS; document.head.appendChild(s); }

window.FG_UI = { API_VERSION: API_VERSION, open: open, card: card, _board: board,
  /* the check: where the flow is, and the play on the court */
  _state: function(){ return S ? { screen: S.screen, film: S.film || null, i: S.i, practice: S.practice, sc: S.sc ? S.sc.id : null, live: live, band: S.band } : null; } };
open();
})();
