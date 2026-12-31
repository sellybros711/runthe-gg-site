/* RING CHASERS: THE GAME CLOCK, as it is seen. The game (game.js) says when a trip starts and ends (b.t0, b.t1). What is shown takes as long as it takes, and that is never the same number of seconds.
   The clock used to run by itself from the one to the other while the men did theirs, so a trip with a second left burned it while the ball was still being thrown in, and the shot went up at 0.0. Now the floor tells the clock (night.js):
     dead    nobody has the ball inside the lines. It stands still
     live    it runs toward the moment the ball will leave his hand, at the speed that gets it there
     up      he is going up: it is on that moment exactly when the ball leaves
     air     the ball is on its way: it reaches the end of the trip when the ball comes down, or, on a last shot, 0.0 with the horn while the ball is in the air
   So a ball always leaves the hand with time on the clock. tools/last.mjs holds it over a few hundred nights */
(() => {
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* seconds of play from the start of a trip, and from the moment everybody is in place (ev 'set'), until the ball leaves the hand. Measured on the floor */
const LEAD = { back: [3.5, 1.5], break: [1.8, 1.2], flex: [3.4, 1.6], give: [4.3, 2], horns: [3.4, 1.5], iso: [3.4, 1.4], kick: [3.3, 1.3], pindown: [3.4, 1.4], pnr: [3.9, 1.95], post: [4.5, 2.5], inb: [2.6, 1.5], hold: [3.4, 1], second: [.6, .5] },
  /* from the first step of the shot to the ball leaving */
  RISE = { dunk: .55, oop: .95, layup: .56, finger: .47, reverse: .45, hook: .55, floater: .36, putback: .36 },
  /* how long before the horn a last shot leaves his hand: a far one hangs longer */
  EDGE = { catch3: .5, corner3: .5, pull3: .5, step3: .5, deep3: .6, heat: .6, dunk: .1, oop: .1, putback: .2, layup: .2, finger: .22, reverse: .2, hook: .3, floater: .3 },
  MOST = 3.8, FAST = 3.4;   /* a last possession runs at this many times real time at the most, till it is time to go */
window.TIMER = () => {
  const C = { v: 0, st: 'off', horn: false, onhorn: null }; let b = null, c1 = 0, rel = 0, left = 0, T = 0, wait = 0, go = 0, tight = false;
  const zero = () => { if (C.horn || !b || !b.horn || C.v > 0) return; C.horn = true; if (C.onhorn) C.onhorn(b); };
  /* is there no time to run the play they called: then it goes up at once (night.js: hurry) */
  C.rush = q => q.q > 3 && !q.second && !(q.fl && /chase|up3/.test(q.fl.kind)) && q.set !== 'break' && q.t0 - Math.max(0, q.t1) < 5 && q.t0 - q.t1 < (LEAD[q.set] || LEAD.kick)[q.inb || q.fresh || q.timeout ? 1 : 0] + .9;
  C.trip = (q, dead, rush) => {
    b = q; C.horn = false; if (C.v > q.t0 || C.st === 'off' || q.t0 - C.v > 60) C.v = q.t0; C.v = Math.min(C.v, q.t0); c1 = q.ft ? Math.min(q.t0, Math.max(.1, q.t1 + (q.ft[q.ft.length - 1] ? 0 : .8))) : q.t1; /* a whistle stops it, and a miss at the line starts it again */ const span = Math.max(0, q.t0 - c1), shot = q.shot && /made|miss|blocked/.test(q.how) && !(q.fl && /shot|and1/.test(q.fl.kind));
    rel = !shot ? c1 : q.horn && q.t1 <= 0 ? Math.min(EDGE[q.shot] || .35, span * .5) : c1 + Math.min(EDGE[q.shot] || .4, span * .3); T = shot ? RISE[q.shot] || .4 : .06; const l = LEAD[q.set] || LEAD.kick; left = rush ? 1.1 : q.set === 'hold' ? clamp((C.v - c1) * .8, .8, 5) : l[0]; tight = q.q > 3 && q.t0 <= 30 && c1 < 8 && !rush && !q.second && q.set !== 'break'; go = rel + LEADSET(q) + .25; rel = Math.min(rel, C.v); C.st = dead ? 'dead' : 'live'; C.set = false;
  };
  C.mark = n => { if (!b) return; if (n === 'set' && !C.set) { C.set = true; left = LEADSET(b); } else if ((n === 'up' || n === 'lob') && C.st !== 'up') { C.st = 'up'; left = n === 'lob' ? RISE.oop : T; } else if (n === 'hunt') { C.set = true; left = .32; } else if (n === 'stop') C.st = 'stop'; else if (n === 'over') { c1 = b.t1; C.st = 'stop'; } };
  /* a last possession: everybody is in place and he holds it until it is time to go */
  C.holds = () => tight && !!b && C.v > go + .05; C.ready = () => !C.holds();
  C.off = () => { C.st = 'off'; };
  C.near = s => C.v - c1 <= s;
  C.air = secs => { if (C.st === 'stop') return; C.st = 'air'; left = b && b.horn && b.t1 <= 0 ? Math.min(secs * .85, Math.max(.05, C.v)) : Math.max(.05, secs); };
  /* h: how much time went by on the floor. inplay: somebody has it inside the lines, or it is loose or in the air between them */
  C.step = (h, inplay) => { const was = C.v; run(h, inplay); C.v = Math.min(was, C.v); if (C.st !== 'live' && was - c1 < 2.5 || b && b.q > 3 && was < 6) C.v = Math.max(C.v, was - MOST * h); /* a shot that went up sooner than anybody thought does not make it race: the air takes the rest */ if (C.st === 'air' || C.st === 'stop') zero(); return C.v; };
  const run = (h, inplay) => {
    if (!b || C.st === 'off' || h <= 0) return C.v; if (C.st === 'dead') { if (!inplay) return C.v; C.st = 'live'; if (!C.set) left = b.set === 'hold' ? clamp((C.v - c1) * .8, .8, 5) : Math.min(left, LEADSET(b) + .9); }
    if (C.st === 'stop') { C.v = Math.max(c1, C.v - h * (C.v - c1 > 2.5 ? (C.v - c1) * 7 : 2.8)); return C.v; }
    if (C.st === 'live') { const shoot = rel + T; left = Math.max(.3, left - h); if (tight && (!C.set || C.v > go)) { C.v = Math.max(Math.min(C.v, go), C.v - Math.min(FAST * h, (C.v - go) * h / (C.set ? .25 : Math.max(.3, left - LEADSET(b))) + h * .8)); return C.v; } const end = Math.min(shoot, rel + (C.v - rel) * .55), d = Math.max(0, C.v - end); C.v = Math.max(end, C.v - d * Math.min(1, h / left)); return C.v; }
    if (C.st === 'up') { left -= h; C.v = left <= h ? Math.min(C.v, Math.max(rel, C.v - (C.v - rel))) : C.v - (C.v - rel) * h / (left + h); return C.v; }
    if (C.st === 'air') { left -= h; const e = c1; C.v = left <= 0 ? Math.min(C.v, e) : C.v - (C.v - e) * h / (left + h); if (C.v < .004) C.v = Math.max(0, e); }
    return C.v;
  };
  const LEADSET = q => (q.set === 'inb' && /layup|finger|reverse|dunk|oop/.test(q.shot) ? .8 : (LEAD[q.set] || LEAD.kick)[1]) + (q.set === 'iso' && q.last ? .9 : 0);
  /* what is on the board. A tenth is only gone when all of it is, so 0.0 is said when there is nothing left */
  C.text = q => { const s = C.v; return s < 10 && q > 3 ? (Math.ceil(s * 10 - 1e-6) / 10).toFixed(1) : TIMER.say(s); }; return C;
};
TIMER.say = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
})();
