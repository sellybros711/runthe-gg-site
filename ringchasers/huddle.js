/* RING CHASERS: THE HUDDLE. Before every drill the whistle goes, the men come in round the head coach, he says what is next, hands go in, and they break.
   In here: what he says (LINES), which line it is and why (plan), how long it takes (secs), him on the gym floor (boss), and where everybody stands (gather). flow.js runs the day and plays.js the drills.
   It shows and it tells. It changes nothing: what a practice does was settled in sim.js before the first whistle.
   A line is true to the run, every time. It never says, or lets on, that a combo is there to be found: one he may name was found before today, and the next drill lands it.
   No line holds a digit. {slots}: lead (the best man of this drill at what it works), man, city, is (who we are: "a running team"), combo, n (a count of men, as a word), what (the kind of work) */
(function () {
const L = s => s.split('|');
const LINES = {
/* ---------- the drill itself: what it is, and what he wants from it ---------- */
drill: {
  spot: L('Five spots. Don\'t move on till it feels right.|Set your feet. Then the ball. Then I\'m happy.|Catch it ready. No dancing.|Same shot every time. Boring is good.|I don\'t want pretty. I want the same.'),
  form: L('Close in. One hand. Fix it here, not out there.|No jumping. No hurry. Just your hand and the rim.|Hold the follow through till I say drop it.'),
  curl: L('Run him into the screen. Then turn and fire.|Tight off that shoulder. No wide turns.|Come round with your hands ready. The ball won\'t wait.'),
  elbow: L('Get to the elbow. Stop. Go straight up.|One spot. Own it. Nobody can take it from you.|Hard stop, soft shot. That\'s the whole drill.'),
  bank: L('Pick a spot on the backboard and hit it.|The board is free. Use it.|Big men, use the square. It\'s painted there for you.'),
  walkb: L('Look down. Toes behind the paint.|It\'s worth more from back there. So go back there.|Know where the line is without looking.'),
  corner: L('Corners. Set your feet and don\'t step out.|Shortest long shot there is. Make it.|Be there before the ball is. Then shoot it.'),
  deep: L('A step back from where you\'re comfortable.|Use your legs. Your arms aren\'t enough from there.|Far out. Same shot. Don\'t heave it.'),
  star: L('Shoot, then run to the next one. No walking.|Your legs go first. Shoot through that.|Point to point. The shot is your rest.'),
  machine: L('It throws, you shoot. It won\'t get bored.|Don\'t argue with the machine. It wins.|Quick hands. The next ball is already coming.'),
  cone: L('Stay low. If I see you look down, go again.|The cones don\'t reach. Some fellow will. Keep it low.|Both hands. I know which one you like. Use the other.|Tight turns. Leave those cones standing.|Head up. Tell me what I\'m wearing.'),
  five0: L('Nobody\'s guarding you. So get it exactly right.|Five men, one ball, no excuses.|Full speed cuts. Even the ones nobody sees.|Know your spot. Then know the other four.|Walk it wrong here and you\'ll run it wrong there.'),
  twob: L('Two balls. If one gets away, chase it.|Bounce them together. Then don\'t.|It looks silly. It works. Go.'),
  snake: L('Get him on your back and keep him there.|Around the screen, cut back, take your time.|Don\'t pick it up. Make him decide first.'),
  pocket: L('Through the gap, off the floor, in his hands.|Throw it early. Late is a turnover.|Low pass. Small window. Hit it.'),
  splits: L('Throw it in and cut. Don\'t stand there and admire it.|Two cuts off one pass. Rub shoulders.|The man without the ball does the work here.'),
  nodr: L('No dribbles. If it bounces, the other side has it.|You\'ll have to move. That\'s the idea.|Pass, cut, pass. I don\'t want to hear a bounce.'),
  eyes: L('Look one way. Throw the other.|Eyes up the floor. The ball knows where your hands are.|See him first. Then throw it.'),
  skip: L('Over the top, all the way across. No rainbows.|Hard and flat. A slow one gets picked.|Get it to the far side before they turn around.'),
  iso: L('You and him. Everybody else, enjoy it.|One on one. I want to see who gets mad.|Pick your move and mean it.'),
  box: L('Hit somebody first. The ball comes down on its own.|Get low. Get wide. Stay there.|Find a man, put your back on him, wait.|I don\'t care who jumps higher. I care who\'s inside.|Nobody watches the ball. Watch your man.'),
  feed: L('Show him a hand and hold your ground.|Throw it where only our man can reach.|Guards, wait for the hand. Big men, show me one.'),
  both: L('Left hand, right hand. The rim doesn\'t care.|Keep it up high. No bounce down there.|You have two hands. Prove it.'),
  drop: L('Feel where he leans. Go the other way.|One big step. Then up.|Seal him first. The rest is easy.'),
  hook: L('Shoulder in, arm up, let it roll off.|It\'s an old shot. It still goes in.|Nobody can reach it if you do it right.'),
  hilo: L('Look low first. It\'s nearly always there.|One of you high, one low. Now talk.|Throw it over the top. Soft.'),
  war: L('I won\'t be calling anything. Go get it.|Somebody comes out with the ball. Be him.|No whistle in this one. I put it in my pocket.'),
  tip: L('Don\'t catch it. Tip it. Again. Again.|Up, down, up. Quick feet, big men.|Keep it off the floor. That\'s all I ask.'),
  bump: L('You\'re going to get hit. Make it anyway.|Finish through him, not round him.|If you wait for the whistle, you\'ll miss the shot.'),
  shell: L('When the ball moves, you move. All of you.|Talk. If it\'s quiet, somebody\'s lost.|See your man and the ball. Both.|Nobody guards alone in this gym.|Jump to the ball. Don\'t stroll.'),
  slide: L('Backsides down. Don\'t cross your feet.|Slide. If your feet touch, go again.|Low man wins. It isn\'t close.'),
  close: L('Run at him, chop your feet, hand up.|Get there under control. Don\'t fly by.|Long strides, then short ones. Then stop.'),
  deny: L('Put a hand in that lane and leave it there.|Make him catch it at half court. Or not at all.|If your man touches it, you owe me.'),
  help: L('Help, then get home. The second part counts.|One step in, one step out. Be quick about it.|Stop the ball. Then find your own man.'),
  two3: L('Guard your patch. Hand him on. Talk.|Hands out. Fill the holes.|All five move on the pass, not after it.'),
  match: L('It\'s a zone till he comes to you. Then it isn\'t.|Point, talk, pick somebody up.|Look like one thing. Be another.'),
  trap: L('Send him to the corner and don\'t let him out.|Two men, no gap between you. No fouls.|Don\'t reach. Let him panic.'),
  front: L('Get in front of him. Make them throw it over.|Beat him to the spot before the pass.|Big men, move your feet. He can\'t shoot what he can\'t catch.'),
  reads: L('His eyes tell you. Then go take it.|Don\'t guess. Read him, then jump.|Wait for the shoulder to turn. Now.'),
  charge: L('Get there, get set, sit down hard.|It hurts a little. It\'s our ball. Fair trade.|Feet still, chest out. Then fall like you mean it.'),
  lanes: L('Lay it in. Off the backboard. Every single one.|It\'s a layup. I\'d like all of them.|Full speed in. Then lay it up like an egg.|Left side too. I\'m watching the left side.|Rebound it before it hits the floor.'),
  weave: L('Pass it and go behind. The ball stays off the floor.|Three men, whole floor. Don\'t run into each other.|Wide lanes. If you\'re close, you\'re wrong.'),
  outl: L('Get it, turn, throw it. Then run.|First pass goes to the side, never the middle.|Big men, land facing the sideline.'),
  eleven: L('Three come, two wait, nobody sits.|It doesn\'t stop. Neither do you.|Make up your mind quick. The next three are coming.'),
  early: L('Open early? Shoot early. I won\'t yell.|Get up the floor and shoot before they\'re set.|First good look is the one I want.'),
  back: L('Turn and run. Look for the ball later.|Beat them home. All five of you.|First three steps. That\'s the whole race.'),
  fullc: L('All the way up. Don\'t give them the easy one.|Pick them up at the far end and stay there.|Make them hate bringing it up the floor.'),
  race: L('Run to the corners. The middle\'s for the ball.|Get wide, get there, get your hands ready.|Fast and far apart. Both.'),
  sprint: L('Baseline and back. Touch the line. I can see it.|No ball in this one. Sorry.|Run it now so you can run it late.|Everybody finishes. Nobody walks.|Don\'t look at me. Look at the line.'),
  hills: L('There\'s a hill. You know the hill.|Up fast. Down slow. Nobody ever drowned on a hill.|Short steps. Don\'t look at the top.'),
  lift: L('Heavy things. Pick them up, put them down.|Legs and back. The mirror isn\'t part of it.|Slow down, hard up. Get somebody to spot you.'),
  rope: L('Skipping. Laugh now. Your feet will thank me.|Quick and light. I don\'t want to hear you land.|Wrists turn it. Feet barely leave.'),
  pool: L('In the water. No running on the deck.|Pool day. It\'s work. It just doesn\'t feel like it.|Float a bit. Kick a bit. Then we talk.'),
  stret: L('Down on the mats. Slow. No bouncing.|Hold it till I say. I count slowly.|Stretch. It\'s dull. So is sitting out hurt.'),
  bands: L('Those little bands. Don\'t let them snap back.|Small steps. It should burn by the end.|Middle tight. Slow all the way through.'),
  tape: L('Sit where you can see. This is them.|Watch their feet, not the ball.|Lights down. Phones off. Learn something.'),
  scoutt: L('Bench, you\'re them today. Do it properly.|Run their stuff at us. Don\'t be polite.|If you can stop it here, you\'ve seen it once.'),
  selff: L('That\'s you on the screen. Don\'t look away.|We\'re watching us. Bring a thick skin.|I\'ll stop it here and there. You tell me what\'s wrong.'),
  chalk: L('I\'ll draw it. You tell me what I drew.|Eyes on the board. There\'ll be questions.|Lines and circles. You\'re one of the circles.'),
  study: L('Old tape. Good feet. Watch his feet.|Kids, sit down front. This man knew things.|Don\'t copy the shoes. Copy the footwork.'),
  mind: L('Close your eyes. See it go in.|Quiet. Picture the last minute. Now play it.|Run it in your head till it\'s dull.'),
  quiet: L('The veterans have the floor. I\'ll shut up.|Listen to the men who\'ve been there.|No drill. Just talk. They\'ve earned it.'),
  dinner: L('Put a shirt on. We\'re going to eat.|Team dinner. Sit next to somebody new.|No whistle. Just food. Be on time.'),
  open: L('Folks are here to watch. Wave at somebody.|Doors are open. Smile a bit. Then work.|Kids in the stands. Give them something.'),
  gosig: L('Head up, throw it, go. Don\'t wait for me.|The ball goes first. Then all of us.|One look, one pass, two points.'),
  sevenp: L('Seven passes. I\'ll be counting.|Everybody touches it before anybody shoots.|Good shot? Pass it. Now find a better one.'),
  eyesx: L('Look at the corner. Throw it to the roll man.|Lie with your eyes. Tell the truth with your hands.|If I know where it\'s going, so do they.'),
  deepseal: L('Get him under the rim, then ask for it.|Work before the ball gets there. Early.|Deep as you can. Then one step deeper.'),
  hundred: L('Makes. Not shots. I can count.|Nobody\'s done till it\'s done.|A hundred. Don\'t ask me how many are left.'),
  nohelp: L('No help today. You\'re on your own with him.|One man, half the floor. Stop him.|Don\'t look round. Nobody\'s coming.'),
  nosee: L('Shut your eyes and talk. Loud.|If you can hear each other, you\'re home.|You know where everybody is. Prove it.'),
  cage: L('Small box. No fouls. Come out with the ball.|It\'s tight in there. That\'s the point.|Two in, one ball. Be rude.'),
  lidon: L('There\'s a lid on it. Go and get the ball.|Nothing goes in. So everything\'s yours.|Every shot\'s a miss. Every miss is ours.'),
  dark: L('Lights off. You know where the rim is.|Trust your hands. Your eyes are no use now.|You\'ve shot it a thousand times. Do it blind.'),
  twofive: L('Five on, five off. Go hard, it\'s short.|Don\'t save anything. Your bench is coming.|New legs all the time. Keep the pace.'),
  ft: L('Same breath, same bounce, same shot.|They\'re free. Act like it.|Quiet at the line. Do your routine.'),
  tiredft: L('Shoot them tired. That\'s when they come.|Breathe out. Bend your knees. Make it.|Legs like jelly? Good. Now shoot.'),
  last: L('Clock\'s running out. Get me a good one.|Everybody knows who\'s shooting. Score anyway.|Don\'t rush. There\'s more time than you think.'),
  pbrk: L('They\'ll come at you. Look middle first.|Don\'t dribble into a corner. Ever.|Pass over it, not through it.'),
  inb: L('Ball on the side. Somebody get open.|Set the screen, count one, then go.|One pass in, one good shot. No heroes.'),
  upthree: L('We\'re ahead late. Don\'t give them the long one.|Guard the long shot. Let them have two.|No fouls on a shooter. Say it back to me.'),
  lob: L('Throw it high. Let him go and get it.|Big men, roll hard and look up.|Up by the rim. Not at the rim. Up by it.'),
  twoone: L('Go early. Then we get it back.|Shoot with enough left for another.|Look at the clock before you look at the rim.'),
  hammer: L('Drive that side. Throw it to this side.|Set the back screen. Hit the corner.|Everybody watches the drive. That\'s the trick.')
},
/* ---------- what is true today ---------- */
/* one found before today that the next drill lands */
combo: L('You know what this makes. {combo}.|Finish it off. {combo}.|This one gives us {combo}. We\'ve seen it work.|Last piece of {combo}. Do it right.|{combo} again. I wrote it down last time.|We found {combo} once. Here it is again.'),
/* how the last one went */
snag: L('{man}, sit this one out. You\'re worn out.|{man} is done for a bit. Get him some water.|{man}, take a seat. Everybody else, in.|Give {man} a towel. He sits this one.'),
hot: L('{man}, whatever that was, keep it.|Everybody see {man} just now? Like that.|{man} was on fire. Somebody join him.|That was {man}\'s drill. Whose is this?|{man}, save some of that for the games.'),
rose: L('{man} got better just now. I saw it.|Good work, {man}. That one showed.|{man} earned something there. Who\'s next?|I don\'t clap much. {man}, that was good.'),
many: L('{n} men got better on that. More of that, please.|That one took. {n} of you got better.|{n} of you are better than you were. Keep going.'),
clicked: L('That worked together. Hold on to it. Now this.|{combo}. That\'s how it should look. Next.|Good. {combo} is in the bag. New one.'),
/* the men */
tired: L('{man} came in tired. Pace yourself.|{man}, I know. Legs. Give me what you\'ve got.|Somebody pick up {man}. He came in tired.|{man} is tired. Everybody else has no excuse.'),
lead: L('{lead}, you run this one.|Watch {lead}. Then do that.|{lead} leads. The rest of you, keep up.|{lead}, show them how it\'s done.|This is {lead}\'s kind of drill. Copy him.|{lead}, set the pace.|Ask {lead} if you\'re lost. Not me.|{lead} goes hard at this. Match him.'),
/* why today */
foe: L('{city} won\'t like this one bit. So learn it.|This is what gives {city} trouble.|We need this for {city}. Pay attention.|{city} is coming. This is how you beat them.|I watched {city}. This bothers them.'),
big: L('Big night with {city} coming. This counts.|{city} is at the end of all this. Remember that.|Do it here and you\'ll do it against {city}.'),
us: L('We\'re {is}. This is why.|You want to stay {is}? Here you go.|This is what {is} does every day.|We\'re {is}. Don\'t let it rust.'),
skipped: L('No {what} last time. Today there is.|We skipped {what} last practice. Not today.|Been a while on {what}. Shake it off.'),
again: L('Same one as last practice. Better, please.|Yes, this again. I liked some of it.|We ran this last time. So no questions.'),
fresh: L('New one. Listen once, then do it.|First time we run this. Go slow, get it right.|You haven\'t done this for me yet. Watch.|New drill. It\'ll be ugly. That\'s fine.'),
old: L('You know this one. So I expect a lot.|You could do this asleep. Please don\'t.|Old friend, this one. Do it properly.'),
open: L('Morning. Let\'s not waste it.|Bring it in. Here\'s where we start.|All right. Work first, talk later.|Shirts in, ears open. First one.'),
last: L('Last drill. Empty the tank.|One more and you can go home.|Last one. I\'ll remember this one most.|Finish it properly. Then you\'re done.'),
/* ---------- a slot with nothing in it ---------- */
rest: L('Water. Sit down. That\'s an order.|Off your feet. Nobody runs for a bit.|Take a break. Drink something.|Sit. Your legs are worth more than a drill.|Sitting is a job too. Do it well.|Get some water. Don\'t wander off.|Sit down before you fall down.|Breather. Shoes off if you like.|No drill here. Just breathe.|Nothing on my list. Sit and drink.|Legs up. Save it for the games.|Rest now. I\'ll make up for it, don\'t worry.'),
rest2: L('Stay there. We\'ve got time.|Still resting. Don\'t look so surprised.|Keep sitting. You\'re getting good at it.|More water. No hurry.|Not yet. Sit a bit longer.|I said rest. I meant it.'),
/* ---------- the end of it ---------- */
close: L('That\'s it. Go home. Eat something.|Good. Done. Hands in, then showers.|That\'ll do. I\'ve seen worse.|All right. That\'s practice. Get some sleep.|We\'re done here. Pick up the balls.|Honest day. Hands in.|That\'s the lot. Ice whatever hurts.|Finished. Stretch before you sit in a car.|Done. I\'ve got notes. They can wait.|Enough. Leave some for the games.|That\'s all. Somebody get the lights.|Hands in. Then get out of my gym.|I\'m out of drills. Off you go.|Practice is over. Drive safe.'),
closeHot: L('Somebody shake {man}\'s hand. Then go home.|{man}, good work. All of you, showers.|Done. {man}, I\'d like that again next time.|That\'s it. {man} showed up today.|Good day, {man}. Everybody else, close behind.|{man} had it today. Showers.|Buy {man} a sandwich. He earned it. Done.'),
closeFoe: L('Good. {city} is out there somewhere. Rest up.|Hands in. We\'ve got {city} to think about.|That\'s it. Next stop, games. Then {city}.|Done. Start thinking about {city}.')
};
const WHAT = { shoot: 'shooting', inside: 'work inside', plays: 'playmaking', run: 'speed', def: 'defense', glass: 'rebounding', legs: 'leg work', clutch: 'late game work' }, NUM = ['', '', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen'], TIRED = 60;

/* ---------- HOW LONG. A drill, and a huddle by how many slots the day has: six of them must not feel like a meeting ---------- */
const DAY = 8.6, TALK = [3.9, 3.9, 3.9, 3.9, 3.7, 3.4, 3.1], REST = 3.8, CLOSE = 2.6, BREAK = 1.05;
/* what has to be known before the day is worked out: who came in tired, what was run last time, what had been run at all */
const snap = S => ({ en: Object.fromEntries(S.roster.map(m => [m.i, m.en])), last: S.lastP.slice(), reps: { ...S.reps } });
/* the whole day, huddle by huddle: [{ kind: drill, rest or close, k, id, say, why, secs }]. He remembers what he said (S.hud) and says what he has not said for longest */
function plan(S, P, B4) {
  const X = SIM, D = BOOK.D, city = UI.city, rests = Math.max(0, X.slotsOf(S) - P.steps.length), slots = P.steps.length + rests, T = TALK[Math.min(6, slots)], r = X.rng(S.tag + ':huddle' + S.stretch), M = S.hud || (S.hud = { n: 0, at: {} }), used = new Set(), out = [], nm = i => { const m = X.man(S, i); return m ? X.nm(m) : ''; }; M.n++;
  const fits = (s, secs) => s.length <= Math.min(62, secs * 19), line = (why, l, v, secs) => { const o = l.map((s, i) => ({ k: why + '.' + i, s: s.replace(/\{(\w+)\}/g, (_, q) => v && v[q] || '\0') })).filter(q => !q.s.includes('\0') && fits(q.s, secs)); if (!o.length) return null; const old = Math.min(...o.map(q => M.at[q.k] || 0)), p = r.pick(o.filter(q => (M.at[q.k] || 0) === old)); return { say: p.s, why, k: p.k, old }; };
  const W = S.now && S.now.big ? X.who(S, S.now.big) : null, ans = W && W.m && BOOK.SYS[W.m].ans || [], foe = S.now && S.now.big ? city(S.now.big) : null, mine = P.was && P.was.s ? P.was.m : null, ways = mine ? BOOK.SYS[mine].from || [mine] : [], cats = new Set(B4.last.flatMap(id => D[id] ? [D[id].cat, ...Object.keys(D[id].builds)] : []));
  /* not again if he said it in the last few practices */
  const lately = (g, n) => g && g.old && M.n - g.old < n ? null : g;
  P.steps.forEach((q, k) => {
    const d = D[q.id], p = P.steps[k - 1], men = PLAYS.worked(S, q.id, 'H', p ? p.snag : null).filter(m => X.inGroup(S, m, d.who)), top = d.sk && men.slice().sort((a, b) => b[d.sk] - a[d.sk])[0], beat = men.filter(m => B4.en[m.i] != null && B4.en[m.i] < TIRED).sort((a, b) => B4.en[a.i] - B4.en[b.i])[0], rose = p && p.men.slice().sort((a, b) => b.up - a.up || b.n - a.n)[0], F = [], hers = (w, chance, v) => { if (!used.has(w) && LINES[w]) F.push([w, chance, v || {}]); };
    const old = q.combos.find(c => !c.first), was = p && p.combos.find(c => !c.first);
    if (old) hers('combo', .95, { combo: BOOK.combos[old.id].n }); if (p && p.snag) hers('snag', .9, { man: nm(p.snag) }); if (was) hers('clicked', .5, { combo: BOOK.combos[was.id].n }); if (p && p.hot) hers('hot', .55, { man: nm(p.hot) });
    if (beat) hers('tired', .3, { man: X.nm(beat) }); if (foe && ans.some(a => d.sys[a] >= .5)) hers('foe', .4, { city: foe }); if (!B4.reps[q.id]) hers('fresh', .3); if (mine && ways.some(a => d.sys[a] >= .4)) hers('us', .28, { is: BOOK.SYS[mine].is });
    if (p && p.men.length > 2) hers('many', .16, { n: NUM[p.men.length] }); else if (rose && rose.up) hers('rose', .3, { man: nm(rose.i) }); if (B4.last.length && !cats.has(d.cat)) hers('skipped', .14, { what: WHAT[d.cat] }); if (B4.last.includes(q.id)) hers('again', .2); if ((B4.reps[q.id] || 0) > 5) hers('old', .14);
    if (k === P.steps.length - 1 && !rests && k) hers('last', .3); if (!k) hers('open', .16); if (foe && S.stretch < 4) hers('big', .08, { city: foe }); if (top) hers('lead', .3, { lead: X.nm(top) });
    /* his own words about the drill, unless something about today is worth more. If he has said them all lately, today it is */
    const own = line('drill.' + q.id, LINES.drill[q.id] || [d.say], null, T), stale = own && own.old && M.n - own.old < 7 ? 1.8 : 1; let got = null; for (const [w, c, v] of F) if (r() < c * stale && (got = lately(line(w, LINES[w], v, T), 5))) { used.add(w); break; }
    got = got || own || { say: d.say, why: 'say', k: 'say.' + q.id }; M.at[got.k] = M.n; out.push({ kind: 'drill', k, id: q.id, say: got.say, why: got.why, key: got.k, secs: T });
  });
  for (let i = 0; i < rests; i++) { const g = line(i ? 'rest2' : 'rest', LINES[i ? 'rest2' : 'rest'], null, REST); M.at[g.k] = M.n; out.push({ kind: 'rest', k: P.steps.length + i, id: 'rest', say: g.say, why: g.why, key: g.k, secs: REST }); }
  const hot = P.steps.map(q => q.hot).filter(Boolean).pop(), g = hot && r() < .3 && lately(line('closeHot', LINES.closeHot, { man: nm(hot) }, CLOSE), 7) || foe && r() < .16 && lately(line('closeFoe', LINES.closeFoe, { city: foe }, CLOSE), 7) || line('close', LINES.close, null, CLOSE); M.at[g.k] = M.n; out.push({ kind: 'close', k: slots, id: 'close', say: g.say, why: g.why, key: g.k, secs: CLOSE }); return out;
}

/* ---------- THE COACH ON THE GYM FLOOR: the little person he always was in here (people.js), in the club's polo, on the legs of a man of motion.js: he walks, he turns, he never flips or jumps.
   Between drills he is on the side with his board. What he does with his arm is a frame of his sheet, his mouth is painted where the sheet has it (three shapes, as PPL.lips says) ---------- */
const HOME = [-112, .13], BOARD = [-24, .13], mouths = new WeakMap();
const mouthOf = (A, fr, f) => { const c = PPL.folk(A, fr, f); if (mouths.has(c)) return mouths.get(c); let at = null; if (c.pix && A.pal) { const q = c.pix.data, j = 78 * 4; for (let i = 0; i < q.length && !at; i += 4) if (q[i + 3] && q[i] === A.pal[j] && q[i + 1] === A.pal[j + 1] && q[i + 2] === A.pal[j + 2]) at = [i / 4 % 56, Math.floor(i / 4 / 56)]; } mouths.set(c, at); return at; };
function boss(A) {
  const c = new MOTION.Man(PPL.suited(A, '#2f3b52', '#fdf6e6'), HOME[0], HOME[1]), step = c.step.bind(c); c.folk = A; c.K = 1.2; c.f = 3; c.an = 3 * Math.PI / 4; c.look = [0, .6]; c.fr = 12; c.walked = 0; c.clock = 0; c.says = null; c.arm = null;
  /* secs: how long the line takes him */
  c.speak = (text, wait) => { c.says = { t: -(wait || 0), secs: Math.min(2.6, .3 + text.length / 23) }; };
  c.step = (h, DP) => { step(h, DP); c.up = 0; c.clock += h; c.walked += Math.hypot(c.x - c.px, (c.d - c.pd) * DP * 1.2); if (c.says && (c.says.t += h) > c.says.secs) c.says = null; const talking = c.says && c.says.t > 0;
    if (c.sp > 10) c.fr = 13 + Math.floor(c.walked / 4.6) % 8; else if (c.arm === 'point') c.fr = 10; else if (c.arm === 'in') c.fr = 10; else if (c.arm === 'wave') c.fr = 21 + Math.floor(c.clock * 7) % 3; else c.fr = 12;
    if (!c.busy) { const u = c.clock % 5.2; if (u > 2.1 && u < 3.4) { if (!c.arm && !c.moving) { c.arm = u % 2 < 1.4 ? 'wave' : 'point'; c.says = c.says || { t: 0, secs: 1.1 }; } } else c.arm = null; } c.open = talking ? PPL.lips(c.says.t, c.says.secs) : 0; };
  c.over = (g, x, y) => { const f = c.f, side = f === 3 || f === 2 ? 1 : f === 5 || f === 6 ? -1 : 0, R = (a, b, w, h, q) => { g.fillStyle = q; g.fillRect(x + a, y + b, w, h); };
    if (f > 1 && f < 7) { const held = c.fr === 10 || c.fr > 20, w = f === 4 && !held ? 10 : f === 2 || f === 6 ? 5 : 8, cx = held ? (side ? -side * 5 : c.fr > 20 ? 9 : 9) : side * (w === 5 ? 9 : 6); R(cx - w / 2, held ? -26 : -27, w, 12, '#6b4a2f'); R(cx - w / 2 + 1, held ? -24 : -25, w - 2, 9, '#fff8e8'); R(cx - 1, held ? -26 : -27, 2, 1, '#c9d0de'); if (w > 7) { R(cx - w / 2 + 2, held ? -22 : -23, w - 5, 1, '#b7a98a'); R(cx - w / 2 + 2, held ? -20 : -21, w - 4, 1, '#b7a98a'); } }
    if (c.open) { const m = mouthOf(A, c.fr, f); if (m) { const X = m[0] - 28, Y = m[1] - 58; R(X, Y, 2, c.open > 1 ? 2 : 1, '#4a1a20'); if (c.open > 1) R(X, Y + 1, 2, 1, '#8f3a3c'); } } };
  return c;
}

/* ---------- WHERE THEY STAND. Round him and open toward you, so nobody hides him: x and depth from where he is ---------- */
const RING = [[-43, -.03], [43, -.03], [-62, .12], [62, .12], [-33, .23], [33, .23], [0, -.13]], SEATS = [[-84, .5], [84, .5], [-44, .74], [44, .74], [0, .6], [-88, .86], [88, .86]], START = [[-92, .72], [94, .64], [-58, .9], [60, .9], [0, .8]], MOST = RING.length;
/* who is in it: the men of the next drill, the ones of the last, and then whoever else works today, as many as there is room for */
const inIt = (next, last, all) => [...new Set([...next, ...last, ...all])].slice(0, MOST);
/* the script of one huddle. E is what the gym lends (plays.js). H is the huddle: its clock t is run by flow.js, so a day that goes faster goes faster here too */
function gather(E) {
  const { men, say, G, wide, W } = E, H = E.P.hud, co = G.co, calm = MOTION.calm, cx = [-14, 12, 0, 16, -8, 6][H.k % 6], cd = .36, T = H.secs, sit = H.kind === 'rest', free = RING.slice(0, men.length).map(p => [cx + p[0] * wide, cd + p[1]]), taken = new Map();
  /* everybody takes the spot he is nearest to, the ones with furthest to come first, so nobody crosses the ring */
  const cost = (m, p) => Math.hypot(m.x - p[0], (m.d - p[1]) * 240); for (const m of men.slice().sort((a, b) => Math.min(...free.map(p => cost(b, p))) - Math.min(...free.map(p => cost(a, p))))) { free.sort((a, b) => cost(m, a) - cost(m, b)); taken.set(m, free.shift()); }
  const at = t => [() => H.t >= t, 9], up = function* (m) { if (!m.seated) return; m.seated = 0; m.act = null; m.root = .34; m.play([['crouch', .2, .04], ['idle', .12, 0]]); yield .34; };
  if (co) { co.busy = 1; co.arm = null; co.go(cx, cd, 132); co.look = [cx, 3]; }
  if (co) say(function* () { co.speak(H.say, sit ? .35 : .3); yield [() => co.far() < 8, 1.6]; const who = men.slice().sort((a, b) => a.q - b.q); co.look = [cx + 30, cd + .4]; yield at(T * .36); /* he looks at somebody, and points his arm */ const m = who[H.k % who.length]; if (m) co.look = [cx + (m.x > cx ? 34 : -34), cd + .3]; if (T - H.t > 1.4) co.arm = 'point'; yield at(T * .36 + .62); co.arm = null; co.look = [cx, 3]; if (sit) { yield at(T - .7); co.arm = 'point'; return; } yield at(T - BREAK + .08); co.arm = 'in'; yield at(T - .42); co.arm = null; }());
  men.forEach((m, k) => say(function* () {
    const [x, d] = taken.get(m); m.slide = false; m.back = false; m.square = null;
    /* a day that goes on resting: he stays where he sits */
    if (sit && m.seated) { m.act = 'down'; return; }
    if (m.seated) yield* up(m); m.look = [cx, cd]; m.base = 'idle'; m.zone = 5; const L = Math.hypot(x - m.x, (d - m.d) * G.DP * m.K), v = Math.max(110, Math.min(calm ? 165 : 215, L / .82)); m.go(x, d, v); yield [() => m.far() < 9, 1.7]; m.look = [cx, cd];
    m.base = m.m.i === H.gassed ? 'sad' : ['hips', 'idle', 'stand', 'arms', 'hips', 'idle', 'arms'][(k + H.k) % 7];
    if (sit) { yield at(1.35); const s = SEATS[k % SEATS.length], v = 150; m.base = 'idle'; m.look = [s[0], 3]; m.go(s[0] * wide, s[1], v); yield [() => m.far() < 7, 1.8]; m.stop(); m.look = [m.x, 3]; yield .02 + m.q * .16; m.seated = 1; m.play([['crouch', .22, .04], ['down', .26, .1]], q => { q.act = 'down'; }); return; }
    /* hands in */
    yield at(T - BREAK - .5); m.base = 'idle'; if (!calm) PPL.soon(m.kit, HANDS, m.f); yield at(T - BREAK + k * .02); if (calm) return; m.go(x + (cx - x) * .24, d + (cd - d) * .16, 90); m.play([['pass', .18, .34], ['cheerA', .13, .1], ['idle', .14, 0]]); if (!k) { yield at(T - .5); G.fx('stamp'); }
  }()));
}
/* what his hands go through at the end of it, asked for half a second before */
const HANDS = [['idle', 'pass'], ['pass', 'cheerA'], ['cheerA', 'idle']].flatMap(([a, b]) => [1, 2, 3].map(k => `${a}~${b}~${k}`).concat(b));
/* the pictures of what comes next, asked for while he talks (rig.js makes them on another core) */
const GO = ['run', 'walk', 'sprint'].flatMap(g => [0, 2, 4, 6, 1, 3, 5, 7].map(i => g + i)), BALL = ['dash', 'carry', 'amble'].flatMap(g => [0, 2, 4, 6, 1, 3, 5, 7].map(i => g + i)), IN = ['hips', 'idle', 'idleB', 'stand', 'arms', 'pass', 'cheerA'];
const NEED = { L: ['ready', 'readyB', 'gather', 'rise', 'release', 'follow', 'land'], S: ['defA', 'defC', ...[0, 1, 2, 3, 4, 5].map(i => 'slide' + i)], G: ['ready', 'readyB', 'chest', ...BALL], H: ['chest', ...BALL], A: ['ready', 'readyB', 'wind', 'pass', 'passB', 'catch', 'chest'], Y: ['ready', ...BALL], O: ['ready', 'chest', 'backs'], B: ['ready', 'box', 'jumpup', 'grab', 'rip'], F: ['ready', 'gather', 'rise', 'release', 'follow'], R: ['sad', 'sadB'], T: ['hips', 'stand', 'clapA', 'clapB'] };
const warm = (kits, mode, z) => PPL.warm([[kits, IN, [2, 4, 6, 3, 5, 1, 7, 0], true], [kits, GO, [4, 0, 2, 6], false], ...(NEED[mode] ? [[kits, NEED[mode], [0, 4, 1, 7, 2, 6], false]] : [])], null, null, z);
window.HUDDLE = { LINES, DAY, TALK, REST, CLOSE, HOME, BOARD, START, snap, plan, boss, gather, inIt, warm };
})();
