// ─── the season's beats: opening night to game 82 ───────────────────────────

/* MORE IN EVERY SEASON (the owner's call, 2026-12-23: "we need more
   throughout each season"). Measured first, over 1,000 careers: 2.3 things to
   answer across 82 games, three seasons in ten with nothing at all by game
   27, six in ten with nothing by game 82, and a middle of 43 games in a row
   without a word. A beat is one short card about THIS season: a night you
   really played, a run you are really on, a week every season has.

   WHAT A BEAT SAYS IS TRUE. Every number and every club is read off the games
   the engine already played (season.box, the stretch game by game), so a card
   about 31 against the Heat is a night in the ticker. The result of the night
   is the box score's, never the card's, the same rule a duel moment keeps.

   WHAT YOU SAY COMES BACK. An answer can leave a `then`: a second beat, later
   the SAME season, dealt off what really happened since (your points after
   the slump, your minutes after you asked, the seed after the critic wrote you
   off). It is kept on the season (season.btq) and dies with it, so a trade or a
   summer never leaves half a story behind.

   IT IS ITS OWN LAYER. A beat draws only from its own streams (beat:*), is
   counted against no story budget and starts no arc, so the cards a season
   always had are still dealt the way they were. What it moves is small and
   even: across a card's answers the good and the bad about cancel, because
   the season is meant to hold more, not to pay more. season-shape.mjs
   measures both. */

const BEAT_SLOTS = ['pre', 'early', 'mid', 'late', 'po'];
const BEAT_MONTH = { pre: 'October', early: 'December', mid: 'February', late: 'April', po: 'May' };

/* THE PLAYOFFS, as they stand when a series (or the play-in) is over: who, the
   score, the games in order, and who is next. The series is the engine's
   (po.results), so a beat only ever says how it went. Your own points in it are
   not kept, so no beat claims any. */
function poFacts(L) {
  const s = L.season, po = s.po;
  if (!po || po.cur || po.champ) return null;
  const x = po.results[po.results.length - 1] || null;
  if (x && x.round === 3) return null;
  const next = po.out ? null : opponentFor(L), out = { x, next: next ? nick(next) : null, round: po.round, into: !x && po.pi ? (po.out ? 'no' : 'yes') : null, seed: ordinal(po.seed) };
  if (!x) return out.into ? out : null;
  /* the deepest hole he climbed out of, as the series stood */
  let w = 0, l = 0, hole = null;
  x.games.forEach((g) => { if (g) w++; else l++; if (l - w >= 2 && (!hole || l - w >= hole[1] - hole[0])) hole = [w, l]; });
  return Object.assign(out, { won: x.won, w: x.w, l: x.l, opp: nick(x.opp), c: x.opp, n: x.games.length, games: x.games, hole, first: x.won && po.results.filter((r) => r.won).length === 1 && !L.history.some((h) => /^(R2|CF|Finals|Champion)$/.test(h.po)) });
}
/* What a playoff card is about, in the facts every wording can use. */
const seriesOf = (P) => ({ opp: P.opp, w: P.w, l: P.l, next: P.next });
/* THE FACTS a beat reads, once a stretch. */
function beatFacts(L, slot) {
  const s = L.season, box = (slot === 'pre' || slot === 'po' ? [] : s.box) || [], mine = box.filter((r) => r[4] >= 0);
  const avg = (a, i) => a.length ? round1(a.reduce((x, r) => x + r[i], 0) / a.length) : 0;
  const pg = perGame(s), last = mine.slice(-6);
  let run = 0;
  for (let i = box.length - 1; i >= 0; i--) { const w = box[i][3] ? 1 : -1; if (!run || (run > 0) === (w > 0)) run += w; else break; }
  const road = box.filter((r) => !r[2]), by = mine.slice().sort((a, b) => b[4] - a[4] || a[0] - b[0]);
  const H = L.history, was = H.length ? H[H.length - 1] : null;
  return {
    slot, box, mine, pg, P: slot === 'po' ? poFacts(L) : null, run, avg: avg(mine, 4), last6: last.length === 6 ? avg(last, 4) : null,
    /* before the last six, so a cold week is set against the weeks around it */
    rest: mine.length >= 12 ? avg(mine.slice(0, -6), 4) : null,
    roadW: road.filter((r) => r[3]).length, roadL: road.filter((r) => !r[3]).length,
    w: box.filter((r) => r[3]).length, l: box.filter((r) => !r[3]).length,
    hurt: s.injury ? box.filter((r) => r[4] < 0 && r[0] >= s.injury.from && r[0] < s.injury.until).length : 0,
    best: by[0] || null, worst: by[by.length - 1] || null,
    role: s.role || roleOf(L), min: (s.role || roleOf(L)).min, rank: slot === 'pre' || slot === 'po' ? null : slot === 'late' ? s.seed : confRank(L), was,
    champ: ((L.league && L.league.champs) || {})[L.year - 1] || null, rookie: L.seasonsDone === 0,
    old: was && was.t !== L.team ? was.t : (H.slice().reverse().find((h) => h.t !== L.team) || {}).t || null,
  };
}
/* The night a club came up in this stretch, the last one you played. */
const nightAgainst = (F, club) => (club && F.mine.filter((r) => r[1] === club).pop()) || null;
/* What a card needs to know about one game. */
const nightOf = (r) => r && { g: r[0], opp: nick(r[1]), c: r[1], at: r[2] ? 'vs' : 'at', won: r[3], p: r[4], reb: r[5], ast: r[6], res: r[3] ? 'win' : 'loss' };
const upDown = (now, was, by) => now >= was + by ? 'up' : now <= was - by ? 'down' : 'flat';

/* HOW A BEAT IS WRITTEN. `at` is where it can come, `w` its weight, `f` the
   facts (null and it is not true tonight), `t` and `x` the title and the
   text with every wording it has, `o` the answers:
     l label, sub the line under it, fx what it moves, s what happens,
     p the odds and `no` the other branch, rep [fans, respect], rel the people,
     play 'o' or 'd' puts the ball in your hands (or a man in front of you) in
     that same game, then [beat, stretches] comes back later this season.
   `room` plays it in that room (scenes.js, CARD_INTROS.beat_room), kept for
   the ones a season is remembered by.
   <name> is a fact, {name} is a person. `s` can be an object keyed by a fact
   (`key`), so a thing that went up reads differently from one that fell. */
