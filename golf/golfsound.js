/* THE SOUND OF A GOLF BALL. Real recordings (golf/sounds, every one in CREDITS.md there, cut by build.py), and nothing else:
   there is no oscillator and no made up noise in this file. What it needs of the page is its one audio context (_sfxCtx) and
   its sound switch (sfxOn).
     load()        fetches and decodes the lot, once, when the page is idle. A screen where a ball is hit calls it. Off means no fetch.
     strike(p)     the putter on the ball, p 0 to 1 of a full pull: four bands, three takes a band, never the same take twice
     wall(v) lip(v) cup(v) sand(v)    v is the ball's speed in feet a second
     splash()
   Each answers true if it sounded. A file that failed, sound off, or a hidden page is silence, never an error.
   Publishes RTT_GOLF_SOUND. */
(function(){
  'use strict';
  var V = 1, SRC = (document.currentScript && document.currentScript.src) || '', BASE = SRC ? SRC.replace(/[^\/]*$/, '') + 'sounds/' : 'sounds/';
  var SETS = { soft:['putt-soft-1', 'putt-soft-2', 'putt-soft-3'], medium:['putt-med-1', 'putt-med-2', 'putt-med-3'], firm:['putt-firm-1', 'putt-firm-2', 'putt-firm-3'], full:['putt-full-1', 'putt-full-2', 'putt-full-3'],
    wall:['wall-1', 'wall-2', 'wall-3'], lip:['lip-1', 'lip-2'], cupSoft:['cup-1', 'cup-2'], cupMid:['cup-2', 'cup-3'], cupFirm:['cup-3', 'cup-4'], splash:['splash-1', 'splash-2'], sand:['sand-1', 'sand-2'] };
  var NAMES = []; Object.keys(SETS).forEach(function(k){ SETS[k].forEach(function(n){ if (NAMES.indexOf(n) < 0) NAMES.push(n); }); });
  var buf = {}, last = {}, log = [], asked = false, ac = null, out = null, held = false;
  function on(){ try{ return !window.sfxOn || !!window.sfxOn(); }catch(e){ return true; } }
  // where the hit is in a decoded file: an mp3 can carry a little silence in front, and how much is the browser's own
  function first(b){ var d = b.getChannelData(0), m = 0, i; for (i = 0; i < d.length; i++) if (Math.abs(d[i]) > m) m = Math.abs(d[i]); for (i = 0; i < d.length; i++) if (Math.abs(d[i]) > m * 0.08) return Math.max(0, i / b.sampleRate - 0.0005); return 0; }
  // decoded off to one side, which needs no touch, so the first putt of the day has its sound ready
  function decode(bytes, done){ try{ var O = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = ac || new O(1, 1, 44100), p = c.decodeAudioData(bytes, done, function(){}); if (p && p.catch) p.catch(function(){}); }catch(e){} }
  function load(){ if (asked || !on()) return; asked = true; touch(); var go = function(){ NAMES.forEach(function(n){ try{ fetch(BASE + n + '.mp3?v=' + V).then(function(r){ return r.ok ? r.arrayBuffer() : null; }).then(function(b){ if (b) decode(b, function(q){ buf[n] = { b:q, s:first(q) }; }); }).catch(function(){}); }catch(e){} }); };
    if (window.requestIdleCallback) requestIdleCallback(go, { timeout:1500 }); else setTimeout(go, 200); }
  // a browser keeps an audio context asleep until a touch: every one of these can be the touch that wakes it
  function touch(){ var EV = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'], f = function(){ var c = wake(); if (c && c.state === 'running') EV.forEach(function(e){ document.removeEventListener(e, f, true); }); }; EV.forEach(function(e){ document.addEventListener(e, f, true); }); }
  function wake(){ try{ if (!on()) return null; var c = window._sfxCtx && window._sfxCtx(); if (!c) return null; if (c !== ac){ ac = c; out = c.createGain(); out.gain.value = 0.9; out.connect(c.destination); } if (c.state !== 'running' && c.resume){ var q = c.resume(); if (q && q.catch) q.catch(function(){}); } return c; }catch(e){ return null; } }
  document.addEventListener('visibilitychange', function(){ if (out) try{ out.gain.value = document.hidden ? 0 : 0.9; }catch(e){} });
  function pick(set){ var L = SETS[set].filter(function(n){ return buf[n]; }), l = L.length > 1 ? L.filter(function(n){ return n !== last[set]; }) : L; return last[set] = l[Math.random() * l.length | 0]; }
  /* one hit. o: g the gain, rate, lp the brightest it goes, wait in seconds. A little of every one is chance: 3% of pitch, 8% of level. */
  function play(set, o){ var t0 = performance.now(); if (!on() || document.hidden) return false; load(); var n = pick(set); if (!n) return false; var c = wake(); if (!c) return false;
    if (c.state === 'running') held = false; else if (held) return false; else held = true;   // asleep: one sound waits for it, never a pile of them
    try{ var q = buf[n], s = c.createBufferSource(), g = c.createGain(), e = s, rate = (o.rate || 1) * (0.97 + Math.random() * 0.06), gain = o.g * (0.92 + Math.random() * 0.16), at = c.currentTime + (o.wait || 0); s.buffer = q.b; s.playbackRate.value = rate;
      if (o.lp && o.lp < 15000){ var f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = 0.5; s.connect(f); e = f; } g.gain.value = Math.min(1, gain); e.connect(g); g.connect(out); s.start(at, q.s);
      log.push({ set:set, n:n, rate:rate, g:gain, lp:o.lp || 0, wait:o.wait || 0, asked:t0, booked:performance.now(), ctx:c.state }); if (log.length > 200) log.shift(); return true; }catch(x){ return false; } }
  function cl(v, a, b){ return v < a ? a : v > b ? b : v; }
  function band(p){ return p < 0.25 ? 'soft' : p < 0.5 ? 'medium' : p < 0.8 ? 'firm' : 'full'; }
  window.RTT_GOLF_SOUND = { API_VERSION:1, V:V, load:load, wake:wake, NAMES:NAMES, SETS:SETS, log:log, band:band, ready:function(){ return NAMES.filter(function(n){ return buf[n]; }).length; },
    // harder is louder and brighter all the way up, on top of the band's own recordings
    strike:function(p){ p = cl(p || 0, 0, 1); return play(band(p), { g:0.42 + 0.58 * Math.pow(p, 0.8), lp:3600 + 14000 * p }); },
    wall:function(v){ return play('wall', { g:cl(0.10 + v * 0.055, 0.12, 0.85), lp:1800 + v * 900 }); },
    lip:function(v){ return play('lip', { g:cl(0.35 + v * 0.08, 0.35, 0.8), rate:1.06 }); },
    /* a putt that dies in falls and lands. One that comes in quick hits the far side at once and rattles. */
    cup:function(v){ var k = cl((v || 0) / 3.2, 0, 1); return play(k < 0.36 ? 'cupSoft' : k < 0.72 ? 'cupMid' : 'cupFirm', { g:0.62 + 0.38 * k, lp:4500 + 12000 * k, wait:0.09 * (1 - k) }); },
    splash:function(){ return play('splash', { g:0.8 }); },
    sand:function(v){ return play('sand', { g:cl(0.2 + (v || 0) * 0.06, 0.25, 0.8) }); } };
})();
