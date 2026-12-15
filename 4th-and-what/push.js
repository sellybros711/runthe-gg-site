/* 4th and What: Stop the Push (the owner, 2026-12-05: "build it as shown").
 *
 * You are the defense. They line up the push at 4th and 1: the line in tight
 * splits, a tight end and a wing, the QB under center, three backs to shove.
 * Three beats: set your front, time the snap, hold the line. Stop it and they
 * line up again; your streak is stops in a row.
 *
 * This file is the rules, pure and seeded like the engine: snap(seed) rolls
 * the look, the cadence and their surge; getOff() grades the jump; drive()
 * moves the pile one tick from the taps the page counted. The page (pushview.js)
 * only feeds it time and taps and draws what it says. No clock, no DOM, no
 * Math.random here. Today's push (dailySeed) and the share line are here too,
 * pure: the page hands them the day.
 *
 * Plain script: window.FAW_PUSH, module.exports in node.
 */
(function (root) {
  'use strict';
  var RNG = (typeof module !== 'undefined' && module.exports) ? require('./rng.js') : root.FAW_RNG;

  var CFG = {
    need: 1,            /* yards to the sticks */
    drive: 2.0,         /* seconds the pile lasts once the ball is snapped and you are off */
    leap: 0.25,         /* share of snaps the QB goes over the top instead of into the pile */
    fake: 0.4,          /* share of snaps with a hard count before the real snap */
    base: [0.5, 1.15],  /* their surge, yards a second, rolled each snap */
    tap: 0.03,          /* yards a second that one tap a second of yours takes back */
    window: 0.5,        /* your push counts the taps of the last half second */
    late: 1.0,          /* no jump by then, and the pile starts without you */
    great: 0.25,        /* off within this many seconds of the snap: a great get off (seeing
                           the ball move takes about a quarter second, so great means you read it) */
    good: 0.45,         /* within this: good. Later: late */
    /* how hard they surge against each front, for each look */
    front: { gap: { push: 0.95, leap: 1.05 }, low: { push: 0.8, leap: 1.3 }, top: { push: 1.25, leap: 0.7 } },
    /* the get off: a great one slows them, a late one feeds them. Shooting the
       gaps doubles down: it wins bigger on a great jump and loses bigger late. */
    off: { great: 0.88, good: 1.0, late: 1.3 },
    gapOff: { great: 0.8, good: 1.05, late: 1.5 }
  };
  var FRONTS = ['gap', 'low', 'top'];
  /* where every man lines up, yards from the ball: x across, y up the field
     (minus is their side), then his number. The top-down broadcast shot the
     owner sent (2026-12-04): the line in tight splits, the center's head over
     the ball, a tight end and a wing, the QB under center, three backs set to
     shove. Order: LT LG C RG RT, TE, wing, QB, backs. Your front: eight down,
     shoulder to shoulder, two backers over the A-gaps, one safety. Picture only. */
  var LINEUP = {
    O: [[-2.9, -2.0, 68], [-1.45, -1.85, 56], [0, -1.75, 51], [1.45, -1.85, 77], [2.9, -2.0, 65], [-4.4, -2.1, 81], [4.9, -2.2, 11], [0, -3.1, 1], [-0.9, -4.9, 88], [1.0, -5.0, 26], [3.0, -4.6, 6]],
    D: [[-5.6, 1.75, 11], [-3.9, 1.7, 99], [-2.1, 1.65, 96], [-0.7, 1.6, 91], [0.7, 1.6, 93], [2.1, 1.65, 95], [3.9, 1.7, 92], [5.6, 1.75, 54], [-1.3, 4.4, 52], [1.3, 4.4, 57], [0, 8.5, 33]]
  };

  /* one snap: the look, the cadence (each call and when it comes), the snap, their surge */
  function snap(seed) {
    var r = RNG.mulberry32(seed >>> 0);
    var look = r() < CFG.leap ? 'leap' : 'push';
    var fake = r() < CFG.fake;
    var base = CFG.base[0] + (CFG.base[1] - CFG.base[0]) * r();
    var color = ['Blue', 'Red', 'Green', 'White', 'Black'][Math.floor(r() * 5)];
    var num = 10 + Math.floor(r() * 80);
    var t = 0.5, calls = [{ w: 'Set.', t: t }];
    t += 0.7 + 0.3 * r(); calls.push({ w: color + ' ' + num + '.', t: t });
    t += 0.6 + 0.4 * r(); calls.push({ w: 'Hut.', t: t });
    var at;
    if (fake) {
      t += 0.5 + 0.3 * r(); calls.push({ w: 'HUT!', t: t, fake: true });
      t += 0.7 + 0.6 * r(); calls.push({ w: 'Hut.', t: t, snap: true }); at = t;
    } else {
      t += 0.5 + 0.5 * r(); calls.push({ w: 'HUT!', t: t, snap: true }); at = t;
    }
    return { seed: seed >>> 0, look: look, fake: fake, base: base, calls: calls, snapAt: at };
  }

  /* the jump: when you went against when the ball moved */
  function getOff(s, tapAt) {
    if (tapAt == null) return { grade: 'late', d: CFG.late };
    var d = tapAt - s.snapAt;
    if (d < 0) return { grade: 'offside', d: d };
    return { grade: d <= CFG.great ? 'great' : d <= CFG.good ? 'good' : 'late', d: d };
  }

  /* how hard they come, yards a second, before your taps */
  function surge(s, front, grade) {
    var f = CFG.front[front] || CFG.front.low;
    var o = (front === 'gap' ? CFG.gapOff : CFG.off)[grade] || CFG.off.late;
    return s.base * f[s.look] * o;
  }

  /* the pile: a fresh state, then one tick. rate is your taps a second over the window. */
  function pile(s, front, grade) { return { t: 0, p: 0, v: surge(s, front, grade), over: null }; }
  function drive(st, dt, rate) {
    if (st.over) return st;
    st.t += dt;
    st.p += (st.v - CFG.tap * rate) * dt;
    if (st.p < -1) st.p = -1;
    if (st.p >= CFG.need) { st.p = CFG.need; st.over = 'converted'; }
    else if (st.t >= CFG.drive) { st.t = CFG.drive; st.over = 'stuffed'; }
    return st;
  }

  /* the result card's words, all read off the snap */
  function shortText(p) {
    var y = CFG.need - p;
    if (p < 0) return 'Stuffed for a loss';
    var inch = Math.max(1, Math.round(y * 36));
    if (inch === 1) return 'Short by an inch';
    if (inch < 12) return 'Short by ' + inch + ' inches';
    var ft = Math.round(y * 3);
    return ft <= 1 ? 'Short by a foot' : 'Short by ' + ft + ' feet';
  }
  var FRONT_SAID = { gap: 'You shot the A-gaps.', low: 'You got low.', top: 'You went over the top.' };
  var OFF_SAID = { great: 'Great get off.', good: 'Good get off.', late: 'You were late off the ball.' };
  function right(s, front) { var f = CFG.front[front]; return f[s.look] <= Math.min(f.push, f.leap); }
  function why(s, front, off, st) {
    if (off.grade === 'offside') return 'You jumped before the snap. Five yards. That\'s their first down.';
    var a = [FRONT_SAID[front], OFF_SAID[off.grade]];
    a.push(s.look === 'leap' ? 'The QB went over the pile.' : 'They pushed straight ahead.');
    if (st.over === 'stuffed') a.push(right(s, front) ? 'Right front for that look.' : 'You held anyway.');
    else a.push(right(s, front) ? 'They still had the legs.' : 'Wrong front for that look.');
    return a.join(' ');
  }

  /* Today's push (v2, 2026-12-10): push k of the day's first streak is seeded
     from the Eastern day ('YYYY-MM-DD', daily.js dayOf) and k, the same for
     everybody, the way Go For It's today's run is (goforit.js dailySeed). */
  function dailySeed(day, k) { return RNG.hashStr('faw-push-daily-' + day + '-' + k) >>> 0; }

  /* the share line: the day (or Practice) and the streak, never the looks */
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function dayText(d) { var p = String(d).split('-'); return MON[+p[1] - 1] + ' ' + (+p[2]); }
  function rowText(n) { return n === 0 ? 'No stops' : n === 1 ? '1 stop' : n + ' stops in a row'; }
  function shareText(o) {
    return 'Stop the Push · ' + (o.daily ? dayText(o.day) : 'Practice') + ' · ' + rowText(o.row) + '\n' + (o.url || 'https://runthe.gg/4th-and-what');
  }

  var API = { CFG: CFG, FRONTS: FRONTS, LINEUP: LINEUP, snap: snap, getOff: getOff, surge: surge, pile: pile, drive: drive, shortText: shortText, why: why, right: right,
    dailySeed: dailySeed, dayText: dayText, rowText: rowText, shareText: shareText };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.FAW_PUSH = API;
})(typeof window !== 'undefined' ? window : this);