const Y = (l, sub, fx, s, more) => Object.assign({ l, sub, fx, s }, more || {});
const BEATS = {
  // ── before opening night ──
  opener: {
    at: 'pre', w: 3, tag: 'Your kitchen', f: (L) => L.season.injury ? null : {},
    t: ['Lights, anthem, tip. The season starts Tuesday.', 'Opening night is Tuesday. How do you start?', 'Six months of waiting. Tip is tomorrow.', 'The first one counts like the rest. Sure.'],
    x: ['Your phone\'s been buzzing since breakfast. {beat} is call number nine.', 'New shoes by the door. {beat} wants a quote before the lights come on.', 'The arena smells like fresh paint. {beat} has one question: "How good are you guys?"', 'You\'ve run this night in your head since June. {beat} is on the phone.'],
    o: [
      Y('Promise a win', 'Say it out loud', { fame: 1, trust: -2 }, '"We\'re winning it. Write that down." He writes it down.', { rep: [2, -1], then: ['opener_2', 'early', { said: 1 }] }),
      Y('Send {mom} two tickets', 'Row three, center', { morale: 1 }, 'She wears your jersey over a coat. She\'s early by two hours.', { rel: [['mom', 6, 'You flew her in for opening night.']], then: ['opener_2', 'early', { mom: 1 }] }),
      Y('Say nothing, sleep nine hours', 'Same as any night', { health: 2, fame: -1 }, 'Lights out at ten. The season can wait until morning.', { rep: [-1, 1] }),
    ],
  },
  critic: {
    room: 'studio', at: 'pre', w: 3, tag: 'Hot Take Hour', f: (L) => { const n = clubNet(L, L.team); return n >= 2.5 ? { say: 'in the Finals', hi: 1 } : n <= 1 ? { say: 'missing the playoffs', hi: 0 } : null; },
    t: ['{critic} has the <club> <say>', 'The preview show has the <club> <say>'],
    x: ['He pounded the desk for it. The desk has seen better takes.', 'Your cousin sent it to you. So did your dentist.', 'He said it with a straight face. The clip has been in your group chat all day.', 'Ten seconds of TV. {tm} has already played it on the locker room speaker.'],
    o: [
      Y('Tape it to your locker', 'Look at it every day', { morale: 1, health: -1 }, 'You tape it up at eye level. It stays there until April.', { then: ['critic_2', 'late', { tape: 1 }] }),
      Y('Call into his show', 'Say it to his face', { fame: 1, trust: -2 }, 'He didn\'t expect you to call. The switchboard melts.', { rep: [2, -2], rel: [['critic', -6, 'You called his show to argue.']], then: ['critic_2', 'late', { call: 1 }] }),
      Y('Don\'t watch it', 'It\'s only October', { trust: 1 }, 'You hear about it anyway. You shrug anyway.', { rep: [0, 1] }),
    ],
  },
  circled: {
    at: 'pre', w: 3, tag: 'Your phone', gap: 4, f: (L, F) => {
      const c = F.old && F.was && F.was.t !== L.team ? [F.old, 'The team you just left.'] : rivalOn(L) && L.rival.team !== L.team ? [L.rival.team, 'That\'s where {rival} plays.'] : F.champ && F.champ !== L.team ? [F.champ, 'That\'s the champs.'] : null;
      return c ? { opp: nick(c[0]), c: c[0], why: c[1] } : null;
    },
    t: ['The schedule is out. You see the <opp>.', 'You scroll straight to the <opp> game'],
    x: ['<why> You could circle it. You could also act like a grown man.', '<why> {tm} reads over your shoulder and starts to smile.'],
    o: [
      Y('Circle it in red', 'You want that one', { morale: 1, trust: -2 }, 'Red marker, two circles. It goes on the fridge.', { rep: [1, 0], then: ['circled_2', 'early mid late', { red: 1 }] }),
      Y('Buy the team dinner on it', 'Make it everybody\'s game', { trust: 1, cash: -0.02 }, 'Steaks for fifteen. Now it\'s everybody\'s game.', { rep: [0, 1], then: ['circled_2', 'early mid late', { team: 1 }] }),
      Y('One of eighty-two', 'Keep it moving', { trust: 1, morale: -1 }, 'You close the app. You already know the date by heart.'),
    ],
  },
  ringnight: {
    room: 'arena', at: 'pre', w: 12, gap: 1, tag: 'Center court', f: (L, F) => F.was && F.was.po === 'Champion' && F.was.t === L.team ? {} : null,
    t: ['Ring night. The banner goes up first.', 'They dim the lights for the banner'],
    x: ['The box is heavier than you thought. The other team has to stand there and watch.', 'Everybody gets a ring and ten seconds at the mic. It\'s your turn.'],
    o: [
      Y('"Let\'s get another one"', 'Say it to the building', { fame: 1, health: -1 }, 'The roof comes off. {gm} winces a little.', { rep: [2, 0] }),
      Y('Thank the ball boys by name', 'All six of them', { trust: 1 }, 'The equipment room gets the loudest cheer of the night.', { rep: [1, 2] }),
      Y('Put it on, then put it away', 'That was last year', { trust: 1, morale: -1 }, 'You look at it once. Then it goes in a drawer.', { rep: [-1, 2] }),
    ],
  },
  newkid: {
    at: 'pre', w: 5, gap: 2, tag: 'Locker room', f: (L, F) => F.was && F.was.t !== L.team ? { was: nick(F.was.t) } : null,
    t: ['First day as one of the <club>', 'Somebody else\'s locker, your name on it'],
    x: ['Nobody here knows your coffee order. {tvet} nods at the seat next to his.', 'You reach for the old <was> bag out of habit. {tvet} sees it.'],
    o: [
      Y('Take the seat', 'Start with the old head', { trust: 1 }, 'He tells you who\'s funny and who isn\'t. Good to know.', { rep: [0, 1] }),
      Y('Bring speakers', 'Win the room fast', { morale: 1, trust: -2 }, 'Half the room dances. The other half wants its quiet back.', { rep: [1, 0] }),
      Y('First in, last out', 'Let the work talk', { trust: 1, health: -2 }, 'By Friday the guard at the door knows your name.'),
    ],
  },
  camp: {
    at: 'pre', w: 4, tag: 'Training camp', f: (L) => roleOf(L).min < 24 && !L.season.injury ? { min: Math.round(roleOf(L).min) } : null,
    t: ['The depth chart has you at about <min> minutes', 'Last week of camp. The rotation isn\'t set.'],
    x: ['Two spots, four guys. {coach} says he hasn\'t decided. He\'s looking right at you.', 'Every drill is an audition. {coach} writes something down after your turn.'],
    o: [
      Y('Dive for everything', 'Leave skin on the floor', { trust: 1, health: -3 }, 'You leave with floor burn on both elbows. He saw it.', { then: ['minutes_2', 'mid', {}] }),
      Y('Ask him what he needs', 'Then do only that', { trust: 1 }, 'Corners and box-outs. So you do corners and box-outs.', { then: ['minutes_2', 'mid', { ask: 1 }] }),
      Y('Shoot your way in', 'Bet on the jumper', { morale: 3, trust: 1 }, 'You can\'t miss for three days. Hard to sit that.', { p: (L) => 0.3 + (L.rt.sho - 55) * 0.008, no: { fx: { morale: -2, trust: -2 }, s: 'Three for fourteen in the scrimmage. The pen moves again.' } }),
    ],
  },

  // ── what came of opening night ──
  opener_2: {
    then: 1, tag: 'Postgame', f: (L, F, d) => { const r = F.box[0]; if (!r || r[0] !== 1) return null; const n = r[4] >= 0 ? nightOf(r) : null; return n ? Object.assign(n, { key: d.said ? (n.won ? 'said' : 'ate') : (n.won ? 'momw' : 'moml') }) : null; },
    t: { said: ['You promised a win. You got one.', 'You called it'], ate: ['You promised a win. You lost.', 'About that promise'], momw: ['Opening night, and {mom} saw all of it', 'One night, one win, one proud mom'], moml: ['Opening night didn\'t go your way', 'Oh and one, with {mom} watching'] },
    x: { said: ['<p> points and a win over the <opp>. {beat} holds up his notebook and laughs.'], ate: ['<p> points in a loss to the <opp>. {beat} still has the quote. So does everybody.'],
      momw: ['<p> points in a win over the <opp>. She waits by the tunnel with your coat.'], moml: ['<p> points in a loss to the <opp>. She waits by the tunnel anyway.'] },
    o: {
      said: [Y('Do it again for Friday', 'Why stop now', { fame: 1, trust: -2 }, 'Now it\'s a bit. {gm} hates the bit.', { rep: [2, -1] }), Y('Say you got lucky', 'Cash out', { trust: 2 }, 'You quit while you\'re ahead. {gm} nods.', { rep: [0, 1] })],
      ate: [Y('Stand there and eat it', 'Answer every question', { trust: 1, morale: -2 }, 'Eleven minutes of questions. You answer all of them.', { rep: [1, 2] }), Y('Say it was one game', 'Which is true', { morale: 1, fame: -1 }, 'It is one game. The headline says otherwise.', { rep: [-1, -1] })],
      momw: [Y('Give her the game ball', 'She earned it', { morale: 1 }, 'She holds it in her lap the whole drive home.', { rel: [['mom', 5, 'You gave her the opening night ball.']] }), Y('Late dinner, just you two', 'Her pick', { morale: 1, health: 1 }, 'Pancakes at midnight. Her pick. It always was.', { rel: [['mom', 4]] })],
      moml: [Y('Let her say it\'s fine', 'She says it well', { morale: 1 }, '"It\'s one game, baby." Somehow it works every time.', { rel: [['mom', 4]] }), Y('Go shoot, she\'ll wait', 'She brought a book', { health: -1, trust: 1 }, 'You make two hundred. She\'s on chapter nine when you come out.')],
    },
  },
  critic_2: {
    room: 'studio', then: 1, tag: 'Hot Take Hour', f: (L, F, d) => { const said = d.k && d.k.hi, seed = L.season.seed; if (!seed) return null; const right = said ? seed <= 2 : seed > 10; if (said ? seed === 3 || seed === 4 : seed > 6 && seed <= 10) return null; return { seed: ordinal(seed), say: (d.k && d.k.say) || '', key: said ? (right ? 'hiright' : 'hiwrong') : (right ? 'loright' : 'lowrong') }; },
    t: { hiright: ['{critic} takes a victory lap'], hiwrong: ['{critic} wants his prediction back', 'So much for October'], loright: ['{critic} was right about you', '{critic} saw it coming'], lowrong: ['{critic} owes you one', 'Somebody check on {critic}', '{critic} would like to change his pick'] },
    x: { hiright: ['He had you <say>. You finished <seed>. He\'s wearing a <club> tie on air.'], hiwrong: ['He had you <say>. You finished <seed>. Now it\'s your fault.'],
      loright: ['He had you <say>. You finished <seed>. He plays the October clip twice.'], lowrong: ['He had you <say>. You finished <seed>. The October clip is everywhere.'] },
    o: {
      hiright: [Y('Wear a matching tie', 'Good TV', { fame: 1, trust: -1 }, 'Two ties, one desk. The internet makes it a shirt.', { rep: [2, 0], rel: [['critic', 8, 'You wore the tie.']] }), Y('Tell him to wait for June', 'Nothing\'s won', { trust: 1 }, '"Talk to me in June." He plays that one twice too.', { rep: [0, 1] })],
      hiwrong: [Y('Laugh about it with him', 'He\'s in on it', { morale: 1 }, 'He picks the bracket wrong too. You both know it.', { rel: [['critic', 5]] }), Y('Tell him to quit picking you', 'Bad luck, that guy', { fame: 1, morale: -1 }, 'He promises. He picks you again before you hang up.', { rep: [1, 0] })],
      loright: [Y('Admit it', 'He had it right', { morale: -2, trust: 1 }, '"He was right. Next year he won\'t be." Fair enough.', { rep: [1, 2] }), Y('Mute the show', 'Peace and quiet', { morale: 1, fame: -1 }, 'Muted. Your phone gets a lot quieter.')],
      lowrong: [Y('Mail him the clip', 'Framed', { fame: 1, trust: -1 }, 'He hangs it behind the desk. It\'s on TV every night now.', { rep: [2, 0], rel: [['critic', 6, 'You mailed him his own bad take.']] }), Y('Say nothing at all', 'The standings said it', { trust: 1, morale: 1 }, 'You never bring it up. That bothers him more.', { rep: [0, 2] })],
    },
  },
  circled_2: {
    then: 1, night: 1, tag: 'Tunnel', f: (L, F, d) => { const r = d.k && nightAgainst(F, d.k.c); return r ? Object.assign(nightOf(r), { key: d.team ? 'team' : 'red' }) : null; },
    t: { red: ['The game you circled is here', 'Red marker night: the <opp>', 'You\'ve been waiting on the <opp>'], team: ['The <opp>. Fifteen steaks later.', 'The whole team circled this one'] },
    x: { red: ['Fourth quarter, and it\'s close. You\'ve been thinking about this one since the schedule came out.', 'You\'ve got chalk on your hands and a plan. It\'s close, and it\'s late.', 'You barely slept. It\'s the fourth, it\'s tight, and everybody knows.'], team: ['Nobody left early. Nobody wants the dinner to be for nothing. It\'s close.', 'Fourth quarter, and it\'s close. {tm} points at you, then at the floor.'] },
    o: {
      red: [Y('Take the last possession', 'You circled it. Go get it.', {}, 'You wave everybody off. It\'s yours.', { play: 'o' }), Y('Guard their best man', 'Win it on that end', {}, 'You tell {coach} you\'ve got him. Nobody argues.', { play: 'd' }), Y('Play it like any game', 'Cool head', { trust: 1 }, { W: '<p> points and a win. Quiet handshake, quiet bus.', L: '<p> points and a loss. You wash the red off the fridge.' }, { won: 1 })],
      team: [Y('Get everybody a touch', 'It\'s their game too', { trust: 1 }, { W: 'Five guys touch it on the last trip. A win. Steaks again.', L: 'Five guys touch it on the last trip. A loss. No steaks.' }, { won: 1, rep: [0, 1] }), Y('Take it yourself', 'You paid for dinner', {}, 'They clear out. Dinner had a price.', { play: 'o' })],
    },
  },

  // ── nights: a game you really played ──
  rival: {
    at: 'early mid late', w: 5, night: 1, tag: 'Tunnel', f: (L, F) => rivalOn(L) && L.rival.team !== L.team ? nightOf(nightAgainst(F, L.rival.team)) : null,
    t: ['{rival} is across the floor tonight', 'The <opp> in town, and {rival} with them', 'You and {rival}, one more time'],
    when: (L, k) => k.at === 'vs' ? null : ['{rival} gets you in his building tonight', '{rival} is across the floor tonight', 'You and {rival}, one more time'],
    x: ['He\'s got new shoes and the same smirk. {tm} says let it go. You won\'t.', 'They put your two faces on the ticket. You kept one.', 'Same draft, same questions ever since. He finds you in the tunnel. "You ready?"', 'He went in your draft. People have compared you two every week since.', '{pbp} has been hyping this one for a week. {rival} pretends he hasn\'t heard.'],
    o: [
      Y('Ask for him on defense', 'You want the matchup', {}, 'You pick him up at half court. It\'s close, and it\'s you two.', { play: 'd', rel: [['rival', -3]], then: ['rematch', 'mid late', {}] }),
      Y('Go right at him', 'Let everybody see it', {}, 'You call for the ball and clear a side. He\'s waiting.', { play: 'o', rel: [['rival', -3]], then: ['rematch', 'mid late', {}] }),
      Y('Dap him up and play', 'It\'s just a game', { trust: 1, morale: 1 }, { W: '<p> points and a win. He says he\'ll see you next time.', L: '<p> points and a loss. He says it first: "Next time."' }, { won: 1, rel: [['rival', 6]], then: ['rematch', 'mid late', { dap: 1 }] }),
    ],
  },
  rematch: {
    then: 1, night: 1, tag: 'Center court', f: (L, F, d) => { if (!rivalOn(L) || L.rival.team === L.team) return null; const r = nightAgainst(F, L.rival.team); if (!r) return null; const first = d.k && d.k.won != null ? d.k.won : null; if (first == null) return null; return Object.assign(nightOf(r), { key: first ? 'lead' : 'owe', p0: d.k.p }); },
    t: { lead: ['{rival} again. You got the last one.', 'Round two with {rival}. You\'re up one.', '{rival} wants the last one back', 'You beat him once. {rival} remembers.'], owe: ['{rival} again. He got the last one.', 'Round two with {rival}. He\'s up one.', 'You owe {rival} one', '{rival} hasn\'t stopped smiling since last time'] },
    x: { lead: ['He didn\'t shake hands at the tip. He hasn\'t blinked much either. It\'s tight late.', 'He\'s been waiting on this since you beat the <opp> earlier this year. It\'s tight late.', 'You had <p0> points and the win last time. He remembers both. It\'s tight late.'], owe: ['He told somebody he owns you. It got back to you. It\'s tight late.', 'You\'ve watched that last one four times. It\'s tight late.', 'The <opp> got you earlier this year. It\'s tight late, and you want it back.'] },
    o: {
      lead: [Y('End it yourself', 'Again', {}, 'You want the ball. He wants you to have it.', { play: 'o' }), Y('Take him on the last stop', 'Shut the door', {}, 'You point at him. He points back.', { play: 'd' }), Y('Trust the group', 'It worked last time', { trust: 1 }, { W: 'You got him again. He owes you dinner.', L: 'A loss. He got one back. The summer will argue about it.' }, { won: 1 })],
      owe: [Y('Get this one back', 'Give me the ball', {}, 'You wave off the screen. Him and you.', { play: 'o' }), Y('Make him earn it', 'Every dribble', {}, 'Full court, all night, and now one more.', { play: 'd' }), Y('Talk to him, not the ref', 'Let him feel you', { morale: 1, trust: -1 }, { W: '<p> points and a win. You got one back. He nods.', L: 'He gets you again. You don\'t sleep much.' }, { won: 1, rep: [1, -1] })],
    },
  },
  reunion: {
    room: 'arena', at: 'early mid late', w: 6, gap: 3, night: 1, tag: 'Visitors\' tunnel', f: (L, F) => { const r = F.old && F.was.t === F.old ? nightAgainst(F, F.old) : null; return r ? nightOf(r) : null; },
    t: ['Your old team tonight: the <opp>', 'The <opp>. You know every play they run.'],
    x: ['They run a video for you. You\'re not sure where to look.', 'The equipment guy hugs you. Then the game starts, and nobody hugs anybody.'],
    o: [
      Y('Show them what they lost', 'It\'s personal', {}, 'It\'s late, it\'s close, and you want it bad.', { play: 'o', rep: [1, -1] }),
      Y('Wave to the crowd', 'They were good to you', { morale: 1, fame: 1, trust: -1 }, { W: 'They stand for you. Then you beat them by the end. <p> points.', L: 'They stand for you. Then they beat you. <p> points.' }, { won: 1, rep: [2, 1] }),
      Y('Tell {coach} their plays', 'You still know them', { trust: 1, morale: -1 }, { W: 'You call out three sets before they run them. A win.', L: 'They changed everything. Of course they did. A loss.' }, { won: 1, rep: [-1, 1] }),
    ],
  },
  champs: {
    at: 'early mid late', w: 3, gap: 3, night: 1, tag: 'Shootaround', f: (L, F) => F.champ && F.champ !== L.team ? nightOf(nightAgainst(F, F.champ)) : null,
    t: ['The champs are next: the <opp>', 'The <opp> still walk like champs', 'Tonight you find out: the <opp>', 'The banner in the other gym is new'],
    x: ['Their banner is hanging right over the visitors\' bench. That\'s not an accident.', 'Everybody plays them like it\'s June. They\'re used to it. Are you?', 'National TV. Nobody on that side has looked at you once.', '{coach} wrote the <opp> on the board. Nothing under it.'],
    o: [
      Y('Ask for the big minutes', 'You want to be measured', {}, 'You\'re still out there late, and it\'s still a game.', { play: 'o' }),
      Y('Take their best scorer', 'Measure him instead', {}, 'You\'ve got him. All night, and on the last trip.', { play: 'd' }),
      Y('Watch how they do it', 'Learn something', { trust: 1 }, { W: 'You learn they can be beat. <p> points and a win.', L: 'You learn they never rush. <p> points and a loss.' }, { won: 1 }),
    ],
  },
  hometown: {
    at: 'early mid late', w: 5, gap: 3, night: 1, tag: 'Will call', f: (L, F) => { const c = homeClub(L), r = c && c !== L.team ? F.mine.filter((x) => x[1] === c && !x[2]).pop() : null; return r ? nightOf(r) : null; },
    t: ['Back home to play the <opp>', 'Forty ticket requests. It\'s home.'],
    x: ['Your third grade teacher wants four seats. {cousin} wants nine.', 'You know the way to this building without a map. Everybody you know is in it.'],
    o: [
      Y('Buy everybody a seat', 'All forty of them', { morale: 1, cash: -0.05, health: -1 }, { W: 'The whole upper corner is yours. <p> points and a win.', L: 'The whole upper corner is yours. <p> points and a loss.' }, { won: 1, rep: [1, 1], rel: [['mom', 3], ['cousin', 4]] }),
      Y('Family only', 'Four seats, no more', { trust: 1, morale: 1 }, { W: 'Four seats, four hugs, one win. Clean night.', L: 'Four seats, four hugs, one loss. Clean night anyway.' }, { won: 1, rel: [['cousin', -4, 'You said no to tickets.']] }),
      Y('Put on a show for them', 'They came to see you', {}, 'You\'ve hit a thousand of these three miles from here.', { play: 'o', rep: [1, 0] }),
    ],
  },
  bignight: {
    at: 'early mid late', w: 4, gap: 2, tag: 'Postgame', f: (L, F) => F.best && F.mine.length >= 10 && F.best[4] >= 22 && F.best[4] >= F.avg + 11 ? nightOf(F.best) : null,
    t: ['<p> on the <opp>. Who gets the ball?', 'You just dropped <p>', '<p> points, and they saved you the game ball'],
    x: ['The rim looked like a swimming pool. {beat} asks how. You shrug.', '{tm} hits you with a water cooler. Your ears are still ringing.', 'You didn\'t feel a single one leave your hand. Now there\'s a crowd at your locker.'],
    o: [
      Y('Give the ball to {trook}', 'He threw half the passes', { trust: 1 }, 'He tries to give it back. You don\'t let him.', { rep: [0, 2] }),
      Y('Keep it for the shelf', 'You earned it', { morale: 1, trust: -1 }, 'Black marker, a big <p>. It goes on the top shelf.', { rep: [1, -1] }),
      Y('Give it to a kid', 'Second row, crying', { fame: 1, health: -1 }, 'He won\'t put it down. His dad is crying too.', { rep: [2, 1] }),
    ],
  },
  stinker: {
    at: 'early mid late', w: 4, gap: 2, tag: 'Training room', f: (L, F) => F.min >= 24 && F.worst && F.mine.length >= 10 && F.avg >= 12 && F.worst[4] <= F.avg * 0.5 ? nightOf(F.worst) : null,
    t: ['<p> points against the <opp>. That happened.', 'One you\'d like back: <p> on the <opp>'],
    x: ['Airball, front rim, airball. The kid behind the basket offered you a tip.', 'Everything was short. {tm} says "flush it." The internet hasn\'t flushed it.', 'You couldn\'t have hit the ocean from the beach. {beat} is waiting outside.'],
    o: [
      Y('Watch every miss', 'All of them, twice', { trust: 1, morale: -2 }, 'Your feet were late. All night, late. Fixable.'),
      Y('Burn the shoes', 'Bad shoes', { morale: 1, trust: -2 }, 'In a trash can, in the lot, with {tm} filming. It helps.', { rep: [1, -1] }),
      Y('Shoot until it goes in', 'Lights off at one', { health: -3, morale: 1, trust: 1 }, 'The janitor rebounds for you. He has opinions about your elbow.'),
    ],
  },

  // ── how you're going ──
  cold: {
    at: 'early mid', w: 9, gap: 2, tag: 'Practice gym', f: (L, F) => F.last6 != null && F.rest != null && F.rest >= 9 && F.last6 <= F.rest * 0.78 ? { last: F.last6, rest: F.rest } : null,
    t: ['<last> a night for two weeks. Where\'d it go?', 'Your shot left without saying goodbye'],
    x: ['You were at <rest> before that. Every miss looks the same.', '<last> a night over your last six. It was <rest>. {coach} hasn\'t said a word, which is worse.'],
    o: [
      Y('Stay late every night', 'Reps fix it', { health: -3, trust: 1 }, 'Three hundred makes, every night. The lights go off around you.', { then: ['cold_2', 'mid late', { how: 'late' }] }),
      Y('Ask for easy ones', 'Layups first', { trust: 1, morale: -1 }, 'He draws up two cuts just for you. Something to build on.', { then: ['cold_2', 'mid late', { how: 'easy' }] }),
      Y('Change nothing', 'Shooters shoot', { morale: 1, trust: -2 }, 'Next one\'s going in. That\'s the whole plan.', { rep: [1, 0], then: ['cold_2', 'mid late', { how: 'same' }] }),
    ],
  },
  cold_2: {
    then: 1, tag: 'Practice gym', f: (L, F, d) => F.mine.length >= 10 ? { now: F.avg, was: d.k.last, key: upDown(F.avg, d.k.last, 2.5) === 'up' ? (d.how || 'same') : 'still' } : null,
    t: { late: ['The late nights worked'], easy: ['The layups woke everything up'], same: ['You changed nothing. It came back.'], still: ['Still looking for that shot'] },
    x: { late: ['<was> a night at the bottom. <now> since. The janitor wants credit.'], easy: ['<was> a night at the bottom. <now> since. The whole bench takes a bow.'], same: ['<was> a night at the bottom. <now> since. You knew it, mostly.'], still: ['It was <was> a night when it went bad. It\'s <now> since. Not there yet.'] },
    o: {
      late: [Y('Keep the late nights', 'Don\'t stop now', { trust: 1, health: -2 }, 'Same gym, same time. You bring the janitor dinner.'), Y('Get some sleep', 'The work\'s done', { health: 2 }, 'Nine hours. You forgot what that was like.')],
      easy: [Y('Thank him in the paper', 'Give him the credit', { trust: 1 }, 'He pretends not to have read it. He\'s read it.', { rep: [0, 1] }), Y('Ask for the hard ones now', 'You\'re back', { morale: 1, trust: -1 }, 'He laughs. Then he draws you a hard one.')],
      same: [Y('"Never worried"', 'You were a little', { fame: 1, morale: 1, trust: -1 }, 'You say it with a straight face. {tm} coughs.', { rep: [1, 0] }), Y('Admit you were worried', 'It\'s over now', { trust: 1, morale: 1 }, '{tvet} says he once missed for a month. A whole month.', { rep: [0, 1] })],
      still: [Y('See somebody about it', 'It\'s in your head', { morale: 2, cash: -0.05 }, 'A nice office, a good chair. You talk about your free throws.'), Y('Help in other ways', 'Screens, stops, talk', { trust: 1, morale: -2 }, 'You take two charges on Tuesday. The bench loves it.', { rep: [0, 1] })],
    },
  },
  hot: {
    at: 'early mid', w: 8, gap: 2, tag: 'Postgame', f: (L, F) => F.last6 != null && F.rest != null && F.last6 >= 14 && F.last6 >= F.rest * 1.22 ? { last: F.last6, rest: F.rest } : null,
    t: ['<last> a night for two weeks. What now?', 'Everything\'s going in lately'],
    x: ['It was <rest> before that. You haven\'t changed your socks and you won\'t.', '<last> a night over your last six. Kids in the lower bowl are counting out loud.'],
    o: [
      Y('Ask for more plays', 'Feed the hot hand', { morale: 1, trust: -2 }, '{coach} looks at the sheet. Then he gives you two more.', { rep: [1, -1], then: ['hot_2', 'mid late', { how: 'more' }] }),
      Y('Find the open man', 'They\'re all watching you', { trust: 2 }, 'Two men on you means one man open. {tm} says thanks.', { rep: [0, 1], then: ['hot_2', 'mid late', { how: 'pass' }] }),
      Y('Don\'t talk about it', 'Don\'t you dare', { morale: 1, fame: -1 }, 'Nobody says a word. {tvet} moves your chair back exactly where it was.', { then: ['hot_2', 'mid late', { how: 'hush' }] }),
    ],
  },
  hot_2: {
    then: 1, tag: 'Locker room', f: (L, F, d) => F.mine.length >= 10 ? { now: F.avg, was: d.k.last, key: F.avg >= (d.k.last + d.k.rest) / 2 ? 'kept' : 'gone' } : null,
    t: { kept: ['It wasn\'t a hot streak. It\'s just you.'], gone: ['The hot hand cooled off'] },
    x: { kept: ['<was> a night back then. <now> since. {beat} has stopped calling it a run.'], gone: ['<was> a night back then. <now> since. That\'s how it goes.'] },
    o: {
      kept: [Y('Ask for the ball late', 'You\'re that guy now', { fame: 1, trust: -1 }, 'It turns out that was already the plan.', { rep: [1, 0] }), Y('Keep the same socks', 'Not worth the risk', { morale: 1 }, 'You\'ve been asked nicely. Twice.')],
      gone: [Y('Go back to the film', 'What was different', { trust: 1 }, 'You were patient then. You write it on your hand.'), Y('Enjoy that you had it', 'Some guys never do', { morale: 1, fame: -1 }, 'It\'s a long year. You\'ll have another one.')],
    },
  },
  skid: {
    room: 'locker', at: 'early mid', w: 8, gap: 2, tag: 'Locker room', f: (L, F) => F.run <= -4 ? { n: wordNum(-F.run).toLowerCase(), N: wordNum(-F.run) } : null,
    t: ['<N> straight losses. Somebody has to talk.', 'You\'ve lost <n> in a row'],
    x: ['Nobody\'s touched the food. The coaches are in the hall, waiting.', 'The bus was silent. The plane was silent. Now the room is.'],
    o: [
      Y('Shut the door and talk', 'Players only', { trust: 2, morale: -1 }, 'Twenty minutes. Some of it loud. Everybody stays.', { rep: [0, 1], then: ['skid_2', 'mid late', { how: 'talk' }] }),
      Y('Book bowling', 'Nobody say basketball', { morale: 1, trust: -2 }, '{trook} bowls a 71. First laugh in two weeks.', { then: ['skid_2', 'mid late', { how: 'bowl' }] }),
      Y('Leave it to {tvet}', 'He\'s seen worse', { trust: -1, health: 1 }, 'He says nine words. They\'re good ones.'),
    ],
  },
  skid_2: {
    then: 1, tag: 'Locker room', f: (L, F, d) => ({ w: F.w, l: F.l, key: F.w > F.l ? (d.how === 'bowl' ? 'bowl' : 'talk') : 'bad' }),
    t: { talk: ['The meeting worked'], bowl: ['Bowling saved the season, says {trook}'], bad: ['The skid never really ended'] },
    x: { talk: ['<w>-<l> since you shut that door. Nobody will say what was said.'], bowl: ['<w>-<l> since the lanes. He wants it on the schedule every month.'], bad: ['<w>-<l> since. You\'ve run out of speeches.'] },
    o: {
      talk: [Y('Keep it between you', 'That\'s the point', { trust: 2 }, '{beat} asks four ways. You smile four ways.', { rep: [-1, 2] }), Y('Tell {beat} the short version', 'It\'s a good story', { fame: 1, trust: -2 }, 'It\'s a good story. {tvet} would\'ve kept it.', { rep: [2, -1], rel: [['beat', 6]] })],
      bowl: [Y('Buy team shirts', 'With his 71 on the back', { morale: 1, cash: -0.02 }, 'Everybody wears one. He wears two.', { rep: [1, 0] }), Y('Book it again', 'Don\'t mess with it', { morale: 1, trust: 1 }, 'He bowls a 74. The whole alley stands up.')],
      bad: [Y('Say sorry to the fans', 'They keep showing up', { fame: 1, morale: -1 }, 'You mean it. Upper deck, last row, they clap.', { rep: [2, 1] }), Y('Play for next year', 'Try things', { trust: 1, morale: 1 }, 'You work on the left hand in real games. Why not.')],
    },
  },
  roll: {
    at: 'early mid', w: 6, gap: 2, tag: 'Team plane', f: (L, F) => F.run >= 5 ? { n: wordNum(F.run).toLowerCase(), N: wordNum(F.run) } : null,
    t: ['<N> in a row. Nobody change anything.', 'You\'ve won <n> straight'],
    x: ['Same seats, same playlist, every flight. {tm} hasn\'t shaved.', 'The city honks at you now. The good kind of honk.'],
    o: [
      Y('Grow the beard too', 'Solidarity', { morale: 1, fame: 1, trust: -1 }, 'It comes in patchy. Nobody\'s allowed to laugh until you lose.', { rep: [1, 0] }),
      Y('Skip the party tonight', 'Keep it going', { trust: 1, morale: -1 }, 'You\'re in bed by eleven. {gm} hears about it.', { rep: [0, 1] }),
      Y('Buy a round for the city', 'One bar, one hour', { fame: 1, cash: -0.05, health: -1 }, 'One hour, one bar, one very long line.', { rep: [2, 0] }),
    ],
  },
  dnp: {
    at: 'early mid', w: 7, gap: 2, tag: 'Last seat', f: (L, F) => F.min < 16 && F.min >= 2 && !(L.contract && L.contract.tw) ? { min: Math.round(F.min) } : null,
    t: ['About <min> minutes a night. You feel every one.', 'You\'re the loudest guy on the bench'],
    x: ['You know the ushers by name. {coach} walks past twice without looking.', 'Your warmups are the best part of your night. A kid behind you asks if you play.'],
    o: [
      Y('Knock on the office door', 'Ask what it takes', { trust: 1, morale: 1 }, '{coach} tells you to be ready. You\'ve been ready since October.', { p: 0.55, no: { fx: { trust: -2 }, s: '{coach} is on the phone. He stays on the phone.' }, then: ['minutes_2', 'mid late', { ask: 1 }] }),
      Y('Win every practice', 'Make it hard on him', { trust: 2, health: -2 }, 'You guard the starters like it\'s June. They complain. Good.', { then: ['minutes_2', 'mid late', {}] }),
      Y('Own the towel wave', 'Best bench in the league', { fame: 1, morale: 1, trust: -1 }, 'You\'re a clip now. Your mom sends it to you.', { rep: [2, 0] }),
    ],
  },
  minutes_2: {
    then: 1, tag: 'Coach\'s office', f: (L, F, d) => { const was = d.min, now = Math.round(F.min); if (was == null) return null; const k = upDown(now, was, 2); return { now, was, key: k === 'up' ? 'up' : 'flat' }; },
    t: { up: ['He\'s playing you more', 'About <now> minutes now. Up from <was>.'], flat: ['Still waiting on those minutes', 'Same seat, same minutes'] },
    x: { up: ['From about <was> minutes to <now>. {coach} hasn\'t said why. He doesn\'t have to.'], flat: ['About <was> minutes back then, about <now> today. {coach} says to keep at it.'] },
    o: {
      up: [Y('Say thanks and shut up', 'Don\'t jinx it', { trust: 2 }, 'He grunts. That\'s a love letter from him.'), Y('Ask for the last ten', 'Why not', { morale: 1, trust: -2 }, 'He laughs out loud. It\'s the first time you\'ve heard it.', { rep: [1, 0] })],
      flat: [Y('Keep showing up early', 'He\'ll run out of excuses', { trust: 2, health: -2 }, 'First car in the lot again. The guard waves you in.'), Y('Have {agent} call upstairs', 'Make some noise', { morale: 1, trust: -2 }, '{agent} makes the call. Your phone is warm by lunch.', { rel: [['gm', -4], ['agent', 4]] })],
    },
  },
  hurt: {
    at: 'early mid late', w: 12, gap: 2, tag: 'The bench', f: (L, F) => F.hurt >= 8 ? { n: F.hurt } : null,
    t: ['<n> games in a suit. What do you do?', 'You\'ve watched <n> games you should\'ve played'],
    x: ['You\'ve got a great seat and nothing to do. {trainer} says be patient.', 'The suits are nice. You hate the suits. {trainer} says soon.'],
    o: [
      Y('Coach {trook} up', 'You see it all from here', { trust: 3 }, 'You tell him where the help comes from. He starts beating it.', { rep: [0, 2] }),
      Y('Stay home and heal', 'Ice, sleep, repeat', { health: 4, trust: -2, morale: -1 }, 'Two weeks on the couch. Your body likes it. You don\'t.'),
      Y('Sneak in a workout', 'Just a few jumpers', { morale: 2, health: 1 }, 'Just a few. {trainer} sees the sweat and lets it go.', { p: 0.5, no: { fx: { health: -4, trust: -1 }, s: '{trainer} catches you. It sets you back a few days.' } }),
    ],
  },

  // ── weeks every season has: before Christmas ──
  firstbucket: {
    at: 'early', w: 20, tag: 'Your hotel room', f: (L, F) => { const r = F.rookie ? F.mine.find((x) => x[4] > 0) : null; return r ? nightOf(r) : null; },
    t: ['Your first NBA points are in the books'],
    x: ['You had <p> against the <opp>. {tvet} saved you the ball.'],
    o: [
      Y('Mail it to {mom}', 'She\'ll know where it goes', { morale: 1 }, 'It goes on the TV. Right on top of the TV.', { rel: [['mom', 8, 'You mailed her the ball from your first points.']] }),
      Y('Sleep with it', 'Nobody has to know', { morale: 1, health: 1, fame: -1 }, 'Best night\'s sleep of the year.'),
      Y('Get every teammate to sign it', 'All fifteen', { trust: 1, morale: 1 }, 'Fifteen names. {tvet} writes "calm down" under his.', { rep: [0, 1] }),
    ],
  },
  road: {
    at: 'early mid', w: 3, tag: 'Team plane', f: (L, F) => F.roadW + F.roadL >= 10 ? { w: F.roadW, l: F.roadL } : null,
    t: ['Long road trip. <w>-<l> away from home lately.', 'You forget which city this is', 'Bag\'s packed. It\'s always packed.', 'Another week of hotel pillows'],
    x: ['The plane smells like tape and wings. {tm} is dealing cards in the back.', '<w>-<l> in other people\'s buildings lately. You packed one sock.', '<w>-<l> on the road this stretch. Your room key doesn\'t work. It\'s for the last hotel.'],
    o: [
      Y('Sit in on the card game', 'Bring small bills', { trust: 1, cash: -0.02 }, 'You lose to {tm}, then to {trook}. The room gets a little closer.', { then: ['road_2', 'mid late', { how: 'cards' }] }),
      Y('Headphones and sleep', 'Protect the legs', { health: 3, trust: -1 }, 'You wake up on the runway. You couldn\'t say which one.', { then: ['road_2', 'mid late', { how: 'sleep' }] }),
      Y('Find the best diner', 'Every city has one', { morale: 1, health: -1 }, 'Pie at midnight. You start keeping a list.', { then: ['road_2', 'mid late', { how: 'pie' }] }),
    ],
  },
  road_2: {
    then: 1, tag: 'Team bus', f: (L, F, d) => F.roadW + F.roadL >= 10 ? { w: F.roadW, l: F.roadL, key: F.roadW >= F.roadL ? 'good' : 'bad' } : null,
    t: { good: ['You figured out the road', '<w>-<l> on the road since that trip', 'Other people\'s gyms feel fine now'], bad: ['The road still isn\'t kind', '<w>-<l> on the road since that trip', 'Another city, another long bus ride'] },
    x: { good: ['<w>-<l> away from home since that long trip. The bus sounds different now.', '<w>-<l> in other gyms since then. {tm} has started waving at the boos.'], bad: ['<w>-<l> away from home since that long trip. Even the bus driver sighs.', '<w>-<l> in other gyms since then. The room service guy knows your name.'] },
    o: {
      good: [Y('Run the same trip back', 'Whatever you did, do that', { morale: 1, trust: 1 }, 'Same seat, same snack, same song. Nobody laughs.'), Y('Tip the bus driver', 'He\'s part of this', { morale: 1, cash: -0.02 }, 'He honks the horn all the way out of the lot.', { rep: [0, 1] })],
      bad: [Y('Call a road-only practice', 'In a high school gym', { trust: 1, health: -2 }, 'A high school gym, a crooked rim, ninety good minutes.', { rep: [0, 1] }), Y('Fly {partner} out', 'Something from home', { morale: 1, trust: -1 }, 'One dinner that isn\'t room service. You feel human.', { need: 'pair', rel: [['partner', 5]] }), Y('Call home every night', 'Hear a real voice', { morale: 1 }, '{mom} puts you on speaker. The dog barks at you.', { rel: [['mom', 4]] })],
    },
  },
  holiday: {
    at: 'early', w: 3, gap: 4, tag: 'Hotel ballroom', f: () => ({}),
    t: ['Thanksgiving on the road', 'Turkey day, room 1214'],
    x: ['You can smell somebody else\'s turkey through the vents.', 'The game\'s tomorrow. Today it\'s just a hotel and a parade on TV.', 'Everybody\'s family is somewhere else. The hotel has one pie left.', '{trook} has never missed one at home. He\'s pretending he\'s fine.'],
    o: [
      Y('Host the whole team', 'Rent the ballroom', { trust: 1, cash: -0.05, health: -1 }, 'Fifteen guys, one long table. {tvet} says grace. It\'s good.', { rep: [0, 2] }),
      Y('Call {mom} and eat with her', 'Two plates, one screen', { morale: 1 }, 'She props the phone against the gravy. You eat together.', { rel: [['mom', 6]] }),
      Y('Shoot in an empty gym', 'Best day for it', { health: -2, trust: 1, morale: 1 }, 'Just you and the hum of the lights. You kind of love it.'),
    ],
  },
  backtoback: {
    at: 'early mid', w: 2, gap: 4, tag: 'Loading dock', f: (L, F) => F.min >= 22 ? { min: Math.round(F.min) } : null,
    t: ['Landed at three. Tip is at seven.', 'Second night of a back-to-back'],
    x: ['Different city, same shorts. {trainer} is already unrolling the tape.', 'The bus has the lights off. Nobody has said a word since the airport.', 'Your legs feel like somebody else\'s. {trainer} has a table open and a look.', 'About <min> minutes last night. {trainer} asks how you are and doesn\'t believe you.'],
    o: [
      Y('Play. People paid.', 'Somebody\'s only game', { fame: 1, trust: 1, health: -3 }, 'A kid in the corner has your jersey on. That\'s who it\'s for.', { rep: [2, 1] }),
      Y('Get on the table', 'Listen to {trainer:first}', { health: 3, fame: -1, trust: -1 }, 'An hour of needles. You feel new. New-ish.', { rel: [['trainer', 5]] }),
      Y('Three coffees', 'It\'s not science', { morale: 1 }, 'You talk very fast on defense. It sort of works.', { p: 0.6, no: { fx: { health: -2, morale: -1 }, s: 'You\'re up until five. You count the ceiling tiles.' } }),
    ],
  },
  snowed: {
    at: 'early mid', w: 2, gap: 5, tag: 'Airport, gate 9', f: () => ({}),
    t: ['Snowed in. Nobody\'s flying tonight.', 'The plane isn\'t going anywhere'],
    x: ['Fourteen inches on the wings. {tm} is asleep across four chairs.', 'The pilot says maybe midnight. The pilot does not sound sure.', 'Fifteen big men, one small gate. The vending machine is already empty.', 'The board says delayed. The window says never.'],
    o: [
      Y('Order forty pizzas', 'For the whole gate', { fame: 1, cash: -0.02, health: -1 }, 'Strangers toast you with garlic bread. Somebody films it.', { rep: [2, 1] }),
      Y('Start a card table', 'Suitcase for a table', { trust: 1, morale: 1, health: -1 }, 'It goes until four. {tvet} wins everything and buys breakfast.'),
      Y('Sleep on the floor', 'You\'ve had worse', { health: 1, morale: -1 }, 'Your bag is a fine pillow. Your neck disagrees by Thursday.'),
    ],
  },

  // ── the break ──
  deadline: {
    at: 'mid', w: 3, tag: 'Your phone', f: (L) => L.pending.some((c) => c.id === 'deadline') || L.flags.tradeAsk ? null : {},
    t: ['3:01 p.m. You\'re still one of the <club>.', 'Deadline day. The phone finally stops.', 'The deadline passes. You\'re still here.', 'Nobody traded you today'],
    x: ['{tm} hugs you for no reason. You both know the reason.', 'The TV in the lounge finally goes back to cartoons.', 'You told everybody you weren\'t nervous. You checked it forty times.', '{agent} texts a thumbs up at 3:01. You didn\'t know you were holding your breath.'],
    o: [
      Y('Call {gm} and say thanks', 'He could\'ve moved you', { trust: 1 }, 'He says it was never close. He pauses first, though.', { rel: [['gm', 6, 'You called to say thanks at the deadline.']] }),
      Y('Ask {agent} who called', 'You want to know', { morale: 1, trust: -1 }, '"Two teams." Which two? "Two good ones."', { p: 0.6, no: { fx: { morale: -2 }, s: '"Nobody." He says it gently. It doesn\'t help.' }, rel: [['agent', 2]] }),
      Y('Unpack the last box', 'You live here now', { morale: 1, fame: -1 }, 'It\'s been taped since you moved in. It\'s all shoes.'),
    ],
  },
  breakweek: {
    at: 'mid', w: 4, end: 1, tag: 'Your calendar', f: (L) => L.season.allstar ? null : {},
    t: ['All-Star break. Five days off. Where to?', 'Everybody\'s phone has a beach on it', 'The break\'s here. So is your couch.', 'Five days, no games. Now what?'],
    x: ['{tm} is already in sandals. Your bag is still sitting there, empty.', 'No games, no film, no bus. You\'re not sure what your hands are for.', 'The league goes quiet. Your body would like to discuss some things.', 'You\'re not in the game. You\'re also not in a gym, unless you want to be.'],
    o: [
      Y('A beach, no phone', 'Not one jumper', { morale: 1, health: 1, trust: -2 }, 'You read half a book. It had a cover and everything.', { then: ['fresh_2', 'late', { how: 'beach' }] }),
      Y('Home to {mom}\'s couch', 'She\'s already cooking', { morale: 1, health: -1 }, 'You sleep in your old bed. Your feet hang off by a foot.', { rel: [['mom', 7, 'You came home for the break.']] }),
      Y('Stay and work', 'The gym\'s empty', { trust: 2, health: -3, morale: 1 }, 'Five days, just you and a ball machine named Doris.', { then: ['fresh_2', 'late', { how: 'gym' }] }),
    ],
  },
  fresh_2: {
    then: 1, tag: 'Film room', f: (L, F, d) => F.mine.length >= 12 && d.avg ? { now: F.avg, was: d.avg, key: (d.how || 'gym') + (F.avg >= d.avg ? 'up' : 'dn') } : null,
    t: { beachup: ['Maybe the beach was the right call', 'You came back from the break lighter', '<now> a night since the beach'], beachdn: ['People are asking about the beach', 'You left something on that beach', '<now> a night since the beach. Hm.'], gymup: ['Doris the ball machine gets an assist', 'The empty gym paid off', '<now> a night since you skipped the beach'], gymdn: ['You worked the whole break. It\'s not showing.', 'Doris is worried about you', 'No beach, no bounce'] },
    x: { beachup: ['<was> a night before the break. <now> after. You look rested because you are.'], beachdn: ['<was> a night before the break. <now> after. {beat} has found the photo.'], gymup: ['<was> a night before the break. <now> after. The empty gym paid you back.'], gymdn: ['<was> a night before the break. <now> after. Your legs never got a day off.'] },
    o: {
      beachup: [Y('Tell the young guys to rest', 'It\'s a skill', { trust: 1, morale: 1 }, '{trook} books a flight before you finish the sentence.'), Y('Take full credit', 'You planned this', { fame: 1, trust: -1 }, '"It was a training trip." Nobody believes you. Nobody cares.', { rep: [1, 0] })],
      beachdn: [Y('Own the photo', 'Good hat, too', { morale: -1, fame: 1 }, '"It\'s a good hat." The hat sells out.', { rep: [1, 1] }), Y('Stay late this week', 'Make it go away', { health: -2, trust: 1 }, 'Three late nights. The photo stops coming up.')],
      gymup: [Y('Buy Doris a bow', 'She\'s earned it', { morale: 1 }, 'A red one. The equipment guy says it\'s staying on.', { rep: [1, 0] }), Y('Show {trook} the drill', 'Pass it on', { trust: 1, morale: -1 }, 'He misses forty straight. So did you.', { rep: [0, 1] })],
      gymdn: [Y('Take two days now', 'Late, but take them', { health: 3, trust: -1 }, 'You sleep until noon. You wake up a little taller.'), Y('Push through it', 'It\'ll come', { trust: 1, health: -3 }, 'You tape both ankles and go. That\'s the job.')],
    },
  },
  snub: {
    room: 'press', at: 'mid', w: 14, gap: 3, tag: 'Your phone', f: (L, F) => !L.season.allstar && F.pg.gp >= 25 && F.pg.pts >= 20 ? { avg: F.pg.pts } : null,
    t: ['The All-Star team is out. You\'re not on it.', '<avg> a night, and no All-Star call'],
    x: ['<avg> a night, and they picked somebody else. {beat} wants to know how you feel.', 'Your phone buzzes all day. "You got robbed." You read every one.'],
    o: [
      Y('"They\'ll remember this"', 'Say it on the record', { fame: 1, trust: -1, morale: -1 }, 'It\'s on a shirt by Friday. You didn\'t make the shirt.', { rep: [2, -1], then: ['snub_2', 'late', { mad: 1 }] }),
      Y('Congratulate the guys who made it', 'Mean it', { trust: 1 }, 'You text all of them. Two of them say it should\'ve been you.', { rep: [0, 2], then: ['snub_2', 'late', {}] }),
      Y('Turn the phone off', 'Four quiet days', { health: 2, morale: 1, fame: -1 }, 'You fish. You\'re terrible at it. It\'s perfect.'),
    ],
  },
  snub_2: {
    then: 1, tag: 'Postgame', f: (L, F, d) => F.mine.length >= 12 && d.k && d.k.avg ? { was: d.k.avg, now: F.avg, key: F.avg >= d.k.avg ? 'up' : 'down' } : null,
    t: { up: ['They left you off. You didn\'t let it go.'], down: ['Life after the snub'] },
    x: { up: ['<was> a night when they left you off. <now> since. {critic} swears he voted for you.'], down: ['<was> a night when they left you off. <now> since. Some people think it got to you.'] },
    o: {
      up: [Y('Send the voters a card', 'Handwritten', { fame: 1, trust: -1 }, '"Thinking of you." Three of them post it.', { rep: [2, 0] }), Y('Say it helped', 'It did', { trust: 1, morale: 1 }, '"I needed it." {tvet} says you never needed it.', { rep: [0, 1] })],
      down: [Y('Say it got to you', 'It did', { morale: 1, trust: 1, fame: -1 }, 'Honest is rare in April. People notice.', { rep: [1, 2] }), Y('Say you were tired', 'Also true', { health: 1, morale: -1 }, 'You were. You are. The bed is right there.')],
    },
  },
  sunday: {
    room: 'arena', at: 'mid', w: 16, gap: 2, end: 1, tag: 'All-Star Sunday', f: (L) => L.season.allstar ? {} : null,
    t: ['The All-Star Game is tied. In the fourth.', 'Sunday night, and it got serious', 'All-Star Sunday, five minutes left', 'Somebody just called timeout. In an All-Star Game.'],
    x: ['The jokes stopped about three minutes ago. Somebody dove for a loose ball.', 'Nobody has played defense for three quarters. Suddenly everybody is.', 'Ten of the best alive, and somebody just took a charge. In February.'],
    o: [
      Y('Guard somebody for real', 'Start the fight', { trust: 1, health: -2 }, 'You pick up full court. The whole building stands.', { rep: [1, 2] }),
      Y('Throw it off the glass', 'It\'s still a show', { fame: 2 }, 'Off the glass, two hands, pandemonium. That\'s the clip.', { p: (L) => 0.35 + (L.rt.ath - 60) * 0.009, no: { fx: { fame: 1, morale: -2 }, s: 'It hits the shot clock. That\'s also the clip.' }, rep: [2, -1] }),
      Y('Sub out, enjoy the view', 'Best seat there is', { morale: 1, health: 1, fame: -1 }, 'Your feet are up. You\'re between two legends. Remember this.'),
    ],
  },
  mvptalk: {
    room: 'press', at: 'mid', w: 16, gap: 1, tag: 'Shootaround', f: (L) => { const me = (L.season.race || []).find((x) => x.you); return me ? { rank: ordinal(me.rank), n: me.rank } : null; },
    t: ['You\'re <rank> in the MVP race', 'Your name is in the MVP talk', 'MVP ladder: you\'re <rank>', 'They\'re chanting it again'],
    x: ['{critic} says no. {beat} says yes. {mom} says obviously.', 'Somebody made a graphic. You\'re on it. {beat} wants twenty minutes.', 'You hear it at the free throw line now. Three letters.'],
    o: [
      Y('Say you\'re the MVP', 'Somebody has to', { fame: 1, trust: -2 }, '"Yeah. It\'s me." The clip has its own clip.', { rep: [2, -2], then: ['mvp_2', 'late', { said: 1 }] }),
      Y('Talk about the team', 'It\'s the right answer', { trust: 2 }, 'You name eleven teammates. {beat} runs out of tape.', { rep: [0, 2], then: ['mvp_2', 'late', {}] }),
      Y('Sit out the interviews', 'Let the games talk', { health: 1, fame: -1 }, 'You mail a one-word answer: "Hoops."', { then: ['mvp_2', 'late', {}] }),
    ],
  },
  mvp_2: {
    then: 1, end: 1, tag: 'Your couch', f: (L, F, d) => { const won = L.season.awards.indexOf('mvp') >= 0, race = (L.season.race || []); return { key: won ? 'won' : 'lost', who: L.season.mvp || '', rank: d.k ? d.k.rank : '' }; },
    t: { won: ['The trophy needs a place to live', 'MVP. It\'s heavier than it looks.'], lost: ['The MVP went to somebody else', 'No MVP this year', 'The envelope had another name in it'] },
    x: { won: ['You were <rank> in February. Now it\'s on your coffee table, on top of the mail.'], lost: ['You were <rank> in February. You watch the speech with the sound off.'] },
    o: {
      won: [Y('Put it at {mom}\'s house', 'Next to the TV', { morale: 1 }, 'She dusts it every day. She dusts it twice on Sundays.', { rel: [['mom', 8, 'The MVP lives at her house.']] }), Y('Take it to practice', 'Let everybody hold it', { trust: 1, health: -1 }, 'Everybody takes a picture with it. {trook} takes nine.', { rep: [0, 2] })],
      lost: [Y('Text him congrats', 'He earned it', { trust: 1, morale: -1 }, 'You send it before the speech is even over.', { rep: [0, 2] }), Y('Save the speech', 'For next summer', { morale: 1, health: -1 }, 'You watch it once a week. It works better than coffee.')],
    },
  },
  roytalk: {
    room: 'press', at: 'mid', w: 20, tag: 'Rookie hotel room', f: (L, F) => F.rookie && F.pg.pts >= 9 && F.pg.gp >= 25 ? { avg: F.pg.pts } : null,
    t: ['Rookie of the Year talk. About you.', '<avg> a night, and the rookie lists are out'],
    x: ['You\'re on every ladder. {tvet} says ladders are for painters.', '<avg> a night. You screenshot the list, then you delete it, then you screenshot it again.'],
    o: [
      Y('Say you want it', 'You do want it', { fame: 1, trust: -1 }, 'It\'s honest. The vets give you a crown made of tape.', { rep: [1, 0], then: ['roy_2', 'late', { said: 1 }] }),
      Y('Ask {tvet} how to finish', 'He\'s been here before', { trust: 1, morale: -1 }, '"Sleep and vegetables." You were hoping for more.', { rep: [0, 1], then: ['roy_2', 'late', {}] }),
    ],
  },
  roy_2: {
    then: 1, end: 1, tag: 'Locker room', f: (L, F, d) => ({ avg: F.pg.pts, key: L.season.awards.indexOf('roy') >= 0 ? 'won' : 'lost' }),
    t: { won: ['Rookie of the Year. The vets are waiting.'], lost: ['Somebody else is Rookie of the Year'] },
    x: { won: ['<avg> a night, and the trophy. The vets have filled your car with popcorn.'], lost: ['<avg> a night. It wasn\'t enough. The room is being very nice about it.'] },
    o: {
      won: [Y('Drive it home like that', 'Windows down', { morale: 1, fame: 1, trust: -1 }, 'Popcorn down the whole highway. Best drive of your life.', { rep: [1, 0] }), Y('Make them clean it', 'You outrank them now', { trust: -1, morale: 1 }, 'You do not outrank them. You clean it.')],
      lost: [Y('Write the name down', 'For next year', { morale: 1 }, 'Inside of your locker, small letters. You\'ll see him again.'), Y('Buy {tvet} dinner', 'He got you here', { trust: 1, cash: -0.02 }, 'He orders the lobster. Then he orders yours.', { rep: [0, 1] })],
    },
  },
  sixthtalk: {
    at: 'mid', w: 10, gap: 2, tag: 'Scorer\'s table', f: (L, F) => !F.role.starter && F.min >= 18 && F.pg.pts >= 8 ? { avg: F.pg.pts } : null,
    t: ['First man off the bench. People are talking.', '<avg> a night off the bench. People notice.'],
    x: ['The building gets loud when you check in. {coach} lets it get loud first.', '{beat} is writing the bench story. You\'re the bench story.'],
    o: [
      Y('Lean into it', 'Sixth man, first name', { fame: 1, morale: 1, trust: -1 }, 'You get a warmup that says SIX. It sells.', { rep: [2, 1] }),
      Y('Say you\'d rather start', 'It\'s true', { morale: 1, trust: -2, fame: 1 }, '{gm} reads it at breakfast. So does the guy ahead of you.', { rep: [0, -1] }),
      Y('Credit the second unit', 'All five of you', { trust: 2 }, 'They name the group chat after it.', { rep: [0, 2] }),
    ],
  },
  wall: {
    at: 'mid', w: 6, tag: 'Your apartment', f: (L, F) => F.rookie && F.min >= 14 ? { n: L.season.gp } : null,
    t: ['The rookie wall is real'],
    x: ['<n> games already. College was half that. Your legs are filing a complaint.'],
    o: [
      Y('Sleep, eat, repeat', 'Boring works', { health: 3, morale: -1, fame: -1 }, 'You buy blackout curtains. You love the curtains.'),
      Y('Run through it', 'Walls break', { trust: 1, health: -3 }, 'You run at it every day. It gives a little.'),
      Y('Ask {tvet} for his secret', 'He has one', { trust: 1, morale: 1 }, 'It\'s naps. The secret is naps.', { rep: [0, 1] }),
    ],
  },
  dogdays: {
    at: 'mid', w: 2, gap: 4, tag: 'Practice gym', f: () => ({}),
    t: ['February. Practice has no pulse.', 'Nobody has made a joke since Tuesday'],
    x: ['The gym clock has said four-fifteen for an hour.', 'Somebody yawned in a defensive stance. {coach} saw it.', 'Gray outside, gray inside. {coach} blows the whistle and gets a yawn.', 'Same drills, same gym, same faces. Somebody needs to do something dumb.'],
    o: [
      Y('Fill {trook}\'s car with popcorn', 'Tradition', { morale: 1, trust: -2 }, 'He finds kernels until May. He\'ll do it to somebody next year.', { rep: [1, 0] }),
      Y('Call a half-court shot', 'Miss and everybody runs', { morale: 1, trust: 1 }, 'Nothing but net. Practice is over. You\'re a hero.', { p: 0.35, no: { fx: { health: -1, trust: 1 }, s: 'Off the scoreboard. Everybody runs. They\'re laughing, though.' } }),
      Y('Set the pace yourself', 'Loud, first in line', { trust: 1, health: -2 }, 'You talk through every drill. By the end they\'re talking back.', { rep: [0, 1] }),
    ],
  },
  hospital: {
    at: 'early mid', w: 2, gap: 5, tag: 'Children\'s hospital', f: () => ({}),
    t: ['A kid asks if you\'ll score for him', 'Room 412 has a poster of you'],
    x: ['No cameras, one hallway, a lot of small slippers. He\'s been awake since five.', 'The nurse says he hasn\'t talked all week. He\'s talking now.', 'He\'s nine. He has a whiteboard with your stats on it. They\'re correct.', 'He wants a dunk. His sister wants you to know she likes {tm} better.'],
    o: [
      Y('Promise him one', 'Your next game', { morale: 1, fame: 1, trust: -1 }, 'You point at the camera after it. He sees it.', { rep: [2, 1] }),
      Y('Play cards for an hour', 'No cameras', { morale: 1, health: -1 }, 'He cheats. He\'s good at it. You go back next month.', { rep: [0, 2] }),
      Y('Bring the whole team', 'All fifteen', { trust: 1, fame: 1, health: -1 }, 'Fifteen men, one hallway, a lot of selfies.', { rep: [2, 1] }),
    ],
  },

  // ── the last month ──
  push: {
    at: 'late', w: 7, night: 1, tag: 'Fourth quarter', f: (L, F) => { const s = L.season.seed; const r = F.mine.filter((x) => x[0] >= 74).pop(); return s >= 5 && s <= 11 && r ? nightOf(r) : null; },
    t: ['Game <g>. The standings are a mess.', 'Every game feels like two now', 'The <opp>, and you need it', 'Scoreboard watching, and then the <opp>', 'You can\'t give the <opp> this one'],
    x: ['Two minutes left and nobody\'s sitting. The <opp> need it as bad as you.', 'A loss hurts. A win barely helps. That\'s this time of year.', 'You can hear other scores in the crowd\'s cheers. The <opp> can too.', 'Nobody knows who they\'re playing next. The <opp> won\'t go away.', 'Everybody\'s watching the scoreboard. The <opp> are watching you.'],
    o: [
      Y('Put it on your back', 'Give me the ball', {}, 'Late, tight, and your number\'s called.', { play: 'o' }),
      Y('Win it with a stop', 'One stop', {}, 'You clap twice and slide over to their best man.', { play: 'd' }),
      Y('Keep the group calm', 'Breathe', { trust: 1 }, { W: 'Nobody rushes. <p> points and a win you needed.', L: 'Nobody rushes. It slips away anyway. A long quiet flight.' }, { won: 1, rep: [0, 1] }),
    ],
  },
  toprest: {
    at: 'late', w: 6, tag: 'Trainer\'s room', f: (L, F) => L.season.seed <= 3 && F.min >= 26 ? { seed: ordinal(L.season.seed) } : null,
    t: ['<seed> is locked up. How do you feel, really?', 'You finished <seed>. Everybody\'s tired.'],
    x: ['The next one\'s for keeps. {trainer} pats the table twice.', '{trainer} closes the door first. "No coaches in here. The truth."', 'A whole season is in your knees. {trainer} already knows the answer.'],
    o: [
      Y('Tell her the truth', 'Everything hurts', { health: 3, trust: -2 }, 'She has a plan for each thing that hurts. It\'s a long plan.', { rel: [['trainer', 6, 'You told her the truth in April.']] }),
      Y('"Never better"', 'Lie well', { trust: 1, health: -2 }, 'She writes down the opposite of what you said.', { rel: [['trainer', -4]] }),
      Y('Ask how {tvet} is', 'He won\'t say', { trust: 1, morale: -1 }, 'He wouldn\'t have told her. Now he gets two days off.', { rep: [0, 1] }),
    ],
  },
  finale: {
    at: 'late', w: 3, gap: 4, night: 1, tag: 'Final buzzer', f: (L, F) => { const r = F.mine.find((x) => x[0] === 82); return r ? nightOf(r) : null; },
    t: ['Game 82. How did you go out?', 'The last one on the schedule: the <opp>'],
    x: ['You had <p> in a <res>, and then nobody knew where to stand.', 'The last box score of the year. You had <p> in a <res>.', 'Fans threw everything they had left. You finished with <p> in a <res>.'],
    o: [
      Y('Shoes off, into the stands', 'Some kid\'s summer', { fame: 1, health: -1 }, 'You walk off in your socks. The kid\'s wearing one on each hand.', { rep: [2, 0] }),
      Y('Shake every hand', 'Ushers too', { trust: 1, morale: 1 }, 'It takes forty minutes. {beat} times it.', { rep: [1, 2] }),
      Y('Straight to the film', 'No goodbyes', { trust: 1, morale: -1 }, 'You\'ve got a list by midnight. It\'s a long list.', { rep: [-1, 1] }),
    ],
  },
  soclose: {
    at: 'late', w: 14, gap: 2, tag: 'The box score', f: (L, F) => { const v = F.pg.pts, m = Math.ceil(v / 5) * 5; return F.pg.gp >= 50 && m >= 10 && m - v > 0 && m - v <= 0.4 ? { v, m } : null; },
    t: ['<v> a night. So close to <m>.', 'You finish at <v>. Not <m>. <v>.'],
    x: ['One more bucket a month. {tm} has done the math and won\'t stop telling you.', 'You can name every free throw you missed. You start naming them.'],
    o: [
      Y('Round it up', 'Close enough', { morale: 1, trust: -1 }, 'You tell people <m>. {beat} prints <v>.', { rep: [1, -1] }),
      Y('Write <v> on the mirror', 'See it all summer', { morale: -1, trust: 1 }, 'You\'ll shave next to that number until October.', { rep: [0, 1] }),
    ],
  },
  lockers: {
    room: 'locker', at: 'late', w: 9, gap: 2, tag: 'Locker room', f: (L, F) => L.season.seed > 10 ? { w: L.season.w, l: L.season.l } : null,
    t: ['<w>-<l>. Clean out your locker.', 'Trash bags and handshakes'],
    x: ['Fifteen guys, fifteen trash bags. Somebody\'s playing sad music on purpose.', 'You find a sock from November. {gm} is doing the rounds.'],
    o: [
      Y('Tell {gm} what\'s missing', 'He asked', { trust: 1, morale: 1 }, 'He writes it down. All of it. It takes two pages.', { p: 0.55, no: { fx: { trust: -2 }, s: 'He didn\'t really ask. His face says so.' }, rel: [['gm', 3]] }),
      Y('Book the gym for Monday', 'Season\'s over. So?', { trust: 1, health: -2 }, 'Monday, eight a.m. {trook} is already there.', { rep: [0, 1] }),
      Y('Say a real goodbye', 'Half of them won\'t be back', { morale: 1, health: -1 }, 'You mean every hug. You keep the sock.', { rep: [1, 1] }),
    ],
  },
  all82: {
    at: 'late', w: 9, gap: 3, tag: 'Trainer\'s room', f: (L) => L.season.gp === GAMES ? { n: GAMES } : null,
    t: ['All <n>. You didn\'t miss one.', '<n> games, <n> times you showed up'],
    x: ['Not a cold, not a tweak, not a day off. {trainer} knocks on the table.', 'Somebody on the radio calls it old school. You feel old school.', '{trainer} says nobody does that anymore. She sounds proud and a little worried.', 'Bad backs, bad flights, one flu. You played through all of it.'],
    o: [
      Y('Frame the schedule', 'Every box checked', { morale: 1, trust: -1 }, 'It hangs in the hall. You straighten it every time you pass.', { rep: [1, 0] }),
      Y('Thank {trainer}', 'She kept you standing', { trust: 1 }, 'She hands you a bill for the tape. She\'s joking. Mostly.', { rep: [0, 1], rel: [['trainer', 8, 'You thanked her for all eighty-two.']] }),
      Y('Ask for two days in bed', 'Two whole days', { health: 2, trust: -1 }, 'You sleep through both. You don\'t remember either.'),
    ],
  },
  grade: {
    at: 'late', w: 3, gap: 4, tag: 'Coffee shop', f: (L, F) => ({ avg: F.pg.pts }),
    t: ['{beat} wants you to grade your season', 'A letter grade. For you. By you.'],
    x: ['<avg> a night. He slides a napkin over and hands you a pen.', '"No long answers," he says. "One letter." You had <avg> a night.'],
    o: [
      Y('"A. Next question."', 'Leave no doubt', { fame: 1, trust: -2 }, 'He prints it huge. {tm} writes "A minus" on your chair.', { rep: [2, -1] }),
      Y('"B. Ask upstairs."', 'Honest, with a smile', { trust: 1 }, '{gm} says B too. He took longer to say it.', { rep: [0, 1] }),
      Y('"C. I can do more."', 'Hard on yourself', { trust: 1, morale: -2 }, 'It\'s the quote of the week. You meant it.', { rep: [0, 2] }),
    ],
  },
  billboard: {
    at: 'late', w: 5, gap: 4, tag: 'Downtown', f: (L, F) => L.season.seed <= 6 && F.min >= 24 ? {} : null,
    t: ['They put your face on a building', 'You\'re forty feet tall downtown'],
    x: ['Traffic slows down under it. Some of that is you.', 'The playoffs are coming and the city went big. They got your good side.', 'The whole block is painted <club> colors. {mom} wants a picture under it.'],
    o: [
      Y('Go stand under it', 'Hat low', { fame: 1, health: -1 }, 'It takes four seconds for somebody to notice. Then it\'s a crowd.', { rep: [2, 0] }),
      Y('Ask for the whole team', 'All of you up there', { trust: 1, fame: -1 }, 'They repaint it by Friday. {trook} drives past it eleven times.', { rep: [0, 2] }),
      Y('Send {mom} the picture', 'She\'ll print it', { morale: 1 }, 'She prints it. Life size is not a real option. She asked.', { rel: [['mom', 5]] }),
    ],
  },
  jerseyswap: {
    at: 'late', w: 2, gap: 5, tag: 'Tunnel', f: () => ({}),
    t: ['Last home game. A kid holds up a sign.', 'The sign says he\'s been here every night'],
    x: ['His dad says he does his homework in the second quarter.', 'He\'s about ten. He\'s been to all forty-one. He has the ticket stubs.', 'Same seat, same sign, all year. Tonight it says "thank you."'],
    o: [
      Y('Give him the jersey', 'Off your back', { fame: 1, health: -1 }, 'It goes past his knees. He won\'t take it off for school.', { rep: [2, 1] }),
      Y('Walk him through the tunnel', 'Show him the room', { morale: 1, fame: 1, trust: -1 }, 'He sits in your chair. He tells {tvet} to box out.', { rep: [2, 1] }),
      Y('Sign the sign', 'And keep moving', { trust: 1, morale: -1 }, 'You write "see you in October." He holds you to it.', { rep: [1, 0] }),
    ],
  },
  exitvote: {
    at: 'late', w: 2, gap: 4, tag: 'Players\' ballot', f: () => ({}),
    t: ['The players vote too. Yours is blank.', 'The ballot: toughest man you guarded'],
    x: ['Somebody left theirs on the training table. You didn\'t look. You looked.', 'One line, one name. {tm} is trying to read yours.', 'Nobody will see it. Everybody will ask.'],
    o: [
      Y('Write {topp}', 'He gave you a long night', { trust: 1 }, 'You still see that crossover. It gets your vote.', { rep: [0, 1] }),
      Y('Write your own name', 'Practice counts', { morale: 1, trust: -1 }, 'Somebody leaks it. It was funny. Mostly funny.', { rep: [1, -1] }),
      Y('Leave it blank', 'Never tell them', { morale: 1, fame: -1 }, 'You fold it in half. Nobody got the better of you. On paper.'),
    ],
  },
  staff: {
    at: 'late', w: 2, gap: 5, tag: 'Equipment room', f: () => ({}),
    t: ['The people who run your day', 'Who gets the envelope this year?'],
    x: ['You\'ve never once wondered where the clean socks come from. You do now.', 'Laundry, film, ice, planes. They were all here before you every morning.', 'April is when you say thanks to the folks nobody interviews.'],
    o: [
      Y('An envelope for each', 'A good one', { trust: 1, cash: -0.1 }, 'The laundry guy cries. You did not plan for that.', { rep: [0, 2] }),
      Y('Cook for them', 'You\'re bad at it', { morale: 1, health: -1 }, 'It\'s burnt. They eat all of it. They\'re pros.', { rep: [1, 1] }),
      Y('Say it out loud', 'By name, on TV', { fame: 1, trust: 1, morale: -1 }, 'You list eleven names in a postgame. They all have it saved.', { rep: [1, 2] }),
    ],
  },
  // ── the playoffs: what a series was, and what is next ──
  po_next: {
    at: 'po', w: 4, tag: 'Postgame', f: (L, F) => F.P && F.P.won && F.P.next ? seriesOf(F.P) : null,
    t: ['The <opp> are done. The <next> aren\'t.', 'Bags packed. It\'s the <next>.', '<w>-<l> over the <opp>. Next.', 'The <next> are next', 'One down. Here come the <next>.', 'You draw the <next>'],
    x: ['You had one good dinner. Now it\'s the <next>.', 'The <next> were watching. They weren\'t impressed. They never are.', 'Somebody has already written the <next> on the whiteboard. Twice.', 'You beat the <opp> <w>-<l>. {beat} already has a question about the next one.', 'Nobody has washed the <opp> off yet. The <next> film is already loaded.'],
    o: [
      Y('Call the series', 'Say it on camera', { fame: 1, trust: -2 }, '"We\'re winning it." The other locker room prints it.', { rep: [2, -2], then: ['po_said', 'po', {}] }),
      Y('Film until two', 'Find one thing', { trust: 2, health: -2 }, 'You find it. Third quarter, left side, every time.', { rep: [0, 1] }),
      Y('Sleep', 'Radical idea', { health: 2, fame: -1 }, 'Ten hours. You dream about free throws. You make them.'),
    ],
  },
  po_said: {
    then: 1, tag: 'Postgame', f: (L, F, d) => F.P && F.P.opp && d.k && F.P.opp === d.k.next ? Object.assign(seriesOf(F.P), { key: F.P.won ? 'right' : 'wrong' }) : null,
    t: { right: ['Your quote held up', '<w>-<l>. Just like you said.', 'You called it', 'You said it on camera. Then you did it.'], wrong: ['Your quote didn\'t hold up', 'About that thing you said', 'You called it. It went the other way.'] },
    x: { right: ['You said you\'d beat the <opp>. You beat the <opp> <w>-<l>.', '<w>-<l> over the <opp>. {beat} plays you your own quote.'], wrong: ['<w>-<l>. The <opp> read your quote back to you in the handshake line.', 'The <opp> took it. Somebody taped your quote to your chair.'] },
    o: {
      right: [Y('Smile and say nothing', 'It\'s already out there', { trust: 1 }, 'Best quote of the year. You didn\'t say a word.', { rep: [1, 1] }), Y('Call the next one too', 'Why stop', { fame: 1, trust: -2 }, '{gm} puts his head on the desk.', { rep: [2, -2] })],
      wrong: [Y('Read it out loud', 'Own all of it', { trust: 1, morale: -2 }, 'You read it out loud. Then you say you\'d say it again.', { rep: [1, 2] }), Y('Throw it out', 'Trash can, corner', { morale: 1, fame: -1 }, 'It goes in. Nice touch, at least.')],
    },
  },
  po_sweep: {
    at: 'po', w: 9, gap: 2, tag: 'Empty calendar', f: (L, F) => F.P && F.P.won && F.P.l === 0 ? seriesOf(F.P) : null,
    t: ['Brooms out against the <opp>', '<w>-<l> over the <opp>. Nothing to do.', 'You swept the <opp>. Now you wait.', 'Four games. Four wins. A week off.'],
    x: ['The <next> had to work for theirs. You had to find a hobby.', 'No game until who knows when. {trainer} calls it a gift.', 'Everybody else is still playing. Your legs feel like October.', 'Sweeps are great. Sitting around after them is not.'],
    o: [
      Y('Scrimmage like it counts', 'Keep the edge', { trust: 1, health: -2 }, 'It gets chippy. {coach} doesn\'t blow the whistle once.', { rep: [0, 1] }),
      Y('Go home and be a person', 'Groceries, a nap', { health: 2, morale: 1, trust: -1 }, 'The checkout lady says good luck. She means it.', { rep: [1, 0] }),
      Y('Watch the <next> game live', 'Sit in the stands', { fame: 1, health: -1 }, 'You buy a ticket and a hot dog. The whole arena finds you.', { rep: [2, 0] }),
    ],
  },
  po_hole: {
    at: 'po', w: 12, gap: 2, tag: 'Locker room', f: (L, F) => F.P && F.P.won && F.P.hole ? Object.assign(seriesOf(F.P), { a: F.P.hole[0], b: F.P.hole[1] }) : null,
    t: ['<a>-<b> down to the <opp>, and look at you now', 'You were down <a>-<b>. You\'re through.', 'The <opp> had you <b>-<a>. Had.'],
    x: ['The <opp> had the champagne measured. You could smell it.', 'Somebody had already booked a flight home. He\'s pretending he didn\'t.', '<w>-<l> in the end. The room can\'t sit down.'],
    o: [
      Y('Say you never doubted it', 'You did', { fame: 1, trust: -1 }, 'You say it with a straight face. {tm} laughs first.', { rep: [2, -1] }),
      Y('Thank the bench', 'They found it first', { trust: 1 }, 'You name all of them. It takes a while. Good.', { rep: [0, 2] }),
      Y('Sit there a minute', 'Let it be real', { morale: 1, fame: -1 }, 'Ice on both knees, eyes closed. The noise is wonderful.'),
    ],
  },
  po_night: {
    at: 'po', w: 9, gap: 1, tag: 'Fourth quarter', f: (L, F) => {
      const P = F.P; if (!P || !P.x || P.n < 5 || F.min < 18) return null;
      const n = 3 + Math.floor(rngAt(L, 'beatpo:' + P.x.round)() * (P.n - 3)), won = P.games[n - 1];
      return Object.assign(seriesOf(P), { pg: n, c: P.c, won, at: poHome(L, P.x, n) ? 'vs' : 'at', key: P.won ? 'in' : 'out' });
    },
    t: { in: ['Game <pg> against the <opp>. The good one.', 'Ask anybody about Game <pg>', 'Game <pg> turned the series', 'The one they\'ll replay: Game <pg>'], out: ['Game <pg> against the <opp>. The bad one.', 'Game <pg>, over and over', 'Game <pg> is the one that stays with you', 'You keep going back to Game <pg>'] },
    x: { in: ['Two minutes left with the <opp>. Nobody in the building is sitting.', 'Fourth quarter against the <opp>, and nobody led by more than three. The ball finds you.', 'Late, loud and tied with the <opp>. This is the part you came for.'], out: ['Two minutes left with the <opp>. You can still hear it.', 'Fourth quarter against the <opp>, and nobody led by more than three. The ball finds you.', 'Late, loud and tied with the <opp>. You remember every second of it.'] },
    o: {
      in: [Y('Ask for the ball', 'It\'s May. Go.', {}, 'You clap for it. It comes.', { play: 'o' }), Y('Ask for their best man', 'End it on defense', {}, 'You point at him. He shakes his head and smiles.', { play: 'd' })],
      out: [Y('Ask for the ball', 'It\'s May. Go.', {}, 'You clap for it. It comes.', { play: 'o' }), Y('Ask for their best man', 'End it on defense', {}, 'You point at him. He shakes his head and smiles.', { play: 'd' })],
    },
  },
  po_first: {
    at: 'po', w: 30, tag: 'Your phone', f: (L, F) => F.P && F.P.first ? seriesOf(F.P) : null, gap: 40,
    t: ['Your first playoff series win'],
    x: ['<w>-<l> over the <opp>. Your phone has more texts than it has room for.'],
    o: [
      Y('Call {mom} first', 'Before anybody', { morale: 1 }, 'She\'s already crying. She\'s been crying since the third quarter.', { rel: [['mom', 7, 'You called her first after your first series win.']] }),
      Y('Keep the box score', 'Paper, folded twice', { trust: 1 }, 'It goes in your wallet. It\'ll be there in twenty years.'),
      Y('Act like you\'ve been here', 'You haven\'t', { fame: 1, morale: -1 }, 'You nod a lot. {tvet} takes a picture of you nodding.', { rep: [1, 0] }),
    ],
  },
  po_finals: {
    at: 'po', w: 40, gap: 1, tag: 'Team plane', f: (L, F) => F.P && F.P.won && F.P.next && F.P.round === 3 ? seriesOf(F.P) : null,
    t: ['Four wins from a ring', 'One more series. The <next>.', 'You\'re going to the Finals', 'The Finals. You and the <next>.'],
    x: ['{mom} has watched the last minute eleven times.', 'Somebody hands you a Finals patch. It\'s smaller than you thought.', 'Nobody on the plane is asleep. Nobody is talking either.', 'They hand you the conference hat. {tvet} won\'t touch the trophy.'],
    o: [
      Y('Say something to the room', 'Short is better', { trust: 1, morale: -1 }, 'You say, "Four more." That\'s the whole speech.', { rep: [0, 2] }),
      Y('Get everybody you love a seat', 'Every single one', { morale: 1, cash: -0.1 }, 'Two rows. One of them is just cousins.', { rel: [['mom', 5], ['cousin', 5]] }),
      Y('Turn the phone off', 'Until it\'s over', { health: 1, fame: -1 }, 'You drop it in a drawer. The quiet is loud.'),
    ],
  },
  po_city: {
    at: 'po', w: 3, gap: 4, tag: 'Downtown', f: (L, F) => F.P && F.P.won && F.P.next ? seriesOf(F.P) : null,
    t: ['Your team is on every porch in town', 'The city hasn\'t slept since the <opp>', 'The whole city is wearing your colors', 'They painted the street outside the arena'],
    x: ['The mayor called. You thought it was {tm} doing a voice.', 'A kid on your street is charging a dollar to point at your house.', 'A bakery is selling a bun with your number on it. It\'s a good bun.', 'You can\'t buy a coffee. Nobody will let you pay.'],
    o: [
      Y('Walk to the arena', 'With everybody else', { fame: 1, health: -1 }, 'It takes an hour. It\'s two blocks. Worth it.', { rep: [2, 1] }),
      Y('Use the back door', 'Save it for the game', { trust: 1 }, 'The guard back there has waited all year to talk to you.'),
      Y('Buy out the bakery', 'Buns for the block', { morale: 1, cash: -0.02 }, 'The line goes around the corner. You work the register.', { rep: [2, 0] }),
    ],
  },
  po_body: {
    at: 'po', w: 6, gap: 3, tag: 'Training room', f: (L, F) => F.P && F.P.won && F.P.next && (L.m.health < 70 || F.P.n >= 6) ? Object.assign(seriesOf(F.P), { n: F.P.n }) : null,
    t: ['Everything clicks when you stand up', 'You beat the <opp>. They left marks.', '<n> games with the <opp> took something', 'Your body would like a word'],
    x: ['You sit down to put socks on now. {trainer} has seen it.', 'Ice on the knees, ice on the back. {trainer} runs a tight kitchen.', 'Everything is taped. {trainer} is running out of tape.', 'You go down the stairs sideways. {trainer} pretends not to see.'],
    o: [
      Y('Give her two full days', 'Whatever she says', { health: 3, trust: -1 }, 'Pool, table, pool, table. You feel nearly human.', { rel: [['trainer', 5]] }),
      Y('Practice anyway', 'Everybody\'s hurt', { trust: 1, health: -2 }, 'You finish every drill. Slowly, but every one.', { rep: [0, 1] }),
      Y('Shootaround only', 'Meet in the middle', { health: 1 }, 'Set shots and jokes. It\'s enough.'),
    ],
  },
  po_bench: {
    at: 'po', w: 9, gap: 2, tag: 'The bench', f: (L, F) => F.P && F.P.x && F.min < 18 ? seriesOf(F.P) : null,
    t: ['Big games, small minutes', 'You\'re dressed. That\'s about it.', 'The games got bigger. Your minutes didn\'t.', 'You have the best seat in the playoffs'],
    x: ['You\'ve clapped more than you\'ve run. Your hands are sore.', 'The coaches look down the bench. Then they look away.', 'The rotation is down to eight. You can count. You\'re not in the eight.', 'You know every play the <opp> ran. You called most of them out from your chair.'],
    o: [
      Y('Stay ready', 'One ankle away', { trust: 1, health: -1 }, 'You break a sweat at every timeout. Somebody notices.'),
      Y('Be the loudest man there', 'It helps', { morale: 1, fame: 1, trust: -2 }, 'You lose your voice by halftime. They hear you anyway.', { rep: [2, 0] }),
      Y('Scout for the starters', 'Bring a notebook', { trust: 1, morale: -1 }, '{tvet} asks for your notebook. Then he asks again.', { rep: [0, 2] }),
    ],
  },
  po_in: {
    at: 'po', w: 30, gap: 1, tag: 'Tunnel', f: (L, F) => F.P && F.P.into === 'yes' ? { next: F.P.next, seed: F.P.seed } : null,
    t: ['Through the play-in. Hello, <next>.', 'The <seed> seed is yours', 'You\'re in. The <seed> seed. Barely.', 'The play-in is over. You\'re still here.'],
    x: ['You flew in at two. The <next> have been asleep since ten.', 'Everybody wrote you off this week. Some of them twice.', 'Next is the <next>. Nobody on TV gives you a game.', 'The <next> have been resting. You\'ve been surviving.'],
    o: [
      Y('"Good. Keep it that way."', 'Let them sleep on you', { trust: 1, fame: 1, morale: -1 }, 'You like it out here. Nobody\'s watching the door.', { rep: [1, 0] }),
      Y('Enjoy tonight', 'You earned one', { morale: 1, health: -1 }, 'One song, one dance, one bus. Then it\'s work.'),
      Y('Start on the <next> now', 'On the bus', { trust: 1, health: -2 }, 'Eleven clips before the highway. {coach} sits down next to you.', { rep: [0, 1] }),
    ],
  },
  po_notin: {
    at: 'po', w: 30, gap: 2, tag: 'Locker room', f: (L, F) => F.P && F.P.into === 'no' ? {} : null,
    t: ['No playoffs. Not this year.', 'So close to the bracket', 'The play-in sends you home', 'Out in the play-in', 'One game short of the real thing'],
    x: ['The bracket goes up on every screen. You\'re not on it.', 'They were better for one night. One night was all it took.', '{beat} asks one question. You don\'t have an answer yet.', 'Eighty-two games to get here. One night to go home.', 'The playoffs start in two days. You\'ll watch them like everybody else.'],
    o: [
      Y('Watch every minute', 'Let it sting', { trust: 1, morale: -2 }, 'You watch all of it. You take notes nobody asked for.', { rep: [0, 1] }),
      Y('Go somewhere warm', 'No televisions', { morale: 2, trust: -1 }, 'There\'s a TV at the bar. There\'s always a TV at the bar.'),
      Y('Thank the fans', 'All the way up', { fame: 1 }, 'You climb to the top row. They\'re still up there.', { rep: [2, 1] }),
    ],
  },
  po_lost: {
    at: 'po', w: 6, gap: 2, tag: 'Locker room', f: (L, F) => F.P && F.P.x && !F.P.won ? seriesOf(F.P) : null,
    t: ['The <opp> were better this time', '<w>-<l> to the <opp>. Go home.', 'The <opp> end your season', '<w>-<l>. Season over.', 'That\'s it. The <opp> move on.'],
    x: ['The bus takes the long way. Nobody asks why.', 'Your name is still on the whiteboard. Somebody has to erase it.', 'Nobody has taken their shoes off yet. That would make it real.', 'You can hear them singing through the wall.', 'The clubhouse guy is quietly folding towels. It\'s the loudest sound in the room.'],
    o: [
      Y('Go around the room', 'A word for each man', { trust: 1, morale: -1 }, 'Fifteen short talks. You mean every one.', { rep: [0, 2] }),
      Y('Keep the jersey on', 'Just for a while', { morale: -1, fame: 1 }, 'An hour later you\'re still in it. Somebody took a picture.', { rep: [2, 0] }),
      Y('Make a list for summer', 'While it hurts', { trust: 1, health: -1 }, 'Six things. The first one is underlined.', { rep: [-1, 1] }),
    ],
  },
  po_swept: {
    at: 'po', w: 14, gap: 2, tag: 'Handshake line', f: (L, F) => F.P && F.P.x && !F.P.won && F.P.w === 0 ? seriesOf(F.P) : null,
    t: ['<w>-<l>. That was quick.', 'Swept by the <opp>', 'Four games. None of them yours.'],
    x: ['You kept waiting for your game. It never came.', 'They were better. Four times. The line to shake hands feels a mile long.', 'Somebody in the stands brought an actual broom. It\'s a nice broom.'],
    o: [
      Y('Shake hands with all of them', 'Look at each man', { trust: 1, morale: -2 }, 'Every hand, every eye. It\'s the longest walk in sports.', { rep: [0, 2] }),
      Y('Walk straight off', 'Not tonight', { morale: 1, fame: 1, trust: -2 }, 'It\'s on every show by midnight. {critic} has a lot of thoughts.', { rep: [-2, -2] }),
      Y('Ask what they saw', 'They\'ll tell you', { trust: 1 }, 'One of them tells you. It\'s your left hand. It\'s always been your left hand.', { rep: [0, 1] }),
    ],
  },
  po_seven: {
    at: 'po', w: 9, gap: 2, tag: 'Team bus', f: (L, F) => F.P && F.P.x && F.P.n === 7 ? Object.assign(seriesOf(F.P), { key: F.P.won ? 'in' : 'out' }) : null,
    t: { in: ['You and the <opp> went the distance', 'Seven games. You got the last one.'], out: ['The <opp> in seven', 'Seven games, and they got the last one'] },
    x: { in: ['Fourteen days with the <opp>. You\'ll miss them. You won\'t miss them.', 'You and the <opp> know each other\'s middle names by now.'], out: ['Seven games with the <opp> and it came down to nothing much.', 'One more bounce and it\'s the <opp> on this bus.'] },
    o: {
      in: [Y('Trade jerseys with one of them', 'Somebody you fought', { fame: 1 }, 'You held him for two weeks. Now you\'re holding his shirt.', { rep: [1, 1] }), Y('Throw the scouting report out', 'Never again', { morale: 1, trust: -1 }, 'It goes out the window. Then you go back and get it.')],
      out: [Y('Sit up front, alone', 'Forehead on the glass', { morale: -1, health: 1 }, 'The city goes by. Nobody bothers you. That\'s kind.'), Y('Sit in the back with them', 'Nobody goes home alone', { trust: 1 }, 'Somebody starts a card game. Nobody wants to win it.', { rep: [0, 1] })],
    },
  },
};
/* A NAME, NOT A RAISE. What the answers of one card do to a reputation is set
   against each other: the average answer moves it nowhere, so a career is who
   it chooses to be and not better liked for having had more to answer. */
