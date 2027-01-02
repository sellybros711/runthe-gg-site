/* Run The Course: every number the game plays, as data.
 *
 * Nothing in the simulation, the renderer or the page holds a tuning number
 * of its own. Change a value here and the game changes with no code edit
 * (test/config.test.mjs holds that). Bump VERSION when a value changes: a
 * filed shift carries the version it was played on.
 *
 * Numbers for later phases (unlock costs, staff, the real-time layer) are
 * recorded now so earlier phases fit them. Nothing reads them yet. */
export const GAME = Object.freeze({ name: 'Run The Course', slug: 'course', logo: '/course/logo.svg' });

/* THE HOLES' UPGRADES: one entry a hole, the same three steps on every one (economy.holeSteps), dearer by `band` as the course goes on */
const holeUps = () => { const o = {}; for (let n = 1; n <= 18; n++) o['hole_' + n] = Object.assign({ name: 'Hole ' + n, hole: n, max: 4, costs: [145, 850, 2600], band: n < 4 ? 0.65 : n < 10 ? 1 : 1.5, fee: 0.25 }, n > 3 ? { needs: 'hole_' + n } : {}); return o; };

export const CONFIG = {
  version: 52,
  schema: 1,

  shift: {
    tick: 10,                 // simulation ticks a second
    dawnS: 55,                // the mowing phase before the gates open (six greens since 2026-11-30)
    /* THE FIRST DAY HOOKS (the owner, 2026-12-03: "it doesn't do a good job at pulling in a user right away"). On day one
       the gates open after `dawnS`, every green starts freshly cut at `green`, and the first group walks in at once, so
       a new player is taking money within seconds. Mowing at dawn starts on day two. */
    day1: { dawnS: 3, green: 95 },
    openS: 210,               // gates open, 7:00 to 19:00 in game
    closeMaxS: 210,           // after closing, groups still out get this long to finish (150 until some groups walked again: a slow foursome on foot from the back nine needs it)
    /* NO WAITING AT THE CLOSE (the owner, 2026-12-03: "waiting for the last group to finish is annoying and redundant").
       Once the gates close every station serves the last groups by itself, and the page runs the close `closeSpeed` times
       as fast, so the day's card is seconds away. */
    closeSpeed: 12,
    /* NO WAITING BEFORE IT EITHER (the owner, 2026-12-23: "the day speeds up once the last group is off the first tee and
       nothing needs you, slowing again if something does"). The page runs that stretch `fastSpeed` times as fast (main.js calm).
       AND THE WHOLE DAY ONCE THE CREW HAS IT (the owner, 2026-12-23: "eventually have your course be run for you by all your staff"): with
       somebody hired at every station a golfer can come to, it runs that fast from the gates opening (sim.js handsFree).
       A touch on the course gives normal speed back until `handsS` seconds after you let go or stop walking, and a job you
       run by hand gives it back `aheadS` seconds before it can start. Pacing only: the sim never reads these three. */
    fastSpeed: 8, handsS: 5, aheadS: 4,
    afterMaxS: 300,           // after hours has no clock for the player; this is only the longest it can run
    lastTeeS: 90,             // no tee time later than this into the open phase (130 until six holes; 120 until the owner's "earlier last tee", both 2026-11-30)
    firstTeeS: 6,
    clockOpen: 7, clockClose: 19,
    walk: 5.6, mower: 10, cart: 14.5,      // units a second (walking was 4: the owner found it too slow, 2026-11-30; the mower was 7.5 until six greens, the same day)
    cartDrift: 0.25, mowerDrift: 0.5,     // share of the wanted speed gained a tick
    golferWalk: 4, golferCart: 8,
    carry: 2,
    rings: { checkin: 2.5, sendoff: 1, mow: 3, keys: 1.5, snack: 1.5, range: 2, bev: 1.5, halfway: 2.5 },
    ringR: 2.2, padR: 2.4, enterR: 1.5, leaveR: 2.6,
    teeGapS: 9,               // minimum gap between groups sent off tee 1 when they walk; groups that ride close it (golfers.cartFactor; sim.js sheetPlan)
    sheetSlack: 1.1,          // tee times are this much further apart than the gap, so a tee that is kept up with never backs up
    watchdogS: 75             // a group that has not advanced in this long is moved on
  },

  golfers: {
    groupsDay1: 5,
    gentleDays: 1,            // on the first days nobody is very slow: a jam out on the course is nothing a new player can fix
    bookingsPerStar: 0.5,     // 50% more groups a star above 2.0
    sizeOdds: [0.15, 0.35, 0.20, 0.30],
    tierOdds: { scratch: 0.05, good: 0.2, average: 0.4, hacker: 0.25, beginner: 0.1 },
    paceOdds: { veryFast: 0.05, fast: 0.2, normal: 0.5, slow: 0.2, verySlow: 0.05 },
    paceFactor: { veryFast: 0.7, fast: 0.85, normal: 1.0, slow: 1.3, verySlow: 1.6 },
    sizeFactor: [0.6, 0.8, 0.9, 1.0],
    holeS: { 3: 10, 4: 14, 5: 18 },       // a foursome's time on a hole, by par (14, 20, 26 until 2026-11-30: the owner, "Speed up pace of play")
    roundS: 60,               // the most a round's holes take together (66 until 2026-12-22: the par 5 backed up behind a full sheet); more holes play each one quicker (sim.js startShift)
    /* EIGHTEEN HOLES (the owner, 2026-12-01: "Speed up pace of play so golfers can play 18 if they want to and it doesn't
       run so far overtime"). Past nine holes the cap grows toward roundS18 at eighteen, so a full round plays each hole
       quicker still and is in by close. With all eighteen open, a group plays 18 at its kind's `full` share; the rest play
       one nine, from the 1st tee or the 10th, and pay for nine. */
    roundS18: 96,
    /* CARTS ARE A REAL FLEET (the owner, 2026-12-22: "The pace of play should increase with the carts you buy and upgrade,
       you should be able to book more tee times with more carts"). The barn holds `fleet` carts at level 1 and
       `upgrades.cart_barn.carts` more each level. A cart takes `cartRiders`. A group rides only if enough carts are in the
       barn when it checks in, and hands them back when it finishes; the rest walk. A group that rides plays a hole in
       `cartFactor` of the time (less `pace` a level), so the course clears sooner, the tee sends groups closer
       together, and the day has room for more tee times. */
    cartFactor: 0.73, fleet: 6, cartRiders: 2,
    patience: { counter: 25, tee1: 30, course: 40 },
    /* THE THREE KINDS OF GROUP. Each multiplies a group's patience at the counter and on tee 1 (the
       waits your service decides; out on the course everyone waits the same), its time on a hole, its tip and
       what it spends on extras (cart, snack, range balls), and weighs its review its own way.
       On the gentle first days every group is a regular. */
    typeOdds: { regular: 0.5, rush: 0.25, tourist: 0.25 },
    types: {
      regular: { name: 'Regulars', patience: 1, pace: 1, tip: 1, spend: 1, full: 0.6, weights: null },
      rush:    { name: 'Rush', patience: 0.75, pace: 0.9, tip: 1.5, spend: 0.5, full: 0.2, weights: { condition: 0.15, pace: 0.45, service: 0.30, design: 0.10 } },
      tourist: { name: 'Tourists', patience: 1.35, pace: 1.15, tip: 1, spend: 1.75, full: 0.5, weights: { condition: 0.35, pace: 0.15, service: 0.20, design: 0.30 } },
      /* only at a public course (economy.tiers) */
      league:  { name: 'League', patience: 1, pace: 0.85, tip: 0.8, spend: 1.25, full: 0.8, weights: { condition: 0.25, pace: 0.40, service: 0.25, design: 0.10 } }
    }
  },

  /* THE DAY'S EVENT. From `fromDay` on, a day has one with this chance, drawn by these odds.
       outing  that share more groups booked
       rain    every green starts the day this much rougher
       heat    snack sales times `snack`; patience at the counter and on tee 1 times `wait`
       critic  one group's review counts `weight` times */
  /* YOUR REGULARS (the owner, 2026-12-01: "Named regulars"). A cast you meet one at a time, every `meetEvery`
     days from `fromDay`. Up to `maxDay` play a day, each leading one group, in their own clothes. Each has
     what they care about (`likes`, the review weights in `likes` below) and a mood, `love`, 0 to 100:
     a happy round adds `happy`, an unhappy one takes `sad`, a walk off takes `walkOff`. Below `away` they
     sit out `awayDays` days and come back at `back`, ready to give you another shot. At `friend` or more they bring a friend (a group of three or fewer grows by one).
     They tip up to `tip` more at full love. Their lines are on the day's card; `arcs` are the visits that
     have a story line of their own.
     Each has a `face` of their own: hair and its color, a beard, a hat, glasses, a build (render.js lookA), so a
     regular is known on sight.
     EARNED, NOT ANNOUNCED (the owner, 2026-12-01: "someone shouldn't be a regular until playing a few times
     consistently"). A new one comes as a stranger: no name on the tee sheet. After the round they stop to chat,
     say who they are and that they'll be back. From then they are a familiar face, by name. On visit `becomeAt`
     they are a regular, and only a regular tips more, brings a friend, has stories or turns up in a situation. */
  regulars: {
    fromDay: 2, meetEvery: 3, maxDay: 3, tip: 0.5, arcs: [5, 10, 20], becomeAt: 3,
    /* what a stranger says after the first round, after their own hello (`hi`), on a good round or a poor one */
    meet: { good: "Nice little course. I'll be back.", bad: 'Rough day. Might give it another try.' },
    joined: 'Same time next week.',
    love: { start: 50, happy: 8, sad: 12, walkOff: 30, away: 25, awayDays: 2, back: 45, friend: 80 },
    likes: {
      greens:  { name: 'the greens', w: { condition: 0.55, pace: 0.15, service: 0.15, design: 0.15 } },
      pace:    { name: 'a quick round', w: { condition: 0.15, pace: 0.55, service: 0.15, design: 0.15 } },
      service: { name: 'good service', w: { condition: 0.15, pace: 0.15, service: 0.55, design: 0.15 } },
      looks:   { name: 'a pretty course', w: { condition: 0.20, pace: 0.15, service: 0.15, design: 0.50 } }
    },
    cast: [
      { id: 'dale', name: 'Dale', likes: 'greens', type: 'regular', look: 101, face: { fem: false, hair: 'short', hairC: 'grey', beard: 'tache', hat: 'flatcap', specs: 'none', top: 'vest', h: 1.0, w: 1.05, hatC: 4 },
        hi: "Name's Dale. I play every week. Keep those greens quick.", happy: 'Greens rolled true. See you next week.', sad: 'Greens were shaggy. I noticed.',
        arc: { 5: 'Dale brought you a hat from his old club. He says yours is better now.', 10: 'Dale asked if he can keep his own clubs here.', 20: 'Dale says this is his home course now.' } },
      { id: 'linda', name: 'Linda', likes: 'pace', type: 'rush', look: 214, face: { fem: true, hair: 'bun', hairC: 'dark', beard: 'none', hat: 'visor', specs: 'glasses', top: 'collar', h: 0.98, w: 0.92, hatC: 0 },
        hi: "I'm Linda. I've got a 2:00 meeting. Every single time.", happy: "In and out. That's how I like it.", sad: 'I was late for my meeting. Again.',
        arc: { 5: 'Linda booked her whole office for Friday.', 10: 'Linda wants a company rate. She means it.', 20: 'Linda closes every big deal out here now.' } },
      { id: 'earl', name: 'Big Earl', likes: 'service', type: 'tourist', look: 327, face: { fem: false, hair: 'bald', hairC: 'brown', beard: 'full', hat: 'bucket', specs: 'none', top: 'plain', h: 1.08, w: 1.2, hatC: 3 },
        hi: "Big Earl. I'm here for the hot dogs, honestly.", happy: 'Best dog in the county. Golf was fine too.', sad: "Nobody looked after us. Earl's hungry.",
        arc: { 5: 'Earl named a hot dog after you.', 10: 'Earl is bringing his bowling league.', 20: 'Earl wants his photo on the clubhouse wall.' } },
      { id: 'rosa', name: 'Rosa', likes: 'looks', type: 'tourist', look: 438, face: { fem: true, hair: 'long', hairC: 'black', beard: 'none', hat: 'none', specs: 'none', top: 'stripe', h: 0.96, w: 0.92 },
        hi: "I'm Rosa. I paint golf courses. Make it pretty.", happy: "I'm painting your course tonight.", sad: 'Nothing here worth painting yet.',
        arc: { 5: 'Rosa hung one of her paintings in your clubhouse.', 10: 'People buy her paintings and ask where this is.', 20: "Rosa's painting of your course is in the town library." } },
      { id: 'marty', name: 'Marty', likes: 'pace', type: 'regular', look: 549, face: { fem: false, hair: 'bald', hairC: 'white', beard: 'full', hat: 'cap', specs: 'glasses', top: 'collar', h: 0.94, w: 1.0, hatC: 2 },
        hi: "Marty. Retired. I play fast because I'm old.", happy: 'Quick round. My knees thank you.', sad: 'I aged a year out there.',
        arc: { 5: 'Marty started a dawn club. Four guys, every day.', 10: 'Marty taught a kid to putt on your practice green.', 20: "Marty wants his name on a bench by the first tee." } },
      { id: 'gus', name: 'Gus', likes: 'greens', type: 'regular', look: 652, face: { fem: false, hair: 'short', hairC: 'white', beard: 'tache', hat: 'cowboy', specs: 'none', top: 'plain', h: 1.02, w: 1.1, hatC: 3 },
        hi: "I'm Gus. I kept the greens at the old muni for 30 years.", happy: "You cut 'em like I used to.", sad: "I'd have had that green mowed by six.",
        arc: { 5: 'Gus left you his old mower manual.', 10: "Gus says your greens beat his. He's fibbing, but it's nice.", 20: 'Gus came out of retirement to rake your bunkers. For free.' } },
      { id: 'patty', name: 'Patty', likes: 'service', type: 'rush', look: 763, face: { fem: true, hair: 'afro', hairC: 'red', beard: 'none', hat: 'none', specs: 'none', top: 'collar', h: 0.97, w: 1.0 },
        hi: 'Patty. I run the diner. I know good service.', happy: "Quick check in. Friendly. I'd hire you.", sad: 'We waited at the counter forever.',
        arc: { 5: 'Patty put your course on the diner specials board.', 10: "Patty's whole diner crew plays here on Mondays.", 20: 'Patty says you run a better shop than she does.' } },
      { id: 'tommy', name: 'Tommy', likes: 'looks', type: 'regular', look: 874, face: { fem: false, hair: 'flat', hairC: 'blonde', beard: 'none', hat: 'none', specs: 'none', top: 'stripe', h: 0.9, w: 0.88 },
        hi: "I'm Tommy. I'm 15 and I'm going pro.", happy: "This course is legit. Best round of my life.", sad: 'Kinda boring holes, no offense.',
        arc: { 5: "Tommy's dad got him a season pass. Here.", 10: 'Tommy made the high school team.', 20: 'Tommy won the state junior title. He thanked your course.' } },
      { id: 'deb', name: 'Deb', likes: 'service', type: 'tourist', look: 985, face: { fem: true, hair: 'pony', hairC: 'blonde', beard: 'none', hat: 'visor', specs: 'shades', top: 'plain', h: 0.97, w: 0.94, hatC: 1 },
        hi: "Hi, I'm Deb. First time golfing. Be nice.", happy: "I didn't know golf could be fun!", sad: "I felt rushed and lost. Maybe golf's not for me.",
        arc: { 5: 'Deb bought her own clubs.', 10: 'Deb finally made a par. She called her mom.', 20: "Deb's teaching her friends now. Here." } },
      { id: 'ray', name: 'Coach Ray', likes: 'pace', type: 'regular', look: 96, face: { fem: false, hair: 'short', hairC: 'black', beard: 'goatee', hat: 'cap', specs: 'shades', top: 'collar', h: 1.06, w: 1.08, hatC: 4 },
        hi: 'Coach Ray. I coach the high school team. Time is money.', happy: 'Good pace. My kids could learn from this place.', sad: 'Too much standing around. Not on my watch.',
        arc: { 5: "Coach Ray's team practices on your range now.", 10: 'Coach Ray wants to host a team match here.', 20: "Coach Ray's team won state. They're celebrating here." } }
    ]
  },

  events: {
    fromDay: 3, chance: 0.6,
    odds: { outing: 0.3, rain: 0.25, heat: 0.25, critic: 0.2 },
    /* once the rival is across the road, it can run a sale: `sale.bookings` fewer groups that day */
    oddsRival: { outing: 0.25, rain: 0.2, heat: 0.2, critic: 0.15, sale: 0.2 },
    outing: { bookings: 0.3 }, rain: { greens: 25 }, heat: { snack: 2, wait: 0.8 }, critic: { weight: 4 }, sale: { bookings: 0.25 }
  },

  /* YOUR COURSE'S NAME AND COLOURS (the owner, 2026-12-01: "Name and colors"). From the menu, any time. The name
     (up to `nameMax` letters, digits, spaces and . ' &) is on the gate sign, in the paper and in the menu. The club
     colour is on the flags, awnings, carts and umbrellas; the roof and walls are the clubhouse's (two shades each). */
  brand: {
    nameMax: 24,
    club: { orange: 0xff6a13, red: 0xd63a2f, blue: 0x2f6fd0, green: 0x2f8a5a, purple: 0x7a4fc2, gold: 0xe9b93a, navy: 0x23395b },
    roof: { green: [0x2f6b52, 0x3a7d60], slate: [0x3b4a5a, 0x4c5d6e], red: [0x8f3a2c, 0xa3473a], blue: [0x2c4f7a, 0x3a6290], brown: [0x6b4a32, 0x7d5a3f] },
    wall: { cream: [0xf6efe0, 0xfff3d6], white: [0xf4f4f0, 0xffffff], sand: [0xe6d2a8, 0xf0dfba], sage: [0xd2e0cb, 0xdeead8], grey: [0xd3d7db, 0xe2e6ea] }
  },

  /* MANAGER SITUATIONS (the owner, 2026-12-01: "unique situations that you're put in on the golf course as a
     manager"). From `fromDay`, on `chance` of days, one comes up at dawn, from its own seed stream, never one seen in
     the last `rest` days. The player picks a choice before the gates close; the first choice is what happens if they
     do not. `need` says when it can come up (a pad built, a hire, a regular met).
     MONEY IS A SHARE OF THE DAY (the owner, 2026-12-23: a decision never wins the day by itself). What a choice pays (`cash`)
     and what it takes (`cost`) are shares of the club's usual day, the running average the goal is made from, to the
     nearest `step` dollars (sim.js payOf). They were dollars: $150 was more than an early day's goal and nothing on day 200.
     A plain day's goal is economy.goal.share of that same usual day, so a share of 0.2 is a quarter of the goal.
     What a choice does, `fx`:
       cash      paid to you now. It counts toward the day's goal
       greens    added to every open green's condition
       groups    more groups walking in through the day
       reviews   reviews left now, each a star rating
       fee, pat, tip   today's fees, patience and tips times this
       love      added to the regular the situation is about
       baskets   range baskets left
       carts     carts added to today's fleet (below zero, out of it) */
  situations: {
    fromDay: 4, chance: 0.75, rest: 8, step: 5,
    list: [
      { id: 'sprinkler', text: 'A sprinkler burst by the 2nd green. Water everywhere.',
        choices: [{ label: 'Let it go', say: 'The greens took a beating.', fx: { greens: -15 } }, { label: 'Call a plumber', cost: 0.1, say: 'Fixed by nine. Greens are fine.', fx: {} }] },
      { id: 'wedding', text: 'A wedding party wants photos on the 1st tee this morning.',
        choices: [{ label: 'Say no', say: 'The bride was not thrilled.', fx: {} }, { label: 'Let them shoot', say: 'Lovely photos. The morning ran slow.', fx: { cash: 0.18, pat: 0.85 } }] },
      { id: 'celebrity', text: 'A local TV star just pulled into the lot.',
        choices: [{ label: 'Charge full price', say: 'They paid and left. Polite enough.', fx: { cash: 0.06 } }, { label: 'Comp the round', say: 'They posted about it. Everybody saw.', fx: { reviews: [5, 5, 5] } }] },
      { id: 'bus', text: 'A tour bus pulled in with no booking.',
        choices: [{ label: 'Turn them away', say: 'The bus drove off to Pinecrest.', fx: {} }, { label: 'Squeeze them in', say: 'Two more groups on a busy sheet.', fx: { groups: 2 } }] },
      { id: 'geese', text: 'A flock of geese moved onto the greens overnight.',
        choices: [{ label: 'Live with it', say: 'The greens are a mess.', fx: { greens: -10 } }, { label: 'Hire a goose dog', cost: 0.08, say: 'One border collie. Zero geese.', fx: { greens: 5 } }] },
      { id: 'charity', text: 'A charity asks for half price today for their outing.',
        choices: [{ label: 'Full price', say: 'They went elsewhere.', fx: {} }, { label: 'Half price', say: 'Good cause. Good press.', fx: { fee: 0.5, groups: 2, reviews: [5, 5] } }] },
      { id: 'power', text: 'The power is out at the shop.',
        choices: [{ label: 'Cash only today', say: 'Nobody carries cash. Tips were thin.', fx: { tip: 0.5 } }, { label: 'Rent a generator', cost: 0.08, say: 'Lights on. Business as usual.', fx: {} }] },
      { id: 'water', need: { pad: 'snack_shack' }, text: 'It is going to be a scorcher.',
        choices: [{ label: 'Hope for a breeze', say: 'Hot, cranky golfers.', fx: { pat: 0.9 } }, { label: 'Free water stations', cost: 0.05, say: 'Ice water at every tee. Everyone noticed.', fx: { pat: 1.2 } }] },
      { id: 'reporter', text: 'A reporter wants a tour for a story on local courses.',
        choices: [{ label: 'Too busy', say: 'The story ran without you.', fx: {} }, { label: 'Give the tour', say: 'Nice write up. You fell behind at the counter.', fx: { reviews: [5, 4], pat: 0.9 } }] },
      { id: 'fertilizer', text: 'The supplier has fertilizer on sale today only.',
        choices: [{ label: 'Pass', say: 'Maybe next time.', fx: {} }, { label: 'Stock up', cost: 0.1, say: 'The greens never looked better.', fx: { greens: 20 } }] },
      { id: 'poach', need: { staff: 'greenskeeper' }, text: 'Pinecrest offered your greenskeeper a raise.',
        choices: [{ label: 'Trust them to stay', say: 'They stayed, but took the morning off to think. The greens show it.', fx: { greens: -10 } }, { label: 'Match the raise', cost: 0.12, say: 'They stayed. Loyal and well paid.', fx: { greens: 5 } }] },
      { id: 'camp', need: { pad: 'driving_range' }, text: 'A junior camp wants the range all day.',
        choices: [{ label: 'Say no', say: 'The kids went home.', fx: {} }, { label: 'Host the camp', say: 'Twenty happy kids. No baskets left for anyone else.', fx: { cash: 0.15, baskets: 0 } }] },
      { id: 'birthday', need: { reg: true }, text: "It's {reg}'s birthday today.",
        choices: [{ label: 'A card from the shop', say: '{reg} smiled at the card.', fx: { love: 5 } }, { label: 'Comp the round', cost: 0.03, say: '{reg} told everyone{bar}.', fx: { love: 25 } }] },
      { id: 'complaint', need: { reg: true }, text: '{reg} is upset about slow play last time.',
        choices: [{ label: 'Shrug it off', say: '{reg} is still grumbling.', fx: { love: -10 } }, { label: 'Free bucket of balls', cost: 0.02, say: '{reg} is happy again.', fx: { love: 15 } }] },
      { id: 'league', need: { tier: 'public' }, text: 'A Tuesday league wants a standing tee time.',
        choices: [{ label: 'No standing times', say: 'They found another course.', fx: {} }, { label: 'Book them weekly', say: 'Three more groups, every week. Today too.', fx: { groups: 3, fee: 0.9 } }] },
      { id: 'cart', need: { pad: 'cart_barn' }, text: 'Two carts have flat tires.',
        choices: [{ label: 'Make do', say: 'Two carts sat in the barn all day.', fx: { carts: -2 } }, { label: 'Fix them now', cost: 0.06, say: 'Every cart rolling.', fx: {} }] }
    ]
  },

  /* RECORDS AND TROPHIES (the owner, 2026-12-01: "Records and trophies"). Records are kept with the course; a trophy
     is earned when a record or the course reaches its mark. Each trophy: a name and what it takes. */
  /* RECRUITING (the owner, 2026-12-03, after a game he loved: pay to advertise a job, get a list of candidates with
     strengths and weaknesses, pay the one you pick). A job is posted from its place's card by one of `methods`: the ad
     costs `cost`, brings `n` candidates the next morning, of quality `q` (low to high, 0 to 10), and is offered from the
     chapter `tier`. A candidate has speed and attention (1 to 5; each point from 3 is `spd` on their pace and `att` off
     their beat to notice), a potential (from training.pot up they can become an Expert), maybe a strength, maybe a weakness, and a
     signing fee on top of the ad. Hiring into a filled job replaces who was there: their training goes with them. */
  recruit: {
    spd: 0.04, att: 0.1, amEnd: 12, pmStart: 14,
    /* FIVE SKILLS (the owner, 2026-12-04). Four run 1 to 5. Golf is a handicap, `best` to `worst`, lower is better (below zero is a plus handicap, shown with a +): every
       `per` strokes is a point of golf skill. A better ad finds better golfers (`perQ` strokes a point of ad quality,
       give or take `spread`). `fresh` is the range given to a hire saved before handicaps. Each job leans on two skills
       (economy.staff `skills`): the first sets their pace (`spd` a point), the second how soon they notice (`att`). */
    skills: { hus: { name: 'Hustle' }, foc: { name: 'Focus' }, cha: { name: 'Charm' }, gro: { name: 'Groundskeeping' } },
    /* WHAT A HIRE BRINGS (the owner, 2026-12-05: "a ton of depth to how the attributes impact your course"). On top of
       pace and noticing, every job turns its holder's skills into something the course feels. Each row is
       [skill, what it moves, how much for a point above 3]. A point below 3 costs `under` of that, so a rude clerk
       loses tips, but a cheap first hire does not sink a new course. Golf is the 1 to 5 read off the handicap. What each moves: `tip` the most a group tips (share of the fee),
       `patCounter` `patTee` `patCourse` seconds a group will wait there, `fee` every fee (share), `gear` `snack` `range`
       `practice` `rental` `bar` dollars a golfer, `cut` how fine the greens are cut, `greens` how many a dawn, `wear`
       a share off how fast the greens wear, `pace` every hole played that share faster, `design` the look part of a review. */
    under: 0.5,
    perks: {
      clerk:        [['cha', 'tip', 0.01], ['cha', 'patCounter', 2], ['golf', 'fee', 0.01]],
      starter:      [['cha', 'patTee', 2], ['golf', 'pace', 0.01]],
      seller:       [['cha', 'gear', 0.2]],
      attendant:    [['cha', 'tip', 0.005], ['gro', 'rental', 0.15]],
      cook:         [['cha', 'snack', 0.3], ['cha', 'bar', 0.25], ['foc', 'tip', 0.004]],
      grill:        [['cha', 'halfway', 0.4]],
      greenskeeper: [['gro', 'cut', 2], ['gro', 'greens', 1], ['foc', 'wear', 0.03], ['golf', 'design', 0.005]],
      range_hand:   [['gro', 'range', 0.25], ['golf', 'practice', 0.2]],
      driver:       [['cha', 'tip', 0.005], ['cha', 'patCourse', 1.5]],
      putter:       [],
      pro:          []
    },
    /* THE WHOLE CREW: the average of a skill across everyone on the payroll moves these, a point above 3. `love` is
       added to what a happy round does for a regular's mood. */
    team: [['cha', 'love', 2], ['gro', 'design', 0.01]],
    golf: { best: -4, worst: 30, per: 6, perQ: 2.2, spread: 10, fresh: [10, 28], teach: 14 },   // teach: an ad for somebody to give lessons brings people who play that many strokes better
    /* NO TWO CANDIDATES ALIKE (a tester, 2026-12-24: "gate candidates are near clones, and often one is plainly best"). An ad's list goes round these
       kinds, starting anywhere: what each has over the ad's own quality, in points. `job` the two skills the job leans on, `rest` the others, `pot` how far
       they can go. The signing fee follows from all of it, so quick today, better one day and good company are three prices for three people. */
    kinds: [{ job: 1.2, rest: -0.8, pot: -2.5 }, { job: -1, rest: 0, pot: 2 }, { job: 0, rest: 1.6, pot: -0.5 }],
    /* what a candidate says on their page (the owner's reference, 2026-12-03: one person a page, a line at the foot) */
    hello: ['Thanks for finding me!', 'When do I start?', "I've always wanted to work at a course.", "I'm good with people. Mostly.", "I'll take good care of the place.", 'I can start tomorrow.', 'You will not regret this.', 'I know every rule of golf. Ask me.'],
    methods: [
      { id: 'sign', name: 'Sign on the gate', cost: 40, n: 3, q: [0, 2.5], tier: 'muni' },
      { id: 'paper', name: 'Newspaper ad', cost: 350, n: 4, q: [1.5, 5], tier: 'muni' },
      { id: 'fair', name: 'Job fair', cost: 2500, n: 5, q: [4, 7.5], tier: 'public' },
      { id: 'hunter', name: 'Headhunter', cost: 12000, n: 5, q: [6.5, 10], tier: 'semi' }
    ],
    /* what each does: `pace` on their pace all day, `am` before amEnd, `pm` from pmStart; `delay` on their beat to notice;
       `pot` on their potential; `fee` on their signing fee */
    strengths: {
      quick: { name: 'Quick hands', say: 'Works faster all day.', pace: 0.1 },
      sharp: { name: 'Sharp eyes', say: 'Spots a waiting group sooner.', delay: -0.3 },
      early: { name: 'Early bird', say: 'Much faster in the morning.', am: 0.22 },
      closer: { name: 'Strong finisher', say: 'Much faster in the afternoon.', pm: 0.22 },
      natural: { name: 'A natural', say: 'More likely to become an Expert.', pot: 1 }
    },
    flaws: {
      slow: { name: 'Slow starter', say: 'Sluggish in the morning.', am: -0.22 },
      fades: { name: 'Fades late', say: 'Slows down in the afternoon.', pm: -0.22 },
      dreamer: { name: 'Daydreamer', say: 'Slow to notice a waiting group.', delay: 0.35 },
      greedy: { name: 'Drives a hard bargain', say: 'Asks for a bigger signing fee.', fee: 0.4 },
      set: { name: 'Set in their ways', say: 'Less likely to become an Expert.', pot: -2 }
    }
  },

  /* YOUR GOLFER'S CLOTHES (the owner, 2026-12-01: "customization over their character with unlockable clothing items";
     his picks: colors and pieces, some earned and some bought). One item a slot is worn. An item is free, earned (`mile`
     a milestone reached, `trophy` a trophy, `tier` a chapter reached, `coty` that many Course of the Year wins), or bought
     for `cost` while standing at the Pro Shop. What is worn is saved with the course. */
  wardrobe: {
    slots: { skin: 'Skin', shirt: 'Shirt', pants: 'Pants', hat: 'Hat', hatColor: 'Hat color', glasses: 'Glasses', vest: 'Vest' },
    start: { skin: 'skin1', shirt: 'orange', pants: 'navy', hat: 'cap', hatColor: 'white', glasses: 'none', vest: 'none' },
    items: [
      { id: 'skin1', slot: 'skin', name: 'Light', color: 0xf2c9a0 }, { id: 'skin2', slot: 'skin', name: 'Tan', color: 0xd9a273 },
      { id: 'skin3', slot: 'skin', name: 'Brown', color: 0xa9714b }, { id: 'skin4', slot: 'skin', name: 'Deep', color: 0x6b4430 },
      { id: 'orange', slot: 'shirt', name: 'Course Orange', color: 0xff7a1a }, { id: 'white', slot: 'shirt', name: 'Clubhouse White', color: 0xf4f1e6 },
      { id: 'navy_s', slot: 'shirt', name: 'Navy', color: 0x2f3b52 },
      { id: 'green_s', slot: 'shirt', name: 'Fairway Green', color: 0x3f9a4a, mile: 'holes9' },
      { id: 'sky', slot: 'shirt', name: 'Sky Blue', color: 0x6fbdf0, cost: 300 },
      { id: 'pink', slot: 'shirt', name: 'Flamingo Pink', color: 0xff8fb0, cost: 400 },
      { id: 'red_s', slot: 'shirt', name: 'Members Red', color: 0xc0392b, tier: 'semi' },
      { id: 'lavender', slot: 'shirt', name: 'Lavender', color: 0xb9a3e8, cost: 1200 },
      { id: 'maroon', slot: 'shirt', name: 'Country Club Maroon', color: 0x7a1f2b, tier: 'club' },
      { id: 'black_s', slot: 'shirt', name: 'Tour Black', color: 0x22262b, tier: 'tour' },
      { id: 'gold_s', slot: 'shirt', name: 'Champion Gold', color: 0xe9b93a, coty: 1 },
      { id: 'navy', slot: 'pants', name: 'Navy', color: 0x2f3b52 }, { id: 'khaki', slot: 'pants', name: 'Khaki', color: 0xcbb994 },
      { id: 'gray', slot: 'pants', name: 'Gray', color: 0x6b7280 },
      { id: 'white_p', slot: 'pants', name: 'Tour Whites', color: 0xf2efe6, cost: 500 },
      { id: 'plaid', slot: 'pants', name: 'Lucky Red', color: 0xb3442f, trophy: 'ace' },
      { id: 'black_p', slot: 'pants', name: 'Black', color: 0x22262b, cost: 900 },
      { id: 'cap', slot: 'hat', name: 'Cap' }, { id: 'nohat', slot: 'hat', name: 'No hat' },
      { id: 'visor', slot: 'hat', name: 'Visor', mile: 'regs3' },
      { id: 'bucket', slot: 'hat', name: 'Bucket hat', cost: 600 },
      { id: 'cowboy', slot: 'hat', name: 'Cowboy hat', cost: 3000 },
      { id: 'white', slot: 'hatColor', name: 'White', color: 0xfffaf0 }, { id: 'orange_h', slot: 'hatColor', name: 'Orange', color: 0xff7a1a },
      { id: 'navy_h', slot: 'hatColor', name: 'Navy', color: 0x2f3b52 },
      { id: 'green_h', slot: 'hatColor', name: 'Green', color: 0x2f8a5a, mile: 'public' },
      { id: 'tan_h', slot: 'hatColor', name: 'Straw', color: 0xd8c08a, cost: 250 },
      { id: 'gold_h', slot: 'hatColor', name: 'Gold', color: 0xe9b93a, trophy: 'stars45' },
      { id: 'none', slot: 'glasses', name: 'None' },
      { id: 'shades', slot: 'glasses', name: 'Sunglasses', mile: 'stars4' },
      { id: 'aviators', slot: 'glasses', name: 'Aviators', cost: 1500 },
      { id: 'none', slot: 'vest', name: 'None' },
      { id: 'vest_navy', slot: 'vest', name: 'Navy sweater vest', color: 0x2f3b52, tier: 'club' },
      { id: 'vest_red', slot: 'vest', name: 'Red sweater vest', color: 0x9e2a2b, cost: 2000 },
      { id: 'vest_green', slot: 'vest', name: 'Champion green jacket', color: 0x1f6b3a, coty: 3 }
    ]
  },

  /* TWO CLUBS (the owner, 2026-12-07). After a season won in chapter `tier` (`needTour` of them) the Clubhouse sells the land by the sea.
     Opening a club earns a Legacy star: `legacyFee` more on every green fee, at every club. Each club has its own
     cash. The club you are not at sends you part of its usual day (`take`, a running average that moves `takeBlend`
     toward each day you run it): with a General Manager, `share` of it from level 1 to level `max`, times the part of
     its jobs that are filled; with none, `unmanaged.share` of it, and each day its usual day fades by `fade` and
     every review it holds slips `slip` of a star. */
  /* MOOD BUBBLES over groups (the owner, 2026-12-09): the page only, no rule reads them. A wait shows at `show` of
     the patience and turns angry at `cross`; a green under `shaggy` gets a look and under `rough` a glare; a thought
     on a hole lasts the first `hole` of it; a happy group says so every `happyEvery` holes. */
  mood: { show: 0.35, cross: 0.7, shaggy: 65, rough: 50, hole: 0.3, happyEvery: 3 },
  /* THE GREEN FEE (the owner, 2026-12-09). You set tomorrow's fee: a step off the usual one. `fee` times what a
     golfer pays, `book` times the tee sheet, `spend` times what they buy once they are here (food, practice, carts, the shop: who paid little for
     the round spends it on the rest, which is what a course built for volume lives on), `score` onto each review's score (a dear round is judged harder),
     `tip` times the tips and `pat` times the patience at the counter and on tee 1. The step at `std` changes
     nothing. `grand` is how much of your name (economy.prestige) a golfer will pay for on top. A tournament's field has paid its entry: the step waits a day. */
  price: { fromDay: 3, std: 2, steps: [
    { name: 'Bargain', fee: 0.6, grand: 0, book: 1.7, spend: 1.8, score: 0.04, tip: 0.85, pat: 1.1 },
    { name: 'Cheap', fee: 0.8, grand: 0, book: 1.3, spend: 1.4, score: 0.02, tip: 0.9, pat: 1.05 },
    { name: 'Usual', fee: 1, grand: 0, book: 1, spend: 1, score: 0, tip: 1, pat: 1 },
    { name: 'Dear', fee: 1.25, grand: 0.6, book: 0.74, spend: 1, score: -0.06, tip: 1, pat: 0.9 },
    { name: 'Premium', fee: 1.5, grand: 0.95, book: 0.6, spend: 1, score: -0.12, tip: 1, pat: 0.8 },
    { name: 'Top dollar', fee: 2, grand: 0.8, book: 0.4, spend: 1, score: -0.2, tip: 1, pat: 0.7 }] },
  clubs: { needTour: 1, tier: 'tour', landCost: 400000, takeBlend: 0.3, legacyFee: 0.1,
    gm: { cost: 60000, growth: 1.6, max: 5, share: [0.5, 0.9] },
    unmanaged: { share: 0.2, fade: 0.02, slip: 0.03, floor: 3, least: 2000 },
    lands: { home: { name: 'The Home Club' }, links: { name: 'The Links', buy: 'Buy the land by the sea' } } },
  /* SEASONS (the owner, 2026-12-01). Every `length` days a season ends. A season whose average star rating (each day's
     close) reaches `bar` for its chapter is Course of the Year in its class and pays `prize`; one that falls short pays
     `runnerUp` of it. The bar rises with each chapter, so a bigger stage asks for a better course. */
  seasons: { length: 28, runnerUp: 0.25, bar: { muni: 3.3, public: 3.7, semi: 4.0, club: 4.2, tour: 4.6 },
    prize: { muni: 500, public: 2000, semi: 6000, club: 15000, tour: 40000 } },

  /* MILESTONES (the owner, 2026-12-01: "goals and milestones"): the long road, in order. Each pays `reward` the night it is
     reached (sim.js endShift), whatever order they fall in. The menu shows the next `show` not yet reached, so there is
     always something to aim for and never a wall of them. `kind` is what is counted: holes open, the chapter, stars,
     members, regulars, hires, a place built, how many things are at the top level. */
  milestones: {
    show: 3,
    list: [
      { id: 'regs3', name: 'Three regulars', kind: 'regulars', at: 3, reward: 200 },
      { id: 'regs8', name: 'Eight regulars', kind: 'regulars', at: 8, reward: 500 },
      { id: 'stars4', name: 'Four stars', kind: 'stars', at: 4, reward: 600 },
      { id: 'holes9', name: 'All nine holes', kind: 'holes', at: 9, reward: 800 },
      { id: 'public', name: 'Go Public', kind: 'tier', at: 'public', reward: 800 },
      { id: 'staff', name: 'A full staff', kind: 'staff', at: 7, reward: 1000 },
      { id: 'bar', name: 'Open the 19th Hole', kind: 'built', at: 'bar', reward: 1000 },
      { id: 'stars45', name: 'Four and a half stars', kind: 'stars', at: 4.5, reward: 1500 },
      { id: 'semi', name: 'Go Semi-Private', kind: 'tier', at: 'semi', reward: 2500 },
      { id: 'level10', name: 'Ten things at the top', kind: 'level', at: 10, reward: 2500 },
      { id: 'members50', name: '50 members', kind: 'members', at: 50, reward: 3000 },
      { id: 'pavilion', name: 'Open the Events Pavilion', kind: 'built', at: 'pavilion', reward: 4000 },
      { id: 'holes18', name: 'All eighteen holes', kind: 'holes', at: 18, reward: 6000 },
      { id: 'members100', name: '100 members', kind: 'members', at: 100, reward: 6000 },
      { id: 'club', name: 'Become a Country Club', kind: 'tier', at: 'club', reward: 10000 },
      { id: 'tour', name: 'Become a Tour Stop', kind: 'tier', at: 'tour', reward: 25000 }
    ]
  },

  trophies: [
    { id: 'first_win', name: 'First win', rec: 'wins', at: 1 },
    { id: 'streak3', name: 'Hot streak', rec: 'best', at: 3 },
    { id: 'streak7', name: 'On fire', rec: 'best', at: 7 },
    { id: 'rounds100', name: '100 rounds', rec: 'rounds', at: 100 },
    { id: 'rounds500', name: '500 rounds', rec: 'rounds', at: 500 },
    { id: 'rounds1000', name: '1,000 rounds', rec: 'rounds', at: 1000 },
    { id: 'champ1', name: 'A Championship to remember', rec: 'champs', at: 1 },
    { id: 'champ3', name: 'Major venue', rec: 'champs', at: 3 },
    { id: 'ace', name: 'Hole in one', rec: 'aces', at: 1 },
    { id: 'aces5', name: 'Ace factory', rec: 'aces', at: 5 },
    { id: 'cash500', name: 'Big day', rec: 'cash', at: 500 },
    { id: 'cash2500', name: 'Huge day', rec: 'cash', at: 2500 },
    { id: 'stars3', name: 'Three stars', rec: 'stars', at: 3 },
    { id: 'stars4', name: 'Four stars', rec: 'stars', at: 4 },
    { id: 'stars45', name: 'Four and a half', rec: 'stars', at: 4.5 },
    { id: 'days10', name: '10 days', rec: 'days', at: 10 },
    { id: 'days50', name: '50 days', rec: 'days', at: 50 },
    { id: 'days100', name: '100 days', rec: 'days', at: 100 },
    { id: 'tourney', name: 'Host', rec: 'tourneys', at: 1 }
  ],

  /* DECOR YOU PLACE (the owner, 2026-12-01: "Decor you place"). After hours the Clubhouse card opens the decor
     mode: tap the property to place a piece, anywhere clear of the holes, paths, buildings and pads (`keep`
     more around each). Each piece's `look` adds `lookEach` to the design part of every review, up to `lookMax`.
     Up to `max` pieces. Taking one away gives back `refund` of its price. */
  decor: {
    max: 40, keep: 0.6, lookEach: 0.004, lookMax: 0.12, refund: 0.5,
    kinds: {
      flowers:  { name: 'Flower bed', cost: 30,  look: 2, r: 1.0 },
      hedge:    { name: 'Hedge',      cost: 25,  look: 1, r: 0.9 },
      bench:    { name: 'Bench',      cost: 40,  look: 2, r: 1.0 },
      lamp:     { name: 'Lamp post',  cost: 35,  look: 1, r: 0.5 },
      fountain: { name: 'Fountain',   cost: 180, look: 8, r: 2.1 },
      statue:   { name: 'Statue',     cost: 260, look: 10, r: 1.0 }
    }
  },

  /* MEMBERS (the owner, 2026-12-01: daily dues). A course of chapter `from` starts with `start` members. Each pays `dues` every
     morning, played or not. At the end of a day, a day whose reviews average `happy` or better wins `join` new members a star
     above 3.0; one below `sad` loses `leave`. The most a course can hold is `perHole` for every open hole. */
  members: { from: 'semi', start: 10, dues: 6, happy: 3.8, sad: 3, join: 3, leave: 4, perHole: 6,
    byTier: { club: { dues: 10, perHole: 9 }, tour: { dues: 14, perHole: 12 } } },   // a later chapter's members pay more, and more fit

  /* TOURNAMENTS (the owner, 2026-12-01: "Tournaments"). From `fromDay`, the clubhouse card books one for
     tomorrow, once every `every` days. On the day: `groups` times the groups, every group a foursome, and every review
     counts `weight` times. The day's card has the winner and the top five. Names go round `names`; the field's golfers
     are named from `first` and `last`.
     ITS MONEY IS A SHARE OF THE USUAL DAY, as a decision's is (situations; 2026-12-24): `cost` to book it, and `entry`, which
     the whole field pays between them (sim.js tourneyPay). It was $200, and 1.5 times the fee: with foursomes, all eighteen holes and
     the Championship Tees on top of each other, a late course took four usual days in one. Food, carts and tips come on top. */
  tourney: {
    fromDay: 7, every: 5, cost: 0.4, groups: 1.25, entry: 0.95, weight: 2, board: 5,
    names: ['Spring Classic', "Mayor's Cup", 'Founders Open', 'Harvest Scramble', 'Twilight Invitational', 'Club Championship'],
    first: ['Al', 'Bev', 'Carl', 'Dot', 'Ed', 'Fran', 'Hank', 'Ivy', 'Jo', 'Ken', 'Lou', 'Mo', 'Ned', 'Ora', 'Pete', 'Ruth', 'Sal', 'Ted', 'Vi', 'Wes'],
    last: ['B', 'C', 'D', 'F', 'G', 'H', 'K', 'L', 'M', 'N', 'P', 'R', 'S', 'T', 'W']
  },

  /* THE CHAMPIONSHIP (the owner, 2026-12-04: "Host a Championship"). From chapter `tier`, booked at the Clubhouse for
     tomorrow, once every `every` days. It is a tournament day and more: `groups` times the bookings, `gate` at the gates, and
     every review counts `weight` times. Staging it costs `cost`, and `growth` times more for each one already staged, up to
     `most` of them: the purse gets bigger every year. A day whose reviews average `great` stars is a Championship to
     remember: it goes in the records and the tour pays `bonus`. `cost`, `entry`, `gate` and `bonus` are all shares of the usual day,
     as a tournament's are. */
  championship: { name: 'The Championship', tier: 'tour', cost: 4, growth: 1.06, most: 6, every: 28, groups: 1.3, entry: 2.8, gate: 1, weight: 3, great: 4.5, bonus: 1.5,
    needs: ['grandstands', 'tv_tower', 'ropes', 'hospitality'],   // the grounds a Championship needs built first (economy.pads)
    crowd: 0.15 },                                                // the share each of them built adds to a tournament day's gate

  /* THE RIVAL (the owner, 2026-12-01: "A rival course"). Across the road from `fromDay`. Its star rating
     starts at `start` and climbs `perDay` a day to its cap for your chapter. Each star you are above it
     books `swing` more groups, up to `gain`; each star below it, `swing` fewer, down to `loss`. */
  /* LESSONS (the owner, 2026-12-24: "driving range and putting green you can hire pros to give lessons or put your mediocre golfers giving
     lessons and it will go much worse and people will complain"). Each place has a teacher's job (economy.staff `teaches`). Nobody is in it until you hire for
     it or put somebody you have into it, and with nobody in it there are no lessons. The pupils are golfers on the day's sheet: checking in, each kind of
     golfer asks for a lesson at a place `want` of the time, and a teacher takes up to `most` a day.
       a full day's lessons pay `day` dollars, by chapter, `share` of it at each place. Every pupil pays their part of it, times what the teacher is worth:
         golf   all of it at a handicap of `maxHcp`, down to `least` of it at `lostHcp`, and `stroke` more a stroke under `maxHcp`
         charm  `charm` more a point over 3         and a step of training (economy.training.lessons), and `putting` more at the range with a putting green
       `sure` of a teacher's pupils are happy at `maxHcp` or better, `lost` of them at `lostHcp`, and `liked` more a point of charm
       a group rates its round `bad` lower for a lesson that was no help (its share of the group), `good` higher for one that was
     Training anyone takes `trainHcp` strokes off their handicap. */
  pro: { maxHcp: 10, lostHcp: 26, day: { muni: 100, public: 150, semi: 300, club: 400, tour: 450 }, share: { putter: 0.35, pro: 1 }, want: { beginner: 0.55, hacker: 0.5, average: 0.35, good: 0.15, scratch: 0 }, most: 8,
    least: 0.15, stroke: 0.03, charm: 0.1, putting: 0.25, green: 'putting_green', sure: 0.95, lost: 0.1, liked: 0.05, bad: 0.4, good: 0.04, trainHcp: 4 },
  /* THE TOWN'S FACES: who speaks on the day's card (story.js), drawn like anyone else. And when a regular's portrait
     smiles or frowns: by how they feel about the course (regulars.love runs 0 to 100). */
  townsfolk: {
    walt:  { look: 801, face: { fem: false, hair: 'balding', hairC: 'grey', beard: 'tache', hat: 'none', specs: 'glasses', top: 'vest', h: 0.98, w: 1.1, mouth: 'smile', brow: 0.1, band: false, glove: false, towel: false } },
    mayor: { look: 802, face: { fem: true, hair: 'bun', hairC: 'dark', beard: 'none', hat: 'none', specs: 'none', top: 'collar', h: 0.97, w: 0.95, mouth: 'smile', brow: 0, band: false, glove: false, towel: false, skirt: true } },
    chip:  { look: 803, face: { fem: false, hair: 'flat', hairC: 'blonde', beard: 'none', hat: 'none', specs: 'shades', top: 'collar', h: 1.05, w: 1.0, mouth: 'smirk', brow: 0.22, band: false, glove: false, towel: false } }
  },
  faces: { sadBelow: 35, gladFrom: 70 },
  rival: { name: 'Pinecrest Links', short: 'Pinecrest', owner: 'Chip Vance', fromDay: 5, start: 2.6, perDay: 0.035, cap: { muni: 3.7, public: 4.5, semi: 4.6, club: 4.7, tour: 4.8 }, swing: 0.2, gain: 0.08, loss: 0.15 },

  economy: {
    feePerHole: 1,            // dollars a golfer a hole played
    tipMax: 0.3,              // of the fee, scaled by satisfaction
    /* THE DAY'S GOAL FOLLOWS WHAT THE COURSE EARNS (the owner, 2026-12-23: "so a win takes a good day"). It is `share` of your usual day (the
       club's `take`, a running average: clubs.takeBlend), and `streak` more of it for every won day in a row, up to `most` of them. A lost day
       starts that over. The usual day follows a few days behind, so what you buy tonight helps you win tomorrow before it is asked for. A
       day known to be thin or fat asks for `on` times that, and does not bend the usual day (sim.js endShift). A club with no usual day yet is asked for `first` of the fees booked. To the nearest `step` below. */
    goal: { first: 0.6, week: [0.6, 0.8, 0.95, 1.05, 1.15, 1.2, 1.2], share: 0.8, streak: 0.05, most: 10, on: { sale: 0.85, outing: 1.1, tourney: 1.8, champ: 5 }, step: 5 },
    goalBonus: 0.1,           // a day that meets its goal pays this share of the goal on top, at the close
    startCash: 0,
    pads: {
      cart_barn: { name: 'Cart Barn', cost: 60, buildS: 10, kind: 'unlock' },
      putting_green: { name: 'Putting Green', cost: 90, buildS: 15, kind: 'unlock' },
      snack_shack: { name: 'Snack Shack', cost: 220, buildS: 20, kind: 'unlock' },
      driving_range: { name: 'Driving Range', cost: 750, buildS: 30, kind: 'unlock' },
      bev_cart: { name: 'Beverage Cart', cost: 400, buildS: 15, kind: 'unlock' },
      /* MORE TO BUILD (the owner, 2026-12-01: "always give the user a sense of wanting to earn a little more for the next
         upgrade"). A pad with a `chapter` waits for it, and one with `holes` for that many open: what it does needs them. */
      bar: { name: '19th Hole', cost: 4000, buildS: 20, kind: 'unlock', chapter: 'public' },
      short_game: { name: 'Short Game Area', cost: 6000, buildS: 25, kind: 'unlock', chapter: 'public' },
      irrigation: { name: 'Irrigation', cost: 4000, buildS: 30, kind: 'unlock' },
      halfway: { name: 'Halfway House', cost: 18000, buildS: 30, kind: 'unlock', chapter: 'semi', holes: 18 },
      fleet: { name: 'Maintenance Barn', cost: 8000, buildS: 35, kind: 'unlock' },
      pavilion: { name: 'Events Pavilion', cost: 12000, buildS: 40, kind: 'unlock' },
      /* THE TOURNAMENT GROUNDS (the owner, 2026-12-10: "Before hosting pro tournaments you should have to build grandstands
         and seating around the course and other stuff required to host an event"). Four builds for a Tour Stop, one after another
         on one card since 2026-12-22 (places.grounds). The
         Championship needs all four (championship.needs), and each one adds to the gate on a tournament day (championship.crowd). */
      grandstands: { name: 'Grandstands', cost: 30000, buildS: 45, kind: 'unlock' },
      tv_tower: { name: 'Leaderboard and TV Tower', cost: 20000, buildS: 40, kind: 'unlock' },
      ropes: { name: 'Ropes and Fan Paths', cost: 10000, buildS: 30, kind: 'unlock' },
      hospitality: { name: 'Hospitality and Overflow Parking', cost: 25000, buildS: 45, kind: 'unlock' },
      /* A hole is bought (in one of its layouts, if MAP.layouts has them), its plot mown clear, and it
         opens the next morning. `after` is the hole that must be open first. Holes 1 to 6 are open from
         the start (MAP.openAtStart, the owner, 2026-11-30); 4 to 6 keep a pad here because a layout's
         price is the hole's cost times the layout's `cost`, to rebuild one after hours. */
      hole_4: { name: 'Hole 4', cost: 300, kind: 'hole', hole: 4 },
      hole_5: { name: 'Hole 5', cost: 500, kind: 'hole', hole: 5, after: 'hole_4' },
      hole_6: { name: 'Hole 6', cost: 800, kind: 'hole', hole: 6, after: 'hole_5' },
      hole_7: { name: 'Hole 7', cost: 900, kind: 'hole', hole: 7, after: 'hole_6' },
      hole_8: { name: 'Hole 8', cost: 1300, kind: 'hole', hole: 8, after: 'hole_7' },
      hole_9: { name: 'Hole 9', cost: 1800, kind: 'hole', hole: 9, after: 'hole_8' },
      /* the back nine: bought in order once the course is Semi-Private (`chapter`) */
      hole_10: { name: 'Hole 10', cost: 6000, kind: 'hole', hole: 10, after: 'hole_9', chapter: 'semi' },
      hole_11: { name: 'Hole 11', cost: 7200, kind: 'hole', hole: 11, after: 'hole_10', chapter: 'semi' },
      hole_12: { name: 'Hole 12', cost: 8600, kind: 'hole', hole: 12, after: 'hole_11', chapter: 'semi' },
      hole_13: { name: 'Hole 13', cost: 10300, kind: 'hole', hole: 13, after: 'hole_12', chapter: 'semi' },
      hole_14: { name: 'Hole 14', cost: 12400, kind: 'hole', hole: 14, after: 'hole_13', chapter: 'semi' },
      hole_15: { name: 'Hole 15', cost: 14900, kind: 'hole', hole: 15, after: 'hole_14', chapter: 'semi' },
      hole_16: { name: 'Hole 16', cost: 17900, kind: 'hole', hole: 16, after: 'hole_15', chapter: 'semi' },
      hole_17: { name: 'Hole 17', cost: 21500, kind: 'hole', hole: 17, after: 'hole_16', chapter: 'semi' },
      hole_18: { name: 'Hole 18', cost: 25800, kind: 'hole', hole: 18, after: 'hole_17', chapter: 'semi' }
    },
    /* NATURAL OBSTACLES (MAP.obstacles). Clearing one costs its kind's `cost`, that share (`growth`) more for every
       obstacle already cleared, to the nearest $5. One that stands in the rough adds `design` to the design part of
       every review. */
    obstacles: {
      kinds: { boulder: { name: 'Boulder', cost: 150 }, tree: { name: 'Fallen tree', cost: 120 }, stump: { name: 'Stump', cost: 60 }, brush: { name: 'Thick brush', cost: 90 } },
      growth: 0.2, design: 0.01, revealDay: 6
    },
    /* THE LAYOUT STYLES. A layout's price is the hole's cost times `cost`, to the nearest $5. `fee` is
       that share more on the hole's fee; `design` adds to the design part of every review. A shorter
       hole plays faster (CONFIG.golfers.holeS is by par), so fewer groups back up behind it, and no other hole pays
       for it (sim.js paceOf). The round itself is no shorter: the walk from its green to the next tee is longer. */
    layouts: {
      short:     { name: 'Short',     cost: 0.8, fee: -0.25, design: -0.02 },
      classic:   { name: 'Classic',   cost: 1,   fee: 0.1,   design: 0.03 },
      signature: { name: 'Water', cost: 1.4, fee: 0.45,  design: 0.08 }   // called Signature until 2026-12-23: a signature hole is something else now (`signature` below)
    },
    /* THE CHAPTERS. A course steps up from the Clubhouse's card, once it has the holes and the stars.
       The step takes effect the next morning: every fee times `fee`, that share more groups booked,
       and the kinds of group drawn by `typeOdds`. */
    tiers: {
      muni:   { name: 'Muni', fee: 1, bookings: 0 },
      /* `tees: 2`: groups start on the first hole or half way round, two queues for tee 1's one */
      public: { name: 'Public', after: 'muni', cost: 3000, holes: 9, stars: 3, fee: 1.5, bookings: 0.25, tees: 2,
                typeOdds: { regular: 0.4, rush: 0.2, tourist: 0.2, league: 0.2 } },
      /* the owner, 2026-12-01: Public, all nine and 4 stars. Opens the back nine and members (CONFIG.members). */
      semi:   { name: 'Semi-Private', after: 'public', cost: 18000, holes: 9, stars: 4, fee: 1.8, bookings: 0.35, tees: 2,
                typeOdds: { regular: 0.45, rush: 0.15, tourist: 0.15, league: 0.25 } },
      /* THE LAST TWO CHAPTERS (the owner, 2026-12-01: "Chapters after Semi-Private"). A Country Club needs all eighteen;
         its members pay more and more of them fit (CONFIG.members.byTier). A Tour Stop's tournament days bring a crowd
         that pays `gate` of the usual day at the gates. */
      club:   { name: 'Country Club', after: 'semi', cost: 75000, holes: 18, stars: 4.4, fee: 2.2, bookings: 0.4, tees: 2,
                typeOdds: { regular: 0.5, rush: 0.1, tourist: 0.1, league: 0.3 } },
      tour:   { name: 'Tour Stop', after: 'club', cost: 200000, holes: 18, stars: 4.6, fee: 2.6, bookings: 0.45, tees: 2, gate: 0.1,
                typeOdds: { regular: 0.45, rush: 0.1, tourist: 0.2, league: 0.25 } }
    },
    /* Everything that levels up. Each has its own pad. Everything starts at level 1;
       a level costs `cost` times `growth` for each level already bought, to the
       nearest $5. Each effect below is what ONE level adds. `needs` names a pad
       that must be built first. */
    upgradeMax: 10, upgradeGrowth: 1.45,
    tierEvery: 3,             // a building changes its look every this many levels
    /* WHAT EACH LEVEL ADDS, BY NAME (the owner, 2026-12-13: "it all needs to be significant visual upgrades that
       genuinely resemble enhanced golf course elements"; and: "I don't want to just overload the course with items. I want
       to enhance the look of the course and elevate the feel of it and its structures and main / important features").
       A level improves the building or the ground itself. It never sets a loose object down. One name for each level from 2 up. The card reads the next
       one out and the renderer draws it (render.js, the ladders). `hole` is every hole's list. `each` is for an upgrade
       that adds one more of the same real thing every level. */
    looks: {
      clubhouse: ['Stone terrace', 'Upstairs dormers', 'Side porch', 'Balcony', 'Bay window', 'Clock tower', 'Second storey', 'Paved forecourt', 'Gold trim and flower beds'],
      shop: ['Shop sign', 'Glass counter', 'Wider awning', 'Shop extension', 'Shopfront window', 'Striped canopy', 'Stone base', 'Wall lanterns', 'Gold trim'],
      shed: ['Barn doors', 'Concrete apron', 'Wash bay', 'Lean-to', 'Fuel store', 'Red barn boards', 'Loft', 'Sand and soil bays', 'Workshop and cupola'],
      parking: ['Entrance sign', 'Rail fence', 'Paved and lined', 'Lamp posts', 'Tree islands', 'Bigger lot', 'Covered gate', 'Stone gate pillars', 'Flower borders'],
      hole: ['New tees', 'Bunkers and rough', 'Tour green'],
      go: ['A tuned cart', 'A faster cart', 'A race cart'],
      lounge: ["Members' lounge", 'Lounge deck', 'Striped awning', 'Roof lantern', 'Gold crest'],
      caddies: ['Caddie shack', 'Shack porch', 'Bag room', 'More caddies', 'Caddie master'],
      first_tee: ['Championship tee', 'Stone surround', 'Tee plinth', 'Tee stand', 'First tee board'],
      each: { cart_barn: 'More carts, and faster ones', gardens: 'More flower beds', irrigation: 'One more sprinkler', fleet: 'One more mower', pavilion: 'More lights and flowers' },
      /* what grows without being bought: how built up each building of a place looks for each step the place has taken, and the Starter's
         box by how far its Starter is trained (nobody, Trained, Skilled, Expert). Levels of the drawing's own ladder (sim.js looksOf) */
      step: 3, starter: [1, 3, 6, 10]
    },
    rentalBase: 2,   // dollars a rider pays at the Cart Barn's first level
    /* ONE FOOD PLACE, ONE PRACTICE PLACE (the owner, 2026-12-22: "Yes to all three"). Snack Shack, 19th Hole and Halfway House were three
       pads and three ladders of ten that all sold the same thing; so were the Putting Green, the range and the Short Game Area.
       Each is now one place built a step at a time (places `steps`), and each step is a real building with a job. The dollars
       are a golfer's, times the chapter's fee, times what the hire who runs the place adds (training.sells).
         food      every step is one more meal: a group that was fed scores the day `fed` higher a step (a hungry one is cross)
         practice  golfers who warm up play quicker: every hole takes `quick` less a step, and the tee sends groups that much sooner */
    food: { snack_shack: 1.5, bar: 2.5, halfway: 5.5, fed: 0.012 },
    /* THE HALFWAY HOUSE IS A STOP (the owner, 2026-12-24: "Make it a real stop"). It took its money from every full round with nobody there. Now every group
       that plays the two holes either side of it (sim.js halfOf) walks or drives to its window, waits for whoever has it (shift.rings.halfway, about 5 seconds with a hire), pays
       and plays on. Nobody in halfwayWaitS seconds and they leave, and the sale is lost. `food.halfway` is set to keep a day's takings where they were.
       `rules` marks a course brought over: one that had the building finds somebody at the window, as far along as its cook is. `pot` for a cook from before people had one */
    halfway: { rules: 50, pot: 10 },
    practice: { putting_green: 0.75, driving_range: 1.5, short_game: 1.5, quick: 0.02 },
    /* THE SHOP SELLS ONCE SOMEBODY RUNS IT (the owner, 2026-12-24): `base` dollars a golfer, upgrades.shop.sells more a level, all times the chapter's fee,
       the keeper's charm (recruit.perks) and `sells` for their step (1, 1.15 and 1.3 until 2026-12-25: a step paid back slower than any other job's, tools/balance.mjs shop). Somebody in training sells `raw` of it. The front desk checks golfers in either way.
       `both`: what a clerk from before the jobs were split goes on doing, with no change to them (sim.js toJobs, once, by the course's `rules`) */
    shop: { base: 0.8, sells: [1, 1.3, 1.6], raw: 0.5, rules: 49, was: { name: 'Sam R.', skill: 3, hcp: 15, pot: 10 } },
    /* THREE BIG STEPS FOR A HOLE (the owner, 2026-12-22), in place of nine small ones. Each earns the hole's fee `fee` more, and:
         1 New tees           longer: the hole takes `slow` longer
         2 Bunkers and rough  harder: the sand is in play (sim.js trapsOf) and the rough leaves `narrow` of the fairway. Good golfers (`good`) rate the round up to `keen` higher, a group with a
                              beginner in it takes `lost` longer there
         3 Tour green         that green never drops under `floor`, whoever walks on it */
    holeSteps: { slow: 0.05, keen: 0.03, good: ['scratch', 'good'], lost: 0.05, narrow: 0.55, floor: 70 },
    /* THE PLACES. One pad a place. Standing on it opens the place's card: build it, level what it
       holds, hire who runs it (`jobs` every job there, when it has more than that one). `build` names a pad above; `ups` name upgrades below; `hire` names staff. */
    places: {
      /* A place with `reveal` stays hidden (no pad, no card, not in the Course Book) until its moment, so a new
         player meets a few things at a time and there is always a next one just out of reach (the owner,
         2026-12-01): `day` reached, `ups` levels bought in all, `built` that pad open, `tier` that chapter.
         Once shown, or once anything is bought there, it stays. Rough obstacles show from `obstacles.revealDay`. */
      clubhouse:     { name: 'Clubhouse',     ups: ['clubhouse', 'go', 'lounge'], tier: true },
      shop:          { name: 'Pro Shop',      ups: ['shop', 'caddies'], hire: 'clerk', jobs: ['clerk', 'seller'] },
      starter:       { name: 'Starter Box',   ups: ['first_tee'], hire: 'starter' },
      shed:          { name: 'Mower Shed',    ups: ['shed'], hire: 'greenskeeper' },
      parking:       { name: 'Parking Lot',   ups: ['parking'], reveal: { day: 3 } },
      gardens:       { name: 'Gardens',       ups: ['gardens'], reveal: { day: 6 } },
      hole_1:        { name: 'Hole 1',        ups: ['hole_1'] },
      hole_2:        { name: 'Hole 2',        ups: ['hole_2'] },
      hole_3:        { name: 'Hole 3',        ups: ['hole_3'] },
      cart_barn:     { name: 'Cart Barn',     build: 'cart_barn', ups: ['cart_barn'], hire: 'attendant', reveal: { ups: 2 } },
      /* `steps`: the place's buildings, put up one after another from the one card */
      practice:      { name: 'Practice', steps: ['putting_green', 'driving_range', 'short_game'], ups: [], hire: 'range_hand', jobs: ['range_hand', 'putter', 'pro'], reveal: { built: 'cart_barn' } },
      food:          { name: 'Food', steps: ['snack_shack', 'bar', 'halfway'], ups: [], hire: 'cook', jobs: ['cook', 'grill'], reveal: { built: 'putting_green' } },
      hole_4:        { name: 'Hole 4',        build: 'hole_4', ups: ['hole_4'] },
      hole_5:        { name: 'Hole 5',        build: 'hole_5', ups: ['hole_5'] },
      hole_6:        { name: 'Hole 6',        build: 'hole_6', ups: ['hole_6'] },
      hole_7:        { name: 'Hole 7',        build: 'hole_7', ups: ['hole_7'], reveal: { day: 10 } },
      hole_8:        { name: 'Hole 8',        build: 'hole_8', ups: ['hole_8'], reveal: { built: 'hole_7' } },
      hole_9:        { name: 'Hole 9',        build: 'hole_9', ups: ['hole_9'], reveal: { built: 'hole_8' } },
      /* the Public chapter's places: locked until the course is Public (`chapter`) */
      bev_cart:      { name: 'Beverage Cart', build: 'bev_cart', ups: [], hire: 'driver', chapter: 'public', reveal: { tier: 'public' } },
      irrigation:    { name: 'Irrigation',       build: 'irrigation', ups: ['irrigation'], reveal: { built: 'bev_cart' } },
      fleet:         { name: 'Maintenance Barn', build: 'fleet', ups: ['fleet'], chapter: 'semi', reveal: { tier: 'semi' } },
      pavilion:      { name: 'Events Pavilion',  build: 'pavilion', ups: ['pavilion'], chapter: 'semi', reveal: { built: 'fleet' } },
      grounds:       { name: 'Tournament Grounds', steps: ['ropes', 'tv_tower', 'hospitality', 'grandstands'], ups: [], chapter: 'tour', reveal: { tier: 'tour' } },
      /* the back nine: Semi-Private's, each shown once the one before it is built */
      hole_10:        { name: 'Hole 10',       build: 'hole_10', ups: ['hole_10'], chapter: 'semi', reveal: { tier: 'semi' } },
      hole_11:        { name: 'Hole 11',       build: 'hole_11', ups: ['hole_11'], chapter: 'semi', reveal: { built: 'hole_10' } },
      hole_12:        { name: 'Hole 12',       build: 'hole_12', ups: ['hole_12'], chapter: 'semi', reveal: { built: 'hole_11' } },
      hole_13:        { name: 'Hole 13',       build: 'hole_13', ups: ['hole_13'], chapter: 'semi', reveal: { built: 'hole_12' } },
      hole_14:        { name: 'Hole 14',       build: 'hole_14', ups: ['hole_14'], chapter: 'semi', reveal: { built: 'hole_13' } },
      hole_15:        { name: 'Hole 15',       build: 'hole_15', ups: ['hole_15'], chapter: 'semi', reveal: { built: 'hole_14' } },
      hole_16:        { name: 'Hole 16',       build: 'hole_16', ups: ['hole_16'], chapter: 'semi', reveal: { built: 'hole_15' } },
      hole_17:        { name: 'Hole 17',       build: 'hole_17', ups: ['hole_17'], chapter: 'semi', reveal: { built: 'hole_16' } },
      hole_18:        { name: 'Hole 18',       build: 'hole_18', ups: ['hole_18'], chapter: 'semi', reveal: { built: 'hole_17' } }
    },
    /* THE HIRES. Each runs one station for you, once the building it is in (`at`, when a place has several) stands. They work at `staffSpeed` of your own pace, after a
       beat to notice (`staffDelayS`), so doing it yourself is quicker than anybody new. An Expert is about level with you, and one with the right skills is quicker. Hired once, kept. */
    staff: {
      attendant:    { name: 'Cart Attendant', cost: 100, station: 'keys', skills: ['hus', 'foc'] },
      clerk:        { name: 'Front Desk Clerk', cost: 80, station: 'checkin', skills: ['hus', 'cha'] },
      starter:      { name: 'Starter',        cost: 100, station: 'sendoff', also: 'sendoff2', skills: ['foc', 'cha'] },
      cook:         { name: 'Cook',           cost: 150, station: 'snack', at: 'snack_shack', skills: ['hus', 'cha'] },
      greenskeeper: { name: 'Greenskeeper',   cost: 120, station: 'mow', skills: ['gro', 'hus'] },
      range_hand:   { name: 'Range Hand',     cost: 200, station: 'range', at: 'driving_range', skills: ['gro', 'hus'] },
      driver:       { name: 'Cart Driver',    cost: 300, station: 'bev', skills: ['cha', 'hus'] },
      /* THE SKILLED JOBS (the owner, 2026-12-24: "the pro shop should start with nobody until you hire"). No station: nobody waits on them, so
         nobody comes with the building. Empty, the shop sells nothing and there are no lessons. `teaches`: the place they give lessons at. */
      pro:          { name: 'Swing Coach',  cost: 250, at: 'driving_range', skills: ['golf', 'cha'], teaches: 'driving_range' },
      seller:       { name: 'Shop Attendant',     cost: 90, skills: ['cha', 'hus'] },
      putter:       { name: 'Putting Coach', cost: 100, at: 'putting_green', skills: ['golf', 'cha'], teaches: 'putting_green' },
      /* at the window of the Halfway House (halfway, below). Last in the list: who an ad brings goes by a job's place in it */
      grill:        { name: 'Halfway Attendant', cost: 200, station: 'halfway', at: 'halfway', skills: ['hus', 'cha'] }
    },
    staffSpeed: 0.8, staffDelayS: 2,
    /* TRAINING IS THREE STEPS (the owner, 2026-12-22, "Yes to all three" to a plan that said: "Training adds a skill you
       can see. Three steps, not ten numbers"). It was ten levels, and the last seven did almost nothing for over $1M a
       crew. A hire starts as the first step. Each step up costs their hire price times `cost`. Every step works at `pace`
       (times staffSpeed) and takes `delay` of the beat to notice: from Skilled on they start at once. Then each job gets
       better at the thing it is for:
         clerk       an Expert works the phone: `phone` more groups want a tee time
         starter     an Expert keeps the slow groups moving (nobody plays slower than `slowest` of the usual pace: the retired
                     Marshal's job) and runs a tighter sheet (`slack` in place of shift.sheetSlack), so more tee times fit
         attendant   keeps `carts` more on the road
         cook, grill, range_hand   what a golfer spends on Food (the Halfway House is its own attendant's), or on Practice, is `sells` times
         driver      an Expert reaches a waiting group after `bevMinS`, not economy.bevMinS
       The greenskeeper's steps are `greens` (cut each dawn), `cut` (points finer than turf.cut) and `mendS` (seconds a green mended by day). The Teaching
       Pro's lessons pay `lessons` times. A hire whose potential is under `pot` stops at Skilled. */
    training: {
      steps: ['Trained', 'Skilled', 'Expert'], cost: [4, 60], pot: 7,
      /* PEOPLE IN TRAINING (the owner, 2026-12-24: "you have a very basic staff from the beginning"; "you choose where to lend a hand today and
         what to fix tonight"). A new course has the people in `crew`, one a job. Every basic building after that comes
         with somebody too ("Yes": a job with a `station` never stands empty), and so does a basic job somebody leaves: `comes` is who they are,
         skills from `skill`, one of them `knack`, a handicap from `hcp`, and how far they can go from `pots`.
         Each is marked `raw` until their first training, which costs
         `cost` and makes them Trained: what anybody from an ad is on their first day. Until then a job takes them `takes` seconds a
         group, `delay` of it noticing, their skills on top; the greenskeeper cuts `greens` a dawn and takes `mend` times as long to mend one.
         `help` is when the line asks you to step in: so many groups waiting at the station, or this share of the first one's patience gone. */
      raw: { name: 'In training', cost: { clerk: 80, starter: 120, greenskeeper: 160, attendant: 100, cook: 120, range_hand: 120, driver: 300, grill: 300 }, delay: 3,
        takes: { clerk: 18, starter: 18, attendant: 8, cook: 7, range_hand: 14, driver: 10, grill: 10 }, greens: 3, mend: 2, help: { line: 2, wait: 0.45 },
        /* A CEILING (the reason for an ad): training stops at Trained for anybody whose potential is under `pot`. Nobody from an ad is, nor anybody hired before this */
        pot: 2, comes: { skill: [1, 3], knack: 4, hcp: [18, 28], pots: [1, 1, 5] },
        crew: {
          clerk: { name: 'Dot P.', look: 80, hus: 2, foc: 2, cha: 4, gro: 1, hcp: 27, pot: 5, fee: 0, up: '', down: '' },
          starter: { name: 'Ned W.', look: 179, hus: 2, foc: 2, cha: 3, gro: 2, hcp: 22, pot: 1, fee: 0, up: '', down: '' },
          greenskeeper: { name: 'Hank B.', look: 143, hus: 2, foc: 3, cha: 2, gro: 3, hcp: 18, pot: 1, fee: 0, up: '', down: '' }
        } },
      pace: [1, 1.15, 1.3], delay: [1, 0, 0],
      greens: [7, 12, 18], cut: [0, 3, 6], mendS: [14, 10, 7], lessons: [1, 1.7, 2.4],
      phone: 0.1, slowest: 1, slack: 1.02, carts: [0, 2, 4], sells: [1, 1.4, 2], bevMinS: 2,
      /* WHAT AN OLDER SAVE PAID (sim.js toSteps): `train` was the growth of ten levels, `marshal` the retired job's price, its
         `ad` the cheapest one. What was paid buys the highest step it covers, and the change comes back once. */
      was: { rules: 43, train: 1.9, max: 10, marshal: 350, ad: 40, job: 'Marshal' }
    },
    /* THE EVENING'S ADVICE (sim.js nextBest and worthOf, the page only: no rule reads them). A level is advised only when it pays for itself in `back` days, or before the
       save it delays is done. What the day's lesson asks for is advised over the sim's own next step, and a level over the building being saved for, only when it earns at least `near` as much for each dollar.
       A complaint is a lesson from `groups` groups up, or once it cost `matters` of the day's takings. A loss under that share is never what the result leads with.
       A tournament's rating is sliding once the day's own reviews are `slide` under what it began with, off `heard` reviews or more, and before
       that the line warns of `jam` groups on one tee.
       With groups already turned away for want of a tee time, another who wants one counts for `full` of a group */
    advice: { back: 21, near: 0.8, groups: 2, matters: 0.02, slide: 0.2, heard: 4, jam: 3, full: 0.3 },
    saveShare: 0.3,           // the goal line saves for the next hire or building: it only suggests a level that costs up to this share of it
    /* TRAFFIC WEARS THE GREENS (the owner, 2026-12-22: a busy course or a grand course is the long game). Every golfer who
       holes out takes `wear` points off that green. The first `rest` golfers of a day are what a green can stand; each one
       after them does `crowd`, so a packed tee sheet beats the greens up and a quiet one does not. The night takes stars.greenDecay as well. What holds them up, each its own job:
         the greenskeeper  cuts so many greens each dawn (training.greens), the worst first, to `cut`, and mends one at
                           a time through the day: `mend` points back, up to `over` past the cut
         the Mower Shed    a finer cut (upgrades.shed.cut)
         Irrigation        every green wears that share less, day and night (late.soft, upgrades.irrigation.soft)
         the Maintenance Barn  a second mower: `late.greens` more greens each dawn. Its crew mends `late.mend` more a visit,
                           and upgrades.fleet.mend more a level
       What shaggy greens cost (the owner, 2026-12-23: greens have to matter): the greens' part of a review is nothing at `bare` and full from
       `fine` up. For every point the greens closed under `fine` last night, `shy` of the groups booked do not show up, to `shyMax`; and your
       prestige moves with the same points (prestige.greens).
       You can always cut one to 100 yourself. The day's card talks about it once a green lost `say` points. */
    turf: { wear: 0.3, rest: 20, crowd: 1.5, cut: 78, mend: 3, over: 12, say: 14, bare: 40, fine: 92, shy: 0.008, shyMax: 0.3 },
    /* A BUSY COURSE OR A GRAND ONE (the owner, 2026-12-22: "Yes to all three", the first of them that long game). A busy course sells
       many rounds at a low fee. A grand one sells few at a high one, and what lets it is PRESTIGE: the share more a golfer pays
       at a dear fee (price.steps `grand`) for a quiet course with a good name. It comes from
         star    each star over `from`           look    each point the course looks better than a plain one (sim.js lookNow)
         greens  each point the greens closed last night over turf.fine, or under it
         holes   every hole at its top step       and `pres` a level of the Clubhouse, the Members' Lounge and the Championship Tees
       A dear round is judged harder (price.steps `score`), but not at a course worth it: at `full` prestige, on a quiet day, not at all.
       Nobody pays it in a crowd: it is all there up to `calm` golfers over each green in a day, and gone at `crowd`. */
    prestige: { star: 0.15, from: 3, look: 0.55, holes: 0.4, greens: 0.015, full: 0.8, calm: 28, crowd: 42 },
    /* SIGNATURE HOLES (the owner, 2026-12-23: "rebuild a hole as a named signature hole, $100k and up, one at a time, closed for a few days"). From
       chapter `tier`, a hole with all three steps can be rebuilt, one at a time across the course: `cost` for the first, `growth` times more for each
       one after. The hole is closed for `days` days: golfers walk past it, and every round pays `off` less (so does the day's goal). Then, for good:
         pays   golfers pay that many times the hole's own part of the fee
         pres   prestige, which a dear fee turns into money (prestige above)
       `names` are made up: no real course and no real hole, two to four words, short enough for the stone by the tee. sim.js sigName picks from them by
       the course's own seed, `step` apart, and the name is kept on the course when the hole is bought: this list can change and no hole is renamed. */
    signature: { tier: 'tour', cost: 100000, growth: 1.1, days: 3, off: 0.2, pays: 3, pres: 0.05, step: 7,
      names: [
        'Seven Herons', 'Cider Press Hollow', 'The Drowned Orchard', 'Windfall Apples', 'Frost on the Ridge', 'Foxglove Stairs', 'Moth Meadow', 'The Idle Brook',
        "The Willow's Elbow", 'Fog Before Breakfast', 'Harvest Moonrise', "The Heron's Kitchen", 'Thunder at Four', "Kingfisher's Chair", 'The Flooded Lane', 'Wild Plum Corner',
        'Hail on the Barn', "North Wind's Door", 'Nine Sycamores', 'Orchard Under Snow', 'Where Fireflies Wait', 'Candle in the Pines', 'Lamps Before Dusk', 'Late Shade Hollow',
        "Quarryman's Stair", "Swallow's Return", 'A Field of Thistles', 'Last Light Bend', 'The Hushed Pines', 'Rusty Maple Bend', 'Owl and Lantern', 'Where Creeks Meet',
        'The Lost Bet', 'Where Biscuit Digs', 'The Runaway Groom', 'Ring in the Pond', "The Caddie's Secret", 'The Wet Wedding', "Widow Finch's Gate", "The Founder's Nap",
        "Stumpy's Last Dollar", 'The Night It Flooded', "The Treasurer's Sigh", "Old Barnaby's Bell", "The Ferryman's Fee", 'Midnight Mower', 'The Borrowed Mule', 'Three Stubborn Sons',
        "The Vicar's Mulligan", "Aunt Odette's Wager", 'The Missing Trophy', 'The Unpaid Fiddler', 'One Boot Walter', "The Gardener's Truce", 'Buried Silver', 'The Goat Committee',
        "The Major's Shortcut", 'The Dog Stayed', "Lightning's Choice", 'The Elopement', 'It Looked Shorter', 'Famous Last Swing', 'Trust the Wind', 'Too Proud to Chip',
        'Ask the Turtle', 'The Polite Disaster', 'Bring a Boat', 'One More Ball', 'The Long Apology', 'Pride Before Water', 'Blame the Rake', 'The Heron Saw It'],
      /* THE NAMES UNTIL VERSION 47. A hole bought before then has no name kept on the course (`sig.names`), so it is still called what this list called
         it. Nothing new is named from here, and nothing here may change: it would rename a hole somebody owns. */
      named: 47,
      was: ['Copper Kettle', 'Lantern Walk', 'The Last Biscuit', "Fiddler's Rest", 'Old Wheelbarrow', 'The Long Goodnight', 'Tin Whistle', 'Paper Boat', 'The Clockmaker', 'Lost Umbrella',
        'Quiet Thunder', 'Blackberry Jam', 'The Candlemaker', 'Silver Teaspoon', 'Penny Bridge', 'The Storyteller', 'Lemon Slice', 'The Picnic Blanket', 'Second Helping', "Grandma's Quilt",
        'The Wishing Jar', 'Feather Pillow', 'The Tall Tale', "Cobbler's Bench", 'Apple Crate', 'The Night Kitchen', 'Rusty Gate', 'Button Box', 'The Music Teacher', 'Sleepy Fox',
        'The Honey Spoon', 'Wooden Horse', 'Pocket Watch', 'The Kite String', 'Brass Doorbell', 'Pepper Mill', 'The Sunday Hat', 'Marble Jar', 'Patchwork Lane', 'The Porch Swing'] },
    /* THE HANDS-ON STATIONS. A group waits this long for cart keys, at the snack shack or the Halfway House, then goes
       on without. The range holds this many baskets; a golfer takes one. The putting green must be
       at least this well kept to charge for. */
    keysWaitS: 14, snackWaitS: 12, halfwayWaitS: 22, rangeBaskets: 8, practiceMinCondition: 50,
    /* THE PUBLIC CHAPTER'S STATION. It follows a group, not a place. A group that has waited
       `bevMinS` on a tee out on the course can be served drinks: it spends `bevSpend` a golfer and
       its wait drops by `bevCalmS`. Once a hole. */
    bevMinS: 6, bevSpend: 1.5, bevCalmS: 15,
    upgrades: {
      go:        { name: 'Getting around', max: 4, costs: [60, 400, 1800], speed: 0.15 },   // you walk and drive that share faster a step
      shop:      { name: 'Pro Shop',    cost: 25, checkin: 0.07, sells: 0.2 },       // check in that share faster; dollars more a golfer spends on gear (times the chapter's fee)
      shed:      { name: 'Mower Shed',  cost: 30, mow: 0.2, mower: 0.4, cut: 1.8 },  // seconds less to cut a green yourself; mower speed; how much finer the greenskeeper cuts
      ...holeUps(),
      cart_barn: { name: 'Cart Barn',   cost: 50, growth: 1.6, needs: 'cart_barn', carts: 3, rental: 0.25, pace: 0.02 },   // carts more in the fleet; dollars more a rider pays (rentalBase is the first level's); riders' holes play that share faster
      gardens:   { name: 'Gardens',     cost: 45, design: 0.05 },                    // the course looks better: the design part of every review rises
      parking:   { name: 'Parking Lot', cost: 55, bookings: 0.06 },                  // that share more groups booked
      clubhouse: { name: 'Clubhouse',   cost: 60, fee: 0.04, tip: 0.02, pres: 0.035 },   // every fee that share higher; the most a group tips rises by that share of the fee; prestige
      /* the late builds: each level adds what is named here (the first, built, gives its `base` in economy.late) */
      irrigation: { name: 'Irrigation',       cost: 500, needs: 'irrigation', soft: 0.035 },      // every green wears that share less, day and night
      fleet:      { name: 'Maintenance Barn', cost: 900, needs: 'fleet', mend: 2.25 },              // points more back on a green each time one is mended by day
      pavilion:   { name: 'Events Pavilion',  cost: 1200, needs: 'pavilion', pay: 250 },         // dollars more an event pays
      /* TOUR GRADE (the owner, 2026-12-04: a reachable Tour season, tied to spending). The big late spends, on their place's card from
         chapter `tier`, each with its own `max` and `growth`. Since 2026-12-22 each does what its name says, and together they are
         how a grand course earns:
           the Lounge  wins `seats` members the day it is bought and holds that many more; every member pays `dues` more a day
           Caddies     `each` more of them. One carries for a group: it plays as fast as one that rides and tips `tip` times
           Championship Tees  a tournament's entry and gate pay `field` more, and prestige */
      lounge:    { name: "Members' Lounge",      cost: 15000, tier: 'club', max: 6, growth: 1.6, seats: 12, dues: 1, pres: 0.02 },
      caddies:   { name: 'Caddie Programme',     cost: 20000, tier: 'club', max: 6, growth: 1.6, each: 2, tip: 2 },
      first_tee: { name: 'Championship Tees',  cost: 30000, tier: 'club', max: 6, growth: 1.6, field: 0.06, pres: 0.04 }
    },
    /* What each late build does once built, before any level: Irrigation's `soft` share less wear on every green; the Maintenance
       Barn's `greens` more cut each dawn and `mend` more points a visit by day; the Pavilion hosts a private event every `every`
       days, paying `pay` at the gates. */
    late: { soft: 0.3, greens: 6, mend: 3, every: 4, pay: 500 },
    /* WHAT AN OLDER SAVE PAID for what is no longer sold (sim.js toPlaces), brought over once: `gone` is each retired ladder's first
       price, `hole` the holes' by band, all of them growing by `growth` to level `max`; `shape` was the price of bending a hole.
       What was paid for boots and a cart buys Getting around, a hole's levels buy its steps, and the rest comes back in cash.
       The fee the Pro Shop used to raise is the Clubhouse's now, so the Clubhouse is never left a level behind it. */
    merged: { rules: 44, growth: 1.45, max: 10, gone: { starter: 30, putting_green: 70, snack_shack: 90, driving_range: 140, bar: 250, short_game: 350, halfway: 700 }, go: { boots: 20, my_cart: 35 }, hole: { 0.65: 40, 1: 60, 1.5: 90 }, shape: 60 }
  },

  /* DESIGN MODE. After hours, an open hole's card opens its design: bunkers, trees and water placed
     by the player. A hole has `points` to spend, and `perLevel` more for each step it has bought.
     Each kind costs `points`, has a radius `r` (world units), adds `design` to the design part of every
     review, and makes the hole take `slow` longer to play. Something placed must sit within `near` of
     the hole's line, `clearTee` from its tee, off its green by `clearGreen`, and clear of everything
     else. Placing all three kinds on one hole adds `variety`. Golfers play it from the next morning. */
  design: {
    points: 3, perLevel: 3, maxEach: 10, near: 7, clearTee: 4, clearGreen: 1.2, variety: 0.015,
    kinds: {
      bunker: { name: 'Bunker', points: 1, r: 1.4, design: 0.012, slow: 0.03 },
      trees:  { name: 'Trees',  points: 1, r: 1.8, design: 0.01,  slow: 0.03 },
      water:  { name: 'Water',  points: 2, r: 2.2, design: 0.025, slow: 0.06 }
    }
  },

  stars: {
    start: 2.0, window: 40,
    weights: { condition: 0.30, pace: 0.30, service: 0.25, design: 0.15 },
    designNeutral: 0.5,
    walkOffReview: 1,
    missPenalty: 0.08,        // off a review's score for each service a group went without (cart keys, the snack)
    happy: 0.75,              // a score this high is a happy review; below it the review names what was worst
    greenDecay: 12, fairwayDecay: 10, greenStart: 60, fairwayStart: 70
  },

  /* The shot model. Errors are a share of the shot's length. `mishit` and `short`
     (the error of a chip) are the two values tuned until each tier's average on
     the par 72 test course lands on its target (test/shot.test.mjs holds it). */
  shot: {
    yardsPerUnit: 8,
    tiers: {
      scratch:  { handicap: 0,  max: 260, side: 0.04,  dist: 0.04, putt: 9,   bunkerStay: 0.05, mishit: 0.151, short: 0.321, target: 72 },
      good:     { handicap: 8,  max: 240, side: 0.06,  dist: 0.05, putt: 7.5, bunkerStay: 0.10, mishit: 0.179, short: 0.349, target: 81 },
      average:  { handicap: 18, max: 215, side: 0.085, dist: 0.07, putt: 6,   bunkerStay: 0.17, mishit: 0.197, short: 0.357, target: 92 },
      hacker:   { handicap: 28, max: 190, side: 0.11,  dist: 0.09, putt: 5,   bunkerStay: 0.24, mishit: 0.201, short: 0.361, target: 103 },
      beginner: { handicap: 36, max: 160, side: 0.14,  dist: 0.12, putt: 4,   bunkerStay: 0.30, mishit: 0.191, short: 0.371, target: 115 }
    },
    mishitDist: 0.45,         // a mishit goes this share of the way
    rough: { dist: 0.85, error: 1.3 },
    bunker: { dist: 0.70, error: 1.5 },
    water: { penalty: 1 },
    trees: { block: 0.5, punch: 60 },
    fairwayHalf: 17, greenR: 11,          // yards
    shortFrom: 60,                        // inside this many yards a shot is a chip, with the tier's short error
    puttCap: 0.99,
    threePutt: { from: 18, per: 0.006, skill: 12 },   // chance rises past `from` feet, falls with the putt constant
    maxStrokes: 12
  },

  /* Recorded for later phases. Unused in phase 1. */
  later: {
    unlocks: { snack_shack: [180, 120], driving_range: [450, 600],
      beverage_cart: [6500, 3600], putting_green: [9000, 10800], hole_7: [14000, 14400], hole_8: [20000, 21600],
      hole_9: [28000, 28800], bar_grill: [45000, 28800], retail: [70000, 28800], back_nine_first: [100000, 43200],
      back_nine_growth: 1.35, simulator: [1500000, 86400] },
    staff: { cart_attendant: 1500, starter: 2500, cook: 5000, greenskeeper: 8000, 
      teaching_pro: 20000, night_manager: 40000, efficiency: [0.7, 0.9] },
    upgradeGrowth: 1.6,
    turf: { openAt: 60, gainPerDay: 13 },
    realtime: { shiftsPerDay: [3, 4, 5], bonusShifts: 1, idleShare: 0.2, idleCapH: [4, 8, 12], seasonDays: 28,
      streakMax: 30, streakBooking: 0.01, shieldEvery: 7, shieldMax: 2 },
    rating: { rounds: 500, bogeyHandicap: 20, slope: 5.381, slopeMin: 55, slopeMax: 155 }
  }
};
