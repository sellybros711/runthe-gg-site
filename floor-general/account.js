/* Floor General: whose record this is, the account's copy of it, and the board.
 *
 * window.FG_ACCOUNT. Everything fails soft. With no account, no network, or the
 * board not open yet, the game plays the same and the day stays on this device.
 *
 * THE ACCOUNT IS THE SITE'S OWN (arcade/auth.js, RTG_AUTH, and its one sign in
 * sheet). They load after the game (defer), so a slow or blocked library never
 * holds the first play up. Nothing here opens the sheet but a press.
 *
 * ONE RECORD A PERSON, NOT A BROWSER. A guest's days are under FG.KEY and an
 * account's under FG.KEY + ':' + its id, so one player never wears another's
 * streak on a shared phone. Signing in moves the guest's days into the account.
 *
 * THE ACCOUNT'S COPY is one slot on the site's shelf (assets/cloudsave.js, the
 * ps_saves table every game here uses). It is read before it is written and the
 * two are merged (engine.js merge), so it never takes a day away.
 *
 * THE BOARD (supabase/204). Reading is two database functions anybody can call.
 * Posting goes through the site's own server (functions/_floor-general), which is
 * sent the options picked and grades them itself.
 */
(function(){
'use strict';
var FG = window.FG;
if (!FG) return;
var SB_URL = window.FG_SB_URL || 'https://jcrrxqfpdelrmvjuihnm.supabase.co';
var SB_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpjcnJ4cWZwZGVscm12anVpaG5tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA3OTY5NjIsImV4cCI6MjA5NjM3Mjk2Mn0.wyjoZpa2yRW-l38-KMGqBvEgTlW9v1KheNye7csWAlM';
var WHO = 'floor-general.who', GAME = 'floor_general', SLOT = 'daily';
var A = function(){ return window.RTG_AUTH || null; };
var uid = null, name = null, ready = false, subs = [];
try { uid = localStorage.getItem(WHO) || null; } catch (e) {}

/* ─── the record ───────────────────────────────────────────────────────── */
function keyOf(who){ return who ? FG.KEY + ':' + who : FG.KEY; }
function read(who){ try { return FG.clean(JSON.parse(localStorage.getItem(keyOf(who)) || 'null')); } catch (e) { return FG.clean(null); } }
function write(who, st){ try { localStorage.setItem(keyOf(who), JSON.stringify(st)); } catch (e) {} }
function load(){ return read(uid); }
function save(st){ write(uid, st); push(); }

/* THE READ CLOCK, KEPT. How much of a play's clock is already spent, so a reload
   or the X never gives any of it back. One play is ever open, so it is one row,
   on this device only, and it only goes up. A guest who signs in keeps it. */
var HELD = FG.KEY + '.clock', FILM = FG.KEY + '.film.clock';
function heldRow(){ try { return JSON.parse(localStorage.getItem(HELD) || 'null') || {}; } catch (e) { return {}; } }
function held(day, id){ var r = heldRow(); return r.day === day && r.id === id && (!r.who || r.who === uid) ? Math.max(0, +r.ms || 0) : 0; }
/* the Film Room keeps its own, a row a scenario, so opening one never wipes the
   clock of a daily read left half way */
function films(){ try { return JSON.parse(localStorage.getItem(FILM) || 'null') || {}; } catch (e) { return {}; } }
function heldFilm(id){ return Math.max(0, +films()[id] || 0); }
function holdFilm(id, ms){ var r = films(); if (!(ms > (+r[id] || 0))) return; r[id] = Math.round(ms); try { localStorage.setItem(FILM, JSON.stringify(r)); } catch (e) {} }
function hold(day, id, ms){ if (!(ms > held(day, id))) return; try { localStorage.setItem(HELD, JSON.stringify({ day: day, id: id, ms: Math.round(ms), who: uid })); } catch (e) {} }

/* ─── the account's copy ───────────────────────────────────────────────── */
function shelf(){ return signedIn() ? window.RTG_SAVE || null : null; }
function push(){
  var S = shelf(), who = uid; if (!S) return Promise.resolve(null);
  return S.queue(GAME, SLOT, function(){ var st = read(who); return FG.empty(st) || uid !== who ? null : { payload: FG.pack(st), progress: FG.progress(st) }; }).then(function(r){
    /* the shelf was further along: take what it has, and send the two together */
    if (r && r.ok === false && r.payload && uid === who) { write(who, FG.merge(read(who), r.payload)); say(); return S.queue(GAME, SLOT, function(){ var st = read(who); return { payload: FG.pack(st), progress: FG.progress(st) }; }); }
    return r;
  });
}
/* read first, then merge, then send only if the shelf is behind */
function pull(){
  var S = shelf(), who = uid; if (!S) return Promise.resolve(false);
  return S.get(GAME, SLOT).then(function(r){
    if (uid !== who || (!r && S.offline)) return false;
    var mine = read(who), theirs = r && r.payload, both = FG.merge(mine, theirs), moved = FG.stable(both) !== FG.stable(mine);
    if (moved) write(who, both);
    if (!FG.empty(both) && FG.stable(FG.pack(both)) !== FG.stable(FG.pack(theirs))) push();
    return moved;
  });
}

/* ─── who is here ──────────────────────────────────────────────────────── */
function signedIn(){ var a = A(); return !!(uid && a && a.token && a.token()); }
function say(){ subs.forEach(function(f){ try { f(); } catch (e) {} }); }
function heard(s){
  if (!s || !s.resolved) return;
  var was = uid, first = !ready;
  ready = true; name = s.signedIn ? s.name || null : null;
  uid = s.signedIn && s.userId ? s.userId : null;
  try { if (uid) localStorage.setItem(WHO, uid); else localStorage.removeItem(WHO); } catch (e) {}
  if (uid && (first || was !== uid)) {
    var guest = read(null);
    if (!FG.empty(guest)) { write(uid, FG.merge(read(uid), guest)); try { localStorage.removeItem(FG.KEY); } catch (e) {} }
    pull().then(function(){ return catchUp(); }).then(say, say);
  }
  say();
}
function wire(){ var a = A(); if (a && a.onChange) { a.onChange(heard); try { heard(a.state()); } catch (e) {} } }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
function signIn(){ if (window.RTGAuthUI) window.RTGAuthUI.open(signedIn() ? 'account' : 'signin'); else return false; return true; }

/* ─── the board ────────────────────────────────────────────────────────── */
function rpc(fn, body){
  var a = A(), tok = a && a.token ? a.token() : null;
  return fetch(SB_URL + '/rest/v1/rpc/' + fn, { method: 'POST', body: JSON.stringify(body || {}), headers: { apikey: SB_ANON, Authorization: 'Bearer ' + (tok || SB_ANON), 'Content-Type': 'application/json' } })
    .then(function(r){ return r.status === 404 ? { state: 'soon' } : r.ok ? r.json().then(function(rows){ return Array.isArray(rows) ? { state: 'open', rows: rows } : { state: 'offline' }; }) : { state: 'offline' }; })
    .catch(function(){ return { state: 'offline' }; });
}
function board(day){ return rpc('floor_general_board', { p_day: FG.isoOf(day), p_limit: 50 }); }
function streaks(){ return rpc('floor_general_streak_board', { p_limit: 50 }); }

/* A finished day, once. Answers { state, rank, players, ... }: 'in' when the board
   holds it, 'soon' before the board is open, 'shut' when its day is over, 'out'
   signed out, 'offline' to try again. What it said is kept with the day. */
var posting = {};
function post(day){
  var who = uid, d = load().days[day];
  if (!d || !d.done) return Promise.resolve({ state: 'none' });
  if (!signedIn()) return Promise.resolve({ state: 'out' });
  if (posting[who + day]) return posting[who + day];
  if (!FG.postable(day)) return Promise.resolve({ state: d.board ? 'in' : 'shut' });
  var p = fetch('/api/floor-general/score', { method: 'POST', headers: { Authorization: 'Bearer ' + A().token(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ day: FG.isoOf(day), picks: d.p.map(function(x){ return [x[0], x[1]]; }) }) })
    .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){
      if (r.ok && j && j.rank) { var st = read(who); if (st.days[day] && !st.days[day].board) { st.days[day].board = 1; write(who, st); if (uid === who) push(); } return Object.assign({ state: 'in' }, j); }
      return { state: j && j.error === 'not open' ? 'soon' : r.status === 409 || r.status === 400 ? 'shut' : 'offline' };
    }); })
    .catch(function(){ return { state: 'offline' }; })
    .then(function(x){ delete posting[who + day]; return x; });
  posting[who + day] = p;
  return p;
}
/* a run that finished signed out, or with no signal, or minutes before midnight */
function catchUp(){
  var st = load(), now = FG.dayOf();
  return Promise.all([now - 1, now].filter(function(d){ var r = st.days[d]; return r && r.done && !r.board && FG.postable(d); }).map(post));
}

window.FG_ACCOUNT = { API_VERSION: 1, load: load, save: save, held: held, hold: hold, heldFilm: heldFilm, holdFilm: holdFilm, signedIn: signedIn, name: function(){ return name; }, ready: function(){ return ready; }, on: function(f){ subs.push(f); }, signIn: signIn,
  post: post, board: board, streaks: streaks, catchUp: catchUp };
})();