for (const id in BEATS) {
  const b = BEATS[id]; b.id = id; b.at = b.at ? b.at.split(' ') : [];
  for (const set of Array.isArray(b.o) ? [b.o] : Object.values(b.o)) {
    const mid = [0, 1].map((j) => set.reduce((a, o) => a + (o.rep ? o.rep[j] : 0), 0) / set.length);
    for (const o of set) o.rep = [0, 1].map((j) => round1((o.rep ? o.rep[j] : 0) - mid[j]));
  }
}
const BEAT_IDS = Object.keys(BEATS);
/* A real coach is in a beat only where the line is basketball, and why. The
   same rule as BASKETBALL_ONLY; check-career holds both. */
const BEAT_BASKETBALL = {
  camp: 'the coach sets the rotation', circled_2: 'asking for a defensive assignment', reunion: 'telling the coach a set play',
  champs: 'the opponent on the whiteboard', cold: 'the coach and your shots', hot: 'the coach calls the plays',
  dnp: 'the coach decides who plays', minutes_2: 'the coach decides minutes', sixthtalk: 'the coach checks you in', dogdays: 'the coach runs practice', po_sweep: 'the coach runs practice', po_in: 'film with the coach',
};

/* The parts of a beat this career is seeing: most have one set, a comeback has
   one a way it can go (keyed by the fact `key`). */
