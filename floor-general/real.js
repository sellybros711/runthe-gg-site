/* Floor General: the Film Room. Real possessions from famous games.
 *
 * THE SAME DATA AS A PLAY (plays.js has every field), and it runs and grades the
 * same way, with the game it came from on top:
 *   d8       the date it was played, YYYY-MM-DD
 *   gm       the game: 'Game 6, 1997 Finals'
 *   at       the building, the city, and the word on the boards (16 letters)
 *   us, op   your team and theirs (TEAMS)       home   1 when the floor is yours
 *   q        the period, in words
 *   s        the score when you have to decide, [yours, theirs]
 *   fin      how it ended, [yours, theirs]      ot     1 when it went to overtime
 *   clock    the clock then. ck 'said': a source gives it. 'near': a source gives
 *            the moments either side, and the page says "about"
 *   who, no  the man whose shoes these are, and his number
 *   did      the option he really took
 *   x        numbers the copy needs, each one a sourced fact, said as {name}
 *   real     what he did and what happened, after the grade
 *
 * EVERY FACT IS SOURCED, in real-sources.json, a source and what it says for each.
 * check-game.mjs section 14 fails a scenario with a field nobody vouches for.
 *
 * WHERE THE OTHER MEN STOOD IS MOSTLY NOT ON RECORD. They are put somewhere that
 * makes sense and the page says so. A man is named only when a source puts him in
 * the play. The rest are the wing, the corner or the big. `real` keeps to the record.
 *
 * THE GRADE IS OURS AND IT IS ON THE READ. The famous choice is not always the best
 * one, and `real` says so when it is not.
 *   tight: 1   on a best shot: the real man had a defender on him. Allowed late and
 *              only when nobody he could throw it to is any better off (section 14)
 *
 * NONE OF THIS IS IN THE DAILY. engine.js deals from plays.js alone. A scenario is a
 * whole play, so one could be dealt into a day later: that is a change to the deal,
 * so it is a decision for then.
 */
