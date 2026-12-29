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
 *     o.word                        the word in the bar (DOWN 2, SHOT CLOCK)
 *     o.hide                        buttons that are not a choice in this play
 *     o.boards                      the words on the courtside boards
 *     o.panel: false                its result panel stays down, ours goes up
 *     o.frame                       the men the camera must keep on screen
 *   live.st, .phase(), .result(), .stop(), .root
 *   live.look()                     where each man is on the canvas
 *   live.still()                    the last frame, left under a breakdown
 *
 * THE KEYS go by place, so engine.js always gives it Drive first and Hold second.
 * An empty first place is a button with nothing on it, and play() takes it out.
 * Its line of keys at the foot of a desktop is written for a possession, so ours
 * goes up instead.
 *
 * window.FG_COURT: ok, play, warm, heads, band, still, kits, realKits.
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
/* A REAL GAME (real.js): the two clubs' colours, his number, the floor in the home
   side's colour. You are still the one invented face and everybody else is still
   the faceless rig: nobody here is drawn to look like anyone. */
function realKits(sc){
  var a = sc.mine, b = sc.them;
  return { me: { look: window.RTF_BALLER.lookFor('floor general:you'), c1: a.c1, c2: a.c2, num: sc.no, age: 24 }, c1: a.c1, c2: a.c2, oc: b.c1, oc2: b.c2, room1: (sc.home ? a : b).c1, home: a.k, away: b.k, boards: sc.at[2], mates: [1, 2, 3, 4].map(function(){ return { faceless: true }; }) };
}
var has = function(sc, k){ return sc.o.some(function(o){ return o.k === k; }); };
var API = {
  API_VERSION: 1, kits: kits, realKits: realKits,
  ok: function(){ return !!(window.RTF_POSS_UI && window.RTF_BALLER); },
  warm: function(spec, k){ try { window.RTF_POSS_UI.warm(Object.assign({ spec: spec }, k)); } catch (e) {} },
  play: function(host, spec, k, title, end){
    var sc = spec.sc, live = window.RTF_POSS_UI.play(host, Object.assign({ spec: spec, card: {}, tag: title, intro: sc.feed ? 'Get open' : 'Your ball',
      word: FG.bugWord(sc), hide: ['shoot', 'pass'].filter(function(b){ return !has(sc, b); }), boards: 'FLOOR GENERAL', panel: false,
      /* all four, always: a camera that framed only some of them would say who */
      frame: [1, 2, 3, 4],
      resolve: function(a){ return { made: a.made, text: '' }; }, done: end }, k));
    live.root.classList.add('fg-stage');
    var none = live.root.querySelector('[data-mv="none"]'), line = document.createElement('div'), K = FG.KEY_OF, h = FG.holdOf(sc);
    if (none) none.parentNode.removeChild(none);
    line.className = 'fg-keys';
    line.textContent = [has(sc, 'pass') && 'WASD: aim', has(sc, 'pass') && K.pass + ': pass', has(sc, 'shoot') && K.shoot + ': shoot', has(sc, 'drive') && K.drive + ': drive', h && K.hold + ': ' + h.rl.toLowerCase()].filter(Boolean).join(' \u00b7 ');
    live.root.appendChild(line);
    return live;
  },
  /* css pixels over each named man's head, and which side he is off, if he is */
  heads: function(live, ids){
    var L, dpr = window.devicePixelRatio || 1, w = live.root.clientWidth, out = {};
    try { L = live.look(); } catch (e) { return out; }
    ids.forEach(function(i){ var b = L.men['off' + i]; if (b) out[i] = { x: (b[0] + b[2]) / 2 / dpr, y: b[1] / dpr, off: b[2] < 0 ? -1 : b[0] / dpr > w ? 1 : 0 }; });
    return out;
  },
  /* how far down the canvas the men and the rim reach, in css pixels */
  band: function(live){
    var L, dpr = window.devicePixelRatio || 1, H = live.root.clientHeight, a = 1e9, b = -1e9;
    try { L = live.look(); } catch (e) { return null; }
    Object.keys(L.men).map(function(k){ return L.men[k]; }).concat([L.rim]).forEach(function(r){ if (!r) return; a = Math.min(a, r[1] / dpr); b = Math.max(b, r[3] / dpr); });
    return b > a ? [Math.max(0, a), Math.min(H, b)] : null;
  },
  still: function(live){ var c = live.still(); c.className = 'fg-still'; return c; },
};
window.FG_COURT = API;
})();