const beatPart = (v, k) => Array.isArray(v) ? v : v && typeof v === 'object' && k.key != null ? v[k.key] : v;
const beatFill = (s, k) => String(s).replace(/<(p0?)> points/g, (m, f) => k[f] != null ? per(k[f], 'points') : m).replace(/<([A-Za-z0-9]+)>/g, (m, f) => k[f] != null ? k[f] : m);
/* An answer that needs somebody at home is left out when nobody is. */
const beatOpts = (L, b, k) => (beatPart(b.o, k) || []).filter((o) => o.need !== 'pair' || lifeOf(L).rel !== 'single');

/* THE SAME BEAT IS NOT ANSWERED IN THE SAME WORDS (varyOpts): what an answer
   does is its place on the card, and how it is put is dealt fresh, the way
   Game 7 and the injury report already work. */
OPT_ALT.beat = OPT_ALT.beat_room = {
  'Promise a win': ['Call your shot', 'Guarantee it'],
  'Say nothing, sleep nine hours': ['Lights out, phone off', 'Early to bed, no quotes'],
  'Tape it to your locker': ['Put it up at eye level', 'Tape it above your shoes'],
  'Don\'t watch it': ['Change the channel', 'Go outside instead'],
  'Circle it in red': ['Get the red marker', 'Circle it twice'],
  'One of eighty-two': ['Close the app', 'Just another Tuesday'],
  '"Let\'s get another one"': ['"Who wants two?"', '"See you in June"'],
  'Put it on, then put it away': ['One look, then the drawer', 'Wear it once, put it away'],
  'Take the seat': ['Sit down and listen', 'Ask him about the room'],
  'Bring speakers': ['Plug in your playlist', 'Start a playlist'],
  'First in, last out': ['Beat everybody to the gym', 'Close the gym tonight'],
  'Dive for everything': ['Take three charges', 'Out-hustle all of them'],
  'Ask him what he needs': ['Ask what\'s missing', 'Find the job nobody wants'],
  'Do it again for Friday': ['Promise the next one too', 'Double down'],
  'Say you got lucky': ['Leave it at that', 'Take the win, say thanks'],
  'Stand there and eat it': ['Take every question', 'Own the quote'],
  'Say it was one game': ['Shrug it off', '"Eighty-one to go"'],
  'Give her the game ball': ['Put the ball in her lap', 'Sign the ball for her'],
  'Late dinner, just you two': ['Take her to dinner', 'Find a late diner'],
  'Let her say it\'s fine': ['Take the hug', 'Let her talk'],
  'Go shoot, she\'ll wait': ['Back out to the floor', 'One more hour of jumpers'],
  'Wear a matching tie': ['Find the same tie', 'Dress like him'],
  'Laugh about it with him': ['Send him a sad face', 'Take his call'],
  'Admit it': ['Give him this one', 'Tip your cap'],
  'Mail him the clip': ['Frame it and send it', 'Put it in the mail'],
  'Take the last possession': ['Call for it now', 'Clear everybody out'],
  'Guard their best man': ['Ask for the matchup', 'Take their scorer'],
  'Get everybody a touch': ['Move the ball', 'Pass until it\'s easy'],
  'Take it yourself': ['Go get your steak back', 'Your turn now'],
  'Ask for him on defense': ['Take him yourself', '"I\'ve got him"', 'Pick him up full court'],
  'Go right at him': ['Call for the ball', 'Clear a side for you two', 'Make him guard you'],
  'Dap him up and play': ['Nod and get to work', 'Say hello, then hoop', 'Ask about his family'],
  'End it yourself': ['Take the last shot', '"Give it to me"', 'Finish the job'],
  'Take him on the last stop': ['Guard him to the horn', 'Stay in front of him'],
  'Get this one back': ['Go even it up', 'Take it right at him', 'Ask for the ball'],
  'Make him earn it': ['Guard every step', 'Get into his shirt'],
  'Show them what they lost': ['Make them miss you', 'Go for the big one'],
  'Wave to the crowd': ['Tap your heart twice', 'Clap back at the crowd'],
  'Ask for the big minutes': ['Stay on the floor late', 'Take the big shot', '"Leave me in"'],
  'Take their best scorer': ['Guard their star', 'Draw the hard assignment', '"Give me their guy"'],
  'Watch how they do it': ['Study them up close', 'Take notes all night'],
  'Buy everybody a seat': ['Get the whole block in', 'Forty tickets, your treat'],
  'Family only': ['Just the kitchen table', 'Keep it small'],
  'Give the ball to {trook}': ['Hand it to {trook}', 'Sign it for {trook}'],
  'Keep it for the shelf': ['This one\'s yours. Keep it.', 'Write the number on it'],
  'Watch every miss': ['Pull up the film', 'Study the ugly parts'],
  'Burn the shoes': ['Bin the shoes', 'Shoes go in the trash'],
  'Stay late every night': ['Sleep in the gym', 'Add an hour, every day'],
  'Ask for easy ones': ['Get to the rim first', 'Ask for a few cuts'],
  'Change nothing': ['Keep firing', 'Trust the next one'],
  'Keep the late nights': ['Same time tonight', 'One more week of it'],
  'Thank him in the paper': ['Name him in the paper', 'Tell {beat} it was him'],
  '"Never worried"': ['"What slump?"', '"Told you"'],
  'See somebody about it': ['Talk to somebody', 'Book the good chair'],
  'Ask for more plays': ['Ask for the ball', '"Run it again"'],
  'Find the open man': ['Turn into a passer', 'Feed the other guys'],
  'Don\'t talk about it': ['Not a word', 'Change the subject'],
  'Ask for the ball late': ['Close games now', 'Take over the fourth'],
  'Go back to the film': ['Find the difference', 'Watch the good week again'],
  'Shut the door and talk': ['Players only, right now', 'Send the coaches out'],
  'Book bowling': ['Take everybody bowling', 'Rent out the lanes'],
  'Keep it between you': ['Say nothing about it', 'Smile and move on'],
  'Buy team shirts': ['Print the shirts', 'Shirts for everybody'],
  'Say sorry to the fans': ['Thank them for coming', 'Walk over to the cheap seats'],
  'Grow the beard too': ['Stop shaving', 'Join the beard thing'],
  'Skip the party tonight': ['Straight home', 'Stay in, stay hot'],
  'Knock on the office door': ['Catch him after practice', 'Just ask him straight'],
  'Win every practice': ['Make practice a war', 'Beat the starters daily'],
  'Say thanks and shut up': ['Nod and get back to it', 'Just earn the next one'],
  'Keep showing up early': ['Stay ready', 'First one in again'],
  'Coach {trook} up': ['Be {trook}\'s extra eyes', 'Sit next to {trook}'],
  'Stay home and heal': ['Rest it all the way', 'Take the full time'],
  'Sit in on the card game': ['Deal me in', 'Pull up a chair'],
  'Headphones and sleep': ['Window seat, eyes shut', 'Sleep through all of it'],
  'Find the best diner': ['Go find some pie', 'Hunt for good pie'],
  'Run the same trip back': ['Change nothing at all', 'Keep the routine'],
  'Tip the bus driver': ['Learn the driver\'s name', 'Bring the driver a coffee'],
  'Call a road-only practice': ['Find a gym in town', 'Extra run on the off day'],
  'Call home every night': ['Ring home after games', 'Voice of somebody you love'],
  'Host the whole team': ['Feed all fifteen', 'Rent the big room'],
  'Call {mom} and eat with her': ['Video dinner with {mom}', 'Prop up the phone, eat'],
  'Play. People paid.': ['Lace them up', 'You\'re playing'],
  'Get on the table': ['Let {trainer:first} work', 'Book the long treatment'],
  'Order forty pizzas': ['Feed the whole gate', 'Pizza for everybody'],
  'Start a card table': ['Get a game going', 'Suitcases down, cards out'],
  'Call {gm} and say thanks': ['Thank {gm} in person', 'Ring {gm} up'],
  'Ask {agent} who called': ['Get the real story', 'Make {agent} tell you'],
  'A beach, no phone': ['Sun, sand, nothing', 'Somewhere with no gym'],
  'Home to {mom}\'s couch': ['{mom}\'s house, five days', 'Fly home and eat'],
  'Stay and work': ['Skip the beach, shoot', 'Five days, one gym'],
  'Tell the young guys to rest': ['Preach the nap', 'Sell them on the beach'],
  'Take full credit': ['Call it a training trip', 'Say you planned it'],
  'Own the photo': ['Laugh at the photo', 'Frame the photo'],
  'Stay late this week': ['Work it off', 'Extra hours, no comment'],
  'Buy Doris a bow': ['Put a ribbon on Doris', 'Dress Doris up'],
  'Show {trook} the drill': ['Teach it to {trook}', 'Hand {trook} the drill'],
  'Take two days now': ['Finally sit down', 'Go to bed, stay there'],
  'Push through it': ['Grind it out', 'Tape up and go'],
  '"They\'ll remember this"': ['"Check back in April"', '"I\'ll handle it"'],
  'Congratulate the guys who made it': ['Text every one of them', 'Send them all a text'],
  'Send the voters a card': ['Write to the voters', 'Mail the voters a note'],
  'Say it got to you': ['Tell the truth', 'Be honest about it'],
  'Guard somebody for real': ['Get in a stance', 'Turn it into a game'],
  'Throw it off the glass': ['Go for the big dunk', 'Give them a show'],
  'Sub out, enjoy the view': ['Take a seat, look around', 'Let the kids finish'],
  'Say you\'re the MVP': ['Make your case', 'Vote for yourself'],
  'Talk about the team': ['Name your teammates', 'Thank everybody else'],
  'Sit out the interviews': ['Skip the podium', 'One-word answers'],
  'Text him congrats': ['Send him a note', 'Message him first'],
  'Save the speech': ['Record the speech', 'Keep the speech'],
  'Put it at {mom}\'s house': ['Give it to {mom}', 'Let {mom} polish it'],
  'Lean into it': ['Own the bench', 'Sell the shirt'],
  'Credit the second unit': ['Thank the bench guys', 'Say it\'s all five'],
  'Fill {trook}\'s car with popcorn': ['Popcorn in {trook}\'s car', 'Popcorn. {trook}\'s back seat.'],
  'Set the pace yourself': ['Lead the line', 'Wake them all up'],
  'Promise him one': ['Point at the camera for him', 'Dedicate the next one'],
  'Play cards for an hour': ['Deal him a hand', 'Let him deal'],
  'Bring the whole team': ['Get the guys down here', 'Call the team bus'],
  'Put it on your back': ['Take it over', 'Demand the ball', 'Go win it'],
  'Win it with a stop': ['Lock it down', 'Get the last stop'],
  'Keep the group calm': ['Slow everybody down', 'Talk in the huddle'],
  'Tell her the truth': ['List what hurts', 'Come clean'],
  '"Never better"': ['"Ready to go"', '"What knee?"'],
  'Shoes off, into the stands': ['Throw your shoes up there', 'Leave in your socks'],
  'Shake every hand': ['Thank the whole building', 'One slow lap'],
  'Round it up': ['Who\'s counting?', 'Say it the nice way'],
  'Tell {gm} what\'s missing': ['Give {gm} your list', 'Say it straight to {gm}'],
  'Book the gym for Monday': ['Start over on Monday', 'Eight a.m. Monday'],
  'Frame the schedule': ['Hang it in the hall', 'Put the schedule up'],
  'Thank {trainer}': ['Hug {trainer}', 'Give {trainer} the credit'],
  '"A. Next question."': ['"A, and I\'m being shy"', '"An A. Print it."'],
  '"C. I can do more."': ['"C. Ask me next year."', '"Incomplete."'],
  'Go stand under it': ['Walk over and look up', 'Take a selfie with it'],
  'Ask for the whole team': ['Tell them to add the guys', 'Share the wall'],
  'Give him the jersey': ['Take it off, hand it over', 'Sign it and give it'],
  'Sign the sign': ['Grab a marker', 'Sign it and write a note'],
  'Write {topp}': ['Vote for {topp}', 'Put down {topp}'],
  'Write your own name': ['Vote for yourself', 'Pick the guy in the mirror'],
  'Call the series': ['Guarantee it', 'Promise them the next one'],
  'Film until two': ['Find their one bad habit', 'Live in the film room'],
  'Smile and say nothing': ['Just wink', 'Let the clip talk'],
  'Read it out loud': ['Own the quote', 'Say it again, louder'],
  'Scrimmage like it counts': ['Practice hard all week', 'Keep the legs angry'],
  'Go home and be a person': ['Disappear for a few days', 'Be normal for a week'],
  'Say you never doubted it': ['"Never in doubt"', '"Told you so"'],
  'Thank the bench': ['Credit the bench guys', 'Name the bench, one by one'],
  'Ask for the ball': ['Demand the ball', 'Clap for it', '"Me. Right now."'],
  'Ask for their best man': ['Take their best man', 'Call the matchup', '"I\'ve got him"'],
  'Say something to the room': ['Stand up on the plane', 'Talk to the group'],
  'Get everybody you love a seat': ['Fly the whole family in', 'Two rows of family'],
  'Walk to the arena': ['Walk in with the fans', 'Skip the car today'],
  'Use the back door': ['Slip in the side', 'Take the loading dock'],
  'Give her two full days': ['Do whatever she says', 'Live on the table'],
  'Practice anyway': ['Go through all of it', 'Tape it up and go'],
  'Stay ready': ['Keep warm the whole night', 'Be ready for one call'],
  'Be the loudest man there': ['Yell until it hurts', 'Bring the noise'],
  '"Good. Keep it that way."': ['"Nobody sees us coming"', '"Perfect"'],
  'Enjoy tonight': ['One night off', 'Turn the music up'],
  'Watch every minute': ['Watch every game', 'Sit down and watch it'],
  'Go somewhere warm': ['Get on a plane', 'Find a beach'],
  'Go around the room': ['Talk to every man', 'Hug everybody'],
  'Keep the jersey on': ['Don\'t change yet', 'Just sit there'],
  'Walk straight off': ['Head for the tunnel', 'Skip the line'],
  'Ask what they saw': ['Ask for the truth', 'Ask how they beat you'],
  'Trade jerseys with one of them': ['Swap shirts with one of them', 'Find the man you guarded'],
  'Sit up front, alone': ['Take the front seat', 'Sit by yourself'],
  'An envelope for each': ['Cash and a note', 'Tip everybody big'],
  'Cook for them': ['Make them breakfast', 'Grill in the parking lot'],
};