(function(root){
'use strict';
function P(to, tag, t, g, w, x){ return Object.assign({ k: 'pass', to: to, tag: tag, t: t, g: g, w: w }, x || {}); }
function S(t, g, w, x){ return Object.assign({ k: 'shoot', t: t, g: g, w: w }, x || {}); }
function D(t, g, w, x){ return Object.assign({ k: 'drive', t: t, g: g, w: w }, x || {}); }
function H(rl, t, g, w, x){ return Object.assign({ k: 'hold', rl: rl, t: t, g: g, w: w }, x || {}); }

/* the city, the name, the letters in the bar, and two colours. No badge or wordmark. */
var TEAMS = {
  BOS: ['Boston', 'Celtics', '#008348', '#ffffff'], CHI: ['Chicago', 'Bulls', '#ce1141', '#ffffff'], CLE: ['Cleveland', 'Cavaliers', '#860038', '#bc945c'],
  /* blue first and orange second, as they wore from 1987 */
  CLB: ['Cleveland', 'Cavaliers', '#1f4fa3', '#f58426', 'CLE'],
  DET: ['Detroit', 'Pistons', '#1d428a', '#c8102e'], GSW: ['Golden State', 'Warriors', '#1d428a', '#fdb927'], IND: ['Indiana', 'Pacers', '#0c2340', '#ffd520'],
  LAL: ['Los Angeles', 'Lakers', '#31006f', '#fdb927'], MIA: ['Miami', 'Heat', '#000000', '#98002e'], MIL: ['Milwaukee', 'Bucks', '#00471b', '#eee1c6'],
  NYK: ['New York', 'Knicks', '#1d428a', '#f58426'], OKC: ['Oklahoma City', 'Thunder', '#007ac1', '#ef3b24'], PHX: ['Phoenix', 'Suns', '#1d1160', '#e56020'],
  POR: ['Portland', 'Trail Blazers', '#000000', '#e03a3e'], SAS: ['San Antonio', 'Spurs', '#000000', '#c4ced4'], UTA: ['Utah', 'Jazz', '#4e008e', '#79a3dc'],
};
var CR = [22.5, 4.5], CL = [-22.5, 4.5];

var SCENES = [
{ id: 'r62_hundley', d8: '1962-04-18', gm: 'Game 7, 1962 Finals', at: ['Boston Garden', 'Boston', 'BOSTON GARDEN'], us: 'LAL', op: 'BOS', q: '4th quarter', s: [100, 100], fin: [107, 110], ot: 1, clock: 5, ck: 'said', who: 'Hot Rod Hundley', no: 33,
  n: 'Find Selvy', b: 'You\'ve got the ball up top. Next basket wins the title.', think: 5,
  you: [0, 27], m: [[-14, 7], [15, 20], [20.5, 7], [7, 9]], d: [[1.5, 19], [-3.4, 12.6], [13.2, 18.6], 4, [5, 9.6]],
  f: { you: [2, 40], m: { 1: [-8, 36] }, d: { 0: [1, 31], 1: [-5, 24] } }, v: { you: [1, 33], m: { 1: [-16, 20] }, d: { 0: [1, 24], 1: [-4, 17] } },
  o: [P(1, 'Selvy', 'Pass it to Selvy', 'best', 'Nobody was on him, and he was closer than you.'),
    S('Take it yourself', 'fine', 'You had room. But he had more, and he was closer.'),
    P(2, 'West', 'Get it to West', 'poor', 'Everybody in the building knew that one. He was covered.'),
    H('Hold it', 'Wait for West', 'bad', 'West never shook free and the clock ran out.', { e: 'vio' })],
  why: 'Your star was covered, so somebody else was free. The shorter shot for the man with nobody on him beats yours.', did: 0,
  real: 'Hundley faked it to a covered West and gave it to Frank Selvy, alone near the baseline. Selvy missed, and Boston won in overtime. It was still the right pass.' },

{ id: 'r74_kareem', d8: '1974-05-10', gm: 'Game 6, 1974 Finals', at: ['Boston Garden', 'Boston', 'BOSTON GARDEN'], us: 'MIL', op: 'BOS', q: '2nd overtime', s: [100, 101], fin: [102, 101], ot: 1, clock: 4, ck: 'near', who: 'Kareem Abdul-Jabbar', no: 33,
  n: 'The play broke down', b: 'Lose and the season\'s over. They drew this one up for McGlocklin.', think: 5, x: { dist: 17, left: 2 },
  you: [16.2, 9], m: [[-3, 27], [3.6, 11.4], [-20, 9], [-8, 9]], d: [[12.8, 8.4], [-1.4, 24.6], [3, 8.8], 4, [-5.6, 8.6]],
  f: { you: [7, 20], m: { 1: [-10, 24], 2: [9, 27] }, d: { 0: [6, 16.6] } }, v: { you: [12.6, 14.6], m: { 1: [-2, 21] }, d: { 0: [9, 12] } },
  o: [S('Shoot it over him', 'best', 'Good. That was the best look left.', { tight: 1, p: 0.6 }),
    P(1, 'McGlocklin', 'Wait on McGlocklin', 'poor', 'He never got free, and that was a long pass to find out.'),
    P(2, 'Davis', 'Hit Davis on the cut', 'bad', 'His man was between you and him. He got it.', { by: 2 }),
    H('Hold it', 'Start the play over', 'bad', 'There was no time to run it twice.', { e: 'vio' })],
  why: 'The play was for somebody else and they had it covered. You were in close and the clock was dying. Go get it.', did: 0,
  real: 'McGlocklin couldn\'t get free and Davis was covered. So Abdul-Jabbar went baseline and made a skyhook from {dist} feet with {left} seconds left. Milwaukee forced a Game Seven.' },

{ id: 'r84_worthy', d8: '1984-05-31', gm: 'Game 2, 1984 Finals', at: ['Boston Garden', 'Boston', 'BOSTON GARDEN'], us: 'LAL', op: 'BOS', q: '4th quarter', s: [113, 111], fin: [121, 124], ot: 1, clock: 18, ck: 'said', who: 'James Worthy', no: 42,
  n: 'You had the lead and the ball', b: 'You\'re up a game in the series. They need it back.', think: 6,
  you: [14, 31], m: [[-15, 29], [18, 14], CL, [3, 18]], d: [[12, 27.6], [-6, 26.6], [15.6, 12.4], 5, [2.4, 14.6]],
  f: { you: [18, 40], d: { 0: [16, 36], 1: [-10, 24] } },
  o: [H('Hold it', 'Hold it and take the foul', 'best', 'They had to come get you. That\'s two free throws.', { e: 'foul' }),
    P(1, 'Far side', 'Throw it across the floor', 'bad', 'Henderson was reading it the whole way.', { by: 1 }),
    D('Go score', 'poor', 'You didn\'t need a bucket. Your man took it off you.', { to: [6, 20], by: 0, how: 'stripped' }),
    S('Shoot it', 'bad', 'Up {lead} with the clock running, and you gave them the ball.')],
  why: 'With the lead, the clock works for you. Nobody has to do anything clever. Hold it and make them foul.', did: 1,
  real: 'Worthy threw it across the court. Gerald Henderson stole it and tied the game with a layup. Boston won in overtime, and won the series in seven.' },

{ id: 'r87_bird', d8: '1987-05-26', gm: 'Game 5, 1987 East Finals', at: ['Boston Garden', 'Boston', 'BOSTON GARDEN'], us: 'BOS', op: 'DET', home: 1, q: '4th quarter', s: [106, 107], fin: [108, 107], clock: 5, ck: 'said', who: 'Larry Bird', no: 33,
  n: 'You stole it. Now what?', b: 'You just stole the inbounds pass. You\'re falling out of bounds.', think: 4, x: { left: 1 },
  you: [-16, 6], m: [[1, 22], [18, 25], [-9, 31], [15, 13]], d: [[-13, 3.8], [5, 29], [15, 23], [-6.6, 28.6], [10.6, 11.6]],
  f: { you: [-9, 18], m: { 1: [6, 36] }, d: { 0: [-14, 13], 1: [8, 33] } }, v: { you: [-14, 11], m: { 1: [3, 29] }, d: { 0: [-14, 8] } },
  o: [P(1, 'D. Johnson', 'Hit Johnson on the cut', 'best', 'He was running at the rim with nobody in front of him.', { at: [1.4, 7] }),
    S('Shoot it falling away', 'poor', 'Off balance, behind the play, with a man on you.'),
    D('Turn and drive it', 'bad', 'You had no balance and no room. They took it right back.', { to: [-8, 7], by: 0, how: 'stripped' }),
    H('Gather', 'Get your feet first', 'bad', 'There wasn\'t time to get set.', { e: 'vio' })],
  why: 'You were off balance and he was on the run. Down {lead}, any layup wins it. Get it to the man moving toward the rim.', did: 0,
  real: 'Bird stole Isiah Thomas\'s pass, turned and found Dennis Johnson, who laid it in with {left} second left. Boston took the series in seven.' },

{ id: 'r87_magic', d8: '1987-06-09', gm: 'Game 4, 1987 Finals', at: ['Boston Garden', 'Boston', 'BOSTON GARDEN'], us: 'LAL', op: 'BOS', q: '4th quarter', s: [105, 106], fin: [107, 106], clock: 7, ck: 'said', who: 'Magic Johnson', no: 32,
  n: 'A big man on you, out on the floor', b: 'The inbounds is coming to you by the sideline.', inb: 1, feed: 3, think: 5, x: { left: 2, dist: 20 },
  you: [-17, 15.6], m: [[6.6, 21], CR, [-21.5, 28], [9, 10]], d: [[-13.8, 13.6], [5, 18.8], 4, [-18.4, 25.4], [5.4, 7.6]],
  f: { you: [-3, 17], m: { 3: [-26.6, 28], 1: [-8, 18] }, d: { 0: [-1, 14] } }, v: { you: [-11, 19], m: { 1: [0, 14] }, d: { 0: [-6, 16] } },
  o: [D('Take him off the dribble', 'best', 'He couldn\'t stay with you. You got into the lane.', { to: [-2, 12], fin: 'floater', beat: 0, p: 0.75 }),
    S('Shoot it from the sideline', 'poor', 'That\'s the shot he wanted you to take.'),
    P(1, 'Worthy', 'Find Worthy', 'poor', 'They switched onto him in time.'),
    H('Hold it', 'Wait for a better look', 'bad', 'The better look was a dribble away. The clock ran out.', { e: 'vio' })],
  why: 'You had a big man guarding you {dist} feet from the rim. He can\'t slide with a guard. Down {lead}, get in the paint and get a short one.', did: 0,
  real: 'Magic drove past Kevin McHale into the lane and lofted a hook over McHale and Parish. It dropped with {left} seconds left. He called it his junior skyhook. The Lakers won the title in six.' },

{ id: 'r89_jordan', d8: '1989-05-07', gm: 'Game 5, 1989 East first round', at: ['Richfield Coliseum', 'Richfield', 'RICHFIELD'], us: 'CHI', op: 'CLB', q: '4th quarter', s: [99, 100], fin: [101, 100], clock: 3, ck: 'said', who: 'Michael Jordan', no: 23,
  n: 'No time for anything else', b: 'Win or go home. Sellers is throwing it in to you.', inb: 1, feed: 1, think: 4,
  you: [-3, 19.4], m: [[21, 29], CL, CR, [9, 9]], d: [[-1.4, 16.4], [6, 24], 4, 4, [4.2, 8.4]],
  f: { you: [6, 24], m: { 1: [26.6, 29] }, d: { 0: [4, 21], 1: [9, 26] } }, v: { you: [8, 27], d: { 0: [3, 22] } },
  o: [S('Pull up', 'best', 'You got up and got it off. That\'s all there was time for.', { tight: 1, p: 0.6 }),
    D('Get all the way to the rim', 'poor', 'Their big was waiting, and the clock was right behind you.', { to: [0.6, 11], by: 4, how: 'charge' }),
    P(1, 'Sellers', 'Give it back to Sellers', 'poor', 'A long pass and a long shot, with {clock} seconds. He had no time.', { sit: 1 }),
    H('Hold it', 'Shake him first', 'bad', 'You were still dribbling when it ended.', { e: 'vio' })],
  why: 'Down {lead} with {clock} seconds, a jumper from the foul line is plenty. Every extra dribble costs you the shot.', did: 0,
  real: 'Jordan caught it, went left and hung in the air over Craig Ehlo. It dropped at the buzzer. Cleveland had won all six regular season games against Chicago.' },

{ id: 'r93_grant', d8: '1993-06-20', gm: 'Game 6, 1993 Finals', at: ['America West Arena', 'Phoenix', 'PHOENIX'], us: 'CHI', op: 'PHX', q: '4th quarter', s: [96, 98], fin: [99, 98], clock: 5, ck: 'near', who: 'Horace Grant', no: 54,
  n: 'Somebody left Paxson', b: 'You caught it down low. A win is the title.', think: 4, x: { left: 3.9, dist: 25 },
  you: [-8, 6.4], m: [[9, 28.6], [-19, 23], CR, [16, 15]], d: [[-4.6, 5.4], [-9.6, 10.6], [-16.8, 20.4], 4, [12.8, 13.2]],
  f: { you: [-10, 12], m: { 1: [14, 26] }, d: { 1: [3, 23], 0: [-7, 9] } }, v: { m: { 1: [12, 28] }, d: { 1: [-3, 17] } },
  o: [P(1, 'Paxson', 'Throw it out to Paxson', 'best', 'His man had come down to bother you. Nobody was near him.'),
    S('Go up with it', 'poor', 'Two men were on you, and that only ties it.'),
    P(2, 'Wing', 'Find the other wing', 'poor', 'His man had stayed home.'),
    H('Hold it', 'Wait for the foul', 'bad', 'They\'d love that. You hadn\'t made a shot all night.', { e: 'foul' })],
  why: 'Ainge left a shooter to come after you. That\'s a three to win it instead of a tough two to tie it. Throw it.', did: 0,
  real: 'Their coach had said no double teams. Danny Ainge left John Paxson anyway. Grant fired it out, and Paxson made the three from {dist} feet with {left} seconds left. That was three straight titles.' },

{ id: 'r95_miller', d8: '1995-05-07', gm: 'Game 1, 1995 East semifinals', at: ['Madison Square Garden', 'New York', 'NEW YORK'], us: 'IND', op: 'NYK', q: '4th quarter', s: [102, 105], fin: [107, 105], clock: 14, ck: 'near', who: 'Reggie Miller', no: 31,
  n: 'You\'re behind the line', b: 'You just made a three and stole the inbounds. You\'re back out behind the arc.', think: 4, x: { pts: 8, secs: 8.9 },
  you: [8, 29.4], m: [[-11, 30], CL, [21, 13], [-6, 12]], d: [[3, 24], [-9, 27], 4, [18, 11.6], [-3.6, 10]],
  f: { you: [3, 11], d: { 0: [0, 15] } }, v: { you: [9, 19], d: { 0: [2, 16] } },
  o: [S('Let it fly', 'best', 'Three ties it, and nobody was up on you.'),
    D('Take the quick two', 'fine', 'Not crazy. But you\'d still be chasing, and you had the tie in your hands.', { to: [2.6, 7.6], beat: 0 }),
    P(1, 'Jackson', 'Give it to Jackson', 'poor', 'He had a man on him. You didn\'t.'),
    H('Set it up', 'Slow down and run something', 'poor', 'You let them breathe. They were falling apart.', { e: 'new' })],
  why: 'Down {lead}, one shot ties it, and you\'re the shooter. They were still scrambling. Don\'t give them time to fix it.', did: 0,
  real: 'Miller stole it from Anthony Mason, stepped back behind the arc and tied it. Then he won it at the line. That\'s {pts} points in {secs} seconds.' },

{ id: 'r97_jordan', d8: '1997-06-13', gm: 'Game 6, 1997 Finals', at: ['United Center', 'Chicago', 'CHICAGO'], us: 'CHI', op: 'UTA', home: 1, q: '4th quarter', s: [86, 86], fin: [90, 86], clock: 7, ck: 'near', who: 'Michael Jordan', no: 23,
  n: 'They sent two at you', b: 'A win is the title. Everybody in the building knows who\'s shooting.', think: 5, x: { dist: 17, left: 5 },
  you: [-11, 22], m: [[4, 21.8], CR, CL, [9, 9]], d: [[-8.4, 18.8], [-7.2, 24.8], 3.5, 4, [7.6, 11.4]],
  f: { you: [-10, 34], m: { 1: [8, 26] }, d: { 0: [-8, 29], 1: [3, 24] } }, v: { you: [-13, 28], m: { 1: [7, 23] }, d: { 0: [-9, 24], 1: [-1, 24] } },
  o: [P(1, 'Kerr', 'Hit Kerr', 'best', 'They left him all alone to come get you.'),
    S('Shoot over both of them', 'poor', 'You\'ve made tougher ones. You didn\'t need to.'),
    D('Split them', 'bad', 'Two men closed on it and took it.', { to: [-4, 14], by: 0, how: 'stripped' }),
    P(2, 'Corner', 'Throw it to the corner', 'poor', 'His man never left him.')],
  why: 'Two on you means one of your guys has nobody. He was one pass away with a clean look.', did: 0,
  real: 'Everybody expected Jordan to shoot. He drew two men and passed to Steve Kerr, who made it from {dist} feet with {left} seconds left. Chicago won the title that night.' },

{ id: 'r98_jordan', d8: '1998-06-14', gm: 'Game 6, 1998 Finals', at: ['Delta Center', 'Salt Lake City', 'SALT LAKE CITY'], us: 'CHI', op: 'UTA', q: '4th quarter', s: [85, 86], fin: [87, 86], clock: 6, ck: 'near', who: 'Michael Jordan', no: 23,
  n: 'He\'s off balance', b: 'You stole it from Malone and brought it up yourself. A win is the title.', think: 4, x: { dist: 20, left: 5.2 },
  you: [3, 25], m: [[-19, 22], CL, CR, [-9, 10]], d: [[9, 22.4], [-15.8, 20], 4, 4, [0.4, 12]],
  f: { you: [-2, 38], d: { 0: [-1, 33], 4: [-6, 9.6] } }, v: { you: [7, 30], d: { 0: [7, 26] } },
  o: [S('Pull up', 'best', 'He was leaning the other way. Nobody was on you.'),
    D('Keep going to the rim', 'poor', 'Their big was waiting for you. The jumper was wide open.', { to: [1.4, 15], by: 4, how: 'charge' }),
    P(1, 'Wing', 'Give it up', 'poor', 'You had the open one. He had a man on him.'),
    H('Hold it', 'Take it to the buzzer', 'bad', 'You had it. Then you didn\'t have any clock.', { e: 'vio' })],
  why: 'Your man lost his balance and you had space. Down {lead}, an open jumper wins it. Stop and shoot.', did: 0,
  real: 'Jordan went right, crossed over and left Bryon Russell behind. Some say he pushed off. The officials didn\'t call it. He made it from {dist} feet with {left} seconds left, for a sixth title.' },

{ id: 'r99_houston', d8: '1999-05-16', gm: 'Game 5, 1999 East first round', at: ['Miami Arena', 'Miami', 'MIAMI ARENA'], us: 'NYK', op: 'MIA', q: '4th quarter', s: [76, 77], fin: [78, 77], clock: 4.5, ck: 'said', who: 'Allan Houston', no: 20,
  n: 'Get on the move', b: 'Win or go home. The inbounds is coming to you.', inb: 1, feed: 1, think: 4, x: { left: 0.8 },
  you: [9, 27], m: [[21, 24], CL, [-18, 23], [-7, 9]], d: [[12, 25.4], [18, 22], 4, 4, [-4, 10]],
  f: { you: [-4, 24], m: { 1: [26.6, 24] }, d: { 0: [-2, 21] } }, v: { you: [4, 30], d: { 0: [5, 26] } },
  o: [D('Run it into the lane', 'best', 'You got a step and got in close.', { to: [1.6, 12.6], fin: 'floater', p: 0.7 }),
    S('Shoot it on the catch', 'poor', 'He was right on you, a long way out, and you only needed one.'),
    P(4, 'Big', 'Throw it inside', 'poor', 'His man was sitting on him.'),
    H('Hold it', 'Set him up first', 'bad', '{clock} seconds isn\'t enough to dance.', { e: 'vio' })],
  why: 'Down {lead}, you don\'t need a long one. You were moving and he was a step late. Get into the lane and get it up.', did: 0,
  real: 'Houston ran into the lane and threw up a one-hander. It hit the rim, then the glass, then dropped with {left} left on the clock. An eighth seed had beaten a top seed for only the second time.' },

{ id: 'r05_ginobili', d8: '2005-06-19', gm: 'Game 5, 2005 Finals', at: ['The Palace', 'Auburn Hills', 'THE PALACE'], us: 'SAS', op: 'DET', q: 'Overtime', s: [93, 95], fin: [96, 95], ot: 1, clock: 9, ck: 'near', who: 'Manu Ginóbili', no: 20,
  n: 'Watch the inbounder', b: 'Horry is throwing it in to you. The series is tied.', inb: 1, feed: 1, think: 5, x: { left: 5.8 },
  you: [-20.4, 8], m: [[-15.6, 25], [11, 27], CR, [-4, 8.6]], d: [[-17.2, 7], [-15.8, 11.4], [9.6, 23.6], 5, [-6.6, 10]],
  f: { you: [-14, 21], m: { 1: [-26.6, 25] }, d: { 0: [-12, 17], 1: [-21, 22.6] } }, v: { you: [-21, 16], d: { 0: [-17.6, 13], 1: [-19, 16] } },
  o: [P(1, 'Horry', 'Give it right back to Horry', 'best', 'His man chased you into the corner and left him.'),
    S('Shoot over two', 'poor', 'Two men, one corner, no room.'),
    D('Go baseline', 'bad', 'There was no baseline left. They took it.', { to: [-12, 4], by: 0, how: 'stripped' }),
    P(4, 'Duncan', 'Get it in to Duncan', 'poor', 'There was a man in front of him and a crowd around you.')],
  why: 'Two men followed you to the corner. The one who came late was guarding the passer. Throw it back to him.', did: 0,
  real: 'Rasheed Wallace left Robert Horry to trap Ginóbili in the corner. Ginóbili gave it right back. Horry made the three with {left} seconds left, and San Antonio won the title in seven.' },

{ id: 'r13_bosh', d8: '2013-06-18', gm: 'Game 6, 2013 Finals', at: ['American Airlines Arena', 'Miami', 'MIAMI'], us: 'MIA', op: 'SAS', home: 1, q: '4th quarter', s: [92, 95], fin: [103, 100], ot: 1, clock: 7, ck: 'near', who: 'Chris Bosh', no: 1,
  n: 'The rebound is only half of it', b: 'LeBron missed. You got the rebound. Lose and it\'s over.', think: 4, x: { left: 5.2 },
  you: [3, 9.6], m: [[22.6, 5.4], [-9, 30], [-19, 20], [-6, 13]], d: [[1, 12.4], [11.6, 12.4], [-7.4, 26.2], 4, [-3.6, 10.6]],
  f: { you: [4, 14], m: { 1: [12, 9] }, d: { 0: [1, 9], 1: [7, 12] } }, v: { m: { 1: [18, 6.6] }, d: { 1: [9, 12.6] } },
  o: [P(1, 'Allen', 'Find Allen in the corner', 'best', 'He was backing up to the line and nobody had gone with him.'),
    S('Put it back up', 'bad', 'That\'s two. You were down {lead}.'),
    P(2, 'LeBron', 'Kick it back to LeBron', 'poor', 'It had to be a three, but his man was right there.'),
    H('Hold it', 'Bring it back out', 'bad', 'No time for that. The clock got you.', { e: 'vio' })],
  why: 'Down {lead}, a layup doesn\'t save you. Rebounds scramble a defense. Look for a shooter at the line.', did: 0,
  real: 'Bosh grabbed it and found Ray Allen, who stepped back into the corner and tied it with {left} seconds left. Miami won in overtime, then won Game Seven.' },

{ id: 'r16_irving', d8: '2016-06-19', gm: 'Game 7, 2016 Finals', at: ['Oracle Arena', 'Oakland', 'OAKLAND'], us: 'CLE', op: 'GSW', q: '4th quarter', s: [89, 89], fin: [93, 89], clock: 56, ck: 'near', who: 'Kyrie Irving', no: 2,
  n: 'You\'ve got Curry on you', b: 'One on one with Curry. Next basket might win the title.', think: 6, x: { left: 53 },
  you: [13, 27.6], m: [[-14, 26], CL, CR, [-8, 9]], d: [[10.2, 24], 4, 4, 4, [-5, 9]],
  f: { you: [2, 36], d: { 0: [2, 31.6] } }, v: { you: [9, 33], d: { 0: [7, 28] } },
  o: [D('Go by him', 'best', 'Tied, one on one, with a lane. Two was plenty.', { to: [2.4, 8], beat: 0 }),
    S('Step back for three', 'fine', 'It\'s a real shot for a shooter like you. It\'s also the hardest one you had.'),
    P(1, 'Wing', 'Swing it', 'poor', 'You had the matchup. He had a man on him.'),
    H('Reset', 'Back it out', 'poor', 'That was the matchup you wanted.', { e: 'new' })],
  why: 'You\'re tied and nobody is behind him. A drive gets you a layup, a foul or a kick out. A step back over him gets you a long one.', did: 1,
  real: 'Irving took the three over Stephen Curry and made it with {left} seconds left. Our book likes the drive. He won the title with the jumper, so take it up with him.' },

{ id: 'r18_smith', d8: '2018-05-31', gm: 'Game 1, 2018 Finals', at: ['Oracle Arena', 'Oakland', 'OAKLAND'], us: 'CLE', op: 'GSW', q: '4th quarter', s: [107, 107], fin: [114, 124], ot: 1, clock: 4.7, ck: 'said', who: 'J. R. Smith', no: 5,
  n: 'Know the score', b: 'Hill missed the free throw. You got the rebound.', think: 4, x: { late: 1.2 },
  you: [3.4, 9], m: [[-9, 27], [2, 21], CL, [-5, 8]], d: [[5.8, 6.6], [-7, 23], [4.8, 19], 5, [-3, 11]],
  f: { you: [7, 11], m: { 2: [0, 19] }, d: { 0: [4, 7] } },
  o: [S('Go right back up', 'best', 'You were right there. Any bucket wins it.', { tight: 1, p: 0.6 }),
    P(1, 'LeBron', 'Get it out to LeBron', 'fine', 'He\'s the man you\'d want. But you were a step from the rim.'),
    P(2, 'Hill', 'Give it back to Hill', 'poor', 'There was a man right on him.'),
    H('Dribble', 'Dribble it out', 'bad', 'It\'s tied. Running out the clock wins you nothing.', { e: 'vio' })],
  why: 'It\'s tied, so the clock isn\'t your friend. You\'ve got the ball next to the rim. Know the score and go up.', did: 3,
  real: 'Smith dribbled out toward half court and got it to Hill with {late} seconds left. Too late. His coach said Smith thought they were ahead. Smith said he knew the score.' },

{ id: 'r19_lillard', d8: '2019-04-23', gm: 'Game 5, 2019 West first round', at: ['Moda Center', 'Portland', 'PORTLAND'], us: 'POR', op: 'OKC', home: 1, q: '4th quarter', s: [115, 115], fin: [118, 115], clock: 5, ck: 'near', who: 'Damian Lillard', no: 0,
  n: 'You\'ve got time to get closer', b: 'Win this and the series is over. Paul George is on you.', think: 5, x: { dist: 37, pts: 50, threes: 10 },
  you: [6, 41.8], m: [[-18, 24], CL, CR, [-9, 11]], d: [[1.8, 39.6], 4, 4, 4, [-6, 11]],
  f: { you: [3, 45], d: { 0: [1.6, 41.6] } },
  o: [D('Go get a closer one', 'best', 'You got a step on him and a much shorter shot.', { to: [6, 15], fin: 'mid', p: 0.7 }),
    S('Shoot it from here', 'poor', '{dist} feet, with a hand up. You had time for better.'),
    P(1, 'Wing', 'Give it up', 'poor', 'He caught it with a man on him and not much time.'),
    H('Hold it', 'Wait him out', 'bad', 'You waited too long. The horn went.', { e: 'vio' })],
  why: 'Tied, any bucket ends it. You had time to go somewhere easier than {dist} feet.', did: 1,
  real: 'Lillard shot it from {dist} feet over George, and it ended the series at the buzzer. He had {pts} points and {threes} threes that night. We\'d still draw up the drive. He didn\'t need our help.' },

{ id: 'r21_holiday', d8: '2021-07-17', gm: 'Game 5, 2021 Finals', at: ['Footprint Center', 'Phoenix', 'PHOENIX'], us: 'MIL', op: 'PHX', q: '4th quarter', s: [120, 119], fin: [123, 119], clock: 16, ck: 'near', who: 'Jrue Holiday', no: 21, run: 1,
  n: 'You already have the lead', b: 'You just ripped it out of Booker\'s hands. Giannis is running.', think: 5,
  you: [-6, 30], m: [[8, 17], [-18, 38], [18, 37], [4, 44]], d: [[-8.6, 33.4], [4.8, 20.6], [-14, 35], [14, 35], [1, 40]],
  f: { you: [-3, 46], m: { 1: [6, 38] }, d: { 0: [-6, 46.4], 1: [2, 36] } }, v: { you: [-5, 38], m: { 1: [8, 27] }, d: { 1: [3, 28] } },
  o: [H('Pull out', 'Pull it out and take the foul', 'best', 'You had the lead and the ball. They had to foul you.', { e: 'foul' }),
    P(1, 'Giannis', 'Throw the lob to Giannis', 'fine', 'He\'s the one you\'d throw it to. You just didn\'t need to risk it.', { at: [1.6, 7], lob: 1, p: 0.75 }),
    D('Take it in yourself', 'poor', 'The man chasing you got there and took it.', { to: [-3, 14], by: 0, how: 'stripped' }),
    S('Pull up', 'bad', 'You\'re ahead. You don\'t need a jumper.')],
  why: 'Up {lead} with {clock} seconds, the ball is worth more than the bucket. A lob is a risk you don\'t have to take.', did: 1,
  real: 'Holiday meant to run the clock too. But Giannis was calling for it, so he threw the lob. Giannis dunked it and got fouled. Milwaukee won, then took the title a game later.' },

{ id: 'r25_haliburton', d8: '2025-06-05', gm: 'Game 1, 2025 Finals', at: ['Paycom Center', 'Oklahoma City', 'OKLAHOMA CITY'], us: 'IND', op: 'OKC', q: '4th quarter', s: [109, 110], fin: [111, 110], clock: 3, ck: 'near', who: 'Tyrese Haliburton', no: 0,
  n: 'Take what you\'ve got', b: 'They missed. No timeout. You haven\'t led all night.', think: 4, x: { dist: 21, left: 0.3 },
  you: [9, 24.2], m: [[-17, 24], CL, CR, [-7, 10]], d: [[7.4, 21.2], 4, 4, 4, [3.6, 11.6]],
  f: { you: [-3, 46], d: { 0: [-1, 41], 4: [-3, 9] } }, v: { you: [8, 34], d: { 0: [6, 30] } },
  o: [S('Pull up', 'best', 'A little room and no clock. That\'s the look.', { tight: 1, p: 0.6 }),
    D('Go all the way', 'poor', 'Their big had the lane shut.', { to: [5, 15.6], by: 4, how: 'charge' }),
    P(3, 'Corner', 'Find the corner', 'poor', 'He was covered, and the clock was almost gone.'),
    H('Hold it', 'Look for more', 'bad', 'There wasn\'t any more. The clock ran out.', { e: 'vio' })],
  why: 'Down {lead} and out of time, the first decent look is the best look. You got to your spot. Let it go.', did: 0,
  real: 'Indiana didn\'t call timeout, so the defense never got set. Haliburton pulled up over Cason Wallace from {dist} feet and made it with {left} seconds left. It was their first lead of the game.' },

{ id: 'r26_fox', d8: '2026-06-10', gm: 'Game 4, 2026 Finals', at: ['Madison Square Garden', 'New York', 'NEW YORK'], us: 'SAS', op: 'NYK', q: '4th quarter', s: [106, 105], fin: [106, 107], clock: 9, ck: 'near', who: 'De\'Aaron Fox', no: 4, run: 1,
  n: 'You already have the lead', b: 'They missed and you\'re off and running. Nobody in front of you.', think: 4, x: { left: 1.2, big: 29 },
  you: [4, 27], m: [[-15, 31], [17, 33], [-5, 41], [6, 44]], d: [[7.4, 30.8], [-11.8, 28.8], [13.6, 31], [-3, 37], [9, 40]],
  f: { you: [1, 46], d: { 0: [5, 46.6] } }, v: { you: [3, 37], d: { 0: [7, 39] } },
  o: [H('Pull out', 'Pull it out and take the foul', 'best', 'They had to foul you. That\'s two shots and less clock.', { e: 'foul' }),
    D('Go lay it in', 'bad', 'He ran you down from behind. They got it back.', { to: [1.6, 8], by: 0, how: 'stripped' }),
    P(1, 'Wing', 'Pass it ahead', 'poor', 'You had it safe. Then you threw it to a man with company.'),
    S('Pull up', 'bad', 'You were ahead. That\'s a gift.')],
  why: 'Up {lead} with {clock} seconds, they need the ball and you have it. An open lane is a trap. Make them foul.', did: 1,
  real: 'Fox went for the layup and OG Anunoby blocked it from behind. New York got it back, and Anunoby tipped in the winner with {left} seconds left. The Knicks had been down {big}.' },
];

var api = { TEAMS: TEAMS, SCENES: SCENES };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (root && root.FG) { root.FG_REAL = api; root.FG.shelve(api); }
})(typeof window !== 'undefined' ? window : null);
