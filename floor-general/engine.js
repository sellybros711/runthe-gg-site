/* Floor General: the engine. Five plays a day, graded on the read.
 *
 * window.FG, and node can require it (check-game.mjs). The plays are plays.js,
 * the screens ui.js, the way onto the court court.js. No DOM and no clock here.
 *
 * THE DAY IS EASTERN (the owner, 2026-12-24: "match midnight Eastern"), like
 * every daily on the site: the calendar date in New York, daylight saving and
 * all, off the browser's own time zone data. A day is carried as a whole number,
 * days since 1970-01-01, so it sorts and subtracts. isoOf is how the server
 * writes it. It turned at midnight UTC for its first hours, and the numbers did
 * not move: 20811 was and is December 24. So a day finished on the evening the
 * clock changed is that date's day, already done when the date arrives. Nothing
 * is played twice and no streak breaks (streak looks one day ahead for it).
 *
 * THE DEAL (deal) walks day by day from ANCHOR. Each day shuffles the book on
 * the day's own seed, leaves out every play dealt in the REST days before it,
 * and takes five from five different categories. So nothing comes back inside
 * a week, and every phone works out the same five with nothing stored.
 *
 * THE GRADE IS THE READ, NEVER THE SHOT. Each option carries its grade. The
 * points are READ[grade], and up to SPEED more for deciding quickly, which only
 * a best or a fine read can earn: a fast wrong pass is just a wrong pass. Five
 * best reads are five times (17 + 3), which is 100.
 *
 * A PLAY RUNS THROUGH RUN THE FLOOR'S POSSESSION PAINTER (hoops/possession-ui.js)
 * as a spec that brings its own driver (drive, below). Three phases:
 *   lead   the men run the set, the ball moves, nothing you press counts. The
 *          clock runs down to the number the brief gave. On an inbounds it sits
 *          on that number: a clock starts on the catch, never before it
 *   read   the floor holds still and the decision clock runs. Pass goes to the
 *          man the stick points at, among the men who are a choice. Shoot,
 *          Drive and Hold are the buttons they always were.
 *   play   what you chose, played out. A shot, a steal or a charge ends the way
 *          any possession does (st.end, the painter's replay and all). A hold
 *          or an outlet ends in st.over, which the painter knows nothing about.
 */