/* The round a playoff beat is about: the one just played, not the one ahead. */
const poRound = (L) => { const R = L.season.po.results; return R.length ? ROUNDS[R[R.length - 1].round] : 'Play-in'; };
function beatCard(L, slot, b, k) {
  const r = rngAt(L, 'beatsay:' + slot + ':' + b.id), way = k.key != null ? ':' + k.key : '';
  k.club = nick(L.team);
  const titles = (b.when && b.when(L, k)) || beatPart(b.t, k), texts = beatPart(b.x, k);
  return {
    id: b.room ? 'beat_room' : 'beat', kind: 'event', key: 'beat:' + slot + ':' + b.id,
    eyebrow: slot === 'po' ? (k.key !== undefined && k.pg ? poRound(L) + ' · Game ' + k.pg : poRound(L) + ' ' + L.year) : b.night || (k.g && k.opp) ? 'Game ' + k.g + ' · ' + (k.at || 'vs') + ' ' + k.opp : BEAT_MONTH[slot] + ' ' + (slot === 'pre' || slot === 'early' ? L.year - 1 : L.year),
    scene: b.tag, title: beatFill(freshPick(L, 'bt:' + b.id + way, titles, r), k), text: beatFill(freshPick(L, 'bx:' + b.id + way, texts, r), k),
    ctx: Object.assign({ b: b.id, slot, k, y: L.year, t: L.team }, b.room ? { room: b.room } : {}),
    options: beatOpts(L, b, k).map((o) => ({ label: beatFill(o.l, k), hint: beatFill(o.sub, k) })),
  };
}
/* Whose building game n of a series was in: the higher seat has 1, 2, 5 and 7. */
function poHome(L, x, n) {
  const s = L.season, po = s.po, hi = x.round < 3 ? po.field[po.cf].indexOf(L.team) < po.field[po.cf].indexOf(x.opp) : s.recs[L.team].w >= s.recs[x.opp].w;
  return hi === ([1, 1, 0, 0, 1, 0, 1][n - 1] === 1);
}
/* A stretch deals: what an earlier answer left first, then what is true of
   this stretch. Two at the most, and one when the table is already full. */
