/* Floor General: the way onto the court. THE ONLY FILE THAT KNOWS THE PAINTER.
 *
 * The court, the camera, the men and the controls are Run The Floor's
 * (hoops/possession-ui.js). They are loaded from /hoops/ by versioned URL and
 * never copied, so whatever camera and men it has are the ones this has.
 * check-game.mjs holds every pin in index.html to the number hoops/ itself
 * asks for, and check-cachebust holds the number to the file.
 *
 * It loads AFTER hoops/possession.js and engine.js and BEFORE the painter,
 * because it swaps the simulation the painter reads for one with room for a
 * scripted play (engine.js drive). That is on this page only.
 *
 * WHAT IT ASKS OF THE PAINTER
 *   play(host, o), warm(o)          its public door. o.spec carries our driver
 *   live.st, .phase(), .result(), .stop(), .root
 *   live.look()                     where each man is on the canvas
 * WHAT IT HAS TO REACH IN FOR, until the painter has a door for each:
 *   .ps-bug .cx                     the word in the bar (DOWN 2, SHOT CLOCK)
 *   .ps-shoot, .ps-pass             hidden when they are not a choice
 *   .ps-end                         its result panel, ours goes up instead
 *   canvas                          the still left under a breakdown
 *
 * window.FG_COURT: ok, play, warm, heads, still, kits.
 */
(function(){
'use strict';
var FG = window.FG;
if (!FG || !window.RTF_POSSESSION) return;
window.RTF_POSSESSION = FG.drive(window.RTF_POSSESSION);

/* TWO MADE UP TEAMS A DAY. No club's name or colours: this game has no league.
   Everybody but you is the faceless rig, and you are an invented face. */
var KITS = [['#c8102e', '#ffffff'], ['#1d5fbf', '#ffd166'], ['#0f7a4f', '#ffffff'], ['#6b3fa0', '#ffc72c'], ['#e0701a', '#14213d'], ['#0e7c86', '#ffffff'], ['#7a1531', '#f2c14e']];
function kits(day){
  var B = window.RTF_BALLER, h = B.hash('floor general:' + day), a = KITS[h % KITS.length], b = KITS[(h % KITS.length + 1 + (h >>> 8) % (KITS.length - 1)) % KITS.length];
  return { me: { look: B.lookFor('floor general:you'), c1: a[0], c2: a[1], num: 1, age: 24 }, c1: a[0], c2: a[1], oc: b[0], oc2: b[1], home: 'You', away: 'Them', mates: [1, 2, 3, 4].map(function(){ return { faceless: true }; }) };
}
var has = function(sc, k){ return sc.o.some(function(o){ return o.k === k; }); };
var API = {
  API_VERSION: 1, kits: kits,
  ok: function(){ return !!(window.RTF_POSS_UI && window.RTF_BALLER); },
  warm: function(spec, k){ try { window.RTF_POSS_UI.warm(Object.assign({ spec: spec }, k)); } catch (e) {} },
  play: function(host, spec, k, title, end){
    var sc = spec.sc, live = window.RTF_POSS_UI.play(host, Object.assign({ spec: spec, card: {}, tag: title, intro: sc.feed ? 'Get open' : 'Your ball',
      resolve: function(a){ return { made: a.made, text: '' }; }, done: end }, k));
    var cx = live.root.querySelector('.ps-bug .cx'); if (cx) cx.textContent = FG.bugWord(sc);
    live.root.classList.add('fg-stage');
    if (!has(sc, 'shoot')) live.root.classList.add('fg-noshoot');
    if (!has(sc, 'pass')) live.root.classList.add('fg-nopass');
    return live;
  },
  /* css pixels over each named man's head, and which side he is off, if he is */
  heads: function(live, ids){
    var L, dpr = window.devicePixelRatio || 1, w = live.root.clientWidth, out = {};
    try { L = live.look(); } catch (e) { return out; }
    ids.forEach(function(i){ var b = L.men['off' + i]; if (b) out[i] = { x: (b[0] + b[2]) / 2 / dpr, y: b[1] / dpr, off: b[2] < 0 ? -1 : b[0] / dpr > w ? 1 : 0 }; });
    return out;
  },
  still: function(live){
    var cv = live.root.querySelector('canvas'), c = document.createElement('canvas');
    if (!cv) return null;
    c.width = cv.width; c.height = cv.height; c.style.cssText = cv.style.cssText; c.className = 'fg-still';
    try { c.getContext('2d').drawImage(cv, 0, 0); } catch (e) {}
    return c;
  },
};
window.FG_COURT = API;
})();