(function(root){
'use strict';
var isNode = typeof module !== 'undefined' && module.exports;
var BOOK = isNode ? require('./plays.js') : root && root.FG_PLAYS;
/* the simulation as hoops wrote it: where a shot is from, how open a man is */
var SIM = isNode ? require('../hoops/possession.js') : root && root.RTF_POSSESSION;

var API_VERSION = 1, N = 5, KEY = 'floor-general.v1';
var READ = { best: 17, fine: 11, poor: 5, bad: 0, late: 0 }, SPEED = 3, QUICK = 0.35;
var GRADES = ['best', 'fine', 'poor', 'bad'];
var GRADE_WORD = { best: 'Best read', fine: 'Fine', poor: 'Poor', bad: 'Bad', late: 'Too slow' };
var LETTERS = [['A+', 95], ['A', 85], ['B', 70], ['C', 55], ['D', 40], ['F', 0]];
var THINK = 7, SLOW_THINK = 1.6;
/* how often a look goes in, by its grade, when the play does not say */
var MAKE = { best: 0.8, fine: 0.5, poor: 0.25, bad: 0.08 };

var clamp = function(v, a, b){ return Math.max(a, Math.min(b, v)); };
var hyp = Math.hypot;
function hash(s){ var h = 2166136261 >>> 0; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; return (h ^ (h >>> 13)) >>> 0; }
function rngOf(seed){ var h = hash(seed); return function(){ h = (h + 0x6D2B79F5) >>> 0; var t = h; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ─── the day and its five ─────────────────────────────────────────────── */

var DAY = 864e5, ANCHOR = 20788 /* 2026-12-01 */, REST = 6, SPAN = 3650;
var ETF = null;
try { ETF = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }); } catch (e) { ETF = null; }
function numOf(iso){ var p = String(iso).split('-'); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / DAY); }
function isoOf(day){ return new Date(day * DAY).toISOString().slice(0, 10); }
/* the Eastern day of a moment. A browser with no zone data uses its own date. */
function dayOf(t){
  var d = new Date(t == null ? Date.now() : +t);
  if (ETF) { try { return numOf(ETF.format(d)); } catch (e) {} }
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
}
/* the moment a day starts: midnight in New York is 4 or 5 in the morning UTC,
   and which one is asked of that midnight, not of noon, or the two days a year
   the clocks change would be an hour out */
function startOf(day){ var a = day * DAY + 4 * 36e5; return dayOf(a) === day ? a : a + 36e5; }
function nextAt(day){ return startOf(day + 1); }
function byId(id){ for (var i = 0; i < BOOK.PLAYS.length; i++) if (BOOK.PLAYS[i].id === id) return BOOK.PLAYS[i]; for (i = 0; i < REAL.length; i++) if (REAL[i].id === id) return REAL[i]; return null; }
/* THE FILM ROOM (real.js), on its own shelf. deal reads BOOK.PLAYS and nothing else,
   so no real game is ever in a day, and the server, which never loads real.js, deals
   the same five. real.js hands its scenarios in here, and each comes out as a play. */
var REAL = [];
function shelve(book){
  REAL = book.SCENES.map(function(r){ return Object.assign(r, { c: 'real', game: 1, mar: r.s[0] - r.s[1], mine: teamOf(book, r.us), them: teamOf(book, r.op) }); });
  API.REAL = REAL;
  return REAL;
}
function teamOf(book, k){ var t = book.TEAMS[k]; return { k: t[4] || k, city: t[0], n: t[1], c1: t[2], c2: t[3] }; }
var DEALT = {};
function deal(day){
  if (DEALT[day]) return DEALT[day].slice();
  var n = (((day - ANCHOR) % SPAN) + SPAN) % SPAN, recent = [], out = [];
  for (var i = 0; i <= n; i++) {
    var rest = {}, r = rngOf('floor general:' + (day - n + i)), pool, cats = {};
    recent.forEach(function(ids){ ids.forEach(function(id){ rest[id] = 1; }); });
    pool = BOOK.PLAYS.filter(function(p){ return !rest[p.id]; }).map(function(p){ return { p: p, k: r() }; }).sort(function(a, b){ return a.k - b.k; });
    out = [];
    /* one from each of five categories, then anything if the rested book is short */
    pool.forEach(function(x){ if (out.length < N && !cats[x.p.c]) { cats[x.p.c] = 1; out.push(x.p); } });
    pool.forEach(function(x){ if (out.length < N && out.indexOf(x.p) < 0) out.push(x.p); });
    recent.push(out.map(function(p){ return p.id; })); if (recent.length > REST) recent.shift();
  }
  /* a day builds: the end of a game is the end of the day */
  var late = { inb: 1, end: 2 };
  out = out.map(function(p, j){ return { p: p, j: j }; }).sort(function(a, b){ return (late[a.p.c] || 0) - (late[b.p.c] || 0) || a.j - b.j; }).map(function(x){ return x.p.id; });
  DEALT[day] = out;
  return out.slice();
}
/* which way round a play is run that day */
function flipOf(day, id){ return hash('flip:' + day + ':' + id) % 2 ? -1 : 1; }

/* ─── the score ────────────────────────────────────────────────────────── */

function thinkOf(sc, still){ return (sc.think || THINK) * (still ? SLOW_THINK : 1); }
/* all of it inside the first QUICK of the clock, then down to nothing at the end */
function speedPts(ms, think){ var u = clamp(ms / 1000 / think, 0, 1); return Math.round(SPEED * (u <= QUICK ? 1 : 1 - (u - QUICK) / (1 - QUICK))); }
function points(grade, ms, think){ return READ[grade] + (READ[grade] >= READ.fine ? speedPts(ms, think) : 0); }
function letter(score){ for (var i = 0; i < LETTERS.length; i++) if (score >= LETTERS[i][1]) return LETTERS[i][0]; return 'F'; }
/* a pick is [play id, option (-1 is too slow), ms, points] */
function gradeOf(pick){ var sc = byId(pick[0]); return pick[1] < 0 || !sc || !sc.o[pick[1]] ? 'late' : sc.o[pick[1]].g; }
function scoreOf(picks){ return picks.reduce(function(a, p){ return a + (+p[3] || 0); }, 0); }
function bestOf(sc){ for (var i = 0; i < sc.o.length; i++) if (sc.o[i].g === 'best') return i; return -1; }

/* ─── the record ───────────────────────────────────────────────────────────
   { days: { day: { set, p: [pick], done, s, at } }, log: { day: score } }
   days are the newest thirty in full. log is every finished day's score, which
   is what the streak and the best are read off. */
var KEEP = 30, LOG_KEEP = 800;
function obj(x){ return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
function trim(m, n){ var k = Object.keys(m).map(Number).filter(isFinite).sort(function(a, b){ return a - b; }); while (k.length > n) delete m[k.shift()]; return m; }
function clean(st){ st = obj(st); return { days: Object.assign({}, obj(st.days)), log: Object.assign({}, obj(st.log)), film: Object.assign({}, obj(st.film)) }; }
/* THE FILM ROOM'S OWN ROWS: { id: [option, ms, points, when, picked up] }, the first
   answer to each real game. It never touches a day, the streak or the board.

   TWO MARKS A SCENARIO: the best read, and history, which is making the call the real
   man made (the owner, 2026-12-24: "somewhat rewarded for recreating a historic moment
   but dinked for your bad decision making"). The grade is the grade either way.
   History is HISTORY points on top. Under a best read it comes in place of the points
   for speed, so the fastest one (READ.fine + HISTORY) is still under the slowest best.

   THE FIRST ANSWER SETS THE POINTS. By the second go he has been told, so a replay can
   pick up a mark he is missing (the last number, MARK bits) and never a point. */
var HISTORY = 5, MARK = { best: 1, history: 2 };
function madeHistory(sc, opt){ return opt >= 0 && opt === sc.did; }
function realPoints(sc, opt, ms, think){
  var g = opt < 0 ? 'late' : sc.o[opt].g;
  return madeHistory(sc, opt) && g !== 'best' ? READ[g] : points(g, ms, think || thinkOf(sc));
}
function bitsOf(sc, opt){ return (opt >= 0 && sc.o[opt].g === 'best' ? MARK.best : 0) | (madeHistory(sc, opt) ? MARK.history : 0); }
/* what he has of one: each mark is 'first', 'replay' or '', and his points */
function marksOf(st, id){
  var sc = byId(id), f = clean(st).film[id];
  if (!sc || !Array.isArray(f) || f[0] >= sc.o.length) return { best: '', history: '', pts: 0, first: null };
  var a = bitsOf(sc, f[0]), b = +f[4] || 0, is = function(m){ return a & m ? 'first' : b & m ? 'replay' : ''; };
  return { best: is(MARK.best), history: is(MARK.history), pts: (+f[2] || 0) + (a & MARK.history ? HISTORY : 0), first: f[0] };
}
/* a replay: nothing but a mark he did not have */
function replayReal(st, id, opt){
  st = clean(st);
  var sc = byId(id), f = st.film[id];
  if (!sc || REAL.indexOf(sc) < 0 || !Array.isArray(f) || !(opt >= -1 && opt < sc.o.length)) return { err: 'scene', st: st };
  var had = bitsOf(sc, f[0]) | (+f[4] || 0), got = bitsOf(sc, opt) & ~had;
  if (got) st.film[id] = f.slice(0, 4).concat([(+f[4] || 0) | got]);
  return { st: st, got: got };
}
function fileReal(st, id, opt, ms, think, at){
  st = clean(st);
  var sc = byId(id);
  if (!sc || REAL.indexOf(sc) < 0) return { err: 'scene', st: st };
  if (st.film[id]) return { err: 'done', st: st };
  if (!(opt >= -1 && opt < sc.o.length)) return { err: 'option', st: st };
  st.film[id] = [opt, Math.round(ms), realPoints(sc, opt, ms, think), at == null ? Date.now() : at, 0];
  return { st: st, row: st.film[id], grade: opt < 0 ? 'late' : sc.o[opt].g };
}
/* two devices: the first answer stands, as a day's does, and a mark picked up on
   either is kept. An answer that lost out was still a go, so its marks count as a
   replay's. */
function pickFilm(a, b, id){
  if (!a || !b) return a || b;
  var n = (+a[3] || 0) - (+b[3] || 0), first = n < 0 || (n === 0 && stable(a.slice(0, 4)) <= stable(b.slice(0, 4))) ? a : b, sc = byId(id);
  var all = [a, b].reduce(function(m, f){ return m | (+f[4] || 0) | (sc && f[0] < sc.o.length ? bitsOf(sc, f[0]) : 0); }, 0);
  return first.slice(0, 4).concat([sc && first[0] < sc.o.length ? all & ~bitsOf(sc, first[0]) : all]);
}
/* the shelf's own count: how many of them, answered, each mark, and the points */
function filmOf(st){ st = clean(st); var m = REAL.map(function(r){ return marksOf(st, r.id); }), n = function(k){ return m.filter(function(x){ return x[k]; }).length; }; return { of: REAL.length, seen: m.filter(function(x){ return x.first != null; }).length, best: n('best'), history: n('history'), pts: m.reduce(function(a, x){ return a + x.pts; }, 0) }; }
/* today's row, dealt the first time it is asked for. A set already started is
   kept even if a new book would deal another one. */
function today(st, day){ var d = st.days[day]; return d && Array.isArray(d.p) ? d : { set: deal(day), p: [], done: 0 }; }
/* ONE ANSWER A PLAY, IN ORDER, AND ONE RUN A DAY. Anything else is refused. */
function file(st, day, id, opt, ms, think){
  st = clean(st);
  var d = today(st, day), sc = byId(id);
  if (d.done) return { err: 'done', st: st };
  if (d.set[d.p.length] !== id || !sc) return { err: 'order', st: st };
  if (opt >= sc.o.length || opt < -1) return { err: 'option', st: st };
  var g = opt < 0 ? 'late' : sc.o[opt].g, pts = points(g, ms, think || thinkOf(sc));
  d = { set: d.set.slice(), p: d.p.concat([[id, opt, Math.round(ms), pts]]), done: 0 };
  if (d.p.length >= d.set.length) { d.done = 1; d.s = scoreOf(d.p); d.at = Date.now(); st.log[day] = d.s; }
  st.days[day] = d;
  trim(st.days, KEEP); trim(st.log, LOG_KEEP);
  return { st: st, day: d, grade: g, pts: pts };
}
function streak(st, day){
  var log = clean(st).log, n = 0, d = log[day + 1] != null ? day + 1 : log[day] != null ? day : day - 1, best = null, run = 0, long = 0, last = null;
  while (log[d] != null) { n++; d--; }
  Object.keys(log).map(Number).sort(function(a, b){ return a - b; }).forEach(function(k){ run = last === k - 1 ? run + 1 : 1; last = k; long = Math.max(long, run); best = Math.max(best == null ? 0 : best, log[k]); });
  return { cur: n, long: long, best: best, played: Object.keys(log).length };
}
/* TWO DEVICES, ONE ACCOUNT. The days are a union. For a day both have, a finished
   one beats one still going, the first one finished stands, and between two still
   going the one further along does. The log follows the day it came from, and
   where the days themselves are gone and two scores disagree, the lower stands. */
function stable(x){ return x && typeof x === 'object' ? Array.isArray(x) ? '[' + x.map(stable).join() + ']' : '{' + Object.keys(x).sort().map(function(k){ return k + ':' + stable(x[k]); }).join() + '}' : JSON.stringify(x) || 'null'; }
function pickDay(x, y){
  if (!x || !y) return x || y;
  var n = (y.done ? 1 : 0) - (x.done ? 1 : 0) || (x.done ? (+x.at || 0) - (+y.at || 0) : (y.p || []).length - (x.p || []).length);
  return n < 0 || (n === 0 && stable(x) <= stable(y)) ? x : y;
}
function merge(a, b){
  a = clean(a); b = clean(b);
  var out = { days: {}, log: {}, film: {} };
  Object.keys(Object.assign({}, a.film, b.film)).forEach(function(k){ out.film[k] = pickFilm(a.film[k], b.film[k], k); });
  Object.keys(Object.assign({}, a.days, b.days)).forEach(function(k){ out.days[k] = pickDay(a.days[k], b.days[k]); });
  Object.keys(Object.assign({}, a.log, b.log)).forEach(function(k){ var x = a.log[k], y = b.log[k]; out.log[k] = x == null ? y : y == null ? x : Math.min(x, y); });
  Object.keys(out.days).forEach(function(k){ if (out.days[k].done) out.log[k] = out.days[k].s; });
  trim(out.days, KEEP); trim(out.log, LOG_KEEP);
  return out;
}
/* what goes to the account: the last few days in full, and every score */
function pack(st){ st = clean(st); return { days: trim(st.days, 3), log: st.log, film: st.film }; }
/* only ever grows under merge: the newest day, days finished, how far into it, then
   the real games: one each, and one for each mark picked up on a replay. The days come first, so a shelf that is behind on them stays
   behind. Fits the shelf's 32 bits until 2059. */
function progress(st){ st = clean(st); var k = Object.keys(st.days).map(Number).filter(isFinite), last = k.length ? Math.max.apply(null, k) : 0; return (last * 1024 + Math.min(127, Object.keys(st.log).length) * 8 + (last ? Math.min(7, (st.days[last].p || []).length) : 0)) * 64 + Math.min(63, Object.keys(st.film).reduce(function(n, k){ var b = +st.film[k][4] || 0; return n + 1 + (b & 1) + (b >> 1 & 1); }, 0)); }
function empty(st){ st = clean(st); return !Object.keys(st.days).length && !Object.keys(st.log).length && !Object.keys(st.film).length; }

/* ─── the board ────────────────────────────────────────────────────────────
   THE BOARD COUNTS READS, NOT SPEED. How fast you answered is a number only this
   page ever sees, so a script could send any it liked. The server is sent which
   option was picked in each play and nothing else. It deals the day itself, with
   this file, and grades the answers (functions/_floor-general/api.js). */
var BOARD_MAX = READ.best * N;
function boardOf(day, picks){
  var set = deal(day);
  if (!Array.isArray(picks) || picks.length !== set.length) return null;
  var out = { day: day, picks: [], score: 0, best: 0 };
  for (var i = 0; i < set.length; i++) {
    var p = picks[i], sc = byId(set[i]);
    if (!Array.isArray(p) || p[0] !== set[i] || !Number.isInteger(p[1]) || p[1] < -1 || p[1] >= sc.o.length) return null;
    var g = gradeOf([p[0], p[1]]);
    out.picks.push(p[1]); out.score += READ[g]; if (g === 'best') out.best++;
  }
  return out;
}
/* what a day counts on the board, off a finished day's own answers */
function readsOf(d){ return d.p.reduce(function(a, p){ return a + READ[gradeOf(p)]; }, 0); }
/* A run can be posted on its own day, and for GRACE hours after, so one that ran
   past midnight still counts. The server holds the same rule. */
var GRACE = 3;
function postable(day, t){ var now = t == null ? Date.now() : +t, d = dayOf(now); return d === day || (d === day + 1 && now < startOf(d) + GRACE * 36e5); }

/* ─── what is said ─────────────────────────────────────────────────────── */

/* a real game's own numbers (real.js x) go in the same way */
function say(sc, line){ return String(line).replace(/\{(\w+)\}/g, function(all, k){ return k === 'clock' ? sc.clock : k === 'lead' ? Math.abs(sc.mar || 0) : sc.x && sc.x[k] != null ? sc.x[k] : all; }); }
function holdOf(sc){ return sc.o.filter(function(o){ return o.k === 'hold'; })[0] || null; }
/* NO CALL IS A MISSED READ ON EVERY PLAY, one where the read is to hold it too, or
   doing nothing would score best. So this line has to be true on every play: no
   call was made, and the court shows the ball being taken. It never says you held
   it, because on some plays that is the answer. */
function lateLine(sc){ var h = holdOf(sc); return 'You never made the call, so they came and took it.' + (h ? ' ' + h.rl + ' only counts if you press it.' : ''); }
function caps(s){ return s.charAt(0).toUpperCase() + s.slice(1); }
/* the bar's word for how it stands */
function bugWord(sc){ return sc.cx || (sc.game ? (sc.mar > 0 ? 'UP ' + sc.mar : sc.mar < 0 ? 'DOWN ' + -sc.mar : 'TIED') : 'SHOT CLOCK'); }
/* THE SHARE GIVES NOTHING AWAY: the marks and the score, no play and no answer. */
var SQ = { best: '\uD83D\uDFE9', fine: '\uD83D\uDFE8', poor: '\uD83D\uDFE7', bad: '\uD83D\uDFE5', late: '\u2B1B' };
function numberOf(day){ return day - ANCHOR + 1; }
function shareText(d, day, run, url){
  return 'Floor General #' + numberOf(day) + '\n' + d.p.map(function(p){ return SQ[gradeOf(p)]; }).join('') + '\n'
    + 'Basketball IQ ' + d.s + ' (' + letter(d.s) + ')' + (run > 1 ? ' \u00b7 ' + run + ' days straight' : '') + '\n'
    + 'Same five plays for everyone. What\'s your IQ?\n' + url;
}

/* ─── a play, run ──────────────────────────────────────────────────────── */

var DT = 1 / 60;
/* a defender in front of his man: possession.js's own guardSpot */
function front(o, gap){ var dx = -o[0], dy = 5.25 - o[1], d = hyp(dx, dy) || 1, g = Math.min(gap, d * 0.6); return [o[0] + dx / d * g, o[1] + dy / d * g]; }
/* where all ten are at the decision, before any mirror */
function spots(sc){
  var off = [sc.you].concat(sc.m);
  return { off: off, def: sc.d.map(function(d, i){ return typeof d === 'number' ? front(off[i], d) : d; }) };
}
function pathOf(at, from, via, k, seed){
  var a = from, r = rngOf(seed);
  if (!a) a = [clamp(at[0] + (r() - 0.5) * 5, -24, 24), clamp(at[1] + (r() - 0.3) * 4, 2.5, 46.5)];
  /* a curve through all three, so nobody turns on a corner */
  var c = via ? [2 * via[0] - (a[0] + at[0]) / 2, 2 * via[1] - (a[1] + at[1]) / 2] : [(a[0] + at[0]) / 2 + (r() - 0.5) * 2, (a[1] + at[1]) / 2 + (r() - 0.5) * 2];
  return function(u){ var v = 1 - u; return [v * v * a[0] + 2 * v * u * c[0] + u * u * at[0], v * v * a[1] + 2 * v * u * c[1] + u * u * at[1]]; };
}
function start(spec){
  var sc = spec.sc, s = spec.flip || 1, Q = spots(sc), f = sc.f || {}, v = sc.v || {}, seed = String(spec.seed);
  var mir = function(p){ return p && [p[0] * s, p[1]]; };
  var st = {
    spec: spec, driver: driver, sc: sc, kind: 'iq', role: 'guard', set: { run: !!sc.run }, t: 0, tick: 0,
    clock: sc.clock, off: [], def: [], ball: { at: 0, fly: null }, end: null, over: null, events: [], hist: [],
    cool: { hold: 0 }, burst: 0, move: null, lastMove: null, gather: null, backing: false, stamina: 1, tired: false, sprinting: false,
    phase: 'lead', lead: sc.lead || (sc.run ? 2.6 : 2.3), readT: 0, think: spec.think || thinkOf(sc), choice: null, ms: null,
    used: Math.max(0, +spec.used || 0) / 1000, inb: null,
    aim: 0, free: false, pt: 0, rng: rngOf(seed), paths: { off: [], def: [] },
  };
  Q.off.forEach(function(p, i){ var fr = i ? (f.m || {})[i] : f.you, vi = i ? (v.m || {})[i] : v.you; st.paths.off.push(pathOf(mir(p), mir(fr), mir(vi), i, seed + ':o' + i)); });
  Q.def.forEach(function(p, i){ st.paths.def.push(pathOf(mir(p), mir((f.d || {})[i]), mir((v.d || {})[i]), i, seed + ':d' + i)); });
  ['off', 'def'].forEach(function(side){ st.paths[side].forEach(function(path, i){ var p = path(0); st[side].push({ x: p[0], y: p[1], vx: 0, vy: 0, side: side, k: i, bite: 0, air: 0 }); }); });
  /* a dead ball: the clock waits on the number for the catch, and the man
     throwing it in stands out of bounds until he has */
  if (inbound(sc) && (f.m || {})[sc.feed]) st.inb = { from: mir(f.m[sc.feed]), to: mir(sc.m[sc.feed - 1]), t: null };
  st.clock = sc.clock + (st.inb ? 0 : st.lead);
  if (sc.feed) st.ball = { at: sc.feed, fly: null };
  st.outs = sc.o.map(function(o, i){ return o.k === 'pass' ? { i: i, to: o.to } : null; }).filter(Boolean);
  /* the stick at rest points at nobody in particular: the first man across the
     floor, which is never a hint */
  st.outs.sort(function(a, b){ return Q.off[a.to][0] * s - Q.off[b.to][0] * s; });
  st.aim = st.outs.length ? st.outs[0].to : 0;
  return st;
}
function put(m, p, dt){ m.vx = (p[0] - m.x) / dt; m.vy = (p[1] - m.y) / dt; m.x = p[0]; m.y = p[1]; }
/* run him to a spot */
function run(m, tx, ty, vmax){
  var dx = tx - m.x, dy = ty - m.y, d = hyp(dx, dy), w = d < 0.15 ? 0 : Math.min(vmax, d * 7), ax = clamp((d ? dx / d * w : 0) - m.vx, -1, 1), ay = clamp((d ? dy / d * w : 0) - m.vy, -1, 1);
  m.vx += ax; m.vy += ay; m.x = clamp(m.x + m.vx * DT, -24.6, 24.6); m.y = clamp(m.y + m.vy * DT, 0.6, 46.9);
}
function apart(st){
  for (var a = 0; a < 5; a++) for (var c = 0; c < 5; c++) { var o = st.off[a], e = st.def[c], dx = o.x - e.x, dy = o.y - e.y, d = hyp(dx, dy); if (d > 0 && d < 2) { e.x -= dx / d * (2 - d); e.y -= dy / d * (2 - d); } }
}
function step(st, input){
  if (st.end) return st;
  input = input || {};
  st.t += DT; st.tick++;
  if (st.phase === 'lead') lead(st, input);
  else if (st.phase === 'read') read(st, input);
  else play(st, input);
  return st;
}
function inbound(sc){ return (sc.c === 'inb' || !!sc.inb) && !!sc.feed; }
/* out of bounds until the ball is gone, then onto the floor to be a man you can throw to */
function stepIn(st){ var q = st.inb, u = q.t == null ? 0 : clamp((st.t - q.t) / (st.lead - q.t), 0, 1); u = u * (2 - u); return [q.from[0] + (q.to[0] - q.from[0]) * u, q.from[1] + (q.to[1] - q.from[1]) * u]; }
function lead(st){
  if (!st.inb) st.clock -= DT;
  var u = Math.min(1, st.t / st.lead), sc = st.sc;
  ['off', 'def'].forEach(function(side){ st[side].forEach(function(m, i){ var p = st.paths[side][i](u), thrower = st.inb && side === 'off' && i === sc.feed, sway = thrower ? 0 : (1 - u) * 0.35 * Math.sin(st.t * 5 + i * 1.9 + (side === 'def' ? 1 : 0)); if (thrower) p = stepIn(st); put(m, [p[0] + sway, p[1]], DT); }); });
  if (sc.feed) {
    var B = st.ball, A = st.off[sc.feed], len = hyp(A.x - st.off[0].x, A.y - st.off[0].y), dur = len / 38 + 0.12;
    if (B.at === sc.feed && st.t >= st.lead - dur - 0.12) { st.ball = { at: null, fly: { from: sc.feed, to: 0, t: 0, dur: dur, pick: null } }; st.events.push({ t: st.t, kind: 'pass', to: 0 }); if (st.inb) st.inb.t = st.t; }
    else if (B.fly) { B.fly.t += DT; if (B.fly.t >= B.fly.dur) st.ball = { at: 0, fly: null }; }
  }
  if (u >= 1) { st.clock = sc.clock; st.ball = { at: 0, fly: null }; st.phase = 'read'; st.readT = st.used; st.free = false; }
}
/* what the thumbs are asking for, as an option */
function asked(st, input){
  var o = st.sc.o, k = input.hold || input.shoot ? 'shoot' : input.sprint ? 'drive' : input.move === 'hold' ? 'hold' : null;
  if (input.pick != null) return input.pick;
  if (input.pass) { for (var j = 0; j < o.length; j++) if (o[j].k === 'pass' && o[j].to === input.pass) return j; return -1; }
  if (k) for (var i = 0; i < o.length; i++) if (o[i].k === k) return i;
  return -1;
}
function read(st, input){
  st.off.concat(st.def).forEach(function(m){ m.vx *= 0.82; m.vy *= 0.82; m.x += m.vx * DT * 0.35; m.y += m.vy * DT * 0.35; });
  st.readT += DT;
  if (st.spec.pick != null) { input = { pick: st.spec.pick }; st.spec.pick = null; }
  /* a button held since before the floor stopped is not a decision */
  if (!st.free) { if (input.hold || input.shoot || input.sprint) { if (st.readT < st.think) return; input = {}; } else st.free = true; }
  var i = asked(st, input);
  if (i < 0 && st.readT < st.think) return;
  choose(st, i, input);
}
function choose(st, i, input){
  var sc = st.sc;
  st.choice = i; st.ms = Math.round(Math.min(st.readT, st.think) * 1000); st.phase = 'play'; st.pt = 0; st.free = true;
  if (st.spec.onPick) st.spec.onPick(i, st.ms);
  if (i < 0) { st.act = { k: 'late' }; return; }
  st.act = sc.o[i];
  if (st.act.k === 'pass') throwTo(st, 0, st.act.to, st.act.by);
  if (st.act.k === 'shoot' && input.shoot) shot(st, 0, input.shoot);
}
function flipX(st, p){ return p && [p[0] * (st.spec.flip || 1), p[1]]; }
function throwTo(st, from, to, by){
  var A = st.off[from], B = st.off[to], at = flipX(st, st.act.at), hit = at && from === 0 ? { x: B.x + (at[0] - B.x) * 0.55, y: B.y + (at[1] - B.y) * 0.55 } : B, dur = hyp(A.x - hit.x, A.y - hit.y) / 38 + (st.act.lob ? 0.3 : 0.12);
  st.ball = { at: null, fly: { from: from, to: to, t: 0, dur: dur, pick: by == null ? null : by, pickT: dur * 0.62 } };
  st.events.push({ t: st.t, kind: 'pass', to: to });
}
function near(st, m, not){ var b = -1, bd = 1e9; st.def.forEach(function(d, i){ if (i === not) return; var q = hyp(d.x - m.x, d.y - m.y); if (q < bd) { bd = q; b = i; } }); return b; }
function shot(st, who, rel){
  var m = st.off[who], a = st.act, z = SIM.zoneOf(m), sh = { kind: 'shot', who: who, zone: z, open: SIM.openOf(st, m), rel: rel ? clamp(+rel.rel || 0, -1, 1) : 0.6, green: !!(rel && rel.green), at: { x: m.x, y: m.y } };
  if (who === 0 && a.k === 'drive') { sh.drive = true; sh.fin = a.fin || (z === 'rim' ? 'layup' : null); if (sh.fin === 'mid') sh.fin = null; if (!sh.fin) delete sh.fin; }
  if (st.clock < 0.1) st.clock = 0.1;
  st.end = sh; st.events.push({ t: st.t, kind: 'end', end: sh });
}
function lose(st, how, by){ st.end = { kind: how === 'clock' ? 'clock' : 'turnover', how: how, by: by, after: how === 'picked' ? 'pass' : 'dribble' }; st.events.push({ t: st.t, kind: 'end', end: st.end }); }
/* an ending with no shot in it: st.over says which, and the men settle */
function over(st, how){ if (!st.over) st.over = { how: how, t: 0 }; }
function play(st, input){
  var a = st.act, you = st.off[0], B = st.ball, i, fl = st.spec.flip || 1;
  st.pt += DT;
  if (st.over) { st.over.t += DT; st.off.concat(st.def).forEach(function(m){ run(m, m.x, m.y, 0.01); }); return; }
  st.clock = Math.max(0, st.clock - DT * (a.k === 'hold' && a.e !== 'new' ? Math.max(1, st.sc.clock / 3.2) : 1));
  /* the ball */
  if (B.fly) {
    B.fly.t += DT;
    if (B.fly.pick != null && B.fly.t >= B.fly.pickT) return lose(st, 'picked', B.fly.pick);
    if (B.fly.t >= B.fly.dur) { st.ball = B = { at: B.fly.to, fly: null }; st.caught = st.pt; st.events.push({ t: st.t, kind: 'catch', who: B.at }); }
  }
  var with0 = B.at === 0, to = a.k === 'pass' ? a.to : 0, tgt = to ? st.off[to] : you, spot = flipX(st, a.at);
  /* your side */
  for (i = 1; i < 5; i++) if (i === to && spot) run(st.off[i], spot[0], spot[1], 17); else run(st.off[i], st.off[i].x, st.off[i].y, 6);
  if (a.k === 'drive' && with0) { var dt = flipX(st, a.to) || [clamp(you.x * 0.3, -2.2, 2.2), 7.2]; run(you, dt[0], dt[1], 18); st.sprinting = true; }
  else if (a.k === 'hold' || a.k === 'late') { var home = a.e === 'last' && st.clock < 2.6 ? [you.x * 0.5, 25] : a.k === 'late' || a.e === 'strip' ? [you.x, you.y] : [you.x * 0.98, Math.min(38, st.sc.you[1] + 6)]; run(you, home[0], home[1], a.e === 'last' ? 10 : 8); }
  else run(you, you.x, you.y, 5);
  /* theirs: the man in the lane jumps it, the nearest closes out, the rest shade over */
  var who = B.fly ? B.fly.to : B.at || 0, m = st.off[who], cl = a.k === 'pass' ? (a.cl != null ? a.cl : near(st, a.then ? m : tgt, -1)) : 0;
  st.def.forEach(function(d, j){
    if (B.fly && B.fly.pick === j) { var A = st.off[B.fly.from], T2 = st.off[B.fly.to]; return run(d, A.x + (T2.x - A.x) * 0.62, A.y + (T2.y - A.y) * 0.62, 30); }
    if (a.by === j && a.k === 'drive') { var lead2 = a.how === 'charge' ? 0.35 : 0.2; return run(d, you.x + (0 - you.x) * lead2, you.y + (5.25 - you.y) * lead2, a.how === 'charge' ? 12 : 17); }
    if (a.k === 'pass' && j === cl) { var g = front([m.x, m.y], a.g === 'best' ? 6 : a.g === 'fine' ? 4.5 : 2.8); return run(d, g[0], g[1], a.g === 'best' ? 9 : spot ? 11 : 13); }
    if (a.k === 'drive' && j === 0) return run(d, you.x, you.y + 3, 14);
    if (a.k === 'shoot' && j === near(st, you, -1)) { var s0 = front([you.x, you.y], a.g === 'best' ? 5.5 : 2.6); return run(d, s0[0], s0[1], a.g === 'best' ? 8 : 12); }
    if ((a.k === 'late' || a.e === 'strip' || a.e === 'foul' || a.e === 'foul0') && j === 0) return run(d, you.x, you.y, a.e === 'foul0' && st.clock > 1.5 ? 1 : 15);
    var own = st.off[j], gs = front([own.x, own.y], a.k === 'hold' ? 4 : 4.5); run(d, gs[0], gs[1], a.k === 'hold' ? 11 : 8);
  });
  apart(st);
  /* how it ends */
  if (a.then && B.at === a.then) { if (st.pt - st.caught > 0.3) shot(st, a.then, null); return; }
  if (a.k === 'pass' && B.at === to) {
    var wait = st.pt - st.caught, there = !spot || hyp(m.x - spot[0], m.y - spot[1]) < 1.6;
    if (a.then) { if (wait > 0.35) throwTo(st, to, a.then, null); return; }
    if (a.new) { if (wait > 0.7) over(st, 'new'); return; }
    if ((there && wait > 0.32) || wait > 1.1 || (st.clock <= 0.12 && wait > 0.05)) shot(st, to, null);
  } else if (a.k === 'shoot') {
    if (input.shoot) shot(st, 0, input.shoot);
    else if (!input.hold && st.pt > 0.25) shot(st, 0, null);
  } else if (a.k === 'drive') {
    var end = flipX(st, a.to) || [0, 7.2], left = hyp(you.x - end[0], you.y - end[1]), byD = a.by == null ? 99 : hyp(st.def[a.by].x - you.x, st.def[a.by].y - you.y);
    if (a.by != null && st.pt > 0.22 && (byD < 2.7 || left < 1 || st.pt > 1.4)) return lose(st, a.how || 'stripped', a.by);
    if (a.by == null && (left < 1.2 || st.pt > 2.2)) shot(st, 0, null);
  } else if (a.k === 'late' || a.e === 'strip') {
    if (st.pt > 0.9 || hyp(st.def[0].x - you.x, st.def[0].y - you.y) < 2.1 && st.pt > 0.5) lose(st, 'stripped', 0);
  } else if (a.k === 'hold') {
    if (a.e === 'new' && st.pt > 1.5) over(st, 'new');
    if ((a.e === 'foul' && st.pt > 1 && hyp(st.def[0].x - you.x, st.def[0].y - you.y) < 2.6) || (a.e === 'foul' && st.pt > 2.6)) over(st, 'foul');
    if (a.e === 'foul0' && st.clock < 0.9) over(st, 'foul0');
    if (a.e === 'vio' && st.clock <= 0) lose(st, 'clock');
    if (a.e === 'last' && st.clock < 0.9) shot(st, 0, null);
  }
}
/* did it go in: the play's own chance, nudged by your release on your own shot */
function made(st){
  var e = st.end, a = st.act;
  if (!e || e.kind !== 'shot') return false;
  var p = a.p != null ? a.p : a.k === 'hold' ? 0.5 : MAKE[a.g];
  if (a.k === 'shoot') p = p >= 1 ? 1 : clamp(p * (0.75 + 0.25 * e.rel) + (e.green && e.open > 0 ? 0.12 : 0), 0, 1);
  return rngOf(st.spec.seed + ':made:' + st.choice)() < p;
}
/* THE KEYS ARE THE PAINTER'S, BY PLACE: its first extra button is Q, its second R.
   So Drive is always first and Hold (or Reset) always second, and a play with a
   hold and no drive keeps an empty first place (court.js takes it off the page).
   A pass is J at the man the stick is on, or the man's own number (ui.js). */
var KEY_OF = { drive: 'Q', hold: 'R', shoot: 'Space', pass: 'J' };
var driver = {
  start: start, step: step,
  answer: function(st){ return { i: 0, extra: {}, made: made(st), end: st.end }; },
  /* the buttons: Shoot and Pass are the painter's, these are the rest */
  moves: function(st){ var h = holdOf(st.sc), d = st.sc.o.some(function(o){ return o.k === 'drive'; }); return (d ? [{ id: 'burst', label: 'Drive' }] : h ? [{ id: 'none', label: '' }] : []).concat(h ? [{ id: 'hold', label: h.rl }] : []); },
  /* the man the stick points at, among the men who are a choice */
  target: function(st, stick){
    if (st.phase !== 'read' || !st.outs.length) return 0;
    var sx = stick ? +stick[0] || 0 : 0, sy = stick ? +stick[1] || 0 : 0;
    if (hyp(sx, sy) > 0.3) { var bv = -2, you = st.off[0]; st.outs.forEach(function(q){ var o = st.off[q.to], dx = o.x - you.x, dy = you.y - o.y, n = hyp(dx, dy) || 1, v = (dx * sx + dy * sy) / n / hyp(sx, sy); if (v > bv) { bv = v; st.aim = q.to; } }); }
    return st.aim;
  },
  /* THE COURT GIVES NO HINTS. Every pass line is the same colour and nobody
     off the ball wears the open man's green mark until you have decided. */
  lane: function(st, k){ return st.choice == null ? 0.7 : SIM.laneSafe(st, k); },
  open: function(st, m){ return m === st.off[0] ? SIM.openOf(st, m) : -1; },
};
/* THE SIMULATION WITH ROOM FOR A DRIVER. A copy of possession.js's own calls that
   asks st.driver first and is the plain function when there is none. court.js
   hands this to the painter. hoops/possession.js itself is never changed. */
function drive(base){
  var on = function(name, mine){ return function(a, b){ return a && a.driver ? a.driver[mine](a, b) : base[name](a, b); }; };
  return Object.assign({}, base, {
    start: on('start', 'start'), step: on('step', 'step'), movesOf: on('movesOf', 'moves'), passTarget: on('passTarget', 'target'), laneSafe: on('laneSafe', 'lane'), openOf: on('openOf', 'open'),
    answerOf: function(card, st){ return st && st.driver ? st.driver.answer(st) : base.answerOf(card, st); },
  });
}
function specFor(sc, day, o){
  o = o || {};
  return Object.assign({ kind: 'iq', driver: driver, sc: sc, seed: 'iq:' + day + ':' + sc.id, flip: flipOf(day, sc.id), you: { n: '', rt: { sho: 78, fin: 78, ath: 78, iq: 78, pla: 78, reb: 60, def: 70 }, pos: 'PG' }, mates: [1, 2, 3, 4].map(function(){ return { n: '', ovr: 75, real: 1 }; }), opp: 75 }, o);
}

var API = {
  REAL: REAL, shelve: shelve, fileReal: fileReal, filmOf: filmOf,
  HISTORY: HISTORY, MARK: MARK, madeHistory: madeHistory, realPoints: realPoints, marksOf: marksOf, replayReal: replayReal,
  API_VERSION: API_VERSION, KEY: KEY, N: N, READ: READ, SPEED: SPEED, GRADES: GRADES, GRADE_WORD: GRADE_WORD, LETTERS: LETTERS, THINK: THINK, MAKE: MAKE, REST: REST, ANCHOR: ANCHOR,
  CATS: BOOK.CATS, PLAYS: BOOK.PLAYS, byId: byId, dayOf: dayOf, nextAt: nextAt, deal: deal, flipOf: flipOf, numberOf: numberOf,
  thinkOf: thinkOf, speedPts: speedPts, points: points, letter: letter, gradeOf: gradeOf, scoreOf: scoreOf, bestOf: bestOf,
  clean: clean, today: today, file: file, streak: streak, merge: merge, pack: pack, progress: progress, empty: empty, stable: stable, isoOf: isoOf, numOf: numOf, startOf: startOf,
  BOARD_MAX: BOARD_MAX, boardOf: boardOf, readsOf: readsOf, GRACE: GRACE, postable: postable,
  say: say, lateLine: lateLine, holdOf: holdOf, inbound: inbound, KEY_OF: KEY_OF, caps: caps, bugWord: bugWord, shareText: shareText, SQ: SQ, spots: spots, specFor: specFor, drive: drive,
};
if (isNode) module.exports = API;
if (root) root.FG = API;
})(typeof window !== 'undefined' ? window : null);