function dealBeats(L, slot) {
  const s = L.season;
  if (!s || !L.team || L.stage !== 'nba' || s.amateur || L.retired || L.flags.banned) return;
  const F = beatFacts(L, slot), r = rngAt(L, 'beat:' + slot), out = [];
  if (slot === 'po' && !F.P) return;
  let n = slot === 'pre' ? (r() < BEAT_PACE.pre ? 1 : 0) : slot === 'po' ? (r() < BEAT_PACE.po ? 1 : 0) : 1 + (r() < BEAT_PACE.two[slot] ? 1 : 0);
  if (L.pending.length >= BEAT_PACE.full) n = Math.min(n, 1);
  /* One night is one card: a game a moment or another beat is about is taken. */
  const taken = {};
  for (const c of L.pending) if (c.kind === 'moment' && c.ctx.g) taken[c.ctx.g] = 1;
  const free = (k) => !k.g || !taken[k.g];
  const deal = (b, k) => { if (k.g) taken[k.g] = 1; out.push({ b, c: beatCard(L, slot, b, k) }); };
  const left = [];
  for (const q of s.btq || []) {
    const b = BEATS[q.b], i = BEAT_SLOTS.indexOf(slot);
    /* The club it was about, or it is somebody else's story now. */
    if (!b || q.t !== L.team) continue;
    const k = q.at.indexOf(slot) >= 0 && out.length < 2 ? b.f(L, F, q.d) : null;
    if (k && free(k)) { deal(b, k); continue; }
    if (q.at.some((a) => BEAT_SLOTS.indexOf(a) > i || a === 'po')) left.push(q);
  }
  s.btq = left;
  const seen = L.flags.bt || (L.flags.bt = {}), now = s.bt || (s.bt = {});
  /* Everything true of a stretch can be resting at once. A quiet stretch is the
     thing this is here to end, so then the longest rested comes back early. */
  const find = (rested) => {
    const open = [];
    for (const id of BEAT_IDS) {
      const b = BEATS[id], h = seen[id];
      if (b.at.indexOf(slot) < 0 || now[id] || (h && L.year - h[0] < (rested ? b.gap || BEAT_PACE.gap : Math.min(b.gap || BEAT_PACE.gap, 2)))) continue;
      const k = b.f(L, F);
      if (k && free(k)) open.push({ b, k, y: h ? h[0] : 0, w: b.w / (1 + (h ? h[1] : 0) * 1.2) });
    }
    return open;
  };
  while (out.length < n) {
    let open = find(true);
    if (!open.length && !out.length && slot !== 'pre') { open = find(false); const y = Math.min(...open.map((o) => o.y)); open = open.filter((o) => o.y === y); }
    const x = weighted(r, open, (o) => o.w);
    if (!x) break;
    now[x.b.id] = 1;
    seen[x.b.id] = [L.year, (seen[x.b.id] ? seen[x.b.id][1] : 0) + 1];
    deal(x.b, x.k);
  }
  /* In the order it happened: the nights and the weeks before whatever the
     end of the stretch put on the table, and the break after it. */
  const front = out.filter((x) => !x.b.end).sort((a, c) => (a.c.ctx.k.g || 99) - (c.c.ctx.k.g || 99)).map((x) => x.c);
  const back = out.filter((x) => x.b.end).map((x) => x.c);
  /* October comes after camp, so before tip-off a beat is the last word. */
  L.pending = slot === 'pre' ? L.pending.concat(front, back) : front.concat(L.pending, back);
}
/* A beat waiting behind another card can outlive what it is about: the card in
   front sent him to Europe, or to another club. It is not asked then. */
