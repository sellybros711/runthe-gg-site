/* 4th and What: Head to Head, the shootout from the 10 (the owner, 2026-12-10:
 * "build it as shown").
 *
 * The owner's words: "you pick a defensive play and your friend draws an
 * offense play to try to beat it", "like college football overtimes in 3rd OT
 * or later where you do 1 play back and forth (let's say from the 10), until
 * someone gets a stop."
 *
 * The ball is on the 10, 4th and goal, the NFL, the middle of the field. Only
 * a touchdown counts. Each round both sides defend once and snap once. The
 * side on defense picks one of the seven calls and the look (Show it, or
 * Disguise it: another shell, rotated at the snap), and the other draws a play
 * and snaps it against that hidden call. Both snaps in a round use the round's
 * seed. One scores and the other is stopped: the scorer wins. Otherwise
 * another round. Who defends first alternates by round: A (who started it) in
 * odd rounds, B in even ones.
 *
 * THE ACTIONS. A shootout is one list of actions in a fixed order. Round r is
 *   0 the first defender's call    1 the other side's play against it
 *   2 that side's call             3 the first defender's play against it
 * so who acts and what they do follow from the index alone. A link is sent
 * whenever the next action is the other side's: [call], [play, call], [play],
 * [call], [play, call], [play] and so on, and once more at the end.
 *
 * THE LINK carries the match seed, both names and every action so far: each
 * call and look, and each play as drawn. It never carries a result. Every
 * result is the engine's, run again from the round seed, the call and the
 * play (replay). The board bits it does carry (claims) are only what the
 * sender saw; nothing reads them to score.
 *
 * Bytes, then base64url: version, the seed (4), then a body XORed with a
 * stream off the seed (a light encoding, so the hidden call is not readable
 * at a glance), then a 16 bit check. A play is its formation, the moved men,
 * each route, block, run path and motion as points on a half yard grid, the
 * reads and play action. canon(play) is the play the link carries, so the
 * snap is always run on exactly what the other phone will run.
 *
 * Pure: no clock, no DOM, no Math.random. Plain script: window.FAW_H2H in the
 * page, module.exports in node (test/h2h.test.mjs).
 */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var req = function (n, g) { return root[g] || (typeof require === 'function' ? require(n) : null); };
  var RNG = req('./rng.js', 'FAW_RNG'), E = req('./engine.js', 'FAW_ENGINE'), C = req('./config.js', 'FAW_CONFIG'), FM = req('./formations.js', 'FAW_FORMATIONS');

  var VERSION = 1;
  /* Daily Defense's seven calls, in its order */
  var CALLS = ['cover0', 'cover1', 'cover1b', 'cover2', 'cover2b', 'cover3', 'cover3b'];
  var SHELLS = ['show', 'disguise'];
  var SETS = FM.SETS.map(function (s) { return s.id; });
  var WHO = FM.EDITABLE.slice();   /* QB, RB, WR1, WR2, SLOT, TE */
  var NAME_MAX = 12, MAX_ACTS = 240, MAX_PTS = 31, MAX_ROUTES = 6;

  /* ---------- the situation: 4th and goal from the 10 ---------- */
  var SPOT = 10;
  function scenario() {
    var s = JSON.parse(JSON.stringify(C.SCENARIO));
    s.down = 4; s.distance = SPOT; s.ballOn = SPOT; s.level = 'nfl'; s.hash = 'mid'; s.ballX = E.FIELD_W / 2;
    return s;
  }

  /* ---------- who does what ---------- */
  function other(side) { return side === 'A' ? 'B' : 'A'; }
  /* A defends first in odd rounds, B in even ones */
  function firstD(round) { return round % 2 === 1 ? 'A' : 'B'; }
  function roundOf(k) { return Math.floor(k / 4) + 1; }
  function kindOf(k) { return k % 2 === 0 ? 'call' : 'play'; }
  function actor(k) { var j = k % 4, f = firstD(roundOf(k)); return j === 0 || j === 3 ? f : other(f); }
  /* the round's seed, the same for both snaps of the round */
  function roundSeed(seed, round) {
    var r = RNG.mulberry32(((seed >>> 0) ^ Math.imul(round >>> 0, 0x9e3779b1)) >>> 0);
    r();
    return Math.floor(r() * 4294967296) >>> 0;
  }
  /* seeds for Test it first: their own stream, never the round's seed, so a
     test can never show the snap that counts */
  function testSeeds(seed, round, n) {
    var rs = roundSeed(seed, round), r = RNG.mulberry32((rs ^ 0x7e57c0de) >>> 0), out = [];
    while (out.length < n) { var s = Math.floor(r() * 4294967296) >>> 0; if (s !== rs) out.push(s); }
    return out;
  }

  /* ---------- names ---------- */
  function cleanName(s) {
    s = String(s == null ? '' : s);
    var out = '';
    for (var i = 0; i < s.length && out.length < NAME_MAX; i++) {
      var ch = s.charAt(i), code = s.charCodeAt(i);
      if (code >= 8208 && code <= 8213) { out += ' '; continue; } // any dash becomes a space
      if (/[A-Za-z0-9 '.]/.test(ch) || (ch.charCodeAt(0) > 191 && ch.toLowerCase() !== ch.toUpperCase())) out += ch;
    }
    return out.replace(/\s+/g, ' ').trim();
  }

  /* ---------- bytes ---------- */
  function Writer() { this.b = []; }
  Writer.prototype.u8 = function (v) { this.b.push(v & 255); };
  Writer.prototype.u32 = function (v) { v = v >>> 0; this.b.push(v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255); };
  Writer.prototype.co = function (v) { var q = Math.round((+v || 0) * 2); q = Math.max(-128, Math.min(127, q)); this.u8(q & 255); };
  Writer.prototype.str = function (s) {
    var u = utf8(s).slice(0, 40); this.u8(u.length); for (var i = 0; i < u.length; i++) this.u8(u[i]);
  };
  function Reader(b, i) { this.b = b; this.i = i || 0; }
  Reader.prototype.u8 = function () { if (this.i >= this.b.length) throw new Error('short'); return this.b[this.i++]; };
  Reader.prototype.u32 = function () { return ((this.u8() << 24) | (this.u8() << 16) | (this.u8() << 8) | this.u8()) >>> 0; };
  Reader.prototype.co = function () { var v = this.u8(); return (v > 127 ? v - 256 : v) / 2; };
  Reader.prototype.str = function () { var n = this.u8(), u = []; for (var i = 0; i < n; i++) u.push(this.u8()); return fromUtf8(u); };

  function utf8(s) {
    s = String(s); var out = [];
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) { c = 0x10000 + ((c - 0xd800) << 10) + (s.charCodeAt(++i) - 0xdc00); }
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | c >> 6, 0x80 | c & 63);
      else if (c < 0x10000) out.push(0xe0 | c >> 12, 0x80 | c >> 6 & 63, 0x80 | c & 63);
      else out.push(0xf0 | c >> 18, 0x80 | c >> 12 & 63, 0x80 | c >> 6 & 63, 0x80 | c & 63);
    }
    return out;
  }
  function fromUtf8(u) {
    var s = '', i = 0;
    while (i < u.length) {
      var c = u[i++];
      if (c >= 0xf0) c = ((c & 7) << 18) | ((u[i++] & 63) << 12) | ((u[i++] & 63) << 6) | (u[i++] & 63);
      else if (c >= 0xe0) c = ((c & 15) << 12) | ((u[i++] & 63) << 6) | (u[i++] & 63);
      else if (c >= 0xc0) c = ((c & 31) << 6) | (u[i++] & 63);
      s += String.fromCodePoint ? String.fromCodePoint(c) : String.fromCharCode(c);
    }
    return s;
  }
  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function b64(bytes) {
    var s = '', i;
    for (i = 0; i + 2 < bytes.length; i += 3) {
      var n = bytes[i] << 16 | bytes[i + 1] << 8 | bytes[i + 2];
      s += B64[n >> 18 & 63] + B64[n >> 12 & 63] + B64[n >> 6 & 63] + B64[n & 63];
    }
    var rest = bytes.length - i;
    if (rest === 1) { var a = bytes[i] << 16; s += B64[a >> 18 & 63] + B64[a >> 12 & 63]; }
    else if (rest === 2) { var b = bytes[i] << 16 | bytes[i + 1] << 8; s += B64[b >> 18 & 63] + B64[b >> 12 & 63] + B64[b >> 6 & 63]; }
    return s;
  }
  function unb64(s) {
    var out = [], acc = 0, bits = 0;
    for (var i = 0; i < s.length; i++) {
      var v = B64.indexOf(s.charAt(i)); if (v < 0) return null;
      acc = (acc << 6) | v; bits += 6;
      if (bits >= 8) { bits -= 8; out.push(acc >> bits & 255); }
    }
    return out;
  }
  /* the light encoding: a stream of bytes off the seed */
  function mask(bytes, seed, from) {
    var r = RNG.mulberry32(((seed >>> 0) ^ 0x48324821) >>> 0);
    for (var i = from; i < bytes.length; i++) bytes[i] ^= Math.floor(r() * 256);
    return bytes;
  }
  function check(bytes) {
    var a = 1, b = 0;
    for (var i = 0; i < bytes.length; i++) { a = (a + bytes[i]) % 251; b = (b + a) % 251; }
    return b * 256 + a;
  }

  /* ---------- a play ---------- */
  function pts(list) {
    var out = [];
    (list || []).slice(0, MAX_PTS).forEach(function (p) { if (p && isFinite(p[0]) && isFinite(p[1])) out.push([+p[0], +p[1]]); });
    return out;
  }
  function writePlay(w, play) {
    var f = Math.max(0, SETS.indexOf(play.formation));
    var moved = Object.keys(play.moved || {}).filter(function (id) { return WHO.indexOf(id) >= 0 && play.moved[id]; });
    var ho = play.handoff && WHO.indexOf(play.handoff.to) >= 0 ? play.handoff : null;
    var mo = play.motion && WHO.indexOf(play.motion.who) >= 0 && play.motion.pts && play.motion.pts.length ? play.motion : null;
    w.u8(f | (play.playAction ? 8 : 0) | (moved.length ? 16 : 0) | (ho ? 32 : 0) | (mo ? 64 : 0));
    if (moved.length) { w.u8(moved.length); moved.forEach(function (id) { w.u8(WHO.indexOf(id)); w.co(play.moved[id][0]); w.co(play.moved[id][1]); }); }
    var routes = (play.routes || []).filter(function (r) { return r && WHO.indexOf(r.who) >= 0 && pts(r.pts).length; }).slice(0, MAX_ROUTES);
    w.u8(routes.length);
    routes.forEach(function (r) { var p = pts(r.pts); w.u8(WHO.indexOf(r.who) << 5 | p.length); p.forEach(function (q) { w.co(q[0]); w.co(q[1]); }); });
    var blocks = (play.blocks || []).filter(function (b) { return b && WHO.indexOf(b.who) >= 0 && b.to && isFinite(b.to[0]) && isFinite(b.to[1]); }).slice(0, MAX_ROUTES);
    w.u8(blocks.length);
    blocks.forEach(function (b) { w.u8(WHO.indexOf(b.who)); w.co(b.to[0]); w.co(b.to[1]); });
    if (ho) { var hp = pts(ho.path); w.u8(WHO.indexOf(ho.to) << 5 | hp.length); hp.forEach(function (q) { w.co(q[0]); w.co(q[1]); }); }
    var tg = (play.targets || []).filter(function (id) { return WHO.indexOf(id) >= 0; }).slice(0, 3);
    w.u8(tg.length); tg.forEach(function (id) { w.u8(WHO.indexOf(id)); });
    if (mo) { var mp = pts(mo.pts); w.u8(WHO.indexOf(mo.who) << 5 | mp.length); mp.forEach(function (q) { w.co(q[0]); w.co(q[1]); }); }
  }
  function who(i) { if (i < 0 || i >= WHO.length) throw new Error('who'); return WHO[i]; }
  function readPts(r, n) { var out = []; for (var i = 0; i < n; i++) out.push([r.co(), r.co()]); return out; }
  function readPlay(r) {
    var h = r.u8(), f = h & 7;
    if (f >= SETS.length || h & 128) throw new Error('formation');
    var play = { formation: SETS[f], moved: {}, routes: [], blocks: [], handoff: null, targets: [] };
    if (h & 8) play.playAction = true;
    var n, i, x;
    if (h & 16) { n = r.u8(); if (!n || n > WHO.length) throw new Error('moved'); for (i = 0; i < n; i++) { var id = who(r.u8()); play.moved[id] = [r.co(), r.co()]; } }
    n = r.u8(); if (n > MAX_ROUTES) throw new Error('routes');
    for (i = 0; i < n; i++) { x = r.u8(); var c = x & 31; if (!c) throw new Error('route'); play.routes.push({ who: who(x >> 5), pts: readPts(r, c) }); }
    n = r.u8(); if (n > MAX_ROUTES) throw new Error('blocks');
    for (i = 0; i < n; i++) play.blocks.push({ who: who(r.u8()), to: [r.co(), r.co()] });
    if (h & 32) { x = r.u8(); play.handoff = { to: who(x >> 5), path: readPts(r, x & 31) }; }
    n = r.u8(); if (n > 3) throw new Error('targets');
    for (i = 0; i < n; i++) play.targets.push(who(r.u8()));
    if (h & 64) { x = r.u8(); if (!(x & 31)) throw new Error('motion'); play.motion = { who: who(x >> 5), pts: readPts(r, x & 31) }; }
    return play;
  }
  /* the play as the link carries it: what every snap of it runs */
  function canon(play) { var w = new Writer(); writePlay(w, play || {}); return readPlay(new Reader(w.b)); }
  /* a play is ready to snap with a read or a ball carrier, as Play's Snap it asks */
  function ready(play) { return !!(play && ((play.handoff && play.handoff.to) || (play.targets && play.targets.length))); }

  /* ---------- the link ---------- */
  /* m: { seed, names: { A, B }, acts: [{ call, shell } | { play }], claims: [bool, one a play] } */
  function encode(m) {
    var w = new Writer();
    w.u8(VERSION); w.u32(m.seed);
    var start = w.b.length;
    w.str(cleanName(m.names && m.names.A)); w.str(cleanName(m.names && m.names.B));
    var acts = m.acts || [];
    if (acts.length > MAX_ACTS) throw new Error('too long');
    w.u8(acts.length);
    var plays = acts.filter(function (a, k) { return kindOf(k) === 'play'; }).length, claims = m.claims || [];
    for (var i = 0; i < plays; i += 8) { var by = 0; for (var j = 0; j < 8 && i + j < plays; j++) if (claims[i + j]) by |= 1 << j; w.u8(by); }
    var seen = [];
    acts.forEach(function (a, k) {
      if (kindOf(k) === 'call') {
        var ci = CALLS.indexOf(a.call); if (ci < 0) throw new Error('call');
        w.u8(ci | (a.shell === 'disguise' ? 8 : 0));
        return;
      }
      /* the same play again is a reference to the first time, one byte */
      var js = JSON.stringify(canon(a.play)), at = seen.indexOf(js);
      if (at >= 0) { w.u8(128 | at); return; }
      seen.push(js); writePlay(w, a.play);
    });
    mask(w.b, m.seed, start);
    var ck = check(w.b); w.u8(ck >> 8); w.u8(ck & 255);
    return b64(w.b);
  }
  /* the link back, validated, or null: a wrong version, a bad check, a bad
     call or play, or actions past the end of a finished shootout */
  function decode(s) {
    try {
      s = String(s || '').trim();
      var m = s.match(/[?&#]h2h=([A-Za-z0-9_-]+)/); if (m) s = m[1];
      if (!/^[A-Za-z0-9_-]{8,4000}$/.test(s)) return null;
      var bytes = unb64(s); if (!bytes || bytes.length < 10) return null;
      var body = bytes.slice(0, -2), ck = bytes[bytes.length - 2] * 256 + bytes[bytes.length - 1];
      if (check(body) !== ck || body[0] !== VERSION) return null;
      var r = new Reader(body, 1), seed = r.u32();
      mask(body, seed, 5);
      var names = { A: cleanName(r.str()), B: cleanName(r.str()) }, n = r.u8(), acts = [], claims = [], plays = [], np = 0, k;
      for (k = 0; k < n; k++) if (kindOf(k) === 'play') np++;
      for (k = 0; k < np; k += 8) { var by = r.u8(); for (var j = 0; j < 8 && k + j < np; j++) claims.push(!!(by >> j & 1)); }
      for (k = 0; k < n; k++) {
        if (kindOf(k) === 'call') {
          var c = r.u8(), ci = c & 7;
          if (ci >= CALLS.length || c & 0xf0) return null;
          acts.push({ call: CALLS[ci], shell: c & 8 ? 'disguise' : 'show' });
        } else {
          var peek = body[r.i];
          if (peek & 128) { r.u8(); var ref = peek & 127; if (ref >= plays.length) return null; acts.push({ play: JSON.parse(JSON.stringify(plays[ref])) }); }
          else { var p = readPlay(r); plays.push(p); acts.push({ play: JSON.parse(JSON.stringify(p)) }); }
        }
      }
      if (r.i !== body.length) return null;
      var out = { v: VERSION, seed: seed, names: names, acts: acts, claims: claims };
      /* nothing after the end, and nothing that cannot be snapped */
      var st = replay(out);
      if (st.over && st.at < acts.length) return null;
      return out;
    } catch (e) { return null; }
  }
  function id(seed) { return (seed >>> 0).toString(36); }

  /* ---------- the shootout, recomputed ---------- */
  /* replay(m, opt): every snap again from the round seed, the call and the
     play, and nothing taken from the link but those. opt.run swaps the
     engine (the test's spy); opt.upTo stops after that many actions.
       rounds[i] = { round, seed, first, calls: { A, B }, plays: { A, B }, res: { A, B }, out: { A, B } }
       out is 'td' or 'stop' for that side's snap; null before it is played.
       score { A, B } touchdowns, winner 'A' | 'B' | null, over, at (actions
       used), next { k, who, kind, round, against } or null when it is over. */
  function replay(m, opt) {
    opt = opt || {};
    var run = opt.run || E.run, sc = scenario(), acts = m.acts || [], L = Math.min(acts.length, opt.upTo != null ? opt.upTo : acts.length);
    var rounds = [], score = { A: 0, B: 0 }, winner = null, at = 0;
    for (var k = 0; k < L && !winner; k++) {
      var rn = roundOf(k), j = k % 4, R = rounds[rn - 1];
      if (!R) { R = rounds[rn - 1] = { round: rn, seed: roundSeed(m.seed, rn), first: firstD(rn), calls: { A: null, B: null }, plays: { A: null, B: null }, res: { A: null, B: null }, out: { A: null, B: null } }; }
      var by = actor(k), a = acts[k];
      if (j % 2 === 0) { R.calls[by] = { call: a.call, shell: a.shell === 'disguise' ? 'disguise' : 'show' }; }
      else {
        var vs = R.calls[other(by)], p = canon(a.play);
        var res = run(sc, p, R.seed, { call: vs.call, shell: vs.shell });
        R.plays[by] = p; R.res[by] = res; R.out[by] = res.win ? 'td' : 'stop';
        if (res.win) score[by]++;
        if (j === 3 && R.out.A !== R.out.B) winner = R.out.A === 'td' ? 'A' : 'B';
      }
      at = k + 1;
    }
    var over = !!winner;
    var next = over ? null : { k: at, who: actor(at), kind: kindOf(at), round: roundOf(at), against: kindOf(at) === 'play' ? rounds[roundOf(at) - 1].calls[other(actor(at))] : null };
    return { rounds: rounds, score: score, winner: winner, over: over, at: at, next: next };
  }
  /* the board bits as this phone saw them, for the next link */
  function claimsOf(st) {
    var out = [];
    st.rounds.forEach(function (R) { [R.first === 'A' ? 'B' : 'A', R.first].forEach(function (s) { if (R.out[s]) out.push(R.out[s] === 'td'); }); });
    return out;
  }
  /* a new shootout: A starts it and defends first */
  function start(seed, nameA) { return { v: VERSION, seed: seed >>> 0, names: { A: cleanName(nameA), B: '' }, acts: [], claims: [] }; }
  /* add one action, checked against whose turn it is */
  function act(m, side, a) {
    var st = replay(m);
    if (st.over || !st.next || st.next.who !== side) throw new Error('not your turn');
    if (st.next.kind === 'call') {
      if (CALLS.indexOf(a.call) < 0) throw new Error('call');
      m.acts.push({ call: a.call, shell: a.shell === 'disguise' ? 'disguise' : 'show' });
    } else {
      if (!ready(a.play)) throw new Error('play');
      m.acts.push({ play: canon(a.play) });
    }
    m.claims = claimsOf(replay(m));
    return m;
  }
  /* is the link's history this one's, the same up to the shorter of the two */
  function agrees(a, b) {
    var n = Math.min(a.acts.length, b.acts.length);
    if ((a.seed >>> 0) !== (b.seed >>> 0)) return false;
    for (var k = 0; k < n; k++) if (JSON.stringify(kindOf(k) === 'play' ? canon(a.acts[k].play) : a.acts[k]) !== JSON.stringify(kindOf(k) === 'play' ? canon(b.acts[k].play) : b.acts[k])) return false;
    return true;
  }
  /* who sent a link: whoever acted last */
  function sender(m) { return m.acts.length ? actor(m.acts.length - 1) : 'A'; }
  /* the calls as Daily Defense's buttons say them, from the engine's rule */
  function callParts(key) {
    var c = E.CALLS[key], n = c.coverage.slice(-1), man = c.coverage === 'cover0' || c.coverage === 'cover1';
    return { name: 'Cover ' + n, kind: man ? 'Man' : 'Zone', rush: 4 + (c.coverage === 'cover0' ? 2 : c.blitz ? 1 : 0) };
  }
  function callText(key) { var p = callParts(key); return p.name + ' · ' + p.kind.toLowerCase() + ', ' + p.rush + ' rush'; }

  var API = { VERSION: VERSION, CALLS: CALLS, SHELLS: SHELLS, SPOT: SPOT, NAME_MAX: NAME_MAX, scenario: scenario, other: other, firstD: firstD, roundOf: roundOf, kindOf: kindOf, actor: actor,
    roundSeed: roundSeed, testSeeds: testSeeds, cleanName: cleanName, canon: canon, ready: ready, encode: encode, decode: decode, id: id,
    replay: replay, claimsOf: claimsOf, start: start, act: act, agrees: agrees, sender: sender, callParts: callParts, callText: callText };
  if (isNode) module.exports = API;
  else root.FAW_H2H = API;
})(typeof window !== 'undefined' ? window : this);
