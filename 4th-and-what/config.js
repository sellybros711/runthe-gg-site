/* 4th and What: the scenario and every number the sim plays by.
 *
 * ONE OBJECT IS THE SCENARIO: the distance, where the ball is and who is on
 * the field. A daily later is a different SCENARIO on a different day; the
 * engine reads nothing else. TODO(daily): pick SCENARIO by the Eastern day.
 *
 * Units: yards and seconds. A play is drawn relative to the ball: dx across
 * the field (negative is the offense's left), dy downfield (negative is the
 * offense's own backfield). The engine turns that into field yards: X across
 * from the left sideline (0 to 53.33), Y from the offense's own goal line, so
 * the end zone it attacks starts at Y 100.
 *
 * The rates these numbers produce for a sensible drawn play are measured by
 * build/tune.mjs and recorded in the vault (games/4th-and-what/4th-and-what-formulas.md).
 * Change a number here, run the tuner, update the note.
 *
 * Plain script: window.FAW_CONFIG in the browser, module.exports in node.
 */
(function (root) {
  'use strict';

  /* The distances the picker offers. */
  var DISTANCES = [1, 3, 5, 7, 10, 15];

  /* Generic players, no real names or teams. Each archetype is a few numbers:
       speed   top speed, yards a second
       burst   seconds to reach it from a standstill
       cut     how much of his speed survives a 90 degree break (0 to 1)
       hands   added to the catch roll (logit units)
       elusive added to the broken tackle chance
       power   a ball carrier's push at contact, and a blocker's hold
     The QB adds arm (ball speed) and accuracy (logit units on every throw). */
  var ARCHETYPES = {
    qb:         { label: 'QB', name: 'Quarterback', speed: 7.0, burst: 0.55, cut: 0.6, hands: 0, elusive: 0.02, power: 0.5, arm: 26, accuracy: 0 },
    rb:         { label: 'RB', name: 'Running back', speed: 8.9, burst: 0.4, cut: 0.78, hands: -0.15, elusive: 0.12, power: 0.6 },
    burner:     { label: 'X', name: 'Burner', speed: 9.6, burst: 0.45, cut: 0.62, hands: -0.1, elusive: 0.06, power: 0.3 },
    possession: { label: 'Z', name: 'Possession receiver', speed: 8.5, burst: 0.45, cut: 0.72, hands: 0.35, elusive: 0.04, power: 0.45 },
    slot:       { label: 'H', name: 'Slot', speed: 9.0, burst: 0.38, cut: 0.82, hands: 0.15, elusive: 0.1, power: 0.35 },
    te:         { label: 'Y', name: 'Tight end', speed: 7.9, burst: 0.5, cut: 0.6, hands: 0.2, elusive: 0.02, power: 0.75 }
  };

  var SCENARIO = {
    id: 'v1',
    /* the down, 1 to 4: it changes only what the defense calls */
    down: 4,
    distance: 5,
    /* yards to the goal line the offense attacks (1 to 99: 99 is its own 1).
       The opponent's 40: a deep shot can score, a first down is the usual goal.
       The distance is capped by the goal line (goal to go). */
    ballOn: 40,
    /* across the field: the middle of the hashes */
    ballX: 80 / 3,
    roster: { QB: 'qb', RB: 'rb', WR1: 'burner', WR2: 'possession', SLOT: 'slot', TE: 'te' }
  };

  var TUNING = {
    dt: 1 / 30,                 /* the sim's step */
    maxTime: 12,                /* a play that is still going is whistled dead */

    /* PROTECTION. The pocket holds for base seconds, plus perBlocker for every
       blocker over the rushers (five linemen plus whoever you keep in), less
       for every rusher over them, plus or minus jitter. Under center adds the
       time of the drop. */
    pocket: { base: 2.1, perBlocker: 0.42, jitter: 0.5, underCenter: 0.2, min: 1.35, max: 4.4,
      /* THE FREE RUSHER (2026-11-01): on a blitz, free of the time a man comes
         clean and the pocket goes at freeAt seconds, plus up to freeJit. Pressure
         in the NFL comes at about 2.5 seconds, sooner against the blitz. */
      free: 0.3, freeAt: 0.9, freeJit: 0.5 },
    /* A collapsed pocket with nobody to dump it to: this share are sacks, the
       rest thrown away (on 4th down, thrown up). 0.8 since the deep ball
       (2026-12-10): with deep throws worth something, the QB found a man more
       often and 4th down passes were sacked 4/7/6% at 5, 10 and 15 (the NFL
       6/14/10). Now 7/12/10. */
    sackShare: 0.8,

    /* THE THROW. The QB throws to the primary target when he finishes the
       route, or earlier once he has `separation` yards on everybody (and has
       been running `minRead` seconds), whichever comes first. Finishing is
       read on timing: the ball leaves when he is the release, plus timing,
       plus the ball's flight, from the end of the drawn route, so the ball
       meets him about where the route ends. The ball is led along the route.
       THE PROGRESSION (up to three reads): a read still `covered` (a defender
       closer than that, in yards) at the end of his route is passed over, and
       the eyes reach the next read `shift` seconds later. The last read always
       gets the ball on time. */
    read: { separation: 3.0, minRead: 0.85, release: 0.18, timing: 0.05, covered: 0.6, shift: 0.5, window: 1.5, look: 0.55, yac: 6, worth: 0.45, dump: 0.25 },
    ball: { loft: 0.0005, height: 2.0 },
    /* the receiver runs his route while the ball is in the air, and adjusts to it for the last adjust seconds */
    adjust: 0.35,

    /* THE CATCH, as a logit, then squashed by a curve built only from + - * /
       so every browser lands on the same chance to the last bit:
         base
         + perSep  per yard of separation over 2 (capped at sepCap)
         - perTen  per ten yards of throw over 12, up to far yards
         - farPerTen per ten yards of throw past far
         - deep    times the square of the yards past deepFrom, over 100
         - pressure at full pressure (it scales from 0)
         + toward  when the receiver is coming back to the QB (scales -1 to 1)
         + the receiver's hands + the QB's accuracy
       Separation is to the nearest defender, and one trailing the receiver
       (nearer the QB than he is) counts trail yards further away. */
    /* The NFL's completion by separation at the catch (Next Gen Stats, roughly:
       under a yard about 45% on short and middle throws, 1 to 2 yards about 60%,
       2 to 3 about 70%, 3 and more about 80%), the owner's ask 2026-11-01: "retune
       it to match the NFL". Measured: tight short and middle 47%, tight deep 18%,
       1 to 2 yards 56%, 2 to 3 73%, open 80%, 59% overall.
       THE DEEP BALL (2026-12-10). The throw is measured from the QB, so 20 to
       30 air yards is a 30 to 38 yard throw. A straight 0.6 a ten all the way,
       a square past 20 (deepFrom was 20, deep 0.08) and 0.35 for a man running
       away (toward) stacked on the pressure of a late throw: 20 to 30 air yards
       completed 21% (the NFL, nflverse 2021 to 2024: 40%), 30+ 8% (29%). Past
       far yards a throw now costs farPerTen a ten, the square only starts at
       deepFrom 38 (the bombs), and toward is 0.15, so deep falls off the way
       the NFL's does. Measured over the concept pool on 1st to 3rd down: 20 to
       30 air yards 36%, 30+ 31%; short and middle throws up 1 to 3 points.
       COMPLETION ON EVERY DOWN (2026-12-10). Pressure counted from the snap,
       so every throw paid for it: a man 5 yards open at 5 to 10 air yards
       caught 62%, and 1st to 3rd down completed 49% (the NFL 64%). Now a
       throw pays no pressure before pressureFrom of the pocket is gone, then
       up to all of it; base 1.25 to 1.0, perTen 0.6 to 0.4 and farPerTen 0.15
       to 0.7 keep the short and the deep ends where the NFL has them. 4th down
       holds its rates by covering tighter (fourth, below). */
    catch: { base: 1.0, perSep: 0.55, sepCap: 4, perTen: 0.4, far: 28, farPerTen: 0.7, deepFrom: 38, deep: 0.2, trail: 1.5, pressure: 1.2, pressureFrom: 0.6, toward: 0.15, tight: 0,
      /* why a miss fell (it never changes whether it fell): a drop is drop of
         all targets (the NFL drops about 3 to 4%), dropHands less per point of
         the receiver's hands; inside brokenSep yards it was broken up */
      drop: 0.035, dropHands: 0.1, brokenSep: 1.2,
      /* THE INTERCEPTION (the owner, 2026-11-13: interceptions and a retune).
         A throw into tight coverage (inside intSep yards of separation) with a
         defender inside intRange yards of the ball is picked off int of the
         time, intPressure more at full pressure, intLong times as often past
         15 yards. Like a drop it is a share of the miss from the same roll, so
         it never changes whether the ball was caught, and no dice move. */
      int: 0.042, intPressure: 0.03, intLong: 1.6, intSep: 1.1, intRange: 2.2 },

    /* MAN COVERAGE stays cushion yards over the top of his man, and plays his
       side to side as it was lag seconds ago, carried forward lead of the way
       along the side to side speed he saw then (so a steady crosser is run
       down, and a break still wins its beat). A man running straight up the
       field eats that cushion by eatBy seconds. THE RUB: a receiver other
       than his man inside rubRange yards of him costs him rub seconds at half
       speed, once a receiver (stacks, crossers and motion). */
    man: { lagDB: 0.25, lagLB: 0.45, cushion: 1.2, eatBy: 2.2, lead: 0.6, rub: 0.15, rubRange: 1.0 },
    /* ZONE: a defender drops to his landmark and plays the nearest receiver
       inside radius yards of it, leaning pull of the way toward him at speed
       of his top speed. His zone runs from the landmark down to the line: a
       man underneath it counts under of the yards he is in front of it. An
       underneath landmark defends the sticks: no deeper than sticks yards past
       the marker and no shallower than floor. A cover 3 blitz with three
       underneath plays the fire landmarks ([dx, dy, deep, roles]). The men
       left over in man coverage are rats in the hole: one robs a crosser
       within ratRadius yards of him, matching ratPull of the way across.
       A deep defender keeps everything in front: his depth
       answers the deepest receiver within reach times his column's width who
       is within threat yards of his depth (cushion yards in front of him, plus
       bail yards for every yard a second he is coming), and his side to side
       follows the man in his own column, seen deepLag seconds late.
       THE DEEP SINK (2026-12-10): on 4th down past 7 to go a deep landmark sits deepSink
       yards deeper for every yard to go over 7, the way a defense plays the
       sticks on 4th and long. With the deep ball fixed, 4th and 10 and 15
       converted 36% and 20% (the NFL 30 and 14); now 32 and 17. */
    zone: { radius: 6.5, under: 0.5, sticks: 2.5, floor: 8.5, sink: 1, sinkCap: 14, reachMax: 16, ratRadius: 8, ratPull: 0.75,
      fire: [[-10.5, 8.5, 0, null], [10.5, 8.5, 0, null], [0, 9, 0, null]],
      react: 0.3, pull: 0.6, speed: 0.85, threat: 9, deepLag: 0.35, cushion: 1.4, bail: 0.15, reach: 1.7, deepSink: 0.8 },
    /* A receiver's sharp cut costs the man on him this many seconds at half speed, per right angle. */
    breakStumble: 0.3,
    /* After the throw, a defender in front of the receiver and within breakRange yards of the catch plays the spot after breakOnBall seconds, at breakSpeed of his top speed. Anybody behind keeps playing his coverage. */
    breakOnBall: 0.25, breakRange: 9, breakSpeed: 0.65,

    /* RUN BLOCKING, BY COUNT (the owner, 2026-11-16: "make the read decide").
       Every block holds its man for a window: base seconds plus or minus
       jitter, scaled by the blocker's power (a lineman 0.7 + power / 2, a
       man with a drawn block hold[0] + power * hold[1], so a wideout's stalk
       is a short one). A held defender moves at heldSpeed of his speed. A man
       with a block drawn has the defender nearest the spot it was drawn to,
       within claim yards, and the line counts the rest of the box: down
       linemen first; a lineman on a backer (the climb) holds climb as long,
       and a backer lined up off the ball (past 3.5 yards: a base down, not
       short yardage) is harder to find: per yard past that the climb holds
       deep less and whiffs whiff of the time (lostAt seconds). A block on a
       down lineman loses at once lose of the time (penetration, the NFL's
       stuffs). Box men over the count are free: the backside end first, then
       the backers nearest where the run hits the line, who fill as soon as
       they read it. THE CARRY SPREAD, measured 2026-11-16 (third pass) over
       the dealt run cards, all looks, at 1st and 10 from your 25 and 4th and
       4, 7 and 10, 1000 hands each: 16% no gain or worse, 65% 3+, 35% 5+, 7%
       10+, 2% 20+, 4.5 a carry (the NFL: about 19, 52, 35, 11, 3 and 4.4).
       3+ runs high: the same blocks win the first yards at 4th and 1 and 2,
       where the run card converts 65% and 55%. */
    runBlock: { base: 3.2, jitter: 1.2, heldSpeed: 0.25, leadBonus: 0.3, claim: 3, hold: [0.2, 1.2], climb: 0.43, deep: 0.15, whiff: 0.26, lose: 0.11, lostAt: 0.35 },
    /* THE SURGE on a short yardage run (at yards to go or fewer, not the sneak):
       held down linemen are driven back speed yards a second for the first time
       seconds, and a block on one loses lose times as often (the line fires off
       low); a lineman's climb to a backer holds climb as long (he is a step
       away, not a hole away); and a tackle within near yards of the line
       carries him up to push yards more, the pile behind him moving forward.
       Tuned 2026-11-26 to the NFL's 73% on 3rd and 4th
       and 1 runs. */
    surge: { at: 2, time: 0.8, speed: 1.6, lose: 0.5, climb: 0.43, push: 1.7, near: 2 },
    /* when the defense sees it is a run */
    readRun: { dl: 0.0, lb: 0.62, db: 1.0 },
    /* THE MESH: the QB steps toward the man drawn to get it at qb yards a
       second. The ball changes hands once they are within reach, no sooner
       than min seconds; at pitchAt seconds he pitches it instead, the ball in
       the air at pitchSpeed yards a second. */
    mesh: { qb: 5, reach: 2, min: 0.25, pitchAt: 0.55, pitchSpeed: 14 },

    /* CONTACT. A free defender within reach yards makes contact. The carrier
       breaks it with this chance (plus his elusiveness, less for every other
       defender close by), and otherwise falls forward up to fall yards.
       A defender still engaged in a block stops him only with the pile
       chance, falling half as far. Fumbles are runs only. */
    tackle: { reach: 1.3, broken: 0.06, crowd: 0.05, momentum: 0.16, fall: 1.2, missed: 0.7, fumble: 0.008, pile: 0.12,
      /* A RUN, moving downhill, breaks more of them (runBroken more) within
         runNear yards past the line, and drives the pile up to drive yards
         more after contact. In the open field it is the plain chance (since
         2026-11-16: a run breaking every third tackle downfield went the
         distance too often). The spread it makes is under RUN BLOCKING. */
      runBroken: 0.21, runNear: 3, drive: 1.1 },

    /* how hard a ball carrier in the open steers away from the nearest tacklers */
    avoid: 0.8,
    /* PURSUIT (2026-11-16): a pursuer takes an angle to where he can meet the
       ball carrier, at most cap seconds ahead of him (engine.js pursue). A
       stern chase, where the meeting point is more than chase times as far
       as the man himself, stays a chase: aiming that far ahead of a man who
       can still cut overran him. On runs and after the catch alike: it took
       the dealt runs from 5.0 to 4.5 yards a carry and moved the pass rates
       a point or less. */
    pursuit: { cap: 2.2, chase: 1.5 },

    /* DEFENDERS: speed in yards a second by role. */
    speed: { dl: 6.6, lb: 8.0, cb: 9.1, s: 8.7 },

    /* THE CALL, rolled every snap and shown after. Weights by distance band. */
    calls: {
      short:  { cover0: 0.2, cover1: 0.4, cover2: 0.12, cover3: 0.28, blitz: 0.45 },
      medium: { cover0: 0.1, cover1: 0.32, cover2: 0.28, cover3: 0.3, blitz: 0.3 },
      long:   { cover0: 0.04, cover1: 0.22, cover2: 0.42, cover3: 0.32, blitz: 0.18 },
      /* Earlier downs shade those weights: cover0 times its share of the cover 0
         weight and blitz times the blitz chance. 4th down has no entry, so the
         4th down rates are the bands as they stand. */
      byDown: { 1: { cover0: 0.5, blitz: 0.7 }, 2: { cover0: 0.7, blitz: 0.85 }, 3: { cover0: 1, blitz: 1 } }
    },
    /* every defender past six in the box adds this to the blitz chance */
    boxBlitz: 0.08,

    /* THE SHELL: the defense shows its coverage before the snap, the way a
       real one does, so a coach can read it (the owner, 2026-11-13: play
       cards and a pre-snap read). Two high safeties for cover 2, one high
       with the other rolled down toward the strength for cover 1 and 3,
       nobody deep for cover 0; corners press in man (cover 0 and 1), sit at
       squat depth in cover 2 and bail off in cover 3. A disguise share of
       snaps shows the wrong shell and rotates after the snap, which costs
       the defense the steps it takes to get there. Positions are yards from
       the ball (x across, y deep). */
    shell: {
      disguise: 0.25,
      two:  { s: [[-9, 13], [9, 13]] },
      one:  { s: [[0, 13.5], [4, 7.5]] },
      zero: { s: [[-4.5, 6], [4.5, 6]] },
      cbY: { cover0: 1.5, cover1: 2, cover2: 4.5, cover3: 7 }
    },

    /* PRE-SNAP MOTION. The motion man jogs his path at jog yards a second
       and opens up over its last build yards, so at the snap he is moving at
       speed of his top speed along its last leg (a cut into his route costs
       speed as any cut does). A motion longer than maxTime seconds is cut off
       there. The defense is aligned to the formation before the motion, and
       man coverage is matched at the snap. */
    motion: { jog: 5.0, speed: 0.65, build: 3.0, maxTime: 8,
      /* THE DEFENSE ANSWERS IT. Nobody moves until react seconds into the
         motion. In man the defender over him travels with him, running a
         mirror of his path seen trail seconds late at chase of his top speed.
         In zone the man over him slides bump of the motion's width and the
         nearest backer backer of it, at shuffle of their speed; and a cover 3
         with two high safeties spins on a motion that crosses the ball to more
         than spinFrom yards: the safety on that side comes down to spin
         [x, depth], the other goes to the middle at depth spin[2]. */
      react: 0.3, trail: 0.35, chase: 0.9, bump: 0.5, backer: 0.35, shuffle: 0.6, spinFrom: 4, spin: [9, 7, 13] },
    /* PLAY ACTION (passes with a back to fake to). The QB cannot throw for
       fake seconds and his reads start then; the back carries the fake for
       carry seconds before his route or block. The underneath zone (backers,
       a safety in the box, the rats) steps up to bite yards toward the line at
       step of their speed for freeze seconds, plus box for every defender past
       six in the box, then runs at half speed for recover seconds while they
       turn. Deep defenders and man defenders do not bite. The fake costs
       pocket seconds of protection. */
    pa: { fake: 0.55, carry: 0.35, freeze: 0.7, box: 0.15, step: 0.7, bite: 3, recover: 0.5, pocket: 0.2 },

    /* 4TH DOWN COVERS TIGHTER (the owner, 2026-12-10: "yes, tighten 4th down
       coverage"). A patch laid over this tuning on 4th down only (engine.js
       fourthOf): man coverage sits closer and reads sooner, and everybody
       breaks on the ball sooner and harder. Early downs play the tuning as it
       stands, so the NFL's 1st to 3rd down completion and its 4th down rates
       both hold. A level patches its own (LEVELS). */
    fourth: { man: { cushion: 0.7, lagDB: 0.2 }, breakSpeed: 0.9, breakOnBall: 0.15 },

    /* PLAYBACK: how much slower the picture runs near the moments that decide it. */
    slow: { throw: 0.45, catch: 0.35, tackle: 0.4, window: 0.35 }
  };

  /* ---------- LEVELS (the owner, 2026-11-01) ----------
     High School, College and the NFL. The NFL is the tuning above, measured
     against real NFL rates. A level is a patch on it: how fast everybody
     runs (offense and defense scaled apart), the QB's arm and accuracy, how
     fast the defense reads and closes, how sure the hands and the tackles
     are. Each level also has its hash marks, in yards from the middle of the
     field (the field is 53 1/3 wide): the NFL's are 70 feet 9 inches from each
     sideline, college 60 feet, high school 53 feet 4 inches (the field in
     thirds). High school and college are tuned to sensible ranges, not to
     exact data: their public stats are thinner and vary by league. */
  var LEVELS = {
    nfl: { name: 'NFL', hash: 3.08, offense: 1, defense: 1, arm: 26, accuracy: 0, patch: {} },
    college: { name: 'College', hash: 6.67, offense: 0.95, defense: 0.94, arm: 24, accuracy: -0.12, patch: {
      man: { lagDB: 0.28, cushion: 1.35 }, zone: { react: 0.36 }, breakSpeed: 0.6, breakOnBall: 0.28,
      pocket: { base: 2.25, jitter: 0.55 }, catch: { drop: 0.05 },
      tackle: { broken: 0.08, runBroken: 0.23 }, readRun: { lb: 0.66, db: 1.05 },
      fourth: { man: { cushion: 0.8, lagDB: 0.23 }, breakSpeed: 0.83, breakOnBall: 0.18 } } },
    hs: { name: 'High School', hash: 8.89, offense: 0.86, defense: 0.84, arm: 21, accuracy: -0.35, patch: {
      man: { lagDB: 0.34, lagLB: 0.55, cushion: 1.7 }, zone: { react: 0.45, deepLag: 0.45 }, breakSpeed: 0.5, breakOnBall: 0.32,
      pocket: { base: 2.45, jitter: 0.7, free: 0.22 }, catch: { drop: 0.07 },
      tackle: { broken: 0.12, runBroken: 0.26, fumble: 0.015 }, readRun: { lb: 0.72, db: 1.15 },
      fourth: { man: { cushion: 1.0, lagDB: 0.28 }, breakSpeed: 0.7, breakOnBall: 0.22 } } }
  };
  var LEVEL_KEYS = ['hs', 'college', 'nfl'];
  function merge(a, b) {
    var o = JSON.parse(JSON.stringify(a));
    (function deep(x, y) { for (var k in y) { if (y[k] && typeof y[k] === 'object' && !Array.isArray(y[k])) { x[k] = x[k] || {}; deep(x[k], y[k]); } else x[k] = y[k]; } })(o, b);
    return o;
  }
  var levelCache = {};
  /* the tuning and the player types a level plays with */
  function level(key) {
    if (!LEVELS[key]) key = 'nfl';
    if (levelCache[key]) return levelCache[key];
    var L = LEVELS[key], T = merge(TUNING, L.patch), A = {};
    for (var r in T.speed) T.speed[r] = T.speed[r] * L.defense;
    for (var k in ARCHETYPES) {
      A[k] = JSON.parse(JSON.stringify(ARCHETYPES[k]));
      A[k].speed = A[k].speed * L.offense;
      if (k === 'qb') { A[k].arm = L.arm; A[k].accuracy = L.accuracy; }
    }
    return (levelCache[key] = { key: key, name: L.name, hash: L.hash, tuning: key === 'nfl' ? TUNING : T, archetypes: key === 'nfl' ? ARCHETYPES : A });
  }
  /* where the ball is spotted across the field: on a hash or in the middle */
  function ballXFor(key, hash) {
    var h = (LEVELS[key] || LEVELS.nfl).hash, mid = 80 / 3;
    return hash === 'left' ? mid - h : hash === 'right' ? mid + h : mid;
  }

  var API = { DISTANCES: DISTANCES, ARCHETYPES: ARCHETYPES, SCENARIO: SCENARIO, TUNING: TUNING,
    LEVELS: LEVELS, LEVEL_KEYS: LEVEL_KEYS, level: level, ballXFor: ballXFor };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.FAW_CONFIG = API;
})(typeof window !== 'undefined' ? window : this);