function beatsStale(L) {
  if (!L.pending.some((c) => c.ctx && c.ctx.b && c.kind === 'event')) return;
  L.pending = L.pending.filter((c) => !(c.ctx && c.ctx.b && c.kind === 'event') || (L.season && L.season.year === c.ctx.y && L.team === c.ctx.t));
}
/* The ball in your hands, or a man in front of you, in the game the card is
   about. It is the moment card every other night uses, so the court, the
   possession and the odds are the ones the game already has, and whether the
   night was won is still the box score's. */
const BEAT_PLAY = { o: ['buzzer', 'ft', 'post', 'lob', 'poster'], d: ['stop', 'steal', 'block'] };
function beatMoment(L, card, side) {
  const k = card.ctx.k, r = rngAt(L, 'beatplay:' + card.key);
  const id = weighted(r, BEAT_PLAY[side], (m) => MOMENTS[m].w(L)) || (side === 'o' ? 'buzzer' : 'stop');
  const m = MOMENTS[id], opts = m.opts(L);
  const ctx = { m: id, opp: k.c, plays: opts.map((o) => o.play || null), won: k.won, g: k.g, home: k.at === 'vs' ? 1 : 0, mate: duelMate(L, 'beat:' + card.key), b: card.ctx.b };
  if (mateIsReal(L)) ctx.mateReal = 1;
  /* A playoff night is a game of a series, not of a stretch. */
  if (k.pg) { ctx.po = { round: L.season.po.results[L.season.po.results.length - 1].round, n: k.pg }; delete ctx.g; }
  L.pending.unshift({ id: 'moment', kind: 'moment', key: 'moment:' + L.year + ':' + card.ctx.slot + ':' + card.ctx.b, eyebrow: card.eyebrow, scene: m.scene, title: m.title, text: m.text(L, k.opp), ctx,
    options: opts.map((o) => ({ label: o.label, hint: o.hint })) });
}
/* The answers to a beat (choose() runs them). `won` is the box score of the
   night the card was about. A gamble says how it went in its tone, and never
   in `made`, which is a shot (the outcome sheet reads it as one). */
