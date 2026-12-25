/* Floor General: the playbook. Every scenario the daily can deal.
 *
 * DATA, NOT CODE. engine.js runs a play and grades it; this file says where
 * ten men stand when you have to decide, and what each choice is worth.
 *
 * THE FLOOR is hoops/possession.js's half court in feet: x across (-25 to 25), y out
 * from the baseline (0 to 47), the rim at (0, 5.25). A day can deal a play
 * mirrored, so no copy here ever says left or right.
 *
 * A PLAY
 *   id, c     its name and its category (CATS)
 *   n         what the look is called, said AFTER you decide
 *   b         the situation, said before. It never gives the coverage away.
 *   clock     the clock at the decision, `game: 1` when it is the game's clock
 *             and not the shot clock, `mar` the score from your side
 *   think     seconds to decide (engine.js has the usual)
 *   you, m    you and your four at the decision. Man 4 is the big.
 *   d         their five, each on the man with his number. A number is a
 *             defender in front of his man, that many feet off.
 *   f, v      where men came from and what they passed through on the way
 *             ({ you, m: {n: spot}, d: {n: spot} }). Anyone not named drifts in.
 *   feed      the ball starts with this man and is passed to you. On an inbounds
 *             (c 'inb') he throws it from out of bounds, so f.m has him past the
 *             sideline (25), and he steps in to where m says once it is gone
 *   run       a break: the camera leaves the men behind the play
 *   o         three or four options, exactly one of them 'best'
 *   why       the read, in a sentence or two
 *
 * AN OPTION: { k, to, tag, t, g, w } and how it plays out
 *   k   pass, shoot, drive or hold (hold is `rl` on its button)
 *   at  where the man catches it and finishes. lob: 1 goes over the top.
 *   by  the defender who takes it, how: picked, stripped or charge
 *   then  a second pass, to this man. new: 1 is a pass that starts a new set.
 *   p     how often it goes in, when the grade's own rate is wrong
 *   e   how a hold ends: win, foul, last, new, vio
 *   sit: 1  the picture says yes and the clock or the score says no. A check
 *       holds every other grade to where the men are standing.
 */
