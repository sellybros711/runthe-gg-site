/* RUN THE RAFTERS: THE DRILL LIBRARY. What there is to practice, what goes with what, and what a team can run.
   Only data and the small questions asked of it. What practice does to a club is in sim.js ("PRACTICE"), what it looks like is in board.js and plays.js. */
(function (root) {
/* THE EIGHT CATEGORIES. One set for the whole game: a drill, a skill, a team's shape and a team's name all belong to one. sk: the skill that goes with it. col: its color, the owner's palette. This is the only place it is written: PARTS.COL and the panels in club-maker.js read it from here */
const CATS = { shoot: { col: '#f27a24', n: 'Shooting', sk: 'S' }, inside: { col: '#9258e8', n: 'Inside', sk: 'I' }, plays: { col: '#b9e83d', n: 'Playmaking', sk: 'P' }, run: { col: '#00c1b1', n: 'Speed' }, def: { col: '#3975ee', n: 'Defense', sk: 'D' }, glass: { col: '#ffc83a', n: 'Rebounds' }, legs: { col: '#e53935', n: 'Stamina' }, clutch: { col: '#eb52ac', n: 'Clutch' } };
/* what each of the eight means, in plain words, for the sheet that names them */
const MEANS = { shoot: 'Shots from outside.', inside: 'Shots near the basket.', plays: 'Passing, dribbling, and two men working together.', run: 'Getting down the floor first. Fast breaks.', def: 'Stopping the other team.', glass: 'Getting the ball after a miss.', legs: 'A deep bench and rested players.', clutch: 'The last minutes of a close game.' };
/* WHO A TEAM CAN BE. Eleven ways to play that practice builds, and two rare ones that grow out of two others once a combo has opened them (from: the two).
   n: the name. s: a short one. a: what they do, in the middle of a sentence. is: what people say they are. work: what you do more of. side: O attack, D defense, G the glass, C the end of games, L legs. men: who it takes. ans: the teams who have an answer to it
   perks: what each step puts on the court, [the line, what is counted: one, many]. A line with two versions is [before the three point line, after it]. What each one does to a trip is in game.js (PERK), and nowhere else
   away: how the bench takes it away for a night: [the button, what it costs you, what kind of cost] */
const STEPS = ['Not formed yet', 'Forming', 'Well known', 'Feared'];
const SYS = {
  brk: { n: 'Runners', s: 'Break', a: 'the fast break', is: 'a running team', work: 'speed', cat: 'run', side: 'O', ans: ['man', 'reb'], men: 'five starters with high Playmaking', perks: [['The guards run on every rebound.', 'fast break basket', 'fast break baskets'], [['The last man down the floor gets an open jumper.', 'The last man down the floor shoots an open three.'], 'shot by the last man down the floor', 'shots by the last man down the floor'], ['Fast breaks even after a made basket.', 'fast break after a basket', 'fast breaks after a basket']], away: ['Send two men back', 'You get fewer rebounds on offense', 'orb'] },
  half: { n: 'Clockwork', s: 'Sets', a: 'the passing game', is: 'a passing team', work: 'passing', cat: 'plays', side: 'O', ans: ['zone', 'deep'], men: 'high Playmaking and Shooting in all five starters', perks: [['One extra pass, one better shot.', 'basket off the extra pass', 'baskets off the extra pass'], ['The ball is safe. Fewer turnovers.', 'turnover saved', 'turnovers saved'], ['A cut behind the defense, and a shot at the rim.', 'cut behind the defense', 'cuts behind the defense']], away: ['Trade men on every cut', 'They get easier shots at the rim', 'rim'] },
  pnr: { n: 'Two man show', s: 'Pick and roll', a: 'the pick and roll', is: 'a pick and roll team', work: 'pick and roll work', cat: 'plays', side: 'O', ans: ['zone', 'press'], men: 'a guard with high Playmaking and a big man with high Inside', perks: [['The big man screens, runs to the rim and gets the ball.', 'basket by the big man off a screen', 'baskets by the big man off a screen'], ['The guard gets a slow big man on him, and shoots.', 'shot over a big man', 'shots over a big man'], ['Two men guard the ball, so somebody else is open.', 'open shot for the third man', 'open shots for the third man']], away: ['Drop back on every screen', 'They get easier shots from outside', 'out'] },
  post: { n: 'Bullies', s: 'Post', a: 'the inside game', is: 'a team that lives inside', work: 'inside work', cat: 'inside', side: 'O', ans: ['zone', 'three'], men: 'a big man with high Inside', perks: [['The ball goes inside first.', 'shot inside by a big man', 'shots inside by a big man'], ['Shots inside draw more fouls.', 'foul drawn inside', 'fouls drawn inside'], ['After halftime, shots inside get easier.', 'basket inside after halftime', 'baskets inside after halftime']], away: ['Two men on their big man', 'They get easier shots from outside', 'out'] },
  three: { n: 'Bombers', s: 'Outside', a: 'the outside shot', is: 'a shooting team', work: 'shooting', cat: 'shoot', side: 'O', ans: ['man', 'brk'], men: 'three starters with high Shooting', perks: [['Drive in, then pass out to an open shooter.', 'open shot off a drive', 'open shots off a drive'], ['The big men can shoot from outside.', 'jumper by a big man', 'jumpers by a big man'], ['A man who is making shots keeps getting the ball.', 'shot by the man on a roll', 'shots by the man on a roll']], away: ['Stay on the shooters', 'They get easier shots at the rim', 'rim'] },
  man: { n: 'Lockdown', s: 'Man', a: 'man defense', is: 'a lockdown defense', work: 'man defense', cat: 'def', side: 'D', ans: ['half', 'pnr'], men: 'high Defense in all five starters', perks: [['Every jump shot has a hand in front of it.', 'missed jumper forced', 'missed jumpers forced'], ['Everybody runs back. No easy fast breaks.', 'fast break stopped', 'fast breaks stopped'], ['The best defender stays on the other team\'s best man.', 'miss by their best man', 'misses by their best man']], away: ['Run them into screens', 'Your men defend a little worse', 'legs'] },
  zone: { n: 'The wall', s: 'Wall', a: 'help defense near the basket', is: 'a wall in the paint', work: 'help defense', cat: 'def', side: 'D', ans: ['three', 'reb'], men: 'a big man with high Defense', perks: [['Nothing is easy near the basket.', 'miss at the rim', 'misses at the rim'], ['One shot, and no second try.', 'second chance taken away', 'second chances taken away'], ['No way in, and the shot clock runs down.', 'rushed shot forced', 'rushed shots forced']], away: ['Shoot from outside', 'Your own shots at the rim get harder', 'myrim'] },
  press: { n: 'Swarm', s: 'Press', a: 'the press', is: 'a pressing team', work: 'pressing', cat: 'def', side: 'D', ans: ['half', 'post'], men: 'high Playmaking and Defense in all five starters', perks: [['After a basket, two men trap the ball.', 'turnover forced', 'turnovers forced'], ['A steal turns into a quick layup.', 'fast break off a steal', 'fast breaks off a steal'], ['The press forces more turnovers in the fourth quarter.', 'fourth quarter turnover forced', 'fourth quarter turnovers forced']], away: ['Bring the ball up slowly', 'You get fewer fast breaks', 'run'] },
  reb: { n: 'Glass eaters', s: 'Glass', a: 'rebounding', is: 'a rebounding team', work: 'rebounding', cat: 'glass', side: 'G', ans: ['three', 'brk'], men: 'starters with high Inside', perks: [['On offense, two men go after every miss.', 'extra rebound on offense', 'extra rebounds on offense'], ['An offensive rebound goes straight back up.', 'quick basket off a rebound', 'quick baskets off a rebound'], ['The other team gets one shot.', 'second chance taken away', 'second chances taken away']], away: ['Everybody stays for the rebound', 'You get fewer fast breaks', 'run'] },
  clu: { n: 'Closers', s: 'Closing', a: 'the last few minutes', is: 'a team that closes', work: 'late game work', cat: 'clutch', side: 'C', ans: ['brk', 'press'], men: 'one great player and veterans', perks: [['Late free throws go in more often.', 'late free throw made', 'late free throws made'], ['Late in a close game, the best man gets the ball.', 'late shot by the best man', 'late shots by the best man'], ['Late in a close game, the other team misses more.', 'late miss forced', 'late misses forced']], away: ['Two men on their best man', 'They get easier shots from outside', 'out'] },
  deep: { n: 'Ten deep', s: 'Bench', a: 'bench play', is: 'a team that comes in waves', work: 'conditioning', cat: 'legs', side: 'L', ans: ['post', 'clu'], men: 'three good men on the bench', perks: [['The bench scores when it comes in.', 'basket by the bench', 'baskets by the bench'], ['The starters sit more and stay fresh.', 'basket right after halftime', 'baskets right after halftime'], ['By the fourth quarter the other team is tired.', 'tired miss in the fourth quarter', 'tired misses in the fourth quarter']], away: ['Slow the game down', 'You get fewer fast breaks', 'run'] },
  gun: { n: 'Run and gun', s: 'Run and gun', a: 'quick shots', is: 'a run and gun team', work: 'speed and shooting', cat: 'shoot', side: 'O', rare: 1, from: ['brk', 'three'], ans: ['man', 'reb'], men: 'starters with high Playmaking and Shooting', perks: [['The first open shot goes up, right away.', 'quick shot', 'quick shots'], ['Anybody can stop and shoot on the fast break.', 'shot on the fast break', 'shots on the fast break'], ['By the fourth quarter the other team is worn out.', 'tired miss in the fourth quarter', 'tired misses in the fourth quarter']], away: ['Send two men back', 'You get fewer rebounds on offense', 'orb'] },
  tower: { n: 'No way in', s: 'Rim', a: 'shot blocking at the rim', is: 'a team you can\'t drive on', work: 'help defense and rebounding', cat: 'def', side: 'D', rare: 1, from: ['zone', 'reb'], ans: ['three', 'half'], men: 'big men with high Defense and Inside', perks: [['Shots at the rim get stopped or blocked.', 'stop at the rim', 'stops at the rim'], ['The other team stops driving to the rim.', 'drive turned away', 'drives turned away'], ['A stop at the rim starts a fast break.', 'fast break off a stop', 'fast breaks off a stop']], away: ['Shoot from outside', 'Your own shots at the rim get harder', 'myrim'] }
};
/* WHAT IS STILL OUT THERE. Things a club earns once, by being somebody for a long time. need: what it takes, in seasons (sim.js counts them) */
const HONORS = {
  set: { n: 'A play of your own', say: 'A play named after the club, for late in games.', how: 'End {n} seasons with a Feared identity.', need: ['fear', 2] },
  roots: { n: 'Second nature', say: 'Your identity fades half as much each summer.', how: 'Stay Well known or better, {n} seasons in a row.', need: ['row', 4] },
  many: { n: 'Quick study', say: 'Changing your identity goes a lot faster.', how: 'Reach Well known with {n} different identities.', need: ['kinds', 3] },
  two: { n: 'Two ways to beat you', say: 'Your second identity can become Well known.', how: 'End {n} seasons with a Feared identity.', need: ['fear', 5] },
  walls: { n: 'In the walls', say: 'Your next club starts with part of this identity.', how: 'End {n} seasons with a Feared identity.', need: ['fear', 8] },
  all: { n: 'No weakness', say: 'Your second identity can become Feared.', how: 'Reach Feared with {n} different identities.', need: ['fears', 3] }
};
const LINE_YEAR = 1979, ZONE_YEAR = 2001;
const ERA = { brk: [[1974, 1.24], [1990, 1], [2005, 1.05]], half: [[1974, 1]], pnr: [[1974, .75], [1985, .85], [1994, .95], [2005, 1.03]], post: [[1974, 1.15], [1995, 1.1], [2005, .95], [2015, .85]], three: [[1974, .45], [LINE_YEAR, .6], [1987, .75], [1995, .9], [2005, 1], [2014, 1.04]], man: [[1974, 1.08], [ZONE_YEAR, 1]], zone: [[1974, .4], [ZONE_YEAR, .97]], press: [[1974, 1.18], [1990, 1]], reb: [[1974, 1.1], [2005, .95]], clu: [[1974, 1]], deep: [[1974, 1]] };
const era = (s, y) => { let v = 1; for (const [a, b] of ERA[s]) if (y >= a) v = b; return v; };
const FAM = { shoot: ['Shooting', '#c8500f'], ball: ['Handling', '#1d7f4a'], post: ['Inside', '#8a5d08'], def: ['Defense', '#2460ab'], tran: ['Speed', '#0d7c80'], cond: ['Legs', '#a5331f'], film: ['Talk it over', '#5b3f92'], spec: ['Late game', '#a62a72'] };
const WHO = { all: 'Everybody', five: 'The starters', kids: 'The kids', guards: 'Guards', wings: 'Wings', bigs: 'Big men', bench: 'The bench' };

/* THE DRILLS. id: [name, family, { a way to play: how much }, the skill the men work, who, legs 0 to 3, how you get it, what it looks like, one line, its picture, extras]
   How you get it: start, combo, head:NAME:0 or 1 (when he arrives, or after a season), asst, trainer:LEVEL, scouts:LEVEL, gym:LEVEL, vet, mile:WHAT, era:YEAR, step:WAY:STEP (once you are known for it)
   Extras: wind (starters tire that much less this stretch), rest (energy back for everybody), lift (every drill after it counts more), eye (reads the big night), kids (they learn faster), fans, safe (fewer men hurt), ball (a last shot you can call) */
const L = {
  /* shooting */
  spot: ['Spot shooting', 'shoot', { three: .6, half: .5 }, 'S', 'all', 1, 'start', 'line', 'Same five spots. Every day.', 'H o4,14 o24,14 o9,22 o19,22 b14,24'],
  form: ['Form shooting', 'shoot', { three: .4 }, 'S', 'kids', 0, 'gym:1', 'line', 'One hand. Close in. Do it right.', 'H o14,16 p14,14>14,8 b17,13', { kids: 1 }],
  curl: ['Curl and catch', 'shoot', { three: .7, half: .6 }, 'S', 'wings', 2, 'combo', 'line', 'Off the screen, already shooting.', 'H s18,14 a23,24>22,12 a22,12>14,13 b8,20'],
  elbow: ['Elbow jumpers', 'shoot', { three: .6, half: .35, clu: .35 }, 'S', 'five', 1, 'vet', 'line', 'The spot every old scorer owns.', 'H r7,4,14,12 o7,16 o21,16 b7,21'],
  bank: ['Bank shots', 'shoot', { post: .7, half: .4 }, 'S', 'bigs', 1, 'vet', 'post', 'The backboard never blocked a shot.', 'H o22,15 p22,13>17,3 b20,20'],
  walkb: ['Three pointers', 'shoot', { three: 1 }, 'S', 'all', 1, 'era:1979', 'line', 'There is a three point line now. Use it.', 'H u o5,22 o14,26 o23,22 b14,20'],
  corner: ['Corner threes', 'shoot', { three: 1.15 }, 'S', 'wings', 1, 'era:1997', 'line', 'The short one. The good one.', 'H u o2,7 o26,7 b14,17'],
  deep: ['Deep range', 'shoot', { three: 1.25 }, 'S', 'guards', 1, 'era:2014', 'line', 'Two steps back. Still good.', 'H u o14,27 p14,24>14,8 b18,26'],
  star: ['Star shooting', 'shoot', { three: .9, half: .5 }, 'S', 'all', 2, 'head:Bea Tully:0', 'line', 'Shoot, run, shoot, run.', 'H a14,26>4,12 a4,12>24,12 a24,12>8,25 b14,18'],
  machine: ['Shooting machine', 'shoot', { three: 1 }, 'S', 'all', 1, 'gym:2', 'line', 'It never gets tired. You will.', 'H k4,17,9,9 b18,14 b22,19 p13,20>18,14'],
  /* handling */
  cone: ['Cone dribbling', 'ball', { pnr: .6, brk: .4 }, 'P', 'guards', 1, 'start', 'handle', 'Low, quick and head up.', 'c6,22 c14,16 c22,10 z3,26>26,5 b4,20'],
  five0: ['Five on none', 'ball', { half: 1 }, 'P', 'five', 1, 'start', 'scrim', 'Run it with nobody there. Then again.', 'H o6,10 o22,10 o4,20 o24,20 o14,24 p14,21>7,12'],
  twob: ['Two ball dribbling', 'ball', { pnr: .8 }, 'P', 'guards', 1, 'combo', 'handle', 'One in each hand. No looking.', 'o14,10 b7,20 b21,20 a7,13>7,17 a21,13>21,17'],
  snake: ['Snake dribble', 'ball', { pnr: 1.05 }, 'P', 'guards', 1, 'asst', 'handle', 'Around him, then back in front.', 'H s18,15 a22,24>19,18 a19,18>12,13 a12,13>17,8 b24,21'],
  pocket: ['Pocket pass', 'ball', { pnr: 1.15 }, 'P', 'five', 1, 'head:Carmen Ibarra:0', 'pass', 'Through the gap, on the bounce.', 'H o20,22 x15,18 x21,15 p18,20>10,11 o8,9 b13,14'],
  splits: ['Split cuts', 'ball', { half: 1.1, post: .3 }, 'P', 'all', 2, 'head:Bea Tully:1', 'scrim', 'Throw it in. Both of you cut.', 'H o8,10 a10,24>20,8 a20,24>9,14 b8,14'],
  nodr: ['No dribble scrimmage', 'ball', { half: .9, clu: .25 }, 'P', 'all', 1, 'combo', 'scrim', 'Pass it or lose it.', 'o6,8 o22,8 o14,22 p8,9>20,9 p21,11>15,20 p13,20>7,11 b14,9'],
  eyes: ['Eyes up passing', 'ball', { half: .5, brk: .6 }, 'P', 'all', 1, 'vet', 'pass', 'He sees it before it\'s there.', 'e14,8 o4,22 o24,22 p6,22>22,22 b14,22'],
  skip: ['Skip passes', 'ball', { three: .8, half: .4 }, 'P', 'wings', 1, 'head:Carmen Ibarra:1', 'pass', 'All the way across. On a rope.', 'H o3,12 o25,12 x10,13 x18,13 p5,10>23,10 b14,9'],
  iso: ['One on one', 'ball', { clu: .7, post: .5 }, 'S', 'five', 2, 'head:Walt Okoro:0', 'scrim', 'First to five baskets. Loser starts with the ball.', 'H o14,21 x14,13 z14,18>20,7 b18,21'],
  /* inside */
  box: ['Box out circle', 'post', { reb: 1 }, 'I', 'all', 1, 'start', 'boards', 'Find a body. Then the ball.', 'r5,5,18,18 x9,9 x19,9 o5,5 o23,5 b14,14'],
  feed: ['Feed the post', 'post', { post: 1, half: .2 }, 'I', 'bigs', 1, 'combo', 'post', 'High hand. Good target. Now.', 'H o9,10 o24,17 p22,16>12,11 b18,14'],
  both: ['Both hands at the rim', 'post', { post: .75, reb: .4 }, 'I', 'bigs', 1, 'asst', 'post', 'Left side, right side, no bounce.', 'H a6,18>12,7 a22,18>16,7 b6,22 b22,22'],
  drop: ['Drop step', 'post', { post: 1.15 }, 'I', 'bigs', 1, 'vet', 'post', 'Feel him. Seal him. Go.', 'H o9,14 x12,11 a8,18>14,8 b5,14'],
  hook: ['Hook shots', 'post', { post: 1.15 }, 'I', 'bigs', 1, 'head:Dale Huckaby:0', 'post', 'Nobody blocks a good one.', 'H o7,16 p7,12>11,5 p11,5>14,6 b7,21'],
  hilo: ['High low', 'post', { post: .9, half: .45 }, 'I', 'bigs', 1, 'combo', 'post', 'One big at the elbow, one at the rim.', 'H o14,20 o9,9 p13,18>10,11 b14,15'],
  war: ['War on the glass', 'post', { reb: 1.35, deep: .2 }, 'I', 'all', 3, 'head:Otis Crane:1', 'boards', 'No fouls called. None.', 'H x6,14 x14,16 x22,14 a14,24>14,9 b20,6'],
  tip: ['Tip drill', 'post', { reb: 1, post: .2 }, 'I', 'bigs', 2, 'combo', 'boards', 'Keep it alive. Keep it up.', 'H a7,20>10,8 a21,20>18,8 b9,6 b19,6'],
  bump: ['Bump and finish', 'post', { post: .85, clu: .3 }, 'I', 'five', 2, 'head:Dale Huckaby:1', 'layup', 'Take the hit. Make the shot.', 'H o12,16 x17,12 a10,20>14,8 b8,15'],
  /* defense */
  shell: ['Shell drill', 'def', { man: .85, zone: .35 }, 'D', 'all', 1, 'start', 'slide', 'Ball moves, everybody moves.', 'H o4,14 o24,14 o9,24 o19,24 x7,11 x21,11 x10,18 x18,18'],
  slide: ['Lane slides', 'def', { man: .85, press: .2 }, 'D', 'guards', 2, 'combo', 'slide', 'Stay down. Stay wide.', 'x5,8 x23,8 x5,20 a8,8>20,8 a20,20>8,20'],
  close: ['Close outs', 'def', { man: .8, zone: .4 }, 'D', 'wings', 1, 'combo', 'slide', 'Run at him. Then stop.', 'H x14,10 o4,22 a12,12>7,19 b4,17'],
  deny: ['Deny the wing', 'def', { man: 1.15, press: .3 }, 'D', 'all', 2, 'head:Lou Prentiss:0', 'slide', 'He doesn\'t get to catch it.', 'H o24,18 x19,16 o12,25 p14,23>18,18 b11,20'],
  help: ['Help and recover', 'def', { man: .9, zone: .5 }, 'D', 'all', 1, 'head:Ruth Amsel:0', 'slide', 'Step in. Get back.', 'H o6,20 x10,16 x18,12 a16,13>12,16 a13,18>20,14'],
  two3: ['Two three slides', 'def', { zone: 1.25 }, 'D', 'all', 1, 'head:Otis Crane:0', 'slide', 'Two up, three back, one mind.', 'H x9,19 x19,19 x4,11 x14,12 x24,11'],
  match: ['Matchup zone', 'def', { zone: 1.15, man: .3 }, 'D', 'all', 1, 'era:2001', 'slide', 'The rules allow it now. Confuse them.', 'H r5,8,18,14 x9,12 x19,12 x14,19 o4,24 o24,24'],
  trap: ['Corner traps', 'def', { press: 1.2 }, 'D', 'guards', 2, 'head:Nell Vance:1', 'slide', 'Two men, one sideline, no way out.', 'l3,2,3,26 l3,26,26,26 o7,21 x13,21 x8,15 b7,25'],
  front: ['Front the post', 'def', { man: .3, zone: .75, reb: .3 }, 'D', 'bigs', 1, 'asst', 'slide', 'Get around him before the pass.', 'H o9,11 x12,15 o23,23 p21,21>15,17 b19,24'],
  reads: ['Read the passer', 'def', { press: .7, man: .6 }, 'D', 'guards', 1, 'vet', 'slide', 'Watch his eyes. Take the ball.', 'e7,8 o6,20 o24,20 x15,17 p8,20>13,18 b18,22'],
  charge: ['Take the charge', 'def', { man: .7, clu: .4 }, 'D', 'all', 1, 'head:Lou Prentiss:1', 'slide', 'Be there first. Fall down.', 'H o14,23 x14,13 a14,20>14,16 l8,9,20,9'],
  /* running */
  lanes: ['Layup lines', 'tran', { brk: .9 }, 'P', 'all', 1, 'start', 'layup', 'Never miss one of these.', 'H a4,25>11,8 a24,25>17,8 b8,24'],
  weave: ['Three man weave', 'tran', { brk: 1.05, half: .2 }, 'P', 'all', 2, 'combo', 'layup', 'Pass and go behind. The whole floor.', 'z5,26>21,3 z23,26>7,3 o5,25 o14,25 o23,25 b14,14'],
  outl: ['Outlet and go', 'tran', { brk: .8, reb: .5 }, 'P', 'bigs', 2, 'combo', 'boards', 'Get it, turn, throw it, run.', 'H o11,9 p13,10>23,14 o25,14 a25,17>25,26 b17,11'],
  eleven: ['Eleven man break', 'tran', { brk: 1.25, press: .25, deep: .3 }, 'P', 'all', 3, 'head:Nell Vance:0', 'layup', 'Three on two and it never ends.', 'H o6,22 o14,24 o22,22 x10,12 x18,12 a14,21>14,14'],
  early: ['Early offense', 'tran', { brk: .8, three: .5 }, 'S', 'wings', 2, 'asst', 'layup', 'Shoot before they turn around.', 'H a3,25>4,12 a25,25>24,12 k11,17,7,7 b14,13'],
  back: ['Sprint back', 'tran', { brk: .7, man: .4 }, 'P', 'all', 2, 'combo', 'run', 'First three steps. All of you.', 'H x6,8 x14,8 x22,8 a6,11>6,24 a14,11>14,24 a22,11>22,24'],
  fullc: ['Full court press', 'tran', { press: 1.2 }, 'D', 'all', 3, 'combo', 'run', 'Guard them the whole way. All of it.', 'r2,2,24,24 l2,14,26,14 x8,8 x20,8 x14,14 x8,21 x20,21'],
  race: ['Race and space', 'tran', { brk: .85, three: .8 }, 'S', 'all', 2, 'era:2005', 'layup', 'Run to the corners, not the rim.', 'H u a10,26>2,9 a18,26>26,9 b14,22'],
  /* running: speed first, stamina second (the owner: "running should be speed or playmaking") */
  sprint: ['Line sprints', 'tran', { brk: .8, press: .2, deep: .4 }, 'P', 'all', 2, 'start', 'run', 'Baseline and back. Again.', 'l3,4,25,4 l3,11,25,11 l3,18,25,18 l3,25,25,25 a9,24>9,6 a19,6>19,24', { wind: 6 }],
  hills: ['Hill runs', 'tran', { brk: 1, deep: .6 }, 'P', 'all', 3, 'trainer:2', 'run', 'There is a hill behind the gym. Up it.', 'l2,26,26,8 l2,26,26,26 a6,20>21,9 o7,17', { wind: 10 }],
  /* legs */
  lift: ['Weight room', 'cond', { reb: .6, post: .3, deep: .3 }, 'I', 'all', 2, 'gym:1', 'talk', 'Push the building down.', 'w14,14'],
  rope: ['Jump rope', 'tran', { brk: .5, man: .2, deep: .4 }, 'P', 'guards', 1, 'combo', 'handle', 'Light feet win in March.', 'o14,8 l14,11,14,20 a7,12>7,22 a21,22>21,12 l7,24,21,24', { wind: 3 }],
  pool: ['Pool day', 'cond', { deep: .5 }, null, 'all', 0, 'trainer:1', 'talk', 'Heavy legs float.', '~4,10 ~4,16 ~4,22 o14,7', { rest: 12 }],
  stret: ['Stretching', 'cond', { deep: .35 }, null, 'all', 0, 'combo', 'talk', 'Boring. That\'s why it works.', 'o8,10 l8,13,20,20 l20,20,25,20 l8,18,20,20', { rest: 6, safe: .4 }],
  bands: ['Core and bands', 'cond', { man: .4, reb: .3, deep: .5 }, 'D', 'all', 0, 'gym:2', 'slide', 'Small rubber. Big pain.', 'o14,8 l5,16,23,16 l5,18,23,18 a11,17>5,17 a17,17>23,17', { rest: 3 }],
  /* talk it over. The key is still film, and has nothing to do with Game film (film.js) */
  tape: ['Scout the opponent', 'film', { clu: .25 }, null, 'all', 0, 'scouts:1', 'talk', 'Know them before they get off the bus.', 't3,5,22,16 x9,11 x18,11 a9,14>17,17 l10,24,18,24', { eye: 1 }],
  scoutt: ['Scout team', 'film', { man: .5, zone: .5, deep: .45 }, 'D', 'bench', 1, 'scouts:2', 'scrim', 'The bench runs their stuff at you.', 'o5,8 o14,6 o23,8 x5,20 x14,22 x23,20 a14,10>14,17', { eye: 1 }],
  selff: ['Go over our mistakes', 'film', {}, null, 'all', 0, 'combo', 'talk', 'Nobody likes this part.', 't3,5,22,16 e14,13 l10,24,18,24', { lift: .22 }],
  chalk: ['Chalk talk', 'film', { half: .8, clu: .3 }, null, 'five', 0, 'head:Ruth Amsel:1', 'talk', 'Draw it. Say it back to me.', 'k3,4,22,18 o8,9 x18,9 a9,12>17,17'],
  study: ['Learn from the greats', 'film', { clu: .3 }, null, 'kids', 0, 'asst', 'talk', 'Look at his feet. Look again.', 't3,5,22,16 h14,13 l10,24,18,24', { kids: 2 }],
  mind: ['See it first', 'film', { clu: .95 }, null, 'five', 0, 'head:Walt Okoro:1', 'talk', 'Eyes shut. Ball in. Do it again.', 'e14,10 b14,20 l5,16,9,16 l19,16,23,16'],
  quiet: ['The veterans talk', 'film', { clu: .7 }, null, 'all', 0, 'vet', 'talk', 'Phones off. Listen to them.', 'o14,8 o5,19 o11,22 o17,22 o23,19 h20,7', { rest: 2 }],
  dinner: ['Team dinner', 'film', { clu: .4, deep: .5 }, null, 'all', 0, 'mile:made', 'talk', 'Everybody eats together.', 'r5,10,18,8 o5,6 o14,6 o23,6 o5,23 o14,23 o23,23', { rest: 6 }],
  open: ['Open practice', 'film', { brk: .3 }, 'P', 'all', 1, 'mile:fans', 'layup', 'Let the town in. Show off a little.', 'H h5,21 h14,24 h23,21 b14,14', { fans: 500 }],
  /* the ones a team shows itself, once it is known for something */
  gosig: ['Head up and go', 'tran', { brk: 1.45 }, 'P', 'all', 2, 'step:brk:2', 'layup', 'The pass beats every pair of legs.', 'H o8,9 p10,10>22,24 a22,25>17,9 a5,24>11,9'],
  sevenp: ['Seven passes', 'ball', { half: 1.45 }, 'P', 'all', 1, 'step:half:2', 'pass', 'Nobody shoots before the seventh.', 'H o5,9 o23,9 o5,20 o23,20 p7,9>21,9 p23,11>23,18 p21,20>7,20 p5,18>5,11'],
  eyesx: ['No look pocket', 'ball', { pnr: 1.45 }, 'P', 'five', 1, 'step:pnr:2', 'pass', 'Look at the corner. Throw it to the roll.', 'H e22,22 o6,20 x11,15 p8,18>13,10 a17,20>14,9'],
  deepseal: ['Seal under the rim', 'post', { post: 1.45 }, 'I', 'bigs', 2, 'step:post:2', 'post', 'Get him there before the ball does.', 'H o14,11 x10,13 a6,22>12,13 o24,19 p22,18>16,12'],
  hundred: ['A hundred makes', 'shoot', { three: 1.45 }, 'S', 'all', 1, 'step:three:2', 'line', 'Makes, not shots. Then you go home.', 'H o3,14 o8,22 o20,22 o25,14 b11,14 b14,17 b17,14'],
  nohelp: ['No help coming', 'def', { man: 1.45 }, 'D', 'all', 2, 'step:man:2', 'slide', 'You and him. The whole side of the floor.', 'H l14,2,14,26 o21,22 x20,15 a21,19>25,8 a19,13>23,8'],
  nosee: ['Eyes shut', 'def', { zone: 1.45 }, 'D', 'all', 1, 'step:zone:2', 'slide', 'Talk so loud you don\'t have to look.', 'H e14,20 x7,9 x21,9 x14,13 a9,9>19,9'],
  cage: ['The cage', 'def', { press: 1.45 }, 'D', 'guards', 2, 'step:press:2', 'slide', 'A small box. One of you gets out with the ball.', 'r5,7,18,14 o14,14 x10,11 x18,17 a10,18>16,18 b14,20'],
  lidon: ['Lid on the rim', 'post', { reb: 1.45 }, 'I', 'all', 2, 'step:reb:2', 'boards', 'Nothing goes in. Everything is a rebound.', 'l9,4,19,4 x8,11 x20,11 x14,14 a8,20>12,8 a20,20>16,8 b14,8'],
  dark: ['Lights off', 'spec', { clu: 1.45 }, 'S', 'five', 1, 'step:clu:2', 'free', 'You know where it is. Shoot it anyway.', 'H e14,13 b14,19 o14,25'],
  twofive: ['Fresh five', 'cond', { deep: 1.45 }, 'P', 'all', 2, 'step:deep:2', 'scrim', 'Every two minutes, five new men.', 'o5,8 o10,8 o15,8 o20,8 x7,21 x12,21 x17,21 x22,21 a24,10>24,19 a3,19>3,10'],
  /* late game */
  ft: ['Free throws', 'spec', { clu: .8 }, 'S', 'all', 0, 'combo', 'free', 'Nobody guards you. No excuses.', 'H r8,4,12,13 o14,20 b17,18'],
  tiredft: ['Tired free throws', 'spec', { clu: 1.15 }, 'S', 'all', 1, 'combo', 'free', 'Run first. Then make two.', 'H r8,4,12,13 o14,20 a4,25>4,8 a24,8>24,25'],
  last: ['Last shot', 'spec', { clu: 1.2 }, 'S', 'five', 1, 'mile:round', 'scrim', 'Five seconds. Everybody knows who.', '@14,14 a4,24>10,18 b22,22', { ball: 1 }],
  pbrk: ['Press break', 'spec', { pnr: .4, brk: .4, half: .3 }, 'P', 'guards', 1, 'combo', 'pass', 'Look middle. Then sideline.', 'x7,9 x21,9 o5,23 o14,14 o23,5 p7,22>12,16 p16,13>21,7'],
  inb: ['Sideline plays', 'spec', { half: .5, clu: .7 }, 'P', 'five', 1, 'asst', 'scrim', 'Four ways to get one open man.', 'l3,3,3,26 o3,14 s12,14 a20,20>10,9 p5,13>9,10'],
  upthree: ['Up three', 'spec', { clu: .8, man: .5 }, 'D', 'five', 1, 'mile:title', 'slide', 'Foul him or trust it. Decide now.', 'H u 34,24 x20,22 o13,24'],
  lob: ['Lob at the rim', 'spec', { pnr: .7, clu: .5 }, 'I', 'bigs', 1, 'vet', 'layup', 'Throw it up where only he lives.', 'H o5,23 p6,20>10,4 p10,4>13,4 a22,18>17,6 b9,5', { ball: 1 }],
  twoone: ['Two for one', 'spec', { clu: .9, brk: .3 }, 'P', 'guards', 1, 'mile:rival', 'scrim', 'Shoot early, and you get the last one too.', '@8,11 @20,11 a4,24>24,24'],
  hammer: ['Hammer cut', 'spec', { three: .7, clu: .6 }, 'S', 'wings', 1, 'era:2010', 'scrim', 'Drive one way. Shoot the other.', 'H u a20,24>24,10 s8,17 a10,22>2,8 p22,8>5,6', { ball: 1 }]
};
const D = {}; for (const id in L) { const [n, fam, sys, sk, who, legs, src, mode, say, art, x] = L[id]; D[id] = { id, n, fam, sys, sk, who, legs, src, mode, say, art, x: x || {} }; }
/* A DRILL BELONGS TO THE CATEGORY IT BUILDS THE MOST, and maybe a second. One that builds nothing goes by where it was filed. builds: all of it, by category */
const FILED = { shoot: 'shoot', ball: 'plays', post: 'inside', def: 'def', tran: 'run', cond: 'legs', film: 'clutch', spec: 'clutch' }, byCat = sys => { const o = {}; for (const s in sys) { const c = SYS[s].cat; o[c] = (o[c] || 0) + sys[s]; } return o; };
for (const d of Object.values(D)) { d.builds = byCat(d.sys); const l = Object.keys(d.builds).sort((a, b) => d.builds[b] - d.builds[a]); d.cat = l[0] || FILED[d.fam]; d.minor = l[1] && d.builds[l[1]] >= .2 ? l[1] : null; }
const START = Object.keys(D).filter(i => D[i].src === 'start');

/* WHO BRINGS WHAT. A head coach is good at two ways to play, and so are his men. An assistant has one drill of his own */
const HEADS = { 'Lou Prentiss': ['man', 'half'], 'Bea Tully': ['half', 'three'], 'Walt Okoro': ['post', 'clu'], 'Nell Vance': ['brk', 'press'], 'Otis Crane': ['zone', 'reb'], 'Carmen Ibarra': ['pnr', 'three'], 'Dale Huckaby': ['post', 'deep'], 'Ruth Amsel': ['pnr', 'man'] };
const ASST = { 'Ada Finch': 'snake', 'Moe Castell': 'both', 'Ines Roy': 'front', 'Gil Marsh': 'early', 'Dee Ocampo': 'inb', 'Sam Yarrow': 'study', 'Ola Brandt': 'snake', 'Rex Tilley': 'both', 'Fay Moreno': 'early', 'Hugh Lowry': 'front', 'Tess Albright': 'study', 'Ike Dunbar': 'inb' };
/* what an old hand can teach. He has to be in his seventh season or more, and good enough at it */
const VET = { elbow: { sk: 'S', at: 82, who: 'guards' }, bank: { sk: 'S', at: 72, who: 'bigs' }, eyes: { sk: 'P', at: 84 }, drop: { sk: 'I', at: 84, who: 'bigs' }, reads: { sk: 'D', at: 82, who: 'guards' }, lob: { sk: 'P', at: 80, who: 'guards' }, quiet: { y: 11 } }, VET_Y = 7;
const MILE = { made: 'Make the playoffs', round: 'Win a playoff round', title: 'Win a title', rival: 'On a big night, beat a club that beat you on one', fans: 'Get 12,000 fans' }, MILE_FANS = 12000;

/* THE COMBOS. Nobody is ever told one is there: they are found by trying. id: [name, drills, what it builds, { ord: the order matters, need: what else it takes, gives: a drill, know: a way to play your men can take further, for good, opens: a rare team }]
   The first list is the same in every run, so what you learn is yours to keep. From the second only some are true in any one run */
const C1 = {
  wind2: ['Second wind', ['sprint', 'lanes'], { brk: .5 }, { gives: 'weave' }],
  norest: ['Nobody rests', ['shell', 'sprint'], { man: .4, deep: .3 }, { gives: 'slide' }],
  clean: ['Clean glass', ['shell', 'box'], { reb: .4, man: .3 }, { gives: 'outl' }],
  pullup: ['Pull up', ['cone', 'spot'], { pnr: .5 }, { gives: 'twob' }],
  onmove: ['On the move', ['five0', 'spot'], { half: .5 }, { gives: 'curl' }],
  basics: ['The basics', ['five0', 'shell', 'box'], { clu: .6, half: .3 }, { gives: 'ft' }],
  boardrun: ['Board and run', ['outl', 'lanes'], { brk: .4, reb: .4 }, { gives: 'tip' }],
  downs: ['Down screen', ['curl', 'five0'], { half: .6 }, { gives: 'feed' }],
  allnight: ['Run all night', ['weave', 'sprint', 'lanes'], { brk: .8, press: .3 }, { gives: 'fullc' }],
  proof: ['Press proof', ['twob', 'fullc'], { press: .3, pnr: .5 }, { gives: 'pbrk' }],
  dead: ['Dead legs', ['sprint', 'ft'], { clu: .7 }, { ord: 1, gives: 'tiredft' }],
  hands: ['Quiet hands', ['curl', 'twob'], { half: .4, pnr: .3 }, { gives: 'nodr' }],
  highh: ['High hands', ['feed', 'box'], { post: .6 }, { gives: 'hilo' }],
  feet: ['Feet first', ['slide', 'shell'], { man: .6 }, { gives: 'close' }],
  bothw: ['Both ways', ['weave', 'slide'], { man: .4, brk: .4 }, { gives: 'back' }],
  light: ['Light feet', ['twob', 'slide'], { pnr: .3, man: .3 }, { gives: 'rope' }],
  cool: ['Cool down', ['rope', 'ft'], { clu: .5 }, { ord: 1, gives: 'stret' }],
  mirror: ['Look in the mirror', ['nodr', 'ft'], { half: .4, clu: .4 }, { gives: 'selff' }],
  forty: ['Every minute', ['fullc', 'hills', 'rope'], { press: .6, deep: .7 }, { know: 'deep' }],
  havoc: ['Havoc', ['fullc', 'trap', 'weave'], { press: .8, brk: .5 }, { know: 'press' }],
  neverw: ['Never walk', ['eleven', 'outl'], { brk: .9 }, { know: 'brk' }],
  dive: ['Show and dive', ['pocket', 'lob'], { pnr: .9 }, { know: 'pnr' }],
  charm: ['Snake charmer', ['snake', 'twob', 'cone'], { pnr: 1 }, { know: 'pnr' }],
  inout: ['Inside out', ['feed', 'spot'], { post: .4, three: .5 }, { ord: 1, know: 'three' }],
  towers: ['Two towers', ['hilo', 'drop', 'box'], { post: 1, reb: .4 }, { need: 'towers', know: 'post' }],
  clinic: ['Post clinic', ['hook', 'drop', 'both'], { post: 1.1 }, { know: 'post' }],
  second: ['Second chances', ['tip', 'war', 'lift'], { reb: 1.1 }, { know: 'reb' }],
  asone: ['Five as one', ['shell', 'help', 'close'], { man: 1.1 }, { know: 'man' }],
  nocatch: ['No easy catch', ['deny', 'reads'], { man: .5, press: .5 }, { know: 'man' }],
  home: ['Stay home', ['two3', 'close', 'front'], { zone: 1.1 }, { know: 'zone' }],
  shift: ['Shape shift', ['two3', 'match'], { zone: .9 }, { know: 'zone' }],
  read: ['Read and react', ['splits', 'nodr', 'eyes'], { half: 1.1 }, { know: 'half' }],
  endless: ['Endless motion', ['star', 'curl', 'splits'], { half: .7, three: .6 }, { need: 'coach:half', know: 'half' }],
  splash: ['Splash', ['machine', 'corner', 'deep'], { three: 1.3 }, { know: 'three' }],
  kick: ['Drive and kick', ['early', 'skip', 'corner'], { three: .9, brk: .3 }, { know: 'three' }],
  ice: ['Ice water', ['tiredft', 'last', 'mind'], { clu: 1.2 }, { know: 'clu' }],
  closing: ['Closing time', ['upthree', 'twoone', 'quiet'], { clu: 1.2 }, { know: 'clu' }],
  homew: ['Homework', ['tape', 'scoutt', 'shell'], { man: .5, zone: .5 }, { ord: 1, know: 'man' }],
  restw: ['Rest is work', ['pool', 'stret'], { deep: .5 }, { x: { rest: 8 } }],
  oldsch: ['Old school', ['elbow', 'bank'], { half: .5, post: .5 }, { need: 'old', know: 'half' }],
  kidsh: ['Kids hour', ['form', 'study'], { clu: .2 }, { need: 'kids', x: { kids: 3 } }],
  company: ['Good company', ['dinner', 'open'], { clu: .4 }, { x: { fans: 700, rest: 3 } }],
  every: ['Every cut', ['chalk', 'five0', 'splits'], { half: 1.1 }, { ord: 1, know: 'half' }],
  iron: ['Iron men', ['lift', 'hills', 'pool'], { deep: .8, reb: .3 }, { x: { wind: 6 }, know: 'deep' }],
  green: ['Green light', ['early', 'lanes', 'spot'], { brk: .6, three: .6 }, { opens: 'gun' }],
  gate: ['Lock the gate', ['front', 'bands', 'box'], { zone: .6, reb: .6 }, { opens: 'tower' }],
  waves: ['Wave after wave', ['scoutt', 'sprint'], { deep: .8 }, { know: 'deep' }],
  /* the ones a fan would try by himself: two drills that go together in anybody's head */
  handles: ['Handles', ['cone', 'twob'], { pnr: .5 }], full: ['Coast to coast', ['lanes', 'weave'], { brk: .5 }], clean2: ['Own the paint', ['box', 'tip'], { reb: .5 }], string: ['On a string', ['shell', 'help'], { man: .5 }], shooters: ['Gym rats', ['spot', 'curl'], { three: .5 }], line2: ['Money at the line', ['ft', 'tiredft'], { clu: .6 }],
  far: ['Far and farther', ['walkb', 'corner'], { three: .6 }], moves: ['Bag of moves', ['drop', 'hook'], { post: .6 }], storm: ['The storm', ['fullc', 'trap'], { press: .6 }], shutd: ['Shut the door', ['slide', 'deny'], { man: .6 }], feet2: ['Stay in front', ['slide', 'close'], { man: .5 }], legs2: ['Leg day', ['hills', 'lift'], { deep: .7 }],
  legs3: ['Springs', ['rope', 'sprint'], { deep: .5 }], vision: ['Second sight', ['eyes', 'skip'], { half: .5, three: .2 }], twom: ['Two of us', ['snake', 'pocket'], { pnr: .6 }], sky: ['Up top', ['lob', 'both'], { pnr: .4, post: .3 }], calls: ['Draw it up', ['chalk', 'inb'], { half: .4, clu: .4 }], nerve: ['Nerve', ['mind', 'last'], { clu: .6 }], family: ['Family night', ['dinner', 'quiet'], { clu: .5 }],
  fast2: ['Before they blink', ['early', 'race'], { brk: .4, three: .4 }], tough: ['Tough buckets', ['both', 'bump'], { post: .6 }], swing: ['Swing it', ['feed', 'splits'], { half: .3, post: .4 }], trans: ['There and back', ['back', 'weave'], { man: .3, brk: .4 }], film2: ['No surprises', ['tape', 'selff'], { clu: .4 }], shape2: ['Pack the paint', ['two3', 'box'], { zone: .6 }], lift2: ['Strong at the rim', ['lift', 'war'], { reb: .6 }],
  easy: ['Make the easy ones', ['lanes', 'ft'], { brk: .3, clu: .3 }], pushit: ['Push the ball', ['cone', 'sprint'], { brk: .3, pnr: .3 }], show: ['Run the show', ['cone', 'five0'], { half: .4, pnr: .2 }], leash: ['On a leash', ['twob', 'five0'], { half: .3, pnr: .3 }], rims: ['Rim to rim', ['lanes', 'box'], { brk: .3, reb: .3 }], gone: ['Gone', ['weave', 'outl'], { brk: .5 }],
  lungs: ['Feet and lungs', ['slide', 'sprint'], { man: .3, deep: .3 }], rhythm: ['Rhythm', ['spot', 'ft'], { three: .3, clu: .3 }], through: ['Play through him', ['feed', 'five0'], { post: .4, half: .2 }], spread: ['Spread the floor', ['walkb', 'five0'], { three: .3, half: .3 }], inch: ['One step back', ['walkb', 'spot'], { three: .5 }], handsup: ['Hands up', ['shell', 'close'], { man: .5 }]
};
const C2 = {
  handle5: ['Big man handles', ['box', 'cone'], { pnr: .4, reb: .3 }],
  threed: ['Three and D', ['spot', 'slide'], { three: .4, man: .4 }],
  rimrun: ['Rim run', ['lanes', 'feed'], { brk: .4, post: .4 }],
  calm: ['Calm hands', ['ft', 'five0'], { half: .4, clu: .4 }],
  turn: ['Turn them over', ['shell', 'weave'], { man: .3, brk: .5 }],
  flex: ['Flex', ['curl', 'hilo'], { half: .6, post: .3 }],
  chaos: ['Chaos', ['tip', 'fullc'], { press: .5, reb: .4 }],
  neverd: ['It never drops', ['nodr', 'outl'], { half: .3, brk: .5 }],
  shaky: ['Shaky legs', ['rope', 'spot'], { three: .6 }, { ord: 1 }],
  honest: ['Honest hour', ['selff', 'ft'], { clu: .7 }],
  once: ['One and done', ['back', 'box'], { reb: .5, man: .4 }],
  ends: ['Both ends', ['close', 'curl'], { man: .4, half: .4 }],
  touch: ['Soft touch', ['twob', 'feed', 'ft'], { post: .5, pnr: .4, clu: .3 }],
  thru: ['Right through it', ['pbrk', 'weave'], { brk: .7 }],
  fourth: ['Fourth quarter', ['tiredft', 'sprint', 'shell'], { clu: .6, man: .6 }],
  bruise: ['Bruisers', ['lift', 'slide'], { man: .5, reb: .4 }],
  warm: ['Warm hands', ['cone', 'lanes', 'spot'], { brk: .4, three: .5 }],
  crash: ['Crash', ['box', 'sprint'], { reb: .6 }],
  flow: ['Flow', ['five0', 'lanes'], { half: .4, brk: .4 }],
  halves: ['Both halves', ['shell', 'spot'], { man: .4, three: .4 }]
}, WILD = 14;
const combos = {}; for (const [T, wild] of [[C1, 0], [C2, 1]]) for (const id in T) { const [n, of, sys, x] = T[id]; combos[id] = { id, n, of, sys, wild, x: {}, ...x }; }
for (const c of Object.values(combos)) if (c.gives) D[c.gives].from = c.id;
/* two that fight. Each counts half on a day with the other */
const CLASH = [['five0', 'eleven', 'One walks it up. One never walks.'], ['two3', 'deny', 'Guard the spot, or guard the man?'], ['match', 'deny', 'Guard the spot, or guard the man?'], ['hills', 'fullc', 'Nobody has the legs for both.'], ['form', 'deep', 'Close and perfect, or far and brave?'], ['iso', 'nodr', 'One is all alone. One is all passing.'], ['iso', 'splits', 'One is all alone. One is all passing.'], ['hook', 'corner', 'Your big man has no idea where to stand.'], ['open', 'last', 'You just showed the town your best play.'], ['feed', 'race', 'Wait for him, or go without him?'], ['war', 'stret', 'You can\'t stretch a bruise.'], ['chalk', 'eleven', 'Too much thinking, too much running.'], ['trap', 'two3', 'Half of them trap. Half of them wait.']];

root.BOOK = { CATS, MEANS, STEPS, HONORS, byCat, SYS, SK: Object.keys(SYS).filter(s => !SYS[s].rare), RARE: Object.keys(SYS).filter(s => SYS[s].rare), ERA, era, LINE_YEAR, ZONE_YEAR, FAM, WHO, D, START, HEADS, ASST, VET, VET_Y, MILE, MILE_FANS, combos, CLASH, WILD };
})(typeof window !== 'undefined' ? window : globalThis);