ANSWER.beat = function(L, card, i, opt, rng, beats, touch, touches) {
  let text = '', tone = '', made = null, won = null, shots = null, contest = null;
  const b = BEATS[card.ctx.b], k = card.ctx.k, o = b && beatOpts(L, b, k)[i];
  if (!o) return { text, tone, made, won, shots, contest };
  let x = o;
  let off = true;
  if (o.p != null) { off = rng() < clamp(typeof o.p === 'function' ? o.p(L) : o.p, 0.1, 0.9); if (!off) x = o.no; tone = off ? 'good' : 'bad'; }
  if (o.won) { won = !!k.won; tone = won ? 'good' : ''; }
  const names = (o.rel || []).map(([tok, d, note]) => [tok, d, note, peopleKey(L, tok)]);
  if (x.fx) bump(L, x.fx);
  applyRel(L, names);
  if (off) moveRep(L, o.rep[0], o.rep[1]);
  text = beatFill(typeof x.s === 'object' ? x.s[k.won ? 'W' : 'L'] : x.s, k);
  /* Below the rotation there is no last possession to ask for: a man who
     plays fourteen minutes a night is let down gently, by the box score. */
  if (o.play) {
    if (roleOf(L).min >= 18) beatMoment(L, card, o.play);
    else { won = !!k.won; tone = won ? 'good' : ''; text = beatFill(won ? 'You ask. You watch the end from the bench. A win anyway.' : 'You ask. You watch the end from the bench. A loss.', k); }
  }
  if (o.then) {
    const [id, at, d] = o.then, s = L.season;
    /* What a comeback is set against: the card's own facts, and where he stood. */
    if (s) (s.btq = s.btq || []).push({ b: id, at: at.split(' ').filter((a) => BEAT_SLOTS.indexOf(a) > BEAT_SLOTS.indexOf(card.ctx.slot) || a === 'po'), t: L.team, d: Object.assign({ k, min: Math.round(roleOf(L).min), avg: s.gp ? perGame(s).pts : 0 }, d) });
  }
  return { text, tone, made, won, shots, contest };
};
ANSWER.beat_room = ANSWER.beat;