(function(root){
'use strict';
function P(to, tag, t, g, w, x){ return Object.assign({ k: 'pass', to: to, tag: tag, t: t, g: g, w: w }, x || {}); }
function S(t, g, w, x){ return Object.assign({ k: 'shoot', t: t, g: g, w: w }, x || {}); }
function D(t, g, w, x){ return Object.assign({ k: 'drive', t: t, g: g, w: w }, x || {}); }
function H(rl, t, g, w, x){ return Object.assign({ k: 'hold', rl: rl, t: t, g: g, w: w }, x || {}); }

var CATS = {
  pnr: 'Pick and roll', brk: 'Fast break', help: 'Help defense', post: 'Post play',
  mis: 'Mismatch', clk: 'Shot clock', end: 'End of game', inb: 'Inbounds',
};
var CR = [22.5, 4.5], CL = [-22.5, 4.5], WR = [19, 22], WL = [-19, 22];

var PLAYS = [
/* ── pick and roll ─────────────────────────────────────────────────────── */
{ id: 'pnr_drop', c: 'pnr', n: 'Drop coverage', b: 'High ball screen. Plenty of clock.', clock: 14,
  you: [9, 28], m: [WL, CL, CR, [4, 15]], d: [[3, 30.5], [-13, 19], [-17, 7], [19, 7], [3.4, 9]],
  f: { you: [-3, 32], m: { 4: [6, 22] }, d: { 0: [-2.5, 28], 4: [5, 17] } }, v: { you: [3, 31], m: { 4: [2.5, 27.5] }, d: { 0: [0.5, 29.5], 4: [4, 12] } },
  o: [S('Pull up for three', 'best', 'Nobody was within reach of that shot.'),
    D('Turn the corner', 'fine', 'You got a floater over the big. It\'s okay. The open three was better.', { to: [4.5, 13], fin: 'floater' }),
    P(4, 'Roll man', 'Hit the roll man', 'poor', 'The big was sitting right on him.', { at: [3, 10] }),
    P(3, 'Corner', 'Throw it to the corner', 'bad', 'His man never left him.')],
  why: 'Their big stayed back and your man got stuck on the screen. When both happen, the pull-up is yours.' },

{ id: 'pnr_tag', c: 'pnr', n: 'The low man tags the roller', b: 'High ball screen. Your big is a hard roller.', clock: 13,
  you: [9, 25], m: [WL, CL, WR, [1.5, 11]], d: [[6.2, 27.4], [-13.5, 17.5], [-3.2, 8.5], 4, [5.5, 17]],
  f: { you: [-2, 31], m: { 4: [6, 21] }, d: { 0: [-1.5, 27.5], 2: [-16, 6], 4: [6, 18] } }, v: { you: [4, 29], m: { 4: [3, 24] }, d: { 0: [2, 29], 2: [-13, 7], 4: [6, 18.5] } },
  o: [P(2, 'Far corner', 'Skip it to the far corner', 'best', 'His man was in the lane. He had all day.'),
    P(4, 'Roll man', 'Hit the roll man', 'bad', 'The help was standing there waiting on it.', { by: 2 }),
    D('Drive on the big', 'poor', 'You took it into a big with help behind him.', { to: [2, 12], by: 4, how: 'stripped' }),
    S('Pull up', 'poor', 'Your man was right on your hip.')],
  why: 'The corner defender left his man to stop the roll. Find the man he left.' },

{ id: 'pnr_seal', c: 'pnr', n: 'Switch, and your big has a guard on him', b: 'High ball screen. Your big can score inside.', clock: 13,
  you: [10, 25], m: [WL, CL, CR, [2.5, 9.5]], d: [[-1.6, 11.2], [-15, 18.5], [-19, 6.5], 4, [7.2, 21.6]],
  f: { you: [-2, 31], m: { 4: [6, 21] }, d: { 0: [-1.5, 27.5], 4: [6, 19] } }, v: { you: [5, 29], m: { 4: [3.5, 23] }, d: { 0: [1.5, 24], 4: [6, 23] } },
  o: [P(4, 'Your big', 'Throw it to your big', 'best', 'He had a guard on his back, that deep. That\'s what you want.', { at: [1.8, 7.6], lob: 1 }),
    D('Take the big off the dribble', 'fine', 'You had a slow man on you. Not bad. The easy one was under the rim.', { to: [6, 11], fin: 'floater', beat: 4 }),
    S('Step back over the big', 'poor', 'He\'s long and he was right there.'),
    P(3, 'Corner', 'Throw it to the corner', 'poor', 'Nobody helped, so nobody was open out there.')],
  why: 'They switched, so a guard was stuck on your big right under the rim. Feed the size.' },

{ id: 'pnr_hedge', c: 'pnr', n: 'Hard hedge', b: 'High ball screen. They\'ve been jumping out at you all night.', clock: 14,
  you: [8, 30], m: [WL, CL, CR, [0.5, 21]], d: [[2.6, 31.6], [-15.5, 18.5], [-15.5, 7], [18.5, 7], [9.4, 26.2]],
  f: { you: [-3, 32], m: { 4: [5, 21] }, d: { 0: [-2.5, 28.5], 4: [6, 19] } }, v: { you: [2, 31.5], m: { 4: [2, 27] }, d: { 0: [0, 30], 4: [6, 24.5] } },
  o: [P(4, 'Short roll', 'Hit your big in the middle', 'best', 'He caught it with nobody in front of him.', { at: [0.5, 9] }),
    D('Split the two of them', 'bad', 'Two men, one ball. They took it.', { to: [6, 21], by: 4, how: 'stripped' }),
    S('Shoot over the hedge', 'poor', 'That\'s a tough one with a big in your face.'),
    H('Back out', 'Back it out', 'fine', 'No harm done. But your big was wide open.', { e: 'new' })],
  why: 'Their big jumped out at you and left yours alone. Get it to him quick and it\'s four on three.' },

{ id: 'pnr_blitz', c: 'pnr', n: 'Trap, with help on the roll', b: 'High ball screen. They want the ball out of your hands.', clock: 12,
  you: [10, 30], m: [[-10, 27.6], CL, CR, [2, 18]], d: [[7, 32.6], [0.6, 14], [-17.5, 7], [19, 7], [11.2, 26.4]],
  f: { you: [-3, 32], m: { 4: [6, 21] }, d: { 0: [-2.5, 28.5], 1: [-6, 21], 4: [6, 19] } }, v: { you: [4, 31.5], m: { 4: [3.5, 27] }, d: { 0: [1.5, 30.5], 1: [-4, 19], 4: [8.5, 25] } },
  o: [P(1, 'Top', 'Swing it to the top', 'best', 'His man had dropped all the way to the lane.'),
    P(4, 'Roll man', 'Force it to your big', 'poor', 'The help was already sitting on him.', { at: [2, 12] }),
    D('Split the trap', 'bad', 'You dribbled into two men.', { to: [7.5, 21], by: 4, how: 'stripped' }),
    H('Back out', 'Back it out', 'fine', 'You kept it. But somebody was open.', { e: 'new' })],
  why: 'Two on you, and a third man dropped onto your big. That left your man up top all alone.' },

{ id: 'pnr_under', c: 'pnr', n: 'He goes under the screen', b: 'High ball screen. Your jumper\'s been falling.', clock: 13,
  you: [6, 29.5], m: [WL, CL, CR, [2.4, 25.4]], d: [[2.4, 20.4], [-14, 19], [-18, 6.5], 4.5, [5.6, 14]],
  f: { you: [-3, 31], m: { 4: [5, 20] }, d: { 0: [-2.4, 27], 4: [5, 14] } }, v: { you: [1, 30.8], m: { 4: [2.6, 25] }, d: { 0: [0, 23], 4: [5.5, 13] } },
  o: [S('Shoot behind the screen', 'best', 'He gave you all that room. You took it.'),
    H('Reset', 'Run the screen again', 'fine', 'Fair enough. Run it lower next time and he can\'t get under.', { e: 'new' }),
    D('Drive anyway', 'poor', 'He went under to stop the drive. You drove right at him.', { to: [5, 18], by: 0, how: 'charge' }),
    P(4, 'Your big', 'Pass it to your big', 'poor', 'He caught it with his back to the rim, far from anything.', { new: 1, sit: 1 })],
  why: 'He ducked under the screen, so nobody was near you. Make him pay with the three.' },

{ id: 'pnr_ice', c: 'pnr', n: 'They ice the side screen', b: 'Side ball screen, out on the wing.', clock: 13,
  you: [19, 25], m: [[-14, 25], CL, [-9, 6], [8, 27.5]], d: [[17.4, 28.2], [-9.5, 19], [-17, 7], [-3.5, 8], [13.4, 13.2]],
  f: { you: [21, 30], m: { 4: [10, 19] }, d: { 0: [18.5, 27], 4: [11, 15] } }, v: { you: [20.5, 28], m: { 4: [15, 26] }, d: { 0: [17, 28.6] } },
  o: [P(4, 'Your big', 'Throw it back to your big', 'best', 'His man was guarding the baseline. Nobody was on him.', { p: 0.7 }),
    D('Take the baseline', 'poor', 'That\'s right where they wanted you.', { to: [14, 9], by: 4, how: 'charge' }),
    S('Shoot off the dribble', 'poor', 'Your man was attached to you.'),
    H('Reset', 'Pull it back out', 'fine', 'Safe. But your big was open for a beat.', { e: 'new' })],
  why: 'They took away the middle and sent you to a waiting big. That big left your screener. Throw it back.' },

{ id: 'pnr_reject', c: 'pnr', n: 'He cheats over the screen', b: 'Your big is coming to screen for you.', clock: 14,
  you: [0, 29.5], m: [[-21, 20], CL, WR, [5, 26.4]], d: [[3.2, 28.6], [-17, 16.5], [-18.5, 6.5], 4.5, [7.6, 21.5]],
  f: { you: [-1.5, 31.5], m: { 4: [7, 19] }, d: { 0: [-1, 27], 4: [6.5, 15] } }, v: { you: [-1, 30.5], d: { 0: [1, 27.6] } },
  o: [D('Go away from the screen', 'best', 'He was leaning. You were gone.', { to: [-2.4, 7.4] }),
    S('Shoot it', 'poor', 'He was right beside you.'),
    P(4, 'Your big', 'Pass it to your big', 'poor', 'That\'s a big man way out there with his man on him.', { p: 0.2, sit: 1 }),
    H('Reset', 'Wait it out', 'fine', 'Nothing lost. But the lane was open right then.', { e: 'new' })],
  why: 'He jumped to the screen side before you used it. Go the other way. There was nobody home.' },

{ id: 'pnr_slip', c: 'pnr', n: 'Your big slips the screen', b: 'Your big is coming to screen for you.', clock: 14,
  you: [2, 30], m: [WL, CL, CR, [3, 17.5]], d: [[-0.8, 26.2], [-15, 18.5], [-18.5, 6.5], [19, 7], [5.6, 26.2]],
  f: { you: [0, 32], m: { 4: [9, 17] }, d: { 0: [-0.2, 28], 4: [8, 14] } }, v: { you: [1, 31], m: { 4: [6, 24] }, d: { 4: [6.5, 21] } },
  o: [P(4, 'Slip man', 'Hit your big on the slip', 'best', 'Both of them were looking at you. Nobody was behind them.', { at: [1.5, 7.5], lob: 1 }),
    D('Drive between them', 'bad', 'Two men were waiting on that dribble.', { to: [2, 20], by: 0, how: 'stripped' }),
    S('Shoot it', 'poor', 'Two men in your face.'),
    H('Reset', 'Back it out', 'fine', 'You kept it. You also missed a layup for your big.', { e: 'new' })],
  why: 'Both defenders came up to you before the screen landed. Your big took off behind them. Lead him to the rim.' },

/* ── fast break ────────────────────────────────────────────────────────── */
{ id: 'brk_21_you', c: 'brk', n: 'Two on one. He picks you.', b: 'Steal. Two of you, one of them.', clock: 19, run: 1, think: 5,
  you: [-4, 15.5], m: [[-18, 33], [7, 12.5], [18, 36], [2, 38]], d: [[-2.4, 11.4], [-14, 30], [10, 31], [15, 33], [2, 34]],
  f: { you: [-7, 40], m: { 1: [-19, 46], 2: [11, 38], 3: [19, 46], 4: [2, 46.5] }, d: { 0: [0, 12], 1: [-15, 45], 2: [12, 46], 3: [16, 46], 4: [2, 45] } }, v: { you: [-6, 27], m: { 2: [10, 25] }, d: { 0: [0, 9] } },
  o: [P(2, 'Runner', 'Drop it off', 'best', 'He had nobody between him and the rim.', { at: [2, 7] }),
    D('Take it yourself', 'bad', 'He was set and you ran him over.', { to: [-2, 8], by: 0, how: 'charge' }),
    S('Pull up', 'poor', 'You had two on one and settled for a jumper.'),
    H('Pull out', 'Pull it out', 'poor', 'You gave back a free layup.', { e: 'new' })],
  why: 'One defender can\'t guard two. He stepped to you, so the other man had a layup.' },

{ id: 'brk_21_him', c: 'brk', n: 'Two on one. He takes the pass away.', b: 'Steal. Two of you, one of them.', clock: 19, run: 1, think: 5,
  you: [-5, 16], m: [[-18, 33], [8, 12.5], [18, 36], [2, 38]], d: [[4.6, 10.6], [-14, 30], [10, 31], [15, 33], [2, 34]],
  f: { you: [-7, 40], m: { 1: [-19, 46], 2: [11, 38], 3: [19, 46], 4: [2, 46.5] }, d: { 0: [0, 12], 1: [-15, 45], 2: [12, 46], 3: [16, 46], 4: [2, 45] } }, v: { you: [-7, 27], m: { 2: [11, 25] }, d: { 0: [0, 9] } },
  o: [D('Take it yourself', 'best', 'Clear runway. You took it.', { to: [-2, 7.2], fin: 'dunk' }),
    P(2, 'Runner', 'Force the pass', 'bad', 'He was sitting on that pass.', { by: 0 }),
    S('Pull up', 'poor', 'You had a layup and took a jumper.', { sit: 1 }),
    H('Pull out', 'Pull it out', 'poor', 'You gave back a free layup.', { e: 'new' })],
  why: 'He leaned to your teammate and dared you to finish. So finish.' },

{ id: 'brk_32_wing', c: 'brk', n: 'Three on two', b: 'Long rebound. Three of you, two of them.', clock: 19, run: 1,
  you: [0, 22.5], m: [[-17, 16], [16, 15], [-6, 40], [6, 41]], d: [[0.4, 18.2], [6.6, 9.4], [12, 34], [-6, 37], [5, 38]],
  f: { you: [0, 42], m: { 1: [-19, 38], 2: [19, 38], 3: [-6, 46.6], 4: [6, 46.6] }, d: { 0: [0, 20], 1: [1, 9], 2: [12, 46], 3: [-6, 46], 4: [5, 46] } }, v: { you: [0, 31], m: { 1: [-19, 26], 2: [18.5, 26] }, d: { 0: [0, 17.5], 1: [2, 8] } },
  o: [P(1, 'Wing', 'Hit the open wing', 'best', 'Both of them were busy somewhere else.', { at: [-5, 9] }),
    P(2, 'Far wing', 'Hit the other wing', 'poor', 'The back man was already leaning that way.', { at: [8, 9], cl: 1 }),
    D('Drive the middle', 'bad', 'You drove at two men and stopped the break.', { to: [0.4, 13], by: 0, how: 'charge' }),
    S('Pull up', 'poor', 'It\'s a break. You can do better than that.')],
  why: 'The top man came to the ball and the back man cheated to one side. The other wing was all alone.' },

{ id: 'brk_32_split', c: 'brk', n: 'They stay home with the wings', b: 'Long rebound. Three of you, two of them.', clock: 19, run: 1,
  you: [0, 22], m: [[-15, 13], [15, 13], [-6, 40], [6, 41]], d: [[10.2, 11.6], [-10.2, 11.6], [12, 34], [-6, 37], [5, 38]],
  f: { you: [0, 42], m: { 1: [-19, 38], 2: [19, 38], 3: [-6, 46.6], 4: [6, 46.6] }, d: { 0: [2, 16], 1: [-2, 11], 2: [12, 46], 3: [-6, 46], 4: [5, 46] } }, v: { you: [0, 31], m: { 1: [-19, 24], 2: [19, 24] }, d: { 0: [5, 12.5], 1: [-5, 11] } },
  o: [D('Attack the rim', 'best', 'Nobody stopped the ball. Good, you didn\'t either.', { to: [1, 7], fin: 'dunk' }),
    P(1, 'Wing', 'Pass to one wing', 'bad', 'His man had been waiting for it.', { by: 1 }),
    P(2, 'Far wing', 'Pass to the other wing', 'bad', 'His man had been waiting for it.', { by: 0 }),
    S('Pull up', 'poor', 'The whole lane was open and you stopped short.', { sit: 1 })],
  why: 'Both defenders ran to the wings and nobody stopped the ball. Make somebody stop you.' },

{ id: 'brk_trail', c: 'brk', n: 'The trailer', b: 'You pushed it. They all ran back to the paint.', clock: 18, run: 1,
  you: [15, 17.5], m: [[-1, 29.8], [-20, 11], [21.5, 6], [6.5, 9.5]], d: [[11.6, 14.6], [0.6, 15.5], [-14, 9], [16.5, 7.4], [5, 7]],
  f: { you: [9, 41], m: { 1: [0, 46.8], 2: [-19, 37], 3: [19, 32], 4: [4, 34] }, d: { 0: [7, 27], 1: [1, 34], 2: [-10, 25], 3: [12, 24], 4: [3, 23] } }, v: { you: [14, 29], m: { 1: [-1, 41], 2: [-21, 23], 3: [21, 18], 4: [6, 20] } },
  o: [P(1, 'Trailer', 'Throw it back to the trailer', 'best', 'Everybody ran right past him.'),
    D('Keep going', 'bad', 'You drove into three men.', { to: [8, 12], by: 0, how: 'charge' }),
    P(4, 'Your big', 'Force it to your big', 'bad', 'He had a man in front and a man behind.', { by: 0 }),
    S('Pull up', 'poor', 'He was right in front of you.')],
  why: 'When they all sprint to the paint, the last man down is open. Look behind you.' },

{ id: 'brk_alone', c: 'brk', n: 'No numbers', b: 'You got the rebound and ran. Your team is still coming.', clock: 18, run: 1,
  you: [6, 29], m: [[-17, 41], [19, 39], [-6, 43], [4, 45]], d: [[4.6, 24.6], [-3.6, 17], [9.5, 15], [-13, 36], [0.5, 9]],
  f: { you: [4, 46], m: { 1: [-17, 46.9], 2: [18, 46.9], 3: [-6, 46.9], 4: [4, 46.9] }, d: { 0: [3, 34], 1: [-2, 27], 2: [7, 25], 3: [-10, 45], 4: [0, 17] } }, v: { you: [5, 37] },
  o: [H('Pull out', 'Pull it out and wait', 'best', 'Good. Let your guys get there.', { e: 'new' }),
    D('Attack anyway', 'bad', 'One against four. They took it.', { to: [4, 18], by: 0, how: 'stripped' }),
    S('Pull up from deep', 'poor', 'Nobody there to rebound it.'),
    P(2, 'Trailer', 'Throw it behind you', 'fine', 'That works too. It\'s the same reset.', { new: 1 })],
  why: 'A break needs numbers, and it was you against four. Pull it out and run something.' },

{ id: 'brk_ahead', c: 'brk', n: 'He beat everybody down the floor', b: 'Rebound. Get up the floor.', clock: 21, run: 1, think: 5,
  you: [-7, 37], m: [[-18, 34], [9, 16.5], [16, 42], [0, 45]], d: [[-9.5, 31.6], [-13.5, 27], [6.5, 26], [13, 39], [0, 40]],
  f: { you: [-7, 46.8], m: { 1: [-18, 45], 2: [12, 36], 3: [16, 46.9], 4: [0, 46.9] }, d: { 0: [-6, 41], 1: [-14, 40], 2: [9, 38], 3: [13, 46], 4: [0, 45] } },
  o: [P(2, 'Up ahead', 'Throw it ahead', 'best', 'He caught it behind all of them.', { at: [3, 7.5] }),
    D('Dribble it up', 'poor', 'They stripped you on the way up. He was still all alone up there.', { to: [-4, 22], by: 0, how: 'stripped' }),
    S('Shoot it from here', 'bad', 'From half court? With a man all alone at the rim?', { p: 0.02, sit: 1 }),
    H('Slow down', 'Slow it down', 'poor', 'You gave their defense time to get back.', { e: 'new' })],
  why: 'The ball moves faster than anybody can run. If a man is behind the defense, throw it.' },

/* ── help defense ──────────────────────────────────────────────────────── */
{ id: 'help_corner', c: 'help', n: 'Help from the corner', b: 'You beat your man off the dribble.', clock: 11,
  you: [9.5, 14], m: [WL, [-9, 27], CR, [-7, 6.5]], d: [[7.4, 17.6], [-15, 18.5], [-5, 21], [8.8, 9.2], [-4.4, 8.4]],
  f: { you: [13, 29], d: { 0: [11.5, 25], 3: [18, 7] } }, v: { you: [13, 21], d: { 0: [10, 20.5], 3: [15, 7.5] } },
  o: [P(3, 'Corner', 'Kick it to the corner', 'best', 'His man left him to stop you.'),
    D('Go at the help', 'bad', 'He beat you to the spot.', { to: [6, 9], by: 3, how: 'charge' }),
    S('Float it', 'poor', 'It\'s a tough floater with a man right there.'),
    P(1, 'Far wing', 'Throw it across the floor', 'poor', 'His man could see that pass coming the whole way.')],
  why: 'The corner defender stepped up to stop you. That\'s one pass to an open three.' },

{ id: 'help_none', c: 'help', n: 'Nobody helps', b: 'You beat your man off the dribble.', clock: 12, think: 5,
  you: [5, 16.5], m: [WL, CL, CR, [-13, 26]], d: [[3, 21], [-15, 18.5], [-18.5, 5.5], [18.5, 5.5], [-10.5, 21.5]],
  f: { you: [7, 30], d: { 0: [6, 26.5] } }, v: { you: [8, 23], d: { 0: [5, 23.5] } },
  o: [D('Finish it', 'best', 'Nobody came. The rim was yours.', { to: [1.8, 7], fin: 'dunk' }),
    S('Pull up', 'fine', 'It was open. The rim was more open.'),
    P(3, 'Corner', 'Kick it to the corner', 'poor', 'His man stayed home. You passed up a layup.'),
    P(2, 'Far corner', 'Kick it to the far corner', 'poor', 'His man stayed home. You passed up a layup.')],
  why: 'Everybody stayed with their own man. If nobody stops you, keep going.' },

{ id: 'help_dump', c: 'help', n: 'The big steps up', b: 'You got into the lane. Your big is by the rim.', clock: 11,
  you: [6, 14.5], m: [WL, CL, CR, [-6.5, 6.5]], d: [[6.8, 18.4], [-14.5, 18], [-18.5, 6], [18, 6.4], [4.6, 9.6]],
  f: { you: [9, 29], d: { 0: [8, 25.5], 4: [-3, 7.5] } }, v: { you: [9.5, 21], d: { 0: [7.5, 22.5], 4: [-1, 8] } },
  o: [P(4, 'Your big', 'Drop it to your big', 'best', 'His man came to you. He had the rim to himself.', { at: [-2.4, 6] }),
    D('Go through the big', 'bad', 'He was waiting for you.', { to: [2.4, 8], by: 4, how: 'charge' }),
    S('Float it over him', 'fine', 'You can make that. The dump-off was a dunk.', { fin: 'floater' }),
    P(3, 'Corner', 'Kick it to the corner', 'poor', 'His man never moved.')],
  why: 'The rim protector stepped up to you. Whoever he left is standing under the basket.' },

{ id: 'help_nail', c: 'help', n: 'Help one pass away', b: 'You\'re driving to the middle.', clock: 12,
  you: [6.5, 22.5], m: [[-10.4, 27.6], CL, CR, [9, 6.5]], d: [[8, 18.8], [2.2, 19], [-17, 6.5], [18.5, 6], [7, 9.6]],
  f: { you: [15, 28], d: { 0: [12.5, 24.5], 1: [-5.5, 21.5] } }, v: { you: [11, 26], d: { 0: [10.5, 21.8], 1: [-3, 21] } },
  o: [P(1, 'Top', 'Kick it one pass over', 'best', 'His man was standing in your lane.'),
    D('Keep driving', 'poor', 'There were two men in that gap.', { to: [3.6, 15], by: 1, how: 'stripped' }),
    P(3, 'Corner', 'Throw it to the corner', 'poor', 'Nobody helped off that corner.'),
    H('Reset', 'Pull it back', 'fine', 'Safe. You had an open shooter, though.', { e: 'new' })],
  why: 'The next man over slid into the lane to stop you. He left a shooter one pass away.' },

{ id: 'help_two', c: 'help', n: 'One man guarding two', b: 'You\'re in the paint. Everybody collapsed.', clock: 10,
  you: [7.5, 13], m: [[-16, 24.4], CL, CR, [9.5, 5.4]], d: [[6, 17], [-17.2, 11.4], [2.8, 9.6], [18.5, 6], [8, 8.8]],
  f: { you: [10, 29], d: { 0: [9, 25.5], 1: [-12, 19], 2: [-17, 6.5] } }, v: { you: [10, 21], d: { 0: [8, 21.5], 1: [-14, 16], 2: [-8, 8] } },
  o: [P(1, 'Far wing', 'Skip it to the far wing', 'best', 'The last man had already dropped to the corner.'),
    P(2, 'Far corner', 'Skip it to the far corner', 'bad', 'That\'s the one he was waiting for.', { by: 1 }),
    D('Force your way to the rim', 'bad', 'Three men were around you.', { to: [4, 9], by: 2, how: 'charge' }),
    S('Float it', 'poor', 'A floater in a crowd.')],
  why: 'One defender had two shooters. He leaned to the corner, so the wing was open. Throw it away from the lean.' },

{ id: 'help_stunt', c: 'help', n: 'He only faked the help', b: 'You turned the corner on your man.', clock: 12, think: 5,
  you: [8, 18.5], m: [WL, CL, [20.5, 21], [-9, 24]], d: [[5.6, 22.4], [-15, 18], [-18.5, 6], [16.6, 19.2], [-7, 19.5]],
  f: { you: [7, 30], d: { 0: [6, 26.5], 3: [16, 18] } }, v: { you: [9.5, 24], d: { 0: [7, 25], 3: [13, 18.4] } },
  o: [D('Keep going', 'best', 'He bluffed. You didn\'t buy it.', { to: [2, 7] }),
    P(3, 'Wing', 'Kick it to the wing', 'bad', 'That\'s what the fake was for. He was already back.', { by: 3 }),
    S('Pull up', 'fine', 'Open jumper. But you had the rim.'),
    H('Reset', 'Pull it back', 'poor', 'You had your man beat and let him catch up.', { e: 'new' })],
  why: 'He jabbed at you and ran back to his man. A fake isn\'t help. The lane was still open.' },

{ id: 'help_extra', c: 'help', n: 'One more pass', b: 'The ball is swinging to you.', clock: 9, feed: 1, think: 5,
  you: [18, 22.5], m: [[-1, 29], WL, CR, [-7, 7]], d: [[0.6, 23.4], [-3, 14], [-14.5, 18], [16.6, 18.6], [-4.5, 9]],
  f: { you: [18.5, 23], d: { 0: [5, 21], 1: [-1, 25], 3: [17.5, 8] } }, v: { you: [18.3, 22.8], d: { 0: [3, 22], 1: [-2, 19], 3: [17.2, 13] } },
  o: [P(3, 'Corner', 'One more, to the corner', 'best', 'Good shot turned into a great shot.'),
    S('Shoot it', 'poor', 'He was flying right at you.'),
    D('Drive the closeout', 'fine', 'You got by him. Not bad. The corner was wide open.', { to: [8, 13], fin: 'floater', beat: 3 }),
    H('Reset', 'Pull it back out', 'poor', 'You let the defense catch up.', { e: 'new' })],
  why: 'The corner\'s own man ran at you. You weren\'t the open one anymore. He was.' },

/* ── post play ─────────────────────────────────────────────────────────── */
{ id: 'post_kick', c: 'post', n: 'Your man doubled the post', b: 'You fed your big and stayed ready.', clock: 9, feed: 4, think: 5,
  you: [13, 26.5], m: [WL, CL, [-7, 28], [8.5, 8.5]], d: [[9.6, 13], [-15, 18], [-18, 6.5], [-5.2, 23.6], [6.2, 7.6]],
  f: { you: [14.5, 24.5], d: { 0: [12.4, 20] } }, v: { you: [13.8, 25.8], d: { 0: [10, 15] } },
  o: [S('Let it fly', 'best', 'That\'s why you stayed ready.'),
    D('Put it on the floor', 'fine', 'You got something. The open three was better.', { to: [9, 18], fin: 'mid' }),
    P(4, 'Your big', 'Throw it back in', 'bad', 'Two men were still on him.', { by: 0 }),
    P(3, 'Top', 'Swing it', 'poor', 'You were the open man. Shoot that.')],
  why: 'Your man left you to double your big. He found you. Don\'t think, shoot.' },

{ id: 'post_lob', c: 'post', n: 'Fronted, with nobody behind', b: 'Your big wants it on the block.', clock: 13,
  you: [18, 23], m: [[-6, 28.8], [-21, 17], CL, [7, 8]], d: [4, 5, [-16, 14.5], [-18.5, 6], [9.8, 11.2]],
  f: { you: [15, 27], m: { 4: [9, 12] }, d: { 4: [7, 10] } }, v: { m: { 4: [8, 9.5] } },
  o: [P(4, 'Your big', 'Lob it over the top', 'best', 'Right over the top, with nobody behind him.', { at: [2.4, 6.6], lob: 1 }),
    P(1, 'Top', 'Swing it to the top', 'fine', 'Good ball movement. The lob was sitting there.'),
    S('Shoot it', 'poor', 'Your man was right in front of you.'),
    D('Drive it', 'poor', 'You drove at your own big and his man.', { to: [12, 15], by: 0, how: 'stripped' })],
  why: 'His man stood in front of him and nobody was behind. That\'s the lob.' },

{ id: 'post_nolob', c: 'post', n: 'Fronted, with help waiting', b: 'Your big wants it on the block.', clock: 13,
  you: [18, 23], m: [[-3, 29.6], [-20, 20], CL, [7.5, 8]], d: [4, [-7.4, 21.6], [-14, 17], [1.6, 7], [10, 11.2]],
  f: { you: [15, 27], m: { 4: [9, 12] }, d: { 3: [-13, 7], 4: [7, 10] } }, v: { m: { 4: [8.4, 9.5] }, d: { 3: [-6, 7.5] } },
  o: [P(1, 'Top', 'Swing it to the top', 'best', 'Swing, swing, open three. Their help was still in the lane.', { then: 3 }),
    P(4, 'Your big', 'Lob it over the top', 'bad', 'The help was behind him the whole time.', { at: [4, 6.6], lob: 1, by: 3 }),
    S('Shoot it', 'poor', 'Your man was right in front of you.'),
    H('Reset', 'Pull it back out', 'fine', 'Smart not to force it. But the ball has to move.', { e: 'new' })],
  why: 'They fronted him and hid a man behind him for the lob. Swing it. That help can\'t get back to the far corner in time.' },

{ id: 'post_seal', c: 'post', n: 'He has his man sealed', b: 'Your big is fighting for position.', clock: 14,
  you: [17, 21], m: [[-8, 28.4], WL, CL, [6, 9.6]], d: [[16.2, 16.6], 5, 5, [-16, 7], [1.6, 9.2]],
  f: { you: [15, 26], m: { 4: [2, 15] }, d: { 4: [3.4, 12] } }, v: { m: { 4: [5, 12] }, d: { 4: [2.8, 9.4] } },
  o: [P(4, 'Your big', 'Feed him now', 'best', 'You hit him right on time.', { at: [3.4, 6.2] }),
    D('Drive it', 'poor', 'You dribbled into his space, and your man took it.', { to: [11, 14], by: 0, how: 'stripped' }),
    P(1, 'Top', 'Swing it to the top', 'poor', 'He had position. It lasts about a second.', { sit: 1, new: 1 }),
    S('Shoot it', 'poor', 'Contested, with a layup waiting inside.')],
  why: 'He had his man on his back, two steps from the rim. A seal doesn\'t last. Throw it right then.' },

{ id: 'post_swing', c: 'post', n: 'They\'re scrambling out of the double', b: 'Your big got doubled and kicked it to you.', clock: 8, feed: 4, think: 5,
  you: [5, 29], m: [WL, CL, CR, [9, 9]], d: [[7, 12], [2.6, 24.4], [-16, 8], [18.5, 6.5], [6.4, 7]],
  f: { you: [5, 28.4], d: { 0: [6, 20], 1: [-11, 18] } }, v: { you: [5, 28.8], d: { 0: [7, 14], 1: [-4, 20.5] } },
  o: [P(1, 'Wing', 'Swing it to the wing', 'best', 'His man had run at you. Nobody else was close.'),
    S('Shoot it', 'poor', 'He was closing fast.'),
    P(4, 'Your big', 'Throw it back inside', 'bad', 'There were two men on him.', { by: 0 }),
    H('Reset', 'Pull it back out', 'poor', 'You let them get set. Now you\'ve got to do it all again with no clock.', { e: 'new' })],
  why: 'A double means somebody\'s open, and the ball finds him faster than the defense. The wing\'s man ran to you.' },

/* ── mismatch ──────────────────────────────────────────────────────────── */
{ id: 'mis_big_up', c: 'mis', n: 'A big man guarding you up close', b: 'They switched the screen. Now what?', clock: 11,
  you: [0, 29], m: [[-21, 20], CL, WR, [14, 8]], d: [[11, 9.6], [-17, 16.5], [-18.5, 6], 4.5, [2.8, 26.2]],
  f: { you: [-3, 31], m: { 4: [6, 21] }, d: { 0: [-2.5, 27.5], 4: [7, 18] } }, v: { you: [2, 31], m: { 4: [6, 18] }, d: { 0: [6, 21], 4: [5, 25] } },
  o: [D('Go by him', 'best', 'He can\'t move his feet like that. You were gone.', { to: [-2, 7.2], beat: 4 }),
    S('Step back', 'fine', 'You got it off. But he can\'t guard the drive.'),
    P(4, 'Your big', 'Throw it to your big', 'poor', 'His man was in front of that pass.'),
    H('Reset', 'Back it out', 'poor', 'You had the matchup you wanted.', { e: 'new' })],
  why: 'He\'s slow and he was up on you with nobody behind him. Go right by him.' },

{ id: 'mis_big_off', c: 'mis', n: 'A big man backing off you', b: 'They switched the screen. Now what?', clock: 10,
  you: [2, 29.5], m: [WL, CL, CR, [-9, 24]], d: [[-7, 20], [-14.5, 18], [-18, 6.5], 5, [1.6, 20]],
  f: { you: [-3, 31], m: { 4: [6, 21] }, d: { 0: [-2.5, 27.5], 4: [7, 18] } }, v: { you: [3, 30.8], m: { 4: [0, 25] }, d: { 0: [-1, 23], 4: [3, 22] } },
  o: [S('Shoot it', 'best', 'Nobody near you. That\'s a warmup shot.'),
    D('Drive at him', 'poor', 'He was standing in the paint already.', { to: [2, 16], by: 4, how: 'charge' }),
    P(4, 'Your big', 'Pass it to your big', 'fine', 'He\'s got a guard on him. But he\'s far from the rim.'),
    H('Reset', 'Back it out', 'poor', 'You won\'t get a better look than that one.', { e: 'new' })],
  why: 'He was scared of the drive, so he gave you the jumper. Take what he gives you.' },

{ id: 'mis_bait', c: 'mis', n: 'Everybody\'s watching the mismatch', b: 'Your big has a guard on him down low.', clock: 12,
  you: [13, 26], m: [[-18, 22.5], CL, [-3, 29], [8, 9]], d: [[9.6, 11.6], [-4.4, 12], [-15, 7], [-1, 27], [10.6, 22.4]],
  f: { you: [8, 30], m: { 4: [6, 18] }, d: { 0: [5, 16], 1: [-14, 18], 4: [8, 26] } }, v: { m: { 4: [7.5, 13] }, d: { 1: [-9, 14.5] } },
  o: [P(1, 'Far wing', 'Skip it to the far wing', 'best', 'His man was watching your big.'),
    P(4, 'Your big', 'Feed the mismatch', 'bad', 'They were waiting for exactly that.', { by: 0 }),
    S('Shoot over the big', 'poor', 'He\'s long and he was right on you.'),
    P(3, 'Top', 'Swing it to the top', 'fine', 'It keeps moving. The far side was wide open.', { new: 1 })],
  why: 'They loaded up on your big and left the far side. A mismatch pulls help. Punish the help.' },

{ id: 'mis_hunt', c: 'mis', n: 'Go get the matchup', b: 'Their stopper is on you. Their worst defender is on your screener. Lots of clock.', clock: 18,
  you: [0, 30], m: [WL, CL, CR, [12, 20]], d: [3, 4.5, 5, 4.5, [9.6, 17]],
  f: { you: [0, 35], d: { 0: [0, 31] } },
  o: [H('Reset', 'Call for a screen', 'best', 'Make the weak one guard you. That\'s how it\'s done.', { e: 'new' }),
    D('Go at the stopper', 'poor', 'That\'s his job, and he\'s good at it.', { to: [0.4, 19], by: 0, how: 'stripped' }),
    S('Shoot over him', 'bad', 'A contested three with all that clock?'),
    P(1, 'Wing', 'Swing it to the wing', 'fine', 'Fine. But you never tested their weak spot.', { new: 1 })],
  why: 'You had time and a bad matchup. Bring the screen, make them switch, and pick on the weak defender.' },

/* ── shot clock ────────────────────────────────────────────────────────── */
{ id: 'clk_three', c: 'clk', n: 'Out of time', b: 'Shot clock is down to {clock}.', clock: 3, think: 4,
  you: [-9, 25.5], m: [[13, 26], CL, CR, [6, 9]], d: [[-6.6, 19.8], 4.5, 5, 5, [4, 9]],
  f: { you: [0, 30], d: { 0: [0, 26.5] } }, v: { you: [-5, 29], d: { 0: [-4, 24] } },
  o: [S('Shoot it now', 'best', 'You had a sliver of room and no time. Up it goes.', { p: 0.6 }),
    D('Try to get to the rim', 'fine', 'You got something up. The jumper was cleaner.', { to: [-6, 16], fin: 'floater', beat: 0 }),
    P(1, 'Slot', 'Swing it', 'poor', 'He caught it with a man on him and no clock.'),
    H('Reset', 'Reset', 'bad', 'Reset with what clock?', { e: 'vio' })],
  why: 'With no time left, the first decent look is the best look. A shot beats a violation.' },

{ id: 'clk_five', c: 'clk', n: 'Late clock, one man open', b: 'Shot clock is down to {clock}. You\'re stuck in a crowd.', clock: 5, think: 4,
  you: [5, 18], m: [WL, CL, CR, [-6, 8]], d: [[3.4, 20.8], [-14, 18], [-18, 6], [5.6, 13.6], [0.6, 12.6]],
  f: { you: [8, 29], d: { 0: [7, 25.5], 3: [18, 7], 4: [-4, 10] } }, v: { you: [8.5, 23], d: { 0: [6, 22.8], 3: [14, 11] } },
  o: [P(3, 'Corner', 'Fire it to the corner', 'best', 'Quick pass, open shot, with time to spare.'),
    S('Force it up', 'poor', 'Three men were around you.'),
    D('Keep dribbling', 'bad', 'Nowhere to go and they took it.', { to: [4.5, 14], by: 3, how: 'stripped' }),
    H('Reset', 'Pull it back out', 'bad', 'There was no time to start over.', { e: 'vio' })],
  why: 'Three men around you means somebody is free. A pass takes half a second. You had time for that.' },

{ id: 'clk_early', c: 'clk', n: 'Nothing there, and lots of clock', b: 'You brought it up. They\'re set.', clock: 19,
  you: [4, 28], m: [WL, CL, WR, [-7, 9]], d: [[3.2, 24.8], 4, 5, 4, [-2, 9.4]],
  f: { you: [0, 40], d: { 0: [1, 33] } },
  o: [H('Reset', 'Run some offense', 'best', 'Right. Make them guard something.', { e: 'new' }),
    P(3, 'Wing', 'Swing it', 'fine', 'Moving the ball is never wrong here.', { new: 1 }),
    S('Shoot it', 'poor', 'A contested shot with the clock full.'),
    D('Drive into the set defense', 'bad', 'Five men were waiting on you.', { to: [2, 17], by: 0, how: 'stripped' })],
  why: 'They were set, and you had all the time in the world. Don\'t take a bad shot early. Make them move.' },

{ id: 'clk_241', c: 'clk', n: 'Two for one', b: '{clock} seconds left in the third. You\'ve got it.', clock: 34, game: 1, cx: '3RD QTR', think: 6,
  you: [2, 27], m: [WL, CL, CR, [12, 25]], d: [[5.8, 24], 4.5, 5, 5, [9.4, 20.4]],
  f: { you: [0, 38], d: { 0: [1, 31] } }, v: { you: [2, 32], d: { 0: [3, 27] } },
  o: [D('Go now', 'best', 'Good look, and you get the ball back.', { to: [-1.6, 7.2] }),
    S('Pull up quick', 'fine', 'Quick was right. The lane was better than the jumper.'),
    H('Hold it', 'Run the clock down', 'poor', 'They get the last shot of the quarter now.', { e: 'new' }),
    P(4, 'Your big', 'Throw it to your big', 'poor', 'That took time and got you nothing.', { new: 1 })],
  why: 'Shoot early here and you get it back before the buzzer. That\'s two trips to their one.' },

{ id: 'clk_last', c: 'clk', n: 'Last shot of the quarter', b: 'End of the half. {clock} seconds left and the shot clock is off.', clock: 17, game: 1, cx: '2ND QTR', think: 6,
  you: [3, 30], m: [WL, CL, CR, [-6, 9]], d: [3.5, 4.5, 5, 4.5, [-3.4, 8.8]],
  f: { you: [0, 40], d: { 0: [1, 34] } },
  o: [H('Hold it', 'Hold for the last shot', 'best', 'You took the last shot and left them no time.', { e: 'last' }),
    S('Shoot it now', 'bad', 'Contested, and it hands them a shot too.'),
    D('Go right now', 'poor', 'He was in front of you. He took it, and they had time left.', { to: [2.4, 20], by: 0, how: 'stripped' }),
    P(1, 'Wing', 'Swing it', 'fine', 'No harm. Just make sure you get it back.', { new: 1 })],
  why: 'With the shot clock off, you decide when the half ends. Hold it, then go late.' },

/* ── end of game ───────────────────────────────────────────────────────── */
{ id: 'end_up2', c: 'end', n: 'Up late. Make them foul.', b: 'Up {lead}. {clock} seconds left. The shot clock is off.', clock: 12, game: 1, mar: 2, think: 6,
  you: [-3, 34], m: [[-19, 25], CL, CR, [14, 24]], d: [[-1.8, 30.4], 3.5, 4, 4, [10.6, 20.4]],
  f: { you: [2, 40], d: { 0: [1, 35] } },
  o: [H('Hold it', 'Hold it and take the foul', 'best', 'They had to foul you. Two shots and more clock gone.', { e: 'foul' }),
    S('Shoot the three', 'bad', 'You didn\'t need a shot. The clock was already on your side.'),
    D('Go score', 'poor', 'You didn\'t need points. You needed the ball, and they took it.', { to: [-1, 22], by: 0, how: 'stripped' }),
    P(4, 'Your big', 'Throw it to your big', 'poor', 'He caught it a long way out, and he\'s who they want to foul.', { new: 1 })],
  why: 'You\'re ahead, so the clock is on your side. Keep it and make them come to you.' },

{ id: 'end_trap', c: 'end', n: 'Trapped with a lead', b: 'Up {lead}. {clock} seconds left. Here they come.', clock: 14, game: 1, mar: 1,
  you: [16, 32.5], m: [[-4, 32], CL, [-19, 24], [4, 14]], d: [[12.8, 30], [15.6, 28.4], [-13, 11], [-13, 22], [2, 11]],
  f: { you: [8, 40], d: { 0: [8, 35], 1: [1, 27] } }, v: { you: [13.5, 37], d: { 0: [11, 33], 1: [9.6, 27] } },
  o: [P(1, 'Middle', 'Get it out to the middle', 'best', 'Out of the trap, and nobody near him.', { new: 1 }),
    H('Hold it', 'Hold on to it', 'bad', 'Two men and a sideline. You weren\'t getting out.', { e: 'strip' }),
    D('Dribble through it', 'bad', 'They took it and went the other way.', { to: [14, 23], by: 1, how: 'stripped' }),
    S('Throw one up', 'bad', 'You were ahead. You didn\'t need that.')],
  why: 'Two on you by the sideline means a free man in the middle. Get rid of it before they get there.' },

{ id: 'end_down2', c: 'end', n: 'Down two with a lane', b: 'Down {lead}. {clock} seconds left.', clock: 6, game: 1, mar: -2, think: 5,
  you: [5, 29], m: [WL, CL, CR, [-13, 26]], d: [[8.8, 28.6], 4, 4.5, 4.5, [-10.4, 21.4]],
  f: { you: [0, 35], d: { 0: [1, 31] } }, v: { you: [3, 33], d: { 0: [5.4, 30.6] } },
  o: [D('Attack and tie it', 'best', 'Two ties it, and you got to the rim.', { to: [1.6, 7] }),
    S('Shoot the three', 'poor', 'He was on your hand, and two was enough.'),
    P(3, 'Corner', 'Throw it to the corner', 'bad', 'His man was right there.'),
    H('Hold it', 'Look for something better', 'bad', 'Nothing was better, and the clock ran out.', { e: 'vio' })],
  why: 'Two ties it. The lane was wide open and nobody was home. Don\'t get cute.' },

{ id: 'end_down3', c: 'end', n: 'Down three. They\'ll give you two.', b: 'Down {lead}. {clock} seconds left. No timeouts.', clock: 7, game: 1, mar: -3,
  you: [6, 29], m: [[-15, 25.5], CL, CR, [-2.5, 21.5]], d: [[8.6, 32], [-3.6, 23.6], [-20, 8], [21, 8.6], [5.6, 24.4]],
  f: { you: [0, 35], m: { 1: [3, 12], 4: [-2, 19] }, d: { 0: [1, 31.6], 1: [2, 14], 4: [2, 17] } }, v: { you: [5, 32], m: { 1: [-6, 19.5] }, d: { 0: [6, 34], 1: [-0.6, 19] } },
  o: [P(1, 'Slot', 'Hit the man off the screen', 'best', 'Clean look at the tie.'),
    D('Take the layup', 'poor', 'It went in. You\'re still behind, and now they get the ball.', { to: [2, 8], p: 1, sit: 1, beat: 4 }),
    S('Shoot over the big', 'poor', 'It had to be a three, just not that one.'),
    P(3, 'Corner', 'Throw it to the corner', 'bad', 'His man never left the line. He picked it off.', { by: 3 })],
  why: 'A layup leaves you short, so they let you have it. Your shooter came off a screen clean. Find the three.' },

{ id: 'end_quick2', c: 'end', n: 'Down three with time for a quick two', b: 'Down {lead}. {clock} seconds left. Two timeouts.', clock: 26, game: 1, mar: -3,
  you: [7, 29], m: [WL, CL, CR, [-10, 26]], d: [[10.2, 30.2], 2.5, 3, 3, [-9, 23]],
  f: { you: [0, 36], d: { 0: [1, 32.4] } }, v: { you: [5, 33], d: { 0: [6, 34.4] } },
  o: [D('Get the quick two', 'best', 'Quick, and at the rim. Now foul and get it back.', { to: [1.8, 7.2] }),
    S('Force a three', 'poor', 'He was all over that.'),
    P(1, 'Wing', 'Find a shooter', 'poor', 'They were glued to every shooter.'),
    H('Hold it', 'Run the clock down', 'bad', 'You were behind, and you let the clock run out.', { e: 'vio' })],
  why: 'They guarded the line and gave you the rim. With this much time you can score, foul and get one more.' },

{ id: 'end_foulgive', c: 'end', n: 'They have a foul to give', b: 'Tied. {clock} seconds left. They have a foul to give.', clock: 10, game: 1, mar: 0,
  you: [-4, 27], m: [WR, [-21, 19], CR, [13, 26]], d: [[-7.2, 25], 4.5, 4, 4.5, [10.4, 21.4]],
  f: { you: [0, 38], d: { 0: [0, 33] } }, v: { you: [-3, 32], d: { 0: [-4.6, 28] } },
  o: [D('Go now', 'best', 'You beat them to it. No time to use that foul.', { to: [-1.4, 7.2] }),
    H('Hold it', 'Hold for the last shot', 'poor', 'They fouled you with nothing left on the clock. Now you\'re starting over.', { e: 'foul0' }),
    S('Pull up', 'fine', 'You went early, which was right. The lane was open.'),
    P(4, 'Your big', 'Throw it to your big', 'poor', 'He\'s far from the rim with a man on him.', { new: 1 })],
  why: 'If you wait, they burn that foul and wreck your last shot. The lane was open early. Take it.' },

{ id: 'end_double', c: 'end', n: 'They won\'t let you take it', b: 'Tied. {clock} seconds left. Everybody knows who\'s shooting.', clock: 5, game: 1, mar: 0, think: 5,
  you: [3, 30], m: [[-14, 26], CL, CR, [9, 8]], d: [[4.6, 26.6], [-0.4, 26.4], [-17, 7], [19, 6.6], [6.4, 8]],
  f: { you: [0, 36], d: { 0: [0.6, 32], 1: [-10, 20] } }, v: { you: [2, 32], d: { 0: [2.6, 28], 1: [-6, 23] } },
  o: [P(1, 'Slot', 'Trust the open man', 'best', 'Two on you, nobody on him. That\'s a winning play.'),
    S('Take the hero shot', 'bad', 'Over two men, with a teammate all alone.'),
    D('Split them', 'poor', 'Two men closed that gap.', { to: [2, 19], by: 0, how: 'stripped' }),
    P(3, 'Corner', 'Throw it to the corner', 'poor', 'His man never left.')],
  why: 'They sent two at you because they\'re scared of you. The right play is the man they left.' },

{ id: 'end_down1', c: 'end', n: 'Down one. Any bucket wins it.', b: 'Down {lead}. {clock} seconds left.', clock: 4, game: 1, mar: -1, think: 4,
  you: [7, 18], m: [WL, CL, CR, [-6, 8]], d: [[1.6, 21.6], [-14, 18], [-18, 6], 4, [2.4, 9.4]],
  f: { you: [2, 31], d: { 0: [1.6, 27.6] } }, v: { you: [7, 25], d: { 0: [2, 25] } },
  o: [S('Pull up right there', 'best', 'Open from your spot. That\'s the shot.'),
    D('Go at the big', 'poor', 'He was waiting under the rim.', { to: [3.4, 11], by: 4, how: 'charge' }),
    P(3, 'Corner', 'Find a three', 'poor', 'You didn\'t need three, and he was covered.'),
    H('Hold it', 'Wait for something', 'bad', 'You had it. The clock took it.', { e: 'vio' })],
  why: 'One bucket wins it, so an open jumper is plenty. A big was guarding the rim. Stop short and shoot.' },

/* ── inbounds ──────────────────────────────────────────────────────────── */
{ id: 'inb_catch', c: 'inb', n: 'Catch and shoot', b: 'Down {lead}. {clock} seconds left. The inbounds is coming to you.', clock: 3, game: 1, mar: -3, think: 4, feed: 1,
  you: [6, 29.5], m: [[23.2, 28], CL, [-17, 23], [1, 24.6]], d: [[0.6, 21], [19, 26], [-18.5, 7], [-13.6, 19], [3.6, 17]],
  f: { you: [-4, 14], m: { 1: [26.6, 28], 4: [0, 22] }, d: { 0: [-3, 11.6], 4: [1, 17] } }, v: { you: [-2, 24], m: { 4: [0.6, 24] }, d: { 0: [-1.4, 17] } },
  o: [S('Shoot it', 'best', 'Clean catch, clean look, no time to waste.'),
    D('Drive it', 'bad', 'They took it on the way. And a two wasn\'t enough anyway.', { to: [6, 14], by: 4, how: 'stripped' }),
    P(3, 'Far wing', 'Find somebody else', 'poor', 'That took time you didn\'t have, and he was covered.'),
    P(1, 'Inbounder', 'Give it back', 'bad', 'His man was sitting on that pass. He took it.', { by: 1 })],
  why: 'You came off a screen wide open, and you need three. There\'s one move. Catch it and shoot it.' },

{ id: 'inb_drive', c: 'inb', n: 'He\'s chasing you', b: 'Tied. {clock} seconds left. The inbounds is coming to you.', clock: 5, game: 1, mar: 0, think: 4, feed: 1,
  you: [6, 24], m: [[23.2, 28], CL, WL, [-12, 25.6]], d: [[9.4, 27], [21, 25.4], [-18.5, 6.5], [-14.6, 18], [-10, 20.6]],
  f: { you: [-3, 17], m: { 1: [26.6, 28] }, d: { 0: [-1, 15] } }, v: { you: [3, 28], d: { 0: [3, 24] } },
  o: [D('Go straight to the rim', 'best', 'He was behind you the whole way.', { to: [1.6, 7] }),
    S('Pull up', 'fine', 'Decent look. But the lane was empty.'),
    P(1, 'Inbounder', 'Give it back', 'poor', 'His man was standing right there.'),
    H('Hold it', 'Slow down and set up', 'poor', 'You had him beat. Then you didn\'t.', { e: 'last' })],
  why: 'You caught it moving and your man was behind you. Keep going. Don\'t let him get back in front.' },

{ id: 'inb_back', c: 'inb', n: 'Watch the inbounder', b: 'Down {lead}. {clock} seconds left. The inbounds is coming to you.', clock: 7, game: 1, mar: -2, feed: 1,
  you: [10, 30], m: [[21, 23], CL, [-18, 22], [-7, 9]], d: [[7.4, 27.4], [11.4, 25.8], [-18.5, 6.5], 4.5, [-4.4, 9]],
  f: { you: [0, 24], m: { 1: [26.6, 28] }, d: { 0: [1, 20.6], 1: [21, 27] } }, v: { you: [5, 28.6], d: { 0: [4, 25], 1: [18, 27] } },
  o: [P(1, 'Inbounder', 'Give it right back', 'best', 'His man turned and ran at you. Everybody forgets that guy.'),
    S('Shoot over two', 'bad', 'Two men had hands up.'),
    D('Split them', 'poor', 'They closed the gap on you.', { to: [9, 20], by: 1, how: 'stripped' }),
    P(3, 'Far wing', 'Throw it across', 'poor', 'It\'s a long pass and his man was home.')],
  why: 'The inbounder\'s man left to double you. The most forgotten man on the floor is the one who just passed it.' },
];

var api = { CATS: CATS, PLAYS: PLAYS };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (root) root.FG_PLAYS = api;
})(typeof window !== 'undefined' ? window : null);
